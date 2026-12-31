// Pip Star Crew chapter 4 data: the people of the Lab Camp and the Buried Lab (names for town and scene bubbles).
// Owner: story job. Art: RPGStarArt.npc[id]() and .face[id](pose) in art/ch4/people.js.
// joss is a bare id (REVIEW B1): ch4 owns people.joss (face + sprite, the pod and Pod Check); ch5 owns the hero joss.
// c4_unit7 is Rook-7 standing in the Lab Camp as the Quiet Room client (a town npc needs a people id).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/people.js',
    people: {
      joss: { name: 'Joss', color: '#ffb547' },
      c4_moss: { name: 'Digger Moss', color: '#b9f14d' },
      c4_gil: { name: 'Gil', color: '#5bb8f7' },
      c4_pru: { name: 'Pru', color: '#ff5fa8' },
      c4_tik: { name: 'Tik', color: '#ffe36e' },
      c4_board: { name: 'Job Board', color: '#ffe36e' },
      c4_unit7: { name: 'Rook-7', color: '#7d7ff7' },
      c4_napbot: { name: 'Sleepy Bot', color: '#34e2c4' },
      // boss hint people at the Lab doors (integrate-ch4): Lab 0's way in and Lab 1's way in (the Hush Warden)
      c4_fay: { name: 'Digger Fay', color: '#ff9f43' },
      c4_bram: { name: 'Bram the lamp man', color: '#5bb8f7' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
