// Pip Ember & Ribbon art: chapter 4 foes, front view, viewBox 0 0 120 96. From the foes mock (foes/src/art-foes-b.js,
// ch 4: Legion Pike, Briar Hog, Gloom Wisp, Root Snare, Shrine Lion), plus the Legion Sergeant and Captain Orla (new,
// kit people). RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG, the same state overlays as art/ch1/foes.js.
// Palette: kit colours + wood #c98a52, iron #9aa3c7.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  function person(coat, hair, extra, mood) {   // a front-view kit person fitted into the 120 x 96 foe box
    return '<g transform="translate(27 1) scale(.72)">' + K.frontBody(coat, P.skin) + K.frontHead(hair, P.skin, mood || 'flat') + (extra || '') + '</g>';
  }
  function helm(col, plume) {
    return sh('M26 30 C24 10 34 4 45 4 C56 4 66 10 64 30 L58 30 L58 22 H32 V30z', col, { ex: 2, tex: 'h', band: [54, 0, 12, 32] }) + line('M45 4 V22', 1.6) +
      (plume ? sh('M45 4 Q50 -10 66 -8 Q56 0 50 6z', plume, { ex: 2, w: 2 }) : '');
  }
  var F = {};
  F.c4_pike = function (o) {
    return W(tube('M98 94 L104 2', WOOD, 4) + sh('M104 2 L98 -14 L110 -12z', IRON, { ex: 2, w: 2 }) + person(c(o, P.red), null, helm(IRON)) + circ(96, 62, 5, P.skin, { ex: 0, w: 2 }));
  };
  F.c4_sergeant = function (o) {
    return W(tube('M100 94 L104 0', WOOD, 5) + sh('M104 0 Q88 -6 92 14 L104 10 L116 16 Q120 -6 104 0z', IRON, { ex: 2, w: 2 }) +
      person(c(o, P.red), null, helm(IRON, P.red) + sh('M28 60 h34 v12 h-34z', P.lemon, { ex: 0, w: 1.6 })) + circ(98, 62, 5, P.skin, { ex: 0, w: 2 }));
  };
  F.c4_orla = function (o) {
    return W(tube('M98 92 L108 20', P.stone2, 4) + person(c(o, P.sky), '#5a3a2a', helm(IRON)) + circ(98, 62, 5, P.skin, { ex: 0, w: 2 }));
  };
  F.c4_hog = function (o) {
    return W(line('M34 76 v14 M50 80 v12 M74 80 v12 M90 76 v14', 4.4) +
      sh('M20 58 Q22 30 60 28 Q100 30 102 58 Q100 82 60 82 Q20 82 20 58z', c(o, WOOD), { tex: 'h', band: [84, 26, 20, 60] }) +
      sh('M30 34 L36 14 L44 30 L52 8 L60 28 L70 8 L76 30 L86 14 L92 34z', P.lime, { ex: 2, w: 2 }) +
      sh('M42 54 Q60 44 78 54 L74 72 H46z', P.pink, { ex: 0, w: 2 }) + circ(54, 62, 2.6, N, { ex: 0 }) + circ(66, 62, 2.6, N, { ex: 0 }) +
      sh('M40 70 Q32 66 30 56 Q38 62 44 64z', P.white, { ex: 0, w: 1.8 }) + sh('M80 70 Q88 66 90 56 Q82 62 76 64z', P.white, { ex: 0, w: 1.8 }) +
      eye(44, 44, 4, P.red) + eye(76, 44, 4, P.red));
  };
  F.c4_wisp = function (o) {
    return W(sh('M60 88 Q26 86 30 56 Q32 36 50 26 Q46 42 58 40 Q54 18 72 4 Q70 26 84 36 Q96 50 90 66 Q86 86 60 88z', c(o, P.violet), { tex: 'd2' }) +
      sh('M60 80 Q42 78 44 62 Q46 50 56 46 Q56 56 64 54 Q76 58 76 68 Q74 80 60 80z', P.peri, { ex: 0, w: 2 }) +
      sh('M48 60 q4 -6 8 0', P.white, { ex: 0, w: 2 }) + sh('M64 60 q4 -6 8 0', P.white, { ex: 0, w: 2 }) +
      circ(52, 61, 2, N, { ex: 0 }) + circ(68, 61, 2, N, { ex: 0 }) + line('M56 72 q4 -3 8 0', 2) + line('M47 54 l8 3 M73 54 l-8 3', 2));
  };
  F.c4_snare = function (o) {
    return W(tube('M10 90 Q20 70 34 76', WOOD, 6) + tube('M110 90 Q100 70 86 76', WOOD, 6) + tube('M60 92 V80', WOOD, 6) +
      sh('M24 76 Q14 40 40 26 Q60 14 80 26 Q106 40 96 76z', c(o, WOOD), { tex: 'h', band: [84, 20, 16, 60] }) +
      tube('M30 30 Q20 12 32 2', WOOD, 5) + tube('M88 30 Q100 12 88 2', WOOD, 5) + sh('M84 6 q8 -8 16 -2 q-6 8 -16 2z', P.lime, { ex: 0, w: 2 }) +
      sh('M38 50 Q60 36 82 50 Q78 72 60 74 Q42 72 38 50z', N, { ex: 0 }) +
      sh('M42 52 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8z', P.cream, { ex: 0, w: 1.6 }) + eye(46, 38, 3.4, P.lime) + eye(74, 38, 3.4, P.lime));
  };
  F.c4_lion = function (o) {
    var mane = '';
    for (var i = 0; i < 9; i++) { var a = Math.PI * (0.9 + i * 0.15); mane += circ(Math.round(60 + Math.cos(a) * 34), Math.round(40 + Math.sin(a) * 30), 11, P.stone2, { ex: 2 }); }
    return W(rect(22, 80, 76, 14, P.stone2, { ex: 3, tex: 'h', band: [82, 80, 16, 14] }) + mane +
      sh('M34 44 Q34 18 60 18 Q86 18 86 44 Q86 72 60 78 Q34 72 34 44z', c(o, P.stone), { tex: 'h', band: [74, 16, 14, 64] }) +
      sh('M44 56 Q60 50 76 56 Q72 70 60 72 Q48 70 44 56z', P.red, { ex: 0, w: 2 }) + line('M48 58 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6', 1.8) +
      eye(48, 40, 5, P.lemon) + eye(72, 40, 5, P.lemon) + line('M40 30 l10 4 M80 30 l-10 4', 2.6) + circ(60, 48, 4, N, { ex: 0 }) +
      line('M22 20 q6 -6 10 2 M92 14 q6 -2 6 6', 2.6, P.lime));
  };
  // Shared looks: frozen (ice shards) and undone (a cut rope across), as art/ch1/foes.js. Applied round every drawer.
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
