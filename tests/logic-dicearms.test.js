// Pip Climb v1.94.0 the Armsmaster (secret Magician subclass, offline-apps-design/magician-umbrella/README-v2.1.md):
// codes, the 4 boxes and their cycle, misfire, Temper, the Finale, the Tower Guard, the Armsmaster tree, rewards and
// camps (Temper), the 16-weapon unlock, old saves, the bot.
// Run: node --test tests/logic-dicearms.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const S = require('../tools/dice-sim.js');

// A fight in a fresh Armsmaster run (the first room), the foe at 99 health so nothing ends.
function fight(code, own) {
  const s = D.newRun(code || 'RKA-48213');
  s.mapV = 3;   // v1.173.0: the map-3 start foe these pins were made on (map 4: logic-mapforks)
  if (own) M.apply(s, own, null);
  D.enter(s, D.choices(s)[0]);
  assert.equal(s.phase, 'fight');
  s.fight.hp = s.fight.max = 99; s.fight.guard = 0; s.fight.traits = []; s.fight.fd = [];
  return s;
}
const at = (s, id) => s.gear.findIndex((g) => g.id === id);
const die = (s, v) => s.fight.dice.findIndex((x) => x.v === v && x.on < 0);

test('codes: RKA- is the Armsmaster, RK- stays the Cardician (the Hands)', () => {
  assert.equal(D.parseCode('RKA-48213').weapon, 'arms');
  assert.equal(D.parseCode('R3KA-48213').cls, 'magician');
  assert.equal(D.parseCode('RK-48213').weapon, 'hands');
  assert.equal(D.parseCode('RKAN-48213'), null, 'no N on a Magician code');
  assert.equal(D.randomCode(() => 0.5, 3, 'arms'), 'R3KA-50000');
  assert.equal(D.weapon('hands').name, 'Cardician');
  assert.equal(D.weapon('arms').secret, true);
});

test('a new run: 16 forms in 4 boxes, 4 values, 12 health (v1.134.0; was 13), no re-roll', () => {
  const s = D.newRun('RKA-48213');
  assert.equal(s.gear.length, 16);
  assert.deepEqual(D.ARMS_BOX.map((b, bx) => D.armsForms(s, bx).map((c) => s.gear[c].id)), D.ARMS_BOX);
  assert.equal(s.hp, 12);
  const f = fight().fight;
  assert.deepEqual(f.dice.map((x) => x.v), [1, 2, 3, 4]);
  assert.equal(D.canReroll(fight()), false);
});

test('one value a box a turn; a form once a cycle; the box resets after its 4 forms', () => {
  const s = fight(), f = s.fight;
  assert.ok(D.place(s, die(s, 4), at(s, 'sword')).ok);
  assert.match(D.why(s, die(s, 3), at(s, 'dual')), /Sword box has a value this turn/);
  assert.equal(D.why(s, die(s, 3), at(s, 'short')), '', 'another box takes it');
  D.endTurn(s);
  assert.equal(f.ucyc[0].sword, 1);
  assert.match(D.why(s, die(s, 4), at(s, 'sword')), /used this cycle/);
  ['dual', 'long'].forEach((id) => { D.place(s, die(s, 2), at(s, id)); D.endTurn(s); });
  assert.equal(D.armsLeft(s, 0), 1);
  D.place(s, die(s, 4), at(s, 'fire'));
  D.endTurn(s);
  assert.equal(D.armsLeft(s, 0), 4, 'all 4 used: the box is fresh again');
  assert.equal(D.why(s, die(s, 4), at(s, 'sword')), '');
});

test('a value out of range misfires: deal 1, the form is used, no Temper or tree bonus', () => {
  const s = fight(null, M.TREES ? [] : []), f = s.fight;
  f.uHit = 2; s.gear[at(s, 'cross')].t = 2;
  const hp = f.hp, r = D.place(s, die(s, 1), at(s, 'cross'));
  assert.ok(r.ok && r.misfire);
  assert.equal(hp - f.hp, D.ARMS.misfire);
  assert.ok(D.armsUsed(s, at(s, 'cross')));
});

