// Pip Rails: Banner Realms B, the night map of Banner Realms (v1.212.0). Tables only; the rest (districts, names, rule) is
// Banner Realms's (data/maps/realms.js). Drafted by tools/piprails-mapb.js (seed 7, draft 16): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: 'realmsb', base: 'realms', ver: 1, name: 'Banner Realms B', night: true,
    bands: [85, 105, 125, 145, 165],   // tuned by sim: bot mean 135 (A 140)
    shapes: [
      'b--d--kk',
      'Mb-k-k-d',
      '.M....M.',
      '-w-wbkd-',
      'bw-##-kM',
      '.Md##-bb',
      '.---k--d',
      'kdb-wkw-',
      'bdb-bM-k',
      '-wd---d-',
      '--wMkww-',
      'dbw-wM-d'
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
      '\\./.xxx'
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
    starts: { blue: [2,10], green: [6,10], orange: [0,4], purple: [5,1] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
