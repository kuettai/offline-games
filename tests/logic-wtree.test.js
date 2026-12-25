// Pip Climb v1.32.0: weapon trees (16) and the 12-node class trees (games/dice/dice-meta.js + hooks in dice.js).
// Run: node --test tests/logic-wtree.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('../tools/dice-sim.js');

const CODE = { sword: 'RSN', dual: 'RDN', long: 'RLN', fire: 'RFN', short: 'RASN', longbow: 'RALN', cross: 'RAXN', acid: 'RAAN',
  oak: 'RMO', firestaff: 'RMF', rune: 'RMR', storm: 'RMS', tower: 'RGT', spiked: 'RGS', mace: 'RGM', bash: 'RGB' };
// A run with weapon w (or a code) and nodes own, in its first fight: a foe with 99 health, no guard; you at 99 health.
function at(w, own, dice, o) {
  o = o || {};
  const s = M.apply(D.newRun((CODE[w] || w) + '-48213'), own || []);
  delete s.gear[0].dn;   // v1.33.0: these tests use the plain weapon (logic-dice tests the '-')
  D.enter(s, 0);
  const f = s.fight;
  f.foe = o.foe || 'rat'; f.step = o.step || 0; f.hp = f.max = o.hp || 99; f.block = 0; f.weak = 0; f.clumsy = 0; f.mute = 0; f.frozen = -1;
  s.hp = s.maxHp = 99;
  if (f.mana != null) f.mana = o.mana != null ? o.mana : f.mana;
  f.dice = (dice || []).map((v) => ({ v, on: -1 }));
  return s;
}
const dealt = (s) => s.fight.max - s.fight.hp;
const gi = (s, id) => s.gear.findIndex((g) => g.id === id);
const put = (s, d, id) => { const r = D.place(s, d, id === undefined ? 0 : typeof id === 'number' ? id : gi(s, id)); assert.ok(r.ok, r.msg); return r; };
const cast = (s, id) => { const r = D.cast(s, gi(s, id)); assert.ok(r.ok, r.msg); return r; };
const n = (w, k) => w + '-' + k;   // a weapon tree node id: fire-a1, fire-ax, fire-ay, fire-a3, fire-b1 ...
const path = (w, br, p) => [n(w, br + '1'), n(w, br + p), n(w, br + '3')];
// End the turn against a foe whose move is a single hit of `hit` (the rat's Bite: 4, +the floor's 1).
const bite = (s) => { s.fight.foe = 'rat'; s.fight.step = 0; return D.endTurn(s); };

test('v1.32.0 shape: 22 weapon trees of 8-10 nodes (2 branches: tier 1 (v1.85.0: + a 2nd), an exclusive pick, a capstone); class trees', () => {
  assert.equal(M.WEAPON_IDS.length, 22);   // v1.58.0 + the Druid's 4 beasts; v1.70.0 + the Magician's Hands; v1.94.0 + the Armsmaster
  const all = D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS, D.BEASTS, D.HANDS_W).map((w) => w.id).sort();
  assert.deepEqual(M.WEAPON_IDS.slice().sort(), all);
  for (const w of M.WEAPON_IDS) {
    const t = M.treeNodes(w);
    assert.ok(t.length >= 8 && t.length <= 10, w);
    for (const br of ['A', 'B']) {
      const b = t.filter((x) => x.br === br), two = b.length === 5, o = two ? 1 : 0;
      assert.deepEqual(b.map((x) => x.tier), two ? [1, 1, 2, 2, 3] : [1, 2, 2, 3], w + br);
      assert.deepEqual(b.map((x) => x.cost), two ? [M.WT_COST[0], M.WT_COST[1], M.WT_COST[2], M.WT_COST[2], M.WT_COST[3]] : [M.WT_COST4[0], M.WT_COST4[1], M.WT_COST4[1], M.WT_COST4[2]], w + br);
      assert.equal(b[1 + o].pick, b[2 + o].pick); assert.ok(b[1 + o].pick);
      if (two) assert.deepEqual(b[1].req, [b[0].id]);
      assert.deepEqual(b[1 + o].req, [b[o].id]); assert.deepEqual(b[2 + o].req, [b[o].id]);
      assert.deepEqual(b[3 + o].any, [b[1 + o].id, b[2 + o].id]);
      assert.ok(M.branchName(w, br), w + br);
    }
    assert.equal(new Set(t.map((x) => x.name)).size, t.length, w + ': names differ');
    assert.ok(M.weaponTrees(D.weapon(w).cls).indexOf(w) >= 0);
  }
  for (const k of D.CLASSES) {
    const t = M.treeNodes(k.id);
    assert.ok(t.length >= 17 && t.length <= 21, k.id);   // v1.87.0 + the signature box   // v1.85.0 split boxes (tests/logic-dicetree2.test.js)
    for (const br of ['A', 'B']) {
      const two = t.filter((x) => x.br === br && x.tier === 2), cap = t.filter((x) => x.br === br && x.tier === 3);
      assert.ok(two.length === 2 || two.length === 4, k.id + br);
      for (let i = 0; i < two.length; i += 2) assert.equal(two[i].pick, two[i + 1].pick);
      assert.equal(cap.length, 1, k.id + br);
    }
  }
  assert.equal(M.treeNodes('common').length, 22);   // the Common tree: + Notch Knife (v1.62.0), + Trail Luck (v1.63.0 gifts), + Honed (v1.74.0), + Clean Hands (v1.78.0)
  // Every name is used once across all trees, but the class capstone Catch Breath (the same box in each class).
  const names = M.NODES.map((x) => x.name).filter((x) => x !== 'Catch Breath' && x !== 'Camp Rest' && x !== 'Spare Coin');   // v1.85.0: the new class picks too
  assert.equal(new Set(names).size, names.length, 'names: ' + names.filter((x, i) => names.indexOf(x) !== i));
  // No new name is an artifact or card name already in the game.
  const old = Object.values(D.ARTS).map((a) => a.name).concat(Object.values(D.CARDS).map((c) => c.name));
  for (const x of M.NODES) if (x.tier) assert.ok(old.indexOf(x.name) < 0, x.name);   // v1.39.0: Light Hilt (once a curse's twin) is now Blade Fence
});

test('v1.32.0 exclusive picks: X shuts Y ("Taken: X"), the capstone needs X or Y, respec frees both; a save cannot keep both', () => {
  const st = M.blank(), lv = { won: 0 };
  st.pips = 1000; st.played.warrior = true; st.used.fire = true;
  assert.equal(M.cantBuy(st, lv, 'fire-ax'), 'Get Dry Wood first.');
  assert.equal(M.cantBuy(st, lv, 'fire-a3'), 'Get Blaze Up or Deep Burn first.');
  assert.ok(M.buy(st, lv, 'fire-a1'));
  assert.ok(M.buy(st, lv, 'fire-ax'));
  assert.equal(M.cantBuy(st, lv, 'fire-ay'), 'Taken: Blaze Up. Respec to switch.');
  assert.equal(M.buy(st, lv, 'fire-ay'), false);
  assert.equal(M.takenBy(st, 'fire-ay').id, 'fire-ax');
  assert.equal(M.takenBy(st, 'fire-ax'), null);
  assert.ok(M.buy(st, lv, 'fire-a3'));
  // The other branch is free to fill.
  assert.ok(M.buy(st, lv, 'fire-b1')); assert.ok(M.buy(st, lv, 'fire-by')); assert.ok(M.buy(st, lv, 'fire-b3'));
  const full = 2 * (M.WT_COST4[0] + M.WT_COST4[1] + M.WT_COST4[2]);
  assert.equal(M.spentOn(st, 'fire'), full);
  // Respec this tree: v1.85.0 70% of the Pips back, and Y can be bought now.
  assert.equal(M.respec(st, 'fire'), Math.floor(full * 0.7));
  assert.equal(st.pips, 1000 - full + Math.floor(full * 0.7));
  assert.ok(M.buy(st, lv, 'fire-a1')); assert.ok(M.buy(st, lv, 'fire-ay'));
  assert.equal(M.cantBuy(st, lv, 'fire-ax'), 'Taken: Deep Burn. Respec to switch.');
  // Class trees too.
  assert.ok(M.buy(st, lv, 'w-hp')); assert.ok(M.buy(st, lv, 'w-hp2')); assert.ok(M.buy(st, lv, 'w-cl'));
  assert.equal(M.cantBuy(st, lv, 'w-sh'), 'Taken: Sharp Cleaver. Respec to switch.');
  // A save with both sides keeps the first one only.
  assert.deepEqual(M.clean({ own: ['fire-a1', 'fire-ay', 'fire-ax', 'w-sh', 'w-cl'] }).own, ['fire-a1', 'fire-ay', 'w-sh']);
});

