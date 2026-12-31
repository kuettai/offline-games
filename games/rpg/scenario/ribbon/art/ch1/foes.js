// Pip Ember & Ribbon art: chapter 1 foes, front view, viewBox 0 0 120 96. From the foes mock (foes/src/art-foes-a.js),
// drawn with RPGArt (kit.js); colours are the kit names, so art/theme.js gives them the dusk look.
// RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG. undone: a cut rope over the foe (Knots at 0, CONTRACT.md 2).
// Palette: kit colours + ash grey #8d8aa6 + coal #3b3760.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var ASH = '#8d8aa6', COAL = '#3b3760';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  var F = {};
  F.c1_mite = function (o) {
    return W(line('M30 70 L16 86 M40 74 L34 90 M80 74 L86 90 M90 70 L104 86', 3) +
      sh('M20 60 Q22 30 60 28 Q98 30 100 60 Q96 80 60 80 Q24 80 20 60z', c(o, ASH), { tex: 'h', band: [80, 24, 24, 60] }) +
      sh('M38 44 Q60 30 82 44 Q76 56 60 56 Q44 56 38 44z', P.orange, { ex: 0, w: 2 }) + line('M48 44 l6 6 M64 40 l4 8 M74 46 l-4 6', 2, P.red) +
      eye(44, 64, 5) + eye(76, 64, 5) + line('M54 72 h12', 2));
  };
  F.c1_pup = function (o) {
    return W(line('M34 78 v12 M50 80 v12 M72 80 v12 M88 78 v12', 4) +
      sh('M100 54 L114 40 L110 62z', c(o, COAL), { ex: 2 }) +
      sh('M24 56 Q26 38 56 38 L90 40 Q104 46 100 66 Q96 82 60 82 Q26 82 24 56z', c(o, COAL), { tex: 'h', band: [84, 36, 20, 50] }) +
      sh('M8 40 L14 22 L26 30 L40 22 L44 40 Q46 58 26 60 Q8 58 8 40z', c(o, COAL), { ex: 3 }) +
      line('M54 50 l8 8 l-4 8 M74 46 l4 10 M84 60 l6 6', 2.4, P.orange) + eye(20, 40, 4, P.orange) + eye(34, 40, 4, P.orange) +
      sh('M18 50 h16 l-4 6 h-8z', P.red, { ex: 0, w: 1.8 }));
  };
  F.c1_crow = function (o) {
    return W(sh('M54 40 L8 22 L18 46 L4 52 L30 64z', c(o, ASH), { tex: 'd2' }) + sh('M66 40 L112 22 L102 46 L116 52 L90 64z', c(o, ASH), { tex: 'd2' }) +
      sh('M40 50 Q42 24 60 22 Q78 24 80 50 Q78 78 60 80 Q42 78 40 50z', c(o, COAL), { tex: 'h', band: [70, 20, 12, 60] }) +
      sh('M54 46 L60 60 L66 46z', P.orange, { ex: 2, w: 2 }) + eye(51, 38, 4, P.orange) + eye(69, 38, 4, P.orange) +
      circ(30, 16, 5, P.white, { ex: 0, w: 1.6 }) + circ(92, 14, 4, P.white, { ex: 0, w: 1.6 }) + line('M52 82 l-4 10 M68 82 l4 10', 3));
  };
  F.c1_husk = function (o) {
    return W(rect(42, 74, 12, 18, ASH, { ex: 2 }) + rect(66, 74, 12, 18, ASH, { ex: 2 }) +
      sh('M30 34 L90 34 L86 78 L34 78z', c(o, P.stone2), { tex: 'h', band: [74, 30, 20, 50] }) + line('M60 36 V76 M40 50 l8 4 M76 62 l-6 4', 2) +
      sh('M42 6 h36 v28 h-36z', c(o, P.stone2), { tex: 'h', band: [70, 4, 10, 32] }) + rect(46, 16, 28, 5, COAL, { ex: 0, w: 1.6 }) +
      circ(54, 18, 2, P.orange, { ex: 0, w: 1 }) + circ(66, 18, 2, P.orange, { ex: 0, w: 1 }) +
      sh('M8 40 L28 36 L30 70 L14 76 L6 60z', P.peri, { ex: 3, tex: 'h', band: [20, 34, 12, 44] }) + tube('M96 40 L110 12', P.stone, 5) +
      circ(56, 0, 4, ASH, { ex: 0, w: 1.6 }) + circ(64, -4, 3, ASH, { ex: 0, w: 1.6 }));
  };
  F.c1_wraith = function (o) {
    return W(tube('M24 4 V92', P.stone2, 5) + circ(24, 4, 4, P.lemon, { ex: 0 }) +
      sh('M28 10 L104 14 L98 40 L108 64 L84 60 L76 88 L60 70 L44 86 L36 60 L28 66z', c(o, P.red), { tex: 'h', band: [84, 10, 26, 80] }) +
      sh('M48 22 L74 22 L70 40 L60 48 L50 40z', P.lemon, { ex: 0, w: 2 }) + eye(56, 52, 3.5, P.white) + eye(72, 52, 3.5, P.white) +
      line('M56 62 q8 -4 16 0', 2) + line('M88 30 l8 6 M40 70 l-6 6', 2));
  };
  // ---- ch 2 ----
  // Husk Captain (elite): a bigger husk with a plume and a captain's banner pole.
  F.c1_captain = function (o) {
    return W(tube('M100 6 V90', P.stone2, 5) + sh('M100 8 L118 14 L100 22z', P.red, { ex: 1 }) +
      rect(38, 74, 14, 18, ASH, { ex: 2 }) + rect(68, 74, 14, 18, ASH, { ex: 2 }) +
      sh('M26 30 L94 30 L90 80 L30 80z', c(o, P.stone2), { tex: 'h', band: [74, 26, 22, 56] }) + line('M60 32 V78 M36 46 l10 4 M80 60 l-8 4', 2) +
      sh('M40 2 h40 v30 h-40z', c(o, P.stone2), { tex: 'h', band: [72, 0, 12, 34] }) + rect(44, 12, 32, 5, COAL, { ex: 0, w: 1.6 }) +
      circ(54, 14, 2.4, P.orange, { ex: 0, w: 1 }) + circ(66, 14, 2.4, P.orange, { ex: 0, w: 1 }) +
      sh('M60 2 C66 -12 84 -12 90 -2 C80 -6 70 -4 64 4z', P.red, { ex: 1 }) +
      sh('M4 36 L26 32 L28 72 L10 78 L2 58z', P.peri, { ex: 3, tex: 'h', band: [18, 30, 12, 48] }));
  };
  // Brin the pass guard (the Challenge duel): a kit person with a spear and a round cap.
  F.c1_brin = function (o) {
    return K.wrap('-4 -6 98 130', tube('M80 124 L84 -2', P.stone2, 4) + sh('M80 -2 l4 -10 l4 10z', P.stone, { ex: 1 }) +
      K.frontBody(c(o, P.sky), P.skin) + K.frontHead(P.skin2, P.skin, 'flat') + sh('M26 14 C30 0 60 0 64 14 Z', P.stone2, { ex: 2 }));
  };
  // Shared looks: frozen (ice shards) and undone (a cut rope across). Applied round every drawer.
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
