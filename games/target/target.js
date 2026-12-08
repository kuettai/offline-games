// Target Sums rules, no DOM. Six numbers and a target; combine two numbers with
// + - x / into a new one until one of them is the target.
// Only whole numbers above 0: a - b needs a > b, a / b needs b to go into a.
//
// Puzzle: { level: 1 Easy | 2 Hard, nums: [6], target, path: [[a, op, b, r], ...] }
// Every puzzle is built from a real path (pick numbers, combine them at random,
// the end number is the target), so it always has an answer.
// Play: slots[6] hold the numbers on the board (null = used). A step is
// [i, op, j]: slots i and j make one number, it goes in slot j, slot i is emptied.
// Saves keep only the code and the steps; the board is rebuilt from them.
(function (root) {
  'use strict';
  var OPS = ['+', '-', '*', '/'];
  var SIGN = { '+': '+', '-': '\u2212', '*': '\u00d7', '/': '\u00f7' };
  var BIG = [25, 50, 75, 100];
  var MAX_SEED = 100000;
  // Easy: two big numbers, a target of 100-399, any answer of 2+ steps.
  // Hard: one big number, a target of 250-999, no answer in 2 steps or less.
  var LEVELS = {
    1: { name: 'Easy', big: 2, lo: 100, hi: 399, minSteps: 2 },
    2: { name: 'Hard', big: 1, lo: 250, hi: 999, minSteps: 3 }
  };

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
  function pick(rng, list) { return list.splice(Math.floor(rng() * list.length), 1)[0]; }

  // a op b, or null when the result is not a whole number above 0.
  function calc(a, op, b) {
    if (op === '+') return a + b;
    if (op === '-') return a > b ? a - b : null;
    if (op === '*') return a * b;
    if (op === '/') return b > 0 && a % b === 0 ? a / b : null;
    return null;
  }

  // The six numbers: `big` from 25 50 75 100, the rest from two cards each of 1-10.
  function deal(rng, big) {
    var bigs = BIG.slice(), small = [], out = [], i;
    for (i = 1; i <= 10; i++) small.push(i, i);
    for (i = 0; i < big; i++) out.push(pick(rng, bigs));
    while (out.length < 6) out.push(pick(rng, small));
    return out.sort(function (x, y) { return y - x; });
  }

  // Can `target` be made from `nums` in at most `depth` steps? Small depths only.
  function reach(nums, target, depth) {
    if (nums.indexOf(target) >= 0) return true;
    if (depth <= 0 || nums.length < 2) return false;
    for (var i = 0; i < nums.length; i++) {
      for (var j = 0; j < nums.length; j++) {
        if (i === j) continue;
        for (var k = 0; k < 4; k++) {
          if ((OPS[k] === '+' || OPS[k] === '*') && i > j) continue;  // same as j op i
          var r = calc(nums[i], OPS[k], nums[j]);
          if (r == null) continue;
          var rest = nums.filter(function (_, x) { return x !== i && x !== j; });
          rest.push(r);
          if (reach(rest, target, depth - 1)) return true;
        }
      }
    }
    return false;
  }

  // Build a puzzle: deal, then combine at random; any number made along the way that
  // fits the level's range and is not too easy becomes the target. Tries again if none.
  function generate(level, rng) {
    var L = LEVELS[level];
    for (var tries = 0; tries < 500; tries++) {
      var nums = deal(rng, L.big), pool = nums.slice(), path = [], found = null;
      while (pool.length > 1 && !found) {
        var a = pick(rng, pool), b = pick(rng, pool);
        if (a < b) { var t = a; a = b; b = t; }
        var ops = OPS.slice(), r = null, op;
        while (ops.length && r == null) {
          op = pick(rng, ops);
          r = calc(a, op, b);
          if (r != null && (op === '*' || op === '/') && b === 1) r = null;  // x1 and /1 are wasted steps
        }
        if (r == null) { pool.push(a + b); path.push([a, '+', b, a + b]); r = a + b; }
        else { pool.push(r); path.push([a, op, b, r]); }
        if (path.length >= L.minSteps && r >= L.lo && r <= L.hi && !reach(nums, r, L.minSteps - 1)) found = r;
      }
      if (found) return { level: level, nums: nums, target: found, path: path };
    }
    return null;
  }

  // ---- codes ----
  // E-01234 (Easy) or H-01234 (Hard).
  function formatCode(level, seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return (level === 2 ? 'H' : 'E') + '-' + s;
  }
  function parseCode(text) {
    var m = /^\s*([EH])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = m[1].toUpperCase() === 'H' ? 2 : 1, seed = parseInt(m[2], 10);
    return { level: level, seed: seed, code: formatCode(level, seed) };
  }
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var g = generate(c.level, mulberry32((c.seed * 4 + c.level) >>> 0));
    if (!g) return null;
    g.code = c.code; g.seed = c.seed;
    return g;
  }
  function randomCode(level, rnd) { return formatCode(level, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV hash, like Letter Sums).
  function dailyCode(level, date) {
    var s = dateKey(date) + 'T' + level, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(level, h % MAX_SEED);
  }

  // ---- play ----
  // One step on the board. Returns { slots, line } or { error } (the board is not changed).
  function step(slots, i, op, j) {
    if (i === j || slots[i] == null || slots[j] == null || OPS.indexOf(op) < 0) return { error: 'pick' };
    var a = slots[i], b = slots[j], r = calc(a, op, b);
    if (r == null) return { error: op === '-' ? 'below' : 'split', a: a, b: b, op: op };
    var next = slots.slice();
    next[i] = null; next[j] = r;
    return { slots: next, line: [a, op, b, r] };
  }
  // Rebuild the board from the puzzle and the saved steps. Stops at the first bad step.
  // best: the number on the board, at any time, closest to the target.
  function board(p, steps) {
    var slots = p.nums.slice(), lines = [], ok = 0;
    var best = closest(slots, p.target, null);
    for (var k = 0; k < (steps || []).length; k++) {
      var s = steps[k], r = Array.isArray(s) ? step(slots, s[0], s[1], s[2]) : { error: 'pick' };
      if (r.error) break;
      slots = r.slots; lines.push(r.line); ok++;
      best = closest([r.line[3]], p.target, best);
    }
    return { slots: slots, lines: lines, ok: ok, best: best, won: slots.indexOf(p.target) >= 0 };
  }
  function closest(list, target, best) {
    list.forEach(function (v) {
      if (v != null && (best == null || Math.abs(v - target) < Math.abs(best - target))) best = v;
    });
    return best;
  }

  // The shortest answer, by searching deeper one step at a time (same states seen once).
  function solve(nums, target) {
    if (nums.indexOf(target) >= 0) return [];
    for (var depth = 1; depth < nums.length; depth++) {
      var seen = {}, found = null;
      var go = function (list, d, path) {
        var key = list.slice().sort(function (x, y) { return x - y; }).join(',') + '|' + d;
        if (seen[key]) return false;
        seen[key] = 1;
        for (var i = 0; i < list.length; i++) {
          for (var j = 0; j < list.length; j++) {
            if (i === j) continue;
            for (var k = 0; k < 4; k++) {
              var op = OPS[k];
              if ((op === '+' || op === '*') && i > j) continue;
              var r = calc(list[i], op, list[j]);
              if (r == null) continue;
              var line = [list[i], op, list[j], r];
              if (r === target) { found = path.concat([line]); return true; }
              if (d > 1) {
                var rest = list.filter(function (_, x) { return x !== i && x !== j; });
                rest.push(r);
                if (go(rest, d - 1, path.concat([line]))) return true;
              }
            }
          }
        }
        return false;
      };
      if (go(nums.slice(), depth, [])) return found;
    }
    return null;
  }

  function lineText(l) { return l[0] + ' ' + SIGN[l[1]] + ' ' + l[2] + ' = ' + l[3]; }

  var Target = {
    OPS: OPS, SIGN: SIGN, LEVELS: LEVELS, MAX_SEED: MAX_SEED, mulberry32: mulberry32, calc: calc, deal: deal,
    reach: reach, generate: generate, formatCode: formatCode, parseCode: parseCode, fromCode: fromCode,
    randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode, step: step, board: board, solve: solve,
    lineText: lineText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Target;
  else root.Target = Target;
})(typeof window !== 'undefined' ? window : globalThis);
