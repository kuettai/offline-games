// Pip Knights24 engine: the player's party order (RPG-RULES 8). Pure, no DOM. Only adds RPG.k24* names.
// Save: st.lineup = [hero ids] (the player's order over every knight ever placed, front row first) and
// st.lineupRow = { hero: 'front' | 'back' }. Both exist only once the player used the Order screen; with none (old
// saves, the bots) nothing here changes anything. A knight who goes to the bench and comes back takes their own row
// and place again; a new knight goes last (where the join put them). Fights start in st.formation (engine/battle.js).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // Write the party's current rows into st.lineup / st.lineupRow. The party's knights take the places they held in
  // st.lineup among themselves, so knights on the bench keep theirs.
  RPG.k24LineupNote = function (st) {
    var F = RPG.k24Party(st), order = F.front.concat(F.back), L = (st.lineup || []).slice(), R = st.lineupRow || {};
    order.forEach(function (h) { if (L.indexOf(h) < 0) L.push(h); });
    var slots = []; L.forEach(function (h, i) { if (order.indexOf(h) >= 0) slots.push(i); });
    slots.forEach(function (s, k) { L[s] = order[k]; });
    F.front.forEach(function (h) { R[h] = 'front'; });
    F.back.forEach(function (h) { R[h] = 'back'; });
    st.lineup = L; st.lineupRow = R;
  };
  // The player sets the rows of the party now (same knights, any order; row sizes as k24SetParty: front 1-3, back
  // 0-2). -> { ok, why }. Not while split into groups.
  RPG.k24SetLineup = function (D, st, front, back) {
    front = front || []; back = back || [];
    if (st.split) return { ok: false, why: 'the party is split' };
    var now = (st.party || []).slice().sort().join(), want = front.concat(back).slice().sort().join();
    if (now !== want) return { ok: false, why: 'the same knights only' };
    var r = RPG.k24SetParty(D, st, front, back);
    if (r.ok) RPG.k24LineupNote(st);
    return { ok: r.ok, why: r.why };
  };
  // Put the party back in the player's order after a change the game made (a join, a knight back from the bench).
  // Each knight goes to their saved row (a new one keeps the row the join gave them), each row sorted by st.lineup,
  // then the row sizes hold (front 3, back 2, front never empty). Returns true when it changed the rows.
  RPG.k24LineupApply = function (D, st) {
    var L = st.lineup, R = st.lineupRow || {}, T = RPG.k24Tune;
    if (!L || !L.length || st.split) return false;
    var F = RPG.k24Party(st), all = F.front.concat(F.back), at = function (h) { var i = L.indexOf(h); return i < 0 ? L.length + all.indexOf(h) : i; };
    var front = [], back = [];
    all.forEach(function (h) { var r = R[h] || (F.back.indexOf(h) >= 0 ? 'back' : 'front'); (r === 'back' ? back : front).push(h); });
    var by = function (a, c) { return at(a) - at(c); };
    front.sort(by); back.sort(by);
    var newest = function (list) { var k = 0; list.forEach(function (h, i) { if (at(h) >= at(list[k])) k = i; }); return k; };
    while (front.length > T.frontSize) back.push(front.splice(newest(front), 1)[0]);
    while (back.length > T.partySize - T.frontSize) front.push(back.splice(newest(back), 1)[0]);
    if (!front.length && back.length) front.push(back.shift());
    front.sort(by); back.sort(by);
    if (front.join() === F.front.join() && back.join() === F.back.join()) return false;
    st.party = front.concat(back);
    st.formation = { front: front, back: back };
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
