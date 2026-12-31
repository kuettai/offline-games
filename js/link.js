// Linked games hub (v1.223.0, offline-apps-design/linked-games/DESIGN.md section 7). Pure logic, no DOM: the page,
// js/stats.js and node tests (tests/logic-link.test.js) use it. One key, og.link.v1, owned by the Passport:
//   { v: 1, on, coins, life, day, hi, t: today's tally, stamps, dsticks, pages, wait: items to claim, iseq, hid, seq, seen, log }
// Games never call it: js/stats.js hands every Stats.record to OGLink.note, which pays Pip Pennies, lands stamps and
// puts Snaps and Spools in the Rewards box (wait). Claim posts them to the og.mail.v1 boxes (js/mail.js), and Pip Swap
// takes them with its own code, so no game writes another game's save. Pennies and stamps land at once.
// Every reader is strict: a bad field reads as empty. A clock set back pays nothing until it passes the latest day seen.
(function (root) {
  'use strict';
  var D = root.OGLinkData || (typeof require === 'function' ? require('./link-data.js') : null);
  var Mail = function () { return root.OGMail || (typeof require === 'function' ? require('./mail.js') : null); };
  var KEY = 'og.link.v1', DAY = /^\d{4}-\d\d-\d\d$/, MAXN = 1e6;
  var BY_STATS = {}, BY_ID = {}, PAGE_OF = {};
  // v1.321.0: a D.STATUS game counts only once its own status.js says it is out (not soon). Missing = not out.
  function live(id) {
    if ((D.STATUS || []).indexOf(id) < 0) return true;
    var st = root.OGGameStatus && root.OGGameStatus[id];
    if (!st && typeof module !== 'undefined' && module.exports) try { st = require('../games/' + id + '/status.js'); } catch (e) { st = null; }
    return !!st && !st.soon;
  }
  var GAMES = D.GAMES.filter(function (g) { return live(g[0]); });   // the rows that count now; use this, not D.GAMES
  GAMES.forEach(function (g) {
    var o = { id: g[0], page: g[1], name: g[2], glyph: g[3] };
    BY_ID[o.id] = o; (g[4] || [o.id]).forEach(function (s) { BY_STATS[s] = o; });
    (PAGE_OF[o.page] = PAGE_OF[o.page] || []).push(o.id);
  });
  var ITEM = {}; D.ITEMS.forEach(function (it) { ITEM[it.id] = it; });
  var OPEN = {}, LOOK = {}; D.OPENS.forEach(function (o) { OPEN[o.u] = o; }); D.LOOKS.forEach(function (o) { LOOK[o.id] = o; });
  var QID = /^[a-z0-9-]{1,12}$/, LVID = /^[A-Za-z0-9-]{1,8}$/, MKEY = /^([a-z]+\.[a-z]+)\.[a-z0-9-]{1,16}$/;

  function today(d) { d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function num(x) { x = +x; return isFinite(x) && x > 0 ? Math.min(MAXN, Math.floor(x)) : 0; }
  function ids(a, ok) { return Array.isArray(a) ? a.filter(function (x, i) { return ok(x) && a.indexOf(x) === i; }) : []; }
  function isGame(x) { return typeof x === 'string' && !!BY_ID[x]; }
  function isPage(x) { return typeof x === 'string' && !!PAGE_OF[x]; }
  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function tally(t) {
    t = obj(t);
    return { coins: Math.min(D.CAP, num(t.coins)), win: ids(t.win, isGame), daily: ids(t.daily, isGame), cat3: ids(t.cat3, isPage),
      snap: t.snap ? 1 : 0, spool: t.spool ? 1 : 0, buy: Math.min(D.BUY_CAP, num(t.buy)), trade: t.trade ? 1 : 0, hbuy: Math.min(D.HINT_BUY, num(t.hbuy)) };
  }
  function fresh() {
    return { v: 1, on: 1, coins: 0, life: 0, day: '', hi: '', t: tally(), stamps: {}, dsticks: {}, pages: {}, wait: {}, iseq: 0, hid: null, seq: 0, seen: 0, log: [],
      open: {}, looks: {}, marks: {}, rails: {}, prog: { carpark: [] },   // v1.226.0 Phase 2
      tour: null, streak: { n: 0, best: 0, last: '', frz: 0, off: '', days: [], ice: [] }, hint: 0,   // v1.227.0 Phase 3 (js/link-week.js)
      pd: {}, pdd: {}, dn: 0, town: {}, own: {}, wear: { hat: '', coat: '', badge: '' }, late: { open: {}, done: {} },   // v1.228.0 Phase 4 (js/link-town.js)
      cf: {}, bp: 0, pin: '', title: '', fw: { wk: '', n: 0, d: '', dn: 0 }, fs: {},   // v1.229.0 Phase 5 (js/link-collect.js)
      frame: '',   // v1.232.0 Phase 6: the worn frame (js/link-collect.js wearFrame)
      early: {}, tried: { day: '', id: '', done: 0 }, tf: { g: '', d: '', wk: '' },   // v1.230.0 Phase 5.1 (js/link-collect.js, js/link-town.js)
      fz: { id: '', y: 0, n: 0, g: [], d: '', dn: 0 }, fy: {},
      hx: [], hm: {} };   // v1.252.0 History (js/history.js): dated Town builds and other firsts the log forgets, Penny milestones   // v1.239.0 Phase 8 seasonal festivals (js/link-fest.js)   // v1.230.0 Phase 5.1 (js/link-collect.js, js/link-town.js)
  }
  // v1.227.0: later parts of OGLink (js/link-week.js, v1.228.0 js/link-town.js) hook into clean, note and mark here:
  // { clean(o, s), note(s, statsId, r, d, out, res), mark(s, d, out) }.
  var EXT = [];
  // The save, cleaned: unknown ids drop, bad numbers read as 0. Another v or junk starts fresh.
  function clean(o) {
    var s = fresh();
    if (!o || typeof o !== 'object' || o.v !== 1) return s;
    s.on = o.on === 0 ? 0 : 1;
    s.coins = num(o.coins); s.life = Math.max(num(o.life), s.coins);
    s.day = DAY.test(o.day) ? o.day : ''; s.hi = DAY.test(o.hi) ? o.hi : s.day;
    s.t = tally(o.t);
    var st = obj(o.stamps); Object.keys(st).forEach(function (g) { if (isGame(g) && DAY.test(st[g])) s.stamps[g] = st[g]; });
    var ds = obj(o.dsticks); Object.keys(ds).forEach(function (g) { var a = ids(ds[g], function (d) { return DAY.test(d); }).slice(-D.STICKS); if (isGame(g) && a.length) s.dsticks[g] = a; });
    var pg = obj(o.pages); Object.keys(pg).forEach(function (p) { if (isPage(p) && DAY.test(pg[p])) s.pages[p] = pg[p]; });
    var w = obj(o.wait); D.ITEMS.forEach(function (it) { var n = num(w[it.id]); if (n) s.wait[it.id] = Math.min(999, n); });
    // v1.226.0 Phase 2: opens (keys of D.OPENS), looks, milestones, Pip Rails quests a world, Car Park levels toward Last Grudge.
    var op = obj(o.open); D.OPENS.forEach(function (x) { if (DAY.test(op[x.key])) s.open[x.key] = op[x.key]; });
    var lk = obj(o.looks); D.LOOKS.forEach(function (x) { if (DAY.test(lk[x.id])) s.looks[x.id] = lk[x.id]; });
    var mk = obj(o.marks); Object.keys(mk).forEach(function (k) { var m = MKEY.exec(k); if (m && D.MARKS[m[1]] && DAY.test(mk[k])) s.marks[k] = mk[k]; });
    var rl = obj(o.rails); Object.keys(D.RAILS).forEach(function (wd) { var a = ids(rl[wd], function (q) { return typeof q === 'string' && QID.test(q); }).slice(0, D.RAILS_PER); if (a.length) s.rails[wd] = a; });
    s.prog.carpark = ids(obj(o.prog).carpark, function (q) { return typeof q === 'string' && LVID.test(q); }).slice(0, D.CARPARK_N);
    s.seq = num(o.seq); s.iseq = Math.min(s.seq, num(o.iseq)); s.seen = Math.min(s.seq, num(o.seen));
    var h = obj(o.hid); if (DAY.test(h.d)) s.hid = { s: Math.min(s.seq, num(h.s)), d: h.d };
    if (Array.isArray(o.log)) s.log = o.log.filter(function (e) {
      return e && typeof e === 'object' && num(e.s) && num(e.s) <= s.seq && DAY.test(e.d) && typeof e.k === 'string' && /^[a-z0-9]{1,8}$/.test(e.k) && isFinite(+e.n);
    }).map(function (e) {
      var x = { s: num(e.s), d: e.d, k: e.k, n: Math.round(+e.n) };
      if (typeof e.g === 'string' && /^[a-z0-9-]{1,16}$/.test(e.g)) x.g = e.g;
      if (Array.isArray(e.w)) x.w = e.w.filter(function (y) { return typeof y === 'string' && /^[a-z0-9]{1,8}$/.test(y); }).slice(0, 4);
      return x;
    }).slice(-D.LOG_MAX);
    EXT.forEach(function (x) { if (x.clean) x.clean(o, s); });
    cleanHistory(o, s);
    return s;
  }
  // ---- v1.252.0 History (offline-apps-design/new-ideas/reward-loop/DESIGN.md). hx: [{ d, k, g, n }] for the kinds in
  // HX_KINDS (n: the Town stage for a build, else the Pennies), newest last, HX_MAX kept. hm: { e100: day | 'b', s50: ... }
  // Pennies earned (life) and spent (life - coins) milestones; 'b' = passed before History came (no day kept then).
  var HX_KINDS = ['build', 'tourall', 'streak', 'late', 'tfree', 'season', 'early'], HX_MAX = 300;
  var EARN = [50, 100, 250, 500, 1000, 2500, 5000, 10000], SPEND = [50, 100, 250, 500, 1000, 2500, 5000];
  function cleanHistory(o, s) {
    if (Array.isArray(o.hx)) s.hx = o.hx.filter(function (e) {
      return e && typeof e === 'object' && DAY.test(e.d) && HX_KINDS.indexOf(e.k) >= 0 && typeof e.g === 'string' && /^[a-z0-9-]{1,16}$/.test(e.g) && isFinite(+e.n);
    }).map(function (e) { return { d: e.d, k: e.k, g: e.g, n: Math.round(+e.n) }; }).slice(-HX_MAX);
    var hm = o.hm && typeof o.hm === 'object' && !Array.isArray(o.hm) ? o.hm : null;
    if (!hm) {
      // The first read after the update: what the old 40-line log still has goes into hx with its day; milestones
      // already passed are 'b'. Stamps, Pennies and items are not touched.
      s.log.forEach(function (e) { if (HX_KINDS.indexOf(e.k) >= 0 && e.g) s.hx.push({ d: e.d, k: e.k, g: e.g, n: e.k === 'build' ? 0 : e.n }); });
      milestones(s, 'b');
      return;
    }
    Object.keys(hm).forEach(function (k) { if (/^[es]\d{1,6}$/.test(k) && (hm[k] === 'b' || DAY.test(hm[k]))) s.hm[k] = hm[k]; });
  }
  function milestones(s, d) {
    var spent = Math.max(0, s.life - s.coins);
    EARN.forEach(function (n) { if (s.life >= n && !s.hm['e' + n]) s.hm['e' + n] = d; });
    SPEND.forEach(function (n) { if (spent >= n && !s.hm['s' + n]) s.hm['s' + n] = d; });
  }
  function read(store) { var o = null; try { o = JSON.parse(store.getItem(KEY)); } catch (e) { o = null; } return clean(o); }
  function write(store, s) { try { store.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function log(s, e) {
    s.seq++; e.s = s.seq; s.log.push(e); if (s.log.length > D.LOG_MAX) s.log = s.log.slice(-D.LOG_MAX);
    // v1.252.0 History: every Penny change is logged, so milestones get their day here.
    if (DAY.test(e.d)) {
      if (HX_KINDS.indexOf(e.k) >= 0 && e.g) { s.hx.push({ d: e.d, k: e.k, g: e.g, n: e.k === 'build' ? (s.town && s.town[e.g]) || 0 : e.n }); if (s.hx.length > HX_MAX) s.hx = s.hx.slice(-HX_MAX); }
      milestones(s, e.d);
    }
    return e;
  }
  // Moves the tally to day d. False when the clock is behind the latest day seen (nothing pays).
  function roll(s, d) {
    if (s.hi && d < s.hi) return false;
    if (s.day !== d) { s.day = d; s.t = tally(); }
    s.hi = d;
    return true;
  }
  function pay(s, n, capped) {
    var give = capped ? Math.max(0, Math.min(n, D.CAP - s.t.coins)) : n;
    if (capped) s.t.coins += give;
    s.coins = Math.min(MAXN, s.coins + give); s.life = Math.min(MAXN, s.life + give);
    return give;
  }
  function addWait(s, id, d, why) { s.wait[id] = Math.min(999, (s.wait[id] || 0) + 1); var e = log(s, { d: d, k: id, n: 1, w: [why] }); s.iseq = e.s; }

  // v1.226.0 Phase 2: what a won record opens in another game (D.OPENS u ids). Car Park counts different levels (r.link).
  var TWO = ['chess', 'xiangqi', 'animalchess', 'gomoku'];
  function wins(s, statsId, r) {
    var x = obj(r.extra), lv = String(r.level == null ? '' : r.level), out = [];
    if (TWO.indexOf(statsId) >= 0 && (x.medium || x.hard)) out.push('temper');
    if (statsId === 'word' && +x.guesses >= 1 && +x.guesses <= 4) out.push('steady');
    if (statsId === 'nonogram' && /^[sh]10$/.test(lv) && !x.random) out.push('bloom');
    if (statsId === 'sudoku' && x.challenge === true && !x.assist && +x.mistakes >= 0 && +x.mistakes <= 2) out.push('marked');
    if (statsId === 'target' && lv === 'l2') out.push('tally');
    if ((statsId === 'anglehunt' || statsId === 'shapearea') && (lv === 'l6' || lv === 'lC')) out.push('ruler');
    if (statsId === 'carpark' && !r.daily && D.CARPARK_BANDS.indexOf(lv) >= 0 && typeof r.link === 'string' && LVID.test(r.link)) {
      var cp = s.prog.carpark;
      if (cp.length < D.CARPARK_N && cp.indexOf(r.link) < 0) cp.push(r.link);
      if (cp.length >= D.CARPARK_N) out.push('spite');
    }
    return out;
  }
  // Opens u (once): the flag the other game reads, and a log line. True when it is new.
  function opens(s, u, d) {
    var o = OPEN[u];
    if (!o || s.open[o.key]) return false;
    s.open[o.key] = d; log(s, { d: d, g: u, k: 'open', n: 0 });
    return true;
  }
  function looks(s, id, d) { if (!LOOK[id] || s.looks[id]) return false; s.looks[id] = d; log(s, { d: d, g: id, k: 'look', n: 0 }); return true; }

  // v1.237.0 Pip Porch (D.STAMP_ONLY): its first finished talk, or the record that brings its journal to 3 days
  // (r.days), lands the stamp with 0 Pennies, once. Nothing else: no first win, daily, page, tour, town or opens.
  function stampOnly(store, s, g, r, d, out) {
    var ok = r.level !== 'journal' || +r.days >= 3;
    if (!ok || s.stamps[g.id]) { write(store, s); return null; }
    s.stamps[g.id] = d; out.stamp = true;
    log(s, { d: d, g: g.id, k: 'stamp', n: 0 });
    return write(store, s) ? out : null;
  }
  // One Stats.record. Returns what it paid ({ coins, stamp, page, snap, spool, game, open: [u] }) or null (off, a loss, clock back, unknown game).
  function note(store, statsId, r, now) {
    r = r || {};
    var g = BY_STATS[statsId], res = r.result === 'win' ? 'win' : r.result === 'loss' ? 'loss' : 'end';
    if (!g || res === 'loss' || !store) return null;
    var s = read(store);
    if (!s.on) return null;
    var d = today(now);
    if (!roll(s, d)) return null;
    var out = { game: g.id, coins: 0, stamp: false, page: '', snap: 0, spool: 0, daily: false, open: [] }, why = [], c = 0, n;
    if (D.STAMP_ONLY.indexOf(g.id) >= 0) return stampOnly(store, s, g, r, d, out);
    if (res === 'win') wins(s, statsId, r).forEach(function (u) { if (opens(s, u, d)) out.open.push(u); });
    if (!s.stamps[g.id]) {
      s.stamps[g.id] = d; pay(s, D.PAY.stamp, false); out.stamp = true; out.coins += D.PAY.stamp;
      log(s, { d: d, g: g.id, k: 'stamp', n: D.PAY.stamp });
      var pg = g.page, all = PAGE_OF[pg].every(function (id) { return s.stamps[id] || D.STAMP_ONLY.indexOf(id) >= 0; });
      if (all && !s.pages[pg]) { s.pages[pg] = d; pay(s, D.PAY.page, false); out.page = pg; out.coins += D.PAY.page; log(s, { d: d, g: pg, k: 'page', n: D.PAY.page }); }
    }
    if (s.t.win.indexOf(g.id) < 0) {
      // v1.229.0: the festival week's group pays +1 more on this first win (js/link-collect.js)
      var fb = P.firstBonus ? P.firstBonus(s, g.id, d, res) : 0;
      s.t.win.push(g.id); n = pay(s, D.PAY.first + fb, true); if (n) { c += n; why.push('first'); if (fb && n > D.PAY.first) { why.push('fest'); out.fb = n - D.PAY.first; } }
    }
    if (r.daily && res === 'win' && s.t.daily.indexOf(g.id) < 0) {
      out.daily = true;
      s.t.daily.push(g.id);
      var sticks = s.dsticks[g.id] || (s.dsticks[g.id] = []);
      if (sticks.indexOf(d) < 0) { sticks.push(d); s.dsticks[g.id] = sticks.slice(-D.STICKS); }
      n = pay(s, D.PAY.daily, true); if (n) { c += n; why.push('daily'); }
      var inPage = s.t.daily.filter(function (id) { return BY_ID[id].page === g.page; }).length;
      if (inPage >= 3 && s.t.cat3.indexOf(g.page) < 0) { s.t.cat3.push(g.page); n = pay(s, D.PAY.cat3, true); if (n) { c += n; why.push('cat3'); } }
      if (g.page === D.MATHS) {
        if (!s.t.snap) { s.t.snap = 1; addWait(s, 'snap', d, g.id); out.snap = 1; }
        if (inPage >= D.SPOOL_AT && !s.t.spool) { s.t.spool = 1; addWait(s, 'spool', d, 'three'); out.spool = 1; }
      }
    }
    if (c) { log(s, { d: d, g: g.id, k: 'coin', n: c, w: why }); out.coins += c; }
    EXT.forEach(function (x) { if (x.note) x.note(s, statsId, r, d, out, res); });
    if (!out.coins && !out.snap && !out.spool && !out.daily && !out.open.length && !(out.tour && out.tour.length) && !(out.wear && out.wear.length) && !out.late && !(out.fest && out.fest.got) && !(out.season && out.season.done) && !out.tfree) { write(store, s); return null; }
    return write(store, s) ? out : null;
  }

  // v1.226.0 Phase 2: a game's one-line hook (js/stats.js Stats.link). Pays once a key, outside the day cap:
  //   ('pipswap', 'boss.w2') a milestone (D.MARKS); ('pipfarm', 'trade') the Trade row, once a day;
  //   ('piprails', 'q.<world>.<quest id>') a solo quest met: the world's prizes at 2, 4 and 8 (D.RAILS), all 40 (D.RAILS_ALL).
  // Returns { game, coins, open: [u], looks: [id], trade } or null (off, clock back, nothing new, bad key).
  function mark(store, game, key, now) {
    if (!store || typeof game !== 'string' || typeof key !== 'string') return null;
    var s = read(store), d = today(now);
    if (!s.on || !roll(s, d)) return null;
    var out = { game: game, coins: 0, open: [], looks: [], trade: false }, n;
    var prize = function (p, why) {
      if (p.coins) { pay(s, p.coins, false); out.coins += p.coins; log(s, { d: d, g: game, k: 'mark', n: p.coins, w: [why] }); }
      if (p.open && opens(s, p.open, d)) out.open.push(p.open);
      if (p.look && looks(s, p.look, d)) out.looks.push(p.look);
    };
    if (game === 'pipfarm' && key === 'trade') {
      if (s.t.trade) return null;
      s.t.trade = 1; pay(s, D.TRADE, false); out.coins = D.TRADE; out.trade = true;
      log(s, { d: d, g: 'pipfarm', k: 'mark', n: D.TRADE, w: ['trade'] });
    } else if (game === 'piprails') {
      var q = /^q\.([a-z]+)\.([a-z0-9-]{1,12})$/.exec(key), list = q && D.RAILS[q[1]];
      if (!list) return null;
      var a = s.rails[q[1]] || (s.rails[q[1]] = []);
      if (a.indexOf(q[2]) >= 0 || a.length >= D.RAILS_PER) return null;
      a.push(q[2]);
      list.forEach(function (p) { if (a.length === p.n) prize(p, 'q' + q[1].slice(0, 7)); });
      n = 0; Object.keys(s.rails).forEach(function (wd) { n += s.rails[wd].length; });
      if (n === D.RAILS_ALL.n) prize(D.RAILS_ALL, 'qall');
    } else {
      var full = game + '.' + key, m = MKEY.exec(full);
      if (!m || !D.MARKS[m[1]] || s.marks[full]) return null;
      s.marks[full] = d; prize({ coins: D.MARKS[m[1]] }, key.split('.')[0].slice(0, 8));
    }
    EXT.forEach(function (x) { if (x.mark) x.mark(s, d, out); });   // v1.228.0: a keepsake can bring a Pip look
    return write(store, s) ? out : null;
  }
  // Is an open key set ('dice.pact.p-temper', 'bugpath.box.tally')? Off keeps what is open.
  function isOpen(store, key) { try { return !!read(store).open[key]; } catch (e) { return false; } }
  function openKeys(store) { try { return read(store).open; } catch (e) { return {}; } }
  // Rows of the Phase 2 opens for the Passport: { u, name, what, task, go, game, day }.
  function opensOf(s) { return D.OPENS.map(function (o) { return { u: o.u, name: o.name, what: o.what, task: o.task, go: o.go, game: o.game, key: o.key, day: s.open[o.key] || '' }; }); }

  function waiting(s) { var n = 0; D.ITEMS.forEach(function (it) { n += s.wait[it.id] || 0; }); return n; }
  // The Home Rewards card shows when items wait, unless x hid it today and no item came since.
  function cardShown(s, now) {
    if (!s.on || !waiting(s)) return false;
    return !(s.hid && s.hid.d === today(now) && s.iseq <= s.hid.s);
  }
  // x: hides the card for now. Nothing is lost; it comes back with a new item, or the next day.
  function hide(store, now) { var s = read(store); s.hid = { s: s.iseq, d: today(now) }; return write(store, s); }
  // Posts n of an item to its game's mail box, then saves s. A failed save takes the mail back, so nothing pays twice.
  function post(store, s, box, n) {
    var M = Mail(), was = null;
    if (!M) return false;
    try { was = store.getItem(M.KEY); } catch (e) { was = null; }
    if (!M.send(store, box, n)) return false;
    if (write(store, s)) return true;
    try { if (was == null) store.removeItem(M.KEY); else store.setItem(M.KEY, was); } catch (e) { /* nothing more to do */ }
    return false;
  }
  // Claims waiting items: id ('snap', 'spool'), 'all', or a game id ('pipswap': what waits for it). Returns { id: n }.
  function claim(store, which, now) {
    var got = {}, s = read(store);
    D.ITEMS.forEach(function (it) {
      if (which !== 'all' && which !== it.id && which !== it.game) return;
      var n = s.wait[it.id] || 0;
      if (!n) return;
      var t = clean(JSON.parse(JSON.stringify(s)));
      delete t.wait[it.id];
      log(t, { d: today(now), g: it.id, k: 'claim', n: n });
      if (!waiting(t)) t.seen = t.seq;
      if (post(store, t, it.box, n)) { got[it.id] = n; s = t; }
    });
    return got;
  }
  function markSeen(store) { var s = read(store); s.seen = s.seq; return write(store, s); }
  // Rows for the Rewards card, newest first: items waiting (Claim), then Pennies and stamps since it was last cleared (Added).
  function rows(s) {
    var out = [];
    D.ITEMS.forEach(function (it) {
      var n = s.wait[it.id] || 0;
      if (!n) return;
      var last = null;
      for (var i = s.log.length - 1; i >= 0; i--) if (s.log[i].k === it.id) { last = s.log[i]; break; }
      out.push({ kind: 'item', id: it.id, n: n, s: last ? last.s : 0, why: last && last.w ? last.w[0] : '' });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    for (var j = s.log.length - 1; j >= 0; j--) {
      var e = s.log[j];
      if (e.s <= s.seen) break;
      if (e.k === 'coin' || e.k === 'stamp' || e.k === 'page' || e.k === 'open' || e.k === 'look' || e.k === 'mark' || e.k === 'wear') out.push({ kind: e.k, g: e.g, n: e.n, s: e.s, why: e.w ? e.w.join(',') : '' });
    }
    return out;
  }
  // The Passport shop: Pennies for a Pip Swap item, posted to its mail box. { ok, why: 'off' | 'cap' | 'coins' | 'mail' }.
  function buy(store, id, now) {
    var it = null; D.SHOP.forEach(function (x) { if (x.id === id) it = x; });
    var s = read(store), d = today(now);
    if (!it) return { ok: false, why: 'item' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!roll(s, d)) return { ok: false, why: 'clock' };
    if (s.t.buy >= D.BUY_CAP) return { ok: false, why: 'cap' };
    if (s.coins < it.price) return { ok: false, why: 'coins' };
    s.coins -= it.price; s.t.buy++;
    log(s, { d: d, g: it.id, k: 'buy', n: -it.price });
    return post(store, s, it.box, 1) ? { ok: true, coins: s.coins, left: D.BUY_CAP - s.t.buy } : { ok: false, why: 'mail' };
  }
  // The Configuration switch. Off: nothing new comes in; coins, stamps and waiting items stay.
  function setOn(store, on) { var s = read(store); s.on = on ? 1 : 0; return write(store, s); }
  function isOn(store) { try { return read(store).on === 1; } catch (e) { return true; } }
  // Today's numbers for the Passport (a tally from an older day reads as 0).
  function todayOf(s, now) {
    var d = today(now), t = s.day === d ? s.t : tally();
    var maths = t.daily.filter(function (id) { return BY_ID[id].page === D.MATHS; }).length;
    return { coins: t.coins, cap: D.CAP, maths: maths, snap: t.snap, spool: t.spool, buys: D.BUY_CAP - t.buy };
  }

  var OGLink = { KEY: KEY, DATA: D, GAMES: GAMES, BY_ID: BY_ID, BY_STATS: BY_STATS, PAGE_OF: PAGE_OF, ITEM: ITEM, today: today, fresh: fresh, clean: clean,
    read: read, write: write, note: note, waiting: waiting, cardShown: cardShown, hide: hide, claim: claim, markSeen: markSeen, rows: rows,
    buy: buy, setOn: setOn, isOn: isOn, todayOf: todayOf, mark: mark, isOpen: isOpen, openKeys: openKeys, opensOf: opensOf, OPEN: OPEN, LOOK: LOOK,
    HX: { KINDS: HX_KINDS, MAX: HX_MAX, EARN: EARN, SPEND: SPEND } };
  // Shared with later parts only (not enumerable, so Object.keys(OGLink) does not change).
  var P = { EXT: EXT, num: num, obj: obj, roll: roll, pay: pay, log: log, BY_STATS: BY_STATS };
  Object.defineProperty(OGLink, '_p', { value: P });
  if (typeof module !== 'undefined' && module.exports) { module.exports = OGLink; require('./link-week.js'); require('./link-town.js'); require('./link-collect.js'); require('./link-fest.js'); }   // node: parts 2-5 too
  else root.OGLink = OGLink;
})(typeof window !== 'undefined' ? window : globalThis);
