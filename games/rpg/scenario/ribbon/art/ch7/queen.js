// Pip Ember & Ribbon art: the Queen, guest hero in chapter 7 (id queen). portrait.queen(pose) wraps her cast face
// (art/cast.js, A.face.queen) awake: flat | smile | sad | open | mad ('sleep' maps to flat). walk.queen(dir) for
// up | down | left | right (viewBox -4 -6 98 130, like art/heroes.js); hero.queen() = the back view (the fight row).
// Look: gown #9b7fe6, a long veil out to both sides, a circlet with a tall gem, the pale family streak, a royal sword.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.walk = A.walk || {}; A.hero = A.hero || {}; A.portrait = A.portrait || {};
  var Q = (root.RPGRibbonCast && root.RPGRibbonCast.P.queen) || {};
  var GOWN = '#9b7fe6', VEIL = Q.veil || '#ece4ff', HAIR = Q.hair || '#4a4166', SKIN = Q.skin || P.skin, STREAK = Q.streak || '#e3dff0',
    BAND = Q.band || '#c9cbe0', GEM = Q.gem || '#b9a6ff', LACE = Q.lace || P.white, GOLD = A.X.gold, STEEL = '#c9cbe0';
  A.portrait.queen = function (pose) { return A.face.queen(!pose || pose === 'sleep' ? 'flat' : pose); };
  function circlet(x) { return sh('M' + (x - 18) + ' 20 Q' + x + ' 14 ' + (x + 18) + ' 20 L' + (x + 18) + ' 23 Q' + x + ' 17 ' + (x - 18) + ' 23z', BAND, { ex: 0, w: 1.6 }) +
    sh('M' + (x - 4) + ' 18 L' + x + ' 4 L' + (x + 4) + ' 18 L' + x + ' 21z', GEM, { ex: 0, w: 1.6 }); }
  var GOWN_F = 'M24 66 L8 122 L82 122 L66 66z';
  function sword(x0, y0, x1, y1) { return tube('M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1, STEEL, 4) + line('M' + (x0 - 6) + ' ' + (y0 + 2) + ' l12 -4', 4, GOLD) + circ(x0 - (x1 - x0) * 0.1, y0 - (y1 - y0) * 0.1, 3, GOLD, { ex: 0, w: 1.4 }); }
  function walker(front, back, side) {
    A.walk.queen = function (dir) {
      var vb = '-4 -6 98 130';
      if (dir === 'down') return K.wrap(vb, front());
      if (dir === 'up') return K.wrap(vb, back());
      if (dir === 'right') return K.wrap(vb, side());
      return K.wrap(vb, K.faceLeft(side()));
    };
  }
  walker(function () {   // down: veil out both sides behind, long gown, lace collar, the sword held low on her left
    return sh('M30 14 C10 30 0 80 -4 118 L20 110 L30 40z', VEIL, { ex: 2, w: 2 }) + sh('M60 14 C80 30 90 80 94 118 L70 110 L60 40z', VEIL, { ex: 2, w: 2 }) +
      K.frontBody(GOWN, SKIN) + sh(GOWN_F, GOWN, { ex: 0, w: 2.2 }) + line('M26 92 Q45 98 64 92 M18 108 Q45 116 72 108', 1.4, LACE) +
      sh('M36 50 L40 60 L45 66 L50 60 L54 50 L58 56 L45 72 L32 56z', LACE, { ex: 0, w: 1.6 }) + circ(45, 76, 3, GEM, { ex: 0, w: 1.4 }) +
      sword(80, 82, 86, 122) +
      K.frontHead(null, SKIN, 'flat') +
      sh('M26 32 C23 13 33 5 45 5 C57 5 67 13 64 32 C61 22 55 17 49 17 C49 20 44 20 40 18 C34 21 28 25 26 32z', HAIR, { ex: 0, w: 2.2 }) +
      sh('M46 5 C52 6 57 10 60 16 L56 15.5 C54 11 50 8 46 7z', STREAK, { ex: 0, w: 1.4 }) + circlet(45);
  }, function () {   // up: the back; veil down her back, sword across to her right shoulder
    return K.backBody(GOWN, SKIN) + sh(GOWN_F, GOWN, { ex: 0, w: 2.2 }) + line('M18 108 Q45 116 72 108', 1.4, LACE) +
      sword(70, 54, 24, 116) +
      sh('M28 20 C14 40 10 80 4 120 L86 120 C80 80 76 40 62 20z', VEIL, { ex: 2, w: 2 }) + line('M45 30 V118 M30 50 Q26 84 20 116 M60 50 Q64 84 70 116', 1.2, BAND) +
      K.backHead(HAIR, SKIN) + sh('M46 8 C51 9 55 14 56 22 L52 22 C51 16 49 11 46 8z', STREAK, { ex: 0, w: 1.4 }) + circlet(45);
  }, function () {   // right: veil trailing behind, gown sweeping, sword out in front
    return sh('M34 14 C16 30 6 80 0 120 L30 116 L40 40z', VEIL, { ex: 2, w: 2 }) +
      K.sideBody(GOWN, SKIN) + sh('M32 66 L18 122 L76 122 L62 66z', GOWN, { ex: 0, w: 2.2 }) + line('M24 106 Q46 114 72 106', 1.4, LACE) +
      sword(64, 90, 82, 122) +
      K.sideHead(null, SKIN) + sh('M28 34 C25 15 34 5 47 5 C58 5 65 11 65 20 C58 18 50 19 46 23 C42 29 36 33 28 34z', HAIR, { ex: 0, w: 2.2 }) +
      sh('M47 5 C53 6 57 10 58 15 L54 15.5 C52 11 50 8 47 6z', STREAK, { ex: 0, w: 1.4 }) + circlet(48);
  });
  A.hero.queen = function () { return A.walk.queen('up'); };
})(typeof window !== 'undefined' ? window : globalThis);
