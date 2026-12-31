// Pip Ember & Ribbon art: chapter 1 people (Nessa, Old Tobb, Sella, Marta, Wick, Brin) and the town view of Old Hale.
// npc[id]() = the town sprite (front view, viewBox 0 0 40 48); face[id](pose) = the talk-panel face (0 0 96 120), the kit
// face in each person's colours. Shared people's faces are portraits (art/cast.js); they get an npc here when ch1 shows them.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube;
  var A = root.RPGRibbonArt;
  // [coat, skin, hair, extra(front, x0) -> svg]
  var WHO = {
    c1_nessa: [P.peri, P.skin, '#6b4a3a', function () { return sh('M28 2 h34 v8 h-34z', P.white, { ex: 0, w: 1.6 }); }],
    c1_tobb: [P.stone2, P.skin2, '#d9d4cc', function () { return sh('M28 8 C30 -4 60 -4 62 8z', P.lemon, { ex: 1 }) + circ(45, 0, 4, '#ffd08a', { ex: 0, w: 1 }); }],
    c1_sella: [P.red, P.skin, '#3d2a2a', function () { return sh('M34 70 h22 v44 h-22z', P.sand2, { ex: 0, w: 1.6 }); }],
    c1_marta: [P.orange, P.skin, '#a85a3a', function () { return sh('M30 76 h30 v30 h-30z', P.white, { ex: 0, w: 1.6 }); }],
    c1_wick: [P.lime, P.skin, '#c98a4e', function () { return sh('M26 12 Q45 -6 64 12z', P.sand, { ex: 1 }); }],
    c1_brin: [P.sky, P.skin, P.skin2, function () { return sh('M26 14 C30 0 60 0 64 14z', P.stone2, { ex: 2 }) + tube('M84 124 L88 -2', P.stone2, 4); }],
    hale: ['#5d6fa3', '#d9a27f', '#f1eef7', function () { return sh('M10 18 L45 -8 L80 18z', '#e8b96a', { ex: 2 }) + sh('M34 40 Q45 80 56 40z', '#f1eef7', { ex: 0, w: 1.6 }); }]
  };
  function person(id) {
    var w = WHO[id];
    return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3]();
  }
  Object.keys(WHO).forEach(function (id) {
    A.npc[id] = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(id) + '</g>'); };
    if (id === 'hale') return;   // Old Hale's talk face is his portrait (art/cast.js)
    var w = WHO[id];
    A.face[id] = function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
