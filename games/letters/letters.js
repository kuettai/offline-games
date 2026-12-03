// Letter Sums logic (no DOM): cryptarithm solver, generator, puzzle codes, daily, hints.
// A puzzle is { op: '+', terms: ['SEND', 'MORE'], result: 'MONEY' }.
// Rules: each letter is a different digit, the same letter is the same digit,
// and no number of two or more digits starts with 0.
//
// Only addition ships. The column solver works on "terms add up to result", so
// later ops can reuse it: subtraction A - B = C is C + B = A (swap before
// solving). Multiplication and long division need their partial-product rows
// as extra additions; parseCode() refuses any op letter but S until then.
(function (root) {
  'use strict';
  var ABC = 'ABCDEFGHIJ';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = arr[i];
      arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

  // ---- model ----
  function letters(p) {
    var seen = {};
    p.terms.concat([p.result]).join('').split('').forEach(function (l) { seen[l] = 1; });
    return Object.keys(seen).sort();
  }
  function leading(p) {
    var lead = {};
    p.terms.concat([p.result]).forEach(function (w) { if (w.length > 1) lead[w[0]] = true; });
    return lead;
  }
  // Columns from the right: { add: [letters of the terms], res: letter }.
  function columns(p) {
    var n = p.result.length, cols = [];
    for (var i = 0; i < n; i++) {
      var add = [];
      p.terms.forEach(function (t) { if (i < t.length) add.push(t[t.length - 1 - i]); });
      cols.push({ add: add, res: p.result[n - 1 - i] });
    }
    return cols;
  }
  function valid(p) {
    if (!p || p.op !== '+' || !p.terms || p.terms.length < 2) return false;
    var max = 0;
    for (var i = 0; i < p.terms.length; i++) max = Math.max(max, p.terms[i].length);
    return p.result.length >= max && p.result.length <= max + 1 && letters(p).length <= 10;
  }

  // ---- solver ----
  // Column by column from the right, carrying as it goes: assign the unset term
  // letters of a column, then the result letter is forced ((sum + carry) % 10).
  // Far fewer branches than trying all 10! letter-to-digit maps.
  // opts: { limit: stop after this many solutions (default 2), fixed: { A: 3 } }.
  // Returns { count, solution: { A: 3, ... } | null } (the first solution found).
  function solve(p, opts) {
    opts = opts || {};
    var limit = opts.limit || 2, L = letters(p), idx = {}, lead = leading(p);
    L.forEach(function (l, i) { idx[l] = i; });
    var cols = columns(p).map(function (c) {
      return { add: c.add.map(function (l) { return idx[l]; }), res: idx[c.res] };
    });
    var val = new Array(L.length).fill(-1), isLead = L.map(function (l) { return !!lead[l]; });
    var used = 0, count = 0, sol = null, nodes = 0;
    var fixed = opts.fixed || {};
    for (var f in fixed) {
      var d = fixed[f];
      if (!(f in idx) || d == null) continue;
      if ((used & (1 << d)) || (d === 0 && isLead[idx[f]])) return { count: 0, solution: null, nodes: 0 };
      val[idx[f]] = d; used |= 1 << d;
    }
    function col(ci, carry) {
      if (ci === cols.length) {
        if (carry === 0) {
          count++;
          if (!sol) { sol = {}; L.forEach(function (l, i) { sol[l] = val[i]; }); }
        }
        return;
      }
      step(ci, 0, carry);
    }
    function step(ci, k, sum) {
      if (count >= limit) return;
      nodes++;
      var c = cols[ci];
      if (k === c.add.length) {
        var r = sum % 10, out = (sum / 10) | 0, R = c.res;
        if (val[R] >= 0) { if (val[R] === r) col(ci + 1, out); return; }
        if ((used & (1 << r)) || (r === 0 && isLead[R])) return;
        val[R] = r; used |= 1 << r;
        col(ci + 1, out);
        val[R] = -1; used &= ~(1 << r);
        return;
      }
      var X = c.add[k];
      if (val[X] >= 0) { step(ci, k + 1, sum + val[X]); return; }
      for (var dd = isLead[X] ? 1 : 0; dd <= 9; dd++) {
        if (used & (1 << dd)) continue;
        val[X] = dd; used |= 1 << dd;
        step(ci, k + 1, sum + dd);
        val[X] = -1; used &= ~(1 << dd);
        if (count >= limit) return;
      }
    }
    col(0, 0);
    return { count: count, solution: sol, nodes: nodes };
  }

  // Does a full map make the sum true and keep the rules?
  function checks(p, map) {
    var L = letters(p), lead = leading(p), seen = {};
    for (var i = 0; i < L.length; i++) {
      var d = map[L[i]];
      if (d == null || seen[d]) return false;
      if (d === 0 && lead[L[i]]) return false;
      seen[d] = 1;
    }
    var num = function (w) { return w.split('').reduce(function (n, l) { return n * 10 + map[l]; }, 0); };
    var s = 0;
    p.terms.forEach(function (t) { s += num(t); });
    return s === num(p.result);
  }

  // How many columns do not add up for a full map (carries worked out from the digits).
  function badColumns(p, map) {
    var cols = columns(p), carry = 0, bad = 0;
    cols.forEach(function (c) {
      var s = carry;
      c.add.forEach(function (l) { s += map[l]; });
      if (s % 10 !== map[c.res]) bad++;
      carry = (s / 10) | 0;
    });
    return bad + (carry ? 1 : 0);
  }

  // ---- levels ----
  // lens: digit lengths of the terms (one is picked); letters: distinct letters [min, max].
  var LEVELS = {
    1: { label: 'Level 1', terms: [[3, 3], [4, 3], [4, 4]], letters: [4, 5] },
    2: { label: 'Level 2', terms: [[4, 4], [5, 4], [5, 5]], letters: [6, 7] },
    3: { label: 'Level 3', terms: [[5, 5], [6, 5], [6, 6]], letters: [8, 9] },
    4: { label: 'Level 4', terms: [[4, 4, 4], [5, 5, 4], [5, 5, 5]], letters: [8, 10] }
  };

  // Pick real numbers from a small set of digits, add them, map digits to
  // letters, then keep the puzzle only if the solver finds exactly one answer.
  // Every choice comes from rng, so the same seed gives the same puzzle.
  function generate(level, rng) {
    var cfg = LEVELS[level];
    for (var attempt = 1; attempt < 20000; attempt++) {
      var n = cfg.letters[0] + Math.floor(rng() * (cfg.letters[1] - cfg.letters[0] + 1));
      var digits = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, n);
      var nonzero = digits.filter(function (d) { return d; });
      var lens = pick(cfg.terms, rng);
      var nums = lens.map(function (len) {
        var s = String(pick(nonzero, rng));
        for (var i = 1; i < len; i++) s += pick(digits, rng);
        return s;
      });
      var sum = String(nums.reduce(function (a, b) { return a + Number(b); }, 0));
      var all = nums.join('') + sum, used = {};
      var ok = true;
      for (var i = 0; i < all.length; i++) {
        if (digits.indexOf(+all[i]) < 0) { ok = false; break; }
        used[all[i]] = 1;
      }
      var k = Object.keys(used).length;
      if (!ok || k < cfg.letters[0] || k > cfg.letters[1]) continue;
      var names = shuffle(ABC.split(''), rng), map = {}, sol = {}, j = 0;
      Object.keys(used).sort().forEach(function (d) { map[d] = names[j]; sol[names[j]] = +d; j++; });
      var word = function (s) { return s.split('').map(function (d) { return map[d]; }).join(''); };
      var p = { op: '+', terms: nums.map(word), result: word(sum) };
      if (solve(p, { limit: 2 }).count !== 1) continue;
      return { puzzle: p, solution: sol, attempts: attempt };
    }
    return null;
  }

  // The "No solution" twist: change one letter of a real puzzle to another
  // letter it already has, and keep it only if the solver proves no answer exists.
  function unsolvable(p, rng) {
    var L = letters(p), words = p.terms.concat([p.result]);
    for (var tries = 0; tries < 400; tries++) {
      var w = Math.floor(rng() * words.length), pos = Math.floor(rng() * words[w].length);
      var to = pick(L, rng);
      if (to === words[w][pos]) continue;
      var nw = words.slice();
      nw[w] = nw[w].slice(0, pos) + to + nw[w].slice(pos + 1);
      var q = { op: '+', terms: nw.slice(0, -1), result: nw[nw.length - 1] };
      if (letters(q).length !== L.length) continue;   // every letter still shows
      if (solve(q, { limit: 1 }).count === 0) return q;
    }
    return null;
  }

  // ---- codes ----
  // "S2-01234": S = sum, level 2, seed 01234. "S2N-01234": the No-solution
  // twist was on, so about 1 in 6 of these seeds has no answer. The twist is in
  // the code, so a friend always gets the same puzzle whatever their setting.
  var MAX_SEED = 100000, TWIST_ONE_IN = 6;
  function pad5(n) { var s = String(n); while (s.length < 5) s = '0' + s; return s; }
  function formatCode(level, seed, twist) { return 'S' + level + (twist ? 'N' : '') + '-' + pad5(seed); }

  // Accepts "S2-01234", "s2 1234", "S2N-7", "S201234". Null if not a code.
  function parseCode(text) {
    var m = /^\s*S\s*([1-4])\s*(N?)\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = +m[1], twist = !!m[2], seed = parseInt(m[3], 10);
    return { level: level, seed: seed, twist: twist, code: formatCode(level, seed, twist) };
  }

  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var rng = mulberry32((c.seed * 8 + c.level) >>> 0);
    var g = generate(c.level, rng);
    var out = { code: c.code, level: c.level, seed: c.seed, twist: c.twist, puzzle: g.puzzle, solution: g.solution, noSolution: false };
    if (c.twist) {
      var r2 = mulberry32(((c.seed * 8 + c.level) ^ 0x9E3779B9) >>> 0);
      if (Math.floor(r2() * TWIST_ONE_IN) === 0) {
        var q = unsolvable(g.puzzle, r2);
        if (q) { out.puzzle = q; out.solution = null; out.noSolution = true; }
      }
    }
    return out;
  }

  function randomCode(level, twist, rnd) {
    return formatCode(level, Math.floor((rnd || Math.random)() * MAX_SEED), twist);
  }

  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date, no network. Always without the twist.
  function dailyCode(level, date) {
    var s = dateKey(date) + 'S' + level, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(level, h % MAX_SEED, false);
  }

  // ---- hints ----
  // Column logic: every letter starts with 0-9 (1-9 when it leads a number),
  // and each carry with 0..terms-1. Each column keeps only the values that
  // fit some way of adding up, and a letter left with one digit takes it from
  // the rest. Repeat until nothing changes. This only ever removes values that
  // no answer can use, so a hint can never contradict the solution.
  // fixed: letters the player already has right. Returns { dom: {A: mask}, why: {A: col} }.
  function propagate(p, fixed) {
    var L = letters(p), lead = leading(p), cols = columns(p), k = p.terms.length;
    var dom = {}, why = {};
    var FULL = 0x3FF;
    L.forEach(function (l) {
      dom[l] = fixed && fixed[l] != null ? 1 << fixed[l] : (lead[l] ? FULL & ~1 : FULL);
      why[l] = null;
    });
    var cmax = (1 << k) - 1;  // carries 0..k-1 as bit masks
    var carry = [];
    for (var i = 0; i <= cols.length; i++) carry.push(i === 0 || i === cols.length ? 1 : cmax);
    var changed = true, rounds = 0;
    while (changed && rounds++ < 60) {
      changed = false;
      for (var ci = 0; ci < cols.length; ci++) {
        var c = cols[ci], vars = [];
        c.add.forEach(function (l) { if (vars.indexOf(l) < 0) vars.push(l); });
        var resIn = vars.indexOf(c.res) >= 0;
        var sup = {}, supIn = 0, supOut = 0;
        vars.forEach(function (l) { sup[l] = 0; });
        sup[c.res] = 0;
        var asg = {};
        (function rec(vi, usedM) {
          if (vi === vars.length) {
            var s = 0;
            c.add.forEach(function (l) { s += asg[l]; });
            for (var cin = 0; cin < k; cin++) {
              if (!(carry[ci] & (1 << cin))) continue;
              var t = s + cin, r = t % 10, out = (t / 10) | 0;
              if (!(carry[ci + 1] & (1 << out))) continue;
              if (resIn) { if (asg[c.res] !== r) continue; }
              else if (!(dom[c.res] & (1 << r)) || (usedM & (1 << r))) continue;
              vars.forEach(function (l) { sup[l] |= 1 << asg[l]; });
              sup[c.res] |= 1 << r;
              supIn |= 1 << cin; supOut |= 1 << out;
            }
            return;
          }
          var l = vars[vi], m = dom[l];
          for (var d = 0; d <= 9; d++) {
            if (!(m & (1 << d)) || (usedM & (1 << d))) continue;
            asg[l] = d;
            rec(vi + 1, usedM | (1 << d));
          }
        })(0, 0);
        Object.keys(sup).forEach(function (l) {
          var nm = dom[l] & sup[l];
          if (nm !== dom[l]) { dom[l] = nm; why[l] = ci; changed = true; }
        });
        if ((carry[ci] & supIn) !== carry[ci]) { carry[ci] &= supIn; changed = true; }
        if ((carry[ci + 1] & supOut) !== carry[ci + 1]) { carry[ci + 1] &= supOut; changed = true; }
      }
      // A digit only one letter can have is taken from the others.
      L.forEach(function (l) {
        if (bits(dom[l]) !== 1) return;
        L.forEach(function (o) {
          if (o !== l && (dom[o] & dom[l])) { dom[o] &= ~dom[l]; why[o] = 'taken'; changed = true; }
        });
      });
    }
    return { dom: dom, why: why };
  }
  function bits(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
  function digitsOf(m) { var a = []; for (var d = 0; d <= 9; d++) if (m & (1 << d)) a.push(d); return a; }
  function orList(a, word) {
    if (a.length === 1) return String(a[0]);
    return a.slice(0, -1).join(', ') + ' ' + (word || 'or') + ' ' + a[a.length - 1];
  }
  var COL_NAMES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'];

  // One column-logic hint for the player's current letters (map: {A: digit|null}).
  // solution: the answer map, or null for a no-solution puzzle.
  // Returns { letter, digits: [...], text } or null when nothing is left to hint.
  function hint(p, map, solution) {
    var L = letters(p), fixed = {}, todo = [];
    L.forEach(function (l) {
      if (solution && map[l] != null && map[l] === solution[l]) fixed[l] = map[l];
      else todo.push(l);
    });
    if (!todo.length) return null;
    var pr = propagate(p, fixed);
    // Smallest choice first; a letter the player has not filled beats a filled
    // (so wrong) one, unless only filled ones are narrow enough to say much.
    todo.sort(function (a, b) {
      var fa = map[a] != null ? 1 : 0, fb = map[b] != null ? 1 : 0;
      return bits(pr.dom[a]) - bits(pr.dom[b]) || fa - fb || (a < b ? -1 : 1);
    });
    var empty = todo.filter(function (l) { return !pr.dom[l]; });
    if (empty.length) {
      var ci = pr.why[empty[0]];
      return { letter: null, digits: [], text: 'The ' + (typeof ci === 'number' ? COL_NAMES[ci] || 'next' : 'last') +
        ' column cannot add up with any digits left. Something does not fit.' };
    }
    var longest = Math.max.apply(null, p.terms.map(function (t) { return t.length; }));
    var top = p.result[0];
    if (p.result.length > longest && todo.indexOf(top) >= 0 && map[top] == null) {
      var tops = digitsOf(pr.dom[top]);
      return { letter: top, digits: tops, text: 'The answer is one digit longer than the numbers you add, so its first letter, ' +
        top + ', ' + (tops.length === 1 ? 'must be ' + tops[0] : 'can only be ' + orList(tops)) + '.' };
    }
    var open = todo.filter(function (l) { return map[l] == null && bits(pr.dom[l]) <= 5; });
    var best = open.length ? open[0] : todo[0];
    var ds = digitsOf(pr.dom[best]), w = pr.why[best];
    var where = typeof w === 'number' ? 'Look at the ' + COL_NAMES[w] + ' column: ' : (w === 'taken' ? 'The other letters take the rest: ' : '');
    if (ds.length === 1) return { letter: best, digits: ds, text: where + best + ' must be ' + ds[0] + '.' };
    if (ds.length <= 5) return { letter: best, digits: ds, text: where + best + ' can only be ' + orList(ds) + '.' };
    var no = [];
    for (var d = 0; d <= 9; d++) if (!(pr.dom[best] & (1 << d))) no.push(d);
    if (no.length) return { letter: best, digits: ds, text: where + best + ' is not ' + orList(no) + '.' };
    var c0 = columns(p)[0];
    return { letter: null, digits: [], text: 'Start with the ones column: ' + c0.add.join(' + ') + ' ends in ' + c0.res + '.' };
  }

  var Letters = {
    LEVELS: LEVELS, ABC: ABC, COL_NAMES: COL_NAMES,
    letters: letters, leading: leading, columns: columns, valid: valid,
    solve: solve, checks: checks, badColumns: badColumns,
    generate: generate, unsolvable: unsolvable, propagate: propagate, hint: hint,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode,
    dateKey: dateKey, dailyCode: dailyCode, mulberry32: mulberry32
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Letters;
  else root.Letters = Letters;
})(typeof window !== 'undefined' ? window : globalThis);
