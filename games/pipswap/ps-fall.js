// Pip Swap refill (v1.184.0): how buttons fall and new ones drop in after a clear. Rules only, no drawing; runs in the
// page (before pipswap.js) and in Node. fall(S, spawn) changes S.p and returns the 'fall' event; spawn(S, top) makes
// one new button (pipswap.js: thimbles and bobbins come in at the top only).
(function (root) {
  'use strict';
  var N = 8, EMPTY = -1, NEEDLE = 56;   // v1.193.0: a needle (pipswap.js NEEDLE) stays put and stops falls, like lint
  // v1.198.0: so does a moth (57, ps-moth.js): pipswap.js fixed()
  function solid(S, i) { return S.lint[i] || (S.p[i] >= NEEDLE && S.p[i] < 64); }
  // v1.184.0, the Candy Crush way. New buttons drop in only at a column's top square (a square with no square above
  // it in its column, and not a needle eye's way out). Holes and lint stop a straight fall. A needle eye (S.eyes
  // [from, to]) is a straight fall from 'from' into 'to'. When nothing more falls straight or drops in, a button slides
  // one square down-left or down-right into an empty square (rows top to bottom; the side to try first starts from
  // the move count's parity and swaps after every slide, so neither side is favoured). Repeat until nothing moves.
  // A square no button can reach yet (under a full row of lint) gets a new button in place, so none stays empty.
  // Events: moves [from, to, path] for buttons that were on the board, spawns { i, v, d, top, path } for new ones
  // (path: every square passed, d: how many dropped in at that column before it, plus one).
  function below(S, i) {
    if (i + N < N * N && S.mask[i + N]) return solid(S, i + N) ? -1 : i + N;
    for (var k = 0; k < (S.eyes || []).length; k++) if (S.eyes[k][0] === i) return solid(S, S.eyes[k][1]) ? -1 : S.eyes[k][1];
    return -1;
  }
  function spawners(S) {
    var out = [], to = (S.eyes || []).map(function (e) { return e[1]; });
    for (var c = 0; c < N; c++) for (var r = 0; r < N; r++) if (S.mask[r * N + c]) { if (!solid(S, r * N + c) && to.indexOf(r * N + c) < 0) out.push(r * N + c); break; }
    return out;
  }
  function fall(S, spawn) {
    var ev = { type: 'fall', moves: [], spawns: [] }, i, j, k, r, c, dn = [], tr = [], items = [], tops = spawners(S), cnt = {};
    var side = S.used % 2 ? 1 : -1, any = true, go;
    for (i = 0; i < N * N; i++) { dn.push(S.mask[i] && !solid(S, i) ? below(S, i) : -1); tr.push(-1); }
    for (i = 0; i < N * N; i++) if (S.mask[i] && S.p[i] >= 0) { tr[i] = items.length; items.push({ from: i, path: [i] }); }
    var step = function (a, b) { S.p[b] = S.p[a]; S.p[a] = EMPTY; tr[b] = tr[a]; tr[a] = -1; items[tr[b]].path.push(b); };
    for (var guard = 0; any && guard < 400; guard++) {
      any = false;
      // straight down (and through eyes), lowest first, until nothing falls
      for (go = true; go;) {
        go = false;
        for (r = N - 1; r >= 0; r--) for (c = 0; c < N; c++) {
          i = r * N + c; j = dn[i];
          if (j >= 0 && S.p[i] >= 0 && S.p[j] === EMPTY) { step(i, j); go = any = true; }
        }
        tops.forEach(function (t) {
          if (S.p[t] !== EMPTY) return;
          cnt[t] = (cnt[t] || 0) + 1;
          S.p[t] = spawn(S, true); tr[t] = items.length; items.push({ from: -1, path: [t], v: S.p[t], d: cnt[t], top: true });
          go = any = true;
        });
      }
      // one round of slides: an empty square takes a button from up-left or up-right
      for (r = 1; r < N && !any; r++) for (k = 0; k < N; k++) {
        c = side < 0 ? k : N - 1 - k; i = r * N + c;
        if (!S.mask[i] || S.lint[i] || S.p[i] !== EMPTY) continue;
        for (var t2 = 0; t2 < 2; t2++) {
          var cc = c + (t2 ? -side : side), d = (r - 1) * N + cc;
          if (cc < 0 || cc >= N || !S.mask[d] || solid(S, d) || S.p[d] < 0) continue;
          step(d, i); side = -side; any = true; break;
        }
      }
    }
    // squares nothing can reach yet: a new button in place
    for (i = 0; i < N * N; i++) if (S.mask[i] && !S.lint[i] && S.p[i] === EMPTY) { S.p[i] = spawn(S, false); tr[i] = items.length; items.push({ from: -1, path: [i], v: S.p[i], d: 1, top: false }); }
    items.forEach(function (it) {
      var to = it.path[it.path.length - 1];
      if (it.from < 0) ev.spawns.push({ i: to, v: it.v, d: it.d, top: it.top, path: it.path });
      else if (to !== it.from) ev.moves.push([it.from, to, it.path]);
    });
    return ev;
  }
  var F = { fall: fall, below: below, spawners: spawners };
  if (typeof module === 'object' && module.exports) module.exports = F;
  else root.PSFall = F;
})(typeof window !== 'undefined' ? window : this);
