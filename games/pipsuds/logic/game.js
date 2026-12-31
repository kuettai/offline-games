// Pip Suds rules. Pure logic (no DOM): make a level or an Endless board, shoot, pop, drop, bring the ceiling down,
// win and lose, score and stars. Loaded after logic/grid.js, logic/shot.js and data/levels.js.
(function (root) {
  'use strict';
  var req = typeof require === 'function';
  var G = root.SudsGrid || (req ? require('./grid.js') : null);
  var S = root.SudsShot || (req ? require('./shot.js') : null);
  var D = root.SudsLevels || (req ? require('../data/levels.js') : null);
  var P = { Grid: G, Shot: S, Data: D, COLOURS: 6, POP: 10, DROP: 20, BIG: 50, BIGN: 5, CLEAR: 200 };

  // mulberry32 on a saved integer, so a saved game goes on with the same bubbles.
  function rnd(st) {
    st.rs = (st.rs + 0x6d2b79f5) >>> 0;
    var t = st.rs;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  P.rnd = rnd;
  P.levelCount = function () { return D.LEVELS.length; };
  P.level = function (n) { return D.LEVELS[Math.max(1, Math.min(D.LEVELS.length, n)) - 1]; };
  P.band = function (n) { for (var i = 0; i < D.BANDS.length; i++) if (n >= D.BANDS[i].from && n <= D.BANDS[i].to) return D.BANDS[i]; return D.BANDS[D.BANDS.length - 1]; };

  function keep(pat, g, r, c, rows, rr) {
    var x = G.cx(g, r, c);
    if (pat === 'pyramid') return Math.abs(x - G.FIELD / 2) <= G.FIELD / 2 - r * 0.9;
    if (pat === 'zig') return !(r % 2 === 1 && (c === 0 || c === G.width(g, r) - 1)) && !(r === rows - 1 && c % 3 === 1);
    if (pat === 'gap') return r < 2 || rr() > 0.2;
    if (pat === 'wide') return r < rows - 2 || c < 2 || c > G.width(g, r) - 3;
    return true;
  }
  // Fill rows 0..rows-1 with a pattern; clump = chance to copy a filled neighbour (left or above).
  function fill(st, g, rows, cols, pat, clump) {
    var rr = function () { return rnd(st); };
    for (var r = 0; r < rows; r++) {
      G.ensure(g, r);
      for (var c = 0; c < G.width(g, r); c++) {
        if (!keep(pat, g, r, c, rows, rr)) continue;
        var v;
        if (pat === 'stripes') v = Math.floor(G.cx(g, r, c) / (G.FIELD / cols)) % cols;
        else {
          var nb = G.neighbours(g, r, c).filter(function (n) { return (n[0] < r || (n[0] === r && n[1] < c)) && G.get(g, n[0], n[1]) >= 0; });
          var from = nb.length && rr() < clump ? nb[0 | (rr() * nb.length)] : null;
          v = from ? G.get(g, from[0], from[1]) : 0 | (rr() * cols);
        }
        if (pat === 'stripes' && rr() > clump + 0.2) v = 0 | (rr() * cols);
        G.set(g, r, c, v);
      }
    }
    G.floating(g).forEach(function (p) { g.rows[p[0]][p[1]] = -1; });
    G.trim(g);
  }

  // A colour for the hand: one still on the board (any colour of the mode when the board is empty).
  function pick(st) {
    var on = G.colours(st.g);
    if (!on.length) { on = []; for (var i = 0; i < st.cols; i++) on.push(i); }
    return on[0 | (rnd(st) * on.length)];
  }
  function refreshHand(st) {
    var on = G.colours(st.g);
    if (!on.length) return;
    if (on.indexOf(st.cur) < 0) st.cur = pick(st);
    if (on.indexOf(st.next) < 0) st.next = pick(st);
  }

  // opts: { mode: 'levels' | 'endless', level: 1.., seed: board seed, hand: hand seed }
  P.start = function (opts) {
    opts = opts || {};
    var endless = opts.mode === 'endless', n = endless ? 0 : Math.max(1, Math.min(D.LEVELS.length, opts.level || 1));
    var spec = endless ? D.ENDLESS : P.level(n);
    var st = { v: 1, mode: endless ? 'endless' : 'levels', level: n, cols: spec.cols, k: spec.k, left: spec.k,
      shots: 0, score: 0, pops: 0, drops: 0, bestDrop: 0, swaps: 0, over: null, ceil: 0,
      seed: (opts.seed == null ? n * 7919 + 13 : opts.seed) >>> 0, rs: 0, g: G.make(0) };
    st.rs = st.seed;
    fill(st, st.g, spec.rows, spec.cols, spec.pat || 'full', spec.clump);
    st.start = G.count(st.g);
    st.par = Math.max(4, Math.ceil(st.start / 2.4));   // shots for 3 stars
    st.rs = (opts.hand == null ? st.seed ^ 0x5bd1e995 : opts.hand) >>> 0;
    st.cur = pick(st); st.next = pick(st);
    return st;
  };

  P.swap = function (st) {
    if (st.over) return false;
    var t = st.cur; st.cur = st.next; st.next = t; st.swaps++;
    return true;
  };

  function endlessRow(st) {
    var row = [], w = (st.g.par ^ 1) & 1 ? G.W - 1 : G.W;  // the new row 0, once the shift flips
    for (var c = 0; c < w; c++) {
      var v = 0 | (rnd(st) * st.cols);
      if (c > 0 && rnd(st) < D.ENDLESS.clump) v = row[c - 1];
      row.push(v);
    }
    G.pushTop(st.g, row);
  }

  // Shoot the current bubble at deg degrees (90 = straight up). Returns what happened, for the screen:
  // { shot, r, c, colour, popped: [[r,c,col]], dropped: [[r,c,col]], gain, big, ceil: 'drop' | 'row' | null, over }.
  P.shoot = function (st, deg) {
    if (st.over) return null;
    var g = st.g, shot = S.trace(g, deg), col = st.cur;
    G.set(g, shot.r, shot.c, col);
    st.shots++;
    var ev = { shot: shot, r: shot.r, c: shot.c, colour: col, popped: [], dropped: [], gain: 0, big: false, ceil: null, over: null };
    var grp = G.group(g, shot.r, shot.c);
    if (grp.length >= 3) {
      grp.forEach(function (p) { ev.popped.push([p[0], p[1], col]); g.rows[p[0]][p[1]] = -1; });
      ev.dropped = G.floating(g);
      ev.dropped.forEach(function (p) { g.rows[p[0]][p[1]] = -1; });
      ev.gain = ev.popped.length * P.POP + ev.dropped.length * P.DROP;
      if (ev.dropped.length >= P.BIGN) { ev.big = true; ev.gain += P.BIG; }
      st.pops += ev.popped.length; st.drops += ev.dropped.length;
      st.bestDrop = Math.max(st.bestDrop, ev.dropped.length);
      G.trim(g);
    } else if (--st.left <= 0) {
      st.left = st.k;
      if (st.mode === 'endless') { endlessRow(st); ev.ceil = 'row'; } else { g.drop++; st.ceil++; ev.ceil = 'drop'; }
    }
    st.score += ev.gain;
    if (st.mode === 'endless') {
      D.ENDLESS.more.forEach(function (m) { if (st.score >= m[0] && st.cols < m[1]) st.cols = m[1]; });
      if (!G.count(g)) { endlessRow(st); endlessRow(st); endlessRow(st); ev.ceil = 'row'; }
    }
    if (st.mode === 'levels' && !G.count(g)) { st.over = 'win'; st.score += P.CLEAR; ev.gain += P.CLEAR; }
    else if (G.over(g)) st.over = 'lose';
    ev.over = st.over;
    st.cur = st.next; st.next = pick(st);
    refreshHand(st);
    return ev;
  };

  // Stars for a cleared level: 3 at par shots or fewer, 2 up to 1.5 x par, else 1.
  P.stars = function (st) {
    if (st.over !== 'win') return 0;
    return st.shots <= st.par ? 3 : st.shots <= Math.ceil(st.par * 1.5) ? 2 : 1;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipSuds = P;
})(typeof window !== 'undefined' ? window : globalThis);
