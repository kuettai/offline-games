// Pip Ember & Ribbon art: the chapter 7 end boss, Varek (bosses/c7_varek.js), drawn big (viewBox 0 0 220 200): grey
// plate, a red cape, the spiked crown, a greatsword wreathed in black ember. From the foes mock (art-bosses-b.js varek).
// Palette: kit + LOOK.X gold / ember + plate #a7a3b4 + the Shade's smoke #2a2440.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, GOLD = X.gold, PLATE = '#a7a3b4', SMOKE = '#2a2440';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function W(s, o) {
    var over = '';
    if (o && o.frozen) over += line('M40 30 l14 20 M180 26 l-12 22 M110 10 v20', 3.4, P.aqua);
    if (o && o.undone) over += line('M10 100 Q60 86 104 102 M116 96 Q160 110 210 92', 3.4, P.orange) + line('M104 102 l8 -8 M116 96 l-8 8', 2.4);
    return K.wrap('0 0 220 200', s + over);
  }
  // A curl of black ember smoke rising from x,y.
  function wisp(x, y, k) {
    return sh('M' + x + ' ' + y + ' q' + -10 * k + ' ' + -8 * k + ' ' + -2 * k + ' ' + -20 * k + ' q' + 2 * k + ' ' + 8 * k + ' ' + 8 * k + ' ' + 8 * k +
      ' q' + 4 * k + ' ' + 8 * k + ' ' + -6 * k + ' ' + 12 * k + 'z', SMOKE, { ex: 0, w: 1.4 }) + circ(x - 2 * k, y - 22 * k, 1.8, X.ember, { ex: 0, w: 0.8 });
  }
  A.foe.c7_varekf = function (o) {
    var crown = sh('M28 12 L32 -6 L39 6 L45 -10 L51 6 L58 -6 L62 12z', GOLD, { ex: 2, w: 2 }) + circ(45, 4, 2.4, P.red, { ex: 0, w: 1 });
    var body = '<g transform="translate(36 6) scale(1.45)">' + K.frontBody(c(o, PLATE), P.skin) +
      sh('M14 50 Q30 40 38 54 L26 64z', c(o, PLATE), { ex: 2, w: 2 }) + sh('M76 50 Q60 40 52 54 L64 64z', c(o, PLATE), { ex: 2, w: 2 }) +
      line('M18 50 Q30 44 34 56 M72 50 Q60 44 56 56', 2, GOLD) + sh('M34 46 h22 v8 h-22z', PLATE, { ex: 0, w: 1.8 }) + line('M30 80 h30 M30 92 h30', 1.8) +
      K.frontHead(null, P.skin, 'flat') + sh('M27 26 C24 8 36 4 47 5 C60 6 66 12 63 26 C58 16 50 14 44 15 C36 16 30 20 27 26z', '#3d2a2a', { ex: 0, w: 2.2 }) +
      line('M36 26 l7 3 M47 29 l7 -3', 2.8) + crown + '</g>';
    return W(sh('M70 70 L40 196 H180 L150 70z', P.red, { ex: 5, tex: 'h', band: [150, 70, 30, 130] }) + line('M80 120 L70 190 M140 120 L150 190', 1.6, X.velvet2) +
      tube('M168 36 L200 196', N, 16) + tube('M168 36 L200 196', SMOKE, 10) + line('M172 60 l8 10 M178 90 l6 10 M184 120 l6 10 M190 150 l6 10', 2.4, X.ember) +
      wisp(176, 70, 1) + wisp(188, 120, 0.9) + wisp(196, 170, 0.8) + wisp(160, 50, 0.7) +
      sh('M156 26 h24 v10 h-24z', GOLD, { ex: 2 }) + body + circ(162, 40, 7, P.skin, { ex: 0, w: 2 }), o);
  };
})(typeof window !== 'undefined' ? window : globalThis);
