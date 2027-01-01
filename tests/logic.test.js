// Game logic tests. Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const Sudoku = require('../games/sudoku/sudoku.js');
const G = require('../games/2048/game2048.js');

// ---------- Sudoku ----------
test('sudoku: generated puzzles have exactly one solution, matching the stored one', () => {
  for (const diff of ['easy', 'medium', 'hard']) {
    for (let seed = 1; seed <= 30; seed++) {
      const g = Sudoku.generate(diff, Sudoku.mulberry32(seed * 7919 + diff.length));
      assert.ok(Sudoku.isValidSolution(g.solution), 'solution is a valid grid');
      assert.equal(Sudoku.countSolutions(g.puzzle, 2), 1, `${diff} seed ${seed} unique`);
      const solved = Sudoku.solve(g.puzzle).solution;
      assert.deepEqual(solved, g.solution);
      g.puzzle.forEach((v, i) => { if (v) assert.equal(v, g.solution[i]); });
      assert.equal(g.puzzle.filter(Boolean).length, g.clues);
    }
  }
});

test('sudoku: difficulty changes the number of givens', () => {
  const avg = (d) => {
    let s = 0;
    for (let i = 0; i < 10; i++) s += Sudoku.generate(d, Sudoku.mulberry32(100 + i)).clues;
    return s / 10;
  };
  const e = avg('easy'), m = avg('medium'), h = avg('hard');
  assert.ok(e > m && m > h, `easy ${e} > medium ${m} > hard ${h}`);
  assert.ok(h <= 30);
});

test('sudoku: counter detects multiple and zero solutions', () => {
  assert.equal(Sudoku.countSolutions(new Array(81).fill(0), 2), 2);
  const bad = new Array(81).fill(0);
  bad[0] = 5; bad[1] = 5;
  assert.equal(Sudoku.countSolutions(bad, 2), 0);
});

test('sudoku: solves a known hard puzzle', () => {
  const p = '800000000003600000070090200050007000000045700000100030001000068008500010090000400'
    .split('').map(Number);
  const r = Sudoku.solve(p, { limit: 2 });
  assert.equal(r.count, 1);
  assert.equal(r.solution.join(''),
    '812753649943682175675491283154237896369845721287169534521974368438526917796318452');
});

// ---------- Sudoku puzzle codes ----------
const PINNED_M48213 = '602000000800060502051000000138290000000018000047006000905073081003009605080005039';
const PINNED_DAILY_E_20261201 = 'E-74942';
const CODES = ['E-00000', 'E-00001', 'E-48213', 'E-99999', 'M-00001', 'M-48213', 'M-71234', 'M-99999',
  'H-00001', 'H-00042', 'H-48213', 'H-99999'];

test('sudoku codes: same code gives the identical puzzle on repeated runs', () => {
  for (const code of CODES) {
    const a = Sudoku.fromCode(code);
    for (let run = 0; run < 3; run++) {
      // Interleave other generation and Math.random use: must not leak into the code's puzzle.
      Sudoku.generate('medium');
      const b = Sudoku.fromCode(code);
      assert.equal(b.puzzle.join(''), a.puzzle.join(''), code + ' puzzle repeatable');
      assert.equal(b.solution.join(''), a.solution.join(''), code + ' solution repeatable');
    }
    assert.equal(a.code, code);
  }
  // Pinned output: catches any change that would break codes already shared.
  assert.equal(Sudoku.fromCode('M-48213').puzzle.join(''), PINNED_M48213);
});

test('sudoku codes: different seeds and levels give different puzzles', () => {
  for (const d of ['E', 'M', 'H']) {
    const seen = new Set();
    for (let s = 0; s < 15; s++) seen.add(Sudoku.fromCode(`${d}-${s}`).puzzle.join(''));
    assert.equal(seen.size, 15, d + ': 15 seeds give 15 different puzzles');
  }
  const e = Sudoku.fromCode('E-12345').solution.join('');
  const m = Sudoku.fromCode('M-12345').solution.join('');
  assert.notEqual(e, m, 'same number on another level is another grid');
});

test('sudoku codes: every coded puzzle has exactly one solution and the right level', () => {
  const givens = { E: 40, M: 32 };
  for (const d of ['E', 'M', 'H']) {
    for (let s = 0; s < 20; s++) {
      const g = Sudoku.fromCode(`${d}-${s * 4999}`);
      assert.equal(Sudoku.countSolutions(g.puzzle, 2), 1, g.code + ' unique');
      assert.deepEqual(Sudoku.solve(g.puzzle).solution, g.solution);
      if (givens[d]) assert.equal(g.clues, givens[d], g.code + ' givens');
      else assert.ok(g.clues >= 24 && g.clues <= 30, g.code + ' hard givens ' + g.clues);
    }
  }
});

test('sudoku codes: parsing and formatting', () => {
  assert.deepEqual(Sudoku.parseCode('M-48213'), { difficulty: 'medium', seed: 48213, code: 'M-48213' });
  assert.equal(Sudoku.parseCode(' m 48213 ').code, 'M-48213');
  assert.equal(Sudoku.parseCode('h7').code, 'H-00007');
  assert.equal(Sudoku.parseCode('E#00042').code, 'E-00042');
  for (const bad of ['', 'Q-123', 'M-', 'M-123456', 'M--1', '48213', 'M-12a', null, undefined]) {
    assert.equal(Sudoku.parseCode(bad), null, 'invalid: ' + bad);
    assert.equal(Sudoku.fromCode(bad), null);
  }
  assert.match(Sudoku.randomCode('hard'), /^H-\d{5}$/);
  assert.equal(Sudoku.randomCode('easy', () => 0.999999), 'E-99999');
});

test('sudoku daily: seed is stable for a date and changes by day and level', () => {
  const d1 = new Date(2026, 11, 1, 0, 5);
  const d1late = new Date(2026, 11, 1, 23, 55);
  const d2 = new Date(2026, 11, 2, 9, 0);
  assert.equal(Sudoku.dateKey(d1), '20261201');
  for (const lvl of ['easy', 'medium', 'hard']) {
    const c = Sudoku.dailyCode(lvl, d1);
    assert.equal(Sudoku.dailyCode(lvl, d1late), c, lvl + ' same all day');
    assert.equal(Sudoku.dailyCode(lvl, new Date(d1.getTime())), c);
    assert.notEqual(Sudoku.dailyCode(lvl, d2), c, lvl + ' changes next day');
    assert.equal(Sudoku.parseCode(c).difficulty, lvl);
  }
  assert.equal(Sudoku.dailyCode('easy', d1), PINNED_DAILY_E_20261201);
  const ms = new Set(['easy', 'medium', 'hard'].map((l) => Sudoku.dailyCode(l, d1).slice(2)));
  assert.equal(ms.size, 3, 'levels get different daily seeds');
});

// ---------- Sudoku list levels (K, X, S, Z) ----------
const fs = require('node:fs');
const path = require('node:path');
for (const n of ['hard', 'expert', 'master', 'extreme']) require(`../games/sudoku/lists/${n}.js`);
const Grader = require('../tools/sudoku-lists/grader.js');  // build-time tool, not shipped
const LIST_LEVELS = { khard: ['K', 'hard'], expert: ['X', 'expert'], master: ['S', 'master'], extreme: ['Z', 'extreme'] };
const MAIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'main-codes.json'), 'utf8'));

test('sudoku lists: 300 puzzles per level, each with one solution, graded to its level', () => {
  assert.equal(Sudoku.DAILY_N, 300);
  for (const [diff, [, name]] of Object.entries(LIST_LEVELS)) {
    const list = Sudoku.list(diff);
    assert.equal(list.length, 300, name + ' length');
    assert.equal(new Set(list).size, 300, name + ' no duplicates');
    list.forEach((s, i) => {
      assert.match(s, /^[0-9]{81}$/, `${name} #${i} format`);
      const p = s.split('').map(Number);
      assert.equal(Sudoku.countSolutions(p, 2), 1, `${name} #${i} unique`);
      assert.equal(Grader.grade(p).name, name, `${name} #${i} grade`);
    });
  }
});

test('sudoku lists: list files say append-only at the top', () => {
  for (const n of ['hard', 'expert', 'master', 'extreme']) {
    const head = fs.readFileSync(path.join(__dirname, '..', 'games', 'sudoku', 'lists', n + '.js'), 'utf8').slice(0, 400);
    assert.match(head, /APPEND-ONLY: never reorder, remove or edit/);
  }
});

test('sudoku list codes: round-trip, exact puzzle, too-new and bad codes', () => {
  for (const [diff, [L]] of Object.entries(LIST_LEVELS)) {
    for (const i of [0, 1, 7, 42, 299, 412 % 300]) {
      const code = `${L}-${String(i).padStart(4, '0')}`;
      assert.equal(Sudoku.formatCode(diff, i), code);
      assert.deepEqual(Sudoku.parseCode(code), { difficulty: diff, index: i, code });
      assert.equal(Sudoku.parseCode(` ${L.toLowerCase()} ${i} `).code, code);
      assert.equal(Sudoku.parseCode(`${L}${i}`).code, code);
      const g = Sudoku.fromCode(code);
      assert.equal(g.code, code);
      assert.equal(g.difficulty, diff);
      assert.equal(g.puzzle.join(''), Sudoku.list(diff)[i]);
      assert.ok(Sudoku.isValidSolution(g.solution));
      g.puzzle.forEach((v, k) => { if (v) assert.equal(v, g.solution[k]); });
      assert.equal(Sudoku.fromCode(code).puzzle.join(''), g.puzzle.join(''), 'repeatable');
    }
    const r = Sudoku.randomCode(diff);
    assert.match(r, new RegExp(`^${L}-\\d{4}$`));
    assert.ok(!Sudoku.parseCode(r).missing);
    assert.equal(Sudoku.randomCode(diff, () => 0.999999), `${L}-0299`);
    // Past the end of this app's list: valid shape, but "update the app".
    assert.equal(Sudoku.parseCode(`${L}-0300`).missing, true);
    assert.equal(Sudoku.fromCode(`${L}-9999`), null);
    for (const bad of [`${L}-12345`, `${L}-`, `${L}--1`, `${L}-1a`]) assert.equal(Sudoku.parseCode(bad), null, bad);
  }
  assert.equal(Sudoku.fromCode('X-0412'), null, 'X-0412 needs 413+ Expert puzzles');
  assert.equal(Sudoku.parseCode('X-0412').missing, true);
});

test('sudoku: old E/M/H codes give the same puzzles as main (4778e4c)', () => {
  const entries = Object.entries(MAIN.codes);
  assert.ok(entries.length >= 15);
  for (const [code, want] of entries) {
    const g = Sudoku.fromCode(code);
    assert.equal(g.puzzle.join('') + '/' + g.solution.join(''), want, code);
    assert.equal(g.code, code);
  }
  for (const [k, want] of Object.entries(MAIN.daily)) {
    const [d, lvl] = k.split('-');
    const date = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6), 12);
    assert.equal(Sudoku.dailyCode(lvl, date), want, k);
  }
});

