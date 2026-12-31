// Pip Knights24 screens (K6): the route board (K24UI.screens.board { board, night, sel }). OWNER: K6-C roam.
// Base: rpg3-knights/roam/board.html (owner passed, 15.17): rows bottom-up, fixed stops linked by paths, the hero walks
// one path at a time to a linked stop (blue ring), tap it, then Go. Locked stops / paths show a lock AND who opens them.
// Night (15.11, phone clock via RPG.k24IsNight) darkens the board art, lights lanterns and shows night-only stops.
// Data: D.boards[id] (K4): { style, place, chapter, stops: { id: { kind, name, x 0..1, row, group, boss, scene, duel,
// dungeon, place, to, when, gone, night, need: { hero, hint } } }, edges: [[a, b, { need, lane }]], looks }.
// The pure helpers (K24UI.roam) run in node; the screen part touches the DOM only inside open().
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;

  // shortcut: preview boards for the K4 stub (its boards have no stops yet). Used ONLY while D.boards[id].stops is empty
  // or the board is missing; drop this table once world/chN.js fills the boards.
  function S(kind, name, x, row, o) { var s = { kind: kind, name: name, x: x, row: row }; for (var k in o) s[k] = o[k]; return s; }
  var PREVIEW = {
    b_lowferry: { style: 'A', place: 'lowferry', chapter: 'ch1', start: 'ferry', stops: {
      ferry: S('town', 'Low Ferry', 0.5, 0, { place: 'lowferry' }), reeds: S('fight', 'Reed Bank', 0.2, 1, { group: 'lowferry_g1' }),
      skiff: S('chest', 'Old Skiff', 0.8, 1), mud: S('story', 'Mud Field', 0.5, 2, { scene: 'ch1_open' }),
      rope: S('duel', 'Ferry Rope', 0.18, 3, { duel: 'du_brask' }), moor: S('night', 'Lantern Moor', 0.82, 3, { night: true, rumour: 'Only seen after dark.', seat: 'corvane' }),
      den: S('dungeon', 'Reed Den', 0.4, 4, { dungeon: 'd_reedden' }), sluice: S('chest', 'Sluice Gate', 0.84, 4, { need: { hero: 'wat', hint: 'Wat can mend the sluice gate.' } }),
      bog: S('boss', 'Bog Warden', 0.5, 5, { group: 'lowferry_g1', boss: 'bogwarden' }) },
      edges: [['ferry', 'reeds'], ['ferry', 'skiff'], ['reeds', 'mud'], ['skiff', 'mud'], ['mud', 'rope'], ['mud', 'moor'], ['moor', 'sluice'],
        ['rope', 'den'], ['mud', 'den'], ['den', 'bog'], ['sluice', 'bog']] },
    b_mistfen: { style: 'B', place: 'mistfen', chapter: 'ch2', start: 'camp', zones: ['Reed Zone', 'Eel Zone', 'Mist Zone'], stops: {
      camp: S('camp', 'Fen Camp', 0.5, 0), eels: S('fight', 'Eel Pools', 0.22, 1, { group: 'mistfen_g1' }), cart: S('chest', 'Sunk Cart', 0.78, 1),
      knife: S('duel', 'Knife Rock', 0.28, 2, { duel: 'du_rook' }), inn: S('town', 'Mist Inn', 0.72, 2, { place: 'mistfen' }),
      bell: S('story', 'Drowned Bell', 0.5, 3, { scene: 'c2_bell' }), moss: S('night', 'Cure Moss', 0.86, 3, { night: true, rumour: 'The moss glows only at night.' }),
      ruin: S('dungeon', 'Ringmoot Ruin', 0.2, 4, { dungeon: 'd_ringmootruin' }), gate: S('fight', 'Drowned Gate', 0.72, 4, { group: 'mistfen_g2', need: { hero: 'hedda', hint: 'Hedda knows the gate song.' } }),
      wyrm: S('boss', 'Mire Wyrm', 0.5, 5, { group: 'mistfen_g3', boss: 'mirewyrm' }) },
      edges: [['camp', 'eels'], ['camp', 'cart'], ['eels', 'knife'], ['cart', 'inn'], ['knife', 'bell'], ['inn', 'bell'], ['inn', 'moss'], ['bell', 'ruin'],
        ['bell', 'gate'], ['ruin', 'wyrm'], ['gate', 'wyrm']] },
    b_coppersteps: { style: 'A', place: 'coppersteps', chapter: 'ch3', start: 'camp', stops: {
      camp: S('camp', 'Steps Camp', 0.5, 0), smithy: S('town', 'Smithy Row', 0.2, 1, { place: 'coppersteps' }), slag: S('fight', 'Slag Heap', 0.8, 1, { group: 'coppersteps_g1' }),
      castle: S('castle', 'Ringmoot', 0.5, 2), inn: S('inn', 'Copper Inn', 0.15, 3, { place: 'coppersteps', rumour: 'Someone is only seen after dark.' }),
      ore: S('fight', 'Ore Cut', 0.56, 3, { group: 'coppersteps_g2' }), bridge: S('story', "Wat's Bridge", 0.3, 4, { scene: 'c3_bridge' }),
      east: S('edge', 'East: Upper Steps', 0.86, 4, { to: 'b_fencauseway' }), crypt: S('night', 'Old Crypt', 0.84, 5.4, { night: true, seat: 'corvane', rumour: 'Only seen after dark.' }),
      mine: S('dungeon', 'Steps Mine', 0.2, 5.4, { dungeon: 'd_stepsmine' }), ram: S('boss', 'Brass Ram', 0.5, 6.4, { group: 'coppersteps_g3', boss: 'brassram' }) },
      edges: [['camp', 'smithy'], ['camp', 'slag'], ['smithy', 'castle'], ['slag', 'castle'], ['castle', 'inn'], ['castle', 'ore'], ['inn', 'bridge'],
        ['ore', 'bridge'], ['ore', 'east', { need: { hero: 'iolo', hint: 'Iolo can cut the rope lift free.' } }], ['ore', 'crypt'], ['bridge', 'mine'], ['mine', 'ram'], ['bridge', 'ram']] },
    b_gallowcrag: { style: 'C', place: 'gallowcrag', chapter: 'ch9', start: 'harbour', stops: {
      harbour: S('town', 'Crag Harbour', 0.5, 0, { place: 'gallowcrag' }), wreck: S('chest', 'Wreck', 0.2, 1), cliff: S('fight', 'Cliff Path', 0.8, 1, { group: 'gallowcrag_g1' }),
      cairn: S('story', 'Last Cairn', 0.5, 2, { scene: 'c9_cairn' }), odrec: S('duel', 'Iron Steps', 0.25, 3, { duel: 'du_odrec' }),
      rift: S('edge', 'The Void Rift', 0.8, 3, { to: 'b_void' }), cove: S('chest', 'Hidden Cove', 0.18, 4, { need: { hero: 'saffi', hint: "Saffi's rune shows the cove path." } }),
      keep: S('dungeon', 'Gallow Keep', 0.62, 4, { dungeon: 'd_gallowkeep' }), heart: S('boss', 'Claspheart', 0.5, 5, { group: 'gallowcrag_g2', boss: 'claspheart' }) },
      edges: [['harbour', 'wreck', { lane: true }], ['harbour', 'cliff'], ['wreck', 'cairn'], ['cliff', 'cairn'], ['cairn', 'odrec'], ['cairn', 'rift'], ['odrec', 'cove'],
        ['odrec', 'keep'], ['rift', 'keep'], ['keep', 'heart']] },
    b_void: { style: 'V', place: 'voidland', chapter: 'void', start: 'wake', stops: {
      wake: S('camp', 'Grey Wake', 0.5, 0), specks: S('fight', 'Speck Swarm', 0.22, 1, { group: 'voidland_g1' }), hound: S('fight', 'Grain Hound', 0.78, 1, { group: 'voidland_g2' }),
      page: S('chest', 'Torn Page', 0.5, 2), echo: S('story', 'Ink Echo', 0.2, 3, { scene: 'v_echo' }), hidden: S('chest', 'Blank Stair', 0.8, 3, { need: { hero: 'wyn', hint: 'Ink Sight shows a hidden path.' } }),
      edge: S('boss', 'Corve at the Edge', 0.5, 4, { group: 'voidland_g3', boss: 'corve', accent: true }) },
      edges: [['wake', 'specks'], ['wake', 'hound'], ['specks', 'page'], ['hound', 'page'], ['page', 'echo'], ['page', 'hidden'], ['echo', 'edge'], ['hidden', 'edge']] }
  };
  var STYLE = { A: 'Route board', B: 'Strip board', C: 'Parchment board', V: 'The Void' };
  var KIND = { town: 'Town · shops, rest, seats', castle: 'Castle · Ringmoot', fight: 'Fight · fixed foes', boss: 'Boss', chest: 'Chest',
    story: 'Story', duel: 'Duel · read the tells', dungeon: 'Dungeon', camp: 'Camp · rest and save', inn: 'Inn · rest, rumours', edge: 'Path to the next board',
    night: 'Night only · 20:00-04:00' };

  var R = K24UI.roam = {};
  R.PREVIEW = PREVIEW; R.KIND = KIND; R.STYLE = STYLE;
  // The board to draw: K4's when it has stops, else the preview stand-in. { b, preview } or null.
  R.board = function (D, id) {
    var real = D && D.boards && D.boards[id];
    if (real && real.stops && Object.keys(real.stops).length) return { b: real, preview: false };
    return PREVIEW[id] ? { b: PREVIEW[id], preview: true } : null;
  };
  R.edges = function (B) {
    return (B.edges || []).map(function (e) {
      if (Array.isArray(e)) return { a: e[0], b: e[1], need: e[2] && e[2].need || null, lane: !!(e[2] && e[2].lane) };
      return { a: e.a || e.from, b: e.b || e.to, need: e.need || null, lane: !!e.lane };
    });
  };
  R.start = function (B) {
    if (B.start && B.stops[B.start]) return B.start;
    var ids = Object.keys(B.stops); ids.sort(function (a, b) { return (B.stops[a].row || 0) - (B.stops[b].row || 0); });
    return ids[0] || null;
  };
  // A lock: null when open, else { hero, who, hint }. shortcut: "open" = that hero is seated or in the save (or the
  // need's flag is set); no frozen engine call covers need yet, so the screen checks it. Swap in K4's once there is one.
  R.lock = function (st, need) {
    if (!need) return null;
    if (need.hero && ((st.seats && st.seats[need.hero]) || (st.heroes && st.heroes[need.hero]))) return null;
    if (need.flag && st.flags && st.flags[need.flag]) return null;
    if (!need.hero && !need.flag) return null;
    return { hero: need.hero || null, who: need.hero && K24UI.who ? K24UI.who(need.hero) : (need.hero || ''), hint: need.hint || '' };
  };
  // The clock to pass the world rules: night=1 forces 22:00, night=0 noon, else the real phone clock.
  R.date = function (night) {
    var d = new Date();
    if (night === '1' || night === 1 || night === true) d.setHours(22, 0, 0, 0);
    else if (night === '0' || night === 0 || night === false) d.setHours(12, 0, 0, 0);
    return d;
  };
  R.night = function (date) { return !!(RPG.k24IsNight && RPG.k24IsNight(date)); };
  // Is a stop on the board now? K4's k24StopShown decides; preview boards also apply their own when / night keys
  // (shortcut: the K4 stub says yes to every stop).
  R.shown = function (D, st, id, sid, B, preview, date) {
    var s = B.stops[sid], ok = RPG.k24StopShown ? RPG.k24StopShown(D, st, id, sid, date) : true;
    if (preview) ok = ok && (!s.night || R.night(date)) && (!s.when || !!(st.flags && st.flags[s.when]));
    return !!ok;
  };
  // A fallen town (15.9): K4's k24PlaceGone for the stop's place; preview stops may carry gone: flag.
  R.gone = function (D, st, s, preview) {
    var g = s.place && RPG.k24PlaceGone ? RPG.k24PlaceGone(D, st, s.place) : null;
    if (!g && preview && s.gone && st.flags && st.flags[s.gone]) g = { to: s.goneTo || null, rumour: s.rumour || '' };
    return g;
  };
  // Every stop with its state for drawing: [{ id, s, locked, gone, here }].
  R.stops = function (D, st, id, B, preview, date, at) {
    return Object.keys(B.stops).filter(function (sid) { return R.shown(D, st, id, sid, B, preview, date); }).map(function (sid) {
      var s = B.stops[sid];
      return { id: sid, s: s, locked: R.lock(st, s.need), gone: R.gone(D, st, s, preview), here: sid === at };
    });
  };
  // Stops one open path away (both stops shown, neither the path nor the far stop locked).
  R.next = function (D, st, id, B, preview, date, from) {
    var shown = {}; R.stops(D, st, id, B, preview, date, from).forEach(function (x) { shown[x.id] = x; });
    var out = [];
    R.edges(B).forEach(function (e) {
      var to = e.a === from ? e.b : e.b === from ? e.a : null;
      if (!to || !shown[to] || !shown[from] || R.lock(st, e.need) || shown[to].locked) return;
      if (out.indexOf(to) < 0) out.push(to);
    });
    return out;
  };
  // Why a linked stop cannot be walked to: the first lock on the way (the path's, then the stop's), or null.
  R.lockTo = function (st, B, from, to) {
    var e = R.edges(B).filter(function (x) { return (x.a === from && x.b === to) || (x.b === from && x.a === to); })[0];
    return (e && R.lock(st, e.need)) || R.lock(st, B.stops[to].need);
  };
  R.geo = function (B) {
    var rows = 0; Object.keys(B.stops).forEach(function (k) { rows = Math.max(rows, B.stops[k].row || 0); });
    var W = 360, RH = 76, H = Math.round(96 + rows * RH);
    return { W: W, H: H, xy: function (s) { return [30 + (s.x == null ? 0.5 : s.x) * 300, H - 52 - (s.row || 0) * RH]; } };
  };
  // What Go does at a stop: { screen, args } or { toast }. has(name) says if a screen exists (K24UI.has).
  R.action = function (D, st, id, B, sid, has) {
    var s = B.stops[sid], back = { screen: 'board', args: { board: id } }, nm = s.name || sid, want = function (scr, args, miss) {
      return has(scr) ? { screen: scr, args: args } : { toast: miss || (nm + ': that screen joins at the merge.') };
    };
    switch (s.kind) {
      case 'fight': return want('fight5', { group: s.group, back: back });
      case 'boss': return want('fight5', { group: s.group, boss: s.boss || true, back: back });
      case 'town': case 'inn': return want('town', { place: s.place || B.place, back: back });
      case 'castle': return want('castle', { back: back });
      case 'story': return want('cut', { scene: s.scene, then: back });
      case 'duel': return want('duel', { duel: s.duel, back: back });
      case 'dungeon': return has('dungeon') ? { screen: 'dungeon', args: { dungeon: s.dungeon, back: back } } : { toast: nm + ': dungeons are not in this preview yet.' };
      case 'camp': return { toast: nm + ': you rest a while. Saved.', rest: true };
      case 'chest': return { toast: nm + ': a chest. Loot comes with the K4 tables.' };
      case 'edge':
        if (!s.to) return { toast: nm + ': the road goes on later in the story.' };
        if (s.to === 'b_void' && has('voidenter')) return { screen: 'voidenter', args: { then: { screen: 'board', args: { board: 'b_void' } } }, board: 'b_void' };
        return { screen: 'board', args: { board: s.to }, board: s.to };
      case 'night': return { toast: s.seat ? K24UI.who(s.seat) + ' waits here after dark.' : nm + ': ' + (s.rumour || 'only seen after dark.') };
      default: return { toast: nm };
    }
  };

  // ---------------- the screen (browser only) ----------------
  var cur = null;
  function svgOf(V) {
    var A = K24UI.boardArt, B = V.B, G = V.G, style = V.style, list = V.list, by = {}, s = '', pts = [];
    list.forEach(function (x) { by[x.id] = x; pts.push(G.xy(x.s)); });
    var edges = R.edges(B).filter(function (e) { return by[e.a] && by[e.b]; });
    function free(x, y, pad) {
      for (var i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0] - x, pts[i][1] - y) < pad + 30) return false;
      for (i = 0; i < edges.length; i++) {
        var a = G.xy(by[edges[i].a].s), b = G.xy(by[edges[i].b].s);
        for (var j = 0; j <= 8; j++) if (Math.hypot(a[0] + (b[0] - a[0]) * j / 8 - x, a[1] + (b[1] - a[1]) * j / 8 - y) < pad + 10) return false;
      }
      return true;
    }
    s += A.ground(style, G.W, G.H, { free: free, zones: B.zones });
    if (V.night && style !== 'V') s += A.nightWash(G.W, G.H);
    edges.forEach(function (e, i) {
      var lock = R.lock(V.st, e.need);
      s += A.path(G.xy(by[e.a].s), G.xy(by[e.b].s), { bend: (i % 2 ? 1 : -1) * 9, walked: false, locked: !!lock, lane: e.lane, style: style, void: style === 'V' });
    });
    list.forEach(function (x) {
      var c = G.xy(x.s), can = V.next.indexOf(x.id) >= 0, sel = V.sel === x.id, kind = x.gone ? 'ruin' : x.s.kind;
      var label = (x.s.name || x.id) + ', ' + (x.gone ? 'fallen town' : KIND[x.s.kind] || x.s.kind) + (x.locked ? ', locked: ' + x.locked.who + ' can open it' : '') +
        (x.here ? ', you are here' : can ? ', you can go here' : '');
      s += '<g class="k24b-stop' + (can ? ' can' : '') + (x.here ? ' here' : '') + (sel ? ' sel' : '') + (x.locked ? ' locked' : '') + '" data-stop="' + x.id + '" role="button" tabindex="0" aria-label="' + esc(label) + '" transform="translate(' + c[0] + ' ' + c[1] + ')">';
      s += '<circle r="30" fill="transparent"/>';
      if (can || sel) s += '<circle r="25" fill="none" stroke="' + (sel ? K24UI.boardArt.C.red : (style === 'V' ? '#111' : K24UI.boardArt.C.blue)) + '" stroke-width="5"' + (style === 'V' && !sel ? ' stroke-dasharray="5 4"' : '') + '/>';
      s += A.badge(kind, { locked: !!x.locked, lantern: V.night && style !== 'V' && /town|inn|camp|night|castle/.test(x.s.kind), void: style === 'V', accent: x.s.accent });
      if (x.s.accent) s += '<circle r="22" fill="none" stroke="#b8392b" stroke-width="3"/>';
      var up = c[1] > G.H - 80, ly = up ? -30 : 36;
      s += '<text class="k24b-lbl' + (V.night && style !== 'V' ? ' nt' : '') + '" y="' + ly + '" text-anchor="middle">' + esc(x.s.name || x.id) + '</text>';
      s += '</g>';
    });
    var h = by[V.at] ? G.xy(by[V.at].s) : [G.W / 2, G.H - 40];
    s += '<g class="k24b-hero" style="transform:translate(' + (h[0] + 20) + 'px,' + (h[1] - 6) + 'px)">' + A.hero({ void: style === 'V' }) + '</g>';
    return '<svg class="k24b-svg" viewBox="0 0 ' + G.W + ' ' + G.H + '" role="group" aria-label="Route board">' + A.defs() + s + '</svg>';
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var V = cur, h = K24UI.h, host = V.host, D = K24UI.D(), st = K24UI.st;
    V.list = R.stops(D, st, V.id, V.B, V.preview, V.date, V.at);
    V.next = R.next(D, st, V.id, V.B, V.preview, V.date, V.at);
    if (V.sel && V.next.indexOf(V.sel) < 0) V.sel = null;
    K24UI.clear(host); host.classList.add('k24b', 'k24b-' + V.style); if (V.night) host.classList.add('k24b-night');
    var place = K24UI.name('places', V.B.place || ''), menu = K24UI.btn('Menu', function () { if (K24UI.has('menus')) K24UI.go('menus', { back: { screen: 'board', args: { board: V.id } } }); }, 'k24-back');
    host.appendChild(h('header', { class: 'k24-top' }, [menu, h('h1', { class: 'k24-title', text: K24UI.chapterTitle(D, V.B.chapter || st.ch) }),
      h('span', { class: 'k24-gold', text: st.gold + ' g', 'aria-label': st.gold + ' gold' })]));
    host.appendChild(h('div', { class: 'k24b-sub' }, [h('b', { text: place }), h('span', { text: ' · ' + K24UI.chapterNo(V.B.chapter || st.ch) + ' · ' + (STYLE[V.style] || '') }),
      V.night ? h('span', { class: 'k24b-chip', text: 'Night' }) : null, V.preview ? h('span', { class: 'k24b-chip pv', text: 'Preview board' }) : null]));
    var box = h('div', { class: 'k24b-box', html: svgOf(V) });
    host.appendChild(box);
    var here = V.B.stops[V.at] || {}, hx = V.list.filter(function (x) { return x.id === V.at; })[0];
    host.appendChild(h('div', { class: 'k24-card k24b-card' }, [h('span', { class: 'k24b-k', text: 'Here' }),
      h('div', { class: 'k24-card-t' }, [h('b', { text: here.name || V.at || '' }), h('span', { text: hx && hx.gone ? 'Fallen. ' + (hx.gone.rumour || '') : (KIND[here.kind] || '') + (here.rumour && here.kind !== 'night' ? ' · "' + here.rumour + '"' : '') })]),
      here.kind && here.kind !== 'night' ? K24UI.btn('Open', function () { act(V.at); }, 'k24-ghost') : null]));
    var sel = V.sel && V.B.stops[V.sel];
    host.appendChild(h('div', { class: 'k24-card k24b-card' + (sel ? ' on' : '') }, sel ? [h('span', { class: 'k24b-k', text: 'Next' }),
      h('div', { class: 'k24-card-t' }, [h('b', { text: sel.name || V.sel }), h('span', { text: KIND[sel.kind] || '' })]),
      K24UI.btn('Go', function () { walk(V.sel); }, 'k24-go', { 'data-focus': '' })] : [h('span', { class: 'k24b-hint', text: 'Tap a stop with a blue ring, then Go. A lock says who can open it.' })]));
    box.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-stop]'); if (g) tap(g.getAttribute('data-stop')); });
    box.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var g = e.target.closest && e.target.closest('[data-stop]'); if (g) { e.preventDefault(); tap(g.getAttribute('data-stop')); } });
  }
  function tap(sid) {
    var V = cur, st = K24UI.st, x = V.list.filter(function (y) { return y.id === sid; })[0];
    if (!x) return;
    if (sid === V.at) { V.sel = null; render(); return; }
    if (V.next.indexOf(sid) >= 0) { V.sel = sid; render(); K24UI.say((x.s.name || sid) + ' picked. Tap Go.'); return; }
    var linked = R.edges(V.B).some(function (e) { return (e.a === V.at && e.b === sid) || (e.b === V.at && e.a === sid); });
    var lk = (linked && R.lockTo(st, V.B, V.at, sid)) || x.locked;
    if (lk) { lockTip(x.s.name || sid, lk); return; }
    K24UI.toast('Not linked from here. Walk one path at a time.');
  }
  function lockTip(name, lk) {
    var h = K24UI.h;
    K24UI.sheet('Locked: ' + name, [h('div', { class: 'k24b-tip' }, [
      h('p', { class: 'k24b-who' }, [h('span', { class: 'k24b-lock', 'aria-hidden': 'true', html: '<svg viewBox="-8 -8 16 16" width="18" height="18"><rect x="-5" y="-1" width="10" height="8" rx="2" fill="#3b2617"/><path d="M-3-1V-3.5A3 3 0 0 1 3-3.5V-1" fill="none" stroke="#3b2617" stroke-width="1.8"/></svg>' }),
        h('b', { text: lk.who ? lk.who + ' can open this.' : 'Opens later in the story.' })]),
      lk.hint ? h('p', { text: lk.hint }) : null,
      lk.hero ? h('p', { class: 'k24b-mute', text: K24UI.st.seats && K24UI.st.seats[lk.hero] ? '' : lk.who + ' has not joined yet. The Seat Board has a hint.' }) : null])]);
  }
  function walk(sid) {
    var V = cur, svg = V.host.querySelector('.k24b-svg'), hero = svg && svg.querySelector('.k24b-hero'), s = V.B.stops[sid], c = V.G.xy(s);
    V.sel = null;
    var done = function () { V.at = sid; K24UI.st.at = { board: V.id, stop: sid }; K24UI.save(); render(); act(sid); };
    if (!hero || K24UI.calm()) { done(); return; }
    hero.style.transform = 'translate(' + (c[0] + 20) + 'px,' + (c[1] - 6) + 'px)';
    V.timer = root.setTimeout(done, 620);
  }
  function act(sid) {
    var V = cur, a = R.action(K24UI.D(), K24UI.st, V.id, V.B, sid, K24UI.has);
    if (a.rest) K24UI.save();
    if (a.toast) { K24UI.toast(a.toast); K24UI.say(a.toast); return; }
    if (a.board) { K24UI.st.at = { board: a.board, stop: null }; K24UI.save(); }
    K24UI.go(a.screen, a.args);
  }

  K24UI.screens.board = {
    open: function (host, args) {
      var D = K24UI.D(), st = K24UI.st, id = args.board || (st.at && st.at.board) || 'b_lowferry', got = R.board(D, id);
      if (!got) { id = 'b_lowferry'; got = R.board(D, id); }
      var B = got.b, date = R.date(args.night), at = st.at && st.at.board === id && B.stops[st.at.stop] ? st.at.stop : R.start(B);
      if (!st.at || st.at.board !== id || st.at.stop !== at) { st.at = { board: id, stop: at }; }
      cur = { host: host, id: id, B: B, preview: got.preview, date: date, night: R.night(date), at: at, sel: null,
        style: B.style === 'V' || id === 'b_void' ? 'V' : (B.style || 'A'), G: R.geo(B) };
      if (args.sel && R.next(D, st, id, B, got.preview, date, at).indexOf(args.sel) >= 0) cur.sel = args.sel;
      render();
      if (args.result) K24UI.say(args.result === 'win' ? 'Won.' : String(args.result));
      if (args.tip && B.stops[args.tip]) { var lk = R.lockTo(st, B, at, args.tip) || R.lock(st, B.stops[args.tip].need); if (lk) lockTip(B.stops[args.tip].name, lk); }
    },
    close: function () { if (cur && cur.timer) root.clearTimeout(cur.timer); var bg = root.document && root.document.querySelector('.k24-sheet-bg'); if (bg) bg.parentNode.removeChild(bg); cur = null; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
