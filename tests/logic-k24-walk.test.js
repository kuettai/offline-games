// Pip Knights24 walk maps (DESIGN 15.22): path finding, dungeon rooms drawn from the room graph (doors where the graph
// says, every door and thing reachable), locks opened from ANOTHER room, the 30% pass roll, the night clock, every
// town / ruin / castle place walkable with its own look, board stops that open a walk map, and old saves.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const K24UI = globalThis.K24UI;
const D = RPG.k24D, W = RPG.k24WalkMaps;
const open = (M) => { const f = {}; M.things.forEach((t) => { if (t.flag) f[t.flag] = 1; }); return { flags: f, opened: {}, fought: {} }; };
const fresh = () => K24UI.fresh(D);

test('path: shortest way round walls; a blocked target you can act on is walked next to', () => {
  const G = W.Grid(7, 5, '_'); G.vl(3, 0, 3, '#');
  const M = { w: 7, h: 5, tiles: G.rows(), things: [{ k: 'chest', x: 6, y: 0, id: 'c' }] };
  const r = W.path(M, {}, { x: 0, y: 0 }, 6, 2);
  assert.ok(r); assert.strictEqual(r.steps.length, 4 + 6 + 2, 'round the wall: 4 down, 6 across, 2 up');
  assert.deepStrictEqual(r.steps[r.steps.length - 1], [6, 2]);
  const c = W.path(M, {}, { x: 0, y: 0 }, 6, 0);
  assert.strictEqual(c.act.k, 'chest'); const e = c.steps[c.steps.length - 1];
  assert.strictEqual(Math.abs(e[0] - 6) + Math.abs(e[1] - 0), 1, 'ends beside the chest');
  assert.strictEqual(W.path(M, {}, { x: 0, y: 0 }, 3, 1), null, 'a wall tile is no target');
  const G2 = W.Grid(5, 3, '_'); G2.vl(2, 0, 2, '#');
  assert.strictEqual(W.path({ w: 5, h: 3, tiles: G2.rows(), things: [] }, {}, { x: 0, y: 0 }, 4, 0), null, 'no way through');
});

test('dungeon rooms: 10 x 9, doors where the graph says, everything reachable, no two rooms alike', () => {
  const seen = new Set();
  for (const id of Object.keys(D.dungeons)) {
    const Mp = D.dungeons[id].map;
    for (const rid of Object.keys(Mp.rooms)) {
      const M = W.dgRoom(D, id, rid), vs = open(M), R = W.reach(M, vs, { x: 5, y: 4 });
      assert.strictEqual(M.w, 10); assert.strictEqual(M.h, 9); assert.strictEqual(M.tiles.length, 9);
      const doors = W.dgDoors(Mp, rid);
      assert.strictEqual(M.things.filter((t) => t.door).length, doors.length, id + '/' + rid + ' one door per graph edge');
      for (const d of doors) {
        const t = M.things.find((x) => x.door && x.to === d.to);
        assert.ok(t && t.side === d.side, id + '/' + rid + ' door to ' + d.to + ' on side ' + d.side);
        const a = W.arrive(d.side); assert.ok(R[a.x + ',' + a.y], id + '/' + rid + ' door ' + d.side + ' reachable');
        if (d.opt.lock || d.opt.lever) assert.strictEqual(t.k, 'gate', id + '/' + rid + ' a lock is drawn as a gate');
        if (d.opt.secret) assert.strictEqual(t.k, 'crack', id + '/' + rid + ' a secret door is a cracked wall');
      }
      M.things.filter((t) => !t.deco && !t.wall && !t.door && t.k !== 'exit').forEach((t) => assert.ok(W.dgNear(R, [t.x, t.y]), id + '/' + rid + ' ' + t.k + ' reachable'));
      const R0 = Mp.rooms[rid];
      assert.strictEqual(M.things.filter((t) => t.k === 'foe').length, (R0.foes || []).length, id + '/' + rid + ' every foe is a visible mark');
      assert.strictEqual(M.things.filter((t) => t.k === 'chest').length, Object.keys(R0.chests || {}).length);
      if (rid === Mp.start) assert.ok(M.things.some((t) => t.k === 'exit'), id + ' the way in has an exit to the board');
      const sig = M.tiles.join('/'); assert.ok(!seen.has(sig), id + '/' + rid + ' layout not reused'); seen.add(sig);
    }
  }
});

