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
    interval = 0.079;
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
  const root = [
    ['M-21 -16C-13 -39 13 -46 18 -28Q22 -6 -21 -16Z', 4],
    ['M-10 -21Q1 -35 8 -27Q7 -22 -10 -21', 3, 1],
    ['M-43 -9L-26 -10M-13 -8L11 -9M17 -9L36 -11', 2.8],
    ['M-20 -15C-42 -1 -2 0 -3 19L-4 40M-15 -14C-34 -4 8 -1 0 26L-4 40', 3.6],
    ['M-7 9Q-18 12 -23 23M-15 14l-11 1M-4 22l-10 9M-1 17l10 6M3 8l6 3', 2.5],
    ['M27 1Q25 16 28 34M15 21L28 36Q31 27 39 19', 4.4, 1],
  ];
  const light = [
    ['M-41 38Q-17 34 18 38M-10 36Q-18 9 5 -9', 4.1],
    ['M-9 19Q-39 16 -43 -13Q-14 -11 -9 19L-31 -3', 3.8],
    ['M-4 6Q19 -3 39 9Q14 28 -4 6L23 10', 3.6],
    ['M9 -23C10 -41 35 -42 35 -23C34 -6 8 -8 9 -23Z', 4.6, 1],
    ['M21 -44l-1 -5M35 -37l6 -6M42 -23l7 1M37 -9l6 5M1 -22l-8 1M7 -36l-6 -5', 3.2, 1],
  ];
  const senses = [
    ['M-29 25Q-45 -9 -16 -31Q-10 -18 0 -26Q0 -15 12 -15Q10 -6 22 -5Q32 29 -29 25Z', 4.2],
    ['M-43 38Q-18 20 0 -10M-17 14l-2 -21M-12 8l21 0M-24 20l16 -1', 3.2],
    ['M14 -29q8 0 10 8M16 -40Q33 -38 37 -21M40 -9l7 1', 4, 1],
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
  const division = [
    ['M-43 5L-39 -24L-5 -38L29 -32L44 -8L35 25L5 37L-24 32Z', 4.1],
    ['M-19 -6C-30 -5 -25 9 -17 6Q-8 -2 -19 -6M21 -9Q9 -10 13 1Q24 8 25 -4Z', 3.3],
    ['M-33 -16l3 -5M-28 -14l6 -10M21 20l7 -10M26 22l4 -6', 2.45],
    ['M-5 -37Q-3 2 5 36M1 -29Q0 -13 6 20', 4, 1],
  ];
  const expansion = [
    ['M-36 -11Q-8 -50 28 -26Q56 5 23 31Q-9 50 -34 22Q-43 7 -36 -11Z', 4.1],
    ['M-2 -22C-5 -14 -18 -3 -17 6C-17 26 13 23 14 6Q14 -2 -2 -22ZM-10 6q0 6 7 7', 4, 1],
    ['M-27 -25l-12 -14m0 12l-1 -14l12 1M26 26l13 12m0 -14l2 15l-15 1', 3.45],
    ['M-31 12l6 9M-23 14l6 8M20 -16l6 7', 2.65],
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
    ['M-70 27Q-50 22 -21 27T68 27', 3.2],
    ['M-50 26Q-52 0 -50 -29L-22 -30L-20 25', 3.15],
    ['M-54 -30L-54 -36L-19 -37L-18 -30M-49 -17L-22 -16M-49 -3L-22 -4M-49 11L-21 11', 2.7],
    ['M-37 -29L-36 -17M-42 -17L-42 -3M-33 -3L-33 11M-41 12L-41 25', 2.4],
    ['M-30 9l5 -7m-1 8l3 -4M-48 -22l4 -5M-48 -18l7 -8', 1.9],
    ['M25 26Q30 10 23 -2Q19 -13 27 -30', 3.8],
    ['M24 2Q4 5 -6 -20Q17 -22 24 2Q11 -8 5 -12', 3.35],
    ['M24 -10Q29 -32 56 -31Q46 -8 24 -10L44 -24', 3.4],
    ['M26 38l-12 8m10 -6l10 6m-10 -5l-2 10', 2.5],
    ['M1 24Q5 14 9 23Q13 11 16 23M44 24l3 -5m1 4l6 -6', 2.45],
    ['M6 -31l-6 -6M15 -38l-2 -9M40 -40l5 -6', 3.8, 1],
  ];

  const seed = [
    ['M-9 3C-7 -6 3 -10 8 -5C14 3 4 10 -9 3Z', 3.55, 1],
    ['M-4 2Q2 -4 5 -1Q7 2 2 3L-4 2', 2.6],
  ];

  // The centre shows what happens where the original plant grew. Its
  // fallen leaves stay on this side of the wall as the seed moves on.
  const plant = [
    ['M-4 41C3 15 -12 -8 1 -56M-1 15Q9 0 33 1M-2 -4Q-12 -21 -39 -19M-1 -28Q12 -43 37 -39', 4.4],
    ['M1 -53Q-8 -71 -29 -67L-22 -58L-26 -57Q-16 -47 1 -53L-15 -60', 3.1],
    ['M1 -53Q6 -64 16 -62L14 -59Q20 -64 31 -58Q29 -50 19 -50L21 -47Q7 -44 1 -53Z', 3.1],
    ['M-23 -17Q-31 -38 -55 -38L-49 -31L-53 -30Q-44 -14 -23 -17L-40 -29', 3.4],
    ['M-36 -19Q-54 -20 -61 -4Q-47 -1 -36 -19', 3.3],
    ['M30 -39Q47 -47 58 -30L50 -31L51 -26Q39 -25 30 -39L44 -34', 3.1],
    ['M29 1Q44 -15 61 -4L53 1L57 4Q41 13 29 1L46 0', 3.4],
    ['M-1 26Q-15 6 -37 23L-30 24L-33 30Q-20 35 -1 26L-22 24', 3.4, 3],
    ['M17 -39Q23 -34 19 -29M-22 -17Q-18 -13 -23 -9M19 3Q26 5 24 12', 3.1],
    ['M19 -28C9 -34 2 -22 9 -13C17 -3 36 -8 32 -23Q29 -32 19 -28Z', 3.5],
    ['M15 -24L12 -18L21 -24L15 -13L27 -23L22 -12L28 -17', 4.5, 1],
    ['M-23 -9C-38 -16 -46 2 -33 10C-21 19 -5 7 -10 -4Q-14 -13 -23 -9Z', 3.6],
    ['M-29 -5L-33 3L-21 -5L-27 7L-15 -3L-19 7L-14 3', 5, 1],
    ['M24 12C7 5 4 29 21 33C37 37 45 9 24 12Z', 3.6],
    ['M19 17L15 23L27 16L21 28L33 18L29 26', 4.7, 1],
    ['M-44 43Q-18 39 42 43M-4 43Q-9 52 -26 55M-3 45L-5 61M0 44Q7 54 21 53M8 51L15 60', 3.2],
  ];
  const uptake = [
    ['M-60 1Q-41 -1 -6 1T59 0', 3.2],
    ['M-57 -5Q-56 -28 -17 -24Q-20 -4 -57 -5ZM-60 -3L-30 -18M-44 -11L-42 -18', 3.3, 3],
    ['M-9 0L-10 -31L8 -32L9 1M-9 -21H8M-9 -10H8M0 -31V-21M-2 -10V1', 2.8],
    ['M38 -1Q40 -7 38 -16Q23 -13 17 -28Q31 -29 38 -16Q41 -33 58 -34Q55 -18 38 -16', 3.5],
    ['M38 1Q39 12 30 26M37 10L49 21M35 16L23 15', 3.4],
    ['M-42 9l1 1M-31 16l1 1M-18 20h1M-4 21h1M9 19l1 -1M22 15h1', 6.4, 2],
  ];
  const fall = [['M0 -19Q10 -10 2 19M-6 6L2 20L15 9', 3.6, 1]];
  const stages = [
    { label: 'Seed', sketch: kernel },
    { label: 'Root', sketch: root },
    { label: 'Shoot', sketch: light },
    { label: 'Senses', sketch: senses },
    { label: 'Flower', sketch: blossom },
    { label: 'Cells divide', sketch: division },
    { label: 'Cells swell', sketch: expansion },
    { label: 'Fruit ripens', sketch: fruit, seedAt: [17, 3] },
    { label: 'Bird', sketch: flight, scale: 0.84, seedAt: [17, 11] },
    { label: 'New seed', sketch: landing, scale: 0.84, seedAt: [26, 31] },
  ];
  const lastBeat = first + stages.length * interval;
  const beats = [0, ...stages.map((_, i) => first + i * interval), lastBeat].map(
    (f) => wipeTime + f * (diagramTime - wipeTime),
  );
  beats.push(writeAt);

  function description(story, tr) {
    return [
      'From seed to seed.',
      'A seed sprouts. Gravity guides the root down and the shoot bends toward light.',
      'Plants sense vibrations, scents, nutrients and touch.',
      'A flower sets fruit. Its cells divide, then expand as they take in water. The tomato ripens.',
      story,
      'The bird swallows a seed with the pulp and flies over the wall.',
      'The seed passes through intact and lands in the soil.',
      'As older leaves turn yellow, the plant reuses some of their nitrogen in younger leaves.',
      'A hard frost ends this tomato’s season.',
      'The old plant decomposes, returning nutrients to the soil.',
      'In spring, the seed sprouts after rain.',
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

    // The same clockwise path fits a 3 × 4, 4 × 3 or 5 × 2 perimeter.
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
    const cols = W < height * 1.14 ? 3 : W < height * 2.05 ? 4 : 5;
    const half = stages.length / 2;
    const rows = half + 2 - cols;
    const cx = W / 2;
    const cy = (top + bottom) / 2;
    const col = min(W / cols, height * (rows === 2 ? 0.78 : 0.49));
    const band = rows === 2 ? min(col * 0.5, height * 0.3) : 0;
    const row = (height - band) / rows;
    const size = min(col / 174, row / 157);
    const label = max(12, min(26, row * 0.18, col * 0.155));
    function position(i) {
      // Walk right and down, then mirror those points across the centre.
      const n = i % half;
      const direction = i < half ? 1 : -1;
      const x = min(n, cols - 1) - (cols - 1) / 2;
      const y = max(0, n - cols + 1) - (rows - 1) / 2;
      return {
        x: cx + direction * x * col,
        y: cy + direction * y * (row + band) - label * 0.73,
        margin: (stages[i].seedAt ? 73 : 55) * size,
      };
    }
    // Bow the side arrows around the labels, always pointing at the next
    // drawing. Use the tangent at the tip to orient the two pen flicks.
    function arrow(i, part) {
      if (part <= 0) return;
      const a = position(i);
      const b = position((i + 1) % stages.length);
      const vertical = a.x === b.x;
      const sign = vertical ? Math.sign(b.y - a.y) : Math.sign(b.x - a.x);
      const startX = a.x + sign * (vertical ? col * 0.38 : a.margin);
      const endX = b.x + sign * (vertical ? col * 0.38 : -b.margin);
      const startY = a.y + (vertical ? sign * 28 * size : 0);
      const endY = b.y - (vertical ? sign * 28 * size : 0);
      const bendX = vertical ? a.x + sign * col * 0.47 : (startX + endX) * 0.5;
      const bendY = vertical ? (startY + endY) * 0.5 : a.y - sign * 15 * size;
      const pen = min(1.65, max(0.53, size));
      const shaft = new Path2D();
      shaft.moveTo(startX, startY);
      shaft.quadraticCurveTo(bendX, bendY, endX, endY);
      const extent = Math.hypot(endX - startX, endY - startY) + 10 * size;
      ctx.save();
      if (part < 0.72) ctx.setLineDash([(extent * part) / 0.72, extent * 2]);
      art.stroke(ctx, shaft, pen * 3.1, ink);
      if (part > 0.72) {
        ctx.translate(endX, endY);
        ctx.rotate(Math.atan2(endY - bendY, endX - bendX));
        ctx.scale(pen, pen);
        trace('M-12 -8Q-9 -3 0 0L-12 8', 3.4, ink, (part - 0.72) / 0.28);
      }
      ctx.restore();
    }
    words(tr('From seed to seed'), cx, titleY, title, titleRoom, at(0, first), -0.043);
    stages.forEach((step, i) => {
      const start = first + i * interval;
      if (t < start) return;
      const { x, y } = position(i);
      const scale = size * (step.scale || 1);
      ctx.save();
      ctx.translate(x, y);
      // Follow the route towards the new seed, even when the board turns.
      if (step.sketch === flight) {
        if (cols === 3) ctx.rotate(-0.38);
        else ctx.scale(-1, 1);
      }
      sketch(step.sketch, 0, 0, scale, at(start, 0.047));
      if (step.seedAt) {
        const [sx, sy] = step.seedAt;
        sketch(seed, sx * scale, sy * scale, size, at(start + 0.041, 0.012));
      }
      ctx.restore();
      words(tr(step.label), x, y + 49 * size + label * 0.68, label, col * 0.78, at(start + 0.037, 0.023));
      arrow(i, at(start + 0.057, 0.022));
    });

    if (t < lastBeat) return;
    const tall = cols === 3;
    const space = tall ? 2 * row : rows === 2 ? band : row;
    const scale = tall
      ? min(col / 122, (space - label * 1.4) / 226)
      : min(((cols - 2) * col) / 325, space / 134);
    ctx.save();
    ctx.translate(cx, cy - (tall ? label * 0.6 : 0));
    sketch(plant, tall ? 0 : -87 * scale, tall ? -41 * scale : 0, scale, at(lastBeat, 0.077));
    ctx.save();
    if (tall) {
      ctx.translate(-52 * scale, 24 * scale);
      ctx.scale(-1, 1);
    } else ctx.rotate(-PI / 2);
    sketch(fall, 0, 0, scale, at(lastBeat + 0.077, 0.018));
    ctx.restore();
    const x = tall ? 0 : 87 * scale;
    const y = tall ? 79 * scale : -label * 0.6;
    sketch(uptake, x, y, scale, at(lastBeat + 0.095, 0.035));
    const soilLabel = min(label, max(12, scale * 26));
    words(
      tr('Root uptake'),
      x,
      y + 36 * scale + soilLabel * 0.58,
      soilLabel,
      168 * scale,
      at(lastBeat + 0.12, 0.025),
    );
    ctx.restore();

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
  }
  return { draw, description, duration, beats, passes, wipeTime };
})();
