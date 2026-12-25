// Pip Swap logic: start boards, legal swaps, lines (3, 4, L/T, 5), specials and combos, chains, gravity past holes and
// under lint, every goal and blocker, stars and leftover moves, shuffle when stuck, the 140 levels in 7 worlds (valid,
// and the human-like bot wins each one in its band within its moves), the Daily (stable from the date), the save, and the
// wiring. v1.179.0: a Zip or Snap swiped with any button fires (no line needed), the hint finds a combo, orders, double
// knots, mildew, bobbins, needle eyes, stars from moves left, worlds that open in order, old saves never lose stars.
// Run: node --test tests/logic-pipswap.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');

const N = 8, at = (r, c) => r * N + c;
const FULL = ['########', '########', '########', '########', '########', '########', '########', '########'];
const defOf = (rows, goals, extra) => Object.assign({ n: 1, name: 't', rows: rows || FULL, goals: goals || [{ t: 'score', n: 999999 }], m: 20, s: [3, 6], kinds: 5 }, extra || {});
// A board with no line anywhere: kind (2r + c) % 5 (rows and columns never repeat 3 in a row).
const fill = (r, c) => (2 * r + c) % 5;
function board(cells, rows, goals, extra) {
  const S = E.start(defOf(rows, goals, extra), 1);
  for (let i = 0; i < 64; i++) S.p[i] = S.mask[i] && !S.lint[i] ? fill(Math.floor(i / N), i % N) : -1;
  // cells: { 'r,c': token } with token '3' plain, '3h' row Zip, '3v' column Zip, '3s' Snap, 'P' Spool, 'T' thimble, '3k' knot,
  // '3d' double knot, '3b5' a bobbin with 5 left
  for (const k in cells) {
    const [r, c] = k.split(',').map(Number), t = cells[k];
    S.p[at(r, c)] = t === 'P' ? E.SPOOL : t === 'T' ? E.THIMBLE : t[1] === 'b' ? +t[0] + E.BOB + (+t.slice(2) << 9) : +t[0] + ({ h: 8, v: 16, s: 24, k: 64, d: 192 }[t[1]] || 0);
  }
  return S;
}
const kinds = (S) => S.p.map((v) => E.kind(v));
const clears = (o) => o.steps.filter((s) => s.type === 'clear');

test('pipswap: no line on any start board, and always a swap (every level, 5 seeds)', () => {
  for (const lv of E.LEVELS) for (let s = 1; s <= 5; s++) {
    const S = E.start(lv, s * 977);
    assert.equal(E.hasRuns(S), false, `level ${lv.n} seed ${s}: no ready line`);
    assert.ok(E.legalMoves(S).length > 0, `level ${lv.n} seed ${s}: a swap`);
    assert.equal(S.K, lv.kinds || (lv.n > 20 ? 6 : 5));
    S.p.forEach((v, i) => { if (!S.mask[i] || S.lint[i]) assert.equal(v, -1); else assert.ok(v >= 0); });
  }
});

test('pipswap: a legal swap makes a line; others slide back and cost nothing', () => {
  const S = board({ '0,0': '1', '0,1': '1', '1,2': '1' });
  assert.equal(E.hasRuns(S), false);
  assert.equal(E.canSwap(S, at(0, 2), at(1, 2)), true, 'the 1 below moves up: 1 1 1');
  assert.equal(E.canSwap(S, at(0, 2), at(0, 4)), false, 'not side by side');
  assert.equal(E.canSwap(S, at(5, 5), at(5, 6)), false, 'no line');
  const before = S.p.slice(), o = E.move(S, at(5, 5), at(5, 6));
  assert.equal(o.ok, false); assert.equal(o.steps[0].type, 'back'); assert.equal(S.moves, 20); assert.deepEqual(S.p, before);
  const o2 = E.move(S, at(0, 2), at(1, 2));
  assert.equal(o2.ok, true); assert.equal(S.moves, 19); assert.equal(S.used, 1);
  assert.deepEqual(clears(o2)[0].groups[0].cells.sort((a, b) => a - b), [0, 1, 2]);
  assert.equal(clears(o2)[0].gain, 60, '20 a button');
  // a knot cannot be swapped; holes cannot be swapped into
  const K = board({ '0,0': '1', '0,1': '1', '1,2': '1k' });
  assert.equal(E.canSwap(K, at(0, 2), at(1, 2)), false, 'knot');
  const H = board({}, ['#.######', '########', '########', '########', '########', '########', '########', '########']);
  assert.equal(E.canSwap(H, 0, 1), false, 'hole');
});

test('pipswap: lines find the right special: 4 Zip by its line, L/T Snap, 5 Spool', () => {
  const four = board({ '3,0': '2', '3,1': '2', '3,3': '2', '2,2': '2' });
  let gs = E.groups(E.runs(Object.assign(four, {})), [], four);
  four.p[at(3, 2)] = 2; four.p[at(2, 2)] = fill(2, 2) === 2 ? 3 : fill(2, 2);
  gs = E.groups(E.runs(four), [at(3, 2)], four);
  assert.equal(gs.length, 1); assert.equal(gs[0].make, E.ZH, 'a row of 4: row Zip'); assert.equal(gs[0].spot, at(3, 2), 'on the swapped square');
  const col = board({ '1,4': '3', '2,4': '3', '3,4': '3', '4,4': '3' });
  for (const [r, c] of [[0, 4], [5, 4]]) if (col.p[at(r, c)] === 3) col.p[at(r, c)] = 1;
  gs = E.groups(E.runs(col), [], col); assert.equal(gs[0].make, E.ZV, 'a column of 4: column Zip');
  const L = board({ '5,1': '4', '5,2': '4', '5,3': '4', '6,1': '4', '7,1': '4' });
  gs = E.groups(E.runs(L), [], L); assert.equal(gs.length, 1); assert.equal(gs[0].make, E.SNAP, 'L'); assert.equal(gs[0].spot, at(5, 1), 'where the lines cross');
  const T = board({ '2,3': '0', '2,4': '0', '2,5': '0', '3,4': '0', '4,4': '0' });
  gs = E.groups(E.runs(T), [], T); assert.equal(gs[0].make, E.SNAP, 'T');
  const five = board({ '6,0': '1', '6,1': '1', '6,2': '1', '6,3': '1', '6,4': '1' });
  for (const c of [5]) if (five.p[at(6, c)] === 1) five.p[at(6, c)] = 2;
  gs = E.groups(E.runs(five), [], five); assert.equal(gs[0].make, 4, 'five: Spool'); assert.equal(E.make(1, 4), E.SPOOL);
  // made by a real move: the swap square holds the Zip after the clear
  const m = board({ '0,0': '2', '0,1': '2', '0,3': '2', '1,2': '2' });
  if (m.p[at(0, 4)] === 2) m.p[at(0, 4)] = 3;
  const o = E.move(m, at(1, 2), at(0, 2));
  assert.equal(clears(o)[0].made[0].i, at(0, 2)); assert.equal(E.spec(clears(o)[0].made[0].v), E.ZH);
});

