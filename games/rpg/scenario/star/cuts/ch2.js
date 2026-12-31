// Pip Star Crew cut-scenes, chapter 2 (ui/cut-player.js plays them; art in art/cuts.js). Owner: visuals job.
// queenReveal (anime, before scene 'queen'). Data format: the rpg-cutscenes skill.
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  // queenReveal, 9.6 s. Shots: 1 wide cave, dust drifts, a dark shape in the nest (0-2.2) | 2 pan up to her, the
  // crown lights, hold (2.2-4.8) | 3 SAKUGA: her wings snap open, FWOOM, dust blasts out (4.8-7.0) | lemon dip |
  // 4 Kip, Bex and Oda brace, the line (7.0-9.6). World 560 x 1100. Palette: art/cuts.js header.
  var DIM = [[0, { dim: 1 }], [F(102), { dim: 0 }], [7.0, { o: 0 }]];
  var WL = [[0, { r: 50 }], [F(116), { r: 58 }], [F(118), { r: 62 }], [F(122), { r: 10, smear: [-40, -10] }], [F(123), { r: -10, smear: [-20, -4] }],
    [F(124), { r: -14, smear: null }], [F(126), { r: -4 }], [F(128), { r: 0 }], [F(150), { r: -2 }], [F(156), { r: 0 }], [7.0, { o: 0 }]];
  var WR = WL.map(function (k) { var o = {}; for (var x in k[1]) o[x] = x === 'r' ? -k[1][x] : x === 'smear' && k[1][x] ? [-k[1][x][0], k[1][x][1]] : k[1][x]; return [k[0], o]; });
  function both(a, b) { return a.concat(b).sort(function (x, y) { return x[0] - y[0]; }); }   // merge key lists in time order (stable)
  function brace(id, cx, t0, s) {   // a hero portrait pops in big on the bar, rocks back and settles (twos)
    return { id: id, art: 'portrait.' + id + ':mad', screen: 1, x: cx - 48, y: 442, w: 96, h: 120, ox: 48, oy: 120,
      keys: [[0, { o: 0 }], [7.0, { o: 1, sx: s, sy: s }], [t0, { x: -8, r: -4 }], [t0 + F(6), { x: -3, r: -1 }], [t0 + F(10), { x: 0, r: 0 }]] };
  }
  var S = {
    id: 'queenReveal', style: 'anime', w: 390, h: 693, len: 9.6, out: F(8),
    aria: 'Deep in the cave the Dust Queen wakes: her crown lights up, her wings snap open with a FWOOM of dust, and Kip, Bex and Oda brace.',
    stills: [1.2, 4.4, 5.8, 8.6],
    cam: [[0, 280, 640, 0.72], [2.2, 280, 820, 1.0], [4.2, 280, 400, 1.1, 1], [4.8, 280, 390, 1.25], [7.0, 195, 346.5, 1]],
    dips: [[7.0, '#ffe36e']],
    shake: [[F(102), 0.17, 2], [F(122), F(7), 3]],
    layers: [
      { id: 'cave', flat: 1, art: 'cut.cave', x: 0, y: 0, w: 560, h: 1100 },
      { id: 'back', fx: [
        { type: 'steam', from: 0, to: 7.0, x: 280, y: 1020, vx: 20, vy: -30, rate: 6, life: 3, r: 30, spread: 500, col: '#e8b96a', still: 1.2 },
        { type: 'steam', from: 2.2, to: 4.8, x: 280, y: 520, vx: 0, vy: -40, rate: 6, life: 1.8, r: 14, spread: 120, col: '#f6d58e', still: 4.4 },
        { type: 'steam', from: 7.0, to: 9.6, x: -60, y: 330, vx: 520, vy: -10, rate: 20, life: 1.1, r: 30, spread: 320, screen: 1, col: '#f6d58e', still: 8.6 }] },
      { id: 'burst', art: 'cut.qburst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(122), { o: 1 }], [F(126), { art: 'cut.qburst:b' }], [F(130), { art: 'cut.qburst' }], [F(134), { art: 'cut.qburst:b' }],
          [F(140), { art: 'cut.qburst' }], [F(150), { art: 'cut.qburst:b' }], [F(160), { art: 'cut.qburst' }], [7.0, { o: 0 }]] },
      // the expensive shot: both wings fold tighter for 4 frames, then smear open on ones, overshoot, settle, hold
      { id: 'wingL', art: 'cut.qwingL', x: 92, y: 290, w: 140, h: 198, ox: 140, oy: 50, ones: 1, keys: both(DIM, WL) },
      { id: 'wingR', art: 'cut.qwingR', x: 328, y: 290, w: 140, h: 198, ox: 0, oy: 50, ones: 1, keys: both(DIM, WR) },
      { id: 'queen', art: 'cut.queen', x: 150, y: 250, w: 260, h: 260,
        keys: [[0, { dim: 1 }], [F(102), { dim: 0, art: 'cut.queen:flash' }], [F(106), { art: 'cut.queen' }], [F(118), { y: 6 }], [F(122), { y: -10 }], [F(126), { y: 0 }], [7.0, { o: 0 }]] },
      brace('kip', 80, 7.5, 1.7), brace('bex', 195, 7.6, 1.8), brace('oda', 310, 7.7, 1.6),
      { id: 'bar', art: 'cut.qbar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [7.0, { o: 1 }]] },
      { id: 'front', fx: [
        { type: 'steam', from: F(122), to: 6.6, x: 195, y: 360, vx: -420, vy: 40, rate: 30, life: 0.9, r: 34, spread: 30, screen: 1, col: '#f6d58e', still: 5.8 },
        { type: 'steam', from: F(122), to: 6.6, x: 195, y: 360, vx: 420, vy: 40, rate: 30, life: 0.9, r: 34, spread: 30, screen: 1, col: '#f6d58e', still: 5.8 },
        { type: 'lines', from: F(122), to: 6.4, x: 195, y: 330, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffe36e', still: 5.8 }] },
      { id: 'fwoom', art: 'cut.fwoom', screen: 1, x: 70, y: 96, w: 250, h: 96, ox: 125, oy: 48,
        keys: [[0, { o: 0 }], [F(124), { o: 1, r: -8, sx: 1.4, sy: 1.4 }], [F(126), { r: -6, sx: 1, sy: 1 }], [F(128), { art: 'cut.fwoom:b', r: -9 }], [F(130), { art: 'cut.fwoom', r: -7 }],
          [F(134), { art: 'cut.fwoom:b' }], [F(140), { art: 'cut.fwoom' }], [F(150), { art: 'cut.fwoom:b' }], [6.6, { o: 0 }]] }
    ],
    say: [{ at: 7.9, name: 'Bex', col: '#ff6b5a', text: 'Those wings make the storm. I will smash one!' }]
  };
  (root.RPGCutScenes = root.RPGCutScenes || {})[S.id] = S;
})(typeof window !== 'undefined' ? window : globalThis);
