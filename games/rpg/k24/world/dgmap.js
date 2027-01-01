// Pip Knights24 dungeon maps (RPG-RULES 4, 2027-01-01): the pure rules for walking a dungeon's room graph
// (dg-rooms.js shape). Node-testable, no DOM. The screen (ui/dungeon.js) draws k24DgView and calls these.
// Save part: st.dg[id] = { at, seen: { room: true }, won: { 'room.foe': true }, chest: { key: true }, keys: { id: true },
//   levers: { id: true }, boss: bool }. Old saves (room list, 2026) had { won: { '0.r1': true }, chest: { k1: true }, boss }:
//   k24DgState moves them over by foe id and by each chest's `was` key; boss: true stays beaten; no `at` = map.start.
// Moving: only through an open door from the room you are in (a lock needs its key, a lever door its lever, a secret
// door shows once its lever is pulled). In a room with live foes you may only step back to rooms you have seen.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  function M(D, id) { return D.dungeons[id].map; }
  function lever(M0, lid) { var L = M0.levers[lid]; return typeof L === 'string' ? { text: L } : (L || { text: '' }); }

  RPG.k24DgState = function (st, id, D) {
    st.dg = st.dg || {};
    var S = st.dg[id] = st.dg[id] || {}, G = D || RPG.k24D, Mp = G && G.dungeons[id] && G.dungeons[id].map;
    S.won = S.won || {}; S.chest = S.chest || {}; S.keys = S.keys || {}; S.levers = S.levers || {}; S.seen = S.seen || {}; S.boss = !!S.boss;
    if (!Mp) return S;
    Object.keys(S.won).forEach(function (k) {   // old '0.r1' -> 'mouth.r1' (foe ids are unique in a dungeon)
      var m = /^\d+\.(.+)$/.exec(k); if (!m) return;
      var v = S.won[k]; delete S.won[k];
      Object.keys(Mp.rooms).forEach(function (r) { if ((Mp.rooms[r].foes || []).some(function (f) { return f.id === m[1]; })) { S.won[r + '.' + m[1]] = v; S.seen[r] = true; } });
    });
    Object.keys(S.chest).forEach(function (k) {   // old 'k1' -> every chest that was k1
      if (!/^k\d+$/.test(k)) return;
      var v = S.chest[k]; delete S.chest[k];
      Object.keys(Mp.rooms).forEach(function (r) { var C = Mp.rooms[r].chests || {}; Object.keys(C).forEach(function (c) { if (C[c].was === k && v) S.chest[c] = true; }); });
    });
    if (!S.at || !Mp.rooms[S.at]) S.at = Mp.start;
    S.seen[Mp.start] = true; S.seen[S.at] = true;
    return S;
  };

  // the live foes of a room: [{ key, id, group }]
  function foesLeft(Mp, S, r) {
    return (Mp.rooms[r].foes || []).filter(function (f) { return !S.won[r + '.' + f.id]; }).map(function (f) { return { key: r + '.' + f.id, id: f.id, group: f.group }; });
  }
  // a door's state: { a, b, open, hidden, lock: 'key' | 'lever' | null, why }
  function door(Mp, S, d) {
    var o = d[2] || {}, out = { a: d[0], b: d[1], open: true, hidden: false, lock: null, why: '' };
    if (o.secret && !S.levers[o.secret]) { out.open = false; out.hidden = true; out.why = 'hidden'; }
    if (o.lock && !S.keys[o.lock]) { out.open = false; out.lock = 'key'; out.why = 'Locked. It needs the ' + (Mp.keys[o.lock] || 'key') + '.'; }
    if (o.lever && !S.levers[o.lever]) { out.open = false; out.lock = 'lever'; out.why = 'Shut fast. Something in another room opens it.'; }
    return out;
  }
  function links(Mp, S, r) {
    return Mp.doors.filter(function (d) { return d[0] === r || d[1] === r; }).map(function (d) { var x = door(Mp, S, d); x.to = d[0] === r ? d[1] : d[0]; return x; });
  }
  // a lever that can be used now: not pulled, and in a set, every lower one pulled
  function leverNext(Mp, S, lid) {
    var L = lever(Mp, lid);
    if (S.levers[lid]) return false;
    if (!L.set) return true;
    return Object.keys(Mp.levers).every(function (o) { var X = lever(Mp, o); return X.set !== L.set || !(X.order < L.order) || S.levers[o]; });
  }
  // what is left to take in a room: [{ what, label, kind }]
  function things(Mp, S, r) {
    var R = Mp.rooms[r], out = [];
    Object.keys(R.chests || {}).forEach(function (c) { if (!S.chest[c]) out.push({ what: 'chest:' + c, kind: 'chest', secret: !!R.chests[c].secret, label: R.chests[c].secret ? 'Search the cracked wall' : 'Open the chest' }); });
    if (R.key && !S.keys[R.key]) out.push({ what: 'key', kind: 'key', label: 'Take the ' + (Mp.keys[R.key] || 'key') });
    if (R.lever && !S.levers[R.lever]) out.push({ what: 'lever', kind: 'lever', label: lever(Mp, R.lever).verb || 'Pull the lever', ready: leverNext(Mp, S, R.lever) });
    return out;
  }

  // k24DgView(D, st, id) -> { at, here, rooms: [...], doors: [...], bossDone }
  RPG.k24DgView = function (D, st, id) {
    var Mp = M(D, id), S = RPG.k24DgState(st, id, D), here = S.at, hot = foesLeft(Mp, S, here).length > 0;
    var ln = {}; links(Mp, S, here).forEach(function (x) { ln[x.to] = x; });
    var hidden = {};
    Mp.doors.forEach(function (d) { if (d[2] && d[2].secret) { var x = door(Mp, S, d); [d[0], d[1]].forEach(function (r) { if (Mp.rooms[r].kind === 'secret' && x.hidden && !S.seen[r]) hidden[r] = true; }); } });
    var rooms = Object.keys(Mp.rooms).map(function (r) {
      var R = Mp.rooms[r], L = ln[r], fl = foesLeft(Mp, S, r);
      var v = { id: r, name: R.name, at: R.at, kind: R.kind, seen: !!S.seen[r], here: r === here, hidden: !!hidden[r], linked: !!(L && !L.hidden),
        open: !!(L && L.open && (!hot || S.seen[r])), locked: L && !L.hidden && !L.open ? { why: L.why, lock: L.lock } : null,
        foesLeft: fl.length, stuff: things(Mp, S, r).length, boss: !!(R.boss && !S.boss), camp: !!R.camp };
      if (L && L.open && hot && !S.seen[r]) v.locked = { why: 'Foes block the way. Win the fight or step back.', lock: 'foes' };
      return v;
    });
    var doors = Mp.doors.map(function (d) { return door(Mp, S, d); }).filter(function (x) { return !x.hidden; });
    var R = Mp.rooms[here];
    return { at: here, rooms: rooms, doors: doors, bossDone: S.boss,
      here: { id: here, name: R.name, kind: R.kind, foes: foesLeft(Mp, S, here), things: hot ? [] : things(Mp, S, here), camp: !!R.camp && !hot,
        boss: R.boss ? { group: R.boss.group, scene: R.boss.scene, ready: !hot && !S.boss, done: S.boss } : null,
        ways: links(Mp, S, here).filter(function (x) { return !x.hidden; }).map(function (x) { var T = Mp.rooms[x.to]; return { to: x.to, name: T.name, dir: dir(R.at, T.at), open: x.open && (!hot || !!S.seen[x.to]), seen: !!S.seen[x.to], why: !x.open ? x.why : hot && !S.seen[x.to] ? 'Foes block the way.' : '' }; }) } };
  };
  function dir(a, b) { return b[1] < a[1] ? 'north' : b[1] > a[1] ? 'south' : b[0] > a[0] ? 'east' : 'west'; }

  // k24DgMove(D, st, id, to) -> { ok, why }
  RPG.k24DgMove = function (D, st, id, to) {
    var Mp = M(D, id), S = RPG.k24DgState(st, id, D);
    if (!Mp.rooms[to]) return { ok: false, why: 'No such room.' };
    var L = links(Mp, S, S.at).filter(function (x) { return x.to === to && !x.hidden; })[0];
    if (!L) return { ok: false, why: 'No door leads there from here.' };
    if (!L.open) return { ok: false, why: L.why };
    if (foesLeft(Mp, S, S.at).length && !S.seen[to]) return { ok: false, why: 'Foes block the way. Win the fight or step back.' };
    S.at = to; S.seen[to] = true;
    return { ok: true, why: '' };
  };

  // k24DgTake(D, st, id, what) -> { ok, why, text, items, gold, mats }: 'chest:<key>', 'key' or 'lever' in the room you are in
  RPG.k24DgTake = function (D, st, id, what) {
    var Mp = M(D, id), S = RPG.k24DgState(st, id, D), R = Mp.rooms[S.at];
    if (foesLeft(Mp, S, S.at).length) return { ok: false, why: 'Win the fight first.' };
    if (what.indexOf('chest:') === 0) {
      var c = what.slice(6), C = (R.chests || {})[c];
      if (!C) return { ok: false, why: 'No chest here.' };
      if (S.chest[c]) return { ok: false, why: 'Already taken.' };
      S.chest[c] = true;
      (C.items || []).forEach(function (i) { RPG.k24BagAdd(st, i, 1); });
      Object.keys(C.mats || {}).forEach(function (m) { RPG.k24BagAdd(st, m, C.mats[m]); });
      st.gold = (st.gold || 0) + (C.gold || 0);
      return { ok: true, items: C.items || [], gold: C.gold || 0, mats: C.mats || {}, text: '' };
    }
    if (what === 'key') {
      if (!R.key || S.keys[R.key]) return { ok: false, why: 'No key here.' };
      S.keys[R.key] = true;
      return { ok: true, text: 'You take the ' + (Mp.keys[R.key] || 'key') + '.' };
    }
    if (what === 'lever') {
      if (!R.lever || S.levers[R.lever]) return { ok: false, why: 'Nothing to pull here.' };
      var L = lever(Mp, R.lever);
      if (!leverNext(Mp, S, R.lever)) {   // a valve out of order: every valve of the set goes back
        Object.keys(Mp.levers).forEach(function (o) { if (lever(Mp, o).set === L.set) delete S.levers[o]; });
        return { ok: false, why: L.wrong || 'It will not move yet.', reset: true };
      }
      S.levers[R.lever] = true;
      return { ok: true, text: L.text };
    }
    return { ok: false, why: 'Nothing to take.' };
  };
  RPG.k24DgWin = function (D, st, id, foeKey) { RPG.k24DgState(st, id, D).won[foeKey] = true; };
  RPG.k24DgBossRoom = function (D, id) { var Mp = M(D, id); return Object.keys(Mp.rooms).filter(function (r) { return Mp.rooms[r].boss; }).map(function (r) { return Mp.rooms[r]; })[0]; };
  RPG.k24DgBossWin = function (D, st, id) {
    var R = RPG.k24DgBossRoom(D, id), S = RPG.k24DgState(st, id, D);
    S.boss = true; st.flags = st.flags || {};
    [].concat((R.boss && R.boss.sets) || []).forEach(function (f) { if (f) st.flags[f] = true; });
  };
  RPG.k24DgCampKey = function (id, room) { return RPG.k24CampKey('dg:' + id, room); };
  // every walking foe in room order: [{ room, id, group, key }] (the sim's EXP walk)
  RPG.k24DgFoes = function (D, id) {
    var Mp = M(D, id), out = [];
    Object.keys(Mp.rooms).forEach(function (r) { (Mp.rooms[r].foes || []).forEach(function (f) { out.push({ room: r, id: f.id, group: f.group, key: r + '.' + f.id }); }); });
    return out;
  };
  // every chest in room order (check and tests)
  RPG.k24DgChests = function (D, id) {
    var Mp = M(D, id), out = [];
    Object.keys(Mp.rooms).forEach(function (r) { var C = Mp.rooms[r].chests || {}; Object.keys(C).forEach(function (c) { out.push(Object.assign({ room: r, key: c }, C[c])); }); });
    return out;
  };

  // k24DgPlan(D, st, id) -> the next step a main-path player takes: { fight: key, group } | { take: what } |
  //   { boss: true } | { move: room } | { done: true } | null (stuck). Used by the scripted player and the tests.
  RPG.k24DgPlan = function (D, st, id) {
    var Mp = M(D, id), S = RPG.k24DgState(st, id, D), here = S.at;
    var fl = foesLeft(Mp, S, here);
    if (fl.length) return { fight: fl[0].key, group: fl[0].group };
    if (S.boss) return { done: true };
    var want = function (r) { return things(Mp, S, r).filter(function (t) { return t.kind !== 'lever' || t.ready; }); };
    var t = want(here)[0];
    if (t) return { take: t.what };
    if (Mp.rooms[here].boss) return { boss: true };
    // the nearest room with foes or things to take; the boss room only once nothing else is left
    var goal = path(Mp, S, here, function (r) { return foesLeft(Mp, S, r).length || want(r).length; }, true) ||
      path(Mp, S, here, function (r) { return Mp.rooms[r].boss && !S.boss; }, false);
    return goal ? { move: goal } : null;
  };
  // the first step from `from` toward the nearest room where ok(room); skipBoss: never walk into the boss room
  function path(Mp, S, from, ok, skipBoss) {
    var prev = {}, q = [from], goal = null; prev[from] = from;
    while (q.length && !goal) {
      var r = q.shift();
      links(Mp, S, r).forEach(function (x) {
        if (goal || !x.open || prev[x.to] != null || (skipBoss && Mp.rooms[x.to].boss)) return;
        prev[x.to] = r;
        if (ok(x.to)) goal = x.to; else q.push(x.to);
      });
    }
    if (!goal) return null;
    while (prev[goal] !== from) goal = prev[goal];
    return goal;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
