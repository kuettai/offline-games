// Car Park: rules (no DOM). Our own code. A 6 x 6 car park. Cars (2 long) and trucks (3 long)
// slide only along their own line. Slide the red car (A, row 3) out of the gap on the right.
// A board is 36 letters, row by row: '.' empty, 'A' the red car, 'B'..'Z' the others.
//   P.parse(board) -> { cars: [{ r, c, len, h }], pos: [..] } (car 0 is red); P.solve(cars, pos) -> moves
//   P.create(level) -> state; P.move(st, car, to) -> bool; P.undo(st); P.reset(st); P.hint(st)
// One move = one slide of one car, any distance. Sliding the same car again right away is
// still the same move (so par, the solver's shortest count, is always reachable).
// The levels are ours, from P.generate (tools/carpark/build.js writes games/carpark/levels.js).
// NEVER change P.generate or the daily draw once shipped: the same date must give the same board.
(function (root) {
  'use strict';
  var Run = root.Run || (typeof require === 'function' ? require('../../js/run.js') : null);
  var P = {};
  var N = 6, EXIT_ROW = 2, GOAL = N - 2;  // the red car is out when its left end reaches column 4
  P.N = N; P.EXIT_ROW = EXIT_ROW;
  // Bands by shortest moves (par). 50 levels each in levels.js.
  P.BANDS = [
    { id: 'easy', name: 'Easy', lo: 3, hi: 8 },
    { id: 'medium', name: 'Medium', lo: 9, hi: 15 },
    { id: 'hard', name: 'Hard', lo: 16, hi: 23 },
    { id: 'expert', name: 'Expert', lo: 24, hi: 99 }
  ];
  P.PER_BAND = 50;
  P.DAILY = { lo: 10, hi: 22 };

  // ---- boards ----
  // Car i: row r, column c of its top-left cell, len 2 or 3, h true when it lies across.
  // pos[i] is the cell that changes: c for an across car, r for an up-down one.
  P.parse = function (board) {
    var s = String(board || '');
    if (s.length !== N * N || /[^.A-Z]/.test(s)) return null;
    var seen = {}, cars = [], pos = [], letters = [];
    for (var i = 0; i < N * N; i++) {
      var ch = s[i];
      if (ch === '.' || seen[ch]) continue;
      seen[ch] = 1;
      var r = Math.floor(i / N), c = i % N, h = c + 1 < N && s[i + 1] === ch, len = 1;
      while (h ? c + len < N && s[r * N + c + len] === ch : r + len < N && s[(r + len) * N + c] === ch) len++;
      if (len < 2 || len > 3) return null;
      var count = s.split(ch).length - 1;
      if (count !== len) return null;  // the letter is not one straight car
      letters.push(ch);
      cars.push({ r: r, c: c, len: len, h: h });
    }
    var a = letters.indexOf('A');
    if (a < 0) return null;
    var red = cars[a];
    if (!red.h || red.len !== 2 || red.r !== EXIT_ROW) return null;
    // Red first, then the others in board order.
    cars.splice(a, 1); cars.unshift(red);
    for (var k = 1; k < cars.length; k++) if (cars[k].h && cars[k].r === EXIT_ROW && cars[k].c > red.c) return null;  // blocks the exit for ever
    cars.forEach(function (cr) { pos.push(cr.h ? cr.c : cr.r); });
    return { cars: cars, pos: pos };
  };
  // The board text for cars at pos (letters: red A, the others B, C, ... in car order).
  P.board = function (cars, pos) {
    var g = new Array(N * N).fill('.');
    cars.forEach(function (cr, i) {
      var ch = String.fromCharCode(65 + i);
      for (var k = 0; k < cr.len; k++) g[cell(cr, pos[i], k)] = ch;
    });
    return g.join('');
  };
  function cell(cr, p, k) { return cr.h ? cr.r * N + p + k : (p + k) * N + cr.c; }
  P.cell = cell;
  function grid(cars, pos) {
    var g = new Int8Array(N * N).fill(-1);
    for (var i = 0; i < cars.length; i++) for (var k = 0; k < cars[i].len; k++) g[cell(cars[i], pos[i], k)] = i;
    return g;
  }
  P.grid = grid;
  // How far car i can go: [lowest, highest] value of pos[i].
  P.range = function (cars, pos, i, g) {
    g = g || grid(cars, pos);
    var cr = cars[i], lo = pos[i], hi = pos[i];
    while (lo > 0 && g[cell(cr, lo - 1, 0)] < 0) lo--;
    while (hi + cr.len < N && g[cell(cr, hi + cr.len, 0)] < 0) hi++;
    return [lo, hi];
  };
  function key(pos) { return String.fromCharCode.apply(null, pos.map(function (p) { return 48 + p; })); }
  // Every next position: [car, to, key].
  function nexts(cars, pos) {
    var g = grid(cars, pos), out = [];
    for (var i = 0; i < cars.length; i++) {
      var rg = P.range(cars, pos, i, g);
      for (var t = rg[0]; t <= rg[1]; t++) {
        if (t === pos[i]) continue;
        var q = pos.slice(); q[i] = t;
        out.push([i, t, q]);
      }
    }
    return out;
  }
  P.isOut = function (pos) { return pos[0] === GOAL; };

  // ---- solver: breadth-first, the shortest list of moves to get the red car out ----
  // Returns [{ car, to }] (empty when it is out already), or null if there is no way.
  P.solve = function (cars, pos, cap) {
    if (P.isOut(pos)) return [];
    cap = cap || 400000;
    var start = key(pos), prev = new Map([[start, null]]), q = [pos], h = 0;
    while (h < q.length) {
      var cur = q[h++], ck = key(cur), ns = nexts(cars, cur);
      for (var j = 0; j < ns.length; j++) {
        var nk = key(ns[j][2]);
        if (prev.has(nk)) continue;
        prev.set(nk, [ck, ns[j][0], ns[j][1]]);
        if (P.isOut(ns[j][2])) {
          var path = [], k = nk;
          while (prev.get(k)) { var e = prev.get(k); path.unshift({ car: e[1], to: e[2] }); k = e[0]; }
          return path;
        }
        if (prev.size > cap) return null;
        q.push(ns[j][2]);
      }
    }
    return null;
  };

  // ---- generator ----
  // A random lot from rand(): the red car and up to `n` more, none across the exit row right of red.
  function randomLot(rand, n) {
    var cars = [{ r: EXIT_ROW, c: 0, len: 2, h: true }], pos = [Math.floor(rand() * 3)];
    var g = grid(cars, pos);
    for (var tries = 0; tries < 200 && cars.length <= n; tries++) {
      var h = rand() < 0.5, len = rand() < 0.28 ? 3 : 2;
      var fixed = Math.floor(rand() * N), p = Math.floor(rand() * (N - len + 1));
      if (h && fixed === EXIT_ROW) continue;
      var cr = h ? { r: fixed, c: 0, len: len, h: true } : { r: 0, c: fixed, len: len, h: false }, ok = true;
      for (var k = 0; k < len; k++) if (g[cell(cr, p, k)] >= 0) { ok = false; break; }
      if (!ok) continue;
      cars.push(cr); pos.push(p);
      for (k = 0; k < len; k++) g[cell(cr, p, k)] = cars.length - 1;
    }
    cars.forEach(function (cr, i) { if (cr.h) cr.c = pos[i]; else cr.r = pos[i]; });
    return { cars: cars, pos: pos };
  }
  // Every position this lot can reach, and how many moves each is from getting out (0 = out).
  // null when it has more than `cap` positions or no way out.
  P.reach = function (cars, pos, cap) {
    cap = cap || 60000;
    var n = cars.length, mul = [], i, j, k;
    for (i = 0, k = 1; i < n; i++, k *= 5) mul.push(k);  // a position as one number, base 5
    var code = function (p) { var v = 0; for (var a = 0; a < n; a++) v += p[a] * mul[a]; return v; };
    var keys = [code(pos)], idx = new Map([[keys[0], 0]]), edges = [], cur = new Array(n), g = new Int8Array(N * N);
    for (var h = 0; h < keys.length; h++) {
      var v = keys[h];
      for (i = 0; i < n; i++) { cur[i] = v % 5; v = (v - cur[i]) / 5; }
      g.fill(-1);
      for (i = 0; i < n; i++) for (k = 0; k < cars[i].len; k++) g[cell(cars[i], cur[i], k)] = i;
      var e = [], base = keys[h];
      for (i = 0; i < n; i++) {
        var cr = cars[i], p0 = cur[i], t;
        for (t = p0 - 1; t >= 0 && g[cell(cr, t, 0)] < 0; t--) e.push(add(base + (t - p0) * mul[i]));
        for (t = p0 + 1; t + cr.len - 1 < N && g[cell(cr, t + cr.len - 1, 0)] < 0; t++) e.push(add(base + (t - p0) * mul[i]));
      }
      if (keys.length > cap) return null;
      edges.push(e);
    }
    function add(x) { var y = idx.get(x); if (y === undefined) { y = keys.length; idx.set(x, y); keys.push(x); } return y; }
    var dist = new Int32Array(keys.length).fill(-1), q = [];
    for (i = 0; i < keys.length; i++) if (keys[i] % 5 === GOAL) { dist[i] = 0; q.push(i); }
    if (!q.length) return null;
    for (h = 0; h < q.length; h++) {
      var a = q[h];
      for (j = 0; j < edges[a].length; j++) { var b = edges[a][j]; if (dist[b] < 0) { dist[b] = dist[a] + 1; q.push(b); } }
    }
    return { keys: keys, dist: dist, at: function (x) { var p = []; for (var a = 0; a < n; a++) { p.push(x % 5); x = (x - x % 5) / 5; } return p; } };
  };
  // From a lot and its reach: the position farthest from out with par in [lo, hi], with the
  // cars the shortest way never moves taken out (when that keeps the par). Fewer than 4 cars in
  // play: null. Returns { board, par }.
  P.pick = function (lot, R, lo, hi) {
    var best = -1, bd = -1;
    for (var i = 0; i < R.keys.length; i++) {
      var d = R.dist[i];
      if (d >= lo && d <= hi && d > bd) { bd = d; best = i; }
    }
    if (best < 0) return null;
    var cars = lot.cars, pos = R.at(R.keys[best]), path = P.solve(cars, pos), used = { 0: 1 };
    path.forEach(function (m) { used[m.car] = 1; });
    if (Object.keys(used).length < Math.min(cars.length, 4)) return null;  // too few cars in play
    if (Object.keys(used).length < cars.length) {
      var cars2 = [], pos2 = [];
      cars.forEach(function (c, j) { if (used[j]) { cars2.push(c); pos2.push(pos[j]); } });
      var p2 = P.solve(cars2, pos2);
      if (p2 && p2.length === bd) { cars = cars2; pos = pos2; }
    }
    return { board: P.board(cars.map(function (c, j) { return place(c, pos[j]); }), pos), par: bd };
  };
  P.randomLot = randomLot;
  // A puzzle from seed with par in [lo, hi] (the Daily): random lots until P.pick finds one.
  // Returns { board, par, tries } or null after maxTries.
  P.generate = function (seed, lo, hi, maxTries, nCars) {
    var rand = Run.stream(Run.mix(seed, 31));
    for (var t = 0; t < (maxTries || 400); t++) {
      var lot = randomLot(rand, nCars || 9 + Math.floor(rand() * 5)), R = P.reach(lot.cars, lot.pos);
      var g = R && P.pick(lot, R, lo, hi);
      if (g) { g.tries = t; return g; }
    }
    return null;
  };
  function place(cr, p) { return cr.h ? { r: cr.r, c: p, len: cr.len, h: true } : { r: p, c: cr.c, len: cr.len, h: false }; }

  // ---- levels ----
  // root.CarParkLevels (levels.js): 200 strings, 36 board letters + par (2 digits), 50 a band.
  var LEVELS = root.CarParkLevels || (typeof require === 'function' ? require('./levels.js') : []);
  P.LEVELS = LEVELS;
  P.level = function (n) {
    var s = LEVELS[n];
    if (!s) return null;
    var b = Math.floor(n / P.PER_BAND);
    return { id: 'L' + (n + 1), n: n, band: P.BANDS[b].id, num: n % P.PER_BAND + 1, board: s.slice(0, 36), par: +s.slice(36) };
  };
  P.bandOf = function (n) { return P.BANDS[Math.floor(n / P.PER_BAND)]; };
  // Daily: a board drawn for the date (D-yymmdd).
  P.dailyCode = function (date) { return Run.dailyCode('D', date); };
  P.daily = function (code) {
    var p = Run.parseCode('D', code);
    if (!p || !p.daily) return null;
    var g = P.generate(p.seed, P.DAILY.lo, P.DAILY.hi, 2000);
    return { id: p.code, n: -1, band: 'daily', num: 0, board: g.board, par: g.par, daily: true };
  };
  // A level number (1-200) or a daily code.
  P.find = function (id) {
    var s = String(id || '').trim().toUpperCase(), m = /^L?(\d{1,3})$/.exec(s);
    if (m) return P.level(+m[1] - 1);
    if (/^D/.test(s)) return P.daily(s);
    return null;
  };

  // ---- stars: 3 at par, 2 up to a few more, 1 for any finish. A hint means 2 at most. ----
  P.twoStar = function (par) { return par + Math.max(2, Math.round(par * 0.4)); };
  P.stars = function (moves, par, hints) {
    var s = moves <= par ? 3 : moves <= P.twoStar(par) ? 2 : 1;
    return hints ? Math.min(2, s) : s;
  };

  // ---- a game ----
  P.create = function (lv) {
    if (typeof lv === 'string' || typeof lv === 'number') lv = typeof lv === 'number' ? P.level(lv) : P.find(lv);
    if (!lv) return null;
    var p = P.parse(lv.board);
    if (!p) return null;
    return { lv: lv, cars: p.cars, start: p.pos.slice(), pos: p.pos.slice(), hist: [], hints: 0, won: false };
  };
  P.moves = function (st) { return st.hist.length; };
  P.range2 = function (st, i) { return P.range(st.cars, st.pos, i); };
  // Slide car i so pos[i] = to. The way must be clear. Same car as the last move: still one move.
  P.move = function (st, i, to) {
    if (st.won || !st.cars[i] || to === st.pos[i]) return false;
    var rg = P.range(st.cars, st.pos, i);
    if (to < rg[0] || to > rg[1]) return false;
    var last = st.hist[st.hist.length - 1];
    if (last && last[0] === i) { last[2] = to; if (last[1] === to) st.hist.pop(); }
    else st.hist.push([i, st.pos[i], to]);
    st.pos[i] = to;
    if (P.isOut(st.pos)) st.won = true;
    return true;
  };
  P.undo = function (st) {
    if (st.won || !st.hist.length) return false;
    var m = st.hist.pop();
    st.pos[m[0]] = m[1];
    return true;
  };
  P.reset = function (st) {
    if (st.won || !st.hist.length) return false;
    st.pos = st.start.slice(); st.hist = [];
    return true;
  };
  // The next move on a shortest way out from here: { car, to, left } (left = moves to go).
  P.hint = function (st) {
    var path = P.solve(st.cars, st.pos);
    if (!path || !path.length) return null;
    return { car: path[0].car, to: path[0].to, left: path.length };
  };

  // ---- save ----
  P.encode = function (st) { return { id: st.lv.id, hist: st.hist.map(function (m) { return [m[0], m[2]]; }), hints: st.hints }; };
  // Replays the moves, so the cars are where the rules put them. null if it does not fit.
  P.decode = function (o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.hist)) return null;
    var st = P.create(String(o.id || ''));
    if (!st) return null;
    for (var k = 0; k < o.hist.length; k++) {
      var m = o.hist[k];
      if (!Array.isArray(m) || !P.move(st, m[0], m[1])) return null;
    }
    if (st.hist.length !== o.hist.length) return null;  // two moves of one car in a row: not ours
    st.hints = +o.hints || 0;
    return st;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.CarPark = P;
})(typeof window !== 'undefined' ? window : globalThis);
