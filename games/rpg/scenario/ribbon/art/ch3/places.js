// Pip Ember & Ribbon art: chapter 3 backdrops (Pell beach at dawn, the coast road at dusk, the bandit camp, Bellmarch's
// gates, the Grand Stage, the rooftops at night, the Gull Inn), the fight stages (fightC3coast, fightC3alley), the route
// map ground (mapBg.c3coast), its props (mapDeco: c3stone, c3tree, c3tent, c3sign, c3mast, c3roof, c3lamp; ch1's rock and
// ch2's c2wave are reused) and the city tiles (tileSets.c3city). Art keys carry c3 so parallel lines never overwrite them.
// The coast road and beach follow the look mock (look/src/rpg2-bg.js: dusk bands, low sun on the sea, the far ruin, the
// Bellmarch milestone). Uses A.paint from art/places.js. Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330.
// Palette (closed): kit names + LOOK.X (dusk bands, sea, glow, velvet, gold, leaf); NIGHT for the roofs; DAWN for the beach.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var NIGHT = ['#6d5f8e', '#5a4d7c', '#483d69', '#352d52'], DAWN = ['#fbe3c4', '#f8cfb0', '#f0b8ae', '#d9a9bd'];
  function sea(w, y0, y1, gx) {
    var s = '<rect x="-10" y="' + y0 + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea + '"/>' +
      '<rect x="-10" y="' + (y0 + (y1 - y0) * 0.55) + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 5; i++) s += '<path d="M' + (gx - 30 + i * 6) + ' ' + (y0 + 8 + i * 9) + ' h' + (60 - i * 10) + '" stroke="#ffd08a" stroke-width="2.4" stroke-linecap="round" opacity="' + (0.9 - i * 0.15) + '"/>';
    return s;
  }
  function houses(y, n, col) {   // a row of city houses with roofs and lit windows
    var s = '', w = 390 / n;
    for (var i = 0; i < n; i++) { var x = i * w, h = 50 + (i % 3) * 18;
      s += rect(x + 2, y - h, w - 4, h, i % 2 ? P.cream : P.white, { ex: 0, w: 1.4 }) + sh('M' + x + ' ' + (y - h) + ' L' + (x + w / 2) + ' ' + (y - h - 22) + ' L' + (x + w) + ' ' + (y - h) + 'z', col || P.red, { ex: 0, w: 1.4 }) +
        rect(x + w / 2 - 6, y - h + 14, 12, 12, X.glow, { ex: 0, w: 1.2 }); }
    return s;
  }
  function swags() {   // the stage frame: velvet swags and a gold rope (look/REPORT.md)
    var sw = function (x0, d) { return sh('M' + x0 + ' -4 L' + (x0 + d * 110) + ' -4 Q' + (x0 + d * 60) + ' 40 ' + x0 + ' 110z', X.velvet, { ex: 0, w: 1.4 }) + line('M' + (x0 + d * 8) + ' 96 Q' + (x0 + d * 60) + ' 36 ' + (x0 + d * 104) + ' -2', 2.2, X.gold); };
    return sw(-2, 1) + sw(392, -1);
  }
  A.bg.c3beach = function () {
    return T.story(T.sky(390, 300, DAWN) + T.sun(120, 176, 26) + T.ruin(330, 176, 0.8) + sea(390, 170, 225, 120) +
      sh('M-10 215 Q120 200 240 220 T400 210 V300 H-10z', '#d9b88a', { ex: 0 }) + sh('M-10 250 Q140 233 260 253 T400 245 V300 H-10z', P.sand, { ex: 0 }) +
      line('M-10 221 Q120 206 240 226 T400 216', 2.4, '#fff3e2') + circ(70, 274, 5, P.pink, { ex: 1, w: 1.6 }));
  };
  A.bg.c3road = function () {
    return T.story(T.sky(390, 300) + T.sun(300, 150, 24) + T.ruin(80, 150, 0.8) + sea(390, 145, 210, 300) +
      sh('M-10 200 Q160 176 300 192 T400 186 V300 H-10z', P.lime, { ex: 0 }) + sh('M-10 246 Q200 228 400 240 V300 H-10z', P.sand, { ex: 0 }) +
      sh('M330 250 V196 q0 -10 16 -10 q16 0 16 10 V250z', P.stone, { ex: 1 }) + circ(40, 210, 24, X.leaf, { ex: 1 }));
  };
  A.bg.c3camp = function () {
    var s = T.sky(390, 300) + T.sun(320, 170, 20) + T.hills(390, 190, X.leaf, 26) + sh('M-10 230 Q200 214 400 226 V300 H-10z', P.sand2, { ex: 0 });
    [[70, 228], [300, 232]].forEach(function (t) { s += sh('M' + (t[0] - 40) + ' ' + t[1] + ' L' + t[0] + ' ' + (t[1] - 60) + ' L' + (t[0] + 40) + ' ' + t[1] + 'z', P.sand, { ex: 0, w: 1.6 }) + sh('M' + (t[0] - 8) + ' ' + t[1] + ' L' + t[0] + ' ' + (t[1] - 26) + ' L' + (t[0] + 8) + ' ' + t[1] + 'z', N, { ex: 0 }); });
    return T.story(s + circ(195, 250, 20, X.glow, { ex: 0, w: 0 }) + sh('M185 258 Q195 226 205 258z', X.ember, { ex: 0, w: 1.4 }));
  };
  A.bg.c3city = function () {
    return T.story(T.sky(390, 300) + T.sun(195, 120, 20) + sea(390, 120, 170, 195) + houses(250, 6, X.velvet) +
      rect(150, 160, 90, 90, P.stone, { ex: 0, w: 1.6 }) + sh('M164 250 V200 Q195 176 226 200 V250z', N, { ex: 0 }) + rect(150, 250, 90, 50, P.stone2, { ex: 0, w: 1.4 }));
  };
  A.bg.c3stage = function () {
    return T.story('<rect width="390" height="300" fill="' + X.velvet2 + '"/>' + '<ellipse cx="195" cy="230" rx="190" ry="30" fill="' + P.sand2 + '"/>' +
      '<circle cx="195" cy="170" r="110" fill="' + X.glow + '" opacity=".35"/>' + rect(-10, 240, 410, 70, P.sand2, { ex: 0, w: 1.6 }) +
      line('M0 244 H390', 2, X.gold) + swags() + [60, 130, 260, 330].map(function (x) { return circ(x, 262, 6, P.lemon, { ex: 0, w: 1.2 }); }).join(''));
  };
  A.bg.c3roof = function () {
    var s = T.sky(390, 300, NIGHT) + circ(80, 60, 16, '#f6ecd8', { ex: 0, w: 1.4 });
    for (var i = 0; i < 6; i++) s += sh('M' + (i * 70 - 20) + ' 300 V' + (200 + (i % 2) * 20) + ' L' + (i * 70 + 15) + ' ' + (170 + (i % 3) * 14) + ' L' + (i * 70 + 50) + ' ' + (200 + (i % 2) * 20) + ' V300z', NIGHT[3], { ex: 0, w: 1.4 }) +
      rect(i * 70 + 8, 230, 12, 12, X.glow, { ex: 0, w: 1 });
    return T.story(s + line('M60 140 V110 M300 130 V100', 2));
  };
  A.bg.c3inn = function () {
    return T.story('<rect width="390" height="300" fill="#e0b78a"/>' + rect(130, 50, 130, 120, NIGHT[1], { ex: 0, w: 2 }) + line('M195 50 V170 M130 110 H260', 3, P.sand2) +
      circ(220, 80, 10, '#f6ecd8', { ex: 0, w: 1.2 }) + rect(-10, 220, 410, 90, P.sand2, { ex: 0, w: 1.6 }) + rect(150, 200, 90, 20, P.cream, { ex: 0, w: 1.4 }) +
      circ(180, 196, 6, X.glow, { ex: 0, w: 1 }));
  };
  A.bg.fightC3coast = function () { return T.stage(T.sky(390, 230) + T.sun(300, 196, 20) + T.ruin(90, 200, 0.8) + sea(390, 190, 230, 300)); };
  A.bg.fightC3alley = function () { return T.stage(T.sky(390, 230, NIGHT) + houses(230, 5, NIGHT[3])); };
  // Route map ground: sand and grass of the coast road (rows 0-8), then the city cobbles (rows 9-15).
  A.mapBg.c3coast = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9d6bd"/>' + T.band(W, H, y(15.4), 14, '#d8c3ae') + T.band(W, H, y(9.4), 18, '#e2cdb4') +
      T.band(W, H, y(6.5), 14, '#c9d19a') + T.band(W, H, y(2.5), 12, '#d7dca8') + T.band(W, H, y(0.6), 10, '#9cc0cf') +
      line('M0 ' + y(3.2) + ' q40 -8 80 0 M260 ' + y(5.8) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  A.mapDeco.c3stone = function () { return sh('M-7 10 V-6 q0 -6 7 -6 q7 0 7 6 V10z', P.stone, { ex: 2, w: 2 }) + line('M-4 -2 h8 M-4 3 h8', 1.4); };
  A.mapDeco.c3tree = function () { return circ(0, -4, 11, X.leaf, { ex: 2, w: 2 }) + line('M0 7 v6', 2.4, P.sand2); };
  A.mapDeco.c3tent = function () { return sh('M-13 9 L0 -12 L13 9z', P.sand, { ex: 2, w: 2 }) + sh('M-3 9 L0 0 L3 9z', N, { ex: 0 }); };
  A.mapDeco.c3sign = function () { return line('M0 12 V-4', 2.6, P.sand2) + sh('M-14 -14 h24 l5 5 l-5 5 h-24z', '#c98a4e', { ex: 2, w: 2 }); };
  A.mapDeco.c3mast = function () { return line('M0 12 V-14', 2.4) + sh('M1 -12 L12 4 H1z', P.white, { ex: 0, w: 1.6 }) + sh('M-12 12 h24 l-4 -6 h-16z', P.sand2, { ex: 1, w: 1.6 }); };
  A.mapDeco.c3roof = function () { return rect(-10, -2, 20, 14, P.cream, { ex: 2, w: 2 }) + sh('M-13 -2 L0 -14 L13 -2z', X.velvet, { ex: 0, w: 1.8 }) + rect(-3, 3, 6, 6, X.glow, { ex: 0, w: 1 }); };
  A.mapDeco.c3lamp = function () { return line('M0 12 V-8', 2.4) + sh('M-5 -14 h10 v8 h-10z', P.lemon, { ex: 1, w: 1.6 }); };
  // City tiles: pale stone cobbles, cream walls, velvet roofs.
  A.tileSets.c3city = { floor: '#e6d4bf', floor2: '#dac6ad', wall: P.stone2, wallTop: X.velvet, house: P.cream, roof: X.velvet, well: P.sky, exit: P.lime,
    door: P.lemon, pipe: P.stone2, fence: P.sand2, table: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
