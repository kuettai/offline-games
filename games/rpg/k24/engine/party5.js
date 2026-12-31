// Pip Knights24 engine (K1): party of 5 in 2 rows (3 front, 2 back), any 5 (15.2: Aled is not forced in), split
// groups (2-3 groups, each plays its own board leg, then they meet again), bench catch-up (15.3). Pure, no DOM.
// Save: st.party = [ids] (front then back), st.formation = { front, back }; while split: st.split = [[ids]...],
// st.splitAt = index of the group on the board now, st.splitFrom = { party, formation } to restore on rejoin.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  function fighter(h) { var F = RPG.k24Ids && RPG.k24Ids.fighters; return !F || F.indexOf(h) >= 0; }

  // k24Party(st) -> { front: [ids], back: [ids] }   (st.formation, else the first 3 of st.party in front)
  RPG.k24Party = function (st) {
    var p = st.party || [], f = st.formation || { front: p.slice(0, RPG.k24Tune.frontSize), back: p.slice(RPG.k24Tune.frontSize, RPG.k24Tune.partySize) };
    return { front: f.front.slice(), back: f.back.slice() };
  };

  // Check a set of heroes for a party or a group: recruited, a fighter, no one twice.
  function checkIds(D, st, ids) {
    var seen = {};
    for (var i = 0; i < ids.length; i++) {
      var h = ids[i];
      if (seen[h]) return h + ' is picked twice';
      seen[h] = 1;
      if (!st.heroes[h]) return h + ' has not joined';
      if (!fighter(h) || !D.heroes[h]) return h + ' does not fight';
    }
    return '';
  }

  // k24SetParty(D, st, front, back) -> { ok, why, ups: [{ hero, from, to }] }
  //   front 1-3, back 0-2, any 5. Heroes who were on the bench catch up (k24CatchUp) as they join.
  RPG.k24SetParty = function (D, st, front, back) {
    var T = RPG.k24Tune; front = front || []; back = back || [];
    if (!front.length) return { ok: false, why: 'the front row needs someone' };
    if (front.length > T.frontSize) return { ok: false, why: 'the front row holds ' + T.frontSize };
    if (back.length > T.partySize - T.frontSize) return { ok: false, why: 'the back row holds ' + (T.partySize - T.frontSize) };
    var all = front.concat(back), why = checkIds(D, st, all);
    if (why) return { ok: false, why: why };
    var old = st.party || [], ups = [];
    var lvs = old.filter(function (h) { return st.heroes[h]; });
    all.forEach(function (h) {
      if (old.indexOf(h) >= 0 || !lvs.length) return;
      var from = st.heroes[h].lv || 1, to = catchUpFrom(st, lvs, h);
      if (to > from) { setLevel(D, st, h, to); ups.push({ hero: h, from: from, to: to }); }
    });
    st.party = all;
    st.formation = { front: front.slice(), back: back.slice() };
    return { ok: true, why: '', ups: ups };
  };

  // k24CatchUp(st, hero) -> new level: party average + tune.benchCatchUp (-1), never lower than now.
  RPG.k24CatchUp = function (st, hero) {
    var lvs = (st.party || []).filter(function (h) { return h !== hero && st.heroes[h]; });
    return catchUpFrom(st, lvs, hero);
  };
  function catchUpFrom(st, ids, hero) {
    var cur = (st.heroes[hero] && st.heroes[hero].lv) || 1;
    if (!ids.length) return cur;
    var sum = ids.reduce(function (a, h) { return a + (st.heroes[h].lv || 1); }, 0);
    return Math.max(cur, Math.floor(sum / ids.length) + RPG.k24Tune.benchCatchUp);
  }
  // Raise a hero's level, keep HP full-ish (adds the HP growth), EXP bar to 0.
  function setLevel(D, st, h, to) {
    var H = st.heroes[h], before = RPG.k24HeroStats(D, st, h).hp;
    H.lv = to; H.exp = 0;
    var after = RPG.k24HeroStats(D, st, h).hp;
    H.hp = Math.min(after, (H.hp == null ? before : H.hp) + (after - before));
  }
  RPG.k24SetLevel = function (D, st, h, to) { setLevel(D, st, h, to); };

  // k24Split(D, st, groups: [[ids]...]) -> { ok, why }. 2-3 groups of 1-5, no hero in two. Group 0 plays first.
  RPG.k24Split = function (D, st, groups) {
    var T = RPG.k24Tune;
    if (!Array.isArray(groups) || groups.length < 2 || groups.length > 3) return { ok: false, why: 'split into 2 or 3 groups' };
    if (st.split) return { ok: false, why: 'already split' };
    for (var i = 0; i < groups.length; i++) if (!groups[i].length || groups[i].length > T.partySize) return { ok: false, why: 'each group holds 1-' + T.partySize };
    var why = checkIds(D, st, [].concat.apply([], groups));
    if (why) return { ok: false, why: why };
    st.splitFrom = { party: (st.party || []).slice(), formation: st.formation ? RPG.copy(st.formation) : null };
    st.split = groups.map(function (g) { return g.slice(); });
    return RPG.k24SplitGo(D, st, 0);
  };
  // k24SplitGo(D, st, i) -> { ok, why }: the group on the board now. Its formation: the heroes' own rows, 3 front max.
  RPG.k24SplitGo = function (D, st, i) {
    if (!st.split || !st.split[i]) return { ok: false, why: 'no such group' };
    var g = st.split[i], T = RPG.k24Tune, front = [], back = [];
    g.forEach(function (h) { ((D.heroes[h] || {}).row === 'back' ? back : front).push(h); });
    while (front.length > T.frontSize) back.unshift(front.pop());
    while (back.length > T.partySize - T.frontSize) front.push(back.shift());
    if (!front.length) front.push(back.shift());
    st.splitAt = i; st.party = front.concat(back); st.formation = { front: front, back: back };
    return { ok: true, why: '' };
  };
  // k24Rejoin(st): the groups meet again; the party before the split comes back.
  RPG.k24Rejoin = function (st) {
    var F = st.splitFrom;
    if (F) { st.party = F.party.slice(); if (F.formation) st.formation = F.formation; else delete st.formation; }
    delete st.split; delete st.splitAt; delete st.splitFrom;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
