// Pip Star Crew art: town people. RPGStarArt.npc[id]() -> a small front view for the town map (viewBox 0 0 40 48);
// RPGStarArt.face[id](pose) -> a 3/4 face for scenes and talk (viewBox 0 0 96 120), like the heroes. Owner: story-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  // look: coat, hair, skin, hat ('band' | 'cap' | 'bun' | 'beard' | 'mess' | 'hood' | '')
  var LOOK = {
    bo: { coat: P.orange, hair: N, skin: P.skin2, hat: 'band' },
    ivy: { coat: P.violet, hair: '#ffffff', skin: P.skin, hat: 'bun' },
    tess: { coat: P.red, hair: N, skin: P.skin, hat: 'cap' },
    nan: { coat: P.sky, hair: P.orange, skin: P.skin, hat: 'nurse' },
    pell: { coat: P.lime, hair: P.sand2, skin: P.skin, hat: 'mess', small: true },
    moll: { coat: P.lemon, hair: P.pink, skin: P.skin2, hat: 'hood' },
    tam: { coat: P.sand, hair: P.stone2, skin: P.skin, hat: 'cap' },
    fenn: { coat: P.peri, hair: '#ffffff', skin: P.skin2, hat: 'beard' },
    // boss-hint people at a dungeon's way in
    gus: { coat: P.stone2, hair: '#ffffff', skin: P.skin, hat: 'cap' },
    c3_wade: { coat: P.orange, hair: P.sand2, skin: P.skin2, hat: 'band' }
  };
  function hatSmall(L) {
    var h = L.hat;
    if (h === 'band') return sh('M10 12 h20 v4 h-20z', P.pink, { ex: 0, w: 1.8 });
    if (h === 'cap') return sh('M10 12 Q20 2 30 12z', L.coat, { ex: 0, w: 1.8 }) + sh('M26 11 h9 v3 h-9z', L.coat, { ex: 0, w: 1.8 });
    if (h === 'bun') return circ(20, 4, 5, L.hair, { ex: 0, w: 1.8 });
    if (h === 'nurse') return sh('M12 9 h16 v5 h-16z', '#ffffff', { ex: 0, w: 1.8 }) + line('M20 10 v3 M18.5 11.5 h3', 1.4, P.red);
    if (h === 'mess') return line('M14 6 l-2 -4 M20 5 l0 -4 M26 6 l2 -4', 2);
    if (h === 'hood') return sh('M8 20 Q8 2 20 2 Q32 2 32 20 L28 20 Q28 9 20 9 Q12 9 12 20z', L.coat, { ex: 0, w: 1.8 });
    if (h === 'beard') return sh('M13 20 Q20 32 27 20z', '#ffffff', { ex: 0, w: 1.8 });
    return '';
  }
  function small(L) {
    var y = L.small ? 4 : 0;
    var body = sh('M9 ' + (44) + ' Q8 ' + (28 + y) + ' 20 ' + (28 + y) + ' Q32 ' + (28 + y) + ' 31 44z', L.coat, { ex: 2, w: 2 });
    var head = sh('M20 ' + (6 + y) + ' C28 ' + (6 + y) + ' 30 ' + (12 + y) + ' 30 ' + (17 + y) + ' C30 ' + (24 + y) + ' 25 ' + (28 + y) + ' 20 ' + (28 + y) + ' C15 ' + (28 + y) + ' 10 ' + (24 + y) + ' 10 ' + (17 + y) + ' C10 ' + (12 + y) + ' 12 ' + (6 + y) + ' 20 ' + (6 + y) + 'z', L.skin, { ex: 0, w: 2 });
    var hair = L.hat === 'hood' ? '' : sh('M10 ' + (16 + y) + ' Q10 ' + (5 + y) + ' 20 ' + (5 + y) + ' Q30 ' + (5 + y) + ' 30 ' + (16 + y) + ' Q25 ' + (11 + y) + ' 20 ' + (11 + y) + ' Q15 ' + (11 + y) + ' 10 ' + (16 + y) + 'z', L.hair, { ex: 0, w: 1.8 });
    var eyes = '<circle cx="16.5" cy="' + (18 + y) + '" r="1.5" fill="' + N + '"/><circle cx="23.5" cy="' + (18 + y) + '" r="1.5" fill="' + N + '"/>' + line('M17.5 ' + (23 + y) + ' q2.5 2 5 0', 1.4);
    var hat = '<g transform="translate(0 ' + y + ')">' + hatSmall(L) + '</g>';
    return body + head + hair + eyes + hat;
  }
  Object.keys(LOOK).forEach(function (id) {
    var L = LOOK[id];
    A.npc[id] = function () { return K.wrap('0 0 40 48', small(L)); };
    A.face[id] = function (pose) {
      var hair = L.hat === 'hood' ? sh('M20 60 Q16 8 48 8 Q80 8 76 60 L70 60 Q70 22 48 22 Q26 22 26 60z', L.coat, { tex: 'h', band: [64, 4, 16, 60] }) :
        sh('M24 40 C22 16 36 8 48 8 C62 8 74 16 72 40 C66 28 58 24 48 24 C38 24 30 28 24 40z', L.hair, { tex: 'h', band: [60, 4, 16, 40] });
      var extra = L.hat === 'beard' ? sh('M32 58 Q48 92 64 58 Q56 66 48 66 Q40 66 32 58z', '#ffffff', { ex: 0, w: 2 }) :
        L.hat === 'bun' ? circ(48, 8, 10, L.hair, { ex: 0 }) : L.hat === 'band' ? sh('M24 30 Q48 36 72 30 L72 36 Q48 42 24 36z', P.pink, { ex: 0, w: 2 }) :
        L.hat === 'cap' ? sh('M24 28 Q48 0 72 28z', L.coat, { ex: 0, w: 2.2 }) + sh('M64 26 h20 v5 h-20z', L.coat, { ex: 0, w: 2 }) :
        L.hat === 'nurse' ? sh('M32 16 h32 v10 h-32z', '#ffffff', { ex: 0, w: 2 }) + line('M48 18 v6 M45 21 h6', 2, P.red) : '';
      return K.wrap('0 0 96 120', K.face(L.skin, pose, L.coat) + hair + extra);
    };
  });
  // The Job Board: a notice board on legs.
  A.npc.board = function () { return K.wrap('0 0 40 48', line('M10 30 V46 M30 30 V46', 3) + rect(4, 8, 32, 22, P.orange, { ex: 2, w: 2 }) + rect(8, 11, 10, 8, '#ffffff', { ex: 0, w: 1.5 }) + rect(21, 13, 11, 9, P.lemon, { ex: 0, w: 1.5 }) + line('M10 14 h6 M10 16.5 h5 M23 16 h7 M23 18.5 h5', 1)); };
  // the Skiff post at a town's dock (star-route-boards): a mooring post, a little sail flag, a skiff sign
  A.npc.skiffpost = function () { return K.wrap('0 0 40 48', line('M20 46 V10', 3.4) + sh('M20 10 L34 16 L20 22z', P.aqua, { ex: 0, w: 1.8 }) + rect(6, 26, 28, 12, P.orange, { ex: 2, w: 2 }) + line('M10 32 h20', 1.4) + rect(14, 42, 12, 5, P.stone2, { ex: 0, w: 1.6 })); };
  A.face.skiffpost = function () { return K.wrap('0 0 96 120', line('M48 116 V20', 6) + sh('M48 20 L80 36 L48 52z', P.aqua, { ex: 2 }) + rect(14, 62, 68, 30, P.orange, { ex: 3 }) + sh('M26 78 h44 l-6 8 h-32z', '#ffffff', { ex: 0, w: 2 })); };
  A.face.board = function () { return K.wrap('0 0 96 120', line('M24 70 V118 M72 70 V118', 5) + rect(8, 20, 80, 52, P.orange, { ex: 3 }) + rect(16, 28, 28, 22, '#ffffff', { ex: 0 }) + rect(52, 32, 28, 24, P.lemon, { ex: 0 })); };

  // Town tiles (the ui draws them): sand floor, house walls with roofs, a well.
  A.tileSets = A.tileSets || {};
  A.tileSets.town = { floor: P.sand, floor2: '#f9df9f', wall: P.stone2, wallTop: P.orange, house: '#ffffff', roof: P.pink, well: P.sky, exit: P.lime, door: P.lemon };
  // Inside a house (a town room with look 'inside'): wood floor, cream walls, shelves, beds, tables.
  A.tileSets.inside = { floor: '#f2c98f', floor2: '#ebbd7e', wall: P.stone2, wallTop: P.cream, house: '#ffffff', roof: P.pink, well: P.sky, exit: P.lime, door: P.lemon,
    shelf: P.orange, bed: P.sky, sheet: P.white, table: P.sand2, pipe: P.stone2, fence: P.sand2 };
  A.tileSets.town.pipe = P.stone2; A.tileSets.town.fence = P.sand2; A.tileSets.town.table = P.sand2;
})(typeof window !== 'undefined' ? window : globalThis);
