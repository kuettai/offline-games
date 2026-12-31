// Pip Star Crew chapter 6 data: the last level techs (Lv 24-26), Bex's secret skill and the 4-hero combo Dawn Break.
// Owner: skills job. Techs cost EN, never miss, never crit. Skills have uses per rest and say if they can miss.
// Learn levels go into the heroes' learn lists (shared files; see ch6-data/HANDOVER.md ENGINE NEEDS):
//   kip [24, 'c6_snap3'], oda [26, 'c6_secondwind'], lumo (c3_lumo) [25, 'c6_oldwords'], rook (c4_rook) [24, 'c6_repairbeam'].
// Iron Stance is secret: the Quiet Deck speakers (dungeons/ringstation.js) teach it (scene c6_quiet, gives.learn).
// New fields (ENGINE NEEDS): effect 'unshell' (a part loses `hard` / `hitMult` / a shield for `rounds`),
// revive (a % of max HP to every fallen hero), buff 'cover' with all: true (Bex takes every hit meant for the party),
// combo power (a set power when the parts are skills with no power) and all: true (hits every foe).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/skills.js',
    techs: {
      c6_snap3: { name: 'Snap III', kind: 'tech', el: 'snap', cost: 12, power: 48, base: 'snap', look: 'beam', target: 'foe',
        info: 'Counts as Snap for combos.', text: 'A huge shock on one foe. Counts as Snap.' },
      c6_repairbeam: { name: 'Repair Beam', kind: 'skill', uses: 3, heal: 110, look: 'heal', target: 'hero',
        text: 'A warm beam that fixes one hero up. Big heal.' },
      c6_oldwords: { name: 'Old Words', kind: 'skill', uses: 3, effect: 'unshell', rounds: 2, look: 'beam', target: 'foe',
        info: 'Works on boss parts. Never misses.', text: 'Lumo reads the old machine words. A shell opens for 2 rounds.' },
      c6_secondwind: { name: 'Second Wind', kind: 'skill', uses: 1, revive: 50, look: 'heal', target: 'heroes',
        text: 'Every fallen hero gets back up with half HP.' },
      c6_ironstance: { name: 'Iron Stance', kind: 'skill', uses: 1, buff: 'cover', all: true, rounds: 1, look: 'shield', target: 'hero',
        info: 'Secret skill. Dawn Break part.', text: 'Bex plants her feet. She takes every hit this round.' }
    },
    combos: {
      c6_dawnbreak: { name: 'Dawn Break', parts: ['c3_song', 'c5_cometshot', 'c6_ironstance', 'c4_cannon'], first: 'c3_song',
        mult: 4, power: 60, all: true, effect: 'unshield',
        text: 'Song first, then Comet Shot, Iron Stance and Cannon: every foe takes x4. A boss shell breaks.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
