// Pip Star Crew art: the Hush Core boss, three forms, each part its own SVG so the parts move apart.
// Form 1: the Hush Shell (a huge grey seed case with a closed eye) and four Roots (green, curled).
// Form 2: the Hush Core (a hull sphere with a lemon band) and two Eyes (left / right, lemon iris, the Twin Glare).
// Form 3: the Hush Heart (small, bright, with leaf hints: it can be calmed). No sad or scary faces.
// RPGStarArt.foe.c6_shell / c6_root / c6_core / c6_eyel / c6_eyer / c6_heart ({ flash, frozen }). Owner: bosses-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var METAL = '#dfe4f2', HUSH = '#cfc8ef', LEAF = '#7cbf59', LEAF2 = '#5f9e44';
  function f(o, col) { return o && (o.flash || o.frozen) ? P.white : col; }
  function ice(pts) { return pts.map(function (p) { return sh('M' + p[0] + ' ' + p[1] + ' l7 -14 l7 14z', P.white, { ex: 0, w: 2 }); }).join(''); }
  A.foe.c6_shell = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var s = sh('M105 0 Q190 30 186 120 Q176 190 105 196 Q34 190 24 120 Q20 30 105 0z', f(o, HUSH), { ex: 6, tex: 'h', band: [140, 0, 50, 200] }) +
      line('M105 4 Q80 100 105 192 M105 4 Q130 100 105 192 M40 60 Q105 80 170 60 M30 140 Q105 160 180 140', 2.4) +
      sh('M70 104 Q105 84 140 104 Q105 122 70 104z', P.white, { ex: 0, w: 2.4 }) + line('M74 104 Q105 116 136 104', 3) +
      circ(160, 40, 6, P.lemon, { ex: 0, w: 1.6 }) + circ(48, 168, 5, P.lemon, { ex: 0, w: 1.6 });
    if (o.frozen) s += ice([[60, 40], [130, 30], [96, 160]]);
    return K.wrap('0 -10 210 210', s);
  };
  A.foe.c6_root = function (o) {   // viewBox 0 0 120 96: one curled root
    o = o || {};
    var s = tube('M20 96 Q10 50 50 44 Q90 40 84 14', f(o, LEAF2), 14) + tube('M20 96 Q10 50 50 44 Q90 40 84 14', f(o, LEAF), 8) +
      sh('M76 4 q16 -4 18 10 q-10 8 -18 -10z', f(o, LEAF), { ex: 2 }) + line('M30 70 l-10 -4 M54 44 l2 -10', 2.4);
    if (o.frozen) s += ice([[30, 50], [70, 30]]);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.c6_core = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var s = tube('M20 190 Q40 150 70 160', LEAF2, 10) + tube('M190 190 Q170 150 140 160', LEAF2, 10) +
      circ(105, 96, 84, f(o, METAL), { ex: 6, tex: 'h', band: [150, 10, 40, 180] }) +
      sh('M22 96 Q105 120 188 96 V112 Q105 136 22 112z', P.lemon, { ex: 0, w: 2.4 }) +
      circ(105, 60, 16, P.white, { ex: 0, w: 2.4 }) + circ(105, 60, 6, P.violet, { ex: 0, w: 1.4 }) + line('M70 150 Q105 164 140 150', 3);
    if (o.frozen) s += ice([[60, 40], [140, 50], [100, 150]]);
    return K.wrap('0 -10 210 210', s);
  };
  function eye(left, o) {   // viewBox 0 0 120 120: a round eye on a stalk; the iris looks inward
    o = o || {};
    var dx = left ? 8 : -8, s = tube(left ? 'M110 110 Q70 100 60 70' : 'M10 110 Q50 100 60 70', METAL, 8) +
      circ(60, 50, 36, f(o, METAL), { ex: 5, tex: 'h', band: [76, 14, 20, 72] }) + circ(60, 50, 24, P.white, { ex: 0, w: 2.4 }) +
      circ(60 + dx, 50, 12, P.lemon, { ex: 0, w: 2 }) + circ(60 + dx, 50, 5, N, { ex: 0 }) + rect(24, 20, 72, 6, P.violet, { ex: 0, w: 1.6 });
    if (o.frozen) s += ice([[40, 30], [70, 70]]);
    return K.wrap('0 0 120 120', s);
  }
  A.foe.c6_eyel = function (o) { return eye(true, o); };
  A.foe.c6_eyer = function (o) { return eye(false, o); };
  A.foe.c6_heart = function (o) {   // viewBox 0 0 160 160: a small bright heart in a ring of leaves
    o = o || {};
    var s = '';
    [[30, 80, -1], [130, 80, 1], [80, 26, 0]].forEach(function (p) { s += sh('M' + p[0] + ' ' + p[1] + ' q' + (p[2] * 16) + ' -18 ' + (p[2] * 4 + 14) + ' -6 q-6 14 -' + (14 - p[2] * 4) + ' 6z', LEAF, { ex: 2, w: 2 }); });
    s += sh('M80 140 C30 110 20 70 46 52 C64 40 78 52 80 64 C82 52 96 40 114 52 C140 70 130 110 80 140z', f(o, P.pink), { ex: 5, tex: 'h', band: [104, 44, 30, 96] }) +
      circ(66, 80, 5, N, { ex: 0 }) + circ(94, 80, 5, N, { ex: 0 }) + line('M70 98 q10 6 20 0', 2.6) + circ(110, 60, 6, P.white, { ex: 0, w: 1.6 });
    if (o.frozen) s += ice([[50, 70], [100, 64]]);
    return K.wrap('0 0 160 160', s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
