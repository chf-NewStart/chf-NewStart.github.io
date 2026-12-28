// Both sides of the handoff use the same positions, including on rotation.
window.GardenLayout = (() => {
  'use strict';
  const { min, max } = Math;
  const clamp = (v, low, high) => max(low, min(high, v));
  // fruit centre, branch attachment, relative size, maturity on day one
  const locations = [
    [0.296, 0.517, 0.385, 0.339, 1, false],
    [0.67, 0.416, 0.59, 0.272, 0.91, false],
    [0.727, 0.705, 0.673, 0.524, 1.06, false],
    [0.211, 0.768, 0.306, 0.63, 0.82, true],
    [0.414, 0.245, 0.494, 0.121, 0.69, true],
  ];
  function measure(W, H) {
    const tall = H >= W || (W <= 730 && H >= 535),
      low = H <= 540 && !tall;
    const d = min(2.5, max(1.5, devicePixelRatio || 1), Math.sqrt(5100000 / (W * H)));
    const Y = H - (tall ? clamp(H * 0.195, 106, 185) : clamp(H * 0.167, 61, 216));
    const X = W * (tall ? 0.245 : 0.269);
    const S = min(W * (tall ? 0.485 : 0.365), Y * (tall ? 0.54 : 0.629));
    const height = S * (tall ? min(1.42, (Y * 0.561) / S) : 1);
    const B = W * (tall ? 0.607 : 0.585),
      T = W * (tall ? 0.827 : 0.788);
    const top = Y - min(W * 0.654, H * (low ? 0.333 : 0.367), tall ? max(H * 0.28, Y - H * 0.313 - 66) : H);
    const wall = min(W * 0.148, (Y - top) * 0.344);
    const U = clamp(min(W / 765, H / 605), 0.6, 2.1);
    const fruitR = clamp(S * 0.094, 15.5, min(W * 0.049, 65));
    const patch = min(W * 0.087, H * 0.1);
    const flagH = min(W * 0.224, H * 0.162);
    const sunX = W * (tall ? 0.12 : 0.081);
    const sunY = tall ? min(Y - height - 40, H * 0.336) : H * 0.29;
    const sunR = min(W * 0.066, H * 0.055);
    return { W, H, Y, X, B, T, S, height, top, wall, U, d, fruitR, patch, flagH, sunX, sunY, sunR, tall };
  }
  function place(L, f) {
    const [cx, cy, ax, ay, size] = locations[f.i];
    f.r = L.fruitR * size;
    f.ax = L.X + (ax - 0.47) * L.S;
    f.ay = L.Y - (1 - ay) * L.height;
    f.homeX = L.X + (cx - 0.47) * L.S;
    f.homeY = L.Y - (1 - cy) * L.height;
  }
  function crop(L) {
    return locations.map((p, i) => {
      const f = { i, kind: 'vine', a: (i % 2 ? 1 : -1) * 0.088, green: p[5] };
      place(L, f);
      f.x = f.homeX;
      f.y = f.homeY;
      return f;
    });
  }
  return { measure, place, crop, locations };
})();
