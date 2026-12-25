// Pip Swap v1.193.0 level types (Worlds 5-7): thread paths (ps-thread.js), the needle walk (ps-needle.js), indigo cloth
// and combo orders (ps-indigo.js). Each rule on a small set board, the levels' own data (paths edge to edge, needles
// and a cushion), every square filling on all 140 levels with needles staying put, and the old levels unchanged by
// the hooks (no new piece, no new step).
// Run: node --test tests/logic-pipswap-types.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipswap/pipswap.js');

const N = 8, at = (r, c) => r * N + c, F = '########';
const rowsOf = (o) => { const r = [F, F, F, F, F, F, F, F]; for (const k in o) r[k] = o[k]; return r; };
// A board with no line anywhere: kind (2r + c) % 5; needles kept.
function board(def) {
  const S = E.start(Object.assign({ n: 1, name: 't', m: 20, s: [3, 6], kinds: 5 }, def), 1);
  for (let i = 0; i < 64; i++) if (!E.isNeedle(S.p[i])) S.p[i] = S.mask[i] && !S.lint[i] ? (2 * Math.floor(i / N) + i % N) % 5 : -1;
  if (S.dye) S.dye = S.dye.map((x) => (x ? 1 : 0));
  S.goals.forEach((g) => { if (g.t !== 'dye' || !S.dye) return; g.got = 0; });
  if (S.thr) { S.thr.forEach((P) => { P.front = -1; P.done = 0; }); S.goals.forEach((g) => { if (g.t === 'thread') g.got = 0; }); E.threadRun(S); }
  return S;
}
const stepsOf = (o, t) => o.steps.filter((s) => s.type === t);

test('thread: runs at the start up to the first lint; a match that takes the lint lets it reach the form', () => {
  const S = board({ rows: rowsOf({ 3: '##l#####' }), thread: [[[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]]], goals: [{ t: 'thread' }] });
  assert.equal(S.thr[0].front, 1, 'it stops before the lint');
  assert.equal(S.goals[0].n, 1);
  // a line of 1s in row 2 over the lint (swap (1,2) down): the match next to it takes the lint
  S.p[at(2, 1)] = 1; S.p[at(2, 3)] = 1; S.p[at(2, 2)] = 3; S.p[at(1, 2)] = 1;
  assert.ok(E.canSwap(S, at(1, 2), at(2, 2)));
  const o = E.move(S, at(1, 2), at(2, 2));
  assert.ok(o.ok);
  assert.equal(S.lint[at(3, 2)], 0, 'the lint is gone');
  const th = stepsOf(o, 'thread');
  assert.equal(th.length, 1, 'one thread step');
  assert.deepEqual(th[0].done, [0]);
  assert.equal(S.goals[0].got, 1);
  assert.equal(S.over, 'won');
});

test('thread: mildew or a knot that lands on a square it ran pushes it back to the square before', () => {
  const S = board({ rows: rowsOf({ 3: '######l#' }), thread: [[[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]]], goals: [{ t: 'thread' }] });
  assert.equal(S.thr[0].front, 5);
  S.lint[at(3, 2)] = 1; S.mold[at(3, 2)] = 1; S.p[at(3, 2)] = -1;
  let o = E.threadRun(S);
  assert.deepEqual(o.back, [at(3, 2)]); assert.equal(S.thr[0].front, 1);
  S.lint[at(3, 2)] = 0; S.mold[at(3, 2)] = 0; S.p[at(3, 2)] = 2;
  E.threadRun(S); assert.equal(S.thr[0].front, 5, 'cleared: it runs on again');
  S.p[at(3, 4)] |= E.KNOT;
  o = E.threadRun(S); assert.equal(S.thr[0].front, 3, 'a knot stops it too');
  assert.equal(S.back, 2);
});

test('thread: mildew that grows onto the path after a quiet move makes a push-back step', () => {
  // mildew at (2,2) over a path square; the only plain button next to it is on the path
  const S = board({ rows: rowsOf({ 1: '#llll###', 2: '#lmll###' }), thread: [[[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]]], goals: [{ t: 'thread' }, { t: 'mold' }] });
  S.thr[0].front = 4; S.thr[0].done = 0;   // as if still running
  const steps = [];
  const gr = E.grow(S); assert.ok(gr && gr.i === at(3, 2), 'it grew onto the path');
  E.HK.afterGrow.forEach((f) => f(S, steps));
  assert.equal(steps.length, 1); assert.equal(steps[0].type, 'thread'); assert.deepEqual(steps[0].back, [at(3, 2)]);
  assert.equal(S.thr[0].front, 1);
});

