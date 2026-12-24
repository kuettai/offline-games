// Pip Climb rules, part 6: floor maps, a new run, the deep floor, XP steps, gear order, entering a room. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, FOES = priv.FOES, T = priv.T, X = priv.X, arms = priv.arms, cardOf = priv.cardOf,
      d4Gain = priv.d4Gain, mix = priv.mix, noGain = priv.noGain, stream = priv.stream;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function endRun() { return priv.endRun.apply(this, arguments); }   // in a later part
  function honeCan() { return priv.honeCan.apply(this, arguments); }   // in a later part
  function nextFloor() { return priv.nextFloor.apply(this, arguments); }   // in a later part
  function offer() { return priv.offer.apply(this, arguments); }   // in a later part
  function restOffer() { return priv.restOffer.apply(this, arguments); }   // in a later part
  function startFight() { return priv.startFight.apply(this, arguments); }   // in a later part
  function temperCan() { return priv.temperCan.apply(this, arguments); }   // in a later part
  // ---- floor map ----
  // v1.40.0: a branching map on every floor, from the seed (Slay the Spire style). v1.47.0: always 6 rows:
  // row 0 the start (1 room, a fight), rows 1-4 have 2 or 3 rooms each, row 5 the boss (1 room).
  // Every way up is 6 rooms. Room ids go row by row, left to right: 0 is the start, the boss the last.
  // Links: the start to every row 1 room, every row 4 room to the boss. Between middle rows each room
  // links to 1 or 2 rooms of the next row, straight ahead or one step to the side (by drawn place,
  // rows centred), lines never cross, every room has a way in. A shape whose middle rows fall into
  // two lanes that never meet is drawn again (D.oneLane).
  D.MAP_V = 4;              // s.mapV: the map a save was made on (none: the v1.39 diamond; 2: the v1.40 5-row map; 3: v1.47-v1.169, kept)
  D.MAP_W = 300;            // the map's drawing box (index.html viewBox 0 0 300 400)
  D.MAP_H = 400;
  D.ROW_Y = [360, 295, 230, 165, 97, 30];
  D.MID = [1, 2, 3, 4];     // the middle rows (2 or 3 rooms each)
  D.ROW_GAP = { 1: 0, 2: 130, 3: 95 };   // room spacing in a row of 1, 2, 3 rooms
  D.MAP_BATTLES = 4;        // some way up has this many battles (floorMap)
  D.MAP_JITTER = 5;         // v1.47.0 (issue #12): a room's seeded offset from its grid place, -5..5 on x and y
  // Every legal link set from a row of x rooms to a row of y rooms: [[i, j], ...] (i in the row below).
  function linkSets(x, y) {
    var px = function (i, k) { return i - (k - 1) / 2; }, cand = [], out = [];
    for (var i = 0; i < x; i++) for (var j = 0; j < y; j++) if (Math.abs(px(i, x) - px(j, y)) <= 1.5) cand.push([i, j]);
    for (var mask = 1; mask < (1 << cand.length); mask++) {
      var e = cand.filter(function (_, k) { return (mask >> k) & 1; }), od = [], id = [], ok = true;
      e.forEach(function (l) { od[l[0]] = (od[l[0]] || 0) + 1; id[l[1]] = (id[l[1]] || 0) + 1; });
      for (i = 0; i < x; i++) if (!(od[i] >= 1 && od[i] <= 2)) ok = false;
      for (j = 0; j < y; j++) if (!(id[j] >= 1)) ok = false;
      e.forEach(function (p) { e.forEach(function (q) { if (p[0] < q[0] && p[1] > q[1]) ok = false; }); });
      if (ok) out.push(e);
    }
    return out;
  }
  D.LINKS = { 22: linkSets(2, 2), 23: linkSets(2, 3), 32: linkSets(3, 2), 33: linkSets(3, 3) };   // 3, 3, 5, 10
  // True if the middle rows (1-4) are one piece: no two lanes that never meet.
  function oneLane(rows, edges) {
    var mid = [].concat.apply([], D.MID.map(function (k) { return rows[k]; })), up = {};
    mid.forEach(function (n) { up[n] = n; });
    var f = function (n) { while (up[n] !== n) n = up[n]; return n; };
    edges.forEach(function (e) { if (up[e[0]] != null && up[e[1]] != null) up[f(e[0])] = f(e[1]); });
    return mid.every(function (n) { return f(n) === f(mid[0]); });
  }
  D.oneLane = oneLane;
  // { rows: [[ids]] x6, edges: [[from, to]], boss: id, pos: [[x, y]] by id }. Same seed and floor, same shape.
  D.floorShape = function (seed, floor, v) {
    if ((v || D.MAP_V) >= 4) return shape4(seed, floor);
    var r = stream(mix(seed, 15, floor)), rows, edges, B = D.ROW_Y.length - 1;
    for (var tries = 0; tries < 60; tries++) {
      var size = [1], id = 0, last = tries === 59;
      D.MID.forEach(function () { size.push(r() < 0.5 ? 2 : 3); });
      size.push(1);
      if (last) size = [1, 2, 3, 3, 2, 1];   // shortcut: never seen (a split 60 times running); a plain diamond
      rows = size.map(function (k) { var row = []; for (var i = 0; i < k; i++) row.push(id++); return row; });
      edges = [];
      rows[1].forEach(function (n) { edges.push([0, n]); });
      for (var row = 1; row < B - 1; row++) {
        var sets = D.LINKS[size[row] * 10 + size[row + 1]], set = last ? sets[sets.length - 1] : sets[Math.floor(r() * sets.length)];
        set.forEach(function (l) { edges.push([rows[row][l[0]], rows[row + 1][l[1]]]); });
      }
      rows[B - 1].forEach(function (n) { edges.push([n, rows[B][0]]); });
      if (oneLane(rows, edges)) break;
    }
    edges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return { rows: rows, edges: edges, boss: rows[B][0], pos: placeRooms(seed, floor, rows) };
  };
  function placeRooms(seed, floor, rows) {
    var pos = [];
    // v1.47.0 (issue #12): each room sits a seeded -5..5 off its grid place on x and y (its own stream 18, so the
    // shape draw above is unchanged), so the map looks less like a grid. Rooms stay 55+ apart; tap boxes do not overlap.
    var jr = stream(mix(seed, 18, floor)), J = D.MAP_JITTER;
    rows.forEach(function (ids, k) {
      ids.forEach(function (n, i) {
        var dx = Math.floor(jr() * (2 * J + 1)) - J, dy = Math.floor(jr() * (2 * J + 1)) - J;
        pos[n] = [D.MAP_W / 2 + (i - (ids.length - 1) / 2) * D.ROW_GAP[ids.length] + dx, D.ROW_Y[k] + dy];
      });
    });
    return pos;
  }
  // v1.173.0 map 4 (richer forks): the same 6 rows, but each pair of rows takes a link set with the most links
  // (x + y - 1: every room that can fork does), and the shape is drawn again until at least D.FORK_MIN of the
  // rooms in rows 1-3 (the ones with a row of 2-3 rooms ahead) lead to 2 next rooms. Its own stream (30).
  D.FORK_MIN = 0.6;
  D.LINKS_MAX = {};
  Object.keys(D.LINKS).forEach(function (k) {
    var most = Math.max.apply(null, D.LINKS[k].map(function (e) { return e.length; }));
    D.LINKS_MAX[k] = D.LINKS[k].filter(function (e) { return e.length === most; });
  });
  // Share of rooms in rows 1-3 that lead to 2+ next rooms.
  D.forkShare = function (sh) {
    var ids = [].concat(sh.rows[1], sh.rows[2], sh.rows[3]);
    return ids.filter(function (n) { return D.next(sh, n).length >= 2; }).length / ids.length;
  };
  function shape4(seed, floor) {
    var r = stream(mix(seed, 30, floor)), rows, edges, B = D.ROW_Y.length - 1;
    for (var tries = 0; tries < 60; tries++) {
      var size = [1], id = 0;
      D.MID.forEach(function () { size.push(r() < 0.5 ? 2 : 3); });
      size.push(1);
      if (tries === 59) size = [1, 2, 3, 3, 3, 1];   // shortcut: a fallback never seen in 2,000 floors; 7 of 9 rooms fork
      rows = size.map(function (k) { var row = []; for (var i = 0; i < k; i++) row.push(id++); return row; });
      edges = [];
      rows[1].forEach(function (n) { edges.push([0, n]); });
      for (var row = 1; row < B - 1; row++) {
        var sets = D.LINKS_MAX[size[row] * 10 + size[row + 1]], set = sets[Math.floor(r() * sets.length)];
        set.forEach(function (l) { edges.push([rows[row][l[0]], rows[row + 1][l[1]]]); });
      }
      rows[B - 1].forEach(function (n) { edges.push([n, rows[B][0]]); });
      if (D.forkShare({ rows: rows, edges: edges }) >= D.FORK_MIN - 1e-9) break;
    }
    edges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return { rows: rows, edges: edges, boss: rows[B][0], pos: placeRooms(seed, floor, rows) };
  };
  // The rooms a link leads to from room `node` of map m (a floorMap or floorShape).
  D.next = function (m, node) {
    return m.edges.filter(function (e) { return e[0] === node; }).map(function (e) { return e[1]; });
  };
  // The rooms that link into room `node`.
  D.prev = function (m, node) {
    return m.edges.filter(function (e) { return e[1] === node; }).map(function (e) { return e[0]; });
  };

  // { rows, edges, boss, pos (floorShape), types, foes (foe id or null), starts (foe offsets), keys (a foe carries a key) }, by room id.
  // Types: fight, elite (one a floor, in rows 2-4), chest (needs a key), rest, event (v1.47.0), boss.
  // v1.47.0 rows: row 1 fight or chest; rows 2-3 fight, chest or camp (1 camp at most); row 4 at least one camp;
  // a fight in every middle row. Then the events (D.eventRooms, their own stream), then the elite.
  // v1.173.0 map 4 room types. Drawn as map 3 (same kinds and row rules, then the events), up to 40 times, keeping the
  // first draw with no faults (else the one with fewest). Faults: a fork whose next rooms are all one kind; on floor 1,
  // a way that opens with 3 battles; no safe lane (a way up with a camp and no elite). The first elite is the risk lane:
  // a fight or chest in row 2 or 3 with a chest ahead (its key opens it). Level 3: the 2nd elite as map 3 (rows 1-3).
  function battle(t) { return t === 'fight' || t === 'elite'; }
  D.mapFaults = function (sh, types, floor) {
    var bad = 0, B = sh.boss;
    [0].concat(sh.rows[1], sh.rows[2], sh.rows[3]).forEach(function (n) {
      var nx = D.next(sh, n);
      if (nx.length >= 2 && nx.every(function (x) { return types[x] === types[nx[0]]; })) bad++;
    });
    if (floor === 1) sh.rows[1].forEach(function (n) {
      if (battle(types[n]) && D.next(sh, n).some(function (x) { return battle(types[x]); })) bad += 10;
    });
    var safe = function (n, camp) {
      if (types[n] === 'elite') return false;
      if (n === B) return camp;
      return D.next(sh, n).some(function (x) { return safe(x, camp || types[n] === 'rest'); });
    };
    if (!safe(0, false)) bad += 10;
    // Loot: no way up passes more than D.CHESTS_A_WAY chests (map 3: 83% of floors had 1 at most), so more forks
    // mean more choice, not more gear.
    var chests = function (n) { return n === B ? 0 : (types[n] === 'chest' ? 1 : 0) + Math.max.apply(null, D.next(sh, n).map(chests)); };
    bad += 5 * Math.max(0, chests(0) - D.CHESTS_A_WAY);
    return bad;
  };
  var T4_CACHE = new Map();
  // Map 4 odds: row 1 fight / chest; rows 2-4 fight / chest / camp (the rest); a calm floor-1 room camp / chest. Fewer
  // chests than map 3's draw (0.6, then 0.5 / 0.25 / 0.25), as the 2-kind forks and the risk lane add chests (sims: PR.md).
  // v1.173.0 Nock (the user: 'divide by 2 and round up'): what a die on Nock adds to the next bow shot, before Nock+'s +1.
  // The one place for it (the user may still pick half +1, or the die capped at +4: { div: 1, add: 0, cap: 4 }); the card
  // text (CARDS.nock), tools/dice-words.txt and How to play name it in words, so change them with it.
  D.NOCK = { div: 2, add: 0, cap: 99 };
  D.nockOf = function (v) { return Math.min(D.NOCK.cap, Math.ceil(v / D.NOCK.div) + D.NOCK.add); };
  D.ELITE_HP4 = 1.2;   // map 4: an elite has 20% more health (the risk lane pays; sims: offline-apps-design/pip-map-forks/PR.md)
  D.KEY4 = 0.4;   // a fight carries a key 2 times in 5, as on map 3 (0.25 and 0 screened: no change, PR.md)
  D.CHESTS_A_WAY = 1;
  D.MAP4_P = { row1: 0.75, fight: 0.55, chest: 0.12, calmRest: 0.7 };
  function types4(seed, floor, level, sh, r) {
    var top = D.MID[D.MID.length - 1], best = null, P = D.MAP4_P;
    function pickType(row) {
      var x = r();
      if (row === 1) return x < P.row1 ? 'fight' : 'chest';
      return x < P.fight ? 'fight' : x < P.fight + P.chest ? 'chest' : 'rest';
    }
    for (var pass = 0; pass < 40; pass++) {
      var types = ['fight'];
      D.MID.forEach(function (row) {
        var ids = sh.rows[row], t;
        // Floor 1, row 2: a room after a row-1 fight is no fight (the start, a fight, a fight is the most in a row).
        var calm = ids.map(function (n) { return floor === 1 && row === 2 && D.prev(sh, n).some(function (x) { return types[x] === 'fight'; }); });
        for (var tries = 0; tries < 50; tries++) {
          t = ids.map(function (n, i) { var x = pickType(row); return calm[i] && x === 'fight' ? (r() < P.calmRest ? 'rest' : 'chest') : x; });
          var fights = t.filter(function (x) { return x === 'fight'; }).length, rests = t.filter(function (x) { return x === 'rest'; }).length;
          if ((fights < 1 && calm.indexOf(false) >= 0) || (row < top && rests > 1) || (row === top && rests < 1)) continue;
          break;
        }
        if (tries === 50) t = ids.map(function (_, i) { return i === 0 ? 'fight' : row === top ? 'rest' : 'chest'; });
        ids.forEach(function (id, i) { types[id] = t[i]; });
      });
      types[sh.boss] = 'boss';
      if (mostFrom({ edges: sh.edges, boss: sh.boss, types: types }, 0) < D.MAP_BATTLES) continue;
      var evs = D.eventRooms(seed, floor, sh, types);
      if (!Object.keys(evs).length) continue;
      // Floor 1: no elite that makes a way open with 3 battles.
      var calm3 = function (n) {
        if (floor !== 1) return true;
        if (sh.rows[1].indexOf(n) >= 0) return !D.next(sh, n).some(function (x) { return battle(types[x]); });
        return sh.rows[2].indexOf(n) < 0 || !D.prev(sh, n).some(function (x) { return battle(types[x]); });
      };
      var lane = sh.rows[2].concat(sh.rows[3]).filter(function (n) {
        return (types[n] === 'fight' || types[n] === 'chest') && calm3(n) && D.next(sh, n).some(function (x) { return types[x] === 'chest'; });
      }), bad = lane.length ? 0 : 100;
      if (!lane.length) lane = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
      var el = lane[Math.floor(r() * lane.length)];
      types[el] = 'elite';
      if (D.lvFix(level || 0) >= 3 && level !== D.ZEN) {   // the 2nd elite never takes the lane's chest
        var can = sh.rows[1].concat(sh.rows[2], sh.rows[3]).filter(function (n) { return (types[n] === 'fight' || types[n] === 'chest') && calm3(n) && D.next(sh, el).indexOf(n) < 0; });
        if (can.length) types[can[Math.floor(r() * can.length)]] = 'elite';
      }
      bad += D.mapFaults(sh, types, floor);
      if (!best || bad < best.bad) best = { types: types, evs: evs, bad: bad };
      if (!bad) break;
    }
    return best;
  }
  D.floorMap = function (seed, floor, level, road, v) {
    v = v || D.MAP_V;
    var sh = D.floorShape(seed, floor, v), N = sh.boss + 1, top = D.MID[D.MID.length - 1];
    var r = stream(mix(seed, v >= 4 ? 31 : 1, floor)), types = [], foes = [], starts = [], keys = [], evs;
    if (v >= 4) {
      // shortcut: map 4 types take ~7 draws, and a run asks for its map many times, so the last 64 are kept (types4 reads
      // only the seed, floor, the level 3 elite and the map rules); then r is moved on as the draws did.
      var two = D.lvFix(level || 0) >= 3 && level !== D.ZEN, ck = seed + '|' + floor + '|' + two, t4 = T4_CACHE.get(ck);
      if (!t4) { var cnt = 0; t4 = types4(seed, floor, level, sh, function () { cnt++; return r(); }); t4.n = cnt; T4_CACHE.set(ck, t4); if (T4_CACHE.size > 64) T4_CACHE.delete(T4_CACHE.keys().next().value); }
      else for (var skip = 0; skip < t4.n; skip++) r();
      types = t4.types.slice(); evs = Object.assign({}, t4.evs);
    }
    else {
    function pickType(row) {
      var x = r();
      if (row === 1) return x < 0.6 ? 'fight' : 'chest';
      return x < 0.5 ? 'fight' : x < 0.75 ? 'chest' : 'rest';
    }
    // v1.40.0: drawn again until some way up has D.MAP_BATTLES battles (the start fight counts), so the
    // boss door (D.GATE, 4 at most) always fits. A fixed number, not D.GATE: the map never moves with the door.
    for (var pass = 0; pass < 20; pass++) {
      types = ['fight'];
      D.MID.forEach(function (row) {
        var ids = sh.rows[row], t;
        for (var tries = 0; tries < 50; tries++) {
          t = ids.map(function () { return pickType(row); });
          var fights = t.filter(function (x) { return x === 'fight'; }).length;
          var rests = t.filter(function (x) { return x === 'rest'; }).length;
          if (fights < 1) continue;
          if (row < top && rests > 1) continue;
          if (row === top && rests < 1) continue;
          break;
        }
        if (tries === 50) t = ids.map(function (_, i) { return i === 0 ? 'fight' : row === top ? 'rest' : 'chest'; });
        ids.forEach(function (id, i) { types[id] = t[i]; });
      });
      types[sh.boss] = 'boss';
      if (mostFrom({ edges: sh.edges, boss: sh.boss, types: types }, 0) < D.MAP_BATTLES) continue;
      // v1.47.0: and until an event room fits (D.eventRooms turns fights or chests into events).
      evs = D.eventRooms(seed, floor, sh, types);
      if (Object.keys(evs).length) break;
    }
    // One elite a floor: a fight or chest in rows 2-4 turns into it (never a camp or an event; each row has a fight).
    var can = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
    types[can[Math.floor(r() * can.length)]] = 'elite';
    // Level 3 (v1.89.0; was 4+): one more elite (rules level, so Zen is as Normal).
    if (D.lvFix(level || 0) >= 3 && level !== D.ZEN) {
      can = sh.rows[1].concat(sh.rows[2], sh.rows[3]).filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
      if (can.length) types[can[Math.floor(r() * can.length)]] = 'elite';
    }
    }   // map 3 types
    // Foes: the floor's four in a seeded order, round and round; the start room gets the
    // first, the weakest pair (index 0-1 of the order are drawn from the easier half).
    var pool = D.FLOOR_FOES[floor - 1].slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var k = 0;
    for (var n = 0; n < N; n++) {
      if (types[n] === 'fight' || types[n] === 'elite') foes[n] = pool[k++ % pool.length];
      else if (types[n] === 'boss') foes[n] = D.BOSSES[floor - 1];
      else foes[n] = null;
      starts[n] = foes[n] ? Math.floor(r() * FOES[foes[n]].moves.length) : 0;
    }
    // Keys: an elite always carries one, a fight 2 times in 5, a boss never.
    // v1.173.0: D.KEY4 for map 4 (the same 2 in 5).
    var kOdds = v >= 4 ? D.KEY4 : 0.4;
    for (n = 0; n < N; n++) keys[n] = types[n] === 'elite' || (types[n] === 'fight' && r() < kOdds);
    // Foe dice: level 2+, the new foes (D.NEW_FOES) take some battle rooms, on their own stream (20) after all of the
    // map's draws, so levels 0-1 and every room they do not take stay the same. The start room keeps its foe.
    var lv = level === D.ZEN ? 0 : D.lvFix(level || 0);
    if (lv >= 2) {
      var nr = stream(mix(seed, 20, floor, 99));
      for (n = 1; n < N; n++) {
        var nk = types[n] === 'fight' || types[n] === 'elite' || types[n] === 'boss' ? types[n] : null;
        if (!nk) continue;
        var nx = nr(), ny = nr(), nl = D.NEW_FOES[nk][floor].filter(function (id) { return lv >= D.NEW_LV[id]; });
        if (!nl.length || nx >= D.NEW_ODDS[nk]) continue;
        foes[n] = nl[Math.floor(ny * nl.length)]; starts[n] = Math.floor(nr() * FOES[foes[n]].moves.length);
      }
    }
    // v1.93.0 bosses-3: the floor's new boss (D.B3_BOSS) from level D.B3_LV, 1 in as many bosses as the pool has at this
    // level; its own stream (24), after every other draw, so the rest of the map stays the same.
    var b3 = D.B3_BOSS[floor];
    if (b3 && lv >= D.B3_LV[b3]) {
      var br = stream(mix(seed, 24, floor, 99)), bn = 2 + D.NEW_FOES.boss[floor].filter(function (id) { return lv >= 2 && lv >= D.NEW_LV[id]; }).length;
      if (br() < 1 / bn) { foes[sh.boss] = b3; starts[sh.boss] = Math.floor(br() * FOES[b3].moves.length); }
    }
    // v1.63.0 Bold Detour (gift): one fight in row 2 or 3 turns elite, on its own stream (19), after all the map's draws,
    // so the rest of the floor is the same. It keeps its foe and carries a key, as elites do.
    if (road) {
      var rf = sh.rows[2].concat(sh.rows[3]).filter(function (x) { return types[x] === 'fight'; });
      if (rf.length) { var rn = rf[Math.floor(stream(mix(seed, 19, floor))() * rf.length)]; types[rn] = 'elite'; keys[rn] = true; }
    }
    return { rows: sh.rows, edges: sh.edges, boss: sh.boss, pos: sh.pos, types: types, foes: foes, starts: starts, keys: keys, events: evs };
  };
  // v1.47.0 event rooms: floor 1 has 1, floors 2-3 have 1 or 2 (seeded), in rows 2-4. A fight or chest turns
  // into one; each row keeps a fight, two events never link to each other, and some way up still has
  // D.MAP_BATTLES battles. Their own stream (17), so events never move the room types, fights or rewards.
  // Which event: one seeded order for the whole run (no event twice in a run). Changes types; returns
  // { room id: event id }.
  D.EVENTS_A_FLOOR = [1, 2, 2];   // most events a floor (floor 2-3: 1 or 2)
  D.eventRooms = function (seed, floor, sh, types) {
    var r = stream(mix(seed, 17, floor)), want = floor === 1 ? 1 : 1 + (r() < 0.5 ? 1 : 0), out = {}, put = [];
    var ids = D.eventIds(), order = stream(mix(seed, 17, 0)), list = ids.slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(order() * (i + 1)), tmp = list[i]; list[i] = list[j]; list[j] = tmp; }
    var at = [0, 1, 3][floor - 1] || 0;
    var m = { edges: sh.edges, boss: sh.boss, types: types };
    for (var tries = 0; tries < 30 && put.length < want; tries++) {
      var can = [].concat(sh.rows[2], sh.rows[3], sh.rows[4]).filter(function (n) {
        if (types[n] !== 'fight' && types[n] !== 'chest') return false;
        if (put.some(function (p) { return D.next(m, p).indexOf(n) >= 0 || D.next(m, n).indexOf(p) >= 0; })) return false;
        var row = sh.rows.filter(function (rw) { return rw.indexOf(n) >= 0; })[0];
        return types[n] !== 'fight' || row.filter(function (x) { return types[x] === 'fight'; }).length > 1;
      });
      if (!can.length) break;
      var n = can[Math.floor(r() * can.length)], was = types[n];
      types[n] = 'event';
      if (mostFrom(m, 0) < D.MAP_BATTLES) { types[n] = was; continue; }
      put.push(n);
    }
    put.sort(function (a, b) { return a - b; }).forEach(function (n, k) { out[n] = list[(at + k) % list.length]; });
    return out;
  };

  // ---- a run ----
  // A foe's health on this floor (an elite has more).
  D.foeHp = function (floor, id, elite, level) {
    var lv = level === D.ZEN ? 0 : (level || 0);
    var h = Math.round(FOES[id].hp * (FOES[id].tut ? 1 : D.HP_MUL[floor - 1] * (lv >= 1 ? 1.2 : 1) * (FOES[id].boss ? D.BOSS_HP : 1)));
    return elite ? Math.ceil(h * D.ELITE_HP) : h;
  };
  // v1.29.0: the health a run's foe has (threats: foes +10% a rank, bosses +20% a rank on top). Round up.
  D.foeHpOf = function (s, id, elite) {
    var h = D.foeHp(s.floor, id, elite, s.level);
    if (elite && s.mapV !== 3 && s.floor !== D.DEEP && D.ELITE_HP4 !== 1) h = Math.ceil(h * D.ELITE_HP4);   // v1.173.0 map 4: the risk lane pays
    var a = X(s, 'hp') + (FOES[id].boss ? X(s, 'boss') : 0) + (G(s, 'load') ? D.GIFT_LOAD_HP : 0);   // v1.63.0 Laden Pack
    return a ? Math.ceil(h * (1 + a) - 1e-9) : h;
  };
  D.newRun = function (code, now) {
    var c = D.parseCode(code);
    if (!c) return null;
    var k = D.cls(c.cls), kit = (D.weapon(c.weapon).kit || k.kit).slice();   // v1.30.0: a Mage's kit comes with its well
    var run = {
      v: D.SAVE_V, code: c.code, seed: c.seed, daily: c.daily, level: c.level, cls: c.cls, weapon: c.weapon, rules: c.rules,
      floor: 1, at: -1, path: [[]], phase: 'map', mapV: D.MAP_V,   // v1.40.0: branching maps (D.floorShape)
      hp: k.hp, maxHp: k.hp, dice: k.dice || D.START_DICE,   // v1.25.0: 4 dice at every level (level 3 was 3 dice); v1.30.0 the Mage 5
      ds: dsOf(k.dice || D.START_DICE, k.sides || 6),          // v1.33.0: the sides of each die (a d4 reward, pacts)
      // v1.39.0 (#10): no Heavy Hilt curse on Dual Swords (the swords block 1 less instead).
      arts: c.weapon === 'cross' ? ['crank'] : c.weapon === 'storm' ? ['blood'] : c.weapon === 'tower' ? ['plate'] : [], boneUsed: false,
      // v1.33.0: the starting weapon begins at '-' (Sword-); bosses lift it to base, then + (D.wupStep).
      gear: [c.weapon].concat(kit).map(function (id, i) { return i === 0 ? { id: id, up: false, dn: true } : { id: id, up: false }; }),
      order: [c.weapon].concat(kit).map(function (id, i) { return i; }),   // v1.24.0: gear indexes in the order you see them
      belt: [],   // v1.77.0 belt items [{ id, up }] (D.BELT): Shift Step, Sudden Grove
      herbs: D.HERB.uses, herbUp: false,   // v1.35.0 the Herbs potion: uses left this floor; Herbs+ (3 a floor)
      pearl: 0,   // v1.26.0 Mana Pearl: mana carried to the next fight
      scar: 0,    // v1.28.0 Old Scar: Grudge carried to the next fight
      gold: 0, keys: 0, rerolls: D.lvl(c.level).rr, restarts: 0,
      rooms: 0, foes: 0, fights: 0, elites: 0, bosses: 0, other: 0, fast: 0, turns: 0, cleared: [[]], xp: 0, xpN: 0,   // v1.86.0 XP, the XP_AT marks passed
      fight: null, offer: null, over: null, elapsed: 0, started: now || 0,
      quests: {}, wmod: [],   // v1.39.0 quests (D.QUESTS) and weapon mods (D.WMODS)
      gifts: [],   // v1.63.0 Trail Gifts (D.GIFTS), in the order taken
      ach: {}   // v1.38.0: what this run did, for the pact challenges (DiceMeta.ACH); a run from before has none and counts for none
    };
    if (c.weapon === 'arms') {   // v1.94.0 the Armsmaster: the 16 forms are its gear (g.box), 4 values a turn
      run.gear = []; D.ARMS_BOX.forEach(function (b, bx) { b.forEach(function (id) { run.gear.push({ id: id, up: false, box: bx }); }); });
      run.order = run.gear.map(function (g, i) { return i; });
      run.dice = D.ARMS_DICE; run.ds = dsOf(D.ARMS_DICE, 4); run.rerolls = 0;
      run.hp = run.maxHp = k.hp + D.ARMS.hp;   // v1.134.0: 12 health (the Cardician 13): the new forms, tuned
    }
    D.questCheck(run);   // v1.39.0: the kit's quest item starts its quest
    return run;
  };
  D.mapOf = function (s) { return s.floor === D.DEEP ? D.deepMap(s.seed) : D.floorMap(s.seed, s.floor, s.level, s.roadFloor === s.floor, s.mapV === 3 ? 3 : D.MAP_V); };   // v1.173.0: a map-3 run keeps its map
  // ---- secret floor 4 (foe dice round 2) ----
  // Opens after the floor 3 boss at level 3 (v1.89.0; was 5) with any threat (1+ threat point): 'A dark stair' (phase 'stair'). The run is
  // won already. A straight line: Gold Camp (camp gold spends, as many as you can pay) -> Camp -> the Drain Maw.
  // Win: +D.DEEP_PIPS base Pips and a Deep mark. Lose: the run still counts as won.
  D.DEEP = 4;
  D.DEEP_PIPS = 15;
  D.deepOk = function (s) { return !s.tut && s.level === D.TOP && !!s.thrPick && Object.keys(s.thrPick).some(function (k) { return (D.THREAT_PTS[k] || 0) * s.thrPick[k] > 0; }); };
  D.deepMap = function (seed) {
    var Y = D.ROW_Y, x = D.MAP_W / 2;
    return { rows: [[0], [1], [2]], edges: [[0, 1], [1, 2]], boss: 2, pos: [[x, Y[0]], [x, Math.round((Y[2] + Y[3]) / 2)], [x, Y[4]]], deep: true,
      types: ['gold', 'rest', 'boss'], foes: [null, null, D.deepBoss(seed)], starts: [0, 0, Math.floor(stream(mix(seed, 20, D.DEEP, 99))() * FOES.maw.moves.length)], keys: [false, false, false], events: {} };
  };
  // v1.93.0: the floor 4 boss: the Drain Maw or The Pale Hour, half and half (stream 24). Both have 4 moves.
  D.deepBoss = function (seed) { return stream(mix(seed, 24, D.DEEP, 98))() < 0.5 ? 'maw' : 'doom'; };
  // Go down the stair (down true) or end the run.
  D.stair = function (s, down) {
    if (!s || s.phase !== 'stair') return false;
    if (!down) { endRun(s, true); return true; }
    s.deep = 1;
    nextFloor(s);
    return true;
  };
  // The Gold Camp's buys: every upgrade, notch or hone your gold could pay for (no sleep, no Train).
  function goldOffer(s) {
    var out = [], cost = D.upCost(s);
    if (arms(s)) { if (temperCan(s).length) out.push({ t: 'temper', n: 1, cost: cost }); return out; }   // v1.94.0
    if (s.cls === 'magician') { honeCan(s).forEach(function (id) { out.push({ t: 'hone', id: id, n: 1, cost: cost }); }); return out; }
    var lock = D.locked(s, 0) ? s.gear[0].id : null;
    D.gearOrder(s).forEach(function (i) { var g = s.gear[i]; if (!g.up && g.id !== lock && !CARDS[g.id].quest) out.push({ t: 'up', id: g.id, cost: cost }); });
    if (T(s, 'notch') && D.notchOn(s) && D.notchLeft(s)) out.push({ t: 'notch', cost: D.notchCost(s) });
    return out;
  };
  D._goldOffer = goldOffer;   // v1.63.0 Bold Detour: one more elite
  // v1.40.0: true in the floor's boss room (its id differs per floor).
  // A chest opens: a key, or Fog Path's free chest on this floor (v1.63.0).
  D.chestOpen = function (s) { return s.keys > 0 || (s.freeChest > 0 && s.freeChest === s.floor); };
  D.atBoss = function (s) { return s.at >= 0 && s.at === D.mapOf(s).boss; };
  function dsOf(n, sides) { var a = []; for (var i = 0; i < n; i++) a.push(sides); return a; }
  // v1.33.0: the sides of each die the run rolls (s.ds; an old save: s.dice of the class's sides).
  D.diceSides = function (s) {
    if (!Array.isArray(s.ds) || s.ds.length !== s.dice) s.ds = dsOf(s.dice, D.sides(s));
    return s.ds;
  };
  // Add a die of this many sides (a reward, an artifact); false at the cap.
  D.addDie = function (s, sides) {
    var ds = D.diceSides(s);
    if (ds.length >= D.MAX_DICE || noGain(s)) return false;   // Sentry Oath: the Mage and the Magician never gain a die
    if (d4Gain(s)) sides = 4;   // the others: as a d4
    ds.push(sides); s.dice = ds.length;
    return true;
  };
  // v1.33.0: one step up for the starting weapon (a boss beaten): '-' -> base -> + -> ++. Returns true if it moved.
  D.wupStep = function (g) {
    if (g.dn) { delete g.dn; return true; }
    if (!g.up) { g.up = true; if (CARDS[g.id].paths) delete g.path; return true; }
    if (g.up === true && (CARDS[g.id].up2 || CARDS[g.id].paths)) { g.up = 2; return true; }   // v1.56.0: a path weapon has ++
    return false;
  };
  // v1.86.0 XP: add n; each XP_AT mark passed is one step for the locked weapon. Returns null, or what moved
  // { from, to, id, g, pick } (pick: base -> + on a path weapon, so a path pick comes next). An old save (no s.xp)
  // starts with XP = its battles won and the marks its bosses already paid (D.xpFix).
  D.xpFix = function (s) {
    if (typeof s.xp !== 'number' || !(s.xp >= 0)) s.xp = (s.fights || 0) + (s.elites || 0) + (s.bosses || 0);
    if (!(s.xpN === (s.xpN | 0) && s.xpN >= 0 && s.xpN <= D.XP_AT.length)) s.xpN = Math.min(D.XP_AT.length, s.bosses || 0);
  };
  D.xpAdd = function (s, n) {
    D.xpFix(s);
    s.xp += n || 0;
    var g = D.locked(s, 0) ? s.gear[0] : null, from = g ? cardOf(g).name : '', moved = false;
    while (s.xpN < D.XP_AT.length && s.xp >= D.XP_AT[s.xpN]) { s.xpN++; if (g && D.wupStep(g)) moved = true; }
    return moved ? D.xpMoved(s, from) : null;
  };
  D.xpMoved = function (s, from) {
    var g = s.gear[0], o = { from: from, to: cardOf(g).name, id: g.id, g: { id: g.id, up: g.up, dn: !!g.dn }, pick: g.up === true && !!CARDS[g.id].paths && !g.path };
    if (g.path) { o.path = g.path; o.pathName = CARDS[g.id].paths[g.path].name; o.g.path = g.path; }
    return o;
  };
  // The next XP step: null (no locked weapon, or no step left), else { at, xp, left, to: the weapon's name then }.
  D.xpNext = function (s) {
    if (!s || s.tut || !D.locked(s, 0)) return null;
    D.xpFix(s);
    var g = s.gear[0], c = { id: g.id, up: g.up, dn: g.dn, path: g.path };
    if (s.xpN >= D.XP_AT.length || !D.wupStep(c)) return null;
    var at = D.XP_AT[s.xpN];
    return { at: at, xp: s.xp, left: Math.max(0, at - s.xp), to: cardOf(c).name, prev: s.xpN ? D.XP_AT[s.xpN - 1] : 0 };
  };
  // v1.56.0 the path pick (phase 'path', after the boss that made the weapon +): k 'A' or 'B'. Then the reward.
  // v1.86.0: the step can come from any battle's XP, or a ? event's (s.pathTo 'map': back to the map, not a reward).
  D.pickPath = function (s, k) {
    if (!s || s.phase !== 'path' || (k !== 'A' && k !== 'B')) return false;
    var g = s.gear[0];
    g.path = k;
    var w = s.pathTo ? s.xpUp : s.won && s.won.wup;
    if (w) { w.to = cardOf(g).name; w.path = k; w.pathName = CARDS[g.id].paths[k].name; w.g.path = k; }
    s.phase = s.pathTo || 'reward';
    if (s.pathTo === 'stair') s.phase = 'stair';
    delete s.pathTo;
    return true;
  };
  // The two path cards to pick from (phase 'path'): [{ k, name, text, card }].
  D.pathChoices = function (s) {
    var g = s && s.gear[0], c = g && CARDS[g.id];
    if (!c || !c.paths) return [];
    return ['A', 'B'].map(function (k) { var x = { id: g.id, up: g.up, path: k }; return { k: k, name: c.paths[k].name, text: D.cardText(x, null, s), card: x, branch: k }; });
  };

  // ---- gear order (v1.24.0) ----
  // s.gear stays in the order you got the cards (camp upgrades and the frozen card are picked
  // from it, so a code gives the same offers whatever order you like). s.order is the order you
  // see them in (map, camp, fight): indexes into s.gear. Missing or broken: the order you got them.
  D.gearOrder = function (s) {
    var n = s.gear.length, out = [];
    (Array.isArray(s.order) ? s.order : []).forEach(function (i) { if (i === (i | 0) && i >= 0 && i < n && out.indexOf(i) < 0) out.push(i); });
    for (var i = 0; i < n; i++) if (out.indexOf(i) < 0) out.push(i);
    if (D.locked(s, 0) && out[0] !== 0) { out.splice(out.indexOf(0), 1); out.unshift(0); }   // v1.25.0: the locked weapon is always first
    return out;
  };
  // v1.25.0: the starting weapon is locked in the first gear slot (s.gear[0]; it was put there by
  // newRun and nothing goes before it). It cannot be moved, dropped or swapped, and camps never offer it.
  // A v1.24 save that dropped it has no lock.
  D.locked = function (s, i) { return i === 0 && !!s.gear && !!s.gear[0] && s.gear[0].id === s.weapon; };
  // '' or why the gear cannot be moved now (not in a fight).
  D.cantMoveGear = function (s) {
    if (!s || s.tut || ['map', 'reward', 'chest', 'rest', 'event'].indexOf(s.phase) < 0) return 'Not in a fight.';
    return '';
  };
  // Move the card shown at place `from` to place `to` (0 = first).
  D.moveGear = function (s, from, to) {
    if (D.cantMoveGear(s)) return false;
    var o = D.gearOrder(s);
    if (!(from >= 0 && from < o.length && to >= 0 && to < o.length) || from === to) return false;
    if (D.locked(s, 0) && (from === 0 || to === 0)) return false;   // the locked weapon stays first
    o.splice(to, 0, o.splice(from, 1)[0]);
    s.order = o;
    return true;
  };

  // ---- the boss door (v1.19.2) ----
  // The boss lets you in only after this many battles won on the floor (fights and
  // elites; the start fight counts). Rooms that would leave too few battles before the
  // boss are shut, and a locked chest is shut while another way is open. The map itself
  // is unchanged (codes make the same rooms); only which next room you may take.
  D.GATE = [0, 0, 0, 0];   // v1.47.0 (6 rows): was 2, 3, 3; v1.86.0 XP: no boss door (was 3, 4, 4)
  function isBattle(t) { return t === 'fight' || t === 'elite'; }
  // Most battles on a way up from room n (n counted, the boss not).
  function mostFrom(m, n) {
    if (n === m.boss) return 0;
    var best = 0;
    D.next(m, n).forEach(function (x) { best = Math.max(best, mostFrom(m, x)); });
    return (isBattle(m.types[n]) ? 1 : 0) + best;
  }
  D.mostFrom = mostFrom;
  // Battles the boss wants on this floor (never more than the map can give).
  D.gateNeed = function (s, m) { m = m || D.mapOf(s); return Math.min(D.GATE[s.floor - 1], mostFrom(m, 0)); };
  D.wonHere = function (s, m) {
    m = m || D.mapOf(s);
    return (s.cleared[s.floor - 1] || []).filter(function (n) { return n >= 0 && isBattle(m.types[n]); }).length;
  };
  // Battles still to win before the boss lets you in.
  D.gateLeft = function (s, m) { m = m || D.mapOf(s); return Math.max(0, D.gateNeed(s, m) - D.wonHere(s, m)); };
  // '' or why next room n is shut now.
  function shutWhy(s, m, n) {
    var left = D.gateLeft(s, m);
    if (n === m.boss) return left ? 'The boss wants ' + left + ' more ' + (left === 1 ? 'fight' : 'fights') + ' won first.' : '';
    if (D.wonHere(s, m) + mostFrom(m, n) < D.gateNeed(s, m)) return 'Too few fights that way. The boss wants ' + left + ' more.';
    return '';
  }
  // Rooms you may walk into now.
  D.choices = function (s) {
    if (s.phase !== 'map') return [];
    var m = D.mapOf(s), nx = s.at < 0 ? [0] : D.next(m, s.at);
    var ok = nx.filter(function (n) { return !shutWhy(s, m, n); });
    if (!ok.length) return nx;   // a run saved before v1.19.2 on a short way up: let it on
    var open = ok.filter(function (n) { return m.types[n] !== 'chest' || D.chestOpen(s); });
    return open.length ? open : ok;
  };
  // '' or why a next room (one a path leads to) is shut.
  D.shut = function (s, n) {
    if (s.phase !== 'map' || D.choices(s).indexOf(n) >= 0) return '';
    var m = D.mapOf(s);
    if ((s.at < 0 ? [0] : D.next(m, s.at)).indexOf(n) < 0) return '';
    return shutWhy(s, m, n) || (m.types[n] === 'chest' && !D.chestOpen(s) ? 'A locked chest. You need a key.' : '');
  };

  D.enter = function (s, node) {
    if (D.choices(s).indexOf(node) < 0) return false;
    var m = D.mapOf(s), t = m.types[node];
    s.at = node;
    s.path[s.floor - 1].push(node);
    if (t === 'chest' && s.ach) s.ach.chest = 1;   // v1.38.0: a chest room taken (Glass Heart's challenge)
    if (t === 'fight' || t === 'boss' || t === 'elite') startFight(s, m.foes[node], m.starts[node], t === 'elite', m.keys[node]);
    else if (t === 'rest') { s.phase = 'rest'; s.offer = restOffer(s); }
    else if (t === 'gold') { s.phase = 'rest'; s.gc = true; s.offer = goldOffer(s); }   // floor 4: the Gold Camp
    else if (t === 'event') { s.phase = 'event'; s.ev = { id: m.events[node], step: '' }; }
    else {
      // A chest needs a key: with one, the key is used and you pick; without, it stays shut.
      s.phase = 'chest';
      s.locked = !D.chestOpen(s);
      if (s.locked) s.offer = [];
      else { if (s.freeChest === s.floor) s.freeChest = 0; else s.keys--; s.offer = offer(s, 'chest'); }   // v1.63.0 Fog Path: the first chest is free
    }
    return true;
  };


  priv.dsOf = dsOf; priv.goldOffer = goldOffer;
})(typeof window !== 'undefined' ? window : globalThis);
