// Pip Climb v1.70.0 the Magician; v1.82.0 the Magician 2 (10 d10 a turn, Zone A and Zone B of exactly 5).
// Run: node --test tests/logic-magician.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('../tools/dice-sim.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
// A Magician fight in the first room of code (level from the code), the foe made plain and big; zones from vals
// (the first 5 in Zone A, the next 5 in Zone B; fewer: the rest not placed).
function fight(code, vals, more) {
  const s = D.newRun(code || 'R3K-48213');
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.traits = []; f.add = 0;
  if (vals) setZones(s, vals);
  return s;
}
function setZones(s, vals, placed) {
  const n = placed == null ? vals.length : placed;
  s.fight.dice = vals.map((v, i) => (i < n ? { v, on: -1, z: i < 5 ? 'A' : 'B' } : { v, on: -1 }));
  s.fight.hn = 0; s.fight.kt = null; s.fight.ktj = -1;
}
const rank = (v, m) => D.handRank(v, m).id;
const x = (m, n) => (n > 0 && m > 0 ? Math.max(1, Math.floor(m * n + 1e-9)) : 0);

test('v1.70.0 Magician codes: K, always rules 3, no weapon letter, no N; v1.82.0 10 dice of 1-10', () => {
  const c = D.parseCode('R3K-48213');
  assert.deepStrictEqual([c.cls, c.weapon, c.rules, c.level, c.code], ['magician', 'hands', 3, 3, 'R3K-48213']);
  assert.deepStrictEqual([D.parseCode('rk-12345').code, D.parseCode('RZK-261204').daily], ['RK-12345', true]);
  assert.strictEqual(D.parseCode('RKN-12345'), null);
  assert.strictEqual(D.parseCode('RKS-12345'), null);
  assert.strictEqual(D.randomCode(() => 0.5, 3, 'hands', 3), 'R3K-50000');
  assert.strictEqual(D.dailyCode(new Date(2026, 11, 9), 0, 'hands', 3), 'RK-261209');
  assert.deepStrictEqual(['RSN-48213', 'R3HO-48213', 'R-48213', 'R5AXN-48213'].map((x) => D.parseCode(x).cls + ':' + D.parseCode(x).weapon + ':' + D.parseCode(x).rules),
    ['warrior:sword:3', 'druid:owl:3', 'warrior:sword:1', 'archer:cross:3']);
  const s = D.newRun('RK-48213');
  assert.deepStrictEqual([s.hp, s.maxHp, s.dice, s.gear], [D.cls('magician').hp, D.cls('magician').hp, 10, [{ id: 'hands', up: false, dn: true }]]);
  assert.ok(s.ds.length === 10 && s.ds.every((v) => v === 10));
  assert.strictEqual(D.cls('magician').openCls, 'druid');
  D.enter(s, D.choices(s)[0]);
  assert.ok(s.fight.dice.length === 10 && s.fight.dice.every((x) => x.v >= 1 && x.v <= 10 && !x.z), '10 d10 a turn, none placed');
});

test('v1.70.0 hand ranks: every hand and the edge cases (d10 straights, two pair vs full house, flush order, a zone still filling)', () => {
  assert.strictEqual(rank([1, 3, 5, 7, 2]), 'high');
  assert.strictEqual(rank([4, 4, 1, 7, 9]), 'pair');
  assert.strictEqual(rank([4, 4, 7, 7, 9]), 'two');
  assert.strictEqual(rank([4, 4, 4, 7, 9]), 'three');
  assert.strictEqual(rank([4, 4, 4, 7, 7]), 'full');
  assert.strictEqual(rank([4, 4, 4, 4, 9]), 'four');
  assert.strictEqual(rank([6, 6, 6, 6, 6]), 'five');
  assert.strictEqual(rank([1, 1, 1, 1, 1]), 'five', 'any number');
  assert.strictEqual(rank([6, 6, 6, 6, 6], true), 'four');   // a Magic die: Five of a Kind plays as Four
  assert.strictEqual(rank([3, 1, 5, 2, 4]), 'straight');
  assert.strictEqual(rank([10, 8, 9, 6, 7]), 'straight');
  assert.strictEqual(rank([7, 8, 9, 10, 1]), 'high');
  assert.strictEqual(rank([2, 3, 4, 5, 5]), 'pair');
  assert.strictEqual(rank([1, 3, 5, 7, 9]), 'flush');
  assert.strictEqual(rank([2, 4, 6, 8, 10]), 'flush');
  assert.strictEqual(rank([3, 3, 5, 5, 9]), 'flush');
  assert.strictEqual(rank([3, 3, 3, 5, 5]), 'full');
  // A zone with fewer dice (while you fill it): pairs and kinds count, no Straight, Flush or Full House.
  assert.deepStrictEqual([[], [7], [7, 7], [1, 3, 5, 7], [5, 5, 5, 5], [5, 5, 7, 7]].map((v) => rank(v)), ['high', 'high', 'pair', 'high', 'four', 'two']);
  assert.deepStrictEqual([D.handRank([2, 2, 2, 9, 9]).v, D.handRank([2, 2, 2, 9, 9]).v2], [2, 9]);
});

