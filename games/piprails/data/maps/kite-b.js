// Pip Rails: Kite Coast B, the night map of Kite Coast (v1.238.0). Tables only; the rest (districts, names, rule, wind lanes)
// is Kite Coast's (data/maps/kite.js). Drafted by tools/piprails-mapb.js (seed 5, draft 23): the landmarks, starts, shapes and
// flyovers moved; the starts re-picked to clear the start-area bar (offline-apps-design/linked-games/phase7-2/kite/fixstarts.js).
// ver 2 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 7 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 4,0 k<->5,8 b; W 3,2 d<->3,10 w; D 5,7 .->x; W 3,1 w<->6,0 k; D 0,7 .->x;
// D 1,7 .->x; S orange 5,10->6,10 (pencil spread).
(function (root) {
  'use strict';
  var M = {
    id: 'kiteb', base: 'kite', ver: 2, name: 'Kite Coast B', night: true,
    bands: [100, 120, 140, 160, 180],   // tuned by sim: bot mean 154 (A 149)
    shapes: [
      'b--db-wk',
      '--Mk--dM',
      '--bwdw--',
      'bw---bdw',
      'Mwb--Mk.',
      '.k-##d-.',
      '.w-##Md.',
      'd-k----.',
      'bk-M-kbb',
      'wMd-kb-w',
      '--kd-dkd',
      'b-w--wMk'
    ],
    diagonals: [
      '.x.../O',
      'x./../x',
      '.\\\\.../',
      'Oxxx\\O/',
      'x//.x/x',
      '\\xx.x.x',
      '.\\.x\\.\\',
      'xx...x\\',
      '\\.xxx/.',
      '\\xx./x/',
      'x\\/xxOx'
    ],
    flyPoints: [[6,9],[1,10],[1,7],[3,4]],
    landmarks: [
      { c: 2, r: 1, id: 'lighthouse', name: 'Old Lighthouse' },
      { c: 7, r: 1, id: 'windmill', name: 'Dune Windmill' },
      { c: 0, r: 4, id: 'kitefield', name: 'Kite Field' },
      { c: 5, r: 4, id: 'vane', name: 'Weather Vane' },
      { c: 3, r: 8, id: 'lookout', name: 'Pine Lookout' },
      { c: 5, r: 6, id: 'sandcastle', name: 'Sandcastle' },
      { c: 1, r: 9, id: 'rockpools', name: 'Rock Pools' },
      { c: 6, r: 11, id: 'boatyard', name: 'Boat Yard' }
    ],
    starts: { blue: [1, 8], green: [2, 2], orange: [6, 10], purple: [6, 3] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
