// Pip Ember & Ribbon art: chapter 2 backdrops (Pell's pier at lantern night, the cliffs, the beach at dawn, the sea-cave
// pool), the fight stages (fightC2shore, fightC2cave), the route map ground (mapBg.c2shore), its props (mapDeco: c2wave, c2boat,
// c2shell, c2buoy, c2kelp, c2lamp; ch1's rock and cliff are reused) and the harbour town tiles (tileSets.c2harbour).
// Art keys carry c2 so the lines drawing other chapters at the same time never overwrite them (one shared RPGRibbonArt).
// Uses A.paint from art/places.js. Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330.
// Palette (closed): kit names + LOOK.X (dusk bands, sea, glow, gold); NIGHT for the pier; CAVE for the pool.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var NIGHT = ['#6d5f8e', '#5a4d7c', '#483d69', '#352d52'], DAWN = ['#fbe3c4', '#f8cfb0', '#f0b8ae', '#d9a9bd'], CAVE = '#3f5d6e';
  function sea(w, y0, y1, gx) {   // two-tone sea with gold glints under the sun at gx
    var s = '<rect x="-10" y="' + y0 + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea + '"/>' +
      '<rect x="-10" y="' + (y0 + (y1 - y0) * 0.55) + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 5; i++) s += '<path d="M' + (gx - 30 + i * 6) + ' ' + (y0 + 8 + i * 9) + ' h' + (60 - i * 10) + '" stroke="#ffd08a" stroke-width="2.4" stroke-linecap="round" opacity="' + (0.9 - i * 0.15) + '"/>';
    return s;
  }
  function lanterns(y, lit) {
    var s = line('M0 ' + y + ' Q100 ' + (y + 26) + ' 195 ' + (y + 6) + ' Q290 ' + (y + 26) + ' 390 ' + y, 1.6);
    [40, 100, 160, 230, 290, 350].forEach(function (x, i) { s += sh('M' + (x - 7) + ' ' + (y + 10) + ' h14 q2 9 -2 14 h-10 q-4 -5 -2 -14z', lit ? (i % 2 ? P.lemon : P.orange) : P.stone2, { ex: 1, w: 1.4 }); });
    return s;
  }
  function pier(y) { var s = rect(-10, y, 410, 14, P.sand2, { ex: 0, w: 1.6 }); for (var x = 20; x < 390; x += 70) s += rect(x, y + 14, 10, 300 - y, P.stone2, { ex: 0, w: 1.4 }); return s; }
  function lighthouse(x, y, k) {
    return sh('M' + (x - 14 * k) + ' ' + y + ' L' + (x - 9 * k) + ' ' + (y - 80 * k) + ' h' + 18 * k + ' L' + (x + 14 * k) + ' ' + y + 'z', P.white, { ex: 0, w: 1.6 }) +
      line('M' + (x - 12 * k) + ' ' + (y - 26 * k) + ' h' + 24 * k + ' M' + (x - 10 * k) + ' ' + (y - 54 * k) + ' h' + 20 * k, 4 * k, P.red) +
      rect(x - 10 * k, y - 94 * k, 20 * k, 14 * k, P.lemon, { ex: 0, w: 1.4 }) + sh('M' + (x - 12 * k) + ' ' + (y - 94 * k) + ' L' + x + ' ' + (y - 104 * k) + ' L' + (x + 12 * k) + ' ' + (y - 94 * k) + 'z', P.red, { ex: 0, w: 1.4 });
  }
  A.bg.c2pier = function () {
    return T.story(T.sky(390, 300, NIGHT) + circ(300, 60, 18, '#f6ecd8', { ex: 0, w: 1.4 }) + sea(390, 170, 300, 300) + lighthouse(340, 170, 0.8) +
      lanterns(40, true) + pier(220));
  };
  A.bg.c2cliffs = function () {
    return T.story(T.sky(390, 300) + T.sun(80, 200, 22) + sea(390, 200, 300, 80) + sh('M120 300 L170 120 L250 90 L320 140 L400 110 V300z', P.stone2, { ex: 0, w: 1.6 }) +
      line('M180 290 l20 -20 h20 l20 -20 h20 l20 -20', 3, P.sand2) + lighthouse(300, 100, 0.55) +
      sh('M60 80 l10 -6 l10 6 l-10 3z M100 60 l8 -5 l8 5 l-8 2z', P.white, { ex: 0, w: 1.4 }));
  };
  A.bg.c2beach = function () {
    return T.story(T.sky(390, 300, DAWN) + T.sun(120, 180, 26) + sea(390, 175, 230, 120) +
      sh('M-10 220 Q120 205 240 225 T400 215 V300 H-10z', '#d9b88a', { ex: 0 }) + sh('M-10 255 Q140 238 260 258 T400 250 V300 H-10z', P.sand, { ex: 0 }) +
      line('M-10 226 Q120 211 240 231 T400 221', 2.4, '#fff3e2') + circ(70, 276, 5, P.pink, { ex: 1, w: 1.6 }) + circ(320, 284, 4, P.white, { ex: 1, w: 1.6 }));
  };
  A.bg.c2pool = function () {
    var s = '<rect width="390" height="300" fill="' + CAVE + '"/>' + sh('M-10 0 H400 V60 Q300 110 195 80 Q90 110 -10 60z', N, { ex: 0 }) +
      '<ellipse cx="195" cy="220" rx="170" ry="40" fill="' + X.sea2 + '"/>' + '<circle cx="195" cy="214" r="46" fill="' + X.glow + '" opacity=".35"/>';
    for (var i = 0; i < 3; i++) s += line('M' + (80 + i * 40) + ' ' + (210 + i * 8) + ' q40 -6 80 0', 2, X.sea);
    return T.story(s + sh('M-10 300 L40 240 L90 300z M300 300 L350 230 L400 300z', P.stone2, { ex: 0, w: 1.6 }));
  };
  A.bg.fightC2shore = function () { return T.stage(T.sky(390, 230) + T.sun(300, 200, 20) + sea(390, 190, 230, 300) + lighthouse(60, 200, 0.5)); };
  A.bg.fightC2cave = function () {
    return T.stage('<rect width="390" height="230" fill="' + CAVE + '"/>' + sh('M-10 0 H400 V50 Q300 90 195 64 Q90 90 -10 50z', N, { ex: 0 }) +
      '<ellipse cx="195" cy="226" rx="200" ry="20" fill="' + X.sea2 + '"/>' + circ(60, 120, 5, X.glow, { ex: 0, w: 1 }) + circ(330, 100, 4, X.glow, { ex: 0, w: 1 }));
  };
  // Route map ground: the pier and sand at the bottom (rows 0-4), the cliff stair (5-8), the dark cave mouth at the top.
  A.mapBg.c2shore = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9d6bd"/>' + T.band(W, H, y(9.4), 14, '#c9b3a6') + T.band(W, H, y(5.4), 18, '#dcc3a8') +
      T.band(W, H, y(2.4), 12, '#f0d2a2') + T.band(W, H, y(0.6), 10, '#9cc0cf') + line('M0 ' + y(1.2) + ' q40 -8 80 0 M260 ' + y(3.2) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  A.mapDeco.c2wave = function () { return line('M-14 2 q7 -8 14 0 q7 8 14 0', 2.4, X.sea) + line('M-10 8 q5 -5 10 0 q5 5 10 0', 1.6, X.sea); };
  A.mapDeco.c2boat = function () { return sh('M-14 2 h28 l-6 8 h-16z', P.sand2, { ex: 2, w: 2 }) + line('M0 2 V-14', 2) + sh('M1 -13 L12 0 H1z', P.white, { ex: 0, w: 1.6 }); };
  A.mapDeco.c2shell = function () { return sh('M-9 6 Q-10 -8 0 -9 Q10 -8 9 6z', P.pink, { ex: 2, w: 2 }) + line('M0 -8 V6 M-5 -5 L-3 6 M5 -5 L3 6', 1.2); };
  A.mapDeco.c2buoy = function () { return sh('M-7 6 Q-8 -6 0 -8 Q8 -6 7 6z', P.red, { ex: 2, w: 2 }) + line('M-7 0 h14', 2.4, P.white) + line('M-10 9 q5 -4 10 0 q5 4 10 0', 1.6, X.sea); };
  A.mapDeco.c2kelp = function () { return line('M-4 10 q-6 -10 0 -20 M4 10 q6 -12 0 -22', 2.6, X.leaf) + circ(-2, -8, 2, P.lime, { ex: 0, w: 1 }); };
  A.mapDeco.c2lamp = function () { return line('M0 12 V-6', 2.4) + sh('M-6 -6 h12 q2 8 -2 12 h-8 q-4 -4 -2 -12z', P.lemon, { ex: 1, w: 1.6 }) + circ(0, 0, 9, X.glow, { ex: 0, w: 0 }).replace('<path', '<path opacity=".3"'); };
  // Harbour town tiles: sandy cobbles, white walls, sea-blue roofs.
  A.tileSets.c2harbour = { floor: '#ecd9b8', floor2: '#e2cba4', wall: P.stone2, wallTop: P.aqua, house: P.white, roof: X.sea, well: P.sky, exit: P.lime,
    door: P.lemon, pipe: P.stone2, fence: P.sand2, table: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
