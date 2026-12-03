// Word Hive logic (no DOM): seeded puzzles, codes, daily, word checks, score, ranks, hints.
// Seven letters, one in the centre. Words have 4+ letters, use the centre letter,
// and only the seven letters (any of them more than once).
// A code V-<seed> always builds the same puzzle from the shared dictionary
// (js/words/), so the dictionary is frozen: rebuilding it is a MAJOR bump.
(function (root) {
  'use strict';
  var Dict = root.Dict || (typeof require === 'function' ? require('../../js/words/dict.js') : null);
  var MAX_SEED = 100000;
  var MIN_WORDS = 20, MAX_WORDS = 60;
  var A = 97;

  // Ranks by share of the puzzle's total score. Our own names.
  var RANKS = [
    { name: 'Starter', at: 0 }, { name: 'Warming up', at: 0.02 }, { name: 'Busy', at: 0.05 },
    { name: 'Good', at: 0.08 }, { name: 'Strong', at: 0.15 }, { name: 'Sharp', at: 0.25 },
    { name: 'Great', at: 0.40 }, { name: 'Superb', at: 0.55 }, { name: 'Brilliant', at: 0.70 },
    { name: 'Full hive', at: 1 }
  ];

  var W = null;   // { words: [], masks: Int32Array, pangrams: [index] }, built once
  function bits(w) {
    var m = 0;
    for (var i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - A);
    return m;
  }
  function popcount(m) { var n = 0; while (m) { m &= m - 1; n++; } return n; }
  function table() {
    if (W) return W;
    var words = [], masks = [], pangrams = [];
    for (var n = 4; n <= Dict.MAX; n++) {
      Dict.list('common', n).forEach(function (w) {
        var m = bits(w), c = popcount(m);
        if (c > 7) return;
        if (c === 7 && n >= 7 && !(m & (1 << 18))) pangrams.push(words.length);   // no S in the hive
        words.push(w); masks.push(m);
      });
    }
    W = { words: words, masks: new Int32Array(masks), pangrams: pangrams };
    return W;
  }

  function answersFor(mask, center) {
    var t = table(), cbit = 1 << center, out = [], not = ~mask;
    for (var i = 0; i < t.masks.length; i++) {
      var m = t.masks[i];
      if ((m & not) === 0 && (m & cbit)) out.push(t.words[i]);
    }
    return out.sort();
  }

  function score(word) {
    var n = word.length;
    var s = n === 4 ? 1 : n;
    if (popcount(bits(word)) === 7) s += 7;
    return s;
  }
  function isPangram(word) { return popcount(bits(word)) === 7; }

  function generate(seed) {
    var r = Dict.rng((seed * 2654435761 + 12345) >>> 0), t = table();
    for (var tries = 0; tries < 500; tries++) {
      var w = t.words[t.pangrams[Math.floor(r() * t.pangrams.length)]];
      var mask = bits(w), letters = [];
      for (var b = 0; b < 26; b++) if (mask & (1 << b)) letters.push(b);
      // Try the seven centres in a seeded order; take the first with a good answer count.
      for (var i = letters.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = letters[i]; letters[i] = letters[j]; letters[j] = x; }
      for (var k = 0; k < 7; k++) {
        var ans = answersFor(mask, letters[k]);
        if (ans.length >= MIN_WORDS && ans.length <= MAX_WORDS) {
          var outer = letters.filter(function (l) { return l !== letters[k]; }).sort(function (a, b) { return a - b; });
          return { center: String.fromCharCode(A + letters[k]), outer: outer.map(function (l) { return String.fromCharCode(A + l); }), answers: ans };
        }
      }
    }
    return null;
  }

  function formatCode(seed) { return 'V-' + Dict.pad5(seed); }
  function parseCode(text) {
    var m = /^\s*V\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: formatCode(seed) };
  }
  var memo = {};
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    if (memo[c.code]) return memo[c.code];
    var g = generate(c.seed);
    if (!g) return null;
    var total = 0, pangrams = [];
    g.answers.forEach(function (w) { total += score(w); if (isPangram(w)) pangrams.push(w); });
    return (memo[c.code] = { code: c.code, seed: c.seed, center: g.center, outer: g.outer,
      letters: [g.center].concat(g.outer), answers: g.answers, pangrams: pangrams, total: total });
  }
  function randomCode(rnd) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dailyCode(date) { return formatCode(Dict.hash(Dict.dateKey(date) + 'V') % MAX_SEED); }

  // Why a word is not taken, or its score. found: words already found.
  function check(p, word, found) {
    var w = String(word || '').toLowerCase();
    if (w.length < 4) return { ok: false, why: 'short', text: 'Too short: 4 letters or more.' };
    for (var i = 0; i < w.length; i++) {
      if (p.letters.indexOf(w[i]) < 0) return { ok: false, why: 'letters', text: 'Only the seven letters.' };
    }
    if (w.indexOf(p.center) < 0) return { ok: false, why: 'center', text: 'Use the centre letter ' + p.center.toUpperCase() + '.' };
    if (found && found.indexOf(w) >= 0) return { ok: false, why: 'found', text: 'Already found.' };
    if (p.answers.indexOf(w) < 0) {
      return Dict.isValid(w) ? { ok: false, why: 'notlist', text: 'A real word, but not in this hive’s list.' }
        : { ok: false, why: 'notword', text: 'Not in the word list.' };
    }
    return { ok: true, score: score(w), pangram: isPangram(w) };
  }

  function rankIndex(p, pts) {
    var i = 0;
    for (var k = 0; k < RANKS.length; k++) if (pts >= Math.ceil(RANKS[k].at * p.total)) i = k;
    return i;
  }
  function rank(p, pts) { return RANKS[rankIndex(p, pts)]; }
  function points(found) { return found.reduce(function (s, w) { return s + score(w); }, 0); }

  // Hint table: words still to find, counted by their first two letters and by length.
  function hints(p, found) {
    var two = {}, len = {};
    p.answers.forEach(function (w) {
      if (found.indexOf(w) >= 0) return;
      var k = w.slice(0, 2);
      two[k] = (two[k] || 0) + 1;
      len[w.length] = (len[w.length] || 0) + 1;
    });
    return { two: two, len: len };
  }

  var Hive = { MAX_SEED: MAX_SEED, MIN_WORDS: MIN_WORDS, MAX_WORDS: MAX_WORDS, RANKS: RANKS,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode,
    dateKey: Dict.dateKey, check: check, score: score, isPangram: isPangram, points: points,
    rank: rank, rankIndex: rankIndex, hints: hints, answersFor: answersFor, table: table };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hive;
  else root.Hive = Hive;
})(typeof window !== 'undefined' ? window : globalThis);
