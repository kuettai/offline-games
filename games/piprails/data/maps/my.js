// Pip Rails: Malaysia, the classic map (Paris rules, no extra rule). Tables only (our own layout, not any published map).
// A 10 x 10 grid of points (52 stops and KL Sentral, 33 gaps, 11 sea points), column c (0-9, west to east) and row r (0-9, north to south).
// v1.222.0 (ver 3): start areas opened up (tools/piprails-startfix.js): swap 4,0 b <-> 5,1 w; orange start 2,6 -> 4,7, swap 6,0 d <-> 4,6 w.
// ver 4: the owner's play-test (few ways into KL Sentral, starts without all 4 shapes, 3 Wau in a row on row 0): the stop,
// landmark, flyover and start pattern of the Paris board (the owner's photo), turned and flipped (a photo point x, y goes to 9 - y, x), laid
// on our districts and coast; 6 stops that fell on the sea moved to land next to them, 1 flyover cell moved; diagonals
// both ways in every cell, as on the Paris board. Drafts and numbers: offline-apps-design/next-station/malaysia-v4/.
// v1.329.0 (still ver 4: no stop moves, so stop and link ids and old saves stay) (the owner: Tioman had 2 landmarks, Johor next to it none): the Twin Towers 9,8 (Tioman) trade spots with the
// Durian 5,8 (Johor), so each of the 8 districts holds one landmark (tools/piprails-mapcheck.js, spread).
(function (root) {
  'use strict';
  var M = {
    id: 'my', ver: 4, name: 'Malaysia', W: 10, H: 10, place: 'peninsula', rule: null,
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
      'w-kMw--M-d',
      'bd---bd-wk',
      '-bk-bd-d-.',
      '.k-wMw-wb.',
      '.-d-##k--.',
      'Mk-b##--Mw',
      '.-dw-bkdM-',
      '.dw-k-b-w-',
      'dM-kbM--kd',
      'b-..-w..bk'
    ],
    // Diagonal guides per grid cell (9 x 9; cell c,r has corners c..c+1, r..r+1).
    // '.' none, '\\' top-left to bottom-right, '/' top-right to bottom-left,
    // 'x' both (they cross, so only one may be drawn), 'O' a flyover: both, and they may cross.
    diagonals: [
      'xxOxxxxxx',
      'xxxxxxxxx',
      'xxxxxxOxx',
      'xxxxxxxxx',
      'xxxxxxxxx',
      'xxxxxxxOx',
      'xxxxxxxxx',
      'xxxOxxxxx',
      'xxxxxxxxx'
    ],
    // Flyovers on a gap: the straight guides through this empty point may cross here.
    flyPoints: [[7, 1], [6, 8], [2, 3], [1, 6]],
    // KL Sentral links out from each point round its 2 x 2 block (through gaps to the next stop).
    hub: { c0: 4, r0: 4, c: 4.5, r: 4.5, ring: [[3, 3], [4, 3], [5, 3], [6, 3], [3, 4], [6, 4], [3, 5], [6, 5], [3, 6], [4, 6], [5, 6], [6, 6]] },
    names: {
      A: 'Langkawi', B: 'Kota Bharu', C: 'Melaka', E: 'Johor Bahru',
      P: 'Penang', R: 'Perak', T: 'Terengganu', S: 'Selangor', H: 'Pahang', N: 'Negeri Sembilan', J: 'Johor', I: 'Tioman',
      K: 'KL Sentral'
    },
    corners: 'ABCE', mains: 'PRTSHNJI',
    // The 8 landmarks (the art key is in ui/art.js; ui/library.js draws the 5th, the Twin Towers).
    landmarks: [
      { c: 4, r: 3, id: 'castle', name: "Kellie's Castle" },
      { c: 7, r: 0, id: 'mosque', name: "Crystal Mosque" },
      { c: 3, r: 0, id: 'hill', name: "Penang Hill" },
      { c: 0, r: 5, id: 'caves', name: "Batu Caves" },
      { c: 5, r: 8, id: 'towers', name: "Twin Towers" },
      { c: 8, r: 5, id: 'forest', name: "Taman Negara" },
      { c: 1, r: 8, id: 'fort', name: "A Famosa" },
      { c: 8, r: 6, id: 'peak', name: "Gunung Ledang" }
    ],
    // Start stops, one per pencil colour.
    starts: { blue: [6, 7], green: [7, 3], orange: [2, 6], purple: [2, 2] },
    colors: ['blue', 'green', 'orange', 'purple'],
    shapeNames: { d: 'Durian', k: 'Ketupat', w: 'Wau', b: 'Bunga Raya' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
