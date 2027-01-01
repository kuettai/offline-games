// Pip Knights24: every balance number the shared k24 rules read. Starter numbers (2027-01-01 contract).
// OWNER: the integrator only. Lines read RPG.k24Tune; they never write it. Sims tune these, not the code.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./k24.js') : root.RPG;
  RPG.k24Tune = {
    // k24Damage (engine/damage.js)
    defCut: 0.5,          // a plain hit takes off this part of DEF (same as engine chance.js)
    critMult: 1.6, critDefCut: 0.25,
    weaponLvPct: 0,       // KI: 0 = one knob. The Smithy's weapon ATK is K5's table (weapons[h].lv[n].atk, the whole ATK
                          // at level n, in k24HeroStats). Above 0 this would add a second weapon-level part on top.
    backRowShort: 0.5,    // a Short hit on a back-row target
    guardCut: 0.5,        // Defend this round
    openTaken: 1.25,      // "Open" (a Unite downside): takes +25%
    spellLvPct: 10,       // a spell's power grows this % per hero level above 1 (engine techDamage)
    // runes (15.18): spell level n opens at hero level spellOpen[n-1]; uses per battle by hero level
    spellOpen: [1, 10, 20, 32],
    usesAt: [[1, [2, 0, 0, 0]], [5, [3, 1, 0, 0]], [10, [3, 2, 0, 0]], [15, [3, 2, 1, 0]], [20, [4, 2, 1, 0]],
      [26, [4, 3, 2, 0]], [32, [4, 3, 2, 1]], [40, [5, 4, 2, 1]]],
    slotOpen: { head: 1, rhand: 12, lhand: 24, weapon: 1 },
    // Unite cooldowns (15.21): by mult band; 'once' = once a battle
    uniteCd: [[1.7, 2], [2.4, 3], [99, 'once']],
    // party (15.2, 15.3)
    partySize: 5, frontSize: 3, benchCatchUp: -1,
    // Smithy (15.13): weapon level cap by smith tier; cost per level
    smithCap: [4, 8, 12, 16], smithGold: [0, 100, 220, 400, 650, 950, 1300, 1700, 2200, 2800, 3500, 4300, 5200, 6200, 7400, 8800, 10400],
    // duel (DESIGN 6.1)
    duelGritBase: 5, duelGritEvery: 8, duelGritMax: 9, duelFocusMax: 3,
    // levels (K1 levels.js): EXP to the next level = round(a * lv^b) (D.exp wins when set); Knights24 runs to 45
    exp: { a: 10, b: 1.9 }, maxLv: 45,
    // run (battle.js): chance % = base + perSpd x (party SPD - foe SPD), clamped
    runChance: { base: 50, perSpd: 5, min: 20, max: 95 },
    // statuses (status.js): a foe move's status land base % (before WILL), and what each status does
    statusLand: 60,
    status: {
      burn: { rounds: 3, dot: 8 }, poison: { rounds: 3, dot: 6 },
      bind: { rounds: 1, skip: true }, daze: { rounds: 1, skip: true }, skip: { rounds: 1, skip: true },
      blind: { rounds: 3, hitCut: 30 },
      guardUp: { rounds: 1, taken: 0.5 }, half: { rounds: 2, taken: 0.5 }, open: { rounds: 1 },
      atkUp: { rounds: 2, atkPct: 20 }, defDown: { rounds: 3, defPct: -50 }, first: { rounds: 1, first: true },
      defendOnly: { rounds: 1 }
    },
    // rest (KI fix round 1): an inn night costs innGold x the party's average level (min innMin); the castle inn too,
    // so the Menu castle is not a free full rest in the middle of a board or dungeon
    innGold: 4, innMin: 10,
    // RPG-RULES 6 and 7 (world/roadrules.js): a used camp is ready again after campWins won fights or a new chapter;
    // a won fight stop starts a fight on a later pass passFight of the time
    campWins: 3, passFight: 0.3,
    // night (15.11): local phone hours, start inclusive, end exclusive
    nightFrom: 20, nightTo: 4
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
