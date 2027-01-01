// Pip Star Crew data: the chapter 4 boss, Hush Warden (DESIGN 5.2 boss sheet, Lv 18), and the hold-out fight
// against it at the Pod Hall doors (DESIGN 5.2: survive 4 rounds, never a game over). One file a boss.
// Field names are the frozen ones (REVIEW A5, A6): `core` = the main body only (its fall ends the fight);
// `shield: true` on the damage-cut part, with the boss's `shield: { part, guards, cut, breakBy }`; `regrow`;
// `survive: { rounds, noLose }`. machine: true on every part (Rust Breaker and Overload hit them all).
//
// Boss fight (Root Heart, Lab 1): Body 4,600 (core) + Shield Core 800 (shield) + 2 Root Arms 500 each = 6,400
// (integrate-ch4 tune: Body 4,000 -> 4,600 HP, ATK 54 -> 58; a Lv 18 crew wins about 3 in 4 on the first try).
// While the Shield Core is up the Body takes 10%. Rust Breaker (Snap + Overload, x4 on every machine) breaks the
// Core in about two goes, or the Caretaker Pass (a key item found in Lab 1) drops it at once. At 40% the Body
// regrows both Root Arms, once. Quiet Pulse on round 5, then every 5: all heroes lose 30% max HP and get Hush
// (no techs, 2 rounds). Safe Haven (Ward + Scan) the round before blocks the Hush. Weak to Snap, resists Frost.
//
// Hold-out (Pod Hall doors, a map fight): the Warden reaches through the doors; Rook-7 needs 4 rounds to seal them.
// The Warden there cannot be hurt (`untouchable`: every hit shows "No effect"). Its two Root Tips (300 HP) make
// Root Slam (round 3, 45%); break either tip and Root Slam stops. Heroes never fall below 1 HP (noLose).
// After round 4 the fight ends as a win ('held'), pays the tips' EXP if broken, and plays c4_doors.
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/hushwarden.js',
    foes: {
      c4_wbody: { name: 'Hush Warden', lv: 18, hp: 4600, atk: 58, def: 26, aim: 21, dodge: 6, will: 8, part: true, core: true, boss: true, machine: true,
        gold: 1200, drop: ['c4_wardenplate'], el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Root Stomp', power: 1.1, target: 'front', look: 'bonk' }, { name: 'Hush Wave', power: 0.6, target: 'all', look: 'burst' },
          { name: 'Grip', power: 1.3, target: 'lowest', look: 'slash' }] },
      c4_wcore: { name: 'Shield Core', lv: 18, hp: 800, atk: 40, def: 30, aim: 20, dodge: 4, will: 8, part: true, shield: true, machine: true, exp: 0, gold: 0,
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Hum', wait: true }, { name: 'Core Beam', el: 'snap', power: 1, target: 'last', look: 'beam' }] },
      c4_warm1: { name: 'Root Arm', lv: 18, hp: 500, atk: 44, def: 20, aim: 20, dodge: 8, will: 6, part: true, machine: true, exp: 0, gold: 0,
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Root Lash', power: 1, target: 'front', look: 'slash' }, { name: 'Shh', power: 0.5, target: 'lowest', status: 'hush', base: 35, look: 'burst' }] },
      c4_warm2: { name: 'Root Arm', lv: 18, hp: 500, atk: 44, def: 20, aim: 20, dodge: 8, will: 6, part: true, machine: true, exp: 0, gold: 0,
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Root Grab', power: 1.1, target: 'last', status: 'daze', base: 30, look: 'bonk' }, { name: 'Root Lash', power: 1, target: 'front', look: 'slash' }] },
      // the hold-out
      c4_hwarden: { name: 'Hush Warden', lv: 18, hp: 9999, atk: 50, def: 99, aim: 20, dodge: 0, will: 99, part: true, boss: true, machine: true,
        untouchable: true, exp: 0, gold: 0,
        moves: [{ name: 'Door Bash', power: 0.8, target: 'all', look: 'burst' }, { name: 'Grip', power: 1.2, target: 'front', look: 'slash' }] },
      c4_htip1: { name: 'Root Tip', lv: 17, hp: 300, atk: 40, def: 16, aim: 19, dodge: 8, will: 5, part: true, machine: true, exp: 700, gold: 60,
        el: { snap: 1.5, frost: 0.5 }, drop: ['c4_rootbit'],
        moves: [{ name: 'Poke', power: 1, target: 'lowest', look: 'slash' }] },
      c4_htip2: { name: 'Root Tip', lv: 17, hp: 300, atk: 40, def: 16, aim: 19, dodge: 8, will: 5, part: true, machine: true, exp: 700, gold: 60,
        el: { snap: 1.5, frost: 0.5 }, drop: ['c4_rootbit'],
        moves: [{ name: 'Shh', power: 0.5, target: 'front', status: 'hush', base: 30, look: 'burst' }] }
    },
    groups: {
      c4_g_warden: { foes: ['c4_warm1', 'c4_wcore', 'c4_wbody', 'c4_warm2'], boss: 'hushwarden' },
      c4_g_hold: { foes: ['c4_htip1', 'c4_hwarden', 'c4_htip2'], boss: 'c4_holdout' }
    },
    bosses: {
      hushwarden: { name: 'Hush Warden', lv: 18,
        big: { name: 'Quiet Pulse', at: 5, every: 5, warn: 3, pct: 30, status: 'hush', base: 85, hint: 'Safe Haven blocks the Hush' },
        shield: { part: 'c4_wcore', guards: 'c4_wbody', cut: 0.1, breakBy: ['rustbreaker', 'c4_pass'],
          text: 'The Shield Core hums. The Warden takes only 10%.', broke: 'The Shield Core cracks! The Warden is open.' },
        regrow: { once: true, of: 'c4_wbody', below: 40, parts: ['c4_warm1', 'c4_warm2'], text: 'The Root Arms grow back!' },
        teach: 'rustbreaker' },
      c4_holdout: { name: 'Hush Warden', lv: 18,
        big: { name: 'Root Slam', at: 3, warn: 2, pct: 45, needs: ['c4_htip1', 'c4_htip2'], hint: 'break a Root Tip' },
        survive: { rounds: 4, noLose: true, after: 'c4_doors', text: 'Hold on! The doors close in {n} rounds.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
