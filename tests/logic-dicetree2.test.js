// Pip Climb v1.85.0: split trees (same full power), old saves, 70% respec, the Pip shop, Packrat, first-win bonus,
// Pip income. Run: node --test tests/logic-dicetree2.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

const firstOfPick = (n) => !(n.pick && M.NODES.filter((m) => m.pick === n.pick)[0] !== n);
// Every box you can own at once with the first side of each pick (buyable: its needs are in the set too).
function legalFull() {
  let own = M.NODES.filter((n) => n.tree !== 'pact' && firstOfPick(n)).map((n) => n.id);
  for (let ch = true; ch;) { const n0 = own.length; own = own.filter((id) => { const x = M.node(id); return x.req.every((r) => own.includes(r)) && (!x.any || x.any.some((r) => own.includes(r))); }); ch = own.length !== n0; }
  return own;
}
function fight(code, more) {
  const s = D.newRun(code || 'R3SN-48213');
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.foe = 'rat'; f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.traits = []; f.fd = []; f.fdLv = 0;
  s.hp = 30; s.maxHp = 50;
  return s;
}

test('v1.85.0 trees: the full tree (first side of each pick) gives the v1.84.0 numbers; only the new picks add a camp +1', () => {
  // The v1.84.0 full-tree perks of each class (Common + class, first side of each pick), from b3f48d3.
  const common = { hp: 6, gold: 20, shop: 0.1, camp: 3, block: 3, rr: 2, cards: 1, notch: 1, gifts: 1, wup: 1, fdLow: 1, fdBlk: 3, fdStop: 1, wind: 0.4 };
  const OLD = {
    warrior: { hp: 2, camp: 2, skillStart: 1, skillMax: 1, art: 1, furyBlk: 1, furyKeep: 1, torch: 1, shieldHi: 1, winHeal: 1 },
    archer: { hp: 2, rr: 1, freeAim: 1, aimUp: 1, first: 2, duck: 1, trap: 1, art: 1, startWeak: 1, winHeal: 1 },
    mage: { hp: 2, skillStart: 1, skillMax: 1, art: 1, ink: 3, turnInk: 1, auraMax: 1, auraStart: 4, winHeal: 1 },
    guardian: { hp: 2, block: 1, grudgeStart: 2, grudgeMax: 5, art: 1, gblock: 1, gbig: 3, thornsSlow: 1, sentry: 1, tauntCool: 1, winHeal: 1 },
    druid: { hp: 2, camp: 2, bud: 2, boost2: 1, art: 1, gdice: 1, rest1: 1, twig: 1, seed2: 1, winHeal: 1 },
    magician: { hp: 2, gold: 10, rr: 1, kFirst: 1, kPair: 2, art: 1, kRun: 1, kSecond: 1, kHigh: 1, winHeal: 1 }
  };
  const NEW = { warrior: { furyKeep: 1 }, archer: { camp: 1 }, mage: { camp: 1 }, guardian: { camp: 1 }, druid: {}, magician: { camp: 1 } };   // Simmer: 2 boxes (a quarter, then half)
  const own = legalFull();
  D.CLASSES.forEach((k) => {
    const want = Object.assign({}, common);
    for (const x of [OLD[k.id], NEW[k.id]]) for (const q in x) want[q] = Math.round(((want[q] || 0) + x[q]) * 100) / 100;
    const got = M.perks(own, k.id);
    for (const q in got) got[q] = Math.round(got[q] * 100) / 100;
    assert.deepStrictEqual(got, want, k.id);
  });
  // Weapon trees: the split boxes add up to the old numbers (a few).
  assert.equal(M.wperks(own, 'long').throw, 4 + 3);   // Heavy Tip I + II (2 + 2) and Daze 3
  assert.equal(M.wperks(own, 'sword').less, 8 - 1 - 2);   // v1.132.0: Quick Hands 8, Steady Hands -1, Even Pace -2 (was 5, -1, -2)
  assert.equal(M.wperks(own, 'acid').corMax, 2);   // v1.132.0: Strong Acid I 1, II 1 (was 2 + 1)
  assert.equal(M.wperks(own, 'storm').bloodHit, 2);
});

