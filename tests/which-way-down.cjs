// Run with node tests/which-way-down.cjs. Uses the real local homepage and iframe.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://garden.test';
const files = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2',
  png: 'image/png',
};

async function fixture(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  const ext = path.extname(file).slice(1);
  if (!file.startsWith(root + path.sep) || !existsSync(file)) return route.fulfill({ status: 404 });
  await route.fulfill({ body: await readFile(file), contentType: files[ext] || 'application/octet-stream' });
}

function denyMotion() {
  window.motionRequests = 0;
  for (const name of ['DeviceMotionEvent', 'DeviceOrientationEvent']) {
    const EventType = window[name] || class extends Event {};
    if (!window[name]) Object.defineProperty(window, name, { value: EventType });
    Object.defineProperty(EventType, 'requestPermission', {
      configurable: true,
      value: async () => {
        window.motionRequests++;
        return 'denied';
      },
    });
  }
}

async function checkSeedLayout(game) {
  // A high-resolution bitmap still needs to fit the visible game on replay.
  const { edges, glyphs } = await game.locator('#experiment[data-phase="seed"] #board').evaluate((board) => {
    const rect = board.getBoundingClientRect();
    const glyphs = [...document.querySelectorAll('#autoplay svg path')]
      .filter((path) => getComputedStyle(path).display !== 'none')
      .map((path) => path.getAttribute('class'));
    return { edges: [rect.left, rect.top, rect.right - innerWidth, rect.bottom - innerHeight], glyphs };
  });
  assert.ok(edges.every((edge) => Math.abs(edge) <= 1), 'Seed canvas must fill its frame. Edge offsets ' + edges);
  assert.deepEqual(glyphs, ['pause'], 'The pause icon must appear without the play triangle');
}

