// Pip Tints: the pictures (sizes, colours, no hidden spots, every number inside its spot), the layout, fill by
// number, hints, save / load, done. Run: node --test tests/logic-piptints.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const PT = require('../games/piptints/logic/piptints.js');
const PICS = require('../games/piptints/data/pictures-10.js');
const crypto = require('node:crypto');

const lays = {};
const layOf = (p) => lays[p.id] || (lays[p.id] = PT.layout(p, 1));

test('piptints: thirteen pictures, own ids, Easy to Hard by spots, small to big', () => {
  assert.deepEqual(PICS.map((p) => p.id), ['apple', 'boat', 'cat', 'lighthouse', 'reef', 'balloons', 'harbour', 'garden',
    'snowtown', 'camp', 'market', 'space', 'rose']);
  assert.deepEqual(PICS.map((p) => p.shapes.length), [19, 37, 64, 85, 120, 240, 300, 362, 533, 536, 543, 835, 895], 'spot counts are pinned (saves keep spot numbers)');
  assert.deepEqual(PICS.map(PT.level), ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'hard', 'hard', 'hard', 'hard', 'hard', 'hard', 'hard']);
  PICS.slice(8, 11).forEach((p) => assert.ok(p.shapes.length >= 500 && p.shapes.length <= 600, p.id + ': 500 to 600 spots'));
  PICS.slice(11).forEach((p) => assert.ok(p.shapes.length >= 800 && p.shapes.length <= 900, p.id + ': 800 to 900 spots'));
  PICS.forEach((p) => {
    assert.equal(p.w, 200); assert.equal(p.h, 200);
    assert.ok(p.colors.length >= 9 && p.colors.length <= 20, p.id + ' colours');
    p.colors.forEach((c) => assert.match(c, /^#[0-9a-f]{6}$/));
    const used = new Set(p.shapes.map((s) => s[0]));
    p.colors.forEach((c, i) => assert.ok(used.has(i), p.id + ': colour ' + (i + 1) + ' is used'));
    p.shapes.forEach((s, i) => {
      assert.ok(s[0] >= 0 && s[0] < p.colors.length, p.id + ' shape ' + i + ' colour');
      assert.ok(s[1].length >= 3 && s[1].every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1])), p.id + ' shape ' + i + ' points');
    });
  });
});

test('piptints: every spot shows (none free), and its number sits inside it', () => {
  PICS.forEach((p) => {
    const lay = layOf(p);
    assert.equal(lay.n, p.shapes.length);
    lay.free.forEach((f, i) => assert.equal(f, false, p.id + ' spot ' + i + ' is hidden (area ' + lay.area[i] + ')'));
    lay.area.forEach((a, i) => assert.ok(a >= PT.MIN_AREA, p.id + ' spot ' + i + ' area'));
    for (let i = 0; i < lay.n; i++) {
      assert.equal(PT.at(lay, lay.lx[i], lay.ly[i]), i, p.id + ' number ' + i + ' is in its own spot');
      assert.ok(lay.ls[i] >= 1.2 && lay.ls[i] <= 16, p.id + ' number size');
    }
    assert.equal(lay.area.reduce((a, b) => a + b, 0), 200 * 200, p.id + ': the whole picture is covered');
  });
});

test('piptints: the five first pictures are unchanged (saves keep their spot numbers)', () => {
  const h = crypto.createHash('sha256').update(JSON.stringify(PICS.slice(0, 5))).digest('hex').slice(0, 16);
  assert.equal(h, '1a5ec2700dac37c6');
});

test('piptints: the big three of v1.323.0 are unchanged too', () => {
  const h = crypto.createHash('sha256').update(JSON.stringify(PICS.slice(5, 8))).digest('hex').slice(0, 16);
  assert.equal(h, '1c0339af74f3547e');
});

test('piptints: big pictures zoom far enough that every spot is easy to tap on a 320 px phone', () => {
  const u = 300 / 200;   // the picture is about 300 px wide at 320 (the stage is the page width less its margins)
  PICS.filter((p) => p.shapes.length > 200).forEach((p) => {
    const lay = layOf(p), z = p.zoom;
    assert.ok(z >= 10 && z <= 20, p.id + ' zoom ' + z);
    for (let i = 0; i < lay.n; i++) {
      assert.ok(lay.area[i] >= 6, p.id + ' spot ' + i + ' area ' + lay.area[i]);
      assert.ok(Math.min(12, lay.ls[i]) * u * z >= 18, p.id + ' spot ' + i + ': its number is at least 18 px at the most zoom');
      assert.ok(lay.area[i] * (u * z) ** 2 >= 44 * 44, p.id + ' spot ' + i + ': at least a 44 px square at the most zoom');
    }
    // a finger fits inside every spot of the newest pictures: some 2 x 2 cells of it are all its own (48 px at 16x on a 320 px phone)
    const has = new Array(lay.n).fill(false), W = lay.cols;
    for (let y = 0; y + 1 < p.h; y++) for (let x = 0; x + 1 < W; x++) {
      const g = lay.grid[y * W + x];
      if (g >= 0 && lay.grid[y * W + x + 1] === g && lay.grid[(y + 1) * W + x] === g && lay.grid[(y + 1) * W + x + 1] === g) has[g] = true;
    }
    assert.ok(2 * u * z >= 44, p.id + ': 2 cells are 44 px or more at the most zoom');
    if (p.shapes.length > 500) has.forEach((f, i) => assert.ok(f, p.id + ' spot ' + i + ': a 2 x 2 block fits inside it'));   // the 500+ pictures
  });
  PICS.filter((p) => p.shapes.length <= 200).forEach((p) => assert.equal(p.zoom, undefined, p.id + ' keeps the 10x zoom'));
});

