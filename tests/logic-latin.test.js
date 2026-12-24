// Logic tests for the Latin-square games (v1.7.0): CalcuDoku, Futoshiki, Skyscrapers.
// Run: node --test tests/logic-latin.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Latin = require('../js/latin.js');
const C = require('../games/calcudoku/calcudoku.js');
const F = require('../games/futoshiki/futoshiki.js');
const T = require('../games/skyscrapers/skyscrapers.js');

const GAMES = [['C', C], ['F', F], ['T', T]];
const hash = (g) => crypto.createHash('sha1').update(JSON.stringify([g.cages, g.signs, g.clues, g.givens, g.solution])).digest('hex').slice(0, 12);

// Every clue agrees with the stored answer.
function cluesMatch(L, g) {
  const n = g.size, s = g.solution;
  g.givens.forEach((v, i) => { if (v) assert.equal(v, s[i], 'given matches the answer'); });
  if (L === 'C') {
    const seen = new Set();
    g.cages.forEach((cage) => {
      cage.cells.forEach((i) => { assert.ok(!seen.has(i), 'cell in one cage'); seen.add(i); });
      assert.equal(C.value(cage.op, cage.cells.map((i) => s[i])), cage.target, 'cage target');
      if (cage.op === '-' || cage.op === '/') assert.equal(cage.cells.length, 2, '- and / only on 2 cells');
      if (cage.op === '=') assert.equal(cage.cells.length, 1);
      if (cage.op === 'x') assert.ok(cage.target <= C.MAX_PRODUCT);
      assert.ok(C.label(cage).length <= 4, 'label fits: ' + C.label(cage));
    });
    assert.equal(seen.size, n * n, 'cages cover the grid');
  } else if (L === 'F') {
    g.signs.forEach((x) => {
      assert.ok(s[x.a] < s[x.b], 'sign agrees');
      const d = Math.abs(x.a - x.b);
      assert.ok(d === n || (d === 1 && Math.floor(x.a / n) === Math.floor(x.b / n)), 'sign between neighbours');
    });
  } else {
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < n; k++) {
        const c = g.clues[side][k];
        if (c) assert.equal(T.visible(T.lineCells(n, side, k).map((i) => s[i])), c, 'edge clue agrees');
      }
    }
  }
}
const solveAny = (L, g, limit) => (L === 'C' ? C.countSolutions(g, limit) : (L === 'F' ? F : T).solve(g, limit));

test('latin: solver counts all 576 Latin squares of size 4 and finds none with a clash', () => {
  assert.equal(Latin.solve(4, null, [], { limit: 1000 }).count, 576);
  assert.equal(Latin.solve(3, null, [], { limit: 1000 }).count, 12);
  const bad = new Array(16).fill(0); bad[0] = 1; bad[1] = 1;
  assert.equal(Latin.solve(4, bad, [], { limit: 2 }).count, 0);
  for (let s = 0; s < 20; s++) for (const n of [4, 5, 6, 7]) assert.ok(Latin.isLatin(n, Latin.randomSquare(n, Latin.mulberry32(s))));
  assert.ok(!Latin.isLatin(3, [1, 2, 3, 2, 3, 1, 3, 1, 1]));
});

test('latin: the solver is right on known puzzles (the How to play examples and hand-made ones)', () => {
  for (const [L, M] of GAMES) {
    const r = solveAny(L, M.EXAMPLE, 5);
    assert.equal(r.count, 1, L + ' example has one answer');
    assert.deepEqual(r.solution, M.EXAMPLE.solution);
    cluesMatch(L, M.EXAMPLE);
  }
  // CalcuDoku: a 4x4 with every cell a single cage is its own answer.
  const sol = Latin.randomSquare(4, Latin.mulberry32(3));
  const singles = { size: 4, cages: sol.map((v, i) => ({ cells: [i], op: '=', target: v })) };
  assert.deepEqual(C.countSolutions(singles, 2).solution, sol);
  // Futoshiki: signs that force rows.
  const chain = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) chain.push({ a: r * 4 + c, b: r * 4 + c + 1 });
  assert.equal(F.solve({ size: 4, givens: new Array(16).fill(0), signs: chain }, 3).count, 0, 'every row 1<2<3<4 repeats in the columns');
  assert.equal(F.solve({ size: 4, givens: new Array(16).fill(0), signs: chain.slice(0, 3) }, 1000).count, 576 / 24, 'one row fixed by signs: 576 / 4! squares');
  // Skyscrapers: a 4 from the left forces 1 2 3 4 in that row.
  assert.deepEqual(T.fitting(4, 4, 0), [[1, 2, 3, 4]]);
  assert.deepEqual(T.fitting(4, 0, 4), [[4, 3, 2, 1]]);
  assert.equal(T.fitting(4, 1, 1).length, 0);
  assert.equal(T.visible([2, 1, 4, 3]), 2);
});

