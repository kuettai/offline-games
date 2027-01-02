// Pip Star Crew chapter 4 data: new items and gear (the Buried Lab). Owner: items job.
// Grades: c Common, r Rare, e Epic. who: heroes who can wear it (none = anyone).
// Bands (REVIEW A11): shop weapons ATK 15-20, shop prices 400-1,000. Rewards, drops and secrets have price 0.
// c4_pass is a key item used IN the Warden fight (fight: true, use: 'boss', breaks: 'shield': the Shield Core
// falls at once; ENGINE NEEDS E4). Key items are never sold and never used up outside that fight.
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/items.js',
    items: {
      c4_labgel: { name: 'Lab Gel', heal: 90, cure: true, price: 60, use: true, text: 'Heal 90 HP and clear Daze, Burn and Hush.' },
      c4_cell: { name: 'Spark Cell', en: 10, price: 70, use: true, text: 'A tiny battery. EN +10 for one hero.' },
      c4_wire: { name: 'Copper Wire', price: 22, junk: true, text: 'Bright old wire. Sells well.' },
      c4_bolt: { name: 'Old Bolt', price: 24, junk: true, text: 'A big lab bolt, a bit rusty.', left: 'bolt' },
      c4_rootbit: { name: 'Root Bit', price: 26, junk: true, text: 'A humming chip of root.' },
      c4_glass: { name: 'Glow Glass', price: 28, junk: true, text: 'Glass that glows a little in the dark.', left: 'glass' },
      c4_pass: { name: 'Caretaker Pass', key: true, fight: true, use: 'boss', breaks: 'shield', price: 0,
        text: 'An old lab card. In the Warden fight, its Shield Core falls.' },
      c4_notes: { name: "Joss's Notebook", key: true, price: 0, text: 'Survey notes in neat writing. Take it to Digger Moss.' }
    },
    gear: {
      c4_oldarm: { name: 'Old Cannon Arm', slot: 'weapon', grade: 'c', who: ['rook'], atk: 15, aim: 1, price: 0 },
      c4_novaarm: { name: 'Nova Arm', slot: 'weapon', grade: 'r', who: ['rook'], atk: 19, aim: 2, price: 820 },
      c4_caremesh: { name: 'Caretaker Mesh', slot: 'armor', grade: 'c', who: ['rook'], def: 6, hp: 10, price: 0 },
      c4_sentrycore: { name: 'Sentry Core', slot: 'armor', grade: 'r', who: ['rook'], def: 12, hp: 30, will: 3, price: 0 },
      c4_ionblaster: { name: 'Ion Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 18, aim: 3, price: 760 },
      c4_labwrench: { name: 'Lab Wrench', slot: 'weapon', grade: 'r', who: ['oda'], atk: 15, en: 4, price: 560 },
      c4_rootfists: { name: 'Root Breakers', slot: 'weapon', grade: 'r', who: ['bex'], atk: 20, price: 880 },
      c4_glowstaff: { name: 'Glow Staff', slot: 'weapon', grade: 'r', who: ['lumo'], atk: 15, en: 8, will: 2, price: 700 },
      c4_labcoat: { name: 'Lab Coat', slot: 'armor', grade: 'c', def: 10, hp: 18, will: 2, price: 420 },
      c4_rootmail: { name: 'Root Mail', slot: 'armor', grade: 'r', def: 14, hp: 24, price: 900 },
      c4_surveyor: { name: 'Surveyor Gear', slot: 'armor', grade: 'r', who: ['kip'], def: 13, hp: 22, aim: 3, dodge: 2, price: 0 },
      c4_wardenplate: { name: 'Warden Plate', slot: 'armor', grade: 'e', def: 18, hp: 36, will: 4, price: 0 },
      c4_dadlens: { name: 'Old Goggle Lens', slot: 'charm', grade: 'r', who: ['kip'], aim: 4, dodge: 2, price: 0 },
      c4_hushcharm: { name: 'Quiet Bell', slot: 'charm', grade: 'r', will: 6, hp: 10, price: 0 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
