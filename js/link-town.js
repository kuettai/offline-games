// Linked games Phase 4 (v1.228.0, offline-apps-design/linked-games/phase4/NOTES.md): part 3 of OGLink, after
// js/link-week.js. Pure logic, no DOM. Play days a game (a local day with a win or a finished game there), Pip Town
// (one lot a game: Build, Light up, Raise the flag, bought with Pennies), the Pip avatar wardrobe (bought or earned
// in games; looks only, no game reads it) and missed dailies (a ticket for a recent daily; its win puts a late stick).
// v1.230.0 (Phase 5.1): a big win (D.BIG) gives its game's lot a free next stage, 1 a week, one held (tf).
// Save fields: og.link.v1 pd, pdd, dn, town, own, wear, late, t.lbuy, tf. Off pauses counts, earned looks and buys; all you own stays.
(function (root) {
  'use strict';
  var L = typeof module !== 'undefined' && module.exports ? require('./link.js') : root.OGLink;
  var P = L && L._p;
  if (!P || P.town) return;
  P.town = 1;
  var D = L.DATA, num = P.num, obj = P.obj, BY_ID = L.BY_ID;
  var DAY = /^\d{4}-\d\d-\d\d$/;
  var WEAR = {}; D.WEAR.forEach(function (w) { w.slot = w.id.split('.')[1]; WEAR[w.id] = w; });
  var STAGES = D.TOWN_STAGES;

  function utc(d) { var a = d.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); }
  function add(d, n) { var x = new Date(utc(d) + n * 864e5); var z = function (k) { return (k < 10 ? '0' : '') + k; }; return x.getUTCFullYear() + '-' + z(x.getUTCMonth() + 1) + '-' + z(x.getUTCDate()); }
  function isGame(g) { return typeof g === 'string' && !!BY_ID[g]; }
  function days(list) { return Array.isArray(list) ? list.filter(function (x, i) { return DAY.test(x) && list.indexOf(x) === i; }).sort() : []; }
  // The play days we already know for an old save: the stamp day and the daily sticks.
  function known(s, g) { var a = (s.dsticks[g] || []).slice(); if (s.stamps[g]) a.push(s.stamps[g]); return days(a).length; }

  // A wardrobe item's progress: [have, need].
  function prog(s, w) {
    var n = w.need;
    if (!n) return [0, 0];
    if (n.pd) { var h = 0; n.pd.forEach(function (g) { h += s.pd[g] || 0; }); return [Math.min(h, n.n), n.n]; }
    if (n.dn) return [Math.min(s.dn, n.dn), n.dn];
    if (n.stamps) return [Math.min(Object.keys(s.stamps).length, n.stamps), n.stamps];
    if (n.pages) return [Math.min(Object.keys(s.pages).length, n.pages), n.pages];
    if (n.look) return [s.looks[n.look] ? 1 : 0, 1];
    if (n.fest) return P.festRoute ? P.festRoute({ s: s, d: L.today() }, n.fest) : [0, 1];   // v1.239.0 Phase 8 (js/link-fest.js)
    return [0, 1];
  }
  // Earned items whose task is met land at once (Phase 5 adds a Ready / Claim step). Returns the new ids.
  function earn(s, d) {
    var got = [];
    D.WEAR.forEach(function (w) {
      if (!w.need || s.own[w.id]) return;
      var x = prog(s, w);
      if (x[0] < x[1]) return;
      s.own[w.id] = d; got.push(w.id);
      P.log(s, { d: d, g: w.id.split('.')[2], k: 'wear', n: 0 });
    });
    return got;
  }

  P.EXT.push({
    clean: function (o, s) {
      var pd = obj(o.pd), pdd = obj(o.pdd), tw = obj(o.town), own = obj(o.own), wear = obj(o.wear), late = obj(o.late);
      s.pd = {}; s.pdd = {}; s.town = {}; s.own = {}; s.wear = { hat: '', coat: '', badge: '' };
      L.GAMES.forEach(function (row) {
        var g = row[0], n = Math.min(D.PD_MAX, Math.max(num(pd[g]), known(s, g)));
        if (n) s.pd[g] = n;
        if (DAY.test(pdd[g])) s.pdd[g] = pdd[g];
        var st = Math.min(3, num(tw[g]));
        if (st && s.stamps[g]) s.town[g] = st;   // no stamp, no building
      });
      var dn = 0; Object.keys(s.dsticks).forEach(function (g) { dn += s.dsticks[g].length; });
      s.dn = Math.min(1e6, Math.max(num(o.dn), dn));
      D.WEAR.forEach(function (w) { if (DAY.test(own[w.id])) s.own[w.id] = own[w.id]; });
      D.SLOTS.forEach(function (k) { var id = wear[k]; if (typeof id === 'string' && WEAR[id] && WEAR[id].slot === k && s.own[id]) s.wear[k] = id; });
      var op = obj(late.open), dn2 = obj(late.done);
      s.late = { open: {}, done: {} };
      D.LATE_GAMES.forEach(function (g) {
        if (DAY.test(op[g])) s.late.open[g] = op[g];
        var a = days(dn2[g]).slice(-D.LATE_DAYS);
        if (a.length) s.late.done[g] = a;
      });
      s.t.lbuy = Math.min(D.LATE_BUY, num(obj(o.t).lbuy));
      var tf = obj(o.tf);
      s.tf = { g: isGame(tf.g) ? tf.g : '', d: DAY.test(tf.d) ? tf.d : '', wk: DAY.test(tf.wk) ? tf.wk : '' };
    },
    note: function (s, statsId, r, d, out, res) {
      var g = P.BY_STATS[statsId].id;
      out.wear = []; out.late = '';
      if (s.pdd[g] !== d) { s.pdd[g] = d; s.pd[g] = Math.min(D.PD_MAX, (s.pd[g] || 0) + 1); out.pd = s.pd[g]; }
      if (out.daily) s.dn++;
      // A late daily won: the ticket's day gets a late stick. It is a plain win: no daily tick, no daily pay.
      var lt = obj(r.extra).late;
      if (res === 'win' && !r.daily && typeof lt === 'string' && s.late.open[g] === lt) {
        delete s.late.open[g];
        s.late.done[g] = days((s.late.done[g] || []).concat([lt])).slice(-D.LATE_DAYS);
        out.late = lt;
        P.log(s, { d: d, g: g, k: 'late', n: 0 });
      }
      out.wear = earn(s, d);
      // v1.230.0 a big win: a free next stage for this game's lot (1 a week, one held, not past the Flag)
      if (res === 'win' && isBig(statsId, r) && !s.tf.g && s.tf.wk !== monday(d) && (s.town[g] || 0) < 3) {
        s.tf = { g: g, d: d, wk: monday(d) }; out.tfree = g;
        P.log(s, { d: d, g: g, k: 'tfree', n: 0 });
      }
    },
    mark: function (s, d, out) { out.wear = earn(s, d); }   // the Banner hat comes with a Pip Rails keepsake
  });

  // The Monday of day d's week (local days as YYYY-MM-DD).
  function monday(d) { return add(d, -((new Date(utc(d)).getUTCDay() + 6) % 7)); }
  // Is this won record a big win (D.BIG)?
  function isBig(statsId, r) {
    var x = obj(r.extra), lv = String(r.level == null ? '' : r.level);
    return D.BIG.some(function (b) {
      if (b.st.indexOf(statsId) < 0) return false;
      if (b.ex) return !!x[b.ex];
      if (b.lv) return b.lv.test(lv);
      if (b.exlv) return +x.level >= b.exlv;
      return false;
    });
  }
  // A spend: the switch, the clock, the check f(s, d, true) (a why to refuse), the price, then f(s, d, false) and a log line.
  function spend(store, now, price, k, g, f) {
    var s = L.read(store), d = L.today(now);
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    var no = f(s, d, true);
    if (no) return { ok: false, why: no };
    if (s.coins < price) return { ok: false, why: 'coins' };
    s.coins -= price; f(s, d, false);
    P.log(s, { d: d, g: g, k: k, n: -price });
    return L.write(store, s) ? { ok: true, coins: s.coins, s: s } : { ok: false, why: 'save' };
  }

  // ---- Pip Town
  // The next stage of a game's lot: { stage, name, price, days, ok, why: 'stamp' | 'days' | 'top' | '' }.
  function nextOf(s, g) {
    var st = s.town[g] || 0, x = STAGES[st + 1];
    if (!x) return { stage: 4, name: '', price: 0, days: 0, ok: false, why: 'top' };
    var why = st === 0 && !s.stamps[g] ? 'stamp' : (s.pd[g] || 0) < x.days ? 'days' : '', free = s.tf && s.tf.g === g;
    return { stage: st + 1, name: x.name, price: free ? 0 : x.price, full: x.price, free: !!free, days: x.days, ok: !why, why: why };
  }
  // Builds or grows game g one stage. { ok, coins, stage } or { ok: false, why: 'off' | 'clock' | 'game' | 'stamp' | 'days' | 'top' | 'coins' }.
  function build(store, g, now) {
    if (!isGame(g)) return { ok: false, why: 'game' };
    var nx = nextOf(L.read(store), g);
    var r = spend(store, now, nx.price || 0, 'build', g, function (s, d, check) {
      var x = nextOf(s, g);
      if (check) return x.why;
      s.town[g] = x.stage;
      if (x.free) s.tf.g = '';   // v1.230.0 the free stage is used
    });
    if (r.ok) r.stage = r.s.town[g];
    return r;
  }
  // For the Town page: streets in Passport page order. { built, all, ready, streets: [{ page, name, kind, built, lots: [...] }] }.
  function townOf(s) {
    var out = { built: 0, all: 0, ready: 0, flags: 0, streets: [] };
    D.PAGES.forEach(function (pg) {
      var k = D.TOWN_KINDS[pg.id], st = { page: pg.id, name: pg.name, kind: k.kind, kname: k.name, built: 0, lots: [] };
      (L.PAGE_OF[pg.id] || []).forEach(function (g, i) {
        var stage = s.town[g] || 0, nx = nextOf(s, g), x = BY_ID[g];
        st.lots.push({ id: g, name: x.name, glyph: x.glyph, i: i, stage: stage, stamp: !!s.stamps[g], pd: s.pd[g] || 0, next: nx });
        out.all++;
        if (stage) { st.built++; out.built++; }
        if (stage === 3) out.flags++;
        if (nx.ok && s.coins >= nx.price) out.ready++;
      });
      out.streets.push(st);
    });
    return out;
  }
  // The newest buildings for the Home strip (log order, then page order): [{ id, stage, kind, i, glyph }].
  function recent(s, n) {
    var seen = {}, list = [];
    for (var j = s.log.length - 1; j >= 0; j--) { var e = s.log[j]; if (e.k === 'build' && s.town[e.g] && !seen[e.g]) { seen[e.g] = 1; list.push(e.g); } }
    L.GAMES.forEach(function (row) { if (s.town[row[0]] && !seen[row[0]]) list.push(row[0]); });
    return list.slice(0, n).map(function (g) { var x = BY_ID[g]; return { id: g, stage: s.town[g], kind: D.TOWN_KINDS[x.page].kind, i: L.PAGE_OF[x.page].indexOf(g), glyph: x.glyph }; });
  }

  // ---- The Pip avatar
  // v1.239.0 a festival piece: x2 out of season, not sold while its festival runs (js/link-fest.js)
  function wprice(w, d) { return w && w.fest && P.festPrice ? P.festPrice(w, d) : (w && w.price) || 0; }
  // Every item: { id, name, slot, own, ready (earned, to claim), on (worn), price, task, have, need, go }.
  function wardrobe(s) {
    return D.WEAR.map(function (w) {
      var x = prog(s, w);
      return { id: w.id, name: w.name, slot: w.slot, own: !!s.own[w.id], ready: !s.own[w.id] && !!w.need && x[0] >= x[1], on: s.wear[w.slot] === w.id, price: wprice(w), task: w.task || '', have: x[0], need: x[1], go: w.go || '' };
    });
  }
  // Buys a shop item, once. It is a look, so it does not count toward the 3 items a day.
  function buyWear(store, id, now) {
    var w = WEAR[id], price = wprice(w, now ? L.today(now) : '');
    if (!w || !w.price) return { ok: false, why: 'item' };
    if (!price) return { ok: false, why: 'season' };
    return spend(store, now, price, 'wbuy', id.split('.')[2], function (s, d, check) {
      if (check) return s.own[id] ? 'own' : '';
      s.own[id] = d;
    });
  }
  // Claims an earned item whose task is met but that did not land yet (an old save: the days were counted before v1.228.0).
  function claimWear(store, id, now) {
    var w = WEAR[id], s = L.read(store), d = L.today(now);
    if (!w || !w.need) return { ok: false, why: 'item' };
    if (s.own[id]) return { ok: false, why: 'own' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    var x = prog(s, w);
    if (x[0] < x[1]) return { ok: false, why: 'task' };
    s.own[id] = d; P.log(s, { d: d, g: id.split('.')[2], k: 'wear', n: 0 });
    return L.write(store, s) ? { ok: true } : { ok: false, why: 'save' };
  }
  // Puts on an owned item, or takes a slot off (id ''). Works with Linked games off: it is yours.
  function wear(store, slot, id) {
    if (D.SLOTS.indexOf(slot) < 0) return false;
    var s = L.read(store);
    if (id && (!WEAR[id] || WEAR[id].slot !== slot || !s.own[id])) return false;
    s.wear[slot] = id || '';
    return L.write(store, s);
  }
  // v1.232.0 Phase 6: + the worn frame (og.link.v1 frame, set by js/link-collect.js wearFrame), drawn behind Pip.
  function wearOf(s) { return { hat: s.wear.hat, coat: s.wear.coat, badge: s.wear.badge, frame: s.frame ? 'passport.frame.' + s.frame : '' }; }

  // ---- Missed dailies
  // For the Passport card: { price, canBuy, games: [{ g, name, open, pick, days: [{ d, won, late, open, now }] }] }.
  // pick: the newest day in the last LATE_DAYS (not today) with no daily win and no late win: what Play buys.
  function lateOf(s, now) {
    var d = L.today(now), bought = s.day === d ? num(s.t.lbuy) : 0;
    return { price: D.LATE, left: D.LATE_BUY - bought, canBuy: !!s.on && bought < D.LATE_BUY && s.coins >= D.LATE, on: !!s.on,
      games: D.LATE_GAMES.map(function (g) {
        var won = s.dsticks[g] || [], late = s.late.done[g] || [], open = s.late.open[g] || '', row = [], pick = '';
        for (var i = D.LATE_DAYS; i >= 0; i--) {
          var x = add(d, -i), w = won.indexOf(x) >= 0, l = late.indexOf(x) >= 0;
          row.push({ d: x, won: w, late: l, open: open === x, now: i === 0 });
          if (i && !w && !l) pick = x;
        }
        return { g: g, name: BY_ID[g].name, open: open, pick: open ? '' : pick, days: row };
      }) };
  }
  // Buys a ticket for game g's daily of day (in the last LATE_DAYS, not today, not won). One open ticket a game.
  function buyLate(store, g, day, now) {
    if (D.LATE_GAMES.indexOf(g) < 0) return { ok: false, why: 'game' };
    if (typeof day !== 'string' || !DAY.test(day)) return { ok: false, why: 'day' };
    return spend(store, now, D.LATE, 'lbuy', g, function (s, d, check) {
      if (check) {
        var back = Math.round((utc(d) - utc(day)) / 864e5);
        if (!(back >= 1 && back <= D.LATE_DAYS)) return 'day';
        if ((s.dsticks[g] || []).indexOf(day) >= 0 || (s.late.done[g] || []).indexOf(day) >= 0) return 'won';
        if (s.late.open[g]) return 'open';
        return num(s.t.lbuy) >= D.LATE_BUY ? 'cap' : '';
      }
      s.late.open[g] = day; s.t.lbuy = num(s.t.lbuy) + 1;
    });
  }
  // The open ticket of a game ('' none, or Linked games off): the day its page may play as a late daily.
  // v1.230.0 the free stage held: { g, name, d } or null.
  function townFree(s) { return s.tf && s.tf.g ? { g: s.tf.g, name: BY_ID[s.tf.g].name, d: s.tf.d } : null; }
  function lateTicket(store, g) { try { var s = L.read(store); return s.on ? s.late.open[g] || '' : ''; } catch (e) { return ''; } }

  var X = { townOf: townOf, townNext: nextOf, build: build, recent: recent, wardrobe: wardrobe, buyWear: buyWear, claimWear: claimWear, wear: wear, wearOf: wearOf,
    lateOf: lateOf, buyLate: buyLate, lateTicket: lateTicket, WEAR: WEAR, townFree: townFree, isBig: isBig, monday: monday };
  Object.keys(X).forEach(function (k) { L[k] = X[k]; });
})(typeof window !== 'undefined' ? window : globalThis);
