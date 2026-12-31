// Pip Star Crew art, chapter 4: Buried Lab foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string (viewBox 0 0 120 96). Three small builders: a lab machine
// (boxy, one slit eye), a root plant (twisty stems, thorn tips) and a sand critter (wedge body, legs).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var ROOT = '#7a9a52', ROOT2 = '#5d7a3c';
  function f(o, col) { return o && o.flash ? P.white : col; }
  function ice(o, xs) { return o && o.frozen ? xs.map(function (x) { return sh('M' + x + ' 30 l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join('') : ''; }
  function slit(x, y, w, col) { return sh('M' + (x - w) + ' ' + y + ' L' + (x + w) + ' ' + (y - 3) + ' L' + (x + w) + ' ' + (y + 3) + ' L' + (x - w) + ' ' + (y + 4) + 'z', col || P.pink, { ex: 0, w: 2 }); }
  // a lab machine: body colour, extra parts (string), eye colour
  function machine(col, extra, eyeCol, o) {
    o = o || {};
    return K.wrap('0 0 120 96', (extra || '') + sh('M30 30 L90 30 L96 70 L24 70z', f(o, col), { tex: 'h', band: [76, 26, 24, 50] }) +
      rect(40, 40, 40, 16, N, { ex: 0 }) + slit(60, 48, 14, eyeCol) + line('M34 78 L40 70 M86 78 L80 70', 3) + ice(o, [40, 60, 80]));
  }
  function plant(col, extra, o) {
    o = o || {};
    return K.wrap('0 0 120 96', tube('M60 92 Q40 60 56 30', ROOT2, 8) + tube('M60 92 Q84 64 70 34', ROOT2, 7) + (extra || '') +
      sh('M42 34 L60 12 L80 34 L72 52 L48 52z', f(o, col), { tex: 'h', band: [68, 10, 16, 44] }) + slit(52, 36, 5, P.lemon) + slit(68, 36, 5, P.lemon) +
      sh('M30 64 l-10 -6 l12 -2z M90 64 l10 -6 l-12 -2z', P.cream, { ex: 0, w: 2 }) + ice(o, [44, 60, 76]));
  }
  function critter(col, wing, o) {
    o = o || {};
    return K.wrap('0 0 120 96', line('M34 60 L14 44 L8 84 M86 60 L106 44 L112 84', 3.2) + (wing || '') +
      sh('M24 62 L42 32 L78 32 L96 62 L78 80 L42 80z', f(o, col), { tex: 'h', band: [76, 28, 24, 56] }) + slit(50, 50, 6) + slit(70, 50, 6) +
      line('M48 70 l6 -4 l6 4 l6 -4 l6 4', 2.2) + ice(o, [40, 60, 80]));
  }
  A.foe.c4_crawler = function (o) { return plant(ROOT, line('M30 90 Q20 70 30 60 M90 90 Q100 70 90 60', 3), o); };
  A.foe.c4_mite = function (o) { return critter(P.aqua, sh('M44 30 l-6 -14 l10 8z M76 30 l6 -14 l-10 8z', P.white, { ex: 0, w: 2 }), o); };
  A.foe.c4_bat = function (o) { return critter(P.stone2, sh('M24 50 L0 24 L10 60z M96 50 L120 24 L110 60z', P.sand2, { ex: 2, tex: 'd2' }), o); };
  A.foe.c4_drone = function (o) { return machine(P.stone, line('M60 30 V10 M40 14 H80', 3) + sh('M28 12 h24 v4 h-24z M68 12 h24 v4 h-24z', P.sky, { ex: 0, w: 2 }), P.pink, o); };
  A.foe.c4_lampbot = function (o) { return machine(P.cream, sh('M48 30 L52 8 L68 8 L72 30z', P.lemon, { ex: 2 }) + line('M44 6 l-6 -4 M76 6 l6 -4 M60 4 V-2', 2), P.orange, o); };
  A.foe.c4_sprout = function (o) { return plant(P.lime, sh('M60 12 Q50 0 42 6 Q52 6 60 12z M60 12 Q70 0 78 6 Q68 6 60 12z', P.mint, { ex: 0, w: 2 }), o); };
  A.foe.c4_hound = function (o) {
    o = o || {};
    return K.wrap('0 0 120 96', line('M30 70 L24 92 M50 72 L48 92 M72 72 L74 92 M92 70 L98 92', 4) +
      sh('M18 50 L40 36 L96 38 L108 56 L92 74 L28 74z', f(o, '#c9875a'), { tex: 'h', band: [84, 34, 26, 44] }) +
      sh('M88 38 L110 26 L116 48 L104 56z', f(o, '#b9764a'), { ex: 2 }) + slit(106, 40, 5) + line('M106 52 l4 -2 l2 4', 2) +
      circ(50, 50, 4, P.stone2, { ex: 0, w: 1.6 }) + circ(70, 56, 3, P.stone2, { ex: 0, w: 1.6 }) + ice(o, [40, 64, 88]));
  };
  A.foe.c4_vine = function (o) { return plant(ROOT2, tube('M20 90 Q10 40 40 20', ROOT, 5) + tube('M100 90 Q110 40 80 20', ROOT, 5) + circ(40, 20, 6, P.pink, { ex: 2 }) + circ(80, 20, 6, P.pink, { ex: 2 }), o); };
  A.foe.c4_grabarm = function (o) { return machine(P.orange, tube('M20 90 L30 56 L14 30', P.stone2, 8) + tube('M100 90 L90 56 L106 30', P.stone2, 8) + sh('M6 30 l8 -12 l8 12z M98 30 l8 -12 l8 12z', P.lemon, { ex: 2 }), P.pink, o); };
  A.foe.c4_knot = function (o) {
    o = o || {};
    return K.wrap('0 0 120 96', tube('M20 86 Q60 40 100 86', ROOT2, 12) + tube('M30 90 Q60 60 90 90', ROOT, 10) +
      sh('M36 30 Q60 4 84 30 Q96 54 60 64 Q24 54 36 30z', f(o, ROOT), { tex: 'h', band: [70, 6, 20, 60] }) + slit(52, 34, 6, P.lemon) + slit(68, 34, 6, P.lemon) +
      line('M46 48 q14 8 28 0', 2.6) + ice(o, [44, 60, 76]));
  };
  A.foe.c4_gate = function (o) { return machine(P.violet, rect(14, 10, 10, 80, P.stone2, { ex: 2 }) + rect(96, 10, 10, 80, P.stone2, { ex: 2 }) + line('M24 20 H96 M24 84 H96', 3), P.lemon, o); };
  A.foe.c4_sentry = function (o) {
    o = o || {};
    return K.wrap('0 0 120 96', tube('M30 40 L12 70', P.stone2, 8) + tube('M90 40 L108 60', P.stone2, 8) + rect(104, 50, 10, 34, P.lemon, { ex: 2 }) +
      sh('M34 26 L86 26 L90 80 L30 80z', f(o, P.stone), { tex: 'h', band: [74, 22, 20, 62] }) + sh('M40 8 L80 8 L86 26 L34 26z', f(o, P.peri), { ex: 2 }) +
      slit(60, 17, 16, P.red) + circ(60, 52, 8, P.lemon, { ex: 0, w: 2 }) + line('M44 70 h32', 2.4) + ice(o, [40, 60, 80]));
  };
})(typeof window !== 'undefined' ? window : globalThis);
