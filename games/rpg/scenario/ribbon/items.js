// Pip Ember & Ribbon data: shared items (any chapter's shops may stock them) and the heroes' starting gear.
// Owner: the skeleton. Chapter gear and drops live in chN/items.js with the cN_ prefix. Grades: c Common, r Rare,
// e Epic (data only). `who`: heroes who can wear it. `arm` on a weapon: the kind its plain Hit counts as (CONTRACT 2).
(function (root) {
  'use strict';
  var T = {
    file: 'items.js',
    items: {
      salve: { name: 'Herb Salve', heal: 30, cure: true, price: 12, use: true, text: 'Heal 30 HP and clear Bind and Burn.' },
      bigsalve: { name: 'Big Salve', heal: 120, cure: true, price: 60, use: true, text: 'Heal 120 HP and clear Bind and Burn.' },
      tea: { name: 'Ember Tea', en: 6, price: 15, use: true, text: 'EN +6.' },
      wakeup: { name: 'Wake Bell', raise: 30, price: 40, use: true, text: 'A fallen hero gets up with 30% HP.' }
    },
    gear: {
      oldsword: { name: 'Old Sword', slot: 'weapon', arm: 'sword', grade: 'c', who: ['soren'], atk: 3, price: 20 },
      princecoat: { name: 'Torn Cloak', slot: 'armor', grade: 'c', who: ['soren'], def: 1, hp: 4, price: 15 },
      reedfan: { name: 'Reed Fan', slot: 'weapon', arm: 'fan', grade: 'c', who: ['lila'], atk: 2, aim: 1, price: 20 },
      dancewrap: { name: 'Dance Wrap', slot: 'armor', grade: 'c', who: ['lila'], def: 1, dodge: 1, price: 15 },
      tindrum: { name: 'Tin Drum', slot: 'weapon', arm: 'drum', grade: 'c', who: ['dob'], atk: 8, price: 200 },
      drumvest: { name: 'Drum Vest', slot: 'armor', grade: 'c', who: ['dob'], def: 4, hp: 10, price: 150 },
      oldblade: { name: "Knight's Blade", slot: 'weapon', arm: 'sword', grade: 'c', who: ['bram'], atk: 14, price: 600 },
      oldmail: { name: 'Old Guard Mail', slot: 'armor', grade: 'c', who: ['bram'], def: 9, hp: 20, price: 500 }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
