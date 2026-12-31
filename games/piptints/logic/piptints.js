// Pip Tints rules. Pure logic (no DOM): shape helpers for the pictures, the layout (which region shows where,
// where its number sits, how big), and the game (fill a region with the matching number, hints, save, done).
// A picture is { id, name, level, w, h, colors: ['#hex', ...], shapes: [[colour index, [[x, y], ...]], ...] }.
// Shapes are painted in order (first = bottom). Each shape is one region; the part you see is what is left
// on top. Number n in the palette is colours[n - 1].
(function (root) {
  'use strict';
  var PT = {};

  // ---- shape helpers: each returns a closed polygon [[x, y], ...] ----
  function seg(r) { return Math.max(14, Math.min(72, Math.round(2 * Math.PI * r / 2.5))); }
  var S = {
    rect: function (x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; },
    poly: function () { return Array.prototype.slice.call(arguments); },
    // ellipse, turned rot degrees
    ell: function (cx, cy, rx, ry, rot, n) {
      n = n || seg(Math.max(rx, ry));
      var a = (rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), p = [];
      for (var i = 0; i < n; i++) {
        var t = 2 * Math.PI * i / n, x = rx * Math.cos(t), y = ry * Math.sin(t);
        p.push([cx + x * ca - y * sa, cy + x * sa + y * ca]);
      }
      return p;
    },
    circle: function (cx, cy, r, n) { return S.ell(cx, cy, r, r, 0, n); },
    // a pie / arc piece between angles a0..a1 (degrees, 0 = right, 90 = down), radii r0..r1 (r0 0 = a wedge)
    arc: function (cx, cy, r0, r1, a0, a1, n) {
      n = n || Math.max(6, Math.round(seg(r1) * Math.abs(a1 - a0) / 360));
      var p = [], i, t;
      for (i = 0; i <= n; i++) { t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + r1 * Math.cos(t), cy + r1 * Math.sin(t)]); }
      if (r0 <= 0) p.push([cx, cy]);
      else for (i = n; i >= 0; i--) { t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + r0 * Math.cos(t), cy + r0 * Math.sin(t)]); }
      return p;
    },
    star: function (cx, cy, ro, ri, k, rot) {
      var p = [], o = (rot || -90) * Math.PI / 180;
      for (var i = 0; i < 2 * k; i++) { var a = o + i * Math.PI / k, r = i % 2 ? ri : ro; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      return p;
    },
    // a leaf from (x0, y0) to (x1, y1), w wide at the middle; bend > 0 curves it to one side
    leaf: function (x0, y0, x1, y1, w, bend) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, p = [], n = 14, i, t, b, s;
      bend = bend || 0;
      for (i = 0; i <= n; i++) { t = i / n; b = Math.sin(Math.PI * t); s = w / 2 * b + bend * b; p.push([x0 + dx * t + nx * s, y0 + dy * t + ny * s]); }
      for (i = n - 1; i > 0; i--) { t = i / n; b = Math.sin(Math.PI * t); s = -w / 2 * b + bend * b; p.push([x0 + dx * t + nx * s, y0 + dy * t + ny * s]); }
      return p;
    },
    // a band from x0 to x1 whose top edge is a wave (y, amp, wavelength len, phase in turns), down to ybot
    wave: function (x0, x1, y, amp, len, phase, ybot) {
      var p = [], n = Math.max(8, Math.round((x1 - x0) / 2.5));
      for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; p.push([x, y + amp * Math.sin(2 * Math.PI * ((x - x0) / len + (phase || 0)))]); }
      p.push([x1, ybot], [x0, ybot]);
      return p;
    },
    // a round blob: radius r, wobble amp (share of r), k bumps, seed phase
    blob: function (cx, cy, r, amp, k, ph, sy) {
      var n = seg(r), p = [];
      for (var i = 0; i < n; i++) { var t = 2 * Math.PI * i / n, rr = r * (1 + amp * Math.sin(k * t + (ph || 0))); p.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t) * (sy || 1)]); }
      return p;
    },
    // a thick line through the points (a stem, a strand, a bird wing)
    line: function (pts, w) {
      var L = [], R = [], h = w / 2;
      for (var i = 0; i < pts.length; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
        L.push([pts[i][0] - dy / d * h, pts[i][1] + dx / d * h]); R.push([pts[i][0] + dy / d * h, pts[i][1] - dx / d * h]);
      }
      return L.concat(R.reverse());
    },
    move: function (p, dx, dy) { return p.map(function (q) { return [q[0] + dx, q[1] + dy]; }); },
    turn: function (p, cx, cy, deg) {
      var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return p.map(function (q) { var x = q[0] - cx, y = q[1] - cy; return [cx + x * c - y * s, cy + x * s + y * c]; });
    },
    flip: function (p, cx) { return p.map(function (q) { return [2 * cx - q[0], q[1]]; }); },
    // a seeded random (the pictures use it for bubbles and pebbles, so they always draw the same)
    rand: function (seed) {
      var a = seed >>> 0;
      return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
  };
  PT.S = S;

  // ---- SVG path for a polygon (1 decimal) ----
  function r1(v) { return Math.round(v * 10) / 10; }
  PT.path = function (pts) {
    var d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1]);
    for (var i = 1; i < pts.length; i++) d += 'L' + r1(pts[i][0]) + ' ' + r1(pts[i][1]);
    return d + 'Z';
  };

  // ---- layout: paint every shape on a grid (scanlines, even-odd), then find each region's widest spot ----
  // Returns { w, h, n, grid (region per cell, -1 none), area[], lx[], ly[], ls[] (number size), free[] }.
  // A region with fewer than MIN_AREA cells on top is "free": filled from the start, so a picture can always end.
  var MIN_AREA = 3;
  PT.MIN_AREA = MIN_AREA;
  PT.layout = function (pic, step) {
    step = step || 1;
    var W = Math.ceil(pic.w / step), H = Math.ceil(pic.h / step), N = pic.shapes.length;
    var grid = new Int16Array(W * H).fill(-1), xs = [];
    for (var si = 0; si < N; si++) {
      var pts = pic.shapes[si][1], m = pts.length, y0 = Infinity, y1 = -Infinity, k;
      for (k = 0; k < m; k++) { if (pts[k][1] < y0) y0 = pts[k][1]; if (pts[k][1] > y1) y1 = pts[k][1]; }
      var r0 = Math.max(0, Math.floor(y0 / step - 0.5)), rN = Math.min(H - 1, Math.ceil(y1 / step));
      for (var row = r0; row <= rN; row++) {
        var y = (row + 0.5) * step;
        xs.length = 0;
        for (k = 0; k < m; k++) {
          var a = pts[k], b = pts[(k + 1) % m];
          if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort(function (p, q) { return p - q; });
        for (k = 0; k + 1 < xs.length; k += 2) {
          var c0 = Math.max(0, Math.ceil(xs[k] / step - 0.5)), c1 = Math.min(W - 1, Math.floor(xs[k + 1] / step - 0.5));
          for (var c = c0; c <= c1; c++) grid[row * W + c] = si;
        }
      }
    }
    // distance to the nearest other region (or the edge), chamfer 3-4, in cells
    var BIG = 1e6, d = new Float64Array(W * H), i, x, yy;
    for (yy = 0; yy < H; yy++) for (x = 0; x < W; x++) {
      i = yy * W + x;
      var g = grid[i], edge = x === 0 || yy === 0 || x === W - 1 || yy === H - 1 ||
        grid[i - 1] !== g || grid[i + 1] !== g || grid[i - W] !== g || grid[i + W] !== g;
      d[i] = edge ? 3 : BIG;
    }
    for (yy = 1; yy < H; yy++) for (x = 1; x < W - 1; x++) {
      i = yy * W + x; if (d[i] === 3) continue;
      d[i] = Math.min(d[i], d[i - 1] + 3, d[i - W] + 3, d[i - W - 1] + 4, d[i - W + 1] + 4);
    }
    for (yy = H - 2; yy >= 0; yy--) for (x = W - 2; x > 0; x--) {
      i = yy * W + x; if (d[i] === 3) continue;
      d[i] = Math.min(d[i], d[i + 1] + 3, d[i + W] + 3, d[i + W + 1] + 4, d[i + W - 1] + 4);
    }
    var area = new Array(N).fill(0), best = new Array(N).fill(-1), at = new Array(N).fill(-1);
    for (i = 0; i < W * H; i++) {
      var r = grid[i]; if (r < 0) continue;
      area[r]++;
      if (d[i] > best[r]) { best[r] = d[i]; at[r] = i; }
    }
    var lx = [], ly = [], ls = [], free = [];
    for (var j = 0; j < N; j++) {
      if (at[j] < 0) { lx.push(0); ly.push(0); ls.push(0); } else {
        lx.push(((at[j] % W) + 0.5) * step); ly.push((Math.floor(at[j] / W) + 0.5) * step);
        ls.push(Math.max(1.2, Math.min(16, best[j] / 3 * step * 1.15)));
      }
      free.push(area[j] < MIN_AREA);
    }
    return { w: pic.w, h: pic.h, n: N, step: step, cols: W, grid: grid, area: area, lx: lx, ly: ly, ls: ls, free: free };
  };
  // Which region shows at (x, y) in picture units (-1 none).
  PT.at = function (lay, x, y) {
    var c = Math.floor(x / lay.step), r = Math.floor(y / lay.step);
    if (c < 0 || r < 0 || c >= lay.cols || r * lay.cols >= lay.grid.length) return -1;
    return lay.grid[r * lay.cols + c];
  };

  // ---- the game ----
  // st: { id, n, order: [region, ...] (fills in time order), filled: [0|1], hints, ms }
  PT.newGame = function (pic, lay) {
    var st = { id: pic.id, n: pic.shapes.length, order: [], filled: [], hints: 0, ms: 0 };
    for (var i = 0; i < st.n; i++) st.filled.push(lay.free[i] ? 1 : 0);
    return st;
  };
  PT.num = function (pic, r) { return pic.shapes[r][0] + 1; };
  // Fill region r with palette number num: 'fill' | 'wrong' (another number) | 'already' | 'none'.
  PT.fill = function (pic, st, r, num) {
    if (!(r >= 0 && r < st.n)) return 'none';
    if (st.filled[r]) return 'already';
    if (PT.num(pic, r) !== num) return 'wrong';
    st.filled[r] = 1;
    st.order.push(r);
    return 'fill';
  };
  // Regions of number num not filled yet.
  PT.left = function (pic, st, num) {
    var n = 0;
    for (var i = 0; i < st.n; i++) if (!st.filled[i] && pic.shapes[i][0] + 1 === num) n++;
    return n;
  };
  PT.total = function (pic, num) {
    var n = 0;
    for (var i = 0; i < pic.shapes.length; i++) if (pic.shapes[i][0] + 1 === num) n++;
    return n;
  };
  PT.progress = function (st) {
    var f = 0;
    for (var i = 0; i < st.n; i++) f += st.filled[i];
    return st.n ? f / st.n : 1;
  };
  PT.done = function (st) {
    for (var i = 0; i < st.n; i++) if (!st.filled[i]) return false;
    return true;
  };
  // The next number with regions left, after num (wraps); 0 when all are done.
  PT.nextNum = function (pic, st, num) {
    var k = pic.colors.length;
    for (var j = 1; j <= k; j++) { var c = ((num - 1 + j) % k) + 1; if (PT.left(pic, st, c)) return c; }
    return 0;
  };
  // Hint: the smallest region left of number num (the hardest to see), else of any number. -1 when done.
  PT.hint = function (pic, lay, st, num) {
    var best = -1, any = -1;
    for (var i = 0; i < st.n; i++) {
      if (st.filled[i]) continue;
      if (any < 0 || lay.area[i] < lay.area[any]) any = i;
      if (pic.shapes[i][0] + 1 === num && (best < 0 || lay.area[i] < lay.area[best])) best = i;
    }
    return best >= 0 ? best : any;
  };

  // ---- save: { id, o: fills in order, h: hints, ms: time } ----
  PT.encode = function (st) { return { id: st.id, o: st.order.slice(), h: st.hints, ms: Math.round(st.ms) }; };
  // Rebuild a game from a save (bad entries are dropped); null when it is not this picture's save.
  PT.decode = function (pic, lay, s) {
    if (!s || s.id !== pic.id || !Array.isArray(s.o)) return null;
    var st = PT.newGame(pic, lay);
    s.o.forEach(function (r) { if (r === (r | 0) && r >= 0 && r < st.n && !st.filled[r]) { st.filled[r] = 1; st.order.push(r); } });
    st.hints = Math.max(0, s.h | 0);
    st.ms = Math.max(0, +s.ms || 0);
    return st;
  };
  // Level by region count: under 45 Easy, under 100 Medium, else Hard.
  PT.level = function (pic) { var n = pic.shapes.length; return n < 45 ? 'easy' : n < 100 ? 'medium' : 'hard'; };

  if (typeof module !== 'undefined' && module.exports) module.exports = PT;
  else root.PipTints = PT;
})(typeof window !== 'undefined' ? window : globalThis);
