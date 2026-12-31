// Pip Knights24 engine: rows, damage, Unite, runes in a fight, the round loop, foe AI, bot (OWNER: K1).
const test = require('node:test');
const assert = require('node:assert');
const { RPG, fixture, save } = require('./logic-k24-engine-fixture.js');

function fight(D, st, g) { return RPG.k24StartFight(D, st, g); }

test('rows: S hits only from the front row, front row first; M front row first; L any', () => {
  const D = fixture(), st = save(), b = fight(D, st, 'g_mix');
  assert.deepStrictEqual(RPG.k24FoeTargets(b, 'S', 'back').length, 0);
  assert.deepStrictEqual(RPG.k24FoeTargets(b, 'S', 'front').map((f) => f.id), ['soldier']);
  assert.deepStrictEqual(RPG.k24FoeTargets(b, 'M', 'back').map((f) => f.id), ['soldier']);
  assert.deepStrictEqual(RPG.k24FoeTargets(b, 'L', 'back').map((f) => f.id), ['soldier', 'archer']);
  b.foes[0].down = true; b.foes[0].hp = 0;
  const ev = []; RPG.k24StepUpAll(st, b, ev);
  assert.strictEqual(b.foes[1].row, 'front', 'back row steps up when the front falls');
  assert.ok(ev.some((e) => e.t === 'stepup' && e.side === 'foe'));
});

test('k24StepUp: hero back row steps up only when the whole front row is down', () => {
  const R = { front: ['a', 'b', 'c'], back: ['d', 'e'] };
  assert.strictEqual(RPG.k24StepUp(R, ['a', 'b']), R);
  assert.deepStrictEqual(RPG.k24StepUp(R, ['a', 'b', 'c']).front, ['d', 'e']);
});

test('damage: Short on the back row is halved; guard, open, weak, min 1', () => {
  const base = RPG.k24Damage({ atk: 20, reach: 'S' }, { def: 4, row: 'front' }, {}).dmg;
  assert.strictEqual(base, 18);
  assert.strictEqual(RPG.k24Damage({ atk: 20, reach: 'S' }, { def: 4, row: 'back' }, {}).dmg, 9);
  assert.strictEqual(RPG.k24Damage({ atk: 20, reach: 'L' }, { def: 4, row: 'back' }, {}).dmg, 18);
  assert.strictEqual(RPG.k24Damage({ atk: 20 }, { def: 4, guard: true }, {}).dmg, 9);
  assert.strictEqual(RPG.k24Damage({ atk: 20 }, { def: 4, open: true }, {}).dmg, 23);
  assert.strictEqual(RPG.k24Damage({ lv: 1, el: 'fire' }, { def: 0, weak: { fire: 1.5 } }, { kind: 'spell', power: 18 }).dmg, 27);
  assert.strictEqual(RPG.k24Damage({ lv: 1, el: 'fire' }, { def: 0, weak: { fire: 0 } }, { kind: 'spell', power: 18 }).dmg, 0);
  assert.strictEqual(RPG.k24Damage({ atk: 1 }, { def: 50 }, {}).dmg, 1);
});

test('UNITE.md example: Ferry Crossing (24 + 18) x1.6 - 4 = 63 fells a 60 HP Clasp Soldier; Ewan covers Aled', () => {
  const D = fixture(), st = save(); st.heroes.aled.lv = 1; st.heroes.ewan.lv = 1; st.flags.bond_ferry = true;
  const b = fight(D, st, 'g_soldier');
  const s = RPG.k24UniteState(D, st, b, 'ferry', 'aled');
  assert.ok(s.ok, s.why);
  const ev = RPG.k24PlayRound(D, st, b, [{ hero: 'aled', act: { type: 'unite', unite: 'ferry', target: 1 } }, { hero: 'rook', act: { type: 'defend' } },
    { hero: 'hedda', act: { type: 'defend' } }, { hero: 'wyn', act: { type: 'defend' } }]);
  const u = ev.find((e) => e.t === 'unite');
  assert.strictEqual(u.hits[0].dmg, 63);
  assert.strictEqual(b.foes[0].down, true);
  assert.strictEqual(b.over, 'win');
  // it went at the slower member's place: after Aled's speed slot, at Ewan's (9)
  const order = ev.find((e) => e.t === 'order').list;
  assert.ok(order.findIndex((o) => o.kind === 'unite') > order.findIndex((o) => o.who === 'rook'));
  assert.strictEqual(b.cover.aled.by, 'ewan');
});

