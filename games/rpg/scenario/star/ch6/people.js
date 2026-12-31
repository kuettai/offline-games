// Pip Star Crew chapter 6 data: the people of the Drift Dock and of the ending scenes. Owner: story job.
// Art: RPGStarArt.npc[id]() and .face[id](pose) in art/ch6/people.js. Rook-7 and Joss are heroes (ch4 / ch5 art).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/people.js',
    people: {
      c6_juno: { name: 'Juno the mechanic', color: '#ffb547' },
      c6_dot: { name: 'Dot the post drone', color: '#5bb8f7' },
      c6_vendy: { name: 'Vendy', color: '#b9f14d' },
      c6_lin: { name: 'Pod keeper Lin', color: '#34e2c4' },
      c6_ozzie: { name: 'Old Ozzie', color: '#8f5cff' },
      c6_board: { name: 'Job Board', color: '#ffe36e' },
      c6_gardener: { name: 'The Gardener', color: '#7cbf59' },
      c6_hal: { name: 'Doctor Hal', color: '#ff6b5a' },
      c6_rosa: { name: 'Aunt Rosa', color: '#ff5fa8' },
      c6_tock: { name: 'Tock the caretaker bot', color: '#9aa6b8' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