test('v1.82.0 hand effects: the tuned table (v1.86.1 ladder: Two Pair one status, Three blocks, Full House hits on both and heals), Zone A / B perks, half, Heavy Wager, Mute', () => {
  const s = fight('R3K-48213'), H = D.HAND;
  const ev = (v, hn, half) => D.handEval(s, v, false, hn || 0, half);
  const hc = ev([10, 2, 3, 5, 7]);
  assert.deepStrictEqual([hc.id, hc.hit, hc.blk], ['high', x(H.highX, 10), x(H.highB, 2)]);
  const ep = ev([8, 8, 3, 5, 1]);
  assert.deepStrictEqual([ep.id, ep.hit, ep.blk, ep.weak], ['pair', x(H.pairX, 8), x(H.pairB, 1), H.pairWeak]);
  const tp = ev([8, 8, 3, 3, 6]);
  assert.deepStrictEqual([tp.id, tp.hit, tp.blk, tp.weak + tp.burn + tp.chill], ['two', x(H.twoX, 11), x(H.twoB, 6), H.twoSt]);
  assert.strictEqual(tp.weak, H.twoSt, 'Two Pair: the high pair (8s) only: Weak');
  const t3 = ev([6, 6, 6, 1, 2]);
  assert.deepStrictEqual([t3.hit, t3.blk], [x(H.threeX, 6), x(H.threeB, 1)]);
  const fo = ev([1, 3, 5, 7, 9]), fe = ev([2, 4, 6, 8, 10]);
  assert.deepStrictEqual([fo.hit, fo.blk, fo.burn, fo.chill], [x(H.flushX, 25), 0, H.flushBurn, H.flushChill]);
  assert.deepStrictEqual([fe.hit, fe.blk, fe.weak], [x(H.flushX, 30), x(H.flushB, 30), H.flushWeak]);
  const st = ev([6, 7, 8, 9, 10]);
  assert.deepStrictEqual([st.hit, st.pierce], [x(H.straightX, 40), true]);
  const fh = ev([5, 5, 5, 8, 8]);
  assert.deepStrictEqual([fh.hit, fh.blk, fh.heal], [x(H.fullX, 13), 0, x(H.fullH, 8)]);
  assert.ok(H.fullH > 0, 'Full House heals');
  const k4 = ev([9, 9, 9, 9, 2]);
  assert.deepStrictEqual([k4.hit, k4.weak], [x(H.fourX, 9), H.fourWeak]);
  // Half (the zone clears a foe die): every number at D.HAND.trade, round down.
  const hf = ev([8, 8, 3, 3, 6], 0, true);
  assert.deepStrictEqual([hf.half, hf.hit, hf.blk], [true, Math.floor(tp.hit * H.trade), Math.floor(tp.blk * H.trade)]);
  assert.match(D.handText(hf), /half/);
  // Hands- (the run's -): Zone B hits less. Honed: none. Silk Scarf: Zone A blocks 2. Second Act: Zone B hits 1 more.
  assert.strictEqual(ev([8, 8, 3, 5, 1], 1).hit, Math.max(0, ep.hit - H.dn));
  s.gear[0] = { id: 'hands', up: false }; s.arts = ['glove', 'scarf']; s.tree = { kSecond: 1 };
  assert.deepStrictEqual([ev([8, 8, 3, 5, 1], 0).hit, ev([8, 8, 3, 5, 1], 0).blk, ev([8, 8, 3, 5, 1], 1).blk, ev([8, 8, 3, 5, 1], 1).hit],
    [x(H.pairX, 8) + H.glove, x(H.pairB, 1) + H.scarf, x(H.pairB, 1), x(H.pairX, 8) + H.glove + 1]);
  s.arts = []; s.tree = {};
  s.hone = { three: 5 };
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, x(H.threeX, 6) + D.HONE_MAX * D.HONE.three);
  s.hone = {};
  s.pact = { wager: 1 };
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, Math.floor(x(H.threeX, 6) * 1.5));
  delete s.pact;
  s.fight.mute = 1;
  const mu = ev([8, 8, 3, 3, 1]);   // v1.92.0: an even Pair gives no Weak now; Two Pair's high 8s do
  assert.deepStrictEqual([mu.weak, mu.muted], [0, true]);
  s.fight.mute = 0;
  // Every rule line has an example of 5 numbers that makes that hand.
  const ids = ['high', 'pair', 'pair', 'two', 'three', 'flush', 'flush', 'straight', 'full', 'four', 'five'];
  D.handRules().forEach((r, i) => { assert.strictEqual(r[2].length, 5, r[0]); assert.strictEqual(rank(r[2]), ids[i], r[0]); });
});

