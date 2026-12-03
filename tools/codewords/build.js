// Builds games/codewords/lists.js: pre-made Codewords grids, per level. Not shipped.
// Run: node tools/codewords/build.js <per-level count> [12dicts dir]   (for example 300)
//
// Levels (see games/codewords/codewords.js LEVELS):
//   1-3  v1.10.0 grids (9, 11, 13 squares a side) with their own starting letters.
//   4    Easy: 9 x 9, only words from tools/codewords/easy-words.txt (3-6 letters,
//        very common), dense crossings, about 8 starting letters.
//   5-7  Medium, Hard, Expert: the SAME grids as levels 1-3 (entry n of list 5 is
//        entry n of list 1), plus extra starting letters stored in lists 5-7.
// easy-words.txt is made once from 12dicts (the [12dicts dir] argument, with
// 3esl.txt and 2of12full.txt) when it is missing; see easyWords() below.
//
// Each grid is filled by placing everyday words (js/words common list) so they
// cross: a new letter may not touch another word's letter side-on, so every
// run of 2+ white squares is one placed word. Then the solver in
// games/codewords/codewords.js reveals letters until the grid has exactly one
// answer over the whole accepted word list.
//
// THE LISTS ARE APPEND-ONLY: a code Q<level>-<n> is entry n. Existing entries
// are kept; new ones go at the end (the seed walk continues from seeds.json).
const fs = require('fs');
const path = require('path');
const Dict = require('../../js/words/dict.js');
const OUT = path.join(__dirname, '../../games/codewords/lists.js');
const SEEDS = path.join(__dirname, 'seeds.json');
const EASY = path.join(__dirname, 'easy-words.txt');
const want = parseInt(process.argv[2] || '0', 10);
if (!want) { console.error('usage: node tools/codewords/build.js <per-level count> [12dicts dir]'); process.exit(1); }

let lists = {};
if (fs.existsSync(OUT)) {
  global.CodewordsLists = undefined;
  lists = require(OUT);
}
for (let l = 1; l <= 7; l++) lists[l] = lists[l] || [];

// The Easy word band. 12dicts has no frequency list, so "very common" is:
// in 3esl.txt (all three ESL dictionaries), listed by all 12 dictionaries in
// 2of12full.txt, and used as a word inside at least 2 of 2of12full's
// multi-word entries ("ball" in "beach ball", "crystal ball"), which keeps
// out rare-but-listed words like "alms" or "daub". Then the -s/-es/-ed/-d
// forms that are in the common list, all 3-6 letters, all in Dict common
// (so blocked words are out).
function easyWords(src) {
  if (fs.existsSync(EASY)) return fs.readFileSync(EASY, 'utf8').split(/\n/).filter((w) => /^[a-z]+$/.test(w));
  if (!src) { console.error('easy-words.txt is missing: pass the 12dicts folder'); process.exit(1); }
  const count = new Map(), phrase = new Map();
  for (const l of fs.readFileSync(path.join(src, '2of12full.txt'), 'latin1').split(/\r?\n/)) {
    const m = /^\s*(\d+):\s*\d+\s+\S+\s+\S+\s+\S+\s+(.+)$/.exec(l);
    if (!m) continue;
    const e = m[2].trim();
    if (/^[a-z]+$/.test(e)) count.set(e, +m[1]);
    else for (const t of e.toLowerCase().split(/[\s-]+/)) phrase.set(t, (phrase.get(t) || 0) + 1);
  }
  const esl = new Set(fs.readFileSync(path.join(src, '3esl.txt'), 'latin1').split(/\r?\n/).map((w) => w.trim()));
  const out = new Set();
  for (let n = 3; n <= 6; n++) {
    for (const w of Dict.list('common', n)) {
      if (!esl.has(w) || (count.get(w) || 0) < 12 || (phrase.get(w) || 0) < 2) continue;
      for (const e of ['', 's', 'es', 'ed', 'd']) if ((w + e).length <= 6 && Dict.isCommon(w + e)) out.add(w + e);
    }
  }
  const list = [...out].sort();
  fs.writeFileSync(EASY, list.join('\n') + '\n');
  return list;
}
const easySet = new Set(easyWords(process.argv[3]).map((w) => w.toUpperCase()));
global.CodewordsLists = lists;
const CW = require('../../games/codewords/codewords.js');
const seeds = fs.existsSync(SEEDS) ? JSON.parse(fs.readFileSync(SEEDS, 'utf8')) : { 1: 1, 2: 1, 3: 1 };
seeds[4] = seeds[4] || 1;

// Rules per level: grid size and the least number of different letters a grid needs.
// Easy: max word length, the least crossings per word, and the most starting letters.
const RULE = { 1: { size: 9, letters: 18, fill: 0.50 }, 2: { size: 11, letters: 22, fill: 0.52 }, 3: { size: 13, letters: 25, fill: 0.52 },
  4: { size: 9, letters: 15, fill: 0.46, maxLen: 6, easy: true, cross: 2, maxStart: 9 } };

