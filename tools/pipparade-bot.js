// Pip Parade bot: a fair player. Looks every 0.5 s. Blocks a big attack that is winding up with a guard skill (and keeps
// guard blocks for it while such a foe is out), fires the Captain's gold block when it answers something, heals when someone
// is low, fires 3-chains, uses the biggest chain when the lane is full, the charm when full. Returns { tap: i } | { charm: 1 } | null.
// bot.pick(open, stage, PQ, lv) picks a party and 1 skill each for a stage. Also loaded in the browser test (window.PQBot).
(function (root) {
  'use strict';
  function bot(S, PQ) {
    if (S.phase !== 'fight') return null;
    var all = PQ.groups(S.lane), gold = all.filter(function (x) { return PQ.isGold(x.c); })[0];
    var g = all.filter(function (x) { return !PQ.special(x.c) && !PQ.hero(S, x.c).daze; }), up = PQ.up(S), foes = PQ.live(S);
    // v1.190.0 Tricks: a silver block is the hero's 3-chain for free: fire it, but keep a guard skill's one for a wind-up
    var silver = all.filter(function (x) { if (!PQ.isSilver(x.c)) return false; var h = PQ.hero(S, x.c.slice(1)); return h && !h.down && !h.daze; });
    var sk = function (c) { return PQ.skillOf(S, c); };
    var guard = function (x) { return !!sk(x.c).guard; };
    var heals = function (x) { return x.c === 'brew' && !sk('brew').guard; };
    var winding = foes.some(function (f) { return f.wind > 0 && !f.blk; });
    var bigOut = foes.some(function (f) { return PQ.FOES[f.kind].big; }), umbOut = foes.some(function (f) { return PQ.FOES[f.kind].big && PQ.FOES[f.kind].big.umb; });
    if (winding) {
      var sg = silver.filter(function (x) { return PQ.skillOf(S, x.c.slice(1)).guard; })[0]; if (sg) return { tap: sg.at };
      var ans = g.filter(guard).sort(function (a, b) { return b.n - a.n; })[0];
      if (ans) return { tap: ans.at };
    }
    if (gold && PQ.canUlt(S, gold.c.slice(1)) && useGold(S, PQ, gold.c.slice(1), foes, up, winding)) return { tap: gold.at };
    if (S.meter >= PQ.METER) return { charm: 1 };
    var sv = silver.filter(function (x) { return !(PQ.skillOf(S, x.c.slice(1)).guard && bigOut) && (x.c !== '~brew' || up.some(function (h) { return h.hp < h.max * 0.8; })); })[0];
    if (sv && foes.length) return { tap: sv.at };
    if (!g.length) return null;
    // v1.175.0: an open umbrella: a lid-off 3-chain closes it. Statuses: a Brew skill that cleans.
    var umb = foes.some(function (f) { return f.umb > 0; });
    var crack = g.filter(function (x) { return x.n === 3 && sk(x.c).lid; })[0];
    if (umb && crack) return { tap: crack.at };
    var dirty = up.filter(function (h) { return h.burn + h.grime >= 2 || h.wet > 1.5 || h.daze > 1; }).length;
    var cl = g.filter(function (x) { if (x.c !== 'brew') return false; var q = sk('brew'); return q.name === 'Brew Up' || q.name === 'Sip' || (q.name === 'Bubble' && x.n === 3); }).sort(function (a, b) { return b.n - a.n; })[0];
    if (cl && dirty >= (sk('brew').name === 'Sip' && cl.n < 3 ? 1 : 2)) return { tap: cl.at };
    var hurt = function (f) { return up.some(function (h) { return h.hp < h.max * f; }); };
    var low = hurt(0.4), fallen = S.heroes.some(function (h) { return h.down; });
    var brew = g.filter(heals).sort(function (a, b) { return b.n - a.n; })[0];
    if (low && brew && (sk('brew').name !== 'Brew Up' || brew.n === 3 || hurt(0.25))) return { tap: brew.at };
    if (fallen && brew && brew.n === 3) return { tap: brew.at };
    var keep = function (x) { return bigOut && guard(x) || (umbOut && x.n < 3 && sk(x.c).lid && !umb); }; // hold guard blocks for the next wind-up

    var three = g.filter(function (x) { return x.n === 3 && !keep(x) && (!heals(x) || hurt(0.8)); });
    if (three.length) return { tap: three[0].at };
    if (S.lane.length >= PQ.LANE) {
      var best = g.filter(function (x) { return !keep(x) && (!heals(x) || (hurt(1) && !fallen)); }).sort(function (a, b) { return b.n - a.n; })[0] ||
        g.filter(function (x) { return !keep(x); })[0] || g[0];
      return { tap: best.at };
    }
    return null;
  }
  // When to fire the Captain's gold block: when it answers something, or when the lane is full.
  function useGold(S, PQ, id, foes, up, winding) {
    if (!foes.length) return false;
    if (S.lane.length >= PQ.LANE) return true;
    var low = up.some(function (h) { return h.hp < h.max * 0.4; }), fallen = S.heroes.some(function (h) { return h.down; });
    var boss = foes.some(function (f) { return PQ.FOES[f.kind].boss; }), hp = foes.reduce(function (a, f) { return a + f.hp; }, 0);
    if (id === 'tuff') return winding;
    if (id === 'pip') return winding && foes[0].wind > 0 || boss || !!foes[0].lid || foes[0].hp > 80;
    if (id === 'nip') return boss || hp > 60;
    if (id === 'peg') return foes.length >= 2 || boss || foes.some(function (f) { return f.lid; });
    if (id === 'zap') return winding || foes.length >= 2 || boss;
    if (id === 'brew') return fallen || low;
    return true;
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
