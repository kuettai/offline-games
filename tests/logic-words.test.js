// Logic tests for the word games (v1.10.0): the shared dictionary, Middle Letter,
// Codewords and Word Hunt. Run: node --test tests/logic-words.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Dict = require('../js/words/dict.js');
const Hive = require('../games/hive/hive.js');
const CW = require('../games/codewords/codewords.js');
const WH = require('../games/wordhunt/wordhunt.js');

const BLOCK = fs.readFileSync(path.join(__dirname, '../tools/words/block.txt'), 'utf8').split(/\r?\n/)
  .filter((l) => l && !l.startsWith('#'));
const NEVER = BLOCK.filter((l) => l.startsWith('!')).map((l) => l.slice(1)).filter((w) => /^[a-z]{3,15}$/.test(w));
const NOT_ANSWER = BLOCK.map((l) => l.replace(/^!/, '')).filter((w) => /^[a-z]{3,15}$/.test(w));
const ms = (f) => { const t = process.hrtime.bigint(); const r = f(); return [Number(process.hrtime.bigint() - t) / 1e6, r]; };
const p95 = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.95) - 1];

test('dictionary: lookups, lists sorted, blocked words in neither list', () => {
  for (const w of ['cat', 'plays', 'played', 'running', 'zebra', 'quiz']) assert.ok(Dict.isCommon(w), w);
  for (const w of ['aardvark', 'abaci']) { assert.ok(Dict.isValid(w), w); assert.ok(!Dict.isCommon(w), w); }
  for (const w of ['xqzt', 'aaaa', '', 'ca']) assert.ok(!Dict.isValid(w), w);
  assert.ok(Dict.isValid('CAT'), 'case does not matter');
  for (const w of NEVER) assert.ok(!Dict.isValid(w) && !Dict.isValid(w + 's'), 'blocked: ' + w);
  for (const w of NOT_ANSWER) assert.ok(!Dict.isCommon(w), 'never an answer: ' + w);
  for (let n = 3; n <= Dict.MAX; n++) {
    for (const kind of ['common', 'extra']) {
      const l = Dict.list(kind, n);
      for (let i = 1; i < l.length; i++) assert.ok(l[i - 1] < l[i], kind + ' ' + n + ' sorted');
    }
  }
  assert.ok(Dict.list('common', 5).length > 2000);
});

test('hive: 100 seeds: answers use the centre, only the 7 letters, are common, not blocked, a pangram, 20-60 words', () => {
  const never = new Set(NOT_ANSWER);
  for (let s = 0; s < 100; s++) {
    // v1.13.0: the letters come from all common answers (20-60, as before); the scored
    // answers are the common band of those (tests/logic-tune.test.js).
    const p = Object.assign({}, Hive.fromCode('V-' + s));
    p.answers = Hive.generate(s).answers;
    p.total = p.answers.reduce((t, w) => t + Hive.score(w), 0);
    assert.ok(p, 'puzzle ' + s);
    assert.equal(new Set(p.letters).size, 7);
    assert.ok(!p.letters.includes('s'), 'no S');
    assert.ok(p.answers.length >= Hive.MIN_WORDS && p.answers.length <= Hive.MAX_WORDS, s + ': ' + p.answers.length);
    assert.ok(p.pangrams.length >= 1, 'has a pangram');
    let total = 0;
    for (const w of p.answers) {
      assert.ok(w.length >= 4 && w.includes(p.center), w);
      assert.ok([...w].every((c) => p.letters.includes(c)), w);
      assert.ok(Dict.isCommon(w) && !never.has(w), w);
      assert.ok(Hive.check(p, w, []).ok, w);
      total += Hive.score(w);
    }
    assert.equal(total, p.total);
    // Every common word that fits the rules is in the answer list.
    assert.deepEqual(Hive.answersFor(p.letters.reduce((m, c) => m | (1 << (c.charCodeAt(0) - 97)), 0), p.center.charCodeAt(0) - 97), p.answers);
  }
});

