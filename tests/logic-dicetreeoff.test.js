// Pip Climb hero tree switched off for runs (v1.168.0): st.toff (M.clean), M.runOwn, M.dropTrees, M.offKinds, the
// signature box with its class tree, the same perks as owning less, and the win count (M.winAdd).
// Run: node --test tests/logic-dicetreeoff.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

const OWN = ['tough1', 'tough2', 'purse', 'w-hp', 'w-start', 'sword-a1', 'a-hp', 'p-wild'];

test('clean: an old save has every tree on; only known tree ids are kept', () => {
  assert.deepEqual(M.clean({ own: OWN, tv: M.TV }).toff, {});
  assert.deepEqual(M.blank().toff, {});
  const st = M.clean({ own: OWN, tv: M.TV, toff: { common: 1, warrior: 1, sword: 1, pact: 1, bogus: 1, mage: 0 } });
  assert.deepEqual(st.toff, { common: 1, warrior: 1, sword: 1 });
  assert.deepEqual(M.clean(JSON.parse(JSON.stringify(st))).toff, st.toff, 'the save round trip');
});

test('treeKind and treeSwitch: Common, a class, a subclass; pacts have their own switch', () => {
  assert.equal(M.treeKind('common'), 'common');
  assert.equal(M.treeKind('mage'), 'class');
  assert.equal(M.treeKind('bear'), 'sub');
  assert.equal(M.treeKind('pact'), null);
  const st = M.blank();
  assert.equal(M.treeSwitch(st, 'pact', false), false);
  assert.ok(M.treeSwitch(st, 'archer', false)); assert.equal(M.treeOn(st, 'archer'), false);
  assert.ok(M.treeSwitch(st, 'archer', true)); assert.equal(M.treeOn(st, 'archer'), true); assert.deepEqual(st.toff, {});
});

test('runOwn: the boxes stay bought; a run gets none of a tree off (its signature box too)', () => {
  const st = M.clean({ own: OWN, tv: M.TV, pips: 7 });
  assert.ok(M.node('p-wild').sig && M.node('p-wild').tree === 'warrior', 'p-wild is the Warrior signature box');
  M.treeSwitch(st, 'warrior', false);
  assert.deepEqual(M.runOwn(st), ['tough1', 'tough2', 'purse', 'sword-a1', 'a-hp']);
  assert.equal(st.own.length, OWN.length); assert.equal(st.pips, 7, 'no refund, no cost');
  assert.deepEqual(M.offKinds(st, 'warrior', 'sword'), ['class']);
  assert.deepEqual(M.offKinds(st, 'archer', 'short'), [], 'another class: its own switch');
  M.treeSwitch(st, 'common', false); M.treeSwitch(st, 'sword', false);
  assert.deepEqual(M.offKinds(st, 'warrior', 'sword'), ['common', 'class', 'sub']);
  assert.deepEqual(M.runOwn(st), ['a-hp']);
  M.treeSwitch(st, 'short', false);
  assert.deepEqual(M.offKinds(st, 'archer', 'short'), ['common'], 'a tree off with no boxes bought is not a kind off');
  M.pactSwitch(st, 'p-wild', false);
  assert.ok(!M.runOwn(st).includes('p-wild'));
});

test('a run with a tree off plays as one that never bought it; all on is as before', () => {
  const st = M.clean({ own: OWN, tv: M.TV });
  const full = M.apply(D.newRun('R3SN-48213'), M.runOwn(st));
  const before = M.apply(D.newRun('R3SN-48213'), M.activeOwn(st));
  assert.deepEqual([full.maxHp, full.gold, full.tree, full.wt, full.pact], [before.maxHp, before.gold, before.tree, before.wt, before.pact]);
  M.treeSwitch(st, 'common', false);
  const a = M.apply(D.newRun('R3SN-48213'), M.runOwn(st)), b = M.apply(D.newRun('R3SN-48213'), ['w-hp', 'w-start', 'sword-a1', 'a-hp', 'p-wild']);
  assert.deepEqual([a.maxHp, a.gold, a.tree, a.wt, a.pact], [b.maxHp, b.gold, b.tree, b.wt, b.pact]);
  M.treeSwitch(st, 'warrior', false); M.treeSwitch(st, 'sword', false);
  const c = M.apply(D.newRun('R3SN-48213'), M.runOwn(st)), e = M.apply(D.newRun('R3SN-48213'), []);
  assert.deepEqual([c.maxHp, c.gold, c.tree, c.wt, c.pact], [e.maxHp, e.gold, e.tree, e.wt, e.pact], 'all off = no tree');
});

test('dropTrees by kind (the sims): full-all is no tree box', () => {
  const ids = M.NODES.filter((n) => n.tree !== 'pact').map((n) => n.id);
  assert.deepEqual(M.dropTrees(ids, null, ['common', 'class', 'sub']), []);
  assert.ok(M.dropTrees(ids, null, ['class']).every((id) => M.treeKind(M.node(id).tree) !== 'class'));
  assert.ok(M.dropTrees(['p-glass'], null, ['common', 'class', 'sub']).includes('p-glass'), 'a pact stays');
});

test('winAdd counts a win with a tree off; the same Pips as the run with it on', () => {
  const st = M.blank(), w = { cls: 'warrior', weapon: 'sword', level: 2, over: { won: true }, toff: ['class'] };
  M.winAdd(st, w); M.winAdd(st, { cls: 'warrior', weapon: 'sword', level: 2, over: { won: true } }); M.winAdd(st, { cls: 'warrior', weapon: 'sword', level: 2, over: { won: false }, toff: ['sub'] });
  assert.equal(st.toffWins, 1);
  assert.equal(M.wonOf(st, 'c', 'warrior').best, 2, 'the win mark is kept');
  assert.equal(M.clean(st).toffWins, 1);
  const r = { fights: 5, elites: 1, bosses: 1, level: 2, over: { won: true }, gold: 30 };
  assert.equal(M.pips(Object.assign({ toff: ['common'] }, r)), M.pips(r));
});
