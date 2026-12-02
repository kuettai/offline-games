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

test('stats: every game in the menu is registered and calls Stats.record', () => {
  const ROOT = path.join(__dirname, '..');
  const menu = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const ids = [...menu.matchAll(/class="card" href="games\/([^/"]+)\/"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 2, 'found menu games: ' + ids);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const id of ids) {
    const def = Stats.get(id);
    assert.ok(def, `game "${id}" in the menu has no Stats.register(...) in js/stats.js`);
    assert.ok(def.name && def.href === `games/${id}/` && Array.isArray(def.fields) && def.fields.length, `${id}: name, href, fields`);
    const dir = path.join(ROOT, 'games', id);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.ok(html.includes('src="../../js/stats.js"'), `${id}/index.html loads js/stats.js`);
    const js = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
    assert.ok(new RegExp(`Stats\\.record\\('${id}'`).test(js), `${id} calls Stats.record('${id}', ...)`);
  }
  assert.deepEqual(Stats.games().map((g) => g.id).filter((g) => !ids.includes(g)), [], 'no registered game is missing from the menu');
  assert.ok(sw.includes("'./js/stats.js'") && sw.includes("'./stats/'"), 'stats files are precached');
});