test('v1.82.0 zones: exactly 5 each, tap places, swap, take out; Play is off until both hold 5; Zone A plays first', () => {
  const s = fight('R3K-48213'), f = s.fight;
  setZones(s, [8, 8, 3, 5, 1, 9, 9, 9, 2, 4], 0);
  assert.match(D.cantPlay(s), /Zone A needs 5 dice \(0 now\)/);
  for (let d = 0; d < 5; d++) assert.ok(D.kPlace(s, d, 'A'));
  assert.strictEqual(D.kPlace(s, 5, 'A'), false, 'a zone holds 5 at most');
  assert.match(D.cantKPlace(s, 5, 'A'), /holds 5/);
  assert.match(D.cantPlay(s), /Zone B needs 5 dice \(0 now\)/);
  for (let d = 5; d < 9; d++) D.kPlace(s, d, 'B');
  assert.match(D.cantPlay(s), /Zone B needs 5 dice \(4 now\)/);
  assert.strictEqual(D.playHand(s).ok, false);
  D.kPlace(s, 9, 'B');
  assert.strictEqual(D.cantPlay(s), '');
  assert.deepStrictEqual([D.zoneNow(s, 'A').id, D.zoneNow(s, 'B').id], ['pair', 'three']);
  // Swap: a die in A and one in B change places; a die in a zone and one not placed too. Same place: no swap.
  assert.ok(D.kSwap(s, 0, 5)); assert.deepStrictEqual([f.dice[0].z, f.dice[5].z], ['B', 'A']);
  assert.strictEqual(D.kSwap(s, 1, 2), false);
  D.kPlace(s, 9, null); assert.ok(!f.dice[9].z);
  assert.ok(D.kSwap(s, 1, 9)); assert.deepStrictEqual([f.dice[1].z, f.dice[9].z], [undefined, 'A']);
  setZones(s, [8, 8, 3, 5, 1, 9, 9, 9, 2, 4]);
  const r = D.playHand(s);
  assert.ok(r.ok);
  assert.deepStrictEqual(r.ev.filter((e) => e.k === 'hand').map((e) => e.z + ':' + e.id), ['A:pair', 'B:three']);
  assert.strictEqual(f.hn, 2);
  assert.strictEqual(D.canAct(s), false);
  assert.strictEqual(D.playHand(s).ok, false);
  assert.strictEqual(D.kPlace(s, 0, null), false, 'played: no more moves');
  D.endTurn(s);
  assert.deepStrictEqual([s.fight.turn, s.fight.hn, s.fight.dice.length, s.fight.dice.some((x) => x.z)], [2, 0, 10, false]);
  // The Hands lookup marks: the hand each full zone plays, what 5 of the 10 could make, the rest not now.
  setZones(s, [8, 8, 3, 5, 1, 9, 9, 9, 2, 4]);
  const lk = D.handLook(s);
  assert.deepStrictEqual([lk.pair, lk.three, lk.two, lk.five, lk.four], ['A', 'B', 'can', '', '']);
  setZones(s, [7, 7, 7, 7, 7, 1, 2, 3, 4, 5]);
  assert.deepStrictEqual([D.handLook(s).five, D.handLook(s).straight], ['A', 'B']);
});

