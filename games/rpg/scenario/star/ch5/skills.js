// Pip Star Crew chapter 5 data: Joss's skills, Kip's secret Comet Shot, the ch5 band techs (learnAdd in
// ch5/files.js: Frost III Kip 20, Mend All II Oda 22, Charge III Bex 23) and the two 3-hero combos.
// Owner: skills job. Techs cost EN, never miss, never crit. Skills have uses per rest; `hit` = set hit % (polish 3).
// Fields the engine does not read yet (HANDOVER ENGINE NEEDS): target 'foes' on a tech or combo, target 'heroes' on a
// heal, field (use out of fights: 'scout' shows hidden spots, 'ice' breaks an ice wall), combo effect 'renew'.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/skills.js',
    techs: {
      survey: { name: 'Survey', kind: 'skill', uses: 4, hits: 1, mult: 1.3, sure: true, target: 'foe', look: 'shot', field: 'scout',
        info: 'In a dungeon: shows the hidden spots of this floor.', text: 'Joss taps a weak seam. Never misses.' },
      steady: { name: 'Steady', kind: 'skill', uses: 3, buff: 'half', rounds: 2, target: 'hero', look: 'shield',
        text: 'Joss braces one hero: half damage for 2 rounds.' },
      cometshot: { name: 'Comet Shot', kind: 'skill', uses: 1, hits: 1, mult: 4, sure: true, target: 'foe', look: 'beam',
        text: 'A falling-star shot, x4. Never misses. Part of a secret combo.' },
      frost3: { name: 'Frost III', kind: 'tech', el: 'frost', cost: 14, power: 30, base: 'frost', target: 'foes', look: 'burst', field: 'ice',
        info: 'Counts as Frost. On a map: breaks an ice wall.', text: 'An ice storm on every foe.' },
      mendall2: { name: 'Mend All II', kind: 'tech', cost: 14, heal: 70, base: 'mendall', target: 'heroes', look: 'heal',
        info: 'Counts as Mend All.', text: 'A big heal on every hero.' },
      charge3: { name: 'Charge III', kind: 'tech', cost: 12, power: 50, base: 'charge', target: 'foe', look: 'slash',
        info: 'Counts as Charge.', text: 'A huge rush on one foe. Never misses.' }
    },
    combos: {
      starfall: { name: 'Star Fall', parts: ['frost', 'spark', 'charge'], mult: 3, target: 'foes',
        text: 'Frost + Spark + Charge in a row, any order: every foe takes x3. The first part sets the element.' },
      greenshield: { name: 'Green Shield', parts: ['mendall', 'song', 'shieldwall'], effect: 'renew', heal: 'full', en: 4, def: 50, rounds: 3,
        text: 'Mend All + Song + Shield Wall in a row: full heal, EN +4, DEF +50% for 3 rounds. Needs Rook-7.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
