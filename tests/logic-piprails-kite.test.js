// Pip Rails Kite Coast (v1.238.0, Linked games Phase 7.2): the 6th world, its wind lanes rule, quests and bands.
// Pure logic. Run: node --test tests/logic-piprails-kite.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js')); require(path.join(G, 'score.js')); require(path.join(G, 'quests.js')); require(path.join(G, 'progress.js'));

test('Kite Coast: the 6th world, Day and Night, the same districts and lanes', () => {
  assert.equal(R.MAP_IDS[5], 'kite');
  assert.ok(R.ALL_IDS.includes('kiteb'));
  assert.equal(R.worldOf('kiteb'), 'kite'); assert.equal(R.mapOf('kite', 'B'), 'kiteb');
  R.use('kite'); assert.equal(R.DATA.rule, 'wind'); assert.deepEqual(R.DATA.lanes, [3, 8]); assert.equal(R.DATA.lanePts, 2);
  assert.equal(R.cardName('Lj'), 'Sea Breeze'); assert.equal(R.cardName('Ls'), 'Tide Turn'); assert.equal(R.DATA.names.K, 'Kite Harbour');
  R.use('kiteb'); assert.deepEqual(R.DATA.lanes, [3, 8]); assert.ok(R.DATA.night);
  R.use('my');
});

test('wind lanes: a link along a lane row scores +2 a square; across a lane, off a lane or on another map, nothing', () => {
  R.use('kite');
  const M = R.MAP, along = M.links.filter((l) => R.laneSquares(l) > 0);
  assert.ok(along.length >= 6, 'links along the lanes: ' + along.length);
  along.forEach((l) => { assert.equal(l.xy[1], l.xy[3]); assert.ok([3, 8].includes(l.xy[1])); assert.equal(R.laneSquares(l), Math.abs(l.xy[2] - l.xy[0])); });
  const long = along.find((l) => R.laneSquares(l) >= 2);
  assert.ok(long, 'a lane link runs through a gap');
  const ls = R.lineScore([long.id]);
  assert.equal(ls.bonus, 2 * R.laneSquares(long)); assert.equal(ls.bonusN, R.laneSquares(long));
  assert.equal(ls.total, ls.districts * ls.most + 2 * ls.mons + ls.bonus);
  const cross = M.links.find((l) => l.xy[0] === l.xy[2] && Math.min(l.xy[1], l.xy[3]) < 3 && Math.max(l.xy[1], l.xy[3]) > 3);
  if (cross) assert.equal(R.lineScore([cross.id]).bonus, 0, 'crossing a lane pays nothing');
  const off = M.links.find((l) => l.xy[1] === l.xy[3] && l.xy[1] === 5);
  if (off) assert.equal(R.laneSquares(off), 0);
  // the bonus row and the highlight
  const S = R.newSheet('blue', []); S.lines[0] = [long.id];
  const row = R.bonusRows(S)[0];
  assert.equal(row[1], 'Wind lanes'); assert.equal(row[3], 2 * R.laneSquares(long)); assert.match(row[4], /squares? along the wind lanes/);
  const Hl = R.highlight(S, { k: 'bonus' });
  assert.ok(Hl.stops.some((s) => s.id === long.a) && Hl.stops.some((s) => s.id === long.b));
  R.use('vale'); assert.equal(R.laneSquares(R.MAP.links[0]), 0, 'no lanes on Vale');
  R.use('my');
});

test('Kite Coast quests: 8, two easy, five some tries, one hard; the lane stats count squares', () => {
  const q = R.quests('kite');
  assert.equal(q.length, 8); assert.deepEqual(R.quests('kiteb').map((x) => x.id + x.k + x.tier), q.map((x) => x.id + x.k + x.tier));   // v1.255.1: Night has some numbers of its own
  assert.deepEqual(q.map((x) => x.tier).sort().join(''), '11222223');
  assert.ok(q.some((x) => x.k === 'lanes') && q.some((x) => x.k === 'laneLine'));
  R.use('kite');
  const M = R.MAP, along = M.links.filter((l) => R.laneSquares(l) > 0);
  const S = R.newSheet('blue', []); S.lines = [[along[0].id], [along[1].id], [], []];
  const st = R.questStats(S);
  assert.equal(st.lanes, R.laneSquares(along[0]) + R.laneSquares(along[1]));
  assert.equal(st.laneLine, Math.max(R.laneSquares(along[0]), R.laneSquares(along[1])));
  const rec = {}; R.questsAdd(rec, 'kiteb', q.slice(0, 2), '2026-12-28');
  assert.deepEqual(R.questCount(rec, 'kite'), [2, 8]);
  R.use('my');
});

test('Kite Coast: a careful bot game lands in the bands; its world progress counts', () => {
  for (const id of ['kite', 'kiteb']) {
    R.use(id);
    let s = 11;
    const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const H = R.newHost(rng), S = R.newSheet('orange', [], { open: H.open });
    while (S.phase !== 'over') {
      while (S.phase === 'play') {
        for (const c of R.hostFlip(H)) R.pick(S, c);
        let ms = R.moves(S);
        while (S.card && ms.length) { R.draw(S, ms[0].link); ms = R.moves(S); }
        if (S.card) R.skip(S);
      }
      R.hostNextRound(H, rng); R.nextRound(S, { open: H.open });
    }
    const F = R.finalScore(S, true);
    assert.ok(F.total > 30 && F.total < 260, id + ' ' + F.total);
    assert.equal(R.bands().length, 6);
  }
  assert.deepEqual(R.MAPS.kite.bands, [105, 125, 145, 165, 185]);   // ver 2 (map check fixes): +10 assert.deepEqual(R.MAPS.kiteb.bands, [100, 120, 140, 160, 180]);
  R.use('my');
});
