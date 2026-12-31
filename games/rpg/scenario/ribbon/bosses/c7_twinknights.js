// Pip Ember & Ribbon: the chapter 7 mid boss, the Twin Gate Knights (foes.md ch7, Lv 22). The keep's great gate.
//   Two linked parts, no core: the fight ends when both fall. White Knight (2200 HP, 6 Knots, weak Sword + Frost) and
//   Black Knight (2200 HP, 6 Knots, weak Ember + Fan). Each knight pays its own boss EXP; the White Knight drops the Gate Key.
//   Cross Cut: round 3, then every 3 (2 rounds of warning), 45% max HP to every hero.
//   It needs both knights: break either one and it stops. Undo one before its pin and that round's cut never comes.
//   Linked (ENGINE-NEEDS E4): when one knight is Undone, the other ties 2 more Knots. Gate Shut (E4): the last knight
//   standing counts 2 rounds, then one huge hit (70%). The lesson: split the Steps, cut both Knot bars down together.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): both Knights ATK 36 (was 42), Cross Cut 40% (45%), Gate Shut 55% (70%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c7_twinknights.js',
    foes: {
      c7_white: { name: 'White Knight', lv: 22, hp: 2200, atk: 36, def: 32, aim: 34, dodge: 8, will: 14, part: true, boss: true,
        gold: 600, drop: ['c7_gatekey', 'c7_gatecharm'], knots: 6, weak: ['sword', 'frost'],
        moves: [{ name: 'White Cut', power: 1.2, target: 'front', look: 'slash' }, { name: 'Chain Pull', power: 0.7, target: 'all', look: 'slash' }] },
      c7_black: { name: 'Black Knight', lv: 22, hp: 2200, atk: 36, def: 32, aim: 34, dodge: 8, will: 14, part: true, boss: true, gold: 600,
        knots: 6, weak: ['ember', 'fan'],
        moves: [{ name: 'Black Cut', power: 1.2, target: 'lowest', look: 'slash' }, { name: 'Chain Pull', power: 0.7, target: 'all', look: 'slash' }] }
    },
    groups: { c7_g_twins: { foes: ['c7_white', 'c7_black'], boss: 'c7_twinknights' } },
    bosses: {
      c7_twinknights: { name: 'Twin Gate Knights', lv: 22,
        big: { name: 'Cross Cut', at: 3, every: 3, warn: 2, pct: 40, needs: ['c7_white', 'c7_black'], hint: 'break one Knight, or Undo one first' },
        linked: { knot: 2, text: 'The chain pulls tight. The other Knight ties 2 Knots.' },
        lastStand: { name: 'Gate Shut', warn: 2, pct: 55, text: 'The last Knight raises its sword. The gate starts to shut.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
