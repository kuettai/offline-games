// Pip Star Crew art, chapter 6: The Drift foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string (viewBox 0 0 120 96). Built with RPGArt (games/rpg/art/kit.js).
// Machines are hull grey with a lemon eye; Hush things are lilac and grey; sky plants are green.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var METAL = '#dfe4f2', METAL2 = '#c3c9e0', LEAF = '#7cbf59', LEAF2 = '#5f9e44', HUSH = '#cfc8ef';
  function f(o, col) { return o && o.flash ? P.white : col; }
  function ice(xs, y) { return xs.map(function (x) { return sh('M' + x + ' ' + (y || 30) + ' l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join(''); }
  function eye(x, y, r, col) { return circ(x, y, r, P.white, { ex: 0, w: 2 }) + circ(x, y, r / 2.4, col || P.lemon, { ex: 0, w: 1.2 }); }
  function wrap(o, s, icy) { return K.wrap('0 0 120 96', s + (o && o.frozen ? ice(icy || [36, 58, 80], 30) : '')); }
  A.foe.c6_drone = function (o) {   // a patrol drone: a disc with two rotor arms
    return wrap(o, line('M20 30 H100', 3) + sh('M10 26 h20 v6 h-20z', METAL2, { ex: 0, w: 2 }) + sh('M90 26 h20 v6 h-20z', METAL2, { ex: 0, w: 2 }) +
      sh('M30 50 Q60 20 90 50 Q60 74 30 50z', f(o, METAL), { tex: 'h', band: [70, 30, 24, 40] }) + eye(60, 50, 9) + line('M50 70 l-6 14 M70 70 l6 14', 2.4));
  };
  A.foe.c6_sprout = function (o) {   // a hush sprout: a bulb on a stalk, leaf blades
    return wrap(o, sh('M56 90 V54 h8 V90z', LEAF2, { ex: 2 }) + sh('M60 70 L20 54 L40 78z', f(o, LEAF), { ex: 2 }) + sh('M60 70 L100 54 L80 78z', f(o, LEAF), { ex: 2 }) +
      sh('M40 40 Q60 6 80 40 Q60 60 40 40z', f(o, HUSH), { tex: 'h', band: [66, 10, 20, 50] }) + eye(52, 36, 5, P.pink) + eye(68, 36, 5, P.pink));
  };
  A.foe.c6_mite = function (o) {   // a void mite: a spiky tick
    return wrap(o, line('M40 60 L18 44 M40 66 L16 74 M80 60 L102 44 M80 66 L104 74', 3) +
      sh('M34 60 L48 32 L72 32 L86 60 L72 82 L48 82z', f(o, P.peri), { tex: 'h', band: [70, 30, 20, 56] }) + eye(52, 52, 5, P.lemon) + eye(68, 52, 5, P.lemon) + line('M52 70 l8 6 l8 -6', 2.2));
  };
  A.foe.c6_sentry = function (o) {   // a ring sentry: a heavy box on legs, a shield plate
    return wrap(o, line('M40 74 L34 92 M80 74 L86 92', 4) + rect(30, 26, 60, 50, f(o, METAL2), { ex: 4, tex: 'h', band: [70, 26, 20, 50] }) +
      rect(38, 34, 44, 14, P.white, { ex: 0, w: 2 }) + rect(54, 36, 12, 10, P.red, { ex: 0, w: 1.4 }) + sh('M30 56 h60 v8 h-60z', P.orange, { ex: 0, w: 2 }));
  };
  A.foe.c6_vine = function (o) {   // a sky vine: coils with a thorny head
    return wrap(o, tube('M20 92 Q20 60 46 60 Q70 60 66 40 Q62 20 86 18', f(o, LEAF), 10) +
      sh('M78 8 L98 14 L94 34 L76 30z', f(o, LEAF2), { ex: 3 }) + eye(87, 20, 4, P.lemon) + line('M30 70 l-8 -4 M50 58 l0 -8 M64 46 l8 0', 2.4));
  };
  A.foe.c6_mote = function (o) {   // a hush mote: a soft grey cloud with sleepy eyes
    return wrap(o, sh('M24 62 Q14 40 36 36 Q44 14 66 22 Q90 16 94 40 Q110 52 94 66 Q60 80 24 62z', f(o, HUSH), { tex: 'd2', band: [20, 50, 90, 30] }) +
      line('M46 46 q5 4 10 0 M66 46 q5 4 10 0', 2.4) + line('M56 60 h10', 2.2) + circ(100, 22, 4, P.white, { ex: 0, w: 1.6 }) + circ(108, 12, 3, P.white, { ex: 0, w: 1.4 }));
  };
  A.foe.c6_crawler = function (o) {   // a hull crawler: a long shell with many legs
    var s = '';
    for (var x = 26; x <= 94; x += 17) s += line('M' + x + ' 70 l-6 18', 3);
    return wrap(o, s + sh('M14 70 Q20 34 60 32 Q100 34 106 70z', f(o, METAL), { ex: 4, tex: 'h', band: [80, 30, 30, 40] }) +
      line('M36 40 L40 70 M60 32 V70 M84 40 L80 70', 2) + eye(22, 62, 5, P.red));
  };
  A.foe.c6_keeper = function (o) {   // a quiet keeper: a tall hooded shape with a bell
    return wrap(o, sh('M34 94 L44 22 Q60 6 76 22 L86 94z', f(o, HUSH), { ex: 4, tex: 'h', band: [70, 10, 20, 90] }) +
      sh('M48 30 Q60 18 72 30 V48 H48z', P.violet, { ex: 0, w: 2 }) + eye(54, 40, 3.4, P.lemon) + eye(66, 40, 3.4, P.lemon) +
      sh('M52 66 Q60 54 68 66 V74 H52z', P.lemon, { ex: 2 }) + circ(60, 78, 3, P.orange, { ex: 0, w: 1.4 }));
  };
  A.foe.c6_glowray = function (o) {   // a glow ray: a wide kite-shaped flyer
    return wrap(o, sh('M60 20 L110 50 L60 66 L10 50z', f(o, P.aqua), { ex: 4, tex: 'h', band: [60, 20, 50, 46] }) + line('M60 66 Q66 80 58 94', 3) +
      eye(50, 46, 4, P.pink) + eye(70, 46, 4, P.pink) + line('M30 50 l-8 -8 M90 50 l8 -8', 2));
  };
  A.foe.c6_knot = function (o) {   // a root knot: a big twisted lump
    return wrap(o, tube('M18 90 Q30 70 40 80', LEAF2, 8) + tube('M102 90 Q90 70 80 80', LEAF2, 8) +
      sh('M26 72 Q16 30 50 22 Q60 10 74 22 Q106 30 94 72 Q60 92 26 72z', f(o, '#a98a5a'), { ex: 4, tex: 'h', band: [76, 16, 26, 70] }) +
      line('M40 40 Q60 56 80 40 M44 62 Q60 50 76 62', 2.4) + eye(50, 48, 4, P.lime) + eye(70, 48, 4, P.lime));
  };
  A.foe.c6_wallroot = function (o) {   // a wall root: a thick root bursting up from the deck
    return wrap(o, sh('M40 96 Q30 50 54 14 Q70 6 74 20 Q60 50 80 96z', f(o, LEAF2), { ex: 4, tex: 'h', band: [64, 10, 20, 86] }) +
      line('M46 60 l-16 -6 M70 46 l14 -8 M60 30 l-8 -10', 3) + eye(62, 26, 3.4, P.lemon));
  };
  A.foe.c6_liftguard = function (o) {   // the lift guard elite: a big clamp robot with a siren
    return wrap(o, tube('M24 60 Q8 50 14 30', METAL2, 10) + tube('M96 60 Q112 50 106 30', METAL2, 10) + sh('M6 24 l12 -4 l4 10z', P.orange, { ex: 2 }) + sh('M114 24 l-12 -4 l-4 10z', P.orange, { ex: 2 }) +
      rect(26, 30, 68, 58, f(o, METAL), { ex: 5, tex: 'h', band: [76, 30, 20, 58] }) + rect(36, 40, 48, 18, P.white, { ex: 0, w: 2 }) + eye(50, 49, 6, P.red) + eye(70, 49, 6, P.red) +
      sh('M50 30 Q60 12 70 30z', P.red, { ex: 2 }) + line('M40 72 h40', 2.6), [30, 60, 88]);
  };
  A.foe.c6_ringwarden = function (o) {   // the ring warden elite: a judge-like keeper with a bell crown
    return wrap(o, sh('M22 96 L36 30 Q60 8 84 30 L98 96z', f(o, P.violet), { ex: 5, tex: 'h', band: [76, 10, 26, 90] }) +
      sh('M40 34 Q60 18 80 34 V56 H40z', HUSH, { ex: 0, w: 2 }) + eye(52, 44, 4, P.lemon) + eye(68, 44, 4, P.lemon) +
      sh('M44 20 L48 4 L56 14 L60 0 L64 14 L72 4 L76 20z', P.lemon, { ex: 3 }) + rect(54, 64, 12, 22, P.cream, { ex: 2 }) + circ(60, 90, 4, P.orange, { ex: 0, w: 1.4 }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