test('sudoku daily for list levels: same code all day, shuffled base, still one solution', () => {
  const seenCodes = new Set();
  for (let day = 0; day < 40; day++) {
    const date = new Date(2026, 11, 1 + day, 0, 5);
    const late = new Date(2026, 11, 1 + day, 23, 55);
    const key = Sudoku.dateKey(date);
    const dayNo = Math.round(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6)) / 864e5);
    for (const [diff, [L, name]] of Object.entries(LIST_LEVELS)) {
      const code = Sudoku.dailyCode(diff, date);
      assert.equal(code, `D-${key}-${L}`);
      assert.equal(Sudoku.dailyCode(diff, late), code, 'same all day');
      const c = Sudoku.parseCode(code.toLowerCase());
      assert.equal(c.code, code);
      assert.equal(c.index, dayNo % 300);
      const g = Sudoku.fromCode(code);
      const again = Sudoku.fromCode(code);
      assert.equal(again.puzzle.join(''), g.puzzle.join(''), 'everyone gets the same daily');
      assert.equal(Sudoku.countSolutions(g.puzzle, 2), 1, code + ' unique');
      assert.ok(Sudoku.isValidSolution(g.solution));
      assert.equal(g.clues, Sudoku.list(diff)[c.index].replace(/0/g, '').length, 'same clue count');
      assert.notEqual(g.puzzle.join(''), Sudoku.list(diff)[c.index], 'shuffled, not the plain list entry');
      if (day < 10) assert.equal(Grader.grade(g.puzzle).name, name, code + ' keeps its grade');
      seenCodes.add(g.puzzle.join(''));
    }
  }
  assert.equal(seenCodes.size, 160, '40 days x 4 levels, all different');
  for (const bad of ['D-20261301-X', 'D-20260230-K', 'D-2026121-X', 'D-20261201-E', 'D-20261201']) {
    assert.equal(Sudoku.parseCode(bad), null, bad);
  }
});

// ---------- 2048 ----------
const mv = (values, dir) => {
  const r = G.move(G.fromValues(values), dir);
  return { values: G.toValues(r.cells), score: r.score, moved: r.moved };
};
const row = (a) => [...a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

test('2048: basic merges to the left', () => {
  assert.deepEqual(mv(row([2, 2, 0, 0]), 'left').values.slice(0, 4), [4, 0, 0, 0]);
  assert.deepEqual(mv(row([2, 0, 0, 2]), 'left').values.slice(0, 4), [4, 0, 0, 0]);
  assert.deepEqual(mv(row([2, 2, 2, 0]), 'left').values.slice(0, 4), [4, 2, 0, 0]);
  assert.deepEqual(mv(row([2, 2, 2, 2]), 'left').values.slice(0, 4), [4, 4, 0, 0]);
  assert.deepEqual(mv(row([4, 4, 8, 8]), 'left').values.slice(0, 4), [8, 16, 0, 0]);
  assert.deepEqual(mv(row([2, 4, 8, 16]), 'left').values.slice(0, 4), [2, 4, 8, 16]);
});

test('2048: a tile merges only once per move', () => {
  // 4,4,8 must give 8,8 (not 16).
  assert.deepEqual(mv(row([4, 4, 8, 0]), 'left').values.slice(0, 4), [8, 8, 0, 0]);
  assert.deepEqual(mv(row([0, 8, 4, 4]), 'right').values.slice(0, 4), [0, 0, 8, 8]);
});

test('2048: right, up and down directions', () => {
  assert.deepEqual(mv(row([2, 2, 2, 0]), 'right').values.slice(0, 4), [0, 0, 2, 4]);
  const col = [2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0];
  const up = mv(col, 'up').values;
  assert.deepEqual([up[0], up[4], up[8], up[12]], [4, 8, 0, 0]);
  const down = mv(col, 'down').values;
  assert.deepEqual([down[0], down[4], down[8], down[12]], [0, 0, 4, 8]);
});

test('2048: score is the sum of merged tiles; no-op move is not a move', () => {
  assert.equal(mv(row([4, 4, 8, 8]), 'left').score, 24);
  const r = mv(row([2, 4, 8, 16]), 'left');
  assert.equal(r.moved, false);
  assert.equal(r.score, 0);
  assert.equal(mv(row([0, 2, 0, 0]), 'left').moved, true);
});

test('2048: canMove and addRandom', () => {
  const full = G.fromValues([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]);
  assert.equal(G.canMove(full), false);
  assert.equal(G.addRandom(full), -1);
  const pair = G.fromValues([2, 2, 4, 8, 4, 8, 16, 32, 8, 16, 32, 64, 16, 32, 64, 128]);
  assert.equal(G.canMove(pair), true);
  const empty = G.fromValues(new Array(16).fill(0));
  const at = G.addRandom(empty, () => 0.5);
  assert.ok(at >= 0 && [2, 4].includes(empty[at].v));
  assert.equal(G.toValues(G.newBoard()).filter(Boolean).length, 2);
});

// ---------- Stats (js/stats.js) ----------
const Stats = require('../js/stats.js');
const Menu = require('../js/menu.js');
function memStore(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k), map: m };
}
const day = (y, mo, d, h) => new Date(y, mo - 1, d, h || 12);

test('stats: played, won, win %, best score and best time per level', () => {
  Stats._setStorage(memStore());
  Stats.record('sudoku', { result: 'win', timeMs: 90000, level: 'easy' }, day(2026, 12, 1));
  Stats.record('sudoku', { result: 'win', timeMs: 80000, level: 'easy' }, day(2026, 12, 1));
  const r = Stats.record('sudoku', { result: 'win', timeMs: 85000, level: 'easy' }, day(2026, 12, 1));
  assert.equal(r.newBestTime, false);
  Stats.record('sudoku', { result: 'loss', timeMs: 1000, level: 'easy' }, day(2026, 12, 1));  // a loss time never counts
  Stats.record('sudoku', { result: 'win', timeMs: 300000, level: 'expert' }, day(2026, 12, 1));
  const s = Stats.summary('sudoku', day(2026, 12, 1));
  assert.equal(s.played, 5);
  assert.equal(s.won, 4);
  assert.equal(s.winPct, 80);
  assert.equal(s.best.easy.timeMs, 80000);
  assert.equal(s.best.expert.timeMs, 300000);
  Stats.record('2048', { result: 'end', score: 500 }, day(2026, 12, 1));
  assert.equal(Stats.record('2048', { result: 'end', score: 400 }).newBestScore, false);
  assert.equal(Stats.record('2048', { result: 'end', score: 900 }).newBestScore, true);
  assert.equal(Stats.summary('2048').best.all.score, 900);
  assert.equal(Stats.summary('2048').winPct, 0);
});

test('stats: day streak counts days in a row, a loss ends it, a gap day ends it', () => {
  Stats._setStorage(memStore());
  const rec = (d, result) => Stats.record('word', { result, extra: { guesses: 3 } }, d);
  rec(day(2026, 12, 30), 'win');
  rec(day(2026, 12, 30), 'win');                       // same day: still 1
  assert.equal(Stats.summary('word', day(2026, 12, 30)).streak, 1);
  rec(day(2026, 12, 31), 'win');
  rec(day(2027, 1, 1, 0), 'win');                       // across a year end, just after midnight
  assert.equal(Stats.summary('word', day(2027, 1, 1)).streak, 3);
  assert.equal(Stats.summary('word', day(2027, 1, 2)).streak, 3, 'still alive the next day');
  assert.equal(Stats.summary('word', day(2027, 1, 3)).streak, 0, 'a whole missed day shows 0');
  rec(day(2027, 1, 3), 'win');
  assert.equal(Stats.summary('word', day(2027, 1, 3)).streak, 1);
  rec(day(2027, 1, 4), 'loss');
  let s = Stats.summary('word', day(2027, 1, 4));
  assert.equal(s.streak, 0);
  assert.equal(s.bestStreak, 3);
  rec(day(2027, 1, 4), 'win');
  assert.equal(Stats.summary('word', day(2027, 1, 4)).streak, 1, 'a win after a loss starts again at 1');
  // 'end' (games with no win) keeps a streak like a win.
  Stats.record('2048', { result: 'end', score: 10 }, day(2027, 2, 1));
  Stats.record('2048', { result: 'end', score: 10 }, day(2027, 2, 2));
  assert.equal(Stats.summary('2048', day(2027, 2, 2)).streak, 2);
});

test('stats: sums of extra numbers, reset per game, bad stored data', () => {
  const st = memStore();
  Stats._setStorage(st);
  Stats.record('snake', { result: 'end', score: 7, level: 'fast', extra: { apples: 7 } });
  Stats.record('snake', { result: 'end', score: 3, level: 'slow', extra: { apples: 3 } });
  Stats.record('2048', { result: 'end', score: 64 });
  assert.equal(Stats.summary('snake').sums.apples, 10);
  assert.equal(Stats.summary('snake').best.fast.score, 7);
  Stats.reset('snake');
  assert.equal(Stats.summary('snake').played, 0);
  assert.equal(Stats.summary('2048').played, 1, 'reset touches only that game');
  st.setItem(Stats.KEY, '{not json');
  assert.equal(Stats.summary('2048').played, 0);
  st.setItem(Stats.KEY, JSON.stringify({ v: 1, games: { '2048': { played: 2 } } }));
  assert.equal(Stats.record('2048', { result: 'end', score: 8 }).stats.played, 3, 'missing fields are filled in');
});

test('stats: migrates old Sudoku best times and 2048 best score without losing them', () => {
  const st = memStore({ 'og.sudoku.best': JSON.stringify({ easy: 61000, expert: 400000 }), 'og.2048.best': '2560' });
  Stats._setStorage(st);
  let s = Stats.summary('sudoku');
  assert.equal(s.best.easy.timeMs, 61000);
  assert.equal(s.best.expert.timeMs, 400000);
  assert.equal(Stats.summary('2048').best.all.score, 2560);
  assert.ok(st.getItem('og.sudoku.best'), 'old keys are kept (the games still write them)');
  // A better new time wins; a worse old value never overwrites it.
  Stats.record('sudoku', { result: 'win', timeMs: 50000, level: 'easy' });
  assert.equal(Stats.summary('sudoku').best.easy.timeMs, 50000);
  Stats.record('2048', { result: 'end', score: 100 });
  assert.equal(Stats.summary('2048').best.all.score, 2560);
  // The old key is updated by the game later (better time): merged on the next read.
  st.setItem('og.sudoku.best', JSON.stringify({ easy: 40000, expert: 400000 }));
  assert.equal(Stats.summary('sudoku').best.easy.timeMs, 40000);
  // Reset clears the old key too, so it does not come back.
  Stats.reset('sudoku');
  assert.equal(st.getItem('og.sudoku.best'), null);
  assert.equal(Object.keys(Stats.summary('sudoku').best).length, 0);
  assert.equal(Stats.summary('2048').best.all.score, 2560);
  Stats._setStorage(memStore({ 'og.sudoku.best': 'garbage', 'og.2048.best': 'x' }));
  assert.equal(Object.keys(Stats.summary('sudoku').best).length, 0, 'bad old values are skipped');
});

