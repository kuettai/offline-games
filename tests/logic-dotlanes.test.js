// Logic tests for Dot Lanes. Run: node --test tests/logic-dotlanes.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../games/dotlanes/dotlanes.js');

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
// Pinned: the 50 levels and one Daily. Do not update them without meaning to change what players see.
const LEVELS_PIN = 'a875e89ef3';
const DAILY_PIN = ['D20261208', 'ABbbbBCaddDECcadFfeeGadDfFegaAhHeeghHheeIghhhEIiG'];

// Every way to fill the board, by brute force: pair after pair, every simple lane from
// its first dot to its second through empty cells; counts fillings that use every cell (up to 2).
function brute(n, dots, limit) {
  const N = n * n, nb = D.neighbours(n), g = new Array(N).fill(-1);
  dots.forEach((d, p) => { g[d[0]] = p; g[d[1]] = p; });
  let count = 0;
  function pair(p) {
    if (count >= limit) return;
    if (p === dots.length) { if (g.every((v) => v >= 0)) count++; return; }
    const z = dots[p][1];
    (function walk(cur) {
      if (count >= limit) return;
      for (const x of nb[cur]) {
        if (x === z) { pair(p + 1); continue; }
        if (g[x] >= 0) continue;
        g[x] = p; walk(x); g[x] = -1;
      }
    })(dots[p][0]);
  }
  pair(0);
  return count;
}
function solvedLanes(b) { return b.dots.map((d, p) => D.answerLane(b, p)); }

test('dotlanes: side neighbours only, both ways', () => {
  const nb = D.neighbours(5);
  assert.deepEqual(nb[0], [1, 5]);
  assert.deepEqual(nb[12], [7, 11, 13, 17]);
  assert.deepEqual(nb[24], [19, 23]);
  nb.forEach((l, i) => l.forEach((j) => { assert.ok(nb[j].includes(i)); assert.ok(D.adjacent(5, i, j)); }));
  assert.equal(D.adjacent(5, 4, 5), false, 'end of one row is not next to the start of the next');
});

test('dotlanes: the solver agrees with brute force on 300 small boards (0, 1 or 2+ answers)', () => {
  const rng = D.mulberry32(7);
  let seen = { 0: 0, 1: 0, 2: 0 };
  for (let t = 0; t < 300; t++) {
    const n = t % 3 === 0 ? 5 : 4, N = n * n, k = 2 + Math.floor(rng() * (n === 4 ? 3 : 3));
    let dots;
    if (t % 2) {
      // Dots from a real covering, so many have answers.
      const lanes = D.cover(n, k, rng);
      if (lanes.some((l) => l.length < 2)) continue;
      dots = lanes.map((l) => [l[0], l[l.length - 1]]);
    } else {
      const cells = [...Array(N).keys()];
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      dots = [];
      for (let p = 0; p < k; p++) dots.push([cells[2 * p], cells[2 * p + 1]]);
    }
    const want = brute(n, dots, 2), got = D.solve(n, dots, 2);
    assert.equal(got.capped, false);
    assert.equal(got.count, want, `board ${t}: ${JSON.stringify(dots)}`);
    seen[want]++;
    if (got.count) {
      const b = { n, dots, answer: got.answer, k: dots.length };
      const lanes = solvedLanes(b);
      assert.ok(lanes.every(Boolean) && D.valid(b, lanes) && D.progress(b, lanes).won, 'the answer it gives is a real filling');
    }
  }
  assert.ok(seen[0] > 10 && seen[1] > 10 && seen[2] > 10, 'all three cases were tried: ' + JSON.stringify(seen));
});