test('needle: swaps onto a plain button for a move, no line needed; never onto a special, knot or another needle', () => {
  const S = board({ rows: rowsOf({ 2: '##n#####' }), cushion: [6, 2], goals: [{ t: 'needle' }] });
  assert.equal(S.p[at(2, 2)], E.NEEDLE);
  assert.equal(E.pieceName(E.NEEDLE), 'needle');
  assert.ok(E.canSwap(S, at(2, 2), at(2, 3)));
  S.p[at(1, 2)] = 2 + 8; assert.ok(!E.canSwap(S, at(2, 2), at(1, 2)), 'not onto a Zip');
  S.p[at(2, 1)] = 1 + E.KNOT; assert.ok(!E.canSwap(S, at(2, 2), at(2, 1)), 'not onto a knot');
  const m0 = S.moves, o = E.move(S, at(2, 2), at(3, 2));
  assert.ok(o.ok); assert.equal(S.moves, m0 - 1);
  assert.equal(S.p[at(3, 2)], E.NEEDLE, 'the needle stepped down');
  assert.ok(E.legalMoves(S).some((m) => m.includes(at(3, 2))), 'the hint and the bot see needle steps');
});

test('needle: never falls; buttons stop on it; the square under it fills by a slide; blasts pass over it', () => {
  const S = board({ rows: rowsOf({ 2: '##n#####' }), cushion: [6, 6], goals: [{ t: 'needle' }] });
  S.p[at(3, 2)] = -1; S.p[at(1, 2)] = -1;
  const ev = E.fall(S);
  assert.equal(S.p[at(2, 2)], E.NEEDLE, 'it stays');
  assert.ok(S.p[at(3, 2)] >= 0 && S.p[at(1, 2)] >= 0, 'both squares filled');
  const into = ev.moves.find((m) => m[1] === at(3, 2));
  assert.ok(into && into[0] % N !== 2, 'the square under it took a button from the side');
  assert.ok(!ev.moves.some((m) => m[0] === at(2, 2)));
  // a row Zip swiped in row 2: the needle is passed over
  const T = board({ rows: rowsOf({ 2: '##n#####' }), cushion: [6, 6], goals: [{ t: 'needle' }] });
  T.p[at(1, 5)] = 1 + 8;
  E.move(T, at(1, 5), at(2, 5));
  assert.equal(T.p[at(2, 2)], E.NEEDLE, 'the blast left it');
  // and a shuffle never moves it
  E.shuffle(T); assert.equal(T.p[at(2, 2)], E.NEEDLE);
});

test('needle: a needle that steps onto the cushion is put away; its square fills and the goal counts', () => {
  const S = board({ rows: rowsOf({ 4: '##n#####' }), cushion: [5, 2], goals: [{ t: 'needle' }] });
  const o = E.move(S, at(4, 2), at(5, 2));
  assert.ok(o.ok);
  assert.equal(stepsOf(o, 'needle').length, 1);
  assert.notEqual(S.p[at(5, 2)], E.NEEDLE); assert.ok(S.p[at(5, 2)] >= 0, 'filled');
  assert.ok(!S.p.some((v) => E.isNeedle(v)));
  assert.equal(S.goals[0].got, 1); assert.equal(S.over, 'won');
  assert.ok(E.needleDist(board({ rows: rowsOf({ 4: '##n#####' }), cushion: [5, 2], goals: [{ t: 'needle' }] }))[at(4, 2)] === 1);
});

test('indigo: a blue line dyes the cloth under it; other lines do not; any blast does; dye never fades', () => {
  const S = board({ rows: rowsOf({ 4: 'yyyyyyyy' }), goals: [{ t: 'dye' }] });
  assert.equal(S.goals[0].n, 8);
  // blue (3) line in row 4 at c0-2: (4,0) is 3; set (4,1) 3; swap the 3 at (3,2) down
  S.p[at(4, 1)] = 3;
  assert.equal(S.p[at(3, 2)], 3);
  E.move(S, at(3, 2), at(4, 2));
  [0, 1, 2].forEach((c) => assert.equal(S.dye[at(4, c)], 2, 'dyed at ' + c));
  const got = S.goals[0].got;
  assert.equal(got, S.dye.filter((x) => x === 2).length);
  // a red (0) line on cloth: no dye
  const R = board({ rows: rowsOf({ 4: 'yyyyyyyy' }), goals: [{ t: 'dye' }] });
  R.p[at(4, 3)] = 0;
  assert.equal(R.p[at(4, 2)], 0); assert.equal(R.p[at(3, 4)], 0);
  const o = E.move(R, at(3, 4), at(4, 4));
  const first = o.steps.find((s) => s.type === 'clear');
  assert.ok([at(4, 2), at(4, 3), at(4, 4)].every((i) => first.cleared.includes(i)));
  assert.ok(!(first.dye || []).length, 'a red line dyes nothing');
  // a row Zip swiped into row 4 fires there: every square dyed
  const Z = board({ rows: rowsOf({ 4: 'yyyyyyyy' }), goals: [{ t: 'dye' }] });
  Z.p[at(3, 5)] = 1 + 8;
  E.move(Z, at(3, 5), at(4, 5));
  assert.ok(Z.dye.every((x, i) => Math.floor(i / N) !== 4 || x === 2), 'the blast dyed the row');
  assert.equal(Z.over, 'won');
});

