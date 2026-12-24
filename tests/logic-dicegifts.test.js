// Pip Climb v1.63.0 Trail Gifts (D.GIFTS, the Trail Luck box). Run: node --test tests/logic-dicegifts.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot, pickGift } = require('../tools/dice-sim.js');

const code = (w, i) => 'R2' + w + '-' + String(i).padStart(5, '0');   // v1.89.0: level 2 (was 3; level 3 now has no re-rolls, 2 elites and bosses that get up)
// A run with the Trail Luck box (or none), walked to the next floor's start: past its boss (an empty reward).
function run(c, own) { const s = D.newRun(c); s.mapV = 3; return M.apply(s, own == null ? ['trail'] : own); }   // v1.173.0: map 3, the rooms these pins were made on (map 4: logic-mapforks)
function nextFloor(s) {
  s.at = D.mapOf(s).boss; s.path[s.floor - 1].push(s.at); s.phase = 'reward'; s.offer = [];
  assert.ok(D.take(s, -1));
  return s;
}
// A run at the gift pick of floor 2 that takes gift id (the offer is set to hold it).
function withGift(c, id, own) {
  const s = nextFloor(run(c, own));
  assert.equal(s.phase, 'gift');
  s.giftOffer = [id];
  assert.ok(D.takeGift(s, 0));
  return s;
}

test('v1.63.0 Trail Luck: a Common box; without it no gift pick ever (empty tree plays as before)', () => {
  const n = M.node('trail');
  assert.equal(n.tree, 'common'); assert.equal(n.cost, 25); assert.deepEqual(n.req, []); assert.equal(n.fx.gifts, 1);
  const s = nextFloor(run(code('SN', 1), []));
  assert.equal(s.phase, 'map'); assert.equal(s.giftOffer, undefined);
  assert.deepEqual(D.newRun(code('SN', 1)).gifts, []);
  for (let i = 0; i < 6; i++) assert.deepEqual(bot(code('SN', i)).s.gifts, [], 'the bot with no tree sees none');
  const f = run(code('SN', 1)); assert.equal(D.giftDraw(f).length, 0, 'floor 1: none');
  const t = nextFloor(run(code('SN', 1))); assert.equal(t.phase, 'gift'); assert.equal(t.giftOffer.length, 3);
  nextFloor(Object.assign(t, { phase: 'map' })); assert.equal(t.floor, 3); assert.equal(t.phase, 'gift', 'floor 3 too');
});

test('v1.63.0 gift draw: 1 safe, 1 strong, 1 safe or odd; no repeats, none held, seeded, pact keys, floors', () => {
  const kinds = {};
  for (let i = 0; i < 300; i++) {
    const s = nextFloor(run(code('ASN', i)));
    const o = s.giftOffer, k = o.map((id) => D.GIFTS[id].kind);
    assert.equal(o.length, 3);
    assert.equal(k[0], 'safe'); assert.equal(k[1], 'strong'); assert.ok(k[2] === 'safe' || k[2] === 'odd');
    assert.equal(new Set(o).size, 3);
    assert.deepEqual(D.giftDraw(s), o, 'seeded: the same again');
    o.forEach((id) => { kinds[id] = 1; });
    // floor 3: never what you hold, never Slow Bloom
    D.takeGift(s, 2);
    const t = nextFloor(s);
    assert.ok(t.giftOffer.indexOf(s.gifts[0]) < 0, 'held: not offered');
    assert.ok(t.giftOffer.indexOf('bloom') < 0, 'Slow Bloom: floor 2 only');
  }
  assert.deepEqual(Object.keys(kinds).sort(), D.GIFT_IDS.slice().sort(), 'every gift shows up');
  // a held pact with the same key: Glass Heart (hit) - Sharp Mood, Paid Rolls (rr) - Spare Throw, Small Change (small) - Laden Pack
  for (const [p, id, w] of [['p-glass', 'edge', 'SN'], ['p-paid', 'steady', 'SN'], ['p-small', 'load', 'SN']]) {
    for (let i = 0; i < 120; i++) assert.ok(nextFloor(run(code(w, i), ['trail', p])).giftOffer.indexOf(id) < 0, p + ' blocks ' + id);
  }
});

