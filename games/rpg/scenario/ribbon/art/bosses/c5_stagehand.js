// Pip Ember & Ribbon art: the chapter 5 mid boss, the Runaway Stagehand (bosses/c5_stagehand.js), drawn big (0 0 220 200).
// From the foes mock (foes/src/art-bosses-b.js stagehand): a stage machine gone wild: a beam, ropes, pulleys, a crank
// face on a red box, two wheels. The Sandbag Rig part is its own small drawing (0 0 120 96). Both take { flash, frozen, undone }.
// Palette: kit + wood #c98a52, gold #f2c14e, iron #9aa3c7.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', GOLD = '#f2c14e', IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2.4 }) + circ(x, y, r * 0.4, N, { ex: 0, w: 1 }); }
  function state(s, o, k) {
    var over = '';
    if (o && o.frozen) over += '<g transform="scale(' + k + ')">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o && o.undone) over += '<g transform="scale(' + k + ')">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2) + '</g>';
    return over ? s.replace(/<\/svg>$/, over + '</svg>') : s;
  }
  A.foe.c5_stagehand = function (o) {
    o = o || {};
    return state(K.wrap('0 0 220 200', rect(10, 0, 200, 14, WOOD, { ex: 3, tex: 'h', band: [190, 0, 20, 14] }) + line('M40 14 V70 M180 14 V90 M110 14 V40', 2) +
      circ(110, 52, 14, IRON, { ex: 3 }) + circ(110, 52, 5, N, { ex: 0 }) +
      sh('M60 80 h100 v84 h-100z', c(o, P.red), { ex: 5, tex: 'h', band: [140, 80, 20, 84] }) + line('M60 100 h100 M60 144 h100', 2.4, GOLD) +
      sh('M78 104 h64 v34 h-64z', P.cream, { ex: 0, w: 2.4 }) + eye(94, 118, 7, P.lemon) + eye(126, 118, 7, P.lemon) + line('M98 132 h24', 2.4) +
      tube('M160 110 L196 140', IRON, 8) + circ(200, 144, 10, GOLD, { ex: 3 }) + tube('M60 110 L28 150', IRON, 8) + sh('M14 146 l14 4 l-4 14z', IRON, { ex: 2 }) +
      circ(80, 178, 14, IRON, { ex: 3 }) + circ(140, 178, 14, IRON, { ex: 3 }) + circ(80, 178, 4, N, { ex: 0 }) + circ(140, 178, 4, N, { ex: 0 })), o, 1.8);
  };
  A.foe.c5_sandbags = function (o) {   // a rope from the top with two swinging sandbags and a pulley
    o = o || {};
    return state(K.wrap('0 0 120 96', line('M40 0 V40 M84 0 V30', 2) + circ(62, 8, 7, IRON, { ex: 2 }) +
      sh('M26 40 Q40 32 54 40 L58 74 Q40 84 22 74z', c(o, P.sand2), { ex: 3, tex: 'd2' }) + sh('M70 30 Q84 22 98 30 L102 62 Q84 72 66 62z', c(o, P.sand2), { ex: 3, tex: 'd2' }) +
      line('M30 54 h20 M74 44 h20', 2, WOOD)), o, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