// v1.134.0 (offline-apps-design/arms-forms/README.md, the user's rulings): each form's + and ++ grow its own thing; the
// flat +3 a step is gone, the Finale +3 stays. One value on one tempered form, no tree.
const use = (t, id, v, prep) => {
  const s = fight(), f = s.fight; s.gear[at(s, id)].t = t; if (prep) prep(s, f);
  const hp = f.hp, b0 = f.pBlock, r = D.place(s, die(s, v), at(s, id));
  return { s, f, r, dmg: hp - f.hp, blk: f.pBlock - b0 };
};
test('v1.134.0 Temper: each form\'s own + and ++ (hits, blocks, values, Sap +1 Weak, the Finale +3)', () => {
  assert.equal(use(1, 'sword', 3).dmg, 6, 'Sword+ a 3: 3 + 3');
  let u = use(2, 'sword', 3);
  assert.equal(u.dmg, 8, 'Sword++ a 3: 3 + 5');
  assert.ok(!D.armsUsed(u.s, at(u.s, 'sword')), 'Sword+: ready again once a cycle');
  u.s.fight.ubox = {}; u.s.fight.uses = {}; u.s.fight.dice.push({ v: 2, sd: 4, on: -1 }); D.place(u.s, u.s.fight.dice.length - 1, at(u.s, 'sword'));
  assert.ok(D.armsUsed(u.s, at(u.s, 'sword')), 'its 2nd use this cycle marks it used');
  assert.equal(use(1, 'dual', 4).dmg, 15, 'Dual+ a 4: 5 + 5 + 5');
  assert.equal(use(2, 'dual', 1).dmg, 8, 'Dual++ a 1: 2 four times');
  u = use(2, 'long', 2); assert.equal(u.dmg, 10, 'Long Sword++ a 2: throw for 10'); assert.ok(u.f.dodge);
  u = use(1, 'long', 3); assert.equal(u.dmg, 4); assert.equal(u.blk, 5, 'Long Sword+ a 3: deal 4, block 8 - 3');
  u = use(1, 'fire', 3); assert.equal(u.f.burn, 3, 'Fire Sword+ takes a 3: burn half (round up) + 1'); assert.ok(!u.r.misfire);
  u = use(2, 'fire', 4, (s, f) => { f.burn = 2; }); assert.equal(u.f.burn, D.FIRE_MAX, 'Fire++ a 4: burn 5, to the cap of 5'); assert.equal(u.dmg, 2 * 2, 'the 2 past the cap hit for double');
  u = use(2, 'short', 2); assert.equal(u.dmg, 5); assert.equal(u.f.fweak, 1, 'Short Bow++ a 2: deal 5, foe Weak 1');
  assert.equal(use(2, 'longbow', 2).dmg, 10, 'Long Bow++ a 2, the 1st Bow form of the cycle: 2 + 3 + 5');
  assert.equal(use(2, 'longbow', 2, (s, f) => { f.ucyc[1] = { short: 1 }; }).dmg, 5, 'played later: 2 + 3');
  u = use(1, 'cross', 3, (s, f) => { f.block = 5; }); assert.equal(u.dmg, 6, 'Crossbow+ takes a 3: 2 x 3'); assert.equal(u.f.block, 5, 'through Guard');
  assert.ok(!use(2, 'cross', 2).r.misfire, 'Crossbow++ takes a 2');
  u = use(2, 'acid', 4); assert.equal(u.dmg, 3); assert.equal(u.f.corrode, 2, 'Acid Bow++ a 4: deal 2 + 1, Corrode +2');
  u = use(2, 'tower', 2); assert.equal(u.blk, 4, 'Tower++ takes a 2: block 4'); assert.ok(!u.r.misfire);
  u = use(2, 'spiked', 3); assert.equal(u.blk, 4); assert.ok(u.f.tkeep, 'Spiked++: block 4, Thorns stop fading');
  assert.equal(use(2, 'mace', 4, (s, f) => { f.uhurt = 6; }).dmg, 12, 'Grudge Mace++ a 4, 6 health lost: 4 + 2 + 6');
  assert.equal(use(1, 'mace', 4, (s, f) => { f.uhurt = 5; }).dmg, 8, 'Mace+ : 4 + 1 + half of 5 (round up)');
  u = use(2, 'bash', 3); assert.equal(u.blk, 7 + 0, 'Shove++ a 3: block 7, kept'); assert.equal(u.dmg, u.f.pBlock + 2, 'deals your block + 2');
  u = use(2, 'ujolt', 4); assert.equal(u.dmg, 8); assert.ok(u.f.stun, 'Jolt++ a 4: deal 8, the foe skips its move');
  u.f.stun = false; u.f.ubox = {}; u.f.uses = {}; delete u.f.ucyc[3].ujolt; u.f.dice.push({ v: 4, sd: 4, on: -1 }); D.place(u.s, u.f.dice.length - 1, at(u.s, 'ujolt'));
  assert.ok(!u.f.stun, 'the stun: once a fight');
  u = use(2, 'uward', 4); assert.equal(u.blk, 8); assert.equal(u.f.holdCap, 6, 'Ward++ a 4: block 8, up to 6 stays');
  u = use(2, 'ucold', 4); assert.equal(u.f.chill, 4, 'Cold Hand++ a 4: Chill up to 4 this fight');
  assert.equal(use(1, 'usap', 4).f.fweak, 3, 'Sap+ a 4: Weak 2 + 1');
  assert.equal(use(1, 'longbow', 2, (s, f) => { f.ucyc[1] = { short: 1, cross: 1, acid: 1 }; }).dmg, 4 + D.ARMS.finale, 'the Finale still +3 (Long Bow+ a 2, the 4th form)');
  assert.equal(use(1, 'sword', 3, (s, f) => { f.ucyc[0] = { dual: 1, long: 1, fire: 1 }; }).dmg, 6, 'Sword+ ready again: its 1st use is not the 4th form');
  assert.match(D.temperLine('sword', 2), /^Deal X\+5/);
  assert.equal(D.temperLine('usap', 1), 'Dazed +1');
});
test('v1.134.0 the Crossbow and Jolt: Sharp Hands and Opening Act reach a hit through Guard', () => {
  const u = use(0, 'cross', 4, (s, f) => { f.ucyc[1] = { short: 1, longbow: 1, acid: 1 }; f.uHit = 2; f.uFirst = 3; f.block = 5; });
  assert.equal(u.dmg, 4 + D.ARMS.finale + 2 + 3, 'a 4 as the Finale, Sharp Hands 2, Opening Act 3');
  assert.equal(u.f.block, 5);
});

