// RPG engine part 6: the chapter route map. Fixed, hand-made places in rows, linked by paths.
// Town, dungeon and boss are always shown; every other place is a white circle until visited, then keeps its icon.
// Walk forward to a linked place, or back along any link to a place you have seen. Won fights can be replayed.
// Also the hand-placing rules (DESIGN 7.1) as functions the tests call.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.curMap = function (D, st) { return D.maps[st.map.id]; };
  RPG.SHOWN = { town: 1, dungeon: 1, boss: 1 };
  // What the player sees at a place: its kind, or 'unknown' (a white circle).
  RPG.placeLook = function (D, st, pid) {
    var P = RPG.curMap(D, st).places[pid];
    return st.map.seen[pid] || st.map.lit || RPG.SHOWN[P.kind] ? P.kind : 'unknown';   // lit: a Lamp was used here
  };
  RPG.linked = function (M, a) {
    var out = [];
    M.links.forEach(function (l) { if (l[0] === a) out.push(l[1]); else if (l[1] === a) out.push(l[0]); });
    return out;
  };
  // A link's key item ({ need: itemId } as its third entry), or null. Such a link is open only while the party holds it.
  RPG.linkNeed = function (M, a, b) {
    var L = M.links.filter(function (l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); })[0];
    return (L && L[2] && L[2].need) || null;
  };
  // Places the party can walk to now: linked (and the link's key item held), and either seen already or on the same
  // row (a side path of a plaza or loop) or further up.
  RPG.nextPlaces = function (D, st) {
    var M = RPG.curMap(D, st), at = st.map.at, row = M.places[at].row;
    return RPG.linked(M, at).filter(function (p) {
      var n = RPG.linkNeed(M, at, p);
      return !(n && !(st.items[n] > 0)) && (st.map.seen[p] || M.places[p].row >= row);   // same row: a side path (loop)
    });
  };
  RPG.canGo = function (D, st, pid) { return RPG.nextPlaces(D, st).indexOf(pid) >= 0; };
  // Walk to a place. Returns { place, kind, first } where first = never visited before. The UI then runs what it holds
  // (a fight, chest, scene, trader, camp, trap, town or dungeon). RPG.walkBack puts the party back (run, lose).
  RPG.walk = function (D, st, pid) {
    if (!RPG.canGo(D, st, pid)) return null;
    var first = !st.map.seen[pid];
    st.map.from = st.map.at;
    st.map.at = pid;
    st.map.seen[pid] = true;
    return { place: pid, kind: RPG.curMap(D, st).places[pid].kind, first: first };
  };
  RPG.walkBack = function (D, st) { if (st.map.from) { st.map.at = st.map.from; st.map.from = null; } };
  RPG.placeDone = function (D, st, pid) {
    var P = RPG.curMap(D, st).places[pid];
    if (P.kind === 'fight') return !!st.map.won[pid];
    if (P.kind === 'chest') return !!st.opened['map:' + pid];
    if (P.kind === 'scene' || P.kind === 'event') return !!st.seen[P.scene];
    return !!st.map.seen[pid];
  };

  // ---- hand-placing rules ----
  // Every path from start to boss, moving up a row each step (lists of place ids).
  RPG.mapPaths = function (M) {
    var out = [], end = M.boss;
    (function go(p, path) {
      path = path.concat(p);
      if (p === end) { out.push(path); return; }
      RPG.linked(M, p).filter(function (q) { return M.places[q].row > M.places[p].row; }).forEach(function (q) { go(q, path); });
    })(M.start, []);
    return out;
  };
  // The rules; returns a list of broken ones (empty = fine). main: scene ids that must be on every path, in order.
  RPG.mapRules = function (D, M) {
    var bad = [], paths = RPG.mapPaths(M);
    if (!paths.length) bad.push('no path from start to boss');
    paths.forEach(function (path, i) {
      var run = 0, scenes = [];
      path.forEach(function (p) {
        var P = M.places[p];
        run = P.kind === 'fight' ? run + 1 : 0;
        if (run > 3) bad.push('path ' + i + ': more than 3 fights in a row at ' + p);
        if (P.kind === 'scene' && D.scenes[P.scene] && D.scenes[P.scene].main) scenes.push(P.scene);
        if (P.kind === 'trap') bad.push('trap ' + p + ': traps are gone; use an event with a fixed choice');
      });
      if ((M.main || []).join() !== scenes.join()) bad.push('path ' + i + ': main scenes ' + scenes.join(',') + ' (want ' + (M.main || []).join(',') + ')');
    });
    // each leg (every path) can reach a chest and a camp or town somewhere on the map's paths
    var kinds = {};
    paths.forEach(function (path) { path.forEach(function (p) { kinds[M.places[p].kind] = 1; }); });
    if (!kinds.chest) bad.push('no chest on any path');
    if (!kinds.camp && !kinds.town) bad.push('no camp or town on any path');
    return bad;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
