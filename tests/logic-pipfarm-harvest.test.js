// Pip Farm harvest and chores (v1.207.0, offline-apps-design/pipfarm-harvest): one harvest a minute is the sum of the
// old auto-roller's rolls in that minute (the same rolls, the same pay an hour), the fraction carry, Rain, time away,
// old saves (an Auto-roller level is the same Harvest size level), every per-roll hook (goals, quests, best, Twin rows,
// Lucky 6, the pay a minute that rewards and costs scale with), and chores (pay, Tended, the rest, event taps first).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('../games/pipfarm/pipfarm.js');
const E = P.events, S = P.seeds, Q = P.quests;

function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const OLD_SECS = [0, 10, 8, 6, 5, 4, 3, 2.5, 2];   // the v1.205.0 auto-roller: seconds a roll
function farm(auto) {
  const s = P.fresh();
  s.lv = { dice: 7, auto: auto == null ? 4 : auto, soil: 5, weed: 1, pair: 2, lucky: 3 };
  s.faces = [1, 2, 3, 4, 5, 6, 1, 2];
  return s;
}
const clone = (s) => { const c = P.readSave(P.toSave(s)); c.wx = s.wx; return c; };

test('harvest: the sum of real rolls, the same rolls the old roller made', () => {
  const s = farm(), o = clone(s);
  const h = P.harvest(s, mulberry32(3));
  const rng = mulberry32(3); let sum = 0;
  for (let k = 0; k < 12; k++) sum += P.roll(o, rng).pay;
  assert.equal(h.n, 12); assert.equal(h.list.length, 12);
  assert.equal(h.pay, sum, 'harvest pay = the sum of its 12 rolls');
  assert.equal(s.pips, o.pips); assert.equal(s.rolls, o.rolls); assert.equal(s.best, o.best);
  assert.ok(h.list.every((r) => r.auto), 'harvest rolls are not taps');
  assert.deepEqual(s.faces, h.list.reduce((b, r) => (r.pay > b.pay ? r : b)).faces, 'the field shows the best roll');
});

test('harvest: size by level is 60 / the old seconds a roll; a fraction carries; Rain is 10% more', () => {
  for (let l = 1; l < OLD_SECS.length; l++) {
    const s = farm(l);
    assert.ok(Math.abs(P.harvestRolls(s) - 60 / OLD_SECS[l]) < 1e-9, 'level ' + l);
    s.wx = 'rain';
    assert.ok(Math.abs(P.harvestRolls(s) - 60 / (OLD_SECS[l] / 1.1)) < 1e-9, 'rain level ' + l);
  }
  const s = farm(2), rng = mulberry32(1);   // 7.5 rolls a minute
  const ns = []; for (let m = 0; m < 4; m++) ns.push(P.harvest(s, rng).n);
  assert.deepEqual(ns, [7, 8, 7, 8], '7.5: the half carries to the next harvest');
  const r = farm(1); r.wx = 'rain'; let tot = 0;   // 6.6 rolls a minute
  for (let m = 0; m < 60; m++) tot += P.harvest(r, rng).n;
  assert.equal(tot, 396, 'an hour of Rain at level 1: 60 x 6.6 rolls');
});

test('income an hour: harvests pay what the old roller paid, at every level and weather', () => {
  for (let l = 1; l < OLD_SECS.length; l++) for (const wx of ['calm', 'rain', 'sun']) {
    const s = farm(l); s.wx = wx;
    const o = clone(s), step = OLD_SECS[l] * 1000 / (wx === 'rain' ? 1.1 : 1);
    const a = mulberry32(l * 9 + wx.length), b = mulberry32(l * 9 + wx.length);
    for (let m = 0; m < 60; m++) P.harvest(s, a);
    for (let t = step; t <= 3600e3 + 1e-6; t += step) P.roll(o, b);
    assert.equal(s.life, o.life, 'level ' + l + ' ' + wx + ': the same pips an hour');
    assert.equal(s.rolls, o.rolls, 'level ' + l + ' ' + wx + ': the same rolls an hour');
    // the average too: the pay a minute (quests, events, the packet scale with it) is unchanged
    assert.ok(Math.abs(P.payMin(s) - Math.max(20, 60000 / step * P.expected(s))) < 1e-6);
  }
});

test('time away: whole minutes of harvests at the average, the same as the old roller', () => {
  const s = farm(3), t0 = 1e12; s.at = t0;   // 10 rolls a minute, the old 6 s
  const e = P.expected(s);
  const r = P.away(s, t0 + 3 * 3600e3 + 59e3);
  assert.equal(r.harvests, 180); assert.equal(r.rolls, 1800, 'old: floor(3 h 59 s / 6 s) = 1809; new: 180 whole minutes');
  assert.equal(r.gain, Math.floor(1800 * e));
  assert.equal(s.at, t0 + 180 * 60000, 'the part minute waits for the next harvest');
  const h = farm(2); h.at = t0; h.tend = { 0: 1 };
  assert.equal(P.away(h, t0 + 30 * 60000).rolls, 225, '30 min x 7.5');
  assert.deepEqual(h.tend, {}, 'Tended marks do not carry through time away');
});

