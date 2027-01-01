// RPG engine part 13: the party roster and chapters. Heroes join and leave by story scenes (gives: join, guest,
// leave, away: a hero steps out but keeps gear and level, and comes back by a later join). A guest joins with fixed gear, gets no EXP and is in no combo. A chapter ends with its boss; the next
// chapter's map names the one before it (maps.X.from) and the save moves there with everything kept.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.isGuest = function (st, h) { return !!(st.heroes[h] && st.heroes[h].guest); };
  // A hero joins (or comes back). Level: max(heroes.X.join (else 1), party average - 1), or a returning hero's own
  // level when that is higher. A guest joins at heroes.X.join. Full HP, EN and skill uses. Returns the hero state.
  RPG.join = function (D, st, id, guest) {
    if (st.party.indexOf(id) >= 0) return st.heroes[id];
    var H = D.heroes[id], avg = st.party.length ? st.party.reduce(function (s, h) { return s + st.heroes[h].lv; }, 0) / st.party.length : 1;
    var lv = guest ? (H.join || 1) : Math.max(H.join || 1, Math.floor(avg) - 1), h = st.heroes[id];
    if (h && h.away && H.back) lv = Math.max(lv, H.back);   // a hero back from away: at least heroes.X.back
    if (h && !guest) h.lv = Math.max(h.lv, lv);
    else {
      h = st.heroes[id] = { lv: lv, exp: 0, hp: 0, en: 0, down: false, uses: {}, gear: { weapon: null, armor: null, charm: null } };
      RPG.keys(H.gear).forEach(function (s) { h.gear[s] = H.gear[s]; });
    }
    if (guest) h.guest = true;
    if (guest && st.cheer) st.cheer = null;   // guests and cheers share one slot (engine/cheer.js)
    delete h.away;
    st.party.push(id);
    var s = RPG.heroStats(D, st, id);
    h.hp = s.hp; h.en = s.en; h.down = false;
    RPG.known(D, st, id).forEach(function (t) { if (D.techs[t].uses) h.uses[t] = D.techs[t].uses; });
    return h;
  };
  // A hero leaves the party. A hero's gear goes back to the bag (nothing is lost); a guest's fixed gear goes with them.
  RPG.leave = function (D, st, id) {
    var i = st.party.indexOf(id), h = st.heroes[id];
    if (i < 0) return false;
    st.party.splice(i, 1);
    if (h.guest) { delete st.heroes[id]; return true; }
    RPG.keys(h.gear).forEach(function (s) { if (h.gear[s]) { st.bag.push(h.gear[s]); h.gear[s] = null; } });
    return true;
  };
  // A hero steps out for a while (a big exit): out of the party, gear and level kept, marked away.
  RPG.away = function (D, st, id) {
    var i = st.party.indexOf(id);
    if (i < 0) return false;
    st.party.splice(i, 1);
    st.heroes[id].away = true;
    return true;
  };
  // The party changes a scene gives: { join: [ids], guest: [ids], leave: [ids], away: [ids] }.
  RPG.sceneParty = function (D, st, g) {
    (g.away || []).forEach(function (h) { RPG.away(D, st, h); });
    (g.join || []).forEach(function (h) { RPG.join(D, st, h, false); });
    (g.guest || []).forEach(function (h) { RPG.join(D, st, h, true); });
    (g.leave || []).forEach(function (h) { RPG.leave(D, st, h); });
    RPG.lineupApply(D, st);
  };
  // ---- party order (rules.lineup; only Star Crew turns it on) ----
  // st.lineup = [hero ids]: the player's own order, kept for every hero ever placed, in the party or not, so a hero
  // who steps away and comes back takes the same place. st.party (the fight slots left to right and who acts first)
  // follows it; a hero not in it yet (a new join) goes after the placed ones. No st.lineup = today's order.
  RPG.lineupOn = function (D) { return !!(D.rules && D.rules.lineup); };
  RPG.lineupApply = function (D, st) {
    var L = st.lineup;
    if (!RPG.lineupOn(D) || !L || !L.length || st.fight || st.duel) return false;
    var at = function (h) { var i = L.indexOf(h); return i < 0 ? L.length : i; }, was = st.party.slice();
    st.party = was.map(function (h, i) { return [h, i]; }).sort(function (a, c) { return at(a[0]) - at(c[0]) || a[1] - c[1]; }).map(function (x) { return x[0]; });
    return true;
  };
  // The player sets the party's order: `order` is st.party in a new order (same ids). The current heroes take the
  // places they held in st.lineup among themselves, so heroes who are away keep theirs. Returns false (and changes
  // nothing) when it is off, in a fight, or the ids are not the party's.
  RPG.setLineup = function (D, st, order) {
    if (!RPG.lineupOn(D) || st.fight || st.duel || !Array.isArray(order) || order.length !== st.party.length) return false;
    if (order.some(function (h, i) { return st.party.indexOf(h) < 0 || order.indexOf(h) !== i; })) return false;
    var L = (st.lineup || []).filter(function (h) { return !!D.heroes[h]; });
    st.party.forEach(function (h) { if (L.indexOf(h) < 0) L.push(h); });
    var slots = []; L.forEach(function (h, i) { if (order.indexOf(h) >= 0) slots.push(i); });
    slots.forEach(function (s, k) { L[s] = order[k]; });
    st.lineup = L;
    st.party = order.slice();
    return true;
  };
  // Move one hero up (-1) or down (+1) a place, or swap two heroes. Both go through RPG.setLineup.
  RPG.lineupSwap = function (D, st, a, c) {
    var o = st.party.slice(), i = o.indexOf(a), j = o.indexOf(c);
    if (i < 0 || j < 0 || i === j) return false;
    o[i] = c; o[j] = a;
    return RPG.setLineup(D, st, o);
  };
  RPG.lineupMove = function (D, st, h, d) {
    var i = st.party.indexOf(h), j = i + d;
    return i >= 0 && j >= 0 && j < st.party.length ? RPG.lineupSwap(D, st, h, st.party[j]) : false;
  };
  // The away heroes a combo needs: a part only they know (by tech id or its base). [] = nobody it needs is away.
  RPG.comboAway = function (D, st, cid) {
    var out = [];
    D.combos[cid].parts.forEach(function (p) {
      var who = RPG.keys(D.heroes).filter(function (h) { return D.heroes[h].learn.some(function (l) { return l[1] === p || D.techs[l[1]].base === p; }); });
      if (who.some(function (h) { return st.party.indexOf(h) >= 0; })) return;
      who.forEach(function (h) { if (st.heroes[h] && st.heroes[h].away && out.indexOf(h) < 0) out.push(h); });
    });
    return out;
  };

  // The ending scene after this one (maps.X.ending: the scenes after the last boss, in order), or null.
  RPG.endingNext = function (D, st, scene) {
    var E = RPG.curMap(D, st).ending || [], i = E.indexOf(scene);
    return i >= 0 && i + 1 < E.length ? E[i + 1] : null;
  };
  // The credits lines of the current map's end (maps.X.end.credits), or [].
  RPG.credits = function (D, st) { return (RPG.curMap(D, st).end || {}).credits || []; };
  // ---- chapters ----
  // The map that follows the current one (maps.X.from === current map id), or null.
  RPG.nextMap = function (D, st) {
    var cur = st.map.id, ids = RPG.keys(D.maps).filter(function (m) { return D.maps[m].from === cur; });
    return ids[0] || null;
  };
  // Does beating the boss of the dungeon the party is in end the chapter? Only the dungeon on the map's boss place
  // does, or a boss room with `end: true`. Any other dungeon's boss (a mid boss) plays its after scene and the party
  // goes back to the route map.
  RPG.bossEndsChapter = function (D, st, R) {
    var M = RPG.curMap(D, st), P = M.places[M.boss];
    if (R && R.boss && R.boss.end) return true;
    return !!(st.dg && P && P.dungeon === st.dg.id);
  };
  // The chapter's start party (maps.X.party: { only: [ids], lv }): the listed heroes are in (a new one joins at lv,
  // one below lv is raised to it with EXP 0, an away one comes back); every other hero steps away (gear and level
  // kept), a guest leaves, a cheer goes home. Nothing happens for a map with no party.
  RPG.chapterParty = function (D, st, M) {
    var P = M && M.party;
    if (!P || !P.only) return false;
    st.party.slice().forEach(function (h) {
      if (P.only.indexOf(h) >= 0) return;
      if (st.heroes[h].guest) RPG.leave(D, st, h); else RPG.away(D, st, h);
    });
    if (st.cheer) st.cheer = null;
    P.only.forEach(function (h) {
      var H = st.heroes[h];
      if (st.party.indexOf(h) < 0) {
        if (H) { st.party.push(h); delete H.away; }
        else { RPG.join(D, st, h, false); H = st.heroes[h]; H.lv = P.lv || H.lv; H.exp = 0; }
      }
      H = st.heroes[h];
      if (P.lv && H.lv < P.lv) { H.lv = P.lv; H.exp = 0; }
    });
    st.party.sort(function (a, c) { return P.only.indexOf(a) - P.only.indexOf(c); });
    RPG.lineupApply(D, st);   // the player's own order wins over the chapter's (rules.lineup)
    return true;
  };
  // A rest at an inn (town Rest, an innkeeper): a rest, and the town settles: a cheer goes home, people who left
  // their post (Show leave) come back, wary people calm down (engine/moves.js).
  RPG.innRest = function (D, st) {
    RPG.rest(D, st);
    if (st.cheer) st.cheer = null;
    if (st.gone) st.gone = {};
    if (st.wary) st.wary = {};
  };
  // The current chapter is cleared when the boss of its boss place (a dungeon) has been beaten.
  RPG.chapterDone = function (D, st) {
    var M = RPG.curMap(D, st), P = M.places[M.boss];
    return !!(P && P.dungeon && st.dgs[P.dungeon] && st.dgs[P.dungeon].boss);
  };
  // The end words of the current chapter: { title, text } from maps.X.end, else the scenario's text.
  RPG.chapterEnd = function (D, st) {
    var E = RPG.curMap(D, st).end || {}, T = D.text || {};
    return { title: E.title || T.endTitle || '', text: E.text || T.endText || '' };
  };
  // Move the save to the next chapter: new map at its start (the safe spot), out of any dungeon or town, full rest.
  // Gold, items, bag, book, flags, jobs, levels and the party stay. Returns the opening scene id (or null), or
  // false when there is no next chapter or this one is not cleared.
  RPG.nextChapter = function (D, st) {
    var id = RPG.nextMap(D, st);
    if (!id || !RPG.chapterDone(D, st)) return false;
    var M = D.maps[id];
    st.past = st.past || {};
    st.past[st.map.id] = st.map;   // the old map's seen and won places (jobs that need a won place still count)
    st.ch = M.chapter || (st.ch || 1) + 1;
    st.map = { id: id, at: M.start, from: null, seen: {}, won: {} };
    st.map.seen[M.start] = true;
    st.dg = null; st.fight = null; st.pending = null; st.done = false; st.screen = 'route';
    st.safe = { place: M.start };
    RPG.chapterParty(D, st, M);   // maps.X.party: who is in this chapter
    RPG.rest(D, st);
    if (RPG.healReset) RPG.healReset(D, st);   // every heal spot is ready again (engine/rules.js)
    return M.open || null;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