test('Unite state: not lit, not in party, row needed, already acted, cancel tip, cooldown, once a battle', () => {
  const D = fixture(), st = save();
  let b = fight(D, st, 'g_dummy');
  assert.strictEqual(RPG.k24UniteState(D, st, b, 'ferry', 'aled').why, 'not lit');
  st.flags.bond_ferry = true; st.flags.bond_banners = true; st.flags.bond_snatch = true;
  b.picks = { ewan: { type: 'attack', target: 1 } };
  const s = RPG.k24UniteState(D, st, b, 'ferry', 'aled');
  assert.ok(s.ok); assert.deepStrictEqual(s.cancels, ['ewan']); assert.strictEqual(s.tip, "This cancels Ewan's Attack.");
  b.acted = { ewan: true };
  assert.strictEqual(RPG.k24UniteState(D, st, b, 'ferry', 'aled').why, 'Ewan already acted');
  b.acted = {};
  b.rows.heroes = { front: ['aled', 'rook', 'hedda'], back: ['ewan', 'wyn'] };
  assert.strictEqual(RPG.k24UniteState(D, st, b, 'ferry', 'aled').why, 'Ewan must stand in the front row');
  st.party = ['aled', 'rook', 'hedda', 'wyn']; st.formation = { front: ['aled', 'rook'], back: ['hedda', 'wyn'] };
  b = fight(D, st, 'g_dummy');
  assert.strictEqual(RPG.k24UniteState(D, st, b, 'ferry', 'aled').why, 'Ewan is not in the party');
  // cooldown 2: rests 2 rounds ("Ready in 2", "Ready in 1"), then ready
  const st2 = save({ flags: { bond_ferry: true, bond_banners: true } }), b2 = fight(D, st2, 'g_dummy');
  RPG.k24PlayRound(D, st2, b2, [{ hero: 'aled', act: { type: 'unite', unite: 'ferry', target: 1 } }]);
  assert.strictEqual(RPG.k24UniteState(D, st2, b2, 'ferry', 'aled').why, 'Ready in 2');
  RPG.k24PlayRound(D, st2, b2, []);
  assert.strictEqual(RPG.k24UniteState(D, st2, b2, 'ferry', 'aled').why, 'Ready in 1');
  RPG.k24PlayRound(D, st2, b2, []);
  assert.ok(RPG.k24UniteState(D, st2, b2, 'ferry', 'aled').ok);
  // x2.5 Two Banners: once a battle
  assert.strictEqual(RPG.k24UniteCdOf(D.unites.banners), 'once');
  RPG.k24PlayRound(D, st2, b2, [{ hero: 'aled', act: { type: 'unite', unite: 'banners', target: 1 } }]);
  assert.strictEqual(RPG.k24UniteState(D, st2, b2, 'banners', 'aled').why, 'Used this battle');
});

test('Unite downsides: open next round; a cast cost; slip when a member is down', () => {
  const D = fixture(), st = save({ flags: { bond_snatch: true, bond_kindled: true, bond_ferry: true } });
  let b = fight(D, st, 'g_dummy');
  RPG.k24PlayRound(D, st, b, [{ hero: 'rook', act: { type: 'unite', unite: 'snatch', target: 1 } }]);
  assert.deepStrictEqual(b.next.rook.map((s) => s.id), ['open']);
  RPG.k24PlayRound(D, st, b, []);
  // Kindled: needs one of Hedda's Ember casts
  b = fight(D, st, 'g_dummy');
  assert.strictEqual(RPG.k24UniteState(D, st, b, 'kindled', 'hedda').why, 'No Hedda casts left');
  st.bag.ember = 1; assert.ok(RPG.k24Attach(D, st, 'hedda', 'head', 'ember').ok);
  b = fight(D, st, 'g_dummy');
  assert.ok(RPG.k24UniteState(D, st, b, 'kindled', 'hedda').ok);
  const ev = RPG.k24PlayRound(D, st, b, [{ hero: 'hedda', act: { type: 'unite', unite: 'kindled' } }]);
  const u = ev.find((e) => e.t === 'unite');
  assert.strictEqual(u.hits.length, 1, 'back row only: the archer');
  assert.strictEqual(b.hs.hedda.casts.ember[0], 1);
  // slip: Ewan falls before the Unite comes up
  b = fight(D, st, 'g_dummy'); st.heroes.ewan.hp = 1;
  const ok = RPG.k24UniteState(D, st, b, 'ferry', 'aled').ok; assert.ok(ok);
  st.heroes.ewan.hp = 0; st.heroes.ewan.down = true;
  const ev2 = []; RPG.k24UniteCast(D, st, b, 'ferry', 1, ev2);
  assert.strictEqual(ev2[0].slip, true);
});