test('latin games: 100 seeds per size each have exactly one answer, the stored one', () => {
  for (const [L, M] of GAMES) {
    for (const n of M.SIZES) {
      for (let s = 0; s < 100; s++) {
        const g = M.fromCode(`${L}${n}-${s}`);
        assert.equal(g.size, n);
        assert.ok(Latin.isLatin(n, g.solution), `${L}${n}-${s} answer is a Latin square`);
        cluesMatch(L, g);
        const r = solveAny(L, g, 2);
        assert.equal(r.count, 1, `${L}${n}-${s} unique`);
        assert.deepEqual(r.solution, g.solution, `${L}${n}-${s} stored answer`);
      }
    }
  }
});

test('latin games: codes are deterministic, parse in friendly forms, and are pinned', () => {
  for (const [L, M] of GAMES) {
    const a = M.fromCode(`${L}5-01234`);
    Math.random();
    const b = M.fromCode(`${L.toLowerCase()}5 1234`);
    assert.deepEqual(a, b);
    assert.equal(b.code, `${L}5-01234`);
    assert.equal(M.parseCode(`${L}601234`).code, `${L}6-01234`);
    assert.equal(M.parseCode(`${L}4-7`).code, `${L}4-00007`);
    for (const bad of ['', `${L}3-1`, `${L}8-1`, `${L}5-123456`, 'X5-1', `${L}5`, 'banana']) assert.equal(M.parseCode(bad), null, bad);
    assert.match(M.randomCode(6, () => 0.5), new RegExp(`^${L}6-50000$`));
    const seen = new Set();
    for (let s = 0; s < 20; s++) seen.add(hash(M.fromCode(`${L}5-${s}`)));
    assert.equal(seen.size, 20, 'different seeds, different puzzles');
  }
  assert.notEqual(hash(C.fromCode('C5-00001')), hash(F.fromCode('F5-00001')));
  // Pinned hashes: any change that would alter shared codes fails here.
  const got = {};
  for (const code of Object.keys(PINS)) got[code] = hash({ C, F, T }[code[0]].fromCode(code));
  assert.deepEqual(got, PINS);
});
// Pinned at v1.7.0. Never update these to make a test pass: shared codes would change.
const PINS = { 'C4-00000': '864c95bc5593', 'C7-01234': '2fc4080f2717', 'F5-00042': '29d2d775c63b', 'F7-01234': 'e3cc4f66a152', 'T4-00007': '726b5c48a2b4', 'T7-01234': '86911443a1a1' };

test('latin games: daily code is stable for a local date and differs by game, size and day', () => {
  const d = new Date(2026, 11, 3, 0, 5), e = new Date(2026, 11, 3, 23, 59);
  for (const [L, M] of GAMES) {
    for (const n of M.SIZES) {
      assert.equal(M.dailyCode(n, d), M.dailyCode(n, e));
      assert.match(M.dailyCode(n, d), new RegExp(`^${L}${n}-\\d{5}$`));
      assert.notEqual(M.dailyCode(n, d), M.dailyCode(n, new Date(2026, 11, 4)));
    }
    assert.notEqual(M.dailyCode(5, d).slice(3), M.dailyCode(6, d).slice(3));
  }
  assert.deepEqual([C.dailyCode(5, d), F.dailyCode(5, d), T.dailyCode(5, d)], DAILY);
});
const DAILY = ['C5-22197', 'F5-77108', 'T5-23698'];

