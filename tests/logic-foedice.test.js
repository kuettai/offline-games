// Pip Climb foe dice (curse dice and summon dice). Run: node --test tests/logic-foedice.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('../tools/dice-sim.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
// A fight in the first room of code against foe, plain and big; fd: [[id, v]]; dice: values.
function fight(code, foe, fd, dice, more) {
  const s = D.newRun(code || 'R3SN-48213');
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.foe = foe || 'rat'; f.step = 0; f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.traits = []; f.add = 0; f.rage = 0;
  f.fdLv = D.rulesLevel(s); f.fd = (fd || []).map(([id, v]) => ({ id, v, c: D.fdCap(s, id) }));
  if (dice) f.dice = dice.map((v) => ({ v, on: -1 }));
  s.hp = s.maxHp = 50;
  return s;
}
const ids = (s) => s.fight.fd.map((o) => o.id + o.v).join(' ');

test('foe dice: 7 curse dice, 6 summon dice (round 2: + Mote) and the Time Bomb; every one has a way in', () => {
  const k = (t) => D.FD_IDS.filter((id) => D.FDICE[id].k === t);
  assert.deepStrictEqual(k('curse'), ['ves', 'frost', 'rust', 'web', 'ooze', 'weight', 'splint']);
  assert.deepStrictEqual(k('summon'), ['leech', 'pup', 'hatch', 'imp', 'bugler', 'mote']);
  assert.deepStrictEqual(k('bomb'), ['bomb']);
  assert.deepStrictEqual(D.FD_IDS.map((id) => D.FDICE[id].name), ['Vesicle', 'Hoarfrost', 'Rust Flake', 'Cobweb', 'Ooze', 'Stone Weight', 'Bone Splinter', 'Leech', 'Skull Pup', 'Hatchling', 'Gravel Imp', 'Goblin Bugler', 'Time Bomb', 'Mote']);
  const from = new Set();
  for (const foe in D.FD_MOVES) for (const i in D.FD_MOVES[foe]) { const m = D.FD_MOVES[foe][i]; from.add(m.id); assert.ok(m.lv >= 2 && D.FOES[foe].moves[i], foe + ' ' + i); }
  D.FD_IDS.filter((id) => id !== 'mote').forEach((id) => assert.ok(from.has(id), id + ' comes from a move'));   // the Mote: Waste Not
  // Health is precious: only Vesicle costs health among the curses.
  assert.ok(k('curse').every((id) => id === 'ves' || !/health/.test(D.FDICE[id].text)));
});

test('foe dice: none at levels 0-1; old codes play exactly as before (bot results pinned from v1.71.0; the Magician from v1.86.1, its hand ladder)', () => {
  for (const code of ['RSN-48213', 'R1SN-48213', 'R1MO-00001', 'R-00001']) {
    const s = D.newRun(code); D.enter(s, D.choices(s)[0]);
    assert.strictEqual(s.fight.fd, undefined, code);
    s.fight.foe = 'witch'; s.fight.step = 1;
    assert.ok(!/Vesicle/.test(D.intentText(s.fight)), code + ': ' + D.intentText(s.fight));
  }
  // v1.86.0 XP (no boss door, steps by XP, the bot's XP routes) moved these on purpose (was 'R-00001:true:3:2690:54', 'RSN-00002:true:3:2620:46', 'R1GT-00005:false:3:2520:187', 'R1K-00007:false:2:1548:35'; v1.86.1 the Magician hand ladder: R1K-00007 was 'R1K-00007:false:2:1368:39').
  // v1.91.1 Swift (half dice on turn 1) moved R1ASN-00003 (was 240:21), R1GT-00005 (83 turns), R1K-00007 (1632:39), R1HO-00008 (19 turns).
  // v1.92.0 foe Weak 30% a hit (and its tuning) moved R-00001 (was 2570:44), RSN-00002 (false:3:1950:35), R1ASN-00003 (35 turns), R1K-00007 (2052:42).
  // v1.93.0 the Bramble Boar (floor 1, level 1+) moved R1GT-00005 (was false:2:816:84).
  // v1.95.0 Shake Off, Slip Free and the Loose Knot in rules 3 offers moved RSN-00002 (was 2410:38), RMO-00004 (2810:51), R1K-00007 (false:3:2496:40).
  // v1.132.0 the weapon pass moved R-00001 (was 2630:47), RSN-00002 (2260:39), R1ASN-00003 (504:37), RMO-00004 (2650:52); the Guardian, Druid and Magician pins stay.
  // v1.132.0 Short Bow -2 moved R1ASN-00003 (was false:1:120:31).
  // v1.161.0 the item balance pass moved R-00001 (was 2620:49), RSN-00002 (2380:38), R1GT-00005 (31 turns).
  // it_84c2660a Nock (the die, this turn) and Spill Shot moved R1ASN-00003 (was false:1:0:29).
  // v1.173.0 map 4 (richer forks, elites x1.2) and Nock half the die moved every pin (was 'R-00001:true:3:2600:48', 'RSN-00002:true:3:2260:39',
  // 'R1ASN-00003:false:1:360:32', 'RMO-00004:true:3:2710:51', 'R1GT-00005:false:1:336:34', 'RHB-00006:false:1:420:34', 'R1K-00007:false:2:1572:33', 'R1HO-00008:false:1:408:20').
  // v1.203.0 Nock the die, up to 4 (the user) moved R1ASN-00003 (was false:1:120:25).
  const pin = ['R-00001:true:3:2740:50', 'RSN-00002:true:3:2610:38', 'R1ASN-00003:false:1:384:23', 'RMO-00004:true:3:2340:47', 'R1GT-00005:false:3:2640:143', 'RHB-00006:false:1:180:10', 'R1K-00007:false:1:576:17', 'R1HO-00008:false:1:432:18'];
  pin.forEach((p) => { const c = p.split(':')[0], r = bot(c); assert.strictEqual([c, r.won, r.floor, r.score, r.turns].join(':'), p); });
  // The Lancet is in level 2+ draws only.
  for (let i = 0; i < 300; i++) {
    const s = D.newRun('R1SN-' + String(i).padStart(5, '0')); s.at = 3;
    assert.ok(!D._offer(s, 'chest').some((o) => o.id === 'lancet'));
  }
});

