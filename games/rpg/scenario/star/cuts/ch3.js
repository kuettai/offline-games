// Pip Star Crew cut-scenes, chapter 3 (ui/cut-player.js plays them; art in art/cuts.js). Owner: visuals job.
// drawingMemory (ink wash, Old Orla's drawing, before scene 'c3_drawing') and wyrmReveal (anime, before 'c3_wyrm').
// fx types added here: ink (strokes and washes), snow (falling salt). Data format: the rpg-cutscenes skill.
(function (root) {
  'use strict';
  var rnd = root.RPGCut.rnd, N = '#1f1c4d', P = root.RPGArt.P;
  // drawingMemory, 8.4 s. Shots: 1 a wash blooms, the head ring paints (0-2.2) | 2 eyes, smile, arms, the leaf and its
  // one pink touch (2.2-4.6) | 3 the ground line, the garden, a snail; the line (4.6-8.4). The brush is the actor.
  function ring(cx, cy, r, n, a0, a1) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i) - 0.5) * 0.06), cy + Math.sin(a) * r]); } return p; }
  // one brush stroke: points painted up to progress u, width tapers in and out, a dry-brush gap now and then
  function stroke(g, e, u, c, S) {
    var pts = e.d, n = pts.length - 1, m = u * n;
    g.strokeStyle = e.col || N; g.globalAlpha = e.a || 1; g.lineCap = 'round';
    for (var i = 0; i < Math.min(n, Math.ceil(m)); i++) {
      var f = Math.min(1, m - i), a = pts[i], b = pts[i + 1], q = (i + 0.5) / n;
      var x0 = (a[0] - c[1]) * c[3] + S.w / 2, y0 = (a[1] - c[2]) * c[3] + S.h / 2;
      var x1 = (a[0] + (b[0] - a[0]) * f - c[1]) * c[3] + S.w / 2, y1 = (a[1] + (b[1] - a[1]) * f - c[2]) * c[3] + S.h / 2;
      g.lineWidth = Math.max(0.8, e.w * Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.04, q))), 0.5) * (rnd(i + e.at * 10) > 0.9 ? 0.45 : 1) * c[3]);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
  }
  function wash(g, e, u, c, S) {   // a bloom: an uneven blot that grows and lightens as it spreads
    var cx = (e.x - c[1]) * c[3] + S.w / 2, cy = (e.y - c[2]) * c[3] + S.h / 2, r = e.r * c[3] * (0.3 + 0.7 * Math.sqrt(u));
    g.fillStyle = e.col || N; g.globalAlpha = (e.a || 0.12) * (1.4 - 0.4 * u);
    g.beginPath();
    for (var i = 0; i <= 28; i++) { var a = i / 28 * 6.2832, rr = r * (0.86 + rnd(i + e.x) * 0.24) * (e.sq ? (Math.abs(Math.sin(a)) * (1 - e.sq) + e.sq) : 1); g.lineTo(cx + Math.cos(a) * rr * (e.sx || 1), cy + Math.sin(a) * rr); }
    g.fill();
  }
  root.RPGCut.fx.ink = function (g, e, t, c, S, calm) {
    (e.marks || []).forEach(function (m) {
      var u = Math.max(0, Math.min(1, (t - m.at) / m.dur));
      if (u <= 0) return;
      g.save(); (m.d ? stroke : wash)(g, m, u, c, S); g.restore();
    });
  };
  var leaf = [[0, 0], [-14, -12], [-16, -30], [-4, -46], [8, -30], [6, -12], [0, 0]].map(function (p) { return [205 + p[0], 196 + p[1]]; });
  var S1 = {
    id: 'drawingMemory', style: 'anime', aria: 'An ink drawing paints itself: Old Orla\'s friendly garden machine, round and smiling, with a pink leaf on its head. Lumo: she drew it as a helper.',
    w: 390, h: 693, len: 8.4, out: 0.4, stills: [2.2, 4.4, 7.2],
    cam: [[0, 195, 346, 1], [8.4, 195, 320, 1.07, 1]],
    layers: [
      { id: 'paper', flat: 1, art: 'cut.inkPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
      { id: 'ink', fx: [{ type: 'ink', from: 0, to: 8.4, marks: [
        { x: 195, y: 300, r: 150, at: 0.1, dur: 1.4, col: P.peri, a: 0.16 },
        { d: ring(195, 300, 82, 30, -1.4, 4.8), w: 10, at: 0.7, dur: 1.1 },
        { d: [[168, 292], [176, 288], [184, 292]], w: 5, at: 1.9, dur: 0.2 }, { d: [[206, 292], [214, 288], [222, 292]], w: 5, at: 2.1, dur: 0.2 },
        { d: ring(195, 312, 22, 10, 0.4, 2.7), w: 5, at: 2.35, dur: 0.3 },
        { d: [[160, 372], [150, 420], [138, 430]], w: 8, at: 2.7, dur: 0.3 }, { d: [[232, 372], [242, 420], [256, 430]], w: 8, at: 2.95, dur: 0.3 },
        { d: [[198, 218], [200, 204], [205, 196]], w: 4, at: 3.25, dur: 0.2 },
        { d: leaf, w: 4, at: 3.45, dur: 0.4 },
        { x: 201, y: 172, r: 22, sx: 0.5, at: 3.9, dur: 0.6, col: P.pink, a: 0.75 },
        { d: [[276, 300], [306, 286], [322, 262]], w: 7, at: 4.0, dur: 0.3 },
        { d: [[322, 262], [318, 246], [326, 236]], w: 3, at: 4.3, dur: 0.2 }, { d: [[324, 244], [334, 238]], w: 3, at: 4.45, dur: 0.15 },
        { d: [[40, 452], [140, 446], [250, 450], [350, 444]], w: 7, at: 4.6, dur: 0.6 },
        { x: 195, y: 470, r: 170, sq: 0.18, sx: 1.1, at: 4.7, dur: 1.2, a: 0.05 },
        { d: [[90, 450], [92, 430], [100, 422]], w: 3, at: 5.2, dur: 0.2 }, { d: [[300, 446], [298, 428], [290, 420]], w: 3, at: 5.35, dur: 0.2 },
        { d: ring(320, 540, 12, 12, 0, 6.2), w: 3, at: 5.6, dur: 0.3 }, { d: [[338, 548], [346, 552]], w: 3, at: 5.9, dur: 0.1 }
      ] }] }
    ],
    say: [{ at: 6.1, name: 'Lumo', col: '#8f5cff', text: 'She drew it as a helper. A gardener.' }]
  };

  // snow: salt flakes falling over the whole frame (screen px), a pure function of t
  root.RPGCut.fx.snow = function (g, e, t) {
    g.fillStyle = e.col || '#fff'; g.strokeStyle = N; g.lineWidth = 1.2;
    for (var i = 0; i < e.n; i++) {
      var age = t - e.from + rnd(i) * 6, x = rnd(i + 3) * 390 + Math.sin(age * 1.6 + i) * 12, y = (rnd(i + 5) * 693 + age * (40 + rnd(i + 9) * 50)) % 693, r = 1.6 + rnd(i + 8) * 2.4;
      g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.stroke();
    }
  };
  var F = function (f) { return f / 24; };
  function brace(id, cx, t0, s) {   // a hero portrait pops in big on the bar, rocks back and settles (twos)
    return { id: id, art: 'portrait.' + id + ':mad', screen: 1, x: cx - 48, y: 442, w: 96, h: 120, ox: 48, oy: 120,
      keys: [[0, { o: 0 }], [6.8, { o: 1, sx: s, sy: s }], [t0, { x: -8, r: -4 }], [t0 + F(6), { x: -3, r: -1 }], [t0 + F(10), { x: 0, r: 0 }]] };
  }
  // wyrmReveal, 9.4 s. Shots: 1 wide keel, salt falls like snow (0-2.2) | 2 the salt floor bulges, tail and crust
  // break the surface, hold (2.2-4.6) | 3 SAKUGA: the head bursts up out of the salt, KRA-SHH, the eyes flash
  // (4.6-6.8) | aqua dip | 4 Kip, Lumo, Bex and Oda brace, the line (6.8-9.4). World 560 x 1000.
  var S2 = {
    id: 'wyrmReveal', style: 'anime', w: 390, h: 693, len: 9.4, out: F(8),
    aria: 'Salt falls like snow in the old keel. The floor bulges, then the Salt Wyrm bursts up with a KRA-SHH, its eyes like lamps, and the crew braces.',
    stills: [1.2, 4.2, 5.6, 8.4],
    cam: [[0, 280, 560, 0.72], [2.2, 280, 700, 1.0], [4.4, 280, 720, 1.1, 1], [4.6, 280, 600, 1.15], [6.8, 195, 346.5, 1]],
    dips: [[6.8, '#4fe3ec']],
    shake: [[3.0, 0.17, 2], [3.8, 0.17, 2], [F(120), F(7), 3]],
    layers: [
      { id: 'keel', flat: 1, art: 'cut.keel', x: 0, y: 0, w: 560, h: 1000 },
      { id: 'burst', art: 'cut.wburst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(120), { o: 1 }], [F(124), { art: 'cut.wburst:b' }], [F(128), { art: 'cut.wburst' }], [F(132), { art: 'cut.wburst:b' }],
          [F(140), { art: 'cut.wburst' }], [F(150), { art: 'cut.wburst:b' }], [6.8, { o: 0 }]] },
      { id: 'tail', art: 'cut.wtail', x: 68, y: 600, w: 120, h: 170,
        keys: [[0, { o: 0, y: 120 }], [F(80), { o: 1, y: 90 }], [F(84), { y: 50 }], [F(88), { y: 30 }], [F(92), { y: 34 }], [6.8, { o: 0 }]] },
      { id: 'crust', art: 'cut.wcrust', x: 372, y: 600, w: 120, h: 170,
        keys: [[0, { o: 0, y: 120 }], [F(92), { o: 1, y: 90 }], [F(96), { y: 50 }], [F(100), { y: 30 }], [F(104), { y: 34 }], [6.8, { o: 0 }]] },
      // the expensive shot: the head sinks 4 frames, then smears up on ones, overshoots, settles and holds
      { id: 'head', art: 'cut.wyrm', x: 130, y: 470, w: 300, h: 300, ox: 150, oy: 300, ones: 1,
        keys: [[0, { o: 0 }], [F(112), { o: 1, y: 150, sy: 0.85 }], [F(116), { y: 170, sy: 0.8 }], [F(120), { y: -30, sy: 1.25, smear: [0, 70] }],
          [F(121), { y: -70, sy: 1.12, smear: [0, 34] }], [F(122), { y: -56, sx: 1.05, sy: 0.95, smear: null }], [F(124), { y: -46, sx: 1, sy: 1 }],
          [F(126), { art: 'cut.wyrm:flash' }], [F(128), { art: 'cut.wyrm' }], [F(130), { y: -50 }], [F(140), { y: -48 }], [6.8, { o: 0 }]] },
      { id: 'mound', art: 'cut.wmound', x: 130, y: 650, w: 300, h: 140, ox: 150, oy: 140,
        keys: [[0, { o: 0 }], [2.2, { o: 1, sy: 0.3 }], [F(60), { sy: 0.5 }], [F(72), { sy: 0.65 }], [F(90), { sy: 0.8 }], [F(110), { sy: 0.9 }],
          [F(116), { sy: 1.05 }], [F(120), { o: 0 }]] },
      { id: 'salt', fx: [{ type: 'snow', from: 0, to: 9.4, n: 46, still: 1.2 }] },
      brace('kip', 60, 7.3, 1.45), brace('lumo', 150, 7.4, 1.5), brace('bex', 240, 7.5, 1.45), brace('oda', 330, 7.6, 1.4),
      { id: 'bar', art: 'cut.wbar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [6.8, { o: 1 }]] },
      { id: 'front', fx: [
        { type: 'steam', from: F(120), to: 6.4, x: 280, y: 700, vx: 0, vy: -520, rate: 24, life: 0.7, r: 24, spread: 200, col: '#f4f1ea', still: 5.6 },
        { type: 'lines', from: F(120), to: 6.2, x: 195, y: 300, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffffff', still: 5.6 }] },
      { id: 'crash', art: 'cut.crash', screen: 1, x: 55, y: 90, w: 280, h: 96, ox: 140, oy: 48,
        keys: [[0, { o: 0 }], [F(122), { o: 1, r: 7, sx: 1.4, sy: 1.4 }], [F(124), { r: 5, sx: 1, sy: 1 }], [F(126), { art: 'cut.crash:b', r: 8 }], [F(128), { art: 'cut.crash', r: 6 }],
          [F(132), { art: 'cut.crash:b' }], [F(140), { art: 'cut.crash' }], [F(150), { art: 'cut.crash:b' }], [6.4, { o: 0 }]] }
    ],
    say: [{ at: 7.7, name: 'Kip', col: '#ffb547', text: 'Everyone, side by side. Here it comes!' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
})(typeof window !== 'undefined' ? window : globalThis);