test('v1.82.0 re-rolls: 2 a turn shared by both zones, then the spares; placed, locked and Magic dice stay; seeded', () => {
  const s = fight('RK-48213'), f = s.fight;
  assert.strictEqual(f.hrr, D.HAND.rr);
  assert.strictEqual(f.rrLeft, D.LEVELS[0].rr);
  D.kPlace(s, 0, 'A'); D.kPlace(s, 1, 'B');
  const k0 = f.dice[0].v, k1 = f.dice[1].v, t = clone(s);
  const o1 = D.handReroll(s);
  assert.ok(o1 && o1.length === 8 && !o1.spare, 'the 8 dice not placed roll');
  D.kPlace(s, 2, 'A');
  const o2 = D.handReroll(s);
  assert.ok(o2.length === 7 && !o2.spare && f.hrr === 0, 'the 2nd is the last free one, whichever zone you fill');
  assert.deepStrictEqual([f.dice[0].v, f.dice[1].v], [k0, k1]);
  const o3 = D.handReroll(s);
  assert.ok(o3.spare);
  while (D.handLeft(f)) D.handReroll(s);
  assert.strictEqual(D.handReroll(s), null);
  assert.match(D.cantHandReroll(s), /No re-rolls left/);
  // Same code, same dice.
  D.handReroll(t); D.kPlace(t, 2, 'A'); D.handReroll(t);
  assert.deepStrictEqual(t.fight.dice.map((x) => x.v), s.fight.dice.map((x, i) => (i < 3 ? x.v : t.fight.dice[i].v)));
  // Every die placed or locked: no re-roll.
  const u = fight('RK-48213', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.match(D.cantHandReroll(u), /placed or locked/);
  // Level 5: no spares, the 2 free stay. Worn Chip +1, Warm-Up +1 on turn 1, Frozen -1, Heavy Dice and Heavy Wager 1 a turn.
  const l5 = fight('R5K-48213');
  assert.deepStrictEqual([l5.fight.rrLeft, l5.fight.hrr], [0, D.HAND.rr]);
  const c = fight('R3K-48213', null, (r) => { r.arts = ['chip']; r.tree = { kFirst: 1 }; });
  assert.strictEqual(c.fight.hrr, D.HAND.rr + 2);
  setZones(c, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); D.playHand(c); D.endTurn(c);
  assert.strictEqual(c.fight.hrr, D.HAND.rr + 1, 'Warm-Up: the first turn only');
  const z = fight('R3K-48213'); z.fight.freeze = 1; setZones(z, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); D.playHand(z); D.endTurn(z);
  assert.strictEqual(z.fight.hrr, D.HAND.rr - 1);
  for (const pact of [{ heavy: 1, fewer: 1 }, { wager: 1 }]) assert.strictEqual(fight('R3K-48213', null, (r) => { r.pact = pact; }).fight.hrr, D.HAND.rr - 1, JSON.stringify(pact));
  // Spare Die: a re-rolled die never below 3; Restless: never the same face.
  const sp = fight('R3K-48213', null, (r) => { r.arts = ['spare', 'restless']; });
  const was = sp.fight.dice.map((x) => x.v), out = D.handReroll(sp);
  out.forEach((o) => { assert.ok(o.v >= D.SPARE_MIN); assert.notStrictEqual(o.v, was[o.d]); });
});

test('v1.82.0 locks: Hex, Cobweb, Bone Splinter and the dice traits lock a die (rolled, never re-rolled, still placed); always 10 dice', () => {
  const h = fight('R3K-48213'); h.fight.hex = 1; h.fight.fd = [{ id: 'web', v: 3, c: 10 }]; setZones(h, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); D.playHand(h);
  h.fight.hex = 1; D.endTurn(h);
  const f = h.fight;
  assert.strictEqual(f.dice.length, 10);
  assert.deepStrictEqual(f.dice.map((x) => x.lock || '').join(','), ',,,,,,,,web,hex');
  const lv = f.dice[9].v;
  const out = D.handReroll(h);
  assert.ok(out.every((o) => o.d < 8) && f.dice[9].v === lv, 'locked dice never re-roll');
  assert.ok(D.kPlace(h, 9, 'A') && f.dice[9].z === 'A', 'a locked die is still placed');
  // Sticky, Dice Thief, Doubles: a lock, not a die out.
  const k = fight('R3K-48213'); k.fight.traits = ['sticky']; setZones(k, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); D.playHand(k); D.endTurn(k);
  assert.strictEqual(k.fight.dice.filter((x) => x.lock === 'sticky').length, 1);
  assert.ok(k.fight.dice.every((x) => !x.stuck));
  // Sting: never fires (all 10 dice are placed when you play).
  const g = fight('R3K-48213'); g.fight.traits = ['sting']; g.fight.foe = 'goblin'; g.fight.step = 1; const hp = g.hp; D.endTurn(g);
  assert.strictEqual(g.hp - hp <= 0 && hp - g.hp < 5, true);
});

test('v1.82.0 Five of a Kind: clear your statuses, hit a third of the foe max health (its block first), heal 10; a Magic die: Four', () => {
  const s = fight('R3K-48213', [2, 2, 2, 2, 2, 1, 3, 5, 7, 10]), f = s.fight;
  f.hp = f.max = 90; f.block = 4; f.weak = 2; f.clumsy = 1; f.freeze = 1; s.hp = 3;
  const o = D.zoneNow(s, 'A');
  assert.deepStrictEqual([o.id, o.clean, o.hit, o.heal], ['five', true, Math.floor(90 * D.HAND.fiveX + 1e-9), D.HAND.fiveH]);
  assert.match(D.handText(o), /^Five of a Kind of 2s: clear your statuses, hit 30, heal 10/);
  const b = D.zoneNow(s, 'B').hit;
  const r = D.playHand(s);
  assert.ok(r.ev.some((e) => e.k === 'five'));
  assert.deepStrictEqual([f.weak, f.clumsy, f.freeze], [0, 0, 0]);
  assert.ok(f.hp <= 90 - (30 - 4) && f.hp >= 90 - (30 - 4) - b, 'block soaks first: ' + f.hp);
  assert.strictEqual(s.hp, Math.min(s.maxHp, 3 + 10));
  assert.strictEqual(s.phase, 'fight', 'no instant win');
  // A Magic die: Four of a Kind.
  const w = fight('R3K-48213', [6, 6, 6, 6, 2, 1, 3, 5, 7, 9], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; });
  assert.ok(D.magic(w, 4, 6));
  assert.strictEqual(D.zoneNow(w, 'A').id, 'four');
  // Once a fight (the user's pick): the 2nd plays as Four of a Kind, and the Hands lookup shows Used.
  const a = fight('R3K-48213', [4, 4, 4, 4, 4, 1, 3, 5, 7, 10]); D.playHand(a); D.endTurn(a);
  setZones(a, [4, 4, 4, 4, 4, 1, 3, 5, 7, 10]);
  assert.strictEqual(D.zoneNow(a, 'A').id, 'four', 'once a fight');
  assert.strictEqual(D.handLook(a).five, 'used');
  assert.match(D.handRules()[10][1], /Once a fight \(Encore: twice; the 2nd heals nothing\)/);
  // The one-zone-a-turn knob (off).
  const H = D.HAND;
  try {
    H.fiveOne = 1;
    const t = fight('R3K-48213', [4, 4, 4, 4, 4, 9, 9, 9, 9, 9]);
    assert.strictEqual(D.zoneNow(t, 'B').id, 'four', 'one zone a turn');
    assert.deepStrictEqual(D.playHand(t).hands.map((h) => h.id), ['five', 'four']);
  } finally { H.fiveOne = 0; }
});