test('foe dice: only the new foes bring them; the old 15 foes and 3 bosses are as before; new foes come in from level 2', () => {
  const OLD = D.FLOOR_FOES.flat().concat(D.BOSSES);
  OLD.forEach((id) => assert.ok(!D.FD_MOVES[id], id + ' brings no foe die'));
  assert.deepStrictEqual(D.FOES.witch.moves[2], { k: 'heal', n: 7, name: 'Brew' });
  assert.match(D.TRAITS.help.text, /6 block once/);
  // Every new foe is in D.NEW_FOES once, with a portrait-ready id, moves and a level.
  const all = [].concat(...['fight', 'elite', 'boss'].map((k) => [1, 2, 3].flatMap((f) => D.NEW_FOES[k][f])));
  assert.strictEqual(all.length, 14); assert.strictEqual(new Set(all).size, 14);
  all.forEach((id) => { assert.ok(D.FOES[id].hp > 0 && D.FD_MOVES[id] && D.NEW_LV[id] >= 2, id); assert.ok(!OLD.includes(id)); });
  [1, 2, 3].forEach((f) => { assert.ok(D.FOES[D.NEW_FOES.boss[f][0]].boss); D.NEW_FOES.elite[f].forEach((id) => assert.ok(D.FOES[id].elite)); });
  // Maps: levels 0-1 never; level 2 fights and elites (by their level), bosses from level 3; same code, same foes.
  const seen = {};
  for (let seed = 0; seed < 300; seed++) for (let f = 1; f <= 3; f++) for (const lv of [0, 1, 2, 3, 4]) {
    const m = D.floorMap(seed, f, lv);
    assert.deepStrictEqual(m, D.floorMap(seed, f, lv));
    m.foes.forEach((id, n) => {
      if (!id || !D.NEW_LV[id]) return;
      assert.ok(lv >= D.NEW_LV[id], id + ' at ' + lv);
      assert.ok(n > 0, 'never the start room');
      const t = m.types[n];
      assert.ok(t === 'boss' ? D.NEW_FOES.boss[f].includes(id) : t === 'elite' ? D.NEW_FOES.elite[f].includes(id) || D.NEW_FOES.fight[f].includes(id) : D.NEW_FOES.fight[f].includes(id), id + ' in a ' + t);
      seen[id] = 1;
    });
    if (lv < 2) assert.ok(m.foes.every((id) => !id || !D.NEW_LV[id]));
  }
  assert.strictEqual(Object.keys(seen).length, 14, 'every new foe shows: ' + Object.keys(seen));
  // Rooms the new foes do not take keep their foe (level 2 vs the same map's foes drawn before).
  const a = D.floorMap(7, 2, 2), b = D.floorMap(7, 2, 1);
  a.foes.forEach((id, n) => { if (!D.NEW_LV[id] && !D.B3_LV[id] && !D.B3_LV[b.foes[n]]) assert.strictEqual(id, b.foes[n]); });   // v1.93.0: and the new bosses
  // The intent names the foe die; Revive and Fester read in the preview.
  const s = fight('R3SN-48213', 'moth');
  assert.strictEqual(D.intentText(s.fight), 'Dust 8 + Vesicle');
  s.fight.foe = 'hag'; s.fight.step = 1; assert.strictEqual(D.intentText(s.fight), 'Bog Call: Leech');
  s.fight.foe = 'matron'; s.fight.step = 2; assert.strictEqual(D.intentText(s.fight), 'Fester: your curse dice +1');
  s.fight.step = 3; assert.strictEqual(D.intentText(s.fight), 'Revive 4 (nothing to bring back)');
});