test('a lock opens from another room: the Reed Key in the Eel Nook opens the camp door in the Root Hall', () => {
  const st = fresh(), id = 'd_reedden', S = K24UI.dgState(st, id);
  Object.keys(D.dungeons[id].map.rooms).forEach((r) => { (D.dungeons[id].map.rooms[r].foes || []).forEach((f) => { S.won[r + '.' + f.id] = true; }); S.seen[r] = true; });
  S.at = 'hall';
  let P = K24UI.walkPlace(D, st, 'dg:' + id);
  const g = P.map.things.find((t) => t.to === 'camp');
  assert.strictEqual(g.k, 'gate'); assert.ok(W.blocked(P.map, P.vs, g.x, g.y), 'shut without the key');
  assert.ok(!P.map.things.some((t) => t.k === 'keyitem'), 'the key is not in the lock room');
  S.at = 'nook'; P = K24UI.walkPlace(D, st, 'dg:' + id);
  const k = P.map.things.find((t) => t.k === 'keyitem'); assert.ok(k, 'the key lies in the Eel Nook');
  assert.ok(W.enter(P.map, P.vs, k.x, k.y).some((e) => e.type === 'key'), 'walking over the key picks it up');
  assert.ok(RPG.k24DgTake(D, st, id, 'key').ok);
  S.at = 'hall'; P = K24UI.walkPlace(D, st, 'dg:' + id);
  assert.ok(!W.blocked(P.map, P.vs, g.x, g.y), 'the gate is open now');
  // the lever in the Root Store shows the hidden Feather Hollow door in the Root Hall
  const c = P.map.things.find((t) => t.to === 'hollow'); assert.strictEqual(c.k, 'crack'); assert.ok(W.blocked(P.map, P.vs, c.x, c.y));
  S.at = 'store'; assert.ok(RPG.k24DgTake(D, st, id, 'lever').ok);
  S.at = 'hall'; P = K24UI.walkPlace(D, st, 'dg:' + id);
  assert.ok(!W.blocked(P.map, P.vs, c.x, c.y), 'the cracked wall opens from the other room');
  // every locked door of every dungeon: its key / lever is in a different room
  for (const did of Object.keys(D.dungeons)) {
    const Mp = D.dungeons[did].map;
    Mp.doors.filter((d) => d[2] && (d[2].lock || d[2].lever || d[2].secret)).forEach((d) => {
      const o = d[2], holder = Object.keys(Mp.rooms).find((r) => o.lock ? Mp.rooms[r].key === o.lock : Mp.rooms[r].lever === (o.lever || o.secret));
      assert.ok(holder && holder !== d[0] && holder !== d[1], did + ' ' + d[0] + '-' + d[1] + ' opened from ' + holder);
    });
  }
});

