// Pip Knights24 data (games/rpg/k24/data/) tests (OWNER: K5). Stub test from the contract step; the owner grows it.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
test('spell runes have 4 levels; attach runes state a %', () => {
  for (const r of Object.values(D.runes)) {
    if (r.kind === 'spell') assert.strictEqual(r.levels.length, 4);
    if (r.kind === 'attach') assert.ok(r.pct > 0 && /%/.test(r.text));
  }
});
test('every weapon level 0 exists; unites carry mult and cd', () => {
  for (const w of Object.values(D.weapons)) assert.ok(w.lv[0]);
  for (const u of Object.values(D.unites)) assert.ok(u.mult > 0 && u.cd != null);
});
