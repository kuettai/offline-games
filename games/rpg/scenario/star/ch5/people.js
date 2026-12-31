// Pip Star Crew chapter 5 data: the people of Brindle Base and the seed vault (names for town and scene bubbles).
// Owner: story job. Art: RPGStarArt.npc[id]() and .face[id](pose) in art/ch5/people.js. Joss is a hero (ch5/heroes.js);
// his face and sprite come from ch4 (people.joss, REVIEW C3).
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/people.js',
    people: {
      c5_tully: { name: 'Tully', color: '#5bb8f7' },
      c5_nessa: { name: 'Nessa', color: '#34e2c4' },
      c5_board: { name: 'Job Board', color: '#ffe36e' },
      c5_hob: { name: 'Chief Hob', color: '#ffb547' },
      c5_dot: { name: 'Dot', color: '#ff5fa8' },
      c5_pim: { name: 'Pim, keeper-bot', color: '#b9f14d' },
      c5_mirri: { name: 'Mirri', color: '#8f5cff' },
      c5_sprig: { name: 'Sprig', color: '#7cbf59' },
      c5_vault: { name: 'Vault voice', color: '#4fe3ec' },
      // boss hint people (integrate-ch5): Old Quill in the Dome Hall, Kes at the Vent Mouth
      c5_quill: { name: 'Old Quill', color: '#9aa6b8' },
      c5_kes: { name: 'Kes the vent runner', color: '#ff9f43' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