test('v1.32.0 a weapon tree opens once the weapon was used in a run; its nodes change runs with that weapon only', () => {
  const st = M.blank(), lv = { won: 0 };
  st.pips = 500;
  st.played.warrior = true;
  assert.equal(M.tabOpen(st, lv, 'fire'), false);
  assert.equal(M.cantBuy(st, lv, 'fire-a1'), 'Use the Fire Sword in a run to open this tree.');
  const s = D.newRun('RFN-48213'); s.fights = 2;
  M.earn(st, s);
  assert.equal(st.used.fire, true);
  assert.equal(M.tabOpen(st, lv, 'fire'), true);
  assert.equal(M.tabOpen(st, lv, 'sword'), false);
  assert.equal(M.cantBuy(st, lv, 'fire-a1'), '');
  assert.equal(M.tabOpen(st, { won: -1 }, 'fire'), false);   // the hero tree still needs a run won
  // The tutorial opens none.
  const t = M.blank(); M.earn(t, Object.assign(D.newRun('RSN-48213'), { tut: true }));
  assert.deepEqual(t.used, {});
  assert.deepEqual(M.clean({ used: { fire: 1, nope: 1 } }).used, { fire: true });
  // Scope: Fire Sword nodes give a Fire Sword run its perks (s.wt), and nothing to a Sword run.
  const own = path('fire', 'a', 'x').concat(path('sword', 'b', 'y'));
  assert.deepEqual(M.apply(D.newRun('RFN-00001'), own).wt, { fireMax: M.node('fire-a1').fx.fireMax + M.node('fire-ax').fx.fireMax, embers: 1 });
  const sum = {};
  ['sword-b1', 'sword-by', 'sword-b3'].forEach((id) => { for (const k in M.node(id).fx) sum[k] = (sum[k] || 0) + M.node(id).fx[k]; });
  assert.deepEqual(M.apply(D.newRun('RSN-00001'), own).wt, sum);
  assert.equal(M.apply(D.newRun('RDN-00001'), own).wt, undefined);
  assert.equal(M.perks(own, 'warrior'), null);   // weapon nodes are not class perks
  assert.equal(M.wperks(['tough1', 'w-start'], 'fire'), null);
  // An empty weapon tree: the same run and the same bot result.
  for (const code of ['RFN-00003', 'RGM-00004', 'RMS-00002']) {
    const a = bot(code), b = bot(code, { own: path('sword', 'a', 'x') });
    assert.deepEqual([b.won, b.floor, b.score, b.turns], [a.won, a.floor, a.score, a.turns], code);
  }
});

// Each node's effect. Numbers come from the node's own fx, so a retune keeps these true.
const fx = (id, k) => M.node(id).fx[k] || 0;   // v1.65.0: 0 for a key a node no longer has (Wide Shield's block)

test('v1.32.0 Sword: Quick Hands, Even Pace, Guard Swing, Spin Cut; Keen Edge, Finisher, Guard Break, Great Blow', () => {
  let s = at('sword', [], [3, 3]);
  put(s, 0); assert.match(D.why(s, 1, 0), /is used/);
  const less = fx('sword-a1', 'less');
  s = at('sword', [n('sword', 'a1')], [5, 5, 5]);
  put(s, 0); assert.equal(dealt(s), 5); put(s, 1); assert.equal(dealt(s), 5 + Math.max(0, 5 - less));   // v1.132.0: 7 less, so a 5 deals 0
  assert.match(D.why(s, 2, 0), /used twice/);
  s = at('sword', path('sword', 'a', 'x'), [5, 5, 5]);
  put(s, 0); put(s, 1); put(s, 2); assert.equal(dealt(s), 5 + 2 * Math.max(0, 5 - less - fx('sword-ax', 'less')));   // Even Pace + Spin Cut (v1.132.0: 8 - 2 less, a 5 deals 0)
  s = at('sword', [n('sword', 'a1'), n('sword', 'ay')], [3]);
  put(s, 0); assert.equal(s.fight.pBlock, fx('sword-ay', 'blk'));
  s = at('sword', [n('sword', 'b1')], [6]);
  put(s, 0); assert.equal(dealt(s), 6 + fx('sword-b1', 'six'));
  s = at('sword', [n('sword', 'b1'), n('sword', 'bx')], [4], { hp: 20 }); s.fight.hp = 10;
  put(s, 0); assert.equal(s.fight.hp, 10 - 4 - fx('sword-bx', 'low'));
  s = at('sword', [n('sword', 'b1'), n('sword', 'bx')], [4], { hp: 20 });
  put(s, 0); assert.equal(dealt(s), 4);   // a foe above half health: no more
  s = at('sword', [n('sword', 'b1'), n('sword', 'by')], [5]); s.fight.block = 4;
  put(s, 0); assert.equal(dealt(s), 5); assert.equal(s.fight.block, 4);   // through the guard (it stays)
  s = at('sword', [n('sword', 'b1'), n('sword', 'by')], [4]); s.fight.block = 4;
  put(s, 0); assert.equal(dealt(s), 0);
  s = at('sword', path('sword', 'b', 'x'), [2]); s.fight.fury = 2;
  put(s, 0); assert.equal(dealt(s), 2 + 3);   // Great Blow (v1.132.0: half again): Fury 2 counts 3
  s = at('sword', path('sword', 'b', 'x'), [2]); s.fight.fury = 3; put(s, 0); assert.equal(dealt(s), 2 + 4, 'Fury 3 counts 4 (round down)');
});

test('v1.32.0 Dual Swords: Triple Cut, Deep Cuts, Blood Up, Twin Storm; Blade Fence (v1.39.0), Cross Guard, Wide Grip, Parry', () => {
  const tri = fx('dual-a1', 'tri');
  let s = at('dual', [n('dual', 'a1')], [tri]); put(s, 0); assert.equal(dealt(s), 3 * tri);
  s = at('dual', [n('dual', 'a1')], [tri + 1]); put(s, 0); assert.equal(dealt(s), 2 * (tri + 1));
  s = at('dual', [n('dual', 'a1'), n('dual', 'ax')], [2, 1, 1]);
  put(s, 0); assert.ok(!s.fight.corrode);   // v1.132.0: a 2: none
  for (let d = 1; d < 3; d++) { s.fight.uses = {}; put(s, d); }
  assert.equal(s.fight.corrode, fx('dual-ax', 'corTo'));   // a 1: Corrode 1, 1 at most
  s = at('dual', [n('dual', 'a1'), n('dual', 'ay')], [3]); put(s, 0); assert.equal(s.fight.fury, fx('dual-ay', 'fury'));
  s = at('dual', path('dual', 'a', 'y'), [3], { hp: 20 }); s.fight.hp = 10; put(s, 0);
  assert.equal(s.fight.hp, 10 - (3 + fx('dual-a3', 'low')) - 3);   // Twin Storm: the 1st hit 3 more to a foe at half health
  // v1.39.0 (#10): no Heavy Hilt; Blade Fence (b1) blocks 1 every use, Cross Guard 1 more.
  assert.deepEqual(D.newRun('RDN-00001').arts, []);
  s = at('dual', [n('dual', 'b1')], [4]); put(s, 0); assert.equal(s.fight.pBlock, fx('dual-b1', 'blk'));
  s = at('dual', [n('dual', 'b1'), n('dual', 'bx')], [4]); put(s, 0); assert.equal(s.fight.pBlock, fx('dual-b1', 'blk') + fx('dual-bx', 'blk'));
  s = at('dual', [n('dual', 'b1'), n('dual', 'by')], [5]); put(s, 0); assert.equal(dealt(s), 9, 'v1.65.0 Wide Grip: a 5 hits 5, then 4');
  assert.match(D.why(at('dual', [], [5]), 0, 0), /takes/);
  s = at('dual', path('dual', 'b', 'x'), []); s.fight.pBlock = 9;
  const ev = bite(s); assert.ok(ev.some((e) => e.k === 'parried' && e.n === fx('dual-b3', 'parry'))); assert.equal(dealt(s), fx('dual-b3', 'parry'));
});

test('v1.32.1 Long Sword: Heavy Tip, Quick Return (a pick: back in 3, a leap; v1.65.0), Long Throw, Daze; Wide Stance, High Guard, Low Cut, Two Stances', () => {
  assert.equal(M.node('long-a1').name, 'Heavy Tip I'); assert.equal(M.node('long-ax').name, 'Quick Return'); assert.equal(M.node('long-ay').name, 'Long Throw');
  let s = at('long', [n('long', 'a1')], [1]); put(s, 0); assert.equal(dealt(s), 6 + fx('long-a1', 'throw')); assert.equal(D.thrownLeft(s.fight, 0), D.THROW_BACK);
  s = at('long', [n('long', 'a1'), n('long', 'ay')], [1]); put(s, 0); assert.equal(dealt(s), 6 + fx('long-a1', 'throw') + fx('long-ay', 'throw')); assert.equal(s.fight.dodge, true);
  s = at('long', [], [2]); put(s, 0); assert.equal(dealt(s), 2);
  s = at('long', path('long', 'a', 'y'), [1]); put(s, 0); assert.equal(s.fight.fweak, fx('long-a3', 'tweak'));
  s = at('long', [n('long', 'a1'), n('long', 'ax')], [1]); put(s, 0); assert.equal(D.thrownLeft(s.fight, 0), D.THROW_BACK + fx('long-ax', 'back'));
  assert.equal(D.thrownLeft(s.fight, 0), 5);   // v1.86.0: back 6 without it, 5 with it (v1.65.0: 4 / 3)
});

test('v1.32.1 Quick Return is an exclusive pick: Long Throw shuts it ("Taken"), and a save cannot keep both', () => {
  assert.equal(M.node('long-ax').tier, 2); assert.equal(M.node('long-ax').pick, M.node('long-ay').pick);
  const st = M.clean({ pips: 999, earned: 999, own: ['long-a1', 'long-ay'], played: { warrior: true }, used: { long: true } });
  assert.match(M.cantBuy(st, { won: 0 }, 'long-ax'), /Taken: Long Throw/);
  assert.deepEqual(M.clean({ own: ['long-a1', 'long-ax', 'long-ay'] }).own, ['long-a1', 'long-ax', 'long-a2']);   // v1.85.0: an old save gets Heavy Tip II free
  assert.deepEqual(M.node('long-a3').any, ['long-ax', 'long-ay']);
});