test('v1.85.0 trees: costs rise down each branch; 2 boxes a row at most; every branch box has a row', () => {
  M.NODES.filter((n) => n.br).forEach((n) => {
    assert.ok(n.row >= 0, n.id);
    n.req.concat(n.any || []).forEach((r) => { const p = M.node(r); if (p.tree === n.tree && p.br === n.br) assert.ok(p.row < n.row && p.cost <= n.cost, n.id + ' after ' + r); });
  });
  const rows = {};
  M.NODES.filter((n) => n.br).forEach((n) => { const k = n.tree + n.br + n.row; rows[k] = (rows[k] || 0) + 1; });
  Object.keys(rows).forEach((k) => assert.ok(rows[k] <= 2, k));
  assert.equal(M.treeNodes('warrior').filter((n) => !n.sig).length, 17);   // v1.87.0 + the signature box (tests/logic-dicesig.test.js)
  assert.equal(M.treeNodes('common').length, 22);
  M.WEAPON_IDS.forEach((w) => assert.ok([8, 9, 10].includes(M.treeNodes(w).length), w));
});

test('v1.85.0 old saves: a split box gives its new parts free, power kept, once; what was paid is the old cost', () => {
  const old = { pips: 40, earned: 300, own: ['tough1', 'tough2', 'clean', 'w-start', 'w-max', 'w-sf', 'w-cap', 'w-hp', 'w-stew', 'g-cap', 'sword-b1', 'cross-b3', 'p-glass'], played: { warrior: true } };
  const st = M.clean(old);
  ['tough3', 'clean2', 'clean3', 'w-lf', 'w-sim', 'w-hp2', 'w-stew2', 'g-cap2', 'g-cap3', 'sword-b2', 'cross-b2'].forEach((id) => assert.ok(M.owns(st, id), id));
  assert.ok(!M.owns(st, 'tough4'));
  assert.equal(st.pips, 40);
  assert.ok(st.split);
  // Same numbers as the old boxes: Tough I + II were +4, Short Fuse Fury start 1 and max 1, Simmer half, Clean Hands all 3.
  const p = M.perks(st.own, 'warrior');
  assert.equal(p.hp, 4 + 2); assert.equal(p.skillMax, 2); assert.equal(p.skillStart, 2); assert.equal(p.furyKeep, 2); assert.equal(p.camp, 2);
  assert.equal(p.fdLow, 1); assert.equal(p.fdStop, 1); assert.equal(p.fdBlk, 3);
  assert.equal(M.perks(st.own, 'guardian').grudgeMax, 3); assert.equal(M.perks(st.own, 'guardian').gbig, 3);
  assert.equal(M.wperks(st.own, 'sword').six, 2); assert.equal(M.wperks(st.own, 'cross').low, 2);   // v1.132.0: Last Bolt 1 (was 2), so 2 in all (was 3)
  // Paid: the old costs; the free parts 0. So a reset gives back 70% of what the player paid, not of the new costs.
  assert.equal(st.paid.tough1 + st.paid.tough2 + st.paid.tough3, 5 + 10 + 0);
  assert.equal(st.paid['cross-b3'], 40); assert.equal(st.paid['cross-b2'], 0); assert.equal(st.paid['p-glass'], 30);
  const paid = 5 + 10 + 20 + 10 + 15 + 10 + 10 + 5 + 10 + 10 + 15 + 40 + 30;
  assert.equal(M.spentOn(st, null), paid);
  // Once: a saved state (tv 2) does not give parts again after a respec.
  const again = M.clean(JSON.parse(JSON.stringify(st)));
  M.respec(again, 'warrior');
  M.buy(Object.assign(again, { pips: 100 }), { won: 1 }, 'w-hp');
  const third = M.clean(JSON.parse(JSON.stringify(again)));
  assert.ok(M.owns(third, 'w-hp') && !M.owns(third, 'w-hp2'));
  assert.ok(!third.split);
});

test('v1.85.0 respec: 70% of the Pips paid back (round down); Reset all too; the tab only', () => {
  const st = M.blank(), lv = { won: 1 };
  st.pips = 1000; st.played.warrior = true; st.played.archer = true;
  ['w-start', 'w-max', 'w-art', 'a-aim'].forEach((id) => assert.ok(M.buy(st, lv, id), id));
  assert.equal(M.spentOn(st, 'warrior'), 25);
  assert.equal(M.refund(st, 'warrior'), 17);   // 25 x 0.7 = 17.5
  assert.equal(M.respec(st, 'warrior'), 17);
  assert.equal(st.pips, 1000 - 30 + 17);
  assert.deepStrictEqual(st.own, ['a-aim']);
  assert.equal(M.respec(st, null), 3);   // 5 x 0.7 = 3.5
  assert.equal(st.pips, 1000 - 30 + 17 + 3);
  assert.equal(M.respec(st, null), 0);
});

