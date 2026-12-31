// Pip Ember & Ribbon chapter 4: the people of the exile camp, the Shade Wood and the Old Shrine (not heroes). { name, color }.
// Shared people (varek, queen, hale, board) are in people.js. Art: RPGRibbonArt.npc[id]() and face[id](pose) (art/ch4/people.js).
// c4_shrinemaid is frozen (CONTRACT.md 5): Charm rank 2, Lila's move, locked in ch4; the ch6-7 line puts her in the ch6
// town with the same move, open. c4_shadow is The Shade as a story actor (its face is the cast's Shade portrait).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/people.js',
    people: {
      c4_orla: { name: 'Captain Orla', color: '#6f8fa6' },   // the exile camp's captain (Challenge rank 3; Orla's Drill riddle)
      c4_odo: { name: 'Old Odo', color: '#a0805a' },         // the quartermaster: the camp shop (Read rank 3: his back tent)
      c4_tamm: { name: 'Tamm the cook', color: '#e08a4f' },  // the mess tent (rest)
      c4_wren: { name: 'Wren', color: '#8fb85a' },           // a camp girl, a healer's helper (Moon Herbs job)
      c4_corin: { name: 'Corin', color: '#c9a25b' },         // a young guard (The Lost Scout job; Read rank 2)
      c4_lark: { name: 'Linnet the scout', color: '#7aa37a' }, // Corin's sister; the Lantern Stag hint at the glade
      c4_keeper: { name: 'The shrine keeper', color: '#9c8fb5' }, // the shrine yard (rest; Read rank 4)
      c4_tilly: { name: 'Tilly', color: '#e3a93f' },         // the bell girl: the shrine yard shop
      c4_ansel: { name: 'Brother Ansel', color: '#7d6b9e' }, // the Shade hint at the shrine door
      c4_shrinemaid: { name: 'Mira, the shrine maid', color: '#d98fb0' }, // Charm rank 2 (Lila's): locked until ch6
      c4_shadow: { name: 'The Shade', color: '#4b3f8f' }      // the story actor (scenes c4_shade, c4_truth)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
