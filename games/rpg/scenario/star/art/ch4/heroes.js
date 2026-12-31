// Pip Star Crew art, chapter 4: Rook-7, the caretaker robot (REVIEW C4: ch4 draws Rook; ch6 only refers to him).
// A boxy periwinkle robot, one round aqua eye, a short antenna with a lemon tip, a stubby cannon on the right arm.
// A.hero.rook = the back view for fights; A.face.rook(pose) = the story face (viewBox 0 0 96 120; the eye and
// a small mouth grille change with the pose); A.walk.rook(dir) = the polish 3 walking views (up is the back view).
// Built with RPGArt (games/rpg/art/kit.js). Light mode only. Owner: story-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var STEEL = P.peri, DARK = '#5b5fd0';
  function legs() { return rect(28, 104, 14, 18, DARK, { ex: 2 }) + rect(50, 104, 14, 18, DARK, { ex: 2 }); }
  function cannon(x, flip) {   // the right arm: a stubby barrel with a lemon ring
    var d = flip ? -1 : 1;
    return tube('M' + x + ' 60 L' + (x + 8 * d) + ' 90', STEEL, 10) + rect(x + 2 * d - (flip ? 16 : 0), 88, 16, 20, P.lemon, { ex: 2 }) +
      rect(x + 4 * d - (flip ? 12 : 0), 106, 12, 6, N, { ex: 0 });
  }
  function antenna(x) { return line('M' + x + ' 14 V2', 2.6) + circ(x, 0, 4, P.lemon, { ex: 1, w: 2 }); }
  // back view (viewBox -4 -6 98 130)
  A.hero.rook = function () {
    return K.wrap('-4 -6 98 130', legs() + tube('M20 60 L12 92', STEEL, 10) + circ(12, 96, 6, DARK) + cannon(70) +
      sh('M18 52 Q18 44 28 44 L64 44 Q74 44 74 52 L72 106 L20 106z', STEEL, { tex: 'h', band: [58, 40, 20, 70] }) +
      rect(34, 58, 24, 30, DARK, { ex: 0 }) + line('M38 64 h16 M38 70 h16 M38 76 h16', 2, P.white) +
      sh('M24 16 Q24 12 30 12 L62 12 Q68 12 68 16 L68 40 Q68 44 62 44 L30 44 Q24 44 24 40z', STEEL, { tex: 'h', band: [56, 8, 16, 40] }) +
      antenna(46) + circ(30, 28, 3, P.lemon, { ex: 0, w: 1.6 }) + circ(62, 28, 3, P.lemon, { ex: 0, w: 1.6 }));
  };
  function eye(pose) {
    var s = circ(48, 44, 15, P.cream, { ex: 0 }) + circ(48, 44, 10, P.aqua, { ex: 0, w: 2.2 }) + circ(45, 41, 3, P.white, { ex: 0, w: 1 });
    if (pose === 'sad') s += line('M33 30 l30 -6', 3);                       // a tilted lid
    if (pose === 'smile') s += line('M36 58 q12 6 24 0', 1.6, P.aqua);       // a happy glow under the eye
    if (pose === 'open') s += circ(48, 44, 4, N, { ex: 0, w: 1 });          // wide: the pupil shrinks
    return s;
  }
  function grille(pose) {
    if (pose === 'smile') return line('M40 66 q8 5 16 0', 2.4);
    if (pose === 'sad') return line('M40 69 q8 -5 16 0', 2.4);
    if (pose === 'open') return rect(42, 63, 12, 8, N, { ex: 0, w: 1.6 });
    return line('M40 67 h16 M42 71 h12', 2);
  }
  A.face.rook = function (pose) {
    return K.wrap('0 0 96 120', sh('M16 120 Q14 92 30 88 L66 88 Q82 92 80 120z', STEEL, { tex: 'h', band: [64, 84, 20, 40] }) +
      rect(40, 78, 16, 12, DARK, { ex: 0 }) +
      sh('M20 22 Q20 16 28 16 L68 16 Q76 16 76 22 L76 74 Q76 80 68 80 L28 80 Q20 80 20 74z', STEEL, { tex: 'h', band: [62, 12, 16, 70] }) +
      line('M48 16 V4', 2.6) + circ(48, 3, 4, P.lemon, { ex: 1, w: 2 }) + rect(14, 38, 6, 16, DARK, { ex: 0 }) + rect(76, 38, 6, 16, DARK, { ex: 0 }) +
      eye(pose) + grille(pose));
  };
  // polish 3 walking views; uses the polish 3 kit helpers when they exist (K.faceLeft)
  A.walk = A.walk || {};
  function front() {
    return legs() + tube('M20 60 L12 92', STEEL, 10) + circ(12, 96, 6, DARK) + cannon(70) +
      sh('M18 52 Q18 44 28 44 L64 44 Q74 44 74 52 L72 106 L20 106z', STEEL, { tex: 'h', band: [58, 40, 20, 70] }) +
      circ(46, 74, 7, P.lemon, { ex: 0, w: 2 }) +
      sh('M24 16 Q24 12 30 12 L62 12 Q68 12 68 16 L68 40 Q68 44 62 44 L30 44 Q24 44 24 40z', STEEL, { tex: 'h', band: [56, 8, 16, 40] }) +
      antenna(46) + circ(46, 27, 9, P.cream, { ex: 0 }) + circ(46, 27, 6, P.aqua, { ex: 0, w: 2 }) + line('M40 38 h12', 2);
  }
  function side() {
    return rect(34, 104, 16, 18, DARK, { ex: 2 }) + sh('M26 52 Q26 44 34 44 L58 44 Q66 44 66 52 L64 106 L28 106z', STEEL, { tex: 'h', band: [52, 40, 16, 70] }) +
      tube('M50 60 L60 84', STEEL, 10) + rect(56, 82, 22, 14, P.lemon, { ex: 2 }) + rect(74, 84, 6, 10, N, { ex: 0 }) +
      sh('M30 16 Q30 12 36 12 L62 12 Q66 12 66 16 L66 40 Q66 44 62 44 L36 44 Q30 44 30 40z', STEEL, { tex: 'h', band: [54, 8, 14, 40] }) +
      antenna(46) + circ(58, 27, 7, P.cream, { ex: 0 }) + circ(59, 27, 4.5, P.aqua, { ex: 0, w: 2 });
  }
  A.walk.rook = function (dir) {
    if (dir === 'down') return K.wrap('-4 -6 98 130', front());
    if (dir === 'right') return K.wrap('-4 -6 98 130', side());
    if (dir === 'left') return K.wrap('-4 -6 98 130', K.faceLeft ? K.faceLeft(side()) : '<g transform="translate(90 0) scale(-1 1)">' + side() + '</g>');
    return A.hero.rook();
  };
})(typeof window !== 'undefined' ? window : globalThis);
