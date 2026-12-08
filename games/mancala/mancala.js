// Mancala rules, no DOM. A two-row sowing game (the old public-domain mancala family, Kalah-style).
// Board: 14 slots, anticlockwise as Player 1 sees it:
//   0-5   Player 1's pits, bottom row, left to right
//   6     Player 1's store (right end)
//   7-12  Player 2's pits, top row, right to left
//   13    Player 2's store (left end)
// The pit across from pit i is 12 - i.
//
// A move picks a pit on your side with seeds. All its seeds are sown one a slot, anticlockwise,
// into your own store too but never the other player's store. 13 seeds go all the way round
// and the last one lands back in the picked pit.
//   - Last seed in your own store: you go again.
//   - Last seed in one of YOUR pits that was empty, and the pit across has seeds: both go to your store.
//     (Across empty: nothing is taken, the seed stays.)
//   - When either row is empty after a move, the game ends: each player's seeds left in their row go to
//     their own store. Most seeds in a store wins; equal is a draw.
// State is plain JSON (saved by the UI as the list of moves, used by the tests).
(function (root) {
  'use strict';
  var STORE = { 1: 6, 2: 13 };

  function create(opt) {
    var n = opt && opt.seeds > 0 ? opt.seeds : 4, b = [];
    for (var i = 0; i < 14; i++) b.push(i === 6 || i === 13 ? 0 : n);
    return { seeds: n, b: b, turn: 1, moves: [], result: null };
  }
  function other(p) { return p === 1 ? 2 : 1; }
  function owner(i) { return i < 6 ? 1 : i > 6 && i < 13 ? 2 : 0; }
  function across(i) { return 12 - i; }
  function side(p) { return p === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]; }
  function legal(st) {
    if (st.result) return [];
    return side(st.turn).filter(function (i) { return st.b[i] > 0; });
  }
  function rowSum(b, p) { return side(p).reduce(function (s, i) { return s + b[i]; }, 0); }

  // Sow pit i for the player to move. Returns what happened, for the UI's animation, or null.
  //   { p, pit, n, path: [slots a seed fell in, in order], last, extra, cap: { at, from, n } | null, sweep: { 1: n, 2: n } | null }
  function move(st, i) {
    if (st.result || owner(i) !== st.turn || !(st.b[i] > 0)) return null;
    var p = st.turn, b = st.b, n = b[i], at = i, path = [];
    b[i] = 0;
    while (n > 0) {
      at = (at + 1) % 14;
      if (at === STORE[other(p)]) continue;
      b[at]++; n--; path.push(at);
    }
    var m = { p: p, pit: i, n: path.length, path: path, last: at, extra: at === STORE[p], cap: null, sweep: null };
    if (owner(at) === p && b[at] === 1 && b[across(at)] > 0) {
      m.cap = { at: at, from: across(at), n: b[across(at)] + 1 };
      b[STORE[p]] += m.cap.n;
      b[at] = 0; b[across(at)] = 0;
    }
    st.moves.push(i);
    if (rowSum(b, 1) === 0 || rowSum(b, 2) === 0) {
      m.sweep = { 1: rowSum(b, 1), 2: rowSum(b, 2) };
      [1, 2].forEach(function (q) { side(q).forEach(function (k) { b[STORE[q]] += b[k]; b[k] = 0; }); });
      var d = b[6] - b[13];
      st.result = { winner: d > 0 ? 1 : d < 0 ? 2 : 0, score: { 1: b[6], 2: b[13] }, reason: 'empty' };
    } else if (!m.extra) st.turn = other(p);
    m.extra = m.extra && !st.result;
    return m;
  }
  function replay(list, opt) {
    var st = create(opt);
    for (var k = 0; k < list.length; k++) if (!move(st, list[k])) break;
    return st;
  }
  function clone(st) { return { seeds: st.seeds, b: st.b.slice(), turn: st.turn, moves: st.moves.slice(), result: st.result }; }
  function undo(st, steps) {
    var k = Math.min(steps || 1, st.moves.length);
    if (!k) return false;
    var r = replay(st.moves.slice(0, st.moves.length - k), { seeds: st.seeds });
    for (var f in r) st[f] = r[f];
    return true;
  }
  function resign(st, p) { if (!st.result) st.result = { winner: other(p), score: { 1: st.b[6], 2: st.b[13] }, reason: 'resign' }; }

  // ---- computer ----
  // Easy: a random pit, but half the time it takes the move that puts the most seeds in its store now
  // (an extra turn counts as one seed). Hard: minimax with alpha-beta, DEPTH moves ahead (an extra
  // turn is another move by the same side), scored by store difference; ties go to the pit nearest the store.
  var DEPTH = 7;
  function gain(st, i) {
    var s = clone(st), p = s.turn, before = s.b[STORE[p]], m = move(s, i);
    return s.b[STORE[p]] - before + (m.extra ? 1 : 0);
  }
  function search(st, depth, a, bt, me) {
    if (st.result) return (st.b[STORE[me]] - st.b[STORE[other(me)]]) * 100;
    if (depth === 0) return st.b[STORE[me]] - st.b[STORE[other(me)]];
    var ls = legal(st), max = st.turn === me, best = max ? -Infinity : Infinity;
    for (var k = ls.length - 1; k >= 0; k--) {  // the pit nearest the store first: better cut-offs
      var s = clone(st);
      move(s, ls[k]);
      var v = search(s, depth - 1, a, bt, me);
      if (max) { if (v > best) best = v; if (best > a) a = best; }
      else { if (v < best) best = v; if (best < bt) bt = best; }
      if (a >= bt) break;
    }
    return best;
  }
  function ai(st, level, rnd) {
    rnd = rnd || Math.random;
    var ls = legal(st);
    if (!ls.length) return -1;
    if (level !== 'hard') {
      if (rnd() < 0.5) return ls[Math.floor(rnd() * ls.length)];
      var g = ls.map(function (i) { return gain(st, i); }), top = Math.max.apply(null, g);
      var tops = ls.filter(function (i, k) { return g[k] === top; });
      return tops[Math.floor(rnd() * tops.length)];
    }
    var me = st.turn, best = -Infinity, pick = ls[ls.length - 1];
    for (var k = ls.length - 1; k >= 0; k--) {
      var s = clone(st);
      move(s, ls[k]);
      var v = search(s, DEPTH - 1, -Infinity, Infinity, me);
      if (v > best) { best = v; pick = ls[k]; }
    }
    return pick;
  }

  var Mancala = {
    STORE: STORE, DEPTH: DEPTH, create: create, other: other, owner: owner, across: across, side: side,
    legal: legal, move: move, replay: replay, clone: clone, undo: undo, resign: resign, ai: ai
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Mancala;
  else root.Mancala = Mancala;
})(typeof window !== 'undefined' ? window : globalThis);
