// Pip Rails: Malaysia B, the night map of Malaysia (v1.212.0). Tables only; the rest (districts, names, rule) is
// Malaysia's (data/maps/my.js). Drafted by tools/piprails-mapb.js (seed 11, draft 17): the landmarks, starts, shapes and flyovers moved.
// v1.220.0 (ver 2): 4 shape swaps spread each shape over both halves (Bunga Raya was 10 of 11 in the east, Wau 8 in the west).
// v1.222.0 (ver 3): start areas opened up (tools/piprails-startfix.js): blue start 9,5 -> 5,7.
// ver 4: the Paris board's pattern as on Malaysia A, flipped the other way (a photo point x, y goes to y, 9 - x), so every
// landmark and start and most flyovers sit elsewhere than on A; 6 stops off the sea, 1 flyover cell and 2 flyover gaps moved,
// and a landmark swapped with the Ketupat next to it so every start has a landmark one stretch away (the worlds' rule);
// Batu Caves and Kellie's Castle trade spots so no landmark sits where it is on A.
// v1.329.0 (still ver 4: stop and link ids and old saves stay) (the owner: 2 landmarks in a district, none next door): Kellie's Castle 0,5 (Selangor) trades spots with the
// Ketupat 5,2 (Perak), Gunung Ledang 6,8 (Johor) with the Durian 8,8 (Tioman): one landmark a district (mapcheck spread).
(function (root) {
  'use strict';
  var M = {
    id: 'myb', base: 'my', ver: 4, name: 'Malaysia B', night: true,
    bands: [100, 120, 140, 160, 180],   // the Paris bands, as Malaysia A: bot mean 160 (A 155), ver 4
    shapes: [
      'kb-w--kw-b',
      'Mk--db--Md',
      '-w-b-M--d.',
      '.dMkb-wd-.',
      '.w--##bkM.',
      'k--k##-d-k',
      '.bw-wMw---',
      '.-d-db-kb-',
      'kw-db-dkMb',
      'dM..-w..-w'
    ],
    diagonals: [
      'xxxxxxOxx',
      'xxxxxxxxx',
      'xxxxxxxxx',
      'xOxxxxxxx',
      'xxxxxxxxx',
      'xxxxxxxxx',
      'xxOxxxxxx',
      'xxxxxxOxx',
      'xxxxxxxxx'
    ],
    flyPoints: [[2, 8], [3, 1], [8, 6], [7, 2]],
    landmarks: [
      { c: 5, r: 2, id: 'castle', name: "Kellie's Castle" },
      { c: 8, r: 1, id: 'mosque', name: "Crystal Mosque" },
      { c: 0, r: 1, id: 'hill', name: "Penang Hill" },
      { c: 2, r: 3, id: 'caves', name: "Batu Caves" },
      { c: 5, r: 6, id: 'towers', name: "Twin Towers" },
      { c: 8, r: 4, id: 'forest', name: "Taman Negara" },
      { c: 1, r: 9, id: 'fort', name: "A Famosa" },
      { c: 8, r: 8, id: 'peak', name: "Gunung Ledang" }
    ],
    starts: { blue: [3, 2], green: [2, 6], orange: [7, 3], purple: [7, 7] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
