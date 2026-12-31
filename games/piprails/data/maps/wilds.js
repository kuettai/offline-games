// Pip Rails: Pebble Wilds, a map of our own (8 x 12, upright). Tables only. Every name and drawing is ours.
// Arena run: arenas with numbers in a row on one line (3-4, or 6-7-8), visited in any order, score +3 each. Only the longest run of a line counts.
// Districts: one letter a point; '.' sea; 'K' the hub's 2 x 2 block. Shapes: d k w b, M landmark, '#' hub, '-' gap.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-startfix.js): purple start 6,11 -> 4,8; orange start 0,8 -> 0,7.
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 7 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): G 2,3 d->6,5; W 1,6 w<->3,9 k; W 2,1 w<->6,0 d; G 3,4 k->2,4; G 6,7 d->6,6;
// D 0,6 \->x; W 1,6 k<->5,4 b.
(function (root) {
  'use strict';
  var M = {
    id: 'wilds', ver: 3, name: 'Pebble Wilds', W: 8, H: 12, place: 'region', rule: 'gyms', chainPts: 3,
    ruleText: 'Arena run: arenas with numbers in a row on one line (3-4, or 6-7-8), visited in any order, score +3 each. Only the longest run of a line counts.',
    wildName: 'Lucky Map', switchName: 'Shortcut',
    bands: [110, 130, 150, 170, 190],   // tuned by sim: bot mean 157 (Malaysia 154); the arena runs lift the top; ver 3: +5 (mean 159 -> 165)
    districts: [
      'APPPFFFB',
      'PPPPFFFF',
      'PPPPFFFF',
      'DDDDSSSS',
      'DDDDSSSS',
      'DDDKKSS.',
      'MMMKKTT.',
      'MMMMTTTT',
      'MMMMTTTT',
      'HHHHRRRR',
      'HHHHRRRR',
      'CHHHRRRE'
    ],
    shapes: [
      'k-kbbMww',
      '-Md--b--',
      '-wd-k--b',
      'd--w--Mk',
      '-Mk-wkbk',
      '-k-##-d.',
      '-bw##-d.',
      'd-w--M-w',
      'kM-ddb--',
      'b--w-b--',
      '-wd--wM-',
      'b-Mkkbdd'
    ],
    diagonals: [
      'x//\\..x',
      'x\\/.\\\\x',
      'x.xxx\\O',
      '/x/xx.\\',
      '\\x/\\Ox/',
      '.\\x.x\\\\',
      'xO.x/xx',
      'xxx/x./',
      '\\.\\O.x.',
      '\\...x\\/',
      'xxxxx.x'
    ],
    flyPoints: [[4,1],[1,3],[6,8],[1,9]],
    hub: { c0: 3, r0: 5, c: 3.5, r: 5.5, ring: [[2,4],[3,4],[4,4],[5,4],[2,5],[5,5],[2,6],[5,6],[2,7],[3,7],[4,7],[5,7]] },
    extra: [
      { a: [7,4], b: [7,7], tag: 'ferry', name: 'Sea Route 9' }
    ],
    names: { A: 'Echo Cave', B: 'Snowcap Peak', C: 'Old Pier', E: 'Beacon Point', P: 'Pebbleton', F: 'Fernwick', D: 'Dewbrook', S: 'Sunmead', M: 'Mistmoor', T: 'Thistledown', H: 'Sandhollow', R: 'Coralbay', K: 'Crossway City' },
    corners: 'ABCE', mains: 'PFDSMTHR',
    landmarks: [
      { c: 1, r: 1, id: 'a1', name: 'Arena 1: Pebble' },
      { c: 5, r: 0, id: 'a2', name: 'Arena 2: Fern' },
      { c: 6, r: 3, id: 'a3', name: 'Arena 3: Sun' },
      { c: 5, r: 7, id: 'a4', name: 'Arena 4: Thistle' },
      { c: 6, r: 10, id: 'a5', name: 'Arena 5: Coral' },
      { c: 2, r: 11, id: 'a6', name: 'Arena 6: Sand' },
      { c: 1, r: 8, id: 'a7', name: 'Arena 7: Mist' },
      { c: 1, r: 4, id: 'a8', name: 'Arena 8: Dew' }
    ],
    starts: { blue: [3, 0], green: [7, 4], orange: [0, 7], purple: [4, 8] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Leaf', k: 'Flame', w: 'Drop', b: 'Spark' },
    look: {sea: '#bfe3f0', land: '#e4f0cf', tint: {P: '#eef5d8', F: '#e3f0d0', D: '#e9f3dc', S: '#f4efcf', M: '#e2efe0', T: '#f1ecd2', H: '#f3e9cf', R: '#e6f0e2'}, corner: '#dcebc4', hub: '#fff3c4'}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
