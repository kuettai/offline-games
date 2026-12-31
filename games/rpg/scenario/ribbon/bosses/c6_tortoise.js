// Pip Ember & Ribbon: the chapter 6 mid boss, the War Tortoise (foes.md ch6, Lv 17). Thornfield. One file a boss.
//   Shell (core, 3000 HP, 8 Knots, weak Drum + Frost) and the Catapult on its back (part, 600 HP, 4 Knots, weak Ember + Gale).
//   Catapult: round 3, then every 3 (2 rounds of warning), 40% max HP to every hero. It needs the Catapult part: break it
//   and the stones stop. Or Undo the Shell before its pin (Dob's Drum Roll + Steps, Frost Note) and that round's shot never comes.
//   Below half HP it pulls in its head: Shell In, +4 Knots (phase `knot`). The lesson: break the small part, then the big one.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): Shell HP 4300 (was 3000), ATK 48 (36); Catapult HP 950 (600),
// ATK 38 (30); Catapult shot 43% (40%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c6_tortoise.js',
    foes: {
      c6_shell: { name: 'War Tortoise', lv: 17, hp: 4300, atk: 48, def: 28, aim: 28, dodge: 4, will: 10, part: true, core: true, boss: true,
        gold: 600, drop: ['c6_shellplate'], knots: 8, weak: ['drum', 'frost'],
        moves: [{ name: 'Shell Ram', power: 0.7, target: 'all', look: 'bonk' }, { name: 'Stomp', power: 1.2, target: 'front', look: 'bonk' }] },
      c6_catapult: { name: 'Catapult', lv: 17, hp: 950, atk: 38, def: 18, aim: 30, dodge: 6, will: 8, part: true, exp: 0, gold: 0,
        knots: 4, weak: ['ember', 'gale'],
        moves: [{ name: 'Pebble Shot', power: 0.8, target: 'last', look: 'bonk' }] }
    },
    groups: { c6_g_tortoise: { foes: ['c6_catapult', 'c6_shell'], boss: 'c6_tortoise' } },
    bosses: {
      c6_tortoise: { name: 'War Tortoise', lv: 17,
        big: { name: 'Catapult', at: 3, every: 3, warn: 2, pct: 43, needs: 'c6_catapult', hint: 'break the Catapult, or Undo the Shell first' },
        phases: [{ below: 50, knot: 4, text: 'The War Tortoise pulls in its head. Shell In: +4 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
