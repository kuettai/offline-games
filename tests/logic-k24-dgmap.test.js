// Pip Knights24 dungeon maps (RPG-RULES 4, world/dgmap.js): room graphs, locks opened from another room, secret
// rooms, the valve order, no running past foes, the camp rule, old room-list saves, and the balance kept from the
// old room lists (same foe groups per dungeon, same bosses, same chest loot).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
require('../games/rpg/k24/world/check.js');
const D = RPG.k24D;
const fresh = () => ({ flags: {}, bag: {}, gold: 0, heroes: {}, party: [], dg: {} });

test('same foe groups per dungeon as the old room lists (so the EXP walk does not move)', () => {
  const want = {
    d_reedden: { g1: 1, g2: 2, g3: 2 }, d_ringmootruin: { g1: 2, g2: 2, g3: 3 }, d_stepsmine: { g1: 2, g2: 2, g3: 3 },
    d_millrace: { g1: 2, g2: 3 }, d_undermarket: { g1: 1, g2: 2 }, d_bindmines: { g1: 2, g2: 3 }, d_ringmootwalls: { g1: 1, g2: 2 },
    d_cragcaves: { g1: 2, g2: 3 }, d_gallowkeep: { g1: 2, g2: 3 }, d_voidedge: { g1: 1, g2: 2 }
  };
  assert.deepStrictEqual(Object.keys(D.dungeons).sort(), Object.keys(want).sort());
  for (const id of Object.keys(want)) {
    const got = {};
    RPG.k24DgFoes(D, id).forEach((f) => { const g = f.group.slice(id.length + 1); got[g] = (got[g] || 0) + 1; });
    assert.deepStrictEqual(got, want[id], id);
    const B = RPG.k24DgBossRoom(D, id).boss;
    assert.strictEqual(B.group, id + '_boss', id + ' boss group');
  }
  const K = RPG.k24DgBossRoom(D, 'd_gallowkeep').boss;
  assert.deepStrictEqual([K.forms, K.duel, K.sets], [['d_gallowkeep_boss', 'd_gallowkeep_boss2'], 'du_odrec', 'c9_done']);
  assert.deepStrictEqual(RPG.k24DgBossRoom(D, 'd_ringmootruin').boss.sets, ['c2_gate', 'c2_done']);
});

test('same chest loot per dungeon as before (items, gold, and the old chest keys kept in `was`)', () => {
  const want = {
    d_reedden: [70, 'downfeather herb herb salve'], d_ringmootruin: [60, 'antidote downfeather eyewash herb tonic'],
    d_stepsmine: [120, 'salve salve smokebomb tonic'], d_millrace: [100, 'honeycake ring salve tonic'],
    d_undermarket: [100, 'smokebomb tonic'], d_bindmines: [100, 'amulet antidote mineMap salve tonic'],
    d_ringmootwalls: [100, 'downfeather tonic'], d_cragcaves: [100, 'cape eyewash salve tonic'],
    d_gallowkeep: [100, 'downfeather kite salve tonic'], d_voidedge: [0, 'eyewash']
  };
  for (const id of Object.keys(want)) {
    const C = RPG.k24DgChests(D, id);
    assert.strictEqual(C.reduce((s, c) => s + (c.gold || 0), 0), want[id][0], id + ' gold');
    assert.strictEqual(C.flatMap((c) => c.items).sort().join(' '), want[id][1], id + ' items');
    assert.ok(C.every((c) => /^c_/.test(c.key) && /^k\d$/.test(c.was)), id + ' new chest keys, old key in was');
  }
});

test('every map passes the world check: locks opened from another room, all rooms reachable, own layout each', () => {
  assert.deepStrictEqual(RPG.k24WorldCheck(D), []);
});

test('the world check catches a key beside its own lock and two dungeons with one layout', () => {
  const M = D.dungeons.d_reedden.map, keep = M.rooms.nook.key;
  try {
    delete M.rooms.nook.key; M.rooms.hall.key = 'reedkey';
    assert.ok(RPG.k24WorldCheck(D).some((x) => /opened from a room beside its own lock/.test(x)));
  } finally { delete M.rooms.hall.key; M.rooms.nook.key = keep; }
  const V = D.dungeons.d_voidedge, map = V.map;
  try {
    V.map = D.dungeons.d_ringmootwalls.map;
    assert.ok(RPG.k24WorldCheck(D).some((x) => /same layout as/.test(x)));
  } finally { V.map = map; }
  assert.deepStrictEqual(RPG.k24WorldCheck(D), []);
});

