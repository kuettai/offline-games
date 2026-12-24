// Pip Farm plot events (v1.189.0, offline-apps-design/pipfarm-depth): crows, mole, weeds and storm; guards; Rebuild.
// Fair and offline: events come only while the page is open, visible and not paused (the UI feeds open time to step()).
// Every event warns first and can be stopped with a tap. A miss costs a few minutes of pay (never below 0, never
// seeds or the field total) and rests a plot for 10 minutes of open time; closing the page heals every plot.
// A storm may flatten 1 die a day (only with 5+ dice); Rebuild buys it back at half the More dice price.
// Time away never hurts: after 2 h or more away, one event may wait, with its full warning from Collect.
// No DOM. Saved: guard { scare, fence, barrel }, ev { on, day, n, stops, covers, flatDay }, flat, acorns.
// The runtime (rt) is not saved. Tests: tests/logic-pipfarm-depth.test.js.
(function (root) {
  'use strict';
  var P = root.PipFarm || require('./pipfarm.js');

  var MIN = 60000;
  var DAY_MAX = 6;                    // events a local day at most
  var FIRST = [3, 6], GAP = [6, 10];  // minutes of open time: the first after opening, then between events
  var WINDY = 1.5;                    // a Windy day: events 1.5 times as often, 2 acorns each
  var RETURN_AT = 2 * 3600e3, RETURN_P = 0.5;
  var REST = 10 * MIN;                // a hurt plot rests 10 minutes of open time
  var SHOO_MIN = 3;                   // a stopped or guarded event pays 3 minutes of pay and an acorn
  var ACORN_GOLD = 10;                // 10 acorns = 1 Gold seed
  var MIN_DICE = 4, FLAT_MIN = 5;     // events start at 4 dice and the auto-roller; a storm flattens only with 5+
  var BLOCK = [0, 0.4, 0.6, 0.8];     // a guard level blocks this share of its event (never all)

  // w: share of events (of 100). warn: seconds to stop it. taps: taps a plot needs. lump: minutes of pay a miss costs.
  // rest: the hurt plot's pay share while it rests (0: none).
  var KINDS = [
    { id: 'crows', name: 'Crows', w: 40, plots: 1, taps: 1, warn: 20, lump: 5, rest: 0, guard: 'scare',
      say: 'Tap the plot to shoo them.', miss: 'The crows got in' },
    { id: 'mole', name: 'Mole', w: 25, plots: 1, taps: 2, warn: 30, lump: 8, rest: 0, guard: 'fence',
      say: 'Tap the plot twice.', miss: 'The mole got in' },
    { id: 'weeds', name: 'Weeds', w: 25, plots: 2, taps: 1, warn: 45, lump: 4, rest: 0.6, guard: null,
      say: 'Tap both plots to pull them.', miss: 'The weeds spread' },
    { id: 'storm', name: 'Storm', w: 10, plots: 0, taps: 1, warn: 60, lump: 0, rest: 0, guard: 'barrel',
      say: 'Tap Cover to cover the field.', miss: 'The storm hit' }
  ];
  var KIND = {};
  KINDS.forEach(function (k) { KIND[k.id] = k; });
  var GUARDS = [
    { id: 'scare', name: 'Scarecrow', ev: 'crows', cost: [5e4, 5e6, 5e8] },
    { id: 'fence', name: 'Fence', ev: 'mole', cost: [2e5, 2e7, 2e9] },
    { id: 'barrel', name: 'Rain barrel', ev: 'storm', cost: [1e6, 1e8, 1e10] }
  ];
  var GUARD = {};
  GUARDS.forEach(function (g) { GUARD[g.id] = g; });

  function on(s) { return s.ev.on && s.lv.auto >= 1 && P.nDice(s) >= MIN_DICE; }
  function today(s, day) { if (s.ev.day !== day) { s.ev.day = day; s.ev.n = 0; } return s.ev.n; }
  function left(s, day) { return Math.max(0, DAY_MAX - today(s, day)); }
  // The chance a guard blocks this kind (weeds: Weeding Lv 2 pulls half).
  function blockOf(s, k) {
    if (k.guard) return BLOCK[s.guard[k.guard]];
    return s.lv.weed >= 2 ? 0.5 : 0;
  }
  function guardPrice(s, id) { var g = GUARD[id], l = s.guard[id]; return l >= g.cost.length ? null : g.cost[l]; }
  function canGuard(s, id) { var c = guardPrice(s, id); return c != null && s.pips >= c; }
  function buyGuard(s, id) {
    if (!canGuard(s, id)) return null;
    var c = guardPrice(s, id);
    s.pips -= c; s.guard[id]++;
    return { cost: c, got: P.checkGoals(s, null) };
  }
  function rebuildPrice(s) { var c = P.price(s, 'dice'); return c == null ? null : Math.round(c / 2); }
  function canRebuild(s) { var c = rebuildPrice(s); return s.flat > 0 && c != null && s.pips >= c; }
  function rebuild(s) {
    if (!canRebuild(s)) return null;
    var c = rebuildPrice(s);
    s.pips -= c; s.flat--; s.lv.dice++; s.faces.push(1 + (s.faces.length % 6));
    return { cost: c };
  }

  function span(rng, a, b, wx) { return (a + rng() * (b - a)) * MIN / (wx === 'wind' ? WINDY : 1); }
  function pick(rng) { var w = rng() * 100; for (var i = 0; i < KINDS.length; i++) { w -= KINDS[i].w; if (w < 0) return KINDS[i]; } return KINDS[0]; }
  function plotsFor(s, k, rng) {
    var n = P.nDice(s), out = [];
    while (out.length < Math.min(k.plots, n)) { var i = Math.floor(rng() * n); if (out.indexOf(i) < 0) out.push(i); }
    return out;
  }

  // The runtime: open time (clock), the next event, the one being warned (cur), plots resting, one waiting from away.
  function start(s, rng) { return { clock: 0, next: span(rng, FIRST[0], FIRST[1], s.wx), cur: null, rests: [], pending: null }; }
  // Coming back after 2 h or more away: maybe one event waits. Its clock starts at release() (the Collect tap).
  function onReturn(rt, s, awayMs, day, rng) {
    if (!on(s) || awayMs < RETURN_AT || rt.cur || !left(s, day)) return null;
    if (rng() >= RETURN_P) return null;
    rt.pending = pick(rng).id;
    return KIND[rt.pending];
  }
  function release(rt, s, day, rng) {
    if (!rt.pending) return [];
    var k = KIND[rt.pending]; rt.pending = null;
    return fire(rt, s, k, day, rng);
  }
  function reward(s, why) {
    var pay = Math.round(SHOO_MIN * P.payMin(s) * (why === 'barrel' ? 1.1 : 1));   // a guarded storm: +10% for 3 min
    var a = s.wx === 'wind' ? 2 : 1;
    P.earn(s, pay);
    s.acorns += a; s.ev.stops++;
    var g = 0;
    while (s.acorns >= ACORN_GOLD) { s.acorns -= ACORN_GOLD; g++; }
    if (g) P.seeds.addGold(s, g);
    return { pay: pay, acorns: a, gold: g };
  }
  function fire(rt, s, k, day, rng) {
    today(s, day); s.ev.n++;
    if (rng() < blockOf(s, k)) {
      var r = reward(s, k.guard === 'barrel' ? 'barrel' : 'guard');
      if (k.id === 'storm') s.ev.covers++;
      return [{ type: 'guarded', kind: k, by: k.guard ? GUARD[k.guard].name : 'Weeding', r: r, got: P.checkGoals(s, null) }];
    }
    rt.cur = { kind: k.id, plots: plotsFor(s, k, rng), hits: {}, left: k.warn * 1000, warn: k.warn * 1000 };
    return [{ type: 'warn', kind: k, cur: rt.cur }];
  }
  function heal(rt, s) {
    var rest = null;
    rt.rests = rt.rests.filter(function (x) { return x.until > rt.clock && x.i < P.nDice(s); });
    rt.rests.forEach(function (x) { rest = rest || {}; rest[x.i] = Math.min(rest[x.i] == null ? 1 : rest[x.i], x.f); });
    s.rest = rest;
  }
  function miss(rt, s, day) {
    var c = rt.cur, k = KIND[c.kind], out = { type: 'miss', kind: k, loss: 0, plots: c.plots, flat: false };
    rt.cur = null;
    if (k.id === 'storm') {
      if (P.nDice(s) >= FLAT_MIN && s.ev.flatDay !== day) {
        s.ev.flatDay = day; s.lv.dice--; s.faces.pop(); s.flat++; out.flat = true;
        rt.rests = rt.rests.filter(function (x) { return x.i < P.nDice(s); });
      }
    } else {
      out.loss = Math.min(s.pips, Math.round(k.lump * P.payMin(s)));
      s.pips -= out.loss;
      c.plots.forEach(function (i) { rt.rests.push({ i: i, until: rt.clock + REST, f: k.rest }); });
    }
    heal(rt, s);
    return out;
  }
  // Open time passes (dt ms; the UI clamps it, so a hidden or closed page never counts). Returns what happened.
  function step(rt, s, dt, day, rng) {
    var out = [];
    if (s.paused) return out;
    rt.clock += dt;
    if (rt.rests.length) heal(rt, s);
    if (!on(s)) { if (rt.cur) rt.cur = null; return out; }
    if (rt.cur) {
      rt.cur.left -= dt;
      if (rt.cur.left <= 0) out.push(miss(rt, s, day));
      return out;
    }
    if (rt.pending) return out;
    if (rt.clock >= rt.next) {
      rt.next = rt.clock + span(rng, GAP[0], GAP[1], s.wx);
      if (left(s, day) > 0) out = out.concat(fire(rt, s, pick(rng), day, rng));
    }
    return out;
  }
  // A tap on plot i (the die's index), or on Cover (i = 'cover'). Returns null when it was not for the event.
  function tap(rt, s, i) {
    var c = rt.cur;
    if (!c) return null;
    var k = KIND[c.kind];
    if (k.id === 'storm' ? i !== 'cover' : c.plots.indexOf(i) < 0) return null;
    c.hits[i] = (c.hits[i] || 0) + 1;
    var done = k.id === 'storm' || c.plots.every(function (p) { return (c.hits[p] || 0) >= k.taps; });
    if (!done) return { type: 'hit', kind: k, cur: c };
    rt.cur = null;
    if (k.id === 'storm') s.ev.covers++;
    var r = reward(s, 'hand');
    return { type: 'stopped', kind: k, r: r, got: P.checkGoals(s, null) };
  }
  // The next plot (or 'cover') a keyboard Shoo press acts on.
  function nextTarget(rt) {
    var c = rt.cur;
    if (!c) return null;
    var k = KIND[c.kind];
    if (k.id === 'storm') return 'cover';
    for (var j = 0; j < c.plots.length; j++) if ((c.hits[c.plots[j]] || 0) < k.taps) return c.plots[j];
    return null;
  }
  // The page hides or closes: the warning is dropped (no harm) and every plot heals.
  function close(rt, s) { rt.cur = null; rt.rests = []; s.rest = null; }

  function int(x, lo, hi) { x = +x; return isFinite(x) && x >= lo && x <= hi ? Math.floor(x) : null; }
  var DAY_RE = /^\d{4}-\d\d-\d\d$/;
  P.addPart({
    id: 'events',
    fresh: function (s) {
      s.guard = { scare: 0, fence: 0, barrel: 0 };
      s.ev = { on: true, day: '', n: 0, stops: 0, covers: 0, flatDay: '' };
      s.flat = 0; s.acorns = 0;
    },
    read: function (s, o) {
      if (o.guard && typeof o.guard === 'object') GUARDS.forEach(function (g) { var x = int(o.guard[g.id], 0, g.cost.length); if (x != null) s.guard[g.id] = x; });
      var e = o.ev;
      if (e && typeof e === 'object') {
        if (e.on === false) s.ev.on = false;
        if (typeof e.day === 'string' && DAY_RE.test(e.day)) { s.ev.day = e.day; var n = int(e.n, 0, DAY_MAX); if (n != null) s.ev.n = n; }
        ['stops', 'covers'].forEach(function (k) { var x = int(e[k], 0, 1e9); if (x != null) s.ev[k] = x; });
        if (typeof e.flatDay === 'string' && DAY_RE.test(e.flatDay)) s.ev.flatDay = e.flatDay;
      }
      var f = int(o.flat, 0, P.MAX_DICE); if (f != null) s.flat = Math.min(f, P.MAX_DICE - P.nDice(s));
      var a = int(o.acorns, 0, ACORN_GOLD - 1); if (a != null) s.acorns = a;
    },
    save: function (o, s) { o.guard = s.guard; o.ev = s.ev; o.flat = s.flat; o.acorns = s.acorns; },
    // Guards, acorns and the counts are kept; a new field has nothing flattened.
    replant: function (n, s) {
      n.guard = Object.assign({}, s.guard); n.ev = Object.assign({}, s.ev); n.acorns = s.acorns; n.flat = 0;
    }
  });

  var PFEvents = {
    DAY_MAX: DAY_MAX, FIRST: FIRST, GAP: GAP, REST: REST, SHOO_MIN: SHOO_MIN, ACORN_GOLD: ACORN_GOLD, BLOCK: BLOCK, RETURN_AT: RETURN_AT,
    MIN_DICE: MIN_DICE, FLAT_MIN: FLAT_MIN, KINDS: KINDS, KIND: KIND, GUARDS: GUARDS, GUARD: GUARD,
    on: on, left: left, blockOf: blockOf, guardPrice: guardPrice, canGuard: canGuard, buyGuard: buyGuard,
    rebuildPrice: rebuildPrice, canRebuild: canRebuild, rebuild: rebuild,
    start: start, onReturn: onReturn, release: release, step: step, tap: tap, nextTarget: nextTarget, close: close
  };
  P.events = PFEvents;
  if (typeof module !== 'undefined' && module.exports) module.exports = PFEvents;
  else root.PFEvents = PFEvents;
})(typeof window !== 'undefined' ? window : globalThis);
