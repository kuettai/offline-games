// Logic tests for Tiptoe Field. Run: node --test tests/logic-tiptoe.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const T = require('../games/tiptoe/tiptoe.js');

const SHAPES = [['sq', false], ['hex', true]];
const LEVELS = ['E', 'M', 'H'];
// Pinned boards (start cell + a hash of the hazards). Do not update them without a MAJOR bump.
const PINS = ['WE-00001:59:d0c464b1ac', 'WM-00002:78:1d52694548', 'WH-00003:76:fa1a69fc53',
  'WE6-00004:37:a23ca79c99', 'WM6-00005:62:763ab47a16', 'WH6-00006:178:4752e12355'];
const hash = (a) => crypto.createHash('sha256').update(a.join('')).digest('hex').slice(0, 10);

test('tiptoe: square cells have 8 neighbours, edges and corners fewer', () => {
  const nb = T.allNeighbours(5, 4, false);
  assert.deepEqual(nb[0].sort((a, b) => a - b), [1, 5, 6]);
  assert.equal(nb[6].length, 8);
  assert.equal(nb[19].length, 3);
  assert.deepEqual(nb[7].sort((a, b) => a - b), [1, 2, 3, 6, 8, 11, 12, 13]);
});

test('tiptoe: hex cells have 6 neighbours (odd rows shifted right), and touching is both ways', () => {
  const w = 5, h = 5, nb = T.allNeighbours(w, h, true);
  // Even row 2, column 2 (index 12): up-left, up, left, right, down-left, down.
  assert.deepEqual(nb[12].sort((a, b) => a - b), [6, 7, 11, 13, 16, 17]);
  // Odd row 1, column 2 (index 7): up, up-right, left, right, down, down-right.
  assert.deepEqual(nb[7].sort((a, b) => a - b), [2, 3, 6, 8, 12, 13]);
  assert.deepEqual(nb[0].sort((a, b) => a - b), [1, 5]);
  for (const hex of [false, true]) {
    const all = T.allNeighbours(9, 7, hex);
    all.forEach((list, i) => {
      assert.ok(list.length <= (hex ? 6 : 8));
      assert.equal(new Set(list).size, list.length);
      list.forEach((j) => assert.ok(all[j].includes(i), `${hex ? 'hex' : 'sq'} ${i}-${j} both ways`));
    });
  }
  // An inner hex cell has exactly 6.
  assert.equal(T.allNeighbours(9, 7, true)[3 * 9 + 4].length, 6);
});

test('tiptoe: the solver never opens a hazard and only flags real hazards (random boards, guesses allowed)', () => {
  const rnd = T.mulberry32(7);
  let solved = 0;
  for (let t = 0; t < 600; t++) {
    const hex = t % 2 === 1, w = 5 + Math.floor(rnd() * 6), h = 5 + Math.floor(rnd() * 6), N = w * h;
    const nb = T.allNeighbours(w, h, hex);
    const start = Math.floor(rnd() * N), keep = new Set([start, ...nb[start]]);
    const mines = new Array(N).fill(0);
    const n = Math.floor(N * (0.1 + rnd() * 0.15));
    let placed = 0;
    while (placed < n) { const i = Math.floor(rnd() * N); if (!keep.has(i) && !mines[i]) { mines[i] = 1; placed++; } }
    const r = T.solve(mines, w, h, hex, start, nb);   // throws if it opens a hazard
    for (let i = 0; i < N; i++) {
      if (r.known[i] === 2) assert.equal(mines[i], 1, `cell ${i} flagged but safe`);
      if (r.known[i] === 1) assert.equal(mines[i], 0);
    }
    if (r.solved) solved++;
  }
  assert.ok(solved > 100 && solved < 600, 'some boards need a guess, many do not: ' + solved);
});

// Brute force: a cell may be opened when it is safe in EVERY placement of the hazards
// that fits all the open numbers and the total count. No guess ever.
function bruteSolve(mines, w, h, hex, start) {
  const nb = T.allNeighbours(w, h, hex), N = w * h, total = mines.reduce((a, x) => a + x, 0);
  const num = T.counts(mines, nb), open = new Array(N).fill(0);
  const flood = (s) => { const st = [s]; while (st.length) { const x = st.pop(); if (open[x]) continue; open[x] = 1; if (!num[x]) nb[x].forEach((y) => { if (!open[y]) st.push(y); }); } };
  flood(start);
  for (;;) {
    const hid = []; for (let i = 0; i < N; i++) if (!open[i]) hid.push(i);
    if (hid.length === total) return true;
    const everMine = new Array(N).fill(false), guess = new Array(N).fill(0);
    const fits = () => { for (let i = 0; i < N; i++) if (open[i]) { let k = 0; nb[i].forEach((y) => { k += guess[y]; }); if (k !== num[i]) return false; } return true; };
    const go = (j, left) => {
      if (left === 0) { if (fits()) hid.forEach((x) => { if (guess[x]) everMine[x] = true; }); return; }
      if (hid.length - j < left) return;
      guess[hid[j]] = 1; go(j + 1, left - 1); guess[hid[j]] = 0; go(j + 1, left);
    };
    go(0, total);
    const safe = hid.filter((x) => !everMine[x]);
    if (!safe.length) return false;
    safe.forEach(flood);
  }
}