test('foe dice: Revive brings back the last summon you cleared, once, at its starting number, with a small hit or guard; 3 at most', () => {
  const s = fight('R3SN-48213', 'caller', [['pup', 2]], [6]); s.fight.fd[0].v0 = 2; s.fight.step = 2; s.fight.dodge = true;
  D.fdHit(s, 0, 0);
  assert.strictEqual(D.intentText(s.fight), 'Revive: Guard 4 + back: Skull Pup');
  const ev = D.endTurn(s);
  assert.ok(ev.some((e) => e.k === 'fdrevive')); assert.strictEqual(s.fight.fd[0].id, 'pup'); assert.strictEqual(s.fight.fd[0].v, 2); assert.ok(s.fight.block >= 4);
  // A revived one, cleared again, stays gone.
  s.fight.dice = [{ v: 6, on: -1 }]; D.fdHit(s, 0, 0); assert.strictEqual(s.fight.fdGone.length, 0);
  // Full row: nothing comes back, it waits.
  const t = fight('R3SN-48213', 'caller', [['ves', 2], ['ves', 2], ['ves', 2]]); t.fight.fdGone = [{ id: 'pup', v: 3 }]; t.fight.step = 2; t.fight.stun = false; t.fight.dodge = true;
  const e2 = D.endTurn(t); assert.ok(e2.some((e) => e.k === 'fdfull')); assert.strictEqual(t.fight.fdGone.length, 1);
  // Fester: each curse die +1, not summons, never past its top.
  const u = fight('R3SN-48213', 'matron', [['ves', 4], ['web', 2], ['leech', 1]]); u.fight.step = 2; u.fight.dodge = true;
  D.endTurn(u); assert.strictEqual(ids(u).split(' ').slice(0, 3).join(' '), 'ves4 web3 leech1');
});

test('foe dice: clear and chip for every foe die (die >= its number: gone; lower: it drops; Stone Weight needs 2 dice; Bone Splinter any die)', () => {
  D.FD_IDS.filter((id) => id !== 'bomb').forEach((id) => {   // the Time Bomb: an exact die only (logic-foedice2)
    const s = fight('R3SN-48213', 'rat', [[id, 3]], [2, 3, 6]);
    let r = D.fdHit(s, 0, 0);
    assert.ok(r.ok, id);
    if (id === 'splint') { assert.strictEqual(s.fight.fd.length, 0, id); assert.strictEqual(s.fight.splint, 1); return; }
    assert.strictEqual(ids(s), id + '1', id + ' chipped to 1');
    assert.strictEqual(s.fight.dice[0].on, D.FDON);
    assert.ok(D.cantFd(s, 0, 0), 'a used die');
    r = D.fdHit(s, 1, 0);
    assert.strictEqual(s.fight.fd.length, 0, id + ' gone');
    assert.strictEqual(r.ev[0].k, 'fdclear');
  });
  // Stone Weight: one die never clears it, even a big one.
  const w = fight('R3SN-48213', 'rat', [['weight', 5]], [6, 1]);
  D.fdHit(w, 0, 0); assert.strictEqual(ids(w), 'weight1');
  D.fdHit(w, 1, 0); assert.strictEqual(w.fight.fd.length, 0);
  // They never re-roll: a re-roll leaves them as they are.
  const rr = fight('R3SN-48213', 'rat', [['ves', 3]], [1, 1]); rr.fight.rrLeft = 1;
  D.reroll(rr, [0, 1]); assert.strictEqual(ids(rr), 'ves3');
});

