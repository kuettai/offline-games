// Shared run codes for the roguelite games (Dice Dungeon R-, Tile Crawler P-, ...).
// Game-neutral: each game passes its own letter, title and numbers.
//   Run.parseCode('R', 'r-48213')  -> { code: 'R-48213', seed: 48213, daily: false }
//   Run.parseCode('R', 'R-261204') -> { code: 'R-261204', seed: 261204, daily: true }  (yymmdd)
//   Run.dailyCode('R', date), Run.randomCode('R', rand), Run.codeDate(code) -> Date | null
//   Run.mix(a, b, ...) -> uint32 hash; Run.stream(seed) -> () => [0, 1)
//   Run.shareText({ title, code, daily, won, reached, unit, score, timeMs, lines })
//   Run.parseResult(text, letter) -> { code, won, reached, score, time } | null
//   Run.results(game, code) / Run.addResult(game, code, row) / Run.hasResult(game, code, row): the "On this code" table rows,
//     kept in localStorage 'og.<game>.results.v1' as { <code>: [row] }, row = { who, won, reached, score, time }.
// NEVER change mix() or stream(): every shared code of every game depends on them.
(function (root) {
  'use strict';
  var R = {};

  R.mix = function () {
    var h = 0x9e3779b9;
    for (var i = 0; i < arguments.length; i++) {
      h = Math.imul(h ^ (arguments[i] >>> 0), 0x85ebca6b);
      h ^= h >>> 13;
      h = Math.imul(h, 0xc2b2ae35);
      h ^= h >>> 16;
    }
    return h >>> 0;
  };
  // mulberry32
  R.stream = function (s) {
    var a = s >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  R.pad = pad;
  // Letter + 5 digits (random) or 6 digits yymmdd (daily). The letter may be left out.
  R.parseCode = function (letter, s) {
    var re = new RegExp('^\\s*(?:' + letter + ')?\\s*-?\\s*(\\d{5}|\\d{6})\\s*$', 'i');
    var m = re.exec(String(s || ''));
    if (!m) return null;
    var d = m[1];
    if (d.length === 6) {
      var mo = +d.slice(2, 4), da = +d.slice(4, 6);
      if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    }
    return { code: letter + '-' + d, seed: +d, daily: d.length === 6 };
  };
  R.dailyCode = function (letter, date) {
    date = date || new Date();
    return letter + '-' + pad(date.getFullYear() % 100, 2) + pad(date.getMonth() + 1, 2) + pad(date.getDate(), 2);
  };
  R.randomCode = function (letter, rand) {
    return letter + '-' + pad(Math.floor((rand || Math.random)() * 100000), 5);
  };
  R.codeDate = function (code) {
    var m = /-(\d{6})$/.exec(String(code || ''));
    if (!m) return null;
    var d = m[1];
    return new Date(2000 + +d.slice(0, 2), +d.slice(2, 4) - 1, +d.slice(4, 6));
  };

  R.mmss = function (ms) {
    var t = Math.floor((+ms || 0) / 1000), m = Math.floor(t / 60), x = t % 60;
    return m + ':' + (x < 10 ? '0' : '') + x;
  };
  R.num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  R.dayLabel = function (d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };

  // o: { title, code, daily, won, reached (the floor you got to), unit ('floor'), score, timeMs, lines: [] }
  R.shareText = function (o) {
    var dd = o.daily && R.codeDate(o.code);
    var unit = o.unit || 'floor';
    return [o.title + (dd ? ' \u00b7 Daily ' + R.dayLabel(dd) : ''),
      'Code ' + o.code,
      (o.won ? 'Won' : 'Lost on ' + unit + ' ' + o.reached) + ' \u00b7 ' + R.num(o.score) + ' points \u00b7 ' + R.mmss(o.timeMs)]
      .concat(o.lines || []).join('\n');
  };
  R.parseResult = function (text, letter) {
    text = String(text || '');
    var c = new RegExp('Code\\s+(' + letter + '-\\d{5,6})\\b', 'i').exec(text);
    var w = /\b(Won|Lost on [a-z]+\s+(\d+))\b/i.exec(text);
    var p = /([\d,]+)\s+points?/i.exec(text);
    if (!c || !w || !p) return null;
    var code = R.parseCode(letter, c[1]);
    if (!code) return null;
    var t = /points?\s*\u00b7\s*(\d+:\d\d)/i.exec(text);
    var won = /^won$/i.test(w[1]);
    return { code: code.code, won: won, reached: won ? null : +w[2], score: +p[1].replace(/,/g, ''), time: t ? t[1] : '' };
  };

  // ---- the "On this code" table ----
  function store() { try { return root.localStorage || null; } catch (e) { return null; } }
  function readAll(game) {
    var s = store(), o = null;
    try { o = s && JSON.parse(s.getItem('og.' + game + '.results.v1')); } catch (e) { o = null; }
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  }
  R.results = function (game, code) {
    var rows = readAll(game)[code];
    return Array.isArray(rows) ? rows : [];
  };
  // Adds a row (the same row twice is kept once). Keeps the 20 newest rows per code.
  R.addResult = function (game, code, row) {
    var all = readAll(game), rows = Array.isArray(all[code]) ? all[code] : [];
    var key = JSON.stringify([row.who, row.won, row.reached, row.score, row.time]);
    if (rows.some(function (r) { return JSON.stringify([r.who, r.won, r.reached, r.score, r.time]) === key; })) return false;
    rows.push(row);
    if (rows.length > 20) rows = rows.slice(-20);
    all[code] = rows;
    var s = store();
    try { if (s) s.setItem('og.' + game + '.results.v1', JSON.stringify(all)); } catch (e) { return false; }
    return true;
  };
  // Is this result (any name) in the table already? For pasted rows, so one text is added once.
  R.hasResult = function (game, code, row) {
    return R.results(game, code).some(function (r) {
      return r.who !== 'You' && r.won === row.won && r.reached === row.reached && r.score === row.score && r.time === row.time;
    });
  };
  // Rows sorted for the table: wins first, then further, then higher score.
  R.sortRows = function (rows) {
    return rows.slice().sort(function (a, b) {
      return (b.won ? 1 : 0) - (a.won ? 1 : 0) || (b.reached || 0) - (a.reached || 0) || b.score - a.score;
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.Run = R;
})(typeof window !== 'undefined' ? window : globalThis);
