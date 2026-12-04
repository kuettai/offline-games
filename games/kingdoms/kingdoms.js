// Map Rivals rules: no DOM, so tests/logic-kingdoms.test.js can load it in Node.
// A small turn-based strategy game for two players on one device (pass and play).
//
// Map: n x n squares (Small 11, Medium 14), cells numbered r * n + c, 8 neighbours.
// Terrain: f field, w forest, m mountain, s shallow water, o ocean.
// Resources (shown names): berries (field), deer (forest), fish (shallow), stone (mountain).
// Ids stay fruit / animals / fish / ore (saves); only the shown names changed in v1.19.1.
// Map code: 'Y<n>-<seed>' like Y11-01234 (Y = the free code letter for this game).
// mulberry32(seed) builds the map; a map that fails the fairness checks is built
// again from the same stream (attempt 2, 3, ...), so a code always gives one map.
//
// Units (hp / attack / defence / move / range):
//   Spear 10/2/2/1/1, Bow 10/2/1/1/2, Horse 10/2/1/2/1, Shield 15/1/3/1/1 (ids warrior, archer, rider, defender).
//   On water any unit is a Raft: attack 1, defence 1, move 2, range 2 (keeps its hp).
// A unit moves once and acts once a turn: move then attack, or attack only. An attack
// ends its turn. Forest, mountains and going on or off the water stop a move; so does
// stepping next to an enemy unit.
// Combat (deterministic): strength = stat x (1 + hp / max) / 2; defence x terrain
// (forest or mountain x1.5, own city x1.5, city wall x2.5).
//   hit  = round(8 x A / (A + D)), at least 1;
//   back = round(4 x D' / (A + D')) with the defender's hp after the hit,
//          only if it lives and the attacker is in its range.
// Capture: a unit that starts its turn on a village or an enemy city may Capture
// (its whole turn). Taking the other capital wins; so does taking all their cities.
// Turn limit (20 / 30 / 50 / none): after the last round the higher score wins.
(function (root) {
  'use strict';

  var UNITS = {
    warrior: { id: 'warrior', name: 'Spear', cost: 2, hp: 10, atk: 2, def: 2, move: 1, range: 1, tech: null },
    archer: { id: 'archer', name: 'Bow', cost: 3, hp: 10, atk: 2, def: 1, move: 1, range: 2, tech: 'archery' },
    rider: { id: 'rider', name: 'Horse', cost: 3, hp: 10, atk: 2, def: 1, move: 2, range: 1, tech: 'riding' },
    defender: { id: 'defender', name: 'Shield', cost: 3, hp: 15, atk: 1, def: 3, move: 1, range: 1, tech: 'shields' }
  };
  var BOAT = { id: 'boat', name: 'Raft', atk: 1, def: 1, move: 2, range: 2 };
  var UNIT_ORDER = ['warrior', 'archer', 'rider', 'defender'];

  // Nine techs in three branches. tier 1 needs nothing, tier 2 needs its parent, tier 3 its parent.
  var TECHS = [
    { id: 'trapping', name: 'Trapping', branch: 'woods', tier: 1, needs: null, gives: 'Hunt deer in forests' },
    { id: 'archery', name: 'Archery', branch: 'woods', tier: 2, needs: 'trapping', gives: 'Train Bows' },
    { id: 'riding', name: 'Riding', branch: 'woods', tier: 2, needs: 'trapping', gives: 'Train Horses' },
    { id: 'climbing', name: 'Climbing', branch: 'hills', tier: 1, needs: null, gives: 'Walk on mountains' },
    { id: 'mining', name: 'Mining', branch: 'hills', tier: 2, needs: 'climbing', gives: 'Dig stone' },
    { id: 'shields', name: 'Shieldcraft', branch: 'hills', tier: 2, needs: 'climbing', gives: 'Train Shields' },
    { id: 'fishing', name: 'Fishing', branch: 'water', tier: 1, needs: null, gives: 'Catch fish' },
    { id: 'sailing', name: 'Sailing', branch: 'water', tier: 2, needs: 'fishing', gives: 'Rafts on shallow water' },
    { id: 'navigation', name: 'Navigation', branch: 'water', tier: 3, needs: 'sailing', gives: 'Rafts on the ocean' }
  ];
  var BRANCHES = [{ id: 'woods', name: 'Woods' }, { id: 'hills', name: 'Hills' }, { id: 'water', name: 'Water' }];
  // Gathering: coins it costs, the tech it needs, population it gives.
  var RES = {
    fruit: { id: 'fruit', name: 'Berries', on: 'f', cost: 2, tech: null, pop: 1 },
    animals: { id: 'animals', name: 'Deer', on: 'w', cost: 2, tech: 'trapping', pop: 1 },
    fish: { id: 'fish', name: 'Fish', on: 's', cost: 2, tech: 'fishing', pop: 1 },
    ore: { id: 'ore', name: 'Stone', on: 'm', cost: 5, tech: 'mining', pop: 2 }
  };
  var TERRAIN = { f: 'Field', w: 'Forest', m: 'Mountain', s: 'Shallow water', o: 'Ocean' };
  var SIZES = { small: 11, medium: 14 };
  var LIMITS = [20, 30, 50, 0];
  var START_STARS = 5;
  var VISION = 2;
  var NAMES = ['Ashby', 'Brindle', 'Carrow', 'Dunmere', 'Elmstead', 'Fallow', 'Gorse', 'Hollin', 'Ivybridge', 'Juniper',
    'Kestrel', 'Larkhill', 'Millbrook', 'Nettlebed', 'Oakham', 'Pebbleford', 'Quarry', 'Rushden', 'Saltmarsh', 'Thornby',
    'Upwell', 'Vale', 'Wickham', 'Yarrow', 'Amberley', 'Bramble', 'Cobble', 'Dewfield'];

  // ---- seeded random numbers ----
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pad5(s) { return ('00000' + s).slice(-5); }
  function code(seed, n) { return 'Y' + n + '-' + pad5(seed); }
  function parseCode(t) {
    var m = /^\s*Y(11|14)-?(\d{1,5})\s*$/i.exec(String(t || ''));
    return m ? { n: +m[1], seed: +m[2] } : null;
  }
  function randomSeed() { return Math.floor(Math.random() * 100000); }

  // ---- geometry ----
  function rc(i, n) { return [Math.floor(i / n), i % n]; }
  function dist(a, b, n) { var x = rc(a, n), y = rc(b, n); return Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1])); }
  function around(i, n, rad) {
    var p = rc(i, n), out = [];
    for (var dr = -rad; dr <= rad; dr++) for (var dc = -rad; dc <= rad; dc++) {
      var r = p[0] + dr, c = p[1] + dc;
      if ((dr || dc) && r >= 0 && c >= 0 && r < n && c < n) out.push(r * n + c);
    }
    return out;
  }
  function cellName(i, n) { var p = rc(i, n); return 'ABCDEFGHIJKLMN'.charAt(p[1]) + (p[0] + 1); }
  function isWater(t) { return t === 's' || t === 'o'; }

  // ---- the map generator ----
  function blur(h, n) {
    var out = new Array(n * n);
    for (var i = 0; i < n * n; i++) {
      var s = h[i] * 2, k = 2;
      around(i, n, 1).forEach(function (j) { s += h[j]; k++; });
      out[i] = s / k;
    }
    return out;
  }
  // Ranks of values: the index list sorted high to low.
  function byHigh(vals, idx) { return idx.slice().sort(function (a, b) { return vals[b] - vals[a] || a - b; }); }
  function landPath(t, n, a, b) {
    var seen = {}, q = [a]; seen[a] = 1;
    while (q.length) {
      var i = q.shift();
      if (i === b) return true;
      around(i, n, 1).forEach(function (j) { if (!seen[j] && (t[j] === 'f' || t[j] === 'w')) { seen[j] = 1; q.push(j); } });
    }
    return false;
  }
  function build(rand, n) {
    var N = n * n, all = [], i;
    for (i = 0; i < N; i++) all.push(i);
    // Height: noise, blurred, lower towards the edge, so the land is a big island with bays.
    var h = all.map(function () { return rand(); });
    h = blur(blur(blur(h, n), n), n);
    var mid = (n - 1) / 2;
    h = h.map(function (v, k) {
      var p = rc(k, n), e = Math.max(Math.abs(p[0] - mid), Math.abs(p[1] - mid)) / mid;
      return v - 0.22 * e * e * e + rand() * 0.02;
    });
    var t = new Array(N), land = byHigh(h, all).slice(0, Math.round(N * 0.64)), isLand = {};
    land.forEach(function (k) { isLand[k] = 1; });
    // Land kind: a second noise; mountains the top 12%, forest the next 26%.
    var g = blur(all.map(function () { return rand(); }), n);
    var lr = byHigh(g, land), nm = Math.round(land.length * 0.12), nw = Math.round(land.length * 0.26);
    lr.forEach(function (k, j) { t[k] = j < nm ? 'm' : j < nm + nw ? 'w' : 'f'; });
    // Capitals: point-symmetric spots (same distance to the middle and the edges), far apart.
    var ca, cb;
    for (var tries = 0; tries < 200; tries++) {
      var r = 1 + Math.floor(rand() * (n - 2)), c = 1 + Math.floor(rand() * (n - 2));
      var d = Math.max(Math.abs(n - 1 - 2 * r), Math.abs(n - 1 - 2 * c));
      if (d >= Math.ceil(n * 0.55) && d <= n - 3) { ca = r * n + c; cb = (n - 1 - r) * n + (n - 1 - c); break; }
    }
    if (ca == null) { ca = 2 * n + 2; cb = N - 1 - ca; }
    // Each capital stands on a field with land all round it.
    [ca, cb].forEach(function (k) {
      t[k] = 'f'; isLand[k] = 1;
      around(k, n, 1).forEach(function (j) { if (!isLand[j]) { isLand[j] = 1; t[j] = 'f'; } if (t[j] === 'm') t[j] = 'f'; });
    });
    for (i = 0; i < N; i++) if (!isLand[i]) t[i] = 'o';
    for (i = 0; i < N; i++) if (t[i] === 'o' && around(i, n, 1).some(function (j) { return isLand[j]; })) t[i] = 's';
    // Resources.
    var res = new Array(N).fill('');
    var P = { f: ['fruit', 0.2], w: ['animals', 0.24], s: ['fish', 0.26], m: ['ore', 0.32] };
    for (i = 0; i < N; i++) { var q = P[t[i]]; if (q && rand() < q[1]) res[i] = q[0]; }
    // The same starter kit next to each capital: 2 fruit and 1 animals, nothing else.
    [ca, cb].forEach(function (k) {
      res[k] = '';
      var ring = around(k, n, 1);
      ring.forEach(function (j) { res[j] = ''; });
      var pick = ring.slice();   // shuffled with the stream
      for (var x = pick.length - 1; x > 0; x--) { var y = Math.floor(rand() * (x + 1)), z = pick[x]; pick[x] = pick[y]; pick[y] = z; }
      t[pick[0]] = 'f'; res[pick[0]] = 'fruit';
      t[pick[1]] = 'f'; res[pick[1]] = 'fruit';
      t[pick[2]] = 'w'; res[pick[2]] = 'animals';
    });
    // Villages: on field or forest, 3 or more apart from each other and from the capitals.
    var want = n === 11 ? 8 : 12, villages = [], order = all.slice();
    for (var x2 = order.length - 1; x2 > 0; x2--) { var y2 = Math.floor(rand() * (x2 + 1)), z2 = order[x2]; order[x2] = order[y2]; order[y2] = z2; }
    order.forEach(function (k) {
      if (villages.length >= want || (t[k] !== 'f' && t[k] !== 'w')) return;
      if (dist(k, ca, n) < 3 || dist(k, cb, n) < 3) return;
      if (villages.some(function (v) { return dist(k, v, n) < 3; })) return;
      villages.push(k);
    });
    villages.forEach(function (k) { t[k] = 'f'; res[k] = ''; });
    return { n: n, t: t, res: res, caps: [ca, cb], villages: villages };
  }
  // The fairness checks. Returns null when fair, else the first reason it is not.
  function unfair(m) {
    var n = m.n, ca = m.caps[0], cb = m.caps[1];
    if (m.t[ca] !== 'f' || m.t[cb] !== 'f') return 'capital not on a field';
    if (dist(ca, cb, n) < Math.ceil(n * 0.55)) return 'capitals too close';
    if (!landPath(m.t, n, ca, cb)) return 'no land path between capitals';
    // Resources within 2 squares: each kind and the total within 1 of each other.
    var cnt = [ca, cb].map(function (k) {
      var o = { fruit: 0, animals: 0, fish: 0, ore: 0, all: 0 };
      around(k, n, 2).forEach(function (j) { if (m.res[j]) { o[m.res[j]]++; o.all++; } });
      return o;
    });
    for (var key in cnt[0]) if (Math.abs(cnt[0][key] - cnt[1][key]) > 1) return 'resources differ: ' + key;
    // Land within 3 squares: within 4 of each other.
    var landN = [ca, cb].map(function (k) { return around(k, n, 3).filter(function (j) { return !isWater(m.t[j]); }).length; });
    if (Math.abs(landN[0] - landN[1]) > 4) return 'land differs';
    // Villages: nearest one within 1 square of the same distance; villages nearer each side within 1.
    var near = [ca, cb].map(function (k) { return Math.min.apply(null, m.villages.map(function (v) { return dist(v, k, n); })); });
    if (Math.abs(near[0] - near[1]) > 1) return 'nearest village differs';
    var side = [0, 0];
    m.villages.forEach(function (v) { var a = dist(v, ca, n), b = dist(v, cb, n); if (a < b) side[0]++; else if (b < a) side[1]++; });
    if (Math.abs(side[0] - side[1]) > 1) return 'villages per side differ';
    var minV = n === 11 ? 6 : 9;
    if (m.villages.length < minV) return 'too few villages';
    // Every village can be reached on foot from one capital or after Climbing or Sailing: no check;
    // but at least 2 villages per capital must be reachable over field and forest.
    var reach = [ca, cb].map(function (k) { return m.villages.filter(function (v) { return landPath(m.t, n, k, v); }).length; });
    if (reach[0] < 2 || reach[1] < 2) return 'villages not reachable';
    return null;
  }
  function generate(seed, n) {
    var rand = mulberry32((seed * 2654435761 + n * 97) >>> 0), m, why;
    for (var attempt = 1; attempt <= 400; attempt++) {
      m = build(rand, n);
      why = unfair(m);
      if (!why) { m.attempt = attempt; return m; }
    }
    m.attempt = -1; m.why = why;
    return m;
  }

  // ---- state ----
  function config(c) {
    c = c || {};
    return { size: c.size === 'medium' ? 'medium' : 'small', limit: LIMITS.indexOf(+c.limit) >= 0 ? +c.limit : 30 };
  }
  function create(cfg, seed) {
    cfg = config(cfg);
    var n = SIZES[cfg.size];
    if (seed == null) seed = randomSeed();
    var m = generate(seed, n), N = n * n;
    var nameOrder = NAMES.slice(), nr = mulberry32(seed + 7);
    for (var x = nameOrder.length - 1; x > 0; x--) { var y = Math.floor(nr() * (x + 1)), z = nameOrder[x]; nameOrder[x] = nameOrder[y]; nameOrder[y] = z; }
    var st = {
      v: 1, seed: seed, code: code(seed, n), cfg: cfg, n: n, limit: cfg.limit,
      t: m.t, res: m.res, round: 1, turn: 0, phase: 'play', winner: null, reason: null,
      cities: [], units: [], terr: new Array(N).fill(-1), nextId: 1, pending: [],
      players: [0, 1].map(function () { return { stars: START_STARS, techs: [], seen: new Array(N).fill(0), mem: {}, kills: 0, lost: 0 }; }),
      log: [[], []], best: [1, 1]
    };
    var k = 0;
    m.caps.forEach(function (at, p) {
      var c = { at: at, owner: p, level: 1, pop: 0, grown: 0, cap: true, wall: false, bonus: 0, name: nameOrder[k++] };
      st.cities.push(c);
      claim(st, c);
      st.units.push(newUnit(st, p, 'warrior', at, at));
    });
    m.villages.forEach(function (at) {
      st.cities.push({ at: at, owner: -1, level: 0, pop: 0, grown: 0, cap: false, wall: false, bonus: 0, name: nameOrder[k++ % nameOrder.length] });
    });
    st.units.forEach(function (u) { u.moved = false; u.acted = false; });
    look(st, 0); look(st, 1);
    return st;
  }
  function newUnit(st, p, type, at, home) {
    var d = UNITS[type];
    return { id: st.nextId++, p: p, type: type, at: at, hp: d.hp, home: home, moved: true, acted: true, born: st.round };
  }
  function claim(st, c) {
    var idx = st.cities.indexOf(c);
    if (st.terr[c.at] === -1 || st.cities[st.terr[c.at]] && st.cities[st.terr[c.at]].owner === -1) st.terr[c.at] = idx;
    around(c.at, st.n, 1).forEach(function (j) { if (st.terr[j] === -1) st.terr[j] = idx; });
  }

  // ---- lookups ----
  function cityAt(st, i) { for (var k = 0; k < st.cities.length; k++) if (st.cities[k].at === i) return st.cities[k]; return null; }
  function unitAt(st, i) { for (var k = 0; k < st.units.length; k++) if (st.units[k].at === i) return st.units[k]; return null; }
  function unitById(st, id) { for (var k = 0; k < st.units.length; k++) if (st.units[k].id === id) return st.units[k]; return null; }
  function has(st, p, tech) { return !tech || st.players[p].techs.indexOf(tech) >= 0; }
  function citiesOf(st, p) { return st.cities.filter(function (c) { return c.owner === p; }); }
  function unitsOf(st, p) { return st.units.filter(function (u) { return u.p === p; }); }
  function ownerOf(st, i) { var k = st.terr[i]; return k >= 0 ? st.cities[k].owner : -1; }
  function tech(id) { for (var k = 0; k < TECHS.length; k++) if (TECHS[k].id === id) return TECHS[k]; return null; }
  // A unit's stats where it stands: on water it is a Raft.
  function stats(st, u, at) {
    var d = UNITS[u.type], here = at == null ? u.at : at;
    if (isWater(st.t[here])) return { name: 'Raft', atk: BOAT.atk, def: BOAT.def, move: BOAT.move, range: BOAT.range, hp: d.hp, boat: true };
    return { name: d.name, atk: d.atk, def: d.def, move: d.move, range: d.range, hp: d.hp, boat: false };
  }
  function need(level) { return level + 1; }
  function cap(c) { return c.level + 1; }
  function homed(st, c) { return st.units.filter(function (u) { return u.home === c.at && u.p === c.owner; }).length; }
  function income(st, p) {
    return citiesOf(st, p).reduce(function (s, c) { return s + c.level + 1 + c.bonus + (c.cap && c.owner === p ? 1 : 0); }, 0);
  }
  function techCost(st, p, id) { var d = tech(id); return d.tier * (citiesOf(st, p).length + 2) + 2; }
  function score(st, p) {
    var cs = citiesOf(st, p);
    return cs.length * 20 + cs.reduce(function (s, c) { return s + c.grown; }, 0) * 5 +
      st.players[p].techs.length * 10 + unitsOf(st, p).length * 3;
  }

  // ---- fog of war ----
  function visible(st, p) {
    var v = new Array(st.n * st.n).fill(0);
    function mark(at, rad) { v[at] = 1; around(at, st.n, rad).forEach(function (j) { v[j] = 1; }); }
    st.units.forEach(function (u) { if (u.p === p) mark(u.at, VISION + (st.t[u.at] === 'm' ? 1 : 0)); });
    st.cities.forEach(function (c) { if (c.owner === p) mark(c.at, VISION); });
    return v;
  }
  // Mark what player p sees now as seen, and remember the cities and resources there.
  function look(st, p) {
    var v = visible(st, p), pl = st.players[p], fresh = 0;
    for (var i = 0; i < v.length; i++) {
      if (!v[i]) continue;
      if (!pl.seen[i]) { pl.seen[i] = 1; fresh++; }
      var c = cityAt(st, i);
      pl.mem[i] = { r: st.res[i], c: c ? { o: c.owner, l: c.level, cap: c.cap, w: c.wall } : null, o: ownerOf(st, i) };
    }
    return fresh;
  }
  function seenEnemies(st, p) {
    var v = visible(st, p);
    return st.units.filter(function (u) { return u.p !== p && v[u.at]; }).map(function (u) { return u.id; }).sort().join();
  }

  // ---- movement ----
  // Squares unit u can move to this turn: { cell: steps } (not counting its own square).
  function reach(st, u) {
    var out = {};
    if (!u || u.moved || u.acted || u.p !== st.turn || st.phase !== 'play') return out;
    var n = st.n, p = u.p, s = stats(st, u), vis = visible(st, p);
    var enemyNear = new Array(n * n).fill(0);
    st.units.forEach(function (e) { if (e.p !== p && vis[e.at]) around(e.at, n, 1).forEach(function (j) { enemyNear[j] = 1; }); });
    var best = {}; best[u.at] = s.move;
    var q = [[u.at, s.move]];
    while (q.length) {
      var cur = q.shift(), at = cur[0], left = cur[1];
      if (left <= 0) continue;
      var fromW = isWater(st.t[at]);
      around(at, n, 1).forEach(function (j) {
        if (!vis[j] || unitAt(st, j)) return;
        var t = st.t[j], toW = isWater(t), stop = false;
        if (t === 'm') { if (!has(st, p, 'climbing')) return; stop = true; }
        if (t === 'w') stop = true;
        if (t === 's' && !has(st, p, 'sailing')) return;
        if (t === 'o' && !(has(st, p, 'navigation') && fromW)) return;
        if (toW !== fromW) stop = true;          // going on or off the water
        if (enemyNear[j]) stop = true;
        var rest = stop ? 0 : left - 1;
        if (best[j] != null && best[j] >= rest) return;
        best[j] = rest;
        out[j] = s.move - left + 1;
        q.push([j, rest]);
      });
    }
    return out;
  }
  // Move unit id to cell `to`. Returns { ok, revealed } (revealed: new squares or enemy units came into view).
  function move(st, id, to) {
    var u = unitById(st, id);
    if (!u || st.pending.length || !reach(st, u)[to]) return { ok: false };
    var before = seenEnemies(st, u.p);
    u.at = to; u.moved = true;
    var fresh = look(st, u.p);
    return { ok: true, revealed: fresh > 0 || seenEnemies(st, u.p) !== before };
  }

  // ---- combat ----
  function defBonus(st, d) {
    var c = cityAt(st, d.at);
    if (c && c.owner === d.p) return c.wall ? 2.5 : 1.5;
    var t = st.t[d.at];
    return t === 'w' || t === 'm' ? 1.5 : 1;
  }
  function strength(base, hp, max) { return base * (1 + hp / max) / 2; }
  // The fight a attacking d would give, without changing anything.
  function forecast(st, a, d) {
    var sa = stats(st, a), sd = stats(st, d);
    var A = strength(sa.atk, a.hp, sa.hp), D = strength(sd.def, d.hp, sd.hp) * defBonus(st, d);
    var hit = Math.max(1, Math.round(8 * A / (A + D))), left = Math.max(0, d.hp - hit), back = 0;
    if (left > 0 && dist(a.at, d.at, st.n) <= sd.range) {
      var D2 = strength(sd.def, left, sd.hp) * defBonus(st, d);
      back = Math.round(4 * D2 / (A + D2));
    }
    return { hit: hit, back: back, kills: left === 0, dies: back >= a.hp };
  }
  function targets(st, u) {
    if (!u || u.acted || u.p !== st.turn || st.phase !== 'play') return [];
    var vis = visible(st, u.p), r = stats(st, u).range;
    return st.units.filter(function (e) { return e.p !== u.p && vis[e.at] && dist(e.at, u.at, st.n) <= r; }).map(function (e) { return e.at; });
  }
  function attack(st, id, at) {
    var a = unitById(st, id), d = unitAt(st, at);
    if (!a || !d || st.pending.length || targets(st, a).indexOf(at) < 0) return { ok: false };
    var f = forecast(st, a, d);
    d.hp -= f.hit;
    a.acted = true; a.moved = true;
    var where = cellName(at, st.n);
    if (d.hp <= 0) {
      st.units.splice(st.units.indexOf(d), 1);
      st.players[a.p].kills++; st.players[d.p].lost++;
      st.log[d.p].push('Your ' + UNITS[d.type].name + ' at ' + where + ' was defeated.');
    } else {
      a.hp -= f.back;
      st.log[d.p].push('Your ' + UNITS[d.type].name + ' at ' + where + ' was attacked: \u2212' + f.hit + (f.back ? ', it struck back \u2212' + f.back : '') + '.');
      if (a.hp <= 0) { st.units.splice(st.units.indexOf(a), 1); st.players[d.p].kills++; st.players[a.p].lost++; }
    }
    look(st, a.p);
    return { ok: true, hit: f.hit, back: d.hp > 0 ? f.back : 0, killed: d.hp <= 0, died: a.hp <= 0 };
  }

  // ---- capture, cities ----
  function canCapture(st, u) {
    if (!u || u.moved || u.acted || u.p !== st.turn || st.phase !== 'play' || st.pending.length) return false;
    if (isWater(st.t[u.at])) return false;
    var c = cityAt(st, u.at);
    return !!c && c.owner !== u.p;
  }
  function capture(st, id) {
    var u = unitById(st, id);
    if (!canCapture(st, u)) return { ok: false };
    var c = cityAt(st, u.at), was = c.owner;
    u.moved = u.acted = true;
    if (was === -1) { c.owner = u.p; c.level = 1; c.pop = 0; }
    else {
      c.owner = u.p;
      st.log[was].push(c.name + (c.cap ? ' (your capital)' : '') + ' was captured.');
    }
    // The city's land goes with it; it also claims free land next to it.
    var idx = st.cities.indexOf(c);
    st.terr[c.at] = idx;
    claim(st, c);
    look(st, u.p);
    var best = citiesOf(st, u.p).length;
    if (best > st.best[u.p]) st.best[u.p] = best;
    if (was >= 0 && c.cap) end(st, u.p, 'capital');
    else if (was >= 0 && !citiesOf(st, was).length) end(st, u.p, 'cities');
    return { ok: true, village: was === -1, city: c, from: was };
  }
  function grow(st, c, k) {
    var ups = 0;
    c.pop += k; c.grown += k;
    while (c.pop >= need(c.level)) { c.pop -= need(c.level); c.level++; ups++; st.pending.push(c.at); }
    return ups;
  }
  function canHarvest(st, p, i) {
    var r = RES[st.res[i]];
    if (!r || st.phase !== 'play' || st.turn !== p || st.pending.length) return false;
    if (ownerOf(st, i) !== p || !visible(st, p)[i] || !has(st, p, r.tech)) return false;
    return st.players[p].stars >= r.cost;
  }
  function harvest(st, i) {
    var p = st.turn;
    if (!canHarvest(st, p, i)) return { ok: false };
    var r = RES[st.res[i]], c = st.cities[st.terr[i]];
    st.players[p].stars -= r.cost;
    st.res[i] = '';
    var ups = grow(st, c, r.pop);
    look(st, p);
    return { ok: true, city: c, levelUp: ups > 0 };
  }
  // The level-up reward for the first pending city: 'stars' (+1 star a turn), 'unit' (a free
  // Spear) or 'wall' (city wall, once).
  function rewards(st) {
    if (!st.pending.length) return [];
    var c = cityAt(st, st.pending[0]);
    return [{ id: 'stars', ok: true }, { id: 'unit', ok: freeSpot(st, c) >= 0 }, { id: 'wall', ok: !c.wall }];
  }
  function freeSpot(st, c) {
    if (!unitAt(st, c.at)) return c.at;
    var ring = around(c.at, st.n, 1).filter(function (j) { return !unitAt(st, j) && !isWater(st.t[j]) && (st.t[j] !== 'm' || has(st, c.owner, 'climbing')); });
    return ring.length ? ring[0] : -1;
  }
  function reward(st, id) {
    var r = rewards(st).filter(function (x) { return x.id === id && x.ok; })[0];
    if (!r) return { ok: false };
    var c = cityAt(st, st.pending.shift());
    if (id === 'stars') c.bonus++;
    if (id === 'wall') c.wall = true;
    if (id === 'unit') { var u = newUnit(st, c.owner, 'warrior', freeSpot(st, c), c.at); u.home = -1; st.units.push(u); look(st, c.owner); }
    return { ok: true, city: c };
  }
  function canTrain(st, at, type) {
    var c = cityAt(st, at), d = UNITS[type], p = st.turn;
    if (!c || !d || c.owner !== p || st.phase !== 'play' || st.pending.length) return false;
    if (unitAt(st, at) || homed(st, c) >= cap(c) || !has(st, p, d.tech)) return false;
    return st.players[p].stars >= d.cost;
  }
  function train(st, at, type) {
    if (!canTrain(st, at, type)) return { ok: false };
    var p = st.turn, u = newUnit(st, p, type, at, at);
    st.players[p].stars -= UNITS[type].cost;
    st.units.push(u);
    look(st, p);
    return { ok: true, unit: u };
  }
  function canResearch(st, id) {
    var d = tech(id), p = st.turn;
    if (!d || st.phase !== 'play' || st.pending.length || st.players[p].techs.indexOf(id) >= 0) return false;
    if (d.needs && !has(st, p, d.needs)) return false;
    return st.players[p].stars >= techCost(st, p, id);
  }
  function research(st, id) {
    if (!canResearch(st, id)) return { ok: false };
    var p = st.turn;
    st.players[p].stars -= techCost(st, p, id);
    st.players[p].techs.push(id);
    return { ok: true };
  }

  // ---- turns and the end ----
  function end(st, w, reason) { st.phase = 'over'; st.winner = w; st.reason = reason; }
  function endTurn(st) {
    if (st.phase !== 'play' || st.pending.length) return { ok: false };
    var p = st.turn, o = 1 - p;
    // Units that did nothing this turn heal: 2, or 4 in one of their own cities.
    st.units.forEach(function (u) {
      if (u.p !== p || u.moved || u.acted) return;
      var c = cityAt(st, u.at), max = UNITS[u.type].hp;
      u.hp = Math.min(max, u.hp + (c && c.owner === p ? 4 : 2));
    });
    if (p === 1) {
      if (st.limit && st.round >= st.limit) {
        var a = score(st, 0), b = score(st, 1);
        end(st, a === b ? -1 : a > b ? 0 : 1, 'score');
        return { ok: true, over: true };
      }
      st.round++;
    }
    st.turn = o;
    st.log[o] = st.log[o] || [];
    var gain = st.round > 1 ? income(st, o) : 0;
    st.players[o].stars += gain;
    st.units.forEach(function (u) { if (u.p === o) { u.moved = false; u.acted = false; } });
    look(st, o);
    return { ok: true, gain: gain };
  }
  function resign(st, p) { if (st.phase === 'play') end(st, 1 - p, 'resign'); }
  function clearLog(st, p) { st.log[p] = []; }

  // ---- save / load ----
  function restore(g) {
    try {
      if (!g || g.v !== 1 || !parseCode(g.code)) return null;
      var n = SIZES[g.cfg && g.cfg.size === 'medium' ? 'medium' : 'small'], N = n * n;
      if (g.n !== n || !Array.isArray(g.t) || g.t.length !== N || !Array.isArray(g.res) || g.res.length !== N) return null;
      if (!Array.isArray(g.cities) || !Array.isArray(g.units) || !Array.isArray(g.players) || g.players.length !== 2) return null;
      if (g.t.some(function (x) { return !TERRAIN[x]; })) return null;
      if (g.units.some(function (u) { return !UNITS[u.type] || !(u.at >= 0 && u.at < N) || !(u.p === 0 || u.p === 1); })) return null;
      if (g.phase !== 'play' && g.phase !== 'over') return null;
      if (!(g.turn === 0 || g.turn === 1)) return null;
      g.pending = Array.isArray(g.pending) ? g.pending : [];
      g.log = Array.isArray(g.log) ? g.log : [[], []];
      g.best = Array.isArray(g.best) ? g.best : [1, 1];
      return g;
    } catch (e) { return null; }
  }

  var Kingdoms = {
    UNITS: UNITS, UNIT_ORDER: UNIT_ORDER, BOAT: BOAT, TECHS: TECHS, BRANCHES: BRANCHES, RES: RES, TERRAIN: TERRAIN,
    SIZES: SIZES, LIMITS: LIMITS, VISION: VISION,
    mulberry32: mulberry32, code: code, parseCode: parseCode, randomSeed: randomSeed, generate: generate, unfair: unfair,
    rc: rc, dist: dist, around: around, cellName: cellName, isWater: isWater, landPath: landPath,
    config: config, create: create, cityAt: cityAt, unitAt: unitAt, unitById: unitById, has: has, citiesOf: citiesOf,
    unitsOf: unitsOf, ownerOf: ownerOf, tech: tech, stats: stats, need: need, cap: cap, homed: homed, income: income,
    techCost: techCost, score: score, visible: visible, look: look, reach: reach, move: move, forecast: forecast,
    targets: targets, attack: attack, canCapture: canCapture, capture: capture, canHarvest: canHarvest, harvest: harvest,
    rewards: rewards, reward: reward, canTrain: canTrain, train: train, canResearch: canResearch, research: research,
    endTurn: endTurn, resign: resign, clearLog: clearLog, restore: restore, defBonus: defBonus
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kingdoms;
  else root.Kingdoms = Kingdoms;
})(typeof window !== 'undefined' ? window : globalThis);
