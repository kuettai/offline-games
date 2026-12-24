// Bug Path UI, board part 2 of 4: the world backgrounds (Desk, Garden, Kitchen, Attic, Garage, Roof), tunnels,
// route tags, fork arrows and the dark layer.
(function () {
  'use strict';
  var priv = window.BugPathBoard;   // names shared between the board parts (CODE-STRUCTURE.md)
  var brd = priv.st;
  var BP = priv.BP, C = priv.C, NC = priv.NC, NR = priv.NR, P = priv.P, TAU = priv.TAU, UI = priv.UI,
      reduced = priv.reduced, rnd = priv.rnd;
  function clampIn() { return priv.clampIn.apply(this, arguments); }   // in a later part
  function drawPlace() { return priv.drawPlace.apply(this, arguments); }   // in a later part
  priv.TBOSS = TBOSS; priv.background = background; priv.darkLayer = darkLayer; priv.doorMarks = doorMarks;
  priv.ends = ends; priv.forkArrows = forkArrows; priv.rainNow = rainNow; priv.tagBox = tagBox; priv.zones2 = zones2;
  // ---- the Desk background (World 1), from offline-apps-design/bug-path-2/maps: wood, a paper sheet
  // turned a little, pencil scribbles, an eraser and a pencil, the pencil-hatched road with a dark edge
  // (border 6.4:1 against the paper), a 10% grid, IN and the store. Painted once per map and size into an
  // offscreen canvas; each frame draws that one image.
  var DESK = { wood: '#c9a676', grain: '#7d5a33', paper: '#fbfaf3', fill: '#d6cfbd', edge: '#4e4a40', dash: '#6e685a' };
  var bgc = null, bgKey = '';
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function ends(p) { var st = p.seg[0].a, en = p.seg[p.seg.length - 1].b; return [P(clampIn(st[0], NC())), P(clampIn(st[1], NR())), P(clampIn(en[0], NC())), P(clampIn(en[1], NR()))]; }
  var GARDEN = { fill: '#b8976f', edge: '#5b4128', dash: '#f1e6d2' };
  var KITCHEN = { fill: '#cdd4de', edge: '#3e4c60', dash: '#6c7a8e' };
  var ATTIC = { fill: '#efe6cf', edge: '#2e2216', dash: '#7a6448' };
  // World 5 (v1.105.0, design worlds-5-6 section 7): concrete, slab seams, faint oil stains, a pegboard band on top;
  // a painted lane road with a dark edge (9.2:1 on the concrete); black oil blots with a sheen on the oil squares.
  var GARAGE = { ground: '#dcdbd6', seam: '#bdbcb5', fill: '#c8cbc4', edge: '#34322d', dash: '#6e685a' };
  // World 6 (v1.106.0, design worlds-5-6 section 7): slate tiles, half-staggered, low detail; a gutter channel along
  // row 12; rain squares a blue wash with a dashed edge and short slanted streaks (moving streaks are drawn per frame).
  var ROOF = { ground: '#a9b4ba', seam: '#8d999f', fill: '#d9d0bf', edge: '#232c33', dash: '#6c7178' };
  function MAPS_ROW() { return BP.MAPS[UI.s.map].gutter; }
  function rainRects(g, z) {
    (UI.s.rain || BP.MAPS[UI.s.map].rain || []).forEach(function (q, n) { drawPlace(g, 'rain', q[0] * z, q[1] * z, z, { w: q[2], h: q[3], n: n }); });   // v1.140.2 the shared drawer
  }
  // moving rain: about 12 streaks a zone (60 at most), none under reduced motion
  function rainNow() {
    var Rr = UI.s.rain || BP.MAPS[UI.s.map].rain; UI.rainDrawn = 0; if (!Rr || reduced()) return;
    var z = UI.tile, n = 0; UI.ctx.strokeStyle = 'rgba(30,80,150,.5)'; UI.ctx.lineWidth = 1.2; UI.ctx.beginPath();
    Rr.forEach(function (q, zi) { for (var i = 0; i < 12 && n < 60; i++, n++) { var ph = (UI.T * 1.6 + rnd(i + zi * 13)) % 1, x = (q[0] + rnd(i * 7 + zi) * q[2]) * z, y = (q[1] + ph * q[3]) * z; UI.ctx.moveTo(x, y); UI.ctx.lineTo(x - z * 0.07, y + z * 0.22); } });
    UI.ctx.stroke(); UI.rainDrawn = n;
  }
  // v1.144.0 trees v2 (design bug-path-2/trees-v2): the short-lived zones the new boxes make, drawn over the road and
  // under the bugs, fading as they end. Puddle / Rain Pool: the Garden puddle drawer; Crumble: sugar crumbs; Ink Trail /
  // Fire Trail / Oil Can: the ink and oil drawers; Splinter: a grey shard; Flash: a pale light; Aftershock: a dashed ring.
  function zones2(rm) {
    var s = UI.s, g = UI.ctx, z = UI.tile, n = 0; UI.zonesDrawn = 0;
    var fade = function (t, life) { return Math.max(0.15, Math.min(1, t / Math.min(0.6, life || 0.6))); };
    (s.pools || []).forEach(function (P) {
      g.save(); g.globalAlpha = fade(P.t, P.life) * (P.wet ? 0.75 : 0.9);
      if (P.wet) drawPlace(g, 'water', (P.x - 0.5) * z, (P.y - 0.5) * z, z, { n: n++ });
      else { g.fillStyle = '#f4ead2'; g.strokeStyle = '#8a6a3a'; g.lineWidth = 1; for (var i = 0; i < 7; i++) { var a = i * 2.39, r = z * (0.12 + 0.05 * (i % 3)); g.beginPath(); g.rect(P.x * z + Math.cos(a) * r - 2, P.y * z + Math.sin(a) * r - 2, 4, 4); g.fill(); g.stroke(); } }
      g.restore(); UI.zonesDrawn++;
    });
    var sqs = function (O, kd) { Object.keys(O || {}).forEach(function (k) { var a = k.split(','); g.save(); g.globalAlpha = fade(O[k], 0.6) * 0.8; drawPlace(g, kd, +a[0] * z, +a[1] * z, z, { n: n++ }); g.restore(); UI.zonesDrawn++; }); };
    sqs(s.tmpInk, 'ink'); sqs(s.tmpOil, 'oil');
    (s.canOil || []).forEach(function (k) { var a = k.split(','); drawPlace(g, 'oil', +a[0] * z, +a[1] * z, z, { n: n++ }); UI.zonesDrawn++; });
    (s.splinters || []).forEach(function (Z) { g.save(); g.translate(Z.x * z, Z.y * z); g.rotate(0.6); g.fillStyle = '#9b8f7a'; g.strokeStyle = '#3d3528'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-z * 0.16, 0); g.lineTo(z * 0.16, -z * 0.04); g.lineTo(z * 0.1, z * 0.05); g.closePath(); g.fill(); g.stroke(); g.restore(); UI.zonesDrawn++; });
    (s.flashes || []).forEach(function (F) { g.save(); g.globalAlpha = 0.22 * fade(F.t, 0.6); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(F.p[0] * z, F.p[1] * z, F.r * z, 0, Math.PI * 2); g.fill(); g.restore(); UI.zonesDrawn++; });
    (s.after || []).forEach(function (A) { g.save(); g.strokeStyle = 'rgba(90,60,30,.6)'; g.lineWidth = 2; if (!rm) g.setLineDash([4, 4]); g.beginPath(); g.arc(A.p[0] * z, A.p[1] * z, A.r * z * (rm ? 1 : 0.6 + 0.4 * (1 - A.t)), 0, Math.PI * 2); g.stroke(); g.restore(); UI.zonesDrawn++; });
  }
  function oilSquares(g, z) {
    Object.keys(UI.s.oil || {}).forEach(function (k, n) { var a = k.split(','); drawPlace(g, 'oil', +a[0] * z, +a[1] * z, z, { n: n }); });   // v1.140.2 the shared drawer
  }   // edge darker than the mock's #4a3824: 3:1 against the darkest planks
  function cobweb(g, x, y, sx, sy, sz) {
    g.save(); g.translate(x, y); g.scale(sx, sy); g.strokeStyle = 'rgba(250,250,245,.75)'; g.lineWidth = 1;
    var n = 5, i, an;
    for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * sz, Math.sin(an) * sz); g.stroke(); }
    for (var rr = sz * 0.25; rr < sz; rr += sz * 0.22) { g.beginPath(); for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; var r2 = rr * (i % 2 ? 0.92 : 1); g.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); } g.stroke(); }
    g.restore();
  }
  function chev(g, x, y, sz, dx, dy) {
    g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-sz, -sz * 0.5); g.lineTo(0, sz * 0.5); g.lineTo(sz, -sz * 0.5); g.stroke(); g.restore();
  }
  function kitchenSplits(g, z) {
    Object.keys(UI.s.split).forEach(function (key) {                        // split squares: a pale green glaze and a thin cross
      var a = key.split(','), x = +a[0] * z, y = +a[1] * z;
      g.fillStyle = 'rgba(150,190,120,.22)'; g.fillRect(x, y, z, z);
      g.strokeStyle = 'rgba(120,110,92,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + z / 2, y + 2); g.lineTo(x + z / 2, y + z - 2); g.moveTo(x + 2, y + z / 2); g.lineTo(x + z - 2, y + z / 2); g.stroke();
    });
    Object.keys(UI.s.laneQ).forEach(function (key) {                       // the short cut: light lane quarters, dashed edges, chevrons
      var a = key.split(','), c = +a[0], r = +a[1], q = +a[2], qx = c + (q & 1 ? 0.5 : 0), qy = r + (q & 2 ? 0.5 : 0);
      g.fillStyle = '#e3e8ee'; g.fillRect(qx * z, qy * z, z / 2, z / 2);
      g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath();
      [[0, -1, qx, qy, qx + 0.5, qy], [0, 1, qx, qy + 0.5, qx + 0.5, qy + 0.5], [-1, 0, qx, qy, qx, qy + 0.5], [1, 0, qx + 0.5, qy, qx + 0.5, qy + 0.5]].forEach(function (e) {
        var nx = qx + 0.25 + e[0] * 0.5, ny = qy + 0.25 + e[1] * 0.5, nc = Math.floor(nx), nr = Math.floor(ny), nq = (nx - nc >= 0.5 ? 1 : 0) + (ny - nr >= 0.5 ? 2 : 0);
        if (UI.s.laneQ[nc + ',' + nr + ',' + nq] || UI.s.pathTiles[nc + ',' + nr]) return;
        g.moveTo(e[2] * z, e[3] * z); g.lineTo(e[4] * z, e[5] * z);
      });
      g.stroke(); g.setLineDash([]);
    });
    UI.s.lanes.forEach(function (li) {
      var L = UI.s.paths[li];
      L.seg.forEach(function (sg) {
        for (var d = 0.5; d < sg.l; d += 1) {
          var px = sg.a[0] + (sg.b[0] - sg.a[0]) * d / sg.l, py = sg.a[1] + (sg.b[1] - sg.a[1]) * d / sg.l;
          if (UI.s.split[Math.floor(px) + ',' + Math.floor(py)]) chev(g, px * z, py * z, z * 0.12, sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]);
        }
      });
    });
  }
  function puddles(g, z) {
    Object.keys(UI.s.water).forEach(function (key) { var a = key.split(','); drawPlace(g, 'water', +a[0] * z, +a[1] * z, z, { c: +a[0], r: +a[1] }); });
  }
  // part: undefined = the whole board; 'base' / 'top' = the Attic's planks / its road and grid (the dark goes between).
  // v1.165.0 themed squares (design bug-path-2/backgrounds/tiles): only build squares get the grid; stage 5 has its own look.
  function TBOSS() { var w = BP.worldOf(UI.s.map); return BP.WORLDS[w.id - 1].stages[4] === UI.s.map; }
  function TBLK(c, r) { var k = c + ',' + r; return !!((UI.s.water && UI.s.water[k]) || (UI.s.gutter && UI.s.gutter[k] && !UI.s.pathTiles[k])); }
  function tEach(f) { for (var c = 0; c < NC(); c++) for (var r = 0; r < NR(); r++) f(c, r); }
  function gardenBase(g, W, H, R) { // mown stripes
    var b = TBOSS(); g.fillStyle = b ? '#c9d9a4' : '#cfe1ad'; g.fillRect(0, 0, W, H); var z = UI.tile;
    for (var c = 0; c < NC(); c += 2) { g.fillStyle = 'rgba(255,255,255,' + (b ? 0.08 : 0.16) + ')'; g.fillRect(c * z, 0, z, H); }
    g.strokeStyle = '#6f9a4a'; g.lineWidth = 1; g.lineCap = 'round';
    for (var i = 0; i < NC() * NR() * 2; i++) { var x = R() * W, y = R() * H; g.globalAlpha = 0.16 + R() * 0.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 2, y - 2 - R() * 2); g.stroke(); }
    g.globalAlpha = 1;
  }
  function kitchenBase(g, W, H, R, z) { // glazed tiles
    var b = TBOSS(), A = b ? '#f6e6e2' : '#f3efe6', B2 = b ? '#fbf3f0' : '#f8f6f0';
    tEach(function (c, r) { var x = c * z, y = r * z; g.fillStyle = (c + r) % 2 ? A : B2; g.fillRect(x, y, z, z);
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 2, y + 2, z - 4, 1.2); g.fillRect(x + 2, y + 2, 1.2, z - 4);
      g.fillStyle = 'rgba(90,80,60,.07)'; g.fillRect(x + 2, y + z - 3.5, z - 4, 1.5); g.fillRect(x + z - 3.5, y + 2, 1.5, z - 4); });
  }
  function atticBase(g, W, H, R, z) { // 2 planks a square, nails
    var b = TBOSS(), T = b ? ['#b39b7b', '#ad9474', '#b8a181'] : ['#c9b292', '#c3ab89', '#ccb796'], pw = z / 2;
    for (var p = 0; p * pw < W; p++) { g.fillStyle = T[(p * 7) % 3]; g.fillRect(p * pw, 0, pw, H); g.fillStyle = 'rgba(90,66,40,.22)'; g.fillRect(p * pw, 0, 1, H);
      for (var r = (p % 2); r < NR(); r += 2) { g.fillStyle = 'rgba(90,66,40,.32)'; g.fillRect(p * pw, r * z, pw, 1); g.fillStyle = 'rgba(80,60,40,.35)'; g.fillRect(p * pw + pw / 2 - 1, r * z + 3, 2, 2); } }
    g.strokeStyle = '#7a5c3a'; g.lineWidth = 1; for (var y = 3; y < H; y += 7 + R() * 9) { g.globalAlpha = 0.06; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + R() * 3); g.stroke(); }
    g.globalAlpha = 1; for (var d = 0; d < NC() * NR(); d++) { g.fillStyle = 'rgba(255,255,255,' + (0.12 + R() * 0.15) + ')'; g.fillRect(R() * W, R() * H, 1.2, 1.2); }
    cobweb(g, 0, 0, 1, 1, z * 1.1); cobweb(g, W, 0, -1, 1, z * 0.9); if (b) cobweb(g, 0, H, 1, -1, z * 1.3); cobweb(g, W, H, -1, -1, z * 1.2);
  }
  function garageBase(g, W, H, R, z) { // a slab a square; no dark stains (they read as oil)
    tEach(function (c, r) { var v = R() - 0.5; g.fillStyle = '#dcdbd6'; g.fillRect(c * z, r * z, z, z); g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * 0.22 + ')' : 'rgba(0,0,0,' + (-v) * 0.07 + ')'; g.fillRect(c * z, r * z, z, z); });
    for (var i = 0; i < NC() * NR() * 10; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(60,58,52,.12)'; g.fillRect(R() * W, R() * H, 1, 1); }
    g.strokeStyle = GARAGE.seam; g.lineWidth = 1.5; g.beginPath(); for (var c = 2; c < NC(); c += 2) { g.moveTo(c * z, 0); g.lineTo(c * z, H); } for (var r = 2; r < NR(); r += 2) { g.moveTo(0, r * z); g.lineTo(W, r * z); } g.stroke();
    g.fillStyle = '#cbb991'; g.fillRect(0, 0, W, z * 0.42); g.fillStyle = 'rgba(60,45,20,.35)';
    for (var px = z * 0.25; px < W; px += z * 0.36) for (var py = z * 0.12; py < z * 0.4; py += z * 0.18) { g.beginPath(); g.arc(px, py, Math.max(1, z * 0.03), 0, 7); g.fill(); }
  }
  function roofBase(g, W, H, R, z) { // 2 slate rows a square; Storm: wet, no streaks
    var b = TBOSS(), hz = z / 2; g.fillStyle = b ? '#97a3aa' : ROOF.ground; g.fillRect(0, 0, W, H);
    for (var rr = 0; rr * hz < H; rr++) for (var cc = -1; cc * hz < W; cc++) { var x = (cc + (rr % 2) * 0.5) * hz, y = rr * hz; g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'; g.fillRect(x + 0.5, y, hz - 1, hz - 1);
      g.fillStyle = 'rgba(30,40,46,.16)'; g.fillRect(x + 0.5, y + hz - 2, hz - 1, 1.5); g.fillStyle = 'rgba(30,40,46,.12)'; g.fillRect(x, y, 1, hz); }
    var gr = MAPS_ROW(); if (gr != null) { var y0 = gr * z; // the gutter (no tower)
      g.fillStyle = '#7d878d'; g.fillRect(0, y0 + z * 0.12, W, z * 0.76); g.fillStyle = '#5c666c'; g.fillRect(0, y0 + z * 0.4, W, z * 0.42);
      g.strokeStyle = '#2f383e'; g.lineWidth = 2; g.strokeRect(0, y0 + z * 0.12, W, z * 0.76); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y0 + z * 0.24); g.lineTo(W, y0 + z * 0.24); g.stroke();
      g.fillStyle = '#2f383e'; for (var bx = z * 0.75; bx < W; bx += z * 1.5) g.fillRect(bx - 1.5, y0 + z * 0.12, 3, z * 0.76);
      g.fillStyle = '#5c666c'; g.beginPath(); g.arc(W - z * 0.5, y0 + z * 0.6, z * 0.16, 0, 7); g.fill(); g.strokeStyle = '#2f383e'; g.stroke(); }
  }
  // the road texture, under its dark edge
  function tRoad(g, z, t, wid, R) {
    var b = TBOSS(), k, a;
    function side(c, r, f) { if (!t[c + ',' + (r - 1)]) f(0, -1); if (!t[c + ',' + (r + 1)]) f(0, 1); if (!t[(c - 1) + ',' + r]) f(-1, 0); if (!t[(c + 1) + ',' + r]) f(1, 0); }
    function line(c, r, dx, dy, ins, col, w, dash) { var x = c * z, y = r * z, X0, Y0, X1, Y1;
      if (dy) { Y0 = Y1 = y + (dy < 0 ? ins : z - ins); X0 = x; X1 = x + z; } else { X0 = X1 = x + (dx < 0 ? ins : z - ins); Y0 = y; Y1 = y + z; }
      g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1, Y1); g.stroke(); g.setLineDash([]); }
    for (k in t) { a = k.split(','); var c = +a[0], r = +a[1], x = c * z, y = r * z, hor = t[(c - 1) + ',' + r] || t[(c + 1) + ',' + r], ver = t[c + ',' + (r - 1)] || t[c + ',' + (r + 1)];
      if (wid === 1) { // paper strip
        g.fillStyle = b ? 'rgba(179,32,30,.05)' : 'rgba(120,96,50,.06)'; g.fillRect(x, y, z, z);
        g.strokeStyle = 'rgba(110,90,50,.12)'; g.lineWidth = 1; for (var f2 = 0; f2 < 3; f2++) { var fx = x + R() * z, fy = y + R() * z; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 4, fy + (R() - 0.5) * 2); g.stroke(); }
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 3.5, b ? 'rgba(179,32,30,.4)' : 'rgba(60,60,60,.28)', 1); });
      } else if (wid === 2) { // dirt, pale edge pebbles
        g.fillStyle = b ? 'rgba(70,45,20,.14)' : 'rgba(0,0,0,0)'; g.fillRect(x, y, z, z);
        for (var s2 = 0; s2 < 4; s2++) { g.fillStyle = 'rgba(80,56,30,.22)'; g.fillRect(x + R() * z, y + R() * z, 1.6, 1.6); }
        side(c, r, function (dx, dy) { var u = (0.3 + R() * 0.4) * z, px = dx ? x + (dx < 0 ? 4 : z - 4) : x + u, py = dy ? y + (dy < 0 ? 4 : z - 4) : y + u;
          g.fillStyle = '#cfc3ad'; g.beginPath(); g.ellipse(px, py, 2, 1.4, R() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(px - 1, py - 1, 1, 1); });
      } else if (wid === 3) { // runner
        g.strokeStyle = 'rgba(62,76,96,.035)'; g.lineWidth = 1; g.beginPath(); for (var w2 = 4; w2 < z; w2 += 6) { if (hor) { g.moveTo(x, y + w2); g.lineTo(x + z, y + w2); } else { g.moveTo(x + w2, y); g.lineTo(x + w2, y + z); } } g.stroke();
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, b ? 'rgba(170,70,60,.55)' : 'rgba(62,76,96,.45)', 1.5); });
      } else if (wid === 4) { // rug
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, b ? 'rgba(110,60,90,.55)' : 'rgba(150,90,80,.55)', 2.5); line(c, r, dx, dy, 8, 'rgba(150,90,80,.25)', 1); });
        g.strokeStyle = 'rgba(150,90,80,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + z / 2, y + z * 0.3); g.lineTo(x + z * 0.7, y + z / 2); g.lineTo(x + z / 2, y + z * 0.7); g.lineTo(x + z * 0.3, y + z / 2); g.closePath(); g.stroke();
      } else if (wid === 5) { // lane line (boss: hazard)
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, 'rgba(217,165,52,.75)', 2); if (b) line(c, r, dx, dy, 4, 'rgba(90,87,79,.75)', 2, [5, 5]); });
      } else if (wid === 6) { // crawl boards
        g.strokeStyle = 'rgba(90,70,40,.22)'; g.lineWidth = 1; g.beginPath();
        if (hor && !ver) for (var q = z / 4; q < z; q += z / 4) { g.moveTo(x + q, y + 2); g.lineTo(x + q, y + z - 2); }
        else if (ver && !hor) for (q = z / 4; q < z; q += z / 4) { g.moveTo(x + 2, y + q); g.lineTo(x + z - 2, y + q); }
        g.stroke();
      }
    }
  }
  // the grid: only round build squares, in the world's own joint colour; road and blocked squares get none.
  function tGrid(g, W, H, z, wid) {
    var t = UI.s.pathTiles, b = TBOSS();
    var col = { 1: b ? 'rgba(179,32,30,.16)' : 'rgba(60,110,170,.18)', 2: 'rgba(60,90,30,.16)', 3: 'rgba(150,140,120,.5)', 4: 'rgba(40,28,14,.2)', 5: 'rgba(60,58,52,.16)', 6: 'rgba(30,40,46,.22)' }[wid];
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath();
    tEach(function (c, r) { if (t[c + ',' + r] || TBLK(c, r)) return; g.rect(c * z + 0.5, r * z + 0.5, z - 1, z - 1); }); g.stroke();
    if (wid === 1) { g.strokeStyle = b ? 'rgba(179,32,30,.07)' : 'rgba(60,110,170,.08)'; g.beginPath(); // graph paper: 2 fine lines a square
      tEach(function (c, r) { if (t[c + ',' + r]) return; var x = c * z, y = r * z; g.moveTo(x + z / 3, y); g.lineTo(x + z / 3, y + z); g.moveTo(x + 2 * z / 3, y); g.lineTo(x + 2 * z / 3, y + z); g.moveTo(x, y + z / 3); g.lineTo(x + z, y + z / 3); g.moveTo(x, y + 2 * z / 3); g.lineTo(x + z, y + 2 * z / 3); }); g.stroke(); }
  }
  function deskArt(g, W, H, part) {
    var R = rng(131 * UI.s.map + 977), z = UI.tile, t = UI.s.pathTiles, k, a, x, y, wid = BP.worldOf(UI.s.map).id, gard = wid === 2, kit = wid === 3, att = wid === 4, gar = wid === 5, roof = wid === 6;
    var RD = gard ? GARDEN : kit ? KITCHEN : att ? ATTIC : gar ? GARAGE : roof ? ROOF : DESK;
    if (part === 'base') { atticBase(g, W, H, R, z); return; }
    if (part === 'top') { /* the road and grid only */ } else
    if (gard) gardenBase(g, W, H, R); else if (kit) kitchenBase(g, W, H, R, z); else if (gar) garageBase(g, W, H, R, z); else if (roof) roofBase(g, W, H, R, z); else {
    g.fillStyle = DESK.wood; g.fillRect(0, 0, W, H);
    g.strokeStyle = DESK.grain; g.lineWidth = 1;
    var free = [];
    for (y = 4; y < H; y += 5 + R() * 6) {
      g.globalAlpha = 0.10 + R() * 0.12; g.beginPath(); var ph = R() * 6, amp = 1 + R() * 2.5;
      for (x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / 40 + ph) * amp);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.save(); g.translate(W / 2, H / 2); g.rotate([-0.018, 0.014, -0.012][UI.s.map - 1] || -0.018);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-W / 2 + z * 0.3 + 3, -H / 2 + z * 0.28 + 4, W - z * 0.6, H - z * 0.5);
    g.fillStyle = DESK.paper; g.fillRect(-W / 2 + z * 0.3, -H / 2 + z * 0.28, W - z * 0.6, H - z * 0.5);
    g.strokeStyle = 'rgba(179,32,30,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-W / 2 + z * 0.85, -H / 2 + z * 0.28); g.lineTo(-W / 2 + z * 0.85, H / 2 - z * 0.22); g.stroke();
    g.restore();
    // pencil marks on free paper: 3 scribbles, an x and a doodle ring, on squares off the road
    for (var c = 1; c < NC() - 1; c++) for (var r = 1; r < NR() - 1; r++) if (!t[c + ',' + r]) free.push([c, r]);
    g.strokeStyle = 'rgba(60,60,60,.22)'; g.lineWidth = 1.2; g.lineCap = 'round';
    for (var m = 0; m < 5 && free.length; m++) {
      var q = free.splice(Math.floor(R() * free.length), 1)[0]; x = (q[0] + 0.2) * z; y = (q[1] + 0.5) * z;
      g.beginPath();
      if (m < 3) for (var i = 0; i < 7; i++) g.lineTo(x + i * z * 0.09, y + (i % 2 ? -1 : 1) * z * 0.07);
      else if (m === 3) { g.moveTo(x + z * 0.1, y - z * 0.2); g.lineTo(x + z * 0.5, y + z * 0.2); g.moveTo(x + z * 0.5, y - z * 0.2); g.lineTo(x + z * 0.1, y + z * 0.2); }
      else g.arc(x + z * 0.3, y, z * 0.16, 0.3, 5.6);
      g.stroke();
    }
    // an eraser on the wood corner, a pencil along the bottom edge
    g.save(); g.translate(W - z * 0.32, H - z * 0.2); g.rotate(-0.5);
    g.fillStyle = '#e7a7a0'; g.fillRect(-z * 0.45, -z * 0.13, z * 0.6, z * 0.26); g.fillStyle = '#5a7fb0'; g.fillRect(z * 0.15, -z * 0.13, z * 0.3, z * 0.26); g.restore();
    g.save(); g.translate(z * 0.4, H - z * 0.1); g.rotate(-0.04);
    g.fillStyle = '#e8c34a'; g.fillRect(0, -z * 0.07, z * 2.2, z * 0.14); g.fillStyle = '#e9d2a8'; g.beginPath(); g.moveTo(z * 2.2, -z * 0.07); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.2, z * 0.07); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.moveTo(z * 2.38, -z * 0.02); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.38, z * 0.02); g.fill(); g.restore();
    }
    // the road: fill, a light pencil hatch (Desk) or soil specks (Garden), a dark edge where road meets ground, the dashed centre line
    g.fillStyle = RD.fill;
    for (k in t) { a = k.split(','); g.fillRect(+a[0] * z, +a[1] * z, z, z); }
    tRoad(g, z, t, wid, R);
    g.strokeStyle = RD.edge; g.lineWidth = 2; g.lineCap = 'square'; g.beginPath();
    for (k in t) {
      a = k.split(','); var cc = +a[0], rr = +a[1], X = cc * z, Y = rr * z;
      if (!t[cc + ',' + (rr - 1)] && rr > 0) { g.moveTo(X, Y); g.lineTo(X + z, Y); }
      if (!t[cc + ',' + (rr + 1)] && rr < NR() - 1) { g.moveTo(X, Y + z); g.lineTo(X + z, Y + z); }
      if (!t[(cc - 1) + ',' + rr] && cc > 0) { g.moveTo(X, Y); g.lineTo(X, Y + z); }
      if (!t[(cc + 1) + ',' + rr] && cc < NC() - 1) { g.moveTo(X + z, Y); g.lineTo(X + z, Y + z); }
    }
    g.stroke(); g.lineCap = 'round';
    if (gard) puddles(g, z);
    if (gar) oilSquares(g, z);
    if (roof) rainRects(g, z);
    if (kit || att) kitchenSplits(g, z);
    g.strokeStyle = RD.dash; g.lineWidth = 1.5; g.setLineDash([4, 6]);
    UI.s.paths.forEach(function (p) { if (p.air) return; g.beginPath(); p.seg.forEach(function (sg, i) { if (!i || sg.tun || (p.seg[i - 1] && p.seg[i - 1].tun)) g.moveTo(P(sg.a[0]), P(sg.a[1])); if (!sg.tun) g.lineTo(P(sg.b[0]), P(sg.b[1])); }); g.stroke(); });
    tunnelArt(g, z);
    g.setLineDash([]);
    tGrid(g, W, H, z, wid);
    // IN in a little box; the store, a red house. Route-graph maps: gate letters (A, B) in blue tags, and with 2 stores
    // green tags with the store letter (X, Y); a ring where one gate's road splits.
    if (UI.s.routes) { routeTags(g, z); return; }
    UI.s.paths.forEach(function (p) {
      if (p.air) return;
      var e = ends(p), qq = z * 0.3;
      g.fillStyle = C.card; g.fillRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4); g.strokeStyle = C.fg; g.lineWidth = 1.5; g.strokeRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4);
      g.fillStyle = C.fg; g.font = '700 ' + Math.round(z * 0.26) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IN', e[0], e[1] + 1);
      g.fillStyle = C.spot; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      g.moveTo(e[2] - qq, e[3] + qq * 0.85); g.lineTo(e[2] - qq, e[3] - qq * 0.15); g.lineTo(e[2], e[3] - qq); g.lineTo(e[2] + qq, e[3] - qq * 0.15); g.lineTo(e[2] + qq, e[3] + qq * 0.85); g.closePath();
      g.stroke(); g.fill();
    });
  }
  function tagBox(g, x, y, z, txt, col) {
    var w = z * 0.62; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillRect(x - w / 2, y - w / 2, w, w); g.strokeRect(x - w / 2, y - w / 2, w, w);
    g.fillStyle = '#fff'; g.font = '700 ' + Math.round(z * 0.4) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1);
  }
  // Routes v2: a tunnel's 2 holes (the same colour and number, an arrow in or out) and the hose or dotted pipe between;
  // a bridge's planks across its second pass. Colour is never the only sign: number + arrow + the joining line.
  var TUN = { hose: '#2f8f4e', drain: '#2f6fa8', flue: '#c0582b' };
  function tunnelArt(g, z) {
    var m = BP.MAPS[UI.s.map];
    (m.tunnels || []).forEach(function (t, n) {
      var col = TUN[t.look] || '#555', ax = P(t.a[0] + 0.5), ay = P(t.a[1] + 0.5), bx = P(t.b[0] + 0.5), by = P(t.b[1] + 0.5);
      g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by);
      if (t.look === 'hose') { g.strokeStyle = '#1f5e33'; g.lineWidth = z * 0.26; g.stroke(); g.strokeStyle = '#3fae63'; g.lineWidth = z * 0.17; g.stroke(); }
      else { g.strokeStyle = col; g.globalAlpha = 0.8; g.lineWidth = 2.5; g.setLineDash([2, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      [[ax, ay, 1], [bx, by, 0]].forEach(function (h) { drawPlace(g, 'hole', h[0] - z / 2, h[1] - z / 2, z, { col: col, n: n + 1, into: h[2] }); });
    });
    (m.bridges || []).forEach(function (q) {
      var p = UI.s.paths[0], h = p.hide && p.hide[p.hide.length - 1], vert = 1;
      if (h) { var a = BP.posAt(p, h[0]), b = BP.posAt(p, h[1]); vert = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 1 : 0; }   // planks run across the pass below
      drawPlace(g, 'bridge', q[0] * z, q[1] * z, z, { vert: vert });
    });
  }
  // Routes v2 door switch: the gate that is shut this wave (or the next one, between waves) gets a grey cover and a red bar.
  function doorMarks() {
    var R = UI.s.routes, gates = [], z = UI.tile, w = UI.s.running ? UI.s.wave : UI.s.wave + 1, g = UI.ctx;
    R.forEach(function (r) { if (gates.indexOf(r.gate) < 0) gates.push(r.gate); }); gates.sort();
    var open = gates[(w - 1) % gates.length], done = {};
    UI.s.paths.forEach(function (p, i) {
      var r = R[i]; if (!r || r.gate === open || done[r.gate]) return; done[r.gate] = 1;
      var e = ends(p); drawPlace(g, 'gate', e[0] - z / 2, e[1] - z / 2, z, { txt: r.gate, shut: 1 });   // the tag again, under its cover
    });
  }
  function routeTags(g, z) {
    var R = UI.s.routes, exits = {}, done = {};
    R.forEach(function (r) { exits[r.exit] = 1; });
    var many = Object.keys(exits).length > 1, qq = z * 0.3;
    UI.s.paths.forEach(function (p, i) {
      var r = R[i]; if (!r) return; var e = ends(p);
      if (!done['g' + r.gate]) { done['g' + r.gate] = 1; tagBox(g, e[0], e[1], z, r.gate, '#24548a'); }
      if (done['x' + r.exit]) return; done['x' + r.exit] = 1;
      if (many) { tagBox(g, e[2], e[3], z, r.exit, '#1d6b3c'); return; }
      g.fillStyle = C.spot; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      g.moveTo(e[2] - qq, e[3] + qq * 0.85); g.lineTo(e[2] - qq, e[3] - qq * 0.15); g.lineTo(e[2], e[3] - qq); g.lineTo(e[2] + qq, e[3] - qq * 0.15); g.lineTo(e[2] + qq, e[3] + qq * 0.85); g.closePath();
      g.stroke(); g.fill();
    });
    forks().forEach(function (q) { g.strokeStyle = C.fg; g.lineWidth = 2; g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(P(q[0]), P(q[1]), z * 0.36, 0, TAU); g.fill(); g.stroke(); });
  }
  // Where 2 routes from one gate part: the last point they share (shortcut: worked out by walking both, 0.25 a step).
  function forks() {
    var R = UI.s.routes, out = [], seen = {};
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      if (R[i].gate !== R[j].gate || R[i].exit === R[j].exit) continue;
      var a = UI.s.paths[i], b = UI.s.paths[j], d = 0, last = null;
      while (d <= Math.min(a.len, b.len)) { var pa = BP.posAt(a, d), pb = BP.posAt(b, d); if (BP.dist(pa, pb) > 0.01) break; last = pa; d += 0.25; }
      if (last) { var key = last[0].toFixed(2) + ',' + last[1].toFixed(2); if (!seen[key]) { seen[key] = 1; out.push(last); } }
    }
    return out;
  }
  UI.forks = forks;
  // v1.106.0 the live arrow in each fork ring: it points down the branch the NEXT bug from that gate takes there
  // (the nearest bug of that gate before the ring, else the next one in the queue).
  var forkCache = null, forkKey = '';
  function forkArrows() {
    if (forkKey !== bgKey) { forkCache = forksD(); forkKey = bgKey; }
    UI.arrows = [];
    forkCache.forEach(function (f) {
      var best = null, bd = -1;
      UI.s.bugs.forEach(function (b) { var r = UI.s.routes[b.path]; if (r && r.gate === f.gate && b.d < f.d && b.d > bd) { bd = b.d; best = b.path; } });
      if (best == null) for (var i = 0; i < UI.s.queue.length; i++) { var r2 = UI.s.routes[UI.s.queue[i].path]; if (r2 && r2.gate === f.gate) { best = UI.s.queue[i].path; break; } }
      if (best == null) return;
      var p0 = BP.posAt(UI.s.paths[best], f.d), p1 = BP.posAt(UI.s.paths[best], f.d + 0.7), a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), x = P(p0[0]), y = P(p0[1]), z = UI.tile;
      UI.ctx.save(); UI.ctx.translate(x, y); UI.ctx.rotate(a); UI.ctx.fillStyle = C.fg; UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.28, 0); UI.ctx.lineTo(z * 0.02, -z * 0.17); UI.ctx.lineTo(z * 0.02, z * 0.17); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.restore();
      UI.arrows.push(UI.s.routes[best].exit);
    });
  }
  function forksD() {
    var R = UI.s.routes, out = [], seen = {};
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      if (R[i].gate !== R[j].gate || R[i].exit === R[j].exit) continue;
      var a = UI.s.paths[i], b = UI.s.paths[j], d = 0, last = -1;
      while (d <= Math.min(a.len, b.len)) { if (BP.dist(BP.posAt(a, d), BP.posAt(b, d)) > 0.01) break; last = d; d += 0.25; }
      var key = R[i].gate + ':' + last; if (last >= 0 && !seen[key]) { seen[key] = 1; out.push({ gate: R[i].gate, d: last }); }
    }
    return out;
  }
  brd.topc = null; var darkc = null, darkKey = '';
  function layer(c, W, H) { c = c || document.createElement('canvas'); c.width = Math.round(W * UI.dpr); c.height = Math.round(H * UI.dpr); var g = c.getContext('2d'); g.setTransform(UI.dpr, 0, 0, UI.dpr, 0, 0); return [c, g]; }
  function background(W, H) {
    var key = UI.s.map + ':' + UI.tile + ':' + UI.dpr + ':' + NC();
    if (key !== bgKey) {
      var L = layer(bgc, W, H); bgc = L[0];
      if (UI.s.dark) { deskArt(L[1], W, H, 'base'); var T2 = layer(brd.topc, W, H); brd.topc = T2[0]; deskArt(T2[1], W, H, 'top'); }
      else deskArt(L[1], W, H);
      bgKey = key; UI.bgDraws++; darkKey = '';
    }
    return bgc;
  }
  // The Attic's dark: one layer at 36%, holes cut round each Lamp's light, a warm pool on top. Painted again
  // only when the Lamps change (built, sold, upgraded) or the board size does; each frame draws the image.
  function darkLayer(W, H) {
    var ls = UI.s.towers.filter(function (t) { return t.k === 'lamp' || (t.k === 'mirror' && UI.s.mods.mirLit); });
    var key = bgKey + '|' + ls.map(function (t) { var p = BP.towerPos(t); return p[0] + ',' + p[1] + ',' + (t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit); }).join(';');
    if (key === darkKey) return darkc;
    var L = layer(darkc, W, H), g = L[1]; darkc = L[0];
    g.fillStyle = 'rgba(38,26,14,.36)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.15, cx, cy, r0);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.85, 'rgba(0,0,0,.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    g.globalCompositeOperation = 'source-over';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.1, cx, cy, r0);
      rg.addColorStop(0, 'rgba(255,204,120,.34)'); rg.addColorStop(1, 'rgba(255,204,120,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    darkKey = key; UI.darkDraws++;
    return darkc;
  }

  priv.DESK = DESK; priv.TUN = TUN;
})();