test('v1.115.3 the bot counts Chill, so it plays Cold Hand and the Spell box resets', () => {
  const s = fight(), f = s.fight, v0 = S.value(s);
  f.chill = 2;
  assert.ok(S.value(s) > v0, 'Chill on the foe is worth something to the bot');
  f.chill = 0; f.ucyc[3] = { ujolt: 1, usap: 1, uward: 1 };
  S.playTurn(s);
  assert.ok(!s.fight || s.fight.chill > 0 || Object.keys(s.fight.ucyc[3] || {}).length === 0, 'the bot plays Cold Hand, the last Spell form');
});

test('the Tower Guard: block 2 and Thorns +1 every turn (Mute: no Thorns)', () => {
  const s = fight(), f = s.fight;
  assert.ok(f.pBlock >= D.ARMS.guard);
  assert.equal(f.thorns, 1);
  f.mute = 2; D.endTurn(s);
  if (s.phase === 'fight') assert.ok(f.thorns <= 1, 'no new Thorns while Mute');
});

test('the Armsmaster tree (weapon tree "arms"): every hit, the first hit, Guard Up, Trapdoor', () => {
  const own = M.treeNodes('arms').map((n) => n.id).filter((id) => id !== 'arms-ay' && id !== 'arms-by');
  assert.deepEqual(own, S.TREES.full.filter((id) => id.startsWith('arms-')), 'the full tree buys these 8');
  const s = fight(null, own), f = s.fight, hp = f.hp;
  assert.equal(f.uHit, 2);
  assert.ok(f.pBlock >= D.ARMS.guard + 3, 'Guard Up: block 3 on turn 1');
  assert.equal(f.fweak, 1, 'Snare Net: the foe starts Weak 1');
  D.place(s, die(s, 4), at(s, 'sword'));
  assert.equal(hp - f.hp, 4 + 2 + 3, 'Sharp Hands I + II and Opening Act on the first hit');
  const h2 = f.hp; D.place(s, die(s, 3), at(s, 'short'));
  assert.equal(h2 - f.hp, 3 + 2 + 2, 'the 2nd hit a turn: Encore Hit +2');
  assert.equal(f.utrap, 1);
  assert.equal(M.perks(own, 'magician'), null, 'no Magician class perks from the Armsmaster tree');
});

