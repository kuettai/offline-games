// Pip Ember & Ribbon chapter 6: drops, key items and gear (CONTRACT.md band ch6: weapon ATK 22-28, prices 1300-2200).
// All four heroes are back: one weapon line each (Soren sword, Lila fan, Dob drum, Bram sword). Chest and boss gear may
// sit one step above the shop band. c6_shrinebell / c6_seacharm are the gifts of the two crossover people (towns/c6_camp.js).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/items.js',
    items: {
      c6_muzzle: { name: 'Iron Muzzle', price: 60, text: 'A dented iron mask. Sells well.' },
      c6_wing: { name: 'Wasp Wing', price: 55, text: 'A thin, shiny wing.' },
      c6_claw: { name: 'Mole Claw', price: 70, text: 'A big digging claw.' },
      c6_plume: { name: 'Captain Plume', price: 150, text: 'A red plume off a tall helm.' },
      c6_pikehead: { name: 'Pike Head', price: 65, text: 'The iron tip of a long pike.' },
      c6_drumskin: { name: 'Drum Skin', key: true, price: 0, text: "Corin's spare drum skin. A mole dug it up." },
      c6_letters: { name: 'Camp Letters', key: true, price: 0, text: 'A bundle of letters for the soldiers at the camp.' }
    },
    gear: {
      c6_warsword: { name: 'War Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 24, aim: 2, price: 1700 },
      c6_dawnblade: { name: 'Dawn Blade', slot: 'weapon', arm: 'sword', grade: 'r', who: ['soren'], atk: 28, aim: 3, price: 2200 },
      c6_silkfan: { name: 'Silk Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 22, aim: 3, dodge: 1, price: 1600 },
      c6_galefan: { name: 'Gale Fan', slot: 'weapon', arm: 'fan', grade: 'r', who: ['lila'], atk: 26, aim: 3, dodge: 2, price: 2100 },
      c6_wardrum: { name: 'War Drum', slot: 'weapon', arm: 'drum', grade: 'c', who: ['dob'], atk: 24, en: 2, price: 1700 },
      c6_stormdrum: { name: 'Storm Drum', slot: 'weapon', arm: 'drum', grade: 'r', who: ['dob'], atk: 28, en: 3, price: 2200 },
      c6_knightsword: { name: 'Guard Captain Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['bram'], atk: 25, def: 2, price: 1800 },
      c6_fieldcoat: { name: 'Field Coat', slot: 'armor', grade: 'c', def: 14, hp: 30, price: 1300 },
      c6_shellplate: { name: 'Shell Plate', slot: 'armor', grade: 'r', who: ['bram'], def: 22, hp: 50, dodge: -2, price: 2200 },
      c6_badge: { name: "Hask's Badge", slot: 'charm', grade: 'r', def: 4, hp: 30, will: 3, price: 2000 },
      c6_scoutcharm: { name: 'Scout Charm', slot: 'charm', grade: 'r', aim: 4, dodge: 4, price: 1600 },
      c6_valecharm: { name: 'Vale Charm', slot: 'charm', grade: 'c', en: 4, will: 2, price: 1400 },
      c6_shrinebell: { name: 'Shrine Bell', slot: 'charm', grade: 'r', en: 5, will: 4, price: 1800 },
      c6_seacharm: { name: 'Sea Charm', slot: 'charm', grade: 'r', hp: 40, dodge: 2, price: 1800 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
