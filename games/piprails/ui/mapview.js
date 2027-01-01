// Pip Rails UI, part 2: the map as SVG (districts, links, stops, lines, rings, the preview) and taps on it.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, MAP = R.MAP, D = R.DATA;   // MAP and D are filled in place by R.use
  function f(n) { return Math.round(n * 1000) / 1000; }
  var TINT = { A: '#e9dcc0', B: '#e9dcc0', C: '#e9dcc0', E: '#e9dcc0', P: '#f6eed8', R: '#eef3dc', T: '#f6eed8', S: '#eef3dc',
    H: '#f6eed8', N: '#f6eed8', J: '#eef3dc', I: '#f6eed8', K: '#fff1c2' };
  function dAt(c, r) { return c < 0 || r < 0 || c > D.W - 1 || r > D.H - 1 ? '.' : D.districts[r][c]; }
  function land(d) { return d !== '.' && d !== '='; }
  // The map's box in grid units: [x, y, w, h] (a 0.7 sea margin round the points).
  U.viewBox = function () { return [-0.7, -0.7, D.W + 0.4, D.H + 0.4]; };
  function hubBox(pad) { return 'x="' + f(D.hub.c0 - pad) + '" y="' + f(D.hub.r0 - pad) + '" width="' + f(1 + 2 * pad) + '" height="' + f(1 + 2 * pad) + '"'; }
  U.hubBox = hubBox;
  var STAIRC = { sa: '#e0a21b', sb: '#3f7fd0', sc: '#8a4fc6' };
  U.STAIRC = STAIRC;

  // Static layers, built once a map (cached by map id): bottom (land, guides, names), flys (badges), top (stops).
  var cache = {}, bottom = '', top = '', flys = '';
  function layers() {
    var k = R.MAP_ID;
    if (!cache[k]) cache[k] = build();
    bottom = cache[k].bottom; top = cache[k].top; flys = cache[k].flys;
  }
  // One stop's drawing (not the hub): a landmark in a white disc, a start ring, a shape.
  function stopArt(s) {
    if (s.mon >= 0) return '<circle cx="' + s.x + '" cy="' + s.y + '" r="0.36" fill="#fff" stroke="' + A.INK + '" stroke-width="' + (s.excl ? 0.09 : 0.05) + '"/>' + A.landmark(D.landmarks[s.mon].id, s.x, s.y, 0.56);
    return (s.start ? '<circle cx="' + s.x + '" cy="' + s.y + '" r="0.38" fill="#fff" stroke="' + A.LINE[s.start] + '" stroke-width="0.11"/>' : '') + A.shape(s.sym, s.x, s.y, 0.5, 0.05);
  }
  // The hub: its box, its picture and its name.
  function hubArt() {
    var L0 = D.look || {}, hb = 'x="' + f(D.hub.c0 - 0.38) + '" y="' + f(D.hub.r0 - 0.38) + '" width="1.76" height="1.76"', hn = D.names.K, hfs = Math.min(0.27, 1.65 / (hn.length * 0.55));
    return '<rect class="hub" ' + hb + ' rx="0.32" fill="' + (L0.hub ? '#fffdf6' : '#fff6d6') + '" stroke="' + A.INK + '" stroke-width="0.06"/>' +
      (D.look ? A.worldHub(D.world, D.hub.c, D.hub.r - 0.12, 0.9)
        : '<path d="M4.22 4.75V4.05l.1-.25l.1.25V4.75M4.58 4.75V4.05l.1-.25l.1.25V4.75" fill="#c9ced6" stroke="' + A.INK + '" stroke-width="0.03"/>') +
      '<text x="' + D.hub.c + '" y="' + f(D.hub.r0 + 1.12) + '" font-size="' + f(hfs) + '" text-anchor="middle" font-weight="700" fill="' + A.INK + '">' + U.esc(hn) + '</text>';
  }
  function build() {
    var L0 = D.look || {}, vb = U.viewBox(), W = D.W, H = D.H;
    // a B map is drawn at night (ui/art-night.js): every day colour deepened, light guides and names
    var NT = !!D.night, N = A.NIGHT, dk = function (x) { return NT ? A.night(x) : x; };
    var day = function (d) { return D.look ? (d === 'K' ? L0.hub : D.corners.indexOf(d) >= 0 ? L0.corner : L0.tint[d] || L0.land) : TINT[d]; };
    var tint = function (d) { return dk(day(d)); }, sea = dk(L0.sea || '#cfe8f3');
    var b = '<rect x="' + vb[0] + '" y="' + vb[1] + '" width="' + vb[2] + '" height="' + vb[3] + '" rx="0.35" fill="' + sea + '"/>', c, r, d;
    // a few waves on the sea
    b += '<g stroke="#ffffff" stroke-opacity=".6" stroke-width="0.05" fill="none" stroke-linecap="round"><path d="' +
      (D.look ? 'M-0.45 ' + f(H * 0.45) + 'q.2-.15.4 0t.4 0M' + f(W - 0.6) + ' 2.3q.2-.15.4 0t.4 0M' + f(W * 0.3) + ' ' + f(H - 0.35) + 'q.2-.15.4 0t.4 0'
        : 'M-0.4 6.2q.2-.15.4 0t.4 0M8.9 3.2q.2-.15.4 0t.4 0M2.4 9.5q.2-.15.4 0t.4 0M6.6 9.5q.2-.15.4 0t.4 0M8.8 2.3q.2-.15.4 0') + '"/></g>';
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
      d = dAt(c, r);
      if (d === '.') continue;
      b += d === '=' ? '<rect x="' + (c - 0.5) + '" y="' + (r - 0.5) + '" width="1.02" height="1.02" fill="' + (NT ? N.wall : '#e6f2f7') + '"/>'
        : '<rect x="' + (c - 0.5) + '" y="' + (r - 0.5) + '" width="1.02" height="1.02" fill="' + tint(d) + '"/>';
    }
    // Banner Realms: the Rimewall, ice blocks across the wall points
    if (D.rule === 'gates') {
      for (c = 0; c < W; c++) if (dAt(c, 2) === '=') b += '<rect class="wall" x="' + (c - 0.5) + '" y="1.72" width="1.02" height="0.56" fill="#d3e9f2" stroke="#8fb4c6" stroke-width="0.04"/><path d="M' + (c - 0.5) + ' 2H' + (c + 0.52) + 'M' + (c - 0.1) + ' 1.72V2M' + (c + 0.25) + ' 2V2.28" stroke="#8fb4c6" stroke-width="0.035"/>';
    }
    // Kite Coast (v1.238.0): each wind lane, a sky band along its row with a few gusts, a kite at each end in the margin
    if (D.lanes) D.lanes.forEach(function (lr) {
      b += '<g class="lane" data-lane="' + lr + '"><rect x="-0.5" y="' + f(lr - 0.21) + '" width="' + W + '" height="0.42" rx="0.21" fill="' + (NT ? A.night('#cfe9f7', 0.4) : '#cfe9f7') + '" opacity=".9"/>' +
        '<path d="M0.25 ' + f(lr - 0.07) + 'q.25-.12.5 0M' + f(W / 2 - 0.25) + ' ' + f(lr + 0.08) + 'q.25-.12.5 0M' + f(W - 2.2) + ' ' + f(lr - 0.07) + 'q.25-.12.5 0" stroke="#fff" stroke-opacity=".9" stroke-width="0.04" fill="none" stroke-linecap="round"/></g>' +
        A.windKite(-0.5, lr - 0.06, 0.44, '#f29a86') + A.windKite(W - 0.5, lr - 0.06, 0.44, '#5b84c4');
    });
    // district borders (yellow) and the coast (ink)
    var bd = '', co = '';
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
      d = dAt(c, r);
      if (!land(d)) continue;
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (v) {
        var e = dAt(c + v[0], r + v[1]);
        var x1 = c + (v[0] ? v[0] * 0.5 : -0.5), y1 = r + (v[1] ? v[1] * 0.5 : -0.5), x2 = c + (v[0] ? v[0] * 0.5 : 0.5), y2 = r + (v[1] ? v[1] * 0.5 : 0.5);
        var seg = 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2;
        if (e === '.') co += seg;
        else if (e !== d && e !== '=' && (v[0] > 0 || v[1] > 0) && !(e === 'K' && d === 'K')) bd += seg;
      });
    }
    b += '<path d="' + bd + '" stroke="#e2a72e" stroke-width="0.07" stroke-linecap="round" fill="none"/>';
    b += '<path d="' + co + '" stroke="' + (NT ? N.coast : A.INK) + '" stroke-width="0.035" stroke-linecap="round" fill="none" opacity=".55"/>';
    if (NT) b += A.nightDecor(W, H, function (c, r) { return land(dAt(c, r)) && dAt(c, r) !== 'K'; }, MAP.flys);
    // Sundered Shores: the strait, water across the barrier line (Freeport sits on it)
    if (D.barrier != null) {
      var y0 = D.barrier;
      b += '<rect class="strait" x="-0.7" y="' + f(y0 - 0.17) + '" width="' + f(W + 0.4) + '" height="0.34" fill="' + sea + '"/>' +
        '<path d="M-0.5 ' + f(y0 - 0.17) + 'H' + f(W - 0.5) + 'M-0.5 ' + f(y0 + 0.17) + 'H' + f(W - 0.5) + '" stroke="' + A.INK + '" stroke-width="0.035" opacity=".55"/>' +
        '<g stroke="#fff" stroke-opacity=".75" stroke-width="0.035" fill="none"><path d="M0.6 ' + f(y0) + 'q.12-.07 .24 0t.24 0M' + f(W - 2.2) + ' ' + f(y0) + 'q.12-.07 .24 0t.24 0"/></g>';
    }
    // district names, in a cell inside the district near its middle
    var names = '';
    Object.keys(D.names).forEach(function (Lt) {
      if (Lt === 'K') return;
      var pts = MAP.stops.filter(function (s) { return s.d === Lt; });
      if (!pts.length) return;
      var cx = pts.reduce(function (a, s) { return a + s.x; }, 0) / pts.length, cy = pts.reduce(function (a, s) { return a + s.y; }, 0) / pts.length;
      var best = null, bd2 = 1e9;
      for (var rr = -1; rr < H; rr++) for (var cc = -1; cc < W; cc++) {
        var inside = [[0, 0], [1, 0], [0, 1], [1, 1]].filter(function (q) { return dAt(cc + q[0], rr + q[1]) === Lt; }).length;
        if (inside < 2) continue;
        var dd = Math.pow(cc + 0.5 - cx, 2) + Math.pow(rr + 0.5 - cy, 2) - inside * 0.3;
        if (dd < bd2) { bd2 = dd; best = [cc + 0.5, rr + 0.5]; }
      }
      // a one-stop corner on a world map: its name in the sea margin just outside the corner
      if (D.look && pts.length === 1 && D.corners.indexOf(Lt) >= 0) best = [pts[0].x + (pts[0].x < W / 2 ? 0.55 : -0.55), pts[0].y < H / 2 ? -0.58 : H - 1 + 0.5];
      if (!best && pts.length === 1) best = [pts[0].x + (pts[0].x < W / 2 ? 0.62 : -0.62), pts[0].y + (pts[0].y < H / 2 ? 0.62 : -0.5)];
      var nm = D.names[Lt] === 'Negeri Sembilan' ? 'N. Sembilan' : D.names[Lt];
      if (best) names += '<text x="' + f(best[0]) + '" y="' + f(best[1] + 0.09) + '"' + (nm.length > 11 || (D.look && D.corners.indexOf(Lt) >= 0) ? ' font-size="0.21"' : '') + '>' + U.esc(nm) + '</text>';
    });
    // dotted links (the extra links have their own drawings)
    var li = '', ex = '';
    MAP.links.forEach(function (l) {
      var q = l.xy;
      if (!l.tag) { li += 'M' + q[0] + ' ' + q[1] + 'L' + q[2] + ' ' + q[3]; return; }
      var seg = 'x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '"', mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2;
      if (l.tag === 'bridge') ex += '<g class="bridge"><line ' + seg + ' stroke="#8a5a32" stroke-width="0.36" stroke-linecap="round"/><line ' + seg + ' stroke="#d7a86e" stroke-width="0.24" stroke-dasharray="0.06 0.06"/></g>';
      else if (l.tag === 'ferry') ex += '<g class="ferry"><line ' + seg + ' stroke="#2c7fb8" stroke-width="0.06" stroke-dasharray="0.18 0.12"/><path transform="translate(' + f(mx + 0.25) + ' ' + f(my) + ')" d="M-.22 0h.44l-.08 .12h-.28zM0 0v-.25l.16 .2z" fill="#fff" stroke="' + A.INK + '" stroke-width="0.04"/></g>';
    });
    // guides, extra links and gaps in one group: it fades while a card is active (CSS .act)
    b += '<g class="guides"><path d="' + li + '" stroke="' + (NT ? N.guide : '#8d8a7e') + '" stroke-width="0.045" stroke-dasharray="0.02 0.13" stroke-linecap="round" fill="none"/>' + ex;
    // gaps: a faint empty ring (no stop; the guides run through)
    MAP.gaps.forEach(function (g) { b += '<circle class="gap" cx="' + g[0] + '" cy="' + g[1] + '" r="0.16" fill="none" stroke="' + (NT ? N.gap : '#c9c2ab') + '" stroke-width="0.035"/>'; });
    b += '</g>';
    b += '<g class="dname" font-size="0.25" text-anchor="middle" fill="' + (NT ? N.name : '#6b6655') + '" font-weight="700" stroke="' + (NT ? N.nameEdge : '#fffdf6') + '" stroke-width="0.07" paint-order="stroke" stroke-linejoin="round">' + names + '</g>';
    // flyovers: a bridge badge (A.flyover), in the middle of a cell or on a gap. Drawn over the track, so a line
    // through it never hides it (the lines pass under the badge).
    var fl = '<g class="flys">';
    MAP.flys.forEach(function (x, n) { fl += A.flyover(x.x, x.y, 1).replace('class="fly-ic"', 'class="fly-ic" data-fly="' + n + '"'); });
    fl += '</g>';
    // stops (one group: it fades while a card is active; the reachable ones are drawn again on top, U.popHTML)
    var t = '<g class="stops">' + (NT ? '<rect ' + hubBox(0.5) + ' rx="0.45" fill="' + N.lamp + '" fill-opacity=".25"/>' : '') + hubArt();
    MAP.stops.forEach(function (s) { if (!s.hub) t += (NT ? A.lamp(s.x, s.y, 0.33) : '') + stopArt(s); });
    t += '</g>';
    return { bottom: b, top: t, flys: fl };
  }
  // Vale: the stairs, drawn under the lines; the open set full with its name, the others faint.
  function stairs(open) {
    var h = '';
    MAP.links.forEach(function (l) {
      if (!l.tag || l.tag.charAt(0) !== 's') return;
      var q = l.xy, on = l.tag === open, seg = 'x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '"';
      h += '<g class="stair' + (on ? ' open' : '') + '" data-set="' + l.tag + '" opacity="' + (on ? 1 : 0.35) + '"><line ' + seg + ' stroke="' + STAIRC[l.tag] + '" stroke-width="0.3" stroke-linecap="round"' + (on ? '' : ' stroke-dasharray="0.12 0.1"') + '/>' +
        '<line ' + seg + ' stroke="#fff" stroke-width="0.18" stroke-dasharray="0.05 0.1"/></g>';
    });
    // the set's name in the lake
    if (open) h += '<g class="stair-tag"><rect x="' + f(D.W / 2 - 1.05) + '" y="' + f(D.H / 2 - 0.42) + '" width="1.6" height="0.42" rx="0.21" fill="' + STAIRC[open] + '"/><text x="' + f(D.W / 2 - 0.25) + '" y="' + f(D.H / 2 - 0.12) + '" font-size="0.25" font-weight="700" text-anchor="middle" fill="#fff">' + R.STAIR_NAMES[open] + ' stairs</text></g>';
    return h;
  }

  // Score highlight (R.highlight): districts tinted under the lines; stops, counts and flyovers ringed over the map.
  function cellsOf(d) { var out = []; for (var r = 0; r < D.H; r++) for (var c = 0; c < D.W; c++) if (dAt(c, r) === d) out.push([c, r]); return out; }
  function hlUnder(hl) {
    var h = '';
    hl.districts.forEach(function (d) {
      var top = hl.top && hl.top.d === d;
      cellsOf(d).forEach(function (p) { h += '<rect class="hl-d" x="' + (p[0] - 0.5) + '" y="' + (p[1] - 0.5) + '" width="1.02" height="1.02" fill="' + (top ? '#ffc93c' : '#ffe48a') + '" opacity="' + (top ? '.75' : '.55') + '"/>'; });
    });
    return h;
  }
  function badge(x, y, txt) {
    return '<g class="hl-n"><circle cx="' + f(x + 0.3) + '" cy="' + f(y - 0.3) + '" r="0.21" fill="' + A.INK + '"/><text x="' + f(x + 0.3) + '" y="' + f(y - 0.22) + '" font-size="0.25" font-weight="700" text-anchor="middle" fill="#fff">' + txt + '</text></g>';
  }
  function hlOver(hl) {
    var h = '', ring = function (x, y, r) { return '<circle class="hl-s" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + A.INK + '" stroke-width="0.09"/>'; };
    if (hl.top) {
      var t = hl.top.stops.map(function (s) { return MAP.stops[s]; });
      t.forEach(function (s) { if (!s.hub) h += '<circle class="hl-t" cx="' + s.x + '" cy="' + s.y + '" r="0.43" fill="none" stroke="#c0392b" stroke-width="0.07" stroke-dasharray="0.12 0.08"/>'; });
      var lx = t.reduce(function (a, s) { return a + s.x; }, 0) / t.length, ly = t.reduce(function (a, s) { return a + s.y; }, 0) / t.length;
      h += '<g class="hl-top"><rect x="' + f(lx - 0.62) + '" y="' + f(ly - 0.2) + '" width="1.24" height="0.4" rx="0.2" fill="#c0392b"/><text x="' + f(lx) + '" y="' + f(ly + 0.09) + '" font-size="0.26" font-weight="700" text-anchor="middle" fill="#fff">' + hl.top.n + ' stops</text></g>';
    }
    hl.stops.forEach(function (x) {
      var s = MAP.stops[x.id];
      h += s.hub ? '<rect class="hl-s" ' + hubBox(0.5) + ' rx="0.4" fill="none" stroke="' + A.INK + '" stroke-width="0.09"/>' : ring(s.x, s.y, 0.46);
      if (x.n) h += badge(s.hub ? D.hub.c0 + 1.2 : s.x, s.hub ? D.hub.r0 - 0.2 : s.y, x.n);
    });
    hl.flys.forEach(function (x) { var fl = MAP.flys[x.id]; h += ring(fl.x, fl.y, 0.36) + badge(fl.x, fl.y, x.n === 2 ? '6' : '2'); });
    return h;
  }

  // Draw the map into svg for sheet S (may be null: the bare map). o: { moves, preview, color, hl, from }.
  // from (v1.336.0 pick from): the moves to one stop from 2 or more stops of the line; each source gets a pulsing
  // ring and a number chip (1, 2, ...), and a dashed guide to the stop asked.
  U.drawMap = function (svg, S, o) {
    o = o || {};
    layers();
    svg.setAttribute('viewBox', U.viewBox().join(' '));
    var dyn = '';
    if (D.rule === 'stairs') dyn += stairs(S ? S.open : o.open || null);
    var hl = o.hl;
    if (hl) dyn += hlUnder(hl);
    if (S) S.lines.forEach(function (L, i) {
      // a line from an earlier round draws at 80%; a highlight shows its lines full and dims the rest
      var col = A.LINE[S.order[i]], past = S.phase !== 'over' && i < S.round;
      var op = hl ? (hl.lines.indexOf(i) < 0 ? '.18' : '') : past ? '.8' : '';
      if (!L.length) return;
      dyn += '<g class="line' + (past ? ' past' : '') + '" data-line="' + i + '"' + (op ? ' opacity="' + op + '"' : '') + '>';
      L.forEach(function (id) {
        var l = MAP.links[id], p = l.xy;
        var seg = 'x1="' + p[0] + '" y1="' + p[1] + '" x2="' + p[2] + '" y2="' + p[3] + '"';
        if (l.flys.length) dyn += '<line ' + seg + ' stroke="#fff" stroke-width="0.3" stroke-linecap="round"/>';
        else if (D.night) dyn += '<line class="case" ' + seg + ' stroke="' + A.NIGHT.casing + '" stroke-width="0.25" stroke-linecap="round"/>';
        dyn += '<line class="seg" data-link="' + id + '" ' + seg + ' stroke="' + col + '" stroke-width="0.17" stroke-linecap="round"/>';
      });
      dyn += '</g>';
    });
    // a flyover used both ways: the later track hops over the other (a white gap and a soft shadow under it)
    var flyDots = '';
    if (S) {
      var byFly = {};
      S.lines.forEach(function (L, i) { L.forEach(function (id) { MAP.links[id].flys.forEach(function (n) { (byFly[n] = byFly[n] || []).push({ i: i, id: id }); }); }); });
      Object.keys(byFly).forEach(function (n) {
        // under the badge: a small dot per line that uses it, so a used flyover reads at a glance
        var fl0 = MAP.flys[n];
        byFly[n].forEach(function (u, k) { flyDots += '<circle class="fly-dot" cx="' + f(fl0.x + (k - (byFly[n].length - 1) / 2) * 0.17) + '" cy="' + f(fl0.y + 0.3) + '" r="0.075" fill="' + A.LINE[S.order[u.i]] + '" stroke="#fff" stroke-width="0.03"/>'; });
        if (byFly[n].length < 2) return;
        var top = byFly[n][byFly[n].length - 1], fl = MAP.flys[n], q = MAP.links[top.id].xy;
        var dx = q[2] - q[0], dy = q[3] - q[1], len = Math.hypot(dx, dy), ux = dx / len * 0.34, uy = dy / len * 0.34;
        var past = S.phase !== 'over' && top.i < S.round, op = hl ? (hl.lines.indexOf(top.i) < 0 ? '.18' : '') : past ? '.8' : '';
        var seg = function (ox, oy) { return 'x1="' + f(fl.x - ux + ox) + '" y1="' + f(fl.y - uy + oy) + '" x2="' + f(fl.x + ux + ox) + '" y2="' + f(fl.y + uy + oy) + '"'; };
        dyn += '<g class="hop" data-fly="' + n + '" data-link="' + top.id + '"' + (op ? ' opacity="' + op + '"' : '') + ' style="transform-box:fill-box;transform-origin:center">' +
          '<line ' + seg(0.03, 0.07) + ' stroke="' + A.INK + '" stroke-opacity=".3" stroke-width="0.3" stroke-linecap="round"/>' +
          '<line ' + seg(0, 0) + ' stroke="#fff" stroke-width="0.36" stroke-linecap="round"/>' +
          '<line ' + seg(0, 0) + ' stroke="' + A.LINE[S.order[top.i]] + '" stroke-width="0.17" stroke-linecap="round"/></g>';
      });
    }
    // the stops this card reaches: a glow ring (.ring), the stop drawn again a bit bigger (.pop, it pulses), and the
    // guide to it tinted in the line colour; the rest of the map fades (svg.act, css/map.css)
    var ring = '', via = '', col = o.color || A.INK, seen = {};
    (o.moves || []).forEach(function (m) {
      var q = MAP.links[m.link].xy;
      via += '<line class="via" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '" stroke="' + col + '" stroke-width="0.07" stroke-opacity=".6" stroke-linecap="round"/>';
      if (seen[m.to]) return; seen[m.to] = 1;
      var s = MAP.stops[m.to];
      ring += s.hub ? '<g class="pop hubpop"><rect class="ring" ' + hubBox(0.5) + ' rx="0.4" fill="' + col + '" fill-opacity=".16" stroke="' + col + '" stroke-width="0.09"/>' + hubArt() + '</g>'
        : '<g class="pop" data-stop="' + m.to + '"><circle class="glow" cx="' + s.x + '" cy="' + s.y + '" r="0.5" fill="' + col + '" fill-opacity=".2"/>' +
          '<circle class="ring" data-stop="' + m.to + '" cx="' + s.x + '" cy="' + s.y + '" r="0.42" fill="#fff" stroke="' + col + '" stroke-width="0.08"/>' + stopArt(s) + '</g>';
    });
    svg.classList.toggle('act', !!ring && !hl);
    svg.classList.toggle('night', !!D.night);
    var pv = '';
    if (o.preview) {
      var l = MAP.links[o.preview.link], z = MAP.stops[o.preview.to], q = l.xy;
      pv = '<g class="preview"><line x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '" stroke="' + col + '" stroke-width="0.13" stroke-dasharray="0.2 0.14" stroke-linecap="round"/>' +
        (z.hub ? '<rect ' + hubBox(0.55) + ' rx="0.42" fill="' + col + '" fill-opacity=".22" stroke="' + col + '" stroke-width="0.12"/>'
          : '<circle cx="' + z.x + '" cy="' + z.y + '" r="0.47" fill="' + col + '" fill-opacity=".25" stroke="' + col + '" stroke-width="0.12"/>') + '</g>';
      // a stretch over a flyover: a small 'Flyover' tag above it
      l.flys.forEach(function (n) {
        var fl = MAP.flys[n], ty = fl.y < 1 ? fl.y + 0.42 : fl.y - 0.42;
        pv += '<g class="fly-tag" data-fly="' + n + '"><rect x="' + f(fl.x - 0.55) + '" y="' + f(ty - 0.17) + '" width="1.1" height="0.34" rx="0.17" fill="' + A.FLYC + '" stroke="#fff" stroke-width="0.04"/>' +
          '<text x="' + f(fl.x) + '" y="' + f(ty + 0.08) + '" font-size="0.22" font-weight="700" text-anchor="middle" fill="#fff">Flyover</text></g>';
      });
    }
    // ends of the current line: a small dot
    var ends = '';
    if (S && S.phase === 'play') R.ends(S).forEach(function (e) { var s = MAP.stops[e]; if (!s.hub) ends += '<circle cx="' + s.x + '" cy="' + f(s.y - 0.42) + '" r="0.07" fill="' + col + '"/>'; });
    // a Simpang (v1.222.0): a yellow Y badge on each stop of the line the stretch may leave from
    var forks = '';
    (o.forks || []).forEach(function (id) {
      var s = MAP.stops[id], x = s.hub ? D.hub.c0 - 0.05 : s.x - 0.34, y = s.hub ? D.hub.r0 - 0.05 : s.y - 0.36;
      forks += '<g class="forkb" data-fork="' + id + '"><circle cx="' + f(x) + '" cy="' + f(y) + '" r="0.22" fill="#f2c94c" stroke="' + A.INK + '" stroke-width="0.05"/>' +
        '<text x="' + f(x) + '" y="' + f(y + 0.1) + '" font-size="0.3" font-weight="900" text-anchor="middle" fill="' + A.INK + '">Y</text></g>';
    });
    var from = '';
    (o.from || []).forEach(function (m, i) {
      var s = MAP.stops[m.from], q = MAP.links[m.link].xy, x = s.hub ? D.hub.c0 + 1 : s.x, y = s.hub ? D.hub.r0 : s.y;
      var cx = s.hub ? D.hub.c0 - 0.05 : s.x + 0.36, cy = s.hub ? D.hub.r0 - 0.05 : s.y - 0.38;
      from += '<line class="fromvia" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '" stroke="' + col + '" stroke-width="0.1" stroke-dasharray="0.18 0.12" stroke-linecap="round"/>';
      from += '<g class="srcpk" data-src="' + m.from + '" data-n="' + (i + 1) + '">' +
        (s.hub ? '<rect class="srcring" ' + hubBox(0.55) + ' rx="0.42" fill="none" stroke="#f2c94c" stroke-width="0.12"/>'
          : '<circle class="srcring" cx="' + f(x) + '" cy="' + f(y) + '" r="0.46" fill="' + col + '" fill-opacity=".12" stroke="#f2c94c" stroke-width="0.12"/>') +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="0.24" fill="' + A.INK + '" stroke="#fff" stroke-width="0.05"/>' +
        '<text x="' + f(cx) + '" y="' + f(cy + 0.1) + '" font-size="0.3" font-weight="900" text-anchor="middle" fill="#fff">' + (i + 1) + '</text></g>';
    });
    svg.classList.toggle('picking', !!from);
    svg.innerHTML = bottom + dyn + via + flys + flyDots + top + ring + pv + ends + forks + from + (hl ? hlOver(hl) : '');
  };

  // A tap on the map: the move whose target stop is nearest (within 0.62 of a grid step), else null.
  U.moveAt = function (svg, ev, moves) {
    if (!moves || !moves.length) return null;
    var pt = svg.createSVGPoint ? svg.createSVGPoint() : null, x, y;
    var m = svg.getScreenCTM && svg.getScreenCTM();
    if (pt && m) { pt.x = ev.clientX; pt.y = ev.clientY; var p = pt.matrixTransform(m.inverse()); x = p.x; y = p.y; }
    else return null;
    var best = null, bd = 0.62 * 0.62;
    moves.forEach(function (mv) {
      var s = MAP.stops[mv.to], dx = x - s.x, dy = y - s.y, d2;
      if (s.hub) { dx = Math.max(0, Math.abs(dx) - 0.9); dy = Math.max(0, Math.abs(dy) - 0.9); }
      d2 = dx * dx + dy * dy;
      // two ways to the same stop (a Simpang): the one whose link passes nearer the tap
      if (best && best.to === mv.to && d2 === bd) {
        var fa = MAP.stops[mv.from], fb = MAP.stops[best.from];
        if (Math.hypot(x - fa.x, y - fa.y) < Math.hypot(x - fb.x, y - fb.y)) best = mv;
        return;
      }
      if (d2 < bd) { bd = d2; best = mv; }
    });
    return best;
  };
  // A tap near one of the stops ids (pick from): that stop id, else null. The same reach and hub box as moveAt.
  U.stopAt = function (svg, ev, ids) {
    var m = svg.getScreenCTM && svg.getScreenCTM(), pt = svg.createSVGPoint ? svg.createSVGPoint() : null;
    if (!m || !pt || !ids || !ids.length) return null;
    pt.x = ev.clientX; pt.y = ev.clientY;
    var p = pt.matrixTransform(m.inverse()), best = null, bd = 0.62 * 0.62;
    ids.forEach(function (id) {
      var s = MAP.stops[id], dx = p.x - s.x, dy = p.y - s.y;
      if (s.hub) { dx = Math.max(0, Math.abs(dx) - 0.9); dy = Math.max(0, Math.abs(dy) - 0.9); }
      if (dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = id; }
    });
    return best;
  };
  // The animated draw of the newest segment (Effects on, no reduced motion).
  U.animateLast = function (svg, lid) {
    if (!window.FX || !FX.on() || FX.reduced()) return;
    var el = svg.querySelector('.seg[data-link="' + lid + '"]');
    if (!el || !el.animate) return;
    var q = MAP.links[lid].xy, len = Math.hypot(q[0] - q[2], q[1] - q[3]);
    el.style.strokeDasharray = len; el.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out' });
    // the stretch just made a flyover crossing: a short pop of the hop, once (when it is placed)
    var hop = svg.querySelector('.hop[data-link="' + lid + '"]');
    if (hop && hop.animate) hop.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 420, delay: 200, easing: 'ease-out' });
  };
})(typeof window !== 'undefined' ? window : globalThis);
