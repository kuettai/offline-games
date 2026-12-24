// Pip Parade Gauntlet (v1.194.0; design offline-apps-design/pipparade/cq-mechanics 3.9). Part 3 of PQ: pure, no DOM.
// After the Dust King: four Hard bosses in a row (the Umbrella Knight, the Toaster Tyrant, the Rubber Duke, the Spring Lord),
// boss wave only. The party keeps its HP from fight to fight (+REST of max HP between); a fallen hero stays down. After
// each win: go on, or take the loot so far (LOOT[k] dust after boss k + 1). A loss loses the run's loot (XP is kept).
// PQ.gauntOpen(stars), PQ.gauntStart(charm, seed, party, lv, sk, cap, gear), PQ.gauntNext(S, seed), PQ.gauntLoot(k).
(function (root) {
  'use strict';
  var PQ = typeof module !== 'undefined' && module.exports ? require('./hard.js') : root.PQ;
  var G = { bosses: [4, 9, 14, 19], loot: [3, 8, 15, 25], rest: 0.5 };
  function gauntOpen(stars) { return ((stars && stars[24]) | 0) > 0; }
  function gauntStart(charm, seed, party, lv, sk, cap, gear) { return PQ.newRun(G.bosses[0], charm, seed, party, lv, sk, cap, gear, { hard: 1, gaunt: 0 }); }
  // The next fight after a won one: same party, its HP carried (+ rest), the fallen stay down, statuses and shields gone.
  function gauntNext(S, seed) {
    var k = S.gk + 1; if (S.phase !== 'won' || k >= G.bosses.length) return null;
    var N = PQ.newRun(G.bosses[k], S.charm, seed, S.party, S.lv, S.sk, S.cap, S.g, { hard: 1, gaunt: k });
    N.heroes.forEach(function (h) {
      var o = PQ.hero(S, h.id); if (!o) return;
      if (o.down) { h.down = 1; h.hp = 0; return; }
      h.hp = Math.min(h.max, Math.round(h.max * (o.hp / o.max + G.rest)));
    });
    N.lane = N.lane.filter(function (c) { var h = PQ.hero(N, PQ.special(c) ? c.slice(1) : c); return h && !h.down; });
    N.gb = (S.gb || 0) + 1; // bosses beaten this run
    return N;
  }
  function gauntLoot(beaten) { return beaten > 0 ? G.loot[Math.min(beaten, G.loot.length) - 1] : 0; }
  PQ.GAUNT = G; PQ.gauntOpen = gauntOpen; PQ.gauntStart = gauntStart; PQ.gauntNext = gauntNext; PQ.gauntLoot = gauntLoot;
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ;
})(typeof window !== 'undefined' ? window : globalThis);
