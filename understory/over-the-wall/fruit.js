// A magnified section of the fruit wall. Keep the same boundaries, nuclei
// and seed pockets from the first tap until the skin closes over them.
window.FruitDrawing = (() => {
  'use strict';
  const { PI, sin, cos, min, max, hypot } = Math;
  const ink = '#f3f6eb',
    paper = '#101211',
    water = '#8cd5fb';
  const tilt = -0.088;
  const mix = (a, b, t) => a + (b - a) * t;
  const paths = new Map();
  function path(d) {
    if (typeof d !== 'string') return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  const outline = new Path2D();
  outline.addPath(path(GardenArt.body), new DOMMatrix().scale(4));

  // Pairs of points on the outer and inner edges of a strip of tissue.
  // Adjacent cells share a wall. Inserting one more wall makes two daughters.
  const strip = [
    [
      [-40, -94],
      [-26, -46],
    ],
    [
      [32, -96],
      [18, -48],
    ],
    [
      [90, -75],
      [49, -27],
    ],
    [
      [114, -11],
      [59, 2],
    ],
    [
      [100, 57],
      [49, 37],
    ],
    [
      [56, 98],
      [19, 58],
    ],
    [
      [-10, 109],
      [-11, 56],
    ],
    [
      [-73, 87],
      [-45, 44],
    ],
    [
      [-111, 36],
      [-60, 11],
    ],
    [
      [-111, -30],
      [-49, -22],
    ],
  ];
  const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const half = (a, b) => lerp(a, b, 0.5);
  const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  function cell(a, b, c, d, depth = 0) {
    const u = half(a, b),
      v = half(d, c);
    const mid = half(u, v);
    const width = distance(half(a, d), half(b, c)),
      height = distance(u, v);
    // Bisect the longer dimension so repeated taps give compact daughters.
    const points = width >= height ? [a, b, c, d] : [b, c, d, a];
    return { points, mid, width: max(width, height), height: min(width, height), depth };
  }
  function create() {
    const cells = strip.map(([a, b], i) => {
      const [c, d] = strip[(i + 1) % strip.length];
      return cell(a, c, d, b);
    });
    return { cells, growing: [], size: 0, ripe: 0 };
  }
  function split(f, node, instant) {
    const [a, b, c, d] = node.points;
    const u = half(a, b),
      v = half(d, c);
    node.children = [cell(a, u, v, d, node.depth + 1), cell(u, b, c, v, node.depth + 1)];
    node.t = instant ? 1 : 0.16;
    if (!instant) f.growing.push(node);
  }
  function advance(f, dt) {
    if (!f.growing.length) return false;
    for (const node of f.growing) node.t = min(1, node.t + dt / 0.38);
    f.growing = f.growing.filter((node) => node.t < 1);
    return true;
  }
  function contains(node, [x, y]) {
    return node.points.every(([ax, ay], i, points) => {
      const [bx, by] = points[(i + 1) % 4];
      return (bx - ax) * (y - ay) >= (by - ay) * (x - ax);
    });
  }
  function measure(x, top, bottom, W, compact) {
    const h = bottom - top;
    const r = max(44, min(x * 0.8, (h - (compact ? 0 : 59)) / 2.25, 210));
    const y = (top + bottom) / 2 + 0.13 * r - (compact ? 0 : 28);
    const ux = compact ? W * 0.79 : x;
    const uy = compact ? (top + bottom) * 0.5 - 55 : y + r + 30;
    const unit = max(0.83, min(1.27, r / 117));
    const width = min(251 * unit, W * (compact ? 0.29 : 0.7));
    return { x, y, r, ux, uy, unit, width, compact };
  }
  const radius = (box, f) => box.r * (0.76 + 0.24 * f.size);
  // Invert both the tilt of the drawing and the little magnifier. The
  // point beneath a stationary fingertip stays fixed as the scale changes.
  const lensRadius = 49;
  function divideAt(box, f, dx, dy, instant) {
    const k = 128 / radius(box, f);
    const p =
      dx == null
        ? f.lastTap || f.cells[3].mid
        : [(dx * cos(tilt) + dy * sin(tilt)) * k, (dy * cos(tilt) - dx * sin(tilt)) * k];
    const lens = f.lens;
    const inLens = lens && distance(p, lens.center) <= lensRadius;
    const point = inLens
      ? [lens.point[0] + (p[0] - lens.p[0]) / lens.scale, lens.point[1] + (p[1] - lens.p[1]) / lens.scale]
      : p;
    let node = f.cells.find((n) => contains(n, point));
    // A tap on a seed must never divide an unrelated cell.
    f.missed = !node;
    if (!node) {
      f.lens = null;
      return false;
    }
    while (node.children) {
      node.t = 1;
      node = contains(node.children[0], point) ? node.children[0] : node.children[1];
    }
    if (node.depth >= 32) return false;
    split(f, node, instant);
    f.lastTap = p;
    f.selected = node;
    f.lens = null;
    if (node.depth >= 2 || inLens) {
      const scale = max(1, 61 / node.width);
      // The point in the tissue can differ from its position on the glass.
      const center = lerp([0, 0], p, min(1, 85 / distance(p, [0, 0])));
      f.lens = { p, point, center, scale };
    }
    return true;
  }
  function colour(t) {
    const green = [161, 211, 111],
      gold = [255, 194, 65],
      red = [255, 97, 73];
    const a = t < 0.46 ? green : gold,
      b = t < 0.46 ? gold : red;
    const s = min(1, t < 0.46 ? t / 0.46 : (t - 0.46) / 0.44);
    return 'rgb(' + a.map((c, i) => Math.round(mix(c, b[i], s))).join(',') + ')';
  }
  let ctx;
  function line(d, w = 2.5, c = ink, alpha = 1) {
    GardenArt.stroke(ctx, path(d), w, c, alpha);
  }
  function fill(d, c) {
    ctx.fillStyle = c;
    ctx.fill(path(d));
  }
  function oval(x, y, a, b, c, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, angle, 0, 2 * PI);
    ctx.fillStyle = c;
    ctx.fill();
  }
  function vein(a, b, bow, w, c, alpha = 1) {
    const p = new Path2D();
    p.moveTo(...a);
    p.quadraticCurveTo((a[0] + b[0]) / 2 + bow, (a[1] + b[1]) / 2 - bow, ...b);
    line(p, w, c, alpha);
  }
  function pockets(c) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(0, side * 2);
      const lobe = 'M6 -35Q9 -47 23 -40C45 -31 57 -7 47 21Q40 43 21 46C-3 49 13 18 15 8Q18 -4 6 -35Z';
      fill(lobe, paper);
      line(lobe, 2.7, c);
      line('M21 -34Q32 -31 38 -20M43 19Q39 30 32 34', 1.8, c, 0.72);
      for (const [x, y, a] of [
        [20, -20, -0.81],
        [32, -4, -0.21],
        [30, 14, 0.46],
        [19, 30, 1.05],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        const seed = 'M-8 0Q-2 -6 4 -5C12 -5 10 6 4 5Q-2 5 -8 0Z';
        fill(seed, '#ffe6a0');
        line('M-3 0Q2 -3 5 -1', 1.1, '#946326');
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function drawCell(node, f, c, scale, from = node.mid) {
    const {
      points: [a, b, d, e],
      mid,
      children,
      t,
      width,
      height,
    } = node;
    const u = half(a, b),
      v = half(e, d);
    const size = min(1, (height * scale) / 25) / scale;
    if (children) {
      const wall = max(0, (t - 0.26) / 0.74);
      if (wall) {
        const bright = t < 1 || node === f.selected;
        vein(lerp(mid, u, wall), lerp(mid, v, wall), wall * size, 2.3 * size, bright ? ink : c);
      }
      for (const child of children) drawCell(child, f, c, scale, lerp(mid, child.mid, min(1, t * 2)));
      return;
    }
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (f.size) {
      const blue = 'rgba(130,216,229,' + (0.08 + 0.35 * f.size) + ')';
      oval(...from, width * 0.36 * f.size, height * 0.31 * f.size, blue, angle);
    }
    const [x, y] = lerp(from, u, f.size * 0.26);
    const dot = (node.depth && scale === 1 ? 3.6 : 4.9) * size;
    oval(x, y, dot, dot * 0.94, ink, angle);
  }
  function tissue(f, c, scale = 1) {
    const opacity = max(0, 1 - f.ripe * 1.55);
    if (!opacity) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    strip.forEach(([a, b], i) => {
      const [next, d] = strip[(i + 1) % strip.length];
      vein(a, next, sin(i * 5) * 3, 2.4 / scale, c);
      vein(b, d, cos(i * 6) * 3, 2.4 / scale, c);
      vein(a, b, sin(i * 3.8) * 4, 2.4 / scale, c);
      drawCell(f.cells[i], f, c, scale);
    });
    if (scale === 1) pockets(c);
    ctx.restore();
  }
  function magnify(f, c) {
    const { center, p, point, scale } = f.lens;
    const glass = new Path2D();
    glass.arc(...center, lensRadius, 0, 2 * PI);
    fill(glass, paper);
    ctx.save();
    ctx.clip(glass);
    ctx.translate(...p);
    ctx.scale(scale, scale);
    ctx.translate(-point[0], -point[1]);
    tissue(f, c, scale);
    ctx.restore();
    line(glass, 7, paper);
    line(glass, 2.8, ink);
  }
  function tomato(x, y, r, f, zoom) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(r / 128, r / 128);
    const c = colour(f.ripe);
    fill(outline, paper);
    ctx.save();
    ctx.clip(outline);
    // The cutaway gradually fills with broad, slightly overlapping strokes.
    // Leave streaks of the dark board at the edges of the felt tip.
    ctx.save();
    ctx.globalAlpha = 0.06 + f.ripe * 0.54;
    fill(outline, c);
    ctx.restore();
    for (let i = 0; i < 23; i++) {
      const x = i * 15 - 165 + 2 * sin(i * 3.6);
      const amount = min(1, max(0, (f.ripe - 0.025 * i) * 2.3));
      vein(
        [x - 83, 130],
        [x + 83 + sin(i) * 8, -122],
        sin(2 * i) * 6,
        12.8 + sin(4 * i) * 1.3,
        c,
        (0.075 + amount * 0.75) * (0.82 + 0.18 * sin(5 * i)),
      );
      if (i % 3 === 0) vein([x - 50, 79], [x + 32, -42], 2, 1.5, paper, 0.13 * amount);
    }
    tissue(f, c);
    line(outline, 16, c, 0.84);
    line('M-94 -55Q-84 -79 -55 -84M-106 -40L-104 -44M34 102Q76 92 92 61', 3.1, ink, 0.8);
    if (f.ripe) {
      line('M-81 -21Q-72 -49 -48 -54M-87 6l2 -8', 10, ink, f.ripe);
      line('M38 77Q76 59 85 23', 7, ink, 0.82 * f.ripe);
    }
    ctx.restore();
    line(outline, 4.5 + (1 - zoom) * 9, ink);
    // Folded sepals and the cut end of the stem stay above the skin.
    const cap =
      'M-6 -106Q-27 -132 -73 -117Q-48 -115 -28 -99Q-63 -94 -79 -68Q-47 -82 -14 -81Q-5 -65 -10 -46Q9 -54 16 -84Q43 -84 67 -64Q58 -91 31 -100Q51 -111 79 -112Q47 -127 9 -108Z';
    fill(cap, paper);
    line(cap, 4);
    line(
      'M-49 -114Q-25 -111 -16 -101M-51 -85L-17 -92M2 -66Q6 -77 3 -90M48 -83L24 -93M50 -113L22 -108',
      3.6,
      '#a6d880',
    );
    const stem = 'M-5 -97Q-8 -124 -27 -142L-15 -149Q8 -127 7 -99';
    fill(stem, paper);
    line(stem, 4.6);
    line('M-18 -141L-13 -144M0 -107Q-2 -122 -10 -130', 2.6, '#a6d880');
    if (f.lens) magnify(f, c);
    ctx.restore();
  }
  function drop(x, y, k) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    const body = 'M1 -23C-4 -11 -16 -1 -15 9C-14 26 14 26 15 8Q15 -2 1 -23Z';
    fill(body, paper);
    line(body, 2.7, water);
    line('M-9 5L1 -10M-9 12L4 -6M-5 15L7 -1M0 16L9 5', 3.6, water, 0.83);
    line('M8 10Q7 13 5 14', 2.2);
    ctx.restore();
  }
  function guide(box, f, phase, tr, label) {
    const { x, y, r, ux, uy, unit: k, compact, width } = box;
    if (phase === 'ripening') {
      const start = ux - width / 2 + 12,
        step = (width - 24) / 15;
      for (let i = 0; i < 15; i++) {
        const s = start + i * step;
        vein([s, uy], [s + step, uy], sin(i) * 1.6, 4.1, colour(i / 14));
        if (i % 5 === 0) vein([s, uy - 6], [s - 1, uy + 6], 1, 2, ink);
      }
      vein([start + 15 * step, uy - 6], [start + 15 * step - 1, uy + 6], 1, 2, ink);
      return;
    }
    const dividing = phase === 'division';
    if (!dividing && phase !== 'expansion') return;
    if (dividing ? f.cells.every((n) => n.children) && !f.selected : f.size === 1) {
      label(
        tr(dividing ? 'more cells' : 'bigger cells'),
        ux,
        uy,
        24 * k,
        -0.06,
        1,
        dividing ? '#a6d880' : water,
      );
      return;
    }
    const dx = ux - 56 * k;
    if (dividing || !f.drag) {
      label(
        tr(dividing ? (f.missed ? 'tap a white dot' : 'tap a cell') : 'drag me'),
        ux + (dividing ? 0 : 20) * k,
        uy,
        24 * k,
        -0.06,
      );
      ctx.save();
      const offset = f.missed ? 91 : 63;
      ctx.translate(dividing ? ux - offset * k : dx, uy);
      ctx.scale(k, k);
      if (compact) {
        if (!dividing) ctx.translate(-21, -5);
        line('M0 0q-14 -6 -22 0l9 -9m-9 9 10 4', 2.5, dividing ? ink : water);
      } else {
        const endX = (dividing ? offset : 56) - (radius(box, f) * 0.61) / k;
        const endY = (y + radius(box, f) * 0.84 - uy) / k;
        const arrow = new Path2D();
        arrow.moveTo(dividing ? 0 : -22, 0);
        arrow.quadraticCurveTo(-57, 1, endX, endY);
        arrow.lineTo(endX - 12, endY + 5);
        arrow.moveTo(endX, endY);
        arrow.lineTo(endX + 3, endY + 12);
        line(arrow, 2.5, dividing ? ink : water);
      }
      ctx.restore();
    }
    if (dividing) return;
    if (f.drag) drop(f.drag.x, f.drag.y, k);
    else drop(dx, uy, k);
    if (f.splash > 0 && f.splash < 1) {
      const t = f.splash;
      const fromX = f.impact ? x + f.impact.x * r : dx;
      const fromY = f.impact ? y + f.impact.y * r : uy;
      for (let i = -1; i <= 1; i++) {
        drop(mix(fromX, x + i * 0.55 * r, t), mix(fromY, y, t) - sin(t * PI) * r * 0.25, (1 - t) * 0.55 * k);
      }
    }
  }
  function draw(context, box, state, source, tr, label) {
    ctx = context;
    const { fruit: f, zoom: t, phase } = state;
    const { x, y } = box;
    const r = radius(box, f);
    if (t === 1) {
      tomato(x, y, r, f, t);
      guide(box, f, phase, tr, label);
    } else {
      tomato(mix(source.x, x, t), mix(source.y, y, t), mix(source.r, r, t), f, t);
    }
  }
  return { measure, create, divideAt, split, advance, radius, draw, colour };
})();
