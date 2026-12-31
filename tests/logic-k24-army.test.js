// Pip Knights24 army (games/rpg/k24/army/) tests (OWNER: K2). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
test('army starts and has a sample battle', () => {
  assert.ok(D.army.battles.ab_causeway);
  const st = {};
  assert.strictEqual(RPG.k24ArmyStart(D, st, 'ab_causeway', []).battle, 'ab_causeway');
  assert.ok(Array.isArray(RPG.k24ArmyFoePhase(D, st.army)));
});
