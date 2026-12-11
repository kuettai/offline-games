// v1.88.2 the pact switch (user: 'There is currently no way to disable Pacts. We are forced to refund.'):
// a held pact switches on or off for free; off = no effect, no slot; 2 on at most; saved in the meta save.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

// A save with every pact's challenge done, lots of Pips and the tree open.
function rich() {
  const st = M.blank(); st.pips = 999;
  M.ACH.forEach((a) => { if (!a.box) st.ach[a.id] = a.need; });
  st.own.push('g-sentry');
  return st;
}
const lv = { won: 5 };

test('pact switch: off frees a slot, on takes one, 2 on at most', () => {
  const st = rich();
  assert.ok(M.buy(st, lv, 'p-glass')); assert.ok(M.buy(st, lv, 'p-paid'));
  assert.deepStrictEqual(M.pactsOn(st), ['p-glass', 'p-paid']);
  assert.match(M.cantBuy(st, lv, 'p-corner'), /2 pacts are on\. Switch one off first\./);
  const pips = st.pips;
  assert.ok(M.pactSwitch(st, 'p-glass', false));
  assert.strictEqual(st.pips, pips, 'switching is free');
  assert.ok(M.owns(st, 'p-glass') && !M.pactOn(st, 'p-glass'));
  assert.deepStrictEqual(M.pactsOn(st), ['p-paid']);
  assert.ok(M.buy(st, lv, 'p-corner'));   // the free slot: a 3rd pact held
  assert.deepStrictEqual(M.pactsHeld(st), ['p-glass', 'p-paid', 'p-corner']);
  assert.match(M.cantSwitch(st, 'p-glass', true), /2 pacts are on/);
  assert.ok(!M.pactSwitch(st, 'p-glass', true));
  assert.ok(M.pactSwitch(st, 'p-paid', false));
  assert.ok(M.pactSwitch(st, 'p-glass', true));
  assert.deepStrictEqual(M.pactsOn(st), ['p-glass', 'p-corner']);
  assert.strictEqual(M.cantSwitch(st, 'p-heavy', true), 'You do not hold that pact.');
  assert.strictEqual(M.cantSwitch(st, 'g-sentry', false), 'You do not hold that pact.', 'a tree box has no switch');
});

test('pact switch: an off pact gives a run nothing', () => {
  const st = rich();
  M.buy(st, lv, 'p-glass');
  const on = M.apply(D.newRun('R3SN-00001'), M.activeOwn(st), null);
  M.pactSwitch(st, 'p-glass', false);
  const off = M.apply(D.newRun('R3SN-00001'), M.activeOwn(st), null), none = M.apply(D.newRun('R3SN-00001'), [], null);
  assert.ok(on.pact && on.pact.hit === 1 && on.maxHp === none.maxHp - 12);
  assert.ok(!off.pact); assert.strictEqual(off.maxHp, none.maxHp);
  assert.ok(!M.perkList(M.activeOwn(st), 'warrior', 'sword').groups.some((g) => g.tree === 'pact'));
});

test('pact switch: signature boxes are not pacts (no switch, no slot)', () => {
  const st = rich(); st.played.warrior = true;
  ['p-glass', 'p-paid'].forEach((id) => M.buy(st, lv, id));
  assert.strictEqual(M.cantBuy(st, lv, 'p-wild'), '');
  M.buy(st, lv, 'p-wild');
  assert.deepStrictEqual(M.pactsOn(st), ['p-glass', 'p-paid']);
  assert.ok(M.activeOwn(st).includes('p-wild'));
});

test('pact switch: Packrat off carries 2 kinds; not while 3 are packed', () => {
  const st = rich();
  M.buy(st, lv, 'p-pack');
  const ids = D.SHOP_IDS.slice(0, 3);
  ids.forEach((id) => assert.ok(M.shopBuy(st, id), id));
  assert.match(M.cantSwitch(st, 'p-pack', false), /Take one back first/);
  M.shopBack(st, ids[2]);
  assert.ok(M.pactSwitch(st, 'p-pack', false));
  assert.strictEqual(M.kitTypes(st), 2);
  assert.match(M.cantShop(st, ids[2]), /2 kinds already/);
});

test('pact switch: saved, old saves all on, edited save at most 2 on, respec clears', () => {
  const st = rich();
  ['p-glass', 'p-paid'].forEach((id) => M.buy(st, lv, id));
  M.pactSwitch(st, 'p-glass', false);
  const back = M.clean(JSON.parse(JSON.stringify(st)));
  assert.deepStrictEqual(back.off, { 'p-glass': 1 });
  assert.deepStrictEqual(M.pactsOn(back), ['p-paid']);
  const old = JSON.parse(JSON.stringify(st)); delete old.off;   // a v1.87.0 save
  assert.deepStrictEqual(M.pactsOn(M.clean(old)), ['p-glass', 'p-paid']);
  const ed = JSON.parse(JSON.stringify(st)); ed.own.push('p-corner'); ed.off = { 'p-corner': 0, 'p-heavy': 1, 'g-sentry': 1 };
  const c = M.clean(ed);
  assert.deepStrictEqual(M.pactsOn(c), ['p-glass', 'p-paid'], 'the later pact goes off');
  assert.deepStrictEqual(c.off, { 'p-corner': 1 }, 'ids not held or not pacts dropped');
  M.respec(c, 'pact');
  assert.deepStrictEqual(c.off, {});
});

test('pact switch: a run keeps the pacts it started with', () => {
  const st = rich();
  M.buy(st, lv, 'p-glass');
  const s = M.apply(D.newRun('R3SN-00001'), M.activeOwn(st), null), perkOwn = M.activeOwn(st).slice();
  M.pactSwitch(st, 'p-glass', false);
  assert.ok(s.pact && s.pact.hit === 1, 'the run has its pact');
  assert.ok(perkOwn.includes('p-glass'), 'Your perks for the run still lists it');
  const back = JSON.parse(JSON.stringify(s));
  assert.ok(back.pact && back.pact.hit === 1, 'a saved run keeps it');
});
