// Pip Ember & Ribbon art: the optional boss Grandmother Shoal (bosses/c7_shoal.js), drawn big (viewBox 0 0 220 200):
// an old turtle as big as an island, a reef of coral and weed on her shell, sea at her feet. From the foes mock
// (art-bosses-b.js shoal). Palette: kit + LOOK.X sea + shell #6fbf8f, skin #a8d8b0.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, SHELL = '#6fbf8f', HIDE = '#a8d8b0';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2.4 }) + circ(x, y, r * 0.4, N, { ex: 0, w: 1 }); }
  A.foe.c7_shoalf = function (o) {
    var coral = tube('M70 50 Q66 30 76 18', P.pink, 6) + tube('M72 34 Q60 30 58 20', P.pink, 5) + tube('M140 48 Q146 26 136 14', P.orange, 6) +
      circ(110, 30, 10, P.lime, { ex: 2, tex: 'd2' }) + tube('M168 70 Q176 54 170 42', X.leaf, 4) + circ(92, 40, 4, P.white, { ex: 0, w: 1.4 });
    var over = '';
    if (o && o.frozen) over += line('M40 30 l14 20 M180 26 l-12 22 M110 10 v20', 3.4, P.aqua);
    if (o && o.undone) over += line('M10 100 Q60 86 104 102 M116 96 Q160 110 210 92', 3.4, P.orange) + line('M104 102 l8 -8 M116 96 l-8 8', 2.4);
    return K.wrap('0 0 220 200', sh('M0 182 Q50 170 110 180 Q170 190 220 176 V200 H0z', X.sea, { ex: 0, w: 2.4 }) + coral +
      sh('M20 150 Q24 50 110 44 Q196 50 200 150z', c(o, SHELL), { ex: 5, tex: 'h', band: [170, 44, 30, 110] }) +
      line('M50 150 L64 90 L110 70 L156 90 L170 150 M64 90 L110 110 L156 90 M110 110 V150', 2.6) +
      sh('M4 150 Q0 120 30 118 Q60 118 58 146 Q56 170 30 172 Q6 170 4 150z', c(o, HIDE), { ex: 4, tex: 'h', band: [44, 118, 14, 54] }) +
      eye(20, 138, 6, P.white) + eye(42, 138, 6, P.white) + line('M14 128 l10 2 M48 128 l-10 2', 2.4) + line('M22 158 q10 6 20 0', 2.4) +
      line('M12 146 q-6 -2 -8 2 M50 146 q6 -2 8 2', 1.4) +
      sh('M196 150 l20 10 l-20 6z', SHELL, { ex: 2 }) + sh('M60 150 q-6 26 10 30 h20 q6 -20 -6 -30z', c(o, HIDE), { ex: 3 }) +
      sh('M150 150 q-6 26 10 30 h20 q6 -20 -6 -30z', c(o, HIDE), { ex: 3 }) + line('M14 164 q-10 8 -4 20 M46 166 q10 10 4 22', 2, P.white) + over);
  };
})(typeof window !== 'undefined' ? window : globalThis);
