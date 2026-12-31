// Pip Ember & Ribbon art: chapter 4 backdrops (the Shade Wood: pines, purple gloom, the exile camp, the Old Shrine, the
// Old Ferry at dawn), the fight stages, the route map ground (mapBg.c4paper, a paper-map look) and its props (mapDeco
// c4*), and the camp tile set. Uses A.paint from art/places.js. Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330.
// Palette (closed): kit names + LOOK.X (dusk bands, ember, glow, leaf) + GLOOM (the wood's purple set).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var GLOOM = ['#b9a6d6', '#9a86c2', '#7d6aa8', '#5e4f88'], PINE = '#4f6b4a', PINE2 = '#3e5a3e';
  function pines(y, n, col, h) {
    var s = '';
    for (var i = 0; i < n; i++) { var x = -10 + i * (410 / (n - 1)), k = h * (0.8 + ((i * 37) % 5) / 10); s += sh('M' + (x - k * 0.4) + ' ' + y + ' L' + x + ' ' + (y - k) + ' L' + (x + k * 0.4) + ' ' + y + 'z', col, { ex: 0, w: 1.6 }); }
    return s;
  }
  function tent(x, y, col) { return sh('M' + (x - 34) + ' ' + y + ' L' + x + ' ' + (y - 46) + ' L' + (x + 34) + ' ' + y + 'z', col, { ex: 0, w: 1.6 }) + sh('M' + (x - 8) + ' ' + y + ' L' + x + ' ' + (y - 22) + ' L' + (x + 8) + ' ' + y + 'z', N, { ex: 0 }); }
  function banner(x, y) { return line('M' + x + ' ' + y + ' v-60', 2.4) + sh('M' + x + ' ' + (y - 60) + ' h22 l-5 8 l5 8 h-22z', P.sky, { ex: 0, w: 1.6 }); }
  function fire(x, y) { return '<circle cx="' + x + '" cy="' + (y - 10) + '" r="40" fill="' + X.glow + '" opacity=".35"/>' + sh('M' + (x - 14) + ' ' + y + ' Q' + x + ' ' + (y - 40) + ' ' + (x + 14) + ' ' + y + 'z', X.ember, { ex: 0, w: 1.6 }) + line('M' + (x - 20) + ' ' + (y + 4) + ' h40', 4, P.sand2); }
  function shrine(x, y) {
    return rect(x - 60, y - 70, 120, 70, P.stone, { ex: 0, w: 1.6 }) + sh('M' + (x - 76) + ' ' + (y - 70) + ' L' + x + ' ' + (y - 110) + ' L' + (x + 76) + ' ' + (y - 70) + 'z', P.stone2, { ex: 0, w: 1.6 }) +
      rect(x - 16, y - 46, 32, 46, N, { ex: 0 }) + circ(x, y - 86, 6, X.glow, { ex: 0, w: 1.2 });
  }
  A.bg.c4cross = function () {   // the cross-cut page: left half the stage in Bellmarch, right half the cold river bank
    return T.story('<rect width="195" height="300" fill="' + X.velvet2 + '"/>' + '<path d="M97 0 L20 300 H175z" fill="' + P.lemon + '" opacity=".25"/>' +
      sh('M0 0 H50 Q40 150 56 300 H0z', X.velvet, { ex: 0, w: 1.6 }) + rect(0, 250, 195, 50, P.sand2, { ex: 0, w: 1.6 }) +
      '<rect x="195" width="195" height="300" fill="' + GLOOM[3] + '"/>' + '<path d="M195 120 H390 V300 H195z" fill="' + GLOOM[1] + '"/>' +
      '<g transform="translate(195 0) scale(.5 1)">' + pines(150, 6, PINE2, 70) + '</g>' + line('M195 0 V300', 4) + line('M195 230 q50 -8 100 0 t100 0', 2, X.sea));
  };
  A.bg.c4camp = function () { return T.story(T.sky(390, 300) + T.sun(320, 180, 16) + pines(200, 8, PINE, 90) + T.hills(390, 230, X.leaf, 20) + tent(110, 250, P.cream) + tent(270, 246, P.sand) + banner(190, 250) + fire(190, 280)); };
  A.bg.c4wood = function () { return T.story(T.sky(390, 300, GLOOM) + pines(220, 9, PINE2, 140) + pines(260, 7, PINE, 110) + circ(80, 120, 6, P.violet, { ex: 0, w: 1 }) + circ(300, 90, 5, P.violet, { ex: 0, w: 1 })); };
  A.bg.c4fire = function () { return T.story('<rect width="390" height="300" fill="' + GLOOM[3] + '"/>' + pines(210, 8, PINE2, 120) + T.hills(390, 250, GLOOM[2], 14) + fire(195, 260) + circ(320, 50, 14, '#f6ecd8', { ex: 0, w: 1.4 })); };
  A.bg.c4glade = function () {
    return T.story(T.sky(390, 300, GLOOM) + pines(200, 8, PINE2, 120) + T.hills(390, 240, X.leaf, 16) +
      circ(90, 140, 8, P.sky, { ex: 0, w: 1.4 }) + circ(150, 110, 6, P.sky, { ex: 0, w: 1.4 }) + circ(260, 120, 7, P.sky, { ex: 0, w: 1.4 }) + circ(320, 150, 6, P.sky, { ex: 0, w: 1.4 }));
  };
  A.bg.c4shrine = function () { return T.story(T.sky(390, 300, GLOOM) + pines(220, 7, PINE2, 100) + shrine(195, 250) + rect(0, 250, 390, 50, P.stone2, { ex: 0, w: 1.6 })); };
  A.bg.c4dawn = function () {
    return T.story(T.sky(390, 300) + T.sun(195, 170, 24) + '<rect y="180" width="390" height="120" fill="' + X.sea + '"/>' + line('M0 200 q50 -6 100 0 t100 0 t100 0 t100 0', 2, X.sea2) +
      rect(20, 210, 150, 12, P.sand2, { ex: 0, w: 1.6 }) + line('M40 222 v40 M100 222 v40 M150 222 v40', 4, P.sand2) + sh('M260 200 L300 160 L300 200z', P.pink, { ex: 0, w: 1.6 }) + line('M300 160 v44', 2.4));
  };
  A.bg.fightC4wood = function () { return T.stage(T.sky(390, 230, GLOOM) + pines(220, 9, PINE2, 130)); };
  A.bg.fightC4glade = function () { return T.stage(T.sky(390, 230, GLOOM) + pines(200, 8, PINE2, 110) + circ(90, 120, 7, P.sky, { ex: 0, w: 1.4 }) + circ(300, 110, 7, P.sky, { ex: 0, w: 1.4 })); };
  A.bg.fightC4shrine = function () { return T.stage(T.sky(390, 230, GLOOM) + shrine(195, 230)); };
  // Route map ground: a paper map (DESIGN 3) on today's board: parchment with ink rivers and soft wood bands.
  A.mapBg.c4paper = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="' + X.parch + '"/>' + T.band(W, H, y(11.5), 16, '#e3d3e6') + T.band(W, H, y(6.5), 18, '#dfe5c8') +
      T.band(W, H, y(2.5), 12, '#e8dcc0') + line('M-20 ' + y(0.6) + ' q60 -14 120 0 t120 0 t120 0 t120 0', 3, X.sea) + line('M30 ' + y(9.2) + ' q40 -8 80 0 M270 ' + y(4.4) + ' q40 -8 80 0', 2, '#c9a98c');
  };
  A.mapDeco.c4pine = function () { return sh('M0 -16 L11 8 H-11z', PINE, { ex: 2, w: 2 }) + line('M0 8 v6', 2.4, P.sand2); };
  A.mapDeco.c4stone = function () { return sh('M-6 10 L-5 -12 L5 -14 L6 10z', P.stone2, { ex: 2, w: 2 }) + line('M-2 -8 l3 4', 1.4); };
  A.mapDeco.c4tent = function () { return sh('M-13 9 L0 -12 L13 9z', P.cream, { ex: 2, w: 2 }) + sh('M-3 9 L0 0 L3 9z', N, { ex: 0 }); };
  A.mapDeco.c4fern = function () { return line('M0 10 Q-2 -2 -10 -8 M0 10 Q2 -4 10 -10 M0 10 V-12', 2.4, X.leaf) + sh('M-3 10 h6 v2 h-6z', P.sand2, { ex: 0, w: 1 }); };
  A.mapDeco.c4mushroom = function () { return sh('M-10 0 Q0 -14 10 0z', P.violet, { ex: 2, w: 2 }) + sh('M-3 0 h6 v9 h-6z', P.cream, { ex: 0, w: 1.6 }); };
  A.mapDeco.c4lantern = function () { return line('M0 12 V-10', 2) + sh('M-5 -10 h10 v10 h-10z', P.sky, { ex: 1, w: 1.6 }) + circ(0, -5, 2, P.white, { ex: 0, w: 0 }); };
  // Town tiles: the exile camp (pine-needle ground, canvas tents, blue banners).
  A.tileSets.c4camp = { floor: '#d9cfae', floor2: '#cfc39f', wall: PINE2, wallTop: PINE, house: P.cream, roof: P.sky, well: X.ember, exit: P.lime,
    door: P.lemon, pipe: P.stone2, fence: P.sand2, table: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
