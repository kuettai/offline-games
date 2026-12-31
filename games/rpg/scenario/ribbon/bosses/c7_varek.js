// Pip Ember & Ribbon: the chapter 7 and last boss, Varek, then his Shade Storm (foes.md ch7, Lv 25). One file a boss.
// Two forms in a row, no rest between; a short layered scene between them. Field names: the Star ch6 Hush Core file
// (bosses/hushcore.js on crew/OfflineAppsBuilder/star-ch6-data): `group`, `forms`, `between`, `join`, `calm` (CONTRACT.md 6).
//   Form 1 (c7_varek): Varek (core, 5200 HP, 8 Knots, weak Sword + Gale) in the crown hall. Ash Greatsword round 3, then
//     every 4: 50% max HP to every hero; nothing stops it but an Undo before his pin. Black Ember: Soren +2 Shade pips
//     (`shade`), so Soren must not Surge too much. Below 60% he calls a Legion Captain a round (max 2, spawn).
//     Form 1 pays nothing; only the Storm does (Star's rule for forms).
//   Between: scene c7_storm (cut c7Storm). Varek falls, his Shade breaks out; its hold on the Queen breaks and she wakes.
//   Form 2 (c7_shadestorm): the Queen joins as the form starts (`join: 'queen'`, a guest in the extra slot). Storm (core,
//     5000, 8 Knots, weak Shield + Drum + Fan) and two Wings (500 each, 3 Knots: left Gale + Sword, right Frost + Ember).
//     Storm Wing round 3, then every 3: 55% to all; it needs both Wings (break one and it stops). Swallow: Bind on one hero.
//     Quiet (ENGINE-NEEDS E6): Calm Step and Still Dance in the same round cut 4 of the Storm's Knots.
//     A calmed win (`calm: true`): the storm goes quiet, it is not destroyed (scene c7_quiet, maps.ch7.ending).
// Both forms set noCheer (CONTRACT.md 6): no cheer helper in the last fight; the Queen has the extra slot.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): Varek HP 4400 (was 5200), ATK 39 (46); Shade Storm HP 4200 (5000),
// ATK 43 (50), Storm Wing 50% (55%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c7_varek.js',
    foes: {
      c7_varekf: { name: 'Varek', lv: 25, hp: 4400, atk: 39, def: 34, aim: 38, dodge: 12, will: 16, part: true, core: true, boss: true,
        exp: 0, gold: 0, knots: 8, weak: ['sword', 'gale'],
        moves: [{ name: 'Ash Cut', power: 1.2, target: 'front', look: 'slash' }, { name: 'Black Ember', power: 0.8, target: 'front', shade: 2, look: 'burst' },
          { name: 'Crown Guard', wait: true, knot: 2 }] },
      c7_storm: { name: 'Shade Storm', lv: 25, hp: 4200, atk: 43, def: 30, aim: 40, dodge: 10, will: 18, part: true, core: true, boss: true,
        gold: 3000, drop: [], knots: 8, weak: ['shield', 'drum', 'fan'],
        moves: [{ name: 'Swallow', power: 0.8, target: 'front', status: 'daze', base: 40, look: 'burst' },
          { name: 'Ember Rain', power: 0.6, target: 'all', status: 'burn', base: 30, look: 'burst' }] },
      c7_wingl: { name: 'Left Wing', lv: 25, hp: 500, atk: 40, def: 24, aim: 38, dodge: 12, will: 12, part: true, exp: 0, gold: 0,
        knots: 3, weak: ['gale', 'sword'],
        moves: [{ name: 'Wing Slap', power: 0.9, target: 'lowest', look: 'slash' }] },
      c7_wingr: { name: 'Right Wing', lv: 25, hp: 500, atk: 40, def: 24, aim: 38, dodge: 12, will: 12, part: true, exp: 0, gold: 0,
        knots: 3, weak: ['frost', 'ember'],
        moves: [{ name: 'Wing Slap', power: 0.9, target: 'front', look: 'slash' }] }
    },
    groups: {
      c7_g_varek: { foes: ['c7_varekf'], boss: 'c7_varek' },
      c7_g_storm: { foes: ['c7_wingl', 'c7_storm', 'c7_wingr'], boss: 'c7_shadestorm' }
    },
    bosses: {
      c7_varek: { name: 'Varek', lv: 25, group: 'c7_g_varek', forms: ['c7_shadestorm'], noCheer: true,
        big: { name: 'Ash Greatsword', at: 3, every: 4, warn: 2, pct: 50, hint: 'Undo him before his pin, or Wall Up' },
        spawn: { part: 'c7_varekf', below: 60, foe: 'c6_captain', max: 2, text: 'Varek shouts: "Legion, to me!"', hint: 'a Legion Captain comes each round' } },
      c7_shadestorm: { name: 'Shade Storm', lv: 25, group: 'c7_g_storm', between: 'c7_storm', join: 'queen', calm: true, noCheer: true,
        big: { name: 'Storm Wing', at: 3, every: 3, warn: 2, pct: 50, needs: ['c7_wingl', 'c7_wingr'], hint: 'break a Wing' },
        phases: [{ below: 50, knot: 2, text: 'The storm roars. Its crown of fire flares: +2 Knots.' }],
        quiet: { techs: ['calmstep', 'stilldance'], cut: 4, text: 'Soren breathes slow. Lila dances. The storm goes still.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
