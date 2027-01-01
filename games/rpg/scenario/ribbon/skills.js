// Pip Ember & Ribbon data: the four heroes' techs and skills, the statuses, the EXP curve and the rules.
// Owner: the skeleton. Later chapters add techs in chN/skills.js (+ learnAdd in chN/heroes.js).
// No combos (rules.combos unset). Field names beyond SCENARIO-KIT 3 are frozen in build-plan/CONTRACT.md:
//   arm: 'sword' | 'fan' | 'shield' | 'drum' (the weapon kind a move hits with; Hit uses the weapon's arm),
//   el: 'ember' | 'gale' | 'frost' (elements). A hit whose arm or el is in a foe's `weak` cuts one Knot.
//   pass: true (give Steps 1 for 1 to a hero, plus the move's small hit on the front foe); calm: true (ends Shaded).
// Techs cost EN and never miss; skills have uses per rest and can miss. Steps: CONTRACT 3.
(function (root) {
  'use strict';
  var T = {
    file: 'skills.js',
    techs: {
      // Soren: Sword + Ember
      embercut: { name: 'Ember Cut', kind: 'tech', el: 'ember', cost: 3, power: 12, target: 'foe', text: 'One ember slash. Counts as Ember.' },
      emberedge: { name: 'Ember Edge', kind: 'skill', arm: 'sword', el: 'ember', uses: 3, hits: 2, mult: 0.6, target: 'foe',
        text: 'Two burning cuts. Each counts as Sword and Ember. Steps add hits.' },
      breath: { name: 'Steady Breath', kind: 'tech', cost: 3, heal: 14, target: 'hero', text: 'Breathe slow. Heal one hero.' },
      cleave: { name: 'Ember Cleave', kind: 'tech', el: 'ember', cost: 5, power: 30, target: 'foe', text: 'A big ember blow.' },
      emberarc: { name: 'Ember Arc', kind: 'tech', el: 'ember', cost: 7, power: 18, target: 'foes', text: 'An ember sweep on every foe.' },
      cinderfall: { name: 'Cinder Fall', kind: 'tech', el: 'ember', cost: 10, power: 50, target: 'foe', text: 'Sparks rain on one foe.' },
      // Lila: Fan + Gale
      gust: { name: 'Gust', kind: 'tech', el: 'gale', cost: 3, power: 11, target: 'foe', text: 'A fan of wind. Counts as Gale.' },
      flurry: { name: 'Fan Flurry', kind: 'skill', arm: 'fan', uses: 4, hits: 3, mult: 0.45, target: 'foe',
        text: 'Three quick fan hits. Each can miss. Steps add hits.' },
      passbeat: { name: 'Pass the Beat', kind: 'skill', arm: 'fan', pass: true, hits: 1, mult: 0.4, target: 'hero',
        text: 'Give your Steps to one hero, and tap the front foe.' },
      mendstep: { name: 'Mend Step', kind: 'tech', cost: 3, heal: 15, target: 'hero', text: 'A soft dance. Heal one hero.' },
      calmstep: { name: 'Calm Step', kind: 'tech', cost: 2, calm: true, target: 'hero', text: 'A slow dance. Ends Shaded on one hero.' },
      galespin: { name: 'Gale Spin', kind: 'tech', el: 'gale', cost: 6, power: 14, target: 'foes', text: 'Spin a wind round every foe.' },
      encore: { name: 'Encore', kind: 'tech', cost: 9, heal: 30, target: 'heroes', text: 'Heal every hero.' },
      whirlwind: { name: 'Whirlwind', kind: 'tech', el: 'gale', cost: 10, power: 48, target: 'foe', text: 'A huge wind on one foe.' },
      // Dob: Drum + Frost
      frostnote: { name: 'Frost Note', kind: 'tech', el: 'frost', cost: 3, power: 12, target: 'foe', text: 'A cold drum note. Counts as Frost.' },
      drumroll: { name: 'Drum Roll', kind: 'skill', arm: 'drum', uses: 4, hits: 2, mult: 0.6, target: 'foe',
        text: 'Two drum bonks. Each can miss. Steps add hits.' },
      quickbeat: { name: 'Quick Beat', kind: 'tech', cost: 3, buff: 'quick', target: 'hero', text: 'One hero acts one slot sooner next round.' },
      icechorus: { name: 'Ice Chorus', kind: 'tech', el: 'frost', cost: 7, power: 17, target: 'foes', text: 'A frost song on every foe.' },
      bigboom: { name: 'Big Boom', kind: 'skill', arm: 'drum', uses: 2, hits: 4, mult: 0.55, target: 'foe', text: 'Four huge drum hits.' },
      frostfinale: { name: 'Frost Finale', kind: 'tech', el: 'frost', cost: 11, power: 52, target: 'foe', text: 'The big cold last note.' },
      // Bram: Sword + Shield
      shieldbash: { name: 'Shield Bash', kind: 'skill', arm: 'shield', uses: 4, hits: 1, mult: 1.1, status: 'daze', base: 40, target: 'foe',
        text: 'A shield bonk. Counts as Shield. May Bind.' },
      holdfast: { name: 'Hold Fast', kind: 'tech', cost: 3, calm: true, buff: 'cut', cut: 30, rounds: 1, target: 'hero',
        text: 'Ends Shaded on one hero. They take 30% less this round.' },
      cover: { name: 'Cover', kind: 'skill', uses: 3, buff: 'cover', rounds: 1, target: 'hero', text: 'Bram takes the hits meant for one hero.' },
      oathstrike: { name: 'Oath Strike', kind: 'tech', arm: 'shield', cost: 5, power: 28, target: 'foe', text: 'A shield slam. Counts as Shield.' },
      wallup: { name: 'Wall Up', kind: 'skill', uses: 2, buff: 'def', pct: 40, rounds: 2, target: 'heroes', text: 'Every hero DEF +40% for 2 rounds.' },
      lastwall: { name: 'Last Wall', kind: 'tech', cost: 10, buff: 'half', rounds: 1, target: 'heroes', text: 'Every hero takes half damage this round.' }
    },
    status: {
      daze: { name: 'Bind', rounds: 1, text: 'Bound: skips 1 turn.' },
      burn: { name: 'Burn', rounds: 3, pct: 5, text: 'Loses 5% HP a round.' },
      soot: { name: 'Soot', rounds: 1, last: true, text: 'Soot in the eyes: acts last for 1 round.' }
    },
    exp: { a: 12, b: 2.4, fa: 6, fb: 1.7, boss: 10 },
    rules: {
      enPerWin: 2, knots: true, steps: true,
      undone: { rounds: 2, mult: 2 },                                   // CONTRACT 2: this round and next, x2
      step: { start: 1, gain: 1, max: 5, spend: 3, power: [1.5, 2, 2.5] }, // CONTRACT 3
      moves: { read: 'soren', challenge: 'soren', charm: 'lila', show: 'lila' }, // CONTRACT 5: who owns each town move
      extraSlot: 1,                                                     // CONTRACT 6: guests and cheers share one slot
      lineup: true                                                      // RPG-RULES 8: the player's party order (engine/party.js)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
