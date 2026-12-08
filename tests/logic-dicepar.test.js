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