test('foe dice: what each does while it stays (ticks)', () => {
  // Vesicle: -1 health at the end of your turn, before the foe moves.
  let s = fight('R3SN-48213', 'rat', [['ves', 2], ['ves', 1]]); s.fight.step = 1; s.fight.dodge = true;
  let hp = s.hp, ev = D.endTurn(s);
  assert.strictEqual(s.hp, hp - 2); assert.ok(ev.findIndex((e) => e.k === 'fdtick') < ev.findIndex((e) => e.k === 'dodged'));
  // Hoarfrost: the highest die -1 at the roll; clearing it gives the 1 back.
  s = fight('R3SN-48213', 'rat', [['frost', 6]]); s.fight.fixed = null; s.fight.dodge = true; D.endTurn(s);
  const top = s.fight.dice.reduce((a, x, i) => (x.frost ? i : a), -1);
  assert.ok(top >= 0); const v0 = s.fight.dice[top].v;
  const other = s.fight.dice.findIndex((x, i) => i !== top);
  s.fight.dice[other].v = 6; D.fdHit(s, other, 0);
  assert.strictEqual(s.fight.dice[top].v, v0 + 1);
  // Rust Flake: block -2 a turn from all cards together.
  s = fight('R3SN-48213', 'rat', [['rust', 6]], [3, 3]); s.gear = [{ id: 'shield', up: false }, { id: 'shield', up: true }];
  D.place(s, 0, 0); assert.strictEqual(s.fight.pBlock, 1);
  D.place(s, 1, 1); assert.strictEqual(s.fight.pBlock, 4, 'the 2nd card blocks in full');
  // Ooze: cards block 1 less; it splits at the end of the turn (3 -> 2 + 2), 3 at most.
  s = fight('R3SN-48213', 'rat', [['ooze', 3]], [3]); s.gear = [{ id: 'shield', up: false }];
  D.place(s, 0, 0); assert.strictEqual(s.fight.pBlock, 2);
  s.fight.dodge = true; D.endTurn(s); assert.strictEqual(ids(s), 'ooze2 ooze2');
  s.fight.dodge = true; D.endTurn(s); assert.strictEqual(ids(s), 'ooze1 ooze2 ooze1');
  // Stone Weight: your hits deal 1 less.
  s = fight('R3SN-48213', 'rat', [['weight', 8]], [5]); s.gear = [{ id: 'sword', up: false }];
  D.place(s, 0, 0); assert.strictEqual(s.fight.hp, 200 - 4);
  // Cobweb: 1 die fewer; Bone Splinter: a frozen card each turn, and 1 die fewer after it is cleared.
  s = fight('R3SN-48213', 'rat', [['web', 6]]); const n0 = s.fight.dice.length; s.fight.dodge = true; D.endTurn(s);
  assert.strictEqual(s.fight.dice.length, n0 - 1);
  s = fight('R3SN-48213', 'rat', [['splint', 6]], [1]); s.gear.push({ id: 'shield', up: false }); D.fdHit(s, 0, 0); s.fight.fd = [{ id: 'splint', v: 2, c: 6 }];
  s.fight.dodge = true; D.endTurn(s);
  assert.strictEqual(s.fight.dice.length, n0 - 1); assert.ok(s.fight.frozen >= 0, 'a card is frozen');
  // Leech heals the foe its number; Gravel Imp guard +2; Hatchling hits 1 (block soaks).
  s = fight('R3SN-48213', 'rat', [['leech', 3], ['imp', 2], ['hatch', 1]]); s.fight.hp = 100; s.fight.step = 1; s.fight.stun = true; s.fight.pBlock = 0;
  hp = s.hp; D.endTurn(s);
  assert.deepStrictEqual([s.fight.hp, s.fight.block, s.hp], [103, D.FDT.imp, hp - 1]);
  s.fight.pBlock = 1; s.fight.stun = true; hp = s.hp; s.fight.hp = 100; D.endTurn(s); assert.strictEqual(s.hp, hp, 'block soaks the Hatchling');
  // Skull Pup: +1 a turn; at 6 it bites 3 and goes back to 1.
  s = fight('R3SN-48213', 'rat', [['pup', 5]]); s.fight.stun = true; hp = s.hp; D.endTurn(s);
  assert.deepStrictEqual([ids(s), s.hp], ['pup1', hp - D.FDT.pup]);
  s.fight.stun = true; D.endTurn(s); assert.strictEqual(ids(s), 'pup2');
  // Goblin Bugler: calls a summon of its floor.
  s = fight('R3SN-48213', 'rat', [['bugler', 2]]); s.fight.stun = true; D.endTurn(s);
  assert.strictEqual(s.fight.fd.length, 2); assert.strictEqual(s.fight.fd[1].id, 'hatch');
});

