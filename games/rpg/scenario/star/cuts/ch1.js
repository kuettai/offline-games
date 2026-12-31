// Pip Star Crew cut-scenes, chapter 1 (ui/cut-player.js plays them; art in art/cuts.js). Owner: visuals job.
// golemReveal (anime, the Pump Golem wakes, before scene 'roots') and gogglesMemory (paper theatre played in
// stop-motion, the goggles flashback, before scene 'goggles'). Data format: the rpg-cutscenes skill.
(function (root) {
  'use strict';
  // golemReveal, 10.6 s. Shots: 1 wide hall (0-2.2) | 2 pan up the Golem, eyes snap on, hold (2.2-5.4) |
  // 3 SAKUGA: the Valve Arm swings and hisses (5.4-7.6) | pink dip | 4 Kip and Oda brace, the line (7.6-10.6).
  // World 560 x 1300. Oda blinks once (her closed-eye face for 2 frames) at 9.4 s.
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  var GOLEM = [[0, { dim: 1 }], [4.25, { dim: 0 }], [5.4, { dim: 1 }], [7.6, { o: 0 }]];
  var KIP = [[7.6, { sx: 2.6, sy: 2.6 }], [8.083, { x: -10, r: -4 }], [8.333, { x: -3, r: -1 }], [8.5, { x: -2, r: 0 }]];
  var ODA = [[7.6, { sx: 2.3, sy: 2.3 }], [8.167, { x: -8, r: -3 }], [8.417, { x: -2, r: -1 }], [8.583, { x: -1, r: 0 }]];
  var S1 = {
    id: 'golemReveal', style: 'anime', aria: 'The Pump Golem wakes in the dark hall: its eyes light up pink, its valve arm swings with a HSSS of steam, and Kip and Oda brace.',
    w: 390, h: 693, len: 10.6, out: F(8),
    stills: [1.2, 4.6, 6.25, 9.2],
    cam: [[0, 280, 780, 0.7], [2.2, 285, 1185, 1.2], [4.2, 285, 990, 1.2, 1], [4.3, 285, 990, 1.2], [5.4, 285, 990, 1.27, 1],
      [5.4, 455, 1010, 1.3], [7.6, 200, 560, 1.2]],
    dips: [[7.6, '#ff5fa8']],
    shake: [[4.25, 0.17, 2], [F(142), F(7), 3]],
    layers: [
      { id: 'hall', flat: 1, art: 'cut.hall', x: 0, y: 0, w: 560, h: 1300 },
      { id: 'lamp', art: 'cut.lamp', x: 250, y: 260, w: 60, h: 120, ox: 30, oy: 0,
        keys: [[0, { r: -5 }], [0.5, { r: -2 }], [1, { r: 3 }], [1.5, { r: 5 }], [2, { r: 2 }], [2.5, { r: -3 }], [3, { r: -5 }], [3.5, { r: -2 }], [4, { r: 3 }], [4.5, { r: 5 }]] },
      { id: 'back', fx: [
        { type: 'steam', from: 0, to: 7.6, x: 230, y: 490, vx: 18, vy: -50, rate: 5, life: 2.4, r: 16, spread: 10, still: 1.6 },
        { type: 'steam', from: 0, to: 7.6, x: 470, y: 250, vx: -14, vy: -40, rate: 4, life: 2.6, r: 14, spread: 8, still: 1.6 },
        { type: 'steam', from: 0, to: 7.6, x: 280, y: 1236, vx: 24, vy: -6, rate: 6, life: 3, r: 30, spread: 520, col: '#c9c9ff', still: 1.6 },
        { type: 'steam', from: 2.2, to: 5.4, x: 104, y: 806, vx: -10, vy: -70, rate: 8, life: 1.6, r: 14, spread: 6, still: 4.6 },
        { type: 'steam', from: 7.6, to: 10.6, x: -60, y: 330, vx: 560, vy: -10, rate: 24, life: 1.1, r: 34, spread: 320, screen: 1, col: '#c9c9ff', still: 9.2 }] },
      { id: 'burst', art: 'cut.burst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(142), { o: 1 }], [F(146), { art: 'cut.burst:b' }], [F(150), { art: 'cut.burst' }], [F(154), { art: 'cut.burst:b' }],
          [F(158), { art: 'cut.burst' }], [F(166), { art: 'cut.burst:b' }], [F(174), { art: 'cut.burst' }], [7.6, { o: 0 }]] },
      { id: 'golem', art: 'foe.golembody', x: 40, y: 760, w: 480, h: 480, keys: GOLEM },
      { id: 'eyes', art: 'cut.eyes', x: 40, y: 760, w: 480, h: 480,
        keys: [[0, { o: 0 }], [4.25, { o: 1, art: 'cut.eyes:flash' }], [4.417, { art: 'cut.eyes' }], [7.6, { o: 0 }]] },
      // the expensive shot: 4 frames the other way, two smears on ones, the hit, overshoot, settle, hold
      { id: 'arm', art: 'foe.valvearm', x: 359, y: 867, w: 200, h: 283, ox: 33, oy: 33, ones: 1,
        keys: [[0, { r: 0 }], [F(134), { r: -7, y: -3 }], [F(137), { r: -13, y: -5 }], [F(140), { r: 4, y: -2, sy: 1.22, smear: [34, -46] }],
          [F(141), { r: 22, y: 0, sy: 1.1, smear: [18, -26] }], [F(142), { r: 33, sx: 1.06, sy: 0.94, smear: null }], [F(144), { r: 37, sx: 1, sy: 1 }],
          [F(146), { r: 29 }], [F(148), { r: 31 }], [F(166), { r: 30, y: 1 }], [F(172), { r: 31, y: 0 }], [7.6, { o: 0 }]] },
      { id: 'oda', art: 'portrait.oda:flat', screen: 1, x: 240, y: 442, w: 96, h: 120, ox: 48, oy: 120, keys: [[0, { o: 0 }]].concat(ODA.map(function (k, i) { return [k[0], i ? k[1] : { o: 1, sx: 2.3, sy: 2.3 }]; })).concat([[9.417, { art: 'portrait.oda:smile' }], [9.5, { art: 'portrait.oda:flat' }]]) },
      { id: 'kip', art: 'portrait.kip:open', screen: 1, x: 72, y: 452, w: 96, h: 120, ox: 48, oy: 120, keys: [[0, { o: 0 }]].concat(KIP.map(function (k, i) { return [k[0], i ? k[1] : { o: 1, sx: 2.6, sy: 2.6 }]; })) },
      { id: 'bar', art: 'cut.bar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [7.6, { o: 1 }]] },
      { id: 'front', fx: [
        { type: 'steam', from: F(142), to: 7.3, x: 372, y: 1100, vx: -380, vy: 60, rate: 48, life: 0.9, r: 38, spread: 30, still: 6.25 },
        { type: 'lines', from: F(142), to: 6.7, x: 98, y: 478, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffe36e', still: 6.25 }] },
      { id: 'hiss', art: 'cut.hiss', screen: 1, x: 170, y: 120, w: 210, h: 90, ox: 105, oy: 45,
        keys: [[0, { o: 0 }], [F(143), { o: 1, r: -8 }], [F(145), { art: 'cut.hiss:b', r: -6 }], [F(147), { art: 'cut.hiss', r: -9 }], [F(149), { art: 'cut.hiss:b', r: -7 }],
          [F(151), { art: 'cut.hiss', r: -8 }], [F(155), { art: 'cut.hiss:b' }], [F(159), { art: 'cut.hiss' }], [F(163), { art: 'cut.hiss:b' }], [7.3, { o: 0 }]] }
    ],
    say: [{ at: 8.45, name: 'Kip', col: '#ffb547', text: 'Brace, Oda! That arm makes the steam.' }]
  };

  // gogglesMemory, 7.4 s. Shots: 1 the lit screen, Dad and young Kip on their rods (0-2.5) | 2 Kip waves, Dad
  // walks off over the dunes (2.5-5.5) | 3 Kip alone, the sun sinks (5.5-7.4). Stop-motion: 8 fps, boil, grain.
  var bob = function (x0, x1, t0, t1, step, up) {   // a walk on threes: x moves, y hops each step
    var k = [], n = Math.round((t1 - t0) / step);
    for (var i = 0; i <= n; i++) k.push([t0 + i * step, { x: x0 + (x1 - x0) * i / n, y: i % 2 ? -up : 0 }]);
    return k;
  };
  var S2 = {
    id: 'gogglesMemory', style: 'stop', aria: 'A paper theatre: four years ago Kip waves as Dad, in his hat, walks off over the dunes to find the old lab. He never came back.',
    w: 390, h: 693, len: 7.4, out: 0.4, stills: [1.2, 4.0, 6.4],
    cam: [[0, 195, 346.5, 1]],
    layers: [
      { id: 'stage', flat: 1, art: 'cut.ptStage', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, {}], [0.375, { art: 'cut.ptStage:b' }], [0.75, { art: 'cut.ptStage' }], [1.5, { art: 'cut.ptStage:b' }], [1.875, { art: 'cut.ptStage' }],
          [3, { art: 'cut.ptStage:b' }], [3.25, { art: 'cut.ptStage' }], [4.5, { art: 'cut.ptStage:b' }], [5, { art: 'cut.ptStage' }], [6.25, { art: 'cut.ptStage:b' }]] },
      { id: 'sun', art: 'cut.ptSun', screen: 1, x: 280, y: 130, w: 60, h: 460, keys: bob(0, 0, 0, 7.4, 0.5, 0).map(function (k, i) { return [k[0], { y: i * 13 }]; }) },
      { id: 'dunes', cls: 'sil', art: 'cut.ptDunes', screen: 1, x: 0, y: 420, w: 760, h: 160, keys: bob(0, -260, 0, 7.4, 0.25, 0) },
      { id: 'joss', cls: 'sil', art: 'cut.ptJoss', screen: 1, x: 150, y: 330, w: 98, h: 130, ox: 49, oy: 130,
        keys: [[0, { sx: 1.6, sy: 1.6 }], [0.5, { r: -2 }], [1, { r: 0 }], [1.5, { r: 2 }]].concat(bob(0, 300, 2.5, 5.5, 0.375, 7)) },
      { id: 'kip', cls: 'sil', art: 'cut.ptKip', screen: 1, x: 60, y: 380, w: 98, h: 130, ox: 49, oy: 130,
        keys: [[0, { sx: 1.1, sy: 1.1 }], [2.75, { y: -14, r: 4 }], [3.125, { y: 0, r: 0 }], [3.5, { y: -14, r: -4 }], [3.875, { y: 0, r: 0 }], [4.25, { y: -10, r: 3 }], [4.625, { y: 0, r: 0 }],
          [5.5, { r: -3 }], [6, { r: -6, y: 4 }]] },
      { id: 'board', flat: 1, art: 'cut.ptBoard', screen: 1, x: 0, y: 560, w: 390, h: 140 }
    ],
    say: [{ at: 0.5, until: 3.4, text: 'Four years ago, Dad went to find the old lab.' }, { at: 4.4, text: 'He never came back. Kip kept his goggles strap.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
})(typeof window !== 'undefined' ? window : globalThis);