test('v1.32.1 Quick Return leap: a throw turn takes a quarter of each hit (round up), block does not help; no chip without it', () => {
  // The rat's Bite on step 0 (4, +1 on floor 1): one hit of h.
  const h = D.intent(at('long', [], []).fight).n;
  assert.ok(h > 0);
  const qr = [n('long', 'a1'), n('long', 'ax')];
  // No block.
  let s = at('long', qr, [1]); put(s, 0); assert.equal(s.fight.leap, true); assert.equal(s.fight.dodge, false);
  assert.equal(D.incoming(s.fight), Math.ceil(h / 4));
  let ev = bite(s); let hu = ev.find((e) => e.k === 'hurt');
  assert.ok(hu && hu.leap); assert.equal(hu.n, Math.ceil(h / 4)); assert.equal(hu.blocked, 0); assert.equal(s.hp, 99 - Math.ceil(h / 4));
  assert.equal(s.fight.leap, false);   // the next turn is a normal turn
  // With block: block does not help, and it is kept.
  s = at('long', qr, [1]); s.fight.pBlock = 20; put(s, 0);
  ev = bite(s); hu = ev.find((e) => e.k === 'hurt');
  assert.equal(hu.n, Math.ceil(h / 4)); assert.equal(hu.blocked, 0); assert.equal(s.hp, 99 - Math.ceil(h / 4));
  // Round up: a hit of 5 deals 2, of 4 deals 1, of 9 deals 3.
  assert.equal(D.leapHit(5), 2); assert.equal(D.leapHit(4), 1); assert.equal(D.leapHit(9), 3); assert.equal(D.leapHit(1), 1);
  // Without Quick Return the throw is a full dodge (no chip), with or without other Javelin boxes.
  for (const own of [[], [n('long', 'a1')], path('long', 'a', 'y')]) {
    s = at('long', own, [1]); put(s, 0); assert.equal(s.fight.dodge, true); assert.ok(!s.fight.leap);
    assert.equal(D.incoming(s.fight), 0);
    ev = bite(s); assert.ok(ev.some((e) => e.k === 'dodged')); assert.ok(!ev.some((e) => e.k === 'hurt')); assert.equal(s.hp, 99);
  }
  // A non-throw turn with Quick Return: block works as usual.
  s = at('long', qr, [4]); s.fight.pBlock = 20; put(s, 0); ev = bite(s); hu = ev.find((e) => e.k === 'hurt');
  assert.ok(!hu.leap); assert.equal(hu.n, 0); assert.equal(s.hp, 99);
  // The preview says so.
  s = at('long', qr, [1]); assert.match(D.preview(s, 0, 0), /leap/);
});

test('v1.32.0 Long Sword Stance: Wide Stance, High Guard, Low Cut, Two Stances', () => {
  let s;
  const tot = 5 + fx('long-b1', 'tot');
  s = at('long', [n('long', 'b1')], [2]); put(s, 0); assert.equal(s.fight.pBlock, tot - 2);
  s = at('long', [n('long', 'b1'), n('long', 'bx')], [2]); put(s, 0); assert.equal(s.fight.pBlock, tot - 2 + fx('long-bx', 'blk'));
  s = at('long', [n('long', 'b1'), n('long', 'by')], [2]); put(s, 0); assert.equal(dealt(s), 2 + fx('long-by', 'add'));
  const add = fx('long-by', 'add'), less = fx('long-b3', 'less') || 0;
  s = at('long', path('long', 'b', 'y'), [2, 3]); put(s, 0); put(s, 1);
  const ca = fx('long-b3', 'add') || 0;
  assert.equal(dealt(s), 2 + add + ca + 3 + add + ca - less);
  assert.equal(s.fight.pBlock, (tot - 2) + (tot - 3 - less));
});

// v1.88.1 (user: 'I think I am getting 5 block each'): with Two Stances, two dice on the Long Sword in one turn each
// block by their own die (9 - die with Wide Stance I+II and High Guard), and the card text says the same numbers.
test('v1.88.1 Long Sword full Stance: 2 dice a turn, block per die, card text with the tree', () => {
  const st = ['long-b1', 'long-b2', 'long-bx', 'long-b3'];
  const tot = 5 + fx('long-b1', 'tot') + fx('long-b2', 'tot') + fx('long-bx', 'blk'), add = fx('long-bx', 'add') + fx('long-b3', 'add');
  let s = at('long', st, [2, 4]);
  assert.match(D.card(s.gear[0], s).text, new RegExp('^Deal \\{v\\}\\+' + add + ', block ' + tot + '\u2212\\{v\\}'));
  assert.equal(D.preview(s, 0, 0), 'Deal ' + (2 + add) + ', block ' + (tot - 2));
  put(s, 0); assert.equal(s.fight.pBlock, tot - 2); assert.equal(dealt(s), 2 + add);
  assert.equal(D.preview(s, 1, 0), 'Deal ' + (4 + add) + ', block ' + (tot - 4));
  put(s, 1); assert.equal(s.fight.pBlock, (tot - 2) + (tot - 4)); assert.equal(dealt(s), 2 + add + 4 + add);
  // Low Cut instead of High Guard; Square Stance++ (tot 6, +1); the throw text with Heavy Tip I+II, Long Throw, Daze.
  s = at('long', ['long-b1', 'long-b2', 'long-by', 'long-b3'], [2, 5]); put(s, 0); put(s, 1);
  assert.equal(s.fight.pBlock, (7 - 2) + (7 - 5)); assert.match(D.card(s.gear[0], s).text, /block 7\u2212\{v\}/);
  s = at('long', st, [3]); s.gear[0].up = 2; s.gear[0].path = 'B';
  assert.match(D.card(s.gear[0], s).text, new RegExp('deal \\{v\\}\\+' + (add + 1) + ', block ' + (tot + 1) + '\u2212\\{v\\}'));
  put(s, 0); assert.equal(s.fight.pBlock, tot + 1 - 3);
  const jav = ['long-a1', 'long-a2', 'long-ay', 'long-a3'], th = 6 + ['long-a1', 'long-a2', 'long-ay', 'long-a3'].reduce((a, id) => a + fx(id, 'throw'), 0);
  s = at('long', jav.concat(st), [1]);
  assert.match(D.card(s.gear[0], s).text, new RegExp('throw it for ' + (th + add) + ','));
  put(s, 0); assert.equal(dealt(s), th + add);
  assert.match(D.card(at('long', [], []).gear[0], at('long', [], [])).text, /^Deal \{v\}, block 5\u2212\{v\}\. A 1: throw it for 6,/);
});

test('v1.32.0 Fire Sword: Dry Wood, Blaze Up, Deep Burn, Embers; Flame Lick, Flash Point, Heat Ward, Ember Guard', () => {
  const cap1 = D.FIRE_MAX + fx('fire-a1', 'fireMax');
  let s = at('fire', [n('fire', 'a1')], [6]); s.fight.burn = 5;
  put(s, 0); assert.equal(s.fight.burn, Math.min(cap1, 8)); assert.equal(dealt(s), 8 - Math.min(cap1, 8));
  const cap2 = cap1 + fx('fire-ax', 'fireMax');
  s = at('fire', [n('fire', 'a1'), n('fire', 'ax')], [6]); s.fight.burn = cap2 - 2; put(s, 0); assert.equal(s.fight.burn, cap2); assert.equal(dealt(s), 1);
  s = at('fire', [n('fire', 'a1'), n('fire', 'ay')], []); s.fight.burn = 4; s.fight.foe = 'slime'; s.fight.step = 1;
  D.endTurn(s); assert.equal(dealt(s), Math.floor(4 * (1 + fx('fire-ay', 'burnX'))));   // burn deals more
  // Embers: a foe that dies burning passes half its burn on.
  s = at('fire', path('fire', 'a', 'x'), [6], { hp: 3 }); s.fight.burn = 5; s.fight.hp = 1; s.fight.foe = 'slime'; s.fight.step = 1;
  put(s, 0); D.endTurn(s); const eb = Math.min(8, D.FIRE_MAX + fx('fire-a1', 'fireMax') + fx('fire-ax', 'fireMax')), em = Math.floor(eb * fx('fire-a3', 'embers') / 4);
  assert.equal(s.embers, em); assert.equal(s.phase, 'reward');   // the burn on the foe that died, a quarter of it
  D.take(s, -1);
  D.startFight(s, 'rat', 0, false, false);
  assert.equal(s.fight.burn, em); assert.equal(s.embers, 0);
  const lick = fx('fire-b1', 'hit');
  s = at('fire', [n('fire', 'b1')], [2]); put(s, 0); assert.equal(dealt(s), lick); assert.equal(s.fight.burn, 1);
  s = at('fire', [n('fire', 'b1'), n('fire', 'bx')], [6]); s.fight.burn = 5; put(s, 0); assert.equal(dealt(s), Math.floor(3 * (1 + fx('fire-bx', 'spillX'))) + lick);
  s = at('fire', [n('fire', 'b1'), n('fire', 'by')], [2]); put(s, 0); assert.equal(s.fight.pBlock, fx('fire-by', 'blk'));
  s = at('fire', path('fire', 'b', 'y'), [2]); put(s, 0); assert.equal(s.fight.pBlock, fx('fire-by', 'blk') + fx('fire-b3', 'blk'));   // Heat Ward + Ember Guard
});

