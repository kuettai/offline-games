// Pip Ember & Ribbon art: chapter 3 foes, front view, viewBox 0 0 120 96. Road Bandit, Wickling, Snatchling, Confetti
// Sprite and Dock Brute from the foes mock (foes/src/art-foes-a.js); the Toll Captain (elite) and Kell the juggler
// (Soren's duel) are new, in the same hand. RPGRibbonArt.foe[id]({ flash, frozen, undone }) -> SVG.
// Palette: kit colours (graded by art/theme.js) + rat grey #c9c4dd; nothing else.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var RAT = '#c9c4dd';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function W(s) { return K.wrap('0 0 120 96', s); }
  function person(coat, hair, extra, mood) { return '<g transform="translate(27 1) scale(.72)">' + K.frontBody(coat, P.skin) + K.frontHead(hair, P.skin, mood || 'flat') + (extra || '') + '</g>'; }
  var MASK = sh('M27 30 Q45 26 63 30 L62 42 Q45 50 28 42z', P.red, { ex: 0, w: 2 }) + line('M30 36 h30', 1.4) + sh('M60 34 L76 44 L70 30z', P.red, { ex: 2, w: 2 }) + line('M36 26 l6 2 M48 28 l6 -2', 2.4);
  var F = {};
  F.c3_bandit = function (o) {
    return W(person(c(o, P.sand2), N, MASK) + tube('M88 74 L104 40', P.stone2, 8) + sh('M98 44 Q104 26 112 36 Q114 46 104 48z', P.stone2, { ex: 2, w: 2 }));
  };
  F.c3_toll = function (o) {   // the Toll Captain: a bigger bandit in a long coat, a captain's hat and a toll box
    return W(sh('M30 50 L22 96 H98 L90 50z', c(o, P.violet), { tex: 'h', band: [84, 50, 14, 46] }) +
      person(c(o, P.violet), N, MASK + sh('M18 16 Q45 -6 72 16 L78 22 H12z', N, { ex: 2, w: 2 }) + circ(45, 6, 4, P.lemon, { ex: 0, w: 1.4 })) +
      rect(2, 56, 22, 18, P.sand2, { ex: 2, w: 2 }) + circ(13, 62, 3, P.lemon, { ex: 0, w: 1 }) + tube('M92 80 L110 34', P.stone2, 9));
  };
  F.c3_wickling = function (o) {
    return W(line('M48 80 l-8 12 M72 80 l8 12', 3) + line('M60 4 V12', 2.4) + rect(50, 10, 20, 6, P.violet, { ex: 0, w: 2 }) +
      sh('M30 46 Q30 16 60 16 Q90 16 90 46 Q90 78 60 80 Q30 78 30 46z', c(o, P.red), { tex: 'h', band: [78, 14, 14, 68] }) +
      line('M34 30 Q60 26 86 30 M30 46 H90 M34 64 Q60 68 86 64', 1.8) + rect(50, 78, 20, 6, P.violet, { ex: 0, w: 2 }) +
      sh('M48 38 h8 v8 h-8z', P.lemon, { ex: 0, w: 1.8 }) + sh('M64 38 h8 v8 h-8z', P.lemon, { ex: 0, w: 1.8 }) + sh('M52 54 h16 l-4 6 h-8z', P.lemon, { ex: 0, w: 1.8 }));
  };
  F.c3_snatch = function (o) {
    return W(tube('M84 76 Q110 80 108 56', RAT, 4) + line('M46 82 l-4 10 M70 82 l4 10', 3) +
      sh('M36 82 Q30 50 60 46 Q90 50 84 82z', c(o, RAT), { tex: 'h', band: [76, 44, 14, 40] }) +
      circ(36, 20, 10, RAT, { ex: 2 }) + circ(84, 20, 10, RAT, { ex: 2 }) +
      sh('M36 40 Q36 14 60 14 Q84 14 84 40 Q80 50 60 52 Q40 50 36 40z', c(o, RAT), { tex: 'h', band: [74, 12, 12, 40] }) +
      sh('M34 28 h52 v10 h-52z', N, { ex: 0, w: 1.4 }) + circ(48, 33, 3, P.white, { ex: 0, w: 1 }) + circ(72, 33, 3, P.white, { ex: 0, w: 1 }) +
      circ(60, 44, 3, P.pink, { ex: 0, w: 1.4 }) + sh('M86 62 q12 -4 14 8 q-6 10 -16 4z', P.lemon, { ex: 2, w: 2 }));
  };
  F.c3_confetti = function (o) {
    var s = '', cols = [P.pink, P.lemon, P.sky, P.lime, P.violet, P.orange];
    [[20, 20, 20], [96, 18, -30], [12, 70, 40], [104, 72, 10], [40, 8, -20], [82, 86, 30]].forEach(function (p, i) {
      s += sh('M' + p[0] + ' ' + p[1] + ' h10 v6 h-10z', cols[i], { ex: 2, w: 1.8 }).replace(/<path/g, '<path transform="rotate(' + p[2] + ' ' + p[0] + ' ' + p[1] + ')"');
    });
    return W(s + sh('M30 50 L44 20 L60 34 L76 18 L90 50 L80 80 L40 80z', c(o, P.pink), { tex: 'd2' }) +
      sh('M38 54 L60 40 L82 54 L60 64z', P.lemon, { ex: 0, w: 2 }) + eye(52, 50, 3.5, N) + eye(68, 50, 3.5, N) + line('M48 68 q12 8 24 0', 2.2));
  };
  F.c3_brute = function (o) {
    return W(rect(66, 0, 40, 30, P.sand2, { ex: 3, tex: 'h', band: [96, 0, 12, 30] }) + line('M66 10 h40 M86 0 v30', 1.6) +
      '<g transform="translate(16 2) scale(.72 .72)">' + tube('M18 60 L4 96', c(o, P.sky), 14) + tube('M72 60 L82 36', c(o, P.sky), 14) +
      sh('M8 60 Q6 46 26 44 L64 44 Q84 46 82 60 L78 126 L14 126 Z', c(o, P.sky), { tex: 'h', band: [64, 40, 22, 90] }) + line('M44 46 V124', 1.4) +
      sh('M36 30 h20 v16 h-20z', P.skin2, { ex: 0 }) + sh('M46 0 C64 0 68 14 66 26 C64 38 56 42 46 42 C36 42 28 38 26 26 C24 14 28 0 46 0z', P.skin2, { tex: 'h', band: [58, 0, 10, 44] }) +
      sh('M26 12 Q46 -4 66 12 L66 16 H26z', P.red, { ex: 0, w: 2 }) + line('M36 22 h6 M50 22 h6', 2.4) + line('M38 32 h16', 2.4) + circ(4, 98, 7, P.skin2) + '</g>');
  };
  F.c3_kell = function (o) {   // Kell the juggler: a kit person in a diamond coat, three knives in the air
    return K.wrap('-4 -18 98 142', K.frontBody(c(o, P.peri), P.skin) + K.frontHead('#2b2748', P.skin, 'smile') +
      line('M28 70 l10 10 l-10 10 M62 70 l-10 10 l10 10', 2, P.lemon) +
      tube('M14 -6 l6 -8', P.stone, 3) + tube('M45 -12 v-6', P.stone, 3) + tube('M76 -6 l-6 -8', P.stone, 3));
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
