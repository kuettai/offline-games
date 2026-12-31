// Pip Knights24 screens (games/rpg/k24/ui/, games/pipknights24/play.html) tests (OWNER: K6). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
test('screen registry opens a screen', () => {
  const host = { textContent: '' };
  K24UI.open('castle', host, {});
  assert.ok(host.textContent.length > 0);
  assert.throws(() => K24UI.open('nope', host));
});