test('v1.82.0 Encore (the Magician only): Five of a Kind works twice a fight, the 3rd plays as Four; it shows after Worn Chip', () => {
  const five = (s) => { setZones(s, [6, 6, 6, 6, 6, 1, 3, 5, 7, 10]); const id = D.zoneNow(s, 'A').id; D.playHand(s); D.endTurn(s); return id; };
  const e = fight('R3K-48213', null, (r) => { r.arts = ['encore']; });
  e.fight.hp = e.fight.max = 900;
  assert.deepStrictEqual([five(e), five(e), five(e)], ['five', 'five', 'four']);
  const n = fight('R3K-48213');
  n.fight.hp = n.fight.max = 900;
  assert.deepStrictEqual([five(n), five(n)], ['five', 'four'], 'without it the 2nd is Four of a Kind');
  // A new fight: Five again.
  const k = fight('R3K-48213', null, (r) => { r.arts = ['encore']; });
  assert.strictEqual(k.fight.fiveN || 0, 0);
  assert.ok(D.ARTS.encore.magician && /twice/.test(D.ARTS.encore.text));
  // Offers: a dud artifact pick (or a Big / Small Die) shows Worn Chip, then Encore once Worn Chip is held, then +5 health.
  const s = D.newRun('R3K-48213'); s.at = 3;
  const bo = () => D._offer(s, 'boss').filter((o) => o.t === 'art' || o.t === 'heart').map((o) => o.t === 'art' ? o.id : 'heart');
  const b0 = bo();
  s.arts = ['chip']; const b1 = bo();
  s.arts = ['chip', 'encore']; const b2 = bo();
  assert.ok(b0.includes('chip') && !b0.includes('encore'), b0.join());
  assert.ok(b1.includes('encore'), b1.join());
  assert.ok(!b2.includes('encore') && !b2.includes('chip'), b2.join());
  // Other classes never see it.
  const w = D.newRun('R3SN-48213'); w.at = 3; w.arts = ['drum'];
  for (let i = 0; i < 30; i++) { w.seed = 500 + i; D._offer(w, 'boss').forEach((o) => assert.ok(o.id !== 'encore')); }
});

test('v1.82.0 Full Deck (the Magician quest, on from the run start): a tick per hand scored, Showman at all 9; a Magic Five does not tick Five', () => {
  const s = fight('R3K-48213');
  assert.strictEqual(D.questState(s, 'deck'), 0);
  assert.deepStrictEqual(D.questList(s).map(D.questLine), ['Quest 0/9: Full Deck']);
  assert.strictEqual(D.questState(fight('R3SN-48213'), 'deck'), null, 'Magician only');
  const play = (v) => { setZones(s, v); s.fight.hp = s.fight.max = 900; const r = D.playHand(s); D.endTurn(s); return r; };
  play([1, 2, 3, 4, 5, 2, 4, 6, 8, 10]);   // Straight, Flush
  assert.deepStrictEqual([D.questState(s, 'deck'), D.deckHas(s, 'straight'), D.deckHas(s, 'flush'), D.deckHas(s, 'pair')], [2, true, true, false]);
  play([1, 3, 5, 7, 9, 2, 4, 6, 8, 10]);   // the same: no new tick
  assert.strictEqual(D.questState(s, 'deck'), 2);
  play([9, 9, 9, 9, 9, 7, 7, 7, 7, 1]);    // Five, Four
  play([1, 2, 4, 7, 9, 3, 3, 6, 8, 10]);   // High Card, Pair
  play([5, 5, 6, 6, 9, 8, 8, 8, 1, 2]);    // Two Pair, Three
  assert.strictEqual(D.questState(s, 'deck'), 8);
  assert.ok(!s.showman);
  const r = play([4, 4, 4, 9, 9, 1, 2, 3, 4, 6]);   // Full House: 9 of 9
  assert.ok(r.ev.some((e) => e.k === 'quest' && e.list[0].id === 'deck'));
  assert.deepStrictEqual([D.questState(s, 'deck'), s.showman, D.deckN(s)], ['done', true, 9]);
  // Five of a Kind past its once a fight still ticks Five; a Magic Five does not.
  const t = fight('R3K-48213'); t.fight.hp = t.fight.max = 900; t.fight.fiveN = 1;
  setZones(t, [6, 6, 6, 6, 6, 1, 2, 3, 4, 6]); D.playHand(t);
  assert.ok(D.deckHas(t, 'five') && D.deckHas(t, 'four') === false);
  const m = fight('R3K-48213', [6, 6, 6, 6, 2, 1, 2, 3, 4, 6], (q) => { q.gear[0] = { id: 'hands', up: true, path: 'B' }; });
  D.magic(m, 4, 6); D.playHand(m);
  assert.ok(D.deckHas(m, 'four') && !D.deckHas(m, 'five'));
  // Saved and loaded.
  const back = D.restore(clone(s));
  assert.deepStrictEqual([back.quests.deck, back.deck, back.showman], ['done', s.deck, true]);
});