test('foes: must-fight first (doors to new rooms stay shut), then 30% per pass', () => {
  const st = fresh(), id = 'd_reedden'; K24UI.dgState(st, id);
  const P = K24UI.walkPlace(D, st, 'dg:' + id), f = P.map.things.find((t) => t.k === 'foe');
  assert.ok(W.enter(P.map, P.vs, f.x, f.y).some((e) => e.type === 'foe' && !e.fought), 'a live foe: a fight');
  assert.ok(!RPG.k24DgMove(D, st, id, 'reeds').ok, 'no way on past a live foe');
  RPG.k24DgWin(D, st, id, f.id);
  const P2 = K24UI.walkPlace(D, st, 'dg:' + id);
  assert.ok(W.enter(P2.map, P2.vs, f.x, f.y).some((e) => e.type === 'foe' && e.fought), 'won: a fought mark');
  let n = 0; for (let i = 0; i < 2000; i++) if (W.passFight(st, 'x').fight) n++;
  assert.ok(n > 2000 * 0.27 && n < 2000 * 0.33, '30% of passes fight: ' + n);
  const seq = (seed, key) => { const x = fresh(); const r = []; for (let i = 0; i < 20; i++) r.push(W.roll(x, key, seed)); return r.join(); };
  assert.strictEqual(seq(5, 'k'), seq(5, 'k'), 'the same save seed gives the same rolls');
  assert.notStrictEqual(seq(5, 'k'), seq(6, 'k'), 'another save rolls in another order');
  assert.notStrictEqual(seq(5, 'a'), seq(5, 'b'), 'another place rolls in another order');
  const firsts = new Set(); for (let s = 1; s <= 50; s++) firsts.add(seq(s * 7919, 'dg:d_reedden/mouth.r1').slice(0, 14));
  assert.ok(firsts.size > 45, 'saves do not share one roll order: ' + firsts.size + ' of 50');
  let lo = 0; for (let s = 1; s <= 50; s++) { const x = fresh(); let q = 0; for (let i = 0; i < 10; i++) if (W.roll(x, 'dg:d_reedden/mouth.r1', s) < 30) q++; if (q === 0) lo++; }
  assert.ok(lo < 10, 'a long quiet start is rare: ' + lo + ' of 50 saves had 10 quiet passes');
  const fr = fresh(); W.roll(fr, 'k'); assert.ok(fr.walk.seed != null, 'a new save takes its own seed');
});

test('night by the phone clock: 20:00 to 04:00; a town wears its night look', () => {
  assert.ok(W.night(new Date(2027, 0, 1, 20, 0))); assert.ok(W.night(new Date(2027, 0, 1, 3, 59)));
  assert.ok(!W.night(new Date(2027, 0, 1, 4, 0))); assert.ok(!W.night(new Date(2027, 0, 1, 19, 59)));
  const st = fresh();
  assert.ok(K24UI.walkPlace(D, st, 'town:lowferry', new Date(2027, 0, 1, 22)).vs.flags.night);
  assert.ok(!K24UI.walkPlace(D, st, 'town:lowferry', new Date(2027, 0, 1, 12)).vs.flags.night);
  for (const id of Object.keys(W.PLACES)) assert.ok(K24UI.walkLook(id).nightCol, id + ' has a night colour');
  const night = K24UI.walkPlace(D, st, 'town:coppersteps', new Date(2027, 0, 1, 22)), day = K24UI.walkPlace(D, st, 'town:coppersteps', new Date(2027, 0, 1, 12));
  assert.ok(night.map.things.some((t) => t.who === 'nightwatch' && W.live(t, night.vs)) && !day.map.things.some((t) => t.who === 'nightwatch' && W.live(t, day.vs)), 'a night-only person');
});

