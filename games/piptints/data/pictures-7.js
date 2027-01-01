// Pip Tints pictures, part 7: Camp Night (tents by a lake under the stars, a campfire, fireflies).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-6.js') : []);

  // 10. Camp Night (Hard, about 560 spots)
  (function () {
    var sh = [], rnd = S.rand(20270103), i, k;
    // colour numbers (index + 1): 1 night, 2 deep blue, 3 low sky, 4 star, 5 moon, 6 moon shade, 7 far hills,
    // 8 near hills, 9 dark pine, 10 pine, 11 lake, 12 lake light, 13 orange, 14 yellow, 15 red, 16 flame,
    // 17 wood, 18 stone, 19 dark grass, 20 firefly
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.wave(0, 200, 34, 3, 90, 0.2, 200)], [2, S.wave(0, 200, 62, 2, 70, 0.6, 200)]);
    // the moon and its craters
    sh.push([4, S.circle(160, 26, 13)], [5, S.circle(155, 22, 3)], [5, S.circle(165, 30, 3.4)], [5, S.circle(163, 19, 2.2)], [5, S.circle(153, 31, 2.2)]);
    // a shooting star and its tail
    for (k = 0; k < 3; k++) sh.push([[3, 2, 1][k], S.poly([30 - k * 9, 14 + k * 4.2], [39 - k * 9, 17.3 + k * 4.2], [37 - k * 9, 21.6 + k * 4.2], [28 - k * 9, 18.2 + k * 4.2])]);
    sh.push([3, S.star(44, 16, 5, 2.4, 5, -70)]);
    // stars: big ones with points, small round ones
    var dots = [];
    for (k = 0; dots.length < 110 && k < 6000; k++) {
      var x = 4 + rnd() * 192, y = 4 + rnd() * 52, ok = Math.hypot(x - 160, y - 26) > 18 && !(x < 50 && y < 30) && [[88, 30, 16], [120, 52, 14], [30, 48, 13], [180, 56, 11], [132, 14, 10], [142, 40, 9], [186, 44, 10]].every(function (c) { return Math.abs(x - c[0]) > c[2] + 4 || Math.abs(y - c[1]) > 7; });
      for (i = 0; ok && i < dots.length; i++) if (Math.hypot(x - dots[i][0], y - dots[i][1]) < 8.6) ok = false;
      if (ok) dots.push([x, y]);
    }
    dots.forEach(function (d, j) { sh.push([3, j % 3 ? S.circle(d[0], d[1], 1.7) : S.star(d[0], d[1], 4, 1.9, 5, -90 + j * 11)]); });
    // thin clouds across the moon's sky
    [[88, 30, 16], [120, 52, 14], [30, 48, 13], [180, 56, 11]].forEach(function (c, j) {
      sh.push([1, S.ell(c[0], c[1], c[2], 2.6)], [2, S.ell(c[0] + c[2] * 0.35, c[1] - 2.4, c[2] * 0.55, 2.2)]);
    });
    // bats by the moon
    [[132, 14, 1], [142, 40, 0.8], [186, 44, 0.9]].forEach(function (b) {
      var x = b[0], y = b[1], z = b[2];
      sh.push([0, S.poly([x, y], [x - 4 * z, y - 3 * z], [x - 8 * z, y - 2 * z], [x - 10 * z, y + 2 * z], [x - 6 * z, y + 1 * z], [x - 3 * z, y + 3 * z])]);
      sh.push([0, S.poly([x, y], [x + 4 * z, y - 3 * z], [x + 8 * z, y - 2 * z], [x + 10 * z, y + 2 * z], [x + 6 * z, y + 1 * z], [x + 3 * z, y + 3 * z])]);
    });
    // far hills: each with a light and a dark face
    [[-10, 98, 20, 64, 50], [34, 98, 62, 58, 92], [78, 98, 104, 66, 130], [120, 98, 146, 60, 176], [160, 98, 188, 68, 214]].forEach(function (m, j) {
      sh.push([6, S.poly([m[0], m[1]], [m[2], m[3]], [m[2] + 2, m[1]])], [7, S.poly([m[2], m[3]], [m[4], m[1]], [m[2] + 2, m[1]])]);
      sh.push([j % 2 ? 11 : 4, S.poly([m[2] - 5, m[3] + 6], [m[2], m[3]], [m[2] + 6, m[3] + 7], [m[2] + 3, m[3] + 5.6], [m[2], m[3] + 8], [m[2] - 2, m[3] + 5])]);
    });
    // the forest on the far shore: two rows of pines, each in four parts
    function pine(x, yb, hw, hh, c1, c2) {
      var ym = yb - hh * 0.45, top = yb - hh;
      sh.push([c1, S.poly([x - hw, yb], [x - hw * 0.45, ym], [x, ym], [x, yb])], [c2, S.poly([x, yb], [x, ym], [x + hw * 0.45, ym], [x + hw, yb])]);
      sh.push([c2, S.poly([x - hw * 0.75, ym + 1], [x, top], [x, ym + 1])], [c1, S.poly([x, ym + 1], [x, top], [x + hw * 0.75, ym + 1])]);
    }
    for (k = 0; k < 15; k++) if (k && k !== 8 && k !== 9) pine(11.25 + k * 12.5, 97, 5, 14 + (k * 5 % 3) * 2, 9, 7);
    for (k = 0; k < 16; k++) pine(5 + k * 12.5, 108, 7, 22 + (k * 7 % 5) * 2, 8, 9);
    for (k = 0; k < 15; k++) pine(11.25 + k * 12.5, 120, 7.5, 20 + (k * 3 % 4) * 2.5, 9, 8);
    // the lake, with stripes of light and the moon's path
    sh.push([10, S.rect(0, 120, 200, 152)]);
    for (k = 0; k < 16; k++) if (!(4 + k * 12.5 > 46 && 4 + k * 12.5 < 94) && !(4 + k * 12.5 > 146 && 4 + k * 12.5 < 174)) pine(4 + k * 12.5, 120, 7.5, -(12 + (k * 3 % 4) * 1.5), 11, 11);
    [[20, 136, 12], [60, 142, 10], [118, 140, 9], [92, 147, 12], [36, 148, 9], [178, 146, 10], [140, 149, 8], [110, 133, 7], [196, 136, 6], [8, 146, 7], [128, 144, 6], [76, 148, 7], [186, 128, 5]].forEach(function (r) { sh.push([11, S.ell(r[0], r[1], r[2], 1.6)]); });
    for (k = 0; k < 6; k++) sh.push([4, S.ell(160 + (k % 2 ? 2 : -2), 126 + k * 4, 9 - k, 1.6)]);
    // a canoe on the lake
    sh.push([12, S.poly([54, 129], [86, 129], [80, 134], [60, 134])], [14, S.poly([54, 129], [86, 129], [85, 127.4], [55, 127.4])]);
    sh.push([16, S.line([[76, 120], [68, 134]], 1.8)], [16, S.ell(67, 134, 1.8, 3, 30)]);
    sh.push([15, S.poly([66, 127.4], [74, 127.4], [73, 120], [67, 120])], [5, S.circle(70, 117, 3)], [16, S.ell(70, 114.6, 3.4, 1.4)]);
    sh.push([4, S.ell(30, 127, 5, 2.4, -25)], [4, S.poly([34, 125], [39, 121], [38, 127])], [11, S.arc(28, 130, 5, 7.5, 180, 360)]);
    // the shore
    sh.push([18, S.wave(0, 200, 152, 1.5, 40, 0.3, 200)], [9, S.wave(0, 200, 160, 2, 55, 0.7, 200)]);
    // stones along the water
    for (k = 0; k < 18; k++) sh.push([17, S.blob(4 + k * 10 + (k % 3), 153.5 + (k % 2), 3.6, 0.1, 3, k, 0.6)]);
    // tents: two faces in stripes, a door, a flag
    function tent(x, yb, w, h, c1, c2, door) {
      var apex = [x + w / 2, yb - h], n = w > 30 ? 4 : 3, j;
      for (j = 0; j < n; j++) {
        var t0 = j / n, t1 = (j + 1) / n;
        var L0 = [x + (apex[0] - x) * t0, yb - h * t0], L1 = [x + (apex[0] - x) * t1, yb - h * t1];
        var R0 = [x + w - (x + w - apex[0]) * t0, yb - h * t0], R1 = [x + w - (x + w - apex[0]) * t1, yb - h * t1];
        if (j === n - 1) { sh.push([c1, S.poly(L0, apex, R0)]); continue; }
        sh.push([j % 2 ? c2 : c1, S.poly(L0, L1, [apex[0], L1[1]], [apex[0], L0[1]])], [j % 2 ? c1 : c2, S.poly([apex[0], L0[1]], [apex[0], L1[1]], R1, R0)]);
      }
      sh.push([door, S.poly([apex[0] - w * 0.16, yb], [apex[0], yb - h * 0.55], [apex[0] + w * 0.16, yb])]);
      sh.push([16, S.rect(apex[0] - 0.9, yb - h - 6, apex[0] + 0.9, yb - h + 1)], [14, S.poly([apex[0] + 0.9, yb - h - 6], [apex[0] + 7, yb - h - 4], [apex[0] + 0.9, yb - h - 2])]);
    }
    tent(8, 184, 40, 30, 12, 13, 0);
    tent(150, 180, 38, 28, 14, 13, 0);
    tent(104, 170, 26, 18, 13, 12, 0);
    // big pines at the sides, in front
    function bigPine(x, yb, s) {
      sh.push([16, S.rect(x - 2.5, yb - 8, x + 2.5, yb)]);
      for (var t = 0; t < 4; t++) {
        var y0 = yb - 6 - t * 12 * s, hw = (16 - t * 3.2) * s, top = y0 - 18 * s;
        sh.push([t % 2 ? 8 : 9, S.poly([x - hw, y0], [x, top], [x, y0])], [t % 2 ? 9 : 8, S.poly([x, y0], [x, top], [x + hw, y0])]);
      }
    }
    bigPine(196, 200, 1);
    // the campfire: stones, logs, flames, sparks, a pot
    var fx = 88, fy = 182;
    for (k = 0; k < 9; k++) { var a = (k * 40 + 10) * Math.PI / 180; if (k === 6 || k === 7) continue; sh.push([17, S.blob(fx + 15 * Math.cos(a), fy + 6 * Math.sin(a), 3.8, 0.1, 3, k, 0.8)]); }
    sh.push([16, S.line([[fx - 11, fy + 3], [fx + 9, fy - 2]], 3.6)], [16, S.line([[fx - 9, fy - 2], [fx + 11, fy + 3]], 3.6)]);
    sh.push([14, S.poly([fx - 9, fy], [fx - 7, fy - 14], [fx - 3, fy - 8], [fx, fy - 24], [fx + 4, fy - 9], [fx + 7, fy - 16], [fx + 9, fy])]);
    sh.push([15, S.poly([fx - 6, fy], [fx - 4, fy - 9], [fx - 1, fy - 5], [fx + 1, fy - 17], [fx + 3, fy - 6], [fx + 5, fy - 10], [fx + 6, fy])]);
    sh.push([13, S.poly([fx - 3, fy], [fx - 1.5, fy - 7], [fx + 0.5, fy - 11], [fx + 2.5, fy - 5], [fx + 3, fy])]);
    [[fx - 8, fy - 30], [fx + 6, fy - 34], [fx - 2, fy - 40], [fx + 10, fy - 26], [fx - 12, fy - 22]].forEach(function (p) { sh.push([15, S.circle(p[0], p[1], 1.8)]); });
    // log seats
    function seat(x, y, w) { sh.push([16, S.rect(x, y - 4, x + w, y + 4)], [12, S.ell(x + w, y, 3, 4)], [13, S.ell(x + w, y, 1.6, 2.2)]); }
    seat(52, 190, 18); seat(112, 192, 20);
    // a kettle by the fire
    sh.push([17, S.ell(70, 178, 6, 5)], [17, S.rect(64, 178, 76, 182)], [0, S.ell(70, 172.6, 3.6, 1.6)], [17, S.poly([76, 177], [81, 173], [82, 175], [77, 180])]);
    // bushes along the shore
    [[30, 162], [62, 164], [141, 160], [104, 161]].forEach(function (b, j) {
      sh.push([8, S.blob(b[0] - 5, b[1], 5, 0.12, 4, j, 0.7)], [9, S.blob(b[0] + 3, b[1] - 1, 6, 0.12, 5, j + 1, 0.7)]);
    });
    // grass tufts in two greens
    for (k = 0; k < 14; k++) {
      var gx = 6 + k * 14 + (k % 2) * 4, gy = 172 + (k * 5 % 4) * 7;
      if (Math.abs(gx - fx) < 22 || (gx < 50 && gy < 186) || gx > 140) continue;
      sh.push([18, S.poly([gx - 4, gy + 3], [gx - 2, gy - 3], [gx, gy + 1], [gx + 2, gy - 4], [gx + 4, gy + 3])]);
    }
    // a picnic blanket in checks, with two mugs
    for (i = 0; i < 5; i++) for (k = 0; k < 3; k++) {
      var bx = 150 + i * 5 - k * 2.4, by = 184 + k * 5;
      sh.push([(i + k) % 2 ? 14 : 4, S.poly([bx, by], [bx + 5, by], [bx + 2.6, by + 5], [bx - 2.4, by + 5])]);
    }
    sh.push([12, S.rect(158, 181, 163, 187)], [4, S.ell(160.5, 181, 2.5, 1.2)], [15, S.rect(170, 182, 175, 188)], [4, S.ell(172.5, 182, 2.5, 1.2)]);
    // a backpack
    sh.push([12, S.rect(180, 184, 194, 198)], [11, S.rect(182, 190, 192, 196)], [14, S.poly([180, 184], [194, 184], [192, 190], [182, 190])], [16, S.rect(185, 186, 189, 189)]);
    // lanterns on a string between the tents
    for (k = 0; k < 6; k++) { var lxp = 62 + k * 7, lyp = 150 + 3 * Math.sin(k * 0.9); sh.push([15, S.rect(lxp - 2, lyp, lxp + 2, lyp + 5)], [13, S.rect(lxp - 2.5, lyp - 2, lxp + 2.5, lyp)]); }
    // mushrooms in the grass
    [[20, 194], [42, 196], [141, 196], [79, 197]].forEach(function (m, j) {
      sh.push([5, S.rect(m[0] - 1.6, m[1] - 4, m[0] + 1.6, m[1] + 1)], [j % 2 ? 12 : 14, S.arc(m[0], m[1] - 3.6, 0, 5, 180, 360)], [4, S.circle(m[0] - 1.8, m[1] - 5.6, 1.6, 12)]);
    });
    // fireflies
    var ff = [];
    for (k = 0; ff.length < 40 && k < 6000; k++) {
      var qx = 4 + rnd() * 192, qy = 92 + rnd() * 100, ok2 = !(qy > 116 && qy < 152) && !(Math.abs(qx - fx) < 24 && qy > 140);
      for (i = 0; ok2 && i < ff.length; i++) if (Math.hypot(qx - ff[i][0], qy - ff[i][1]) < 12) ok2 = false;
      if (ok2) ff.push([qx, qy]);
    }
    ff.forEach(function (f) { sh.push([19, S.circle(f[0], f[1], 1.8)]); });
    P.push({ id: 'camp', name: 'Camp Night', w: 200, h: 200, zoom: 16,
      colors: ['#1f2b55', '#2c3f78', '#46609f', '#fff1a8', '#f7f0d4', '#ddd2a6', '#50669a', '#3a4d7c', '#1f4d3d', '#2f6f52', '#2a5d8a', '#4b8cc0', '#f08a3a', '#f5c542', '#d9534f', '#ffb02e', '#8a5a3c', '#8d93a3', '#2f5a3a', '#c8f27a'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
