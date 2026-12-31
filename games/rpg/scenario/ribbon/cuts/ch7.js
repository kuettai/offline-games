// Pip Ember & Ribbon cut-scenes, chapter 7 (ui/cut-player.js plays them; art: art/ch7/cuts.js, the ink / sparks fx:
// art/cuts.js). Data format: the rpg-cutscenes skill (scene-format.md).
// c7Storm: anime boss reveal, 9.5 s, before scene c7_storm (between Varek and form 2). Ported from the foes mock
// foes/reveal-shadestorm.html (src foes/src/cuts/storm-reveal.js), with the wing bug fixed: the body is narrower and each
// wing's root sits on the body edge, so the wings spread OUT past it (in the mock they opened inside the body box).
// c7Dawn: ink wash, 11.2 s, before the last scene c7_sill, in ch1's c1Opening style (the same paper, ink fx and dips).
(function (root) {
  'use strict';
  var N = '#3d2233', PAPER = '#f6e6cf', EMB = '#ff7a3c', SUN = '#f0a04b';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // = RPGCut.rnd
  function ring(cx, cy, r, n, a0, a1, sy) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i + cx) - 0.5) * 0.06), cy + Math.sin(a) * r * (sy || 1)]); } return p; }
  function wave(x0, x1, y, amp, n, ph) { var p = []; for (var i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y + Math.sin(i * 1.3 + ph) * amp]); return p; }

  // c7Storm shots: 1 the keep roof under a storm sky, Varek falls to one knee, ember flecks (0-2.2) |
  // 2 black ember pours up out of him, the Storm grows on twos, its eyes ignite, hold (2.2-4.7) |
  // 3 SAKUGA, on ones: the wings fold in 4 frames, 2 smears, slam open wide past the body, overshoot, hold (4.7-6.8) |
  // ember dip | 4 Soren and Lila close under the Storm, the line (6.8-9.5). World 560 x 1100.
  // Palette (closed, art/ch7/cuts.js): kit dusk set + plum-brown ink + the Shade's smoke; ONE accent: ember #ff7a3c.
  var GROW = [[0, { o: 0, sx: 0.3, sy: 0.3 }], [F(54), { o: 1 }], [F(62), { sx: 0.45, sy: 0.45 }], [F(70), { sx: 0.6, sy: 0.6 }], [F(78), { sx: 0.76, sy: 0.76 }],
    [F(86), { sx: 0.9, sy: 0.9 }], [F(94), { sx: 1.04, sy: 1.04 }], [F(98), { sx: 1, sy: 1 }]];
  function wing(side) {   // side -1 = left wing (pivot on its right end), 1 = right; u = the opening turn, tip up and out
    var u = -side;
    return [[0, { o: 0 }], [F(112), { o: 1, sx: 0.32, r: -u * 18 }], [F(118), { sx: 0.26, r: -u * 24 }], [F(122), { sx: 0.2, r: -u * 28 }],   // folded, then 4 frames further in
      [F(124), { sx: 0.72, r: u * 2, smear: [u * 40, 8] }], [F(125), { sx: 1.02, r: u * 12, smear: [u * 20, 4] }],                             // 2 smears
      [F(126), { sx: 1.12, r: u * 20, smear: null }], [F(128), { sx: 0.98, r: u * 14 }], [F(130), { sx: 1.03, r: u * 16 }], [F(132), { sx: 1, r: u * 15 }]];
  }
  var S1 = {
    id: 'c7Storm', style: 'anime', w: 390, h: 693, len: 9.5, out: F(8),
    aria: 'On the keep roof under a storm sky, Varek falls to one knee; black ember pours out of him and rises into the Shade Storm, its ember eyes open under a crown of fire, its wings slam open wide, and Soren and Lila stand together below it.',
    stills: [1.2, 4.4, 5.6, 8.4],
    cam: [[0, 280, 780, 0.85], [F(52), 280, 760, 0.86, 1], [F(110), 280, 600, 0.8, 1], [F(112), 280, 560, 0.72], [F(163), 280, 548, 0.74, 1],
      [F(163), 280, 520, 0.72], [9.5, 280, 512, 0.74, 1]],
    dips: [[F(163), EMB]],
    shake: [[F(18), F(4), 2], [F(98), F(5), 2], [F(126), F(7), 3]],
    layers: [
      { id: 'roof', flat: 1, art: 'cut.c7Roof', x: 0, y: 0, w: 560, h: 1100 },
      { id: 'burst', art: 'cut.c7Burst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(126), { o: 1 }], [F(130), { art: 'cut.c7Burst:b' }], [F(134), { art: 'cut.c7Burst' }], [F(140), { art: 'cut.c7Burst:b' }], [F(148), { art: 'cut.c7Burst' }], [F(163), { o: 0 }]] },
      { id: 'back', fx: [
        { type: 'steam', from: F(52), to: F(112), x: 280, y: 800, vx: 0, vy: -130, rate: 26, life: 2.2, r: 22, spread: 60, col: '#5a4a78', still: 4.4 },
        { type: 'steam', from: F(126), to: F(160), x: 280, y: 560, vx: 0, vy: 0, rate: 40, life: 0.8, r: 30, spread: 480, col: '#5a4a78', still: 5.6 }] },
      { id: 'wl', art: 'cut.c7Wing:l', x: -11, y: 451, w: 220, h: 179, ox: 206, oy: 69, ones: 1, keys: wing(-1) },
      { id: 'wr', art: 'cut.c7Wing:r', x: 351, y: 451, w: 220, h: 179, ox: 14, oy: 69, ones: 1, keys: wing(1) },
      { id: 'storm', art: 'cut.c7Storm', x: 130, y: 470, w: 300, h: 272, ox: 150, oy: 272, keys: GROW },
      { id: 'eyes', art: 'cut.c7StormEyes', x: 130, y: 470, w: 300, h: 272, ox: 150, oy: 272,
        keys: [[0, { o: 0 }], [F(98), { o: 1, art: 'cut.c7StormEyes:flash' }], [F(102), { art: 'cut.c7StormEyes' }]] },
      { id: 'varek', art: 'cut.c7Varek', x: 205, y: 690, w: 150, h: 175, ox: 75, oy: 175,
        keys: [[0, { r: 0 }], [F(10), { r: -2 }], [F(14), { sy: 1.04 }], [F(18), { art: 'cut.c7Varek:kneel', sy: 0.96, r: 0 }], [F(20), { sy: 1 }], [F(52), { dim: 1 }], [F(163), { o: 0 }]] },
      { id: 'embers', fx: [{ type: 'sparks', from: 0.6, to: 2.6, n: 16, x: 280, y: 800, still: 1.2 }] },
      { id: 'front', fx: [{ type: 'lines', from: F(126), to: F(150), x: 195, y: 300, n: 14, ang: 0, fan: 6.2832, col: '#ffb46b', still: 5.6 }] },
      { id: 'bar', art: 'cut.c7Bar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [F(163), { o: 1 }]] },
      { id: 'soren', art: 'portrait.soren:mad', screen: 1, x: 96, y: 452, w: 96, h: 120, ox: 48, oy: 120,
        keys: [[0, { o: 0 }], [F(163), { o: 1, sx: 2.3, sy: 2.3, x: -10 }], [F(174), { x: -4, r: -2 }], [F(178), { x: -2, r: 0 }]] },
      { id: 'lila', art: 'portrait.lila:flat', screen: 1, x: 280, y: 462, w: 96, h: 120, ox: 48, oy: 120,
        keys: [[0, { o: 0 }], [F(163), { o: 1, sx: 2.1, sy: 2.1, x: 8 }], [F(176), { x: 3, r: 2 }], [F(180), { x: 1, r: 0 }]] }
    ],
    say: [{ at: 7.4, name: 'Soren', col: EMB, text: 'Brother. Let it go. We hold it together.' }]
  };

  // c7Dawn shots: 1 ch1's moon window, now at sunrise: the Queen asleep, then she sits up awake, hold (0-2.8) | paper dip |
  // 2 the keep gate: Varek bows to the Queen, turns and walks out, a small bag on his back (2.8-5.6) | paper dip |
  // 3 EXPENSIVE, on ones: the festival, lanterns on a string, Lila dances and spins, 2 smear frames (5.6-8.4) | paper dip |
  // 4 the windowsill: a paper lantern and the thin crown-band side by side, hold to ink (8.4-11.2).
  // Palette (closed): parchment, plum-brown ink and its washes; ONE warm colour: sunrise #f0a04b.
  var WALK = [], wx = 0;
  for (var f = 102; f <= 132; f += 2) { WALK.push([F(f), { x: wx, y: (f / 2) % 2 ? -3 : 0 }]); wx -= 8; }
  var DANCE = [[0, { o: 0 }], [5.6, { o: 1, art: 'ink.c7Lila', x: 0 }]];
  for (f = 136; f <= 156; f += 2) DANCE.push([F(f), { art: (f / 2) % 2 ? 'ink.c7Lila:b' : 'ink.c7Lila', x: Math.sin(f / 4) * 14 }]);
  DANCE.push([F(160), { sy: 0.9 }],                                                                     // anticipation: she dips
    [F(164), { sy: 1.08, sx: -1, y: -16, smear: [-30, 0] }], [F(165), { sx: 1, y: -20, smear: [-16, 0] }],   // the spin: 2 smears
    [F(166), { sx: -1, y: -12, smear: null }], [F(168), { sx: 1, y: 0, sy: 1 }], [F(172), { art: 'ink.c7Lila:b' }], [8.4, { o: 0 }]);
  var S2 = {
    id: 'c7Dawn', style: 'anime', w: 390, h: 693, len: 11.2, out: F(8),
    aria: 'Ink on parchment: at sunrise by the moon window the Queen sits up awake; Varek bows to her at the keep gate and walks away with a small bag; Lila dances under lanterns at the festival; a paper lantern and a thin crown-band rest side by side on a windowsill.',
    stills: [2.2, 4.9, 7.2, 10.4],
    cam: [[0, 195, 346, 1], [2.8, 195, 332, 1.05, 1], [2.8, 195, 346, 1], [5.6, 195, 338, 1.03, 1], [5.6, 195, 346, 1],
      [8.4, 195, 340, 1.03, 1], [8.4, 195, 360, 1], [11.2, 195, 340, 1.07, 1]],
    dips: [[2.8, PAPER], [5.6, PAPER], [8.4, PAPER]],
    layers: [
      { id: 'paper', flat: 1, art: 'cut.inkPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
      { id: 'ink', fx: [
        // shot 1: the moon window again, a sunrise wash in it now
        { type: 'ink', from: 0, to: 2.8, still: 2.2, marks: [
          { x: 195, y: 300, r: 170, at: 0.05, dur: 1.0, col: SUN, a: 0.1 },
          { d: [[110, 400], [110, 210], [140, 150], [195, 128], [250, 150], [280, 210], [280, 400]], w: 8, at: 0.2, dur: 0.7 },
          { x: 230, y: 214, r: 34, at: 0.9, dur: 0.8, col: SUN, a: 0.45 },
          { d: wave(112, 278, 250, 4, 8, 0), w: 2.4, at: 1.0, dur: 0.4, col: SUN },
          { d: [[195, 132], [195, 400]], w: 3, at: 0.8, dur: 0.3 }, { d: [[112, 270], [278, 270]], w: 3, at: 1.0, dur: 0.3 },
          { x: 195, y: 470, r: 180, sq: 0.15, sx: 1.1, at: 1.2, dur: 1.0, a: 0.06 } ] },
        // shot 2: the keep gate: two towers, the arch, the road out
        { type: 'ink', from: 2.8, to: 5.6, still: 4.9, marks: [
          { x: 195, y: 330, r: 200, at: 2.85, dur: 1.0, a: 0.08 },
          { d: [[30, 520], [30, 150], [70, 130], [90, 150], [90, 520]], w: 12, at: 2.9, dur: 0.4 },
          { d: [[300, 520], [300, 150], [330, 130], [360, 150], [360, 520]], w: 12, at: 3.05, dur: 0.4 },
          { d: ring(195, 250, 105, 14, 3.1416, 6.2832, 0.9), w: 6, at: 3.2, dur: 0.4 },
          { d: [[0, 520], [390, 520]], w: 6, at: 3.4, dur: 0.4 }, { d: [[150, 520], [110, 693]], w: 3, at: 3.5, dur: 0.3 }, { d: [[240, 520], [280, 693]], w: 3, at: 3.6, dur: 0.3 },
          { x: 195, y: 180, r: 60, at: 3.4, dur: 0.8, col: SUN, a: 0.25 } ] },
        // shot 3: the festival: a string of lanterns glowing, a stage edge
        { type: 'ink', from: 5.6, to: 8.4, still: 7.2, marks: [
          { x: 195, y: 340, r: 220, at: 5.62, dur: 0.8, col: SUN, a: 0.08 },
          { d: wave(0, 390, 150, 14, 12, 0.6), w: 2.4, at: 5.65, dur: 0.4 },
          { x: 50, y: 172, r: 16, at: 5.8, dur: 0.4, col: SUN, a: 0.6 }, { x: 130, y: 160, r: 16, at: 5.9, dur: 0.4, col: SUN, a: 0.6 },
          { x: 210, y: 176, r: 16, at: 6.0, dur: 0.4, col: SUN, a: 0.6 }, { x: 290, y: 158, r: 16, at: 6.1, dur: 0.4, col: SUN, a: 0.6 },
          { x: 360, y: 172, r: 16, at: 6.2, dur: 0.4, col: SUN, a: 0.6 },
          { d: [[0, 500], [390, 500]], w: 8, at: 5.9, dur: 0.4 }, { d: wave(20, 370, 540, 3, 10, 1), w: 3, at: 6.1, dur: 0.4, a: 0.5 } ] },
        // shot 4: the windowsill at morning, a window frame, the light breathing
        { type: 'ink', from: 8.4, to: 11.2, still: 10.4, marks: [
          { x: 195, y: 300, r: 220, at: 8.42, dur: 1.0, col: SUN, a: 0.08 },
          { d: [[40, 470], [40, 120], [350, 120], [350, 470]], w: 9, at: 8.5, dur: 0.6 }, { d: [[195, 122], [195, 320]], w: 3, at: 8.9, dur: 0.3 },
          { x: 141, y: 414, r: 70, at: 9.4, dur: 1.0, col: SUN, a: 0.2, pulse: 3 } ] }] },
      { id: 'bed', art: 'ink.queen', x: 45, y: 380, w: 300, h: 140,
        keys: [[0, { o: 0 }], [0.4, { o: 0.5 }], [0.6, { o: 1 }], [1.5, { o: 1 }], [F(38), { art: 'ink.c7QueenUp', sy: 0.98 }], [F(40), { sy: 1.01 }], [F(42), { sy: 1 }], [2.8, { o: 0 }]] },
      { id: 'queen', art: 'ink.c7QueenStand', x: 220, y: 300, w: 160, h: 220, keys: [[0, { o: 0 }], [2.8, { o: 0.6 }], [3.0, { o: 1 }], [5.6, { o: 0 }]] },
      { id: 'varek', art: 'ink.c7Varek:walk', x: 60, y: 300, w: 160, h: 220, ox: 80, oy: 220,
        keys: [[0, { o: 0 }], [2.8, { o: 0.6, sx: -1 }], [3.0, { o: 1 }], [3.4, { art: 'ink.c7Varek:bow', sx: 1 }], [4.25, { art: 'ink.c7Varek:walk', sx: -1 }]].concat(WALK, [[5.6, { o: 0 }]]) },
      { id: 'lila', art: 'ink.c7Lila', x: 115, y: 300, w: 160, h: 200, ox: 80, oy: 200, ones: 1, keys: DANCE },
      { id: 'sill', art: 'ink.c7Sill', x: 45, y: 330, w: 300, h: 160, keys: [[0, { o: 0 }], [8.5, { o: 0.4 }], [8.7, { o: 0.8 }], [8.9, { o: 1 }]] }
    ]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c7Storm: S1, c7Dawn: S2 };
})(typeof window !== 'undefined' ? window : globalThis);