test('dotlanes: 50 stored levels, 10 per size, each with one answer and lanes of 3+', () => {
  const L = D.levels(), bands = D.bands();
  assert.equal(L.length, 50);
  for (const n of [5, 6, 7, 8, 9]) assert.equal(bands[n].length, 10, n + ' x ' + n);
  assert.deepEqual(Object.keys(bands).map(Number), [5, 6, 7, 8, 9]);
  assert.equal(new Set(L).size, 50, 'no level twice');
  L.forEach((s, i) => {
    const b = D.board('L' + i);
    assert.ok(b && b.k >= D.SIZES[b.n].min && b.k <= D.SIZES[b.n].max, `L${i}: ${b && b.k} pairs`);
    assert.ok(b.k <= 13, 'at most 13 pairs (13 colours)');
    const r = D.solve(b.n, b.dots, 2);
    assert.ok(r.count === 1 && !r.capped, `L${i}: one answer`);
    assert.deepEqual(r.answer, b.answer, `L${i}: the stored answer is that answer`);
    const lanes = solvedLanes(b);
    assert.ok(lanes.every((l) => l && l.length >= 3), `L${i}: every lane 3 cells or more`);
    assert.ok(D.valid(b, lanes) && D.progress(b, lanes).won, `L${i}: the answer lanes win`);
    for (let p = 1; p < b.k; p++) assert.ok(b.dots[p][0] > b.dots[p - 1][0], `L${i}: pairs numbered in reading order`);
    assert.equal(D.encode(b), s, 'encode(decode(s)) === s');
  });
  assert.equal(hash(L.join(',')), LEVELS_PIN);
});

test('dotlanes: the 10 levels a size are the hardest 10 of the old 30, and old saves move', () => {
  // tests/fixtures/dotlanes-levels-v1.js: the 150 levels shipped v1.50.0-v1.57.0.
  const O = require('./fixtures/dotlanes-levels-v1.js'), L = D.levels();
  assert.equal(O.length, 150);
  assert.equal(D.OLD.length, 50);
  L.forEach((s, j) => assert.equal(O[D.OLD[j]], s, 'level ' + j + ' is old level ' + D.OLD[j]));
  for (let j = 0; j < 50; j++) assert.equal(Math.floor(D.OLD[j] / 30), Math.floor(j / 10), 'same size');
  // Every old level runs through migrate; a kept one keeps its board and lanes.
  const keep = D.OLD[3], lanes = solvedLanes(D.board('L3'));
  let r = D.migrate({ size: 6, last: { 5: keep, 6: 31, 9: 'x' }, timer: false },
    { L0: 1, ['L' + keep]: 1, L149: 1, L200: 1, D20261208: 1, junk: 1 },
    { id: 'L' + keep, lanes, undo: [], elapsed: 5, moves: 3 });
  assert.ok(r.changed);
  assert.deepEqual(r.done, { L3: 1, L49: 1 }, 'ticks kept only on levels still here');
  assert.deepEqual(r.set, { size: 6, last: { 5: 3 }, timer: false, lv: D.LEVELS_V });
  assert.equal(r.game.id, 'L3');
  assert.ok(D.valid(D.board(r.game.id), r.game.lanes), 'the game in progress loads on the same board');
  assert.equal(r.gone, 0);
  // A game on a dropped level is cleared; the size menu goes to its size.
  r = D.migrate({ size: 5 }, {}, { id: 'L35', lanes: [], moves: 2 });
  assert.equal(r.game, null);
  assert.equal(r.gone, 6);
  assert.equal(r.set.size, 6);
  // A Daily in progress stays; broken saves do not throw.
  const day = { id: 'D20261208', lanes: [] };
  r = D.migrate(null, [1, 2], day);
  assert.equal(r.game, day);
  assert.deepEqual(r.done, {});
  assert.equal(r.set.lv, D.LEVELS_V);
  for (const bad of [null, 'x', 7, [], { id: 5 }, { id: 'L999' }, { id: null }]) D.migrate('x', 'y', bad);
  // Only once: new saves are left alone.
  const set = { lv: D.LEVELS_V, last: { 5: 9 } }, done = { L9: 1 }, game = { id: 'L45' };
  r = D.migrate(set, done, game);
  assert.ok(!r.changed);
  assert.deepEqual([r.set, r.done, r.game], [set, done, game]);
});

