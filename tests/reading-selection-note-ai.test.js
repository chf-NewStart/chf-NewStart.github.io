let chromium;
try { chromium = require('playwright').chromium; } catch (e) { chromium = require('playwright-core').chromium; }
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const pathname = req.url.split('?')[0] === '/' ? '/reading.html' : req.url.split('?')[0];
  const file = path.join(ROOT, pathname);
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); res.end(); return; }
    const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(data);
  });
});

let failures = 0;
function check(name, condition, extra) {
  console.log((condition ? 'PASS' : 'FAIL') + '  ' + name + (extra !== undefined ? '  [' + extra + ']' : ''));
  if (!condition) failures++;
}

// Zen is the only reader (73f8b633, 1a215db5): reading settings open from More,
// the guide toggles from the Zen guide popout, and X/Escape leave the paper.
async function openReadingSettings(page) {
  await page.click('#zenMore');
  await page.locator('#zenMoreMenu').waitFor({ state: 'visible' });
  await page.click('#zenSettings');
  await page.locator('#comfortBar').waitFor({ state: 'visible' });
}
async function closeReadingSettings(page) {
  await page.click('#comfortClose');
  await page.locator('#comfortBar').waitFor({ state: 'hidden' });
}
async function toggleGuide(page) {
  await page.click('#zenGuide');
  await page.locator('#zenGuideMenu').waitFor({ state: 'visible' });
  await page.click('#zenGuideToggle');
  // Turning the guide off folds its controls away on its own (v191).
  if (await page.locator('#zenGuideMenu').isVisible()) await page.click('#zenGuide');
  await page.locator('#zenGuideMenu').waitFor({ state: 'hidden' });
}

