// Pip Knights24 screens: walk maps (DESIGN 15.22, the walk-maps mock). K24UI.screens.walk { at, back, stop?, shop?,
// fresh?, won?, result?, lost? }. at: 'town:<place>' | 'ruin:<place>' | 'castle' | 'dg:<dungeon>'. A board stop opens
// it; the exit chip (or Back) goes back to that stop. Tap a tile to walk there (shortest way), or hold the pad and press
// A; both are on at first and the pad choice is saved (settings). The Book is in the top bar on every walk screen.
// Dungeons: one 10 x 9 room per screen, drawn from the room graph (world/walk-dg.js); every rule stays in
// world/dgmap.js (doors, keys, levers, chests, foes, the boss). Foes: must-fight the first time, then 30% per pass.
// Towns: houses are doors to the shop or inn tab of the town screen; the people of K24UI.talkLines stand on the map;
// after 20:00 (phone clock) the town wears its night look. K24UI.walkPlace is pure enough for node tests.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  function WK() { return RPG().k24WalkMaps; }
  var T = 32;

  // ---- people looks (walk sprites): named folk first, everyone else from a small stable set ----
  var LOOK = {
    aled: { coat: '#4b6b8c', coat2: '#38546f', hair: '#5a3a22', scarf: '#b8392c', legs: '#4b3a2c', tool: 'pole' },
    hedda: { coat: '#5f8a3a', coat2: '#3f6a28', hair: '#8a4a2a', hat: 'wide', hatCol: '#7a5536' },
    ottilie: { coat: '#b8392c', coat2: '#5a3a22', hair: '#8a4a2a', scarf: '#d8a43a' },
    mags: { coat: '#4b6b8c', coat2: '#d8a43a', hair: '#f2efe8', hat: 'wide', hatCol: '#3b4a5c' },
    ewan: { coat: '#8a9aa0', coat2: '#b8392c', hair: '#e8e2d6', hat: 'helm', hatCol: '#a0a8ae' },
    tansy: { coat: '#e9c15a', coat2: '#b8392c', hair: '#c46a2a' },
    nightwatch: { coat: '#3b4a5c', coat2: '#d8a43a', hair: '#3b2617', hat: 'hood', hatCol: '#2e3a4a' },
    pedlar: { coat: '#e7a93a', hair: '#8a4a2a', hat: 'wide', hatCol: '#a86e3c' },
    ferryfolk: { coat: '#c99b63', hair: '#6e5a48' },
    oldsquire: { coat: '#a7bccf', hair: '#e8e2d6', skin: '#f0cfb0' }
  };
  var COATS = ['#c99b63', '#a7bccf', '#e07a6a', '#7f9a5a', '#d8a43a', '#8a6bb8', '#6f9fb0'], HAIR = ['#3b2617', '#6e5a48', '#8a4a2a', '#e8e2d6', '#c46a2a'];
  K24UI.walkLookOf = function (who) {
    if (LOOK[who]) return LOOK[who];
    var n = WK().seed(String(who || 'x')) >>> 0;
    return { coat: COATS[n % COATS.length], hair: HAIR[(n >> 4) % HAIR.length], hat: (n >> 8) % 4 === 0 ? 'hood' : null };
  };

  function parseAt(at) { var i = String(at || '').indexOf(':'); return i < 0 ? { kind: at, id: at } : { kind: at.slice(0, i), id: at.slice(i + 1) }; }
  K24UI.walkParse = parseAt;
  // the walk key a board stop opens (null: this stop has no walk map)
  K24UI.walkAt = function (D, V, boardId) {
    var W = WK(), place = V.place || (D.boards[boardId] || {}).place;
    if (V.kind === 'town' && W.PLACES[place]) return 'town:' + place;
    if (V.kind === 'castle') return 'castle';
    if (V.kind === 'dungeon' && V.dungeon && D.dungeons[V.dungeon]) return 'dg:' + V.dungeon;
    if (V.kind === 'ruin' && W.RUIN_OF[place]) return 'ruin:' + place;
    return null;
  };

  // walkPlace(D, st, at, date) -> { at, kind, id, map, theme, vs, title, room, fallback } : the live map with what is open
  K24UI.walkPlace = function (D, st, at, date) {
    var P = RPG(), W = WK(), A = parseAt(at), F = {}, out = { at: at, kind: A.kind, id: A.id };
    Object.keys(st.flags || {}).forEach(function (k) { if (st.flags[k]) F[k] = 1; });
    if (W.night(date)) F.night = 1;
    if (A.kind === 'dg') return dgPlace(D, st, A.id, out, F);
    var key = A.kind === 'ruin' ? W.RUIN_OF[A.id] : A.kind === 'castle' ? 'castle' : A.id, P0 = W.PLACES[key];
    var M = { id: P0.id, name: P0.name, kind: P0.kind, w: P0.w, h: P0.h, tiles: P0.tiles.slice(), things: P0.things.slice() };
    var people = [], vs = { opened: {}, flags: F, fought: {} };
    if (A.kind === 'town') {
      var seen = {};
      K24UI.talkLines(D, st, A.id).forEach(function (L) { if (!seen[L.who]) { seen[L.who] = { who: L.who, say: [] }; people.push(seen[L.who]); } seen[L.who].say.push(L.text); });
      out.title = P0.name;
    } else if (A.kind === 'ruin') {
      var G = Object.keys(D.gone || {}).map(function (g) { return D.gone[g]; }).filter(function (g) { return g.place === A.id; })[0] || {};
      if (G.rumour) people.push({ who: 'traveller', name: 'A traveller', say: [G.rumour] });
      out.title = P0.name;
    } else {
      castle(D, st, M, people);
      out.title = 'Ringmoot';
    }
    people.slice(0, P0.spots.length).forEach(function (p, i) {
      var s = P0.spots[i], f = W.free(M, vs, { x: s[0], y: s[1] });
      M.things.push({ k: 'npc', x: f.x, y: f.y, dir: s[2], who: p.who, say: p.say, look: K24UI.walkLookOf(p.who), mark: p.mark || '\u2026', name: p.name || (p.who === 'ferryfolk' && A.id !== 'lowferry' ? 'Townsfolk' : K24UI.who(p.who)) });
    });
    M.things.forEach(function (t, i) { if (t.k === 'npc' && !t.look) M.things[i] = Object.assign({}, t, { look: K24UI.walkLookOf(t.who), name: t.name || K24UI.who(t.who) }); });
    out.map = M; out.vs = vs; out.room = null; out.theme = K24UI.walkLook(A.kind === 'castle' && M.camp ? 'castle_camp' : key);
    out.fallback = { x: P0.start[0], y: P0.start[1], dir: P0.start[2] };
    out.starts = P0.starts;
    return out;
  };
  // the castle yard: each plot is the room's house when built, a camp before Ringmoot is won back, rubble otherwise
  function castle(D, st, M, people) {
    var W = WK(), S = K24UI.castleState(D, st), by = {}, rows = M.tiles.map(function (r) { return r.split(''); });
    S.rooms.forEach(function (r) { by[r.id] = r; });
    M.camp = S.camp;
    W.CASTLE_PLOTS.forEach(function (pl) {
      var r = by[pl[0]], x = pl[1], y = pl[2], w = pl[3], hh = pl[4], d = pl[5], nm = K24UI.roomWord ? K24UI.roomWord(pl[0]) : pl[0];
      if (!r) return;
      if (r.built) M.things.push({ k: 'house', x: x, y: y, w: w, h: hh, d: d, roof: pl[6], sign: nm, signCol: '#d8a43a', door: 'room', room: pl[0], lit: pl[0] === 'inn', chimney: pl[0] === 'smithy' });
      else if (r.visit) M.things.push({ k: 'house', x: x, y: y, w: Math.min(w, 3), h: Math.min(hh, 3), d: 1, roof: '#8d9684', thatch: true, sign: pl[0] === 'inn' ? 'Camp fire' : 'Camp table', signCol: '#5f8a3a', door: 'room', room: pl[0] });
      else {
        for (var j = y; j < y + hh; j++) for (var i = x; i < x + w; i++) if (W.hash(i, j, 21) < 0.55) rows[j][i] = 'x';
        rows[y + hh - 1][x + d] = '.';
        M.things.push({ k: 'signpost', x: x + d, y: y + hh - 1, burnt: true, name: nm + ': rubble. ' + (r.by && r.by !== '?' ? 'Needs ' + K24UI.who(r.by) + '.' : 'Opens when Ringmoot is won back.') });
      }
    });
    if (S.camp) M.things.push({ k: 'tent', x: 12, y: 14, w: 2, col: '#b3ab9e' }, { k: 'ember', x: 11, y: 16 });
    M.tiles = rows.map(function (r) { return r.join(''); });
    var LINES = ['Good to be home.', 'The Round Oak feels fuller every day.', 'I walked the walls at dawn. All quiet.', 'Fill the table, Aled. Twenty-four seats.'];
    Object.keys(st.seats || {}).filter(function (s) { return s !== 'aled' && st.seats[s]; }).slice(0, 4).forEach(function (s, i) { people.push({ who: s, say: [LINES[i % LINES.length]] }); });
  }
  function dgPlace(D, st, id, out, F) {
    var P = RPG(), W = WK(), S = K24UI.dgState(st, id), Dg = D.dungeons[id], Mp = Dg.map, R = Mp.rooms[S.at];
    var M0 = W.dgRoom(D, id, S.at), V = P.k24DgView(D, st, id), vs = { opened: {}, flags: {}, fought: {} };
    V.here.ways.forEach(function (w) { if (w.open || w.why === 'Foes block the way.') vs.flags['open:' + w.to] = 1; });
    Object.keys(S.levers).forEach(function (l) { if (S.levers[l]) vs.flags['lever:' + l] = 1; });
    Object.keys(S.chest).forEach(function (c) { if (S.chest[c]) vs.opened['chest:' + c] = 1; });
    if (R.key && S.keys[R.key]) vs.opened.key = 1;
    Object.keys(S.won).forEach(function (k) { if (S.won[k]) vs.fought[k] = 1; });
    if (S.boss) vs.flags.bossDone = 1;
    if (R.camp && !P.k24CampReady(D, st, P.k24DgCampKey(id, S.at)).ok) vs.flags.campLow = 1;
    if (F.night) vs.flags.night = 1;
    var seenName = function (t) { return t.door && !S.seen[t.to] ? '?' : t.name; };
    var M = Object.assign({}, M0, { things: M0.things.map(function (t) { return t.door ? Object.assign({}, t, { name: seenName(t) }) : t; }) });
    out.map = M; out.vs = vs; out.room = S.at; out.view = V; out.theme = K24UI.walkLook(id); out.dungeon = id;
    out.title = (Dg.name || 'Dungeon') + ' \u00b7 ' + R.name;
    var ex = W.dgExitSide(Mp, S.at), c = ex && S.at === Mp.start ? W.arrive(ex) : { x: 5, y: 4, dir: 'down' };
    out.fallback = c;
    return out;
  }

  // ---- the screen ----
  var S = null;
  function calm() { return K24UI.calm(); }
  function param(k) { try { return new root.URLSearchParams(root.location.search).get(k); } catch (e) { return null; } }
  function padOn() { var s = K24UI.set(); return s.pad !== false; }
  function setPad(on) { var s = K24UI.set(); s.pad = !!on; K24UI.writeSettings(K24UI.D(), K24UI.box(), s); }
  function night() { var n = param('night'); if (n === '1') return new Date(2027, 0, 1, 22); if (n === '0') return new Date(2027, 0, 1, 12); return new Date(); }
  function self() { return { at: S.at, back: S.back, stop: S.stop, shop: S.shop }; }
  function savePos(disk) { var p = S.pl, Ws = WK().put(K24UI.st, S.at, p.room, { x: S.x, y: S.y, dir: S.dir }); Ws.back = S.back; Ws.stop = S.stop || null; Ws.shop = S.shop || null; if (disk) K24UI.save(); }
  function go(scr, args) { S.dead = true; savePos(true); K24UI.go(scr, args); }
  function leave() {
    var st = K24UI.st, Wst = WK().state(st);
    S.dead = true; Wst.at = null;
    if (S.pl.kind === 'dg') st.inDungeon = null;
    if (S.pl.kind === 'castle') st.walkHome = null;
    K24UI.save(); K24UI.go(S.back.screen, S.back.args || {});
  }
  function refresh() { S.pl = K24UI.walkPlace(K24UI.D(), K24UI.st, S.at, night()); mini(); S.dirty = true; kick(); }

  // events from the pure engine -> the game's own rules
  function handle(evs, from) {
    var D = K24UI.D(), st = K24UI.st, P = RPG(), W = WK(), id = S.pl.dungeon;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.type === 'exit') { stop(); leave(); return; }
      if (e.type === 'door') {
        stop();
        var r = P.k24DgMove(D, st, id, e.to);
        if (!r.ok) { K24UI.toast(r.why); K24UI.say(r.why); if (from) { S.x = from.x; S.y = from.y; S.hx = S.x; S.hy = S.y; } return; }
        var a = W.arrive(W.OPP[e.side]);
        W.put(st, S.at, e.to, a); S.dead = true; K24UI.save();
        K24UI.go('walk', Object.assign(self(), { enter: true }));
        K24UI.say('You go into ' + D.dungeons[id].map.rooms[e.to].name + '.');
        return;
      }
      if (e.type === 'foe') {
        var grp = (e.p.group), fk = e.id;
        if (e.fought) {   // a quiet roll: keep walking the tapped way (check nice-to-fix 1)
          var pr = W.passFight(st, S.at + '/' + fk);
          if (!pr.fight) { var q = 'Fought mark. Quiet this time (roll ' + pr.roll + '; a fight needs under 30).'; K24UI.toast(q); K24UI.say(q); continue; }
          K24UI.toast('Foes again! 30% roll: ' + pr.roll + '.');
        }
        stop();
        go('fight5', { group: grp, back: { screen: 'walk', args: Object.assign(self(), { won: fk }) } });
        return;
      }
      if (e.type === 'key') take('key');
    }
  }
  function take(what) {
    var D = K24UI.D(), st = K24UI.st, r = RPG().k24DgTake(D, st, S.pl.dungeon, what);
    if (!r.ok) { K24UI.toast(r.why); K24UI.say(r.why); refresh(); return; }
    var say = r.text || (r.items || []).map(function (i) { return K24UI.name('items', i); })
      .concat(Object.keys(r.mats || {}).map(function (m) { return r.mats[m] + ' ' + K24UI.name('mats', m); }), r.gold ? [r.gold + ' gold'] : []).join(', ') || 'Empty.';
    if (what.indexOf('chest:') === 0 || what === 'key') { spark(); say = 'Found: ' + say; }
    K24UI.save(); K24UI.toast(say); K24UI.say(say); refresh();
    var gold = root.document.querySelector('.k24-walk .k24-gold'); if (gold) gold.textContent = st.gold + ' g';
  }
  function act(p) {
    var D = K24UI.D(), st = K24UI.st, P = RPG(), W = WK(), id = S.pl.dungeon;
    var ev = W.act(S.pl.map, S.pl.vs, p)[0]; if (!ev) return;
    S.dir = W.face({ x: S.x, y: S.y }, p.x + (p.k === 'house' ? (p.d != null ? p.d : 0) : 0), p.k === 'house' ? p.y + p.h - 1 : p.y);
    switch (ev.type) {
      case 'talk': talk(p.who && p.name === K24UI.who(p.who) ? p.who : null, ev.lines.length ? ev.lines : ['Good day.'], p.name); return;
      case 'house':
        if (p.door === 'shop' || p.door === 'inn') { go('town', { place: S.pl.id, tab: p.door, shop: S.shop, back: { screen: 'walk', args: self() } }); return; }
        if (p.door === 'room') { castleRoom(p.room); return; }
        talk(null, [p.line || (p.sign ? p.sign + '.' : 'The door is shut.')]); return;
      case 'chest': take(ev.id); return;
      case 'empty': K24UI.toast('Empty.'); return;
      case 'lever': take('lever'); return;
      case 'done': K24UI.toast('Already done.'); return;
      case 'locked':
        var w = p.to && S.pl.view ? S.pl.view.here.ways.filter(function (x) { return x.to === p.to; })[0] : null, why = (w && w.why) || ev.why || 'Locked.';
        K24UI.toast(why); K24UI.say(why); return;
      case 'camp':
        var ck = P.k24DgCampKey(id, S.pl.room), c = P.k24CampUse(D, st, ck);
        if (!c.ok) { K24UI.toast('The fire is low. ' + P.k24CampLine(D, st, ck)); return; }
        K24UI.flow.rested(st); K24UI.save(); K24UI.toast('Everyone is back to full HP. Saved.'); K24UI.say('You rest at the camp. Everyone is back to full HP.'); refresh(); return;
      case 'boss':
        var B = S.pl.view.here.boss;
        if (!B || B.done) { K24UI.toast('The boss is beaten.'); return; }
        if (!B.ready) { K24UI.toast('Win the fight first.'); return; }
        var bid = D.dungeons[id].boss, fb = { screen: 'walk', args: Object.assign(self(), { won: 'boss' }) };
        var fight = { screen: 'fight5', args: { group: B.group, boss: bid, back: fb } };
        var nx = K24UI.flow.bossBefore(D, st, bid, B.scene, fight, fb) || fight;
        go(nx.screen, nx.args); return;
    }
  }
  function castleRoom(room) {
    var S0 = K24UI.castleState(K24UI.D(), K24UI.st), r = S0.rooms.filter(function (x) { return x.id === room; })[0];
    if (!r) return;
    if (room === 'stables' || room === 'docks') { K24UI.toast(K24UI.roomWord(room) + ': not in this preview.'); return; }
    var o = K24UI.roomOpen(room);
    if (!K24UI.has(o[0])) { K24UI.toast('Not ready yet.'); return; }
    K24UI.st.walkHome = 'castle'; go(o[0], o[1]);
  }

  // ---- talk box (over the map, tap or Enter goes on) ----
  function talk(who, lines, label) {
    stop();
    var i = 0, box = h('button', { type: 'button', class: 'kw-dlg', 'data-talk': '1' });
    function show() {
      box.innerHTML = '';
      if (who) box.appendChild(h('span', { class: 'kw-dlg-face', html: K24UI.face(who, 44) }));
      box.appendChild(h('span', { class: 'kw-dlg-t' }, [who || label ? h('b', { text: who ? K24UI.who(who) : label }) : null, h('span', { text: lines[i] }),
        h('small', { text: i < lines.length - 1 ? 'Tap to go on \u25B8' : 'Tap to close \u25B8' })]));
      box.setAttribute('aria-label', (who ? K24UI.who(who) + ': ' : '') + lines[i]);
      K24UI.say((who ? K24UI.who(who) + ': ' : '') + lines[i]);
    }
    S.busy = { next: function () { if (i < lines.length - 1) { i++; show(); } else { box.remove(); S.busy = null; S.stage.focus({ preventScroll: true }); } } };
    box.addEventListener('click', function (ev) { ev.stopPropagation(); if (S.busy) S.busy.next(); });
    show(); S.stage.appendChild(box); box.focus({ preventScroll: true });
  }

  // ---- input ----
  function stop() { S.queue = []; S.act = null; S.target = null; }
  function tap(x, y) {
    if (S.busy) { S.busy.next(); return; }
    var r = WK().path(S.pl.map, S.pl.vs, { x: S.x, y: S.y }, x, y);
    if (!r) { K24UI.toast("Can't walk there."); return; }
    S.queue = r.steps.slice(); S.act = r.act; S.target = [x, y];
    if (!r.steps.length && r.act) { var a = r.act; S.act = null; S.target = null; act(a); }
    kick();
  }
  function actFacing() {
    if (S.busy) { S.busy.next(); return; }
    var p = WK().facing(S.pl.map, S.pl.vs, { x: S.x, y: S.y, dir: S.dir });
    if (p) act(p); else K24UI.toast('Nothing here. Face a person, door, chest or lever, then press A.');
  }
  K24UI.walkTap = function (x, y) { if (S && !S.dead) tap(x, y); };   // e2e and tours
  K24UI.walkState = function () { return S && !S.dead ? { at: S.at, room: S.pl.room, x: S.x, y: S.y, dir: S.dir, busy: !!S.busy, idle: !S.mv && !S.queue.length && !S.act, cam: S.cam, kind: S.pl.kind } : null; };

  // ---- fx: a small spark where loot is taken ----
  function spark() { if (!calm()) S.fx.push({ x: S.x, y: S.y, t: 0, life: 0.7 }); }
  function drawFx(g) {
    S.fx.forEach(function (f) {
      var p = f.t / f.life, cx = f.x * T + 16, cy = f.y * T + 10;
      for (var i = 0; i < 8; i++) { var a = i * 0.785 + 0.3, r = 6 + p * 24; g.globalAlpha = 1 - p; g.fillStyle = i % 2 ? '#d8a43a' : '#fffcf4'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r - p * 8, 3 * (1 - p) + 1, 0, 7); g.fill(); g.strokeStyle = '#3b2617'; g.lineWidth = 1; g.stroke(); }
      g.globalAlpha = 1;
    });
  }

  // ---- one loop: walk steps, camera, draw; sleeps when nothing moves under calm ----
  var raf = 0, last = 0, lastDraw = 0;
  function kick() { if (!raf && S && !S.dead && root.requestAnimationFrame) { last = 0; raf = root.requestAnimationFrame(frame); } else if (S && !root.requestAnimationFrame) draw(true); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function frame(now) {
    raf = 0; if (!S || S.dead) return;
    var dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60, c = calm(); last = now; S.time = now;
    var moving = update(dt, c) || S.fx.length || S.fade > 0 || S.pad;
    if (moving || S.dirty || (!c && now - lastDraw > 120)) { draw(c); lastDraw = now; S.dirty = false; }
    if (moving || !c) raf = root.requestAnimationFrame(frame);
  }
  function update(dt, c) {
    var W = WK(), M = S.pl.map, vs = S.pl.vs;
    if (S.fade > 0) S.fade = Math.max(0, S.fade - dt * 4);
    S.fx.forEach(function (f) { f.t += dt; }); S.fx = S.fx.filter(function (f) { return f.t < f.life; });
    if (S.busy) return false;
    if (!S.mv) {
      if (!S.queue.length && S.pad) { var d = W.DIRS[S.pad], nx = S.x + d[0], ny = S.y + d[1]; S.dir = S.pad; if (!W.blocked(M, vs, nx, ny)) S.queue = [[nx, ny]]; else S.dirty = true; }
      if (S.queue.length) {
        var n = S.queue[0]; if (W.blocked(M, vs, n[0], n[1])) { stop(); return false; }
        S.queue.shift(); S.mv = { fx: S.x, fy: S.y, tx: n[0], ty: n[1], t: 0 }; S.dir = W.face({ x: S.x, y: S.y }, n[0], n[1]);
      } else if (S.act) { var a = S.act; S.act = null; S.target = null; act(a); return false; }
    }
    if (S.mv) {
      S.mv.t += dt / (c ? 0.09 : 0.16);
      var k = c ? (S.mv.t >= 1 ? 1 : 0) : ease(Math.min(1, S.mv.t));
      S.hx = S.mv.fx + (S.mv.tx - S.mv.fx) * k; S.hy = S.mv.fy + (S.mv.ty - S.mv.fy) * k;
      if (S.mv.t >= 1) {
        var m = S.mv; S.mv = null; S.x = m.tx; S.y = m.ty; S.hx = S.x; S.hy = S.y;
        if (!S.queue.length && !S.act) S.target = null;
        savePos(!S.queue.length && !S.pad);   // on disk when the walk stops, so a reload comes back to this tile
        handle(W.enter(M, vs, S.x, S.y), { x: m.fx, y: m.fy });
      }
      return true;
    }
    return false;
  }
  function draw(c) {
    if (!S.cv.getContext) return;
    var M = S.pl.map, Wd = S.W, Hd = S.H, V = K24UI.WV;
    var want = V.camFor(M, S.hx * T + 16, S.hy * T + 16, Wd, Hd, 0);
    if (!S.cam || c) S.cam = want; else { var f = 0.12; S.cam = { x: S.cam.x + (want.x - S.cam.x) * f, y: S.cam.y + (want.y - S.cam.y) * f }; if (Math.abs(want.x - S.cam.x) < 0.3) S.cam.x = want.x; if (Math.abs(want.y - S.cam.y) < 0.3) S.cam.y = want.y; }
    V.render(S.cv, { map: M, theme: S.pl.theme, cam: S.cam, W: Wd, H: Hd, st: S.pl.vs, hero: { x: S.hx, y: S.hy, dir: S.dir, step: S.mv ? S.mv.t : 0 }, time: c ? 900 : S.time, calm: c,
      path: S.queue.length > 1 ? S.queue : null, target: S.target, night: !!S.pl.vs.flags.night && S.pl.kind !== 'dg', halftone: M.halftone });
    var g = S.cv.getContext('2d'), dpr = Math.min(2, root.devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.save(); g.translate(-Math.round(S.cam.x), -Math.round(S.cam.y)); drawFx(g); g.restore();
    if (S.fade > 0) { g.fillStyle = 'rgba(20,14,10,' + Math.min(1, S.fade) + ')'; g.fillRect(0, 0, Wd, Hd); }
  }

  // ---- the dungeon mini-map (rooms seen, where you are, locks, loot left); tap it for the full room map ----
  function mini() {
    var el = S.mini; if (!el) return;
    var V = S.pl.view, cv = el.querySelector('canvas'), cols = 0, rows = 0, by = {};
    V.rooms.forEach(function (r) { by[r.id] = r; cols = Math.max(cols, r.at[0] + 1); rows = Math.max(rows, r.at[1] + 1); });
    var CW = 14, CH = 11, G = 5, Wd = cols * (CW + G) - G + 4, Hd = rows * (CH + G) - G + 4, dpr = 2;
    cv.width = Wd * dpr; cv.height = Hd * dpr; cv.style.width = Wd + 'px'; cv.style.height = Hd + 'px';
    var g = cv.getContext && cv.getContext('2d'); if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = '#3b2617'; g.lineWidth = 1.6;
    var cx = function (r) { return 2 + r.at[0] * (CW + G) + CW / 2; }, cy = function (r) { return 2 + r.at[1] * (CH + G) + CH / 2; };
    V.doors.forEach(function (d) { var A = by[d.a], B = by[d.b]; if (!A || !B || A.hidden || B.hidden || !(A.seen || B.seen)) return; g.setLineDash(d.open ? [] : [2, 2]); g.beginPath(); g.moveTo(cx(A), cy(A)); g.lineTo(cx(B), cy(B)); g.stroke(); });
    g.setLineDash([]);
    V.rooms.forEach(function (r) {
      if (r.hidden) return;
      var x = 2 + r.at[0] * (CW + G), y = 2 + r.at[1] * (CH + G);
      g.fillStyle = r.here ? '#b8392c' : r.seen ? '#f3e8cf' : '#fffcf4'; g.setLineDash(r.seen || r.here ? [] : [2, 2]);
      g.beginPath(); g.rect(x + 0.5, y + 0.5, CW, CH); g.fill(); g.stroke(); g.setLineDash([]);
      if (r.seen && r.stuff) { g.fillStyle = '#5f8a3a'; g.beginPath(); g.arc(x + CW - 3, y + CH - 3, 2.2, 0, 7); g.fill(); }
      if (r.seen && r.boss) { g.fillStyle = '#d8a43a'; g.fillRect(x + 3, y + 3, 4, 4); }
      if (r.locked && r.locked.lock !== 'foes') { g.fillStyle = '#d8a43a'; g.beginPath(); g.arc(x + 3.5, y + CH - 3, 2, 0, 7); g.fill(); }
    });
    el.setAttribute('aria-label', 'Room map: ' + V.rooms.filter(function (r) { return r.seen; }).length + ' of ' + V.rooms.length + ' rooms seen. Open the full map.');
  }

  function padBtn(d, lab) {
    var b = h('button', { type: 'button', class: 'kw-pad-' + d, 'data-d': d, 'aria-label': 'Walk ' + d, html: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + lab + '" fill="#3b2617"/></svg>' });
    var on = function (e) { e.preventDefault(); if (S.busy) return; S.pad = d; b.classList.add('on'); kick(); };
    var off = function () { if (S.pad === d) S.pad = null; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('click', function (e) { if (e.detail === 0) { S.queue = []; var W = WK(), dd = W.DIRS[d]; S.dir = d; if (!W.blocked(S.pl.map, S.pl.vs, S.x + dd[0], S.y + dd[1])) S.queue = [[S.x + dd[0], S.y + dd[1]]]; kick(); } });
    return b;
  }
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  function onKey(e) {
    if (!S || S.dead) return;
    var t = e.target, tag = t && t.tagName;
    if (KEYS[e.key] && (t === S.stage || t === root.document.body || (t && t.closest && t.closest('.kw-pad')))) { e.preventDefault(); if (!S.busy) { S.pad = KEYS[e.key]; kick(); } }
    else if ((e.key === 'Enter' || e.key === ' ') && t === S.stage) { e.preventDefault(); actFacing(); }
    else if (e.key === 'Escape' && S.busy) { S.busy.next(); }
    void tag;
  }
  function onKeyUp(e) { if (S && KEYS[e.key] && S.pad === KEYS[e.key]) S.pad = null; }

  K24UI.screens.walk = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, W = WK(), A = parseAt(a.at);
      var back = a.back || { screen: 'board', args: (st.at && st.at.board) ? { board: st.at.board, stop: st.at.stop } : {} };
      if (A.kind === 'dg') {
        st.inDungeon = A.id;
        var nx = K24UI.dgBack(D, st, { dungeon: A.id, back: back, won: a.won, result: a.result });
        if (nx) { if (nx.screen === 'dungeon' && nx.args && nx.args.won === 'boss') nx = { screen: 'walk', args: { at: a.at, back: back, won: 'boss', result: nx.args.result } }; K24UI.go(nx.screen, nx.args); return; }
        if (a.lost) { K24UI.dgWake(D, st, A.id); W.state(st).at = null; }
      }
      if (A.kind === 'castle') st.walkHome = 'castle';
      if (a.fresh || W.state(st).at !== a.at) { var tEl = root.document.getElementById('k24-toast'); if (tEl) { tEl.classList.remove('on'); tEl.textContent = ''; } }   // no old place's message (check nice-to-fix 6)
      if (a.fresh) W.state(st).at = null;
      S = { at: a.at, back: back, stop: a.stop, shop: a.shop, queue: [], fx: [], pad: null, busy: null, fade: a.enter && !calm() ? 1 : 0, dirty: true };
      S.pl = K24UI.walkPlace(D, st, a.at, night());
      var fb = (a.stop && S.pl.starts && S.pl.starts[a.stop]) ? { x: S.pl.starts[a.stop][0], y: S.pl.starts[a.stop][1], dir: S.pl.starts[a.stop][2] } : S.pl.fallback;
      var pos = W.spot(st, a.at, S.pl.room, S.pl.map, S.pl.vs, fb);
      S.x = pos.x; S.y = pos.y; S.dir = pos.dir; S.hx = S.x; S.hy = S.y;
      savePos(false);
      host.classList.add('k24-walk', 'kw-' + S.pl.kind, 'kw-' + (S.pl.dungeon || S.pl.id));
      K24UI.topBook(host, S.pl.title, function () { leave(); }, { screen: 'walk', args: self() });
      if (a.lost) K24UI.toast('The party wakes at the camp. Everyone is back to full HP.');
      var stage = S.stage = h('div', { class: 'kw-stage', tabindex: '0', role: 'application',
        'aria-label': S.pl.title + ' walk map. Tap a spot to walk. Arrow keys walk, Enter acts. ' + (S.pl.vs.flags.night && S.pl.kind !== 'dg' ? 'It is night.' : '') });
      var cv = S.cv = h('canvas', { class: 'kw-cv', 'aria-hidden': 'true' });
      stage.appendChild(cv);
      if (S.pl.kind === 'dg') {
        S.mini = h('button', { type: 'button', class: 'kw-mini', 'data-map': '1' }, [h('canvas', { 'aria-hidden': 'true' })]);
        S.mini.addEventListener('click', function (e) { e.stopPropagation(); go('dungeon', { dungeon: S.pl.dungeon, back: S.back }); });
      }
      host.appendChild(stage);
      var on = padOn(), pad = h('div', { class: 'kw-pad', role: 'group', 'aria-label': 'Walking pad' }, [padBtn('up', 'M8 3l6 8H2z'), padBtn('left', 'M3 8l8-6v12z'), padBtn('right', 'M13 8L5 2v12z'), padBtn('down', 'M8 13l6-8H2z')]);
      var ab = btn('A', function () { actFacing(); }, 'kw-a', { 'aria-label': 'A: talk, open, use what you face', 'data-act': '1' });
      var ctr = S.ctr = h('div', { class: 'kw-ctr' + (on ? '' : ' off') }, [pad, ab]);
      host.appendChild(ctr);
      var tg = btn(on ? 'Pad: on' : 'Pad: off', function () { var now = ctr.classList.toggle('off'); setPad(!now); tg.textContent = now ? 'Pad: off' : 'Pad: on'; tg.setAttribute('aria-pressed', String(!now)); }, 'kw-padtg', { 'aria-pressed': String(on), 'data-padtoggle': '1' });
      var bar = h('div', { class: 'kw-bar' }, [tg, S.mini || null, S.pl.kind === 'dg' ? btn('Room map', function () { go('dungeon', { dungeon: S.pl.dungeon, back: S.back }); }, 'kw-mapbtn') : null,
        S.pl.kind === 'castle' ? btn('Room list', function () { go('castle', { hub: 1 }); }, 'kw-mapbtn') : null,
        h('span', { class: 'kw-hint', text: S.pl.vs.flags.night && S.pl.kind !== 'dg' ? 'Night: lamps are lit.' : 'Tap to walk. Tap a person or door to act.' })]);
      host.appendChild(bar);
      // size: full width up to 440; a dungeon room is 10 x 9 tiles (320 x 288), towns fill the screen height
      var Wd = Math.max(280, Math.min(440, (root.innerWidth || 390))), vh = root.innerHeight || 700;
      S.W = Wd; S.H = S.pl.kind === 'dg' ? 9 * T : Math.max(300, Math.min(560, vh - (on ? 250 : 150)));
      stage.style.height = S.H + 'px';
      cv.addEventListener('pointerdown', function (e) {
        var r = cv.getBoundingClientRect(); stage.focus({ preventScroll: true });
        tap(Math.floor((e.clientX - r.left + S.cam.x) / T), Math.floor((e.clientY - r.top + S.cam.y) / T));
      });
      root.document.addEventListener('keydown', onKey); root.document.addEventListener('keyup', onKeyUp);
      mini(); draw(calm()); kick();
      if (S.pl.kind === 'town' && S.pl.vs.flags.night) K24UI.say('Night in ' + S.pl.title + '. The lamps are lit.');
    },
    close: function () {
      if (S) { S.dead = true; if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf); raf = 0; }
      if (root.document) { root.document.removeEventListener('keydown', onKey); root.document.removeEventListener('keyup', onKeyUp); }
    }
  };
  // the castle hub screen opens the walk yard while you are walking the castle (rooms go back to 'castle')
  K24UI.walkRedirect = function (name, args) {
    var st = K24UI.st;
    if (name === 'castle' && !(args && args.hub) && st && st.walkHome === 'castle' && K24UI.screens.walk) return ['walk', { at: 'castle', back: { screen: 'board', args: st.at && st.at.board ? { board: st.at.board, stop: st.at.stop } : {} } }];
    return null;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
