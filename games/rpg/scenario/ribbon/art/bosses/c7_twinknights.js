// Pip Ember & Ribbon art: the chapter 7 mid boss, the Twin Gate Knights (bosses/c7_twinknights.js), two parts drawn big
// (viewBox 0 0 220 200 each): c7_white (White Knight, left) and c7_black (Black Knight, right), two tall knights linked
// by one great chain; each part carries its half of the chain out to the inner edge so the pair reads as one link.
// From the foes mock (foes/src/art-bosses-b.js twinknights). Palette: kit + LOOK.X gold + iron #9aa3c7, coal #3b3760.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var X = A.X, GOLD = X.gold, IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function W(s, o) {
    var over = '';
    if (o && o.frozen) over += line('M40 30 l14 20 M180 26 l-12 22 M110 10 v20', 3.4, P.aqua);
    if (o && o.undone) over += line('M10 100 Q60 86 104 102 M116 96 Q160 110 210 92', 3.4, P.orange) + line('M104 102 l8 -8 M116 96 l-8 8', 2.4);
    return K.wrap('0 0 220 200', s + over);
  }
  function chain(x0, x1, y) {
    var s = '', n = 7;
    for (var i = 0; i < n; i++) {
      var x = x0 + (x1 - x0) * i / (n - 1), yy = y + Math.sin(i / (n - 1) * Math.PI) * 10, v = i % 2;
      var e = '<ellipse cx="' + x.toFixed(1) + '" cy="' + yy.toFixed(1) + '" rx="' + (v ? 5 : 10) + '" ry="' + (v ? 8 : 6) + '" fill="none" stroke="';
      s += e + N + '" stroke-width="8"/>' + e + IRON + '" stroke-width="4"/>';
    }
    return s;
  }
  // A tall knight in person coords (viewBox -4 -6 98 130), scaled up: closed helm with a crest, spear, kite shield.
  function knight(col, trim, dark) {
    var lit = dark ? X.ember : P.sky;
    var helm = sh('M26 32 C24 6 34 -2 45 -2 C56 -2 66 6 64 32 L58 34 H32z', col, { ex: 2, tex: 'h', band: [54, -4, 12, 40] }) +
      sh('M32 18 h26 v5 h-26z', N, { ex: 0 }) + line('M45 -2 V16', 1.6) + sh('M40 -2 Q45 -22 50 -2z', trim, { ex: 1, w: 1.8 }) +
      circ(38, 20.5, 1.6, lit, { ex: 0, w: 1 }) + circ(52, 20.5, 1.6, lit, { ex: 0, w: 1 });
    return '<g transform="translate(47 10) scale(1.38)">' + tube('M78 70 L84 -10', IRON, 4) + sh('M84 -10 l-6 -12 l12 0z', IRON, { ex: 0, w: 2 }) +
      K.frontBody(col, col) + line('M22 60 L68 60 M30 48 L45 60 L60 48', 2, trim) + sh('M30 100 h30 l-4 20 h-22z', col, { ex: 0, w: 1.8 }) +
      K.frontHead(null, col, 'flat') + helm +
      sh('M4 56 h24 v34 l-12 10 l-12 -10z', trim, { ex: 2, w: 2 }) + line('M16 58 V96 M6 70 H26', 2, GOLD) + '</g>';
  }
  A.foe.c7_white = function (o) { return W(chain(170, 222, 150) + knight(c(o, '#f4f2ff'), P.sky, false), o); };
  A.foe.c7_black = function (o) { return W(chain(-2, 50, 150) + '<g transform="translate(220 0) scale(-1 1)">' + knight(c(o, '#3b3760'), P.red, true) + '</g>', o); };
})(typeof window !== 'undefined' ? window : globalThis);
