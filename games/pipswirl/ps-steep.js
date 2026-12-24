// Pip Swirl Steep paths: a harder copy of each hill stage (id 's4h'), opened by 3 stars on the stage.
// Pure data and one builder, no DOM. Browser: window.PSSteep (load before pipswirl.js). Node: module.exports.
// Each path: 6 orb kinds, 3 waves, foe HP x and hit x (SET), one trick foe joins wave 2. No stars; par + 2.
// First clear 1 Crest; the first win today +4 of the stage's shard. Tuned with the good human-like bot
// (tools/pipswirl-bot.js): about 50-70% at Lv 1 (Sun Peak: Lv 2-3). Rules: games/pipswirl/README.md.
(function (root) {
  'use strict';
  // stage: [foe HP x, foe hit x, the trick foe in wave 2]
  var SET = { s1: [2.3, 1.8, 'beetle'], s2: [1.85, 1.35, 'frog'], s3: [1.8, 1.3, 'beetle'], s4: [1.4, 1.15, 'crab'],
    s5: [1.2, 1.0, 'cricket'], s6: [1.25, 1.1, 'frog'], s7: [1.15, 1.05, 'crab'], s8: [1.6, 1.3, 'cricket'] };
  var DAILY = 4, CREST = 1, PAR = 2;
  function build(stages, kinds) {
    return stages.map(function (S) {
      var x = SET[S.id], waves = S.waves.map(function (w) { return w.slice(); });
      if (waves.length < 3) waves.push(['moth', 'toad']);
      waves[1] = waves[1].slice(0, 2).concat([x[2]]);
      var d = {}; d[S.shard] = DAILY;
      return { id: S.id + 'h', steep: S.id, name: S.name, shard: S.shard, kinds: kinds.slice(), par: S.par + PAR, hpf: +(S.hpf * x[0]).toFixed(3), hitf: +(S.hitf * x[1]).toFixed(3),
        waves: waves, first: { crest: CREST }, daily: d, twist: 'Steep path: foes are tougher and a trick foe joins.', team: 'Any' };
    });
  }
  var api = { SET: SET, DAILY: DAILY, CREST: CREST, PAR: PAR, build: build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSSteep = api;
})(this);
