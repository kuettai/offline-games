// Pip Farm scenery art (v1.346.0, offline-apps-design/new-ideas/pipfarm-field-plants): canvas drawings only, no state
// and no rules. Each field look gets its own backdrop (the hills, trees and ground at the bottom of the sky) and its own
// edge strip (the plants along the bottom of the farm, behind the fence). Bold Pop: one navy ink, flat bright fills.
// Meadow's backdrop stays in ui/art.js (today's hills). Used by ui/art.js (sky) and ui/scenery.js (the edge strip).
(function (root) {
  'use strict';
  var A = root.PipFarmArt, TAU = Math.PI * 2, NAVY = A.NAVY, C = A.C, ink = A.ink, rnd = A.rnd;
  var RED = '#ff4d5e', LEAF = '#3fcf6a', GRASS = '#7ee06a', SAND = '#ffe36e', WOOD = '#ffb547', BARK = '#c68660';
  // Night: every fill a step towards navy, like today's night hills.
  function tone(c, night) { return night ? A.mix(c, NAVY, 0.22) : c; }
  function hill(g, w, h, y0, a, b, fill) {
    g.beginPath(); g.moveTo(-4, h - y0); g.quadraticCurveTo(w * 0.25, h - a, w * 0.5, h - y0 - 4); g.quadraticCurveTo(w * 0.75, h - b, w + 4, h - y0 + 2);
    g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.closePath(); ink(g, fill, 2);
  }
  function ground(g, w, h, top, fill) {
    g.beginPath(); g.moveTo(-4, h - top); g.quadraticCurveTo(w * 0.5, h - top - 10, w + 4, h - top + 2); g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.closePath();
    ink(g, fill, 2);
  }
  function dot(g, x, y, r, fill, lw) { g.beginPath(); g.arc(x, y, r, 0, TAU); ink(g, fill, lw || 1.2); }
  function flower(g, x, y, r, fill) {
    for (var i = 0; i < 5; i++) { var a = i * TAU / 5; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, 0, TAU); ink(g, fill, 1); }
    g.beginPath(); g.arc(x, y, r * 0.7, 0, TAU); ink(g, C.lemon, 1);
  }
  // A round-crowned fruit tree: trunk foot at (x, y), size s; fruit colour, n fruit, and blossom (pink flowers).
  function fruitTree(g, x, y, s, leaf, fruit, n, bloom, seed, night) {
    g.beginPath(); g.moveTo(x - s * 0.08, y); g.lineTo(x - s * 0.06, y - s * 0.55); g.lineTo(x + s * 0.06, y - s * 0.55); g.lineTo(x + s * 0.08, y); g.closePath(); ink(g, tone(BARK, night), 1.8);
    g.beginPath(); g.arc(x - s * 0.22, y - s * 0.72, s * 0.3, 0, TAU); g.arc(x + s * 0.22, y - s * 0.74, s * 0.32, 0, TAU); g.arc(x, y - s * 0.98, s * 0.34, 0, TAU);
    ink(g, tone(leaf, night), 2, 2);
    g.beginPath(); g.arc(x - s * 0.22, y - s * 0.72, s * 0.3, 0, TAU); g.fillStyle = tone(leaf, night); g.fill();
    g.beginPath(); g.arc(x + s * 0.22, y - s * 0.74, s * 0.32, 0, TAU); g.fill();
    for (var i = 0; i < n; i++) {
      var fx = x + (rnd(seed + i) - 0.5) * s * 0.9, fy = y - s * (0.6 + rnd(seed + i + 20) * 0.5);
      if (bloom && i % 2) flower(g, fx, fy, s * 0.045, C.pink);
      else dot(g, fx, fy, s * 0.075, tone(fruit, night));
    }
  }
  function palm(g, x, y, s, lean, night) {
    var tx = x + lean * s * 0.5, ty = y - s;
    g.beginPath(); g.moveTo(x - s * 0.07, y); g.quadraticCurveTo(x + lean * s * 0.1, y - s * 0.5, tx - s * 0.04, ty); g.lineTo(tx + s * 0.04, ty);
    g.quadraticCurveTo(x + lean * s * 0.1 + s * 0.08, y - s * 0.5, x + s * 0.07, y); g.closePath(); ink(g, tone(WOOD, night), 1.8);
    [-2.6, -2.0, -1.2, -0.5, 0.1].forEach(function (a) {
      var ex = tx + Math.cos(a) * s * 0.55, ey = ty + Math.sin(a) * s * 0.35 + s * 0.12;
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + ex) / 2, ty - s * 0.22, ex, ey);
      g.quadraticCurveTo((tx + ex) / 2, ty - s * 0.05, tx, ty); ink(g, tone(LEAF, night), 1.6);
    });
    dot(g, tx - s * 0.05, ty + s * 0.05, s * 0.06, tone(BARK, night)); dot(g, tx + s * 0.06, ty + s * 0.06, s * 0.06, tone(BARK, night));
  }
  function reed(g, x, y, s, sway, night) {
    g.strokeStyle = NAVY; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sway, y - s * 0.5, x + sway * 1.6, y - s); g.stroke();
    g.strokeStyle = tone(C.lime, night); g.lineWidth = 1.3; g.stroke();
    g.beginPath(); g.ellipse(x + sway * 1.5, y - s * 0.86, s * 0.08, s * 0.18, sway * 0.05, 0, TAU); ink(g, tone(BARK, night), 1.2);
  }
  function lantern(g, x, y, s) {
    g.strokeStyle = NAVY; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - s * 0.9); g.lineTo(x, y + s * 0.9); g.stroke();
    g.beginPath(); g.ellipse(x, y, s * 0.62, s * 0.5, 0, 0, TAU); ink(g, RED, 1.4, 1.2);
    g.beginPath(); g.rect(x - s * 0.3, y - s * 0.62, s * 0.6, s * 0.18); ink(g, C.lemon, 1);
    g.beginPath(); g.rect(x - s * 0.3, y + s * 0.45, s * 0.6, s * 0.18); ink(g, C.lemon, 1);
    g.strokeStyle = NAVY; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - s * 0.45); g.lineTo(x, y + s * 0.45); g.stroke();
  }
  function spark(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.3, y - r * 0.3); g.lineTo(x + r, y); g.lineTo(x + r * 0.3, y + r * 0.3);
    g.lineTo(x, y + r); g.lineTo(x - r * 0.3, y + r * 0.3); g.lineTo(x - r, y); g.lineTo(x - r * 0.3, y - r * 0.3); g.closePath(); ink(g, C.lemon, 1.1);
  }
  function shell(g, x, y, s, fill) {
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, s, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); ink(g, fill, 1.2);
    g.strokeStyle = NAVY; g.lineWidth = 0.9; g.beginPath();
    for (var i = 1; i < 4; i++) { var a = Math.PI * (1.05 + 0.225 * i); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
    g.stroke();
  }
  function star(g, x, y, r, fill) {
    g.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); ink(g, fill, 1.2);
  }
  function waves(g, x0, x1, y, step, lw) {
    g.strokeStyle = NAVY; g.lineWidth = lw || 1.4; g.lineCap = 'round'; g.beginPath();
    for (var x = x0; x < x1; x += step) { g.moveTo(x, y); g.quadraticCurveTo(x + step * 0.25, y - step * 0.22, x + step * 0.5, y); }
    g.stroke();
  }

  // ---- backdrops: the bottom of the sky (h is the sky's height; buildings stand on the last 20 px) ----
  var backdrop = {
    orchard: function (g, w, h, night) {
      hill(g, w, h, 30, 60, 56, tone(C.mint, night));
      var n = Math.max(4, Math.round(w / 70));
      for (var i = 0; i < n; i++) fruitTree(g, w * (i + 0.5) / n + (rnd(i + 3) - 0.5) * 14, h - 30 - rnd(i) * 4, 24 + rnd(i + 7) * 6, LEAF, RED, 6, true, i * 11, night);
      ground(g, w, h, 24, tone(GRASS, night));
      for (var t = 0; t < 12; t++) dot(g, rnd(t + 70) * w, h - 6 - rnd(t + 90) * 12, 1.8, C.pink, 1);
    },
    paddy: function (g, w, h, night) {
      // three stepped terraces, each edged with a water line
      [[52, 0.0, '#9fe05a'], [40, 0.35, C.lime], [28, 0.7, '#c9f76a']].forEach(function (t, k) {
        var y = h - t[0];
        g.beginPath(); g.moveTo(-4, y + 4); g.quadraticCurveTo(w * 0.3, y - 6 + k * 2, w * 0.6, y + 1); g.quadraticCurveTo(w * 0.85, y + 6, w + 4, y - 2);
        g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.closePath(); ink(g, tone(t[2], night), 2);
        g.strokeStyle = tone(C.sky, night); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, y + 8); g.quadraticCurveTo(w * 0.3, y - 2 + k * 2, w * 0.6, y + 5);
        g.quadraticCurveTo(w * 0.85, y + 10, w + 4, y + 2); g.stroke();
        g.strokeStyle = NAVY; g.lineWidth = 1.2; g.beginPath();
        for (var r = 0; r < 18; r++) { var rx = ((r + t[1] * 7) / 18) * w, ry = y + 14 + rnd(r + k * 30) * 6; g.moveTo(rx, ry); g.lineTo(rx - 2, ry - 5); g.moveTo(rx, ry); g.lineTo(rx + 2, ry - 5); }
        g.stroke();
      });
      palm(g, w * 0.93, h - 34, 34, -0.4, night);
      for (var i = 0; i < 6; i++) reed(g, w * (0.05 + i * 0.17) + rnd(i) * 8, h - 2, 14 + rnd(i + 4) * 5, (rnd(i + 9) - 0.5) * 5, night);
    },
    seaside: function (g, w, h, night) {
      var sy = h - 52;
      g.beginPath(); g.rect(-4, sy, w + 8, 30); ink(g, tone(C.sky, night), 2);
      g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
      for (var x = 4; x < w; x += 26) { g.moveTo(x, sy + 9 + (x % 3)); g.quadraticCurveTo(x + 6, sy + 5, x + 12, sy + 9); }
      g.stroke();
      // a small sail
      var bx = w * 0.56;
      g.beginPath(); g.moveTo(bx - 10, sy + 4); g.lineTo(bx + 10, sy + 4); g.lineTo(bx + 6, sy + 9); g.lineTo(bx - 6, sy + 9); g.closePath(); ink(g, tone(C.pink, night), 1.4);
      g.beginPath(); g.moveTo(bx, sy + 3); g.lineTo(bx, sy - 14); g.lineTo(bx + 9, sy + 1); g.closePath(); ink(g, '#ffffff', 1.4);
      palm(g, w * 0.07, h - 22, 40, 0.5, night); palm(g, w * 0.76, h - 24, 34, -0.3, night);
      ground(g, w, h, 26, tone(SAND, night));
      for (var s = 0; s < 7; s++) shell(g, rnd(s + 50) * w, h - 3 - rnd(s + 60) * 8, 3.2, s % 2 ? C.pink : '#ffffff');
      g.fillStyle = NAVY; for (var d = 0; d < 20; d++) { g.beginPath(); g.arc(rnd(d + 30) * w, h - 2 - rnd(d + 40) * 16, 0.8, 0, TAU); g.fill(); }
    },
    mandarin: function (g, w, h, night) {
      hill(g, w, h, 30, 60, 58, tone(C.mint, night));
      var n = Math.max(3, Math.round(w / 90));
      for (var i = 0; i < n; i++) fruitTree(g, w * (i + 0.5) / n + (rnd(i + 5) - 0.5) * 12, h - 30 - rnd(i) * 4, 26, '#2fbf6a', C.orange, 8, false, i * 13 + 4, night);
      ground(g, w, h, 24, tone(GRASS, night));
      // a lantern string across the top of the sky
      g.strokeStyle = NAVY; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-2, 4); g.quadraticCurveTo(w * 0.5, 22, w + 2, 4); g.stroke();
      var m = Math.max(5, Math.round(w / 60));
      for (var k = 0; k < m; k++) { var p = (k + 0.5) / m, lx = p * w, ly = 4 + 2 * p * (1 - p) * 18 + 8; lantern(g, lx, ly, 6); }
      for (var s = 0; s < 8; s++) spark(g, rnd(s + 80) * w, h - 6 - rnd(s + 85) * 12, 3);
    }
  };

  // ---- the edge strip (w x h, about 20 px): plants and things along the bottom of the farm ----
  var edge = {
    meadow: function (g, w, h) {
      g.fillStyle = C.lime; g.fillRect(0, 0, w, h);
      g.strokeStyle = NAVY; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath();
      for (var t = 0; t < w / 7; t++) { var x = t * 7 + rnd(t) * 4, y = h - 1; g.moveTo(x, y); g.lineTo(x - 2, y - 6 - rnd(t + 3) * 4); g.moveTo(x, y); g.lineTo(x + 2, y - 5 - rnd(t + 6) * 3); }
      g.stroke();
      var F = [C.pink, '#ffffff', C.lemon, C.violet];
      for (var i = 0; i < w / 24; i++) flower(g, 10 + i * 24 + rnd(i) * 8, 6 + rnd(i + 2) * 5, 2.2, F[i % 4]);
    },
    orchard: function (g, w, h) {
      g.fillStyle = GRASS; g.fillRect(0, 0, w, h);
      g.beginPath();
      for (var x = -6; x < w + 14; x += 14) g.arc(x + 7, h - 4, 9, 0, TAU);
      g.rect(-6, h - 4, w + 20, 8); ink(g, LEAF, 1.8);
      g.beginPath(); g.rect(-6, h - 4, w + 20, 8); g.fillStyle = LEAF; g.fill();
      for (var i = 0; i < w / 14; i++) { var fx = 6 + i * 14 + rnd(i) * 4, fy = h - 8 - rnd(i + 3) * 5; if (i % 3 === 1) flower(g, fx, fy, 1.8, C.pink); else if (i % 3 === 2) dot(g, fx, fy, 2.4, RED, 1); }
    },
    paddy: function (g, w, h) {
      g.fillStyle = C.sky; g.fillRect(0, 0, w, h);
      waves(g, 2, w, h - 3, 12, 1.2); waves(g, 8, w, h - 10, 16, 1);
      for (var i = 0; i < w / 11; i++) {
        var x = 4 + i * 11 + rnd(i) * 5, s = 12 + rnd(i + 5) * 6;
        if (i % 4 === 2) reed(g, x, h, s + 4, (rnd(i + 9) - 0.5) * 4, false);
        else {
          g.strokeStyle = NAVY; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h); g.lineTo(x - 3, h - s * 0.7); g.moveTo(x, h); g.lineTo(x + 3, h - s * 0.6); g.stroke();
          g.strokeStyle = C.lime; g.lineWidth = 1.2; g.stroke();
        }
      }
    },
    seaside: function (g, w, h) {
      g.fillStyle = SAND; g.fillRect(0, 0, w, h);
      g.beginPath(); g.moveTo(-2, h - 5);
      for (var x = -2; x < w + 12; x += 12) g.quadraticCurveTo(x + 6, h - 9, x + 12, h - 5);
      g.lineTo(w + 12, h + 2); g.lineTo(-2, h + 2); g.closePath(); ink(g, C.sky, 1.4);
      g.fillStyle = NAVY; for (var d = 0; d < w / 6; d++) { g.beginPath(); g.arc(rnd(d + 30) * w, 2 + rnd(d + 40) * (h - 10), 0.8, 0, TAU); g.fill(); }
      for (var i = 0; i < w / 30; i++) {
        var sx = 12 + i * 30 + rnd(i) * 8, sy = h - 9;
        if (i % 3 === 1) star(g, sx, sy - 2, 4.4, C.orange); else shell(g, sx, sy, 4.6, i % 3 ? C.pink : '#ffffff');
      }
    },
    mandarin: function (g, w, h) {
      g.fillStyle = GRASS; g.fillRect(0, 0, w, h);
      for (var i = 0; i < w / 40; i++) {
        var x = 18 + i * 40, y = h;
        g.beginPath(); g.moveTo(x - 6, y - 8); g.lineTo(x + 6, y - 8); g.lineTo(x + 4.5, y); g.lineTo(x - 4.5, y); g.closePath(); ink(g, RED, 1.3);
        g.beginPath(); g.rect(x - 7, y - 10, 14, 2.6); ink(g, C.lemon, 1);
        g.beginPath(); g.arc(x, y - 15, 6.2, 0, TAU); ink(g, '#2fbf6a', 1.4, 1);
        dot(g, x - 2.6, y - 16, 1.9, C.orange, 0.9); dot(g, x + 2.8, y - 14, 1.9, C.orange, 0.9); dot(g, x + 0.4, y - 19.4, 1.7, C.orange, 0.9);
        if (x + 20 < w) { spark(g, x + 20, h - 10, 2.8); }
      }
    }
  };
  function drawEdge(g, w, h, look) { (edge[look] || edge.meadow)(g, w, h); }

  A.backdrop = backdrop;
  A.scenery = { edge: drawEdge, LOOKS: ['meadow', 'orchard', 'paddy', 'seaside', 'mandarin'], lantern: lantern, palm: palm, fruitTree: fruitTree, reed: reed, shell: shell, star: star, flower: flower };
})(typeof window !== 'undefined' ? window : globalThis);
