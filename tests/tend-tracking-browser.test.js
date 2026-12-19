// Run with node tests/tend-tracking-browser.test.js using Playwright WebKit, or TEND_BROWSER=chromium.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const playwright = require('playwright');

(async () => {
  const engine = process.env.TEND_BROWSER || 'webkit';
  const browser = await playwright[engine].launch(engine === 'chromium' && process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // A day on which Track is the featured task. Advance the animation clock, never wait real minutes.
    await page.clock.install({ time: new Date(2026, 10, 3, 9) });
    await page.clock.pauseAt(new Date(2026, 10, 3, 9, 5));
    await page.addInitScript(() => {
      window.locks = 0;
      Object.defineProperty(navigator, 'wakeLock', { value: { async request() {
        window.locks++;
        return { release() { window.locks--; } };
      } } });
      // Each canvas draws the targets first. Keep the latest positions even when the board is resized.
      const proto = CanvasRenderingContext2D.prototype, translate = proto.translate;
      proto.translate = function (x, y) {
        if (this.canvas.closest('.daily-board')) {
          const positions = this.canvas.positions ??= [];
          positions.push([x + 15, y + 15]);
          if (positions.length > 10) positions.shift();
        }
        return translate.call(this, x, y);
      };
    });
    const click = selector => page.locator(selector).first().evaluate(button => button.click());
    const text = key => page.locator('[data-r=' + key + ']').textContent();
    const border = async () => Number(await page.locator('[data-r=track-elapsed]').getAttribute('stroke-dashoffset'));
    const snapshot = () => page.evaluate(() => TendDaily.snapshot());
    const setHidden = hidden => page.evaluate(value => {
      Object.defineProperty(document, 'hidden', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await page.goto(pathToFileURL(path.resolve(__dirname, '../focus/daily.html')).href);
    await page.evaluate(() => TendDaily.replace({ best: { track: 78, trackEasy: 56 }, plays: { track: 3 } }));
    await click('[data-r=go]');
    assert.match(await text('legacy'), /78/);
    await click('[data-r=back]');
    await click('[data-r=list] button');
    for (const [mode, seconds, rounds, score] of [['easy', 15, 1, 100], ['easy', 15, 3, 100], ['hard', 60, 2, 60], ['hard', 60, 3, 67]]) {
      await click('[data-mode=' + mode + ']');
      await page.clock.runFor(2400);
      for (let k = 2; k <= rounds + 1; k++) {
        assert.equal(await text('prompt'), 'Remember the ' + k + ' ripe tomatoes.');
        await page.clock.runFor(2640);
        assert.equal(await page.evaluate(() => window.locks), 1);
        assert.ok(await page.locator('[data-r=track-time]').isVisible());
        assert.equal(await text('track-time'), seconds + ' s left');
        assert.ok(await border() > 99, 'the border starts green each round');
        await page.clock.fastForward(seconds * 500);
        assert.equal(await text('track-time'), Math.ceil(seconds / 2) + ' s left');
        const midpoint = await border();
        assert.ok(Math.abs(midpoint - 50) < 1, 'half the border has ripened');
        if (k === 2) {
          await setHidden(true);
          await page.clock.fastForward(90000);
          assert.equal(await page.evaluate(() => window.locks), 0);
          assert.equal(await border(), midpoint);
          assert.equal(await text('track-time'), Math.ceil(seconds / 2) + ' s left');
          await setHidden(false);
          assert.equal(await page.evaluate(() => window.locks), 1);
        }
        await page.clock.fastForward(seconds * 500 - 140);
        assert.equal(await text('prompt'), 'Follow them.');
        assert.equal(await text('track-time'), '1 s left');
        assert.ok(await border() < 1);
        await page.clock.runFor(150);
        assert.equal(await text('prompt'), 'Tap the ' + k + ' you followed.');
        assert.equal(await border(), 0, 'the border is fully ripe when motion stops');
        assert.ok(await page.locator('[data-r=track-time]').isHidden());
        assert.equal(await page.evaluate(() => window.locks), 0);
        await page.locator('.daily-board canvas').evaluate((canvas, { k, mode }) => {
          const old = canvas.getBoundingClientRect();
          canvas.parentElement.style.width = (k === 2 ? '240px' : '100%');
          const rect = canvas.getBoundingClientRect(), offset = mode === 'easy' ? 0 : 1;
          for (const [x, y] of canvas.positions.slice(-k - 6).slice(offset, offset + k)) {
            canvas.dispatchEvent(new PointerEvent('pointerdown', {
              clientX: rect.x + x * rect.width / old.width, clientY: rect.y + y * rect.height / old.height
            }));
          }
        }, { k, mode });
        if (k === 4) {
          await page.clock.runFor(1600);
        } else {
          await page.clock.fastForward(90000);
          assert.ok(await page.locator('[data-r=next-round]').isVisible());
          assert.equal(await text('next-targets'), (k + 1) + ' tomatoes');
          assert.ok(await page.locator('[data-r=finish-here]').isVisible());
          assert.equal(await page.evaluate(() => window.locks), 0);
          await click(k === rounds + 1 ? '[data-r=finish-here]' : '[data-r=next-round]');
        }
      }
      assert.equal(await text('r-score'), String(score));
      if (rounds === 1) {
        assert.match(await text('r-stats'), /2(?: of |\/)2/);
        const partial = await snapshot();
        assert.equal(partial.best.trackEasy, 56, 'one perfect round cannot replace the full-game best');
        assert.equal(partial.streak.count, 1);
        assert.equal(partial.plays.track, 4);
      } else if (rounds === 2) {
        assert.match(await text('r-stats'), /3 of 5/);
        assert.equal((await snapshot()).best.trackHard, undefined, 'a short game cannot set a first best');
      } else {
        assert.match(await text('r-stats'), new RegExp(mode + ' best', 'i'));
      }
      if (mode === 'easy' || rounds < 3) await click('[data-r=change-mode]');
    }
    await click('[data-r=again]');
    assert.match(await text('stage-name'), /Hard/);
    await page.clock.runFor(6000);
    await click('[data-r=quit]');
    await page.clock.fastForward(61000);
    assert.equal(await page.evaluate(() => window.locks), 0);
    assert.ok(await page.locator('.daily-home').isVisible());
    await page.reload();
    const state = await snapshot();
    assert.deepEqual(state.best, { track: 78, trackEasy: 100, trackHard: 67 });
    assert.equal(state.streak.count, 1);
    assert.equal(state.plays.track, 7);
    assert.deepEqual(errors, []);
    console.log('Track the ripe ones passed in ' + engine);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
