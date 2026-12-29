// Run with node tests/over-the-wall.cjs. Uses Playwright's WebKit and Chrome.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://garden.test';
const seasonTimeout = 30_000;
const files = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2',
  png: 'image/png',
};

// Serve real homepage and game assets in memory. No network or editor state.
async function fixture(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  const ext = path.extname(file).slice(1);
  if (!file.startsWith(root + path.sep) || !existsSync(file)) return route.fulfill({ status: 404 });
  await route.fulfill({ body: await readFile(file), contentType: files[ext] || 'application/octet-stream' });
}

const sequence = {
  en: /seed.*root.*shoot.*sense.*flower.*fruit.*divid.*expand.*ripe.*bird.*seed.*rain/is,
  zh: /种子.*根.*芽.*感知.*花.*果实.*分裂.*膨大.*成熟.*小鸟.*种子.*雨/s,
};

async function checkSurface(scope) {
  assert.equal(
    await scope.locator('#medium, #marker, #chalk, #board, [data-board], [data-paper]').count(),
    0,
  );
  const background = await scope.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);
  assert.equal(background, 'rgb(16, 18, 17)', 'The marker drawing stays on charcoal');
}

async function checkDiagram(scope, language, timeout = 15_000) {
  const canvas = scope.locator('#recap[data-complete="true"]');
  // Allow for the 8.4-second recap, including the wipe and handwritten closing line.
  await canvas.waitFor({ timeout });
  assert.ok(await scope.locator('#inspectFruit').isVisible(), 'The finished tomato can be explored');
  assert.equal(await scope.locator('#grow').count(), 0, 'Only Play again starts a new life cycle');
  assert.ok(await scope.locator('#again').isHidden(), 'No competing bird chapter reset on the recap');
  assert.equal((await scope.locator('#hint').textContent()).trim(), language === 'zh' ? '再玩一次' : 'Play again');
  const description = await canvas.getAttribute('aria-label');
  assert.match(description, sequence[language]);
  assert.match(description, language === 'en' ? /yellow/i : /变黄/);
  assert.match(description, language === 'en' ? /nitrogen/i : /氮/);
  assert.match(description, language === 'en' ? /old plant.*decompos.*nutrients.*soil/i : /老植株.*分解.*养分.*土壤/);
  assert.match(
    description,
    language === 'en' ? /water.*nutrients.*under the wall.*new roots/i : /水.*养分.*墙底.*新根/,
  );
  const closing =
    language === 'zh' ? '大自然有太多值得我们学习的地方。' : 'There’s so much we can learn from nature.';
  assert.ok(description.endsWith(closing), 'The recap ends with the closing line in the selected language');
  assert.doesNotMatch(description, /mushrooms?|蘑菇/i);
  assert.doesNotMatch(description, /A meal for a ride|一顿饭，换一趟顺风车/i);
  assert.equal(
    await scope.locator('#description').textContent(),
    description,
    'The live region follows the drawing',
  );
  const corner = await canvas.evaluate((el) => Array.from(el.getContext('2d').getImageData(0, 0, 1, 1).data));
  assert.deepEqual(corner, [16, 18, 17, 255], 'The drawing uses the same charcoal after the wipe');
  await checkSurface(scope);
}

