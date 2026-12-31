// Pip Star Crew cut-scenes, chapter 5 (ui/cut-player.js plays them; art in art/cuts2.js). Owner: visuals job.
// titanReveal (anime, the Frost Titan wakes in the Ice Vents, before scene 'c5_titan'). fx snow and steam come from
// cuts/ch3.js and the player. Data format: the rpg-cutscenes skill.
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; };
  function brace(id, cx, t0, s) {   // a hero portrait pops in big on the bar, rocks back and settles (twos)
    return { id: id, art: 'portrait.' + id + ':mad', screen: 1, x: cx - 48, y: 442, w: 96, h: 120, ox: 48, oy: 120,
      keys: [[0, { o: 0 }], [6.8, { o: 1, sx: s, sy: s }], [t0, { x: -8, r: -4 }], [t0 + F(6), { x: -3, r: -1 }], [t0 + F(10), { x: 0, r: 0 }]] };
  }
  function fist(id, art, x, t) {   // a Fist punches up through the ice floor (twos), overshoots and holds
    return { id: id, art: art, x: x, y: 640, w: 120, h: 130,
      keys: [[0, { o: 0, y: 140 }], [F(t), { o: 1, y: 90 }], [F(t + 2), { y: 20 }], [F(t + 4), { y: -14 }], [F(t + 6), { y: -6 }], [6.8, { o: 0 }]] };
  }
  // titanReveal, 9.4 s. Shots: 1 wide vent hall, snow falls, the vents steam (0-2.2) | 2 the ice floor cracks, the
  // Left Fist then the Right Fist punch up through it, hold (2.2-4.6) | 3 SAKUGA: the Body sinks 4 frames, then
  // smears up out of the ice, KRRAAK, its eyes flash (4.6-6.8) | sky dip | 4 the crew braces, Lumo's line (6.8-9.4).
  // World 560 x 1000. Palette: art/cuts2.js.
  var S1 = {
    id: 'titanReveal', style: 'anime', w: 390, h: 693, len: 9.4, out: F(8),
    aria: 'Snow falls in the Ice Vents. Two huge ice fists punch up through the floor, then the Frost Titan rises with a KRRAAK, and the crew braces.',
    stills: [1.2, 4.2, 5.6, 8.4],
    cam: [[0, 280, 520, 0.72], [2.2, 280, 700, 1.0], [4.4, 280, 720, 1.1, 1], [4.6, 280, 600, 1.15], [6.8, 195, 346.5, 1]],
    dips: [[6.8, '#9fe7ff']],
    shake: [[F(66), 0.17, 2], [F(86), 0.17, 2], [F(120), F(7), 3]],
    layers: [
      { id: 'vault', flat: 1, art: 'cut.vault', x: 0, y: 0, w: 560, h: 1000 },
      { id: 'burst', art: 'cut.tburst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [F(120), { o: 1 }], [F(124), { art: 'cut.tburst:b' }], [F(128), { art: 'cut.tburst' }], [F(132), { art: 'cut.tburst:b' }],
          [F(140), { art: 'cut.tburst' }], [F(150), { art: 'cut.tburst:b' }], [6.8, { o: 0 }]] },
      fist('fistl', 'cut.tfistl', 50, 62), fist('fistr', 'cut.tfistr', 390, 82),
      // the expensive shot: the Body sinks 4 frames, then smears up on ones, overshoots, settles and holds
      { id: 'body', art: 'cut.tbody', x: 130, y: 470, w: 300, h: 300, ox: 150, oy: 300, ones: 1,
        keys: [[0, { o: 0 }], [F(112), { o: 1, y: 150, sy: 0.85, dim: 1 }], [F(116), { y: 170, sy: 0.8 }], [F(120), { y: -30, sy: 1.25, smear: [0, 70], dim: 0 }],
          [F(121), { y: -70, sy: 1.12, smear: [0, 34] }], [F(122), { y: -56, sx: 1.05, sy: 0.95, smear: null }], [F(124), { y: -46, sx: 1, sy: 1 }],
          [F(126), { art: 'cut.tbody:flash' }], [F(128), { art: 'cut.tbody' }], [F(130), { y: -50 }], [F(140), { y: -48 }], [6.8, { o: 0 }]] },
      { id: 'crack', art: 'cut.tcrack', x: 120, y: 690, w: 320, h: 120, ox: 160, oy: 120,
        keys: [[0, { o: 0 }], [2.2, { o: 1, sy: 0.3 }], [F(64), { sy: 0.6 }], [F(84), { sy: 0.8 }], [F(110), { sy: 0.9 }], [F(116), { sy: 1.05 }], [F(120), { o: 0 }]] },
      { id: 'snow', fx: [{ type: 'snow', from: 0, to: 9.4, n: 40, still: 1.2 }] },
      brace('kip', 60, 7.3, 1.45), brace('lumo', 150, 7.4, 1.5), brace('bex', 240, 7.5, 1.45), brace('oda', 330, 7.6, 1.4),
      { id: 'bar', art: 'cut.tbar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [6.8, { o: 1 }]] },
      { id: 'front', fx: [
        { type: 'steam', from: 0, to: 4.6, x: 200, y: 770, vx: 0, vy: -60, rate: 5, life: 2.2, r: 16, spread: 300, col: '#e8fbff', still: 1.2 },
        { type: 'steam', from: F(120), to: 6.4, x: 280, y: 700, vx: 0, vy: -520, rate: 24, life: 0.7, r: 24, spread: 200, col: '#e8fbff', still: 5.6 },
        { type: 'lines', from: F(120), to: 6.2, x: 195, y: 300, n: 12, ang: 3.1416, fan: 6.2832, col: '#ffffff', still: 5.6 }] },
      { id: 'krak', art: 'cut.krak', screen: 1, x: 60, y: 90, w: 270, h: 96, ox: 135, oy: 48,
        keys: [[0, { o: 0 }], [F(122), { o: 1, r: -7, sx: 1.4, sy: 1.4 }], [F(124), { r: -5, sx: 1, sy: 1 }], [F(126), { art: 'cut.krak:b', r: -8 }], [F(128), { art: 'cut.krak', r: -6 }],
          [F(132), { art: 'cut.krak:b' }], [F(140), { art: 'cut.krak' }], [F(150), { art: 'cut.krak:b' }], [6.4, { o: 0 }]] }
    ],
    say: [{ at: 7.7, name: 'Lumo', col: '#8f5cff', text: 'Spark first! Then your Frost, Kip.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1;
})(typeof window !== 'undefined' ? window : globalThis);
