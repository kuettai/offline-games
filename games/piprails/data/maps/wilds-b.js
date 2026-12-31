// Pip Rails: Pebble Wilds B, the night map of Pebble Wilds (v1.212.0). Tables only; the rest (districts, names, rule) is
// Pebble Wilds's (data/maps/wilds.js). Drafted by tools/piprails-mapb.js (seed 7, draft 14): the landmarks, starts, shapes and flyovers moved.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-starts.js): blue 4,2 -> 6,3, orange 0,3 -> 2,2, purple 6,7 -> 6,10 (the set with the smallest pencil spread in the sim, tools/piprails-startpick.js).
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 5 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 7,0 b<->2,7 k; W 6,7 w<->5,0 k; G 0,3 k->1,3; G 6,4 b->6,5; G 6,7 k->6,6.
(function (root) {
  'use strict';
  var M = {
    id: 'wildsb', base: 'wilds', ver: 3, name: 'Pebble Wilds B', night: true,
    bands: [110, 130, 150, 170, 190],   // tuned by sim: bot mean 163 (A 157)
    shapes: [
      'b-dwMwdk',
      '-dw--k--',
      '-Mb-b--b',
      '-kkM--wM',
      '-b-bwd-k',
      '-d-##-b.',
      '-Mk##-k.',
      'd-b--k-M',
      'wd-kwk--',
      'd--w-w--',
      '-wb--dd-',
      'd-kMwbMb'
    ],
    diagonals: [
      'x//\\..x',
      'x\\/.\\\\x',
      'x.xxx\\O',
      '/x/xx.\\',
      '\\x/\\Ox/',
      '.\\x.x\\\\',
      '\\x.x/xx',
      'Oxx/x./',
      '\\.\\O.x.',
      '\\...x\\/',
      'xxxxx.x'
    ],
    flyPoints: [[2,4],[4,3],[3,1],[4,7]],
    landmarks: [
      { c: 1, r: 2, id: 'a1', name: 'Arena 1: Pebble' },
      { c: 4, r: 0, id: 'a2', name: 'Arena 2: Fern' },
      { c: 7, r: 3, id: 'a3', name: 'Arena 3: Sun' },
      { c: 7, r: 7, id: 'a4', name: 'Arena 4: Thistle' },
      { c: 6, r: 11, id: 'a5', name: 'Arena 5: Coral' },
      { c: 3, r: 11, id: 'a6', name: 'Arena 6: Sand' },
      { c: 1, r: 6, id: 'a7', name: 'Arena 7: Mist' },
      { c: 3, r: 3, id: 'a8', name: 'Arena 8: Dew' }
    ],
    starts: { blue: [6, 3], green: [2, 10], orange: [2, 2], purple: [6, 10] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
