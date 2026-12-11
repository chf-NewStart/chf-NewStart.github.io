/* Houfu, from a screenshot of the Zen reader with the guide on: the Guide icon "is not very
   distinguishable" and "this side panel stays on a bit". The rail's Guide button is now a captioned
   icon like Listen and Contents, and Guide controls fade away once the reader goes back to the
   paper: at once on a scroll of the paper or a reading key (Home and End only with the focus in the
   paper), and 2.4 s after a mouse leaves them unless it comes back (a slider let go off them counts
   as leaving). A mouse on them or focus in them holds off that countdown, and focus in them holds
   off reading keys too; a scroll of the paper closes them even then, handing the focus back to
   Guide as Escape does. A slider still held holds off all three. Once they begin to fade, only the
   mouse coming back or a press on them stops it. On touch they close as before. The focus a press
   (a click or a tap) moves onto Guide or its controls is dropped, so it leaves none on the rail
   (Chrome focuses a pressed button and Safari does not, so those checks bite in Chromium) and a
   reading key right after it still reaches the paper; nor do Night, Contents (on the rail or by T)
   or the Workspace highlighter hand the focus to Guide. Focus the pressed button already had stays:
   once a scroll of the paper or turning the guide off hands the focus back to Guide, a click on
   Guide leaves it there in Chromium. While the guide is on, a mouse carrying it across the paper
   (or a scroll under it) lets the rail rest; coming near the rail wakes it, and so does a mouse
   once the guide is pinned. Run with PHLOEM_BROWSER=webkit too. */
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const assert = require('node:assert/strict');
let playwright; try { playwright = require('playwright'); } catch (_) { playwright = require('playwright-core'); }
const { PDFDocument, PDFName, PDFString, StandardFonts } = require('pdf-lib');

