// Pip Ember & Ribbon art: chapter 6 foes (Thornfield and the Valley Front), front view, viewBox 0 0 120 96. From the
// foes mock (foes/src/art-foes-b.js: ironmaw, thornwasp, siegemole, legionpike, legioncaptain), drawn with RPGArt.
// RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG, the same shape as art/ch1/foes.js.
// Palette: kit colours + wood #c98a52, gold #f2c14e, iron #9aa3c7.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', GOLD = '#f2c14e', IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  // A front-view person fitted into the 120 x 96 foe box (the mock's person()).
  function person(coat, hair, extra, mood) {
    return '<g transform="translate(27 1) scale(.72)">' + K.frontBody(coat, P.skin) + K.frontHead(hair, P.skin, mood || 'flat') + (extra || '') + '</g>';
  }
  // An iron helm over the person's head (person coordinates), with an optional plume.
  function helm(col, plume) {
    return sh('M26 30 C24 10 34 4 45 4 C56 4 66 10 64 30 L58 30 L58 22 H32 V30z', col, { ex: 2, tex: 'h', band: [54, 0, 12, 32] }) + line('M45 4 V22', 1.6) +
      (plume ? sh('M45 4 Q50 -10 66 -8 Q56 0 50 6z', plume, { ex: 2, w: 2 }) : '');
  }
  var F = {};
  // Mask Hound: a war hound in an iron mask, a red scar stripe down its back.
  F.c6_maskhound = function (o) {
    return W(line('M34 78 v14 M50 80 v12 M74 80 v12 M90 78 v14', 4.4) +
      sh('M30 56 Q30 36 60 36 Q96 38 100 58 Q100 82 64 82 Q30 82 30 56z', c(o, P.stone2), { tex: 'h', band: [84, 34, 20, 50] }) +
      sh('M100 50 L116 34 L112 60z', c(o, P.stone2), { ex: 2 }) +
      sh('M6 38 L12 16 L24 26 L36 16 L42 38 Q44 60 24 62 Q6 60 6 38z', c(o, P.stone2), { ex: 3 }) +
      sh('M4 36 h40 v10 h-40z', IRON, { ex: 2, w: 2 }) + sh('M8 46 h32 l-4 14 h-24z', IRON, { ex: 0, w: 2 }) + line('M14 48 v10 M24 48 v12 M34 48 v10', 1.6) +
      circ(8, 41, 1.8, P.lemon, { ex: 0, w: 1 }) + circ(40, 41, 1.8, P.lemon, { ex: 0, w: 1 }) +
      eye(16, 40, 2.6, P.red) + eye(32, 40, 2.6, P.red) + line('M54 40 L86 40', 2.4, P.red));
  };
  // Thorn Wasp: a wasp the size of a dog, glassy wings, a green thorn sting.
  F.c6_wasp = function (o) {
    return W(sh('M56 38 Q30 4 12 16 Q20 36 52 44z', '#eef6f6', { ex: 2, w: 2 }) + sh('M64 38 Q90 4 108 16 Q100 36 68 44z', '#eef6f6', { ex: 2, w: 2 }) +
      line('M26 18 Q40 26 52 40 M94 18 Q80 26 68 40', 1.2) +
      sh('M46 54 Q46 40 60 40 Q74 40 74 54 Q74 80 60 90 Q46 80 46 54z', c(o, P.lemon), { tex: 'h', band: [66, 40, 10, 54] }) +
      line('M47 58 H73 M48 68 H72 M52 78 H68', 3) + sh('M55 86 L60 96 L65 86z', P.lime, { ex: 0, w: 1.8 }) +
      line('M48 50 l-12 10 l-4 10 M72 50 l12 10 l4 10', 2.2) +
      circ(60, 30, 12, c(o, P.lemon), { ex: 2 }) + eye(54, 28, 4, P.red) + eye(66, 28, 4, P.red) + line('M56 18 L50 6 M64 18 L70 6', 2) +
      circ(50, 6, 1.8, N, { ex: 0 }) + circ(70, 6, 1.8, N, { ex: 0 }));
  };
  // Siege Mole: a mole in a miner helmet with a lamp, an iron drill nose, popping out of a dirt mound.
  F.c6_mole = function (o) {
    return W(sh('M10 92 Q30 74 60 76 Q90 74 110 92z', WOOD, { ex: 2 }) + line('M30 86 l4 -2 M84 84 l4 2 M58 84 h4', 1.6) +
      sh('M26 76 Q22 36 60 34 Q98 36 94 76z', c(o, P.violet), { tex: 'h', band: [78, 30, 20, 50] }) +
      sh('M30 40 Q30 14 60 14 Q90 14 90 40z', GOLD, { ex: 3, tex: 'h', band: [76, 12, 14, 30] }) + line('M30 40 H90', 2.4) + circ(60, 24, 6, P.lemon, { ex: 0, w: 2 }) +
      sh('M50 50 L60 74 L70 50z', IRON, { ex: 2, w: 2 }) + line('M53 56 h14 M55 62 h10 M57 68 h6', 1.6) + circ(48, 46, 3, N, { ex: 0 }) + circ(72, 46, 3, N, { ex: 0 }) +
      sh('M20 76 l-6 -8 l8 2 l2 -8 l4 10z', P.cream, { ex: 0, w: 1.8 }) + sh('M100 76 l6 -8 l-8 2 l-2 -8 l-4 10z', P.cream, { ex: 0, w: 1.8 }));
  };
  // Legion Pike: Varek's spear soldier, a plain iron helm and a long pike.
  F.c6_pike = function (o) {
    return W(tube('M98 94 L104 2', WOOD, 4) + sh('M104 2 L98 -14 L110 -12z', IRON, { ex: 2, w: 2 }) +
      person(c(o, P.red), null, helm(IRON) + sh('M30 58 h30 v8 h-30z', IRON, { ex: 0, w: 1.6 })) + circ(96, 62, 5, P.skin, { ex: 0, w: 2 }));
  };
  // Legion Captain (elite): a tall helm with a red plume, gold shoulder plates, a halberd.
  F.c6_captain = function (o) {
    return W(tube('M98 94 L104 4', WOOD, 4) + sh('M104 4 Q90 10 96 26 L104 20z', IRON, { ex: 2, w: 2 }) + sh('M104 4 L116 18 L104 20z', IRON, { ex: 2, w: 2 }) +
      sh('M101 -2 l3 -8 l3 8z', IRON, { ex: 0, w: 1.6 }) +
      person(c(o, P.red), null, sh('M28 30 C26 4 34 -6 45 -6 C56 -6 64 4 62 30 L58 30 L58 22 H32 V30z', IRON, { ex: 2, tex: 'h', band: [54, -6, 12, 36] }) +
        line('M45 -6 V22', 1.6) + sh('M45 -6 Q48 -24 70 -20 Q58 -12 50 -2z', P.red, { ex: 2, w: 2 }) +
        sh('M22 50 L32 48 L30 64 L20 60z', GOLD, { ex: 0, w: 1.6 }) + sh('M68 50 L58 48 L60 64 L70 60z', GOLD, { ex: 0, w: 1.6 }) +
        sh('M32 70 h26 v10 h-26z', GOLD, { ex: 0, w: 1.6 })) + circ(96, 62, 5, P.skin, { ex: 0, w: 2 }));
  };
  // Corporal Tull (the duel): a young camp soldier, a helm too big for him, a blunt practice spear.
  F.c6_tull = function (o) {
    return K.wrap('-4 -6 98 130', tube('M80 124 L84 -2', WOOD, 4) + circ(84, -3, 4, P.cream, { ex: 0, w: 2 }) +
      K.frontBody(c(o, P.red), P.skin) + K.frontHead(null, P.skin, 'flat') +
      sh('M22 32 C18 2 32 -4 45 -4 C58 -4 72 2 68 32 L62 32 Q58 24 45 24 Q32 24 28 32z', IRON, { ex: 2, tex: 'h', band: [58, -4, 12, 36] }) +
      line('M45 -4 V24', 1.6) + sh('M30 62 h30 v10 h-30z', P.sand2, { ex: 0, w: 1.6 }));
  };
  // Shared looks: frozen (ice shards) and undone (a cut rope across), as in ch1.
  function wrapState(f) {
    return function (o) {
      var s = f(o || {});
      var over = '';
      if (o && o.frozen) over += line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua);
      if (o && o.undone) over += line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2);
      return over ? s.replace(/<\/svg>$/, over + '</svg>') : s;
    };
  }
  Object.keys(F).forEach(function (id) { A.foe[id] = wrapState(F[id]); });
})(typeof window !== 'undefined' ? window : globalThis);
