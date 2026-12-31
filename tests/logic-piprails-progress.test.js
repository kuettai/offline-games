// Pip Rails Solo progress a world (logic/progress.js): games and best a map, the map's own band, quests n/8, the crown,
// and old saves (quests but no games). Run: node --test tests/logic-piprails-progress.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const R = require(path.join(__dirname, '..', 'games', 'piprails', 'logic', 'progress.js'));

test('progress: a new record is empty; junk is dropped', () => {
  assert.deepEqual(R.soloRec(null), { v: 1, maps: {} });
  assert.deepEqual(R.soloRec('x'), { v: 1, maps: {} });
  assert.deepEqual(R.soloRec({ v: 1, maps: { nope: { n: 3, best: 9 }, my: { n: 0, best: 5 }, myb: { n: 2.7, best: 'x' }, wilds: { n: 1, best: 150 } } }),
    { v: 1, maps: { myb: { n: 2, best: 0 }, wilds: { n: 1, best: 150 } } });
});

test('progress: each finished game counts on its own map; the best only goes up', () => {
  const r = R.soloRec(null);
  assert.equal(R.soloAdd(r, 'my', 140), true);
  assert.equal(R.soloAdd(r, 'my', 152), true);
  assert.equal(R.soloAdd(r, 'my', 120), false);
  assert.equal(R.soloAdd(r, 'myb', 0), true);   // a first game is a best, even at 0
  assert.deepEqual(r.maps, { my: { n: 3, best: 152 }, myb: { n: 1, best: 0 } });
});

test('progress: the band is the map\'s own (B maps have their own bands) and matches R.band on that map', () => {
  for (const id of R.ALL_IDS) {
    R.use(id);
    for (const n of [0, 99, 100, 101, 130, 150, 165, 181, 250]) assert.equal(R.bandOf(n, id).name, R.band(n).name, id + ' ' + n);
  }
  R.use('my');
  assert.equal(R.bandOf(150, 'wildsb').name, 'Nearly there');   // wilds B: band 3 runs 131-150
  assert.equal(R.bandOf(151, 'realms').name, 'Smooth ride');
  assert.equal(R.bandOf(181, 'my').i, 5);
});

test('progress: a world sums its 2 maps, counts quests, crowns at 8/8', () => {
  const s = R.soloRec({ v: 1, maps: { wilds: { n: 7, best: 188 }, wildsb: { n: 3, best: 164 }, my: { n: 1, best: 99 } } });
  const all = { wilds: { s1: 1, fl: 1, s2: 1, ln: 1, lm: 1, jn: 1, mr: 1, hd: 1 } };
  const W = R.worldProgress(all, s, 'wilds');
  assert.deepEqual(W.quests, [8, 8]);
  assert.equal(W.all, true);
  assert.equal(W.games, 10);
  assert.equal(W.old, false);
  assert.deepEqual([W.maps.A.id, W.maps.A.best, W.maps.A.band.name], ['wilds', 188, 'Smooth ride']);   // Wilds ver 3 bands +5 (171-190)
  assert.deepEqual([W.maps.B.id, W.maps.B.best, W.maps.B.band.name], ['wildsb', 164, 'Well run']);
  const M = R.worldProgress(all, s, 'my');
  assert.deepEqual([M.quests, M.all, M.games, M.maps.A.best, M.maps.B.best, M.maps.B.band], [[0, 8], false, 1, 99, null, null]);
});

test('progress: an old save (quests, no games kept) says old; a blank world does not', () => {
  const s = R.soloRec(null);
  const O = R.worldProgress({ shores: { s1: 1, lm: 1 } }, s, 'shores');
  assert.deepEqual([O.quests, O.games, O.old, O.maps.A.band], [[2, 8], 0, true, null]);
  assert.equal(R.worldProgress({}, s, 'vale').old, false);
  R.soloAdd(s, 'shoresb', 120);
  assert.equal(R.worldProgress({ shores: { s1: 1 } }, s, 'shores').old, false);
});