test('stats v1.20.0: Sudoku Assist wins keep their own best times; old plain bests stay as they were', () => {
  const st = memStore({ 'og.sudoku.best': JSON.stringify({ easy: 61000 }) });
  Stats._setStorage(st);
  Stats.record('sudoku', { result: 'win', timeMs: 30000, level: Sudoku.bestKey('easy', true), extra: { assist: true } });
  let s = Stats.summary('sudoku');
  assert.equal(s.best.easy.timeMs, 61000, 'a faster Assist win does not beat the plain best');
  assert.equal(s.best['easy-assist'].timeMs, 30000);
  assert.equal(s.sums.assist, 1);
  // The game writes the Assist best to og.sudoku.best too; the merge keeps the two apart.
  st.setItem('og.sudoku.best', JSON.stringify({ easy: 61000, 'easy-assist': 25000 }));
  s = Stats.summary('sudoku');
  assert.equal(s.best.easy.timeMs, 61000);
  assert.equal(s.best['easy-assist'].timeMs, 25000);
  const def = Stats.get('sudoku');
  assert.deepEqual(def.split, { suffix: '-assist', label: 'Helped', main: 'Normal' });
  assert.ok(def.sums.some((x) => x.key === 'assist'));
  Stats._setStorage(memStore());
});

test('stats: every game in the menu is registered and calls Stats.record', () => {
  const ROOT = path.join(__dirname, '..');
  // The menu is drawn from the one list in js/menu.js.
  const ids = Menu.GAMES.map((g) => g.id);
  assert.ok(ids.length >= 2, 'found menu games: ' + ids);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  // A game folder can register more than one Stats entry (Hidden Sums keeps
  // Division and Multiplication apart): each entry's href is in that folder.
  // v1.246.0: or a page of its own in that folder (Chinese Chess puzzles, games/xiangqi/puzzles.html).
  const folder = (def) => (/^games\/([^/?#]+)\/(?:[a-z-]+\.html)?(?:\?[^#]*)?$/.exec(def.href) || [])[1];
  for (const id of ids) {
    const defs = Stats.games().filter((g) => folder(g) === id);
    assert.ok(defs.length, `game "${id}" in the menu has no Stats.register(...) in js/stats.js`);
    const dir = path.join(ROOT, 'games', id);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.ok(html.includes('src="../../js/stats.js"'), `${id}/index.html loads js/stats.js`);
    const js = fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');   // v1.102.1: Bug Path has ui/ and data/
    for (const def of defs) {
      assert.ok(def.name && Array.isArray(def.fields) && def.fields.length, `${def.id}: name, href, fields`);
      // The Latin-square games share js/latin-ui.js, which records for the id they start it with.
      const shared = new RegExp(`LatinUI\\.start\\(\\{ id: '${def.id}'`).test(js) &&
        /Stats\.record\(cfg\.id, \{ result: 'win'/.test(fs.readFileSync(path.join(ROOT, 'js', 'latin-ui.js'), 'utf8'));
      assert.ok(shared || new RegExp(`Stats\\.record\\('${def.id}'`).test(js), `${id} calls Stats.record('${def.id}', ...)`);
    }
  }
  assert.deepEqual(Stats.games().filter((g) => !ids.includes(folder(g))).map((g) => g.id), [], 'no registered game is missing from the menu');
  assert.ok(sw.includes("'./js/stats.js'") && sw.includes("'./stats/'"), 'stats files are precached');
  // Each menu entry names its Stats ids, and together they are every registered id.
  const named = Menu.GAMES.flatMap((g) => g.stats);
  for (const g of Menu.GAMES) for (const s of g.stats) assert.ok(Stats.get(s) && folder(Stats.get(s)) === g.id, `menu ${g.id}: stats id ${s} is registered in its folder`);
  assert.deepEqual(Stats.games().map((g) => g.id).filter((s) => !named.includes(s)), [], 'every Stats entry is named by a menu entry');
});

test('menu: every game has a known group, groups in order, one data list', () => {
  const ROOT = path.join(__dirname, '..');
  const groups = Menu.GROUPS.map((g) => g.id);
  assert.deepEqual(Menu.GROUPS.map((g) => g.name), ['Number grids', 'Picture puzzles', 'Maths puzzles', 'Word games', 'Card games', 'Quick play', 'Adventure', 'Two players']);
  for (const g of Menu.GAMES) {
    assert.ok(groups.includes(g.group), `menu game "${g.id}" has no group (group: ${g.group})`);
    assert.ok(g.name && g.sub && /^<svg[\s\S]*<\/svg>$/.test(g.icon) && g.url === 'games/' + g.id + '/', `${g.id}: name, subtitle, inline SVG icon, url`);
    assert.equal(typeof g.open, 'function', `${g.id}: open() for Continue`);
  }
  const want = { grids: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'tiptoe', 'pipnaps'], pics: ['nonogram', 'dotlanes', 'spotdiff', 'pippicnic', 'piptints'], maths: ['hidden', 'letters', 'target', 'barmodels', 'anglehunt', 'shapearea', 'fractions'], word: ['word', 'hive', 'codewords', 'wordhunt'], cards: ['suitsort', 'eights', 'golf', 'spider', 'klondike', 'gin', 'pipdefenders', 'pipflip', 'piprails', 'pipatlas', 'pipdelve'], quick: ['2048', 'snake', 'fence', 'tackwheel', 'carpark', 'rollbrick', 'pipswap', 'pipfarm', 'piprows', 'piphatchery', 'pipbricks', 'pipsuds'], adventure: ['dice', 'pipburrow', 'tile', 'bugpath', 'pipparade', 'pipswirl', 'pipribbon', 'pipstarcrew', 'pipknights24'], two: ['chess', 'xiangqi', 'animalchess', 'stacktac', 'fivemoves', 'seabattle', 'kingdoms', 'mancala', 'gomoku', 'reversi', 'porch'] };
  for (const gr of groups) assert.deepEqual(Menu.GAMES.filter((g) => g.group === gr).map((g) => g.id), want[gr], 'games in ' + gr);
  // Every game folder is in the menu, and only those have a daily button when marked daily.
  const dirs = fs.readdirSync(path.join(ROOT, 'games')).filter((d) => fs.existsSync(path.join(ROOT, 'games', d, 'index.html'))).sort();
  assert.deepEqual(Menu.GAMES.map((g) => g.id).sort(), dirs, 'every game folder has one menu entry');
  for (const g of Menu.GAMES) {
    const html = fs.readFileSync(path.join(ROOT, 'games', g.id, 'index.html'), 'utf8');
    assert.equal(!!g.daily, html.includes('id="daily"'), `${g.id}: daily flag matches its Daily button`);
    // Exit: the first thing in the header, the same markup everywhere (js/app.js wires it).
    assert.match(html, /<header class="bar">\s*<a class="btn back exit" href="\.\.\/\.\.\/" aria-label="Exit to menu" data-exit><svg [^]*?<\/svg> Exit<\/a>/,
      `${g.id}: header starts with the Exit link`);
    assert.ok(/<script (?:defer )?src="\.\.\/\.\.\/js\/app\.js" data-root="\.\.\/\.\.\/"><\/script>/.test(html), `${g.id}: loads js/app.js (Exit saves the game)`);
  }
  assert.ok(['core', 'icons', 'games', 'lists', 'draw'].every((p) => fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./js/menu/" + p + ".js'")), 'js/menu/ is precached');
});

test('menu: Continue reads each saved game and puts the one opened last first', () => {
  const saved = {
    'og.sudoku.v1': { code: 'M-48213', solved: false, elapsed: 75000, history: [[1]] },
    'og.word.v1': { code: 'W-9', done: false, rows: [{ word: 'crane' }] },
    'og.2048.v1': { score: 0, recorded: false },
    'og.xiangqi.v1': { moves: [[1, 2]], result: null },
    'og.letters.v1': { code: 'S1-00001', solved: true, elapsed: 5000, history: [1] },
    'og.hidden.M.v1': { code: 'M2-00001', solved: false, elapsed: 0, history: [], hints: 1 }
  };
  const mem = { 'og.recent.v1': JSON.stringify({ word: 20, sudoku: 10 }) };
  for (const k in saved) mem[k] = JSON.stringify(saved[k]);
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  try {
    const list = Menu.inProgress();
    assert.deepEqual(list.map((x) => x.game.id), ['word', 'sudoku', 'hidden', 'xiangqi'], 'latest first, then menu order; solved and empty games left out');
    assert.deepEqual(list[1].info, { code: 'M-48213', time: '01:15' });
    assert.deepEqual(list[0].info, { code: 'W-9', time: '1/6' });
    // x on a row: hidden while that save is unchanged, back when it changes; the save stays.
    Menu.setHidden('word', list[0].stamp);
    assert.deepEqual(Menu.inProgress().map((x) => x.game.id), ['sudoku', 'hidden', 'xiangqi'], 'hidden row left out');
    assert.equal(Menu.inProgress(true).length, 4, 'all=true still sees it');
    assert.ok(mem['og.word.v1'], 'the save is not deleted');
    mem['og.word.v1'] = JSON.stringify({ code: 'W-9', done: false, rows: [{ word: 'crane' }, { word: 'slate' }] });
    assert.equal(Menu.inProgress()[0].game.id, 'word', 'played again: the row is back');
    mem[Menu.HIDE_KEY] = '[1,2]';
    assert.equal(Menu.inProgress().length, 4, 'bad hidden data: nothing hidden');
    mem['og.recent.v1'] = 'not json';
    assert.equal(Menu.inProgress()[0].game.id, 'sudoku', 'bad recent data: menu order');
  } finally { delete globalThis.localStorage; }
});

test('menu: My games defaults (12 on Home), first-load migration, pin, unpin, More, move, New mark', () => {
  const mem = {};
  const ls = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; },
    key: (i) => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
  globalThis.localStorage = ls;
  globalThis.Stats = Stats;
  Stats._setStorage(ls);
  const all = Menu.GAMES.map((g) => g.id);
  try {
    // v1.259.0 A new player: the 12 hero games on Home; every game counts as seen (no New marks).
    const D = ['sudoku', 'dice', 'word', 'klondike', 'chess', '2048', 'tiptoe', 'nonogram', 'mancala', 'pipflip', 'bugpath', 'hidden'];
    assert.equal(Menu.HOME_MAX, 12);
    assert.deepEqual(Menu.DEFAULT_MINE, D);
    assert.deepEqual(Menu.mine(), D, 'new player: the 12 defaults');
    assert.deepEqual(Menu.moreMine(), [], 'nothing under More yet');
    assert.deepEqual(JSON.parse(mem[Menu.MINE_KEY]).seen, all, 'saved, with every game seen');
    assert.ok(all.every((id) => !Menu.isNew(id)), 'no New marks for a new player');
    // Pin when Home is full: it goes first; the 12th goes to the top of "Your other games".
    assert.deepEqual(Menu.addGame('snake'), ['snake'].concat(D.slice(0, 11)));
    assert.equal(Menu.bumped(), 'hidden', 'the last Home game was moved');
    assert.deepEqual(Menu.moreMine(), ['hidden']);
    assert.deepEqual(Menu.addGame('snake'), ['snake'].concat(D.slice(0, 11)), 'pinning twice keeps one');
    assert.equal(Menu.bumped(), null, 'and moves nothing');
    // Unpin: off Home, to the top of More. Pin from More takes it out of More.
    assert.deepEqual(Menu.removeGame('chess'), ['snake', 'sudoku', 'dice', 'word', 'klondike', '2048', 'tiptoe', 'nonogram', 'mancala', 'pipflip', 'bugpath']);
    assert.deepEqual(Menu.moreMine(), ['chess', 'hidden']);
    assert.deepEqual(Menu.addGame('hidden').slice(-2), ['bugpath', 'hidden'], 'room for one: it goes last, no game moved');
    assert.equal(Menu.bumped(), null);
    assert.deepEqual(Menu.moreMine(), ['chess']);
    assert.deepEqual(Menu.addGame('gin')[0], 'gin');
    assert.deepEqual(Menu.addGame('golf').slice(0, 2), ['golf', 'gin'], 'pins in a row on a full Home do not push out each other');
    assert.deepEqual(Menu.moreMine(), ['bugpath', 'hidden', 'chess']);
    // Reorder.
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: ['sudoku', 'dice', 'word', 'snake'], seen: all });
    assert.deepEqual(Menu.moveGame('snake', -1), ['sudoku', 'dice', 'snake', 'word']);
    assert.deepEqual(Menu.moveGame('sudoku', -1), ['sudoku', 'dice', 'snake', 'word'], 'top stays top');
    assert.deepEqual(Menu.moveGame('word', 1), ['sudoku', 'dice', 'snake', 'word'], 'bottom stays bottom');
    assert.deepEqual(Menu.removeGame('dice'), ['sudoku', 'snake', 'word']);
    ['sudoku', 'snake', 'word'].forEach((id) => Menu.removeGame(id));
    assert.deepEqual(Menu.mine(), [], 'an empty list stays empty (no defaults back)');
    assert.deepEqual(Menu.moreMine(), ['word', 'snake', 'sudoku', 'dice'], 'all of them under More, last unpinned first');
    // An older save with 15 games: the first 12 stay on Home in order, the rest go to More in order; nothing lost.
    const old15 = ['tile', 'snake', 'chess', 'gin', 'golf', 'spider', 'word', 'sudoku', 'dice', 'mancala', 'gomoku', 'porch', 'fence', 'hive', 'pipfarm'];
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: old15, seen: all });
    assert.deepEqual(Menu.mine(), old15.slice(0, 12), 'migration: first 12 on Home');
    assert.deepEqual(Menu.moreMine(), ['fence', 'hive', 'pipfarm'], 'migration: the rest under More');
    assert.deepEqual(JSON.parse(mem[Menu.MINE_KEY]).ids.length, 12, 'saved as 12');
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: ['word', 'snake'], more: ['snake', 'gone', 'chess'], seen: all });
    assert.deepEqual(Menu.moreMine(), ['chess'], 'More never repeats a Home game or keeps an unknown id');
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: ['word', 'gone', 'word', 'tile'], seen: all });
    assert.deepEqual(Menu.mine(), ['word', 'tile'], 'unknown and repeated ids dropped');

    // A new game in a later release: in Categories with New, not in My games.
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: ['sudoku'], seen: all.filter((id) => id !== 'tile') });
    assert.ok(Menu.isNew('tile') && !Menu.isNew('sudoku'), 'a game the player has not seen is New');
    assert.deepEqual(Menu.mine(), ['sudoku'], 'and it is not added to My games');
    Menu.markSeen('tile');
    assert.ok(!Menu.isNew('tile'), 'seen (opened from Categories): no longer New');
    mem[Menu.MINE_KEY] = JSON.stringify({ ids: [], seen: [] });
    mem[Menu.RECENT_KEY] = JSON.stringify({ kingdoms: 5 });
    assert.ok(!Menu.isNew('kingdoms') && Menu.isNew('snake'), 'a game opened before is never New');

    // Migration: no og.mygames.v1 yet. Opened (og.recent.v1), saved (og.<id>.*) or played (stats) games join,
    // opened last first, then the rest in menu order, then the defaults.
    for (const k of Object.keys(mem)) delete mem[k];
    mem[Menu.RECENT_KEY] = JSON.stringify({ xiangqi: 50, nonogram: 90 });
    mem['og.hidden.M.v1'] = JSON.stringify({ code: 'M2-1' });
    mem['og.theme.v1'] = '"dark"';
    Stats.record('2048', { result: 'end', score: 10 });
    const first = ['nonogram', 'xiangqi', 'hidden', '2048', 'sudoku', 'dice', 'word', 'klondike', 'chess', 'tiptoe', 'mancala', 'pipflip'];
    assert.deepEqual(Menu.mine(), first, 'played games kept, defaults added, 12 on Home');
    assert.deepEqual(Menu.moreMine(), ['bugpath'], 'the default past 12 goes under More');
    mem[Menu.RECENT_KEY] = JSON.stringify({ snake: 1 });
    assert.deepEqual(Menu.mine(), first, 'it runs once: saved after the first load');
    // og.word.* is Word only (not Word Hunt); bad data starts again.
    for (const k of Object.keys(mem)) delete mem[k];
    mem['og.wordhunt.v1'] = '{}';
    mem[Menu.RECENT_KEY] = 'not json';
    assert.deepEqual(Menu.mine(), ['wordhunt'].concat(D.slice(0, 11)));
    mem[Menu.MINE_KEY] = '{"ids":"x"}';
    assert.deepEqual(Menu.mine(), ['wordhunt'].concat(D.slice(0, 11)), 'bad saved list: built again');
  } finally { delete globalThis.localStorage; delete globalThis.Stats; Stats._setStorage(null); }
});