test('foe dice: 3 at most (a 4th: +1 on the lowest, never past its top); all gone when the fight ends; the L5 boss gets up without summons', () => {
  const s = fight('R3SN-48213', 'rat', [['ves', 4], ['frost', 2], ['rust', 3]]);
  const ev = [];
  D.addFd(s, s.fight, 'web', ev);
  assert.strictEqual(ids(s), 'ves4 frost3 rust3'); assert.strictEqual(ev[0].k, 'fdup');
  s.fight.fd.forEach((o) => { o.v = o.c; }); D.addFd(s, s.fight, 'web', ev);
  assert.strictEqual(ev[1].k, 'fdfull');
  // A win: the next fight starts clean.
  s.gear = [{ id: 'sword', up: false }]; s.fight.dice = [{ v: 6, on: -1 }]; s.fight.hp = 1; D.place(s, 0, 0);
  assert.notStrictEqual(s.phase, 'fight');
  // Level 5 boss: summons go when it gets up, curses stay.
  const b = fight('R5SN-48213', 'king', [['pup', 2], ['ves', 2]], [6]); b.fight.hp = 1; b.gear = [{ id: 'sword', up: false }];
  const f = b.fight; b.at = D.mapOf(b).boss; D.place(b, 0, 0);
  assert.ok(f.phase2); assert.strictEqual(ids(b), 'ves2');
});

test('foe dice: scaled to your dice (the Mage d4, the Magician d10), seeded on their own stream', () => {
  const caps = (code) => { const s = D.newRun(code); return ['ves', 'web', 'weight'].map((id) => D.fdCap(s, id)).join(); };
  assert.deepStrictEqual([caps('R3SN-00001'), caps('R3MO-00001'), caps('R3K-00001')], ['4,6,8', '3,4,6', '7,10,14']);
  for (const code of ['R3SN-00001', 'R3MO-00002', 'R3K-00003']) {
    for (let i = 0; i < 40; i++) {
      const s = fight(code, 'rat'); s.at = i; const ev = [];
      D.addFd(s, s.fight, 'web', ev);
      const o = s.fight.fd[0]; assert.ok(o.v >= 1 && o.v <= o.c, code + ' ' + o.v);
      const t = fight(code, 'rat'); t.at = i; D.addFd(t, t.fight, 'web', []); assert.strictEqual(t.fight.fd[0].v, o.v, 'same code, same number');
    }
  }
  assert.strictEqual(D.pupAt(D.newRun('R3MO-00001')), 4); assert.strictEqual(D.pupAt(D.newRun('R3K-00001')), 10);
});

