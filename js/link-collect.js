// Linked games Phase 5.0 (v1.229.0, offline-apps-design/linked-games/phase5/NOTES.md): part 4 of OGLink, after
// js/link-town.js. Pure logic, no DOM (the store is passed in). The Collection: every look and map with its routes,
// Ready / Claim / Owned, Pennies to make it come sooner, a Pin, set titles; the festival week (one Home group a week:
// its first win of the day pays +2, 5 wins that week bring the week sticker); link facts for link routes.
// An item is open in its game when it is a starter, owned (claimed or bought) or an own route is met. Own routes read the
// game's own record (og.stats.v1 sums, og.piprails.quests.v1, og.piprails.solo.v1), so old progress counts by itself
// and they work with Linked games off. Link routes and Pennies pause with off.
// Save fields: og.link.v1 own (Phase 4's map, now every item), cf, bp, pin, title, fw, fs.
(function (root) {
  'use strict';
  var L = typeof module !== 'undefined' && module.exports ? require('./link.js') : root.OGLink;
  var P = L && L._p;
  if (!P || P.collect) return;
  P.collect = 1;
  var C = root.OGCollectData || (typeof require === 'function' ? require('./collect-data.js') : null);
  var D = L.DATA, num = P.num, obj = P.obj;
  var DAY = /^\d{4}-\d\d-\d\d$/;
  var ITEM = {}, BYGAME = {};
  C.ITEMS.forEach(function (it) { it.kind = it.id.split('.')[1]; ITEM[it.id] = it; (BYGAME[it.game] = BYGAME[it.game] || []).push(it); });
  var SET = {}; C.SETS.forEach(function (x) { SET[x.id] = x; });
  var STICK = {}; C.FW_ORDER.forEach(function (g) { STICK['fest.sticker.' + g] = g; });

  function utc(d) { var a = d.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); }
  function add(d, n) { var x = new Date(utc(d) + n * 864e5); var z = function (k) { return (k < 10 ? '0' : '') + k; }; return x.getUTCFullYear() + '-' + z(x.getUTCMonth() + 1) + '-' + z(x.getUTCDate()); }
  function json(store, key) { try { var o = JSON.parse(store.getItem(key)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }

  // ---- Festival weeks
  // The week of local day d: { group, name, start (its Monday), left (days, today counts), i (weeks from FW_START) }.
  function festOf(d) {
    var n = Math.floor((utc(d) - utc(C.FW_START)) / 864e5), i = Math.floor(n / 7), g = C.FW_ORDER[((i % 8) + 8) % 8];
    return { group: g, name: C.FW_NAME[g], start: add(C.FW_START, i * 7), left: 7 - (((n % 7) + 7) % 7), i: i };
  }
  // The extra Pennies on the first win of the day in game g (link.js asks): FW_BONUS in its week's group, else 0.
  P.firstBonus = function (s, g, d, res) { return res === 'win' && L.GAMES.some(function (r) { return r[0] === g && r[1] === festOf(d).group; }) ? C.FW_BONUS : 0; };

  // ---- Facts and item state
  // What routes read. store: localStorage (or a test store). s: the og.link.v1 state (read from store when left out).
  function facts(store, s, now) {
    var st = json(store, 'og.stats.v1'), q = json(store, 'og.piprails.quests.v1'), so = json(store, 'og.piprails.solo.v1');
    return { s: s || L.read(store), learn: obj(obj(json(store, 'og.sudoku.learn')).l), stats: st && st.games && typeof st.games === 'object' ? st.games : {}, quests: q || {}, solo: so && so.maps && typeof so.maps === 'object' ? so.maps : {}, d: L.today(now),
      climb: climbOf(json(store, 'og.dice.meta.v1'), json(store, 'og.dice.level.v1')), swap: swapOf(json(store, 'og.pipswap.v1')), bp: json(store, 'og.bugpath.v2') || {} };
  }
  // v1.231.0 Pip Climb Mastery: what Pip Climb's own record proves (og.dice.meta.v1 won.w, games/dice/meta/player.js M.winAdd and,
  // for old saves, M.winFill). { w: { weapon: the most threat points of an L3 win, or -1 }, arms: the Armsmaster is open }.
  // Only L3 counts ('3'; an old '4' or '5' is L3). A '?' (level not known) and Zen ('z') never count.
  // lv: og.dice.level.v1 (its won: the best level won, from before won.w kept levels), v1.234.0.
  function climbOf(m, lv) {
    var won = obj(obj(m && m.won).w), w = {}, CL = C.CLIMB;
    Object.keys(CL.names).forEach(function (id) {
      var x = obj(won[id]), best = -1;
      ['3', '4', '5'].forEach(function (k) { if (x.hasOwnProperty(k)) best = Math.max(best, Math.min(CL.MAX, num(x[k]))); });
      w[id] = best;
    });
    return { w: w, arms: !!(m && m.armsOpen), top: Math.max(climbTop(m), lv && typeof lv.won === 'number' ? lv.won : -1) };
  }
  // v1.234.0 Phase 7.1: the Pip Swap level ids with a win (og.pipswap.v1 best: { id: { st } }), for boss routes.
  // v1.268.1: was (ids whose stars Replay new boards cleared) still counts as won, so nothing re-locks.
  function swapOf(o) { var b = obj(o && o.best), v = obj(o && o.was), w = {}; Object.keys(b).forEach(function (k) { if (b[k] && num(b[k].st) >= 1) w[k] = 1; }); Object.keys(v).forEach(function (k) { if (v[k]) w[k] = 1; }); return w; }
  // The boss ids of Pip Swap world w (1-7): ids 141 + 2(w-1) and the next (games/pipswap/levels.js, 22 a world).
  function swapBoss(f, w) { var a = 141 + 2 * (w - 1); return f.swap[a] || f.swap[a + 1] ? 1 : 0; }
  // The top level of a Pip Climb win, any weapon (won.w keys '0'-'5'; 'z' Zen never counts), or -1.
  function climbTop(m) {
    var won = obj(obj(m && m.won).w), top = -1;
    Object.keys(won).forEach(function (id) { Object.keys(obj(won[id])).forEach(function (k) { if (/^[0-5]$/.test(k)) top = Math.max(top, +k); }); });
    return top;
  }
  function climbMet(f, id, t) { var p = f.climb.w[id]; return p >= 0 && (t !== 2 || p >= C.CLIMB.PTS); }
  function qcount(f, w) { var m = obj(f.quests[w]), n = 0; Object.keys(m).forEach(function (k) { if (m[k]) n++; }); return n; }
  var RW = ['my', 'wilds', 'shores', 'realms', 'vale', 'kite'];   // the Pip Rails worlds (v1.238.0 + Kite Coast)
  function qall(f) { var n = 0; RW.forEach(function (w) { n += qcount(f, w); }); return n; }
  // One route: [have, need].
  function route(f, it, r) {
    if (r.cpu) { var g = obj(f.stats[it.game]), sm = obj(g.sums), h = 0; r.cpu.forEach(function (k) { h += num(sm[k]); }); return [Math.min(h, r.n), r.n]; }
    if (r.q) return [Math.min(qcount(f, r.q), r.n), r.n];
    if (r.qall) return [Math.min(qall(f), r.qall), r.qall];
    if (r.solo) { var t = 0; r.solo.forEach(function (m) { t += num(obj(f.solo[m]).n); }); return [Math.min(t, r.n), r.n]; }
    // best: [game, levels] also proves the fact from og.stats.v1 (v1.233.0: saves whose one-time back pay ran before the fact existed)
    if (r.cf) return [f.s.cf[r.cf] || (r.best && r.best[1].some(function (lv) { return obj(obj(f.stats[r.best[0]]).best)[lv]; })) ? 1 : 0, 1];
    if (r.rails) return [Math.min((f.s.rails[r.rails] || []).length, r.n), r.n];
    if (r.climb) return [climbMet(f, r.climb, r.t) ? 1 : 0, 1];
    // v1.232.0 Phase 6: a game's wins (og.stats.v1 won), a set done, Passport pages with a stamp
    if (r.won) return [Math.min(num(obj(f.stats[r.won]).won), r.n), r.n];
    if (r.played) return [Math.min(num(obj(f.stats[r.played]).played), r.n), r.n];   // v1.261.0 Pip Farm replants (js/collect-looks.js)
    if (r.set) { var st = SET[r.set], k = 0; st.items.forEach(function (id) { if (isOpen(f, id)) k++; }); return [k, st.items.length]; }
    if (r.pages) { var pg = {}; Object.keys(f.s.stamps || {}).forEach(function (g) { var x = L.BY_ID[g]; if (x) pg[x.page] = 1; }); return [Math.min(Object.keys(pg).length, r.pages), r.pages]; }
    // v1.233.0 Phase 7: Sudoku wins at Expert or harder (sums.top from now; an old Expert+ best counts 1), stamped games
    if (r.top) { var sd = obj(f.stats.sudoku), bs = obj(sd.best), old = C.SUDOKU_TOP.some(function (lv) { return bs[lv] || bs[lv + '-assist']; }) ? 1 : 0;
      return [Math.min(Math.max(num(obj(sd.sums).top), old), r.top), r.top]; }
    // v1.244.0 Sudoku Learn: lessons whose Try it is done (og.sudoku.learn l.<id>.t)
    if (r.learn) { var nl = 0; Object.keys(f.learn).forEach(function (k) { if (obj(f.learn[k]).t) nl++; }); return [Math.min(nl, r.learn), r.learn]; }
    if (r.learnAll) return [r.learnAll.filter(function (k) { return obj(f.learn[k]).t; }).length, r.learnAll.length];
    if (r.stamps) return [Math.min(Object.keys(f.s.stamps || {}).length, r.stamps), r.stamps];
    if (r.swapBoss) return [swapBoss(f, r.swapBoss), 1];   // v1.234.0
    if (r.climbLv) return [f.climb.top >= r.climbLv ? 1 : 0, 1];
    if (r.qworlds) { var nw = 0; RW.forEach(function (w) { if (qcount(f, w) >= r.n) nw++; }); return [Math.min(nw, r.qworlds), r.qworlds]; }
    if (r.bpWorld) { var bb = obj(f.bp.best), k5 = 0; for (var i = 1; i <= 5; i++) if (obj(bb[5 * (r.bpWorld - 1) + i]).won) k5++; return [k5, 5]; }   // v1.238.0 stages 5(w-1)+1..5w
    if (r.spider2) { var sp = obj(f.stats.spider), sb = obj(sp.best), o2 = sb.s2 || sb.s4 ? 1 : 0; return [Math.min(Math.max(num(obj(sp.sums).w2), o2), r.spider2), r.spider2]; }
    if (r.fest) return P.festRoute ? P.festRoute(f, r.fest) : [0, 1];   // v1.239.0 Phase 8 (js/link-fest.js)
    if (r.climbAll) {
      var ws = r.climbAll === '*' ? Object.keys(C.CLIMB.names) : C.CLIMB.cls[r.climbAll].weapons, n = 0;
      ws.forEach(function (w) { if (climbMet(f, w, r.t)) n++; });
      return [n, ws.length];
    }
    return [0, 1];
  }
  // A Pip Rails world with a quest of its own stays open (old saves: you played it). Night maps still need their task.
  function played(f, it) { return it.game === 'piprails' && !/b$/.test(it.id) && qcount(f, it.id.split('.')[2]) > 0; }
  // Everything about item id: { id, name, game, kind, starter, own, open, ready, have, need, task, routes, price, canBuy, why, only }.
  function stateOf(f, id) {
    var it = ITEM[id] || null, sk = STICK[id];
    if (sk) return stickerOf(f, sk);
    if (!it && MODE[id] && MODE[id].id === id) return modeOf(f.s, MODE[id]);   // v1.230.0 an early mode (Modes filter)
    if (!it) return null;
    var s = f.s, on = !!s.on, own = !!s.own[id], rs = (it.routes || []).map(function (r) {
      var x = route(f, it, r);
      return { task: r.task || it.task, have: x[0], need: x[1], met: x[0] >= x[1], own: !!r.own, go: r.go || (r.own ? it.game : it.go || '') };
    });
    var ownMet = played(f, it) || rs.some(function (r) { return r.own && r.met; }), linkMet = on && rs.some(function (r) { return !r.own && r.met; });
    var open = !!it.starter || own || ownMet, best = rs.filter(function (r) { return r.met; })[0] || rs[0] || { have: 0, need: 0 };
    var needOk = !it.needs || isOpen(f, it.needs), price = it.fest && P.festPrice ? P.festPrice(it, f.d) : it.price || 0;   // v1.239.0 festival pieces: x2 out of season, none in it
    return { id: id, name: it.name, game: it.game, kind: it.kind, starter: !!it.starter, own: own || !!it.starter, open: open,
      ready: !it.starter && !own && (ownMet || linkMet), have: best.have, need: best.need, task: it.task || '', routes: rs,
      price: price, needs: it.needs || '', canBuy: !open && !!price && on && needOk && s.coins >= price, fest: it.fest || '',
      why: open ? '' : !on ? 'off' : !price ? (it.fest && it.price ? 'season' : '') : !needOk ? 'needs' : s.coins < price ? 'coins' : '', only: !!it.only, go: it.go || it.game,
      secret: !!it.secret && !f.climb.arms && !open && !own };   // v1.231.0 the Armsmaster's pieces stay a secret until Pip Climb opens it
  }
  function isOpen(f, id) { var x = stateOf(f, id); return !!x && x.open; }
  // A week sticker: owned when won in its week; ready never (it lands at the 5th win).
  function stickerOf(f, g) {
    var s = f.s, wk = festOf(f.d), cur = wk.group === g, have = cur && s.fw.wk === wk.start ? s.fw.n : 0;
    return { id: 'fest.sticker.' + g, name: C.FW_NAME[g] + ' sticker', game: '', kind: 'sticker', group: g, starter: false, own: !!s.fs[g], open: !!s.fs[g],
      ready: false, have: s.fs[g] ? C.FW_N : have, need: C.FW_N, task: '5 wins in ' + D.PAGES.filter(function (p) { return p.id === g; })[0].name + ' during ' + C.FW_NAME[g],
      routes: [], price: 0, canBuy: false, why: s.on ? '' : 'off', now: cur, back: cur ? 0 : ((C.FW_ORDER.indexOf(g) - C.FW_ORDER.indexOf(wk.group) + 8) % 8) * 7 - (7 - wk.left) };
  }
  // In a game: the open check for a look or map (store: localStorage). False for an unknown id.
  function opens(store, id) { try { return isOpen(facts(store), id); } catch (e) { return false; } }
  function itemOf(store, id) { try { return stateOf(facts(store), id); } catch (e) { return null; } }
  // Every item of a game (rows order), or all items: [state].
  function itemsOf(store, game, now) { var f = facts(store, null, now); return (game ? BYGAME[game] || [] : C.ITEMS).map(function (it) { return stateOf(f, it.id); }); }
  function stickers(store, now) { var f = facts(store, null, now); return C.FW_ORDER.map(function (g) { return stickerOf(f, g); }); }
  function readyCount(store) { var n = 0; itemsOf(store).forEach(function (x) { if (x.ready) n++; }); return n; }
  // v1.286.0 Everything the Collection can claim now: one list for the tab bubble and the Ready to claim strip (js/collect-ui.js),
  // so the two never disagree. Items that are ready, then earned Pip wardrobe pieces (claimWear needs Linked games on).
  // [{ id, name, game, kind, wear }]
  function claimables(store, now) {
    var out = itemsOf(store, null, now).filter(function (x) { return x.ready; }).map(function (x) {
      return { id: x.id, name: x.secret ? 'Secret weapon' : x.name, game: x.game, kind: x.kind, wear: false };
    });
    var s = L.read(store);
    if (s.on && L.wardrobe) L.wardrobe(s).forEach(function (w) { if (w.ready) out.push({ id: w.id, name: w.name, game: '', kind: w.slot, wear: true }); });
    return out;
  }

  // Claims a Ready item. Own-route items claim even with Linked games off (their game opened them); link ones need on.
  function claimItem(store, id, now) {
    var f = facts(store), x = stateOf(f, id), s = f.s, d = L.today(now);
    if (!x || !ITEM[id]) return { ok: false, why: 'item' };
    if (x.own) return { ok: false, why: 'own' };
    if (!x.ready) return { ok: false, why: 'task' };
    if (s.hi && d < s.hi) return { ok: false, why: 'clock' };
    s.own[id] = d; P.log(s, { d: d, g: id.split('.')[0], k: 'got', n: 0 });
    return L.write(store, s) ? { ok: true } : { ok: false, why: 'save' };
  }
  // Buys an item sooner with Pennies (once). { ok } or { ok: false, why: 'item' | 'open' | 'sale' | 'off' | 'clock' | 'needs' | 'coins' }.
  function buyItem(store, id, now) {
    var f = facts(store, null, now), x = stateOf(f, id), s = f.s, d = L.today(now);
    if (!x || !ITEM[id]) return { ok: false, why: 'item' };
    if (x.open) return { ok: false, why: 'open' };
    if (!x.price) return { ok: false, why: x.why === 'season' ? 'season' : 'sale' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    if (x.needs && !isOpen(f, x.needs)) return { ok: false, why: 'needs' };
    if (s.coins < x.price) return { ok: false, why: 'coins' };
    s.coins -= x.price; s.own[id] = d;
    P.log(s, { d: d, g: id.split('.')[0], k: 'cbuy', n: -x.price });
    return L.write(store, s) ? { ok: true, coins: s.coins } : { ok: false, why: 'save' };
  }
  function setPin(store, id) { var s = L.read(store); if (id && !ITEM[id] && !STICK[id]) return false; s.pin = id || ''; return L.write(store, s); }
  // Sets: { id, name, title, have, need, done }. A set's items count when open; the sticker set counts stickers won.
  function setsOf(store) {
    var f = facts(store);
    return C.SETS.map(function (st) {
      var have = 0, need;
      if (st.fests) { var fb = P.festBook ? P.festBook(f, isOpen) : [0, 4]; have = fb[0]; need = fb[1]; }   // v1.239.0 Festival Book
      else if (st.stickers) { need = C.FW_ORDER.length; C.FW_ORDER.forEach(function (g) { if (f.s.fs[g]) have++; }); }
      else { need = st.items.length; st.items.forEach(function (id) { if (isOpen(f, id)) have++; }); }
      return { id: st.id, name: st.name, title: st.title, have: have, need: need, done: have >= need, items: st.items || [], unit: st.unit || (st.stickers ? 'week stickers' : '') };
    });
  }
  // Wears a title from a done set ('' takes it off). Looks only: no game reads it.
  function setTitle(store, id) {
    if (id && !setsOf(store).some(function (x) { return x.id === id && x.done; })) return false;
    var s = L.read(store); s.title = id || ''; return L.write(store, s);
  }
  // v1.232.0 Phase 6: frames. Wears an open frame by name ('' or 'none' takes it off). Looks only: no game reads it.
  function wearFrame(store, name) {
    var id = 'passport.frame.' + name;
    if (name && name !== 'none' && (!ITEM[id] || !opens(store, id))) return false;
    var s = L.read(store); s.frame = name === 'none' ? '' : name || ''; return L.write(store, s);
  }
  // Fills link facts once from og.stats.v1 (old progress), while Linked games is on. Returns the facts it added.
  function backPay(store, now) {
    var s = L.read(store);
    if (s.bp || !s.on) return [];
    var f = facts(store, s), st = f.stats, d = L.today(now), got = [];
    var put = function (k) { if (!s.cf[k]) { s.cf[k] = d; got.push(k); } };
    if (num(obj(obj(st.dice).max).level) >= 1) put('dice.l1');
    if (['chess', 'xiangqi'].some(function (g) { var sm = obj(obj(st[g]).sums); return num(sm.medium) + num(sm.hard) > 0; })) put('two.medium');
    if (C.SUDOKU_TOP.some(function (lv) { var b = obj(obj(st.sudoku).best); return b[lv] || b[lv + '-assist']; })) put('sudoku.expert');
    if (['s7', 's7-h'].some(function (lv) { return obj(obj(st.futoshiki).best)[lv]; })) put('futo.7');   // v1.233.0
    s.bp = 1;
    return L.write(store, s) ? got : [];
  }
  // For the Home banner and the Passport: this week, its sticker progress, the pin.
  function festNow(store, now) {
    var s = L.read(store), d = L.today(now), wk = festOf(d), n = s.fw.wk === wk.start ? s.fw.n : 0;
    return { on: !!s.on, group: wk.group, name: wk.name, left: wk.left, start: wk.start, have: Math.min(n, C.FW_N), need: C.FW_N, got: !!s.fs[wk.group], pin: s.pin, title: s.title };
  }

  // ---- Early modes (v1.230.0, Phase 5.1): a harder mode a bit sooner, once a stage or world, bought in its game.
  // The game decides when it may be bought (its own save) and reads earlyHas; it never writes og.link.v1 itself.
  var MODE = {}; (C.MODES || []).forEach(function (m) { MODE[m.game] = m; MODE[m.id] = m; });
  function okKey(m, k) { return typeof k === 'number' && k >= 0 && k <= m.max && Math.floor(k) === k; }
  function earlyList(store, game) { try { var a = L.read(store).early[game]; return a ? a.slice() : []; } catch (e) { return []; } }
  function earlyHas(store, game, key) { return earlyList(store, game).indexOf(key) >= 0; }
  // { ok, coins } or { ok: false, why: 'game' | 'key' | 'own' | 'off' | 'clock' | 'coins' | 'save' }.
  function buyEarly(store, game, key, now) {
    var m = MODE[game], s = L.read(store), d = L.today(now);
    if (!m || m.game !== game) return { ok: false, why: 'game' };
    if (!okKey(m, key)) return { ok: false, why: 'key' };
    var a = s.early[game] || [];
    if (a.indexOf(key) >= 0) return { ok: false, why: 'own' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    if (s.coins < m.price) return { ok: false, why: 'coins' };
    s.coins -= m.price; s.early[game] = a.concat([key]);
    P.log(s, { d: d, g: game, k: 'early', n: -m.price });
    return L.write(store, s) ? { ok: true, coins: s.coins } : { ok: false, why: 'save' };
  }
  // A Modes tile: { id, name, game, kind: 'mode', open/own (used once), used (how many), price, task, at, per, on }.
  function modeOf(s, m) {
    var n = (s.early[m.game] || []).length;
    return { id: m.id, name: m.name, game: m.game, kind: 'mode', early: true, starter: false, own: n > 0, open: n > 0, ready: false, used: n, have: n, need: 0,
      price: m.price, task: m.task, at: m.at, per: m.per, on: !!s.on, routes: [], canBuy: false, why: s.on ? '' : 'off', go: m.game };
  }
  function modesOf(store) { var s = L.read(store); return (C.MODES || []).map(function (m) { return modeOf(s, m); }); }

  // ---- Try it once today (v1.230.0, Q5): one locked look a day, for one game, never saved as the game's setting.
  // tried: { day, id, done }. A try started today can be picked up again (a reload) until tryEnd marks it done.
  function tryState(store, now) {
    var s = L.read(store), d = L.today(now), t = s.tried;
    var today = t.day === d;
    return { on: !!s.on, day: t.day, id: today ? t.id : '', done: today && !!t.done, can: !!s.on && !today };
  }
  // { ok } or { ok: false, why: 'item' | 'kind' | 'open' | 'off' | 'clock' | 'used' | 'save' }.
  function tryLook(store, id, now) {
    var it = ITEM[id];
    if (!it) return { ok: false, why: 'item' };
    if ((C.TRY_KINDS || []).indexOf(it.kind) < 0) return { ok: false, why: 'kind' };
    if (opens(store, id)) return { ok: false, why: 'open' };
    var s = L.read(store), d = L.today(now);
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    if (s.tried.day === d) return s.tried.id === id && !s.tried.done ? { ok: true, again: true } : { ok: false, why: 'used' };
    s.tried = { day: d, id: id, done: 0 };
    P.log(s, { d: d, g: id.split('.')[0], k: 'try', n: 0 });
    return L.write(store, s) ? { ok: true } : { ok: false, why: 'save' };
  }
  // Ends today's try (its game ended). True when one was running.
  function tryEnd(store, now) {
    var s = L.read(store), d = L.today(now);
    if (s.tried.day !== d || s.tried.done || !s.tried.id) return false;
    s.tried.done = 1;
    return L.write(store, s);
  }

  P.EXT.push({
    clean: function (o, s) {
      var own = obj(o.own), cf = obj(o.cf), fw = obj(o.fw), fs = obj(o.fs), ea = obj(o.early), tr = obj(o.tried);
      // v1.230.0 Phase 5.1: early modes bought, today's try
      s.early = {};
      (C.MODES || []).forEach(function (m) {
        var a = Array.isArray(ea[m.game]) ? ea[m.game].filter(function (k, i, z) { return okKey(m, k) && z.indexOf(k) === i; }) : [];
        if (a.length) s.early[m.game] = a.slice(0, m.max + 1);
      });
      s.tried = { day: DAY.test(tr.day) ? tr.day : '', id: typeof tr.id === 'string' && ITEM[tr.id] ? tr.id : '', done: tr.done ? 1 : 0 };
      C.ITEMS.forEach(function (it) { if (!it.starter && DAY.test(own[it.id])) s.own[it.id] = own[it.id]; });
      s.cf = {}; Object.keys(C.FACTS).forEach(function (k) { if (DAY.test(cf[k])) s.cf[k] = cf[k]; });
      s.bp = o.bp === 1 ? 1 : 0;
      s.pin = typeof o.pin === 'string' && (ITEM[o.pin] || STICK[o.pin]) ? o.pin : '';
      s.title = typeof o.title === 'string' && C.SETS.some(function (x) { return x.id === o.title; }) ? o.title : '';
      s.frame = typeof o.frame === 'string' && ITEM['passport.frame.' + o.frame] && o.frame !== 'none' ? o.frame : '';
      s.fw = { wk: DAY.test(fw.wk) ? fw.wk : '', n: Math.min(C.FW_N, num(fw.n)), d: DAY.test(fw.d) ? fw.d : '', dn: Math.min(C.FW_DAY, num(fw.dn)) };
      s.fs = {}; C.FW_ORDER.forEach(function (g) { if (DAY.test(fs[g])) s.fs[g] = fs[g]; });
    },
    note: function (s, statsId, r, d, out, res) {
      if (res !== 'win') return;
      var g = P.BY_STATS[statsId], x = obj(r.extra), lv = String(r.level == null ? '' : r.level);
      // link facts
      if (statsId === 'dice' && +x.level >= 1 && !s.cf['dice.l1']) s.cf['dice.l1'] = d;
      if ((statsId === 'chess' || statsId === 'xiangqi') && (x.medium || x.hard) && !s.cf['two.medium']) s.cf['two.medium'] = d;
      if (statsId === 'sudoku' && /^(expert|master|extreme)/.test(lv) && !s.cf['sudoku.expert']) s.cf['sudoku.expert'] = d;
    if (statsId === 'futoshiki' && /^s7(-h)?$/.test(lv) && !s.cf['futo.7']) s.cf['futo.7'] = d;   // v1.233.0
      // the festival week: a win in its group counts (5 a day) toward the week sticker
      var wk = festOf(d);
      if (g.page !== wk.group || s.fs[wk.group]) return;
      if (s.fw.wk !== wk.start) s.fw = { wk: wk.start, n: 0, d: '', dn: 0 };
      if (s.fw.d !== d) { s.fw.d = d; s.fw.dn = 0; }
      if (s.fw.dn >= C.FW_DAY) return;
      s.fw.dn++; s.fw.n++;
      out.fest = { group: wk.group, have: s.fw.n, need: C.FW_N };
      if (s.fw.n >= C.FW_N) { s.fs[wk.group] = d; out.fest.got = true; P.log(s, { d: d, g: wk.group, k: 'fest', n: 0 }); }
    }
  });

  var X = { festOf: festOf, festNow: festNow, collectFacts: facts, itemState: stateOf, lookOpen: opens, itemOf: itemOf, itemsOf: itemsOf, stickers: stickers,
    readyCount: readyCount, claimables: claimables, claimItem: claimItem, buyItem: buyItem, setPin: setPin, setsOf: setsOf, setTitle: setTitle, backPay: backPay,
    COLLECT: C, CITEM: ITEM, wearFrame: wearFrame,
    earlyList: earlyList, earlyHas: earlyHas, buyEarly: buyEarly, modesOf: modesOf, CMODE: MODE, tryState: tryState, tryLook: tryLook, tryEnd: tryEnd };
  Object.keys(X).forEach(function (k) { L[k] = X[k]; });
})(typeof window !== 'undefined' ? window : globalThis);
