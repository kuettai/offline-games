// Pip Ember & Ribbon art: the four heroes' walk views (towns, dungeons, route map) and fight back views, built with
// RPGArt (games/rpg/art/kit.js) like RPGStarArt.walk. walk[id](dir): up | down | left | right, viewBox -4 -6 98 130.
// Soren and Lila: the characters / look mock (look/src/walk.js). Dob and Bram: simple kit bodies in their cast colours
// (owner: redraw when their walk mock lands). hero[id]() = the back view (the fight row). Colours: RPGRibbonCast.P.
(function (root) {
  'use strict';
  var K = root.RPGArt, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var S = root.RPGRibbonCast.P.soren, L = root.RPGRibbonCast.P.lila, EMB = S.ember;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {}, RW = A;
  A.walk = A.walk || {}; A.hero = A.hero || {};
  function walker(id, front, back, side) {
    RW.walk[id] = function (dir) {
      var vb = '-4 -6 98 130';
      if (dir === 'down') return K.wrap(vb, front());
      if (dir === 'up') return K.wrap(vb, back());
      if (dir === 'right') return K.wrap(vb, side());
      return K.wrap(vb, K.faceLeft(side()));
    };
  }
  function ember(x, y) { return line('M' + (x - 3) + ' ' + (y - 3) + ' l3 3 l-1 3 l3 2', 1.8, EMB); }
  var SOREN_HAIR = 'M26 30 C24 14 32 4 45 4 C56 3 64 9 66 19 L73 17 L67 25 L64 30 C58 20 52 17 45 18 C38 18 31 21 26 30z';
  walker('soren', function () {   // down: hilt over his right shoulder (viewer left), cloak on his left shoulder, ember fist
    return tube('M58 80 L14 4', S.sheath, 5) + tube('M14 4 L9 -4', S.hilt, 4) +
      K.frontBody(S.coat, S.skin) +
      sh('M50 48 L64 48 Q74 52 74 64 L80 120 L58 120 L54 110 L58 100 L52 92 L55 80 L50 72z', S.cloak, { ex: 0, w: 2.2 }) +
      ember(78, 97) +
      K.frontHead(null, S.skin, 'flat') + sh(SOREN_HAIR, S.hair, { ex: 0, w: 2.2 }) +
      sh('M44 4 C50 5 54 9 56 15 L52 15 C50 10 47 7 44 4z', S.streak, { ex: 0, w: 1.6 }) +
      sh('M27 22 Q45 17 63 22 L63 25 Q45 20 27 25z', S.band, { ex: 0, w: 1.6 }) +
      sh('M8 14 L22 6 L24 9 L10 17z', S.steel, { ex: 0, w: 1.8 });
  }, function () {   // up: the back; sword across it to his right shoulder, cloak on the left
    return K.backBody(S.coat, S.skin) +
      sh('M26 48 L40 48 L44 66 L38 80 L42 92 L36 104 L40 120 L10 120 L16 64 Q18 52 26 48z', S.cloak, { ex: 0, w: 2.2 }) +
      tube('M30 100 L70 12', S.sheath, 6) + tube('M70 12 L76 0', S.hilt, 4) + sh('M62 18 L78 10 L80 13 L64 22z', S.steel, { ex: 0, w: 1.8 }) +
      K.backHead(S.hair, S.skin) + sh('M45 8 C50 9 54 14 55 22 L51 22 C50 16 48 11 45 8z', S.streak, { ex: 0, w: 1.6 }) +
      line('M27 26 Q45 22 63 26', 2.6, S.band);
  }, function () {   // right: side view, hilt up behind the head, cloak tail behind
    return tube('M44 96 L24 4', S.sheath, 5) + tube('M24 4 L21 -4', S.hilt, 4) +
      sh('M34 50 L18 112 L36 120 L40 64z', S.cloak, { ex: 2, w: 2.2 }) +
      K.sideBody(S.coat, S.skin) + ember(62, 95) +
      K.sideHead(null, S.skin) + sh('M28 34 C25 16 34 5 47 5 C58 5 65 11 65 19 L71 15 L67 24 C58 19 50 20 46 24 C42 30 36 34 28 34z', S.hair, { ex: 0, w: 2.2 }) +
      sh('M30 20 L14 16 L26 27z', S.hair, { ex: 0, w: 2 }) +
      sh('M46 5 C52 6 56 10 57 15 L53 15.5 C51 11 49 8 46 5z', S.streak, { ex: 0, w: 1.6 }) + line('M30 26 Q48 20 64 22', 2.6, S.band) +
      sh('M18 12 L32 8 L33 11 L19 15z', S.steel, { ex: 0, w: 1.8 });
  });

  function fanUp(cx, cy, r) { return sh('M' + (cx - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy + 'z', L.fan, { ex: 2, w: 2 }) + line('M' + cx + ' ' + cy + ' l-6 -6 M' + cx + ' ' + cy + ' v-9 M' + cx + ' ' + cy + ' l6 -6', 1.3, L.ribbon); }
  var SKIRT = 'M26 84 L14 120 L76 120 L64 84z';
  walker('lila', function () {   // down: buns, ribbons out to both sides, flared skirt, a fan in each hand
    return sh('M30 4 C20 -2 10 8 -2 2 C0 10 -4 14 -4 20 C6 20 12 12 22 14z', L.ribbon, { ex: 2, w: 2 }) +
      sh('M60 4 C70 -2 80 8 92 2 C90 10 94 14 94 20 C84 20 78 12 68 14z', L.ribbon, { ex: 2, w: 2 }) +
      circ(31, 6, 8, L.hair, { ex: 0 }) + circ(59, 6, 8, L.hair, { ex: 0 }) +
      K.frontBody(L.top, L.skin) + sh(SKIRT, L.frill, { ex: 0, w: 2.2 }) + line('M30 96 L60 96 M22 108 L68 108', 1.4) +
      K.frontHead(null, L.skin, 'smile') +
      sh('M26 30 C24 13 33 6 45 6 C57 6 66 13 64 30 C62 23 58 20 56 19 L53 23 L49 18 L45 23 L41 18 L37 23 L34 19 C30 21 27 25 26 30z', L.hair, { ex: 0, w: 2.2 }) +
      fanUp(13, 94, 10) + fanUp(77, 94, 10);
  }, function () {   // up: the back
    return K.backBody(L.top, L.skin) + sh(SKIRT, L.frill, { ex: 0, w: 2.2 }) + line('M22 108 L68 108', 1.4) +
      sh('M30 4 C20 -2 10 8 -2 2 C0 10 -4 14 -4 20 C6 20 12 12 22 14z', L.ribbon, { ex: 2, w: 2 }) +
      sh('M60 4 C70 -2 80 8 92 2 C90 10 94 14 94 20 C84 20 78 12 68 14z', L.ribbon, { ex: 2, w: 2 }) +
      K.backHead(L.hair, L.skin) + circ(31, 6, 8, L.hair, { ex: 0 }) + circ(59, 6, 8, L.hair, { ex: 0 }) +
      fanUp(13, 94, 10) + fanUp(77, 94, 10);
  }, function () {   // right: one bun, both ribbons trailing behind, fan out in front
    return sh('M36 4 C26 -2 14 8 0 2 C4 10 0 14 -2 20 C10 20 16 12 28 14z', L.ribbon, { ex: 2, w: 2 }) +
      sh('M34 12 C24 12 16 22 2 22 C6 28 4 32 2 36 C14 34 20 26 30 24z', L.ribbon2, { ex: 2, w: 2 }) +
      circ(38, 5, 8.5, L.hair, { ex: 0 }) +
      K.sideBody(L.top, L.skin) + sh('M32 84 L24 120 L68 120 L60 84z', L.frill, { ex: 0, w: 2.2 }) +
      K.sideHead(null, L.skin) + sh('M29 34 C26 15 35 6 47 6 C58 6 65 13 64 21 L60 18 L58 22 L54 17 L50 22 C46 26 40 32 29 34z', L.hair, { ex: 0, w: 2.2 }) +
      fanUp(64, 92, 10);
  });
  // Dob: round, the drum on his back over his right shoulder, a floppy hat with a feather (DESIGN 2.4).
  var D = root.RPGRibbonCast.P.dob, B = root.RPGRibbonCast.P.bram;
  function hat(x) { return sh('M' + (x - 38) + ' 22 C' + (x - 28) + ' 2 ' + (x - 10) + ' -2 ' + x + ' 0 C' + (x + 14) + ' -2 ' + (x + 28) + ' 6 ' + (x + 38) + ' 22 C' + (x + 24) + ' 16 ' + (x + 12) + ' 14 ' + x + ' 14 C' + (x - 14) + ' 14 ' + (x - 26) + ' 16 ' + (x - 38) + ' 22Z', D.hat, { ex: 2 }) +
    sh('M' + (x + 16) + ' 4 C' + (x + 24) + ' -10 ' + (x + 38) + ' -14 ' + (x + 44) + ' -12 C' + (x + 36) + ' -6 ' + (x + 28) + ' 0 ' + (x + 20) + ' 8Z', D.feather, { ex: 1 }); }
  walker('dob', function () {
    return circ(64, 54, 22, D.drum, { ex: 2 }) + line('M50 34 L58 20 M74 34 L80 20', 3, D.stick) + K.frontBody(D.vest, D.skin) + K.frontHead(null, D.skin, 'smile') + hat(46);
  }, function () {
    return K.backBody(D.vest, D.skin) + circ(45, 66, 30, D.drum, { ex: 3 }) + line('M17 58 h56 M17 74 h56', 2.4, D.rim) + line('M30 40 L22 24 M60 40 L68 24', 3, D.stick) +
      K.backHead(null, D.skin) + hat(46);
  }, function () {
    return circ(24, 66, 28, D.drum, { ex: 3 }) + line('M-2 58 h52 M-2 74 h52', 2.4, D.rim) + K.sideBody(D.vest, D.skin) + K.sideHead(null, D.skin) + hat(50);
  });
  // Bram: the widest: a big round shield low on his left, a plumed helm curling right (DESIGN 2.4).
  function helm(x) { return sh('M' + (x - 20) + ' 26 C' + (x - 20) + ' 6 ' + (x + 20) + ' 6 ' + (x + 20) + ' 26 L' + (x + 20) + ' 34 L' + (x - 20) + ' 34Z', B.steel, { ex: 2 }) +
    sh('M' + x + ' 8 C' + (x + 10) + ' -10 ' + (x + 34) + ' -8 ' + (x + 38) + ' 8 C' + (x + 28) + ' 0 ' + (x + 14) + ' 2 ' + (x + 4) + ' 12Z', B.plume, { ex: 1 }); }
  walker('bram', function () {
    return K.frontBody(B.tabard, B.skin) + K.frontHead(null, B.skin, 'flat') + helm(45) + circ(8, 92, 22, B.wood, { ex: 3 }) + circ(8, 92, 9, B.steel, { ex: 0, w: 2 });
  }, function () {
    return K.backBody(B.tabard, B.skin) + K.backHead(null, B.skin) + helm(45) + circ(82, 92, 22, B.wood, { ex: 3 }) + circ(82, 92, 9, B.steel, { ex: 0, w: 2 });
  }, function () {
    return K.sideBody(B.tabard, B.skin) + K.sideHead(null, B.skin) + helm(48) + circ(30, 90, 24, B.wood, { ex: 3 }) + circ(30, 90, 10, B.steel, { ex: 0, w: 2 });
  });
  ['soren', 'lila', 'dob', 'bram'].forEach(function (id) { A.hero[id] = function () { return A.walk[id]('up'); }; });
})(typeof window !== 'undefined' ? window : globalThis);
