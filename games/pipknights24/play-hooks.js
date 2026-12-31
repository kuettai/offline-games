// Pip Knights24 page hooks (OWNER: K6). Page only: the ONE place Knights24 swaps shared RPG functions.
// RPG.startFight / RPG.playRound are looked up on RPG at call time by games/rpg/ui/fight.js (lines 11 and 204), so
// this swap reaches any shared screen that fights, on this page only. Star Crew and Ribbon never load this file.
// Keep the originals so a k24 screen can still call them. Do not swap anything else without a CONTRACT.md change.
(function (root) {
  'use strict';
  var RPG = root.RPG;
  if (!RPG || !RPG.k24PlayRound) return;
  RPG.k24Base = { startFight: RPG.startFight, playRound: RPG.playRound };
  RPG.startFight = RPG.k24StartFight;
  RPG.playRound = RPG.k24PlayRound;
  root.addEventListener('DOMContentLoaded', function () {
    var host = root.document.getElementById('k24');
    if (host && root.K24UI) root.K24UI.open('castle', host, {});
  });
})(typeof window !== 'undefined' ? window : globalThis);
