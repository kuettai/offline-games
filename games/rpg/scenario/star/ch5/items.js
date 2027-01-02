// Pip Star Crew chapter 5 data: Cold Moon items and gear. Owner: items job.
// Bands (REVIEW A11): shop weapon ATK 21-27, prices 800-1,800. Grades: c Common, r Rare, e Epic. Guest gear: price 0, who joss.
// Sunstone's `combo` (combo damage +15%) is a stat the engine does not read yet (HANDOVER ENGINE NEEDS).
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/items.js',
    items: {
      c5_thawgel: { name: 'Thaw Gel', heal: 120, cure: true, price: 70, use: true, text: 'Heal 120 HP and clear Daze, Burn and Chill.' },
      c5_moongel: { name: 'Moon Gel', heal: 240, price: 150, use: true, text: 'Heal 240 HP.' },
      c5_sunleaf: { name: 'Sunleaf', raise: 30, price: 200, use: true, text: 'A warm leaf. Wakes a fallen hero with 30% HP.' },
      c5_iceshard: { name: 'Ice Shard', price: 30, junk: true, text: 'A shard that never melts. Sells well.', left: 'icebit' },
      c5_ventdust: { name: 'Vent Dust', price: 34, junk: true, text: 'Warm grey dust from the vents.', left: 'puff' },
      c5_rimeshell: { name: 'Rime Shell', price: 40, junk: true, text: 'A frosty beetle plate.', left: 'icebit' },
      c5_crystal: { name: 'Moon Crystal', price: 60, junk: true, text: 'A clear blue crystal.', left: 'glass' },
      c5_frostfur: { name: 'Frost Fur', price: 48, junk: true, text: 'Thick white fur. Very warm.', left: 'icebit' },
      c5_coil: { name: 'Drone Coil', price: 44, junk: true, text: 'A coil from an old vault drone.', left: 'bolt' },
      c5_seedpod: { name: 'Seed Pod', key: true, price: 0, text: 'A frozen seed pod. Pim the keeper-bot wants five.' },
      c5_drillcart: { name: 'Drill Cart', key: true, price: 0, text: 'An old cart with a big drill. Cuts ice roads.' },
      c5_firstseed: { name: 'First Seed', key: true, price: 0, text: 'The first air plant seed. Oda keeps it safe.' },
      c5_gsscroll: { name: 'Green Shield scroll', key: true, price: 0, text: 'Mend All, Song and Shield Wall in a row. For when Rook-7 is back.' },
      c5_starchart: { name: 'Star Chart', key: true, price: 0, text: 'An old chart. A comet is drawn on it.' }
    },
    gear: {
      c5_rimeblaster: { name: 'Rime Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 24, aim: 3, price: 1500 },
      c5_moonwrench: { name: 'Moon Wrench', slot: 'weapon', grade: 'c', who: ['oda'], atk: 21, en: 2, price: 1100 },
      c5_glacierfists: { name: 'Glacier Fists', slot: 'weapon', grade: 'r', who: ['bex'], atk: 27, price: 1800 },
      c5_starstaff: { name: 'Star Staff', slot: 'weapon', grade: 'c', who: ['lumo'], atk: 21, en: 3, price: 1200 },
      c5_echostaff: { name: 'Echo Staff', slot: 'weapon', grade: 'r', who: ['lumo'], atk: 23, en: 4, will: 3, price: 1400 },
      c5_furcoat: { name: 'Fur Coat', slot: 'armor', grade: 'c', def: 12, hp: 30, price: 900 },
      c5_ventplate: { name: 'Vent Plate', slot: 'armor', grade: 'r', def: 16, hp: 24, dodge: -1, price: 1400 },
      c5_keepercloak: { name: "Keeper's Cloak", slot: 'armor', grade: 'r', def: 15, hp: 36, will: 4, price: 1600 },
      c5_snowboots: { name: 'Snow Boots', slot: 'charm', grade: 'r', dodge: 4, hp: 16, price: 800 },
      c5_sunstone: { name: 'Sunstone', slot: 'charm', grade: 'e', combo: 15, en: 3, price: 1800 },
      c5_heatcoat: { name: 'Heater Coat', slot: 'armor', grade: 'r', def: 14, hp: 30, resist: { frost: 0.5, spark: 1.25 }, price: 1500 },
      c5_warmstone: { name: 'Warm Stone', slot: 'charm', grade: 'r', hp: 12, resist: { frost: 0.5 }, price: 900 },
      c5_surveyrod: { name: "Surveyor's Rod", slot: 'weapon', grade: 'c', who: ['joss'], atk: 10, price: 0 },
      c5_surveycoat: { name: "Surveyor's Coat", slot: 'armor', grade: 'c', who: ['joss'], def: 8, hp: 10, price: 0 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