test('rewards and camps: a gear pick or a die is a Temper; the Temper screen picks the form', () => {
  const s = fight(), o = D._offer(s, 'fight');
  assert.ok(o.every((x) => ['temper', 'heart', 'meal', 'art'].indexOf(x.t) >= 0), JSON.stringify(o));
  assert.ok(o.some((x) => x.t === 'temper'));
  assert.equal(D._offer(s, 'elite')[0].n, 2, 'an elite\'s rare gear: two steps');
  s.fight = null; s.phase = 'reward'; s.offer = [{ t: 'temper', n: 1 }, { t: 'heart' }];
  assert.ok(D.take(s, 0));
  assert.equal(s.phase, 'temper');
  assert.ok(D.temperBack(s) && s.phase === 'reward');
  D.take(s, 0);
  assert.equal(D.temperForm(s, at(s, 'dual')), true);
  assert.equal(s.gear[at(s, 'dual')].t, 1);
  assert.equal(s.phase, 'map');
  s.gear.forEach((g) => { g.t = 2; });
  assert.deepEqual(D._offer(s, 'fight').filter((x) => x.t === 'temper'), [], 'every form ++: +5 health instead');
  const r = D.newRun('RKA-48213'); r.gold = 50;
  const ro = D._restOffer(r);
  assert.deepEqual(ro.map((x) => x.t), ['rest', 'temper']);
  assert.equal(ro[1].cost, D.upCost(r));
  assert.equal(D.offerText(ro[1], r).name, 'Temper a form');
});

test('unlock: a win with each of the 16 weapons opens it; st.armsOpen stays; old wins count', () => {
  const st = M.blank();
  assert.equal(M.armsCheck(st), false);
  assert.equal(M.armsMissing(st).length, 16);
  M.ARMS_NEED.slice(0, 15).forEach((w) => M.winAdd(st, { cls: D.weapon(w).cls, weapon: w, level: 0, over: { won: true } }));
  assert.deepEqual(M.armsMissing(st), ['storm']);
  assert.equal(st.armsOpen, undefined);
  M.winAdd(st, { cls: 'mage', weapon: 'storm', level: D.ZEN, over: { won: true } });
  assert.equal(st.armsOpen, 1, 'Zen counts');
  const kept = M.clean(JSON.parse(JSON.stringify(Object.assign({}, st, { won: { c: {}, w: {} } }))));
  assert.equal(kept.armsOpen, 1, 'once open, it stays');
  // An old save: Stats sums for every weapon open it when read in (M.winFill, then M.clean).
  const old = M.blank(), sums = Object.fromEntries(M.ARMS_NEED.map((w) => ['win_' + w, 1]));
  M.winFill(old, { lv: {}, sums: sums, runs: [] });
  assert.equal(M.armsCheck(old), true);
  // An old Magician win (only the class best known) goes to the Cardician, never the secret subclass.
  const k = M.blank();
  M.winFill(k, { lv: { won: 0, wonK: 2 }, sums: {}, runs: [] });
  assert.ok(M.wonOf(k, 'w', 'hands').any);
  assert.equal(M.wonOf(k, 'w', 'arms').any, false);
  assert.equal(M.armsCheck(M.blank()), false);
});

test('the bot plays Armsmaster runs to the end (one value a box, Temper picks)', () => {
  for (let i = 0; i < 3; i++) {
    const r = S.bot('R3KA-' + String(i).padStart(5, '0'));
    assert.ok(r.s.phase === 'over', 'run ' + i + ' ends');
    assert.ok(r.s.gear.length === 16 && r.s.gear.every((g) => g.box != null));
  }
});

