// Pip Ember & Ribbon chapter 5: the people of Bellmarch (not heroes). { name, color }. Shared people (fenn, ostra, board)
// are in people.js. Art: RPGRibbonArt.npc[id]() and face[id](pose) (art/ch5/people.js).
// c5_oldsailor is frozen (CONTRACT.md 5): Read rank 3, Soren's move, locked in ch5; the ch6-7 line puts him in the ch6
// town with the same move, open. c5_juno is the town person Lila Charms; the cheer helper in fights is hero `juno`.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/people.js',
    people: {
      c5_tessa: { name: 'Tessa the tailor', color: '#e07aa0' },   // the Lost Costume job; Show rank 2 (a tip)
      c5_bandleader: { name: 'Bandleader Rook', color: '#d9a441' }, // the Parade Panic job
      c5_patron: { name: 'Lord Pembry', color: '#8a6fc4' },     // a rich patron; Show rank 4 (a big tip)
      c5_doorman: { name: 'Gus the doorman', color: '#7a8aa6' }, // Ostra's stage door; Show rank 3 (he leaves his post)
      c5_clerk: { name: 'Harbor clerk Posy', color: '#5fa8a0' }, // Charm rank 2: opens her back stall
      c5_oldsailor: { name: 'Old sailor Bask', color: '#6b8fb3' }, // Read rank 3 (Soren's): locked until ch6
      c5_nell: { name: 'Nell the stage girl', color: '#f0a050' }, // the Stagehand hint, backstage
      c5_marlo: { name: 'Marlo', color: '#b5835a' },             // the dock market (shop)
      c5_cook: { name: 'Auntie Bea', color: '#e59a6b' },          // the troupe house (rest)
      c5_pia: { name: 'Pia', color: '#f2b84b' },                   // the square stalls (shop)
      c5_juno: { name: 'Juno the juggler', color: '#ff9f43' }    // Charm rank 3: follows as the cheer helper `juno`
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
