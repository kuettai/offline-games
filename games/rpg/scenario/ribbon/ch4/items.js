// Pip Ember & Ribbon chapter 4: drops, a key item and gear (CONTRACT.md band ch4: weapon ATK 14-20, prices 600-1200;
// chest and boss gear may sit one step above). Soren and Bram this chapter: swords for Soren, shields for Bram
// (arm: 'shield', so Bram's plain Hit counts as Shield: the Shade is weak to it).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/items.js',
    items: {
      c4_badge: { name: 'Legion Badge', price: 30, junk: true, text: "A tin badge off one of Varek's pikes." },
      c4_bristle: { name: 'Thorn Bristle', price: 34, junk: true, text: 'A long, sharp boar bristle.' },
      c4_gloomdust: { name: 'Gloom Dust', price: 38, junk: true, text: 'Purple dust. It hums, a little sad.', left: 'puff' },
      c4_oldroot: { name: 'Old Root', price: 40, junk: true, text: 'A twisty root. Cooks pay for these.' },
      c4_shrinebell: { name: 'Shrine Bell', price: 60, junk: true, text: 'A small stone bell from a shrine lion.' },
      c4_herb: { name: 'Moon Herb', key: true, price: 0, text: 'Pale leaves that glow. Wren in the camp needs them.' }
    },
    gear: {
      c4_pinesword: { name: 'Pine Guard Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 15, aim: 1, price: 650 },
      c4_exileblade: { name: 'Exile Blade', slot: 'weapon', arm: 'sword', grade: 'r', who: ['soren'], atk: 18, aim: 2, price: 1050 },
      c4_oakshield: { name: 'Oak Shield', slot: 'weapon', arm: 'shield', grade: 'c', who: ['bram'], atk: 15, def: 2, price: 700 },
      c4_stagantler: { name: 'Stag Antler', slot: 'weapon', arm: 'shield', grade: 'r', who: ['bram'], atk: 18, def: 3, price: 1000 },
      c4_rangercoat: { name: 'Ranger Coat', slot: 'armor', grade: 'c', def: 10, hp: 20, price: 600 },
      c4_shrinemail: { name: 'Shrine Mail', slot: 'armor', grade: 'r', def: 14, hp: 26, dodge: -1, price: 1150 },
      c4_wispcharm: { name: 'Wisp Charm', slot: 'charm', grade: 'r', will: 3, en: 3, price: 700 },
      c4_locket: { name: 'Lullaby Locket', slot: 'charm', grade: 'r', hp: 24, will: 2, price: 800 },
      c4_shadeember: { name: 'Shade Ember', slot: 'charm', grade: 'e', atk: 3, en: 4, will: 3, price: 1200 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
