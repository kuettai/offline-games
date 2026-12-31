// Pip Star Crew art, chapter 5: the Brindle Base people and the vault voice. RPGStarArt.npc[id]() is a small
// front-view sprite for the town map (viewBox 0 0 40 48); RPGStarArt.face[id](pose) is the 3/4 story face.
// Owner: story-art job. Everyone wears thick moon coats with fur hoods.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  function npc(coat, skin, hair, extra) {
    return function () {
      return K.wrap('0 0 40 48', sh('M7 46 Q7 28 20 27 Q33 28 33 46z', coat, { ex: 2, w: 2 }) + sh('M10 30 Q20 24 30 30 L28 34 Q20 30 12 34z', P.white, { ex: 0, w: 1.6 }) +
        circ(20, 18, 9, skin, { ex: 2, w: 2 }) + sh('M11 16 Q12 6 20 6 Q28 6 29 16 Q20 11 11 16z', hair, { ex: 0, w: 2 }) +
        '<circle cx="17" cy="19" r="1.3" fill="' + N + '"/><circle cx="23" cy="19" r="1.3" fill="' + N + '"/>' + (extra || ''));
    };
  }
  function bot(body, eye) {   // a small round robot on one wheel
    return function () {
      return K.wrap('0 0 40 48', circ(20, 42, 5, P.stone2, { ex: 0, w: 2 }) + rect(9, 18, 22, 20, body, { ex: 2, w: 2 }) + circ(20, 12, 8, body, { ex: 2, w: 2 }) +
        circ(20, 12, 3.4, eye, { ex: 0, w: 1.6 }) + line('M20 4 V0', 2) + circ(20, 0, 2, P.pink, { ex: 0, w: 1.2 }) + rect(14, 24, 12, 6, P.white, { ex: 0, w: 1.4 }));
    };
  }
  A.npc.c5_tully = npc(P.sky, P.skin2, N, rect(14, 34, 12, 8, P.lemon, { ex: 0, w: 1.6 }));
  A.npc.c5_nessa = npc(P.mint, P.skin, P.red, '');
  A.npc.c5_hob = npc(P.orange, P.skin, P.white, sh('M12 28 Q20 36 28 28 Q20 32 12 28z', P.white, { ex: 0, w: 1.6 }));
  A.npc.c5_dot = npc(P.pink, P.skin2, N, circ(30, 8, 3, P.lemon, { ex: 0, w: 1.4 }));
  A.npc.c5_mirri = npc(P.violet, P.skin, P.lemon, line('M30 30 q6 -4 4 -10', 1.6));
  A.npc.c5_sprig = npc(P.lime, P.skin, P.sand2, sh('M26 6 q6 -6 10 -2 q-4 4 -10 2z', '#7cbf59', { ex: 0, w: 1.4 }));
  A.npc.c5_pim = bot(P.cream, P.lime);
  A.npc.c5_quill = npc(P.stone, P.skin2, P.white, line('M30 22 V44', 2.4) + circ(30, 21, 3, P.aqua, { ex: 0, w: 1.4 }));   // a walking stick with an ice bead
  A.npc.c5_kes = npc(P.orange, P.skin, N, rect(11, 12, 18, 4, P.aqua, { ex: 0, w: 1.4 }));   // snow goggles
  A.npc.c5_vault = function () {   // a glowing leaf plaque
    return K.wrap('0 0 40 48', rect(6, 6, 28, 38, P.stone, { ex: 2, w: 2 }) + sh('M20 12 Q32 22 20 38 Q8 22 20 12z', P.aqua, { ex: 0, w: 2 }) + line('M20 14 V36', 1.4));
  };
  A.npc.c5_board = function () {
    return K.wrap('0 0 40 48', line('M12 46 V24 M28 46 V24', 3) + rect(4, 6, 32, 22, P.white, { ex: 2, w: 2 }) +
      rect(8, 10, 10, 6, P.sky, { ex: 0, w: 1.4 }) + rect(22, 12, 10, 8, P.lemon, { ex: 0, w: 1.4 }) + line('M9 22 h12', 1.4));
  };
  function face(skin, coat, hair) { return function (pose) { return K.wrap('0 0 96 120', K.face(skin, pose, coat) + sh('M20 96 Q48 84 76 96 L74 104 Q48 92 22 104z', P.white, { ex: 2 }) + hair); }; }
  var cap = function (col) { return sh('M26 34 Q26 12 48 12 Q70 12 70 34 Q48 24 26 34z', col, {}); };
  A.face.c5_tully = face(P.skin2, P.sky, cap(N));
  A.face.c5_nessa = face(P.skin, P.mint, sh('M24 42 C20 14 40 8 50 8 C66 8 76 20 72 42 C64 30 56 26 48 26 C38 26 30 30 24 42z', P.red, { tex: 'h', band: [60, 6, 14, 40] }));
  A.face.c5_hob = face(P.skin, P.orange, cap(P.white) + sh('M34 64 Q48 84 62 64 Q48 72 34 64z', P.white, { ex: 2 }));
  A.face.c5_dot = face(P.skin2, P.pink, cap(N) + K.circ(70, 18, 6, P.lemon, { ex: 2 }));
  A.face.c5_mirri = face(P.skin, P.violet, sh('M24 44 C18 14 40 8 50 8 C68 8 78 20 72 44 C66 30 56 24 48 24 C38 24 30 30 24 44z', P.lemon, { tex: 'h', band: [60, 6, 14, 40] }));
  A.face.c5_sprig = face(P.skin, P.lime, cap(P.sand2) + sh('M60 12 q14 -12 22 -4 q-8 8 -22 4z', '#7cbf59', { ex: 2 }));
  A.face.c5_quill = face(P.skin2, P.stone, cap(P.white) + sh('M30 66 Q48 90 66 66 Q48 76 30 66z', P.white, { ex: 2 }));
  A.face.c5_kes = face(P.skin, P.orange, cap(N) + rect(26, 30, 44, 9, P.aqua, { ex: 2, w: 2 }));
  A.face.c5_pim = function () {
    return K.wrap('0 0 96 120', rect(22, 70, 52, 50, P.cream, { ex: 3 }) + circ(48, 44, 26, P.cream, { ex: 3 }) + circ(48, 44, 10, P.lime, { ex: 0, w: 2.4 }) +
      circ(48, 44, 4, N, { ex: 0 }) + line('M48 18 V6', 2.4) + circ(48, 6, 4, P.pink, { ex: 0, w: 2 }) + rect(34, 84, 28, 12, P.white, { ex: 0, w: 2 }));
  };
  A.face.c5_vault = function () {
    return K.wrap('0 0 96 120', circ(48, 60, 40, P.stone, { ex: 3 }) + sh('M48 26 Q76 56 48 96 Q20 56 48 26z', P.aqua, { ex: 2 }) + line('M48 30 V92 M48 50 l-10 -8 M48 64 l10 -8', 2));
  };
})(typeof window !== 'undefined' ? window : globalThis);
