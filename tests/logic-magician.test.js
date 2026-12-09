// Pip Climb v1.70.0: the Magician (5 d10, two poker hands a turn). Run: node --test tests/logic-magician.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('../tools/dice-sim.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
// A Magician fight in the first room of code (level from the code), the foe made plain and big, dice set to vals.
function fight(code, vals, more) {
  const s = D.newRun(code || 'R3K-48213');
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.traits = []; f.add = 0;
  if (vals) setHand(s, vals);
  return s;
}
function setHand(s, vals) { s.fight.dice = vals.map((v) => ({ v, on: -1 })); }
const rank = (v, m) => D.handRank(v, m).id;

test('v1.70.0 Magician codes: K, always rules 3, no weapon letter, no N', () => {
  const c = D.parseCode('R3K-48213');
  assert.deepStrictEqual([c.cls, c.weapon, c.rules, c.level, c.code], ['magician', 'hands', 3, 3, 'R3K-48213']);
  assert.deepStrictEqual([D.parseCode('rk-12345').code, D.parseCode('RZK-261204').daily], ['RK-12345', true]);
  assert.strictEqual(D.parseCode('RKN-12345'), null);
  assert.strictEqual(D.parseCode('RKS-12345'), null);
  assert.strictEqual(D.randomCode(() => 0.5, 3, 'hands', 3), 'R3K-50000');
  assert.strictEqual(D.dailyCode(new Date(2026, 11, 9), 0, 'hands', 3), 'RK-261209');
  // Other classes read as before.
  assert.deepStrictEqual(['RSN-48213', 'R3HO-48213', 'R-48213', 'R5AXN-48213'].map((x) => D.parseCode(x).cls + ':' + D.parseCode(x).weapon + ':' + D.parseCode(x).rules),
    ['warrior:sword:3', 'druid:owl:3', 'warrior:sword:1', 'archer:cross:3']);
  const s = D.newRun('RK-48213');
  assert.deepStrictEqual([s.hp, s.maxHp, s.dice, s.ds, s.gear], [D.cls('magician').hp, D.cls('magician').hp, 5, [10, 10, 10, 10, 10], [{ id: 'hands', up: false, dn: true }]]);
  assert.strictEqual(D.cls('magician').openCls, 'druid');
});

test('v1.70.0 hand ranks: every hand and the edge cases (d10 straights, two pair vs full house, flush order, 4 dice)', () => {
  assert.strictEqual(rank([1, 3, 5, 7, 2]), 'high');
  assert.strictEqual(rank([4, 4, 1, 7, 9]), 'pair');
  assert.strictEqual(rank([4, 4, 7, 7, 9]), 'two');
  assert.strictEqual(rank([4, 4, 4, 7, 9]), 'three');
  assert.strictEqual(rank([4, 4, 4, 7, 7]), 'full');   // two pair + one more of a pair = a full house, not two pair
  assert.strictEqual(rank([4, 4, 7, 7, 7]), 'full');
  assert.strictEqual(rank([4, 4, 4, 4, 9]), 'four');
  assert.strictEqual(rank([6, 6, 6, 6, 6]), 'five');
  assert.strictEqual(rank([6, 6, 6, 6, 6], true), 'four');   // a Magic die: Five of a Kind plays as Four
  // Straights: 1-5 up to 6-10, any order, no wrap.
  assert.strictEqual(rank([3, 1, 5, 2, 4]), 'straight');
  assert.strictEqual(rank([10, 8, 9, 6, 7]), 'straight');
  assert.strictEqual(rank([7, 8, 9, 10, 1]), 'high');
  assert.strictEqual(rank([2, 3, 4, 5, 7]), 'high');
  assert.strictEqual(rank([2, 3, 4, 5, 5]), 'pair');
  // Flush: all odd or all even; it beats Three of a Kind, Two Pair and Pair; Full House and Four beat it.
  assert.strictEqual(rank([1, 3, 5, 7, 9]), 'flush');
  assert.strictEqual(rank([2, 4, 6, 8, 10]), 'flush');
  assert.strictEqual(rank([3, 3, 5, 7, 9]), 'flush');
  assert.strictEqual(rank([3, 3, 5, 5, 9]), 'flush');
  assert.strictEqual(rank([3, 3, 3, 5, 9]), 'flush');
  assert.strictEqual(rank([3, 3, 3, 5, 5]), 'full');
  assert.strictEqual(rank([2, 2, 2, 2, 4]), 'four');
  assert.ok(D.handRank([1, 3, 5, 7, 9]).odd && !D.handRank([2, 4, 6, 8, 10]).odd);
  // 4 dice (one sits out): no Straight, Flush, Full House or Five; pairs and kinds still count.
  assert.deepStrictEqual([[1, 3, 5, 7], [2, 3, 4, 5], [5, 5, 5, 5], [5, 5, 5, 7], [5, 5, 7, 7], [5, 5, 1, 7]].map((v) => rank(v)), ['high', 'high', 'four', 'three', 'two', 'pair']);
  // The numbers each rank reads.
  assert.deepStrictEqual(D.handRank([9, 9, 4, 4, 1]), Object.assign(D.handRank([9, 9, 4, 4, 1]), { id: 'two', v: 9, v2: 4, rest: [1] }));
  assert.deepStrictEqual([D.handRank([2, 2, 2, 9, 9]).v, D.handRank([2, 2, 2, 9, 9]).v2], [2, 9]);
  assert.deepStrictEqual([D.handRank([1, 3, 10, 4, 6]).v, D.handRank([1, 3, 10, 4, 6]).v2], [10, 1]);
});

