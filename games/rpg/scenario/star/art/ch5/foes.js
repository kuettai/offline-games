// Pip Star Crew art, chapter 5: Cold Moon foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string (viewBox 0 0 120 96). Built with RPGArt (games/rpg/art/kit.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(xs, y) { return xs.map(function (x) { return sh('M' + x + ' ' + y + ' l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join(''); }
  function eyes(x1, x2, y, col) { return sh('M' + (x1 - 7) + ' ' + y + ' l14 -4 l-3 8z', col || P.lemon, { ex: 0, w: 2 }) + sh('M' + (x2 + 7) + ' ' + y + ' l-14 -4 l3 8z', col || P.lemon, { ex: 0, w: 2 }); }
  function c(o, col) { return o && o.flash ? P.white : col; }
  function out(s, o, xs, y) { return K.wrap('0 0 120 96', s + (o && o.frozen ? ice(xs || [36, 58, 80], y || 34) : '')); }
  function bug(o, col, shell, extra) {   // a low six-legged shell bug (mite, beetle, crab body)
    return line('M30 70 L12 60 L8 84 M90 70 L108 60 L112 84 M40 78 L30 92 M80 78 L90 92', 3.2) +
      sh('M20 70 Q24 30 60 28 Q96 30 100 70 Q60 86 20 70z', c(o, shell), { tex: 'h', band: [80, 26, 24, 60] }) +
      sh('M44 52 Q60 40 76 52 L72 70 L48 70z', c(o, col), { ex: 2 }) + eyes(52, 68, 58) + (extra || '');
  }
  A.foe.c5_snowmite = function (o) { o = o || {}; return out(bug(o, P.cream, P.white, line('M50 30 L44 14 M70 30 L76 14', 2.4)), o); };
  A.foe.c5_rimebeetle = function (o) { o = o || {}; return out(bug(o, P.sky, P.aqua, sh('M58 28 L60 6 L64 28z', P.white, { ex: 2, w: 2 })), o); };
  A.foe.c5_crystalcrab = function (o) {
    o = o || {};
    return out(bug(o, P.peri, P.aqua, sh('M8 44 L22 30 L30 46 L18 52z', c(o, P.aqua), { ex: 2 }) + sh('M112 44 L98 30 L90 46 L102 52z', c(o, P.aqua), { ex: 2 }) +
      sh('M48 30 l6 -16 l6 16z M66 30 l5 -12 l5 12z', P.white, { ex: 0, w: 1.8 })), o);
  };
  function wings(o, body, wing, eye) {   // a bat or moth: two sharp wings round a narrow body
    return sh('M58 40 L8 20 L16 62 L50 58z', c(o, wing), { tex: 'd2', band: [8, 20, 42, 42] }) + sh('M62 40 L112 20 L104 62 L70 58z', c(o, wing), { tex: 'd2', band: [70, 20, 42, 42] }) +
      sh('M48 30 L72 30 L68 80 L52 80z', c(o, body), { tex: 'h', band: [64, 28, 10, 54] }) + eyes(54, 66, 42, eye || P.pink);
  }
  A.foe.c5_ventbat = function (o) { o = o || {}; return out(wings(o, P.stone2, P.orange, P.lemon) + line('M50 30 L46 18 L54 26 M70 30 L74 18 L66 26', 2.2), o); };
  A.foe.c5_rimemoth = function (o) { o = o || {}; return out(wings(o, P.peri, P.sky) + line('M54 30 L44 12 M66 30 L76 12', 2.2) + sh('M50 80 L40 92 L56 88z M70 80 L80 92 L64 88z', c(o, P.sky), { ex: 0, w: 1.8 }), o); };
  A.foe.c5_frostwisp = function (o) {
    o = o || {};
    var s = sh('M60 10 Q92 30 82 60 Q76 80 60 88 Q44 80 38 60 Q28 30 60 10z', c(o, P.aqua), { tex: 'd2', band: [36, 10, 48, 80] }) +
      sh('M60 26 Q76 40 70 58 Q60 68 50 58 Q44 40 60 26z', c(o, P.white), { ex: 0, w: 2 }) + eyes(54, 66, 46, P.peri) +
      line('M30 40 q-10 4 -14 14 M90 40 q10 4 14 14', 2.4, P.white);
    return out(s, o);
  };
  A.foe.c5_rimedrone = function (o) {   // an old vault drone: a box with a beam eye and two rotors
    o = o || {};
    var s = line('M24 26 H50 M70 26 H96', 3) + sh('M14 22 h20 v4 h-20z M86 22 h20 v4 h-20z', P.stone2, { ex: 0, w: 2 }) +
      sh('M34 34 H86 L92 70 H28z', c(o, P.stone), { tex: 'h', band: [70, 32, 20, 40] }) + circ(60, 52, 11, P.pink, { ex: 0, w: 2.4 }) + circ(60, 52, 4, P.white, { ex: 0, w: 1.4 }) +
      line('M40 78 L36 90 M80 78 L84 90 M60 70 V90', 2.6);
    return out(s, o);
  };
  A.foe.c5_woolgrump = function (o) {   // a big woolly lump with stubby horns and a grumpy brow
    o = o || {};
    var s = sh('M14 80 Q6 40 34 26 Q60 12 86 26 Q114 40 106 80 Q60 92 14 80z', c(o, P.cream), { tex: 'd', band: [14, 20, 92, 70] }) +
      sh('M30 30 Q18 18 26 6 Q32 20 40 24z M90 30 Q102 18 94 6 Q88 20 80 24z', P.stone2, { ex: 2, w: 2 }) +
      sh('M40 46 Q60 36 80 46 L76 70 Q60 76 44 70z', c(o, P.sky), { ex: 2 }) + eyes(52, 68, 54) + line('M44 46 L56 50 M76 46 L64 50 M52 64 q8 -4 16 0', 2.4);
    return out(s, o, [30, 56, 84], 30);
  };
  A.foe.c5_ventworm = function (o) {   // a worm rising from a vent, steam rings on its back
    o = o || {};
    var s = sh('M20 92 Q20 76 40 76 H80 Q100 76 100 92z', P.stone2, { ex: 2 }) +
      sh('M44 80 Q36 40 54 22 Q66 12 76 24 Q84 40 76 80z', c(o, P.orange), { tex: 'h', band: [70, 14, 14, 70] }) +
      line('M44 60 q14 6 32 0 M46 44 q12 6 28 0', 2.2) + eyes(56, 70, 30) + line('M84 16 q8 -6 4 -12 M92 26 q8 -6 4 -12', 2.2, P.white);
    return out(s, o, [48, 70], 24);
  };
  A.foe.c5_frostguard = function (o) {   // the vault guard: an ice knight with a round leaf shield
    o = o || {};
    var s = sh('M40 92 L44 40 L76 40 L80 92z', c(o, P.sky), { tex: 'h', band: [70, 38, 14, 56] }) +
      sh('M44 40 Q44 12 60 10 Q76 12 76 40z', c(o, P.aqua), { ex: 3 }) + sh('M50 26 h20 v6 h-20z', N, { ex: 0 }) + eyes(56, 64, 30, P.lemon) +
      sh('M8 56 Q8 30 30 30 Q40 56 30 84 Q8 84 8 56z', c(o, P.white), { ex: 3 }) + sh('M22 44 Q32 56 22 72 Q14 56 22 44z', P.lime, { ex: 0, w: 2 }) +
      K.tube('M96 90 L104 20', P.white, 5) + sh('M104 20 l-6 -12 l12 4z', P.aqua, { ex: 2 });
    return out(s, o, [50, 70], 14);
  };
})(typeof window !== 'undefined' ? window : globalThis);
