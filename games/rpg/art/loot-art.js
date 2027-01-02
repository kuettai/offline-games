// RPG art: the loot screen's chests (one per fight kind), the leftover bits on the ground and the boss banner crown.
// Drawn with the shared kit (art/kit.js), so a scenario theme (ink, line, extrusion) applies as everywhere else.
// RPGLootArt.chest[kind](open) -> SVG (viewBox 0 0 100 80, ground line y 74); RPGLootArt.bit[kind]() -> SVG (0 0 20 20).
// A scenario may swap any drawing: RPGLootArt.chest.crate = function () { ... }. Names no scenario.
(function (root) {
  'use strict';
  var K = root.RPGArt;
  function ink() { return K.N; }
  function foot(cx, rx) { return '<ellipse cx="' + cx + '" cy="75" rx="' + rx + '" ry="' + (rx * 0.2) + '" fill="' + ink() + '" opacity=".2"/>'; }
  function box(body, vb, cls) { return K.wrap(vb || '0 0 100 80', body, 'aria-hidden="true" class="' + (cls || 'lt-chest') + '" focusable="false"'); }
  function starPath(x, y, r) { var s = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; s += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return s + 'z'; }
  var A = root.RPGLootArt = { chest: {}, bit: {} };
  A.chest.pouch = function () {
    var P = K.P;
    return box(foot(50, 22) + K.sh('M30 72 Q22 52 36 40 L42 34 Q50 30 58 34 L64 40 Q78 52 70 72 Z', P.sand, { ex: 2 }) +
      K.sh('M38 34 Q50 24 62 34 Q56 38 50 36 Q44 38 38 34Z', P.sand2, { ex: 0 }) + K.tube('M40 38 Q50 42 60 38', P.pink, 3) +
      K.line('M38 57 Q50 61 62 57', 1.6, P.sand2) + K.circ(50, 52, 4, P.lemon, { ex: 0, w: 1.6 }));
  };
  A.chest.crate = function () {
    var P = K.P;
    return box(foot(50, 33) + K.rect(18, 30, 64, 42, P.orange, { ex: 3 }) + K.line('M18 44 H82 M18 58 H82', 1.6) +
      K.tube('M23 35 L77 67 M77 35 L23 67', P.sand, 3) + K.rect(14, 26, 72, 7, P.sand2, { ex: 0 }));
  };
  A.chest.chest = function () {
    var P = K.P;
    return box(foot(50, 33) + K.rect(20, 42, 60, 30, P.orange, { ex: 3 }) + K.sh('M20 42 Q50 14 80 42 Z', P.orange, { ex: 0 }) +
      K.line('M20 42 H80', 2.2) + K.line('M27 48 V67 M73 48 V67', 1.6, P.sand2) + K.rect(44, 38, 12, 14, P.lemon, { ex: 0, w: 2 }) +
      '<circle cx="50" cy="45" r="2" fill="' + ink() + '"/>');
  };
  // The boss chest: bigger, violet with gold bands and a star crest. open: the lid tipped back, gold inside.
  A.chest.boss = function (open) {
    var P = K.P, s = foot(50, 42) + K.rect(8, 42, 84, 32, P.violet, { ex: 3 }) + K.rect(8, 53, 84, 6, P.lemon, { ex: 0, w: 1.6 }) +
      K.line('M16 44 V72 M84 44 V72', 3, P.lemon);
    if (open) s += K.sh('M12 42 Q50 50 88 42 L86 48 Q50 56 14 48 Z', P.lemon, { ex: 0, w: 1.6 }) +
      K.sh('M11 42 L6 22 Q50 8 94 22 L89 42 Q50 34 11 42 Z', P.violet, { ex: 0 }) + K.line('M9 30 Q50 18 91 30', 3, P.lemon) +
      K.sh(starPath(50, 20, 8), P.lemon, { ex: 0, w: 1.6 });
    else s += K.sh('M8 42 Q50 8 92 42 Z', P.violet, { ex: 0 }) + K.line('M13 36 Q50 8 87 36', 3, P.lemon) + K.sh(starPath(50, 24, 8), P.lemon, { ex: 0, w: 1.6 });
    return box(s + K.rect(42, 47, 16, 18, P.lemon, { ex: 0, w: 2 }) + '<circle cx="50" cy="53" r="2.4" fill="' + ink() + '"/>' + K.line('M50 55 V60', 2));
  };
  A.chest.parcel = function () {
    var P = K.P;
    return box(foot(50, 29) + K.rect(22, 38, 56, 34, P.cream, { ex: 3 }) + K.rect(18, 30, 64, 10, P.sand, { ex: 0 }) +
      K.tube('M50 30 V72', P.pink, 4) + K.sh('M50 30 Q38 16 34 26 Q40 32 50 30 Q60 32 66 26 Q62 16 50 30Z', P.pink, { ex: 0, w: 1.8 }) +
      K.sh('M70 46 l12 -4 v14 l-12 4z', P.white, { ex: 0, w: 1.6 }) + '<circle cx="73" cy="50" r="1.4" fill="' + ink() + '"/>');
  };
  function bit(body) { return box(body, '0 0 20 20', 'lt-bitart'); }
  A.bit.pebble = function () { var P = K.P; return bit(K.sh('M3 15 Q3 9 9 9 Q15 9 16 15 Z', P.stone, { ex: 0, w: 1.5 }) + K.sh('M12 16 Q12 12 15 12 Q18 12 18 16Z', P.stone2, { ex: 0, w: 1.3 })); };
  A.bit.glass = function () { var P = K.P; return bit(K.sh('M4 16 L9 4 L13 16 Z', P.aqua, { ex: 0, w: 1.5 }) + K.sh('M12 16 L16 9 L18 16 Z', P.white, { ex: 0, w: 1.3 })); };
  A.bit.puff = function () { var P = K.P; return bit(K.sh('M3 15 a4 4 0 0 1 6 -4 a4 4 0 0 1 8 2 a3 3 0 0 1 0 2 Z', P.peri, { ex: 0, w: 1.4 })); };
  A.bit.bolt = function () { var P = K.P; return bit(K.sh('M6 8 L12 8 L15 12 L12 16 L6 16 L3 12 Z', P.stone, { ex: 0, w: 1.5 }) + '<circle cx="9" cy="12" r="1.8" fill="' + ink() + '"/>'); };
  A.bit.petal = function () { var P = K.P; return bit(K.sh('M4 14 Q6 6 12 8 Q10 14 4 14Z', P.pink, { ex: 0, w: 1.3 }) + K.sh('M11 16 Q14 10 18 13 Q15 17 11 16Z', P.lemon, { ex: 0, w: 1.2 })); };
  A.bit.flame = function () { var P = K.P; return bit(K.sh('M10 17 Q4 14 7 8 Q8 11 10 10 Q9 6 12 3 Q17 10 14 15 Q12 17 10 17Z', P.orange, { ex: 0, w: 1.4 })); };
  A.bit.feather = function () { var P = K.P; return bit(K.sh('M3 16 Q8 4 17 3 Q14 12 3 16Z', P.white, { ex: 0, w: 1.4 }) + K.line('M4 15 L14 6', 1.1)); };
  A.bit.icebit = function () { var P = K.P; return bit(K.line('M10 3 V17 M4 6.5 L16 13.5 M16 6.5 L4 13.5', 3.4) + K.line('M10 3 V17 M4 6.5 L16 13.5 M16 6.5 L4 13.5', 1.6, P.aqua)); };
  // A town's stage for its job rewards (RPG-RULES 3): a row of houses, a tree, crates and its lane, in the town's own
  // tile colours (T = a scenario tileSets entry: floor, wall, house, roof, tree, trunk, crate, well). Same box as a
  // fight stage: viewBox 0 0 390 330, ground line at y 230.
  A.town = function (T) {
    var P = K.P; T = T || {};
    var sky = T.well || P.sky, floor = T.floor || P.cream, house = T.house || P.white, roof = T.roof || P.pink, tree = T.tree || P.lime;
    var s = '<rect width="390" height="330" fill="' + sky + '" opacity=".55"/><rect width="390" height="330" fill="' + P.white + '" opacity=".35"/>';
    [[14, 162, 92], [122, 150, 96], [244, 168, 66], [318, 154, 90]].forEach(function (h, i) {
      var x = h[0], w = h[2], top = h[1];
      s += K.rect(x, top, w, 230 - top, house, { ex: 0 }) + K.sh('M' + (x - 8) + ' ' + top + ' L' + (x + w / 2) + ' ' + (top - 26) + ' L' + (x + w + 8) + ' ' + top + 'z', roof, { ex: 0 }) +
        K.rect(x + w / 2 - 10, 202, 20, 28, T.wall || P.stone2, { ex: 0, w: 2 }) + (i % 2 ? K.rect(x + 12, top + 10, 16, 14, sky, { ex: 0, w: 2 }) : '');
    });
    s += K.rect(226, 186, 8, 44, T.trunk || P.stone2, { ex: 0, w: 2 }) + K.circ(230, 170, 20, tree, { ex: 0 });
    s += '<rect y="230" width="390" height="100" fill="' + floor + '"/>' + K.line('M0 230 H390', 2.6) +
      K.rect(70, 238, 26, 20, T.crate || P.orange, { ex: 0, w: 2 }) + K.rect(300, 240, 22, 18, T.crate || P.orange, { ex: 0, w: 2 });
    return K.wrap('0 0 390 330', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  A.crown = function () { return K.wrap('0 0 20 16', '<path d="M2 14 L3 4 L7 8 L10 2 L13 8 L17 4 L18 14Z" fill="' + K.P.lemon + '" stroke="' + ink() + '" stroke-width="1.6" stroke-linejoin="round"/>', 'aria-hidden="true" class="lt-crown"'); };
})(typeof window !== 'undefined' ? window : globalThis);
