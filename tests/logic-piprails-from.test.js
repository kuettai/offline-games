// Pip Rails, pick from (v1.336.0): when 2 or more stops of the line can reach the same stop, the player picks the
// stop the new stretch connects from. Run: node --test tests/logic-piprails-from.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
require('../games/piprails/logic/score.js');
R.use('my');
const MAP = R.MAP;

const at = (p) => (p === 'K' ? MAP.hub : R.stopAt(p[0], p[1]));
function link(p, q) {
  const a = at(p), b = at(q);
  const l = MAP.links.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  assert.ok(l, 'no link ' + JSON.stringify([p, q]));
  return l.id;
}
// Malaysia Day, Blue from its start Bunga Raya (6,7): west to Ketupat (4,7), KL Sentral, Taman Negara (8,5), Gunung
// Ledang (8,6). The two ends are Gunung Ledang and the start; both link to Durian (7,6). Card: Express Durian.
function example() {
  const S = R.newSheet('blue');
  S.lines[0] = [link([6, 7], [4, 7]), link([4, 7], 'K'), link('K', [8, 5]), link([8, 5], [8, 6])];
  R.pick(S, 'Ed');
  S.hist = [];
  return S;
}
const DURIAN = () => at([7, 6]), LEDANG = () => at([8, 6]), START = () => at([6, 7]);

test('pick from: the example has 2 ends that both reach Durian (7,6)', () => {
  const S = example();
  assert.equal(MAP.starts.blue, START());
  assert.deepEqual(R.ends(S).slice().sort((a, b) => a - b), [LEDANG(), START()].sort((a, b) => a - b));
  const ch = R.fromChoices(S, DURIAN());
  assert.equal(ch.length, 2);
  assert.deepEqual(ch.map((m) => m.from).sort((a, b) => a - b), [LEDANG(), START()].sort((a, b) => a - b));
  assert.ok(R.needsFrom(S, DURIAN()));
});

test('pick from: a stop with a single source needs no prompt', () => {
  const S = example();
  const singles = R.moves(S).filter((m) => R.fromChoices(S, m.to).length === 1);
  assert.ok(singles.length >= 1, 'the example also has a one-way stop');
  singles.forEach((m) => assert.equal(R.needsFrom(S, m.to), false));
  // a first stretch of a round: one end only, so never a prompt
  const S0 = R.newSheet('blue'); R.pick(S0, 'Ed');
  R.moves(S0).forEach((m) => assert.equal(R.needsFrom(S0, m.to), false));
});

test('pick from: the chosen source is the one drawn (each way)', () => {
  for (const from of [START(), LEDANG()]) {
    const S = example();
    assert.ok(R.drawFrom(S, DURIAN(), from));
    const last = MAP.links[S.lines[0][S.lines[0].length - 1]];
    assert.deepEqual([last.a, last.b].sort((a, b) => a - b), [from, DURIAN()].sort((a, b) => a - b));
    assert.equal(S.card, null, 'the card is used');
  }
});

test('pick from: cancel (asking, then not drawing) leaves the board unchanged', () => {
  const S = example();
  const before = R.save(S);
  R.fromChoices(S, DURIAN()); R.needsFrom(S, DURIAN());
  assert.equal(R.save(S), before, 'asking changes nothing');
  assert.equal(S.hist.length, 0, 'nothing to undo');
  assert.equal(R.drawFrom(S, DURIAN(), at([5, 6])), false, 'a stop that is not a source draws nothing');
  assert.equal(R.save(S), before);
});

test('pick from: a Simpang may offer any stop of the line as a source', () => {
  const S = R.newSheet('blue');
  S.lines[0] = [link([6, 7], [4, 7]), link([4, 7], 'K'), link('K', [8, 5]), link([8, 5], [8, 6])];
  S.branch = true; S.card = 'Ed';
  const ch = R.fromChoices(S, DURIAN());
  assert.ok(ch.length >= 2, 'several sources');
  ch.forEach((m) => assert.ok(R.lineStops(S, 0).includes(m.from)));
});