test('v1.63.0 the safe gifts: Thick Shawl, Spare Pouch, Key Pair, Spare Throw (level 3, was 5: turn 1 +1 die)', () => {
  const base = nextFloor(run(code('SN', 3)));
  const c = withGift(code('SN', 3), 'cloak'); assert.equal(c.maxHp, base.maxHp + 5); assert.equal(c.gifts[0], 'cloak');
  const p = withGift(code('SN', 3), 'pouch'); assert.equal(D.herbLeft(p), D.HERB.uses + 1); assert.equal(D.herbMax(p), D.HERB.uses + 1, 'each floor');
  const k = withGift(code('SN', 3), 'keys'); assert.equal(k.keys, base.keys + 2);
  const r = withGift(code('SN', 3), 'steady'); D.enter(r, 0); assert.equal(r.fight.rrLeft, base.rerolls + 1);
  const n5 = nextFloor(run('R3SN-00003')); n5.phase = 'map'; D.enter(n5, 0);
  const s5 = withGift('R3SN-00003', 'steady'); D.enter(s5, 0);
  assert.equal(s5.fight.rrLeft, 0, 'level 3: no re-roll'); assert.equal(s5.fight.dice.length, n5.fight.dice.length + 1, 'level 3: turn 1 one more die');
  assert.ok(/Turn 1/.test(D.giftUp(s5, 'steady')));
});

test('v1.63.0 the strong gifts: Sharp Mood, Laden Pack, Grim Purse, Bold Detour', () => {
  const base = nextFloor(run(code('SN', 4))); base.phase = 'map';
  const e = withGift(code('SN', 4), 'edge'); assert.equal(e.maxHp, base.maxHp - 8); D.enter(e, 0); assert.equal(e.fight.glass, 1, 'every hit +1');
  const l = withGift(code('SN', 4), 'load'); assert.equal(l.dice, base.dice + 1);
  D.enter(base, 0); D.enter(l, 0); assert.equal(l.fight.max, Math.ceil(base.fight.max * 1.1 - 1e-9), 'foes +10% health');
  const b = withGift(code('SN', 4), 'blood');
  const bc = nextFloor(run(code('SN', 4))); bc.phase = 'map';
  // camp sleep: half (round down); gold: double
  b.hp = 1; bc.hp = 1;
  const rb = D.mapOf(b).types.indexOf('rest');
  const kb = (s) => { s.phase = 'map'; s.at = D.prev(D.mapOf(s), rb)[0]; s.cleared[s.floor - 1] = [0, 1, 2, 3, 4, 5, 6, 7]; assert.ok(D.enter(s, rb)); return s.offer[0].n; };
  assert.equal(kb(b), Math.floor(kb(bc) / 2), 'camp sleep half');
  const g = withGift(code('SN', 4), 'blood'), g0 = nextFloor(run(code('SN', 4))); g0.phase = 'map';
  for (const s of [g, g0]) { D.enter(s, 0); s.fight.hp = 0; D.endTurn(s); }
  assert.equal(g.won.gold, g0.won.gold * 2, 'double gold');
  // Bold Detour: one more elite on this floor only (its own draw; the other rooms stay), elites hit +1, an artifact each
  const h = withGift(code('SN', 5), 'road'), h0 = nextFloor(run(code('SN', 5)));
  const mh = D.mapOf(h), m0 = D.mapOf(h0);
  const el = (m) => m.types.filter((t) => t === 'elite').length;
  assert.equal(el(mh), el(m0) + 1);
  assert.equal(mh.types.filter((t, i) => t !== m0.types[i]).length, 1, 'one room changed');
  assert.deepEqual(mh.foes, m0.foes, 'same foes');
  const ne = mh.types.findIndex((t, i) => t === 'elite' && m0.types[i] === 'fight');
  assert.ok(mh.keys[ne], 'carries a key');
  nextFloor(Object.assign(h, { phase: 'map' })); h.phase = 'map';
  const h3 = nextFloor(Object.assign(nextFloor(run(code('SN', 5))), { phase: 'map' })); h3.phase = 'map';
  assert.equal(el(D.mapOf(h)), el(D.mapOf(h3)), 'floor 3: as before');
  const a = withGift(code('SN', 6), 'road'), a0 = nextFloor(run(code('SN', 6))); a0.phase = 'map';
  const ei = D.mapOf(a).types.indexOf('elite');
  for (const s of [a, a0]) { s.at = D.prev(D.mapOf(s), ei)[0]; s.cleared[s.floor - 1] = [0, 1, 2]; }
  const enterAt = (s) => { s.phase = 'map'; s.path[s.floor - 1].push(s.at); assert.ok(D.enter(s, ei)); };
  enterAt(a); enterAt(a0);
  {
    assert.equal(a.fight.add, a0.fight.add + 1, 'elites hit +1');
    const n = a.arts.length; a.fight.hp = 1; a.fight.burn = 1; a.fight.block = 0; D.endTurn(a);   // v1.64.0: a burn tick wins (hp 0 alone never ends a fight)
    assert.equal(a.arts.length, n + 1, 'an artifact'); assert.equal(a.won.art, a.arts[a.arts.length - 1]);
  }
});

