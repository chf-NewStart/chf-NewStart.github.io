// White marker on charcoal. Coordinates in this file are units on the board,
// with the base of each moving part as its origin. No scene bitmaps.
window.GardenArt = (() => {
  'use strict';
  const { sin, cos, PI, abs, min, max } = Math,
    tau = PI * 2;
  let g, L, paper, ink, red, sprig;
  const strokes = new Map();
  function seeded(s) {
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function move(x, y, k = 1, a = 0, sy = k) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(k, sy);
  }
  const back = () => g.restore();
  const curve = (d) => {
    if (typeof d !== 'string') return d;
    if (!strokes.has(d)) {
      if (strokes.size > 1000) strokes.clear();
      strokes.set(d, new Path2D(d));
    }
    return strokes.get(d);
  };
  function shape(d, paint) {
    g.fillStyle = paint;
    g.fill(curve(d));
  }
  // Three overlapping edges approximate the footprint of a slanted felt nib.
  // A downward stroke is broad. Pulling along the slant leaves a finer line.
  function stroke(ctx, path, w, color, opacity = 1) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = w * 0.86;
    ctx.stroke(path);
    ctx.globalAlpha *= 0.79;
    ctx.translate(w * 0.27, -w * 0.17);
    ctx.lineWidth = w * 0.76;
    ctx.stroke(path);
    ctx.translate(-w * 0.53, w * 0.34);
    ctx.globalAlpha *= 0.85;
    ctx.stroke(path);
    ctx.restore();
  }
  function line(d, w = 3, c = ink, opacity = 1) {
    stroke(g, curve(d), w, c, opacity);
  }
  function dash(x, y, x1, y1, w = 2, c = ink, opacity = 1) {
    const p = new Path2D();
    p.moveTo(x, y);
    p.lineTo(x1, y1);
    line(p, w, c, opacity);
  }
  function oval(x, y, r, color, ry = r, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, r, ry, angle, 0, tau);
    g.fillStyle = color;
    g.fill();
  }
  function context(canvas, d) {
    g = canvas.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.lineCap = g.lineJoin = 'round';
    g.clearRect(0, 0, canvas.width / d, canvas.height / d);
  }
  function pigment(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 220;
    const ctx = c.getContext('2d'),
      data = ctx.createImageData(220, 220),
      r = seeded(39);
    for (let i = 0; i < data.data.length; i += 4) {
      for (let j = 0; j < 3; j++) data.data[i + j] = rgb[j];
      data.data[i + 3] = 255 * (0.94 - 0.14 * r());
    }
    ctx.putImageData(data, 0, 0);
    const pat = g.createPattern(c, 'repeat');
    pat.setTransform(new DOMMatrix().scale(0.75));
    return pat;
  }
  function surface() {
    const { W, H } = L;
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
  }

  function ground(includeRoots = true) {
    const { W, H, Y, X, T, patch, S, B, wall } = L;
    const k = max(0.68, min(W / 895, H / 510)),
      r = seeded(123);
    const x0 = W * 0.04,
      x1 = W * 0.96;
    // One quick baseline, lifted slightly at each end.
    let x = x0;
    while (x < x1) {
      const dx = min(x1 - x, (63 + r() * 92) * k);
      const p = new Path2D();
      p.moveTo(x, Y + 2 * r() - 1);
      p.quadraticCurveTo(x + dx * 0.53, Y - 2 + r() * 4, x + dx, Y + r() * 1.4);
      line(p, (1.8 + r() * 1.5) * k);
      x += max(dx * 0.96, 3);
    }
    for (let i = 0; i < W / 19; i++) {
      const x = x0 + r() * (x1 - x0),
        y = Y + (4 + r() ** 2 * 15) * k;
      dash(x, y, x - k * (r() * 9 + 1), y + k * r() * 2, 1.45 * k, ink, 0.49);
    }
    for (const pos of [0.067, 0.134, 0.41, 0.52, 0.667, 0.912, 0.94]) {
      const x = W * pos;
      if (abs(x - T) < patch || abs(x - B) < wall * 0.53 || abs(x - X) < S * 0.19) continue;
      move(x, Y, k * (0.66 + r() * 0.67));
      line('M-8 0Q-10 -8 -15 -10M-4 -1Q-5 -15 -3 -22M1 -4Q3 -13 9 -16M5 0Q9 -7 15 -6', 2.2);
      back();
    }
    if (includeRoots) roots();
    move(T, Y, patch / 45);
    line('M-46 0Q-31 -5 -26 -4Q-11 -11 4 -7T23 -6Q30 -8 45 1', 2.75);
    line('M-32 -1l7 -1m8 -3l3 -1m8 1l3 1m8 2l9 -1m6 0 3 1m6 0h3', 2);
    back();
  }
  function roots() {
    const { X, Y, S, H } = L;
    move(X, Y, S / 300, 0, min(S / 300, (H - Y) / 142));
    line(
      'M-3 -1Q-5 8 -18 16L-51 25L-71 39M1 0C3 16 -8 21 -6 33S-18 49 -16 62M1 0Q12 13 21 13T53 23L72 24M5 5L16 28L35 45',
      2.05,
      ink,
      0.76,
    );
    line(
      'M-48 24L-59 21L-83 24M-18 16L-26 34L-39 42M-6 32L6 42L4 55M16 29L29 30L47 40M45 20L54 33M-68 37L-83 36',
      1.45,
      ink,
      0.54,
    );
    back();
  }
  function masonry() {
    const { B, Y, top, wall } = L;
    const r = seeded(75),
      h = Y - top;
    move(B, top, wall / 100);
    const span = (h * 100) / wall;
    const rows = Math.round((span - 20) / 35);
    const brick = (span - 20) / rows;
    g.lineJoin = 'round';
    const sides =
      'M-39 15Q-42 ' + span * 0.45 + ' -40 ' + (span - 0.8) + ' M39 15Q38 ' + span * 0.48 + ' 40 ' + span;
    line(sides, 3.5);
    line('M-48 3Q-9 0 47 2L48 18Q-4 16 -48 18L-49 4', 3.7);
    line('M-38 19L27 19M-45 6L-20 5M37 12h5', 2.1, ink, 0.73);
    for (let j = 0; j < rows; j++) {
      const y = 18 + brick * j,
        join = (j % 2 === 0 ? -1 : 1) * (7 + r() * 12);
      if (j) line('M-40 ' + y + 'Q-9 ' + (y + r() * 4 - 2) + ' 39 ' + (y + r() * 2 - 1), 2.7);
      dash(join, y, join + r() * 3 - 1.5, y + brick - 1, 2.8);
      if (j % 3 === 0) line('M-37 ' + (y + 4) + 'l13 -.3m-12 6v7', 1.8, ink, 0.6);
      if (j % 3 !== 2)
        for (let i = 0; i < 3; i++) {
          const px = 33 - i * 4.9,
            py = y + brick - 4;
          dash(px, py, px + 5, py - (5 + r() * 6), 1.6, ink, 0.76);
        }
      if (j % 3 === 2) line('M-33 ' + (y + brick - 9) + 'l5 -5m1 6l7 -8m0 7 5 -6', 1.65, ink, 0.62);
    }
    back();
  }
  function sun(x, y, r, pulse, t) {
    move(x, y, (r / 38) * (1 + pulse * 0.105), -0.12);
    line('M-7 -25C9 -29 27 -17 26 1C25 16 14 25 -1 25C-18 25 -27 14 -26 -2Q-24 -21 -4 -26', 3.35);
    line('M11 18Q19 12 20 2', 1.85, ink, 0.72);
    for (let j = 0; j < 12; j++) {
      move(0, 0, 1, (j * tau) / 12 + sin(j * 23) * 0.044 + sin(t * 0.84) * 0.04);
      dash(32 + (j % 3), 0, 41 + (j % 4) * 2, -1, 3.1);
      back();
    }
    back();
  }
  // The vine uses a 300×300 drawing. The living fruit stalks are drawn later
  // from their exact branch joints so they can stretch under a finger.
  const leafGreen = '#9acf76',
    leafYellow = '#f7d36a';
  function leaf(x, y, length, a, mirror = 1, colour = ink, tint = 0, yellow = 0) {
    move(x, y, length / 80, a, (length / 80) * mirror);
    const blade =
      'M1 0Q9 -15 22 -18L21 -12Q33 -24 43 -21L39 -15Q51 -21 59 -14L55 -12Q71 -9 81 0Q68 -2 55 10L56 5Q50 15 33 16L38 10Q28 18 18 14L20 9Q11 11 1 0Z';
    shape(blade, paper);
    if (tint) {
      // The green recedes from the outer edge in uneven marker strokes.
      g.save();
      g.clip(curve(blade));
      g.globalAlpha *= tint;
      for (let j = 0; j < 8; j++) {
        const x = j * 10 + 3;
        const change = between(yellow, (7 - j) * 0.069, 1 - j * 0.069);
        dash(x - 8, 20, x + 11, -23, 8 + sin(j * 2), leafGreen, 0.64 * (1 - change));
        if (change) dash(x - 8, 20, x + 11, -23, 8 + sin(j * 2), leafYellow, 0.86 * change);
      }
      back();
    }
    line(blade, 3.3, colour);
    if (tint) line(blade, 3.3, yellow > 0.5 ? leafYellow : leafGreen, 0.86 * tint);
    line('M0 0Q31 -4 67 -1M20 -1L28 -10M34 -1L44 -12M48 -1L55 -7M24 0L31 8M40 0L47 6', 2.3, colour);
    back();
  }
  function between(t, start, end) {
    const f = min(1, max(0, (t - start) / (end - start)));
    return f * f * (3 - 2 * f);
  }
  // Start time, approximate path length and branch. A new leaf opens
  // only once the leading edge of its own branch has reached the node.
  const branches = [
    [0.25, 102, 'M156 100Q194 57 245 76'],
    [0.21, 88, 'M149 125Q118 91 73 94'],
    [0.11, 108, 'M144 187Q187 147 240 161'],
    [0.05, 89, 'M142 221Q111 193 65 186'],
    [0.01, 83, 'M143 253Q177 228 220 235'],
    [0.34, 49, 'M152 46Q140 24 113 27'],
  ];
  const twigs = [
    [0.12, 66, 'M146 180Q127 154 92 150'],
    [0.11, 41, 'M104 196Q92 185 81 166'],
    [0.17, 49, 'M186 161Q205 138 223 134'],
    [0.3, 52, 'M188 76Q192 44 212 35'],
    [0.25, 58, 'M138 112Q133 83 106 68'],
  ];
  const leaves = [
    [0.29, 83, 94, 77, 2.82, -1],
    [0.27, 99, 96, 66, -2.37, 1],
    [0.35, 108, 70, 46, -2.24, -1],
    [0.44, 114, 27, 52, 2.87, 1],
    [0.39, 144, 19, 51, -0.19, 1],
    [0.4, 211, 35, 50, -0.18, 1],
    [0.34, 236, 74, 59, 0.49, 1],
    [0.33, 232, 73, 44, -0.6, -1],
    [0.27, 222, 135, 58, 0.04, -1],
    [0.21, 240, 161, 62, 0.65, 1],
    [0.16, 176, 166, 49, 0.99, 1],
    [0.15, 70, 187, 65, 2.95, -1],
    [0.18, 86, 180, 51, -2.58, 1],
    [0.09, 123, 206, 57, 1.96, -1],
    [0, 141, 252, 54, 2.86, 1],
    [0.08, 196, 234, 65, 0.66, -1],
    [0.11, 219, 235, 58, -0.27, 1],
  ];
  function trace(path, width, length, part) {
    if (!part) return;
    if (part < 1) g.setLineDash([length * part, 1000]);
    line(path, width);
    if (part < 1) g.setLineDash([]);
  }
  function limbs(paths, width, t) {
    if (t >= 0.44) return line(paths.map((p) => p[2]).join(''), width);
    for (const [start, length, path] of paths) trace(path, width, length, between(t, start, start + 0.1));
  }
  function flower(x, y, scale, a) {
    if (!scale) return;
    move(x, y, scale, a);
    line('M0 -2L-4 -11L2 -6L10 -9L6 -1L10 6L2 4L-4 12L-5 3L-13 0L-3 -3', 2.5);
    oval(0, 0, 2.7, ink);
    back();
  }
  function leafAge(y, phase) {
    // The tip remains green as the older, lower leaves change colour.
    const start = 0.03 + (250 - y) * 0.0039;
    return y < 90 ? 0 : between(phase, start, start + 0.32);
  }
  function vine(t = 1, tint = 0, age = 0) {
    // (141,300) coincides with X at the soil line.
    if (t < 0.4) {
      g.save();
      g.beginPath();
      g.rect(0, 245 - 600 * t, 300, 310);
      g.clip();
    }
    line('M137 299C145 255 135 226 144 186Q147 135 154 102Q169 49 143 15', 4.9);
    line('M144 297C151 267 140 214 149 188M156 133Q172 70 155 41', 2.2, ink, 0.82);
    if (t < 0.4) back();
    limbs(branches, 3.8, t);
    limbs(twigs, 3.1, t);
    for (const [start, x, y, length, angle, side] of leaves) {
      const open = between(t, start, start + 0.115);
      if (!open) continue;
      const tilt = (cos(angle) > 0 ? -1 : 1) * 0.62 * (1 - open);
      leaf(x, y, length * open, angle + tilt, side * (0.34 + 0.66 * open), ink, tint, leafAge(y, age));
    }
    trace('M151 45q-2 -28 -19 -35', 2.4, 43, between(t, 0.34, 0.42));
    flower(127, 11, 0.93 * between(t, 0.42, 0.52), 0.3);
  }
  function print(canvas, layout) {
    L = layout;
    context(canvas, L.d);
    paper = getComputedStyle(document.documentElement).getPropertyValue('--board').trim();
    ink = pigment([252, 254, 246]);
    red = pigment([255, 91, 74]);
    surface();
    ground(false);
    masonry();
    const page = g;
    sprig = document.createElement('canvas');
    const res = min(4, max(1.5, (L.d * L.height) / 300));
    sprig.width = Math.ceil(310 * res);
    sprig.height = Math.ceil(306 * res);
    context(sprig, res);
    g.translate(5, 5);
    vine();
    g = page;
  }
  function seed(x, y, r, a = 0, colour = ink, fill = paper) {
    move(x, y, r / 13, a);
    const d = 'M-14 0C-9 -7 0 -12 7 -9C17 -4 14 8 5 9Q-6 9 -14 0Z';
    shape(d, fill);
    line(d, 2.2, colour);
    line('M-6 1Q3 -6 6 -2Q8 2 4 4', 1.6, colour);
    back();
  }
  const body = 'M1 -25C14 -32 32 -20 31 -1C30 15 18 30 1 30Q-25 29 -31 6C-35 -13 -19 -33 1 -25Z';
  function fruit(x, y, r, a, green, split, ripe = green ? 0 : 1) {
    move(x, y, r / 32, a);
    shape(body, paper);
    if (ripe < 1) {
      line(body, 3.8);
      line('M-20 -5Q-20 -10 -14 -13M-14 20l23 -37M-4 23l22 -34M7 20l14 -21', 2.9, ink, 0.7 * (1 - ripe));
    }
    if (ripe > 0) {
      // Strokes deliberately overlap like the flat edge of a felt tip. The
      // loose registration leaves a sliver of board at the right-hand edge.
      g.save();
      g.clip(curve(body));
      for (let j = 0; j < 11; j++) {
        const d = j * 7.8 - 39;
        const tint = ripe === 1 ? 1 : between(ripe, j * 0.05, 0.5 + j * 0.05);
        dash(
          d - 22,
          35,
          d + 24 + 1.7 * sin(j * 4),
          -32,
          6.55 + sin(j * 3) * 0.65,
          red,
          tint * (0.77 + 0.1 * cos(j * 4)),
        );
        if (j % 2) dash(d - 15, 19, d + 9, -16, 0.9, paper, 0.13 * tint);
      }
      line('M-21 -6Q-19 -14 -11 -15M-23 2v-2', 3.7, ink, ripe);
      line('M10 20Q20 15 22 3', 2.6, ink, 0.68 * ripe);
      back();
      line(body, 4.1);
    }
    if (split) {
      oval(-0.3, 0.7, 24.9, paper, 23.65);
      for (const dir of [-1, 1]) {
        move(0, 0, dir, 0, 1);
        shape('M3 -18Q21 -17 21 -1Q20 14 8 16Q1 12 3 -18', red);
        for (let j = 0; j < 3; j++) oval(11 + 3 * sin(j * 1.6), -10 + 9 * j, 3.8, paper, 1.95, j - 0.98);
        back();
      }
    }
    move(0, -26);
    const star = 'M2 -2Q14 -7 23 -3L9 1Q16 3 18 9L3 4L-1 13L-4 4Q-9 3 -21 9L-10 0L-21 -4Q-12 -7 -3 -3';
    shape(star, ink);
    line(star, 1.7);
    line('M1 1Q-5 -6 -4 -11', 3.4);
    back();
    back();
  }
  function stalk(f, shift, part = 1) {
    const p = new Path2D();
    p.moveTo(f.ax + shift, f.ay);
    p.quadraticCurveTo(
      f.x - f.r * 0.22,
      min(f.ay, f.y - f.r) - f.r * 0.29,
      f.x - f.r * 0.075,
      f.y - f.r * 0.89,
    );
    trace(p, max(1.7, f.r * 0.111), part < 1 ? Math.hypot(f.x - f.ax, f.y - f.ay) + f.r : 0, part);
  }
  // Use direct marker strokes throughout the moving close-up. Only cache
  // the adult plant and textured ink once the board has stopped moving.
  const delays = [0, 0.045, 0.022, 0.012, 0.063];
  function fruitPosition(f, age) {
    const r = f.r * between(age, 0.615, 0.805);
    return { x: f.x - (f.r - r) * 0.075, y: f.y - (f.r - r) * 0.89, r };
  }
  function mature(ctx, layout, fruits, t, reveal, closeUp = false) {
    const { X, Y, S, height } = layout;
    g = ctx;
    L = layout;
    paper = '#101211';
    ink = '#f3f6eb';
    red = '#ff6856';
    g.save();
    try {
      g.lineCap = g.lineJoin = 'round';
      if (reveal) {
        g.save();
        g.globalAlpha = reveal;
        ground();
        masonry();
        back();
      }
      move(X, Y, S / 300, 0, height / 300);
      g.translate(-141, -300);
      vine(t);
      back();
      fruits.forEach((f, i) => {
        stalk(f, 0, between(t - delays[i], 0.35, 0.46));
      });
      fruits.forEach((f, i) => {
        const age = t - delays[i];
        if (age <= 0.45 || (closeUp && i === 0)) return;
        // The petals fall away at the joint. Keep the calyx attached as
        // the young tomato swells downwards under its own weight.
        const open = between(age, 0.45, 0.53) * (1 - between(age, 0.61, 0.678));
        const { x, y, r } = fruitPosition(f, age);
        if (r) fruit(x, y, r, f.a, f.green, false, f.green ? 0 : between(age, 0.75, 0.91));
        if (open) {
          move(x, y);
          g.globalAlpha *= open;
          flower(0, 0, (open * f.r) / 15, f.a + 0.48 * (1 - open));
          back();
        }
      });
    } finally {
      g.restore();
    }
  }
  function bird(x, y, k, dir, t, flying, peck, fed, chirp) {
    move(x, y, k * dir, 0, k);
    const dip = sin(peck * PI);
    if (!flying) {
      line('M-13 -22L-15 -1L-26 0M-15 -2L-9 -1M10 -21L15 -1L4 0M14 -2L23 -1', 3.3);
    }
    move(0, -11 + sin(t * 3) * 1.35, 1, flying ? -0.17 : -0.61 * dip);
    move(15, -22, 1, (flying ? 0.19 : 0.015) + sin(t * 1.94) * 0.068);
    const tail = 'M1 -16L64 -34L52 -22L70 -24Q40 -3 4 6Z';
    shape(tail, paper);
    line(tail, 3.4);
    line('M14 -6L54 -23M19 -4L52 -14', 2.35);
    back();
    const body = 'M-40 -50C-47 -29 -44 -9 -23 -3Q12 10 34 -18L47 -34Q26 -35 8 -53Q-11 -76 -40 -50Z';
    shape(body, paper);
    line(body, 3.5);
    line('M-37 -27l4 7m3 -3 3 6m1 -9 3 5m-2 7 3 3m3-8 3 4m3-2 2 4M-8 -9l3 1', 2.05);
    // A head pivot, two halves of the bill, and an independently blinking eye.
    move(-23, -52 + dip * 13, 1, -dip * 0.53 + 0.095 * sin(t * 2.57) - 0.045);
    const head = 'M-18 16Q-27 -12 -9 -22Q3 -28 14 -21L20 -26L18 -20L27 -20L21 -16Q28 -11 28 7';
    shape(head + 'L17 20L-15 21Z', paper);
    line(head, 3.6);
    const bill = 'M-19 -2L-43 6L-19 7Z';
    shape(bill, paper);
    line(bill, 2.9);
    line('M-40 6L-21 4', 1.3);
    move(-20, 7, 1, chirp ? -0.4 : 0);
    line('M0 4L-19 0L-1 -1', 2.2);
    back();
    if (t % 4.95 < 0.12 && !flying) line('M-14 -5Q-8 -1 -3 -5', 2.6);
    else {
      oval(-7, -6, 5.45, ink);
      oval(-8.6, -7.5, 1.7, paper);
    }
    line('M-12 -14Q-7 -17 -4 -14M6 6l3 -2m3 5 3 -2', 1.8);
    back();
    move(-6, -28, 1, flying ? -0.79 + sin(t * 23) * 1.15 : 0.22 + 0.018 * cos(t * 2.2));
    const wing = 'M-8 0C-17 -16 -1 -23 16 -18Q31 -12 57 -19L47 -8L55 -10Q33 14 8 9Q-1 8 -8 0Z';
    shape(wing, paper);
    line(wing, 3.2);
    line('M-5 -11Q-4 -2 3 -10Q6 -3 11 -11Q15 -5 18 -10M8 0Q20 0 32 -8M15 4Q34 1 46 -10', 2.45);
    back();
    if (fed) {
      oval(-18, -20, 15, paper);
      oval(-18, -20, 12.8, red);
      seed(-18, -20, 9, -0.65, paper, ink);
    }
    back();
    if (chirp) line('M-73 -71l-12 -9M-75 -63l-17 -1M-73 -56l-13 6', 2.85);
    back();
  }
  function loupe(b, phase) {
    const { W, H, tall } = L;
    const x = W * (tall ? 0.5 : 0.52),
      y = H * (tall ? 0.398 : 0.395);
    const r = min(W * 0.15, H * (tall ? 0.071 : 0.112));
    const sx = b.x - b.dir * 18 * b.scale,
      sy = b.y - 31 * b.scale;
    const f = min(1, phase * 2.5);
    move(0, 0);
    g.globalAlpha = f;
    g.setLineDash([4, 5]);
    dash(sx, sy, x, y, 4.1, paper);
    dash(sx, sy, x, y, 1.8, ink);
    g.setLineDash([]);
    oval(sx, sy, 12 * b.scale, red);
    seed(sx, sy, 9 * b.scale, -0.6, ink, paper);
    move(x, y, (r / 63) * (0.72 + 0.28 * f));
    oval(0, 0, 64, paper);
    line('M-5 -61C30 -65 61 -37 62 0C62 38 31 62 0 62C-34 63 -64 36 -61 -3C-59 -40 -38 -59 -4 -61', 3.7);
    line('M6 -55Q44 -51 53 -14M-55 4Q-51 41 -21 50', 2);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4;
      move(36 * cos(a), 36 * sin(a), 1, a);
      dash(5, -2, 5, 5, 10 - phase * 6.6, red, 1 - phase * 0.35);
      back();
    }
    seed(0, 0, 27, -0.52);
    back();
    back();
  }
  // One shower across the garden. Fade in below the caption and stop
  // each drop at the first surface it reaches, including the wall cap.
  function shower(time) {
    const { W, Y, B, wall, top, skyTop, U } = L;
    const ceiling = skyTop + 8;
    const height = Y - ceiling;
    const slope = min(0.085, (W * 0.05) / height);
    const count = Math.round(min(360, W * 0.46));
    const rand = seeded(524);
    const water = '#a1d5f3';
    for (let i = 0; i < count; i++) {
      const start = ((i + rand()) / count) * 0.67;
      const t = (time - start) / (0.24 + rand() * 0.09);
      const x = W * (0.065 + 0.915 * rand());
      if (t <= 0 || t >= 1) continue;
      const onWall = abs(x - slope * (top - ceiling) - B) < wall * 0.48;
      const hit = onWall ? top : Y;
      const landing = (0.86 * (hit - ceiling)) / height;
      const size = (0.9 + 0.77 * U) * (1 + 0.22 * sin(i));
      if (t < landing) {
        const head = (height * t) / 0.86;
        const tail = max(0, head - height * 0.044);
        const opacity = 0.84 * between(t, 0, 0.13);
        dash(x - slope * tail, ceiling + tail, x - slope * head, ceiling + head, size, water, opacity);
      } else if (t < landing + 0.14) {
        const splash = (t - landing) / 0.14;
        const at = x - slope * (hit - ceiling);
        for (const side of [-1, 1]) {
          const dx = side * (1 + 2 * splash) * size;
          dash(at + dx, hit - splash * 4, at + 1.6 * dx, hit - splash * 7, size, water, 1 - splash);
        }
      }
    }
  }
  function shoot(x, y, f, h) {
    if (!f) return;
    move(x, y, (f * h) / 100);
    line('M0 0C-9 -41 15 -49 -3 -86M0 0Q0 12 -12 25M-1 9L10 18', 3.7);
    leaf(1, -48, 51, -0.63);
    leaf(1, -57, 51, -2.54, -1);
    leaf(1, -73, 35, -0.96);
    leaf(-1, -79, 31, -2.2, -1);
    back();
  }
  const straw = '#efb971',
    ochre = '#bd8656';
  const mix = (a, b, f) => a + (b - a) * f;
  // Follow existing leaf veins, petioles and stem in the vine's own coordinates.
  // Each moving mark represents nitrogen being reused within this plant.
  const transfers = [
    [0.26, 'M263 223L220 235Q177 228 143 253Q140 221 144 186Q147 135 154 102Q194 57 232 73L262 52'],
    [0.38, 'M96 265L143 253Q140 221 144 186Q147 135 154 102Q169 49 144 19L183 12'],
    [0.51, 'M25 196L65 186Q111 193 142 221L144 186Q147 135 154 102Q162 71 152 46Q140 24 113 27L79 36'],
    [0.62, 'M281 193L240 161Q187 147 144 187Q147 135 154 102Q194 57 232 73L270 94'],
  ].map(([start, path]) => {
    const guide = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    guide.setAttribute('d', path);
    return { start, guide, length: guide.getTotalLength() };
  });
  function recycle(age) {
    for (const { start, guide, length } of transfers) {
      const u = (age - start) / 0.37;
      if (u <= 0 || u >= 1) continue;
      const head = guide.getPointAtLength(length * u);
      const tail = guide.getPointAtLength(max(0, length * u - 16));
      const size = min(1, u * 11, (1 - u) * 9);
      dash(tail.x, tail.y, head.x, head.y, 5 * size, straw);
      oval(head.x, head.y, 8.3 * size, paper);
      oval(head.x, head.y, 5.8 * size, straw);
    }
  }
  // The same flakes follow the season clock on every redraw. Pausing or
  // turning the phone keeps the gust in place. Reduced motion uses stills.
  function flurry(wilt, foreground) {
    if (wilt <= 0 || wilt >= 1) return;
    const { W, H, B, top, wall, Y, tall } = L;
    const ceiling = H * (tall ? 0.29 : 0.25);
    const sky = Y - ceiling;
    const k = min(1.65, max(0.9, sky / 350));
    const count = min(670, max(260, (W * sky) / 680));
    const rand = seeded(foreground ? 682 : 415);
    const fade = between(wilt, 0, 0.12) * (1 - between(wilt, 0.73, 1));
    // Two gusts pass from left to right. Near flakes travel farther and
    // fall faster. The shared swell keeps them moving in loose waves.
    const wind = wilt * 0.98 + 0.36 * between(wilt, 0.08, 0.45) + 0.24 * between(wilt, 0.56, 0.91);
    g.save();
    for (let i = 0; i < count * (foreground ? 0.37 : 1); i++) {
      const near = foreground ? 0.72 + 0.28 * rand() : 0.15 + 0.55 * rand();
      const phase = rand() * tau;
      const slip = rand() * 1.91 - 1.62;
      const height = rand() * 1.55 - 0.56;
      const fall = wilt * (0.21 + near * 0.36 + 0.17 * rand());
      const flutter = phase + wilt * 13;
      const across = slip + wind * (0.56 + near * 0.54) + 0.015 * sin(flutter);
      const wave = sin(6 * height + across * 4 - 11 * wilt);
      const down = height + fall + 0.047 * wave + 0.019 * cos(flutter);
      if (across < 0 || across > 1 || down < 0 || down > 1) continue;
      const x = across * W,
        y = ceiling + down * sky;
      if (!foreground && y >= top && abs(x - B) < wall * 0.42) continue;
      const r = k * (0.62 + 1.59 * near * near);
      const edge = min(1, down * 7, (1 - down) * 16, across * 32, (1 - across) * 32);
      g.globalAlpha = fade * edge * (0.39 + 0.61 * near) * (0.89 + 0.11 * sin(flutter));
      oval(x, y, r * (1.07 + 0.32 * near), '#eff8ff', r * 0.94, 0.36 + 0.32 * wave);
      if (near > 0.88) oval(x - r * 0.83, y + r * 0.5, r * 0.65, '#deedf6');
    }
    back();
  }
  function snowCover(wilt, thaw) {
    const snow = between(wilt, 0.18, 0.87) * (1 - thaw);
    if (!snow) return;
    const { W, Y, top, wall, B, U } = L;
    const white = '#e2eff4';
    // A thin cap on the bricks and small drifts on the lee side.
    move(B, top + 0.5, wall / 100, 0, (snow * wall) / 100);
    shape('M-52 3Q-48 -6 -33 -5Q-20 -16 -4 -10Q16 -15 24 -9Q52 -10 52 3Q31 6 10 3Q-17 2 -52 3Z', white);
    back();
    for (const [x, width, height] of [
      [0.12, 0.08, 7],
      [0.43, 0.13, 10],
      [0.69, 0.09, 14],
      [0.91, 0.055, 6],
    ]) {
      move(x * W, Y, width * W, 0, snow * U * height);
      shape('M-1 0Q-0.68 -0.17 -0.44 -0.68Q-0.17 -1.2 0.22 -0.52Q0.53 -0.38 1 0Z', white);
      back();
    }
  }
  // Split the existing stem at its two main joints. Once the leaves have
  // fallen, the three lengths fold against one another from the tip down.
  const sections = [
    [137, 299, 144, 186, 1.42, 'M137 299C145 255 135 226 144 186', [2, 3, 4], [0, 1, 2]],
    [144, 186, 154, 102, -1.55, 'M144 186Q147 135 154 102', [0, 1], [3, 4]],
    [154, 102, 143, 15, 1.5, 'M154 102Q169 49 143 15', [5], []],
  ];
  function bareStem(wilt, thaw, decay) {
    let x = 137,
      y = 299;
    sections.forEach(([ax, ay, bx, by, bend, path, limbs, tips], i) => {
      const fold = bend * between(wilt + thaw * 0.2, 0.78 - i * 0.07, 1.16 - i * 0.055);
      move(x, y, 1, fold);
      g.translate(-ax, -ay);
      const colour = wilt < 0.53 ? ink : ochre;
      line(path, 4.8, colour, 1 - between(decay, 0.16, 0.86 - i * 0.09));
      const retained = 1 - between(wilt, 0.45, 0.89 - i * 0.02);
      if (retained) {
        for (const j of limbs) line(branches[j][2], 3.8, colour, retained);
        for (const j of tips) line(twigs[j][2], 3.1, colour, retained);
        if (i === 2) {
          line('M151 45q-2 -28 -19 -35', 2.4, colour, retained);
          flower(127, 11, 0.93 * retained, 0.3);
        }
      }
      back();
      x += (bx - ax) * cos(fold) - (by - ay) * sin(fold);
      y += (bx - ax) * sin(fold) + (by - ay) * cos(fold);
    });
  }
  function litter(wilt, decay) {
    const rand = seeded(127);
    leaves.forEach(([, x, y, length, angle, side], i) => {
      // Bottom leaves let go first. Each flutters toward its own resting spot.
      const start = 0.12 + (1 - y / 300) * 0.32 + rand() * 0.12;
      const wilted = between(wilt, start - 0.26, start);
      const fall = between(wilt, start, start + 0.21 + (300 - y) * 0.00075);
      const dry = between(decay, rand() * 0.35, 0.5 + rand() * 0.47);
      const dir = cos(angle) < 0 ? -1 : 1;
      const droop = angle + dir * 0.79 * wilted;
      const settled = (dir > 0 ? 0 : angle < 0 ? -PI : PI) + sin(3.7 * i) * 0.16;
      const dx = mix(x, 75 + rand() * 165, fall) + 18 * sin(PI * fall) + sin(3 * PI * fall) * 14 * dir;
      const dy = mix(y, 290 - rand() * 9, fall) + dry * 6;
      if (dry === 1) return;
      const angleNow = mix(droop, settled, fall) + 0.46 * sin(fall * 4 * PI);
      const size = length * (1 - 0.36 * fall) * (1 - 0.93 * dry);
      const tint = 1 - between(wilt, 0.02, start);
      leaf(
        dx,
        dy,
        size,
        angleNow,
        side * (1 - 0.38 * wilted),
        wilted < 0.32 ? ink : i % 3 ? straw : ochre,
        tint,
        leafAge(y, 1),
      );
    });
  }
  function landingX(f) {
    return f.x + (f.kind === 'vine' ? L.S * (f.i % 2 ? 0.056 : -0.064) : 0);
  }
  function fallenFruit(f, wilt, decay) {
    const { Y } = L;
    const onVine = f.kind === 'vine';
    const drop = onVine ? between(wilt, 0.08 + f.i * 0.063, 0.34 + f.i * 0.063) : 1;
    const soften = between(wilt + decay, 0.65, 1.43);
    if (soften === 1) return;
    if (!drop) stalk(f, 0);
    const x = mix(f.x, landingX(f), drop);
    if (f.kind === 'eaten') {
      move(x, Y - 2, (f.r / 32) * (1 - soften));
      line('M-28 0Q-13 -10 0 -4L10 -8L29 -1M-18 -1L9 -3', 4, red);
      back();
      return;
    }
    // The tomato lands and splits before its flesh collapses into the litter.
    const land = Y - 0.89 * f.r;
    move(x, mix(f.y, land, drop * drop) + f.r * 0.83 * soften, 1 - 0.88 * soften, 0, 1 - 0.95 * soften);
    fruit(0, 0, f.r, f.a + (onVine ? drop * 0.64 : 0), f.green, !f.green && drop === 1);
    back();
  }
  // Show a little more of the shared soil once the canopy has fallen.
  function soilView(decay) {
    const { W, H, Y, T, B, top, tall } = L;
    const clearance = top - (tall ? H * 0.28 + 8 : H * 0.23 + 10);
    const lift = max(0, min(H * 0.145, clearance)) * between(decay, 0, 0.8);
    if (lift) {
      surface();
      g.translate(0, -lift);
      ground(false);
      masonry();
    }
    const depth = max(26, min(H * 0.17, H - Y + lift - 53));
    const nib = min(1.65, max(0.82, depth / 94));
    // Echo the little stones and scuffs in the first root scene.
    const r = seeded(126);
    move(0, Y);
    g.globalAlpha = 0.42 * between(decay, 0.08, 0.73);
    for (let i = 0; i < W / (8 * nib); i++) {
      const x = W * (0.04 + 0.91 * r());
      const y = depth * (0.16 + 0.84 * r());
      dash(x, y, x + nib * (1 + 4 * r()), y - 2 * nib * r(), 1.25 * nib, ink, 0.42);
    }
    for (const [x, y, angle] of [
      [0.14, 0.84, -0.27],
      [0.47, 0.24, 0.13],
      [0.61, 0.92, -0.07],
    ]) {
      move(x * W, y * depth, nib * 0.61, angle);
      line('M-10 0Q-3 -11 4 -6L12 2Q11 6 -6 6Q-14 5 -10 0ZM-7 2l5 -6m-1 7 4 -5', 1.65);
      back();
    }
    back();
    return { depth, reach: min((T - B) * 0.62, depth * 1.18), nib };
  }
  function compost(decay) {
    const { X, Y, S } = L;
    const r = seeded(392);
    move(X, Y, S / 300);
    for (let i = 0; i < 45; i++) {
      const x = r() * 212 - 103,
        y = r() * 17 - 14;
      const part = between(decay, r() * 0.55, 0.86);
      const length = 3 + r() * 9;
      if (part) dash(x, y, x + length, y + 5 * sin(i), part * 3.2, i % 5 ? ochre : straw);
    }
    back();
  }
  // Branch curves run from the taproot outwards. Nutrient paths end
  // on these same curves even if the player rotates the phone mid-scene.
  const rootBranches = [
    [0.21, -0.52, 0.26, -1, 0.48],
    [0.43, -0.52, 0.55, -0.7, 0.76],
    [0.59, -0.24, 0.74, -0.18, 0.97],
    [0.28, 0.46, 0.38, 0.72, 0.57],
    [0.51, 0.24, 0.62, 0.37, 0.84],
  ];
  function rootPoint(index, fraction, soil) {
    const [base, cx, cy, x, y] = rootBranches[index];
    const t = fraction,
      q = 1 - t;
    return [
      L.T + soil.reach * (2 * q * t * cx + t * t * x),
      L.Y + soil.depth * (q * q * base + 2 * q * t * cy + t * t * y),
    ];
  }
  function youngRoots(growth, soil) {
    const { T, Y } = L;
    const { depth, reach, nib } = soil;
    const tap = new Path2D();
    tap.moveTo(T, Y - 4);
    tap.bezierCurveTo(T + 3 * nib, Y + depth * 0.15, T - 3 * nib, Y + depth * 0.41, T, Y + depth * 0.6);
    trace(tap, 2.9 * nib, depth * 0.61 + 4, between(growth, 0, 0.33));
    rootBranches.forEach(([base, cx, cy, x, y], i) => {
      const part = between(growth, base * 0.56 + 0.01, 0.48 + base * 0.42);
      if (!part) return;
      const p = new Path2D();
      p.moveTo(T, Y + depth * base);
      p.quadraticCurveTo(T + reach * cx, Y + depth * cy, T + reach * x, Y + depth * y);
      trace(p, nib * (i === 2 ? 2.35 : 1.9), 1.06 * Math.hypot(reach * x, depth * (y - base)), part);
      const [a, b] = rootPoint(i, 0.52, soil);
      const h = between(part, 0.55, 1);
      if (h)
        dash(
          a,
          b,
          a + (x < 0 ? -1 : 1) * reach * (i === 2 ? 0.22 : 0.07) * h,
          b + depth * 0.14 * h,
          1.2 * nib,
        );
    });
  }
  const glycine = '#a6d880';
  function nutrient(x, y, r, pair) {
    if (pair) {
      oval(x - r * 0.72, y + r * 0.34, r * 0.69, glycine);
      oval(x + r * 0.72, y - r * 0.34, r * 0.69, glycine);
    } else oval(x, y, r, straw, r * 0.85, -0.45);
  }
  function nutrients({ decay, growth, uptake }, soil) {
    const { X, S, Y, T } = L;
    const { depth, nib, reach } = soil;
    const random = seeded(371);
    // Nitrate enters the soil water. Some stays near the old plant.
    for (let i = 0; i < 14; i++) {
      const emerge = between(decay, 0.12 + random() * 0.29, 0.71 + random() * 0.27);
      const x = X + (random() - 0.5) * S * 0.59;
      const y = Y + depth * (0.19 + 0.54 * random()) * emerge;
      const size = nib * (2.5 + random() * 1.25) * emerge;
      if (!size) continue;
      if (i >= 9) nutrient(x, y, size * 0.83, false);
      else travel(i % 3, x, y, size, 0.049 * i, 0.46 + 0.049 * i, false);
    }
    // Soil amino acids are illustrated locally, close to the young roots.
    const pair = between(growth, 0.4, 0.75);
    if (pair) {
      travel(3, T + 1.03 * reach, Y + depth * 0.28, nib * 3.3 * pair, 0.28, 0.57, true);
      travel(4, T + 0.95 * reach, Y + depth * 0.9, nib * 3.5 * pair, 0.5, 0.8, true);
    }
    function travel(index, x, y, radius, start, arrive, pair) {
      const [endX, endY] = rootPoint(index, 0.9, soil);
      const into = between(uptake, arrive, arrive + 0.14);
      if (into === 1) return;
      if (into) {
        // The dot narrows to a short stroke that runs up the root.
        const a = rootPoint(index, 0.9 - into * 0.9, soil);
        const b = rootPoint(index, min(0.9, 1.16 - into * 0.9), soil);
        dash(...a, ...b, 2.8 * nib, pair ? glycine : straw, 1 - into * into);
        nutrient(...a, radius * (1 - into), pair);
        return;
      }
      const t = between(uptake, start, arrive);
      const px = mix(x, endX, t);
      const py = mix(y, endY, t) + depth * sin(t * PI) * (0.1 + 0.06 * sin(t * 7 + index));
      if (t > 0 && t < 1 && !pair) {
        const tail = sin(t * PI) * nib;
        dash(px - 12 * tail, py + 2 * tail, px - 5 * tail, py, 1.6 * nib, straw, 0.48);
      }
      nutrient(px, py, radius, pair);
    }
  }
  // First the radicle breaks through the seed coat. The cotyledons then
  // part and the first true leaves open above them.
  function seedling(growth) {
    const { T, Y, flagH } = L;
    const up = between(growth, 0.09, 0.97);
    const open = between(growth, 0.29, 0.74);
    const top = between(growth, 0.67, 1);
    move(T, Y - 4, flagH / 100);
    trace('M0 0C-9 -41 15 -49 -3 -86', 3.7, 89, up);
    if (open) {
      const y = -min(51, up * 85);
      const angle = -1.49 + open * 1.03;
      for (const side of [-1, 1]) {
        move(1, y, side * open, side === 1 ? angle : -angle, open);
        const blade = 'M0 0Q14 -18 49 -1Q23 14 0 0Z';
        shape(blade, paper);
        line(blade, 3.4);
        line('M4 0Q22 -3 37 -1', 2.7, '#a6d880');
        back();
      }
    }
    if (top) {
      leaf(1, -min(73, up * 85), 37 * top, -1.3 + top * 0.52);
      leaf(-1, -min(79, up * 85), 34 * top, -1.9 - top * 0.48, -1);
    }
    back();
  }

  // Follow one ripe tomato that the bird left behind. If the player
  // dropped all the fruit, use its actual resting place by the wall.
  function localSeed({ fruits, decay, growth }, soil) {
    const fruit =
      fruits.find((f) => !f.green && f.kind === 'vine') ||
      fruits.find((f) => !f.green && f.kind === 'ground');
    if (!fruit) return;
    const { T, Y, U, flagH, B, wall } = L;
    const origin = landingX(fruit);
    const emerge = between(decay, 0.12, 0.46);
    // Let the seed roll just clear of the bricks or the edge of the board.
    const margin = flagH * 0.4;
    const x = mix(origin, max(margin, min(origin, B - wall * 0.55 - margin)), emerge);
    const sprout = max(0, growth - 0.18);
    if (sprout) {
      // The second seedling is a little younger and leans the other way.
      move(x, Y, -0.75, 0, 0.75);
      g.translate(-T, -Y);
      youngRoots(sprout, { ...soil, reach: min(soil.reach, x, B - wall * 0.55 - x) });
      seedling(sprout);
      back();
    }
    const coat = emerge * (1 - between(sprout, 0.15, 0.36));
    if (coat) seed(x, Y - 3, min(20, max(9, U * 11)) * coat, 0.3, ink, red);
  }

  function frame(canvas, M, t) {
    const { d, X, Y, S, height, T, flagH, sunX, sunY, sunR } = L;
    context(canvas, d);
    const { b, fruits, seedAt, stage, wilt, decay } = M;
    const soil = decay ? soilView(decay) : null;
    if (M.sunset < 1) {
      g.save();
      g.globalAlpha = 1 - M.sunset;
      sun(sunX, sunY, sunR, M.sunPulse, t);
      back();
    }
    if (M.growth > 0.3) {
      const rise = between(M.growth, 0.3, 1);
      sun(T, Y - flagH * (1.16 + 0.43 * rise), min(sunR, flagH * 0.28) * rise, 0, t);
    }
    flurry(wilt, false);
    const shift = M.sway * S;
    g.save();
    g.globalAlpha = 1 - between(decay, 0.06, 0.85);
    roots();
    back();
    move(X + shift, Y, S / 300, 0, height / 300);
    if (wilt) {
      g.translate(-141, -300);
      bareStem(wilt, M.thaw, decay);
      litter(wilt, decay);
    } else if (M.foliage) {
      g.translate(-141, -300);
      vine(1, M.foliage, M.senescence);
      recycle(M.senescence);
    } else g.drawImage(sprig, -146, -305, 310, 306);
    back();
    if (wilt) {
      // Keep the first ripe fruit in view when two land together.
      for (let i = fruits.length - 1; i >= 0; i--) fallenFruit(fruits[i], wilt, decay);
      snowCover(wilt, M.thaw);
      flurry(wilt, true);
      if (decay) compost(decay);
    } else {
      for (const f of fruits) {
        if (f.kind === 'vine' || f.kind === 'held') stalk(f, shift);
      }
      for (const f of fruits) {
        if (f.kind === 'eaten') fallenFruit(f, 0, 0);
        else fruit(f.x, f.y, f.r, f.a, f.green, f.kind === 'ground');
      }
    }
    if (decay) localSeed(M, soil);
    if (seedAt) seed(seedAt.x, seedAt.y, seedAt.r, seedAt.angle, ink, red);
    if (b.visible) bird(b.x, b.y, b.scale, b.dir, t, b.flying, b.peck, b.fed, b.chirp);
    if (M.growth) {
      youngRoots(M.growth, soil);
      seedling(M.growth);
    }
    if (soil) nutrients(M, soil);
    if (stage === 'fed') loupe(b, M.reveal);
    if (stage === 'rain') shower(M.rain);
    for (const p of M.fx) {
      const c = p.color === '#e86825' || p.color === '#f1713b' ? red : ink;
      dash(p.x, p.y, p.x + p.vx * 0.021, p.y + p.vy * 0.021, max(1.25, p.size), c, min(1, p.life * 4));
    }
  }
  function diagram(canvas, progress, aging) {
    context(canvas, 2);
    function arrow(x, y) {
      move(x, y);
      g.setLineDash([4, 6]);
      line('M0 4Q28 -8 56 3', 2.1);
      g.setLineDash([]);
      line('M46 -5L57 3L45 8', 2.3);
      back();
    }
    if (aging) {
      leaf(24, 88, 107, -0.51, 1, ink, 1, 1);
      arrow(169, 66);
      for (let j = 0; j < 4; j++) oval(151 + 25 * j, 53 - 11 * sin((j * PI) / 3), 4.5, straw);
      line('M326 107Q331 71 320 48', 4);
      leaf(328, 79, 68, -0.64, 1, ink, 1);
      leaf(326, 68, 64, -2.82, -1, ink, 1);
      leaf(321, 49, 47, -0.95, 1, ink, 1);
    } else if (progress === 2) {
      line('M17 72Q196 68 400 72', 3.1);
      leaf(37, 64, 90, -0.39, 1, straw);
      line('M153 66l15 -6m1 8 12 -4M85 67l13 -5', 3.4, ochre);
      line('M196 71L195 11L234 10L232 71M196 30H234M196 51H232M214 11V30M209 51V71', 3.1);
      shoot(344, 70, 1, 61);
      line('M343 77Q332 96 302 99L289 110M342 79Q335 99 336 114M313 97L305 110M340 83Q358 93 372 111', 3.2);
      for (let i = 0; i < 12; i++) nutrient(71 + i * 22, 81 + 23 * sin(i * 0.23), 4.2, false);
      nutrient(379, 93, 4.8, true);
    } else if (progress === 0) {
      fruit(74, 65, 44, -0.16, false, false);
      arrow(150, 62);
      fruit(271, 63, 43, 0.22, false, true);
      seed(370, 66, 22, -0.61);
    } else {
      fruit(50, 65, 40, -0.19, false, true);
      arrow(106, 59);
      bird(203, 103, 0.95, 1, 1, false, 0, true, false);
      arrow(277, 59);
      if (progress === 1) seed(375, 59, 23, -0.5);
      else {
        line('M335 97Q364 94 413 97', 2.3);
        shoot(374, 95, 1, 76);
      }
    }
  }
  // The visitor alights only once the very same fruit is ripe.
  function arrival(ctx, layout, light, flight) {
    const previous = g;
    g = ctx;
    const { sunX, sunY, sunR, W, B, top, wall, U, tall } = layout;
    g.save();
    g.globalAlpha = light;
    sun(sunX, sunY, sunR, 0, 0);
    if (flight) {
      g.globalAlpha = 1;
      const scale = U * (tall ? 1.03 : 0.97);
      const x = B + (W + 80 * scale - B) * (1 - flight);
      const y = top + 0.05 * wall - scale * (35 * (1 - flight) + 34 * sin(flight * PI));
      bird(x, y, scale, 1, flight * 0.8, flight < 0.985, 0, false, false);
    }
    g.restore();
    g = previous;
  }
  function palette() {
    return { paper, ink, red };
  }
  return { print, frame, mature, arrival, diagram, palette, stroke, body, fruitPosition };
})();