test('piptints: layout helpers (scanline paint, top shape wins, path text)', () => {
  const pic = { id: 't', w: 20, h: 20, colors: ['#ffffff', '#000000'], shapes: [[0, PT.S.rect(0, 0, 20, 20)], [1, PT.S.rect(5, 5, 15, 15)]] };
  const lay = PT.layout(pic, 1);
  assert.deepEqual(lay.area, [300, 100]);
  assert.equal(PT.at(lay, 2, 2), 0);
  assert.equal(PT.at(lay, 10, 10), 1);
  assert.equal(PT.at(lay, -1, 3), -1);
  assert.ok(Math.abs(lay.lx[1] - 10) <= 1 && Math.abs(lay.ly[1] - 10) <= 1, 'number at the middle of the square');
  assert.equal(PT.path([[0, 0], [1.26, 0], [1, 2]]), 'M0 0L1.3 0L1 2Z');
  const tiny = { id: 'u', w: 20, h: 20, colors: ['#ffffff', '#000000'], shapes: [[0, PT.S.rect(0, 0, 20, 20)], [1, PT.S.rect(5, 5, 6, 6)], [0, PT.S.rect(4, 4, 8, 8)]] };
  const tl = PT.layout(tiny, 1);
  assert.deepEqual(tl.free, [false, true, false], 'a covered spot is free');
  assert.equal(PT.newGame(tiny, tl).filled[1], 1, 'free spots start filled');
});

test('piptints: fill only with the matching number; left, next number, progress, done', () => {
  const p = PICS[0], lay = layOf(p), st = PT.newGame(p, lay);
  assert.equal(PT.progress(st), 0);
  assert.equal(PT.fill(p, st, 0, 2), 'wrong', 'the sky is number 1');
  assert.equal(st.filled[0], 0);
  assert.equal(PT.fill(p, st, 0, 1), 'fill');
  assert.equal(PT.fill(p, st, 0, 1), 'already');
  assert.equal(PT.fill(p, st, 99, 1), 'none');
  assert.equal(PT.left(p, st, 1), 0);
  assert.equal(PT.total(p, 2), 6, 'six cloud puffs');
  assert.equal(PT.nextNum(p, st, 1), 2);
  for (let i = 0; i < st.n; i++) PT.fill(p, st, i, PT.num(p, i));
  assert.equal(PT.done(st), true);
  assert.equal(PT.progress(st), 1);
  assert.equal(PT.nextNum(p, st, 1), 0);
  assert.equal(st.order.length, st.n);
});

test('piptints: hint = smallest spot left of the number, else of any number', () => {
  const p = PICS[4], lay = layOf(p), st = PT.newGame(p, lay);
  const r = PT.hint(p, lay, st, 17);
  assert.equal(PT.num(p, r), 17);
  for (let i = 0; i < st.n; i++) if (PT.num(p, i) === 17) assert.ok(lay.area[i] >= lay.area[r]);
  for (let i = 0; i < st.n; i++) if (PT.num(p, i) === 17) PT.fill(p, st, i, 17);
  const r2 = PT.hint(p, lay, st, 17);
  assert.notEqual(PT.num(p, r2), 17);
  for (let i = 0; i < st.n; i++) PT.fill(p, st, i, PT.num(p, i));
  assert.equal(PT.hint(p, lay, st, 1), -1);
});

test('piptints: save and load keep the fill order, drop bad entries, and refuse another picture', () => {
  const p = PICS[2], lay = layOf(p), st = PT.newGame(p, lay);
  [5, 0, 30].forEach((r) => PT.fill(p, st, r, PT.num(p, r)));
  st.hints = 2; st.ms = 12345.6;
  const s = JSON.parse(JSON.stringify(PT.encode(st)));
  assert.deepEqual(s, { id: 'cat', o: [5, 0, 30], h: 2, ms: 12346 });
  const back = PT.decode(p, lay, s);
  assert.deepEqual(back.order, [5, 0, 30]);
  assert.deepEqual(back.filled, st.filled);
  assert.equal(back.hints, 2);
  const bad = PT.decode(p, lay, { id: 'cat', o: [5, 5, -1, 1.5, 999, 'x', 7], h: -3, ms: 'x' });
  assert.deepEqual(bad.order, [5, 7]);
  assert.equal(bad.hints, 0); assert.equal(bad.ms, 0);
  assert.equal(PT.decode(p, lay, { id: 'apple', o: [] }), null);
  assert.equal(PT.decode(p, lay, null), null);
});

test('piptints: layout is quick (old phones lay out a picture on open)', () => {
  const t0 = Date.now();
  PICS.forEach((p) => PT.layout(p, 1));
  assert.ok(Date.now() - t0 < 1500, 'all thirteen in under 1.5 s in node');
});
