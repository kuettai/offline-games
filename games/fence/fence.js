// Hem In: rules (no DOM). Our own code. A hex board, 11 x 11 ("odd rows shifted right").
// A runner starts in the middle. You place one fence a turn on an empty hex, then the runner
// takes one step on its shortest way to the edge. Fence it in so it cannot step = win;
// it steps onto an edge hex = lose.
//   Fence.parseCode('h-04213') -> { code: 'H-04213', level: 'hard', seed: 4213, daily: false }
//   Fence.create(code) -> state; Fence.place(st, i) -> { ok, from, to, result }
//   Fence.undo(st) (once a game), Fence.encode(st) / Fence.decode(o) for the save.
// Codes: E- (Easy) or H- (Hard) + 5 digits, Daily E-/H- + yymmdd.
// NEVER change the board draw (stream 1), the tie draw (stream 2 + turn) or the runner rules once
// shipped: the same code must give the same board, and the same taps the same game.
(function (root) {
  'use strict';
  var Run = root.Run || (typeof require === 'function' ? require('../../js/run.js') : null);
  var F = {};
  var N = 11, SIZE = N * N, MID = 5 * N + 5;
  F.N = N; F.SIZE = SIZE; F.MID = MID;
  // Fences drawn at the start, per level. Hard: fewer fences and a smarter runner.
  F.LEVELS = {
    easy: { letter: 'E', name: 'Easy', n: 1, fences: 13 },
    hard: { letter: 'H', name: 'Hard', n: 2, fences: 9 }
  };
  var BY_LETTER = { E: 'easy', H: 'hard' };
  var BIG = 1e9;

  F.rc = function (i) { return [Math.floor(i / N), i % N]; };
  F.isEdge = function (i) { var r = Math.floor(i / N), c = i % N; return r === 0 || c === 0 || r === N - 1 || c === N - 1; };
  // The 6 hexes around i, in a fixed order (left, right, then up and down).
  var NB = [];
  for (var i0 = 0; i0 < SIZE; i0++) {
    var r0 = Math.floor(i0 / N), c0 = i0 % N, o = r0 % 2;  // odd rows sit half a hex to the right
    var d = [[0, -1], [0, 1], [-1, o - 1], [-1, o], [1, o - 1], [1, o]], l = [];
    for (var k = 0; k < 6; k++) {
      var r = r0 + d[k][0], c = c0 + d[k][1];
      if (r >= 0 && r < N && c >= 0 && c < N) l.push(r * N + c);
    }
    NB.push(l);
  }
  F.nb = function (i) { return NB[i]; };

  // ---- codes ----
  F.parseCode = function (s) {
    var m = /^\s*([EH])\s*-?\s*(\d{5}|\d{6})\s*$/i.exec(String(s || ''));
    if (!m) return null;
    var p = Run.parseCode('X', m[2]);  // the same date check as every other game
    if (!p) return null;
    var lv = BY_LETTER[m[1].toUpperCase()];
    return { code: F.LEVELS[lv].letter + '-' + m[2], level: lv, seed: p.seed, daily: p.daily };
  };
  F.dailyCode = function (level, date) { return Run.dailyCode(F.LEVELS[level].letter, date); };
  F.randomCode = function (level, rand) { return Run.randomCode(F.LEVELS[level].letter, rand); };

  // ---- distances: steps from each hex to the nearest edge hex, over open hexes ----
  // fence: array of 0/1. Returns { dist, ways }: ways = number of shortest ways out (capped).
  F.distances = function (fence) {
    var dist = new Array(SIZE), ways = new Array(SIZE), q = [], h = 0, i, j, k;
    for (i = 0; i < SIZE; i++) { dist[i] = BIG; ways[i] = 0; }
    for (i = 0; i < SIZE; i++) if (!fence[i] && F.isEdge(i)) { dist[i] = 0; ways[i] = 1; q.push(i); }
    while (h < q.length) {
      i = q[h++];
      for (k = 0; k < NB[i].length; k++) {
        j = NB[i][k];
        if (fence[j]) continue;
        if (dist[j] === BIG) { dist[j] = dist[i] + 1; q.push(j); }
        if (dist[j] === dist[i] + 1) ways[j] = Math.min(1e6, ways[j] + ways[i]);
      }
    }
    return { dist: dist, ways: ways };
  };
  function openAround(fence, at) { return NB[at].filter(function (j) { return !fence[j]; }); }
  // Size of the open area the runner can reach from `at` (for a runner that is fenced in).
  function area(fence, from, block) {
    var seen = {}, q = [from], h = 0, n = 0;
    seen[from] = 1; seen[block] = 1;
    while (h < q.length) {
      var i = q[h++]; n++;
      NB[i].forEach(function (j) { if (!fence[j] && !seen[j]) { seen[j] = 1; q.push(j); } });
    }
    return n;
  }

  // ---- the runner ----
  // Its step from `at`, or -1 when it cannot step. Easy: any shortest way out. Hard: of the
  // shortest ways, the hex with the most ways out (one fence cannot shut them all).
  // When no way out is left it wanders: Easy anywhere, Hard to the biggest open space.
  // Ties: a seeded draw from (seed, level, turn), so Undo and a replay give the same step.
  // D: F.distances(fence) when the caller has it already.
  F.runnerStep = function (fence, at, level, seed, turn, D) {
    var open = openAround(fence, at);
    if (!open.length) return -1;
    D = D || F.distances(fence);
    var hard = level === 'hard', best = [], bestScore = null;
    var free = open.some(function (j) { return D.dist[j] < BIG; });
    open.forEach(function (j) {
      var s;
      if (free) s = D.dist[j] >= BIG ? [BIG, 0] : [D.dist[j], hard ? -D.ways[j] : 0];
      else s = [0, hard ? -area(fence, j, at) : 0];
      var c = bestScore === null ? -1 : (s[0] - bestScore[0] || s[1] - bestScore[1]);
      if (c < 0) { best = [j]; bestScore = s; } else if (c === 0) best.push(j);
    });
    if (best.length === 1) return best[0];
    var rand = Run.stream(Run.mix(seed, F.LEVELS[level].n, 2, turn))();
    return best[Math.floor(rand * best.length)];
  };

  // ---- a board ----
  // Draws `fences` hexes from stream 1, again until it is fair: the middle has 3+ open sides,
  // the runner has a way out, and the bot (F.botPlay) can fence it in.
  F.board = function (level, seed) {
    var L = F.LEVELS[level];
    for (var tries = 0; tries < 200; tries++) {
      var rand = Run.stream(Run.mix(seed, L.n, 1, tries)), cells = [], i;
      for (i = 0; i < SIZE; i++) if (i !== MID) cells.push(i);
      for (i = 0; i < L.fences; i++) {
        var j = i + Math.floor(rand() * (cells.length - i)), t = cells[i];
        cells[i] = cells[j]; cells[j] = t;
      }
      var start = cells.slice(0, L.fences).sort(function (a, b) { return a - b; });
      var fence = blank(start);
      if (openAround(fence, MID).length < 3) continue;
      if (F.distances(fence).dist[MID] >= BIG) continue;
      var st = make({ code: '', level: level, seed: seed, daily: false }, start);
      if (F.botPlay(st).result === 'win') return { start: start, tries: tries };
    }
    return { start: start, tries: tries };  // shortcut: never seen in 2,000 codes; keeps the last draw
  };
  function blank(start) { var f = new Array(SIZE); for (var i = 0; i < SIZE; i++) f[i] = 0; start.forEach(function (j) { f[j] = 2; }); return f; }
  function make(p, start) {
    return { code: p.code, level: p.level, seed: p.seed, daily: p.daily, start: start.slice(), fence: blank(start),
      runner: MID, moves: [], steps: [MID], result: null, undoUsed: false, prev: null };
  }
  F.create = function (code) {
    var p = typeof code === 'string' ? F.parseCode(code) : code;
    if (!p) return null;
    return make(p, F.board(p.level, p.seed).start);
  };

  F.canPlace = function (st, i) { return !st.result && i >= 0 && i < SIZE && !st.fence[i] && i !== st.runner; };
  // You fence hex i; the runner answers. result: null (going on), 'win' or 'lose'.
  F.place = function (st, i) {
    if (!F.canPlace(st, i)) return { ok: false };
    st.prev = { runner: st.runner, result: st.result };
    st.fence[i] = 1;
    st.moves.push(i);
    var from = st.runner, to = F.runnerStep(st.fence, from, st.level, st.seed, st.moves.length);
    if (to < 0) { st.result = 'win'; st.steps.push(from); return { ok: true, from: from, to: from, result: 'win' }; }
    st.runner = to;
    st.steps.push(to);
    if (F.isEdge(to)) st.result = 'lose';
    return { ok: true, from: from, to: to, result: st.result };
  };
  F.canUndo = function (st) { return !st.undoUsed && !st.result && st.moves.length > 0; };
  // Takes back your last fence and the runner's step. Once a game.
  F.undo = function (st) {
    if (!F.canUndo(st)) return false;
    var i = st.moves.pop();
    st.fence[i] = 0;
    st.steps.pop();
    st.runner = st.steps[st.steps.length - 1];
    st.result = null;
    st.undoUsed = true;
    return true;
  };
  // Steps the runner still needs to get out (Infinity when it is fenced in).
  F.stepsOut = function (st) { var d = F.distances(st.fence).dist[st.runner]; return d >= BIG ? Infinity : d; };

  // ---- save ----
  F.encode = function (st) {
    return { code: st.code, start: st.start, moves: st.moves.slice(), undoUsed: st.undoUsed };
  };
  // Replays the save, so the runner is where the rules put it. null if it does not fit.
  F.decode = function (o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.moves)) return null;
    var p = F.parseCode(o.code);
    if (!p) return null;
    var st = F.create(p);
    if (Array.isArray(o.start) && o.start.join() !== st.start.join()) return null;
    for (var k = 0; k < o.moves.length; k++) if (!F.place(st, o.moves[k]).ok) return null;
    st.undoUsed = !!o.undoUsed;
    return st;
  };

  // ---- a bot (fair-board check and balance tests) ----
  // Each turn it tries every open hex near the runner, lets the runner answer, and keeps the
  // fence that leaves the runner worst off: fenced in (smaller space better), else more steps
  // out, then fewer ways out.
  function value(fence, at, D) {
    if (D.dist[at] >= BIG) return 1e7 - area(fence, at, -1);
    return D.dist[at] * 1e4 - Math.min(9999, D.ways[at]);
  }
  F.botPick = function (st) {
    var best = -1, bestV = -Infinity, D = F.distances(st.fence);
    for (var i = 0; i < SIZE; i++) {
      if (!F.canPlace(st, i)) continue;
      var near = D.dist[i] < BIG && D.dist[i] <= D.dist[st.runner];
      if (!near && D.dist[st.runner] < BIG) continue;
      st.fence[i] = 1;
      var D2 = F.distances(st.fence), v;
      var to = F.runnerStep(st.fence, st.runner, st.level, st.seed, st.moves.length + 1, D2);
      if (to < 0) v = 1e9;
      else if (F.isEdge(to)) v = -1e9;
      else v = value(st.fence, to, D2);
      st.fence[i] = 0;
      if (v > bestV) { bestV = v; best = i; }
    }
    return best;
  };
  F.botPlay = function (st) {
    for (var t = 0; t < SIZE && !st.result; t++) {
      var i = F.botPick(st);
      if (i < 0) break;
      F.place(st, i);
    }
    return { result: st.result, fences: st.moves.length };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = F;
  else root.Fence = F;
})(typeof window !== 'undefined' ? window : globalThis);
