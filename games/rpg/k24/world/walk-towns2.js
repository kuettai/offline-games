// Pip Knights24 walk maps, towns part 2 (data, 15.22): Reedwick, Millwhistle Downs, Fen Causeway, Mine Road, the
// Ringmoot castle yard and the three ruins (the fallen places of world/night.js D.gone). Same shape as walk-towns.js.
// The castle yard's plots are filled at run time from the castle state (ui/walk.js): a built room is a house with its
// door, a rubble plot says who is needed, and before Ringmoot is won back the yard is a camp in the fog.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./walk-towns.js') : root.RPG;
  var W = RPG.k24WalkMaps, Grid = W.Grid, h = W.hash, town = W.town;

  // ---- ch3 Reedwick: huts on stilts over the fen, plank walks between them ----
  (function () {
    var G = Grid(20, 20, '~'), x, y;
    G.rect(0, 17, 20, 3, '.').rect(8, 15, 4, 2, '.');
    for (x = 0; x < 20; x++) if (h(x, 16, 4) < 0.5) G.set(x, 16, 'r');
    for (y = 0; y < 17; y++) for (x = 0; x < 20; x++) if (h(x, y, 8) < 0.07) G.set(x, y, 'r');
    G.vl(9, 2, 16, '+').vl(10, 2, 16, '+').hl(2, 17, 5, '+').hl(3, 16, 11, '+').vl(3, 5, 11, '+').vl(16, 5, 11, '+')
      .vl(2, 4, 5, '+').vl(6, 10, 11, '+').vl(14, 10, 11, '+').vl(15, 3, 5, '+').vl(2, 11, 16, '+').hl(2, 6, 14, '+');
    town('reedwick', 'Reedwick', G, { start: [9, 18, 'up'], spots: [[10, 8, 'left'], [4, 11, 'right'], [14, 5, 'down'], [4, 14, 'right']], things: [
      { k: 'house', x: 1, y: 1, w: 3, h: 3, d: 1, thatch: true, stilts: true, sign: 'Net hut', signCol: '#6e5029', line: 'Nets dry on the rail. The smell of eel.' },
      { k: 'house', x: 5, y: 7, w: 3, h: 3, d: 1, thatch: true, stilts: true, roof: '#8a6a42', sign: 'Trade hut', signCol: '#1f3340', door: 'shop' },
      { k: 'house', x: 13, y: 7, w: 3, h: 3, d: 1, thatch: true, stilts: true, sign: 'Sleep hut', signCol: '#6e5029', door: 'inn', lit: true },
      { k: 'house', x: 15, y: 1, w: 3, h: 2, d: 0, thatch: true, stilts: true, roof: '#8a6a42', line: 'A hut on long legs. The ladder is up.' },
      { k: 'boat', x: 5, y: 3, w: 2, col: '#8a6a42' }, { k: 'boat', x: 12, y: 13, w: 2, col: '#6e5029' }, { k: 'lily', x: 7, y: 13 }, { k: 'lily', x: 17, y: 13 }, { k: 'lily', x: 1, y: 8 }, { k: 'lily', x: 12, y: 3 },
      { k: 'lamp', x: 10, y: 2 }, { k: 'lamp', x: 11, y: 15 }, { k: 'net', x: 14, y: 17 }, { k: 'crate', x: 17, y: 18 }, { k: 'barrel', x: 16, y: 18 },
      { k: 'exit', x: 9, y: 19, label: 'Board: Fen Causeway', dir: 'down' }] });
  })();

  // ---- ch4 Millwhistle Downs: open rolling downs, windmills on the rise, fields in strips ----
  (function () {
    var G = Grid(22, 20, '.'), x, y;
    for (y = 0; y < 20; y++) for (x = 0; x < 22; x++) { var v = h(x, y, 6); if (v < 0.1) G.set(x, y, ','); }
    G.rect(1, 12, 7, 6, 'f').rect(14, 12, 7, 6, 'f').rect(1, 1, 5, 3, 'f');
    G.hl(0, 21, 10, '=').vl(10, 0, 19, '=').vl(11, 0, 19, '=').hl(4, 10, 5, '=').hl(11, 18, 7, '=');
    G.set(0, 0, 'T').set(21, 0, 'T').set(21, 1, 'T').set(0, 19, 'T').set(21, 19, 'T');
    town('milldowns', 'Millwhistle Downs', G, { start: [10, 18, 'up'], starts: { millgate: [10, 11, 'up'] }, spots: [[8, 9, 'right'], [13, 9, 'left'], [13, 6, 'down'], [8, 14, 'right']], things: [
      { k: 'mill', x: 3, y: 5, w: 3, h: 4, sails: '#fffcf4' }, { k: 'mill', x: 15, y: 2, w: 3, h: 4, sails: '#f4e3b0' },
      { k: 'house', x: 6, y: 6, w: 3, h: 3, d: 1, roof: '#3f6e9e', sign: 'Flour store', signCol: '#3f6e9e', door: 'shop' },
      { k: 'house', x: 13, y: 3, w: 2, h: 3, d: 1, roof: '#d9bb55', sign: 'Mill loft', signCol: '#8fb86a', door: 'inn', lit: true },
      { k: 'house', x: 17, y: 8, w: 3, h: 2, d: 1, roof: '#3f6e9e', line: "The miller's yard. Sacks stacked to the eaves." },
      { k: 'hay', x: 8, y: 12 }, { k: 'hay', x: 13, y: 12 }, { k: 'hay', x: 20, y: 11 }, { k: 'fence', x: 1, y: 11, w: 7 }, { k: 'fence', x: 14, y: 11, w: 7 },
      { k: 'cart', x: 12, y: 15 }, { k: 'barrel', x: 9, y: 4 }, { k: 'lamp', x: 9, y: 11 }, { k: 'lamp', x: 12, y: 9 }, { k: 'gull', x: 6, y: 2 },
      { k: 'signpost', x: 12, y: 17, name: 'East: the Smoke Hives' },
      { k: 'exit', x: 10, y: 19, label: 'Board: Millwhistle Downs', dir: 'down' }] });
  })();

  // ---- ch3 Fen Causeway: one long raised road over the water, the taken Clasp tents along it ----
  (function () {
    var G = Grid(14, 26, '~'), y;
    G.rect(4, 0, 6, 26, '.').rect(6, 0, 2, 26, '=');
    for (y = 0; y < 26; y++) { if (h(3, y, 2) < 0.6) G.set(3, y, 'r'); if (h(10, y, 2) < 0.6) G.set(10, y, 'r'); }
    G.rect(1, 9, 3, 4, '.').rect(10, 16, 3, 4, '.').hl(3, 3, 10, '=').hl(10, 10, 17, '=');
    town('fencauseway', 'Fen Causeway', G, { start: [6, 24, 'up'], spots: [[7, 8, 'left'], [6, 14, 'right'], [9, 18, 'left'], [5, 20, 'right']], things: [
      { k: 'tent', x: 4, y: 3, w: 2, col: '#c9bc92' }, { k: 'tent', x: 8, y: 6, w: 2, col: '#6b7150' }, { k: 'tent', x: 4, y: 14, w: 2, col: '#c9bc92' }, { k: 'tent', x: 8, y: 20, w: 2, col: '#6b7150' },
      { k: 'house', x: 1, y: 9, w: 3, h: 3, d: 1, roof: '#7d3b2a', sign: 'Outpost Store', signCol: '#7d3b2a', door: 'shop' },
      { k: 'house', x: 10, y: 16, w: 3, h: 3, d: 1, roof: '#6b7150', sign: 'Outpost Tents', signCol: '#7d3b2a', door: 'inn', lit: true },
      { k: 'ember', x: 7, y: 11 }, { k: 'banner', x: 5, y: 1, col: '#7d3b2a' }, { k: 'banner', x: 8, y: 1, col: '#6b7150' }, { k: 'crate', x: 9, y: 9 }, { k: 'crate', x: 4, y: 17 }, { k: 'barrel', x: 9, y: 14 },
      { k: 'brazier', x: 5, y: 7 }, { k: 'brazier', x: 8, y: 17 }, { k: 'lily', x: 1, y: 5 }, { k: 'lily', x: 12, y: 8 }, { k: 'lily', x: 1, y: 20 },
      { k: 'exit', x: 6, y: 25, label: 'Board: Fen Causeway', dir: 'down' }, { k: 'exit', x: 7, y: 0, label: 'Board: Fen Causeway', dir: 'up' }] });
  })();

  // ---- ch6 Mine Road: a cart rail winding between rock walls, the miners' huts by the lamps ----
  (function () {
    var G = Grid(20, 22, '.'), x, y;
    for (y = 0; y < 22; y++) for (x = 0; x < 20; x++) { var v = h(x, y, 5); if (x < 2 || x > 17) G.set(x, y, 'c'); else if (v < 0.08) G.set(x, y, 'o'); }
    var rx = 4; for (y = 0; y < 22; y++) { rx = y < 6 ? 4 : y < 12 ? 4 + (y - 6) * 1.6 : y < 16 ? 14 : 14 - (y - 16) * 1.5; G.set(Math.round(rx), y, ':'); G.set(Math.round(rx) + 1, y, '='); }
    G.hl(5, 14, 6, ':').hl(5, 14, 16, ':').rect(2, 0, 16, 1, 'c').set(4, 0, ':').set(5, 0, '=').rect(3, 14, 3, 1, '.');
    town('mineroad', 'Mine Road', G, { start: [6, 20, 'up'], spots: [[7, 9, 'right'], [12, 12, 'left'], [5, 17, 'right'], [13, 5, 'down']], things: [
      { k: 'house', x: 7, y: 2, w: 3, h: 3, d: 1, roof: '#5a4a3a', sign: "Miners' Shop", signCol: '#a8540f', door: 'shop' },
      { k: 'house', x: 12, y: 8, w: 4, h: 3, d: 1, roof: '#8d8780', sign: "Miners' bunks", signCol: '#5a4a3a', door: 'inn', lit: true },
      { k: 'house', x: 3, y: 12, w: 3, h: 2, d: 1, roof: '#5a4a3a', line: 'The lamp room. Rows of hooks, most empty.' },
      { k: 'cart', x: 14, y: 14 }, { k: 'cart', x: 4, y: 3 }, { k: 'ore', x: 16, y: 4 }, { k: 'ore', x: 2, y: 18 }, { k: 'crate', x: 11, y: 3 }, { k: 'barrel', x: 16, y: 11 },
      { k: 'lamp', x: 6, y: 8 }, { k: 'lamp', x: 11, y: 12 }, { k: 'lamp', x: 8, y: 17 }, { k: 'lamp', x: 15, y: 18 }, { k: 'pillar', x: 3, y: 7 }, { k: 'pillar', x: 16, y: 16 },
      { k: 'signpost', x: 10, y: 19, name: 'North: the Bind Mines' },
      { k: 'exit', x: 6, y: 21, label: 'Board: Mine Road', dir: 'down' }] });
  })();

  // ---- Ringmoot castle yard: a cross plaza inside the walls; each room a plot (filled at run time) ----
  (function () {
    var G = Grid(22, 22, '.'), x, y;
    G.rect(0, 0, 22, 2, '#').vl(0, 0, 21, '#').vl(21, 0, 21, '#').rect(0, 20, 22, 2, '#').rect(10, 20, 2, 2, '=');
    G.hl(1, 20, 6, '=').hl(1, 20, 11, '=').hl(1, 20, 17, '=').rect(10, 6, 2, 14, '=');
    for (y = 2; y < 20; y++) for (x = 1; x < 21; x++) if (G.get(x, y) === '.' && h(x, y, 4) < 0.08) G.set(x, y, ',');
    // plot: [room, x, y, w, h, door col, roof]
    W.CASTLE_PLOTS = [['roundoak', 8, 2, 6, 4, 2, '#b8392c'], ['smithy', 2, 3, 4, 3, 1, '#4b6b8c'], ['runehall', 16, 3, 4, 3, 1, '#5f8a3a'],
      ['library', 2, 8, 4, 3, 1, '#b8392c'], ['warroom', 16, 8, 4, 3, 1, '#4b6b8c'], ['inn', 2, 14, 4, 3, 1, '#5f8a3a'], ['kitchen', 6, 13, 3, 3, 1, '#b8392c'],
      ['market', 13, 13, 3, 3, 1, '#4b6b8c'], ['farm', 6, 7, 3, 3, 1, '#5f8a3a'], ['storeroom', 13, 7, 3, 3, 1, '#b8392c'], ['stables', 17, 13, 3, 3, 1, '#4b6b8c'], ['docks', 17, 17, 3, 2, 1, '#5f8a3a']];
    town('castle', 'Ringmoot castle', G, { kind: 'castle', start: [10, 18, 'up'], spots: [[9, 12, 'right'], [12, 18, 'left'], [4, 12, 'down'], [15, 12, 'down']], things: [
      { k: 'banner', x: 7, y: 5, col: '#b8392c' }, { k: 'banner', x: 14, y: 5, col: '#4b6b8c' }, { k: 'banner', x: 7, y: 18, col: '#5f8a3a' }, { k: 'banner', x: 14, y: 18, col: '#b8392c' },
      { k: 'well', x: 12, y: 9 }, { k: 'bench', x: 9, y: 16 }, { k: 'flowerbox', x: 8, y: 12 },
      { k: 'exit', x: 10, y: 21, label: 'Board: Ringmoot', dir: 'down' }] });
  })();

  // ---- ruins (D.gone): each fallen place as it is after the fall, with its sign ----
  // Low Ferry's ferry house after the Clasp patrol: the river bank lot, ash and a sunk boat
  (function () {
    var G = Grid(14, 14, '.'), x, y;
    for (y = 0; y < 14; y++) { var cx = 10 - y * 0.3; for (x = Math.round(cx); x < Math.round(cx) + 3; x++) G.set(x, y, '~'); for (x = Math.round(cx) + 3; x < 14; x++) G.set(x, y, h(x, y) < 0.5 ? 'r' : '.'); }
    G.hl(0, 6, 0, 'T').vl(0, 0, 13, 'T').hl(0, 6, 13, 'T').set(4, 13, '=').vl(4, 8, 12, '=').hl(5, 8, 9, '+');
    town('ruin_lowferry', 'Ferry House ruin', G, { kind: 'ruin', theme: 'ruin_lowferry', start: [4, 11, 'up'], spots: [[2, 9, 'right']], things: [
      { k: 'house', x: 2, y: 3, w: 4, h: 3, d: 1, burnt: true }, { k: 'smoke', x: 3, y: 2 }, { k: 'smoke', x: 5, y: 3 },
      { k: 'ember', x: 6, y: 7 }, { k: 'ember', x: 2, y: 7 }, { k: 'fence', x: 1, y: 8, w: 2, burnt: true }, { k: 'boat', x: 8, y: 11, w: 2, col: '#5a4a40' },
      { k: 'signpost', x: 5, y: 10, burnt: true, gone: 'f_lowferry_burnt', name: 'Burnt. Someone will build it again.' },
      { k: 'exit', x: 4, y: 13, label: 'Board: Low Ferry', dir: 'down' }] });
  })();
  // Bramblewick after the fire: a ring road round a dry well, burned houses, one ember orange
  (function () {
    var G = Grid(20, 20, '.'), x, y;
    for (y = 0; y < 20; y++) for (x = 0; x < 20; x++) { var d = Math.hypot(x - 10, y - 10), v = h(x, y, 9); if (d >= 5 && d < 6.1) G.set(x, y, '='); else if (d > 8.2 && v < 0.35) G.set(x, y, 'T'); else if (v < 0.1) G.set(x, y, ','); }
    G.vl(10, 0, 4, '=').vl(10, 16, 19, '=').rect(8, 0, 5, 2, 'x').set(10, 2, '=').set(10, 3, '=');
    G.rect(3, 3, 3, 3, '.').rect(14, 3, 3, 3, '.').rect(2, 12, 3, 3, '.').rect(16, 12, 3, 3, '.');
    town('ruin_bramblewick', 'Bramblewick ruin', G, { kind: 'ruin', theme: 'ruin_bramblewick', start: [10, 17, 'up'], spots: [[9, 12, 'down']], things: [
      { k: 'house', x: 3, y: 3, w: 3, h: 3, burnt: true }, { k: 'house', x: 14, y: 3, w: 3, h: 3, burnt: true },
      { k: 'house', x: 2, y: 12, w: 3, h: 3, burnt: true }, { k: 'house', x: 16, y: 12, w: 3, h: 3, burnt: true },
      { k: 'well', x: 10, y: 10, dry: true }, { k: 'smoke', x: 4, y: 3 }, { k: 'smoke', x: 17, y: 12 },
      { k: 'ember', x: 7, y: 7 }, { k: 'ember', x: 13, y: 13 }, { k: 'ember', x: 6, y: 14 }, { k: 'ember', x: 14, y: 7 },
      { k: 'fence', x: 12, y: 16, w: 3, burnt: true }, { k: 'fence', x: 1, y: 8, w: 2, burnt: true }, { k: 'hay', x: 13, y: 9 }, { k: 'hay', x: 7, y: 11 },
      { k: 'signpost', x: 11, y: 3, burnt: true, name: 'Bramblewick burned. Bee took what hives she could to the Smoke Hives.' },
      { k: 'exit', x: 10, y: 19, label: 'Board: Bramblewick', dir: 'down' }] });
  })();
  // Reedwick after the siege: stilts snapped, huts in the water, the plank walk broken
  (function () {
    var G = Grid(18, 16, '~'), x, y;
    G.rect(0, 13, 18, 3, '.').vl(8, 4, 12, '+').vl(9, 4, 12, '+').hl(3, 14, 8, '+').set(6, 8, '~').set(12, 8, '~').set(8, 6, '~');
    for (x = 0; x < 18; x++) if (h(x, 12, 4) < 0.5) G.set(x, 12, 'r');
    for (y = 0; y < 12; y++) for (x = 0; x < 18; x++) if (G.get(x, y) === '~' && h(x, y, 3) < 0.08) G.set(x, y, 'x');
    G.set(8, 12, '+').set(9, 12, '+');
    town('ruin_reedwick', 'Reedwick ruin', G, { kind: 'ruin', theme: 'ruin_reedwick', start: [8, 14, 'up'], spots: [[7, 8, 'left']], things: [
      { k: 'house', x: 2, y: 4, w: 3, h: 3, burnt: true, stilts: true }, { k: 'house', x: 13, y: 3, w: 3, h: 3, burnt: true, stilts: true },
      { k: 'boat', x: 5, y: 10, w: 2, col: '#5a4a40' }, { k: 'smoke', x: 14, y: 2 }, { k: 'net', x: 11, y: 9 }, { k: 'lily', x: 4, y: 9 },
      { k: 'signpost', x: 7, y: 13, burnt: true, name: 'Reedwick fell in the siege. The pedlar trades at the Copper Inn now.' },
      { k: 'exit', x: 8, y: 15, label: 'Board: Fen Causeway', dir: 'down' }] });
  })();
  // which ruin map a fallen place walks in
  W.RUIN_OF = { lowferry: 'ruin_lowferry', bramblewick: 'ruin_bramblewick', reedwick: 'ruin_reedwick' };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
