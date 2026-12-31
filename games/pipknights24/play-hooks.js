// Pip Knights24 page hooks (OWNER: K6). Page only: the ONE place Knights24 swaps shared RPG functions.
// RPG.startFight / RPG.playRound are looked up on RPG at call time by games/rpg/ui/fight.js (lines 11 and 204), so
// this swap reaches any shared screen that fights, on this page only. Star Crew and Ribbon never load this file.
// Keep the originals so a k24 screen can still call them. Do not swap anything else without a CONTRACT.md change.
// Then it opens the first screen: the title, or for the hidden preview a screen from the address,
// play.html?demo=ch3#castle (demo = a preview save from ui/state.js, hash = screen name, &a=b pairs = its args).
(function (root) {
  'use strict';
  var RPG = root.RPG;
  if (RPG && RPG.k24PlayRound) {
    RPG.k24Base = { startFight: RPG.startFight, playRound: RPG.playRound };
    RPG.startFight = RPG.k24StartFight;
    RPG.playRound = RPG.k24PlayRound;
  }
  root.addEventListener('DOMContentLoaded', function () {
    var K = root.K24UI, host = root.document.getElementById('k24');
    if (!host || !K) return;
    var q = {}, loc = root.location;
    (loc.search.slice(1) + '&' + loc.hash.replace(/^#[^&]*/, '').slice(1)).split('&').forEach(function (p) {
      if (!p) return; var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    var name = (loc.hash.match(/^#([a-zA-Z0-9]+)/) || [])[1];
    if (q.demo && K.demo) { K.st = K.demo(K.D(), q.demo); K.slot = -1; }
    if (name && K.screens[name] && (K.st || name === 'title' || name === 'settings')) K.go(name, q);
    else K.go('title', {});
  });
})(typeof window !== 'undefined' ? window : globalThis);
