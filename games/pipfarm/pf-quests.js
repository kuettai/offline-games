// Pip Farm days (v1.189.0, offline-apps-design/pipfarm-depth): the weather of the day and 3 daily quests.
// The day is the local date (OGMail.today). A new set of quests comes at the first open of a new day; a clock set back
// keeps the set it has. Each quest pays 15 minutes of pay; all 3 open the day's chest: 30 minutes more and a diary stamp.
// 7 stamps = 1 Gold seed. A missed day keeps every stamp. 1 reroll a day (2 with the Spare reroll perk).
// The weather comes from the date alone (the same on every reload), so it is not saved.
// No DOM. Saved: dq { day, list, done, rr, chest, c (counts), life0, goal, seen }, stamps. Tests: tests/logic-pipfarm-depth.test.js.
(function (root) {
  'use strict';
  var P = root.PipFarm || require('./pipfarm.js');

  var Q_MIN = 15, CHEST_MIN = 30, STAMPS_GOLD = 7, VISIT_GAP = 2 * 3600e3, EARN_MIN = 30;

  // ---- weather: 1 in 4 each, from the date ----
  var WEATHER = [
    { id: 'sun', name: 'Sunny', says: 'a 6 pays one step more' },
    { id: 'rain', name: 'Rain', says: 'harvests are 10% bigger' },
    { id: 'wind', name: 'Windy', says: 'more pests, 2 acorns each' },
    { id: 'calm', name: 'Calm', says: 'a quiet day' }
  ];
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(seed) {
    var a = seed | 0;
    return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function weatherOf(day) { return WEATHER[hash('wx' + day) % 4]; }

  // ---- the quest pool. n: the target. fit(s): shows today. c: the count it reads. ----
  function earnGoal(s) { return Math.max(500, Math.round(EARN_MIN * P.payMin(s))); }
  var POOL = [
    { id: 'taps', name: 'Do 40 chores', n: 40, c: 'taps' },   // a chore (a plot tap) counts; harvest rolls do not
    { id: 'earn', name: 'Earn pips today', c: 'earn' },
    { id: 'stop', name: 'Stop a farm event', n: 1, c: 'stops', fit: function (s) { return P.events.on(s); } },
    { id: 'visit2', name: 'Visit twice today', n: 2, c: 'visits', hint: '2 h apart' },
    { id: 'buy', name: 'Buy a shop level', n: 1, c: 'buys', fit: function (s) { return cheapUp(s) <= 120 * P.payMin(s); } },
    { id: 'trade', name: 'Make a trade', n: 1, c: 'trades', fit: function (s) { return s.life >= 2e8; } },
    { id: 'four', name: 'Roll four of a kind', n: 1, c: 'four', fit: function (s) { return P.nDice(s) >= 6; } },
    { id: 'six3', name: 'Roll three 6s at once', n: 1, c: 'six3', fit: function (s) { return P.nDice(s) >= 4; } },
    { id: 'run', name: 'Roll a run, 1 to 6', n: 1, c: 'run', fit: function (s) { return P.nDice(s) >= 6; } },
    { id: 'away4', name: 'Collect 4 h away', n: 1, c: 'away4', fit: function (s) { return s.lv.auto >= 1; } },
    { id: 'packet', name: 'Buy a seed packet', n: 1, c: 'packet', fit: function (s) { return s.lv.auto >= 1 && s.seeds < s.bag; } }
  ];
  var BY = {};
  POOL.forEach(function (q) { BY[q.id] = q; });
  function cheapUp(s) {
    var c = Infinity;
    P.UPGRADES.forEach(function (u) { var x = P.price(s, u.id); if (x != null && x < c) c = x; });
    P.events.GUARDS.forEach(function (g) { var x = P.events.guardPrice(s, g.id); if (x != null && x < c) c = x; });
    return c;
  }
  function fits(s, q) { return !q.fit || q.fit(s); }
  function target(s, q) { return q.id === 'earn' ? s.dq.goal : q.n; }
  function count(s, q) { return q.id === 'earn' ? Math.max(0, s.life - s.dq.life0) : s.dq.c[q.c] || 0; }
  function isDone(s, id) { return s.dq.done.indexOf(id) >= 0; }
  function rerolls(s) { return (s.perk.reroll ? 2 : 1) - s.dq.rr; }

  function blank() { return { day: '', list: [], done: [], rr: 0, chest: false, c: {}, life0: 0, goal: 0, seen: 0 }; }
  // A new day's set: 3 that fit the farm, picked from the date (the same set on a reload).
  function newDay(s, day) {
    var rng = rngOf(hash('dq' + day)), can = POOL.filter(function (q) { return fits(s, q); }), list = [];
    while (list.length < 3 && can.length) list.push(can.splice(Math.floor(rng() * can.length), 1)[0].id);
    var seen = s.dq ? s.dq.seen : 0;
    s.dq = blank();
    s.dq.day = day; s.dq.list = list; s.dq.life0 = s.life; s.dq.goal = earnGoal(s); s.dq.seen = seen;
  }
  // Call on open and on every tick: a later date starts a new set. An earlier date (clock set back) changes nothing.
  function rollover(s, day) {
    if (!s.dq.day || day > s.dq.day) { newDay(s, day); return true; }
    return false;
  }
  // Swap one unfinished quest for one that fits and is not in today's list.
  function reroll(s, i, rng) {
    var id = s.dq.list[i];
    if (id == null || isDone(s, id) || rerolls(s) <= 0) return null;
    var can = POOL.filter(function (q) { return fits(s, q) && s.dq.list.indexOf(q.id) < 0; });
    if (!can.length) return null;
    var q = can[Math.floor((rng || Math.random)() * can.length)];
    s.dq.list[i] = q.id; s.dq.rr++;
    return q;
  }
  // Pays the quests that reached their target, and the chest. Returns [{ type: 'quest'|'chest', q, pay, gold }].
  function settle(s) {
    var out = [];
    s.dq.list.forEach(function (id) {
      var q = BY[id];
      if (q && !isDone(s, id) && count(s, q) >= target(s, q)) {
        s.dq.done.push(id);
        var pay = Math.round(Q_MIN * P.payMin(s));
        P.earn(s, pay);
        out.push({ type: 'quest', q: q, pay: pay });
      }
    });
    if (!s.dq.chest && s.dq.list.length && s.dq.list.every(function (id) { return isDone(s, id); })) {
      s.dq.chest = true;
      var pay = Math.round(CHEST_MIN * P.payMin(s)), gold = 0;
      P.earn(s, pay);
      s.stamps++;
      if (s.stamps % STAMPS_GOLD === 0) { P.seeds.addGold(s, 1); gold = 1; }
      out.push({ type: 'chest', pay: pay, gold: gold, stamps: s.stamps });
    }
    if (out.length) P.checkGoals(s, null);
    return out;
  }
  // Something happened: a count goes up (taps, stops, buys, trades, packet, away4, visits) or a roll is looked at.
  function note(s, what, n) { s.dq.c[what] = (s.dq.c[what] || 0) + (n == null ? 1 : n); return settle(s); }
  function noteRoll(s, r) {
    var c = [0, 0, 0, 0, 0, 0, 0];
    r.faces.forEach(function (v) { c[v]++; });
    s.dq.c.taps = (s.dq.c.taps || 0) + (r.auto ? 0 : 1);
    if (Math.max.apply(null, c) >= 4) s.dq.c.four = 1;
    if (c[6] >= 3) s.dq.c.six3 = 1;
    if (c[1] && c[2] && c[3] && c[4] && c[5] && c[6]) s.dq.c.run = 1;
    return settle(s);
  }
  // An open (or coming back to the page): a visit counts when 2 h or more after the last counted one.
  function visit(s, now, awayMs) {
    if (!s.dq.seen || now - s.dq.seen >= VISIT_GAP || now < s.dq.seen) { s.dq.c.visits = (s.dq.c.visits || 0) + 1; s.dq.seen = now; }
    if (awayMs >= 4 * 3600e3) s.dq.c.away4 = 1;
    return settle(s);
  }

  function int(x, lo, hi) { x = +x; return isFinite(x) && x >= lo && x <= hi ? Math.floor(x) : null; }
  P.addPart({
    id: 'quests',
    fresh: function (s) { s.dq = blank(); s.stamps = 0; },
    read: function (s, o) {
      var st = int(o.stamps, 0, 1e6); if (st != null) s.stamps = st;
      var d = o.dq;
      if (!d || typeof d !== 'object' || typeof d.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(d.day) || !Array.isArray(d.list)) return;
      var q = blank();
      q.day = d.day;
      d.list.forEach(function (id) { if (BY[id] && q.list.indexOf(id) < 0 && q.list.length < 3) q.list.push(id); });
      if (Array.isArray(d.done)) d.done.forEach(function (id) { if (q.list.indexOf(id) >= 0 && q.done.indexOf(id) < 0) q.done.push(id); });
      q.rr = int(d.rr, 0, 2) || 0;
      q.chest = d.chest === true;
      if (d.c && typeof d.c === 'object') Object.keys(d.c).forEach(function (k) { if (/^[a-z0-9]{1,8}$/.test(k)) { var x = int(d.c[k], 0, 1e9); if (x != null) q.c[k] = x; } });
      ['life0', 'goal', 'seen'].forEach(function (k) { var x = num(d[k]); if (x != null) q[k] = x; });
      if (q.life0 > s.life) q.life0 = s.life;
      s.dq = q;
    },
    save: function (o, s) { o.dq = s.dq; o.stamps = s.stamps; },
    replant: function (n, s) {
      n.dq = JSON.parse(JSON.stringify(s.dq)); n.stamps = s.stamps;
    }
  });
  function num(x) { x = +x; return isFinite(x) && x >= 0 ? x : null; }

  var PFQuests = {
    Q_MIN: Q_MIN, CHEST_MIN: CHEST_MIN, STAMPS_GOLD: STAMPS_GOLD, VISIT_GAP: VISIT_GAP, WEATHER: WEATHER, POOL: POOL, BY: BY,
    weatherOf: weatherOf, hash: hash, rngOf: rngOf, earnGoal: earnGoal, fits: fits, target: target, count: count, isDone: isDone,
    rerolls: rerolls, newDay: newDay, rollover: rollover, reroll: reroll, settle: settle, note: note, noteRoll: noteRoll, visit: visit
  };
  P.quests = PFQuests;
  if (typeof module !== 'undefined' && module.exports) module.exports = PFQuests;
  else root.PFQuests = PFQuests;
})(typeof window !== 'undefined' ? window : globalThis);
