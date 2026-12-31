// Pip Rails: Kite Coast, a map of our own (8 x 12, upright; v1.238.0, Linked games Phase 7.2). Tables only. Every name and drawing is ours.
// Wind lanes: 2 rows of the coast are wind lanes, a kite at each end. Track along a wind lane scores +2 a square.
// Districts: one letter a point; '.' sea; 'K' the hub's 2 x 2 block. Shapes: d k w b, M landmark, '#' hub, '-' gap.
// Drafted by offline-apps-design/linked-games/phase7-2/kite/gen.js (seed 7, draft 14): the casual bot mean sits in the
// middle of the 5 other worlds, with the smallest pencil spread of the drafts near it.
// ver 2 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 5 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 5,3 w<->0,7 b; W 1,4 w<->7,8 k; D 3,0 .->x; D 5,7 .->x; S orange
// 2,10->2,9.
(function (root) {
  'use strict';
  var M = {
    id: 'kite', ver: 2, name: 'Kite Coast', W: 8, H: 12, place: 'coast', rule: 'wind', lanes: [3, 8], lanePts: 2,
    ruleText: 'Wind lanes: 2 rows of the coast are wind lanes, with a kite at each end. Track along a wind lane scores +2 a square.',
    wildName: 'Sea Breeze', switchName: 'Tide Turn',
    bands: [105, 125, 145, 165, 185],   // tuned by sim: bot mean 149 (Malaysia 156, the same run); ver 2: +10 (149 -> 161)
    districts: [
      'AGGGDDDB',
      'GGGGDDDD',
      'GGGGDDDD',
      'SSSSPPPP',
      'SSSSPPP.',
      '.SSKKPP.',
      '.FFKKLL.',
      'FFFFLLL.',
      'FFFFLLLL',
      'WWWWHHHH',
      'WWWWHHHH',
      'CWWWHHHE'
    ],
    shapes: [
      'b--kd-kb',
      '--bk--Mb',
      '--wMwd--',
      'kM---bMd',
      'dkw--kw.',
      '.w-##w-.',
      '.w-##kd.',
      'w-k----.',
      'bM-b-Mww',
      'bwb-dk-d',
      '--dM-dbb',
      'd-k--Mkd'
    ],
    diagonals: [
      '.x.x./O',
      'x./../x',
      '.\\\\.../',
      'Oxxx\\x/',
      'x//.O/x',
      '\\xx.x.x',
      '.\\.x\\.\\',
      '.....x\\',
      '\\.xxx/.',
      '\\xx./x/',
      'x\\/xxxO'
    ],
    flyPoints: [[2,3],[2,5],[2,8],[4,1]],
    hub: { c0: 3, r0: 5, c: 3.5, r: 5.5, ring: [[2,4],[3,4],[4,4],[5,4],[2,5],[5,5],[2,6],[5,6],[2,7],[3,7],[4,7],[5,7]] },
    names: { A: 'Gull Rock', B: 'North Spit', C: 'Crab Cove', E: 'Lantern Point', G: 'Cliffwick', D: 'Dunemoor', S: 'Saltmarsh', P: 'Breezy Bay', F: 'Pinehollow', L: 'Shellbeach', W: 'Tidewell', H: 'Harbour End', K: 'Kite Harbour' },
    corners: 'ABCE', mains: 'GDSPFLWH',
    landmarks: [
      { c: 3, r: 2, id: 'lighthouse', name: 'Old Lighthouse' },
      { c: 6, r: 1, id: 'windmill', name: 'Dune Windmill' },
      { c: 1, r: 3, id: 'kitefield', name: 'Kite Field' },
      { c: 6, r: 3, id: 'vane', name: 'Weather Vane' },
      { c: 1, r: 8, id: 'lookout', name: 'Pine Lookout' },
      { c: 5, r: 8, id: 'sandcastle', name: 'Sandcastle' },
      { c: 3, r: 10, id: 'rockpools', name: 'Rock Pools' },
      { c: 5, r: 11, id: 'boatyard', name: 'Boat Yard' }
    ],
    starts: { blue: [6, 8], green: [3, 1], orange: [2, 9], purple: [6, 4] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Shell', k: 'Gull', w: 'Sun', b: 'Anchor' },
    look: {sea: '#a9dcee', land: '#f3ead0', tint: {G: '#e6efd6', D: '#f6ecca', S: '#e2eedd', P: '#f4ead2', F: '#dfead2', L: '#f7efd6', W: '#eaf0dc', H: '#f2e7d0'}, corner: '#ebe2c4', hub: '#fff1c9'}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
