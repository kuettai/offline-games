// Pip Ember & Ribbon art: chapter 6 people (General Hask, Quill, Corporal Tull, Ivy, Bess, Ada, Corin).
// npc[id]() = the town sprite (front view, viewBox 0 0 40 48); face[id](pose) = the talk-panel face (0 0 96 120), the kit
// face in each person's colours, as art/ch1/people.js. Pose: flat | smile | sad | open | mad.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, rect = K.rect, line = K.line, tube = K.tube;
  var A = root.RPGRibbonArt;
  var WOOD = '#c98a52', IRON = '#9aa3c7', GREY = '#d6d2cc';
  // [coat, skin, hair, sprite extra (person coords), face extra (face coords) or null]
  var WHO = {
    c6_hask: [IRON, P.skin, GREY, function () {
      return sh('M30 34 Q45 56 60 34 Q60 50 45 54 Q30 50 30 34z', GREY, { ex: 0, w: 1.6 }) + sh('M22 50 h46 v8 h-46z', P.red, { ex: 0, w: 1.6 }) +
        tube('M84 124 L88 -2', WOOD, 4) + sh('M88 4 h18 l-4 8 l4 8 h-18z', P.sky, { ex: 0, w: 1.6 });
    }, function () { return sh('M28 52 Q30 86 48 90 Q66 86 68 52 Q64 64 58 64 Q48 70 38 64 Q32 64 28 52z', GREY, { ex: 0, w: 2 }) + line('M40 30 l4 12', 1.8); }],
    c6_quill: [P.violet, P.skin, '#6b4a3a', function () {
      return sh('M18 66 Q45 58 72 66 L70 116 L20 116z', P.violet, { ex: 0, w: 1.6 }) + circ(38, 30, 4.4, 'none', { ex: 0, w: 1.6 }) + circ(52, 30, 4.4, 'none', { ex: 0, w: 1.6 }) +
        rect(64, 80, 18, 24, P.sand2, { ex: 0, w: 1.6 }) + line('M68 86 h10 M68 92 h10', 1.2);
    }, function () { return circ(44, 46, 6, 'none', { ex: 0, w: 1.8 }) + circ(60, 46, 6, 'none', { ex: 0, w: 1.8 }) + line('M50 46 h4', 1.8); }],
    c6_tull: [P.red, P.skin, null, function () {
      return sh('M22 32 C18 2 32 -4 45 -4 C58 -4 72 2 68 32 L62 32 Q58 24 45 24 Q32 24 28 32z', IRON, { ex: 2 }) + tube('M84 124 L88 -2', WOOD, 4);
    }, function () { return sh('M20 42 C16 6 34 0 48 0 C62 0 80 6 76 42 L70 42 Q64 30 48 30 Q32 30 26 42z', IRON, { ex: 2, w: 2 }); }],
    c6_ivy: [P.lime, P.skin, '#8a5a3a', function () {
      return sh('M24 30 C20 4 34 0 45 0 C56 0 70 4 66 30 L62 22 Q45 12 28 22z', P.mint, { ex: 2 }) + tube('M70 80 L88 70', P.sand2, 4) + circ(89, 69, 3, P.sky, { ex: 0, w: 1.4 });
    }, function () { return sh('M20 60 C14 10 36 4 48 4 C60 4 82 10 76 60 L70 40 Q64 20 48 20 Q32 20 26 40z', P.mint, { ex: 2, w: 2 }); }],
    c6_bess: [P.orange, P.skin2, '#3d2a2a', function () {
      return sh('M30 54 h30 v62 h-30z', '#8a5a3a', { ex: 0, w: 1.6 }) + tube('M78 92 L86 70', WOOD, 4) + rect(80, 62, 14, 9, IRON, { ex: 0, w: 1.6 });
    }, function () { return sh('M30 92 h36 v28 h-36z', '#8a5a3a', { ex: 0, w: 2 }); }],
    c6_ada: [P.pink, P.skin, '#a85a3a', function () {
      return sh('M30 70 h30 v40 h-30z', P.white, { ex: 0, w: 1.6 }) + sh('M2 88 h20 v14 q-10 6 -20 0z', P.stone2, { ex: 0, w: 1.6 }) + line('M78 96 L86 70 a4 4 0 0 1 6 2', 2.4);
    }, function () { return sh('M28 14 Q48 -2 68 14 Q72 22 66 24 H30 Q24 22 28 14z', P.white, { ex: 0, w: 2 }); }],
    c6_corin: [P.sky, P.skin, '#c98a4e', function () {
      return sh('M30 80 h30 v16 h-30z', P.red, { ex: 0, w: 1.6 }) + '<ellipse cx="45" cy="80" rx="15" ry="4" fill="' + P.white + '" stroke="' + K.N + '" stroke-width="1.6"/>' +
        line('M20 70 L38 78 M70 70 L52 78', 2) + line('M30 84 l6 10 M42 84 l-6 10 M48 84 l6 10 M60 84 l-6 10', 1.2);
    }, null]
  };
  function person(id) {
    var w = WHO[id];
    return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3]();
  }
  Object.keys(WHO).forEach(function (id) {
    var w = WHO[id];
    A.npc[id] = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(id) + '</g>'); };
    A.face[id] = function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) +
        (w[2] ? sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) : '') +
        (w[4] ? w[4]() : '') + (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
