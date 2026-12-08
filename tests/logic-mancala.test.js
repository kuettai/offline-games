// Mancala rules and computer. Run: node --test tests/logic-mancala.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../games/mancala/mancala.js');

const total = (st) => st.b.reduce((a, n) => a + n, 0);
// A position: P1 pits 0-5, P1 store, P2 pits 7-12, P2 store.
const at = (b, turn) => ({ seeds: 4, b: b.slice(), turn: turn || 1, moves: [], result: null });
// A seeded random, so the computer tests repeat.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('mancala: start, 48 seeds, six legal pits each', () => {
  const st = S.create();
  assert.deepEqual(st.b, [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  assert.equal(st.turn, 1);
  assert.deepEqual(S.legal(st), [0, 1, 2, 3, 4, 5]);
  assert.equal(S.across(0), 12);
  assert.equal(S.across(5), 7);
  assert.equal(S.owner(6), 0);
  assert.equal(S.move(st, 7), null, 'not your pit');
  assert.equal(S.move(st, 6), null, 'a store is not a pit');
});

test('mancala: sowing goes one seed a slot, anticlockwise, into your store', () => {
  const st = S.create();
  const m = S.move(st, 3);
  assert.deepEqual(m.path, [4, 5, 6, 7]);
  assert.deepEqual(st.b, [4, 4, 4, 0, 5, 5, 1, 5, 4, 4, 4, 4, 4, 0]);
  assert.equal(st.turn, 2, 'last seed in a P2 pit: turn passes');
  const m2 = S.move(st, 11);              // P2: 12, 13 (own store), 0, 1
  assert.deepEqual(m2.path, [12, 13, 0, 1]);
  assert.equal(total(st), 48);
});

test('mancala: the other player\'s store is skipped, and 13 seeds come back round', () => {
  const b = [0, 0, 0, 0, 0, 13, 0, 1, 1, 1, 1, 1, 1, 0];
  const st = at(b);
  const m = S.move(st, 5);
  assert.ok(!m.path.includes(13), 'P1 never sows into P2\'s store');
  assert.deepEqual(m.path, [6, 7, 8, 9, 10, 11, 12, 0, 1, 2, 3, 4, 5]);
  assert.equal(m.last, 5, 'the 13th seed lands back in the emptied pit');
  // It was empty, the pit across (7) has 2 seeds now: a capture of 3.
  assert.deepEqual(m.cap, { at: 5, from: 7, n: 3 });
  assert.equal(st.b[6], 1 + 3);
  assert.equal(total(st), 19);
  // P2 skips P1's store the same way.
  const st2 = at([1, 1, 1, 1, 1, 1, 0, 8, 0, 0, 0, 0, 0, 0], 2);
  const m2 = S.move(st2, 7);
  assert.deepEqual(m2.path, [8, 9, 10, 11, 12, 13, 0, 1]);
});

test('mancala: last seed in your own store gives another turn', () => {
  const st = S.create();
  const m = S.move(st, 2);               // 4 seeds from pit 2: 3, 4, 5, store
  assert.equal(m.extra, true);
  assert.equal(st.turn, 1, 'Player 1 goes again');
  assert.equal(st.b[6], 1);
  const m2 = S.move(st, 5);              // 5 seeds from pit 5: store, 7, 8, 9, 10
  assert.equal(m2.extra, false);
  assert.equal(st.turn, 2);
});

test('mancala: capture into an empty pit on your side takes the pit across', () => {
  // P1 sows pit 0 (2 seeds): 1, 2. Pit 2 was empty, across is 10 with 5.
  const st = at([2, 0, 0, 1, 1, 1, 0, 1, 1, 1, 5, 1, 1, 0]);
  const m = S.move(st, 0);
  assert.deepEqual(m.cap, { at: 2, from: 10, n: 6 });
  assert.equal(st.b[2], 0);
  assert.equal(st.b[10], 0);
  assert.equal(st.b[6], 6);
  assert.equal(st.turn, 2, 'a capture is not an extra turn');
  // Across empty: nothing is taken, the seed stays.
  const st2 = at([2, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0]);
  const m2 = S.move(st2, 0);
  assert.equal(m2.cap, null);
  assert.equal(st2.b[2], 1);
  // An empty pit on the OTHER side takes nothing.
  const st3 = at([1, 0, 0, 0, 0, 3, 0, 0, 1, 1, 1, 1, 1, 0]);
  const m3 = S.move(st3, 5);              // store, 7 (empty, P2's), 8
  assert.equal(m3.cap, null);
  assert.equal(st3.b[7], 1);
  // P2 captures too: pit 9 (1 seed) to 10, empty, across 2 has 4.
  const st4 = at([1, 1, 4, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0], 2);
  const m4 = S.move(st4, 9);
  assert.deepEqual(m4.cap, { at: 10, from: 2, n: 5 });
  assert.equal(st4.b[13], 5);
});

