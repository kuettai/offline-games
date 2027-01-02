// Pip Star Crew chapter 2 data: new items and gear (Wind Road). Owner: items job.
// Grades: c Common, r Rare. who: heroes who can wear it (none = anyone). Guest gear has price 0 and who: mara.
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/items.js',
    items: {
      cookgel: { name: "Cook's Gel", heal: 45, cure: true, price: 25, use: true, text: 'Heal 45 HP and clear Daze and Burn.' },
      wingdust: { name: 'Wing Dust', price: 12, junk: true, text: 'Shiny moth dust. Sells well.', left: 'puff' },
      scorpglass: { name: 'Scorp Glass', price: 14, junk: true, text: 'A glassy tail tip.', left: 'glass' },
      kitefeather: { name: 'Kite Feather', price: 16, junk: true, text: 'A long sand-kite feather.', left: 'feather' },
      grubshell: { name: 'Grub Shell', price: 18, junk: true, text: 'A thick rock-grub plate.', left: 'pebble' },
      waterjug: { name: 'Water Jugs', key: true, price: 0, text: 'Three full jugs. Take them to the cook in Wellspring.' }
    },
    gear: {
      knuckles: { name: 'Road Knuckles', slot: 'weapon', grade: 'c', who: ['bex'], atk: 3, price: 30 },
      ironfists: { name: 'Iron Fists', slot: 'weapon', grade: 'c', who: ['bex'], atk: 6, price: 110 },
      kitegaunt: { name: 'Kite Gauntlets', slot: 'weapon', grade: 'r', who: ['bex'], atk: 8, aim: 1, price: 220 },
      arcblaster: { name: 'Arc Blaster', slot: 'weapon', grade: 'r', who: ['kip'], atk: 8, aim: 2, price: 180 },
      pipewrench: { name: 'Pipe Wrench', slot: 'weapon', grade: 'c', who: ['oda'], atk: 6, price: 100 },
      hookwrench: { name: 'Hook Wrench', slot: 'weapon', grade: 'c', who: ['mara'], atk: 4, price: 0 },
      ridervest: { name: 'Rider Vest', slot: 'armor', grade: 'c', def: 2, hp: 6, price: 40 },
      dunemail: { name: 'Dune Mail', slot: 'armor', grade: 'r', def: 6, hp: 10, price: 160 },
      mothcloak: { name: 'Moth Cloak', slot: 'armor', grade: 'r', def: 4, hp: 8, dodge: 3, will: 2, price: 150 },
      captaincoat: { name: "Captain's Coat", slot: 'armor', grade: 'c', who: ['mara'], def: 3, price: 0 },
      kiteribbon: { name: 'Kite Ribbon', slot: 'charm', grade: 'r', aim: 2, dodge: 2, price: 90 },
      burrowboots: { name: 'Burrow Boots', slot: 'charm', grade: 'r', def: 2, hp: 12, price: 140 },
      sandscarf: { name: 'Sand Scarf', slot: 'charm', grade: 'r', hp: 6, dodge: 1, resist: { gust: 0.5 }, price: 110 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