test('v1.85.0 shop: 2 kinds, 2 of each, Pips; take one back; a run carries it all, the tutorial and Zen do not', () => {
  const st = M.blank(); st.pips = 100;
  assert.ok(M.shopBuy(st, 'sguard')); assert.ok(M.shopBuy(st, 'sguard'));
  assert.match(M.cantShop(st, 'sguard'), /2 already/);
  assert.ok(M.shopBuy(st, 'stonic'));
  assert.match(M.cantShop(st, 'soil'), /2 kinds/);
  assert.equal(st.pips, 100 - 10 - 10 - 12);
  assert.ok(M.shopBack(st, 'stonic')); assert.equal(st.pips, 100 - 20); assert.ok(!st.kit.stonic);
  assert.ok(M.shopBuy(st, 'soil'));
  assert.deepStrictEqual(M.clean(JSON.parse(JSON.stringify(st))).kit, { sguard: 2, soil: 1 });
  const poor = M.blank(); poor.pips = 5; assert.match(M.cantShop(poor, 'sslate'), /Needs 8 Pips/);
  // Tutorial and Zen keep the kit for a real run.
  const z = D.newRun('RZSN-00001'); assert.equal(M.carry(st, z), 0); assert.equal(M.kitN(st), 2);
  const s = D.newRun('R3SN-00001');
  assert.equal(M.carry(st, s), 3);
  assert.deepStrictEqual(s.belt, [{ id: 'sguard', n: 2, shop: true }, { id: 'soil', n: 1, shop: true }]);
  assert.equal(M.kitN(st), 0);
  // A save keeps them (D.beltFix), at most 2 a kind.
  const o = JSON.parse(JSON.stringify(s)); o.belt.push({ id: 'stonic', n: 9, shop: true }, { id: 'nope', n: 1, shop: true });
  D.beltFix(o);
  assert.deepStrictEqual(o.belt.map((b) => b.id + b.n), ['sguard2', 'soil1', 'stonic2']);
});

test('v1.85.0 shop items in a fight: each tap uses one up; every class; no die drawn', () => {
  const s = fight('R3SN-48213', (x) => { x.belt = [{ id: 'sguard', n: 2, shop: true }, { id: 'stonic', n: 1, shop: true }, { id: 'sslate', n: 1, shop: true }]; });
  const f = s.fight, dice = f.dice.map((x) => x.v).join();
  const b0 = f.pBlock;
  assert.ok(D.useItem(s, 'sguard').ok); assert.equal(f.pBlock, b0 + D.SHOP_N.guard);
  assert.equal(D.beltOf(s, 'sguard').n, 1);
  assert.ok(D.useItem(s, 'sguard').ok); assert.equal(D.beltOf(s, 'sguard'), null);
  assert.equal(D.useItem(s, 'sguard').ok, false);
  assert.ok(D.useItem(s, 'stonic').ok); assert.equal(s.hp, 30 + D.SHOP_N.tonic);
  assert.match(D.cantItem(s, 'sslate'), /no statuses/);
  f.weak = 2; f.mute = 1;
  assert.ok(D.useItem(s, 'sslate').ok); assert.equal(f.weak + f.mute, 0);
  assert.equal(f.dice.map((x) => x.v).join(), dice);
  assert.equal(s.ach.items, 4);
  // The Mage: Guard Charm is Aura. The Magician: Ember Oil burns on a hand that hits; Spark Flask; Lucky Charm.
  const m = fight('R3MO-48213', (x) => { x.belt = [{ id: 'sguard', n: 1, shop: true }]; });
  const a0 = m.fight.aura; assert.ok(D.useItem(m, 'sguard').ok); assert.equal(m.fight.aura, a0 + D.SHOP_N.guard);
  const k = fight('R3K-48213', (x) => { x.belt = [{ id: 'soil', n: 1, shop: true }, { id: 'sflask', n: 1, shop: true }, { id: 'scharm', n: 1, shop: true }, { id: 'ssmoke', n: 1, shop: true }]; });
  const kf = k.fight, rr0 = kf.rrLeft || 0;
  assert.ok(D.useItem(k, 'scharm').ok); assert.equal(kf.rrLeft, rr0 + D.SHOP_N.rr);
  assert.ok(D.useItem(k, 'sflask').ok); assert.equal(kf.hp, 200 - D.SHOP_N.flask);
  assert.ok(D.useItem(k, 'ssmoke').ok); assert.equal(kf.fweak, D.SHOP_N.smoke);
  assert.ok(D.useItem(k, 'soil').ok);
  kf.dice.forEach((x, i) => { x.v = [3, 3, 7, 1, 9, 4, 4, 8, 2, 6][i]; x.on = -1; D.kPlace(k, i, i < 5 ? 'A' : 'B'); });
  const r = D.playHand(k);
  assert.ok(r.ok, r.msg);
  assert.ok(r.ev.some((e) => e.k === 'burn' && e.n > 0), 'Ember Oil burns');
});

