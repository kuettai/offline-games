// Bar Models: school word problems solved with the model method (bars cut into
// equal units). Pure logic, no DOM: codes, the seeded generator, the model
// checker, the working lines and the hint steps. Used by barmodels-ui.js and
// the tests (node).
(function (root) {
  'use strict';
  var LEVELS = ['4', '5', '6', 'C'];
  var LEVEL_NAME = { 4: 'P4', 5: 'P5', 6: 'P6', C: 'Challenge' };
  var MAX_UNITS = { 4: 6, 5: 10, 6: 15, C: 15 };
  var MAX_SEED = 100000;
  var NAMES = ['Ali', 'Ben', 'Mei', 'Siti', 'Raj', 'Lina', 'Tom', 'Ana', 'Kim', 'Dan', 'Amy', 'Omar', 'Lily', 'Sam'];
  var HER = { Mei: 1, Siti: 1, Lina: 1, Ana: 1, Kim: 1, Amy: 1, Lily: 1 };
  var THINGS = [{ n: 'marbles' }, { n: 'stickers' }, { n: 'beads' }, { n: 'stamps' }, { n: 'cards' }, { n: 'pens' }, { money: true, n: 'dollars' }];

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
  function int(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

  // ---- codes ----
  function formatCode(level, seed) { var s = String(seed); while (s.length < 5) s = '0' + s; return level + '-' + s; }
  function parseCode(text) {
    var m = /^\s*(?:P\s*)?([456C])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = m[1].toUpperCase(), seed = parseInt(m[2], 10);
    return { level: level, seed: seed, code: formatCode(level, seed) };
  }
  function randomCode(level, rnd) { return formatCode(level, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function dailyCode(level, date) {
    var s = dateKey(date) + 'B' + level, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(level, h % MAX_SEED);
  }

  // ---- story words ----
  function amt(th, x) { return th.money ? '$' + x : x + ' ' + th.n; }
  function many(th) { return th.money ? 'as much money' : 'as many ' + th.n; }
  function moreThan(th, d) { return th.money ? '*$' + d + ' more* than' : '*' + d + ' more* ' + th.n + ' than'; }
  function lessThan(th, d) { return th.money ? '*$' + d + ' less* than' : '*' + d + ' fewer* ' + th.n + ' than'; }
  function hisher(name) { return HER[name] ? 'her' : 'his'; }
  function howMany(th) { return th.money ? 'How much money' : 'How many ' + th.n; }
  function stuff(th, name) { return hisher(name) + (th.money ? ' money' : ' ' + th.n); }
  function two(r) {
    var a = pick(r, NAMES), b;
    do { b = pick(r, NAMES); } while (b.charAt(0) === a.charAt(0));
    return [a, b];
  }
  function u(n) { return n === 1 ? '1 unit' : n + ' units'; }

  // A model: { bars: [{ q, n, bits: [label] }], braces: [{ k: 'p', bar, a, b, lab } | { k: 't', i0, i1, lab }] }.
  // q = index in the puzzle's chips (who the bar is); n = equal units; bits = parts that
  // are not units. A label is a number, '?' or null. Parts of a bar: units 0..n-1, then bits.
  function bar(q, n, bits) { return { q: q, n: n, bits: bits || [] }; }
  function pb(barI, a, b, lab) { return { k: 'p', bar: barI, a: a, b: b, lab: lab }; }
  function tb(i0, i1, lab) { return { k: 't', i0: i0, i1: i1, lab: lab }; }
  function whole(m, i, lab) { var b = m.bars[i]; return pb(i, 0, b.n + b.bits.length - 1, lab); }

  // Each type returns a draft: { type, kind, story, ask, th, U, answer, chips: [{name, v}], nums, printed, model, lines(s), why }
  var TYPES = {};
  // P4: n times as many, a total.
  TYPES.times = function (r) {
    var nm = two(r), th = pick(r, THINGS), k = int(r, 2, 5), U = int(r, 3, 40), T = (k + 1) * U, askA = r() < 0.6;
    var m = { bars: [bar(0, k), bar(1, 1)], braces: [tb(0, 1, T)] };
    m.braces.push(whole(m, askA ? 0 : 1, '?'));
    return { type: 'times', kind: 'Part-whole', th: th, U: U, answer: askA ? k * U : U,
      story: nm[0] + ' has *' + k + ' times* ' + many(th) + ' as ' + nm[1] + '. They have *' + amt(th, T) + '* altogether.',
      ask: howMany(th) + ' does *' + nm[askA ? 0 : 1] + '* have?',
      chips: [{ name: nm[0], v: k * U }, { name: nm[1], v: U }], nums: [T], printed: [k, T], model: m,
      lines: function (s) {
        return [{ t: u((k + 1) * s) + ' = ', v: T, tag: 'Total', given: true },
          { t: '1 unit = ' + T + ' \u00f7 ' + (k + 1) * s + ' = ', v: T / ((k + 1) * s), tag: '\u00f7 units' },
          askA ? { t: nm[0] + ' = ' + u(k * s) + ' = ' + k * s + ' \u00d7 ' + U / s + ' = ', v: k * U, tag: '\u00d7 units' }
            : { t: nm[1] + ' = ' + u(s) + ' = ', v: U, tag: '\u00d7 units' }];
      },
      why: [nm[0] + ' has ' + k + ' times ' + nm[1] + '\u2019s: ' + nm[0] + ' is ' + k + ' units, ' + nm[1] + ' is 1 unit.', 'Both bars together are ' + amt(th, T) + ': a brace across both bars.'] };
  };
  // P4: n more than, a total.
  TYPES.more = function (r) {
    var nm = two(r), th = pick(r, THINGS), U = int(r, 10, 60), d = int(r, Math.ceil(U * 0.3), Math.floor(U * 0.9)), T = 2 * U + d, askB = r() < 0.6;
    var fewer = r() < 0.4;
    var m = { bars: [bar(1, 1), bar(0, 1, [d])], braces: [tb(0, 1, T)] };
    m.braces.push(whole(m, askB ? 0 : 1, '?'));
    return { type: 'more', kind: 'Comparison', th: th, U: U, answer: askB ? U : U + d,
      story: (fewer ? nm[1] + ' has ' + lessThan(th, d) + ' ' + nm[0] : nm[0] + ' has ' + moreThan(th, d) + ' ' + nm[1]) +
        '. They have *' + amt(th, T) + '* altogether.',
      ask: howMany(th) + ' does *' + nm[askB ? 1 : 0] + '* have?',
      chips: [{ name: nm[0], v: U + d }, { name: nm[1], v: U }], nums: [T, d], printed: [d, T], model: m,
      lines: function (s) {
        return [{ t: u(2 * s) + ' = ' + T + ' \u2212 ' + d + ' = ', v: 2 * U, tag: 'Take away the bit' },
          { t: '1 unit = ' + 2 * U + ' \u00f7 ' + 2 * s + ' = ', v: U / s, tag: '\u00f7 units' }]
          .concat(askB ? (s === 1 ? [] : [{ t: nm[1] + ' = ' + u(s) + ' = ', v: U, tag: '\u00d7 units' }])
            : [{ t: nm[0] + ' = ' + (s === 1 ? '1 unit' : u(s)) + ' + ' + d + ' = ', v: U + d, tag: 'Add the bit' }]);
      },
      why: [nm[0] + ' and ' + nm[1] + ' each get 1 unit; ' + nm[0] + '\u2019s bar has a bit of ' + d + ' more.', 'Both bars together are ' + amt(th, T) + ': a brace across both bars.'] };
  };
  // P4: n times as many, and the difference.
  TYPES.diff = function (r) {
    var nm = two(r), th = pick(r, THINGS), k = int(r, 3, 6), U = int(r, 3, 40), D = (k - 1) * U, ask = int(r, 0, 2);
    var m = { bars: [bar(0, k), bar(1, 1)], braces: [pb(0, 1, k - 1, D)] };
    m.braces.push(ask === 2 ? tb(0, 1, '?') : whole(m, ask, '?'));
    var ans = [k * U, U, (k + 1) * U][ask];
    return { type: 'diff', kind: 'Comparison', th: th, U: U, answer: ans,
      story: nm[0] + ' has *' + k + ' times* ' + many(th) + ' as ' + nm[1] + '. ' + nm[0] + ' has ' + moreThan(th, D) + ' ' + nm[1] + '.',
      ask: ask === 2 ? howMany(th) + ' do they have *altogether*?' : howMany(th) + ' does *' + nm[ask] + '* have?',
      chips: [{ name: nm[0], v: k * U }, { name: nm[1], v: U }], nums: [D], printed: [k, D], model: m,
      lines: function (s) {
        var n = [k, 1, k + 1][ask] * s;
        return [{ t: u((k - 1) * s) + ' = ', v: D, tag: 'Difference', given: true },
          { t: '1 unit = ' + D + ' \u00f7 ' + (k - 1) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 2 ? 'Both' : nm[ask]) + ' = ' + u(n) + ' = ' + n + ' \u00d7 ' + U / s + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: [nm[0] + ' is ' + k + ' units, ' + nm[1] + ' is 1 unit.', 'The ' + (k - 1) + ' extra units of ' + nm[0] + ' are the ' + amt(th, D) + ' more: brace them.'] };
  };
  // P5: same at first, one gives some away, then n times.
  TYPES.gave = function (r) {
    var nm = two(r), th = pick(r, THINGS), k = int(r, 3, 7), U = int(r, 3, 30), x = (k - 1) * U, askLeft = r() < 0.3;
    var m = { bars: [bar(0, k), bar(1, k)], braces: [pb(0, 1, k - 1, x)] };
    m.braces.push(askLeft ? pb(0, 0, 0, '?') : whole(m, 1, '?'));
    var verb = th.money ? 'spent' : 'gave away';
    return { type: 'gave', kind: 'Before-after', th: th, U: U, answer: askLeft ? U : k * U,
      story: nm[0] + ' and ' + nm[1] + ' had the *same* ' + (th.money ? 'amount of money' : 'number of ' + th.n) + '. ' + nm[0] + ' ' + verb + ' *' + amt(th, x) + '*. Then ' + nm[1] + ' had *' + k + ' times* ' + many(th) + ' as ' + nm[0] + '.',
      ask: askLeft ? howMany(th) + ' did *' + nm[0] + '* have left?' : howMany(th) + ' did *' + nm[1] + '* have?',
      chips: [{ name: nm[0], v: k * U }, { name: nm[1], v: k * U }, { name: nm[0] + ' after', v: U }], nums: [x], printed: [x, k], model: m,
      lines: function (s) {
        return [{ t: u((k - 1) * s) + ' = ', v: x, tag: verb.charAt(0).toUpperCase() + verb.slice(1), given: true },
          { t: '1 unit = ' + x + ' \u00f7 ' + (k - 1) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          askLeft ? { t: nm[0] + ' left = ' + u(s) + ' = ', v: U, tag: '\u00d7 units' } : { t: nm[1] + ' = ' + u(k * s) + ' = ' + k * s + ' \u00d7 ' + U / s + ' = ', v: k * U, tag: '\u00d7 units' }];
      },
      why: ['Same at first: both bars are ' + k + ' units. After, ' + nm[0] + ' has 1 unit left.', 'The other ' + (k - 1) + ' units of ' + nm[0] + ' are the ' + amt(th, x) + ': brace them.'] };
  };
  function ratioPair(r, hi) {
    var p, q;
    do { p = int(r, 1, hi - 1); q = int(r, p + 1, hi); } while (gcd(p, q) !== 1);
    return [p, q];
  }
  // P5: ratio with the difference or the total.
  TYPES.ratio = function (r) {
    var nm = two(r), th = pick(r, THINGS), byDiff = r() < 0.5, pq;
    do { pq = ratioPair(r, 9); } while (byDiff && pq[1] - pq[0] < 2);
    var p = pq[0], q = pq[1], U = int(r, 2, 30);
    var D = (q - p) * U, T = (p + q) * U;
    var ask = int(r, 0, 2);
    var m = { bars: [bar(0, p), bar(1, q)], braces: [] };
    m.braces.push(byDiff ? pb(1, p, q - 1, D) : tb(0, 1, T));
    var asks = byDiff ? [p * U, q * U, T] : [p * U, q * U, D];
    if (ask < 2) m.braces.push(whole(m, ask, '?'));
    else m.braces.push(byDiff ? tb(0, 1, '?') : pb(1, p, q - 1, '?'));
    var askText = ask < 2 ? howMany(th) + ' does *' + nm[ask] + '* have?' : byDiff ? howMany(th) + ' do they have *in all*?' : howMany(th) + ' more does *' + nm[1] + '* have than ' + nm[0] + '?';
    if (!byDiff && ask === 2 && th.money) askText = 'How much more money does *' + nm[1] + '* have than ' + nm[0] + '?';
    return { type: 'ratio', kind: 'Ratio', th: th, U: U, answer: asks[ask],
      story: 'The ratio of ' + nm[0] + '\u2019s ' + (th.money ? 'money' : th.n) + ' to ' + nm[1] + '\u2019s is *' + p + ' : ' + q + '*. ' +
        (byDiff ? nm[1] + ' has ' + moreThan(th, D) + ' ' + nm[0] + '.' : 'They have *' + amt(th, T) + '* altogether.'),
      ask: askText, chips: [{ name: nm[0], v: p * U }, { name: nm[1], v: q * U }], nums: [byDiff ? D : T], printed: [p, q, byDiff ? D : T], model: m,
      lines: function (s) {
        var giv = byDiff ? (q - p) * s : (p + q) * s, gv = byDiff ? D : T, n = [p, q, byDiff ? p + q : q - p][ask] * s;
        return [{ t: u(giv) + ' = ', v: gv, tag: byDiff ? 'Difference' : 'Total', given: true },
          { t: '1 unit = ' + gv + ' \u00f7 ' + giv + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask < 2 ? nm[ask] : byDiff ? 'In all' : 'Difference') + ' = ' + u(n) + ' = ' + n + ' \u00d7 ' + U / s + ' = ', v: asks[ask], tag: '\u00d7 units' }];
      },
      why: [p + ' : ' + q + ' means ' + nm[0] + ' is ' + p + ' units and ' + nm[1] + ' is ' + q + ' units.', byDiff ? 'The ' + (q - p) + ' extra units of ' + nm[1] + ' are ' + amt(th, D) + ': brace them.' : 'Both bars together are ' + amt(th, T) + ': a brace across both.'] };
  };
  // P5: a fraction of a whole is used, the rest is known.
  TYPES.frac = function (r) {
    var nm = two(r), th = pick(r, THINGS), n = int(r, 3, 10), mm, U = int(r, 2, 25);
    do { mm = int(r, 1, n - 2); } while (gcd(mm, n) !== 1);
    var L = (n - mm) * U, askSpent = r() < 0.35, verb = th.money ? 'spent' : 'gave away';
    var m = { bars: [bar(0, n)], braces: [pb(0, mm, n - 1, L)] };
    m.braces.push(askSpent ? pb(0, 0, mm - 1, '?') : whole(m, 0, '?'));
    return { type: 'frac', kind: 'Fraction', th: th, U: U, answer: askSpent ? mm * U : n * U,
      story: nm[0] + ' ' + verb + ' *' + mm + '/' + n + '* of ' + stuff(th, nm[0]) + '. ' + (HER[nm[0]] ? 'She' : 'He') + ' had *' + amt(th, L) + '* left.',
      ask: askSpent ? (th.money ? 'How much did *' + nm[0] + '* spend?' : 'How many ' + th.n + ' did *' + nm[0] + '* give away?') : howMany(th) + ' did *' + nm[0] + '* have at first?',
      chips: [{ name: nm[0], v: n * U }], nums: [L], printed: [mm, n, L], model: m,
      lines: function (s) {
        var k = (askSpent ? mm : n) * s;
        return [{ t: u((n - mm) * s) + ' = ', v: L, tag: 'Left', given: true },
          { t: '1 unit = ' + L + ' \u00f7 ' + (n - mm) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (askSpent ? verb.charAt(0).toUpperCase() + verb.slice(1) : 'At first') + ' = ' + u(k) + ' = ' + k + ' \u00d7 ' + U / s + ' = ', v: k * U / s, tag: '\u00d7 units' }];
      },
      why: ['Cut ' + nm[0] + '\u2019s bar into ' + n + ' units: ' + mm + ' ' + verb + ', ' + (n - mm) + ' left.', 'The ' + (n - mm) + ' units left are ' + amt(th, L) + ': brace them.'] };
  };
  // P6: a fraction, then a fraction of the rest.
  TYPES.rem = function (r) {
    var nm = two(r), money = r() < 0.6, th = money ? THINGS[6] : pick(r, THINGS.slice(0, 6)), a, c, b;
    do { a = int(r, 2, 5); c = int(r, 2, 7); } while (a * c > 15);
    do { b = int(r, 1, c - 1); } while (gcd(b, c) !== 1);
    var U = int(r, 2, 30), W = a * c, X = c, Y = b * (a - 1), Lu = W - X - Y, L = Lu * U, ask = r() < 0.6 ? 0 : (r() < 0.5 ? 1 : 2);
    var m = { bars: [bar(0, W)], braces: [pb(0, X + Y, W - 1, L)] };
    m.braces.push(ask === 0 ? whole(m, 0, '?') : ask === 1 ? pb(0, X, X + Y - 1, '?') : pb(0, 0, X - 1, '?'));
    var ans = [W, Y, X][ask] * U, w1 = money ? 'on a bag' : 'to ' + nm[1], w2 = money ? 'on shoes' : 'to a friend';
    var verb = money ? 'spent' : 'gave';
    return { type: 'rem', kind: 'Fraction of the rest', th: th, U: U, answer: ans,
      story: nm[0] + ' ' + verb + ' *1/' + a + '* of ' + stuff(th, nm[0]) + ' ' + w1 + ' and *' + b + '/' + c + '* of the rest ' + w2 + '. ' + (HER[nm[0]] ? 'She' : 'He') + ' had *' + amt(th, L) + '* left.',
      ask: ask === 0 ? howMany(th) + ' did *' + nm[0] + '* have at first?' : (money ? 'How much did ' + nm[0] + ' spend *' + (ask === 1 ? 'on shoes' : 'on the bag') + '*?' : 'How many ' + th.n + ' did ' + nm[0] + ' give *' + (ask === 1 ? 'to the friend' : 'to ' + nm[1]) + '*?'),
      chips: [{ name: nm[0], v: W * U }], nums: [L], printed: [a, b, c, L], model: m,
      lines: function (s) {
        var k = [W, Y, X][ask] * s;
        return [{ t: 'Units in the whole bar = ' + a + ' \u00d7 ' + c + (s > 1 ? ' \u00d7 ' + s : '') + ' = ', v: W * s, tag: 'Cut the rest' },
          { t: 'Left = ' + Lu * s + ' units, 1 unit = ' + L + ' \u00f7 ' + Lu * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 0 ? 'At first' : ask === 1 ? (money ? 'Shoes' : 'Friend') : (money ? 'Bag' : nm[1])) + ' = ' + u(k) + ' = ' + k + ' \u00d7 ' + U / s + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: ['1/' + a + ' then ' + b + '/' + c + ' of the rest: cut the bar into ' + a + ' \u00d7 ' + c + ' = ' + W + ' units.', 'The first ' + X + ' units, then ' + Y + ' of the rest; the last ' + Lu + ' units are ' + amt(th, L) + '.'] };
  };
  // P6: a percentage and a difference.
  TYPES.pct = function (r) {
    var g = pick(r, [['boys', 'girls', 'pupils'], ['red beads', 'blue beads', 'beads'], ['adults', 'children', 'people'], ['cats', 'dogs', 'pets'], ['apples', 'pears', 'fruits'], ['buses', 'cars', 'vehicles']]);
    var base = pick(r, [10, 20, 25]), N = 100 / base, A = int(r, 1, Math.ceil(N / 2) - 1), B = N - A, U = int(r, 2, 60), D = (B - A) * U, ask = r() < 0.6 ? 0 : (r() < 0.5 ? 1 : 2);
    var cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
    var m = { bars: [bar(0, A), bar(1, B)], braces: [pb(1, A, B - 1, D)] };
    m.braces.push(ask === 0 ? tb(0, 1, '?') : whole(m, ask === 1 ? 1 : 0, '?'));
    var ans = [N, B, A][ask] * U, place = { pupils: ' in a class', beads: ' in a box', people: ' at a show', pets: ' in a shelter', fruits: ' in a basket', vehicles: ' in a car park' }[g[2]];
    return { type: 'pct', kind: 'Percentage', th: { n: g[2] }, U: U, answer: ans,
      story: '*' + A * base + '%* of the ' + g[2] + place + ' are ' + g[0] + '. The rest are ' + g[1] + '. There are *' + D + '* more ' + g[1] + ' than ' + g[0] + '.',
      ask: ask === 0 ? 'How many ' + g[2] + ' are there *in all*?' : 'How many *' + (ask === 1 ? g[1] : g[0]) + '* are there?',
      chips: [{ name: cap(g[0].split(' ')[0]), v: A * U }, { name: cap(g[1].split(' ')[0]), v: B * U }], nums: [D], printed: [A * base, D], model: m,
      lines: function (s) {
        var k = [N, B, A][ask] * s;
        return [{ t: 'Each unit is ' + base / s + '%. Difference = ' + B * s + ' \u2212 ' + A * s + ' = ', v: (B - A) * s, tag: 'units' },
          { t: '1 unit = ' + D + ' \u00f7 ' + (B - A) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 0 ? 'In all' : cap(ask === 1 ? g[1] : g[0])) + ' = ' + u(k) + ' = ' + k + ' \u00d7 ' + U / s + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: [A * base + '% is ' + A + ' parts of ' + base + '%: ' + cap(g[0]) + ' ' + A + ' units, ' + g[1] + ' ' + B + ' units.', 'The ' + (B - A) + ' extra units of ' + g[1] + ' are the ' + D + ' more: brace them.'] };
  };
  // P6: same at first, both spend, then n times.
  TYPES.both = function (r) {
    var nm = two(r), th = pick(r, THINGS), k = int(r, 3, 6), U = int(r, 10, 40), x = int(r, Math.ceil(U * 0.3), Math.floor(U * 0.9)), y = (k - 1) * U + x, askB = r() < 0.3;
    var verb = th.money ? 'spent' : 'gave away';
    var m = { bars: [bar(0, k, [x]), bar(1, k, [x])], braces: [pb(1, 1, k, y)] };
    m.braces.push(askB ? pb(1, 0, 0, '?') : whole(m, 0, '?'));
    return { type: 'both', kind: 'Both change', th: th, U: U, answer: askB ? U : k * U + x,
      story: nm[0] + ' and ' + nm[1] + ' had the *same* ' + (th.money ? 'amount of money' : 'number of ' + th.n) + '. ' + nm[0] + ' ' + verb + ' *' + amt(th, x) + '* and ' + nm[1] + ' ' + verb + ' *' + amt(th, y) + '*. Then ' + nm[0] + ' had *' + k + ' times* ' + many(th) + ' as ' + nm[1] + '.',
      ask: askB ? howMany(th) + ' did *' + nm[1] + '* have left?' : howMany(th) + ' did *' + nm[0] + '* have at first?',
      chips: [{ name: nm[0], v: k * U + x }, { name: nm[1], v: k * U + x }, { name: nm[0] + ' after', v: k * U }, { name: nm[1] + ' after', v: U }], nums: [x, y], printed: [x, y, k], model: m,
      lines: function (s) {
        return [{ t: u((k - 1) * s) + ' = ' + y + ' \u2212 ' + x + ' = ', v: (k - 1) * U, tag: 'Difference' },
          { t: '1 unit = ' + (k - 1) * U + ' \u00f7 ' + (k - 1) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          askB ? { t: nm[1] + ' left = ' + u(s) + ' = ', v: U, tag: '\u00d7 units' } : { t: nm[0] + ' at first = ' + u(k * s) + ' + ' + x + ' = ' + k * s + ' \u00d7 ' + U / s + ' + ' + x + ' = ', v: k * U + x, tag: '\u00d7 units, + bit' }];
      },
      why: ['Same at first: both bars are ' + k + ' units and a bit of ' + amt(th, x) + '. After, ' + nm[1] + ' keeps 1 unit.', nm[1] + ' ' + verb + ' ' + amt(th, y) + ': the bit and ' + (k - 1) + ' units. Brace them.'] };
  };
  // Challenge: one gives a fraction to the other, then the same; the total stays.
  TYPES.transferF = function (r) {
    var nm = two(r), th = pick(r, THINGS), k = int(r, 3, 8), U = int(r, 3, 30), T = (2 * k - 2) * U, ask = r() < 0.6 ? 0 : (r() < 0.5 ? 1 : 2);
    var m = { bars: [bar(0, k), bar(1, k - 2)], braces: [tb(0, 1, T)] };
    m.braces.push(ask === 2 ? pb(0, k - 1, k - 1, '?') : whole(m, ask, '?'));
    var ans = [k, k - 2, 1][ask] * U;
    return { type: 'transferF', kind: 'Transfer', th: th, U: U, answer: ans,
      story: nm[0] + ' and ' + nm[1] + ' had *' + amt(th, T) + '* altogether. ' + nm[0] + ' gave *1/' + k + '* of ' + stuff(th, nm[0]) + ' to ' + nm[1] + '. Then they had the *same* ' + (th.money ? 'amount' : 'number') + '.',
      ask: ask === 2 ? howMany(th) + ' did *' + nm[0] + ' give* to ' + nm[1] + '?' : howMany(th) + ' did *' + nm[ask] + '* have at first?',
      chips: [{ name: nm[0], v: k * U }, { name: nm[1], v: (k - 2) * U }, { name: nm[0] + ' after', v: (k - 1) * U }, { name: nm[1] + ' after', v: (k - 1) * U }], nums: [T], printed: [k, T], model: m,
      lines: function (s) {
        var n = [k, k - 2, 1][ask] * s;
        return [{ t: nm[0] + ' = ' + u(k * s) + ', after = ' + (k - 1) * s + ', so ' + nm[1] + ' = ' + (k - 1) * s + ' \u2212 ' + s + ' = ', v: (k - 2) * s, tag: 'units' },
          { t: u((2 * k - 2) * s) + ' = ' + T + ', 1 unit = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 2 ? 'Gave' : nm[ask]) + ' = ' + u(n) + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: ['Cut ' + nm[0] + '\u2019s bar into ' + k + ' units. ' + nm[0] + ' gives 1 and keeps ' + (k - 1) + ', so ' + nm[1] + ' had ' + (k - 2) + ' units.', 'Both bars together are ' + amt(th, T) + ': a brace across both.'] };
  };
  // Challenge: one gives a number to the other, then n times.
  TYPES.transferN = function (r) {
    var nm = two(r), th = pick(r, THINGS), mlt = int(r, 2, 6), U = int(r, 10, 40), x = int(r, Math.ceil(U * 0.3), Math.floor(U * 0.9)), T = (mlt + 1) * U;
    var m = { bars: [bar(2, 1), bar(3, mlt), bar(0, 1, [x])], braces: [tb(0, 1, T)] };
    m.braces.push(whole(m, 2, '?'));
    return { type: 'transferN', kind: 'Transfer', th: th, U: U, answer: U + x,
      story: nm[0] + ' and ' + nm[1] + ' had *' + amt(th, T) + '* altogether. ' + nm[0] + ' gave *' + amt(th, x) + '* to ' + nm[1] + '. Then ' + nm[1] + ' had *' + mlt + ' times* ' + many(th) + ' as ' + nm[0] + '.',
      ask: howMany(th) + ' did *' + nm[0] + '* have at first?',
      chips: [{ name: nm[0], v: U + x }, { name: nm[1], v: mlt * U - x }, { name: nm[0] + ' after', v: U }, { name: nm[1] + ' after', v: mlt * U }], nums: [T, x], printed: [mlt, T, x], model: m,
      lines: function (s) {
        return [{ t: 'After: ' + nm[0] + ' ' + u(s) + ' + ' + nm[1] + ' ' + u(mlt * s) + ' = ', v: (mlt + 1) * s, tag: 'units' },
          { t: '1 unit = ' + T + ' \u00f7 ' + (mlt + 1) * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: nm[0] + ' at first = ' + u(s) + ' + ' + x + ' = ', v: U + x, tag: 'Add back' }];
      },
      why: ['The total stays ' + amt(th, T) + '. Draw them after: ' + nm[0] + ' after is 1 unit, ' + nm[1] + ' after is ' + mlt + ' units, a brace across both.', nm[0] + ' at first is 1 unit and the ' + amt(th, x) + ' given: a bar with a bit.'] };
  };
  // Challenge: a ratio, one gives some, then the same.
  TYPES.ratioT = function (r) {
    var nm = two(r), th = pick(r, THINGS), p, q;
    do { q = int(r, 1, 11); p = q + 2 * int(r, 2, 3); } while (p > 15 || gcd(p, q) !== 1);
    var h = (p - q) / 2, U = int(r, 3, 25), x = h * U, ask = r() < 0.5 ? 2 : int(r, 0, 1), ans = [p, q, p + q][ask] * U;
    var m = { bars: [bar(0, p), bar(1, q)], braces: [pb(0, p - h, p - 1, x)] };
    m.braces.push(ask === 2 ? tb(0, 1, '?') : whole(m, ask, '?'));
    return { type: 'ratioT', kind: 'Ratio, then the same', th: th, U: U, answer: ans,
      story: 'The ratio of ' + nm[0] + '\u2019s ' + (th.money ? 'money' : th.n) + ' to ' + nm[1] + '\u2019s was *' + p + ' : ' + q + '*. ' + nm[0] + ' gave *' + amt(th, x) + '* to ' + nm[1] + '. Then they had the *same* ' + (th.money ? 'amount' : 'number') + '.',
      ask: ask === 2 ? howMany(th) + ' did they have *altogether*?' : howMany(th) + ' did *' + nm[ask] + '* have at first?',
      chips: [{ name: nm[0], v: p * U }, { name: nm[1], v: q * U }, { name: nm[0] + ' after', v: (p - h) * U }, { name: nm[1] + ' after', v: (q + h) * U }], nums: [x], printed: [p, q, x], model: m,
      lines: function (s) {
        var n = [p, q, p + q][ask] * s;
        return [{ t: 'Difference = ' + p * s + ' \u2212 ' + q * s + ' = ' + (p - q) * s + ' units; half of it is given = ', v: h * s, tag: 'units' },
          { t: '1 unit = ' + x + ' \u00f7 ' + h * s + ' = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 2 ? 'Altogether' : nm[ask]) + ' = ' + u(n) + ' = ' + n + ' \u00d7 ' + U / s + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: [p + ' : ' + q + ': ' + nm[0] + ' is ' + p + ' units, ' + nm[1] + ' is ' + q + '.', 'To end the same, ' + nm[0] + ' gives half the ' + (p - q) + '-unit gap: ' + h + ' units = ' + amt(th, x) + '. Brace them.'] };
  };
  // Challenge: a fraction, then a fraction of the rest, and how much more one part is.
  TYPES.remDiff = function (r) {
    var nm = two(r), a, c, b;
    do { a = int(r, 2, 5); c = int(r, 2, 7); b = int(r, 1, c - 1); } while (a * c > 15 || gcd(b, c) !== 1 || c === b * (a - 1));
    var U = int(r, 2, 25), W = a * c, X = c, Y = b * (a - 1), big = Math.max(X, Y), small = Math.min(X, Y), D = (big - small) * U, ask = r() < 0.6 ? 0 : 1;
    var bagBig = X > Y, th = THINGS[6];
    var m = { bars: [bar(1, X), bar(2, Y), bar(0, W)], braces: [pb(bagBig ? 0 : 1, small, big - 1, D)] };
    m.braces.push(ask === 0 ? whole(m, 2, '?') : whole(m, 1, '?'));
    var ans = (ask === 0 ? W : Y) * U;
    return { type: 'remDiff', kind: 'Fraction of the rest', th: th, U: U, answer: ans,
      story: nm[0] + ' spent *1/' + a + '* of ' + stuff(th, nm[0]) + ' on a bag and *' + b + '/' + c + '* of the rest on shoes. The ' + (bagBig ? 'bag' : 'shoes') + ' cost *$' + D + '* more than the ' + (bagBig ? 'shoes' : 'bag') + '.',
      ask: ask === 0 ? 'How much money did *' + nm[0] + '* have at first?' : 'How much did the *shoes* cost?',
      chips: [{ name: nm[0], v: W * U }, { name: 'Bag', v: X * U }, { name: 'Shoes', v: Y * U }], nums: [D], printed: [a, b, c, D], model: m,
      lines: function (s) {
        var k = (ask === 0 ? W : Y) * s;
        return [{ t: 'Units in the whole = ' + a + ' \u00d7 ' + c + (s > 1 ? ' \u00d7 ' + s : '') + ' = ', v: W * s, tag: 'Cut the rest' },
          { t: 'Bag = ' + X * s + ' units, shoes = ' + b + ' \u00d7 ' + (a - 1) + (s > 1 ? ' \u00d7 ' + s : '') + ' = ', v: Y * s, tag: 'units' },
          { t: 'Difference = ' + u((big - small) * s) + ' = $' + D + ', 1 unit = ', v: U / s, tag: '\u00f7 units' },
          { t: (ask === 0 ? 'At first' : 'Shoes') + ' = ' + u(k) + ' = ', v: ans, tag: '\u00d7 units' }];
      },
      why: ['Cut ' + nm[0] + '\u2019s money into ' + a + ' \u00d7 ' + c + ' = ' + W + ' units: the bag is ' + X + ', the shoes ' + Y + '.', 'Draw a Bag bar and a Shoes bar. The ' + (big - small) + ' extra units are $' + D + ': brace them.'] };
  };
  var BY_LEVEL = { 4: ['times', 'more', 'diff'], 5: ['gave', 'ratio', 'frac'], 6: ['rem', 'pct', 'both'], C: ['transferF', 'transferN', 'ratioT', 'remDiff'] };
  var STEP_BAND = { 4: [2, 3], 5: [3, 3], 6: [3, 3], C: [3, 5] };

  // ---- the model checker ----
  function bitW(P, v) { return typeof v === 'number' ? Math.max(0.3, Math.min(0.9, v / P.U)) : 0.6; }
  function partsOf(b) { return b.n + b.bits.length; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function fail(why, at, msg) { return { ok: false, why: why, at: at || null, msg: msg }; }
  function who(P, b) { return b.q == null ? 'This' : P.chips[b.q].name + '\u2019s'; }
  // Reads the model with the story's own numbers. Right = there is one unit size
  // that makes every bar its person's true amount, every label true, every story
  // number used, and one ? on the asked amount. So any order and any whole
  // multiple of the units (6 and 2 for 3 and 1) count.
  function check(P, M) {
    var bars = M.bars || [], braces = M.braces || [], i, j;
    if (!bars.length) return fail('empty', null, 'Add a bar for each person with + Bar.');
    for (i = 0; i < bars.length; i++) {
      if (bars[i].q == null || !P.chips[bars[i].q]) return fail('who', { k: 'bar', i: i }, 'Pick who this bar is.');
      if (bars[i].n < 1 || bars[i].n > MAX_UNITS[P.level]) return fail('units', { k: 'bar', i: i }, 'A bar has 1 to ' + MAX_UNITS[P.level] + ' units.');
    }
    var labels = [];
    function note(v, at) { if (isNum(v)) labels.push({ v: v, at: at }); }
    bars.forEach(function (b, bi) { b.bits.forEach(function (v, k) { note(v, { k: 'bit', i: bi, j: k }); }); });
    braces.forEach(function (br, k) { note(br.lab, { k: 'brace', i: k }); });
    for (i = 0; i < labels.length; i++) {
      if (P.printed.indexOf(labels[i].v) < 0) return fail('num', labels[i].at, 'Use the story\u2019s numbers. ' + labels[i].v + ' is not in it.');
    }
    // The unit size: from each bar with no blank bits.
    var cands = [];
    bars.forEach(function (b, bi) {
      if (b.bits.some(function (v) { return !isNum(v); })) return;
      var rest = P.chips[b.q].v - b.bits.reduce(function (s, v) { return s + v; }, 0);
      cands.push({ i: bi, u: rest / b.n });
    });
    if (!cands.length) return fail('bits', { k: 'bar', i: 0 }, 'Label the bits, or add a bar with only units.');
    var best = null, bestN = -1;
    cands.forEach(function (c) {
      var nAgree = cands.filter(function (o) { return Math.abs(o.u - c.u) < 1e-9; }).length;
      var nice = c.u > 0 && Math.abs(P.U / c.u - Math.round(P.U / c.u)) < 1e-9 ? 0.5 : 0;
      if (nAgree + nice > bestN) { bestN = nAgree + nice; best = c; }
    });
    var U = best.u;
    for (i = 0; i < cands.length; i++) {
      if (Math.abs(cands[i].u - U) > 1e-9) {
        var c = cands[i], b = bars[c.i], longer = c.u > U;
        return fail('length', { k: 'bar', i: c.i }, who(P, b) + ' bar should be ' + (longer ? 'longer' : 'shorter') + ' for the story' +
          (bars[best.i].q != null && best.i !== c.i ? ', next to ' + P.chips[bars[best.i].q].name + '\u2019s.' : '.'));
      }
    }
    if (!(U > 0)) return fail('length', { k: 'bar', i: best.i }, who(P, bars[best.i]) + ' bar is too long for the story.');
    if (Math.abs(U - Math.round(U)) > 1e-9) return fail('whole', { k: 'bar', i: best.i }, 'Try fewer units: 1 unit should be a whole number.');
    // Values of every part.
    var val = [];
    for (i = 0; i < bars.length; i++) {
      var bb = bars[i], blanks = [], known = bb.n * U;
      bb.bits.forEach(function (v, k) { if (isNum(v)) known += v; else blanks.push(k); });
      if (blanks.length > 1) return fail('bits', { k: 'bit', i: i, j: blanks[1] }, 'Label the bits on ' + who(P, bb).replace('\u2019s', '\u2019s bar') + '. One may stay blank.');
      var pv = [];
      for (j = 0; j < bb.n; j++) pv.push(U);
      bb.bits.forEach(function (v) { pv.push(isNum(v) ? v : null); });
      var left = P.chips[bb.q].v - known;
      if (blanks.length) {
        if (!(left > 0)) return fail('length', { k: 'bar', i: i }, who(P, bb) + ' bar is too long for the story.');
        pv[bb.n + blanks[0]] = left;
      } else if (Math.abs(left) > 1e-9) {
        return fail('length', { k: 'bar', i: i }, who(P, bb) + ' bar should be ' + (left > 0 ? 'longer' : 'shorter') + ' for the story.');
      }
      val.push(pv);
    }
    var qs = [];
    bars.forEach(function (b, bi) { b.bits.forEach(function (v, k) { if (v === '?') qs.push({ v: val[bi][b.n + k], at: { k: 'bit', i: bi, j: k } }); }); });
    for (i = 0; i < braces.length; i++) {
      var br = braces[i], cover = 0;
      if (br.k === 't') {
        if (br.i0 < 0 || br.i1 >= bars.length || br.i0 >= br.i1) return fail('brace', { k: 'brace', i: i }, 'A total brace joins two or more bars.');
        for (j = br.i0; j <= br.i1; j++) cover += val[j].reduce(function (s, v) { return s + v; }, 0);
      } else {
        if (!bars[br.bar] || br.a < 0 || br.b >= partsOf(bars[br.bar]) || br.a > br.b) return fail('brace', { k: 'brace', i: i }, 'This brace is off its bar.');
        for (j = br.a; j <= br.b; j++) cover += val[br.bar][j];
      }
      if (isNum(br.lab) && Math.abs(cover - br.lab) > 1e-9) return fail('label', { k: 'brace', i: i }, 'This brace is not ' + br.lab + '. Look at what it covers.');
      if (br.lab === '?') qs.push({ v: cover, at: { k: 'brace', i: i } });
      if (br.lab == null) return fail('blank', { k: 'brace', i: i }, 'Label this brace with a number from the story, or ?.');
    }
    for (i = 0; i < P.nums.length; i++) {
      if (!labels.some(function (l) { return l.v === P.nums[i]; })) return fail('need', null, 'Put the story\u2019s ' + P.nums[i] + ' on the model.');
    }
    if (!qs.length) return fail('noq', null, 'Mark what the story asks: pick a brace or bit, then the ? key.');
    if (qs.length > 1) return fail('manyq', qs[1].at, 'Use only one ?.');
    if (Math.abs(qs[0].v - P.answer) > 1e-9) return fail('wrongq', qs[0].at, 'The ? is not on what the story asks.');
    var s = Math.round(P.U / U);
    return { ok: true, u: U, scale: Math.abs(P.U / U - s) < 1e-9 && s >= 1 ? s : 1, values: val };
  }

  // ---- the generator ----
  function finish(d, level, code) {
    d.level = level; d.code = code; d.levelName = LEVEL_NAME[level];
    return d;
  }
  // Every check the design lists; returns '' when the puzzle is fair.
  function validate(P) {
    var who2 = {};
    P.chips.forEach(function (c) { who2[c.name] = 1; });
    if (Object.keys(who2).length !== P.chips.length) return 'chips';
    var r = check(P, P.model);
    if (!r.ok) return 'model: ' + r.msg;
    if (r.scale !== 1) return 'scale';
    var L = P.lines(1), band = STEP_BAND[P.level];
    if (L.length < band[0] || L.length > band[1]) return 'steps ' + L.length;
    if (L[L.length - 1].v !== P.answer) return 'last line';
    for (var i = 0; i < L.length; i++) if (!(L[i].v >= 1 && L[i].v <= 9999 && L[i].v === Math.round(L[i].v))) return 'line ' + i;
    if (!(P.answer >= 1 && P.answer <= 9999)) return 'answer';
    if (P.printed.indexOf(P.answer) >= 0) return 'copy';
    P.chips.forEach(function (c) { if (!(c.v > 0 && c.v === Math.round(c.v))) who2.bad = 1; });
    if (who2.bad) return 'chip value';
    var lay = layout(P, P.model, 296);
    if (lay.unitPx < 18) return 'narrow ' + lay.unitPx.toFixed(1);
    var bitsOk = P.model.bars.every(function (b) { return b.bits.every(function (v) { return !isNum(v) || (v >= 0.3 * P.U - 1e-9 && v <= 0.9 * P.U + 1e-9); }); });
    if (!bitsOk) return 'bit size';
    return '';
  }
  function generate(level, rng) {
    var types = BY_LEVEL[level];
    for (var tries = 0; tries < 400; tries++) {
      var t = types[Math.floor(rng() * types.length)];
      var P = finish(TYPES[t](rng), level, '');
      if (!validate(P)) return P;
    }
    throw new Error('Bar Models: no puzzle for level ' + level);
  }
  var cache = {};
  function fromCode(code) {
    var c = parseCode(code);
    if (!c) return null;
    if (cache[c.code]) return cache[c.code];
    var rng = mulberry32((c.seed * 7 + LEVELS.indexOf(c.level) + 1) >>> 0);
    var P = generate(c.level, rng);
    P.code = c.code; P.seed = c.seed;
    cache[c.code] = P;
    return P;
  }

  // ---- drawing sizes (shared with the UI and the 18 px check) ----
  function barLen(P, b) { return b.n + b.bits.reduce(function (s, v) { return s + bitW(P, v); }, 0); }
  function layout(P, M, W) {
    var maxLen = Math.max(4, M.bars.reduce(function (m, b) { return Math.max(m, barLen(P, b)); }, 0));
    var namesAbove = maxLen > 10;
    var lanes = M.braces.filter(function (b) { return b.k === 't'; }).length;
    var nameW = namesAbove ? 4 : 54, rightW = lanes ? 14 + 40 * Math.min(lanes, 2) : 8;
    return { maxLen: maxLen, namesAbove: namesAbove, nameW: nameW, rightW: rightW, unitPx: (W - nameW - rightW) / maxLen };
  }

  // ---- hints: the next step toward the game's own model ----
  // Returns { tool, text, apply(M) -> new model, ring: { k, ... } } or null when the model is complete.
  function clone(M) { return JSON.parse(JSON.stringify(M)); }
  function nextStep(P, M) {
    var C = P.model, map = [], s = 1, i, j;
    // Scale: from the first canon bar the player has drawn with a whole multiple of its units.
    for (i = 0; i < C.bars.length; i++) {
      for (j = 0; j < M.bars.length; j++) if (M.bars[j].q === C.bars[i].q && M.bars[j].n % C.bars[i].n === 0 && M.bars[j].n >= C.bars[i].n) { s = M.bars[j].n / C.bars[i].n; i = C.bars.length; break; }
    }
    if (s * C.bars.reduce(function (m, b) { return Math.max(m, b.n); }, 0) > MAX_UNITS[P.level]) s = 1;
    var used = {};
    for (i = 0; i < C.bars.length; i++) {
      var cb = C.bars[i], found = -1;
      for (j = 0; j < M.bars.length; j++) if (!used[j] && M.bars[j].q === cb.q) { found = j; break; }
      if (found < 0) {
        return { tool: 'bar', text: P.why[0], ring: { k: 'newbar', len: cb.n * s + cb.bits.length * 0.6 },
          apply: (function (cb) { return function (m) { m = clone(m); m.bars.push({ q: cb.q, n: cb.n * s, bits: [] }); return m; }; })(cb) };
      }
      used[found] = 1; map[i] = found;
    }
    // Wrong extra bars (no canon bar takes them) are left: Check names them.
    for (i = 0; i < C.bars.length; i++) {
      var pbar = M.bars[map[i]], want = C.bars[i].n * s;
      if (pbar.n !== want) {
        return { tool: 'units', bar: map[i], text: P.why[0], ring: { k: 'bar', i: map[i] },
          apply: (function (bi, want) { return function (m) { m = clone(m); m.bars[bi].n = want; return m; }; })(map[i], want) };
      }
    }
    for (i = 0; i < C.bars.length; i++) {
      var cbits = C.bars[i].bits, mb = M.bars[map[i]];
      for (j = 0; j < cbits.length; j++) {
        if (mb.bits[j] !== cbits[j]) {
          return { tool: 'bit', bar: map[i], text: P.why[0], ring: { k: j < mb.bits.length ? 'bit' : 'bar', i: map[i], j: j },
            apply: (function (bi, j, v) { return function (m) { m = clone(m); var b = m.bars[bi]; while (b.bits.length < j) b.bits.push(null); b.bits[j] = v; return m; }; })(map[i], j, cbits[j]) };
        }
      }
    }
    function toPlayer(br) {
      if (br.k === 't') {
        var a = map[br.i0], b = map[br.i1];
        return { k: 't', i0: Math.min(a, b), i1: Math.max(a, b), lab: br.lab };
      }
      var cb2 = C.bars[br.bar], pi = map[br.bar], conv = function (x) { return x < cb2.n ? x * s : M.bars[pi].n + (x - cb2.n); };
      var aa = conv(br.a), bb = br.b < cb2.n ? (br.b + 1) * s - 1 : conv(br.b);
      return { k: 'p', bar: pi, a: aa, b: bb, lab: br.lab };
    }
    function same(x, y) {
      if (x.k !== y.k) return false;
      if (x.k === 't') return x.i0 === y.i0 && x.i1 === y.i1;
      return x.bar === y.bar && x.a === y.a && x.b === y.b;
    }
    for (i = 0; i < C.braces.length; i++) {
      var want2 = toPlayer(C.braces[i]);
      if (want2.k === 't' && want2.i1 - want2.i0 !== 1 && C.braces[i].i1 - C.braces[i].i0 === 1) {
        // The two bars are apart: move the second one up next to the first.
        return { tool: 'bar', text: 'Put ' + P.chips[M.bars[want2.i1].q].name + '\u2019s bar right under ' + P.chips[M.bars[want2.i0].q].name + '\u2019s, then brace both.',
          ring: { k: 'bar', i: want2.i1 },
          apply: (function (a, b) { return function (m) { m = clone(m); var mv = m.bars.splice(b, 1)[0]; m.bars.splice(a + 1, 0, mv); return remapAfterMove(m, b, a + 1); }; })(want2.i0, want2.i1) };
      }
      var have = -1;
      for (j = 0; j < M.braces.length; j++) if (same(M.braces[j], want2)) { have = j; break; }
      var isQ = want2.lab === '?';
      if (have < 0 || M.braces[have].lab !== want2.lab) {
        return { tool: 'brace', text: isQ ? 'The story asks this: brace it and tap ?.' : P.why[1] || P.why[0], ring: { k: 'want', brace: want2 },
          apply: (function (want2, have) { return function (m) { m = clone(m); if (have >= 0) m.braces[have].lab = want2.lab; else m.braces.push(want2); return m; }; })(want2, have) };
      }
    }
    return null;
  }
  // Brace bar indexes after moving bar `from` to `to`.
  function remapAfterMove(m, from, to) {
    var order = [];
    for (var i = 0; i < m.bars.length + 0; i++) order.push(i);
    var idx = order.slice();
    var moved = idx.splice(from, 1)[0];
    idx.splice(to, 0, moved);
    var where = {};
    idx.forEach(function (old, now) { where[old] = now; });
    m.braces.forEach(function (b) {
      if (b.k === 't') { var a = where[b.i0], c = where[b.i1]; b.i0 = Math.min(a, c); b.i1 = Math.max(a, c); } else b.bar = where[b.bar];
    });
    return m;
  }
  // Remove bracemarks and so on from a model that a later edit broke (out of range).
  function tidy(M) {
    M.braces = M.braces.filter(function (b) {
      if (b.k === 't') return b.i0 >= 0 && b.i1 < M.bars.length && b.i0 < b.i1;
      var bb = M.bars[b.bar];
      return bb && b.a >= 0 && b.b < bb.n + bb.bits.length && b.a <= b.b;
    });
    return M;
  }
  function storyText(P) { return (P.story + ' ' + P.ask).replace(/\*/g, ''); }
  function answerText(P, v) { return P.th.money ? '$' + v : v + ' ' + P.th.n; }

  var BarModels = {
    LEVELS: LEVELS, LEVEL_NAME: LEVEL_NAME, MAX_UNITS: MAX_UNITS, BY_LEVEL: BY_LEVEL, TYPES: TYPES, NAMES: NAMES,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode,
    mulberry32: mulberry32, check: check, validate: validate, nextStep: nextStep, layout: layout, bitW: bitW, barLen: barLen,
    tidy: tidy, remapAfterMove: remapAfterMove, storyText: storyText, answerText: answerText, finish: finish
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = BarModels;
  else root.BarModels = BarModels;
})(typeof window !== 'undefined' ? window : globalThis);