test('v1.82.0 Showman: the first play of each hand in a fight gets one seeded bonus (each of the 5), not the 2nd; a restart rolls the same', () => {
  const show = (code, more) => { const s = fight(code, null, more); s.showman = true; s.fight.hp = s.fight.max = 900; return s; };
  // Find seeds for each bonus on Zone A's Pair (turn 1).
  const want = {};
  for (let i = 0; i < 200 && Object.keys(want).length < 5; i++) {
    const code = 'R3K-' + String(30000 + i), s = show(code);
    setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]);
    const x = D.showRoll(s, 'pair', 0, null);
    if (x && !want[x.id]) want[x.id] = code;
  }
  assert.deepStrictEqual(Object.keys(want).sort(), ['blk', 'heal', 'hit', 'magic', 'move']);
  const H = D.HAND, pair = (s) => D.handEval(s, [8, 8, 1, 2, 4], false, 0);
  // hit, block, heal: added to the hand; the preview says so.
  let s = show(want.hit); setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]);
  assert.match(D.handText(D.zoneNow(s, 'A')), new RegExp('Showman: deal \\+' + D.SHOW_N.hit));
  let hp = s.fight.hp; const base = pair(s).hit, r = D.playHand(s);
  assert.ok(r.ev.some((e) => e.k === 'show' && e.id === 'hit'));
  assert.ok(hp - s.fight.hp >= base + D.SHOW_N.hit, 'deal +3');
  s = show(want.blk); setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]); const b0 = pair(s).blk; D.playHand(s);
  assert.ok(s.fight.pBlock >= b0 + D.SHOW_N.blk, 'block +3');
  s = show(want.heal); s.hp = 2; setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]); D.playHand(s);
  assert.ok(s.hp >= 2 + D.SHOW_N.heal, 'heal 2');
  // Move: your status (the most turns) goes to the foe; none: immune to the next one, then to that status all fight.
  s = show(want.move); s.fight.weak = 2; s.fight.clumsy = 1; setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]);
  const fw = s.fight.fweak || 0, mv = D.playHand(s);
  assert.ok(mv.ev.some((e) => e.k === 'showmove' && e.s === 'weak'));
  assert.deepStrictEqual([s.fight.weak, s.fight.clumsy], [0, 1]);
  assert.ok((s.fight.fweak || 0) > fw, 'the foe is Weak now');
  s = show(want.move); setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]);
  assert.ok(D.playHand(s).ev.some((e) => e.k === 'showimm'));
  assert.strictEqual(s.fight.imm5, 'next');
  assert.strictEqual(D.ward(s, s.fight, 'clumsy'), 'showman', 'the next status is blocked');
  assert.strictEqual(s.fight.imm5, 'clumsy');
  assert.strictEqual(D.ward(s, s.fight, 'clumsy'), 'showman', 'that status stays off');
  assert.strictEqual(D.ward(s, s.fight, 'weak'), '', 'others land');
  // Magic: next turn one Magic die (set any number); it goes back to a normal die after that turn.
  s = show(want.magic); setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]); D.playHand(s);
  assert.strictEqual(D.magicLeft(s), 0);
  D.endTurn(s);
  assert.strictEqual(D.magicLeft(s), 1);
  assert.ok(D.magic(s, 0, 7) && s.fight.dice[0].v === 7 && D.magicLeft(s) === 0, 'set it');
  setZones(s, s.fight.dice.map((x) => x.v)); s.fight.dice[0].magic = true; D.playHand(s); D.endTurn(s);
  assert.ok(D.magicLeft(s) === 0 && s.fight.dice.every((x) => !x.magic));
  // A Magic die still makes Five of a Kind play as Four.
  s = show(want.magic); s.fight.smag = 1; setZones(s, [6, 6, 6, 6, 2, 1, 3, 5, 7, 9]); D.magic(s, 4, 6);
  assert.strictEqual(D.zoneNow(s, 'A').id, 'four');
  // The 2nd Pair this fight: no bonus. Zone B's Pair after Zone A's: none. No Showman: none.
  s = show(want.hit); setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]); D.playHand(s); D.endTurn(s);
  setZones(s, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]);
  assert.strictEqual(D.showRoll(s, 'pair', 0, null), null);
  const s2 = show(want.hit); setZones(s2, [8, 8, 1, 2, 4, 6, 6, 1, 3, 5]);
  assert.ok(!D.playHand(s2).ev.some((e) => e.k === 'show' && e.z === 'B'));
  const no = fight(want.hit); setZones(no, [8, 8, 1, 2, 4, 1, 3, 5, 7, 9]); assert.strictEqual(D.showRoll(no, 'pair', 0, null), null);
  // Seeded: a restart gives the same roll.
  const a = show(want.move); D.endTurn(a); const r1 = D.showRoll(a, 'three', 1, null);
  D.restartTurn(a); assert.deepStrictEqual(D.showRoll(a, 'three', 1, null), r1);
});