test('v1.32.0 Wolf Tooth: "your weapon"; the Fire Sword counts burn + hits; the Grudge Mace and Shove Shield count; not a Guardian dud with them', () => {
  assert.equal(D.ARTS.wolf.text, 'Heal 1 when your weapon deals 6 or more, once a turn.');
  let s = at('fire', [], [6]); s.arts.push('wolf'); s.hp = 50; s.fight.burn = 3;
  put(s, 0); assert.equal(s.hp, 50);   // 3 burn (2 fit + 1 hit): 3
  s = at('fire', [], [6]); s.gear[0].up = 2; s.gear[0].path = 'B'; s.arts.push('wolf'); s.hp = 50;   // v1.56.0 Singe Cut++: 3 burn + hit 2 = 5
  put(s, 0); assert.equal(s.hp, 50);
  s = at('fire', [], [6]); s.gear[0].up = 2; s.gear[0].path = 'B'; s.arts.push('wolf', 'edge'); s.hp = 50;   // 6: 4 burn + hit 2
  put(s, 0); assert.equal(s.hp, 51);
  s = at('mace', [], [4]); s.arts.push('wolf'); s.hp = 50; s.fight.grudge = 2;
  put(s, 0); assert.equal(s.hp, 51);
  s = at('bash', [], [3]); s.arts.push('wolf'); s.hp = 50; s.fight.pBlock = 3;
  put(s, 0); assert.equal(s.hp, 51);   // block 6, shove for 6
  s = at('tower', [], [6]); s.arts.push('wolf'); s.hp = 50; put(s, 0); assert.equal(s.hp, 50);
  // Offers: Wolf Tooth shows for the Mace and Shove Shield; for the Tower it is still a dud (Old Scar / +5 health).
  const seen = { mace: 0, tower: 0 };
  for (let i = 0; i < 200; i++) for (const w of ['mace', 'tower']) {
    const r = D.newRun(CODE[w] + '-' + String(10000 + i)); r.at = 5;
    D._offer(r, 'boss').forEach((o) => { if (o.t === 'art' && o.id === 'wolf') seen[w]++; });
  }
  assert.ok(seen.mace > 0); assert.equal(seen.tower, 0);
});

test('v1.32.0 Short Bow: Pin Shot, Light Draw, Extra Arrow, Rising Shots; Hit and Run, Barbs, Sidestep, Calm Shot', () => {
  let s = at('short', [n('short', 'a1'), n('short', 'ax')], [5, 5]); put(s, 0); assert.equal(s.fight.fweak, 1); s.fight.fweak = 0; put(s, 1); assert.equal(s.fight.fweak, 0);   // the 1st shot only
  s = at('short', [n('short', 'a1')], [4]); put(s, 0); assert.ok(!s.fight.fweak);   // v1.132.0: a 5 or more only (was 4)
  s = at('short', [n('short', 'a1'), n('short', 'ax')], [5]); put(s, 0); assert.equal(dealt(s), Math.max(1, 5 + D.BOW_PLUS.short - fx('short-ax', 'five')));   // it_f091cdc6: 1 at least
  s = at('short', [n('short', 'a1'), n('short', 'ay')], [3, 3, 3]); [0, 1, 2].forEach((d) => put(s, d, 0));
  assert.equal(dealt(s), 3 * (3 + D.BOW_PLUS.short) - (fx('short-ay', 'less') || 0));   // a 3rd shot (Short Bow+: a 4th), 1 less
  s = at('short', path('short', 'a', 'x'), [2, 5]); put(s, 0); put(s, 1); assert.equal(dealt(s), Math.max(1, 2 + D.BOW_PLUS.short) + Math.max(1, 5 + D.BOW_PLUS.short - fx('short-ax', 'five') + (5 >= fx('short-a3', 'at') ? fx('short-a3', 'atAdd') : 0)));   // v1.132.0: each shot -1, Light Draw's 5 deals 0
  s = at('short', [n('short', 'b1')], [2, 2]); put(s, 0); put(s, 1); assert.equal(s.fight.pBlock, fx('short-b1', 'blk1'));
  s = at('short', [n('short', 'b1')], [3, 2]); put(s, 0); put(s, 1); assert.equal(s.fight.pBlock, 0, 'v1.67.0 Hit and Run: a 1st shot of 3 blocks nothing');
  s = at('short', [n('short', 'b1'), n('short', 'bx')], [3]); put(s, 0); assert.ok(!s.fight.corrode, 'Barbs: a 3 shot never rolls');
  s = at('short', [n('short', 'b1'), n('short', 'by')], [3]); put(s, 0); assert.ok(!s.fight.evade, 'Sidestep: a 3 shot never rolls');
  s = at('short', path('short', 'b', 'x'), []); s.fight.dice = [{ v: 3, on: -1, aim: true }]; put(s, 0); assert.equal(dealt(s), 3 + D.BOW_PLUS.short + fx('short-b3', 'aim'));
});

// it_84c2660a (the user's numbers): each roll is its own, seeded by the run (D._wRoll on a copy says what the next one is).
const nextRoll = (s) => { const c = JSON.parse(JSON.stringify(s)); return D._wRoll(c, c.fight); };
test('it_84c2660a Sidestep: a 4 shot, 25% to Duck (it_98214902, the user unlocked it: was 30%); Barbs: a 1-2 shot, 50% to Corrode +1, stacks to the cap', () => {
  assert.equal(M.node('short-by').fx.duck4, 25); assert.equal(M.node('short-bx').fx.barbs, 50);
  let ducks = 0, cors = 0;
  for (let k = 0; k < 200; k++) {
    let s = at('short', [n('short', 'b1'), n('short', 'by')], [4]); s.seed += k;
    const r = nextRoll(s), ev = put(s, 0).ev;
    assert.equal(!!s.fight.evade, r < 0.25, 'Sidestep follows the seeded roll');
    if (s.fight.evade) { ducks++; assert.ok(ev.some((e) => e.k === 'evade' && e.side)); }
    s = at('short', [n('short', 'b1'), n('short', 'bx')], [k % 2 ? 1 : 2]); s.seed += k; s.fight.corrode = 1;
    const r2 = nextRoll(s); put(s, 0);
    assert.equal(s.fight.corrode, r2 < 0.5 ? 2 : 1, 'Barbs stacks on Corrode 1');
    if (r2 < 0.5) cors++;
  }
  assert.ok(ducks > 30 && ducks < 70, 'about 25%: ' + ducks); assert.ok(cors > 75 && cors < 125, 'about 50%: ' + cors);
  // same code, same rolls
  const a = at('short', [n('short', 'b1'), n('short', 'by')], [4, 4]), b = at('short', [n('short', 'b1'), n('short', 'by')], [4, 4]);
  put(a, 0); put(a, 1); put(b, 0); put(b, 1); assert.equal(a.fight.evade, b.fight.evade); assert.equal(a.fight.wr, 2, 'two 4 shots: two rolls');
  // the cap
  for (let k = 0; k < 20; k++) { const c = at('short', [n('short', 'b1'), n('short', 'bx')], [1]); c.seed += k; c.fight.corrode = D.CORRODE_MAX; put(c, 0); assert.equal(c.fight.corrode, D.CORRODE_MAX); }
});

test('it_84c2660a Spill Shot: a 6 spills, hits of 1 and 2 (+ and ++); a Nock lands on the 1st hit', () => {
  for (const up of [true, 2]) {
    const s = at('short', [], [6]); s.gear[0].up = up; s.gear[0].path = 'A';
    const ev = put(s, 0).ev.find((e) => e.k === 'dmg'); assert.equal(ev.n, 3); assert.equal(ev.hits, 2); assert.equal(dealt(s), 3, 'up ' + up);
  }
  const s = at('short', [], [6]); s.gear[0].up = true; s.gear[0].path = 'A'; s.fight.nock = { n: 4, until: s.fight.turn };
  put(s, 0); assert.equal(dealt(s), 4 + 2, 'each hit is 2; the 1st -2 +4 Nock = 4 (alone: 0, so 1), the 2nd 2');
});

test('v1.32.0 Long Bow: Heavy String, Full Draw, Quick Draw, Through Shot; Ready Nock, Bleeding Arrow, Pinning Arrow, Quiver of Four', () => {
  const more = D.LB_MORE[0], full1 = fx('longbow-a1', 'full'), L = D.BOW_PLUS.longbow;   // it_e5eda82b: the 1st die -1
  let s = at('longbow', [n('longbow', 'a1')], [3, 2, 2]); put(s, 0); put(s, 1, 0); assert.equal(dealt(s), 3 + L + more); put(s, 2, 0); assert.equal(dealt(s), 3 + L + 2 * more + full1);
  s = at('longbow', [n('longbow', 'a1'), n('longbow', 'ax')], [3, 2, 2]); put(s, 0); put(s, 1, 0); put(s, 2, 0); assert.equal(dealt(s), 3 + L + 2 * more + full1 + fx('longbow-ax', 'full'));
  s = at('longbow', [n('longbow', 'a1'), n('longbow', 'ay')], [3, 2, 2]); put(s, 0); assert.equal(dealt(s), 3 + L + fx('longbow-ay', 'single')); put(s, 1, 0); assert.equal(D.why(s, 2, 0), '');
  s = at('longbow', path('longbow', 'a', 'x'), [3, 2]); s.fight.block = 9; put(s, 0); assert.equal(dealt(s), 3 + L); assert.equal(s.fight.block, 9);   // the 1st die through the guard
  s = at('longbow', [n('longbow', 'b1')], [3, 1]); put(s, 1, 'nock'); put(s, 0); assert.equal(dealt(s), 3 + L + 1 + fx('longbow-b1', 'nock'));
  s = at('longbow', [n('longbow', 'b1'), n('longbow', 'bx')], [3, 2]); put(s, 0); put(s, 1, 0); assert.equal(s.fight.corrode, 1);   // once a shot
  s = at('longbow', [n('longbow', 'b1'), n('longbow', 'by')], [6, 6, 2]); s.gear[0].up = true; put(s, 0); assert.ok(!s.fight.fweak); put(s, 1, 0);
  assert.equal(s.fight.fweak, fx('longbow-by', 'weak10'));   // v1.56.0 Weighted Draw: 6 -1 + half of 6 = 8 (it_e5eda82b)
  s = at('longbow', path('longbow', 'b', 'x'), [1, 1, 1, 1]); [0, 1, 2, 3].forEach((d) => put(s, d, 0)); assert.equal(dealt(s), Math.max(0, 1 + L) + 3);
});

