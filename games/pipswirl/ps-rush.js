// Pip Swirl Swirl Rush: an opt-in mode (camp: Swirl Rush Off / On / No clock; Off by default, and then nothing
// in a fight changes). With it on, each turn's combos past 3 fill a meter; when it is full you may start a Rush
// before a drag: tap groups of 3+ touching orbs of one kind to pop them (no drag). Each pop adds 2% to your next
// drag's hits, up to +40%. On: 8 seconds, the clock starts at your first tap. No clock: 6 taps, as slow as you like
// (picked for you with reduced motion). Twice a fight. Pure logic, no DOM. Browser: window.PSRush (load after
// pipswirl.js). Node: module.exports. The engine calls onTurn and reads st.rushX (once, then it ends).
(function (root) {
  'use strict';
  var PS = typeof module !== 'undefined' && module.exports ? require('./pipswirl.js') : root.PipSwirl;
  // Tuned with the bots (tools/pipswirl-sim.js RUSH=on|calm): the design's 2% a pop and a meter of 8 changed nothing.
  var MAX = 6, USES = 2, PER = 0.05, CAP = 0.5, SECS = 8, TAPS = 6, MODES = ['off', 'on', 'calm'];
  function on(st) { return !!st && (st.rushOn === 'on' || st.rushOn === 'calm'); }
  // After a turn: combos past 3 fill the meter (while uses are left).
  function onTurn(st, combos) {
    if (!on(st) || (st.rushUsed || 0) >= USES) return;
    st.rushM = Math.min(MAX, (st.rushM || 0) + Math.max(0, combos - 3));
  }
  function ready(st) { return on(st) && !st.over && !st.rushing && (st.rushM || 0) >= MAX && (st.rushUsed || 0) < USES; }
  function start(st) {
    if (!ready(st)) return null;
    st.rushM = 0; st.rushUsed = (st.rushUsed || 0) + 1;
    st.rushing = { pops: 0, taps: st.rushOn === 'calm' ? TAPS : 0, secs: st.rushOn === 'calm' ? 0 : SECS };
    return st.rushing;
  }
  // Groups: 4-way touching orbs of one kind (not Stone, hedges or hidden orbs), 3 or more. Returns [[cells]].
  function groups(b) {
    var seen = [], out = [], w = b.w, n = b.w * b.h;
    for (var i = 0; i < n; i++) {
      var k = b.c[i]; if (seen[i] || !PS.live(k) || b.f[i] === 1) continue;
      var g = [], stack = [i]; seen[i] = 1;
      while (stack.length) {
        var j = stack.pop(), r = (j / w) | 0, c = j % w; g.push(j);
        [r > 0 ? j - w : -1, r < b.h - 1 ? j + w : -1, c > 0 ? j - 1 : -1, c < w - 1 ? j + 1 : -1].forEach(function (q) {
          if (q >= 0 && !seen[q] && b.c[q] === k && b.f[q] !== 1) { seen[q] = 1; stack.push(q); }
        });
      }
      if (g.length >= 3) out.push(g.sort(function (a, z) { return a - z; }));
    }
    return out;
  }
  function groupAt(b, i) { var gs = groups(b); for (var q = 0; q < gs.length; q++) if (gs[q].indexOf(i) >= 0) return gs[q]; return null; }
  // Pop the group under cell i: its orbs go, the ones above fall, new ones drop in (never a ready line).
  // Returns { cells, falls, adds } or null (no group there, or no taps left).
  function pop(st, i) {
    var R = st.rushing; if (!R) return null;
    if (st.rushOn === 'calm' && R.taps <= 0) return null;
    var b = st.b, g = groupAt(b, i); if (!g) return null;
    var gl = PS.gl(b), falls = [], adds = [];
    g.forEach(function (j) { b.c[j] = null; b.f[j] = 0; gl[j] = 0; });
    for (var c = 0; c < b.w; c++) {
      var wr = b.h - 1;
      for (var r = b.h - 1; r >= 0; r--) {
        var j = r * b.w + c; if (b.c[j] === '#') { wr = r - 1; continue; }
        if (b.c[j] != null) { if (wr !== r) { var to = wr * b.w + c; b.c[to] = b.c[j]; b.f[to] = b.f[j]; gl[to] = gl[j]; b.c[j] = null; b.f[j] = 0; gl[j] = 0; falls.push({ from: j, to: to }); } wr--; }
      }
    }
    for (var q = 0; q < b.c.length; q++) if (b.c[q] == null) {
      var opts = st.kinds.filter(function (k) { b.c[q] = k; var bad = lineAt(b, q, k); b.c[q] = null; return !bad; });
      b.c[q] = (opts.length ? opts : st.kinds)[(PS.rnd(st) * (opts.length || st.kinds.length)) | 0]; b.f[q] = 0; adds.push({ i: q, k: b.c[q] });
    }
    R.pops++; if (st.rushOn === 'calm') R.taps--;
    return { cells: g, falls: falls, adds: adds };
  }
  function lineAt(b, i, k) {
    var r = (i / b.w) | 0, c = i % b.w, n, a;
    n = 1; for (a = c - 1; a >= 0 && b.c[r * b.w + a] === k; a--) n++; for (a = c + 1; a < b.w && b.c[r * b.w + a] === k; a++) n++; if (n >= 3) return true;
    n = 1; for (a = r - 1; a >= 0 && b.c[a * b.w + c] === k; a--) n++; for (a = r + 1; a < b.h && b.c[a * b.w + c] === k; a++) n++; return n >= 3;
  }
  // The Rush ends (time, taps, or the player): the bonus waits for the next drag. Returns the bonus (0.12 = +12%).
  function end(st) {
    var R = st.rushing; if (!R) return 0;
    var x = Math.min(CAP, R.pops * PER); st.rushing = null;
    if (x > 0) st.rushX = 1 + x;
    return x;
  }
  function bonus(pops) { return Math.min(CAP, pops * PER); }
  var api = { MAX: MAX, USES: USES, PER: PER, CAP: CAP, SECS: SECS, TAPS: TAPS, MODES: MODES, on: on, onTurn: onTurn, ready: ready, start: start,
    groups: groups, groupAt: groupAt, pop: pop, end: end, bonus: bonus };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSRush = api;
})(this);
