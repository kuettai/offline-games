// Pip Tints pictures, part 9: Space Trip (a rocket past a ringed planet, the Earth, a satellite, a moon base).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-8.js') : []);

  // 12. Space Trip (Hard, about 840 spots)
  (function () {
    var sh = [], rnd = S.rand(20270105), i, k, j, STARS = 600, SP = 5.3;
    // colour numbers (index + 1): 1 space, 2 deep blue, 3 pink cloud, 4 yellow, 5 white, 6 light blue,
    // 7 orange, 8 cream, 9 gold, 10 sea, 11 land, 12 moon grey, 13 moon dark, 14 red, 15 hull, 16 glass,
    // 17 flame, 18 brown, 19 lilac, 20 lime
    sh.push([0, S.rect(0, 0, 200, 200)]);
    // clouds of space dust
    sh.push([1, S.blob(70, 120, 34, 0.12, 4, 1, 0.5)], [2, S.blob(58, 118, 16, 0.15, 5, 2, 0.45)], [1, S.blob(150, 64, 26, 0.14, 3, 3, 0.6)], [2, S.blob(160, 70, 12, 0.2, 4, 4, 0.5)]);
    [[70, 120, 30, 14], [150, 64, 22, 10]].forEach(function (c, q) {
      var got = [];
      for (var b = 0; got.length < (q ? 16 : 24) && b < 3000; b++) {
        var a = rnd() * 2 * Math.PI, rr = c[2] * Math.sqrt(rnd()) * 0.85, px = c[0] + rr * Math.cos(a), py = c[1] + rr * Math.sin(a) * c[3] / c[2], pr = 2.4 + (got.length % 3) * 0.6;
        if (got.every(function (g) { return Math.hypot(px - g[0], py - g[1]) > pr + g[2] + 1.5; })) got.push([px, py, pr]);
      }
      got.forEach(function (g, b) { sh.push([[1, 2, 5, 18][b % 4], S.circle(g[0], g[1], g[2])]); });
    });
    // a band of a planet: the part of a circle between heights y0 and y1 (relative to its middle)
    function band(cx, cy, r, y0, y1) {
      var L = [], R = [], n = 8, q, y, x;
      for (q = 0; q <= n; q++) { y = y0 + (y1 - y0) * q / n; x = Math.sqrt(Math.max(0, r * r - y * y)); L.push([cx - x, cy + y]); R.push([cx + x, cy + y]); }
      return L.concat(R.reverse());
    }
    function planet(cx, cy, r, cols, rot, split) {
      var n = cols.length;
      for (var q = 0; q < n; q++) {
        var y0 = -r + 2 * r * q / n, y1 = -r + 2 * r * (q + 1) / n, b = band(cx, cy, r, y0, y1);
        var hw = Math.sqrt(Math.max(0, r * r - Math.min(y0 * y0, y1 * y1)));
        if (split && hw > 12) {   // a wide band in three pieces, the middle one in the next colour
          var xa = cx - hw / 3 + (q % 2 ? 3 : -3), xb = cx + hw / 3 + (q % 2 ? 3 : -3);
          sh.push([cols[q], S.turn(clipX(b, -1e3, xa), cx, cy, rot)], [cols[(q + 1) % n], S.turn(clipX(b, xa, xb), cx, cy, rot)], [cols[q], S.turn(clipX(b, xb, 1e3), cx, cy, rot)]);
        } else sh.push([cols[q], S.turn(b, cx, cy, rot || 0)]);
      }
    }
    // the part of a polygon between x = a and x = b (the polygon is a band: simple and wide)
    function clipX(p, a, b) {
      function cut(pts, x, keepLeft) {
        var out = [];
        for (var q = 0; q < pts.length; q++) {
          var A = pts[q], B = pts[(q + 1) % pts.length], ia = keepLeft ? A[0] <= x : A[0] >= x, ib = keepLeft ? B[0] <= x : B[0] >= x;
          if (ia) out.push(A);
          if (ia !== ib) out.push([x, A[1] + (x - A[0]) / (B[0] - A[0]) * (B[1] - A[1])]);
        }
        return out;
      }
      return cut(cut(p, a, false), b, true);
    }
    // the ringed planet: the back of the ring, the planet in bands, the front of the ring
    var RX = 50, RY = 54;
    function ringPiece(a0, a1, col) {
      var p = [], q, t, n = 6;
      for (q = 0; q <= n; q++) { t = (a0 + (a1 - a0) * q / n) * Math.PI / 180; p.push([RX + 40 * Math.cos(t), RY + 11 * Math.sin(t)]); }
      for (q = n; q >= 0; q--) { t = (a0 + (a1 - a0) * q / n) * Math.PI / 180; p.push([RX + 29 * Math.cos(t), RY + 7.4 * Math.sin(t)]); }
      sh.push([col, S.turn(p, RX, RY, -16)]);
    }
    for (k = 0; k < 6; k++) if (k !== 2 && k !== 3) ringPiece(180 + k * 30, 210 + k * 30, k % 2 ? 8 : 7);
    planet(RX, RY, 22, [6, 7, 6, 8, 18, 6, 7, 6, 8, 6], -16, 1);
    sh.push([13, S.ell(RX + 7, RY + 5, 4.4, 2.6, -16)]);
    for (k = 0; k < 12; k++) ringPiece(k * 15, 15 + k * 15, k % 2 ? 7 : 8);
    // the Earth: sea, land, clouds
    sh.push([9, S.circle(160, 36, 17)]);
    [[154, 30, 5, 0], [166, 40, 6, 1], [157, 44, 3.6, 2], [168, 27, 3.4, 3]].forEach(function (b) { sh.push([10, S.blob(b[0], b[1], b[2], 0.2, 3, b[3])]); });
    [[150, 38, 4.6, 1.8], [164, 48, 5, 1.8], [170, 34, 3.4, 1.6], [160, 24, 4, 1.6]].forEach(function (c) { sh.push([4, S.ell(c[0], c[1], c[2], c[3])]); });
    // the Earth's moon
    sh.push([11, S.circle(184, 56, 5.4)], [12, S.circle(182.6, 54.6, 1.8)], [12, S.circle(186, 58.4, 1.6)]);
    // a little shuttle
    sh.push([16, S.poly([58, 11], [62, 9], [62, 15], [58, 13])], [14, S.ell(72, 12, 10, 3.6)], [13, S.poly([66, 14], [74, 14], [70, 21], [64, 21])], [13, S.poly([66, 10], [74, 10], [70, 4], [64, 4])], [15, S.ell(78, 11.4, 2.6, 1.6)]);
    // small planets
    planet(188, 112, 8, [18, 3, 18], 20);
    planet(14, 18, 7, [19, 5, 19], -30);
    planet(112, 18, 5.6, [13, 6], 0);
    // a comet and its tail
    sh.push([4, S.circle(96, 44, 3.4)]);
    for (k = 0; k < 4; k++) sh.push([[5, 3, 5, 3][k], S.poly([92.6 - k * 7, 41.8 - k * 2.4], [86 - k * 7, 39.6 - k * 2.4], [86.4 - k * 7, 43.8 - k * 2.4], [93 - k * 7, 46.6 - k * 2.4])]);
    // a satellite: panels in cells, a body, a dish
    function panel(x, y, cols, rows, col) { for (var a = 0; a < cols; a++) for (var b = 0; b < rows; b++) sh.push([(a + b) % 2 ? col : 1, S.rect(x + a * 3.2, y + b * 3.2, x + a * 3.2 + 3, y + b * 3.2 + 3)]); }
    sh.push([11, S.rect(151, 84, 180, 86)]);
    panel(127, 77.6, 10, 5, 5); panel(178, 77.6, 7, 5, 5);
    sh.push([8, S.rect(158, 77, 172, 93)], [14, S.rect(160, 80, 170, 84)], [14, S.rect(160, 86, 170, 90)], [11, S.arc(165, 74, 0, 6, 180, 360)], [13, S.circle(165, 70.6, 2)]);
    // a flying saucer
    sh.push([15, S.arc(138, 26, 0, 7, 180, 360)], [18, S.ell(138, 29, 14, 3.6)]);
    for (k = 0; k < 5; k++) sh.push([[3, 13, 19, 3, 13][k], S.circle(128 + k * 5, 29.6, 1.6)]);
    sh.push([19, S.ell(138, 21, 2.6, 2.4)]);
    // a space station: a wheel in pieces, spokes, a hub
    var SX = 100, SY = 70;
    for (k = 0; k < 16; k++) sh.push([k % 2 ? 14 : 11, S.arc(SX, SY, 9, 13, k * 22.5, (k + 1) * 22.5)]);
    for (k = 0; k < 4; k++) sh.push([12, S.turn(S.rect(SX + 3.5, SY - 1.7, SX + 9, SY + 1.7), SX, SY, k * 90 + 45)]);
    sh.push([15, S.circle(SX, SY, 3.5)]);
    // a shower of shooting stars
    [[24, 70], [150, 140], [112, 150]].forEach(function (m) {
      sh.push([4, S.circle(m[0], m[1], 2.6)]);
      for (var q = 0; q < 3; q++) sh.push([q % 2 ? 5 : 3, S.poly([m[0] - 2 - q * 6, m[1] - 1.8 - q * 2.4], [m[0] - 8 - q * 6, m[1] - 4.2 - q * 2.4], [m[0] - 8 - q * 6, m[1] - 0.6 - q * 2.4], [m[0] - 2 - q * 6, m[1] + 1.8 - q * 2.4])]);
    });
    // the rocket, flying up to the right
    var rk = [];
    function R(col, p) { rk.push([col, p]); }
    R(16, S.poly([-2, 30], [2, 30], [3.5, 40], [0, 46], [-3.5, 40]));
    R(3, S.poly([-3.5, 30], [3.5, 30], [4.5, 36], [0, 40], [-4.5, 36]));
    R(16, S.poly([-2.6, 30], [2.6, 30], [0, 36]));
    R(14, S.poly([-9, 0], [9, 0], [9, 22], [-9, 22]));
    R(13, S.poly([-9, 22], [-16, 30], [-16, 34], [-8, 28]));
    R(13, S.poly([9, 22], [16, 30], [16, 34], [8, 28]));
    R(14, S.poly([-9, 22], [9, 22], [7, 30], [-7, 30]));
    R(13, S.poly([-9, 14], [9, 14], [9, 18], [-9, 18]));
    R(13, S.poly([-9, 0], [9, 0], [5, -10], [0, -18], [-5, -10]));
    R(14, S.poly([-5, -10], [5, -10], [0, -18]));
    R(12, S.circle(0, 6, 5.4)); R(15, S.circle(0, 6, 3.6));
    R(12, S.rect(-6, 24, 6, 26.5));
    rk.forEach(function (s) { sh.push([s[0], S.move(S.turn(s[1], 0, 0, 34), 118, 96)]); });
    // rocks floating by
    var rocks = [[20, 96, 4.4], [8, 124, 4.4], [36, 140, 4.4], [98, 132, 4.4], [126, 136, 4.4], [190, 140, 4.4], [180, 24, 4.4]];
    for (k = 0; k < 13; k++) { var t = k / 12; rocks.push([2 + t * 96 + (k % 3) * 2, 150 - t * 60 + ((k * 7) % 5) * 1.6, 4.4 + (k % 3) * 0.4]); }
    rocks.forEach(function (r, q) {
      sh.push([17, S.blob(r[0], r[1], r[2], 0.16, 5, q)], [11, S.circle(r[0] + r[2] * 0.2, r[1] - r[2] * 0.15, r[2] * 0.56)]);
    });
    // the moon ground and its craters
    var G0 = sh.length;
    sh.push([11, S.wave(0, 200, 158, 3, 90, 0.1, 200)], [12, S.wave(0, 200, 176, 2, 60, 0.6, 200)], [11, S.wave(0, 200, 190, 1.5, 44, 0.3, 200)]);
    function crater(x, y, a) {
      a = Math.max(a, 5.2); sh.push([a > 4 ? 12 : 17, S.ell(x, y, a, a * 0.42)], [a > 4 ? 11 : 12, S.ell(x + a * 0.15, y + a * 0.1, a * 0.62, a * 0.24)]); }
    [[14, 166, 7], [176, 166, 6], [120, 184, 7.5], [150, 196, 6], [24, 194, 6.5], [64, 184, 5], [194, 182, 5], [90, 196, 5], [8, 182, 5], [100, 178, 4.6], [40, 186, 4.6], [72, 196, 4.4], [108, 192, 4.4], [136, 192, 4.2], [6, 198, 4.2]].forEach(function (c) { crater(c[0], c[1], c[2]); });
    // the base: domes in panes, a tube between them, an antenna, a flag
    function dome(cx, yb, r, rows, col, glass) {
      for (var q = 0; q < rows; q++) {
        var r0 = r * q / rows, r1 = r * (q + 1) / rows, n = Math.max(1, rows - q) * 2 + 1;
        if (q === rows - 1) { sh.push([glass, S.arc(cx, yb, 0, r * (rows - q) / rows, 180, 360)]); break; }
        var rr0 = r * (rows - q) / rows, rr1 = r * (rows - q - 1) / rows;
        for (var b = 0; b < n; b++) sh.push([(b + q) % 2 ? col : glass, S.arc(cx, yb, rr1, rr0, 180 + 180 * b / n, 180 + 180 * (b + 1) / n)]);
      }
      sh.push([13, S.rect(cx - r - 2, yb, cx + r + 2, yb + 4)]);
    }
    sh.push([14, S.rect(80, 158, 150, 164)]);
    [97.5, 127, 131].forEach(function (x) { sh.push([11, S.rect(x, 158.6, x + 2.6, 163.4)]); });
    dome(76, 168, 18, 5, 14, 15);
    dome(150, 166, 14, 4, 14, 15);
    dome(114, 170, 10, 3, 14, 15);
    sh.push([12, S.rect(186, 128, 189, 166)], [11, S.arc(187, 128, 0, 7, 190, 350)], [13, S.circle(187, 122, 1.8)]);
    sh.push([12, S.rect(32, 144, 34, 172)], [13, S.rect(34, 144, 48, 150)], [15, S.rect(34, 150, 48, 156)], [9, S.circle(41, 150, 2)]);
    // a tower with lit windows
    sh.push([12, S.rect(166, 118, 180, 166)], [14, S.poly([164, 118], [182, 118], [173, 110])]);
    for (k = 0; k < 7; k++) for (j = 0; j < 3; j++) sh.push([(k + j) % 3 ? 4 : 16, S.rect(167.5 + j * 4, 121 + k * 6.4, 170.5 + j * 4, 125 + k * 6.4)]);
    // boulders
    [[12, 192], [36, 198], [98, 190], [128, 196], [62, 192], [150, 192]].forEach(function (b, q) { sh.push([17, S.blob(b[0], b[1], 3.8, 0.12, 4, q, 0.7)], [12, S.ell(b[0] - 1, b[1] - 1, 2, 1.4)]); });
    // solar panels by the base
    function solar(x, y) { sh.push([12, S.rect(x + 9, y + 11, x + 12, y + 15)]); for (var a = 0; a < 5; a++) for (var b = 0; b < 3; b++) sh.push([(a + b) % 2 ? 9 : 15, S.poly([x + a * 4.2 + b * 1.6, y + b * 4], [x + a * 4.2 + 3.8 + b * 1.6, y + b * 4], [x + a * 4.2 + 4.4 + b * 1.6, y + b * 4 + 3.6], [x + a * 4.2 + 0.6 + b * 1.6, y + b * 4 + 3.6])]); }
    solar(2, 170); solar(128, 174);
    // a rover with six wheels
    sh.push([19, S.poly([160, 182], [190, 182], [192, 190], [158, 190])], [15, S.rect(166, 176, 178, 182)], [12, S.rect(180, 174, 182, 182)], [13, S.circle(181, 173, 2)]);
    for (k = 0; k < 3; k++) sh.push([0, S.circle(164 + k * 11, 192, 3.6)], [11, S.circle(164 + k * 11, 192, 2)]);
    // an astronaut waving
    function astro(x, y) {
      sh.push([14, S.rect(x - 7, y - 6, x - 3, y + 6)]);
      sh.push([14, S.poly([x - 4, y - 6], [x + 4, y - 6], [x + 5, y + 8], [x - 5, y + 8])], [14, S.rect(x - 5, y + 8, x - 1, y + 17)], [14, S.rect(x + 1, y + 8, x + 5, y + 17)]);
      sh.push([12, S.rect(x - 5.6, y + 17, x - 0.4, y + 20)], [12, S.rect(x + 0.4, y + 17, x + 5.6, y + 20)]);
      sh.push([14, S.line([[x + 4, y - 4], [x + 9, y - 8], [x + 11, y - 14]], 3.2)], [14, S.line([[x - 4, y - 3], [x - 7, y + 4]], 3.2)]);
      sh.push([14, S.circle(x, y - 11, 6)], [15, S.ell(x + 1, y - 11, 4, 3)], [13, S.rect(x - 2, y - 2, x + 2, y + 2)]);
    }
    astro(50, 168);
    // smoke puffs behind the rocket
    [[96, 134, 3], [90, 140, 3.6], [82, 146, 4.2], [104, 128, 2.6]].forEach(function (c, q) { sh.push([q % 2 ? 4 : 11, S.circle(c[0], c[1], c[2])]); });
    // stars, only where the sky is open
    var lay = PT.layout({ w: 200, h: 200, shapes: sh }, 1), open = function (x, y, r, ok) {
      for (var yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (var xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) {
        if (xx < 0 || yy < 0 || xx >= 200 || yy >= 200) return false;
        if (!ok(lay.grid[yy * 200 + xx])) return false;
      }
      return true;
    }, sky = function (g) { return g <= 4; }, ground = function (g) { return g >= G0 && g < G0 + 3; }, stars = [], flat = [];
    // moon rocks on the open ground (placed first, from the same layout)
    for (k = 0; flat.length < 200 && k < 20000; k++) {
      var gx = 2 + rnd() * 196, gy = 156 + rnd() * 44, okG = open(gx, gy, 3.4, ground);
      for (i = 0; okG && i < flat.length; i++) if (Math.hypot(gx - flat[i][0], (gy - flat[i][1]) * 1.4) < 9) okG = false;
      if (okG) flat.push([gx, gy]);
    }
    for (k = 0; stars.length < STARS && k < 20000; k++) {
      var sx = 2 + rnd() * 196, sy = 2 + rnd() * 160, okS = open(sx, sy, 3.2, sky);
      for (i = 0; okS && i < stars.length; i++) if (Math.hypot(sx - stars[i][0], sy - stars[i][1]) < SP) okS = false;
      if (okS) stars.push([sx, sy]);
    }
    flat.forEach(function (d, q) { sh.push([q % 3 ? 12 : 17, S.blob(d[0], d[1], 3.4, 0.12, 3, q, 0.62)]); });
    stars.forEach(function (d, q) { sh.push([[3, 4, 5, 3, 4][q % 5], q % 4 ? S.circle(d[0], d[1], 1.8) : S.star(d[0], d[1], 4, 1.9, 5, -90 + q * 13)]); });
    P.push({ id: 'space', name: 'Space Trip', w: 200, h: 200, zoom: 16,
      colors: ['#1b1f4a', '#2e3479', '#7e4f9e', '#ffe27a', '#f4f4ff', '#9fd4ff', '#f2a65a', '#f5dcae', '#d8b66a', '#3f8fd8', '#5cbf5a', '#c3c7d3', '#8a8fa0', '#e5534b', '#eef0f5', '#7fd0e8', '#ffb02e', '#9a7a60', '#b38ee0', '#8fe07a'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
