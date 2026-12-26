// Pip Rails rules, part 4: Solo quests, 8 a map. A quest is met by one finished Solo game on its map and is kept for
// good (the page saves which are done). Each quest reads one number from R.questStats and needs at least n.
// The numbers are tuned with the casual sim bot (tools/piprails-sim.js --casual --quests). Pure logic.
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.Rails;
  var MAP = R.MAP, D = R.DATA;

  function stopsOf(L) { var set = {}; L.forEach(function (id) { var l = MAP.links[id]; set[l.a] = 1; set[l.b] = 1; }); return Object.keys(set).map(Number); }
  // The numbers a quest can ask for, from a finished sheet S (of the map in play).
  R.questStats = function (S) {
    var F = R.finalScore(S, true), cnt = {}, mons = {}, corners = {}, hubLines = 0, bridges = {}, sets = {}, gatesOnOne = 0, run = 0, stairs = 0;
    S.lines.forEach(function (L) {
      var st = stopsOf(L), g = 0;
      st.forEach(function (s) {
        var x = MAP.stops[s];
        cnt[s] = (cnt[s] || 0) + 1;
        if (x.mon >= 0) mons[x.mon] = 1;
        if (D.corners.indexOf(x.d) >= 0) corners[x.d] = 1;
        if (x.excl) g++;
      });
      if (L.length && st.indexOf(MAP.hub) >= 0) hubLines++;
      gatesOnOne = Math.max(gatesOnOne, g);
      L.forEach(function (id) { var t = MAP.links[id].tag; if (t === 'bridge') bridges[id] = 1; if (t && t.charAt(0) === 's') { sets[t] = 1; stairs++; } });
      run = Math.max(run, R.mapBonus(L).run.length);
    });
    var j3 = 0;
    for (var s in cnt) if (cnt[s] >= 3) j3++;
    return {
      total: F.total, best: F.best, districts: Math.max.apply(null, F.lines.map(function (l) { return l.districts; })),
      landmarks: Object.keys(mons).length, flyTwice: F.fly.twice, flyUsed: F.fly.once + F.fly.twice, junc3: j3, junc: F.junc.pts,
      corners: Object.keys(corners).length, hubLines: hubLines, run: run, bridges: Object.keys(bridges).length,
      stairSets: Object.keys(sets).length, stairs: stairs, gatesOnOne: gatesOnOne, wild: S.wild || 0,
      noWildTotal: (S.wild || 0) ? 0 : F.total
    };
  };

  // id, the number it reads (k), at least n, and the words. 'tier': 1 easy, 2 takes some tries, 3 hard.
  function Q(id, k, n, tier, name, text) { return { id: id, k: k, n: n, tier: tier, name: name, text: text }; }
  R.QUESTS = {
    my: [
      Q('s1', 'total', 145, 1, 'Good start', 'Score 145 or more in one game.'),
      Q('lm', 'landmarks', 8, 1, 'Every sight', 'Visit all 8 landmarks in one game.'),
      Q('s2', 'total', 160, 2, 'Smooth ride', 'Score 160 or more in one game.'),
      Q('fl', 'flyTwice', 3, 2, 'Over and under', 'Use both ways of 3 flyovers.'),
      Q('jn', 'junc3', 2, 2, 'Busy junctions', '2 stops each on 3 or more of your lines.'),
      Q('mr', 'hubLines', 4, 2, 'All roads to KL', 'All 4 lines pass KL Sentral.'),
      Q('ln', 'districts', 8, 3, 'Grand tour', 'One line through 8 districts.'),
      Q('hd', 'noWildTotal', 125, 3, 'No shortcuts', 'Score 125 or more and never use a Jalan-Jalan.')
    ],
    wilds: [
      Q('s1', 'total', 150, 1, 'Good start', 'Score 150 or more in one game.'),
      Q('fl', 'flyTwice', 2, 1, 'Over and under', 'Use both ways of 2 flyovers.'),
      Q('s2', 'total', 170, 2, 'Champion', 'Score 170 or more in one game.'),
      Q('ln', 'districts', 7, 2, 'Long line', 'One line through 7 districts.'),
      Q('lm', 'landmarks', 8, 2, 'Every arena', 'Visit all 8 arenas in one game.'),
      Q('jn', 'junc3', 2, 2, 'Busy junctions', '2 stops each on 3 or more of your lines.'),
      Q('mr', 'run', 4, 2, 'Arena run of 4', 'One line visits 4 arenas with numbers in a row, in any order (like 2, 3, 4 and 5).'),
      Q('hd', 'noWildTotal', 130, 3, 'No shortcuts', 'Score 130 or more and never use a Lucky Map.')
    ],
    shores: [
      Q('s1', 'total', 140, 1, 'Good start', 'Score 140 or more in one game.'),
      Q('lm', 'landmarks', 7, 1, 'Sightseer', 'Visit 7 landmarks in one game.'),
      Q('s2', 'total', 155, 2, 'Sea legs', 'Score 155 or more in one game.'),
      Q('ln', 'districts', 7, 2, 'Long line', 'One line through 7 districts.'),
      Q('fl', 'flyTwice', 3, 2, 'Over and under', 'Use both ways of 3 flyovers.'),
      Q('jn', 'junc3', 2, 2, 'Busy junctions', '2 stops each on 3 or more of your lines.'),
      Q('mr', 'bridges', 3, 2, 'Bridge builder', 'Use all 3 bridges in one game.'),
      Q('hd', 'noWildTotal', 123, 3, 'No shortcuts', 'Score 123 or more and never use a Scout\u2019s Map.')
    ],
    realms: [
      Q('s1', 'total', 130, 1, 'Good start', 'Score 130 or more in one game.'),
      Q('lm', 'landmarks', 7, 1, 'Sightseer', 'Visit 7 landmarks in one game.'),
      Q('s2', 'total', 150, 2, 'Realm ruler', 'Score 150 or more in one game.'),
      Q('ln', 'districts', 7, 2, 'Long road', 'One line through 7 districts.'),
      Q('fl', 'flyTwice', 4, 2, 'Over and under', 'Use both ways of 4 flyovers.'),
      Q('jn', 'junc3', 2, 2, 'Busy junctions', '2 stops each on 3 or more of your lines.'),
      Q('mr', 'gatesOnOne', 2, 2, 'Through both gates', 'One line goes through both gates.'),
      Q('hd', 'noWildTotal', 115, 3, 'No shortcuts', 'Score 115 or more and never use a Royal Pass.')
    ],
    vale: [
      Q('s1', 'total', 140, 1, 'Good start', 'Score 140 or more in one game.'),
      Q('lm', 'landmarks', 8, 1, 'Every sight', 'Visit all 8 landmarks in one game.'),
      Q('s2', 'total', 160, 2, 'Top of the class', 'Score 160 or more in one game.'),
      Q('ln', 'districts', 7, 2, 'Long line', 'One line through 7 districts.'),
      Q('fl', 'flyTwice', 4, 2, 'Over and under', 'Use both ways of 4 flyovers.'),
      Q('jn', 'junc3', 1, 2, 'Meeting point', 'A stop on 3 or more of your lines.'),
      Q('mr', 'stairs', 2, 2, 'Stair climber', 'Ride 2 stairs in one game.'),
      Q('hd', 'noWildTotal', 125, 3, 'No shortcuts', 'Score 125 or more and never use a Secret Passage.')
    ]
  };
  // A world's 2 maps (A day, B night) share its 8 quests and their record (v1.212.0).
  R.quests = function (id) { return R.QUESTS[R.worldOf(id || R.MAP_ID)] || []; };
  // The quests a finished Solo sheet meets, on the map in play: [quest].
  R.questsMet = function (S) {
    var st = R.questStats(S);
    return R.quests().filter(function (q) { return st[q.k] >= q.n; });
  };
  // The saved record { map: { questId: 'YYYY-MM-DD' } }: add the newly met ones; returns them.
  R.questsAdd = function (rec, map, met, day) {
    var w = R.worldOf(map), m = rec[w] = rec[w] || {}, got = [];
    met.forEach(function (q) { if (!m[q.id]) { m[q.id] = day || 1; got.push(q); } });
    return got;
  };
  // How many quests of a map are done, of how many: [done, of].
  R.questCount = function (rec, map) {
    var m = (rec && rec[R.worldOf(map)]) || {};
    return [R.quests(map).filter(function (q) { return m[q.id]; }).length, R.quests(map).length];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
