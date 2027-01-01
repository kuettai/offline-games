// Pip Knights24 walk maps, towns part 1 (data, 15.22 from the walk-maps mock): Low Ferry, Tallowmarket, Copper Steps,
// Ringmoot and Bramblewick. Each town has its own shape, palette (theme id = place id, ui/walk-looks.js) and props.
// A place: { id, name, kind: 'town', w, h, tiles, things, start: [x, y, dir], starts: { stopId: [x, y, dir] },
//   spots: [[x, y, dir]] (where the people of K24UI.talkLines stand) }.
// A house with door: 'shop' | 'inn' opens that tab of the town screen; a house with line: says it. when / gone flags
// hide things (the screen sets 'night' from the phone clock, and the story flags).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./walk.js') : root.RPG;
  var W = RPG.k24WalkMaps, Grid = W.Grid, h = W.hash;
  var P = W.PLACES = W.PLACES || {};
  function town(id, name, G, o) { var p = { id: id, name: name, kind: o.kind || 'town', theme: o.theme || id, w: G.w, h: G.h, tiles: G.rows(), things: o.things, start: o.start, starts: o.starts || {}, spots: o.spots || [] }; P[id] = p; return p; }
  W.town = town;

  // ---- ch1 Low Ferry: one winding river, plank piers, thatch houses on the left bank, the ferry house by the water ----
  (function () {
    var G = Grid(22, 26, '.'), x, y;
    for (y = 0; y < 26; y++) {
      var cx = 16 - y * 0.42, lo = Math.round(cx - 1.6), hi = Math.round(cx + 1.6);
      for (x = lo; x <= hi; x++) G.set(x, y, '~');
      for (x = hi + 1; x < 22; x++) { var v = h(x, y, 7); G.set(x, y, x <= hi + 2 ? (v < 0.6 ? 'r' : '.') : (v < 0.42 ? 'T' : v < 0.55 ? ',' : '.')); }
      if (h(lo - 1, y, 2) < 0.3 && y > 2) G.set(lo - 1, y, 'r');
      G.set(0, y, 'T');
    }
    G.hl(0, 12, 0, 'T').hl(0, 11, 1, 'T').rect(5, 0, 3, 2, '.');
    for (y = 2; y < 26; y++) for (x = 1; x < 10; x++) if (G.get(x, y) === '.' && h(x, y, 5) < 0.12) G.set(x, y, ',');
    G.vl(6, 0, 14, '=').hl(2, 5, 6, '=').hl(6, 9, 7, '=').hl(2, 6, 12, '=').hl(3, 6, 14, '=').vl(3, 14, 23, '=').hl(4, 5, 19, '=');
    G.hl(4, 7, 20, '+').set(1, 21, 'T').set(1, 22, 'T').hl(1, 5, 24, 'T').hl(1, 5, 25, 'T').set(2, 23, ',');
    [[1, 3], [2, 3], [3, 3], [1, 4], [2, 4], [3, 4], [1, 5], [3, 5], [8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5], [11, 5], [8, 6], [10, 6], [11, 6],
      [1, 9], [2, 9], [3, 9], [1, 10], [2, 10], [3, 10], [1, 11], [3, 11], [4, 16], [5, 16], [6, 16], [4, 17], [5, 17], [6, 17], [4, 18], [6, 18]].forEach(function (p) { if (G.get(p[0], p[1]) !== '~') G.set(p[0], p[1], '.'); });
    town('lowferry', 'Low Ferry', G, { start: [6, 2, 'down'], starts: { ferryhouse: [5, 19, 'up'] }, spots: [[7, 14, 'down'], [9, 8, 'left'], [4, 7, 'right'], [5, 13, 'down']], things: [
      { k: 'house', x: 1, y: 3, w: 3, h: 3, d: 1, thatch: true, chimney: true, sign: 'Home', line: 'Your old home. The hearth is cold.' },
      { k: 'house', x: 8, y: 4, w: 4, h: 3, d: 1, thatch: true, roof: '#c99f4c', sign: 'Eel & Oar Inn', signCol: '#4b6b8c', door: 'inn', lit: true },
      { k: 'house', x: 1, y: 9, w: 3, h: 3, d: 1, thatch: true, sign: "Pedlar's hut", signCol: '#5f8a3a', door: 'shop' },
      { k: 'house', x: 4, y: 16, w: 3, h: 3, d: 1, thatch: true, sign: 'Ferry House', signCol: '#b8392c', gone: 'c1_brask', line: 'The ferry house. The rope hums in the wind.' },
      { k: 'house', x: 4, y: 16, w: 3, h: 3, d: 1, burnt: true, when: 'c1_brask' }, { k: 'smoke', x: 5, y: 15, when: 'c1_brask' },
      { k: 'well', x: 8, y: 10 }, { k: 'barrel', x: 7, y: 5 }, { k: 'net', x: 1, y: 14 }, { k: 'net', x: 1, y: 15 }, { k: 'crate', x: 4, y: 11 },
      { k: 'boat', x: 8, y: 20, w: 2, col: '#a86e3c' }, { k: 'fence', x: 7, y: 12, w: 2 }, { k: 'lamp', x: 7, y: 8 }, { k: 'lamp', x: 2, y: 13 },
      { k: 'signpost', x: 4, y: 22, name: 'South: Fen Edge' },
      { k: 'exit', x: 6, y: 0, label: 'Board: Low Ferry', dir: 'up' }] });
  })();

  // ---- ch5 Tallowmarket: salt-white stone, a square grid, one warehouse row, a wide cobble square, three piers ----
  (function () {
    var G = Grid(22, 20, '.');
    G.hl(0, 21, 0, '#').set(10, 0, '=').set(11, 0, '=').rect(0, 5, 22, 9, '=').rect(0, 14, 22, 6, '~');
    G.rect(3, 14, 2, 5, '+').rect(10, 14, 2, 5, '+').rect(17, 14, 2, 5, '+').rect(10, 1, 2, 4, '=').rect(1, 12, 20, 2, '=');
    town('tallowmarket', 'Tallowmarket', G, { start: [10, 10, 'down'], starts: { square: [10, 10, 'down'], guild: [19, 6, 'up'] },
      spots: [[11, 17, 'left'], [8, 12, 'down'], [4, 9, 'down'], [16, 10, 'left']], things: [
        { k: 'house', x: 1, y: 1, w: 4, h: 4, d: 1, roof: '#4b6b8c', sign: 'Salt House', signCol: '#4b6b8c', line: 'Salt in sacks up to the roof.' },
        { k: 'house', x: 6, y: 1, w: 4, h: 4, d: 2, roof: '#5f7f9f', sign: 'Chandler', signCol: '#d8a43a', door: 'shop' },
        { k: 'house', x: 12, y: 1, w: 4, h: 4, d: 1, roof: '#4b6b8c', sign: 'Harbour Inn', signCol: '#b8392c', line: 'Full of sailors. The Guild Hall has rooms.', lit: true },
        { k: 'house', x: 17, y: 1, w: 4, h: 4, d: 2, roof: '#5f7f9f', sign: 'Guild Hall', signCol: '#3b2617', door: 'inn', lit: true },
        { k: 'stall', x: 2, y: 7, w: 2, col: '#e7a93a', goods: '#f6ead0' }, { k: 'stall', x: 6, y: 7, w: 2, col: '#4b6b8c', goods: '#c9d8e0' },
        { k: 'stall', x: 14, y: 7, w: 2, col: '#e7a93a', goods: '#f6ead0' }, { k: 'stall', x: 18, y: 7, w: 2, col: '#b8392c', goods: '#8cc7c6' },
        { k: 'well', x: 10, y: 8 }, { k: 'candles', x: 11, y: 9 }, { k: 'candles', x: 9, y: 9 },
        { k: 'lamp', x: 2, y: 11 }, { k: 'lamp', x: 8, y: 11 }, { k: 'lamp', x: 13, y: 11 }, { k: 'lamp', x: 19, y: 11 },
        { k: 'crate', x: 1, y: 13 }, { k: 'crate', x: 6, y: 13 }, { k: 'barrel', x: 7, y: 13 }, { k: 'crate', x: 15, y: 12 }, { k: 'barrel', x: 20, y: 13 },
        { k: 'boat', x: 5, y: 15, w: 2, mast: true, col: '#4b6b8c' }, { k: 'boat', x: 12, y: 16, w: 3, mast: true, col: '#b8392c' }, { k: 'boat', x: 19, y: 15, w: 2, col: '#a86e3c' },
        { k: 'net', x: 3, y: 18 }, { k: 'gull', x: 7, y: 14 }, { k: 'gull', x: 15, y: 15 }, { k: 'gull', x: 1, y: 16 },
        { k: 'banner', x: 5, y: 4, col: '#3b2617' }, { k: 'banner', x: 16, y: 4, col: '#4b6b8c' },
        { k: 'exit', x: 10, y: 0, label: 'Board: Tallowmarket', dir: 'up' }] });
  })();

  // ---- ch3 Copper Steps: terraces up a hill, one stair per terrace on alternating sides, the crypt glow on top ----
  (function () {
    var G = Grid(20, 24, '.');
    [[3, 10], [9, 4], [15, 15], [20, 8]].forEach(function (c) { G.hl(0, 19, c[0], 'c').set(c[1], c[0], '^'); });
    G.vl(0, 0, 23, 'P').vl(19, 0, 23, 'P').hl(1, 18, 0, 'P').rect(8, 0, 4, 1, '.');
    G.hl(1, 18, 7, '=').hl(1, 18, 13, '=').hl(1, 18, 19, '=').vl(8, 21, 23, '=').hl(1, 18, 2, '=');
    town('coppersteps', 'Copper Steps', G, { start: [8, 21, 'up'], starts: { smithy: [12, 14, 'up'], inn: [3, 8, 'up'] },
      spots: [[15, 12, 'down'], [9, 18, 'down'], [4, 14, 'right'], [11, 2, 'down']], things: [
        { k: 'house', x: 7, y: -1, w: 5, h: 3, d: 2, roof: '#3e4656', wall: '#c9c2b4', sign: 'Old Crypt', signCol: '#5a1f2a', glow: 70, line: 'The crypt door is shut. Folk say it opens after dark, on the fen.' },
        { k: 'grave', x: 3, y: 2 }, { k: 'grave', x: 5, y: 1 }, { k: 'grave', x: 14, y: 2 }, { k: 'grave', x: 16, y: 1 }, { k: 'torch', x: 6, y: 2 }, { k: 'torch', x: 13, y: 2 },
        { k: 'house', x: 2, y: 4, w: 4, h: 3, d: 1, roof: '#c77a45', sign: 'Copper Inn', signCol: '#b8392c', door: 'inn', lit: true },
        { k: 'house', x: 13, y: 4, w: 4, h: 3, d: 2, roof: '#6fa99a', lit: true, line: 'A miner snores inside.' },
        { k: 'house', x: 1, y: 10, w: 3, h: 3, d: 1, roof: '#6fa99a', lit: true, line: 'Washing hangs by the door.' },
        { k: 'house', x: 11, y: 10, w: 4, h: 3, d: 1, roof: '#c77a45', sign: 'Ore stall', signCol: '#3b2617', door: 'shop', lit: true }, { k: 'anvil', x: 16, y: 12 },
        { k: 'house', x: 5, y: 16, w: 3, h: 3, d: 1, roof: '#b5693a', lit: true, line: 'Copper pans shine in the window.' },
        { k: 'house', x: 11, y: 16, w: 4, h: 3, d: 2, roof: '#6fa99a', sign: 'Rope Lift', signCol: '#4b6b8c', line: 'The rope lift runs up to the mine. Not today.' },
        { k: 'lamp', x: 7, y: 8 }, { k: 'lamp', x: 12, y: 8 }, { k: 'lamp', x: 6, y: 14 }, { k: 'lamp', x: 17, y: 14 }, { k: 'lamp', x: 3, y: 18 }, { k: 'lamp', x: 10, y: 18 },
        { k: 'ore', x: 17, y: 8 }, { k: 'cart', x: 1, y: 14 }, { k: 'barrel', x: 18, y: 17 },
        { k: 'npc', x: 7, y: 2, who: 'nightwatch', when: 'night', say: ['The crypt on the fen wakes at night. Something in a red cape walks there.'] },
        { k: 'exit', x: 8, y: 23, label: 'Board: Copper Steps', dir: 'down' }] });
  })();

  // ---- ch2 Ringmoot: the round moot inside the old ring wall; the moot stone in the middle; fen fog ----
  (function () {
    var G = Grid(20, 20, '.'), x, y;
    for (y = 0; y < 20; y++) for (x = 0; x < 20; x++) {
      var d = Math.hypot(x - 9.5, y - 9.5), v = h(x, y, 3);
      if (d > 9.4) G.set(x, y, 'T'); else if (d > 8.2) G.set(x, y, '#'); else if (d < 2.3) G.set(x, y, '='); else if (d > 4.6 && d < 5.7) G.set(x, y, '='); else if (v < 0.06) G.set(x, y, 'x'); else if (v < 0.16) G.set(x, y, ',');
    }
    G.vl(9, 11, 19, '=').vl(10, 11, 19, '=').vl(9, 0, 8, '=').hl(1, 18, 9, '=');
    G.rect(8, 0, 4, 1, 'T').set(9, 0, '=').set(10, 0, '=');
    town('ringmoot', 'Ringmoot', G, { start: [9, 17, 'up'], starts: { gatehouse: [9, 16, 'up'] }, spots: [[7, 9, 'right'], [12, 12, 'left'], [6, 13, 'up'], [13, 6, 'down']], things: [
      { k: 'statue', x: 9, y: 9, name: 'Moot stone' }, { k: 'column', x: 7, y: 11, broken: true }, { k: 'column', x: 12, y: 8, broken: true },
      { k: 'house', x: 3, y: 4, w: 3, h: 3, d: 1, roof: '#5f4584', sign: 'Wall stall', signCol: '#5f4584', door: 'shop' },
      { k: 'house', x: 14, y: 4, w: 3, h: 3, d: 1, roof: '#7d8a5a', line: 'An old tower room. Bats hang from the beams.' },
      { k: 'house', x: 14, y: 12, w: 3, h: 3, d: 1, roof: '#5f4584', sign: 'Gatehouse', signCol: '#7d8a5a', door: 'inn', lit: true },
      { k: 'tent', x: 3, y: 13, w: 2, col: '#b3ab9e' }, { k: 'ember', x: 5, y: 14 },
      { k: 'banner', x: 8, y: 3, col: '#5f4584' }, { k: 'banner', x: 11, y: 3, col: '#7d8a5a' }, { k: 'lamp', x: 8, y: 15 }, { k: 'lamp', x: 11, y: 15 },
      { k: 'signpost', x: 11, y: 17, name: 'The old table seated twenty-four.' },
      { k: 'exit', x: 9, y: 19, label: 'Board: Ringmoot', dir: 'down' }, { k: 'exit', x: 10, y: 0, label: 'Board: Ringmoot', dir: 'up' }] });
  })();

  // ---- ch4 Bramblewick: the beekeepers' hedge village. Hedge walls make comb cells; a hive in every yard ----
  (function () {
    var G = Grid(20, 20, '.'), x, y;
    for (y = 0; y < 20; y++) for (x = 0; x < 20; x++) if (h(x, y, 9) < 0.12) G.set(x, y, ',');
    // three rows of comb cells, each a hedge ring with a gap toward the lane
    [[1, 1], [7, 1], [13, 1], [4, 7], [10, 7], [1, 13], [7, 13], [13, 13]].forEach(function (c, i) {
      G.hl(c[0], c[0] + 5, c[1], 'H').hl(c[0], c[0] + 5, c[1] + 4, 'H').vl(c[0], c[1], c[1] + 4, 'H').vl(c[0] + 5, c[1], c[1] + 4, 'H');
      G.rect(c[0] + 1, c[1] + 1, 4, 3, ','); G.set(c[0] + 2 + (i % 2), c[1] + 4, '=');
    });
    G.hl(0, 19, 6, '=').hl(0, 19, 12, '=').vl(9, 12, 19, '=').vl(3, 6, 12, '=').vl(16, 6, 12, '=').set(9, 5, '=');
    town('bramblewick', 'Bramblewick', G, { start: [9, 18, 'up'], spots: [[3, 9, 'right'], [12, 11, 'left'], [9, 6, 'down'], [15, 6, 'down']], things: [
      { k: 'house', x: 8, y: 1, w: 3, h: 3, d: 1, roof: '#d8a43a', thatch: true, sign: 'Hive house', signCol: '#8f5806', door: 'inn', lit: true },
      { k: 'house', x: 5, y: 8, w: 3, h: 2, d: 1, roof: '#f0c24a', thatch: true, sign: 'Honey cell', signCol: '#5d8a3c', door: 'shop' },
      { k: 'house', x: 14, y: 1, w: 3, h: 3, d: 1, roof: '#c99f4c', thatch: true, line: 'Wax and smoke. Someone hums inside.' },
      { k: 'house', x: 2, y: 14, w: 3, h: 2, d: 1, roof: '#c99f4c', thatch: true, line: 'Jars of honey line the sill.' },
      { k: 'hive', x: 3, y: 2 }, { k: 'hive', x: 4, y: 3 }, { k: 'hive', x: 11, y: 9 }, { k: 'hive', x: 13, y: 8 }, { k: 'hive', x: 9, y: 15 }, { k: 'hive', x: 15, y: 15 }, { k: 'hive', x: 16, y: 14 },
      { k: 'flowerbox', x: 6, y: 16 }, { k: 'flowerbox', x: 17, y: 3 }, { k: 'hay', x: 12, y: 15 }, { k: 'lamp', x: 8, y: 12 }, { k: 'lamp', x: 10, y: 6 },
      { k: 'signpost', x: 10, y: 17, name: 'Mind the bees. Walk slow.' },
      { k: 'exit', x: 9, y: 19, label: 'Board: Bramblewick', dir: 'down' }] });
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
