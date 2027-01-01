// RPG engine part 7: walkable dungeons. Rooms are tile strings; foes walk fixed routes one step per party step and
// start a fight when the party is inside their sight ring; chests, switches, a hidden cracked wall, a camp, a refill
// pad, doors between rooms (autosave) and the boss spot. Foes come back when you walk in again; chests stay open.
// Tiles: '#' wall, '.' floor, 'G' gate (open once its switch is pressed), 'X' cracked wall (opens with A).
// Any other tile letter is solid (towns draw 'H' houses and 'w' wells). A room's `walls: [{ at, needTech, text, hint }]`
// makes an 'X' that only a hero who knows needTech can break (it costs that tech's EN); a chest's `learn: { hero: tech }`
// teaches a tech (kept in heroes[h].extra). Survey (a field skill) shows the hidden spots of the floor (RPG.dgHidden).
// Locks from another room (RPG-RULES 4): an 'L' tile is a locked door, open while st.flags[lock.flag] is set
// (room `locks: [{ at, flag, text, hint }]`). A flag is set by a lever (room `levers: { k: { at, flag, text } }`),
// a switch's `flag` or a chest's `flag` (a key) in ANOTHER room (tools/rpg-check.js checks that).
// Heal spots (camp, pad) heal once, then recharge (engine/rules.js).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  RPG.dgDef = function (D, st) { return st.dg && (st.dg.town ? D.towns : D.dungeons)[st.dg.id]; };
  RPG.dgRoom = function (D, st) { var G = RPG.dgDef(D, st); return G && G.rooms[st.dg.room]; };
  function mem(st, id) { var m = (st.dgs[id] = st.dgs[id] || { sw: {}, wall: {}, boss: false }); m.swo = m.swo || {}; return m; }
  // A hero learns a tech for good (kept in heroes[h].extra, read by RPG.known), with full uses.
  RPG.teach = function (D, st, h, tech) {
    var H = st.heroes[h];
    if (!H) return false;
    H.extra = H.extra || [];
    if (H.extra.indexOf(tech) < 0) H.extra.push(tech);
    if (D.techs[tech].uses) H.uses[tech] = D.techs[tech].uses;
    return true;
  };
  // Press a switch. One switch (sw: { at, flag, text }): opens the room's gates, sets its flag. Ordered switches
  // (sw: [{ at, order, text }], wrong, swScene): pressed in order they light one by one; a wrong one resets them (the
  // room's `wrong` words); the last one opens the room and plays swScene. Returns { kind: 'switch', text, wrong, scene }.
  function pressSwitch(D, st, m, R, t) {
    var room = st.dg.room;
    if (!Array.isArray(R.sw)) {
      m.sw[room] = true;
      if (R.sw.flag) st.flags[R.sw.flag] = true;
      return { kind: 'switch', text: R.sw.text || '' };
    }
    var n = m.swo[room] || 0;
    if (t.def.order !== n + 1) { m.swo[room] = 0; return { kind: 'switch', wrong: true, text: R.wrong || '' }; }
    m.swo[room] = n + 1;
    if (n + 1 < R.sw.length) return { kind: 'switch', text: t.def.text || '' };
    m.sw[room] = true;
    return { kind: 'switch', text: t.def.text || '', scene: R.swScene || null };
  }
  function eq(a, x, y) { return a && a[0] === x && a[1] === y; }
  function healWait(D, st, kind) { return RPG.healWait ? RPG.healWait(D, st, RPG.healKey(st, kind)) : 0; }
  function heal(D, st, kind) { if (!RPG.healUse) { RPG.rest(D, st); return { healed: true, wait: 0 }; } return RPG.healUse(D, st, RPG.healKey(st, kind)); }
  // The lock rule at a tile of this room ({ at, flag, text, hint }), or null.
  RPG.dgLock = function (D, st, x, y) { return (RPG.dgRoom(D, st).locks || []).filter(function (L) { return eq(L.at, x, y); })[0] || null; };

  // Enter a dungeon (or a town: town = true, a room set from D.towns) at its first room's start.
  RPG.dgEnter = function (D, st, id, town) {
    var R = (town ? D.towns : D.dungeons)[id].rooms[0];
    st.dg = { id: id, room: 0, x: R.start[0], y: R.start[1], step: 0, gone: {}, pads: {} };
    if (town) st.dg.town = true;
    mem(st, id);
    return st.dg;
  };
  RPG.dgLeave = function (D, st) { st.dg = null; };
  // Foes still walking in this room, with where they stand now.
  RPG.dgFoes = function (D, st) {
    var R = RPG.dgRoom(D, st);
    return (R.foes || []).filter(function (f) { return !st.dg.gone[f.id]; }).map(function (f) {
      var p = f.route[st.dg.step % f.route.length];
      return { id: f.id, group: f.group, x: p[0], y: p[1], sight: f.sight == null ? 1 : f.sight };
    });
  };
  // A thing standing on a tile (solid): chest, switch, camp, pad, boss, sign. Returns { kind, key, def } or null.
  RPG.dgThing = function (D, st, x, y) {
    var R = RPG.dgRoom(D, st), m = mem(st, st.dg.id), k;
    for (k in (R.chests || {})) if (eq(R.chests[k].at, x, y)) return { kind: 'chest', key: k, def: R.chests[k], done: !!st.opened[st.dg.id + ':' + k] };
    if (R.sw && !Array.isArray(R.sw) && eq(R.sw.at, x, y)) return { kind: 'switch', def: R.sw, done: !!m.sw[st.dg.room] };
    if (Array.isArray(R.sw)) for (k = 0; k < R.sw.length; k++) if (eq(R.sw[k].at, x, y)) return { kind: 'switch', key: k, def: R.sw[k], done: !!m.sw[st.dg.room], lit: (m.swo[st.dg.room] || 0) >= R.sw[k].order };
    if (R.levers) for (k in R.levers) if (eq(R.levers[k].at, x, y)) return { kind: 'lever', key: k, def: R.levers[k], done: !!st.flags[R.levers[k].flag] };
    if (R.camp && eq(R.camp, x, y)) return { kind: 'camp', wait: healWait(D, st, 'camp') };
    if (R.pad && eq(R.pad, x, y)) return { kind: 'pad', wait: healWait(D, st, 'pad') };
    if (R.boss && eq(R.boss.at, x, y) && !m.boss) return { kind: 'boss', def: R.boss };
    if (R.npcs) for (k in R.npcs) if (eq(R.npcs[k].at, x, y) && RPG.npcHere(st, R.npcs[k])) return { kind: 'npc', key: k, def: R.npcs[k] };
    if (R.signs) for (k in R.signs) if (eq(R.signs[k].at, x, y)) return { kind: 'sign', key: k, def: R.signs[k] };
    return null;
  };
  RPG.dgTile = function (D, st, x, y) {
    var R = RPG.dgRoom(D, st), row = R.tiles[y];
    if (!row || x < 0 || x >= row.length) return '#';
    var c = row.charAt(x), m = mem(st, st.dg.id);
    if (c === 'G') return m.sw[st.dg.room] ? '.' : 'G';
    if (c === 'X') return m.wall[st.dg.room + ':' + x + ',' + y] ? '.' : 'X';
    if (c === 'L') { var L = RPG.dgLock(D, st, x, y); return L && st.flags[L.flag] ? '.' : 'L'; }
    return c;
  };
  RPG.dgFree = function (D, st, x, y) {
    var t = RPG.dgTile(D, st, x, y);
    return (t === '.' || t === 'D' || t === 'E') && !RPG.dgThing(D, st, x, y);
  };
  // Shortest walk to (tx, ty) through free tiles (BFS). To a solid thing: to a tile next to it. [] if none.
  RPG.dgPath = function (D, st, tx, ty) {
    var R = RPG.dgRoom(D, st), W = R.tiles[0].length, H = R.tiles.length, sx = st.dg.x, sy = st.dg.y;
    var goal = {}, solid = !RPG.dgFree(D, st, tx, ty);
    if (solid) RPG.keys(RPG.DIRS).forEach(function (d) { var v = RPG.DIRS[d]; goal[(tx + v[0]) + ',' + (ty + v[1])] = 1; });
    else goal[tx + ',' + ty] = 1;
    if (goal[sx + ',' + sy]) return [];
    var prev = {}, q = [[sx, sy]], seen = {}; seen[sx + ',' + sy] = 1;
    while (q.length) {
      var p = q.shift();
      for (var d in RPG.DIRS) {
        var v = RPG.DIRS[d], nx = p[0] + v[0], ny = p[1] + v[1], key = nx + ',' + ny;
        if (seen[key] || nx < 0 || ny < 0 || nx >= W || ny >= H || !RPG.dgFree(D, st, nx, ny)) continue;
        seen[key] = 1; prev[key] = [p[0], p[1], d];
        if (goal[key]) {
          var out = [], c = key;
          while (prev[c]) { out.unshift(prev[c][2]); c = prev[c][0] + ',' + prev[c][1]; }
          return out;
        }
        q.push([nx, ny]);
      }
    }
    return null;
  };
  // Is a foe that can see the party in this room? Returns its def or null.
  RPG.dgSeen = function (D, st) {
    var x = st.dg.x, y = st.dg.y;
    return RPG.dgFoes(D, st).filter(function (f) { return Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= f.sight; })[0] || null;
  };
  // One step. Returns { moved, door, exit, fight } (fight: the foe that saw you).
  RPG.dgStep = function (D, st, dir) {
    var v = RPG.DIRS[dir], g = st.dg, nx = g.x + v[0], ny = g.y + v[1], out = { moved: false };
    g.face = dir;
    if (!RPG.dgFree(D, st, nx, ny)) return out;
    g.x = nx; g.y = ny; g.step++; out.moved = true;
    var R = RPG.dgRoom(D, st), dr = (R.doors || []).filter(function (d) { return eq(d.at, nx, ny); })[0];
    if (dr) { g.room = dr.to; g.x = dr.toAt[0]; g.y = dr.toAt[1]; out.door = dr; return out; }
    if (R.exit && eq(R.exit, nx, ny)) { out.exit = true; return out; }
    var f = RPG.dgSeen(D, st);
    if (f) out.fight = f;
    return out;
  };
  // Press A: act on a thing next to the party (or a cracked wall). Returns what happened.
  RPG.dgAct = function (D, st) {
    var g = st.dg, m = mem(st, g.id), R = RPG.dgRoom(D, st), dirs = g.face ? [g.face].concat(RPG.keys(RPG.DIRS)) : RPG.keys(RPG.DIRS);
    for (var i = 0; i < dirs.length; i++) {
      var v = RPG.DIRS[dirs[i]], x = g.x + v[0], y = g.y + v[1], t = RPG.dgThing(D, st, x, y);
      if (t && !(t.done && t.kind !== 'sign')) {
        if (t.kind === 'chest') {
          st.opened[g.id + ':' + t.key] = true;
          if (t.def.flag) st.flags[t.def.flag] = true;   // a key: opens a lock in another room
          var got = RPG.takeLoot(D, st, t.def);
          got.learned = RPG.keys(t.def.learn).filter(function (h) { return st.heroes[h]; }).map(function (h) { RPG.teach(D, st, h, t.def.learn[h]); return { hero: h, tech: t.def.learn[h] }; });
          return { kind: 'chest', key: t.key, loot: got };
        }
        if (t.kind === 'switch') return pressSwitch(D, st, m, R, t);
        if (t.kind === 'lever') { st.flags[t.def.flag] = true; return { kind: 'lever', text: t.def.text || '' }; }
        if (t.kind === 'camp') { var hc = heal(D, st, 'camp'); st.safe = { dg: RPG.copy(g) }; return { kind: 'camp', healed: hc.healed, wait: hc.wait }; }
        if (t.kind === 'pad') { var hp = heal(D, st, 'pad'); return { kind: 'pad', healed: hp.healed, wait: hp.wait }; }
        if (t.kind === 'boss') return { kind: 'boss', def: t.def };
        if (t.kind === 'sign') return { kind: 'sign', def: t.def };
        if (t.kind === 'npc') return { kind: 'npc', key: t.key, def: t.def };
      }
      if (RPG.dgTile(D, st, x, y) === 'L') { var Lk = RPG.dgLock(D, st, x, y); return { kind: 'locked', x: x, y: y, text: (Lk && Lk.hint) || 'Locked. Something in another room opens it.' }; }
      if (RPG.dgTile(D, st, x, y) === 'X') {
        var W = RPG.dgWall(D, st, x, y), by = null;
        if (W && W.needTech) {
          by = st.party.filter(function (h) { var H = st.heroes[h], T = D.techs[W.needTech]; return !H.down && RPG.known(D, st, h).indexOf(W.needTech) >= 0 && !(T.cost && H.en < T.cost); })[0];
          if (!by) return { kind: 'sealed', x: x, y: y, text: W.hint || '' };
          if (D.techs[W.needTech].cost) st.heroes[by].en -= D.techs[W.needTech].cost;
        }
        m.wall[g.room + ':' + x + ',' + y] = true;
        return { kind: 'wall', x: x, y: y, text: (W && W.text) || '', hero: by, tech: W && W.needTech };
      }
    }
    return { kind: 'none' };
  };
  // The wall rule at a tile of this room ({ at, needTech, text, hint }), or null.
  RPG.dgWall = function (D, st, x, y) { return (RPG.dgRoom(D, st).walls || []).filter(function (W) { return eq(W.at, x, y); })[0] || null; };
  // Hidden spots of this room still to find: unbroken 'X' walls and unopened secret chests ([{ x, y, kind }]).
  RPG.dgHidden = function (D, st) {
    var R = RPG.dgRoom(D, st), out = [];
    R.tiles.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (RPG.dgTile(D, st, x, y) === 'X') out.push({ x: x, y: y, kind: 'wall' }); });
    RPG.keys(R.chests).forEach(function (k) { var C = R.chests[k]; if (C.secret && !st.opened[st.dg.id + ':' + k]) out.push({ x: C.at[0], y: C.at[1], kind: 'chest' }); });
    return out;
  };
  // The fight with a walking foe was won: it stays gone until the party leaves the dungeon.
  RPG.dgBeat = function (D, st, fid) { st.dg.gone[fid] = true; };
  // Chests in a dungeon: [opened, total].
  RPG.dgChests = function (D, st, id) {
    var n = 0, done = 0;
    if (!D.dungeons[id]) return [0, 0];
    D.dungeons[id].rooms.forEach(function (R) { RPG.keys(R.chests).forEach(function (k) { n++; if (st.opened[id + ':' + k]) done++; }); });
    return [done, n];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
