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
    return st.map.seen[pid] || st.map.lit || RPG.lampLit(st, pid) || RPG.SHOWN[P.kind] ? P.kind : 'unknown';   // lit: a Lamp was used here
  };
  // ---- boards and fog (star-route-boards DESIGN 1 and 3) ----
  // A map may have boards ({ a: { name, shape, h, gates, goal }, ... }); each place then has `board` and `at: [x, y]`
  // (0..1 on its board, where the ui draws it). `row` stays the story order the walking rules use. A link whose ends
  // are on different boards is a gate link: walking it swaps the board. No boards = one board, drawn by rows as before.
  RPG.boardOf = function (M, pid) { return M.boards && M.places[pid] ? M.places[pid].board || null : null; };
  RPG.curBoard = function (D, st) { return RPG.boardOf(RPG.curMap(D, st), st.map.at); };
  RPG.gateLinks = function (M) { return M.boards ? M.links.filter(function (l) { return RPG.boardOf(M, l[0]) !== RPG.boardOf(M, l[1]); }) : []; };
  // Fog (rules.fog or map.fog): only visited places, places linked to one, and Lamp-lit places are in view.
  // An old save whose map was lit by a Lamp (lit: true) keeps seeing it all.
  RPG.fogOn = function (D, st) { return !!((D.rules && D.rules.fog) || RPG.curMap(D, st).fog) && st.map.lit !== true; };
  RPG.lampLit = function (st, pid) { return !!(st.map.lamps && st.map.lamps.indexOf(pid) >= 0); };
  RPG.inView = function (D, st, pid) {
    if (!RPG.fogOn(D, st) || st.map.seen[pid] || RPG.lampLit(st, pid)) return true;
    return RPG.linked(RPG.curMap(D, st), pid).some(function (q) { return !!st.map.seen[q]; });
  };
  // The Lamp (a light field tech). Under fog: it lights the places up to 2 links out on this board, once a board.
  // No fog: every white circle shows what it holds, once a map (st.map.lit).
  RPG.lampCan = function (D, st) {
    if (!st.map || st.dg) return false;
    if (!RPG.fogOn(D, st)) return !st.map.lit;
    return !(st.map.lampsOn && st.map.lampsOn[RPG.curBoard(D, st) || '_']);
  };
  RPG.lampUse = function (D, st) {
    if (!RPG.fogOn(D, st)) { st.map.lit = true; return []; }
    var M = RPG.curMap(D, st), b = RPG.curBoard(D, st), ring = [st.map.at], out = [];
    for (var step = 0; step < 2; step++) {
      var next = [];
      ring.forEach(function (p) { RPG.linked(M, p).forEach(function (q) { if (RPG.boardOf(M, q) === b && q !== st.map.at && out.indexOf(q) < 0) { out.push(q); next.push(q); } }); });
      ring = next;
    }
    st.map.lamps = (st.map.lamps || []).concat(out.filter(function (q) { return !RPG.lampLit(st, q); }));
    st.map.lampsOn = st.map.lampsOn || {};
    st.map.lampsOn[b || '_'] = true;
    return out;
  };
  // A job's target place: the place that names the job (`job: id`), else the place its need.won names.
  // Returns { map, place } or null (a job done in a dungeon or by talk).
  var PLACES = typeof WeakMap === 'function' ? new WeakMap() : null;   // jobPlace answers, per data set (data never changes)
  RPG.jobPlace = function (D, jid) {
    var memo = PLACES && (PLACES.get(D) || (PLACES.set(D, {}), PLACES.get(D)));
    if (memo && jid in memo) return memo[jid];
    var out = findPlace(D, jid);
    if (memo) memo[jid] = out;
    return out;
  };
  function findPlace(D, jid) {
    var J = D.jobs[jid], out = null;
    RPG.keys(D.maps).forEach(function (m) {
      RPG.keys(D.maps[m].places).forEach(function (p) { if (!out && D.maps[m].places[p].job === jid) out = { map: m, place: p }; });
    });
    if (!out && J.need.won) {   // place ids repeat across maps (q6 on ch2 and ch3): the client's own town's map first
      var home = RPG.jobTown && RPG.jobTown(D, jid), hm = home && RPG.townMap(D, home);
      if (hm && D.maps[hm.map].places[J.need.won]) return { map: hm.map, place: J.need.won };
      RPG.keys(D.maps).forEach(function (m) { if (!out && D.maps[m].places[J.need.won]) out = { map: m, place: J.need.won }; });
    }
    return out;
  }
  // The job rings to draw now: taken jobs (not met) whose target is on this board and in view. [{ job, place }].
  RPG.jobRings = function (D, st) {
    var M = RPG.curMap(D, st), b = RPG.curBoard(D, st), out = [];
    RPG.keys(st.jobs).forEach(function (j) {
      var T = D.jobs[j] && RPG.jobState(D, st, j) === 'taken' && RPG.jobPlace(D, j);
      if (T && T.map === st.map.id && RPG.boardOf(M, T.place) === b && RPG.inView(D, st, T.place) && !RPG.placeDone(D, st, T.place)) out.push({ job: j, place: T.place });
    });
    return out;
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
