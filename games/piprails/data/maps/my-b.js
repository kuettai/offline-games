// Pip Rails: Malaysia B, the night map of Malaysia (v1.212.0). Tables only; the rest (districts, names, rule) is
// Malaysia's (data/maps/my.js). Drafted by tools/piprails-mapb.js (seed 11, draft 17): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: 'myb', base: 'my', ver: 1, name: 'Malaysia B', night: true,
    bands: [100, 120, 140, 160, 180],   // the Paris bands, as Malaysia A: bot mean 155 (A 154)
    shapes: [
      'd-k-w-wk-b',
      '-k-Mdbk-dM',
      'dd-w-M-wb.',
      '.-M-b-k-b.',
      '.k-w##-db.',
      'M-w-##bd-w',
      '.ww-M-kM-d',
      '.-w-wd--b-',
      'dk-k-kM-bb',
      'd-..k-..-b'
    ],
    diagonals: [
      'xxxx/\\\\xx',
      '.x/\\.//O.',
      './/x/\\x/.',
      '.\\x...x..',
      '/x....//\\',
      '\\/x...//x',
      '.Ox\\\\/xOx',
      '/xxxxOx/x',
      'x...//.\\x'
    ],
    flyPoints: [[5,3],[2,4],[4,8],[7,3]],
    landmarks: [
      { c: 5, r: 2, id: 'castle', name: 'Kellie\'s Castle' },
      { c: 9, r: 1, id: 'mosque', name: 'Crystal Mosque' },
      { c: 3, r: 1, id: 'hill', name: 'Penang Hill' },
      { c: 2, r: 3, id: 'caves', name: 'Batu Caves' },
      { c: 0, r: 5, id: 'towers', name: 'Twin Towers' },
      { c: 7, r: 6, id: 'forest', name: 'Taman Negara' },
      { c: 4, r: 6, id: 'fort', name: 'A Famosa' },
      { c: 6, r: 8, id: 'peak', name: 'Gunung Ledang' }
    ],
    starts: { blue: [9,5], green: [8,1], orange: [1,6], purple: [4,1] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