test('old saves: an Auto-roller level is the same Harvest size level, nothing lost', () => {
  const old = { v: 1, pips: 123456, field: 2e6, life: 9e6, best: 500, rolls: 4000, faces: [6, 6, 1, 2, 3], at: 1765180800000,
    lv: { dice: 4, auto: 5, soil: 3, weed: 1, pair: 1, lucky: 2 }, seeds: 3, replants: 1, goals: ['auto', 'pair'], paused: false,
    tr: { day: '', done: [] }, perk: {} };
  const s = P.readSave(JSON.stringify(old));
  assert.equal(s.lv.auto, 5); assert.equal(s.pips, 123456); assert.equal(s.rolls, 4000); assert.equal(s.hc, 0); assert.equal(s.chores, 0);
  assert.deepEqual(s.goals, ['auto', 'pair']);
  assert.equal(P.harvestRolls(s), 15, 'level 5: the old roll every 4 s = 15 a minute');
  assert.equal(P.UPGRADES.find((u) => u.id === 'auto').name, 'Harvest size');
  assert.equal(P.UPGRADES.find((u) => u.id === 'auto').max, 8, 'the same 8 levels');
  assert.equal(P.price(s, 'auto'), Math.round(40 * Math.pow(5, 5)), 'the same prices');
  // a carry and chores round-trip; a bad carry is mended
  s.hc = 0.5; s.chores = 9;
  const b = P.readSave(P.toSave(s));
  assert.equal(b.hc, 0.5); assert.equal(b.chores, 9);
  assert.equal(P.readSave(JSON.stringify(Object.assign({}, old, { hc: 7 }))).hc, 0);
});

test('per-roll hooks: goals, quests, best, Twin rows and Lucky 6 see every harvest roll', () => {
  // goals that read a roll come from harvest rolls as they came from auto-rolls
  const g = P.fresh(); g.lv.dice = 2; g.lv.auto = 1; g.at = 1;
  let got = [];
  for (let m = 0; m < 20 && !got.includes('three'); m++) got = got.concat(P.harvest(g, mulberry32(m)).got.map((x) => x.id));
  assert.ok(got.includes('pair'), 'Roll a pair');
  // quests: every roll in a harvest is looked at (four of a kind, three 6s, a run), none counts as a tap
  const s = farm(8); s.lv.dice = 11; s.faces = Array(12).fill(1);
  Q.newDay(s, '2026-12-24'); s.dq.list = ['four', 'six3', 'taps'];
  for (let m = 0; m < 5; m++) P.harvest(s, mulberry32(m)).list.forEach((r) => Q.noteRoll(s, r));
  assert.equal(s.dq.c.four, 1); assert.equal(s.dq.c.six3, 1);
  assert.equal(s.dq.c.taps || 0, 0, 'harvest rolls are not taps');
  // the best roll of a harvest carries its pairs and Lucky 6s for the highlight
  const h = P.harvest(s, mulberry32(9));
  const best = h.list.reduce((b, r) => (r.pay > b.pay ? r : b));
  assert.deepEqual(h.twins, best.twins); assert.deepEqual(h.lucky, best.lucky);
  assert.equal(h.best, best.pay);
});

test('chores: pay the plot\'s share, Tended pays +20% of its share in the next harvest, then rests', () => {
  const s = farm(4), t = 1e12, m = P.mult(s);
  const r = P.chore(s, 2, t, () => 0.8);   // rolls a 5 (a 6 would lock the plot: see the 6 lock test)
  assert.equal(s.faces[2], 5); assert.equal(r.chore, 2);
  assert.equal(r.pay, Math.round(r.each[2] * m), 'pays its own share of the field (at the bonus before its goals)');
  assert.equal(s.pips, r.pay); assert.equal(s.chores, 1);
  assert.deepEqual(s.tend, { 2: 1 });
  assert.equal(P.chore(s, 2, t + P.CHORE_REST - 1), null, 'resting: a second tap does nothing');
  assert.equal(P.choreReady(s, 2, t + P.CHORE_REST), true);
  assert.equal(P.nextChore(s, t), 0);
  assert.equal(P.chore(s, 12, t), null, 'no die there');
  // the Tended plot in the next harvest: +20% of its share, in every roll; the marks then clear
  const a = clone(s); a.tend = { 2: 1 }; const b = clone(s);
  const ha = P.harvest(a, mulberry32(4)), hb = P.harvest(b, mulberry32(4));
  let want = 0; hb.list.forEach((x) => { want += x.pay + Math.round(x.each[2] * 0.2 * P.mult(b)); });
  assert.equal(ha.pay, want); assert.equal(ha.tended, 1);
  assert.deepEqual(a.tend, {});
  // before the first harvest level, chores do not rest
  const n = P.fresh();
  P.chore(n, 0, t); assert.ok(P.chore(n, 0, t + 1), 'no harvest yet: no rest');
});

