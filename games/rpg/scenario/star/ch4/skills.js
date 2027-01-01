// Pip Star Crew chapter 4 data: Rook-7's skills, the techs Kip / Oda / Bex learn at Lv 15-18 (learnAdd in
// ch4/heroes.js), the Hush status and four combos (Safe Haven, Rust Breaker taught; Comet Cannon, Nap Time secret).
// Owner: skills job. Bare frozen ids (REVIEW B2, B4, B5). Lumo's Spark and Lull come from chapter 3.
// Fields the engine must learn (ch4-data/HANDOVER.md ENGINE NEEDS): target 'machines' (every machine foe) and
// 'heroes' (every hero); sure (never misses); hit (a set hit %, polish 3 field); peek (show HP, weak/resist and
// next move, no damage); field ('light': a map-only tech); en (EN given to each hero); powerdown (non-boss machines
// power down); buff 'def' + pct; combo effect 'haven' (heal every hero + half damage, no status for `rounds`),
// effect 'sleep' (non-boss foes leave); combo target 'machines' / 'foes'; combo breaks: 'shield'.
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/skills.js',
    techs: {
      // Rook-7 (skills only; Scan has no limit)
      scan: { name: 'Scan', kind: 'skill', peek: true, peekWords: 'shows HP, weak spots, the next move and the elements it attacks with', target: 'foe', look: 'beam', info: 'Safe Haven part.', text: 'Shows a foe: HP, weak spots, next move and the elements it attacks with. No limit.' },
      cannon: { name: 'Cannon', kind: 'skill', uses: 4, hits: 1, mult: 2.5, power: 24, hit: 90, target: 'foe', look: 'shot', info: 'Comet Cannon part (goes first).', text: 'One big shot, x2.5. Hits 90% of the time.' },
      overload: { name: 'Overload', kind: 'skill', uses: 3, el: 'snap', power: 20, sure: true, target: 'machines', look: 'burst', info: 'Rust Breaker part.', text: 'A shock on every machine foe. Never misses.' },
      shutdown: { name: 'Shutdown', kind: 'skill', uses: 3, powerdown: true, target: 'machines', look: 'beam', text: 'Every machine foe powers down. Not bosses.' },
      shieldwall: { name: 'Shield Wall', kind: 'skill', uses: 2, buff: 'def', pct: 50, rounds: 3, target: 'heroes', look: 'shield', text: 'Party DEF +50% for 3 rounds.' },
      repairbeam: { name: 'Repair Beam', kind: 'skill', uses: 3, heal: 70, target: 'hero', look: 'heal', text: 'A warm beam. Heals one hero a lot.' },
      // learnAdd band ch4 (REVIEW B3)
      overclock: { name: 'Overclock', kind: 'skill', uses: 2, hits: 1, mult: 3, sure: true, target: 'foe', look: 'shot', text: 'One shot at x3. Never misses.' },
      mend2: { name: 'Mend II', kind: 'tech', cost: 7, heal: 48, base: 'mend', target: 'hero', look: 'heal', text: 'A big heal on one hero. Counts as Mend.' },
      lamp: { name: 'Lamp', kind: 'tech', cost: 5, field: 'light', target: 'hero', text: 'On the map: shows white spots on this floor.' },
      quakefist: { name: 'Quake Fist', kind: 'skill', uses: 3, hits: 1, mult: 1.2, target: 'foes', look: 'burst', text: 'Bex punches the floor. Every foe is hit.' }
    },
    combos: {
      safehaven: { name: 'Safe Haven', parts: ['ward', 'scan'], effect: 'haven', heal: 40, rounds: 1,
        text: 'Ward + Scan side by side: heal every hero and shield them 1 round. Blocks Hush.' },
      rustbreaker: { name: 'Rust Breaker', parts: ['snap', 'overload'], mult: 4, target: 'machines', breaks: 'shield',
        text: 'Snap + Overload side by side: every machine takes x4. Breaks a shield.' },
      cometcannon: { name: 'Comet Cannon', parts: ['cannon', 'spark'], first: 'cannon', mult: 2.5, target: 'foes',
        text: 'Cannon first, then Spark: a blazing shot hits every foe x2.5.' },
      naptime: { name: 'Nap Time', parts: ['lull', 'clang'], effect: 'sleep',
        text: 'Lull + Clang side by side: every foe but a boss falls asleep and leaves.' }
    },
    status: {
      hush: { name: 'Hush', rounds: 2, noTech: true, text: 'Cannot use techs for 2 rounds. Skills still work.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
