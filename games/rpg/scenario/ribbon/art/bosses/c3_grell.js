// Pip Ember & Ribbon art: the chapter 3 end boss, Hunter Thorne (bosses/c3_grell.js), drawn big (viewBox 0 0 220 200), and
// his two Hunting Hounds Fang and Snap (foe size, viewBox 0 0 120 96; Snap is a darker coat). From the foes mock
// (foes/src/art-bosses-a.js, the hunter + hound drawings): long coat, pointed hat, crossbow, a net on his belt. The hounds stand as
// their own parts in the fight, so Thorne is drawn here without them. Takes { flash, frozen, undone } (and 'flash').
// Palette: kit + iron #9aa3c7, wood #c98a52, hunter blue #6c6aa8 / #4b3f8f.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var IRON = '#9aa3c7', WOOD = '#c98a52', HUNT = '#6c6aa8', HAT = '#4b3f8f';
  function c(o, col) { return o && (o.flash || o === 'flash') ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2 }) + circ(x, y, r * 0.38, N, { ex: 0, w: 1 }); }
  function state(s, o, k) {
    var t = '';
    if (o && o.frozen) t += line('M' + 20 * k + ' ' + 20 * k + ' l' + 10 * k + ' ' + 14 * k + ' M' + 96 * k + ' ' + 18 * k + ' l' + -8 * k + ' ' + 16 * k, 3, P.aqua);
    if (o && o.undone) t += line('M' + 6 * k + ' ' + 48 * k + ' Q' + 30 * k + ' ' + 40 * k + ' ' + 52 * k + ' ' + 50 * k + ' M' + 68 * k + ' ' + 46 * k + ' Q' + 90 * k + ' ' + 54 * k + ' ' + 114 * k + ' ' + 44 * k, 3, P.orange);
    return t ? s.replace(/<\/svg>$/, t + '</svg>') : s;
  }
  A.foe.c3_grell = function (o) {
    var coat = c(o, HUNT);
    return state(K.wrap('0 0 220 200', sh('M70 70 L50 196 H170 L150 70z', coat, { ex: 5, tex: 'h', band: [140, 70, 30, 130] }) + line('M110 72 V196', 2.4) +
      '<g transform="translate(64 6)">' + K.frontBody(coat, P.skin) + K.frontHead(N, P.skin, 'flat') +
        sh('M24 24 L45 2 L66 24 L72 28 H18z', HAT, { ex: 3, w: 2.4 }) + sh('M14 26 h62 v4 h-62z', HAT, { ex: 0, w: 2 }) +
        line('M36 30 l6 2 M48 32 l6 -2', 2.6) + sh('M30 40 Q45 52 60 40 L58 46 Q45 54 32 46z', P.stone2, { ex: 0, w: 1.8 }) + '</g>' +
      sh('M16 110 h80 v10 h-80z', WOOD, { ex: 3, w: 2.4 }) + sh('M10 100 Q4 116 10 130 L20 116z', IRON, { ex: 2, w: 2 }) + sh('M100 104 l14 12 l-14 12z', IRON, { ex: 2, w: 2 }) +
      line('M14 106 L96 116 M14 126 L96 116', 1.8) +
      sh('M150 140 q30 -6 40 16 q-6 24 -36 18z', P.sand, { ex: 3, tex: 'd2' }) + line('M156 146 l24 20 M164 140 l16 30', 1.6) + circ(110, 130, 6, P.lemon, { ex: 0, w: 2 })), o, 220 / 120);
  };
  function hound(coatCol) {
    return function (o) {
      var coat = c(o, coatCol);
      return state(K.wrap('0 0 120 96', line('M34 78 v14 M50 80 v12 M74 80 v12 M90 78 v14', 4.2) +
        sh('M30 56 Q30 36 60 36 Q96 38 100 58 Q100 82 64 82 Q30 82 30 56z', coat, { tex: 'h', band: [84, 34, 20, 50] }) +
        sh('M100 50 L116 30 L110 60z', coat, { ex: 2 }) +
        sh('M6 40 L10 14 L24 28 L36 14 L42 40 Q44 62 24 64 Q6 62 6 40z', coat, { ex: 3 }) + rect(30, 44, 70, 8, P.red, { ex: 0, w: 2 }) +
        eye(16, 40, 3, P.lemon) + eye(32, 40, 3, P.lemon) + sh('M16 52 h16 l-8 8z', N, { ex: 0 })), o, 1);
    };
  }
  A.foe.c3_fang = hound(P.sand2);
  A.foe.c3_snap = hound(P.stone2);
})(typeof window !== 'undefined' ? window : globalThis);
