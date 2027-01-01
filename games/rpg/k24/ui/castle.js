// Pip Knights24 screens (K6): the Ringmoot castle hub (K24UI.screens.castle). OWNER: K6-B castle.
// One board in layers (castle/ mock): each room plot goes rubble -> scaffold -> built as its recruit's seat lights,
// the fen fog thins as seats light, and the room cards sit under the board. Built rooms open their own screen (15.12).
// Pure helpers (node-testable): K24UI.ROOMS, K24UI.roomBy(D, room), K24UI.castleState(D, st), K24UI.roomOpen(room).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };

  // The 12 rooms on the board, in card order. gives: what the room does, in a few words.
  // by: preview recruit, used only while no D.seats[*].room names the room (K3 seats win).
  K24UI.ROOMS = [
    { id: 'roundoak', by: null, gives: 'Seats, hints and bonds' },
    { id: 'smithy', by: 'ottilie', gives: 'Weapon levels' },
    { id: 'runehall', by: 'hedda', gives: 'Buy and set runes' },
    { id: 'market', by: null, gives: 'Items and armor' },
    { id: 'inn', by: null, gives: 'Rest and save' },
    { id: 'library', by: 'marta', gives: 'Lore and seat hints' },
    { id: 'warroom', by: 'ewan', gives: 'Army squads' },
    { id: 'kitchen', by: 'tansy', gives: 'Meals that help in a fight' },
    { id: 'farm', by: 'bee', gives: 'Herbs and materials' },
    { id: 'storeroom', by: null, gives: 'Bag, materials, chest' },
    { id: 'stables', by: 'ned', gives: 'Not in this preview' },
    { id: 'docks', by: 'mags', gives: 'Not in this preview' }
  ];
  var BY_ID = {}; K24UI.ROOMS.forEach(function (r) { BY_ID[r.id] = r; });

  var BASE = { roundoak: 1, inn: 1, market: 1, storeroom: 1 };   // built with the castle at c2_done, no seat (K3 BASE_ROOMS)
  function R() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  // roomBy(D, room) -> seat id that opens it (K3: D.seats[id].room via RPG.k24RoomSeat), or null for a base room.
  K24UI.roomBy = function (D, room) {
    if (BASE[room]) return null;
    var P = R(), s = P.k24RoomSeat ? K24UI.tryCall(function () { return P.k24RoomSeat(D, room); }, null) : null;
    if (s) return s;
    var S = D.seats || {}, hit = Object.keys(S).filter(function (k) { return S[k] && S[k].room === room; })[0];
    if (hit) return hit;
    var Rm = BY_ID[room]; return Rm && Rm.by ? Rm.by : null;   // shortcut: preview recruit when no seat names the room
  };
  function litCount(st) { var P = R(); return P && P.k24SeatCount ? P.k24SeatCount(st) : Object.keys(st.seats || {}).length; }
  function stageName(D, st, lit) {
    var P = R(), W = D.text && D.text.stages, n = P.k24CastleStage ? K24UI.tryCall(function () { return P.k24CastleStage(D, st); }, null) : null;
    if (W && n != null) return W[Math.max(0, n)] || W[0];
    return lit >= 24 ? 'Full Table' : lit >= 8 ? 'Keep' : 'Ruin';
  }
  // castleState(D, st) -> { lit, stage, camp, walls, fog, built, rooms: [{ id, by, built, visit }] }
  K24UI.castleState = function (D, st) {
    var P = R(), lit = litCount(st), early = !(st.flags && st.flags.c2_done) && (!st.ch || st.ch === 'ch1' || st.ch === 'ch2');
    var rooms = K24UI.ROOMS.map(function (r) {
      var by = K24UI.roomBy(D, r.id), built;
      if (P.k24RoomBuilt) built = K24UI.tryCall(function () { return !!P.k24RoomBuilt(D, st, r.id); }, false);
      else built = by === null ? !early : !!st.seats[by];
      return { id: r.id, by: by, built: built, visit: built || ((r.id === 'roundoak' || r.id === 'inn') && early), gives: r.gives };
    });
    var built = rooms.filter(function (r) { return r.built; }).length;
    return { lit: lit, stage: stageName(D, st, lit), camp: early, walls: Math.min(1, lit / 24), fog: Math.max(0, 1 - lit / 20), built: built, rooms: rooms };
  };
  // roomOpen(room) -> [screen, args] a built room opens.
  K24UI.roomOpen = function (room) {
    if (room === 'smithy') return ['smithy', {}];
    if (room === 'runehall') return ['runehall', {}];
    if (room === 'roundoak') return ['seatboard', { back: 'castle' }];
    return ['rooms', { room: room }];
  };
  K24UI.backFromCastle = function () {
    var st = K24UI.st;
    if (K24UI.has('board') && st.at && st.at.board) K24UI.go('board', { board: st.at.board }); else K24UI.go('menus', {});
  };

  // ---- the screen ----
  var loop = 0, alive = false;
  function rn(id) { var t = K24UI.name('rooms', id); return t.charAt(0).toUpperCase() + t.slice(1); }
  K24UI.roomWord = rn;
  function roomName(r) { return r.id === 'roundoak' && !r.built ? 'Camp table' : r.id === 'inn' && !r.built ? 'Camp fire' : rn(r.id); }
  function need(r) { return r.by && r.by !== '?' ? 'Needs ' + K24UI.who(r.by) : 'Opens when Ringmoot is won back'; }
  function visit(r) {
    if (!r.visit) { K24UI.toast('Rubble. ' + need(r) + '.'); return; }
    if (r.id === 'stables' || r.id === 'docks') { K24UI.toast(rn(r.id) + ': not in this preview.'); return; }
    var o = K24UI.roomOpen(r.id);
    if (!K24UI.has(o[0])) { K24UI.toast('Not ready yet.'); return; }
    K24UI.go(o[0], o[1]);
  }
  function card(r) {
    var by = r.by && r.by !== '?' ? r.by : null, kids;
    if (r.built || r.visit) {
      kids = [h('span', { class: 'k24-rc-face', html: K24UI.face(by || 'aled', 44) }), h('span', { class: 'k24-rc-t' }, [
        h('b', { text: roomName(r) }), h('span', { text: (by ? K24UI.who(by) : 'Aled') + (r.built ? '' : ' · camp') }), h('span', { class: 'k24-rc-g', text: r.gives })])];
    } else {
      kids = [h('span', { class: 'k24-rc-face', html: K24UI.faceDark(44) }), h('span', { class: 'k24-rc-t' }, [
        h('b', { text: rn(r.id) }), h('span', { class: 'k24-rc-need', text: '\uD83D\uDD12 ' + need(r) }), h('span', { class: 'k24-rc-g', text: 'Rubble' })])];
    }
    return h('button', { type: 'button', class: 'k24-roomcard' + (r.built ? ' built' : r.visit ? ' camp' : ' rubble'), 'data-room': r.id,
      'aria-label': r.built || r.visit ? roomName(r) + ': ' + r.gives + '. Open.' : rn(r.id) + ': rubble. ' + need(r) + '.',
      on: { click: function () { visit(r); } } }, kids);
  }
  K24UI.screens.castle = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, S = K24UI.castleState(D, st), A = K24UI.castleArt;
      if (a && a.hub) st.walkHome = null;   // the room list from the walk yard: rooms come back here
      host.classList.add('k24-castle');
      K24UI.top(host, 'Ringmoot', K24UI.backFromCastle, btn('Menu', function () { K24UI.go('menus', {}); }, 'k24-menu-btn'));
      host.appendChild(h('div', { class: 'k24-bunting' }));
      host.appendChild(h('div', { class: 'k24-castle-head' }, [h('span', { class: 'k24-stage', text: S.stage }),
        h('span', { class: 'k24-pill', text: 'Seats ' + S.lit + '/24' }), h('span', { class: 'k24-pill gold', text: 'Rooms ' + S.built + '/12' }),
        h('span', { class: 'k24-pill', text: st.gold + ' g' })]));
      var cv = h('canvas', { class: 'k24-castle-cv', width: A.W * 2, height: A.H * 2, role: 'img',
        'aria-label': 'Ringmoot castle, ' + S.stage + ': ' + S.built + ' of 12 rooms built. The room list is below.' });
      var tip = h('p', { class: 'k24-note k24-castle-tip', text: S.camp ? 'A tent and a fire in the fen fog. Light seats to rebuild.' : 'Tap a room on the castle or a card below.' });
      host.appendChild(h('div', { class: 'k24-castle-board' }, [cv]));
      host.appendChild(tip);
      var grid = h('div', { class: 'k24-roomgrid' });
      S.rooms.forEach(function (r) { grid.appendChild(card(r)); });
      host.appendChild(grid);
      // board state for the art: built rooms at 1, rubble at 0; focus glow on a tapped plot
      var art = { rooms: {}, walls: S.walls, camp: S.camp, fog: S.fog, glow: {} };
      S.rooms.forEach(function (r) { art.rooms[r.id] = r.built ? 1 : 0; });
      var g = cv.getContext && cv.getContext('2d');
      function paint(T) { if (!g) return; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, A.W, A.H); A.draw(g, art, T); }
      cv.addEventListener('click', function (ev) {
        var b = cv.getBoundingClientRect(), x = (ev.clientX - b.left) * A.W / b.width, y = (ev.clientY - b.top) * A.H / b.height;
        var hit = A.PLOTS.filter(function (p) { var q = A.box(p); return x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h; })
          .sort(function (p, q) { return q.base - p.base; })[0];
        if (!hit) return;
        var r = S.rooms.filter(function (x) { return x.id === hit.id; })[0];
        art.glow = {}; art.glow[hit.id] = 1; tip.textContent = (r.built || r.visit ? roomName(r) + ': ' + r.gives : rn(r.id) + ': rubble. ' + need(r)) + '.';
        if (K24UI.calm()) paint(0);
        var c = grid.querySelector('[data-room="' + hit.id + '"]'); if (c) { c.focus({ preventScroll: true }); }
      });
      alive = true;
      if (K24UI.calm() || !root.requestAnimationFrame) paint(0);
      else {
        var t0 = 0, last = 0;
        var step = function (ms) {
          if (!alive) return;
          if (!t0) t0 = ms;
          if (ms - last > 1000 / 30) { last = ms; paint((ms - t0) / 1000); }   // flags, smoke, fog drift at 30 fps
          loop = root.requestAnimationFrame(step);
        };
        loop = root.requestAnimationFrame(step);
      }
    },
    close: function () { alive = false; if (loop && root.cancelAnimationFrame) root.cancelAnimationFrame(loop); loop = 0; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
