// Pip Ember & Ribbon chapter 1: the people of the keep and Millbrook (not heroes). { name, color }.
// Shared people (varek, queen, hale, board) are in people.js. Art: RPGRibbonArt.npc[id]() and face[id](pose).
(function (root) {
  'use strict';
  var T = {
    file: 'ch1/people.js',
    people: {
      c1_nessa: { name: 'Nessa', color: '#c97b63' },        // a keep maid; shows Soren the servants' door
      c1_tobb: { name: 'Old Tobb', color: '#9a8576' },      // a coal miner (Read rank 1; Lost Pick job)
      c1_sella: { name: 'Sella the smith', color: '#e07a3f' }, // the shop (Read rank 2: her back room)
      c1_marta: { name: 'Marta', color: '#d9a05b' },        // the Kettle Inn (rest)
      c1_wick: { name: 'Wick', color: '#a3b45a' },          // a farm boy (Read rank 1; Crow Bell job)
      c1_brin: { name: 'Brin the pass guard', color: '#6f8fa6' } // Challenge rank 1: a duel for the Guard Charm
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