test('v1.82.0 foe dice: the Magician marks one zone to clear (top die; Stone Weight: top two; Bone Splinter: any, a lock next turn); it plays at half', () => {
  const z = (s, vals) => { s.fight.dice = vals.map((v, i) => ({ v, on: -1, z: i < 5 ? 'A' : 'B' })); s.fight.hn = 0; s.fight.kt = null; s.fight.ktj = -1; };
  const s = fight('R3K-48213', 'rat', [['rust', 6]]); z(s, [9, 2, 3, 5, 1, 4, 4, 6, 6, 8]);
  assert.match(D.cantFd(s, 0, 0), /zone/, 'no die goes on a foe die');
  const full = D.zoneNow(s, 'A');
  assert.ok(D.kTrade(s, 'A', 0));
  const half = D.zoneNow(s, 'A');
  assert.ok(half.half && half.hit === Math.floor(full.hit * D.HAND.trade) && half.blk === Math.floor(full.blk * D.HAND.trade), 'half, round down');
  assert.deepStrictEqual(D.tradeVal(s, 'A', 0), { n: 9, clear: true, lancet: 0 });
  const r = D.playHand(s);
  assert.ok(r.ok && r.hands[0].half && !r.hands[1].half); assert.strictEqual(s.fight.fd.length, 0); assert.strictEqual(s.fight.kt, null);
  assert.ok(r.ev.findIndex((e) => e.k === 'fdclear') < r.ev.findIndex((e) => e.k === 'hand'), 'the clear comes first');
  // Too low: it chips by the top die. Only one zone a turn: marking B moves the mark.
  const c = fight('R3K-48213', 'rat', [['web', 9]]); z(c, [5, 2, 3, 4, 1, 4, 4, 6, 6, 8]);
  D.kTrade(c, 'A', 0); D.kTrade(c, 'B', 0); assert.strictEqual(c.fight.kt, 'B');
  D.kTrade(c, 'A', 0); D.playHand(c); assert.strictEqual(ids(c), 'web4');
  // Stone Weight: the zone's top two dice added, one go. Bone Splinter: any die clears it; one die is locked next turn.
  const w = fight('R3K-48213', 'rat', [['weight', 12]]); z(w, [7, 6, 1, 1, 1, 2, 2, 2, 2, 2]);
  assert.deepStrictEqual(D.tradeVal(w, 'A', 0), { n: 13, clear: true, lancet: 0 });
  const b = fight('R3K-48213', 'rat', [['splint', 6]]); z(b, [1, 2, 3, 4, 5, 4, 4, 6, 6, 8]);
  D.kTrade(b, 'A', 0); D.playHand(b); assert.strictEqual(b.fight.fd.length, 0);
  D.endTurn(b); assert.strictEqual(b.fight.dice.length, 10); assert.deepStrictEqual(b.fight.dice.filter((x) => x.lock).map((x) => x.lock), ['splint']);
  // Lancet: +2 on the check, once a turn. No mark: nothing is cleared. No foe die: no mark.
  const l = fight('R3K-48213', 'rat', [['web', 8]]); l.arts.push('lancet'); z(l, [6, 2, 3, 4, 1, 4, 4, 6, 6, 8]);
  assert.deepStrictEqual(D.tradeVal(l, 'A', 0), { n: 8, clear: true, lancet: 2 });
  const n = fight('R3K-48213', 'rat', [['web', 2]]); z(n, [6, 2, 3, 4, 1, 4, 4, 6, 6, 8]); D.playHand(n); assert.strictEqual(n.fight.fd.length, 1);
  const e = fight('R3K-48213', 'rat', []); z(e, [6, 2, 3, 4, 1, 4, 4, 6, 6, 8]); assert.match(D.cantTrade(e, 'A', 0), /No foe die/);
  // A Time Bomb: only a die of exactly its number in the zone clears it; else it stays as it is.
  const tb = fight('R3K-48213', 'rat', []); tb.fight.fd = [{ id: 'bomb', v: 3, c: 4, t: 3 }]; z(tb, [9, 9, 9, 9, 9, 3, 4, 6, 6, 8]);
  assert.deepStrictEqual([D.tradeVal(tb, 'A', 0).clear, D.tradeVal(tb, 'B', 0).clear], [false, true]);
  D.kTrade(tb, 'A', 0); assert.ok(D.playHand(tb).ev.some((e) => e.k === 'fdmiss')); assert.strictEqual(ids(tb), 'bomb3');
  D.endTurn(tb); z(tb, [1, 2, 3, 4, 5, 7, 7, 7, 7, 8]); D.kTrade(tb, 'A', 0); D.playHand(tb); assert.strictEqual(tb.fight.fd.length, 0);
  // The Sentry Die (Sentry Oath) still drops on a foe die for the Magician.
  const sd = fight('R3K-48213', 'rat', [['web', 3]]); sd.fight.sd = { v: 4, on: -1 };
  assert.strictEqual(D.cantFd(sd, D.SD, 0), ''); assert.ok(D.fdHit(sd, D.SD, 0).ok); assert.strictEqual(sd.fight.fd.length, 0);
});

