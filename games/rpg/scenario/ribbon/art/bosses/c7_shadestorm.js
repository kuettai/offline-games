// Pip Ember & Ribbon art: the chapter 7 end boss form 2, the Shade Storm (bosses/c7_shadestorm.js): Varek's Shade broken
// out as a black storm with ember eyes and a crown of fire. Three parts: c7_storm (the body, viewBox 0 0 220 200) and its
// wings c7_wingl, c7_wingr (viewBox 0 0 120 96 each). From the foes mock (art-bosses-b.js shadestorm, stormwing).
// Fix of the mock bug (wings hidden behind the body): the body is now a narrow column (x 46-174, no side lobes), and each
// wing is a light violet sail with a dark rim, its root on the inner edge (toward the body) and its tips spread OUT,
// so in the fight row it reads clearly beside the body. Palette: kit + LOOK.X ember / glow + smoke #2a2440, wing #8f7fd6.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, SMOKE = '#2a2440', CORE = '#3b2f80', WING = '#8f7fd6', RIM = '#4b3f8f';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function over(o, w) {
    var s = '';
    if (o && o.frozen) s += line(w ? 'M20 20 l10 14 M96 18 l-8 16' : 'M60 30 l14 20 M160 26 l-12 22 M110 10 v20', 3.2, P.aqua);
    if (o && o.undone) s += w ? line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) :
      line('M40 100 Q70 86 104 102 M116 96 Q150 110 180 92', 3.4, P.orange) + line('M104 102 l8 -8 M116 96 l-8 8', 2.4);
    return s;
  }
  A.foe.c7_storm = function (o) {
    var s = c(o, SMOKE);
    return K.wrap('0 0 220 200', '<ellipse cx="110" cy="194" rx="50" ry="5" fill="' + N + '" opacity=".2"/>' +
      sh('M110 22 Q74 26 60 44 Q44 64 54 86 Q40 104 60 122 Q58 146 84 156 Q96 176 110 196 Q124 176 136 156 Q162 146 160 122 Q180 104 166 86 Q176 64 160 44 Q146 26 110 22z', s, { ex: 5, tex: 'd2' }) +
      sh('M110 44 Q78 60 80 100 Q86 136 110 146 Q134 136 140 100 Q142 60 110 44z', CORE, { ex: 0, w: 2.6 }) +
      sh('M86 84 L106 92 L88 100z', X.ember, { ex: 0, w: 2 }) + sh('M134 84 L114 92 L132 100z', X.ember, { ex: 0, w: 2 }) +
      circ(94, 92, 2, P.lemon, { ex: 0, w: 0.8 }) + circ(126, 92, 2, P.lemon, { ex: 0, w: 0.8 }) +
      sh('M94 120 Q110 132 126 120 Q120 136 110 136 Q100 136 94 120z', X.ember, { ex: 0, w: 2 }) +
      sh('M78 46 L84 18 L96 36 L110 4 L124 36 L136 18 L142 46z', X.ember, { ex: 2, w: 2 }) + sh('M96 40 L110 16 L124 40z', P.lemon, { ex: 0, w: 1.6 }) +
      line('M64 64 l12 -4 M156 64 l-12 -4 M62 112 l14 -4 M158 112 l-14 -4 M100 170 l10 6 l10 -6', 2.4, X.ember) + over(o, false));
  };
  // A wing pointing left (tips out to x ~4, root on the right edge at x ~116); the right wing is its mirror.
  function wing(o, right) {
    var body = sh('M116 22 Q70 2 6 14 Q30 28 10 42 Q40 46 18 66 Q54 62 44 88 Q76 70 92 84 Q100 62 116 62z', c(o, WING), { ex: 4, w: 2.6 }) +
      sh('M116 30 Q80 20 40 24 Q62 34 46 46 Q72 48 60 66 Q86 58 98 70 Q104 54 116 54z', RIM, { ex: 0, w: 1.6 }) +
      line('M114 26 Q70 14 12 16 M114 34 Q66 40 18 64 M114 46 Q78 64 46 86 M114 56 Q100 66 92 82', 2.6, X.ember) +
      circ(114, 40, 6, SMOKE, { ex: 0, w: 2 }) + circ(14, 16, 2.4, X.glow, { ex: 0, w: 1 }) + circ(18, 64, 2.4, X.glow, { ex: 0, w: 1 }) + circ(46, 86, 2.4, X.glow, { ex: 0, w: 1 });
    return K.wrap('0 0 120 96', (right ? '<g transform="translate(120 0) scale(-1 1)">' + body + '</g>' : body) + over(o, true));
  }
  A.foe.c7_wingl = function (o) { return wing(o, false); };
  A.foe.c7_wingr = function (o) { return wing(o, true); };
})(typeof window !== 'undefined' ? window : globalThis);
