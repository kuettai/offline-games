// Pip Rails map check (tools/piprails-mapcheck.js): the owner's 3 play-test problems with Malaysia ver 3 (few ways into
// KL Sentral, starts without all 4 shapes, 3 Wau in a row on row 0) are fails of the check, and Malaysia ver 4 (Day and
// Night, the Paris board's balance) clears it. Run: node --test tests/logic-piprails-mapcheck.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
const C = require(path.join(__dirname, '..', 'tools', 'piprails-mapcheck.js'));

test('map check: the deck has 2 cards of each shape (a Local and an Express)', () => {
  assert.deepEqual(C.deck(R), { d: 2, k: 2, w: 2, b: 2 });
});

test('map check: Malaysia ver 4, Day and Night, has the Paris board\'s numbers and no fail', () => {
  for (const id of ['my', 'myb']) {
    const x = C.check(R, id);
    assert.deepEqual(x.fails, [], id);
    assert.equal(x.hubExits, 12, id + ': 12 ways out of KL Sentral, as on the Paris board');
    assert.equal(x.start1All4, 4, id + ': every start has all 4 shapes one stretch away');
    assert.deepEqual(x.clusters, [], id);
    assert.equal(x.landmarks, 8); assert.equal(x.flyCells, 4); assert.equal(x.flyGaps, 4);
    assert.ok(x.linksPerStop >= 5.4 && x.linksPerStop <= 5.8, id + ' links a stop ' + x.linksPerStop + ' (Paris 5.69)');
    assert.ok(x.maxSameNeighbours <= 2, id);
  }
  R.use('my');
});

test('map check: it fails a map on each of the 3 problems, and the hub floor is a parameter', () => {
  // Pebble Wilds (8 x 12): 9 ways out of its hub, starts without a shape one stretch away, 2 Leaf clusters
  const x = C.check(R, 'wilds');
  assert.ok(x.fails.some((f) => /^hub: 9 exits/.test(f)), 'hub');
  assert.ok(x.fails.some((f) => /^starts: /.test(f)), 'starts');
  assert.ok(x.fails.some((f) => /^cluster: Leaf at 0,3: 2 of its 4 links/.test(f)), 'cluster');
  assert.ok(!C.check(R, 'wilds', 9).fails.some((f) => /^hub/.test(f)), 'floor 9: no hub fail');
  // a cluster: a stop where half its links or more go to its own shape, as many as the deck has cards of it
  const c = x.clusters.find((k) => k.at === '0,3');
  assert.ok(c.same >= 2 && c.same >= c.deck && 2 * c.same >= c.links);
  R.use('my');
});
