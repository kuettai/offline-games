// Pip Knights24 castle screens (K6-B) tests: faces, castle state, rooms, shop, Smithy, Rune Hall, Seat Board, Bonds.
// Pure helpers only (no DOM); each screen is checked for registration.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);

test('castle screens are registered', () => {
  for (const n of ['castle', 'rooms', 'smithy', 'runehall', 'seatboard', 'town']) {
    assert.strictEqual(typeof K24UI.screens[n].open, 'function', n);
    assert.strictEqual(typeof K24UI.screens[n].close, 'function', n);
  }
});

test('faces: an SVG for every hero and person, a plain token for unknown ids, unique clip ids', () => {
  for (const id of RPG.k24Ids.heroes.concat(RPG.k24Ids.people)) assert.match(K24UI.face(id, 40), /^<svg [^>]*width="40"/, id);
  const a = K24UI.face('aled', 40), b = K24UI.face('aled', 40);
  assert.notStrictEqual(a.match(/clipPath id="([^"]+)"/)[1], b.match(/clipPath id="([^"]+)"/)[1]);
  assert.match(K24UI.face('nobody', 30), />N<\/text>/);
  assert.match(K24UI.faceDark(30), /stroke-dasharray/);
  assert.strictEqual(K24UI.castInfo('gloamwell').ch, 5);
  assert.ok(!/<script|on\w+=/i.test(K24UI.face('rook', 40)));
});

test('castle state grows with seats: ruin camp at ch1, keep at ch3, full table at 24', () => {
  const r = K24UI.castleState(D, K24UI.demo(D, 'ch1'));
  assert.strictEqual(r.stage, D.text.stages[0]); assert.ok(r.camp);
  const camp = r.rooms.filter((x) => x.visit && !x.built).map((x) => x.id).sort();
  assert.deepStrictEqual(camp, ['inn', 'roundoak']);
  const k = K24UI.castleState(D, K24UI.demo(D, 'ch3'));
  assert.strictEqual(k.stage, D.text.stages[Math.max(0, RPG.k24CastleStage(D, K24UI.demo(D, 'ch3')))]); assert.strictEqual(k.lit, 11);
  assert.ok(k.rooms.find((x) => x.id === 'smithy').built);
  assert.ok(!k.rooms.find((x) => x.id === 'farm').built);
  assert.ok(k.fog < r.fog && k.walls > r.walls);
  const f = K24UI.castleState(D, K24UI.demo(D, 'full'));
  assert.strictEqual(f.built, 12); assert.strictEqual(f.fog, 0); assert.strictEqual(f.stage, D.text.stages[5]);
  for (const p of K24UI.castleArt.PLOTS) assert.ok(RPG.k24Ids.rooms.includes(p.id), p.id);
  assert.strictEqual(K24UI.roomBy(D, 'runehall'), 'hedda');   // D.seats.hedda.room
  assert.strictEqual(K24UI.roomBy(D, 'market'), null);   // a base room
  assert.deepStrictEqual(K24UI.roomOpen('roundoak'), ['seatboard', { back: 'castle' }]);
});

test('shop: stock from D.shops with later flags, buy pays and fills the bag, no gold says why', () => {
  const st = K24UI.demo(D, 'ch3');
  const base = K24UI.shopRows(D, st, 'market').length;
  st.flags.c4_done = true;
  assert.ok(K24UI.shopRows(D, st, 'market').length > base);
  const g = st.gold, before = st.bag.herb || 0;
  assert.deepStrictEqual(K24UI.buy(D, st, 'items', 'herb'), { ok: true, why: '' });
  assert.strictEqual(st.gold, g - D.items.herb.price); assert.strictEqual(st.bag.herb, before + 1);
  st.gold = 0;
  assert.strictEqual(K24UI.buy(D, st, 'items', 'herb').why, 'Not enough gold.');
  const tl = K24UI.talkLines(D, K24UI.demo(D, 'ch1'), 'lowferry');
  assert.ok(tl.length >= 1 && tl.every((l) => Object.values(D.talk).some((t) => t.lines.some((x) => x[1] === l.text))));   // K3 D.talk
});

test('smithy rows read k24SmithCost; an upgrade with mats + gold raises the level', () => {
  const st = K24UI.demo(D, 'ch3');
  const row = K24UI.smithRows(D, st).find((r) => r.hero === 'aled');
  assert.strictEqual(row.weapon, D.weapons.aled.name);
  assert.strictEqual(row.nextAtk, D.weapons.aled.lv[1].atk);
  assert.match(K24UI.smithWhy(row.cost), /^Needs \d+ more /);
  Object.keys(D.weapons.aled.lv[1].mats).forEach((m) => { st.bag[m] = 9; });
  assert.ok(RPG.k24SmithUp(D, st, 'aled').ok);
  assert.strictEqual(K24UI.smithRows(D, st).find((r) => r.hero === 'aled').lv, 1);
  assert.match(K24UI.smithWhy({ why: 'needs a better smith', cap: 4 }), /Cap Lv 4/);
});

