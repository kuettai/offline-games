// Pip Rails rules, part 1: makes the Rails namespace and builds the fixed map (stops, links, flyovers, conflicts).
// Pure logic (no DOM), loaded by the page and by tests/logic-piprails.test.js.
(function (root) {
  'use strict';
  var R = {};
  var D = root.RailsMapData || (typeof require === 'function' ? require('../data/map.js') : null);
  R.DATA = D;
  R.COLORS = D.colors.slice();
  R.SHAPES = ['d', 'k', 'w', 'b'];

  // The 11 cards. Local: 4 shapes + Jalan-Jalan + Simpang. Express: 4 shapes + Jalan-Jalan (the 5th Express ends a round).
  R.CARDS = [];
  ['local', 'express'].forEach(function (kind) {
    var p = kind === 'local' ? 'L' : 'E';
    R.SHAPES.forEach(function (s) { R.CARDS.push({ id: p + s, kind: kind, t: s }); });
    R.CARDS.push({ id: p + 'j', kind: kind, t: 'any' });
    if (kind === 'local') R.CARDS.push({ id: 'Ls', kind: kind, t: 'branch' });
  });
  R.card = function (id) { for (var i = 0; i < R.CARDS.length; i++) if (R.CARDS[i].id === id) return R.CARDS[i]; return null; };
  R.cardName = function (id) { var c = R.card(id); if (!c) return ''; return c.t === 'any' ? 'Jalan-Jalan' : c.t === 'branch' ? 'Simpang' : D.shapeNames[c.t]; };

  function buildMap() {
    var stops = [], at = {}, links = [], i;
    function key(c, r) { return c + ',' + r; }
    for (var r = 0; r < 10; r++) for (var c = 0; c < 10; c++) {
      var d = D.districts[r][c];
      if (d === '.' || d === 'K') continue;
      var s = D.shapes[r][c];
      at[key(c, r)] = stops.length;
      stops.push({ id: stops.length, c: c, r: r, x: c, y: r, d: d, sym: 'dkwb'.indexOf(s) >= 0 ? s : null, mon: -1, hub: false, start: null });
    }
    var hub = stops.length;
    stops.push({ id: hub, c: D.hub.c, r: D.hub.r, x: D.hub.c, y: D.hub.r, d: 'K', sym: null, mon: -1, hub: true, start: null });
    D.landmarks.forEach(function (m, n) { stops[at[key(m.c, m.r)]].mon = n; });
    D.colors.forEach(function (col) { var p = D.starts[col]; stops[at[key(p[0], p[1])]].start = col; });
    function add(a, b, kind, cell, fly) { links.push({ id: links.length, a: a, b: b, kind: kind, cell: cell, fly: fly }); }
    for (r = 0; r < 10; r++) for (c = 0; c < 10; c++) {
      var me = at[key(c, r)];
      if (me == null) continue;
      if (at[key(c + 1, r)] != null) add(me, at[key(c + 1, r)], 'o', null, -1);
      if (at[key(c, r + 1)] != null) add(me, at[key(c, r + 1)], 'o', null, -1);
    }
    var flys = [];
    for (r = 0; r < 9; r++) for (c = 0; c < 9; c++) {
      var g = D.diagonals[r][c], a1 = at[key(c, r)], b1 = at[key(c + 1, r + 1)], a2 = at[key(c + 1, r)], b2 = at[key(c, r + 1)];
      var fly = -1;
      if (g === 'O' && a1 != null && b1 != null && a2 != null && b2 != null) { fly = flys.length; flys.push({ c: c, r: r }); }
      if ((g === '\\' || g === 'x' || g === 'O') && a1 != null && b1 != null) add(a1, b1, 'd', [c, r], fly);
      if ((g === '/' || g === 'x' || g === 'O') && a2 != null && b2 != null) add(a2, b2, 'd', [c, r], fly);
    }
    D.hub.ring.forEach(function (p) { var s = at[key(p[0], p[1])]; if (s != null) add(hub, s, 'h', null, -1); });
    // Conflicts: two links that cross (not at a shared stop) may not both be drawn, except the two of a flyover.
    function cross(p, q, u, v) {
      function o(a, b, c2) { var x = (b.x - a.x) * (c2.y - a.y) - (b.y - a.y) * (c2.x - a.x); return x > 1e-9 ? 1 : x < -1e-9 ? -1 : 0; }
      return o(p, q, u) * o(p, q, v) < 0 && o(u, v, p) * o(u, v, q) < 0;
    }
    links.forEach(function (l) { l.no = []; });
    for (i = 0; i < links.length; i++) for (var j = i + 1; j < links.length; j++) {
      var L = links[i], K = links[j];
      if (L.a === K.a || L.a === K.b || L.b === K.a || L.b === K.b) continue;
      if (L.fly >= 0 && L.fly === K.fly) continue;
      if (cross(stops[L.a], stops[L.b], stops[K.a], stops[K.b])) { L.no.push(K.id); K.no.push(L.id); }
    }
    var adj = stops.map(function () { return []; });
    links.forEach(function (l) { adj[l.a].push(l.id); adj[l.b].push(l.id); });
    var starts = {};
    stops.forEach(function (s) { if (s.start) starts[s.start] = s.id; });
    return { stops: stops, links: links, adj: adj, hub: hub, flys: flys, starts: starts, at: at };
  }
  R.MAP = buildMap();
  R.stopAt = function (c, r) { var i = R.MAP.at[c + ',' + r]; return i == null ? -1 : i; };
  R.stopName = function (id) {
    var s = R.MAP.stops[id];
    if (!s) return '';
    if (s.hub) return 'KL Sentral';
    if (s.mon >= 0) return D.landmarks[s.mon].name;
    return D.shapeNames[s.sym] + ' stop, ' + D.names[s.d];
  };
  R.other = function (l, s) { return l.a === s ? l.b : l.a; };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.Rails = R;
})(typeof window !== 'undefined' ? window : globalThis);
