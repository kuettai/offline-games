// Pip Rails: Malaysia, the classic map (Paris rules, no extra rule). Tables only (our own layout, not any published map).
// A 10 x 10 grid of points (52 stops and KL Sentral, 44 gaps, 11 sea points), column c (0-9, west to east) and row r (0-9, north to south).
(function (root) {
  'use strict';
  var M = {
    id: 'my', ver: 2, name: 'Malaysia', W: 10, H: 10, place: 'peninsula', rule: null,
    wildName: 'Jalan-Jalan', switchName: 'Simpang',
    // solo bands: the top score of each of the first 5 bands (the 6th is above): Paris's bands
    bands: [100, 120, 140, 160, 180],
    // District letter per point. '.' = sea (no stop). 'K' = the 2 x 2 block of KL Sentral (one big stop).
    districts: [
      'APPPRRTTTB',
      'PPPPRRTTTT',
      'PPPRRRTTT.',
      '.PSSRHHTT.',
      '.SSSKKHHH.',
      'SSSNKKHHHI',
      '.SNNNJJHII',
      '.NNNJJJIII',
      'NNNNJJJIII',
      'CN..JJ..IE'
    ],
    // Shape per point: d Durian, k Ketupat, w Wau, b Bunga Raya; M landmark (no shape); # KL Sentral; '-' a gap
    // (land with no stop: the dotted guides run straight through it to the next stop).
    shapes: [
      'k-w-b-dk-w',
      '-d-kMwb-Md',
      'bM-w-d-kb.',
      '.-k-b-w-b.',
      '.M-M##-dk.',
      'w-b-##kM-d',
      '.kd-w-wb-k',
      '.-w-db--w-',
      'dM-k-Mw-db',
      'b-..k-..-d'
    ],
    // Diagonal guides per grid cell (9 x 9; cell c,r has corners c..c+1, r..r+1).
    // '.' none, '\\' top-left to bottom-right, '/' top-right to bottom-left,
    // 'x' both (they cross, so only one may be drawn), 'O' a flyover: both, and they may cross.
    diagonals: [
      'xxxx/\\\\xx',
      '.x/\\.//O.',
      './/x/\\x/.',
      '.\\x...x..',
      '/x....//\\',
      '\\/x...//x',
      '.Ox\\\\/xOx',
      '/xxxxOx/x',
      'x...//.\\x'
    ],
    // Flyovers on a gap: the straight guides through this empty point may cross here.
    flyPoints: [[2, 2], [4, 2], [8, 5], [3, 7]],
    // KL Sentral links out from each point round its 2 x 2 block (through gaps to the next stop).
    hub: { c0: 4, r0: 4, c: 4.5, r: 4.5, ring: [[3, 3], [4, 3], [5, 3], [6, 3], [3, 4], [6, 4], [3, 5], [6, 5], [3, 6], [4, 6], [5, 6], [6, 6]] },
    names: {
      A: 'Langkawi', B: 'Kota Bharu', C: 'Melaka', E: 'Johor Bahru',
      P: 'Penang', R: 'Perak', T: 'Terengganu', S: 'Selangor', H: 'Pahang', N: 'Negeri Sembilan', J: 'Johor', I: 'Tioman',
      K: 'KL Sentral'
    },
    corners: 'ABCE', mains: 'PRTSHNJI',
    // The 8 landmarks, in reading order of the grid (the art key is in ui/art.js).
    landmarks: [
      { c: 4, r: 1, id: 'castle', name: "Kellie's Castle" },
      { c: 8, r: 1, id: 'mosque', name: 'Crystal Mosque' },
      { c: 1, r: 2, id: 'hill', name: 'Penang Hill' },
      { c: 1, r: 4, id: 'caves', name: 'Batu Caves' },
      { c: 3, r: 4, id: 'towers', name: 'Twin Towers' },
      { c: 7, r: 5, id: 'forest', name: 'Taman Negara' },
      { c: 1, r: 8, id: 'fort', name: 'A Famosa' },
      { c: 5, r: 8, id: 'peak', name: 'Gunung Ledang' }
    ],
    // Start stops, one per pencil colour.
    starts: { blue: [3, 2], green: [6, 1], orange: [2, 6], purple: [8, 4] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Durian', k: 'Ketupat', w: 'Wau', b: 'Bunga Raya' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
