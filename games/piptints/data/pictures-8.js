// Pip Tints pictures, part 8: Market Day (stalls of fruit, greens and bread under striped awnings).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-7.js') : []);

  // 11. Market Day (Hard, about 580 spots)
  (function () {
    var sh = [], rnd = S.rand(20270104), i, k, j;
    // colour numbers (index + 1): 1 sky, 2 cloud, 3 cream, 4 brick, 5 teal, 6 slate, 7 glass, 8 red, 9 yellow,
    // 10 wood, 11 dark wood, 12 apple red, 13 orange, 14 green, 15 dark green, 16 purple, 17 pale yellow,
    // 18 stone, 19 dark stone, 20 blue
    sh.push([0, S.rect(0, 0, 200, 200)]);
    [[30, 14, 1], [136, 12, 0.8], [86, 20, 0.7]].forEach(function (c) {
      var s = c[2];
      sh.push([1, S.ell(c[0] - 10 * s, c[1] + 2 * s, 8 * s, 5 * s)], [1, S.ell(c[0], c[1], 10 * s, 7 * s)], [1, S.ell(c[0] + 10 * s, c[1] + 2 * s, 7 * s, 4.6 * s)]);
    });
    // the sun
    sh.push([8, S.circle(178, 14, 8)]);
    for (k = 0; k < 10; k++) { var sa = (k * 36 + 18) * Math.PI / 180; sh.push([12, S.poly([178 + 10 * Math.cos(sa - 0.2), 14 + 10 * Math.sin(sa - 0.2)], [178 + 15.5 * Math.cos(sa), 14 + 15.5 * Math.sin(sa)], [178 + 10 * Math.cos(sa + 0.2), 14 + 10 * Math.sin(sa + 0.2)])]); }
    // the shop fronts behind the stalls
    function front(x0, x1, top, wall, roof, rows, wo) {
      wo = wo || 6;
      sh.push([wall, S.rect(x0, top, x1, 160)]);
      var nt = Math.round((x1 - x0) / 9);
      for (var t = 0; t < nt; t++) {
        var a0 = x0 - 2 + (x1 - x0 + 4) * t / nt, a1 = x0 - 2 + (x1 - x0 + 4) * (t + 1) / nt, b0 = x0 + 4 + (x1 - x0 - 8) * t / nt, b1 = x0 + 4 + (x1 - x0 - 8) * (t + 1) / nt;
        sh.push([t % 2 ? roof : 10, S.poly([a0, top], [a1, top], [b1, top - 8], [b0, top - 8])]);
      }
      sh.push([10, S.rect(x0 - 2, top - 1, x1 + 2, top + 2)]);
      var w = x1 - x0, nw = Math.floor((w - 4) / 11);
      for (var r = 0; r < rows && top + wo + r * 16 + 13 <= 82; r++) for (var q = 0; q < nw; q++) {
        var wx = x0 + (w - nw * 11 + 3) / 2 + q * 11, wy = top + wo + r * 16;
        sh.push([6, S.rect(wx, wy, wx + 3.5, wy + 10)], [6, S.rect(wx + 4.5, wy, wx + 8, wy + 10)], [wall === 3 ? 9 : 2, S.rect(wx - 1, wy + 10.5, wx + 9, wy + 13)]);
        if (wall !== 3) sh.push([(q + r) % 2 ? 7 : 11, S.circle(wx + 1.8, wy + 9.2, 1.8)], [(q + r) % 2 ? 19 : 8, S.circle(wx + 6.2, wy + 9.2, 1.8)]);
      }
    }
    front(0, 64, 42, 3, 5, 3);
    front(64, 134, 34, 4, 10, 4, 11);
    front(134, 200, 46, 2, 5, 3);
    // bunting across the street, two strings
    function bunting(x0, y0, x1, y1, sag, n, off) {
      for (var b = 0; b < n; b++) {
        var t = (b + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t), hw = (x1 - x0) / n * 0.42;
        sh.push([[7, 8, 19, 13, 11][(b + off) % 5], S.poly([x - hw, y], [x + hw, y], [x, y + 8])]);
      }
    }
    bunting(0, 30, 100, 26, 8, 11, 0);
    bunting(100, 26, 200, 32, 8, 11, 2);
    bunting(64, 34, 134, 36, 6, 8, 4);
    // the street: cobbles (none under the baskets, the shopper and the cat)
    var keep = [[11, 171, 29, 184], [97, 179, 115, 192], [173, 173, 191, 186], [58, 150, 88, 200], [126, 174, 154, 197], [0, 158, 8, 200], [192, 158, 200, 200], [36, 184, 52, 194], [155, 188, 172, 198], [114, 166, 131, 176], [86, 160, 100, 176]];
    sh.push([18, S.rect(0, 160, 200, 200)]);
    for (j = 0; j < 8; j++) for (k = 0; k < 24; k++) {
      var cx = k * 8.6 + (j % 2 ? 4.3 : 0) + 3, cy = 164 + j * 4.8;
      if (cx + 3.6 > 200 || keep.some(function (o) { return cx + 4 > o[0] && cx - 4 < o[2] && cy + 2.6 > o[1] && cy - 2.6 < o[3]; })) continue;
      sh.push([(k + j * 2) % 5 ? 17 : 18, S.blob(cx, cy, 3.6, 0.08, 3, k + j, 0.56)]);
    }
    // a stall: posts, a striped awning with a scalloped edge, a counter, crates
    function stall(x0, x1, c1, c2) {
      var w = x1 - x0, n = 10, sw = w / n;
      sh.push([10, S.rect(x0 + 1, 96, x0 + 4, 162)], [10, S.rect(x1 - 4, 96, x1 - 1, 162)]);
      for (var q = 0; q < n; q++) {
        var a = x0 + q * sw;
        sh.push([q % 2 ? c2 : c1, S.poly([a + 2, 84], [a + sw + 2, 84], [a + sw, 98], [a, 98])]);
        sh.push([q % 2 ? c2 : c1, S.arc(a + sw / 2, 98, 0, sw / 2, 0, 180)]);
      }
      sh.push([9, S.rect(x0 - 1, 136, x1 + 1, 140)], [10, S.rect(x0 + 1, 140, x1 - 1, 162)]);
      for (q = 0; q < 3; q++) sh.push([q % 2 ? 9 : 10, S.rect(x0 + 3, 143 + q * 6, x1 - 3, 147 + q * 6)]);
    }
    // a crate of round fruit: front boards, and a heap of fruit on top
    function crate(x, y, w, cols, r, under) {
      var per = Math.floor((w - 2) / (2 * r + 0.6));
      for (var row = 0; row < 3; row++) {
        var nr = per - row, off = x + 1 + r + row * (r + 0.3) + (w - 2 - per * (2 * r + 0.6)) / 2;
        for (var q = 0; q < nr; q++) sh.push([cols[(q + row) % cols.length], S.circle(off + q * (2 * r + 0.6), y - r * 0.6 - row * (1.6 * r), r)]);
      }
      sh.push([9, S.rect(x, y, x + w, y + 5)], [10, S.rect(x, y + 5, x + w, y + 9)]);
      if (under) sh.push([8, S.rect(x + w / 2 - 5, y + 2, x + w / 2 + 5, y + 7)]);
    }
    // the fruit stall
    stall(4, 66, 7, 1);
    [[11, 12], [16, 14], [12, 11]].forEach(function (cc, row) {   // three shelves, two rows of fruit each
      var y = 134 - row * 12;
      for (var q = 0; q < 10; q++) sh.push([cc[0], S.circle(9.5 + q * 5.6, y - 3, 2.6)]);
      for (q = 0; q < 9; q++) sh.push([cc[1], S.circle(12.3 + q * 5.6, y - 7.2, 2.6)]);
      if (row) sh.push([9, S.rect(6, y, 64, y + 2.6)]);
    });
    // the greens stall
    stall(70, 132, 13, 1);
    // cabbages: a leaf heap (three leaves) each
    for (k = 0; k < 3; k++) {
      var gx = 78 + k * 11, gy = 129;
      sh.push([14, S.circle(gx, gy, 5)], [13, S.ell(gx - 2.2, gy - 0.6, 2.6, 4, -20)], [13, S.ell(gx + 2.2, gy - 0.6, 2.6, 4, 20)]);
    }
    // carrots in a box
    sh.push([9, S.rect(74, 116, 100, 120)]);
    for (k = 0; k < 6; k++) { var kx = 76 + k * 4; sh.push([13, S.poly([kx - 0.2, 105], [kx + 1.8, 99], [kx + 3.8, 105])], [12, S.poly([kx, 105], [kx + 3.6, 105], [kx + 1.8, 119])]); }
    // tomatoes and grapes
    for (k = 0; k < 4; k++) sh.push([11, S.circle(110 + k * 5.6, 130, 2.6)]);
    for (k = 0; k < 3; k++) sh.push([11, S.circle(112.8 + k * 5.6, 125.6, 2.6)]);
    for (k = 0; k < 2; k++) { var gx2 = 108 + k * 11; for (j = 0; j < 3; j++) sh.push([15, S.circle(gx2 + j * 3.4, 116, 1.9)]); sh.push([15, S.circle(gx2 + 1.7, 119.4, 1.9)], [15, S.circle(gx2 + 5.1, 119.4, 1.9)], [14, S.ell(gx2 + 3.4, 112.6, 2.6, 1.4)]); }
    sh.push([9, S.rect(102, 133, 130, 136)]);
    // the bread stall
    stall(136, 196, 19, 8);
    for (k = 0; k < 4; k++) {   // round loaves with cuts
      var lx = 146 + k * 13, ly = 130;
      sh.push([9, S.ell(lx, ly, 6, 4.2)], [16, S.ell(lx - 2, ly - 1, 1.6, 2.6, 20)], [16, S.ell(lx + 2, ly - 1, 1.6, 2.6, 20)]);
    }
    for (k = 0; k < 5; k++) sh.push([16, S.ell(150 + k * 9, 116, 2.4, 10, 12)], [9, S.ell(150 + k * 9 + 0.6, 111, 1.4, 2.6, 12)]);
    sh.push([10, S.rect(144, 124, 192, 127)]);
    pigeon(43, 190, 0); pigeon(165, 194, 1); pigeon(121, 171, 0);
    // price boards on the counters
    function board(x, y, c) { sh.push([10, S.rect(x, y, x + 12, y + 9)], [5, S.rect(x + 1.5, y + 1.5, x + 10.5, y + 7.5)], [c, S.circle(x + 6, y + 4.5, 2)]); }
    board(28, 150, 11); board(94, 150, 13); board(160, 150, 16);
    // baskets on the street
    function basket(x, y, cols) {
      for (var q = 0; q < 4; q++) sh.push([cols[q % cols.length], S.circle(x - 6 + q * 4, y - 2 - (q % 2) * 1.5, 2.6)]);
      sh.push([9, S.poly([x - 9, y], [x + 9, y], [x + 7, y + 8], [x - 7, y + 8])], [10, S.rect(x - 8, y + 3, x + 8, y + 5)]);
    }
    basket(20, 176, [12]); basket(106, 184, [11, 16]); basket(182, 178, [14]);
    // pigeons on the street
    function pigeon(x, y, m) {
      var f = function (q) { return m ? S.flip(q, x) : q; };
      sh.push([18, f(S.ell(x, y, 5, 3.2))], [5, f(S.ell(x - 0.6, y - 0.6, 3, 2))], [18, f(S.circle(x + 4.6, y - 3.2, 2.2))], [12, f(S.poly([x + 5.6, y - 5], [x + 10, y - 3.2], [x + 5.6, y - 1.4]))]);
    }
    // flower buckets
    [[92, 168], [4, 166], [196, 166]].forEach(function (b, q) {
      [[-2.6, -8, 7], [2.6, -8, 19], [0, -11, 11], [-3.6, -4, 14], [3.6, -4, 14]].forEach(function (f) { sh.push([f[2], S.circle(b[0] + f[0], b[1] + f[1], 2.4)]); });
      sh.push([19, S.poly([b[0] - 4.5, b[1] - 2], [b[0] + 4.5, b[1] - 2], [b[0] + 3.4, b[1] + 6], [b[0] - 3.4, b[1] + 6])]);
    });
    // a shopper with a bag, and a cat
    sh.push([19, S.poly([60, 190], [76, 190], [73, 166], [63, 166])], [2, S.circle(68, 160, 5)], [10, S.ell(68, 156.6, 5.4, 2.6)]);
    sh.push([1, S.rect(60, 190, 64.5, 198)], [1, S.rect(71.5, 190, 76, 198)], [8, S.rect(76, 176, 86, 188)], [13, S.circle(79, 174, 2.4)], [16, S.circle(83, 174.6, 2.2)]);
    sh.push([12, S.ell(140, 190, 8, 4.6)], [12, S.circle(148, 184.6, 4)], [12, S.poly([144.4, 183], [145.4, 176.6], [149, 181])], [12, S.poly([148, 181], [152, 176.6], [152.4, 183.4])], [12, S.line([[132, 189], [128, 184], [129, 180]], 2.4)]);
    sh.push([13, S.ell(140, 191.5, 4, 2)]);
    P.push({ id: 'market', name: 'Market Day', w: 200, h: 200, zoom: 16,
      colors: ['#aee0f5', '#fbfaf4', '#f1dfbf', '#d9825b', '#7cc3b5', '#5f6b86', '#9fd1e8', '#e5534b', '#f5c542', '#b07a47', '#6e4528', '#d63a3a', '#f59b2a', '#79c653', '#3f8a3a', '#8b5bbf', '#f8e38a', '#d8d1c2', '#a89f90', '#4f86d9'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
