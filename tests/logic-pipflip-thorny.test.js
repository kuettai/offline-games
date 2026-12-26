// Pip Flip Thorny mode: Pinch, Knock, Nudge, Thorns, Half, Sweep 7, Twin 12. Run: node --test tests/logic-pipflip-thorny.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipflip/pipflip.js');

const people = (n) => Array.from({ length: n }, () => ({ bot: '' }));
const ALL = 73;
function take1(arr, c) { const i = arr.lastIndexOf(c); assert.ok(i >= 0, 'card ' + c + ' left'); arr.splice(i, 1); }
// A Thorny game with no opening deal: player 0 to go. hands: [{nums, mods, st}], next: the cards drawn next, in order.
function made(n, hands, next, mean) {
  const st = E.create(people(n), { mean: mean !== false }, 11);
  st.deal = [];
  (hands || []).forEach((h, p) => {
    Object.assign(st.hands[p], { nums: (h.nums || []).slice(), mods: (h.mods || []).slice(), spare: !!h.spare, st: h.st || 'in' });
    (h.nums || []).concat(h.mods || []).forEach((c) => take1(st.deck, c));
    if (h.spare) take1(st.deck, 'spare');
  });
  (next || []).forEach((c) => take1(st.deck, c));
  for (let i = (next || []).length - 1; i >= 0; i--) st.deck.push(next[i]);
  E.settle(st);
  assert.equal(E.count(st), mean === false ? 62 : ALL);
  return st;
}
function mul(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('thorny deck: 73 cards; classic deck unchanged at 62', () => {
  const d = E.fullDeck(true), c = E.fullDeck();
  assert.equal(d.length, ALL);
  assert.equal(c.length, 62);
  assert.ok(!c.some((x) => typeof x === 'string' && (x === 's7' || x === 'c12' || E.isThorn(x) || E.MEAN_ACTS.includes(x))));
  assert.equal(d.filter((x) => x === 7).length, 3); assert.equal(d.filter((x) => x === 's7').length, 1);
  assert.equal(d.filter((x) => x === 12).length, 5); assert.equal(d.filter((x) => x === 'c12').length, 1);
  for (const a of ['pinch', 'knock', 'nudge']) assert.equal(d.filter((x) => x === a).length, 2, a);
  for (const t of ['-2', '-4', '-6', '-8', '/2']) assert.equal(d.filter((x) => x === t).length, 1, t);
  assert.equal(d.filter(E.isNum).length, 44);
  assert.equal(E.create(people(2), {}, 1).opts.mean, false, 'classic by default');
});

test('Gust still cannot hit a player who chose Stay (classic and Thorny)', () => {
  for (const mean of [false, true]) {
    const st = made(3, [{ nums: [3] }, { nums: [5], st: 'stay' }, { nums: [9] }], ['gust'], mean);
    E.flip(st);
    assert.equal(st.phase, 'pick');
    assert.deepEqual(st.pick.opts, [0, 2], 'the stayed player is not a target');
    assert.equal(E.pick(st, 1), 'pick');
    // Alone in (the others stayed): the Gust hits you, never a stayed row.
    const s2 = made(3, [{ nums: [3] }, { nums: [5], st: 'stay' }, { nums: [9], st: 'stay' }], ['gust', 1, 2, 4], mean);
    E.flip(s2);
    assert.equal(s2.gust.p, 0);
  }
});

test('Pinch: take the biggest number you can hold, from a stayed row too; never busts you', () => {
  const st = made(3, [{ nums: [3, 11] }, { nums: [11, 9, 2], st: 'stay' }, { nums: [6] }], ['pinch']);
  E.flip(st);
  assert.equal(st.phase, 'pick');
  assert.deepEqual(st.pick.opts, [1, 2]);
  E.pick(st, 1);
  assert.deepEqual(st.hands[0].nums, [3, 11, 9], 'not the 11 (a duplicate), the 9');
  assert.deepEqual(st.hands[1].nums, [11, 2]);
  assert.equal(st.hands[0].st, 'in');
  assert.ok(st.ev.some((e) => e.t === 'pinch' && e.c === 9));
  assert.equal(E.count(st), ALL);
  // Nothing to take: tossed.
  const s2 = made(2, [{ nums: [4] }, { nums: [4] }], ['pinch']);
  E.flip(s2);
  assert.ok(s2.ev.some((e) => e.t === 'toss' && e.k === 'pinch'));
  assert.equal(E.count(s2), ALL);
});

test('Pinch can make a Seven row', () => {
  const st = made(2, [{ nums: [0, 1, 2, 3, 4, 5] }, { nums: [10], st: 'stay' }], ['pinch']);
  E.flip(st);
  assert.equal(st.hands[0].st, 'seven');
  assert.equal(st.phase, 'round');
  assert.equal(st.result.add[0], 15 + 25);
});

test('Knock: the biggest number goes, a stayed row too; not you', () => {
  const st = made(3, [{ nums: [3] }, { nums: [12, 4], st: 'stay' }, { nums: [6] }], ['knock']);
  E.flip(st);
  assert.deepEqual(st.pick.opts, [1, 2]);
  E.pick(st, 1);
  assert.deepEqual(st.hands[1].nums, [4]);
  assert.ok(st.discard.includes(12));
  assert.equal(E.count(st), ALL);
  // A bust row is safe.
  const s2 = made(3, [{ nums: [3] }, { nums: [12], st: 'bust' }, { nums: [6] }], ['knock']);
  E.flip(s2);
  assert.deepEqual(s2.hands[2].nums, [], 'only player 2 is a target, picked for you');
});

test('Nudge: one flip then stay; can hit a stayed row, not a bust one', () => {
  const st = made(3, [{ nums: [3] }, { nums: [8], st: 'stay' }, { nums: [6], st: 'bust' }], ['nudge', 9]);
  E.flip(st);
  assert.equal(st.phase, 'pick');
  assert.deepEqual(st.pick.opts, [0, 1], 'you or the stayed row');
  E.pick(st, 1);
  assert.equal(st.phase, 'auto');
  E.step(st);
  assert.deepEqual(st.hands[1].nums, [8, 9]);
  assert.equal(st.hands[1].st, 'stay');
  // On a player still in: after the flip they stay.
  const s2 = made(2, [{ nums: [3] }, { nums: [8] }], ['nudge', 5]);
  E.flip(s2); E.pick(s2, 1); E.step(s2);
  assert.equal(s2.hands[1].st, 'stay');
  assert.deepEqual(s2.hands[1].nums, [8, 5]);
  // A duplicate in a Nudge busts.
  const s3 = made(2, [{ nums: [3] }, { nums: [8], st: 'stay' }], ['nudge', 8]);
  E.flip(s3); E.pick(s3, 1); E.step(s3);
  assert.equal(s3.hands[1].st, 'bust');
  assert.equal(E.count(s3), ALL);
});

test('Thorns and Half: given to another not-bust player; points never below 0', () => {
  const st = made(3, [{ nums: [3] }, { nums: [10, 9], st: 'stay' }, { nums: [2] }], ['-6']);
  E.flip(st);
  assert.deepEqual(st.pick.opts, [1, 2], 'not you');
  E.pick(st, 1);
  assert.deepEqual(st.hands[1].mods, ['-6']);
  assert.equal(E.roundPoints(st.hands[1]), 13);
  assert.equal(E.count(st), ALL);
  assert.equal(E.roundPoints({ st: 'in', nums: [2], mods: ['-8'] }), 0);
  // Half after x2, before + and Thorns, round down: (5+4)*2=18 -> 9, +3 -2 = 10.
  assert.equal(E.roundPoints({ st: 'in', nums: [5, 4], mods: ['x2', '/2', '+3', '-2'] }), 10);
  assert.equal(E.roundPoints({ st: 'in', nums: [5, 4], mods: ['/2'] }), 4);
  // Seven row bonus after the floor.
  assert.equal(E.roundPoints({ st: 'seven', nums: [0, 1, 2, 3, 4, 5, 6], mods: ['-8', '-6', '-4', '-2'] }), 15 + 1);
  // Alone not bust: you keep it.
  const s2 = made(2, [{ nums: [3] }, { nums: [5], st: 'bust' }], ['/2']);
  E.flip(s2);
  assert.deepEqual(s2.hands[0].mods, ['/2']);
  // A Thorn in the pick, waiting at the round end, goes to the discard pile: no card is lost.
  const s3 = made(3, [{ nums: [0, 1, 2, 3, 4, 5] }, { nums: [9] }, { nums: [8] }], ['gust', '-4', 6]);
  E.flip(s3); E.pick(s3, 0);
  E.step(s3); E.step(s3);
  assert.equal(s3.phase, 'round');
  assert.equal(E.count(s3), ALL);
});

test('Sweep 7 clears your other numbers and bonus cards, never busts as it lands; a later 7 does', () => {
  const st = made(2, [{ nums: [7, 3, 10], mods: ['+4'] }, { nums: [2] }], ['s7']);
  E.flip(st);
  assert.deepEqual(st.hands[0].nums, ['s7']);
  assert.deepEqual(st.hands[0].mods, []);
  assert.equal(st.hands[0].st, 'in');
  assert.equal(E.roundPoints(st.hands[0]), 7);
  assert.ok(st.discard.includes(10) && st.discard.includes('+4'));
  assert.equal(E.count(st), ALL);
  assert.equal(E.wouldBust(st.hands[0], 7), true);
});

test('Twin 12: two 12s are fine, a third busts; both count for a Seven row', () => {
  const h = { nums: [12], mods: [], st: 'in' };
  assert.equal(E.wouldBust(h, 'c12'), false);
  assert.equal(E.wouldBust({ nums: ['c12'], mods: [] }, 12), false);
  assert.equal(E.wouldBust({ nums: ['c12', 12], mods: [] }, 12), true);
  assert.equal(E.wouldBust({ nums: [12], mods: [] }, 12), true, 'two plain 12s still bust');
  const st = made(2, [{ nums: [12, 1, 2, 3, 4, 5] }, { nums: [6] }], ['c12']);
  E.flip(st);
  assert.equal(st.hands[0].st, 'seven');
  assert.equal(st.result.add[0], 12 + 12 + 15 + 15);
  // The bust chance knows Twin 12.
  const s2 = made(2, [{ nums: ['c12'] }, { nums: [6] }], []);
  s2.deck = [12, 12]; assert.equal(E.bustChance(s2, 0), 0, 'with Twin 12 one more 12 is safe');
  s2.hands[0].nums = ['c12', 12]; assert.equal(E.bustChance(s2, 0), 1, 'a third 12 busts');
});

test('thorny bots: whole games are legal and no card is lost', () => {
  const lv = ['easy', 'medium', 'hard'];
  for (let g = 0; g < 24; g++) {
    const n = 2 + (g % 3), seed = 100 + g;
    const st = E.create(Array.from({ length: n }, (_, i) => ({ bot: lv[(g + i) % 3] })), { to: 150, mean: true }, seed), r = mul(seed);
    for (let k = 0; k < 40000 && st.phase !== 'game'; k++) {
      assert.equal(E.count(st), ALL);
      if (st.phase === 'auto') assert.equal(E.step(st), '');
      else if (st.phase === 'round') assert.equal(E.nextRound(st), '');
      else assert.equal(E.doMove(st, E.botMove(st, r)), '', 'legal in ' + st.phase);
    }
    assert.equal(st.phase, 'game');
    assert.ok(E.valid(JSON.parse(JSON.stringify(st))));
  }
});
