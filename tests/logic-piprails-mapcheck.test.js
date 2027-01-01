// Pip Rails map check (tools/piprails-mapcheck.js): the owner's 3 play-test problems with Malaysia ver 3 (few ways into
// KL Sentral, starts without all 4 shapes, 3 Wau in a row on row 0) are fails of the check, and Malaysia ver 4 (Day and
// Night, the Paris board's balance) and every other map clear it. Run: node --test tests/logic-piprails-mapcheck.test.js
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

// Malaysia ver 3, the map of the owner's play-test (v1.222.0-v1.323.0): the table the 3 fails were found on.
const V3 = { shapes: ['k-w-w-wk-w', '-d-kMbb-Md', 'bM-w-d-kb.', '.-k-b-w-b.', '.M-M##-dk.', 'w-b-##kM-d', '.kd-d-wb-k', '.-w-db--w-', 'dM-k-Mw-db', 'b-..k-..-d'],
  diagonals: ['xxxx/\\\\xx', '.x/\\.//O.', './/x/\\x/.', '.\\x...x..', '/x....//\\', '\\/x...//x', '.Ox\\\\/xOx', '/xxxxOx/x', 'x...//.\\x'],
  flyPoints: [[2, 2], [4, 2], [8, 5], [3, 7]], lm: [[4, 1], [8, 1], [1, 2], [1, 4], [3, 4], [7, 5], [1, 8], [5, 8]],
  starts: { blue: [3, 2], green: [6, 1], orange: [4, 7], purple: [8, 4] } };

test('map check: it fails Malaysia ver 3 on each of the 3 problems, and the hub floor is a parameter', () => {
  const A = R.MAPS.my;
  const T = Object.assign({}, A, { id: 'myv3', shapes: V3.shapes, diagonals: V3.diagonals, flyPoints: V3.flyPoints, starts: V3.starts,
    landmarks: A.landmarks.map((m, i) => Object.assign({}, m, { c: V3.lm[i][0], r: V3.lm[i][1] })) });
  const x = C.checkTable(R, T);
  assert.equal(x.hubExits, 11);
  assert.ok(x.fails.some((f) => /^hub: 11 exits/.test(f)), 'hub');
  assert.ok(x.fails.some((f) => /^starts: blue at 3,2 has no Wau/.test(f)), 'starts');
  assert.ok(x.fails.some((f) => /^cluster: Wau at 4,0: 2 of its 4 links/.test(f)), 'the 3 Wau on row 0');
  assert.ok(!C.checkTable(R, T, 11).fails.some((f) => /^hub/.test(f)), 'floor 11: no hub fail');
  const c = x.clusters.find((k) => k.at === '4,0');
  assert.ok(c.same >= 2 && c.same >= c.deck && 2 * c.same >= c.links);
  delete R.MAPS.myv3; R.forget('myv3'); R.MAP_ID = null; R.use('my');
});

// Malaysia Day v1.324.0-v1.328.0: the owner's 4th problem, Tioman (bottom right) with 2 landmarks and Johor next
// to it none. v1.329.0 moved the Twin Towers from 9,8 to 5,8 (a swap, still ver 4); each main district now holds one.
test('map check: spread fails Malaysia before v1.329.0 (Tioman 2, Johor 0); now it has one landmark a district; gates do not count', () => {
  const A = R.MAPS.my, sh = A.shapes.slice();
  sh[8] = 'dM-kbd--kM';
  const T = Object.assign({}, A, { id: 'myv4', shapes: sh, landmarks: A.landmarks.map((m) => m.id === 'towers' ? Object.assign({}, m, { c: 9, r: 8 }) : m) });
  const x = C.checkTable(R, T);
  assert.deepEqual(x.fails, ['spread: Tioman 2 landmarks, Johor 0 (main districts differ by 1 at most)']);
  delete R.MAPS.myv4; R.forget('myv4'); R.MAP_ID = null;
  for (const id of ['my', 'myb', 'vale', 'valeb']) for (const k of R.MAPS[id].mains) assert.equal(C.check(R, id).perDistrict[k], 1, id + ' ' + k);
  // Banner Realms: Frostmarch holds the Rime Spire and the 2 gates; the gates are the rule's own, so it counts 1
  assert.equal(C.check(R, 'realms').perDistrict.F, 1);
  R.use('my');
});

// v1.325.0: every map clears the check (the 10 world maps got small fixes, tools/piprails-mapcheck.js); v1.329.0 with spread
test('map check: all 12 maps pass', () => {
  for (const id of R.ALL_IDS) assert.deepEqual(C.check(R, id).fails, [], id);
  R.use('my');
});
