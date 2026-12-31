// Pip Ember & Ribbon art: chapter 4 cut-scene art (cuts/ch4.js). A.ink.* = ink-wash figures for c4Lullaby (wet plum-brown
// brush shapes, no kit outline, as art/cuts.js); A.cut.* = backdrops and overlays for the two boss reveals (c4Stag, c4Shade).
// The ink and sparks fx and cut.inkPaper come from art/cuts.js (it loads first).
// Palettes (closed): c4Lullaby = parchment #f6e6cf, plum-brown ink, ONE colour: ember #ff7a3c.
//                    c4Stag = gloom violets (#5e4f88 #7d6aa8 #b9a6d6), pine #3e5a3e, bone, ONE accent: blue fire (kit sky).
//                    c4Shade = shrine dark #2a2560, violet #4b3f8f, stone, ONE accent: ember #ff7a3c.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var N = root.RPGCutInk || '#3d2233';
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {}; A.ink = A.ink || {};
  var C = A.cut, EMB = '#ff7a3c';
  var GLOOM = ['#b9a6d6', '#9a86c2', '#7d6aa8', '#5e4f88'], PINE2 = '#3e5a3e', DARK = '#2a2560', SHV = '#4b3f8f';
  function inkWrap(vb, s) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" aria-hidden="true">' + s + '</svg>'; }
  function brush(d, a) { return '<path d="' + d + '" fill="' + N + '" opacity="' + (a || 0.92) + '"/>'; }
  function dry(d, w, a) { return '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" opacity="' + (a || 0.85) + '"/>'; }
  var HEAD = 'c12 0 17 10 15 22 c-2 10 -8 15 -15 15 c-8 0 -14 -6 -15 -15 c-1 -12 4 -22 15 -22z';

  // ---- c4Lullaby ink figures ----
  // Soren now, sitting by the fire, knees up, head low: 160 x 160
  A.ink.c4sorenSit = function () {
    return inkWrap('0 0 160 160', brush('M70 20 ' + HEAD) + brush('M56 30 q6 -14 26 -12 q10 4 12 16 q-14 -6 -38 -4z', 0.95) +
      brush('M58 64 q20 -8 36 2 l10 52 h-52z') + brush('M60 66 q-36 20 -40 74 q24 -6 40 -30z', 0.45) +
      dry('M64 118 L96 98 L118 140 M84 118 L110 112 L130 150', 9, 0.95) + dry('M94 74 L112 100', 7, 0.95));
  };
  // The Queen long ago, sitting, the small boy asleep on her lap; her mouth open in song: 240 x 220
  A.ink.c4queenSing = function () {
    return inkWrap('0 0 240 220', brush('M100 30 ' + HEAD) + brush('M84 44 q16 -30 34 -10 q4 30 -8 54 q-30 -8 -26 -44z', 0.55) +
      dry('M96 40 l3 -7 l4 5 l4 -7 l4 5 l3 -6', 2.2, 1) +
      brush('M80 74 q26 -10 44 2 q18 50 40 120 h-128 q14 -70 44 -122z', 0.8) +
      brush('M128 120 ' + 'c10 0 14 8 12 18 c-2 8 -6 12 -12 12 c-7 0 -12 -5 -12 -12 c-1 -10 3 -18 12 -18z') + brush('M138 136 q34 0 60 16 q-10 16 -60 10z', 0.85) +
      dry('M104 88 q30 30 60 48', 6, 0.9) + dry('M108 50 q4 3 8 0', 2, 1));
  };
  // Music marks rising from her song: 120 x 120 (three small notes)
  A.ink.c4notes = function () {
    return inkWrap('0 0 120 120', brush('M20 90 c6 -4 12 0 10 6 c-2 6 -12 6 -12 0z') + dry('M30 94 V60 q10 4 14 12', 2.6, 0.9) +
      brush('M64 60 c6 -4 12 0 10 6 c-2 6 -12 6 -12 0z') + dry('M74 64 V30 q10 4 14 12', 2.6, 0.9) +
      brush('M96 100 c5 -3 10 0 8 5 c-2 5 -10 5 -10 0z') + dry('M104 104 V78', 2.4, 0.9));
  };

  // ---- c4Stag ----
  C.c4nightWood = function () {   // world 390 x 1100: gloom bands, three rows of pines, a moon, mist low
    var s = '<rect width="390" height="1100" fill="' + GLOOM[3] + '"/>';
    [[GLOOM[2], 520], [GLOOM[1], 360], [GLOOM[0], 220]].forEach(function (b) { s += '<path d="M-10 ' + b[1] + ' Q100 ' + (b[1] - 10) + ' 195 ' + b[1] + ' T400 ' + b[1] + ' V0 H-10z" fill="' + b[0] + '"/>'; });
    s += circ(300, 160, 26, '#f6ecd8', { ex: 0, w: 1.4 });
    [[620, 120, PINE2], [760, 160, '#4f6b4a'], [940, 200, PINE2]].forEach(function (r, j) {
      for (var i = 0; i < 7; i++) { var x = -20 + i * 70 + (j % 2) * 35, h = r[1] * (0.8 + ((i * 3 + j) % 4) / 10); s += sh('M' + (x - h * 0.35) + ' ' + r[0] + ' L' + x + ' ' + (r[0] - h) + ' L' + (x + h * 0.35) + ' ' + r[0] + 'z', r[2], { ex: 0, w: 1.6 }); }
    });
    s += rect(-10, 940, 410, 170, PINE2, { ex: 0, w: 0 });
    return K.wrap('0 0 390 1100', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c4stagEyes = function (v) {   // over foe.c4_stag (viewBox 0 0 220 200): the blue fire in the eye holes and the chest
    var r = v === 'flash' ? 8 : 4;
    return K.wrap('0 0 220 200', '<circle cx="100" cy="48" r="' + r * 2.6 + '" fill="' + P.sky + '" opacity=".45"/><circle cx="120" cy="48" r="' + r * 2.6 + '" fill="' + P.sky + '" opacity=".45"/>' +
      circ(100, 48, r, P.sky, { ex: 0, w: 1.4 }) + circ(120, 48, r, P.sky, { ex: 0, w: 1.4 }) + circ(110, 122, r * 2, P.sky, { ex: 0, w: 1.6 }));
  };
  // ---- c4Shade ----
  C.c4shrineHall = function () {   // world 390 x 1000: the inner shrine, pillars, the altar and the dark mirror frame
    var s = '<rect width="390" height="1000" fill="' + DARK + '"/>';
    for (var x = 20; x < 390; x += 120) s += rect(x, 120, 40, 700, SHV, { ex: 0, w: 2 });
    s += '<path d="M195 0 L60 820 H330z" fill="' + P.stone + '" opacity=".1"/>' + rect(110, 380, 170, 280, N, { ex: 0, w: 0 }) +
      sh('M100 370 h190 v300 h-190z M118 388 v264 h154 v-264z', P.stone2, { ex: 3 }) + rect(80, 680, 230, 40, P.stone2, { ex: 3 }) + rect(-10, 720, 410, 290, '#3b3358', { ex: 0, w: 0 });
    return K.wrap('0 0 390 1000', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c4shadeEyes = function (v) {   // over foe.c4_shadebody (viewBox 0 0 220 200): the ember eyes and hand cracks lit
    var big = v === 'flash';
    return K.wrap('0 0 220 200', '<circle cx="94" cy="55" r="' + (big ? 18 : 9) + '" fill="' + EMB + '" opacity=".35"/><circle cx="118" cy="55" r="' + (big ? 18 : 9) + '" fill="' + EMB + '" opacity=".35"/>' +
      sh('M88 52 l12 2 l-12 5z', EMB, { ex: 0, w: 1.4 }) + sh('M124 52 l-12 2 l12 5z', EMB, { ex: 0, w: 1.4 }) + line('M50 136 l6 6 l-2 6 l6 4', big ? 4 : 2.4, EMB));
  };
  C.c4bar = function () { return K.wrap('0 0 390 140', '<rect width="390" height="140" fill="' + N + '"/>' + line('M0 2 H390', 3, EMB), 'aria-hidden="true" preserveAspectRatio="none"'); };
})(typeof window !== 'undefined' ? window : globalThis);
