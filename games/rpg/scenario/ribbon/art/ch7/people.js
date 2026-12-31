// Pip Ember & Ribbon art: chapter 7 people of Cinder Vale (Old Garrick, Hettie, Rowan, Bettany, Jory, Maud), same shape
// as art/ch1/people.js. npc[id]() = the town sprite (front view, viewBox 0 0 40 48); face[id](pose) = the talk-panel
// face (0 0 96 120), the kit face in each person's colours, with one prop each. Palette: kit names + LOOK.X.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X, IRON = '#9aa3c7';
  // [coat, skin, hair, extra in body coords (front, viewBox -4 -6 98 130), face extra (0 0 96 120)]
  var WHO = {
    c7_garrick: ['#5d6fa3', P.skin, '#f4efe6', function () {
      return tube('M84 124 L88 -2', P.sand2, 4) + sh('M88 -2 l10 6 l-2 12 l-8 -4z', IRON, { ex: 1, w: 1.8 }) +
        sh('M24 22 C26 2 64 2 66 22 L66 26 L24 26z', IRON, { ex: 2 }) + sh('M36 38 Q45 33 54 38 Q58 44 52 42 Q45 39 38 42 Q32 44 36 38z', '#f4efe6', { ex: 0, w: 1.6 });
    }, function () { return sh('M40 57 Q51 50 62 57 Q66 63 58 60 Q51 57 44 60 Q36 63 40 57z', '#f4efe6', { ex: 0, w: 1.6 }) + sh('M24 32 C24 6 72 6 72 32 L72 36 L24 36z', IRON, { ex: 2 }); }],
    c7_tilly: [P.pink, P.skin, '#c98a4e', function () {
      return sh('M66 96 h24 l-4 16 h-16z', P.sand2, { ex: 1, w: 1.8 }) + line('M68 96 Q78 82 88 96', 2) + circ(72, 94, 3.4, P.lemon, { ex: 0, w: 1.2 }) +
        circ(80, 92, 3.4, P.red, { ex: 0, w: 1.2 }) + circ(86, 95, 3, P.white, { ex: 0, w: 1.2 }) + circ(34, 12, 4, P.lemon, { ex: 0, w: 1.2 });
    }, function () { return circ(30, 22, 6, P.lemon, { ex: 0, w: 1.4 }) + circ(30, 22, 2, P.orange, { ex: 0, w: 1 }); }],
    c7_rowan: [P.stone2, P.skin2, '#3d2a2a', function () {
      return sh('M30 60 h30 v56 h-30z', '#7a5a48', { ex: 0, w: 1.6 }) + line('M36 30 l4 2 M54 34 l-3 -1', 2, '#6b5a6a') +
        tube('M78 110 L84 82', P.sand2, 4) + rect(76, 74, 16, 9, IRON, { ex: 1, w: 1.8 });
    }, function () { return line('M34 54 l5 2 M64 54 l-4 -1 M54 68 l3 0', 2.4, '#6b5a6a'); }],
    c7_bettany: [X.velvet, P.skin, '#a85a3a', function () {
      return sh('M30 74 h30 v34 h-30z', P.white, { ex: 0, w: 1.6 }) + circ(64, 86, 5, P.lemon, { ex: 0, w: 1.6 }) + line('M64 90 v8 M64 96 h3 M64 93 h3', 1.6) +
        sh('M30 8 Q45 -6 60 8 Q45 2 30 8z', P.white, { ex: 0, w: 1.4 });
    }, function () { return sh('M30 14 Q48 2 66 14 Q48 8 30 14z', P.white, { ex: 0, w: 1.4 }); }],
    c7_jory: [P.lime, P.skin, '#6b4a3a', function () {
      return line('M80 -4 Q84 40 78 96', 3, P.sand2) + circ(78, 100, 4, X.velvet, { ex: 0, w: 1.4 }) + sh('M26 12 Q45 -6 64 12z', P.sky, { ex: 1 });
    }, function () { return sh('M22 22 Q48 -2 74 22z', P.sky, { ex: 1 }); }],
    c7_maud: [P.violet, P.skin, '#d9d4cc', function () {
      return sh('M22 56 Q45 72 68 56 L66 70 Q45 82 24 70z', P.peri, { ex: 0, w: 1.6 }) + rect(34, 86, 22, 16, X.velvet2, { ex: 1, w: 1.8 }) + line('M45 86 v16', 1.4, P.white) +
        circ(45, 0, 6, '#d9d4cc', { ex: 0, w: 1.4 }) + circ(38, 30, 4, 'none', { ex: 0, w: 1.4 }) + circ(52, 30, 4, 'none', { ex: 0, w: 1.4 });
    }, function () { return circ(44, 46, 5.4, 'none', { ex: 0, w: 1.6 }) + circ(60, 46, 5.4, 'none', { ex: 0, w: 1.6 }) + line('M49.4 46 h5.2', 1.6) + circ(48, 6, 8, '#d9d4cc', { ex: 0, w: 1.6 }); }]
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
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        w[4]() + (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
