// Pip Rails: Pebble Wilds B, the night map of Pebble Wilds (v1.212.0). Tables only; the rest (districts, names, rule) is
// Pebble Wilds's (data/maps/wilds.js). Drafted by tools/piprails-mapb.js (seed 7, draft 14): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: 'wildsb', base: 'wilds', ver: 1, name: 'Pebble Wilds B', night: true,
    bands: [110, 130, 150, 170, 190],   // tuned by sim: bot mean 163 (A 157)
    shapes: [
      'b-dwMkdb',
      '-dw--k--',
      '-Mb-b--b',
      'k-kM--wM',
      '-b-bwdbk',
      '-d-##--.',
      '-Mk##--.',
      'd-k--kwM',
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
    starts: { blue: [4,2], green: [2,10], orange: [0,3], purple: [6,7] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
