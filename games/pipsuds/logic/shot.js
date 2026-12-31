// Pip Suds shot path. Pure logic: fly a bubble from the pump at an angle, bounce off the side walls, find where it
// sticks (the nearest free cell joined to the board or the sponge bar). Loaded after logic/grid.js.
(function (root) {
  'use strict';
  var G = root.SudsGrid || (typeof require === 'function' ? require('./grid.js') : null);
  var S = {};
  S.SX = G.FIELD / 2;                    // pump centre
  S.SY = 1 + G.R3 * G.LIMIT + 1.2;
  S.H = S.SY + 2.1;                      // board height in radius units
  S.LINE = 1 + G.R3 * (G.LIMIT - 1) + 1; // the line: lower edge of the last row
  S.HIT = 1.7;                           // centre distance that counts as a touch (2 = exact touch; a bit less slips gaps)
  S.MIN = 8; S.MAX = 172;                // aim range in degrees (90 = straight up)
  var STEP = 0.25;

  S.clamp = function (deg) { return Math.max(S.MIN, Math.min(S.MAX, deg)); };
  // Aim angle from the pump to a point (x, y) in board units.
  S.angleTo = function (x, y) {
    var dy = S.SY - y, dx = x - S.SX;
    if (dy < 0.3) dy = 0.3;
    return S.clamp(Math.atan2(dy, dx) * 180 / Math.PI);
  };

  function rowAt(g, y) { return Math.round((y - 1) / G.R3 - g.drop); }
  function touching(g, x, y) {
    var r0 = rowAt(g, y);
    for (var r = Math.max(0, r0 - 1); r <= r0 + 1 && r < g.rows.length; r++) {
      var cy = G.cy(g, r);
      for (var c = 0; c < G.width(g, r); c++) {
        if (g.rows[r][c] < 0) continue;
        var dx = G.cx(g, r, c) - x, dy = cy - y;
        if (dx * dx + dy * dy < S.HIT * S.HIT) return true;
      }
    }
    return false;
  }
  function attached(g, r, c) {
    if (r === 0) return true;
    return G.neighbours(g, r, c).some(function (n) { return G.get(g, n[0], n[1]) >= 0; });
  }
  // The free joined cell nearest to (x, y).
  S.snap = function (g, x, y) {
    var r0 = Math.max(0, rowAt(g, y)), best = null, bd = 1e9;
    for (var span = 1; span <= 3 && !best; span++) {
      for (var r = Math.max(0, r0 - span); r <= r0 + span; r++) {
        for (var c = 0; c < G.width(g, r); c++) {
          if (G.get(g, r, c) >= 0 || !attached(g, r, c)) continue;
          var dx = G.cx(g, r, c) - x, dy = G.cy(g, r) - y, d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = [r, c]; }
        }
      }
    }
    return best;
  };

  // Fly at deg degrees. Returns { r, c, path: [[x, y]...] (start, each bounce, end), bounces }.
  S.trace = function (g, deg) {
    var a = S.clamp(deg) * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a);
    var x = S.SX, y = S.SY, path = [[x, y]], bounces = 0, lo = G.lowest(g);
    var near = lo >= 0 ? G.cy(g, lo) + S.HIT + 0.3 : G.ceil(g) + 1;
    var top = G.ceil(g) + 1, guard = 0;
    while (guard++ < 4000) {
      var st = y > near + 1 ? 1 : STEP;
      var nx = x + dx * st, ny = y + dy * st;
      if (nx < 1 || nx > G.FIELD - 1) {
        var wall = nx < 1 ? 1 : G.FIELD - 1, t = (wall - x) / dx;
        x = wall; y = y + dy * t; path.push([x, y]); bounces++;
        dx = -dx;
        var rest = st - t;
        nx = x + dx * rest; ny = y + dy * rest;
      }
      x = nx; y = ny;
      if (y <= top) { y = top; break; }
      if (y <= near && touching(g, x, y)) break;
    }
    var cell = S.snap(g, x, y) || [0, Math.max(0, Math.min(G.width(g, 0) - 1, Math.round((x - 1) / 2)))];
    var ex = G.cx(g, cell[0], cell[1]), ey = G.cy(g, cell[0]);
    path.push([ex, ey]);
    return { r: cell[0], c: cell[1], path: path, bounces: bounces, x: x, y: y };
  };

  // The aim line: the path to the first bounce, then `stub` of the next leg (0.4 = 40%). Points in board units.
  S.guide = function (g, deg, stub) {
    var t = S.trace(g, deg), p = t.path;
    if (t.bounces === 0) return { pts: [p[0], [t.x, t.y]], shot: t };
    var a = p[0], b = p[1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) * (stub == null ? 0.4 : stub);
    var c = p[2], dl = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(1, len / dl);
    if (t.bounces === 1) { var ex = [t.x, t.y], de = Math.hypot(ex[0] - b[0], ex[1] - b[1]) || 1; k = Math.min(1, len / de); c = ex; dl = de; }
    return { pts: [a, b, [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]], shot: t };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.SudsShot = S;
})(typeof window !== 'undefined' ? window : globalThis);