test('stats: a won daily marks that day only (Categories daily mark)', () => {
  const mem = {};
  Stats._setStorage({ getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } });
  const d1 = new Date(2026, 11, 3, 10), d2 = new Date(2026, 11, 4, 10);
  Stats.record('futoshiki', { result: 'win', timeMs: 1000, level: 's4' }, d1);
  assert.equal(Stats.dailyDone('futoshiki', d1), false, 'a random puzzle does not tick');
  Stats.record('futoshiki', { result: 'win', timeMs: 1000, level: 's4', daily: true }, d1);
  assert.equal(Stats.dailyDone('futoshiki', d1), true, 'the daily ticks');
  assert.equal(Stats.dailyDone('futoshiki', d2), false, 'not the next day');
  Stats.record('word', { result: 'loss', daily: true }, d1);
  assert.equal(Stats.dailyDone('word', d1), false, 'a lost daily does not tick');
  Stats._setStorage(null);
});

// ---------- Word ----------
const Word = require('../games/word/word.js');
const WordLists = require('../games/word/words.js');

test('word: scoring, including repeated letters', () => {
  // c = right place, p = in the word elsewhere, a = not in the word (or used up).
  const cases = [
    ['crane', 'crane', 'ccccc'],
    ['trace', 'crane', 'accpc'],
    ['react', 'crane', 'ppcpa'],
    ['speed', 'abide', 'aapap'],  // two e's, answer has one: only the first gets yellow
    ['eerie', 'crane', 'aapac'],  // the green e is taken first, so the other e's are grey
    ['geese', 'those', 'aaacc'],
    ['error', 'robot', 'apaca'],  // three r's, answer has one
    ['llama', 'hello', 'ppaaa'],
    ['hello', 'llama', 'aappa'],
    ['aabbb', 'bbaaa', 'ppppa'],
    ['sassy', 'essay', 'ppcac'],
  ];
  for (const [g, a, want] of cases) assert.equal(Word.score(g, a), want, `${g} vs ${a}`);
});

test('word: lists are sane, answers are valid guesses, size is reasonable', () => {
  assert.equal(WordLists.answers.length % 5, 0);
  assert.equal(WordLists.guesses.length % 5, 0);
  assert.ok(Word.COUNT >= 1900 && Word.COUNT <= 2100, 'about 2000 answers: ' + Word.COUNT);
  assert.ok(Word.COUNT >= Word.DAILY_N, 'the daily range is inside the list');
  const ans = new Set();
  for (let i = 0; i < Word.COUNT; i++) {
    const w = Word.answer(i);
    assert.match(w, /^[a-z]{5}$/);
    assert.ok(!ans.has(w), 'no duplicate answer: ' + w);
    ans.add(w);
    assert.ok(Word.isValid(w));
  }
  const g = WordLists.guesses.match(/.{5}/g);
  assert.deepEqual(g, [...g].sort(), 'guesses are sorted (binary search)');
  for (const w of g) assert.ok(Word.isValid(w) && !ans.has(w));
  for (const w of ['boats', 'tried', 'CRANE', 'about']) assert.ok(Word.isValid(w), w);
  for (const w of ['xqzzv', 'abcde', 'crane1', 'cran', '']) assert.ok(!Word.isValid(w), w);
  const src = fs.readFileSync(path.join(__dirname, '../games/word/words.js'), 'utf8');
  assert.match(src, /APPEND-ONLY/);
});

test('word: answer list is append-only (pinned first words and count)', () => {
  // If this fails, an answer was moved or removed: every shared W- code would change.
  assert.equal(WordLists.answers.slice(0, 60), 'spoutawardlayersnuffmoviefatedtrendpastabalmyroomywackypreen');
  assert.ok(Word.COUNT >= 1972);
  assert.equal(Word.answer(1971), WordLists.answers.slice(1971 * 5, 1971 * 5 + 5));
});

test('word codes: round-trip, too-new and bad codes', () => {
  for (const i of [0, 1, 123, Word.COUNT - 1]) {
    const c = Word.parseCode(Word.code(i));
    assert.deepEqual(c, { code: 'W-' + i, index: i });
  }
  assert.equal(Word.parseCode('w123').code, 'W-123');
  assert.equal(Word.parseCode(' W - 7 ').index, 7);
  assert.equal(Word.parseCode('123').code, 'W-123');  // Enter word # takes a bare number too
  assert.equal(Word.parseCode(' 0 ').index, 0);
  assert.equal(Word.parseCode(String(Word.COUNT)).missing, true);
  assert.equal(Word.parseCode('W-' + Word.COUNT).missing, true);
  for (const bad of ['', 'X-1', 'W-', 'W-abc', 'W-1.5', null]) assert.equal(Word.parseCode(bad), null, String(bad));
});

test('word daily: same word all day, anywhere; changes by day; fixed range', () => {
  const a = Word.daily(new Date(2026, 11, 2, 0, 1)), b = Word.daily(new Date(2026, 11, 2, 23, 59));
  assert.deepEqual(a, b);
  assert.equal(a.date, '2026-12-02');
  assert.equal(a.index, (Word.dayNumber(new Date(2026, 11, 2)) % Word.DAILY_N));
  assert.equal(Word.dayNumber(new Date(2026, 0, 1)), 0);
  assert.equal(Word.daily(new Date(2026, 0, 1)).code, 'W-0');
  // Pinned: these must never change.
  assert.equal(Word.daily(new Date(2026, 11, 2)).code, 'W-335');
  assert.equal(Word.daily(new Date(2032, 4, 27)).index, Word.dayNumber(new Date(2032, 4, 27)) % 1972);
  const seen = new Set();
  for (let d = 0; d < 60; d++) seen.add(Word.daily(new Date(2027, 0, 1 + d)).index);
  assert.equal(seen.size, 60, '60 days, 60 different words');
  // Across a DST change the day number still steps by one.
  assert.equal(Word.dayNumber(new Date(2027, 2, 15)) - Word.dayNumber(new Date(2027, 2, 14)), 1);
});