test('hive: scoring, checks, ranks, hints', () => {
  assert.equal(Hive.score('acid'), 1);
  assert.equal(Hive.score('addict'), 6);
  const p = Hive.fromCode('V-2');
  const pan = p.pangrams[0];
  assert.equal(Hive.score(pan), pan.length + 7);
  assert.equal(Hive.check(p, 'abc', []).why, 'short');
  assert.equal(Hive.check(p, p.answers[0], [p.answers[0]]).why, 'found');
  const outer = p.outer.join('');
  assert.equal(Hive.check(p, outer.slice(0, 4), []).why, 'center');
  assert.equal(Hive.check(p, 'zzzz' + p.center, []).why, 'letters');
  assert.equal(Hive.rank(p, 0).name, 'Starter');
  assert.equal(Hive.rank(p, p.total).name, 'Full hive');
  assert.equal(Hive.rank(p, Math.ceil(p.total * 0.55)).name, 'Brilliant');
  const h = Hive.hints(p, []);
  assert.equal(Object.values(h.two).reduce((a, b) => a + b, 0), p.answers.length);
  assert.equal(Object.values(Hive.hints(p, p.answers).two).length, 0);
});

test('hive: codes deterministic, daily stable, fast', () => {
  assert.deepEqual(Hive.parseCode(' v 42 '), { seed: 42, easy: false, code: 'V-00042' });
  assert.equal(Hive.parseCode('V-123456'), null);
  assert.equal(Hive.parseCode('W-123'), null);
  const a = Hive.fromCode('V-04242'), b = Hive.fromCode('V-4242');
  assert.deepEqual(a.answers, b.answers);
  const d = new Date(2026, 11, 3, 9), d2 = new Date(2026, 11, 3, 23), d3 = new Date(2026, 11, 4, 1);
  assert.equal(Hive.dailyCode(d), Hive.dailyCode(d2));
  assert.notEqual(Hive.dailyCode(d), Hive.dailyCode(d3));
  assert.equal(Hive.dailyCode(d), 'V-' + Dict.pad5(Dict.hash('20261203V') % 100000));
  // Pinned: rebuilding the dictionary would change these (a MAJOR bump).
  assert.equal(Hive.fromCode('V-00002').letters.join(''), 'iacdept');
  assert.equal(Hive.generate(2).answers.length, 45);
  const ts = [];
  for (let s = 5000; s < 5100; s++) ts.push(ms(() => Hive.fromCode('V-' + s))[0]);
  assert.ok(p95(ts) < 60, 'hive p95 ' + p95(ts).toFixed(1) + ' ms');
});

test('codewords: lists well formed; every grid word is common; 50 per level have exactly one answer', () => {
  for (const level of [1, 2, 3, 4, 5, 6, 7]) {
    const n = CW.listSize(level), size = CW.LEVELS[level].size;
    assert.ok(n >= 300, 'level ' + level + ' list size ' + n);
    for (let i = 0; i < n; i++) {
      const p = CW.fromCode(CW.formatCode(level, i));
      assert.equal(p.grid.length, size * size);
      assert.ok(Object.keys(p.given).length >= CW.LEVELS[level].start);
      for (const s of p.slots) {
        const w = s.cells.map((c) => p.grid[c]).join('');
        assert.ok(w.length >= 3 && Dict.isCommon(w), p.code + ' ' + w);
      }
      for (const k in p.given) assert.equal(p.key[k], p.given[k]);
      // Each number is one letter, each letter one number.
      assert.equal(new Set(Object.values(p.key)).size, p.count);
    }
    for (let i = 0; i < 50; i++) {
      const p = CW.fromCode(CW.formatCode(level, i));
      const r = CW.solve(p.nums, p.size, p.given, 2);
      assert.equal(r.count, 1, p.code + ' unique');
      for (const k in p.key) assert.equal(r.first[k], p.key[k], p.code + ' answer');
    }
  }
});

