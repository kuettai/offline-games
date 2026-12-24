// Pip Flip rules and bots. Run: node --test tests/logic-pipflip.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipflip/pipflip.js');

const people = (n) => Array.from({ length: n }, () => ({ bot: '' }));
function take1(arr, c) { const i = arr.lastIndexOf(c); assert.ok(i >= 0, 'card ' + c + ' left'); arr.splice(i, 1); }
// A game with no opening deal yet: player 0 to go. hands: [{nums, mods, spare}], next: the cards drawn next, in order.
function made(n, hands, next, opts) {
  const st = E.create(people(n), opts || {}, 11);
  st.deal = [];
  (hands || []).forEach((h, p) => {
    Object.assign(st.hands[p], { nums: (h.nums || []).slice(), mods: (h.mods || []).slice(), spare: !!h.spare });
    (h.nums || []).concat(h.mods || []).forEach((c) => take1(st.deck, c));
    if (h.spare) take1(st.deck, 'spare');
  });
  (next || []).forEach((c) => take1(st.deck, c));
  for (let i = (next || []).length - 1; i >= 0; i--) st.deck.push(next[i]);
  E.settle(st);
  assert.equal(E.count(st), 62);
  return st;
}
function mul(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Bots play a whole game; checks every move is legal and the 62 cards stay whole.
function botGame(levels, seed, to) {
  const st = E.create(levels.map((l) => ({ bot: l })), { to: to || 150 }, seed), r = mul(seed * 7 + 1);
  for (let k = 0; k < 40000 && st.phase !== 'game'; k++) {
    assert.equal(E.count(st), 62);
    if (st.phase === 'auto') assert.equal(E.step(st), '');
    else if (st.phase === 'round') assert.equal(E.nextRound(st), '');
    else assert.equal(E.doMove(st, E.botMove(st, r)), '', 'bot move legal in ' + st.phase);
  }
  assert.equal(st.phase, 'game');
  return st;
}

test('pipflip deck: 62 cards, our counts', () => {
  const d = E.fullDeck();
  assert.equal(d.length, 62);
  const want = [2, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  for (let n = 0; n <= 12; n++) assert.equal(d.filter((c) => c === n).length, want[n], 'copies of ' + n);
  assert.equal(d.filter(E.isNum).length, 44);
  for (const a of ['spare', 'gust', 'nap', 'peek']) assert.equal(d.filter((c) => c === a).length, 3, a);
  for (const m of ['+2', '+3', '+4', '+5', '+6', 'x2']) assert.equal(d.filter((c) => c === m).length, 1, m);
  assert.equal(E.GUST_N, 3);
});

test('pipflip opening deal: one card each in turn order, then the start player goes', () => {
  const st = E.create(people(3), {}, 5);
  st.deck.push(4, 9, 2);   // drawn 2, 9, 4
  assert.equal(st.phase, 'auto');
  while (st.phase === 'auto') E.step(st);
  assert.deepEqual(st.hands.map((h) => h.nums), [[2], [9], [4]]);
  assert.equal(st.phase, 'go'); assert.equal(st.turn, 0);
  E.stay(st);
  assert.equal(st.turn, 1, 'one card per go, round the table');
  E.flip(st);
  assert.equal(st.turn, 2);
});

test('pipflip bust: a second number scores 0, + cards too; bonus cards never bust', () => {
  const st = made(2, [{ nums: [5, 7], mods: ['+4'] }], ['+2', 'x2', 7]);
  E.flip(st); E.stay(st);           // Fox +2 (bonus, never a bust), Owl stays at 0
  assert.equal(st.hands[0].st, 'in');
  E.flip(st);                       // x2: a bonus card, no bust
  assert.equal(st.hands[0].st, 'in');
  assert.equal(E.roundPoints(st.hands[0]), (5 + 7) * 2 + 4 + 2);
  E.flip(st);                       // a second 7
  assert.equal(st.hands[0].st, 'bust'); assert.equal(st.hands[0].dup, 7);
  assert.equal(st.phase, 'round');
  assert.deepEqual(st.result.add, [0, 0]);
});

test('pipflip Spare: saves one bust, a second goes to a player still in, else away', () => {
  const st = made(3, [{ nums: [3], spare: true }, { nums: [1] }, { nums: [2], spare: true }], [3, 'spare']);
  E.flip(st);                       // a second 3: the Spare saves it
  assert.equal(st.hands[0].st, 'in'); assert.equal(st.hands[0].spare, false);
  assert.deepEqual(st.hands[0].nums, [3]);
  assert.ok(st.ev.some((e) => e.t === 'save'));
  assert.equal(E.count(st), 62);
  E.flip(st);                       // Owl flips a Spare: keeps it
  assert.equal(st.hands[1].spare, true);
  // Fox now gets a second Spare while holding one: only Fox has none... give: none of the others lacks one, so it goes away.
  const s2 = made(2, [{ nums: [3], spare: true }, { nums: [1], spare: true }], ['spare']);
  E.flip(s2);
  assert.ok(s2.ev.some((e) => e.t === 'toss' && e.k === 'spare'));
  assert.equal(s2.phase, 'go'); assert.equal(E.count(s2), 62);
  // Two players without one: a pick.
  const s3 = made(3, [{ nums: [3], spare: true }, { nums: [1] }, { nums: [2] }], ['spare']);
  E.flip(s3);
  assert.equal(s3.phase, 'pick'); assert.equal(s3.pick.k, 'spare'); assert.deepEqual(s3.pick.opts, [1, 2]);
  assert.equal(E.count(s3), 62);
  assert.equal(E.pick(s3, 0), 'pick', 'not yourself');
  E.pick(s3, 2);
  assert.equal(s3.hands[2].spare, true); assert.equal(s3.turn, 1);
});

test('pipflip Gust: the picked player flips 3 now, one by one; a bust stops it', () => {
  const st = made(2, [{ nums: [5] }, { nums: [8] }], ['gust', 1, 2, 3, 4]);
  E.flip(st);
  assert.equal(st.phase, 'pick'); assert.deepEqual(st.pick.opts, [0, 1]);
  E.pick(st, 1);
  assert.equal(st.phase, 'auto');
  E.step(st); E.step(st); E.step(st);
  assert.deepEqual(st.hands[1].nums, [8, 1, 2, 3]);
  assert.equal(st.phase, 'go'); assert.equal(st.turn, 1, 'then the next go');
  assert.equal(st.deck[st.deck.length - 1], 4);
  // A bust on the 2nd flip stops it.
  const s2 = made(2, [{ nums: [5] }, { nums: [8] }], ['gust', 1, 8, 9]);
  E.flip(s2); E.pick(s2, 1); E.step(s2); E.step(s2);
  assert.equal(s2.hands[1].st, 'bust');
  assert.equal(s2.deck[s2.deck.length - 1], 9, 'the 3rd card is not flipped');
  // Alone in: Gust hits you.
  const s3 = made(2, [{ nums: [5] }, { nums: [8] }], ['gust', 1, 2, 3]);
  s3.hands[1].st = 'stay';
  E.flip(s3);
  assert.equal(s3.phase, 'auto'); assert.equal(s3.gust.p, 0);
});

test('pipflip Gust: a Gust, Nap or Peek flipped in a Gust waits until the 3 flips are done', () => {
  const st = made(3, [{ nums: [5] }, { nums: [8] }, { nums: [6] }], ['gust', 'nap', 'gust', 2, 1, 3, 4]);
  E.flip(st); E.pick(st, 1);
  E.step(st);                       // Owl flips Nap: waits
  assert.equal(st.hands[1].st, 'in'); assert.equal(st.phase, 'auto');
  E.step(st);                       // Owl flips Gust: waits
  E.step(st);                       // Owl flips 2: the Gust is done
  assert.deepEqual(st.hands[1].nums, [8, 2]);
  assert.equal(st.phase, 'pick'); assert.equal(st.pick.p, 1); assert.equal(st.pick.k, 'nap', 'then the Nap, for Owl');
  E.pick(st, 2);
  assert.equal(st.hands[2].st, 'stay');
  assert.equal(st.phase, 'pick'); assert.equal(st.pick.k, 'gust', 'then the Gust');
  E.pick(st, 0);
  E.step(st); E.step(st); E.step(st);
  assert.deepEqual(st.hands[0].nums, [5, 1, 3, 4]);
  assert.equal(st.phase, 'go'); assert.equal(st.turn, 1);
  assert.equal(E.count(st), 62);
});

test('pipflip Nap: the picked player stays now and keeps their points', () => {
  const st = made(2, [{ nums: [5] }, { nums: [8, 9] }], ['nap']);
  E.flip(st); E.pick(st, 1);
  assert.equal(st.hands[1].st, 'stay');
  assert.equal(st.phase, 'go'); assert.equal(st.turn, 0, 'Owl stayed, so Fox goes again');
  E.stay(st);
  assert.deepEqual(st.result.add, [5, 17]);
});

test('pipflip Peek: take it as if flipped, or bury it at the bottom', () => {
  const st = made(2, [{ nums: [5] }, { nums: [8] }], ['peek', 7, 6]);
  E.flip(st);
  assert.equal(st.phase, 'peek'); assert.equal(st.peek.c, 7);
  E.take(st);
  assert.deepEqual(st.hands[0].nums, [5, 7]); assert.equal(st.turn, 1, 'the go ends');
  const s2 = made(2, [{ nums: [5] }, { nums: [8] }], ['peek', 5, 6]);
  E.flip(s2);
  E.bury(s2);
  assert.equal(s2.deck[0], 5); assert.equal(s2.deck[s2.deck.length - 1], 6);
  assert.equal(s2.hands[0].st, 'in'); assert.equal(s2.turn, 1);
  assert.equal(E.count(s2), 62);
});

test('pipflip scoring: x2 doubles numbers only, + cards add, Seven row +15 and ends the round for everyone', () => {
  const st = made(3, [{ nums: [0, 1, 2, 3, 4, 5], mods: ['x2', '+3'] }, { nums: [12, 11] }, { nums: [9] }], [6]);
  st.hands[2].st = 'stay';
  E.flip(st);
  assert.equal(st.hands[0].st, 'seven');
  assert.equal(st.phase, 'round');
  assert.deepEqual(st.result.add, [21 * 2 + 3 + 15, 23, 9], 'Owl still in banks 23');
  assert.equal(st.result.seven, 0);
  assert.equal(E.nextRound(st), '');
  assert.equal(st.start, 1); assert.equal(st.round, 2);
  assert.equal(st.discard.length, 7 + 2 + 2 + 1);
  assert.equal(E.count(st), 62);
});

test('pipflip win: at the target the top total wins; a tie at the top plays one more round', () => {
  const st = made(2, [{ nums: [10] }, { nums: [10] }], [], { to: 100 });
  st.scores = [95, 95];
  E.stay(st); E.stay(st);
  assert.equal(st.phase, 'round'); assert.equal(st.result.tie, true);
  E.nextRound(st);
  while (st.phase === 'auto') E.step(st);
  st.hands[0].nums.push(12); st.hands[1].st = 'stay';
  st.hands[0].st = 'stay'; E.settle(st);
  assert.equal(st.phase, 'game');
  assert.equal(st.result.winner, st.scores[0] > st.scores[1] ? 0 : 1);
  const s2 = made(2, [{ nums: [9] }, { nums: [3] }], [], { to: 150 });
  s2.scores = [145, 140];
  E.stay(s2); E.stay(s2);
  assert.equal(s2.phase, 'game'); assert.equal(s2.result.winner, 0);
  assert.equal(E.create(people(2), { to: 999 }, 1).opts.to, 150, 'targets 100, 150, 200');
});

test('pipflip reshuffle: an empty deck takes the discard pile, shuffled', () => {
  const st = made(2, [{ nums: [5] }, { nums: [8] }], [1]);
  st.discard = st.deck.splice(0, st.deck.length - 1);
  const was = st.discard.length;
  E.flip(st);                       // the last card: a 1
  assert.equal(st.deck.length, 0); assert.deepEqual(st.hands[0].nums, [5, 1]);
  E.flip(st);                       // Owl: the pile is shuffled in
  assert.equal(st.shuffles, 1);
  assert.ok(st.ev.some((e) => e.t === 'shuffle'));
  assert.ok(st.deck.length >= was - 2 && st.discard.length <= 2);
  assert.equal(E.count(st), 62);
});

test('pipflip bust chance: the share of the deck that busts you', () => {
  const st = made(2, [{ nums: [12] }, { nums: [] }], []);
  assert.equal(E.bustChance(st, 0), 5 / st.deck.length);
  st.discard = st.deck.splice(0);
  assert.equal(E.bustChance(st, 0), 5 / st.discard.length, 'empty deck: the pile to be shuffled in');
});

test('pipflip save check: a broken save is refused', () => {
  const st = E.create(people(3), {}, 3);
  assert.ok(E.valid(JSON.parse(JSON.stringify(st))));
  const b = JSON.parse(JSON.stringify(st)); b.deck.pop();
  assert.ok(!E.valid(b));
  assert.ok(!E.valid({ v: 1, n: 9 }));
});

test('pipflip bots: every move legal; Hard beats Easy over a seeded batch', () => {
  let hard = 0;
  const N = 120;
  for (let i = 0; i < N; i++) {
    const seat = i % 2, lv = seat ? ['easy', 'hard'] : ['hard', 'easy'];
    if (botGame(lv, 300 + i).result.winner === seat) hard++;
  }
  assert.ok(hard / N > 0.75, 'Hard won ' + hard + ' of ' + N);
  for (let i = 0; i < 20; i++) botGame(['easy', 'medium', 'hard', 'medium'], 900 + i, 100);
  let med = 0;
  for (let i = 0; i < 60; i++) { const seat = i % 2; if (botGame(seat ? ['easy', 'medium'] : ['medium', 'easy'], 700 + i).result.winner === seat) med++; }
  assert.ok(med / 60 > 0.6, 'Medium beat Easy ' + med + ' of 60');
});