test('word hard mode: greens stay, yellows are used', () => {
  const rows = [{ word: 'crane', score: Word.score('crane', 'cloud') }];  // c green
  assert.equal(Word.hardError('track', rows), '1st letter must be C');
  assert.equal(Word.hardError('cloud', rows), null);
  const rows2 = [{ word: 'earth', score: Word.score('earth', 'tower') }];  // e p, r p, t p
  assert.match(Word.hardError('stone', rows2), /contain R/);
  assert.equal(Word.hardError('tower', rows2), null);
  const rows3 = [{ word: 'eerie', score: Word.score('eerie', 'crane') }];  // e green at end, r yellow
  assert.equal(Word.hardError('rinse', rows3), null);
  assert.match(Word.hardError('crank', rows3), /5th letter must be E/);
});

test('word share: emoji grid and code, never the letters', () => {
  const ans = Word.answer(123);
  const rows = ['crane', 'stoop', ans].map((w) => ({ word: w, score: Word.score(w, ans) }));
  const t = Word.shareText({ code: 'W-123', rows, won: true, hard: false, daily: null });
  const lines = t.split('\n');
  assert.equal(lines[0], 'Word W-123 3/6');
  assert.equal(lines.length, 5);
  assert.equal(lines[4], '\u{1F7E9}'.repeat(5));
  assert.ok(!new RegExp(ans, 'i').test(t), 'no spoiler');
  assert.ok(/^[\u{1F7E9}\u{1F7E1}\u2B1C]{5}$/u.test(lines[2]));
  const lost = Word.shareText({ code: 'W-5', rows: rows.slice(0, 2), won: false, hard: true, daily: '2026-12-02' });
  assert.equal(lost.split('\n')[0], 'Word daily 2026-12-02 \u00b7 W-5 X/6*');
});

// ---------- Snake ----------
const Snake = require('../games/snake/snake.js');
const fixed = (v) => () => v;

test('snake: moves one cell per step, turns, ignores reversing into itself', () => {
  const st = Snake.create({ rng: fixed(0) });
  const y = Snake.SIZE >> 1;
  assert.deepEqual(st.snake, [[3, y], [2, y], [1, y]]);
  st.food = [0, 0];
  Snake.step(st);
  assert.deepEqual(st.snake[0], [4, y]);
  assert.equal(st.snake.length, 3);
  assert.equal(Snake.turn(st, 'left'), false, 'no turn back into the neck');
  assert.equal(Snake.turn(st, 'right'), false, 'same way is not a turn');
  assert.equal(Snake.turn(st, 'up'), true);
  assert.equal(Snake.turn(st, 'left'), true, 'a second quick turn is queued');
  assert.equal(Snake.turn(st, 'down'), false, 'at most two queued');
  Snake.step(st);
  assert.deepEqual(st.snake[0], [4, y - 1]);
  Snake.step(st);
  assert.deepEqual(st.snake[0], [3, y - 1]);
  assert.equal(st.steps, 3);
});

test('snake: eating grows by one and places new food on a free cell', () => {
  const st = Snake.create({ rng: fixed(0) });
  const y = Snake.SIZE >> 1;
  st.food = [4, y];
  assert.equal(Snake.step(st, fixed(0.5)), 'eat');
  assert.equal(st.apples, 1);
  assert.equal(st.snake.length, 4);
  assert.ok(st.food && !st.snake.some((p) => p[0] === st.food[0] && p[1] === st.food[1]), 'food not on the snake');
  Snake.step(st);
  assert.equal(st.snake.length, 4, 'no growth without food');
});

test('snake: walls end the game, wrap goes round; hitting itself ends it; the tail cell is free', () => {
  const walls = Snake.create({ rng: fixed(0) });
  walls.food = [0, 0];
  let ev = null, n = 0;
  while (!ev && n < 50) { ev = Snake.step(walls); n++; }
  assert.equal(ev, 'die');
  assert.equal(n, Snake.SIZE - 3, 'dies on the step past the right wall');
  assert.equal(Snake.step(walls), null, 'no steps after game over');
  const wrap = Snake.create({ wrap: true, rng: fixed(0) });
  wrap.food = [0, 0];
  for (let i = 0; i < Snake.SIZE - 3; i++) assert.notEqual(Snake.step(wrap), 'die');
  assert.equal(wrap.snake[0][0], 0, 'came out on the left');
  // Self: a 5-long snake turning in a tight square hits its own body.
  const me = Snake.create({ rng: fixed(0) });
  me.snake = [[5, 5], [4, 5], [3, 5], [2, 5], [1, 5]]; me.food = [16, 16];
  Snake.turn(me, 'up'); Snake.step(me);
  Snake.turn(me, 'left'); Snake.step(me);
  Snake.turn(me, 'down');
  assert.equal(Snake.step(me), 'die');
  // Chasing its own tail in a 2x2 loop is fine: the tail moves away first.
  const loop = Snake.create({ rng: fixed(0) });
  loop.snake = [[5, 5], [5, 6], [6, 6], [6, 5]]; loop.dir = 'up'; loop.food = [16, 16];
  Snake.turn(loop, 'right');
  assert.equal(Snake.step(loop), null);
});

test('snake: step time per speed, and "speeds up" gets faster per apple down to half', () => {
  assert.deepEqual(['slow', 'normal', 'fast'].map((s) => Snake.stepMs(s, false, 30)), [150, 100, 65]);
  for (const s of ['slow', 'normal', 'fast']) {
    const base = Snake.stepMs(s, false, 0);
    assert.equal(Snake.stepMs(s, true, 0), base);
    assert.ok(Snake.stepMs(s, true, 5) < base);
    assert.equal(Snake.stepMs(s, true, 500), Math.round(base / 2));
    // Same moves at each speed: the logic is per step, only the clock differs.
    const st = Snake.create({ rng: fixed(0) });
    const y = Snake.SIZE >> 1;
    st.food = [5, y];
    let t = 0, ate = false;
    while (!ate) { t += Snake.stepMs(s, false, st.apples); ate = Snake.step(st, fixed(0)) === 'eat'; }
    assert.equal(t, 2 * base, `${s}: reaches food 2 cells away in 2 steps (${t} ms)`);
  }
  assert.equal(Snake.stepMs('nope', false, 0), 100, 'unknown speed falls back to normal');
});

test('snake: gentle start, steps are slower until the first apple, then full speed (SN-02)', () => {
  for (const s of ['slow', 'normal', 'fast']) {
    const base = Snake.stepMs(s, false, 0);
    assert.equal(Snake.pace(s, false, 0), Math.round(base * Snake.WARM), `${s}: slower before the first apple`);
    assert.ok(Snake.pace(s, false, 0) > base);
    assert.equal(Snake.pace(s, false, 1), base, `${s}: full speed after it`);
    assert.equal(Snake.pace(s, true, 5), Snake.stepMs(s, true, 5), 'speeds up is unchanged after the first apple');
  }
  assert.equal(Snake.COUNT, 3, 'counts 3-2-1');
});

// ---------- Chinese chess (Xiangqi) ----------
const X = require('../games/xiangqi/xiangqi.js');
const at = (r, c) => r * 9 + c;
// A position from [piece, row, col] lists. Generals on different files unless given.
function xpos(pieces, turn = 'r') {
  const st = X.create('9/9/9/9/9/9/9/9/9/9 ' + (turn === 'b' ? 'b' : 'w'));
  for (const [p, r, c] of pieces) st.board[at(r, c)] = p;
  st.counts = { [X.key(st.board, st.turn)]: 1 };
  return st;
}
const T = (st, r, c) => X.targets(st, at(r, c)).slice().sort((a, b) => a - b);
const S = (...cells) => cells.map(([r, c]) => at(r, c)).sort((a, b) => a - b);
const KINGS = [['K', 9, 4], ['k', 0, 3]];

test('xiangqi: start position, 44 legal moves for Red, glyphs for every piece', () => {
  const st = X.create();
  assert.equal(st.board.filter(Boolean).length, 32);
  assert.equal(X.allMoves(st.board, 'r').length, 44);
  assert.equal(X.allMoves(st.board, 'b').length, 44);
  assert.equal(Object.values(X.GLYPH).join(''), '帥仕相俥傌炮兵將士象車馬砲卒');
  assert.equal(X.move(st, at(6, 0), at(5, 0)) && st.turn, 'b', 'a legal move passes the turn');
  assert.equal(X.move(st, at(5, 0), at(4, 0)), false, 'Red cannot move twice');
});

test('xiangqi: horse moves in an L and is blocked by its leg', () => {
  assert.deepEqual(T(xpos([...KINGS, ['N', 9, 1]]), 9, 1), S([7, 0], [7, 2], [8, 3]));
  assert.deepEqual(T(xpos([...KINGS, ['N', 9, 1], ['P', 8, 1]]), 9, 1), S([8, 3]), 'leg above blocked');
  assert.deepEqual(T(xpos([...KINGS, ['N', 9, 1], ['p', 8, 1], ['p', 9, 2]]), 9, 1), [], 'both legs blocked, even by enemies');
  assert.deepEqual(T(xpos([...KINGS, ['N', 5, 4], ['r', 3, 5], ['R', 3, 3]]), 5, 4), S([3, 5], [4, 2], [4, 6], [6, 2], [6, 6], [7, 3], [7, 5]), 'captures enemy, not own');
});

test('xiangqi: elephant moves two diagonally, blocked by the eye, never crosses the river', () => {
  assert.deepEqual(T(xpos([...KINGS, ['B', 9, 2]]), 9, 2), S([7, 0], [7, 4]));
  assert.deepEqual(T(xpos([...KINGS, ['B', 9, 2], ['p', 8, 3]]), 9, 2), S([7, 0]), 'eye blocked');
  assert.deepEqual(T(xpos([...KINGS, ['B', 5, 2]]), 5, 2), S([7, 0], [7, 4]), 'red elephant at the river stays home');
  assert.deepEqual(T(xpos([...KINGS, ['b', 4, 2]], 'b'), 4, 2), S([2, 0], [2, 4]), 'black elephant too');
});

test('xiangqi: chariot slides, stops at own pieces, captures the first enemy', () => {
  assert.deepEqual(T(xpos([...KINGS, ['R', 7, 0], ['P', 7, 2], ['p', 4, 0]]), 7, 0), S([8, 0], [9, 0], [7, 1], [6, 0], [5, 0], [4, 0]));
});