const EASY = new Set(fs.readFileSync(path.join(__dirname, '../tools/codewords/easy-words.txt'), 'utf8').split(/\n/).filter(Boolean));
test('codewords Easy: 9 x 9, short common words from the easy band, dense crossings, 8-9 letters given, 50 unique', () => {
  assert.ok(EASY.size >= 1500 && EASY.size <= 3000, 'easy band ' + EASY.size);
  for (const w of EASY) assert.ok(/^[a-z]{3,6}$/.test(w) && Dict.isCommon(w) && !NOT_ANSWER.includes(w), w);
  assert.equal(CW.listSize(4), 300);
  for (let i = 0; i < 300; i++) {
    const p = CW.fromCode(CW.formatCode(4, i));
    assert.equal(p.size, 9);
    const g = Object.keys(p.given).length;
    assert.ok(g >= 8 && g <= 9, p.code + ' given ' + g);
    const inSlots = new Map();
    p.slots.forEach((s) => s.cells.forEach((c) => inSlots.set(c, (inSlots.get(c) || 0) + 1)));
    for (const s of p.slots) {
      const w = s.cells.map((c) => p.grid[c]).join('').toLowerCase();
      assert.ok(w.length >= 3 && w.length <= 6 && EASY.has(w) && !NOT_ANSWER.includes(w) && !NEVER.includes(w), p.code + ' ' + w);
      const cross = s.cells.filter((c) => inSlots.get(c) > 1).length;
      assert.ok(cross >= (w.length === 3 ? 1 : 2), p.code + ' ' + w + ' crosses ' + cross);
    }
  }
  for (let i = 0; i < 50; i++) {
    const p = CW.fromCode(CW.formatCode(4, i * 6));
    const r = CW.solve(p.nums, p.size, p.given, 2);
    assert.equal(r.count, 1, p.code + ' unique');
    for (const k in p.key) assert.equal(r.first[k], p.key[k], p.code + ' answer');
  }
});

test('codewords: v1.10.0 codes Q1-Q3 give the same puzzles; Q5-Q7 are the same grids with more letters', () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/codewords-v1.10.0.json'), 'utf8'));
  assert.ok(Object.keys(fx).length >= 9);
  for (const code in fx) {
    const p = CW.fromCode(code);
    assert.equal(p.nums.join(','), fx[code].nums, code + ' numbers');
    assert.deepEqual(p.given, fx[code].given, code + ' starting letters');
    assert.deepEqual(p.key, fx[code].key, code + ' answer');
  }
  const want = { 5: 6, 6: 5, 7: 4 };
  for (const l of [5, 6, 7]) {
    const base = CW.LEVELS[l].base;
    assert.equal(CW.listSize(l), 300);
    for (let i = 0; i < 300; i += 7) {
      const a = CW.fromCode(CW.formatCode(base, i)), b = CW.fromCode(CW.formatCode(l, i));
      assert.equal(a.nums.join(), b.nums.join());
      assert.deepEqual(a.key, b.key);
      for (const k in a.given) assert.equal(b.given[k], a.given[k]);
      const n = Object.keys(b.given).length;
      assert.ok(n >= want[l] && n > Object.keys(a.given).length, b.code + ' given ' + n);
    }
  }
  // v1.13.0: Easy and Medium play the clued lists Q8, Q9 (Q4, Q5 still open their puzzles).
  assert.deepEqual(CW.TIERS, [8, 9, 6, 7]);
  assert.deepEqual(CW.TIERS.map((l) => CW.LEVELS[l].label), ['Easy', 'Medium', 'Hard', 'Expert']);
  for (const l of [1, 2, 3]) assert.equal(CW.LEVELS[l].tier, l + 4);
});

