// Pip Swap map v2 (offline-apps-design/match3-game/map-v2): where each world's stages sit. Pure geometry, no DOM, so
// node tests can check the spacing (tests/logic-pipswap-map.test.js). A world's road is a dense line of points in px
// for a scene W wide (300-360): levels 1-15 on its own shape (a tape snake, a zig-zag stitch, button loops, a chalk
// seam, a hoop spiral, a thread round pins, a dye river), then a fork at 15: the hard road 16-20 down one side, and
// the boss road through a gate to Boss 1 and Boss 2 down the other. Parts of a line with w: 0 (a loop round a pin, a
// curl) carry no stage, so stages never sit on a loop.
(function (root) {
  'use strict';
  var STEP = 4, TOP = 46, EDGE = 40, GAP = 70;   // px between dense points; stage 1's y; a disc's centre from the side; leg step
  function seg(out, a, b, w) {   // a straight run a -> b
    var n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (var i = out.length ? 1 : 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, w == null ? 1 : w]);
  }
  function arc(out, cx, cy, r, a0, a1, w) {   // round cx, cy from angle a0 to a1 (radians, y down)
    var n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / STEP));
    for (var i = out.length ? 1 : 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), w == null ? 1 : w]); }
  }
  function curve(out, f, n, w) { for (var i = out.length ? 1 : 0; i <= n; i++) { var p = f(i / n); out.push([p[0], p[1], w == null ? 1 : w]); } }
  function last(o) { return o[o.length - 1]; }
  // ---- levels 1-15: one shape a world. Each takes W and returns [[x, y, w], ...] from stage 1 down.
  var SHAPE = [
    // 0 The Sewing Tin: a tape measure laid in a snake, round turns, then in to the middle
    function (W) {
      var o = [], R = 44, a = EDGE + R, b = W - EDGE - R, y = TOP;
      for (var r = 0; r < 4; r++) {
        var ltr = r % 2 === 0;
        seg(o, [ltr ? a : b, y], [ltr ? b : a, y]);
        if (ltr) arc(o, b, y + R, R, -Math.PI / 2, Math.PI / 2); else arc(o, a, y + R, R, -Math.PI / 2, -3 * Math.PI / 2);
        y += 2 * R;
      }
      seg(o, [a, y], [W / 2, y]);
      return o;
    },
    // 1 The Quilt Basket: a zig-zag stitch, corner to corner across the patches (a stage at each corner and middle)
    function (W) {
      var o = [], dy = 74, y = TOP, x = EDGE;
      for (var k = 0; k < 7; k++) { var nx = k % 2 ? EDGE : W - EDGE; seg(o, [x, y], [nx, y + dy]); x = nx; y += dy; }
      return o;
    },
    // 2 The Button Jar: a string that swings side to side and curls once at each bend (no stage on a curl)
    function (W) {
      var o = [], A = W / 2 - EDGE, half = 142, cx = W / 2, r = 15;
      curve(o, function (t) { return [cx + A * Math.sin(t * Math.PI / 2), TOP + t * half / 2]; }, 24);
      for (var k = 0; k < 4; k++) {
        var s = k % 2 ? -1 : 1, p = last(o), ys = p[1];
        (o.deco = o.deco || []).push([p[0] - s * r, ys]);
        arc(o, p[0] - s * r, ys, r, s > 0 ? 0 : Math.PI, s > 0 ? 2 * Math.PI : 3 * Math.PI, 0);
        curve(o, function (t) { return [cx + s * A * Math.cos(t * Math.PI), ys + t * half]; }, 48);
      }
      return o;
    },
    // 3 The Tailor's Bench: a chalk seam with square corners round the pattern pieces
    function (W) {
      var o = [], L = EDGE, R = W - EDGE, M = W / 2, y = TOP, P = [[L, y], [R, y], [R, y + 132], [M + 24, y + 132], [M + 24, y + 250], [L, y + 250], [L, y + 382], [R, y + 382], [R, y + 500], [M - 10, y + 500]];
      for (var i = 1; i < P.length; i++) seg(o, P[i - 1], P[i]);
      return o;
    },
    // 4 The Embroidery Hoop: an oval hoop; the thread spirals out from its middle and leaves at the bottom
    function (W) {
      var q = [2.6, 1.45, 0.15, 0.12], o = [], cx = W / 2, rx = W / 2 - EDGE, ry = rx * q[0], cy = TOP + ry + 6, turns = q[1], a1 = Math.PI / 2, a0 = a1 - turns * 2 * Math.PI, f0 = q[2];
      curve(o, function (t) { var a = a0 + (a1 - a0) * t, f = f0 + (1 - f0) * t; return [cx + rx * f * Math.cos(a), cy + ry * f * Math.sin(a)]; }, 600);
      o.forEach(function (p, i) { if (i / 600 < q[3]) p[2] = 0; });
      o.deco = [[cx, cy, rx, ry]];
      return o;
    },
    // 5 The Pincushion: a thread pulled tight from pin to pin, looped once round each side pin on the way down
    function (W) {
      var o = [], L = EDGE, R = W - EDGE, y = TOP, dy = 114, r = 16;
      for (var k = 0; k < 4; k++) {
        var ltr = k % 2 === 0, a = ltr ? L : R, b = ltr ? R : L, s = ltr ? 1 : -1;
        if (k === 3) { seg(o, [a, y], [W / 2, y + 90]); break; }
        seg(o, [a, y], [b, y + 26]);
        var ym = y + 26 + (dy - 26) / 2;
        seg(o, last(o), [b, ym]);
        (o.deco = o.deco || []).push([b - s * r, ym]);
        arc(o, b - s * r, ym, r, ltr ? 0 : Math.PI, ltr ? 2 * Math.PI : 3 * Math.PI, 0);   // once round the pin
        seg(o, last(o), [b, y + dy]);
        y += dy;
      }
      return o;
    },
    // 6 The Dye Pot: a dye river in wide bends, out in the middle at the bottom
    function (W) {
      var o = [], cx = W / 2, A = W / 2 - EDGE, H = 600 + (360 - W) * 1.6;   // taller on a narrow phone, so the bends keep their room
      curve(o, function (t) { return [cx + A * Math.cos(3.5 * Math.PI * t), TOP + H * t]; }, 360);
      return o;
    }
  ];
  function arcLen(pts, all) { var s = 0; pts[0].s = 0; pts[0].sw = 0; var sw = 0; for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); s += d; if (pts[i][2]) sw += d; pts[i].s = s; pts[i].sw = sw; } return all ? s : sw; }
  // the point at weighted length target (stages sit on w: 1 parts only)
  function atW(pts, t) { for (var i = 1; i < pts.length; i++) if (pts[i].sw >= t && pts[i][2]) { var a = pts[i - 1], b = pts[i], k = b.sw > a.sw ? (t - a.sw) / (b.sw - a.sw) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a.s + (b.s - a.s) * k]; } var z = pts[pts.length - 1]; return [z[0], z[1], z.s]; }
  // a smooth line through nodes (Catmull-Rom), or straight / square (zig-zag, seam)
  function through(nodes, kind) {
    var o = [];
    for (var i = 1; i < nodes.length; i++) {
      var a = nodes[i - 1], b = nodes[i];
      if (kind === 'line') { seg(o, a, b); continue; }
      if (kind === 'square') { var m = [b[0], a[1]]; seg(o, a, m); seg(o, m, b); continue; }
      var p0 = nodes[i - 2] || a, p3 = nodes[i + 1] || b;
      curve(o, function (t) {
        var t2 = t * t, t3 = t2 * t;
        return [0.5 * (2 * a[0] + (-p0[0] + b[0]) * t + (2 * p0[0] - 5 * a[0] + 4 * b[0] - p3[0]) * t2 + (-p0[0] + 3 * a[0] - 3 * b[0] + p3[0]) * t3),
          0.5 * (2 * a[1] + (-p0[1] + b[1]) * t + (2 * p0[1] - 5 * a[1] + 4 * b[1] - p3[1]) * t2 + (-p0[1] + 3 * a[1] - 3 * b[1] + p3[1]) * t3)];
      }, 24);
    }
    return o;
  }
  var LEG = ['curve', 'line', 'curve', 'square', 'curve', 'curve', 'curve'];
  // The whole road of world wi in a scene W wide:
  // { W, H, main: [[x, y, w] ...] (1 -> 20), branch: [...] (15 -> gate -> Boss 1 -> Boss 2), nodes: 22 x [x, y, line, s],
  //   gate: [x, y, s], right: the boss road's side }   line 0 = main, 1 = branch; s = length along that line
  function road(wi, W) {
    W = Math.max(280, Math.min(360, W || 360));
    var top = SHAPE[wi % SHAPE.length](W), Lw = arcLen(top), nodes = [], k;
    var ws = []; for (k = 0; k < 15; k++) ws.push(Lw * k / 14);
    // even steps first; then slide 2-14 a little along the line (at most a third of a step) where that keeps a
    // stage's stars off the disc under it and its neighbours further off. Same answer every time for a W.
    function cost(i, t) {
      var p = atW(top, t), c = 0;
      for (var j = 0; j < 15; j++) {
        if (j === i) continue; var q = atW(top, ws[j]), dx = Math.abs(p[0] - q[0]), dy = q[1] - p[1], d = Math.hypot(dx, dy);
        if (dx < 48 && Math.abs(dy) < 66) c += 1000;
        if (d < 64) c += 3000; else if (d < 90) c += 90 - d;
      }
      return c;
    }
    for (var it = 0; it < 4; it++) for (k = 1; k < 14; k++) {
      var step = Lw / 14, bt = ws[k], bc = cost(k, bt);
      for (var m = -3; m <= 3; m++) { var t = ws[k] + m * step / 9; if (t <= ws[k - 1] + step * 0.6 || t >= ws[k + 1] - step * 0.6) continue; var c2 = cost(k, t); if (c2 < bc - 0.01) { bc = c2; bt = t; } }
      ws[k] = bt;
    }
    for (k = 0; k < 15; k++) { var p = atW(top, ws[k]); nodes.push([p[0], p[1], 0, p[2]]); }
    var p15 = nodes[14], y15 = p15[1], right = Math.abs(p15[0] - W / 2) < 4 ? wi % 2 === 0 : p15[0] > W / 2;
    var lc = right ? W * 0.27 : W * 0.73, bc = right ? W * 0.73 : W * 0.27, z = W * 0.085, legN = [[p15[0], p15[1]]];
    for (k = 0; k < 5; k++) legN.push([lc + (k % 2 ? -z : z), y15 + 80 + k * GAP]);
    var leg = through(legN, LEG[wi % LEG.length]), main = top.slice(0, top.length - 1).map(function (q) { return [q[0], q[1], q[2]]; }).concat(leg.map(function (q) { return [q[0], q[1], 1]; }));
    arcLen(main, true);
    // the leg's nodes: the main line's points nearest each leg node, from 15 on
    var from = top.length - 1;
    for (k = 1; k <= 5; k++) {
      var best = from, bd = 1e9;
      for (var i = from; i < main.length; i++) { var d = Math.hypot(main[i][0] - legN[k][0], main[i][1] - legN[k][1]); if (d < bd) { bd = d; best = i; } }
      nodes.push([main[best][0], main[best][1], 0, main[best].s]); from = best;
    }
    var gate = [bc, y15 + 76], b1 = [bc, y15 + 176], b2 = [bc + (right ? -1 : 1) * W * 0.02, y15 + 300];
    var branch = through([[p15[0], p15[1]], [(p15[0] + bc) / 2, y15 + 40], gate, b1, b2], 'curve');
    arcLen(branch, true);
    function near(pt) { var best = 0, bd = 1e9; branch.forEach(function (q, i) { var d = Math.hypot(q[0] - pt[0], q[1] - pt[1]); if (d < bd) { bd = d; best = i; } }); return branch[best]; }
    var g = near(gate), n1 = near(b1), n2 = near(b2);
    nodes.push([n1[0], n1[1], 1, n1.s], [n2[0], n2[1], 1, n2.s]);
    return { W: W, H: Math.ceil(y15 + 80 + 4 * GAP + 84), main: main, branch: branch, nodes: nodes, gate: [g[0], g[1], g.s], right: right, y15: y15, top: top.length - 1, deco: top.deco || [], wi: wi };
  }
  // where on a line at length s: [x, y, dx, dy]
  function at(line, s) {
    if (s <= 0) return [line[0][0], line[0][1], 0, 0];
    for (var i = 1; i < line.length; i++) if (line[i].s >= s) { var a = line[i - 1], b = line[i], k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0], b[1] - a[1]]; }
    var z = line[line.length - 1]; return [z[0], z[1], 0, 0];
  }
  // a walk from node i to node j (0-21): legs [[line, s0, s1], ...]; a boss road walk goes through 15 (node 14)
  // i: a node index, or a spot on a line { l: 0 | 1, s }
  function route(R, i, j) {
    var a = typeof i === 'number' ? { l: R.nodes[i][2], s: R.nodes[i][3] } : i, b = R.nodes[j], s15 = R.nodes[14][3];
    if (a.l === b[2]) return [[a.l, a.s, b[3]]];
    if (a.l === 0) return [[0, a.s, s15], [1, 0, b[3]]];
    return [[1, a.s, 0], [0, s15, b[3]]];
  }
  function minGap(R, upto) {   // the closest two stage centres
    var m = 1e9, n = R.nodes.slice(0, upto || 22);
    for (var i = 0; i < n.length; i++) for (var j = i + 1; j < n.length; j++) m = Math.min(m, Math.hypot(n[i][0] - n[j][0], n[i][1] - n[j][1]));
    return m;
  }
  // pairs where one stage's stars (22-34 px under its centre, 44 wide) would touch a disc below it
  function clash(R) {
    var n = R.nodes, out = [];
    for (var i = 0; i < n.length; i++) for (var j = 0; j < n.length; j++) { var dy = n[j][1] - n[i][1]; if (i !== j && dy > 0 && dy < 36 + 28 && Math.abs(n[j][0] - n[i][0]) < 20 + 28) out.push([i + 1, j + 1]); }
    return out;
  }
  var P = { road: road, at: at, route: route, minGap: minGap, clash: clash, EDGE: EDGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PipSwapMapPath = P;
})(typeof window !== 'undefined' ? window : globalThis);