test('v1.70.0 paths: Loaded (no 1s; ++ no 1-2), Wild (a Magic die once a turn; ++ twice)', () => {
  const rolls = (g) => { const out = []; for (let i = 0; i < 20; i++) { const s = D.newRun('R3K-' + String(10000 + i)); s.gear[0] = g; D.enter(s, D.choices(s)[0]); for (let k = 0; k < 2; k++) { s.fight.dice.forEach((x) => out.push(x.v)); D.handReroll(s); } } return out; };
  const plain = rolls({ id: 'hands', up: false }), la = rolls({ id: 'hands', up: true, path: 'A' }), l2 = rolls({ id: 'hands', up: 2, path: 'A' });
  assert.ok(plain.includes(1) && plain.includes(10));
  assert.ok(!la.includes(1) && la.includes(2) && la.includes(10));
  assert.ok(Math.min(...l2) === 3 && l2.includes(10));
  const w = fight('R3K-48213', [2, 3, 4, 5, 9, 1, 1, 1, 1, 1], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; });
  assert.strictEqual(D.magicLeft(w), 1);
  assert.match(D.cantMagic(w, 0, 11), /1 to 10/);
  assert.ok(D.magic(w, 4, 6));
  assert.deepStrictEqual([w.fight.dice[4].v, D.zoneNow(w, 'A').id], [6, 'straight']);
  assert.match(D.cantMagic(w, 0, 3), /used this turn/);
  w.fight.dice[5].z = undefined; delete w.fight.dice[5].z;
  const was = w.fight.dice[4].v; D.kPlace(w, 4, null); D.handReroll(w); assert.strictEqual(w.fight.dice[4].v, was, 'a Magic die never re-rolls');
  const w2 = fight('R3K-48213', null, (r) => { r.gear[0] = { id: 'hands', up: 2, path: 'B' }; });
  assert.ok(D.magic(w2, 0, 9) && D.magic(w2, 1, 9) && !D.magic(w2, 2, 9));
  w2.fight.dice[3].lock = 'hex'; assert.match(D.cantMagic(fight('R3K-48213'), 0, 3), /Wild path/);
  assert.deepStrictEqual(D.pathChoices({ gear: [{ id: 'hands', up: true }] }).map((c) => c.name), ['Loaded', 'Wild']);
});

test('v1.70.0 rewards: hones, not gear; camps hone for gold; duds show Worn Chip; no notches; events', () => {
  const s = D.newRun('R3K-48213');
  s.at = 1;
  const off = D._offer(s, 'fight');
  assert.ok(off.every((o) => o.t !== 'gear' && o.t !== 'up' && o.t !== 'die' && o.t !== 'die4'), JSON.stringify(off));
  assert.ok(off.some((o) => o.t === 'hone'));
  const el = D._offer(s, 'elite');
  assert.ok(el.every((o) => o.t !== 'notch'), 'no notches for the Magician');
  assert.strictEqual(D.notchOn(s), false);
  s.phase = 'reward'; s.offer = [{ t: 'hone', id: 'pair', n: 1 }];
  assert.match(D.offerText(s.offer[0], s).name, /^Pair\+$/);
  assert.ok(D.take(s, 0));
  assert.strictEqual(D.honeLv(s, 'pair'), 1);
  s.phase = 'rest'; s.gold = 50;
  const ro = D._restOffer(s);
  assert.ok(ro[0].t === 'rest' && ro.slice(1).some((o) => o.t === 'hone' && o.cost === D.upCost(s)));
  assert.ok(D.KART_IDS3.includes('glove') && D.KART_IDS3.includes('scarf'));
  const e = D.newRun('R3K-48213');
  e.phase = 'event'; e.ev = { id: 'shrine' };
  assert.strictEqual(D.eventLines(e)[0].say, 'Hone a hand');
  for (const id of ['mirror', 'climber', 'echo', 'forge']) { e.phase = 'event'; e.ev = { id }; assert.match(D.eventLines(e)[0].why, /no cards/i, id); }
});

test('v1.82.0 pacts: Heavy Wager (and its challenge over both zones), Chain Roll (a 10: +1 re-roll; three 1s: 1 health), Paid Rolls', () => {
  const p = M.PACTS.find((x) => x.id === 'p-wager');
  assert.ok(p && M.pactFits(p, 'magician', 'hands') && !M.pactFits(p, 'warrior', 'sword'));
  const s = fight('R3K-48213', null, (r) => { r.pact = { wager: 1 }; });
  setZones(s, [1, 2, 3, 4, 5, 1, 3, 5, 7, 9]); D.playHand(s); D.endTurn(s);
  setZones(s, [2, 2, 2, 5, 5, 6, 6, 6, 6, 1]); D.playHand(s);
  assert.strictEqual(s.ach.hands, 4);
  // Chain Roll: seeded first rolls; a turn with a 10 gets 1 more re-roll, three 1s cost 1 health.
  let up = 0, hurt = 0;
  for (let i = 0; i < 30; i++) {
    const c = D.newRun('R3K-' + String(20000 + i)); c.pact = { chain: 2, chainOnes: 2 }; D.enter(c, D.choices(c)[0]);
    const f = c.fight, ten = f.dice.some((x) => x.v === 10), ones = f.dice.filter((x) => x.v === 1).length;
    assert.strictEqual(f.hrr, D.HAND.rr + (ten ? 1 : 0)); if (ten) up++;
    assert.strictEqual(f.chainHurt || 0, ones >= D.HAND.chainOnes ? 1 : 0); if (ones >= 3) hurt++;
  }
  assert.ok(up > 0);
  // Paid Rolls: spare re-rolls cost 1 health; free ones do not.
  const pr = fight('R3K-48213', null, (r) => { r.pact = { rr: 3, rrHurt: 1 }; });
  const hp = pr.hp;
  while (pr.fight.hrr) D.handReroll(pr);
  assert.strictEqual(pr.hp, hp);
  const o = D.handReroll(pr);
  assert.deepStrictEqual([o.spare, o.hurt, pr.hp], [true, 1, hp - 1]);
});

