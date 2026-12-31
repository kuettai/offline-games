// Pip Rails: Hollowmere Vale B, the night map of Hollowmere Vale (v1.212.0). Tables only; the rest (districts, names, rule) is
// Hollowmere Vale's (data/maps/vale.js). Drafted by tools/piprails-mapb.js (seed 11, draft 6): the landmarks, starts, shapes and flyovers moved.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-starts.js): blue 6,6 -> 5,9, orange 1,1 -> 1,4, purple 2,11 -> 0,8 (the set with the smallest pencil spread in the sim, tools/piprails-startpick.js).
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 8 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 3,0 d<->6,1 k; W 6,6 w<->4,8 k; W 6,2 k<->1,8 w; W 1,4 d<->2,4 b; D 1,3
// .->x; G 7,1 b->5,0; D 6,7 .->x; S blue 5,9->6,7.
(function (root) {
  'use strict';
  var M = {
    id: 'valeb', base: 'vale', ver: 3, name: 'Hollowmere Vale B', night: true,
    bands: [90, 110, 130, 150, 170],   // v1.222.0: +5 (the new starts lift the bot mean 137 -> 143; A 141)
    shapes: [
      'w-Mkdb-k',
      '-kd##wd-',
      'd--##-wM',
      '---wbkb-',
      'wbdbM-k-',
      'Mb....d-',
      '-w....kM',
      '-b....w-',
      'kk-wwMwd',
      'd-k--kb-',
      '--w--Mkb',
      'dbbMd--d'
    ],
    diagonals: [
      'x///xxx',
      'xxx.x\\x',
      'x..x\\x.',
      '.xxOx\\/',
      'O\\.x///',
      'xx.xxxx',
      'xx//\\x.',
      '/xx\\/xx',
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
    starts: { blue: [6, 7], green: [6, 2], orange: [1, 4], purple: [0, 8] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
