// Pip Knights24 story logic (K3): recruit rules, seat hints, Clem's bell, Last Call, endings, bonds, kin, banter, scene ends.
// Pure and node-testable. Reads D (RPG.k24D) and the save st; writes st only in k24SceneEnd. Frozen: k24CanJoin,
// k24SeatHint, k24SeatCount, k24BondsLit (CONTRACT.md sec 5). Everything else here is added (sec 2.8).
// Night: opts.night (true/false) wins; else opts.date with RPG.k24IsNight (K4); else not night.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var BASE_ROOMS = ['roundoak', 'inn', 'market', 'storeroom'];   // built with the castle (15.12), no seat needed
  var COURTYARD = { board: 'b_ringmoot', stop: 'courtyard' };    // Last Call: every open seat waits here (DESIGN 3.2)
  var flags = function (st) { return st.flags || {}; };
  var isNight = function (opts) {
    if (opts && typeof opts.night === 'boolean') return opts.night;
    if (opts && opts.date && RPG.k24IsNight) return !!RPG.k24IsNight(opts.date);
    return false;
  };
  var entry = function (D, id) { return (D.seats && D.seats[id]) || (D.guests && D.guests[id]) || null; };
  var lit = function (D, st, id) { return D.seats[id] ? !!(st.seats && st.seats[id]) : !!flags(st)['joined_' + id]; };

  RPG.k24SeatCount = function (st) { return Object.keys(st.seats || {}).filter(function (k) { return st.seats[k]; }).length; };

  // A chapter is open once the flag before it is set (chapters[ch].open, else the previous chapter's end flag).
  RPG.k24ChapterOpen = function (D, st, ch) {
    var C = D.chapters[ch];
    if (!C) return false;
    if (C.open) return !!flags(st)[C.open];
    var list = RPG.k24Ids.chapters, i = list.indexOf(ch);
    if (i <= 0) return true;
    var prev = D.chapters[list[i - 1]];
    return !!(prev && flags(st)[prev.end]);
  };

  // Does the save meet a join need? -> { ok, why } (why: '' | 'flag' | 'seats' | 'item' | 'gold' | 'duel' | 'job' | 'hero' | 'night')
  RPG.k24NeedMet = function (D, st, need, opts) {
    var F = flags(st), n = need || {};
    if (n.flag && !F[n.flag]) return { ok: false, why: 'flag', need: n.flag };
    if (n.flags && !n.flags.every(function (f) { return F[f]; })) return { ok: false, why: 'flag', need: n.flags };
    if (n.seats && RPG.k24SeatCount(st) < n.seats) return { ok: false, why: 'seats', need: n.seats };
    if (n.item && !((st.bag || {})[n.item] > 0)) return { ok: false, why: 'item', need: n.item };
    if (n.gold && !((st.gold || 0) >= n.gold || F['paid_' + n.gold])) return { ok: false, why: 'gold', need: n.gold };
    if (n.duel && !F[n.duel]) return { ok: false, why: 'duel', need: n.duel };
    if (n.job && !((st.jobs || {})[n.job] === 'done' || F['job_' + n.job])) return { ok: false, why: 'job', need: n.job };
    if (n.hero && (st.party || []).indexOf(n.hero) < 0) return { ok: false, why: 'hero', need: n.hero };
    if (n.night && !isNight(opts)) return { ok: false, why: 'night', need: true };
    return { ok: true, why: '' };
  };

  // Where a seat stands now: { state, board, stop, hint: [3], need }.
  // state: 'seated' | 'closed' (its chapter is not open) | 'open' | 'late' (missed; waits later) | 'later' (missed, the late
  // chapter not open yet) | 'moved' (its town fell) | 'lastcall' (ch9: waits in the Ringmoot courtyard).
  RPG.k24SeatWhere = function (D, st, id) {
    var S = entry(D, id), F = flags(st);
    if (!S) return null;
    if (lit(D, st, id)) return { state: 'seated', board: null, stop: null, hint: [S.joined, S.joined, S.joined], need: null };
    if (D.seats[id] && F.c9_lastcall && S.lastcall) {
      var lc = S.lastcall.task || {}, need = lc.duel ? { duel: lc.duel } : lc.gift ? { item: lc.gift } : lc.gold ? { gold: lc.gold } : {};
      return { state: 'lastcall', board: COURTYARD.board, stop: COURTYARD.stop, need: need,
        hint: ['The bell rang. This seat came home.', 'Ringmoot.', 'The courtyard.'] };
    }
    if (S.late && F[S.late.after]) {
      var open = RPG.k24ChapterOpen(D, st, S.late.chapter);
      return { state: open ? 'late' : 'later', board: S.late.board, stop: S.late.stop, need: S.late.need || S.join,
        hint: open ? S.late.hint : [S.wait, S.wait, S.wait] };
    }
    if (!RPG.k24ChapterOpen(D, st, S.chapter)) return { state: 'closed', board: S.at.board, stop: S.at.stop, need: S.join, hint: [S.wait, S.wait, S.wait] };
    var moved = (S.moves || []).filter(function (m) { return F[m.after] || (RPG.k24PlaceGone && D.gone[m.gone] && RPG.k24PlaceGone(D, st, D.gone[m.gone].place)); });
    if (moved.length) { var m = moved[moved.length - 1]; return { state: 'moved', board: m.board, stop: m.stop, need: S.join, hint: m.hint, rumour: m.rumour }; }
    if (S.also && F[S.also.after]) return { state: 'open', board: S.at.board, stop: S.at.stop, need: S.join, hint: S.hint, also: S.also };
    return { state: 'open', board: S.at.board, stop: S.at.stop, need: S.join, hint: S.hint };
  };

  // k24CanJoin(D, st, seatId, opts) -> { ok, why }. why: 'seated' | 'closed' | 'later' | 'unknown' | a k24NeedMet why.
  RPG.k24CanJoin = function (D, st, id, opts) {
    var W = RPG.k24SeatWhere(D, st, id);
    if (!W) return { ok: false, why: 'unknown' };
    if (W.state === 'seated' || W.state === 'closed' || W.state === 'later') return { ok: false, why: W.state };
    var r = RPG.k24NeedMet(D, st, W.need, opts);
    return { ok: r.ok, why: r.why, need: r.need, board: W.board, stop: W.stop };
  };

  // k24SeatHint(D, st, seatId, layer: 0 vague (Seat Board) | 1 board (Clem's bell) | 2 stop (Wilda's Map Room)) -> text
  RPG.k24SeatHint = function (D, st, id, layer) {
    var W = RPG.k24SeatWhere(D, st, id);
    if (!W) return '';
    var h = W.hint || [];
    return h[Math.max(0, Math.min(2, layer || 0))] || h[0] || '';
  };

  // Clem's bell (DESIGN 3.3): open seats you can reach now, by board -> { n, boards: [{ board, n }] }. Guests not counted.
  RPG.k24SeatBell = function (D, st) {
    var by = {}, order = [];
    RPG.k24Ids.seats.forEach(function (id) {
      var W = RPG.k24SeatWhere(D, st, id);
      if (!W || ['open', 'late', 'moved', 'lastcall'].indexOf(W.state) < 0) return;
      if (!by[W.board]) { by[W.board] = 0; order.push(W.board); }
      by[W.board]++;
    });
    var boards = order.map(function (b) { return { board: b, n: by[b] }; });
    return { n: boards.reduce(function (s, b) { return s + b.n; }, 0), boards: boards };
  };

  // Last Call (ch9): every seat not lit, with its line and task -> [{ seat, line, task, ok }]
  RPG.k24LastCall = function (D, st, opts) {
    return RPG.k24Ids.seats.filter(function (id) { return !lit(D, st, id); }).map(function (id) {
      var S = D.seats[id], L = S.lastcall || { line: '', task: { talk: true } };
      return { seat: id, line: L.line, task: L.task, ok: RPG.k24CanJoin(D, st, id, opts).ok };
    });
  };

  // Which ending plays (DESIGN 8, 15.6): 'full' at 24 seats, else 'held' (with Back to Last Call).
  RPG.k24Ending = function (D, st) {
    var n = RPG.k24SeatCount(st);
    return { id: n >= 24 ? 'full' : 'held', scene: n >= 24 ? 'end_full' : 'end_held', seats: n, open: 24 - n };
  };

  // Castle stage 0-5 (DESIGN 4.2): story step AND seat count.
  RPG.k24CastleStage = function (D, st) {
    var F = flags(st), n = RPG.k24SeatCount(st), s = -1;
    [['c2_done', 0], ['c3_done', 5], ['c4_done', 10], ['c6_done', 18], ['c7_done', 20]].forEach(function (p, i) { if (s === i - 1 && F[p[0]] && n >= p[1]) s = i; });
    if (s === 4 && n >= 24) s = 5;
    return s;
  };
  // A room is built when its seat is lit (base rooms come with the castle, from ch2).
  RPG.k24RoomBuilt = function (D, st, room) {
    if (BASE_ROOMS.indexOf(room) >= 0) return !!flags(st).c2_done;
    return RPG.k24Ids.seats.some(function (id) { return D.seats[id].room === room && lit(D, st, id); }) ||
      Object.keys(D.guests || {}).some(function (id) { return D.guests[id].room === room && lit(D, st, id); });
  };
  RPG.k24RoomSeat = function (D, room) { return RPG.k24Ids.seats.filter(function (id) { return D.seats[id].room === room; })[0] || null; };

  // ---- bonds (Unites) ----
  RPG.k24BondsLit = function (D, st) { return Object.keys(D.bonds).filter(function (k) { return st.flags && st.flags['bond_' + k]; }); };
  var heroIn = function (D, st, h) { return h === 'aled' || lit(D, st, h); };
  // A bond event can play now (UNITE.md 2.2): all members recruited, room built, flag set, seat count, night when asked.
  RPG.k24BondReady = function (D, st, id, opts) {
    var B = D.bonds[id];
    if (!B || flags(st)['bond_' + id]) return false;
    if (!B.heroes.every(function (h) { return heroIn(D, st, h); })) return false;
    if (!RPG.k24RoomBuilt(D, st, B.room)) return false;
    if (B.flag && !flags(st)[B.flag]) return false;
    if (B.seats && RPG.k24SeatCount(st) < B.seats) return false;
    return !(B.night && !isNight(opts));
  };
  // Rooms with a "!" (a bond event or a pair scene waiting) -> [{ room, kind: 'bond' | 'pair', id, scene }]
  RPG.k24RoomEvents = function (D, st, opts) {
    var out = [];
    Object.keys(D.bonds).forEach(function (id) { if (RPG.k24BondReady(D, st, id, opts)) out.push({ room: D.bonds[id].room, kind: 'bond', id: id, scene: D.bonds[id].scene }); });
    Object.keys(D.pairs || {}).forEach(function (id) {
      var P = D.pairs[id];
      if (!P.scene || !P.room || (st.seen || {})[P.scene] || flags(st)['pair_' + id]) return;
      if (!heroIn(D, st, P.a) || !heroIn(D, st, P.b) || !RPG.k24RoomBuilt(D, st, P.room)) return;
      if (P.flag && !flags(st)[P.flag]) return;
      if (P.night && !isNight(opts)) return;
      out.push({ room: P.room, kind: 'pair', id: id, scene: P.scene });
    });
    return out;
  };

  // ---- kin on Odrec's side (cast hook): freed, not beaten, when their kin is there ----
  // k24Freed(D, st, foeId, members) -> kin hero id or null. members: the party (default st.party) or the facing army squad.
  RPG.k24Freed = function (D, st, foeId, members) {
    var P = D.people[foeId];
    if (P && P.alias) P = D.people[P.alias];
    if (!P || !P.kin) return null;
    var M = members || st.party || [];
    return M.indexOf(P.kin) >= 0 ? P.kin : null;
  };

  // ---- banter (cast pairs): lines for heroes standing together ----
  // k24Banter(D, st, heroes, when) -> [{ pair, lines: [{ who, line }] }] for pairs with both in `heroes`.
  // when: a cue word from the pair's `cues` (e.g. 'fight', 'lowhp', 'defend', 'steal', 'meal', 'build', 'brask') or none (any).
  RPG.k24Banter = function (D, st, heroes, when) {
    var H = heroes || st.party || [];
    return Object.keys(D.pairs || {}).filter(function (id) {
      var P = D.pairs[id];
      if (H.indexOf(P.a) < 0 || H.indexOf(P.b) < 0) return false;
      return !when || (P.cues || []).indexOf(when) >= 0;
    }).map(function (id) { return { pair: id, lines: D.pairs[id].banter }; });
  };
  // One banter pick, the same every time for the same save step (no randomness): index from the fight count.
  RPG.k24BanterPick = function (D, st, heroes, when, n) {
    var L = RPG.k24Banter(D, st, heroes, when);
    return L.length ? L[(n || 0) % L.length] : null;
  };

  // ---- jobs (story-owned, D.jobs) ----
  RPG.k24JobMet = function (D, st, jid) {
    var J = D.jobs && D.jobs[jid];
    if (!J) return false;
    var n = J.need || {}, bag = st.bag || {}, F = flags(st);
    if (n.items) return Object.keys(n.items).every(function (i) { return (bag[i] || 0) >= n.items[i]; });
    if (n.flags) return n.flags.every(function (f) { return F[f]; });
    return n.flag ? !!F[n.flag] : false;
  };

  // ---- scenes ----
  // k24SceneEnd(D, st, id) -> gives. Marks it seen; sets flags; lights seats and guests; bag items; gold; pays (gold < 0);
  // takes items (take: { id: n }). The ui then follows gives.then: { duel | battle | fight | scene | board | split | ending }.
  RPG.k24SceneEnd = function (D, st, id) {
    var sc = D.scenes[id], g = (sc && sc.gives) || {};
    st.seen = st.seen || {}; st.flags = st.flags || {}; st.seats = st.seats || {}; st.bag = st.bag || {};
    st.seen[id] = true;
    (g.flags || []).forEach(function (f) { st.flags[f] = true; });
    (g.seats || []).forEach(function (s) { if (D.seats[s]) st.seats[s] = true; else st.flags['joined_' + s] = true; });
    (g.items || []).forEach(function (i) { st.bag[i] = (st.bag[i] || 0) + 1; });
    Object.keys(g.take || {}).forEach(function (i) { st.bag[i] = Math.max(0, (st.bag[i] || 0) - g.take[i]); });
    if (g.gold) st.gold = Math.max(0, (st.gold || 0) + g.gold);
    return g;
  };
  // A scene may name an alt: { seat | hero | flag, scene }: play that scene instead when the seat is lit, the hero is in
  // the party, or the flag is set (kin lines, twins, a friend who is there). -> the scene id to play.
  RPG.k24ScenePick = function (D, st, id) {
    var sc = D.scenes[id], A = sc && sc.alt;
    if (!A) return id;
    var ok = A.seat ? lit(D, st, A.seat) : A.hero ? (st.party || []).indexOf(A.hero) >= 0 : A.flag ? !!flags(st)[A.flag] : false;
    return ok && D.scenes[A.scene] ? A.scene : id;
  };
  // Engine scene shape -> the contract's steps list ({ say, pose, text } ... then { set: flag }), for screens that want it.
  RPG.k24SceneSteps = function (sc) {
    var s = (sc.lines || []).map(function (l) { return { say: l.who, pose: l.pose || 'flat', text: l.text }; });
    ((sc.gives || {}).flags || []).forEach(function (f) { s.push({ set: f }); });
    return s;
  };
  // Every scene gets steps (CONTRACT.md sec 4: scenes[id] = { steps }), built from its lines once, after all story files.
  RPG.k24StorySteps = function (D) { Object.keys(D.scenes).forEach(function (k) { if (!D.scenes[k].steps) D.scenes[k].steps = RPG.k24SceneSteps(D.scenes[k]); }); };
  RPG.k24StorySteps(RPG.k24D);

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
