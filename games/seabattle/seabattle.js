// Sea Battle rules: no DOM, so tests/logic-seabattle.test.js can load it in Node.
// Two players, one device. Each player hides a fleet on their own sea and takes
// turns firing at the other's sea.
//
// A ship is { id, len, r, c, v }: its bow at row r, column c, lying across
// (v false) or down (v true). Cells are numbered r * size + c.
// Fleets: Classic 10 x 10 (5, 4, 3, 3, 2) or Small 8 x 8 (4, 3, 3, 2).
// Ships are straight and may not touch, not even at a corner, unless the
// "Ships may touch" rule is on (then they only may not overlap).
// "Hit = shoot again" (off by default): a hit or a sink gives the same player
// another shot; a miss always passes the turn.
//
// Mode "Special weapons": besides the single shot, each player has weapons
// tied to their own ships, lost when that ship is sunk:
//   Radar (Submarine, 2 uses): a 3 x 3 area; tells how many ship squares in it
//     are not hit yet. Reveals no positions and fires at nothing.
//   Cross bomb (Battleship, 1 use): a + of 5 squares.
//   Torpedo (Destroyer, 1 use): enters a row from the left or right edge and
//     runs along it. Squares already fired at are passed over; every new square
//     it crosses is marked a miss, and it stops at (and hits) the first ship
//     square not hit yet, or leaves the sea at the other edge.
//   Air strike (Carrier, 1 use): 3 squares in a line, across or down.
// Areas are centred on the square picked and cut off at the edges of the sea.
// The Small fleet has no Carrier, so it has no Air strike.
// One action a turn (a shot or one weapon). "Salvo" (either mode): as many
// actions as your ships still afloat, placed first and fired together; a weapon
// use is one of them. Salvo turns "Hit = shoot again" off.
(function (root) {
  'use strict';

  var FLEETS = {
    classic: { size: 10, ships: [
      { id: 'carrier', name: 'Carrier', len: 5 }, { id: 'battleship', name: 'Battleship', len: 4 },
      { id: 'cruiser', name: 'Cruiser', len: 3 }, { id: 'submarine', name: 'Submarine', len: 3 },
      { id: 'destroyer', name: 'Destroyer', len: 2 }] },
    small: { size: 8, ships: [
      { id: 'battleship', name: 'Battleship', len: 4 }, { id: 'cruiser', name: 'Cruiser', len: 3 },
      { id: 'submarine', name: 'Submarine', len: 3 }, { id: 'destroyer', name: 'Destroyer', len: 2 }] }
  };
  var COLS = 'ABCDEFGHIJ';
  // uses 0 = no limit. ship = the ship that carries it (lost when that ship is sunk).
  var WEAPONS = [
    { id: 'shot', name: 'Single shot', short: 'Shot', uses: 0, ship: null },
    { id: 'radar', name: 'Radar', short: 'Radar', uses: 2, ship: 'submarine' },
    { id: 'cross', name: 'Cross bomb', short: 'Cross', uses: 1, ship: 'battleship' },
    { id: 'torpedo', name: 'Torpedo', short: 'Torpedo', uses: 1, ship: 'destroyer' },
    { id: 'air', name: 'Air strike', short: 'Air', uses: 1, ship: 'carrier' }
  ];

  function config(o) {
    o = o || {};
    var fleet = FLEETS[o.fleet] ? o.fleet : 'classic', salvo = !!o.salvo;
    return { fleet: fleet, size: FLEETS[fleet].size, touch: !!o.touch, again: !!o.again && !salvo,
      mode: o.mode === 'special' ? 'special' : 'classic', salvo: salvo };
  }
  function shipsOf(cfg) { return FLEETS[cfg.fleet].ships; }
  function shipDef(cfg, id) {
    var l = shipsOf(cfg);
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }

  // The cells a ship covers, or null when any part is off the sea.
  function cells(ship, size) {
    var out = [];
    for (var k = 0; k < ship.len; k++) {
      var r = ship.r + (ship.v ? k : 0), c = ship.c + (ship.v ? 0 : k);
      if (r < 0 || c < 0 || r >= size || c >= size) return null;
      out.push(r * size + c);
    }
    return out;
  }

  // Why `ship` cannot go on the sea next to `others`: 'bounds', 'overlap' or
  // 'touch' (a neighbour, corners included, when ships may not touch). null = fine.
  function check(others, ship, cfg) {
    var size = cfg.size, mine = cells(ship, size);
    if (!mine || !(ship.len > 0)) return 'bounds';
    var taken = {}, near = {};
    others.forEach(function (o) {
      if (o.id === ship.id) return;
      (cells(o, size) || []).forEach(function (i) {
        taken[i] = 1;
        var r = Math.floor(i / size), c = i % size;
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          var rr = r + dr, cc = c + dc;
          if (rr >= 0 && cc >= 0 && rr < size && cc < size) near[rr * size + cc] = 1;
        }
      });
    });
    for (var k = 0; k < mine.length; k++) if (taken[mine[k]]) return 'overlap';
    if (!cfg.touch) for (k = 0; k < mine.length; k++) if (near[mine[k]]) return 'touch';
    return null;
  }

  // A whole fleet: every ship of the config exactly once, right lengths, each placed legally.
  function validFleet(ships, cfg) {
    var want = shipsOf(cfg);
    if (!Array.isArray(ships) || ships.length !== want.length) return false;
    for (var i = 0; i < want.length; i++) {
      var s = null;
      for (var j = 0; j < ships.length; j++) if (ships[j] && ships[j].id === want[i].id) s = ships[j];
      if (!s || s.len !== want[i].len || [s.r, s.c].some(function (n) { return !Number.isInteger(n); })) return false;
      if (check(ships, s, cfg)) return false;
    }
    return true;
  }

  // Small seeded random numbers (mulberry32), so tests can repeat a layout.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A random legal fleet. Each ship picks from every spot still legal, longest
  // first, so a ship never fails to fit by bad luck alone; if one ever has no
  // spot left, start again (never happens with these fleets, but it is cheap).
  function random(cfg, rand) {
    rand = rand || Math.random;
    var defs = shipsOf(cfg).slice().sort(function (a, b) { return b.len - a.len; });
    for (var tries = 0; tries < 200; tries++) {
      var placed = [], ok = true;
      for (var d = 0; d < defs.length && ok; d++) {
        var spots = [];
        for (var v = 0; v < 2; v++) for (var r = 0; r < cfg.size; r++) for (var c = 0; c < cfg.size; c++) {
          var s = { id: defs[d].id, len: defs[d].len, r: r, c: c, v: v === 1 };
          if (!check(placed, s, cfg)) spots.push(s);
        }
        if (!spots.length) ok = false;
        else placed.push(spots[Math.floor(rand() * spots.length)]);
      }
      if (ok) return order(placed, cfg);
    }
    throw new Error('SeaBattle.random: no layout');
  }
  // Ships in the config's order (Carrier first), whatever order they were placed.
  function order(ships, cfg) {
    return shipsOf(cfg).map(function (d) { return ships.filter(function (s) { return s.id === d.id; })[0]; }).filter(Boolean);
  }

  function shipAt(ships, idx, size) {
    for (var i = 0; i < ships.length; i++) if ((cells(ships[i], size) || []).indexOf(idx) >= 0) return ships[i];
    return null;
  }

  // ---- a game ----
  // phase: 'setup' (turn = the player placing), 'battle', 'over'.
  // shots[p]: the cells player p fired at, on the other player's sea, in order.
  // used[p][weapon]: uses spent. scans[p]: player p's Radar results on the other sea, { at, n }.
  // last: the latest turn, { p, acts: [{ w, at, dir, cells, hits, sunk, n }] }.
  // Save format v2 (v1 = before weapons; restore() reads both).
  function create(o) {
    return { v: 2, cfg: config(o), phase: 'setup', turn: 0, fleets: [null, null], shots: [[], []],
      used: [{}, {}], scans: [[], []], winner: null, reason: null, last: null };
  }
  // Player p is ready with this fleet. Player 1 first, then Player 2, then the battle starts (Player 1 fires first).
  function setFleet(st, p, ships) {
    if (st.phase !== 'setup' || p !== st.turn || !validFleet(ships, st.cfg)) return false;
    st.fleets[p] = order(ships, st.cfg).map(function (s) { return { id: s.id, len: s.len, r: s.r, c: s.c, v: !!s.v }; });
    if (p === 0) st.turn = 1;
    else { st.phase = 'battle'; st.turn = 0; }
    return true;
  }

  // Is ship s (of player o) sunk by player p's shots?
  function isSunk(st, o, s) {
    var shots = st.shots[1 - o];
    return cells(s, st.cfg.size).every(function (i) { return shots.indexOf(i) >= 0; });
  }
  function sunkShips(st, o) {
    return (st.fleets[o] || []).filter(function (s) { return isSunk(st, o, s); });
  }

  // ---- weapons ----
  function weapon(id) { for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return WEAPONS[i]; return null; }
  // The weapons of this config: the single shot, plus (Special mode) those whose ship is in the fleet.
  function weaponsOf(cfg) {
    if (cfg.mode !== 'special') return [WEAPONS[0]];
    return WEAPONS.filter(function (w) { return !w.ship || !!shipDef(cfg, w.ship); });
  }
  function shipOf(st, p, id) { return (st.fleets[p] || []).filter(function (s) { return s.id === id; })[0] || null; }
  // Is player p's weapon w lost (its ship sunk)?
  function lost(st, p, w) {
    var d = weapon(w), s = d && d.ship && shipOf(st, p, d.ship);
    return !!(s && isSunk(st, p, s));
  }
  // Uses left: Infinity for the shot; 0 when used up, lost or not in this game.
  function left(st, p, w) {
    var d = weapon(w);
    if (!d || weaponsOf(st.cfg).indexOf(d) < 0) return 0;
    if (!d.uses) return Infinity;
    if (lost(st, p, w)) return 0;
    return Math.max(0, d.uses - ((st.used[p] || {})[w] || 0));
  }
  // Player p's weapons for the screen: [{ id, name, short, uses, ship, left, lost }].
  function arsenal(st, p) {
    return weaponsOf(st.cfg).map(function (d) {
      return { id: d.id, name: d.name, short: d.short, uses: d.uses, ship: d.ship, left: left(st, p, d.id), lost: lost(st, p, d.id) };
    });
  }
  function afloat(st, p) { return (st.fleets[p] || []).length - sunkShips(st, p).length; }
  // How many actions the player to move has this turn.
  function perTurn(st) { return st.cfg.salvo ? afloat(st, st.turn) : 1; }

  // The squares weapon w covers, picked at cell `at`. dir: 'down' for an Air strike
  // down (else across); 'right' for a Torpedo from the right edge (else the left).
  // A Torpedo's squares are its whole row, in the order it travels. null = no such square or weapon.
  function area(cfg, w, at, dir) {
    var n = cfg.size;
    if (!Number.isInteger(at) || at < 0 || at >= n * n) return null;
    var r = Math.floor(at / n), c = at % n, out = [], k;
    var add = function (rr, cc) { if (rr >= 0 && cc >= 0 && rr < n && cc < n) out.push(rr * n + cc); };
    if (w === 'shot') add(r, c);
    else if (w === 'radar') { for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) add(r + dr, c + dc); }
    else if (w === 'cross') { add(r - 1, c); add(r, c - 1); add(r, c); add(r, c + 1); add(r + 1, c); }
    else if (w === 'air') { for (k = -1; k <= 1; k++) { if (dir === 'down') add(r + k, c); else add(r, c + k); } }
    else if (w === 'torpedo') { for (k = 0; k < n; k++) add(r, dir === 'right' ? n - 1 - k : k); }
    else return null;
    return out;
  }

  // Why these actions cannot be the turn now: 'turn', 'count', 'weapon' (none left),
  // 'nothing' (it would fire at no new square), or null when they can. picks: [{ w, at, dir }].
  function checkTurn(st, picks) {
    if (st.phase !== 'battle' || !Array.isArray(picks)) return 'turn';
    if (!picks.length || picks.length > perTurn(st)) return 'count';
    var p = st.turn, spent = {}, covered = {};
    st.shots[p].forEach(function (i) { covered[i] = 1; });
    for (var k = 0; k < picks.length; k++) {
      var q = picks[k] || {}, cs = area(st.cfg, q.w, q.at, q.dir);
      if (!cs) return 'nothing';
      spent[q.w] = (spent[q.w] || 0) + 1;
      if (spent[q.w] > left(st, p, q.w)) return 'weapon';
      if (q.w === 'radar') {
        if (!cs.some(function (i) { return st.shots[p].indexOf(i) < 0; })) return 'nothing';
        continue;
      }
      var fresh = cs.filter(function (i) { return !covered[i]; });
      if (!fresh.length) return 'nothing';
      fresh.forEach(function (i) { covered[i] = 1; });
    }
    return null;
  }

  // The player to move takes their turn: one action, or a whole salvo, resolved in order.
  // Returns { acts, win, again } or null (not allowed now; nothing changes).
  // Each act: { w, at, dir?, cells: the squares newly fired at (Radar: its area),
  //   hits: how many of them hit, sunk: ids of ships it sank, n: Radar's count }.
  function turn(st, picks) {
    if (checkTurn(st, picks)) return null;
    var p = st.turn, o = 1 - p, size = st.cfg.size, acts = [], win = false, anyHit = false;
    var hidden = function (i) { return st.shots[p].indexOf(i) < 0 && !!shipAt(st.fleets[o], i, size); };
    for (var k = 0; k < picks.length && !win; k++) {
      var q = picks[k], cs = area(st.cfg, q.w, q.at, q.dir), a = { w: q.w, at: q.at };
      if (q.w === 'torpedo') a.dir = q.dir === 'right' ? 'right' : 'left';
      if (q.w === 'air') a.dir = q.dir === 'down' ? 'down' : 'across';
      if (q.w !== 'shot') st.used[p][q.w] = (st.used[p][q.w] || 0) + 1;
      if (q.w === 'radar') {
        a.cells = cs; a.hits = 0; a.sunk = [];
        a.n = cs.filter(hidden).length;
        st.scans[p].push({ at: q.at, n: a.n });
        acts.push(a);
        continue;
      }
      var before = sunkShips(st, o).map(function (s) { return s.id; }), fired = [];
      for (var j = 0; j < cs.length; j++) {
        if (st.shots[p].indexOf(cs[j]) >= 0) continue;
        fired.push(cs[j]);
        if (q.w === 'torpedo' && shipAt(st.fleets[o], cs[j], size)) break;   // stops at the first ship square
      }
      fired.forEach(function (i) { st.shots[p].push(i); });
      a.cells = fired;
      a.hits = fired.filter(function (i) { return !!shipAt(st.fleets[o], i, size); }).length;
      a.sunk = sunkShips(st, o).map(function (s) { return s.id; }).filter(function (id) { return before.indexOf(id) < 0; });
      if (a.hits) anyHit = true;
      acts.push(a);
      win = sunkShips(st, o).length === st.fleets[o].length;
    }
    if (win) { st.phase = 'over'; st.winner = p; st.reason = 'sunk'; }
    else if (!(st.cfg.again && !st.cfg.salvo && anyHit)) st.turn = o;
    st.last = { p: p, acts: acts };
    return { acts: acts, win: win, again: !win && st.turn === p };
  }

  // The player to move fires one single shot at cell idx of the other sea.
  // Returns { res: 'miss' | 'hit' | 'sunk', ship, win, again } or null (not now, off the sea, or already fired at).
  function fire(st, idx) {
    if (st.phase !== 'battle' || !Number.isInteger(idx) || idx < 0 || idx >= st.cfg.size * st.cfg.size) return null;
    var o = 1 - st.turn, r = turn(st, [{ w: 'shot', at: idx }]);
    if (!r) return null;
    var a = r.acts[0];
    return { res: a.sunk.length ? 'sunk' : a.hits ? 'hit' : 'miss', ship: shipAt(st.fleets[o], idx, st.cfg.size), win: r.win, again: r.again };
  }
  function resign(st, p) {
    if (st.phase === 'over') return false;
    st.phase = 'over'; st.winner = 1 - p; st.reason = 'resign';
    return true;
  }

  // What player p knows about cell idx of the other sea: null, 'miss', 'hit' or 'sunk'.
  function seen(st, p, idx) {
    if (st.shots[p].indexOf(idx) < 0) return null;
    var o = 1 - p, ship = shipAt(st.fleets[o] || [], idx, st.cfg.size);
    if (!ship) return 'miss';
    return isSunk(st, o, ship) ? 'sunk' : 'hit';
  }
  function hits(st, p) {
    var o = 1 - p;
    return st.shots[p].filter(function (i) { return !!shipAt(st.fleets[o] || [], i, st.cfg.size); }).length;
  }
  // Whole-number percent of player p's shots that hit, or null with no shots.
  function accuracy(st, p) {
    var n = st.shots[p].length;
    return n ? Math.round(100 * hits(st, p) / n) : null;
  }
  function name(idx, size) { return COLS[idx % size] + (Math.floor(idx / size) + 1); }

  // The latest turn from a save. Format v1 saved { p, idx, res, ship } for its one shot.
  function restoreLast(l, st) {
    if (!l || (l.p !== 0 && l.p !== 1)) return null;
    var n = st.cfg.size * st.cfg.size, ok = function (i) { return Number.isInteger(i) && i >= 0 && i < n; };
    if (!l.acts) {
      if (!ok(l.idx)) return null;
      return { p: l.p, acts: [{ w: 'shot', at: l.idx, cells: [l.idx], hits: l.res === 'miss' ? 0 : 1,
        sunk: l.res === 'sunk' && l.ship ? [String(l.ship)] : [] }] };
    }
    if (!Array.isArray(l.acts) || !l.acts.length) return null;
    var acts = l.acts.map(function (a) {
      if (!a || !weapon(a.w) || !ok(a.at) || !Array.isArray(a.cells) || !a.cells.every(ok)) return null;
      var b = { w: a.w, at: a.at };
      if (a.dir) b.dir = String(a.dir);
      b.cells = a.cells.slice(); b.hits = a.hits | 0;
      b.sunk = Array.isArray(a.sunk) ? a.sunk.map(String) : [];
      if (a.w === 'radar') b.n = a.n | 0;
      return b;
    });
    return acts.every(Boolean) ? { p: l.p, acts: acts } : null;
  }
  // A saved game, checked: anything that does not add up gives null (start fresh).
  // Reads format v2 and v1 (before weapons: always Classic, no Salvo).
  function restore(g) {
    try {
      if (!g || (g.v !== 1 && g.v !== 2) || !g.cfg) return null;
      var st = create(g.v === 1 ? { fleet: g.cfg.fleet, touch: g.cfg.touch, again: g.cfg.again } : g.cfg), n = st.cfg.size * st.cfg.size;
      if (['setup', 'battle', 'over'].indexOf(g.phase) < 0 || (g.turn !== 0 && g.turn !== 1)) return null;
      for (var p = 0; p < 2; p++) {
        var f = g.fleets && g.fleets[p];
        if (f != null && !validFleet(f, st.cfg)) return null;
        st.fleets[p] = f ? order(f, st.cfg) : null;
        var sh = (g.shots && g.shots[p]) || [];
        if (!Array.isArray(sh) || sh.some(function (i) { return !Number.isInteger(i) || i < 0 || i >= n; })) return null;
        st.shots[p] = sh.slice();
        var u = (g.used && g.used[p]) || {};
        for (var w in u) {
          var d = weapon(w);
          if (!d || !d.uses || !Number.isInteger(u[w]) || u[w] < 0 || u[w] > d.uses) return null;
          st.used[p][w] = u[w];
        }
        var sc = (g.scans && g.scans[p]) || [];
        if (!Array.isArray(sc) || sc.some(function (x) {
          return !x || !Number.isInteger(x.at) || x.at < 0 || x.at >= n || !Number.isInteger(x.n) || x.n < 0 || x.n > 9;
        })) return null;
        st.scans[p] = sc.map(function (x) { return { at: x.at, n: x.n }; });
      }
      if (g.phase !== 'setup' && (!st.fleets[0] || !st.fleets[1])) return null;
      st.phase = g.phase; st.turn = g.turn; st.last = restoreLast(g.last, st);
      st.winner = g.winner === 0 || g.winner === 1 ? g.winner : null; st.reason = g.reason || null;
      if (st.phase === 'over' && st.winner == null) return null;
      return st;
    } catch (e) { return null; }
  }

  var SeaBattle = {
    FLEETS: FLEETS, COLS: COLS, config: config, shipsOf: shipsOf, shipDef: shipDef, cells: cells, check: check,
    validFleet: validFleet, rng: rng, random: random, order: order, shipAt: shipAt, create: create, setFleet: setFleet,
    fire: fire, resign: resign, seen: seen, isSunk: isSunk, sunkShips: sunkShips, hits: hits, accuracy: accuracy,
    name: name, restore: restore, WEAPONS: WEAPONS, weapon: weapon, weaponsOf: weaponsOf, lost: lost, left: left,
    arsenal: arsenal, afloat: afloat, perTurn: perTurn, area: area, checkTurn: checkTurn, turn: turn
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SeaBattle;
  else root.SeaBattle = SeaBattle;
})(typeof window !== 'undefined' ? window : globalThis);
