// Pip Swap bosses on screen (v1.198.0, offline-apps-design/match3-game/tiers): the art and words for belts (ps-belt.js),
// moths (ps-moth.js) and lids (ps-lid.js), the boss look on the map and in play. ui/*.js call window.PSBossUI at a few
// points: the moth piece, the board's top layer (belt arrows, lid glass), square labels, the steps' look and words.
// Light mode only (Pip Swap is art-led). No images, no fonts.
(function () {
  'use strict';
  var E = window.PipSwap, N = E.N;
  // a soft grey-violet moth on a dark square: a hole that walks
  function moth(g, x, y, s) {
    g.save();
    g.fillStyle = 'rgba(58,36,73,.86)'; g.fillRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2);
    g.fillStyle = '#c9bcd6'; g.strokeStyle = '#4a2f5e'; g.lineWidth = Math.max(1, s * 0.035);
    [-1, 1].forEach(function (d) {
      g.beginPath(); g.ellipse(x + d * s * 0.18, y - s * 0.04, s * 0.2, s * 0.26, d * 0.5, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(x + d * s * 0.15, y + s * 0.18, s * 0.12, s * 0.14, d * 0.3, 0, 7); g.fill(); g.stroke();
    });
    g.fillStyle = '#ffe28a'; [-1, 1].forEach(function (d) { g.beginPath(); g.arc(x + d * s * 0.2, y - s * 0.06, s * 0.06, 0, 7); g.fill(); });
    g.fillStyle = '#4a2f5e'; g.beginPath(); g.ellipse(x, y, s * 0.05, s * 0.24, 0, 0, 7); g.fill();
    g.restore();
  }
  // a gold chevron at the edge of a belt square, pointing to the square it turns to
  function chevron(g, x, y, s, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(232,184,48,.95)'; g.strokeStyle = '#7a5a12'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(s * 0.5, 0); g.lineTo(s * 0.36, -s * 0.11); g.lineTo(s * 0.36, s * 0.11); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  // glass over a lid's squares: a pale blue sheen and a brass frame with a clasp
  function lid(g, cells, ox, oy, s) {
    if (!cells.length) return;
    var r0 = 9, c0 = 9, r1 = -1, c1 = -1;
    g.save(); g.fillStyle = 'rgba(170,205,230,.38)';
    cells.forEach(function (i) { var r = Math.floor(i / N), c = i % N; r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); g.fillRect(ox + c * s, oy + r * s, s, s); });
    var x = ox + c0 * s + 2, y = oy + r0 * s + 2, w = (c1 - c0 + 1) * s - 4, h = (r1 - r0 + 1) * s - 4;
    g.strokeStyle = '#a0743c'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * 0.1, y + h * 0.35); g.lineTo(x + w * 0.35, y + h * 0.1); g.moveTo(x + w * 0.2, y + h * 0.45); g.lineTo(x + w * 0.45, y + h * 0.2); g.stroke();
    var cx = x + w / 2, cy = y; g.fillStyle = '#e8b830'; g.strokeStyle = '#7a5a12'; g.lineWidth = 1.5;
    g.beginPath(); g.rect(cx - s * 0.16, cy - s * 0.12, s * 0.32, s * 0.24); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx, cy, s * 0.05, 0, 7); g.fillStyle = '#7a5a12'; g.fill();
    g.restore();
  }
  function lidCells(S, b, k) { var L = b.lid || S.lid, out = []; for (var i = 0; i < N * N; i++) if (L[i] === k + 1) out.push(i); return out; }

  window.PSBossUI = {
    art: { moth: moth, chevron: chevron, lid: lid },
    piece: function (g, v, s) { if (v !== E.MOTH) return false; moth(g, 0, 0, s); return true; },
    // over the buttons: belt arrows, then the lids still shut
    over: function (g, S, b, ox, oy, s) {
      (S.belts || []).forEach(function (B) {
        B.cells.forEach(function (i, j) {
          var to = B.cells[(j + 1) % B.cells.length], x = ox + (i % N) * s + s / 2, y = oy + Math.floor(i / N) * s + s / 2;
          chevron(g, x, y, s, Math.atan2(Math.floor(to / N) - Math.floor(i / N), to % N - i % N));
        });
      });
      if (S.lid) (S.lids || []).forEach(function (L, k) { lid(g, lidCells(S, b, k), ox, oy, s); });
    },
    cell: function (S, i, bits) {
      (S.belts || []).forEach(function (B) { var j = B.cells.indexOf(i); if (j < 0) return; var to = B.cells[(j + 1) % B.cells.length]; bits.push('on the belt, turns to row ' + (Math.floor(to / N) + 1) + ' column ' + (to % N + 1)); });
      if (S.p[i] === E.MOTH) bits.push('a moth: a hole that walks');
      if (S.lid && S.lid[i]) bits.push('under a glass lid');
    },
    tag: function (s) { return s.type === 'lid' ? 'Lid lifted!' : s.type === 'moth' && s.molds.length ? 'Mildew left behind' : ''; },
    // the steps: belts and moths slide each piece one square (a moth's square swaps with the one it steps on)
    build: function (s, ui, key, fx) {
      if (s.type === 'belt' || s.type === 'moth') {
        s.moves.forEach(function (m) {
          var a = E.rc(m[0]), b = E.rc(m[1]);
          ui.cover[m[0]] = ui.cover[m[1]] = 1;
          ui.spr.push({ v: ui.view.p[m[0]], keys: [key(0, a[0], a[1]), key(0.3, b[0], b[1], { e: 'swap' })] });
          if (s.type === 'moth') ui.spr.push({ v: ui.view.p[m[1]], keys: [key(0, b[0], b[1]), key(0.3, a[0], a[1], { e: 'swap' })] });
        });
        (s.molds || []).forEach(function (i) { fx('fluff', 0.25, i, { life: 0.4 }); });
        ui.swapFelt = 0.3;
        return 0.32;
      }
      if (s.type === 'lid') { s.board.p.forEach(function (v, i) { if (ui.view && (ui.view.lid || []).length && !s.board.lid[i] && ui.view.lid[i]) fx('gleam', 0.03 * (i % N), i, { life: 0.5 }); }); return 0.55; }
      return -1;
    },
    summary: function (steps) { return steps.some(function (s) { return s.type === 'lid'; }) ? ['The lid lifted!'] : []; }
  };
})();
