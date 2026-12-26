// Sea Battle rules: no DOM, so tests/logic-seabattle.test.js can load it in Node.
// Two players, one device. Each player hides a fleet on their own sea and takes
// turns firing at the other's sea.
//
// A ship is { id, len, r, c, v }: its bow at row r, column c, lying across
// (v false) or down (v true). Cells are numbered r * size + c.
// Fleets: Classic 10 x 10 (5, 4, 3, 3, 2), Small 8 x 8 (4, 3, 3, 2) or 5 x 5 Classic (3, 2, 2:
// fleet 'tiny', always Classic mode, the Normal turn rule and no touching).
// Ships are straight and may not touch, not even at a corner, unless the
// "Ships may touch" rule is on (then they only may not overlap).
//
// Turn rule (one of four, never combined):
//   normal - one action a turn (a shot or one weapon);
//   salvo  - as many actions as your ships still afloat, placed first and fired together;
//   again  - a hit (by a shot or a weapon) gives the same player another action;
//   pity   - when one or more of your ships were sunk on the other player's turn,
//            your next turn has 2 actions (never more).
//
// Mode "Special weapons": each ship carries one of two weapons, drawn at random
// from the game's seed (the same draw for both players, or each their own), and
// the weapon is lost when its ship is sunk:
//   Carrier:    Air strike (3 in a line, across or down) or Scout plane (a row or column: is any ship square there not hit yet? yes/no)
//   Battleship: Cross bomb (a + of 5) or Big gun (a 2 x 2 square)
//   Cruiser:    Twin shot (two single shots) or X bomb (the centre and its 4 diagonals)
//   Submarine:  Radar (2 uses: a 3 x 3 count of ship squares not hit yet) or Sonar (2 uses: the same count for a column)
//   Destroyer:  Torpedo (runs along a row from one edge and stops at the first ship square not hit yet)
//               or Depth charge (a 3 x 3 area; 3 random new squares in it are fired at)
// Radar, Sonar and Scout only tell; they fire at nothing and never earn another action.
// Areas are centred on the square picked and cut off at the edges of the sea
// (the Big gun's 2 x 2 is kept inside the sea). The Small fleet has no Carrier.
//
// Weapon pool v2 (v1.15.0 games; older games and saves keep pool v1, the two weapons above):
//   Carrier:    Air strike, Scout plane, Bomber (a 2 x 3 area; 3 random new squares in it are fired at),
//               Torpedo bomber (Air and Underwater: a Torpedo dropped by a plane) or, 1 game in 4,
//               Atomic bomb (a 3 x 3, every square fired at)
//   Battleship: Cross bomb, Big gun or Dive bomb (one square; a miss next to a ship square not hit
//               yet, up / right / down / left, hits that square instead)
//   Cruiser:    Twin shot or X bomb
//   Submarine:  Radar, Sonar or Sub strike (a 1 x 3 spot across; from each of its squares a shot runs
//               up or down, drawn from the seed, and stops at the first ship square not hit yet,
//               sea mine or AA turret, or at the edge; every square on the way is fired at.
//               v1.20.0 games (cfg.subWalk = 4): each shot walks at most 4 squares, its start
//               square included; older games and saves (subWalk 0) keep the run to the edge)
//   Destroyer:  Torpedo or Depth charge
// Attack types: Air (Air strike, Scout, Bomber, Torpedo bomber, Atomic bomb, Dive bomb),
// Underwater (Torpedo, Depth charge, Sub strike, Torpedo bomber), Gun (the shot, Cross bomb, Big gun, X bomb, Twin shot), Scan (Radar, Sonar).
//
// Defenses (Special weapons, optional): after the ships, each player hides sea mines (0-3) and
// AA turrets (0-2) on empty water of their own sea (never on a ship or on another defense;
// they may touch ships and each other).
//   Sea mine:   an Underwater attack that reaches it is stopped there: a Torpedo or a Sub strike's
//               shot stops before it; a Depth charge with it in its 3 x 3, or a Sub strike with it in
//               its 1 x 3 spot, fires at nothing. The mine is shown to both players and is used up.
//   AA turret:  guards its own row and the row below it. The first Air attack with a target square
//               in a guarded row (a Scout down a column always crosses it) fires at nothing; the
//               turret is shown and used up. Several turrets: the first in the list is used.
//               A Torpedo bomber meets the turret first (the plane must get through to drop),
//               then any mine on its torpedo's path.
//   Any other square fired at that holds a defense (a shot, a Gun attack, an Air attack that got
//   through, a Depth charge's square, a travelling shot meeting a turret) destroys it: a miss,
//   and the defense is shown to both. A used-up defense's square is not fired at (it can still
//   be shot at later, a miss). Scans see ships only, never defenses.
(function (root) {
  'use strict';

  var FLEETS = {
    classic: { size: 10, ships: [
      { id: 'carrier', name: 'Carrier', len: 5 }, { id: 'battleship', name: 'Battleship', len: 4 },
      { id: 'cruiser', name: 'Cruiser', len: 3 }, { id: 'submarine', name: 'Submarine', len: 3 },
      { id: 'destroyer', name: 'Destroyer', len: 2 }] },
    small: { size: 8, ships: [
      { id: 'battleship', name: 'Battleship', len: 4 }, { id: 'cruiser', name: 'Cruiser', len: 3 },
      { id: 'submarine', name: 'Submarine', len: 3 }, { id: 'destroyer', name: 'Destroyer', len: 2 }] },
    // 5 x 5 Classic (v1.215.0): always Classic, one shot a turn, ships never touch.
    tiny: { size: 5, ships: [
      { id: 'cruiser', name: 'Cruiser', len: 3 }, { id: 'submarine', name: 'Submarine', len: 2 },
      { id: 'destroyer', name: 'Destroyer', len: 2 }] }
  };
  var COLS = 'ABCDEFGHIJ';
  // uses 0 = no limit. ship = the ship that carries it (lost when that ship is sunk).
  // info = it only tells (fires at nothing). dir = it has a direction to pick.
  // type: 'air', 'under' (Underwater), 'gun' or 'scan'.
  var WEAPONS = [
    { id: 'shot', name: 'Single shot', short: 'Shot', uses: 0, ship: null, type: 'gun' },
    { id: 'air', name: 'Air strike', short: 'Air', uses: 1, ship: 'carrier', dir: ['across', 'down'], type: 'air' },
    { id: 'scout', name: 'Scout plane', short: 'Scout', uses: 1, ship: 'carrier', info: true, dir: ['across', 'down'], type: 'air' },
    { id: 'bomber', name: 'Bomber', short: 'Bomber', uses: 1, ship: 'carrier', dir: ['across', 'down'], type: 'air' },
    { id: 'tbomber', name: 'Torpedo bomber', short: 'T-bomber', uses: 1, ship: 'carrier', dir: ['left', 'right'], type: 'air', also: 'under' },
    { id: 'atomic', name: 'Atomic bomb', short: 'Atomic', uses: 1, ship: 'carrier', type: 'air' },
    { id: 'cross', name: 'Cross bomb', short: 'Cross', uses: 1, ship: 'battleship', type: 'gun' },
    { id: 'gun', name: 'Big gun', short: 'Big gun', uses: 1, ship: 'battleship', type: 'gun' },
    { id: 'dive', name: 'Dive bomb', short: 'Dive', uses: 1, ship: 'battleship', type: 'air' },
    { id: 'twin', name: 'Twin shot', short: 'Twin', uses: 1, ship: 'cruiser', type: 'gun' },
    { id: 'xbomb', name: 'X bomb', short: 'X bomb', uses: 1, ship: 'cruiser', type: 'gun' },
    { id: 'radar', name: 'Radar', short: 'Radar', uses: 2, ship: 'submarine', info: true, type: 'scan' },
    { id: 'sonar', name: 'Sonar', short: 'Sonar', uses: 2, ship: 'submarine', info: true, type: 'scan' },
    { id: 'sub', name: 'Sub strike', short: 'Sub', uses: 1, ship: 'submarine', type: 'under' },
    { id: 'torpedo', name: 'Torpedo', short: 'Torpedo', uses: 1, ship: 'destroyer', dir: ['left', 'right'], type: 'under' },
    { id: 'depth', name: 'Depth charge', short: 'Depth', uses: 1, ship: 'destroyer', type: 'under' }
  ];
  var TYPES = { air: 'Air', under: 'Underwater', gun: 'Gun', scan: 'Scan' };
  // The weapons each ship may carry. Pool v1 (v1.12.0): [A, B], A = the v1.11.0 weapon (none for
  // the Cruiser then). Pool v2 (v1.15.0): adds Bomber, Dive bomb and Sub strike. Never change a
  // pool once shipped: the draw of every saved game depends on it.
  var POOLS = {
    1: { carrier: ['air', 'scout'], battleship: ['cross', 'gun'], cruiser: ['twin', 'xbomb'],
      submarine: ['radar', 'sonar'], destroyer: ['torpedo', 'depth'] },
    2: { carrier: ['air', 'scout', 'bomber', 'tbomber', 'atomic'], battleship: ['cross', 'gun', 'dive'], cruiser: ['twin', 'xbomb'],
      submarine: ['radar', 'sonar', 'sub'], destroyer: ['torpedo', 'depth'] }
  };
  // Pool v2 draw weights; a ship not listed draws its weapons evenly. The Atomic bomb is rare:
  // 4 of 16, so a Carrier has it in 1 game in 4.
  var WEIGHTS = { carrier: [3, 3, 3, 3, 4] };
  function drawIndex(id, n, x) {
    var w = WEIGHTS[id] || [], tot = 0, k;
    if (w.length !== n) return Math.floor(x * n);
    for (k = 0; k < n; k++) tot += w[k];
    for (k = 0, x *= tot; k < n - 1; k++) { if (x < w[k]) return k; x -= w[k]; }
    return n - 1;
  }
  var POOL = POOLS[1];
  function poolOf(cfg) { return POOLS[cfg && cfg.pool === 2 ? 2 : 1]; }
  // Defense counts: [most, default on 10 x 10, default on 8 x 8].
  var DEFS = { mine: [3, 2, 1], aa: [2, 1, 1] };
  function count(v, t, size) {
    var d = DEFS[t];
    return Number.isInteger(v) && v >= 0 && v <= d[0] ? v : d[size === 8 ? 2 : 1];
  }
  var RULES = ['normal', 'salvo', 'again', 'pity'];
  var SUB_WALK = 4;

  // The rules of a game. rule: one turn rule (see above); an old { salvo, again } pair
  // reads as Salvo when both were set. salvo / again / pity are that rule as flags.
  // draw: 'same' (both players get the same weapons) or 'own' (each draws their own).
  // pool: 1 (v1.12.0 weapons) or 2 (v1.15.0). defenses: on only when asked for, in Special mode;
  // mines / aa: how many each player hides (0 when defenses are off).
  // subWalk: SUB_WALK (v1.20.0 games: a Sub strike shot walks at most 4 squares) or 0 (older games: to the edge).
  function config(o) {
    o = o || {};
    var fleet = FLEETS[o.fleet] ? o.fleet : 'classic', size = FLEETS[fleet].size, tiny = fleet === 'tiny';
    var rule = tiny ? 'normal' : RULES.indexOf(o.rule) >= 0 ? o.rule : o.salvo ? 'salvo' : o.again ? 'again' : 'normal';
    var mode = o.mode === 'special' && !tiny ? 'special' : 'classic', def = mode === 'special' && !!o.defenses;
    return { fleet: fleet, size: size, touch: !tiny && !!o.touch, mode: mode,
      rule: rule, draw: o.draw === 'own' ? 'own' : 'same', salvo: rule === 'salvo', again: rule === 'again', pity: rule === 'pity',
      pool: o.pool === 2 ? 2 : 1, defenses: def, mines: def ? count(o.mines, 'mine', size) : 0, aa: def ? count(o.aa, 'aa', size) : 0,
      subWalk: o.subWalk === SUB_WALK ? SUB_WALK : 0 };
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
  // seed: the game's random seed (the weapon draw and the Depth charge come from it).
  // load[p]: player p's weapon on each ship, { carrier: 'air', ... } (Special mode; null in Classic).
  // shots[p]: the cells player p fired at, on the other player's sea, in order.
  // used[p][weapon]: uses spent. scans[p]: player p's Radar, Sonar and Scout results, { w, at, dir?, n }.
  // moves: actions left this turn (Pity: 2 after a sink). pity[p]: player p gets 2 actions next turn.
  // last: the latest turn, { p, acts: [{ w, at, at2?, dir?, cells, hits, sunk, n }] } (all its actions).
  // defs[p]: player p's defenses, [{ t: 'mine' | 'aa', at, end, by? }]. end: null (live), 'stop' (a mine
  // stopped a travelling shot), 'null' (it stopped a whole attack) or 'shot' (destroyed); by: the weapon.
  // Save format v4 (v3 = before defenses and pool v2, v2 = weapons before the draw, v1 = before
  // weapons; restore() reads all four).
  function create(o) {
    o = o || {};
    var cfg = config(o), seed = Number.isInteger(o.seed) ? o.seed >>> 0 : 1;
    return { v: 4, cfg: cfg, seed: seed, load: cfg.mode === 'special' ? loadout(cfg, seed, o.load) : null,
      phase: 'setup', turn: 0, fleets: [null, null], defs: [[], []], shots: [[], []], used: [{}, {}], scans: [[], []],
      moves: 1, pity: [false, false], winner: null, reason: null, last: null };
  }
  // The weapon draw for both players. Each ship of the Classic fleet, in order, takes A or B from
  // rng(seed); 'own' goes on drawing for Player 2. The Small fleet just has no Carrier entry.
  // force: 'a' or 'b' (every ship that weapon; tests and older saves), or [map, map] as is.
  // Pool v1 draws rand() < 0.5 per ship (kept exactly, so old seeds draw what they drew);
  // pool v2 draws floor(rand() * choices). force 'c': every ship its last weapon.
  function loadout(cfg, seed, force) {
    var ids = shipsOf(cfg).map(function (d) { return d.id; }), rand = rng(seed), out = [], pool = poolOf(cfg);
    if (Array.isArray(force)) return force.map(function (m) { var c = {}; ids.forEach(function (id) { c[id] = m[id]; }); return c; });
    for (var p = 0; p < 2; p++) {
      var m = {};
      FLEETS.classic.ships.forEach(function (d) {
        var n = pool[d.id].length;
        var k = force === 'a' ? 0 : force === 'b' ? 1 : force === 'c' ? n - 1 : cfg.pool === 2 ? drawIndex(d.id, n, rand()) : rand() < 0.5 ? 0 : 1;
        if (ids.indexOf(d.id) >= 0) m[d.id] = pool[d.id][k];
      });
      out.push(m);
      if (cfg.draw !== 'own' && p === 0) { out.push(JSON.parse(JSON.stringify(m))); break; }
    }
    return out;
  }
  function validLoad(load, cfg) {
    if (!Array.isArray(load) || load.length !== 2) return false;
    return load.every(function (m) {
      return m && shipsOf(cfg).every(function (d) { return poolOf(cfg)[d.id].indexOf(m[d.id]) >= 0; }) && Object.keys(m).length === shipsOf(cfg).length;
    });
  }
  // ---- defenses ----
  // Why defense d cannot go on its square, given the fleet `ships` and the other defenses:
  // 'bounds', 'ship', 'taken', or null when it can.
  function checkDef(cfg, ships, defs, d) {
    var n = cfg.size;
    if (!d || !Number.isInteger(d.at) || d.at < 0 || d.at >= n * n || (d.t !== 'mine' && d.t !== 'aa')) return 'bounds';
    if (shipAt(ships || [], d.at, n)) return 'ship';
    for (var k = 0; k < (defs || []).length; k++) if (defs[k] !== d && defs[k].at === d.at) return 'taken';
    return null;
  }
  // A whole set of defenses for this fleet: exactly cfg.mines mines and cfg.aa turrets, each legal.
  function validDefs(defs, ships, cfg) {
    if (!Array.isArray(defs)) return false;
    var m = 0, a = 0;
    for (var k = 0; k < defs.length; k++) {
      if (checkDef(cfg, ships, defs, defs[k])) return false;
      if (defs[k].t === 'mine') m++; else a++;
    }
    return m === cfg.mines && a === cfg.aa;
  }
  // Random defenses on empty water for this fleet (mines first, then turrets), placed with sense
  // (v1.16.1). Guard mines sit 1-3 squares to the LEFT of a ship, in line with it (same row), so a
  // Torpedo from the left edge (the default side) meets the mine first. Each guard goes to a
  // different ship while ships with a free left spot last; a ship at column A has none and is
  // skipped. With 3 or more mines, one is a decoy in open water: not next to a ship and not on
  // any ship's left lane. Turrets take the 2-row band that guards the most ship squares not
  // guarded yet, picked at random among the bands within 1 square of the best. Short of good
  // spots, any empty water. Only the Random button calls this; saves keep their squares.
  function randomDefs(cfg, ships, rand) {
    rand = rand || Math.random;
    var n = cfg.size, out = [], k, i;
    var pick = function (l) { return l[Math.floor(rand() * l.length)]; };
    var free = function (t, i) { return !checkDef(cfg, ships, out, { t: t, at: i }); };
    var anyFree = function (t) { var l = []; for (var i = 0; i < n * n; i++) if (free(t, i)) l.push(i); return pick(l); };
    var lanes = (ships || []).map(function (s) { return leftLane(cfg, ships, s); }), lane = {};
    lanes.forEach(function (l) { l.forEach(function (i) { lane[i] = 1; }); });
    var decoy = cfg.mines >= 3 ? 1 : 0, used = [];
    for (k = 0; k < cfg.mines - decoy; k++) {
      var left = function (j) { return lanes[j].filter(function (i) { return free('mine', i); }).length > 0; };
      var js = lanes.map(function (l, j) { return j; }).filter(left), fresh = js.filter(function (j) { return used.indexOf(j) < 0; });
      if (!js.length) { out.push({ t: 'mine', at: anyFree('mine') }); continue; }
      var j = pick(fresh.length ? fresh : js);
      used.push(j);
      out.push({ t: 'mine', at: pick(lanes[j].filter(function (i) { return free('mine', i); })) });
    }
    if (decoy) {
      var open = [];
      for (i = 0; i < n * n; i++) if (free('mine', i) && !lane[i] && !nearShip(cfg, ships, i)) open.push(i);
      out.push({ t: 'mine', at: open.length ? pick(open) : anyFree('mine') });
    }
    var rows = {};
    for (k = 0; k < cfg.aa; k++) {
      var bands = [];
      for (var r = 0; r < n; r++) {
        var spots = [];
        for (var c = 0; c < n; c++) if (free('aa', r * n + c)) spots.push(r * n + c);
        if (!spots.length) continue;
        var score = guards(cfg, r * n).filter(function (g) { return !rows[g]; }).reduce(function (a, g) {
          for (var c = 0; c < n; c++) if (shipAt(ships || [], g * n + c, n)) a++;
          return a;
        }, 0);
        bands.push({ score: score, spots: spots });
      }
      var best = Math.max.apply(null, bands.map(function (b) { return b.score; }));
      var b = pick(bands.filter(function (b) { return b.score >= best - 1; }));
      var at = pick(b.spots);
      guards(cfg, at).forEach(function (g) { rows[g] = 1; });
      out.push({ t: 'aa', at: at });
    }
    return out;
  }
  // The squares to a ship's left that a guard mine may take: for each of its rows, the 1-3 squares
  // left of its leftmost square in that row, nearest first, up to (not past) another ship.
  function leftLane(cfg, ships, s) {
    var n = cfg.size, out = [], rs = [];
    for (var k = 0; k < (s.v ? s.len : 1); k++) rs.push(s.r + k);
    rs.forEach(function (r) {
      for (var c = s.c - 1; c >= 0 && c >= s.c - 3; c--) { if (shipAt(ships, r * n + c, n)) break; out.push(r * n + c); }
    });
    return out;
  }
  // Is a ship square at or next to square i (corners included)?
  function nearShip(cfg, ships, i) {
    var n = cfg.size, r = Math.floor(i / n), c = i % n;
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      var rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < n && cc < n && shipAt(ships || [], rr * n + cc, n)) return true;
    }
    return false;
  }
  // The rows an AA turret at `at` guards: its own and the one below (only its own on the last row).
  function guards(cfg, at) {
    var r = Math.floor(at / cfg.size);
    return r + 1 < cfg.size ? [r, r + 1] : [r];
  }
  // The squares of those rows, for the owner's view.
  function guardCells(cfg, at) {
    var out = [];
    guards(cfg, at).forEach(function (r) { for (var c = 0; c < cfg.size; c++) out.push(r * cfg.size + c); });
    return out;
  }
  // The live (not used up, not destroyed) defense of player o at square i, or null.
  function liveDef(st, o, i) {
    var l = (st.defs && st.defs[o]) || [];
    for (var k = 0; k < l.length; k++) if (l[k].at === i && !l[k].end) return l[k];
    return null;
  }
  // What player p knows of the other player's defenses: the ones used up or destroyed.
  function shownDefs(st, p) {
    return ((st.defs && st.defs[1 - p]) || []).filter(function (d) { return !!d.end; });
  }

  // Player p is ready with this fleet (and its defenses, when the game has them). Player 1 first,
  // then Player 2, then the battle starts (Player 1 fires first).
  function setFleet(st, p, ships, defs) {
    if (st.phase !== 'setup' || p !== st.turn || !validFleet(ships, st.cfg)) return false;
    if (st.cfg.defenses ? !validDefs(defs, ships, st.cfg) : defs && defs.length) return false;
    st.defs[p] = st.cfg.defenses ? defs.map(function (d) { return { t: d.t, at: d.at, end: null }; }) : [];
    st.fleets[p] = order(ships, st.cfg).map(function (s) { return { id: s.id, len: s.len, r: s.r, c: s.c, v: !!s.v }; });
    if (p === 0) st.turn = 1;
    else { st.phase = 'battle'; st.turn = 0; st.moves = 1; }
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
  // Is weapon d (an entry or an id) of attack type t? The Torpedo bomber is Air and Underwater.
  function isType(d, t) { d = typeof d === 'string' ? weapon(d) : d; return !!d && (d.type === t || d.also === t); }
  // Every weapon a game with this config could have: the shot, plus both of each ship's (Special mode).
  function weaponsOf(cfg) {
    if (cfg.mode !== 'special') return [WEAPONS[0]];
    var pool = poolOf(cfg);
    return WEAPONS.filter(function (w) { return !w.ship || (!!shipDef(cfg, w.ship) && pool[w.ship].indexOf(w.id) >= 0); });
  }
  // Player p's weapons this game, in fleet order (Carrier first): the shot, then one per ship.
  function armsOf(st, p) {
    var out = [WEAPONS[0]];
    if (st.cfg.mode !== 'special' || !st.load) return out;
    shipsOf(st.cfg).forEach(function (d) { var w = weapon(st.load[p][d.id]); if (w) out.push(w); });
    return out;
  }
  function shipOf(st, p, id) { return (st.fleets[p] || []).filter(function (s) { return s.id === id; })[0] || null; }
  // Is player p's weapon w lost (its ship sunk)?
  function lost(st, p, w) {
    var d = weapon(w), s = d && d.ship && shipOf(st, p, d.ship);
    return !!(s && isSunk(st, p, s));
  }
  // Uses left: Infinity for the shot; 0 when used up, lost or not player p's this game.
  function left(st, p, w) {
    var d = weapon(w);
    if (!d || armsOf(st, p).indexOf(d) < 0) return 0;
    if (!d.uses) return Infinity;
    if (lost(st, p, w)) return 0;
    return Math.max(0, d.uses - ((st.used[p] || {})[w] || 0));
  }
  // Player p's weapons for the screen: [{ id, name, short, uses, ship, left, lost }].
  function arsenal(st, p) {
    return armsOf(st, p).map(function (d) {
      return { id: d.id, name: d.name, short: d.short, uses: d.uses, ship: d.ship, left: left(st, p, d.id), lost: lost(st, p, d.id) };
    });
  }
  function afloat(st, p) { return (st.fleets[p] || []).length - sunkShips(st, p).length; }
  // How many actions go into one turn() call now: Salvo = ships afloat, fired together; else 1.
  function perTurn(st) { return st.cfg.salvo ? afloat(st, st.turn) : 1; }
  // Actions left this turn, one turn() call each (Pity: 2 after a sink; else 1).
  function movesLeft(st) { return st.cfg.salvo ? 1 : st.moves || 1; }

  // The squares weapon w covers, picked at cell `at` (Twin shot: and `at2`). dir: 'down' for an
  // Air strike or Scout down a column (else across a row); 'right' for a Torpedo from the right
  // edge (else the left). A Torpedo's squares are its whole row, in the order it travels.
  // Sonar: the column of `at`. Depth charge: the 3 x 3 area it may fire into. Atomic bomb: its 3 x 3.
  // Torpedo bomber: as a Torpedo. Bomber: 2 rows x 3 columns, the pick top centre (dir 'down':
  // 3 rows x 2 columns, the pick left middle), kept inside the sea. Dive bomb: the square.
  // Sub strike: its 1 x 3 start spot centred on the pick, kept inside the sea.
  // null = no such square or weapon.
  function area(cfg, w, at, dir, at2) {
    var n = cfg.size;
    if (!Number.isInteger(at) || at < 0 || at >= n * n) return null;
    var r = Math.floor(at / n), c = at % n, out = [], k, dr, dc;
    var add = function (rr, cc) { if (rr >= 0 && cc >= 0 && rr < n && cc < n) out.push(rr * n + cc); };
    if (w === 'shot') add(r, c);
    else if (w === 'radar' || w === 'depth' || w === 'atomic') { for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) add(r + dr, c + dc); }
    else if (w === 'cross') { add(r - 1, c); add(r, c - 1); add(r, c); add(r, c + 1); add(r + 1, c); }
    else if (w === 'xbomb') { add(r - 1, c - 1); add(r - 1, c + 1); add(r, c); add(r + 1, c - 1); add(r + 1, c + 1); }
    else if (w === 'gun') { var r0 = Math.min(r, n - 2), c0 = Math.min(c, n - 2); add(r0, c0); add(r0, c0 + 1); add(r0 + 1, c0); add(r0 + 1, c0 + 1); }
    else if (w === 'air') { for (k = -1; k <= 1; k++) { if (dir === 'down') add(r + k, c); else add(r, c + k); } }
    else if (w === 'torpedo' || w === 'tbomber') { for (k = 0; k < n; k++) add(r, dir === 'right' ? n - 1 - k : k); }
    else if (w === 'scout') { for (k = 0; k < n; k++) { if (dir === 'down') add(k, c); else add(r, k); } }
    else if (w === 'sonar') { for (k = 0; k < n; k++) add(k, c); }
    else if (w === 'dive') add(r, c);
    else if (w === 'sub') { var s0 = Math.max(0, Math.min(c - 1, n - 3)); for (k = 0; k < 3; k++) add(r, s0 + k); }
    else if (w === 'bomber') {
      var dn = dir === 'down', h = dn ? 3 : 2, wd = dn ? 2 : 3;
      var b0 = Math.max(0, Math.min(dn ? r - 1 : r, n - h)), b1 = Math.max(0, Math.min(dn ? c : c - 1, n - wd));
      for (dr = 0; dr < h; dr++) for (dc = 0; dc < wd; dc++) add(b0 + dr, b1 + dc);
    }
    else if (w === 'twin') {
      if (!Number.isInteger(at2) || at2 < 0 || at2 >= n * n || at2 === at) return null;
      out = [at, at2];
    } else return null;
    return out;
  }

  // The squares a Depth charge at `at` fires at, given the squares fired at so far: up to 3
  // distinct new squares of its 3 x 3 area, drawn from the game's seed, the player and the shot count.
  function depthCells(st, p, at, shots) { return pick3(st, p, at, shots, area(st.cfg, 'depth', at), 0); }
  // The squares a Bomber fires at: the same rule in its 2 x 3 area (another stream of the seed).
  function bomberCells(st, p, at, dir, shots) { return pick3(st, p, at, shots, area(st.cfg, 'bomber', at, dir), 0x27D4EB2F); }
  // salt 0 = the Depth charge's stream exactly as in v1.12.0.
  function stream(st, p, at, shots, salt) {
    return rng((st.seed ^ salt ^ Math.imul(p + 1, 0x9E3779B1) ^ Math.imul(shots.length + 1, 0x85EBCA6B) ^ Math.imul(at + 7, 0xC2B2AE35)) >>> 0);
  }
  function pick3(st, p, at, shots, cs, salt) {
    var fresh = cs.filter(function (i) { return shots.indexOf(i) < 0; }), rand = stream(st, p, at, shots, salt);
    for (var k = fresh.length - 1; k > 0; k--) {   // Fisher-Yates, then the first 3 in area order
      var j = Math.floor(rand() * (k + 1)), t = fresh[k]; fresh[k] = fresh[j]; fresh[j] = t;
    }
    return fresh.slice(0, 3).sort(function (a, b) { return a - b; });
  }
  // A Sub strike's direction from each of its 3 squares, 'up' or 'down', drawn from the seed,
  // the player, the shot count and the square (same game, same directions).
  function subDirs(st, p, at, shots) {
    var rand = stream(st, p, at, shots, 0x165667B1);
    return [0, 1, 2].map(function () { return rand() < 0.5 ? 'up' : 'down'; });
  }
  // Every square a Sub strike at `at` could reach: the 3 columns of its spot, both ways
  // (cfg.subWalk: only up to subWalk - 1 squares above and below the spot).
  function subReach(cfg, at) {
    var n = cfg.size, out = [], w = cfg.subWalk || n, r0 = Math.floor(at / n);
    (area(cfg, 'sub', at) || []).forEach(function (i) {
      for (var r = 0; r < n; r++) if (Math.abs(r - r0) < w) out.push(r * n + i % n);
    });
    return out;
  }
  // A path from square `from` straight up or down to the edge, the start square first
  // (cfg.subWalk: at most that many squares).
  function column(cfg, from, dir) {
    var n = cfg.size, out = [], c = from % n, w = cfg.subWalk || n;
    for (var r = Math.floor(from / n); r >= 0 && r < n && out.length < w; r += dir === 'up' ? -1 : 1) out.push(r * n + c);
    return out;
  }

  // Why these actions cannot be the turn now: 'turn', 'count', 'weapon' (none left),
  // 'nothing' (it would fire at no new square), or null when they can. picks: [{ w, at, dir, at2 }].
  function checkTurn(st, picks) {
    if (st.phase !== 'battle' || !Array.isArray(picks)) return 'turn';
    if (!picks.length || picks.length > perTurn(st)) return 'count';
    var p = st.turn, spent = {}, covered = {};
    st.shots[p].forEach(function (i) { covered[i] = 1; });
    for (var k = 0; k < picks.length; k++) {
      var q = picks[k] || {}, d = weapon(q.w), cs = area(st.cfg, q.w, q.at, q.dir, q.at2);
      if (!cs || !d) return 'nothing';
      spent[q.w] = (spent[q.w] || 0) + 1;
      if (spent[q.w] > left(st, p, q.w)) return 'weapon';
      if (d.info) {
        if (!cs.some(function (i) { return st.shots[p].indexOf(i) < 0; })) return 'nothing';
        continue;
      }
      if (q.w === 'sub') cs = subReach(st.cfg, q.at);
      var fresh = cs.filter(function (i) { return !covered[i]; });
      if (!fresh.length || (q.w === 'twin' && fresh.length < 2)) return 'nothing';
      // A Depth charge's, Bomber's or Sub strike's squares are not known until it lands: its whole
      // area (Sub strike: its 3 columns) is taken in a salvo.
      (q.w === 'depth' || q.w === 'bomber' || q.w === 'sub' ? cs : fresh).forEach(function (i) { covered[i] = 1; });
    }
    return null;
  }

  // The player to move takes one action (or a whole salvo), resolved in order.
  // Returns { acts, win, again } or null (not allowed now; nothing changes).
  // Each act: { w, at, at2?, dir?, cells: the squares newly fired at (Radar, Sonar, Scout: the area),
  //   hits: how many of them hit, sunk: ids of ships it sank, n: the count (Scout: 1 yes, 0 no),
  //   dirs?: a Sub strike's 3 directions, to?: the square a Dive bomb moved to, nul?: true when a
  //   defense stopped all of it, defs?: the defenses it met, [{ t, at, how: 'stop' (a mine stopped
  //   a travelling shot), 'null' (it stopped the whole attack) or 'shot' (destroyed) }] }.
  // again: the same player acts again (Hit = shoot again, or Pity's second action).
  function turn(st, picks) {
    if (checkTurn(st, picks)) return null;
    var p = st.turn, o = 1 - p, size = st.cfg.size, acts = [], win = false, anyHit = false, anySunk = false;
    var hidden = function (i) { return st.shots[p].indexOf(i) < 0 && !!shipAt(st.fleets[o], i, size); };
    for (var k = 0; k < picks.length && !win; k++) {
      var q = picks[k], d = weapon(q.w), cs = area(st.cfg, q.w, q.at, q.dir, q.at2), a = { w: q.w, at: q.at };
      if (q.w === 'twin') a.at2 = q.at2;
      if (q.w === 'torpedo') a.dir = q.dir === 'right' ? 'right' : 'left';
      if (q.w === 'tbomber') a.dir = q.dir === 'right' ? 'right' : 'left';
      if (q.w === 'air' || q.w === 'scout' || q.w === 'bomber') a.dir = q.dir === 'down' ? 'down' : 'across';
      if (q.w !== 'shot') st.used[p][q.w] = (st.used[p][q.w] || 0) + 1;
      var met = [], end = function (x, how) { x.end = how; x.by = q.w; met.push({ t: x.t, at: x.at, how: how }); };
      // An AA turret stops the first Air attack with a target square in a row it guards.
      if (isType(d, 'air')) {
        var rows = cs.map(function (i) { return Math.floor(i / size); });
        var aa = ((st.defs && st.defs[o]) || []).filter(function (x) {
          return x.t === 'aa' && !x.end && guards(st.cfg, x.at).some(function (r) { return rows.indexOf(r) >= 0; });
        })[0];
        if (aa) {
          end(aa, 'null');
          a.cells = []; a.hits = 0; a.sunk = []; a.nul = true; a.defs = met;
          acts.push(a);
          continue;
        }
      }
      if (d.info) {
        a.cells = cs; a.hits = 0; a.sunk = [];
        a.n = cs.filter(hidden).length;
        if (q.w === 'scout') a.n = a.n ? 1 : 0;
        var sc = { w: q.w, at: q.at, n: a.n };
        if (a.dir) sc.dir = a.dir;
        st.scans[p].push(sc);
        acts.push(a);
        continue;
      }
      var before = sunkShips(st, o).map(function (s) { return s.id; }), fired = [], j;
      var shotAt = function (i) { return st.shots[p].indexOf(i) >= 0 || fired.indexOf(i) >= 0; };
      // A sea mine in a Depth charge's area or a Sub strike's spot stops the whole attack.
      var stop = (q.w === 'depth' || q.w === 'sub') && cs.map(function (i) { return liveDef(st, o, i); }).filter(function (x) { return x && x.t === 'mine'; })[0];
      if (stop) { end(stop, 'null'); a.nul = true; }
      else if (q.w === 'torpedo' || q.w === 'tbomber' || q.w === 'sub') {
        // Travelling shots: each runs on until a ship square not hit yet (fired at, a hit), an AA
        // turret (fired at, destroyed), a sea mine (stops before it, the mine is used up) or the edge.
        var paths = [cs];
        if (q.w === 'sub') { a.dirs = subDirs(st, p, q.at, st.shots[p]); paths = cs.map(function (i, k) { return column(st.cfg, i, a.dirs[k]); }); }
        paths.forEach(function (path) {
          for (var z = 0; z < path.length; z++) {
            var i = path[z], x = liveDef(st, o, i);
            if (shotAt(i)) continue;
            if (x && x.t === 'mine') { end(x, 'stop'); break; }
            fired.push(i);
            if (x || shipAt(st.fleets[o], i, size)) break;
          }
        });
      } else {
        if (q.w === 'depth') cs = depthCells(st, p, q.at, st.shots[p]);
        if (q.w === 'bomber') cs = bomberCells(st, p, q.at, q.dir, st.shots[p]);
        if (q.w === 'dive' && !shotAt(q.at) && !shipAt(st.fleets[o], q.at, size) && !liveDef(st, o, q.at)) {
          // A miss next to a ship square not hit yet (up, right, down, left) hits that square instead.
          var r0 = Math.floor(q.at / size), c0 = q.at % size;
          var nb = [[r0 - 1, c0], [r0, c0 + 1], [r0 + 1, c0], [r0, c0 - 1]].filter(function (x) {
            return x[0] >= 0 && x[1] >= 0 && x[0] < size && x[1] < size;
          }).map(function (x) { return x[0] * size + x[1]; }).filter(function (i) {
            return !shotAt(i) && !!shipAt(st.fleets[o], i, size);
          });
          if (nb.length) { cs = [nb[0]]; a.to = nb[0]; }
        }
        for (j = 0; j < cs.length; j++) if (!shotAt(cs[j])) fired.push(cs[j]);
      }
      // A defense on a square fired at is destroyed (a miss).
      fired.forEach(function (i) { var x = liveDef(st, o, i); if (x) end(x, 'shot'); });
      fired.forEach(function (i) { st.shots[p].push(i); });
      if (met.length) a.defs = met;
      a.cells = fired;
      a.hits = fired.filter(function (i) { return !!shipAt(st.fleets[o], i, size); }).length;
      a.sunk = sunkShips(st, o).map(function (s) { return s.id; }).filter(function (id) { return before.indexOf(id) < 0; });
      if (a.hits) anyHit = true;
      if (a.sunk.length) anySunk = true;
      acts.push(a);
      win = sunkShips(st, o).length === st.fleets[o].length;
    }
    // Pity: the other player lost a ship this turn, so their next turn has 2 actions (never more).
    if (st.cfg.pity && anySunk) st.pity[o] = true;
    // All actions of one turn go in `last`, so the other player hears the whole turn. When `last`
    // is the mover's own, this is a second action of the same turn (the turn never passed in between).
    var cont = !!(st.last && st.last.p === p);
    if (win) { st.phase = 'over'; st.winner = p; st.reason = 'sunk'; }
    else {
      var stay = (st.cfg.again && anyHit) || (st.cfg.pity && st.moves > 1);
      if (st.cfg.pity) st.moves = Math.max(1, st.moves - 1);
      if (!stay) {
        st.turn = o;
        st.moves = st.cfg.pity && st.pity[o] ? 2 : 1;
        st.pity[o] = false;
      }
    }
    st.last = { p: p, acts: (cont ? st.last.acts : []).concat(acts) };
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
      if (a.w === 'twin') { if (!ok(a.at2)) return null; b.at2 = a.at2; }
      if (a.dir) b.dir = String(a.dir);
      if (Array.isArray(a.dirs)) b.dirs = a.dirs.map(function (x) { return x === 'up' ? 'up' : 'down'; });
      if (ok(a.to)) b.to = a.to;
      if (a.nul) b.nul = true;
      if (Array.isArray(a.defs)) b.defs = a.defs.filter(function (x) { return x && ok(x.at); }).map(function (x) {
        return { t: x.t === 'aa' ? 'aa' : 'mine', at: x.at, how: x.how === 'shot' || x.how === 'stop' ? x.how : 'null' };
      });
      b.cells = a.cells.slice(); b.hits = a.hits | 0;
      b.sunk = Array.isArray(a.sunk) ? a.sunk.map(String) : [];
      if (weapon(a.w).info) b.n = a.n | 0;
      return b;
    });
    return acts.every(Boolean) ? { p: l.p, acts: acts } : null;
  }
  // A saved game, checked: anything that does not add up gives null (start fresh).
  // Reads format v4, v3 (before defenses: pool v1, Defenses off), v2 (weapons before the draw:
  // every ship its A weapon; Salvo and Hit = shoot again both set read as Salvo) and v1 (before
  // weapons: always Classic, no Salvo).
  function restore(g) {
    try {
      if (!g || [1, 2, 3, 4].indexOf(g.v) < 0 || !g.cfg) return null;
      var o = g.v === 1 ? { fleet: g.cfg.fleet, touch: g.cfg.touch, again: g.cfg.again } : JSON.parse(JSON.stringify(g.cfg));
      if (g.v < 4) { delete o.pool; delete o.defenses; delete o.mines; delete o.aa; }
      if (g.v >= 3) { o.seed = g.seed; if (o.mode === 'special') { if (!validLoad(g.load, config(o))) return null; o.load = g.load; } }
      else { o.seed = 1; o.load = 'a'; delete o.rule; delete o.draw; }
      if (g.v >= 3 && !Number.isInteger(g.seed)) return null;
      var st = create(o), n = st.cfg.size * st.cfg.size;
      if (['setup', 'battle', 'over'].indexOf(g.phase) < 0 || (g.turn !== 0 && g.turn !== 1)) return null;
      for (var p = 0; p < 2; p++) {
        var f = g.fleets && g.fleets[p];
        if (f != null && !validFleet(f, st.cfg)) return null;
        st.fleets[p] = f ? order(f, st.cfg) : null;
        var df = g.v === 4 && g.defs ? g.defs[p] : [];
        if (!Array.isArray(df)) return null;
        if (f && st.cfg.defenses ? !validDefs(df, f, st.cfg) : df.length) return null;
        if (df.some(function (x) { return x.end != null && ['stop', 'null', 'shot'].indexOf(x.end) < 0; })) return null;
        st.defs[p] = df.map(function (x) { var y = { t: x.t, at: x.at, end: x.end || null }; if (x.end && weapon(x.by)) y.by = x.by; return y; });
        var sh = (g.shots && g.shots[p]) || [];
        if (!Array.isArray(sh) || sh.some(function (i) { return !Number.isInteger(i) || i < 0 || i >= n; })) return null;
        st.shots[p] = sh.slice();
        var u = (g.used && g.used[p]) || {};
        for (var w in u) {
          var d = weapon(w);
          if (!d || !d.uses || armsOf(st, p).indexOf(d) < 0 || !Number.isInteger(u[w]) || u[w] < 0 || u[w] > d.uses) return null;
          st.used[p][w] = u[w];
        }
        var sc = (g.scans && g.scans[p]) || [];
        if (!Array.isArray(sc) || sc.some(function (x) {
          return !x || !Number.isInteger(x.at) || x.at < 0 || x.at >= n || !Number.isInteger(x.n) || x.n < 0 || x.n > n ||
            (x.w != null && !(weapon(x.w) && weapon(x.w).info));
        })) return null;
        st.scans[p] = sc.map(function (x) {
          var y = { w: x.w || 'radar', at: x.at, n: x.n };
          if (x.dir) y.dir = x.dir === 'down' ? 'down' : 'across';
          return y;
        });
        st.pity[p] = !!(g.pity && g.pity[p]) && st.cfg.pity;
      }
      if (g.phase !== 'setup' && (!st.fleets[0] || !st.fleets[1])) return null;
      st.phase = g.phase; st.turn = g.turn; st.last = restoreLast(g.last, st);
      st.moves = st.cfg.pity && g.moves === 2 ? 2 : 1;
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
    arsenal: arsenal, afloat: afloat, perTurn: perTurn, area: area, checkTurn: checkTurn, turn: turn,
    POOL: POOL, POOLS: POOLS, WEIGHTS: WEIGHTS, poolOf: poolOf, RULES: RULES, loadout: loadout, armsOf: armsOf,
    movesLeft: movesLeft, depthCells: depthCells, TYPES: TYPES, DEFS: DEFS, isType: isType, bomberCells: bomberCells,
    subDirs: subDirs, subReach: subReach, SUB_WALK: SUB_WALK, column: column, checkDef: checkDef, validDefs: validDefs, randomDefs: randomDefs,
    guards: guards, guardCells: guardCells, liveDef: liveDef, shownDefs: shownDefs
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SeaBattle;
  else root.SeaBattle = SeaBattle;
})(typeof window !== 'undefined' ? window : globalThis);
