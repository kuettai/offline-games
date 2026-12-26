// Pip Rails: Hollowmere Vale B, the night map of Hollowmere Vale (v1.212.0). Tables only; the rest (districts, names, rule) is
// Hollowmere Vale's (data/maps/vale.js). Drafted by tools/piprails-mapb.js (seed 11, draft 6): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: 'valeb', base: 'vale', ver: 1, name: 'Hollowmere Vale B', night: true,
    bands: [85, 105, 125, 145, 165],   // tuned by sim: bot mean 139 (A 141)
    shapes: [
      'w-Mdd--k',
      '-kd##wkb',
      'd--##-kM',
      '---wbkb-',
      'wdbbM-k-',
      'Mb....d-',
      '-w....wM',
      '-b....w-',
      'kw-wkMwd',
      'd-k--kb-',
      '--w--Mkb',
      'dbbMd--d'
    ],
    diagonals: [
      'x///xxx',
      'xxx.x\\x',
      'x..x\\x.',
      '..xOx\\/',
      'O\\.x///',
      'xx.xxxx',
      'xx//\\x.',
      '/xx\\/x.',
      'O\\.\\\\..',
      '.x\\.O/.',
      'x.\\x./x'
    ],
    flyPoints: [[5,2],[2,2],[3,9],[1,10]],
    landmarks: [
      { c: 2, r: 0, id: 'startower', name: 'Star Tower' },
      { c: 7, r: 2, id: 'library', name: 'Old Library' },
      { c: 4, r: 4, id: 'hoops', name: 'Skyball Hoops' },
      { c: 0, r: 5, id: 'oak', name: 'Gloam Oak' },
      { c: 7, r: 6, id: 'boathouse', name: 'Boat House' },
      { c: 3, r: 11, id: 'inn', name: 'Kettle Inn' },
      { c: 5, r: 8, id: 'wandshop', name: 'Wand Shop' },
      { c: 5, r: 10, id: 'stones', name: 'Ring Stones' }
    ],
    starts: { blue: [6,6], green: [6,2], orange: [1,1], purple: [2,11] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
