// Pip Ember & Ribbon art: the chapter 3 mid boss, Big Moss (bosses/c3_bigmoss.js), drawn big (viewBox 0 0 220 200).
// From the foes mock (foes/src/art-bosses-a.js, bigmoss): a huge bandit grown over with moss, a tree-trunk club.
// Takes { flash, frozen, undone } (a string 'flash' too: the cut-scene variant). Palette: kit + wood #c98a52, moss #7fc96a.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', MOSS = '#7fc96a';
  function c(o, col) { return o && (o.flash || o === 'flash') ? P.white : col; }
  function state(s, o) {
    var t = '';
    if (o && o.frozen) t += line('M36 36 l18 26 M176 32 l-14 30 M106 10 v26', 4, P.aqua);
    if (o && o.undone) t += line('M10 88 Q56 72 96 92 M124 84 Q166 100 210 80', 4, P.orange) + line('M96 92 l10 -10 M124 84 l-10 10', 3);
    return t ? s.replace(/<\/svg>$/, t + '</svg>') : s;
  }
  A.foe.c3_moss = function (o) {
    var clumps = ''; [[70, 70], [150, 70], [60, 120], [160, 124], [110, 56], [96, 150], [130, 150]].forEach(function (m) { clumps += circ(m[0], m[1], 16, MOSS, { ex: 2, tex: 'd2' }); });
    return state(K.wrap('0 0 220 200', tube('M186 196 L196 40', WOOD, 22) + sh('M180 40 Q176 0 200 2 Q220 6 214 42z', WOOD, { ex: 4, tex: 'h', band: [204, 0, 14, 44] }) + line('M190 14 q8 10 18 2', 2) +
      rect(60, 160, 34, 38, P.stone2, { ex: 3 }) + rect(126, 160, 34, 38, P.stone2, { ex: 3 }) +
      sh('M40 100 Q40 54 110 50 Q180 54 180 100 L172 170 H48z', c(o, P.sand2), { ex: 5, tex: 'h', band: [150, 50, 30, 120] }) + clumps +
      sh('M80 46 Q80 6 110 6 Q140 6 140 46 Q138 70 110 72 Q82 70 80 46z', c(o, P.skin2), { ex: 4, tex: 'h', band: [130, 4, 12, 70] }) +
      sh('M76 26 Q110 -10 144 26 Q130 16 110 16 Q90 16 76 26z', MOSS, { ex: 2, w: 2.4 }) +
      sh('M84 44 Q110 90 136 44 Q130 66 110 70 Q90 66 84 44z', MOSS, { ex: 0, w: 2.2 }) + line('M94 34 h8 M118 34 h8', 3) + circ(98, 38, 2.4, N, { ex: 0 }) + circ(122, 38, 2.4, N, { ex: 0 }) +
      tube('M44 100 L22 150', c(o, P.skin2), 18) + circ(20, 156, 11, P.skin2, { ex: 3 }) + tube('M176 100 L186 90', c(o, P.skin2), 18)), o);
  };
})(typeof window !== 'undefined' ? window : globalThis);