test('v1.70.0 hand effects: the table numbers, statuses, the seeded odd pair, hones, Heavy Wager, Mute', () => {
  const s = fight('R3K-48213'), H = D.HAND, x = (m, n) => Math.max(1, Math.floor(m * n + 1e-9));
  const ev = (v, hn) => D.handEval(s, v, false, hn || 0);
  const hc = ev([10, 2, 3, 5, 7]);
  assert.deepStrictEqual([hc.id, hc.hit, hc.blk], ['high', x(H.highX, 10), x(H.highB, 2)]);
  const ep = ev([8, 8, 3, 5, 1]);
  assert.deepStrictEqual([ep.id, ep.hit, ep.blk, ep.weak, ep.burn, ep.chill], ['pair', x(H.pairX, 8), x(H.pairB, 1), H.pairWeak, 0, 0]);
  const op = ev([7, 7, 2, 4, 10]);
  assert.ok(op.burn === H.oddBurn || op.chill === H.oddChill, 'an odd pair burns or chills');
  assert.strictEqual(op.burn > 0 && op.chill > 0, false);
  assert.strictEqual(op.weak, 0);
  const tp = ev([8, 8, 3, 3, 6]);
  assert.deepStrictEqual([tp.id, tp.hit, tp.blk, tp.weak + tp.burn + tp.chill], ['two', x(H.twoX, 11), x(H.twoB, 6), 2 * H.twoSt]);
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, x(H.threeX, 6));
  const fo = ev([1, 3, 5, 7, 9]), fe = ev([2, 4, 6, 8, 10]);
  assert.deepStrictEqual([fo.hit, fo.blk, fo.burn, fo.chill, fo.weak], [x(H.flushX, 25), 0, H.flushBurn, H.flushChill, 0]);
  assert.deepStrictEqual([fe.hit, fe.blk, fe.burn, fe.weak], [x(H.flushX, 30), x(H.flushB, 30), 0, H.flushWeak]);
  const st = ev([6, 7, 8, 9, 10]);
  assert.deepStrictEqual([st.hit, st.pierce], [x(H.straightX, 40), true]);
  const fh = ev([5, 5, 5, 8, 8]);
  assert.deepStrictEqual([fh.hit, fh.blk, fh.heal], [x(H.fullX, 5), x(H.fullB, 5), x(H.fullH, 8)]);
  const k4 = ev([9, 9, 9, 9, 2]);
  assert.deepStrictEqual([k4.hit, k4.weak], [x(H.fourX, 9), H.fourWeak]);
  assert.strictEqual(ev([3, 3, 3, 3, 3]).win, true);
  // The preview names the hand and its numbers; a played hand does what the preview said.
  assert.match(D.handText(ep), /^Pair of 8s: hit \d+, block \d+, foe Weak \d+$/);
  assert.match(D.handText(D.handEval(s, [3, 3, 3, 3, 3], false, 0)), /Five of a Kind: you win the fight/);
  setHand(s, [7, 7, 2, 4, 10]);
  const pv = D.handNow(s), r = D.playHand(s);
  assert.strictEqual(r.hand.burn, pv.burn); assert.strictEqual(r.hand.chill, pv.chill);
  assert.ok(pv.burn ? s.fight.burn === pv.burn : s.fight.chill === pv.chill);
  // Hone: +1 a level (the gear reward), 2 levels at most.
  s.hone = { three: 2 };
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, x(H.threeX, 6) + 2 * D.HONE.three);
  s.hone = { three: 5 };
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, x(H.threeX, 6) + D.HONE_MAX * D.HONE.three);
  s.hone = {};
  // Heavy Wager: Three of a Kind or better deals half again (round down); a Pair does not.
  s.pact = { wager: 1 };
  assert.strictEqual(ev([6, 6, 6, 1, 2]).hit, Math.floor(x(H.threeX, 6) * 1.5));
  assert.strictEqual(ev([8, 8, 3, 5, 1]).hit, x(H.pairX, 8));
  delete s.pact;
  // Mute: no Burn, Chill or Weak from hands (the hit and block stay).
  s.fight.mute = 1;
  const mu = ev([8, 8, 3, 5, 1]);
  assert.deepStrictEqual([mu.weak, mu.muted, mu.hit], [0, true, x(H.pairX, 8)]);
  assert.match(D.handText(mu), /Mute/);
  // Artifacts and tree: Felt Glove (High Card and Pair +2), Silk Scarf (the first hand blocks 2), Top Hat.
  s.fight.mute = 0; s.arts = ['glove', 'scarf'];
  assert.deepStrictEqual([ev([8, 8, 3, 5, 1], 0).hit, ev([8, 8, 3, 5, 1], 0).blk, ev([8, 8, 3, 5, 1], 1).blk], [x(H.pairX, 8) + H.glove, x(H.pairB, 1) + H.scarf, x(H.pairB, 1)]);
  s.arts = []; s.tree = { kHigh: 1 };
  assert.strictEqual(ev([10, 2, 3, 5, 7]).hit, x(H.highX, 10) + 1);
});

