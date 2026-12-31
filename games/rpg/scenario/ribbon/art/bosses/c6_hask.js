// Pip Ember & Ribbon art: the chapter 6 end boss, General Hask (bosses/c6_hask.js), drawn big (viewBox 0 0 220 200).
// From the foes mock's hask (foes/src/art-bosses-b.js): a kit person scaled up, grey beard, battered plate, a banner
// spear with a sky-blue banner. Palette: kit + wood #c98a52, iron #9aa3c7, grey #d6d2cc.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var WOOD = '#c98a52', IRON = '#9aa3c7', GREY = '#d6d2cc';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function big(x, s, coat, hair, mood, extra) {
    return '<g transform="translate(' + x + ' 6) scale(' + s + ')">' + K.frontBody(coat, P.skin) + K.frontHead(hair, P.skin, mood || 'flat') + (extra || '') + '</g>';
  }
  function helm(col, plume) {
    return sh('M26 30 C24 10 34 4 45 4 C56 4 66 10 64 30 L58 30 L58 22 H32 V30z', col, { ex: 2, tex: 'h', band: [54, 0, 12, 32] }) + line('M45 4 V22', 1.6) +
      sh('M45 4 Q52 -14 72 -10 Q58 0 50 6z', plume, { ex: 2, w: 2 });
  }
  A.foe.c6_general = function (o) {
    o = o || {};
    var s = K.wrap('0 0 220 200', tube('M176 196 L186 6', WOOD, 6) + sh('M186 6 L176 -8 L196 -8z', IRON, { ex: 2, w: 2 }) +
      sh('M186 14 h30 l-6 14 l6 14 h-30z', P.sky, { ex: 3, tex: 'h', band: [206, 14, 10, 28] }) + line('M194 22 l8 6 l-8 6', 1.8, P.white) +
      big(50, 1.45, c(o, IRON), null, 'flat', helm(IRON, GREY) + line('M34 10 l6 8 M58 14 l-4 6', 1.6) +
        sh('M30 34 Q45 56 60 34 Q60 50 45 54 Q30 50 30 34z', GREY, { ex: 0, w: 2 }) +
        line('M36 28 l6 2 M48 30 l6 -2', 2.4) + sh('M22 48 h46 v8 h-46z', P.red, { ex: 0, w: 2 }) + sh('M30 64 h30 v24 h-30z', P.stone, { ex: 0, w: 2 }) +
        line('M34 70 l6 6 M52 80 l4 -6 M24 96 l6 -4', 1.6) + sh('M16 56 L28 52 L26 70 L14 66z', IRON, { ex: 0, w: 1.6 }) + sh('M74 56 L62 52 L64 70 L76 66z', IRON, { ex: 0, w: 1.6 })));
    var add = '';
    if (o.frozen) add += '<g transform="scale(1.83)">' + line('M20 20 l10 14 M96 18 l-8 16 M58 6 v14', 3, P.aqua) + '</g>';
    if (o.undone) add += '<g transform="scale(1.83)">' + line('M6 48 Q30 40 52 50 M68 46 Q90 54 114 44', 3, P.orange) + line('M52 50 l6 -6 M68 46 l-6 6', 2) + '</g>';
    return add ? s.replace(/<\/svg>$/, add + '</svg>') : s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
