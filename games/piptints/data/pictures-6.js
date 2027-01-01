// Pip Tints pictures, part 6: Snow Town (a winter street: houses with lit windows, pines, a snowman, lights).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-5.js') : []);

  // 9. Snow Town (Hard, about 540 spots)
  (function () {
    var sh = [], rnd = S.rand(20270102), i, k;
    // colour numbers (index + 1): 1 sky, 2 low sky, 3 snow, 4 snow shade, 5 far hills, 6 dark pine, 7 light pine,
    // 8 red, 9 window light, 10 wood, 11 slate, 12 cream, 13 blue, 14 carrot, 15 coal, 16 pink, 17 purple,
    // 18 pale window, 19 smoke, 20 scarf red
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 40, 2, 70, 0.1, 200)]);
    sh.push([4, S.wave(0, 200, 62, 4, 110, 0.6, 200)]);
    // the moon (a day moon, pale) and snowflakes in the sky
    sh.push([2, S.circle(170, 18, 9)], [3, S.circle(167, 15, 2.4)], [3, S.circle(173, 21, 2)]);
    var FAR = [[8, 86, 22, 14, 9, 12, 10], [40, 84, 18, 12, 8, 15, 7], [70, 85, 20, 14, 9, 16, 10], [104, 83, 18, 12, 8, 11, 7], [132, 86, 22, 14, 9, 7, 10], [164, 84, 24, 13, 9, 12, 7]];
    var puffs = [];
    FAR.forEach(function (h) { var c = h[0] + h[2] - 7 + 3, y = h[1] - h[3] - h[4] - 3; puffs.push([c, y], [c + 2.5, y - 6]); });
    var flakes = [];
    for (k = 0; flakes.length < 56 && k < 4000; k++) {
      var fx = 5 + rnd() * 190, fy = 4 + rnd() * 52, ok = Math.hypot(fx - 170, fy - 18) > 15 && puffs.every(function (q) { return Math.hypot(fx - q[0], fy - q[1]) > 9; });
      for (i = 0; ok && i < flakes.length; i++) if (Math.hypot(fx - flakes[i][0], fy - flakes[i][1]) < 10) ok = false;
      if (ok) flakes.push([fx, fy]);
    }
    flakes.forEach(function (f, j) { sh.push([j % 3 ? 2 : 3, S.star(f[0], f[1], 4.2, 2.1, 6, j * 7)]); });
    // the far row: small houses on the hill
    function roofBands(x0, x1, y, rh, cols, over, tile) {
      var xm = (x0 + x1) / 2, n = cols.length;
      for (var b = 0; b < n; b++) {
        var ya = y - rh * b / n, yb = y - rh * (b + 1) / n, la = (ya - y) / -rh, lb = (yb - y) / -rh;
        var La = x0 - over + (xm - x0 + over) * la, Ra = x1 + over - (x1 + over - xm) * la;
        var Lb = x0 - over + (xm - x0 + over) * lb, Rb = x1 + over - (x1 + over - xm) * lb;
        if (tile && b < n - 2) {   // shingles: the band cut in pieces, two colours by turns
          var cuts = [];
          for (var cx = Lb + tile.w * (b % 2 ? 0.5 : 1); cx < Rb - 3; cx += tile.w) cuts.push(cx);
          var xs = [null].concat(cuts, [null]);
          for (var q = 0; q + 1 < xs.length; q++) {
            var c0 = xs[q], c1 = xs[q + 1], col = (q + b) % 2 ? cols[b] : tile.alt;
            var pts = c0 == null ? [[La, ya], [c1, ya], [c1, yb], [Lb, yb]] : c1 == null ? [[c0, ya], [Ra, ya], [Rb, yb], [c0, yb]] : [[c0, ya], [c1, ya], [c1, yb], [c0, yb]];
            sh.push([col, pts]);
          }
          continue;
        }
        sh.push([cols[b], b === n - 1 ? S.poly([La, ya], [Ra, ya], [xm, yb]) : S.poly([La, ya], [Ra, ya], [Rb, yb], [Lb, yb])]);
      }
    }
    function panes(x, y, w, h, col) {   // a window of four panes (the wall shows between them)
      var pw = (w - 1) / 2, ph = (h - 1) / 2;
      sh.push([col, S.rect(x, y, x + pw, y + ph)], [col, S.rect(x + pw + 1, y, x + w, y + ph)]);
      sh.push([col, S.rect(x, y + ph + 1, x + pw, y + h)], [col, S.rect(x + pw + 1, y + ph + 1, x + w, y + h)]);
    }
    function house(x, yb, w, h, rh, wall, roof, opt) {
      opt = opt || {};
      if (opt.chim) {
        sh.push([7, S.rect(opt.chim, yb - h - rh * 0.9, opt.chim + 5, yb - h - rh * 0.3)], [2, S.rect(opt.chim - 1, yb - h - rh * 0.9 - 3, opt.chim + 6, yb - h - rh * 0.9)]);
        [[2.6, 0], [3.2, 6], [3.8, 13]].slice(0, opt.smoke == null ? 3 : opt.smoke).forEach(function (c, j) { sh.push([18, S.circle(opt.chim + 3 + j * 2.5, yb - h - rh - 3 - c[1], c[0])]); });
      }
      sh.push([wall, S.rect(x, yb - h, x + w, yb)]);
      // bricks or boards on the wall, kept clear of the windows and the door
      var holes = (opt.wins || []).map(function (q) { var sl = q[5] & 1 ? 4 : 0, sr = q[5] & 2 ? 4 : 0; return [x + q[0] - 1 - sl, yb - h + q[1] - 1, x + q[0] + q[2] + 1 + sr, yb - h + q[1] + q[3] + 3]; });
      holes = holes.concat(opt.holes || []);
      if (opt.door) holes.push([x + opt.door[0] - 1, yb - opt.door[1] - 1, x + opt.door[0] + opt.door[2] + 1, yb]);
      function clear(a) { return holes.every(function (o) { return a[2] <= o[0] || a[0] >= o[2] || a[3] <= o[1] || a[1] >= o[3]; }); }
      if (opt.bricks != null) {
        for (var by = yb - h + 1, row = 0; by + 3 <= yb - 1; by += 4, row++) {
          for (var bx = x + 1 - (row % 2 ? 3.5 : 0); bx < x + w - 1; bx += 7) {
            var br = [Math.max(x + 1, bx), by, Math.min(x + w - 1, bx + 6), by + 3];
            if (br[2] - br[0] >= 3 && clear(br)) sh.push([opt.bricks, S.rect(br[0], br[1], br[2], br[3])]);
          }
        }
      }
      if (opt.boards != null) {
        for (var yy = yb - h + 1; yy + 3 <= yb - 1; yy += 5) {
          var segs = [[x + 1, x + w - 1]];
          holes.forEach(function (o) {
            if (yy + 4 <= o[1] || yy >= o[3]) return;
            segs = segs.reduce(function (a, g) { if (o[2] <= g[0] || o[0] >= g[1]) a.push(g); else { a.push([g[0], o[0]], [o[2], g[1]]); } return a; }, []);
          });
          segs.forEach(function (g) { if (g[1] - g[0] >= 3) sh.push([opt.boards, S.rect(g[0], yy, g[1], yy + 4)]); });
        }
      }
      roofBands(x, x + w, yb - h, rh, opt.tile ? [roof, roof, roof, roof, 2] : [roof, roof === 10 ? 9 : 10, 2], 3, opt.tile);
      if (opt.ice) for (var ix = x - 1; ix + 4 <= x + w + 1; ix += 6) if (!(opt.ice[1] && ix + 4 > opt.ice[0] && ix < opt.ice[1])) sh.push([1, S.poly([ix, yb - h - 0.5], [ix + 4, yb - h - 0.5], [ix + 2.4, yb - h + 5 + (ix * 7 % 3)])]);
      (opt.wins || []).forEach(function (q) {
        var wx = x + q[0], wy = yb - h + q[1];
        panes(wx, wy, q[2], q[3], q[4] == null ? 8 : q[4]);
        if (opt.shut && q[5]) { if (q[5] & 1) sh.push([opt.shut, S.rect(wx - 4, wy, wx - 1, wy + q[3])]); if (q[5] & 2) sh.push([opt.shut, S.rect(wx + q[2] + 1, wy, wx + q[2] + 4, wy + q[3])]); }
        sh.push([2, S.rect(wx - 1, wy + q[3] + 0.5, wx + q[2] + 1, wy + q[3] + 3)]);
      });
      if (opt.door) {
        var d = opt.door;
        sh.push([9, S.rect(x + d[0], yb - d[1], x + d[0] + d[2], yb)]);
        sh.push([opt.door[3] || 17, S.rect(x + d[0] + 1, yb - d[1] + 1, x + d[0] + d[2] - 1, yb - d[1] / 2)]);
        sh.push([8, S.circle(x + d[0] + d[2] - 2.4, yb - d[1] / 2 + 2.6, 1.7)]);
      }
      // snow along the foot
      sh.push([3, S.wave(x - 2, x + w + 2, yb - 1.5, 0.8, 9, 0.3, yb + 1)]);
    }
    // far pines behind the far row: two-tone, with a trunk
    [3, 35, 64, 97, 127, 159, 194].forEach(function (x, j) {
      var yb = 86, hh = 20 + (j % 3) * 3;
      var ym = yb - 4 - hh * 0.5, y0 = yb - 4, top = yb - 4 - hh;
      sh.push([5, S.poly([x - 7, y0], [x - 3.5, ym], [x, ym], [x, y0])], [6, S.poly([x, y0], [x, ym], [x + 3.5, ym], [x + 7, y0])]);
      sh.push([6, S.poly([x - 5, ym + 1], [x, top], [x, ym + 1])], [5, S.poly([x, ym + 1], [x, top], [x + 5, ym + 1])]);
    });
    // the far row
    FAR.forEach(function (h) {
      house(h[0], h[1], h[2], h[3], h[4], h[5], h[6], { chim: h[0] + h[2] - 7, smoke: 2 });
      sh.push([8, S.rect(h[0] + 3, h[1] - h[3] + 3, h[0] + 8, h[1] - h[3] + 8)], [17, S.rect(h[0] + h[2] - 8, h[1] - h[3] + 3, h[0] + h[2] - 3, h[1] - h[3] + 8)]);
      sh.push([9, S.rect(h[0] + h[2] / 2 - 2.5, h[1] - 8, h[0] + h[2] / 2 + 2.5, h[1])]);
    });
    // the hill in front of them
    sh.push([2, S.wave(0, 200, 88, 1.5, 60, 0.2, 200)]);
    // pines along the hill (three tiers, each with a snow edge)
    function pine(x, yb, s, dark) {
      sh.push([9, S.rect(x - Math.max(1.6, 1.6 * s), yb - 5 * s, x + Math.max(1.6, 1.6 * s), yb)]);
      for (var t = 0; t < 3; t++) {
        var y0 = yb - 4 * s - t * 7 * s, hw = (9 - t * 2.2) * s, top = y0 - 11 * s;
        sh.push([dark ? 5 : 6, S.poly([x - hw, y0], [x, top], [x + hw, y0])]);
        if (s >= 1) [[-0.45, -3.2], [0.4, -4.6]].forEach(function (o, j) { var ox = x + hw * o[0], oy = y0 + o[1] * s; if (Math.hypot(ox - 72.5, oy - 144) < 6 || Math.hypot(ox - 127.5, oy - 144) < 6) return; sh.push([[7, 12, 16, 8][(t + j + Math.round(x)) % 4], S.circle(x + hw * o[0], y0 + o[1] * s, 1.9)]); });
        sh.push([2, S.poly([x - hw, y0], [x - hw * 0.55, y0 - 3 * s], [x - hw * 0.15, y0 - 1.6 * s], [x + hw * 0.25, y0 - 3.2 * s], [x + hw * 0.6, y0 - 1.6 * s], [x + hw, y0], [x + hw * 0.5, y0 + 1.2 * s], [x - hw * 0.4, y0 + 1.2 * s])]);
      }
      sh.push([8, S.star(x, yb - 4 * s - 14 * s - 11 * s + 1, 3.2 * s, 1.6 * s, 5)]);
    }
    [[6, 100, 0.8, 1], [196, 100, 0.8, 0]].forEach(function (p) { pine(p[0], p[1], p[2], p[3]); });
    // the street row: big houses
    house(18, 148, 44, 34, 18, 7, 10, { chim: 46, smoke: 2, bricks: 19, ice: 1, tile: { w: 9, alt: 9 }, shut: 6, wins: [[4, 5, 11, 10, 8, 3], [28, 5, 11, 10, 8, 3], [4, 20, 11, 10, 17, 3]], door: [19, 16, 8] });
    house(74, 146, 36, 30, 16, 12, 7, { chim: 80, boards: 0, ice: [95, 108], holes: [[91, 134, 109, 152]], tile: { w: 8, alt: 10 }, wins: [[4, 4, 9, 9, 8], [4, 17, 9, 9, 17]], door: [12, 15, 7, 8] });
    house(122, 148, 46, 36, 18, 15, 10, { chim: 152, bricks: 16, ice: 1, tile: { w: 9, alt: 9 }, shut: 12, wins: [[4, 5, 11, 10, 17, 3], [30, 5, 11, 10, 8, 3], [31, 21, 11, 10, 8, 2], [4, 21, 11, 10, 8, 1]], door: [19, 16, 9] });
    // pines between the houses
    pine(68, 150, 1, 1); pine(116, 150, 1, 0); pine(180, 149, 1.1, 1); pine(8, 149, 1.05, 0);
    // string lights across the street, on a wire of snow
    function lights(x0, y0, x1, y1, sag, n, off) {
      for (var j = 0; j < n; j++) {
        var t = (j + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t);
        sh.push([[7, 8, 12, 16, 13][(j + off) % 5], S.ell(x, y + 2.6, 2.1, 2.8)]);
      }
    }
    lights(22, 124, 74, 127, 6, 8, 0);
    lights(110, 116, 122, 112, 3, 2, 3);
    // the street and its snow banks
    sh.push([3, S.wave(0, 200, 150, 1.2, 50, 0.5, 200)]);
    sh.push([2, S.wave(0, 200, 162, 2, 46, 0.1, 200)]);
    sh.push([3, S.wave(0, 200, 186, 1.5, 38, 0.7, 200)]);
    [[12, 194], [40, 197], [140, 198], [192, 196]].forEach(function (b) { sh.push([2, S.ell(b[0], b[1], 7, 2.6)]); });
    [[30, 94], [62, 96], [140, 95], [176, 93], [100, 98]].forEach(function (b) { sh.push([3, S.ell(b[0], b[1], 8, 2.4)]); });    // the fence: posts with snow caps
    for (k = 0; k < 13; k++) {
      var fxp = 4 + k * 16;
      if (fxp > 60 && fxp < 146) continue;
      sh.push([9, S.rect(fxp, 164, fxp + 4, 184)], [2, S.ell(fxp + 2, 164, 3.2, 2)]);
      if (k < 12 && !(fxp + 16 > 60 && fxp + 16 < 146)) sh.push([9, S.rect(fxp + 4, 170, fxp + 16, 173)], [9, S.rect(fxp + 4, 177, fxp + 16, 180)]);
    }
    // lights along the fence
    for (k = 0; k < 13; k++) {
      var lx0 = 4 + k * 16;
      if (lx0 + 16 > 60 && lx0 < 146 || k > 11) continue;
      for (i = 0; i < 2; i++) sh.push([[7, 8, 12, 16, 13][(k * 2 + i) % 5], S.ell(lx0 + 8 + i * 6 - 1, 166.6, 1.9, 2.5)]);
    }
    // the snowman
    sh.push([2, S.circle(100, 180, 14)], [2, S.circle(100, 160, 10.5)], [2, S.circle(100, 143, 8)]);
    sh.push([3, S.ell(95, 184, 8, 5, 20)], [3, S.ell(96, 163, 5.6, 3.6, 20)]);
    sh.push([14, S.rect(92, 130, 108, 133)], [14, S.rect(94.5, 120, 105.5, 130)], [19, S.rect(94.5, 125, 105.5, 128)]);
    sh.push([14, S.circle(96.5, 141, 1.8)], [14, S.circle(103.5, 141, 1.8)], [13, S.poly([100, 143], [111, 145.5], [100, 146.5])]);
    sh.push([19, S.poly([91, 150], [109, 150], [110, 154], [90, 154])], [19, S.rect(103, 152, 108, 166)], [8, S.rect(103, 156.5, 108, 159.5)]);
    [156, 162, 168].forEach(function (y) { sh.push([14, S.circle(100, y, 1.9)]); });
    [174, 181, 188].forEach(function (y) { sh.push([14, S.circle(100, y, 2)]); });
    sh.push([9, S.line([[90, 158], [80, 152], [74, 146]], 2.6)], [9, S.line([[110, 158], [120, 151], [126, 146]], 2.6)]);
    sh.push([13, S.rect(70, 141.5, 75, 146.5)], [16, S.rect(125, 141.5, 130, 146.5)]);
    // presents in the snow
    function gift(x, y, w, h, col, rib) {
      sh.push([col, S.rect(x, y, x + w, y + h)], [rib, S.rect(x + w / 2 - 1.5, y, x + w / 2 + 1.5, y + h)], [rib, S.ell(x + w / 2 - 3, y - 1.5, 3, 2, -20)], [rib, S.ell(x + w / 2 + 3, y - 1.5, 3, 2, 20)]);
    }
    gift(124, 184, 14, 11, 12, 8); gift(140, 186, 10, 9, 16, 11); gift(60, 185, 13, 10, 7, 11); gift(48, 188, 10, 8, 11, 7);
    // a sled
    sh.push([7, S.poly([152, 184], [184, 184], [182, 190], [154, 190])], [9, S.line([[150, 194], [186, 194], [190, 190]], 2.6)]);
    sh.push([9, S.rect(157, 190, 160, 194)], [9, S.rect(176, 190, 179, 194)]);
    // robins on the fence posts
    function robin(x, y, m) {
      var f = function (q) { return m ? S.flip(q, x) : q; };
      sh.push([14, f(S.poly([x - 4, y - 1.5], [x - 11, y - 4.5], [x - 10, y + 2.5]))], [9, f(S.ell(x, y, 6, 4.4))], [7, f(S.ell(x + 2.6, y + 1, 3.2, 3))], [9, f(S.circle(x + 5, y - 3.6, 3.2))], [13, f(S.poly([x + 7, y - 5.8], [x + 12.6, y - 3.6], [x + 7, y - 1.6]))]);
    }
    robin(22, 158, 0); robin(182, 158, 1); robin(150, 157, 1);
    // footprints along the street
    for (k = 0; k < 14; k++) { var fx2 = 6 + k * 14, fy2 = 155 + (k % 2) * 3.5; if (!(fx2 > 8 && fx2 < 37 || fx2 > 135 && fx2 < 196)) sh.push([3, S.ell(fx2, fy2, 2.6, 1.6, 10)]); }
    // snowballs by the snowman
    [[80, 190, 3.2], [86, 192, 2.8], [83, 186, 2.6], [116, 191, 3], [121, 193, 2.6]].forEach(function (b) { sh.push([2, S.circle(b[0], b[1], b[2])]); });
    P.push({ id: 'snowtown', name: 'Snow Town', w: 200, h: 200, zoom: 16,
      colors: ['#a9d3ee', '#d3e9f7', '#fbfcff', '#e2e9f3', '#9eb6d6', '#2f6b4f', '#56a06e', '#cf4a3e', '#f5c04c', '#8a5a3c', '#5d6a86', '#f0dcb8', '#6a9bd4', '#f58a3a', '#33343c', '#e7a3c4', '#8b64b8', '#fbe8a2', '#c0c9d4', '#e34f6c'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
