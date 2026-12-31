// Pip Knights24 world (K4): route-board rules on top of engine/route.js (read-only): night, fallen towns, back-visits, Void D.
// No free roaming: the party walks one open link at a time (DESIGN 4b, owner rule 17: roam/board.html is the base).
// Pure and node-testable. The clock is passed in as a Date (the UI passes new Date()); nothing here reads the clock itself.
//
// Board (D.boards[id]): { style: 'A' linked | 'B' strip | 'C' paper, place, chapter, name, dir: 'up'|'side'|'map',
//   skin?: 'halftone', start, end, stops: { id: Stop }, edges: [[a, b, Edge?]], zones?: [Zone], looks: [[cond, scenery]],
//   front?: [[cond, n]] }
// Stop: { x, y (0-100, y 0 = top), kind, name, zone?, group?, nightGroup?, dungeon?, boss?, scene?, to?: { board, stop },
//   seat?, people?, when?, gone?, night?: true, hidden?: true, place?, tone?: 'paper'|'ink', turns?: [[cond, patch]],
//   clasp?: patch (a war-front stop: Clasp ground until the front passes its row, then the patch applies) }
// Edge: { when?, need?: { hero | seat | flag | item | seats, hint, who }, hidden?: true, gone?, night?: true }
// Cond: a flag id string, or { flag, not, seat, seats, hero, item, night, day, sees, any: [conds] }, or a list (all).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  var own = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  // k24IsNight(date) -> true from tune.nightFrom to tune.nightTo, phone local time (15.11; no rest-till-night button)
  RPG.k24IsNight = function (date) { var h = (date || new Date()).getHours(), T = RPG.k24Tune; return T.nightFrom > T.nightTo ? (h >= T.nightFrom || h < T.nightTo) : (h >= T.nightFrom && h < T.nightTo); };

  // The world part of the save: where the party stands on each board, what it has seen and won. Plain JSON.
  RPG.k24World = function (st) {
    var W = st.world = st.world || {};
    W.at = W.at || {}; W.seen = W.seen || {}; W.won = W.won || {};
    return W;
  };
  // Heroes in the party now (formation rows, or the plain list). Split groups count as one party on the board.
  RPG.k24InParty = function (st, hero) {
    var f = st.formation, L = (st.party || []).slice();
    if (f) L = L.concat(f.front || [], f.back || []);
    (st.split || []).forEach(function (g) { L = L.concat(g); });
    return L.indexOf(hero) >= 0;
  };
  RPG.k24Seated = function (st, seat) { return !!(st.seats && st.seats[seat]); };
  // The Mapmaker's rune (Wilda, pathmark) or the Void's Ink Sight shows hidden stops and secret edges (15.18, 15.14).
  RPG.k24Sees = function (D, st) {
    if (RPG.k24Seated(st, 'wilda') || (st.flags && st.flags.v_done)) return true;
    var H = st.heroes || {};
    return Object.keys(H).some(function (h) { var R = H[h].runes || {}; return Object.keys(R).some(function (s) { return R[s] === 'pathmark' || R[s] === 'inksight'; }); });
  };
  function seatCount(st) { return RPG.k24SeatCount ? RPG.k24SeatCount(st) : Object.keys(st.seats || {}).length; }

  // k24Cond(D, st, cond, date) -> bool
  RPG.k24Cond = function (D, st, c, date) {
    if (c == null) return true;
    if (typeof c === 'string') return !!(st.flags && st.flags[c]);
    if (Array.isArray(c)) return c.every(function (x) { return RPG.k24Cond(D, st, x, date); });
    var F = st.flags || {};
    if (c.flag && !F[c.flag]) return false;
    if (c.not && F[c.not]) return false;
    if (c.seat && !RPG.k24Seated(st, c.seat)) return false;
    if (c.noSeat && RPG.k24Seated(st, c.noSeat)) return false;
    if (c.seats && seatCount(st) < c.seats) return false;
    if (c.hero && !RPG.k24InParty(st, c.hero)) return false;
    if (c.item && !((st.bag || {})[c.item] > 0 || (st.items || {})[c.item] > 0)) return false;
    if (c.night && !RPG.k24IsNight(date)) return false;
    if (c.day && RPG.k24IsNight(date)) return false;
    if (c.sees && !RPG.k24Sees(D, st)) return false;
    if (c.any && !c.any.some(function (x) { return RPG.k24Cond(D, st, x, date); })) return false;
    return true;
  };

  // ---- fallen towns (15.9): D.gone[id] = { place, after, to, rumour, board?, stop?, toBoard?, toStop?, sign? } ----
  // A whole place falls when the entry has no `stop`; one stop falls when it has one. Fallen stops stay on the board
  // as a walkable ruin with a sign that says where its people went, so no seat is ever lost.
  function goneFor(D, st, board, sid) {
    var B = D.boards[board], S = B && B.stops[sid];
    if (!S) return null;
    var place = S.place || B.place, out = null;
    Object.keys(D.gone || {}).forEach(function (g) {
      var G = D.gone[g];
      if (!RPG.k24Cond(D, st, G.after)) return;
      if (G.stop ? (G.board === board && G.stop === sid) : G.place === place) out = G;
    });
    return out;
  }
  RPG.k24StopGone = goneFor;
  // k24PlaceGone(D, st, placeId) -> null | { to: placeId, rumour, board, stop } (15.9: a fallen town, its recruits moved)
  RPG.k24PlaceGone = function (D, st, placeId) {
    var hit = null;
    Object.keys(D.gone || {}).forEach(function (g) {
      var G = D.gone[g];
      if (!G.stop && G.place === placeId && RPG.k24Cond(D, st, G.after)) hit = { to: G.to, rumour: G.rumour || '', board: G.toBoard || null, stop: G.toStop || null, id: g };
    });
    return hit;
  };

  // ---- stops ----
  // k24StopShown(D, st, boardId, stopId, date) -> bool   (stop.when / stop.gone / stop.night / stop.hidden)
  RPG.k24StopShown = function (D, st, boardId, stopId, date) {
    var B = D.boards[boardId], S = B && B.stops[stopId];
    if (!S) return false;
    if (S.when && !RPG.k24Cond(D, st, S.when, date)) return false;
    if (S.gone && RPG.k24Cond(D, st, S.gone, date)) return false;
    if (S.night && !RPG.k24IsNight(date)) return false;
    if (S.hidden && !RPG.k24Sees(D, st)) return false;
    return true;
  };
  // k24Front(D, st, boardId) -> the war front's row on this board (0 = none taken yet), from board.front [[cond, n]].
  RPG.k24Front = function (D, st, boardId) {
    var n = 0;
    (D.boards[boardId].front || []).forEach(function (f) { if (RPG.k24Cond(D, st, f[0]) && f[1] > n) n = f[1]; });
    return n;
  };
  RPG.k24StopRow = function (B, S) { return S.row != null ? S.row : B.dir === 'side' ? Math.round(S.x / 10) : Math.round((100 - S.y) / 10); };
  function patch(V, P) { Object.keys(P).forEach(function (k) { V[k] = P[k]; }); }
  // k24StopView(D, st, boardId, stopId, date) -> what the stop is now: the stop with its turns, front and ruin applied,
  // plus { id, recruit: null|'hint'|'yes', isNew, ruin, row }. null when the stop is not shown.
  RPG.k24StopView = function (D, st, boardId, stopId, date) {
    if (!RPG.k24StopShown(D, st, boardId, stopId, date)) return null;
    var B = D.boards[boardId], S = B.stops[stopId], V = {}, W = RPG.k24World(st);
    patch(V, S); delete V.turns; delete V.clasp;
    V.id = stopId; V.row = RPG.k24StopRow(B, S);
    (S.turns || []).forEach(function (t) { if (RPG.k24Cond(D, st, t[0], date)) patch(V, t[1]); });
    if (S.clasp) { V.front = 'clasp'; if (RPG.k24Front(D, st, boardId) > V.row) { patch(V, S.clasp); V.front = 'ours'; } }
    var G = goneFor(D, st, boardId, stopId);
    if (G) { V.kind = 'ruin'; V.ruin = true; V.sign = G.sign || G.rumour || ''; V.group = null; V.nightGroup = null; V.seat = G.seatStays ? V.seat : null; V.people = null; V.dungeon = null; }
    if (B.night && RPG.k24IsNight(date) && B.night[stopId]) patch(V, B.night[stopId]);
    V.isNew = !!(S.when && !(W.seen[boardId] && W.seen[boardId][stopId]));
    V.recruit = null;
    if (V.seat && !RPG.k24Seated(st, V.seat)) V.recruit = RPG.k24CanJoin && RPG.k24CanJoin(D, st, V.seat).ok ? 'yes' : 'hint';
    return V;
  };
  // The fight group at a stop now (night swaps in nightGroup; won fights can be replayed, as in route.js).
  RPG.k24StopGroup = function (D, st, boardId, stopId, date) {
    var V = RPG.k24StopView(D, st, boardId, stopId, date);
    if (!V) return null;
    return (RPG.k24IsNight(date) && V.nightGroup) || V.group || null;
  };
  // A strip's zone (B boards): { id, name, groups, drops } and its fixed foes. Area-only drops live on the zone.
  RPG.k24Zone = function (D, boardId, stopId) {
    var B = D.boards[boardId], z = B.stops[stopId] && B.stops[stopId].zone;
    return (B.zones || []).filter(function (Z) { return Z.id === z; })[0] || null;
  };

  // ---- edges ----
  function edgeOf(B, a, b) { return B.edges.filter(function (e) { return (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a); })[0] || null; }
  function needMet(D, st, N, date) {
    if (!N) return true;
    return RPG.k24Cond(D, st, { hero: N.hero, seat: N.seat, flag: N.flag, item: N.item, seats: N.seats }, date);
  }
  // k24EdgeView(D, st, boardId, a, b, date) -> null (not drawn) | { a, b, open, hint, who }
  // A shown edge that cannot be walked yet is drawn with a lock and its hint: who opens it, never a red dead end.
  RPG.k24EdgeView = function (D, st, boardId, a, b, date) {
    var B = D.boards[boardId], e = edgeOf(B, a, b), O = (e && e[2]) || {};
    if (!e) return null;
    if (!RPG.k24StopShown(D, st, boardId, a, date) || !RPG.k24StopShown(D, st, boardId, b, date)) return null;
    if (O.when && !RPG.k24Cond(D, st, O.when, date)) return null;
    if (O.gone && RPG.k24Cond(D, st, O.gone, date)) return null;
    if (O.hidden && !RPG.k24Sees(D, st)) return null;
    if (O.night && !RPG.k24IsNight(date)) return null;
    var ok = needMet(D, st, O.need, date);
    return { a: e[0], b: e[1], open: ok, hint: ok ? '' : (O.need.hint || ''), who: ok ? null : (O.need.who || O.need.hero || O.need.seat || null), secret: !!O.hidden };
  };
  RPG.k24Edges = function (D, st, boardId, date) {
    return D.boards[boardId].edges.map(function (e) { return RPG.k24EdgeView(D, st, boardId, e[0], e[1], date); }).filter(Boolean);
  };
  // Locked edges now shown: [{ a, b, hint, who }]
  RPG.k24Locks = function (D, st, boardId, date) { return RPG.k24Edges(D, st, boardId, date).filter(function (e) { return !e.open; }); };
  // k24Next(D, st, boardId, fromStop, date) -> stop ids one open link away (the only ones the party can walk to)
  RPG.k24Next = function (D, st, boardId, from, date) {
    return RPG.k24Edges(D, st, boardId, date).filter(function (e) { return e.open && (e.a === from || e.b === from); })
      .map(function (e) { return e.a === from ? e.b : e.a; });
  };
  // Every stop the party can reach from `from` (default the board's start) with the edges open now.
  RPG.k24BoardReach = function (D, st, boardId, date, from) {
    var B = D.boards[boardId], start = from || B.start, seen = {}, q = [start];
    if (!RPG.k24StopShown(D, st, boardId, start, date)) return seen;
    seen[start] = true;
    while (q.length) RPG.k24Next(D, st, boardId, q.shift(), date).forEach(function (n) { if (!seen[n]) { seen[n] = true; q.push(n); } });
    return seen;
  };
  // Open a board: the party stands at its last stop (or the start, or a given stop). Returns the stop id.
  RPG.k24EnterBoard = function (D, st, boardId, at) {
    var W = RPG.k24World(st), B = D.boards[boardId];
    W.board = boardId;
    if (at) W.at[boardId] = at;
    if (!W.at[boardId] || !RPG.k24StopShown(D, st, boardId, W.at[boardId])) W.at[boardId] = B.start;
    W.seen[boardId] = W.seen[boardId] || {};
    W.seen[boardId][W.at[boardId]] = true;
    return W.at[boardId];
  };
  // k24Walk(D, st, boardId, toStop, date) -> null (not linked/open) | { stop, view, first }. The UI then runs what the
  // stop holds (a fight, a scene, a seat, a dungeon, an edge to another board).
  RPG.k24Walk = function (D, st, boardId, to, date) {
    var W = RPG.k24World(st), from = W.at[boardId] || D.boards[boardId].start;
    if (RPG.k24Next(D, st, boardId, from, date).indexOf(to) < 0) return null;
    W.seen[boardId] = W.seen[boardId] || {};
    var first = !W.seen[boardId][to];
    W.from = { board: boardId, stop: from };
    W.at[boardId] = to; W.seen[boardId][to] = true;
    return { stop: to, view: RPG.k24StopView(D, st, boardId, to, date), first: first };
  };
  RPG.k24WalkBack = function (D, st) { var W = RPG.k24World(st); if (W.from) { W.at[W.from.board] = W.from.stop; W.from = null; } };
  RPG.k24Won = function (D, st, boardId, stopId) { var W = RPG.k24World(st); (W.won[boardId] = W.won[boardId] || {})[stopId] = true; };
  // Board scenery now: the last look whose cond holds (flooded -> drained, whole -> burned), else board.look or 'day'.
  RPG.k24BoardLook = function (D, st, boardId, date) {
    var B = D.boards[boardId], look = B.look || 'base';
    (B.looks || []).forEach(function (l) { if (RPG.k24Cond(D, st, l[0], date)) look = l[1]; });
    if (RPG.k24IsNight(date) && B.nightLook) look = look + '+' + B.nightLook;
    return look;
  };
  // The board in engine route.js shape (places with rows, links; locked links carry { need }) for shared screens.
  RPG.k24BoardMap = function (D, st, boardId, date) {
    var B = D.boards[boardId], places = {}, links = [];
    Object.keys(B.stops).forEach(function (s) {
      var V = RPG.k24StopView(D, st, boardId, s, date);
      if (V) places[s] = { row: V.row, kind: V.kind, name: V.name, group: V.group || null, scene: V.scene || null, x: V.x, y: V.y };
    });
    RPG.k24Edges(D, st, boardId, date).forEach(function (e) { links.push(e.open ? [e.a, e.b] : [e.a, e.b, { need: 'k24lock', hint: e.hint }]); });
    return { name: B.name, places: places, links: links, start: B.start, boss: B.end, style: B.style, skin: B.skin || null };
  };

  // ---- seats, back-visits, night ----
  // Where a seat waits: [{ board, stop }] over every board (a back-visit or a moved seat may sit on an old board).
  RPG.k24SeatStops = function (D, seat) {
    var out = [];
    Object.keys(D.boards).forEach(function (b) {
      var B = D.boards[b];
      Object.keys(B.stops).forEach(function (s) {
        var S = B.stops[s], t = (S.turns || []).some(function (x) { return x[1].seat === seat; });
        if (S.seat === seat || t || (B.night && B.night[s] && B.night[s].seat === seat)) out.push({ board: b, stop: s });
      });
    });
    return out;
  };
  // Where a seat waits NOW on the boards (a fallen place sends it on): [{ board, stop }]. Not k24SeatWhere: that is K3's seat rule.
  RPG.k24SeatStopsNow = function (D, st, seat, date) {
    return RPG.k24SeatStops(D, seat).filter(function (p) {
      var V = RPG.k24StopView(D, st, p.board, p.stop, date);
      return V && V.seat === seat;
    });
  };
  // k24BackVisits(D, st) -> [{ seat, board, stop, rumour, letter, line }] open now (DESIGN 4b.1)
  RPG.k24BackVisits = function (D, st) {
    return Object.keys(D.back || {}).filter(function (k) {
      var V = D.back[k];
      return RPG.k24Cond(D, st, V.after) && !RPG.k24Seated(st, V.seat);
    }).map(function (k) { var V = D.back[k]; return { id: k, seat: V.seat, board: V.board, stop: V.stop, rumour: V.rumour, letter: V.letter, line: V.line, by: V.by }; });
  };
  // Night stops open now (15.11): [{ id, board, stop, seat, rumour }]; empty by day.
  RPG.k24NightStops = function (D, st, date) {
    if (!RPG.k24IsNight(date)) return [];
    return Object.keys(D.night || {}).filter(function (k) { var N = D.night[k]; return RPG.k24StopShown(D, st, N.board, N.stop, date); })
      .map(function (k) { var N = D.night[k]; return { id: k, board: N.board, stop: N.stop, seat: N.seat, rumour: N.rumour }; });
  };
  // Boards found so far (a seen stop), with the stops fast travel lands on (board.travel: its town or camps, else its start).
  RPG.k24FastTravel = function (D, st) {
    var W = RPG.k24World(st);
    return Object.keys(W.seen).filter(function (b) { return D.boards[b] && D.boards[b].style !== 'C'; }).map(function (b) {
      var B = D.boards[b], land = [].concat(B.travel || []).filter(function (s) { return RPG.k24StopShown(D, st, b, s); });
      return { board: b, stop: land[0] || B.start, stops: land.length ? land : [B.start], name: B.name };
    });
  };

  // ---- data helpers for the world data files ----
  // A foe group: front and back foe ids (K5 fills their stats), and the boss id if it is a boss fight.
  RPG.k24Group = function (front, back, boss) {
    var g = { foes: (front || []).map(function (id) { return { id: id, row: 'front' }; }).concat((back || []).map(function (id) { return { id: id, row: 'back' }; })) };
    if (boss) g.boss = boss;
    return g;
  };
  // A dungeon foe's walk: along row y from x0 to x1 and back (one step per party step).
  RPG.k24Patrol = function (y, x0, x1) { var out = [], x; for (x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; };
  RPG.k24PatrolCol = function (x, y0, y1) { return RPG.k24Patrol(0, y0, y1).map(function (p) { return [x, p[0]]; }); };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
