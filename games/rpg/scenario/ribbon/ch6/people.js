// Pip Ember & Ribbon chapter 6: the people of Thornfield Camp and the front (not heroes). { name, color }.
// Shared people (varek, queen, hale, pim, fenn, ostra, board) are in people.js. Art: RPGRibbonArt.npc[id]() and face[id](pose).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/people.js',
    people: {
      c6_hask: { name: 'General Hask', color: '#8c7a6b' },   // Bram's old friend; ch6 end boss (spared), ch7 marches home with them
      c6_quill: { name: 'Quill', color: '#b0895a' },          // the camp quartermaster (Show rank 4: leaves his post, tips)
      c6_tull: { name: 'Corporal Tull', color: '#6f8fa6' },    // a young camp soldier (Challenge rank 4: a duel)
      c6_ivy: { name: 'Ivy the scout', color: '#7fa65a' },     // a scout girl (Charm rank 4: shows the hill path)
      c6_bess: { name: 'Bess the smith', color: '#d0703f' },   // the camp forge (Read rank 4: her wagon of old stock)
      c6_ada: { name: 'Ada', color: '#d9a05b' },               // the camp cook (rest)
      c6_corin: { name: 'Corin', color: '#e0b84a' }            // the camp drummer boy (Lost Drum Skin job)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