test('foe dice counters: Lancet (+2 once a turn), Clean Hands (1 lower), Catch Knot (the first curse die), Bitter Crown', () => {
  let s = fight('R3SN-48213', 'rat', [['ves', 3], ['ves', 3]], [1, 1]); s.arts.push('lancet');
  D.fdHit(s, 0, 0); assert.strictEqual(ids(s), 'ves3', 'the 1 counts 3: gone');
  D.fdHit(s, 1, 0); assert.strictEqual(ids(s), 'ves2', 'once a turn');
  assert.strictEqual(D.ARTS.lancet.name, 'Lancet');
  // Clean Hands: the same draw, 1 lower (1 at least).
  const a = fight('R3SN-48213', 'rat'), b = fight('R3SN-48213', 'rat', null, null, (r) => M.apply(r, ['clean'], null));
  for (let i = 0; i < 20; i++) { a.at = b.at = i; a.fight.fd = []; b.fight.fd = []; D.addFd(a, a.fight, 'imp', []); D.addFd(b, b.fight, 'imp', []); assert.strictEqual(b.fight.fd[0].v, Math.max(1, a.fight.fd[0].v - 1)); }
  // ... the first curse die of a fight does not come; a clear blocks 3.
  const c = fight('R3SN-48213', 'rat', null, [6], (r) => M.apply(r, ['clean', 'clean2', 'clean3'], null)); const cev = [];   // v1.85.0: Clean Hands, Curse Ward, Clear Guard
  D.addFd(c, c.fight, 'ves', cev); D.addFd(c, c.fight, 'ves', cev);
  assert.deepStrictEqual([cev[0].k, cev[0].by, c.fight.fd.length], ['fdstop', 'clean', 1]);
  const pb = c.fight.pBlock; D.fdHit(c, 0, 0); assert.strictEqual(c.fight.pBlock, pb + 3);
  assert.strictEqual(M.node('clean').tree, 'common');
  // Catch Knot: the first curse die, not summons; Bitter Crown lets a boss's past.
  s = fight('R3SN-48213', 'rat'); s.arts.push('knot');
  const ev = []; D.addFd(s, s.fight, 'hatch', ev); D.addFd(s, s.fight, 'ves', ev); D.addFd(s, s.fight, 'ves', ev);
  assert.strictEqual(ids(s).replace(/\d/g, ''), 'hatch ves'); assert.strictEqual(ev[1].k, 'fdstop');
  s = fight('R3SN-48213', 'king'); s.arts.push('knot'); s.fight.crown = true; D.addFd(s, s.fight, 'splint', []);
  assert.strictEqual(s.fight.fd.length, 1);
});

test('foe dice: the Foe Dice threat (level 5, 2 points): a curse die of the floor from the start; summons 1 higher', () => {
  assert.strictEqual(M.threat('fdice').pts, 2);
  const s = D.newRun('R5SN-48213'); M.apply(s, [], { fdice: 1 }); D.enter(s, D.choices(s)[0]);
  assert.strictEqual(s.fight.fd.length, 1); assert.ok(D.FD_FLOOR[1].includes(s.fight.fd[0].id));
  const t = D.newRun('R5SN-48213'); D.enter(t, D.choices(t)[0]); assert.strictEqual(t.fight.fd.length, 0);
  const a = fight('R5SN-48213', 'rat'), b = fight('R5SN-48213', 'rat', null, null, (r) => M.apply(r, [], { fdice: 1 }));
  a.fight.fd = []; b.fight.fd = []; a.fight.fdN = b.fight.fdN = 0; D.addFd(a, a.fight, 'leech', []); D.addFd(b, b.fight, 'leech', []);
  assert.strictEqual(b.fight.fd[0].v, Math.min(4, a.fight.fd[0].v + 1));
});

test('foe dice: save and load mid-fight (JSON) plays on the same; a restart of the turn brings them back', () => {
  const s = fight('R3SN-48213', 'witch', [['ves', 3], ['leech', 2]]); s.fight.step = 1;
  const t = clone(s);
  D.endTurn(s); D.endTurn(t);
  assert.deepStrictEqual(t.fight.fd, s.fight.fd); assert.strictEqual(t.hp, s.hp);
  s.snapTurn = null;
  const u = fight('R4SN-00009', 'rat', [['web', 4]]); D.endTurn(u); const snapFd = clone(u.fight.fd);
  D.fdHit(u, 0, 0); assert.ok(!D.cantRestart(u, 'turn')); D.restartTurn(u); assert.deepStrictEqual(u.fight.fd, snapFd);
});

test('foe dice: the bot clears them (level 4 runs)', () => {
  let n = 0;
  const o = D.fdHit; D.fdHit = function (s, d, j) { if (!s.botClone) n++; return o(s, d, j); };
  try { for (let i = 0; i < 3; i++) bot('R4SN-' + String(i).padStart(5, '0')); } finally { D.fdHit = o; }
  assert.ok(n > 0, 'fdHit calls: ' + n);
});
