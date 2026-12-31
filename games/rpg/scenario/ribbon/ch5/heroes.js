// Pip Ember & Ribbon chapter 5: Juno the juggler, a cheer helper (CONTRACT.md 6). Lila Charms her in Bellmarch Square
// (Charm rank 3); she follows into fights in the shared extra slot: no EXP, fixed stats (grow all 0), no gear, acts once
// at the end of the strip, cannot be targeted, and goes home at the next inn rest or when another is Charmed.
// Bare hero id (CONTRACT.md 1: a new hero or guest). The engine side of cheers is ENGINE-NEEDS (ch2 line: Charm, cheers).
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/heroes.js',
    heroes: {
      juno: { name: 'Juno', role: 'Juggler', color: '#ff9f43', join: 12, guest: true, cheer: true,
        base: { hp: 120, atk: 30, def: 12, aim: 26, dodge: 20, will: 6, en: 0 },
        grow: { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 },
        learn: [], gear: {},
        act: { name: 'Juggle Pins', power: 30, target: 'foe', arm: 'drum', text: 'Juno throws three pins. Counts as Drum.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
