// Pip Burrow drawing: the pencil first-person view, the map, Pip dice faces, our own foe doodles, the compass.
// Rough.js (js/vendor) on a 2D canvas with fixed seeds, so one room always looks the same. Light only.
(function (root) {
  'use strict';
  var B = root.Burrow;
  var INK = '#111111', PAPER = '#f8f8f6', LINE = '#bdbdb6', PENCIL = '#24548a', SPOT = '#b3201e', MUTED = '#4a4a47', GOLD = '#a87a12';
  var S = [1, 0.62, 0.38, 0.235, 0.145];   // size of the frame at each depth
  function R(cv) { return root.rough.canvas(cv); }
  function O(seed, x) { var b = { stroke: INK, strokeWidth: 1.5, roughness: 1.1, bowing: 0.8, seed: seed }; for (var k in x) b[k] = x[k]; return b; }
  function frame(W, H, k) { var s = S[k], w = W * s, h = H * s; return { l: W / 2 - w / 2, r: W / 2 + w / 2, t: H * 0.47 - h / 2, b: H * 0.47 + h / 2, s: s }; }
  // A canvas of w x h CSS px at the screen's pixel ratio (at most 2).
  function size(cv, w, h) {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g;
  }
  function off(w, h) { var cv = document.createElement('canvas'); var g = size(cv, w, h); return { cv: cv, g: g, w: w, h: h }; }

  // Cells along the facing line, stopping at a wall, a shut door or a living foe.
  function cellsAhead(s, c, face) {
    var out = [c], key = s.F[s.fl].key;
    for (var k = 0; k < 3; k++) {
      var v = B.door(s, c, face); if (!(v === 1 || v === 3 || (v === 2 && key))) break;
      c = B.nb(c, face); out.push(c); if (B.living(s, c)) break;
    }
    return out;
  }
  function doorShape(rc, B2, kind, seed) {
    var w = (B2.r - B2.l) * 0.36, h = (B2.b - B2.t) * 0.7, x = (B2.l + B2.r) / 2 - w / 2, y = B2.b - h;
    rc.path('M' + x + ' ' + (y + h) + ' L' + x + ' ' + (y + w / 2) + ' Q' + (x + w / 2) + ' ' + (y - w * 0.1) + ' ' + (x + w) + ' ' + (y + w / 2) + ' L' + (x + w) + ' ' + (y + h),
      O(seed, { fill: kind === 'lock' ? '#e3cf9a' : '#e6e0d2', fillStyle: 'solid', strokeWidth: 1.6, stroke: kind === 'lock' ? GOLD : INK }));
    if (kind === 'lock') { rc.circle(x + w / 2, y + h * 0.58, Math.max(4, w * 0.16), O(seed + 1, { fill: INK, fillStyle: 'solid' })); rc.line(x + w / 2, y + h * 0.6, x + w / 2, y + h * 0.72, O(seed + 2, { strokeWidth: 2.4 })); }
    if (kind === 'flap') for (var i = 1; i < 4; i++) rc.line(x + 3, y + h * i / 4 + w * 0.1, x + w - 3, y + h * i / 4 + w * 0.1, O(seed + 3 + i, { strokeWidth: 0.9, stroke: MUTED }));
  }
  // The first-person view of room c facing `face`, into canvas cv (W x H CSS px). opt.foe: this room's foe stands here.
  function view(cv, s, c, face, W, H, opt) {
    opt = opt || {};
    var g = cv.getContext('2d'), rc = R(cv), f = B.fl(s), key = s.F[s.fl].key;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    if (f.rooms[c].kind === 'dark') { darkView(g, rc, W, H, c); return; }
    var cells = cellsAhead(s, c, face), L = (face + 3) % 4, Rt = (face + 1) % 4, n = cells.length;
    for (var k = n - 1; k >= 0; k--) {
      var A = frame(W, H, k), B2 = frame(W, H, k + 1), cc = cells[k], sd = 100 + cc * 13 + face * 3 + s.fl * 701;
      if (k === n - 1) {
        var v = B.door(s, cc, face), openv = v === 1 || v === 3 || (v === 2 && key);
        if (k === 3 && openv) {
          rc.rectangle(B2.l, B2.t, B2.r - B2.l, B2.b - B2.t, O(sd, { fill: MUTED, fillStyle: 'hachure', hachureGap: 2.6, fillWeight: 0.6, strokeWidth: 1 }));
        } else if (openv) {
          // a living foe stops the line: its room's far side is an open doorway in the hatch
          rc.rectangle(B2.l, B2.t, B2.r - B2.l, B2.b - B2.t, O(sd, { fill: MUTED, fillStyle: 'hachure', hachureGap: 3.2, fillWeight: 0.6, strokeWidth: 1 }));
        } else {
          rc.rectangle(B2.l, B2.t, B2.r - B2.l, B2.b - B2.t, O(sd, { fill: PAPER, fillStyle: 'solid' }));
          bricks(rc, B2, sd);
          if (v === 2) doorShape(rc, B2, 'lock', sd + 7);
          if (v === 4) doorShape(rc, B2, 'flap', sd + 7);
        }
        var kind = f.rooms[cc].kind;
        if (kind === 'ladder' || kind === 'exit') ladder(rc, A, B2, sd + 9, kind);
      }
      side(rc, s, cc, L, A, B2, true, sd + 20, key);
      side(rc, s, cc, Rt, A, B2, false, sd + 40, key);
      if (!B.door(s, cc, L)) { rc.line(A.l, A.b, B2.l, B2.b, O(sd + 60, { strokeWidth: 1.2 })); rc.line(A.l, A.t, B2.l, B2.t, O(sd + 62, { strokeWidth: 1.2 })); }
      if (!B.door(s, cc, Rt)) { rc.line(A.r, A.b, B2.r, B2.b, O(sd + 61, { strokeWidth: 1.2 })); rc.line(A.r, A.t, B2.r, B2.t, O(sd + 63, { strokeWidth: 1.2 })); }
      if (k > 0) rc.line(A.l, A.b, A.r, A.b, O(sd + 64, { stroke: LINE, strokeWidth: 1 }));
      if (k === 0 && f.rooms[cc].kind === 'turn') cog(rc, A, B2, sd + 70);
      if (k >= 1) things(g, rc, s, cc, A, B2, sd + 80);
    }
    if (opt.foe) { var A0 = frame(W, H, 0), B0 = frame(W, H, 1); foe(g, rc, opt.foe, W / 2, B0.b + (A0.b - B0.b) * 0.3, (B0.r - B0.l) * 0.8, 700); }
  }
  function bricks(rc, B2, sd) {
    var w = B2.r - B2.l, h = B2.b - B2.t;
    for (var i = 0; i < 5; i++) { var x = B2.l + w * ((i * 0.37 + 0.11) % 0.8 + 0.08), y = B2.t + h * (0.15 + 0.17 * i); rc.line(x, y, x + w * 0.12, y, O(sd + 200 + i, { stroke: LINE, strokeWidth: 1 })); }
  }
  function side(rc, s, cc, d, A, B2, left, sd, key) {
    var v = B.door(s, cc, d), x0 = left ? A.l : A.r, x1 = left ? B2.l : B2.r;
    if (v === 0 || v === 4) {
      rc.polygon([[x0, A.t], [x1, B2.t], [x1, B2.b], [x0, A.b]], O(sd, { fill: '#d8d8d2', fillStyle: 'hachure', hachureGap: 7, hachureAngle: left ? 60 : -60, fillWeight: 0.7, strokeWidth: 1.5 }));
      if (v === 4) { var m = (x0 + x1) / 2, t = (A.t + B2.t) / 2 + (A.b - A.t) * 0.3, b = (A.b + B2.b) / 2; rc.line(m, t, m, b, O(sd + 2, { strokeWidth: 1.2, stroke: MUTED })); }
    } else {
      rc.rectangle(Math.min(x0, x1), B2.t, Math.abs(x1 - x0), B2.b - B2.t, O(sd, { fill: v === 2 && !key ? '#efe2bf' : PAPER, fillStyle: 'solid', strokeWidth: 1.4, stroke: v === 2 ? GOLD : INK }));
      rc.line(x0, A.t, x0, A.b, O(sd + 1, { strokeWidth: 1.6 })); rc.line(x1, B2.t, x1, B2.b, O(sd + 3, { strokeWidth: 1.3 }));
      rc.line(x0, A.b, x1, B2.b, O(sd + 4, { stroke: LINE, strokeWidth: 1 }));
      if (v === 2 && !key) { var m2 = (x0 + x1) / 2; rc.line(m2, B2.t + (B2.b - B2.t) * 0.3, m2, B2.b, O(sd + 2, { strokeWidth: 1.2, stroke: GOLD })); }
    }
  }
  function ladder(rc, A, B2, sd, kind) {
    var w = (B2.r - B2.l) * 0.28, x = (B2.l + B2.r) / 2 - w / 2, t = B2.t + (B2.b - B2.t) * 0.15, b = A.b - (A.b - B2.b) * 0.35;
    if (kind === 'exit') { var r = (B2.r - B2.l) * 0.5; rc.circle((B2.l + B2.r) / 2, B2.b - r * 0.5, r, O(sd, { fill: '#f3e6b4', fillStyle: 'hachure', hachureGap: 3, strokeWidth: 1.8 })); return; }
    rc.line(x, t, x, b, O(sd, { strokeWidth: 2 })); rc.line(x + w, t, x + w, b, O(sd + 1, { strokeWidth: 2 }));
    for (var i = 1; i < 6; i++) { var y = t + (b - t) * i / 6; rc.line(x, y, x + w, y, O(sd + 2 + i, { strokeWidth: 1.4 })); }
  }
  function cog(rc, A, B2, sd) {   // the turning room: a cog drawn on the floor
    var cx = (A.l + A.r) / 2, cy = (A.b + B2.b) / 2 + (A.b - B2.b) * 0.1, rx = (A.r - A.l) * 0.18, ry = (A.b - B2.b) * 0.22;
    rc.ellipse(cx, cy, rx * 2, ry * 2, O(sd, { stroke: MUTED, strokeWidth: 1.4 }));
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; rc.line(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cx + Math.cos(a) * rx * 1.3, cy + Math.sin(a) * ry * 1.3, O(sd + 1 + i, { stroke: MUTED, strokeWidth: 2 })); }
  }
  function things(g, rc, s, cc, A, B2, sd) {
    var f = B.fl(s), R0 = f.rooms[cc], done = s.F[s.fl].done[cc], cx = (A.l + A.r) / 2, y = (A.b + B2.b) / 2 + 2, u = (A.r - A.l + B2.r - B2.l) / 2;
    if ((R0.kind === 'chest' || R0.kind === 'key' || R0.kind === 'scrap') && !done) chest(rc, cx, y, u * 0.32, sd, R0.kind === 'key');
    if (R0.kind === 'dice' && !done) { var d = u * 0.16; die(g, cx - d * 1.1, y - d, d, 5, { rot: -0.2 }); die(g, cx + d * 0.1, y - d * 0.9, d, 2, { rot: 0.3 }); }
    if (R0.kind === 'stall') stall(rc, cx, y, u * 0.5, sd);
    if (R0.foe && B.living(s, cc)) foe(g, rc, R0.foe, cx, y, u * 0.55, sd);
  }
  function chest(rc, cx, y, w, sd, key) {
    var h = w * 0.62;
    rc.rectangle(cx - w / 2, y - h, w, h, O(sd, { fill: '#e2c98f', fillStyle: 'solid' }));
    rc.path('M' + (cx - w / 2) + ' ' + (y - h) + ' Q' + cx + ' ' + (y - h * 1.6) + ' ' + (cx + w / 2) + ' ' + (y - h), O(sd + 1, { fill: '#e2c98f', fillStyle: 'solid' }));
    rc.line(cx - w / 2, y - h * 0.55, cx + w / 2, y - h * 0.55, O(sd + 2));
    rc.rectangle(cx - w * 0.07, y - h * 0.7, w * 0.14, h * 0.28, O(sd + 3, { fill: key ? GOLD : INK, fillStyle: 'solid' }));
  }
  function stall(rc, cx, y, w, sd) {   // the Mole's stall: a little counter with a striped awning
    var h = w * 0.5;
    rc.rectangle(cx - w / 2, y - h, w, h, O(sd, { fill: '#e6dcc7', fillStyle: 'solid' }));
    rc.polygon([[cx - w * 0.6, y - h * 1.6], [cx + w * 0.6, y - h * 1.6], [cx + w / 2, y - h * 1.15], [cx - w / 2, y - h * 1.15]], O(sd + 1, { fill: '#c9d6e6', fillStyle: 'hachure', hachureGap: 4 }));
    rc.line(cx - w / 2, y - h * 1.15, cx - w / 2, y - h, O(sd + 2)); rc.line(cx + w / 2, y - h * 1.15, cx + w / 2, y - h, O(sd + 3));
    rc.circle(cx, y - h * 0.5, w * 0.16, O(sd + 4, { fill: '#8a7a6a', fillStyle: 'solid' }));
  }
  // Our own foes, drawn in a 100 x 100 box with the feet at (50, 92), placed at (cx, y) with width w.
  var FOE = {
    grub: function (rc, sd) {
      for (var i = 0; i < 5; i++) rc.ellipse(18 + i * 15, 78 - (i === 4 ? 14 : 0), 26, 24, O(sd + i, { fill: i === 4 ? PAPER : '#cfd9b8', fillStyle: i === 4 ? 'solid' : 'hachure', hachureGap: 4 }));
      rc.circle(80, 60, 5, O(sd + 9, { fill: INK, fillStyle: 'solid' })); rc.line(78, 52, 72, 40, O(sd + 10)); rc.line(84, 52, 88, 40, O(sd + 11));
    },
    cap: function (rc, sd) {
      rc.rectangle(38, 52, 24, 40, O(sd, { fill: PAPER, fillStyle: 'solid' }));
      rc.path('M10 56 Q14 14 50 12 Q86 14 90 56 Z', O(sd + 1, { fill: '#e7a79b', fillStyle: 'hachure', hachureGap: 4 }));
      [[30, 34], [56, 26], [72, 44]].forEach(function (p, i) { rc.circle(p[0], p[1], 10, O(sd + 2 + i, { fill: PAPER, fillStyle: 'solid' })); });
      rc.circle(44, 68, 4, O(sd + 6, { fill: INK, fillStyle: 'solid' })); rc.circle(56, 68, 4, O(sd + 7, { fill: INK, fillStyle: 'solid' }));
    },
    moth: function (rc, sd) {
      rc.path('M50 50 Q22 14 6 30 Q8 56 50 58', O(sd, { fill: '#d6cbe6', fillStyle: 'hachure', hachureGap: 4 }));
      rc.path('M50 50 Q78 14 94 30 Q92 56 50 58', O(sd + 1, { fill: '#d6cbe6', fillStyle: 'hachure', hachureGap: 4, hachureAngle: 120 }));
      rc.circle(26, 36, 10, O(sd + 2)); rc.circle(74, 36, 10, O(sd + 3));
      rc.ellipse(50, 62, 14, 34, O(sd + 4, { fill: PAPER, fillStyle: 'solid' }));
      rc.line(47, 46, 40, 34, O(sd + 5)); rc.line(53, 46, 60, 34, O(sd + 6));
      rc.circle(46, 52, 3, O(sd + 7, { fill: INK, fillStyle: 'solid' })); rc.circle(54, 52, 3, O(sd + 8, { fill: INK, fillStyle: 'solid' }));
    },
    crab: function (rc, sd) {
      rc.ellipse(50, 70, 60, 34, O(sd, { fill: '#e9b48a', fillStyle: 'hachure', hachureGap: 4 }));
      rc.circle(14, 46, 20, O(sd + 1, { fill: PAPER, fillStyle: 'solid' })); rc.circle(86, 46, 20, O(sd + 2, { fill: PAPER, fillStyle: 'solid' }));
      rc.line(22, 60, 16, 54, O(sd + 3)); rc.line(78, 60, 84, 54, O(sd + 4));
      rc.line(42, 54, 40, 44, O(sd + 5)); rc.line(58, 54, 60, 44, O(sd + 6));
      rc.circle(40, 42, 6, O(sd + 7, { fill: INK, fillStyle: 'solid' })); rc.circle(60, 42, 6, O(sd + 8, { fill: INK, fillStyle: 'solid' }));
      [26, 34, 66, 74].forEach(function (x, i) { rc.line(x, 82, x + (x < 50 ? -6 : 6), 92, O(sd + 9 + i)); });
    },
    gloom: function (rc, sd) {
      rc.path('M8 92 Q0 50 20 34 Q24 8 50 10 Q76 8 80 34 Q100 50 92 92 Q80 84 70 92 Q60 84 50 92 Q40 84 30 92 Q20 84 8 92 Z', O(sd, { fill: '#8f8f8a', fillStyle: 'cross-hatch', hachureGap: 4, strokeWidth: 2 }));
      rc.ellipse(36, 44, 18, 14, O(sd + 1, { fill: '#f3e6b4', fillStyle: 'solid' })); rc.ellipse(64, 44, 18, 14, O(sd + 2, { fill: '#f3e6b4', fillStyle: 'solid' }));
      rc.circle(37, 45, 5, O(sd + 3, { fill: INK, fillStyle: 'solid' })); rc.circle(63, 45, 5, O(sd + 4, { fill: INK, fillStyle: 'solid' }));
      rc.path('M38 64 Q50 58 62 64', O(sd + 5, { strokeWidth: 2 }));
    }
  };
  function foe(g, rc, id, cx, y, w, sd) {
    if (!FOE[id]) return;
    var s = w / 100; g.save(); g.translate(cx - 50 * s, y - 92 * s); g.scale(s, s); FOE[id](rc, sd); g.restore();
  }
  function darkView(g, rc, W, H, c) {
    g.fillStyle = '#2a2a28'; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 26; i++) rc.line(-20 + i * W / 18, 0, -80 + i * W / 18, H, { stroke: '#3c3c39', strokeWidth: 6, roughness: 2, seed: 900 + i + c });
    if (c % 3 === 0) { rc.ellipse(W * 0.42, H * 0.5, 10, 6, { stroke: '#f3e6b4', fill: '#f3e6b4', fillStyle: 'solid', seed: 950 }); rc.ellipse(W * 0.52, H * 0.5, 10, 6, { stroke: '#f3e6b4', fill: '#f3e6b4', fillStyle: 'solid', seed: 951 }); }
  }
  // A Pip die face: paper, an ink frame, round ink pips on a 3 x 3 grid.
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function die(g, x, y, d, v, opt) {
    opt = opt || {}; var r = d * 0.17;
    g.save(); g.translate(x + d / 2, y + d / 2); if (opt.rot) g.rotate(opt.rot); g.translate(-d / 2, -d / 2);
    rr(g, 0, 2, d, d, r); g.fillStyle = INK; g.fill();
    rr(g, 0, 0, d, d, r); g.fillStyle = opt.fill || PAPER; g.fill(); g.lineWidth = Math.max(1.5, d / 26); g.strokeStyle = INK; g.stroke();
    var p = d * 0.1, cell = (d - 2 * p) / 3;
    (PIPS[v] || []).forEach(function (i) { g.beginPath(); g.arc(p + cell * (i % 3 + 0.5), p + cell * ((i / 3 | 0) + 0.5), cell * 0.36, 0, 7); g.fillStyle = INK; g.fill(); });
    g.restore();
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---------- the map ----------
  // st: { fi: floor, at, face, cursor, here: draw Pip }. Paper squares; seen rooms inked; known sides inked; your marks
  // in pencil blue. Map scraps ink rooms in faintly (walls only).
  function map(cv, s, fi, sizePx, st) {
    st = st || {};
    var g = cv.getContext('2d'), rc = R(cv), F = s.F[fi], f = B.make(s.code).floors[fi], W = B.W, cs = sizePx / W, i, d, c;
    g.fillStyle = PAPER; g.fillRect(0, 0, sizePx, sizePx);
    g.strokeStyle = '#dcdcd5'; g.lineWidth = 1;
    for (i = 0; i <= W * 2; i++) { g.beginPath(); g.moveTo(i * cs / 2, 0); g.lineTo(i * cs / 2, sizePx); g.moveTo(0, i * cs / 2); g.lineTo(sizePx, i * cs / 2); g.stroke(); }
    for (c = 0; c < B.N; c++) {
      var x = (c % W) * cs, y = (c / W | 0) * cs, R0 = f.rooms[c], seen = F.seen[c];
      if (!seen && !F.map[c]) continue;
      g.globalAlpha = seen ? 1 : 0.55;
      g.fillStyle = seen && R0.kind === 'dark' ? '#d3d3cc' : '#fffef8'; g.fillRect(x + 1, y + 1, cs - 2, cs - 2);
      g.globalAlpha = 1;
      if (seen) contents(g, s, fi, R0, c, x, y, cs, F);
      if (seen && R0.kind === 'spin' && !F.notes[c]) txt(g, '?', x + cs / 2, y + cs / 2, cs * 0.5, PENCIL);
    }
    // sides: each edge once (from the room above or left), plus the outer frame
    for (c = 0; c < B.N; c++) for (d = 0; d < 4; d++) {
      var n = B.nb(c, d); if (n >= 0 && n < c) continue;
      var x0 = (c % W) * cs, y0 = (c / W | 0) * cs;
      var a = [[x0, y0, x0 + cs, y0], [x0 + cs, y0, x0 + cs, y0 + cs], [x0, y0 + cs, x0 + cs, y0 + cs], [x0, y0, x0, y0 + cs]][d];
      var v = n < 0 ? null : B.sideShown(s, fi, c, d);
      if (v === 0) rc.line(a[0], a[1], a[2], a[3], O(c * 4 + d + fi * 300, { strokeWidth: 2, roughness: 0.7 }));
      else if (v === 2) rc.line(a[0], a[1], a[2], a[3], O(c * 4 + d, { strokeWidth: 3.4, roughness: 0.4, stroke: GOLD }));
      else if (v === 3 || v === 4) {   // a flap: a thin line and an arrow the way it opens
        g.strokeStyle = MUTED; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.stroke(); g.setLineDash([]);
        var from = v === 3 ? c : n, dd = v === 3 ? d : B.opp(d);
        arrow(g, (from % W + 0.5) * cs + B.DX[dd] * cs * 0.5, ((from / W | 0) + 0.5) * cs + B.DY[dd] * cs * 0.5, dd, cs * 0.3, MUTED);
      }
      if (n >= 0 && (F.walls[c] >> d & 1)) { g.strokeStyle = PENCIL; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0] + 2 * (d % 2 === 0), a[1] + 2 * (d % 2)); g.lineTo(a[2] - 2 * (d % 2 === 0), a[3] - 2 * (d % 2)); g.stroke(); }
    }
    for (c = 0; c < B.N; c++) if (F.notes[c]) txt(g, F.notes[c] === 'X' ? '\u2715' : '?', (c % W + 0.72) * cs, ((c / W | 0) + 0.3) * cs, cs * 0.46, PENCIL);
    if (st.here) {
      var px = (s.at % W + 0.5) * cs, py = ((s.at / W | 0) + 0.5) * cs;
      if (f.rooms[s.at].kind === 'spin') { g.fillStyle = PENCIL; g.beginPath(); g.arc(px, py, cs * 0.18, 0, 7); g.fill(); }
      else pip(g, px, py, s.face * Math.PI / 2, cs * 0.34);
    }
    if (st.cursor != null && st.cursor >= 0) { g.strokeStyle = PENCIL; g.lineWidth = 3; g.setLineDash([4, 3]); g.strokeRect((st.cursor % W) * cs + 2, (st.cursor / W | 0) * cs + 2, cs - 4, cs - 4); g.setLineDash([]); }
    g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(1, 1, sizePx - 2, sizePx - 2);
  }
  function txt(g, t, x, y, px, col) { g.fillStyle = col; g.font = '700 ' + Math.max(8, px | 0) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); }
  function contents(g, s, fi, R0, c, x, y, cs, F) {
    var cx = x + cs / 2, cy = y + cs / 2, k = cs * 0.22, i;
    g.lineWidth = 1.6; g.strokeStyle = INK;
    if (R0.foe) {
      var alive = F.hp[c] > 0;
      txt(g, R0.foe === 'gloom' ? '\u2620' : '!', cx, cy, cs * 0.55, alive ? (R0.must ? SPOT : MUTED) : LINE);
      if (!alive) { g.strokeStyle = SPOT; g.beginPath(); g.moveTo(cx - k, cy - k); g.lineTo(cx + k, cy + k); g.moveTo(cx + k, cy - k); g.lineTo(cx - k, cy + k); g.stroke(); }
      if (R0.kind !== 'exit') return;
    }
    if (R0.kind === 'chest' || R0.kind === 'key' || R0.kind === 'scrap') {
      g.strokeStyle = F.done[c] ? LINE : INK; g.strokeRect(cx - k, cy - k * 0.6, k * 2, k * 1.4); g.beginPath(); g.moveTo(cx - k, cy); g.lineTo(cx + k, cy); g.stroke();
      if (R0.kind === 'key' && !F.done[c]) { g.fillStyle = GOLD; g.fillRect(cx - 2, cy - 2, 4, 5); }
    }
    if (R0.kind === 'ladder') { g.beginPath(); g.moveTo(cx - k * 0.6, cy - k * 1.1); g.lineTo(cx - k * 0.6, cy + k * 1.1); g.moveTo(cx + k * 0.6, cy - k * 1.1); g.lineTo(cx + k * 0.6, cy + k * 1.1); for (i = -1; i <= 1; i++) { g.moveTo(cx - k * 0.6, cy + i * k * 0.6); g.lineTo(cx + k * 0.6, cy + i * k * 0.6); } g.stroke(); }
    if (R0.kind === 'exit' && F.hp[c] <= 0) { g.strokeStyle = GOLD; g.beginPath(); g.arc(cx, cy, k * 1.1, Math.PI, 0); g.lineTo(cx + k * 1.1, cy + k); g.lineTo(cx - k * 1.1, cy + k); g.closePath(); g.stroke(); }
    if (R0.kind === 'stall') txt(g, '$', cx, cy, cs * 0.42, MUTED);
    if (R0.kind === 'dice') { g.strokeStyle = F.done[c] ? LINE : INK; g.strokeRect(cx - k * 0.8, cy - k * 0.8, k * 1.6, k * 1.6); g.fillStyle = F.done[c] ? LINE : INK; g.beginPath(); g.arc(cx, cy, 1.8, 0, 7); g.fill(); }
    if (R0.kind === 'turn') { g.strokeStyle = MUTED; g.beginPath(); g.arc(cx, cy, k, 0.3, 5.2); g.stroke(); g.beginPath(); g.moveTo(cx + k * 0.5, cy - k * 0.9); g.lineTo(cx + k * 1.05, cy - k * 0.45); g.lineTo(cx + k * 0.35, cy - k * 0.2); g.stroke(); }
  }
  function arrow(g, x, y, d, l, col) {
    g.save(); g.translate(x, y); g.rotate(d * Math.PI / 2); g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, l * 0.4); g.lineTo(0, -l); g.moveTo(-l * 0.3, -l * 0.65); g.lineTo(0, -l); g.lineTo(l * 0.3, -l * 0.65); g.stroke(); g.restore();
  }
  function pip(g, x, y, a, r) {   // Pip's facing arrow: a pencil-blue blob with a point
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = PENCIL; g.beginPath(); g.moveTo(0, -r * 1.35); g.lineTo(r * 0.8, -r * 0.3); g.arc(0, 0, r * 0.85, -0.35, Math.PI + 0.35); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * 0.3, -r * 0.15, r * 0.2, 0, 7); g.arc(r * 0.3, -r * 0.15, r * 0.2, 0, 7); g.fill(); g.restore();
  }
  // Compass: the N mark turns against Pip's facing angle a (radians). broken: the needle spins (angle t).
  function compass(g, x, y, r, a, broken, t) {
    g.save(); g.translate(x, y);
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = PAPER; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.rotate(broken ? t : -a);
    g.fillStyle = SPOT; g.beginPath(); g.moveTo(0, -r * 0.82); g.lineTo(r * 0.22, 0); g.lineTo(-r * 0.22, 0); g.closePath(); g.fill();
    g.fillStyle = INK; g.beginPath(); g.moveTo(0, r * 0.82); g.lineTo(r * 0.22, 0); g.lineTo(-r * 0.22, 0); g.closePath(); g.fill();
    if (!broken) { g.fillStyle = '#fff'; g.font = '700 ' + (r * 0.38 | 0) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -r * 0.36); }
    g.restore();
    if (broken) txt(g, '?', x - r * 1.5, y, r * 0.8, PENCIL);
  }

  root.BurrowArt = { view: view, map: map, die: die, foe: foe, compass: compass, frame: frame, rr: rr, pip: pip, size: size, off: off, R: R, cellsAhead: cellsAhead,
    C: { INK: INK, PAPER: PAPER, LINE: LINE, PENCIL: PENCIL, SPOT: SPOT, MUTED: MUTED, GOLD: GOLD } };
})(this);