test('codewords: smart hint picks the number with the most gain', () => {
  const r = Dict.rng(99);
  for (let t = 0; t < 200; t++) {
    const p = CW.fromCode(CW.formatCode(1 + (t % 7), t));
    const key = Object.assign({}, p.given);
    for (let k = 1; k <= p.count; k++) if (!key[k] && r() < 0.4) key[k] = r() < 0.8 ? p.key[k] : 'Q';
    const n = CW.hint(p, key);
    let best = 0;
    for (let k = 1; k <= p.count; k++) best = Math.max(best, CW.hintGain(p, key, k));
    assert.ok(n && CW.hintGain(p, key, n) === best && key[n] !== p.key[n], p.code);
    for (const k in p.given) assert.equal(CW.hintGain(p, key, +k), 0, 'a given number has no gain');
  }
  // By hand: 3x3 frame CAT / C.A / R.. with C and A right: T finishes CAT (10 + 3 + 1 square), R only touches CAR.
  const p = { nums: [1, 2, 3, 2, 0, 0, 4, 0, 0], count: 4, key: { 1: 'C', 2: 'A', 3: 'T', 4: 'R' } };
  p.slots = CW.slots(['C', 'A', 'T', 'A', '#', '#', 'R', '#', '#'], 3);
  assert.equal(CW.hintGain(p, { 1: 'C', 2: 'A' }, 3), 14);
  assert.equal(CW.hintGain(p, { 1: 'C', 2: 'A' }, 4), 14);
  assert.equal(CW.hintGain(p, { 1: 'C' }, 2), 3 + 3 + 2, 'A: two words, two squares, finishes none');
  assert.equal(CW.hint(p, { 1: 'C' }), 2);
  assert.equal(CW.hint(p, p.key), null);
});

test('codewords: word helper lists common words that fit, with repeated numbers and known letters', () => {
  const brute = (nums, key) => {
    const used = {};
    for (const k in key) used[key[k]] = +k;
    return Dict.list('common', nums.length).map((w) => w.toUpperCase()).filter((w) => {
      for (let i = 0; i < nums.length; i++) {
        const k = key[nums[i]];
        if (k ? k !== w[i] : used[w[i]]) return false;
        for (let j = 0; j < nums.length; j++) if ((nums[i] === nums[j]) !== (w[i] === w[j])) return false;
      }
      return true;
    });
  };
  const cases = [
    [[1, 2, 1], {}],                       // EYE, DAD, POP...
    [[1, 2, 1], { 2: 'Y' }],
    [[3, 1, 1, 2], { 3: 'B' }],             // BOOK, BEEF
    [[1, 2, 2, 1], {}],
    [[5, 6, 7, 8, 5], { 6: 'E', 9: 'S' }],  // S held by 9: no open square may be S
    [[1, 2, 3, 4, 5], { 1: 'Z' }]
  ];
  for (const [nums, key] of cases) {
    const f = CW.fits(nums, key, 8), want = brute(nums, key);
    assert.equal(f.total, want.length, JSON.stringify([nums, key]));
    assert.deepEqual(f.words, want.slice(0, 8));
    assert.ok(f.words.length <= 8);
  }
  assert.ok(CW.fits([1, 2, 1], {}, 8).words.includes('EYE') || CW.fits([1, 2, 1], {}, 8).total > 8);
  assert.ok(CW.fits([1, 2, 1], { 2: 'Y' }, 8).words.includes('EYE'));
  assert.ok(!CW.fits([1, 2, 3], { 4: 'C' }, 99).words.some((w) => w.includes('C')), 'a held letter is not used again');
});

