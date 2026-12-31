// Pip Ember & Ribbon art: the chapter 4 end boss, The Shade (bosses/c4_shade.js), drawn big (viewBox 0 0 220 200).
// From the foes mock (foes/src/art-bosses-a.js shade): Soren's own shape in black, lopsided torn cloak, sword hilt over
// the right shoulder, the crown-band, ember eyes and ember cracks on the left hand, smoke at the feet. Drawn here with
// kit shapes (the mock borrowed its own hero drawer). Takes { flash, frozen, undone }.
// Palette: shade navy #2a2560, shade violet #4b3f8f, ONE accent: ember #ff7a3c.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var DARK = '#2a2560', SHV = '#4b3f8f', EMB = '#ff7a3c';
  function c(o, col) { return o && o.flash ? P.white : col; }
  A.foe.c4_shadebody = function (o) {
    o = o || {};
    var d = c(o, DARK);
    var s = '<circle cx="110" cy="110" r="92" fill="' + SHV + '" opacity=".25"/>' +
      tube('M150 20 L132 70', SHV, 6) + sh('M144 14 h14 v8 h-14z', SHV, { ex: 0, w: 1.6 }) +                     // the hilt over his shoulder
      sh('M70 70 L58 190 L150 190 L142 70z', d, { ex: 4, tex: 'd2' }) +                                         // the body
      sh('M70 70 L40 120 L52 176 L74 150z', d, { ex: 3 }) +                                                     // the torn cloak, one side
      tube('M72 80 L56 136', d, 14) + tube('M140 80 L156 136', d, 14) +
      circ(56, 142, 9, d, { ex: 2 }) + line('M50 136 l6 6 l-2 6 l6 4', 2.4, EMB) +                              // ember cracks on the left hand
      sh('M106 22 C130 22 140 40 138 58 C136 74 124 84 106 84 C88 84 76 74 74 58 C72 40 82 22 106 22z', d, { ex: 4 }) +
      sh('M76 42 C80 14 132 14 136 42 C124 30 90 30 76 42z', SHV, { ex: 0, w: 2 }) + line('M78 36 Q106 28 134 36', 3, '#c9cbe0') +   // hair + crown-band
      sh('M88 52 l12 2 l-12 5z', EMB, { ex: 0, w: 1.4 }) + sh('M124 52 l-12 2 l12 5z', EMB, { ex: 0, w: 1.4 }) +
      line('M40 186 q-12 -14 0 -26 M176 188 q12 -16 -2 -28 M110 196 q-10 -6 0 -14', 3.4, SHV);
    var over = '';
    if (o.frozen) over += '<g transform="scale(1.8)">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o.undone) over += '<g transform="scale(1.8)">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + '</g>';
    return K.wrap('0 0 220 200', s + over);
  };
})(typeof window !== 'undefined' ? window : globalThis);
