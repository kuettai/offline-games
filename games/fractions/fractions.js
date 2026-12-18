// Fraction Pieces rules, no DOM. School fraction puzzles, P4 to P6 and Challenge.
// All sums are done in whole bits of one common size, so there are no float errors.
//
// Two kinds of puzzle:
// - "cut" puzzles (equal, add, mixed, set, times, how many, divide, ratio): you pick a
//   size to cut every bar into (or a number of groups), the bars show the bits, the
//   step lines appear (P4-P5) or you type them (P6, Challenge), then you type the answer.
// - "tray" puzzles (fill, balance, fewest): you tap pieces from a tray; they snap in.
//   Balance can also be typed (the gap); fill and fewest are Steps only.
// A puzzle is made from its code (seeded), then checked (answer whole or a fraction in
// range, answer not printed, fill has exactly one answer, cut sizes <= 24).
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var LEVELS = {
    4: { id: '4', name: 'P4', kinds: ['fill', 'equal', 'addrel', 'set', 'mixed'] },
    5: { id: '5', name: 'P5', kinds: ['add', 'mixadd', 'balance', 'times'] },
    6: { id: '6', name: 'P6', kinds: ['howmany', 'divwhole', 'ratio'] },
    C: { id: 'C', name: 'Challenge', kinds: ['fewest', 'fill2', 'balance2'] }
  };
  var ORDER = ['4', '5', '6', 'C'];
  var KIND_NAME = {
    fill: 'Fill the whole', equal: 'Equal fractions', addrel: 'Add and take', set: 'Fraction of a set',
    mixed: 'Mixed numbers', add: 'Add and take', mixadd: 'Mixed numbers', balance: 'Balance', times: 'Fraction \u00d7 whole',
    howmany: 'Divide by a fraction', divwhole: 'Fraction \u00f7 whole', ratio: 'Ratio of pieces',
    fewest: 'Balance, fewest', fill2: 'Fill 2 wholes', balance2: 'Balance'
  };
  var STEPS_ONLY = { fill: 1, fill2: 1, fewest: 1 };
  var TRAY = { fill: 1, fill2: 1, fewest: 1, balance: 1, balance2: 1 };
  var PIZZA = { fill: 1, equal: 1 };   // the user's pick: Pizza only on Fill the whole and Equal fractions
  var THINGS = ['sweets', 'stars', 'beads', 'apples', 'shells', 'buttons', 'stamps'];
  var CUT_POOL = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24];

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
  function ri(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
  function one(rng, list) { return list[Math.floor(rng() * list.length)]; }
  function shuffle(rng, a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---- fractions: { n, d } with d > 0 ----
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function F(n, d) { return { n: n, d: d }; }
  function simp(f) { var g = gcd(f.n, f.d); return F(f.n / g, f.d / g); }
  function add(a, b) { return simp(F(a.n * b.d + b.n * a.d, a.d * b.d)); }
  function sub(a, b) { return simp(F(a.n * b.d - b.n * a.d, a.d * b.d)); }
  function eq(a, b) { return a.n * b.d === b.n * a.d; }
  function isSimp(f) { return gcd(f.n, f.d) === 1; }
  function whole(f) { return f.n % f.d === 0; }
  function val(f) { return f.n / f.d; }
  function bitsOf(f, L) { return f.n * L / f.d; }   // f in bits of 1/L (L a multiple of f.d)
  function fText(f) { f = simp(f); return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }
  // Mixed text: 2 1/4.
  function mText(f) {
    f = simp(f);
    if (f.d === 1) return String(f.n);
    var w = Math.floor(f.n / f.d), r = f.n - w * f.d;
    return (w ? w + ' ' : '') + r + '/' + f.d;
  }
  // A token for a value: a fraction, or a mixed number when over 1.
  function tok(f) {
    f = simp(f);
    if (f.d === 1) return String(f.n);
    var w = Math.floor(f.n / f.d);
    return w ? { m: [w, f.n - w * f.d, f.d] } : { f: [f.n, f.d] };
  }
  // Parse a typed answer: "11/12", "4", " 3 / 4 ". null when not a number.
  function parse(text) {
    var m = /^\s*(\d{1,4})\s*(?:\/\s*(\d{1,4}))?\s*$/.exec(String(text == null ? '' : text));
    if (!m) return null;
    var d = m[2] == null ? 1 : +m[2];
    if (d === 0) return null;
    return F(+m[1], d);
  }
  var WORDS = { 2: 'halves', 3: 'thirds', 4: 'quarters', 5: 'fifths', 6: 'sixths', 8: 'eighths', 9: 'ninths', 10: 'tenths', 12: 'twelfths',
    15: 'fifteenths', 16: 'sixteenths', 18: 'eighteenths', 20: 'twentieths', 24: 'twenty-fourths' };
  function sizeName(c) { return WORDS[c] || sizeShort(c); }
  function sizeShort(c) {
    if (c <= 4) return WORDS[c];
    if (c === 2) return 'halves';
    if (c === 3) return 'thirds';
    if (c === 4) return 'quarters';
    var s = String(c), last = c % 10, teen = c % 100 >= 11 && c % 100 <= 13;
    return s + (teen ? 'ths' : last === 1 ? 'sts' : last === 2 ? 'nds' : last === 3 ? 'rds' : 'ths');
  }

  // ---- tray solvers ----
  // Every multiset of exactly n pieces from the tray (counts per size) that adds to target
  // bits. sizes: [{ d, bits, count }]. Returns a list of count arrays (one per answer).
  function fillAnswers(sizes, n, target, cap) {
    var out = [], pick = [];
    (function go(i, left, bits) {
      if (out.length >= (cap || 50)) return;
      if (i === sizes.length) { if (left === 0 && bits === 0) out.push(pick.slice()); return; }
      var s = sizes[i];
      for (var k = 0; k <= s.count && k <= left && k * s.bits <= bits; k++) {
        pick[i] = k;
        go(i + 1, left - k, bits - k * s.bits);
      }
    })(0, n, target);
    return out;
  }
  // Fewest unit pieces that make g bits (unlimited of each). coins: bits of each size.
  // Returns the list of coin indices, or null.
  function fewest(coins, g) {
    var best = [0], from = [-1];
    for (var x = 1; x <= g; x++) {
      best[x] = Infinity; from[x] = -1;
      for (var i = 0; i < coins.length; i++) {
        var c = coins[i];
        if (c <= x && best[x - c] + 1 < best[x]) { best[x] = best[x - c] + 1; from[x] = i; }
      }
    }
    if (!isFinite(best[g])) return null;
    var list = [];
    for (var y = g; y > 0; y -= coins[from[y]]) list.push(from[y]);
    return list;
  }

  // ---- making puzzles from their numbers (the generator and the README examples use these) ----
  // Every puzzle: { kind, level, name, prompt: tokens, ask: tokens, unit, ans: {n,d}, ansInt,
  //   stepsOnly, pizza, printed: [values], ...kind fields }.
  // Tokens: 'text', { f: [n, d] }, { m: [w, n, d] }, { q: 1 } red ?, { qf: d } red ? over d,
  //   { qm: [n, d] } red ? then n/d, { bf: d } a blank over d, { b: 1 } a blank number.
  function base(kind, level) {
    return { kind: kind, level: level, name: KIND_NAME[kind], stepsOnly: !!STEPS_ONLY[kind], tray: !!TRAY[kind],
      pizza: !!PIZZA[kind], unit: '', ansInt: false, printed: [] };
  }
  // Cut puzzles: rows to draw ({ v: value, segs: [{ v, c }] colour key a b x }), the values that
  // must cut evenly, the cut options, and lines(c).
  function cutOpts(rng, fits, word, want) {
    var good = CUT_POOL.filter(fits), bad = CUT_POOL.filter(function (c) { return !fits(c); });
    var first = good[0], opts = [first];
    if (good.length > 1 && rng() < 0.5) opts.push(good[1]);
    shuffle(rng, bad);
    // Near sizes first: they look right, they are not.
    bad.sort(function (a, b) { return Math.abs(a - first) - Math.abs(b - first); });
    var near = bad.slice(0, 5);
    shuffle(rng, near);
    while (opts.length < (want || 4) && near.length) opts.push(near.shift());
    return opts.sort(function (a, b) { return a - b; });
  }

  // P4 equal fractions: a/b = ?/d (d a multiple of b), or a/b = ?/d (d a factor: simplify).
  function mkEqual(level, a, b, d, rng) {
    var p = base('equal', level);
    p.x = { a: a, b: b, d: d };
    p.prompt = [{ f: [a, b] }, ' = ', { qf: d }];
    p.ask = [{ qf: d }];
    p.ans = F(a * d / b, 1); p.ansInt = true;
    p.printed = [F(a, 1), F(b, 1), F(d, 1), F(a, b)];
    p.rows = [{ label: { f: [a, b] }, v: F(a, b), segs: [{ v: F(a, b), c: 'a' }], den: b },
      { label: { qf: d }, v: F(a, b), segs: [{ v: F(a, b), c: 'a' }], den: 0, res: true }];
    p.cutExact = d;
    p.fits = function (c) { return c === d; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function () { return []; };
    p.say = function () { return a * d / b + ' ' + sizeName(d); };
    return p;
  }
  // a/b +- c/d: P4 related sizes (one divides the other), P5 any (common size <= 24).
  function mkAdd(kind, level, a, b, op, c, d, rng) {
    var p = base(kind, level), A = F(a, b), C = F(c, d), r = op === '+' ? add(A, C) : sub(A, C), L = lcm(b, d);
    p.x = { a: a, b: b, op: op, c: c, d: d };
    p.prompt = [{ f: [a, b] }, op === '+' ? ' + ' : ' \u2212 ', { f: [c, d] }, ' = ', { q: 1 }];
    p.ask = [{ q: 1 }];
    p.ans = r;
    p.printed = [A, C];
    p.rows = op === '+'
      ? [{ label: { f: [a, b] }, v: A, segs: [{ v: A, c: 'a' }], den: b },
        { label: { f: [c, d] }, v: C, segs: [{ v: C, c: 'b' }], den: d, sign: '+' },
        { label: '=', v: r, segs: [{ v: A, c: 'a' }, { v: C, c: 'b' }], den: 0, res: true }]
      : [{ label: { f: [a, b] }, v: A, segs: [{ v: A, c: 'a' }], den: b },
        { label: { f: [c, d] }, v: C, segs: [{ v: C, c: 'b' }], den: d, sign: '\u2212' },
        { label: '=', v: A, segs: [{ v: r, c: 'a' }, { v: C, c: 'x' }], den: 0, res: true }];
    p.fits = function (k) { return k % L === 0; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function (k) {
      var out = [];
      if (b !== k) out.push({ t: [{ f: [a, b] }, ' = ', { bf: k }], a: a * k / b });
      if (d !== k) out.push({ t: [{ f: [c, d] }, ' = ', { bf: k }], a: c * k / d });
      var x = a * k / b, y = c * k / d;
      out.push({ t: [{ f: [x, k] }, op === '+' ? ' + ' : ' \u2212 ', { f: [y, k] }, ' = ', { bf: k }], a: op === '+' ? x + y : x - y });
      return out;
    };
    p.say = function (k) { return (a * k / b) + ' ' + sizeName(k) + (op === '+' ? ' + ' : ' \u2212 ') + (c * k / d) + ' ' + sizeName(k); };
    return p;
  }
  // P5 mixed: w a/b +- c/d. Typed as a fraction (improper).
  function mkMixAdd(level, w, a, b, op, c, d, rng) {
    var p = base('mixadd', level), A = F(w * b + a, b), C = F(c, d), r = op === '+' ? add(A, C) : sub(A, C), L = lcm(b, d);
    p.x = { w: w, a: a, b: b, op: op, c: c, d: d };
    p.prompt = [{ m: [w, a, b] }, op === '+' ? ' + ' : ' \u2212 ', { f: [c, d] }, ' = ', { q: 1 }];
    p.ask = [{ q: 1 }];
    p.ans = r;
    p.note = 'Type it as a fraction, like 7/4.';
    p.printed = [A, C, F(w, 1)];
    p.rows = op === '+'
      ? [{ label: { m: [w, a, b] }, v: A, segs: [{ v: A, c: 'a' }], den: b },
        { label: { f: [c, d] }, v: C, segs: [{ v: C, c: 'b' }], den: d, sign: '+' },
        { label: '=', v: r, segs: [{ v: A, c: 'a' }, { v: C, c: 'b' }], den: 0, res: true }]
      : [{ label: { m: [w, a, b] }, v: A, segs: [{ v: A, c: 'a' }], den: b },
        { label: { f: [c, d] }, v: C, segs: [{ v: C, c: 'b' }], den: d, sign: '\u2212' },
        { label: '=', v: A, segs: [{ v: r, c: 'a' }, { v: C, c: 'x' }], den: 0, res: true }];
    p.fits = function (k) { return k % L === 0; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function (k) {
      var x = (w * b + a) * k / b, y = c * k / d;
      return [{ t: [{ m: [w, a, b] }, ' = ', { bf: k }], a: x },
        { t: [{ f: [c, d] }, ' = ', { bf: k }], a: y },
        { t: [{ f: [x, k] }, op === '+' ? ' + ' : ' \u2212 ', { f: [y, k] }, ' = ', { bf: k }], a: op === '+' ? x + y : x - y }].filter(function (l, i) { return !(i === 1 && d === k); });
    };
    p.say = function (k) { return ((w * b + a) * k / b) + ' ' + sizeName(k) + (op === '+' ? ' + ' : ' \u2212 ') + (c * k / d) + ' ' + sizeName(k); };
    return p;
  }
  // P4 fraction of a set: a/b of N things.
  function mkSet(level, a, b, N, thing, rng) {
    var p = base('set', level), k = N / b;
    p.x = { a: a, b: b, N: N, thing: thing };
    p.prompt = [{ f: [a, b] }, ' of ' + N + ' ' + thing + ' = ', { q: 1 }];
    p.ask = [{ q: 1 }];
    p.unit = thing;
    p.ans = F(a * k, 1); p.ansInt = true;
    p.printed = [F(a, 1), F(b, 1), F(N, 1)];
    p.dots = N;
    p.groups = true;
    p.fits = function (c) { return c === b; };
    p.cuts = groupOpts(rng, b, N);
    p.lines = function () { return [{ t: [N + ' \u00f7 ' + b + ' = ', { b: 1 }, ' in each group'], a: k }]; };
    p.say = function () { return 'Take ' + a + ' of the ' + b + ' groups of ' + k; };
    p.take = a;
    return p;
  }
  function groupOpts(rng, good, N) {
    var opts = [good], pool = [];
    for (var g = 2; g <= 12; g++) if (g !== good && (!N || N % g === 0 || rng() < 0.3)) pool.push(g);
    shuffle(rng, pool);
    pool.sort(function (x, y) { return Math.abs(x - good) - Math.abs(y - good); });
    pool = pool.slice(0, 5); shuffle(rng, pool);
    while (opts.length < 4 && pool.length) opts.push(pool.shift());
    return opts.sort(function (x, y) { return x - y; });
  }
  // P4 mixed <-> improper. form 'toF': w a/b = ?/b. form 'toW': N/b = ? a/b (the whole part).
  function mkMixed(level, form, w, a, b, rng) {
    var p = base('mixed', level), N = w * b + a, V = F(N, b);
    p.x = { form: form, w: w, a: a, b: b };
    p.ansInt = true;
    if (form === 'toF') {
      p.prompt = [{ m: [w, a, b] }, ' = ', { qf: b }];
      p.ask = [{ qf: b }];
      p.ans = F(N, 1);
      p.lines = function () { return [{ t: [w + (w === 1 ? ' whole' : ' wholes') + ' = ', { bf: b }], a: w * b }]; };
    } else {
      p.prompt = [{ f: [N, b] }, ' = ', { qm: [a, b] }];
      p.ask = [{ qm: [a, b] }];
      p.ans = F(w, 1);
      p.lines = function () { return [{ t: [{ f: [N, b] }, ' \u2212 ', { f: [a, b] }, ' = ', { bf: b }], a: w * b }]; };
    }
    p.printed = [F(w, 1), F(a, 1), F(b, 1), F(N, 1)].filter(function (f, i) { return form === 'toF' ? i !== 3 : i !== 0; });
    p.rows = [{ label: form === 'toF' ? { m: [w, a, b] } : { f: [N, b] }, v: V, segs: [{ v: V, c: 'a' }], den: form === 'toF' ? 0 : b }];
    p.fits = function (c) { return c === b; };
    p.cuts = cutOpts(rng, p.fits);
    p.say = function () { return N + ' ' + sizeName(b) + ', ' + b + ' in a whole'; };
    return p;
  }
  // P5 a/b x k.
  function mkTimes(level, a, b, k, rng) {
    var p = base('times', level), r = simp(F(a * k, b)), segs = [];
    p.x = { a: a, b: b, k: k };
    p.prompt = [{ f: [a, b] }, ' \u00d7 ' + k + ' = ', { q: 1 }];
    p.ask = [{ q: 1 }];
    p.ans = r;
    p.printed = [F(a, b), F(k, 1), F(a, 1), F(b, 1)];
    for (var i = 0; i < k; i++) segs.push({ v: F(a, b), c: i % 2 ? 'b' : 'a' });
    p.rows = [{ label: k + ' \u00d7', v: r, segs: segs, den: b }];
    p.fits = function (c) { return c === b; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function () { return [{ t: [{ f: [a, b] }, ' \u00d7 ' + k + ' = ', { bf: b }], a: a * k }]; };
    p.say = function () { return k + ' lots of ' + a + ' ' + sizeName(b); };
    return p;
  }
  // P6 how many 1/b pieces fill w p/q? (q divides b)
  function mkHowMany(level, b, w, n, q, rng) {
    var p = base('howmany', level), V = F(w * q + n, q);
    p.x = { b: b, w: w, n: n, q: q };
    p.prompt = ['How many ', { f: [1, b] }, ' pieces fill ', tok(V), '?'];
    p.ask = [{ q: 1 }];
    p.unit = 'pieces';
    p.ans = F(w * b + n * b / q, 1); p.ansInt = true;
    p.printed = [F(1, b), V, F(b, 1), F(w, 1), F(n, 1), F(q, 1)];
    p.rows = [{ label: tok(V), v: V, segs: [{ v: V, c: 'a' }], den: q }];
    p.fits = function (c) { return c === b; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function () {
      var out = [{ t: [w + (w === 1 ? ' whole' : ' wholes') + ' = ', { bf: b }], a: w * b }];
      out.push({ t: [{ f: [n, q] }, ' = ', { bf: b }], a: n * b / q });
      return out;
    };
    p.say = function () { return (w * b + n * b / q) + ' ' + sizeName(b); };
    return p;
  }
  // P6 a/b / k.
  function mkDivWhole(level, a, b, k, rng) {
    var p = base('divwhole', level), c = b * k, r = simp(F(a, c));
    p.x = { a: a, b: b, k: k };
    p.prompt = [{ f: [a, b] }, ' \u00f7 ' + k + ' = ', { q: 1 }];
    p.ask = [{ q: 1 }];
    p.ans = r;
    p.printed = [F(a, b), F(k, 1), F(a, 1), F(b, 1)];
    p.rows = [{ label: { f: [a, b] }, v: F(a, b), segs: [{ v: r, c: 'a' }, { v: sub(F(a, b), r), c: 'b' }], den: b }];
    p.fits = function (x) { return x === c; };
    p.cuts = cutOpts(rng, p.fits);
    p.lines = function () {
      return [{ t: [{ f: [a, b] }, ' = ', { bf: c }], a: a * k },
        { t: [{ f: [a * k, c] }, ' \u00f7 ' + k + ' = ', { bf: c }], a: a }];
    };
    p.say = function () { return a * k + ' ' + sizeName(c) + ' in ' + k + ' equal shares'; };
    return p;
  }
  // P6 ratio: a bar of N bits, red : blue = r : s. ask 'red' | 'blue' | 'more'.
  function mkRatio(level, N, r, s, askWhat, rng) {
    var p = base('ratio', level), parts = r + s, k = N / parts;
    p.x = { N: N, r: r, s: s, ask: askWhat };
    var q = askWhat === 'red' ? 'How many bits are red?' : askWhat === 'blue' ? 'How many bits are blue?'
      : 'How many more ' + (r > s ? 'red' : 'blue') + ' bits than ' + (r > s ? 'blue' : 'red') + '?';
    p.prompt = ['A bar of ' + N + ' bits. Red : blue = ' + r + ' : ' + s + '. ' + q];
    p.ask = [{ q: 1 }];
    p.unit = 'bits';
    p.ans = F(askWhat === 'red' ? r * k : askWhat === 'blue' ? s * k : Math.abs(r - s) * k, 1); p.ansInt = true;
    p.printed = [F(N, 1), F(r, 1), F(s, 1)];
    p.bits = N; p.groups = true; p.ratio = [r, s];
    p.fits = function (c) { return c === parts; };
    p.cuts = groupOpts(rng, parts, 0);
    p.lines = function () {
      return [{ t: [r + ' + ' + s + ' = ', { b: 1 }, ' parts'], a: parts },
        { t: [N + ' \u00f7 ' + parts + ' = ', { b: 1 }, ' bits a part'], a: k }];
    };
    p.say = function () { return parts + ' parts of ' + k + ' bits'; };
    return p;
  }

  // Fill: tray pieces (each used once); fill `wholes` exactly with n pieces. One answer.
  function mkFill(kind, level, dens, n, wholes) {
    var p = base(kind, level), L = dens.reduce(lcm, 1);
    p.x = { dens: dens.slice(), n: n, wholes: wholes };
    p.L = L; p.wholes = wholes; p.n = n;
    p.prompt = ['Fill ', { strong: wholes === 1 ? '1 whole' : wholes + ' wholes' }, ' exactly. Use ', { strong: String(n) }, ' pieces.'];
    p.tray = dens.slice().sort(function (a, b) { return a - b; }).map(function (d) { return { n: 1, d: d, bits: L / d }; });
    var sizes = sizesOf(p.tray);
    p.answers = fillAnswers(sizes, n, wholes * L, 3);
    p.sizes = sizes;
    p.solution = p.answers.length ? expand(sizes, p.answers[0]) : null;
    p.ans = F(wholes, 1);
    return p;
  }
  function sizesOf(tray) {
    var by = {}, out = [];
    tray.forEach(function (t) {
      if (!by[t.d]) { by[t.d] = { d: t.d, bits: t.bits, count: 0 }; out.push(by[t.d]); }
      by[t.d].count++;
    });
    return out;
  }
  function expand(sizes, counts) {
    var out = [];
    sizes.forEach(function (s, i) { for (var k = 0; k < counts[i]; k++) out.push(s.d); });
    return out;
  }
  // Balance: left pieces, right pieces and a gap. tray: unit pieces, unlimited.
  // Steps: add tray pieces to the right until level. Type: the gap.
  function mkBalance(kind, level, left, right, units) {
    var p = base(kind, level), all = left.concat(right), L = units.reduce(lcm, all.reduce(function (m, f) { return lcm(m, f.d); }, 1));
    var Lv = left.reduce(add, F(0, 1)), Rv = right.reduce(add, F(0, 1)), g = sub(Lv, Rv);
    p.x = { left: left.map(fText), right: right.map(fText), units: units.slice() };
    p.L = L; p.left = left; p.right = right; p.leftV = Lv; p.rightV = Rv; p.gap = g;
    p.tray = units.map(function (d) { return { n: 1, d: d, bits: L / d, inf: true }; });
    p.ans = g;
    p.printed = all.concat([Lv]);
    if (kind === 'fewest') {
      var coins = p.tray.map(function (t) { return t.bits; }), sol = g.n > 0 ? fewest(coins, bitsOf(g, L)) : null;
      p.solution = sol && sol.map(function (i) { return p.tray[i].d; }).sort(function (a, b) { return a - b; });
      p.min = sol ? sol.length : 0;
      p.prompt = ['Make both sides the ', { strong: 'same' }, '. Use the ', { strong: 'fewest' }, ' pieces you can.'];
    } else {
      var c2 = p.tray.map(function (t) { return t.bits; }), s2 = g.n > 0 ? fewest(c2, bitsOf(g, L)) : null;
      p.solution = s2 && s2.map(function (i) { return p.tray[i].d; }).sort(function (a, b) { return a - b; });
      p.prompt = ['Make both sides the ', { strong: 'same' }, '. What goes in the ', { q: 1 }, '?'];
      p.ask = [{ q: 1 }];
    }
    return p;
  }

  // ---- checks ----
  function printedHit(p) {
    return p.printed.some(function (f) { return eq(f, p.ans); });
  }
  function valid(p) {
    if (!p) return false;
    if (p.kind === 'fill' || p.kind === 'fill2') return p.answers.length === 1 && p.L <= 24;
    if (p.tray) {
      if (!(p.gap.n > 0) || p.L > 24 || !p.solution) return false;
      if (p.kind === 'fewest') return p.min >= 2 && p.min <= 4 && val(p.gap) < 1;
      return !whole(p.gap) && p.gap.d <= 12 && !printedHit(p);
    }
    if (!(p.ans.n > 0) || printedHit(p)) return false;
    if (p.ansInt && !whole(p.ans)) return false;
    if (!p.ansInt && whole(p.ans) && p.kind !== 'times') return false;
    if (p.ans.n > 9999) return false;
    var good = p.cuts.filter(p.fits);
    if (!good.length || p.cuts.length < 3) return false;
    // Every line has a whole answer, 1-999, for every fitting cut.
    return good.every(function (c) {
      if (c > 24) return false;
      return p.lines(c).every(function (l) { return l.a > 0 && l.a < 1000 && Math.floor(l.a) === l.a; });
    });
  }

  // ---- the generator ----
  var FAMILIES = [[2, 4, 8], [3, 6, 12], [5, 10], [2, 4], [3, 6]];
  function frac(rng, d) { return F(ri(rng, 1, d - 1), d); }
  function proper(rng, d) {   // a proper fraction in simplest form with denominator d
    for (var i = 0; i < 20; i++) { var f = frac(rng, d); if (isSimp(f)) return f; }
    return F(1, d);
  }
  function genKind(kind, level, rng) {
    var f, b, d, A, C;
    switch (kind) {
      case 'fill': {
        var fam = one(rng, FAMILIES.slice(0, 3)), n = ri(rng, 3, 5), L = fam[fam.length - 1];
        var sols = [];
        var sz = fam.map(function (x) { return { d: x, bits: L / x, count: 9 }; });
        fillAnswers(sz, n, L, 60).forEach(function (c) { sols.push(expand(sz, c)); });
        if (!sols.length) return null;
        var pieces = one(rng, sols).slice(), decoys = ri(rng, 1, 3);
        var extra = fam.concat(fam[0] === 2 ? [3] : fam[0] === 3 ? [4] : [2]);
        for (var k = 0; k < decoys; k++) pieces.push(one(rng, extra));
        return mkFill('fill', level, pieces, n, 1);
      }
      case 'fill2': {
        var fams = [[2, 3, 4, 6], [2, 3, 4, 6, 12], [2, 4, 8, 3, 6]], fm = one(rng, fams), L2 = fm.reduce(lcm, 1), n2 = ri(rng, 5, 7);
        var sz2 = fm.map(function (x) { return { d: x, bits: L2 / x, count: 4 }; });
        var s2 = fillAnswers(sz2, n2, 2 * L2, 200).map(function (c) { return expand(sz2, c); });
        if (!s2.length) return null;
        var pc = one(rng, s2).slice(), dc = ri(rng, 2, 3);
        for (var k2 = 0; k2 < dc; k2++) pc.push(one(rng, fm));
        return mkFill('fill2', level, pc, n2, 2);
      }
      case 'equal': {
        var fam3 = one(rng, FAMILIES), i1 = ri(rng, 0, fam3.length - 2), i2 = ri(rng, i1 + 1, fam3.length - 1);
        b = fam3[i1]; d = fam3[i2];
        f = proper(rng, b);
        if (rng() < 0.3) { // the other way: a bigger size back to the smaller one
          var m = d / b;
          return mkEqualBack(level, f.n * m, d, b, rng);
        }
        return mkEqual(level, f.n, b, d, rng);
      }
      case 'addrel': {
        var fam4 = one(rng, FAMILIES), j1 = ri(rng, 0, fam4.length - 2), j2 = ri(rng, j1 + 1, fam4.length - 1);
        b = fam4[j1]; d = fam4[j2];
        A = proper(rng, b); C = proper(rng, d);
        if (rng() < 0.5) { var t = A; A = C; C = t; }
        return mkAdd('addrel', level, A.n, A.d, rng() < 0.55 ? '+' : '-', C.n, C.d, rng);
      }
      case 'add': {
        var ds = [2, 3, 4, 5, 6, 8, 10, 12];
        b = one(rng, ds); d = one(rng, ds);
        if (b === d || b % d === 0 || d % b === 0 || lcm(b, d) > 24) return null;
        A = proper(rng, b); C = proper(rng, d);
        return mkAdd('add', level, A.n, A.d, rng() < 0.55 ? '+' : '-', C.n, C.d, rng);
      }
      case 'mixadd': {
        var ds2 = [2, 3, 4, 5, 6, 8, 10, 12];
        b = one(rng, ds2); d = one(rng, ds2);
        if (lcm(b, d) > 24) return null;
        A = proper(rng, b); C = proper(rng, d);
        return mkMixAdd(level, ri(rng, 1, 2), A.n, A.d, rng() < 0.6 ? '+' : '-', C.n, C.d, rng);
      }
      case 'set': {
        b = one(rng, [2, 3, 4, 5, 6]);
        var kk = ri(rng, 2, Math.floor(24 / b)), a = ri(rng, b === 2 ? 1 : 2, b - 1);
        if (b === 2) a = 1;
        return mkSet(level, a, b, b * kk, one(rng, THINGS), rng);
      }
      case 'mixed': {
        b = one(rng, [2, 3, 4, 5, 6, 8]);
        var w = ri(rng, 1, b <= 4 ? 3 : 2);
        f = proper(rng, b);
        return mkMixed(level, rng() < 0.5 ? 'toF' : 'toW', w, f.n, b, rng);
      }
      case 'times': {
        b = one(rng, [2, 3, 4, 5, 6, 8]);
        f = proper(rng, b);
        var k3 = ri(rng, 2, 6);
        if (f.n * k3 / b > 4) return null;
        return mkTimes(level, f.n, b, k3, rng);
      }
      case 'balance': case 'balance2': {
        var big = kind === 'balance2';
        var dd = [2, 3, 4, 6, 8, 12], left = [], right = [];
        var nl = big ? ri(rng, 2, 3) : ri(rng, 1, 2), nr = big ? 2 : 1;
        for (var x = 0; x < nl; x++) left.push(rng() < (big ? 0.4 : 0.5) ? F(1, 1) : proper(rng, one(rng, dd)));
        for (var y = 0; y < nr; y++) right.push(proper(rng, one(rng, dd)));
        left.sort(function (u, v) { return val(v) - val(u); });
        var g = sub(left.reduce(add, F(0, 1)), right.reduce(add, F(0, 1)));
        if (g.n <= 0 || g.d > 12) return null;
        var units = dd.filter(function (u) { return g.d % u === 0 || (u <= 4); });
        if (units.indexOf(g.d) < 0 && g.d > 1) units.push(g.d);
        units = units.filter(function (u, i) { return units.indexOf(u) === i; }).sort(function (p1, p2) { return p1 - p2; });
        return mkBalance(kind, level, left, right, units);
      }
      case 'fewest': {
        var dd2 = [2, 3, 4, 6, 8, 12], r1 = proper(rng, one(rng, dd2)), r2 = proper(rng, one(rng, dd2));
        var gap = F(ri(rng, 3, 23), 24);
        var Lv = add(add(r1, r2), gap);
        if (val(Lv) > 3) return null;
        var lw = Math.floor(val(Lv)), rem = sub(Lv, F(lw, 1)), lp = [];
        for (var z = 0; z < lw; z++) lp.push(F(1, 1));
        if (rem.n > 0) lp.push(rem);
        if (rem.n > 0 && rem.d > 12) return null;
        return mkBalance('fewest', level, lp, [r1, r2], [2, 3, 4, 6, 8, 12]);
      }
      case 'howmany': {
        b = one(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
        var qs = [2, 3, 4, 5, 6, 8, 10, 12].filter(function (q) { return b % q === 0; });
        var q = one(rng, qs), nn = proper(rng, q);
        return mkHowMany(level, b, ri(rng, 1, 3), nn.n, q, rng);
      }
      case 'divwhole': {
        var k4 = ri(rng, 2, 4);
        b = one(rng, [2, 3, 4, 5, 6, 8].filter(function (x) { return x * k4 <= 24; }));
        f = proper(rng, b);
        return mkDivWhole(level, f.n, b, k4, rng);
      }
      case 'ratio': {
        var r = ri(rng, 1, 5), s = ri(rng, 1, 5);
        if (gcd(r, s) !== 1 || r + s < 3) return null;
        var parts = r + s, kb = ri(rng, 2, Math.floor(24 / parts));
        if (kb < 2) return null;
        var askWhat = r === s ? one(rng, ['red', 'blue']) : one(rng, ['red', 'blue', 'more']);
        return mkRatio(level, parts * kb, r, s, askWhat, rng);
      }
    }
    return null;
  }
  // P4 the other way: n/d = ?/b (simplify into the bigger size).
  function mkEqualBack(level, n, d, b, rng) {
    var p = mkEqual(level, n, d, b, rng);
    p.x.back = true;
    return p;
  }

  function generate(level, rng) {
    var L = LEVELS[level];
    var kinds = L.kinds;
    for (var tries = 0; tries < 400; tries++) {
      var kind = kinds[Math.floor(rng() * kinds.length)];
      var p = genKind(kind, level, rng);
      if (valid(p)) return p;
    }
    return null;
  }

  // ---- codes ----
  function levelOf(ch) { ch = String(ch).toUpperCase(); return LEVELS[ch] ? ch : null; }
  function formatCode(level, seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return level + '-' + s;
  }
  function parseCode(text) {
    var m = /^\s*([456Cc])\s*[-\s#]?\s*(\d{1,5})\s*$/.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = levelOf(m[1]), seed = parseInt(m[2], 10);
    return { level: level, seed: seed, code: formatCode(level, seed) };
  }
  var LV_NUM = { 4: 4, 5: 5, 6: 6, C: 7 };
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var p = generate(c.level, mulberry32((c.seed * 8 + LV_NUM[c.level]) >>> 0));
    if (!p) return null;
    p.code = c.code; p.seed = c.seed;
    return p;
  }
  function randomCode(level, rnd) { return formatCode(level, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV hash, like Letter Sums).
  function dailyCode(level, date) {
    var s = dateKey(date) + 'F' + level, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(level, h % MAX_SEED);
  }

  // ---- play ----
  // Check a typed answer: { ok, note } . note when right but not simplest.
  function check(p, text) {
    var f = parse(text);
    if (!f) return { ok: false, bad: true };
    if (p.ansInt && f.d !== 1) {
      if (!eq(f, p.ans)) return { ok: false };
      return { ok: true, note: 'Counts. Simplest is ' + fText(p.ans) + '.' };
    }
    if (!eq(f, p.ans)) return { ok: false };
    if (!isSimp(f)) return { ok: true, note: 'Counts. Simplest is ' + fText(p.ans) + '.' };
    return { ok: true };
  }
  // The board for tray puzzles, rebuilt from the placed pieces (tray indices).
  // Returns { placed: [d], bits, used: [count per tray index], full, won, over }.
  function trayState(p, placed) {
    var bits = 0, used = p.tray.map(function () { return 0; }), list = [], ok = 0;
    var goal = p.kind === 'fill' || p.kind === 'fill2' ? p.wholes * p.L : bitsOf(p.gap, p.L);
    for (var i = 0; i < (placed || []).length; i++) {
      var t = p.tray[placed[i]];
      if (!t || (!t.inf && used[placed[i]] >= 1) || bits + t.bits > goal) break;
      used[placed[i]]++; bits += t.bits; list.push(t.d); ok++;
    }
    var full = bits === goal;
    var won = full && (p.kind === 'fill' || p.kind === 'fill2' ? list.length === p.n : p.kind === 'fewest' ? list.length === p.min : true);
    return { list: list, bits: bits, goal: goal, used: used, ok: ok, full: full, won: won };
  }
  // Can tray piece i go in now? 'ok' | 'used' | 'big'
  function canPlace(p, st, i) {
    var t = p.tray[i];
    if (!t) return 'used';
    if (!t.inf && st.used[i] >= 1) return 'used';
    if (st.bits + t.bits > st.goal) return 'big';
    return 'ok';
  }
  // The next piece toward an answer from here, or -1 when the pieces in are off the path (undo).
  function nextPiece(p, st) {
    var want;
    if (p.kind === 'fill' || p.kind === 'fill2') {
      want = p.solution.slice();
      for (var i = 0; i < st.list.length; i++) {
        var j = want.indexOf(st.list[i]);
        if (j < 0) return -1;
        want.splice(j, 1);
      }
    } else {
      var coins = p.tray.map(function (t) { return t.bits; }), rest = fewest(coins, st.goal - st.bits);
      if (!rest) return -1;
      if (p.kind === 'fewest' && st.list.length + rest.length > p.min) return -1;
      want = rest.map(function (k) { return p.tray[k].d; });
    }
    if (!want.length) return -1;
    want.sort(function (a, b) { return a - b; });
    for (var w = 0; w < want.length; w++) {
      for (var k = 0; k < p.tray.length; k++) if (p.tray[k].d === want[w] && canPlace(p, st, k) === 'ok') return k;
    }
    return -1;
  }
  // Tray indices for a full answer (Show answer, and tests).
  function solutionIdx(p) {
    var out = [], st = trayState(p, out);
    for (var g = 0; g < 40 && !st.won; g++) {
      var k = nextPiece(p, st);
      if (k < 0) break;
      out.push(k); st = trayState(p, out);
    }
    return out;
  }

  var Fractions = {
    LEVELS: LEVELS, ORDER: ORDER, KIND_NAME: KIND_NAME, MAX_SEED: MAX_SEED, mulberry32: mulberry32,
    F: F, gcd: gcd, lcm: lcm, simp: simp, add: add, sub: sub, eq: eq, isSimp: isSimp, fText: fText, mText: mText, tok: tok,
    parse: parse, sizeName: sizeName, sizeShort: sizeShort, fillAnswers: fillAnswers, fewest: fewest,
    mkEqual: mkEqual, mkAdd: mkAdd, mkMixAdd: mkMixAdd, mkSet: mkSet, mkMixed: mkMixed, mkTimes: mkTimes,
    mkHowMany: mkHowMany, mkDivWhole: mkDivWhole, mkRatio: mkRatio, mkFill: mkFill, mkBalance: mkBalance,
    valid: valid, generate: generate, genKind: genKind, formatCode: formatCode, parseCode: parseCode, fromCode: fromCode,
    randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode, check: check, trayState: trayState,
    canPlace: canPlace, nextPiece: nextPiece, solutionIdx: solutionIdx
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Fractions;
  else root.Fractions = Fractions;
})(typeof window !== 'undefined' ? window : globalThis);
