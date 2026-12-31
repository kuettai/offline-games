// Pip Ember & Ribbon data: people who show up in more than one chapter (not heroes). Owner: the skeleton.
// { name, color } (color: the name tag in bubbles). One-chapter people live in chN/people.js with the cN_ prefix.
// Art: RPGRibbonArt.npc[id]() and RPGRibbonArt.face[id](pose) (characters mock: look/ palette when it lands).
(function (root) {
  'use strict';
  var T = {
    file: 'people.js',
    people: {
      varek: { name: 'Varek', color: '#c0392b' },          // Soren's half-brother; ch1 throne, ch7 boss (forgiven, leaves)
      queen: { name: 'The Queen', color: '#9b7fe6' },      // asleep from ch1; wakes in ch7 (joins the last fight as a guest)
      hale: { name: 'Old Hale', color: '#8a9a5b' },        // Soren's old sword teacher (ch1 Millbrook; later chapters may call him)
      pim: { name: 'Nana Pim', color: '#e59a6b' },         // Lila's grandma in Pell (ch2, ch7 festival)
      fenn: { name: 'Fenn', color: '#d4a017' },            // troupe leader; tells Lila of the Grand Stage (ch2), Bellmarch (ch3, ch5)
      ostra: { name: 'Madame Ostra', color: '#b8860b' },   // Bellmarch stage owner (ch3 audition, ch5 boss in the Gilded Puppet)
      board: { name: 'Job Board', color: '#fff4d8' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
