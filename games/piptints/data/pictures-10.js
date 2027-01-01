// Pip Tints pictures, part 10: Rose Window (a round window of coloured glass in a stone wall).
// Same rules as pictures-1.js. Positions that look random come from a seeded random, so they never change.
// NEVER reorder or remove shapes of a shipped picture: saves keep region numbers (add new ones at the end).
(function (root) {
  'use strict';
  var PT = root.PipTints || (typeof require === 'function' ? require('../logic/piptints.js') : null);
  var S = PT.S, P = root.PipTintsPics || (typeof require === 'function' ? require('./pictures-9.js') : []);

  // 13. Rose Window (Hard, about 880 spots)
  (function () {
    var sh = [], i, k, j, C = 100;
    // colour numbers (index + 1): 1 stone, 2 stone mid, 3 stone dark, 4 navy, 5 blue, 6 sky, 7 teal, 8 green,
    // 9 dark green, 10 gold, 11 amber, 12 red, 13 ruby, 14 purple, 15 violet, 16 pink, 17 white, 18 pale yellow,
    // 19 cream, 20 peach
    sh.push([0, S.rect(0, 0, 200, 200)]);
    // the border: stone tiles all round
    for (k = 0; k < 20; k++) {
      sh.push([k % 2 ? 1 : 2, S.rect(k * 10, 0, k * 10 + 10, 5)], [k % 2 ? 2 : 1, S.rect(k * 10, 195, k * 10 + 10, 200)]);
      if (k && k < 19) sh.push([k % 2 ? 2 : 1, S.rect(0, k * 10, 5, k * 10 + 10)], [k % 2 ? 1 : 2, S.rect(195, k * 10, 200, k * 10 + 10)]);
    }
    // the corners: a trefoil in glass and two leaves
    [[22, 22, 45], [178, 22, 135], [178, 178, 225], [22, 178, 315]].forEach(function (c, q) {
      var a = c[2] * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
      sh.push([18, S.circle(c[0], c[1], 9.5)]);
      for (j = 0; j < 3; j++) { var b = a + (j - 1) * 2.1; sh.push([[11, 4, 13][(j + q) % 3], S.circle(c[0] + 5 * Math.cos(b), c[1] + 5 * Math.sin(b), 4)]); }
      sh.push([19, S.circle(c[0], c[1], 2.4)]);
      sh.push([7, S.leaf(c[0] - 12 * ux + 9 * uy, c[1] - 12 * uy - 9 * ux, c[0] - 3 * ux + 14 * uy, c[1] - 3 * uy - 14 * ux, 5, 0)]);
      sh.push([7, S.leaf(c[0] - 12 * ux - 9 * uy, c[1] - 12 * uy + 9 * ux, c[0] - 3 * ux - 14 * uy, c[1] - 3 * uy + 14 * ux, 5, 0)]);
      sh.push([8, S.circle(c[0] - 16 * ux, c[1] - 16 * uy, 3)]);
    });
    // the window: rings of glass pieces; an eight-point star runs through them
    var rings = [[6, 13, 8], [13, 20, 16], [20, 27, 24], [27, 34, 32], [34, 41, 40], [41, 48, 48], [48, 55, 56], [55, 62, 64], [62, 69, 72], [69, 76, 80], [76, 83, 88], [83, 90, 96], [90, 95, 0]];
    function colour(ri, mid, q) {
      var ph = (((mid + 90) % 45) + 45) % 45 - 22.5, d = Math.abs(ph) / 22.5, alt = q % 2;
      if (ri >= 11) return alt ? 9 : 11;                        // the outer bands: gold and red by turns
      if (d < 0.9 - ri * 0.08) return ri < 3 ? (alt ? 17 : 9) : (ri < 6 ? (alt ? 9 : 10) : (alt ? 11 : 12));   // the star
      if (ri >= 6 && ri <= 8 && d > 0.7) return alt ? 13 : 14;   // violet petals between the arms
      if (ri % 4 === 3) return alt ? 6 : 7;                     // a green ring
      return ri % 2 ? (alt ? 3 : 4) : (alt ? 4 : 5);             // the blue ground
    }
    rings.forEach(function (r, ri) {
      var n = r[2] || 64, off = ri % 2 ? 180 / n : 0;
      if (!r[2]) { for (k = 0; k < n; k++) sh.push([1, S.arc(C, C, r[0], r[1], k * 360 / n - 90, (k + 1) * 360 / n - 90)]); return; }
      for (k = 0; k < n; k++) {
        var a0 = k * 360 / n - 90 + off, a1 = a0 + 360 / n;
        sh.push([colour(ri, (a0 + a1) / 2, k), S.arc(C, C, r[0], r[1], a0, a1)]);
      }
    });
    sh.push([12, S.circle(C, C, 6)], [16, S.star(C, C, 5, 2.6, 8)]);
    // a jewel on every piece of the gold-and-red band
    for (k = 0; k < 96; k++) { var ja = ((k + 0.5) * 360 / 96 - 90 + 180 / 96) * Math.PI / 180; sh.push([k % 2 ? 15 : 5, S.circle(C + 86.5 * Math.cos(ja), C + 86.5 * Math.sin(ja), 2)]); }
    P.push({ id: 'rose', name: 'Rose Window', w: 200, h: 200, zoom: 16,
      colors: ['#e3dbcb', '#c4b8a2', '#9b8d74', '#1f3a78', '#2f5fb3', '#5fa8e0', '#3fb5a8', '#5cb85c', '#2f7f4f', '#f2c14e', '#f08a3a', '#d9453f', '#a8325a', '#7b4fb0', '#a98be0', '#ef8fb0', '#f6f2e6', '#fbe7a0', '#efe3c6', '#f6b26b'],
      shapes: sh });
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipTintsPics = P;
})(typeof window !== 'undefined' ? window : globalThis);
