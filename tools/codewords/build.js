// Builds games/codewords/lists.js: pre-made Codewords grids, per level. Not shipped.
// Run: node tools/codewords/build.js <per-level count>   (for example 200)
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
const want = parseInt(process.argv[2] || '0', 10);
if (!want) { console.error('usage: node tools/codewords/build.js <per-level count>'); process.exit(1); }

let lists = { 1: [], 2: [], 3: [] };
if (fs.existsSync(OUT)) {
  global.CodewordsLists = undefined;
  lists = require(OUT);
}
global.CodewordsLists = lists;
const CW = require('../../games/codewords/codewords.js');
const seeds = fs.existsSync(SEEDS) ? JSON.parse(fs.readFileSync(SEEDS, 'utf8')) : { 1: 1, 2: 1, 3: 1 };

// Rules per level: grid size and the least number of different letters a grid needs.
const RULE = { 1: { size: 9, letters: 18, fill: 0.50 }, 2: { size: 11, letters: 22, fill: 0.52 }, 3: { size: 13, letters: 25, fill: 0.52 } };

// Index: length:pos:letter -> words.
const byKey = new Map();
const allWords = [];
for (let n = 3; n <= 13; n++) {
  for (const w of Dict.list('common', n)) {
    const W = w.toUpperCase();
    allWords.push(W);
    for (let i = 0; i < n; i++) {
      const k = n + ':' + i + ':' + W[i];
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(W);
    }
  }
}

function fill(size, r) {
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
  const longs = allWords.filter((w) => w.length >= size - 2 && w.length <= size);
  const first = longs[Math.floor(r() * longs.length)];
  put(first, Math.floor(size / 2) - (r() < 0.5 ? 1 : 0) * 2, Math.floor(r() * (size - first.length + 1)), 'a');
  usedWords.add(first);
  let fails = 0;
  while (fails < 400) {
    const pw = placed[Math.floor(r() * placed.length)];
    const i = Math.floor(r() * pw.word.length);
    const pr = pw.r0 + (pw.dir === 'd' ? i : 0), pc = pw.c0 + (pw.dir === 'a' ? i : 0);
    const dir = pw.dir === 'a' ? 'd' : 'a';
    const L = 3 + Math.floor(r() * (size - 2));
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
      const sc = fresh * 3 + cross * 2 + r();
      if (sc > bestScore) { bestScore = sc; best = w; }
    }
    if (!best) { fails++; continue; }
    put(best, r0, c0, dir);
    usedWords.add(best);
    fails = 0;
  }
  return g.map((ch) => ch || '#');
}

function gridOk(grid, size) {
  return CW.slots(grid, size).every((s) => Dict.isCommon(s.cells.map((i) => grid[i]).join('')));
}

function makeOne(level, index, seed) {
  const rule = RULE[level], size = rule.size;
  const r = Dict.rng((seed * 2246822519 + level) >>> 0);
  let grid = null;
  for (let t = 0; t < 400; t++) {
    const g = fill(size, r);
    const letters = new Set(g.filter((ch) => ch !== '#')).size;
    const white = g.filter((ch) => ch !== '#').length / g.length;
    if (letters >= rule.letters && white >= rule.fill && gridOk(g, size)) { grid = g; break; }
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

for (const level of [1, 2, 3]) {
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

fs.writeFileSync(SEEDS, JSON.stringify(seeds) + '\n');
const body = [1, 2, 3].map((l) => `    ${l}: [\n${lists[l].map((e) => `      '${e}'`).join(',\n')}\n    ]`).join(',\n');
fs.writeFileSync(OUT, `// Codewords grids, built by tools/codewords/build.js from the shared dictionary.
// Entry: grid letters row by row (# = black square), "|", the starting letters.
// APPEND-ONLY: a code Q<level>-<n> is entry n. Never reorder, remove or edit an entry.
(function (root) {
  var L = {
${body}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.CodewordsLists = L;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('sizes', lists[1].length, lists[2].length, lists[3].length, 'bytes', fs.statSync(OUT).size);
