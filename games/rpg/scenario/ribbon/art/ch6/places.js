// Pip Ember & Ribbon art: chapter 6 backdrops (the Old Ferry at dawn, the hill over Thornfield, Thornfield, the night
// camp, the Valley Front, the old well, the supply wagon), the fight stages, the route map ground (mapBg.valley) and
// its new props (mapDeco tent, thorn, catapult). Uses A.paint from art/places.js, the same shape as art/ch1/places.js.
// Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330. Palette (closed): kit names + LOOK.X + NIGHT + DAWN.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var NIGHT = ['#6d5f8e', '#5a4d7c', '#483d69', '#352d52'];
  var DAWN = ['#fbe3c4', '#f6c9a0', '#eea48f', '#c98aa6'];
  var WOOD = '#c98a52', IRON = '#9aa3c7', WHEAT = '#e6c07a';
  // A tent (base centre x, ground y, size k), a planted spear, a banner on a pole, a cart wheel.
  function tent(x, y, k, col) {
    return sh('M' + (x - 22 * k) + ' ' + y + ' L' + x + ' ' + (y - 26 * k) + ' L' + (x + 22 * k) + ' ' + y + 'z', col || P.cream, { ex: 0, w: 1.6 }) +
      sh('M' + (x - 5 * k) + ' ' + y + ' L' + x + ' ' + (y - 12 * k) + ' L' + (x + 5 * k) + ' ' + y + 'z', N, { ex: 0, w: 1 }) + line('M' + x + ' ' + (y - 26 * k) + ' v' + -6 * k, 1.4);
  }
  function camp(x0, x1, y, k, col) { var s = ''; for (var x = x0; x <= x1; x += 52 * k) s += tent(x, y + ((x / 10) % 3), k, col); return s; }
  function spear(x, y, h) { return line('M' + x + ' ' + y + ' v' + -h, 2.4, WOOD) + sh('M' + (x - 3) + ' ' + (y - h) + ' l3 -9 l3 9z', IRON, { ex: 0, w: 1.4 }); }
  function banner(x, y, h, col) { return line('M' + x + ' ' + y + ' v' + -h, 2.4) + sh('M' + x + ' ' + (y - h) + ' h22 l-5 7 l5 7 h-22z', col, { ex: 0, w: 1.6 }); }
  function wheel(x, y, r) { return circ(x, y, r, 'none', { ex: 0, w: 3 }) + line('M' + (x - r) + ' ' + y + ' h' + 2 * r + ' M' + x + ' ' + (y - r) + ' v' + 2 * r, 1.8); }
  function wheat(y0, y1, n, broken) {
    var s = '<rect y="' + y0 + '" width="390" height="' + (300 - y0) + '" fill="' + WHEAT + '"/>';
    for (var i = 0; i < n; i++) {
      var x = (i * 47) % 390, y = y0 + 10 + ((i * 29) % (y1 - y0));
      s += line(broken && i % 3 === 0 ? 'M' + x + ' ' + y + ' l10 -4 l8 2' : 'M' + x + ' ' + y + ' l2 -12 M' + (x + 6) + ' ' + y + ' l-1 -10', 1.6, P.sand2);
    }
    return s;
  }
  function river(y, h) {
    var s = '<rect y="' + y + '" width="390" height="' + h + '" fill="' + X.sea + '"/>';
    for (var i = 0; i < 3; i++) s += line('M' + (20 + i * 120) + ' ' + (y + 14 + i * 12) + ' q20 -5 40 0 t40 0', 2, '#fbeedd');
    return s;
  }
  function fire(x, y, k) {
    return '<circle cx="' + x + '" cy="' + (y - 14 * k) + '" r="' + 46 * k + '" fill="' + X.glow + '" opacity=".35"/>' +
      line('M' + (x - 18 * k) + ' ' + y + ' l36 -8 M' + (x - 18 * k) + ' ' + (y - 8 * k) + ' l36 8', 5, WOOD) +
      sh('M' + x + ' ' + (y - 40 * k) + ' Q' + (x + 18 * k) + ' ' + (y - 16 * k) + ' ' + (x + 12 * k) + ' ' + (y - 4 * k) + ' H' + (x - 12 * k) + ' Q' + (x - 18 * k) + ' ' + (y - 16 * k) + ' ' + x + ' ' + (y - 40 * k) + 'z', X.ember, { ex: 0, w: 1.6 }) +
      sh('M' + x + ' ' + (y - 24 * k) + ' Q' + (x + 8 * k) + ' ' + (y - 12 * k) + ' ' + (x + 5 * k) + ' ' + (y - 5 * k) + ' H' + (x - 5 * k) + ' Q' + (x - 8 * k) + ' ' + (y - 12 * k) + ' ' + x + ' ' + (y - 24 * k) + 'z', P.lemon, { ex: 0, w: 1.2 });
  }
  function stars() { var s = ''; for (var i = 0; i < 14; i++) s += circ((i * 67) % 390, 14 + (i * 37) % 110, 1.4, '#f6ecd8', { ex: 0, w: 0.6 }); return s; }
  A.bg.ferry = function () {
    return T.story(T.sky(390, 300, DAWN) + T.sun(90, 170, 20) + T.hills(390, 170, X.dusk4, 20) + sh('M-10 170 H400 V190 H-10z', X.leaf, { ex: 0, w: 1.4 }) +
      river(190, 110) + rect(240, 200, 30, 8, WOOD, { ex: 0, w: 1.6 }) + line('M250 208 v60 M262 208 v60', 4, WOOD) +
      sh('M120 230 H260 L246 252 H134z', WOOD, { ex: 0, w: 1.8 }) + line('M134 238 H248', 1.6) + rect(150, 214, 40, 16, P.stone2, { ex: 0, w: 1.6 }) +
      line('M0 220 Q140 200 256 206', 1.6) + line('M256 206 L262 214', 2));
  };
  A.bg.hill = function () {
    return T.story(T.sky(390, 300) + T.sun(195, 150, 18) + T.hills(390, 190, X.dusk4, 16) + camp(30, 140, 186, 0.5, P.red) + camp(260, 380, 186, 0.5, P.sky) +
      wheat(196, 236, 10, false) + sh('M-10 300 L-10 240 Q120 200 250 236 Q320 250 400 280 V300z', X.leaf, { ex: 0, w: 1.6 }) + spear(300, 262, 40));
  };
  A.bg.field = function () {
    return T.story(T.sky(390, 300) + T.sun(300, 160, 18) + T.hills(390, 170, X.dusk4, 20) + wheat(170, 290, 26, true) +
      sh('M60 230 L140 218 L150 232 L70 246z', WOOD, { ex: 0, w: 1.8 }) + wheel(80, 250, 12) + sh('M250 260 l40 -30 l8 6 l-40 30z', WOOD, { ex: 0, w: 1.6 }) +
      wheel(300, 266, 14) + spear(200, 250, 50) + banner(340, 250, 70, X.velvet));
  };
  A.bg.campfire = function () {
    return T.story(T.sky(390, 300, NIGHT) + stars() + T.hills(390, 200, NIGHT[3], 18) + camp(40, 360, 214, 0.9, '#d8c3ae') +
      '<rect y="214" width="390" height="86" fill="#5a4a3e"/>' + fire(195, 268, 1.1) + rect(100, 266, 50, 10, WOOD, { ex: 0, w: 1.6 }) + rect(240, 266, 50, 10, WOOD, { ex: 0, w: 1.6 }));
  };
  A.bg.front = function () {
    var s = T.sky(390, 300) + T.sun(195, 120, 16) + sh('M-10 300 L-10 90 L150 200 H240 L400 90 V300z', P.stone2, { ex: 0, w: 1.6 }) +
      sh('M150 200 H240 L300 300 H90z', X.leaf, { ex: 0, w: 1.4 });
    for (var i = 0; i < 6; i++) s += spear(110 + i * 14, 250 - i * 4, 40) + spear(230 + i * 14, 230 + i * 4, 40);
    return T.story(s + banner(60, 200, 80, X.velvet) + banner(310, 200, 80, P.sky) + banner(180, 196, 40, P.white));
  };
  A.bg.well = function () {
    return T.story(T.sky(390, 300) + T.sun(320, 170, 18) + T.hills(390, 190, X.leaf, 20) + sh('M120 300 Q190 220 260 300z', P.sand, { ex: 0, w: 1.4 }) +
      rect(150, 200, 90, 50, P.stone, { ex: 0, w: 1.8 }) + line('M150 216 h90 M150 232 h90 M170 200 v16 M200 216 v16 M220 200 v16 M180 232 v18', 1.4) +
      '<ellipse cx="195" cy="200" rx="45" ry="8" fill="' + N + '"/>' + line('M158 200 V150 M232 200 V150', 5, WOOD) + sh('M146 152 L195 128 L244 152z', P.red, { ex: 0, w: 1.6 }) +
      line('M158 164 H232', 3, WOOD) + line('M195 164 v26', 1.4) + rect(188, 188, 14, 12, WOOD, { ex: 0, w: 1.4 }));
  };
  A.bg.wagon = function () {
    return T.story(T.sky(390, 300) + T.sun(70, 170, 18) + T.hills(390, 190, X.dusk4, 16) + sh('M-10 300 L-10 220 Q190 200 400 220 V300z', X.leaf, { ex: 0, w: 1.4 }) +
      sh('M-10 270 Q190 230 400 250 V280 Q190 260 -10 300z', P.sand, { ex: 0, w: 1.4 }) +
      sh('M140 200 Q200 150 270 200z', P.cream, { ex: 0, w: 1.8 }) + line('M170 184 v16 M205 166 v34 M240 184 v16', 1.4) + rect(130, 200, 150, 30, WOOD, { ex: 0, w: 1.8 }) +
      rect(150, 186, 20, 14, P.sand2, { ex: 0, w: 1.4 }) + wheel(160, 236, 16) + wheel(254, 236, 16) + line('M130 218 L90 230', 3, WOOD));
  };
  // Fight stages (A.paint.stage adds the stone floor from y 230).
  A.bg.fightThorn = function () { return T.stage(T.sky(390, 230) + T.sun(80, 190, 18) + T.hills(390, 200, X.dusk4, 18) + camp(240, 380, 200, 0.5, P.red) + wheat(204, 230, 8, false)); };
  A.bg.fightField = function () {
    return T.stage(T.sky(390, 230) + T.sun(300, 180, 18) + T.hills(390, 196, X.dusk4, 16) + wheat(196, 230, 10, true) + wheel(60, 214, 12) + spear(330, 230, 50));
  };
  A.bg.fightFront = function () {
    var s = T.sky(390, 230) + sh('M-10 230 L-10 80 L150 190 H240 L400 80 V230z', P.stone2, { ex: 0, w: 1.6 });
    for (var i = 0; i < 5; i++) s += spear(150 + i * 22, 226, 36);
    return T.stage(s + banner(40, 200, 80, X.velvet) + banner(330, 200, 80, P.sky));
  };
  // Route map ground: fields at the bottom (rows 0-3), the camps in the middle, the front lines at the top.
  A.mapBg.valley = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9d6bd"/>' + T.band(W, H, y(9.2), 14, '#cdb6a0') + T.band(W, H, y(6.4), 16, '#d8cfa0') +
      T.band(W, H, y(3.4), 12, WHEAT) + line('M20 ' + y(1.6) + ' l10 -4 M300 ' + y(2.4) + ' l10 -4 M140 ' + y(4.8) + ' q40 -8 80 0 M40 ' + y(8.2) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  A.mapDeco.tent = function () { return sh('M-14 10 L0 -14 L14 10z', P.cream, { ex: 2, w: 2 }) + sh('M-4 10 L0 -2 L4 10z', N, { ex: 0, w: 1 }) + line('M0 -14 v-4', 1.6) + sh('M0 -18 h7 l-2 2 l2 2 h-7z', X.velvet, { ex: 0, w: 1 }); };
  A.mapDeco.thorn = function () {
    return sh('M-12 10 Q-14 -2 -4 -6 Q-2 -14 6 -10 Q14 -6 12 10z', X.leaf, { ex: 2, w: 2 }) + line('M-8 0 l-5 -3 M2 -9 l1 -6 M9 -2 l5 -2 M-2 4 l-3 4 M6 6 l4 3', 1.6);
  };
  A.mapDeco.catapult = function () {
    return line('M-10 8 L-2 -6 L6 8', 2.4, WOOD) + tube('M-2 -4 L12 -14', WOOD, 3) + circ(13, -15, 3, P.stone2, { ex: 0, w: 1.4 }) + rect(-13, 6, 22, 4, WOOD, { ex: 1, w: 1.6 }) +
      circ(-9, 11, 3, P.stone2, { ex: 0, w: 1.4 }) + circ(5, 11, 3, P.stone2, { ex: 0, w: 1.4 });
  };
})(typeof window !== 'undefined' ? window : globalThis);