// v1.132.2 (user: 'my Armsmaster is getting 10 dice each turn too: 1,2,3,4,4,4,4,4,4...'). D.restore gave every
// Magician 10 dice (D.KDICE), the Armsmaster too, so each turn after a reload rolled 1, 2, 3, 4 and six more 4s.
// The rule: 1, 2, 3, 4 a turn, whatever the run holds (D.ARMS_DICE); nothing adds a die.
const vals = (s) => s.fight.dice.map((x) => x.v);
const reload = (s) => D.restore(JSON.parse(JSON.stringify(s)));
function turns(s, n, want) {
  for (let t = 0; t < n; t++) {
    assert.deepEqual(vals(s), want || [1, 2, 3, 4], 'turn ' + s.fight.turn);
    s.fight.hp = 99; D.endTurn(s); if (s.hp < 5) s.hp = s.maxHp;
  }
}
test('v1.132.2 the Armsmaster: 1, 2, 3, 4 every turn after a save and load (was 10 dice)', () => {
  ['RKA-48213', 'R3KA-48213', 'R2KA-11111'].forEach((code) => {
    let s = fight(code);
    s = reload(s);
    assert.equal(s.dice, D.ARMS_DICE); assert.deepEqual(s.ds, [4, 4, 4, 4]);
    turns(s, 4);
    s = reload(s); turns(s, 3);
  });
  // The Cardician keeps its 10.
  const k = D.restore(JSON.parse(JSON.stringify(D.newRun('RK-48213'))));
  assert.equal(k.dice, D.KDICE);
});
test('v1.132.2 the Armsmaster: a save from v1.94.0-v1.132.1 with 10 dice plays 4 again (run, turn, snaps)', () => {
  const s = fight('R3KA-48213');
  const o = JSON.parse(JSON.stringify(s));
  o.dice = 10; o.ds = Array(10).fill(4);
  o.fight.dice = [1, 2, 3, 4, 4, 4, 4, 4, 4, 4].map((v) => ({ v, sd: 4, on: -1 }));
  const sn = JSON.parse(o.snapTurn); sn.dice = 10; sn.ds = Array(10).fill(4); o.snapTurn = o.snapFight = JSON.stringify(sn);
  const r = D.restore(o);
  assert.equal(r.dice, 4); assert.deepEqual(vals(r), [1, 2, 3, 4]);
  assert.equal(JSON.parse(r.snapTurn).dice, 4); assert.equal(JSON.parse(r.snapFight).dice, 4);
  turns(r, 3);
});
test('v1.132.2 the Armsmaster: no source of extra dice adds one (rewards, artifacts, gifts, Sling, pacts), saved or not', () => {
  const srcs = {
    'Big Die': (s) => assert.equal(D.addDie(s, 6), false),
    'Small Die': (s) => assert.equal(D.addDie(s, 4), false),
    'Pebble Pouch': (s) => { s.arts.push('pebble'); D.addDie(s, 4); },
    'Early Die': (s) => { s.arts.push('early'); },
    'Heavy Load gift': (s) => { s.gifts.push('load'); D.addDie(s, 6); },
    'Sling Stone': (s) => { s.fight.sling = true; },
    'Chain Roll': (s) => { s.pact = Object.assign({}, s.pact, { chain: 2 }); },
    'Sentry Oath': (s) => { s.pact = Object.assign({}, s.pact, { noDie: 1 }); assert.equal(D.addDie(s, 6), false); }
  };
  Object.keys(srcs).forEach((k) => {
    [false, true].forEach((saved) => {
      let s = fight('R3KA-48213');
      srcs[k](s); s.fight.hp = 99; D.endTurn(s);
      if (saved) s = reload(s);
      assert.equal(s.dice, 4, k);
      turns(s, 3);
    });
  });
  assert.equal(D.cantTake({ offer: [{ t: 'die' }], weapon: 'arms', gold: 0 }, 0), 'The Armsmaster gets 1, 2, 3 and 4: no extra dice.');
});
test('v1.132.2 the Armsmaster: Spare Throw (level 3) makes turn 1\'s 1 a 4, no 5th die (design 5)', () => {
  const s = D.newRun('R3KA-48213'); s.gifts = ['steady'];
  D.enter(s, D.choices(s)[0]); s.fight.hp = 99;
  assert.deepEqual(vals(s), [4, 2, 3, 4]);
  D.endTurn(s); assert.deepEqual(vals(s), [1, 2, 3, 4], 'turn 2 as ever');
});
