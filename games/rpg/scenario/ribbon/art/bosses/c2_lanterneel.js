// Pip Ember & Ribbon art: the chapter 2 boss, the Lantern Eel (bosses/c2_lanterneel.js), drawn big (viewBox 0 0 220 200).
// From the foes mock (foes/src/art-bosses-a.js, lanterneel): a long eel rising from the pool, the stolen festival
// lantern hung from a stalk on its brow. The Lure part is its own small drawing (viewBox 0 0 120 96): the glowing stalk
// and the lantern. Both take { flash, frozen, undone }. Palette: kit + the lantern's lemon glow (LOOK.X.glow).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X || { glow: '#ffb46b' };
  function c(o, col) { return o && (o.flash || o === 'flash') ? P.white : col; }   // 'flash': the cut-scene variant id
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2.4 }) + circ(x, y, r * 0.4, N, { ex: 0, w: 1 }); }
  function over(s, o, w) {   // frozen shards / undone cut rope, sized to the viewBox width w
    var k = w / 120, t = '';
    if (o && o.frozen) t += line('M' + 20 * k + ' ' + 20 * k + ' l' + 10 * k + ' ' + 14 * k + ' M' + 96 * k + ' ' + 18 * k + ' l' + -8 * k + ' ' + 16 * k, 3, P.aqua);
    if (o && o.undone) t += line('M' + 6 * k + ' ' + 48 * k + ' Q' + 30 * k + ' ' + 40 * k + ' ' + 52 * k + ' ' + 50 * k + ' M' + 68 * k + ' ' + 46 * k + ' Q' + 90 * k + ' ' + 54 * k + ' ' + 114 * k + ' ' + 44 * k, 3, P.orange);
    return t ? s.replace(/<\/svg>$/, t + '</svg>') : s;
  }
  function lantern(x, y, o) {
    return rect(x - 12, y - 4, 24, 6, P.violet, { ex: 0, w: 2 }) + sh('M' + (x - 16) + ' ' + (y + 4) + ' h32 q4 18 -16 30 q-20 -12 -16 -30z', c(o, P.lemon), { ex: 3, tex: 'h', band: [x + 8, y + 2, 10, 32] }) +
      sh('M' + (x - 4) + ' ' + (y + 10) + ' h8 v14 h-8z', P.white, { ex: 0, w: 1.8 }) + circ(x, y + 6, 6, P.pink, { ex: 0, w: 2 });
  }
  A.foe.c2_eel = function (o) {
    var body = c(o, P.aqua);
    return over(K.wrap('0 0 220 200', sh('M0 190 Q40 172 80 184 Q130 196 170 182 Q200 172 220 186 V200 H0z', P.sky, { ex: 0, w: 2.4 }) +
      tube('M30 196 Q10 120 70 110 Q130 100 120 60', N, 46) + tube('M30 196 Q10 120 70 110 Q130 100 120 60', body, 38) +
      line('M40 170 q14 -8 24 2 M60 124 q12 -10 22 0 M100 96 q12 -4 14 8', 2.4) +
      sh('M150 120 Q190 110 200 150 Q178 140 160 150z', P.violet, { ex: 3, tex: 'h', band: [180, 110, 24, 40] }) +
      sh('M74 66 Q76 22 120 18 Q168 22 172 64 Q166 96 120 100 Q78 96 74 66z', body, { ex: 5, tex: 'h', band: [150, 16, 26, 86] }) +
      sh('M92 76 Q120 100 154 76 Q142 90 120 92 Q100 90 92 76z', P.cream, { ex: 0, w: 2.4 }) + line('M100 80 l4 6 l4 -6 M114 84 l4 6 l4 -6 M128 84 l4 6 l4 -6 M142 80 l-4 6', 2) +
      eye(100, 54, 9, P.white) + eye(142, 54, 9, P.white) +
      tube('M120 22 Q110 0 140 -2', P.violet, 5) + line('M140 -2 V20', 2.4) + lantern(140, 24, o)), o, 220);
  };
  A.foe.c2_lure = function (o) {
    return over(K.wrap('0 0 120 96', '<circle cx="60" cy="52" r="34" fill="' + X.glow + '" opacity=".35"/>' +
      tube('M20 94 Q14 40 60 20', c(o, P.violet), 7) + line('M60 20 V30', 2.4) + lantern(60, 32, o)), o, 120);
  };
})(typeof window !== 'undefined' ? window : globalThis);
