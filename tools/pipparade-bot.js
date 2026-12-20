// Pip Parade bot: a fair player. Looks every 0.5 s. Heals when someone is low, fires 3-chains,
// uses the biggest chain when the lane is full, the charm when full. Returns { tap: i } | { charm: 1 } | null.
// Also loaded in the browser test (window.PQBot).
(function (root) {
  'use strict';
  function bot(S, PQ) {
    if (S.phase !== 'fight') return null;
    if (S.meter >= PQ.METER) return { charm: 1 };
    var g = PQ.groups(S.lane), up = PQ.up(S);
    if (!g.length) return null;
    var hurt = function (f) { return up.some(function (h) { return h.hp < h.max * f; }); };
    var low = hurt(0.4), fallen = S.heroes.some(function (h) { return h.down; });
    var brew = g.filter(function (x) { return x.c === 'brew'; }).sort(function (a, b) { return b.n - a.n; })[0];
    if (low && brew) return { tap: brew.at };
    var pip = PQ.hero(S, 'pip'), guard = g.filter(function (x) { return x.c === 'pip' && x.n >= 2; })[0];
    if (guard && !pip.down && pip.hp < pip.max * 0.5 && !pip.sh) return { tap: guard.at };
    if (fallen && brew && brew.n === 3) return { tap: brew.at };
    var three = g.filter(function (x) { return x.n === 3 && (x.c !== 'brew' || hurt(0.8)); });
    if (three.length) return { tap: three[0].at };
    if (S.lane.length >= PQ.LANE) {
      var best = g.filter(function (x) { return x.c !== 'brew' || (hurt(1) && !fallen); }).sort(function (a, b) { return b.n - a.n; })[0] || g[0];
      return { tap: best.at };
    }
    return null;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = bot; else root.PQBot = bot;
})(this);
