// Pip Star Crew art: the Frost Titan boss in four layered parts (each its own SVG so they move apart):
// the Body (a big ice giant, a root glowing in its chest), the Left and Right Fists, and the Ice Heart (the weak
// point; the ui draws its pink target ring once it opens). Owner: bosses-art job. RPGStarArt.foe.<partId>({ flash, frozen }).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function c(o, col) { return o && o.flash ? P.white : col; }
  A.foe.c5_titanbody = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var s = sh('M40 196 L50 110 Q52 70 105 66 Q158 70 160 110 L170 196z', c(o, P.sky), { ex: 5, tex: 'h', band: [130, 66, 40, 130] }) +
      sh('M70 72 Q66 20 105 12 Q144 20 140 72 Q105 84 70 72z', c(o, P.aqua), { ex: 4, tex: 'h', band: [124, 10, 20, 70] }) +
      sh('M80 18 L88 -4 L98 14 L105 -8 L112 14 L122 -4 L130 18z', P.white, { ex: 3 }) +
      sh('M82 46 l18 -6 l-4 10z', P.lemon, { ex: 0, w: 2 }) + sh('M128 46 l-18 -6 l4 10z', P.lemon, { ex: 0, w: 2 }) + line('M92 62 h26', 2.6) +
      sh('M84 112 Q105 96 126 112 Q130 140 105 150 Q80 140 84 112z', P.peri, { ex: 0, w: 2.4 }) +
      line('M105 104 q-14 14 -4 26 q10 10 -2 22 M105 120 l12 -8', 2.4, P.lime) +
      sh('M56 150 l10 -20 l8 20z M140 150 l8 -22 l10 22z', P.white, { ex: 0, w: 2 });
    return K.wrap('0 -10 210 210', s);
  };
  function fist(o, left) {   // viewBox 0 0 110 120: a big ice fist with knuckle crystals
    o = o || {};
    var s = sh('M20 110 Q10 60 30 40 Q55 24 80 40 Q100 60 90 110z', c(o, P.sky), { ex: 4, tex: 'h', band: [70, 30, 24, 80] }) +
      line('M34 60 q20 -8 42 0 M30 80 q24 -8 50 0', 2.4) +
      sh('M30 40 l6 -18 l8 16z M50 34 l6 -20 l8 18z M70 38 l6 -16 l6 16z', P.white, { ex: 2, w: 2 }) +
      (left ? tube('M86 70 L106 60', P.aqua, 8) : tube('M24 70 L4 60', P.aqua, 8));
    if (o.frozen) s += sh('M40 100 l7 -14 l7 14z', P.white, { ex: 0, w: 2 });
    return K.wrap('0 0 110 120', s);
  }
  A.foe.c5_fistl = function (o) { return fist(o, true); };
  A.foe.c5_fistr = function (o) { return fist(o, false); };
  A.foe.c5_iceheart = function (o) {   // viewBox 0 0 100 100: a faceted heart of ice with the root inside
    o = o || {};
    var s = sh('M50 90 L12 48 Q6 20 30 14 Q44 12 50 26 Q56 12 70 14 Q94 20 88 48z', c(o, P.aqua), { ex: 4, tex: 'h', band: [64, 10, 24, 80] }) +
      line('M50 26 L50 90 M30 14 L50 52 L70 14', 1.6, P.white) + line('M50 40 q-10 10 -2 20 q8 8 -2 18', 2.4, P.lime) +
      circ(50, 50, 6, P.pink, { ex: 0, w: 2 });
    return K.wrap('0 0 100 100', s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