// Exercise the default route with no taps or motion samples. Record changes in
// the parent so the evidence survives even if the iframe changes documents.
async function growFromSeed() {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'no-preference',
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route('**/*', fixture);
    await page.addInitScript(denyMotion);
    const start = Date.UTC(2026, 0, 1, 12);
    await page.clock.install({ time: start });
    const frame = page.locator('#research-section iframe#over-the-wall');
    const game = frame.contentFrame();
    await page.goto(origin + '/#over-the-wall', { waitUntil: 'domcontentloaded' });
    await frame.scrollIntoViewIfNeeded();
    await game.locator('#experiment[data-phase="seed"]').waitFor();
    await checkSeedLayout(game);
    assert.equal(await game.locator('#pace').getAttribute('data-state'), 'watch');
    const fruit = ['vine', 'division', 'expansion', 'ripening'];
    await game.locator('#experiment').evaluate((plant, fruit) => {
      const log = (window.parent.growthLog = { phases: [], senses: [], headings: {}, earlyControls: [], ink: {} });
      const record = () => {
        if (!plant.isConnected) return;
        const phase = plant.dataset.phase;
        if (phase === 'light') {
          const sketch = plant.querySelector('#senses:not([hidden]) [aria-pressed="true"]')?.id;
          if (sketch && sketch !== log.senses.at(-1)) log.senses.push(sketch);
        }
        if (phase !== log.phases.at(-1)) {
          log.phases.push(phase);
          log.headings[phase] = plant.querySelector('#title').textContent;
          if (phase === 'reaching') log.senses.push('sun');
          if (fruit.includes(phase)) {
            // A working clock and clickable controls alone won't catch a
            // blank canvas on iOS. Sample the canopy, then each close-up.
            setTimeout(
              () => {
                if (plant.dataset.phase !== phase) return;
                const c = plant.querySelector('#board');
                const pixels = c
                  .getContext('2d')
                  .getImageData(c.width * 0.3, c.height * 0.28, c.width * 0.4, c.height * 0.29).data;
                log.ink[phase] = 0;
                for (let i = 0; i < pixels.length; i += 4) {
                  if (pixels[i + 1] > 175 && pixels[i + 3] > 128) log.ink[phase]++;
                }
              },
              phase === 'vine' ? 4400 : 1800,
            );
          }
        }
        if (plant.querySelector('#wall, #shoot')) log.earlyControls.push(phase);
      };
      record();
      new MutationObserver(record).observe(plant, {
        childList: true,
        subtree: true,
        attributeFilter: ['data-phase', 'aria-pressed'],
      });
    }, fruit);
    await page.clock.pauseAt(start + 60_000);
    // Stop at the handoff. Running far past it can now skip the bird entirely.
    async function advanceTo(selector, limit, step = 200) {
      const target = game.locator(selector);
      for (let t = 0; t < limit && !(await target.isVisible()); t += step) await page.clock.runFor(step);
      assert.ok(await target.isVisible(), 'Autoplay reaches ' + selector);
    }
    await advanceTo('#garden[data-stage="start"]', 85_000, 1000);
    const { phases, senses, headings, earlyControls, ink } = await page.evaluate(() => window.growthLog);
    assert.equal(headings.seed, 'The Life of a Tomato');
    assert.equal(headings.vine, 'Summer');
    assert.equal(headings.returning, 'Summer');
    assert.deepEqual(
      senses,
      ['hear', 'smell', 'taste', 'feel', 'sun'],
      'Autoplay shows each sketch before the shoot turns toward the light',
    );
    let previous = -1;
    for (const phase of [
      'seed',
      'ready',
      'growing',
      'explained',
      'rising',
      'light',
      'reaching',
      'lit',
      ...fruit,
    ]) {
      const index = phases.indexOf(phase);
      assert.ok(index > previous, 'Expected ' + phase + ' in sequence, saw ' + phases.join(' → '));
      previous = index;
    }
    for (const phase of fruit) assert.ok(ink[phase] > 250, 'Drawing stays visible during ' + phase);
    assert.deepEqual(earlyControls, [], 'No chapter links or next buttons while the tomato grows');
    assert.equal(await page.evaluate(() => window.motionRequests), 0);
    assert.ok(await game.locator('#bird').isVisible(), 'The ripe plant opens the playable bird session');
    assert.ok(await game.locator('#tomato0').isEnabled());
    assert.ok(await game.locator('#experiment').isHidden());

    // Watching from seed to flight takes no input. Both choices stay
    // available for a few seconds before the game continues on its own.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const stage = () => game.locator('#garden').getAttribute('data-stage');
    const press = (id) => game.locator('#' + id).evaluate((el) => el.click());
    const resuming = '#wallPace[data-state="resume"]';
    assert.equal(await game.locator('#bird').getAttribute('aria-label'), 'Call the bird');
    assert.match(await game.locator('#tomato0').getAttribute('aria-label'), /Drop ripe tomato/);
    assert.ok(await game.locator('#choice').isHidden());
    assert.equal(await game.locator('#caption').textContent(), '');
    assert.equal(await game.locator('#wallPace').textContent(), 'Play or watch');
    await page.clock.runFor(2000);
    assert.equal(await stage(), 'start');
    await advanceTo(resuming, 2000);
    await advanceTo('#choice', 1600);
    assert.equal(await stage(), 'visit');
    await page.clock.runFor(2200);
    assert.ok(await game.locator('#feed').isVisible());
    assert.ok(await game.locator('#shoo').isVisible());
    await advanceTo(resuming, 1200);
    await advanceTo('#garden[data-stage="crossing"]', 1400);
    assert.equal(await game.locator('#wallPace').getAttribute('data-state'), 'watch');
    await press('notes');
    await page.clock.runFor(5_000);
    assert.ok(await game.locator('#journal[open]').isVisible());
    assert.equal(await stage(), 'crossing', 'Reading a field note pauses the automatic flight');
    await press('return');
    await page.clock.runFor(3_000);
    assert.notEqual(await stage(), 'crossing', 'Closing the note lets the bird finish flying without another tap');

    // Take over during the cue, read a note, then send the bird away.
    await press('again');
    await advanceTo(resuming, 4000);
    await press('hint');
    await page.clock.runFor(1500);
    assert.equal(await stage(), 'start', 'A hint gives the visitor time to try it');
    await press('notes');
    await page.clock.runFor(5000);
    assert.equal(await stage(), 'start', 'Reading field notes suspends the idle timer');
    await press('return');
    await press('tomato0');
    await advanceTo('#choice', 800);
    await advanceTo(resuming, 3400);
    await press('shoo');
    await page.clock.runFor(2000);
    assert.equal(await stage(), 'fallen', 'Shooing the bird overrides automatic sharing');
    await advanceTo('#choice', 3200);
    assert.match(await game.locator('#tomato0').getAttribute('aria-label'), /Let the bird eat/);
    await press('feed');
    await page.clock.runFor(500);
    assert.equal(await stage(), 'crossing', 'Explicit sharing skips the wait');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // A separate visit can hold a stage indefinitely and resume it.
    await page.clock.resume();
    await page.goto(origin + '/?experiment=gravity#over-the-wall', { waitUntil: 'domcontentloaded' });
    await frame.scrollIntoViewIfNeeded();
    const ready = game.locator('#experiment[data-phase="ready"]');
    await ready.waitFor();
    const toggle = game.locator('#autoplay');
    await toggle.tap();
    await page.clock.pauseAt(start + 205_000);
    await page.clock.runFor(12_000);
    assert.ok(await ready.isVisible(), 'Pause holds the root even after the normal delay');
    assert.equal(await game.locator('#pace').getAttribute('data-state'), 'paused');
    await toggle.evaluate((button) => button.click());
    await page.clock.runFor(8_000);
    assert.ok(await ready.isHidden(), 'Resume lets the root continue on its own');

    await page.clock.resume();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(origin + '/?experiment=fruit#over-the-wall', { waitUntil: 'domcontentloaded' });
    await frame.scrollIntoViewIfNeeded();
    await game.locator('#divide').waitFor();
    await page.clock.pauseAt(start + 250_000);
    await playFruit(page, game);
    assert.deepEqual(errors, []);
    console.log('Passed WebKit seed → root → senses → shoot → vine → division → expansion → ripening → bird');
  } finally {
    await browser.close();
  }
}

