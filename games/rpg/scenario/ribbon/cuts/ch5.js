// Pip Ember & Ribbon cut-scenes, chapter 5 (ui/cut-player.js plays them; art: art/ch5/cuts.js).
// c5Stagehand: anime boss reveal, 8.8 s, before scene c5_runaway (new data, not shot yet).
// c5Puppet: anime boss reveal, 9.2 s, before scene c5_puppet. Ported from the foes mock's marionetteReveal
// (foes/src/cuts/marionette-reveal.js, owner-seen): same shots and timing; art ids renamed to this scenario's
// (foe.c5_puppet, cut.c5*, portrait.lila). Data format: the rpg-cutscenes skill (scene-format.md).
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; };
  var PINK = '#ff5fa8', LEMON = '#ffe36e';

  // c5Stagehand, 8.8 s. World 390 x 1000 (the rigging loft). Shots: 1 wide: ropes and sandbags sway in the dark, a pulley
  // squeaks (0-2.2) | 2 pan down: the stage machine rolls out on twos; its crank eyes switch on, hold (2.2-4.8) |
  // 3 SAKUGA, on ones: it swings its arm, 4 frames back, 2 smears, a sandbag slams down, dust (4.8-6.8) | lemon dip |
  // 4 Lila and Dob side by side; the line (6.8-8.8).
  // Palette (closed): backstage plum, wood, sand, iron; ONE accent: lemon (the crank eyes).
  var HAND = [[0, { o: 0, dim: 1 }], [2.2, { o: 1, x: -60 }], [F(58), { x: -40 }], [F(62), { x: -20 }], [F(66), { x: 0 }], [F(70), { x: 10, sx: 1.04 }], [F(74), { x: 6, sx: 1 }],
    [3.6, { dim: 0 }], [4.8, { r: 0 }], [F(118), { r: 5 }], [F(120), { r: 8 }], [F(122), { r: -12, sy: 1.1, smear: [-30, 0] }], [F(123), { r: -20, smear: [-14, 0] }],
    [F(124), { r: -24, sy: 1, smear: null }], [F(128), { r: -18 }], [F(132), { r: -20 }], [6.8, { o: 0 }]];
  var S1 = {
    id: 'c5Stagehand', style: 'anime', w: 390, h: 693, len: 8.8, out: F(8), stills: [1.2, 4.2, 5.4, 8.0],
    aria: 'Backstage in the dark, ropes and sandbags sway, a wild stage machine with a crank face rolls out, its eyes light up, it swings and drops a sandbag, and Lila and Dob get ready.',
    cam: [[0, 195, 360, 0.75], [2.2, 195, 560, 1.0], [4.8, 195, 600, 1.0, 1], [4.8, 195, 600, 1.18], [6.8, 195, 600, 1.18, 1], [6.8, 195, 420, 1.05], [8.8, 195, 410, 1.1, 1]],
    dips: [[6.8, LEMON]],
    shake: [[3.6, F(4), 2], [F(124), F(6), 3]],
    layers: [
      { id: 'loft', flat: 1, art: 'cut.c5rigging', x: 0, y: 0, w: 390, h: 1000 },
      { id: 'bags', art: 'foe.c5_sandbags', x: 220, y: 260, w: 150, h: 120, ox: 75, oy: 0,
        keys: [[0, { r: -4 }], [0.6, { r: 4 }], [1.2, { r: -4 }], [1.8, { r: 4 }], [2.2, { r: 0 }], [F(124), { y: 520 }], [F(126), { y: 640 }], [6.8, { o: 0 }]] },
      { id: 'machine', art: 'foe.c5_stagehand', x: 75, y: 500, w: 240, h: 220, ox: 120, oy: 220, ones: 1, keys: HAND },
      { id: 'eyes', art: 'cut.c5crankEyes', x: 75, y: 500, w: 240, h: 220, ox: 120, oy: 220,
        keys: [[0, { o: 0 }], [3.6, { o: 1, art: 'cut.c5crankEyes:flash' }], [3.75, { art: 'cut.c5crankEyes' }], [4.8, { o: 0 }]] },
      { id: 'dust', fx: [{ type: 'steam', from: F(126), to: 6.8, x: 260, y: 740, vx: 0, vy: -50, rate: 30, life: 0.9, r: 28, spread: 200, col: '#e8b96a', still: 5.4 }] },
      { id: 'lila', art: 'portrait.lila:open', x: 30, y: 296, w: 170, h: 210,
        keys: [[0, { o: 0 }], [6.8, { o: 1, y: 304 }], [7.1, { y: 296 }], [7.6, { art: 'portrait.lila:mad' }]] },
      { id: 'dob', art: 'portrait.dob:open', x: 190, y: 300, w: 170, h: 210,
        keys: [[0, { o: 0 }], [6.8, { o: 1, y: 308 }], [7.1, { y: 300 }], [7.8, { art: 'portrait.dob:smile' }]] }
    ],
    say: [{ at: 7.6, name: 'Dob', col: '#ffb547', text: 'It wants a dance? We have a drum!' }]
  };

  // c5Puppet, 9.2 s (the mock's marionetteReveal). Shots: 1 wide dark Grand Stage, the spot, the crowd (0-2.4) |
  // 2 the puppet rises from the trapdoor on twos, eyes snap on, hold (2.4-4.8) | 3 SAKUGA: the Grand Bow, 4 frames back,
  // 2 smears, slam, overshoot, settle (4.8-6.8) | pink dip | 4 Lila close, the line (6.8-9.2). World 560 x 1100.
  var BODY = [[0, { y: 380, dim: 1 }], [F(58), { y: 300 }], [F(62), { y: 220 }], [F(66), { y: 150 }], [F(70), { y: 90 }], [F(74), { y: 40, sy: 1.05 }],
    [F(78), { y: 0, sy: 0.97 }], [F(82), { sy: 1 }], [F(104), { dim: 0 }],
    [F(116), { r: 0 }], [F(120), { r: -4 }], [F(124), { r: -8 }], [F(126), { r: 4, sy: 1.12, smear: [0, -40] }], [F(127), { r: 14, sy: 1.06, smear: [0, -20] }],
    [F(128), { r: 21, sy: 0.95, sx: 1.05, smear: null }], [F(130), { r: 24, sx: 1, sy: 1 }], [F(132), { r: 18 }], [F(134), { r: 20 }], [F(163), { o: 0 }]];
  var EYES = [[0, { o: 0, y: 380 }]].concat(BODY.slice(1).filter(function (k) { return !('dim' in k[1]); }))
    .concat([[F(104), { o: 1, art: 'cut.c5pupEyes:flash' }], [F(108), { art: 'cut.c5pupEyes' }]]).sort(function (a, b) { return a[0] - b[0]; });
  var S2 = {
    id: 'c5Puppet', style: 'anime', w: 390, h: 693, len: 9.2, out: F(8), stills: [1.2, 4.6, 5.6, 8.2],
    aria: 'On the dark Grand Stage a giant gold puppet rises from a trapdoor, its eyes light pink, it takes a huge bow that shakes the boards, and Lila tells Madame Ostra the show is over.',
    cam: [[0, 280, 600, 0.7], [F(58), 280, 640, 1.0], [F(104), 280, 520, 1.0, 1], [F(116), 280, 540, 1.18]],
    dips: [[F(163), PINK]],
    shake: [[F(78), F(5), 2], [F(128), F(6), 3]],
    layers: [
      { id: 'stage', flat: 1, art: 'cut.c5stage', x: 0, y: 0, w: 560, h: 1100 },
      { id: 'burst', art: 'cut.c5goldburst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(128), { o: 1 }], [F(132), { art: 'cut.c5goldburst:b' }], [F(136), { art: 'cut.c5goldburst' }], [F(140), { art: 'cut.c5goldburst:b' }], [F(148), { art: 'cut.c5goldburst' }], [F(163), { o: 0 }]] },
      { id: 'back', fx: [
        { type: 'steam', from: F(58), to: F(82), x: 280, y: 820, vx: 0, vy: -60, rate: 30, life: 1, r: 26, spread: 220, col: '#fff4d8', still: 4.6 },
        { type: 'steam', from: F(126), to: F(150), x: 280, y: 820, vx: 0, vy: -40, rate: 30, life: 0.9, r: 30, spread: 400, col: LEMON, still: 5.6 }] },
      { id: 'pup', art: 'foe.c5_puppet', x: 60, y: 430, w: 440, h: 400, ox: 220, oy: 400, ones: 1, keys: BODY },
      { id: 'eyes', art: 'cut.c5pupEyes', x: 60, y: 430, w: 440, h: 400, ox: 220, oy: 400, ones: 1, keys: EYES },
      { id: 'floor', flat: 1, art: 'cut.c5floor', x: 0, y: 820, w: 560, h: 300 },
      { id: 'front', fx: [{ type: 'lines', from: F(128), to: F(150), x: 195, y: 330, n: 14, ang: 0, fan: 6.2832, col: LEMON, still: 5.6 }] },
      { id: 'lila', art: 'portrait.lila:open', screen: 1, x: 150, y: 470, w: 96, h: 120, ox: 48, oy: 120,
        keys: [[0, { o: 0 }], [F(163), { o: 1, sx: 2.6, sy: 2.6, x: -10 }], [F(174), { x: -4, r: -2 }], [F(178), { x: -2, r: 0 }]] },
      { id: 'bar', art: 'cut.c5bar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [F(163), { o: 1 }]] }
    ],
    say: [{ at: 7.3, name: 'Lila', col: PINK, text: 'Madame Ostra! This show is over.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c5Stagehand: S1, c5Puppet: S2 };
})(typeof window !== 'undefined' ? window : globalThis);
