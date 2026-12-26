// Chinese chess Modern board scenery (v1.218.0): every drawing keeps off the points and the
// palaces, the river and the palaces are still drawn, and the art stays small and offline.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../games/xiangqi/xiangqi-scene.js');

test('Scenery: every drawing sits at least 7 from every point, never in a palace', () => {
  const a = S.anchors();
  assert.ok(a.length >= 20, 'tufts, bushes and flags: ' + a.length);
  for (const [x, y] of a) {
    for (let c = 0; c < 9; c++) for (let r = 0; r < 10; r++) {
      assert.ok(Math.hypot(x - (5 + 10 * c), y - (5 + 10 * r)) >= 7, `(${x}, ${y}) is near point ${c},${r}`);
    }
    assert.ok(!(x > 35 && x < 55 && ((y > 5 && y < 25) || (y > 75 && y < 95))), `(${x}, ${y}) is in a palace`);
    assert.ok(!(y > 44 && y < 56), `(${x}, ${y}) is on the river`);
  }
});

test('Scenery: the river, both palaces, the bridge and four flags are in the board SVG', () => {
  const m = S.mod();
  assert.match(m, /^<g class="mod">/);
  assert.equal((m.match(/class="palace"/g) || []).length, 2);
  assert.equal((m.match(/class="river"/g) || []).length, 1);
  assert.equal((m.match(/class="sc-fg /g) || []).length, 4);
  assert.match(m, /class="sc-dk"/);
  assert.ok(!/https?:|<image|url\(/.test(m), 'no outside files');
  assert.equal(S.mod(), m, 'the same every time');
  assert.ok(m.length < 8000, 'small: ' + m.length + ' chars');
});
