// Pip Star Crew cut-scenes, chapter 6 (ui/cut-player.js plays them; art in art/cuts2.js and art/cuts.js). Owner: visuals.
// hushReveal (anime, the Hush Core turns in the Core Chamber, before scene 'c6_core') and gardenEnding (ink wash, the
// Heart goes quiet and becomes the Gardener, before scene 'c6_calm'). fx snow and ink come from cuts/ch3.js.
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; }, P = root.RPGArt.P, rnd = root.RPGCut.rnd;
  function brace(id, cx, t0, s) {   // a hero portrait pops in big on the bar, rocks back and settles (twos)
    return { id: id, art: 'portrait.' + id + ':mad', screen: 1, x: cx - 48, y: 442, w: 96, h: 120, ox: 48, oy: 120,
      keys: [[0, { o: 0 }], [6.8, { o: 1, sx: s, sy: s }], [t0, { x: -8, r: -4 }], [t0 + F(6), { x: -3, r: -1 }], [t0 + F(10), { x: 0, r: 0 }]] };
  }
  function roots(id, v, x, t, d) {   // a pair of Roots slides in from the side (twos), dark until the eye opens
    return { id: id, art: 'cut.hroots' + (v ? ':' + v : ''), x: x, y: 640, w: 260, h: 110,
      keys: [[0, { o: 0, x: d * 160, dim: 1 }], [F(t), { o: 1, x: d * 90 }], [F(t + 2), { x: d * 30 }], [F(t + 4), { x: -d * 6 }], [F(t + 6), { x: 0 }],
        [F(120), { dim: 0 }], [6.8, { o: 0 }]] };
  }
  // hushReveal, 9.6 s. Shots: 1 wide Core Chamber, grey motes drift down, the glow hums (0-2.2) | 2 push in on the
  // Shell, dark; the Roots slide in from both sides, hold (2.2-4.6) | 3 SAKUGA: the Shell sinks 4 frames, then smears
  // up, its eye snaps open, SHHHHH (4.6-6.8) | mint dip | 4 Kip, Oda, Bex and Lumo brace, Oda's line (6.8-9.6).
  // World 560 x 1000. Palette: art/cuts2.js.
  var S1 = {
    id: 'hushReveal', style: 'anime', w: 390, h: 693, len: 9.6, out: F(8),
    aria: 'Grey motes drift in the round Core Chamber. Roots slide in round a huge sleeping Shell, then the Shell rises, its lemon eye opens with a SHHHHH, and the crew braces.',
    stills: [1.2, 4.2, 5.6, 8.6],
    cam: [[0, 280, 520, 0.72], [2.2, 280, 680, 1.0], [4.4, 280, 700, 1.1, 1], [4.6, 280, 600, 1.15], [6.8, 195, 346.5, 1]],
    dips: [[6.8, '#8ff0c0']],
    shake: [[F(120), F(7), 3], [F(128), 0.17, 2]],
    layers: [
      { id: 'chamber', flat: 1, art: 'cut.chamber', x: 0, y: 0, w: 560, h: 1000 },
      { id: 'burst', art: 'cut.hburst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(120), { o: 1 }], [F(124), { art: 'cut.hburst:b' }], [F(128), { art: 'cut.hburst' }], [F(132), { art: 'cut.hburst:b' }],
          [F(140), { art: 'cut.hburst' }], [F(150), { art: 'cut.hburst:b' }], [6.8, { o: 0 }]] },
      roots('rootsl', '', 0, 60, -1), roots('rootsr', 'r', 300, 76, 1),
      // the expensive shot: the Shell sinks 4 frames, then smears up on ones, overshoots, settles and holds
      { id: 'shell', art: 'cut.hshell', x: 130, y: 470, w: 300, h: 300, ox: 150, oy: 300, ones: 1,
        keys: [[0, { o: 0 }], [2.2, { o: 1, dim: 1 }], [F(112), { y: 10, sy: 0.92 }], [F(116), { y: 24, sy: 0.86 }], [F(120), { y: -40, sy: 1.22, smear: [0, 70], dim: 0 }],
          [F(121), { y: -70, sy: 1.1, smear: [0, 34] }], [F(122), { y: -58, sx: 1.05, sy: 0.95, smear: null }], [F(124), { y: -50, sx: 1, sy: 1 }],
          [F(126), { art: 'cut.hshell:flash' }], [F(128), { art: 'cut.hshell' }], [F(130), { y: -54 }], [F(140), { y: -52 }], [6.8, { o: 0 }]] },
      { id: 'eye', art: 'cut.heye', x: 130, y: 470, w: 300, h: 300, ox: 150, oy: 300,
        keys: [[0, { o: 0 }], [F(126), { o: 1, y: -50, sy: 0.2 }], [F(128), { sy: 1.1 }], [F(130), { y: -54, sy: 1 }], [F(140), { y: -52 }], [6.8, { o: 0 }]] },
      { id: 'motes', fx: [{ type: 'snow', from: 0, to: 9.6, n: 30, col: '#cfc8ef', still: 1.2 }] },
      brace('kip', 60, 7.3, 1.45), brace('oda', 150, 7.4, 1.4), brace('bex', 240, 7.5, 1.45), brace('lumo', 330, 7.6, 1.5),
      { id: 'bar', art: 'cut.hbar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [6.8, { o: 1 }]] },
      { id: 'front', fx: [
        { type: 'steam', from: F(120), to: 6.4, x: 280, y: 720, vx: 0, vy: -460, rate: 22, life: 0.7, r: 22, spread: 220, col: '#cfc8ef', still: 5.6 },
        { type: 'lines', from: F(120), to: 6.2, x: 195, y: 300, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffffff', still: 5.6 }] },
      { id: 'shhh', art: 'cut.shhh', screen: 1, x: 65, y: 90, w: 260, h: 96, ox: 130, oy: 48,
        keys: [[0, { o: 0 }], [F(128), { o: 1, r: 6, sx: 1.4, sy: 1.4 }], [F(130), { r: 4, sx: 1, sy: 1 }], [F(132), { art: 'cut.shhh:b', r: 7 }], [F(134), { art: 'cut.shhh', r: 5 }],
          [F(140), { art: 'cut.shhh:b' }], [F(148), { art: 'cut.shhh' }], [6.4, { o: 0 }]] }
    ],
    say: [{ at: 7.8, name: 'Oda', col: '#58c98b', text: 'Roots first. All four at once!' }]
  };

  // gardenEnding, 8.8 s, ink wash. Shots: 1 a wash blooms, the brush paints the Heart, round and calm (0-2.4) | 2 vines
  // curl out of it and one mint leaf opens, its only colour (2.4-5.0) | 3 the ground line far below, three wells,
  // and a soft peri wash of water rises in them; the line (5.0-8.8). The brush is the actor. Palette: rice paper,
  // navy ink, peri wash, one mint leaf.
  function ring(cx, cy, r, n, a0, a1) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i) - 0.5) * 0.06), cy + Math.sin(a) * r]); } return p; }
  function curl(x, y, d, s) { var p = []; for (var i = 0; i <= 12; i++) { var a = i / 12 * 4.2; p.push([x + d * (i * 9 * s + Math.sin(a) * 14 * s), y - i * 6 * s + Math.cos(a) * 10 * s]); } return p; }
  function well(x) { return [[x - 24, 520], [x - 22, 566], [x + 22, 566], [x + 24, 520]]; }
  var leaf = [[0, 0], [-14, -12], [-16, -30], [-4, -46], [8, -30], [6, -12], [0, 0]].map(function (p) { return [195 + p[0], 176 + p[1]]; });
  var S2 = {
    id: 'gardenEnding', style: 'anime', w: 390, h: 693, len: 8.8, out: 0.4, stills: [2.4, 4.8, 7.6],
    aria: 'An ink drawing paints itself: a round, calm heart, vines that curl out of it and one green leaf; far below, three wells fill with water. The Gardener says: shared air grows.',
    cam: [[0, 195, 300, 1.05], [5.0, 195, 330, 1, 1], [8.8, 195, 346, 0.96, 1]],
    layers: [
      { id: 'paper', flat: 1, art: 'cut.inkPaper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
      { id: 'ink', fx: [{ type: 'ink', from: 0, to: 8.8, marks: [
        { x: 195, y: 270, r: 140, at: 0.1, dur: 1.4, col: P.peri, a: 0.14 },
        { d: ring(195, 270, 64, 28, -1.5, 4.75), w: 10, at: 0.6, dur: 1.2 },
        { d: [[176, 266], [184, 262], [192, 266]], w: 4, at: 1.9, dur: 0.2 }, { d: [[200, 266], [208, 262], [216, 266]], w: 4, at: 2.05, dur: 0.2 },
        { d: ring(196, 284, 14, 8, 0.5, 2.6), w: 4, at: 2.2, dur: 0.25 },
        { d: curl(136, 300, -1, 1.1), w: 7, at: 2.5, dur: 0.6 }, { d: curl(254, 300, 1, 1.1), w: 7, at: 2.8, dur: 0.6 },
        { d: [[195, 206], [196, 192], [195, 176]], w: 4, at: 3.4, dur: 0.25 },
        { d: leaf, w: 4, at: 3.6, dur: 0.45 },
        { x: 191, y: 152, r: 22, sx: 0.5, at: 4.1, dur: 0.6, col: P.mint, a: 0.8 },
        { d: [[60, 440], [150, 436], [250, 440], [340, 434]], w: 6, at: 5.0, dur: 0.5 },
        { d: [[195, 336], [192, 380], [196, 430]], w: 3, at: 5.2, dur: 0.4 },
        { d: well(95), w: 5, at: 5.5, dur: 0.3 }, { d: well(195), w: 5, at: 5.75, dur: 0.3 }, { d: well(295), w: 5, at: 6.0, dur: 0.3 },
        { x: 95, y: 554, r: 26, sq: 0.35, at: 6.3, dur: 0.9, col: P.peri, a: 0.5 }, { x: 195, y: 554, r: 26, sq: 0.35, at: 6.5, dur: 0.9, col: P.peri, a: 0.5 },
        { x: 295, y: 554, r: 26, sq: 0.35, at: 6.7, dur: 0.9, col: P.peri, a: 0.5 }
      ] }] }
    ],
    say: [{ at: 7.0, name: 'The Gardener', col: '#58c98b', text: 'Shared air... grows.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
})(typeof window !== 'undefined' ? window : globalThis);
