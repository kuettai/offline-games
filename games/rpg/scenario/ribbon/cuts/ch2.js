// Pip Ember & Ribbon cut-scenes, chapter 2 (ui/cut-player.js plays them; art: art/ch2/cuts.js, foes and heroes by id).
// c2Opening: paper theatre, 10.2 s, style 'stop', before scene c2_intro. Ported from look/src/ch2-paper.js (owner-seen):
// Pell's lantern night on the pier, Lila dances while Dob drums, the festival lantern rises, she dreams of the Grand Stage.
// c2Eel: anime boss reveal, 9.0 s, before scene c2_eel (new, not in a mock yet). Data format: the rpg-cutscenes skill.
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  // ---- c2Opening ----
  // Shots (one fixed stage, the theatre IS the frame): 1 the pier at night, Dob drums, narrator (0-3.0) |
  // 2 Lila hops in and dances: spins, hops, a fan sweep (3.0-6.6) | 3 the lantern rises, she holds her pose, the line (6.6-10.2).
  // Palette: art/ch2/cuts.js (kit ink, cream screen, lemon glow, black puppets, orange + lemon cut paper, velvet curtains).
  var bob = function (x0, x1, t0, t1, step, up) {
    var k = [], n = Math.round((t1 - t0) / step);
    for (var i = 0; i <= n; i++) k.push([t0 + i * step, { x: x0 + (x1 - x0) * i / n, y: i % 2 ? -up : 0 }]);
    return k;
  };
  var DANCE = [[3.0, { art: 'cut.c2pLila', x: -150, y: 0, sx: 1.25, sy: 1.25 }], [3.375, { y: -20, r: -8 }], [3.75, { y: 0, r: 0, sx: -1.25 }], [4.125, { y: -24, r: 8 }],
    [4.5, { y: 0, r: 0, sx: 1.25 }], [4.875, { sx: -1.25 }], [5.0, { sx: 1.25 }], [5.125, { sx: -1.25, y: -10 }], [5.25, { sx: 1.25, y: -16 }], [5.5, { y: 0, r: -12 }],
    [5.875, { r: 12, x: -130 }], [6.25, { r: 0, x: -150, y: -30, sy: 1.35 }], [6.625, { y: 0, sy: 1.25 }]];
  var LANT = []; for (var i = 0; i <= 10; i++) LANT.push([5.0 + i * 0.25, { y: 440 - i * 42 }]);
  var S1 = {
    id: 'c2Opening', style: 'stop', w: 390, h: 693, len: 10.2, out: 0.4, stills: [1.8, 4.2, 8.2],
    aria: 'A paper theatre: on a lit screen, Dob drums on the pier while Lila dances, and the big festival lantern rises on its pole.',
    cam: [[0, 195, 346.5, 1]],
    layers: [
      { id: 'stage', flat: 1, art: 'cut.pellStage', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, {}], [0.5, { art: 'cut.pellStage:b' }], [1.0, { art: 'cut.pellStage' }], [1.75, { art: 'cut.pellStage:b' }], [2.25, { art: 'cut.pellStage' }],
          [3.25, { art: 'cut.pellStage:b' }], [3.75, { art: 'cut.pellStage' }], [5, { art: 'cut.pellStage:b' }], [5.5, { art: 'cut.pellStage' }], [6.75, { art: 'cut.pellStage:b' }],
          [7.5, { art: 'cut.pellStage' }], [8.5, { art: 'cut.pellStage:b' }], [9.25, { art: 'cut.pellStage' }]] },
      { id: 'lantern', art: 'cut.c2lantern', screen: 1, x: 212, y: 120, w: 90, h: 460, keys: [[0, { y: 440 }]].concat(LANT, [[7.75, { r: 2 }], [8.25, { r: -2 }], [8.75, { r: 1 }], [9.25, { r: -1 }]]) },
      { id: 'sea', cls: 'sil', art: 'cut.pellSea', screen: 1, x: 0, y: 500, w: 760, h: 80, keys: bob(0, -240, 0, 10.2, 0.25, 0) },
      { id: 'pier', cls: 'sil', flat: 1, art: 'cut.pellPier', screen: 1, x: 0, y: 440, w: 390, h: 120 },
      { id: 'dob', cls: 'sil', art: 'cut.c2pDob', screen: 1, x: 34, y: 336, w: 98, h: 130, ox: 49, oy: 130,
        keys: [[0, { sx: 1.05, sy: 1.05 }]].concat(bob(0, 0, 0.25, 10.0, 0.25, 6)) },
      { id: 'lila', cls: 'sil', art: 'cut.c2pLila:l', screen: 1, x: 290, y: 330, w: 98, h: 130, ox: 49, oy: 130,
        keys: [[0, { o: 0, sx: 1.2, sy: 1.2 }], [1.0, { o: 1, x: 60 }]].concat(bob(60, -150, 1.25, 3.0, 0.375, 10), DANCE, [[7.25, { r: -4 }], [7.75, { r: 0 }], [8.25, { r: 4 }], [8.75, { r: 0 }]]) },
      { id: 'board', flat: 1, art: 'cut.pellBoard', screen: 1, x: 0, y: 560, w: 390, h: 140 }
    ],
    say: [{ at: 0.4, until: 3.4, text: 'Lantern night in Pell. The whole village comes down to the pier.' },
      { at: 7.0, name: 'Lila', col: '#3aa6a6', text: 'One day, the Grand Stage. Tonight, Pell!' }]
  };
  // ---- c2Eel ----
  // Shots: 1 wide: the dark pool, a warm glow moves under the water, hold (0-2.6) | 2 EXPENSIVE, on ones: the water
  // dips (anticipation), the Lantern Eel bursts up, 2 smear frames, spray, settle, hold (2.6-5.4) | lemon dip |
  // 3 close: the Lure flashes, the lantern swings (5.4-7.2) | 4 Lila sets her fans, the line, end on ink (7.2-9.0).
  // Palette: CAVE teal-grey, kit aqua + white spray, ONE accent: the lantern lemon (art/ch2/cuts.js).
  var S2 = {
    id: 'c2Eel', style: 'anime', w: 390, h: 693, len: 9.0, out: F(8), stills: [2.0, 4.8, 6.4, 8.2],
    aria: 'A dark sea-cave pool glows; the Lantern Eel bursts out of the water with the stolen festival lantern on its brow, and Lila raises her fans.',
    cam: [[0, 195, 560, 0.8], [2.6, 195, 520, 0.95, 1], [5.4, 195, 300, 1.2], [7.2, 195, 346, 1]],
    dips: [[5.4, '#f3bf55']],
    shake: [[F(70), F(6), 3]],
    layers: [
      { id: 'pool', flat: 1, art: 'cut.eelPool', x: 0, y: 0, w: 390, h: 900, keys: [[0, {}], [7.2, { o: 0 }]] },
      { id: 'glow', art: 'cut.eelGlow', x: 95, y: 600, w: 200, h: 200,
        keys: [[0, { x: -60 }], [0.5, { x: -40 }], [1.0, { x: -10 }], [1.5, { x: 10 }], [2.0, { x: 0 }], [2.6, { o: 0 }]] },
      { id: 'eel', art: 'foe.c2_eel', x: 85, y: 420, w: 260, h: 236, ox: 130, oy: 236, ones: 1,
        keys: [[0, { o: 0, y: 260 }], [2.6, { o: 1, y: 260 }], [F(64), { y: 280, sy: 0.9 }],   // dips down (anticipation)
          [F(68), { y: 120, sy: 1.25, smear: [0, 60] }], [F(69), { y: 20, sy: 1.15, smear: [0, 30] }],   // 2 smear frames
          [F(70), { y: -10, sy: 1, smear: null }], [F(72), { y: 6 }], [F(74), { y: 0 }], [5.4, { o: 0 }]] },
      { id: 'splash', art: 'cut.eelSplash', x: 0, y: 560, w: 390, h: 120,
        keys: [[0, { o: 0 }], [F(70), { o: 1, sy: 0.4 }], [F(72), { sy: 1 }], [F(76), { sy: 0.8 }], [F(84), { sy: 0.5, o: 0.6 }], [5.4, { o: 0 }]] },
      { id: 'spray', fx: [{ type: 'steam', from: F(70), to: 5.2, x: 195, y: 600, vx: 0, vy: -160, rate: 30, life: 0.9, r: 12, spread: 220, col: '#fff', still: 4.8 }] },
      { id: 'lure', art: 'foe.c2_lure', x: 90, y: 150, w: 210, h: 168, ox: 105, oy: 20,
        keys: [[0, { o: 0 }], [5.4, { o: 1, r: -6 }], [5.75, { r: 4 }], [6.083, { r: -2, art: 'foe.c2_lure:flash' }], [6.25, { r: 0, art: 'foe.c2_lure' }], [7.2, { o: 0 }]] },
      { id: 'flash', art: 'cut.eelGlow:b', x: 95, y: 140, w: 200, h: 200, keys: [[0, { o: 0 }], [6.083, { o: 1 }], [6.5, { o: 0 }]] },
      { id: 'lila', art: 'portrait.lila:flat', x: 95, y: 250, w: 200, h: 240,
        keys: [[0, { o: 0 }], [7.2, { o: 1, y: 8 }], [7.5, { y: 0 }], [7.7, { art: 'portrait.lila:mad' }], [8.2, { sy: 1.01 }], [8.6, { sy: 1 }]] }
    ],
    say: [{ at: 7.9, name: 'Lila', col: '#3aa6a6', text: 'That is our lantern!' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c2Opening: S1, c2Eel: S2 };
})(typeof window !== 'undefined' ? window : globalThis);
