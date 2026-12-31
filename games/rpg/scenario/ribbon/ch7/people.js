// Pip Ember & Ribbon chapter 7: the people of Cinder Vale town, under the keep (not heroes). { name, color }.
// Shared people (varek, queen, hale, pim, fenn, ostra, board) are in people.js; c6_hask (ch6) marches home with the party.
// Art: RPGRibbonArt.npc[id]() and face[id](pose).
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/people.js',
    people: {
      c7_garrick: { name: 'Old Garrick', color: '#7d8a99' },   // the old gate guard (Challenge rank 5: a duel)
      c7_tilly: { name: 'Hettie', color: '#e58fb0' },            // a flower girl (Charm rank 4: a basket of gifts)
      c7_rowan: { name: 'Rowan the smith', color: '#c0602f' },  // the town forge (Read rank 5: the keep vault stock)
      c7_bettany: { name: 'Bettany', color: '#d9a05b' },        // the Ember Inn (rest)
      c7_jory: { name: 'Jory', color: '#a3b45a' },              // the bell-ringer boy (Lost Bells job)
      c7_maud: { name: 'Old Maud', color: '#9a7fb0' }            // the old teacher (the Vale quiz job; Show rank 4)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