test('v1.70.0 keep and re-roll: 3 free a hand, kept dice stay, then spare ones, then none; seeded', () => {
  const s = fight('RK-48213'), f = s.fight;
  assert.strictEqual(f.dice.length, 5);
  assert.ok(f.dice.every((x) => x.v >= 1 && x.v <= 10));
  assert.strictEqual(f.hrr, D.HAND.rr - 1, 'Hands- : the first hand gets 1 re-roll fewer');
  f.hrr = 3;
  const spare = f.rrLeft;
  assert.strictEqual(spare, D.LEVELS[0].rr);
  D.handKeep(s, 0); D.handKeep(s, 2);
  const k0 = f.dice[0].v, k2 = f.dice[2].v;
  const t = clone(s);
  for (let i = 0; i < 3; i++) { const out = D.handReroll(s); assert.ok(out && out.length === 3 && !out.spare); }
  assert.deepStrictEqual([f.dice[0].v, f.dice[2].v, f.hrr, f.rrLeft], [k0, k2, 0, spare]);
  const after3 = f.dice.map((x) => x.v);
  // The 4th and 5th use the fight's spare re-rolls (level 0: 2), then none are left.
  const o4 = D.handReroll(s); assert.ok(o4.spare);
  D.handReroll(s);
  assert.strictEqual(f.rrLeft, 0);
  assert.strictEqual(D.handReroll(s), null);
  assert.match(D.cantHandReroll(s), /No re-rolls left/);
  // Same code, same dice: a copy re-rolls to the same faces.
  for (let i = 0; i < 3; i++) D.handReroll(t);
  assert.deepStrictEqual(t.fight.dice.map((x) => x.v), after3);
  // Keep every die: no re-roll.
  const u = fight('RK-48213'); u.fight.dice.forEach((x, i) => D.handKeep(u, i, true));
  assert.match(D.cantHandReroll(u), /keep every die/);
  // Level 5: no spare re-rolls; the 3 free ones stay (Hands-: 2 on the first hand).
  const l5 = fight('R5K-48213');
  assert.deepStrictEqual([l5.fight.rrLeft, l5.fight.hrr], [0, D.HAND.rr - 1]);
  // Worn Chip +1; Heavy Dice and Frozen take 1; Spare Die: a re-rolled die never below 3; Restless: never the same face.
  const c = fight('R3K-48213', null, (r) => { r.arts = ['chip', 'spare', 'restless']; delete r.gear[0].dn; });
  assert.strictEqual(c.fight.hrr, D.HAND.rr + 1);
  for (let i = 0; i < 30 && c.fight.hn < 2; i++) {
    if (!c.fight.hrr) { D.playHand(c); continue; }
    const was = c.fight.dice.map((x) => x.v), out = D.handReroll(c);
    out.forEach((o) => { assert.ok(o.v >= D.SPARE_MIN); assert.notStrictEqual(o.v, was[o.d]); });
  }
});

