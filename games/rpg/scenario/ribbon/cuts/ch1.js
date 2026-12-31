// Pip Ember & Ribbon cut-scenes, chapter 1 (ui/cut-player.js plays them; art and the ink / sparks fx: art/cuts.js).
// c1Opening: ink wash, 12.6 s, before scene c1_intro. Ported from look/src/ch1-ink.js (the owner-seen mock): a cold
// open that tells the whole night (the Queen asleep, Varek points, the bridge falls, the ember in the river).
// c1Hound: anime boss reveal, 9.6 s, before scene c1_bridge. Data format: the rpg-cutscenes skill (scene-format.md).
// Palette (closed): parchment #f6e6cf, plum-brown ink #3d2233 (look/REPORT.md) and its washes, ONE colour: ember #ff7a3c.
(function (root) {
  'use strict';
  var N = '#3d2233', PAPER = '#f6e6cf', EMB = '#ff7a3c';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // = RPGCut.rnd
  function ring(cx, cy, r, n, a0, a1, sy) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i + cx) - 0.5) * 0.06), cy + Math.sin(a) * r * (sy || 1)]); } return p; }
  function wave(x0, x1, y, amp, n, ph) { var p = []; for (var i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y + Math.sin(i * 1.3 + ph) * amp]); return p; }
  // c1Opening shots: 1 the Queen asleep by the moon window, narrator line, hold (0-3.0) | paper dip |
  // 2 Varek on the throne points (3.0-6.2) | paper dip | 3 EXPENSIVE, on ones: Soren runs the bridge, it cracks, he
  // falls, 2 smear frames (6.2-9.4) | ink dip | 4 under the river: ember cracks paint on his hand, hold to ink (9.4-12.6).
  var RUN = [], x = -40;
  for (var f = 150; f <= 190; f += 2) { RUN.push([F(f), { x: x, art: (f / 2) % 2 ? 'ink.sorenRun:b' : 'ink.sorenRun', y: (f / 2) % 2 ? -4 : 0 }]); x += 9; }
  var S1 = {
    id: 'c1Opening', style: 'anime',
    aria: 'Ink on parchment: the Queen sleeps by a moon window, Varek points from the throne, Soren runs a rope bridge that breaks, and under the river his hand glows with ember cracks.', w: 390, h: 693, len: 12.6, out: F(8), stills: [2.2, 5.2, 8.5, 11.6],
    cam: [[0, 195, 346, 1], [3.0, 195, 330, 1.05, 1], [3.0, 195, 346, 1], [6.2, 195, 336, 1.04, 1], [6.2, 195, 346, 1],
      [9.4, 195, 346, 1, 1], [9.4, 195, 360, 1], [12.6, 195, 330, 1.08, 1]],
    dips: [[3.0, PAPER], [6.2, PAPER], [9.4, N]],
    shake: [[4.5, F(5), 2], [F(196), F(6), 3]],
    layers: [
      { id: 'paper', flat: 1, art: 'cut.inkPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
      { id: 'ink', fx: [
        // shot 1: the moon window, the long bed, the Queen
        { type: 'ink', from: 0, to: 3.0, still: 2.2, marks: [
          { x: 195, y: 300, r: 170, at: 0.05, dur: 1.2, col: '#c98aa6', a: 0.12 },
          { d: [[110, 400], [110, 210], [140, 150], [195, 128], [250, 150], [280, 210], [280, 400]], w: 8, at: 0.3, dur: 0.8 },
          { d: ring(230, 210, 24, 18, 0, 6.3), w: 4, at: 1.1, dur: 0.4 },
          { x: 230, y: 210, r: 22, at: 1.2, dur: 0.6, a: 0.08 },
          { d: [[195, 132], [195, 400]], w: 3, at: 1.0, dur: 0.3 }, { d: [[112, 270], [278, 270]], w: 3, at: 1.2, dur: 0.3 },
          { x: 195, y: 470, r: 180, sq: 0.15, sx: 1.1, at: 1.4, dur: 1.0, a: 0.06 } ] },
        // shot 2: the throne hall, a long carpet, pillars
        { type: 'ink', from: 3.0, to: 6.2, still: 5.2, marks: [
          { x: 195, y: 330, r: 200, at: 3.05, dur: 1.0, a: 0.1 },
          { d: [[40, 80], [40, 520]], w: 12, at: 3.1, dur: 0.35 }, { d: [[350, 80], [350, 520]], w: 12, at: 3.25, dur: 0.35 },
          { d: [[150, 520], [130, 548]], w: 5, at: 3.4, dur: 0.3 }, { d: [[240, 520], [260, 548]], w: 5, at: 3.5, dur: 0.3 },
          { d: [[20, 520], [370, 520]], w: 6, at: 3.6, dur: 0.4 } ] },
        // shot 3: cliffs, the gorge, the river far below
        { type: 'ink', from: 6.2, to: 9.4, still: 8.5, marks: [
          { x: 195, y: 560, r: 200, sq: 0.25, at: 6.22, dur: 0.8, col: '#c98aa6', a: 0.12 },
          { d: [[0, 250], [40, 252], [60, 300], [70, 420], [50, 560], [60, 693]], w: 14, at: 6.25, dur: 0.4 },
          { d: [[390, 240], [350, 246], [330, 300], [326, 440], [340, 693]], w: 14, at: 6.4, dur: 0.4 },
          { d: wave(70, 330, 600, 5, 10, 0), w: 4, at: 6.6, dur: 0.4 }, { d: wave(80, 320, 630, 4, 10, 2), w: 3, at: 6.75, dur: 0.4 },
          { d: [[214, 252], [222, 262], [216, 270], [226, 282]], w: 3, at: F(186), dur: F(4) } ] },
        // shot 4: under the river, then the ember cracks on his hand and a breathing glow
        { type: 'ink', from: 9.4, to: 12.6, still: 11.6, marks: [
          { x: 195, y: 346, r: 330, at: 9.4, dur: 0.6, a: 0.2 },
          { d: wave(0, 390, 120, 6, 12, 1), w: 4, at: 9.5, dur: 0.5, a: 0.6 }, { d: wave(0, 390, 160, 5, 12, 3), w: 3, at: 9.7, dur: 0.5, a: 0.45 },
          { x: 196, y: 330, r: 60, at: 10.4, dur: 0.8, col: EMB, a: 0.35, pulse: 4 },
          { d: [[176, 380], [186, 360], [180, 344], [194, 326], [190, 306]], w: 3.4, at: 10.2, dur: 0.45, col: EMB },
          { d: [[194, 326], [210, 318], [214, 300]], w: 2.6, at: 10.55, dur: 0.3, col: EMB },
          { d: [[186, 360], [204, 352], [220, 340]], w: 2.6, at: 10.75, dur: 0.3, col: EMB },
          { x: 196, y: 330, r: 110, at: 11.0, dur: 1.2, col: EMB, a: 0.14, pulse: 3 } ] }] },
      { id: 'window', art: 'ink.queen', x: 45, y: 380, w: 300, h: 140, keys: [[0, { o: 0 }], [1.6, { o: 0.4 }], [1.75, { o: 0.75 }], [1.9, { o: 1 }], [3.0, { o: 0 }]] },
      { id: 'varek', art: 'ink.varek', x: 95, y: 150, w: 200, h: 300, ox: 100, oy: 300,
        keys: [[0, { o: 0 }], [3.0, { o: 0.5, sx: 0.98, sy: 0.98 }], [3.25, { o: 1, sx: 1, sy: 1 }], [4.25, { sy: 1.02 }], [4.5, { art: 'ink.varek:point', sy: 1 }], [6.2, { o: 0 }]] },
      { id: 'bridgeL', art: 'cut.bridgeL', x: 40, y: 246, w: 200, h: 60, keys: [[0, { o: 0 }], [6.2, { o: 1 }], [9.4, { o: 0 }]] },
      { id: 'bridgeR', art: 'cut.bridgeR', x: 150, y: 246, w: 190, h: 60, ox: 190, oy: 6, ones: 1,
        keys: [[0, { o: 0 }], [6.2, { o: 1, r: 0 }], [F(186), { r: 4 }], [F(188), { r: 2 }], [F(192), { r: 18 }], [F(193), { r: 40 }], [F(194), { r: 62 }], [F(196), { r: 74 }], [F(198), { r: 70 }], [9.4, { o: 0 }]] },
      { id: 'soren', art: 'ink.sorenRun', x: 0, y: 76, w: 160, h: 200, ox: 80, oy: 196, ones: 1,
        keys: [[0, { o: 0 }], [6.2, { o: 1, x: -60 }]].concat(RUN, [
          [F(192), { art: 'ink.sorenRun', x: 150, y: 6, r: 8 }],                             // anticipation: the plank drops under him
          [F(194), { art: 'ink.sorenFall', x: 150, y: 60, r: 0, sy: 1.2, smear: [0, -60] }],   // smear 1
          [F(195), { y: 140, sy: 1.12, smear: [0, -40] }],                                      // smear 2
          [F(196), { y: 230, sy: 1, smear: null }], [F(198), { y: 290 }], [F(202), { y: 330, sx: 0.8, sy: 0.8 }], [F(206), { y: 360, sx: 0.6, sy: 0.6 }],
          [F(212), { o: 0 }]]) },
      { id: 'hand', art: 'ink.hand', x: 106, y: 260, w: 180, h: 180,
        keys: [[0, { o: 0 }], [9.4, { o: 0.5, y: 30 }], [9.75, { o: 0.8, y: 16 }], [10.08, { o: 1, y: 8 }], [10.5, { y: 4 }], [11.5, { y: 0 }], [12.2, { y: -2 }]] },
      { id: 'spark', fx: [{ type: 'sparks', from: 10.6, to: 12.6, n: 22, x: 196, y: 320, still: 11.6 }] }
    ],
    say: [{ at: 0.6, until: 2.95, text: 'Cinder Vale. The Queen fell asleep, and did not wake.' },
      { at: 4.7, until: 6.15, name: 'Varek', col: '#8a5a9e', text: 'Soren is a traitor. Seize him!' }]
  };

  // c1Hound, 9.6 s, anime (boss reveal). World 390 x 1100 (the bridge seen side-on, the gorge below).
  // Shots: 1 wide: the rope bridge at dusk, mist in the gorge, chains drag in the dark (0-2.4) |
  // 2 pan up the Hound: plate, tower shield, ember eyes snap on, hold (2.4-5.0) |
  // 3 SAKUGA, on ones: it lunges, the chain whips at camera, 4 frames back, 2 smears, the snap, settle (5.0-7.2) | ember dip |
  // 4 Soren draws, the cloak settles, the ember hand glows once; the line (7.2-9.6).
  // Palette (closed): kit dusk set + plum-brown ink; ONE accent: ember #ff7a3c (eyes, hand).
  var HOUND = [[0, { dim: 1 }], [3.6, { dim: 0 }], [5.0, { x: 0 }], [F(124), { x: 14 }], [F(126), { x: -30, smear: [40, 0] }],
    [F(127), { x: -52, smear: [24, 0] }], [F(128), { x: -60, smear: null }], [F(132), { x: -54 }], [F(136), { x: -56 }], [7.2, { o: 0 }]];
  var S2 = {
    id: 'c1Hound', style: 'anime', w: 390, h: 693, len: 9.6, out: F(8),
    aria: 'On a rope bridge at dusk, a wolf in plate armour with a tower shield wakes, its ember eyes light up, it lunges and its chain whips out, and Soren draws his sword.',
    stills: [1.4, 4.4, 6.0, 8.6],
    cam: [[0, 195, 760, 0.75], [2.4, 195, 820, 1.05], [5.0, 195, 560, 1.1, 1], [5.0, 210, 560, 1.2], [7.2, 195, 560, 1.2, 1],
      [7.2, 195, 420, 1.1], [9.6, 195, 410, 1.15, 1]],
    dips: [[7.2, EMB]],
    shake: [[3.6, F(4), 2], [F(128), F(6), 3]],
    layers: [
      { id: 'sky', flat: 1, art: 'cut.duskGorge', x: 0, y: 0, w: 390, h: 1100 },
      { id: 'mist', fx: [{ type: 'steam', from: 0, to: 9.6, x: 195, y: 1040, vx: 14, vy: -12, rate: 5, life: 3, r: 34, spread: 380, col: '#eea48f', still: 1.4 }] },
      { id: 'bridge', art: 'cut.ropeBridge', x: 0, y: 600, w: 390, h: 120 },
      { id: 'hound', art: 'foe.c1_hound', x: 70, y: 380, w: 260, h: 260, keys: HOUND },
      { id: 'eyes', art: 'cut.houndEyes', x: 70, y: 380, w: 260, h: 260,
        keys: [[0, { o: 0 }], [3.6, { o: 1, art: 'cut.houndEyes:flash' }], [3.75, { art: 'cut.houndEyes' }], [7.2, { o: 0 }]] },
      { id: 'chain', art: 'foe.c1_chain', x: 230, y: 470, w: 150, h: 90, ox: 10, oy: 45, ones: 1,
        keys: [[0, { o: 0 }], [5.0, { o: 1, r: 0 }], [F(124), { r: 12 }], [F(126), { r: -30, sx: 1.4, smear: [30, 0] }], [F(127), { r: -48, sx: 1.6 }],
          [F(128), { r: -54, sx: 1.7, smear: null }], [F(132), { r: -50, sx: 1.6 }], [7.2, { o: 0 }]] },
      { id: 'soren', art: 'portrait.soren:flat', x: 95, y: 260, w: 200, h: 240,
        keys: [[0, { o: 0 }], [7.2, { o: 1, y: 8 }], [7.5, { y: 0 }], [7.7, { art: 'portrait.soren:mad' }], [8.2, { sy: 1.01 }], [8.6, { sy: 1 }]] },
      { id: 'glow', fx: [{ type: 'sparks', from: 7.8, to: 9.6, n: 14, x: 150, y: 420, still: 8.6 }] }
    ],
    say: [{ at: 8.3, name: 'Soren', col: '#ff7a3c', text: 'Out of my way.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c1Opening: S1, c1Hound: S2 };
})(typeof window !== 'undefined' ? window : globalThis);
