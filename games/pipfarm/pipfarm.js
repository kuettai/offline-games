// Pip Farm logic: a calm idle dice game. Tap to roll your dice, every pip shown is
// a pip earned. Spend pips on more dice and upgrades; an auto-roller rolls for you,
// also while the app is closed (from the saved time, at most 8 hours, no timers).
// Replant starts a new field for seeds, a small bonus that is kept for good.
// No DOM here: the UI is pipfarm-ui.js. Node tests: tests/logic-pipfarm.test.js.
(function (root) {
  'use strict';

  var MAX_DICE = 12;
  var AWAY_CAP = 8 * 3600 * 1000;      // offline gain stops after 8 hours away
  var SEED_PCT = 10;                   // each seed: +10% pips, kept through replants
  var GOAL_PCT = 5;                    // each goal done: +5% pips, kept for good
  var REPLANT_AT = 1e6;                // pips earned in this field for the first seed

  // ---- Trade (v1.167.0, offline-apps-design/pip-farm-exchange): 100M pips for a small gift in another game,
  // once a game a local day. The gift goes by js/mail.js (OGMail); the game adds it when it opens.
  // v1.189.0 (offline-apps-design/pipfarm-depth): the trade list is data. A new gift is one row here; the game it goes to
  // takes it with OGMail.take(localStorage, id). The price rises with each trade made today (any game), so a farm
  // chooses which gifts to buy: today's k-th trade (k from 0) costs TRADE_PRICE x TRADE_STEP^k.
  var TRADE_PRICE = 1e8;
  var TRADE_STEP = 5;                  // 100M, 500M, 2.5B, 12.5B: the casual bot buys about 2 of 4 a day at day 60 (sim2.js)
  var TRADES = [
    { id: 'dice', name: 'Pip Climb', n: 5, unit: 'Pips', href: '../dice/' },
    { id: 'bugpath', name: 'Bug Path', n: 5, unit: 'crumbs', href: '../bugpath/' },
    { id: 'pipparade', name: 'Pip Parade', n: 2, unit: 'dust', href: '../pipparade/' },
    // v1.184.0 (offline-apps-design/pipswap-items): one +3 Moves item for Pip Swap's bag. units: the word for 2 or more.
    { id: 'pipswap', name: 'Pip Swap', n: 1, unit: '+3 Moves item', units: '+3 Moves items', href: '../pipswap/' }
  ];

  // ---- upgrades ----
  // cost(l): the price of level l + 1 when you have level l. max: the top level.
  var AUTO_SECS = [0, 10, 8, 6, 5, 4, 3, 2.5, 2];   // auto-roller level -> seconds a roll (0: none)
  var UPGRADES = [
    { id: 'dice', name: 'More dice', max: MAX_DICE - 1,
      cost: function (l) { return Math.round(10 * Math.pow(3.6, l)); } },
    { id: 'auto', name: 'Auto-roller', max: AUTO_SECS.length - 1,
      cost: function (l) { return Math.round(40 * Math.pow(5, l)); } },
    { id: 'soil', name: 'Rich soil', max: 15,
      cost: function (l) { return Math.round(25 * Math.pow(2.3, l)); } },
    { id: 'weed', name: 'Weeding', max: 2,
      cost: function (l) { return [150, 20000][l]; } },
    { id: 'pair', name: 'Twin rows', max: 2,
      cost: function (l) { return [400, 150000][l]; } },
    { id: 'lucky', name: 'Lucky 6', max: 5,
      cost: function (l) { return 250 * Math.pow(6, l); } }
  ];
  // ---- parts: pf-seeds.js, pf-events.js, pf-quests.js add their own saved fields ----
  // A part: { id, fresh(s), read(s, o), save(o, s), replant(n, s, r) }. Each owns and mends its own fields.
  var PARTS = [];
  function addPart(p) { PARTS.push(p); }

  var UP = {};
  UPGRADES.forEach(function (u) { UP[u.id] = u; });

  // What a level does, in plain words (for the shop).
  function says(id, l) {
    if (id === 'dice') return (l + 1) + (l ? ' dice' : ' die');
    if (id === 'auto') return l ? 'Rolls every ' + AUTO_SECS[l] + ' s' : 'Rolls for you';
    if (id === 'soil') return 'Each die +' + l;
    if (id === 'weed') return ['1s roll again', '1s roll again', '1s and 2s roll again'][l];
    if (id === 'pair') return ['Pairs pay x2', 'Pairs pay x2', 'Pairs x2, three or more x3'][l];
    if (id === 'lucky') return 'A 6 pays x' + (l + 1);
    return '';
  }

  // ---- goals: each one done adds GOAL_PCT, for good ----
  var GOALS = [
    { id: 'pips100', name: 'Earn 100 pips', test: function (s) { return s.life >= 100; } },
    { id: 'pair', name: 'Roll a pair', test: function (s, r) { return !!r && r.top >= 2; } },
    { id: 'dice4', name: 'Own 4 dice', test: function (s) { return s.lv.dice >= 3; } },
    { id: 'auto', name: 'Get the auto-roller', test: function (s) { return s.lv.auto >= 1; } },
    { id: 'roll100', name: 'One roll pays 100', test: function (s) { return s.best >= 100; } },
    { id: 'three', name: 'Roll three of a kind', test: function (s, r) { return !!r && r.top >= 3; } },
    { id: 'pips10k', name: 'Earn 10K pips', test: function (s) { return s.life >= 1e4; } },
    { id: 'dice8', name: 'Own 8 dice', test: function (s) { return s.lv.dice >= 7; } },
    // Exactly 3 dice: all sixes on more dice gets near impossible (6 dice: 1 in 46,656). Id kept for old saves.
    { id: 'sixes', name: 'All sixes with exactly 3 dice', hint: 'best early, or after a Replant', test: function (s, r) { return !!r && r.faces.length === 3 && r.faces.every(function (v) { return v === 6; }); } },
    { id: 'replant', name: 'Replant once', test: function (s) { return s.replants >= 1; } },
    { id: 'roll10k', name: 'One roll pays 10K', test: function (s) { return s.best >= 1e4; } },
    { id: 'pips1m', name: 'Earn 1M pips', test: function (s) { return s.life >= 1e6; } },
    { id: 'dice12', name: 'Fill the field: 12 dice', test: function (s) { return s.lv.dice >= MAX_DICE - 1; } },
    // v1.189.0 depth pass: events, the seed bag, Gold seeds, the diary, storms, guards.
    { id: 'events25', name: 'Stop 25 farm events', test: function (s) { return !!s.ev && s.ev.stops >= 25; } },
    { id: 'bagfull', name: 'Fill the seed bag', test: function (s) { return !!s.bag && s.seeds >= s.bag; } },
    { id: 'gold', name: 'Get a Gold seed', test: function (s) { return s.goldEver >= 1; } },
    { id: 'stamps7', name: 'Collect 7 diary stamps', test: function (s) { return s.stamps >= 7; } },
    { id: 'storm', name: 'Cover a storm', test: function (s) { return !!s.ev && s.ev.covers >= 1; } },
    { id: 'guards3', name: 'Own all 3 guards', test: function (s) { return !!s.guard && s.guard.scare >= 1 && s.guard.fence >= 1 && s.guard.barrel >= 1; } }
  ];

  // ---- numbers people can read: 999, 1.2K, 34.5K, 678K, 1.2M ... ----
  var UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  function fmt(n) {
    n = Math.floor(+n || 0);
    if (n < 0) return '-' + fmt(-n);
    if (n < 1000) return String(n);
    var u = Math.floor(Math.log10(n) / 3);
    if (u >= UNITS.length) return (Math.floor(n / Math.pow(10, Math.floor(Math.log10(n)) - 1)) / 10) + 'e' + Math.floor(Math.log10(n));
    var v = n / Math.pow(1000, u);
    if (v >= 1000) { u++; v /= 1000; }   // float edge at 1e6 etc.
    // Cut, never round up: 999,999 shows 999K, not 1000K.
    var s = v < 100 ? String(Math.floor(v * 10 + 1e-9) / 10) : String(Math.floor(v + 1e-9));
    return s + UNITS[u];
  }
  // Away time in words: 45 s, 12 min, 2 h 5 min.
  function dur(ms) {
    var s = Math.floor(Math.max(0, ms) / 1000);
    if (s < 60) return s + ' s';
    var m = Math.floor(s / 60);
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60);
    return h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
  }

  // ---- state ----
  function fresh() {
    var s = { v: 1, pips: 0, field: 0, life: 0, best: 0, rolls: 0, faces: [1],
      lv: { dice: 0, auto: 0, soil: 0, weed: 0, pair: 0, lucky: 0 },
      seeds: 0, replants: 0, goals: [], at: 0, paused: false, tr: { day: '', done: [] }, perk: {} };
    // Not saved: wx (today's weather, from the date) and rest (plots an event hurt: die index -> pay share).
    s.wx = 'calm'; s.rest = null;
    PARTS.forEach(function (p) { p.fresh(s); });
    return s;
  }
  function nDice(s) { return s.lv.dice + 1; }
  function bonus(s) { return s.seeds * SEED_PCT + s.goals.length * GOAL_PCT; }   // whole percent
  function mult(s) { return 1 + bonus(s) / 100; }
  // Rain: the auto-roller rolls 10% faster (time away too, at today's weather).
  function autoMs(s) { return AUTO_SECS[s.lv.auto] * 1000 / (s.wx === 'rain' ? 1.1 : 1); }
  // Deep roots (Gold seed perks): time away pays up to 10, then 12 hours.
  function awayCap(s) { var p = s.perk || {}; return AWAY_CAP + (p.roots1 ? 2 : 0) * 3600e3 + (p.roots2 ? 2 : 0) * 3600e3; }
  // A minute of pay: what the auto-roller earns in one minute now. Rewards and event costs scale with it (at least 20).
  function payMin(s) { return Math.max(20, s.lv.auto ? 60000 / autoMs(s) * expected(s) : 0); }

  // One die after weeding: the faces that roll once more.
  function weedTop(s) { return s.lv.weed; }   // faces 1..weedTop roll again (0: none)
  function rollDie(s, rng) {
    var v = 1 + Math.floor(rng() * 6);
    if (v <= weedTop(s)) v = 1 + Math.floor(rng() * 6);
    return v;
  }
  // Lucky 6: x(1 + level). Gold seed perks add Lv 6 and 7 once the shop's 5 levels are bought; a Sunny day adds one more.
  function luckyLv(s) {
    var l = s.lv.lucky, p = s.perk || {};
    if (l >= 5) l += (p.lucky6 ? 1 : 0) + (p.lucky7 ? 1 : 0);
    if (l >= 1 && s.wx === 'sun') l++;
    return l;
  }
  function luckyX(s, v) { return v === 6 ? 1 + luckyLv(s) : 1; }
  function pairX(s, count) {
    if (s.lv.pair >= 2 && count >= 4 && s.perk && s.perk.twin3) return 4;   // Twin rows III (Gold seed perk)
    if (s.lv.pair >= 2 && count >= 3) return 3;
    if (s.lv.pair >= 1 && count >= 2) return 2;
    return 1;
  }

  // What faces pay: { faces, pay, base, top (most of one face), twins: [die index ...], lucky: [die index ...] }.
  function score(s, faces) {
    var count = [0, 0, 0, 0, 0, 0, 0];
    faces.forEach(function (v) { count[v]++; });
    var base = 0, twins = [], lucky = [];
    faces.forEach(function (v, i) {
      var px = pairX(s, count[v]), lx = luckyX(s, v), rf = s.rest && s.rest[i] != null ? s.rest[i] : 1;
      if (px > 1) twins.push(i);
      if (lx > 1) lucky.push(i);
      base += (v + s.lv.soil) * px * lx * rf;
    });
    return { faces: faces, base: base, pay: Math.round(base * mult(s)), top: Math.max.apply(null, count), twins: twins, lucky: lucky };
  }

  // Roll every die and bank the pips. Checks goals (with the roll). Returns the score + new goals.
  function roll(s, rng) {
    rng = rng || Math.random;
    var faces = [];
    for (var i = 0; i < nDice(s); i++) faces.push(rollDie(s, rng));
    s.faces = faces;
    var r = score(s, faces);
    s.rolls++;
    earn(s, r.pay);
    if (r.pay > s.best) s.best = r.pay;
    r.got = checkGoals(s, r);
    return r;
  }
  function earn(s, n) { s.pips += n; s.field += n; s.life += n; }

  function checkGoals(s, r) {
    var got = [];
    GOALS.forEach(function (g) {
      if (s.goals.indexOf(g.id) < 0 && g.test(s, r)) { s.goals.push(g.id); got.push(g); }
    });
    return got;
  }

  // The exact average pay of one roll (before rounding), by sums over each face:
  // a die shows v with p(v); the other n - 1 dice show v Binomial(n - 1, p(v)) times.
  function faceOdds(s) {
    var p = [0], t = weedTop(s);
    for (var v = 1; v <= 6; v++) p.push((v <= t ? 0 : 1 / 6) + (t / 6) * (1 / 6));
    return p;
  }
  function expected(s) {
    var n = nDice(s), p = faceOdds(s), e = 0;
    for (var v = 1; v <= 6; v++) {
      // k other dice show v: Binomial(n - 1, p(v)); the die pays pairX(k + 1).
      var avgX = 0, pk = Math.pow(1 - p[v], n - 1);
      for (var k = 0; k <= n - 1; k++) {
        avgX += pk * pairX(s, k + 1);
        if (p[v] < 1) pk = pk * (n - 1 - k) / (k + 1) * p[v] / (1 - p[v]);
      }
      e += p[v] * (v + s.lv.soil) * luckyX(s, v) * avgX;
    }
    return n * e * mult(s);
  }

  // Time away: the auto-roller's rolls since s.at, at most AWAY_CAP. Paid at the average roll,
  // so nothing runs while the app is closed. A clock set back pays nothing.
  // Returns { ms, rolls, gain } and moves s.at on (to now, or by whole rolls).
  function away(s, now) {
    var out = { ms: 0, rolls: 0, gain: 0 };
    if (!s.at || now < s.at || s.paused) { s.at = now; return out; }
    var cap = awayCap(s), ms = now - s.at, capped = ms > cap;
    out.ms = Math.min(ms, cap); out.cap = cap; out.capped = capped;
    if (!s.lv.auto) { s.at = now; return out; }
    var step = autoMs(s);
    out.rolls = Math.floor(out.ms / step);
    out.gain = Math.floor(out.rolls * expected(s));
    earn(s, out.gain);
    s.at = capped ? now : s.at + out.rolls * step;
    checkGoals(s, null);
    return out;
  }

  // ---- the shop ----
  function level(s, id) { return s.lv[id]; }
  function price(s, id) { var u = UP[id], l = s.lv[id]; return l >= u.max ? null : u.cost(l); }
  function canBuy(s, id) { var c = price(s, id); return c != null && s.pips >= c; }
  function buy(s, id, now) {
    if (!canBuy(s, id)) return null;
    var c = price(s, id);
    s.pips -= c;
    s.lv[id]++;
    if (id === 'dice') s.faces.push(1 + (s.faces.length % 6));
    if (id === 'auto' && s.lv.auto === 1 && now) s.at = now;   // the first auto roll waits a full step
    return { cost: c, got: checkGoals(s, null) };
  }

  // ---- replant: seeds from this field's pips ----
  function seedsFor(field) { return Math.floor(Math.sqrt(Math.max(0, field) / REPLANT_AT)); }
  function canReplant(s) { return seedsFor(s.field) >= 1; }
  // The pips this field needs for one more seed than now.
  function nextSeedAt(s) { var k = seedsFor(s.field) + 1; return k * k * REPLANT_AT; }
  function replant(s, now) {
    var k = seedsFor(s.field);
    if (k < 1) return null;
    var n = fresh();
    n.seeds = s.seeds + k; n.replants = s.replants + 1;
    n.life = s.life; n.best = s.best; n.rolls = s.rolls; n.goals = s.goals.slice();
    n.at = now || 0;
    n.tr = { day: s.tr.day, done: s.tr.done.slice() };   // a replant is not a new day for trades
    n.perk = Object.assign({}, s.perk); n.wx = s.wx;
    var r = { s: n, seeds: k, field: s.field };
    PARTS.forEach(function (p) { if (p.replant) p.replant(n, s, r); });
    checkGoals(n, null);
    return r;
  }

  // ---- trade: day = the local date (OGMail.today) ----
  function tradeOf(id) { return TRADES.filter(function (t) { return t.id === id; })[0] || null; }
  function tradedToday(s, id, day) { return s.tr.day === day && s.tr.done.indexOf(id) >= 0; }
  function tradesToday(s, day) { return s.tr.day === day ? s.tr.done.length : 0; }
  // The price of the next trade today, for any game.
  function tradePrice(s, day) { return PipFarm.TRADE_PRICE * Math.pow(PipFarm.TRADE_STEP, tradesToday(s, day)); }   // read off PipFarm: the sim tries others
  function canTrade(s, id, day) { return !!tradeOf(id) && !tradedToday(s, id, day) && s.pips >= tradePrice(s, day); }
  // Pays the price and marks the game done today. Returns the trade ({ id, n, unit ... }, with cost) or null.
  function trade(s, id, day) {
    if (!canTrade(s, id, day)) return null;
    var c = tradePrice(s, day);
    if (s.tr.day !== day) s.tr = { day: day, done: [] };
    s.pips -= c;
    s.tr.done.push(id);
    return Object.assign({ cost: c }, tradeOf(id));
  }

  // Gold seed perks (sold in pf-seeds.js); saved in s.perk as id: 1.
  var PERKS = ['roots1', 'roots2', 'lucky6', 'lucky7', 'twin3', 'reroll'];

  // ---- save / load ----
  function num(x, lo, hi) { x = +x; return isFinite(x) && x >= lo && x <= hi ? x : null; }
  // Reads a save (text or object). Anything wrong comes back as a fresh farm, or is mended.
  function readSave(raw) {
    var o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var s = fresh();
    if (!o || typeof o !== 'object' || o.v !== 1) return s;
    ['pips', 'field', 'life', 'best', 'rolls', 'seeds', 'replants', 'at'].forEach(function (k) {
      var x = num(o[k], 0, 1e300); if (x != null) s[k] = k === 'pips' || k === 'field' || k === 'life' || k === 'best' ? x : Math.floor(x);
    });
    if (s.field > s.life) s.life = s.field;
    if (o.lv && typeof o.lv === 'object') UPGRADES.forEach(function (u) {
      var x = num(o.lv[u.id], 0, u.max); if (x != null) s.lv[u.id] = Math.floor(x);
    });
    var ids = GOALS.map(function (g) { return g.id; });
    if (Array.isArray(o.goals)) o.goals.forEach(function (g) { if (ids.indexOf(g) >= 0 && s.goals.indexOf(g) < 0) s.goals.push(g); });
    var f = Array.isArray(o.faces) ? o.faces.filter(function (v) { return v === 1 || v === 2 || v === 3 || v === 4 || v === 5 || v === 6; }) : [];
    while (f.length < nDice(s)) f.push(1 + (f.length % 6));
    s.faces = f.slice(0, nDice(s));
    s.paused = o.paused === true;
    if (o.tr && typeof o.tr === 'object' && typeof o.tr.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.tr.day) && Array.isArray(o.tr.done)) {
      s.tr.day = o.tr.day;
      o.tr.done.forEach(function (id) { if (tradeOf(id) && s.tr.done.indexOf(id) < 0) s.tr.done.push(id); });
    }
    if (o.perk && typeof o.perk === 'object') PERKS.forEach(function (id) { if (o.perk[id] === 1 || o.perk[id] === true) s.perk[id] = 1; });
    PARTS.forEach(function (p) { p.read(s, o); });
    return s;
  }
  function toSave(s) {
    var o = { v: 1, pips: s.pips, field: s.field, life: s.life, best: s.best, rolls: s.rolls, faces: s.faces,
      lv: s.lv, seeds: s.seeds, replants: s.replants, goals: s.goals, at: s.at, paused: s.paused, tr: s.tr, perk: s.perk };
    PARTS.forEach(function (p) { p.save(o, s); });
    return JSON.stringify(o);
  }

  // Stats: one record per replant (a finished field): result 'end', score = the field's pips.
  var STATS = {
    id: 'pipfarm', name: 'Pip Farm', href: 'games/pipfarm/',
    fields: [{ id: 'played', label: 'Replants' }],
    best: 'score', levels: [{ id: 'all', label: 'Best field (pips)' }],
    sums: [{ key: 'seeds', label: 'Seeds earned' }]
  };

  var PipFarm = {
    MAX_DICE: MAX_DICE, AWAY_CAP: AWAY_CAP, SEED_PCT: SEED_PCT, GOAL_PCT: GOAL_PCT, REPLANT_AT: REPLANT_AT,
    AUTO_SECS: AUTO_SECS, UPGRADES: UPGRADES, GOALS: GOALS, STATS: STATS,
    fmt: fmt, dur: dur, fresh: fresh, nDice: nDice, bonus: bonus, mult: mult, autoMs: autoMs, says: says,
    rollDie: rollDie, score: score, roll: roll, earn: earn, checkGoals: checkGoals, faceOdds: faceOdds, expected: expected,
    away: away, level: level, price: price, canBuy: canBuy, buy: buy,
    seedsFor: seedsFor, canReplant: canReplant, nextSeedAt: nextSeedAt, replant: replant,
    readSave: readSave, toSave: toSave,
    TRADE_PRICE: TRADE_PRICE, TRADE_STEP: TRADE_STEP, TRADES: TRADES, tradeOf: tradeOf, tradedToday: tradedToday, canTrade: canTrade, trade: trade,
    tradesToday: tradesToday, tradePrice: tradePrice,
    PERKS: PERKS, PARTS: PARTS, addPart: addPart, awayCap: awayCap, payMin: payMin, luckyLv: luckyLv, pairX: pairX
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PipFarm;
    // Node: load the parts too, so a test of PipFarm sees the whole save (the page loads them with script tags).
    require('./pf-seeds.js'); require('./pf-events.js'); require('./pf-quests.js');
  } else root.PipFarm = PipFarm;
})(typeof window !== 'undefined' ? window : globalThis);
