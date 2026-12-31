// Pip Ember & Ribbon art: the optional boss The Old Kiln (bosses/c7_kiln.js), drawn big (viewBox 0 0 220 200): a great
// stone kiln with a face (glowing eye slots, a fire-mouth door), a chimney with smoke, two lava arms. From the foes mock
// (art-bosses-b.js kiln). Palette: kit + LOOK.X ember / glow + smoke #c9c4dd.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, SMOKE = '#c9c4dd';
  function c(o, col) { return o && o.flash ? P.white : col; }
  A.foe.c7_kilnf = function (o) {
    var over = '';
    if (o && o.frozen) over += line('M40 30 l14 20 M180 26 l-12 22 M110 10 v20', 3.4, P.aqua);
    if (o && o.undone) over += line('M10 100 Q60 86 104 102 M116 96 Q160 110 210 92', 3.4, P.orange) + line('M104 102 l8 -8 M116 96 l-8 8', 2.4);
    return K.wrap('0 0 220 200', tube('M40 110 Q10 140 20 180', X.ember, 16) + tube('M180 110 Q210 140 200 180', X.ember, 16) +
      line('M30 130 l-6 6 M190 130 l6 6 M22 160 l-4 4 M198 160 l4 4', 2, P.lemon) +
      circ(20, 184, 12, P.red, { ex: 3 }) + circ(200, 184, 12, P.red, { ex: 3 }) +
      sh('M40 196 L52 60 Q110 20 168 60 L180 196z', c(o, P.stone2), { ex: 5, tex: 'h', band: [150, 30, 30, 170] }) +
      line('M52 100 h116 M48 140 h124 M70 60 v40 M110 100 v40 M150 60 v40 M90 140 v56 M130 140 v56', 2) +
      rect(94, 6, 32, 34, P.stone, { ex: 3 }) + circ(104, 0, 8, SMOKE, { ex: 0, w: 2 }) + circ(118, -8, 6, SMOKE, { ex: 0, w: 2 }) +
      sh('M70 150 Q110 120 150 150 L150 196 H70z', N, { ex: 0 }) + sh('M80 196 Q90 160 110 154 Q130 160 140 196z', X.ember, { ex: 0, w: 2 }) +
      sh('M96 196 Q104 176 110 172 Q118 176 124 196z', P.lemon, { ex: 0, w: 1.6 }) +
      sh('M74 82 h26 v12 h-26z', X.ember, { ex: 0, w: 2 }) + sh('M120 82 h26 v12 h-26z', X.ember, { ex: 0, w: 2 }) +
      circ(87, 88, 3, P.lemon, { ex: 0, w: 1 }) + circ(133, 88, 3, P.lemon, { ex: 0, w: 1 }) + line('M70 74 l30 6 M150 74 l-30 6', 3) + over);
  };
})(typeof window !== 'undefined' ? window : globalThis);