const ROOT = path.resolve(__dirname, '..'), ENGINE = process.env.PHLOEM_BROWSER || 'chromium';
assert(['chromium', 'webkit'].includes(ENGINE));
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(request.url.split('?')[0] || '/');
  const filename = path.join(ROOT, pathname === '/' ? 'reading.html' : pathname);
  fs.readFile(filename, (error, bytes) => {
    if (error) { response.writeHead(404); response.end(); return; }
    response.setHeader('content-type', filename.endsWith('.html') ? 'text/html' : /\.m?js$/.test(filename) ? 'text/javascript'
      : filename.endsWith('.css') ? 'text/css' : 'application/octet-stream');
    response.end(bytes);
  });
});
async function paperPdf(outline) {
  const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica);
  for (let p = 0; p < 4; p++) {
    const page = doc.addPage([612, 792]);
    for (let line = 0; line < 34; line++) page.drawText('Page ' + (p + 1) + ', line ' + (line + 1) + ': sugar moves from leaf to fruit through the phloem.', { x: 56, y: 740 - line * 20, size: 11, font });
  }
  if (outline) { // bookmarks, so the rail shows Contents
    const context = doc.context, root = context.nextRef(), refs = outline.map(() => context.nextRef());
    outline.forEach(([title, index], i) => {
      const item = context.obj({ Title: PDFString.of(title), Parent: root, Dest: [doc.getPage(index).ref, 'Fit'] });
      if (i) item.set(PDFName.of('Prev'), refs[i - 1]);
      if (i < refs.length - 1) item.set(PDFName.of('Next'), refs[i + 1]);
      context.assign(refs[i], item);
    });
    context.assign(root, context.obj({ Type: 'Outlines', First: refs[0], Last: refs[refs.length - 1], Count: refs.length }));
    doc.catalog.set(PDFName.of('Outlines'), root);
  }
  return Buffer.from(await doc.save());
}
function pass(name, detail) { console.log('PASS  ' + name + (detail === undefined ? '' : '  [' + detail + ']')); }

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port, pdf = await paperPdf();
  const launch = { headless: true };
  const executablePath = ENGINE === 'webkit' ? process.env.PHLOEM_WEBKIT_EXECUTABLE_PATH : process.env.CHROME_PATH;
  if (executablePath) launch.executablePath = executablePath;
  const browser = await playwright[ENGINE].launch(launch);
  const errors = [];
  async function openPaper(options, paper) {
    const context = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, options));
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(`http://127.0.0.1:${port}/reading.html`, { waitUntil: 'load' });
    await page.locator('#pdfFile').setInputFiles({ name: 'guide.pdf', mimeType: 'application/pdf', buffer: paper || pdf });
    await page.waitForFunction(() => document.body.classList.contains('zen') && document.querySelector('.pdf-page canvas')?.width);
    await page.waitForTimeout(700);
    return { context, page };
  }
  const menuOpen = page => page.locator('#zenGuideMenu').isVisible();
  async function openControls(page) {
    await page.locator('#zenGuide').click();
    await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
  }
  async function carryGuide(page, ms) {
    const start = Date.now();
    while (Date.now() - start < ms) {
      const t = Date.now() - start;
      await page.mouse.move(380 + t / 25, 360 + (t / 60) % 50);
      await page.waitForTimeout(110);
    }
  }
  // Chrome focuses a clicked button and Safari does not; a key lands wherever the focus is.
  // What holds the focus on the rail, if anything (an option has no id, so its tag stands in).
  const railFocus = page => page.evaluate(() => { const a = document.activeElement; return a && a.closest && a.closest('#zenDock') ? a.id || a.tagName : false; });
  try {
    const { context, page } = await openPaper({ viewport: { width: 1280, height: 800 } });

    // The icon: a captioned picture of the guide on the rail, in its controls, on a phone's More and
    // in Discuss (the hidden #focusBtn and #touchGuide keep the old glyph).
    const icon = await page.evaluate(() => ({
      rail: !!document.querySelector('#zenGuide svg.guide-icon'),
      caption: document.querySelector('#zenGuide .zen-guide-caption')?.textContent,
      toggle: !!document.querySelector('#zenGuideToggle svg.guide-icon'),
      phone: !!document.querySelector('#zenPhoneGuide svg.guide-icon'),
      discuss: !!document.querySelector('#aiUseGuide svg.guide-icon'),
      glyph: ['zenGuide', 'zenGuideToggle', 'zenPhoneGuide', 'aiUseGuide'].some(id => document.getElementById(id).textContent.includes('▰')),
      size: (() => { const r = document.querySelector('#zenGuide svg').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
      name: document.getElementById('zenGuide').getAttribute('aria-label'),
    }));
    assert.deepEqual([icon.rail, icon.caption, icon.toggle, icon.phone, icon.discuss, icon.glyph], [true, 'Guide', true, true, true, false], JSON.stringify(icon));
    assert.deepEqual(icon.size, [19, 19], 'the rail icon is drawn at the size of its captioned neighbours');
    assert.equal(icon.name, 'Reading guide off. Open guide controls', 'the accessible name is unchanged');
    pass('Guide is a captioned icon on the rail, in its controls, on the phone and in Discuss', icon.size.join('x'));

    // A mouse on the controls keeps them; leaving them starts a 2.4 s grace that a return cancels.
    await openControls(page);
    await page.locator('#zenGuideToggle').click();
    const toggle = await page.locator('#zenGuideToggle').boundingBox();
    await page.mouse.move(toggle.x + 24, toggle.y + 12);
    await page.waitForTimeout(3000);
    assert.equal(await menuOpen(page), true, 'a mouse resting on Guide controls keeps them');
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(400);
    assert.equal(await menuOpen(page), true, 'a scroll over the controls is not a scroll of the paper');
    pass('turning the guide on and resting on the controls keeps them open, scrolling there too');
    await page.mouse.move(520, 420, { steps: 6 });
    await page.waitForTimeout(1200);
    assert.equal(await menuOpen(page), true, 'still open 1.2 s after the mouse left');
    await page.mouse.move(toggle.x + 24, toggle.y + 12, { steps: 6 });
    await page.waitForTimeout(2200);
    assert.equal(await menuOpen(page), true, 'coming back within the grace keeps them');
    pass('a mouse that leaves and comes back within the grace keeps them');
    // Coming back while they fade (the grace ran out) calls the fade off too. The fade is short, so
    // the page notes whether the mouse got back in time; a late return is tried again.
    let attempt = 0;
    for (; ; attempt++) {
      await page.mouse.move(520, 420, { steps: 6 });
      await page.waitForFunction(() => document.getElementById('zenGuideMenu').classList.contains('stepping-aside'), null, { polling: 'raf', timeout: 5000 });
      await page.evaluate(() => {
        const menu = document.getElementById('zenGuideMenu'), tool = document.getElementById('zenGuideTool'); window.__midFade = null;
        const seen = e => { if (e.target !== tool) return; document.removeEventListener('pointerenter', seen, true); window.__midFade = menu.classList.contains('stepping-aside') && !menu.classList.contains('hidden'); };
        document.addEventListener('pointerenter', seen, true); // capture: ahead of the reader's own listener
      });
      await page.mouse.move(toggle.x + 24, toggle.y + 12);
      await page.waitForTimeout(600);
      if (await page.evaluate(() => window.__midFade)) break;
      assert(attempt < 3, 'the mouse never got back while they faded');
      if (!(await menuOpen(page))) await openControls(page);
      await page.mouse.move(toggle.x + 24, toggle.y + 12, { steps: 3 });
    }
    assert.equal(await menuOpen(page), true, 'coming back while they fade keeps them');
    pass('a mouse that comes back while they fade keeps them', 'retries ' + attempt);
    await page.mouse.move(520, 420, { steps: 6 });
    const left = Date.now();
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 6000 });
    const after = Date.now() - left;
    assert(after >= 2000, 'not before the grace: ' + after);
    assert.equal(await page.locator('#zenGuide').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#zenDock').evaluate(node => node.classList.contains('popout-open')), false);
    pass('the controls fade away after the mouse goes back to the paper', after + ' ms');

    // With the guide on, a mouse carrying it lets the rail rest; coming near the rail wakes it.
    await carryGuide(page, 4300);
    assert.equal(await page.evaluate(() => document.body.classList.contains('zen-idle')), true, 'the rail rests while the mouse carries the guide');
    await page.mouse.wheel(0, 30);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.body.classList.contains('zen-idle')), true, 'a scroll of the paper under the guide lets it rest too');
    const rail = await page.locator('#zenDock').boundingBox();
    await page.mouse.move(rail.x - 30, rail.y + 140, { steps: 5 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.body.classList.contains('zen-idle')), false, 'a pointer near the rail wakes it');
    pass('the rail rests while the mouse carries the guide or scrolls the paper, and wakes when the pointer nears it');
    // A guide pinned with a click stays put: a mouse moving on the paper then reaches for something
    // rather than carrying it, and wakes the rail as before.
    await page.mouse.move(450, 400, { steps: 5 });
    await page.mouse.click(450, 400);
    await page.waitForFunction(() => document.getElementById('paneSpotlight').classList.contains('locked'));
    await page.waitForFunction(() => document.body.classList.contains('zen-idle'), null, { timeout: 6000 });
    await page.mouse.move(480, 430, { steps: 5 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.body.classList.contains('zen-idle')), false, 'a mouse moving past a pinned guide wakes the rail');
    await page.mouse.click(480, 430); // release the pin
    await page.waitForFunction(() => !document.getElementById('paneSpotlight').classList.contains('locked'));
    pass('with the guide pinned, a mouse moving on the paper wakes the rail');

    // A scroll of the paper closes them at once; a trackpad's stream of small scrolls fades them once.
    await openControls(page);
    await page.mouse.move(520, 430, { steps: 4 });
    await page.mouse.wheel(0, 240);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    pass('a scroll of the paper closes the controls at once');
    await openControls(page);
    await page.mouse.move(520, 430, { steps: 4 });
    await page.evaluate(() => {
      const menu = document.getElementById('zenGuideMenu'); window.__guideOpacity = [];
      (function sample() { window.__guideOpacity.push(menu.classList.contains('hidden') ? -1 : +getComputedStyle(menu).opacity); if (window.__guideOpacity.length < 150) requestAnimationFrame(sample); })();
    });
    let goneAt = -1;
    for (let i = 0; i < 50; i++) {
      await page.mouse.wheel(0, 6); await page.waitForTimeout(16);
      if (goneAt < 0 && !(await menuOpen(page))) goneAt = i;
    }
    const opacity = (await page.evaluate(() => window.__guideOpacity)).filter(value => value >= 0);
    const rebounds = opacity.filter((value, i) => i && value > opacity[i - 1] + .05).length;
    assert(goneAt >= 0 && goneAt < 35, 'closed while the trackpad was still scrolling: ' + goneAt);
    assert.equal(rebounds, 0, 'the fade never snaps back: ' + JSON.stringify(opacity));
    assert(opacity.some(value => value > .02 && value < .98), 'they fade rather than vanish: ' + JSON.stringify(opacity));
    // Nor does a mouse that leaves them while they fade (a reading key with the mouse on them).
    await openControls(page);
    await page.keyboard.press('ArrowDown');
    await page.mouse.move(520, 430);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1000 });
    pass('a trackpad stream, or a mouse leaving mid-fade, fades the controls once, with no flicker', 'gone after scroll #' + goneAt);

    // Reading keys close them right after a click on Guide or on one of its options: the press
    // leaves no focus on the rail for the key to land on (Chrome would have kept it).
    for (const key of ['ArrowDown', 'Space', 'PageDown']) {
      await openControls(page);
      assert.equal(await railFocus(page), false, 'opening Guide controls with a click leaves no focus on the rail');
      await page.mouse.move(520, 430, { steps: 4 });
      await page.keyboard.press(key);
      await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
      if (key === 'Space') await page.keyboard.press('Space'); // Space began the slow crawl; stop it
    }
    // After a click on an option, ArrowDown keys that keep coming faster than the 0.18 s fade,
    // pressed again and again or held, close them while they still come: none starts it over.
    await openControls(page);
    await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').click();
    assert.equal(await railFocus(page), false, 'a click on an option leaves no focus on it');
    await page.mouse.move(520, 430, { steps: 4 });
    let pressGoneAt = -1;
    for (let i = 0; i < 12; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(30); if (pressGoneAt < 0 && !(await menuOpen(page))) pressGoneAt = i; }
    assert(pressGoneAt >= 0 && pressGoneAt < 11, 'closed while the presses kept coming: ' + pressGoneAt);
    await openControls(page);
    await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').click();
    await page.mouse.move(520, 430, { steps: 4 });
    let heldGoneAt = -1;
    for (let i = 0; i < 12; i++) { await page.keyboard.down('ArrowDown'); await page.waitForTimeout(30); if (heldGoneAt < 0 && !(await menuOpen(page))) heldGoneAt = i; }
    const openWhenLetGo = await menuOpen(page);
    await page.keyboard.up('ArrowDown');
    assert(heldGoneAt >= 0 && !openWhenLetGo, 'closed while the key was still held: ' + heldGoneAt);
    pass('ArrowDown, Space and PageDown close them after a click on Guide; ArrowDown, again and again or held, after a click on an option', 'presses: gone after #' + pressGoneAt + ', held: after repeat #' + heldGoneAt);

    // Then the rail rests again while the mouse carries the guide, with no focus ring on it, and
    // the Guide that is on still shows while the rest of the rail sinks to a shadow.
    await carryGuide(page, 4300);
    await page.waitForTimeout(400); // the rail's own .25 s fade
    const rest = await page.evaluate(() => ({
      idle: document.body.classList.contains('zen-idle'),
      ring: !!document.querySelector('#zenDock :focus-visible'),
      guide: +getComputedStyle(document.getElementById('zenGuide')).opacity,
      exit: +getComputedStyle(document.getElementById('zenExit')).opacity,
    }));
    assert.deepEqual([rest.idle, rest.ring], [true, false], 'the rail rests, with no focus ring: ' + JSON.stringify(rest));
    assert(Math.abs(rest.guide - .46) < .02 && rest.exit < .1, 'the Guide that is on stays findable on a resting rail: ' + JSON.stringify(rest));
    pass('after those keys the rail rests again, and the Guide that is on still shows', 'Guide ' + rest.guide + ', Exit ' + rest.exit);

    // Closing them with a second click on Guide leaves no focus there either, and neither does a
    // press that slides off onto the paper (Chrome focuses on the press; no click follows) or a
    // click on a slider's label (Chrome hands the focus on to the slider): a reading key after any
    // of these reaches the paper, rings nothing, and the rail rests.
    await openControls(page);
    await page.locator('#zenGuide').click();
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
    assert.equal(await railFocus(page), false, 'closing Guide controls with a click leaves no focus on the rail');
    await page.mouse.move(520, 430, { steps: 4 });
    await page.keyboard.press('ArrowDown');
    await carryGuide(page, 4300);
    await page.waitForTimeout(400);
    const closedByClick = await page.evaluate(() => ({ idle: document.body.classList.contains('zen-idle'), ring: !!document.querySelector('#zenDock :focus-visible') }));
    assert.deepEqual([closedByClick.idle, closedByClick.ring], [true, false], 'a key after closing them with a click: ' + JSON.stringify(closedByClick));
    await openControls(page);
    const columns = await page.locator('#zenGuideMenu [data-zen-guide-orientation="column"]').boundingBox();
    await page.mouse.move(columns.x + columns.width / 2, columns.y + columns.height / 2, { steps: 3 });
    await page.mouse.down();
    await page.mouse.move(520, 430, { steps: 6 });
    await page.mouse.up();
    assert.equal(await railFocus(page), false, 'a press that slides off an option leaves no focus on it');
    await page.keyboard.press('ArrowDown');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.locator('[data-zen-guide-orientation="row"]').getAttribute('aria-pressed'), 'true', 'the slid-off press chose nothing');
    const guide = await page.locator('#zenGuide').boundingBox();
    await page.mouse.move(guide.x + guide.width / 2, guide.y + guide.height / 2, { steps: 3 });
    await page.mouse.down();
    await page.mouse.move(520, 430, { steps: 6 });
    await page.mouse.up();
    assert.deepEqual([await railFocus(page), await menuOpen(page)], [false, false], 'a press that slides off Guide leaves no focus on it and opens nothing');
    await openControls(page);
    // A right-click on a Mac: Chrome focuses on the press and the context menu takes the release,
    // so only contextmenu reaches the page. (On Windows it fires on the release; pointerup covers it.)
    const rows = await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').boundingBox();
    await page.mouse.move(rows.x + rows.width / 2, rows.y + rows.height / 2, { steps: 3 });
    await page.mouse.down({ button: 'right' });
    assert.equal(await railFocus(page), false, 'a right-click leaves no focus on an option');
    await page.mouse.up({ button: 'right' });
    // A slider still held keeps them through a reading key.
    const held = await page.locator('#zenGuideDimRange').boundingBox();
    await page.mouse.move(held.x + held.width / 2, held.y + held.height / 2, { steps: 3 });
    await page.mouse.down();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(500);
    assert.equal(await menuOpen(page), true, 'a slider still held keeps them');
    await page.mouse.up();
    await page.mouse.move(520, 430, { steps: 4 });
    await page.keyboard.press('ArrowDown');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    await openControls(page);
    const dim = await page.locator('#zenGuideDimRange').inputValue();
    await page.locator('#documentPane').evaluate(pane => { pane.scrollTop = 0; });
    await page.locator('label[for="zenGuideDimRange"]').click();
    assert.equal(await railFocus(page), false, 'a click on a slider label leaves no focus on the slider');
    await page.mouse.move(520, 430, { steps: 4 });
    await page.keyboard.press('ArrowDown');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.locator('#zenGuideDimRange').inputValue(), dim, 'the key did not move the slider');
    assert(await page.locator('#documentPane').evaluate(pane => pane.scrollTop > 0), 'the key moved the paper');
    pass('closing them with a click on Guide, a press that slides off an option or Guide, a right-click or a click on a slider label leaves no focus either; a held slider keeps them');

    // Night, and the highlighter beside an open Workspace, close them without handing the focus to
    // Guide (it would ring at the next reading key). Contents is checked on a paper with bookmarks.
    await openControls(page);
    await page.locator('#zenNightDock').click();
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
    assert.notEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'Night does not hand the focus to Guide');
    await page.locator('#zenNightDock').click(); // the night light off again
    await page.locator('#zenWorkspace').click();
    await page.locator('#zenWorkspaceMarker').waitFor({ state: 'visible' });
    await openControls(page);
    await page.locator('#zenWorkspaceMarker').click();
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
    await page.locator('#highlightToolbar').waitFor({ state: 'visible' });
    assert.notEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'the Workspace highlighter does not hand the focus to Guide');
    await page.locator('#zenWorkspaceMarker').click(); // its colours away again
    await page.locator('#highlightToolbar').waitFor({ state: 'hidden' });
    await page.locator('#zenWorkspace').click();
    await page.locator('#workspacePanel').waitFor({ state: 'hidden' });
    await page.locator('#zenWorkspaceMarker').waitFor({ state: 'hidden' });
    pass('Night and the Workspace highlighter on the rail close them without handing the focus to Guide');

    // Focus moved in without a pointer (assistive technology) survives its own click and holds
    // them as keyboard focus does: a mouse passing over them and leaving does not close them, and
    // a scroll of the paper closes them back onto Guide. So does the focus of an assistive
    // technology's press on an option, which Chrome builds (for VoiceOver) as a focus on the button
    // and then a mouse press at its centre, with no move of the mouse before it; on Guide such a
    // press opens them and Guide keeps its focus.
    await openControls(page);
    const kept = await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').evaluate(button => { button.focus(); button.click(); return document.activeElement === button; });
    assert.equal(kept, true, 'focus moved in without a pointer stays after its click');
    const passBy = await page.locator('#zenGuideToggle').boundingBox();
    await page.mouse.move(passBy.x + 24, passBy.y + 12, { steps: 4 });
    await page.mouse.move(520, 430, { steps: 4 });
    await page.waitForTimeout(3200);
    assert.equal(await menuOpen(page), true, 'focus from assistive technology keeps them when a mouse leaves');
    await page.mouse.wheel(0, 60);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'a scroll of the paper hands that focus back to Guide');
    await openControls(page);
    const assistivePress = button => {
      button.focus();
      const box = button.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
      const at = { bubbles: true, cancelable: true, composed: true, view: window, pointerId: 1, pointerType: 'mouse', isPrimary: true,
        button: 0, buttons: 1, clientX: x, clientY: y, screenX: x + window.screenX, screenY: y + window.screenY };
      const up = Object.assign({}, at, { buttons: 0 });
      button.dispatchEvent(new PointerEvent('pointerdown', at)); button.dispatchEvent(new MouseEvent('mousedown', at));
      button.dispatchEvent(new PointerEvent('pointerup', up)); button.dispatchEvent(new MouseEvent('mouseup', up));
      button.dispatchEvent(new MouseEvent('click', Object.assign({ detail: 1 }, up)));
      return document.activeElement === button;
    };
    const pressedKept = await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').evaluate(assistivePress);
    assert.equal(pressedKept, true, "an assistive technology's press keeps the focus it lands on");
    await page.mouse.move(520, 430, { steps: 4 }); // the mouse, left on Guide, goes to the paper
    await page.waitForTimeout(3200);
    assert.equal(await menuOpen(page), true, 'and the controls with it when a mouse leaves');
    await page.mouse.wheel(0, 60);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'a scroll hands that focus back to Guide');
    await page.evaluate(() => document.activeElement.blur());
    const guidePressed = await page.locator('#zenGuide').evaluate(assistivePress);
    assert.equal(await menuOpen(page), true, "an assistive technology's press on Guide opens them");
    assert.equal(guidePressed, true, 'and Guide keeps its focus');
    await page.mouse.wheel(0, 60);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    await page.evaluate(() => document.activeElement.blur());
    pass('focus from assistive technology stays through its own click or press, keeps them, and goes back to Guide on a scroll');

    // A press on them stops a step-aside already on its way, even one with no mouse entering
    // first: here a finger on an iPad whose trackpad pointer has left them.
    await openControls(page);
    await page.mouse.move(520, 430, { steps: 4 }); // the mouse leaves: the 2.4 s countdown starts
    await page.locator('#zenGuideMenu [data-zen-guide-orientation="row"]').evaluate(button => {
      const box = button.getBoundingClientRect();
      const init = { bubbles: true, cancelable: true, composed: true, pointerId: 41, pointerType: 'touch', isPrimary: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
      button.dispatchEvent(new PointerEvent('pointerdown', init));
      button.dispatchEvent(new PointerEvent('pointerup', init));
    });
    await page.waitForTimeout(3000);
    assert.equal(await menuOpen(page), true, 'a press on them stops the countdown');
    await page.mouse.wheel(0, 60);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    // A slider dragged out past them and let go there is a mouse that left: they go 2.4 s later.
    await openControls(page);
    const slider = page.locator('#zenGuideDimRange'), dimBefore = await slider.inputValue();
    const track = await slider.boundingBox();
    await page.mouse.move(track.x + track.width / 2, track.y + track.height / 2, { steps: 3 });
    await page.mouse.down();
    await page.mouse.move(520, 430, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(1200);
    assert.equal(await menuOpen(page), true, 'a slider let go off them starts the countdown, no more');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 3000 });
    await slider.evaluate((range, value) => { range.value = value; range.dispatchEvent(new Event('input', { bubbles: true })); range.dispatchEvent(new Event('change', { bubbles: true })); }, dimBefore);
    pass('a press on them stops a step-aside on its way; a slider let go off them goes like a mouse that left');

    // Shift with ← or → puts the guide on one half (this runs in the PDF view), so they stay for it
    // (Shift+Enter puts it back); Home and End, which do nothing from here, leave them too.
    await openControls(page);
    for (const key of ['Shift+ArrowLeft', 'Shift+ArrowRight', 'Shift+Enter', 'End', 'Home']) await page.keyboard.press(key);
    await page.waitForTimeout(500);
    assert.equal(await menuOpen(page), true, 'placing the guide from the keyboard, Home and End keep them');
    // From inside the paper (reached by Tab), End moves it, so it counts; so does an arrow with
    // Option held, which the reader takes as it takes the plain arrow.
    const endFrom = await page.locator('#documentPane').evaluate(pane => { pane.tabIndex = -1; pane.focus(); return Math.round(pane.scrollTop); });
    await page.keyboard.press('End');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    const endTo = await page.locator('#documentPane').evaluate((pane, top) => {
      const reached = Math.round(pane.scrollTop); pane.blur(); pane.removeAttribute('tabindex'); pane.scrollTop = top; return reached;
    }, endFrom);
    await openControls(page);
    await page.keyboard.press('Alt+ArrowDown');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    pass('placing the guide with Shift and an arrow keeps them, and so do Home and End from the rail; End from inside the paper, or Option with an arrow, closes them', 'End took the paper ' + endFrom + ' → ' + endTo);

    // Keyboard focus in the controls keeps them, through a mouse on a slider, a reading key and a
    // mouse passing by. Reopened from the keyboard right after a step-aside, they show fully.
    await page.locator('#zenGuide').focus();
    await page.keyboard.press('Enter');
    await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#zenGuideMenu').evaluate(node => !node.classList.contains('stepping-aside') && +getComputedStyle(node).opacity === 1), true, 'reopened from the keyboard after a step-aside, they show fully');
    await page.keyboard.press(ENGINE === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari's Tab skips buttons; Option+Tab reaches them
    const keyboardFocus = () => page.evaluate(() => !!document.querySelector('#zenGuideMenu :focus-visible'));
    assert.equal(await keyboardFocus(), true, 'focus is in the controls');
    await page.evaluate(() => { window.__focusedBefore = document.activeElement; });
    const dimBox = await page.locator('#zenGuideDimRange').boundingBox();
    await page.mouse.click(dimBox.x + dimBox.width * 0.3, dimBox.y + dimBox.height / 2);
    assert.equal(await page.evaluate(() => document.activeElement === window.__focusedBefore && document.activeElement.matches(':focus-visible')), true, 'a mouse on a slider leaves the keyboard focus where it was');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(500);
    assert.deepEqual([await menuOpen(page), await keyboardFocus()], [true, true], 'a reading key in the controls does not close them');
    const passing = await page.locator('#zenGuideToggle').boundingBox();
    await page.mouse.move(passing.x + 24, passing.y + 12, { steps: 4 });
    await page.mouse.move(520, 430, { steps: 4 });
    await page.waitForTimeout(3200);
    assert.equal(await menuOpen(page), true, 'keyboard focus in the controls keeps them');
    await page.keyboard.press('Escape');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'Escape returns focus to Guide');
    // A scroll of the paper still closes them, and hands the keyboard focus back to Guide likewise.
    await page.keyboard.press('Enter');
    await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
    await page.keyboard.press(ENGINE === 'webkit' ? 'Alt+Tab' : 'Tab');
    assert.equal(await keyboardFocus(), true, 'focus is in the controls again');
    await page.mouse.move(520, 430, { steps: 4 });
    await page.mouse.wheel(0, 120);
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'a scroll of the paper hands the keyboard focus back to Guide');
    pass('keyboard focus keeps the controls; Escape, or a scroll of the paper, closes them back onto Guide');
    // Guide itself is not the controls: from there a reading key moves the paper, so they close,
    // and the keyboard focus stays on Guide.
    await page.keyboard.press('Enter');
    await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
    await page.keyboard.press('ArrowDown');
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'keyboard focus stays on Guide');
    // Nor does keyboard focus on Guide alone hold them once a mouse passes over them and leaves.
    await page.keyboard.press('Enter');
    await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
    const over = await page.locator('#zenGuideToggle').boundingBox();
    await page.mouse.move(over.x + 24, over.y + 12, { steps: 4 });
    await page.mouse.move(520, 430, { steps: 4 });
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 6000 });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'the keyboard focus stays on Guide');
    pass('with keyboard focus on Guide, a reading key or a mouse leaving closes them; the focus stays on Guide');

    // Turning the guide off still folds them away, handing the focus back to Guide as before.
    await openControls(page);
    await page.locator('#zenGuideToggle').click();
    await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'turning the guide off returns focus to Guide');
    pass('turning the guide off closes them and hands the focus back to Guide');
    // With reduced motion a scroll of the paper closes them at once, without the fade (measured in
    // the page from the scroll, against the 2.4 s countdown the mouse leaving starts as well).
    await openControls(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.mouse.move(520, 430, { steps: 4 });
    const closing = page.evaluate(() => new Promise(resolve => {
      const menu = document.getElementById('zenGuideMenu'); let wheel = null;
      addEventListener('wheel', () => { if (wheel === null) wheel = performance.now(); }, { capture: true, passive: true });
      const done = faded => { watch.disconnect(); clearTimeout(cap); resolve({ faded, ms: wheel === null ? null : Math.round(performance.now() - wheel) }); };
      const watch = new MutationObserver(() => { if (menu.classList.contains('stepping-aside')) done(true); else if (menu.classList.contains('hidden')) done(false); });
      watch.observe(menu, { attributes: true, attributeFilter: ['class'] });
      const cap = setTimeout(() => done('still open after 3 s'), 3000);
    }));
    await page.mouse.wheel(0, 60);
    const reduced = await closing;
    assert.equal(reduced.faded, false, 'with reduced motion they close without the fade: ' + JSON.stringify(reduced));
    assert(reduced.ms !== null && reduced.ms < 1000, 'with reduced motion the scroll closes them at once, not the countdown: ' + JSON.stringify(reduced));
    pass('with reduced motion a scroll closes them at once, without the fade', reduced.ms + ' ms');
    await context.close();

    // Contents on the rail (a paper with bookmarks shows it) closes them without handing the focus
    // to Guide either, so the focus the dialog gives back as it closes is not Guide's.
    const outlined = await openPaper({ viewport: { width: 1280, height: 800 } }, await paperPdf([['1 Introduction', 0], ['2 Methods', 1], ['3 Results', 2]]));
    await outlined.page.locator('#zenContents').waitFor({ state: 'visible', timeout: 30000 });
    await openControls(outlined.page);
    await outlined.page.locator('#zenContents').click();
    await outlined.page.waitForFunction(() => document.getElementById('tocDialog').open);
    assert.equal(await menuOpen(outlined.page), false, 'Contents closes Guide controls');
    await outlined.page.keyboard.press('Escape');
    await outlined.page.waitForFunction(() => !document.getElementById('tocDialog').open);
    assert.notEqual(await outlined.page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'Contents does not hand the focus to Guide');
    // Nor does T, the keyboard's way to Contents, after a mouse opened them.
    await openControls(outlined.page);
    await outlined.page.keyboard.press('t');
    await outlined.page.waitForFunction(() => document.getElementById('tocDialog').open);
    assert.equal(await menuOpen(outlined.page), false, 'T closes Guide controls');
    await outlined.page.keyboard.press('Escape');
    await outlined.page.waitForFunction(() => !document.getElementById('tocDialog').open);
    assert.notEqual(await outlined.page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'T after a mouse opened them does not hand the focus to Guide');
    pass('Contents, on the rail or by T, closes them without handing the focus to Guide', await outlined.page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName)));
    await outlined.context.close();

    // On touch they close as before: no timer closes them; a tap on the paper does.
    const touch = await openPaper({ viewport: { width: 1180, height: 820 }, hasTouch: true, userAgent: IPAD });
    await touch.page.locator('#zenGuide').tap();
    await touch.page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
    await touch.page.locator('#zenGuideToggle').tap();
    await touch.page.waitForTimeout(3200);
    assert.equal(await menuOpen(touch.page), true, 'touch: no timer closes Guide controls');
    await touch.page.touchscreen.tap(360, 520);
    await touch.page.locator('#zenGuideMenu').waitFor({ state: 'hidden', timeout: 1500 });
    // Chrome focuses a tapped button only after the finger lifts; a tap on Guide that closes them
    // leaves that focus no more than one that opens them.
    for (const state of ['visible', 'hidden']) {
      await touch.page.locator('#zenGuide').tap();
      await touch.page.locator('#zenGuideMenu').waitFor({ state });
      assert.notEqual(await touch.page.evaluate(() => document.activeElement && document.activeElement.id), 'zenGuide', 'touch: a tap on Guide leaves no focus there (' + state + ')');
    }
    pass('touch keeps its own rule: a tap on the paper closes the controls, and a tap on Guide leaves no focus');
    await touch.context.close();

    assert.deepEqual(errors, [], 'no page errors');
    console.log(ENGINE + ': Guide icon and Guide controls step aside, all checks passed');
  } finally {
    await browser.close(); server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