test('pipswap: specials fire when caught: Zip its line, Snap the 3 x 3, Spool its kind', () => {
  const z = board({ '4,0': '1h', '4,1': '1', '3,2': '1' });
  z.p[at(4, 2)] = 3; z.p[at(4, 3)] = 4;
  assert.equal(E.hasRuns(z), false);
  const o = E.move(z, at(3, 2), at(4, 2)), c = clears(o)[0];
  for (let j = 0; j < 8; j++) assert.ok(c.cleared.includes(at(4, j)), 'row 4 col ' + j);
  assert.equal(c.fired[0].sp, E.ZH);
  const v = board({ '0,5': '2v', '1,5': '2', '2,6': '2' });
  if (v.p[at(2, 5)] === 2) v.p[at(2, 5)] = 0;
  const ov = E.move(v, at(2, 6), at(2, 5));
  for (let r = 0; r < 8; r++) assert.ok(clears(ov)[0].cleared.includes(at(r, 5)), 'column 5 row ' + r);
  const s = board({ '4,4': '0s', '4,5': '0', '3,6': '0' });
  s.p[at(4, 6)] = 2;
  const os = E.move(s, at(3, 6), at(4, 6)), cs = clears(os)[0];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) assert.ok(cs.cleared.includes(at(4 + dr, 4 + dc)), 'snap 3x3');
  // Spool swapped with a button: every button of that kind
  const p = board({ '6,6': 'P' });
  const k = E.kind(p.p[at(6, 7)]), want = kinds(p).map((x, i) => (x === k ? i : -1)).filter((i) => i >= 0);
  const op = E.move(p, at(6, 6), at(6, 7)), cp = clears(op)[0];
  assert.equal(cp.combo, 'spool');
  for (const i of want) assert.ok(cp.cleared.includes(i), 'kind ' + k + ' at ' + i);
  assert.ok(cp.cleared.includes(at(6, 6)) && cp.cleared.includes(at(6, 7)));
  // a Spool caught in a blast clears the most common kind
  assert.equal(E.isSpool(E.make(0, 4)), true);
});

test('pipswap: combos: Zip+Zip cross, Zip+Snap 3+3 lines, Snap+Snap 5 x 5, Spool+Zip, Spool+Snap, Spool+Spool', () => {
  const area = (S, o) => new Set(clears(o)[0].cleared);
  let S = board({ '3,3': '1h', '3,4': '2v' }), o = E.move(S, at(3, 3), at(3, 4)), a = area(S, o);
  assert.equal(clears(o)[0].combo, 'zip+zip');
  for (let j = 0; j < 8; j++) { assert.ok(a.has(at(3, j))); assert.ok(a.has(at(j, 4)), 'column of the square the first moved to'); }
  S = board({ '3,3': '1h', '3,4': '2s' }); o = E.move(S, at(3, 3), at(3, 4)); a = area(S, o);
  assert.equal(clears(o)[0].combo, 'zip+snap');
  for (let d = -1; d <= 1; d++) for (let j = 0; j < 8; j++) { assert.ok(a.has(at(3 + d, j))); assert.ok(a.has(at(j, 4 + d))); }
  S = board({ '3,3': '1s', '3,4': '2s' }); o = E.move(S, at(3, 3), at(3, 4)); a = area(S, o);
  assert.equal(clears(o)[0].combo, 'snap+snap');
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) assert.ok(a.has(at(3 + dr, 4 + dc)), '5x5');
  assert.ok(!a.has(at(0, 0)));
  S = board({ '5,5': 'P', '5,6': '3h' });
  const n3 = kinds(S).filter((x) => x === 3).length;
  o = E.move(S, at(5, 5), at(5, 6));
  assert.equal(clears(o)[0].combo, 'spool+zip');
  assert.ok(clears(o)[0].fired.length >= n3, 'every kind-3 button became a Zip and fired');
  S = board({ '5,5': 'P', '5,6': '2s' }); o = E.move(S, at(5, 5), at(5, 6));
  assert.equal(clears(o)[0].combo, 'spool+snap'); assert.ok(clears(o)[0].fired.every((f) => f.sp === E.SNAP));
  S = board({ '5,5': 'P', '5,6': 'P' }); o = E.move(S, at(5, 5), at(5, 6));
  assert.equal(clears(o)[0].combo, 'spool+spool'); assert.equal(new Set(clears(o)[0].cleared).size, 64, 'the whole board');
  // a Spool beside a thimble is no swap
  S = board({ '5,5': 'P', '5,6': 'T' }); assert.equal(E.canSwap(S, at(5, 5), at(5, 6)), false);
});

test('pipswap: a falling line clears on its own (Chain x2, double score)', () => {
  const S = board({ '6,0': '3', '7,0': '3', '5,1': '3', '5,0': '0', '4,0': '1', '7,1': '1', '7,2': '1' });
  for (const [r, c] of [[4, 1], [4, 2], [3, 0], [2, 0], [6, 1], [6, 2]]) if ([1, 3].includes(S.p[at(r, c)])) S.p[at(r, c)] = r % 2 ? 2 : 4;
  assert.equal(E.hasRuns(S), false);
  const o = E.move(S, at(5, 0), at(5, 1)), cs = clears(o);
  assert.ok(cs.length >= 2, 'two clears');
  assert.equal(cs[1].step, 2);
  assert.ok(cs[1].cleared.includes(at(7, 0)) && cs[1].cleared.includes(at(7, 1)) && cs[1].cleared.includes(at(7, 2)));
  assert.equal(cs[1].gain, cs[1].cleared.length * 40, 'x2');
  assert.ok(S.chain >= 2);
  // random play: every step's gain is 20 x buttons x step
  const R = E.start(E.level(1), 42);
  for (let t = 0; t < 10 && !R.over; t++) { const m = E.botPick(R); E.move(R, m[0], m[1]).steps.filter((s) => s.type === 'clear').forEach((s) => assert.equal(s.gain, s.cleared.length * 20 * s.step)); }
});

