// Pip Star Crew art, chapter 5: story and fight backgrounds for the Cold Moon (the lab pod hall, the moon's ice
// plain, the drill shed, the vault door, the Ice Vents, the vault garden, the star ridge), the route-map ground and
// props (polish 3 A.mapBg / A.mapDeco) and the 'snow' town tile set. Owner: places-art job. Light mode only.
// RPGStarArt.bg[id]() -> a full SVG (story: 0 0 390 300; fight: 0 0 390 330).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var SLICE = 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"', ICE = '#dff6ff', ICE2 = '#b8e4f4';
  function suns(x, y) { return circ(x, y, 9, P.lemon, { ex: 2 }) + circ(x + 24, y + 8, 6, P.orange, { ex: 2 }); }
  function saffa(x, y) { return circ(x, y, 26, P.sand, { ex: 3, tex: 'd2', band: [x, y - 26, 26, 52] }) + line('M' + (x - 22) + ' ' + (y + 6) + ' q22 -10 44 0', 1.6); }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) { var x = (i * 97) % 380 + 6, y = (i * 53) % 120 + 10; s += sh('M' + x + ' ' + (y - 5) + ' l2 3 l3 2 l-3 2 l-2 3 l-2 -3 l-3 -2 l3 -2z', P.lemon, { ex: 0, w: 1.2 }); } return s; }
  function ground(y, c1, c2) { return sh('M-10 ' + y + ' Q100 ' + (y - 24) + ' 210 ' + y + ' T400 ' + (y - 6) + ' V320 H-10z', c1, { ex: 0 }) + sh('M-10 ' + (y + 36) + ' Q120 ' + (y + 14) + ' 260 ' + (y + 34) + ' T400 ' + (y + 28) + ' V320 H-10z', c2, { ex: 0, tex: 'd2', band: [0, y + 36, 400, 24] }); }
  function peaks(y) { return sh('M20 ' + y + ' L60 ' + (y - 60) + ' L100 ' + y + 'z M260 ' + y + ' L310 ' + (y - 80) + ' L360 ' + y + 'z', ICE2, { ex: 3, tex: 'h', band: [80, y - 80, 300, 80] }) + sh('M52 ' + (y - 48) + ' L60 ' + (y - 60) + ' L68 ' + (y - 48) + 'z M300 ' + (y - 66) + ' L310 ' + (y - 80) + ' L320 ' + (y - 66) + 'z', P.white, { ex: 0, w: 1.6 }); }
  function wrap(s) { return K.wrap('0 0 390 300', s, SLICE); }
  A.bg.moon = function () { return wrap('<rect width="390" height="300" fill="' + P.peri + '"/>' + stars(10) + saffa(320, 60) + suns(60, 40) + peaks(200) + ground(196, ICE, ICE2)); };
  A.bg.stars = function () { return wrap('<rect width="390" height="300" fill="' + P.violet + '"/>' + stars(18) + line('M40 30 l60 40 M200 20 l50 34 M300 60 l40 26', 2.4, P.white) + ground(220, ICE2, P.stone)); };
  A.bg.podhall = function () {
    var s = '<rect width="390" height="300" fill="' + P.stone + '"/>' + rect(0, 0, 390, 40, P.stone2, { ex: 0, tex: 'h', band: [0, 0, 390, 40] });
    [50, 150, 250, 330].forEach(function (x) { s += sh('M' + (x - 26) + ' 230 V110 Q' + x + ' 80 ' + (x + 26) + ' 110 V230z', ICE, { ex: 3 }) + line('M' + (x - 14) + ' 140 h28', 1.6); });
    s += line('M0 80 q60 30 100 0 t120 10 M280 40 q30 40 110 20', 4, P.lime) + rect(0, 230, 390, 70, P.cream, { ex: 0 }) + line('M0 230 H390', 2.6);
    return wrap(s);
  };
  A.bg.drillshed = function () {
    var s = '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(300, 40) + ground(210, ICE, ICE2) +
      sh('M40 230 V140 L120 100 L200 140 V230z', P.stone, { ex: 4, tex: 'h', band: [170, 100, 30, 130] }) + rect(80, 170, 80, 60, P.stone2, { ex: 2 }) +
      sh('M230 236 h100 v-40 h-100z', P.orange, { ex: 3 }) + sh('M330 216 l40 -10 l-40 -14z', P.white, { ex: 2 }) + circ(250, 244, 12, P.cream, { ex: 2 }) + circ(310, 244, 12, P.cream, { ex: 2 });
    return wrap(s);
  };
  A.bg.vaultdoor = function () {
    return wrap('<rect width="390" height="300" fill="' + ICE2 + '"/>' + circ(195, 140, 110, ICE, { ex: 5, tex: 'h', band: [260, 30, 50, 220] }) + circ(195, 140, 80, P.stone, { ex: 3 }) +
      sh('M195 80 Q240 130 195 200 Q150 130 195 80z', P.aqua, { ex: 2 }) + line('M195 84 V196 M195 120 l-18 -14 M195 150 l18 -14', 2.4) + ground(250, P.white, ICE));
  };
  A.bg.vents = function () {
    var s = '<rect width="390" height="300" fill="' + P.peri + '"/>' + sh('M0 0 H390 V60 Q340 90 300 60 Q250 100 200 60 Q150 96 100 60 Q50 90 0 60z', ICE2, { ex: 0, tex: 'h', band: [0, 40, 390, 40] });
    [[60, 160], [320, 140]].forEach(function (p) { s += sh('M' + p[0] + ' ' + p[1] + ' l14 -34 l14 34z', P.aqua, { ex: 3 }); });
    s += line('M190 250 q-10 -40 6 -80 M210 250 q10 -40 -6 -80', 3, P.white) + sh('M0 250 Q195 222 390 250 V300 H0z', ICE, { ex: 0, tex: 'd2' });
    return wrap(s);
  };
  A.bg.vault = function () {
    var s = '<rect width="390" height="300" fill="' + ICE + '"/>' + rect(0, 0, 390, 50, ICE2, { ex: 0 });
    [70, 160, 250, 330].forEach(function (x) { s += sh('M' + x + ' 230 q-14 -40 0 -70 q14 30 0 70z', P.lime, { ex: 2 }) + line('M' + x + ' 230 V170', 1.6); });
    s += circ(195, 150, 14, P.lime, { ex: 3 }) + circ(195, 150, 28, 'none', { ex: 0, w: 2 }) + sh('M0 230 H390 V300 H0z', P.cream, { ex: 0 }) + line('M0 230 H390', 2.6);
    return wrap(s);
  };
  function stage(top, crys, floor) {
    var s = '<rect width="390" height="330" fill="' + top + '"/>' + stars(6);
    [[40, 200], [330, 190]].forEach(function (p) { s += sh('M' + p[0] + ' ' + p[1] + ' l12 -28 l12 28z', crys, { ex: 3 }); });
    return K.wrap('0 0 390 330', s + '<rect y="230" width="390" height="100" fill="' + floor + '"/>' + line('M0 230 H390', 2.6), 'aria-hidden="true" preserveAspectRatio="none"');
  }
  A.bg.fightMoon = function () { return stage(P.peri, ICE2, ICE); };
  A.bg.fightIcevents = function () { return stage(P.violet, P.aqua, ICE2); };
  // route-map ground: the shuttle pad's grey dust, the white ice plain, the blue crystal shelf, the vault's ice
  A.mapBg = A.mapBg || {};
  A.mapDeco = A.mapDeco || {};
  A.mapBg.coldmoon = function (W, H, y) {
    var band = A.mapBand || function (w, y0, y1, a, fill) { return '<rect x="' + -w + '" y="' + Math.min(y0, y1) + '" width="' + 3 * w + '" height="' + Math.abs(y0 - y1) + '" fill="' + fill + '"/>'; };
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#d6e4f0"/>' +
      band(W, H, y(10.6), 14, '#e7f5fb', 1) + band(W, H, y(8.6), 16, '#d8f0fa', 1) + band(W, H, y(3.6), 14, '#f2f8fb') + band(W, H, y(1.4), 16, '#e4e2ea');
  };
  A.mapDeco.icepeak = function () { return sh('M-14 10 L0 -14 L14 10z', ICE2, { ex: 2, w: 2, tex: 'h', band: [2, -14, 12, 24] }) + sh('M-4 -7 L0 -14 L4 -7z', P.white, { ex: 0, w: 1.4 }); };
  A.mapDeco.crater = function () { return '<ellipse cx="0" cy="2" rx="15" ry="7" fill="#c9d6e2" stroke="' + N + '" stroke-width="2"/>' + '<ellipse cx="0" cy="4" rx="9" ry="3.5" fill="#b3c3d2"/>'; };
  A.mapDeco.vent = function () { return sh('M-10 10 L-6 0 H6 L10 10z', P.stone2, { ex: 2, w: 2 }) + line('M-3 -2 q-4 -6 0 -12 M4 -2 q4 -6 0 -12', 1.8, '#ffffff'); };
  A.mapDeco.crystal = A.mapDeco.crystal || function () { return sh('M-8 10 l2 -14 l5 -4 l3 18z', P.aqua, { ex: 2, w: 1.8 }) + sh('M2 10 l3 -10 l5 4 l-1 6z', '#b8f2f6', { ex: 2, w: 1.8 }); };
  A.mapDeco.dome = A.mapDeco.dome || function () { return sh('M-16 8 Q-16 -12 0 -12 Q16 -12 16 8z', ICE, { ex: 2, w: 2 }); };
  A.mapDeco.rock = A.mapDeco.rock || function () { return sh('M-13 8 L-9 -4 L-1 -9 L9 -6 L13 8z', '#c9d6e2', { ex: 2, w: 2 }); };
  // the Brindle Base town tiles: snowy floor, white domes, blue roofs, planters
  A.tileSets = A.tileSets || {};
  A.tileSets.snow = { floor: '#f2f8fb', floor2: '#e3f1f8', wall: '#b3c3d2', wallTop: P.sky, house: '#ffffff', roof: P.sky, well: '#9ad56b', exit: P.lime, door: P.lemon,
    pipe: P.stone2, fence: ICE2, table: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