test('runes: slots by level, fixed head rune, attach from the bag, weapon slot rules, uses per battle', () => {
  const D = fixture(), st = save();
  st.heroes.wyn.lv = 5;
  const slots = RPG.k24RuneSlots(D, st, 'wyn');
  assert.deepStrictEqual(slots.map((s) => s.open), [true, false, false, true]);
  const a = RPG.k24RuneSlots(D, st, 'aled')[0];
  assert.deepStrictEqual([a.rune, a.fixed], ['heartwood', true]);
  assert.strictEqual(RPG.k24Attach(D, st, 'aled', 'head', null).why, 'a fixed rune cannot be removed');
  assert.strictEqual(RPG.k24Attach(D, st, 'wyn', 'head', 'ember').why, 'not in the bag');
  st.bag = { ember: 1, counter: 1, brook: 1 };
  assert.strictEqual(RPG.k24Attach(D, st, 'wyn', 'weapon', 'ember').why, 'weapon runes only');
  assert.strictEqual(RPG.k24Attach(D, st, 'wyn', 'rhand', 'ember').why, 'opens at Lv 12');
  assert.ok(RPG.k24Attach(D, st, 'wyn', 'head', 'ember').ok);
  assert.ok(RPG.k24Attach(D, st, 'wyn', 'weapon', 'counter').ok);
  assert.strictEqual(RPG.k24BagCount(st, 'ember'), 0);
  assert.ok(RPG.k24Attach(D, st, 'wyn', 'head', 'brook').ok, 'swap returns the old rune');
  assert.strictEqual(RPG.k24BagCount(st, 'ember'), 1);
  // uses per battle come from the hero's level
  assert.deepStrictEqual(RPG.k24RuneUses(5), [3, 1, 0, 0]);
  assert.strictEqual(RPG.k24SpellOpen(10), 2);
  st.heroes.wyn.lv = 10; RPG.k24Attach(D, st, 'wyn', 'head', 'ember');
  const b = fight(D, st, 'g_dummy');
  const sp = RPG.k24Spells(D, st, b, 'wyn');
  assert.deepStrictEqual(sp.map((x) => [x.name, x.left]), [['Spark', 3], ['Blaze', 2]]);
  for (let i = 0; i < 3; i++) RPG.k24PlayRound(D, st, b, [{ hero: 'wyn', act: { type: 'rune', rune: 'ember', spellLv: 1, target: 1 } }]);
  assert.strictEqual(RPG.k24Spells(D, st, b, 'wyn')[0].left, 0);
  const ev = RPG.k24PlayRound(D, st, b, [{ hero: 'wyn', act: { type: 'rune', rune: 'ember', spellLv: 1, target: 1 } }]);
  assert.ok(ev.some((e) => e.t === 'fizzle'));
  // a new battle refills
  assert.strictEqual(RPG.k24Spells(D, st, fight(D, st, 'g_dummy'), 'wyn')[0].left, 3);
  // Heartwood opens by lit seats, not level
  st.seats = {}; assert.strictEqual(RPG.k24Spells(D, st, null, 'aled').length, 0);
  st.seats = { hedda: true }; assert.deepStrictEqual(RPG.k24Spells(D, st, null, 'aled').map((x) => x.name), ['Root Guard']);
});

test('attached weapon rune with 100% burn adds Burn on a hit; body guard rune halves', () => {
  const D = fixture(), st = save({ bag: { fury: 1, guard: 1 } });
  assert.ok(RPG.k24Attach(D, st, 'aled', 'weapon', 'fury').ok);
  const b = fight(D, st, 'g_dummy');
  let ev = [];
  for (let i = 0; i < 5 && !ev.some((e) => e.t === 'status'); i++) ev = RPG.k24PlayRound(D, st, b, [{ hero: 'aled', act: { type: 'attack', target: 1 } }]);
  assert.ok(ev.some((e) => e.t === 'status' && e.st === 'burn'));
  assert.ok(RPG.k24HeroStats(D, st, 'aled').effects[0].pct === 100);
});

test('round loop: foe AI keeps the rows (a Short back-row foe steps up), win, lose, run, same seed same events', () => {
  const D = fixture(), st = save();
  const b = fight(D, st, 'g_brute');
  const ev = RPG.k24PlayRound(D, st, b, [{ hero: 'aled', act: { type: 'defend' } }]);
  const brute = b.foes.find((f) => f.id === 'brute');
  assert.ok(ev.some((e) => e.t === 'shift' && e.foe === brute.uid) || ev.some((e) => e.t === 'wait'));
  assert.ok(!ev.some((e) => e.t === 'hit' && e.foe === brute.uid && (e.hero === 'hedda' || e.hero === 'wyn')), 'Short never hits the back row while the front stands');
  // determinism
  const a1 = save(), a2 = save();
  const e1 = RPG.k24PlayRound(D, a1, RPG.k24StartFight(D, a1, 'g_mix'), RPG.k24BotOrders(D, a1, RPG.k24StartFight(D, save(), 'g_mix')));
  const e2 = RPG.k24PlayRound(D, a2, RPG.k24StartFight(D, a2, 'g_mix'), RPG.k24BotOrders(D, a2, RPG.k24StartFight(D, save(), 'g_mix')));
  assert.deepStrictEqual(e1, e2);
  // a boss fight cannot be run from
  const sb = save(), bb = fight(D, sb, 'g_boss');
  assert.ok(RPG.k24PlayRound(D, sb, bb, [{ hero: 'aled', act: { type: 'run' } }]).some((e) => e.t === 'norun'));
  // lose: everyone at 1 HP vs a strong group
  const sl = save(); Object.values(sl.heroes).forEach((h) => { h.hp = 1; });
  const bl = fight(D, sl, 'g_rats');
  for (let i = 0; i < 20 && !bl.over; i++) RPG.k24PlayRound(D, sl, bl, []);
  assert.strictEqual(bl.over, 'lose');
});

