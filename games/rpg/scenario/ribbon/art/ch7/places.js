// Pip Ember & Ribbon art: chapter 7 backdrops (Cinder Vale, the King Road, the keep's gate, roof and courtyard, the
// peace festival, a morning windowsill, the Pell sea cave, the sealed forge in Ember Pass, the market, a bell tower),
// the fight stages, the route map ground (mapBg.keepvale) and its props (mapDeco lamp, wall, gatepost). Uses A.paint
// (art/places.js). ch1 already draws bg keep and throne. Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330.
// Palette (closed): kit names + LOOK.X; STORM for the roof sky, MORN for morning skies, CAVE for the sea cave.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var STORM = ['#7a6a94', '#5e5080', '#463b6a', '#2a2440'];
  var MORN = ['#fbe3c4', '#f6d2b4', '#e9c6c8', '#c9c4e0'];
  var CAVE = ['#5f93a8', '#477d93', '#3a6478', '#2a4a5c'];
  // The keep on its hill: towers, a gate, lit windows. x,y = the gate foot, k = size.
  function keep(x, y, k, col) {
    var t = function (a, b) { return (x + a * k).toFixed(1) + ' ' + (y + b * k).toFixed(1); };
    col = col || P.stone2;
    return sh('M' + t(-60, 0) + ' V' + (y - 50 * k).toFixed(1) + ' H' + (x + 60 * k).toFixed(1) + ' V' + y + 'z', col, { ex: 0, w: 1.6 }) +
      sh('M' + t(-74, 0) + ' V' + (y - 80 * k).toFixed(1) + ' H' + (x - 50 * k).toFixed(1) + ' V' + y + 'z', col, { ex: 0, w: 1.6 }) +
      sh('M' + t(50, 0) + ' V' + (y - 80 * k).toFixed(1) + ' H' + (x + 74 * k).toFixed(1) + ' V' + y + 'z', col, { ex: 0, w: 1.6 }) +
      sh('M' + t(-14, 0) + ' V' + (y - 106 * k).toFixed(1) + ' H' + (x + 14 * k).toFixed(1) + ' V' + y + 'z', col, { ex: 0, w: 1.6 }) +
      sh('M' + t(-78, -80) + ' L' + t(-62, -98) + ' L' + t(-46, -80) + 'z', X.velvet, { ex: 0, w: 1.4 }) + sh('M' + t(46, -80) + ' L' + t(62, -98) + ' L' + t(78, -80) + 'z', X.velvet, { ex: 0, w: 1.4 }) +
      sh('M' + t(-18, -106) + ' L' + t(0, -128) + ' L' + t(18, -106) + 'z', X.velvet, { ex: 0, w: 1.4 }) +
      sh('M' + t(-12, 0) + ' V' + (y - 22 * k).toFixed(1) + ' Q' + t(0, -32) + ' ' + t(12, -22) + ' V' + y + 'z', N, { ex: 0 }) +
      rect(x - 66 * k, y - 64 * k, 8 * k, 10 * k, X.glow, { ex: 0, w: 1 }) + rect(x + 58 * k, y - 64 * k, 8 * k, 10 * k, X.glow, { ex: 0, w: 1 }) + rect(x - 4 * k, y - 80 * k, 8 * k, 12 * k, X.glow, { ex: 0, w: 1 });
  }
  function house(x, y, w, h, roof) { return rect(x, y - h, w, h, P.cream, { ex: 0, w: 1.6 }) + sh('M' + (x - 6) + ' ' + (y - h) + ' L' + (x + w / 2) + ' ' + (y - h - 22) + ' L' + (x + w + 6) + ' ' + (y - h) + 'z', roof || P.red, { ex: 0, w: 1.6 }) + rect(x + w / 2 - 6, y - 18, 12, 18, P.stone2, { ex: 0, w: 1.4 }); }
  function lantern(x, y, col) { return line('M' + x + ' ' + (y - 10) + ' v6', 1.4) + sh('M' + (x - 6) + ' ' + (y - 4) + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 6) + ' ' + (y - 4) + ' Q' + (x + 8) + ' ' + (y + 4) + ' ' + (x + 6) + ' ' + (y + 10) + ' Q' + x + ' ' + (y + 13) + ' ' + (x - 6) + ' ' + (y + 10) + ' Q' + (x - 8) + ' ' + (y + 4) + ' ' + (x - 6) + ' ' + (y - 4) + 'z', col || X.glow, { ex: 0, w: 1.4 }); }
  function string(x0, x1, y, n, cols) {
    var s = line('M' + x0 + ' ' + y + ' Q' + (x0 + x1) / 2 + ' ' + (y + 24) + ' ' + x1 + ' ' + y, 1.4);
    for (var i = 1; i < n; i++) { var f = i / n, lx = x0 + (x1 - x0) * f, ly = y + 4 * 24 * f * (1 - f) * 0.5 + 8; s += lantern(lx, ly + 4, cols[i % cols.length]); }
    return s;
  }
  function road(y0, w0, w1) { return sh('M' + (195 - w0) + ' 300 L' + (195 - w1) + ' ' + y0 + ' L' + (195 + w1) + ' ' + y0 + ' L' + (195 + w0) + ' 300z', P.sand, { ex: 0, w: 1.6 }) + line('M195 300 V' + (y0 + 10), 2, P.sand2); }
  function stormClouds(h) {
    var s = '';
    for (var i = 0; i < 5; i++) s += sh('M' + (i * 90 - 40) + ' ' + (40 + (i % 2) * 20) + ' q30 -30 60 -6 q30 -20 50 6 q20 20 -10 26 h-90 q-30 -6 -10 -26z', '#3b3058', { ex: 0, w: 1.4 });
    return s + line('M250 ' + h * 0.2 + ' l-14 30 l12 0 l-16 34', 3, X.glow);
  }
  function bell(x, y, k) { return sh('M' + (x - 14 * k) + ' ' + (y + 16 * k) + ' Q' + (x - 14 * k) + ' ' + (y - 14 * k) + ' ' + x + ' ' + (y - 14 * k) + ' Q' + (x + 14 * k) + ' ' + (y - 14 * k) + ' ' + (x + 14 * k) + ' ' + (y + 16 * k) + 'z', X.gold, { ex: 0, w: 1.6 }) + circ(x, y + 18 * k, 3 * k, X.gold, { ex: 0, w: 1.4 }); }
  function lavaGlow(y, h) { return '<rect y="' + y + '" width="390" height="' + (h || 330 - y) + '" fill="' + X.ember + '" opacity=".25"/>' + line('M0 ' + (y + 20) + ' q40 -10 80 0 t80 0 t80 0 t80 0 t80 0', 3, X.ember); }
  function forgeWall(h) {
    var s = '<rect width="390" height="' + h + '" fill="#6e5a5a"/>';
    for (var y = 20; y < h; y += 34) for (var x = (y / 34) % 2 ? -30 : 0; x < 390; x += 60) s += rect(x + 2, y, 56, 30, '#7f6868', { ex: 0, w: 1.2 });
    return s;
  }
  function cave(set) { return T.sky(390, 300, set) + sh('M-10 -10 H400 V90 Q330 60 300 120 Q260 40 195 60 Q130 40 90 120 Q60 60 -10 90z', '#2a3a48', { ex: 0, w: 1.6 }) + line('M120 70 v16 M260 64 v20 M200 60 v12', 3, '#2a3a48'); }
  // ---- story backdrops (0 0 390 300) ----
  A.bg.vale = function () {
    return T.story(T.sky(390, 300) + T.sun(70, 170, 18) + T.hills(390, 200, X.dusk4, 30) + sh('M120 200 Q195 120 280 200z', P.stone2, { ex: 0, w: 1.6 }) + keep(200, 150, 0.6) +
      T.hills(390, 240, X.leaf, 20) + road(200, 70, 8) + house(30, 270, 40, 30) + house(320, 268, 44, 32, X.velvet));
  };
  A.bg.road = function () {
    var s = T.sky(390, 300) + T.sun(300, 150, 20) + T.hills(390, 170, X.dusk4, 24) + T.hills(390, 200, P.lime, 18) + road(160, 120, 6);
    for (var i = 0; i < 4; i++) s += line('M' + (100 - i * 26) + ' ' + (190 + i * 28) + ' v-30', 3, P.sand2) + line('M' + (290 + i * 26) + ' ' + (190 + i * 28) + ' v-30', 3, P.sand2) +
      circ(100 - i * 26, 156 + i * 28, 4, X.glow, { ex: 0, w: 1 }) + circ(290 + i * 26, 156 + i * 28, 4, X.glow, { ex: 0, w: 1 });
    return T.story(s + T.ruin(200, 168, 0.5));
  };
  A.bg.gate = function () {
    var s = T.sky(390, 300) + rect(0, 60, 390, 240, P.stone2, { ex: 0, w: 1.6 });
    for (var y = 80; y < 300; y += 30) s += line('M0 ' + y + ' H390', 1.2, '#8f7767');
    s += sh('M110 300 V140 Q195 60 280 140 V300z', N, { ex: 0 }) + sh('M124 300 V146 Q195 78 266 146 V300z', '#5a3d2e', { ex: 0, w: 1.6 });
    for (var x = 140; x < 260; x += 20) s += line('M' + x + ' 300 V' + (x < 195 ? 300 - (x - 100) * 1.6 : 300 - (290 - x) * 1.6), 3, '#3b2a22');
    return T.story(s + circ(195, 200, 8, X.gold, { ex: 0, w: 1.6 }) + tube('M80 120 V60', P.sand2, 4) + tube('M310 120 V60', P.sand2, 4) +
      sh('M80 62 h24 l-6 10 l6 10 h-24z', X.velvet, { ex: 0, w: 1.4 }) + sh('M310 62 h-24 l6 10 l-6 10 h24z', X.velvet, { ex: 0, w: 1.4 }) + lantern(70, 150) + lantern(320, 150));
  };
  A.bg.roof = function () {
    var s = T.sky(390, 300, STORM) + stormClouds(300) + sh('M-10 300 V220 H400 V300z', P.stone2, { ex: 0, w: 1.6 });
    for (var x = 0; x < 390; x += 40) s += rect(x, 206, 22, 16, P.stone2, { ex: 0, w: 1.4 });
    return T.story(s + sh('M30 220 V120 L50 92 L70 120 V220z', P.stone2, { ex: 0, w: 1.6 }) + sh('M320 220 V110 L340 80 L360 110 V220z', P.stone2, { ex: 0, w: 1.6 }) +
      line('M0 260 H390', 2, '#8f7767'));
  };
  A.bg.courtyard = function () {
    var s = T.sky(390, 300, MORN) + rect(0, 80, 390, 140, P.stone, { ex: 0, w: 1.6 });
    for (var x = 30; x < 390; x += 90) s += sh('M' + x + ' 220 V130 Q' + (x + 20) + ' 104 ' + (x + 40) + ' 130 V220z', '#cdb6a0', { ex: 0, w: 1.4 });
    s += '<rect y="220" width="390" height="80" fill="#e8d2b0"/>' + line('M0 220 H390', 2);
    for (var i = 0; i < 6; i++) s += line('M' + (i * 70) + ' 300 L' + (195 + (i - 2.5) * 30) + ' 222', 1.2, '#cbb5a0');
    return T.story(s + circ(195, 250, 20, P.stone2, { ex: 0, w: 1.6 }) + circ(195, 250, 12, P.sky, { ex: 0, w: 1.4 }) + circ(320, 40, 16, '#ffd08a', { ex: 0, w: 1.4 }));
  };
  A.bg.festival = function () {
    var s = T.sky(390, 300) + keep(195, 160, 0.5, X.dusk4) + '<rect y="200" width="390" height="100" fill="#e8d2b0"/>' +
      rect(100, 170, 190, 40, P.sand2, { ex: 0, w: 1.6 }) + sh('M92 110 H298 V124 Q245 112 195 124 Q145 112 92 124z', X.velvet, { ex: 0, w: 1.6 }) +
      tube('M100 170 V110', X.velvet2, 4) + tube('M290 170 V110', X.velvet2, 4);
    s += string(0, 195, 60, 5, [X.glow, P.pink, P.lemon]) + string(195, 390, 60, 5, [P.lemon, X.glow, P.pink]);
    for (var i = 0; i < 7; i++) s += circ(30 + i * 55, 270 - (i % 2) * 10, 10, [P.red, P.sky, P.lime, P.violet][i % 4], { ex: 0, w: 1.4 });
    return T.story(s);
  };
  A.bg.window = function () {
    var s = '<rect width="390" height="300" fill="#e9d6c4"/>' + '<rect x="90" y="30" width="210" height="200" fill="' + MORN[0] + '"/>' +
      '<path d="M90 160 Q195 140 300 160 V230 H90z" fill="' + MORN[3] + '"/>' + T.sun(195, 160, 22) +
      sh('M90 230 V30 H300 V230z', 'none', { ex: 0, w: 6 }) + line('M195 30 V230 M90 130 H300', 4, P.stone2);
    return T.story(s + rect(60, 230, 270, 20, P.sand2, { ex: 0, w: 1.6 }) + '<rect y="250" width="390" height="50" fill="#d9c3ad"/>' +
      sh('M70 30 Q90 120 70 230 H40 V30z', X.velvet, { ex: 0, w: 1.6 }) + sh('M320 30 Q300 120 320 230 H350 V30z', X.velvet, { ex: 0, w: 1.6 }));
  };
  A.bg.seacave = function () {
    var s = cave(CAVE) + '<ellipse cx="195" cy="240" rx="170" ry="44" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 3; i++) s += line('M' + (80 + i * 30) + ' ' + (230 + i * 10) + ' q40 -6 80 0 t80 0', 2, X.sea);
    return T.story(s + sh('M-10 300 L60 250 L120 300z', P.stone2, { ex: 0, w: 1.6 }) + sh('M400 300 L320 240 L260 300z', P.stone2, { ex: 0, w: 1.6 }) +
      tube('M300 254 Q296 236 306 226', P.pink, 5) + tube('M80 262 Q76 248 86 240', P.orange, 4) + circ(195, 90, 30, X.glow, { ex: 0, w: 0 }));
  };
  A.bg.forge = function () {
    return T.story(forgeWall(300) + sh('M130 260 V120 Q195 70 260 120 V260z', '#4a3a3a', { ex: 0, w: 1.6 }) + sh('M150 260 V140 Q195 100 240 140 V260z', X.ember, { ex: 0, w: 1.6 }) +
      sh('M165 260 Q170 180 195 160 Q220 180 225 260z', X.glow, { ex: 0, w: 1.4 }) + lavaGlow(250) + rect(40, 210, 60, 40, P.stone2, { ex: 0, w: 1.6 }) +
      sh('M40 210 h60 l-8 -14 h-44z', '#8f7767', { ex: 0, w: 1.4 }) + line('M300 260 V160 M290 170 h20', 4, '#3b2a22') + line('M140 120 l-20 -10 M250 120 l20 -10', 3, '#3b2a22'));
  };
  A.bg.market = function () {
    var s = T.sky(390, 300, MORN) + house(10, 200, 60, 70) + house(320, 200, 60, 80, X.velvet) + '<rect y="200" width="390" height="100" fill="#e8d2b0"/>';
    var cols = [P.red, P.aqua, P.lemon];
    for (var i = 0; i < 3; i++) {
      var x = 70 + i * 90;
      s += rect(x, 200, 70, 40, P.sand2, { ex: 0, w: 1.6 }) + sh('M' + (x - 6) + ' 170 h82 l-6 20 h-70z', cols[i], { ex: 0, w: 1.6 }) + line('M' + x + ' 190 V240 M' + (x + 70) + ' 190 V240', 3) +
        circ(x + 18, 196, 6, P.orange, { ex: 0, w: 1.2 }) + circ(x + 34, 196, 6, P.lime, { ex: 0, w: 1.2 }) + circ(x + 50, 196, 6, P.red, { ex: 0, w: 1.2 });
    }
    return T.story(s + T.ruin(195, 150, 0.6));
  };
  A.bg.belltower = function () {
    return T.story(T.sky(390, 300) + T.hills(390, 250, X.leaf, 18) + rect(150, 80, 90, 220, P.stone2, { ex: 0, w: 1.6 }) + sh('M140 80 L195 20 L250 80z', X.velvet, { ex: 0, w: 1.6 }) +
      sh('M164 170 V110 Q195 86 226 110 V170z', N, { ex: 0 }) + bell(195, 128, 1.2) + line('M195 150 Q200 230 188 300', 2.4, P.sand2) +
      rect(176, 220, 38, 50, '#5a3d2e', { ex: 0, w: 1.4 }) + circ(80, 60, 5, P.white, { ex: 0, w: 1 }) + circ(310, 46, 4, P.white, { ex: 0, w: 1 }));
  };
  // ---- fight stages (0 0 390 330, ground band from 230) ----
  A.bg.fightVale = function () { return T.stage(T.sky(390, 230) + T.sun(70, 200, 18) + T.hills(390, 210, X.dusk4, 26) + keep(280, 200, 0.5)); };
  A.bg.fightKeephall = function () {
    var s = '<rect width="390" height="230" fill="#8f7767"/>';
    for (var x = 20; x < 390; x += 90) s += rect(x, 30, 30, 200, P.stone2, { ex: 0, w: 1.6 }) + lantern(x + 60, 90);
    return T.stage(s + sh('M0 0 H390 V24 H0z', X.velvet, { ex: 0, w: 1.4 }));
  };
  A.bg.fightKeeptop = function () {
    var s = T.sky(390, 230, STORM) + stormClouds(230);
    for (var x = 0; x < 390; x += 40) s += rect(x, 214, 22, 16, P.stone2, { ex: 0, w: 1.4 });
    return T.stage(s);
  };
  A.bg.fightSeacave = function () {
    return K.wrap('0 0 390 330', cave(CAVE) + '<rect y="230" width="390" height="100" fill="' + X.sea2 + '"/>' + line('M0 230 H390', 2) +
      line('M0 260 q40 -8 80 0 t80 0 t80 0 t80 0 t80 0 M20 300 q40 -8 80 0 t80 0 t80 0 t80 0', 2, X.sea), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  A.bg.fightForge = function () {
    return T.stage(forgeWall(230) + sh('M150 230 V110 Q195 70 240 110 V230z', X.ember, { ex: 0, w: 1.6 }) + sh('M170 230 Q176 160 195 146 Q214 160 220 230z', X.glow, { ex: 0, w: 1.4 }) + lavaGlow(200, 30));
  };
  // Route map ground: the vale's fields at the bottom, the King Road, then the keep's walls at the top.
  A.mapBg.keepvale = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9d6bd"/>' + T.band(W, H, y(9.4), 14, '#cbb5a0') + T.band(W, H, y(7), 16, '#e6c9a6') +
      T.band(W, H, y(3.4), 12, '#dcc9a0') + line('M0 ' + y(4.6) + ' q40 -8 80 0 M260 ' + y(8.2) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  var ST = '#cbb5a0';
  A.mapDeco.lamp = function () { return line('M0 12 V-8', 2.4) + line('M0 -8 h6', 2) + circ(6, -4, 4.6, X.glow, { ex: 0, w: 1.6 }) + '<circle cx="6" cy="-4" r="9" fill="' + X.glow + '" opacity=".3"/>'; };
  A.mapDeco.wall = function () { return rect(-15, -6, 30, 16, ST, { ex: 2, w: 2 }) + sh('M-15 -6 v-5 h5 v5 h5 v-5 h5 v5 h5 v-5 h5 v5z', ST, { ex: 0, w: 1.6 }) + line('M-15 2 h30 M-5 -6 v8 M5 2 v8', 1.2); };
  A.mapDeco.gatepost = function () { return rect(-14, -12, 8, 24, ST, { ex: 2, w: 2 }) + rect(6, -12, 8, 24, ST, { ex: 2, w: 2 }) + sh('M-6 -8 Q0 -16 6 -8', 'none', { ex: 0, w: 2 }) + circ(-10, -14, 2.6, X.gold, { ex: 0, w: 1.2 }) + circ(10, -14, 2.6, X.gold, { ex: 0, w: 1.2 }); };
})(typeof window !== 'undefined' ? window : globalThis);
