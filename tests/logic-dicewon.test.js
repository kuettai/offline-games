// Pip Climb won before (v1.88.0): wins kept per class, weapon (beast, hands) and level, with the most threat points
// on level 3 (M.winAdd; v1.89.0, was level 5: an old 4 or 5 is 3), the save (M.clean), and the one-time read of old saves (M.winFill).
// Run: node --test tests/logic-dicewon.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

const run = (cls, weapon, level, won, thr, tut) => ({ cls, weapon, level, tut, thrPick: thr || null, over: { won } });

test('winAdd: a won run marks its class, weapon and level; L3 keeps the most threat points', () => {
  const st = M.blank();
  assert.equal(M.winAdd(st, run('archer', 'cross', 3, true)), true);
  assert.equal(M.winAdd(st, run('archer', 'cross', 4, false)), false, 'a loss marks nothing');
  assert.equal(M.winAdd(st, run('warrior', 'sword', 2, true, null, true)), false, 'the tutorial marks nothing');
  assert.deepEqual(st.won.c.archer, { 3: 0 });
  assert.deepEqual(st.won.w.cross, { 3: 0 });
  assert.equal(st.won.w.short, undefined);
  M.winAdd(st, run('archer', 'cross', 3, true, { hp: 2, boss: 1 }));
  const pts = M.threatPts({ hp: 2, boss: 1 });
  assert.ok(pts > 0);
  M.winAdd(st, run('archer', 'cross', 3, true, null));
  assert.equal(st.won.w.cross['3'], pts, 'a win with fewer threats keeps the best');
  M.winAdd(st, run('archer', 'cross', 5, true, { hp: 3, boss: 2 }));   // a run saved at the old level 5 ends as level 3
  assert.deepEqual(st.won.w.cross, { 3: M.threatPts({ hp: 3, boss: 2 }) }, 'an old level 5 win is a level 3 win');
  M.winAdd(st, run('archer', 'cross', D.ZEN, true));
  assert.equal(st.won.w.cross.z, 0, 'Zen counts');
  const wo = M.wonOf(st, 'c', 'archer');
  assert.deepEqual([wo.any, wo.best, wo.zen], [true, 3, true]);
  assert.deepEqual([M.wonOf(st, 'c', 'mage').any, M.wonOf(st, 'c', 'mage').best], [false, -1]);
  M.winAdd(st, run('mage', 'oak', 2, true, { hp: 3 }));
  assert.equal(st.won.c.mage['2'], 0, 'threat points count on level 3 only');
});

test('clean keeps known ids and level keys only; old saves have no won', () => {
  assert.equal(M.clean({ pips: 3 }).won, undefined);
  const st = M.clean({ won: { c: { druid: { 1: 0, 9: 1, z: 0 }, bogus: { 1: 0 } }, w: { wolf: { 5: 7, x: 1 }, nope: { 1: 0 } } }, wonV: 1 });
  assert.deepEqual(st.won, { c: { druid: { 1: 0, z: 0 } }, w: { wolf: { 3: 7 } } }, 'v1.89.0: an old level 5 key is 3');
  assert.deepEqual(M.clean({ won: { c: { mage: { 3: 0, 4: 2, 5: 5, '?': 0 } }, w: {} } }).won.c.mage, { 3: 5 }, 'old 3, 4 and 5 keep the most points');
  assert.equal(st.wonV, 1);
  assert.deepEqual(M.clean(JSON.parse(JSON.stringify(st))).won, st.won, 'round trip');
});

test('winFill: Record runs exact; class best levels; one won weapon gets its class best; else a win with level ?', () => {
  const st = M.blank();
  st.fw = { wolf: 1 };
  M.winFill(st, {
    lv: { won: 4, wonA: 2, wonM: 3, wonD: 1, wonK: 0 },
    sums: { win_warrior: 3, win_sword: 2, win_dual: 1, win_short: 1, win_mage: 2 },
    runs: [{ cls: 'mage', weapon: 'rune', level: 5, end: 'won', threat: 6 }, { cls: 'mage', weapon: 'oak', level: 4, end: 'lost' }]
  });
  assert.equal(st.wonV, 1);
  // Warrior: lv.won 4 beats every other class (3), so the Warrior won level 4, now 3 (v1.89.0); two swords won, levels not known.
  assert.deepEqual(st.won.c.warrior, { 3: 0 });
  assert.deepEqual(st.won.w.sword, { '?': 0 });
  assert.deepEqual(st.won.w.dual, { '?': 0 });
  assert.equal(st.won.w.long, undefined);
  // Archer: best 2, only the Short Bow won -> Short Bow L2.
  assert.deepEqual(st.won.c.archer, { 2: 0 });
  assert.deepEqual(st.won.w.short, { 2: 0 });
  // Mage: the Record run (old L5, 6 threat points: now L3) + best 3 (lv).
  assert.deepEqual(st.won.w.rune, { 3: 6 }, 'one known won staff gets the class best too');
  assert.equal(st.won.w.oak, undefined, 'a lost run marks nothing');
  assert.equal(st.won.c.mage['3'], 6);
  // Druid: the first win with the Wolf (st.fw) -> its class best 1. Magician: one subclass (hands) gets the class best.
  assert.deepEqual(st.won.w.wolf, { 1: 0 });
  assert.deepEqual(st.won.w.hands, { 0: 0 });
  assert.deepEqual(st.won.c.magician, { 0: 0 });
  assert.equal(st.won.c.guardian, undefined);
  assert.equal(M.wonOf(st, 'w', 'sword').best, -1);
  assert.equal(M.wonOf(st, 'w', 'sword').any, true);
});

test('winFill: the Warrior level is not guessed when another class matches the best; an empty save stays empty', () => {
  const st = M.blank();
  M.winFill(st, { lv: { won: 2, wonA: 2 }, sums: { win_warrior: 1 }, runs: [] });
  assert.deepEqual(st.won.c.warrior, { '?': 0 });
  const e = M.winFill(M.blank(), { lv: { won: -1, pick: 0 }, sums: {}, runs: [] });
  assert.deepEqual(e.won, { c: {}, w: {} });
  // Kept wins are never lost by a fill.
  const k = M.blank(); M.winAdd(k, run('guardian', 'mace', 3, true, { hp: 1 }));
  M.winFill(k, {});
  assert.ok(k.won.w.mace['3'] > 0);
});
