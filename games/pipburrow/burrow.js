// Pip Burrow rules: a seeded maze crawl, 2 floors of 7 x 7 rooms. No DOM here (node tests load it too).
// Directions: 0 N, 1 E, 2 S, 3 W. A cell is a room, c = y * W + x.
// door[c][d]: 0 wall, 1 open, 2 locked (the key of that floor opens it), 3 one-way flap you can push out of,
// 4 the back of a flap (no handle: a wall from this side).
// The same run code is the same maze, foes, loot and dice. State is plain JSON (saved in og.pipburrow.v1).
(function (root) {
  'use strict';
  var W = 7, H = 7, N = W * H, SAVE_V = 1;
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], DIRN = ['north', 'east', 'south', 'west'];
  var MAX_HP = 10, DEATH_COST = 5, PILE_GOAL = 21, PILE_PAY = 4, PILE_BUST = 1;

  // Our own foes. A strip says what each die face 1-6 does: H hit (the foe loses your weapon's hits), M miss,
  // O<n> you lose n hearts.
  var FOES = {
    grub: { name: 'Grub', hp: 2, coins: 1, strip: ['O1', 'M', 'M', 'H', 'H', 'H'] },
    cap: { name: 'Toadstool', hp: 3, coins: 2, strip: ['O1', 'O1', 'M', 'H', 'H', 'H'] },
    moth: { name: 'Moth', hp: 2, coins: 2, strip: ['M', 'O1', 'H', 'O1', 'H', 'H'] },
    crab: { name: 'Crab', hp: 4, coins: 3, strip: ['O2', 'O1', 'M', 'M', 'H', 'H'] },
    gloom: { name: 'The Gloom', hp: 10, coins: 0, strip: ['O2', 'O2', 'O1', 'H', 'M', 'H'], boss: true }
  };
  // The Mole's stall: bought in this order, for this maze only.
  var SHOP = [
    { id: 'club', name: 'Club', what: 'hits for 2', cost: 6 },
    { id: 'lid', name: 'Pot Lid', what: 'blocks the first ouch each fight', cost: 5 },
    { id: 'blade', name: 'Blade', what: 'hits for 3', cost: 15 },
    { id: 'clover', name: 'Clover', what: 'one re-roll each fight', cost: 8 }
  ];
  var SCORE = { room: 1, foe: 3, gloom: 10, allRooms: 10, allFoes: 10 };

  // ---------- random ----------
  function hash(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  // mulberry32: the whole state is one uint32, so dice can be saved mid-run.
  function step32(a) { return (a + 0x6D2B79F5) >>> 0; }
  function out32(a) { var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function rng(seed) { var a = hash(String(seed)); return function () { a = step32(a); return out32(a); }; }

  function nbOf(c, d) { var x = c % W + DX[d], y = (c / W | 0) + DY[d]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; }
  function opp(d) { return (d + 2) % 4; }
  function shuffle(r, a) { for (var i = a.length - 1; i > 0; i--) { var j = r() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- doors (the turning room turns its doors) ----------
  // base: the floor's own doors; rot: quarter turns of the turning room (clockwise).
  function doorAt(f, rot, c, d) {
    if (f.turn >= 0 && rot) {
      if (c === f.turn) return f.door[c][((d - rot) % 4 + 4) % 4];
      var n = nbOf(c, d);
      if (n === f.turn) return f.door[n][((opp(d) - rot) % 4 + 4) % 4];
    }
    return f.door[c][d];
  }
  // Can you walk from c through side d? key: you hold this floor's key.
  function passable(v, key) { return v === 1 || v === 3 || (v === 2 && !!key); }

  // Rooms reachable from `from` (directed: flaps one way). skip: a room you may not enter.
  function reach(f, rot, from, key, skip) {
    var seen = new Array(N).fill(false), q = [from]; seen[from] = true;
    while (q.length) {
      var c = q.shift();
      for (var d = 0; d < 4; d++) {
        if (!passable(doorAt(f, rot, c, d), key)) continue;
        var n = nbOf(c, d);
        if (n < 0 || seen[n] || n === skip) continue;
        seen[n] = true; q.push(n);
      }
    }
    return seen;
  }
  // Every room except the locked one can reach every other (no flap or turn ever traps you), with and without the key.
  function fair(f, rot) {
    var a = reach(f, rot, f.start, false);
    for (var c = 0; c < N; c++) {
      if (c === f.goal) { if (a[c]) return false; continue; }
      if (!a[c]) return false;
      if (!reach(f, rot, c, false)[f.start]) return false;
    }
    var k = reach(f, rot, f.start, true);
    if (!k[f.goal]) return false;
    // from the locked room you can always walk back out
    if (!reach(f, rot, f.goal, true)[f.start]) return false;
    return true;
  }

  // ---------- one floor ----------
  function floor(r, n, start) {
    var door = [], i, d, c;
    for (i = 0; i < N; i++) door.push([0, 0, 0, 0]);
    // recursive backtracker: a tree, so every room is reachable both ways
    var seen = new Array(N).fill(false), st = [start]; seen[start] = true;
    while (st.length) {
      c = st[st.length - 1];
      var opts = [];
      for (d = 0; d < 4; d++) { var m = nbOf(c, d); if (m >= 0 && !seen[m]) opts.push(d); }
      if (!opts.length) { st.pop(); continue; }
      d = opts[r() * opts.length | 0]; var m2 = nbOf(c, d);
      door[c][d] = 1; door[m2][opp(d)] = 1; seen[m2] = true; st.push(m2);
    }
    function deg(c) { var k = 0; for (var d = 0; d < 4; d++) if (door[c][d]) k++; return k; }
    function dists(from) {
      var dist = new Array(N).fill(-1), q = [from]; dist[from] = 0;
      while (q.length) { var c = q.shift(); for (var d = 0; d < 4; d++) if (door[c][d]) { var m = nbOf(c, d); if (dist[m] < 0) { dist[m] = dist[c] + 1; q.push(m); } } }
      return dist;
    }
    var dist = dists(start), ends = [];
    for (i = 0; i < N; i++) if (i !== start && deg(i) === 1) ends.push(i);
    ends.sort(function (a, b) { return dist[b] - dist[a] || a - b; });
    var goal = ends[0], keyAt = ends[1] != null ? ends[1] : ends[0];
    // loops: about 16% extra doors (never into the locked room or the key room)
    var extra = [];
    for (i = 0; i < N; i++) for (d = 1; d <= 2; d++) {
      var m3 = nbOf(i, d);
      if (m3 >= 0 && !door[i][d] && r() < 0.16 && i !== goal && i !== keyAt && m3 !== goal && m3 !== keyAt) { door[i][d] = 1; door[m3][opp(d)] = 1; extra.push([i, d]); }
    }
    // at least 2 loops, for the 2 flaps
    for (i = 0; extra.length < 2 && i < N; i++) {
      var c5 = (i * 17 + 5) % N;
      for (d = 1; d <= 2 && extra.length < 2; d++) {
        var m5 = nbOf(c5, d);
        if (m5 >= 0 && !door[c5][d] && c5 !== goal && c5 !== keyAt && m5 !== goal && m5 !== keyAt) { door[c5][d] = 1; door[m5][opp(d)] = 1; extra.push([c5, d]); }
      }
    }
    dist = dists(start);
    // the one locked door, into the goal room (a dead end of the tree)
    for (d = 0; d < 4; d++) if (door[goal][d]) { var g = nbOf(goal, d); door[goal][d] = 2; door[g][opp(d)] = 2; }
    // one-way flaps on 2 loop doors: the tree still links every room both ways
    shuffle(r, extra);
    var flaps = [];
    extra.slice(0, 2).forEach(function (e) {
      var a = e[0], dd = e[1], b = nbOf(a, dd);
      if (r() < 0.5) { var t = a; a = b; b = t; dd = opp(dd); }
      door[a][dd] = 3; door[b][opp(dd)] = 4; flaps.push([a, dd]);
    });
    var rooms = [];
    for (i = 0; i < N; i++) rooms.push({ kind: '', foe: '', must: false, loot: 0 });
    rooms[start].kind = 'stall'; rooms[goal].kind = n === 1 ? 'ladder' : 'exit'; rooms[keyAt].kind = 'key';
    var free = [];
    for (i = 0; i < N; i++) if (!rooms[i].kind && dist[i] > 1) free.push(i);
    shuffle(r, free);
    var f = { n: n, W: W, H: H, door: door, rooms: rooms, start: start, goal: goal, key: keyAt, dist: dist, flaps: flaps, turn: -1, scraps: null };
    // the turning room (floor 2): an inner room with 3 doors, no flap or lock on its sides, not next to the locked
    // room; fair in all 4 turns
    if (n === 2) {
      for (var t = 0; t < free.length; t++) {
        var T = free[t], x = T % W, y = T / W | 0, ok = x > 0 && y > 0 && x < W - 1 && y < H - 1;
        for (d = 0; ok && d < 4; d++) { var nb = nbOf(T, d); if (nb === goal || nb === start || (door[T][d] !== 0 && door[T][d] !== 1)) ok = false; }
        if (!ok) continue;
        var keep = door[T].slice(), pat = door[T].slice(), open = pat.filter(Boolean).length;
        var order = shuffle(r, [0, 1, 2, 3]);
        for (var k = 0; k < 4 && open < 3; k++) if (!pat[order[k]]) { pat[order[k]] = 1; open++; }
        for (k = 0; k < 4 && open > 3; k++) if (pat[order[k]]) { pat[order[k]] = 0; open--; }
        for (d = 0; d < 4; d++) { door[T][d] = pat[d]; door[nbOf(T, d)][opp(d)] = pat[d]; }
        f.turn = T;
        var all = true;
        for (var rr = 0; rr < 4 && all; rr++) if (!fair(f, rr)) all = false;
        if (all) { free.splice(t, 1); rooms[T].kind = 'turn'; break; }
        for (d = 0; d < 4; d++) { door[T][d] = keep[d]; door[nbOf(T, d)][opp(d)] = keep[d]; }
        f.turn = -1;
      }
    }
    var pool = n === 1 ? ['grub', 'grub', 'cap', 'moth', 'cap', 'grub'] : ['moth', 'crab', 'cap', 'crab', 'moth', 'cap', 'crab'];
    pool.forEach(function (id, k) { var c = free.pop(); rooms[c].foe = id; rooms[c].must = k % 3 === 0; });
    for (i = 0; i < 4; i++) { c = free.pop(); rooms[c].kind = 'chest'; rooms[c].loot = 1 + (r() * 4 | 0); }
    rooms[free.pop()].kind = 'scrap';
    for (i = 0; i < 3; i++) rooms[free.pop()].kind = 'spin';
    if (n === 2) for (i = 0; i < 2; i++) rooms[free.pop()].kind = 'dark';
    for (i = 0; i < 2; i++) rooms[free.pop()].kind = 'dice';
    if (n === 2) { rooms[goal].foe = 'gloom'; rooms[goal].must = true; }
    // the map scrap's two strips: a row and a column, not the start's own
    var sx = start % W, sy = start / W | 0, row = (sy + 1 + (r() * (H - 1) | 0)) % H, col = (sx + 1 + (r() * (W - 1) | 0)) % W;
    f.scraps = [{ row: row }, { col: col }];
    return f;
  }

  var cache = {};
  function make(code) {
    code = String(code);
    if (cache[code]) return cache[code];
    var r = rng('burrow-' + code), f1 = null, f2 = null;
    for (var tries = 0; tries < 50; tries++) {
      f1 = floor(r, 1, 0);
      f2 = floor(r, 2, f1.goal);   // the ladder lands on the same spot one floor down
      if (fair(f1, 0) && f2.turn >= 0) break;
    }
    var m = { code: code, floors: [f1, f2] };
    var keys = Object.keys(cache); if (keys.length > 8) delete cache[keys[0]];
    cache[code] = m;
    return m;
  }

  // ---------- a run ----------
  function cleanCode(s) { s = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z0-9]{2,10}$/.test(s) ? s : ''; }
  function randomCode(rand) { return 'B' + (1000 + ((rand || Math.random)() * 9000 | 0)); }
  function blankFloor(f) {
    var hp = [];
    for (var c = 0; c < N; c++) { var id = f.rooms[c].foe; hp.push(id ? FOES[id].hp : 0); }
    return { seen: new Array(N).fill(0), known: new Array(N).fill(0), notes: {}, walls: new Array(N).fill(0), hp: hp, done: new Array(N).fill(0), key: false, rot: 0, scrap: -1, map: new Array(N).fill(0) };
  }
  function newRun(code) {
    code = cleanCode(code) || randomCode();
    var m = make(code);
    var s = { v: SAVE_V, code: code, fl: 0, at: m.floors[0].start, face: 2, prev: -1, hp: MAX_HP, coins: 0, shop: 0, deaths: 0,
      beaten: 0, gloom: false, phase: 'walk', fight: null, pile: null, dice: hash('dice-' + code), F: [blankFloor(m.floors[0]), blankFloor(m.floors[1])],
      rolls: 0, steps: 0, start: Date.now(), ms: 0 };
    enter(s, s.at, true);
    return s;
  }
  function fl(s) { return make(s.code).floors[s.fl]; }
  function door(s, c, d, fi) { fi = fi == null ? s.fl : fi; return doorAt(make(s.code).floors[fi], s.F[fi].rot, c, d); }
  function d6(s) { s.dice = step32(s.dice); return 1 + (out32(s.dice) * 6 | 0); }
  function dmg(s) { return s.shop >= 3 ? 3 : s.shop >= 1 ? 2 : 1; }
  function weapon(s) { return s.shop >= 3 ? 'Blade' : s.shop >= 1 ? 'Club' : 'Twig'; }
  function has(s, id) { var i = SHOP.findIndex(function (x) { return x.id === id; }); return s.shop > i; }
  function living(s, c, fi) { fi = fi == null ? s.fl : fi; return s.F[fi].hp[c] > 0; }
  function dark(s, c) { return fl(s).rooms[c].kind === 'dark'; }
  function spin(s, c) { return fl(s).rooms[c].kind === 'spin'; }

  // What the auto-map learns on entering a room: its 4 sides, unless it is a spin or dark room.
  function learn(s, c) {
    var F = s.F[s.fl], k = fl(s).rooms[c].kind;
    if (k === 'spin' || k === 'dark') return;
    F.known[c] = 15;
  }
  function knowSide(s, c, d) {
    var F = s.F[s.fl]; F.known[c] |= 1 << d;
    var n = nbOf(c, d); if (n >= 0) F.known[n] |= 1 << opp(d);
  }

  // Step into room c (already moved). Returns the event list.
  function enter(s, c, first) {
    var f = fl(s), F = s.F[s.fl], R = f.rooms[c], ev = [];
    if (!first && c === f.turn) {   // the floor turns a quarter, and Pip turns with it
      F.rot = (F.rot + 1) % 4; s.face = (s.face + 1) % 4; ev.push({ t: 'turnroom' });
    }
    var fresh = !F.seen[c];
    F.seen[c] = 1;
    learn(s, c);
    if (fresh) ev.push({ t: 'new' });
    if (living(s, c)) { startFight(s, c); ev.push({ t: 'foe', foe: R.foe, must: R.must }); return ev; }
    if (!F.done[c]) {
      if (R.kind === 'chest') { F.done[c] = 1; s.coins += R.loot; ev.push({ t: 'chest', coins: R.loot }); }
      else if (R.kind === 'key') { F.done[c] = 1; F.key = true; ev.push({ t: 'key' }); }
      else if (R.kind === 'scrap') { s.phase = 'scrap'; ev.push({ t: 'scrap' }); }
    }
    return ev;
  }
  function startFight(s, c) {
    s.phase = 'fight';
    s.fight = { c: c, lid: has(s, 'lid'), clover: has(s, 'clover'), pend: 0, last: 0 };
  }

  // ---------- moving ----------
  function turn(s, k) {
    if (s.phase !== 'walk') return null;
    s.face = ((s.face + k) % 4 + 4) % 4;
    return { t: 'turn', k: k };
  }
  // Go one room ahead. Events: wall / bump (dark: the map draws it) / locked / flap / move (+ enter events)
  function go(s) {
    if (s.phase !== 'walk') return null;
    var c = s.at, d = s.face, v = door(s, c, d), F = s.F[s.fl];
    if (!passable(v, F.key)) {
      var why = v === 2 ? 'locked' : v === 4 ? 'flap' : 'wall';
      if (dark(s, c)) knowSide(s, c, d);
      return { t: dark(s, c) ? 'bump' : why, why: why };
    }
    var n = nbOf(c, d);
    if (dark(s, c)) knowSide(s, c, d);
    s.prev = c; s.at = n; s.steps++;
    var ev = enter(s, n);
    return { t: 'move', from: c, to: n, d: d, ev: ev, unlock: v === 2 };
  }
  // Quick travel: a path of seen rooms, no living foe on the way or at the end, not through the turning room.
  function travelPath(s, to) {
    var f = fl(s), F = s.F[s.fl];
    if (to === s.at || to < 0 || to >= N || !F.seen[to] || living(s, to)) return null;
    var prev = new Array(N).fill(-2), q = [s.at]; prev[s.at] = -1;
    while (q.length) {
      var c = q.shift();
      if (c === to) { var p = []; while (c !== s.at) { p.unshift(c); c = prev[c]; } return p; }
      if (c !== s.at && c === f.turn) continue;
      for (var d = 0; d < 4; d++) {
        if (!passable(door(s, c, d), F.key)) continue;
        var n = nbOf(c, d);
        if (prev[n] !== -2 || !F.seen[n] || living(s, n)) continue;
        prev[n] = c; q.push(n);
      }
    }
    return null;
  }
  function travel(s, to) {
    if (s.phase !== 'walk') return null;
    var p = travelPath(s, to);
    if (!p) return null;
    var c = s.at;
    for (var i = 0; i < p.length; i++) {
      for (var d = 0; d < 4; d++) if (nbOf(c, d) === p[i]) s.face = d;
      s.prev = c; c = p[i];
    }
    s.at = to; s.steps += p.length;
    return { t: 'travel', path: p, ev: enter(s, to) };
  }

  // ---------- fights ----------
  function foeOf(s) { return s.fight ? FOES[fl(s).rooms[s.fight.c].foe] : null; }
  // Roll once. With an unused Clover and an ouch face (that the Pot Lid does not stop), the roll waits: keep(s, reroll).
  function roll(s) {
    if (s.phase !== 'fight' || s.fight.pend) return null;
    var v = d6(s); s.rolls++;
    var F = foeOf(s), o = F.strip[v - 1];
    if (o[0] === 'O' && !s.fight.lid && s.fight.clover) { s.fight.pend = v; return { t: 'pend', v: v, o: o }; }
    return apply(s, v);
  }
  function keep(s, reroll) {
    if (s.phase !== 'fight' || !s.fight.pend) return null;
    var v = s.fight.pend; s.fight.pend = 0;
    if (reroll) { s.fight.clover = false; v = d6(s); s.rolls++; var e = apply(s, v); e.reroll = true; return e; }
    return apply(s, v);
  }
  function apply(s, v) {
    var fi = s.fight, F = foeOf(s), o = F.strip[v - 1], Fl = s.F[s.fl], R = fl(s).rooms[fi.c], e = { t: 'roll', v: v, o: o };
    fi.last = v;
    if (o === 'H') { e.hit = Math.min(dmg(s), Fl.hp[fi.c]); Fl.hp[fi.c] -= e.hit; }
    else if (o[0] === 'O') {
      var n = +o.slice(1);
      if (fi.lid) { fi.lid = false; e.blocked = n; }
      else { s.hp = Math.max(0, s.hp - n); e.ouch = n; }
    }
    if (Fl.hp[fi.c] <= 0) {
      Fl.hp[fi.c] = 0; s.beaten++; s.coins += F.coins; e.beaten = true; e.coins = F.coins;
      if (F.boss) s.gloom = true;
      s.phase = 'walk'; s.fight = null;
      var more = enterAfter(s, fi.c); if (more.length) e.ev = more;
    } else if (s.hp <= 0) {
      s.deaths++; e.dead = true; e.lost = Math.min(s.coins, DEATH_COST);
      s.coins -= e.lost; s.hp = MAX_HP; s.phase = 'dead'; s.fight = null;
      s.wake = s.prev >= 0 ? s.prev : fl(s).start;
    }
    return e;
  }
  // A room's loot once its foe is beaten (a foe never sits on loot today, but a chest room could hold one later).
  function enterAfter(s, c) {
    var R = fl(s).rooms[c], F = s.F[s.fl], ev = [];
    if (!F.done[c] && R.kind === 'chest') { F.done[c] = 1; s.coins += R.loot; ev.push({ t: 'chest', coins: R.loot }); }
    return ev;
  }
  function canBackOff(s) { return s.phase === 'fight' && !fl(s).rooms[s.fight.c].must && !s.fight.pend && s.prev >= 0; }
  // Back off: to the room you came from, facing away from the foe. The foe keeps its lost hearts.
  function backOff(s) {
    if (!canBackOff(s)) return null;
    var c = s.at, p = s.prev;
    for (var d = 0; d < 4; d++) if (nbOf(c, d) === p) s.face = d;
    s.phase = 'walk'; s.fight = null; s.at = p; s.prev = c;
    return { t: 'back', to: p };
  }
  // After heart 0: wake in the room you came from, or any seen room with no living foe.
  function wakeRooms(s) { var F = s.F[s.fl], out = []; for (var c = 0; c < N; c++) if (F.seen[c] && !living(s, c)) out.push(c); return out; }
  function wake(s, c) {
    if (s.phase !== 'dead') return null;
    if (c == null) c = s.wake;
    if (wakeRooms(s).indexOf(c) < 0) return null;
    var from = s.at;
    s.at = c; s.phase = 'walk'; s.prev = -1; delete s.wake;
    // face the way back toward where you fell, when it is next door
    for (var d = 0; d < 4; d++) if (nbOf(c, d) === from) s.face = d;
    return { t: 'wake', at: c };
  }

  // ---------- stall, ladder, exit ----------
  function atStall(s) { return s.phase === 'walk' && s.at === fl(s).start; }
  function nextBuy(s) { return SHOP[s.shop] || null; }
  function buy(s) {
    var it = nextBuy(s);
    if (!atStall(s) || !it || s.coins < it.cost) return null;
    s.coins -= it.cost; s.spent = (s.spent || 0) + it.cost; s.shop++;
    return { t: 'buy', id: it.id, name: it.name };
  }
  function canClimb(s) { return s.phase === 'walk' && s.fl === 0 && s.at === fl(s).goal; }
  function climb(s) {
    if (!canClimb(s)) return null;
    s.fl = 1; s.prev = -1;
    var ev = enter(s, s.at, true);
    return { t: 'climb', ev: ev };
  }
  function canExit(s) { return s.phase === 'walk' && s.fl === 1 && s.at === fl(s).goal && s.gloom; }
  function stepOut(s) {
    if (!canExit(s)) return null;
    s.phase = 'won'; s.end = Date.now();
    return { t: 'won', score: score(s) };
  }

  // ---------- map scrap ----------
  function scrapCells(f, k) {
    var sp = f.scraps[k], out = [];
    for (var i = 0; i < W; i++) out.push(sp.row != null ? sp.row * W + i : i * W + sp.col);
    return out;
  }
  function pickScrap(s, k) {
    if (s.phase !== 'scrap' || (k !== 0 && k !== 1)) return null;
    var f = fl(s), F = s.F[s.fl];
    scrapCells(f, k).forEach(function (c) { F.map[c] = 1; for (var d = 0; d < 4; d++) knowSide(s, c, d); });
    F.scrap = k; F.done[s.at] = 1; s.phase = 'walk';
    return { t: 'scrapped', k: k };
  }

  // ---------- Pile Up: roll, 2-6 add, a 1 drops it to 0 and costs a coin (not the first roll); 21 wins ----------
  function canPile(s) { return s.phase === 'walk' && fl(s).rooms[s.at].kind === 'dice' && !s.F[s.fl].done[s.at]; }
  function pileStart(s) {
    if (!canPile(s)) return null;
    s.phase = 'pile'; s.pile = { n: 0, rolls: 0 };
    return { t: 'pile' };
  }
  function pileRoll(s) {
    if (s.phase !== 'pile') return null;
    var v = d6(s), p = s.pile, e = { t: 'pileroll', v: v };
    p.rolls++;
    if (v === 1 && p.rolls > 1) {
      e.bust = true; e.lost = Math.min(PILE_BUST, s.coins); s.coins -= e.lost; p.n = 0; pileEnd(s);
    } else {
      if (v > 1) p.n += v;
      e.n = p.n;
      if (p.n >= PILE_GOAL) { e.win = true; e.coins = PILE_PAY; s.coins += PILE_PAY; pileEnd(s); }
    }
    return e;
  }
  function pileStop(s) { if (s.phase !== 'pile') return null; var n = s.pile.n; pileEnd(s); return { t: 'pilestop', n: n }; }
  function pileEnd(s) { s.F[s.fl].done[s.at] = 1; s.phase = 'walk'; s.pile = null; }

  // ---------- your marks ----------
  // note: 'X' dead end, '?' not sure, '' clear. Walls: a bit per side of a room (both sides of the edge).
  function mark(s, fi, c, v) {
    if (c < 0 || c >= N || ['X', '?', ''].indexOf(v) < 0) return false;
    if (v) s.F[fi].notes[c] = v; else delete s.F[fi].notes[c];
    return true;
  }
  function cycleMark(s, fi, c) { var v = s.F[fi].notes[c] || ''; var nx = v === '' ? 'X' : v === 'X' ? '?' : ''; mark(s, fi, c, nx); return nx; }
  function markWall(s, fi, c, d) {
    var n = nbOf(c, d); if (c < 0 || c >= N || n < 0) return null;
    var on = !(s.F[fi].walls[c] >> d & 1);
    s.F[fi].walls[c] = on ? s.F[fi].walls[c] | 1 << d : s.F[fi].walls[c] & ~(1 << d);
    s.F[fi].walls[n] = on ? s.F[fi].walls[n] | 1 << opp(d) : s.F[fi].walls[n] & ~(1 << opp(d));
    return on;
  }
  // What the map shows on side d of room c: null unknown, else the door value (live for the turning room).
  function sideShown(s, fi, c, d) {
    var F = s.F[fi], n = nbOf(c, d);
    if (n < 0) return 0;
    if (!(F.known[c] >> d & 1) && !(F.known[n] >> opp(d) & 1)) return null;
    return door(s, c, d, fi);
  }

  // ---------- score ----------
  function counts(s) {
    var m = make(s.code), rooms = 0, foes = 0, allFoes = 0;
    for (var fi = 0; fi < 2; fi++) for (var c = 0; c < N; c++) {
      if (s.F[fi].seen[c]) rooms++;
      if (m.floors[fi].rooms[c].foe) { allFoes++; if (s.F[fi].hp[c] <= 0) foes++; }
    }
    return { rooms: rooms, allRooms: 2 * N, foes: foes, allFoes: allFoes };
  }
  function score(s) {
    var k = counts(s), gloomFoe = s.gloom ? 1 : 0;
    var rows = [
      { id: 'rooms', label: 'Rooms seen', n: k.rooms, pts: k.rooms * SCORE.room },
      { id: 'foes', label: 'Foes beaten', n: k.foes - gloomFoe, pts: (k.foes - gloomFoe) * SCORE.foe },
      { id: 'coins', label: 'Coins (kept + spent)', n: s.coins + (s.spent || 0), pts: s.coins + (s.spent || 0) },
      { id: 'gloom', label: 'The Gloom beaten', n: gloomFoe, pts: gloomFoe * SCORE.gloom },
      { id: 'allrooms', label: 'Every room seen', n: k.rooms === k.allRooms ? 1 : 0, pts: k.rooms === k.allRooms ? SCORE.allRooms : 0 },
      { id: 'allfoes', label: 'Every foe beaten', n: k.foes === k.allFoes ? 1 : 0, pts: k.foes === k.allFoes ? SCORE.allFoes : 0 }
    ];
    return { total: rows.reduce(function (a, r) { return a + r.pts; }, 0), rows: rows, deaths: s.deaths };
  }

  // ---------- words (the screen reader line says what the view shows, from the maze, not the drawing) ----------
  function ahead(s, c, face) {
    var out = [c], v;
    for (var k = 0; k < 3; k++) { v = door(s, c, face); if (v !== 1 && v !== 3 && !(v === 2 && s.F[s.fl].key)) break; c = nbOf(c, face); out.push(c); if (living(s, c)) break; }
    return out;
  }
  function sideWord(v, key) { return v === 1 || v === 3 ? 'a door' : v === 2 ? (key ? 'the unlocked door' : 'a locked door') : 'wall'; }
  function describe(s) {
    var f = fl(s), c = s.at, face = s.face, F = s.F[s.fl], R = f.rooms[c], out = [];
    if (R.kind === 'dark') return 'Too dark. You can still step; a wall is a bump.';
    if (R.kind === 'spin') out.push('The needle spins.');
    else out.push('Facing ' + DIRN[face] + '.');
    var cells = ahead(s, c, face), far = cells.length - 1, last = cells[far], v = door(s, last, face);
    if (far === 0) out.push(v === 2 && !F.key ? 'A locked door ahead.' : v === 4 ? 'A flap ahead; it does not open from here.' : 'A wall ahead.');
    else out.push('The hall goes on ' + far + (far === 1 ? ' room' : ' rooms') + (v === 2 && !F.key && !living(s, last) ? ', then a locked door.' : '.'));
    var L = (face + 3) % 4, Rt = (face + 1) % 4;
    out.push('Left: ' + sideWord(door(s, c, L), F.key) + '. Right: ' + sideWord(door(s, c, Rt), F.key) + '.');
    for (var k = 1; k < cells.length; k++) {
      var R2 = f.rooms[cells[k]], cc = cells[k];
      if (living(s, cc)) { out.push('A ' + FOES[R2.foe].name.replace(/^The /, '') + ' ' + k + ' ahead.'); break; }
      if ((R2.kind === 'chest' || R2.kind === 'key' || R2.kind === 'scrap') && !F.done[cc]) { out.push('A chest ' + k + ' ahead.'); break; }
      if (R2.kind === 'ladder') { out.push('A ladder ' + k + ' ahead.'); break; }
      if (R2.kind === 'exit') { out.push('Daylight ' + k + ' ahead.'); break; }
    }
    return out.join(' ');
  }
  function outWord(o, dm) { return o === 'H' ? 'hit ' + dm : o === 'M' ? 'miss' : '\u2212' + o.slice(1) + '\u2665'; }
  function outSay(o, dm) { return o === 'H' ? 'hit for ' + dm : o === 'M' ? 'miss' : 'lose ' + o.slice(1) + (o.slice(1) === '1' ? ' heart' : ' hearts'); }
  function stripSay(id, dm) { return FOES[id].strip.map(function (o, i) { return (i + 1) + ' ' + outSay(o, dm); }).join(', ') + '.'; }

  // ---------- save ----------
  function check(s) {
    if (!s || typeof s !== 'object' || s.v !== SAVE_V || !cleanCode(s.code) || cleanCode(s.code) !== s.code) return false;
    if (!(s.fl === 0 || s.fl === 1) || !(s.at >= 0 && s.at < N) || !(s.face >= 0 && s.face < 4)) return false;
    if (['walk', 'fight', 'dead', 'scrap', 'pile', 'won'].indexOf(s.phase) < 0) return false;
    if (!(s.hp > 0 && s.hp <= MAX_HP) || !(s.coins >= 0) || !(s.shop >= 0 && s.shop <= SHOP.length)) return false;
    if (!Array.isArray(s.F) || s.F.length !== 2) return false;
    for (var i = 0; i < 2; i++) {
      var F = s.F[i];
      if (!F || ['seen', 'known', 'walls', 'hp', 'done', 'map'].some(function (k) { return !Array.isArray(F[k]) || F[k].length !== N; })) return false;
      if (typeof F.notes !== 'object' || !(F.rot >= 0 && F.rot < 4)) return false;
    }
    if (s.phase === 'fight' && (!s.fight || !(s.F[s.fl].hp[s.fight.c] > 0))) return false;
    if (s.phase === 'pile' && !s.pile) return false;
    if (s.phase === 'dead' && !(s.wake >= 0)) return false;
    return true;
  }
  function load(obj) {
    if (typeof obj === 'string') { try { obj = JSON.parse(obj); } catch (e) { return null; } }
    return check(obj) ? obj : null;
  }

  var api = {
    W: W, H: H, N: N, SAVE_V: SAVE_V, FOES: FOES, SHOP: SHOP, SCORE: SCORE, DIRN: DIRN, DX: DX, DY: DY,
    MAX_HP: MAX_HP, DEATH_COST: DEATH_COST, PILE_GOAL: PILE_GOAL, PILE_PAY: PILE_PAY,
    rng: rng, hash: hash, d6: d6, make: make, fair: fair, reach: reach, doorAt: doorAt, passable: passable, nb: nbOf, opp: opp,
    cleanCode: cleanCode, randomCode: randomCode, newRun: newRun, fl: fl, door: door, dmg: dmg, weapon: weapon, has: has, living: living,
    turn: turn, go: go, travelPath: travelPath, travel: travel, roll: roll, keep: keep, canBackOff: canBackOff, backOff: backOff, foeOf: foeOf,
    wakeRooms: wakeRooms, wake: wake, atStall: atStall, nextBuy: nextBuy, buy: buy, canClimb: canClimb, climb: climb, canExit: canExit, stepOut: stepOut,
    scrapCells: scrapCells, pickScrap: pickScrap, canPile: canPile, pileStart: pileStart, pileRoll: pileRoll, pileStop: pileStop,
    mark: mark, cycleMark: cycleMark, markWall: markWall, sideShown: sideShown, counts: counts, score: score,
    ahead: ahead, describe: describe, outWord: outWord, outSay: outSay, stripSay: stripSay, check: check, load: load
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Burrow = api;
})(this);
