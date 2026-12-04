// Codewords logic (no DOM): puzzles from the pre-made lists, numbers, codes,
// daily, the solver that proves one answer, checks and hints.
// Each number stands for one letter (a different letter per number). Every
// across and down run of 2+ white squares is a word from the shared dictionary.
// A code Q<level>-<n> is puzzle n of that level's list in lists.js (APPEND-ONLY).
// Codes: Q8 Easy and Q9 Medium (v1.13.0: every word has a clue, names may
// appear); Q4 Easy and Q5 Medium (v1.11.0); Q6 Hard, Q7 Expert (the Q1-Q3 grids
// with more starting letters); Q1-Q3 the v1.10.0 puzzles, unchanged (shown as
// Medium, Hard, Expert with fewer starting letters).
(function (root) {
  'use strict';
  var Dict = root.Dict || (typeof require === 'function' ? require('../../js/words/dict.js') : null);
  var LISTS = root.CodewordsLists || (typeof require === 'function' ? require('./lists.js') : null);
  // base: the list the grid comes from. tier: the level in the picker. stat: the Stats best-time id.
  var LEVELS = {
    1: { size: 9, start: 4, base: 1, tier: 5, stat: 'l1', label: 'Medium', note: '9 × 9' },
    2: { size: 11, start: 3, base: 2, tier: 6, stat: 'l2', label: 'Hard', note: '11 × 11' },
    3: { size: 13, start: 2, base: 3, tier: 7, stat: 'l3', label: 'Expert', note: '13 × 13' },
    4: { size: 9, start: 8, base: 4, tier: 4, stat: 'l4', label: 'Easy', note: '9 × 9' },
    5: { size: 9, start: 6, base: 1, tier: 5, stat: 'l1', label: 'Medium', note: '9 × 9' },
    6: { size: 11, start: 5, base: 2, tier: 6, stat: 'l2', label: 'Hard', note: '11 × 11' },
    7: { size: 13, start: 4, base: 3, tier: 7, stat: 'l3', label: 'Expert', note: '13 × 13' },
    // v1.13.0: every word has a clue (clues.js) and names may appear.
    8: { size: 9, start: 8, base: 8, tier: 4, stat: 'l4', label: 'Easy', note: '9 × 9', clued: true },
    9: { size: 9, start: 6, base: 9, tier: 5, stat: 'l1', label: 'Medium', note: '9 × 9', clued: true }
  };
  // The picker, Easy first (the default). Easy and Medium play the clued lists (Q8, Q9)
  // since v1.13.0; Q4 and Q5 codes still open their own puzzles.
  var TIERS = [8, 9, 6, 7];
  var A = 65;

  // Runs of 2+ white squares, across then down: [{ cells: [i...], dir: 'a'|'d' }].
  function slots(grid, size) {
    var out = [];
    function run(get, dir) {
      for (var line = 0; line < size; line++) {
        var cur = [];
        for (var k = 0; k <= size; k++) {
          var i = k < size ? get(line, k) : -1;
          if (i >= 0 && grid[i] !== '#') cur.push(i);
          else { if (cur.length >= 2) out.push({ cells: cur, dir: dir }); cur = []; }
        }
      }
    }
    run(function (r, c) { return r * size + c; }, 'a');
    run(function (c, r) { return r * size + c; }, 'd');
    return out;
  }

  // Count answers (up to `limit`) that keep `known` (number -> letter).
  // nums: number per cell (0 for black). Words come from the whole accepted list.
  // Returns { count, first, second } where first/second are number -> letter maps.
  // extra: more accepted words (upper case), for the grids that hold names (levels 8-9).
  function solve(nums, size, known, limit, maxNodes, extra) {
    limit = limit || 2;
    var grid = nums.map(function (n) { return n ? '.' : '#'; });
    var sl = slots(grid, size).map(function (s) { return s.cells.map(function (i) { return nums[i]; }); });
    var asg = {}, used = {}, found = [], nodes = 0, n;
    Object.keys(known || {}).forEach(function (k) { asg[k] = known[k]; used[known[k]] = +k; });
    // Each slot's words that fit its own pattern (same number = same letter, different = different).
    var cands = sl.map(function (ns) {
      var len = ns.length, out = [];
      Dict.scan('valid', len, function (s, at) {
        for (var i = 0; i < len; i++) {
          var ch = s[at + i].toUpperCase(), k = asg[ns[i]];
          if (k && k !== ch) return;
          if (!k && used[ch]) return;
          for (var j = 0; j < i; j++) if ((ns[j] === ns[i]) !== (s[at + j] === s[at + i])) return;
        }
        out.push(s.substr(at, len).toUpperCase());
      });
      (extra || []).forEach(function (w) {
        if (w.length !== len) return;
        for (var i = 0; i < len; i++) {
          var k = asg[ns[i]];
          if (k && k !== w[i]) return;
          if (!k && used[w[i]]) return;
          for (var j = 0; j < i; j++) if ((ns[j] === ns[i]) !== (w[j] === w[i])) return;
        }
        out.push(w);
      });
      return out;
    });
    var done = sl.map(function () { return false; });
    function fits(ns, w) {
      for (var i = 0; i < ns.length; i++) {
        var k = asg[ns[i]];
        if (k) { if (k !== w[i]) return false; }
        else if (used[w[i]] && used[w[i]] !== ns[i]) return false;
      }
      return true;
    }
    function rec() {
      if (found.length >= limit || (maxNodes && nodes > maxNodes)) return;
      nodes++;
      var best = -1, bestList = null;
      for (var s = 0; s < sl.length; s++) {
        if (done[s]) continue;
        var ns = sl[s], open = false;
        for (var i = 0; i < ns.length; i++) if (!asg[ns[i]]) { open = true; break; }
        if (!open) {
          // Fully known: it must be a word.
          var w = ns.map(function (x) { return asg[x]; }).join('');
          if (!Dict.isValid(w) && !(extra && extra.indexOf(w) >= 0)) return;
          continue;
        }
        var list = [];
        for (var c = 0; c < cands[s].length; c++) if (fits(ns, cands[s][c])) { list.push(cands[s][c]); if (bestList && list.length >= bestList.length) break; }
        if (!list.length) return;
        if (!bestList || list.length < bestList.length) { best = s; bestList = list; }
      }
      if (best < 0) {
        var m = {};
        for (var key in asg) m[key] = asg[key];
        found.push(m);
        return;
      }
      var ns2 = sl[best];
      done[best] = true;
      for (var q = 0; q < bestList.length && found.length < limit; q++) {
        var word = bestList[q], added = [];
        for (var p = 0; p < ns2.length; p++) {
          if (!asg[ns2[p]]) { asg[ns2[p]] = word[p]; used[word[p]] = ns2[p]; added.push(ns2[p]); }
        }
        rec();
        for (var z = 0; z < added.length; z++) { delete used[asg[added[z]]]; delete asg[added[z]]; }
      }
      done[best] = false;
    }
    rec();
    n = found.length;
    return { count: n, first: found[0] || null, second: found[1] || null, nodes: nodes, gaveUp: !!(maxNodes && nodes > maxNodes) };
  }

  // Letters get numbers 1..K in an order fixed by the level and list index.
  function numbering(grid, level, index) {
    var letters = [];
    grid.forEach(function (ch) { if (ch !== '#' && letters.indexOf(ch) < 0) letters.push(ch); });
    letters.sort();
    var r = Dict.rng((index * 977 + level * 131 + 7) >>> 0);
    for (var i = letters.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = letters[i]; letters[i] = letters[j]; letters[j] = x; }
    var num = {}, key = {};
    letters.forEach(function (ch, k) { num[ch] = k + 1; key[k + 1] = ch; });
    return { num: num, key: key, count: letters.length };
  }

  function formatCode(level, index) { return 'Q' + level + '-' + ('000' + index).slice(-4); }
  function parseCode(text) {
    var m = /^\s*Q\s*([1-9])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = +m[1], index = parseInt(m[2], 10);
    return { level: level, index: index, code: formatCode(level, index), known: index < listSize(level) };
  }
  function listSize(level) {
    var lv = LEVELS[level];
    if (!lv || !LISTS || !LISTS[level]) return 0;
    return Math.min(LISTS[level].length, LISTS[lv.base] ? LISTS[lv.base].length : 0);
  }

  // Levels 1-4 entry: '<grid letters, # for black>|<starting letters>'.
  // Levels 5-7 entry: extra starting letters for the same entry of the base list;
  // the numbers are the base level's, so Q5-0012 is Q1-0012 with more letters.
  function fromCode(text) {
    var c = parseCode(text);
    if (!c || !c.known) return null;
    var lv = LEVELS[c.level], size = lv.size;
    var parts = LISTS[lv.base][c.index].split('|');
    var starts = parts[1] + (lv.base !== c.level ? LISTS[c.level][c.index] : '');
    var grid = parts[0].split(''), nb = numbering(grid, lv.base, c.index);
    var nums = grid.map(function (ch) { return ch === '#' ? 0 : nb.num[ch]; });
    var given = {};
    starts.split('').forEach(function (ch) { given[nb.num[ch]] = ch; });
    return { code: c.code, level: c.level, index: c.index, size: size, grid: grid, nums: nums,
      key: nb.key, count: nb.count, given: given, slots: slots(grid, size) };
  }
  function randomCode(level, rnd) { return formatCode(level, Math.floor((rnd || Math.random)() * listSize(level))); }
  // Same for everyone on that local date: list entry (day number) mod the list size.
  var DAY0 = Date.UTC(2026, 0, 1);
  function dayNumber(date) {
    var d = date || new Date();
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 86400000);
  }
  function dailyCode(level, date) {
    var n = listSize(level), d = dayNumber(date);
    return formatCode(level, ((d * 37 + level * 11) % n + n) % n);
  }

  // Wrong numbers in the player's key (number -> letter), not counting empty ones.
  function wrong(p, key) {
    var out = [];
    for (var k in key) if (key[k] && p.key[k] !== key[k]) out.push(+k);
    return out;
  }
  function solved(p, key) {
    for (var k = 1; k <= p.count; k++) if (key[k] !== p.key[k]) return false;
    return true;
  }
  // Smart hint: the not-yet-right number whose letter helps most. Gain =
  // 10 per word it finishes (every square right after it) + 3 per word it
  // touches + 1 per square. Ties: the smaller number.
  function hintGain(p, key, n) {
    if (key[n] === p.key[n]) return 0;
    var g = 0;
    p.slots.forEach(function (s) {
      var has = false, rest = true;
      s.cells.forEach(function (i) { var m = p.nums[i]; if (m === n) has = true; else if (key[m] !== p.key[m]) rest = false; });
      if (has) g += 3 + (rest ? 10 : 0);
    });
    p.nums.forEach(function (m) { if (m === n) g++; });
    return g;
  }
  function hint(p, key) {
    var best = 0, bestG = 0;
    for (var n = 1; n <= p.count; n++) {
      var g = hintGain(p, key, n);
      if (g > bestG) { best = n; bestG = g; }
    }
    return best || null;
  }

  // Word helper: common words that fit a word's squares (nums, one per square)
  // and the player's letters: a set number keeps its letter, the same number is
  // the same letter, different numbers differ, and an open number cannot take a
  // letter another number already holds. Returns { words, total } with at most
  // `max` words (common list only, so never an obscure word).
  function fits(nums, key, max) {
    var len = nums.length, words = [], total = 0, used = {};
    for (var k in key) if (key[k]) used[key[k]] = +k;
    Dict.scan('common', len, function (s, at) {
      for (var i = 0; i < len; i++) {
        var ch = s.charCodeAt(at + i) - 32, L = String.fromCharCode(ch), k = key[nums[i]];
        if (k) { if (k !== L) return; }
        else if (used[L]) return;
        for (var j = 0; j < i; j++) if ((nums[j] === nums[i]) !== (s.charCodeAt(at + j) === s.charCodeAt(at + i))) return;
      }
      total++;
      if (words.length < (max || 8)) words.push(s.substr(at, len).toUpperCase());
    });
    return { words: words, total: total };
  }

  var Codewords = { LEVELS: LEVELS, TIERS: TIERS, hintGain: hintGain, fits: fits, slots: slots, solve: solve, numbering: numbering,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode,
    dailyCode: dailyCode, dayNumber: dayNumber, dateKey: Dict.dateKey, listSize: listSize,
    wrong: wrong, solved: solved, hint: hint };
  if (typeof module !== 'undefined' && module.exports) module.exports = Codewords;
  else root.Codewords = Codewords;
})(typeof window !== 'undefined' ? window : globalThis);
