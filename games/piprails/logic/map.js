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

  // Paris guides: a link runs in a straight line (across, down or along a diagonal guide) from a stop to the next stop,
  // straight through any gaps between. Sea stops it. KL Sentral links out from the 12 points round its block.
  function buildMap() {
    var stops = [], at = {}, links = [], i, r, c;
    function key(c, r) { return c + ',' + r; }
    function dist(c, r) { return c < 0 || r < 0 || c > 9 || r > 9 ? '.' : D.districts[r][c]; }
    for (r = 0; r < 10; r++) for (c = 0; c < 10; c++) {
      var d = D.districts[r][c], s = D.shapes[r][c];
      if (d === '.' || d === 'K' || s === '-') continue;
      at[key(c, r)] = stops.length;
      stops.push({ id: stops.length, c: c, r: r, x: c, y: r, d: d, sym: 'dkwb'.indexOf(s) >= 0 ? s : null, mon: -1, hub: false, start: null });
    }
    var hub = stops.length;
    stops.push({ id: hub, c: D.hub.c, r: D.hub.r, x: D.hub.c, y: D.hub.r, d: 'K', sym: null, mon: -1, hub: true, start: null });
    D.landmarks.forEach(function (m, n) { stops[at[key(m.c, m.r)]].mon = n; });
    D.colors.forEach(function (col) { var p = D.starts[col]; stops[at[key(p[0], p[1])]].start = col; });
    // gaps: land points with no stop (KL Sentral's block is not a gap)
    var gaps = [];
    for (r = 0; r < 10; r++) for (c = 0; c < 10; c++) if (dist(c, r) !== '.' && dist(c, r) !== 'K' && at[key(c, r)] == null) gaps.push([c, r]);
    // a diagonal guide for the step from (c,r) by (dx,dy): the cell's '\' or '/' (or both: 'x', 'O')
    function guide(c, r, dx, dy) {
      if (!dx || !dy) return true;
      var cc = Math.min(c, c + dx), rr = Math.min(r, r + dy);
      if (cc < 0 || rr < 0 || cc > 8 || rr > 8) return false;
      var g = D.diagonals[rr][cc];
      return g === 'x' || g === 'O' || g === (dx === dy ? '\\' : '/');
    }
    // walk from (c,r) by (dx,dy): the stop it reaches and the gaps and diagonal cells it passes, or null
    function walk(c, r, dx, dy, free) {
      var via = [], cells = [];
      for (;;) {
        if (!free && !guide(c, r, dx, dy)) return null;
        if (dx && dy) cells.push([Math.min(c, c + dx), Math.min(r, r + dy)]);
        free = false;
        c += dx; r += dy;
        var d2 = dist(c, r);
        if (d2 === '.' || d2 === 'K') return null;
        var t = at[key(c, r)];
        if (t != null) return { to: t, via: via, cells: cells };
        via.push([c, r]);
      }
    }
    function add(a, b, kind, w, xy) {
      links.push({ id: links.length, a: a, b: b, kind: kind, via: w.via, cells: w.cells, flys: [], xy: xy });
    }
    stops.forEach(function (s) {
      if (s.hub) return;
      [[1, 0], [0, 1], [1, 1], [-1, 1]].forEach(function (v) {
        var w = walk(s.c, s.r, v[0], v[1], false);
        if (w) add(s.id, w.to, v[0] && v[1] ? 'd' : 'o', w, [s.x, s.y, stops[w.to].x, stops[w.to].y]);
      });
    });
    D.hub.ring.forEach(function (p) {
      var ax = Math.max(4, Math.min(5, p[0])), ay = Math.max(4, Math.min(5, p[1]));
      var w = walk(ax, ay, p[0] - ax, p[1] - ay, true);
      if (w) add(hub, w.to, 'h', w, [ax, ay, stops[w.to].x, stops[w.to].y]);
    });
    // flyovers: 'O' cells (the two diagonals may cross at the centre) and gap points (the guides through it may cross)
    var flys = [];
    for (r = 0; r < 9; r++) for (c = 0; c < 9; c++) if (D.diagonals[r][c] === 'O') flys.push({ c: c, r: r, x: c + 0.5, y: r + 0.5, gap: false });
    (D.flyPoints || []).forEach(function (p) { flys.push({ c: p[0], r: p[1], x: p[0], y: p[1], gap: true }); });
    links.forEach(function (l) {
      flys.forEach(function (f, n) {
        var hit = f.gap ? l.via.some(function (q) { return q[0] === f.c && q[1] === f.r; }) : l.cells.some(function (q) { return q[0] === f.c && q[1] === f.r; });
        if (hit) l.flys.push(n);
      });
    });
    // Conflicts: two links that cross (not at a shared stop) may not both be drawn, except at a flyover.
    function meet(L, K) {
      var p = L.xy, q = K.xy;
      var x1 = p[0], y1 = p[1], x2 = p[2], y2 = p[3], x3 = q[0], y3 = q[1], x4 = q[2], y4 = q[3];
      var den = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
      if (Math.abs(den) < 1e-9) return null;   // parallel: links never overlap (each runs to the next stop)
      var t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / den, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / den;
      if (t <= 1e-9 || t >= 1 - 1e-9 || u <= 1e-9 || u >= 1 - 1e-9) return null;
      return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
    }
    links.forEach(function (l) { l.no = []; });
    for (i = 0; i < links.length; i++) for (var j = i + 1; j < links.length; j++) {
      var L = links[i], K = links[j];
      if (L.a === K.a || L.a === K.b || L.b === K.a || L.b === K.b) continue;
      var m = meet(L, K);
      if (!m) continue;
      if (flys.some(function (f) { return Math.abs(f.x - m[0]) < 1e-6 && Math.abs(f.y - m[1]) < 1e-6; })) continue;
      L.no.push(K.id); K.no.push(L.id);
    }
    var adj = stops.map(function () { return []; });
    links.forEach(function (l) { adj[l.a].push(l.id); adj[l.b].push(l.id); });
    var starts = {};
    stops.forEach(function (s) { if (s.start) starts[s.start] = s.id; });
    return { stops: stops, links: links, adj: adj, hub: hub, flys: flys, gaps: gaps, starts: starts, at: at };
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