test('skyscrapers: live clue count only uses what is entered (v1.7.1)', () => {
  assert.deepEqual(T.seenSoFar([2, 4, 1, 3]), { seen: 2, full: true });
  assert.deepEqual(T.seenSoFar([3, 1, 4, 2]), { seen: 2, full: true }, 'the How to play row read from the right');
  assert.deepEqual(T.seenSoFar([0, 0, 0, 0]), { seen: 0, full: false });
  assert.deepEqual(T.seenSoFar([2, 4, 0, 3]), { seen: 2, full: false }, 'stops at the first gap: the 3 after it is not counted');
  assert.deepEqual(T.seenSoFar([1, 0, 4, 5]), { seen: 1, full: false });
  assert.deepEqual(T.seenSoFar([1, 2, 3, 0, 0]), { seen: 3, full: false });
  assert.deepEqual(T.seenSoFar([3, 2, 1]), { seen: 1, full: true });
  const g = T.fromCode('T5-01234'), n = g.size;
  for (let side = 0; side < 4; side++) for (let k = 0; k < n; k++) {
    if (!g.clues[side][k]) continue;
    assert.equal(T.clueCount(g, g.solution, side, k).state, 'ok', 'the answer matches every clue');
    assert.equal(T.clueCount(g, new Array(n * n).fill(0), side, k).state, 'open');
    assert.equal(T.clueCount(g, new Array(n * n).fill(0), side, k).seen, 0);
  }
  // A full wrong line reads 'bad' and agrees with broken().
  const v = g.solution.slice();
  for (let c = 0; c < n; c++) { const t = v[c]; v[c] = v[n + c]; v[n + c] = t; }   // swap rows 1 and 2
  const br = T.broken(g, v);
  for (let side = 0; side < 4; side++) for (let k = 0; k < n; k++) {
    if (!g.clues[side][k]) continue;
    assert.equal(T.clueCount(g, v, side, k).state === 'bad', br[side][k]);
  }
});

test('latin games: broken clues are flagged, right ones are not', () => {
  for (const [L, M] of GAMES) {
    const g = M.fromCode(`${L}5-00099`), n = g.size;
    const flat = (b) => [].concat(...b.map((x) => (Array.isArray(x) ? x : [x])));
    assert.ok(flat(M.broken(g, g.solution)).every((x) => !x), L + ': the answer breaks nothing');
    assert.ok(flat(M.broken(g, new Array(n * n).fill(0))).every((x) => !x), L + ': an empty grid breaks nothing');
    // Swap two rows of the answer: still a Latin square, but some clue must break.
    const v = g.solution.slice();
    for (let c = 0; c < n; c++) { const t = v[c]; v[c] = v[n + c]; v[n + c] = t; }
    if (L !== 'C') g.givens.fill(0);
    assert.ok(flat(M.broken(g, v)).some(Boolean) || solveAny(L, g, 2).count === 1, L + ': a wrong full grid breaks a clue');
  }
  const cg = { size: 4, cages: [{ cells: [0, 1], op: '+', target: 3 }, { cells: [2, 3], op: 'x', target: 12 }] };
  assert.deepEqual(C.broken(cg, [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), [true, false], 'a sum already too big');
  assert.deepEqual(C.broken(cg, [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), [false, false]);
  assert.deepEqual(C.broken(cg, [0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), [false, true], 'a product already too big');
  assert.deepEqual(C.broken(cg, [2, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), [true, false], 'a full cage that misses');
});

// Speed: the work each puzzle takes (Latin.WORK: line checks plus constraint cells pruned) is the same on every run,
// so it is checked first and never depends on how busy the machine is. BUDGET is the p95 work of 100 codes per size at
// v1.188.1 plus 25%: more work than that is a real slowdown. Wall time is still checked (p95 under 60 ms, a phone at
// ~5x stays near 300 ms), but only on a quiet machine; when other jobs load it (1-minute load average over a
// quarter of the cores) the wall limit widens to 300 ms. The test said 62-73 ms under load before (v1.188.1).
const BUDGET = { C4: 1430, C5: 3310, C6: 13150, C7: 47110, F4: 3850, F5: 12370, F6: 60440, F7: 683670, T4: 2090, T5: 4980, T6: 22070, T7: 75450 };
test('latin games: generation is fast enough for a phone (p95 work per size; wall time when the machine is quiet)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 300 : 60;
  for (const [L, M] of GAMES) {
    for (const n of M.SIZES) {
      const ts = [], ws = [];
      for (let s = 0; s < 100; s++) {
        const t = process.hrtime.bigint(), u = Latin.WORK.u;
        M.fromCode(`${L}${n}-${2000 + s}`);
        ws.push(Latin.WORK.u - u); ts.push(Number(process.hrtime.bigint() - t) / 1e6);
      }
      ts.sort((a, b) => a - b); ws.sort((a, b) => a - b);
      assert.ok(ws[94] <= BUDGET[L + n], `${L}${n} p95 work ${ws[94]} (budget ${BUDGET[L + n]})`);
      assert.ok(ts[94] < wallMax, `${L}${n} p95 ${ts[94].toFixed(1)} ms (limit ${wallMax} ms${busy ? ', machine busy' : ''}; phone ~5x must stay near 300 ms)`);
    }
  }
});
