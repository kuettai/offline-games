// Pip Climb stats recording (v1.27.0): the "Record stats" switch (off by default here; v1.154.0 dice-ui.js turns it on for a new player).
// Kept in localStorage (og.dice.rec.v1) only; nothing is ever sent anywhere. Export / Import move it by hand.
// Recording only READS the run: it never draws from the seeded dice, never writes to the run or its save,
// so a code plays the same with it on or off (tests/logic-dice.test.js proves it on a bot run).
//
// The UI calls: sync(store, s, ver) after each save (it sees new runs, fights, offers and the end),
// played(store, s, c) after a die is put on card c or spell c is cast, picked(store, i) after D.take(s, i)
// (-1: nothing taken), restarted(store, s, what) after a restart, quit(store, s) when a run is left for another.
(function (root) {
  'use strict';
  var KEY = 'og.dice.rec.v1', MAX_RUNS = 500, APP = 'pip-climb-stats', FEW = 5;

  function empty() { return { v: 1, on: false, player: '', runs: [], cur: null }; }
  function load(ls) {
    try {
      var o = JSON.parse(ls.getItem(KEY));
      if (o && o.v === 1 && Array.isArray(o.runs)) { o.on = !!o.on; o.player = typeof o.player === 'string' ? o.player : ''; return o; }
    } catch (e) { /* none or broken */ }
    return empty();
  }
  // A full localStorage: drop the oldest 50 runs and try again (quietly; gives up at none left).
  function save(ls, store) {
    for (var i = 0; i < 12; i++) {
      try { ls.setItem(KEY, JSON.stringify(store)); return true; } catch (e) {
        if (!store.runs.length) return false;
        store.runs.splice(0, 50);
      }
    }
    return false;
  }
  // A random id for each run (not the seeded dice: Math.random and crypto never touch them).
  function rid() {
    var c = root.crypto || (typeof globalThis !== 'undefined' && globalThis.crypto);
    if (c && c.getRandomValues) { var a = new Uint32Array(3); c.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0000000' + x.toString(16)).slice(-8); }).join(''); }
    return (Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2) + Date.now().toString(16)).slice(0, 24);
  }

  function runKey(s) { return s.code + '|' + (s.started || 0); }
  function fresh(s) { return s.phase === 'map' && s.floor === 1 && s.at < 0 && !s.rooms; }
  function cardKey(g) { return g.id + (g.up === 2 ? '++' : g.up ? '+' : ''); }
  // What an offer is, as one short key: card:<id>, up:<id>, art:<id>, or heart / meal / reroll / die / rest / train.
  function offerKey(o) { return o.t === 'gear' ? 'card:' + o.id : o.t === 'up' ? 'up:' + o.id : o.t === 'art' ? 'art:' + o.id : o.t; }
  function roomKind(s) { return s.phase === 'rest' ? 'camp' : s.phase === 'chest' ? 'chest' : (s.won && s.won.kind) || 'fight'; }

  // v1.29.0: Pips earned (DiceMeta, loaded after this file on the page) and the threats used (level 3; v1.89.0, was level 5).
  function meta() {
    if (root.DiceMeta) return root.DiceMeta;
    try { return typeof require === 'function' ? require('./dice-meta.js') : null; } catch (e) { return null; }
  }
  function thrOf(s) { var t = s && s.level === 3 && s.thrPick, o = {}; if (t) for (var k in t) o[k] = t[k]; return o; }
  function begin(store, s, ver, now) {
    store.cur = {
      id: rid(), player: store.player || '', date: new Date(now || Date.now()).toISOString(), ver: ver || '',
      code: s.code, rules: s.rules || 1, cls: s.cls || 'warrior', weapon: s.weapon, level: s.level || 0, daily: !!s.daily,
      end: null, floor: 1, room: 0, fights: 0, killer: null, hp: s.hp, maxHp: s.maxHp, gold: 0, deck: [], arts: [], restarts: 0, score: 0,
      pips: 0, threat: meta() ? meta().threatPts(s.thrPick) : 0, thr: thrOf(s),
      picks: [], fx: [], _: { key: runKey(s), fight: null, offer: null }
    };
    if (s.toff && s.toff.length) store.cur.toff = s.toff.slice();   // v1.168.0 the kinds of tree off
  }
  function sum(rec, s) {
    rec.floor = s.floor;
    rec.room = (s.path[s.floor - 1] || []).length;
    rec.hp = s.hp; rec.maxHp = s.maxHp; rec.gold = s.gold;
    rec.deck = s.gear.map(cardKey);
    rec.arts = (s.arts || []).slice();
    rec.restarts = s.restarts || 0;
  }
  function addPlays(to, from) { for (var k in from) to[k] = (to[k] || 0) + from[k]; }
  function openFight(rec, s) {
    var f = s.fight, kind = f.elite ? 'elite' : (s.path[s.floor - 1] || []).length === 6 ? 'boss' : 'fight';   // v1.40.0: the boss is always a floor's last room (v1.47.0: the 6th; its id differs per floor)
    rec.fights++;
    rec._.fight = { k: s.floor + ':' + s.at, foe: f.foe, kind: kind, f: s.floor, turn: f.turn, hp: s.hp, lost: 0, tl: 0, plays: {}, tp: {} };
  }
  // won: true, false, or null (left mid-fight).
  function closeFight(rec, s, won) {
    var o = rec._.fight;
    if (!o) return;
    o.lost += o.tl; addPlays(o.plays, o.tp);
    var turns = s && s.won && won ? s.won.turns : s && s.fight && s.fight.foe === o.foe ? s.fight.turn : o.turn;
    rec.fx.push({ foe: o.foe, kind: o.kind, f: o.f, turns: turns, lost: o.lost, won: won, plays: o.plays });
    if (won === false) rec.killer = o.foe;
    rec._.fight = null;
  }
  function finish(store, end, s) {
    var rec = store.cur;
    if (!rec) return;
    if (rec._.fight) closeFight(rec, s, end === 'won' ? true : end === 'lost' ? false : null);
    rec.end = end;
    if (s && s.over) rec.score = s.over.score || 0;
    if (s && s.deepWon) rec.deep = 1;   // foe dice round 2: the secret floor 4 won (the Deep mark)
    if (s && s.over) rec.pips = s.pipsGot != null ? s.pipsGot : meta() ? meta().pips(s) : 0;   // v1.29.0 (a quit run earns none)
    delete rec._;
    store.runs.push(rec);
    if (store.runs.length > MAX_RUNS) store.runs.splice(0, store.runs.length - MAX_RUNS);
    store.cur = null;
  }

  // Look at the run after a change. Returns true when the store changed (save it).
  function sync(store, s, ver, now) {
    if (!store.on || !s || s.tut) return false;
    if (store.cur && store.cur._.key !== runKey(s)) finish(store, 'quit', null);
    if (!store.cur) { if (!fresh(s) || s.phase === 'over') return false; begin(store, s, ver, now); }
    var rec = store.cur, o = rec._.fight;
    sum(rec, s);
    // Health lost counts every drop (hits, Blood Price); heals do not take it back.
    if (o) { if (s.hp < o.hp) o.tl += o.hp - s.hp; o.hp = s.hp; }
    if (o && (s.phase !== 'fight' || o.k !== s.floor + ':' + s.at)) closeFight(rec, s, !(s.phase === 'over' && !(s.over && s.over.won)));
    if (s.phase === 'fight' && !rec._.fight) openFight(rec, s);
    o = rec._.fight;
    if (o && s.fight.turn !== o.turn) { o.lost += o.tl; o.tl = 0; addPlays(o.plays, o.tp); o.tp = {}; o.turn = s.fight.turn; }
    if (['reward', 'path', 'chest', 'rest'].indexOf(s.phase) >= 0 && s.offer && s.offer.length) {
      var ok = s.floor + ':' + s.at + ':' + (s.phase === 'path' ? 'reward' : s.phase);   // v1.56.0: the path pick comes before the same reward
      if (!rec._.offer || rec._.offer.ok !== ok) rec._.offer = { ok: ok, at: roomKind(s), f: s.floor, o: s.offer.map(offerKey) };
    }
    if (s.phase === 'over') finish(store, s.over && s.over.won ? 'won' : 'lost', s);
    return true;
  }
  function played(store, s, c) {
    var o = store.cur && store.cur._.fight, g = s && s.gear && s.gear[c];
    if (!store.on || !o || !g) return false;
    o.tp[g.id] = (o.tp[g.id] || 0) + 1;
    return true;
  }
  function picked(store, i) {
    var rec = store.cur, of = rec && rec._.offer;
    if (!store.on || !of) return false;
    rec.picks.push({ f: of.f, at: of.at, o: of.o, k: i >= 0 && i < of.o.length ? of.o[i] : null });
    rec._.offer = null;
    return true;
  }
  // After D.restartTurn / D.restartFight: this turn's (or fight's) plays and health lost are undone.
  function restarted(store, s, what) {
    var o = store.cur && store.cur._.fight;
    if (!store.on || !o || !s.fight) return false;
    o.tp = {}; o.tl = 0; o.hp = s.hp; o.turn = s.fight.turn;
    if (what === 'fight') { o.plays = {}; o.lost = 0; }
    return true;
  }
  function quit(store, s) {
    if (!store.on || !store.cur || !s || store.cur._.key !== runKey(s)) return false;
    finish(store, 'quit', s);
    return true;
  }
  function setOn(store, on) { store.on = !!on; if (!on) store.cur = null; }

  // ---- export / import ----
  function exportObj(store, now) {
    return { app: APP, v: 1, exported: new Date(now || Date.now()).toISOString(), player: store.player || '', runs: store.runs };
  }
  function str(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  // v1.89.0 levels 0-3: an old level 4 or 5 run is a level 3 run (with its threat points).
  function lvFix(n) { return n === 4 || n === 5 ? 3 : n; }
  // A run from a file: only known fields, of the right kind (the file is someone else's text).
  function clean(r, player) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[\w-]{6,40}$/.test(r.id) || typeof r.code !== 'string') return null;
    var end = ['won', 'lost', 'quit'].indexOf(r.end) >= 0 ? r.end : null;
    if (!end) return null;
    var arr = function (a, f) { return Array.isArray(a) ? a.slice(0, 200).map(f) : []; };
    var plays = function (p) { var o = {}; if (p && typeof p === 'object') for (var k in p) if (/^\w{1,20}$/.test(k)) o[k] = num(p[k]); return o; };
    return Object.assign({
      id: r.id, player: str(r.player, 40) || player || '', date: str(r.date, 30), ver: str(r.ver, 20), code: str(r.code, 20),
      rules: num(r.rules) || 1, cls: str(r.cls, 20) || 'warrior', weapon: str(r.weapon, 20), level: lvFix(num(r.level)), daily: !!r.daily,
      end: end, floor: num(r.floor), room: num(r.room), fights: num(r.fights), killer: r.killer ? str(r.killer, 20) : null,
      hp: num(r.hp), maxHp: num(r.maxHp), gold: num(r.gold), deck: arr(r.deck, function (x) { return str(x, 24); }), arts: arr(r.arts, function (x) { return str(x, 20); }),
      restarts: num(r.restarts), score: num(r.score),
      pips: num(r.pips), threat: num(r.threat), thr: (function (t) { var o = {}; if (t && typeof t === 'object') for (var k in t) if (/^\w{1,12}$/.test(k)) o[k] = num(t[k]); return o; })(r.thr),
      picks: arr(r.picks, function (p) { p = p || {}; return { f: num(p.f), at: str(p.at, 10), o: arr(p.o, function (x) { return str(x, 30); }), k: p.k ? str(p.k, 30) : null }; }),
      fx: arr(r.fx, function (x) { x = x || {}; return { foe: str(x.foe, 20), kind: str(x.kind, 10), f: num(x.f), turns: num(x.turns), lost: num(x.lost), won: x.won === true ? true : x.won === false ? false : null, plays: plays(x.plays) }; })
    }, r.deep ? { deep: 1 } : {}, Array.isArray(r.toff) && r.toff.length ? { toff: r.toff.filter(function (x) { return x === 'common' || x === 'class' || x === 'sub'; }).slice(0, 3) } : {});
  }
  // Text (an export, or a bare list of runs) -> { runs, player } or null.
  function parse(text) {
    var o;
    try { o = JSON.parse(String(text || '')); } catch (e) { return null; }
    var list = Array.isArray(o) ? o : o && o.app === APP && Array.isArray(o.runs) ? o.runs : null;
    if (!list) return null;
    var player = o && !Array.isArray(o) ? str(o.player, 40) : '';
    return { player: player, runs: list.map(function (r) { return clean(r, player); }).filter(Boolean) };
  }
  // Adds runs not seen before (by id). Returns how many were added. Keeps the newest MAX_RUNS.
  function merge(store, runs) {
    var have = {}, n = 0;
    store.runs.forEach(function (r) { have[r.id] = 1; });
    runs.forEach(function (r) { if (!have[r.id]) { have[r.id] = 1; store.runs.push(r); n++; } });
    if (n) {
      store.runs.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      if (store.runs.length > MAX_RUNS) store.runs.splice(0, store.runs.length - MAX_RUNS);
    }
    return n;
  }

  // ---- tables ----
  var OTHER = { heart: '+5 health', meal: 'Hot meal', reroll: '+1 re-roll', die: 'One more die', rest: 'Sleep', train: 'Train' };
  function names(D) {
    return {
      item: function (k) {
        var p = k.split(':'), id = p[1];
        if (p[0] === 'card') return D && D.CARDS[id] ? D.CARDS[id].name : id;
        if (p[0] === 'up') return (D && D.CARDS[id] ? D.CARDS[id].name : id) + '+';
        if (p[0] === 'art') return D && D.ARTS[id] ? D.ARTS[id].name : id;
        return OTHER[k] || k;
      },
      cls: function (id) { return D ? D.cls(id).name : id; },
      weapon: function (id) { var w = D && D.weapon(id); return w && w.id === id ? w.name : id; },
      level: function (n) { return +n === 6 ? 'Zen' : 'Level ' + n; },
      foe: function (id) { return D && D.FOES[id] ? D.FOES[id].name : id; }
    };
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function group(runs, by, label) {
    var m = {}, out = [];
    runs.forEach(function (r) { var k = by(r); var g = m[k] || (m[k] = { key: k, label: label(k), runs: 0, won: 0, quit: 0, deep: 0 }); g.runs++; if (r.end === 'won') g.won++; if (r.deep) g.deep++; if (r.end === 'quit') g.quit++; });
    for (var k in m) { m[k].winPct = pct(m[k].won, m[k].runs); m[k].few = m[k].runs < FEW; out.push(m[k]); }
    return out.sort(function (a, b) { return b.runs - a.runs || (a.label < b.label ? -1 : 1); });
  }
  // runs: finished runs (any players). D: window.Dice or require('dice.js'), for names.
  function tables(runs, D) {
    var nm = names(D), items = {}, foes = {};
    runs.forEach(function (r) {
      var took = {};
      (r.picks || []).forEach(function (p) {
        var seen = {};
        p.o.forEach(function (k) {
          if (seen[k]) return;
          seen[k] = 1;
          var it = items[k] || (items[k] = { key: k, label: nm.item(k), kind: k.split(':')[0], offered: 0, picked: 0, runs: 0, won: 0 });
          it.offered++;
        });
        if (p.k && items[p.k]) { items[p.k].picked++; took[p.k] = 1; }
      });
      for (var k in took) { items[k].runs++; if (r.end === 'won') items[k].won++; }
      (r.fx || []).forEach(function (x) {
        var g = foes[x.foe + '|' + x.kind] || (foes[x.foe + '|' + x.kind] = { key: x.foe, kind: x.kind, label: nm.foe(x.foe) + (x.kind === 'elite' ? ' (elite)' : ''), fights: 0, lost: 0, turns: 0, deaths: 0 });
        g.fights++; g.lost += x.lost; g.turns += x.turns; if (x.won === false) g.deaths++;
      });
    });
    var list = [];
    for (var k in items) { var it = items[k]; it.pickPct = pct(it.picked, it.offered); it.winPct = pct(it.won, it.runs); it.few = it.offered < FEW; list.push(it); }
    list.sort(function (a, b) { return b.offered - a.offered || (a.label < b.label ? -1 : 1); });
    var fl = [];
    for (var f in foes) { var g = foes[f]; g.avgLost = Math.round(g.lost / g.fights * 10) / 10; g.avgTurns = Math.round(g.turns / g.fights * 10) / 10; g.few = g.fights < FEW; fl.push(g); }
    fl.sort(function (a, b) { return b.fights - a.fights; });
    var won = runs.filter(function (r) { return r.end === 'won'; }).length;
    return {
      runs: runs.length, won: won, winPct: pct(won, runs.length), deep: runs.filter(function (r) { return r.deep; }).length,
      byClass: group(runs, function (r) { return r.cls; }, nm.cls),
      byWeapon: group(runs, function (r) { return r.weapon; }, nm.weapon),
      byLevel: group(runs, function (r) { return String(lvFix(r.level)); }, nm.level),   // v1.89.0: an old level 4 or 5 run counts as level 3
      cards: list.filter(function (x) { return x.kind === 'card' || x.kind === 'up'; }),
      arts: list.filter(function (x) { return x.kind === 'art'; }),
      other: list.filter(function (x) { return x.kind !== 'card' && x.kind !== 'up' && x.kind !== 'art'; }),
      foes: fl
    };
  }
  function players(runs) {
    var m = {};
    runs.forEach(function (r) { m[r.player || ''] = 1; });
    return Object.keys(m).sort();
  }

  var DS = {
    KEY: KEY, MAX_RUNS: MAX_RUNS, FEW: FEW, APP: APP,
    empty: empty, load: load, save: save, sync: sync, played: played, picked: picked, restarted: restarted, quit: quit, setOn: setOn,
    offerKey: offerKey, exportObj: exportObj, parse: parse, merge: merge, tables: tables, players: players, rid: rid
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DS;
  else root.DiceStats = DS;
})(typeof window !== 'undefined' ? window : globalThis);
