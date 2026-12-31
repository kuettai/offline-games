// Pip Ember & Ribbon art: chapter 5 people (Bellmarch) and the cheer helper Juno (hero `juno`: portrait, walk views and the
// fight back view, as the four heroes have in art/cast.js + art/heroes.js). npc[id]() = the town sprite (0 0 40 48);
// face[id](pose) = the talk-panel face (0 0 96 120), the kit face in each person's colours, as art/ch1/people.js.
// Fenn's and Ostra's faces are the cast's portraits (art/cast.js); Fenn gets a town sprite here (ch5 shows him).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube, rect = K.rect;
  var A = root.RPGRibbonArt;
  A.walk = A.walk || {}; A.hero = A.hero || {}; A.portrait = A.portrait || {};
  var GOLD = '#f2c14e', JUNO = '#ff9f43';
  function pins(x, y) { return [0, 1, 2].map(function (i) { return sh('M' + (x + i * 10) + ' ' + (y - i * 8) + ' q4 -10 0 -16 q-4 6 0 16z', [P.white, P.lemon, P.pink][i], { ex: 0, w: 1.4 }); }).join(''); }
  // [coat, skin, hair, extra (person coordinates) -> svg]
  var WHO = {
    c5_tessa: [P.pink, P.skin, '#6b3a4a', function () { return line('M70 70 L84 96', 2, P.stone2) + circ(84, 98, 3, P.lemon, { ex: 0, w: 1 }) + rect(30, 76, 30, 6, P.white, { ex: 0, w: 1.4 }); }],
    c5_bandleader: [P.red, P.skin2, '#2b2748', function () { return sh('M28 10 h34 v-14 h-34z', P.red, { ex: 1 }) + sh('M44 -4 q4 -14 10 -16 q-2 10 -6 16z', P.lemon, { ex: 0, w: 1.4 }) + line('M30 60 h30 M30 70 h30', 2.4, GOLD); }],
    c5_patron: [P.violet, P.skin, '#e6e2ee', function () { return sh('M26 8 h38 v-16 h-38z', '#3b3760', { ex: 1 }) + rect(22, 6, 46, 4, '#3b3760', { ex: 0, w: 1.4 }) + circ(45, 66, 4, GOLD, { ex: 0, w: 1.4 }); }],
    c5_doorman: [P.stone2, P.skin2, '#3d2a2a', function () { return sh('M26 14 C30 0 60 0 64 14z', P.red, { ex: 2 }) + line('M32 64 h26', 3, GOLD); }],
    c5_clerk: [P.mint, P.skin, '#3d2a2a', function () { return rect(64, 70, 16, 22, P.white, { ex: 1, w: 1.4 }) + line('M67 76 h10 M67 82 h10', 1.4); }],
    c5_oldsailor: [P.sky, P.skin2, '#e6e2ee', function () { return sh('M28 12 Q45 -2 62 12z', '#3b3760', { ex: 1 }) + sh('M34 40 Q45 64 56 40z', '#e6e2ee', { ex: 0, w: 1.6 }) + line('M30 60 l30 10', 2, P.white); }],
    c5_nell: [P.orange, P.skin, '#a85a3a', function () { return sh('M24 14 Q45 -4 66 14 L62 18 Q45 8 28 18z', P.sand2, { ex: 1 }) + tube('M70 70 L86 100', P.sand2, 3); }],
    c5_marlo: [P.sand2, P.skin2, '#2b2748', function () { return sh('M30 76 h30 v30 h-30z', P.cream, { ex: 0, w: 1.6 }) + circ(45, 70, 3, P.sky, { ex: 0, w: 1 }); }],
    c5_cook: [P.red, P.skin, '#e6e2ee', function () { return sh('M30 76 h30 v30 h-30z', P.white, { ex: 0, w: 1.6 }) + circ(45, 8, 9, '#e6e2ee', { ex: 0 }); }],
    c5_pia: [P.lemon, P.skin, '#c98a4e', function () { return sh('M26 12 Q45 -6 64 12z', P.pink, { ex: 1 }) + rect(28, 80, 34, 8, P.sky, { ex: 0, w: 1.4 }); }],
    c5_juno: [JUNO, P.skin, '#3d2a2a', function () { return sh('M28 10 L36 -6 L45 8 L54 -6 L62 10z', P.pink, { ex: 1 }) + pins(70, 20); }],
    fenn: ['#34c9b4', '#f0c09a', '#2b2748', function () { return sh('M24 12 h42 v-6 h-42z', '#d6336c', { ex: 1 }) + sh('M30 6 h30 v-18 h-30z', '#d6336c', { ex: 1 }) + tube('M82 120 L84 50', '#4a3550', 3); }]
  };
  function person(id) { var w = WHO[id]; return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3](); }
  Object.keys(WHO).forEach(function (id) {
    var w = WHO[id];
    if (id === 'fenn' && A.npc.fenn) return;   // a shared person: an earlier chapter's sprite wins (ch2-3 may draw Fenn)
    A.npc[id] = function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(id) + '</g>'); };
    if (id === 'fenn') return;   // Fenn's talk face is his portrait (art/cast.js)
    A.face[id] = function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  });
  // Juno the cheer helper (hero `juno`): the same face as her town person, kit walk views, and a back view for fights.
  A.portrait.juno = A.face.c5_juno;
  A.walk.juno = function (dir) {
    var vb = '-4 -6 98 130', cap = sh('M28 10 L36 -6 L45 8 L54 -6 L62 10z', P.pink, { ex: 1 });
    if (dir === 'down') return K.wrap(vb, person('c5_juno'));
    if (dir === 'up') return K.wrap(vb, K.backBody(JUNO, P.skin) + K.backHead('#3d2a2a', P.skin) + cap + pins(70, 20));
    var side = K.sideBody(JUNO, P.skin) + K.sideHead('#3d2a2a', P.skin) + cap + pins(66, 30);
    return K.wrap(vb, dir === 'right' ? side : K.faceLeft(side));
  };
  A.hero.juno = function () { return A.walk.juno('up'); };
})(typeof window !== 'undefined' ? window : globalThis);
