// Pip Climb bosses-3 (design offline-apps-design/bosses-3): the Bramble Boar (Scorn), Moss Tortoise (Shrug), Kiln Giant
// (Fuse), The Pale Hour (Wane), Slick Hide and Wind-Up. Run: node --test tests/logic-bosses3.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');

// A fight in the first room of code against foe, with only the given traits; dice: values.
function fight(code, foe, traits, dice, more) {
  const s = D.newRun(code || 'R3SN-48213');
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.foe = foe; f.step = 0; f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.add = 0; f.rage = 0; f.elite = false;
  f.traits = traits.slice(); f.off = null; f.fd = null; f.fdLv = 0; f.drk = null; f.sd = null;
  if (more) more(s, f);
  D._b3Start(s, f);
  if (dice) f.dice = dice.map((v) => ({ v, on: -1 }));
  s.hp = s.maxHp = 50;
  return s;
}
const card = (s, id) => s.gear.findIndex((g) => g.id === id);

test('the new bosses: data, floors, levels, and the floor 4 half and half', () => {
  assert.strictEqual(D.FOES.boar.name, 'Bramble Boar');
  assert.strictEqual(D.FOES.tortoise.name, 'Moss Tortoise');
  assert.strictEqual(D.FOES.kiln.name, 'Kiln Giant');
  assert.strictEqual(D.FOES.doom.name, 'The Pale Hour');
  assert.ok(['boar', 'tortoise', 'kiln', 'doom'].every((id) => D.FOES[id].boss && D.FOES[id].moves.length === 4));
  assert.ok(D.FOES.doom.moves.every((m) => m.k !== 'hit'), 'The Pale Hour never attacks');
  // Level 0: never; level 1: the Boar only; level 3: all three, about a third each.
  const seen = { 0: {}, 1: {}, 3: {} };
  for (let i = 0; i < 300; i++) for (const lv of [0, 1, 3]) for (let fl = 1; fl <= 3; fl++) { const m = D.floorMap(1000 + i, fl, lv); const id = m.foes[m.boss]; seen[lv][id] = (seen[lv][id] || 0) + 1; }
  assert.ok(!seen[0].boar && !seen[0].tortoise && !seen[0].kiln);
  assert.ok(seen[1].boar > 100 && seen[1].boar < 200 && !seen[1].tortoise && !seen[1].kiln);
  for (const id of ['boar', 'tortoise', 'kiln']) assert.ok(seen[3][id] > 70 && seen[3][id] < 130, id + ' ' + seen[3][id]);
  let doom = 0;
  for (let i = 0; i < 400; i++) if (D.deepMap(5000 + i).foes[2] === 'doom') doom++;
  assert.ok(doom > 160 && doom < 240, 'floor 4: half The Pale Hour ' + doom);
});

test('Scorn: each block card this turn adds 1 to its hits (cap 5, elite 3); a card that also deals does not count; 0 next turn', () => {
  const s = fight(null, 'boar', ['scorn'], [3, 5, 3, 3, 3, 3, 3]);
  const f = s.fight, sh = card(s, 'shield'), sw = card(s, 'sword');
  const n0 = D.intent(f).n;
  D.place(s, 0, sh);
  assert.strictEqual(f.scorn, 1); assert.strictEqual(D.intent(f).n, n0 + 1);
  D.place(s, 1, sw);
  assert.strictEqual(f.scorn, 1, 'an attack card does not count');
  for (let d = 2; d < 7; d++) { f.uses = {}; D.place(s, d, sh); }
  assert.strictEqual(f.scorn, 5, 'boss cap 5');
  D.endTurn(s);
  assert.strictEqual(s.fight.scorn, 0, 'back to 0 at your turn');
  const e = fight(null, 'boar', ['scorn'], [3, 3, 3, 3, 3, 3], (t, g) => { g.elite = true; });
  for (let d = 0; d < 5; d++) { e.fight.uses = {}; D.place(e, d, card(e, 'shield')); }
  assert.strictEqual(e.fight.scorn, 3, 'elite cap 3');
});

test('Shrug: only the first 3 hits a turn hurt (elite 2); later hits leave its block; new turn, new count', () => {
  const s = fight(null, 'tortoise', ['shrug'], [5, 5, 5, 5, 5, 5]);
  const f = s.fight, sw = card(s, 'sword');
  const hits = [];
  for (let d = 0; d < 5; d++) { f.uses = {}; const h0 = f.hp; D.place(s, d, sw); hits.push(h0 - f.hp); }
  assert.ok(hits.slice(0, 3).every((x) => x > 0) && hits.slice(3).every((x) => x === 0), hits.join(','));
  f.block = 5; f.uses = {}; D.place(s, 5, sw);
  assert.strictEqual(f.block, 5, 'a shrugged hit leaves its block');
  assert.strictEqual(D.TRAITS.shrug.name, 'Shrug');
  const e = fight(null, 'tortoise', ['shrug'], [5, 5, 5], (t, g) => { g.elite = true; });
  for (let d = 0; d < 3; d++) { e.fight.uses = {}; D.place(e, d, card(e, 'sword')); }
  assert.strictEqual(e.fight.shrN, 2); assert.strictEqual(e.fight.shrOff, 1);
  D.endTurn(s);
  assert.strictEqual(s.fight.shrN, 0);
});