test('dotlanes: make() is the same from the same seed, and the Daily follows the date', () => {
  for (const n of [5, 6, 7]) for (let s = 0; s < 5; s++) assert.equal(D.encode(D.make(n, s)), D.encode(D.make(n, s)));
  const b = D.board(DAILY_PIN[0]);
  assert.equal(b.n, 7);
  assert.equal(D.encode(b), DAILY_PIN[1], 'pinned Daily');
  assert.equal(D.dailyId(new Date(2026, 11, 8)), 'D20261208');
  assert.notEqual(D.encode(D.board('D20261209')), DAILY_PIN[1], 'the next day is another board');
  const r = D.solve(7, b.dots, 2);
  assert.ok(r.count === 1 && !r.capped);
  assert.equal(D.board('L50'), null);
  assert.equal(D.board('X1'), null);
  assert.equal(D.board('D2026'), null);
});

test('dotlanes: drawing rules: grow, back up, cut, no crossing, no other dot, stop at the twin', () => {
  const b = D.board('L0'), A = solvedLanes(b), lanes = D.emptyLanes(b);
  assert.equal(D.grab(b, lanes, A[0][0]), 0);
  assert.deepEqual(lanes[0], [A[0][0]]);
  assert.equal(D.step(b, lanes, 0, A[0][2]), false, 'not next to the pen');
  for (let j = 1; j < A[0].length; j++) assert.ok(D.step(b, lanes, 0, A[0][j]));
  assert.ok(D.joined(b, lanes[0], 0));
  const free = D.neighbours(5)[A[0][A[0].length - 1]].find((x) => lanes[0].indexOf(x) < 0 && !b.dots.some((d) => d.includes(x)));
  if (free != null) assert.equal(D.step(b, lanes, 0, free), false, 'a joined lane stops');
  // Back onto the cell before: one shorter.
  assert.ok(D.step(b, lanes, 0, A[0][A[0].length - 2]));
  assert.equal(lanes[0].length, A[0].length - 1);
  // Lane 2 may not step onto lane 1 or onto another pair's dot.
  assert.equal(D.grab(b, lanes, A[1][0]), 1);
  for (const x of D.neighbours(5)[A[1][0]]) {
    const ok = D.step(b, lanes.map((l) => l.slice()), 1, x);
    const blocked = lanes[0].includes(x) || b.dots.some((d, p) => p !== 1 && d.includes(x));
    if (blocked) assert.equal(ok, false, 'cell ' + x + ' is blocked');
  }
  // Grab a lane cell: cut back to it.
  assert.equal(D.grab(b, lanes, A[0][2]), 0);
  assert.deepEqual(lanes[0], A[0].slice(0, 3));
  // Grab the start dot: the lane is just the dot.
  assert.equal(D.grab(b, lanes, A[0][0]), 0);
  assert.deepEqual(lanes[0], [A[0][0]]);
  // Grab an empty cell: nothing.
  const empty = [...Array(25).keys()].find((x) => D.owner(lanes, x) < 0 && !b.dots.some((d) => d.includes(x)));
  assert.equal(D.grab(b, lanes, empty), -1);
  // A fast drag that skips cells still takes side steps.
  const l2 = D.emptyLanes(b);
  D.grab(b, l2, A[0][0]);
  D.drag(b, l2, 0, A[0][A[0].length - 1]);
  assert.ok(D.valid(b, l2), 'a skipped drag stays legal');
  assert.ok(l2[0].length >= 1);
});

test('dotlanes: win needs every pair joined AND every cell used', () => {
  let tried = 0;
  for (let i = 0; i < 50; i++) {
    const b = D.board('L' + i), A = solvedLanes(b);
    assert.equal(D.progress(b, A).won, true);
    assert.equal(D.progress(b, D.emptyLanes(b)).joined, 0);
    for (let p = 0; p < b.k; p++) {
      const L = A[p];
      for (let a = 0; a < L.length; a++) for (let z = a + 2; z < L.length; z++) {
        if (!D.adjacent(b.n, L[a], L[z])) continue;
        const B2 = A.map((l) => l.slice());
        B2[p] = L.slice(0, a + 1).concat(L.slice(z));
        if (!D.valid(b, B2)) continue;
        const pr = D.progress(b, B2);
        assert.equal(pr.joined, b.k);
        assert.ok(pr.filled < pr.total && !pr.won, 'a shortcut lane leaves cells: no win');
        tried++;
      }
    }
  }
  assert.ok(tried > 5, 'shortcuts tried: ' + tried);
});

