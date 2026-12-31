// Pip Star Crew art, chapter 4: the Lab Camp people and Joss (REVIEW C3: ch4 draws Joss's face + town sprite;
// ch5 adds his back view only). RPGStarArt.npc[id]() is a small front-view sprite for the town map (viewBox
// 0 0 40 48); RPGStarArt.face[id](pose) is the 3/4 story face (viewBox 0 0 96 120). Owner: story-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  var BROWN = '#8a5a3c';
  function npc(coat, skin, hair, extra) {
    return function () {
      return K.wrap('0 0 40 48', sh('M8 46 Q8 30 20 28 Q32 30 32 46z', coat, { ex: 2, w: 2 }) +
        circ(20, 18, 9, skin, { ex: 2, w: 2 }) + sh('M11 16 Q12 6 20 6 Q28 6 29 16 Q20 11 11 16z', hair, { ex: 0, w: 2 }) +
        '<circle cx="17" cy="19" r="1.3" fill="' + N + '"/><circle cx="23" cy="19" r="1.3" fill="' + N + '"/>' + (extra || ''));
    };
  }
  function bot(col, eyeCol, asleep) {
    return function () {
      return K.wrap('0 0 40 48', rect(10, 30, 20, 16, col, { ex: 2, w: 2 }) + rect(8, 8, 24, 20, col, { ex: 2, w: 2 }) +
        line('M20 8 V2', 1.8) + circ(20, 2, 2, P.lemon, { ex: 0, w: 1.4 }) +
        (asleep ? line('M14 18 q3 2 6 0 M22 18 q3 2 6 0', 1.6) + line('M30 6 h4 l-4 4 h4', 1.2) : circ(20, 18, 5, eyeCol, { ex: 0, w: 1.6 })));
    };
  }
  // Joss: surveyor vest, brown hair, his old brown goggles pushed up, a short beard
  A.npc.joss = npc(P.sand2, P.skin, BROWN, sh('M11 12 h18 v4 h-18z', BROWN, { ex: 0, w: 1.4 }) + circ(15, 14, 2.6, P.sky, { ex: 0, w: 1.2 }) +
    circ(25, 14, 2.6, P.sky, { ex: 0, w: 1.2 }) + sh('M14 23 Q20 30 26 23 Q20 26 14 23z', BROWN, { ex: 0, w: 1.2 }));
  A.npc.c4_moss = npc(P.lime, P.skin2, P.white, rect(9, 8, 22, 4, P.orange, { ex: 0, w: 1.6 }));
  A.npc.c4_gil = npc(P.sky, P.skin, P.sand2, rect(13, 34, 14, 8, P.cream, { ex: 0, w: 1.4 }));
  A.npc.c4_pru = npc(P.pink, P.skin2, N, sh('M12 10 Q20 0 28 10z', P.white, { ex: 0, w: 1.6 }));
  A.npc.c4_tik = npc(P.lemon, P.skin, P.red, line('M26 8 l5 -5', 1.8));
  A.npc.c4_unit7 = bot(P.peri, P.aqua, false);
  A.npc.c4_napbot = bot(P.mint, P.aqua, true);
  // the hint people at the Lab doors: Fay (hard hat, pick), Bram (a lamp on his cap)
  A.npc.c4_fay = npc(P.orange, P.skin2, N, sh('M10 12 Q20 2 30 12z', P.lemon, { ex: 0, w: 1.6 }) + line('M31 30 l6 -8 M34 20 l6 4', 1.8));
  A.npc.c4_bram = npc(P.sky, P.skin, P.sand2, rect(12, 8, 16, 4, N, { ex: 0, w: 1.2 }) + circ(20, 7, 3, P.lemon, { ex: 0, w: 1.4 }));
  A.npc.c4_board = function () {
    return K.wrap('0 0 40 48', line('M12 46 V24 M28 46 V24', 3) + rect(4, 6, 32, 22, P.sand, { ex: 2, w: 2 }) +
      rect(8, 10, 10, 6, P.white, { ex: 0, w: 1.4 }) + rect(22, 12, 10, 8, P.lemon, { ex: 0, w: 1.4 }) + line('M9 22 h12', 1.4));
  };
  function face(skin, coat, hair) { return function (pose) { return K.wrap('0 0 96 120', K.face(skin, pose, coat) + hair); }; }
  A.face.joss = face(P.skin, P.sand2,
    sh('M24 40 C20 14 38 8 50 8 C66 8 76 18 72 40 C66 28 58 24 48 24 C38 24 30 28 24 40z', BROWN, { tex: 'h', band: [60, 4, 16, 40] }) +
    sh('M24 26 h48 v7 h-48z', BROWN, { ex: 0, w: 2 }) + circ(38, 29, 6, P.sky, { ex: 0, w: 2 }) + circ(58, 29, 6, P.sky, { ex: 0, w: 2 }) +
    sh('M32 60 Q48 80 64 60 Q60 72 48 74 Q36 72 32 60z', BROWN, { ex: 0, w: 1.8 }));
  A.face.c4_moss = face(P.skin2, P.lime, sh('M22 30 h52 v6 h-52z', P.orange, { ex: 2, w: 2 }) + line('M30 52 q-6 10 0 16 M66 52 q6 10 0 16', 3, P.white));
  A.face.c4_gil = face(P.skin, P.sky, sh('M26 36 Q26 12 48 12 Q70 12 70 36 Q58 24 48 24 Q38 24 26 36z', P.sand2, { tex: 'h', band: [60, 8, 14, 30] }));
  A.face.c4_pru = face(P.skin2, P.pink, sh('M28 26 Q48 0 68 26z', P.white, { ex: 2, w: 2 }) + sh('M26 38 Q26 22 48 22 Q70 22 70 38 Q58 30 48 30 Q38 30 26 38z', N, { ex: 0 }));
  A.face.c4_tik = face(P.skin, P.lemon, sh('M26 40 Q24 14 48 14 Q72 14 70 40 Q62 26 48 26 Q34 26 26 40z', P.red, { tex: 'h', band: [60, 10, 14, 32] }));
  A.face.c4_fay = face(P.skin2, P.orange, sh('M22 32 Q48 2 74 32z', P.lemon, { ex: 2, w: 2 }) + sh('M20 32 h56 v6 h-56z', P.lemon, { ex: 0, w: 2 }));
  A.face.c4_bram = face(P.skin, P.sky, sh('M26 34 Q26 16 48 16 Q70 16 70 34z', N, { ex: 0, w: 2 }) + circ(48, 20, 7, P.lemon, { ex: 2, w: 2 }) +
    line('M34 64 q14 8 28 0', 2.4, P.sand2));
  A.face.c4_unit7 = function (pose) { return A.face.rook ? A.face.rook(pose) : ''; };
  A.face.c4_napbot = function () {
    return K.wrap('0 0 96 120', rect(22, 70, 52, 48, P.mint, { ex: 3 }) + rect(18, 20, 60, 48, P.mint, { ex: 3, tex: 'h', band: [60, 16, 20, 56] }) +
      line('M34 44 q6 4 12 0 M52 44 q6 4 12 0', 2.6) + line('M42 58 h12', 2.2) + line('M70 10 h8 l-8 8 h8', 2));
  };
  A.face.c4_board = function () { return K.wrap('0 0 96 120', rect(12, 20, 72, 60, P.sand, { ex: 3 }) + rect(20, 30, 24, 16, P.white, { ex: 0 }) + rect(52, 34, 24, 20, P.lemon, { ex: 0 }) + line('M30 80 V116 M66 80 V116', 4)); };
})(typeof window !== 'undefined' ? window : globalThis);