test('v1.63.0 the odd gifts: Flip Coin, Slow Bloom, Fog Path', () => {
  // Flip Coin: once a turn, 7 minus the die (a d4: 5 minus)
  const f = withGift(code('SN', 7), 'flip'); D.enter(f, 0);
  const d = 0, v = f.fight.dice[d].v;
  { assert.ok(D.flip(f, d)); assert.equal(f.fight.dice[d].v, 7 - v); }
  assert.ok(/used this turn/.test(D.cantFlip(f, (d + 1) % f.fight.dice.length)));
  // v1.69.0: then it rests 1 turn (back the turn after)
  { const t0 = f.fight.turn; f.fight.turn = t0 + 1; assert.ok(/rests this turn/.test(D.cantFlip(f, 0))); assert.equal(D.flip(f, 0), false);
    f.fight.turn = t0 + 2; const y = f.fight.dice.findIndex((z, i) => !D.cantFlip(f, i)); assert.ok(y >= 0 && D.flip(f, y), 'back 2 turns after'); f.fight.turn = t0; }
  const m = withGift('RMO-00007', 'flip'); D.enter(m, 0);
  const x = m.fight.dice[0]; const was = x.v;
  if (was * 2 !== 5) { D.flip(m, 0); assert.equal(x.v, 5 - was, 'a d4: 5 minus it'); }
  assert.ok(/no Flip Coin/.test(D.cantFlip(Object.assign(nextFloor(run(code('SN', 7))), { phase: 'fight', fight: f.fight }), 0)));
  // Slow Bloom: one step down now, the next boss 2 more steps
  const b = nextFloor(run(code('SN', 8)));
  delete b.gear[0].dn;   // as after the floor 1 boss: plain
  assert.equal(D.card(b.gear[0]).name, 'Sword');
  b.giftOffer = ['bloom']; D.takeGift(b, 0);
  assert.equal(D.card(b.gear[0]).name, 'Sword-', 'one step down');
  b.at = D.mapOf(b).boss; b.cleared[1] = [0, 1, 2]; b.phase = 'map'; b.xp = D.XP_AT[b.xpN] - D.XP.boss;   // v1.86.0: the boss's XP makes a step too
  b.phase = 'fight'; D.enter(Object.assign(b, { phase: 'map', at: D.prev(D.mapOf(b), D.mapOf(b).boss)[0] }), D.mapOf(b).boss);
  assert.equal(b.phase, 'fight');
  { b.fight.hp = 0; D.endTurn(b); assert.equal(D.card(b.gear[0]).name, 'Sword++', '- -> plain -> + -> ++'); assert.equal(b.bloom, 0); }
  const dn = nextFloor(run(code('SN', 8), [])); delete dn.gear[0].dn; dn.gear[0].up = 2; dn.gifts = []; dn.phase = 'gift'; dn.giftOffer = ['bloom']; D.takeGift(dn, 0);
  assert.equal(dn.gear[0].up, true, '++ -> +');
  const mm = nextFloor(run(code('SN', 8), [])); mm.gear[0].dn = true; mm.phase = 'gift'; mm.giftOffer = ['bloom']; D.takeGift(mm, 0);
  assert.ok(mm.gear[0].dn && !mm.gear[0].up, '- stays -');
  // Fog Path: +1 key, the first chest is free, rooms hidden until next to you (not the boss)
  let gi = 9;
  while (D.mapOf(nextFloor(run(code('SN', gi)))).types.indexOf('chest') < 0) gi++;
  const g0 = nextFloor(run(code('SN', gi))), g = withGift(code('SN', gi), 'fog');
  assert.equal(g.keys, g0.keys + 1);
  const mp = D.mapOf(g);
  assert.ok(!D.fogHid(g, 0), 'the start room shows'); assert.ok(!D.fogHid(g, mp.boss), 'the boss shows');
  assert.ok(D.fogHid(g, mp.rows[2][0]), 'row 2 is in the fog');
  g.keys = 0; assert.ok(D.chestOpen(g));
  const ci = mp.types.indexOf('chest');
  assert.ok(ci > 0); { g.phase = 'map'; g.at = D.prev(mp, ci)[0]; g.cleared[1] = [0, 1, 2, 3, 4, 5, 6]; assert.ok(D.enter(g, ci)); { assert.equal(g.phase, 'chest'); assert.ok(!g.locked, 'free chest'); assert.equal(g.keys, 0); assert.ok(!D.chestOpen(g), 'only the first'); } }
});

