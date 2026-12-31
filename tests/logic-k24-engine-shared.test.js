// Pip Knights24 engine: loading k24 leaves the shared RPG engine as it was (OWNER: K1). Its own file, so nothing
// loads k24 before the snapshot (node --test runs each file in its own process).
const test = require('node:test');
const assert = require('node:assert');

test('loading k24 changes no shared RPG function (Star Crew and Ribbon untouched)', () => {
  const base = require('../games/rpg/engine/rpg.js');
  const before = Object.fromEntries(Object.keys(base).map((k) => [k, base[k]]));
  const src = Object.fromEntries(Object.keys(base).filter((k) => typeof base[k] === 'function').map((k) => [k, String(base[k])]));
  const RPG = require('../games/rpg/k24/index.js');
  assert.strictEqual(RPG, base);
  for (const k of Object.keys(before)) assert.strictEqual(base[k], before[k], 'k24 changed RPG.' + k);
  for (const k of Object.keys(src)) assert.strictEqual(String(base[k]), src[k], 'k24 changed the body of RPG.' + k);
  for (const k of Object.keys(base)) if (!(k in before)) assert.ok(k.startsWith('k24'), 'k24 added a non-k24 name: ' + k);
  // a Star-style fight still runs through the shared loop, not k24's
  assert.notStrictEqual(RPG.playRound, RPG.k24PlayRound);
  assert.notStrictEqual(RPG.startFight, RPG.k24StartFight);
});