// Reduced motion makes taps immediate. Step the clock explicitly to check
// that the drawing stays in the player's hands for 1.5 active seconds.
async function playFruit(page, game) {
  const el = (id) => game.locator('#' + id);
  const picture = () => el('board').evaluate((canvas) => canvas.toDataURL());
  const pace = () => el('pace').getAttribute('data-state');
  const ink = game.locator('#pace .ink');
  async function center(id) {
    const { x, y, width, height } = await el(id).boundingBox();
    return [x + width / 2, y + height / 2];
  }
  async function advanceTo(id) {
    for (let i = 0; i < 36 && !(await el(id).isVisible()); i++) await page.clock.runFor(500);
    assert.ok(await el(id).isVisible(), 'Growth continues automatically to ' + id);
  }

  const fruit = await center('divide');
  assert.equal(await pace(), 'play');
  // Count descendants in each original piece of fruit tissue. Tapping a
  // daughter should add another cell in that same patch of the tomato.
  await el('board').evaluate(() => {
    const draw = FruitDrawing.draw;
    const leaves = (node) =>
      node.children?.length ? node.children.reduce((n, child) => n + leaves(child), 0) : 1;
    FruitDrawing.draw = (ctx, box, state, ...args) => {
      window.cellCounts = state.fruit.cells.map(leaves);
      return draw(ctx, box, state, ...args);
    };
  });
  const counts = () => el('board').evaluate(() => window.cellCounts);
  const cellBox = await el('divide').boundingBox();
  const position = { x: cellBox.width * 0.815, y: cellBox.height * 0.585 };
  const whole = await picture();
  await el('divide').tap({ position });
  assert.ok(whole !== (await picture()), 'Tapping divides a cell');
  const first = await counts();
  const tapped = first.indexOf(2);
  assert.ok(tapped >= 0 && first.every((n, i) => i === tapped || n === 1));
  await page.clock.runFor(800);
  assert.equal(await pace(), 'explore');
  assert.ok(await ink.isHidden());
  await page.clock.runFor(300);
  assert.equal(await pace(), 'resume');
  assert.ok(await ink.isVisible());
  const widthBefore = (await ink.boundingBox()).width;
  await page.clock.runFor(250);
  assert.ok((await ink.boundingBox()).width > widthBefore, 'The resume line grows');
  assert.deepEqual(await counts(), first, 'Autoplay has not added any walls');

  await el('divide').tap({ position });
  const second = first.slice();
  second[tapped]++;
  assert.deepEqual(await counts(), second, 'Splitting a daughter stays within the same original cell');
  for (let i = 0; i < 8; i++) {
    await el('divide').tap({ position });
    second[tapped]++;
    assert.deepEqual(await counts(), second, 'Magnification keeps the same patch under the fingertip');
  }
  await page.clock.runFor(800);
  assert.equal(await pace(), 'explore', 'A new tap restarts the quiet interval');
  assert.ok(await ink.isHidden());
  await page.clock.runFor(300);
  assert.equal(await pace(), 'resume');
  assert.deepEqual(await counts(), second);
  const toggle = () => el('autoplay').evaluate((button) => button.click());
  await toggle();
  await page.clock.runFor(6_000);
  assert.equal(await pace(), 'paused');
  assert.deepEqual(await counts(), second);
  await toggle();
  await page.clock.runFor(80);
  assert.ok(['watch', 'play'].includes(await pace()), 'Resume bypasses the remaining countdown');
  assert.notDeepEqual(await counts(), second, 'Another cell starts dividing immediately after Resume');

  await advanceTo('water');
  const small = await picture();
  await page.mouse.move(...(await center('water')));
  await page.mouse.down();
  await page.mouse.move(...fruit, { steps: 8 });
  await page.mouse.up();
  assert.ok(small !== (await picture()), 'Dragging water to the fruit changes its cells');

  await advanceTo('ripen');
  const redInk = () =>
    el('board').evaluate((canvas) => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 150 && pixels[i] > 1.5 * pixels[i + 1] && pixels[i + 3] > 128) count++;
      }
      return count;
    });
  // Start on the thumb. Capturing its pointer on the input can break native
  // dragging in WebKit even when taps and arrow keys still work.
  const slider = el('ripen');
  await slider.press('Home');
  const { x, y, width, height } = await slider.boundingBox();
  await page.mouse.move(x + width * 0.05, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.95, y + height / 2, { steps: 8 });
  await page.clock.runFor(6_000);
  assert.equal(await pace(), 'explore', 'Holding the thumb cannot exhaust the countdown');
  assert.ok(await slider.isVisible());
  await page.mouse.up();
  const ripe = await redInk();
  await page.mouse.down();
  await page.mouse.move(x + width * 0.05, y + height / 2, { steps: 8 });
  await page.mouse.up();
  assert.ok(ripe > (await redInk()) + 250, 'Rewinding turns the red fruit green again');
  await slider.press('End');
  assert.equal(await slider.inputValue(), '100');
  await page.clock.runFor(1_350);
  assert.equal(await pace(), 'resume');
  assert.ok(await slider.isVisible(), 'A ripe fruit still allows a rewind during the countdown');
  await page.clock.runFor(250);
  assert.ok(await slider.isHidden(), 'The time-lapse resumes 1.5 seconds after the last input');
  await el('reset').tap();
  assert.ok(await game.locator('#experiment[data-phase="seed"]').isVisible(), 'Reset returns to the seed');
  assert.ok(await el('ripen').isHidden());
}