// v1.184.0, the Candy Crush way: new buttons only at a column's top square; holes and lint stop a straight fall; the
// squares under them fill by a short diagonal slide from up-left or up-right.
test('pipswap: refill: new buttons only at the top; under a hole or lint a button slides in from the side', () => {
  const rows = ['########', '########', '.#######', '########', '########', 'l#######', '########', '########'];
  const S = board({}, rows, [{ t: 'score', n: 1e6 }]);
  assert.deepEqual(E.spawners(S), [0, 1, 2, 3, 4, 5, 6, 7], 'one top square a column');
  const nb = S.p[at(2, 1)];
  S.p[at(4, 0)] = -1; S.p[at(3, 0)] = -1;
  const f = E.fall(S);
  assert.equal(S.p[at(2, 0)], -1, 'the hole stays empty');
  assert.equal(S.p[at(5, 0)], -1, 'the lint square holds no piece');
  const side = f.moves.find((m) => m[0] === at(2, 1));
  assert.ok(side && side[2][1] === at(3, 0), 'the button up-right slid down-left under the hole');
  assert.ok(S.p[at(4, 0)] === nb || S.p[at(3, 0)] >= 0);
  assert.ok(f.spawns.every((s) => s.top && Math.floor(s.path[0] / N) === 0), 'new buttons drop in at row 0 only');
  // every step of every trip is one square down, one down-left or down-right
  f.moves.concat(f.spawns.map((s) => [0, 0, s.path])).forEach((m) => m[2].slice(1).forEach((x, k) => {
    const a = E.rc(m[2][k]), b = E.rc(x);
    assert.ok(b[0] - a[0] === 1 && Math.abs(b[1] - a[1]) <= 1, 'one square down');
  }));
  // under the lint: it fills from the side too, never a new button in place
  S.p[at(7, 0)] = -1; S.p[at(6, 0)] = -1;
  const f2 = E.fall(S);
  assert.ok(f2.spawns.every((s) => s.top), 'no new button appears under the lint');
  assert.equal(S.p.filter((v, i) => S.mask[i] && !S.lint[i] && v < 0).length, 0, 'no gap left');
  // a full row of lint: nothing can reach below it yet, so a new button comes in under it (no square stays empty)
  const W = board({}, ['########', '########', '########', 'llllllll', '########', '########', '########', '########'], [{ t: 'score', n: 1e6 }]);
  W.p[at(7, 3)] = -1;
  const f3 = E.fall(W);
  assert.ok(f3.spawns.some((s) => !s.top && s.i === at(4, 3)), 'a new button just under the lint');
  assert.equal(W.p.filter((v, i) => W.mask[i] && !W.lint[i] && v < 0).length, 0);
});

test('pipswap: refill: 1.10 Hourglass fills its bottom through the 2-wide neck, then spreads left and right', () => {
  const lv = E.level(10);
  const bottom = []; for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if (lv.rows[r][c] !== '.') bottom.push(at(r, c));
  let leftFirst = 0, rightFirst = 0;   // slides down-left, down-right
  for (let s = 1; s <= 20; s++) {
    const S = E.start(lv, 77 + s * 31);
    S.used = s;
    bottom.forEach((i) => { S.p[i] = E.EMPTY; });
    const f = E.fall(S);
    assert.ok(bottom.every((i) => S.p[i] >= 0), 'the bottom is full');
    f.spawns.forEach((x) => assert.ok([3, 4].includes(x.path[0]), 'new buttons drop in above the neck only'));
    f.moves.concat(f.spawns.map((x) => [0, x.i, x.path])).filter((m) => bottom.includes(m[1])).forEach((m) => {
      assert.ok(m[2].some((i) => i === at(4, 3) || i === at(4, 4)), 'came through the neck');
    });
    f.moves.concat(f.spawns.map((x) => [0, x.i, x.path])).forEach((m) => m[2].forEach((x, k) => {
      if (k && x % N < m[2][k - 1] % N) leftFirst++; else if (k && x % N > m[2][k - 1] % N) rightFirst++;
    }));
  }
  assert.ok(Math.abs(leftFirst - rightFirst) <= 0.2 * (leftFirst + rightFirst), `slides go both ways about the same (left ${leftFirst}, right ${rightFirst})`);
});

test('pipswap: refill: every level, 200 refills, every square gets a button; a swap or a shuffle is always there', () => {
  for (const lv of E.LEVELS) {
    const S = E.start(lv, 900 + lv.n);
    const open = []; for (let i = 0; i < 64; i++) if (S.mask[i] && !S.lint[i]) open.push(i);
    for (let t = 0; t < 200; t++) {
      // empty a random handful (like a clear), then fall
      const k = 3 + (t % 9);
      for (let j = 0; j < k; j++) { const i = open[(t * 7 + j * 13 + lv.n) % open.length]; if (!E.isThimble(S.p[i]) && !E.isNeedle(S.p[i])) S.p[i] = E.EMPTY; }
      E.fall(S);
      open.forEach((i) => assert.ok(S.p[i] >= 0, `level ${lv.n}: refill ${t}: square ${i} is empty`));
    }
    if (!E.legalMoves(S).length) { E.shuffle(S); assert.ok(E.legalMoves(S).length > 0, `level ${lv.n}: a swap after the shuffle`); }
  }
});

// v1.184.0: the user: 'Pip Swap 1.17, should make the left 3 columns has new tile flow from top, the right tile should
// flow from the bottom of the left.' Three needle eyes join the foot of each left column to the head of a right one.
test('pipswap: 1.17 Two islands: new buttons drop in only at the top left; the right side is fed through the eyes', () => {
  const lv = E.level(17);
  assert.ok(lv.tip, '1.17 says how its buttons flow');
  assert.deepEqual(lv.eyes, [[7, 0, 0, 5], [7, 1, 0, 6], [7, 2, 0, 7]]);
  let fed = 0;
  for (let s = 1; s <= 40; s++) {
    const S = E.start(lv, 9001 + s * 313);
    assert.deepEqual(E.spawners(S), [0, 1, 2], 'only the left columns have a top square that drops in');
    for (let t = 0; t < 6; t++) {
      for (let k = 0; k < 6; k++) { const i = at((s * 3 + t * 5 + k) % 8, [0, 1, 2, 5, 6, 7][(s + t + k * 5) % 6]); S.p[i] = E.EMPTY; }
      const f = E.fall(S);
      f.spawns.forEach((sp) => assert.ok(sp.top && [0, 1, 2].includes(sp.path[0]), 'new buttons at the top left'));
      f.moves.concat(f.spawns.map((x) => [x.path[0], x.i, x.path])).forEach((m) => m[2].forEach((x, k) => {
        if (k && x % N >= 5 && m[2][k - 1] % N <= 2) { fed++; assert.ok(x === at(0, m[2][k - 1] % N + 5) && m[2][k - 1] === at(7, x % N - 5), 'in at the bottom left, out at the top right'); }
      }));
      S.p.forEach((v, i) => { if (S.mask[i]) assert.ok(v >= 0, `square ${i} is filled`); });
    }
  }
  assert.ok(fed > 100, `fed through the eyes ${fed} times`);
});

