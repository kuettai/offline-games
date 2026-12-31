// Pip Ember & Ribbon art: chapter 5 backdrops (Bellmarch: the Grand Stage, Ostra's office, backstage ropes, rooftops and
// gulls, the bay street, the Old Ferry at dawn from the river), the fight stages, the route map ground (mapBg.c5bay, the
// districts along the bay) and its props (mapDeco c5*), and the city tile set. Uses A.paint from art/places.js.
// Story bg: viewBox 0 0 390 300; fight stage: 0 0 390 330. Palette (closed): kit names + LOOK.X (dusk, sea, velvet, gold).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X, T = A.paint;
  var GLOOM = ['#b9a6d6', '#9a86c2', '#7d6aa8', '#5e4f88'], PINE2 = '#3e5a3e';
  function curtains() {
    return sh('M0 0 H70 Q56 150 76 300 H0z', X.velvet, { ex: 0, w: 1.6 }) + sh('M390 0 H320 Q334 150 314 300 H390z', X.velvet, { ex: 0, w: 1.6 }) +
      sh('M0 0 H390 V40 Q330 64 270 44 Q195 70 120 44 Q60 64 0 40z', X.velvet2, { ex: 0, w: 1.6 }) + line('M0 22 H390', 3, X.gold);
  }
  function houses(y, n) {
    var s = '', cols = [P.cream, P.sand, '#f2d6c4', P.stone];
    for (var i = 0; i < n; i++) { var x = i * (390 / n), w = 390 / n - 6, h = 70 + (i * 23) % 40; s += rect(x, y - h, w, h, cols[i % 4], { ex: 0, w: 1.6 }) + sh('M' + (x - 4) + ' ' + (y - h) + ' L' + (x + w / 2) + ' ' + (y - h - 24) + ' L' + (x + w + 4) + ' ' + (y - h) + 'z', P.red, { ex: 0, w: 1.6 }) + rect(x + w / 2 - 6, y - h + 20, 12, 14, X.glow, { ex: 0, w: 1.2 }); }
    return s;
  }
  function lanterns(y) { var s = line('M0 ' + y + ' Q195 ' + (y + 30) + ' 390 ' + y, 1.6); for (var x = 30; x < 390; x += 50) s += circ(x, y + 12 + Math.sin(x / 390 * Math.PI) * 18, 6, X.glow, { ex: 0, w: 1.2 }); return s; }
  function gull(x, y) { return line('M' + (x - 10) + ' ' + y + ' q5 -6 10 0 q5 -6 10 0', 2.2); }
  A.bg.c5cross = function () {   // the cross-cut page: left the purple wood, right the bright stage city
    return T.story('<rect width="195" height="300" fill="' + GLOOM[3] + '"/>' + sh('M20 260 L60 120 L100 260z M90 260 L130 100 L170 260z', PINE2, { ex: 0, w: 1.6 }) +
      '<g transform="translate(195 0)"><rect width="195" height="300" fill="' + X.dusk1 + '"/>' + '<g transform="scale(.5 1)">' + houses(260, 6) + '</g>' + '</g>' + line('M195 0 V300', 4));
  };
  A.bg.c5stage = function () { return T.story('<rect width="390" height="300" fill="' + X.velvet2 + '"/>' + '<path d="M195 0 L70 260 H320z" fill="' + P.lemon + '" opacity=".2"/>' + curtains() + rect(0, 250, 390, 50, P.sand2, { ex: 0, w: 1.6 }) + lanterns(60)); };
  A.bg.c5office = function () {
    return T.story('<rect width="390" height="300" fill="#e9d2c0"/>' + rect(40, 40, 120, 90, X.sea, { ex: 0, w: 1.6 }) + line('M100 40 V130 M40 85 H160', 2) +
      rect(200, 170, 170, 20, P.sand2, { ex: 0, w: 1.6 }) + rect(220, 150, 60, 20, P.white, { ex: 0, w: 1.4 }) + sh('M300 150 l30 -10 l10 10z', P.white, { ex: 0, w: 1.4 }) +
      line('M210 190 v80 M360 190 v80', 4, P.sand2) + sh('M230 120 l16 -28 l16 28z', X.velvet, { ex: 0, w: 1.4 }));
  };
  A.bg.c5backstage = function () {
    var s = '<rect width="390" height="300" fill="#4a3a52"/>' + rect(0, 0, 390, 16, '#c98a52', { ex: 0, w: 1.6 });
    for (var x = 30; x < 390; x += 60) s += line('M' + x + ' 16 V' + (120 + (x * 7) % 90), 1.6, P.sand2);
    return T.story(s + sh('M60 140 h30 v40 h-30z M250 180 h30 v40 h-30z', P.sand2, { ex: 0, w: 1.6 }) + circ(195, 70, 20, '#9aa3c7', { ex: 0, w: 1.6 }) + rect(0, 250, 390, 50, '#c98a52', { ex: 0, w: 1.6 }));
  };
  A.bg.c5roof = function () { return T.story(T.sky(390, 300) + T.sun(300, 200, 20) + houses(300, 7) + gull(80, 60) + gull(140, 90) + gull(240, 50) + rect(0, 250, 390, 50, P.red, { ex: 0, w: 1.6 })); };
  A.bg.c5street = function () { return T.story(T.sky(390, 300) + '<rect y="200" width="390" height="40" fill="' + X.sea + '"/>' + houses(220, 6) + lanterns(40) + rect(0, 240, 390, 60, '#e8d2b0', { ex: 0, w: 1.6 })); };
  A.bg.c5dawn = function () {
    return T.story(T.sky(390, 300) + T.sun(195, 170, 24) + '<rect y="180" width="390" height="120" fill="' + X.sea + '"/>' + line('M0 200 q50 -6 100 0 t100 0 t100 0 t100 0', 2, X.sea2) +
      sh('M120 240 h150 l-20 24 h-110z', '#c98a52', { ex: 0, w: 1.6 }) + line('M195 240 V150', 3) + sh('M197 152 L250 200 H197z', P.pink, { ex: 0, w: 1.6 }) +
      rect(300, 210, 90, 12, P.sand2, { ex: 0, w: 1.6 }) + line('M320 222 v40 M370 222 v40', 4, P.sand2));
  };
  A.bg.fightC5street = function () { return T.stage(T.sky(390, 230) + '<rect y="170" width="390" height="60" fill="' + X.sea + '"/>' + houses(200, 6)); };
  A.bg.fightC5backstage = function () { return T.stage('<rect width="390" height="230" fill="#4a3a52"/>' + rect(0, 0, 390, 16, '#c98a52', { ex: 0, w: 1.6 }) + line('M60 16 V150 M160 16 V110 M260 16 V170 M340 16 V120', 1.6, P.sand2)); };
  A.bg.fightC5stage = function () { return T.stage('<rect width="390" height="230" fill="' + X.velvet2 + '"/>' + '<path d="M195 0 L70 230 H320z" fill="' + P.lemon + '" opacity=".2"/>' + curtains()); };
  // Route map ground: the districts along the bay, sea on the right edge, cobbles and gardens in bands.
  A.mapBg.c5bay = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#efdcc4"/>' + T.band(W, H, y(10.5), 14, '#e7cfb8') + T.band(W, H, y(6.5), 16, '#e9d9b0') +
      T.band(W, H, y(2.5), 12, '#e3cfc0') + '<rect x="' + (W - 18) + '" width="' + (2 * W) + '" height="' + H + '" fill="' + X.sea + '" opacity=".55"/>' +
      line('M' + (W - 18) + ' 0 V' + H, 2, X.sea2);
  };
  A.mapDeco.c5lamp = function () { return line('M0 12 V-12', 2.4) + sh('M-5 -16 h10 v8 h-10z', X.glow, { ex: 1, w: 1.6 }); };
  A.mapDeco.c5boat = function () { return sh('M-14 4 h28 l-6 8 h-16z', '#c98a52', { ex: 2, w: 2 }) + line('M0 4 V-14', 2) + sh('M2 -13 L12 2 H2z', P.pink, { ex: 0, w: 1.4 }); };
  A.mapDeco.c5poster = function () { return rect(-9, -12, 18, 22, P.cream, { ex: 2, w: 2 }) + sh('M-4 -6 l4 -4 l4 4 l-4 8z', P.pink, { ex: 0, w: 1.2 }); };
  A.mapDeco.c5gull = function () { return line('M-10 0 q5 -6 10 0 q5 -6 10 0', 2.4); };
  A.mapDeco.c5crate = function () { return rect(-9, -8, 18, 16, P.sand2, { ex: 2, w: 2 }) + line('M-9 -8 l18 16 M9 -8 l-18 16', 1.4); };
  // Town tiles: the stage city (pale cobbles, cream walls, red roofs, the bay as water).
  A.tileSets.c5city = { floor: '#ecdcc6', floor2: '#e2ceb4', wall: P.stone2, wallTop: P.sky, house: P.cream, roof: P.red, well: X.sea, exit: P.lime,
    door: P.lemon, pipe: P.stone2, fence: P.sand2, table: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
