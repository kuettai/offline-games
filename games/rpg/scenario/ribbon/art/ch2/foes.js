// Pip Ember & Ribbon art: chapter 2 foes, front view, viewBox 0 0 120 96. Snapkin, Gullet Gull, Rope Eel and Kelp Creep
// from the foes mock (foes/src/art-foes-a.js); the Tide Crab (elite) is new, in the same hand.
// RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG. undone: a cut rope over the foe (Knots at 0, CONTRACT.md 2).
// Palette: kit colours (graded by art/theme.js) + crab red #d9534a (P.red) + shell cream; nothing else.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  var F = {};
  // Snapkin: a hermit crab living in a teacup
  F.c2_snapkin = function (o) {
    return W(line('M30 70 L16 84 M40 74 L30 90 M80 74 L90 90 M90 70 L104 84', 3) +
      sh('M28 40 h64 l-6 36 q-26 10 -52 0z', c(o, P.white), { tex: 'h', band: [76, 36, 18, 44] }) +
      line('M32 52 h56', 2, P.sky) + circ(60, 62, 5, P.pink, { ex: 0, w: 1.8 }) + tube('M92 48 q14 0 12 14 q-2 10 -12 8', P.white, 4) +
      sh('M8 46 L20 26 L32 40 L22 40 L26 52z', P.red, { ex: 2 }) + sh('M112 46 L100 26 L88 40 L98 40 L94 52z', P.red, { ex: 2 }) +
      sh('M42 40 Q60 22 78 40z', P.red, { ex: 0, w: 2 }) + line('M50 32 l-4 -14 M70 32 l4 -14', 2.2) + eye(46, 16, 4) + eye(74, 16, 4));
  };
  // Gullet Gull: a greedy round gull with a big beak
  F.c2_gull = function (o) {
    return W(line('M50 82 v10 l-6 2 M70 82 v10 l6 2', 3, P.orange) +
      sh('M18 50 L6 36 L30 40z', P.white, { ex: 2 }) + sh('M102 50 L114 36 L90 40z', P.white, { ex: 2 }) +
      sh('M26 52 Q26 20 60 18 Q94 20 94 52 Q94 84 60 84 Q26 84 26 52z', c(o, P.white), { tex: 'h', band: [80, 16, 16, 70] }) +
      sh('M40 46 Q60 40 84 46 Q70 64 60 64 Q50 64 40 46z', P.orange, { ex: 3, w: 2.4 }) + line('M44 50 Q62 54 80 48', 1.8) +
      eye(44, 34, 4.5, P.white) + eye(76, 34, 4.5, P.white) + line('M38 26 l12 4 M82 26 l-12 4', 2.4) + line('M40 72 q20 6 40 0', 1.6, P.sky));
  };
  // Rope Eel: an eel knotted in an old fishing rope
  F.c2_ropeeel = function (o) {
    return W(tube('M12 84 Q30 40 60 62 Q90 84 100 40 Q106 18 86 14', N, 22) + tube('M12 84 Q30 40 60 62 Q90 84 100 40 Q106 18 86 14', c(o, P.violet), 15) +
      tube('M22 50 Q50 96 82 50', P.sand, 6) + line('M26 56 l4 -4 M36 72 l4 -4 M48 82 l4 -4 M64 80 l4 -4 M76 64 l4 -4', 1.6) +
      sh('M62 8 Q86 2 96 16 Q86 30 62 22z', c(o, P.violet), { ex: 3, w: 2.4 }) + eye(80, 13, 4) +
      sh('M64 18 l6 4 l4 -4 l4 4', P.white, { ex: 0, w: 1.6 }));
  };
  // Kelp Creep: a walking heap of seaweed with one eye
  F.c2_kelp = function (o) {
    return W(sh('M14 90 Q20 40 40 30 Q50 6 60 26 Q72 4 82 30 Q104 40 106 90z', c(o, P.mint), { tex: 'h', band: [86, 20, 24, 72] }) +
      line('M30 86 q-6 -22 6 -40 M90 86 q6 -24 -6 -42 M60 90 q-4 -20 4 -34', 2.2) +
      circ(60, 52, 13, P.white, { ex: 3 }) + circ(62, 52, 5, N, { ex: 0 }) + circ(64, 50, 1.6, P.white, { ex: 0, w: 0 }) +
      sh('M26 32 q-12 -10 -6 -24 q10 8 10 22z', P.lime, { ex: 0, w: 2 }) + sh('M94 30 q12 -12 6 -26 q-10 10 -10 24z', P.lime, { ex: 0, w: 2 }));
  };
  // Tide Crab (elite): a big red crab, one claw much bigger, barnacles on its shell
  F.c2_tidecrab = function (o) {
    return W(line('M30 66 L12 84 M38 72 L26 92 M82 72 L94 92 M90 66 L108 84', 3.4) +
      sh('M20 56 Q22 28 60 26 Q98 28 100 56 Q94 76 60 76 Q26 76 20 56z', c(o, P.red), { tex: 'h', band: [84, 24, 22, 54] }) +
      line('M34 44 q26 -12 52 0', 2) + circ(40, 36, 4, P.cream, { ex: 0, w: 1.6 }) + circ(78, 34, 3, P.cream, { ex: 0, w: 1.6 }) + circ(70, 30, 2.4, P.cream, { ex: 0, w: 1.4 }) +
      tube('M24 50 L10 34', c(o, P.red), 7) + sh('M2 18 Q14 6 24 18 L16 26 L22 32 Q8 36 2 18z', c(o, P.red), { ex: 3 }) +
      tube('M96 50 L106 40', c(o, P.red), 6) + sh('M100 28 Q114 24 116 36 L108 40 L114 46 Q102 48 100 28z', c(o, P.red), { ex: 2 }) +
      line('M48 26 v-12 M72 26 v-12', 2.4) + eye(48, 12, 4.5, P.white) + eye(72, 12, 4.5, P.white) + line('M50 62 q10 6 20 0', 2));
  };
  // Shared looks: frozen (ice shards) and undone (a cut rope across). Applied round every drawer.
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