test('combo orders: a special + special swap counts (any, or one kind); a lone special does not', () => {
  const S = board({ rows: rowsOf({ 3: '##zs####' }), goals: [{ t: 'combo', n: 1 }] });
  assert.equal(S.goals[0].c, 'any');
  assert.equal(E.start(E.level(126), 5).p.filter((v) => E.special(v)).length, 2, '126 starts with its pair');
  S.p[at(3, 2)] = 0 + 8; S.p[at(3, 3)] = 1 + 24;
  E.move(S, at(3, 2), at(3, 3));
  assert.equal(S.goals[0].got, 1); assert.equal(S.over, 'won');
  const Z = board({ rows: rowsOf({}), goals: [{ t: 'combo', c: 'zip+zip', n: 1 }] });
  Z.p[at(3, 2)] = 0 + 8; Z.p[at(3, 3)] = 1 + 24;
  E.move(Z, at(3, 2), at(3, 3));
  assert.equal(Z.goals[0].got, 0, 'a Zip + Snap is not a Zip + Zip');
  const L = board({ rows: rowsOf({}), goals: [{ t: 'combo', n: 1 }] });
  L.p[at(3, 2)] = 0 + 8;
  E.move(L, at(3, 2), at(3, 3));
  assert.equal(L.goals[0].got, 0, 'a Zip fired alone');
});

test('levels 81-140: paths run edge to edge over open squares; needles have a cushion; teach levels first', () => {
  const edge = (q) => q[0] === 0 || q[0] === 7 || q[1] === 0 || q[1] === 7;
  for (const lv of E.LEVELS.filter((l) => l.n > 80)) {
    const L = E.parse(lv);
    (lv.thread || []).forEach((P) => {
      assert.ok(edge(P[0]) && edge(P[P.length - 1]), lv.n + ': a path starts and ends at the edge');
      P.forEach((q, j) => {
        assert.ok(L.mask[at(q[0], q[1])], lv.n + ': on a square');
        if (j) assert.equal(Math.abs(q[0] - P[j - 1][0]) + Math.abs(q[1] - P[j - 1][1]), 1, lv.n + ': one step at a time');
      });
    });
    if (lv.rows.join('').includes('n')) assert.ok(lv.cushion && L.mask[at(lv.cushion[0], lv.cushion[1])] && !L.lint[at(lv.cushion[0], lv.cushion[1])], lv.n + ': a cushion on a square');
    const S = E.start(lv, 3);
    S.goals.forEach((g) => assert.ok(g.n > 0, lv.n + ': ' + g.t + ' has a count'));
    assert.ok(E.legalMoves(S).length > 0, lv.n + ': a swap at the start');
    if (lv.hs) assert.ok(lv.s[0] >= 2 && lv.s[1] > lv.s[0], lv.n + ': hand stars');
  }
  [81, 101, 121, 126].forEach((n) => assert.ok(E.level(n).tip, n + ' teaches with a tip'));
  assert.ok(E.LEVELS.filter((l) => l.n > 100 && l.n <= 120).every((l) => l.cushion), 'World 6: every level walks a needle');
});

test('every square fills on all 154 levels (200 refills), and needles and moths stay put (the bot band on every level: logic-pipswap.test.js)', () => {
  for (const lv of E.LEVELS) {
    const S = E.start(lv, 700 + lv.n);
    const ndl = S.p.map((v, i) => (E.fixed(v) ? i : -1)).filter((i) => i >= 0);
    const open = []; for (let i = 0; i < 64; i++) if (S.mask[i] && !S.lint[i] && !E.fixed(S.p[i])) open.push(i);
    for (let t = 0; t < 200; t++) {
      const k = 3 + (t % 9);
      for (let j = 0; j < k; j++) { const i = open[(t * 7 + j * 13 + lv.n) % open.length]; if (!E.isThimble(S.p[i])) S.p[i] = E.EMPTY; }
      E.fall(S);
      open.forEach((i) => assert.ok(S.p[i] >= 0, `level ${lv.n}: refill ${t}: square ${i} is empty`));
      ndl.forEach((i) => assert.ok(E.fixed(S.p[i]), `level ${lv.n}: the needle or moth at ${i} stayed`));
    }
  }
});

test('old levels: no new piece or step (the hooks change nothing there)', () => {
  for (const lv of E.LEVELS.filter((l) => l.n <= 80)) {   // ids 1-80: Worlds 1-4 (their bosses have their own tricks)
    const S = E.start(lv, 11);
    assert.ok(!S.thr && !S.dye && !(S.cushion >= 0) && !S.p.some((v) => E.isNeedle(v)), lv.n);
    const m = E.hint(S); if (!m) continue;
    const o = E.move(S, m[0], m[1]);
    assert.ok(!o.steps.some((s) => s.type === 'thread' || s.type === 'needle'), lv.n);
  }
});
