// Pip Parade Hard stages (v1.194.0; design offline-apps-design/pipparade/cq-mechanics 3.8). Part 2 of PQ: pure, no DOM.
// A world's Hard stages open with the first win over its Normal boss; inside a world they open one after the other.
// A Hard run (PQ.newRun(..., { hard: 1 })) has foes with HP x hp x s[stage], hits x hit x s[stage], big hits every x big, and a
// Mousetrap (Snap: a 3-chain into it hits back at the hero) in every wave; XP x xp. Stars are kept apart (save.hstars).
(function (root) {
  'use strict';
  var PQ = typeof module !== 'undefined' && module.exports ? require('./pipparade.js') : root.PQ;
  // Tuned with tools/pipparade-casual-sim.js (HARD=1): a casual player with the world's answer party at Lv 8 wins about half.
  var H = PQ.HARD;
  H.hp = 1.6; H.hit = 1.45; H.big = 0.85; H.xp = 1.5; H.g = 0.95; // g: the Gauntlet (a good party reaches boss 3 about 30%)
  H.s = [1.08, 0.93, 0.86, 0.8, 0.74, 0.62, 0.64, 0.59, 0.59, 0.74, 0.56, 0.58, 0.56, 0.64, 0.65, 0.7, 0.6, 0.54, 0.64, 0.62, 0.65, 0.53, 0.52, 0.62, 0.68]; // per stage, 1.1 .. 5.5
  // Is Hard stage i open? stars: Normal stars by stage, hstars: Hard stars by stage.
  function hardOpen(i, stars, hstars) {
    var w = Math.floor(i / 5);
    if (!((stars && stars[w * 5 + 4]) > 0)) return false;
    return i % 5 === 0 || ((hstars && hstars[i - 1]) | 0) > 0;
  }
  function hardWorld(w, stars) { return ((stars && stars[w * 5 + 4]) | 0) > 0; }
  PQ.hardOpen = hardOpen; PQ.hardWorld = hardWorld;
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ;
})(typeof window !== 'undefined' ? window : globalThis);
