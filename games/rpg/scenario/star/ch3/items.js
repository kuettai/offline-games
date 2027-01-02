// Pip Star Crew chapter 3 data: new items and gear (Salt Sea). Owner: items job.
// Grades: c Common, r Rare. who: heroes who can wear it (none = anyone). Bands (REVIEW A11): shop weapons ATK 10-14,
// prices 200-600. Lumo's start gear (Reed Staff, Library Robe) is below the band on purpose and is not sold.
// Scrolls have `book: comboId` (ENGINE NEEDS 6: gaining one puts that combo in the Combo Book).
// Orla's three notes are the Books Overboard job (ENGINE NEEDS 7: a job need of { items: [...] }).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/items.js',
    items: {
      c3_seagel: { name: 'Sea Gel', heal: 80, cure: true, price: 45, use: true, text: 'Heal 80 HP and clear Daze, Burn and Chill.' },
      c3_tonic: { name: 'Star Tonic', en: 12, price: 50, use: true, text: 'Get back 12 EN.' },
      c3_saltrock: { name: 'Salt Rock', price: 20, junk: true, text: 'A clean pink salt rock. Sells well.', left: 'pebble' },
      c3_pearl: { name: 'Pearl', price: 30, junk: true, text: 'A small round pearl.' },
      c3_eelskin: { name: 'Eel Skin', price: 24, junk: true, text: 'Smooth and blue. Stalls buy it.' },
      c3_reefshell: { name: 'Reef Shell', price: 22, junk: true, text: 'A hard spiral shell.', left: 'pebble' },
      c3_jellydrop: { name: 'Jelly Drop', price: 18, junk: true, text: 'A wobbly drop. It glows a bit.' },
      c3_note1: { name: "Orla's Note: Roots", key: true, price: 0, text: '"The helper drinks deep. Teach it to stop."' },
      c3_note2: { name: "Orla's Note: Air", key: true, price: 0, text: '"Air is for all domes, not one."' },
      c3_note3: { name: "Orla's Note: Song", key: true, price: 0, text: 'A song with no last verse.' },
      c3_lancescroll: { name: 'Sun Lance Scroll', key: true, book: 'sunlance', price: 0, text: 'Spark + Charge, side by side.' },
      c3_hammerscroll: { name: 'Heat Hammer Scroll', key: true, book: 'heathammer', price: 0, text: 'Spark + Clang, side by side.' },
      c3_dropscroll: { name: 'Thunder Drop Scroll', key: true, book: 'thunderdrop', price: 0, text: 'Gust FIRST, then Snap.' },
      c3_skiffkey: { name: 'Skiff Key', key: true, price: 0, text: 'Starts the Salt Skiff. It can cross the salt sea.' }
    },
    gear: {
      c3_reedstaff: { name: 'Reed Staff', slot: 'weapon', grade: 'c', who: ['lumo'], atk: 3, en: 1, price: 40 },
      c3_coralstaff: { name: 'Coral Staff', slot: 'weapon', grade: 'c', who: ['lumo'], atk: 10, en: 3, price: 240 },
      c3_brinestaff: { name: 'Brine Staff', slot: 'weapon', grade: 'r', who: ['lumo'], atk: 14, en: 5, will: 2, price: 600 },
      c3_harpoon: { name: 'Harpoon Blaster', slot: 'weapon', grade: 'c', who: ['kip'], atk: 11, aim: 2, price: 280 },
      c3_anchorwrench: { name: 'Anchor Wrench', slot: 'weapon', grade: 'c', who: ['oda'], atk: 10, price: 240 },
      c3_tidefists: { name: 'Tide Fists', slot: 'weapon', grade: 'c', who: ['bex'], atk: 12, price: 300 },
      c3_robe: { name: 'Library Robe', slot: 'armor', grade: 'c', def: 2, hp: 6, will: 1, price: 40 },
      c3_saltmail: { name: 'Salt Mail', slot: 'armor', grade: 'c', def: 8, hp: 14, price: 280 },
      c3_sailcoat: { name: 'Sail Coat', slot: 'armor', grade: 'r', def: 6, hp: 10, dodge: 3, price: 230 },
      c3_brineboots: { name: 'Brine Boots', slot: 'charm', grade: 'r', def: 3, hp: 16, dodge: 2, price: 200 },
      c3_impcharm: { name: 'Imp Charm', slot: 'charm', grade: 'r', aim: 2, en: 3, price: 150 },
      c3_pearlcharm: { name: 'Pearl Charm', slot: 'charm', grade: 'r', hp: 8, will: 3, en: 2, price: 160 },
      c3_kelpwrap: { name: 'Kelp Wrap', slot: 'armor', grade: 'c', def: 6, hp: 10, resist: { frost: 0.5 }, price: 260 },
      c3_eelcharm: { name: 'Eel Skin Charm', slot: 'charm', grade: 'r', hp: 8, will: 1, resist: { snap: 0.5 }, price: 180 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