test('mancala: an empty row ends the game; each side keeps its own row; most seeds wins', () => {
  // P1's last seeds go into the store: P1's row empties, P2's 6 seeds go to P2's store.
  const st = at([0, 0, 0, 0, 0, 1, 20, 1, 1, 1, 1, 1, 1, 15]);
  const m = S.move(st, 5);
  assert.deepEqual(m.sweep, { 1: 0, 2: 6 });
  assert.equal(m.extra, false, 'no extra turn after the end');
  assert.deepEqual(st.result, { winner: 0, score: { 1: 21, 2: 21 }, reason: 'empty' });
  assert.equal(st.b[6], 21);
  assert.equal(st.b[13], 21);
  assert.equal(st.result.winner, 0, '21 - 21 is a draw');
  assert.deepEqual(S.legal(st), []);
  assert.equal(S.move(st, 0), null, 'no moves after the end');
  // Emptying the OTHER row ends it too: P1 captures P2's last seeds.
  const st2 = at([1, 0, 0, 0, 0, 3, 10, 0, 0, 0, 0, 2, 0, 20]);
  const m2 = S.move(st2, 0);              // to pit 1 (empty), across 11 has 2: capture
  assert.ok(m2.cap && m2.sweep);
  assert.deepEqual(st2.result.score, { 1: 16, 2: 20 });
  assert.equal(st2.result.winner, 2);
  assert.equal(total(st2), 36);
});

test('mancala: replay, undo and resign; the saved move list rebuilds the game', () => {
  const st = S.create(), r = rng(7);
  for (let k = 0; k < 15 && !st.result; k++) S.move(st, S.ai(st, 'easy', r));
  const saved = JSON.parse(JSON.stringify({ mode: 'easy', moves: st.moves }));
  const back = S.replay(saved.moves);
  assert.deepEqual(back.b, st.b);
  assert.equal(back.turn, st.turn);
  assert.equal(back.moves.length, st.moves.length);
  const one = S.replay(st.moves.slice(0, -1));
  assert.ok(S.undo(st));
  assert.deepEqual(st.b, one.b);
  assert.ok(S.undo(st, 3));
  assert.equal(st.moves.length, saved.moves.length - 4);
  // A bad move list stops at the first illegal move.
  assert.equal(S.replay([0, 0]).moves.length, 1);
  const g = S.create();
  S.move(g, 0);
  S.resign(g, 2);
  assert.equal(g.result.winner, 1);
  assert.equal(g.result.reason, 'resign');
});

test('mancala: the computer only plays legal pits, on both levels, to the end', () => {
  for (const level of ['easy', 'hard']) {
    for (let g = 0; g < 20; g++) {
      const st = S.create(), r = rng(100 + g);
      let n = 0;
      while (!st.result) {
        const i = S.ai(st, st.turn === 2 ? level : 'easy', r);
        assert.ok(S.legal(st).includes(i), level + ' plays a legal pit');
        assert.ok(S.move(st, i));
        assert.equal(total(st), 48);
        assert.ok(++n < 400);
      }
      assert.equal(st.result.score[1] + st.result.score[2], 48);
    }
  }
  assert.equal(S.ai(S.replay([]), 'hard', rng(1)) >= 0, true);
});

test('mancala: Hard takes a free turn and a big capture, and beats Easy', () => {
  // Pit 3 (3 seeds) ends in the store: Hard takes the free turn first, then the capture from pit 0.
  const st = at([2, 0, 0, 3, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0]);
  assert.equal(S.ai(st, 'hard'), 3);
  // A capture that wins: pit 0 to pit 1 (empty), across 11 has P2's last 5 seeds, so the game ends 27 - 21.
  const cap = at([1, 0, 0, 0, 1, 0, 20, 0, 0, 0, 0, 5, 0, 21]);
  assert.equal(S.ai(cap, 'hard'), 0);
  S.move(cap, 0);
  assert.equal(cap.result.winner, 1);
  let won = 0;
  for (let g = 0; g < 20; g++) {
    const s = S.create(), r = rng(500 + g), hard = g % 2 ? 1 : 2;
    while (!s.result) S.move(s, S.ai(s, s.turn === hard ? 'hard' : 'easy', r));
    if (s.result.winner === hard) won++;
  }
  assert.ok(won >= 18, 'Hard beats Easy at least 18 of 20: ' + won);
  // Hard is quick: a whole game of Hard vs Hard in well under a second a move.
  const s = S.create(), t = Date.now();
  let moves = 0;
  while (!s.result) { S.move(s, S.ai(s, 'hard')); moves++; }
  assert.ok((Date.now() - t) / moves < 200, 'Hard thinks fast: ' + (Date.now() - t) + ' ms for ' + moves + ' moves');
});
