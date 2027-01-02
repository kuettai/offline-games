// Pip Star Crew data: techs and skills, combos, status effects, and the EXP curve numbers.
// Owner: skills job. Techs cost EN, never miss, never crit. Skills have uses per rest and say if they can miss.
(function (root) {
  'use strict';
  var T = {
    file: 'skills.js',
    techs: {
      frost: { name: 'Frost', kind: 'tech', el: 'frost', cost: 3, power: 12, target: 'foe', text: 'Ice on one foe.' },
      snap: { name: 'Snap', kind: 'tech', el: 'snap', cost: 3, power: 12, target: 'foe', text: 'A shock on one foe.' },
      qshot: { name: 'Quick Shot', kind: 'skill', uses: 4, hits: 2, mult: 0.75, target: 'foe', text: 'Two fast shots. Each can miss.' },
      mend: { name: 'Mend', kind: 'tech', cost: 3, heal: 16, target: 'hero', text: 'Heal one hero.' },
      ward: { name: 'Ward', kind: 'tech', cost: 2, buff: 'half', rounds: 1, target: 'hero', text: 'One hero takes half damage this round.' },
      clang: { name: 'Clang', kind: 'skill', uses: 4, hits: 1, mult: 1, status: 'daze', base: 60, target: 'foe', text: 'A wrench bonk. May Daze.' },
      clear: { name: 'Clear', kind: 'tech', cost: 2, cure: true, target: 'hero', text: 'Remove Daze and Burn from one hero.' }
    },
    combos: {
      freezelock: { name: 'Freeze Lock', parts: ['frost', 'ward'], mult: 1.5, effect: 'freeze', rounds: 2,
        text: 'Frost + Ward side by side: freeze one foe or part for 2 rounds. Hits on it do double.' }
    },
    status: {
      daze: { name: 'Daze', rounds: 1, text: 'Skips 1 turn.' },
      burn: { name: 'Burn', rounds: 3, pct: 5, text: 'Loses 5% HP a round.' },
      frozen: { name: 'Frozen', rounds: 2, text: 'Cannot act. Hits do double.' }
    },
    exp: { a: 12, b: 2.4, fa: 6, fb: 1.7, boss: 10 },
    rules: { enPerWin: 2, combos: true, lineup: true, fog: true, travel: { title: 'Skiff dock', ride: 'Ride to', back: 'Ride back to' } }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
