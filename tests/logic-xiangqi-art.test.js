// Chinese chess Modern pieces (v1.214.0): the Pieces setting saves and loads, Traditional is
// the default for every old save, and the sprite has one unit per piece type, offline.
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../games/xiangqi/xiangqi-art.js');
const X = require('../games/xiangqi/xiangqi.js');

test('Pieces setting: Modern round-trips through og.xiangqi.settings JSON', () => {
  const saved = JSON.stringify({ rotate: false, ftf: true, mode: 'two', look: 'modern' });
  assert.equal(A.parseLook(JSON.parse(saved)), 'modern');
  assert.equal(A.parseLook(JSON.parse(JSON.stringify({ look: 'trad' }))), 'trad');
});

test('Pieces setting: old or odd saves read as Traditional', () => {
  for (const s of [null, undefined, {}, { look: 'Modern' }, { look: true }, { look: 'x' }, { threat: true, ftf: false }]) {
    assert.equal(A.parseLook(s), 'trad', JSON.stringify(s));
  }
});

test('sprite: one symbol per piece type, matching xiangqi.js letters', () => {
  const types = Object.keys(X.NAME).sort().join('');
  assert.equal(A.TYPES.split('').sort().join(''), types);
  const sp = A.sprite();
  for (const t of A.TYPES) assert.ok(sp.includes('id="xqm-' + t + '"'), t);
  assert.equal((sp.match(/<symbol /g) || []).length, 7);
  // Inline styles (page CSS cannot reach into <use>), no classes left, nothing loaded from outside.
  assert.ok(!/class="[uds ]+"/.test(sp));
  assert.ok(!/https?:|url\(|<image|@import/.test(sp.replace('http://www.w3.org', '')));
  assert.match(A.use('k'), /href="#xqm-k"/);
});