test('v1.70.0 two hands a turn: the 2nd rolls fresh, then only End turn; stuck dice sit out both', () => {
  const s = fight('R3K-48213', [8, 8, 3, 5, 1]), f = s.fight;
  assert.ok(D.canAct(s));
  const h1 = D.playHand(s);
  assert.ok(h1.ok && h1.ev.some((e) => e.k === 'nexthand'));
  assert.strictEqual(f.hn, 1);
  assert.ok(f.dice.every((x) => x.on === -1 && !x.keep), 'hand 2: a fresh roll, nothing kept');
  assert.strictEqual(f.hrr, D.HAND.rr);
  D.playHand(s);
  assert.strictEqual(f.hn, 2);
  assert.strictEqual(D.canAct(s), false);
  assert.strictEqual(D.playHand(s).ok, false);
  assert.match(D.cantHandReroll(s), /both hands/);
  D.endTurn(s);
  assert.deepStrictEqual([s.fight.turn, s.fight.hn, s.fight.dice.length], [2, 0, 5]);
  // Hex (the Witch: one die less): 4-dice hands that turn.
  const h = fight('R3K-48213'); h.fight.hex = 1; h.fight.dice = []; D.endTurn(h);
  assert.strictEqual(h.fight.dice.length, 4);
  // A stuck die (Sticky, Dice Thief, Doubles) sits out: not in the hand, not re-rolled, stuck in hand 2 too.
  const k = fight('R3K-48213', [5, 5, 5, 5, 9]); k.fight.dice[4].stuck = 'sticky';
  assert.strictEqual(D.handNow(k).id, 'four');
  k.fight.dice[3].stuck = 'thief';
  assert.strictEqual(D.handNow(k).id, 'three');
  assert.strictEqual(D.handKeep(k, 4), false);
  const was = k.fight.dice[4].v; D.handReroll(k); assert.strictEqual(k.fight.dice[4].v, was);
  D.playHand(k);
  assert.deepStrictEqual(k.fight.dice.map((x) => !!x.stuck), [false, false, false, true, true]);
  // Frozen: the first hand gets 1 re-roll fewer. Sting: dice of a hand never played cost 1 each.
  const z = fight('R3K-48213', null, (r) => { delete r.gear[0].dn; }); z.fight.freeze = 1; z.fight.dice = []; D.endTurn(z);
  assert.strictEqual(z.fight.hrr, D.HAND.rr - 1);
  D.playHand(z); assert.strictEqual(z.fight.hrr, D.HAND.rr);
  const g = fight('R3K-48213'); g.fight.traits = ['sting']; const hp = g.hp; g.fight.foe = 'goblin'; g.fight.step = 1; D.endTurn(g);
  assert.strictEqual(hp - g.hp, 5);
});