test('v1.32.0 Crossbow: Oiled Crank, Heavy Bolt, Light Bolt, Second Bolt; Steady Aim, Pinning Bolt, Barbed Bolt, Last Bolt', () => {
  assert.equal(M.apply(D.newRun('RAXN-00001'), [n('cross', 'a1')]).arts.indexOf('crank'), -1);
  let s = at('cross', [n('cross', 'a1'), n('cross', 'ax')], [6]); put(s, 0); assert.equal(dealt(s), 6 + D.BOW_PLUS.cross + fx('cross-ax', 'six'));
  s = at('cross', [n('cross', 'a1'), n('cross', 'ay')], [3]); put(s, 0); assert.equal(dealt(s), 3 + D.BOW_PLUS.cross);
  s = at('cross', path('cross', 'a', 'y'), [4, 4]); put(s, 0); put(s, 1); assert.equal(dealt(s), 4 + D.BOW_PLUS.cross + Math.max(0, 4 + D.BOW_PLUS.cross - fx('cross-a3', 'less')));   // v1.132.0: 7 less
  s = at('cross', [n('cross', 'b1')], []); s.fight.dice = [{ v: 4, on: -1, aim: true }]; put(s, 0); assert.equal(dealt(s), 4 + D.BOW_PLUS.cross + fx('cross-b1', 'aim'));
  s = at('cross', [n('cross', 'b1'), n('cross', 'bx')], [4, 6]); put(s, 0); assert.equal(s.fight.fweak, fx('cross-bx', 'pin'));   // it_e5eda82b: the 1st bolt a turn only
  s = at('cross', [n('cross', 'b1'), n('cross', 'by')], [4]); put(s, 0); assert.equal(s.fight.corrode, 1);
  s = at('cross', path('cross', 'b', 'x'), [4], { hp: 20 }); s.fight.hp = 10; put(s, 0); assert.equal(s.fight.hp, 10 - 4 - D.BOW_PLUS.cross - fx('cross-b3', 'low'));
});

test('v1.32.0 Acid Bow: Strong Acid, Eat Through, Acid Pool, Dissolve; Sharp Tip, Weakening Acid, Fumes, Twin Vials', () => {
  const cap = D.CORRODE_MAX + fx('acid-a1', 'corMax');
  let s = at('acid', [n('acid', 'a1')], [5]); s.fight.corrode = cap - 1; put(s, 0); assert.equal(s.fight.corrode, cap);
  s = at('acid', [], [5]); s.fight.corrode = 5; put(s, 0); assert.equal(s.fight.corrode, 5);
  s = at('acid', [n('acid', 'a1'), n('acid', 'ax')], [5]); s.fight.block = 9; put(s, 0); assert.equal(dealt(s), 2);   // v1.132.0: half round down
  s = at('acid', [n('acid', 'a1'), n('acid', 'ay')], []); s.fight.corrode = 5; s.fight.foe = 'slime'; s.fight.step = 1;
  const ev = D.endTurn(s); assert.ok(ev.some((e) => e.k === 'zap' && e.n === 2)); assert.equal(dealt(s), 2);
  s = at('acid', path('acid', 'a', 'y'), [5]); put(s, 0); assert.equal(s.fight.corrode, 1 + fx('acid-a3', 'cor'));
  s = at('acid', [n('acid', 'b1')], [5]); put(s, 0); assert.equal(dealt(s), 2 + (5 >= fx('acid-b1', 'at') ? fx('acid-b1', 'atAdd') : 0));   // v1.132.0: half round down; Sharp Tip on a 5+
  s = at('acid', [n('acid', 'b1')], [3]); put(s, 0); assert.equal(dealt(s), 1, 'v1.132.0: half of 3, round down');
  s = at('acid', [n('acid', 'b1'), n('acid', 'bx')], [5, 5]); s.fight.corrode = 4; put(s, 0); assert.equal(s.fight.fweak, fx('acid-bx', 'weakC'));   // v1.132.0: Corrode 5+ (was 3+)
  s = at('acid', [n('acid', 'b1'), n('acid', 'by')], [5]); put(s, 0); assert.equal(s.fight.pBlock, fx('acid-by', 'blk1'));
  s = at('acid', path('acid', 'b', 'y'), [5, 3]); put(s, 0); put(s, 1); assert.equal(s.fight.corrode, 2);
});

test('v1.32.0 Oak Well: Deep Roots, Sap Flow, Oak Hide, Old Growth; Frost Bark, Deep Frost, Static Lance, Storm Oak', () => {
  let s = at('oak', [n('oak', 'a1')], []); assert.equal(D.manaMax(s.fight), D.MANA_MAX + fx('oak-a1', 'manaMax'));
  const lo = fx('oak-ax', 'low12');
  s = at('oak', [n('oak', 'a1'), n('oak', 'ax')], [1, 2, 3], { mana: 0 }); put(s, 0); put(s, 1, 0); put(s, 2, 0); assert.equal(s.fight.mana, (2 + lo) + (3 + lo) + 4);
  s = at('oak', [n('oak', 'a1'), n('oak', 'ay')], [1], { mana: 0 }); put(s, 0); assert.equal(s.fight.aura, fx('oak-ay', 'bark1')); assert.equal(s.fight.mana, 2);
  const g = M.apply(D.newRun('RMO-48213'), path('oak', 'a', 'x')); D.enter(g, 0); assert.equal(g.fight.mana, fx('oak-a3', 'mstart'));
  s = at('oak', [n('oak', 'b1')], [], { mana: 10 }); assert.equal(D.spellCost(s, gi(s, 'lance')), 6 - fx('oak-b1', 'lanceCost'));
  s = at('oak', [n('oak', 'b1'), n('oak', 'bx')], [], { mana: 10 }); cast(s, 'lance'); assert.equal(s.fight.chill, 1 + fx('oak-bx', 'lanceChill'));
  s = at('oak', [n('oak', 'b1'), n('oak', 'by')], [], { mana: 10 }); cast(s, 'lance'); assert.equal(s.fight.shock, fx('oak-by', 'lanceShock'));
  s = at('oak', path('oak', 'b', 'y'), [], { mana: 10 }); assert.equal(D.spellCost(s, gi(s, 'lance')), 6 - fx('oak-b1', 'lanceCost'));
});

test('v1.32.0 Fire Well: Hot Coals, Big Fireball, Quick Fireball, Coal Bed; Thick Coat, Hot Coat, Ember Coat, Coat of Flames', () => {
  let s = at('firestaff', [n('firestaff', 'a1')], [], { mana: 15 }); s.fight.burn = 4; cast(s, 'fireball'); assert.equal(s.fight.burn, D.FIRE_MAX + fx('firestaff-a1', 'fireMax'));
  s = at('firestaff', [n('firestaff', 'a1'), n('firestaff', 'ax')], [], { mana: 15 }); cast(s, 'fireball'); assert.equal(dealt(s), D.SPELL.fireball[0] + fx('firestaff-ax', 'fbAdd'));
  const need = 15 - fx('firestaff-ay', 'fbNeed');
  s = at('firestaff', [n('firestaff', 'a1'), n('firestaff', 'ay')], [], { mana: need }); assert.equal(D.fireNeed(s), need); assert.equal(D.cantCast(s, gi(s, 'fireball')), '');
  s = at('firestaff', path('firestaff', 'a', 'x'), [], { mana: 15 }); s.fight.burn = 4; cast(s, 'fireball'); assert.equal(s.fight.burn, D.FIRE_MAX + fx('firestaff-a1', 'fireMax') + fx('firestaff-a3', 'fireMax'));
  s = at('firestaff', [n('firestaff', 'b1')], [], { mana: 10 }); cast(s, 'flame'); assert.equal(s.fight.aura, D.SPELL.flame[0] + fx('firestaff-b1', 'coatAura'));
  s = at('firestaff', [n('firestaff', 'b1'), n('firestaff', 'bx')], [], { mana: 10 }); assert.equal(D.flameBurn(s), 2 + fx('firestaff-bx', 'coatBurn'));
  s = at('firestaff', [n('firestaff', 'b1'), n('firestaff', 'by')], [], { mana: 10 }); assert.equal(D.spellCost(s, gi(s, 'flame')), 3 - fx('firestaff-by', 'coatCost'));
  s = at('firestaff', path('firestaff', 'b', 'x'), [], { mana: 15 }); cast(s, 'flame'); cast(s, 'flame'); cast(s, 'flame'); assert.ok(D.cantCast(s, gi(s, 'flame')));
  s = at('firestaff', [], [], { mana: 15 }); cast(s, 'flame'); cast(s, 'flame'); assert.ok(D.cantCast(s, gi(s, 'flame')));
});

test('v1.32.0 Rune Well: Deep Cold, Cold Bite, Cold Grip, Sharp Frost; Rune Ward, Cheap Ward, Frost Skin, Cold Aura', () => {
  let s = at('rune', [n('rune', 'a1')], []); assert.equal(D.chillMax(s), D.CHILL_MAX + 1 + fx('rune-a1', 'chillMax'));
  s = at('rune', [n('rune', 'a1'), n('rune', 'ax')], []); s.fight.chill = 3; s.fight.foe = 'slime'; s.fight.step = 1;
  D.endTurn(s); assert.equal(dealt(s), Math.floor(3 * fx('rune-ax', 'bite') / 2));   // 1 for each 2 Chill
  s = at('rune', [n('rune', 'a1'), n('rune', 'ay')], [], { mana: 10 }); cast(s, 'chill'); assert.equal(s.fight.chill, 1 + fx('rune-ay', 'handChill'));
  s = at('rune', path('rune', 'a', 'x'), [], { mana: 10 }); s.fight.chill = 3; cast(s, 'lance'); assert.equal(dealt(s), D.SPELL.lance[0] + 3 * fx('rune-a3', 'lancePer'));
  s = at('rune', [n('rune', 'b1')], [], { mana: 10 }); cast(s, 'ward'); assert.equal(s.fight.aura, D.SPELL.ward[0] + fx('rune-b1', 'wardAdd'));
  s = at('rune', [n('rune', 'b1'), n('rune', 'bx')], [], { mana: 10 }); assert.equal(D.spellCost(s, gi(s, 'ward')), 4 - fx('rune-bx', 'wardCost'));
  s = at('rune', [n('rune', 'b1'), n('rune', 'by')], [], { mana: 10 }); cast(s, 'ward'); assert.equal(s.fight.chill, fx('rune-by', 'wardChill'));
  s = at('rune', path('rune', 'b', 'x'), []); s.fight.aura = 9; bite(s); assert.equal(s.fight.chill, fx('rune-b3', 'auraChill'));
});

