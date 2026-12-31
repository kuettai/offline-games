// Pip Ember & Ribbon art: chapter 4 people (the exile camp, the Shade Wood, the shrine yard). npc[id]() = the town sprite
// (front view, viewBox 0 0 40 48); face[id](pose) = the talk-panel face (0 0 96 120), the kit face in each person's
// colours, as art/ch1/people.js. c4_shadow (The Shade as a story actor) reuses the cast's Shade portrait (art/cast.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube, rect = K.rect;
  var A = root.RPGRibbonArt;
  var IRON = '#9aa3c7', ROBE = '#7d6b9e', MOSS = '#7fae5a';
  // [coat, skin, hair, extra (person coordinates) -> svg]
  var WHO = {
    c4_orla: [P.sky, P.skin, '#5a3a2a', function () { return sh('M26 30 C24 10 34 4 45 4 C56 4 66 10 64 30 L58 30 L58 22 H32 V30z', IRON, { ex: 2 }) + tube('M80 120 L86 30', P.stone2, 4); }],
    c4_odo: [P.sand2, P.skin2, '#e6e2ee', function () { return sh('M34 40 Q45 70 56 40z', '#e6e2ee', { ex: 0, w: 1.6 }) + rect(28, 78, 34, 8, P.red, { ex: 0, w: 1.6 }); }],
    c4_tamm: [P.orange, P.skin, '#7a4a2a', function () { return sh('M30 76 h30 v30 h-30z', P.white, { ex: 0, w: 1.6 }) + sh('M30 4 Q45 -8 60 4 L58 14 H32z', P.white, { ex: 1 }); }],
    c4_wren: [P.lime, P.skin, '#c98a4e', function () { return circ(30, 14, 6, '#c98a4e', { ex: 0 }) + circ(60, 14, 6, '#c98a4e', { ex: 0 }) + sh('M36 82 h18 v16 h-18z', MOSS, { ex: 0, w: 1.6 }); }],
    c4_corin: [P.peri, P.skin, '#3d2a2a', function () { return sh('M26 14 C30 0 60 0 64 14z', IRON, { ex: 2 }); }],
    c4_lark: [MOSS, P.skin, '#3d2a2a', function () { return sh('M24 16 Q45 -8 66 16 L60 22 Q45 12 30 22z', '#5f7a43', { ex: 1 }) + tube('M8 120 L18 40', P.sand2, 3); }],
    c4_keeper: [ROBE, P.skin2, '#e6e2ee', function () { return sh('M22 30 Q45 -10 68 30 L64 50 Q45 40 26 50z', '#9c8fb5', { ex: 1 }); }],
    c4_tilly: [P.lemon, P.skin, '#a85a3a', function () { return circ(72, 96, 7, '#e3a93f', { ex: 1 }) + line('M72 89 v-6', 2); }],
    c4_ansel: [ROBE, P.skin, '#2a2440', function () { return sh('M30 40 Q45 58 60 40', '#5a4f7a', { ex: 0, w: 1.6 }) + circ(45, 70, 4, P.lemon, { ex: 0, w: 1.4 }); }],
    c4_shrinemaid: [P.white, P.skin, '#2a2440', function () { return rect(22, 84, 46, 10, P.red, { ex: 0, w: 1.6 }) + sh('M28 6 h34 v6 h-34z', P.red, { ex: 0, w: 1.4 }); }]
  };
  function person(id) { var w = WHO[id]; return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3](); }
  Object.keys(WHO).forEach(function (id) {
    var w = WHO[id];
    A.npc[id] = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(id) + '</g>'); };
    A.face[id] = function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  });
  // The Shade as a story actor: the cast's Shade portrait. It has no town sprite.
  A.face.c4_shadow = function (pose) { return A.face.shade(pose); };
})(typeof window !== 'undefined' ? window : globalThis);
