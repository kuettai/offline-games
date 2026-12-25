// Word Hunt logic (no DOM): seeded letter grids from our own dice, the solver,
// word paths, scores, codes, daily.
// Words have 3+ letters and follow touching tiles (8 directions), each tile once.
// "Qu" is one tile. A code G<size>-<seed> always builds the same grid.
(function (root) {
  'use strict';
  var Dict = root.Dict || (typeof require === 'function' ? require('../../js/words/dict.js') : null);
  var MAX_SEED = 100000;
  var SIZES = [4, 5];
  var MIN_WORDS = { 4: 40, 5: 90 };   // common words a grid must hold, or it is rolled again

  // Our own dice: six faces each, letters weighted by how often English words use them.
  // Q is always "Qu".
  var DICE4 = [
    'AAEEIO', 'AEIOUY', 'EEEIAO', 'AEIOUE', 'RSTLNE', 'RSTLNA', 'TNSRHD', 'SLRTDN',
    'CMPDBG', 'LNRSTH', 'DGHLMP', 'BCFKPW', 'EIOAST', 'HMRSTW', 'JKQVXZ', 'FGVWYB'
  ];
  var DICE5 = DICE4.concat([
    'AEIOUS', 'ENRSTL', 'CDLMPR', 'AEEIOT', 'NSTRGH', 'EAIONR', 'BDGLPY', 'TRSLCM', 'OUAEIE'
  ]);

  function tileText(t) { return t === 'q' ? 'qu' : t; }
  function roll(size, r) {
    var dice = (size === 5 ? DICE5 : DICE4).slice();
    for (var i = dice.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = dice[i]; dice[i] = dice[j]; dice[j] = x; }
    return dice.map(function (d) { return d[Math.floor(r() * 6)].toLowerCase(); });
  }

  function neighbours(size) {
    var nb = [];
    for (var i = 0; i < size * size; i++) {
      var r = Math.floor(i / size), c = i % size, list = [];
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) list.push(rr * size + cc);
      }
      nb.push(list);
    }
    return nb;
  }

  // Work done, for the speed test (tests/logic-words.test.js): dictionary words looked at plus path steps tried.
  // It only counts; it never changes a result.
  var WORK = { u: 0 };
  // A path of tile indexes that spells word, or null. tiles: letters ('q' = Qu).
  function pathOf(tiles, size, word) {
    var nb = neighbours(size), used = [], path = [];
    word = String(word || '').toLowerCase();
    function go(i, at) {
      var t = tileText(tiles[i]); WORK.u++;
      if (word.substr(at, t.length) !== t) return false;
      used[i] = true; path.push(i);
      var next = at + t.length;
      if (next === word.length) return true;
      for (var k = 0; k < nb[i].length; k++) {
        var j = nb[i][k];
        if (!used[j] && go(j, next)) return true;
      }
      used[i] = false; path.pop();
      return false;
    }
    for (var i = 0; i < tiles.length; i++) if (go(i, 0)) return path.slice();
    return null;
  }
  function spell(tiles, path) { return path.map(function (i) { return tileText(tiles[i]); }).join(''); }
  function adjacent(size, a, b) {
    var dr = Math.abs(Math.floor(a / size) - Math.floor(b / size)), dc = Math.abs(a % size - b % size);
    return a !== b && dr <= 1 && dc <= 1;
  }

  // Every word on the grid. Each dictionary word is first tested against the
  // grid's letters (no allocation), and only the few that pass get a path search.
  function solve(tiles, size, kind) {
    var have = new Int32Array(26), A = 97, hasQ = false;
    tiles.forEach(function (t) { have[t.charCodeAt(0) - A]++; if (t === 'q') { hasQ = true; } });
    var out = [], maxLen = Math.min(Dict.MAX, tiles.length + (hasQ ? tiles.length : 0));
    var cnt = new Int32Array(26);
    for (var n = 3; n <= maxLen; n++) {
      Dict.scan(kind || 'valid', n, function (s, at, len) {
        cnt.fill(0); WORK.u++;
        for (var i = 0; i < len; i++) {
          var c = s.charCodeAt(at + i) - A;
          if (c === 16) {            // q must be "qu" on one tile
            if (s.charCodeAt(at + i + 1) !== 117) return;
            i++;
          }
          if (++cnt[c] > have[c]) return;
        }
        var w = s.substr(at, len);
        if (pathOf(tiles, size, w)) out.push(w);
      });
    }
    return out.sort();
  }

  // Points by length: 3 = 1, 4 = 2, 5 = 4, 6 = 6, 7 = 9, 8 = 12, then 3 more a letter.
  function score(word) {
    var n = word.length;
    return n < 3 ? 0 : n <= 8 ? [1, 2, 4, 6, 9, 12][n - 3] : 12 + 3 * (n - 8);
  }

  function generate(size, seed) {
    var r = Dict.rng((seed * 40503 + size * 7919 + 1) >>> 0), last = null;
    for (var tries = 0; tries < 60; tries++) {
      var tiles = roll(size, r), common = solve(tiles, size, 'common');
      last = { tiles: tiles, common: common };
      if (common.length >= MIN_WORDS[size]) break;
    }
    return last;
  }

  function formatCode(size, seed) { return 'G' + size + '-' + Dict.pad5(seed); }
  function parseCode(text) {
    var m = /^\s*G\s*([45])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var size = +m[1], seed = parseInt(m[2], 10);
    return { size: size, seed: seed, code: formatCode(size, seed) };
  }
  var memo = {};
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    if (memo[c.code]) return memo[c.code];
    var g = generate(c.size, c.seed);
    return (memo[c.code] = { code: c.code, size: c.size, seed: c.seed, tiles: g.tiles, common: g.common });
  }
  function randomCode(size, rnd) { return formatCode(size, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dailyCode(size, date) { return formatCode(size, Dict.hash(Dict.dateKey(date) + 'G' + size) % MAX_SEED); }

  // Is word a new, valid word on this grid? Returns { ok, path, score } or { ok: false, text }.
  function check(g, word, found) {
    var w = String(word || '').toLowerCase();
    if (w.length < 3) return { ok: false, why: 'short', text: 'Too short: 3 letters or more.' };
    if (found && found.indexOf(w) >= 0) return { ok: false, why: 'found', text: 'Already found.' };
    var p = pathOf(g.tiles, g.size, w);
    if (!p) return { ok: false, why: 'path', text: 'Those tiles do not touch.' };
    if (!Dict.isValid(w)) return { ok: false, why: 'notword', text: 'Not in the word list.' };
    return { ok: true, path: p, score: score(w) };
  }
  function points(found) { return found.reduce(function (s, w) { return s + score(w); }, 0); }

  var WordHunt = { MAX_SEED: MAX_SEED, SIZES: SIZES, MIN_WORDS: MIN_WORDS, DICE4: DICE4, DICE5: DICE5,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode,
    dateKey: Dict.dateKey, solve: solve, pathOf: pathOf, spell: spell, adjacent: adjacent, tileText: tileText,
    score: score, points: points, check: check, generate: generate, WORK: WORK };
  if (typeof module !== 'undefined' && module.exports) module.exports = WordHunt;
  else root.WordHunt = WordHunt;
})(typeof window !== 'undefined' ? window : globalThis);