async function play(engine, touch) {
  const browser = await engine.launch(
    touch || existsSync(engine.executablePath()) ? {} : { channel: 'chrome' },
  );
  try {
    const page = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
      viewport: touch ? { width: 390, height: 844 } : { width: 1320, height: 830 },
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', fixture);
    await page.goto(origin + '/?preview=wall#over-the-wall', { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#plantFlux,script[src*="plant-flux"]').count(), 0);
    const frame = page.locator('#research-section iframe#over-the-wall');
    await frame.scrollIntoViewIfNeeded();
    const game = frame.contentFrame();
    const el = (id) => game.locator('#' + id);
    const act = async (id) => (touch ? el(id).tap() : el(id).press('Enter'));
    const wait = (text) => game.locator('#caption').filter({ hasText: text }).waitFor();
    async function replayFromSeed(scope = game, language = 'en') {
      const playAgain = scope.locator('#hint');
      if (touch) await playAgain.tap();
      else await playAgain.press('Enter');
      // Wait for the live seed scene, not just the disappearance of the recap.
      await scope.locator('#experiment[data-phase="seed"] #title')
        .filter({ hasText: language === 'zh' ? '一株番茄的一生' : 'The Life of a Tomato' })
        .waitFor();
      assert.match(await scope.locator('#prompt').textContent(), language === 'zh' ? /春雨.*根/ : /Spring rain.*root/);
      assert.ok(await scope.locator('#garden').isHidden(), 'Replay leaves the bird chapter');
      assert.ok(await scope.locator('#recap').isHidden());
      assert.ok(await scope.locator('#inspectFruit').isHidden());
      assert.ok(await scope.locator('#redraw').isHidden());
      await scope.locator('#experiment[data-phase="ready"] #soil').waitFor();
    }
    await el('bird').waitFor();
    await checkSurface(game);
    async function switchLanguage() {
      const menu = page.locator('#hamburgerBtn');
      if (await menu.isVisible()) await menu.tap();
      await page.locator('#languageToggle').tap();
      if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.tap();
    }
    assert.equal(await el('fault').isVisible(), false);
    assert.equal(await el('sound').getAttribute('aria-pressed'), 'false');
    await act('hint');
    await wait('come loose');
    await act('tomato3');
    await wait('Still green');
    await wait('Tap the sun');
    assert.equal(await el('garden').getAttribute('data-stage'), 'start');
    await act('sun');
    await wait('turn red');
    await act('again');
    await game.locator('#garden[data-stage="start"] #bird').waitFor();
    assert.equal(await el('caption').textContent(), '', 'Start over resets the current bird challenge');
    if (!touch) {
      const r = await el('tomato1').boundingBox(),
        wall = await el('wall').boundingBox();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(wall.x + wall.width, r.y + r.height / 2, { steps: 10 });
      await page.mouse.up();
      await wait('Thud');
      await el('feed').waitFor();
      await act('again');
    }
    await act('tomato2');
    await el('shoo').waitFor();
    assert.equal(await el('garden').getAttribute('data-stage'), 'visit', 'Dropping a ripe tomato calls the bird');
    assert.ok(await el('feed').isVisible(), 'Both choices are available when the bird arrives');
    await act('shoo');
    await wait('You kept');
    await act('tomato2');
    await el('feed').waitFor();
    // Keep the old values too. In reduced motion, the seedling and the
    // completed board can appear within a single animation frame.
    await el('garden').evaluate((garden) => {
      window.seasons = [];
      window.headings = {};
      const stages = new MutationObserver((changes) => {
        for (const change of changes) window.seasons.push(change.oldValue);
        window.headings[garden.dataset.stage] = garden.querySelector('#title').textContent;
        if (garden.dataset.stage !== 'won') return;
        // Before the wipe, sample the stems and the sky above the wall.
        const canvas = garden.querySelector('#life');
        const { width: w, height: h } = canvas;
        function whiteInk(x, y, width, height) {
          const { data } = canvas.getContext('2d').getImageData(w * x, h * y, w * width, h * height);
          let ink = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] > 185 && data[i + 1] > 185 && data[i + 2] > 185 && data[i + 3] > 180) ink++;
          }
          return ink;
        }
        window.shoots = [0.06, 0.72].map((x) => whiteInk(x, 0.54, 0.2, 0.08));
        window.sunInk = whiteInk(0.47, 0.2, 0.06, 0.18);
      });
      stages.observe(garden, { attributeFilter: ['data-stage'], attributeOldValue: true });
    });
    await act('feed');
    await wait('carries a seed');
    await act('notes');
    await el('note-title').filter({ hasText: 'Did the seed survive?' }).waitFor();
    if (touch) {
      await switchLanguage();
      await wait('小鸟带着一粒种子');
      assert.equal(await el('title').textContent(), '夏天', 'The paused flight translates in place');
    }
    assert.equal(await el('garden').getAttribute('data-stage'), 'crossing');
    assert.equal(await el('wallPace').getAttribute('data-state'), 'watch');
    await act('return');
    // Sharing is the last decision. The spring shower runs on its own.
    if (touch) {
      // Reduced motion holds one frame. Sample above the wall and then
      // down to just above the soil in the portrait phone layout.
      const rain = game.locator('#garden[data-stage="rain"] #life');
      await rain.waitFor({ timeout: seasonTimeout });
      const { wet, cloud } = await rain.evaluate((canvas) => {
        const { width: w, height: h } = canvas;
        const { data } = canvas.getContext('2d').getImageData(0, 0, w, h * 0.73);
        const wet = [false, false, false];
        let cloud = false;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 100) continue;
          if (data[i + 2] - data[i] > 55) wet[Math.floor(((i / 4) % w) * 3 / w)] = true;
          if (i / 4 < w * h * 0.42 && data[i] > 215 && data[i + 2] > 215) cloud = true;
        }
        return { wet, cloud };
      });
      assert.deepEqual(wet, [true, true, true], 'Rain reaches all three thirds of the garden');
      assert.equal(cloud, false, 'The sky above the wall is clear of cloud outlines');
    }
    await game.locator('#garden[data-stage="recap"]').waitFor({ timeout: seasonTimeout });
    const { trail, headings, shoots, sunInk } = await el('garden').evaluate((garden) => ({
      trail: [...window.seasons, garden.dataset.stage],
      headings: window.headings,
      shoots: window.shoots,
      sunInk: window.sunInk,
    }));
    assert.deepEqual(
      [headings.crossing, headings.senescing, headings.withering, headings.rain],
      touch ? ['Summer', '秋天', '冬天', '春天'] : ['Summer', 'Autumn', 'Winter', 'Spring'],
      'The seasons follow the fruit, aging leaves, frost and spring rain',
    );
    assert.deepEqual(trail.slice(trail.indexOf('eating')), [
      'eating',
      'crossing',
      'dry',
      'senescing',
      'withering',
      'rain',
      'decomposing',
      'growing',
      'uptake',
      'won',
      'recap',
    ]);
    assert.ok(shoots[0] > 40, 'A fallen tomato leaves a seedling beside the parent plant');
    assert.ok(shoots[1] > 40, 'The bird-carried seed sprouts across the wall');
    assert.ok(sunInk > 40, 'One spring sun shines high between the seedlings');
    const win = touch ? '墙的两边都长出了幼苗。' : 'New plants grow on both sides of the wall.';
    assert.equal(await el('caption').textContent(), win);
    const complete = game.locator('#recap[data-complete="true"]');
    async function checkRecap(replay = false) {
      if (touch && !replay) {
        assert.ok(await complete.isVisible(), 'Reduced motion draws the whole diagram immediately');
      } else {
        assert.equal(await complete.isVisible(), false, 'The diagram draws in stages');
        assert.ok(await el('inspectFruit').isHidden(), 'The fruit waits for the last stroke');
      }
      await checkDiagram(game, touch ? 'zh' : 'en');
      assert.ok(await el('things').isHidden(), 'The erased garden cannot receive input');
      assert.ok(await el('redraw').isVisible());
    }
    await checkRecap();
    // A detour from the closing drawing must leave this particular ending intact.
    const ending = await complete.elementHandle();
    const story = await complete.getAttribute('aria-label');
    const title = game.locator('dialog#fruitNote[open] h2');
    const steps = game.locator('#fruitSteps button');
    const active = game.locator('#fruitSteps button[aria-pressed="true"]');
    await act('inspectFruit');
    await title.filter({ hasText: touch ? '番茄是怎么长大的？' : 'How does a tomato grow?' }).waitFor();
    await game.locator('canvas#fruitDetail').waitFor();
    assert.deepEqual(
      (await steps.allTextContents()).map((s) => s.trim()),
      touch ? ['分裂', '膨大', '成熟'] : ['Division', 'Expansion', 'Ripening'],
    );
    assert.equal((await active.textContent()).trim(), touch ? '分裂' : 'Division');
    if (touch) {
      await act('fruitPause');
      await steps.nth(1).tap();
      await switchLanguage();
      await title.filter({ hasText: 'How does a tomato grow?' }).waitFor();
      assert.equal((await active.textContent()).trim(), 'Expansion', 'Translation preserves the stage');
      await steps.nth(2).tap();
      await switchLanguage();
      await active.filter({ hasText: '成熟' }).waitFor();
    } else {
      const pause = el('fruitPause');
      const playback = () => pause.evaluate((b) => b.getAttribute('aria-label') || b.textContent.trim());
      const playing = await playback();
      await act('fruitPause');
      assert.notEqual(await playback(), playing, 'Pause offers a way to resume');
      await act('fruitPause');
      assert.equal(await playback(), playing);
      await active.filter({ hasText: 'Expansion' }).waitFor({ timeout: 12_000 });
      await steps.nth(2).press('Enter');
      assert.equal((await active.textContent()).trim(), 'Ripening');
    }
    await act('fruitBack');
    assert.ok(await el('fruitNote').isHidden());
    assert.ok(await ending.evaluate((c) => c.isConnected && c.dataset.complete === 'true'));
    assert.equal(await complete.getAttribute('aria-label'), story);
    assert.equal((await el('redraw').textContent()).trim(), touch ? '重画' : 'Redraw');
    await act('redraw');
    await checkRecap(true);
    assert.ok(await el('experiment').isHidden(), 'Redraw replays only the board');
    await act('notes');
    assert.match(await el('note-title').textContent(), touch ? /从一粒种子到下一粒/ : /From seed to seed/);
    const note = await el('copy').textContent();
    assert.match(note, touch ? /叶绿素/ : /chlorophyll/i);
    assert.match(note, touch ? /氮/ : /nitrogen/i);
    assert.match(note, touch ? /硝酸盐/ : /nitrate/i);
    assert.match(note, touch ? /甘氨酸/ : /glycine/i);
    assert.doesNotMatch(note, /mushrooms?|蘑菇/i);
    assert.equal(await game.locator('#copy a[href^="https://darwin-online.org.uk/"]').count(), 1);
    await act('return');
    assert.ok(await complete.isVisible(), 'Closing the field note returns to the diagram');
    if (touch) {
      await switchLanguage();
      await game.locator('#recap[aria-label*="seed" i][data-complete="true"]').waitFor();
      await checkDiagram(game, 'en');
    }
    await replayFromSeed();

    // Previously shared chapter links on the homepage open the whole life cycle.
    for (const chapter of ['wall', 'season']) {
      await page.goto(origin + '/?experiment=' + chapter + '#over-the-wall', { waitUntil: 'domcontentloaded' });
      await frame.scrollIntoViewIfNeeded();
      await game.locator('#experiment[data-phase="seed"] #board').waitFor();
      assert.ok(await el('garden').isHidden());
    }
    // Standalone and explicit chapter previews still work.
    const direct = new URL(await frame.getAttribute('src'), origin);
    direct.searchParams.set('experiment', 'wall');
    direct.searchParams.set('board', touch ? 'white' : 'chalk');
    const oldStyle = touch ? 'chalk' : 'marker';
    await page.goto(origin + '/?preview=wall&board=' + oldStyle + '#over-the-wall', {
      waitUntil: 'domcontentloaded',
    });
    await frame.scrollIntoViewIfNeeded();
    await el('bird').waitFor();
    await checkSurface(game);
    await page.goto(direct.href, { waitUntil: 'domcontentloaded' });
    await page.locator('#bird').waitFor();
    await checkSurface(page);
    if (touch) {
      await page.goto(origin + '/?preview=season#over-the-wall', { waitUntil: 'domcontentloaded' });
      await frame.scrollIntoViewIfNeeded();
      await game.locator('#garden[data-stage="crossing"]').waitFor();
      await checkDiagram(game, 'en', seasonTimeout);
      await replayFromSeed();
      await page.goto(origin + '/?ending=1#over-the-wall', { waitUntil: 'domcontentloaded' });
      await checkDiagram(game, 'en');
      // Rotate the completed drawing in place, including the change between
      // the tablet's collapsed and full navigation menus.
      const phone = page.viewportSize();
      const drawing = await complete.elementHandle();
      for (const [width, height, minHeight] of [[820, 1180, 630], [1180, 820, 590]]) {
        await page.setViewportSize({ width, height });
        for (const language of ['zh', 'en']) {
          await switchLanguage();
          await game.locator('html[lang^="' + language + '"]').waitFor({ state: 'attached' });
          await frame.evaluate((f) => f.scrollIntoView({ block: 'start', behavior: 'instant' }));
          assert.ok(await drawing.evaluate((c) => c.isConnected && c.dataset.complete === 'true'));
          await checkDiagram(game, language);
          const box = await frame.boundingBox();
          const nav = await page.locator('.sticky-nav').boundingBox();
          assert.ok(box.height >= minHeight, 'The tablet drawing needs room for the middle row');
          assert.ok(box.y >= nav.y + nav.height && box.y + box.height <= height, 'No vertical clipping');
          assert.ok(box.x >= 0 && box.x + box.width <= width, 'No horizontal clipping');
          await el('inspectFruit').tap({ trial: true });
          await el('hint').tap({ trial: true });
        }
      }
      await replayFromSeed();
      await page.setViewportSize(phone);
      await page.goto(origin + '/?ending=1&board=white#over-the-wall', { waitUntil: 'domcontentloaded' });
      await checkDiagram(game, 'en');
      direct.searchParams.set('ending', '1');
      direct.searchParams.set('lang', 'zh');
      await page.goto(direct.href, { waitUntil: 'domcontentloaded' });
      await checkDiagram(page, 'zh');
      await replayFromSeed(page, 'zh');
    }
    assert.deepEqual(errors, []);
    console.log(
      'Passed',
      touch
        ? 'mobile WebKit, touch, reduced motion, language switch'
        : 'desktop Chromium, drag, keyboard, full motion',
    );
  } finally {
    await browser.close();
  }
}
(async () => {
  await play(webkit, true);
  await play(chromium, false);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
