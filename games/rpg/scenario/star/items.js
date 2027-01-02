// Pip Star Crew data: items (stack in the item pouch) and gear (weapon, armor, charm; one in the bag each).
// Owner: items job. Grades: c Common, r Rare, e Epic. `who`: heroes who can wear it (none = anyone).
(function (root) {
  'use strict';
  var T = {
    file: 'items.js',
    items: {
      mendgel: { name: 'Mend Gel', heal: 25, cure: true, price: 12, use: true, text: 'Heal 25 HP and clear Daze and Burn.' },
      grease: { name: 'Pump Grease', en: 6, price: 15, use: true, text: 'EN +6.' },
      grit: { name: 'Grit', price: 4, junk: true, text: 'Sand grit. Sells for a little.', left: 'pebble' },
      dust: { name: 'Moth Dust', price: 6, junk: true, text: 'Soft dust. Sells for a little.', left: 'puff' },
      shard: { name: 'Glass Shard', price: 8, junk: true, text: 'A crab shell piece.', left: 'glass' },
      scrap: { name: 'Rust Scrap', price: 10, junk: true, text: 'Old beetle plate.', left: 'bolt' },
      goggles: { name: 'Lost Goggles', key: true, price: 0, text: 'A boy lost these. Take them back to town.' },
      tamcrate: { name: "Tam's Crate", key: true, price: 0, text: 'A crate from the sand. Take it to Tam in town.' }
    },
    gear: {
      pea: { name: 'Pea Blaster', slot: 'weapon', grade: 'c', who: ['kip'], atk: 2, price: 20 },
      brass: { name: 'Brass Blaster', slot: 'weapon', grade: 'c', who: ['kip'], atk: 4, aim: 1, price: 60 },
      coil: { name: 'Coil Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 6, aim: 2, price: 120 },
      wrench: { name: 'Old Wrench', slot: 'weapon', grade: 'c', who: ['oda'], atk: 1, price: 15 },
      heavywrench: { name: 'Heavy Wrench', slot: 'weapon', grade: 'c', who: ['oda'], atk: 4, price: 55 },
      vest: { name: 'Scout Vest', slot: 'armor', grade: 'c', def: 1, price: 15 },
      coat: { name: 'Clinic Coat', slot: 'armor', grade: 'c', def: 1, hp: 4, price: 20 },
      dunecoat: { name: 'Dune Coat', slot: 'armor', grade: 'c', def: 3, hp: 6, price: 50 },
      rustplate: { name: 'Rust Plate', slot: 'armor', grade: 'r', def: 5, hp: 4, dodge: -1, price: 90 },
      lampcharm: { name: 'Lamp Charm', slot: 'charm', grade: 'r', en: 3, will: 2, price: 60 },
      pumpgear: { name: 'Pump Gear', slot: 'charm', grade: 'r', en: 2, def: 1, price: 80 },
      frostlens: { name: 'Frost Lens', slot: 'charm', grade: 'r', who: ['kip'], aim: 3, en: 2, price: 80 },
      windcharm: { name: 'Wind Charm', slot: 'charm', grade: 'r', aim: 1, dodge: 2, en: 2, price: 70 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
