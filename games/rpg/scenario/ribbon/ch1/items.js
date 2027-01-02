// Pip Ember & Ribbon chapter 1: drops, key items and gear (CONTRACT.md band ch1: weapon ATK 3-7, prices 20-130).
// Soren is alone this chapter, so every weapon is his (who: ['soren'], arm: 'sword').
(function (root) {
  'use strict';
  var T = {
    file: 'ch1/items.js',
    items: {
      c1_crest: { name: 'Old Crest', price: 4, junk: true, text: 'A dented crest off a husk. Sells for a little.' },
      c1_banner: { name: 'Torn Banner', price: 6, junk: true, text: 'A strip of old war flag.' },
      c1_ashdust: { name: 'Ash Dust', price: 6, junk: true, text: 'Grey dust from a mite.', left: 'puff' },
      c1_cinder: { name: 'Warm Cinder', price: 8, junk: true, text: 'Still warm. Sells well.', left: 'flame' },
      c1_feather: { name: 'Soot Feather', price: 8, junk: true, text: 'A crow feather made of smoke.', left: 'feather' },
      c1_bell: { name: 'Crow Bell', key: true, price: 0, text: 'A little brass bell. Wick in Millbrook lost it.' }
    },
    gear: {
      c1_guardsword: { name: 'Guard Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 5, aim: 1, price: 60 },
      c1_emberblade: { name: 'Ember Blade', slot: 'weapon', arm: 'sword', grade: 'r', who: ['soren'], atk: 7, aim: 2, price: 130 },
      c1_huntcoat: { name: 'Hunter Coat', slot: 'armor', grade: 'c', def: 3, hp: 6, price: 50 },
      c1_keepmail: { name: 'Keep Mail', slot: 'armor', grade: 'r', def: 5, hp: 6, dodge: -1, price: 90 },
      c1_ironguard: { name: 'Iron Guard', slot: 'armor', grade: 'r', def: 4, hp: 10, price: 80 },
      c1_guardcharm: { name: 'Guard Charm', slot: 'charm', grade: 'r', def: 1, hp: 8, price: 60 },
      c1_houndcollar: { name: 'Hound Collar', slot: 'charm', grade: 'r', def: 2, en: 2, price: 80 },
      c1_hearth: { name: 'Hearth Charm', slot: 'charm', grade: 'r', en: 3, will: 2, price: 60 },
      c1_crowcharm: { name: 'Crow Charm', slot: 'charm', grade: 'r', aim: 2, dodge: 2, price: 70 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
