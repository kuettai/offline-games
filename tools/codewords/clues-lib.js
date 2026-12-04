// One clue per Codewords word, for tools/codewords/build.js and the tests. Not shipped.
// const clue = require('./clues-lib.js')(<WordNet dict folder>);  clue('WALKED') -> 'Went on foot' | null
// Order: our own clues (curated-clues.txt, and the base word's clue in the same form:
// CATS from CAT), then the names set (names.js), then WordNet (wordnet-clues.js).
// null: no clue, or a word kept out of new grids ('-' in curated-clues.txt).
const fs = require('fs');
const path = require('path');
const Dict = require('../../js/words/dict.js');
const NAMES = require('./names.js');

function curated() {
  const out = new Map();
  for (const l of fs.readFileSync(path.join(__dirname, 'curated-clues.txt'), 'utf8').split('\n')) {
    if (!l || l[0] === '#') continue;
    const m = /^([a-z]+) (?:([nvx]) )?(.+)$/.exec(l.trim());
    if (!m) throw new Error('curated-clues.txt: ' + l);
    out.set(m[1], { kind: m[2] || 'x', text: m[3] === '-' ? null : m[3] });
  }
  return out;
}

module.exports = function clues(wordnetDir) {
  const wn = require('./wordnet-clues.js')(wordnetDir, { isValid: Dict.isValid });
  const own = curated();
  // Last guard, the same rule as tests/logic-tune.test.js: no word of the clue is the
  // answer or starts with its stem.
  function holds(c, w) {
    const stem = w.length >= 6 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w;
    return c.toLowerCase().split(/[^a-z]+/).some((t) => t.length >= 3 && (t === w || t.startsWith(stem)));
  }
  function clue(word) {
    const c = raw(word), w = String(word).toLowerCase();
    return c && !holds(c, w) ? c : null;
  }
  function raw(word) {
    const w = String(word).toLowerCase(), W = w.toUpperCase();
    if (own.has(w)) return own.get(w).text;
    if (NAMES[W] && !Dict.isCommon(w)) return NAMES[W];
    // Our clue for the base word, put in this form; when that is not safe by rule,
    // WordNet's clue for this word, else our base clue tagged "(pl.)", "(past)" ...
    let later = null;
    for (const b of wn.bases(w)) {
      const c = own.get(b.lemma);
      if (!c) continue;
      if (!c.text) return null;
      if ((c.kind === 'n' && b.form === 'pl' && b.pos === 'n') || (c.kind === 'v' && b.pos === 'v' && /^v[3dg]$/.test(b.form))) {
        const t = wn.inflect(c.text, b.form, b.pos);
        if (t && t.length <= 44 && !wn.leaks(t, [w, b.lemma])) return t;
        if (!later) later = wn.tagged(c.text, b.form);
      }
    }
    const c = wn(w);
    if (c && c.length <= 44) return c;
    return later && later.length <= 44 ? later : null;
  }
  clue.leaks = wn.leaks;
  clue.curated = own;
  return clue;
};
module.exports.NAMES = NAMES;