test('v1.70.0 Five of a Kind wins the fight at once (bosses too, level 5 skips the get-up); counts for Chain Roll', () => {
  const s = fight('R3K-48213', [4, 4, 4, 4, 4]);
  const r = D.playHand(s);
  assert.ok(r.ev.some((e) => e.k === 'five') && r.ev.some((e) => e.k === 'won'));
  assert.strictEqual(s.phase, 'reward');
  // A level 5 boss: no phase 2.
  const b = D.newRun('R5K-48213');
  D.startFight(b, 'toad', 0, false, false);
  b.fight.dice = [7, 7, 7, 7, 7].map((v) => ({ v, on: -1 }));
  D.playHand(b);
  assert.ok(b.phase !== 'fight' && !(b.fight && b.fight.phase2));
  assert.strictEqual(b.ach.bossT, 1);
  assert.ok(M.ach('p-chain').test(Object.assign({}, b, { level: 5 }), b.ach), 'a boss in one turn: the Chain Roll challenge');
  // A Magic die makes it Four of a Kind, not a win.
  const w = fight('R3K-48213', [6, 6, 6, 6, 2], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; });
  assert.ok(!D.cantMagic(w, 4, 6));
  D.magic(w, 4, 6);
  assert.strictEqual(D.handNow(w).id, 'four');
  D.playHand(w);
  assert.strictEqual(w.phase, 'fight');
});

test('v1.70.0 paths: Loaded (no 1s; ++ no 1-2), Wild (a Magic die once a turn; ++ twice)', () => {
  const rolls = (g) => { const out = []; for (let i = 0; i < 40; i++) { const s = D.newRun('R3K-' + String(10000 + i)); s.gear[0] = g; D.enter(s, D.choices(s)[0]); for (let k = 0; k < 3; k++) { s.fight.dice.forEach((x) => out.push(x.v)); D.handReroll(s); } } return out; };
  const plain = rolls({ id: 'hands', up: false }), la = rolls({ id: 'hands', up: true, path: 'A' }), l2 = rolls({ id: 'hands', up: 2, path: 'A' });
  assert.ok(plain.includes(1) && plain.includes(10));
  assert.ok(!la.includes(1) && la.includes(2) && la.includes(10));
  assert.ok(Math.min(...l2) === 3 && l2.includes(10));
  const w = fight('R3K-48213', [2, 3, 4, 5, 9], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; });
  assert.strictEqual(D.magicLeft(w), 1);
  assert.match(D.cantMagic(w, 0, 11), /1 to 10/);
  assert.ok(D.magic(w, 4, 6));
  assert.deepStrictEqual([w.fight.dice[4].v, w.fight.dice[4].keep, D.handNow(w).id], [6, true, 'straight']);
  assert.match(D.cantMagic(w, 0, 3), /used this turn/);
  assert.strictEqual(D.handKeep(w, 4, false), false, 'a Magic die stays kept');
  const w2 = fight('R3K-48213', [2, 3, 4, 5, 9], (r) => { r.gear[0] = { id: 'hands', up: 2, path: 'B' }; });
  assert.ok(D.magic(w2, 0, 9) && D.magic(w2, 1, 9) && !D.magic(w2, 2, 9));
  assert.match(D.cantMagic(fight('R3K-48213'), 0, 3), /Wild path/);
  // The + step is a path pick after the floor 1 boss... (base after floor 1, + after floor 2): D.PATHS hands.
  assert.deepStrictEqual(D.pathChoices({ gear: [{ id: 'hands', up: true }] }).map((c) => c.name), ['Loaded', 'Wild']);
});