test('v1.32.0 Storm Well: Live Wire, Held Charge, Chain Arc, Storm Ward; Thick Blood, Blood Rite, Blood Mana, Blood Debt', () => {
  let s = at('storm', [n('storm', 'a1')], [], { mana: 10 }); cast(s, 'spark'); assert.equal(dealt(s), D.SPELL.spark[0] + fx('storm-a1', 'joltAdd'));
  s = at('storm', [n('storm', 'a1'), n('storm', 'ax')], [], { mana: 10 }); s.fight.shock = 3; s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s); assert.equal(s.fight.shock, 1);
  s = at('storm', [n('storm', 'a1'), n('storm', 'ay')], [], { mana: 10 }); cast(s, 'arc'); assert.equal(dealt(s), 2); s.fight.shock = D.CHAIN_AT - 2; s.fight.uses = {}; let d0 = dealt(s); cast(s, 'arc'); assert.equal(dealt(s) - d0, 2 * (D.CHAIN_AT - 1), '2 hits below Shock 5');   // v1.65.0
  s.fight.shock = D.CHAIN_AT - 1; s.fight.uses = {}; s.fight.mana = 10; d0 = dealt(s); cast(s, 'arc'); assert.equal(dealt(s) - d0, 3 * D.CHAIN_AT);   // 3 hits from Shock 5
  s = at('storm', [n('storm', 'b1')], [], { mana: 15 }); cast(s, 'spark'); cast(s, 'spark'); cast(s, 'arc'); assert.equal(s.hp, 99 - (D.BLOOD_MAX - fx('storm-b1', 'bloodMax')));
  s = at('storm', [n('storm', 'b1'), n('storm', 'bx')], [], { mana: 10 }); cast(s, 'spark'); assert.equal(s.fight.aura, fx('storm-bx', 'bloodAura'));
  s = at('storm', [n('storm', 'b1'), n('storm', 'by')], [], { mana: 10 }); cast(s, 'spark'); assert.equal(s.fight.mana, 10 - 2 + fx('storm-by', 'bloodMana'));
  s = at('storm', path('storm', 'b', 'x'), [], { mana: 10 }); cast(s, 'spark'); assert.equal(dealt(s), D.SPELL.spark[0] + fx('storm-b3', 'bloodHit'));   // Blood Pact
  s = at('storm', path('storm', 'a', 'x'), [], { mana: 10 }); cast(s, 'ward'); assert.equal(s.fight.aura, D.SPELL.ward[0] + fx('storm-a3', 'wardAdd'));   // Storm Ward
});

test('v1.32.0 Tower Shield: Light Plate, Bulwark, Spiked Wall, Fortress; Shield Edge, Grudge Wall, Low Wall, Twin Walls', () => {
  const G = D.GTUNE, blk = (v) => Math.max(1, v + G.tower);   // the Tower Shield's block for a die (v1.30.1: the die -3, 1 at least)
  assert.equal(M.apply(D.newRun('RGT-00001'), [n('tower', 'a1')]).arts.indexOf('plate'), -1);
  let s = at('tower', [n('tower', 'a1'), n('tower', 'ax')], [6]); put(s, 0); assert.equal(s.fight.pBlock, blk(6) + fx('tower-ax', 'blk'));
  s = at('tower', [n('tower', 'a1'), n('tower', 'ay')], [6]); put(s, 0); assert.equal(s.fight.thorns, G.towerThorns + fx('tower-ay', 'thorns'));   // v1.132.0: base Thorns on a 6
  s = at('tower', path('tower', 'a', 'x'), [6]); put(s, 0); s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s);
  assert.equal(s.fight.pBlock, Math.min(G.holdMax, blk(6) + fx('tower-ax', 'blk')));   // Fortress: the block left stays
  const edge = fx('tower-b1', 'hit');
  s = at('tower', [n('tower', 'b1')], [4]); put(s, 0); assert.equal(dealt(s), Math.max(0, edge - 1));   // Heavy Plate: 1 less a hit
  s = at('tower', [n('tower', 'b1'), n('tower', 'bx')], [4]); s.fight.grudge = 8; put(s, 0); assert.equal(dealt(s), edge + Math.floor(8 * fx('tower-bx', 'ghalf') / 4) - 1); assert.equal(s.fight.grudge, 8);
  s = at('tower', [n('tower', 'b1'), n('tower', 'by')], [3]); put(s, 0); assert.equal(s.fight.pBlock, blk(3) + fx('tower-by', 'blk'));
  assert.match(D.why(at('tower', [], [3]), 0, 0), /takes/);
  s = at('tower', path('tower', 'b', 'y'), [6, 6]); put(s, 0); put(s, 1); assert.equal(s.fight.pBlock, blk(6) + fx('tower-by', 'blk') + Math.max(0, blk(6) + fx('tower-by', 'blk') - fx('tower-b3', 'less')));
});

test('v1.32.0 Spiked Shield: Long Spikes, Deep Spikes, Sting Back, Iron Briar; Wide Shield, Firm Stand, Barbed Rim, Double Spike', () => {
  const G = D.GTUNE, th = (v) => v + G.spiked;   // v1.30.1: Thorns the die +1, block 1 (v1.132.0: Thorns the die -1, no block)
  const cap = D.cls('guardian').thornsMax + fx('spiked-a1', 'thornsMax');
  let s = at('spiked', [n('spiked', 'a1')], [3, 3, 3]); for (let d = 0; d < 3; d++) { s.fight.uses = {}; put(s, d); }
  assert.equal(s.fight.thorns, Math.min(cap, th(3)), 'v1.132.0: Thorns from the 1st Spiked die a turn only');
  for (let d = 0; d < 3; d++) { s.fight.turn++; s.fight.uses = {}; s.fight.dice = [{ v: 3, on: -1 }]; put(s, 0); }
  assert.equal(s.fight.thorns, Math.min(cap, 4 * th(3)), 'a new turn: Thorns again');
  s = at('spiked', [n('spiked', 'a1'), n('spiked', 'ax')], [1]); put(s, 0); assert.equal(s.fight.thorns, th(1) + fx('spiked-ax', 'thorns'));
  s = at('spiked', [n('spiked', 'a1'), n('spiked', 'ay')], []); s.fight.thorns = 2; bite(s); assert.equal(dealt(s), 2 + fx('spiked-ay', 'thornsX'));
  s = at('spiked', path('spiked', 'a', 'x'), []); s.fight.thorns = 3; s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s); assert.equal(s.fight.thorns, 3);
  s = at('spiked', [n('spiked', 'b1')], [4]); put(s, 0); assert.equal(s.fight.thorns, Math.min(D.cls('guardian').thornsMax, th(4))); assert.equal(s.fight.pBlock, G.spikedBlock + fx('spiked-b1', 'blk'));
  assert.match(D.why(at('spiked', [], [4]), 0, 0), /takes/);
  s = at('spiked', [n('spiked', 'b1'), n('spiked', 'bx')], [2]); put(s, 0); assert.equal(s.fight.pBlock, G.spikedBlock + fx('spiked-b1', 'blk') + fx('spiked-bx', 'blk'));
  s = at('spiked', [n('spiked', 'b1'), n('spiked', 'by')], [2]); put(s, 0); assert.equal(dealt(s), fx('spiked-by', 'hit'));
  // v1.137.0: a later Spiked die a turn blocks G.spikedLate (1; was 0) on top of the tree's block.
  s = at('spiked', path('spiked', 'b', 'y'), [2, 2]); put(s, 0); put(s, 1); assert.equal(s.fight.pBlock, 2 * (G.spikedBlock + fx('spiked-b1', 'blk') + fx('spiked-by', 'blk')) + G.spikedLate);
  assert.equal(s.fight.thorns, th(2) + fx('spiked-by', 'thorns'), 'v1.132.0: the 2nd die gives its block, no Thorns (Barbed Rim\u2019s too)');
});

test('v1.32.0 Grudge Mace: Long Grudge, Keep Some, Heavy Head, Rage Start; Iron Cap, Stun Blow, Brace Swing, Second Swing', () => {
  let s = at('mace', [n('mace', 'a1')], []); assert.equal(D.grudgeMax(s), D.cls('guardian').grudgeMax + fx('mace-a1', 'grudgeMax'));
  s = at('mace', [n('mace', 'a1'), n('mace', 'ax')], [2]); s.fight.grudge = 7; put(s, 0); assert.equal(s.fight.grudge, 3); assert.equal(dealt(s), 9 + Math.floor(7 * D.GTUNE.maceX));   // v1.37.0 Grudge x1.5
  s = at('mace', [n('mace', 'a1'), n('mace', 'ay')], [2]); s.fight.grudge = 7; put(s, 0); assert.equal(dealt(s), 2 + 7 + 3 + Math.floor(7 * D.GTUNE.maceX));
  const g = M.apply(D.newRun('RGM-48213'), path('mace', 'a', 'x')); D.enter(g, 0); assert.equal(g.fight.grudge, D.cls('guardian').grudgeStart + fx('mace-a3', 'gstart'));
  const add = 0;
  s = at('mace', [n('mace', 'b1')], [6]); put(s, 0); assert.equal(dealt(s), 6 + fx('mace-b1', 'six'));
  s = at('mace', [n('mace', 'b1'), n('mace', 'bx')], [5]); s.fight.grudge = 12 - 5 - add; put(s, 0); assert.equal(s.fight.fweak, fx('mace-bx', 'weak12'));
  s = at('mace', [n('mace', 'b1'), n('mace', 'bx')], [5]); put(s, 0); assert.ok(!s.fight.fweak);
  s = at('mace', [n('mace', 'b1'), n('mace', 'by')], [2]); put(s, 0); assert.equal(s.fight.pBlock, fx('mace-by', 'blk'));
  s = at('mace', path('mace', 'b', 'y'), [2, 3]); put(s, 0); put(s, 1); assert.equal(dealt(s), (2 + add) + Math.max(0, 3 + add - fx('mace-b3', 'less')));
});

