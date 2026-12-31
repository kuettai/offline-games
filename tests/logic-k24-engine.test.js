// Pip Knights24 engine (games/rpg/k24/engine/) tests (OWNER: K1). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
test('reach rules (15.19)', () => {
  assert.strictEqual(RPG.k24Reach('S', 'back', 'front', true).ok, false);
  assert.strictEqual(RPG.k24Reach('M', 'back', 'back', true).ok, false);
  assert.strictEqual(RPG.k24Reach('L', 'back', 'back', true).ok, true);
});
test('rune uses grow with level; 4 spell levels', () => {
  assert.strictEqual(RPG.k24RuneUses(40).length, 4);
  assert.ok(RPG.k24RuneUses(40)[0] >= RPG.k24RuneUses(1)[0]);
  assert.strictEqual(RPG.k24SpellOpen(1), 1);
});
test('unite cooldown bands (15.21)', () => {
  assert.strictEqual(RPG.k24UniteCd(1.6), 2);
  assert.strictEqual(RPG.k24UniteCd(1.8), 3);
  assert.strictEqual(RPG.k24UniteCd(2.5), 'once');
});
test('fight starts with rows', () => {
  const st = { party: ['aled'], heroes: { aled: { lv: 1 } } };
  const b = RPG.k24StartFight(D, st, 'lowferry_g1');
  assert.strictEqual(b.foes.length, 2);
  assert.strictEqual(b.foes[1].row, 'back');
  assert.ok(Array.isArray(RPG.k24PlayRound(D, st, b, [])));
});
