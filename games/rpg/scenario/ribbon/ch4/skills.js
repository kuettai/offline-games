// Pip Ember & Ribbon chapter 4: the one new tech, Soren's Calm Ember (DESIGN 2.1 arc 3: he learns to hold the Shade calm).
// The foes mock gives it as the Shade's drop ("Shade Ember"); here it is learned by level (ch4/heroes.js learnAdd, Lv 15),
// so a player who beats the Shade has it. calm: 'self' = it ends Shaded on Soren himself (ENGINE-NEEDS ch4 #3).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/skills.js',
    techs: {
      calmember: { name: 'Calm Ember', kind: 'tech', el: 'ember', cost: 6, power: 34, calm: 'self', target: 'foe',
        text: 'A slow, warm cut. Counts as Ember. Ends his own Shaded.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
