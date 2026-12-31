// Pip Ember & Ribbon: the chapter 1 boss, the Chain Hound (was "Iron Warden" in the mocks; renamed on the name check,
// build-lead/HANDOVER.md). Varek's armoured hound-knight on the Ember Bridge. Lv 5, Soren alone. One file a boss.
//   Hound (core, 400 HP, 5 Knots, weak Ember + Frost) and its Chain (part, 120 HP, 2 Knots, weak Sword).
//   Lock Jaw: round 4, then every 4 (2 rounds of warning), 45% max HP. It needs the Chain: break the Chain and it
//   stops. Or Undo the Hound (cut all 5 Knots) before its pin, and that round's bite never happens (CONTRACT.md 2).
//   The lesson: save 3 Steps, then Ember Edge (2 hits + 3 = 5 hits, each Sword and Ember) cuts all 5 Knots at once.
//   Below half HP it howls once: +2 Knots (phase `knot`). Untuned: no Knots/Steps engine yet (ENGINE-NEEDS.md).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c1_chainhound.js',
    foes: {
      c1_hound: { name: 'Chain Hound', lv: 5, hp: 400, atk: 15, def: 8, aim: 12, dodge: 5, will: 4, part: true, core: true, boss: true,
        gold: 150, drop: ['c1_houndcollar'], knots: 5, weak: ['ember', 'frost'],
        moves: [{ name: 'Chain Bite', power: 1, target: 'front', status: 'daze', base: 30, look: 'bite' },
          { name: 'Claw', power: 1.1, target: 'front', look: 'slash' }, { name: 'Shake', power: 0.8, target: 'front', look: 'bonk' }] },
      c1_chain: { name: 'Chain', lv: 5, hp: 120, atk: 9, def: 10, aim: 12, dodge: 4, will: 4, part: true, exp: 0, gold: 0,
        knots: 2, weak: ['sword'],
        moves: [{ name: 'Yank', power: 0.6, target: 'front', status: 'soot', base: 35, look: 'slash' }] }
    },
    groups: { c1_g_hound: { foes: ['c1_hound', 'c1_chain'], boss: 'c1_chainhound' } },
    bosses: {
      c1_chainhound: { name: 'Chain Hound', lv: 5,
        big: { name: 'Lock Jaw', at: 4, every: 4, warn: 2, pct: 45, needs: 'c1_chain', hint: 'break the Chain, or Undo the Hound first' },
        phases: [{ below: 50, knot: 2, text: 'The Chain Hound howls. Its chains pull tight: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
