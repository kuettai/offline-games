// RPG engine part 9: story scenes (the pure part of the layered scene player) and the Job Board.
// A scene: { id, bg, main, actors: { id: { at, enter, exit, from, to } }, lines: [{ who, side, pose, text }], gives }.
// Player state { i, typed, done }: tap while typing = finish the line; tap after = next line; Skip = done.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.sceneStart = function () { return { i: 0, typed: 0, done: false }; };
  RPG.sceneLine = function (sc, sp) { return sc.lines[sp.i]; };
  RPG.sceneTyping = function (sc, sp) { return !sp.done && sp.typed < sc.lines[sp.i].text.length; };
  RPG.sceneType = function (sc, sp, n) { if (!sp.done) sp.typed = Math.min(sc.lines[sp.i].text.length, sp.typed + n); return sp; };
  // Returns what the tap did: 'finish' | 'next' | 'end' | null.
  RPG.sceneTap = function (sc, sp) {
    if (sp.done) return null;
    if (RPG.sceneTyping(sc, sp)) { sp.typed = sc.lines[sp.i].text.length; return 'finish'; }
    if (sp.i + 1 < sc.lines.length) { sp.i++; sp.typed = 0; return 'next'; }
    sp.done = true;
    return 'end';
  };
  RPG.sceneSkip = function (sc, sp) { sp.done = true; return 'end'; };
  // Actors on stage at line i, each with the pose of their last line so far: [{ id, at, enter, pose, leaving }].
  RPG.sceneActors = function (sc, i) {
    var out = [];
    RPG.keys(sc.actors).forEach(function (id) {
      var A = sc.actors[id], from = A.from || 0, to = A.to == null ? 1e9 : A.to;
      if (i < from || i > to) return;
      var pose = A.pose || 'flat';
      for (var k = 0; k <= i; k++) if (sc.lines[k].who === id && sc.lines[k].pose) pose = sc.lines[k].pose;
      out.push({ id: id, at: A.at, enter: A.enter || 'fade', pose: pose, leaving: i === to });
    });
    return out;
  };
  // A scene was seen: mark it and give what it gives ({ book: [combo ids], flags: [..], items: [..], gold }).
  RPG.sceneEnd = function (D, st, id) {
    var sc = D.scenes[id], g = sc.gives || {};
    st.seen[id] = true;
    (g.book || []).forEach(function (c) { st.book[c] = true; });
    (g.flags || []).forEach(function (f) { st.flags[f] = true; });
    (g.items || []).forEach(function (it) { RPG.gain(D, st, it); });
    st.gold += g.gold || 0;
    RPG.keys(g.learn).forEach(function (h) { [].concat(g.learn[h]).forEach(function (t) { if (RPG.teach) RPG.teach(D, st, h, t); }); });   // learn: { hero: [techs] }
    if (RPG.sceneParty) RPG.sceneParty(D, st, g);   // join, guest, leave (engine/party.js)
    if (g.rank && RPG.rankGive) RPG.rankGive(st, g.rank);   // town-move rank +1 (engine/moves.js)
    return g;
  };

  // ---- Job Board ----
  // A job: { name, client, text, need: { flag } | { flags: [..] } | { won: place } | { asks: [questions] } | { items: [ids] or { id: n } },
  // reward: { gold, exp, items, book }, scene (played after the turn-in) }.
  // State: 'open' (not taken), 'taken', 'ready' (taken and done, turn in at the board), 'done'.
  RPG.jobMet = function (D, st, jid) {
    var n = D.jobs[jid].need;
    if (n.items) return Array.isArray(n.items) ? n.items.every(function (i) { return st.items[i] > 0; }) : RPG.keys(n.items).every(function (i) { return (st.items[i] || 0) >= n.items[i]; });   // hold these items (or N of each)
    if (n.flags) return n.flags.every(function (f) { return !!st.flags[f]; });
    return n.flag ? !!st.flags[n.flag] : n.won ? RPG.jobWon(D, st, jid) : n.asks ? !!st.flags['asks:' + jid] : false;
  };
  // A { won: place } job: won on the job's own map (place ids repeat across maps: ch2 and ch3 both have q7), now or in
  // st.past. A job with no known map: won on any map, as before.
  RPG.jobWon = function (D, st, jid) {
    var p = D.jobs[jid].need.won, T = RPG.jobPlace ? RPG.jobPlace(D, jid) : null, past = st.past || {};
    if (T && T.place === p) return !!(T.map === st.map.id ? st.map.won[p] : past[T.map] && past[T.map].won[p]);
    return !!(st.map.won[p] || RPG.keys(past).some(function (m) { return past[m].won[p]; }));
  };
  RPG.jobState = function (D, st, jid) {
    var j = st.jobs[jid];
    if (j === 'done') return 'done';
    if (!j) return 'open';
    return RPG.jobMet(D, st, jid) ? 'ready' : 'taken';
  };
  RPG.jobTake = function (D, st, jid) { if (!st.jobs[jid]) st.jobs[jid] = 'taken'; };
  RPG.jobTurnIn = function (D, st, jid) {
    if (RPG.jobState(D, st, jid) !== 'ready') return null;
    st.jobs[jid] = 'done';
    var R = D.jobs[jid].reward, got = RPG.takeLoot(D, st, R);
    got.ups = R.exp ? RPG.addExp(D, st, R.exp) : [];
    got.exp = R.exp || 0;
    (R.book || []).forEach(function (c) { st.book[c] = true; });
    got.scene = D.jobs[jid].scene || null;   // a scene the ui plays after the turn-in
    return got;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
