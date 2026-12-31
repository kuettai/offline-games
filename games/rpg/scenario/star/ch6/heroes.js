// Pip Star Crew chapter 6 data: techs Kip and Oda learn in chapter 6 (REVIEW B3: ch6 snap3 for Kip, secondwind for Oda).
// learnAdd is merged into heroes.X.learn by star.js (ENGINE NEEDS); the ch1/ch2 hero files are never edited.
// No new heroes. Rook-7 (rook, ch4 line) comes back mid Hush Core fight at heroes.rook.back (24) or party average - 1.
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/heroes.js',
    learnAdd: { kip: [[24, 'snap3']], oda: [[26, 'secondwind']] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
