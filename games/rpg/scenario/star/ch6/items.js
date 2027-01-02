// Pip Star Crew chapter 6 data: The Drift items and the final gear. Owner: items job.
// Grades: c Common, r Rare, e Epic, l Legend. who: heroes who can wear it (none = anyone). REVIEW A11 band for ch6:
// shop weapons ATK 28-34, prices 1,500-3,000; chest and secret gear sits above the band.
// New gear fields (ENGINE NEEDS): combo (combo damage +%), guard (a status this charm keeps off).
// Drift Pass: the Ring Repair reward, a charm (the Arena is out for now, CH3-6-RULINGS 9).
// The Caretaker Key and the Gardener's Seed are story keys (shown in the bag, never sold).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/items.js',
    items: {
      c6_stargel: { name: 'Star Gel', heal: 160, cure: true, price: 90, use: true, text: 'Heal 160 HP and clear Daze and Burn.' },
      c6_ringcell: { name: 'Ring Cell', en: 15, price: 120, use: true, text: 'A small power cell. EN +15.' },
      c6_lifedew: { name: 'Life Dew', raise: 50, price: 300, use: true, text: 'Wakes a fallen hero with half HP.' },
      c6_ringbolt: { name: 'Ring Bolt', price: 40, junk: true, text: 'A big station bolt. Sells well.', left: 'bolt' },
      c6_hushdust: { name: 'Quiet Dust', price: 45, junk: true, text: 'Grey dust from a Hush Mote.', left: 'puff' },
      c6_starglass: { name: 'Star Glass', price: 55, junk: true, text: 'A chip of a station window.', left: 'glass' },
      c6_vineknot: { name: 'Vine Knot', price: 50, junk: true, text: 'A tough knot of sky vine.' },
      c6_carekey: { name: 'Caretaker Key', key: true, price: 0, text: "Rook-7's old key. Now it means: listen." },
      c6_gardenseed: { name: "Gardener's Seed", key: true, price: 0, text: 'A gift from the Gardener. It hums a happy hum.' }
    },
    gear: {
      c6_ringblaster: { name: 'Ring Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 30, aim: 3, price: 1700 },
      c6_starblaster: { name: 'Star Blaster', slot: 'weapon', grade: 'e', who: ['kip'], atk: 36, aim: 5, en: 4, price: 3000 },
      c6_gardenwrench: { name: 'Garden Wrench', slot: 'weapon', grade: 'r', who: ['oda'], atk: 28, will: 3, en: 4, price: 1600 },
      c6_ringfists: { name: 'Ring Fists', slot: 'weapon', grade: 'r', who: ['bex'], atk: 34, price: 1900 },
      c6_dawnfists: { name: 'Dawn Fists', slot: 'weapon', grade: 'e', who: ['bex'], atk: 40, def: 3, price: 3000 },
      c6_skystaff: { name: 'Sky Staff', slot: 'weapon', grade: 'r', who: ['lumo'], atk: 28, en: 8, will: 3, price: 1800 },
      c6_novacannon: { name: 'Nova Cannon', slot: 'weapon', grade: 'e', who: ['rook'], atk: 38, aim: 4, price: 3000 },
      c6_driftsuit: { name: 'Drift Suit', slot: 'armor', grade: 'c', def: 16, hp: 40, price: 1500 },
      c6_ringplate: { name: 'Ring Plate', slot: 'armor', grade: 'r', who: ['bex', 'rook'], def: 24, hp: 70, price: 2200 },
      c6_starcloak: { name: 'Star Cloak', slot: 'armor', grade: 'e', def: 20, hp: 50, dodge: 6, will: 4, price: 2800 },
      c6_insulsuit: { name: 'Insul Suit', slot: 'armor', grade: 'r', def: 18, hp: 44, resist: { snap: 0.5 }, price: 2000 },
      c6_postmark: { name: 'Postmark Charm', slot: 'charm', grade: 'r', combo: 5, en: 3, price: 1500 },
      c6_quietbell: { name: 'Calm Bell', slot: 'charm', grade: 'e', will: 6, guard: 'hush', price: 2400 },
      c6_driftpass: { name: 'Drift Pass', slot: 'charm', grade: 'e', hp: 20, en: 6, aim: 2, dodge: 2, price: 2000 },
      c6_ringstar: { name: 'Ring Star', slot: 'charm', grade: 'l', hp: 30, atk: 6, def: 6, aim: 3, dodge: 3, will: 3, en: 6, price: 3000 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
