// Pip Tints pictures, part 1: Red Apple, Sail Away, Nap Time. Our own drawings, made of the shape helpers in
// logic/piptints.js (PipTints.S). Each shape is [colour index, polygon]; shapes are painted in order, bottom first.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || [];

  // An apple: a circle with a dip at the top and a little one at the bottom.
  function apple(cx, cy, R) {
    var p = [], n = 64;
    for (var i = 0; i < n; i++) {
      var t = 2 * Math.PI * i / n, top = t - 1.5 * Math.PI, bot = t - 0.5 * Math.PI;
      var r = R * (1 - 0.2 * Math.exp(-top * top / 0.06) - 0.05 * Math.exp(-bot * bot / 0.05));
      p.push([cx + r * Math.cos(t) * 1.04, cy + r * Math.sin(t)]);
    }
    return p;
  }
  function cloud(sh, c, x, y, s) {
    sh.push([c, S.ell(x - 14 * s, y + 3 * s, 11 * s, 8 * s)], [c, S.ell(x, y - 3 * s, 14 * s, 11 * s)], [c, S.ell(x + 15 * s, y + 3 * s, 10 * s, 7 * s)]);
  }

  // 1. Red Apple (Easy)
  (function () {
    var sh = [];
    sh.push([0, S.rect(0, 0, 200, 200)]);
    sh.push([2, S.circle(162, 36, 18)]);
    cloud(sh, 1, 45, 40, 1);
    cloud(sh, 1, 30, 96, 0.7);
    sh.push([8, S.rect(0, 136, 200, 158)], [7, S.rect(0, 158, 200, 163)], [8, S.rect(0, 163, 200, 183)], [7, S.rect(0, 183, 200, 188)], [8, S.rect(0, 188, 200, 200)]);
    sh.push([7, S.ell(102, 146, 54, 8)]);
    sh.push([4, apple(102, 102, 46)]);
    sh.push([3, S.move(apple(96, 99, 40), 0, 0)]);
    sh.push([5, S.ell(78, 88, 8, 14, 25)]);
    sh.push([7, S.line([[100, 66], [101, 56], [105, 44]], 5)]);
    sh.push([6, S.leaf(106, 52, 140, 38, 15, -3)]);
    P.push({ id: 'apple', name: 'Red Apple', w: 200, h: 200,
      colors: ['#a9d8f2', '#fbfaf4', '#ffd257', '#e8453c', '#b32a2c', '#f7a59a', '#69b84a', '#8a5a36', '#e2b878'], shapes: sh });
  })();

  // 2. Sail Away (Easy)
  (function () {
    var sh = [], a;
    sh.push([0, S.rect(0, 0, 200, 200)], [1, S.rect(0, 72, 200, 200)]);
    sh.push([2, S.circle(156, 42, 17)]);
    for (a = 0; a < 360; a += 45) sh.push([2, S.arc(156, 42, 22, 29, a - 7, a + 7)]);
    cloud(sh, 3, 42, 32, 0.9);
    cloud(sh, 3, 178, 90, 0.6);
    sh.push([4, S.wave(0, 200, 120, 2.5, 50, 0, 200)], [5, S.wave(0, 200, 138, 3, 45, 0.3, 200)],
      [4, S.wave(0, 200, 157, 3, 40, 0.6, 200)], [5, S.wave(0, 200, 177, 3, 36, 0.1, 200)]);
    sh.push([10, S.ell(97, 150, 58, 3.5)]);
    sh.push([6, S.poly([44, 126], [152, 126], [134, 150], [62, 150])]);
    sh.push([7, S.poly([48, 131], [148, 131], [145, 136], [51, 136])]);
    sh.push([10, S.circle(76, 143, 3)], [10, S.circle(98, 143, 3)], [10, S.circle(120, 143, 3)]);
    sh.push([8, S.rect(96, 30, 100, 126)]);
    sh.push([7, S.poly([101, 42], [101, 122], [148, 122])]);
    sh.push([2, S.poly([101, 88], [126.9, 88], [132.8, 98], [101, 98])]);
    sh.push([6, S.poly([101, 106], [137.5, 106], [142.1, 114], [101, 114])]);
    sh.push([7, S.poly([95, 48], [95, 122], [57, 122])]);
    sh.push([2, S.poly([95, 98], [69.3, 98], [65.2, 106], [95, 106])]);
    sh.push([6, S.poly([100, 30], [100, 41], [116, 35.5])]);
    [[22, 84, 1], [40, 96, 0.8], [62, 80, 0.7]].forEach(function (g) {
      var s = g[2]; sh.push([9, S.line([[g[0] - 8 * s, g[1] + 2 * s], [g[0] - 4 * s, g[1] - 2 * s], [g[0], g[1] + 1 * s], [g[0] + 4 * s, g[1] - 2 * s], [g[0] + 8 * s, g[1] + 2 * s]], 2.2)]);
    });
    P.push({ id: 'boat', name: 'Sail Away', w: 200, h: 200,
      colors: ['#8ccbef', '#c4e6f7', '#ffcf4d', '#fbfaf4', '#2f7fb8', '#5aa9dc', '#d9483b', '#fdf3dc', '#7a4f2d', '#5b6470', '#e3f4fb'], shapes: sh });
  })();

  // 3. Nap Time (Medium): a cat asleep on a cushion under a night window.
  (function () {
    var sh = [], y, i;
    sh.push([0, S.rect(0, 0, 200, 200)]);
    for (y = 22; y <= 132; y += 22) { sh.push([1, S.circle(13, y, 4.5)]); sh.push([1, S.circle(187, y, 4.5)]); }
    sh.push([2, S.rect(52, 15, 148, 98)]);
    sh.push([3, S.rect(57, 20, 98, 55)], [3, S.rect(102, 20, 143, 55)], [3, S.rect(57, 59, 98, 93)], [3, S.rect(102, 59, 143, 93)]);
    sh.push([4, S.circle(78, 37, 10)], [3, S.circle(83, 33, 8.5)]);
    sh.push([4, S.star(124, 33, 5, 2.2, 5)], [4, S.star(132, 46, 3.5, 1.6, 5)], [4, S.star(118, 76, 4, 1.8, 5)], [4, S.star(70, 80, 3.5, 1.6, 5)]);
    // curtains: three folds a side, wider at the bottom
    for (i = 0; i < 3; i++) {
      var c = i % 2 ? 6 : 5;
      sh.push([c, S.poly([36 + i * 9, 10], [45 + i * 9, 10], [36 + i * 7 - 3, 108], [26 + i * 7 - 3, 108])]);
      sh.push([c, S.flip(S.poly([36 + i * 9, 10], [45 + i * 9, 10], [36 + i * 7 - 3, 108], [26 + i * 7 - 3, 108]), 100)]);
    }
    sh.push([12, S.rect(28, 7, 172, 11)]);
    sh.push([7, S.rect(0, 150, 200, 200)], [2, S.rect(0, 146, 200, 152)]);
    sh.push([3, S.ell(96, 180, 86, 16)], [8, S.ell(96, 180, 68, 11)], [3, S.ell(96, 180, 44, 6)]);
    // plant
    sh.push([13, S.leaf(172, 156, 160, 122, 9, 2)], [13, S.leaf(172, 156, 186, 124, 9, -2)], [13, S.leaf(172, 156, 172, 116, 8, 0)],
      [13, S.leaf(172, 156, 150, 140, 7, 2)], [13, S.leaf(172, 156, 195, 141, 7, -2)]);
    sh.push([14, S.poly([157, 190], [187, 190], [191, 160], [153, 160])], [6, S.rect(150, 154, 194, 161)]);
    // cushion
    sh.push([6, S.ell(100, 156, 56, 13)], [5, S.ell(100, 152, 50, 10)]);
    // cat: tail, body, stripes, ears, head, face
    sh.push([9, S.line([[134, 146], [146, 150], [154, 144], [156, 134], [151, 126]], 7)]);
    sh.push([2, S.circle(151, 126, 4)]);
    sh.push([9, S.ell(102, 133, 38, 19)]);
    sh.push([10, S.leaf(88, 115, 92, 134, 6)], [10, S.leaf(101, 114, 104, 135, 6)], [10, S.leaf(114, 115, 116, 134, 6)]);
    sh.push([9, S.poly([51, 122], [54, 101], [66, 113])], [9, S.poly([67, 113], [79, 102], [81, 122])]);
    sh.push([11, S.poly([55, 117], [56, 106], [63, 113])], [11, S.poly([70, 113], [77, 107], [78, 117])]);
    sh.push([9, S.ell(66, 128, 18, 16)]);
    sh.push([12, S.arc(59, 127, 3, 4.5, 20, 160)], [12, S.arc(73, 127, 3, 4.5, 20, 160)]);
    sh.push([11, S.poly([63, 133], [69, 133], [66, 137])]);
    sh.push([2, S.ell(54, 144, 8, 4.5)], [2, S.ell(76, 146, 8, 4.5)]);
    // Zz
    [[84, 92, 1], [93, 78, 1.3], [104, 62, 1.6]].forEach(function (z) {
      var s = z[2] * 4; sh.push([12, S.line([[z[0], z[1]], [z[0] + s, z[1]], [z[0], z[1] + s], [z[0] + s, z[1] + s]], 1.6)]);
    });
    P.push({ id: 'cat', name: 'Nap Time', w: 200, h: 200,
      colors: ['#f6e7c8', '#efc690', '#fbfaf4', '#3b4a7a', '#ffe08a', '#e0726a', '#c4544e', '#c9905a', '#7fb2d6', '#f2a03d', '#c96f1f', '#f6b3b0', '#3a3030', '#5aa457', '#c8643b'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
