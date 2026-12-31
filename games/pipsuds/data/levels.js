// Pip Suds level table (data only). One row a level:
// rows: rows of bubbles at the start; cols: colours; k: shots that pop nothing before the sponge bar comes down;
// pat: board shape (full, zig, gap, pyramid, stripes, wide); clump: chance a bubble copies a neighbour's colour.
// Bands: Rinse 1-5, Lather 6-12, Scrub 13-20, Soak 21-30. Tuned with tools/pipsuds-sim.js (human-like bot).
(function (root) {
  'use strict';
  var L = [
    // Rinse
    { rows: 3, cols: 3, k: 9, pat: 'stripes', clump: 0.7 },
    { rows: 4, cols: 3, k: 9, pat: 'full', clump: 0.7 },
    { rows: 4, cols: 3, k: 8, pat: 'pyramid', clump: 0.65 },
    { rows: 5, cols: 3, k: 8, pat: 'zig', clump: 0.65 },
    { rows: 5, cols: 4, k: 8, pat: 'stripes', clump: 0.65 },
    // Lather
    { rows: 5, cols: 4, k: 8, pat: 'full', clump: 0.55 },
    { rows: 5, cols: 4, k: 6, pat: 'gap', clump: 0.5 },
    { rows: 6, cols: 5, k: 6, pat: 'pyramid', clump: 0.5 },
    { rows: 6, cols: 5, k: 6, pat: 'zig', clump: 0.55 },
    { rows: 6, cols: 5, k: 6, pat: 'full', clump: 0.5 },
    { rows: 6, cols: 5, k: 6, pat: 'stripes', clump: 0.5 },
    { rows: 6, cols: 5, k: 5, pat: 'wide', clump: 0.5 },
    // Scrub
    { rows: 6, cols: 5, k: 5, pat: 'full', clump: 0.5 },
    { rows: 6, cols: 5, k: 5, pat: 'gap', clump: 0.4},
    { rows: 7, cols: 5, k: 5, pat: 'pyramid', clump: 0.45 },
    { rows: 7, cols: 5, k: 5, pat: 'zig', clump: 0.45 },
    { rows: 7, cols: 5, k: 6, pat: 'full', clump: 0.45 },
    { rows: 7, cols: 5, k: 5, pat: 'wide', clump: 0.45 },
    { rows: 7, cols: 5, k: 6, pat: 'stripes', clump: 0.45},
    { rows: 7, cols: 5, k: 5, pat: 'gap', clump: 0.4 },
    // Soak
    { rows: 7, cols: 5, k: 5, pat: 'full', clump: 0.4 },
    { rows: 7, cols: 6, k: 6, pat: 'stripes', clump: 0.4 },
    { rows: 8, cols: 5, k: 5, pat: 'pyramid', clump: 0.4 },
    { rows: 8, cols: 5, k: 5, pat: 'zig', clump: 0.4 },
    { rows: 8, cols: 6, k: 5, pat: 'full', clump: 0.45 },
    { rows: 8, cols: 6, k: 5, pat: 'wide', clump: 0.4 },
    { rows: 8, cols: 6, k: 5, pat: 'gap', clump: 0.4 },
    { rows: 8, cols: 6, k: 6, pat: 'zig', clump: 0.45},
    { rows: 8, cols: 6, k: 5, pat: 'full', clump: 0.4 },
    { rows: 9, cols: 6, k: 5, pat: 'full', clump: 0.5}
  ];
  var BANDS = [
    { id: 'rinse', name: 'Rinse', from: 1, to: 5 },
    { id: 'lather', name: 'Lather', from: 6, to: 12 },
    { id: 'scrub', name: 'Scrub', from: 13, to: 20 },
    { id: 'soak', name: 'Soak', from: 21, to: 30 }
  ];
  // Endless: start rows and colours; a new row every k shots that pop nothing; more colours as the score climbs.
  var ENDLESS = { rows: 5, cols: 4, k: 6, clump: 0.5, more: [[1500, 5], [4000, 6]] };
  var D = { LEVELS: L, BANDS: BANDS, ENDLESS: ENDLESS };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.SudsLevels = D;
})(typeof window !== 'undefined' ? window : globalThis);
