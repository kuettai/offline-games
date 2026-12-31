// Pip Ember & Ribbon art: chapter 6 cut-scene art (A.cut.c6*), for c6Dance (cuts/ch6.js). Built with the RPGArt kit
// like art/cuts.js. Lila, Dob, Soren and Bram's faces are reused by id (walk.lila, portrait.*); new here: the Valley
// Front backdrop, Hask's pike line (spears lowered one by one), General Hask close, Bram raising or lowering his shield,
// and the falling petals. Palette (closed): kit names (graded by art/theme.js) + the look's dusk set (A.X), plum-brown
// ink; ONE accent: Lila pink #ff5fa8 (ribbons, petals). Light mode only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {};
  var C = A.cut, PINK = '#ff5fa8';
  var X = A.X || { dusk1: '#f6c9a0', dusk2: '#eea48f', dusk3: '#c98aa6', dusk4: '#8e78ad', glow: '#ffb46b', velvet: '#9b2f4a', gold: '#e3a93f', leaf: '#6f8a43' };
  var CAST = (root.RPGRibbonCast && root.RPGRibbonCast.P) || {};
  var B = CAST.bram || { skin: '#e0a47c', steel: '#b9c0d4', tabard: '#4d6fd1', plume: '#ff6b5a', wood: '#c98a4e' };
  var IRON = '#9aa3c7', LEG = '#6e6a86';   // Varek's legion: iron plate, a grey-plum tabard
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function W(vb, s, slice) { return K.wrap(vb, s, slice ? 'aria-hidden="true" preserveAspectRatio="none"' : undefined); }

  // The Valley Front at dawn, world 390 x 1100: dusk bands, far tents on both ridges, the trampled field, planted banners
  C.c6Valley = function () {
    var pt = A.paint, s = pt ? pt.sky(390, 640) : '<rect width="390" height="640" fill="' + X.dusk2 + '"/>';
    if (pt) s += pt.sun(195, 470, 26);
    s += '<path d="M-10 560 Q90 500 195 540 T400 520 V1110 H-10z" fill="' + X.dusk3 + '" opacity=".55"/>';
    for (var i = 0; i < 6; i++) { var x = 20 + i * 66, y = 540 - (i % 2) * 10; s += sh('M' + x + ' ' + y + ' l12 -18 l12 18z', i % 2 ? P.cream : P.stone, { ex: 0, w: 1.4 }); }
    s += rect(-10, 580, 410, 530, P.sand, { ex: 0, w: 1.8 }) + line('M-10 580 Q195 566 400 580', 2);
    for (var r = 0; r < 14; r++) { var yy = 610 + r * 34; s += line('M' + (-10 + (r % 3) * 12) + ' ' + yy + ' Q195 ' + (yy - 10) + ' 400 ' + yy, 1.2, P.sand2); }
    for (i = 0; i < 18; i++) s += line('M' + (rnd(i) * 390).toFixed(0) + ' ' + (620 + rnd(i + 20) * 440).toFixed(0) + ' l3 -10 l3 10', 1.4, X.leaf);
    [[30, 600, P.red], [360, 596, X.velvet]].forEach(function (b) {   // two banners, one each side
      s += line('M' + b[0] + ' ' + b[1] + ' v-130', 3) + sh('M' + b[0] + ' ' + (b[1] - 128) + ' h' + (b[0] < 200 ? 34 : -34) + ' l' + (b[0] < 200 ? -8 : 8) + ' 16 l' + (b[0] < 200 ? 8 : -8) + ' 16 h' + (b[0] < 200 ? -34 : 34) + 'z', b[2], { ex: 2 });
    });
    s += sh('M140 860 l30 -8 l22 6 l-8 14 h-36z', P.stone2, { ex: 2 }) + circ(150, 874, 9, P.sand2, { ex: 0, w: 1.6 }) + line('M196 856 l26 -22', 3, P.sand2);   // a broken cart
    return W('0 0 390 1100', s, 1);
  };

  // Hask's line, 300 x 170: five legion pikemen facing left. v = how many have lowered their pikes (0-5, from the left).
  function pikeman(x, y, down) {
    var s = line('M' + (x - 6) + ' ' + (y + 96) + ' v34 M' + (x + 8) + ' ' + (y + 96) + ' v34', 6) + line('M' + (x - 6) + ' ' + (y + 96) + ' v34 M' + (x + 8) + ' ' + (y + 96) + ' v34', 3, LEG);
    s += sh('M' + (x - 14) + ' ' + (y + 44) + ' h30 l4 54 h-38z', LEG, { ex: 2 }) + rect(x - 12, y + 40, 26, 14, IRON, { ex: 0, w: 1.6 });
    s += circ(x, y + 30, 12, P.skin, { ex: 0, w: 1.8 }) + sh('M' + (x - 13) + ' ' + (y + 30) + ' Q' + x + ' ' + (y + 6) + ' ' + (x + 13) + ' ' + (y + 30) + ' h4 v-4 Q' + x + ' ' + (y + 2) + ' ' + (x - 15) + ' ' + (y + 26) + 'z', IRON, { ex: 0, w: 1.8 });
    s += line('M' + (x - 8) + ' ' + (y + 31) + ' h4', 2);
    if (down) s += tube('M' + (x + 16) + ' ' + (y + 34) + ' L' + (x - 32) + ' ' + (y + 136), P.sand2, 3) + sh('M' + (x - 30) + ' ' + (y + 132) + ' l-6 14 l-4 -12z', IRON, { ex: 0, w: 1.4 });
    else s += tube('M' + (x + 26) + ' ' + (y + 70) + ' L' + (x - 70) + ' ' + (y + 64), P.sand2, 3) + sh('M' + (x - 70) + ' ' + (y + 60) + ' l-14 4 l14 4z', IRON, { ex: 0, w: 1.4 });
    return s + circ(x - 8, y + 66, 4, P.skin, { ex: 0, w: 1.4 });
  }
  C.c6Line = function (v) {
    var n = +v || 0, s = '';
    for (var i = 4; i >= 0; i--) s += pikeman(70 + i * 52, 4 + (i % 2) * 8, i < n);
    return W('0 0 300 170', s);
  };

  // General Hask close, 160 x 190: dented helm, grey beard, battered plate, the banner spear behind.
  // v: 'mad' (the charge: brows down, a shout) | 'still' (brows up, mouth shut, he has seen her)
  C.c6Hask = function (v) {
    var mad = v !== 'still', GREY = '#d9d3dc';
    var s = tube('M132 190 L132 8', P.sand2, 4) + sh('M132 10 h-40 l8 14 l-8 14 h40z', X.velvet, { ex: 2 });
    s += sh('M10 190 Q14 132 52 124 H108 Q146 132 150 190z', IRON, { ex: 3, tex: 'h', band: [120, 124, 30, 70] }) + line('M44 150 l10 8 M112 146 l-6 12', 2) + line('M80 128 v62', 2);
    s += sh('M50 70 Q48 120 80 126 Q112 120 110 70z', P.skin, { ex: 0, w: 2 });
    s += sh('M50 96 Q52 140 80 146 Q108 140 110 96 Q96 112 80 110 Q64 112 50 96z', GREY, { ex: 0, w: 2 });
    s += sh('M44 76 Q44 30 80 28 Q116 30 116 76 L106 74 Q104 50 80 48 Q56 50 54 74z', IRON, { ex: 2 }) + line('M62 40 l6 6 M98 38 l-4 7', 1.8);
    s += mad ? line('M60 76 l14 6 M100 76 l-14 6', 3) + circ(67, 86, 3, K.N, { ex: 0, w: 0 }) + circ(93, 86, 3, K.N, { ex: 0, w: 0 }) + sh('M68 112 Q80 104 92 112 Q86 124 80 124 Q74 124 68 112z', '#8a2f45', { ex: 0, w: 1.8 })
      : line('M60 72 q8 -4 14 0 M86 72 q8 -4 14 0', 2.6) + circ(67, 86, 4, P.white, { ex: 0, w: 1.6 }) + circ(93, 86, 4, P.white, { ex: 0, w: 1.6 }) + circ(67, 86, 1.8, K.N, { ex: 0, w: 0 }) + circ(93, 86, 1.8, K.N, { ex: 0, w: 0 }) + line('M72 112 h16', 2.2);
    return W('0 0 160 190', s);
  };

  // Bram side-on facing right, -4 -6 98 130 (the walk viewBox): v 'up' = the round shield raised before him,
  // 'down' = the shield lowered to his side, rim on the grass.
  C.c6Bram = function (v) {
    var up = v !== 'down', x = 48;
    var helm = sh('M' + (x - 20) + ' 26 C' + (x - 20) + ' 6 ' + (x + 20) + ' 6 ' + (x + 20) + ' 26 L' + (x + 20) + ' 34 L' + (x - 20) + ' 34Z', B.steel, { ex: 2 }) +
      sh('M' + x + ' 8 C' + (x + 10) + ' -10 ' + (x + 34) + ' -8 ' + (x + 38) + ' 8 C' + (x + 28) + ' 0 ' + (x + 14) + ' 2 ' + (x + 4) + ' 12Z', B.plume, { ex: 1 });
    var shield = up ? circ(74, 66, 26, B.wood, { ex: 3 }) + circ(74, 66, 10, B.steel, { ex: 0, w: 2 }) : sh('M46 120 a24 10 0 1 0 48 0 a24 10 0 1 0 -48 0z', B.wood, { ex: 2 }) + circ(70, 120, 5, B.steel, { ex: 0, w: 1.6 });
    return K.wrap('-4 -6 98 130', K.sideBody(B.tabard, B.skin) + K.sideHead(null, B.skin) + helm + shield);
  };

  // Petals and ribbon scraps, a screen layer 390 x 693, two drawings (a / b) dealt on twos so they flutter
  C.c6Petals = function (v) {
    var s = '', o = v === 'b' ? 1 : 0;
    for (var i = 0; i < 26; i++) {
      var x = rnd(i) * 390, y = rnd(i + 50) * 693, a = ((rnd(i + 9) * 180) + o * 40).toFixed(0), c = i % 3 ? PINK : P.white;
      s += '<g transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') rotate(' + a + ')">' + sh('M0 -6 Q6 0 0 6 Q-6 0 0 -6z', c, { ex: 0, w: 1.2 }) + '</g>';
    }
    for (i = 0; i < 4; i++) s += line('M' + (40 + i * 96) + ' ' + (120 + (i % 2) * 260 + o * 12) + ' q20 ' + (o ? -14 : 14) + ' 40 0 t40 0', 3, PINK);
    return W('0 0 390 693', s, 1);
  };
})(typeof window !== 'undefined' ? window : globalThis);
