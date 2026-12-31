// Pip Ember & Ribbon art (shared by every chapter): route-map place icons, dungeon and town tile colours, element
// colours, the Job Board, and the look's painting helpers (A.paint: stepped dusk sky, low sun, sea, far ruin) that each
// chapter's art/chN/places.js uses for its backdrops. RPG 2 look (look/REPORT.md): dusk bands, old-kingdom stone.
// RPGRibbonArt.place[kind]() -> inner SVG for a 60x60 badge. Palette (closed): kit names (graded by art/theme.js) + LOOK.X.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  ['place', 'bg', 'npc', 'face', 'mapBg', 'mapDeco', 'tileSets'].forEach(function (k) { A[k] = A[k] || {}; });
  var X = (root.RPG2Look && root.RPG2Look.X) || { dusk1: '#f6c9a0', dusk2: '#eea48f', dusk3: '#c98aa6', dusk4: '#8e78ad', sea: '#5f93a8',
    sea2: '#477d93', ember: '#ff7a3c', glow: '#ffb46b', velvet: '#9b2f4a', velvet2: '#6e1f38', gold: '#e3a93f', parch: '#f7ead6', leaf: '#6f8a43' };
  A.X = X;
  A.placeFill = { town: P.lemon, scene: P.pink, fight: P.cream, chest: P.orange, trader: P.lemon, camp: P.mint, trap: P.stone,
    spot: P.sky, dungeon: P.violet, boss: P.white, unknown: P.white, replay: P.lime, event: P.peri };
  A.place.town = function () { return sh('M16 30 L30 14 L44 30z', P.red, { ex: 2 }) + rect(18, 30, 24, 14, P.cream, { ex: 2 }) + rect(27, 34, 6, 10, P.stone2, { ex: 0, w: 2 }); };
  A.place.scene = function () { return sh('M16 20 h28 v16 h-14 l-6 6 v-6 h-8z', P.white, { ex: 2 }) + line('M21 26 h18 M21 31 h12', 2); };
  A.place.fight = function () { return sh('M20 42 L38 18 l4 2 L24 44z', P.white, { ex: 2 }) + sh('M18 38 l6 6 l-4 2 l-4 -4z', P.lemon, { ex: 0, w: 2 }); };
  A.place.chest = function () { return rect(17, 26, 26, 16, P.orange, { ex: 2 }) + sh('M17 26 Q30 14 43 26z', P.orange, { ex: 0 }) + rect(27, 28, 6, 6, P.lemon, { ex: 0, w: 2 }); };
  A.place.trader = function () { return rect(18, 26, 24, 18, P.cream, { ex: 2 }) + sh('M15 26 h30 l-3 -8 h-24z', P.aqua, { ex: 0 }) + rect(26, 32, 8, 12, P.lemon, { ex: 0, w: 2 }); };
  A.place.camp = function () { return sh('M16 42 L30 18 L44 42z', P.lemon, { ex: 2 }) + sh('M26 42 L30 32 L34 42z', N, { ex: 0 }); };
  A.place.trap = function () { return sh('M16 42 L22 30 L28 38 L34 26 L44 42z', P.sand2, { ex: 2 }); };
  A.place.spot = function () { return circ(30, 30, 9, P.lemon, { ex: 2 }) + line('M30 14 v-4 M30 50 v-4 M14 30 h-4 M50 30 h-4', 2.4); };
  A.place.dungeon = function () { return sh('M16 44 L16 30 Q30 10 44 30 L44 44z', P.stone2, { ex: 2 }) + sh('M24 44 L24 34 Q30 26 36 34 L36 44z', N, { ex: 0 }); };
  A.place.boss = function () { return sh('M16 40 L18 20 L25 28 L30 16 L35 28 L42 20 L44 40z', P.pink, { ex: 2 }) + circ(25, 34, 2.4, N, { ex: 0 }) + circ(35, 34, 2.4, N, { ex: 0 }); };
  A.place.replay = function () { return circ(30, 30, 12, P.lime, { ex: 2 }) + line('M24 28 a7 7 0 0 1 12 -3 M36 32 a7 7 0 0 1 -12 3', 2.4); };
  A.place.unknown = function () { return ''; };
  A.place.event = function () { return sh('M14 22 h20 v14 h-10 l-5 5 v-5 h-5z', P.white, { ex: 2 }) + sh('M30 16 h16 v12 h-4 v4 l-4 -4 h-8z', P.lemon, { ex: 2 }); };
  // Fight effect colours by element (ui/fight-anim.js). Weapon kinds borrow a colour too (Knot cut sparks).
  A.elColors = { ember: X.ember, gale: P.aqua, frost: P.sky, sword: P.stone, fan: P.pink, shield: P.lemon, drum: P.orange };
  // Dungeon tile colours: old-kingdom stone.
  A.tiles = { floor: P.stone, floor2: '#cdb6a0', wall: P.stone2, wallTop: P.violet, gate: P.orange, crack: '#8f7767', exit: P.lime, door: P.lemon };
  // Town tiles: a mill village (cobbles, cream walls, red-brown roofs) and inside a house.
  A.tileSets.village = { floor: '#e8d2b0', floor2: '#dfc59f', wall: P.stone2, wallTop: P.lime, house: P.cream, roof: P.red, well: P.sky, exit: P.lime,
    door: P.lemon, pipe: P.stone2, fence: P.sand2, table: P.sand2 };
  A.tileSets.inside = { floor: '#e0b78a', floor2: '#d6a97c', wall: P.stone2, wallTop: P.cream, house: P.cream, roof: P.red, well: P.sky, exit: P.lime, door: P.lemon,
    shelf: P.orange, bed: P.aqua, sheet: P.white, table: P.sand2, pipe: P.stone2, fence: P.sand2 };
  // The Job Board: a notice board on legs.
  A.npc.board = function () { return K.wrap('0 0 40 48', line('M10 30 V46 M30 30 V46', 3) + rect(4, 8, 32, 22, P.sand2, { ex: 2, w: 2 }) + rect(8, 11, 10, 8, P.white, { ex: 0, w: 1.5 }) + rect(21, 13, 11, 9, P.lemon, { ex: 0, w: 1.5 })); };
  A.face.board = function () { return K.wrap('0 0 96 120', line('M24 70 V118 M72 70 V118', 5) + rect(8, 20, 80, 52, P.sand2, { ex: 3 }) + rect(16, 28, 28, 22, P.white, { ex: 0 }) + rect(52, 32, 28, 24, P.lemon, { ex: 0 })); };
  // Painting helpers (the look's rpg2-bg.js, trimmed): stepped sky, low sun, sea with glints, a far broken tower.
  var DUSK = [X.dusk1, X.dusk2, X.dusk3, X.dusk4];
  function sky(w, h, set) {
    set = set || DUSK;
    var s = '<rect width="' + w + '" height="' + h + '" fill="' + set[3] + '"/>';
    for (var i = 2; i >= 0; i--) {
      var y = h * [0.72, 0.46, 0.2][i], d = 'M-10 ' + y.toFixed(0);
      for (var x = 0; x <= w + 20; x += 140) d += ' Q' + (x + 35) + ' ' + (y - 5).toFixed(0) + ' ' + (x + 70) + ' ' + y.toFixed(0) + ' T' + (x + 140) + ' ' + y.toFixed(0);
      s += '<path d="' + d + ' V' + (h + 10) + ' H-10z" fill="' + set[i] + '"/>';
    }
    return s;
  }
  function sun(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r * 2 + '" fill="' + X.glow + '" opacity=".3"/>' + circ(x, y, r, '#ffd08a', { ex: 0, w: 1.6 }) +
      '<path d="M' + (x - r * 1.8) + ' ' + (y - r * 0.35) + ' h' + r * 2.6 + '" stroke="' + X.dusk2 + '" stroke-width="5" stroke-linecap="round"/>';
  }
  function ruin(x, y, k) {
    var t = function (a, b) { return (x + a * k).toFixed(1) + ' ' + (y + b * k).toFixed(1); };
    return '<path d="M' + t(-30, 0) + ' Q' + t(-20, -16) + ' ' + t(-8, -14) + ' L' + t(-8, -70) + ' L' + t(-2, -66) + ' L' + t(2, -76) + ' L' + t(8, -68) + ' L' + t(12, -72) + ' L' + t(12, -14) +
      ' Q' + t(24, -18) + ' ' + t(34, 0) + 'Z" fill="' + X.dusk4 + '" opacity=".85"/><path d="M' + t(0, -50) + ' h' + 5 * k + ' v' + 8 * k + ' h' + -5 * k + 'z" fill="' + X.glow + '" opacity=".9"/>';
  }
  function hills(w, y, col, amp) { return '<path d="M-10 ' + y + ' Q' + w * 0.25 + ' ' + (y - amp) + ' ' + w * 0.5 + ' ' + y + ' T' + (w + 10) + ' ' + (y - amp / 2) + ' V400 H-10z" fill="' + col + '"/>'; }
  function story(s) { return K.wrap('0 0 390 300', s, 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"'); }
  function stage(s) { return K.wrap('0 0 390 330', s + '<rect y="230" width="390" height="100" fill="' + P.stone + '"/>' + line('M0 230 H390', 2), 'aria-hidden="true" preserveAspectRatio="none"'); }
  // A ground band from y0 up to a wavy edge at y1 (route maps), as Star's mapBand, in the look's soft line.
  function band(W, y0, y1, a, fill) {
    var edge = 'M' + -W + ' ' + y1 + ' Q' + (-W + W / 6) + ' ' + (y1 - a) + ' ' + (-W + W / 3) + ' ' + y1;
    for (var k = 2; k <= 9; k++) edge += ' T' + Math.round(-W + k * W / 3) + ' ' + y1;
    return '<path d="' + edge + ' V' + y0 + ' H' + -W + 'z" fill="' + fill + '"/>' + line(edge, 1.4, '#c9a98c');
  }
  A.paint = { sky: sky, sun: sun, ruin: ruin, hills: hills, story: story, stage: stage, band: band, DUSK: DUSK };
})(typeof window !== 'undefined' ? window : globalThis);