async function play(touch) {
  const engine = touch ? webkit : chromium;
  const browser = await engine.launch(
    touch || existsSync(engine.executablePath()) ? {} : { channel: 'chrome' },
  );
  try {
    const page = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
      viewport: touch ? { width: 320, height: 568 } : { width: 1320, height: 830 },
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', fixture);
    if (touch) await page.addInitScript(denyMotion);

    const frame = page.locator('#research-section iframe#over-the-wall');
    const game = frame.contentFrame();
    const el = (id) => game.locator('#' + id);
    const phase = (name) => game.locator('#experiment[data-phase="' + name + '"]');
    async function open(query) {
      await page.goto(origin + '/?' + query + '#over-the-wall', { waitUntil: 'domcontentloaded' });
      await frame.scrollIntoViewIfNeeded();
    }
    async function ready() {
      await phase('ready').waitFor();
      await el('soil').waitFor();
      assert.ok(await el('soil').isEnabled());
      assert.equal(await el('soil').evaluate((node) => node.tabIndex), 0);
    }
    // Sample the pose supplied to the drawing, independently of where the
    // board moves during the reveal. Guess coordinates are in soil radii.
    async function watchSoil() {
      await el('board').evaluate(() => {
        const draw = RootDrawing.frame;
        RootDrawing.frame = (canvas, layout, state, tr) => {
          const { rotation, guess, sun } = state;
          window.soilPose = { rotation, guess: guess ? { x: guess.x, y: guess.y } : null, sun };
          return draw(canvas, layout, state, tr);
        };
      });
    }
    const pose = () => el('board').evaluate(() => window.soilPose);
    async function checkGuess(steps, x, y) {
      const { rotation, guess } = await pose();
      assert.ok(Math.abs(rotation - (steps * Math.PI) / 12) < 0.01, 'Only the turn buttons rotate the soil');
      assert.ok(guess, 'The prediction is visible');
      assert.ok(Math.abs(guess.x - x) < 0.04 && Math.abs(guess.y - y) < 0.04, 'Mark stays at the guess');
    }
    async function explained(text) {
      await phase('explained').waitFor({ timeout: touch ? 1600 : 8000 });
      await el('explanation').filter({ hasText: text }).waitFor();
    }
    async function startShoot() {
      // The plant itself remains a shortcut for people who try it.
      if (touch) await el('soil').tap();
      else {
        await el('soil').press('Enter');
        await phase('rising').waitFor();
      }
    }
    async function followShoot() {
      await startShoot();
      await phase('light').waitFor({ timeout: 3500 });
      await el('sun').waitFor();
      assert.equal(await el('sun').evaluate((node) => node.tabIndex), 0);
    }
    async function explore() {
      const studies = new Set();
      for (const [id, english, chinese] of [
        ['hear', /vibration/i, /振动/],
        ['smell', /scent/i, /气味/],
        ['taste', /nitrate/i, /硝酸盐/],
        ['feel', /stone/i, /石头/],
      ]) {
        if (touch) await el(id).tap();
        else await el(id).press('Enter');
        assert.equal(await el(id).getAttribute('aria-pressed'), 'true');
        assert.equal(await game.locator('#senses [aria-pressed=true]').count(), 1);
        assert.match(await el('explanation').innerText(), touch ? chinese : english);
        assert.ok(await el('study').isVisible());
        studies.add(await el('study').getAttribute('href'));
      }
      assert.equal(studies.size, 4);
    }
    async function lit(text) {
      // In reduced motion the growth phase can last only a frame.
      if (!touch) await phase('reaching').waitFor();
      await phase('lit').waitFor({ timeout: touch ? 1600 : 5500 });
      await el('explanation').filter({ hasText: text }).waitFor();
    }
    async function tapSky(side) {
      const sun = el('sun');
      const { width, height } = await sun.boundingBox();
      await sun.tap({ position: { x: width * (side < 0 ? 0.18 : 0.82), y: height / 2 } });
    }
    async function interruptedDrag(pointerId, end, from, to) {
      const last = await el('sun').evaluate((sun, { pointerId, end, from, to }) => {
        const { left, top, width, height } = sun.getBoundingClientRect();
        const send = (type, x) => sun.dispatchEvent(new PointerEvent(type, {
          bubbles: true, pointerType: 'touch', pointerId, isPrimary: true,
          clientX: left + width * x, clientY: top + height / 2,
        }));
        // A synthetic touch has no native pointer for WebKit to capture.
        sun.setPointerCapture = () => {};
        try {
          send('pointerdown', from);
          send('pointermove', to);
          const last = window.soilPose.sun;
          send(end, 0.5); // The browser reports the centre on release.
          return last;
        } finally {
          delete sun.setPointerCapture;
        }
      }, { pointerId, end, from, to });
      assert.ok(last * (to - 0.5) > 0, 'The dragged sun crosses to the chosen side');
      assert.equal((await pose()).sun, last, end + ' does not reset the sun');
      await game.locator('#experiment[data-phase="lit"] #pace[data-state="explore"]').waitFor({ timeout: 1600 });
      assert.equal((await pose()).sun, last, end + ' preserves the last visible position');
    }
    async function expectSunRight() {
      const boardFrame = await (await frame.elementHandle()).contentFrame();
      // Reduced motion gets only a few frames to apply the new direction.
      await boardFrame.waitForFunction(() => window.soilPose.sun > 0, null, { timeout: touch ? 300 : 1200 });
    }
    async function inspectShoot(name) {
      const activate = (id) => (touch ? el(id).tap() : el(id).press('Enter'));
      await activate('closer');
      await game.locator('#detail[open]').waitFor();
      assert.equal(await el('name').innerText(), name);
      await activate('dismiss');
      await el('detail').waitFor({ state: 'hidden' });
      assert.ok(await phase('lit').isVisible());
    }

    if (!touch) {
      await open('');
      await checkSeedLayout(game);
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
    await open('ending=1');
    await game.locator('#recap[data-complete="true"]').waitFor();
    assert.equal(await el('grow').count(), 0);
    const replay = el('hint').filter({ hasText: 'Play again' });
    if (touch) await replay.tap();
    else {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await replay.press('Enter');
    }
    await checkSeedLayout(game);
    if (touch) {
      await ready();
      await watchSoil();
      const action = await el('soil').evaluate((soil) => getComputedStyle(soil).touchAction);
      assert.match(action, /auto|pan-y|manipulation/, 'The soil allows vertical page scrolling');
      const requests = () =>
        el('experiment').evaluate(() => window.motionRequests + window.parent.motionRequests);
      assert.equal(await requests(), 0, 'Motion permission must wait for a gesture');
      await el('motion').tap();
      assert.ok((await requests()) > 0, 'The motion control requested permission');
      await el('soil').tap();
      await explained(/gravity/i);
      await checkGuess(0, 0, 0);

      // The homepage language switch should translate the existing result in place.
      await page.locator('#hamburgerBtn').tap();
      await page.locator('#languageToggle').tap();
      if ((await page.locator('#hamburgerBtn').getAttribute('aria-expanded')) === 'true')
        await page.locator('#hamburgerBtn').tap();
      await explained(/重力/);
      await el('reset').tap();
      await ready();
      assert.equal((await pose()).guess, null, 'Reset clears the prediction');
      await el('turnRight').tap();
      assert.ok(await phase('ready').isVisible(), 'A turn leaves time to guess');
      const { width, height } = await el('soil').boundingBox();
      await el('soil').tap({ position: { x: width * 0.65, y: height * 0.75 } });
      await explained(/重力/);
      await checkGuess(1, 0.3, 0.5);
      await el('retry').tap();
      await ready();
      assert.equal((await pose()).guess, null, 'Retry starts with a clean drawing');
      await el('soil').tap({ position: { x: width * 0.52, y: height * 0.88 } });
      await explained(/猜中/);
      await checkGuess(0, 0.04, 0.76);
      await followShoot();
      await explore();
      await tapSky(-1);
      await lit(/光/);
      assert.ok((await pose()).sun < 0, 'Tapping the left side moves the sun left');
      await tapSky(1);
      await expectSunRight();
      await inspectShoot('向光性');
      await open('experiment=senses');
      await phase('light').waitFor();
      assert.ok(await el('study').isHidden());
      await el('hear').tap();
      await el('sun').tap();
      await lit(/光/);
      await el('reset').tap();
      await ready();

      await open('experiment=senses');
      await phase('light').waitFor();
      await watchSoil();
      await el('smell').tap();
      await interruptedDrag(7, 'pointercancel', 0.5, 0.8);
      await interruptedDrag(8, 'lostpointercapture', 0.8, 0.2);
      await interruptedDrag(9, 'pointerup', 0.2, 0.8);
      await phase('vine').waitFor(); // No stranded finger can block autoplay.
    } else {
      await open('experiment=gravity');
      await ready();
      await watchSoil();
      // Even rapid turns add up. Committing the prediction never turns it again.
      await el('turnLeft').dblclick();
      await el('turnRight').press('Enter');
      assert.ok(await phase('ready').isVisible());
      const { width, height } = await el('soil').boundingBox();
      await el('soil').click({ position: { x: width * 0.3, y: height * 0.7 } });
      await phase('pause').waitFor();
      await phase('growing').waitFor();
      await checkGuess(-1, -0.4, 0.4);
      await explained(/gravity/i);
      await checkGuess(-1, -0.4, 0.4);
      await followShoot();
      await explore();
      const sun = await el('sun').boundingBox();
      const y = sun.y + sun.height / 2;
      await page.mouse.move(sun.x + sun.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(sun.x + sun.width * 0.9, y, { steps: 12 });
      assert.ok((await pose()).sun > 0, 'The sun tracks the first drag before release');
      await page.mouse.up();
      await phase('reaching').waitFor();
      await page.mouse.down();
      await page.mouse.move(sun.x + sun.width * 0.1, y, { steps: 8 });
      assert.ok((await pose()).sun < 0, 'A second drag can reverse the light while the shoot grows');
      await page.mouse.up();
      await lit(/light/i);
      assert.ok((await pose()).sun < 0, 'The shoot finishes facing the last chosen direction');
      await inspectShoot('Phototropism');
      await page.mouse.move(sun.x + sun.width * 0.1, y);
      await page.mouse.down();
      await page.mouse.move(sun.x + sun.width * 0.5, y, { steps: 6 });
      assert.match(await el('explanation').textContent(), /straight up/, 'The caption follows a held drag');
      await page.mouse.move(sun.x + sun.width * 0.1, y, { steps: 6 });
      assert.match(await el('explanation').textContent(), /shaded side/);
      await page.mouse.up();
      await page.waitForTimeout(380);
      assert.ok((await pose()).sun < 0, 'A drag back to the starting point is not a tap');
      await el('sun').press('ArrowRight');
      await expectSunRight();

      for (const key of ['Space', 'Enter']) {
        await el('reset').press('Enter');
        await ready();
        await el('soil').press('ArrowRight');
        assert.ok(await phase('ready').isVisible(), 'Moving the prediction does not commit it');
        await el('soil').press(key);
        await phase('pause').waitFor();
      }
      // Advance as soon as the root result appears, then interrupt the camera
      // move. The next turn must start cleanly and finish in the other direction.
      await phase('explained').waitFor();
      await startShoot();
      await page.waitForTimeout(400);
      assert.ok(await phase('rising').isVisible());
      await el('reset').press('Enter');
      await ready();
      assert.ok(await el('sun').isHidden());
      assert.ok(await el('hear').isHidden());
      await el('turnLeft').press('Space');
      await el('soil').press('ArrowLeft');
      await el('soil').press('Enter');
      await phase('pause').waitFor();
      await explained(/gravity/i);
      await followShoot();
      await el('sun').press('ArrowLeft');
      await lit(/light/i);
      assert.ok((await pose()).sun < 0, 'ArrowLeft moves the light to the left');
    }
    assert.deepEqual(errors, []);
    console.log(
      'Passed root and shoot',
      touch ? 'WebKit, denied motion, tap prediction, EN/ZH' : 'Chromium, turns, prediction, keyboard',
    );
  } finally {
    await browser.close();
  }
}

// A real WebKit layout and permission gesture with controlled orientation
// samples. The device frame turns even if the viewport remains in portrait.
async function simulatedTilt() {
  const browser = await webkit.launch();
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    await p.route('**/*', fixture);
    await p.addInitScript(() => {
      const T = window.DeviceOrientationEvent || class extends Event {};
      if (!window.DeviceOrientationEvent)
        Object.defineProperty(window, 'DeviceOrientationEvent', { value: T });
      Object.defineProperty(T, 'requestPermission', { value: async () => 'granted', configurable: true });
      window.displayAngle = 0;
      Object.defineProperty(screen, 'orientation', {
        value: {
          get angle() {
            return window.displayAngle;
          },
        },
        configurable: true,
      });
    });
    await p.goto(origin + '/?experiment=gravity#over-the-wall', { waitUntil: 'domcontentloaded' });
    const f = p.frameLocator('#over-the-wall');
    const phase = (name) => f.locator('#experiment[data-phase="' + name + '"]');
    await phase('ready').waitFor();
    const sample = (beta, gamma, angle) =>
      p.evaluate(
        ([beta, gamma, angle]) => {
          window.displayAngle = angle;
          const event = new Event('deviceorientation');
          Object.assign(event, { beta, gamma });
          window.dispatchEvent(event);
        },
        [beta, gamma, angle],
      );
    async function trial(beta, gamma, angle) {
      await f.locator('#motion').tap();
      await f.locator('#motion[aria-pressed=true]').waitFor();
      await sample(0, 0, 0);
      await sample(85, 0, 0);
      await sample(beta, gamma, angle);
      await phase('explained').waitFor();
      // Measure the centroid of the new red root below the central point
      // of the soil, away from the coat, caption and down arrow.
      const offset = await f.locator('#board').evaluate((canvas) => {
        const ctx = canvas.getContext('2d'),
          bounds = document.querySelector('#soil').getBoundingClientRect();
        const d = canvas.width / canvas.clientWidth;
        const r = Math.floor((bounds.width * d) / 2);
        const data = ctx.getImageData(
          Math.round(bounds.left * d),
          Math.round(bounds.top * d),
          r * 2,
          r * 2,
        ).data;
        let n = 0,
          sum = 0;
        for (let y = Math.round(1.2 * r); y < r * 1.8; y++) {
          for (let x = Math.round(0.25 * r); x < r * 1.75; x++) {
            const k = (y * r * 2 + x) * 4;
            if (data[k] > 210 && data[k + 1] < 150 && data[k + 3] > 150) {
              n++;
              sum += (x - r) / r;
            }
          }
        }
        return n === 0 ? 0 : sum / n;
      });
      await f.locator('#closer').tap();
      await f.locator('#detail[open]').waitFor();
      await f.locator('#dismiss').tap();
      await f.locator('#reset').tap();
      await phase('ready').waitFor();
      return offset;
    }
    const locked = await trial(0, 89, 0);
    assert.ok(locked < -0.15, 'right turn under portrait lock');
    const auto = await trial(0, 89, 270);
    assert.ok(Math.abs(locked - auto) < 0.05, 'same turn on an automatically rotating screen');
    const opposite = await trial(0, -89, 0);
    assert.ok(opposite > 0.15, 'opposite tilt mirrors the experiment');
    await f.locator('#motion').tap();
    await sample(85, 0, 0);
    await sample(0, 89, 0);
    await f.locator('#reset').tap();
    await phase('ready').waitFor();
    await p.waitForTimeout(600);
    assert.ok(await phase('ready').isVisible(), 'Reset cancels a pending tilt');
    assert.deepEqual(errors, []);
    console.log('Passed WebKit simulated portrait lock, autorotation, reverse, reset and cell detail');
  } finally {
    await browser.close();
  }
}

(async () => {
  await growFromSeed();
  await simulatedTilt();
  await play(true);
  await play(false);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
