// Pip Ember & Ribbon chapter 3: drops, key items and gear (CONTRACT.md band ch3: weapon ATK 8-12, prices 180-450).
// Three heroes now: Soren (sword), Lila (fan), Dob (drum). Boss drops: the Moss Club (Big Moss) and the Hunter Cloak
// (Hunter Thorne). Soren's Note is the key item the split scene leaves with Lila (c3_split): ch5 may read it.
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/items.js',
    items: {
      c3_bandana: { name: 'Bandana', price: 15, junk: true, text: 'A red road-bandit scarf.' },
      c3_lampoil: { name: 'Lamp Oil', price: 18, text: 'A little jar of oil from a Wickling.', left: 'flame' },
      c3_purse: { name: 'Coin Purse', price: 25, junk: true, text: 'Someone else\'s purse. Sells well.' },
      c3_hook: { name: 'Dock Hook', price: 30, junk: true, text: 'A heavy iron hook.' },
      c3_paperstar: { name: 'Paper Star', price: 20, junk: true, text: 'A folded star from a Confetti Sprite.', left: 'petal' },
      c3_note: { name: "Soren's Note", key: true, price: 0, text: 'Dance. I will find you.' }
    },
    gear: {
      c3_steelsword: { name: 'Steel Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 9, aim: 1, price: 240 },
      c3_tidesword: { name: 'Tide Sword', slot: 'weapon', arm: 'sword', grade: 'r', who: ['soren'], atk: 12, aim: 2, price: 450 },
      c3_silkfan: { name: 'Silk Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 8, aim: 1, price: 220 },
      c3_starfan: { name: 'Star Fan', slot: 'weapon', arm: 'fan', grade: 'r', who: ['lila'], atk: 11, dodge: 2, price: 400 },
      c3_bigdrum: { name: 'Big Drum', slot: 'weapon', arm: 'drum', grade: 'c', who: ['dob'], atk: 10, price: 260 },
      c3_mossclub: { name: 'Moss Club', slot: 'weapon', arm: 'drum', grade: 'r', who: ['dob'], atk: 12, hp: 10, price: 380 },
      c3_roadcoat: { name: 'Road Coat', slot: 'armor', grade: 'c', def: 7, hp: 14, price: 220 },
      c3_stagewrap: { name: 'Stage Wrap', slot: 'armor', grade: 'r', who: ['lila'], def: 6, dodge: 2, hp: 10, price: 260 },
      c3_dockvest: { name: 'Dock Vest', slot: 'armor', grade: 'c', def: 8, hp: 16, price: 300 },
      c3_gullmail: { name: 'Gull Mail', slot: 'armor', grade: 'r', def: 9, hp: 20, dodge: -1, price: 420 },
      c3_huntercloak: { name: 'Hunter Cloak', slot: 'charm', grade: 'r', dodge: 3, def: 2, price: 400 },
      c3_lampcharm: { name: 'Lamp Charm', slot: 'charm', grade: 'c', en: 3, aim: 2, price: 200 },
      c3_jugglerpin: { name: "Juggler's Pin", slot: 'charm', grade: 'r', aim: 3, dodge: 2, price: 250 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
