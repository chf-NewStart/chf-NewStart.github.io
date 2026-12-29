// A single drawing timeline so rotation, a language change or a pause in the
// field notes never starts the explanation over.
window.GardenRecap = (() => {
  'use strict';
  const { min, max, sin, cos, PI } = Math;
  const clamp = (n) => min(1, max(0, n));
  const art = window.GardenArt;
  const paths = new Map();
  const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const diagramTime = 6.7;
  const writeAt = diagramTime + 0.35;
  const duration = writeAt + 1.35;
  const closingLines = ['There’s so much we can', 'learn from nature.'];
  const closing = closingLines.join(' ');
  const wipeTime = 1.53;
  const passes = ({ H, W }) => (H > W ? 5 : 3);
  const first = 0.065,
    interval = 0.12;
  function path(d) {
    if (!paths.has(d)) {
      measure.setAttribute('d', d);
      paths.set(d, { line: new Path2D(d), length: measure.getTotalLength() });
    }
    return paths.get(d);
  }

  // The drawings use local coordinates. Each continuous stroke runs from
  // one pen-down to the next pen-lift, in the order it was sketched.
  const kernel = [
    ['M-32 17C-25 -8 -10 -31 12 -29C34 -26 39 -3 25 14Q3 34 -32 17Z', 4.5],
    ['M-23 13C-15 -8 0 -24 13 -20Q29 -13 19 3Q8 21 -23 13Z', 4, 1],
    ['M-15 9Q-4 -6 9 -6Q16 -3 8 2Q1 7 -15 9', 3],
    ['M-40 33Q-3 31 34 33M28 24l13 -1M-26 41l15 1', 2.6],
    ['M-27 -18l-9 -6M-16 -30l-2 -9M33 -22l8 -7', 3.6, 1],
  ];
  const blossom = [
    ['M-2 5Q-7 23 -20 40M-10 29Q-1 16 19 26Q8 38 -10 29Z', 3.5],
    [
      'M-11 -18Q-11 -32 -1 -45Q10 -33 10 -19Q28 -26 44 -22Q36 -7 19 -2Q33 9 34 22Q13 21 0 9Q-19 23 -39 21Q-34 5 -20 -3Q-35 -9 -41 -25Q-23 -26 -11 -18Z',
      3.9,
    ],
    ['M-17 -13l-11 -5M1 -25l-1 -7M17 -12l10 -4M12 4l8 6M-12 4l-9 6', 2.55],
    ['M-11 -9C-12 -22 12 -22 11 -8C9 5 -11 4 -11 -9ZM-4 -10l4 -2l-2 7l6 -5', 4.3, 1],
  ];
  // Follow the marked seed through the fruit, bird and landing by the wall.
  const fruit = [
    ['M-1 -27C-19 -39 -43 -23 -41 1C-40 23 -23 39 1 38C26 40 43 18 41 -5Q37 -36 2 -27Z', 4.3],
    ['M1 -21C-16 -32 -35 -20 -35 2C-33 22 -15 33 1 32C26 30 37 14 34 -5Q31 -28 1 -21', 6, 1],
    ['M-8 -15Q-29 -18 -27 3Q-25 20 -4 23L-10 11Q-13 0 -8 -15', 3.4, 1],
    ['M-22 -6l10 -7l-12 17l12 -10l-10 17l10 -7l-6 11l9 -4l-3 7', 4.4, 1],
    ['M7 -15Q28 -16 27 5Q24 22 4 23Q14 8 7 -15', 3.1, 1],
    ['M13 -11l-1 7l7 -6l-4 6M11 17l5 -5l4 -1', 3.5, 1],
    ['M-18 -6l3 3M-21 4l4 1M-17 14l4 -2M15 -9l-2 3', 2.8],
    [
      'M-1 -27Q-14 -39 -26 -36L-10 -29L-21 -23L-4 -26L1 -20L5 -26L19 -24L10 -29L23 -35Q9 -36 -1 -27Q-6 -37 -2 -45',
      3.3,
    ],
    ['M-42 -27l-8 -8M-47 -15l-10 -3M49 -22l7 -7', 2.9],
  ];
  const flight = [
    ['M53 -6Q50 -26 33 -23Q24 -22 18 -15M-30 -8L-67 -5L-53 1L-72 7L-41 8C-17 23 27 36 45 9Q50 4 53 -6', 3.6],
    ['M52 -8l16 3l-17 5M36 -22l-5 -6l9 5l1 -6l5 7', 2.8],
    ['M39 -12q5 -3 4 3q-5 4 -4 -3', 3.5],
    ['M-30 -9Q-26 -22 -55 -43Q-17 -42 7 -19L5 -26Q26 -10 15 3Q-2 16 -26 -3L-19 -4L-30 -9', 3.6],
    ['M-37 -36Q-12 -25 -8 -14M-24 -17L-10 -5M-5 -5Q2 -7 -2 -13Q5 -11 5 -17M-51 3L-30 2', 2.55],
    ['M35 4l3 -4m-3 10l5 -7M-12 15l4 -4m4 5l3 -3', 2.3],
    ['M-68 18l26 3M-52 28l25 3M-31 35l11 2', 3.05, 1],
    ['M57 -32l5 -7M63 -25l10 -4', 3],
  ];
  const landing = [
    ['M-81 27Q-50 22 -21 27T68 27', 3.2],
    ['M-66 25Q-65 16 -68 9Q-80 10 -83 -3Q-72 -3 -68 9Q-66 -4 -55 -6Q-55 7 -68 9M-66 29l-3 8m4 -6 6 5', 3],
    ['M-50 26Q-52 0 -50 -29L-22 -30L-20 25', 3.15],
    ['M-54 -30L-54 -36L-19 -37L-18 -30M-49 -17L-22 -16M-49 -3L-22 -4M-49 11L-21 11', 2.7],
    ['M-37 -29L-36 -17M-42 -17L-42 -3M-33 -3L-33 11M-41 12L-41 25', 2.4],
    ['M-30 9l5 -7m-1 8l3 -4M-48 -22l4 -5M-48 -18l7 -8', 1.9],
    ['M25 26Q30 10 23 -2Q19 -13 27 -30', 3.8],
    ['M24 2Q4 5 -6 -20Q17 -22 24 2Q11 -8 5 -12', 3.35],
    ['M24 -10Q29 -32 56 -31Q46 -8 24 -10L44 -24', 3.4],
    ['M26 38l-12 8m10 -6l10 6m-10 -5l-2 10', 2.5],
    ['M1 24Q5 14 9 23Q13 11 16 23M44 24l3 -5m1 4l6 -6', 2.45],
    ['M6 -31l-6 -6M15 -38l-2 -9', 3.8, 1],
  ];

  const seed = [
    ['M-9 3C-7 -6 3 -10 8 -5C14 3 4 10 -9 3Z', 3.55, 1],
    ['M-4 2Q2 -4 5 -1Q7 2 2 3L-4 2', 2.6],
  ];

  // The lower yellow leaf appears again in the soil beneath the plant.
  const plant = [
    ['M-4 41C3 15 -12 -8 1 -56M-1 15Q9 0 33 1M-2 -4Q-12 -21 -39 -19M-1 -28Q12 -43 37 -39', 4.4],
    ['M1 -53Q-8 -71 -29 -67L-22 -58L-26 -57Q-16 -47 1 -53L-15 -60', 3.1],
    ['M1 -53Q6 -64 16 -62L14 -59Q20 -64 31 -58Q29 -50 19 -50L21 -47Q7 -44 1 -53Z', 3.1],
    ['M-23 -17Q-31 -38 -55 -38L-49 -31L-53 -30Q-44 -14 -23 -17L-40 -29', 3.4],
    ['M-36 -19Q-54 -20 -61 -4Q-47 -1 -36 -19', 3.3],
    ['M30 -39Q47 -47 58 -30L50 -31L51 -26Q39 -25 30 -39L44 -34', 3.1],
    ['M29 1Q44 -15 61 -4L53 1L57 4Q41 13 29 1L46 0', 3.4],
    ['M-1 26Q-15 6 -37 23L-30 24L-33 30Q-20 35 -1 26L-22 24', 3.4, 3],
    ['M-44 43Q-18 39 42 43M-4 43Q-9 52 -26 55M-3 45L-5 61M0 44Q7 54 21 53M8 51L15 60', 3.2],
  ];
  const litter = [
    ['M-34 10Q-30 -21 34 -22Q28 12 -34 10ZM-41 14Q-13 2 21 -14M-20 4L-16 -7M-5 -3L10 0', 3.6, 3],
    ['M-48 19Q-18 16 -3 18T43 18M-26 24h9M5 26l8 -1M30 23l6 -1', 2.4],
    ['M-18 29h1M-6 35h1M12 32h1', 5, 2],
  ];
  // Six landmarks keep the clockwise route legible. The field notes
  // and accessible description keep the details of each observation.
  const stages = [
    { label: 'Seed', sketch: kernel },
    { label: 'Plant', sketch: plant, scale: 0.73 },
    { label: 'Flower', sketch: blossom },
    { label: 'Fruit', sketch: fruit, seedAt: [17, 3] },
    { label: 'Bird', sketch: flight, scale: 0.81, seedAt: [17, 11] },
    { label: 'Seedlings', sketch: landing, scale: 0.84, seedAt: [26, 31] },
  ];
  const lastBeat = first + stages.length * interval;
  const beats = [0, ...stages.map((_, i) => first + i * interval), lastBeat].map(
    (f) => wipeTime + f * (diagramTime - wipeTime),
  );
  beats.push(writeAt);

  function description(story, tr) {
    return [
      'From seed to seed.',
      'A seed sprouts after spring rain. Gravity guides the root down and the shoot bends toward light.',
      'Plants sense vibrations, scents, nutrients and touch.',
      'By summer, the plant is flowering.',
      'A flower sets fruit. Its cells divide, then expand as they take in water. The tomato ripens.',
      story,
      'The bird swallows a seed with the pulp and flies over the wall.',
      'The seed passes through intact and lands in the soil.',
      'In autumn, older leaves turn yellow. The plant reuses some of their nitrogen in younger leaves.',
      'A hard winter frost kills the old plant.',
      'The old plant decomposes, returning nutrients to the soil.',
      'After spring rain, the seed across the wall sprouts. A seed from a fallen tomato sprouts beside the old plant.',
      'Water can carry dissolved nutrients under the wall to the new roots.',
      closing,
    ]
      .map(tr)
      .join(document.documentElement.lang.startsWith('zh') ? '' : ' ');
  }

  // The felt follows gently bowed alternating passes. Reconstruct the
  // footprint from elapsed time, so even missed frames leave no gaps.
  function erase(ctx, L, fraction, colors) {
    const { W, H } = L;
    const count = passes(L);
    // Keep the pad on the drawing surface, clear of the game controls.
    const top = L.tall ? max(54, H * 0.092) : 0;
    const bottom = H - max(45, H * 0.091);
    const gap = (bottom - top) / count;
    const radius = gap * 0.73;
    const point = (s) => {
      const i = min(count - 1, Math.floor(s));
      const u = s - i;
      const f = u * 0.66 + 0.17 * (1 - cos(u * PI));
      const edge = gap * 0.27;
      const x = -edge + (W + 2 * edge) * (i % 2 ? 1 - f : f);
      const y = top + (i + 0.5 + 0.095 * sin(PI * u) + 0.035 * sin(6 * u + i)) * gap;
      return [x, y];
    };
    const at = fraction * count;
    const trail = new Path2D();
    const narrow = 0.35;
    const pass = (u) => {
      const [x, y] = point(u);
      trail.lineTo(x / narrow, y);
    };
    for (let i = 0; i < at * 32; i++) pass(i / 32);
    const [x, y] = point(at);
    pass(at);
    ctx.save();
    ctx.scale(narrow, 1);
    ctx.strokeStyle = colors.paper;
    ctx.lineWidth = radius * 2;
    ctx.stroke(trail);
    ctx.restore();
    // Faint dry streaks behind the pad lift as the next pass begins.
    const dir = Math.floor(at) % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir * 0.17 + 0.11 * sin(at * 6));
    for (let n = -3; n <= 3; n++) {
      const line = new Path2D();
      line.moveTo(0, n * gap * 0.17);
      line.lineTo(dir * gap * (0.73 + cos(n * 5) * 0.36), n * gap * 0.17);
      art.stroke(ctx, line, 1.6 + (n + 3) * 0.5, colors.ink, 0.08);
    }
    const scale = min(gap / 103, 1.8, W / 224);
    ctx.scale(scale, scale);
    const pad = path(
      'M-18 -47Q-25 -47 -25 -39L-24 42Q-23 50 -16 50L19 49Q25 48 25 41L24 -41Q23 -48 17 -47Z',
    ).line;
    ctx.fillStyle = colors.paper;
    ctx.fill(pad);
    art.stroke(ctx, pad, 3.2, colors.ink);
    art.stroke(ctx, path('M-17 -45L-16 46M-20 -41L-19 44').line, 3.4, colors.ink);
    art.stroke(ctx, path('M-12 -33L20 -34M-12 36L21 35').line, 3.5, colors.red);
    art.stroke(ctx, path('M-4 -22L-4 18M3 -23L3 19M10 -21L10 15').line, 2.35, colors.ink, 0.51);
    ctx.restore();
  }

  function draw(canvas, L, time, tr) {
    const { W, H, d } = L;
    const ctx = canvas.getContext('2d');
    const { ink, red, paper } = art.palette();
    const pens = [ink, red, '#efb971', '#f7d36a'];
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (time < wipeTime) {
      erase(ctx, L, time / wipeTime, { ink, red, paper });
      return;
    }
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    const t = clamp((time - wipeTime) / (diagramTime - wipeTime));
    const zh = document.documentElement.lang.startsWith('zh');
    const at = (start, span) => clamp((t - start) / span);
    function trace(d, w, color, part) {
      if (part <= 0) return;
      const p = path(d);
      if (part < 1) ctx.setLineDash([p.length * part, p.length + 1]);
      art.stroke(ctx, p.line, w, color);
      if (part < 1) ctx.setLineDash([]);
    }
    function sketch(lines, x, y, size, part) {
      if (part <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      const lengths = lines.map(([d]) => Math.sqrt(path(d).length));
      let left = part * lengths.reduce((a, b) => a + b, 0);
      for (const [i, [d, w, accent = 0]] of lines.entries()) {
        if (left <= 0) break;
        trace(d, w, pens[accent], min(1, left / lengths[i]));
        left -= lengths[i];
      }
      ctx.restore();
    }
    // Labels use the same type as the controls. The title and closing use the broad pen.
    function words(str, x, y, size, room, part, angle = 0, underline = 0) {
      if (part <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = angle
        ? (zh ? '600 ' : '400 ') + size + 'px ' + (zh ? '"Kaiti SC", KaiTi, serif' : 'Hand, cursive')
        : '550 ' + size + 'px Sans, system-ui, sans-serif';
      const width = ctx.measureText(str).width;
      ctx.scale(min(1, room / max(1, width)), 1);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      if (part < 1) {
        ctx.beginPath();
        ctx.rect(-width / 2 - 4, -size, (width + 8) * part, 2 * size);
        ctx.clip();
      }
      ctx.fillStyle = '#edf7f1';
      ctx.fillText(str, 0, 0);
      if (angle && !zh) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = size * 0.022;
        ctx.strokeText(str, 0, 0);
      }
      if (underline > 0) {
        // Follow “learn from nature” even when the entire sentence fits on one line.
        const span = zh ? width * 0.58 : ctx.measureText(closingLines[1]).width;
        ctx.translate(zh ? 0 : (width - span) / 2, size * (zh ? 0.69 : 0.56));
        ctx.scale(span / 248, size / 30);
        trace('M-91 2Q-42 -2 89 -2L-19 3Q40 0 94 0', 2.45, red, underline);
      }
      ctx.restore();
    }

    // Leave room for the sound control and the cue while drawing.
    const wide = W >= 630 && W >= H * 1.12;
    const titleRoom = wide ? W - 300 : W * 0.85;
    const title = min(53, max(22, H * 0.072), titleRoom / 9.2);
    const titleY = wide ? max(26, H * 0.082) : max(47, H * 0.075) + title * 0.64;
    const top = titleY + title * 0.8;
    // Set the space aside from the first stroke so the drawing never jumps.
    const wrap = !zh && W < 560 && H > 400;
    const signSize = min(40, H * 0.061, W / (zh ? 19 : wrap ? 10.8 : 20));
    const footer = H - max(48, H * 0.095);
    const bottom = footer - signSize * (wrap ? 2.06 : 1.22) - 8;
    const height = bottom - top;
    const cx = W / 2,
      cy = (top + bottom) / 2;
    const col = min(W * 0.329, height * 1.15);
    const size = min(col / 164, height / 388);
    const label = min(27, max(12, min(height * 0.054, col * 0.15)));
    const pen = min(1.6, max(0.52, size));
    const upper = cy - height * 0.321 - label * 0.52;
    const lower = cy + height * 0.321 - label * 0.52;
    const points = [
      [cx - col, upper],
      [cx, upper],
      [cx + col, upper],
      [cx + col, lower],
      [cx, lower],
      [cx - col, lower],
    ];

    function arrow(part, color, [x, y], [mx, my], [ex, ey]) {
      if (part <= 0) return;
      const shaft = new Path2D();
      shaft.moveTo(x, y);
      shaft.quadraticCurveTo(mx, my, ex, ey);
      const len = Math.hypot(ex - x, ey - y) * 1.08;
      ctx.save();
      if (part < 0.77) ctx.setLineDash([(len * part) / 0.77, len * 2]);
      art.stroke(ctx, shaft, pen * 2.85, color);
      if (part > 0.77) {
        ctx.translate(ex, ey);
        ctx.rotate(Math.atan2(ey - my, ex - mx));
        ctx.scale(pen, pen);
        trace('M-12 -8Q-9 -3 0 0L-12 8', 3.15, color, (part - 0.77) / 0.23);
      }
      ctx.restore();
    }
    words(tr('From seed to seed'), cx, titleY, title, titleRoom, at(0, first), -0.043);
    stages.forEach((step, i) => {
      const start = first + i * interval;
      if (t < start) return;
      const [x, y] = points[i];
      const [nx, ny] = points[(i + 1) % points.length];
      const scale = size * (step.scale || 1);
      ctx.save();
      ctx.translate(x, y);
      if (step.sketch === flight) ctx.scale(-1, 1);
      sketch(step.sketch, 0, 0, scale, at(start, 0.067));
      if (step.seedAt) {
        const [sx, sy] = step.seedAt;
        sketch(seed, sx * scale, sy * scale, size, at(start + 0.06, 0.019));
      }
      ctx.restore();
      words(tr(step.label), x, y + 52 * size + label * 0.68, label, col * 0.8, at(start + 0.058, 0.031));
      const part = at(start + 0.084, 0.036);
      if (x === nx) {
        // Bow around the labels on either side of the board.
        const side = Math.sign(ny - y);
        const topInset = 49 * size,
          bottomInset = 62 * size;
        arrow(
          part,
          ink,
          [x + side * (side > 0 ? topInset : bottomInset), y + side * 31 * size],
          [x + side * min(col * 0.51, size * 112), cy],
          [x + side * (side > 0 ? bottomInset : topInset), ny - side * 31 * size],
        );
      } else {
        const dir = Math.sign(nx - x);
        const margin = size * (i >= 3 ? 66 : 54);
        arrow(part, ink, [x + dir * margin, y], [(x + nx) / 2, y - dir * 12 * size], [nx - dir * margin, ny]);
      }
    });

    if (t < lastBeat) return;
    // One shorter path traces nutrients from the aging plant to the new roots.
    const soilY = cy - label * 0.48;
    const gold = pens[2];
    arrow(
      at(lastBeat, 0.05),
      gold,
      [cx - 33 * size, upper + 36 * size],
      [cx - 88 * size, soilY - 48 * size],
      [cx - 35 * size, soilY - 10 * size],
    );
    sketch(litter, cx, soilY, size, at(lastBeat + 0.045, 0.071));
    words(
      tr('Soil nutrients'),
      cx,
      soilY + 42 * size + label * 0.65,
      label * 0.9,
      col * 0.98,
      at(lastBeat + 0.1, 0.038),
    );
    arrow(
      at(lastBeat + 0.137, 0.078),
      gold,
      [cx - 55 * size, soilY + 23 * size],
      [cx - col * 0.85, soilY + height * 0.14],
      [cx - col + 53 * size, lower - 34 * size],
    );

    if (time <= writeAt) return;
    const lines = wrap ? closingLines : [tr(closing)];
    const written = clamp((time - writeAt) / (duration - writeAt));
    const lastY = footer - signSize * (zh ? 0.76 : 0.6) - 4;
    lines.forEach((text, i) => {
      const y = lastY - (lines.length - 1 - i) * signSize * 0.91;
      const part = clamp((written / 0.82) * lines.length - i);
      const underline = i === lines.length - 1 ? clamp((written - 0.82) / 0.18) : 0;
      words(text, cx, y, signSize, W * 0.9, part, -0.022, underline);
    });

    // Keep the touch target and its pen mark tied to the actual fruit,
    // including when a completed drawing is rotated or translated.
    if (time < duration) return;
    const [x, y] = points[3];
    const hint = max(15, min(32, size * 26));
    const hintY = y - 77 * size - hint * 0.45;
    words(tr('tap'), x - size * 28, hintY, hint, size * 72, 1, -0.12);
    arrow(
      1,
      red,
      [x - size * 44, hintY + hint * 0.7],
      [x - size * 52, y - 56 * size],
      [x - size * 34, y - 44 * size],
    );
    const width = max(56, size * 120);
    const hitTop = hintY - hint * 0.65;
    return { left: x - width / 2, top: hitTop, width, height: y + 52 * size + label * 1.28 - hitTop };
  }
  return { draw, description, duration, beats, passes, wipeTime };
})();