test('moving: only through open doors; a lock needs its key from another room; no running past foes', () => {
  const st = fresh(), id = 'd_reedden';
  assert.strictEqual(RPG.k24DgState(st, id, D).at, 'mouth');
  assert.deepStrictEqual(RPG.k24DgMove(D, st, id, 'reeds'), { ok: false, why: 'Foes block the way. Win the fight or step back.' });
  assert.strictEqual(RPG.k24DgMove(D, st, id, 'bend').ok, false, 'no door from the mouth to the bend');
  RPG.k24DgWin(D, st, id, 'mouth.r1');
  assert.ok(RPG.k24DgMove(D, st, id, 'reeds').ok);
  assert.strictEqual(RPG.k24DgTake(D, st, id, 'chest:c_nook').ok, false, 'not in this room');
  assert.ok(RPG.k24DgMove(D, st, id, 'mouth').ok, 'step back past live foes to a seen room');
  assert.ok(RPG.k24DgMove(D, st, id, 'reeds').ok);
  RPG.k24DgWin(D, st, id, 'reeds.r2');
  ['bend'].forEach((r) => assert.ok(RPG.k24DgMove(D, st, id, r).ok));
  RPG.k24DgWin(D, st, id, 'bend.r3'); assert.ok(RPG.k24DgMove(D, st, id, 'hall').ok); RPG.k24DgWin(D, st, id, 'hall.r4');
  const shut = RPG.k24DgMove(D, st, id, 'camp');
  assert.ok(!shut.ok && /Reed Key/.test(shut.why), shut.why);
  const V = RPG.k24DgView(D, st, id);
  assert.ok(V.rooms.find((r) => r.id === 'camp').locked, 'the map shows the lock');
  assert.ok(V.rooms.find((r) => r.id === 'hollow').hidden, 'the secret room is not drawn yet');
  assert.ok(!V.here.ways.some((w) => w.to === 'hollow'), 'no way into the secret room yet');
  ['bend', 'reeds', 'nook'].forEach((r) => assert.ok(RPG.k24DgMove(D, st, id, r).ok, r));
  assert.ok(RPG.k24DgTake(D, st, id, 'key').ok);
  const got = RPG.k24DgTake(D, st, id, 'chest:c_nook');
  assert.ok(got.ok && st.gold === 30 && st.bag.herb === 1);
  ['reeds', 'bend', 'store'].forEach((r) => assert.ok(RPG.k24DgMove(D, st, id, r).ok, r));
  assert.ok(RPG.k24DgTake(D, st, id, 'lever').ok);
  ['bend', 'hall', 'hollow', 'hall', 'camp'].forEach((r) => assert.ok(RPG.k24DgMove(D, st, id, r).ok, r));
  assert.ok(!RPG.k24DgView(D, st, id).rooms.find((r) => r.id === 'hollow').hidden);
});

test('the ch2 valves turn in order across three rooms; a wrong one resets them', () => {
  const st = fresh(), id = 'd_ringmootruin', S = RPG.k24DgState(st, id, D);
  Object.assign(S.won, { 'arch.g1': true, 'swalk.g2': true, 'wwalk.g3': true, 'loft.g6': true, 'nwalk.g4': true });
  S.at = 'sluice';
  const w = RPG.k24DgTake(D, st, id, 'lever');
  assert.ok(!w.ok && w.reset && /Start again/.test(w.why));
  S.at = 'wwalk'; assert.ok(RPG.k24DgTake(D, st, id, 'lever').ok);
  S.at = 'etower'; assert.ok(!RPG.k24DgTake(D, st, id, 'lever').ok, 'third before second');
  assert.ok(!S.levers.v1, 'the wrong valve reset the first');
  S.at = 'wwalk'; RPG.k24DgTake(D, st, id, 'lever'); S.at = 'sluice'; RPG.k24DgTake(D, st, id, 'lever'); S.at = 'etower';
  assert.ok(RPG.k24DgTake(D, st, id, 'lever').ok);
  S.at = 'nwalk'; assert.ok(RPG.k24DgMove(D, st, id, 'court').ok, 'the court gate is open');
});

test('dungeon camps follow rule 6: one rest, then a recharge after won fights', () => {
  const st = fresh(), key = RPG.k24DgCampKey('d_reedden', 'camp');
  assert.strictEqual(key, 'dg:d_reedden.camp');
  assert.ok(RPG.k24CampUse(D, st, key).ok);
  assert.ok(!RPG.k24CampReady(D, st, key).ok);
  for (let i = 0; i < RPG.k24Tune.campWins; i++) RPG.k24CountWin(st);
  assert.ok(RPG.k24CampReady(D, st, key).ok);
  assert.ok(Object.values(D.dungeons).every((G) => Object.values(G.map.rooms).some((r) => r.camp) && Object.values(G.map.rooms).every((r) => !r.pad)), 'a camp in each, no free pad');
});

test('old saves (room lists) load: won fights move by foe id, old chest keys by `was`, boss stays beaten', () => {
  const st = fresh();
  st.dg.d_reedden = { won: { '0.r1': true, '1.r3': true }, chest: { k1: true }, boss: false };
  st.dg.d_stepsmine = { won: {}, chest: {}, boss: true };
  const S = RPG.k24DgState(st, 'd_reedden', D);
  assert.deepStrictEqual(S.won, { 'mouth.r1': true, 'bend.r3': true });
  assert.deepStrictEqual(S.chest, { c_rathole: true, c_nook: true });
  assert.strictEqual(S.at, 'mouth');
  assert.ok(S.seen.mouth && S.seen.bend);
  const V = RPG.k24DgView(D, st, 'd_reedden');
  assert.strictEqual(V.here.foes.length, 0, 'the mouth fight is won');
  const T = RPG.k24DgState(st, 'd_stepsmine', D);
  assert.ok(T.boss && T.at === 'mouth');
  assert.deepStrictEqual(RPG.k24DgPlan(D, st, 'd_stepsmine'), { fight: 'mouth.s1', group: 'd_stepsmine_g1' }, 'an old finished save can still walk it');
  assert.ok(RPG.k24DgView(D, st, 'd_stepsmine').bossDone);
  // a save written by the new code reads back the same
  const again = JSON.parse(JSON.stringify(st));
  assert.deepStrictEqual(RPG.k24DgState(again, 'd_reedden', D), S);
});
