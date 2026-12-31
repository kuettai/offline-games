// Pip Star Crew art, chapter 6: story and fight backgrounds for The Drift, the Drift Dock tiles, and the route-map
// ground and props (polish 3: mapBg / mapDeco). Light mode: space is drawn as a pale lilac sky with lemon stars.
// RPGStarArt.bg[id]() -> a full SVG (story: 0 0 390 300; fight: 0 0 390 330). Owner: places-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var SLICE = 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"', FILL = 'aria-hidden="true" preserveAspectRatio="none"';
  var SPACE = '#ece8ff', HULL = '#dfe4f2', HULL2 = '#c3c9e0', LEAF = '#7cbf59';
  function sky(w, h) { return '<rect width="' + w + '" height="' + h + '" fill="' + SPACE + '"/>'; }
  function star(x, y, r) {
    r = r || 6;
    var a = r / 3, b = 2 * r / 3;
    return sh('M' + x + ' ' + (y - r) + ' l' + a + ' ' + b + ' l' + b + ' ' + a + ' l' + -b + ' ' + a + ' l' + -a + ' ' + b + ' l' + -a + ' ' + -b + ' l' + -b + ' ' + -a + ' l' + b + ' ' + -a + 'z', P.lemon, { ex: 0, w: 1.4 });
  }
  function stars(list) { return list.map(function (p) { return star(p[0], p[1], p[2]); }).join(''); }
  function planet(x, y, r) { return circ(x, y, r, P.sand, { ex: 4, tex: 'h', band: [x + r / 3, y - r, r, 2 * r] }) + line('M' + (x - r) + ' ' + y + ' q' + r + ' ' + -r / 3 + ' ' + 2 * r + ' 0', 1.8); }
  function arc(d, col) { return '<path d="' + d + '" stroke="' + N + '" stroke-width="22" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="' + col + '" stroke-width="16" fill="none" stroke-linecap="round"/>'; }
  function ring(cx, cy, rx, ry) {   // the broken ring station: two hull arcs with a gap
    return arc('M' + (cx - rx) + ' ' + cy + ' A' + rx + ' ' + ry + ' 0 0 1 ' + (cx + rx * 0.7) + ' ' + (cy - ry * 0.7), HULL) +
      arc('M' + (cx + rx * 0.95) + ' ' + (cy - ry * 0.25) + ' A' + rx + ' ' + ry + ' 0 0 1 ' + (cx - rx * 0.6) + ' ' + (cy + ry * 0.8), HULL2);
  }
  function deck(y, h) { return sh('M0 ' + y + ' H390 V' + (y + h) + ' H0z', HULL, { ex: 0, tex: 'd2', band: [0, y, 390, 16] }) + line('M0 ' + y + ' H390', 2.6); }
  function vine(d) { return tube(d, LEAF, 6); }
  function leaf(x, y) { return sh('M' + x + ' ' + y + ' q8 -12 16 0 q-8 8 -16 0z', LEAF, { ex: 0, w: 1.6 }); }
  A.bg.launch = function () {   // Brindle Base pad: snow, the old shuttle, the moon sky
    return K.wrap('0 0 390 300', sky(390, 300) + stars([[40, 40], [120, 24, 5], [330, 50], [270, 20, 4]]) + planet(320, 110, 30) +
      sh('M0 230 Q195 200 390 230 V300 H0z', P.white, { ex: 0, tex: 'd2', band: [0, 220, 390, 20] }) + rect(110, 236, 170, 14, HULL2, { ex: 3 }) +
      sh('M170 236 V150 Q195 90 220 150 V236z', P.white, { ex: 4, tex: 'h', band: [206, 100, 20, 140] }) + circ(195, 170, 10, P.sky, { ex: 0, w: 2 }) +
      sh('M170 236 l-24 10 l24 -40z', P.red, { ex: 2 }) + sh('M220 236 l24 10 l-24 -40z', P.red, { ex: 2 }), SLICE);
  };
  A.bg.drift = function () {   // a hull deck under the broken ring, Saffa below
    return K.wrap('0 0 390 300', sky(390, 300) + stars([[30, 30], [90, 80, 4], [350, 30], [300, 90, 4]]) + planet(70, 230, 60) + ring(220, 130, 150, 60) +
      deck(250, 50) + vine('M0 70 Q40 90 30 140 Q24 180 60 250') + leaf(36, 120) + leaf(46, 200), SLICE);
  };
  A.bg.post = function () {   // the post deck: rows of little letter rockets
    var s = sky(390, 300) + stars([[50, 40], [200, 30, 5], [340, 60]]) + deck(220, 80);
    [70, 150, 230, 310].forEach(function (x, i) {
      s += sh('M' + (x - 10) + ' 220 V170 Q' + x + ' 140 ' + (x + 10) + ' 170 V220z', [P.pink, P.lemon, P.sky, P.lime][i], { ex: 3 }) +
        rect(x - 7, 186, 14, 10, P.white, { ex: 0, w: 1.6 }) + line('M' + (x - 7) + ' 186 l7 6 l7 -6', 1.4);
    });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.window = function () {   // a huge round window, Saffa below
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + HULL + '"/>' + circ(195, 140, 120, SPACE, { ex: 5 }) +
      stars([[120, 80], [260, 70, 5], [200, 50, 4]]) + planet(195, 210, 70) + line('M75 140 H315 M195 20 V260', 3) + deck(262, 38), SLICE);
  };
  A.bg.deck = function () {   // the quiet deck: three tall speakers (low, middle, high)
    var s = '<rect width="390" height="300" fill="' + P.peri + '"/>' + deck(230, 70);
    [100, 195, 290].forEach(function (x, i) {
      s += rect(x - 30, 100 - i * 20, 60, 130 + i * 20, P.cream, { ex: 4 }) + circ(x, 150 - i * 10, 18, P.violet, { ex: 0 }) + circ(x, 150 - i * 10, 7, P.lemon, { ex: 0, w: 1.6 }) +
        line('M' + (x - 8) + ' ' + (80 - i * 20) + ' q8 -10 16 0', 2.4, P.white);
    });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.core = function () {   // the Core Chamber: roots fill the walls round a glowing heart
    var s = '<rect width="390" height="300" fill="' + P.violet + '"/>' + circ(195, 130, 70, P.lemon, { ex: 0, tex: 'd2' }) + circ(195, 130, 40, P.white, { ex: 0 });
    s += vine('M0 40 Q80 60 120 130 Q140 180 110 260') + vine('M390 50 Q300 70 270 130 Q250 190 290 260') + vine('M60 0 Q140 40 160 90') + vine('M330 0 Q250 40 232 92');
    return K.wrap('0 0 390 300', s + leaf(120, 120) + leaf(256, 140) + deck(250, 50), SLICE);
  };
  A.bg.dock = function () {   // the Drift Dock: a window, a hatch, crates
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + HULL + '"/>' + rect(40, 60, 120, 90, SPACE, { ex: 4 }) + stars([[70, 90], [130, 110, 4]]) +
      rect(250, 80, 90, 150, HULL2, { ex: 4, tex: 'h', band: [320, 80, 20, 150] }) + circ(295, 150, 14, P.orange, { ex: 0 }) +
      rect(140, 190, 110, 50, P.orange, { ex: 4, tex: 'h', band: [220, 190, 30, 50] }) + line('M140 214 H250', 2) + deck(240, 60), SLICE);
  };
  A.bg.pump = function () {   // Ember Dome, the pump fixed: a bench with two pairs of goggles
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.sky + '"/>' + circ(70, 60, 22, P.lemon, { ex: 3 }) +
      sh('M0 210 Q195 180 390 210 V300 H0z', P.sand, { ex: 0, tex: 'd2', band: [0, 200, 390, 20] }) + rect(230, 90, 70, 130, P.stone2, { ex: 4 }) + tube('M230 130 H180 V210', P.sky, 10) +
      circ(265, 110, 14, P.orange, { ex: 2 }) + rect(60, 220, 120, 12, P.orange, { ex: 3 }) + line('M70 232 v24 M170 232 v24', 3) +
      circ(98, 214, 7, P.aqua, { ex: 0, w: 2 }) + circ(114, 214, 7, P.aqua, { ex: 0, w: 2 }) + circ(136, 214, 6, P.aqua, { ex: 0, w: 2 }) + circ(150, 214, 6, P.aqua, { ex: 0, w: 2 }), SLICE);
  };
  A.bg.garden = function () {   // the Ember Dome garden: dry ground, the first green reeds
    var s = '<rect width="390" height="300" fill="#dff6ff"/>' + line('M20 300 V120 Q195 -10 370 120 V300', 3) +
      sh('M0 220 Q195 200 390 220 V300 H0z', P.sand2, { ex: 0, tex: 'd2', band: [0, 210, 390, 20] });
    [150, 190, 230].forEach(function (x, i) { s += line('M' + x + ' 222 q' + (i - 1) * 6 + ' -40 ' + (i - 1) * 4 + ' -70', 5, LEAF) + leaf(x - 2, 180 - i * 6); });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  // Fight stages (map bg 'drift', dungeon bg 'ring').
  A.bg.fightDrift = function () {
    return K.wrap('0 0 390 330', sky(390, 330) + stars([[40, 40], [200, 30, 5], [340, 70]]) + ring(220, 120, 150, 50) +
      '<rect y="230" width="390" height="100" fill="' + HULL + '"/>' + line('M0 230 H390', 2.6), FILL);
  };
  A.bg.fightRing = function () {
    var s = '<rect width="390" height="330" fill="' + HULL2 + '"/>';
    for (var x = 10; x < 390; x += 76) s += rect(x, 0, 14, 230, HULL, { ex: 0, w: 2 });
    s += vine('M0 60 Q120 100 170 40') + vine('M390 120 Q300 90 260 160') + '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6);
    return K.wrap('0 0 390 330', s, FILL);
  };
  // Drift Dock town tiles (the ui draws the tiles with these colours; 'inside' rooms use polish 3's set).
  A.tileSets = A.tileSets || {};
  A.tileSets.dock = { floor: HULL, floor2: '#eef1fa', wall: HULL2, wallTop: P.peri, house: '#ffffff', roof: P.sky, well: P.orange, exit: P.lime, door: P.lemon };
  // Route map: the Drift ground (mapBg.drift) and its props.
  A.mapBg = A.mapBg || {};
  A.mapDeco = A.mapDeco || {};
  A.mapBg.drift = function (W, H, y) {
    var band = A.mapBand ? A.mapBand(W, H, y(6.5), 14, '#e2f3d6', 1) + A.mapBand(W, H, y(2.6), 16, '#eef1fa') : '';
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="' + SPACE + '"/>' + band;
  };
  A.mapDeco.star = function () { return star(0, 0, 9); };
  A.mapDeco.panel = function () { return rect(-14, -8, 28, 16, P.sky, { ex: 2, w: 2, tex: 'h', band: [4, -8, 10, 16] }) + line('M0 -8 V8', 1.4); };
  A.mapDeco.antenna = function () { return line('M0 12 V-8 M-8 -2 L0 -8 L8 -2', 2.4) + circ(0, -10, 3, P.pink, { ex: 0, w: 1.6 }); };
  A.mapDeco.vine = function () { return line('M-12 10 Q-4 -4 4 -2 Q12 0 12 -12', 3, LEAF) + leaf(-4, -2); };
  A.mapDeco.window = function () { return circ(0, 0, 11, SPACE, { ex: 2, w: 2 }) + star(3, -2, 4); };
})(typeof window !== 'undefined' ? window : globalThis);
