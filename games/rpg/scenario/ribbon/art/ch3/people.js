// Pip Ember & Ribbon art: chapter 3 people (Ada, Otto, Kell, Wes, Rollo, Petra, Lark), the town sprites of the shared
// Fenn and Madame Ostra (their talk faces are portraits, art/cast.js), and the cheer helper Wes as a hero (portrait,
// walk, back view). npc[id]() = town sprite (viewBox 0 0 40 48); face[id](pose) = talk face (0 0 96 120).
// Fenn's and Ostra's sprites are set only when no other chapter's art set them first (ch5 shows them too).
// Palette: kit names (graded by art/theme.js) + LOOK.X.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube;
  var A = root.RPGRibbonArt, X = A.X;
  // [coat, skin, hair, extra(front, x0) -> svg]
  var WHO = {
    c3_ada: ['#c98a4e', P.skin, '#6b4a3a', function () { return sh('M24 16 Q45 2 66 16 L70 20 H20z', P.sand2, { ex: 1 }) + line('M30 70 l30 40', 3, P.sand2); }],
    c3_otto: [P.red, P.skin2, '#3d2a2a', function () { return sh('M32 64 h26 v50 h-26z', P.stone2, { ex: 0, w: 1.6 }) + sh('M34 40 Q45 56 56 40z', '#3d2a2a', { ex: 0, w: 1.6 }); }],
    c3_kell: [P.peri, P.skin, '#2b2748', function () { return line('M10 10 l6 -14 M45 -10 v-8 M80 10 l-6 -14', 3, P.stone) + circ(16, -6, 3, P.lemon, { ex: 0, w: 1.2 }) + circ(74, -6, 3, P.pink, { ex: 0, w: 1.2 }); }],
    c3_wes: [P.lemon, P.skin, '#a85a3a', function () { return tube('M80 120 L82 40', P.stone2, 3) + sh('M74 26 h16 v14 h-16z', X.glow, { ex: 1, w: 1.6 }); }],
    c3_rollo: [P.mint, P.skin2, '#2b2748', function () { return sh('M22 14 Q45 -4 68 14 L72 18 H18z', P.violet, { ex: 1 }) + sh('M60 70 q16 -6 20 8 q-8 12 -20 4z', P.sand2, { ex: 1, w: 1.6 }); }],
    c3_mira: [P.pink, P.skin, '#8a3a3a', function () { return sh('M30 76 h30 v30 h-30z', P.white, { ex: 0, w: 1.6 }); }],
    c3_lark: [P.sky, P.skin, '#c98a4e', function () { return sh('M28 12 Q45 0 62 12 L64 16 H26z', P.stone2, { ex: 1 }) + line('M16 80 l-6 30', 3, P.sand2); }]
  };
  var SHARED = {   // shared people seen in town: sprite only
    fenn: ['#2f9e9a', '#f0c09a', '#2b2748', function () { return sh('M24 10 L30 -10 H60 L66 10z', '#d6336c', { ex: 1 }) + line('M60 -8 q10 -10 16 -2', 2.4, P.lemon) + tube('M80 120 L84 60', '#4a3550', 3); }],
    ostra: ['#8f5cff', '#f7d6c4', '#a8325e', function () { return sh('M30 20 Q30 -18 45 -20 Q60 -18 60 20z', '#a8325e', { ex: 1 }) + sh('M20 52 Q45 30 70 52 L66 58 Q45 40 24 58z', '#fff6fb', { ex: 0, w: 1.6 }); }]
  };
  function person(w) { return K.frontBody(w[0], w[1]) + K.frontHead(w[2], w[1], 'flat') + w[3](); }
  function sprite(w) { return function () { return K.wrap('0 0 40 48', '<g transform="translate(2 0) scale(.37)">' + person(w) + '</g>'); }; }
  function talkFace(w) {
    return function (pose) {
      var mood = pose === 'mad' ? 'flat' : pose || 'flat';
      return K.wrap('0 0 96 120', K.face(w[1], mood, w[0]) + sh('M26 40 C24 18 36 10 48 10 C62 10 72 18 70 40 C64 28 56 24 48 24 C40 24 32 28 26 40z', w[2], { ex: 0, w: 2 }) +
        (pose === 'mad' ? line('M39 34 l8 4 M57 38 l8 -4', 2.4) : ''));
    };
  }
  Object.keys(WHO).forEach(function (id) { A.npc[id] = sprite(WHO[id]); A.face[id] = talkFace(WHO[id]); });
  Object.keys(SHARED).forEach(function (id) { A.npc[id] = A.npc[id] || sprite(SHARED[id]); });
  // Wes, the cheer helper: the lamp boy with a lamp on a pole. Walk views from the kit bodies.
  var W = WHO.c3_wes;
  function lamp(x, y) { return tube('M' + x + ' ' + (y + 70) + ' L' + x + ' ' + y, P.stone2, 3) + sh('M' + (x - 7) + ' ' + (y - 14) + ' h14 v14 h-14z', X.glow, { ex: 1, w: 1.6 }); }
  A.walk.wes = function (dir) {
    var vb = '-4 -6 98 130';
    if (dir === 'up') return K.wrap(vb, K.backBody(W[0], W[1]) + K.backHead(W[2], W[1]) + lamp(10, 30));
    var side = K.sideBody(W[0], W[1]) + K.sideHead(W[2], W[1]) + lamp(66, 24);
    if (dir === 'right') return K.wrap(vb, side);
    if (dir === 'left') return K.wrap(vb, K.faceLeft(side));
    return K.wrap(vb, K.frontBody(W[0], W[1]) + K.frontHead(W[2], W[1], 'smile') + lamp(82, 30));
  };
  A.hero.wes = function () { return A.walk.wes('up'); };
  A.portrait.wes = talkFace(W);
})(typeof window !== 'undefined' ? window : globalThis);
