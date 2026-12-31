// Pip Ember & Ribbon: optional boss, The Old Kiln (foes.md "Optional bosses", Lv 27). Ember Pass, the sealed forge where
// the family Shade was first bound; reached in chapter 7 ("after ch6") on a side place of maps.ch7. One file a boss.
//   One core, 6800 HP, 10 Knots, weak Frost + Gale + Shield. Forge Heart: Ember does a quarter (el: { ember: 0.25 }; the
//   mock's "Ember heals it" has no engine field). Ash Rain: round 3, then every 3, 45% to all + Burn. First Ember: Soren +5
//   Shade pips at once (`shade: 5`): Soren is Shaded at once unless Calm Step or Hold Fast is ready. Drop: Kiln Heart.
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c7_kiln.js',
    foes: {
      c7_kilnf: { name: 'The Old Kiln', lv: 27, hp: 6800, atk: 50, def: 38, aim: 38, dodge: 2, will: 18, part: true, core: true, boss: true,
        gold: 3000, drop: ['c7_kilnheart'], knots: 10, weak: ['frost', 'gale', 'shield'], el: { ember: 0.25 },
        moves: [{ name: 'Lava Arm', power: 1.2, target: 'front', look: 'bonk' }, { name: 'First Ember', power: 0.5, target: 'front', shade: 5, look: 'burst' },
          { name: 'Stoke', wait: true, knot: 2 }] }
    },
    groups: { c7_g_kiln: { foes: ['c7_kilnf'], boss: 'c7_kiln' } },
    bosses: {
      c7_kiln: { name: 'The Old Kiln', lv: 27,
        big: { name: 'Ash Rain', at: 3, every: 3, warn: 2, pct: 45, status: 'burn', hint: 'Undo it before its pin, or Last Wall' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
