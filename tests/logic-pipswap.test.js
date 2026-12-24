// Pip Swap logic: start boards, legal swaps, lines (3, 4, L/T, 5), specials and combos, chains, gravity past holes and
// under lint, every goal and blocker, stars and leftover moves, shuffle when stuck, the 40 levels (valid, and the bot
// wins each one often enough within its moves), the Daily (stable from the date), the save, and the wiring.
// Run: node --test tests/logic-pipswap.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');

const N = 8, at = (r, c) => r * N + c;
const FULL = ['########', '########', '########', '########', '########', '########', '########', '########'];
const defOf = (rows, goals, extra) => Object.assign({ n: 1, name: 't', rows: rows || FULL, goals: goals || [{ t: 'score', n: 999999 }], m: 20, s: [1000, 2000], kinds: 5 }, extra || {});
// A board with no line anywhere: kind (2r + c) % 5 (rows and columns never repeat 3 in a row).
const fill = (r, c) => (2 * r + c) % 5;
function board(cells, rows, goals, extra) {
  const S = E.start(defOf(rows, goals, extra), 1);
  for (let i = 0; i < 64; i++) S.p[i] = S.mask[i] && !S.lint[i] ? fill(Math.floor(i / N), i % N) : -1;
  // cells: { 'r,c': token } with token '3' plain, '3h' row Zip, '3v' column Zip, '3s' Snap, 'P' Spool, 'T' thimble, '3k' knot
  for (const k in cells) {
    const [r, c] = k.split(',').map(Number), t = cells[k];
    S.p[at(r, c)] = t === 'P' ? E.SPOOL : t === 'T' ? E.THIMBLE : +t[0] + ({ h: 8, v: 16, s: 24, k: 64 }[t[1]] || 0);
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
    assert.equal(S.K, lv.n > 20 ? 6 : 5);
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

test('pipswap: gravity falls past holes; lint stops it and new buttons appear under it', () => {
  const rows = ['########', '########', '.#######', '########', '########', 'l#######', '########', '########'];
  const S = board({}, rows, [{ t: 'score', n: 1e6 }]);
  const top = S.p[at(1, 0)];
  S.p[at(4, 0)] = -1; S.p[at(3, 0)] = -1;
  const f = E.fall(S);
  assert.equal(S.p[at(4, 0)], top, 'row 1 fell past the hole at row 2 into row 4 (two gaps)');
  assert.equal(S.p[at(2, 0)], -1, 'the hole stays empty');
  assert.equal(S.p[at(5, 0)], -1, 'the lint square holds no piece');
  assert.ok(f.spawns.every((s) => s.top), 'new buttons from the top');
  S.p[at(7, 0)] = -1;
  const f2 = E.fall(S);
  assert.ok(S.p[at(7, 0)] >= 0 || S.p[at(6, 0)] >= 0);
  assert.ok(f2.spawns.some((s) => !s.top && s.i === at(6, 0)), 'the run under the lint fills from just under it');
  assert.equal(S.p.filter((v, i) => S.mask[i] && !S.lint[i] && v < 0).length, 0, 'no gap left');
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

test('pipswap: stars from score marks; leftover moves become Zips; a loss when moves run out', () => {
  assert.equal(E.starsFor(100, [1000, 2000]), 1); assert.equal(E.starsFor(1000, [1000, 2000]), 2); assert.equal(E.starsFor(2500, [1000, 2000]), 3);
  const S = board({ '0,0': '1', '0,1': '1', '1,2': '1' }, null, [{ t: 'score', n: 60 }], { m: 6, s: [1e6, 2e6] });
  const o = E.move(S, at(1, 2), at(0, 2));
  assert.equal(S.over, 'won'); assert.equal(S.finish, 5, '5 moves left became 5 Zips'); assert.equal(S.moves, 0);
  assert.equal(o.steps.filter((s) => s.type === 'finish').length, 5);
  assert.ok(S.score > 60 + 5 * 100, 'the Zips scored');
  assert.equal(S.stars, 1);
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

test('pipswap: the 40 levels are valid: 8 x 8 text, goals that exist on the board, moves and marks', () => {
  assert.equal(E.LEVELS.length, 40);
  E.LEVELS.forEach((lv, j) => {
    assert.equal(lv.n, j + 1); assert.ok(lv.name);
    assert.equal(lv.rows.length, 8); lv.rows.forEach((r) => assert.ok(E.CH.test(r), lv.n + ': ' + r));
    const L = E.parse(lv), open = L.mask.filter(Boolean).length;
    assert.ok(open >= 30, lv.n + ': enough squares');
    assert.ok(lv.goals.length >= 1 && lv.goals.length <= 3);
    lv.goals.forEach((g) => {
      assert.ok(['score', 'collect', 'felt', 'lint', 'knot', 'thimble'].includes(g.t));
      if (g.t === 'felt') assert.ok(L.felt.some(Boolean)); if (g.t === 'lint') assert.ok(L.lint.some(Boolean)); if (g.t === 'knot') assert.ok(L.knot.some(Boolean));
      if (g.t === 'collect') assert.ok(g.k >= 0 && g.k < E.kindsOf(lv) && g.n > 0);
      if (g.t === 'thimble') assert.ok(g.n >= L.th.length && g.n > 0);
      if (g.t === 'score') assert.ok(g.n > 0);
    });
    if (!lv.goals.some((g) => g.t === 'felt')) assert.ok(!L.felt.some(Boolean), lv.n + ': felt only with a felt goal');
    assert.ok(lv.m >= 8 && lv.m <= 60); assert.ok(lv.s[0] > 0 && lv.s[1] > lv.s[0]);
    L.lint.forEach((x, i) => { if (x) assert.equal(L.felt[i], 0, 'no felt under lint'); });
  });
});

test('pipswap: the bot wins every level within its moves often enough (40 seeds a level, 30% at least)', () => {
  for (const lv of E.LEVELS) {
    let won = 0;
    for (let s = 1; s <= 40; s++) if (E.botRun(lv, 31337 + s * 131).won) won++;
    assert.ok(won >= 12, `level ${lv.n}: bot won ${won} of 40`);
  }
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
    assert.ok(x.m >= 12 && x.m <= 40 && x.s[1] > x.s[0]);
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
  assert.deepEqual(E.readSave(JSON.stringify({ v: 2, best: { 1: { st: 3, sc: 9 } } })), E.blankSave(), 'another version starts fresh');
  const S = E.start(E.level(3), 9); const m = E.botPick(S); E.move(S, m[0], m[1]);
  const raw = JSON.stringify({ v: 1, best: { 1: { st: 3, sc: 9000 }, 2: { st: 9 }, 99: { st: 1 } }, days: { '2026-12-24': { st: 2, sc: 10 }, bad: { st: 1 } }, cur: S, hint: false, tries: 4 });
  const sv = E.readSave(raw);
  assert.deepEqual(Object.keys(sv.best), ['1']); assert.deepEqual(Object.keys(sv.days), ['2026-12-24']);
  assert.equal(sv.hint, false); assert.equal(sv.tries, 4);
  assert.deepEqual(sv.cur.p, S.p); assert.equal(sv.cur.moves, S.moves);
  // the saved game plays on the same as the live one
  const live = JSON.parse(JSON.stringify(S)), m2 = E.botPick(live);
  E.move(live, m2[0], m2[1]); E.move(sv.cur, m2[0], m2[1]);
  assert.deepEqual(sv.cur.p, live.p);
  assert.equal(E.readSave(JSON.stringify({ v: 1, cur: Object.assign({}, S, { id: 77 }) })).cur, null, 'no such level');
  assert.equal(E.unlocked({ best: {} }), 1); assert.equal(E.unlocked({ best: { 1: {}, 2: {} } }), 3);
  assert.equal(E.dailyStreak({ days: { '2026-12-23': {}, '2026-12-24': {}, '2026-12-21': {} } }, '2026-12-24'), 2);
  assert.equal(E.dailyStreak({ days: { '2026-12-23': {} } }, '2026-12-24'), 1, 'yesterday still counts');
});

test('pipswap: wired in: menu (Quick play, daily), stats, precache, light only, size', () => {
  const ROOT = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['index.html', 'pipswap.css', 'ps-art.js', 'levels.js', 'pipswap.js', 'pipswap-ui.js']) assert.ok(sw.includes(`'./games/pipswap/${f}'`), f);
  const html = fs.readFileSync(path.join(ROOT, 'games/pipswap/index.html'), 'utf8');
  assert.ok(html.includes('data-theme-only="light"'));
  assert.ok(html.includes('role="grid"') && html.includes('id="daily"'));
  const menu = fs.readFileSync(path.join(ROOT, 'js/menu.js'), 'utf8');
  assert.ok(/id: 'pipswap', name: 'Pip Swap'[^\n]*group: 'quick', daily: true/.test(menu));
  assert.ok(fs.readFileSync(path.join(ROOT, 'js/stats.js'), 'utf8').includes("id: 'pipswap'"));
  const size = ['pipswap.js', 'levels.js', 'ps-art.js', 'pipswap-ui.js', 'pipswap.css', 'index.html'].reduce((n, f) => n + fs.statSync(path.join(ROOT, 'games/pipswap', f)).size, 0);
  assert.ok(size < 140000, 'small: ' + size);
});
