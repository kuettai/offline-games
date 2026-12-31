// Pip Rails: Sundered Shores B, the night map of Sundered Shores (v1.212.0). Tables only; the rest (districts, names, rule) is
// Sundered Shores's (data/maps/shores.js). Drafted by tools/piprails-mapb.js (seed 7, draft 12): the landmarks, starts, shapes and flyovers moved.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-startfix.js): green start 0,10 -> 1,7; blue start 4,2 -> 5,2, orange start 0,3 -> 1,3.
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 2 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): N 4,2 k->2,3; N 1,10 b->0,8.
(function (root) {
  'use strict';
  var M = {
    id: 'shoresb', base: 'shores', ver: 3, name: 'Sundered Shores B', night: true,
    bands: [100, 120, 140, 160, 180],   // v1.222.0: +5 (the new starts lift the bot mean 149 -> 156; A 149)
    shapes: [
      'w--M-dMw',
      'b-wb--k-',
      '-w---bb-',
      'bkkd--d-',
      'M-d-wkbM',
      '.-d##-b-',
      '.-w##kdM',
      'Mw--k---',
      'bd-w-bd-',
      '--k-wM-k',
      'd-dwdb--',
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
    starts: { blue: [5, 2], green: [1, 7], orange: [1, 3], purple: [6, 8] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
