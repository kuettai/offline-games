// Pip Tints pictures, part 3: the big ones. Balloon Day (hot-air balloons over the farm fields).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
// Big pictures carry zoom: the most the view zooms in, so their smallest spots are big enough to tap.
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-2.js') : []);

  // 6. Balloon Day (Hard, about 240 spots)
  (function () {
    var sh = [], rnd = S.rand(20270101), i, k;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 46, 2, 90, 0, 200)], [2, S.wave(0, 200, 92, 2, 80, 0.3, 200)]);
    // the sun and its rays
    sh.push([3, S.circle(34, 30, 11)]);
    for (k = 0; k < 10; k++) {
      var a = (k * 36 - 90) * Math.PI / 180, b = 0.2;
      sh.push([4, S.poly([34 + 13 * Math.cos(a - b), 30 + 13 * Math.sin(a - b)], [34 + 20 * Math.cos(a), 30 + 20 * Math.sin(a)], [34 + 13 * Math.cos(a + b), 30 + 13 * Math.sin(a + b)])]);
    }
    // clouds: three puffs each
    [[24, 66, 0.8], [150, 64, 0.9], [188, 44, 0.7], [64, 120, 0.7], [190, 10, 0.55]].forEach(function (c) {
      var s = c[2];
      sh.push([5, S.ell(c[0] - 12 * s, c[1] + 2 * s, 9 * s, 6 * s)], [5, S.ell(c[0], c[1] - 2 * s, 12 * s, 8 * s)], [5, S.ell(c[0] + 12 * s, c[1] + 2 * s, 8 * s, 5.5 * s)]);
    });
    // the far hills and the fields: rows of patches, wider near the front
    sh.push([14, S.wave(0, 200, 124, 4, 70, 0.1, 200)], [16, S.wave(0, 200, 133, 3, 55, 0.6, 200)]);
    var rows = [[140, 152, 5], [152, 166, 6], [166, 183, 6], [183, 200, 7]], fc = [15, 17, 16];
    rows.forEach(function (rw, ri) {
      var n = rw[2], xs = [0], xb = [0];
      for (k = 1; k < n; k++) { var x = 200 * k / n + (rnd() - 0.5) * 12; xs.push(x); xb.push(x + (x - 100) * 0.18); }
      xs.push(200); xb.push(200);
      for (k = 0; k < n; k++) {
        var y0 = rw[0] - (ri === 0 ? 4 : 0);
        sh.push([fc[(k + ri) % 3], S.poly([xs[k], y0], [xs[k + 1], y0], [xb[k + 1], rw[1]], [xb[k], rw[1]])]);
      }
    });
    // the farm: a house and a barn
    sh.push([19, S.rect(30, 144, 52, 158)], [6, S.poly([27, 145], [55, 145], [41, 134])], [13, S.rect(38, 150, 44, 158)],
      [10, S.rect(32, 148, 36, 152)], [10, S.rect(46, 148, 50, 152)], [18, S.rect(46, 134, 50, 141)]);
    sh.push([6, S.rect(140, 152, 170, 172)], [18, S.poly([136, 153], [174, 153], [168, 142], [142, 142])], [19, S.rect(150, 158, 160, 172)],
      [6, S.rect(152, 160, 158, 172)], [19, S.rect(144, 156, 148, 160)], [19, S.rect(162, 156, 166, 160)], [10, S.rect(185, 138, 193, 160)], [18, S.ell(189, 138, 4, 2)]);
    // trees
    [[12, 146, 5], [64, 148, 4.5], [78, 142, 3.5], [104, 146, 4], [120, 160, 5], [182, 170, 5.5], [8, 172, 6], [90, 176, 5.5], [128, 140, 3.5], [196, 150, 4]].forEach(function (t) {
      sh.push([13, S.rect(t[0] - 1.5, t[1], t[0] + 1.5, t[1] + t[2] * 1.5)], [16, S.blob(t[0], t[1] - t[2] * 0.4, t[2], 0.1, 5, t[0], 1.05)]);
    });
    // a fence, haystacks and sheep
    for (k = 0; k < 13; k++) sh.push([13, S.rect(6 + k * 14.4, 179.4, 6 + (k + 1) * 14.4, 182)]);
    for (k = 0; k < 14; k++) { var fx = 6 + k * 14.4; sh.push([13, S.poly([fx - 1.6, 178], [fx, 176], [fx + 1.6, 178], [fx + 1.6, 186], [fx - 1.6, 186])]); }
    [[24, 160], [86, 158], [118, 176]].forEach(function (h) { sh.push([17, S.arc(h[0], h[1], 0, 6, 180, 360)], [13, S.ell(h[0], h[1] - 2.4, 4, 1.3)]); });
    [[70, 166, 1], [100, 162, -1], [176, 184, 1], [60, 182, -1], [136, 180, 1]].forEach(function (q) {
      sh.push([5, S.blob(q[0], q[1], 4.2, 0.1, 6, q[0], 0.75)], [18, S.ell(q[0] + q[2] * 5, q[1] - 1, 2.2, 1.7)]);
    });
    // flowers at the front
    [[8, 194], [22, 190], [30, 197], [44, 190], [54, 196], [72, 191], [84, 197], [104, 196], [114, 189], [126, 196], [140, 190], [152, 197],
      [164, 190], [172, 197], [186, 191], [196, 197]].forEach(function (f, j) {
      sh.push([[12, 8, 19][j % 3], S.star(f[0], f[1], 4.6, 2.7, 5, -90 + j * 11)], [7, S.circle(f[0], f[1], 1.8)]);
    });
    // a balloon: n stripes (gores) top to the neck, a cap, the skirt, two ropes and the basket
    function balloon(cx, cy, r, n, cols) {
      var M = 18, ub = [];
      function W(y) {
        var d = y - cy;
        return d <= 0 ? r * Math.sqrt(Math.max(0, 1 - d * d / (r * r))) : r * (0.25 + 0.75 * Math.cos(Math.PI / 2 * d / (1.3 * r)));
      }
      for (k = 0; k <= n; k++) { var l = -1 + 2 * k / n; ub.push(0.6 * l + 0.4 * Math.sin(Math.PI / 2 * l)); }
      for (k = 0; k < n; k++) {
        var L = [], R = [];
        for (i = 0; i <= M; i++) { var y = cy - r + 2.3 * r * i / M; L.push([cx + ub[k] * W(y), y]); R.push([cx + ub[k + 1] * W(y), y]); }
        sh.push([cols[k % cols.length], L.concat(R.reverse())]);
      }
      var cap = [], yc = cy - 0.78 * r;
      for (i = 0; i <= 8; i++) { var yy = yc - 0.22 * r * i / 8; cap.push([cx - W(yy), yy]); }
      for (i = 8; i >= 0; i--) { var y2 = yc - 0.22 * r * i / 8; cap.push([cx + W(y2), y2]); }
      sh.push([cols[cols.length - 1] === 8 ? 6 : 8, cap]);
      var yn = cy + 1.3 * r, wn = 0.25 * r, rw = Math.max(2.2, 0.1 * r);
      sh.push([13, S.poly([cx - wn, yn], [cx + wn, yn], [cx + wn * 0.75, yn + 0.18 * r], [cx - wn * 0.75, yn + 0.18 * r])]);
      if (r >= 12) {
        sh.push([18, S.line([[cx - wn * 0.6, yn + 0.18 * r], [cx - wn * 0.7, yn + 0.5 * r]], rw)], [18, S.line([[cx + wn * 0.6, yn + 0.18 * r], [cx + wn * 0.7, yn + 0.5 * r]], rw)]);
        sh.push([13, S.rect(cx - wn * 0.95, yn + 0.48 * r, cx + wn * 0.95, yn + 0.48 * r + 0.32 * r)]);
      } else sh.push([18, S.rect(cx - wn * 1.05, yn + 0.18 * r, cx + wn * 1.05, yn + 0.18 * r + 4)]);
    }
    balloon(100, 40, 20, 8, [6, 8]);
    balloon(160, 28, 14, 6, [10, 19, 9]);
    balloon(58, 80, 12, 6, [11, 12]);
    balloon(178, 86, 10, 4, [7, 8]);
    balloon(138, 94, 9.5, 4, [9, 19]);
    balloon(20, 100, 8.5, 4, [12, 10]);
    balloon(100, 100, 8.5, 4, [8, 11]);
    balloon(70, 16, 8, 4, [10, 7]);
    // birds
    [[124, 14], [134, 22], [118, 26], [190, 112], [178, 118], [36, 132]].forEach(function (g) {
      var x = g[0], y = g[1];
      sh.push([18, S.line([[x - 5, y - 2], [x - 2.5, y], [x, y - 0.6], [x + 2.5, y], [x + 5, y - 2]], 1.9)]);
    });
    P.push({ id: 'balloons', name: 'Balloon Day', w: 200, h: 200, zoom: 16,
      colors: ['#8fcbea', '#b5ddf0', '#d9eef6', '#ffd34d', '#ffe48a', '#fbfaf4', '#e8574b', '#f59b42', '#ffd84a', '#3fb8a9', '#4a7fd1', '#9a6bd0', '#f28fb0', '#a5703f', '#9cc7a0', '#a8d16b', '#5f9e46', '#e2c25c', '#3a3f4b', '#f4efe2'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