test('tiptoe: the solver says no-guess only when brute force agrees (small boards)', () => {
  const rnd = T.mulberry32(99);
  let agree = 0, both = 0;
  for (let t = 0; t < 300; t++) {
    const hex = t % 2 === 1, w = 5, h = 4 + (t % 2), N = w * h, nb = T.allNeighbours(w, h, hex);
    const start = Math.floor(rnd() * N), keep = new Set([start, ...nb[start]]), mines = new Array(N).fill(0);
    let placed = 0; const n = 3 + Math.floor(rnd() * 3);
    while (placed < n) { const i = Math.floor(rnd() * N); if (!keep.has(i) && !mines[i]) { mines[i] = 1; placed++; } }
    const s = T.solve(mines, w, h, hex, start).solved, bf = bruteSolve(mines, w, h, hex, start);
    if (s) assert.ok(bf, 'solver solved a board that needs a guess (t=' + t + ')');
    if (s === bf) agree++;
    if (s && bf) both++;
  }
  assert.ok(both > 30, 'enough solvable boards: ' + both);
  assert.equal(agree, 300, 'the solver finds every board brute force can solve');
});

test('tiptoe: a stuck board is really stuck (two cells, one hazard, nothing to tell them apart)', () => {
  //  . . ?     row 0
  //  . . ?     row 1   one hazard in column 2: the numbers in column 1 are the same either way.
  const mines = [0, 0, 1, 0, 0, 0];
  const r = T.solve(mines, 3, 2, false, 0);
  assert.equal(r.solved, false);
  assert.equal(r.known[2], 0); assert.equal(r.known[5], 0);
});

for (const [shape, hex] of SHAPES) {
  for (const lv of LEVELS) {
    test(`tiptoe: ${shape} ${lv}: 120 seeds are no-guess, start is a 0, right size and count`, () => {
      const L = T.LEVELS[shape][lv];
      for (let k = 0; k < 120; k++) {
        const seed = (k * 7919 + 13) % T.MAX_SEED;
        const b = T.fromCode(T.formatCode(lv, hex, seed));
        assert.equal(b.w, L.w); assert.equal(b.h, L.h);
        assert.equal(b.mines.length, L.w * L.h);
        assert.equal(b.mines.reduce((a, x) => a + x, 0), L.n);
        assert.equal(b.mines[b.start], 0);
        assert.equal(b.nums[b.start], 0, 'the start cell touches no hazard');
        const r = T.solve(b.mines, b.w, b.h, hex, b.start);
        assert.ok(r.solved, `${b.code} solves by logic from the start`);
        // First tap: safe and opens an area.
        const cells = new Array(b.w * b.h).fill(0);
        const o = T.openCell(b, cells, b.start);
        assert.equal(o.boom, undefined);
        assert.ok(o.opened.length >= 1 + b.nb[b.start].length, 'opens the start and all around it');
      }
    });
  }
}

test('tiptoe: fit 320 px with no pan (cells at least 22 px across 312 px)', () => {
  for (const [shape, hex] of SHAPES) {
    for (const lv of LEVELS) {
      const L = T.LEVELS[shape][lv];
      const cell = 312 / (hex ? L.w + 0.5 : L.w);
      assert.ok(cell >= 22, `${shape} ${lv}: ${cell.toFixed(1)} px`);
      assert.ok(L.n / (L.w * L.h) <= 0.21, 'density at most 21%');
    }
  }
});

