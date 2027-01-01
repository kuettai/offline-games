// Pip Star Crew data: the chapter 6 and last boss, the Hush Core (DESIGN 5.2 boss sheet, Lv 28). One file a boss.
// Three forms in a row, no rest between; a short layered scene between forms (field names: REVIEW A6 / D).
//   Form 1 (c6_hush1): the Shell (core, 4,000) and 4 Roots (400 each). Roots regrow at the round's end unless all
//     four fell in that one round (regrow: 'allInRound'). Root Crush round 5, then every 4: 60% max HP to all; any
//     Root down stops that round's Crush, and all four down at once stops it for good. Ice Gale / Star Fall clear the
//     Roots in one round. Shell: Hits x0.5 (hard) until frozen.
//   Form 2 (c6_hush2): Rook-7 comes back as the form starts (join: 'rook', scene c6_late). The Core (core, 5,200)
//     and 2 linked Eyes (600 each, shield: true). While an Eye stands the Core takes x0.5 (shield.cut); break both
//     Eyes, or land Dawn Break (shield.breakBy, the REVIEW E11 pick), to drop it. Twin Glare round 4, then every 4:
//     55% to all; needs both Eyes. Below 60% the Core calls a Hush Mote a round (max 2). Weak Snap; a machine.
//   Form 3 (c6_hush3): the Heart (core, 2,400). Plain hits x0.25 (plainMult), techs and combos full, no weakness.
//     Last Hush round 8, then every 6: 85% to all + Hush 60%; nothing stops it, so Safe Haven, Ward II or Guard.
// Tuned by the ch6 sim (integrate-ch6): DESIGN's 21,600 HP in a row with no rest was a wall at Lv 26-28, so the forms
// are 5,600 / 6,400 / 2,400 HP and forms 2 and 3 start with EN +15 for every hero (`en`: a breath between forms).
// Win: the Heart goes quiet, it is not broken (maps.ch6.end, scene c6_calm). Only form 3 pays EXP and gold.
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/hushcore.js',
    foes: {
      c6_shell: { name: 'Hush Shell', lv: 28, hp: 4000, atk: 80, def: 44, aim: 40, dodge: 8, will: 14, part: true, core: true, boss: true, hard: 0.5,
        exp: 0, gold: 0, el: { spark: 1.5 },
        moves: [{ name: 'Slam', power: 1.1, target: 'front', look: 'bonk' }, { name: 'Low Hum', power: 0.5, target: 'all', status: 'daze', base: 30, look: 'burst' }] },
      c6_root: { name: 'Root', lv: 28, hp: 400, atk: 62, def: 30, aim: 36, dodge: 10, will: 10, part: true, regrow: 'allInRound', exp: 0, gold: 0,
        el: { frost: 1.5, gust: 1.5 },
        moves: [{ name: 'Grip', power: 0.9, target: 'lowest', look: 'slash' }, { name: 'Sap', power: 0.6, target: 'lowest', status: 'hush', base: 30, look: 'slash' }] },
      c6_core: { name: 'Hush Core', lv: 28, hp: 5200, atk: 84, def: 40, aim: 42, dodge: 10, will: 16, part: true, core: true, boss: true, machine: true,
        exp: 0, gold: 0, el: { snap: 1.5 },
        moves: [{ name: 'Pulse', power: 0.6, target: 'all', look: 'burst' }, { name: 'Press', power: 1.2, target: 'lowest', look: 'bonk' }] },
      c6_eyel: { name: 'Left Eye', lv: 28, hp: 600, atk: 70, def: 30, aim: 44, dodge: 12, will: 12, part: true, shield: true, machine: true, exp: 0, gold: 0,
        el: { snap: 1.5 },
        moves: [{ name: 'Stare', el: 'snap', power: 0.8, target: 'lowest', status: 'daze', base: 35, look: 'beam' }] },
      c6_eyer: { name: 'Right Eye', lv: 28, hp: 600, atk: 70, def: 30, aim: 44, dodge: 12, will: 12, part: true, shield: true, machine: true, exp: 0, gold: 0,
        el: { snap: 1.5 },
        moves: [{ name: 'Glare', el: 'snap', power: 0.9, target: 'front', look: 'beam' }] },
      c6_heart: { name: 'Hush Heart', lv: 28, hp: 2400, atk: 86, def: 30, aim: 44, dodge: 12, will: 20, part: true, core: true, boss: true, plainMult: 0.25,
        gold: 3000, drop: [],
        moves: [{ name: 'Quiet Wave', power: 0.6, target: 'all', status: 'hush', base: 30, look: 'burst' }, { name: 'Hum', power: 1.1, target: 'front', look: 'beam' },
          { name: 'Listen', wait: true }] }
    },
    groups: {
      c6_g_hush1: { foes: ['c6_root', 'c6_root', 'c6_shell', 'c6_root', 'c6_root'], boss: 'c6_hush1' },
      c6_g_hush2: { foes: ['c6_eyel', 'c6_core', 'c6_eyer'], boss: 'c6_hush2' },
      c6_g_hush3: { foes: ['c6_heart'], boss: 'c6_hush3' }
    },
    bosses: {
      c6_hush1: { name: 'Hush Core', lv: 28, group: 'c6_g_hush1', forms: ['c6_hush2', 'c6_hush3'],
        big: { name: 'Root Crush', at: 5, every: 4, warn: 4, pct: 60, needs: 'c6_root', hint: 'drop all four Roots in one round' },
        teach: 'icegale' },
      c6_hush2: { name: 'Hush Core', lv: 28, group: 'c6_g_hush2', between: 'c6_late', join: 'rook', en: 15,
        big: { name: 'Twin Glare', at: 4, every: 4, warn: 3, pct: 55, needs: ['c6_eyel', 'c6_eyer'], hint: 'break an Eye' },
        shield: { cut: 0.5, breakBy: 'dawnbreak' },
        spawn: { part: 'c6_core', below: 60, foe: 'c6_mote', max: 2 },
        teach: 'starfall' },
      c6_hush3: { name: 'Hush Heart', lv: 28, group: 'c6_g_hush3', between: 'c6_form3', en: 15,
        big: { name: 'Last Hush', at: 8, every: 6, warn: 4, pct: 85, status: 'hush', base: 60, hint: 'shield the crew: Safe Haven' },
        teach: 'safehaven', calm: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