test('v1.70.0 rewards: hones, not gear; camps hone for gold; duds show Worn Chip; no notches; events', () => {
  const s = D.newRun('R3K-48213');
  s.at = 1;
  const off = D._offer(s, 'fight');
  assert.ok(off.every((o) => o.t !== 'gear' && o.t !== 'up' && o.t !== 'die' && o.t !== 'die4'), JSON.stringify(off));
  assert.ok(off.some((o) => o.t === 'hone'));
  const el = D._offer(s, 'elite');
  assert.ok(el.some((o) => o.t === 'hone' && o.n === 2) || el.every((o) => o.t !== 'hone'));
  assert.ok(el.every((o) => o.t !== 'notch'), 'no notches for the Magician');
  assert.strictEqual(D.notchOn(s), false);
  // Take a hone: the hand deals more; at ++ it shows as +5 health.
  s.phase = 'reward'; s.offer = [{ t: 'hone', id: 'pair', n: 1 }];
  assert.match(D.offerText(s.offer[0], s).name, /^Pair\+$/);
  assert.ok(D.take(s, 0));
  assert.strictEqual(D.honeLv(s, 'pair'), 1);
  s.hone.pair = 2;
  s.at = 2;
  for (const kind of ['fight', 'elite', 'chest']) D._offer(s, kind).forEach((o) => assert.ok(!(o.t === 'hone' && o.id === 'pair')));
  // Big Die / Small Die: Worn Chip (or +5 health once held).
  s.at = 3;
  const bo = D._offer(s, 'boss');
  assert.ok(bo.some((o) => o.t === 'art' && o.id === 'chip') || bo.every((o) => o.t !== 'die'));
  // Camp: hone a hand for gold, Train when you cannot pay.
  s.phase = 'rest'; s.gold = 50;
  const ro = D._restOffer(s);
  assert.ok(ro[0].t === 'rest' && ro.slice(1).some((o) => o.t === 'hone' && o.cost === D.upCost(s)));
  const hk = ro.findIndex((o) => o.t === 'hone'), hid = ro[hk].id;
  s.offer = ro; assert.ok(D.take(s, hk));
  assert.deepStrictEqual([s.gold, D.honeLv(s, hid)], [50 - D.upCost(s), 1]);
  // Magician artifact draws: Felt Glove and Silk Scarf in the Edge's and Lantern's places; Brace / Pebble / Early are duds.
  assert.ok(D.KART_IDS3.includes('glove') && D.KART_IDS3.includes('scarf') && !D.KART_IDS3.includes('edge') && !D.KART_IDS3.includes('lantern'));
  assert.strictEqual(D.KART_IDS3.length, D.ART_IDS3.length);
  // Events: Mossy Shrine hones a hand; the card events are shut.
  const e = D.newRun('R3K-48213');
  e.phase = 'event'; e.ev = { id: 'shrine' };
  assert.strictEqual(D.eventLines(e)[0].say, 'Hone a hand');
  D.eventPick(e, 0);
  assert.strictEqual(Object.keys(e.hone).length, 1);
  for (const id of ['mirror', 'climber', 'echo', 'forge']) { e.phase = 'event'; e.ev = { id }; assert.match(D.eventLines(e)[0].why, /no cards/i, id); }
  // Trail Gifts: no Laden Pack (a die) or Thin Pack (a notch) for the Magician.
  const g = D.newRun('R3K-48213'); g.tree = { gifts: 1 };
  for (let i = 0; i < 40; i++) { g.seed = 100 + i; g.floor = 2; D.giftDraw(g).forEach((id) => assert.ok(id !== 'load' && id !== 'thin')); }
});

