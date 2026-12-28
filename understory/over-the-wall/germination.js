// All coordinates are relative to the soil sample. The last pose is also
// the live seedling used during the gravity and light experiments.
window.Germination = (() => {
  'use strict';
  const coat = new Path2D('M-24 0Q-3 -20 14 -13C33 -4 22 16 4 15Q-11 15 -24 0Z');
  const hairs = [
    [-5, -14, -7, 0],
    [3, -14, 9, -3],
    [-5, -10, -11, 3],
    [5, -10, 13, -5],
    [-3, -7, -6, 4],
    [6, -7, 9, -2],
    [8, -4, 6, -1],
    [0, -1, -7, 6],
    [1, 4, -4, 7],
    [10, 3, 5, -2],
  ];
  function progress(t, start, end) {
    const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return u * u * (3 - 2 * u);
  }
  // The shower starts in the short lead-in before the root appears at t = 0.
  // Tie each stroke to the germination clock so pauses and stills hold steady.
  function shower(t, stroke) {
    const water = '#8cd5fb';
    const rain = 1 - progress(t, 0.05, 0.23);
    const wet = progress(t, -0.16, 0.02) * (1 - progress(t, 0.13, 0.34));
    for (let i = 0; i < 14 && rain; i++) {
      const x = -71 + i * 10.5 + 2 * Math.sin(5 * i);
      const height = Math.sqrt(112 ** 2 - (x + 8) ** 2) - 53;
      const u = ((t + 0.2) * (5 + (i % 3) * 0.46) + i * 0.617) % 1;
      if (u < 0.8) {
        const h = height * (1 - u / 0.8);
        const length = Math.min(height - h, 7 + (i % 4) * 1.4);
        const dx = 0.14 + 0.04 * (i % 3);
        stroke(x + dx * h, -53 - h, x + dx * (h + length), -53 - h - length, 1.9, water, rain * 0.83);
      } else {
        const f = (u - 0.8) / 0.2;
        for (const side of [-1, 1]) {
          const dx = side * (2 + 4 * f);
          stroke(x + dx, -53 - 3 * f, x + dx * 1.5, -55 - 4 * f, 1.5, water, rain * (1 - f));
        }
      }
    }
    // Water seeps through the topsoil to the swelling seed coat.
    for (const [x, depth, drift] of [
      [-23, 22, 11],
      [-5, 15, 3],
      [21, 12, -5],
    ]) {
      const reach = progress(t, -0.13, 0.06);
      stroke(x - 6, -48, x + 4, -48.5, 1.7, water, wet * 0.68);
      for (let i = 0; i < 3 && reach > i / 3; i++) {
        const a = i / 3,
          b = Math.min(reach, a + 0.2);
        stroke(
          x + drift * a * a,
          -46 + depth * a,
          x + drift * b * b,
          -46 + depth * b,
          1.8,
          water,
          wet * 0.62,
        );
      }
    }
  }
  function draw(t, { ctx, pen, fill, move, back, stroke, red, ink }) {
    if (t < 0.34) shower(t, stroke);
    // The radicle emerges first. Hairs appear behind its growing tip.
    const root = progress(t, 0, 0.51);
    if (root > 0) {
      move(0, -20);
      ctx.scale(0.52 + 0.48 * root, root);
      ctx.translate(0, 20);
      const body = 'M-4 -20C-10 -7 4 -4 1 9Q0 14 6 18Q12 17 10 12C12 -3 1 -8 4 -21Z';
      fill(body);
      pen(body, 2.2);
      pen('M-2 -15Q-3 -8 4 -4M8 7L6 12', 1.45);
      hairs.forEach(([x, y, dx, dy], i) => {
        const at = 0.32 + i * 0.026;
        const f = progress(t, at, at + 0.15);
        if (f) stroke(x, y, x + dx * f, y + dy * f, 1.45, ink);
      });
      back();
    }

    // The bent stem breaks the surface first, protecting the tucked leaves.
    // As the hook opens, both leaves follow its moving end.
    const rise = progress(t, 0.22, 0.7);
    if (rise > 0) {
      const open = progress(t, 0.5, 0.81);
      const x = -2 - 6 * rise,
        y = -26 - 41 * rise;
      const tipX = x + 7 * rise,
        tipY = y + (11 - 24 * open) * rise;
      const stem = new Path2D();
      stem.moveTo(-2, -26);
      stem.quadraticCurveTo(-2 - 12 * rise, -26 - 23 * rise, x, y);
      stem.quadraticCurveTo(x + (10 - 8 * open) * rise, y - 8 * rise, tipX, tipY);
      pen(stem, 4.2);
      const edge = new Path2D();
      edge.moveTo(x, y - rise);
      edge.quadraticCurveTo(-2 - 16 * rise, -26 - 31 * rise, -2 - 5 * rise, -26 - 8 * rise);
      pen(edge, 1.5);

      const folded = 0.22 * progress(t, 0.48, 0.69);
      if (folded > 0) {
        const turn = 2.97 * (1 - open);
        const left = progress(t, 0.71, 0.98),
          right = progress(t, 0.75, 1);
        move(tipX - 1, tipY + 1, turn + 1.45 * (1 - left), folded + 0.78 * left);
        ctx.translate(2, 79);
        const leaf = 'M-2 -79C-14 -95 -40 -94 -52 -76Q-27 -66 -2 -79Z';
        fill(leaf);
        pen(leaf, 2.45);
        pen('M-42 -79Q-24 -85 -4 -79M-31 -80l-4 4m13 -5 -4 5M-18 -81l-5 -5', 1.55);
        back();
        move(tipX, tipY + 1, turn - 1.08 * (1 - right), folded + 0.78 * right);
        ctx.translate(1, 79);
        const other = 'M-1 -79C3 -97 24 -106 45 -97Q31 -78 -1 -79Z';
        fill(other);
        pen(other, 2.4);
        pen('M0 -80Q19 -94 36 -95M12 -89l7 -8m0 6 9 0M7 -85l8 1', 1.55);
        back();
        pen('M-7 -80Q-7 -91 -13 -94', 2.5, ink, progress(t, 0.84, 1));
      }
    }

    move(0, -27, -0.47, 0.84 + 0.16 * progress(t, -0.08, 0.14));
    fill(coat);
    ctx.save();
    ctx.clip(coat);
    for (let i = -24; i < 32; i += 5.3) stroke(i - 12, 16, i + 11, -16, 4.85, red, 0.87);
    back();
    pen(coat, 2.6, red);
    pen('M-12 1Q-1 -9 9 -6Q18 -3 10 4Q4 8 -2 6M-9 4l1 1M15 7l-3 2', 2.5);
    back();
  }
  return { draw };
})();
