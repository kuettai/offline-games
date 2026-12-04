// Builds js/words/words-data.js, the shared dictionary of Middle Letter, Codewords
// and Word Hunt, from the public-domain 12dicts lists (Alan Beale, packaged as
// Alt12Dicts by Kevin Atkinson; see LICENSES.md). Not shipped.
//   Sources (download into one folder first):
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/3esl.txt
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/2of12full.txt
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/2of12id.txt
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/2of4brif.txt
// Run: node tools/words/build.js <source dir>
//
// common (answers): lower-case a-z words of 3-15 letters that are in 3esl.txt
//   (3 ESL dictionaries) and listed by at least 3 of the 12 dictionaries in
//   2of12full.txt, plus their regular inflections from 2of12id.txt (not the
//   rare "-", archaic "@", uncountable "~" or less-preferred "(...)" forms),
//   when the lemma is in 4+ dictionaries and the form is also in 2of4brif.txt.
// valid (accepted): common, plus every lower-case a-z word of 3-15 letters in
//   the four files (all 2of12id forms, rare ones included).
// block.txt removes words: "!word" from both lists, "word" from common only.
const fs = require('fs');
const path = require('path');
const src = process.argv[2];
if (!src) { console.error('usage: node tools/words/build.js <source dir>'); process.exit(1); }
const OUT = path.join(__dirname, '../../js/words/words-data.js');
const ok = (w) => /^[a-z]{3,15}$/.test(w);
const lines = (f) => fs.readFileSync(path.join(src, f), 'latin1').split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));
const block = fs.readFileSync(path.join(__dirname, 'block.txt'), 'utf8').split(/\r?\n/)
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const ENDS = ['', 's', 'es', 'ed', 'd', 'ing', 'er', 'ers', 'y', 'ier', 'iest'];
const forms = (list) => new Set(list.flatMap((w) => {
  const stems = [w];
  if (/e$/.test(w)) stems.push(w.slice(0, -1));                   // rape -> raping
  if (/[^aeiou][aeiou][bcdfgklmnprstvz]$/.test(w)) stems.push(w + w.slice(-1));   // slut -> slutty
  return stems.flatMap((s) => ENDS.map((e) => s + e));
}));
const never = forms(block.filter((l) => l.startsWith('!')).map((l) => l.slice(1)));
const notCommon = forms(block.map((l) => l.replace(/^!/, '')));
for (const w of never) notCommon.add(w);

const count = new Map();
for (const l of lines('2of12full.txt')) {
  const m = /^\s*(\d+):.*\s(\S+)$/.exec(l);
  if (m) count.set(m[2], parseInt(m[1], 10));
}
const esl = new Set(lines('3esl.txt').map((w) => w.trim()));
const brif = lines('2of4brif.txt').map((w) => w.trim());
const brifSet = new Set(brif);

const common = new Set();
const valid = new Set();
const commonLemma = (w) => esl.has(w) && (count.get(w) || 0) >= 3;
for (const w of esl) if (commonLemma(w)) common.add(w);
for (const l of lines('2of12id.txt')) {
  const m = /^(-?)([a-z]+)(?: \{[^}]*\})? [NVA]\??:(.*)$/.exec(l);
  if (!m) continue;
  const rare = m[1] === '-', lemma = m[2];
  valid.add(lemma);
  // Forms: split on spaces and "|" and "/"; strip braces.
  const rest = m[3].replace(/\{[^}]*\}/g, ' ');
  const good = !rare && commonLemma(lemma) && count.get(lemma) >= 4;
  for (const tok of rest.split(/[\s|/]+/)) {
    if (!tok) continue;
    const bare = tok.replace(/[()~@+\-!?]/g, '');
    valid.add(bare);
    if (good && /^[a-z]+$/.test(tok) && brifSet.has(tok)) common.add(tok);   // plain, preferred, and in 2of4brif
  }
}
for (const w of count.keys()) valid.add(w);
for (const w of esl) valid.add(w);
for (const w of brif) valid.add(w);

const C = [...common].filter((w) => ok(w) && !notCommon.has(w) && !never.has(w)).sort();
const cset = new Set(C);
const X = [...valid].filter((w) => ok(w) && !never.has(w) && !cset.has(w)).sort();

// Grouped by length, one string per length, no separators: a word is found by
// binary search with no parsing at load.
function pack(list) {
  const by = {};
  for (const w of list) (by[w.length] = by[w.length] || []).push(w);
  return Object.keys(by).map((n) => `    ${n}: '${by[n].join('')}'`).join(',\n');
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `// Shared dictionary for Middle Letter, Codewords and Word Hunt. Built by
// tools/words/build.js from the public-domain 12dicts lists (see LICENSES.md).
// common: ${C.length} everyday words (answers). extra: ${X.length} more accepted words.
// Each list is grouped by word length: one sorted string per length, no separators.
// Blocked words (tools/words/block.txt) are in neither list.
(function (root) {
  var D = {
  common: {
${pack(C)}
  },
  extra: {
${pack(X)}
  }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.WordData = D;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('common', C.length, 'extra', X.length, 'bytes', fs.statSync(OUT).size);
