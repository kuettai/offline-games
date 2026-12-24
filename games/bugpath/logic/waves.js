// Bug Path rules, part 3: Restart wave, starting a wave, calling early, the wave queue, packs, themes and tiers. No DOM.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var bps = priv.st;
  var BUGS = priv.BUGS, DATA = priv.DATA, HIDE_BOSS = priv.HIDE_BOSS, HIDE_FROM = priv.HIDE_FROM,
      HP_STEP = priv.HP_STEP, MAPS = priv.MAPS, earn = priv.earn, stats = priv.stats, worldOf = priv.worldOf;
  function elderOn() { return priv.elderOn.apply(this, arguments); }   // in a later part
  function facFill() { return priv.facFill.apply(this, arguments); }   // in a later part
  function honeyPay() { return priv.honeyPay.apply(this, arguments); }   // in a later part
  function oilCan() { return priv.oilCan.apply(this, arguments); }   // in a later part
  function waveGold() { return priv.waveGold.apply(this, arguments); }   // in a later part
  function wavesOf() { return priv.wavesOf.apply(this, arguments); }   // in a later part
  priv.TINTX = TINTX; priv.callEarly = callEarly; priv.canCall = canCall; priv.cloneRun = cloneRun;
  priv.earlyGold = earlyGold; priv.packList = packList; priv.packsOf = packsOf; priv.queueOf = queueOf;
  priv.ridesOf = ridesOf; priv.startWave = startWave; priv.themeAt = themeAt; priv.tierPlan = tierPlan;
  priv.tierUp = tierUp; priv.waveList = waveList; priv.wavePay = wavePay;
  // v1.140.2 Restart wave: a deep copy of a run (taken as Start is pressed). Shared parts stay shared in the copy
  // (each tower's mods is the run's mods), so the engine, which is deterministic, plays the wave the same again.
  function cloneRun(s) {
    var seen = new Map();
    function c(v) {
      if (v === null || typeof v !== 'object') return v;
      if (seen.has(v)) return seen.get(v);
      var o = Array.isArray(v) ? [] : {}; seen.set(v, o);
      for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = c(v[k]);
      return o;
    }
    return c(s);
  }
  function startWave(s) {
    if (s.running || s.over || s.wave >= s.waves) return false;
    s.wave++; s.running = true; s.waveTime = 0; s.outAt = null;
    if (s.lean && s.wave >= s.lean[0] && !s.mkGold) { s.mkGold = 1 - s.lean[1]; s.gAcc = s.gAcc || 0; }   // v1.148.1 a challenge's lean waves: bugs and waves pay lean[1] (earn())
    s.towers.forEach(function (t) { if (t.k === 'factory') facFill(s, t); });   // v1.146.0 every soldier back and healed
    s.towers.forEach(function (t) {
      if (t.fresh && t.k === 'honey' && s.mods && s.mods.honFirst && !t.paid) { var hf = Math.min(s.mods.honFirst, stats(t).hold); t.paid = hf; s.gold += hf; }   // v1.128.0 Head Start (from what it holds)
      t.fresh = false;
    });
    Array.prototype.push.apply(s.queue, queueOf(s, s.wave));
    if (s.mods && s.mods.torCan) oilCan(s);   // v1.144.0 Oil Can
    return true;
  }
  // A held wave's pay: its wave gold, the Saver, Honey Pots, Sugar Cube refills. At the wave's end, or when the next
  // wave is called early (review fix 12: then the board-clear pays only the last wave called).
  function wavePay(s) {
    earn(s, waveGold(s, s.wave)); if (s.mods && s.mods.cSave) earn(s, Math.min(bps.SAVER_MAX, Math.floor(s.gold * s.mods.cSave))); s.gold += honeyPay(s);   // v1.144.0 Saver   // (Lean Purse: not the Honey Pot)   // v1.128.0 + Honey Pot gold
    if (s.mods && s.mods.sugRefill) s.towers.forEach(function (t) { if (t.k === 'sugar') { var mx = stats(t).hp; t.hp = Math.min(mx, t.hp + mx * s.mods.sugRefill); } });
  }
  // Bug Path review fix 12: call the next wave early. Once a wave's last bug is out (s.outAt), the next wave may start
  // while bugs are still on the board: the held wave pays now, plus EARLY_GOLD a second of the EARLY_T s window left
  // (at most EARLY_MAX; Lean Purse and lean waves cut it like other gold). Not on the last wave.
  var EARLY_T = 10, EARLY_GOLD = 1, EARLY_MAX = 10;
  function canCall(s) { return !!(s.running && !s.over && !s.queue.length && s.outAt != null && s.wave < s.waves); }
  function earlyGold(s) { return canCall(s) ? Math.min(EARLY_MAX, Math.max(0, Math.ceil(EARLY_GOLD * (EARLY_T - (s.waveTime - s.outAt)) - 1e-6))) : 0; }
  function callEarly(s) {
    if (!canCall(s)) return false;
    var g = earlyGold(s), t0 = s.waveTime, g0 = s.gold;
    wavePay(s); if (g) earn(s, g);
    s.early = (s.early || 0) + g;   // (sims: the early gold a run got)
    s.earlyN = (s.earlyN || 0) + 1;
    s.towers.forEach(function (t) { (t.drops || []).forEach(function (x) { if (x.end != null) x.end -= t0; }); });   // the clock starts again for the new wave
    s.running = false; startWave(s);
    return { gold: g, pay: s.gold - g0 };
  }
  // The queue of wave w (kinds, times, roads, Elites and Leaders): startWave's, and the next-wave list's (v1.116.0).
  function queueOf(s, w) {
    var m = MAPS[s.map], at = 0, groups = wavesOf(s)[w - 1] || [], scale = (s.ch && m.chHp || m.hp) * (1 + HP_STEP * (w - 1)), np = s.roads || s.paths.length, n = 0, Q = [];
    var MS = s.mk ? s.mkS : null, acc = 0, last = null;
    if (MS && (s.mk & 1)) scale = Math.round(scale * (1 + MS.hp) * 10000) / 10000;   // Thick Hide (bosses too)
    var pick = s.routes ? turns(s.routes, s.swap ? w - 1 : null) : null;
    // v1.130.0 boss escorts (boss-combos 2a, pick A): a boss goes out first, at the start of the group listed just before
    // it; that group (its escort) follows 1 s later on the boss's road. A 2nd boss right after joins in the middle of the
    // same escort. Other groups run one after another, 1.5 s apart, as before.
    var el = elderOn(s.map);
    var pk = packsOf(s.map, w);
    function put(g, n0, road0, pid) {   // one group's bugs from time `at`: Swarm extras, roads (road0: all on that road)
      var extra = 0; if (MS && (s.mk & 2) && !BUGS[g[0]].boss) { acc += g[1] * MS.more; extra = Math.max(0, Math.round(acc)); acc -= extra; }   // (rounded, the rest carried to the next group)   // Swarm: +more of each group (not bosses)
      var tf = BUGS[g[0]].fly && !BUGS[g[0]].boss && themeAt(s, w, 'fly') ? Math.round(g[1] * DATA.THEME_FLY) - g[1] : 0;   // combo-balance: a Flyers theme, x1.3 flyers
      var cnt = g[1] + tf + extra, ev = extra ? cnt / extra : 0, pu = 0, out = [];
      for (var i = 0; i < cnt; i++) {
        var nog = extra && pu < extra && Math.floor((i + 1) / ev) > pu; if (nog) pu++;   // a Swarm extra: no gold, and it takes the road of the bug before it,
        var road = road0 != null ? road0 : nog && last != null ? last : pick ? pick() : n++ % np;   // so the other bugs keep their roads
        last = road;
        var lane = BUGS[g[0]].small && s.lanes ? s.lanes[road] : null;
        if (lane == null && BUGS[g[0]].fly && s.air && s.air[road] != null) lane = s.air[road];   // flyers skip the tunnel
        var q0 = { t: g[0], at: at, scale: scale, path: lane != null ? lane : road, road: road };
        if (nog) q0.nog = 1;
        if (el && DATA.ELDER[g[0]]) q0.elder = 1;
        if (pid != null) q0.pk = pid + 1;   // v1.139.0 in pack pid + 1 (the first group's index + 1)
        Q.push(q0); out.push(q0); at += g[2];
      }
      return out;
    }
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi], nx = groups[gi + 1];
      if (!BUGS[g[0]].boss && nx && BUGS[nx[0]].boss) {
        var t0 = at, b1 = put(nx, 0)[0]; at = t0 + 1;
        var esc = put(g, 0, m.escortAny ? null : b1.road), mid = t0 + 1 + (esc.length - 1) * g[2] / 2, after = at;   // v1.131.1 escortAny (Big Garage): the escort keeps its own gate turns
        gi++;
        while (groups[gi + 1] && BUGS[groups[gi + 1][0]].boss) { at = mid; put(groups[++gi], 0, b1.road); }
        var rd = ridesOf(s.map); if (rd.length) { at = t0 + 1.5; rd.forEach(function (k) { put([k, DATA.RIDE_N, 1.1], 0, b1.road); }); after = Math.max(after, at); }   // v1.149.0 trouble bugs ride with the boss
        at = after + 1.5;
        continue;
      }
      if (pk[gi + 1]) {   // v1.139.0 a pack: this group and the next start at the same time, each with its own gaps
        var c0 = at, e0, e1; put(g, 0, null, gi); e0 = at; at = c0; put(groups[++gi], 0, null, gi - 1); e1 = at;
        at = Math.max(e0, e1) + 1.5; continue;
      }
      put(g, 0); at += 1.5;
    }
    Q.sort(function (a, b) { return a.at - b.at; });
    Q.forEach(function (q) { delete q.road; });
    if (s.tiers && w >= s.tiers.from) tierUp(s, Q, w, s.tiers.per20);
    if (MS && (s.mk & 4) && w >= 6) tierUp(s, Q, w, [MS.e, MS.l], 1);   // Elite Call: more, at plain gold, from wave 6 (its sheet line; the stage's own tiers may start later)
    hideUp(s, Q, w);
    themeUp(s, Q, w);
    return Q;
  }
  // v1.149.0 the trouble bugs that walk with a stage's bosses (DATA.RIDE_N each): every one whose world is this one or before
  function ridesOf(mapId) { var w = worldOf(mapId).id, D = DATA.DIS_WORLD || {}; return Object.keys(D).filter(function (k) { return D[k] <= w; }).sort(function (a, b) { return D[a] - D[b]; }); }
  // v1.139.0 packs (design bug-path-2/support-clusters, the picks): from 40% of a stage (wave 6 of 12, 9 of 20), not on
  // the Desk, groups pair up in 2s (1+2, 3+4, ...): a pair starts at one time. A boss, and the escort just before a boss,
  // never pairs. pk[j] = 1: group j joins group j - 1. Swarm extras join their own group as before.
  var PACK_FROM = 0.4;
  function packsOf(mapId, w) {
    var m = MAPS[mapId], G = m.waves[w - 1] || [], pk = [];
    if (worldOf(mapId).id === 1 || w - 1 < Math.ceil(PACK_FROM * m.waves.length)) return pk;
    var ok = function (j) { return G[j] && !BUGS[G[j][0]].boss && !(G[j + 1] && BUGS[G[j + 1][0]].boss); };
    for (var j = 1; j < G.length; j++) if (!pk[j - 1] && ok(j) && ok(j - 1)) pk[j] = 1;
    return pk;
  }
  // The packs of wave w as [[group a, group b], ...] (the next-wave tip).
  function packList(mapId, w) { var pk = packsOf(mapId, w), G = MAPS[mapId].waves[w - 1] || [], out = []; for (var j = 1; j < G.length; j++) if (pk[j]) out.push([G[j - 1], G[j]]); return out; }
  function hideUp(s, Q, w) {
    var R = HIDE_FROM[worldOf(s.map).id]; if (!R || w < R[0]) return;
    var k = 0, e = 0;
    Q.forEach(function (q) {
      if (BUGS[q.t].boss) { if (HIDE_BOSS[q.t]) q.hid = 1; return; }
      if (BUGS[q.t].hide) return;   // a Shade hides anyway
      if (q.tier) { if (e++ % 2 === 0) q.hid = 1; return; }
      if (k++ % R[1] === R[1] - 1) q.hid = 1;
    });
  }
  // combo-balance (design bug-path-2/combo-balance, data/themes.js): a stage's theme parts (a Challenge: its own, CH[m].theme).
  // themeAt: the part of kind k on at wave w. themeUp: every `every`-th plain bug of the wave's queue takes the part's
  // mark (a colour, a shield, hidden); from the part's `el` wave, THEME_EL Elites per 20 of the theme's own bugs.
  function themesOf(s) { return s.theme || []; }
  function partAt(P, w) { return w >= P.from && (P.to == null || w <= P.to); }
  function themeAt(s, w, k) { var T = themesOf(s); for (var i = 0; i < T.length; i++) if (T[i].k === k && partAt(T[i], w)) return T[i]; return null; }
  function TINTX(col, kind) { var T = DATA.TINTS[col]; if (!T || !T.x) return 1; return (T.el === 'fire' && kind === 'fire') || (T.el === 'zap' && (kind === 'spark' || kind === 'bolt')) ? T.x : 1; }
  function themeUp(s, Q, w) {
    var DW = DATA.DIS_WORLD || {};
    themesOf(s).forEach(function (P) {
      if (!partAt(P, w)) return;
      var mine = [];
      if (P.k === 'fly') mine = Q.filter(function (q) { return BUGS[q.t].fly && !BUGS[q.t].boss; });
      else {
        // seeded by stage and wave, 1 in `every` (not every n-th: bugs take gates and forks in turns, so an n-th pick
        // would put all of them on one road)
        var ev = P.every || 1, seed = (s.map * 7177 + w * 389 + P.from * 31) >>> 0, rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        Q.forEach(function (q) {
          var B = BUGS[q.t]; if (B.boss || DW[q.t] || q.col || q.sh) return;
          if (DATA.TINTS[P.k] ? !DATA.TINT_BUGS[q.t] : P.k === 'hide' && (B.hide || q.hid)) return;
          if (ev > 1 && rnd() >= 1 / ev) return;
          if (DATA.TINTS[P.k]) q.col = P.k; else if (P.k === 'shield') q.sh = 1; else if (P.k === 'hide') q.hid = 1;
          mine.push(q);
        });
      }
      if (P.el && w >= P.el && mine.length) { var fresh = mine.filter(function (q) { return !q.tier; }); tierUp(s, fresh, w, [DATA.THEME_EL, 0]); fresh.forEach(function (q) { if (q.tier) q.thEl = 1; }); }   // (real Elites: Elite gold and Crumbs; thEl: the theme's, not in tierPlan)
    });
  }
  // The next-wave list (v1.116.0, design bug-path-2/next-wave option A): a row a bug kind, boss rows last, each with
  // its count, Elites (e) and Leaders (l); gates [{ g, n }] when bugs come in at 2 or more gates. Before a wave: the
  // next wave's whole queue; during it: what is still to come (s.queue). Bugs a split or a call makes are not in it.
  function waveList(s) {
    var live = !!s.running, Q = live ? s.queue : s.wave < s.waves ? queueOf(s, s.wave + 1) : [];
    var by = {}, rows = [], gn = {}, gates = [];
    Q.forEach(function (q) {
      var hk = q.t + (q.hid ? ':h' : '') + (q.elder ? ':e' : '') + (q.col ? ':' + q.col : '') + (q.sh ? ':s' : ''), r = by[hk]; if (!r) { r = by[hk] = { k: q.t, n: 0, e: 0, l: 0, boss: !!BUGS[q.t].boss, fly: !!BUGS[q.t].fly, hid: q.hid || BUGS[q.t].hide ? 1 : 0 }; if (q.elder) r.elder = 1; if (q.col) r.col = q.col; if (q.sh) r.sh = 1; rows.push(r); }   // v1.130.0 an Elder: its own row   // v1.126.0 hidden ones: a row of their own
      r.n++; if (q.tier === 2) r.e++; if (q.tier === 3) r.l++;
      if (q.pk && !r.pk) r.pk = q.pk;   // v1.139.0 a pack's rows
      var g = s.routes && s.routes[q.path] ? s.routes[q.path].gate : '';
      if (g) { if (!(g in gn)) { gn[g] = 0; gates.push(g); } gn[g]++; }
    });
    rows.sort(function (a, b) { return a.boss - b.boss; });
    // v1.139.0 a pack (2 groups at one time): its rows sit together, the first with pack 'top', the last 'end'. A pack
    // with only one kind still to come (during the wave) is a plain row.
    var pn = {}; rows.forEach(function (r) { if (r.pk) pn[r.pk] = (pn[r.pk] || 0) + 1; });
    rows.forEach(function (r) { if (r.pk && pn[r.pk] < 2) delete r.pk; });
    var out = []; rows.forEach(function (r) { if (out.indexOf(r) >= 0) return; out.push(r); if (r.pk) rows.forEach(function (o) { if (o !== r && o.pk === r.pk && out.indexOf(o) < 0) out.push(o); }); });
    rows = out; rows.forEach(function (r, i) { if (!r.pk) return; r.pack = rows[i - 1] && rows[i - 1].pk === r.pk ? (rows[i + 1] && rows[i + 1].pk === r.pk ? 'mid' : 'end') : 'top'; });
    gates.sort();
    return { w: live ? s.wave : s.wave + 1, live: live, n: Q.length, rows: rows, gates: gates.length > 1 || (s.swap && gates.length) ? gates.map(function (g) { return { g: g, n: gn[g] }; }) : [] };
  }
  // Route-graph maps (v1.105.0, elites-routes section 4): bug n takes gate n mod G, and each gate sends its bugs to
  // its stores in turn (a crossroads: A->X, B->X, A->Y, B->Y). Counted again each wave.
  // Routes v2 door switch (m.swap): `only` = the wave index; every bug of the wave takes gate (only mod G).
  function turns(routes, only) {
    var gates = [], by = {}, cnt = {}, n = 0;
    routes.forEach(function (r, i) { if (!by[r.gate]) { by[r.gate] = []; cnt[r.gate] = 0; gates.push(r.gate); } by[r.gate].push(i); });
    gates.sort();
    return function () { var g = only != null ? gates[only % gates.length] : gates[n++ % gates.length], L = by[g]; return L[cnt[g]++ % L.length]; };
  }
  // Elites and Leaders (v1.106.0): per 20 non-boss bugs `per20` = [elites, leaders]; slot k of n at index
  // floor((k + 0.5 + jitter) x N / n), jitter in [-0.3, 0.3] seeded by map and wave; Leaders take every (n / leaders)th slot.
  var TIER_HP = { 2: 2, 3: 3 }, TIER_GOLD = { 2: 1.5, 3: 2 }, TIER_CR = { 2: 0.2, 3: 0.4 }, AURA_R = 1.5, AURA = 0.1;
  function tierUp(s, queue, w, per20, plain) {
    var Q = queue.filter(function (q) { return !BUGS[q.t].boss && !q.tier; }), N = Q.length, e = per20[0], l = per20[1];
    var n = Math.min(N, Math.max(plain ? 1 : 0, Math.round(N * (e + l) / 20))); if (!n) return;   // Elite Call: at least 1 a wave
    var seed = (s.map * 977 + w * 131 + (plain ? 7919 : 0)) >>> 0, rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    var nl = Math.min(n, Math.round(n * l / (e + l))), step = nl ? n / nl : 0, used = {}, put = 0;
    for (var k = 0; k < n; k++) {
      var i = Math.max(0, Math.min(N - 1, Math.floor((k + 0.5 + (rnd() * 0.6 - 0.3)) * N / n)));
      while (used[i] && i < N - 1) i++;
      used[i] = 1;
      var lead = nl && put < nl && Math.floor((k + 1) / step) > put;
      if (lead) put++;
      Q[i].tier = lead ? 3 : 2; if (plain) Q[i].plain = 1;
    }
  }
  // How many Elites and Leaders a wave will have (the next-wave list): the same counts as tierUp.
  function tierPlan(mapId, w) {
    var m = MAPS[mapId], T = m.tiers; if (!T || w < T.from) return [0, 0];
    var N = 0, G = m.waves[w - 1] || []; G.forEach(function (g, i) { if (!BUGS[g[0]].boss) { N += g[1]; if (G[i + 1] && BUGS[G[i + 1][0]].boss) N += DATA.RIDE_N * ridesOf(mapId).length; } });   // (v1.149.0 + the trouble bugs riding with a boss)
    var e = T.per20[0], l = T.per20[1], n = Math.round(N * (e + l) / 20), nl = Math.min(n, Math.round(n * l / (e + l)));
    return [n - nl, nl];
  }

  priv.AURA = AURA; priv.AURA_R = AURA_R; priv.EARLY_MAX = EARLY_MAX; priv.EARLY_T = EARLY_T;
  priv.PACK_FROM = PACK_FROM; priv.TIER_CR = TIER_CR; priv.TIER_GOLD = TIER_GOLD; priv.TIER_HP = TIER_HP;
})(typeof window !== 'undefined' ? window : globalThis);
