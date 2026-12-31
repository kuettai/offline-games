// Pip Tints pictures, part 4: the big ones. Harbour Town (a hill town over a little harbour).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-3.js') : []);

  // 7. Harbour Town (Hard, about 300 spots)
  (function () {
    var sh = [], rnd = S.rand(20270102), i, k;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 22, 1.5, 70, 0.2, 200)]);
    sh.push([19, S.circle(176, 14, 8)]);
    [[30, 12, 0.8], [96, 9, 0.7], [140, 18, 0.6]].forEach(function (c) {
      var s = c[2];
      sh.push([2, S.ell(c[0] - 12 * s, c[1] + 2 * s, 9 * s, 6 * s)], [2, S.ell(c[0], c[1] - 2 * s, 12 * s, 8 * s)], [2, S.ell(c[0] + 12 * s, c[1] + 2 * s, 8 * s, 5.5 * s)]);
    });
    sh.push([3, S.wave(0, 200, 36, 4, 90, 0.1, 200)], [4, S.wave(0, 200, 60, 2, 50, 0.4, 200)]);
    // a house: wall, roof (0 peak, 1 flat top), chimney, windows in rows, a door; shop: a striped awning and a big window
    function house(x, base, w, h, wall, roof, o) {
      var rh = w * 0.42, top = base - h, ww = o.ww || 3.6, wh = o.wh || 4.4, j;
      if (o.chim) sh.push([11, S.rect(x + w * 0.66, top - rh * 1.05, x + w * 0.66 + 3, top - rh * 0.2)]);
      sh.push([wall, S.rect(x, top, x + w, base)]);
      sh.push([roof, o.flat ? S.poly([x - 1.5, top], [x + w + 1.5, top], [x + w - 2, top - rh * 0.7], [x + 2, top - rh * 0.7]) : S.poly([x - 1.5, top], [x + w + 1.5, top], [x + w / 2, top - rh])]);
      var cols = o.cols || (w >= 20 ? 3 : 2), rows = o.rows || 1, gx = (w - cols * ww) / (cols + 1);
      for (var r = 0; r < rows; r++) for (j = 0; j < cols; j++) {
        var wx = x + gx + j * (ww + gx), wy = top + 3 + r * (wh + 3.2);
        sh.push([12, S.rect(wx, wy, wx + ww, wy + wh)]);
      }
      var dw = o.dw || 4.4, dh = o.dh || 7.5, dx = x + (o.dpos == null ? 0.5 : o.dpos) * w - dw / 2;
      if (o.shop) {
        var ay = base - dh - 4.5;
        for (j = 0; j < 4; j++) sh.push([j % 2 ? 9 : o.shop, S.poly([x + j * w / 4, ay], [x + (j + 1) * w / 4, ay], [x + (j + 1) * w / 4 + 0.6, ay + 3.4], [x + j * w / 4 + 0.6, ay + 3.4])]);
        sh.push([12, S.rect(x + 2, base - dh + 0.5, dx - 1.8, base - 1.5)]);
      } else if (o.side) sh.push([12, S.rect(o.side > 0 ? dx + dw + 2.4 : dx - 2.4 - ww, base - dh + 1, o.side > 0 ? dx + dw + 2.4 + ww : dx - 2.4, base - dh + 1 + wh)]);
      sh.push([13, S.rect(dx, base - dh, dx + dw, base)]);
    }
    // trees on the hill behind the town
    [[18.5, 44, 5.5], [38.5, 46, 5], [55.5, 44, 5.5], [109, 46, 5], [147.5, 44, 5.5], [168.5, 46, 5], [185.5, 44, 5.5]].forEach(function (t) { sh.push([4, S.blob(t[0], t[1], t[2], 0.1, 5, t[0], 1)]); });
    // the back row
    var back = [[2, 16, 15, 5, 10, 1, 0], [20, 18, 17, 7, 11, 0, 1], [40, 14, 14, 8, 10, 0, 0], [57, 19, 16, 9, 10, 1, 1], [111, 17, 16, 6, 11, 0, 1], [131, 15, 15, 5, 10, 1, 0],
      [149, 18, 17, 8, 10, 0, 1], [170, 14, 14, 7, 11, 0, 0], [187, 12, 15, 9, 10, 1, 0]];
    back.forEach(function (b) { house(b[0], 66, b[1], b[2], b[3], b[4], { flat: b[5], chim: b[6], ww: 3, wh: 3.6, dw: 3.6, dh: 6, cols: 2, dpos: 0.3 }); });
    // the church: a tower with a clock and a spire, and its hall
    sh.push([9, S.rect(80, 50, 106, 66)], [10, S.poly([78.5, 50], [107.5, 50], [93, 41])]);
    sh.push([9, S.rect(86, 22, 100, 66)], [11, S.poly([84.5, 22], [101.5, 22], [93, 6])], [19, S.circle(93, 30, 4.2)], [11, S.circle(93, 30, 1.7)],
      [12, S.arc(93, 42, 0, 2.4, 180, 360, 6).concat([[95.4, 48], [90.6, 48]])], [12, S.rect(82.5, 54, 85.5, 59)], [12, S.rect(100.5, 54, 103.5, 59)], [13, S.arc(93, 66, 0, 3.6, 180, 360, 8)]);
    // the front row along the quay
    var front = [[1, 22, 30, 5, 10, 0, 1, 0], [26, 20, 26, 6, 11, 1, 0, 18], [49, 24, 32, 7, 10, 0, 1, 0], [76, 22, 28, 8, 10, 0, 0, 10], [101, 20, 31, 9, 11, 1, 1, 0],
      [124, 24, 27, 6, 10, 0, 0, 7], [151, 22, 32, 5, 11, 0, 1, 0], [176, 23, 28, 8, 10, 1, 0, 18]];
    front.forEach(function (f) {
      house(f[0], 112, f[1], f[2], f[3], f[4], { flat: f[5], chim: f[6], rows: f[2] >= 30 ? 2 : 1, cols: f[1] >= 22 ? 3 : 2, ww: 3.8, wh: 4.6, shop: f[7], dpos: f[7] ? 0.78 : 0.5, side: f[7] ? 0 : (f[0] % 2 ? 1 : -1) });
    });
    // the quay: the street, the wall, lamps, barrels and crates
    sh.push([14, S.rect(0, 112, 200, 119)]);
    for (k = 0; k < 10; k++) sh.push([k % 2 ? 15 : 14, S.rect(k * 20, 119, k * 20 + 20, 124.5)]);
    for (k = 0; k < 11; k++) sh.push([k % 2 ? 14 : 15, S.rect(Math.max(0, k * 20 - 10), 124.5, Math.min(200, k * 20 + 10), 130)]);
    [[24, 0], [98, 1], [172, 0]].forEach(function (l) {
      sh.push([11, S.rect(l[0] - 1, 98, l[0] + 1, 115)], [19, S.poly([l[0] - 2.6, 93], [l[0] + 2.6, 93], [l[0] + 2, 98.5], [l[0] - 2, 98.5])], [11, S.poly([l[0] - 3, 93], [l[0] + 3, 93], [l[0], 90])]);
    });
    [[46, 114.5], [52, 115], [140, 114.5]].forEach(function (b) { sh.push([13, S.ell(b[0], b[1], 2.6, 3.4)], [15, S.rect(b[0] - 2.6, b[1] - 0.7, b[0] + 2.6, b[1] + 0.7)]); });
    [[116, 112.5], [122, 113.5], [186, 112.5]].forEach(function (c) { sh.push([18, S.rect(c[0] - 2.8, c[1] - 2.8, c[0] + 2.8, c[1] + 2.8)]); });
    [[12, 5], [60, 6], [74, 7], [88, 18], [134, 5], [150, 10], [162, 6], [196, 18]].forEach(function (f) {
      sh.push([f[1], S.circle(f[0], 112.6, 2)], [13, S.poly([f[0] - 1.8, 114], [f[0] + 1.8, 114], [f[0] + 1.3, 117.6], [f[0] - 1.3, 117.6])]);
    });
    // the sea and the boats
    sh.push([16, S.rect(0, 130, 200, 200)], [17, S.wave(0, 200, 131, 0.8, 30, 0, 133.5)]);
    var boxes = [];
    // a sail boat (hull, rail, cabin, window, mast, two sails, a flag) or a fishing boat (a tall cabin and a funnel)
    function boat(x, y, s, hull, sail) {
      boxes.push([x - 20 * s, y - 32 * s, x + 20 * s, y + 3]);
      sh.push([hull, S.poly([x - 14 * s, y - 6 * s], [x + 14 * s, y - 6 * s], [x + 10 * s, y], [x - 10 * s, y])]);
      sh.push([9, S.poly([x - 14 * s, y - 6 * s], [x + 14 * s, y - 6 * s], [x + 13.3 * s, y - 4.4 * s], [x - 13.3 * s, y - 4.4 * s])]);
      if (sail) {
        sh.push([13, S.rect(x - 7 * s, y - 11 * s, x + 2 * s, y - 6 * s)], [12, S.rect(x - 5.4 * s, y - 10 * s, x - 1.6 * s, y - 7.2 * s)]);
        sh.push([13, S.rect(x + 4 * s, y - 30 * s, x + 5.8 * s, y - 6 * s)]);
        sh.push([sail, S.poly([x + 6.6 * s, y - 28 * s], [x + 6.6 * s, y - 8 * s], [x + 19 * s, y - 8 * s])]);
        sh.push([9, S.poly([x + 3.4 * s, y - 27 * s], [x + 3.4 * s, y - 13 * s], [x - 8 * s, y - 13 * s])]);
        sh.push([10, S.poly([x + 5.8 * s, y - 31 * s], [x + 12 * s, y - 29 * s], [x + 5.8 * s, y - 27 * s])]);
      } else {
        sh.push([9, S.rect(x - 4 * s, y - 16 * s, x + 6 * s, y - 6 * s)], [12, S.rect(x - 2.4 * s, y - 14.4 * s, x + 1 * s, y - 11 * s)], [12, S.rect(x + 2 * s, y - 14.4 * s, x + 4.6 * s, y - 11 * s)]);
        sh.push([10, S.rect(x - 2.4 * s, y - 21 * s, x + 1.8 * s, y - 16 * s)], [11, S.rect(x - 2.4 * s, y - 23.4 * s, x + 1.8 * s, y - 21 * s)]);
        sh.push([13, S.rect(x + 8 * s, y - 24 * s, x + 9.6 * s, y - 6 * s)], [11, S.line([[x + 9.6 * s, y - 23 * s], [x + 16 * s, y - 10 * s]], 1.4)]);
      }
    }
    boat(36, 156, 0.8, 10, 18);
    boat(106, 152, 0.8, 7, 0);
    boat(170, 158, 0.85, 8, 10);
    boat(64, 192, 1.1, 18, 5);
    boat(150, 194, 1.15, 10, 0);
    // a row boat
    boxes.push([170, 168, 200, 186]);
    sh.push([13, S.poly([176, 178], [196, 178], [192, 183], [180, 183])], [9, S.poly([176, 178], [196, 178], [195.4, 179.4], [176.6, 179.4])], [11, S.line([[180, 176], [188, 184]], 1.5)]);
    // buoys: a red top on a white bottom
    [[12, 176], [122, 172], [100, 192], [20, 140]].forEach(function (b) {
      boxes.push([b[0] - 5, b[1] - 6, b[0] + 5, b[1] + 4]);
      sh.push([9, S.arc(b[0], b[1], 0, 3.4, 0, 180, 8)], [10, S.arc(b[0], b[1], 0, 3.4, 180, 360, 8)]);
    });
    // ripples on the water, last so they sit on top
    var rip = [];
    for (k = 0; k < 600 && rip.length < 36; k++) {
      var rx = 6 + rnd() * 188, ry = 138 + rnd() * 58, ok = true;
      for (i = 0; i < boxes.length; i++) { var bx = boxes[i]; if (rx > bx[0] - 8 && rx < bx[2] + 8 && ry > bx[1] - 3 && ry < bx[3] + 3) ok = false; }
      for (i = 0; i < rip.length; i++) if (Math.abs(rx - rip[i][0]) < 16 && Math.abs(ry - rip[i][1]) < 5) ok = false;
      if (ok) rip.push([rx, ry]);
    }
    rip.forEach(function (r, j) { sh.push([j % 2 ? 17 : 1, S.ell(r[0], r[1], 5 + (j % 3), 1.3)]); });
    // gulls
    [[60, 30], [70, 36], [150, 40], [120, 30], [190, 34], [40, 138], [164, 30], [8, 30]].forEach(function (g) {
      var x = g[0], y = g[1];
      sh.push([11, S.line([[x - 5, y - 2], [x - 2.5, y], [x, y - 0.6], [x + 2.5, y], [x + 5, y - 2]], 1.9)]);
    });
    P.push({ id: 'harbour', name: 'Harbour Town', w: 200, h: 200, zoom: 16,
      colors: ['#9fd4ee', '#cde9f4', '#fbfaf4', '#8cc17a', '#5f9e46', '#ffd36b', '#f6a6b8', '#8fb6e8', '#9fdcc4', '#f4efe2', '#d6453d', '#4a4f5c', '#55a0d8', '#a5703f', '#c9ccd2', '#8d939e', '#3d8fc4', '#2c6e9e', '#f59b42', '#ffe58a'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
