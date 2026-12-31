// Pip Ember & Ribbon chapter 4: no new hero (Bram is the skeleton's, joins at Lv 11 in scene c4_meet with gives.join).
// learnAdd (CONTRACT.md 1): Soren learns Calm Ember at Lv 15, from chapter 4 on.
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/heroes.js',
    learnAdd: { soren: [[15, 'calmember']] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
