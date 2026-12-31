// Pip Ember & Ribbon chapter 3: the people of the coast road and Bellmarch (not heroes). { name, color }.
// Shared people (fenn, ostra, board) are in people.js: Fenn and Madame Ostra come back in ch5, so they stay shared.
// Art: RPGRibbonArt.npc[id]() and face[id](pose) (art/ch3/people.js).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/people.js',
    people: {
      c3_ada: { name: 'Ada the carter', color: '#c98a4e' },    // Toll Bridge job; Read rank 2 (a hint and tea)
      c3_otto: { name: 'Otto the smith', color: '#d9534a' },   // the shop; Read rank 3 (his back room)
      c3_kell: { name: 'Kell the juggler', color: '#9a86c4' }, // Challenge rank 2: a duel for the Juggler's Pin
      c3_wes: { name: 'Wes', color: '#f3bf55' },               // the lamp boy; Lamp Oil job; Charm rank 2 (cheer helper)
      c3_rollo: { name: 'Rollo the busker', color: '#5fb8a0' },// Show rank 2: the crowd tips
      c3_mira: { name: 'Petra', color: '#e45c7c' },             // the Gull Inn (rest)
      c3_lark: { name: 'Lark the stagehand', color: '#8fb3d4' }// the boss hint in Stage Alley
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