test('codewords: solver sees a second answer; codes, daily, checks, hints', () => {
  // A tiny 3x3 frame: CAT across the top, CAR down the left... with no letters given there are many answers.
  const g = 'CAT' + 'A##' + 'R##';
  const nums = [1, 2, 3, 2, 0, 0, 4, 0, 0];
  assert.equal(CW.solve(nums, 3, {}, 2).count, 2, 'many answers without letters');
  assert.deepEqual(CW.slots(g.split(''), 3).map((s) => s.cells), [[0, 1, 2], [0, 3, 6]]);
  assert.deepEqual(CW.parseCode('q2 15'), { level: 2, index: 15, code: 'Q2-0015', known: true });
  assert.equal(CW.parseCode('Q10-1'), null);
  assert.equal(CW.parseCode('Q0-1'), null);
  assert.equal(CW.fromCode('Q1-99999'), null, 'past the end of the list');
  const a = CW.fromCode('Q3-0007'), b = CW.fromCode('Q3-7');
  assert.deepEqual(a.nums, b.nums);
  const d = new Date(2026, 11, 3, 8), d2 = new Date(2026, 11, 3, 22);
  for (const l of [1, 2, 3, 4, 5, 6, 7]) assert.equal(CW.dailyCode(l, d), CW.dailyCode(l, d2));
  assert.notEqual(CW.dailyCode(1, d), CW.dailyCode(1, new Date(2026, 11, 4)));
  const key = Object.assign({}, a.given);
  assert.ok(!CW.solved(a, key));
  const n = CW.hint(a, key);
  assert.ok(n && !key[n]);
  const wrongLetter = a.key[n] === 'Z' ? 'Y' : 'Z';
  assert.deepEqual(CW.wrong(a, Object.assign({}, key, { [n]: wrongLetter })), [n]);
  assert.ok(CW.solved(a, a.key));
  const ts = [];
  for (let i = 0; i < 100; i++) ts.push(ms(() => CW.fromCode(CW.formatCode(1 + (i % 3), i)))[0]);
  assert.ok(p95(ts) < 20, 'codewords load p95 ' + p95(ts).toFixed(1) + ' ms');
});

test('word hunt: solver on a known grid; paths; scores', () => {
  // c a t s
  // o r e d
  // q n i x
  // b l u e
  const tiles = 'catsoredqnixblue'.split('');
  const all = WH.solve(tiles, 4);
  for (const w of ['cat', 'cats', 'car', 'care', 'cared', 'rat', 'red', 'tar']) assert.ok(all.includes(w), 'finds ' + w);
  for (const w of ['cab', 'tub', 'cate']) assert.ok(!all.includes(w), 'not ' + w);
  // Brute force: every valid word of 3-8 letters with a path is found, and nothing else.
  const brute = [];
  for (let n = 3; n <= 8; n++) Dict.list('valid', n).forEach((w) => { if (WH.pathOf(tiles, 4, w)) brute.push(w); });
  assert.deepEqual(all.filter((w) => w.length <= 8), brute.sort());
  assert.deepEqual(WH.pathOf(tiles, 4, 'cat'), [0, 1, 2]);
  assert.equal(WH.pathOf(tiles, 4, 'cac'), null, 'a tile once per word');
  assert.equal(WH.pathOf(tiles, 4, 'cs'), null);
  assert.equal(WH.spell(tiles, [8, 13]), 'qul');
  assert.ok(WH.adjacent(4, 0, 5) && !WH.adjacent(4, 0, 2) && !WH.adjacent(4, 3, 4));
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9].map((n) => WH.score('x'.repeat(n))), [1, 2, 4, 6, 9, 12, 15]);
  const g = { tiles, size: 4 };
  assert.equal(WH.check(g, 'ca', []).why, 'short');
  assert.equal(WH.check(g, 'cab', []).why, 'path');
  assert.equal(WH.check(g, 'cat', ['cat']).why, 'found');
  assert.equal(WH.check(g, 'tac', []).why, 'notword');
  assert.ok(WH.check(g, 'cats', []).ok);
});

