// Pip Ember & Ribbon art: chapter 1 backdrops (Cinder Keep at night, Ember Pass at dusk), the fight stages, the route
// map ground (mapBg.pass) and its props (mapDeco). Uses A.paint from art/places.js. Story bg: viewBox 0 0 390 300;
// fight stage: 0 0 390 330. Palette (closed): kit names + LOOK.X (dusk bands, ember, glow, velvet); NIGHT for the keep.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var NIGHT = ['#6d5f8e', '#5a4d7c', '#483d69', '#352d52'];
  function pillars(y0, y1) { var s = ''; for (var x = 30; x < 390; x += 110) s += rect(x, y0, 22, y1 - y0, P.stone2, { ex: 0, w: 1.6 }); return s; }
  function moon(x, y) { return circ(x, y, 18, '#f6ecd8', { ex: 0, w: 1.4 }) + '<circle cx="' + (x + 7) + '" cy="' + (y - 4) + '" r="14" fill="' + NIGHT[2] + '"/>'; }
  function cliffs(y) { return sh('M-10 ' + y + ' L60 ' + (y - 60) + ' L110 ' + (y - 20) + ' L120 300 H-10z', P.stone2, { ex: 0, w: 1.6 }) + sh('M400 ' + y + ' L320 ' + (y - 70) + ' L270 ' + (y - 24) + ' L262 300 H400z', P.stone2, { ex: 0, w: 1.6 }); }
  function bridge(y, broken) {
    var s = line('M40 ' + y + ' Q195 ' + (y + 26) + ' 350 ' + y, 5) + line('M40 ' + (y - 22) + ' Q195 ' + (y + 2) + ' 350 ' + (y - 22), 2);
    for (var x = 52; x < 340; x += 16) if (!broken || x < 170 || x > 220) s += line('M' + x + ' ' + (y + 8 + Math.sin((x - 40) / 310 * Math.PI) * 14) + ' v10', 4, P.sand2);
    return s;
  }
  A.bg.throne = function () {
    return T.story(T.sky(390, 300, NIGHT) + moon(300, 60) + pillars(70, 300) + sh('M150 300 V150 Q195 110 240 150 V300z', X.velvet, { ex: 0, w: 1.6 }) +
      rect(176, 200, 38, 60, P.lemon, { ex: 0, w: 1.6 }) + sh('M120 300 L170 260 H220 L270 300z', X.velvet2, { ex: 0 }));
  };
  A.bg.keep = function () {
    return T.story(T.sky(390, 300, NIGHT) + pillars(40, 300) + rect(160, 150, 70, 150, N, { ex: 0 }) + sh('M160 150 Q195 110 230 150z', N, { ex: 0 }) +
      line('M0 250 H390', 2) + circ(120, 120, 6, X.glow, { ex: 0, w: 1 }) + circ(270, 120, 6, X.glow, { ex: 0, w: 1 }));
  };
  A.bg.ledge = function () {
    return T.story(T.sky(390, 300) + T.sun(300, 210, 22) + T.ruin(80, 200, 1) + T.hills(390, 210, X.dusk4, 30) + sh('M-10 230 L240 214 L260 300 H-10z', P.stone2, { ex: 0, w: 1.6 }));
  };
  A.bg.bridge = function () { return T.story(T.sky(390, 300) + T.sun(195, 150, 18) + cliffs(170) + bridge(150, false)); };
  A.bg.river = function () {
    var s = '<rect width="390" height="300" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 6; i++) s += line('M-10 ' + (40 + i * 44) + ' q50 -10 100 0 t100 0 t100 0 t100 0', 2, X.sea);
    return T.story(s + circ(195, 160, 30, X.glow, { ex: 0, w: 0 }) + circ(195, 160, 12, X.ember, { ex: 0, w: 1.4 }));
  };
  A.bg.shrine = function () {
    return T.story(T.sky(390, 300) + T.hills(390, 220, P.lime, 24) + rect(160, 150, 70, 80, P.stone, { ex: 0, w: 1.6 }) + sh('M150 150 L195 112 L240 150z', P.stone2, { ex: 0, w: 1.6 }) +
      tube('M188 200 V176', P.cream, 6) + circ(188, 170, 4, X.glow, { ex: 0, w: 1 }));
  };
  A.bg.mine = function () {
    return T.story(T.sky(390, 300) + T.hills(390, 200, P.stone2, 40) + sh('M60 300 V190 Q120 130 180 190 V300z', N, { ex: 0 }) + line('M150 300 L390 170 M180 300 L390 190', 3, P.sand2) +
      rect(230, 196, 50, 26, P.stone2, { ex: 0, w: 1.6 }) + circ(240, 226, 6, N, { ex: 0 }) + circ(270, 226, 6, N, { ex: 0 }));
  };
  A.bg.ridge = function () {
    var s = T.sky(390, 300) + T.sun(80, 220, 20) + sh('M-10 300 L140 160 L220 200 L300 140 L400 220 V300z', P.stone2, { ex: 0, w: 1.6 });
    for (var i = 0; i < 4; i++) s += sh('M' + (120 + i * 60) + ' ' + (80 + (i % 2) * 20) + ' l10 -6 l10 6 l-10 3z', N, { ex: 0 });
    return T.story(s);
  };
  A.bg.fightPass = function () { return T.stage(T.sky(390, 230) + T.sun(300, 200, 20) + T.ruin(90, 210, 0.9) + T.hills(390, 210, X.dusk4, 26)); };
  A.bg.fightBridge = function () { return T.stage(T.sky(390, 230) + cliffs(200) + bridge(200, false)); };
  // Route map ground: the keep's stone at the bottom (rows 0-3), the pass's slopes, then the gorge at the top.
  A.mapBg.pass = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9d6bd"/>' + T.band(W, H, y(9.6), 14, '#d9c3ad') + T.band(W, H, y(6.5), 18, '#e6c9a6') +
      T.band(W, H, y(3.6), 12, '#d8c3ae') + line('M0 ' + y(5.2) + ' q40 -8 80 0 M260 ' + y(7.8) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  var ST = '#cbb5a0';
  A.mapDeco.pine = function () { return sh('M0 -14 L10 6 H-10z', P.lime, { ex: 2, w: 2 }) + line('M0 6 v6', 2.4, P.sand2); };
  A.mapDeco.rock = function () { return sh('M-13 8 L-9 -4 L-1 -9 L9 -6 L13 8z', ST, { ex: 2, w: 2 }) + line('M-3 -6 l2 6', 1.4); };
  A.mapDeco.tower = function () { return rect(-6, -14, 12, 24, ST, { ex: 2, w: 2 }) + sh('M-8 -14 h4 v-4 h4 v4 h4 v-4 h4 v4z', ST, { ex: 0, w: 1.6 }) + rect(-2, -6, 4, 6, X.glow, { ex: 0, w: 1 }); };
  A.mapDeco.banner = function () { return line('M-6 12 V-14', 2.4) + sh('M-6 -14 H10 L6 -8 L10 -2 H-6z', X.velvet, { ex: 1, w: 1.8 }); };
  A.mapDeco.ember = function () { return circ(0, 0, 9, X.glow, { ex: 0, w: 0 }) + sh('M0 -8 Q6 0 0 8 Q-6 0 0 -8z', X.ember, { ex: 0, w: 1.4 }); };
  A.mapDeco.cliff = function () { return sh('M-16 10 L-8 -12 L4 -6 L14 10z', P.stone2, { ex: 2, w: 2 }) + line('M-6 -6 l4 10', 1.4); };
  A.mapDeco.mill = function () { return rect(-6, -4, 12, 14, P.cream, { ex: 2, w: 2 }) + line('M0 -6 l-10 -6 M0 -6 l10 -5 M0 -6 l-1 -12 M0 -6 l6 10', 2.2) + circ(0, -6, 2.2, P.white, { ex: 0, w: 1.4 }); };
})(typeof window !== 'undefined' ? window : globalThis);