test('pipswap: goals and blockers: score, collect, felt (2 layers), lint (2 layers), knots, thimbles', () => {
  // felt: a match on felt takes a layer; 2-layer felt needs two
  let S = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, ['fFf#####', '########', '########', '########', '########', '########', '########', '########'], [{ t: 'felt' }]);
  assert.equal(S.goals[0].n, 4);
  E.move(S, at(0, 2), at(1, 2));
  assert.equal(S.felt[0], 0); assert.equal(S.felt[1], 1, '2 layers: one left'); assert.equal(S.goals[0].got >= 3, true);
  // lint: a match next to it takes a layer; a blast on it too; 2 layers need two
  S = board({ '1,0': '1', '1,1': '1', '2,2': '1' }, ['L#######', '########', '########', '########', '########', '########', '########', '########'], [{ t: 'lint' }]);
  assert.equal(S.goals[0].n, 2);
  E.move(S, at(2, 2), at(1, 2));
  assert.equal(S.lint[0], 1, 'one layer off'); assert.equal(S.goals[0].got, 1);
  S = board({ '1,0': '1h' }, ['l#######', '########', '########', '########', '########', '########', '########', '########'], [{ t: 'lint' }]);
  S.p[at(1, 1)] = 1; S.p[at(2, 2)] = 1; if (S.p[at(1, 2)] === 1) S.p[at(1, 2)] = 3;
  const before = S.goals[0].got; E.move(S, at(2, 2), at(1, 2));
  assert.equal(S.lint[0], 0); assert.ok(S.goals[0].got > before);
  // a Zip's blast through lint takes a layer
  S = board({ '3,1': '2h', '3,2': '2', '2,3': '2' }, ['########', '########', '########', '#######l', '########', '########', '########', '########'], [{ t: 'lint' }]);
  if (S.p[at(3, 3)] === 2) S.p[at(3, 3)] = 0;
  E.move(S, at(2, 3), at(3, 3));
  assert.equal(S.lint[at(3, 7)], 0, 'the Zip reached the lint');
  // knot: cannot swap, still matches, first match cuts it and the button stays
  S = board({ '0,0': '1k', '0,1': '1', '1,2': '1' }, null, [{ t: 'knot' }, { t: 'score', n: 1e6 }], {});
  S.goals[0].n = 1;
  const o = E.move(S, at(1, 2), at(0, 2));
  assert.ok(clears(o)[0].knots.includes(0));
  assert.ok(!clears(o)[0].cleared.includes(0), 'the knotted button stays');
  assert.equal(S.goals[0].got, 1);
  // collect: counts cleared buttons of the kind
  S = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, null, [{ t: 'collect', k: 1, n: 50 }]);
  E.move(S, at(1, 2), at(0, 2));
  assert.ok(S.goals[0].got >= 3);
  // thimble: never matches; leaves from the lowest square of its column
  S = board({ '6,0': 'T', '7,0': '2', '7,1': '2', '6,2': '2' }, null, [{ t: 'thimble', n: 1 }]);
  if (S.p[at(7, 2)] === 2) S.p[at(7, 2)] = 4;
  if (S.p[at(7, 3)] === 2) S.p[at(7, 3)] = 0;
  assert.equal(E.hasRuns(S), false);
  assert.equal(E.exits(S).length, 8);
  const ot = E.move(S, at(6, 2), at(7, 2));
  assert.ok(ot.steps.some((s) => s.type === 'exit' && s.cells.includes(at(7, 0))), 'the thimble fell to row 7 and left');
  assert.equal(S.thOut, 1); assert.equal(S.over, 'won');
  // score goal
  S = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, null, [{ t: 'score', n: 60 }]);
  E.move(S, at(1, 2), at(0, 2)); assert.equal(S.over, 'won');
});

test('pipswap: stars from moves left (not score); leftover moves become Zips; a loss when moves run out', () => {
  assert.equal(E.starsFor(1, [3, 6]), 1); assert.equal(E.starsFor(3, [3, 6]), 2); assert.equal(E.starsFor(5, [3, 6]), 2); assert.equal(E.starsFor(6, [3, 6]), 3);
  for (const [m, s, st] of [[6, [6, 7], 1], [6, [5, 7], 2], [6, [3, 5], 3]]) {
    const S = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, null, [{ t: 'score', n: 60 }], { m, s });
    const o = E.move(S, at(1, 2), at(0, 2));
    assert.equal(S.over, 'won'); assert.equal(S.left, 5, 'met with 5 moves left'); assert.equal(S.stars, st, s + ': ' + st + ' stars');
    assert.equal(S.finish, 5, '5 moves left became 5 Zips'); assert.equal(S.moves, 0);
    assert.equal(o.steps.filter((x) => x.type === 'finish').length, 5);
    assert.ok(S.score > 60 + 5 * 100, 'the Zips scored, but the stars did not change');
  }
  const L = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, null, [{ t: 'score', n: 1e6 }], { m: 1 });
  E.move(L, at(1, 2), at(0, 2));
  assert.equal(L.over, 'lost'); assert.equal(L.stars, 0);
  assert.equal(E.legalMoves(L).length, 0, 'no swaps after the end');
});

test('pipswap: no swap left: the board shuffles itself (a small 3 x 3 board)', () => {
  const rows = ['###.....', '###.....', '###.....', '........', '........', '........', '........', '........'];
  let seen = 0;
  for (let s = 1; s < 400 && seen < 3; s++) {
    const S = E.start(defOf(rows, [{ t: 'score', n: 1e6 }], { kinds: 6, m: 30 }), s);
    for (let t = 0; t < 20 && !S.over; t++) {
      const ms = E.legalMoves(S); if (!ms.length) break;
      const o = E.move(S, ms[0][0], ms[0][1]);
      if (o.steps.some((x) => x.type === 'shuffle')) { seen++; assert.ok(E.legalMoves(S).length > 0, 'a swap after the shuffle'); assert.equal(E.hasRuns(S), false); }
    }
  }
  assert.ok(seen >= 1, 'saw a shuffle');
  // shuffle keeps knots and thimbles where they are
  const K = board({ '2,2': '1k', '5,5': 'T' });
  E.shuffle(K);
  assert.equal(K.p[at(2, 2)], 1 + 64); assert.equal(K.p[at(5, 5)], E.THIMBLE);
});

