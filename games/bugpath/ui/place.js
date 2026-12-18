// Bug Path UI: where the tower menus go (design bug-path-2/tower-menu). Pure geometry, no page: the game
// (ui/screens.js) and the logic test (tests/logic-bugpath.test.js) both use it. All boxes are {x, y, w, h} in
// px on the board (0, 0 = the board's top-left square).
// - listSpot: the corner or side the next-wave list takes (bottom left first; never a box with a gate or store).
// - cardSpot: the tower popover (option A). Above, then below, then right, then left: the first spot fully on
//   the board that covers neither the tower square nor any box to avoid (the next-wave list), with the arrow
//   still on the tower. A spot may slide sideways off the list.
// - ringSlots: the build ring (option B). Round buttons around the square, on the open side at an edge or in
//   a corner, a second (third) row of the arc when one row is too short; never off the board or on the list.
(function (root) {
  'use strict';
  var GAP = 8, M = 2, ARROW = 12, BTN = 48, SPACE = 52, RINGS = [66, 120, 174, 228];
  // The biggest card the CSS may draw, by board width (tests/e2e-bugpath.js checks each real card fits).
  var BUDGET = { wide: { w: 236, h: 230 }, narrow: { w: 186, h: 188 } };
  function hit(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  // a round button at (x, y) touches box o (1 px of air)
  function near(x, y, o) { var dx = x - clamp(x, o.x, o.x + o.w), dy = y - clamp(y, o.y, o.y + o.h); return dx * dx + dy * dy < (BTN / 2 + 1) * (BTN / 2 + 1); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // spots tried, nearest to bottom left first: [left or right, top / middle / bottom]
  var SPOTS = [['l', 'b'], ['r', 'b'], ['l', 'm'], ['r', 'm'], ['l', 't'], ['r', 't']];
  // ends: [[col, row], ...] the squares where a road starts or ends; wT, hT: the list size in squares
  function listSpot(cols, rows, ends, wT, hT) {
    for (var i = 0; i < SPOTS.length; i++) {
      var sp = SPOTS[i], x0 = sp[0] === 'l' ? 0 : cols - wT, y0 = sp[1] === 'b' ? rows - hT : sp[1] === 't' ? 0 : (rows - hT) / 2;
      if (!ends.some(function (e) { return e[0] + 1 > x0 && e[0] < x0 + wT && e[1] + 1 > y0 && e[1] < y0 + hT; })) return sp;
    }
    return SPOTS[0];
  }

  // board {w, h}; tw: the tower square; W, H: the card; avoid: boxes. Returns {side, x, y, ax, ay, ok}: ax / ay
  // is where the arrow tip goes (on the card edge facing the tower). ok false: nothing fits (it then takes the
  // side with the most room and may cover the list, never the tower).
  function cardSpot(board, tw, W, H, avoid) {
    avoid = avoid || [];
    var cx = tw.x + tw.w / 2, cy = tw.y + tw.h / 2, maxX = board.w - M - W, maxY = board.h - M - H;
    function free(r) { return r.x >= M - 0.01 && r.y >= M - 0.01 && r.x + r.w <= board.w - M + 0.01 && r.y + r.h <= board.h - M + 0.01 && !hit(r, tw) && !avoid.some(function (a) { return hit(r, a); }); }
    // x (or y) places to try along a side: centred on the tower, then just past each box to avoid
    function along(c, len, max, ax) {
      var out = [clamp(c - len / 2, M, max)];
      avoid.forEach(function (a) { var lo = ax === 'x' ? a.x : a.y, hi = lo + (ax === 'x' ? a.w : a.h); out.push(clamp(hi + GAP / 2, M, max), clamp(lo - GAP / 2 - len, M, max)); });
      return out;
    }
    var sides = [['above', tw.y - GAP - H], ['below', tw.y + tw.h + GAP], ['right', tw.x + tw.w + GAP], ['left', tw.x - GAP - W]];
    for (var i = 0; i < sides.length; i++) {
      var sd = sides[i][0], fix = sides[i][1], v = sd === 'above' || sd === 'below';
      // right / left may also slide away from the tower, past a box in the way (the arrow still points at it)
      var fixes = [fix];
      if (!v) avoid.forEach(function (a) { if (sd === 'right' && a.x + a.w + GAP / 2 > fix) fixes.push(a.x + a.w + GAP / 2); if (sd === 'left' && a.x - GAP / 2 - W < fix) fixes.push(a.x - GAP / 2 - W); });
      for (var f = 0; f < fixes.length; f++) {
        var cand = v ? along(cx, W, maxX, 'x') : along(cy, H, maxY, 'y');
        for (var j = 0; j < cand.length; j++) {
          var r = v ? { x: cand[j], y: fixes[f], w: W, h: H } : { x: fixes[f], y: cand[j], w: W, h: H };
          if (v ? cx < r.x + ARROW || cx > r.x + W - ARROW : cy < r.y + ARROW || cy > r.y + H - ARROW) continue;   // the arrow must reach
          if (free(r)) return spotOut(sd, r, cx, cy, true);
        }
      }
    }
    var up = tw.y, dn = board.h - tw.y - tw.h, rb = up > dn ? { x: clamp(cx - W / 2, M, maxX), y: Math.max(M, tw.y - GAP - H), w: W, h: H } : { x: clamp(cx - W / 2, M, maxX), y: Math.min(maxY, tw.y + tw.h + GAP), w: W, h: H };
    return spotOut(up > dn ? 'above' : 'below', rb, cx, cy, false);
  }
  function spotOut(side, r, cx, cy, ok) {
    var v = side === 'above' || side === 'below';
    return { side: side, x: r.x, y: r.y, w: r.w, h: r.h, ok: ok,
      ax: v ? clamp(cx - r.x, ARROW, r.w - ARROW) : side === 'right' ? 0 : r.w,
      ay: v ? (side === 'above' ? r.h : 0) : clamp(cy - r.y, ARROW, r.h - ARROW) };
  }

  // n buttons round the square sq; returns [{x, y, a, r}] (button centres), the inner row first, each row
  // clockwise from the top. The first row
  // (66 px out) goes all the way round in the open; at an edge or corner the buttons sit on the open side,
  // and what does not fit goes to the next row out (120, then 174 px), centred the same way.
  function ringSlots(board, sq, n, avoid) {
    avoid = avoid || [];
    var cx = sq.x + sq.w / 2, cy = sq.y + sq.h / 2, R = BTN / 2, out = [];
    var th0 = Math.atan2(board.h / 2 - cy, board.w / 2 - cx);
    if (Math.hypot(board.h / 2 - cy, board.w / 2 - cx) < sq.w * 1.2) th0 = -Math.PI / 2;
    function okAt(r, a) {
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, b = { x: x - R, y: y - R, w: BTN, h: BTN };
      if (b.x < M || b.y < M || b.x + BTN > board.w - M || b.y + BTN > board.h - M || near(x, y, sq)) return null;
      if (avoid.some(function (o) { return near(x, y, o); })) return null;
      return { x: x, y: y, a: a, r: r };
    }
    for (var ri = 0; ri < RINGS.length && out.length < n; ri++) {
      var r = RINGS[ri], step = 2 * Math.asin(SPACE / 2 / r), STEPS = 180, ok = [];
      for (var i = 0; i < STEPS; i++) ok.push(!!okAt(r, th0 + (i - STEPS / 2) * 2 * Math.PI / STEPS));
      var full = ok.every(Boolean), left = n - out.length;
      if (full) {
        var k = Math.min(left, Math.floor(2 * Math.PI / step + 1e-9)), st = 2 * Math.PI / k, a0 = ri === 0 ? -Math.PI / 2 : th0;
        for (var q = 0; q < k; q++) out.push(okAt(r, a0 + q * st));
        continue;
      }
      // the free run of angles nearest th0 (STEPS / 2 is th0 itself)
      var best = null;
      for (var s = 0; s < STEPS; s++) {
        if (!ok[s] || (s > 0 && ok[s - 1]) || (s === 0 && ok[STEPS - 1])) continue;
        var e = s; while (ok[(e + 1) % STEPS] && e - s < STEPS) e++;
        var mid = (s + e) / 2, d = Math.min(Math.abs(mid - STEPS / 2), Math.abs(mid + STEPS - STEPS / 2));
        if (!best || d < best.d || (d === best.d && e - s > best.e - best.s)) best = { s: s, e: e, d: d };
      }
      if (!best) continue;
      var aS = th0 + (best.s - STEPS / 2) * 2 * Math.PI / STEPS, aE = th0 + (best.e - STEPS / 2) * 2 * Math.PI / STEPS, L = aE - aS;
      var fit = Math.min(left, Math.floor(L / step + 1e-9) + 1);
      if (fit < 1) continue;
      var c = clamp(th0, aS + (fit - 1) * step / 2, aE - (fit - 1) * step / 2);
      for (var p = 0; p < fit; p++) { var hitP = okAt(r, c + (p - (fit - 1) / 2) * step); if (hitP) out.push(hitP); }
    }
    var cw = function (a) { var t = (a + Math.PI / 2) % (2 * Math.PI); return t < 0 ? t + 2 * Math.PI : t; };
    return out.filter(Boolean).sort(function (p, q) { return p.r - q.r || cw(p.a) - cw(q.a); });   // inner row first: the kit's first towers nearest
  }

  var API = { listSpot: listSpot, cardSpot: cardSpot, ringSlots: ringSlots, hit: hit, BUDGET: BUDGET, GAP: GAP, BTN: BTN, SPACE: SPACE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.BugPathPlace = API;
})(typeof window !== 'undefined' ? window : globalThis);
