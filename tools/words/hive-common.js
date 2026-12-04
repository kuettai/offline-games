// Builds games/hive/common.js (v1.13.0): the Middle Letter "common band", the words a hive
// is scored and ranked on. Not shipped. Every other valid word is a bonus word.
// Run: node tools/words/hive-common.js <12dicts folder> <WordNet 3.0 dict folder>
//   (12dicts files as in tools/words/build.js; WordNet from wordnetcode.princeton.edu)
//
// A word of 4+ letters in the shared common list (js/words) is in the band when:
//  (a) its base word is very common in 12dicts: in 3esl.txt, listed by all 12
//      dictionaries in 2of12full.txt, and either used in a multi-word entry there
//      ("ball" in "beach ball") or at most 5 letters long; the word is the base
//      or one of its plain forms (-s -es -ed -d -ing -er -ers -est -ies -ied -ly -y)
//      in the common list; or
//  (b) its base word (WordNet's own rules: cats -> cat) is tagged 10+ times in
//      WordNet's sense-tagged texts (the counts in index.sense), a sign of a word
//      people meet often.
// 12dicts has no frequency list, so (a) and (b) are the stand-in for "common".
const fs = require('fs');
const path = require('path');
const Dict = require('../../js/words/dict.js');
const [src, wnDir] = process.argv.slice(2);
if (!src || !wnDir) { console.error('usage: node tools/words/hive-common.js <12dicts dir> <WordNet dict dir>'); process.exit(1); }
const OUT = path.join(__dirname, '../../games/hive/common.js');
const MIN_TAGS = 10, SHORT = 5;

const count = new Map(), phrase = new Map();
for (const l of fs.readFileSync(path.join(src, '2of12full.txt'), 'latin1').split(/\r?\n/)) {
  const m = /^\s*(\d+):\s*\d+\s+\S+\s+\S+\s+\S+\s+(.+)$/.exec(l);
  if (!m) continue;
  const e = m[2].trim();
  if (/^[a-z]+$/.test(e)) count.set(e, +m[1]);
  else for (const t of e.toLowerCase().split(/[\s-]+/)) phrase.set(t, (phrase.get(t) || 0) + 1);
}
const esl = new Set(fs.readFileSync(path.join(src, '3esl.txt'), 'latin1').split(/\r?\n/).map((w) => w.trim()));
const band = new Set();
for (let n = 3; n <= Dict.MAX; n++) {
  for (const w of Dict.list('common', n)) {
    if (!esl.has(w) || (count.get(w) || 0) < 12 || !((phrase.get(w) || 0) >= 1 || w.length <= SHORT)) continue;
    if (w.length >= 4) band.add(w);
    const st = w.replace(/e$/, '');
    for (const f of [w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing', st + 'ing', w + 'er', w + 'ers', st + 'er', st + 'ers', w + 'est',
      w + w.slice(-1) + 'ed', w + w.slice(-1) + 'ing', w.replace(/y$/, 'ies'), w.replace(/y$/, 'ied'), w + 'ly', w + 'y']) {
      if (f !== w && f.length >= 4 && Dict.isCommon(f)) band.add(f);
    }
  }
}
const tags = new Map();
for (const l of fs.readFileSync(path.join(wnDir, 'index.sense'), 'utf8').split('\n')) {
  if (!l) continue;
  const [k, , , c] = l.split(' ');
  const lem = k.slice(0, k.indexOf('%'));
  tags.set(lem, (tags.get(lem) || 0) + +c);
}
const wn = require('../codewords/wordnet-clues.js')(wnDir, { isValid: Dict.isValid });
for (let n = 4; n <= Dict.MAX; n++) {
  for (const w of Dict.list('common', n)) {
    let t = tags.get(w) || 0;
    for (const b of wn.bases(w)) t = Math.max(t, tags.get(b.lemma) || 0);
    if (t >= MIN_TAGS) band.add(w);
  }
}
const by = {};
[...band].sort().forEach((w) => { (by[w.length] = by[w.length] || []).push(w); });
const body = Object.keys(by).map((n) => `    ${n}: '${by[n].join('')}'`).join(',\n');
fs.writeFileSync(OUT, `// Middle Letter common band (v1.13.0), built by tools/words/hive-common.js from 12dicts
// (public domain) and Princeton WordNet 3.0 tag counts (licence in LICENSES.md).
// ${band.size} words of 4+ letters: a hive is scored and ranked on these; any other
// valid word that fits is a bonus word. One sorted string per word length.
(function (root) {
  var C = {
${body}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.HiveCommon = C;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('band', band.size, 'bytes', fs.statSync(OUT).size);
