// The Link Book (offline-apps-design/linked-games/link-book/DESIGN.md): every way one game gives another something,
// built from the Linked games tables (js/link-data.js, js/collect-data.js), never typed in by hand. Pure logic, no DOM:
// the Passport's Links tab (js/link-book-ui.js), Home's Show all links switch (js/menu/rewards.js) and
// tests/logic-linkbook.test.js use it. Reads OGLink (all its parts) and never writes og.link.v1.
// A link: { id, kind, from: [game ids] or ['any'], to: a game id or a place (passport, town, pip), name, what, task }.
// "what" is the hint a not-found link shows (what it gives, never how). Pennies are not links.
// Its own save, og.link.book.v1: { v: 1, all: Show all links (0|1), g: the last page, f: { link id: day found } }.
(function (root) {
  'use strict';
  var L = root.OGLink || (typeof require === 'function' ? require('./link.js') : null);
  var KEY = 'og.link.book.v1', DAY = /^\d{4}-\d\d-\d\d$/, ID = /^[a-z0-9.-]{1,48}$/;
  var PLACES = { passport: 'Passport', town: 'Pip Town', pip: 'Your Pip', any: 'Any game' };
  var LIST = null, BYID = {};

  function gname(g) { return PLACES[g] || (L.BY_ID[g] ? L.BY_ID[g].name : g); }
  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function an(w) { return (/^[aeiou]/i.test(w) ? 'An ' : 'A ') + w; }
  // Where a Collection item goes: card backs to the card game that shows it first, Passport frames and festival
  // stickers to the Passport.
  function target(it) { return it.game === 'cards' ? it.go || 'klondike' : it.game === 'passport' || it.game === 'season' ? 'passport' : it.game; }
  function kindWhat(it, to) {
    var k = (L.COLLECT.KINDS[it.id.split('.')[1]] || 'look').toLowerCase();
    if (it.game === 'cards') return 'A card back for every card game';
    if (it.game === 'season') return 'A festival sticker';
    if (to === 'passport') return 'Passport ' + k;
    return gname(to) + ' ' + k;
  }
  function slotWhat(w) { var slot = w.id.split('.')[1]; return an(slot + ' for your Pip'); }
  function pageName(id) { var p = L.DATA.PAGES.filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; }
  function openItem(f, id) { var x = L.itemState(f, id); return !!x && x.open; }
  function railsTask(world, n) { return 'Pip Rails: ' + n + ' solo quests on ' + L.DATA.RAILS_WORLD[world]; }

  // ---- The list, built once from the tables.
  function build() {
    var D = L.DATA, C = L.COLLECT, out = [];
    function add(x) { if (x.from.indexOf(x.to) >= 0 || BYID[x.id]) return; BYID[x.id] = x; out.push(x); }
    var MATHS = L.PAGE_OF[D.MATHS];
    // 1. Opens: pacts and Bug Path boxes.
    D.OPENS.forEach(function (o) { add({ id: 'open.' + o.u, kind: 'open', key: o.key, from: o.from || [o.go], to: o.game, name: o.name, what: an(o.what), task: o.task }); });
    // 2. Pip Rails keepsakes (looks), and the Rail Pass for all 40.
    Object.keys(D.RAILS).forEach(function (w) {
      D.RAILS[w].forEach(function (p) {
        if (!p.look) return;
        var lk = L.LOOK[p.look], to = lk.to || 'passport';
        add({ id: 'look.' + lk.id, kind: 'look', look: lk.id, from: ['piprails'], to: to, name: lk.name,
          what: to === 'pip' ? 'A hat for your Pip' : lk.frame ? 'A Passport frame' : lk.page ? 'A Passport sticker' : an(gname(to) + ' keepsake'), task: railsTask(w, p.n) });
      });
    });
    var ra = D.RAILS_ALL, la = L.LOOK[ra.look];
    add({ id: 'look.' + la.id, kind: 'look', look: la.id, from: ['piprails'], to: la.to || 'passport', name: la.name, what: 'A Passport page prize', task: 'Pip Rails: all ' + ra.n + ' solo quests' });
    // 3. Items from Maths dailies.
    D.ITEMS.forEach(function (it) {
      add({ id: 'mail.' + it.id, kind: 'mail', item: it.id, from: MATHS.slice(), to: it.game, name: it.name, what: an(it.name + ' for ' + gname(it.game)),
        task: it.id === 'spool' ? D.SPOOL_AT + ' different Maths dailies in one day' : 'Your first Maths daily of the day' });
    });
    // 4. Collection items: each link route (not own, not a festival: those are 6).
    C.ITEMS.forEach(function (it) {
      (it.routes || []).forEach(function (r, i) {
        if (r.own || r.fest) return;
        var from = r.rails ? ['piprails'] : r.from ? r.from : r.stamps || r.pages ? ['any'] : [r.go || it.go], to = target(it);
        add({ id: 'item.' + it.id + '.' + i, kind: 'item', item: it.id, route: i, from: from, to: to, name: it.name, what: kindWhat(it, to), task: r.task || it.task });
      });
    });
    // 5. Earned Pip items: play days in some games, or any game (dailies, stamps, a full page). A look need is link 2.
    D.WEAR.forEach(function (w) {
      var n = w.need;
      if (!n || n.look || n.fest) return;
      add({ id: 'wear.' + w.id, kind: 'wear', wear: w.id, from: n.pd ? n.pd.slice() : ['any'], to: 'pip', name: w.name, what: slotWhat(w), task: w.task });
    });
    // 6. Festivals: any game's wins bring its sticker, look and Pip item.
    C.FESTS.forEach(function (f) {
      f.items.concat([f.wear]).forEach(function (id) {
        var it = L.CITEM[id], w = !it && L.WEAR[id], to = it ? target(it) : 'pip';
        add({ id: 'fest.' + f.id + '.' + id, kind: 'fest', fest: f.id, from: ['any'], to: to, name: (it || w).name, what: it ? kindWhat(it, to) : slotWhat(w), task: f.name + ': ' + f.what });
      });
    });
    // 7. Festival weeks: a group's games bring its week sticker.
    C.FW_ORDER.forEach(function (g) {
      add({ id: 'week.' + g, kind: 'week', group: g, from: L.PAGE_OF[g].slice(), to: 'passport', name: C.FW_NAME[g] + ' sticker', what: 'A week sticker',
        task: C.FW_N + ' wins in ' + pageName(g) + ' games during ' + C.FW_NAME[g] });
    });
    // 8. Big wins: a free next stage for the game's Pip Town lot.
    D.BIG.forEach(function (b, i) {
      var from = uniq(b.st.map(function (s) { return L.BY_STATS[s].id; }));
      add({ id: 'big.' + i, kind: 'big', from: from, to: 'town', name: 'A free building stage', what: 'A free Pip Town stage', task: 'In ' + from.map(gname).join(', ') + ': ' + b.text });
    });
    // 9. Pip Town: each game's stamp opens its lot.
    L.GAMES.forEach(function (row) {
      var k = D.TOWN_KINDS[row[1]];
      add({ id: 'lot.' + row[0], kind: 'lot', from: [row[0]], to: 'town', name: 'A lot in Pip Town', what: an(k.name.toLowerCase() + ' in Pip Town'), task: 'Get the stamp, then build it with Pennies' });
    });
    // 10. Pip Climb Mastery: pennants, trophies and banners in Pip Town, one row a class, and the Climb Tower.
    var CL = C.CLIMB, ofW = {};
    CL.order.forEach(function (c) { CL.cls[c].weapons.forEach(function (w) { ofW[w] = c; }); });
    var groups = {};
    C.ITEMS.forEach(function (it) {
      (it.routes || []).forEach(function (r) {
        var c = r.climb ? ofW[r.climb] : r.climbAll ? (r.climbAll === '*' ? 'tower' : r.climbAll) : '';
        if (c && (groups[c] = groups[c] || []).indexOf(it.id) < 0) groups[c].push(it.id);
      });
    });
    CL.order.concat(['tower']).forEach(function (c) {
      if (!groups[c]) return;
      var tower = c === 'tower', nm = tower ? 'Climb Tower' : CL.cls[c].name + ' pennants and trophies';
      add({ id: 'climb.' + c, kind: 'climb', items: groups[c], from: ['dice'], to: 'town', name: nm, what: tower ? 'A Pip Town landmark' : 'Pip Town pieces',
        task: tower ? 'A gold trophy for all ' + Object.keys(CL.names).length + ' weapons' : 'Win L3 (and L3+' + CL.PTS + ') with each ' + CL.cls[c].name + ' weapon' });
    });
    return out;
  }
  function links() { if (!LIST) LIST = build(); return LIST; }

  // ---- The book's save.
  function read(store) {
    var o = null; try { o = JSON.parse(store.getItem(KEY)); } catch (e) { o = null; }
    o = obj(o);
    var s = { v: 1, all: o.all === 1 ? 1 : 0, g: typeof o.g === 'string' && (o.g === 'any' || L.BY_ID[o.g]) ? o.g : '', f: {} };
    if (o.v !== 1) return { v: 1, all: 0, g: '', f: {} };
    var f = obj(o.f); Object.keys(f).forEach(function (k) { if (ID.test(k) && DAY.test(f[k])) s.f[k] = f[k]; });
    return s;
  }
  function write(store, s) { try { store.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function showAll(store) { return read(store).all === 1; }
  function setAll(store, on) { var s = read(store); s.all = on ? 1 : 0; return write(store, s); }
  function setPage(store, g) { var s = read(store); s.g = g; return write(store, s); }

  // ---- Found or not, from the saves the tables already keep.
  function dayMaths(s, n) {
    var by = {};
    L.PAGE_OF[L.DATA.MATHS].forEach(function (g) { (s.dsticks[g] || []).forEach(function (d) { by[d] = (by[d] || 0) + 1; }); });
    return Object.keys(by).some(function (d) { return by[d] >= n; });
  }
  function logHas(s, f) { return s.log.some(f); }
  function isFound(x, f, wd) {
    var s = f.s, st;
    switch (x.kind) {
      case 'open': return !!s.open[x.key];
      case 'look': return !!s.looks[x.look];
      case 'mail': return x.item === 'spool' ? dayMaths(s, L.DATA.SPOOL_AT) || logHas(s, function (e) { return e.k === 'spool'; }) : dayMaths(s, 1) || logHas(s, function (e) { return e.k === 'snap'; });
      case 'item': st = L.itemState(f, x.item); return !!st && !!st.routes[x.route] && st.routes[x.route].met;
      case 'wear': st = wd[x.wear]; return !!st && (st.have >= st.need);
      case 'fest': st = L.itemState(f, L.COLLECT.FESTS.filter(function (y) { return y.id === x.fest; })[0].items[0]); return !!st && st.open;
      case 'week': return !!s.fs[x.group];
      case 'big': return x.from.indexOf(s.tf.g) >= 0 || logHas(s, function (e) { return e.k === 'tfree' && x.from.indexOf(e.g) >= 0; });
      case 'lot': return (s.town[x.from[0]] || 0) >= 1;
      case 'climb': return x.items.some(function (id) { return openItem(f, id); });
    }
    return false;
  }
  // { found: { id: true }, fresh: [ids found since the book last saved], have: { climb id: [n, of] } }. Old finds stay found.
  function state(store, now) {
    var f = L.collectFacts(store, null, now), b = read(store), wd = {}, out = { found: {}, fresh: [], have: {} };
    (L.wardrobe ? L.wardrobe(f.s) : []).forEach(function (w) { wd[w.id] = w; });
    links().forEach(function (x) {
      if (b.f[x.id] || isFound(x, f, wd)) out.found[x.id] = true;
      if (out.found[x.id] && !b.f[x.id]) out.fresh.push(x.id);
      if (x.kind === 'climb') out.have[x.id] = [x.items.filter(function (id) { return openItem(f, id); }).length, x.items.length];
    });
    return out;
  }
  // Keeps every found id (so a rolling log or 7-day stick list can not lose one). Returns the ids it added.
  function remember(store, st, now) {
    var b = read(store), d = L.today(now), add = st.fresh.filter(function (id) { return !b.f[id]; });
    add.forEach(function (id) { b.f[id] = d; });
    if (add.length) write(store, b);
    return add;
  }

  // ---- Pages
  // A page: { id, name, in: [{ link, other: [ids], found }], out: [...], n, of }. 'any' is the Any game page.
  function page(g, st) {
    var p = { id: g, name: gname(g), in: [], out: [], n: 0, of: 0 };
    links().forEach(function (x) {
      var fd = !!(st && st.found[x.id]);
      if (x.to === g) p.in.push({ link: x, other: x.from.slice(), found: fd });
      if (x.from.indexOf(g) >= 0) p.out.push({ link: x, other: [x.to], found: fd });
    });
    p.in.concat(p.out).forEach(function (r) { p.of++; if (r.found) p.n++; });
    return p;
  }
  // The picker: Any game, then the Passport pages, each with its games that have a link (n of m found).
  function picker(st) {
    var out = [{ id: 'any', name: PLACES.any, games: [count('any')] }];
    function count(g) { var p = page(g, st); return { id: g, name: p.name, n: p.n, of: p.of }; }
    L.DATA.PAGES.forEach(function (pg) {
      var games = L.PAGE_OF[pg.id].map(count).filter(function (x) { return x.of > 0; });
      if (games.length) out.push({ id: pg.id, name: pg.name, games: games });
    });
    return out;
  }
  function groupOf(g) { return g === 'any' ? 'any' : L.BY_ID[g] ? L.BY_ID[g].page : ''; }
  // The first page to open: the saved one, else the game with links played last (og.recent.v1: { id: time }), else Pip Climb.
  function startPage(store) {
    var b = read(store), r = null;
    if (b.g) return b.g;
    try { r = JSON.parse(store.getItem('og.recent.v1')); } catch (e) { r = null; }
    var best = '', t = 0;
    Object.keys(obj(r)).forEach(function (g) { if (L.BY_ID[g] && +r[g] > t && page(g).of) { t = +r[g]; best = g; } });
    return best || 'dice';
  }

  var B = { KEY: KEY, PLACES: PLACES, links: links, read: read, showAll: showAll, setAll: setAll, setPage: setPage, state: state, remember: remember,
    page: page, picker: picker, groupOf: groupOf, startPage: startPage, name: gname };
  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.OGLinkBook = B;
})(typeof window !== 'undefined' ? window : globalThis);
