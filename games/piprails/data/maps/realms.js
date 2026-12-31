// Pip Rails: Banner Realms, a map of our own (8 x 12, upright). Tables only. Every name and drawing is ours.
// Two gates: only Hollow Gate and Ember Gate cross the Rimewall. Each gate holds one line for the whole game.
// Districts: one letter a point; '.' sea, '=' the Rimewall (no stop, no track); 'K' the hub's 2 x 2 block. Shapes: d k w b, M landmark, '#' hub, '-' gap.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-startfix.js): swap 6,0 k <-> 0,8 b.
// ver 3 (map check, tools/piprails-mapcheck.js): 12 hub exits, all 4 shapes next to every start, no cluster; 5 small
// moves (offline-apps-design/next-station/maps-v2/; D a cell gets both diagonals, W two stops trade shapes, G/N a
// stop moves to a gap, S a start moves): G 6,5 d->2,3; W 6,9 d<->2,8 b; W 5,11 k<->6,10 w; S green 5,3->5,1; N 7,6
// d->5,0.
(function (root) {
  'use strict';
  var M = {
    id: 'realms', ver: 3, name: 'Banner Realms', W: 8, H: 12, place: 'realm', rule: 'gates', wall: true,
    ruleText: 'Two gates: only Hollow Gate and Ember Gate cross the Rimewall. Each gate holds one line for the whole game.',
    wildName: 'Royal Pass', switchName: 'Side Road',
    bands: [90, 110, 130, 150, 170],   // tuned by sim: bot mean 142 (Malaysia 154)
    districts: [
      'AFFFFFFB',
      'FFFFFFFF',
      '=F====F=',
      'PPPPRRRR',
      'PPPKKRRR',
      '.PPKKRRR',
      '.SSSTTTT',
      'SSSSTTTT',
      'SSSSTTTT',
      'NNNNJJJJ',
      'NNNNJJJJ',
      'CIIIIIIE'
    ],
    shapes: [
      'k--M-dbw',
      'dd-w-b-k',
      '.M....M.',
      '-Mddwwb-',
      'bd-##-Mb',
      '.wk##--d',
      '.---w---',
      'wkk-wMd-',
      'kbd-kd-w',
      '-kM---b-',
      '--bkkbk-',
      'bwb-Mw-d'
    ],
    diagonals: [
      '//\\.x/.',
      'xx\\\\/\\.',
      '/.\\/\\/\\',
      './x.///',
      'xxx/xx.',
      '/x..x.x',
      'x/xxxO\\',
      'xxxOx//',
      'xO/.\\x.',
      'xxx./O/',
      '\\./.xxx'
    ],
    flyPoints: [[6,1],[2,4],[5,4],[1,6]],
    hub: { c0: 3, r0: 4, c: 3.5, r: 4.5, ring: [[2,3],[3,3],[4,3],[5,3],[2,4],[5,4],[2,5],[5,5],[2,6],[3,6],[4,6],[5,6]] },
    extra: [],
    names: { A: 'Snowcape', B: 'Whitepeak', C: 'Southrock', E: 'Palmspit', F: 'Frostmarch', P: 'Harrowcoast', R: 'Barleyvale', S: 'Thornwood', T: 'Redmoor', N: 'Fordlands', J: 'Sunfields', I: 'Dunewatch', K: 'Gullhaven' },
    corners: 'ABCE', mains: 'FPRSTNJI',
    landmarks: [
      { c: 3, r: 0, id: 'spire', name: 'Rime Spire' },
      { c: 1, r: 2, id: 'gate', name: 'Hollow Gate', excl: true },
      { c: 6, r: 2, id: 'gate2', name: 'Ember Gate', excl: true },
      { c: 1, r: 3, id: 'seatower', name: 'Sea Tower' },
      { c: 6, r: 4, id: 'hall', name: 'Barley Hall' },
      { c: 5, r: 7, id: 'cliffs', name: 'Red Cliffs' },
      { c: 2, r: 9, id: 'ford', name: 'Old Ford' },
      { c: 4, r: 11, id: 'dunefort', name: 'Dune Fort' }
    ],
    starts: { blue: [1, 4], green: [5, 1], orange: [1, 9], purple: [5, 10] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Shield', k: 'Crown', w: 'Tower', b: 'Horse' },
    look: {sea: '#c4e2ee', land: '#e8ebd0', tint: {F: '#eef4f6', P: '#e9ecd2', R: '#f1ebcf', S: '#e2ecd6', T: '#efe3d2', N: '#e8efd4', J: '#f4ecc9', I: '#f3e4c6'}, corner: '#dfe3c8', hub: '#fff3c4'}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