test('chores: count for the taps quest, goals see the whole field; event taps come first and never rest', () => {
  const s = farm(4); Q.newDay(s, '2026-12-24'); s.dq.list = ['taps', 'four', 'six3'];
  let t = 1e12;
  // a chore every 1.5 s on the next ready plot, a harvest each minute (it clears the 6 locks)
  for (let k = 0, n = 0; n < 40; k++) {
    if (k && k % 40 === 0) P.harvest(s, mulberry32(500 + k));
    const i = P.nextChore(s, t); t += 1500;
    if (i >= 0) { Q.noteRoll(s, P.chore(s, i, t - 1500, mulberry32(k))); n++; }
    assert.ok(k < 200);
  }
  assert.ok(Q.isDone(s, 'taps'), 'Do 40 chores: done in a few minutes');
  const g = P.fresh(); g.lv.dice = 1; g.faces = [3, 1];
  assert.ok(P.chore(g, 1, 1, () => 0.4).got.some((x) => x.id === 'pair'), 'a chore that makes a pair: Roll a pair');
  // an event tap (crows) uses its own path: no chore, no rest, no roll
  const f = farm(4), rt = E.start(f, () => 0);
  rt.cur = { kind: 'crows', plots: [3], hits: {}, left: 20000, warn: 20000 };
  const rolls = f.rolls, out = E.tap(rt, f, 3);
  assert.equal(out.type, 'stopped'); assert.equal(f.rolls, rolls); assert.equal(P.choreReady(f, 3, 0), true);
});

test('pay a minute (rewards, event costs, the packet) is the harvest average', () => {
  const s = farm(6);
  assert.ok(Math.abs(P.payMin(s) - 20 * P.expected(s)) < 1e-6);
  assert.equal(S.packetPrice(s), Math.max(1e6, Math.round(60 * P.payMin(s))));
  assert.equal(P.payMin(P.fresh()), 20, 'no harvest: at least 20');
});

test('6 lock: a 6 is locked till the harvest (no chore, Tend skips it); a chore\'s 6 is kept for 5 rolls', () => {
  const s = farm(4), t = 1e12;   // faces 1 2 3 4 5 6 1 2
  assert.equal(P.locked(s, 5), true); assert.equal(P.kept(s, 5), false, 'a 6 on show only locks');
  assert.equal(P.choreReady(s, 5, t), false); assert.equal(P.chore(s, 5, t), null, 'a locked plot takes no chore');
  const r = P.chore(s, 2, t, () => 0.99);   // a chore rolls a 6: locked and kept
  assert.equal(r.kept, true); assert.equal(P.kept(s, 2), true); assert.equal(P.choreReady(s, 2, t + P.CHORE_REST), false);
  for (let k = 0; k < 8; k++) { const i = P.nextChore(s, t + 1e5); if (i < 0) break; assert.notEqual(s.faces[i], 6, 'Tend skips 6s'); P.chore(s, i, t + 1e5, () => 0.1); }
  // the next harvest: the kept die is a 6 in the first KEEP_ROLLS rolls, then rolls as normal; the 6 on show is not kept
  const a = clone(s); a.keep = Object.assign({}, s.keep); a.lv.auto = 8;   // 30 rolls (clone is a reload: keep set again)
  const h = P.harvest(a, mulberry32(3));
  assert.equal(h.kept, 1);
  h.list.forEach((x, k) => { if (k < P.KEEP_ROLLS) assert.equal(x.faces[2], 6); });
  assert.ok(h.list.slice(P.KEEP_ROLLS).some((x) => x.faces[2] !== 6), 'after 5 rolls it rolls again');
  assert.ok(h.list.some((x) => x.faces[5] !== 6), 'a 6 that was only on show rolls');
  assert.deepEqual(a.keep, {}, 'the harvest clears the kept marks');
  // before the first Harvest size level there is no lock (chores are the only pay then)
  const n = P.fresh(); n.faces = [6];
  assert.equal(P.locked(n, 0), false); assert.ok(P.chore(n, 0, t));
  // time away and a reload clear the kept marks; a reload keeps the 6 on show (still locked)
  const b = clone(s); b.keep = { 2: 1 }; b.at = t; P.away(b, t + 3 * 60000); assert.deepEqual(b.keep, {});
  const c = P.readSave(P.toSave(s)); assert.deepEqual(c.keep, {}); assert.equal(P.locked(c, 2), true);
});

test('6 lock: idle pay does not change (a harvest\'s own 6s are never kept)', () => {
  const a = farm(6), b = farm(6);
  let pa = 0, pb = 0;
  for (let m = 0; m < 30; m++) { pa += P.harvest(a, mulberry32(m)).pay; b.keep = {}; pb += P.harvest(b, mulberry32(m)).pay; }
  assert.equal(pa, pb);
});
