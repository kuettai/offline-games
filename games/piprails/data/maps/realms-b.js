// Pip Rails: Banner Realms B, the night map of Banner Realms (v1.212.0). Tables only; the rest (districts, names, rule) is
// Banner Realms's (data/maps/realms.js). Drafted by tools/piprails-mapb.js (seed 7, draft 16): the landmarks, starts, shapes and flyovers moved.
// v1.220.0 (ver 2): 4 shape swaps spread each shape over both halves (Ketupat was 9 of 11 in the east).
// v1.222.0 (ver 3): orange start 0,4 -> 1,4 (its start area had 2 stops); purple stays north of the Rimewall, the gates rule's own start (tools/piprails-starts.js).
// ver 4 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 4 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): G 3,1 k->2,3; N 4,6 b->3,11; W 7,11 d<->7,8 k; N 4,10 k->4,0.
(function (root) {
  'use strict';
  var M = {
    id: 'realmsb', base: 'realms', ver: 4, name: 'Banner Realms B', night: true,
    bands: [85, 105, 125, 145, 165],   // tuned by sim: bot mean 135 (A 140)
    shapes: [
      'k--dk-wd',
      'Mb---k-d',
      '.M....M.',
      '-wkwwkd-',
      'bw-##-kM',
      '.Md##-bb',
      '.------d',
      'kkb-bkw-',
      'bdb-bM-d',
      '-kd---d-',
      '--wM-ww-',
      'dbwbwM-k'
    ],
    diagonals: [
      '//\\.x/.',
      'xx\\\\/\\.',
      '/.\\/\\/\\',
      './x.///',
      'xOx/xx.',
      '/x..x.x',
      'x/xxxx\\',
      'xOxxO//',
      'xx/.\\x.',
      'xxx./O/',
      '\\.x.xxx'
    ],
    flyPoints: [[6,1],[2,6],[5,5],[3,8]],
    landmarks: [
      { c: 0, r: 1, id: 'spire', name: 'Rime Spire' },
      { c: 1, r: 2, id: 'gate', name: 'Hollow Gate', excl: true },
      { c: 6, r: 2, id: 'gate2', name: 'Ember Gate', excl: true },
      { c: 1, r: 5, id: 'seatower', name: 'Sea Tower' },
      { c: 7, r: 4, id: 'hall', name: 'Barley Hall' },
      { c: 5, r: 8, id: 'cliffs', name: 'Red Cliffs' },
      { c: 3, r: 10, id: 'ford', name: 'Old Ford' },
      { c: 5, r: 11, id: 'dunefort', name: 'Dune Fort' }
    ],
    starts: { blue: [2, 10], green: [6, 10], orange: [1, 4], purple: [5, 1] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
