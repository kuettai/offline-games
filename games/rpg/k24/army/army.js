// Pip Knights24 army (K2): army battle rules, pure, no DOM, no dice (15.16, 15.20, battles-v2/REPORT.md engine plan).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // State lives in st.army: { battle, turn, turns, over, squads: [{ id, side, members, kind, troops, max, col, row, f: { def, move, atk, spark, mend, path }, powers, done, wall, shred, guard, cmd, banner, rule }], used: {} }
  // Prep lives in st.armyPrep[battleId]: [{ members: [seatId x1-3] }]. Every action returns an event list.
  RPG.k24ArmyStart = function (D, st, battleId, prep) { var B = D.army.battles[battleId] || {}; st.army = { battle: battleId, turn: 1, turns: B.turns || 12, over: null, squads: [], used: {} }; return st.army; };
  RPG.k24ArmySquadInfo = function (D, st, members) { return { kind: null, troops: 0, sum: [], features: [], powers: [] }; };
  RPG.k24ArmyNearPowers = function (D, st, prep) { return []; };
  RPG.k24ArmyReach = function (D, A, squadId) { return []; };
  RPG.k24ArmyTargets = function (D, A, squadId) { return []; };
  RPG.k24ArmyPreview = function (D, A, squadId, targetId) { return { dmg: 0, back: 0, steps: [] }; };
  RPG.k24ArmyMove = function (D, A, squadId, col, row) { return []; };
  RPG.k24ArmyAttack = function (D, A, squadId, targetId) { return []; };
  RPG.k24ArmyCast = function (D, A, squadId, powerId, targetId) { return []; };
  RPG.k24ArmyFoePhase = function (D, A) { return []; };
  RPG.k24ArmyPlan = function (D, A) { return []; };
  RPG.k24ArmyEnd = function (D, st) { return { result: st.army && st.army.over, gold: 0 }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
