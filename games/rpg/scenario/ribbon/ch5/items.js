// Pip Ember & Ribbon chapter 5: drops, a key item and gear (CONTRACT.md band ch5: weapon ATK 14-20, prices 600-1200,
// set "after the 1500 gift": nothing is carried from ch4, CONTRACT.md 6). Lila (fans) and Dob (drums) this chapter.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/items.js',
    items: {
      c5_string: { name: 'Puppet String', price: 30, junk: true, text: 'A gold string. It still twitches.' },
      c5_veil: { name: 'Sequin Veil', price: 36, junk: true, text: 'Shadow cloth with sequins. Pretty.', left: 'petal' },
      c5_wax: { name: 'Stage Wax', price: 36, junk: true, text: 'Warm candle wax from a footlight imp.', left: 'flame' },
      c5_drumskin: { name: 'Drum Skin', price: 44, junk: true, text: 'A tight parade drum skin. Dob wants it.' },
      c5_button: { name: 'Gold Button', price: 60, junk: true, text: "A big gold button off Ostra's guards." },
      c5_costume: { name: 'Lost Costume', key: true, price: 0, text: 'A star costume, all ribbons. Tessa lost it.' }
    },
    gear: {
      c5_silkfan: { name: 'Silk Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 15, aim: 1, price: 700 },
      c5_starfan: { name: 'Star Fan', slot: 'weapon', arm: 'fan', grade: 'r', who: ['lila'], atk: 18, aim: 2, dodge: 1, price: 1100 },
      c5_goldribbon: { name: 'Gold Ribbon', slot: 'weapon', arm: 'fan', grade: 'e', who: ['lila'], atk: 20, aim: 3, dodge: 2, price: 1200 },
      c5_paradedrum: { name: 'Parade Drum', slot: 'weapon', arm: 'drum', grade: 'c', who: ['dob'], atk: 16, price: 800 },
      c5_sparegear: { name: 'Spare Gear Drum', slot: 'weapon', arm: 'drum', grade: 'r', who: ['dob'], atk: 19, def: 1, price: 1000 },
      c5_stagedress: { name: 'Stage Dress', slot: 'armor', grade: 'c', def: 9, hp: 16, dodge: 2, price: 650 },
      c5_bandcoat: { name: 'Band Coat', slot: 'armor', grade: 'r', def: 12, hp: 22, price: 950 },
      c5_gullcharm: { name: 'Gull Charm', slot: 'charm', grade: 'r', aim: 2, dodge: 2, price: 700 },
      c5_lanterncharm: { name: 'Lantern Charm', slot: 'charm', grade: 'r', en: 3, will: 3, price: 800 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
