// Pip Ember & Ribbon chapter 7: drops, key items and gear (CONTRACT.md band ch7: weapon ATK 30-36, prices 2400-3600).
// Chest and boss gear may sit one step above the shop band: the Kiln Heart (the optional Old Kiln's drop) is Soren's best
// sword. The Queen's fixed gear (c7_queenblade, c7_queengown) goes with her (a guest) and is never sold.
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/items.js',
    items: {
      c7_crest: { name: 'Gold Crest', price: 120, junk: true, text: 'A gold-trimmed crest off a husk knight.' },
      c7_ash: { name: 'Shade Ash', price: 110, junk: true, text: 'Black ash, still a little warm.', left: 'puff' },
      c7_wick: { name: 'Gloom Wick', price: 115, junk: true, text: 'A wick that burns purple.', left: 'flame' },
      c7_shard: { name: 'Mirror Shard', price: 160, junk: true, text: 'It shows you upside down.', left: 'glass' },
      c7_gatekey: { name: 'Gate Key', key: true, price: 0, text: 'The great key of the keep gate.' },
      c7_crownband: { name: 'Crown-band', key: true, price: 0, text: "Varek's thin crown-band. He gave it back." },
      c7_bell: { name: 'Little Bell', key: true, price: 0, text: 'A bell from the bell tower. Jory lost it.' }
    },
    gear: {
      c7_kingsword: { name: 'King Road Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 32, aim: 3, price: 3000 },
      c7_kilnheart: { name: 'Kiln Heart', slot: 'weapon', arm: 'sword', grade: 'e', who: ['soren'], atk: 40, aim: 4, will: 4, price: 3600 },
      c7_starfan: { name: 'Star Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 30, aim: 4, dodge: 2, price: 2900 },
      c7_ribbonfan: { name: 'Ribbon Fan', slot: 'weapon', arm: 'fan', grade: 'r', who: ['lila'], atk: 35, aim: 4, dodge: 3, price: 3600 },
      c7_royaldrum: { name: 'Royal Drum', slot: 'weapon', arm: 'drum', grade: 'c', who: ['dob'], atk: 32, en: 3, price: 3000 },
      c7_thunderdrum: { name: 'Thunder Drum', slot: 'weapon', arm: 'drum', grade: 'r', who: ['dob'], atk: 36, en: 4, price: 3600 },
      c7_oathsword: { name: 'Oath Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['bram'], atk: 32, def: 3, price: 3100 },
      c7_wardmail: { name: 'Ward Mail', slot: 'armor', grade: 'c', def: 20, hp: 45, price: 2600 },
      c7_dancesilk: { name: 'Dance Silk', slot: 'armor', grade: 'r', who: ['lila'], def: 16, hp: 40, dodge: 4, price: 2800 },
      c7_shoalcrown: { name: 'Shoal Crown', slot: 'charm', grade: 'e', def: 6, hp: 60, will: 4, price: 3600 },
      c7_gatecharm: { name: 'Gate Charm', slot: 'charm', grade: 'r', def: 5, hp: 40, price: 2800 },
      c7_mooncharm: { name: 'Moon Charm', slot: 'charm', grade: 'c', en: 5, will: 3, price: 2400 },
      c7_queenblade: { name: "Queen's Blade", slot: 'weapon', arm: 'sword', grade: 'e', who: ['queen'], atk: 30, aim: 4, price: 0 },
      c7_queengown: { name: 'Moon Gown', slot: 'armor', grade: 'e', who: ['queen'], def: 14, hp: 30, price: 0 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