test('xiangqi: cannon moves like a chariot, captures only over exactly one screen', () => {
  const k = [['K', 9, 4], ['k', 0, 5]];
  assert.deepEqual(T(xpos([...k, ['C', 9, 0], ['p', 5, 0]]), 9, 0), S([8, 0], [7, 0], [6, 0], [9, 1], [9, 2], [9, 3]), 'no screen: cannot capture');
  assert.deepEqual(T(xpos([...k, ['C', 9, 0], ['P', 6, 0], ['r', 2, 0]]), 9, 0), S([8, 0], [7, 0], [2, 0], [9, 1], [9, 2], [9, 3]), 'one screen: captures past it');
  assert.deepEqual(T(xpos([...k, ['C', 9, 0], ['P', 6, 0], ['P', 4, 0], ['r', 2, 0]]), 9, 0), S([8, 0], [7, 0], [9, 1], [9, 2], [9, 3]), 'two screens: no capture');
  assert.deepEqual(T(xpos([...k, ['C', 9, 0], ['P', 6, 0], ['P', 2, 0]]), 9, 0), S([8, 0], [7, 0], [9, 1], [9, 2], [9, 3]), 'never captures own');
});

test('xiangqi: soldier goes forward only, and sideways after crossing the river', () => {
  assert.deepEqual(T(xpos([...KINGS, ['P', 6, 6]]), 6, 6), S([5, 6]));
  assert.deepEqual(T(xpos([...KINGS, ['P', 5, 6]]), 5, 6), S([4, 6]), 'on the bank, not yet across');
  assert.deepEqual(T(xpos([...KINGS, ['P', 4, 6]]), 4, 6), S([3, 6], [4, 5], [4, 7]), 'across: forward and sideways, never back');
  assert.deepEqual(T(xpos([...KINGS, ['P', 0, 8]]), 0, 8), S([0, 7]), 'last rank: sideways only');
  assert.deepEqual(T(xpos([...KINGS, ['p', 3, 6]], 'b'), 3, 6), S([4, 6]), 'black soldier forward is down');
  assert.deepEqual(T(xpos([...KINGS, ['p', 5, 6]], 'b'), 5, 6), S([6, 6], [5, 5], [5, 7]));
});

test('xiangqi: general and advisors stay in the palace', () => {
  assert.deepEqual(T(xpos([['K', 9, 3], ['k', 0, 5]]), 9, 3), S([8, 3], [9, 4]));
  assert.deepEqual(T(xpos([['K', 7, 5], ['k', 0, 3]]), 7, 5), S([8, 5], [7, 4]), 'top corner of the palace');
  assert.deepEqual(T(xpos([...KINGS, ['A', 9, 5]]), 9, 5), S([8, 4]));
  assert.deepEqual(T(xpos([['K', 9, 3], ['k', 0, 5], ['A', 8, 4]]), 8, 4), S([7, 3], [7, 5], [9, 5]), 'centre: corners except own general');
  assert.deepEqual(T(xpos([...KINGS, ['a', 1, 4]], 'b'), 1, 4), S([0, 5], [2, 3], [2, 5]), 'black palace at the top');
});

test('xiangqi: flying general, generals may not face on an open file', () => {
  assert.deepEqual(T(xpos([['K', 9, 4], ['k', 0, 3]]), 9, 4), S([8, 4], [9, 5]), 'cannot step onto the black general\'s file');
  const pin = xpos([['K', 9, 4], ['k', 0, 4], ['R', 5, 4]]);
  assert.ok(T(pin, 5, 4).every((t) => t % 9 === 4) && T(pin, 5, 4).length === 8, 'the only piece between them cannot leave the file');
  assert.equal(X.generalsFace(xpos([['K', 9, 4], ['k', 0, 4]]).board), true);
  assert.equal(X.inCheck(xpos([['K', 9, 4], ['k', 0, 4]]).board, 'r'), true, 'facing counts as check');
});

test('xiangqi: no move may leave the own general in check', () => {
  const st = xpos([['K', 9, 4], ['k', 0, 3], ['R', 7, 4], ['r', 2, 4]]);
  assert.deepEqual(T(st, 7, 4), S([8, 4], [6, 4], [5, 4], [4, 4], [3, 4], [2, 4]), 'pinned chariot stays on the file');
  assert.equal(X.move(st, at(7, 4), at(7, 0)), false, 'moving the pin away is refused');
  const chk = xpos([['K', 9, 4], ['k', 0, 3], ['r', 5, 4], ['N', 9, 1]]);
  assert.ok(X.inCheck(chk.board, 'r'));
  assert.deepEqual(T(chk, 9, 1), [], 'a horse that cannot block or capture has no move in check');
  assert.deepEqual(T(chk, 9, 4), S([9, 5]), 'general steps out of check: 8,4 stays on the file, 9,3 faces the other general');
});

test('xiangqi: checkmate ends the game, the mover wins', () => {
  const st = xpos([['K', 9, 3], ['k', 0, 4], ['R', 2, 0], ['R', 1, 8]]);
  const r = X.move(st, at(2, 0), at(0, 0));
  assert.ok(r && r.check);
  assert.deepEqual(st.result, { winner: 'r', reason: 'checkmate' });
  assert.equal(X.allMoves(st.board, 'b').length, 0);
  assert.deepEqual(X.targets(st, at(0, 4)), [], 'no moves after the end');
  // Not mate when the general can escape.
  const esc = xpos([['K', 9, 3], ['k', 0, 4], ['R', 2, 0]]);
  assert.ok(X.move(esc, at(2, 0), at(0, 0)).check && esc.result === null);
});

test('xiangqi: stalemate (no legal move, not in check) is a loss for the side that cannot move', () => {
  // Black general on d10: e10 faces the red general, d9 is covered by the chariot.
  const st = xpos([['K', 9, 4], ['k', 0, 3], ['R', 2, 8]]);
  const r = X.move(st, at(2, 8), at(1, 8));
  assert.ok(r && !r.check);
  assert.deepEqual(st.result, { winner: 'r', reason: 'stalemate' });
});

test('xiangqi: the same position three times is a draw; undo steps back and clears it', () => {
  const st = X.create();
  const shuffle = [[at(9, 1), at(7, 2)], [at(0, 1), at(2, 2)], [at(7, 2), at(9, 1)], [at(2, 2), at(0, 1)]];
  for (const [f, t] of shuffle) assert.ok(X.move(st, f, t));
  assert.equal(st.counts[X.key(st.board, 'r')], 2);
  assert.equal(st.result, null, 'twice is not yet a draw');
  for (const [f, t] of shuffle) X.move(st, f, t);
  assert.deepEqual(st.result, { winner: null, reason: 'repetition' });
  assert.equal(st.moves.length, 8);
  assert.ok(X.undo(st));
  assert.equal(st.result, null);
  assert.equal(st.turn, 'b');
  while (X.undo(st));
  assert.deepEqual(st, X.create(), 'undo all the way gives the start position back, counts too');
});

test('xiangqi: replay rebuilds a saved game from its move list and stops at a bad move', () => {
  const st = X.create();
  X.move(st, at(7, 1), at(7, 4));   // cannon to the centre
  X.move(st, at(0, 1), at(2, 2));
  X.move(st, at(7, 4), at(3, 4));   // cannon jumps its own soldier and takes the centre soldier
  const list = st.moves.map((m) => [m.f, m.t]);
  const again = X.replay(list);
  assert.deepEqual(again, st);
  assert.equal(again.moves[2].x, 'p', 'the capture is kept');
  assert.equal(X.replay([...list, [at(0, 0), at(5, 5)], [at(9, 0), at(8, 0)]]).moves.length, 3);
  X.resign(again, 'b');
  assert.deepEqual(again.result, { winner: 'r', reason: 'resign' });
  const d = X.create(); X.agreeDraw(d);
  assert.deepEqual(d.result, { winner: null, reason: 'agreed' });
});

// ---------- Sudoku effects rules (v1.4.0) ----------
test('sudoku combo: 3 correct entries inside 10 s make a combo, and it grows', () => {
  let c = null;
  c = Sudoku.comboStep(c, 0, true); assert.equal(c.n, 0);
  c = Sudoku.comboStep(c, 3000, true); assert.equal(c.n, 0);
  c = Sudoku.comboStep(c, 6000, true); assert.equal(c.n, 3, 'third quick correct entry: x3');
  c = Sudoku.comboStep(c, 9000, true); assert.equal(c.n, 4, 'x4');
  c = Sudoku.comboStep(c, 9999, true); assert.equal(c.n, 5, 'x5: the entry at 0 is 9999 ms old, still inside');
  c = Sudoku.comboStep(c, 10000, true); assert.equal(c.n, 5, 'the entry at 0 is now 10 s old and drops out');
});

test('sudoku combo: slow entries never combo; the window slides', () => {
  let c = null;
  for (const t of [0, 5500, 11000, 16500, 22000]) { c = Sudoku.comboStep(c, t, true); assert.equal(c.n, 0, 'at ' + t); }
  c = Sudoku.comboStep(null, 0, true);
  c = Sudoku.comboStep(c, 9000, true);
  c = Sudoku.comboStep(c, 12000, true);
  assert.equal(c.n, 0, 'the entry at 0 has left the window at 12 s: only 2 inside');
  c = Sudoku.comboStep(c, 15000, true);
  assert.equal(c.n, 3, '9, 12 and 15 s are inside one window');
});

test('sudoku combo: a wrong entry resets it (notes and erases are never passed in)', () => {
  let c = null;
  c = Sudoku.comboStep(c, 0, true);
  c = Sudoku.comboStep(c, 1000, true);
  c = Sudoku.comboStep(c, 2000, false);
  assert.deepEqual(c, { times: [], n: 0 });
  c = Sudoku.comboStep(c, 3000, true);
  c = Sudoku.comboStep(c, 4000, true);
  assert.equal(c.n, 0, 'only 2 since the wrong one');
  c = Sudoku.comboStep(c, 5000, true);
  assert.equal(c.n, 3);
});

test('sudoku v1.20.0: a cell counts once for a combo (erase or undo, then the same right digit, adds nothing)', () => {
  const counted = new Array(81).fill(0);
  assert.equal(Sudoku.countEntry(counted, 5, true), true, 'first right digit counts');
  assert.equal(Sudoku.countEntry(counted, 5, true), false, 'the same cell again: no');
  assert.equal(Sudoku.countEntry(counted, 6, false), false, 'a wrong digit never counts');
  assert.equal(Sudoku.countEntry(counted, 6, true), true, 'then the right one does');
  // The farm v1.19.2 allowed: enter, erase, enter the same right digit, 3 times in 10 s = "Combo x3".
  let c = null;
  for (const t of [0, 1000, 2000]) if (Sudoku.countEntry(counted, 7, true)) c = Sudoku.comboStep(c, t, true);
  assert.equal(c.n, 0, 'one cell three times is one entry, not a combo');
  // Old saves: right digits already on the board have counted.
  const sol = AS_SOL, puz = sol.map((d, i) => (i < 10 ? d : 0)), vals = puz.slice();
  vals[20] = sol[20]; vals[21] = (sol[21] % 9) + 1;
  const from = Sudoku.countedFrom(vals, puz, sol);
  assert.equal(from[20], 1); assert.equal(from[21], 0); assert.equal(from[3], 0, 'givens are not counted');
});

