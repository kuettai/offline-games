// Pip Ember & Ribbon chapter 2: drops, key items and gear (CONTRACT.md band ch2: Lila's weapon ATK 2-6, prices 20-120).
// Lila is alone this chapter, so every weapon is hers (who: ['lila'], arm: 'fan'). The Pearl Bell is the boss drop.
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/items.js',
    items: {
      c2_seaglass: { name: 'Sea Glass', price: 4, junk: true, text: 'A smooth green stone from a Snapkin cup.', left: 'glass' },
      c2_quill: { name: 'Gull Quill', price: 6, junk: true, text: 'A long white feather.', left: 'feather' },
      c2_netrope: { name: 'Net Rope', price: 7, junk: true, text: 'Old fishing rope. Still strong.' },
      c2_searibbon: { name: 'Sea Ribbon', price: 9, junk: true, text: 'A strip of shiny kelp. Lila likes it.' },
      c2_crabshell: { name: 'Crab Shell', price: 14, junk: true, text: 'A big red shell. Sells well.', left: 'pebble' },
      c2_whistle: { name: "Tam's Whistle", key: true, price: 0, text: 'A tin whistle. The gulls took it from Tam.' },
      c2_biscuit: { name: 'Sea Biscuit', heal: 20, price: 8, use: true, text: 'Heal 20 HP. Crunchy.' }
    },
    gear: {
      c2_shellfan: { name: 'Shell Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 4, aim: 1, price: 50 },
      c2_gullfan: { name: 'Gull Fan', slot: 'weapon', arm: 'fan', grade: 'r', who: ['lila'], atk: 6, dodge: 1, price: 120 },
      c2_sailwrap: { name: 'Sail Wrap', slot: 'armor', grade: 'c', who: ['lila'], def: 3, hp: 5, price: 45 },
      c2_netvest: { name: 'Net Vest', slot: 'armor', grade: 'r', who: ['lila'], def: 4, hp: 8, dodge: 1, price: 85 },
      c2_seacharm: { name: 'Sea Charm', slot: 'charm', grade: 'r', aim: 2, dodge: 2, price: 70 },
      c2_ribbonband: { name: 'Ribbon Band', slot: 'charm', grade: 'r', hp: 8, def: 1, price: 60 },
      c2_pearlbell: { name: 'Pearl Bell', slot: 'charm', grade: 'r', en: 2, will: 2, dodge: 1, price: 90 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