// v1.198.0: 154 levels in play order, 22 a world (tests/logic-pipswap-tiers.test.js checks the tiers and bosses).
const W0 = (lv) => E.worldOf(lv.n);
test('pipswap: the 154 levels are valid: 8 x 8 text, goals that exist on the board, moves and moves-left star marks', () => {
  assert.equal(E.LEVELS.length, 154);
  E.WORLDS.forEach((w, wi) => assert.deepEqual(w.ids.slice().sort((a, b) => a - b), Array.from({ length: 20 }, (_, k) => 20 * wi + k + 1).concat([141 + 2 * wi, 142 + 2 * wi]), 'World ' + (wi + 1) + ' keeps its own ids'));
  E.LEVELS.forEach((lv) => {
    assert.ok(lv.name);
    assert.equal(lv.rows.length, 8); lv.rows.forEach((r) => assert.ok(E.CH.test(r), lv.n + ': ' + r));
    const L = E.parse(lv), open = L.mask.filter(Boolean).length;
    assert.ok(open >= 30, lv.n + ': enough squares');
    assert.ok(lv.goals.length >= 1 && lv.goals.length <= 3);
    lv.goals.forEach((g) => {
      assert.ok(['score', 'collect', 'felt', 'lint', 'knot', 'thimble', 'mold', 'bobbin', 'make', 'thread', 'needle', 'dye', 'combo'].includes(g.t));
      if (g.t === 'felt') assert.ok(L.felt.some(Boolean)); if (g.t === 'lint') assert.ok(L.lint.some((x, i) => x && !L.mold[i])); if (g.t === 'knot') assert.ok(L.knot.some(Boolean));
      if (g.t === 'mold') assert.ok(L.mold.some(Boolean)); if (g.t === 'bobbin') assert.ok(L.bob.length > 0 && g.n >= L.bob.length);
      if (g.t === 'make') assert.ok(['zip', 'snap', 'spool'].includes(g.sp) && g.n > 0);
      if (g.t === 'collect') assert.ok(g.k >= 0 && g.k < E.kindsOf(lv) && g.n > 0);
      if (g.t === 'thimble') assert.ok(g.n >= L.th.length && g.n > 0);
      if (g.t === 'score') assert.ok(g.n > 0);
      if (g.t === 'thread') assert.ok(lv.thread && lv.thread.length, lv.n + ': a thread goal has paths');
      if (g.t === 'needle') assert.ok(lv.cushion && lv.rows.join('').includes('n'), lv.n + ': needles and a cushion');
      if (g.t === 'dye') assert.ok(lv.rows.join('').includes('y'), lv.n + ': indigo cloth');
      if (g.t === 'combo') assert.ok(g.n > 0 && (!g.c || ['zip+zip', 'zip+snap', 'snap+snap', 'spool', 'spool+zip', 'spool+snap', 'spool+spool', 'any'].includes(g.c)));
    });
    if (!lv.goals.some((g) => g.t === 'felt')) assert.ok(!L.felt.some(Boolean), lv.n + ': felt only with a felt goal');
    if (!lv.goals.some((g) => g.t === 'mold') && !lv.thread) assert.ok(!L.mold.some(Boolean), lv.n + ': mildew only with a mildew goal (or on a thread path: World 5)');
    if (L.bob.length) assert.ok(lv.goals.some((g) => g.t === 'bobbin'), lv.n + ': bobbins only with a bobbin goal');
    assert.ok(lv.m >= 6 && lv.m <= 60, lv.n + ': moves ' + lv.m);
    assert.ok(lv.s[0] >= 1 && lv.s[1] > lv.s[0] && lv.s[1] <= lv.m, lv.n + ': star marks ' + lv.s + ' are moves left, under ' + lv.m);
    // the world's kinds; World 1 has none of World 2's or later blockers
    if (W0(lv) === 0) assert.ok(!L.lint.some(Boolean) && !L.knot.some(Boolean) && !L.th.length && !L.bob.length && (!L.eyes.length || lv.n === 17), lv.n + ': World 1 is lines, specials and felt (1.17: its right side fills from the left)');
    if (W0(lv) <= 3) assert.ok(!lv.thread && !lv.cushion && !/[ny]/.test(lv.rows.join('')) && !lv.goals.some((g) => g.t === 'combo'), lv.n + ': World 5-7 things wait');
    if (W0(lv) <= 1) assert.ok(!L.mold.some(Boolean) && !L.bob.length && (!L.eyes.length || lv.n === 17) && !lv.goals.some((g) => g.t === 'make') && !L.knot.some((k) => k > 1), lv.n + ': World 3 and 4 things wait');
    (lv.eyes || []).forEach((e) => { assert.ok(L.mask[e[0] * 8 + e[1]] && L.mask[e[2] * 8 + e[3]], lv.n + ': eyes on squares'); });
    L.lint.forEach((x, i) => { if (x) assert.equal(L.felt[i], 0, 'no felt under lint'); });
  });
});

// tools/pipswap-sim.js sets m for the human-like bot at its tier's rate (v1.198.0: easy 88%, medium 70%, hard 55%);
// World 1 is played by the first-time bot (CASUAL). Bosses: logic-pipswap-tiers.test.js.
test('pipswap: the human-like bot wins every level within its moves near its band (60 seeds a level)', () => {
  const rate = (lv) => ({ easy: 0.88, medium: 0.7, hard: 0.55 })[E.tierOf(lv.n)];
  for (const lv of E.LEVELS.filter((l) => !l.boss)) {
    let won = 0;
    for (let s = 1; s <= 60; s++) if (E.botRun(lv, 31337 + s * 131, { human: W0(lv) === 0 ? 'casual' : true }).won) won++;
    const r = won / 60;
    assert.ok(r >= rate(lv) - 0.22 && r <= Math.min(1, rate(lv) + 0.22), `level ${lv.n}: human-like bot won ${won} of 60 (band ${rate(lv)})`);
  }
});

