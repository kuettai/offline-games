// Pip Rails: Sundered Shores, a map of our own (8 x 12, upright). Tables only. Every name and drawing is ours.
// The Strait: only the 3 bridges and Freeport cross the water. Bridge toll: a bridge can carry one line in the whole game, and pays +5 to that line.
// Districts: one letter a point; '.' sea; 'K' the hub's 2 x 2 block. Shapes: d k w b, M landmark, '#' hub, '-' gap.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-startfix.js): swap 2,4 d <-> 6,5 b; swap 3,0 k <-> 5,0 b; orange start 1,10 -> 1,8.
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, every start next to all 4 shapes, no cluster; 6 small moves
// (offline-apps-design/next-station/maps-v2/): W 3,0 b<->6,0 w; S blue 0,4 -> 3,3; S green 5,0 -> 2,9; S orange 1,8 -> 3,10; D 3,1 / -> x; S purple 6,6 -> 3,1.
(function (root) {
  'use strict';
  var M = {
    id: 'shores', ver: 3, name: 'Sundered Shores', W: 8, H: 12, place: 'shores', rule: 'bridges', tollPts: 5, barrier: 5.5,
    ruleText: 'The Strait: only the 3 bridges and Freeport cross the water. Bridge toll: a bridge can carry one line in the whole game, and pays +5 to that line.',
    wildName: 'Scout\'s Map', switchName: 'Fork Trail',
    bands: [95, 115, 135, 155, 175],   // tuned by sim: bot mean 148 (Malaysia 154); about as many games per band as Malaysia
    districts: [
      'AFFFOOOB',
      'FFFFOOOO',
      'FFFFOOOO',
      'GGGGHHHH',
      'GGGGHHHH',
      '.GGKKHHH',
      '.WWKKVVV',
      'WWWWVVVV',
      'WWWWVVVV',
      'LLLLMMMM',
      'LLLLMMMM',
      'CLLLMMME'
    ],
    shapes: [
      'k--w-kbw',
      'b-Mw--d-',
      '-d--kMk-',
      'wM-b--d-',
      'k-b-bdMw',
      '.-k##-d-',
      '.-b##bwk',
      'dM--w---',
      '-w-b-dM-',
      '--d-dk-b',
      'kkMwdM--',
      'b-wkw-bd'
    ],
    diagonals: [
      'x.\\xxx.',
      '.x.xOx/',
      '\\\\//\\x/',
      'x\\x/xO/',
      'x/xx\\..',
      '\\///.xx',
      'xx.xOx/',
      'xxx\\.xx',
      '\\/\\/xx\\',
      '\\xx/xxx',
      '\\/O/x.\\'
    ],
    flyPoints: [[2,2],[3,4],[2,7],[6,10]],
    hub: { c0: 3, r0: 5, c: 3.5, r: 5.5, ring: [[2,4],[3,4],[4,4],[5,4],[2,5],[5,5],[2,6],[5,6],[2,7],[3,7],[4,7],[5,7]] },
    extra: [
      { a: [0,4], b: [0,7], tag: 'bridge', name: 'Long Ferry' },
      { a: [2,5], b: [2,6], tag: 'bridge', name: 'Ash Bridge' },
      { a: [6,5], b: [6,6], tag: 'bridge', name: 'Leaf Bridge' }
    ],
    names: { A: 'Icetooth Point', B: 'Boarback Cape', C: 'Willowtip', E: 'Dawnpetal', F: 'Hammerfold', O: 'Redsteppe', G: 'Cinderhold', H: 'Tuskmoor', W: 'Moonleaf', V: 'Glimmerwood', L: 'Starbrook', M: 'Mistglade', K: 'Freeport' },
    corners: 'ABCE', mains: 'FOGHWVLM',
    landmarks: [
      { c: 2, r: 1, id: 'drum', name: 'War Drum Hall' },
      { c: 5, r: 2, id: 'pit', name: 'Anvil Pit' },
      { c: 1, r: 3, id: 'tuskgate', name: 'Tusk Gate' },
      { c: 6, r: 4, id: 'firerock', name: 'Fire Rock' },
      { c: 1, r: 7, id: 'leafarch', name: 'Leaf Arch' },
      { c: 6, r: 8, id: 'silvertree', name: 'Silver Tree' },
      { c: 2, r: 10, id: 'starpool', name: 'Star Pool' },
      { c: 5, r: 10, id: 'owlspire', name: 'Owl Spire' }
    ],
    starts: { blue: [3, 3], green: [2, 9], orange: [3, 10], purple: [3, 1] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Horn', k: 'Anvil', w: 'Leaf', b: 'Moon' },
    look: {sea: '#a9d6ea', land: '#ecdcbc', tint: {F: '#efdcbc', O: '#f2e2c4', G: '#ead4b2', H: '#f0dcc0', W: '#d8ecc8', V: '#cfe7c0', L: '#dcefcf', M: '#d3e9c6'}, corner: '#e2d1ae', hub: '#f6efdc'}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
