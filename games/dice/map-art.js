// Pip Climb map background art, one stage per floor. Rough.js pencil style, like art.js.
// MapArt.draw(svg, stage, nodes, edges, bossNode) puts one <g class="bg"> first in the map SVG
// (viewBox 0 0 300 400; v1.47.0: 6 rows, was 340). Bottom of the map is the stage's first place, top is the second,
// they blend across the middle. One hue per stage, three shades. Fixed seeds: same art every time.
// MapArt.gate(bossG, stage) adds the boss place's door inside the boss node, between its square
// and its icon. Stage 1: fort gate. Stage 2: sand temple door. Stage '3b' (floor 3): black lava gate.
// Light mode only, static (no motion), no outside requests.
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var W = 300, H = 400, INK = '#111111', PAPER = '#ebebe8';

  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function el(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function segDist(px, py, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], t = ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy);
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  // shortcut: rounds rough's path numbers to whole pixels to keep the live DOM small (map is ~366 css px wide, so 1 unit ~1.2 px).
  function trim(g) {
    g.querySelectorAll('path').forEach(function (p) {
      p.setAttribute('d', p.getAttribute('d').replace(/-?\d+\.\d+/g, function (n) { return String(Math.round(+n)); }));
    });
    return g;
  }
  function hatch(c, x) { var b = { fill: c, fillStyle: 'hachure', hachureGap: 2.4, fillWeight: .8 }; for (var k in x) b[k] = x[k]; return b; }

  // ---------- Painters. Each gets (p, it, k): p = the item's <g>, it = {x, y, s, t, side},
  // k = {rc, o, c, r, clear}. "low" paints the bottom place, "high" the top place.

  // Stage 1: grassland / forest.
  function grassLow(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o;
    if (k.r() < .7) tuft(p, k, x, y, s, c[1]);
    else p.appendChild(rc.ellipse(x, y - s * .35, s * 1.6, s * .9, o(hatch(c[0], { stroke: c[1], hachureGap: 2.6 }))));
  }
  function forestHigh(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o;
    if (it.t < .62 || k.r() < .25) {                           // round leafy tree (the edge of the wood)
      p.appendChild(rc.line(x, y, x, y - s * .55, o({ stroke: c[2], strokeWidth: 1.4 })));
      p.appendChild(rc.circle(x, y - s * .75, s * .95, o(hatch(c[1], { stroke: c[2], hachureAngle: -50 }))));
    } else {                                                   // pine (deep wood)
      p.appendChild(rc.line(x, y, x, y - s * .3, o({ stroke: c[2], strokeWidth: 1.4 })));
      p.appendChild(rc.polygon([[x - s * .45, y - s * .25], [x + s * .45, y - s * .25], [x, y - s * 1.25]],
        o(hatch(it.t > .8 ? c[2] : c[1], { stroke: c[2], hachureGap: 2.2, fillWeight: .9, hachureAngle: 60 }))));
    }
  }
  function tuft(p, k, x, y, s, col) {
    var n = 3 + (k.r() * 2 | 0);
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (i - (n - 1) / 2) * .38;
      p.appendChild(k.rc.line(x, y, x + Math.cos(a) * s, y + Math.sin(a) * s, k.o({ stroke: col, strokeWidth: 1.1 })));
    }
  }

  // Stage 2: oasis / desert.
  function oasisLow(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o, q = k.r();
    if (q < .16 && it.side > .45 && k.clear(x, y - s * 1.2, s * 1.1)) {   // palm
      var h = s * 2.6, lean = (x < 150 ? -1 : 1) * s * .5, tx = x + lean, ty = y - h;
      p.appendChild(rc.path('M' + x + ' ' + y + ' Q' + (x + lean * .1) + ' ' + (y - h * .6) + ' ' + tx + ' ' + ty, o({ stroke: c[2], strokeWidth: 1.6 })));
      [-2.7, -2.1, -1.5, -.9, -.35].forEach(function (a) {
        var ex = tx + Math.cos(a) * s * 1.3, ey = ty + Math.sin(a) * s * .9 + s * .55;
        p.appendChild(rc.path('M' + tx + ' ' + ty + ' Q' + (tx + Math.cos(a) * s * .8) + ' ' + (ty + Math.sin(a) * s * .9 - s * .2) + ' ' + ex + ' ' + ey, o({ stroke: c[2], strokeWidth: 1.2 })));
      });
    } else if (q < .5) {                                        // reeds, one with a seed head
      var n = 3 + (k.r() * 2 | 0);
      for (var i = 0; i < n; i++) {
        var dx = (i - (n - 1) / 2) * s * .32, top = y - s * (1 + k.r() * .5);
        p.appendChild(rc.line(x + dx * .4, y, x + dx, top, o({ stroke: c[1], strokeWidth: 1.1 })));
        if (i === 1) p.appendChild(rc.ellipse(x + dx, top + 1.5, 2, 4.4, o({ stroke: c[2], strokeWidth: .8, fill: c[2], fillStyle: 'solid' })));
      }
    } else tuft(p, k, x, y, s * .85, c[1]);                    // dry grass
  }
  function desertHigh(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o, q = k.r();
    var w = s * 2.1;
    if (q < .6 && !(k.clear(x - w, y, 2) && k.clear(x + w, y, 2))) w = s * 1.1;
    if (q < .6 && k.clear(x - w, y, 2) && k.clear(x + w, y, 2)) {   // dune: a long low crest, a shadow line on its lee side
      var hgt = w * .32, cx = x + w * .25;
      p.appendChild(rc.path('M' + (x - w) + ' ' + y + ' Q' + (cx - w * .3) + ' ' + (y - hgt * 1.6) + ' ' + cx + ' ' + (y - hgt) + ' Q' + (x + w * .6) + ' ' + (y - hgt * .4) + ' ' + (x + w) + ' ' + y, o({ stroke: c[2], strokeWidth: 1.1, roughness: .8 })));
      p.appendChild(rc.path('M' + (cx + 1) + ' ' + (y - hgt + 2) + ' Q' + (cx + w * .2) + ' ' + (y - hgt * .2) + ' ' + (cx + w * .5) + ' ' + (y - 1), o({ stroke: c[1], strokeWidth: 1, roughness: .6 })));
    } else if (q < .72) {                                        // rock
      var rs = s * .55;
      p.appendChild(rc.polygon([[x - rs, y], [x - rs * .7, y - rs * .8], [x + rs * .1, y - rs], [x + rs, y - rs * .4], [x + rs * .9, y]],
        o(hatch(c[1], { stroke: c[2], hachureAngle: -40 }))));
    } else {                                                    // cactus
      var ch = s * 1.3;
      p.appendChild(rc.line(x, y, x, y - ch, o({ stroke: c[2], strokeWidth: 2.2 })));
      p.appendChild(rc.path('M' + x + ' ' + (y - ch * .45) + ' H' + (x - s * .4) + ' V' + (y - ch * .8), o({ stroke: c[2], strokeWidth: 1.6 })));
      p.appendChild(rc.path('M' + x + ' ' + (y - ch * .6) + ' H' + (x + s * .35) + ' V' + (y - ch * .9), o({ stroke: c[2], strokeWidth: 1.6 })));
    }
  }
  // The oasis pools: two fixed spots low on the sides, kept only where they are clear.
  function oasisPools(g, k) {
    [[36, H - 44, 46], [266, H - 36, 40], [262, 188, 0]].forEach(function (pl) {   // v1.47.0: low = near the taller box's foot
      var x = pl[0], y = pl[1], w = pl[2];
      if (!w || !k.clear(x - w / 2, y, 3) || !k.clear(x + w / 2, y, 3) || !k.clear(x, y, 8)) return;
      var p = el('g', {});
      p.appendChild(k.rc.ellipse(x, y, w, w * .38, k.o({ stroke: k.c[1], strokeWidth: 1.3, fill: k.c[0], fillStyle: 'solid', roughness: .8 })));
      [[-.25, -1.5, .12], [-.05, 2.5, .2]].forEach(function (rp) {             // two little ripples
        var x0 = x + rp[0] * w, yy = y + rp[1], l = rp[2] * w;
        p.appendChild(k.rc.path('M' + x0 + ' ' + yy + ' q' + (l / 4) + ' -2 ' + (l / 2) + ' 0 t' + (l / 2) + ' 0', k.o({ stroke: k.c[1], strokeWidth: .9, roughness: .4 })));
      });
      g.appendChild(p);
    });
  }

  // ---------- Stage '3b' helpers (Ash to Volcano). Sharp shapes only.
  // A jagged spike: foot centre (x, y), width w, height h, tip leans by `lean`.
  function spike(p, k, x, y, w, h, lean, fill, line) {
    p.appendChild(k.rc.polygon([[x - w / 2, y], [x - w * .18 + lean * .4, y - h * .5], [x - w * .04 + lean * .55, y - h * .6], [x + lean, y - h], [x + w * .12 + lean * .3, y - h * .42], [x + w / 2, y]],
      k.o(hatch(fill, { stroke: line, strokeWidth: 1, roughness: .7, hachureGap: 1.8, fillWeight: .9, hachureAngle: 70 }))));
  }
  // Points of a zigzag from (x, y): n steps of length l, heading a.
  function zig(k, x, y, n, l, a) {
    var pts = [[x, y]];
    for (var i = 0; i < n; i++) { var aa = a + (i % 2 ? .55 : -.55) + (k.r() - .5) * .4; x += Math.cos(aa) * l; y += Math.sin(aa) * l; pts.push([x, y]); }
    return pts;
  }
  // Tallest spike that still clears the map (shrinks it until its tip is clear).
  function fit(k, x, y, h) { for (var i = 0; i < 3 && !k.clear(x, y - h * .75, 3); i++) h *= .7; return h; }
  // A wall whose top is a row of sharp spikes, alternately tall and short.
  function spikeWall(g, k, x0, x1, y, h, sw, fill, heavy) {
    var pts = [[x0, y], [x0, y - h]];
    for (var x = x0, i = 0; x < x1 - .5; x += sw, i++) { var nx = Math.min(x1, x + sw); pts.push([(x + nx) / 2, y - h - 5 - (i % 2) * 4 - ((x * 7) % 3)], [nx, y - h]); }
    pts.push([x1, y]);
    g.appendChild(k.rc.polygon(pts, k.o(hatch(fill, { stroke: INK, strokeWidth: 1, roughness: .7, hachureGap: heavy ? 1.3 : 1.7, fillWeight: heavy ? 1.3 : .9, hachureAngle: 75 }))));
  }
  // A tower with a sharp spire roof and a glowing slit window. x = left edge, b = boss centre.
  function spireTower(g, k, x, b, fill, glow, heavy) {
    g.appendChild(k.rc.polygon([[x, b[1] + 26], [x, b[1] - 9], [x - 3, b[1] - 9], [x + 7, b[1] - 28], [x + 17, b[1] - 9], [x + 14, b[1] - 9], [x + 14, b[1] + 26]],
      k.o(hatch(fill, { stroke: INK, strokeWidth: 1, roughness: .6, hachureGap: heavy ? 1.3 : 1.7, fillWeight: heavy ? 1.3 : .9, hachureAngle: 80 }))));
    g.appendChild(k.rc.line(x + 7, b[1] - 3, x + 7, b[1] + 7, k.o({ stroke: glow, strokeWidth: 1.8, roughness: .3 })));
  }
  // A little glow (plain SVG gradient), for the rift light and the lava under the gate.
  function glow(g, id, x, y, rx, ry, col, a) {
    var rg = el('radialGradient', { id: id }), d = el('defs', {});
    [[0, a], [.55, a * .45], [1, 0]].forEach(function (s) { rg.appendChild(el('stop', { offset: s[0], 'stop-color': col, 'stop-opacity': s[1] })); });
    d.appendChild(rg); g.appendChild(d);
    g.appendChild(el('ellipse', { cx: x, cy: y, rx: rx, ry: ry, fill: 'url(#' + id + ')' }));
  }

  // Stage 3b: ash fields / volcano. Dead stumps, bones, lava cracks, smoke, black crags.
  function stump(p, k, x, y, s, fill) {                         // dead stump with a broken jagged top
    var w = s * .3, h = s * (.9 + k.r() * .4);
    p.appendChild(k.rc.polygon([[x - w, y], [x - w * .8, y - h], [x - w * .2, y - h * .72], [x + w * .15, y - h * 1.12], [x + w * .8, y - h * .78], [x + w, y]],
      k.o(hatch(fill, { stroke: INK, strokeWidth: 1, hachureAngle: 85, hachureGap: 2.4 }))));
    p.appendChild(k.rc.line(x + w, y, x + w * 2.2, y + 1, k.o({ stroke: INK, strokeWidth: .9 })));
  }
  function lava(p, k, pts, c, wgt) {                            // lava crack: dark rim, ember core
    p.appendChild(k.rc.linearPath(pts, k.o({ stroke: c[2], strokeWidth: wgt * 2.4, roughness: .3 })));
    p.appendChild(k.rc.linearPath(pts, k.o({ stroke: c[1], strokeWidth: wgt, roughness: .3 })));
  }
  function ashLow(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o, q = k.r(), a = el('g', { opacity: .6 });
    p.appendChild(a);                                           // ink at 60%: ash grey
    if (q < .28) stump(a, k, x, y, s, c[0]);
    else if (q < .46) {                                         // a bone
      var l = s * .55;
      a.appendChild(rc.line(x - l, y - 2, x + l, y - 1, o({ stroke: INK, strokeWidth: 1.4, roughness: .4 })));
      [x - l, x + l].forEach(function (bx, i) { [-1.4, 1.4].forEach(function (dd) { a.appendChild(rc.circle(bx, y - 1.5 + i * .5 + dd, 2.4, o({ stroke: INK, strokeWidth: .8, roughness: .3, fill: c[0], fillStyle: 'solid' }))); }); });
    } else if (q < .72) {                                       // sharp rock
      var rs = s * .45;
      a.appendChild(rc.polygon([[x - rs, y], [x - rs * .5, y - rs * .9], [x + rs * .1, y - rs * .6], [x + rs * .55, y - rs * 1.15], [x + rs, y]], o(hatch(c[0], { stroke: INK, strokeWidth: 1, hachureAngle: -40 }))));
    } else tuft(a, k, x, y, s * .8, INK);                       // dead grass
  }
  function volcanoHigh(p, it, k) {
    var x = it.x, y = it.y, s = it.s, c = k.c, rc = k.rc, o = k.o, q = k.r(), deep = it.t > .74;
    if (q < .66 && it.t < .6) q *= .6;                         // lava cracks only near the top
    if (q < .42) {                                              // jagged black rocks
      var n = 1 + (k.r() * 2.5 | 0);
      for (var i = 0; i < n; i++) {
        var dx = (i - (n - 1) / 2) * s * .45, h = fit(k, x + dx, y, s * (.7 + k.r() * .7));
        spike(p, k, x + dx, y, s * .55, h, (k.r() - .5) * s * .3, deep ? INK : c[2], INK);
      }
    } else if (q < .66) lava(p, k, zig(k, x - s * .55, y, 5, s * .24, 0), c, 1.1);
    else if (q < .82) {                                         // smoke: two rising wisps, ink at 45%
      var sm = el('g', { opacity: .45 }), hh = fit(k, x, y, s * 1.7), dr = (x < 150 ? 1 : -1) * s * .1;
      [0, s * .25].forEach(function (off, wi) {
        var pts = [];
        for (var j = 0; j <= 4; j++) pts.push([x + off + Math.sin(j * 1.7 + wi) * s * .22 + j * dr, y - j * hh / 4]);
        sm.appendChild(rc.curve(pts, o({ stroke: INK, strokeWidth: wi ? 1 : 2, roughness: .6 })));
      });
      p.appendChild(sm);
    } else if (q < .93) stump(p, k, x, y, s * .9, c[2]);         // charred stump
    else {                                                      // ember chips
      for (var e = 0; e < 3; e++) p.appendChild(rc.polygon([[x + e * 4 - 4, y - e * 3], [x + e * 4 - 2, y - e * 3 - 3], [x + e * 4, y - e * 3]], o({ stroke: c[1], strokeWidth: .8, fill: c[1], fillStyle: 'solid', roughness: .3 })));
    }
  }
  function volcanoSky(g, k) {
    var c = k.c, rc = k.rc, o = k.o, r = rng(3232), i, x, y;
    var d = el('g', { fill: c[1] });                            // embers in the air, thicker at the top
    for (i = 0; i < 170; i++) {
      x = 6 + r() * (W - 12); y = 6 + r() * (H - 12);
      if (r() > .04 + .55 * Math.max(0, Math.min(1, (260 - y) / 220))) continue;
      if (!k.clear(x, y, 3)) continue;
      d.appendChild(el('rect', { x: x.toFixed(1), y: y.toFixed(1), width: (.8 + r()).toFixed(1), height: (.8 + r()).toFixed(1), transform: 'rotate(45 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')', opacity: (.3 + .5 * Math.min(1, Math.abs(x - 150) / 135)).toFixed(2) }));
    }
    g.appendChild(d);
    // The volcano, top left, rising behind the fortress wall. Lava in the crater and down its side.
    if (k.clear(20, 50, 6)) {
      var v = el('g', {});
      var sm = el('g', { opacity: .5 });                         // smoke column from the crater, bending right
      [[44, 12, 2.6], [50, 13, 1.4]].forEach(function (s0) {
        sm.appendChild(rc.curve([[s0[0], s0[1]], [s0[0] - 6, s0[1] - 5], [s0[0] + 4, s0[1] - 9], [s0[0] + 16, s0[1] - 11], [s0[0] + 34, s0[1] - 12]], o({ stroke: INK, strokeWidth: s0[2], roughness: .7 })));
      });
      v.appendChild(sm);
      v.appendChild(rc.polygon([[-4, 64], [8, 50], [16, 44], [24, 32], [30, 27], [36, 15], [42, 17], [48, 13], [54, 16], [60, 26], [72, 36], [80, 42], [90, 50]],
        o(hatch(c[2], { stroke: INK, strokeWidth: 1.2, roughness: .7, hachureGap: 1.8, fillWeight: .9, hachureAngle: 65 }))));
      v.appendChild(rc.ellipse(45, 16, 15, 5, o({ stroke: c[2], strokeWidth: .8, fill: c[1], fillStyle: 'solid', roughness: .4 })));
      lava(v, k, [[40, 18], [36, 26], [39, 31], [31, 40], [29, 48], [22, 56]], c, 1.3);
      lava(v, k, [[51, 18], [55, 27], [51, 35], [57, 44]], c, 1.1);
      g.appendChild(v);
    }
    // Black crags, top right, with a lava crack at their foot.
    [[262, 62, 18, 40, 4], [282, 66, 16, 30, -3], [247, 60, 11, 22, -2]].forEach(function (cr) {
      if (k.clear(cr[0], cr[1], 6)) spike(g, k, cr[0], cr[1], cr[2], cr[3], cr[4], INK, INK);
    });
    if (k.clear(266, 70, 6)) lava(g, k, [[246, 66], [256, 71], [266, 68], [278, 73], [294, 70]], c, 1.1);
  }
  function fortressBack(g, k, b) {    // stage 3b: black rock fortress over a lava glow
    var w = el('g', { 'class': 'fortress', opacity: .95 }), c = k.c;
    glow(w, 'malava', b[0], b[1] + 20, 80, 15, c[1], .75);
    lava(w, k, [[b[0] - 92, b[1] + 20], [b[0] - 70, b[1] + 22], [b[0] - 50, b[1] + 19], [b[0] - 26, b[1] + 25]], c, 1.2);
    lava(w, k, [[b[0] + 26, b[1] + 25], [b[0] + 50, b[1] + 19], [b[0] + 70, b[1] + 22], [b[0] + 92, b[1] + 20]], c, 1.2);
    spikeWall(w, k, b[0] - 92, b[0] - 40, b[1] + 18, 14, 6.5, INK, 1);
    spikeWall(w, k, b[0] + 40, b[0] + 92, b[1] + 18, 14, 6.5, INK, 1);
    spireTower(w, k, b[0] - 40, b, INK, c[1], 1);
    spireTower(w, k, b[0] + 26, b, INK, c[1], 1);
    g.appendChild(w);
  }
  // A black gate with a spiked top and two bars, ember light under the door. Pale middle for the crown.
  function lavaFace(g, k, x, y, s) {
    var c = k.c, rc = k.rc, o = k.o;
    g.appendChild(rc.rectangle(x + 4, y + 9, s - 8, s - 12, o({ stroke: INK, strokeWidth: 1.2, fill: INK, fillStyle: 'solid' })));
    for (var sx = x + 4; sx < x + s - 5; sx += 8) g.appendChild(rc.polygon([[sx, y + 9], [sx + 8, y + 9], [sx + 4, y + 3]], o({ stroke: INK, strokeWidth: .8, fill: INK, fillStyle: 'solid', roughness: .3 })));
    g.appendChild(rc.rectangle(x + 11, y + 15, s - 22, s - 21, o({ stroke: INK, strokeWidth: .8, fill: c[0], fillStyle: 'solid', roughness: .5 })));
    g.appendChild(rc.rectangle(x + 11, y + s - 13, s - 22, 7, o({ stroke: c[2], strokeWidth: .8, fill: c[1], fillStyle: 'solid', roughness: .5 })));
    [x + 14, x + s - 14].forEach(function (bx) { g.appendChild(rc.line(bx, y + 15, bx, y + s - 13, o({ stroke: INK, strokeWidth: 1.3, roughness: .3 }))); });
  }

  // ---------- Boss places, the part behind the boss node. b = boss node centre.

  // Pointed log stakes from x0 to x1, foot at y, height h.
  function stakes(g, k, x0, x1, y, h, wid) {
    for (var x = x0; x < x1 - 1; x += wid) {
      var hh = h + ((x * 7) % 5) - 2;
      g.appendChild(k.rc.polygon([[x, y], [x + wid, y], [x + wid, y - hh + 4], [x + wid / 2, y - hh], [x, y - hh + 4]],
        k.o(hatch(k.c[1], { stroke: INK, strokeWidth: .9, roughness: .9, fillWeight: .7, hachureAngle: 80 }))));
    }
  }
  function fortWall(g, k, b) {        // stage 1: log wall and two log towers
    var w = el('g', { 'class': 'fort', opacity: .85 });
    stakes(w, k, b[0] - 92, b[0] - 38, b[1] + 18, 26, 9);
    stakes(w, k, b[0] + 38, b[0] + 92, b[1] + 18, 26, 9);
    [b[0] - 38, b[0] + 26].forEach(function (x) {
      stakes(w, k, x, x + 12, b[1] + 26, 52, 6);
      w.appendChild(k.rc.line(x - 3, b[1] - 12, x + 15, b[1] - 12, k.o({ stroke: INK, strokeWidth: 1.3, roughness: .8 })));
    });
    g.appendChild(w);
  }
  // Courses of stone blocks, x0..x1, foot at y, rows of height rh.
  function blocks(g, k, x0, x1, y, rows, rh, fill) {
    g.appendChild(k.rc.rectangle(x0, y - rows * rh, x1 - x0, rows * rh, k.o(hatch(fill, { stroke: INK, strokeWidth: 1, roughness: .8, hachureGap: 2.8, fillWeight: .6, hachureAngle: 70 }))));
    for (var i = 1; i < rows; i++) g.appendChild(k.rc.line(x0, y - i * rh, x1, y - i * rh, k.o({ stroke: INK, strokeWidth: .7, roughness: .7 })));
    for (i = 0; i < rows; i++) for (var x = x0 + (i % 2 ? 6 : 12); x < x1 - 2; x += 12)
      g.appendChild(k.rc.line(x, y - i * rh, x, y - (i + 1) * rh, k.o({ stroke: INK, strokeWidth: .7, roughness: .5 })));
  }
  function templeWall(g, k, b) {      // stage 2: sandstone wall, steps, two pillars and a lintel
    var w = el('g', { 'class': 'temple', opacity: .88 }), c = k.c, rc = k.rc, o = k.o;
    blocks(w, k, b[0] - 92, b[0] - 40, b[1] + 18, 3, 7, c[1]);
    blocks(w, k, b[0] + 40, b[0] + 92, b[1] + 18, 3, 7, c[1]);
    [[b[0] - 96, b[0] - 44], [b[0] + 44, b[0] + 96]].forEach(function (s) {   // two steps under each wall
      w.appendChild(rc.rectangle(s[0] + 2, b[1] + 18, s[1] - s[0] - 4, 4, o({ stroke: INK, strokeWidth: .8, roughness: .6, fill: c[0], fillStyle: 'solid' })));
      w.appendChild(rc.rectangle(s[0] - 2, b[1] + 22, s[1] - s[0] + 4, 4, o({ stroke: INK, strokeWidth: .8, roughness: .6, fill: c[0], fillStyle: 'solid' })));
    });
    [b[0] - 39, b[0] + 27].forEach(function (x) {                              // pillars with a cap and a foot
      w.appendChild(rc.rectangle(x, b[1] - 20, 12, 44, o(hatch(c[1], { stroke: INK, strokeWidth: 1, roughness: .7, hachureAngle: 90, hachureGap: 3 }))));
      w.appendChild(rc.rectangle(x - 3, b[1] - 24, 18, 4, o({ stroke: INK, strokeWidth: 1, roughness: .6, fill: c[2], fillStyle: 'solid' })));
      w.appendChild(rc.rectangle(x - 3, b[1] + 22, 18, 4, o({ stroke: INK, strokeWidth: 1, roughness: .6, fill: c[2], fillStyle: 'solid' })));
    });
    w.appendChild(rc.rectangle(b[0] - 44, b[1] - 27, 88, 4, o({ stroke: INK, strokeWidth: 1.1, roughness: .6, fill: c[2], fillStyle: 'solid' })));
    g.appendChild(w);
  }

  // ---------- Door faces, drawn inside the boss square (x, y, s = its rect).
  function fortFace(g, k, x, y, s) {
    var c = k.c, rc = k.rc, o = k.o;
    [.25, .5, .75].forEach(function (f) { g.appendChild(rc.line(x + s * f, y + 3, x + s * f, y + s - 3, o(f === .5 ? { stroke: INK, strokeWidth: 1.3 } : { stroke: c[1], strokeWidth: .8 }))); });
    [.2, .8].forEach(function (f) { g.appendChild(rc.line(x + 3, y + s * f, x + s - 3, y + s * f, o({ stroke: INK, strokeWidth: 1.2, opacity: .6 }))); });
  }
  function templeFace(g, k, x, y, s) { // a doorway with a lintel and two steps at its foot
    var c = k.c, rc = k.rc, o = k.o;
    g.appendChild(rc.rectangle(x + 10, y + 9, s - 20, s - 17, o({ stroke: c[2], strokeWidth: 1.2, fill: c[0], fillStyle: 'solid' })));
    g.appendChild(rc.line(x + 5, y + 8, x + s - 5, y + 8, o({ stroke: INK, strokeWidth: 1.4 })));
    g.appendChild(rc.line(x + 7, y + s - 8, x + s - 7, y + s - 8, o({ stroke: INK, strokeWidth: 1 })));
    g.appendChild(rc.line(x + 4, y + s - 4, x + s - 4, y + s - 4, o({ stroke: INK, strokeWidth: 1 })));
  }

  // shades: [light, mid, dark].
  var STAGES = {
    1: { name: 'Grassland to Forest', shades: ['#cfe2bd', '#86b46d', '#3d6e35'], low: grassLow, high: forestHigh, back: fortWall, face: fortFace },
    2: { name: 'Oasis to Desert', shades: ['#ecd9a8', '#d2a24c', '#8a5a1c'], low: oasisLow, high: desertHigh, back: templeWall, face: templeFace, extra: oasisPools,
      wash: [[0, '#ecd9a8', .6], [.45, '#ecd9a8', .5], [.7, '#d2a24c', .3], [1, '#d2a24c', .42]] },
    // Floor 3. seed: number for the fixed seeds; dense: [bottom, top] change to how
    // many things are kept (sparse plain, crowded near the boss).
    '3b': { name: 'Ash to Volcano', seed: 32, shades: ['#d6d0ca', '#c0472a', '#5c1212'], low: ashLow, high: volcanoHigh, back: fortressBack, face: lavaFace, extra: volcanoSky, halo: .94, dense: [-.06, .32],
      wash: [[0, '#d6d0ca', .65], [.42, '#d6d0ca', .55], [.7, '#c0472a', .14], [1, '#5c1212', .44]] }
  };

  function draw(svg, stage, nodes, edges, bossNode) {
    var st = STAGES[stage]; if (!st || !root.rough) return null;
    var sn = st.seed || stage, c = st.shades, rc = root.rough.svg(svg), seed = sn * 1000, r = rng(sn * 7919), dn = st.dense || [0, 0];
    var o = function (x) { var b = { roughness: 1.2, bowing: 1, seed: ++seed, strokeWidth: 1.2, disableMultiStrokeFill: true }; for (var k in x) b[k] = x[k]; return b; };
    var g = el('g', { 'class': 'bg', 'aria-hidden': 'true' });
    var boss = nodes[bossNode];
    var id = 'ma' + stage;

    // 1. Ground wash: light at the bottom (first place), dark at the top (second place),
    //    and a paper glow down the middle so the paths stay clear.
    var defs = el('defs', {});
    var lg = el('linearGradient', { id: id + 'v', x1: 0, y1: 1, x2: 0, y2: 0 });
    (st.wash || [[0, c[0], .55], [.45, c[0], .5], [.7, c[1], .32], [1, c[2], .3]]).forEach(function (s) {
      lg.appendChild(el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }));
    });
    var rg = el('radialGradient', { id: id + 'r', cx: .5, cy: .5, r: .62 });
    [[0, .8], [.55, .55], [1, 0]].forEach(function (s) {
      rg.appendChild(el('stop', { offset: s[0], 'stop-color': PAPER, 'stop-opacity': s[1] }));
    });
    defs.appendChild(lg); defs.appendChild(rg); g.appendChild(defs);
    g.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, rx: 6, fill: 'url(#' + id + 'v)' }));
    g.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, rx: 6, fill: 'url(#' + id + 'r)' }));
    g.appendChild(rc.rectangle(3, 3, W - 6, H - 6, o({ stroke: c[1], strokeWidth: 1, roughness: 1.6 })));

    // 2. Scatter: jittered grid, kept away from nodes, paths, labels and the boss place.
    function clear(x, y, pad) {
      for (var i = 0; i < nodes.length; i++) if (Math.hypot(x - nodes[i][0], y - nodes[i][1]) < (i === bossNode ? 0 : 31) + pad) return false;
      for (var j = 0; j < edges.length; j++) if (segDist(x, y, nodes[edges[j][0]], nodes[edges[j][1]]) < 11 + pad) return false;
      if (y < 66 + pad && Math.abs(x - boss[0]) < 95) return false;        // boss place and its wall
      if (y > 72 - pad && y < 86 + pad && Math.abs(x - 150) < 62) return false; // "Boss: win N more" label
      if (y > H - 22 - pad && Math.abs(x - 150) < 26) return false;         // "Start" label
      return true;
    }
    var k = { rc: rc, o: o, c: c, r: r, clear: clear };
    var items = [];
    for (var gy = 14; gy < H - 6; gy += 19) for (var gx = 10; gx < W - 4; gx += 19) {
      var x = gx + (r() - .5) * 14, y = gy + (r() - .5) * 14;
      var t = Math.max(0, Math.min(1, (H - 40 - y) / (H - 90)));  // 0 first place .. 1 second place
      var side = Math.min(1, Math.abs(x - 150) / 135);           // 0 middle .. 1 edge
      var high = r() < Math.max(0, Math.min(1, (t - .32) / .38));
      var size = (high ? 13 : 7) * (.8 + .5 * side + r() * .35);
      if (r() > .42 + .5 * side + dn[0] + (dn[1] - dn[0]) * t) continue; // fewer things in the middle
      if (!clear(x, y, size * .55)) continue;
      items.push({ x: x, y: y, t: t, side: side, high: high, s: size });
    }
    if (st.extra) st.extra(g, k);
    items.sort(function (a, b) { return a.y - b.y; });            // far (top) first
    items.forEach(function (it) {
      var p = el('g', { opacity: (.38 + .6 * it.side).toFixed(2) });
      (it.high ? st.high : st.low)(p, it, k);
      g.appendChild(p);
    });

    // 3. Boss place, the part behind the node.
    st.back(g, k, boss);

    // 4. Paper halo under every path, so dashes read on top of the art.
    edges.forEach(function (e) {
      var a = nodes[e[0]], b = nodes[e[1]];
      g.appendChild(el('path', { d: 'M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1], stroke: PAPER, 'stroke-width': 7, 'stroke-opacity': st.halo || .7, 'stroke-linecap': 'round', fill: 'none' }));
    });

    trim(g);
    svg.insertBefore(g, svg.firstChild);
    return g;
  }

  // The door face, drawn inside the boss node, between its square and its icon.
  function gate(bossG, stage) {
    var st = STAGES[stage]; if (!st || !root.rough) return;
    var r = bossG.querySelector('rect:not(.hit)'), ic = bossG.querySelector('.g');
    var x = +r.getAttribute('x'), y = +r.getAttribute('y'), s = +r.getAttribute('width');
    var rc = root.rough.svg(bossG.ownerSVGElement), seed = (st.seed || stage) * 5000;
    var o = function (z) { var q = { roughness: .7, bowing: .6, seed: ++seed, stroke: st.shades[2], strokeWidth: 1 }; for (var k in z) q[k] = z[k]; return q; };
    var g = el('g', { 'class': 'gateface', 'aria-hidden': 'true' });
    st.face(g, { rc: rc, o: o, c: st.shades }, x, y, s);
    trim(g);
    bossG.insertBefore(g, ic);
  }

  root.MapArt = { STAGES: STAGES, draw: draw, gate: gate };
})(this);
