// Pip Knights24 world (games/rpg/k24/world/) tests (OWNER: K4). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
test('night is 20:00-04:00 phone time (15.11)', () => {
  const at = (h) => new Date(2027, 0, 1, h, 0);
  assert.strictEqual(RPG.k24IsNight(at(20)), true);
  assert.strictEqual(RPG.k24IsNight(at(3)), true);
  assert.strictEqual(RPG.k24IsNight(at(4)), false);
  assert.strictEqual(RPG.k24IsNight(at(12)), false);
});
test('boards and groups have the contract shape', () => {
  assert.ok(['A', 'B', 'C'].includes(D.boards.b_lowferry.style));
  for (const g of Object.values(D.groups)) for (const f of g.foes) assert.ok(['front', 'back'].includes(f.row));
});
