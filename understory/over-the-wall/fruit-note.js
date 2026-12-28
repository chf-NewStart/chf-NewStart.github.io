// A closer look from the finished drawing. Both views are drawn from one
// point in the tomato's development, so a stage can be revisited directly.
window.FruitNote = (() => {
  'use strict';
  const stages = [
    ['Division', 'The flower’s ovary grows into a tomato. Inside, a new wall splits one cell into two.'],
    ['Expansion', 'Water fills a space called the vacuole. As each cell stretches, the whole tomato swells.'],
    ['Ripening', 'Green chlorophyll breaks down. A red pigment called lycopene builds up.'],
  ];
  const seconds = 4.2;
  const { min, max, PI } = Math;
  const ink = '#edf7f1',
    green = '#a6d880',
    water = '#8cd5fb';
  function ease(t, a, b) {
    const u = max(0, min(1, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }

  function illustrator(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.lineJoin = ctx.lineCap = 'round';
    function stroke(path, width = 3, color = ink, opacity = 1) {
      GardenArt.stroke(ctx, typeof path === 'string' ? new Path2D(path) : path, width, color, opacity);
    }
    function oval(x, y, rx, ry, angle, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
      ctx.fill();
    }

    function flower(t) {
      ctx.save();
      ctx.translate(111, 122);
      ctx.globalAlpha = 1 - ease(t, 0.09, 0.28);
      for (let i = 0; i < 5; i++) {
        ctx.rotate((2 * PI) / 5);
        ctx.save();
        const fall = ease(t, 0.09, 0.32);
        ctx.translate(0, -fall * 14);
        ctx.rotate(0.18 * fall);
        stroke('M-13 -19 Q-31 -44 -4 -89 Q19 -62 14 -20', 4, '#ffd460');
        stroke('M-7 -27 Q-16 -56 -5 -70 L-5 -40 L4 -56 L2 -34', 5, '#ffc549', 0.77);
        ctx.restore();
      }
      oval(0, 0, 28, 27, 0, green);
      stroke('M-15 -4 Q-9 -17 5 -14', 3);
      ctx.restore();
    }

    // One representative cell in the fruit wall. First the nuclei move
    // apart, then the new walls grow from the middle to the edges.
    function tissue(t, size, ripe) {
      const split = ease(t, 0.22, 0.41),
        wall = ease(t, 0.35, 0.53);
      const again = ease(t, 0.55, 0.72),
        across = ease(t, 0.66, 0.87);
      const pigment = FruitDrawing.colour(ripe);
      ctx.save();
      ctx.translate(345, 120);
      ctx.rotate(-0.1);
      const scale = 0.82 + 0.12 * again + 0.32 * size;
      ctx.scale(scale, scale);
      const border = new Path2D(
        'M-55 -29Q-53 -48 -35 -49Q-1 -54 39 -48Q56 -47 56 -22L55 33Q53 49 34 50Q-2 54 -40 48Q-58 45 -56 26Z',
      );
      ctx.fillStyle = 'rgba(170,214,119,0.08)';
      ctx.fill(border);
      stroke(border, 3.6);
      stroke('M-50 -19Q-49 -42 -35 -43L-12 -46M48 15L47 33Q44 43 30 43', 1.7, ink, 0.8);
      if (wall) stroke('M0 ' + -50 * wall + ' Q-3 0 1 ' + 51 * wall, 3, wall < 1 ? green : ink);
      if (across) {
        for (const side of [-1, 1]) {
          const x = side * 28,
            reach = 28 * across;
          stroke(
            'M' + (x - reach) + ' 0 q' + reach + ' ' + side * 4 + ' ' + reach * 2 + ' 0',
            3,
            across < 1 ? green : ink,
          );
        }
      }
      for (const side of [-1, 1]) {
        for (const row of [-1, 1]) {
          const x = side * 28,
            y = row * 25;
          if (size) {
            // Water-filled vacuoles displace the nuclei towards the edges.
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(size, size);
            ctx.globalAlpha = 1 - ripe * 0.79;
            oval(0, 0, 18, 16, 0, '#284a5d');
            stroke('M-17 -1Q-16 -16 2 -16Q20 -15 17 3Q15 18 -3 16Q-19 13 -17 -1Z', 1.8, water);
            stroke('M-11 -3l8 -8M-11 5l13 -15M-6 9L5 -4', 2.3, water, 0.6);
            ctx.restore();
          }
          // The green bodies near the wall change colour as the fruit ripens.
          for (let i = 0; i < 3; i++) {
            const dx = i === 2 ? 19 : i ? 9 : -10;
            const dy = i === 2 ? -7 : 17;
            oval(x + side * dx, y + row * dy, 4.6 + 2 * ripe, 2.2 + ripe, i * 1.2 + row * 0.2, pigment);
          }
          if ((side === 1 && !split) || (row === 1 && !again)) continue;
          const nx = (x - side * 15 * size) * split,
            ny = (y + row * 10 * size) * again;
          const r = 10 - 2.6 * split - 1.7 * again - 1.3 * size;
          oval(nx, ny, r, r * 0.94, 0.22, ink);
          oval(nx + 1, ny - 1, r * 0.39, r * 0.32, 0, '#515941');
        }
      }
      ctx.restore();
    }

    return function draw(t) {
      ctx.clearRect(0, 0, 460, 240);
      const size = ease(t, 1.06, 1.87),
        ripe = ease(t, 2.04, 2.87);
      const f = FruitDrawing.create();
      f.size = size;
      f.ripe = ripe;
      f.cells.forEach((cell, i) => {
        const start = 0.31 + ((i * 7) % 10) * 0.05;
        if (t > start) {
          FruitDrawing.split(f, cell, true);
          cell.t = ease(t, start, start + 0.18);
        }
      });
      const box = { x: 111, y: 129, r: 66 + 38 * ease(t, 0.22, 0.93) };
      const open = ease(t, 0.08, 0.3);
      if (open < 1) flower(t);
      if (open) {
        ctx.save();
        ctx.globalAlpha = open;
        FruitDrawing.draw(ctx, box, { fruit: f, zoom: 1 });
        ctx.restore();
      }
      const r = FruitDrawing.radius(box, f);
      const x = box.x + r * 0.68 * open,
        y = box.y - 8 - r * 0.08 * open;
      ctx.save();
      ctx.setLineDash([4, 7]);
      stroke('M' + x + ' ' + (y - 10) + ' L302 35M' + x + ' ' + (y + 10) + ' L302 205', 2.1, ink, 0.74);
      ctx.restore();
      const mark = new Path2D();
      mark.arc(x, y, 11, 0, PI * 2);
      stroke(mark, 6, '#101211');
      stroke(mark, 2.9);
      const lens = new Path2D('M344 22C466 19 478 216 348 218C217 221 213 26 344 22Z');
      ctx.fillStyle = '#101211';
      ctx.fill(lens);
      stroke(lens, 3.4);
      stroke('M263 58Q282 28 320 20M397 208Q425 191 436 161', 1.8);
      tissue(t, size, ripe);
    };
  }

  function setup(tr, visible) {
    const $ = (id) => document.getElementById(id);
    const note = $('fruitNote'),
      trigger = $('inspectFruit'),
      pause = $('fruitPause');
    const buttons = [...$('fruitSteps').children];
    const draw = illustrator($('fruitDetail'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed = 0,
      paused = false,
      last = 0,
      frame;
    const stage = () => min(stages.length - 1, Math.floor(elapsed));
    const done = () => elapsed >= stages.length;
    function labels() {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === stage())));
      $('fruitCaption').textContent = tr(stages[stage()][1]);
      const action = done() ? 'Replay' : paused ? 'Resume' : 'Pause';
      pause.dataset.action = action;
      pause.querySelector('span').textContent = tr(action);
    }
    function translate() {
      const question = tr('How does a tomato grow?');
      trigger.setAttribute('aria-label', question);
      $('fruitQuestion').textContent = question;
      $('fruitClose').setAttribute('aria-label', tr('Close fruit sketch'));
      $('fruitSteps').setAttribute('aria-label', tr('Fruit development'));
      $('fruitBack').querySelector('span').textContent = tr('Back to the drawing');
      buttons.forEach((b, i) => (b.textContent = tr(stages[i][0])));
      labels();
    }
    let lastDrawing;
    function render() {
      const i = stage();
      const point = reduced.matches ? i + 1 : elapsed;
      if (point !== lastDrawing) draw(point);
      lastDrawing = point;
      buttons[i].style.setProperty('--progress', elapsed - i);
    }
    function tick(now) {
      if (!note.open || paused || done()) return;
      if (visible()) {
        const before = stage();
        if (last) elapsed = min(stages.length, elapsed + min(100, now - last) / (1000 * seconds));
        last = now;
        if (stage() !== before || done()) labels();
        render();
      } else last = 0;
      if (!done()) frame = requestAnimationFrame(tick);
    }
    function start(at) {
      cancelAnimationFrame(frame);
      elapsed = at;
      last = 0;
      labels();
      render();
      if (!paused) frame = requestAnimationFrame(tick);
    }
    trigger.onclick = () => {
      note.showModal();
      paused = false;
      start(0);
    };
    buttons.forEach((button, i) => {
      button.onclick = () => start(i + (paused ? 0.92 : 0));
    });
    pause.onclick = () => {
      paused = !done() && !paused;
      start(done() ? 0 : elapsed);
    };
    $('fruitBack').onclick = $('fruitClose').onclick = () => note.close();
    note.onclick = (event) => {
      if (event.target === note) note.close();
    };
    note.onclose = () => {
      if (note.open) return;
      cancelAnimationFrame(frame);
      trigger.focus({ preventScroll: true });
    };
    return { translate };
  }
  return { setup };
})();