test('rune hall: 4 slots, fixed head rune, locked slot level, spell levels with uses', () => {
  const st = K24UI.demo(D, 'ch3');
  const s = K24UI.runeSlotsView(D, st, 'hedda');
  assert.deepStrictEqual(s.map((x) => x.slot), ['head', 'rhand', 'lhand', 'weapon']);
  assert.ok(s[0].fixed);
  const left = s.find((x) => x.slot === 'lhand');
  assert.strictEqual(left.open, false); assert.strictEqual(left.opensAt, RPG.k24Tune.slotOpen.lhand);
  const L = K24UI.spellLevels(D, st, 'hedda', s[0].rune);
  assert.strictEqual(L.length, 4);
  assert.ok(L[0].open && L[0].uses > 0);
  assert.ok(!L[3].open);
  st.bag.ember = 1;
  assert.deepStrictEqual(K24UI.runeBag(D, st).map((r) => r.id), ['ember']);
  assert.ok(RPG.k24Attach(D, st, 'hedda', 'rhand', 'ember').ok);
  assert.strictEqual(K24UI.runeSlotsView(D, st, 'hedda')[1].name, D.runes.ember.name);
});

test('seat board: 24 rows, lit faces, dark hints, layer by chapter, ring svg', () => {
  const st = K24UI.demo(D, 'ch3');
  const rows = K24UI.seatRows(D, st);
  assert.strictEqual(rows.length, 24);
  assert.strictEqual(rows.filter((r) => r.lit).length, RPG.k24SeatCount(st));
  for (const r of rows.filter((x) => !x.lit)) assert.ok(r.hint.length > 3, r.seat);
  assert.strictEqual(K24UI.seatLayer(D, st, 'linnet'), 0);   // ch8 seat seen from ch3
  assert.strictEqual(K24UI.seatLayer(D, K24UI.demo(D, 'full'), 'hedda'), 2);
  assert.strictEqual(rows.find((r) => r.seat === 'rook').role, 'Fen thief');   // D.text.heroes
  assert.strictEqual(rows.find((r) => r.seat === 'bee').hint, K24UI.tryCall(() => RPG.k24SeatHint(D, st, 'bee', 0), '') || D.seats.bee.hint[0]);
  const svg = K24UI.seatRing(D, st, 'marta');
  assert.strictEqual((svg.match(/stroke-dasharray="5 4"/g) || []).length, 24 - RPG.k24SeatCount(st));
});

test('bonds: only met people, lit bond = Unite ready, graph lights the picked face', () => {
  const st = K24UI.demo(D, 'ch3');
  assert.strictEqual(K24UI.bondData(D).bonds.length, Object.keys(D.pairs).length);   // K3 pairs win
  const all = K24UI.bondList(D, st, null);
  const met = K24UI.metPeople(D, st);
  for (const b of all.bonds) assert.ok(met[b.a] && met[b.b], b.label);
  assert.ok(all.hidden > 0);
  const lit = all.bonds.filter((b) => b.lit);
  assert.deepStrictEqual(lit.map((b) => b.unite), ['ferry']);
  assert.deepStrictEqual(RPG.k24BondsLit(D, st), ['ferry']);
  const mine = K24UI.bondList(D, st, 'aled').bonds;
  assert.ok(mine.length >= 3 && mine.every((b) => b.a === 'aled' || b.b === 'aled'));
  assert.match(K24UI.bondGraph(D, st, 'aled', null), /k24-node me/);
  const full = K24UI.bondList(D, K24UI.demo(D, 'full'), null);
  assert.ok(full.bonds.length >= 50);
  for (const t of new Set(full.bonds.map((b) => b.type))) assert.ok(K24UI.BOND_TYPES.includes(t), t);
});

test('rooms: squads, store lists and library hints', () => {
  const st = K24UI.demo(D, 'ch3');
  const sq = K24UI.squads(D, st);
  assert.strictEqual(sq.reduce((n, q) => n + q.seats.length, 0), 11);
  const L = K24UI.storeLists(D, st);
  assert.ok(L.items.find((x) => x.id === 'herb'));
  const lib = K24UI.libraryLines(D, st);
  assert.strictEqual(lib.hints.length, 13);
  for (const r of ['market', 'inn', 'library', 'warroom', 'kitchen', 'farm', 'storeroom', 'roundoak']) assert.ok(K24UI.ROOM_VIEWS.includes(r), r);
});
