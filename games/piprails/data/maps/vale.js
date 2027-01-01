// Pip Rails: Hollowmere Vale, a map of our own (8 x 12, upright). Tables only. Every name and drawing is ours.
// Moving stairs: 3 sets of stairs cross Glasswater Lake. Each round only one set is open: Sun, then Moon, then Star (or random). A stair pays +4.
// Districts: one letter a point; '.' sea or lake; 'K' the hub's 2 x 2 block. Shapes: d k w b, M landmark, '#' hub, '-' gap.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-startfix.js): swap 3,0 k <-> 0,8 b. Green stays on the Sun Stair (the stairs rule's own start).
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 7 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): W 7,2 k<->1,11 d; W 1,4 k<->3,8 w; N 7,8 d->7,5; D 1,3 .->x; G 5,1 d->5,0; N
// 7,10 w->0,10; S orange 0,9->2,10.
// v1.329.0 (still ver 3: stop and link ids and old saves stay) (mapcheck spread: Lantern Lane had 2 landmarks, Greenhouse Row none): the Ring Stones 4,11 trade spots with
// the Feather 0,4, so each of the 8 districts holds one landmark.
(function (root) {
  'use strict';
  var M = {
    id: 'vale', ver: 3, name: 'Hollowmere Vale', W: 8, H: 12, place: 'valley', rule: 'stairs', stairPts: 4,
    ruleText: 'Moving stairs: 3 sets of stairs cross Glasswater Lake. Each round only one set is open: Sun, then Moon, then Star (or random). A stair pays +4.',
    wildName: 'Secret Passage', switchName: 'Side Door',
    bands: [100, 120, 140, 160, 180],   // tuned by sim: bot mean 141 (Malaysia 154); ver 3: +5 (142 -> 147)
    districts: [
      'AGGGOOOB',
      'GGGKKOOO',
      'GGGKKOOO',
      'TTTTPPPP',
      'TTTTPPPP',
      'FF....LL',
      'FF....LL',
      'FF....LL',
      'WWWWVVVV',
      'WWWWVVVV',
      'WWWWVVVV',
      'CWWWVVVE'
    ],
    shapes: [
      'k-wbdd-w',
      '-Mw##-bk',
      'k--##-Md',
      '---bbMb-',
      'Mwkbw-w-',
      'db....kd',
      '-M....Mk',
      '-w....d-',
      'kd-kkwk-',
      'b-M--Md-',
      'w-w--bb-',
      'bkddw--d'
    ],
    diagonals: [
      'x///xxx',
      'xxx.x\\O',
      'x..x\\x.',
      '.xxxx\\/',
      'O\\.x///',
      'xx.xxxx',
      'xx//\\x.',
      '/xx\\/x.',
      'O\\.\\\\..',
      '.x\\.x/.',
      'x.\\O./x'
    ],
    flyPoints: [[1,2],[5,2],[1,10],[4,9]],
    hub: { c0: 3, r0: 1, c: 3.5, r: 1.5, ring: [[2,0],[3,0],[4,0],[5,0],[2,1],[5,1],[2,2],[5,2],[2,3],[3,3],[4,3],[5,3]] },
    extra: [
      { a: [1,5], b: [6,5], tag: 'sa', name: 'Sun Stair' },
      { a: [1,7], b: [6,7], tag: 'sa', name: 'Sun Stair' },
      { a: [3,4], b: [3,8], tag: 'sb', name: 'Moon Stair' },
      { a: [4,4], b: [4,8], tag: 'sb', name: 'Moon Stair' },
      { a: [1,4], b: [5,8], tag: 'sc', name: 'Star Stair' },
      { a: [2,4], b: [6,8], tag: 'sc', name: 'Star Stair' }
    ],
    names: { A: 'Owl Crag', B: 'Chime Rock', C: 'Mill Pond', E: 'Toad Hollow', G: 'Westwing', O: 'Eastwing', T: 'Greenhouse Row', P: 'Skyball Pitch', F: 'Gloamwood', L: 'Reed Shore', W: 'Puddlewick', V: 'Lantern Lane', K: 'Starcliff School' },
    corners: 'ABCE', mains: 'GOTPFLWV',
    landmarks: [
      { c: 1, r: 1, id: 'startower', name: 'Star Tower' },
      { c: 6, r: 2, id: 'library', name: 'Old Library' },
      { c: 5, r: 3, id: 'hoops', name: 'Skyball Hoops' },
      { c: 1, r: 6, id: 'oak', name: 'Gloam Oak' },
      { c: 6, r: 6, id: 'boathouse', name: 'Boat House' },
      { c: 2, r: 9, id: 'inn', name: 'Kettle Inn' },
      { c: 5, r: 9, id: 'wandshop', name: 'Wand Shop' },
      { c: 0, r: 4, id: 'stones', name: 'Ring Stones' }
    ],
    starts: { blue: [1, 4], green: [6, 5], orange: [2, 10], purple: [5, 10] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Star', k: 'Potion', w: 'Feather', b: 'Key' },
    look: {sea: '#b5d3ea', land: '#e1ebcc', tint: {G: '#ece6f2', O: '#e8e2f0', T: '#e4efd6', P: '#eef1d2', F: '#d8e6cf', L: '#e2eedd', W: '#f1ead6', V: '#efe4d0'}, corner: '#dbe5c6', hub: '#f3ecfa'}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
