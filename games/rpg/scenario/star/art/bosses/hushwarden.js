// Pip Star Crew art: the Hush Warden boss in four layered parts (each its own SVG so they move apart): the Body
// (a tall steel guard grown through with roots, one wide violet visor), the Shield Core (a round lemon core in a
// ring; it wears the shield glow while up), and two Root Arms (left / right). Plus the hold-out views: the Warden
// seen through the Pod Hall doors (bars across) and its two Root Tips. Owner: bosses-art job.
// RPGStarArt.foe.<partId>({ flash, frozen, broken }). Light mode only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var ROOT = '#7a9a52', ROOT2 = '#5d7a3c';
  function ice(o, pts) { return o && o.frozen ? pts.map(function (p) { return sh('M' + p[0] + ' ' + p[1] + ' l7 -14 l7 14z', P.white, { ex: 0, w: 2 }); }).join('') : ''; }
  function body(o, bars) {
    o = o || {};
    var col = o.flash ? P.white : P.stone;
    var s = tube('M60 200 Q40 150 70 110', ROOT2, 10) + tube('M150 200 Q170 150 140 110', ROOT2, 10) +
      sh('M50 70 Q50 50 70 48 L140 48 Q160 50 160 70 L166 190 L44 190z', col, { ex: 5, tex: 'h', band: [130, 44, 40, 150] }) +
      tube('M60 180 Q90 120 80 60', ROOT, 7) + tube('M150 170 Q120 110 136 56', ROOT, 6) +
      sh('M70 20 Q70 6 90 6 L120 6 Q140 6 140 20 L140 48 L70 48z', o.flash ? P.white : P.peri, { ex: 4, tex: 'h', band: [124, 2, 20, 50] }) +
      sh('M76 22 L134 22 L130 36 L80 36z', P.violet, { ex: 0, w: 2.4 }) + circ(92, 29, 3, P.pink, { ex: 0, w: 1.2 }) + circ(118, 29, 3, P.pink, { ex: 0, w: 1.2 }) +
      rect(92, 150, 26, 30, P.stone2, { ex: 0 }) + ice(o, [[70, 70], [100, 64], [130, 70]]);
    if (bars) s += [30, 70, 110, 150, 190].map(function (x) { return rect(x - 6, 0, 12, 200, P.orange, { ex: 2 }); }).join('');
    return K.wrap('0 -10 210 210', s);
  }
  A.foe.c4_wbody = function (o) { return body(o, false); };
  A.foe.c4_hwarden = function (o) { return body(o, true); };   // behind the closing doors: cannot be hurt
  A.foe.c4_wcore = function (o) {   // viewBox 0 0 100 100
    o = o || {};
    var up = !o.broken;
    return K.wrap('0 0 100 100', (up ? circ(50, 50, 46, P.aqua, { ex: 0, w: 2 }) + circ(50, 50, 40, '#dffbff', { ex: 0, w: 1.6 }) : '') +
      circ(50, 50, 28, o.flash ? P.white : P.lemon, { ex: 4, tex: 'h', band: [60, 20, 20, 60] }) + circ(50, 50, 12, P.orange, { ex: 0, w: 2 }) +
      line('M50 22 V8 M50 78 V92 M22 50 H8 M78 50 H92', 3) + ice(o, [[30, 34], [56, 30]]));
  };
  function arm(o, flip) {   // viewBox 0 0 100 140
    o = o || {};
    var g = tube('M50 140 Q20 100 40 60 Q60 24 30 6', o.flash ? P.white : ROOT2, 14) + tube('M50 140 Q24 100 42 60 Q60 26 32 8', ROOT, 7) +
      sh('M22 4 l-8 -4 l4 12z M38 2 l4 -10 l4 12z', P.cream, { ex: 0, w: 2 }) + rect(36, 80, 24, 16, P.stone2, { ex: 2 }) + line('M40 86 h16', 2) +
      ice(o, [[30, 40], [44, 70]]);
    return K.wrap('0 0 100 140', flip ? '<g transform="translate(100 0) scale(-1 1)">' + g + '</g>' : g);
  }
  A.foe.c4_warm1 = function (o) { return arm(o, false); };
  A.foe.c4_warm2 = function (o) { return arm(o, true); };
  function tip(o, flip) {
    o = o || {};
    var g = tube('M50 120 Q30 80 50 40 Q66 14 46 4', o.flash ? P.white : ROOT2, 12) + sh('M40 6 l6 -10 l6 12z', P.cream, { ex: 0, w: 2 }) +
      circ(48, 60, 6, P.pink, { ex: 2 }) + ice(o, [[36, 40]]);
    return K.wrap('0 0 100 120', flip ? '<g transform="translate(100 0) scale(-1 1)">' + g + '</g>' : g);
  }
  A.foe.c4_htip1 = function (o) { return tip(o, false); };
  A.foe.c4_htip2 = function (o) { return tip(o, true); };
})(typeof window !== 'undefined' ? window : globalThis);
