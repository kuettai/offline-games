// Pip Ember & Ribbon art: the chapter 4 mid boss, the Lantern Stag (bosses/c4_hollowstag.js), drawn big (viewBox 0 0 220 200).
// From the foes mock (foes/src/art-bosses-a.js hollowstag): a huge stag with an empty ribcage, blue fire in its antlers.
// The Antler Lanterns part is its own small drawing (0 0 120 96). Both take { flash, frozen, undone } (a cut rope when Undone).
// Palette: kit + bone #f3ead2, hollow violet #5a4f9e; the blue fire is kit sky.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var BONE = '#f3ead2';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function state(s, o, k) {   // the same overlays as the plain foes, scaled by k for the bigger viewBox
    var over = '';
    if (o && o.frozen) over += '<g transform="scale(' + k + ')">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o && o.undone) over += '<g transform="scale(' + k + ')">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2) + '</g>';
    return over ? s.replace(/<\/svg>$/, over + '</svg>') : s;
  }
  function antler(m) {
    var t = m ? 'translate(220 0) scale(-1 1)' : '';
    return '<g transform="' + t + '">' + tube('M96 40 Q70 20 60 -2', BONE, 7) + tube('M76 22 Q60 22 46 12', BONE, 6) + tube('M66 8 Q50 4 44 -6', BONE, 5) +
      circ(46, 12, 6, P.sky, { ex: 0, w: 2 }) + circ(60, -2, 5, P.sky, { ex: 0, w: 2 }) + '</g>';
  }
  A.foe.c4_stag = function (o) {
    o = o || {};
    return state(K.wrap('0 0 220 200', antler(0) + antler(1) + line('M70 150 v46 M96 156 v40 M128 156 v40 M152 150 v46', 9) + line('M70 150 v46 M96 156 v40 M128 156 v40 M152 150 v46', 5, BONE) +
      sh('M40 110 Q46 74 110 72 Q174 74 180 110 Q176 160 110 162 Q44 160 40 110z', c(o, '#5a4f9e'), { ex: 5, tex: 'd2' }) +
      sh('M70 96 Q110 84 150 96 L144 146 Q110 154 76 146z', N, { ex: 0 }) +
      line('M84 100 q-6 20 0 40 M98 96 q-6 24 0 52 M122 96 q6 24 0 52 M136 100 q6 20 0 40', 4, BONE) + circ(110, 122, 9, P.sky, { ex: 0, w: 2.4 }) +
      sh('M86 34 Q86 66 110 82 Q134 66 134 34 Q122 22 110 22 Q98 22 86 34z', c(o, BONE), { ex: 4, tex: 'h', band: [124, 20, 12, 64] }) +
      sh('M94 44 l10 4 l-10 6z', N, { ex: 0 }) + sh('M126 44 l-10 4 l10 6z', N, { ex: 0 }) + circ(100, 48, 2.4, P.sky, { ex: 0, w: 0 }) + circ(120, 48, 2.4, P.sky, { ex: 0, w: 0 }) +
      line('M104 70 h12', 2.4)), o, 1.8);
  };
  A.foe.c4_lanterns = function (o) {   // a branch of antler with three blue-fire lanterns hung on it
    o = o || {};
    var s = tube('M8 70 Q40 30 112 24', BONE, 6) + tube('M40 46 Q44 30 36 14', BONE, 4) + tube('M76 32 Q84 20 80 6', BONE, 4);
    [[30, 62], [64, 46], [98, 36]].forEach(function (p) {
      s += line('M' + p[0] + ' ' + (p[1] - 10) + ' v8', 2) + circ(p[0], p[1] + 6, 10, c(o, P.sky), { ex: 2, w: 2 }) + circ(p[0], p[1] + 6, 4, P.white, { ex: 0, w: 0 });
    });
    return state(K.wrap('0 0 120 96', s), o, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
