// Pip Suds hex grid. Pure logic (no DOM): cells, neighbours, centres, flood fill and the drop check.
// Units: a bubble's radius is 1, so the board is 16 wide. Row r is shifted half a bubble when (r + g.par) is odd;
// a shifted row holds W - 1 bubbles. g.drop rows of ceiling push every row down (the sponge bar comes down).
(function (root) {
  'use strict';
  var G = {};
  G.W = 8;              // bubbles in a full row
  G.LIMIT = 12;         // a bubble in row r + drop >= LIMIT is over the line
  G.R3 = Math.sqrt(3);  // row height in radius units
  G.FIELD = 2 * G.W;    // board width

  // A grid: { rows: [[colour or -1]], par: 0 | 1, drop: 0.. }.
  G.make = function (par) { return { rows: [], par: par || 0, drop: 0 }; };
  G.shifted = function (g, r) { return ((r + g.par) & 1) === 1; };
  G.width = function (g, r) { return G.shifted(g, r) ? G.W - 1 : G.W; };
  G.ensure = function (g, r) {
    while (g.rows.length <= r) { var n = g.rows.length, row = []; for (var c = 0; c < G.width(g, n); c++) row.push(-1); g.rows.push(row); }
  };
  G.get = function (g, r, c) {
    if (r < 0 || c < 0 || r >= g.rows.length || c >= G.width(g, r)) return -1;
    var v = g.rows[r][c];
    return v == null ? -1 : v;
  };
  G.set = function (g, r, c, v) { G.ensure(g, r); g.rows[r][c] = v; };
  G.valid = function (g, r, c) { return r >= 0 && c >= 0 && c < G.width(g, r); };
  // Centre of a cell (x right, y down; the ceiling's lower edge is at y = drop * R3).
  G.cx = function (g, r, c) { return 1 + 2 * c + (G.shifted(g, r) ? 1 : 0); };
  G.cy = function (g, r) { return 1 + G.R3 * (r + g.drop); };
  G.ceil = function (g) { return G.R3 * g.drop; };

  // The 6 neighbours that exist on the board.
  G.neighbours = function (g, r, c) {
    var out = [], s = G.shifted(g, r), d = s ? [0, 1] : [-1, 0];
    function add(rr, cc) { if (G.valid(g, rr, cc)) out.push([rr, cc]); }
    add(r, c - 1); add(r, c + 1);
    add(r - 1, c + d[0]); add(r - 1, c + d[1]);
    add(r + 1, c + d[0]); add(r + 1, c + d[1]);
    return out;
  };

  // Same-colour group that holds (r, c).
  G.group = function (g, r, c) {
    var col = G.get(g, r, c), out = [], seen = {};
    if (col < 0) return out;
    var stack = [[r, c]];
    seen[r + ',' + c] = 1;
    while (stack.length) {
      var p = stack.pop();
      out.push(p);
      G.neighbours(g, p[0], p[1]).forEach(function (n) {
        var k = n[0] + ',' + n[1];
        if (!seen[k] && G.get(g, n[0], n[1]) === col) { seen[k] = 1; stack.push(n); }
      });
    }
    return out;
  };

  // Cells no longer joined to row 0 (the sponge bar), as [r, c, colour].
  G.floating = function (g) {
    var seen = {}, stack = [];
    if (g.rows.length) for (var c = 0; c < G.width(g, 0); c++) if (G.get(g, 0, c) >= 0) { seen['0,' + c] = 1; stack.push([0, c]); }
    while (stack.length) {
      var p = stack.pop();
      G.neighbours(g, p[0], p[1]).forEach(function (n) {
        var k = n[0] + ',' + n[1];
        if (!seen[k] && G.get(g, n[0], n[1]) >= 0) { seen[k] = 1; stack.push(n); }
      });
    }
    var out = [];
    for (var r = 0; r < g.rows.length; r++) for (var cc = 0; cc < G.width(g, r); cc++) {
      var v = G.get(g, r, cc);
      if (v >= 0 && !seen[r + ',' + cc]) out.push([r, cc, v]);
    }
    return out;
  };

  G.count = function (g) {
    var n = 0;
    g.rows.forEach(function (row) { row.forEach(function (v) { if (v >= 0) n++; }); });
    return n;
  };
  // Colours still on the board, in order.
  G.colours = function (g) {
    var has = {};
    g.rows.forEach(function (row) { row.forEach(function (v) { if (v >= 0) has[v] = 1; }); });
    return Object.keys(has).map(Number).sort(function (a, b) { return a - b; });
  };
  // Lowest row that holds a bubble, or -1.
  G.lowest = function (g) {
    for (var r = g.rows.length - 1; r >= 0; r--) if (g.rows[r].some(function (v) { return v >= 0; })) return r;
    return -1;
  };
  G.over = function (g) { var lo = G.lowest(g); return lo >= 0 && lo + g.drop >= G.LIMIT; };
  // Drop empty rows off the bottom of the array (keeps saves small).
  G.trim = function (g) { while (g.rows.length && !g.rows[g.rows.length - 1].some(function (v) { return v >= 0; })) g.rows.pop(); };

  // A new full row on top (Endless): every row moves down one; the shift pattern flips so old rows stay put.
  G.pushTop = function (g, row) {
    g.par ^= 1;
    var w = G.width(g, 0), out = [];
    for (var c = 0; c < w; c++) out.push(row[c] == null ? -1 : row[c]);
    g.rows.unshift(out);
  };

  G.clone = function (g) { return { rows: g.rows.map(function (r) { return r.slice(); }), par: g.par, drop: g.drop }; };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.SudsGrid = G;
})(typeof window !== 'undefined' ? window : globalThis);
