// Pip Tints pictures, part 5: the big ones. Garden Day (flower beds by a picket fence, butterflies and a bee).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-4.js') : []);

  // 8. Garden Day (Hard, about 360 spots)
  (function () {
    var sh = [], i, k;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 36, 2, 80, 0.2, 200)]);
    // the sun and its rays
    sh.push([3, S.circle(30, 24, 10)]);
    for (k = 0; k < 12; k++) {
      var a = (k * 30 - 90) * Math.PI / 180, b = 0.17;
      sh.push([11, S.poly([30 + 12.5 * Math.cos(a - b), 24 + 12.5 * Math.sin(a - b)], [30 + 19 * Math.cos(a), 24 + 19 * Math.sin(a)], [30 + 12.5 * Math.cos(a + b), 24 + 12.5 * Math.sin(a + b)])]);
    }
    [[92, 18, 0.8], [164, 30, 0.9]].forEach(function (c) {
      var s = c[2];
      sh.push([2, S.ell(c[0] - 12 * s, c[1] + 2 * s, 9 * s, 6 * s)], [2, S.ell(c[0], c[1] - 2 * s, 12 * s, 8 * s)], [2, S.ell(c[0] + 12 * s, c[1] + 2 * s, 8 * s, 5.5 * s)]);
    });
    // the hedge, the fence (pickets, then rail pieces between them) and the grass
    sh.push([7, S.wave(0, 200, 70, 1.5, 40, 0, 200)]);
    for (k = 0; k < 10; k++) sh.push([4, S.blob(10 + k * 20, 68, 8.5, 0.08, 5, k, 0.8)]);
    sh.push([5, S.rect(0, 104, 200, 200)]);
    for (k = 0; k < 20; k++) sh.push([8, S.poly([2 + k * 10, 79], [5 + k * 10, 75.5], [8 + k * 10, 79], [8 + k * 10, 104], [2 + k * 10, 104])]);
    for (k = 0; k < 19; k++) if (k < 1 || (k > 3 && k < 15) || k > 17) sh.push([8, S.rect(8 + k * 10, 90, 12 + k * 10, 93)]);
    // the path: stepping stones up the middle
    [[100, 112], [103, 121], [98, 130], [101, 140], [97, 150], [102, 160], [99, 170], [102, 181], [98, 193]].forEach(function (p, j) {
      sh.push([17, S.blob(p[0], p[1], 6.5 + j * 0.15, 0.08, 4, j, 0.5)]);
    });
    // a bed of flowers; m mirrors it to the right; c: the colours [tulips A, daisies B, tulips B, daisies C]
    function bed(m, c) {
      var f = function (p) { return m ? S.flip(p, 100) : p; };
      function stem(x, y0, y1, w) { sh.push([7, f(S.line([[x, y0], [x + 0.6, (y0 + y1) / 2], [x, y1]], w))]); }
      function sunflower(x, y) {
        stem(x, y + 7, y + 46, 3);
        sh.push([6, f(S.leaf(x + 1, y + 30, x + 13, y + 24, 6, -1))], [6, f(S.leaf(x - 1, y + 36, x - 13, y + 30, 6, 1))]);
        for (k = 0; k < 12; k++) { var t = k * 30, r = t * Math.PI / 180; sh.push([k % 2 ? 11 : 19, f(S.ell(x + 8.4 * Math.cos(r), y + 8.4 * Math.sin(r), 4, 2, t))]); }
        sh.push([15, f(S.circle(x, y, 5.4))]);
      }
      function tulip(x, y, col, base, leaves) {
        stem(x, y + 3, base, 1.8);
        sh.push([6, f(S.leaf(x, base, x + 5, base - 9, 3.4, -0.6))]);
        if (leaves > 1) sh.push([6, f(S.leaf(x, base, x - 5, base - 8, 3.4, 0.6))]);
        sh.push([col, f(S.ell(x - 2.3, y, 2.5, 3.8, -14))], [col, f(S.ell(x + 2.3, y, 2.5, 3.8, 14))], [col === 9 ? 12 : col === 10 ? 18 : 9, f(S.ell(x, y - 0.6, 2, 3.8))]);
      }
      function daisy(x, y, col, base) {
        stem(x, y + 4, base, 1.8);
        sh.push([6, f(S.leaf(x + 0.5, base - 4, x + 6, base - 9, 3, -0.5))]);
        for (k = 0; k < 6; k++) { var t = k * 60 - 90, r = t * Math.PI / 180; sh.push([col, f(S.ell(x + 4.2 * Math.cos(r), y + 4.2 * Math.sin(r), 3.2, 1.9, t))]); }
        sh.push([col === 2 ? 11 : 19, f(S.circle(x, y, 2.5))]);
      }
      sunflower(28, 96);
      [[8, 118], [48, 120], [62, 116], [76, 120]].forEach(function (t, j) { tulip(t[0], t[1], c[0][j % c[0].length], 142, 2); });
      [[12, 148], [32, 150], [52, 147], [72, 150]].forEach(function (d, j) { daisy(d[0], d[1], c[1][j % c[1].length], 174); });
      [[22, 164], [42, 165], [62, 163]].forEach(function (t, j) { tulip(t[0], t[1], c[2][j % c[2].length], 176, 1); });
      [[10, 186], [30, 184], [50, 187], [70, 184]].forEach(function (d, j) { daisy(d[0], d[1], c[3][j % c[3].length], 200); });
    }
    bed(0, [[9, 10, 13], [2, 14], [12, 10], [13, 2]]);
    bed(1, [[10, 13, 9], [14, 2], [9, 13], [2, 18]]);
    // butterflies: four wings, two spots, the body
    function fly(x, y, s, w1, w2, dot) {
      sh.push([w1, S.ell(x - 4.4 * s, y - 2 * s, 5 * s, 3.6 * s, 35)], [w1, S.ell(x + 4.4 * s, y - 2 * s, 5 * s, 3.6 * s, -35)]);
      sh.push([w2, S.ell(x - 3.4 * s, y + 3.2 * s, 3.4 * s, 2.6 * s, -30)], [w2, S.ell(x + 3.4 * s, y + 3.2 * s, 3.4 * s, 2.6 * s, 30)]);
      sh.push([dot, S.circle(x - 5 * s, y - 2.6 * s, 1.5 * s)], [dot, S.circle(x + 5 * s, y - 2.6 * s, 1.5 * s)], [16, S.ell(x, y, 1.3 * s, 5 * s)]);
    }
    fly(66, 44, 1.3, 12, 11, 16);
    fly(132, 52, 1.2, 14, 18, 2);
    fly(188, 108, 1, 10, 13, 2);
    fly(126, 132, 1, 13, 10, 11);
    // a bee
    sh.push([1, S.ell(56, 76, 2.8, 1.9, -20)], [1, S.ell(61, 75.4, 2.8, 1.9, 20)], [11, S.ell(58, 80, 4.6, 3.2)], [16, S.ell(54.6, 80, 2.2, 2.9)], [16, S.circle(63.4, 79.4, 2.1)]);
    P.push({ id: 'garden', name: 'Garden Day', w: 200, h: 200, zoom: 16,
      colors: ['#a9dcf2', '#d4eef8', '#fbfaf4', '#ffd34d', '#4c8a3a', '#8cc95e', '#5ea34a', '#3f7f37', '#efe6d2', '#e8574b', '#f28fb0', '#ffd84a', '#f59b42', '#9a6bd0', '#5a8fe0', '#8a5a33', '#33343c', '#c9c2b3', '#c3a6e8', '#e8a72a'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