test('sudoku v1.20.0: a digit never replaces another; Assist locks right digits; erase and givens', () => {
  const sol = AS_SOL, puz = sol.map((d, i) => (i === 0 ? d : 0)), v = puz.slice();
  v[1] = sol[1];                     // right
  v[2] = (sol[2] % 9) + 1;           // wrong
  const B = (i, d, a) => Sudoku.blockEntry(v, puz, sol, i, d, a);
  assert.equal(B(0, 3, false), 'given');
  assert.equal(B(3, 4, false), null, 'empty cell: any digit');
  assert.equal(B(1, 4, false), 'filled', 'normal: right digit, erase first');
  assert.equal(B(2, 4, false), 'filled', 'normal: wrong digit, the same answer (it never tells)');
  assert.equal(B(1, sol[1], false), 'filled');
  assert.equal(B(1, 0, false), null, 'normal: erase works');
  assert.equal(B(2, 0, false), null);
  assert.equal(B(1, 4, true), 'locked', 'Assist: right digit is locked');
  assert.equal(B(1, 0, true), 'locked', 'Assist: and cannot be erased');
  assert.equal(B(2, 4, true), 'filled', 'Assist: a wrong digit is as in normal mode');
  assert.equal(B(2, 0, true), null);
});

test('sudoku v1.20.0: Assist best times use their own level; puzzle codes are unchanged (pinned)', () => {
  assert.equal(Sudoku.bestKey('expert', false), 'expert');
  assert.equal(Sudoku.bestKey('expert', true), 'expert-assist');
  assert.equal(Sudoku.bestKey('expert', false), 'expert', 'v1.347.0 Assist shading alone is not helped: plain key');
  assert.equal(Sudoku.bestKey('expert', undefined), 'expert', 'a save with no helped flag: plain key');
  const h = require('crypto').createHash('sha256');
  for (const L of ['E', 'M', 'H', 'K', 'X', 'S', 'Z']) for (let n = 0; n < 12; n++) {
    const g = Sudoku.fromCode(L + '-' + n);
    h.update(L + n + g.puzzle.join('') + g.solution.join(''));
  }
  for (const L of ['K', 'X', 'S', 'Z']) h.update(Sudoku.fromCode('D-20261204-' + L).puzzle.join(''));
  h.update(Sudoku.dailyCode('easy', new Date(2026, 11, 4)));
  assert.equal(h.digest('hex').slice(0, 16), 'dbe72b4e49944ad1', 'same puzzles as v1.19.2');
});

// A solved grid, for Assist and unit checks.
const AS_SOL = '812753649943682175675491283154237896369845721287169534521974368438526917796318452'.split('').map(Number);
const inUnitOf = (i, k) => (i / 9 | 0) === (k / 9 | 0) || i % 9 === k % 9 || Sudoku.BOX[i] === Sudoku.BOX[k];

test('sudoku assist: a row, column or box is shaded only when all 9 cells hold the right digit', () => {
  // One hole in every row, column and box, so nothing is complete.
  const holes = [0, 12, 24, 28, 40, 52, 56, 68, 80];
  const v = AS_SOL.slice(); holes.forEach((i) => { v[i] = 0; });
  let s = Sudoku.assistShade(v, AS_SOL, 0);
  assert.equal(s.done.filter(Boolean).length, 0, 'every unit has a hole: nothing shaded');
  assert.equal(s.zone.filter(Boolean).length, 0, 'no digit chosen: no zone');
  // A partial row stays clear: row 0 has 8 of 9.
  assert.ok(!s.done[1] && !s.done[8], 'partial row 0 is not shaded');
  // Filling cell 0 correctly completes row 0, column 0 and box 0, and only those.
  v[0] = AS_SOL[0];
  s = Sudoku.assistShade(v, AS_SOL, 0);
  for (let i = 0; i < 81; i++) assert.equal(s.done[i], inUnitOf(i, 0), 'cell ' + i);
  assert.deepEqual(Sudoku.completedUnits(v, AS_SOL, 0).map((u) => u.kind), ['row', 'col', 'box']);
  // A wrong digit fills the row but does not shade it.
  v[0] = AS_SOL[0] === 9 ? 1 : AS_SOL[0] + 1;
  s = Sudoku.assistShade(v, AS_SOL, 0);
  assert.equal(s.done.filter(Boolean).length, 0, 'wrong digit: row 0 is full but not shaded');
  assert.deepEqual(Sudoku.completedUnits(v, AS_SOL, 0), []);
});

test('sudoku assist: a chosen digit shades every row, column and box that already has it', () => {
  const v = new Array(81).fill(0);
  v[0] = 5;           // row 0, column 0, box 0
  v[40] = 5;          // row 4, column 4, box 4
  const s = Sudoku.assistShade(v, AS_SOL, 5);
  for (let i = 0; i < 81; i++) assert.equal(s.zone[i], inUnitOf(i, 0) || inUnitOf(i, 40), 'cell ' + i);
  // Clear cells (where a 5 can go): 7 rows x 7 columns, minus the 8 such cells in boxes 0 and 4.
  assert.equal(s.zone.filter((z) => !z).length, 49 - 8);
  assert.ok(!s.zone[60] && !s.zone[80] && s.zone[20] && s.zone[30], 'cells 60 and 80 are open for 5; 20 (box 0) and 30 (box 4) are not');
  assert.equal(Sudoku.assistShade(v, AS_SOL, 7).zone.filter(Boolean).length, 0, 'a digit not on the board shades nothing');
  assert.equal(s.done.filter(Boolean).length, 0, 'an almost empty board has no complete unit');
});

// ---------- Letter Sums ----------
const Letters = require('../games/letters/letters.js');
const sameMap = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

test('letters: solver finds SEND + MORE = MONEY, and only that', () => {
  const p = { op: '+', terms: ['SEND', 'MORE'], result: 'MONEY' };
  const r = Letters.solve(p, { limit: 5 });
  assert.equal(r.count, 1);
  assert.deepEqual(r.solution, { S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8, Y: 2 });
  assert.ok(Letters.checks(p, r.solution));
  assert.equal(Letters.badColumns(p, r.solution), 0);
  // Without the no-leading-zero rule there would be more; with a clash, none.
  assert.equal(Letters.solve({ op: '+', terms: ['A', 'A'], result: 'A' }, { limit: 5 }).count, 1, 'A + A = A only for 0');
  assert.equal(Letters.solve({ op: '+', terms: ['AB', 'AB'], result: 'AB' }, { limit: 5 }).count, 0);
  assert.equal(Letters.solve({ op: '+', terms: ['AB', 'CD'], result: 'EF' }, { limit: 2 }).count, 2, 'counts stop at the limit');
});

test('letters: 100 seeds per level each have exactly one answer, the stored one', () => {
  for (const lv of [1, 2, 3, 4]) {
    const cfg = Letters.LEVELS[lv];
    for (let s = 0; s < 100; s++) {
      const g = Letters.fromCode(`S${lv}-${s}`);
      assert.ok(Letters.valid(g.puzzle), `S${lv}-${s} valid shape`);
      assert.equal(g.puzzle.terms.length, cfg.terms[0].length);
      const n = Letters.letters(g.puzzle).length;
      assert.ok(n >= cfg.letters[0] && n <= cfg.letters[1], `S${lv}-${s}: ${n} letters`);
      const r = Letters.solve(g.puzzle, { limit: 2 });
      assert.equal(r.count, 1, `S${lv}-${s} unique`);
      assert.ok(sameMap(r.solution, g.solution) && Letters.checks(g.puzzle, g.solution), `S${lv}-${s} stored answer`);
      assert.ok(/^[A-J]+$/.test(g.puzzle.terms.join('') + g.puzzle.result));
    }
  }
});

test('letters: twist codes give about 1 in 6 puzzles with a proven no-solution', () => {
  for (const lv of [1, 2, 3, 4]) {
    let none = 0;
    for (let s = 0; s < 120; s++) {
      const g = Letters.fromCode(`S${lv}N-${s}`);
      if (g.noSolution) {
        none++;
        assert.equal(g.solution, null);
        assert.equal(Letters.solve(g.puzzle, { limit: 1 }).count, 0, `S${lv}N-${s} has no answer`);
        assert.ok(Letters.valid(g.puzzle));
      } else {
        assert.equal(Letters.solve(g.puzzle, { limit: 2 }).count, 1);
        assert.ok(sameMap(Letters.fromCode(`S${lv}-${s}`).solution, g.solution), 'a solvable twist puzzle is the plain one');
      }
    }
    assert.ok(none >= 10 && none <= 35, `level ${lv}: ${none} of 120 have no answer`);
  }
  for (let s = 0; s < 60; s++) assert.equal(Letters.fromCode(`S2-${s}`).noSolution, false, 'never without the twist');
});

test('letters: codes are deterministic and parse in friendly forms', () => {
  const a = Letters.fromCode('S2-01234');
  Math.random(); Letters.fromCode('S4-777');
  const b = Letters.fromCode('s2 1234');
  assert.deepEqual(a.puzzle, b.puzzle);
  assert.equal(b.code, 'S2-01234');
  // Pinned: catches any change that would break codes already shared.
  assert.deepEqual(a.puzzle, { op: '+', terms: ['HJIC', 'CGJE'], result: 'IIIGH' });
  assert.equal(Letters.parseCode('S3N-7').code, 'S3N-00007');
  assert.equal(Letters.parseCode('S301234').code, 'S3-01234');
  for (const bad of ['', 'S5-1', 'S0-1', 'X2-1', 'S2-123456', 'M2-1', 'S2']) assert.equal(Letters.parseCode(bad), null, bad);
  const seen = new Set();
  for (let s = 0; s < 20; s++) seen.add(JSON.stringify(Letters.fromCode(`S3-${s}`).puzzle));
  assert.equal(seen.size, 20);
  assert.match(Letters.randomCode(4, true, () => 0.5), /^S4N-50000$/);
});

test('letters: daily code is stable for a local date and differs by level', () => {
  const d = new Date(2026, 11, 3, 9, 0), e = new Date(2026, 11, 3, 23, 59);
  assert.equal(Letters.dailyCode(1, d), 'S1-16633');
  assert.equal(Letters.dailyCode(1, e), 'S1-16633');
  assert.equal(Letters.dailyCode(4, d), 'S4-49490');
  assert.notEqual(Letters.dailyCode(1, new Date(2026, 11, 4)), 'S1-16633');
  assert.equal(Letters.parseCode(Letters.dailyCode(2, d)).twist, false, 'the daily never has the twist');
});

test('letters: hints never contradict the answer', () => {
  const rng = Letters.mulberry32(99);
  for (const lv of [1, 2, 3, 4]) {
    for (let s = 0; s < 40; s++) {
      const g = Letters.fromCode(`S${lv}-${s}`), ls = Letters.letters(g.puzzle);
      for (let t = 0; t < 4; t++) {
        const map = {};
        ls.forEach((l) => { const r = rng(); map[l] = r < 0.3 ? g.solution[l] : r < 0.45 ? Math.floor(rng() * 10) : null; });
        const fixed = {};
        ls.forEach((l) => { if (map[l] === g.solution[l]) fixed[l] = map[l]; });
        const pr = Letters.propagate(g.puzzle, fixed);
        ls.forEach((l) => assert.ok(pr.dom[l] & (1 << g.solution[l]), `S${lv}-${s} ${l} keeps ${g.solution[l]}`));
        const h = Letters.hint(g.puzzle, map, g.solution);
        if (!h) { assert.ok(ls.every((l) => map[l] === g.solution[l])); continue; }
        if (h.letter) {
          assert.ok(h.digits.includes(g.solution[h.letter]), `hint "${h.text}" includes the answer`);
          assert.notEqual(map[h.letter], g.solution[h.letter], 'never hints a letter already right');
        }
      }
    }
  }
  const m = Letters.hint({ op: '+', terms: ['SEND', 'MORE'], result: 'MONEY' }, {}, { S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8, Y: 2 });
  assert.equal(m.letter, 'M');
  assert.match(m.text, /one digit longer.*M, must be 1/);
});

