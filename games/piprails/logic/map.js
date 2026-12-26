// Pip Rails rules, part 1: makes the Rails namespace and builds a map from its table (stops, links, flyovers,
// conflicts). Five maps (data/maps/*.js); R.use(id) switches the one in play. Pure logic (no DOM), loaded by the
// page and by tests/logic-piprails.test.js.
(function (root) {
  'use strict';
  var R = {};
  // The 5 worlds, each with 2 maps (v1.212.0): A, the day map (its id is the world's), and B, the night map (id + 'b',
  // data/maps/<id>-b.js): the same districts, names and rule, other landmark, start, shape and flyover spots.
  R.MAP_IDS = ['my', 'wilds', 'shores', 'realms', 'vale'];
  R.B_IDS = R.MAP_IDS.map(function (id) { return id + 'b'; });
  R.ALL_IDS = R.MAP_IDS.concat(R.B_IDS);
  var MAPS = root.RailsMaps || {};
  if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) R.MAP_IDS.forEach(function (id) { MAPS[id] = require('../data/maps/' + id + '.js'); MAPS[id + 'b'] = require('../data/maps/' + id + '-b.js'); });
  // a B table holds only what differs: fill the rest from its A map
  R.MAP_IDS.forEach(function (id) {
    var A = MAPS[id], B = MAPS[id + 'b'];
    A.world = id; A.side = 'A';
    if (B && B.base === id) { var T = {}, k; for (k in A) T[k] = A[k]; for (k in B) T[k] = B[k]; T.world = id; T.side = 'B'; MAPS[id + 'b'] = T; }
  });
  R.MAPS = MAPS;
  // The world of a map id, and the map id of a world and side ('A' day, 'B' night).
  R.worldOf = function (id) { return MAPS[id] ? MAPS[id].world : 'my'; };
  R.mapOf = function (world, side) { var id = side === 'B' ? world + 'b' : world; return MAPS[id] ? id : MAPS[world] ? world : 'my'; };
  // R.DATA and R.MAP are filled in place by R.use, so a file that keeps `var MAP = R.MAP` always sees the map in play.
  R.DATA = {}; R.MAP = {};
  R.COLORS = ['blue', 'green', 'orange', 'purple'];
  R.SHAPES = ['d', 'k', 'w', 'b'];
  var D = R.DATA;

  // The 11 cards. Local: 4 shapes + the wild card + the switch. Express: 4 shapes + the wild card (the 5th Express ends a round).
  R.CARDS = [];
  ['local', 'express'].forEach(function (kind) {
    var p = kind === 'local' ? 'L' : 'E';
    R.SHAPES.forEach(function (s) { R.CARDS.push({ id: p + s, kind: kind, t: s }); });
    R.CARDS.push({ id: p + 'j', kind: kind, t: 'any' });
    if (kind === 'local') R.CARDS.push({ id: 'Ls', kind: kind, t: 'branch' });
  });
  R.card = function (id) { for (var i = 0; i < R.CARDS.length; i++) if (R.CARDS[i].id === id) return R.CARDS[i]; return null; };
  R.cardName = function (id) { var c = R.card(id); if (!c) return ''; return c.t === 'any' ? D.wildName : c.t === 'branch' ? D.switchName : D.shapeNames[c.t]; };

  // Paris guides: a link runs in a straight line (across, down or along a diagonal guide) from a stop to the next stop,
  // straight through any gaps between. Sea ('.') and wall ('=') points stop it, and so does a barrier line (a strait).
  // The hub links out from the 12 points round its 2 x 2 block. Extra links (bridges, a ferry, stairs) come from the table.
  function buildMap(D) {
    var W = D.W, H = D.H, HC = D.hub.c0, HR = D.hub.r0;
    var stops = [], at = {}, links = [], i, r, c;
    function key(c, r) { return c + ',' + r; }
    function dist(c, r) { return c < 0 || r < 0 || c > W - 1 || r > H - 1 ? '.' : D.districts[r][c]; }
    function open(d) { return d !== '.' && d !== '=' && d !== 'K'; }
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
      var d = D.districts[r][c], s = D.shapes[r][c];
      if (!open(d) || s === '-') continue;
      at[key(c, r)] = stops.length;
      stops.push({ id: stops.length, c: c, r: r, x: c, y: r, d: d, sym: 'dkwb'.indexOf(s) >= 0 ? s : null, mon: -1, hub: false, start: null, excl: false });
    }
    var hub = stops.length;
    stops.push({ id: hub, c: D.hub.c, r: D.hub.r, x: D.hub.c, y: D.hub.r, d: 'K', sym: null, mon: -1, hub: true, start: null, excl: false });
    D.landmarks.forEach(function (m, n) { var q = stops[at[key(m.c, m.r)]]; q.mon = n; q.excl = !!m.excl; });
    R.COLORS.forEach(function (col) { var p = D.starts[col]; stops[at[key(p[0], p[1])]].start = col; });
    // gaps: land points with no stop (the hub's block is not a gap)
    var gaps = [];
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) if (open(dist(c, r)) && at[key(c, r)] == null) gaps.push([c, r]);
    // a diagonal guide for the step from (c,r) by (dx,dy): the cell's '\' or '/' (or both: 'x', 'O')
    function guide(c, r, dx, dy) {
      if (!dx || !dy) return true;
      var cc = Math.min(c, c + dx), rr = Math.min(r, r + dy);
      if (cc < 0 || rr < 0 || cc > W - 2 || rr > H - 2) return false;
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
        if (D.barrier != null && (r - dy - D.barrier) * (r - D.barrier) < 0) return null;   // across the strait
        if (!open(dist(c, r))) return null;
        var t = at[key(c, r)];
        if (t != null) return { to: t, via: via, cells: cells };
        via.push([c, r]);
      }
    }
    function add(a, b, kind, w, xy, tag) {
      links.push({ id: links.length, a: a, b: b, kind: kind, via: w.via, cells: w.cells, flys: [], xy: xy, tag: tag || null });
    }
    stops.forEach(function (s) {
      if (s.hub) return;
      [[1, 0], [0, 1], [1, 1], [-1, 1]].forEach(function (v) {
        var w = walk(s.c, s.r, v[0], v[1], false);
        if (w) add(s.id, w.to, v[0] && v[1] ? 'd' : 'o', w, [s.x, s.y, stops[w.to].x, stops[w.to].y]);
      });
    });
    D.hub.ring.forEach(function (p) {
      var ax = Math.max(HC, Math.min(HC + 1, p[0])), ay = Math.max(HR, Math.min(HR + 1, p[1]));
      var w = walk(ax, ay, p[0] - ax, p[1] - ay, true);
      if (w) add(hub, w.to, 'h', w, [ax, ay, stops[w.to].x, stops[w.to].y]);
    });
    // extra links: { a: [c, r], b: [c, r], tag } ('bridge', 'ferry', or a stairs set 'sa' / 'sb' / 'sc')
    (D.extra || []).forEach(function (e) {
      var A = at[key(e.a[0], e.a[1])], B = at[key(e.b[0], e.b[1])];
      add(A, B, 'x', { via: [], cells: [] }, [e.a[0], e.a[1], e.b[0], e.b[1]], e.tag);
    });
    // flyovers: 'O' cells (the two diagonals may cross at the centre) and gap points (the guides through it may cross)
    var flys = [];
    for (r = 0; r < H - 1; r++) for (c = 0; c < W - 1; c++) if (D.diagonals[r][c] === 'O') flys.push({ c: c, r: r, x: c + 0.5, y: r + 0.5, gap: false });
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
  var built = {};
  // Switch the map in play. Unknown ids fall back to Malaysia. Returns the id in play.
  R.use = function (id) {
    if (!MAPS[id]) id = 'my';
    if (R.MAP_ID === id) return id;
    var T = MAPS[id], k;
    for (k in D) delete D[k];
    for (k in T) D[k] = T[k];
    var M = built[id] || (built[id] = buildMap(T));
    for (k in R.MAP) delete R.MAP[k];
    for (k in M) R.MAP[k] = M[k];
    R.MAP_ID = id; R.WORLD = T.world; R.SIDE = T.side;
    return id;
  };
  // Drop a built map (tools that build many draft maps, tools/piprails-mapb.js).
  R.forget = function (id) { delete built[id]; };
  R.use('my');
  R.stopAt = function (c, r) { var i = R.MAP.at[c + ',' + r]; return i == null ? -1 : i; };
  R.stopName = function (id) {
    var s = R.MAP.stops[id];
    if (!s) return '';
    if (s.hub) return D.names.K;
    if (s.mon >= 0) return D.landmarks[s.mon].name;
    return D.shapeNames[s.sym] + ' stop, ' + D.names[s.d];
  };
  R.other = function (l, s) { return l.a === s ? l.b : l.a; };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.Rails = R;
})(typeof window !== 'undefined' ? window : globalThis);