test('tiptoe: codes parse, format and pin the same boards', () => {
  assert.deepEqual(T.parseCode('we-1234'), { level: 'E', hex: false, shape: 'sq', seed: 1234, code: 'WE-01234' });
  assert.equal(T.parseCode('WH6-00042').code, 'WH6-00042');
  assert.equal(T.parseCode(' w m 6 7 ').code, 'WM6-00007');
  assert.equal(T.parseCode('WM#99999').code, 'WM-99999');
  for (const bad of ['', 'WX-1', 'W-123', 'WE-123456', 'NE-1', 'WE7-1', null]) assert.equal(T.parseCode(bad), null, String(bad));
  // Same code, same board (a fresh make, not the cache).
  const a = T.make('sq', 'H', 4242), b = T.make('sq', 'H', 4242), c = T.make('sq', 'H', 4243);
  assert.deepEqual(a.mines, b.mines); assert.equal(a.start, b.start);
  assert.notDeepEqual(a.mines, c.mines);
  assert.notDeepEqual(T.make('hex', 'H', 4242).mines.slice(0, 50), a.mines.slice(0, 50));
  // Pinned: changing the generator or the solver would change shared codes.
  const pins = ['WE-00001', 'WM-00002', 'WH-00003', 'WE6-00004', 'WM6-00005', 'WH6-00006']
    .map((code) => { const x = T.fromCode(code); return code + ':' + x.start + ':' + hash(x.mines); });
  assert.deepEqual(pins, PINS);
});

test('tiptoe: daily is the same all day, changes by day, level and shape', () => {
  const d1 = new Date(2026, 11, 8, 7), d2 = new Date(2026, 11, 8, 23), d3 = new Date(2026, 11, 9, 7);
  assert.equal(T.dailyCode('E', false, d1), T.dailyCode('E', false, d2));
  assert.notEqual(T.dailyCode('E', false, d1), T.dailyCode('E', false, d3));
  assert.notEqual(T.dailyCode('E', false, d1), T.dailyCode('M', false, d1));
  assert.match(T.dailyCode('H', true, d1), /^WH6-\d{5}$/);
  assert.equal(T.dateKey(d1), '20261208');
});

test('tiptoe: play: open, flood, chord, win, and a saved game loads back the same', () => {
  const b = T.fromCode('WE-00077');
  const cells = new Array(b.w * b.h).fill(0);
  T.openCell(b, cells, b.start);
  assert.ok(cells.filter((v) => v === 1).length > 1);
  // Flag every hazard next to some open number, then chord it.
  const num = b.nb.findIndex((l, i) => cells[i] === 1 && b.nums[i] > 0 && l.some((x) => cells[x] === 0 && !b.mines[x]));
  if (num >= 0) {
    b.nb[num].forEach((x) => { if (b.mines[x]) cells[x] = 2; });
    const before = cells.filter((v) => v === 1).length;
    const r = T.chord(b, cells, num);
    assert.equal(r.boom, undefined);
    assert.ok(cells.filter((v) => v === 1).length > before);
  }
  // A wrong flag makes the chord hit a hazard.
  const c2 = new Array(b.w * b.h).fill(0);
  T.openCell(b, c2, b.start);
  const one = b.nb.findIndex((l, i) => c2[i] === 1 && b.nums[i] === 1 && l.filter((x) => c2[x] === 0).length >= 2);
  if (one >= 0) {
    const wrong = b.nb[one].find((x) => c2[x] === 0 && !b.mines[x]);
    c2[wrong] = 2;
    assert.notEqual(T.chord(b, c2, one).boom, undefined);
  }
  // Open every safe cell: won. Opening a hazard: boom.
  const c3 = new Array(b.w * b.h).fill(0);
  assert.equal(T.isWon(b, c3), false);
  for (let i = 0; i < c3.length; i++) if (!b.mines[i]) T.openCell(b, c3, i);
  assert.equal(T.isWon(b, c3), true);
  assert.equal(T.openCell(b, new Array(c3.length).fill(0), b.mines.indexOf(1)).boom, b.mines.indexOf(1));
  // Save and load: the save holds the code and the cells; the code makes the same board again.
  const saved = JSON.parse(JSON.stringify({ code: b.code, cells: cells, elapsed: 1234, moves: 3, over: null }));
  const again = T.make(b.shape, b.level, T.parseCode(saved.code).seed);
  assert.deepEqual(again.mines, b.mines);
  assert.deepEqual(saved.cells, cells);
});

test('tiptoe: making a Hard board is quick (p95 under 60 ms here)', () => {
  for (const [shape] of SHAPES) {
    const ms = [];
    for (let k = 0; k < 60; k++) {
      const t0 = process.hrtime.bigint();
      T.make(shape, 'H', 50000 + k);
      ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    ms.sort((a, b) => a - b);
    assert.ok(ms[Math.floor(ms.length * 0.95)] < 60, shape + ' p95 ' + ms[Math.floor(ms.length * 0.95)].toFixed(1) + ' ms');
  }
});