// v1.183.2: level 9 asked 30 green in 13 moves (2.3 a move); only a bot that fired the Spool on green won it.
test('pipswap: every colour a goal needs drops at a fair rate, and no collect goal asks more than 1.5 a move', () => {
  for (const lv of E.LEVELS) {
    const want = lv.goals.filter((g) => g.t === 'collect');
    if (!want.length) continue;
    const K = E.kindsOf(lv);
    for (const g of want) {
      assert.ok(g.k >= 0 && g.k < K, `level ${lv.n}: goal colour ${g.k} is one of its ${K} kinds`);
      assert.ok(g.n / lv.m <= 1.5 * 5 / K + 1e-9, `level ${lv.n}: ${g.n} ${E.KIND_NAMES[g.k]} in ${lv.m} moves`);
    }
    // the start board and the refill (every open square emptied, then fall): each kind near 1 in K. A boss has one
    // fixed drop list (the same every try), so it is not a sample: the cap above still holds.
    if (lv.fixed) continue;
    const seen = new Array(K).fill(0); let all = 0;
    for (let s = 1; s <= 30; s++) {
      const S = E.start(lv, 4242 + s * 977);
      const tally = () => S.p.forEach((v, i) => { const k = E.kind(v); if (S.mask[i] && k >= 0) { seen[k]++; all++; } });
      tally();
      for (let t = 0; t < 4; t++) { S.p = S.p.map((v, i) => (S.mask[i] && E.kind(v) >= 0 ? E.EMPTY : v)); E.fall(S); tally(); }
    }
    for (const g of want) assert.ok(seen[g.k] / all >= 0.8 / K, `level ${lv.n}: ${E.KIND_NAMES[g.k]} is ${(100 * seen[g.k] / all).toFixed(1)}% of drops`);
  }
});

test('pipswap: each world brings its things on one level first (a tip), then mixes them', () => {
  const firstOf = (pred) => E.LEVELS.find(pred);
  const L = (lv) => E.parse(lv);
  const intro = [
    ['Zip', firstOf((lv) => /z|v/.test(lv.rows.join(''))), 1], ['Snap', firstOf((lv) => lv.rows.join('').includes('s')), 1],
    ['Spool', firstOf((lv) => lv.rows.join('').includes('o')), 1], ['combo', E.level(25), 2],
    ['order', firstOf((lv) => lv.goals.some((g) => g.t === 'make')), 3], ['double knot', firstOf((lv) => L(lv).knot.some((k) => k > 1)), 3],
    ['mildew', firstOf((lv) => L(lv).mold.some(Boolean)), 3], ['bobbin', firstOf((lv) => L(lv).bob.length > 0), 4], ['needle eye', firstOf((lv) => lv.n > 20 && (lv.eyes || []).length > 0), 4],
    ['thread', firstOf((lv) => lv.thread), 5], ['needle', firstOf((lv) => lv.cushion), 6], ['indigo', firstOf((lv) => lv.rows.join('').includes('y')), 7], ['combo order', firstOf((lv) => lv.goals.some((g) => g.t === 'combo')), 7]
  ];
  for (const [what, lv, w] of intro) {
    assert.ok(lv && lv.tip, what + ': its first level says what is new');
    assert.equal(E.worldOf(lv.n), w - 1, what + ' comes in World ' + w);
    assert.ok(lv.goals.length <= 2, what + ': an easy first level');
  }
  assert.ok(E.LEVELS.filter((lv) => L(lv).mold.some(Boolean)).length >= 5 && E.LEVELS.filter((lv) => L(lv).bob.length).length >= 5 && E.LEVELS.filter((lv) => (lv.eyes || []).length).length >= 5);
  E.WORLDS.forEach((w) => assert.ok(w.name && w.about && w.teaches.length));
});

test('pipswap: swipe to fire: a Zip or Snap swapped with any button fires there, line or not, for one move', () => {
  // a row Zip at (5,5) swapped right with a plain button: no line, still legal, fires row 5 from (5,6)
  let S = board({ '5,5': '2h' });
  assert.equal(E.canSwap(S, at(5, 5), at(5, 6)), true);
  assert.ok(E.legalMoves(S).some((m) => m[0] === at(5, 5) && m[1] === at(5, 6)), 'in the legal moves (hint, bot, shuffle check)');
  let o = E.move(S, at(5, 5), at(5, 6));
  assert.equal(o.ok, true); assert.equal(S.moves, 19, 'one move');
  let c = clears(o)[0];
  assert.equal(c.swiped, at(5, 6)); assert.deepEqual(c.fired.map((f) => [f.i, f.sp]), [[at(5, 6), E.ZH]]);
  for (let j = 0; j < 8; j++) assert.ok(c.cleared.includes(at(5, j)), 'row 5 cleared');
  // a column Zip swapped down: its column
  S = board({ '2,3': '1v' }); o = E.move(S, at(2, 3), at(3, 3)); c = clears(o)[0];
  for (let j = 0; j < 8; j++) assert.ok(c.cleared.includes(at(j, 3)), 'column 3');
  // a Snap swapped up with a plain button: the 3 x 3 round its new square
  S = board({ '4,4': '0s' }); o = E.move(S, at(4, 4), at(3, 4)); c = clears(o)[0];
  assert.equal(c.fired[0].i, at(3, 4)); for (const [r, cc] of [[2, 3], [2, 5], [4, 3], [4, 5], [3, 4]]) assert.ok(c.cleared.includes(at(r, cc)));
  assert.equal(c.cleared.length, 9);
  // the plain button can be the one swiped: the special still fires where it lands
  S = board({ '4,4': '0s' }); o = E.move(S, at(3, 4), at(4, 4)); assert.equal(clears(o)[0].fired[0].i, at(3, 4));
  // with a thimble too; a knot still cannot move
  S = board({ '4,4': '0h', '4,5': 'T' }); assert.equal(E.canSwap(S, at(4, 4), at(4, 5)), true);
  S = board({ '4,4': '0h', '4,5': '1k' }); assert.equal(E.canSwap(S, at(4, 4), at(4, 5)), false);
  // a plain swap with no line still slides back
  S = board({}); assert.equal(E.move(S, at(5, 5), at(5, 6)).ok, false);
  // the bot and the hint use it: a lone Zip on a board with no line is a move
  S = board({ '0,0': '3h' }); assert.ok(E.hint(S), 'a hint');
});

test('pipswap: the hint shows a combo when one is ready; every combo has its words', () => {
  const S = board({ '6,1': '2h', '6,2': '3s', '0,0': '1', '0,1': '1', '1,2': '1' });
  const h = E.hint(S);
  assert.deepEqual(h, [at(6, 1), at(6, 2)], 'the combo, not the line of 3');
  const html = fs.readFileSync(path.join(__dirname, '../games/pipswap/index.html'), 'utf8');
  for (const c of ['Zip + Zip', 'Zip + Snap', 'Snap + Snap', 'Spool + Zip', 'Spool + Snap', 'Spool + Spool']) assert.ok(html.includes('<th scope="row">' + c + '</th>'), 'How to play: ' + c);
  const UID = path.join(__dirname, '../games/pipswap/ui'), ui = fs.readdirSync(UID).map((f) => fs.readFileSync(path.join(UID, f), 'utf8')).join('\n');
  for (const c of ['spool+spool', 'spool+zip', 'spool+snap', 'zip+zip', 'zip+snap', 'snap+snap']) assert.ok(ui.includes("'" + c + "'"), 'comboWords: ' + c);
});

