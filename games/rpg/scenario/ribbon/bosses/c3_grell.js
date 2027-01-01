// Pip Ember & Ribbon: the chapter 3 end boss, Hunter Thorne, Varek's bounty hunter, with two Hunting Hounds (foes mock,
// ch3). Stage Alley rooftop, audition night. Lv 10. One file a boss.
//   Thorne (core, 1400 HP, 6 Knots, weak Fan + Frost), Fang and Snap (parts, 260 HP each, 3 Knots, weak Sword + Ember).
//   Pack Hunt: round 4, then every 4 (2 rounds of warning), 40% max HP. It needs a hound: break either and it stops.
//   Or Undo Thorne first. Net Shot Binds one hero. Under half HP he reloads: +2 Knots.
//   The lesson: split the work. Soren cuts the hounds (Sword + Ember), Lila and Dob cut Thorne (Fan + Frost);
//   Fan Flurry (3) + 3 Steps = 6 = all of Thorne's Knots.
//   Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): Thorne HP 2200 (was 1400), ATK 37 (26); hounds 400 HP (260), ATK 25 (18); Pack Hunt 42% (40%).
(function (root) {
  'use strict';
  var HOUND = { lv: 10, hp: 400, atk: 25, def: 8, aim: 13, dodge: 10, will: 3, part: true, exp: 0, gold: 0, knots: 3, weak: ['sword', 'ember'] };
  function hound(name, bite) { return Object.assign({ name: name, moves: [{ name: bite, power: 1, target: 'front', look: 'bite' }, { name: 'Growl', wait: true, knot: 1 }] }, HOUND); }
  var T = {
    file: 'bosses/c3_grell.js',
    foes: {
      c3_grell: { name: 'Hunter Thorne', lv: 10, hp: 2400, atk: 37, def: 12, aim: 14, dodge: 8, will: 5, part: true, core: true, boss: true,
        gold: 300, drop: ['c3_huntercloak'], knots: 6, weak: ['fan', 'frost'],
        moves: [{ name: 'Crossbow', power: 1.1, target: 'front', look: 'shot' }, { name: 'Net Shot', power: 0.6, target: 'lowest', status: 'daze', base: 50, look: 'shot' },
          { name: 'Bolt Rain', power: 0.7, target: 'all', look: 'shot' }] },
      c3_fang: hound('Fang', 'Snap Bite'),
      c3_snap: hound('Snap', 'Leg Bite')
    },
    groups: { c3_g_grell: { foes: ['c3_fang', 'c3_grell', 'c3_snap'], boss: 'c3_grell' } },
    bosses: {
      c3_grell: { name: 'Hunter Thorne', lv: 10,
        big: { name: 'Pack Hunt', at: 4, every: 4, warn: 2, pct: 42, needs: ['c3_fang', 'c3_snap'], hint: 'break a hound, or Undo Thorne first' },
        phases: [{ below: 50, knot: 2, text: 'Thorne reloads and steadies his aim: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
