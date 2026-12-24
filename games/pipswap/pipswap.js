// Pip Swap engine: rules only, no drawing (pipswap-ui.js draws). Runs in the page and in Node (tests, tools/pipswap-sim.js).
// A board of up to 8 x 8 squares; '.' squares in a level are holes. Swap two side-by-side buttons to line up 3+ of a kind.
// 4 in a line makes a Zip (clears its row or column, the way the line lay), an L or T a Snap (3 x 3), 5 in a line a Spool
// (no kind; swap it with a button: every button of that kind goes). Swapping two specials is a combo. Buttons fall,
// new ones drop in from a seed, falling lines clear on their own (Chain x2, x3 ...).
// Goals and blockers: score, collect one kind, felt (1-2 layers under squares), thimbles (fall, leave at the bottom),
// lint (fills a square, 1-2 layers, stops falls; a match next to it or a blast on it takes a layer), knots (a button
// that cannot be swapped; its first match or blast cuts the knot and the button stays; a double knot takes 2).
// v1.179.0: a Zip or Snap swapped with any neighbour fires there, line or not (one move). Orders (make n Zips / Snaps /
// Spools), mildew (lint that grows onto a next button after a move that took none), bobbins (a button with a count:
// each move takes 1; clear it before 0 or the level is lost), needle eyes (buttons fall out of one square into
// another). Stars come from the moves left when the goal is met (s: [moves for 2 stars, for 3]).
//
// A piece is one number: -1 empty; else base (bits 0-5) + 64 when knotted (+128 a second knot) + 256 a bobbin, its
// count in bits 9 and up.
//   base 0-5 a plain button of that kind; +8 row Zip, +16 column Zip, +24 Snap; 40 Spool; 48 thimble; 56 needle.
// v1.193.0 level types (Worlds 5-7) live in their own files and plug in through HK (hooks): ps-thread.js (thread
// paths), ps-needle.js (needle walk), ps-indigo.js (indigo cloth and combo orders). Each file is a function (E, HK).
(function (root) {
  'use strict';
  var N = 8, EMPTY = -1, SPOOL = 40, THIMBLE = 48, NEEDLE = 56, KNOT = 64, KNOT2 = 128, BOB = 256;
  // Hooks the level-type files add to: start(S, def), ready(S) once filled, fillAt(S, i) -> piece, canSwap(S, a, b, x, y) -> bool, hit(S, i, v,
  // ev, line), count(S, ev, g), afterMove(S, steps), afterGrow(S, steps), combo(S, ev) a swapped combo, clone(S, C), value(S, ev, a, b, x, y) -> n, snap(S, o).
  var HK = { start: [], ready: [], fillAt: [], canSwap: [], hit: [], count: [], afterMove: [], afterGrow: [], combo: [], clone: [], value: [], snap: [] };
  function hook(name) { var a = HK[name], r, args = Array.prototype.slice.call(arguments, 1); for (var k = 0; k < a.length; k++) { var o = a[k].apply(null, args); if (o !== undefined) r = typeof o === 'number' && typeof r === 'number' ? r + o : o; } return r; }
  var ZH = 1, ZV = 2, SNAP = 3;
  var PSFall = root.PSFall || (typeof require === 'function' && typeof module === 'object' ? require('./ps-fall.js') : null);

  // ---- seeded random (mulberry32); the state is one number so a save can keep it ----
  function rnd(S) {
    S.rs = (S.rs + 0x6D2B79F5) >>> 0;
    var t = S.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function fnv(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }

  // ---- pieces ----
  function base(v) { return v < 0 ? -1 : v & 63; }
  function kind(v) { var b = base(v); return b >= 0 && b < 32 ? b & 7 : -1; }       // -1: empty, Spool, thimble
  function spec(v) { var b = base(v); return b < 0 ? 0 : b < 32 ? b >> 3 : b === SPOOL ? 4 : 0; }  // 0 plain, 1 zh, 2 zv, 3 snap, 4 spool
  function knotted(v) { return v >= 0 && (v & KNOT) !== 0; }
  function bob(v) { return v >= 0 && (v & BOB) !== 0; }
  function bobN(v) { return v >> 9; }
  function fires(v) { var sp = spec(v); return sp >= 1 && sp <= 3; }   // a Zip or Snap: fires on any swap
  function isThimble(v) { return base(v) === THIMBLE; }
  function isSpool(v) { return base(v) === SPOOL; }
  function isNeedle(v) { return base(v) === NEEDLE; }
  function special(v) { return spec(v) > 0; }
  function make(k, sp) { return sp === 4 ? SPOOL : k + 8 * (sp || 0); }

  // ---- level text ----
  // 8 rows of 8: '#' square, '.' hole, 'f' felt, 'F' 2-layer felt, 'l' lint, 'L' 2-layer lint, 'k' knot,
  // 'K' knot on felt, 'd' double knot, 't' thimble at the start, 'm' mildew, 'b' bobbin, 'z' row Zip, 'v' column
  // Zip, 's' Snap, 'o' Spool at the start. def.eyes: [[r, c, r2, c2]] buttons fall out of (r, c) into (r2, c2).
  var CH = /^[#.fFlLkKtdmbzvsony]{8}$/;   // v1.193.0: 'n' needle (ps-needle.js), 'y' indigo cloth (ps-indigo.js)
  var PRE = { z: ZH, v: ZV, s: SNAP, o: 4 };
  function parse(def) {
    var L = { mask: [], felt: [], lint: [], mold: [], knot: [], th: [], bob: [], pre: {}, eyes: [] }, r, c;
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
      var ch = def.rows[r][c], i = r * N + c;
      L.mask.push(ch === '.' ? 0 : 1);
      L.felt.push(ch === 'f' || ch === 'K' ? 1 : ch === 'F' ? 2 : 0);
      L.lint.push(ch === 'l' || ch === 'm' ? 1 : ch === 'L' ? 2 : 0);
      L.mold.push(ch === 'm' ? 1 : 0);
      L.knot.push(ch === 'k' || ch === 'K' ? 1 : ch === 'd' ? 2 : 0);
      if (ch === 't') L.th.push(i);
      if (ch === 'b') L.bob.push(i);
      if (PRE[ch]) L.pre[i] = PRE[ch];
    }
    (def.eyes || []).forEach(function (e) { L.eyes.push([e[0] * N + e[1], e[2] * N + e[3]]); });
    return L;
  }
  function kindsOf(def) { return def.kinds || (def.n > 20 ? 6 : 5); }
  // Goal totals that come from the board: felt layers, lint layers, knots.
  function goalTotal(g, L) {
    var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    if (g.t === 'felt') return sum(L.felt);
    if (g.t === 'lint') return sum(L.lint);
    if (g.t === 'knot') return sum(L.knot);
    if (g.t === 'mold') return sum(L.mold);
    return g.n;
  }

  // ---- squares ----
  function rc(i) { return [Math.floor(i / N), i % N]; }
  function open(S, r, c) { return r >= 0 && r < N && c >= 0 && c < N && S.mask[r * N + c] === 1; }
  function nbrs(S, i) {
    var r = Math.floor(i / N), c = i % N, out = [];
    if (open(S, r - 1, c)) out.push(i - N);
    if (open(S, r + 1, c)) out.push(i + N);
    if (open(S, r, c - 1)) out.push(i - 1);
    if (open(S, r, c + 1)) out.push(i + 1);
    return out;
  }
  function adjacent(a, b) { return (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)) || Math.abs(a - b) === N; }

  // ---- new game ----
  // def: a level (LEVELS[n-1]) or a Daily; seed: one per try (Again rolls a new one).
  function start(def, seed) {
    var L = parse(def), S = {
      v: 1, id: def.day ? 'daily' : def.n, day: def.day || null, K: kindsOf(def),
      mask: L.mask, felt: L.felt, lint: L.lint, mold: L.mold, eyes: L.eyes, p: [], rs: seed >>> 0, seed: seed >>> 0,
      moves: def.m, used: 0, score: 0, ml: def.s.slice(), chain: 0, shuffles: 0, made: 0, left: 0, why: null,
      goals: def.goals.map(function (g) { var o = { t: g.t, k: g.k == null ? -1 : g.k, n: goalTotal(g, L), got: 0 }; if (g.sp) o.sp = g.sp; if (g.c) o.c = g.c; return o; }),
      thOut: 0, thMade: L.th.length, bobT: def.bob || 10, bobMade: L.bob.length, moldCut: 0, over: null, stars: 0, finish: 0, bought: 0
    };
    hook('start', S, def);
    for (var tries = 0; tries < 200; tries++) {
      fill(S, L);
      if (!hasRuns(S) && legalMoves(S).length) break;
    }
    hook('ready', S);
    return S;
  }
  function fill(S, L) {
    for (var i = 0; i < N * N; i++) {
      S.p[i] = EMPTY;
      if (!S.mask[i] || S.lint[i]) continue;
      if (L.th.indexOf(i) >= 0) { S.p[i] = THIMBLE; continue; }
      var hv = hook('fillAt', S, i); if (hv != null) { S.p[i] = hv; continue; }
      var k, n = 0;
      do { k = Math.floor(rnd(S) * S.K); n++; } while (n < 30 && wouldRun(S, i, k));
      if (L.pre[i]) { S.p[i] = make(k, L.pre[i]); continue; }
      S.p[i] = k + (L.knot[i] ? KNOT : 0) + (L.knot[i] > 1 ? KNOT2 : 0) + (L.bob.indexOf(i) >= 0 ? BOB + (S.bobT << 9) : 0);
    }
  }
  // Would kind k at i make 3 with the two squares left of it or above it (fill order: reading order)?
  function wouldRun(S, i, k) {
    var r = Math.floor(i / N), c = i % N;
    if (c >= 2 && open(S, r, c - 1) && open(S, r, c - 2) && kind(S.p[i - 1]) === k && kind(S.p[i - 2]) === k) return true;
    if (r >= 2 && open(S, r - 1, c) && open(S, r - 2, c) && kind(S.p[i - N]) === k && kind(S.p[i - 2 * N]) === k) return true;
    return false;
  }

  // ---- lines ----
  function kat(S, r, c) { return open(S, r, c) ? kind(S.p[r * N + c]) : -1; }
  function runs(S) {
    var out = [], r, c, e, k, j;
    for (r = 0; r < N; r++) for (c = 0; c < N; c = e) {
      k = kat(S, r, c); e = c + 1;
      while (k >= 0 && e < N && kat(S, r, e) === k) e++;
      if (k >= 0 && e - c >= 3) { var a = []; for (j = c; j < e; j++) a.push(r * N + j); out.push({ h: 1, cells: a }); }
    }
    for (c = 0; c < N; c++) for (r = 0; r < N; r = e) {
      k = kat(S, r, c); e = r + 1;
      while (k >= 0 && e < N && kat(S, e, c) === k) e++;
      if (k >= 0 && e - r >= 3) { var b = []; for (j = r; j < e; j++) b.push(j * N + c); out.push({ h: 0, cells: b }); }
    }
    return out;
  }
  function hasRuns(S) { return runs(S).length > 0; }
  // A line of 3+ through square i (quick check for legal swaps).
  function runAt(S, i) {
    var r = Math.floor(i / N), c = i % N, k = kat(S, r, c), a, b;
    if (k < 0) return false;
    for (a = c; kat(S, r, a - 1) === k; a--);
    for (b = c; kat(S, r, b + 1) === k; b++);
    if (b - a >= 2) return true;
    for (a = r; kat(S, a - 1, c) === k; a--);
    for (b = r; kat(S, b + 1, c) === k; b++);
    return b - a >= 2;
  }
  // Join lines that share a square; each group makes a special by its shape. prefer: the swapped squares.
  function groups(rs, prefer, S) {
    var gs = [];
    rs.forEach(function (run) {
      var m = { cells: run.cells.slice(), runs: [run] };
      gs = gs.filter(function (x) {
        var hit = x.cells.some(function (a) { return m.cells.indexOf(a) >= 0; });
        if (hit) { x.cells.forEach(function (a) { if (m.cells.indexOf(a) < 0) m.cells.push(a); }); m.runs = m.runs.concat(x.runs); }
        return !hit;
      });
      gs.push(m);
    });
    gs.forEach(function (x) {
      var long = 0, h = false, v = false;
      x.runs.forEach(function (r) { long = Math.max(long, r.cells.length); if (r.h) h = true; else v = true; });
      x.make = long >= 5 ? 4 : h && v ? SNAP : long === 4 ? (x.runs[0].h ? ZH : ZV) : 0;
      x.k = kind(S.p[x.cells[0]]);
      var free = x.cells.filter(function (a) { return !knotted(S.p[a]) && !special(S.p[a]) && !bob(S.p[a]); });
      var pool = free.length ? free : x.cells;
      // The spot: a swapped square in the group, else where two lines cross (L/T), else the middle.
      var spot = pool.filter(function (a) { return prefer.indexOf(a) >= 0; })[0];
      if (spot == null && h && v) spot = pool.filter(function (a) { return x.runs.filter(function (r) { return r.cells.indexOf(a) >= 0; }).length > 1; })[0];
      if (spot == null) { var sorted = pool.slice().sort(function (a, b) { return a - b; }); spot = sorted[Math.floor((sorted.length - 1) / 2)]; }
      x.spot = spot;
    });
    return gs;
  }

  // ---- legal swaps ----
  function movable(v) { return v >= 0 && !knotted(v); }
  function combo(a, b) { return isSpool(a) && kind(b) >= 0 || isSpool(b) && kind(a) >= 0 || isSpool(a) && isSpool(b) || (special(a) && special(b)); }
  function canSwap(S, a, b) {
    if (S.over || a === b || !adjacent(a, b) || !S.mask[a] || !S.mask[b]) return false;
    var x = S.p[a], y = S.p[b];
    if (!movable(x) || !movable(y)) return false;
    var hs = hook('canSwap', S, a, b, x, y); if (hs !== undefined) return hs;
    if (combo(x, y) || fires(x) || fires(y)) return true;
    S.p[a] = y; S.p[b] = x;
    var ok = runAt(S, a) || runAt(S, b);
    S.p[a] = x; S.p[b] = y;
    return ok;
  }
  function legalMoves(S) {
    var out = [];
    for (var i = 0; i < N * N; i++) {
      if (!S.mask[i]) continue;
      var c = i % N;
      if (c < N - 1 && canSwap(S, i, i + 1)) out.push([i, i + 1]);
      if (i + N < N * N && canSwap(S, i, i + N)) out.push([i, i + N]);
    }
    return out;
  }

  // ---- blasts ----
  function area(S, i, sp, out) {
    var r = Math.floor(i / N), c = i % N, j, dr, dc;
    if (sp === ZH) for (j = 0; j < N; j++) { if (open(S, r, j)) out.push(r * N + j); }
    else if (sp === ZV) for (j = 0; j < N; j++) { if (open(S, j, c)) out.push(j * N + c); }
    else if (sp === SNAP) for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) { if (open(S, r + dr, c + dc)) out.push((r + dr) * N + c + dc); }
    else if (sp === 4) { var k = commonKind(S); for (j = 0; j < N * N; j++) if (S.mask[j] && kind(S.p[j]) === k) out.push(j); }
    return out;
  }
  function commonKind(S) {
    var n = [0, 0, 0, 0, 0, 0], best = 0;
    for (var j = 0; j < N * N; j++) { var k = kind(S.p[j]); if (k >= 0 && S.mask[j]) n[k]++; }
    for (var k2 = 1; k2 < 6; k2++) if (n[k2] > n[best]) best = k2;
    return best;
  }

  // One clear step. hits: squares hit by matches; blast: squares hit by blasts (combos). spots: [{i, v}] specials made.
  // Fires the specials it catches, cuts knots, takes felt and lint. Fills an event for the UI and returns it.
  // For the bot (dry: true) nothing outside S.p/felt/lint is touched and goals are counted in ev only.
  function hitStep(S, hits, blast, spots, step, matched, dry) {
    var ev = { type: 'clear', step: step, cleared: [], fired: [], knots: [], felt: [], lint: [], mold: [], made: [], bob: 0, gain: 0, kinds: [0, 0, 0, 0, 0, 0] };
    var seen = {}, gone = {}, q = [], keep = {}, feltDone = {}, lintDone = {}, line = {};
    spots.forEach(function (s) { keep[s.i] = 1; });
    hits.forEach(function (i) { q.push(i); line[i] = 1; });
    blast.forEach(function (i) { q.push(i); });
    function felt(i) { if (feltDone[i]) return; feltDone[i] = 1; if (S.felt[i]) { S.felt[i]--; ev.felt.push(i); } if (HK.hit.length) hook('hit', S, i, S.p[i], ev, !!line[i]); }
    function lint(i) {
      if (!S.lint[i] || lintDone[i]) return;
      lintDone[i] = 1; S.lint[i]--;
      if (S.mold && S.mold[i]) { if (!S.lint[i]) { S.mold[i] = 0; ev.mold.push(i); } } else ev.lint.push(i);
    }
    while (q.length) {
      var i = q.shift();
      if (seen[i]) continue; seen[i] = 1;
      var v = S.p[i];
      if (v < 0) { lint(i); continue; }
      if (isThimble(v) || isNeedle(v)) continue;
      if (knotted(v)) { S.p[i] = v & KNOT2 ? v & ~KNOT2 : v & ~KNOT; ev.knots.push(i); felt(i); continue; }
      felt(i);
      if (keep[i]) continue;
      var sp = spec(v);
      if (sp) { ev.fired.push({ i: i, sp: sp }); area(S, i, sp, []).forEach(function (j) { if (!seen[j]) q.push(j); }); }
      gone[i] = 1; ev.cleared.push(i); if (bob(v)) ev.bob++;
      var k = kind(v); if (k >= 0) ev.kinds[k]++;
    }
    // lint next to a matched square loses a layer (blasts hit lint directly, above)
    (matched || []).forEach(function (i) { nbrs(S, i).forEach(function (j) { if (S.p[j] < 0 && S.lint[j]) lint(j); }); });
    ev.cleared.forEach(function (i) { S.p[i] = EMPTY; });
    spots.forEach(function (s) { S.p[s.i] = s.v; ev.made.push({ i: s.i, v: s.v }); });
    // lint gone: the square is empty and will fill
    ev.gain = ev.cleared.length * 20 * step;
    if (!dry) count(S, ev);
    return ev;
  }
  function count(S, ev) {
    S.score += ev.gain; S.made += ev.made.length; S.moldCut += ev.mold.length;
    S.goals.forEach(function (g) {
      if (g.t === 'felt') g.got += ev.felt.length;
      else if (g.t === 'mold') g.got += ev.mold.length;
      else if (g.t === 'bobbin') g.got += ev.bob;
      else if (g.t === 'make') g.got += ev.made.filter(function (m) { return makeKind(m.v) === g.sp; }).length;
      else if (g.t === 'lint') g.got += ev.lint.length;
      else if (g.t === 'knot') g.got += ev.knots.length;
      else if (g.t === 'collect') g.got += ev.kinds[g.k];
      else hook('count', S, ev, g);
    });
  }

  function makeKind(v) { var sp = spec(v); return sp === 4 ? 'spool' : sp === SNAP ? 'snap' : sp ? 'zip' : ''; }

  // ---- falling ---- (ps-fall.js: the refill, the Candy Crush way)
  function fall(S) { return PSFall.fall(S, spawn); }
  function thimbleGoal(S) { for (var g = 0; g < S.goals.length; g++) if (S.goals[g].t === 'thimble') return S.goals[g]; return null; }
  function goalOf(S, t) { for (var g = 0; g < S.goals.length; g++) if (S.goals[g].t === t) return S.goals[g]; return null; }
  function spawn(S, top) {
    var g = thimbleGoal(S), gb = goalOf(S, 'bobbin');
    if (g && top && S.thMade < g.n && onBoard(S, THIMBLE) < 2 && rnd(S) < 0.3) { S.thMade++; return THIMBLE; }
    if (gb && top && S.bobMade < gb.n && gb.got < gb.n && bobs(S).length < 2 && rnd(S) < 0.25) { S.bobMade++; return Math.floor(rnd(S) * S.K) + BOB + (S.bobT << 9); }
    return Math.floor(rnd(S) * S.K);
  }
  function onBoard(S, b) { var n = 0; for (var i = 0; i < N * N; i++) if (base(S.p[i]) === b) n++; return n; }
  function bobs(S) { var out = []; for (var i = 0; i < N * N; i++) if (S.mask[i] && bob(S.p[i])) out.push(i); return out; }
  // The lowest square of each column is its exit: a thimble there leaves the board (not a needle eye's way in).
  function exits(S) {
    var out = [], from = (S.eyes || []).map(function (e) { return e[0]; });
    for (var c = 0; c < N; c++) for (var r = N - 1; r >= 0; r--) if (S.mask[r * N + c]) { if (from.indexOf(r * N + c) < 0) out.push(r * N + c); break; }
    return out;
  }
  function leave(S) {
    var out = [];
    exits(S).forEach(function (i) { if (isThimble(S.p[i])) { S.p[i] = EMPTY; out.push(i); } });
    if (out.length) { S.thOut += out.length; var g = thimbleGoal(S); if (g) g.got += out.length; }
    return out;
  }

  // ---- a move ----
  // Returns { ok, steps } where each step is an event and its board after: swap, back (a swap with no line),
  // clear, fall, exit, shuffle, finish (leftover moves become Zips), end. Mutates S.
  function snap(S) { var o = { p: S.p.slice(), felt: S.felt.slice(), lint: S.lint.slice(), mold: (S.mold || []).slice() }; hook('snap', S, o); return o; }
  function move(S, a, b) {
    var steps = [];
    if (S.over || !S.mask[a] || !S.mask[b] || !adjacent(a, b) || !movable(S.p[a]) || !movable(S.p[b])) return { ok: false, steps: steps };
    if (!canSwap(S, a, b)) { steps.push({ type: 'back', a: a, b: b }); return { ok: false, steps: steps }; }
    var x = S.p[a], y = S.p[b];
    S.p[a] = y; S.p[b] = x;
    S.moves--; S.used++;
    steps.push({ type: 'swap', a: a, b: b, board: snap(S) });
    var step = 1, fire = null;
    S.moldCut0 = S.moldCut;
    if (combo(x, y)) { var cev = comboStep(S, a, b, x, y); hook('combo', S, cev); steps.push(withBoard(S, cev)); step = 2; settle(S, steps); }
    else if (fires(x) || fires(y)) fire = fires(x) ? [b] : [a];   // the swiped special fires where it lands
    resolve(S, steps, step, [a, b], fire);
    hook('afterMove', S, steps);
    after(S, steps);
    return { ok: true, steps: steps };
  }
  // Swapped pieces: x now at b, y now at a. Combo area from the square the first piece moved to (b).
  function comboStep(S, a, b, x, y, dry) {
    var sx = spec(x), sy = spec(y), set = [], blast = [], i, r = Math.floor(b / N), c = b % N, dr, dc;
    var cut = function (j) { S.p[j] = EMPTY; };
    var ev;
    if (sx === 4 && sy === 4) {
      for (i = 0; i < N * N; i++) if (S.mask[i]) blast.push(i);
      cut(a); cut(b);
      ev = hitStep(S, [], blast, [], 1, null, dry);
      ev.combo = 'spool+spool'; ev.cleared.push(a, b); return ev;
    }
    if (sx === 4 || sy === 4) {
      var other = sx === 4 ? y : x, k = kind(other), osp = spec(other), n = 0;
      cut(sx === 4 ? b : a);
      // every button of that kind (a Zip or Snap swapped in: each becomes one first, then all fire)
      for (i = 0; i < N * N; i++) if (S.mask[i] && kind(S.p[i]) === k) {
        if (osp && !knotted(S.p[i]) && !bob(S.p[i])) S.p[i] = make(k, osp === SNAP ? SNAP : (n++ % 2 ? ZV : ZH));
        blast.push(i);
      }
      ev = hitStep(S, [], blast, [], 1, null, dry);
      ev.combo = osp ? 'spool+' + (osp === SNAP ? 'snap' : 'zip') : 'spool'; ev.k = k; ev.cleared.push(sx === 4 ? b : a);
      return ev;
    }
    // two specials (Zips and Snaps)
    var snaps = (sx === SNAP) + (sy === SNAP);
    var line = function (rr, cc) { for (var j = 0; j < N; j++) { if (open(S, rr, j)) set.push(rr * N + j); if (open(S, j, cc)) set.push(j * N + cc); } };
    if (snaps === 2) { for (dr = -2; dr <= 2; dr++) for (dc = -2; dc <= 2; dc++) if (open(S, r + dr, c + dc)) set.push((r + dr) * N + c + dc); }
    else if (snaps === 1) { for (dr = -1; dr <= 1; dr++) { if (r + dr >= 0 && r + dr < N) for (var j2 = 0; j2 < N; j2++) if (open(S, r + dr, j2)) set.push((r + dr) * N + j2); if (c + dr >= 0 && c + dr < N) for (j2 = 0; j2 < N; j2++) if (open(S, j2, c + dr)) set.push(j2 * N + c + dr); } }
    else line(r, c);
    S.p[a] = base(S.p[a]) & 7; S.p[b] = base(S.p[b]) & 7;   // the two are used up: plain, then cleared with the rest
    set.push(a, b);
    ev = hitStep(S, [], set, [], 1, null, dry);
    ev.combo = snaps === 2 ? 'snap+snap' : snaps ? 'zip+snap' : 'zip+zip';
    return ev;
  }
  function withBoard(S, ev) { ev.board = snap(S); return ev; }
  // Fall, thimbles leave, fall again, until nothing moves.
  function settle(S, steps) {
    for (var g = 0; g < 20; g++) {
      var f = fall(S);
      if (f.moves.length || f.spawns.length) steps.push(withBoard(S, f));
      var out = leave(S);
      if (!out.length) break;
      steps.push(withBoard(S, { type: 'exit', cells: out }));
    }
  }
  function resolve(S, steps, step, prefer, fire) {
    for (var guard = 0; guard < 60; guard++) {
      var rs = runs(S); if (!rs.length && !fire) break;
      var gs = groups(rs, step === 1 ? prefer : [], S), hits = [], spots = [];
      gs.forEach(function (g) {
        g.cells.forEach(function (i) { if (hits.indexOf(i) < 0) hits.push(i); });
        if (g.make) spots.push({ i: g.spot, v: make(g.k, g.make) });
      });
      var ev = hitStep(S, hits, fire || [], spots, step, hits);
      if (fire) ev.swiped = fire[0];
      fire = null;
      ev.groups = gs.map(function (g) { return { cells: g.cells, make: g.make, spot: g.spot, k: g.k }; });
      steps.push(withBoard(S, ev));
      if (step > S.chain) S.chain = step;
      settle(S, steps);
      step++;
    }
  }
  function met(S) { return S.goals.every(function (g) { return g.t === 'score' ? S.score >= g.n : g.got >= g.n; }); }
  function after(S, steps) {
    if (met(S)) { finish(S, steps); return; }
    // bobbins: each move takes 1 off; one at 0 loses the level
    var bb = bobs(S), zero = [];
    if (bb.length) {
      bb.forEach(function (i) { var n = Math.max(0, bobN(S.p[i]) - 1); S.p[i] = (S.p[i] & 511) + (n << 9); if (!n) zero.push(i); });
      steps.push(withBoard(S, { type: 'tick', cells: bb, zero: zero }));
      if (zero.length) { S.over = 'lost'; S.why = 'bobbin'; S.stars = 0; steps.push({ type: 'end', over: 'lost', why: 'bobbin' }); return; }
    }
    if (S.moves <= 0) { S.over = 'lost'; S.stars = 0; steps.push({ type: 'end', over: 'lost' }); return; }
    if (S.moldCut === S.moldCut0) { var gr = grow(S); if (gr) { steps.push(withBoard(S, gr)); hook('afterGrow', S, steps); } }
    if (!legalMoves(S).length) { shuffle(S); steps.push(withBoard(S, { type: 'shuffle' })); }
  }
  // Mildew: after a move that took none, one patch grows onto a plain button next to it.
  function grow(S) {
    if (!S.mold) return null;
    var at = [], i;
    for (i = 0; i < N * N; i++) if (S.mold[i]) nbrs(S, i).forEach(function (j) {
      var v = S.p[j]; if (!S.lint[j] && kind(v) >= 0 && !special(v) && !knotted(v) && !bob(v) && at.indexOf(j) < 0) at.push(j);
    });
    if (!at.length) return null;
    var j2 = at[Math.floor(rnd(S) * at.length)];
    S.p[j2] = EMPTY; S.lint[j2] = 1; S.mold[j2] = 1;
    var g = goalOf(S, 'mold'); if (g) g.n++;
    return { type: 'grow', i: j2 };
  }
  // Sewing finish: each move left becomes a Zip on a random button and fires.
  function finish(S, steps) {
    var n = 0;
    S.left = S.moves;
    while (S.moves > 0 && n < 60 && !S.noFinish) {
      var pool = [];
      for (var i = 0; i < N * N; i++) if (S.mask[i] && kind(S.p[i]) >= 0 && !special(S.p[i]) && !knotted(S.p[i]) && !bob(S.p[i])) pool.push(i);
      if (!pool.length) break;
      var at = pool[Math.floor(rnd(S) * pool.length)];
      S.p[at] = make(kind(S.p[at]), n % 2 ? ZV : ZH);
      S.moves--; S.finish++; n++;
      steps.push(withBoard(S, { type: 'finish', i: at, v: S.p[at], left: S.moves }));
      var ev = hitStep(S, [at], [], [], 1, null);
      steps.push(withBoard(S, ev));
      settle(S, steps);
      resolve(S, steps, 2, []);
    }
    S.moves = 0;
    S.over = 'won';
    S.stars = starsFor(starLeft(S), S.ml);
    steps.push({ type: 'end', over: 'won', stars: S.stars, score: S.score });
  }
  // Stars from the moves left when the goal was met: 1 for the goal, 2 and 3 at the level's marks.
  function starsFor(left, ml) { return left >= ml[1] ? 3 : left >= ml[0] ? 2 : 1; }
  // v1.184.0 items: moves an item added never count for stars, so stars count from the level's own moves.
  // m: the moves to count (default the moves left now, or S.left once won).
  function starLeft(S, m) { if (m == null) m = S.over === 'won' ? S.left : S.moves; return Math.max(0, m - (S.bought || 0)); }


  // No swap left: mix the pieces that can move (not knots, not thimbles) until a swap works and no line is ready.
  function shuffle(S) {
    S.shuffles++;
    var at = [], i, t;
    for (i = 0; i < N * N; i++) if (S.mask[i] && movable(S.p[i]) && !isThimble(S.p[i]) && !isNeedle(S.p[i])) at.push(i);
    for (t = 0; t < 80; t++) {
      var vals = at.map(function (j) { return S.p[j]; });
      for (i = vals.length - 1; i > 0; i--) { var j = Math.floor(rnd(S) * (i + 1)), x = vals[i]; vals[i] = vals[j]; vals[j] = x; }
      if (t >= 40) vals = vals.map(function (v) { return special(v) ? v : bob(v) ? (v & ~7) + Math.floor(rnd(S) * S.K) : Math.floor(rnd(S) * S.K); });
      at.forEach(function (j, n) { S.p[j] = vals[n]; });
      if (!hasRuns(S) && legalMoves(S).length) return true;
    }
    return false;
  }

  // ---- the bot (greedy: the best first clear it can see, never the refill) and the hint ----
  // The sim plays as a person would (human: true): it sees only some of the swaps (60%; a swap with a special 85%), and
  // 8% of moves it takes any swap it sees. The hint and the Daily's maker see every swap.
  // CASUAL is a first-time player (human: 'casual'; World 1 is tuned with it): sees 35% of swaps (a special 60%), 25%
  // of moves any swap it sees, and misjudges the rest (fuzz: up to 8 points of noise on each swap's value).
  var HUMAN = { see: 0.6, seeSp: 0.85, slip: 0.08 }, CASUAL = { see: 0.35, seeSp: 0.6, slip: 0.25, fuzz: 8 };
  function clone(S) {
    var C = { mask: S.mask, felt: S.felt.slice(), lint: S.lint.slice(), mold: (S.mold || []).slice(), p: S.p.slice(), K: S.K, goals: S.goals, rs: 1 };
    hook('clone', S, C); return C;
  }
  function value(S, a, b) {
    var C = clone(S), x = C.p[a], y = C.p[b], ev, v = 0, i;
    C.p[a] = y; C.p[b] = x;
    var th = [];
    for (i = 0; i < N * N; i++) if (isThimble(C.p[i])) th.push(i);
    if (combo(x, y)) { ev = comboStep(C, a, b, x, y, true); v += 6; }
    else {
      var gs = groups(runs(C), [a, b], C), hits = [], spots = [], fire = fires(x) ? [b] : fires(y) ? [a] : [];
      gs.forEach(function (g) { g.cells.forEach(function (j) { if (hits.indexOf(j) < 0) hits.push(j); }); if (g.make) spots.push({ i: g.spot, v: make(g.k, g.make) }); });
      ev = hitStep(C, hits, fire, spots, 1, hits, true);
      gs.forEach(function (g) { v += g.make === 4 ? 12 : g.make === SNAP ? 7 : g.make ? 5 : 0; });
      if (fire.length && !gs.length) v -= 4;   // a special spent on its own
    }
    v += ev.cleared.length;
    S.goals.forEach(function (g) {
      if (g.got >= g.n && g.t !== 'score') return;
      if (g.t === 'felt') v += 3 * ev.felt.length;
      else if (g.t === 'lint') v += 4 * ev.lint.length;
      else if (g.t === 'knot') v += 4 * ev.knots.length;
      else if (g.t === 'collect') v += 1.5 * ev.kinds[g.k];
      else if (g.t === 'mold') v += 10 * ev.mold.length;
      else if (g.t === 'bobbin') v += 12 * ev.bob;
      else if (g.t === 'make') v += 6 * ev.made.filter(function (m) { return makeKind(m.v) === g.sp; }).length;
      else if (g.t === 'thimble') {
        th.forEach(function (t) { var below = 0; for (var j = t + N; j < N * N; j += N) if (ev.cleared.indexOf(j) >= 0) below++; v += 10 * below; });
        // a thimble swapped down a square (onto its exit: it leaves)
        if (isThimble(x) && b > a && b - a === N) v += exits(C).indexOf(b) >= 0 ? 25 : 10;
        if (isThimble(y) && a > b && a - b === N) v += exits(C).indexOf(a) >= 0 ? 25 : 10;
      }
    });
    // a bobbin about to run out: clear it now
    bobs(S).forEach(function (i) { if (bobN(S.p[i]) <= 2 && ev.cleared.indexOf(i) >= 0) v += 30; });
    if (HK.value.length) v += hook('value', S, ev, a, b, x, y) || 0;
    return v + (Math.max(a, b) >= 40 ? 0.5 : 0);
  }
  // H: { rs } a person's eye (HUMAN): sees some swaps, sometimes takes a worse one. No H: the best swap.
  function botPick(S, ms, H) {
    ms = ms || legalMoves(S);
    if (H && ms.length) {
      var P = H.P || HUMAN;
      var seen = ms.filter(function (m) { return rnd(H) < (special(S.p[m[0]]) || special(S.p[m[1]]) || isNeedle(S.p[m[0]]) || isNeedle(S.p[m[1]]) ? P.seeSp : P.see); });
      ms = seen.length ? seen : [ms[Math.floor(rnd(H) * ms.length)]];
      if (rnd(H) < P.slip) return ms[Math.floor(rnd(H) * ms.length)];
    }
    var best = null, bv = -1e9, fz = H && (H.P || HUMAN).fuzz || 0;
    for (var n = 0; n < ms.length; n++) { var v = value(S, ms[n][0], ms[n][1]) + (fz ? fz * rnd(H) : 0); if (v > bv) { bv = v; best = ms[n]; } }
    return best;
  }
  // The hint: a special + special combo when one is ready, else the best swap.
  function comboMove(S) {
    var ms = legalMoves(S).filter(function (m) { return special(S.p[m[0]]) && special(S.p[m[1]]); });
    return ms.length ? botPick(S, ms) : null;
  }
  function hint(S) { return S.over ? null : comboMove(S) || botPick(S); }
  // Play a whole level with the bot. o.cap: more moves than the level has (the sim: how many it needs); o.human: play
  // as a person (HUMAN; 'casual': CASUAL). A number for o is the old cap.
  function botRun(def, seed, o) {
    if (typeof o === 'number') o = { cap: o };
    o = o || {};
    var d = o.cap ? Object.assign({}, def, { m: o.cap }) : def;
    var S = start(d, seed), needed = 0, stuck = 0, H = o.human ? { rs: (seed ^ 0x5bd1e995) >>> 0, P: o.human === 'casual' ? CASUAL : HUMAN } : null;
    if (o.cap) S.noFinish = 1;   // the sim only asks how many moves it took
    while (!S.over) {
      var m = botPick(S, null, H);
      if (!m) { if (++stuck > 5) break; shuffle(S); continue; }
      var before = S.used;
      move(S, m[0], m[1]);
      if (S.over === 'won' && !needed) needed = before + 1;
    }
    return { won: S.over === 'won', used: needed || S.used, left: S.left, score: S.score, stars: S.stars, shuffles: S.shuffles, chain: S.chain, made: S.made, why: S.why };
  }

  // ---- goals text (the page and the live line) ----
  var KIND_NAMES = ['red', 'yellow', 'green', 'blue', 'purple', 'brown'];
  var SHAPES = ['round', 'square', 'flower', 'triangle', 'heart', 'star'];
  function goalLeft(S, g) { return g.t === 'score' ? Math.max(0, g.n - S.score) : Math.max(0, g.n - g.got); }
  function goalText(g) {
    if (g.t === 'score') return 'Score ' + g.n.toLocaleString('en');
    if (g.t === 'collect') return KIND_NAMES[g.k][0].toUpperCase() + KIND_NAMES[g.k].slice(1) + ' ' + g.n;
    if (g.t === 'make') return MAKE_NAMES[g.sp] + ' ' + g.n;
    return GOAL_NAMES[g.t] + ' ' + g.n;
  }
  var GOAL_NAMES = { felt: 'Felt', lint: 'Lint', knot: 'Knots', thimble: 'Thimbles', mold: 'Mildew', bobbin: 'Bobbins' };   // level-type files add theirs
  var MAKE_NAMES = { zip: 'Make Zips', snap: 'Make Snaps', spool: 'Make Spools' };
  function pieceName(v) {
    if (v < 0) return '';
    if (isThimble(v)) return 'thimble';
    if (isNeedle(v)) return 'needle';
    if (isSpool(v)) return 'spool';
    var k = kind(v), sp = spec(v), name = KIND_NAMES[k] + ' ' + SHAPES[k] + ' button';
    if (sp === ZH) name = KIND_NAMES[k] + ' row Zip'; else if (sp === ZV) name = KIND_NAMES[k] + ' column Zip'; else if (sp === SNAP) name = KIND_NAMES[k] + ' Snap';
    if (bob(v)) name = KIND_NAMES[k] + ' bobbin, ' + bobN(v) + ' left';
    return (knotted(v) ? (v & KNOT2 ? 'double knot on ' : 'knot on ') : '') + name;
  }

  // ---- Daily: one level a day from the date ----
  function dayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  var DAILY_GOALS = [['felt'], ['lint'], ['collect'], ['thimble'], ['knot', 'felt'], ['felt', 'collect'], ['lint', 'thimble'], ['score']];
  function daily(key) {
    var h = fnv('pipswap ' + key), R = { rs: h };
    var pick = function (n) { return Math.floor(rnd(R) * n); };
    var rows = [], r, c;
    for (r = 0; r < N; r++) rows.push('########'.split(''));
    // a shape: cut corners (mirrored left-right) and maybe a middle notch
    var cut = pick(3);
    for (r = 0; r < cut; r++) for (c = 0; c < cut - r; c++) { rows[r][c] = '.'; rows[r][N - 1 - c] = '.'; }
    var low = pick(3);
    for (r = 0; r < low; r++) for (c = 0; c < low - r; c++) { rows[N - 1 - r][c] = '.'; rows[N - 1 - r][N - 1 - c] = '.'; }
    if (pick(3) === 0) { rows[0][3] = rows[0][4] = '.'; }
    var gl = DAILY_GOALS[pick(DAILY_GOALS.length)], goals = [], K = 5;
    var free = function () { var out = []; for (var i = 0; i < 64; i++) if (rows[Math.floor(i / N)][i % N] === '#') out.push(i); return out; };
    var put = function (ch, n, from) {
      var f = free().filter(function (i) { return Math.floor(i / N) >= (from || 0); });
      for (var j = 0; j < n && f.length; j++) { var x = f.splice(pick(f.length), 1)[0]; rows[Math.floor(x / N)][x % N] = ch; }
    };
    gl.forEach(function (t) {
      if (t === 'felt') { put(pick(2) ? 'F' : 'f', 4, 2); put('f', 10 + pick(8), 1); goals.push({ t: 'felt' }); }
      else if (t === 'lint') { put('L', 2 + pick(2), 3); put('l', 3 + pick(3), 2); goals.push({ t: 'lint' }); }
      else if (t === 'knot') { put('k', 4 + pick(4), 0); goals.push({ t: 'knot' }); }
      else if (t === 'thimble') { put('t', 1, 0); goals.push({ t: 'thimble', n: 2 + pick(2) }); }
      else if (t === 'collect') goals.push({ t: 'collect', k: pick(5), n: 18 + 2 * pick(6) });
      else goals.push({ t: 'score', n: 5000 + 500 * pick(6) });
    });
    var def = { day: key, n: 0, kinds: K, rows: rows.map(function (x) { return x.join(''); }), goals: goals, m: 60, s: [0, 0] };
    // moves: the bot's 70% mark over 12 seeds; star marks: the moves it had left (half and a quarter of its wins)
    var used = [], i2;
    for (i2 = 0; i2 < 12; i2++) used.push(botRun(def, h + i2 * 7919, { cap: 60, human: true }).used);
    used.sort(function (a, b) { return a - b; });
    def.m = Math.max(12, Math.min(40, used[8] + 2));
    var left = used.map(function (u) { return def.m - u; }).filter(function (x) { return x >= 0; }).sort(function (a, b) { return a - b; });
    def.s = starMarks(left, def.m);
    def.seed = h;
    return def;
  }
  // From the moves left in the bot's wins: 2 stars at the middle one, 3 at the top quarter (at least 1 and 2).
  function starMarks(left, m) {
    var at = function (p) { return left.length ? left[Math.min(left.length - 1, Math.floor(p * left.length))] : 0; };
    var s2 = Math.max(1, at(0.5)), s3 = Math.max(s2 + 1, at(0.75));
    return [Math.min(s2, m - 1), Math.min(s3, m)];
  }

  var LEVELS = (root.PipSwapLevels) || (typeof require === 'function' && typeof module === 'object' ? require('./levels.js') : []);
  // Each world teaches its own things, one easy level first, then mixed. A world opens when the one before is won.
  var WORLDS = [
    { name: 'The Sewing Tin', from: 1, to: 20, about: 'Lines of 3, Zips, Snaps, Spools and felt.', teaches: ['Zip', 'Snap', 'Spool', 'felt'] },
    { name: 'The Quilt Basket', from: 21, to: 40, about: '6 kinds. Thimbles, lint, knots and combos.', teaches: ['6 kinds', 'thimbles', 'lint', 'knots', 'combos'] },
    { name: 'The Button Jar', from: 41, to: 60, about: 'Orders, double knots and mildew that grows.', teaches: ['orders', 'double knots', 'mildew'] },
    { name: 'The Tailor\u2019s Bench', from: 61, to: 80, about: 'Bobbins that count down and needle eyes.', teaches: ['bobbins', 'needle eyes'] },
    { name: 'The Embroidery Hoop', from: 81, to: 100, about: 'Run the thread from the pin to the gold form.', teaches: ['thread paths', 'mildew on a path'] },
    { name: 'The Pincushion', from: 101, to: 120, about: 'Walk the needle to the pincushion.', teaches: ['needles', 'two needles'] },
    { name: 'The Dye Pot', from: 121, to: 140, about: 'Indigo cloth and combo orders.', teaches: ['indigo cloth', 'combo orders'] }
  ];
  function level(n) { return LEVELS[n - 1] || null; }
  function worldOf(n) { for (var w = 0; w < WORLDS.length; w++) if (n >= WORLDS[w].from && n <= WORLDS[w].to) return w; return 0; }
  // World w is open when every level of the world before it is won; a level, when the one before it in its world is.
  function worldOpen(sv, w) { if (!w) return true; for (var n = WORLDS[w - 1].from; n <= WORLDS[w - 1].to; n++) if (!sv.best[n]) return false; return true; }
  function levelOpen(sv, n) { var w = worldOf(n); return worldOpen(sv, w) && (n === WORLDS[w].from || !!sv.best[n - 1]); }
  // A game saved before v1.179.0: score star marks (marks) become the level's moves-left marks; no mildew list yet.
  function upgradeGame(g, def) {
    if (!g) return g;
    if (!Array.isArray(g.ml)) g.ml = def && def.s ? def.s.slice() : [3, 6];
    delete g.marks;
    if (!Array.isArray(g.mold)) g.mold = g.p.map(function () { return 0; });
    if (!Array.isArray(g.eyes)) g.eyes = [];
    if (typeof g.moldCut !== 'number') g.moldCut = 0;
    if (typeof g.left !== 'number') g.left = 0;
    if (!g.bobT) g.bobT = 10;
    if (typeof g.bobMade !== 'number') g.bobMade = 0;
    if (!(g.bought >= 0)) g.bought = 0;
    return g;
  }

  // ---- save: og.pipswap.v1 ----
  // { v: 1, best: { "<n>": { st, sc, lf } }, days: { "<yyyy-mm-dd>": { st, sc } }, cur: <game> | null, hint: bool, tries: n,
  //   items: { "<item id>": n } } (v1.184.0; read and checked by items.js PipSwapItems.readBag, not here)
  var KEY = 'og.pipswap.v1';
  function blankSave() { return { v: 1, best: {}, days: {}, cur: null, hint: true, tries: 0, items: {} }; }
  function okGame(g) {
    return g && g.v === 1 && Array.isArray(g.p) && g.p.length === 64 && Array.isArray(g.mask) && g.mask.length === 64 &&
      Array.isArray(g.felt) && Array.isArray(g.lint) && Array.isArray(g.goals) && typeof g.moves === 'number' &&
      (g.id === 'daily' ? /^\d{4}-\d\d-\d\d$/.test(g.day) : typeof g.id === 'number' && !!level(g.id));
  }
  function readSave(raw) {
    var s = null;
    try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { s = null; }
    var b = blankSave();
    if (!s || typeof s !== 'object' || s.v !== 1) return b;
    if (s.best && typeof s.best === 'object') for (var k in s.best) { var x = s.best[k]; if (level(+k) && x && x.st >= 1 && x.st <= 3) b.best[k] = { st: x.st | 0, sc: +x.sc || 0 }; if (x.lf >= 0) b.best[k].lf = x.lf | 0; }
    if (s.days && typeof s.days === 'object') for (var d in s.days) { var y = s.days[d]; if (/^\d{4}-\d\d-\d\d$/.test(d) && y && y.st >= 1 && y.st <= 3) b.days[d] = { st: y.st | 0, sc: +y.sc || 0 }; }
    if (okGame(s.cur) && !s.cur.over) b.cur = upgradeGame(s.cur, s.cur.id === 'daily' ? null : level(s.cur.id));
    b.hint = s.hint !== false;
    b.tries = s.tries | 0;
    return b;
  }
  // Levels open in order: the first not yet won, and every one before it. Stars in the save are never lowered: a
  // save from before stars came from moves left keeps the stars it won.
  function unlocked(sv) { var n = 1; while (sv.best[n] && n < LEVELS.length) n++; return sv.best[n] ? LEVELS.length : n; }
  function totalStars(sv) { var t = 0; for (var k in sv.best) t += sv.best[k].st; return t; }
  // Days in a row with the Daily won, ending today or yesterday.
  function dailyStreak(sv, today) {
    var n = 0, d = today || dayKey();
    if (!sv.days[d]) d = dayBefore(d);
    while (sv.days[d]) { n++; d = dayBefore(d); }
    return n;
  }
  function dayBefore(key) { var p = key.split('-'); return dayKey(new Date(+p[0], +p[1] - 1, +p[2] - 1)); }

  var E = {
    N: N, EMPTY: EMPTY, SPOOL: SPOOL, THIMBLE: THIMBLE, KNOT: KNOT, KNOT2: KNOT2, BOB: BOB, NEEDLE: NEEDLE, ZH: ZH, ZV: ZV, SNAP: SNAP, HUMAN: HUMAN, CASUAL: CASUAL, HK: HK, GOAL_NAMES: GOAL_NAMES,
    LEVELS: LEVELS, WORLDS: WORLDS, KEY: KEY, KIND_NAMES: KIND_NAMES, SHAPES: SHAPES, CH: CH, MAKE_NAMES: MAKE_NAMES,
    level: level, parse: parse, kindsOf: kindsOf, start: start, rnd: rnd, fnv: fnv, worldOf: worldOf, worldOpen: worldOpen, levelOpen: levelOpen,
    upgradeGame: upgradeGame, starMarks: starMarks, bob: bob, bobN: bobN, bobs: bobs, fires: fires, makeKind: makeKind, comboMove: comboMove, grow: grow,
    base: base, kind: kind, spec: spec, knotted: knotted, isThimble: isThimble, isSpool: isSpool, isNeedle: isNeedle, movable: movable, nbrs: nbrs, goalOf: goalOf, settle: settle, resolve: resolve, withBoard: withBoard, special: special, make: make, combo: combo,
    runs: runs, groups: groups, hasRuns: hasRuns, canSwap: canSwap, legalMoves: legalMoves, move: move, fall: fall, spawners: function (S) { return PSFall.spawners(S); },
    shuffle: shuffle, exits: exits, met: met, starsFor: starsFor, goalLeft: goalLeft, goalText: goalText, pieceName: pieceName,
    botPick: botPick, botRun: botRun, hint: hint, dayKey: dayKey, daily: daily, rc: rc, adjacent: adjacent,
    readSave: readSave, blankSave: blankSave, starLeft: starLeft, unlocked: unlocked, totalStars: totalStars, dailyStreak: dailyStreak,
    STATS: {
      id: 'pipswap', name: 'Pip Swap', href: 'games/pipswap/',
      fields: [{ id: 'played', label: 'Levels played' }, { id: 'won', label: 'Levels won' }, 'winPct', 'streak', 'bestStreak'],
      best: 'score', levels: [{ id: 'chain', label: 'Best chain' }],
      sums: [{ key: 'stars', label: 'Stars won' }, { key: 'daily', label: 'Daily wins' }, { key: 'zips', label: 'Leftover Zips' }],
      dist: { key: 'stars', max: 3, label: 'Stars' }
    }
  };
  // the level-type files: in the page they load before this file and wait in root.PSTypes; in Node they are required here
  var TYPES = root.PSTypes || (typeof require === 'function' && typeof module === 'object' ? ['./ps-thread.js', './ps-needle.js', './ps-indigo.js'].map(function (p) { return require(p); }) : []);
  TYPES.forEach(function (t) { t(E, HK); });
  if (typeof module === 'object' && module.exports) module.exports = E;
  else root.PipSwap = E;
})(typeof window !== 'undefined' ? window : this);
