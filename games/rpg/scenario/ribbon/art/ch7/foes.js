// Pip Ember & Ribbon art: chapter 7 foes (the keep), front view, viewBox 0 0 120 96. From the foes mock
// (foes/src/art-foes-b.js: huskknight, embershade, voidlantern, mirrorsentinel); Old Garrick is a kit person like ch1's Brin.
// RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG. Palette: kit colours + LOOK.X (gold, ember, glow) + coal #3b3760, iron #9aa3c7.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, GOLD = X.gold, COAL = '#3b3760', IRON = '#9aa3c7', VOID = '#3a2a6e';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  function flame(x, y, k) {   // a small ember flame standing on x,y
    return sh('M' + x + ' ' + y + ' q' + -6 * k + ' ' + -6 * k + ' 0 ' + -16 * k + ' q' + 1 * k + ' ' + 6 * k + ' ' + 5 * k + ' ' + 6 * k + ' q' + 2 * k + ' ' + 6 * k + ' ' + -5 * k + ' ' + 10 * k + 'z', X.ember, { ex: 0, w: 1.4 });
  }
  var F = {};
  // Husk Knight: the keep's old armour, gold-trimmed, burning at the seams.
  F.c7_knight = function (o) {
    return W(rect(42, 74, 12, 18, COAL, { ex: 2 }) + rect(66, 74, 12, 18, COAL, { ex: 2 }) +
      sh('M30 34 L90 34 L86 78 L34 78z', c(o, P.stone2), { tex: 'h', band: [74, 30, 20, 50] }) +
      line('M30 34 L90 34 M34 78 L86 78', 3, GOLD) + line('M60 36 V76', 2) + sh('M52 46 h16 v14 l-8 6 l-8 -6z', GOLD, { ex: 0, w: 1.6 }) +
      line('M40 50 l8 4 M76 62 l-6 4', 2, X.ember) +
      sh('M42 6 h36 v28 h-36z', c(o, P.stone2), { tex: 'h', band: [70, 4, 10, 32] }) + line('M42 6 h36', 3, GOLD) +
      rect(46, 16, 28, 5, N, { ex: 0, w: 1.6 }) + circ(54, 18, 2, X.ember, { ex: 0, w: 1 }) + circ(66, 18, 2, X.ember, { ex: 0, w: 1 }) +
      sh('M8 40 L28 36 L30 70 L14 76 L6 60z', P.red, { ex: 3, tex: 'h', band: [20, 34, 12, 44] }) + line('M10 44 L26 40 M18 40 V72', 2, GOLD) +
      tube('M96 40 L110 10', P.stone, 5) + line('M92 42 h10', 3, GOLD) +
      flame(52, 6, 1) + flame(64, 6, 0.8) + flame(88, 36, 0.7) + flame(32, 36, 0.7));
  };
  // Ember Shade: a scrap of Varek's Shade broken loose, a black flame with ember cracks.
  F.c7_shade = function (o) {
    return W('<ellipse cx="60" cy="90" rx="30" ry="4" fill="' + N + '" opacity=".2"/>' +
      sh('M60 92 Q22 90 26 58 Q28 34 46 24 Q44 40 56 36 Q50 14 68 0 Q68 22 82 30 Q98 44 94 64 Q90 90 60 92z', c(o, '#2a2440'), { ex: 0 }) +
      line('M40 82 l8 -10 l-2 -8 M76 84 l-6 -12 l4 -10 M60 90 v-14', 2.4, X.ember) +
      sh('M42 50 L56 54 L44 58z', X.ember, { ex: 0, w: 1.6 }) + sh('M78 50 L64 54 L76 58z', X.ember, { ex: 0, w: 1.6 }) +
      line('M50 70 q10 6 20 0', 2.4, X.ember) + circ(30, 30, 3, X.glow, { ex: 0, w: 1 }) + circ(94, 22, 2.4, X.glow, { ex: 0, w: 1 }));
  };
  // Gloom Lantern: a black lantern on a chain, a purple flame with two eyes.
  F.c7_lantern = function (o) {
    var ch = ''; for (var i = 0; i < 3; i++) ch += '<ellipse cx="60" cy="' + (-4 + i * 6) + '" rx="2.6" ry="3.6" fill="none" stroke="' + N + '" stroke-width="2"/>';
    return W(ch + circ(60, 14, 4, IRON, { ex: 0, w: 2 }) +
      sh('M38 24 L82 24 L90 40 L84 80 L36 80 L30 40z', c(o, COAL), { ex: 3 }) + sh('M42 32 h36 l4 10 l-4 32 h-36 l-4 -32z', VOID, { ex: 0, w: 2 }) +
      sh('M60 72 Q44 64 52 48 Q54 58 60 54 Q58 42 66 34 Q66 46 72 52 Q76 66 60 72z', P.violet, { ex: 0, w: 2 }) +
      circ(56, 60, 2.4, P.white, { ex: 0, w: 0 }) + circ(64, 60, 2.4, P.white, { ex: 0, w: 0 }) +
      line('M60 32 V76 M40 54 h40', 1.6, COAL) +
      rect(34, 18, 52, 8, IRON, { ex: 2, w: 2 }) + rect(32, 78, 56, 8, IRON, { ex: 2, w: 2 }) + line('M48 86 v8 M72 86 v8', 2.4));
  };
  // Mirror Stilts: a tall gold mirror on legs; the face in the glass is upside down.
  F.c7_mirror = function (o) {
    return W(line('M40 80 L30 96 M80 80 L90 96', 3.6) +
      sh('M34 40 Q34 2 60 2 Q86 2 86 40 L86 82 H34z', GOLD, { ex: 4, tex: 'h', band: [80, 0, 10, 84] }) +
      sh('M40 40 Q40 8 60 8 Q80 8 80 40 L80 76 H40z', c(o, '#dfeef2'), { ex: 0, w: 2 }) +
      line('M48 20 L58 30 M68 50 L74 58 M46 62 L56 54', 2, P.white) +
      '<g transform="rotate(180 60 44)">' + circ(54, 40, 3, N, { ex: 0 }) + circ(66, 40, 3, N, { ex: 0 }) + line('M54 50 q6 4 12 0', 2) + '</g>' +
      circ(60, 2, 5, P.pink, { ex: 2, w: 2 }) + circ(34, 82, 3, GOLD, { ex: 0, w: 1.4 }) + circ(86, 82, 3, GOLD, { ex: 0, w: 1.4 }));
  };
  // Old Garrick (duel): the old gate guard, white moustache, round helm, a halberd.
  F.c7_garrick = function (o) {
    return K.wrap('-4 -6 98 130', tube('M80 124 L84 -2', P.sand2, 4) + sh('M84 -2 l10 6 l-2 12 l-8 -4z', IRON, { ex: 1, w: 1.8 }) + sh('M82 0 l2 -10 l3 10z', IRON, { ex: 1 }) +
      K.frontBody(c(o, '#5d6fa3'), P.skin) + sh('M30 60 h30 v40 h-30z', P.stone, { ex: 0, w: 1.6 }) + line('M30 70 h30', 2, GOLD) +
      K.frontHead(null, P.skin, 'flat') + sh('M36 38 Q45 33 54 38 Q58 44 52 42 Q45 39 38 42 Q32 44 36 38z', '#f4efe6', { ex: 0, w: 1.6 }) +
      line('M35 26 l6 1 M49 27 l6 -1', 2.4, '#f4efe6') + sh('M24 22 C26 2 64 2 66 22 L66 26 L24 26z', IRON, { ex: 2, tex: 'h', band: [56, 0, 12, 28] }) + line('M24 24 h42', 2.4, GOLD));
  };
  // Keep Captain (elite): the keep guard's captain, tall plate, a dark ember-red tabard, a crested helm, a great halberd.
  F.c7_keepcaptain = function (o) {
    return K.wrap('-4 -14 98 140', tube('M80 124 L86 -10', P.sand2, 5) + sh('M86 -10 l14 8 l-2 16 l-12 -6z', IRON, { ex: 1, w: 1.8 }) +
      sh('M84 -8 l-10 6 l2 10 l8 -4z', IRON, { ex: 1, w: 1.6 }) + sh('M84 -10 l2 -12 l4 12z', IRON, { ex: 1 }) + line('M78 30 h12', 3, GOLD) +
      K.frontBody(c(o, P.stone2), P.stone2) + sh('M14 50 Q28 40 36 54 L24 62z', c(o, P.stone2), { ex: 2, w: 2 }) + sh('M76 50 Q62 40 54 54 L66 62z', c(o, P.stone2), { ex: 2, w: 2 }) +
      line('M18 50 Q28 44 32 54 M72 50 Q62 44 58 54', 2, GOLD) +
      sh('M32 58 h26 v62 l-13 6 l-13 -6z', c(o, X.velvet2), { ex: 0, w: 1.8 }) + line('M32 62 h26 M45 70 v44', 2, GOLD) + sh('M40 78 h10 v10 l-5 4 l-5 -4z', X.ember, { ex: 0, w: 1.4 }) +
      sh('M26 32 C24 4 34 -2 45 -2 C56 -2 66 4 64 32 L58 36 H32z', c(o, P.stone2), { ex: 2, tex: 'h', band: [54, -4, 12, 40] }) + line('M26 30 h38', 2.4, GOLD) +
      sh('M32 18 h26 v5 h-26z', N, { ex: 0 }) + circ(38, 20.5, 1.6, X.ember, { ex: 0, w: 1 }) + circ(52, 20.5, 1.6, X.ember, { ex: 0, w: 1 }) +
      sh('M38 -2 Q40 -14 45 -14 Q50 -14 52 -2z', GOLD, { ex: 1, w: 1.8 }) + sh('M45 -12 Q56 -18 70 -8 Q60 -8 50 -4z', X.velvet, { ex: 1, w: 1.8 }));
  };
  // Shared looks: frozen (ice shards) and undone (a cut rope across), as ch1.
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