test('pipswap: orders count the specials made; double knots take 2', () => {
  let S = board({ '3,0': '2', '3,1': '2', '3,3': '2', '2,2': '2' }, null, [{ t: 'make', sp: 'zip', n: 1 }]);
  const made = clears(E.move(S, at(2, 2), at(3, 2)))[0].made;
  assert.equal(made.length, 1); assert.ok(S.goals[0].got >= 1); assert.equal(S.over, 'won');   // (new buttons may make more)
  S = board({ '3,0': '2', '3,1': '2', '3,3': '2', '2,2': '2' }, null, [{ t: 'make', sp: 'snap', n: 1 }]);
  E.move(S, at(2, 2), at(3, 2)); assert.equal(S.goals[0].got, 0, 'a Zip is not a Snap');
  // a double knot: the first match cuts one knot, the second the other; it cannot be swapped till both are gone
  S = board({ '0,0': '1', '0,1': '1', '0,2': '1d', '1,3': '1' }, null, [{ t: 'knot', n: 2 }]);
  S.goals[0].n = 2;
  assert.equal(E.canSwap(S, at(0, 2), at(1, 2)), false);
  // (the first clear; new buttons may chain into it again after)
  const first = clears(E.move(S, at(1, 3), at(0, 3)))[0], k1 = first.board.p[at(0, 2)];
  assert.deepEqual(first.knots, [at(0, 2)]); assert.ok(E.knotted(k1) && !(k1 & E.KNOT2), 'one knot left');
  assert.equal(E.parse(defOf(['d#######', '########', '########', '########', '########', '########', '########', '########'])).knot[0], 2);
});

test('pipswap: mildew: cleared by a match next to it or a blast; grows after a move that takes none', () => {
  const rows = ['########', '########', '########', '########', '########', '########', '########', 'm#######'];
  let S = board({}, rows, [{ t: 'mold' }]);
  assert.equal(S.goals[0].n, 1); assert.equal(S.mold[at(7, 0)], 1); assert.equal(S.lint[at(7, 0)], 1);
  // a match far away: no mildew taken, so it grows onto a button next to it
  S.p[at(0, 0)] = 1; S.p[at(0, 1)] = 1; S.p[at(1, 2)] = 1;
  let o = E.move(S, at(1, 2), at(0, 2));
  const gr = o.steps.filter((x) => x.type === 'grow');
  assert.equal(gr.length, 1, 'it grew'); assert.ok([at(6, 0), at(7, 1)].includes(gr[0].i));
  assert.equal(S.goals[0].n, 2, 'the goal counts the new patch'); assert.equal(E.goalLeft(S, S.goals[0]), 2);
  // a row Zip fired on row 7 clears it (a blast)
  S = board({ '7,3': '0h' }, rows, [{ t: 'mold' }]);
  o = E.move(S, at(7, 3), at(7, 2));
  assert.ok(o.steps.some((x) => x.type === 'clear' && x.mold.includes(at(7, 0))), 'the blast took the mildew'); assert.equal(S.over, 'won');
});

test('pipswap: bobbins count down a move at a time; clear one or lose at 0', () => {
  let S, o;
  // the refill can chain into it: take the first refill seed where the far match leaves the bobbin alone
  for (let rs = 1; rs < 50; rs++) {
    S = board({ '5,5': '2b2' }, null, [{ t: 'bobbin', n: 1 }]); S.rs = rs;
    assert.equal(E.bobN(S.p[at(5, 5)]), 2); assert.equal(E.kind(S.p[at(5, 5)]), 2, 'it is still a button of its kind');
    S.p[at(0, 0)] = 1; S.p[at(0, 1)] = 1; S.p[at(1, 2)] = 1;
    o = E.move(S, at(1, 2), at(0, 2));
    if (E.bobs(S).length && !S.over) break;
  }
  assert.ok(o.steps.some((x) => x.type === 'tick')); assert.equal(E.bobN(S.p[E.bobs(S)[0]]), 1);
  S.p[at(0, 0)] = 4; S.p[at(0, 1)] = 4; S.p[at(1, 2)] = 4; S.p[at(0, 2)] = 3;
  E.move(S, at(1, 2), at(0, 2));
  if (E.bobs(S).length) { assert.equal(S.over, 'lost'); assert.equal(S.why, 'bobbin'); }
  // clear it: a line through it
  S = board({ '5,5': '2b3', '5,3': '2', '5,4': '2', '4,6': '2' }, null, [{ t: 'bobbin', n: 1 }]);
  E.move(S, at(4, 6), at(5, 6));
  assert.equal(S.goals[0].got, 1); assert.equal(S.over, 'won');
});

test('pipswap: needle eyes: buttons fall out of one square and into its twin', () => {
  const rows = ['#####...', '#####...', '#####...', '#####...', '...#####', '...#####', '...#####', '...#####'];
  const S = E.start(defOf(rows, null, { eyes: [[3, 0, 4, 5], [3, 1, 4, 6], [3, 2, 4, 7]] }), 3);
  assert.deepEqual(S.eyes[0], [at(3, 0), at(4, 5)]);
  const top = S.p[at(3, 0)];
  S.p[at(7, 5)] = -1;
  const f = E.fall(S);
  assert.ok(f.moves.some((m) => m[0] === at(3, 0) && m[1] === at(4, 5)), 'through the eye');
  assert.equal(S.p[at(4, 5)], top);
  assert.ok(f.spawns.every((x) => Math.floor(x.path[0] / 8) <= 3 || x.path[0] % 8 <= 4), 'new buttons come in at the top block');
  assert.equal(E.spawners(S).includes(at(4, 5)), false, 'an eye\u2019s way out drops in no new buttons');
  assert.equal(E.exits(S).includes(at(3, 0)), false, 'an eye is not a thimble exit');
});

