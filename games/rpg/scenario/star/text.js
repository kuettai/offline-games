// Pip Star Crew data: UI words for this scenario (title, help, the end of the try-out). Owner: story job.
(function (root) {
  'use strict';
  var T = {
    file: 'text.js',
    text: {
      title: 'Pip Star Crew', tag: 'Try-out', sub: 'Chapters 1-6: Dry Wells, Wind Road, Salt Sea, Buried Lab, Cold Moon, The Drift',
      blurb: 'A small sci-fi party RPG. Kip and Oda save the wells, cross the Wind Road with Bex, sail the Salt Sea with Lumo and dig into the Buried Lab with Rook-7, then fly to the cold moon and the Drift to calm the Hush.',
      help: [
        'Tap a place on the map to walk there. White circles show what they hold when you arrive.',
        'In Ember Dome, walk up to people and press A. They teach the basics and give jobs.',
        'In a fight, pick a move for each hero, then GO. Heroes act left to right.',
        'Hits can miss or crit. Techs never miss. Techs cost EN; EN refills at camp and town, and +2 a win.',
        'The battle log under a fight says what every foe did. Tap it to read the whole fight.',
        'Put two combo techs side by side for a combo. Frost + Ward = Freeze Lock.',
        'Won fights can be fought again for full EXP and the same drops.'
      ],
      endTitle: 'Thanks for trying!', endText: 'More chapters are coming.'
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
