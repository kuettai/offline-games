// Pip Star Crew chapter 6 data: The Drift items and the final gear. Owner: items job.
// Grades: c Common, r Rare, e Epic, l Legend. who: heroes who can wear it (none = anyone).
// Lumo is c3_lumo and Rook-7 is c4_rook (ids from the ch3 / ch4 lines; see HANDOVER.md cross refs).
// New gear fields (ENGINE NEEDS): combo (combo damage +%), guard (a status id this charm keeps off).
// Letters are key items for the Last Letters job; the Drift Pass opens the Arena early; the Caretaker Key and the
// Gardener's Seed are story keys (shown in the bag, never sold).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/items.js',
    items: {
      c6_stargel: { name: 'Star Gel', heal: 160, cure: true, price: 90, use: true, text: 'Heal 160 HP and clear Daze and Burn.' },
      c6_ringcell: { name: 'Ring Cell', en: 15, price: 120, use: true, text: 'A small power cell. EN +15.' },
      c6_lifedew: { name: 'Life Dew', revive: 50, price: 300, use: true, text: 'Wakes a fallen hero with half HP.' },
      c6_ringbolt: { name: 'Ring Bolt', price: 40, text: 'A big station bolt. Sells well.' },
      c6_hushdust: { name: 'Quiet Dust', price: 45, text: 'Grey dust from a Hush Mote.' },
      c6_starglass: { name: 'Star Glass', price: 55, text: 'A chip of a station window.' },
      c6_vineknot: { name: 'Vine Knot', price: 50, text: 'A tough knot of sky vine.' },
      c6_letter_ivy: { name: 'Letter for Ivy', key: true, price: 0, text: 'To Old Ivy, Ember Dome.' },
      c6_letter_nell: { name: 'Letter for Nell', key: true, price: 0, text: 'To Nell the cook, Wellspring.' },
      c6_letter_salt: { name: 'Letter for the boat', key: true, price: 0, text: 'To the library boat, Saltmarket.' },
      c6_letter_moon: { name: 'Letter for the base', key: true, price: 0, text: 'To the singer at Brindle Base.' },
      c6_driftpass: { name: 'Drift Pass', key: true, price: 0, text: 'A station pass. The Arena lets you in.' },
      c6_carekey: { name: 'Caretaker Key', key: true, price: 0, text: "Rook-7's old key. It means: listen." },
      c6_gardenseed: { name: "Gardener's Seed", key: true, price: 0, text: 'A gift from the Gardener. It hums a happy hum.' }
    },
    gear: {
      c6_ringblaster: { name: 'Ring Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 26, aim: 3, price: 1400 },
      c6_starblaster: { name: 'Star Blaster', slot: 'weapon', grade: 'e', who: ['kip'], atk: 34, aim: 5, en: 4, price: 2600 },
      c6_gardenwrench: { name: 'Garden Wrench', slot: 'weapon', grade: 'r', who: ['oda'], atk: 22, will: 3, en: 4, price: 1300 },
      c6_ringfists: { name: 'Ring Fists', slot: 'weapon', grade: 'r', who: ['bex'], atk: 30, price: 1400 },
      c6_dawnfists: { name: 'Dawn Fists', slot: 'weapon', grade: 'e', who: ['bex'], atk: 40, def: 3, price: 2800 },
      c6_skystaff: { name: 'Sky Staff', slot: 'weapon', grade: 'r', who: ['c3_lumo'], atk: 18, en: 8, will: 3, price: 1400 },
      c6_novacannon: { name: 'Nova Cannon', slot: 'weapon', grade: 'e', who: ['c4_rook'], atk: 36, aim: 4, price: 2800 },
      c6_driftsuit: { name: 'Drift Suit', slot: 'armor', grade: 'c', def: 16, hp: 40, price: 1100 },
      c6_ringplate: { name: 'Ring Plate', slot: 'armor', grade: 'r', who: ['bex', 'c4_rook'], def: 24, hp: 70, price: 1800 },
      c6_starcloak: { name: 'Star Cloak', slot: 'armor', grade: 'e', def: 18, hp: 50, dodge: 6, will: 4, price: 2400 },
      c6_postmark: { name: 'Postmark Charm', slot: 'charm', grade: 'r', combo: 5, en: 3, price: 900 },
      c6_quietbell: { name: 'Quiet Bell', slot: 'charm', grade: 'e', will: 6, guard: 'c4_hush', price: 1600 },
      c6_ringstar: { name: 'Ring Star', slot: 'charm', grade: 'l', hp: 30, atk: 6, def: 6, aim: 3, dodge: 3, will: 3, en: 6, price: 5000 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
