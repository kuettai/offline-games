// Pip Ember & Ribbon chapter 2: the people of Pell (not heroes). { name, color }.
// Shared people (pim, fenn, board) are in people.js. Dob shows up here as a person (c2_dob): he joins as a hero in ch3.
// Art: RPGRibbonArt.npc[id]() and face[id](pose) (art/ch2/people.js).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/people.js',
    people: {
      c2_gorm: { name: 'Gorm the fisher', color: '#5f93a8' },   // Lost Net job; Show rank 1 (tips)
      c2_tam: { name: 'Tam', color: '#5fb8a0' },                // a fisher kid; Gull Thief job; Charm rank 1 (cheer helper)
      c2_reed: { name: 'Mother Reed', color: '#e3a93f' },       // the sea shop
      c2_wen: { name: 'Old Wen', color: '#8e78ad' },            // the lamp keeper; Show rank 2 (his lamp loft opens)
      c2_ivy: { name: 'Ivy', color: '#e45c7c' },                // the Shell Inn (rest)
      c2_dob: { name: 'Dob', color: '#ffb547' },                // Pell's drummer boy
      c2_sal: { name: 'Old Sal', color: '#3aa6a6' }             // a retired diver; the boss hint in the Sea Cave
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