test('Fuse: +2 a boss move (+1 elite); you take it past block when it falls; it can kill; level 3 get-up blows it too and it keeps burning', () => {
  const s = fight('R3SN-48213', 'kiln', ['fuse'], [1, 1, 1, 1]);
  const f = s.fight;
  D.endTurn(s); D.endTurn(s);
  assert.strictEqual(s.fight.fuse, 4);
  assert.ok(f);
  // It kills: fuse over your health ends the run.
  const k = fight('R3SN-48213', 'kiln', ['fuse'], [6], (t, g) => { g.phase2 = true; });
  k.fight.fuse = 60; k.fight.hp = 1; k.hp = 20;
  D.place(k, 0, card(k, 'sword'));
  assert.strictEqual(k.phase, 'over'); assert.ok(!k.over.won);
  // The get-up (level 3) blows it, and it starts again from 0.
  const g = fight('R3SN-48213', 'kiln', ['fuse'], [6]);
  g.fight.fuse = 7; g.fight.hp = 1; g.hp = 30;
  D.place(g, 0, card(g, 'sword'));
  assert.strictEqual(g.phase, 'fight'); assert.ok(g.fight.phase2); assert.strictEqual(g.hp, 23); assert.strictEqual(g.fight.fuse, 7, 'it keeps burning');
  const e = fight(null, 'kiln', ['fuse'], [1], (t, h) => { h.elite = true; });
  D.endTurn(e);
  assert.strictEqual(e.fight.fuse, 1, 'elite +1');
});

test('Wane: max health -1 a move, Fury +1, never attacks; at 1 health every move is End 99; Taunt makes it Touch 4', () => {
  const s = fight('R3SN-48213', 'doom', ['wane'], [1, 1, 1, 1]);
  s.fight.furyOk = true; s.fight.fury = 0;
  const hp0 = s.hp;
  D.endTurn(s);
  assert.strictEqual(s.maxHp, 49); assert.strictEqual(s.hp, hp0 - 1, 'health over max goes');
  assert.ok(s.fight.fury >= 1, 'Fury +1 from the drain');
  s.hp = 1; s.fight.dice = []; D.endTurn(s);
  assert.ok(s.fight.doomEnd);
  assert.strictEqual(D.intent(s.fight).n, 99); assert.ok(D.intent(s.fight).end);
  assert.match(D.intentText(s.fight), /End 99/);
  s.fight.pBlock = 0; D.endTurn(s);
  assert.strictEqual(s.phase, 'over');
  const t = fight('R3SN-48213', 'doom', ['wane'], [1]);
  t.fight.taunt = true;
  const it = D.intent(t.fight);
  assert.strictEqual(it.k, 'hit'); assert.strictEqual(it.name, 'Touch'); assert.ok(it.taunt);
});

test('Slick Hide: its first 3 hits deal 1 at most (after its block); the get-up gives 2 back', () => {
  const s = fight('R3SN-48213', 'golem', ['slick'], [6, 6, 6, 6]);
  const f = s.fight, sw = card(s, 'sword'), got = [];
  for (let d = 0; d < 4; d++) { f.uses = {}; const h0 = f.hp; D.place(s, d, sw); got.push(h0 - f.hp); }
  assert.deepStrictEqual(got.slice(0, 3), [1, 1, 1]);
  assert.ok(got[3] > 1);
  const g = fight('R3SN-48213', 'golem', ['slick'], [6]);
  g.fight.slick = 0; g.fight.hp = 1; D.place(g, 0, card(g, 'sword'));
  assert.ok(g.fight.phase2); assert.strictEqual(g.fight.slick, 2);
});

test('Wind-Up: every 4th move winds up, then a Blow of double its biggest hit; 20 damage that turn stuns it', () => {
  const s = fight('R3SN-48213', 'king', ['windup'], [1]);
  const f = s.fight;
  for (let i = 0; i < 3; i++) { s.fight.dice = []; D.endTurn(s); }
  assert.ok(D.intent(s.fight).wind); assert.match(D.intentText(s.fight), /Wind-Up/);
  s.fight.dice = []; D.endTurn(s);
  const b = D.intent(s.fight);
  assert.ok(b.blow); assert.strictEqual(b.n, 28 + s.fight.rage + s.fight.add);
  // Deal 20 in the turn: stunned, no Blow.
  s.fight.hp -= 20;
  assert.ok(D.intent(s.fight).stun);
  const hp0 = s.hp; s.fight.dice = []; D.endTurn(s);
  assert.strictEqual(s.hp, hp0); assert.ok(!s.fight.wind);
  assert.ok(f);
});

test('card previews say Scorn +1, Slick Hide and Shrugged', () => {
  const s = fight(null, 'boar', ['scorn', 'shrug', 'slick'], [3, 5]);
  assert.match(D.preview(s, 0, card(s, 'shield')), /Scorn \+1/);
  assert.match(D.preview(s, 1, card(s, 'sword')), /Slick Hide: 1 a hit/);
  s.fight.shrN = 3;
  assert.match(D.preview(s, 1, card(s, 'sword')), /Shrugged: that hit does 0/);
});

test('Trait Breaker never breaks a new boss own trait', () => {
  const s = D.newRun('R3SN-48213');
  s.arts = (s.arts || []).concat(['breaker']);
  D.startFight(s, 'doom', 0, false, false);
  assert.ok(s.fight.traits.includes('wane')); assert.notStrictEqual(s.fight.off, 'wane');
});
