// Pip Star Crew art, chapter 4: story and fight backgrounds for the Buried Lab (the far salt shore, the lab door,
// the caretaker bay, the pod hall, the sealed hall, the Root Heart), the fight stage (map / dungeon bg 'lab' ->
// A.bg.fightLab), the lab tile colours (dungeon look 'c4lab') and the polish 3 route-map ground
// (scenery look 'buriedlab' -> A.mapBg.buriedlab, using A.mapBand from art/places.js when it is there).
// RPGStarArt.bg[id]() -> a full SVG (story: 0 0 390 300; fight: 0 0 390 330). Owner: places-art job. Light only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var SLICE = 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"';
  var WALL = '#cfd3f4', WALL2 = '#b6bbec', ROOT = '#7a9a52', ROOT2 = '#5d7a3c';
  function story(body) { return K.wrap('0 0 390 300', body, SLICE); }
  function labRoom(fill) {   // a light lab room: wall, floor, a pipe across the top
    return '<rect width="390" height="300" fill="' + (fill || WALL) + '"/>' + K.tube('M0 40 H390', P.stone2, 10) +
      '<rect y="230" width="390" height="70" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6) +
      line('M60 230 L30 300 M190 230 V300 M320 230 L350 300', 1.4, P.stone2);
  }
  function roots(y) { return K.tube('M-10 ' + y + ' Q80 ' + (y - 40) + ' 160 ' + (y + 10), ROOT2, 9) + K.tube('M400 ' + (y - 10) + ' Q300 ' + (y - 50) + ' 220 ' + y, ROOT, 7); }
  function pod(x, face) {
    return sh('M' + (x - 26) + ' 230 V120 Q' + (x - 26) + ' 90 ' + x + ' 90 Q' + (x + 26) + ' 90 ' + (x + 26) + ' 120 V230z', '#e6fbff', { ex: 3, tex: 'd2', band: [x + 10, 90, 16, 140] }) +
      (face ? circ(x, 150, 14, P.skin, { ex: 0, w: 2 }) + line('M' + (x - 6) + ' 150 h4 M' + (x + 2) + ' 150 h4', 1.8) : '') +
      line('M' + (x - 18) + ' 110 l6 6 M' + (x + 8) + ' 120 l8 -4 M' + (x - 10) + ' 200 l6 4', 1.6, P.white) + circ(x, 216, 4, P.lime, { ex: 0, w: 1.6 });
  }
  A.bg.c4_shore = function () {
    return story('<rect width="390" height="300" fill="' + P.sky + '"/>' + circ(300, 50, 16, P.lemon, { ex: 3 }) + circ(334, 64, 9, P.orange, { ex: 2 }) +
      '<rect y="150" width="390" height="60" fill="#dff6ff"/>' + line('M20 170 h40 M120 186 h60 M260 176 h50', 2, P.white) +
      sh('M-10 210 Q120 180 240 205 T400 200 V300 H-10z', P.sand, { ex: 0, tex: 'd2', band: [0, 240, 390, 40] }) +
      sh('M40 208 L110 208 L100 222 L50 222z', P.orange, { ex: 3 }) + line('M75 208 V170', 2.4) + sh('M75 172 L100 200 H75z', P.white, { ex: 0, w: 2 }) +
      sh('M250 214 L290 186 L330 214z', P.cream, { ex: 3 }) + sh('M300 220 L330 196 L360 220z', P.pink, { ex: 3 }));
  };
  A.bg.c4_labdoor = function () {
    return story('<rect width="390" height="300" fill="' + P.orange + '"/>' + circ(70, 50, 14, P.lemon, { ex: 3 }) +
      sh('M-10 150 Q190 110 400 150 V300 H-10z', P.sand, { ex: 0 }) +
      circ(195, 200, 80, P.stone2, { ex: 5, tex: 'h', band: [240, 120, 40, 160] }) + circ(195, 200, 60, P.stone, { ex: 0 }) +
      line('M150 200 h90 M195 150 v100', 3) + circ(240, 196, 6, P.lemon, { ex: 0, w: 2 }) + line('M222 214 l6 -10 v12 l-4 2', 2.4, P.red) +
      sh('M-10 250 Q190 220 400 250 V300 H-10z', P.sand2, { ex: 0, tex: 'd2' }));
  };
  A.bg.c4_bay = function () {
    return story(labRoom() + rect(30, 90, 90, 120, WALL2, { ex: 3 }) + [110, 140, 170].map(function (y) { return line('M42 ' + y + ' h66', 2); }).join('') +
      rect(270, 110, 90, 80, P.stone, { ex: 3 }) + rect(282, 122, 66, 40, '#e6fbff', { ex: 0 }) + line('M290 134 h40 M290 146 h28', 2, P.aqua) +
      circ(200, 70, 10, P.lemon, { ex: 2 }) + line('M200 50 V60', 2));
  };
  A.bg.c4_pods = function () { return story(labRoom('#d8dcf6') + pod(70) + pod(160, true) + pod(250) + pod(330) + roots(36)); };
  A.bg.c4_hall = function () {
    return story(labRoom() + rect(20, 70, 110, 160, P.orange, { ex: 3, tex: 'h', band: [100, 70, 30, 160] }) + rect(260, 70, 110, 160, P.orange, { ex: 3, tex: 'h', band: [340, 70, 30, 160] }) +
      line('M130 70 V230 M260 70 V230', 3) + sh('M170 230 L180 200 L210 200 L220 230z', P.orange, { ex: 2 }) + circ(195, 196, 6, P.lemon, { ex: 0, w: 2 }));
  };
  A.bg.c4_heart = function () {
    return story('<rect width="390" height="300" fill="' + WALL2 + '"/>' + roots(60) + roots(140) +
      circ(195, 120, 50, P.lime, { ex: 4, tex: 'h', band: [220, 70, 30, 100] }) + circ(195, 120, 24, P.lemon, { ex: 0, w: 2 }) +
      '<rect y="230" width="390" height="70" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6) + K.tube('M0 250 Q100 230 200 256 T400 244', ROOT2, 8));
  };
  A.bg.fightLab = function () {
    var s = '<rect width="390" height="330" fill="' + WALL + '"/>' + K.tube('M0 50 H390', P.stone2, 12) + K.tube('M80 0 V50 M300 0 V50', P.stone2, 8) +
      rect(20, 90, 70, 110, WALL2, { ex: 3 }) + rect(300, 90, 70, 110, WALL2, { ex: 3 }) + roots(120) +
      '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6);
    return K.wrap('0 0 390 330', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  // dungeon tiles for look 'c4lab' (same keys as art/places.js A.tiles)
  A.tileSets = A.tileSets || {};
  A.tileSets.c4lab = { floor: '#e3e6fa', floor2: '#d6daf6', wall: P.peri, wallTop: P.violet, gate: P.orange, crack: P.stone2, exit: P.lime, door: P.lemon };
  // polish 3 route-map ground: salt shore and sand at the bottom, then the lab's cool floors, roots near the top
  A.mapBg = A.mapBg || {};
  A.mapBg.buriedlab = function (W, H, y) {
    var band = A.mapBand || function (W2, y0, y1, a, fill) { return '<rect x="' + -W2 + '" y="' + Math.min(y0, y1) + '" width="' + 3 * W2 + '" height="' + Math.abs(y0 - y1) + '" fill="' + fill + '"/>'; };
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#d6daf6"/>' +
      band(W, H, y(11.6), 14, '#e3e6fa', 1) + band(W, H, y(5.4), 14, '#eef0fc') + band(W, H, y(4.6), 16, '#fbdc9c', 1) + band(W, H, y(0.6), 14, '#dff6ff');
  };
})(typeof window !== 'undefined' ? window : globalThis);
