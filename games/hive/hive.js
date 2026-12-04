// Middle Letter logic (no DOM): seeded puzzles, codes, daily, word checks, score, ranks, hints.
// Seven letters, one in the centre. Words have 4+ letters, use the centre letter,
// and only the seven letters (any of them more than once).
// A code V-<seed> always builds the same letters and centre from the shared
// dictionary (js/words/), so the dictionary is frozen: rebuilding it is a MAJOR bump.
// v1.13.0: a hive is scored and ranked on its COMMON answers only (games/hive/common.js);
// any other valid word that fits is a bonus word (shown apart, no points). Easy hives,
// B-<seed>, have 12-25 common answers. Old V shares keep their letters, but their
// rank may differ (fewer words count, lower thresholds).
(function (root) {
  'use strict';
  var Dict = root.Dict || (typeof require === 'function' ? require('../../js/words/dict.js') : null);
  var COMMON = root.HiveCommon || (typeof require === 'function' ? require('./common.js') : null);
  var MAX_SEED = 100000;
  var MIN_WORDS = 20, MAX_WORDS = 60;   // V: all common-list answers (as in v1.8.0; picks the letters)
  var EASY_MIN = 12, EASY_MAX = 25;     // B: common-band answers
  var MIN_CORE = 10;                    // V: topped up to this many scored words
  var A = 97;

  // Ranks by share of the puzzle's total (common-band) score. Our own names.
  // v1.13.0: lower; Brilliant (puzzle done) at 55%.
  var RANKS = [
    { name: 'Starter', at: 0 }, { name: 'Warming up', at: 0.02 }, { name: 'Busy', at: 0.05 },
    { name: 'Good', at: 0.08 }, { name: 'Strong', at: 0.12 }, { name: 'Sharp', at: 0.18 },
    { name: 'Great', at: 0.26 }, { name: 'Superb', at: 0.38 }, { name: 'Brilliant', at: 0.55 },
    { name: 'Full hive', at: 1 }
  ];

  // Binary search in the band's packed string for this length.
  function isCommon(w) {
    var n = w.length, s = COMMON && COMMON[n];
    if (!s) return false;
    var lo = 0, hi = s.length / n - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, x = s.substr(mid * n, n);
      if (x === w) return true;
      if (x < w) lo = mid + 1; else hi = mid - 1;
    }
    return false;
  }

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

  // Easy (B codes): a pangram from the band, centres in a seeded order, until the
  // band answers number EASY_MIN-EASY_MAX. Do not change: shared B codes would change.
  function generateEasy(seed) {
    var r = Dict.rng((seed * 2246822519 + 777) >>> 0), t = table();
    var pool = t.pangrams.filter(function (i) { return isCommon(t.words[i]); });
    for (var tries = 0; tries < 500; tries++) {
      var w = t.words[pool[Math.floor(r() * pool.length)]];
      var mask = bits(w), letters = [];
      for (var b = 0; b < 26; b++) if (mask & (1 << b)) letters.push(b);
      for (var i = letters.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = letters[i]; letters[i] = letters[j]; letters[j] = x; }
      for (var k = 0; k < 7; k++) {
        var ans = answersFor(mask, letters[k]).filter(isCommon);
        if (ans.length >= EASY_MIN && ans.length <= EASY_MAX) {
          var outer = letters.filter(function (l) { return l !== letters[k]; }).sort(function (a, b) { return a - b; });
          return { center: String.fromCharCode(A + letters[k]), outer: outer.map(function (l) { return String.fromCharCode(A + l); }), answers: ans };
        }
      }
    }
    return null;
  }

  // V-<seed> (v1.8.0 letters) and B-<seed> (v1.13.0 Easy).
  function formatCode(seed, easy) { return (easy ? 'B-' : 'V-') + Dict.pad5(seed); }
  function parseCode(text) {
    var m = /^\s*([VB])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[2], 10), easy = m[1].toUpperCase() === 'B';
    return { seed: seed, easy: easy, code: formatCode(seed, easy) };
  }
  // The scored words: the band answers, every pangram, and (V only) the shortest
  // other answers until there are MIN_CORE.
  function core(all) {
    var out = all.filter(function (w) { return isCommon(w) || isPangram(w); });
    var rest = all.filter(function (w) { return out.indexOf(w) < 0; })
      .sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); });
    while (out.length < MIN_CORE && rest.length) out.push(rest.shift());
    return out.sort();
  }
  var memo = {};
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    if (memo[c.code]) return memo[c.code];
    var g = c.easy ? generateEasy(c.seed) : generate(c.seed);
    if (!g) return null;
    var answers = c.easy ? g.answers : core(g.answers);
    var total = 0, pangrams = [];
    answers.forEach(function (w) { total += score(w); if (isPangram(w)) pangrams.push(w); });
    return (memo[c.code] = { code: c.code, seed: c.seed, easy: c.easy, center: g.center, outer: g.outer,
      letters: [g.center].concat(g.outer), answers: answers, pangrams: pangrams, total: total });
  }
  function randomCode(rnd, easy) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED), easy); }
  function dailyCode(date, easy) { return formatCode(Dict.hash(Dict.dateKey(date) + (easy ? 'B' : 'V')) % MAX_SEED, easy); }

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
      // v1.13.0: a valid word that is not one of the scored (common) answers is a bonus word.
      return Dict.isValid(w) ? { ok: true, bonus: true, score: 0, pangram: isPangram(w) }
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

  // Hint table: words still to find, counted by their first two letters, by length,
  // and by first letter x length (grid[letter][length], v1.13.0).
  function hints(p, found) {
    var two = {}, len = {}, grid = {};
    p.answers.forEach(function (w) {
      if (found.indexOf(w) >= 0) return;
      var k = w.slice(0, 2), f = w[0], n = w.length;
      two[k] = (two[k] || 0) + 1;
      len[n] = (len[n] || 0) + 1;
      grid[f] = grid[f] || {};
      grid[f][n] = (grid[f][n] || 0) + 1;
    });
    return { two: two, len: len, grid: grid };
  }

  var Hive = { MAX_SEED: MAX_SEED, MIN_WORDS: MIN_WORDS, MAX_WORDS: MAX_WORDS, EASY_MIN: EASY_MIN, EASY_MAX: EASY_MAX,
    MIN_CORE: MIN_CORE, RANKS: RANKS, isCommon: isCommon, generate: generate, generateEasy: generateEasy,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode,
    dateKey: Dict.dateKey, check: check, score: score, isPangram: isPangram, points: points,
    rank: rank, rankIndex: rankIndex, hints: hints, answersFor: answersFor, table: table };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hive;
  else root.Hive = Hive;
})(typeof window !== 'undefined' ? window : globalThis);