// Speed: the work a grid takes (WordHunt.WORK: dictionary words looked at plus path steps tried) is the same on every
// run, so it is checked first and never depends on how busy the machine is. WH_BUDGET is the p95 work of these 100
// seeds at v1.205.1 plus 25%. Wall time is still checked (p95 under 40 / 80 ms) on a quiet machine; when the 1-minute
// load average is over a quarter of the cores, the wall limit widens 5x. 5 x 5 read about 44-52 ms alone (limit 80).
const WH_BUDGET = { 4: 315860, 5: 763310 };
test('word hunt: generated grids hold enough words; codes; daily; fast', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4;
  for (const size of WH.SIZES) {
    const ts = [], ws = [];
    for (let s = 0; s < 100; s++) {
      const u = WH.WORK.u, [t, g] = ms(() => WH.generate(size, 3000 + s));
      ws.push(WH.WORK.u - u); ts.push(t);
      assert.equal(g.tiles.length, size * size);
      assert.ok(g.common.length >= WH.MIN_WORDS[size], size + 'x' + size + ' seed ' + s + ': ' + g.common.length);
      g.common.forEach((w) => assert.ok(Dict.isCommon(w) && WH.pathOf(g.tiles, size, w)));
    }
    const wallMax = (size === 4 ? 40 : 80) * (busy ? 5 : 1);
    assert.ok(p95(ws) <= WH_BUDGET[size], size + 'x' + size + ' p95 work ' + p95(ws) + ' (budget ' + WH_BUDGET[size] + ')');
    assert.ok(p95(ts) < wallMax, size + 'x' + size + ' p95 ' + p95(ts).toFixed(1) + ' ms (limit ' + wallMax + ' ms' + (busy ? ', machine busy' : '') + ')');
  }
  assert.deepEqual(WH.parseCode('g5 77'), { size: 5, seed: 77, code: 'G5-00077' });
  assert.equal(WH.parseCode('G6-1'), null);
  assert.deepEqual(WH.fromCode('G4-00123').tiles, WH.generate(4, 123).tiles);
  assert.equal(WH.fromCode('G4-00007').tiles.join(''), 'maxtntlwerrbdeoa', 'pinned grid');
  const d = new Date(2026, 11, 3, 7), d2 = new Date(2026, 11, 3, 21);
  assert.equal(WH.dailyCode(4, d), WH.dailyCode(4, d2));
  assert.notEqual(WH.dailyCode(4, d), WH.dailyCode(5, d));
});

test('menu and stats: the three games are in the Word group, have Continue lines and are registered', () => {
  const Menu = require('../js/menu.js');
  const Stats = require('../js/stats.js');
  const ids = Menu.GAMES.filter((g) => g.group === 'word').map((g) => g.id);
  assert.deepEqual(ids, ['word', 'hive', 'codewords', 'wordhunt']);
  const byId = (id) => Menu.GAMES.find((g) => g.id === id);
  const saved = {
    'og.hive.v1': { code: 'V-00002', found: ['acid', 'tide'], full: false },
    'og.codewords.v1': { code: 'Q1-0003', solved: false, elapsed: 65000, history: [[1]] },
    'og.wordhunt.v1': { code: 'G4-00007', found: ['are'], over: false }
  };
  const get = (k) => saved[k] || null;
  assert.deepEqual(byId('hive').open(get), { code: 'V-00002', time: '2 words' });
  assert.deepEqual(byId('codewords').open(get), { code: 'Q1-0003', time: '01:05' });
  assert.deepEqual(byId('wordhunt').open(get), { code: 'G4-00007', time: '1 word' });
  assert.equal(byId('hive').open(() => ({ code: 'V-1', found: ['a'], full: true })), null, 'a full hive is not in progress');
  assert.equal(byId('wordhunt').open(() => ({ code: 'G4-1', found: ['are'], over: true })), null, 'an ended grid is not in progress');
  for (const id of ['hive', 'codewords', 'wordhunt']) {
    assert.ok(byId(id).daily, id + ' has a daily');
    assert.ok(Stats.games().some((g) => g.id === id), id + ' registered in Stats');
  }
});
