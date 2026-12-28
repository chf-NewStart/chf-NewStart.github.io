// Tiny field drawings. Local coordinates stay fixed while the board scales.
window.SensesArt = (() => {
  'use strict';
  const { sin, PI } = Math;

  function hear(t, { pen, fill, move, back, red }) {
    const leaf = 'M-29 14Q-15 5 3 7Q11 8 15 5Q19 10 23 5L31 6Q14 23 -19 13Z';
    fill(leaf);
    pen(leaf);
    pen('M-21 12Q3 14 19 10M-6 12l6 -4M5 13l6 2', 1.45);
    // The rear segments bunch up just before the head dips to bite.
    for (let i = 0; i < 4; i++) {
      const lift = sin(PI * t) * sin(6 * PI * t - i * 0.85);
      move(-21 + i * 7.7, [4, 0, -2, 1][i] - 1.6 * lift);
      const segment = 'M-5 2Q-7 -5 0 -6Q6 -6 6 1Q4 6 -2 5Q-5 5 -5 2Z';
      fill(segment);
      pen(segment, 2.15);
      pen('M-2 5l-1 3', 1.9);
      back();
    }
    move(11, -3 + 2 * sin(PI * t) * sin(6 * PI * t), 0.15 * sin(6 * PI * t));
    const head = 'M-8 0C-8 -11 9 -12 9 -1C9 10 -8 11 -8 0Z';
    fill(head);
    pen(head, 2.35);
    pen('M-4 -8Q-6 -14 -9 -13M2 -9Q2 -14 6 -14M4 4L8 3', 1.8);
    pen('M3 -2l.4 .3', 3.6, red);
    back();
    move(23, -4, -0.2, 1 + 0.14 * sin(6 * PI * t));
    pen('M0 -4Q3 -2 1 2M4 -7Q9 -3 6 3', 2, red);
    back();
  }

  function smell(t, { pen, fill, move, back, red }) {
    // Scalloped bite marks interrupt the edge facing the seedling.
    const leaf = 'M23 12Q32 -6 5 -18Q9 -12 2 -9Q7 -2 -4 0Q0 6 -6 8Q4 19 23 12Z';
    fill(leaf);
    pen(leaf, 2.5);
    pen('M29 18Q18 9 9 -9M19 7L20 -1M16 3L8 2M20 10L6 9', 1.9);
    const drift = sin(PI * t);
    move(-drift * 3, -drift * 3);
    pen('M-5 -6C-13 -2 -12 -15 -20 -12C-26 -9 -18 -5 -17 -9', 2.1, red);
    pen('M-10 3C-18 7 -19 -4 -27 1M-12 11Q-17 12 -21 8', 2.2, red);
    back();
  }

  function taste(t, { pen, fill, move, back, red, ink }) {
    pen('M-29 13l8 1M-17 17l17 -1M5 17q11 -2 20 -1M23 11l6 -1', 1.7, ink, 0.72);
    pen('M-28 -5l1 0M-21 -12l3 -1M21 -12l2 1M27 0l2 -1', 2, ink, 0.75);
    const drop = 'M0 -13C-4 -7 -10 0 -9 5C-7 16 9 13 9 4Q9 -2 0 -13Z';
    for (const [x, y, scale, delay] of [
      [-17, 3, 0.67, 0],
      [16, 1, 0.76, 0.2],
      [0, -4, 1.06, 0.4],
    ]) {
      const pulse = sin(PI * Math.min(1, Math.max(0, (t - delay) / 0.6)));
      move(x, y + pulse * 4, -0.13, scale);
      fill(drop);
      pen(drop, 2.3 / scale);
      pen('M-4 2Q-6 8 0 8', 2.4, red);
      back();
    }
  }

  function feel(t, { pen, fill, red, ink }) {
    const stone = 'M-24 3Q-23 -4 -9 -14L5 -16Q10 -16 18 -8L26 8Q28 15 10 15L-12 16Q-27 14 -24 3Z';
    fill(stone);
    pen(stone, 2.6);
    pen('M-22 1L-6 4L7 -7L16 -7M-6 4L-3 15M7 -7L4 -15', 1.9);
    pen('M-20 9l4 -5M-16 12l5 -7M-11 13l3 -4M12 11l6 -9M17 11l3 -4', 1.6, ink, 0.8);
    pen('M-18 -4l5 -4', 2.5, red);
    if (t > 0.36) pen('M-24 -8l-5 -3M-20 -12l-3 -6M-29 -3l-2 0', 2.15, red, Math.min(1, (t - 0.36) * 8));
  }

  const sketches = { hear, smell, taste, feel };
  function draw(id, t, tools) {
    sketches[id](t, tools);
  }
  return { draw };
})();