test('v1.70.0 pacts: Heavy Wager (and its challenge), Chain Roll and Heavy Dice for the Magician, Paid Rolls', () => {
  const p = M.PACTS.find((x) => x.id === 'p-wager');
  assert.ok(p && M.pactFits(p, 'magician', 'hands') && !M.pactFits(p, 'warrior', 'sword'));
  assert.ok(!M.pactFits(M.PACTS.find((x) => x.id === 'p-bond'), 'magician', 'hands') && !M.pactFits(M.PACTS.find((x) => x.id === 'p-small'), 'magician', 'hands'));
  const s = fight('R3K-48213', null, (r) => { r.pact = { wager: 1 }; delete r.gear[0].dn; });
  assert.strictEqual(s.fight.hrr, D.HAND.rr - 1);
  // Challenge: a Straight, a Flush, a Full House and a Four of a Kind in one fight, level 2 or up.
  for (const v of [[1, 2, 3, 4, 5], [1, 3, 5, 7, 9]]) { setHand(s, v); D.playHand(s); }
  D.endTurn(s);
  for (const v of [[2, 2, 2, 5, 5], [6, 6, 6, 6, 1]]) { setHand(s, v); D.playHand(s); }
  assert.strictEqual(s.ach.hands, 4);
  const a = M.ach('p-wager');
  assert.ok(a.test({ cls: 'magician', level: 2 }, s.ach) && !a.test({ cls: 'magician', level: 1 }, s.ach) && !a.test({ cls: 'magician', level: 3 }, { hands: 3 }));
  const st = M.blank(); st.ach['p-wager'] = 1;
  assert.strictEqual(M.cantBuy(Object.assign(st, { pips: 99, played: { magician: true } }), { won: 3 }, 'p-wager'), '');
  // Chain Roll: a 10 on a hand's first roll: +1 re-roll (2 a turn at most); two 1s cost 1 health.
  const c = D.newRun('R3K-48213'); c.pact = { chain: 2, chainOnes: 2 }; delete c.gear[0].dn;
  D.enter(c, D.choices(c)[0]);
  const f = c.fight, ten = f.dice.some((x) => x.v === 10);
  assert.strictEqual(f.hrr, D.HAND.rr + (ten ? 1 : 0));
  // Heavy Dice: 1 higher (10 stays), 1 re-roll fewer a hand, still 5 dice.
  const h = D.newRun('R3K-48213'); h.pact = { heavy: 1, fewer: 1 }; delete h.gear[0].dn;
  D.enter(h, D.choices(h)[0]);
  assert.deepStrictEqual([h.fight.dice.length, h.fight.hrr, Math.min(...h.fight.dice.map((x) => x.v)) >= 2], [5, D.HAND.rr - 1, true]);
  // Paid Rolls: spare re-rolls cost 1 health; free ones do not.
  const pr = fight('R3K-48213', null, (r) => { r.pact = { rr: 3, rrHurt: 1 }; });
  const hp = pr.hp;
  while (pr.fight.hrr) D.handReroll(pr);
  assert.strictEqual(pr.hp, hp);
  const o = D.handReroll(pr);
  assert.deepStrictEqual([o.spare, o.hurt, pr.hp], [true, 1, hp - 1]);
});

