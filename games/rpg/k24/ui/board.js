// Pip Knights24 screens (K6): the route board (K24UI.screens.board { board, stop, night, sel, tip, result }). OWNER: K6-C roam.
// Base: rpg3-knights/roam/board.html (owner passed, 15.17): fixed stops linked by paths, the party walks one open path
// at a time (blue ring), tap a stop, then Go. A locked path shows a lock AND who opens it (K4 k24EdgeView hint / who).
// Night (15.11): RPG.k24IsNight on the phone clock (night=1 / night=0 in the address force it for shots) darkens the board
// art, lights lanterns, and K4's k24StopView shows the night-only stops. Fallen stops come back from K4 as kind 'ruin'.
// All board rules are K4's (world/world.js): k24EnterBoard, k24StopView, k24Edges, k24Next, k24Walk, k24StopGroup,
// k24BoardLook, k24Zone, k24Won. This file only lays out and draws. The pure helpers (K24UI.roam) run in node.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;

  // shortcut: one stand-in board for an id K4 has not filled (empty stops). Served through a shadow D so the same K4
  // rules run on it; drop it once every board id has stops.
  var FALLBACK = { style: 'A', dir: 'up', place: 'lowferry', chapter: 'ch1', name: 'Road', start: 'a', end: 'c', stops: {
    a: { x: 50, y: 88, kind: 'camp', name: 'Camp' }, b: { x: 30, y: 55, kind: 'fight', name: 'Road Fight', group: 'lowferry_g1' },
    c: { x: 65, y: 20, kind: 'edge', name: 'Back to Low Ferry', to: { board: 'b_lowferry' } } }, edges: [['a', 'b'], ['b', 'c']], looks: [] };
  var STYLE = { A: 'Route board', B: 'Strip board', C: 'Land map', V: 'The Void' };
  var KIND = { town: 'Town · shops, rest, seats', castle: 'Castle · Ringmoot', fight: 'Fight · fixed foes', boss: 'Boss', chest: 'Chest',
    event: 'Story', dungeon: 'Dungeon', camp: 'Camp · rest and save', inn: 'Inn · rest, rumours', edge: 'Path to the next board',
    road: 'Crossing', shrine: 'Shrine', npc: 'Someone is here', crypt: 'Night only · 20:00-04:00', job: 'Job', army: 'Army battle',
    shop: 'Shop', wake: 'The way back to colour', land: 'Land', ruin: 'Ruin' };

  var R = K24UI.roam = {};
  R.KIND = KIND; R.STYLE = STYLE; R.FALLBACK = FALLBACK;
  // The D to run K4's rules on: the real one, or a shadow with the stand-in board for an empty id.
  R.dFor = function (D, id) {
    var B = D.boards[id];
    if (B && B.stops && Object.keys(B.stops).length) return { D: D, preview: false };
    var PD = Object.create(D); PD.boards = Object.assign({}, D.boards); PD.boards[id] = FALLBACK;
    return { D: PD, preview: true };
  };
  // The clock passed to the world rules: night=1 forces 22:00, night=0 noon, else the real phone clock.
  R.date = function (night) {
    var d = new Date();
    if (night === '1' || night === 1 || night === true) d.setHours(22, 0, 0, 0);
    else if (night === '0' || night === 0 || night === false) d.setHours(12, 0, 0, 0);
    return d;
  };
  R.night = function (date) { return !!(RPG.k24IsNight && RPG.k24IsNight(date)); };
  R.style = function (B) { return B.skin === 'halftone' ? 'V' : (B.style || 'A'); };
  // Board units: up boards 360 x 660, side strips 640 x 380 (scroll sideways inside the box), maps 360 x 560,
  // wide boards (plazas, open downs, rings: RPG-RULES 5) 420 x 420, scaled to fit the width.
  R.geo = function (B) {
    var side = B.dir === 'side', wide = B.dir === 'wide', W = side ? 640 : wide ? 420 : 360, H = side ? 380 : wide ? 420 : B.dir === 'map' ? 560 : 660, px = 30, py = 34;
    return { W: W, H: H, side: side, xy: function (s) { return [px + (s.x == null ? 50 : s.x) / 100 * (W - 2 * px), py + (s.y == null ? 50 : s.y) / 100 * (H - 2 * py)]; } };
  };
  function stopView(D, st, id, sid, date) { return RPG.k24StopView(D, st, id, sid, date); }
  // Every stop shown now, as K4 sees it: [{ id, v (k24StopView), here }]
  R.stops = function (D, st, id, date, at) {
    return Object.keys(D.boards[id].stops).map(function (sid) { return { id: sid, v: stopView(D, st, id, sid, date), here: sid === at }; })
      .filter(function (x) { return !!x.v; });
  };
  // Zone bands for a strip: [{ name, a, b }] in board units along its run.
  R.zones = function (D, id, G) {
    var B = D.boards[id], out = [];
    (B.zones || []).forEach(function (Z) {
      var lo = 1e9, hi = -1e9;
      Object.keys(B.stops).forEach(function (s) { var S = B.stops[s]; if (S.zone !== Z.id) return; var c = G.xy(S)[G.side ? 0 : 1]; lo = Math.min(lo, c); hi = Math.max(hi, c); });
      if (hi >= lo) out.push({ name: Z.name || Z.id, a: lo - 28, b: hi + 28 });
    });
    out.sort(function (a, b) { return a.a - b.a; });
    for (var i = 1; i < out.length; i++) { var m = (out[i - 1].b + out[i].a) / 2; out[i - 1].b = m; out[i].a = m; }
    return out;
  };
  // The lock on the path from -> to, as K4 draws it: null when open or not linked, else { who, hint, whoName }.
  R.lockTo = function (D, st, id, from, to, date) {
    var e = RPG.k24EdgeView(D, st, id, from, to, date);
    if (!e || e.open) return null;
    return { who: e.who, hint: e.hint, whoName: e.who ? K24UI.who(e.who) : '' };
  };
  // The kind line on the Here card, with the camp charge (rule 6) and the fought mark (rule 7)
  R.kindLine = function (D, st, id, sid, v) {
    var k = KIND[v.kind] || '';
    if (v.kind === 'camp') return 'Camp · ' + RPG.k24CampLine(D, st, RPG.k24CampKey(id, sid));
    if (v.kind === 'fight' && RPG.k24Fought(st, id, sid)) return 'Fought · 30% to meet foes again when you pass';
    return k;
  };
  // RPG-RULES 7: true when walking onto this stop now is a quiet pass (a won plain fight stop, roll over 30%)
  R.quietPass = function (D, st, id, sid, date, roll) {
    var V = stopView(D, st, id, sid, date);
    if (!V || V.kind !== 'fight' || !RPG.k24StopGroup(D, st, id, sid, date)) return false;
    return !RPG.k24PassFight(D, st, id, sid, roll);
  };
  // What Go does at a stop: { screen, args, board? } or { toast, rest? }. has(name) says if a screen exists.
  R.action = function (D, st, id, sid, date, has) {
    var V = stopView(D, st, id, sid, date), back = { screen: 'board', args: { board: id } };
    if (!V) return { toast: 'Nothing here now.' };
    var nm = V.name || sid, want = function (scr, args) { return has(scr) ? { screen: scr, args: args } : { toast: nm + ': that screen joins at the merge.' }; };
    // KI join: the story flow first (duels, bosses, scenes, recruits, jobs, army: ui/flow.js), then the plain stop
    var fl = K24UI.flow ? K24UI.flow.stop(D, st, id, sid, V, has) : null;
    if (fl) return fl;
    var duel = V.duel && !(st.flags || {})[V.duel] ? { screen: 'duel', args: { duel: V.duel, back: back } } : null;
    var group = RPG.k24StopGroup(D, st, id, sid, date);
    switch (V.kind) {
      case 'fight': case 'boss':
        if (!group) return { toast: nm + ': all quiet.' };
        var fb = { screen: 'board', args: { board: id, won: sid } };
        if (V.scene && V.kind === 'boss' && has('cut')) return { screen: 'cut', args: { scene: V.scene, then: { screen: 'fight5', args: { group: group, boss: V.boss || true, back: fb } } } };
        return want('fight5', { group: group, boss: V.kind === 'boss' ? (V.boss || true) : undefined, back: fb });
      case 'town': case 'inn': case 'shop':
        // 15.22: a town stop opens its walk map (inn and shop stops stay one tap)
        var wt = V.kind === 'town' && K24UI.walkAt ? K24UI.walkAt(D, V, id) : null;
        if (wt && has('walk')) return { screen: 'walk', args: { at: wt, stop: sid, shop: V.shop, fresh: true, back: { screen: 'board', args: { board: id, stop: sid } } } };
        return want('town', { place: V.place || D.boards[id].place, shop: V.shop, tab: V.kind === 'inn' ? 'inn' : V.kind === 'shop' ? 'shop' : undefined, back: back });
      case 'castle': return has('walk') ? { screen: 'walk', args: { at: 'castle', stop: sid, fresh: true, back: { screen: 'board', args: { board: id, stop: sid } } } } : want('castle', { back: back });
      case 'event': case 'npc': case 'crypt':
        if (V.scene && has('cut')) return { screen: 'cut', args: { scene: V.scene, then: duel && has('duel') ? duel : back } };
        if (duel) return want('duel', duel.args);
        if (V.seat) return { toast: V.recruit === 'yes' ? K24UI.who(V.seat) + ' is here and wants to join.' : K24UI.who(V.seat) + ' is here. ' + (RPG.k24SeatHint ? RPG.k24SeatHint(D, st, V.seat, 0) || 'Not yet.' : 'Not yet.') };
        return { toast: nm + (V.rumour ? ': "' + V.rumour + '"' : ': all quiet now.') };
      case 'dungeon':
        if (has('walk') && K24UI.walkAt(D, V, id)) return { screen: 'walk', args: { at: 'dg:' + V.dungeon, stop: sid, fresh: true, back: { screen: 'board', args: { board: id, stop: sid } } } };
        return has('dungeon') ? { screen: 'dungeon', args: { dungeon: V.dungeon, back: { screen: 'board', args: { board: id, stop: sid } } } } : { toast: nm + ': dungeons are not in this preview yet.' };
      case 'army': return has('armyPrep') ? { screen: 'armyPrep', args: { battle: V.battle, back: back } } : { toast: nm + ': the army battle screen joins at the merge.' };
      case 'camp':   // RPG-RULES 6: one rest, then a recharge (world/roadrules.js)
        var ck = RPG.k24CampKey(id, sid);
        if (!RPG.k24CampReady(D, st, ck).ok) return { toast: nm + ': the fire is low. ' + RPG.k24CampLine(D, st, ck) };
        return { toast: nm + ': you rest. Everyone is back to full HP. Saved.', rest: true, camp: ck };
      case 'chest': case 'shrine': case 'job': return { toast: nm + (V.loot ? ': ' + lootLine(V.loot) : ': nothing left.'), loot: V.loot || null };
      case 'ruin':
        var wr = has('walk') && K24UI.walkAt ? K24UI.walkAt(D, V, id) : null;
        if (wr) return { screen: 'walk', args: { at: wr, stop: sid, fresh: true, back: { screen: 'board', args: { board: id, stop: sid } } } };
        return { toast: nm + ': a ruin. ' + (V.sign || '') };
      case 'edge': case 'land': case 'wake':
        var to = V.to || {};
        if (to.board === 'return') {   // back to where the Void was entered (K4); the screen keeps that spot in st.voidFrom
          var vf = st.voidFrom || { board: 'b_lowferry' };
          return { screen: 'board', args: { board: vf.board, stop: vf.stop }, board: vf.board, stop: vf.stop };
        }
        if (!to.board) return { toast: nm + ': the road goes on later.' };
        if (to.board === 'b_void') return { screen: has('voidenter') ? 'voidenter' : 'board', args: has('voidenter') ? { then: { screen: 'board', args: { board: 'b_void' } } } : { board: 'b_void' }, board: 'b_void', from: { board: id, stop: sid } };
        return { screen: 'board', args: { board: to.board, stop: to.stop }, board: to.board, stop: to.stop };
      default: return { toast: nm };
    }
  };
  function lootLine(L) {
    var bits = (L.items || []).map(function (i) { return K24UI.name('items', i); });
    if (L.gold) bits.push(L.gold + ' gold');
    (L.runes || []).forEach(function (r) { bits.push(K24UI.name('items', r) + ' rune'); });
    return bits.length ? 'found ' + bits.join(', ') + '.' : 'empty.';
  }
  R.lootLine = lootLine;

  // ---------------- the screen (browser only) ----------------
  var cur = null;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var LANTERN = { town: 1, inn: 1, camp: 1, crypt: 1, castle: 1, shop: 1, npc: 1 };
  function svgOf(V) {
    var A = K24UI.boardArt, D = V.D, G = V.G, style = V.style, by = {}, pts = [], s = '';
    V.list.forEach(function (x) { by[x.id] = x; pts.push(G.xy(x.v)); });
    var edges = RPG.k24Edges(D, K24UI.st, V.id, V.date).filter(function (e) { return by[e.a] && by[e.b]; });
    function free(x, y, pad) {
      for (var i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0] - x, pts[i][1] - y) < pad + 30) return false;
      for (i = 0; i < edges.length; i++) {
        var a = G.xy(by[edges[i].a].v), b = G.xy(by[edges[i].b].v);
        for (var j = 0; j <= 8; j++) if (Math.hypot(a[0] + (b[0] - a[0]) * j / 8 - x, a[1] + (b[1] - a[1]) * j / 8 - y) < pad + 10) return false;
      }
      return true;
    }
    s += A.ground(style, G.W, G.H, { free: free, zones: style === 'B' ? R.zones(D, V.id, G) : null, side: G.side });
    if (V.night && style !== 'V') s += A.nightWash(G.W, G.H);
    var W = RPG.k24World(K24UI.st), seen = W.seen[V.id] || {};
    edges.forEach(function (e, i) {
      s += A.path(G.xy(by[e.a].v), G.xy(by[e.b].v), { bend: (i % 2 ? 1 : -1) * 9, walked: !!(seen[e.a] && seen[e.b]), locked: !e.open, lane: style === 'C', style: style, void: style === 'V' });
    });
    V.list.forEach(function (x) {
      var v = x.v, c = G.xy(v), can = V.next.indexOf(x.id) >= 0, sel = V.sel === x.id, lk = V.locks[x.id];
      var label = (v.name || x.id) + ', ' + (KIND[v.kind] || v.kind) + (v.kind === 'fight' && RPG.k24Fought(K24UI.st, V.id, x.id) ? ', fought: 30% to meet foes again' : '') + (lk ? ', locked: ' + (lk.whoName ? lk.whoName + ' can open it' : 'opens later') : '') +
        (x.here ? ', you are here' : can ? ', you can go here' : '');
      s += '<g class="k24b-stop' + (can ? ' can' : '') + (x.here ? ' here' : '') + (sel ? ' sel' : '') + (lk ? ' locked' : '') + '" data-stop="' + x.id + '" role="button" tabindex="0" aria-label="' + esc(label) + '" transform="translate(' + Math.round(c[0]) + ' ' + Math.round(c[1]) + ')">';
      s += '<circle r="30" fill="transparent"/>';
      if (can || sel) s += '<circle r="25" fill="none" stroke="' + (sel ? A.C.red : (style === 'V' ? '#111' : A.C.blue)) + '" stroke-width="5"' + (style === 'V' && !sel ? ' stroke-dasharray="5 4"' : '') + '/>';
      s += A.badge(v.kind, { locked: !!lk, lantern: V.night && style !== 'V' && LANTERN[v.kind], void: style === 'V' && !v.accent });
      if (v.accent) s += '<circle r="22" fill="none" stroke="#b8392b" stroke-width="3"/>';
      if (v.recruit) s += '<g transform="translate(15 -17)"><circle r="7.5" fill="' + (v.recruit === 'yes' ? A.C.red : '#fff') + '" stroke="' + A.C.ink + '" stroke-width="1.6"/><text y="3.5" text-anchor="middle" class="k24b-pin' + (v.recruit === 'yes' ? ' y' : '') + '">' + (v.recruit === 'yes' ? '\u2605' : '?') + '</text></g>';
      if (v.kind === 'fight' && RPG.k24Fought(K24UI.st, V.id, x.id)) s += '<g class="k24b-fought" transform="translate(-17 -17)"><circle r="7.5" fill="' + A.C.wheat + '" stroke="' + A.C.ink + '" stroke-width="1.6"/><path d="M-3.5 0.5 L-1 3 L3.5 -2.5" fill="none" stroke="' + A.C.ink + '" stroke-width="1.8" stroke-linecap="round"/></g>';
      if (v.isNew) s += '<g transform="translate(-26 -24)"><rect width="30" height="13" rx="6" fill="' + A.C.wheat + '" stroke="' + A.C.ink + '" stroke-width="1.4"/><text x="15" y="10" text-anchor="middle" class="k24b-new">NEW</text></g>';
      var ly = c[1] > G.H - 70 ? -31 : 37;
      s += '<text class="k24b-lbl' + (V.night && style !== 'V' ? ' nt' : '') + '" y="' + ly + '" text-anchor="middle">' + esc(v.name || x.id) + '</text></g>';
    });
    var h = by[V.at] ? G.xy(by[V.at].v) : [G.W / 2, G.H - 40];
    s += '<g class="k24b-hero" style="transform:translate(' + Math.round(h[0] + 20) + 'px,' + Math.round(h[1] - 6) + 'px)">' + A.hero({ void: style === 'V' }) + '</g>';
    return '<svg class="k24b-svg" viewBox="0 0 ' + G.W + ' ' + G.H + '"' + (G.side ? ' width="' + G.W + '" height="' + G.H + '"' : '') + ' role="group" aria-label="Route board">' + A.defs() + s + '</svg>';
  }

  function render() {
    var V = cur, h = K24UI.h, host = V.host, D = V.D, st = K24UI.st, B = D.boards[V.id];
    V.list = R.stops(D, st, V.id, V.date, V.at);
    V.next = RPG.k24Next(D, st, V.id, V.at, V.date);
    V.locks = {};
    RPG.k24Edges(D, st, V.id, V.date).forEach(function (e) { if (e.open) return; var o = e.a === V.at ? e.b : e.b === V.at ? e.a : null; if (o) V.locks[o] = R.lockTo(D, st, V.id, V.at, o, V.date); });
    if (V.sel && V.next.indexOf(V.sel) < 0) V.sel = null;
    var keep = host.querySelector('.k24b-box'), sx = keep ? keep.scrollLeft : null;
    K24UI.clear(host); host.classList.add('k24b', 'k24b-' + V.style); if (V.night) host.classList.add('k24b-night');
    var menu = K24UI.btn('Menu', function () { if (K24UI.has('menus')) K24UI.go('menus', { back: { screen: 'board', args: { board: V.id } } }); }, 'k24-back');
    host.appendChild(h('header', { class: 'k24-top' }, [menu, h('h1', { class: 'k24-title', text: K24UI.chapterTitle(D, B.chapter || st.ch) }),
      h('span', { class: 'k24-topr' + (K24UI.orderBtn ? ' k24-topr-o' : '') }, [K24UI.orderBtn ? K24UI.orderBtn({ screen: 'board', args: { board: V.id } }) : null, K24UI.bookBtn({ screen: 'board', args: { board: V.id } }), h('span', { class: 'k24-gold', text: st.gold + ' g', 'aria-label': st.gold + ' gold' })])]));
    host.appendChild(h('div', { class: 'k24b-sub' }, [h('b', { text: B.name || K24UI.name('places', B.place) }),
      h('span', { text: ' · ' + K24UI.chapterNo(B.chapter || st.ch) + ' · ' + (STYLE[V.style] || '') }),
      V.night ? h('span', { class: 'k24b-chip', text: 'Night' }) : null, V.preview ? h('span', { class: 'k24b-chip pv', text: 'Stand-in board' }) : null]));
    var box = h('div', { class: 'k24b-box' + (V.G.side ? ' side' : ''), html: svgOf(V) });
    host.appendChild(box);
    var hx = V.list.filter(function (x) { return x.id === V.at; })[0], here = hx ? hx.v : {};
    var zone = RPG.k24Zone ? RPG.k24Zone(D, V.id, V.at) : null;
    host.appendChild(h('div', { class: 'k24-card k24b-card' }, [h('span', { class: 'k24b-k', text: 'Here' }),
      h('div', { class: 'k24-card-t' }, [h('b', { text: here.name || V.at || '' }), h('span', { text: (here.ruin ? 'Ruin. ' + (here.sign || '') : R.kindLine(D, st, V.id, V.at, here)) +
        (zone ? ' · ' + (zone.name || zone.id) + (zone.only ? ': ' + zone.only : '') : '') + (here.rumour ? ' · "' + here.rumour + '"' : '') })]),
      here.kind && !/road/.test(here.kind) ? K24UI.btn('Open', function () { act(V.at); }, 'k24-ghost') : null]));
    var sel = V.sel && V.list.filter(function (x) { return x.id === V.sel; })[0];
    host.appendChild(h('div', { class: 'k24-card k24b-card' + (sel ? ' on' : '') }, sel ? [h('span', { class: 'k24b-k', text: 'Next' }),
      h('div', { class: 'k24-card-t' }, [h('b', { text: sel.v.name || V.sel }), h('span', { text: KIND[sel.v.kind] || '' })]),
      K24UI.btn('Go', function () { walk(V.sel); }, 'k24-go')] : [h('span', { class: 'k24b-hint', text: 'Tap a stop with a blue ring, then Go. A lock says who can open it.' })]));
    box.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-stop]'); if (g) tap(g.getAttribute('data-stop')); });
    box.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var g = e.target.closest && e.target.closest('[data-stop]'); if (g) { e.preventDefault(); tap(g.getAttribute('data-stop')); } });
    if (V.G.side) {   // keep the party in view on a sideways strip
      var hp = hx ? V.G.xy(hx.v)[0] : 0;
      box.scrollLeft = sx != null && V.keepScroll ? sx : Math.max(0, hp - box.clientWidth / 2);
    }
    V.keepScroll = false;
  }
  function tap(sid) {
    var V = cur;
    if (sid === V.at) { V.sel = null; V.keepScroll = true; render(); return; }
    if (V.next.indexOf(sid) >= 0) { V.sel = sid; V.keepScroll = true; render(); K24UI.say(((V.D.boards[V.id].stops[sid] || {}).name || sid) + ' picked. Tap Go.'); return; }
    if (V.locks[sid]) { lockTip((V.D.boards[V.id].stops[sid] || {}).name || sid, V.locks[sid]); return; }
    K24UI.toast('Not linked from here. Walk one path at a time.');
  }
  function lockTip(name, lk) {
    var h = K24UI.h, st = K24UI.st, joined = lk.who && ((st.seats && st.seats[lk.who]) || (st.heroes && st.heroes[lk.who]));
    K24UI.sheet('Locked: ' + name, [h('div', { class: 'k24b-tip' }, [
      h('p', { class: 'k24b-who' }, [h('span', { class: 'k24b-lock', 'aria-hidden': 'true', html: '<svg viewBox="-8 -9 16 17" width="18" height="18"><rect x="-5" y="-1" width="10" height="8" rx="2" fill="#3b2617"/><path d="M-3-1V-3.5A3 3 0 0 1 3-3.5V-1" fill="none" stroke="#3b2617" stroke-width="1.8"/></svg>' }),
        h('b', { text: lk.whoName ? lk.whoName + ' can open this.' : 'This opens later in the story.' })]),
      lk.hint ? h('p', { text: lk.hint }) : null,
      lk.who && !joined ? h('p', { class: 'k24b-mute', text: lk.whoName + ' has not joined yet. The Seat Board has a hint.' }) : null,
      lk.who && joined ? h('p', { class: 'k24b-mute', text: 'Bring ' + lk.whoName + ' in the party.' }) : null])]);
  }
  function walk(sid) {
    var V = cur, r = RPG.k24Walk(V.D, K24UI.st, V.id, sid, V.date);
    V.sel = null;
    if (!r) { V.keepScroll = true; render(); return; }
    var svg = V.host.querySelector('.k24b-svg'), hero = svg && svg.querySelector('.k24b-hero'), c = V.G.xy(r.view || V.D.boards[V.id].stops[sid]);
    var done = function () { V.at = sid; K24UI.st.at = { board: V.id, stop: sid }; K24UI.save(); V.keepScroll = true; render(); if (r.first && r.view && r.view.isNew) K24UI.toast('New: ' + r.view.name); act(sid, true); };
    if (!hero || K24UI.calm()) { done(); return; }
    hero.style.transform = 'translate(' + Math.round(c[0] + 20) + 'px,' + Math.round(c[1] - 6) + 'px)';
    V.timer = root.setTimeout(done, 620);
  }
  function act(sid, passing) {
    var V = cur, st = K24UI.st;
    // RPG-RULES 7: a won fight stop starts a fight on a later pass only 30% of the time (Open still fights it)
    if (passing && R.quietPass(V.D, st, V.id, sid, V.date, Math.random())) { var qt = ((V.D.boards[V.id].stops[sid] || {}).name || sid) + ': quiet this time. Open to fight again.'; K24UI.toast(qt); K24UI.say(qt); return; }
    var a = R.action(V.D, st, V.id, sid, V.date, K24UI.has);
    if (a.rest) { if (a.camp) RPG.k24CampUse(V.D, st, a.camp); else RPG.k24Rest(V.D, st); if (K24UI.flow) K24UI.flow.rested(st); }
    if (a.loot) {   // shortcut: chest loot is taken once (marked with k24Won); no frozen K4 call opens a chest yet
      var W = RPG.k24World(st);
      if (W.won[V.id] && W.won[V.id][sid]) a.toast = (V.D.boards[V.id].stops[sid].name || sid) + ': already taken.';
      else { (a.loot.items || []).forEach(function (i) { if (RPG.k24BagAdd) RPG.k24BagAdd(st, i, 1); else st.bag[i] = (st.bag[i] || 0) + 1; }); st.gold += a.loot.gold || 0; RPG.k24Won(V.D, st, V.id, sid); }
    }
    if (a.rest || a.loot || a.save) { K24UI.save(); render(); }
    if (a.toast) { K24UI.toast(a.toast); K24UI.say(a.toast); return; }
    if (a.from) st.voidFrom = a.from;
    if (a.board) { st.at = { board: a.board, stop: a.stop || null }; K24UI.save(); }
    K24UI.go(a.screen, a.args);
  }

  K24UI.screens.board = {
    open: function (host, args) {
      var st = K24UI.st, id = args.board || (st.at && st.at.board) || 'b_lowferry', got = R.dFor(K24UI.D(), id), D = got.D, B = D.boards[id];
      var date = R.date(args.night), want = args.stop || (st.at && st.at.board === id ? st.at.stop : null);
      var at = RPG.k24EnterBoard(D, st, id, want && B.stops[want] ? want : null);
      st.at = { board: id, stop: at };
      var won = args.result === 'win' || (args.result && args.result.over === 'win');
      if (args.won && won) RPG.k24Won(D, st, id, args.won);   // a fight from this board was won: K4 marks it
      // KI join: the story flow hears the result (stop flags, duel and boss scenes, chapter) and may go on at once
      var nx = K24UI.flow ? K24UI.flow.back(D, st, id, args) : null;
      if (K24UI.flow) K24UI.flow.sync(D, st);
      K24UI.save();
      if (nx) { K24UI.go(nx.screen, nx.args); return; }
      cur = { host: host, id: id, D: D, preview: got.preview, date: date, night: R.night(date), at: at, sel: null, style: R.style(B), G: R.geo(B) };
      if (args.sel && RPG.k24Next(D, st, id, at, date).indexOf(args.sel) >= 0) cur.sel = args.sel;
      render();
      if (args.result) K24UI.say(won ? 'Won.' : String(args.result.over || args.result));
      if (args.lost) { K24UI.toast('The party wakes at the last rest. Everyone is back to full HP.'); K24UI.say('The party wakes at the last rest, at full HP.'); }
      if (args.tip && cur.locks[args.tip]) lockTip(B.stops[args.tip].name || args.tip, cur.locks[args.tip]);
    },
    close: function () {
      if (cur && cur.timer) root.clearTimeout(cur.timer);
      var bg = root.document && root.document.querySelector('.k24-sheet-bg'); if (bg) bg.parentNode.removeChild(bg);
      cur = null;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