test('towns, ruins and the castle: each its own layout and look; doors, exits and people reachable', () => {
  const lay = new Set(), pal = new Set();
  for (const id of Object.keys(W.PLACES)) {
    const P0 = W.PLACES[id], L = K24UI.walkLook(id);
    assert.ok(!lay.has(P0.tiles.join('/')), id + ' layout reused'); lay.add(P0.tiles.join('/'));
    const sig = [L.g, L.path, L.roof && L.roof[0], L.water].join(); assert.ok(!pal.has(sig), id + ' palette reused'); pal.add(sig);
    assert.ok(P0.things.some((t) => t.k === 'exit'), id + ' has a way back to the board');
    for (const fl of [{}, { c1_brask: 1, night: 1 }]) {
      const vs = { flags: fl }, R = W.reach(P0, vs, { x: P0.start[0], y: P0.start[1] });
      P0.things.filter((t) => W.live(t, vs)).forEach((t) => {
        if (t.k === 'exit') assert.ok(R[t.x + ',' + t.y], id + ' exit reachable');
        if (t.k === 'house' && (t.door || t.line)) { const d = [t.x + (t.d != null ? t.d : Math.floor(t.w / 2)), t.y + t.h]; assert.ok(R[d + ''], id + ' door of ' + (t.sign || 'house') + ' reachable'); }
        if (t.k === 'npc' || t.k === 'signpost') assert.ok(W.dgNear(R, [t.x, t.y]), id + ' ' + t.k + ' reachable');
      });
      Object.keys(P0.starts).forEach((s) => assert.ok(R[P0.starts[s].slice(0, 2) + ''], id + ' start ' + s));
    }
  }
  // every town has a shop door and an inn door (the paid inn: no free heal tile, rule 6)
  Object.keys(W.PLACES).filter((id) => W.PLACES[id].kind === 'town').forEach((id) => {
    assert.ok(W.PLACES[id].things.some((t) => t.door === 'shop'), id + ' shop'); assert.ok(W.PLACES[id].things.some((t) => t.door === 'inn'), id + ' inn');
  });
  // the castle yard grows with the castle: built rooms are doors, rubble says who is needed
  const st = fresh(), early = K24UI.walkPlace(D, st, 'castle');
  assert.ok(early.map.camp && early.map.things.some((t) => t.k === 'signpost' && /rubble/.test(t.name)));
  st.flags.c2_done = true; st.ch = 'ch3'; Object.keys(D.seats).forEach((s) => { st.seats[s] = true; });
  const late = K24UI.walkPlace(D, st, 'castle');
  assert.ok(late.map.things.filter((t) => t.door === 'room').length >= 10, 'a full table: the rooms are built');
  const vs = late.vs, R = W.reach(late.map, vs, late.fallback);
  late.map.things.filter((t) => t.door === 'room').forEach((t) => assert.ok(R[[t.x + t.d, t.y + t.h] + ''], t.room + ' door reachable'));
});

test('board stops open walk maps: every town, dungeon, ruin and the castle', () => {
  const st = fresh(); let towns = 0, dgs = 0, castle = 0;
  for (const b of Object.keys(D.boards)) for (const s of Object.keys(D.boards[b].stops)) {
    const V = D.boards[b].stops[s], at = K24UI.walkAt(D, V, b);
    if (V.kind === 'town') { assert.ok(at && at.startsWith('town:'), b + '/' + s); towns++; K24UI.walkPlace(D, st, at); }
    if (V.kind === 'dungeon') { assert.ok(at === 'dg:' + V.dungeon, b + '/' + s); dgs++; }
    if (V.kind === 'castle') { assert.strictEqual(at, 'castle'); castle++; }
  }
  assert.ok(towns >= 8 && dgs === 10 && castle === 1);
  for (const g of Object.keys(D.gone)) {
    const G = D.gone[g], at = K24UI.walkAt(D, { kind: 'ruin', place: G.place }, G.board || 'b_' + G.place);
    assert.strictEqual(at, 'ruin:' + G.place, g + ' walks in its ruin'); assert.ok(K24UI.walkPlace(D, st, at).map);
  }
});

test('old saves: no walk part, old dungeon keys; the walk screen state still builds', () => {
  const st = fresh(); delete st.walk;
  st.dg = { d_reedden: { won: { '0.r1': true }, chest: { k1: true }, boss: false } };
  const P = K24UI.walkPlace(D, st, 'dg:d_reedden');
  assert.strictEqual(P.room, 'mouth');
  assert.ok(P.vs.fought['mouth.r1'], 'the old won fight is the fought mark');
  const pos = W.spot(st, 'dg:d_reedden', P.room, P.map, P.vs, P.fallback);
  assert.ok(!W.blocked(P.map, P.vs, pos.x, pos.y));
  W.put(st, 'dg:d_reedden', 'mouth', pos); assert.strictEqual(st.walk.room, 'mouth');
  const back = JSON.parse(JSON.stringify(st));
  assert.deepStrictEqual(W.spot(back, 'dg:d_reedden', 'mouth', P.map, P.vs, { x: 1, y: 1 }), { x: pos.x, y: pos.y, dir: pos.dir }, 'the saved spot comes back');
});
