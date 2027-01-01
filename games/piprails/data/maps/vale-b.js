// Pip Rails: Hollowmere Vale B, the night map of Hollowmere Vale (v1.212.0). Tables only; the rest (districts, names, rule) is
// Hollowmere Vale's (data/maps/vale.js). Drafted by tools/piprails-mapb.js (seed 11, draft 6): the landmarks, starts, shapes and flyovers moved.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-starts.js): blue 6,6 -> 5,9, orange 1,1 -> 1,4, purple 2,11 -> 0,8 (the set with the smallest pencil spread in the sim, tools/piprails-startpick.js).
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 6 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 6,3 b<->3,0 d; W 2,9 k<->2,10 w; G 6,6 w->5,0; N 2,1 d->2,3; W 1,4 d<->6,8
// w; D 5,8 .->x.
// v1.329.0 (still ver 3: stop and link ids and old saves stay) (mapcheck spread: Lantern Lane had 2 landmarks, Greenhouse Row none): the Wand Shop 5,8 trades spots with
// the Feather 3,3, so each of the 8 districts holds one landmark.
(function (root) {
  'use strict';
  var M = {
    id: 'valeb', base: 'vale', ver: 3, name: 'Hollowmere Vale B', night: true,
    bands: [95, 115, 135, 155, 175],   // v1.222.0: +5 (the new starts lift the bot mean 137 -> 143; A 141); ver 3: +5 (143 -> 149)
    shapes: [
      'w-Mbdw-k',
      '-k-##wkb',
      'd--##-kM',
      '--dMbkd-',
      'wwbbM-k-',
      'Mb....d-',
      '-w....-M',
      '-b....w-',
      'kw-wkwdd',
      'd-w--kb-',
      '--k--Mkb',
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
      '/xx\\/x.',
      'O\\.\\\\x.',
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
      { c: 3, r: 3, id: 'wandshop', name: 'Wand Shop' },
      { c: 5, r: 10, id: 'stones', name: 'Ring Stones' }
    ],
    starts: { blue: [5, 9], green: [6, 2], orange: [1, 4], purple: [0, 8] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
