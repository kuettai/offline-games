// Pip Star Crew data: the people in towns and event scenes (not heroes). Owner: story job.
// { name, color } (color: the name tag in bubbles). Art: RPGStarArt.npc[id]() and RPGStarArt.face[id](pose).
(function (root) {
  'use strict';
  var T = {
    file: 'people.js',
    people: {
      bo: { name: 'Coach Bo', color: '#ffb547' },
      ivy: { name: 'Old Ivy', color: '#8f5cff' },
      tess: { name: 'Tess the smith', color: '#ff6b5a' },
      nan: { name: 'Nurse Nan', color: '#5bb8f7' },
      pell: { name: 'Pell', color: '#b9f14d' },
      moll: { name: 'Moll', color: '#ffe36e' },
      tam: { name: 'Tam the carter', color: '#f6d58e' },
      fenn: { name: 'Old Fenn', color: '#7d7ff7' },
      board: { name: 'Job Board', color: '#fff4d8' },
      gus: { name: 'Old Gus', color: '#9aa3b0' },
      skiffpost: { name: 'Skiff post', color: '#4fe3ec' }   // star-route-boards: the Skiff to past towns, at each dock from ch2 on
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