test('letters: generation is fast enough for a phone (p95 per level)', () => {
  for (const lv of [1, 2, 3, 4]) {
    const ts = [];
    for (let s = 0; s < 100; s++) { const t = process.hrtime.bigint(); Letters.fromCode(`S${lv}N-${1000 + s}`); ts.push(Number(process.hrtime.bigint() - t) / 1e6); }
    ts.sort((a, b) => a - b);
    assert.ok(ts[94] < 60, `level ${lv} p95 ${ts[94].toFixed(1)} ms (phone ~5x)`);
  }
});

// ---------- Hidden Sums ----------
const Hidden = require('../games/hidden/hidden.js');
const hsig = (L) => L.cells.map((c) => c.key).join(',');
const fits = (L, clues) => L.cells.every((c) => clues[c.key] == null || clues[c.key] === c.v);

test('hidden: 8653 / 7 = 1236 r 1 is laid out the school way', () => {
  const L = Hidden.layoutD(8653, 7), w = L.work;
  assert.equal(w.q, 1236); assert.equal(w.r, 1);
  assert.deepEqual(w.steps.map((s) => [s.P, s.prod]), [[8, 7], [16, 14], [25, 21], [43, 42]]);
  const grid = [];
  for (let r = 0; r < L.rows; r++) grid.push(Array(L.cols).fill(' '));
  L.cells.forEach((c) => { grid[c.r][c.c] = String(c.v); });
  L.marks.forEach((m) => { grid[m.r][m.c] = m.t; });
  assert.deepEqual(grid.map((r) => r.join('').replace(/\s+$/, '')), [
    '  1236', '7)8653', '  7', '  16', '  14', '   25', '   21', '    43', '    42', '     1']);
  assert.deepEqual(L.rules.map((r) => [r.r, r.c0, r.c1]), [[2, 2, 2], [4, 2, 3], [6, 3, 4], [8, 4, 5]]);
});

test('hidden: the working matches real long division for many random pairs', () => {
  const rng = Hidden.mulberry32(99);
  let n = 0;
  for (let t = 0; t < 4000; t++) {
    const d = 1 + Math.floor(rng() * 999), N = 1 + Math.floor(rng() * 9999999);
    const w = Hidden.workD(N, d);
    const q = Math.floor(N / d);
    if (!w) { assert.ok(q === 0 || /0/.test(String(q)), `${N}/${d} refused only for a 0 in the quotient`); continue; }
    n++;
    assert.equal(w.q, q, `${N}/${d} quotient`); assert.equal(w.r, N % d, `${N}/${d} remainder`);
    w.steps.forEach((s) => { assert.ok(s.x >= 1 && s.x <= 9 && s.prod === s.x * d && s.R >= 0 && s.R < d); });
  }
  assert.ok(n > 300, 'enough pairs had no 0 in the quotient: ' + n);
  const m = Hidden.layoutM(327, 47);
  assert.deepEqual([m.work.parts, m.work.S], [[2289, 1308], 15369]);
  assert.equal(Hidden.layoutM(327, 40), null, 'a 0 in the bottom number is refused');
});

test('hidden: the solver agrees with brute force (Division L1, Multiplication L1-L2)', () => {
  const brute = (mode, p, clues) => {
    const s = hsig(p.layout), [A, B] = mode === 'D' ? [[1000, 9999], [1, 9]] : [[10, 999], [1, 99]];
    let n = 0;
    for (let a = A[0]; a <= A[1]; a++) for (let b = B[0]; b <= B[1]; b++) {
      const L = Hidden.layout(mode, a, b);
      if (L && hsig(L) === s && fits(L, clues)) n++;
    }
    return n;
  };
  for (const [mode, lv] of [['D', 1], ['M', 1], ['M', 2]]) {
    for (let s = 0; s < 6; s++) {
      const p = Hidden.fromCode(`${mode}${lv}-${s}`);
      assert.equal(brute(mode, p, p.clues), 1, `${p.code} brute force finds one answer`);
      const fewer = Object.assign({}, p.clues);
      delete fewer[Object.keys(fewer)[0]];
      assert.equal(Hidden.count(mode, p.layout, fewer, { limit: 1e9 }), brute(mode, p, fewer), `${p.code} counts agree with one clue less`);
    }
  }
});

test('hidden: 100 seeds per level each have exactly one answer, the stored one', () => {
  for (const mode of ['D', 'M']) for (const lv of [1, 2, 3, 4]) {
    for (let s = 0; s < 100; s++) {
      const p = Hidden.fromCode(`${mode}${lv}-${s}`);
      const sols = [];
      const n = Hidden.count(mode, p.layout, p.clues, { limit: 3, onSol: (a, b) => sols.push([a, b]) });
      assert.equal(n, 1, `${p.code} has exactly one answer`);
      assert.deepEqual(sols[0], [p.a, p.b], `${p.code} the one answer is the stored one`);
      const L = Hidden.layout(mode, p.a, p.b);
      assert.ok(hsig(L) === hsig(p.layout) && fits(L, p.clues), `${p.code} stored answer fits shape and clues`);
      assert.ok(Hidden.boxes(p).length > Object.keys(p.clues).length, `${p.code} more boxes than clues`);
      if (mode === 'D') assert.ok(p.layout.cells.filter((c) => c.g === 'q').every((c) => c.v > 0));
      else assert.ok(!/0/.test(String(p.b)));
    }
  }
});

test('hidden: codes are deterministic and parse in friendly forms', () => {
  assert.deepEqual(Hidden.parseCode('d2 1234'), { mode: 'D', level: 2, seed: 1234, code: 'D2-01234' });
  assert.equal(Hidden.parseCode('M3#7').code, 'M3-00007');
  assert.equal(Hidden.parseCode('D201234').code, 'D2-01234');
  for (const bad of ['', 'D5-1', 'X2-1', 'S2-01234', 'D2-123456', null]) assert.equal(Hidden.parseCode(bad), null, String(bad));
  const g1 = Hidden.generate('D', 3, Hidden.mulberry32(5)), g2 = Hidden.generate('D', 3, Hidden.mulberry32(5));
  assert.deepEqual([g1.a, g1.b, g1.clues], [g2.a, g2.b, g2.clues]);
  const a = Hidden.fromCode('M2-00042');
  assert.equal(Hidden.fromCode('m2 42'), a, 'same code, same puzzle');
  assert.notEqual(Hidden.fromCode('D2-00042').a, Hidden.fromCode('D2-00043').a);
});

test('hidden: daily code is stable for a local date and differs by mode and level', () => {
  const d = new Date(2026, 11, 3, 9), e = new Date(2026, 11, 3, 23);
  assert.equal(Hidden.dailyCode('D', 2, d), Hidden.dailyCode('D', 2, e));
  assert.match(Hidden.dailyCode('M', 4, d), /^M4-\d{5}$/);
  assert.notEqual(Hidden.dailyCode('D', 2, d), Hidden.dailyCode('D', 2, new Date(2026, 11, 4)));
  const seeds = new Set(['D', 'M'].flatMap((m) => [1, 2, 3, 4].map((l) => Hidden.dailyCode(m, l, d).slice(3))));
  assert.ok(seeds.size >= 7, 'seeds differ by mode and level');
});

test('hidden: hints never contradict the answer', () => {
  const rng = Hidden.mulberry32(7);
  for (const mode of ['D', 'M']) for (const lv of [1, 2, 3, 4]) {
    for (let s = 0; s < 25; s++) {
      const p = Hidden.fromCode(`${mode}${lv}-${s}`), bx = Hidden.boxes(p);
      for (let t = 0; t < 4; t++) {
        const grid = {};
        bx.forEach((c) => { const r = rng(); if (r < 0.4) grid[c.key] = c.v; else if (r < 0.55) grid[c.key] = Math.floor(rng() * 10); });
        const h = Hidden.stepHint(p, grid);
        if (!h) { assert.ok(bx.every((c) => grid[c.key] === c.v)); continue; }
        const c = bx.find((x) => x.key === h.key);
        assert.ok(c && grid[c.key] !== c.v, `${p.code}: hints a box that is not right yet`);
        assert.ok(Function('return ' + h.eq.replace(/\?/g, '(' + h.ans + ')'))(), `${p.code}: "${h.eq}" holds with ? = ${h.ans}`);
        const v = c.g === 'q' || c.g === 'b' ? h.ans : Math.floor(h.ans / 10 ** c.pos) % 10;
        assert.equal(v, c.v, `${p.code}: "${h.text}" gives the box's digit`);
        assert.ok(h.text.includes('?'));
      }
    }
  }
  const full = Hidden.fromCode('D1-00001'), all = {};
  Hidden.boxes(full).forEach((c) => { all[c.key] = c.v; });
  assert.equal(Hidden.stepHint(full, all), null);
  assert.equal(Hidden.wrongBoxes(full, all), 0);
  const one = Object.assign({}, all), k = Object.keys(one)[0];
  one[k] = (one[k] + 1) % 10;
  assert.equal(Hidden.wrongBoxes(full, one), 1, 'counts a wrong box');
});

test('hidden: generation is fast enough for a phone (p95 per level)', () => {
  for (const mode of ['D', 'M']) for (const lv of [1, 2, 3, 4]) {
    const ts = [];
    for (let s = 0; s < 100; s++) { const t = process.hrtime.bigint(); Hidden.fromCode(`${mode}${lv}-${5000 + s}`); ts.push(Number(process.hrtime.bigint() - t) / 1e6); }
    ts.sort((a, b) => a - b);
    console.log(`# hidden ${mode}${lv}: p50 ${ts[49].toFixed(1)} ms, p95 ${ts[94].toFixed(1)} ms, max ${ts[99].toFixed(1)} ms`);
    assert.ok(ts[94] < 60, `${mode}${lv} p95 ${ts[94].toFixed(1)} ms (phone ~5x, want < 300 ms)`);
  }
});

test('letters: firstWrongColumn finds the lowest column with a wrong filled letter (LET-2)', () => {
  const p = { op: '+', terms: ['SEND', 'MORE'], result: 'MONEY' };
  const sol = Letters.solve(p, { limit: 2 }).solution;
  assert.equal(Letters.firstWrongColumn(p, sol, sol), -1);
  assert.equal(Letters.firstWrongColumn(p, {}, sol), -1, 'nothing filled: nothing wrong');
  const m = Object.assign({}, sol);
  m.M = (sol.M + 1) % 10;   // M is only in the top columns (MORE's 4th, MONEY's 5th)
  assert.equal(Letters.firstWrongColumn(p, m, sol), 3);
  m.D = (sol.D + 1) % 10;   // D: the ones column
  assert.equal(Letters.firstWrongColumn(p, m, sol), 0);
});
