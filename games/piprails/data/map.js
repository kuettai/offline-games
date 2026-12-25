// Pip Rails: Malaysia, the map. Tables only (our own layout, not any published map).
// A 10 x 10 grid of points, column c (0-9, west to east) and row r (0-9, north to south).
(function (root) {
  'use strict';
  var M = {
    // District letter per point. '.' = sea (no stop). 'K' = the 2 x 2 block of KL Sentral (one big stop).
    districts: [
      'AAPPRRTTBB',
      'AAPPRRTTBB',
      'PPPRRRTTT.',
      '.PSSRHHTT.',
      '.SSSKKHHH.',
      'SSSNKKHHHI',
      '.SNNNJJHII',
      '.NNNJJJIII',
      'CCNNJJJIEE',
      'CC..JJ..EE'
    ],
    // Shape per point: d Durian, k Ketupat, w Wau, b Bunga Raya; M landmark (no shape); # KL Sentral.
    shapes: [
      'kwbdkdbwdb',
      'bdkwMwkbkw',
      'dMbdkdwdM.',
      '.kwbwbdbk.',
      '.MdM##wdw.',
      'kbwb##kMdk',
      '.dkwbdbwbw',
      '.kdbwkwdkd',
      'bMkwdMbkbw',
      'kw..bk..dk'
    ],
    // Diagonal links per grid cell (9 x 9; cell c,r has corners c..c+1, r..r+1).
    // '.' none, '\' top-left to bottom-right, '/' top-right to bottom-left,
    // 'x' both (they cross, so only one may be drawn), 'O' a flyover: both, and they may cross.
    diagonals: [
      'xxxx/\\\\xx',
      '.O/\\.//O.',
      './/x/\\O/.',
      '.\\O...x..',
      '/x....//\\',
      '\\/x...//x',
      '.xO\\\\/xOx',
      '/OxxxxO/x',
      '\\...//.\\x'
    ],
    // KL Sentral links to every point round its 2 x 2 block.
    hub: { c: 4.5, r: 4.5, ring: [[3, 3], [4, 3], [5, 3], [6, 3], [3, 4], [6, 4], [3, 5], [6, 5], [3, 6], [4, 6], [5, 6], [6, 6]] },
    names: {
      A: 'Langkawi', B: 'Kota Bharu', C: 'Melaka', E: 'Johor Bahru',
      P: 'Penang', R: 'Perak', T: 'Terengganu', S: 'Selangor', H: 'Pahang', N: 'Negeri Sembilan', J: 'Johor', I: 'Tioman',
      K: 'KL Sentral'
    },
    corners: 'ABCE', mains: 'PRTSHNJI',
    // The 8 landmarks, in reading order of the grid (the art key is in ui/art.js).
    landmarks: [
      { c: 4, r: 1, id: 'castle', name: "Kellie's Castle" },
      { c: 1, r: 2, id: 'hill', name: 'Penang Hill' },
      { c: 8, r: 2, id: 'mosque', name: 'Crystal Mosque' },
      { c: 1, r: 4, id: 'caves', name: 'Batu Caves' },
      { c: 3, r: 4, id: 'towers', name: 'Twin Towers' },
      { c: 7, r: 5, id: 'forest', name: 'Taman Negara' },
      { c: 1, r: 8, id: 'fort', name: 'A Famosa' },
      { c: 5, r: 8, id: 'peak', name: 'Gunung Ledang' }
    ],
    // Start stops, one per pencil colour.
    starts: { blue: [3, 2], green: [6, 1], orange: [2, 6], purple: [7, 6] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Durian', k: 'Ketupat', w: 'Wau', b: 'Bunga Raya' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.RailsMapData = M;
})(typeof window !== 'undefined' ? window : globalThis);