test('v1.70.0 the tree: a 12-box class tab and an 8-box Hands tab; perks reach the hands', () => {
  assert.strictEqual(M.treeNodes('magician').length, 12);
  assert.strictEqual(M.treeNodes('hands').length, 8);
  assert.strictEqual(M.treeCost('magician'), M.treeCost('druid'));
  assert.ok(M.TREES.includes('magician'));
  assert.deepStrictEqual(M.weaponTrees('magician'), ['hands']);
  assert.deepStrictEqual([M.branchName('magician', 'A'), M.branchName('hands', 'B')], ['Hands', 'Evens']);
  const s = D.newRun('R3K-48213');
  M.apply(s, ['k-hp', 'k-wup', 'k-high', 'hands-a1'], null);
  assert.deepStrictEqual([s.maxHp, s.gear[0].dn, s.tree.kHigh, s.wt.oddX], [D.cls('magician').hp + 2, undefined, 1, 1]);
  D.enter(s, D.choices(s)[0]);
  assert.strictEqual(s.fight.hrr, D.HAND.rr, 'Practised Hands: no Hands-');
  // Ember Odds: an odd Pair that burns burns 1 more; a Flush does not.
  const op = D.handEval(s, [7, 7, 2, 4, 10], false, 0);
  assert.ok(op.burn ? op.burn === D.HAND.oddBurn + 1 : op.chill === D.HAND.oddChill);
  assert.strictEqual(D.handEval(s, [1, 3, 5, 7, 9], false, 0).burn, D.HAND.flushBurn);
  // Smoke Puff: Pair and Two Pair block 3 more.
  const sp = D.newRun('R3K-48213'); M.apply(sp, ['k-hp', 'k-guard'], null);
  D.enter(sp, D.choices(sp)[0]);
  assert.strictEqual(D.handEval(sp, [8, 8, 3, 5, 1], false, 1).blk - D.handEval(s, [8, 8, 3, 5, 1], false, 1).blk, 3);
  // Names: none used twice across Pip Climb's boxes, pacts, cards, artifacts and gifts.
  const names = M.NODES.filter((n) => n.name !== 'Catch Breath').map((n) => n.name).concat(Object.keys(D.ARTS).map((k) => D.ARTS[k].name), Object.keys(D.GIFTS).map((k) => D.GIFTS[k].name));
  const mine = ['Warm-Up', 'Sharp Pairs', 'Chip Call', 'Long Runs', 'Full Tables', 'Second Act', 'Top Hat', 'Practised Hands', 'Silk Lining', 'Quick Shuffle', 'Smoke Puff', 'Ember Odds', 'Ash Card', 'Two Fires', 'Bonfire', 'Iron Evens', 'Long Weak', 'Wall of Three', 'Grand Four', 'Heavy Wager', 'Worn Chip', 'Felt Glove', 'Silk Scarf'];
  mine.forEach((n) => assert.strictEqual(names.filter((x) => x === n).length, 1, n));
  mine.forEach((n) => assert.ok(!Object.keys(D.CARDS).some((k) => D.CARDS[k].name === n), n + ' is a card name'));
});

test('v1.70.0 save and load: a hand mid-way (kept, Magic, re-rolls left) and the hones come back; a bad hone is mended', () => {
  const s = fight('R3K-48213', [6, 6, 2, 9, 4], (r) => { r.gear[0] = { id: 'hands', up: true, path: 'B' }; r.hone = { pair: 1 }; });
  D.handKeep(s, 0); D.handKeep(s, 1); D.magic(s, 2, 6); D.handReroll(s);
  const back = D.restore(clone(s));
  assert.ok(back);
  assert.deepStrictEqual([back.fight.dice, back.fight.hrr, back.fight.mag, back.hone, back.fight.hn], [s.fight.dice, s.fight.hrr, 1, { pair: 1 }, 0]);
  assert.deepStrictEqual(D.handNow(back), D.handNow(s));
  const bad = clone(s); bad.hone = 'x';
  assert.deepStrictEqual(D.restore(bad).hone, {});
  // Restart turn brings the same dice back.
  const r = fight('R3K-48213');
  const d0 = r.fight.dice.map((x) => x.v);
  D.handReroll(r); D.playHand(r);
  assert.ok(D.restartTurn(r));
  assert.deepStrictEqual([r.fight.dice.map((x) => x.v), r.fight.hn], [d0, 0]);
});

test('v1.70.0 the bot plays the Magician: seeded (same code, same run), wins some L0 runs', () => {
  const a = bot('RK-00007'), b = bot('RK-00007');
  assert.deepStrictEqual([a.won, a.floor, a.turns, a.score], [b.won, b.floor, b.turns, b.score]);
  let won = 0;
  for (let i = 0; i < 6; i++) if (bot('RK-0000' + i).won) won++;
  assert.ok(won >= 1, 'L0 wins: ' + won);
});
