// tools/dice-par.js: sims split over worker threads give the same table as one thread (dev tool, not shipped).
const test = require('node:test');
const assert = require('node:assert');
const { sim } = require('../tools/dice-sim.js');
const P = require('../tools/dice-par.js');

test('dice-par: 3 threads, parts of 5 codes, same numbers as sim() in order', async () => {
  const rows = [{ n: 12, lv: 0, w: 'SN', meta: null }, { n: 8, from: 30, lv: 3, w: 'MO', meta: { own: [], thr: null } }];
  const par = await P.run(rows, 3);
  assert.deepStrictEqual(par, rows.map((r) => sim(r.n, r.from || 0, r.lv, r.w, r.meta)));
});

test('dice-par: --jobs flag parsing', () => {
  assert.deepStrictEqual(P.flags(['100', '--jobs', '4', '0,3']), { args: ['100', '0,3'], jobs: 4 });
  assert.deepStrictEqual(P.flags(['--jobs=2', 'S']), { args: ['S'], jobs: 2 });
  assert.deepStrictEqual(P.flags(['100']), { args: ['100'], jobs: 0 });
});

test('dice-sim trees: full owns one box of each pick pair (a tree a player can buy), fullx owns both', () => {
  const { TREES } = require('../tools/dice-sim.js');
  const M = require('../games/dice/dice-meta.js');
  const pairs = new Set(M.NODES.filter((n) => n.pick).map((n) => n.pick));
  assert.ok(pairs.size >= 50);
  const st = { own: [] };
  TREES.full.forEach((id) => {
    assert.notStrictEqual(M.node(id).tree, 'pact', id);
    assert.strictEqual(M.takenBy(st, id), null, id + ': its pair box is owned too');
    st.own.push(id);
  });
  pairs.forEach((p) => assert.strictEqual(TREES.full.filter((id) => M.node(id).pick === p).length, 1, p));
  // v1.85.0: less the split parts that need the 2nd box of a pair (Long Fuse, Long Snare, Spite Wall II, Smoke Puff II).
  const under2 = M.NODES.filter((n) => n.tree !== 'pact' && !n.pick && n.req.some((r) => M.node(r).pick && M.NODES.find((m) => m.pick === M.node(r).pick) !== M.node(r))).map((n) => n.id);
  assert.deepStrictEqual(under2.sort(), ['a-snare', 'g-sw2', 'k-guard2', 'w-lf']);
  const legal = M.NODES.filter((n) => n.tree !== 'pact' && !n.pick).length + pairs.size - under2.length;
  assert.strictEqual(TREES.full.length, legal);
  assert.strictEqual(TREES.fullx.length, M.NODES.filter((n) => n.tree !== 'pact').length);
  // every box's requirement is met inside the tree (req all, any one)
  TREES.full.forEach((id) => { const n = M.node(id); assert.ok(n.req.every((r) => st.own.includes(r)) && (!n.any || n.any.some((r) => st.own.includes(r))), id); });
});
