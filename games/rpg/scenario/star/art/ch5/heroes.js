// Pip Star Crew art, chapter 5: Joss (Kip's dad, the guest surveyor) seen from behind for fights, plus his walk
// views when the kit has them (polish 3). His story face and town sprite come from ch4 (people.joss, REVIEW C3).
// Owner: story-art job. Outline Pop, light mode. Built with RPGArt (games/rpg/art/kit.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, tube = K.tube, line = K.line, circ = K.circ;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function gear() {   // sandy short hair, goggles on the head, a satchel strap, the surveyor's rod
    return sh('M28 18 Q45 12 62 18 L62 23 Q45 17 28 23z', P.aqua, { ex: 0, w: 2 }) + circ(34, 20, 4, P.white, { ex: 0, w: 1.6 }) + circ(56, 20, 4, P.white, { ex: 0, w: 1.6 }) +
      line('M24 52 L66 104', 3, P.orange) + sh('M58 96 h16 v14 h-16z', P.orange, { ex: 2 }) +
      tube('M82 114 L78 40', P.lemon, 5) + circ(78, 38, 5, P.pink, { ex: 2 });
  }
  A.hero.joss = function () { return K.wrap('-4 -6 98 130', K.backBody(P.peri, P.skin) + K.backHead(P.sand2, P.skin) + gear()); };
  if (K.frontBody) {
    A.walk = A.walk || {};
    A.walk.joss = function (dir) {
      if (dir === 'down') return K.wrap('-4 -6 98 130', K.frontBody(P.peri, P.skin) + K.frontHead(P.sand2, P.skin) +
        sh('M28 10 Q45 4 62 10 L62 14 Q45 9 28 14z', P.aqua, { ex: 0, w: 2 }) + tube('M8 114 L12 40', P.lemon, 5) + circ(12, 38, 5, P.pink, { ex: 2 }));
      var side = K.sideBody(P.peri, P.skin) + K.sideHead(P.sand2, P.skin) + tube('M66 114 L64 42', P.lemon, 5) + circ(64, 40, 5, P.pink, { ex: 2 });
      if (dir === 'right') return K.wrap('-4 -6 98 130', side);
      if (dir === 'left') return K.wrap('-4 -6 98 130', K.faceLeft(side));
      return A.hero.joss();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
