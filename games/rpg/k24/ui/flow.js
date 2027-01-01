// Pip Knights24 story flow (KI join): where a tap on a board stop goes, and what happens when a fight, a duel or a
// scene comes back. It wires K3's links (recruit, duelScenes, bossScenes) and K4's stops (scene, duel, sets, seat,
// job) to K6's screens. Pure: every function takes (D, st, ...) and returns a route { screen, args } or null.
// Board hook: K24UI.flow.stop() runs before the board's own action; K24UI.flow.back() runs when the board opens.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  var F = K24UI.flow = {};
  var CH = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'void', 'ch6', 'ch7', 'ch8', 'ch9'];
  var DONE = { ch1: 'c1_done', ch2: 'c2_done', ch3: 'c3_done', ch4: 'c4_done', ch5: 'c5_done', void: 'v_done', ch6: 'c6_done',
    ch7: 'c7_done', ch8: 'c8_done', ch9: 'c9_done' };
  F.CH = CH;

  function flags(st) { return (st.flags = st.flags || {}); }
  function seen(st) { return (st.seen = st.seen || {}); }
  function has(D, sid) { return !!(sid && D.scenes && D.scenes[sid]); }
  function sets(st, x) { [].concat(x || []).forEach(function (f) { if (f) flags(st)[f] = true; }); }
  function cut(scene, then, extra) { return { screen: 'cut', args: Object.assign({ scene: scene, then: then }, extra || {}) }; }
  function boardBack(id, extra) { return { screen: 'board', args: Object.assign({ board: id }, extra || {}) }; }
  // Does this scene route on by itself (gives.then)? Then the caller's `then` is only its fallback.
  function routes(D, sid) { var g = D.scenes[sid] && D.scenes[sid].gives; return !!(g && g.then); }

  // The chapter the save is in: the first one whose done flag is not set (the Void sits between ch5 and ch6).
  F.chapter = function (D, st) {
    var f = flags(st);
    for (var i = 0; i < CH.length; i++) if (!f[DONE[CH[i]]]) return CH[i];
    return 'ch9';
  };
  F.sync = function (D, st) { st.ch = F.chapter(D, st); return st.ch; };

  // Rest places (KI fix round 1): a rest (camp stop, inn, dungeon camp) remembers where it was; a lost fight goes back
  // there with the party healed, as the end card says ("Back to the last Inn. Nothing is lost.").
  F.rested = function (st) { st.lastRest = { board: (st.at || {}).board || 'b_lowferry', stop: (st.at || {}).stop || null, dungeon: st.inDungeon || null }; };
  F.lose = function (D, st) {
    var P = RPG(), L = st.lastRest || { board: (st.at || {}).board || 'b_lowferry', stop: null };
    if (!D.boards[L.board]) L = { board: 'b_lowferry', stop: null };
    Object.keys(st.heroes).forEach(function (h) { st.heroes[h].hp = P.k24HeroStats(D, st, h).hp; st.heroes[h].down = false; });
    st.inDungeon = null;
    st.at = { board: L.board, stop: L.stop && D.boards[L.board].stops[L.stop] ? L.stop : null };
    if (st.at.stop) P.k24EnterBoard(D, st, L.board, st.at.stop);
    if (L.dungeon && D.dungeons[L.dungeon]) {
      st.inDungeon = L.dungeon;
      var bk = { screen: 'board', args: { board: st.at.board, stop: st.at.stop } };
      if (K24UI.screens && K24UI.screens.walk) return { screen: 'walk', args: { at: 'dg:' + L.dungeon, back: bk, lost: true } };   // 15.22 walk maps
      return { screen: 'dungeon', args: { dungeon: L.dungeon, back: bk, lost: true } };
    }
    return { screen: 'board', args: { board: st.at.board, stop: st.at.stop, lost: true } };
  };
  // Where a new party member stands (KI fix round 1): front-row heroes (data row 'front') first; a Short hero whose data
  // row is 'back' (Hedda, Tansy) also stands in front while there is room, since Short weapons need the front row, and
  // steps back when a front-row hero needs the place; Long reach and the rest stand in the back.
  F.place = function (D, st, who) {
    var P = RPG(), Fm = st.formation = st.formation || { front: [], back: [] }, H = D.heroes[who] || {}, n = P.k24Tune.frontSize;
    var flex = function (h) { var X = D.heroes[h] || {}; return X.reach === 'S' && X.row === 'back'; };
    if (H.row === 'front') {
      if (Fm.front.length >= n) { var f = Fm.front.filter(flex).pop(); if (f) { Fm.front.splice(Fm.front.indexOf(f), 1); Fm.back.push(f); } }
      if (Fm.front.length < n) Fm.front.push(who); else Fm.back.push(who);
    } else if (flex(who) && Fm.front.length < n) Fm.front.push(who);
    else Fm.back.push(who);
  };
  // Is the party able to fight? (no fight starts with every hero at 0 HP)
  F.canFight = function (D, st) { return (st.party || []).some(function (h) { return st.heroes[h] && st.heroes[h].hp > 0; }); };

  // Seat a recruit (or a guest): the seat lights, a fighter joins the bench at the party's level.
  F.join = function (D, st, who) {
    var P = RPG();
    if (!who) return;
    // a job's client: the job is done now (K3 D.jobs: reward, take)
    var jid = D.seats[who] && D.seats[who].join && D.seats[who].join.job, J = jid && D.jobs && D.jobs[jid];
    if (J && !flags(st)['job_' + jid]) {
      flags(st)['job_' + jid] = true; st.jobs = st.jobs || {}; st.jobs[jid] = 'done';
      Object.keys(J.take || {}).forEach(function (i) { st.bag[i] = Math.max(0, (st.bag[i] || 0) - J.take[i]); });
      var R = J.reward || {}; st.gold = (st.gold || 0) + (R.gold || 0); (R.items || []).forEach(function (i) { P.k24BagAdd(st, i, 1); });
    }
    if (D.seats[who]) st.seats[who] = true; else flags(st)['joined_' + who] = true;
    flags(st)['joined_' + who] = true;
    if (D.heroes[who] && !st.heroes[who]) {
      var lvs = (st.party || []).map(function (h) { return (st.heroes[h] || {}).lv || 1; });
      var lv = Math.max(1, Math.round(lvs.reduce(function (s, x) { return s + x; }, 0) / (lvs.length || 1)) - 1);
      var H = D.heroes[who], rec = { lv: lv, exp: 0, hp: 0, wlv: 0, gear: {}, runes: {} };
      if (H.rune) rec.runes.head = H.rune;
      st.heroes[who] = rec;
      rec.hp = P.k24HeroStats(D, st, who).hp;
      // a fighter fills an open party place (party of 5), else waits on the bench
      if ((st.party || []).length < P.k24Tune.partySize && P.k24Ids.fighters.indexOf(who) >= 0) {
        st.party.push(who);
        st.formation = st.formation || { front: [], back: [] };
        F.place(D, st, who);
        if (P.k24LineupApply) P.k24LineupApply(D, st);   // the player's saved order (engine/lineup.js; none = no change)
      }
    }
  };

  // Can this seat join now? k24CanJoin, or the only thing missing is a flag that its own join scene sets (Ewan's
  // c2_ewan is set by ch2_gate, the scene that seats him).
  F.canRecruit = function (D, st, who) {
    var P = RPG(), j = P.k24CanJoin(D, st, who);
    if (j.ok) return true;
    if (j.why === 'job') return !!(P.k24JobMet && P.k24JobMet(D, st, j.need));
    if (j.why !== 'flag' || !j.need) return false;
    var s = F.recruitScene(D, st, who), g = s && D.scenes[s].gives;
    return !!(g && (g.flags || []).indexOf(j.need) >= 0);
  };
  // After a scene's gives are applied (k24SceneEnd): every seat it gives joins for real (a fighter gets a hero record
  // and a party place), plus the recruit the caller named. Then the chapter follows the flags.
  F.afterScene = function (D, st, sid, who) {
    var g = (D.scenes[sid] && D.scenes[sid].gives) || {};
    (g.seats || []).concat(who ? [who] : []).forEach(function (s) { F.join(D, st, s); });
    F.sync(D, st);
  };
  // Which K3 join scene plays for a seat now (its late, moved or Last Call scene when that is where it waits).
  F.recruitScene = function (D, st, who) {
    var P = RPG(), R = (D.recruit || {})[who] || {}, W = P.k24SeatWhere ? P.k24SeatWhere(D, st, who) : null, s = R.scene;
    if (W && W.state === 'late' && R.late) s = R.lateWon || R.late;
    if (W && W.state === 'moved' && R.moved) s = R.moved;
    if (W && W.state === 'lastcall' && R.lastcall) s = R.lastcall;
    return has(D, s) ? s : null;
  };

  // A tap on stop sid of board id (V = k24StopView). Returns a route, a toast route { toast }, or null (board default).
  F.stop = function (D, st, id, sid, V, can) {
    var P = RPG(), f = flags(st), sn = seen(st), back = boardBack(id);
    can = can || K24UI.has || function () { return true; };
    // 1. a duel not won yet: its before scene (once), then the duel; the board hears the result (duelAt)
    if (V.duel && !f[V.duel] && can('duel')) {
      var ds = (D.duelScenes || {})[V.duel] || {}, dback = boardBack(id, { duelAt: sid });
      var go = { screen: 'duel', args: { duel: V.duel, back: dback } };
      var W = V.seat && P.k24SeatWhere ? P.k24SeatWhere(D, st, V.seat) : null;
      var before = (W && W.state === 'late' && ds.late) || ds.before || V.scene;
      if (has(D, before) && !sn[before] && can('cut')) {
        var g = D.scenes[before].gives || {};
        return cut(before, g.then && g.then.duel ? dback : go);
      }
      return go;
    }
    // 2. a boss stop: its scene (the boss line), then the fight; the board hears the win (won)
    var Wd = P.k24World(st).won[id] || {}, grp = V.kind === 'boss' && !Wd[sid] ? P.k24StopGroup(D, st, id, sid, new Date()) : null;
    if (grp) {   // (a won boss stop has no group: it falls through to its recruit, if any)
      var fb = boardBack(id, { won: sid }), fight = { screen: 'fight5', args: { group: grp, boss: bossOf(D, grp) || true, back: fb } };
      return F.bossBefore(D, st, bossOf(D, grp), V.scene, fight, fb) || fight;
    }
    // 3. an event with a scene not seen yet: its flags set now, then the scene
    if (V.scene && has(D, V.scene) && !sn[V.scene] && ['event', 'npc', 'crypt', 'town', 'shrine', 'castle'].indexOf(V.kind) >= 0 && can('cut')) {
      if (!V.duel) sets(st, V.sets);
      var who = V.seat && !(st.seats[V.seat] || f['joined_' + V.seat]) && (D.recruit || {})[V.seat] && D.recruit[V.seat].scene === V.scene ? V.seat : null;
      return cut(V.scene, back, who ? { join: who } : null);
    }
    // 4. a recruit who can join now: their join scene, then they sit
    if (V.seat && !(st.seats[V.seat] || f['joined_' + V.seat])) {
      if (F.canRecruit(D, st, V.seat)) {
        var rs = F.recruitScene(D, st, V.seat);
        if (rs && !sn[rs] && can('cut')) return cut(rs, back, { join: V.seat });
        F.join(D, st, V.seat);
        return { toast: K24UI.who(V.seat) + ' joins the Round Oak!', save: true };
      }
      var R = (D.recruit || {})[V.seat] || {};
      if (R.ask && has(D, R.ask) && !sn[R.ask] && can('cut')) return cut(R.ask, back);
      return null;
    }
    // 5. a job spot: its flag, once
    if (V.kind === 'job' && V.sets && !f[[].concat(V.sets)[0]]) {
      sets(st, V.sets);
      var jobs = Object.keys(D.jobs || {}).filter(function (j) { return (D.jobs[j].need.flags || []).indexOf([].concat(V.sets)[0]) >= 0; });
      var J = jobs[0] && D.jobs[jobs[0]], n = J ? J.need.flags.filter(function (x) { return f[x]; }).length : 0;
      return { toast: (V.name || sid) + (J ? ': ' + n + ' of ' + J.need.flags.length + ' for ' + K24UI.who(J.client) + '.' : '.'), save: true, loot: V.loot || null };
    }
    if (V.kind === 'boss' && Wd[sid]) return { toast: (V.name || sid) + ': cleared.' };
    // 6. an army battle: the War Room, then the map; a win comes back to this board
    if (V.kind === 'army' && V.battle && can('armyPrep')) return F.army(D, st, V.battle, back);
    return null;
  };

  // The boss id in a foe group (K4 group.boss, else a foe that is a boss).
  function bossOf(D, grp) {
    var G = D.groups[grp]; if (!G) return null;
    if (G.boss && D.bosses[G.boss]) return G.boss;
    var b = (G.foes || []).filter(function (x) { return D.bosses[x.id]; })[0];
    return b ? b.id : null;
  }
  F.bossOf = bossOf;

  // Before a boss: K3's before scene (bossScenes, else the stop's own scene), once; it routes to the fight itself
  // (gives.then.boss) or falls through to `fight`. fb = where the fight comes back to.
  F.bossBefore = function (D, st, boss, stopScene, fight, fb) {
    var L = (D.bossScenes || {})[boss] || {}, s = has(D, L.before) ? L.before : stopScene;
    if (!has(D, s) || seen(st)[s] || !(K24UI.has ? K24UI.has('cut') : true)) return null;
    var g = D.scenes[s].gives || {};
    if (g.then && (g.then.boss === boss || (g.then.fight && !g.then.boss))) return cut(s, fb);
    return cut(s, fight);
  };
  // After a boss win: K3's after scene (or the freed scene when kin frees the foe).
  F.bossAfter = function (D, st, boss, then) {
    var P = RPG(), L = (D.bossScenes || {})[boss] || {}, s = L.after;
    if (L.freed && P.k24Freed && P.k24Freed(D, st, L.freed.foe)) s = L.freed.scene;
    if (has(D, s) && !seen(st)[s]) return cut(s, then);
    return null;
  };

  // The board opens with args from a fight / duel / scene that came back. Returns a route to go on to, or null.
  F.back = function (D, st, id, args) {
    var B = D.boards[id], f = flags(st), back = boardBack(id);
    if (args.result && args.result.over === 'lose') return F.lose(D, st);
    if (!F.canFight(D, st)) return F.lose(D, st);   // an old save left at 0 HP
    if (args.duel && args.duelAt != null) {
      var S = B.stops[args.duelAt] || {}, ds = (D.duelScenes || {})[args.duel] || {};
      if (args.result === 'win') {
        f[args.duel] = true; sets(st, S.sets);
        var wb = S.kind === 'boss' ? boardBack(id, { won: args.duelAt }) : back;
        if (has(D, ds.win) && !seen(st)[ds.win]) return cut(ds.win, wb, S.seat && D.recruit[S.seat] && D.recruit[S.seat].scene === ds.win ? { join: S.seat } : null);
      } else if (ds.either) {
        f[args.duel + '_lost'] = true; sets(st, S.sets);
        if (has(D, ds.lose) && !seen(st)[ds.lose]) return cut(ds.lose, back);
      }
      return null;
    }
    var C = D.chapters[F.sync(D, st)];
    if (C && C.start && has(D, C.start) && !seen(st)[C.start] && (!C.open || f[C.open])) return cut(C.start, back);
    if (args.won != null && args.result && args.result.over === 'win') {
      var V = B.stops[args.won] || {}, grp = V.group, boss = grp ? bossOf(D, grp) : null;
      sets(st, V.sets);
      if (boss) return F.bossAfter(D, st, boss, back);
    }
    return null;
  };

  // An army battle from a stop or a scene: War Room, then the map; the win (or a Back) returns to `then`.
  F.army = function (D, st, battle, then) {
    var go = function (r) {   // K2 sets these on a win too (k24ArmyEnd); set here so the story never waits on them
      if (r && r.result === 'win') { flags(st)['army_' + battle] = true; sets(st, D.army.battles[battle] && D.army.battles[battle].flag); }
      F.sync(D, st); K24UI.save();
      var w = r && r.result === 'win' && ((D.armyScenes || {})[battle] || {}).win;
      if (has(D, w) && !seen(st)[w]) K24UI.go('cut', { scene: w, then: then }); else K24UI.go(then.screen, then.args);
    };
    return { screen: 'armyPrep', args: { st: st, battle: battle, onBack: function () { K24UI.go(then.screen, then.args); },
      onMarch: function (prep) { K24UI.go('army', { st: st, battle: battle, prep: prep, onEnd: go }); } } };
  };

  // Where a scene's gives.then goes when the cut screen's own next() does not know it (battle, choice, split, ending,
  // a fight by group). Returns a route or null.
  F.sceneNext = function (D, st, g, then) {
    if (!g) return null;
    if (g.battle) return flags(st)['army_' + g.battle] ? then : F.army(D, st, g.battle, then);
    if (g.choice) return { screen: 'choice', args: { options: g.choice, then: then } };
    if (g.split) return then;   // shortcut: split legs play as one party in the preview; the Muster screen can split by hand
    if (g.ending) { var E = RPG().k24Ending(D, st); return has(D, E.scene) ? cut(E.scene, { screen: 'title', args: {} }) : { screen: 'title', args: {} }; }
    if (g.fight && D.groups[g.fight]) return { screen: 'fight5', args: { group: g.fight, back: then } };
    return null;
  };

  // The next stop a main-path player should go to (for the e2e / a hint): the first main stop not done on this board.
  F.todo = function (D, st, id) {
    var P = RPG(), B = D.boards[id], W = P.k24World(st);
    return Object.keys(B.stops).filter(function (s) {
      var S = B.stops[s];
      return S.main && !(W.won[id] && W.won[id][s]) && !(S.scene && seen(st)[S.scene]) && !(S.duel && flags(st)[S.duel]);
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
