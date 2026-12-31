// Pip Ember & Ribbon art: the chapter 5 end boss, the Gilded Puppet (bosses/c5_gildedpuppet.js), drawn big (0 0 220 200).
// From the foes mock's Golden Marionette (foes/src/art-bosses-b.js marionette): a giant gold puppet on strings from a
// beam, a red skirt, Madame Ostra's purple box on its back. Its parts, the Left Hand and Ostra's Box, are small drawings
// (0 0 120 96). All take { flash, frozen, undone }. Palette: kit + wood #c98a52, gold #f2c14e, box purple #7a3f8f.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', GOLD = '#f2c14e', BOX = '#7a3f8f';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function state(s, o, k) {
    var over = '';
    if (o && o.frozen) over += '<g transform="scale(' + k + ')">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o && o.undone) over += '<g transform="scale(' + k + ')">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2) + '</g>';
    return over ? s.replace(/<\/svg>$/, over + '</svg>') : s;
  }
  A.foe.c5_puppet = function (o) {
    o = o || {};
    var g = c(o, GOLD);
    return state(K.wrap('0 0 220 200', rect(30, 0, 160, 10, WOOD, { ex: 3 }) + line('M50 10 V96 M170 10 V96 M80 10 V30 M140 10 V30 M110 10 V20', 1.4) +
      sh('M150 40 h50 v40 h-50z', BOX, { ex: 4, tex: 'h', band: [188, 40, 12, 40] }) + sh('M160 46 h30 v14 h-30z', P.cream, { ex: 0, w: 2 }) +
      circ(170, 52, 3, N, { ex: 0 }) + circ(180, 52, 3, N, { ex: 0 }) + sh('M164 40 Q175 26 186 40z', P.pink, { ex: 0, w: 2 }) +
      tube('M82 82 L50 96', g, 12) + tube('M138 82 L170 96', g, 12) + circ(48, 98, 9, g, { ex: 3 }) + circ(172, 98, 9, g, { ex: 3 }) +
      tube('M96 150 L86 194', g, 12) + tube('M124 150 L134 194', g, 12) +
      sh('M80 74 h60 l10 80 h-80z', g, { ex: 5, tex: 'h', band: [130, 72, 22, 84] }) + sh('M70 140 L150 140 L172 170 L48 170z', P.red, { ex: 4, tex: 'h', band: [150, 140, 24, 30] }) +
      line('M110 76 V138 M80 100 h60', 2) + circ(110, 108, 6, P.pink, { ex: 0, w: 2 }) +
      sh('M86 50 Q86 20 110 20 Q134 20 134 50 Q134 74 110 76 Q86 74 86 50z', g, { ex: 4, tex: 'h', band: [124, 18, 12, 60] }) +
      line('M110 22 V72', 1.4) + circ(98, 46, 5, P.white, { ex: 0, w: 2 }) + circ(122, 46, 5, P.white, { ex: 0, w: 2 }) +
      circ(98, 46, 2, N, { ex: 0 }) + circ(122, 46, 2, N, { ex: 0 }) + circ(94, 58, 3.6, P.pink, { ex: 0, w: 0 }) + circ(126, 58, 3.6, P.pink, { ex: 0, w: 0 }) +
      line('M100 64 h20 M100 64 v8 M120 64 v8', 2) + sh('M90 22 L100 4 L110 18 L120 4 L130 22z', P.pink, { ex: 2, w: 2 })), o, 1.8);
  };
  A.foe.c5_hand = function (o) {   // a big gold wooden hand on two strings
    o = o || {};
    return state(K.wrap('0 0 120 96', line('M44 0 V30 M76 0 V26', 1.4) +
      sh('M34 50 Q30 30 44 30 L46 10 Q52 6 54 12 L56 30 L60 6 Q66 4 68 10 L68 30 L76 10 Q82 10 82 16 L78 40 Q92 36 94 44 Q82 56 78 74 Q60 90 40 80 Q30 70 34 50z', c(o, GOLD), { ex: 4, tex: 'h', band: [84, 6, 14, 84] }) +
      line('M50 60 q10 6 22 0', 2)), o, 1);
  };
  A.foe.c5_box = function (o) {   // Ostra's purple box with a little window, her pink fan sticking out
    o = o || {};
    return state(K.wrap('0 0 120 96', sh('M20 30 h80 v56 h-80z', c(o, BOX), { ex: 4, tex: 'h', band: [92, 30, 16, 56] }) + sh('M34 40 h52 v20 h-52z', P.cream, { ex: 0, w: 2 }) +
      circ(50, 50, 4, N, { ex: 0 }) + circ(70, 50, 4, N, { ex: 0 }) + sh('M38 30 Q60 6 82 30z', P.pink, { ex: 2, w: 2 }) +
      sh('M96 40 L116 24 L114 46z', P.pink, { ex: 2, w: 2 }) + line('M20 72 h80', 2.4, GOLD)), o, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
