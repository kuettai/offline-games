// Pip Tints pictures, part 2: Dusk Light (a lighthouse at sunset) and Reef Day (fish, a turtle, coral).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-1.js') : []);

  // 4. Dusk Light (Medium)
  (function () {
    var sh = [], i, k;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 52, 3, 70, 0, 200)], [2, S.wave(0, 200, 88, 3, 60, 0.4, 200)]);
    [[14, 12], [36, 26], [62, 9], [78, 18], [104, 12], [170, 10], [186, 30], [8, 40], [118, 34], [76, 46], [194, 72], [50, 44]].forEach(function (p, j) {
      sh.push([9, S.star(p[0], p[1], j % 3 ? 2.6 : 3.4, j % 3 ? 1.2 : 1.5, 4, -90)]);
    });
    sh.push([3, S.circle(50, 126, 22)]);
    [[38, 72, 0.7], [92, 50, 0.8]].forEach(function (c) {
      var s = c[2]; sh.push([4, S.ell(c[0] - 14 * s, c[1] + 3 * s, 11 * s, 7 * s)], [4, S.ell(c[0], c[1] - 2 * s, 15 * s, 10 * s)], [4, S.ell(c[0] + 15 * s, c[1] + 3 * s, 10 * s, 6 * s)]);
    });
    sh.push([13, S.poly([140, 47], [200, 28], [200, 62])], [13, S.poly([140, 47], [86, 26], [86, 60])]);
    sh.push([5, S.wave(0, 200, 124, 1.2, 40, 0, 200)], [6, S.wave(0, 200, 139, 2, 35, 0.2, 200)], [5, S.wave(0, 200, 154, 2, 32, 0.5, 200)],
      [6, S.wave(0, 200, 170, 2.2, 30, 0.1, 200)], [5, S.wave(0, 200, 186, 2.2, 28, 0.7, 200)]);
    sh.push([3, S.ell(50, 131, 15, 1.6)], [3, S.ell(48, 146, 10, 1.6)], [3, S.ell(52, 161, 6, 1.5)]);
    sh.push([9, S.ell(20, 178, 9, 1.2)], [9, S.ell(70, 192, 10, 1.2)], [9, S.ell(30, 152, 7, 1.1)]);
    // a far boat
    sh.push([14, S.poly([14, 131], [30, 131], [27, 135], [17, 135])], [9, S.poly([22, 117], [22, 130], [30, 130])]);
    // the hill and rocks
    sh.push([11, S.ell(156, 176, 74, 36)], [12, S.ell(172, 186, 56, 24)]);
    [[90, 176, 11, 1], [104, 186, 13, 2], [80, 190, 10, 3], [116, 196, 12, 4], [94, 198, 9, 5]].forEach(function (r) {
      sh.push([7, S.blob(r[0], r[1], r[2], 0.12, 3, r[3], 0.7)]);
    });
    [[87, 172, 4], [101, 181, 5], [77, 186, 3.5], [113, 191, 4]].forEach(function (r) { sh.push([8, S.ell(r[0], r[1], r[2], r[2] * 0.6, -15)]); });
    // the tower: five stripes, wider at the bottom
    for (i = 0; i < 5; i++) {
      var ya = 60 + i * 20, yb = ya + 20, xa = 6 * (ya - 60) / 100, xb = 6 * (yb - 60) / 100;
      sh.push([i % 2 ? 10 : 9, S.poly([131 - xa, ya], [149 + xa, ya], [149 + xb, yb], [131 - xb, yb])]);
    }
    sh.push([14, S.rect(137.5, 92, 142.5, 101)], [14, S.rect(137.5, 122, 142.5, 131)]);
    sh.push([14, S.arc(140, 148, 0, 5, 180, 360, 8).slice(0, 9).concat([[145, 160], [135, 160]])]);
    sh.push([14, S.rect(124, 55, 156, 60)], [13, S.rect(131, 40, 149, 55)], [10, S.poly([127, 40], [153, 40], [140, 28])], [14, S.circle(140, 26, 2.6)]);
    // the cottage
    sh.push([7, S.rect(184, 122, 190, 134)], [9, S.rect(160, 140, 194, 164)], [10, S.poly([155, 141], [199, 141], [188, 127], [166, 127])]);
    sh.push([7, S.rect(173, 151, 181, 164)], [13, S.rect(163, 146, 170, 153)], [13, S.rect(184, 146, 191, 153)]);
    // flowers and grass
    [[112, 170], [124, 162], [100, 160], [196, 172], [150, 176], [168, 182]].forEach(function (f) {
      sh.push([15, S.star(f[0], f[1], 3.6, 2, 5)], [3, S.circle(f[0], f[1], 1.4)]);
    });
    for (k = 0; k < 4; k++) sh.push([12, S.leaf(118 + k * 22, 182, 115 + k * 22, 168, 4, 1)]);
    [[62, 40, 1], [76, 32, 0.8], [110, 60, 0.7]].forEach(function (g) {
      var s = g[2]; sh.push([14, S.line([[g[0] - 8 * s, g[1] + 2 * s], [g[0] - 4 * s, g[1] - 2 * s], [g[0], g[1] + 1 * s], [g[0] + 4 * s, g[1] - 2 * s], [g[0] + 8 * s, g[1] + 2 * s]], 2)]);
    });
    P.push({ id: 'lighthouse', name: 'Dusk Light', w: 200, h: 200,
      colors: ['#56609f', '#a888c4', '#f6b27e', '#ffd35c', '#f6d2df', '#3d6fa8', '#6c9bd0', '#6b6f7a', '#a3a9b4', '#fbfaf4', '#d6453d', '#6cae4f', '#4c8a3a', '#ffe58a', '#33343c', '#f28fb0'],
      shapes: sh });
  })();

  // 5. Reef Day (Hard)
  (function () {
    var sh = [], rnd = S.rand(20261231), i;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 55, 3, 80, 0, 200)], [2, S.wave(0, 200, 112, 3, 70, 0.3, 200)]);
    [12, 62, 112, 158].forEach(function (x) { sh.push([3, S.poly([x, 0], [x + 12, 0], [x + 40, 118], [x + 24, 118])]); });
    sh.push([4, S.wave(0, 200, 164, 4, 60, 0, 200)], [5, S.wave(0, 200, 183, 3, 45, 0.5, 200)]);
    // seaweed
    [[30, 7], [44, 6], [128, 7], [140, 6], [186, 7], [196, 6]].forEach(function (s, j) {
      var x = s[0], pts = [];
      for (i = 0; i <= 8; i++) pts.push([x + 4 * Math.sin(i * 0.9 + j), 186 - i * (8 + j % 3 * 1.5)]);
      sh.push([j % 2 ? 7 : 6, S.line(pts, s[1])]);
    });
    // branch coral (pink) and fan coral (orange), a brain coral (purple)
    sh.push([8, S.line([[60, 190], [62, 172], [58, 158]], 6)], [8, S.line([[62, 176], [72, 166], [74, 152]], 5)],
      [8, S.line([[60, 168], [50, 160], [48, 146]], 5)], [8, S.line([[58, 160], [62, 148], [60, 138]], 4.5)], [8, S.line([[72, 166], [82, 160], [86, 148]], 4)]);
    sh.push([9, S.blob(160, 168, 16, 0.12, 5, 1, 0.9)], [9, S.blob(176, 178, 12, 0.14, 4, 2, 0.9)], [9, S.blob(146, 182, 10, 0.12, 4, 3, 0.9)]);
    sh.push([13, S.ell(108, 186, 22, 12)], [12, S.line([[92, 186], [100, 180], [108, 186], [116, 180], [124, 186]], 1.4)]);
    // starfish and shells
    sh.push([10, S.star(22, 186, 8, 3.4, 5, -80)], [10, S.star(138, 194, 6, 2.6, 5, -100)]);
    sh.push([11, S.arc(84, 194, 0, 7, 190, 350)], [11, S.arc(190, 196, 0, 6, 195, 345)]);
    // pebbles
    [[10, 172], [40, 196], [74, 186], [98, 172], [132, 176], [120, 198], [170, 194], [196, 186], [6, 196], [52, 178], [150, 196], [190, 170]].forEach(function (p, j) {
      sh.push([j % 2 ? 11 : 5, S.ell(p[0], p[1], 2.4 + (j % 3) * 0.6, 1.8 + (j % 2) * 0.4, j * 30)]);
    });
    // fish: tail, body, two stripes, fin, eye, pupil (7 regions); dir 1 faces right
    function fish(x, y, s, dir, body) {
      var f = function (p) { return dir > 0 ? p : S.flip(p, x); };
      sh.push([body, f(S.poly([x - 13 * s, y], [x - 22 * s, y - 8 * s], [x - 20 * s, y], [x - 22 * s, y + 8 * s]))]);
      sh.push([body, f(S.poly([x - 3 * s, y - 8 * s], [x + 4 * s, y - 14 * s], [x + 6 * s, y - 7 * s]))]);
      sh.push([body, f(S.ell(x, y, 15 * s, 9 * s))]);
      sh.push([11, f(S.ell(x - 4 * s, y, 1.8 * s, 8 * s))], [11, f(S.ell(x + 4 * s, y, 1.8 * s, 8.4 * s))]);
      sh.push([11, f(S.circle(x + 9 * s, y - 2 * s, 2.6 * s))], [12, f(S.circle(x + 9.6 * s, y - 2 * s, 1.3 * s))]);
    }
    fish(58, 74, 1.2, 1, 9);
    fish(100, 36, 1, -1, 10);
    fish(122, 100, 1.4, 1, 8);
    fish(40, 128, 1, -1, 13);
    fish(170, 124, 1, 1, 10);
    // a little school
    [[150, 82], [164, 76], [176, 86], [160, 92], [186, 74]].forEach(function (p) {
      sh.push([10, S.poly([p[0] - 5, p[1]], [p[0] - 9, p[1] - 3], [p[0] - 9, p[1] + 3])], [9, S.ell(p[0], p[1], 5, 2.8)]);
    });
    // the turtle
    sh.push([15, S.ell(150, 20, 7, 3.5, -30)], [15, S.ell(178, 20, 7, 3.5, 30)], [15, S.ell(150, 44, 6, 3, 30)], [15, S.ell(178, 44, 6, 3, -30)]);
    sh.push([15, S.circle(186, 32, 6)], [12, S.circle(188, 30, 1.4)]);
    sh.push([14, S.ell(164, 32, 18, 13)]);
    sh.push([7, S.ell(164, 32, 5, 4)], [7, S.ell(154, 27, 4, 3.4)], [7, S.ell(174, 27, 4, 3.4)], [7, S.ell(154, 37, 4, 3.4)], [7, S.ell(174, 37, 4, 3.4)]);
    // bubbles, last so they sit on top
    var bub = [];
    while (bub.length < 22) {
      var bx = 6 + rnd() * 188, by = 6 + rnd() * 140, br = 1.8 + rnd() * 2.6, ok = !(bx > 136 && by < 58);
      for (i = 0; i < bub.length; i++) if (Math.hypot(bx - bub[i][0], by - bub[i][1]) < br + bub[i][2] + 3) ok = false;
      if (ok) bub.push([bx, by, br]);
    }
    bub.forEach(function (b) { sh.push([16, S.circle(b[0], b[1], b[2])]); });
    P.push({ id: 'reef', name: 'Reef Day', w: 200, h: 200,
      colors: ['#86d3e8', '#4aaed3', '#2c80b2', '#ade5f1', '#f1d79a', '#d6b06a', '#4fae5c', '#2f8a4a', '#f2788f', '#f59b42', '#ffd84a', '#fbfaf4', '#2d3340', '#9a6bd0', '#6b9a3a', '#b4d27a', '#dff5fb'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