test('v1.32.0 Shove Shield: Hard Shove, Firm Grip, Spiked Edge, Shield Rush; Wide Shove, Stack Up, Grudge Shove, Held Wall', () => {
  const s6 = fx('bash-a1', 'shove6'), add = 0;
  let s = at('bash', [n('bash', 'a1')], [3]); put(s, 0); assert.equal(dealt(s), 3);
  s = at('bash', [n('bash', 'a1')], [3]); s.fight.pBlock = 3; put(s, 0); assert.equal(dealt(s), 6 + s6);   // a shove of 6+
  s = at('bash', [n('bash', 'a1'), n('bash', 'ax')], [3]); s.fight.pBlock = 7; put(s, 0); assert.equal(s.fight.pBlock, Math.floor(10 * (1 - D.GTUNE.shoveSpend + fx('bash-ax', 'spend'))));   // 40% used
  s = at('bash', [n('bash', 'a1'), n('bash', 'ay')], [3]); put(s, 0); assert.equal(s.fight.thorns, fx('bash-ay', 'thorns'));
  s = at('bash', path('bash', 'a', 'y'), [3]); s.fight.pBlock = 3; put(s, 0); assert.equal(dealt(s), 6 + fx('bash-a1', 'shove6') + fx('bash-a3', 'shove6'));   // Shield Rush
  s = at('bash', [n('bash', 'b1')], [4]); put(s, 0); assert.equal(dealt(s), 4);
  s = at('bash', [n('bash', 'b1'), n('bash', 'bx')], [2]); put(s, 0); assert.equal(dealt(s), 2 + fx('bash-bx', 'blk'));
  s = at('bash', [n('bash', 'b1'), n('bash', 'by')], [2]); s.fight.grudge = 8; put(s, 0); assert.equal(dealt(s), 2 + Math.floor(8 * fx('bash-by', 'ghalf') / 4)); assert.equal(s.fight.grudge, 8);
  s = at('bash', path('bash', 'b', 'x'), [3]); put(s, 0); const left = s.fight.pBlock; s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s); assert.equal(s.fight.pBlock, left); assert.ok(left > 0);
});

test('v1.32.0 class trees: Warrior (Rage Guard, Short Fuse, Simmer, Thick Skin, Big Shield, Sharp Cleaver, Catch Breath)', () => {
  let s = at('sword', ['w-start', 'w-rg'], [3]); s.fight.fury = 2; put(s, 0); assert.equal(s.fight.pBlock, 2 * M.node('w-rg').fx.furyBlk);
  s = at('sword', ['w-start', 'w-sf', 'w-lf'], []); assert.equal(D.furyMax(s), D.FURY_MAX + 1); assert.equal(s.fight.fury, 2);   // Short Fuse start +1; v1.85.0 Long Fuse cap +1
  s = at('sword', ['w-start', 'w-rg', 'w-sim', 'w-cap'], [3]); s.fight.fury = 3; put(s, 0); assert.equal(s.fight.fury, 1);   // Simmer II: half
  s = at('sword', ['w-start', 'w-rg', 'w-sim'], [3]); s.fight.fury = 4; put(s, 0); assert.equal(s.fight.fury, 1);   // v1.85.0 Simmer I: a quarter
  assert.equal(M.apply(D.newRun('RSN-00001'), ['w-hp', 'w-hp2']).maxHp, 24 + 2);
  s = at('sword', ['w-hp', 'w-sh'], [4]); put(s, 0, 'shield'); assert.equal(s.fight.pBlock, 4);
  s = at('sword', ['w-hp', 'w-cl'], [5]); put(s, 0, 'cleaver'); assert.deepEqual(s.fight.dice.slice(1).map((x) => x.v), [3, 4]);
  s = at('sword', ['w-hp', 'w-cl', 'w-wind'], [6], { hp: 1 }); s.hp = 50; s.fight.hp = 1; put(s, 0); assert.equal(s.hp, 50 + D.WIN_HEAL + M.node('w-wind').fx.winHeal);   // v1.35.0: a win heals nothing, Catch Breath 1
});

test('v1.32.0 class trees: Archer (Sure Aim, Twin Aim, Opening Shot, Light Boots, First Snare, Quick Trap, Catch Breath)', () => {
  let s = at('short', ['a-aim', 'a-up'], [4, 2]); D.aim(s, 0); s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s);
  assert.deepEqual(s.fight.dice.filter((x) => x.aim).map((x) => x.v), [5]);
  s = at('short', ['a-aim', 'a-two'], [4, 3, 2, 1]); D.aim(s, 0); D.aim(s, 1); s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s);
  s.fight.dice.push({ v: 6, on: -1 }, { v: 6, on: -1 }); const k = s.fight.dice.length;
  assert.ok(D.aim(s, k - 1)); assert.ok(D.aim(s, k - 2));   // a 2nd Aim again this turn
  s = at('short', ['a-aim', 'a-up', 'a-cap', 'a-cap2'], [2, 2]); put(s, 0); put(s, 1); assert.equal(dealt(s), 2 + 2 + D.BOW_PLUS.short + Math.max(1, 2 + D.BOW_PLUS.short));   // it_f091cdc6: the 2nd shot 1 at least   // v1.132.0: each shot -1; v1.66.0: first 2 (v1.85.0: I + II)
  s = at('short', ['a-duck', 'a-hp', 'a-qd'], [6]); assert.equal(s.fight.fweak, 1, 'v1.37.0 First Snare (was Deep Duck): the foe starts Weak 1'); put(s, 0, 'dodge'); assert.equal(s.fight.pBlock, 1);   // Low Duck 1
  s = at('short', ['a-hp', 'a-qt', 'a-snare'], [1]); put(s, 0, 'trap'); assert.equal(D.coolLeft(s.fight, gi(s, 'trap')), 2);
  s = at('short', [], [1]); put(s, 0, 'trap'); assert.equal(D.coolLeft(s.fight, gi(s, 'trap')), 3);
});

test('v1.32.0 class trees: Mage (Clear Mind, Overflow, First Word, Warm Robe, Aura Start, Herbal, Catch Breath)', () => {
  let s = at('oak', ['m-start', 'm-ink', 'm-ink2'], [], { mana: 10 }); assert.equal(D.spellCost(s, gi(s, 'lance')), 6 - 3);
  cast(s, 'lance'); assert.equal(D.spellCost(s, gi(s, 'lance')), 6);
  s = at('oak', ['m-start', 'm-ovf'], [4], { mana: 14 }); put(s, 0); assert.equal(s.fight.mana, 15); assert.equal(s.fight.aura, 2);   // 5 mana, 1 fits: half of 4 as Aura
  s = at('oak', ['m-start', 'm-ovf', 'm-cap'], [], { mana: 12 }); s.fight.inked = true; assert.equal(D.spellCost(s, gi(s, 'lance')), 5); cast(s, 'lance'); assert.equal(D.spellCost(s, gi(s, 'lance')), 6);
  const g = M.apply(D.newRun('RMO-48213'), ['m-hp', 'm-as', 'm-as2']); D.enter(g, 0); assert.equal(g.fight.aura, 3);
  s = at('oak', ['m-hp', 'm-hb'], [3]); s.gear.push({ id: 'herbs', up: false }); s.hp = 50; put(s, 0, 'herbs'); assert.equal(s.hp, 50 + D.herbsHeal(D.card({ id: 'herbs' }), 3, 1) + 1);
});

test('v1.32.0 class trees: Guardian (Cold Spite, Spite Wall, Old Wounds, Thick Hide, Quick Taunt, Broad Shield, Catch Breath)', () => {
  let s = at('tower', ['g-start', 'g-cs'], []); const g0 = s.fight.grudge; s.fight.pBlock = 9; bite(s); assert.equal(s.fight.grudge, Math.min(D.grudgeMax(s), g0 + D.GTUNE.grudgeHit + 1));
  s = at('tower', ['g-start', 'g-sw'], []); assert.equal(s.fight.pBlock, M.node('g-sw').fx.block);   // Spite Wall: block on turn 1
  s = at('tower', ['g-start', 'g-cs', 'g-cap'], []); assert.equal(D.grudgeMax(s), D.cls('guardian').grudgeMax + 3);
  s = at('tower', ['g-start', 'g-cs', 'g-cap', 'g-cap2'], []); assert.equal(s.fight.grudge, 2);   // v1.85.0 Deep Wounds: start +1
  s = at('tower', ['g-hp', 'g-qt'], [1]); put(s, 0, 'taunt'); assert.equal(D.coolLeft(s.fight, gi(s, 'taunt')), 2);
  s = at('tower', ['g-hp', 'g-sh'], [4]); put(s, 0, 'shield'); assert.equal(s.fight.pBlock, 4);
});

