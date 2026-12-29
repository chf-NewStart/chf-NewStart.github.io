// The soil turns as one piece. All points on the root are in soil coordinates.
// Only the growing region near the tip follows the new direction of gravity.
window.RootDrawing = (() => {
  'use strict';
  const { sin, cos, PI, abs, min, max } = Math;
  const paper = '#101211',
    ink = '#f3f6eb',
    red = '#ff6856';
  const clamp = (t) => min(1, max(0, t));
  const ease = (t) => t * t * (3 - 2 * t);
  const between = (t, start, end) => ease(clamp((t - start) / (end - start)));
  const paths = new Map();
  let ctx;
  function path(d) {
    if (typeof d !== 'string') return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function pen(d, w = 2.3, color = ink, alpha = 1) {
    GardenArt.stroke(ctx, path(d), w, color, alpha);
  }
  function fill(d, color = paper) {
    ctx.fillStyle = color;
    ctx.fill(path(d));
  }
  function move(x, y, angle = 0, k = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(k, k);
  }
  function back() {
    ctx.restore();
  }
  function stroke(x, y, u, v, w, c, a) {
    const p = new Path2D();
    p.moveTo(x, y);
    p.lineTo(u, v);
    pen(p, w, c, a);
  }
  function label(text, x, y, size, angle = 0, part = 1, color = ink) {
    if (part <= 0) return;
    move(x, y, angle);
    const zh = document.documentElement.lang.startsWith('zh');
    ctx.font = zh ? '600 ' + size * 0.87 + 'px "Kaiti SC", KaiTi, serif' : size + 'px Hand, cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (part < 1) {
      const w = ctx.measureText(text).width + 6;
      ctx.beginPath();
      ctx.rect(-w / 2, -size, part * w, 2 * size);
      ctx.clip();
    }
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = 0.36;
    ctx.fillText(text, 0, 0);
    ctx.strokeText(text, 0, 0);
    back();
  }
  const edge =
    'M0 -125C72 -127 124 -71 125 0C126 69 71 125 3 126C-70 127 -125 71 -125 0C-126 -66 -74 -126 0 -125Z';
  function soil(lift) {
    // A cutaway through the soil. Small fixed scuffs and stones turn with it.
    ctx.save();
    ctx.clip(path(edge));
    const ground = 'M-118 -49Q-79 -47 -46 -51Q-32 -54 -11 -51M-3 -51Q26 -49 50 -52T121 -51';
    pen(ground, 2.5);
    pen(
      'M-98 -49l-7 -12M-96 -50q-1 -17 9 -22M-91 -48q4 -10 12 -12M84 -52q3 -12 9 -16M88 -53q6 -5 12 -5M85 -53q0 -10 -6 -12',
      1.95,
    );
    pen(
      'M-105 -43l27 -1m10 -2l6 0M-41 -45l13 -1M22 -46l13 -1m6 0l4 0M83 -45l12 -1M98 -44l6 -1',
      1.4,
      ink,
      0.76,
    );
    let n = 126;
    const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 134; i++) {
      const x = rand() * 230 - 115,
        y = rand() * 155 - 39;
      if (x * x + y * y > 113 * 113 || (abs(x) < 32 && y < 38)) continue;
      stroke(x, y, x + 1 + rand() * 4, y - rand() * 2, 0.8 + rand() * 0.8, ink, 0.21 + rand() * 0.27);
    }
    for (const [x, y, s, a] of [
      [-86, -23, 1, -0.3],
      [93, -8, 0.72, 0.23],
      [-56, 91, 0.68, 0.3],
      [-99, 39, 0.55, -0.31],
      [39, 101, 0.8, 0.16],
      [95, 46, 0.77, -0.11],
    ]) {
      move(x, y, a, s);
      const rock = 'M-10 0Q-3 -11 4 -6L12 2Q11 6 -6 6Q-14 5 -10 0Z';
      fill(rock);
      pen(rock, 1.75, ink, 0.83);
      pen('M-7 2l5 -6m-1 7 4 -5M3 3l2 -3', 1.15, ink, 0.62);
      back();
    }
    back();
    // Wipe the rim from its top down. The soil, roots and seed stay in ink.
    const open = between(lift, 0.44, 0.72);
    if (open === 1) return;
    ctx.save();
    if (open > 0) {
      ctx.beginPath();
      ctx.rect(-140, -133 + open * 267, 280, 270);
      ctx.clip();
    }
    pen(edge, 2.6);
    pen('M-118 -14C-113 -80 -55 -120 0 -119M121 8Q116 71 64 101M-76 92Q-108 66 -115 33', 1.3, ink, 0.67);
    back();
    if (lift < 0.53) pen('M-6 -125l13 -1M-3 -129l8 0', 3.6, red);
  }

  function sprout(t = 1) {
    Germination.draw(t, { ctx, pen, fill, move, back, stroke, red, ink });
  }
  // Each row has a resting pose, an anticipation and a cheer. The opening
  // still works if the little spectators haven't finished loading.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spectators = new Image();
  spectators.src = 'spectators.webp';
  // Left to right, along the uneven soil line. Leave the middle open
  // for the shoot and let the cheer travel across the group.
  const crowd = [
    { row: 0, x: -65, y: -49, hop: 5 },
    { row: 2, x: -36, y: -52, hop: 7 },
    { row: 1, x: 36, y: -51, hop: 8 },
    { row: 3, x: 65, y: -52, hop: 5 },
  ];
  function watchSeed(t) {
    if (!spectators.complete || !spectators.naturalWidth || t >= 0.88) return;
    for (const [i, { row, x, y, hop }] of crowd.entries()) {
      const beat = t - 0.41 - i * 0.055;
      const jump = reduced.matches ? 0 : clamp(beat / 0.19);
      const height = 4 * jump * (1 - jump) * hop;
      const pose = beat < -0.06 ? 0 : beat < 0 ? 1 : 2;
      move(x, y - height);
      ctx.globalAlpha = 1 - between(t, 0.76, 0.88);
      ctx.scale(x > 0 ? -1 : 1, 1);
      ctx.drawImage(spectators, pose * 160, row * 128, 160, 128, -20, -30, 40, 32);
      back();
    }
  }
  // Angles increase clockwise from down. Integrate successive short
  // segments so the old path remains fixed when the tip adds length.
  function growingRoot(turn, f, follow) {
    let x = 6,
      y = 15;
    const tip = { x, y };
    const segments = 90,
      range = 82,
      count = clamp(f) * segments;
    const bend = 0.56 + (0.23 * abs(turn)) / PI;
    for (let i = 0; i < count; i++) {
      const u = i / segments;
      const a = turn * ease(clamp(u / bend)) + 0.04 * sin(u * PI * 3) * (1 - u);
      const step = (range / segments) * min(1, count - i);
      const dx = -sin(a),
        dy = cos(a);
      const x1 = x + step * dx,
        y1 = y + step * dy;
      const width = 5.7 - 1.45 * u;
      stroke(x, y, x1, y1, width, red);
      if (i % 9 === 4 && i < count - 11) {
        const sign = i % 2 ? 1 : -1;
        stroke(x, y, x + sign * dy * 8 - dx * 3, y - sign * dx * 8 - dy * 3, 1.27, red, 0.91);
      }
      x = x1;
      y = y1;
    }
    // After the soil comes upright only the new tip turns down again.
    // Keep the exact curve the player grew, even on a half-turn.
    const length = min(26, 101 - y);
    for (let i = 0; i < length * follow; i++) {
      const a = turn * (1 - between(i / length, 0, 0.84));
      const step = min(1, length * follow - i);
      const nx = x - sin(a) * step,
        ny = y + cos(a) * step;
      stroke(x, y, nx, ny, 4.2 - i / length, red);
      x = nx;
      y = ny;
    }
    tip.x = x;
    tip.y = y;
    if (f > 0) {
      stroke(x - 0.6, y - 1, x + 0.3, y, 5.8, ink);
      stroke(x - 0.5, y - 1, x + 0.25, y, 3.3, red);
    }
    return tip;
  }
  // A stem grows out of the node between the two seed leaves. Only the
  // new part turns. Its direction depends on where the sun was placed.
  function shoot(f, sun, open) {
    const bend = Math.atan2(sun, 0.8);
    let x = -2,
      y = -79,
      a = 0;
    // Leave room for the sun's rays even when it is directly overhead.
    const length = 25 * open + 77 * f;
    const stem = new Path2D();
    stem.moveTo(x, y);
    for (let i = 0; i < length; i++) {
      a = bend * ease(clamp((i - 23) / 69)) - 0.055 * sin(i * 0.09);
      const step = min(1, length - i);
      x += step * sin(a);
      y -= step * cos(a);
      stem.lineTo(x, y);
    }
    pen(stem, 4.3);
    const leaf =
      'M0 0Q6 -14 13 -16L12 -12Q22 -24 32 -21L29 -17Q42 -20 52 -12Q47 -10 43 -4L40 -5Q35 4 26 3L27 0Q16 6 0 0Z';
    for (const side of [-1, 1]) {
      move(x, y, a * 0.42, open * (0.22 + 0.78 * ease(clamp((f - (side === 1 ? 0.12 : 0.28)) / 0.72))));
      ctx.scale(side, 1);
      ctx.rotate(-0.88 * (1 - f) + side * 0.13);
      fill(leaf);
      pen(leaf, 2.55);
      pen('M1 0Q22 -11 43 -12M11 -5l6 -8M21 -8l8 -9M19 -8l10 7M29 -10l6 4', 1.65);
      back();
    }
    move(x, y, a, open * (0.53 + 0.47 * f));
    pen('M0 1Q-10 -7 -6 -15Q1 -12 0 1Q2 -17 11 -21Q12 -9 0 1', 2.25);
    back();
  }
  const sunScale = (k, reach) => max(0.62, k) * (1 - 0.2 * reach);
  function sunlight(x, y, size, rise, guide, tr) {
    // The little registration mark lifts clear of the rim and fills out.
    move(x, y, 0, size);
    if (rise < 0.18) pen('M-6 0l13 -1M-3 -4l8 0', 3.6, red, 1 - rise / 0.18);
    if (rise <= 0) return back();
    move(0, 0, 0, 1);
    ctx.scale(Math.sqrt(rise), rise);
    const disc = 'M-4 -19C9 -23 21 -11 19 2Q17 19 0 20C-23 19 -27 -14 -4 -19Z';
    fill(disc);
    ctx.save();
    ctx.clip(path(disc));
    for (let i = -33; i < 34; i += 5.5) stroke(i - 14, 21, i + 14, -21, 5, red, 0.88);
    back();
    pen(disc, 2.9, red);
    pen('M-12 -3Q-9 -12 1 -13M-12 3l1 3', 2.2);
    back();
    const rays = between(rise, 0.54, 1);
    if (rays > 0) {
      move(0, 0, 0, 0.68 + 0.32 * rays);
      pen(
        'M-2 -27l-1 -11M11 -25l4 -6M22 -17l7 -6M26 -4l10 -1M26 8l7 3M17 21l5 8M3 27l1 10M-10 25l-4 6M-20 17l-8 6M-26 3l-9 1M-24 -11l-6 -4M-15 -22l-5 -7',
        2.9,
        red,
        rays,
      );
      back();
    }
    if (guide) {
      ctx.globalAlpha *= guide;
      for (const dir of [-1, 1]) {
        move(0, 0);
        ctx.scale(dir, 1);
        pen('M49 1Q67 -2 93 1M80 -9L94 1L83 10', 2.8);
        back();
      }
      label(tr('drag sun'), 0, 56, max(17 / size, 22), -0.065, guide);
    }
    back();
  }
  // A cue travels to a leaf, or a new lateral root grows into a patch
  // of soil. Draw in screen coordinates so the cues reach their hit areas.
  function response(id, t, pos, k, size) {
    const [x, y] = pos;
    const p = new Path2D();
    if (id === 'hear' || id === 'smell') {
      const dir = id === 'hear' ? 1 : -1;
      const x0 = x + dir * 33 * size,
        y0 = y - 3 * size;
      const x1 = (dir === 1 ? -34 : 29) * k,
        y1 = (dir === 1 ? -91 : -103) * k;
      p.moveTo(x0, y0);
      for (let i = 0; i <= 90 * t; i++) {
        const u = i / 90;
        const wave = id === 'hear' ? 4 * sin(u * PI * 12 - 20 * t) : 12 * sin(PI * (u * 2 + t));
        p.lineTo(x0 + u * (x1 - x0), y0 + u * (y1 - y0) + size * wave * sin(u * PI));
      }
      if (id === 'smell') ctx.setLineDash([2 * size, 6 * size]);
      pen(p, 2.4 * size, red);
      ctx.setLineDash([]);
      if (t > 0.65) {
        move(x1, y1, 0.1 * dir, size * clamp((t - 0.65) * 4));
        pen('M-11 -6l-4 -4M0 -10l-1 -7M10 -6l4 -6', 2.15, red);
        back();
      }
    } else {
      p.moveTo(2 * k, -7 * k);
      if (id === 'feel') {
        const edge = x - 25 * size;
        p.bezierCurveTo(32 * k, -6 * k, edge - 12 * size, y - 19 * size, edge, y);
        p.bezierCurveTo(
          edge + 2 * size,
          y + 22 * size,
          edge + 8 * size,
          y + 21 * size,
          edge + 29 * size,
          y + 22 * size,
        );
      } else {
        p.bezierCurveTo(-18 * k, -6 * k, x * 0.53, y - 15 * size, x + 17 * size, y + 11 * size);
        p.quadraticCurveTo(x - 6 * size, y + 23 * size, x - 23 * size, y + 17 * size);
      }
      ctx.setLineDash([t * (abs(x) + 44 * size), 1000]);
      pen(p, 3.25 * size, red);
      ctx.setLineDash([]);
    }
  }
  function field(L, state, tr, k) {
    const { span, size, sky, nodes } = L;
    const { sun, sense, reach, lift, fade } = state;
    if (lift < 0.53) return;
    const horizon = between(lift, 0.53, 0.73);
    for (const sign of [-1, 1]) {
      const start = 112 * k,
        end = start + (span + 27 * size - start) * horizon;
      move(0, -51 * k);
      ctx.scale(sign, 1);
      stroke(start, 1, end - 17 * size * horizon, -1, 2.2 * size);
      stroke(end - 12 * size * horizon, -1, end, -2, 1.7 * size);
      stroke(end - 37 * size * horizon, 6, end - 17 * size * horizon, 5, 1.3 * size, ink, 0.8 * horizon);
      back();
    }
    const rise = between(lift, 0.53, 0.85);
    // Keep the chosen direction as the sun rises clear of the new leaves.
    const sx = span * sun;
    const sy = -125 * k * (1 - rise) + (sky + 27 * k * sun * sun * (1 - reach)) * rise;
    const guide = between(lift, 0.84, 0.99) * (1 - fade) * (1 - between(abs(sun), 0, 0.18));
    sunlight(sx, sy, sunScale(k, reach), rise, guide, tr);
    // Once the other senses fade, keep inviting a change of direction.
    // Draw only arrows with enough space on their side of the disc.
    if (fade && !state.erase) {
      const unit = sunScale(k, reach);
      for (const dir of [-1, 1]) {
        if (L.x - dir * sx < unit * 101) continue;
        move(sx, sy, 0, unit);
        ctx.scale(dir, 1);
        pen('M49 1Q67 -2 93 1M80 -9L94 1L83 10', 2.8, ink, fade * 0.9);
        back();
      }
    }
    // Short strokes carry the light from the moving sun to the bud,
    // before the first new section of stem starts to lengthen.
    if (sun && state.phase === 'reaching' && reach < 0.45) {
      const beam = between(fade, 0.12, 1) * (1 - between(reach, 0.05, 0.45));
      const distance = Math.hypot(sx, sy + 120 * k);
      move(sx, sy, Math.atan2(-120 * k - sy, -sx));
      for (const side of [-1, 0, 1]) {
        const start = 46 * k + abs(side) * 9 * k;
        const end = start + (distance - start - (abs(side) * 15 + 10) * k) * beam;
        stroke(start, side * 10 * k, end, side * 4 * k, 1.8 * size, red, 0.72 * beam);
      }
      back();
    }
    if (fade < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - fade;
      if (sense) response(sense, state.response, nodes[sense], k, size);
      for (const [id, [dx, dy]] of Object.entries(nodes)) {
        // First the things that touch the root, then the world above it.
        const start = dy > 0 ? 0.61 : 0.73;
        const appear = between(lift, start, start + 0.15);
        if (!appear) continue;
        const selected = sense === id;
        move(dx, dy + (1 - appear) * 7 * size, 0, size);
        ctx.globalAlpha *= appear;
        if (sense && !selected) ctx.globalAlpha *= 0.63;
        SensesArt.draw(id, selected ? state.response : 0, { pen, fill, move, back, ink, red });
        const write = between(lift, start + 0.08, start + 0.27);
        label(tr(id + '?'), 0, dy > 0 ? 42 : 36, max(17.5 / size, 21), -0.08, write, selected ? red : ink);
        back();
      }
      back();
    } else if (reach > 0.66 && abs(sun) >= 0.1) {
      const dir = sun > 0 ? -1 : 1;
      const t = clamp((reach - 0.66) * 3) * (1 - state.erase);
      const font = max(16.5, 18.5 * size);
      const dx = dir * min(L.x - 3.65 * font, 135 * size);
      label(tr('shaded side'), dx, -172 * k, font, -0.075, t, red);
      const start = dx - dir * 12 * size;
      const p = new Path2D();
      p.moveTo(start, -155 * k);
      p.quadraticCurveTo(dx * 0.6, -126 * k, -dir * 2 * k, -136 * k);
      pen(p, 1.9 * size, ink, t);
      move(-dir * 2 * k, -136 * k, 0, size);
      ctx.scale(dir, 1);
      pen('M10 -6L0 0L9 7', 2.15, ink, t);
      back();
    }
  }
  // Pull back from the cross-section to a whole plant. The last drawing
  // uses the game's actual branch joints and fruit positions, so the
  // tomatoes the player can pick are the ones that have just ripened.
  function season(L, state, tr) {
    const { garden: G, crop, W, span, sky, x, y, r } = L;
    const { age, sun, bend, zoom } = state;
    if (zoom === 1) return FruitDrawing.draw(ctx, L.fruit, state, null, tr, label);
    const mix = (a, b, t) => a + (b - a) * t;
    const k = r / 125;
    const focus = between(age, 0, 0.23);
    const growth = clamp((age - 0.105) / 0.72);
    const pan = between(age, 0.82, 0.996);
    const reveal = between(age, 0.855, 0.99);
    const scale = mix(min(1.55, (k * 271) / G.height, (x * 1.24) / G.S), 1, pan);
    const cx = mix(x - 9 * k * (1 - focus), G.X, pan);
    const cy = mix(y - 51 * k + 55 * k * focus, G.Y, pan);
    // Keep the stem anchored to the soil as the view pulls back.
    if (reveal < 1) {
      const small = k * (1 - 0.56 * focus);
      const width = mix(span + 27 * L.size, W * 0.46, pan);
      move(cx, cy);
      ctx.globalAlpha = 1 - reveal;
      for (const s of [-1, 1]) {
        const end = s * width;
        stroke(s * 103 * small, 0, end - s * 12, -1, 2.2 * L.size);
        stroke(end - s * 9, -1, end, -2, 1.7 * L.size);
      }
      move(9 * small, 51 * small, 0, small);
      soil(1);
      growingRoot(bend, 1, 1);
      // Retain the seed coat and taproot below the surface while the
      // larger vine takes over from the cotyledons above the surface.
      sprout();
      if (age < 0.245) {
        ctx.globalAlpha *= 1 - between(age, 0.15, 0.245);
        shoot(1, sun, 1);
      }
      back();
      back();
    }
    move(cx, cy, 0, scale);
    ctx.translate(-G.X, -G.Y);
    if (growth > 0) {
      ctx.globalAlpha = between(age, 0.105, 0.18);
      GardenArt.mature(ctx, G, crop, growth, reveal, zoom > 0);
    }
    back();
    // Pull the sun back with the plant, reserving space for the rays
    // outside the mature canopy. Fade before the fruit fills the view.
    const light = 1 - between(zoom, 0, 0.44);
    if (state.phase === 'vine' && light) {
      const canopy = G.S * scale * 0.52;
      const radius = 40 * sunScale(k, 1); // Includes the tips of the rays.
      const fit = min(radius, (x - canopy) / 2 - 7);
      const side = min(x - fit - 7, max(span * abs(sun), canopy + fit + 7));
      const sx = x + mix(span * sun, sun < 0 ? -side : side, focus);
      ctx.save();
      ctx.globalAlpha = light;
      sunlight(sx, y + sky, mix(radius, fit, focus) / 40, 1, 0);
      back();
    }
    // On the way out the garden has its own sun. Bring it up in place
    // instead of carrying a right-hand sun through the moving branches.
    const daylight = between(age, 0.94, 0.995);
    if (reveal) GardenArt.arrival(ctx, G, daylight, between(age, 0.89, 0.999));
    if (zoom > 0) {
      // Follow the tomato at the first flower's joint in both directions.
      const f = GardenArt.fruitPosition(crop[0], growth);
      ctx.save();
      ctx.globalAlpha = zoom;
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, L.H);
      ctx.restore();
      const source = { x: cx + (f.x - G.X) * scale, y: cy + (f.y - G.Y) * scale, r: f.r * scale };
      FruitDrawing.draw(ctx, L.fruit, state, source, tr, label);
    }
  }
  function markGuess(point, r, unit, px, py, reveal) {
    const x = point.x * r,
      y = point.y * r;
    // Join the player's cross to the endpoint only after the tip stops.
    // Leave a gap at both ends so an accurate guess stays legible.
    const distance = Math.hypot(px - x, py - y);
    if (reveal > 0 && distance > 26 * unit) {
      move(x, y, Math.atan2(py - y, px - x), unit);
      ctx.setLineDash([2, 5]);
      stroke(12, 0, 12 + (distance / unit - 21) * reveal, 0, 1.6, ink, 0.8);
      back();
    }
    move(x, y, -0.1, unit);
    const cross = 'M-7 -8Q-2 -3 7 7M7 -7Q0 -2 -7 8';
    pen(cross, 5.4, paper);
    pen(cross, 2.75, ink);
    back();
  }
  function frame(canvas, L, state, tr) {
    const { d, W, H, x, y, r, wide } = L;
    ctx = canvas.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (L.garden) return season(L, state, tr);
    const { rotation, gravity, bend, growth, reveal, phase } = state;
    const ready = phase === 'ready' && !state.sensing,
      end = phase === 'explained';
    const k = r / 125,
      unit = max(0.75, min(1.6, k));
    move(x, y);
    move(0, 0, rotation, k);
    soil(state.lift);
    sprout(state.germination);
    if (phase === 'seed') watchSeed(state.germination);
    const tip = growingRoot(bend, growth, between(state.lift, 0.53, 0.95));
    const open = between(state.lift, 0.55, 0.94);
    if (open) shoot(state.reach, state.sun, open);
    back();
    if (L.nodes) {
      field(L, state, tr, k);
      back();
      return;
    }
    if (phase === 'seed') {
      back();
      return;
    }
    const px = k * (tip.x * cos(rotation) - tip.y * sin(rotation));
    const py = k * (tip.y * cos(rotation) + tip.x * sin(rotation));
    ctx.globalAlpha = 1 - state.erase;
    if (ready) {
      const font = max(16, 19 * unit);
      if (state.cursor) {
        markGuess(state.cursor, r, unit, px, py, 0);
      } else if (state.turns || rotation) {
        move(px, py, 0, unit);
        pen('M-8 -5Q-14 5 -4 10Q7 15 10 3Q12 -2 8 -6', 1.8, red);
        back();
      } else if (wide) {
        const a = min((W / 2 - r) * 0.47, 117 * unit);
        label(tr('root tip'), -r - a, -r * 0.02, font * 1.13, -0.087);
        const q = new Path2D();
        q.moveTo(-r - a * 0.75, 19 * unit);
        q.bezierCurveTo(-r - a * 0.31, 67 * unit, -r * 0.3, 55 * unit, px - 10 * unit, py + 5 * unit);
        pen(q, 2 * unit);
        move(px - 10 * unit, py + 5 * unit, -0.55, unit);
        pen('M-12 -5Q-7 -1 0 0L-11 7', 2.3);
        back();
      } else {
        label(tr('root tip'), r * 0.3, r * 0.51, font, -0.12);
        move(px + 5 * k, py + 9 * k, 0, k);
        pen('M-5 8L-1 0Q3 4 9 5M0 1Q6 21 24 20', 2.2);
        back();
      }
    } else {
      // A hanging arrow indicates the current direction of gravity.
      const side = end && wide && px > 0 ? -1 : 1;
      const offset = side * (wide ? r + unit * 59 : min(W / 2 - 24 * unit, r + unit * 18));
      move(offset, 0, gravity, unit);
      pen('M1 -24Q-2 -1 0 23M-10 10L0 24L10 10', 3, red);
      back();
      if (end) {
        const font = max(16, 19 * unit);
        if (wide) label(tr('gravity'), offset, 48 * unit, font, 0.04, clamp(reveal * 2));
        // Put the callout outside the soil so that a turn in either
        // direction leaves the seed and the entire new path visible.
        const sign = px > 0 ? 1 : -1;
        if (wide) {
          const length = r + unit * 58 - abs(px);
          move(px, py);
          ctx.scale(sign, 1);
          const p = new Path2D();
          p.moveTo(11 * unit, 0);
          p.quadraticCurveTo(length * 0.55, -21 * unit, length, -15 * unit);
          if (reveal < 1) ctx.setLineDash([length * reveal, length * 2]);
          pen(p, 1.7 * unit);
          ctx.setLineDash([]);
          if (reveal > 0.2) {
            move(11 * unit, 0, -0.25, unit);
            pen('M11 -6L0 0L9 7', 2.15);
            back();
          }
          back();
          label(
            tr('new growth'),
            sign * (r + unit * 109),
            py - 32 * unit,
            font,
            -0.09,
            clamp(reveal * 2 - 0.8),
            red,
          );
        } else {
          const offsetY = L.compact ? 0 : r + unit * 21;
          if (!L.compact) label(tr('new growth'), 0, offsetY, font, -0.045, clamp(reveal * 1.9 - 0.5), red);
          if (reveal > 0.12) {
            move(px, py, 0, k * clamp(reveal * 2));
            pen('M-10 3l-6 4M-2 9l-1 6M7 5l6 5', 2.3, red);
            back();
          }
        }
      }
    }
    if (state.guess) markGuess(state.guess, r, unit, px, py, end ? reveal : 0);
    back();
    return { x: px / r, y: py / r };
  }
  // A magnified, longitudinal section through a bending root. Each band
  // contains the same number of cells, with longer cells on the outside.
  function cells(canvas, t, tr, shoot) {
    ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 420, 155);
    ctx.lineCap = ctx.lineJoin = 'round';
    move(156, 133);
    const start = -PI / 2;
    const at = (s) => clamp((t - s) / 0.31);
    for (let j = 0; j <= 2; j++) {
      const r = 40 + j * 30,
        p = new Path2D();
      p.moveTo(-73, -r);
      p.lineTo(0, -r);
      p.arc(0, 0, r, start, 0);
      if (at(0) < 1) ctx.setLineDash([at(0) * 240, 330]);
      pen(p, 2.5);
      ctx.setLineDash([]);
    }
    for (let i = -1; i <= 4; i++) {
      const a = start + (max(i, 0) * PI) / 8;
      const x = i < 0 ? -47 : 0;
      if (t > 0.16 + i * 0.046) stroke(x + 40 * cos(a), 40 * sin(a), x + 100 * cos(a), 100 * sin(a), 2);
    }
    if (t > 0.4) {
      for (let i = 0; i < 4; i++) {
        const a = start + ((i + 0.5) * PI) / 8;
        const r = shoot ? 85 : 55;
        stroke(cos(a) * r, sin(a) * r, cos(a) * r + 1, sin(a) * r + 1, 6, red);
      }
      pen(shoot ? 'M-49 -76l6 -1m-24 -11l6 0m49 4l4 -2' : 'M-49 -46l6 -1m-24 -11l6 0m49 4l4 -2', 3.65, red);
      pen('M60 -85Q76 -113 111 -112M43 -17Q28 -5 -19 -5', 2);
    }
    back();
    label(tr('longer'), 326, 22, 26, -0.05, at(0.47));
    label(tr('shorter'), 89, 129, 26, -0.05, at(0.62));
  }
  return { frame, cells };
})();
