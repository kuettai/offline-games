// Pip Climb v1.76.0: the reward hints' die strip (D.faceCover). Run: node --test tests/logic-hints.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');

const run = (code, gear) => { const s = D.newRun(code); if (gear) s.gear = gear.map((id) => ({ id, up: false })); return s; };
const pick = (c, k) => c.faces.filter((x) => x[k]).map((x) => x.v);

test('v1.76.0 faceCover: faces the card takes, faces the gear takes, faces only it fills', () => {
  // Druid Bear: Grove (a sink, never covers), Claw, Twig, Seed. A Buckler takes 4-6.
  const s = run('RHB-48213');
  const b = D.faceCover(s, { id: 'buckler' });
  assert.deepStrictEqual(pick(b, 'me'), [4, 5, 6]);
  // Held against the block cards only: Twig Fence 1-3 (Claw 4-6 is an attack card, Seed a sink-like util card).
  assert.deepStrictEqual([pick(b, 'gear'), b.fills], [[1, 2, 3], [4, 5, 6]]);
  assert.deepStrictEqual(D.faceCover(s, { id: 'fieldkit' }).fills, [4]);
  assert.deepStrictEqual(D.faceCover(s, { id: 'stagram' }).fills, []);   // Claw takes 4-6
  // Warrior: Shield 1-3 (def), Sword any (atk).
  const r = run('RSN-48213');
  assert.deepStrictEqual([D.faceCover(r, { id: 'buckler' }).fills, D.faceCover(r, { id: 'hammer' }).fills], [[4, 5, 6], []]);
  // Plain gear: a 4-6 card on 1-3 gear fills 4-6; on top of 4-6 gear it fills nothing.
  const w = run('RSN-48213', ['sword']);
  w.gear = [{ id: 'herbs' }];   // any die, a real card
  assert.deepStrictEqual(D.faceCover(w, { id: 'buckler' }).fills, []);
  w.gear = [{ id: 'thorns' }];   // 1-2
  const c = D.faceCover(w, { id: 'buckler' });
  assert.deepStrictEqual([c.n, c.fills, pick(c, 'gear')], [6, [4, 5, 6], [1, 2]]);
  assert.deepStrictEqual(D.faceCover(w, { id: 'buckler', up: true }).fills, [3, 4, 5, 6]);
  // skip: the held card an upgrade replaces does not cover its own faces.
  w.gear = [{ id: 'thorns' }, { id: 'buckler' }];
  assert.deepStrictEqual(D.faceCover(w, { id: 'buckler', up: true }, 1).fills, [3, 4, 5, 6]);
  assert.deepStrictEqual(D.faceCover(w, { id: 'buckler', up: true }).fills, [3]);
  // odd / even.
  assert.deepStrictEqual(pick(D.faceCover(w, { id: 'bow' }), 'me'), [1, 3, 5]);
  assert.deepStrictEqual(pick(D.faceCover(w, { id: 'spear' }), 'me'), [2, 4, 6]);
});

test('v1.76.0 faceCover: two-dice cards, the Mage d4, spells, the Magician', () => {
  const w = run('RSN-48213');
  w.gear = [{ id: 'thorns' }];
  const e8 = D.faceCover(w, { id: 'eight' });   // total 8 exactly: 2-6 (6+2 .. 2+6)
  assert.deepStrictEqual([e8.duo, pick(e8, 'me')], ['sum', [2, 3, 4, 5, 6]]);
  assert.deepStrictEqual(pick(D.faceCover(w, { id: 'higharrow' }), 'me'), [3, 4, 5, 6]);   // 9+
  assert.deepStrictEqual(pick(D.faceCover(w, { id: 'blow2' }), 'me'), [1, 2, 3, 4, 5, 6]);   // any 2
  assert.strictEqual(D.faceCover(w, { id: 'blow2' }).duo, 'any');
  // The Mage: d4 faces; the well never covers; a spell has no strip.
  const m = run('RMO-48213');
  const f = D.faceCover(m, { id: 'buckler' });
  assert.deepStrictEqual([f.n, pick(f, 'me')], [4, [4]]);
  assert.ok(m.gear.some((g) => D.card(g, m).well));
  const spell = Object.keys(D.CARDS).find((id) => D.CARDS[id].spell);
  assert.strictEqual(D.faceCover(m, { id: spell }), null);
  assert.strictEqual(D.faceCover(m, m.gear[0]), null);   // the well itself
  assert.strictEqual(D.faceCover(run('RK-48213'), { id: 'buckler' }), null);
});