// Index: length:pos:letter -> words.
function index(words) {
  const byKey = new Map(), all = [];
  for (const W of words) {
    const n = W.length;
    all.push(W);
    for (let i = 0; i < n; i++) {
      const k = n + ':' + i + ':' + W[i];
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(W);
    }
  }
  return { byKey, all };
}
const commonIx = index([].concat(...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => Dict.list('common', n).map((w) => w.toUpperCase()))));
const easyIx = index([...easySet]);

function fill(size, r, rule) {
  const { byKey, all: allWords } = rule && rule.easy ? easyIx : commonIx;
  const maxLen = (rule && rule.maxLen) || size;
  const g = new Array(size * size).fill(null);
  const at = (rr, cc) => (rr < 0 || cc < 0 || rr >= size || cc >= size) ? undefined : g[rr * size + cc];
  const placed = [];
  function can(word, r0, c0, dir) {
    const dr = dir === 'd' ? 1 : 0, dc = dir === 'a' ? 1 : 0, n = word.length;
    if (r0 < 0 || c0 < 0 || r0 + dr * (n - 1) >= size || c0 + dc * (n - 1) >= size) return -1;
    if (at(r0 - dr, c0 - dc)) return -1;
    if (at(r0 + dr * n, c0 + dc * n)) return -1;
    let cross = 0;
    for (let i = 0; i < n; i++) {
      const rr = r0 + dr * i, cc = c0 + dc * i, ch = g[rr * size + cc];
      if (ch) { if (ch !== word[i]) return -1; cross++; continue; }
      if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return -1;   // side-on neighbours
    }
    if (cross === n) return -1;
    return cross;
  }
  function put(word, r0, c0, dir) {
    const dr = dir === 'd' ? 1 : 0, dc = dir === 'a' ? 1 : 0;
    for (let i = 0; i < word.length; i++) g[(r0 + dr * i) * size + c0 + dc * i] = word[i];
    placed.push({ word, r0, c0, dir });
  }
  const usedWords = new Set();
  // First word: a long one across the middle row.
  const longs = allWords.filter((w) => w.length >= Math.min(size, maxLen) - 2 && w.length <= Math.min(size, maxLen));
  const first = longs[Math.floor(r() * longs.length)];
  put(first, Math.floor(size / 2) - (r() < 0.5 ? 1 : 0) * 2, Math.floor(r() * (size - first.length + 1)), 'a');
  usedWords.add(first);
  let fails = 0;
  while (fails < 400) {
    const pw = placed[Math.floor(r() * placed.length)];
    const i = Math.floor(r() * pw.word.length);
    const pr = pw.r0 + (pw.dir === 'd' ? i : 0), pc = pw.c0 + (pw.dir === 'a' ? i : 0);
    const dir = pw.dir === 'a' ? 'd' : 'a';
    const L = 3 + Math.floor(r() * (Math.min(size, maxLen) - 2));
    const k = Math.floor(r() * L);
    const r0 = dir === 'd' ? pr - k : pr, c0 = dir === 'a' ? pc - k : pc;
    const list = byKey.get(L + ':' + k + ':' + pw.word[i]);
    if (!list || r0 < 0 || c0 < 0) { fails++; continue; }
    const have = new Set(g.filter(Boolean));
    let best = null, bestScore = -1;
    const start = Math.floor(r() * list.length);
    let seen = 0;
    for (let q = 0; q < list.length && seen < 40; q++) {
      const w = list[(start + q) % list.length];
      if (usedWords.has(w)) continue;
      const cross = can(w, r0, c0, dir);
      if (cross < 0) continue;
      seen++;
      let fresh = 0;
      for (const ch of new Set(w)) if (!have.has(ch)) fresh++;
      const sc = rule && rule.easy ? cross * 4 + fresh + r() : fresh * 3 + cross * 2 + r();
      if (sc > bestScore) { bestScore = sc; best = w; }
    }
    if (!best) { fails++; continue; }
    put(best, r0, c0, dir);
    usedWords.add(best);
    fails = 0;
  }
  return g.map((ch) => ch || '#');
}

function gridOk(grid, size, rule) {
  const sl = CW.slots(grid, size);
  if (!sl.every((s) => Dict.isCommon(s.cells.map((i) => grid[i]).join('')))) return false;
  if (!rule.easy) return true;
  // Easy: every word is in the easy band and crosses at least rule.cross others (3-letter words: 1).
  const inSlots = new Map();
  sl.forEach((s) => s.cells.forEach((i) => inSlots.set(i, (inSlots.get(i) || 0) + 1)));
  return sl.every((s) => easySet.has(s.cells.map((i) => grid[i]).join('')) &&
    s.cells.filter((i) => inSlots.get(i) > 1).length >= (s.cells.length === 3 ? 1 : rule.cross));
}

