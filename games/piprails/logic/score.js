// Pip Rails rules, part 3: scoring (Paris numbers) and the 5 shared goals.
// Line: districts visited x most stops in one district + 2 a landmark. Game: the 4 lines + flyovers (2 used once,
// 6 used twice) + junctions (a stop on 2 / 3 / 4 lines: 2 / 5 / 9) + 10 a goal met. Solo: -10 when goals are on.
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.Rails;
  var MAP = R.MAP, D = R.DATA;
  R.JUNCTION = [0, 0, 2, 5, 9];
  R.FLY = [0, 2, 6];

  function stopsOf(L) { var set = {}; L.forEach(function (id) { var l = MAP.links[id]; set[l.a] = 1; set[l.b] = 1; }); return Object.keys(set).map(Number); }
  R.lineScore = function (L) {
    var st = stopsOf(L), by = {}, mons = 0;
    st.forEach(function (s) { var x = MAP.stops[s]; by[x.d] = (by[x.d] || 0) + 1; if (x.mon >= 0) mons++; });
    var ds = Object.keys(by), most = 0;
    ds.forEach(function (d) { if (by[d] > most) most = by[d]; });
    var n = st.length ? ds.length : 0;
    return { districts: n, most: most, mons: mons, total: n * most + 2 * mons, list: ds };
  };
  R.junctions = function (lines) {
    var cnt = {};
    lines.forEach(function (L) { stopsOf(L).forEach(function (s) { cnt[s] = (cnt[s] || 0) + 1; }); });
    var out = { 2: 0, 3: 0, 4: 0, pts: 0 };
    for (var s in cnt) if (cnt[s] >= 2) { out[cnt[s]]++; out.pts += R.JUNCTION[cnt[s]]; }
    return out;
  };
  R.flyovers = function (lines) {
    var use = MAP.flys.map(function () { return 0; });
    lines.forEach(function (L) { L.forEach(function (id) { var l = MAP.links[id]; if (l.fly >= 0) use[l.fly]++; }); });
    var out = { once: 0, twice: 0, pts: 0 };
    use.forEach(function (u) { if (u === 1) out.once++; if (u >= 2) out.twice++; out.pts += R.FLY[Math.min(2, u)]; });
    return out;
  };

  // The 5 shared goals (Paris objectives, our names). Each is met or not by the whole network.
  R.GOALS = [
    { id: 'hubs', name: 'Busy junctions', text: '3 stops each on 3 or more of your lines' },
    { id: 'tour', name: 'Grand tour', text: 'One line through 7 or more districts' },
    { id: 'sights', name: 'Sightseer', text: 'Reach 6 or more landmarks' },
    { id: 'fly', name: 'Flyover fan', text: 'Use both ways of 2 or more flyovers' },
    { id: 'whole', name: 'Whole peninsula', text: 'A line in each of the 8 big districts (not the 4 corners, not KL Sentral)' }
  ];
  R.goal = function (id) { for (var i = 0; i < R.GOALS.length; i++) if (R.GOALS[i].id === id) return R.GOALS[i]; return null; };
  R.goalMet = function (id, lines) {
    if (id === 'hubs') {
      var cnt = {}, n = 0;
      lines.forEach(function (L) { stopsOf(L).forEach(function (s) { cnt[s] = (cnt[s] || 0) + 1; }); });
      for (var s in cnt) if (cnt[s] >= 3) n++;
      return n >= 3;
    }
    if (id === 'tour') return lines.some(function (L) { return R.lineScore(L).districts >= 7; });
    if (id === 'sights') {
      var m = {};
      lines.forEach(function (L) { stopsOf(L).forEach(function (s) { if (MAP.stops[s].mon >= 0) m[MAP.stops[s].mon] = 1; }); });
      return Object.keys(m).length >= 6;
    }
    if (id === 'fly') return R.flyovers(lines).twice >= 2;
    if (id === 'whole') {
      var seen = {};
      lines.forEach(function (L) { R.lineScore(L).list.forEach(function (d) { seen[d] = 1; }); });
      return D.mains.split('').every(function (d) { return seen[d]; });
    }
    return false;
  };
  // Two goals for a game, picked by the host (rng for tests).
  R.dealGoals = function (rng) {
    var r = rng || Math.random, ids = R.GOALS.map(function (g) { return g.id; });
    var a = Math.floor(r() * 5), b = Math.floor(r() * 4);
    if (b >= a) b++;
    return [ids[a], ids[b]];
  };

  // The whole sheet: { lines: [line scores], lineSum, fly, junc, goals: [{id, met}], goalPts, solo, total, best }.
  R.finalScore = function (S, solo) {
    var lines = S.lines.map(R.lineScore), lineSum = lines.reduce(function (a, l) { return a + l.total; }, 0);
    var fly = R.flyovers(S.lines), junc = R.junctions(S.lines);
    var goals = (S.goals || []).map(function (id) { return { id: id, met: R.goalMet(id, S.lines) }; });
    var goalPts = goals.filter(function (g) { return g.met; }).length * 10;
    var pen = solo && goals.length ? -10 : 0;
    var best = lines.reduce(function (a, l) { return Math.max(a, l.total); }, 0);
    return { lines: lines, lineSum: lineSum, fly: fly, junc: junc, goals: goals, goalPts: goalPts, solo: pen, total: lineSum + fly.pts + junc.pts + goalPts + pen, best: best };
  };
  // Solo bands (Paris's 6 bands, our words).
  R.BANDS = [
    { min: 0, max: 100, name: 'Last stop', text: 'The trains wait for you. Try again!' },
    { min: 101, max: 120, name: 'Back on track', text: 'A start. The map needs more work.' },
    { min: 121, max: 140, name: 'Nearly there', text: 'A few kinks in the plan.' },
    { min: 141, max: 160, name: 'Well run', text: 'A good network. A bit more and you shine.' },
    { min: 161, max: 180, name: 'Smooth ride', text: 'The whole peninsula runs on time.' },
    { min: 181, max: 9999, name: 'Rail master', text: 'Every town wants your map!' }
  ];
  R.band = function (n) { for (var i = 0; i < R.BANDS.length; i++) if (n <= R.BANDS[i].max) return R.BANDS[i]; return R.BANDS[5]; };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
