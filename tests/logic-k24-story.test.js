// Pip Knights24 story (games/rpg/k24/story/) tests (OWNER: K3). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
test('seats and bonds have the contract shape', () => {
  assert.strictEqual(D.seats.hedda.hint.length, 3);
  for (const id of Object.keys(D.bonds)) assert.ok(RPG.k24Ids.unites.includes(id));
  assert.strictEqual(typeof RPG.k24CanJoin(D, { flags: {} }, 'hedda').ok, 'boolean');
  assert.ok(D.chapters.ch1.boards.every((b) => RPG.k24Ids.boards.includes(b)));
});
