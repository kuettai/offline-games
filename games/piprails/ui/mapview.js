// Pip Rails UI, part 2: the map as SVG (districts, links, stops, lines, rings, the preview) and taps on it.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, MAP = R.MAP, D = R.DATA;
  function f(n) { return Math.round(n * 1000) / 1000; }
  var TINT = { A: '#e9dcc0', B: '#e9dcc0', C: '#e9dcc0', E: '#e9dcc0', P: '#f6eed8', R: '#eef3dc', T: '#f6eed8', S: '#eef3dc',
    H: '#f6eed8', N: '#f6eed8', J: '#eef3dc', I: '#f6eed8', K: '#fff1c2' };
  function dAt(c, r) { return c < 0 || r < 0 || c > 9 || r > 9 ? '.' : D.districts[r][c]; }

  // Static layers, built once.
  var bottom = '', top = '';
  (function build() {
    var b = '<rect x="-0.7" y="-0.7" width="10.4" height="10.4" rx="0.35" fill="#cfe8f3"/>', c, r, d;
    // a few waves on the sea
    b += '<g stroke="#a9d3e6" stroke-width="0.05" fill="none" stroke-linecap="round"><path d="M-0.4 6.2q.2-.15.4 0t.4 0M8.9 3.2q.2-.15.4 0t.4 0M2.4 9.5q.2-.15.4 0t.4 0M6.6 9.5q.2-.15.4 0t.4 0M8.8 2.3q.2-.15.4 0"/></g>';
    for (r = 0; r < 10; r++) for (c = 0; c < 10; c++) {
      d = dAt(c, r);
      if (d === '.') continue;
      b += '<rect x="' + (c - 0.5) + '" y="' + (r - 0.5) + '" width="1.02" height="1.02" fill="' + TINT[d] + '"/>';
    }
    // district borders (yellow) and the coast (ink)
    var bd = '', co = '';
    for (r = 0; r < 10; r++) for (c = 0; c < 10; c++) {
      d = dAt(c, r);
      if (d === '.') continue;
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (v) {
        var e = dAt(c + v[0], r + v[1]);
        var x1 = c + (v[0] ? v[0] * 0.5 : -0.5), y1 = r + (v[1] ? v[1] * 0.5 : -0.5), x2 = c + (v[0] ? v[0] * 0.5 : 0.5), y2 = r + (v[1] ? v[1] * 0.5 : 0.5);
        var seg = 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2;
        if (e === '.') co += seg;
        else if (e !== d && (v[0] > 0 || v[1] > 0) && !(e === 'K' && d === 'K')) bd += seg;
      });
    }
    b += '<path d="' + bd + '" stroke="#e2a72e" stroke-width="0.07" stroke-linecap="round" fill="none"/>';
    b += '<path d="' + co + '" stroke="' + A.INK + '" stroke-width="0.035" stroke-linecap="round" fill="none" opacity=".55"/>';
    // district names, in a cell inside the district near its middle
    var names = '';
    Object.keys(D.names).forEach(function (L) {
      if (L === 'K') return;
      var pts = MAP.stops.filter(function (s) { return s.d === L; });
      var cx = pts.reduce(function (a, s) { return a + s.x; }, 0) / pts.length, cy = pts.reduce(function (a, s) { return a + s.y; }, 0) / pts.length;
      var best = null, bd2 = 1e9;
      for (var rr = -1; rr < 10; rr++) for (var cc = -1; cc < 10; cc++) {
        var inside = [[0, 0], [1, 0], [0, 1], [1, 1]].filter(function (q) { return dAt(cc + q[0], rr + q[1]) === L; }).length;
        if (inside < 2) continue;
        var dd = Math.pow(cc + 0.5 - cx, 2) + Math.pow(rr + 0.5 - cy, 2) - inside * 0.3;
        if (dd < bd2) { bd2 = dd; best = [cc + 0.5, rr + 0.5]; }
      }
      if (best) names += '<text x="' + best[0] + '" y="' + f(best[1] + 0.09) + '">' + U.esc(D.names[L] === 'Negeri Sembilan' ? 'N. Sembilan' : D.names[L]) + '</text>';
    });
    // dotted links
    var li = '';
    MAP.links.forEach(function (l) { var a = MAP.stops[l.a], z = MAP.stops[l.b]; li += 'M' + a.x + ' ' + a.y + 'L' + z.x + ' ' + z.y; });
    b += '<path d="' + li + '" stroke="#8d8a7e" stroke-width="0.045" stroke-dasharray="0.02 0.13" stroke-linecap="round" fill="none"/>';
    // flyovers: a little bridge in the middle of the cell
    MAP.flys.forEach(function (fl) {
      var x = fl.c + 0.5, y = fl.r + 0.5;
      b += '<path d="M' + f(x - 0.22) + ' ' + f(y + 0.12) + 'q.22-.3 .44 0" fill="none" stroke="#9a6b3f" stroke-width="0.07"/><path d="M' + f(x - 0.24) + ' ' + f(y + 0.12) + 'h.48" stroke="#9a6b3f" stroke-width="0.05"/>';
    });
    b += '<g class="dname" font-size="0.25" text-anchor="middle" fill="#6b6655" font-weight="700" stroke="#fffdf6" stroke-width="0.07" paint-order="stroke" stroke-linejoin="round">' + names + '</g>';
    bottom = b;
    // stops
    var t = '<rect x="3.62" y="3.62" width="1.76" height="1.76" rx="0.32" fill="#fff6d6" stroke="' + A.INK + '" stroke-width="0.06"/>' +
      '<path d="M4.22 4.75V4.05l.1-.25l.1.25V4.75M4.58 4.75V4.05l.1-.25l.1.25V4.75" fill="#c9ced6" stroke="' + A.INK + '" stroke-width="0.03"/>' +
      '<text x="4.5" y="5.12" font-size="0.27" text-anchor="middle" font-weight="700" fill="' + A.INK + '">KL Sentral</text>';
    MAP.stops.forEach(function (s) {
      if (s.hub) return;
      if (s.mon >= 0) {
        t += '<circle cx="' + s.x + '" cy="' + s.y + '" r="0.36" fill="#fff" stroke="' + A.INK + '" stroke-width="0.05"/>' + A.landmark(D.landmarks[s.mon].id, s.x, s.y, 0.56);
        return;
      }
      if (s.start) t += '<circle cx="' + s.x + '" cy="' + s.y + '" r="0.38" fill="#fff" stroke="' + A.LINE[s.start] + '" stroke-width="0.11"/>';
      t += A.shape(s.sym, s.x, s.y, 0.5, 0.05);
    });
    top = t;
  })();

  // Draw the map into svg for sheet S (may be null: the bare map). o: { moves, preview, color }.
  U.drawMap = function (svg, S, o) {
    o = o || {};
    var dyn = '';
    if (S) S.lines.forEach(function (L, i) {
      var col = A.LINE[S.order[i]];
      L.forEach(function (id) {
        var l = MAP.links[id], a = MAP.stops[l.a], z = MAP.stops[l.b];
        var seg = 'x1="' + a.x + '" y1="' + a.y + '" x2="' + z.x + '" y2="' + z.y + '"';
        if (l.fly >= 0) dyn += '<line ' + seg + ' stroke="#fff" stroke-width="0.3" stroke-linecap="round"/>';
        dyn += '<line class="seg" data-link="' + id + '" ' + seg + ' stroke="' + col + '" stroke-width="0.17" stroke-linecap="round"/>';
      });
    });
    var ring = '', col = o.color || A.INK;
    var seen = {};
    (o.moves || []).forEach(function (m) {
      if (seen[m.to]) return; seen[m.to] = 1;
      var s = MAP.stops[m.to];
      var r = s.hub ? 1.0 : 0.45;
      ring += s.hub ? '<rect class="ring" x="3.5" y="3.5" width="2" height="2" rx="0.4" fill="none" stroke="' + col + '" stroke-width="0.08" stroke-dasharray="0.18 0.1"/>'
        : '<circle class="ring" data-stop="' + m.to + '" cx="' + s.x + '" cy="' + s.y + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="0.08" stroke-dasharray="0.18 0.1"/>';
    });
    var pv = '';
    if (o.preview) {
      var l = MAP.links[o.preview.link], a = MAP.stops[o.preview.from], z = MAP.stops[o.preview.to];
      pv = '<g class="preview"><line x1="' + a.x + '" y1="' + a.y + '" x2="' + z.x + '" y2="' + z.y + '" stroke="' + col + '" stroke-width="0.13" stroke-dasharray="0.2 0.14" stroke-linecap="round"/>' +
        (z.hub ? '<rect x="3.45" y="3.45" width="2.1" height="2.1" rx="0.42" fill="' + col + '" fill-opacity=".22" stroke="' + col + '" stroke-width="0.12"/>'
          : '<circle cx="' + z.x + '" cy="' + z.y + '" r="0.47" fill="' + col + '" fill-opacity=".25" stroke="' + col + '" stroke-width="0.12"/>') + '</g>';
    }
    // ends of the current line: a small dot
    var ends = '';
    if (S && S.phase === 'play') R.ends(S).forEach(function (e) { var s = MAP.stops[e]; if (!s.hub) ends += '<circle cx="' + s.x + '" cy="' + f(s.y - 0.42) + '" r="0.07" fill="' + col + '"/>'; });
    svg.innerHTML = bottom + dyn + top + ring + pv + ends;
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
  // The animated draw of the newest segment (Effects on, no reduced motion).
  U.animateLast = function (svg, lid) {
    if (!window.FX || !FX.on() || FX.reduced()) return;
    var el = svg.querySelector('.seg[data-link="' + lid + '"]');
    if (!el || !el.animate) return;
    var l = MAP.links[lid], a = MAP.stops[l.a], z = MAP.stops[l.b], len = Math.hypot(a.x - z.x, a.y - z.y);
    el.style.strokeDasharray = len; el.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out' });
  };
})(typeof window !== 'undefined' ? window : globalThis);
