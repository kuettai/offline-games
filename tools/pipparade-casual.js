// Pip Parade casual bot (v1.187.0, not shipped): a first-time player for balance sims (tools/pipparade-casual-sim.js).
// Looks once a second (0.7-1.3 s), sees a wind-up only 65% of the time, keeps no guard blocks back, taps a 3-chain when it
// sees one, else taps something about a third of the looks (impatient), heals late, forgets the charm half the time,
// does not know the lid-off umbrella rule, and 10% of taps land on the next group (a slip of the thumb).
// casual(S, PQ, mem) -> { tap: i } | { charm: 1 } | null. mem: a per-run object (what it has noticed).
(function (root) {
  'use strict';
  function r(S) { S._c = (S._c * 1103515245 + 12345) & 0x7fffffff; return S._c / 0x7fffffff; } // own rng: keeps the game's rng clean
  function casual(S, PQ, mem) {
    if (S.phase !== 'fight') return null;
    if (S._c == null) S._c = (S.seed ^ 0x5bd1e995) & 0x7fffffff;
    var all = PQ.groups(S.lane), g = all.filter(function (x) { return PQ.special(x.c) || !PQ.hero(S, x.c).daze; });
    var up = PQ.up(S), foes = PQ.live(S), sk = function (c) { return PQ.skillOf(S, c); };
    var pickSlip = function (x) { if (r(S) < 0.1 && g.length > 1) { var i = g.indexOf(x), j = i + (r(S) < 0.5 ? -1 : 1); if (j < 0) j = 1; if (j >= g.length) j = g.length - 2; return { tap: g[j].at }; } return { tap: x.at }; };
    // a wind-up: noticed once per wind-up with 65%
    foes.forEach(function (f) { if (f.wind > 0 && !f.blk && mem[f.uid + ':' + f.big] == null) mem[f.uid + ':' + f.big] = r(S) < 0.65; });
    var seen = foes.some(function (f) { return f.wind > 0 && !f.blk && mem[f.uid + ':' + f.big]; });
    var plain = g.filter(function (x) { return !PQ.special(x.c); });
    if (seen) { var gd = plain.filter(function (x) { return sk(x.c).guard; })[0]; if (gd) return pickSlip(gd); }
    if (S.meter >= PQ.METER && r(S) < 0.5) return { charm: 1 };
    var gold = g.filter(function (x) { return PQ.isGold(x.c); })[0];
    if (gold && PQ.canUlt(S, gold.c.slice(1)) && r(S) < 0.6) return { tap: gold.at };
    var silver = g.filter(function (x) { return PQ.isSilver(x.c); })[0]; // v1.190.0 a silver Trick block: tapped when seen, most of the time
    if (silver && r(S) < 0.6) return { tap: silver.at };
    if (!plain.length) return null;
    var low = up.some(function (h) { return h.hp < h.max * 0.3; });
    var brew = plain.filter(function (x) { return x.c === 'brew' && !sk('brew').guard; })[0];
    if (low && brew && r(S) < 0.7) return pickSlip(brew);
    var three = plain.filter(function (x) { return x.n === 3; })[0];
    if (three) return pickSlip(three);
    if (S.lane.length >= PQ.LANE || r(S) < 0.33) { var any = plain.slice().sort(function (a, b) { return b.n - a.n; })[r(S) < 0.6 ? 0 : Math.floor(r(S) * plain.length)]; return pickSlip(any); }
    return null;
  }
  casual.look = function (S) { if (S._c == null) S._c = (S.seed ^ 0x5bd1e995) & 0x7fffffff; return 0.7 + r(S) * 0.6; };
  if (typeof module !== 'undefined' && module.exports) module.exports = casual; else root.PQCasual = casual;
})(this);