test('v1.66.0 Old Wounds: a foe hit of D.GBIG_AT (12) or more (blocked or not) gives 3 more Grudge; a smaller hit none', () => {
  const gain = (own, add, blk) => { const s = at('tower', own, []); s.fight.add = add; s.fight.pBlock = blk; const n = D.intent(s.fight).n, g0 = s.fight.grudge; bite(s); return [n, s.fight.grudge - g0]; };
  const big = gain(['g-start', 'g-sw', 'g-cap', 'g-cap3'], 10, 0), bigNo = gain(['g-start', 'g-sw'], 10, 0);
  assert.ok(big[0] >= D.GBIG_AT && big[0] === bigNo[0]);
  assert.equal(big[1], bigNo[1] + M.node('g-cap3').fx.gbig);
  const blocked = gain(['g-start', 'g-sw', 'g-cap', 'g-cap3'], 10, 99), blockedNo = gain(['g-start', 'g-sw'], 10, 99);
  assert.equal(blocked[1], blockedNo[1] + M.node('g-cap3').fx.gbig);
  const small = gain(['g-start', 'g-sw', 'g-cap', 'g-cap3'], 0, 0), smallNo = gain(['g-start', 'g-sw'], 0, 0);
  assert.ok(small[0] < D.GBIG_AT); assert.equal(small[1], smallNo[1]);
});

test('v1.69.0 respec per tab: one tree back only (Common, a class, a weapon), Reset all = every tree; no node needs one in another tree', () => {
  // The rule a per-tab respec rests on: every req / any of a node is in its own tree.
  const cross = [];
  M.NODES.forEach((n) => (n.req || []).concat(n.any || []).forEach((r) => { if (M.node(r) && M.node(r).tree !== n.tree) cross.push(n.id + '<-' + r); }));
  assert.deepEqual(cross, []);
  const st = M.blank(), lv = { won: 1 };
  st.pips = 2000; st.played.warrior = true; st.used.fire = true; st.used.dual = true;
  ['tough1', 'purse', 'w-start', 'w-max', 'w-rg', 'fire-a1', 'fire-ax', 'dual-a1'].forEach((id) => assert.ok(M.buy(st, lv, id), id));
  const cost = (ids) => ids.reduce((a, id) => a + M.node(id).cost, 0);
  // A weapon tab: that weapon only; its exclusive pick is free again.
  assert.equal(M.cantBuy(st, lv, 'fire-ay'), 'Taken: Blaze Up. Respec to switch.');
  const back = (ids) => Math.floor(cost(ids) * 0.7);   // v1.85.0: 70% back
  let p0 = st.pips;
  assert.equal(M.respec(st, 'fire'), back(['fire-a1', 'fire-ax']));
  assert.equal(st.pips, p0 + back(['fire-a1', 'fire-ax']));
  assert.deepEqual(st.own.slice().sort(), ['dual-a1', 'purse', 'tough1', 'w-max', 'w-rg', 'w-start'].sort());
  assert.ok(M.buy(st, lv, 'fire-a1')); assert.ok(M.buy(st, lv, 'fire-ay'));
  // The class tab: the Warrior's class boxes only; weapon trees and Common stay.
  p0 = st.pips;
  assert.equal(M.respec(st, 'warrior'), back(['w-start', 'w-max', 'w-rg']));
  assert.equal(st.pips, p0 + back(['w-start', 'w-max', 'w-rg']));
  assert.ok(st.own.includes('fire-ay') && st.own.includes('dual-a1') && st.own.includes('tough1') && !st.own.includes('w-start'));
  // Common: Common only.
  assert.equal(M.respec(st, 'common'), back(['tough1', 'purse']));
  assert.deepEqual(st.own.slice().sort(), ['dual-a1', 'fire-a1', 'fire-ay'].sort());
  // Reset all: every tree, every Pip back.
  assert.equal(M.respec(st, null), back(['dual-a1', 'fire-a1', 'fire-ay']));
  assert.equal(st.own.length, 0);
});

test('v1.69.0 weapon paths: every path step says what it changes (no text equal to the base card or another step)', () => {
  const bad = [];
  for (const w in D.PATHS) {
    const t = {}, base = D.CARDS[w] && D.CARDS[w].text;
    ['A', 'B'].forEach((k) => { const P = D.PATHS[w][k]; if (!P) return; t[k + '+'] = P.up && P.up.text; t[k + '++'] = P.up2 && P.up2.text; });
    for (const a in t) { if (t[a] === base) bad.push(w + ' ' + a + ' = base'); for (const b in t) if (a < b && t[a] === t[b]) bad.push(w + ' ' + a + ' = ' + b); }
  }
  assert.deepEqual(bad, []);
  assert.match(D.PATHS.fire.A.up.text, /^Any die/);
});

test('v1.69.0 no offered artifact is a dud: every class and weapon, rules 1-3, chests, elites, bosses and Bold Detour', () => {
  const codes = Object.values(CODE).concat(['RHB', 'RHW', 'RHY', 'RHO', 'RS', 'RF', 'RAS', 'RMO']);
  let seen = 0, lantern = 0;
  for (const c of codes) for (let k = 1; k <= 30; k++) {
    const s = D.newRun(c + '-' + String(10000 + k * 37));
    s.arts = []; s.at = 1;
    for (const kind of ['chest', 'elite', 'boss']) {
      D._offer(s, kind).forEach((o) => { if (o.t !== 'art') return; seen++; assert.equal(D.artDud(s, o.id), false, c + ' ' + kind + ': ' + o.id); });
    }
    // The Fire Sword (Ember Fan kit, no Torch): never the Lantern; a Torch used up by its quest: no Lantern either.
    if (!s.gear.some((g) => g.id === 'torch')) assert.ok(D.artDud(s, 'lantern'), c + ': Lantern is a dud with no Torch');
    else { lantern++; assert.ok(!D.artDud(s, 'lantern')); s.gear = s.gear.filter((g) => g.id !== 'torch'); assert.ok(D.artDud(s, 'lantern')); }
  }
  assert.ok(seen > 200 && lantern > 0, seen + ' artifact picks seen');
  // Bold Detour's artifact: never a dud either.
  const s = D.newRun('RFN-48213'); s.arts = []; s.gifts = ['road']; s.floor = 2; s.at = 3;
  for (let k = 0; k < 40; k++) { s.seed = 1000 + k; s.arts = []; const id = D._roadArt ? D._roadArt(s) : null; if (id) assert.equal(D.artDud(s, id), false, id); }
});

test('v1.132.0 rules: Corrode fades 1 a turn (Trap share first); Spiked Shield Thorns from the 1st die a turn; the Acid Bow retune', () => {
  // Corrode drops D.CORRODE_FADE at the end of each turn, after the foe's move; at 0 nothing happens.
  let s = at('acid', [], []); s.fight.corrode = 3; s.fight.foe = 'slime'; s.fight.step = 1;
  let ev = D.endTurn(s); assert.equal(s.fight.corrode, 3 - D.CORRODE_FADE); assert.ok(ev.some((e) => e.k === 'corrodefade' && e.total === 2));
  s.fight.corrode = 0; s.fight.foe = 'slime'; s.fight.step = 1; ev = D.endTurn(s); assert.equal(s.fight.corrode, 0); assert.ok(!ev.some((e) => e.k === 'corrodefade'));
  // The Trap's timed share (f.tcor) drops first, so its end does not take the rest away.
  s = at('acid', [], []); s.fight.corrode = 3; s.fight.tcor = { n: 2, until: s.fight.turn + 2 }; s.fight.foe = 'slime'; s.fight.step = 1;
  D.endTurn(s); assert.deepEqual([s.fight.corrode, s.fight.tcor.n], [2, 1]);
  s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s); assert.equal(s.fight.corrode, 1, 'the Trap share is gone, the rest stays');
  s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s); assert.equal(s.fight.corrode, 0);
  // Spiked Shield: 3, 2, 1 in one turn: Thorns from the 3 only. A new turn: Thorns again.
  s = at('spiked', [], [3, 2, 1]); [0, 1, 2].forEach((d) => { s.fight.uses = {}; put(s, d); });
  assert.equal(s.fight.thorns, 3 + D.GTUNE.spiked);
  s.fight.turn++; s.fight.uses = {}; s.fight.dice = [{ v: 3, on: -1 }]; put(s, 0); assert.equal(s.fight.thorns, 2 * (3 + D.GTUNE.spiked), 'a new turn: Thorns again');
  // A Set Shield die gives no Thorns, so it does not use up the turn's Thorns.
  s = at('spiked', [], [1, 3]); s.gear[0].up = true; s.gear[0].path = 'B'; put(s, 0); assert.ok(!s.fight.thorns, 'Set Shield: a 1 blocks');
  s.fight.uses = {}; put(s, 1); assert.equal(s.fight.thorns, 3 + D.GTUNE.spiked, 'then a 3 still gives Thorns');
  // The Acid Bow: an odd die deals half, round down.
  s = at('acid', [], [5]); put(s, 0); assert.equal(dealt(s), 2);
  // Twin Vials: 2 dice on odd turns only.
  const venom = [n('acid', 'b1'), n('acid', 'bx'), n('acid', 'b3')];
  s = at('acid', venom, [3, 3]);
  assert.equal(D.card(s.gear[0], s).per, 2, 'turn 1: 2 dice'); s.fight.turn = 2; assert.equal(D.card(s.gear[0], s).per, 1, 'turn 2: 1 die');
  // Dissolve: Corrode +1 more on the 1st shot a turn only.
  s = at('acid', [n('acid', 'a1'), n('acid', 'ax'), n('acid', 'a3')].concat(venom), [3, 3]); put(s, 0); put(s, 1);
  assert.equal(s.fight.corrode, 1 + fx('acid-a3', 'cor') + 1);
  // Weakening Acid: Weak 1 on a foe with Corrode 5 or more.
  s = at('acid', [n('acid', 'b1'), n('acid', 'bx')], [3]); s.fight.corrode = 3; put(s, 0); assert.ok(!s.fight.fweak, 'Corrode 4: no Weak');
  s = at('acid', [n('acid', 'b1'), n('acid', 'bx')], [3]); s.fight.corrode = 5; put(s, 0); assert.equal(s.fight.fweak, fx('acid-bx', 'weakC'), 'Corrode 5+: Weak 1');
});
