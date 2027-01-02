// RPG engine part 14: the Skiff (star-route-boards DESIGN 2). From a town of the current chapter, ride to a town of a
// past chapter (rules.travel): town only, the old board is never walked. Leaving that town rides back home.
// The ride heals nothing; an inn there costs the current chapter's price (engine/rules.js RPG.innCost reads st.visit).
// A side trip runs one taken job's target place on the old board (a must-fight, or a spot's find) and comes back.
// The Book's Jobs list (RPG.jobList). RPG.saveFix tidies a loaded save (old saves: no st.past, a bad st.visit).
// State: st.visit = { town, map, home } while in a past town (home: the current chapter's town to ride back to).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.travelOn = function (D) { return !!(D.rules && D.rules.travel); };
  // The map and place of a town: { map, place } or null.
  RPG.townMap = function (D, town) {
    var out = null;
    RPG.keys(D.maps).forEach(function (m) {
      RPG.keys(D.maps[m].places).forEach(function (p) { if (!out && D.maps[m].places[p].town === town) out = { map: m, place: p }; });
    });
    return out;
  };
  RPG.mapChapter = function (D, m) { return D.maps[m].chapter || 1; };
  // Towns of past chapters, newest chapter first: [{ town, map, ch }].
  RPG.pastTowns = function (D, st) {
    var out = [];
    RPG.keys(st.past || {}).forEach(function (m) {
      if (!D.maps[m]) return;
      RPG.keys(D.maps[m].places).forEach(function (p) { var T = D.maps[m].places[p].town; if (T && D.towns[T]) out.push({ town: T, map: m, ch: RPG.mapChapter(D, m) }); });
    });
    return out.sort(function (a, b) { return b.ch - a.ch; });
  };
  // The town the party rides back to: the one it left, or the town it stands in now.
  RPG.homeTown = function (st) { return st.visit ? st.visit.home : st.dg && st.dg.town ? st.dg.id : null; };
  RPG.canTravel = function (D, st, town) {
    if (!RPG.travelOn(D) || !RPG.inTown(st) || st.fight) return false;
    if (town === RPG.homeTown(st)) return !!st.visit;
    return RPG.pastTowns(D, st).some(function (x) { return x.town === town; }) && town !== st.dg.id;
  };
  // Ride to a town (a past one, or home). Returns true when done. No HP, EN, camp or map change.
  RPG.travelTo = function (D, st, town) {
    if (!RPG.canTravel(D, st, town)) return false;
    var home = RPG.homeTown(st);
    if (town === home) return RPG.travelBack(D, st);
    st.visit = { town: town, map: RPG.townMap(D, town).map, home: home };
    RPG.townEnter(D, st, town);
    return true;
  };
  RPG.travelBack = function (D, st) {
    if (!st.visit) return false;
    var home = st.visit.home;
    st.visit = null;
    RPG.townEnter(D, st, home);
    return true;
  };
  // Taken jobs this past town gives out whose target sits on that old board and is not done: [{ job, place, kind }].
  RPG.sideTrips = function (D, st) {
    if (!st.visit || !RPG.inTown(st)) return [];
    var old = st.past[st.visit.map] || { won: {}, seen: {} };
    return RPG.townJobs(D, st).filter(function (j) { return RPG.jobState(D, st, j) === 'taken'; }).map(function (j) {
      var T = RPG.jobPlace(D, j), P = T && T.map === st.visit.map && D.maps[T.map].places[T.place];
      if (!P || !(P.kind === 'fight' || P.kind === 'spot' || P.kind === 'event')) return null;
      if (P.kind === 'fight' && old.won[T.place]) return null;
      if (P.kind === 'spot' && st.flags[P.flag]) return null;
      if (P.kind === 'event' && st.seen[P.scene]) return null;
      return { job: j, place: T.place, kind: P.kind };
    }).filter(Boolean);
  };
  // Go on a side trip. A fight: returns { kind: 'fight', group, map, place } (the ui runs it; a win calls tripWon).
  // An event: returns { kind: 'event', scene } (the ui plays it, with its fixed choice). A spot: its find is given
  // now; returns { kind: 'spot', text, name }. Null when there is no such trip.
  RPG.sideTrip = function (D, st, jid) {
    var t = RPG.sideTrips(D, st).filter(function (x) { return x.job === jid; })[0];
    if (!t) return null;
    var P = D.maps[st.visit.map].places[t.place];
    if (t.kind === 'fight') return { kind: 'fight', group: P.group, map: st.visit.map, place: t.place, name: P.name };
    if (t.kind === 'event') return { kind: 'event', scene: P.scene, name: P.name };
    st.flags[P.flag] = true;
    if (P.item) RPG.gain(D, st, P.item);
    return { kind: 'spot', text: P.text, name: P.name };
  };
  RPG.tripWon = function (D, st, map, place) {
    var old = st.past[map];
    if (old) old.won[place] = (old.won[place] || 0) + 1;
  };

  // The Book's Jobs list: taken and ready jobs of every chapter, then the done count.
  // [{ job, state, client, town, ch, where }] where: 'ring' (in view here), 'fog' (on this board, not found yet),
  // 'trip' (on an old board: a side trip), 'past' (turn in at a past town), null.
  RPG.jobTown = function (D, jid) {
    var out = null;
    RPG.keys(D.towns).forEach(function (t) { D.towns[t].rooms.forEach(function (R) { RPG.keys(R.npcs || {}).forEach(function (n) { if (!out && R.npcs[n].job === jid) out = t; }); }); });
    return out;
  };
  RPG.jobList = function (D, st) {
    var rings = {}, out = [], done = 0;
    if (st.map && !st.dg) RPG.jobRings(D, st).forEach(function (r) { rings[r.job] = 1; });
    RPG.keys(st.jobs).forEach(function (j) {
      if (!D.jobs[j]) return;
      var s = RPG.jobState(D, st, j);
      if (s === 'done') { done++; return; }
      var town = RPG.jobTown(D, j), tm = town && RPG.townMap(D, town), T = RPG.jobPlace(D, j), where = null;
      var past = tm && st.past && st.past[tm.map] && tm.map !== st.map.id;
      if (s === 'ready') where = past ? 'past' : null;
      else if (rings[j]) where = 'ring';
      else if (T && T.map === st.map.id) where = 'fog';
      else if (T && st.past && st.past[T.map]) where = 'trip';
      out.push({ job: j, state: s, client: D.jobs[j].client, town: town, ch: tm ? RPG.mapChapter(D, tm.map) : st.ch, where: where });
    });
    out.sort(function (a, b) { return (a.state === 'ready' ? 0 : 1) - (b.state === 'ready' ? 0 : 1) || b.ch - a.ch; });
    return { list: out, done: done };
  };

  // A loaded save, tidied (save.js RPG.loadSave calls it). Old saves need no change (no st.past or st.visit is fine); a visit whose town
  // is gone from the data, or that is not in a town, is dropped; a Lamp list that is not a list is dropped.
  RPG.saveFix = function (D, st) {
    if (st.visit && (!D.towns[st.visit.town] || !D.towns[st.visit.home] || !(st.dg && st.dg.town))) st.visit = null;
    if (st.map && st.map.lamps != null && !Array.isArray(st.map.lamps)) delete st.map.lamps;
    if (st.map && !D.maps[st.map.id].places[st.map.at]) st.map.at = D.maps[st.map.id].start;
    return st;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