test('pipswap: worlds open in order; old saves keep every star', () => {
  const sv = E.blankSave();
  assert.equal(E.worldOpen(sv, 0), true); assert.equal(E.worldOpen(sv, 1), false);
  assert.equal(E.levelOpen(sv, 1), true); assert.equal(E.levelOpen(sv, 2), false); assert.equal(E.levelOpen(sv, 21), false);
  for (let n = 1; n <= 20; n++) sv.best[n] = { st: 1, sc: 1 };
  assert.equal(E.worldOpen(sv, 1), true); assert.equal(E.levelOpen(sv, 21), true); assert.equal(E.levelOpen(sv, E.idAt(1, 2)), false);
  // a v1.178 save: 25 levels won with score stars, a game in play with score marks
  const old = { v: 1, best: {}, days: { '2026-12-20': { st: 3, sc: 9000 } }, hint: true, tries: 2 };
  for (let n = 1; n <= 25; n++) old.best[n] = { st: 1 + (n % 3), sc: 5000 + n };
  const g = E.start(E.level(26), 5); g.marks = [9000, 12000]; delete g.ml; delete g.mold; delete g.eyes; delete g.moldCut; delete g.left;
  old.cur = g;
  const back = E.readSave(JSON.stringify(old));
  for (let n = 1; n <= 25; n++) assert.equal(back.best[n].st, old.best[n].st, 'level ' + n + ' keeps its stars');
  assert.equal(E.totalStars(back), E.totalStars(old)); assert.equal(back.days['2026-12-20'].st, 3);
  assert.equal(E.levelOpen(back, 26), true); assert.equal(E.worldOpen(back, 1), true); assert.equal(back.open[26], 1, 'the old next level stays open');
  assert.deepEqual(back.cur.ml, E.level(26).s, 'the game in play gets the level\'s moves-left marks'); assert.equal(back.cur.marks, undefined);
  const m = E.botPick(back.cur); assert.equal(E.move(back.cur, m[0], m[1]).ok, true, 'and plays on');
  // a new win with fewer stars never lowers the best (the UI keeps max)
  assert.equal(Math.max(1, back.best[2].st), back.best[2].st);
});

test('pipswap: the Daily is the same level all day, a new one each day, and winnable', () => {
  const a = E.daily('2026-12-24'), b = E.daily('2026-12-24');
  assert.deepEqual(a, b);
  assert.deepEqual(E.start(a, a.seed).p, E.start(b, b.seed).p, 'same first board');
  const seen = new Set();
  for (let d = 1; d <= 20; d++) {
    const key = '2027-01-' + String(d).padStart(2, '0'), x = E.daily(key);
    seen.add(x.rows.join('') + JSON.stringify(x.goals));
    assert.equal(x.day, key); assert.ok(x.rows.every((r) => E.CH.test(r)));
    assert.ok(x.m >= 12 && x.m <= 40 && x.s[1] > x.s[0] && x.s[0] >= 1 && x.s[1] <= x.m, key + ' moves-left marks ' + x.s);
    let won = 0; for (let s = 1; s <= 6; s++) if (E.botRun(x, s * 7).won) won++;
    assert.ok(won >= 1, key + ' winnable');
  }
  assert.ok(seen.size >= 15, 'days differ');
  assert.equal(E.dayKey(new Date(2026, 0, 5)), '2026-01-05');
});

test('pipswap: the save: versioned, checked, and a game in play comes back', () => {
  const blank = E.readSave(null);
  assert.deepEqual(blank, E.blankSave());
  assert.deepEqual(E.readSave('{bad'), E.blankSave());
  assert.deepEqual(E.readSave(JSON.stringify({ v: 3, best: { 1: { st: 3, sc: 9 } } })), E.blankSave(), 'another version starts fresh');
  const S = E.start(E.level(3), 9); const m = E.botPick(S); E.move(S, m[0], m[1]);
  const raw = JSON.stringify({ v: 1, best: { 1: { st: 3, sc: 9000 }, 2: { st: 9 }, 999: { st: 1 } }, days: { '2026-12-24': { st: 2, sc: 10 }, bad: { st: 1 } }, cur: S, hint: false, tries: 4 });
  const sv = E.readSave(raw);
  assert.deepEqual(Object.keys(sv.best), ['1']); assert.deepEqual(Object.keys(sv.days), ['2026-12-24']);
  assert.equal(sv.hint, false); assert.equal(sv.tries, 4);
  assert.deepEqual(sv.cur.p, S.p); assert.equal(sv.cur.moves, S.moves);
  // the saved game plays on the same as the live one
  const live = JSON.parse(JSON.stringify(S)), m2 = E.botPick(live);
  E.move(live, m2[0], m2[1]); E.move(sv.cur, m2[0], m2[1]);
  assert.deepEqual(sv.cur.p, live.p);
  assert.equal(E.readSave(JSON.stringify({ v: 1, cur: Object.assign({}, S, { id: 777 }) })).cur, null, 'no such level');
  assert.equal(E.nextUp({ best: {}, open: {} }), 1); assert.equal(E.nextUp({ best: { 1: {}, 2: {} }, open: {} }), E.idAt(0, 3));
  assert.equal(E.dailyStreak({ days: { '2026-12-23': {}, '2026-12-24': {}, '2026-12-21': {} } }, '2026-12-24'), 2);
  assert.equal(E.dailyStreak({ days: { '2026-12-23': {} } }, '2026-12-24'), 1, 'yesterday still counts');
});

test('pipswap: wired in: menu (Quick play, daily), stats, precache, light only, size', () => {
  const ROOT = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['index.html', 'pipswap.css', 'ps-art.js', 'levels.js', 'pipswap.js', 'ui/core.js', 'ui/map.js', 'ui/board.js', 'ui/steps.js', 'ui/panels.js', 'items.js', 'items-ui.js', 'items.css', 'ps-fall.js', 'ps-thread.js', 'ps-needle.js', 'ps-indigo.js', 'ps-types-ui.js', 'ps-tiers.js', 'ps-belt.js', 'ps-moth.js', 'ps-lid.js', 'ps-boss-ui.js', 'tiers.css']) assert.ok(sw.includes(`'./games/pipswap/${f}'`), f);
  const html = fs.readFileSync(path.join(ROOT, 'games/pipswap/index.html'), 'utf8');
  assert.ok(html.includes('data-theme-only="light"'));
  assert.ok(html.includes('role="grid"') && html.includes('id="daily"'));
  const menu = fs.readFileSync(path.join(ROOT, 'js/menu/games.js'), 'utf8');
  assert.ok(/id: 'pipswap', name: 'Pip Swap'[^\n]*group: 'quick', daily: true/.test(menu));
  assert.ok(fs.readFileSync(path.join(ROOT, 'js/stats.js'), 'utf8').includes("id: 'pipswap'"));
  const size = ['pipswap.js', 'levels.js', 'ps-art.js', 'ui/core.js', 'ui/map.js', 'ui/board.js', 'ui/steps.js', 'ui/panels.js', 'pipswap.css', 'index.html', 'items.js', 'items-ui.js', 'items.css', 'ps-fall.js', 'ps-thread.js', 'ps-needle.js', 'ps-indigo.js', 'ps-types-ui.js', 'ps-tiers.js', 'ps-belt.js', 'ps-moth.js', 'ps-lid.js', 'ps-boss-ui.js', 'tiers.css'].reduce((n, f) => n + fs.statSync(path.join(ROOT, 'games/pipswap', f)).size, 0);
  assert.ok(size < 300000, 'small: ' + size);
});
