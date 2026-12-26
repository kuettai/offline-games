// Pip Rails: Sundered Shores B, the night map of Sundered Shores (v1.212.0). Tables only; the rest (districts, names, rule) is
// Sundered Shores's (data/maps/shores.js). Drafted by tools/piprails-mapb.js (seed 7, draft 12): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: 'shoresb', base: 'shores', ver: 1, name: 'Sundered Shores B', night: true,
    bands: [95, 115, 135, 155, 175],   // as A: bot mean 149 (A 149)
    shapes: [
      'w--M-dMw',
      'b-wb--k-',
      '-w--kbb-',
      'bk-d--d-',
      'M-d-wkbM',
      '.-d##-b-',
      '.-w##kdM',
      'Mw--k---',
      '-d-w-bd-',
      '--k-wM-k',
      'dbdwdb--',
      'b-Mkk-wk'
    ],
    diagonals: [
      'x.\\xxx.',
      '.x./Ox/',
      '\\\\//\\x/',
      'x\\x/xx/',
      'x/xx\\..',
      '\\///.xx',
      'xx.xxx/',
      'xxx\\.Ox',
      '\\/\\/xx\\',
      '\\xx/Oxx',
      '\\/O/x.\\'
    ],
    flyPoints: [[5,3],[2,7],[4,8],[3,2]],
    landmarks: [
      { c: 3, r: 0, id: 'drum', name: 'War Drum Hall' },
      { c: 6, r: 0, id: 'pit', name: 'Anvil Pit' },
      { c: 0, r: 4, id: 'tuskgate', name: 'Tusk Gate' },
      { c: 7, r: 4, id: 'firerock', name: 'Fire Rock' },
      { c: 0, r: 7, id: 'leafarch', name: 'Leaf Arch' },
      { c: 7, r: 6, id: 'silvertree', name: 'Silver Tree' },
      { c: 2, r: 11, id: 'starpool', name: 'Star Pool' },
      { c: 5, r: 9, id: 'owlspire', name: 'Owl Spire' }
    ],
    starts: { blue: [4,2], green: [0,10], orange: [0,3], purple: [6,8] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
