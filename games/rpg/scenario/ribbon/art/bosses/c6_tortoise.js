// Pip Ember & Ribbon art: the chapter 6 mid boss, the Siege Tortoise (bosses/c6_tortoise.js). From the foes mock's
// siegetortoise (foes/src/art-bosses-b.js), split in two parts: the Shell (the war tortoise, viewBox 0 0 220 200) and
// the Catapult (the tower on its shell, its own small drawing, viewBox 0 0 120 96). Palette: kit + shell #6fbf8f,
// wood #c98a52, iron #9aa3c7.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var SHELL = '#6fbf8f', WOOD = '#c98a52', IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2.4 }) + circ(x, y, r * 0.4, N, { ex: 0, w: 1 }); }
  function over(s, o, box) {   // frozen shards and the cut rope (undone), scaled to the box
    var k = box / 120, add = '';
    if (o && o.frozen) add += '<g transform="scale(' + k + ')">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o && o.undone) add += '<g transform="scale(' + k + ')">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2) + '</g>';
    return add ? s.replace(/<\/svg>$/, add + '</svg>') : s;
  }
  var F = A.foe;
  // The Shell: a war tortoise in a plated shell, an iron collar, a red war-saddle where the tower stands.
  F.c6_shell = function (o) {
    o = o || {};
    return over(K.wrap('0 0 220 200', line('M50 160 v34 M80 166 v28 M140 166 v28 M170 160 v34', 12) +
      line('M50 160 v34 M80 166 v28 M140 166 v28 M170 160 v34', 7, SHELL) +
      sh('M30 132 Q4 128 4 106 Q6 84 28 84 Q46 88 48 118z', c(o, SHELL), { ex: 3 }) + sh('M10 92 h34 v8 h-34z', IRON, { ex: 0, w: 2 }) +
      eye(18, 106, 4.4, P.lemon) + line('M10 120 q8 4 16 0', 2.2) +
      sh('M26 150 Q30 80 110 76 Q190 80 196 150z', c(o, SHELL), { ex: 5, tex: 'h', band: [170, 74, 30, 80] }) +
      line('M60 150 L74 98 L110 88 L146 98 L160 150 M74 98 L110 120 L146 98 M110 120 V150', 2.6) +
      sh('M22 150 h178 v10 h-178z', IRON, { ex: 2, w: 2 }) + circ(50, 155, 2.4, P.lemon, { ex: 0, w: 1 }) + circ(110, 155, 2.4, P.lemon, { ex: 0, w: 1 }) +
      circ(170, 155, 2.4, P.lemon, { ex: 0, w: 1 }) + sh('M80 84 h60 v10 h-60z', P.red, { ex: 2, w: 2 }) + sh('M196 140 l18 6 l-18 6z', c(o, SHELL), { ex: 2 })), o, 220);
  };
  // The Catapult: a wooden tower with an iron band, its throwing arm cocked back with a stone in the cup.
  F.c6_catapult = function (o) {
    o = o || {};
    return over(K.wrap('0 0 120 96', rect(32, 40, 48, 50, c(o, WOOD), { ex: 3, tex: 'h', band: [68, 40, 12, 50] }) + line('M32 56 h48 M32 72 h48 M44 40 v50', 2) +
      rect(28, 32, 56, 10, IRON, { ex: 2, w: 2 }) + rect(46, 18, 20, 14, P.red, { ex: 2, w: 2 }) + line('M56 18 V8', 2) + sh('M56 8 l12 4 l-12 4z', P.red, { ex: 0, w: 1.6 }) +
      tube('M56 30 L104 8', c(o, WOOD), 6) + sh('M98 2 h16 v12 h-16z', P.stone2, { ex: 2 }) + circ(106, 0, 6, P.stone, { ex: 0, w: 2 }) +
      circ(56, 30, 4, IRON, { ex: 0, w: 2 }) + circ(40, 90, 5, WOOD, { ex: 0, w: 2 }) + circ(72, 90, 5, WOOD, { ex: 0, w: 2 })), o, 120);
  };
})(typeof window !== 'undefined' ? window : globalThis);
