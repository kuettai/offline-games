// Logic tests for the shared on-screen pad (js/pad.js). Run: node --test tests/logic-pad.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/pad.js');

test('X-Pad: each triangle gives its own direction', () => {
  const W = 300, H = 132;
  assert.equal(P.hit('x', 150, 5, W, H), 'up');
  assert.equal(P.hit('x', 150, 127, W, H), 'down');
  assert.equal(P.hit('x', 5, 66, W, H), 'left');
  assert.equal(P.hit('x', 295, 66, W, H), 'right');
  // Near a corner the diagonal decides: (30, 10) is .40 off centre in x and .42 in y, so up.
  assert.equal(P.hit('x', 30, 10, W, H), 'up');
  assert.equal(P.hit('x', 10, 30, W, H), 'left');
});

test('X-Pad: the diagonals split a wide pad corner to corner', () => {
  const W = 300, H = 100;
  // On the line y = x * H / W the two sides meet; just above it is up, just below is left.
  assert.equal(P.hit('x', 60, 15, W, H), 'up');     // |dx|/W = .30, |dy|/H = .35
  assert.equal(P.hit('x', 30, 25, W, H), 'left');   // |dx|/W = .40, |dy|/H = .25
  assert.equal(P.hit('x', 270, 85, W, H), 'right');
  assert.equal(P.hit('x', 240, 95, W, H), 'down');
});

test('X-Pad: the dead dot in the middle and taps outside give nothing', () => {
  assert.equal(P.hit('x', 150, 66, 300, 132), null);
  assert.equal(P.hit('x', 155, 70, 300, 132), null);
  assert.equal(P.hit('x', 150, 66, 300, 132, 0), 'up');
  assert.equal(P.hit('x', -1, 66, 300, 132), null);
  assert.equal(P.hit('x', 150, 133, 300, 132), null);
  assert.equal(P.hit('x', 10, 10, 0, 0), null);
});

test('2x2: quarters clockwise up, right / left, down', () => {
  const W = 300, H = 132;
  assert.equal(P.hit('2x2', 10, 10, W, H), 'up');
  assert.equal(P.hit('2x2', 290, 10, W, H), 'right');
  assert.equal(P.hit('2x2', 10, 120, W, H), 'left');
  assert.equal(P.hit('2x2', 290, 120, W, H), 'down');
  assert.equal(P.hit('2x2', 150, 66, W, H), 'down');
});

test('Off and unknown modes never move', () => {
  assert.equal(P.hit('off', 150, 5, 300, 132), null);
  assert.equal(P.hit('zz', 150, 5, 300, 132), null);
});

test('default mode: saved wins, else X-Pad on touch, Off with a mouse', () => {
  assert.equal(P.pick(null, true), 'x');
  assert.equal(P.pick(null, false), 'off');
  assert.equal(P.pick('2x2', false), '2x2');
  assert.equal(P.pick('off', true), 'off');
  assert.equal(P.pick('bad', true), 'x');
  assert.deepEqual(P.MODES, ['off', 'x', '2x2']);
});
