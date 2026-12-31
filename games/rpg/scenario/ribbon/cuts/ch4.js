// Pip Ember & Ribbon cut-scenes, chapter 4 (ui/cut-player.js plays them; art: art/ch4/cuts.js, fx ink + sparks: art/cuts.js).
// c4Lullaby: ink wash, 8.4 s, before scene c4_lullaby (DESIGN 3: "his mother's lullaby by the fire", the chapter's memory).
// c4Stag: anime boss reveal, 9.2 s, before c4_stag. c4Shade: anime boss reveal, 9.6 s, before c4_shade.
// Data format: the rpg-cutscenes skill (scene-format.md). New data, not shot yet (HANDOVER open points).
(function (root) {
  'use strict';
  var N = '#3d2233', PAPER = '#f6e6cf', EMB = '#ff7a3c', SKY = '#5bb8f7';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // = RPGCut.rnd
  function ring(cx, cy, r, n, sy) { var p = []; for (var i = 0; i <= n; i++) { var a = 6.3 * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i + cx) - 0.5) * 0.08), cy + Math.sin(a) * r * (sy || 1)]); } return p; }

  // c4Lullaby shots: 1 now: the stone ring, the small fire, Soren sits alone, hold (0-2.8) | paper dip |
  // 2 long ago: the same fire, bigger; the Queen sings, the small boy asleep on her lap; notes rise (2.8-5.8) | paper dip |
  // 3 now: his left hand, the ember cracks glow soft and slow (a calm pulse), sparks rise, hold to ink (5.8-8.4).
  // Palette (closed): parchment, plum-brown ink and its washes, ONE colour: ember #ff7a3c.
  var S1 = {
    id: 'c4Lullaby', style: 'anime', w: 390, h: 693, len: 8.4, out: F(8), stills: [2.0, 4.8, 7.4],
    aria: 'Ink on parchment: Soren sits alone by a small fire, then long ago his mother sings by the same fire with him asleep on her lap, then his ember hand glows softly.',
    cam: [[0, 195, 346, 1], [2.8, 195, 336, 1.04, 1], [2.8, 195, 346, 1], [5.8, 195, 330, 1.05, 1], [5.8, 195, 360, 1], [8.4, 195, 340, 1.08, 1]],
    dips: [[2.8, PAPER], [5.8, PAPER]],
    layers: [
      { id: 'paper', flat: 1, art: 'cut.inkPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
      { id: 'ink', fx: [
        { type: 'ink', from: 0, to: 2.8, still: 2.0, marks: [
          { x: 195, y: 360, r: 190, at: 0.05, dur: 1.0, col: '#c98aa6', a: 0.1 },
          { d: ring(195, 470, 70, 16, 0.3), w: 6, at: 0.3, dur: 0.6 },
          { x: 195, y: 440, r: 40, at: 0.8, dur: 0.6, col: EMB, a: 0.3 },
          { d: [[20, 520], [370, 520]], w: 4, at: 1.0, dur: 0.4 } ] },
        { type: 'ink', from: 2.8, to: 5.8, still: 4.8, marks: [
          { x: 195, y: 340, r: 200, at: 2.85, dur: 0.9, col: '#c98aa6', a: 0.12 },
          { x: 120, y: 470, r: 60, at: 3.0, dur: 0.8, col: EMB, a: 0.35, pulse: 3 },
          { d: [[40, 540], [350, 540]], w: 5, at: 3.1, dur: 0.4 },
          { d: [[60, 140], [60, 540]], w: 10, at: 3.2, dur: 0.4 } ] },
        { type: 'ink', from: 5.8, to: 8.4, still: 7.4, marks: [
          { x: 195, y: 360, r: 210, at: 5.85, dur: 0.8, a: 0.08 },
          { x: 195, y: 330, r: 70, at: 6.2, dur: 1.2, col: EMB, a: 0.3, pulse: 2 },
          { d: [[170, 330], [184, 316], [178, 304], [194, 292]], w: 3, col: EMB, a: 0.9, at: 6.6, dur: 0.6 },
          { d: [[200, 340], [214, 326], [208, 312]], w: 3, col: EMB, a: 0.9, at: 6.9, dur: 0.5 } ] }
      ] },
      { id: 'soren', art: 'ink.c4sorenSit', x: 150, y: 330, w: 160, h: 160,
        keys: [[0, { o: 0 }], [0.6, { o: 0.6 }], [0.85, { o: 1 }], [1.6, { y: 332 }], [2.2, { y: 330 }], [2.8, { o: 0 }]] },
      { id: 'queen', art: 'ink.c4queenSing', x: 150, y: 300, w: 240, h: 220,
        keys: [[0, { o: 0 }], [2.8, { o: 0.5 }], [3.05, { o: 1 }], [4.0, { r: -1 }], [4.6, { r: 0 }], [5.2, { r: -1 }], [5.8, { o: 0 }]] },
      { id: 'notes', art: 'ink.c4notes', x: 230, y: 220, w: 120, h: 120,
        keys: [[0, { o: 0 }], [3.6, { o: 1, y: 240 }], [4.1, { y: 226 }], [4.6, { y: 210 }], [5.1, { y: 196, o: 0.6 }], [5.8, { o: 0 }]] },
      { id: 'hand', art: 'ink.hand', x: 106, y: 240, w: 180, h: 180,
        keys: [[0, { o: 0 }], [5.8, { o: 0.5, y: 256 }], [6.1, { o: 1, y: 246 }], [6.6, { y: 240 }], [7.6, { y: 238 }]] },
      { id: 'spark', fx: [{ type: 'sparks', from: 6.4, to: 8.4, n: 14, x: 196, y: 300, still: 7.4 }] }
    ],
    say: [{ at: 3.5, until: 5.7, name: 'The Queen', col: '#9b7fe6', text: 'Little ember, sleep. The wood will keep you.' }]
  };

  // c4Stag, 9.2 s, anime (boss reveal). World 390 x 1100 (the glade at night, pines in three rows).
  // Shots: 1 wide: the dark wood, the moon, blue lanterns drift between the trees (0-2.4) |
  // 2 pan down: the Stag steps out on twos, antlers first; the eye holes and the empty chest light blue, hold (2.4-5.0) |
  // 3 SAKUGA, on ones: it rears, 4 frames back, 2 smears, the antlers sweep at camera, settle (5.0-7.0) | sky dip |
  // 4 Soren and Bram, side by side; the line (7.0-9.2).
  // Palette (closed): gloom violets, pine, bone; ONE accent: blue fire (kit sky).
  var STAG = [[0, { o: 0, dim: 1 }], [2.4, { o: 1, y: 420 }], [F(62), { y: 410 }], [F(66), { y: 400 }], [F(70), { y: 392 }], [3.6, { dim: 0 }],
    [5.0, { r: 0 }], [F(122), { r: 4 }], [F(124), { r: 8, y: 400 }], [F(126), { r: -10, sy: 1.12, smear: [-30, 0] }], [F(127), { r: -18, sx: 1.06, smear: [-16, 0] }],
    [F(128), { r: -22, sx: 1, sy: 1, smear: null }], [F(132), { r: -16 }], [F(136), { r: -18 }], [7.0, { o: 0 }]];
  var S2 = {
    id: 'c4Stag', style: 'anime', w: 390, h: 693, len: 9.2, out: F(8), stills: [1.4, 4.4, 6.0, 8.4],
    aria: 'In a dark purple wood, blue lanterns drift between the pines, a huge stag with an empty ribcage steps out, its eyes light blue, it rears and sweeps its antlers, and Soren and Bram stand ready.',
    cam: [[0, 195, 420, 0.75], [2.4, 195, 560, 1.0], [5.0, 195, 600, 1.0, 1], [5.0, 195, 560, 1.18], [7.0, 195, 560, 1.18, 1], [7.0, 195, 420, 1.05], [9.2, 195, 410, 1.1, 1]],
    dips: [[7.0, SKY]],
    shake: [[3.6, F(4), 2], [F(128), F(6), 3]],
    layers: [
      { id: 'wood', flat: 1, art: 'cut.c4nightWood', x: 0, y: 0, w: 390, h: 1100 },
      { id: 'mist', fx: [{ type: 'steam', from: 0, to: 9.2, x: 195, y: 980, vx: 10, vy: -10, rate: 5, life: 3, r: 34, spread: 380, col: '#b9a6d6', still: 1.4 }] },
      { id: 'lantern', art: 'foe.c4_lanterns', x: 40, y: 300, w: 150, h: 120,
        keys: [[0, { o: 1 }], [0.5, { y: 296 }], [1.0, { y: 300 }], [1.5, { y: 294 }], [2.0, { y: 298 }], [2.4, { o: 0 }]] },
      { id: 'stag', art: 'foe.c4_stag', x: 65, y: 420, w: 260, h: 240, ox: 130, oy: 240, ones: 1, keys: STAG },
      { id: 'eyes', art: 'cut.c4stagEyes', x: 65, y: 392, w: 260, h: 240, ox: 130, oy: 240,
        keys: [[0, { o: 0 }], [3.6, { o: 1, art: 'cut.c4stagEyes:flash' }], [3.75, { art: 'cut.c4stagEyes' }], [5.0, { o: 0 }]] },
      { id: 'front', fx: [{ type: 'lines', from: F(126), to: F(146), x: 195, y: 330, n: 12, ang: 0, fan: 6.2832, col: SKY, still: 6.0 }] },
      { id: 'soren', art: 'portrait.soren:flat', x: 40, y: 290, w: 170, h: 210,
        keys: [[0, { o: 0 }], [7.0, { o: 1, y: 298 }], [7.3, { y: 290 }], [7.8, { art: 'portrait.soren:mad' }]] },
      { id: 'bram', art: 'portrait.bram:flat', x: 190, y: 296, w: 170, h: 210,
        keys: [[0, { o: 0 }], [7.0, { o: 1, y: 304 }], [7.3, { y: 296 }], [8.2, { sy: 1.01 }], [8.6, { sy: 1 }]] }
    ],
    say: [{ at: 7.9, name: 'Bram', col: '#5bb8f7', text: 'Stay calm, lad. I have your back.' }]
  };

  // c4Shade, 9.6 s, anime (boss reveal). World 390 x 1000 (the inner shrine: pillars, the altar, a dark mirror).
  // Shots: 1 wide: the shrine hall, a dim light, the mirror on the altar (0-2.4) |
  // 2 push in: inside the mirror a shape like Soren; it steps OUT on twos; ember eyes snap on, hold (2.4-5.2) |
  // 3 SAKUGA, on ones: it draws a black sword, 4 frames back, 2 smears, the slash at camera (5.2-7.2) | ember dip |
  // 4 Soren close, mad then calm: the curse look fades to flat; the line (7.2-9.6).
  // Palette (closed): shrine dark, violet, stone; ONE accent: ember #ff7a3c.
  var SHADE = [[0, { o: 0, dim: 1 }], [2.4, { o: 0.4, x: 85, y: 400, sx: 0.8, sy: 0.8 }], [F(66), { o: 0.7, y: 420 }], [F(70), { o: 1, y: 440, sx: 0.9, sy: 0.9 }],
    [F(74), { y: 460, sx: 1, sy: 1 }], [4.2, { dim: 0 }], [5.2, { x: 85 }], [F(126), { x: 95 }], [F(128), { x: 60, smear: [40, 0] }], [F(129), { x: 44, smear: [20, 0] }],
    [F(130), { x: 40, smear: null }], [F(134), { x: 46 }], [F(138), { x: 44 }], [7.2, { o: 0 }]];
  var S3 = {
    id: 'c4Shade', style: 'anime', w: 390, h: 693, len: 9.6, out: F(8), stills: [1.4, 4.6, 6.2, 8.8],
    aria: 'In a dark shrine a mirror stands on the altar, a black shape like Soren steps out of it, its ember eyes light up, it slashes with a black sword, and Soren looks at it, angry, then calm.',
    cam: [[0, 195, 520, 0.8], [2.4, 195, 600, 1.0], [5.2, 195, 580, 1.05, 1], [5.2, 195, 580, 1.2], [7.2, 195, 580, 1.2, 1], [7.2, 195, 400, 1.05], [9.6, 195, 396, 1.12, 1]],
    dips: [[7.2, EMB]],
    shake: [[4.2, F(4), 2], [F(130), F(6), 3]],
    layers: [
      { id: 'hall', flat: 1, art: 'cut.c4shrineHall', x: 0, y: 0, w: 390, h: 1000 },
      { id: 'smoke', fx: [{ type: 'steam', from: 2.4, to: 7.2, x: 195, y: 720, vx: 0, vy: -20, rate: 6, life: 2.4, r: 30, spread: 200, col: '#4b3f8f', still: 4.6 }] },
      { id: 'shade', art: 'foe.c4_shadebody', x: 85, y: 460, w: 220, h: 200, ox: 110, oy: 200, ones: 1, keys: SHADE },
      { id: 'eyes', art: 'cut.c4shadeEyes', x: 85, y: 460, w: 220, h: 200, ox: 110, oy: 200,
        keys: [[0, { o: 0 }], [4.2, { o: 1, art: 'cut.c4shadeEyes:flash' }], [4.35, { art: 'cut.c4shadeEyes' }], [5.2, { o: 0 }]] },
      { id: 'front', fx: [{ type: 'lines', from: F(128), to: F(148), x: 195, y: 330, n: 12, ang: 0, fan: 6.2832, col: EMB, still: 6.2 }] },
      { id: 'soren', art: 'portrait.soren:mad', x: 95, y: 250, w: 200, h: 240,
        keys: [[0, { o: 0 }], [7.2, { o: 1, y: 258 }], [7.5, { y: 250 }], [8.3, { art: 'portrait.soren:flat' }], [8.8, { sy: 1.01 }], [9.2, { sy: 1 }]] },
      { id: 'bar', art: 'cut.c4bar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [7.2, { o: 1 }]] },
      { id: 'glow', fx: [{ type: 'sparks', from: 8.3, to: 9.6, n: 10, x: 150, y: 420, still: 8.8 }] }
    ],
    say: [{ at: 8.4, name: 'Soren', col: '#ff7a3c', text: 'You wear my face. I will not feed you.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2; R[S3.id] = S3;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c4Lullaby: S1, c4Stag: S2, c4Shade: S3 };
})(typeof window !== 'undefined' ? window : globalThis);
