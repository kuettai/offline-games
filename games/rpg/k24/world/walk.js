// Pip Knights24 walk maps (DESIGN 15.22, walk-maps mock): the pure rules for walking inside a town, dungeon room, ruin
// or the castle yard. Node-testable, no DOM. The screen (ui/walk.js) draws the map and turns the events into fights,
// doors, chests and talk through the rules that already exist (world/dgmap.js for dungeons, town.js for shops and inns).
// A map: { id, name, kind, theme, w, h, tiles: ['row', ...], things: [{ k, x, y, ... }] }. One char per tile:
//   _ floor  . grass  , flowers  = path  + planks  s sand  ^ step  : rails  w stepping stone (walk)
//   # wall  c cliff  ~ water  T tree  P pine  r reeds  o rock  x rubble  ' ' outside (no walk)
// vs (view state): { opened: { id: 1 }, flags: { flag: 1 }, fought: { id: 1 } } says what is open, pulled and won.
// Save part: st.walk = { at, room, x, y, dir, rolls } (where you stand; the map art is never saved).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  var W = RPG.k24WalkMaps = RPG.k24WalkMaps || {};

  var BLOCK = { '#': 1, '~': 1, T: 1, P: 1, r: 1, o: 1, x: 1, ' ': 1, c: 1, H: 1 };
  // things you cannot stand on (the door tile of a house is its own act spot)
  var SOLID = { npc: 1, chest: 1, lever: 1, crate: 1, barrel: 1, well: 1, stall: 1, tent: 1, anvil: 1, column: 1, statue: 1, oak: 1,
    ore: 1, cart: 1, grave: 1, hay: 1, bush: 1, boat: 1, lamp: 1, signpost: 1, candles: 1, banner: 1, bench: 1, house: 1, camp: 1,
    boss: 1, mill: 1, hive: 1, cage: 1, brazier: 1, gear: 1, vat: 1, crystal: 1, stilt: 1, pillar: 1 };
  var ACT = { npc: 1, chest: 1, lever: 1, gate: 1, crack: 1, house: 1, signpost: 1, camp: 1, boss: 1 };
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var N4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  // dungeon room doors sit at fixed spots on the 10 x 9 room's edge (the mock's N, S, W, E)
  W.DOOR = { n: [5, 0], s: [5, 8], w: [0, 4], e: [9, 4] };
  W.OPP = { n: 's', s: 'n', w: 'e', e: 'w' };
  W.IN = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };   // one step into the room from that door
  W.DIRS = DIRS;

  // a tile grid to build maps with (data files use it)
  W.Grid = function (w, hh, c) {
    var r = []; for (var y = 0; y < hh; y++) { r.push([]); for (var x = 0; x < w; x++) r[y].push(c); }
    return { w: w, h: hh, r: r,
      set: function (x, y, ch) { if (y >= 0 && y < hh && x >= 0 && x < w) r[y][x] = ch; return this; },
      get: function (x, y) { return (r[y] && r[y][x]) || ' '; },
      rect: function (x, y, ww, h2, ch) { for (var j = y; j < y + h2; j++) for (var i = x; i < x + ww; i++) this.set(i, j, ch); return this; },
      hl: function (x0, x1, y, ch) { return this.rect(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, ch); },
      vl: function (x, y0, y1, ch) { return this.rect(x, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1, ch); },
      rows: function () { return r.map(function (a) { return a.join(''); }); } };
  };
  // a small stable hash in [0, 1) (layouts and the pass roll use it; Math.random is never used)
  W.hash = function (x, y, s) { var n = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  W.seed = function (str) { var n = 7; for (var i = 0; i < str.length; i++) n = (Math.imul(n, 31) + str.charCodeAt(i)) | 0; return n; };

  W.at = function (M, x, y) { var r = M.tiles[y]; return r ? (r[x] || ' ') : ' '; };
  W.walkable = function (ch) { return !BLOCK[ch]; };
  function vsOf(vs) { vs = vs || {}; return { opened: vs.opened || {}, flags: vs.flags || {}, fought: vs.fought || {} }; }
  W.live = function (p, vs) { var F = vsOf(vs).flags; return !(p.when && !F[p.when]) && !(p.gone && F[p.gone]); };
  // the tiles a thing covers: [x, y, w, h]
  W.foot = function (p) {
    if (p.k === 'oak') return [p.x, p.y + 1, 3, 2];
    if (p.k === 'house' || p.k === 'mill') return [p.x, p.y, p.w || 1, p.h || 1];
    if (p.k === 'stall' || p.k === 'boat' || p.k === 'tent') return [p.x, p.y, p.w || 1, 1];
    return [p.x, p.y, 1, 1];
  };
  W.thingsAt = function (M, vs, x, y) {
    var out = [];
    M.things.forEach(function (p) { if (!W.live(p, vs)) return; var f = W.foot(p); if (x >= f[0] && x < f[0] + f[2] && y >= f[1] && y < f[1] + f[3]) out.push(p); });
    return out;
  };
  function shut(p, F) { return (p.k === 'gate' || p.k === 'crack') && !F[p.flag]; }
  W.blocked = function (M, vs, x, y) {
    if (x < 0 || y < 0 || x >= M.w || y >= M.h) return true;
    var F = vsOf(vs).flags, ts = W.thingsAt(M, vs, x, y);
    if (!W.walkable(W.at(M, x, y)) && !ts.some(function (p) { return (p.k === 'crack' || p.k === 'gate' || p.door) && F[p.flag]; })) return true;
    for (var i = 0; i < ts.length; i++) { var p = ts[i]; if (SOLID[p.k] || shut(p, F)) return true; }
    return false;
  };
  function doorSpot(p) { return [p.x + (p.d != null ? p.d : Math.floor((p.w || 1) / 2)), p.y + (p.h || 1) - 1]; }
  // the thing you act on at a tile (a house only at its door spot)
  W.actor = function (M, vs, x, y) {
    var F = vsOf(vs).flags, ts = W.thingsAt(M, vs, x, y);
    for (var i = 0; i < ts.length; i++) {
      var p = ts[i]; if (!ACT[p.k]) continue;
      if ((p.k === 'gate' || p.k === 'crack') && F[p.flag]) continue;
      if (p.k === 'house') { var d = doorSpot(p); if (!(x === d[0] && y === d[1]) || !p.door) continue; }
      return p;
    }
    return null;
  };
  // path(M, vs, from, tx, ty) -> { steps: [[x, y]], act, at } or null. BFS, 4 ways. A blocked but actable target:
  // walk next to it, then act on it.
  W.path = function (M, vs, from, tx, ty) {
    var Wd = M.w, goal = {}, act = null;
    if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) return null;
    if (!W.blocked(M, vs, tx, ty)) goal[ty * Wd + tx] = 1;
    else {
      act = W.actor(M, vs, tx, ty); if (!act) return null;
      N4.forEach(function (d) { var x = tx + d[0], y = ty + d[1]; if ((x === from.x && y === from.y) || !W.blocked(M, vs, x, y)) goal[y * Wd + x] = 1; });
      if (act.k === 'house') { var s = doorSpot(act); goal = {}; if (!W.blocked(M, vs, s[0], s[1] + 1) || (from.x === s[0] && from.y === s[1] + 1)) goal[(s[1] + 1) * Wd + s[0]] = 1; }
    }
    var start = from.y * Wd + from.x, prev = {}, q = [start], qi = 0; prev[start] = -1;
    while (qi < q.length) {
      var c = q[qi++];
      if (goal[c]) { var out = []; while (c !== start) { out.unshift([c % Wd, (c / Wd) | 0]); c = prev[c]; } return { steps: out, act: act, at: [tx, ty] }; }
      var cx = c % Wd, cy = (c / Wd) | 0;
      for (var k = 0; k < 4; k++) {
        var nx = cx + N4[k][0], ny = cy + N4[k][1], n = ny * Wd + nx;
        if (nx < 0 || ny < 0 || nx >= Wd || ny >= M.h || prev[n] !== undefined || W.blocked(M, vs, nx, ny)) continue;
        prev[n] = c; q.push(n);
      }
    }
    return null;
  };
  W.face = function (from, x, y) { var dx = x - from.x, dy = y - from.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); };
  W.facing = function (M, vs, pos) { var d = DIRS[pos.dir] || DIRS.down; return W.actor(M, vs, pos.x + d[0], pos.y + d[1]); };
  // enter(M, vs, x, y) -> events when you stand on a tile: key, foe, boss, door, exit
  W.enter = function (M, vs, x, y) {
    var ev = [], V = vsOf(vs);
    W.thingsAt(M, vs, x, y).forEach(function (p) {
      if (p.k === 'keyitem' && !V.opened[p.id]) ev.push({ type: 'key', id: p.id, p: p });
      if (p.k === 'foe') ev.push({ type: 'foe', id: p.id, fought: !!V.fought[p.id], p: p });
      if (p.k === 'exit') ev.push({ type: 'exit', p: p });
      if (p.door && p.to) ev.push({ type: 'door', to: p.to, side: p.side, p: p });
    });
    return ev;
  };
  // act(M, vs, p) -> one event for the thing you tapped or faced
  W.act = function (M, vs, p) {
    if (!p) return [];
    var V = vsOf(vs);
    switch (p.k) {
      case 'npc': return [{ type: 'talk', who: p.who, lines: p.say || [], p: p }];
      case 'signpost': return [{ type: 'talk', who: null, lines: [p.name || '...'], p: p }];
      case 'house': return [{ type: 'house', door: p.door, p: p }];
      case 'chest': return [V.opened[p.id] ? { type: 'empty', p: p } : { type: 'chest', id: p.id, p: p }];
      case 'lever': return [V.flags[p.flag] ? { type: 'done', p: p } : { type: 'lever', id: p.id, p: p }];
      case 'gate': case 'crack': return [{ type: 'locked', why: p.hint || '', p: p }];
      case 'camp': return [{ type: 'camp', p: p }];
      case 'boss': return [{ type: 'boss', p: p }];
    }
    return [];
  };
  // the spot you arrive at when you come in through a door on side `side` (a 10 x 9 dungeon room)
  W.arrive = function (side) { var d = W.DOOR[side], s = W.IN[side]; return { x: d[0] + s[0], y: d[1] + s[1], dir: { n: 'down', s: 'up', w: 'right', e: 'left' }[side] }; };
  // reach(M, vs, from) -> { 'x,y': true } every tile you can stand on from `from` (checks and tests)
  W.reach = function (M, vs, from) {
    var seen = {}, q = [[from.x, from.y]], qi = 0; seen[from.x + ',' + from.y] = true;
    while (qi < q.length) {
      var c = q[qi++];
      N4.forEach(function (d) { var x = c[0] + d[0], y = c[1] + d[1], k = x + ',' + y; if (seen[k] || W.blocked(M, vs, x, y)) return; seen[k] = true; q.push([x, y]); });
    }
    return seen;
  };

  // ---- rule 7 on walk maps: a won foe mark starts a fight on a later pass tune.passFight of the time ----
  // roll(st, key) -> 0..99, seeded by the save and a counter (the same walk gives the same rolls)
  // Each save gets its own seed the first time it rolls (from the clock, or opts seed in tests), so saves do not share
  // one roll order; the place key and a counter are mixed in (mulberry32), and over many rolls it stays at 30%.
  W.roll = function (st, key, seed) {
    var S = st.walk = st.walk || {}; S.rolls = (S.rolls || 0) + 1;
    if (S.seed == null) S.seed = seed != null ? seed | 0 : (Date.now() % 2147483647) | 0;
    var a = (S.seed ^ W.seed(String(key || ''))) + Math.imul(S.rolls, 0x9E3779B9) | 0;
    a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return Math.floor((((a ^ (a >>> 14)) >>> 0) / 4294967296) * 100);
  };
  W.passFight = function (st, key) { var r = W.roll(st, key); return { roll: r, fight: r < Math.round(RPG.k24Tune.passFight * 100) }; };
  // night look by the phone clock (15.11: 20:00 to 04:00, the same clock as night stops)
  W.night = function (date) { return RPG.k24IsNight(date); };

  // ---- save part ----
  W.state = function (st) { var S = st.walk = st.walk || {}; S.rolls = S.rolls || 0; return S; };
  // put(st, at, room, pos): where you stand now (saved on each room or place change)
  W.put = function (st, at, room, pos) { var S = W.state(st); S.at = at; S.room = room || null; S.x = pos.x; S.y = pos.y; S.dir = pos.dir || 'down'; return S; };
  // spot(st, at, room, M, fallback) -> a standing spot for this map: the saved one when it is still free, else fallback
  W.spot = function (st, at, room, M, vs, fb) {
    var S = W.state(st);
    if (S.at === at && (S.room || null) === (room || null) && S.x != null && !W.blocked(M, vs, S.x, S.y)) return { x: S.x, y: S.y, dir: S.dir || 'down' };
    return W.free(M, vs, fb);
  };
  // free(M, vs, p) -> p when free, else the nearest free tile (a ring search)
  W.free = function (M, vs, p) {
    if (!W.blocked(M, vs, p.x, p.y)) return { x: p.x, y: p.y, dir: p.dir || 'down' };
    for (var r = 1; r < Math.max(M.w, M.h); r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!W.blocked(M, vs, p.x + dx, p.y + dy)) return { x: p.x + dx, y: p.y + dy, dir: p.dir || 'down' };
    }
    return { x: p.x, y: p.y, dir: 'down' };
  };
  W.SOLID = SOLID;
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