test('v1.63.0 gifts: save and load; a bad offer is drawn again; unknown gifts dropped; threats untouched', () => {
  const s = nextFloor(run(code('GT', 2)));
  const o = D.restore(JSON.parse(JSON.stringify(s)));
  assert.equal(o.phase, 'gift'); assert.deepEqual(o.giftOffer, s.giftOffer);
  const bad = JSON.parse(JSON.stringify(s)); bad.giftOffer = ['nope']; bad.gifts = ['cloak', 'nope', 'cloak'];
  const b = D.restore(bad); assert.deepEqual(b.giftOffer, D.giftDraw(b)); assert.deepEqual(b.gifts, ['cloak']);
  const old = JSON.parse(JSON.stringify(D.newRun(code('GT', 2)))); delete old.gifts;
  assert.deepEqual(D.restore(old).gifts, []);
  // Bitter Crown still on a boss with every gift held
  const thr = Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks]));
  const t = M.apply(D.newRun('R3GT-00002'), ['trail'], thr); t.gifts = D.GIFT_IDS.slice();
  t.at = D.prev(D.mapOf(t), D.mapOf(t).boss)[0]; t.cleared[0] = [0, 1, 2, 3, 4, 5]; t.phase = 'map';
  assert.ok(D.enter(t, D.mapOf(t).boss)); assert.ok(t.fight.crown, 'Bitter Crown');
  assert.equal(M.threatLabel(t), 'L3+' + M.MAX_PTS, 'no extra threat points');
});

test('v1.63.0 bot: takes a gift at floors 2 and 3 with the full tree; meta.gift prefers one', () => {
  const own = M.NODES.filter((x) => x.tree !== 'pact').map((x) => x.id);
  let seen = 0;
  for (let i = 0; i < 8; i++) {
    const r = bot(code('SN', i), { own });
    if (r.s.floor >= 2) { seen++; assert.ok(r.s.gifts.length >= 1 && r.s.gifts.length <= 2); }
  }
  assert.ok(seen >= 4);
  const s = nextFloor(run(code('SN', 1)));
  s.botGift = s.giftOffer[2]; assert.equal(pickGift(s), 2);
});

test('v1.63.0 Thin Pack: a free plain notch on the starting weapon, 5 cards at most; only when it can cut one', () => {
  let s = null;
  for (let i = 0; i < 60 && !s; i++) { const t = nextFloor(run(code('SN', i))); if (t.gear.length <= 5 && D.thinNotch(t)) s = t; }
  assert.ok(s, 'a run that can take Thin Pack');
  const want = D.thinNotch(s);
  assert.ok(D.NOTCH_IDS.indexOf(want) >= 0, 'a plain notch');
  s.giftOffer = ['thin']; assert.ok(D.takeGift(s, 0));
  assert.equal(s.gear[0].n, want); assert.equal(s.notchN, 1); assert.equal(D.maxGear(s), 5);
  while (s.gear.length < 5) s.gear.push({ id: 'buckler', up: false });
  s.phase = 'reward'; s.offer = [{ t: 'gear', id: 'hammer' }];
  assert.ok(D.needsDrop(s, 0), '5 cards: a new one means a drop');
  // Not offered: 6 cards, a notch on the weapon already, codes without notches.
  for (let i = 0; i < 200; i++) {
    const a = nextFloor(run(code('SN', i))); while (a.gear.length < 6) a.gear.push({ id: 'buckler', up: false });
    a.giftOffer = D.giftDraw(a); assert.ok(a.giftOffer.indexOf('thin') < 0, '6 cards');
    const b = nextFloor(run('R3S-' + String(i).padStart(5, '0'))); assert.ok(D.giftDraw(b).indexOf('thin') < 0, 'no notches without N');
  }
});

test('v1.63.0 the Druid: gifts are drawn and work; Bold Detour gives a Druid artifact', () => {
  const own = ['trail'];
  let picks = 0;
  for (let i = 0; i < 40; i++) {
    const s = nextFloor(M.apply(D.newRun('R3HB-' + String(i).padStart(5, '0')), own));
    assert.equal(s.phase, 'gift'); assert.equal(s.giftOffer.length, 3); picks++;
    s.giftOffer = ['road']; assert.ok(D.takeGift(s, 0));
    const m = D.mapOf(s), ei = m.types.indexOf('elite');
    s.at = D.prev(m, ei)[0]; s.cleared[1] = [0, 1, 2, 3, 4, 5, 6]; s.phase = 'map';
    assert.ok(D.enter(s, ei)); s.fight.hp = 0; D.endTurn(s);
    if (s.won && s.won.art) { assert.ok(D.DART_IDS3.indexOf(s.won.art) >= 0, s.won.art); assert.notEqual(s.won.art, 'wolf'); }
  }
  assert.equal(picks, 40);
  const r = bot('R3HB-00001', { own: M.NODES.filter((x) => x.tree !== 'pact').map((x) => x.id) });
  assert.ok(r.s.floor < 2 || r.s.gifts.length >= 1, 'the bot takes a gift as the Druid');
});
