// Pip Parade bot: a fair player. Looks every 0.5 s. Blocks a big attack that is winding up with a guard skill (and keeps
// guard blocks for it while such a foe is out), heals when someone is low, fires 3-chains, uses the biggest chain when the
// lane is full, the charm when full. Returns { tap: i } | { charm: 1 } | null.
// bot.pick(open, stage, PQ, lv) picks a party and 1 skill each for a stage. Also loaded in the browser test (window.PQBot).
(function (root) {
  'use strict';
  function bot(S, PQ) {
    if (S.phase !== 'fight') return null;
    var g = PQ.groups(S.lane), up = PQ.up(S), foes = PQ.live(S);
    var sk = function (c) { return PQ.skillOf(S, c); };
    var guard = function (x) { return !!sk(x.c).guard; };
    var heals = function (x) { return x.c === 'brew' && !sk('brew').guard; };
    var winding = foes.some(function (f) { return f.wind > 0 && !f.blk; });
    var bigOut = foes.some(function (f) { return PQ.FOES[f.kind].big; });
    if (winding) {
      var ans = g.filter(guard).sort(function (a, b) { return b.n - a.n; })[0];
      if (ans) return { tap: ans.at };
    }
    if (S.meter >= PQ.METER) return { charm: 1 };
    if (!g.length) return null;
    var hurt = function (f) { return up.some(function (h) { return h.hp < h.max * f; }); };
    var low = hurt(0.4), fallen = S.heroes.some(function (h) { return h.down; });
    var brew = g.filter(heals).sort(function (a, b) { return b.n - a.n; })[0];
    if (low && brew && (sk('brew').name !== 'Brew Up' || brew.n === 3 || hurt(0.25))) return { tap: brew.at };
    if (fallen && brew && brew.n === 3) return { tap: brew.at };
    var keep = function (x) { return bigOut && guard(x); }; // hold guard blocks for the next wind-up
    var three = g.filter(function (x) { return x.n === 3 && !keep(x) && (!heals(x) || hurt(0.8)); });
    if (three.length) return { tap: three[0].at };
    if (S.lane.length >= PQ.LANE) {
      var best = g.filter(function (x) { return !keep(x) && (!heals(x) || (hurt(1) && !fallen)); }).sort(function (a, b) { return b.n - a.n; })[0] ||
        g.filter(function (x) { return !keep(x); })[0] || g[0];
      return { tap: best.at };
    }
    return null;
  }
  // A party and skills for a stage: a front hero with a guard skill when the stage has big attacks, Brew with Sip,
  // and a hitter: one-target for the boss, many-foe otherwise. Skills not open yet fall back to skill 1.
  bot.pick = function (open, stage, PQ, lv) {
    var st = PQ.STAGES[stage], boss = st.waves.some(function (w) { return w.indexOf('king') >= 0; });
    var big = st.waves.some(function (w) { return w.some(function (k) { return PQ.FOES[k].big; }); });
    var has = function (id) { return open.indexOf(id) >= 0; };
    var party = [], sk = {};
    var add = function (id, k) { if (party.length < 3 && has(id) && party.indexOf(id) < 0) { party.push(id); sk[id] = PQ.skillOpen((lv && lv[id]) || 1, k) ? k : 0; return true; } return false; };
    if (boss) add('pip', 1) || add('tuff', 1); else add('tuff', big ? 1 : 0) || add('pip', big ? 1 : 0);
    add('brew', 0);
    if (boss) add('nip', 2) || add('peg', 0) || add('zap', 1) || add('pip', 0);
    else add('peg', 2) || add('zap', 0) || add('pip', 0) || add('nip', 0);
    open.forEach(function (id) { add(id, 0); });
    return { party: party, sk: sk };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = bot; else root.PQBot = bot;
})(this);
