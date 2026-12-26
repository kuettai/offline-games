// Pip Rails art, part 4: a tiny picture of each map's rule (the world banner) and its example turn (the help sheet).
// Our own simple drawings in the map's colours, light only. Drawing only: the numbers come from the map table.
(function (root) {
  'use strict';
  var A = root.RailsArt, INK = A.INK, L = A.LINE;
  var STAIRC = { sa: '#e0a21b', sb: '#3f7fd0', sc: '#8a4fc6' };
  function svg(w, h, label, inner) {
    return '<svg class="rpic" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '"><rect width="' + w + '" height="' + h + '" rx="8" fill="#f6efdc"/>' + inner + '</svg>';
  }
  function line(pts, col, dash) {
    return '<path d="M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + '" fill="none" stroke="' + col + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function guide(x1, y1, x2, y2) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="#8d8a7e" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>'; }
  function stop(x, y, t) { return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>' + (t ? A.shape(t, x, y, 11, 1) : ''); }
  function mon(x, y, id) { return '<circle cx="' + x + '" cy="' + y + '" r="9.5" fill="#fff" stroke="' + INK + '" stroke-width="1.8"/>' + A.landmark(id, x, y, 15); }
  function gapDot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#fff" stroke="#c9c2ab" stroke-width="1.2"/>'; }
  function txt(x, y, s, col, size) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 12) + '" font-weight="700" text-anchor="middle" fill="' + (col || INK) + '">' + s + '</text>'; }
  function no(x, y) { return txt(x, y, '\u2715', '#d9483b', 15); }
  function sea(y, h, M) { return '<rect x="0" y="' + y + '" width="400" height="' + h + '" fill="' + (M.look ? M.look.sea : '#a9d6ea') + '"/>'; }
  function bridge(x, y, h) { return '<rect x="' + (x - 8) + '" y="' + y + '" width="16" height="' + h + '" fill="#8a5a32"/><rect x="' + (x - 5) + '" y="' + y + '" width="10" height="' + h + '" fill="#d7a86e"/>'; }
  function wall(y, h) { return '<rect x="0" y="' + y + '" width="400" height="' + h + '" fill="#d3e9f2"/><path d="M0 ' + y + 'H400M0 ' + (y + h) + 'H400" stroke="#8fb4c6" stroke-width="1.5"/>'; }
  function stair(x1, y1, x2, y2, tag, on) {
    var d = 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2;
    return '<g opacity="' + (on ? 1 : 0.35) + '"><path d="' + d + '" stroke="' + STAIRC[tag] + '" stroke-width="9" stroke-linecap="round"/><path d="' + d + '" stroke="#fff" stroke-width="5" stroke-dasharray="2 4"/></g>';
  }
  var W = 96, H = 64;
  // The banner picture: the rule in one look.
  A.rulePic = function (M) {
    var flyPts = (root.Rails && root.Rails.FLY) ? root.Rails.FLY[2] : 6;
    if (!M.rule) return svg(W, H, 'Two lines cross at a flyover', guide(12, 10, 84, 54) + guide(12, 54, 84, 10) +
      line([[12, 10], [84, 54]], L.blue) + line([[12, 54], [84, 10]], L.orange) + A.flyover(48, 32, 20) + stop(12, 10, 'd') + stop(84, 54, 'k') + stop(12, 54, 'w') + stop(84, 10, 'b') + txt(48, 60, '+' + flyPts, INK, 11));
    if (M.rule === 'gyms') return svg(W, H, 'Arenas 3, 4 and 5 on one line', line([[10, 44], [30, 22], [52, 40], [80, 20]], L.green) + mon(14, 40, 'a3') + mon(36, 22, 'a4') + mon(62, 38, 'a5') + txt(84, 44, '+' + 3 * M.chainPts, INK, 13));
    if (M.rule === 'bridges') return svg(W, H, 'A line crosses the water on a bridge', sea(26, 12, M) + bridge(48, 22, 20) + line([[48, 8], [48, 56]], L.blue) + stop(48, 8, 'd') + stop(48, 56, 'w') + txt(76, 18, '+' + M.tollPts, INK, 13));
    if (M.rule === 'gates') return svg(W, H, 'One line goes through the gate; a second line may not', wall(26, 12) + line([[30, 6], [30, 58]], L.blue) + mon(30, 32, 'gate') + line([[66, 6], [66, 24]], L.orange, true) + stop(66, 56, 'k') + no(66, 37));
    if (M.rule === 'stairs') return svg(W, H, 'Three sets of stairs cross the lake; one is open', '<ellipse cx="48" cy="32" rx="40" ry="22" fill="#a9d6ea"/>' +
      stair(14, 32, 82, 32, 'sa', true) + stair(34, 12, 34, 52, 'sb') + stair(60, 12, 72, 52, 'sc') + txt(82, 14, '+' + M.stairPts, INK, 13));
    return '';
  };
  // The help sheet's example turn, a bit bigger.
  var EW = 160, EH = 96;
  A.ruleExample = function (M) {
    var s;
    if (!M.rule) {
      s = guide(16, 48, 144, 48) + guide(16, 48, 80, 12) + line([[6, 48], [16, 48]], L.blue) + line([[16, 48], [144, 48]], L.blue, true) +
        stop(16, 48, 'w') + gapDot(80, 48) + stop(144, 48, 'd') + stop(80, 12, 'k') + txt(80, 82, M.shapeNames.d + ' card', INK, 11);
      return svg(EW, EH, 'A Durian card: the blue line runs straight through a gap to the next Durian stop', s);
    }
    if (M.rule === 'gyms') {
      s = line([[14, 60], [50, 28], [92, 60], [144, 30]], L.green) + mon(18, 56, 'a2') + mon(50, 28, 'a3') + mon(96, 58, 'a7') + mon(142, 30, 'a8') + txt(80, 88, 'runs 2-3 and 7-8: one counts, +' + 2 * M.chainPts, INK, 9);
      return svg(EW, EH, 'A line visits arenas 2, 3, 7 and 8: two runs of 2, only one counts', s);
    }
    if (M.rule === 'bridges') {
      s = sea(40, 16, M) + bridge(44, 34, 28) + bridge(116, 34, 28) + line([[44, 10], [44, 86]], L.blue) + stop(44, 10, 'd') + stop(44, 86, 'w') + txt(64, 26, '+' + M.tollPts, INK, 12) +
        line([[96, 10], [116, 30]], L.orange, true) + stop(96, 10, 'k') + no(132, 74) + txt(116, 92, 'taken', '#d9483b', 9);
      return svg(EW, EH, 'Blue crosses on a bridge for +' + M.tollPts + '; the other bridge is taken, so orange may not use it', s);
    }
    if (M.rule === 'gates') {
      s = wall(40, 16) + line([[40, 8], [40, 84]], L.blue) + mon(40, 48, 'gate') + line([[96, 84], [120, 62]], L.orange) + mon(124, 48, 'gate2') + line([[124, 48], [124, 8]], L.orange) +
        line([[70, 84], [40, 62]], L.green, true) + no(58, 72) + stop(96, 84, 'k') + stop(70, 84, 'b');
      return svg(EW, EH, 'Blue holds one gate and orange the other; green cannot cross', s);
    }
    if (M.rule === 'stairs') {
      s = '<ellipse cx="80" cy="48" rx="66" ry="32" fill="#a9d6ea"/>' + stair(20, 48, 140, 48, 'sa') + stair(56, 18, 56, 78, 'sb', true) + stair(104, 18, 116, 78, 'sc') +
        line([[56, 6], [56, 90]], L.green) + stop(56, 8, 'w') + stop(56, 88, 'd') + txt(78, 14, 'Moon: +' + M.stairPts, INK, 10);
      return svg(EW, EH, 'Round 2: the Moon stairs are open; green crosses on them for +' + M.stairPts, s);
    }
    return '';
  };
})(typeof window !== 'undefined' ? window : globalThis);
