// Builds games/word/words.js from the public-domain 12dicts lists (Alan Beale,
// packaged as Alt12Dicts by Kevin Atkinson). Not shipped.
//   Sources (download into one folder first):
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/3esl.txt
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/2of12full.txt
//   https://raw.githubusercontent.com/en-wl/wordlist/v1/alt12dicts/2of4brif.txt
// Run: node tools/word-lists/build.js <source dir>
//
// Answers: 5-letter lowercase words in 3esl.txt (3 ESL dictionaries) that at
// least 3 of the 12 dictionaries in 2of12full.txt list, minus deny.txt, in a
// fixed shuffled order. Valid guesses: every 5-letter lowercase word in the
// three files, minus the slurs in deny.txt.
//
// THE ANSWER LIST IS APPEND-ONLY: a code W-<n> is an index into it. When
// words.js exists, every answer in it is kept in place and new ones only go
// at the end. Never reorder, remove or edit an answer.
const fs = require('fs');
const path = require('path');
const src = process.argv[2];
if (!src) { console.error('usage: node tools/word-lists/build.js <source dir>'); process.exit(1); }
const OUT = path.join(__dirname, '../../games/word/words.js');
const five = (w) => /^[a-z]{5}$/.test(w);
const lines = (f) => fs.readFileSync(path.join(src, f), 'latin1').split(/\r?\n/);
const deny = fs.readFileSync(path.join(__dirname, 'deny.txt'), 'utf8').split(/\r?\n/)
  .filter((l) => l && !l.startsWith('#'));
const never = new Set(deny.filter((l) => l.startsWith('!')).map((l) => l.slice(1)));  // not even a guess
const notAnswer = new Set(deny.map((l) => l.replace(/^!/, '')));

const count = new Map();
for (const l of lines('2of12full.txt')) {
  const p = l.trim().split(/\s+/);
  if (p.length >= 6 && five(p[p.length - 1])) count.set(p[p.length - 1], parseInt(p[0], 10));
}
const esl = lines('3esl.txt').map((w) => w.trim()).filter(five);
const brif = lines('2of4brif.txt').map((w) => w.trim()).filter(five);
const fresh = [...new Set(esl)].filter((w) => (count.get(w) || 0) >= 3 && !notAnswer.has(w)).sort();

// Fixed shuffle (mulberry32, seed 20261202) so the daily word is not alphabetical.
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let answers = [];
if (fs.existsSync(OUT)) {
  const m = fs.readFileSync(OUT, 'utf8').match(/answers: '([a-z]*)'/);
  for (let i = 0; i < m[1].length; i += 5) answers.push(m[1].slice(i, i + 5));
}
const have = new Set(answers);
const add = fresh.filter((w) => !have.has(w));
const rnd = mulberry32(20261202 + answers.length);
for (let i = add.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [add[i], add[j]] = [add[j], add[i]]; }
answers = answers.concat(add);
const ansSet = new Set(answers);
const guesses = [...new Set([...count.keys(), ...esl, ...brif])].filter((w) => !never.has(w) && !ansSet.has(w)).sort();

fs.writeFileSync(OUT, `// Word lists, from the public-domain 12dicts lists (see README "Word" and LICENSES.md).
// Built by tools/word-lists/build.js. answers: ${answers.length} words, 5 letters each, no separators.
// APPEND-ONLY: a code W-<n> is answer number n. Never reorder, remove or edit an answer.
// guesses: other accepted words (${guesses.length}), sorted.
(function (root) {
  var L = {
    answers: '${answers.join('')}',
    guesses: '${guesses.join('')}'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.WordLists = L;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('answers', answers.length, '(+' + add.length + ')', 'guesses', guesses.length);
