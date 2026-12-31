// Pip Star Crew art, chapter 6: the Drift Dock people and the ending's people. RPGStarArt.npc[id]() is a small
// front-view sprite for the town map (viewBox 0 0 40 48); RPGStarArt.face[id](pose) is the 3/4 story face
// (viewBox 0 0 96 120). Dot, Vendy and the Gardener are machines (no skin). Rook-7 and Joss: ch4 art. Owner: story-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  var LEAF = '#7cbf59', METAL = '#dfe4f2';
  function npc(coat, skin, hair, extra) {
    return function () {
      return K.wrap('0 0 40 48', sh('M8 46 Q8 30 20 28 Q32 30 32 46z', coat, { ex: 2, w: 2 }) +
        circ(20, 18, 9, skin, { ex: 2, w: 2 }) + sh('M11 16 Q12 6 20 6 Q28 6 29 16 Q20 11 11 16z', hair, { ex: 0, w: 2 }) +
        '<circle cx="17" cy="19" r="1.3" fill="' + N + '"/><circle cx="23" cy="19" r="1.3" fill="' + N + '"/>' + (extra || ''));
    };
  }
  // A small machine sprite: a body box, a round eye, a top bit.
  function bot(body, eye, top) {
    return function () {
      return K.wrap('0 0 40 48', rect(8, 18, 24, 22, body, { ex: 2, w: 2 }) + circ(20, 28, 6, P.white, { ex: 0, w: 1.8 }) + circ(20, 28, 2.6, eye, { ex: 0, w: 1 }) + (top || ''));
    };
  }
  A.npc.c6_juno = npc(P.orange, P.skin2, N, rect(10, 8, 20, 4, P.sky, { ex: 0, w: 1.6 }) + line('M28 40 l6 -8', 2.4));
  A.npc.c6_lin = npc(P.mint, P.skin, P.violet, '');
  A.npc.c6_ozzie = npc(P.violet, P.skin, P.white, line('M14 24 q6 4 12 0', 2));
  A.npc.c6_hal = npc(P.white, P.skin2, P.stone2, rect(16, 34, 8, 8, P.red, { ex: 0, w: 1.4 }));
  A.npc.c6_rosa = npc(P.pink, P.skin, P.red, sh('M10 10 Q20 2 30 10z', P.lemon, { ex: 0, w: 1.6 }));
  A.npc.c6_dot = bot(P.sky, P.pink, line('M20 18 V10', 2) + circ(20, 8, 3, P.lemon, { ex: 0, w: 1.6 }) + line('M8 24 l-6 -4 M32 24 l6 -4', 2));
  A.npc.c6_vendy = bot(P.lime, N, rect(12, 10, 16, 8, P.cream, { ex: 0, w: 1.6 }) + line('M12 44 v2 M28 44 v2', 2.4));
  A.npc.c6_gardener = bot(LEAF, P.lemon, sh('M14 18 Q20 4 26 18z', LEAF, { ex: 0, w: 1.8 }) + line('M20 18 V12', 1.4));
  A.npc.c6_tock = bot(P.stone, P.peri, rect(14, 12, 12, 6, P.lemon, { ex: 0, w: 1.6 }) + line('M8 30 l-6 6 M32 30 l6 6', 2.2));   // Rook-7's old work friend (integrate-ch6 hint person)
  A.npc.c6_board = function () {
    return K.wrap('0 0 40 48', line('M12 46 V24 M28 46 V24', 3) + rect(4, 6, 32, 22, METAL, { ex: 2, w: 2 }) +
      rect(8, 10, 10, 6, P.white, { ex: 0, w: 1.4 }) + rect(22, 12, 10, 8, P.lemon, { ex: 0, w: 1.4 }) + line('M9 22 h12', 1.4));
  };
  function face(skin, coat, hair) { return function (pose) { return K.wrap('0 0 96 120', K.face(skin, pose, coat) + hair); }; }
  // A machine face: a round screen with two eyes; the mouth follows the pose.
  function botFace(body, top) {
    return function (pose) {
      var mouth = pose === 'smile' ? line('M40 66 q8 7 16 0', 2.6) : pose === 'sad' ? line('M40 70 q8 -6 16 0', 2.6) : pose === 'open' ? circ(48, 68, 5, N, { ex: 0 }) : line('M40 68 h16', 2.6);
      return K.wrap('0 0 96 120', sh('M14 120 Q14 92 30 88 H66 Q82 92 82 120z', body, { tex: 'h', band: [64, 86, 20, 40] }) +
        rect(20, 22, 56, 60, body, { ex: 4, tex: 'h', band: [62, 22, 14, 60] }) + rect(28, 32, 40, 42, P.white, { ex: 0, w: 2 }) +
        circ(40, 48, 4, N, { ex: 0 }) + circ(56, 48, 4, N, { ex: 0 }) + mouth + (top || ''));
    };
  }
  A.face.c6_juno = face(P.skin2, P.orange, sh('M24 36 Q24 12 48 12 Q72 12 72 36 Q48 26 24 36z', N, {}) + rect(26, 20, 44, 8, P.sky, { ex: 2 }));
  A.face.c6_lin = face(P.skin, P.mint, sh('M24 40 Q22 12 48 12 Q74 12 72 40 Q60 26 48 26 Q36 26 24 40z', P.violet, { tex: 'h', band: [60, 8, 14, 40] }));
  A.face.c6_ozzie = face(P.skin, P.violet, sh('M26 30 Q30 14 48 14 Q66 14 70 30 Q48 22 26 30z', P.white, {}) + line('M40 64 q8 6 16 0', 3, P.white));
  A.face.c6_hal = face(P.skin2, P.white, sh('M26 30 Q30 16 48 16 Q66 16 70 30 Q48 24 26 30z', P.stone2, {}) + circ(42, 46, 7, 'none', { ex: 0, w: 2 }) + circ(60, 46, 7, 'none', { ex: 0, w: 2 }));
  A.face.c6_rosa = face(P.skin, P.pink, sh('M22 42 Q20 10 48 10 Q76 10 74 42 Q62 24 48 24 Q34 24 22 42z', P.red, { tex: 'h', band: [60, 6, 16, 40] }));
  A.face.c6_dot = botFace(P.sky, line('M48 22 V10', 2.4) + circ(48, 8, 5, P.lemon, { ex: 0, w: 2 }));
  A.face.c6_vendy = botFace(P.lime, rect(34, 10, 28, 12, P.cream, { ex: 2 }));
  A.face.c6_gardener = botFace(LEAF, sh('M34 22 Q48 -6 62 22z', LEAF, { ex: 2 }) + sh('M48 22 q14 -16 24 -10 q-8 12 -24 10z', '#9ad56b', { ex: 0, w: 2 }));
  A.face.c6_tock = botFace(P.stone, rect(36, 10, 24, 12, P.lemon, { ex: 2 }));
  A.face.c6_board = function () { return A.npc.c6_board(); };
})(typeof window !== 'undefined' ? window : globalThis);