(async () => {
  await new Promise(resolve => server.listen(8126, resolve));
  const launch = { headless: true };
  if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
  const browser = await chromium.launch(launch);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.addInitScript(() => {
    const chapter = {
      id: 'ch_note_first', kind: 'text', title: 'Note-first test', authors: 'Tester',
      fr: 'Platform integration connects several kinds of metabolic data in one model.\n\nA second paragraph keeps the paper realistic.',
      textHighlights: [], highlights: {}, readerHighlights: [], notes: {}, readerNotes: {},
      pageNotes: {}, questions: [], aiThreads: [], termLookups: {}, reviews: {}, tags: [], at: Date.now()
    };
    localStorage.setItem('readingRoom.v1', JSON.stringify({ chapters: [chapter] }));
    localStorage.setItem('readingRoom.lastOpen.v1', chapter.id);
    localStorage.setItem('readingRoom.comfort.v1', JSON.stringify({ guideStyle: 'tint', guideDim: 70 }));
  });

  await page.goto('http://localhost:8126/reading.html', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#textDocument .original'));
  await page.waitForFunction(() => !document.getElementById('readerPage').classList.contains('hidden') && !document.getElementById('notesPanel').classList.contains('hidden') && document.getElementById('aiPanel').classList.contains('hidden'));
  check('reader opens to notes instead of AI', await page.evaluate(() => !document.getElementById('notesPanel').classList.contains('hidden') && document.getElementById('aiPanel').classList.contains('hidden')));
  check('paper opens without the reading settings tray', await page.evaluate(() => document.getElementById('comfortBar').classList.contains('hidden') && document.getElementById('comfortBtn').getAttribute('aria-expanded') === 'false' && !document.getElementById('guideTool').classList.contains('settings-open')));
  check('guide and reading settings share one toolbar control', await page.locator('#guideTool').count() === 1 && await page.getByRole('button', { name: 'Reading', exact: true }).count() === 0);
  check('guide no longer offers competing styles', await page.locator('[data-guide-style]').count() === 0);
  await openReadingSettings(page);
  check('guide dimness remains directly available', await page.locator('#guideDimRange').isVisible() && await page.locator('#guideDimRange').inputValue() === '70');
  check('legacy tint settings migrate to line focus', await page.locator('.guide-shade-top').evaluate(element => getComputedStyle(element).opacity === '0.7'));
  check('retired guide style is removed from saved settings', await page.evaluate(() => !Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem('readingRoom.comfort.v1')), 'guideStyle')));
  await closeReadingSettings(page);
  await toggleGuide(page);
  check('main half toggles the whole guide control on', await page.locator('#guideTool').evaluate(element => element.classList.contains('active')) && await page.locator('#focusBtn').getAttribute('aria-pressed') === 'true');
  check('first guide use keeps the settings tray folded', await page.evaluate(() => document.getElementById('comfortBar').classList.contains('hidden') && document.getElementById('comfortBtn').getAttribute('aria-expanded') === 'false' && !document.getElementById('guideTool').classList.contains('settings-open')));
  // f28daf13 deliberately keeps the desk-only "Settings adjusts dimness" toast out of
  // Zen; with Zen the sole reader, the guide popout itself carries the dimness slider.
  check('first guide use confirms the guide and keeps its dimness beside the toggle',
    await page.locator('#readerToast').textContent().then(text => /Reading guide/.test(text)) &&
    await page.locator('#zenGuideMenu #zenGuideDimRange').count() === 1);
  await openReadingSettings(page);
  await page.click('button[data-guide-orientation="column"]');
  await page.waitForFunction(() => {
    const overlay = document.getElementById('paneSpotlight');
    const band = document.getElementById('guideBand');
    return overlay.classList.contains('placed') && band.getBoundingClientRect().width < overlay.getBoundingClientRect().width * .2;
  });
  check('guide offers a vertical column flow', await page.locator('#paneSpotlight').getAttribute('data-guide-orientation') === 'column' && await page.locator('button[data-guide-orientation="column"]').getAttribute('aria-pressed') === 'true');
  check('column flow explains its right-to-left order', (await page.locator('button[data-guide-orientation="column"]').getAttribute('title')).includes('right to left'));
  check('row-only span control leaves the column UI', await page.locator('#guideSpanGroup').evaluate(element => element.hidden) && await page.locator('#guideSizeLabel').textContent() === 'Width');
  const verticalGuide = await page.locator('#guideBand').evaluate((band) => {
    const guide = band.getBoundingClientRect();
    const pane = document.getElementById('paneSpotlight').getBoundingClientRect();
    return { tall: guide.height > pane.height * .65, narrow: guide.width < pane.width * .2, center: (guide.left + guide.width / 2 - pane.left) / pane.width };
  });
  check('column guide is tall and narrow', verticalGuide.tall && verticalGuide.narrow, JSON.stringify(verticalGuide));
  check('column guide begins on the right side', verticalGuide.center > .55, verticalGuide.center.toFixed(2));
  await page.locator('#documentPane').evaluate((pane) => {
    const overlay = document.getElementById('paneSpotlight').getBoundingClientRect();
    pane.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: overlay.left + overlay.width * .3, clientY: overlay.top + overlay.height * .45 }));
  });
  await page.waitForTimeout(140);
  const movedCenter = await page.locator('#guideBand').evaluate((band) => {
    const guide = band.getBoundingClientRect();
    const pane = document.getElementById('paneSpotlight').getBoundingClientRect();
    return (guide.left + guide.width / 2 - pane.left) / pane.width;
  });
  check('column guide follows horizontal pointer movement', movedCenter < verticalGuide.center - .1, movedCenter.toFixed(2));
  await page.click('button[data-guide-orientation="row"]');
  check('legacy comfort settings default to row flow', await page.locator('#paneSpotlight').getAttribute('data-guide-orientation') === 'row');
  await closeReadingSettings(page);
  await toggleGuide(page);
  await openReadingSettings(page);
  await page.keyboard.press('Escape');
  check('Back folds an open reading-settings layer before leaving the paper', await page.locator('#comfortBar').evaluate(bar => bar.classList.contains('hidden')) && await page.locator('#readerPage').isVisible());
  // Leave with the tray open so reopening proves the tray is folded again.
  await openReadingSettings(page);
  await page.click('#zenExit');
  await page.waitForFunction(() => document.getElementById('readerPage').classList.contains('hidden') && !document.getElementById('libraryPage').classList.contains('hidden'));
  await page.locator('#selectedPaper .open-selected').click();
  await page.waitForFunction(() => !document.getElementById('readerPage').classList.contains('hidden') && document.querySelector('#textDocument .original'));
  check('reopening a paper folds a previously open settings tray', await page.evaluate(() => document.getElementById('comfortBar').classList.contains('hidden') && document.getElementById('comfortBtn').getAttribute('aria-expanded') === 'false' && !document.getElementById('guideTool').classList.contains('settings-open')));
  check('folding the tray preserves its saved reading values', await page.locator('#guideDimRange').inputValue() === '70' && await page.locator('button[data-guide-orientation="row"]').getAttribute('aria-pressed') === 'true');
  await page.evaluate(() => {
    const paragraph = document.querySelector('#textDocument .original');
    const node = paragraph.firstChild;
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, 20);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await page.waitForFunction(() => !document.getElementById('selectionCard').classList.contains('hidden'));

  check('Ask AI opens directly from a text selection', await page.locator('#selectionAskAi').isVisible());
  check('selection card stays compact', await page.locator('#selectionCard').evaluate(element => element.getBoundingClientRect().width <= 362));
  check('selected text still offers Define', await page.locator('#selectionExplain').isVisible());
  check('the note-specific thread button belongs to a saved note', !(await page.locator('#selectionNoteAi').isVisible()));

  await page.click('#selectionExplain');
  await page.waitForFunction(() => !document.getElementById('lookupCard').classList.contains('hidden'));
  check('definition opens inside the selection workspace', await page.locator('#lookupCard').evaluate(element => element.parentElement.id === 'selectionCard'));
  check('selected passage remains visible while defining', await page.locator('#selectionCard').isVisible() && (await page.locator('#selectionExcerpt').textContent()).length > 4);
  check('the selected words remain visibly selected on the paper', await page.evaluate(() => window.getSelection().toString().trim().length > 0));
  check('highlight and note actions remain available while defining', await page.locator('#selectionHighlight').isVisible() && await page.locator('#selectionAddNote').isVisible());
  await page.click('#lookupClose');
  check('closing the definition keeps the selected passage open', await page.locator('#selectionCard').isVisible());

  await page.click('#selectionAddNote');
  check('note action becomes the note workspace', await page.locator('#selectionCard').evaluate(element => element.classList.contains('note-open')));
  check('note action creates the supporting highlight', await page.evaluate(() => JSON.parse(localStorage.getItem('readingRoom.v1')).chapters[0].textHighlights.length === 1));
  check('a saved highlight still offers Define', await page.locator('#selectionExplain').isVisible());
  check('AI thread stays hidden for an empty note', !(await page.locator('#selectionNoteAi').isVisible()));

  await page.fill('#selectionNote', 'This is the bridge between the data sources.');
  await page.waitForFunction(text => (localStorage.getItem('readingRoom.v1') || '').includes(text), 'This is the bridge between the data sources.', { timeout: 5000 }); // typing saves after a pause
  check('note is saved on the highlight', await page.evaluate(() => JSON.parse(localStorage.getItem('readingRoom.v1')).chapters[0].textHighlights[0].note === 'This is the bridge between the data sources.'));
  check('AI thread appears after note text exists', await page.locator('#selectionNoteAi').isVisible());
  check('a note with no thread yet offers to start one', await page.locator('#selectionNoteAi').textContent().then(text => text.includes('Start AI thread')));

  await page.evaluate(() => {
    window.__aiPrompts = [];
    window.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async (text) => {
          window.__aiPrompts.push(text);
          return 'No. It adds a **secondary criterion**, not the objective function itself.\n\n- The base objective \\(Z_{opt}\\) is already fixed\n- It minimizes the *L1-norm* of \\(\\sum_i |v_i|\\)';
        },
        destroy() {}
      })
    };
  });
  await page.click('#selectionNoteAi');
  check('thread opens inside the note card', await page.locator('#selectionAiBox').isVisible());
  await page.waitForFunction(() => document.querySelector('#selectionAiThread .ai-turn.rich'));
  check('starting a thread asks the note itself', await page.evaluate(() => (window.__aiPrompts[0] || '').includes('This is the bridge between the data sources.')));
  check('the note becomes the first turn of the thread', await page.locator('#selectionAiThread .ai-turn.you').first().textContent().then(text => text.includes('bridge between the data sources')));
  check('the box stays empty for a follow-up instead of a retype', await page.locator('#selectionAiQuestion').inputValue() === '');
  check('bold Markdown renders instead of printing stars', await page.locator('#selectionAiThread .ai-turn.rich strong').first().textContent().then(text => text === 'secondary criterion'));
  check('italic Markdown renders too', await page.locator('#selectionAiThread .ai-turn.rich em').first().textContent().then(text => text === 'L1-norm'));
  check('bullets render as a list', await page.locator('#selectionAiThread .ai-turn.rich li').count() === 2);
  check('LaTeX renders as notation', await page.locator('#selectionAiThread .ai-math sub').first().textContent().then(text => text === 'opt') && await page.locator('#selectionAiThread .ai-math').first().textContent().then(text => text.startsWith('Z')));
  check('no raw Markdown or TeX delimiters survive', await page.locator('#selectionAiThread').textContent().then(text => !text.includes('**') && !text.includes('\\(') && !text.includes('_{')));
  check('a reply can never inject live markup', await page.locator('#selectionAiThread .ai-turn.rich').evaluate(turn => turn.querySelector('script') === null));

  await page.click('#selectionAiNew');
  await page.waitForFunction(() => window.__aiPrompts.length > 1);
  check('New thread asks the note again rather than an empty box', await page.evaluate(() => (window.__aiPrompts[1] || '').includes('This is the bridge between the data sources.')));
  await page.waitForFunction(() => document.querySelectorAll('#aiThreadPicker option').length === 3);
  check('New thread keeps the earlier conversation alongside it', await page.locator('#aiThreadPicker option').count() === 3);
  check('saved threads reach the library', await page.evaluate(() => JSON.parse(localStorage.getItem('readingRoom.v1')).chapters[0].aiThreads.length === 2));
  check('saved note is visible inside its thread', await page.locator('#selectionAiNoteText').textContent().then(text => text === 'This is the bridge between the data sources.'));
  check('generic context banner is replaced by the note itself', !(await page.locator('#selectionContext').isVisible()));
  check('thread returns to the note', await page.locator('#selectionAiBack').textContent().then(text => text.includes('Note')));
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileCard = await page.locator('#selectionCard').boundingBox();
  check('note thread stays on-screen on mobile', mobileCard && mobileCard.y >= 0 && mobileCard.y + mobileCard.height <= 844);
  check('note remains visible in the mobile thread', await page.locator('#selectionAiNoteText').isVisible());
  await page.click('#selectionAiBack');
  check('back restores the note editor', await page.locator('#selectionNote').isVisible());
  check('note survives the thread round trip', await page.locator('#selectionNote').inputValue().then(value => value.includes('bridge between')));
  check('a note that already has a thread offers to open it', await page.locator('#selectionNoteAi').textContent().then(text => text.includes('Open AI thread')));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.fill('#selectionNote', 'This is the bridge between the data sources. The second signal matters too.');
  await page.click('#selectionClose');
  await page.click('#textDocument mark[data-hl-id]');
  await page.waitForFunction(() => document.getElementById('selectionCard').classList.contains('note-open'));
  check('reopening the highlight never re-offers a fresh thread', await page.locator('#selectionNoteAi').textContent().then(text => text.includes('Open AI thread')));
  await page.click('#selectionNoteAi');
  await page.waitForFunction(() => !document.getElementById('selectionAiBox').classList.contains('hidden'));
  check('reopening a note returns to its thread', await page.locator('#selectionAiStatus').textContent().then(text => text.includes('Thread reopened')));
  check('reopening an edited note never re-asks the model', await page.evaluate(() => window.__aiPrompts.length === 2));
  check('the reopened thread still holds its earlier turns', await page.locator('#selectionAiThread .ai-turn').count() === 2);
  check('reopening starts no extra thread', await page.locator('#aiThreadPicker option').count() === 3);

  await page.click('#selectionClose');
  await page.evaluate(() => {
    const text = document.querySelectorAll('#textDocument .original')[1].firstChild;
    const range = document.createRange();
    range.selectNodeContents(text);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const paperState = () => page.evaluate(() => JSON.parse(localStorage.getItem('readingRoom.v1')).chapters[0]);
  const before = await paperState();
  await page.locator('#selectionAskAi').click();
  await page.locator('#selectionAiQuestion').waitFor({ state: 'visible' });
  check('opening passage chat waits for a question', await page.evaluate(() => window.__aiPrompts.length === 2));
  check('opening passage chat leaves the thread list untouched', (await paperState()).aiThreads.length === before.aiThreads.length);
  await page.fill('#selectionAiQuestion', 'What makes this paragraph realistic?');
  await page.click('#selectionAiSend');
  await page.waitForFunction(() => window.__aiPrompts.length === 3 && document.querySelector('#selectionAiThread .ai-turn.rich'));
  check('the question and selected passage reach the AI', await page.evaluate(() => window.__aiPrompts[2].includes('What makes this paragraph realistic?') && window.__aiPrompts[2].includes('A second paragraph keeps the paper realistic.')));
  const after = await paperState();
  check('passage chat saves a thread', after.aiThreads.length === before.aiThreads.length + 1);
  check('passage chat leaves highlights and notes untouched', ['textHighlights', 'readerHighlights', 'highlights', 'notes', 'readerNotes', 'pageNotes'].every(field => JSON.stringify(after[field]) === JSON.stringify(before[field])));
  check('selection and saved-note chats have no page errors', errors.length === 0, errors.join('; '));
  await browser.close();
  server.close();
  process.exit(failures ? 1 : 0);
})().catch(error => {
  console.error('FATAL', error);
  server.close();
  process.exit(1);
});