test('dotlanes: hint draws one right lane and cuts lanes in its way', () => {
  const b = D.board('L40'), A = solvedLanes(b), lanes = D.emptyLanes(b);
  assert.equal(D.hint(b, lanes, 0), 0);
  assert.deepEqual(lanes[0], A[0]);
  assert.equal(D.hint(b, lanes, 0), 1, 'the next hint is the next wrong lane');
  for (let r = 2; r < b.k; r++) D.hint(b, lanes, 0);
  assert.ok(D.progress(b, lanes).won, 'hints alone can finish a board');
  assert.equal(D.hint(b, lanes, 0), -1, 'no hint when every lane is right');
  // A lane drawn into pair 1's answer cells is cut back when pair 1 is hinted.
  let cut = 0;
  for (let i = 0; i < 50; i++) {
    const c = D.board('L' + i), nb = D.neighbours(c.n), isDot = (x) => c.dots.some((d) => d.includes(x));
    for (const dot of c.dots[1]) {
      const y = nb[dot].find((x) => c.answer[x] === 0 && !isDot(x));
      if (y == null) continue;
      const l = D.emptyLanes(c);
      l[1] = [dot, y];
      assert.equal(D.hint(c, l, 0), 0);
      assert.deepEqual(l[1], [dot], `L${i}: lane 2 cut back to its dot`);
      assert.ok(D.valid(c, l));
      cut++;
      break;
    }
  }
  assert.ok(cut > 5, 'cut cases: ' + cut);
});

test('dotlanes: valid() turns down broken saves', () => {
  const b = D.board('L10'), A = solvedLanes(b);
  assert.ok(D.valid(b, A));
  assert.ok(D.valid(b, D.emptyLanes(b)));
  assert.equal(D.valid(b, A.slice(1)), false, 'too few lanes');
  const gap = A.map((l) => l.slice()); gap[0].splice(1, 1);
  assert.equal(D.valid(b, gap), false, 'a gap');
  const share = A.map((l) => l.slice()); share[1] = share[1].concat([share[0][1]]);
  assert.equal(D.valid(b, share), false, 'a shared cell');
  const start = A.map((l) => l.slice()); start[0] = start[0].slice(1);
  assert.equal(D.valid(b, start), false, 'not starting on its dot');
  assert.equal(D.valid(b, A.map((l, p) => (p ? l : [999]))), false, 'out of range');
  assert.equal(D.valid(b, A.map((l, p) => (p ? l : ['1']))), false, 'not a number');
  assert.equal(D.valid(b, null), false);
  // A save round trip keeps lanes legal.
  const saved = JSON.parse(JSON.stringify({ id: 'L10', lanes: A, undo: [D.emptyLanes(b)], elapsed: 1200, moves: 5, hints: 1, over: 'win', paused: false }));
  assert.ok(D.valid(D.board(saved.id), saved.lanes) && D.valid(b, saved.undo[0]));
});

test('dotlanes: the How to play board is a real 4 x 4 answer', () => {
  const E = D.decode(D.EXAMPLE, true);
  E.k = E.dots.length;
  assert.equal(E.n, 4);
  assert.equal(D.decode(D.EXAMPLE), null, '4 x 4 is not a play size');
  const lanes = solvedLanes(E);
  assert.ok(D.valid(E, lanes) && D.progress(E, lanes).won);
  assert.equal(D.solve(4, E.dots, 2).count, 1);
});

test('dotlanes: small files, and a Daily is quick to make', () => {
  const dir = path.join(__dirname, '..', 'games', 'dotlanes');
  const total = fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  assert.ok(fs.statSync(path.join(dir, 'dotlanes-levels.js')).size < 5000, 'levels file under 5 KB');
  assert.ok(total < 150000, 'game folder under 150 KB: ' + total);
  const t0 = Date.now();
  for (let d = 1; d <= 20; d++) D.board('D202701' + String(d).padStart(2, '0'));
  const ms = (Date.now() - t0) / 20;
  assert.ok(ms < 400, 'a Daily takes ' + ms.toFixed(0) + ' ms');
});