test('v1.85.0 Packrat: 3 kinds; no Herbs at all (a Herbs reward is +5 max health); its challenge is the Mage\'s', () => {
  const st = M.blank(); st.pips = 200; st.own = ['p-pack']; st.paid = { 'p-pack': 30 };
  assert.equal(M.kitTypes(st), 3);
  ['sguard', 'stonic', 'soil'].forEach((id) => assert.ok(M.shopBuy(st, id), id));
  assert.match(M.cantShop(st, 'sflask'), /3 kinds/);
  const s = M.apply(D.newRun('R3GT-00007'), st.own);
  assert.equal(D.herbMax(s), 0); assert.equal(D.herbLeft(s), 0); assert.match(D.cantHerb(s), /Packrat/);
  assert.equal(M.carry(st, s), 3);
  assert.equal(s.belt.length, 3);
  const plain = D.newRun('R3GT-00007');
  assert.ok(D.herbMax(plain) > 0);
  assert.ok(!M.achDone(M.blank(), 'p-pack'));
  const won = { cls: 'mage', level: 2, over: { won: true }, ach: { items: 3 }, weapon: 'oak' };
  const a = M.blank(); M.achRun(a, won); assert.ok(M.achDone(a, 'p-pack'));
  const b = M.blank(); M.achRun(b, Object.assign({}, won, { cls: 'guardian' })); assert.ok(!M.achDone(b, 'p-pack'));
});

test('v1.85.0 first win with a subclass: +M.FIRST_WIN once per weapon, any level; not Zen, not a loss', () => {
  const st = M.blank();
  const run = (w, lv, won) => ({ cls: D.weapon(w).cls, weapon: w, level: lv, fights: 5, elites: 1, bosses: 3, over: { won: won }, gold: 0 });
  const r1 = run('sword', 0, true), n1 = M.earn(st, r1);
  assert.equal(r1.fwGot, M.FIRST_WIN); assert.equal(n1, M.pips(r1) + M.FIRST_WIN);
  const r2 = run('sword', 3, true); M.earn(st, r2); assert.equal(r2.fwGot, 0);
  const r3 = run('dual', 2, false); M.earn(st, r3); assert.equal(r3.fwGot, 0);
  const r4 = run('dual', 2, true); M.earn(st, r4); assert.equal(r4.fwGot, M.FIRST_WIN);
  const r5 = Object.assign(run('owl', D.ZEN, true)); M.earn(st, r5); assert.equal(r5.fwGot, 0);
  assert.deepStrictEqual(M.clean(JSON.parse(JSON.stringify(st))).fw, { sword: 1, dual: 1 });
});

test('v1.85.0 Pip income: the level and threat numbers', () => {
  const s = { fights: 10, elites: 2, bosses: 3, over: { won: true }, gold: 0 };   // base 10 + 4 + 18 + 10 = 42 (v1.154.0: a boss 6, was 5)
  assert.equal(M.pipsBase(s), 42);
  assert.deepStrictEqual([0, 1, 2, 3].map((lv) => M.pips(Object.assign({}, s, { level: lv }))), M.MULT10.map((m) => Math.floor(42 * m / 10)));
  assert.deepStrictEqual(M.MULT10, [5, 7, 9, 15], 'v1.89.0: levels 0-3, level 3 pays as level 5 did');
  const all = Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks]));
  assert.equal(M.pips(Object.assign({}, s, { level: 3, thrPick: all })), Math.floor(42 * M.MULT10[3] * (100 + M.THREAT_PCT * M.MAX_PTS) / 1000));
});