test('hero back row: a Short hero there cannot Attack; Shift moves it up when there is room', () => {
  const D = fixture(), st = save(); st.party = ['aled', 'ewan', 'hedda', 'wyn']; st.formation = { front: ['aled', 'ewan'], back: ['hedda', 'wyn'] };
  const b = fight(D, st, 'g_dummy');
  let ev = RPG.k24PlayRound(D, st, b, [{ hero: 'hedda', act: { type: 'attack', target: 1 } }]);
  assert.ok(ev.some((e) => e.t === 'noreach' && e.hero === 'hedda'));
  ev = RPG.k24PlayRound(D, st, b, [{ hero: 'hedda', act: { type: 'shift' } }]);
  assert.strictEqual(RPG.k24HeroRow(b, 'hedda'), 'front');
});

test('items and heal spells; finish fight pays gold, EXP, drops; fallen up at 1 HP', () => {
  const D = fixture(), st = save({ bag: { herb: 1, brook: 1 } });
  RPG.k24Attach(D, st, 'hedda', 'head', 'brook');
  st.heroes.ewan.hp = 10;
  const b = fight(D, st, 'g_rats');
  RPG.k24PlayRound(D, st, b, [{ hero: 'rook', act: { type: 'item', item: 'herb', target: 'ewan' } }, { hero: 'hedda', act: { type: 'rune', rune: 'brook', spellLv: 1, target: 'ewan' } }]);
  assert.ok(st.heroes.ewan.hp > 10 + 30);
  assert.strictEqual(RPG.k24BagCount(st, 'herb'), 0);
  const w = RPG.k24BotFight(D, st, 'g_rats', { skill: 0.8 });
  assert.ok(w.win);
  const before = st.gold, r = RPG.k24FinishFight(D, st, w.b);
  assert.strictEqual(st.gold - before, 9);
  assert.strictEqual(r.exp, 12);
  assert.strictEqual(RPG.k24BagCount(st, 'fenwood'), 3);
});

test('human-like bot: wins an easy fight most of the time, loses some hard ones; skill matters', () => {
  const D = fixture();
  let easy = 0, hard0 = 0, hard1 = 0;
  for (let i = 0; i < 40; i++) {
    const s1 = save({ seed: 'e' + i }); if (RPG.k24BotFight(D, s1, 'g_rats').win) easy++;
    const lo = save({ seed: 'h' + i }); Object.values(lo.heroes).forEach((h) => { h.lv = 1; });
    lo.heroes.aled.hp = 20; if (RPG.k24BotFight(D, lo, 'g_mix', { skill: 0.2 }).win) hard0++;
    const hi = save({ seed: 'h' + i }); Object.values(hi.heroes).forEach((h) => { h.lv = 1; });
    hi.heroes.aled.hp = 20; if (RPG.k24BotFight(D, hi, 'g_mix', { skill: 0.95 }).win) hard1++;
  }
  assert.ok(easy >= 36, 'easy ' + easy);
  assert.ok(hard1 >= hard0, 'skill helps: ' + hard0 + ' vs ' + hard1);
});

test('k24BotRate: a win-rate table for sims; foe AoE and spell moves follow the rows', () => {
  const D = fixture();
  const r = RPG.k24BotRate(D, (i) => save({ seed: 'r' + i }), 'g_rats', 20);
  assert.strictEqual(r.n, 20); assert.ok(r.pct >= 80, 'pct ' + r.pct);
  D.foes.archer.moves = [{ name: 'Volley', power: 0.6, target: 'heroes', reach: 'L' }];
  D.foes.soldier.moves = [{ name: 'Hex', power: 10, target: 'hero', spell: true }];
  const st = save(), b = RPG.k24StartFight(D, st, 'g_mix');
  const ev = RPG.k24PlayRound(D, st, b, []);
  const vol = ev.filter((e) => (e.t === 'hit' || e.t === 'miss') && e.move === 'Volley');
  assert.strictEqual(vol.length, 5, 'a Long AoE reaches all 5');
  assert.ok(ev.some((e) => e.t === 'hit' && e.move === 'Hex'), 'a spell never misses');
});