function makeOne(level, index, seed) {
  const rule = RULE[level], size = rule.size;
  const r = Dict.rng((seed * 2246822519 + level) >>> 0);
  let grid = null;
  for (let t = 0; t < 400; t++) {
    const g = fill(size, r, rule);
    const letters = new Set(g.filter((ch) => ch !== '#')).size;
    const white = g.filter((ch) => ch !== '#').length / g.length;
    if (letters >= rule.letters && white >= rule.fill && gridOk(g, size, rule)) { grid = g; break; }
  }
  if (!grid) return null;
  const nb = CW.numbering(grid, level, index);
  const nums = grid.map((ch) => (ch === '#' ? 0 : nb.num[ch]));
  // Starting letters: seeded picks, then more until the answer is unique.
  const letters = Object.keys(nb.num);
  const known = {};
  const freq = {};
  grid.forEach((ch) => { if (ch !== '#') freq[ch] = (freq[ch] || 0) + 1; });
  const order = letters.slice().sort((a, b) => freq[b] - freq[a]);
  const pool = order.slice(0, Math.max(6, Math.ceil(order.length / 2)));
  while (Object.keys(known).length < CW.LEVELS[level].start) {
    const ch = pool[Math.floor(r() * pool.length)];
    known[nb.num[ch]] = ch;
  }
  for (let round = 0; round < 26; round++) {
    const res = CW.solve(nums, size, known, 2, 400000);
    if (rule.maxStart && Object.keys(known).length > rule.maxStart) return null;
    if (!res.gaveUp && res.count === 1) {
      const ok = Object.keys(nb.key).every((k) => res.first[k] === nb.key[k]);
      if (!ok) throw new Error('solver found another answer only');
      return grid.join('') + '|' + Object.values(known).sort().join('');
    }
    // Reveal a letter the two answers disagree on (or the most common hidden one).
    let pick = null;
    if (!res.gaveUp && res.count === 2) {
      const other = Object.keys(nb.key).find((k) => res.first[k] !== nb.key[k]) ? res.first : res.second;
      const diff = Object.keys(nb.key).filter((k) => other[k] !== nb.key[k]);
      diff.sort((a, b) => freq[nb.key[b]] - freq[nb.key[a]]);
      pick = diff[0];
    } else {
      pick = order.map((ch) => String(nb.num[ch])).find((k) => !known[k]);
    }
    known[pick] = nb.key[pick];
  }
  return null;
}

for (const level of [1, 2, 3, 4]) {
  const t0 = Date.now();
  while (lists[level].length < want) {
    const index = lists[level].length;
    const e = makeOne(level, index, seeds[level]++);
    if (e) {
      lists[level].push(e);
      const rev = e.split('|')[1].length;
      if (index % 10 === 0) console.log('level', level, 'entry', index, 'reveals', rev, ((Date.now() - t0) / (index + 1) | 0) + ' ms each');
    }
  }
}

// Levels 5-7: extra starting letters for entry n of levels 1-3, up to the level's
// start count (at least one more). The extras are the most frequent hidden letters.
for (const level of [5, 6, 7]) {
  const base = CW.LEVELS[level].base;
  while (lists[level].length < Math.min(want, lists[base].length)) {
    const n = lists[level].length;
    const [g, given] = lists[base][n].split('|');
    const freq = {};
    for (const ch of g) if (ch !== '#') freq[ch] = (freq[ch] || 0) + 1;
    const hidden = Object.keys(freq).filter((ch) => given.indexOf(ch) < 0).sort((a, b) => freq[b] - freq[a] || (a < b ? -1 : 1));
    const add = Math.max(1, CW.LEVELS[level].start - given.length);
    lists[level].push(hidden.slice(0, add).sort().join(''));
  }
}

fs.writeFileSync(SEEDS, JSON.stringify(seeds) + '\n');
const body = [1, 2, 3, 4, 5, 6, 7].map((l) => `    ${l}: [\n${lists[l].map((e) => `      '${e}'`).join(',\n')}\n    ]`).join(',\n');
fs.writeFileSync(OUT, `// Codewords grids, built by tools/codewords/build.js from the shared dictionary.
// Levels 1-4, entry: grid letters row by row (# = black square), "|", the starting letters.
// Levels 5-7, entry: extra starting letters for entry n of level 1-3 (same grid).
// APPEND-ONLY: a code Q<level>-<n> is entry n. Never reorder, remove or edit an entry.
(function (root) {
  var L = {
${body}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.CodewordsLists = L;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('sizes', [1, 2, 3, 4, 5, 6, 7].map((l) => lists[l].length).join(' '), 'bytes', fs.statSync(OUT).size);
