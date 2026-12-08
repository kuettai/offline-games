// Target Sums rules. Run: node --test tests/logic-target.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../games/target/target.js');

// Play a list of [a, op, b, r] lines on the board by value; returns the steps.
function stepsFor(p, lines) {
  let slots = p.nums.slice();
  const steps = [];
  for (const [a, op, b] of lines) {
    const i = slots.indexOf(a), j = slots.findIndex((v, k) => v === b && k !== i);
    assert.ok(i >= 0 && j >= 0, `${a} and ${b} are on the board`);
    const r = T.step(slots, i, op, j);
    assert.ok(!r.error, T.lineText([a, op, b, '?']));
    slots = r.slots;
    steps.push([i, op, j]);
  }
  return steps;
}

test('target: the four signs give only whole numbers above 0', () => {
  assert.equal(T.calc(7, '+', 5), 12);
  assert.equal(T.calc(7, '-', 5), 2);
  assert.equal(T.calc(5, '-', 7), null, 'below 0');
  assert.equal(T.calc(5, '-', 5), null, '0 is not allowed');
  assert.equal(T.calc(7, '*', 5), 35);
  assert.equal(T.calc(75, '/', 5), 15);
  assert.equal(T.calc(75, '/', 4), null, 'not a whole number');
  assert.equal(T.calc(4, '/', 75), null);
});

test('target: a step uses two numbers once, the result takes the second slot', () => {
  const slots = [100, 75, 7, 7, 3, 1];
  const r = T.step(slots, 0, '-', 1);
  assert.deepEqual(r.slots, [null, 25, 7, 7, 3, 1]);
  assert.deepEqual(r.line, [100, '-', 75, 25]);
  assert.deepEqual(slots, [100, 75, 7, 7, 3, 1], 'the old board is not changed');
  assert.equal(T.step(r.slots, 0, '+', 2).error, 'pick', 'a used number cannot be picked');
  assert.equal(T.step(slots, 2, '+', 2).error, 'pick', 'not the same number twice');
  assert.equal(T.step(slots, 4, '-', 0).error, 'below');
  assert.equal(T.step(slots, 2, '/', 4).error, 'split');
  assert.equal(T.step(slots, 0, '%', 1).error, 'pick');
});

test('target: every puzzle of 300 codes a level is solvable, from its own path and by the solver', () => {
  for (const lv of [1, 2]) {
    const L = T.LEVELS[lv];
    for (let s = 0; s < 300; s++) {
      const p = T.fromCode(T.formatCode(lv, s));
      assert.ok(p, `${lv}-${s} builds`);
      assert.equal(p.nums.length, 6);
      assert.equal(p.nums.filter((n) => [25, 50, 75, 100].includes(n)).length >= L.big, true, 'big numbers');
      assert.equal(p.nums.filter((n) => n <= 10).length, 6 - L.big, 'small numbers');
      assert.ok(p.target >= L.lo && p.target <= L.hi, `${p.code}: target ${p.target} in range`);
      // The path it was built from is a real answer on the board.
      const bd = T.board(p, stepsFor(p, p.path));
      assert.ok(bd.won, `${p.code}: its own path makes ${p.target}`);
      const sol = T.solve(p.nums, p.target);
      assert.ok(sol && sol.length >= L.minSteps && sol.length <= p.path.length, `${p.code}: shortest answer ${sol && sol.length} steps`);
      assert.ok(T.board(p, stepsFor(p, sol)).won, `${p.code}: the shown answer works`);
    }
  }
});

test('target: the daily is the same all day, differs by level and day, and is solvable', () => {
  const d1 = new Date(2026, 11, 8, 7), d1b = new Date(2026, 11, 8, 23), d2 = new Date(2026, 11, 9, 7);
  assert.equal(T.dailyCode(1, d1), T.dailyCode(1, d1b));
  assert.notEqual(T.dailyCode(1, d1), T.dailyCode(2, d1));
  assert.notEqual(T.dailyCode(2, d1), T.dailyCode(2, d2));
  assert.match(T.dailyCode(2, d1), /^H-\d{5}$/);
  for (let k = 0; k < 60; k++) {
    const day = new Date(2026, 0, 1 + k);
    for (const lv of [1, 2]) {
      const p = T.fromCode(T.dailyCode(lv, day));
      assert.ok(T.solve(p.nums, p.target), `${p.code} solvable`);
    }
  }
});

test('target: codes are seeded and parse in friendly forms', () => {
  const a = T.fromCode('H-01234'), b = T.fromCode('h 1234');
  assert.deepEqual([a.nums, a.target], [b.nums, b.target], 'same code, same puzzle');
  assert.equal(b.code, 'H-01234');
  assert.equal(T.parseCode('E1234').code, 'E-01234');
  assert.equal(T.parseCode('e#7').code, 'E-00007');
  assert.equal(T.parseCode('S2-01234'), null);
  assert.equal(T.parseCode('H-123456'), null);
  assert.equal(T.parseCode(null), null);
  const seen = new Set();
  for (let s = 0; s < 50; s++) seen.add(JSON.stringify(T.fromCode('E-' + s).nums) + T.fromCode('E-' + s).target);
  assert.ok(seen.size >= 48, 'different codes, different puzzles');
  assert.match(T.randomCode(2, () => 0.5), /^H-50000$/);
});

test('target: save and load: the board comes back from the code and the steps', () => {
  const p = T.fromCode('E-00001');
  const steps = stepsFor(p, [[100, '+', 75], [7, '*', 3]]);
  const saved = JSON.parse(JSON.stringify({ code: p.code, steps }));
  const q = T.fromCode(saved.code), bd = T.board(q, saved.steps);
  assert.equal(bd.ok, 2);
  assert.deepEqual(bd.lines.map(T.lineText), ['100 + 75 = 175', '7 \u00d7 3 = 21']);
  assert.equal(bd.slots.filter((v) => v != null).length, 4);
  assert.equal(bd.best, 175, 'closest to ' + q.target);
  assert.equal(bd.won, false);
  // A bad or broken step stops the replay; the good ones stay.
  const bad = T.board(q, [steps[0], [0, '+', 1], 'junk']);
  assert.equal(bad.ok, 1);
  assert.equal(T.board(q, null).ok, 0);
});

test('target: generation and the answer are fast enough for a phone', () => {
  for (const lv of [1, 2]) {
    const times = [];
    for (let s = 0; s < 200; s++) {
      const t0 = process.hrtime.bigint();
      const p = T.fromCode(T.formatCode(lv, 7000 + s));
      T.solve(p.nums, p.target);
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    times.sort((x, y) => x - y);
    assert.ok(times[Math.floor(times.length * 0.95)] < 60, `level ${lv} p95 ${times[190].toFixed(1)} ms`);
  }
});