test('v1.70.0 the tree: a 12-box class tab and an 8-box Hands tab; v1.82.0 texts and Smoke Puff', () => {
  assert.strictEqual(M.treeNodes('magician').length, 19);   // v1.85.0 split boxes; v1.87.0 + Top Billing
  assert.strictEqual(M.treeNodes('hands').length, 9);
  const s = D.newRun('R3K-48213');
  M.apply(s, ['k-hp', 'k-hp2', 'honed', 'k-high', 'hands-a1'], null);
  assert.deepStrictEqual([s.maxHp, s.gear[0].dn, s.tree.kHigh, s.wt.oddX], [D.cls('magician').hp + 2, undefined, 1, 1]);
  const sp = D.newRun('R3K-48213'); M.apply(sp, ['k-hp', 'k-guard', 'k-guard2'], null); D.enter(sp, D.choices(sp)[0]); D.enter(s, D.choices(s)[0]);
  assert.strictEqual(D.handEval(sp, [8, 8, 3, 5, 1], false, 0).blk - D.handEval(s, [8, 8, 3, 5, 1], false, 0).blk, 2);
  assert.match(M.NODES.find((n) => n.id === 'k-warm').text, /first turn/);
  assert.match(M.NODES.find((n) => n.id === 'k-cap').text, /Zone B/);
});

test('v1.82.0 save and load: zones, locks, a Magic die, the mark come back; an old 5-dice save rolls the turn again', () => {
  const s = fight('R3K-48213', [6, 6, 2, 9, 4, 1, 2, 3], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; r.hone = { pair: 1 }; });
  s.fight.dice.push({ v: 5, on: -1, lock: 'web' }, { v: 7, on: -1 });
  D.magic(s, 2, 6); D.handReroll(s);
  const back = D.restore(clone(s));
  assert.ok(back);
  assert.deepStrictEqual([back.fight.dice, back.fight.hrr, back.fight.mag, back.hone], [s.fight.dice, s.fight.hrr, 1, { pair: 1 }]);
  assert.deepStrictEqual(D.zoneNow(back, 'A'), D.zoneNow(s, 'A'));
  // An old v1.70 save mid-fight (5 dice, a hand in play): the turn rolls again with 10.
  const old = clone(s); old.dice = 5; old.fight.dice = [1, 2, 3, 4, 5].map((v) => ({ v, on: -1, keep: true })); old.fight.hn = 1;
  const ob = D.restore(old);
  assert.ok(ob && ob.dice === 10 && ob.fight.dice.length === 10 && ob.fight.hn === 0 && ob.fight.dice.every((x) => !x.z));
  // Restart turn brings the same dice back.
  const r = fight('R3K-48213');
  const d0 = r.fight.dice.map((x) => x.v);
  D.handReroll(r);
  assert.ok(D.restartTurn(r));
  assert.deepStrictEqual(r.fight.dice.map((x) => x.v), d0);
});

test('v1.82.0 the bot plays the Magician: seeded (same code, same run), fills both zones every turn', () => {
  const a = bot('RK-00007'), b = bot('RK-00007');
  assert.deepStrictEqual([a.won, a.floor, a.turns, a.score], [b.won, b.floor, b.turns, b.score]);
  const k = a.s.botKinds || {};
  assert.ok(Object.values(k).reduce((x, y) => x + y, 0) >= a.turns * 1.5, 'two hands a turn');
});

// v1.86.1 the hand ladder (the user: 'run both zones as 2 pairs then win; even Full House is weaker than Two Pair'):
// over every 5 d10, each hand is worth more on average than the one below it (hit 1, block and heal 0.8, Burn 2,
// Chill and foe Weak 1.5; Straight hits through Guard x1.15; Five of a Kind's hit taken as 6, a third of 18 health).
test('v1.86.1 hand ladder: High < Pair < Two Pair < Three < Flush, Straight < Full House < Four < Five', () => {
  const s = D.newRun('RK-00001'), sum = {}, n = {};
  const val = (o) => (o.id === 'five' ? 6 : o.hit * (o.pierce ? 1.15 : 1)) + (o.blk + o.heal) * 0.8 + o.burn * 2 + (o.chill + o.weak) * 1.5;
  for (let a = 0; a < 100000; a++) {
    const v = [0, 1, 2, 3, 4].map((i) => 1 + Math.floor(a / Math.pow(10, i)) % 10), o = D.handEval(s, v, false, 0, false);
    sum[o.id] = (sum[o.id] || 0) + val(o); n[o.id] = (n[o.id] || 0) + 1;
  }
  const m = (id) => sum[id] / n[id], steps = [['high'], ['pair'], ['two'], ['three'], ['flush', 'straight'], ['full'], ['four'], ['five']];
  for (let i = 1; i < steps.length; i++) steps[i - 1].forEach((lo) => steps[i].forEach((hi) => assert.ok(m(hi) > m(lo), hi + ' ' + m(hi).toFixed(2) + ' > ' + lo + ' ' + m(lo).toFixed(2))));
});
