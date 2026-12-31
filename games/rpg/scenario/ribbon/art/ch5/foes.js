// Pip Ember & Ribbon art: chapter 5 foes, front view, viewBox 0 0 120 96. From the foes mock (foes/src/art-foes-b.js ch 5:
// Prop Puppet, Chorus Shade, Gilded Guard; art-foes-a.js: Footlight Imp, Bongle), plus the Gilded Captain (new, a kit
// person in gold plate). RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG, the same overlays as art/ch1/foes.js.
// Palette: kit colours + wood #c98a52, gold #f2c14e, shade #4b3f8f.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', GOLD = '#f2c14e', SHADE = '#4b3f8f';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  function person(coat, hair, extra) { return '<g transform="translate(27 1) scale(.72)">' + K.frontBody(coat, P.skin) + K.frontHead(hair, P.skin, 'flat') + (extra || '') + '</g>'; }
  function helm(col, plume) {
    return sh('M26 30 C24 10 34 4 45 4 C56 4 66 10 64 30 L58 30 L58 22 H32 V30z', col, { ex: 2, tex: 'h', band: [54, 0, 12, 32] }) + line('M45 4 V22', 1.6) +
      (plume ? sh('M45 4 Q50 -10 66 -8 Q56 0 50 6z', plume, { ex: 2, w: 2 }) : '');
  }
  var F = {};
  F.c5_prop = function (o) {
    return W(line('M40 -2 V22 M80 -2 V22 M60 -2 V10 M24 -2 V46 M96 -2 V46', 1.2) + rect(30, -6, 60, 6, WOOD, { ex: 2, w: 2 }) +
      tube('M44 44 L24 48', c(o, WOOD), 6) + tube('M76 44 L96 48', c(o, WOOD), 6) + tube('M50 72 L44 92', c(o, WOOD), 6) + tube('M70 72 L78 92', c(o, WOOD), 6) +
      sh('M42 38 h36 l-4 36 h-28z', P.sky, { tex: 'h', band: [66, 36, 12, 40] }) + line('M60 40 V72', 1.4) +
      sh('M44 22 Q44 8 60 8 Q76 8 76 22 Q76 36 60 38 Q44 36 44 22z', c(o, WOOD), { tex: 'h', band: [70, 6, 8, 34] }) +
      circ(52, 22, 4, P.white, { ex: 0, w: 1.8 }) + circ(68, 22, 4, P.white, { ex: 0, w: 1.8 }) + circ(52, 22, 1.6, N, { ex: 0 }) + circ(68, 22, 1.6, N, { ex: 0 }) +
      circ(48, 30, 2.6, P.pink, { ex: 0, w: 0 }) + circ(72, 30, 2.6, P.pink, { ex: 0, w: 0 }) + line('M54 32 h12 M54 32 v4 M66 32 v4', 1.6));
  };
  F.c5_chorus = function (o) {
    var dots = ''; [[48, 54], [66, 60], [56, 70], [72, 76], [44, 80]].forEach(function (d) { dots += circ(d[0], d[1], 2, P.lemon, { ex: 0, w: 1 }); });
    return W(sh('M60 40 L92 92 H28z', c(o, SHADE), { ex: 3, tex: 'd2' }) + dots + tube('M50 44 L20 22', SHADE, 6) + tube('M70 44 L100 22', SHADE, 6) +
      sh('M48 30 Q48 8 60 8 Q72 8 72 30 Q70 42 60 42 Q50 42 48 30z', c(o, SHADE), { ex: 2 }) +
      sh('M46 20 h28 l-2 8 h-24z', P.white, { ex: 0, w: 1.8 }) + circ(54, 24, 2, N, { ex: 0 }) + circ(66, 24, 2, N, { ex: 0 }) +
      sh('M54 2 Q60 -10 66 2 Q60 6 54 2z', P.pink, { ex: 0, w: 1.6 }));
  };
  F.c5_imp = function (o) {
    return W(line('M50 80 l-6 12 M70 80 l6 12', 3) + tube('M38 56 L20 44', P.red, 6) + tube('M82 56 L100 44', P.red, 6) +
      sh('M40 46 h40 l-4 36 h-32z', c(o, P.red), { tex: 'h', band: [70, 44, 12, 40] }) +
      sh('M42 46 Q40 22 60 20 Q80 22 78 46z', P.cream, { ex: 3, tex: 'h', band: [70, 18, 10, 30] }) +
      tube('M60 20 v-6', N, 3) + sh('M60 14 Q50 4 60 -6 Q70 4 60 14z', P.lemon, { ex: 0, w: 2 }) + sh('M60 12 Q56 6 60 0 Q64 6 60 12z', P.orange, { ex: 0, w: 1.4 }) +
      eye(52, 34, 3.5, P.white) + eye(68, 34, 3.5, P.white) + line('M52 41 q8 4 16 0', 2));
  };
  F.c5_bongle = function (o) {
    return W(line('M44 82 l-6 12 M76 82 l6 12', 3.4) + tube('M24 46 L8 30', P.skin, 4) + tube('M96 46 L112 30', P.skin, 4) +
      circ(8, 28, 4, P.white, { ex: 0 }) + circ(112, 28, 4, P.white, { ex: 0 }) +
      sh('M24 30 h72 v48 q-36 10 -72 0z', c(o, P.red), { tex: 'h', band: [82, 28, 16, 60] }) + line('M24 34 L40 74 L60 34 L80 74 L96 34', 2.2, P.lemon) +
      '<ellipse cx="60" cy="30" rx="36" ry="9" fill="' + P.cream + '" stroke="' + N + '" stroke-width="2.6"/>' + eye(48, 30, 3.6, N) + eye(72, 30, 3.6, N));
  };
  F.c5_guard = function (o) {
    return W(tube('M98 94 L102 8', WOOD, 4) + sh('M102 8 Q86 0 92 20 L102 16 L112 22 Q118 2 102 8z', GOLD, { ex: 2, w: 2 }) +
      person(c(o, GOLD), null, helm(GOLD, P.pink) + sh('M30 60 h30 v14 h-30z', P.white, { ex: 0, w: 1.6 })));
  };
  F.c5_captain = function (o) {
    return W(tube('M100 94 L104 0', WOOD, 5) + sh('M104 0 Q86 -6 92 16 L104 12 L116 18 Q122 -6 104 0z', GOLD, { ex: 2, w: 2 }) +
      person(c(o, GOLD), null, helm(GOLD, P.violet) + sh('M24 56 h42 v18 h-42z', P.violet, { ex: 0, w: 1.6 }) + circ(45, 64, 5, P.lemon, { ex: 0, w: 1.4 })));
  };
  function wrapState(f) {
    return function (o) {
      var s = f(o || {}), over = '';
      if (o && o.frozen) over += line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua);
      if (o && o.undone) over += line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2);
      return over ? s.replace(/<\/svg>$/, over + '</svg>') : s;
    };
  }
  Object.keys(F).forEach(function (id) { A.foe[id] = wrapState(F[id]); });
})(typeof window !== 'undefined' ? window : globalThis);
