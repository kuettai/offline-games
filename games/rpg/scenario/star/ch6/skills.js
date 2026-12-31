// Pip Star Crew chapter 6 data: Kip's and Oda's last techs (REVIEW B3 band), Bex's secret skill Iron Stance, and the
// 4-hero combo Dawn Break. Owner: skills job. Techs cost EN, never miss, never crit. Skills have uses per rest.
// Learn levels: ch6/heroes.js learnAdd. Iron Stance is secret: the Quiet Deck speakers (dungeons/ringstation.js,
// ordered sw) play scene c6_quiet, which gives it (gives.learn). Old Words is ch3's, Repair Beam ch4's.
// New fields (ENGINE NEEDS): revive (a % of max HP to every fallen hero), buff 'cover' with all: true (Bex takes every
// hit meant for the party), combo power (a set power: Song, Iron Stance and Cannon add none of their own), combo
// all: true (every foe), combo effect 'unshield' (a boss form's `shield` drops: Hush Core form 2, bosses/hushcore.js).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/skills.js',
    techs: {
      snap3: { name: 'Snap III', kind: 'tech', el: 'snap', cost: 12, power: 48, base: 'snap', look: 'beam', target: 'foe',
        info: 'Counts as Snap for combos.', text: 'A huge shock on one foe. Counts as Snap.' },
      secondwind: { name: 'Second Wind', kind: 'skill', uses: 1, revive: 50, look: 'heal', target: 'heroes',
        text: 'Every fallen hero gets back up with half HP.' },
      ironstance: { name: 'Iron Stance', kind: 'skill', uses: 1, buff: 'cover', all: true, rounds: 1, look: 'shield', target: 'hero',
        info: 'Secret skill. A Dawn Break part.', text: 'Bex plants her feet. She takes every hit this round.' }
    },
    combos: {
      dawnbreak: { name: 'Dawn Break', parts: ['song', 'cometshot', 'ironstance', 'cannon'], first: 'song',
        mult: 4, power: 60, all: true, effect: 'unshield',
        text: 'Song first, then Comet Shot, Iron Stance and Cannon: every foe x4. Drops a boss shield.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
