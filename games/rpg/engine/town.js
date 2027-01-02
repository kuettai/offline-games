// RPG engine part 12: walkable towns, the people in them, riddle jobs and route-map event choices.
// A town is a room like a dungeon's (engine/dungeon.js walks it; st.dg.town = true) with npcs instead of foes.
// Talking to an npc gives a talk script the ui plays: lines, then maybe a job offer, a riddle question, a turn-in,
// or a panel to open (shop, rest, the Job Board). An event is a scene with a fixed choice at its end.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.townEnter = function (D, st, id) { return RPG.dgEnter(D, st, id, true); };
  // Is this person here now? `when: { flag }` = only once that flag is set (someone who joins later, a rescue).
  // A person who left their post for a Show (engine/moves.js) is not here until the next inn rest.
  RPG.npcHere = function (st, npc) { return !(npc.when && npc.when.flag && !(st.flags || {})[npc.when.flag]) && !(st.gone && npc.who && st.gone[npc.who]); };
  // Is this job on offer yet? `opens: { flag }` = only once that flag is set.
  RPG.jobOpen = function (D, st, j) { var O = D.jobs[j].opens; return !(O && O.flag && !st.flags[O.flag]); };
  // A person who gives something once (`gives: { book, items, gold, flags }`) after their lines: give it now and
  // return it, or null (nothing to give, or given before). The gift is kept by the person's id.
  RPG.npcGift = function (D, st, npc) {
    var G = npc.gives, key = 'gift:' + npc.who;
    if (!G || st.flags[key]) return null;
    st.flags[key] = true;
    (G.book || []).forEach(function (c) { st.book[c] = true; });
    (G.flags || []).forEach(function (f) { st.flags[f] = true; });
    (G.items || []).forEach(function (it) { RPG.gain(D, st, it); });
    st.gold += G.gold || 0;
    return G;
  };
  RPG.inTown = function (st) { return !!(st.dg && st.dg.town); };
  // The jobs this town's Job Board lists: those whose client is a person in this town (all jobs outside a town).
  RPG.townJobs = function (D, st) {
    if (!RPG.inTown(st)) return RPG.keys(D.jobs).filter(function (j) { return RPG.jobOpen(D, st, j); });
    var mine = {};
    D.towns[st.dg.id].rooms.forEach(function (R) { RPG.keys(R.npcs).forEach(function (n) { if (R.npcs[n].job) mine[R.npcs[n].job] = 1; }); });
    return RPG.keys(D.jobs).filter(function (j) { return mine[j] && RPG.jobOpen(D, st, j); });
  };
  // Every person in a town, all rooms: { npcKey: npc } plus each one's room number in `room`.
  RPG.townPeople = function (D, town) {
    var out = {};
    D.towns[town].rooms.forEach(function (R, ri) { RPG.keys(R.npcs).forEach(function (n) { out[n] = Object.assign({ room: ri }, R.npcs[n]); }); });
    return out;
  };
  RPG.personName = function (D, id) { var p = (D.people && D.people[id]) || D.heroes[id]; return p ? p.name : ''; };

  // What talking to an npc does now. Returns { who, lines: [text], offer, ask: { i, q, opts }, turnIn, then }.
  // offer: a job id to take; turnIn: a job id that is ready; then: 'shop' | 'rest' | 'jobs' | 'travel' (the Skiff, engine/travel.js) | null.
  RPG.npcTalk = function (D, st, npc) {
    var out = { who: npc.who, lines: (npc.lines || []).slice(), offer: null, ask: null, turnIn: null, then: npc.does || null };
    if (!npc.job) return out;
    var j = npc.job, J = D.jobs[j], s = RPG.jobState(D, st, j);
    out.then = null;
    if (s === 'open') { out.lines = out.lines.concat(J.text); out.offer = j; }
    else if (s === 'taken') {
      if (J.need.asks) { out.lines = [J.wait || 'Ready for my questions?']; out.ask = RPG.jobQuestion(D, st, j); }
      else out.lines = [J.wait || J.text];
    } else if (s === 'ready') { out.lines = [J.thanks]; out.turnIn = j; }
    else out.lines = [J.after || J.thanks];
    return out;
  };
  // A riddle job's next question: { job, i, q, opts } (i counts from 0), or null when all are answered.
  RPG.jobQuestion = function (D, st, j) {
    var A = D.jobs[j].need.asks, i = st.flags['ask:' + j] || 0;
    if (!A || i >= A.length) return null;
    return { job: j, i: i, q: A[i].q, opts: A[i].opts.slice() };
  };
  // Answer the current question. 'right' (more to go), 'done' (all right: the job is ready) or 'wrong'
  // (back to the first question; nothing is lost, ask again any time).
  RPG.jobAnswer = function (D, st, j, pick) {
    var A = D.jobs[j].need.asks, i = st.flags['ask:' + j] || 0;
    if (!A || i >= A.length) return 'done';
    if (A[i].right !== pick) { st.flags['ask:' + j] = 0; return 'wrong'; }
    st.flags['ask:' + j] = i + 1;
    if (i + 1 >= A.length) { st.flags['asks:' + j] = true; return 'done'; }
    return 'right';
  };

  // ---- route-map events ----
  // Pick choice i of an event scene: pay its cost (cost.hp: % of max HP, never below 1), get its gives.
  // Marks the scene seen. Returns { say, got: { gold, items, exp, ups }, lost: pct } or null (no such choice / seen).
  RPG.sceneChoose = function (D, st, id, i) {
    var sc = D.scenes[id], C = sc && sc.choice && sc.choice[i];
    if (!C || st.seen[id]) return null;
    if (C.gives || C.cost) st.seen[id] = true;   // a free 'go round' leaves the event to play again
    st.flags['chose:' + id] = i + 1;
    var lost = C.cost && C.cost.hp || 0;
    if (lost) st.party.forEach(function (h) {
      var x = st.heroes[h];
      if (!x.down) x.hp = Math.max(1, x.hp - Math.round(RPG.heroStats(D, st, h).hp * lost / 100));
    });
    var g = C.gives || {}, got = RPG.takeLoot(D, st, { items: g.items, gold: g.gold });
    (g.flags || []).forEach(function (f) { st.flags[f] = true; });
    (g.book || []).forEach(function (c) { st.book[c] = true; });
    got.exp = g.exp || 0;
    got.ups = g.exp ? RPG.addExp(D, st, g.exp) : [];
    return { say: C.say || '', got: got, lost: lost };
  };
  // Event and town data rules (RPG.check calls this). Returns bad paths.
  RPG.checkTowns = function (D) {
    var bad = [];
    function need(tab, id, where) { if (id != null && !(D[tab] && D[tab][id])) bad.push(where + ": no " + tab + " '" + id + "'"); }
    function loot(L, w) { (L && L.items || []).forEach(function (it, k) { need(D.items[it] ? 'items' : 'gear', it, w + '.items.' + k); }); }
    RPG.keys(D.towns).forEach(function (t) {
      D.towns[t].rooms.forEach(function (R, ri) {
        var w = 'towns.' + t + '.rooms.' + ri;
        if (R.foes && R.foes.length) bad.push(w + ': a town has no foes');
        RPG.keys(R.npcs).forEach(function (n) {
          var N = R.npcs[n];
          need('people', N.who, w + '.npcs.' + n + '.who');
          if (N.shop) need('shops', N.shop, w + '.npcs.' + n + '.shop');
          if (N.job) need('jobs', N.job, w + '.npcs.' + n + '.job');
          if (N.does && ['shop', 'rest', 'jobs', 'travel'].indexOf(N.does) < 0) bad.push(w + '.npcs.' + n + ": unknown does '" + N.does + "'");
          if (N.does === 'shop' && !N.shop) bad.push(w + '.npcs.' + n + ': a shop npc needs shop');
        });
        (R.doors || []).forEach(function (dr, i) { if (!D.towns[t].rooms[dr.to]) bad.push(w + '.doors.' + i + ': no room ' + dr.to); });
      });
    });
    RPG.keys(D.maps).forEach(function (m) {
      RPG.keys(D.maps[m].places).forEach(function (p) {
        var P = D.maps[m].places[p], w = 'maps.' + m + '.places.' + p;
        if (P.town) need('towns', P.town, w + '.town');
        if (P.kind === 'event' && !P.scene) bad.push(w + ': an event needs a scene');
      });
    });
    RPG.keys(D.scenes).forEach(function (s) {
      var sc = D.scenes[s], w = 'scenes.' + s;
      RPG.keys(sc.actors).forEach(function (a) { if (!D.heroes[a] && !(D.people && D.people[a])) bad.push(w + ".actors: no hero or person '" + a + "'"); });
      if (!sc.choice) return;
      if (!sc.choice.some(function (C) { return !C.cost; })) bad.push(w + '.choice: needs a choice that costs nothing');
      sc.choice.forEach(function (C, i) {
        loot(C.gives, w + '.choice.' + i + '.gives');
        var g = C.gives || {};
        if (C.cost && !(g.gold || g.exp || (g.items && g.items.length) || (g.flags && g.flags.length) || (g.book && g.book.length))) bad.push(w + '.choice.' + i + ': a cost with nothing given');
      });
    });
    RPG.keys(D.jobs).forEach(function (j) {
      var A = D.jobs[j].need.asks;
      (A || []).forEach(function (q, i) { if (!(q.opts && q.opts[q.right] != null)) bad.push('jobs.' + j + '.need.asks.' + i + ': bad right answer'); });
    });
    return bad;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
