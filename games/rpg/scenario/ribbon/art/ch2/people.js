// Pip Ember & Ribbon art: chapter 2 people (Gorm, Tam, Mother Reed, Old Wen, Ivy, Old Sal), Dob before he joins
// (c2_dob: his own portrait and walk view), Nana Pim's town sprite, and the cheer helper Tam as a hero (portrait,
// walk, back view: a cheer is a guest hero, CONTRACT.md 6). npc[id]() = town sprite (viewBox 0 0 40 48); face[id](pose)
// = talk face (0 0 96 120), the kit face in each person's colours. Palette: kit names (graded by art/theme.js) + LOOK.X.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube, rect = K.rect;
  var A = root.RPGRibbonArt, X = A.X;
  // [coat, skin, hair, extra(front, x0) -> svg]
  var WHO = {
    c2_gorm: [X.sea, P.skin2, '#d9d4cc', function () { return sh('M26 14 C30 -2 60 -2 64 14z', P.lemon, { ex: 1 }) + sh('M34 40 Q45 62 56 40z', '#d9d4cc', { ex: 0, w: 1.6 }); }],
    c2_tam: [P.mint, P.skin, '#6b4a3a', function () { return sh('M28 12 Q45 0 62 12 L66 16 H24z', P.orange, { ex: 1 }) + circ(78, 96, 7, P.white, { ex: 1, w: 1.6 }); }],
    c2_reed: [X.gold, P.skin, '#8a5a3a', function () { return sh('M30 76 h30 v34 h-30z', P.cream, { ex: 0, w: 1.6 }) + sh('M28 10 Q45 -2 62 10 Q56 4 45 4 Q34 4 28 10z', P.aqua, { ex: 0, w: 1.6 }); }],
    c2_wen: [X.dusk4, '#e8b48f', '#f1eef7', function () { return tube('M82 120 L84 30', P.stone2, 4) + sh('M76 18 h16 v14 h-16z', P.lemon, { ex: 1, w: 1.6 }) + sh('M34 40 Q45 70 56 40z', '#f1eef7', { ex: 0, w: 1.6 }); }],
    c2_ivy: [P.pink, P.skin, '#a85a3a', function () { return sh('M30 76 h30 v30 h-30z', P.white, { ex: 0, w: 1.6 }) + circ(60, 10, 6, P.lemon, { ex: 0, w: 1.4 }); }],
    c2_sal: [P.aqua, P.skin2, '#cfd6e0', function () { return sh('M26 22 Q45 12 64 22 L64 30 Q45 22 26 30z', '#cfd6e0', { ex: 0, w: 1.6 }) + circ(45, 24, 10, P.sky, { ex: 1, w: 1.8 }); }],
    pim: ['#e8a0a0', '#e0a47c', '#e6e2ee', function () { return circ(45, 4, 9, '#e6e2ee', { ex: 1 }) + line('M36 0 l18 10 M54 0 l-18 10', 1.8, P.sand2) + sh('M18 52 Q45 70 72 52 L70 64 Q45 80 20 64z', '#ff9a8a', { ex: 0, w: 1.6 }); }]
  };
  function person(id) { var w = WHO[id]; return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3](); }
  function talkFace(w) {
    return function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  }
  Object.keys(WHO).forEach(function (id) {
    A.npc[id] = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(id) + '</g>'); };
    if (id !== 'pim') A.face[id] = talkFace(WHO[id]);   // Nana Pim's talk face is her portrait (art/cast.js)
  });
  // Dob in Pell is a person until ch3: his hero art, by id (art/heroes.js, art/cast.js).
  A.npc.c2_dob = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 -1) scale(.37)">' + A.walk.dob('down').replace(/<\/?svg[^>]*>/g, '') + '</g>'); };
  A.face.c2_dob = function (pose) { return A.portrait.dob(pose); };
  // Tam, the cheer helper: a kid with a cap and a bag of shells. Walk views from the kit bodies.
  var T = WHO.c2_tam, TAM = { coat: T[0], skin: T[1], hair: T[2] };
  function cap(x) { return sh('M' + (x - 17) + ' 14 Q' + x + ' 2 ' + (x + 17) + ' 14 L' + (x + 21) + ' 18 H' + (x - 21) + 'z', P.orange, { ex: 1 }); }
  A.walk.tam = function (dir) {
    var vb = '-4 -6 98 130';
    if (dir === 'up') return K.wrap(vb, K.backBody(TAM.coat, TAM.skin) + circ(66, 80, 10, P.sand2, { ex: 1 }) + K.backHead(TAM.hair, TAM.skin) + cap(45));
    var side = K.sideBody(TAM.coat, TAM.skin) + K.sideHead(TAM.hair, TAM.skin) + cap(47) + circ(30, 80, 9, P.sand2, { ex: 1 });
    if (dir === 'right') return K.wrap(vb, side);
    if (dir === 'left') return K.wrap(vb, K.faceLeft(side));
    return K.wrap(vb, K.frontBody(TAM.coat, TAM.skin) + K.frontHead(TAM.hair, TAM.skin, 'smile') + cap(45) + circ(78, 96, 7, P.white, { ex: 1, w: 1.6 }));
  };
  A.hero.tam = function () { return A.walk.tam('up'); };
  A.portrait.tam = talkFace(T);
  void rect;
})(typeof window !== 'undefined' ? window : globalThis);
