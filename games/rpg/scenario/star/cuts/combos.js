// Pip Star Crew cut-scenes: one manga burst per combo, id 'combo_<combo id>' (ui/cuts.js plays it on unlock and,
// with "Combo scenes: Always", on every use). Same timing for all; the panels differ (art/cuts.js A.cutCombos).
// Shots, 3.8 s: panel 1 slams, first hero's tech (0.15-1.0) | panel 2 slams, second hero's tech (1.0-1.85) |
// panel 3 slams, the foe takes it, then the sound word stamps across (1.85-3.8). Slams on 3 drawings, shakes on ones.
(function (root) {
  'use strict';
  var rnd = root.RPGCut.rnd, A = root.RPGStarArt;
  // falling ice flakes in the bottom panel: white crosses, from a fixed seed (frost combos)
  root.RPGCut.fx.flakes = function (g, e, t) {
    g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = 'round';
    for (var i = 0; i < e.n; i++) {
      var age = t - e.from - rnd(i) * 0.8; if (age < 0) continue;
      var x = rnd(i + 3) * 390 + Math.sin(age * 3 + i) * 10, y = 430 + ((rnd(i + 5) * 260 + age * 120) % 260), r = 4 + rnd(i + 8) * 5;
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    }
  };
  function slam(t) { return [[0, { o: 0 }], [t, { o: 1, sx: 1.2, sy: 1.2 }], [t + 1 / 12, { sx: 0.97, sy: 0.97 }], [t + 2 / 12, { sx: 1, sy: 1 }]]; }
  var NAME = { kip: 'Kip', oda: 'Oda', bex: 'Bex', lumo: 'Lumo', rook: 'Rook-7' }, TECH = { frost: 'Frost', ward: 'Ward', snap: 'Snap', charge: 'Charge', gust: 'Gust', spark: 'Spark', clang: 'Clang', scan: 'Scan', overload: 'Overload', cannon: 'Cannon', lull: 'Lull', mendall: 'Mend All', song: 'Song' };   // rook + ch4 techs: integrate-ch4
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  Object.keys(A.cutCombos).forEach(function (c) {
    var M = A.cutCombos[c], ice = M.tech.indexOf('frost') >= 0;
    R['combo_' + c] = {
      id: 'combo_' + c, style: 'anime', w: 390, h: 693, len: 3.8, out: 0.33, stills: [3.0],
      aria: 'Combo: ' + NAME[M.h[0]] + '\'s ' + TECH[M.tech[0]] + ' and ' + NAME[M.h[1]] + '\'s ' + TECH[M.tech[1]] + ' hit together. ' + M.word,
      cam: [[0, 195, 346.5, 1]],
      shake: [[0.15, 0.17, 3], [1.0, 0.17, 3], [1.85, 0.25, 3], [2.2, 0.17, 2]],
      layers: [
        { id: 'paper', flat: 1, art: 'cut.mgPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
        { id: 'p1', art: 'cut.mg1:' + c, screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 127, keys: slam(0.15) },
        { id: 'p2', art: 'cut.mg2:' + c, screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 330, keys: slam(1.0) },
        { id: 'p3', art: 'cut.mg3:' + c, screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 560, keys: slam(1.85) },
        ice ? { id: 'fx', fx: [{ type: 'flakes', from: 1.9, to: 3.8, n: 16, still: 3.0 }] } :
          { id: 'fx', fx: [{ type: 'lines', from: 1.9, to: 3.5, x: 195, y: 560, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffffff', still: 3.0 }] },
        { id: 'sfx', art: 'cut.mgWord:' + c, screen: 1, x: 15, y: 560, w: 360, h: 110, ox: 180, oy: 55,
          keys: [[0, { o: 0 }], [2.2, { o: 1, sx: 1.5, sy: 1.5, r: -8 }], [2.2 + 1 / 12, { sx: 0.95, sy: 0.95, r: -6 }], [2.2 + 2 / 12, { sx: 1, sy: 1, r: -7 }],
            [2.75, { r: -6 }], [2.9, { r: -7 }], [3.25, { r: -6 }]] }
      ]
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
