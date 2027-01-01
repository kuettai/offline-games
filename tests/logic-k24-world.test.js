// Pip Knights24 world (games/rpg/k24/world/) tests (OWNER: K4): route-board rules, night, fallen towns, back-visits,
// war fronts, the land map, the Void board, dungeons, and the world check (every board reachable, no soft-locks,
// every seat's join stop reachable in its chapter).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const RPG = require('../games/rpg/k24/world/check.js');
const D = RPG.k24D;
const DAY = new Date(2027, 0, 1, 12, 0), NIGHT = new Date(2027, 0, 1, 22, 0);
const st = (flags = [], seats = [], party = ['aled']) => ({ flags: Object.fromEntries(flags.map((f) => [f, true])), seats: Object.fromEntries(seats.map((s) => [s, true])), heroes: {}, party: party.slice(), bag: {} });

test('night is 20:00-04:00 phone time (15.11)', () => {
  const at = (h) => new Date(2027, 0, 1, h, 0);
  assert.strictEqual(RPG.k24IsNight(at(20)), true);
  assert.strictEqual(RPG.k24IsNight(at(3)), true);
  assert.strictEqual(RPG.k24IsNight(at(4)), false);
  assert.strictEqual(RPG.k24IsNight(at(12)), false);
});

test('boards and groups have the contract shape', () => {
  assert.ok(['A', 'B', 'C'].includes(D.boards.b_lowferry.style));
  for (const g of Object.values(D.groups)) for (const f of g.foes) assert.ok(['front', 'back'].includes(f.row));
  const styles = new Set(Object.values(D.boards).map((B) => B.style));
  assert.deepStrictEqual([...styles].sort(), ['A', 'B', 'C']);
});

test('world check: every board reachable, no soft-locks, every seat reachable in its chapter', () => {
  assert.deepStrictEqual(RPG.k24WorldCheck(D), []);
});

test('every chapter has a board, a dungeon with a boss room, and a boss; ch1-3 dungeons are 8-12 small rooms', () => {
  const rooms = (G) => Object.values(G.map.rooms);
  for (const ch of ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'void']) {
    assert.ok(Object.values(D.boards).some((B) => B.chapter === ch), ch + ' board');
    const dgs = Object.values(D.dungeons).filter((G) => G.chapter === ch);
    assert.ok(dgs.length >= 1, ch + ' dungeon');
    for (const G of dgs) assert.ok(rooms(G).some((R) => R.boss), ch + ' boss room');
  }
  for (const id of ['d_reedden', 'd_ringmootruin', 'd_stepsmine']) {
    const G = D.dungeons[id], R = rooms(G), kinds = R.map((r) => r.kind);
    assert.ok(R.length >= 8 && R.length <= 12, id + ' rooms ' + R.length);
    for (const k of ['dead', 'side', 'secret', 'camp', 'boss', 'mouth']) assert.ok(kinds.includes(k), id + ' has a ' + k + ' room');
    assert.ok(G.map.doors.some((d) => d[2] && (d[2].lock || d[2].lever)), id + ' a locked door');
    assert.ok(R.some((r) => Object.values(r.chests || {}).some((c) => c.secret)), id + ' a secret chest');
  }
  for (const G of Object.values(D.dungeons)) {
    if (['ch1', 'ch2', 'ch3'].includes(G.chapter)) continue;
    assert.ok(rooms(G).length >= 4 && rooms(G).length <= 6, G.name + ' 4-6 rooms');
    assert.ok(G.map.doors.some((d) => d[2] && (d[2].lock || d[2].lever)), G.name + ' one lock');
  }
});

test('a locked path says who opens it: the bridge waits for Wat, then it is built', () => {
  const s = st(['c3_causeway']);
  const lock = RPG.k24Locks(D, s, 'b_coppersteps', DAY).find((e) => e.b === 'eastbank');
  assert.ok(lock && lock.who === 'wat' && /Wat can build/.test(lock.hint));
  assert.ok(!RPG.k24Next(D, s, 'b_coppersteps', 'bridge', DAY).includes('eastbank'));
  s.seats.wat = true;
  assert.ok(RPG.k24Next(D, s, 'b_coppersteps', 'bridge', DAY).includes('eastbank'));
  assert.strictEqual(RPG.k24StopView(D, s, 'b_coppersteps', 'bridge', DAY).name, "Wat's Bridge");
  assert.strictEqual(RPG.k24BoardLook(D, s, 'b_coppersteps', DAY), 'bridge');
  for (const B of Object.values(D.boards)) for (const e of B.edges) if (e[2] && e[2].need) assert.ok(e[2].need.hint && e[2].need.who);
});

test('a seat skill edge opens only while that hero is in the party (Nell climbs, Rook picks, Wyn tracks)', () => {
  const s = st([], ['nell']);
  assert.ok(!RPG.k24EdgeView(D, s, 'b_coppersteps', 'upper', 'eyrie', DAY).open);
  s.party.push('nell');
  assert.ok(RPG.k24EdgeView(D, s, 'b_coppersteps', 'upper', 'eyrie', DAY).open);
  assert.strictEqual(RPG.k24EdgeView(D, st(), 'b_tallowmarket', 'lane2', 'grate', DAY).who, 'rook');
  assert.strictEqual(RPG.k24EdgeView(D, st(), 'b_mistfen', 'f1b', 'tracks', DAY).who, 'wyn');
});

test('a surprise stop shows after its event, with a New badge until visited', () => {
  assert.strictEqual(RPG.k24StopShown(D, st(), 'b_coppersteps', 'backroom', DAY), false);
  const s = st(['c6_mines']);
  const V = RPG.k24StopView(D, s, 'b_coppersteps', 'backroom', DAY);
  assert.ok(V && V.isNew && V.seat === 'wilda' && V.recruit);
  RPG.k24EnterBoard(D, s, 'b_coppersteps', 'inn');
  assert.ok(RPG.k24Walk(D, s, 'b_coppersteps', 'backroom', DAY).first);
  assert.strictEqual(RPG.k24StopView(D, s, 'b_coppersteps', 'backroom', DAY).isNew, false);
});

test('the map changes: the Ringmoot courtyard drains after the Gate Hulk', () => {
  const before = st(), after = st(['c2_gate']);
  assert.strictEqual(RPG.k24BoardLook(D, before, 'b_ringmoot', DAY), 'flooded');
  assert.strictEqual(RPG.k24BoardLook(D, after, 'b_ringmoot', DAY), 'drained');
  assert.ok(RPG.k24StopShown(D, before, 'b_ringmoot', 'moat', DAY) && !RPG.k24StopShown(D, after, 'b_ringmoot', 'moat', DAY));
  assert.ok(!RPG.k24StopShown(D, before, 'b_ringmoot', 'cellar', DAY) && RPG.k24StopShown(D, after, 'b_ringmoot', 'cellar', DAY));
  assert.strictEqual(RPG.k24StopView(D, after, 'b_ringmoot', 'court', DAY).name, 'Courtyard');
});

test('the Mist Fen fog zones open as the seed glows; zones keep their own foes and drops', () => {
  const s = st();
  const lock = RPG.k24Locks(D, s, 'b_mistfen', DAY).find((e) => e.b === 'f2a');
  assert.ok(lock && /seed glows/.test(lock.hint));
  s.flags.c2_fen1 = true;
  assert.ok(RPG.k24Next(D, s, 'b_mistfen', 'f1b', DAY).includes('f2a'));
  const Z = RPG.k24Zone(D, 'b_fenedge', 'eel1');
  assert.strictEqual(Z.id, 'eel');
  assert.ok(Z.only && Z.groups.every((g) => D.groups[g].foes.every((f) => f.id === 'fenEel')));
  assert.deepStrictEqual(RPG.k24Zone(D, 'b_coppersteps', 'upper').drops, ['blueore']);
});

test('night: the Old Crypt and the night foes show only by the real clock', () => {
  const s = st(['c2_done']);
  assert.strictEqual(RPG.k24StopShown(D, s, 'b_fenedge', 'crypt', DAY), false);
  assert.strictEqual(RPG.k24StopShown(D, s, 'b_fenedge', 'crypt', NIGHT), true);
  assert.strictEqual(RPG.k24StopView(D, s, 'b_fenedge', 'crypt', NIGHT).seat, 'gloamwell');
  assert.strictEqual(RPG.k24StopGroup(D, s, 'b_fenedge', 'reed1', DAY), 'fenedge_g1');
  assert.strictEqual(RPG.k24StopGroup(D, s, 'b_fenedge', 'reed1', NIGHT), 'fenedge_gn1');
  assert.deepStrictEqual(RPG.k24NightStops(D, s, DAY), []);
  assert.ok(RPG.k24NightStops(D, s, NIGHT).some((n) => n.id === 'n_gloamcrypt'));
  assert.ok(/night/.test(RPG.k24BoardLook(D, s, 'b_fenedge', NIGHT)));
});

test('a town falls and stays gone: Bramblewick burns, Bee moves to the Smoke Hives', () => {
  const before = st(), after = st(['c4_done']);
  assert.strictEqual(RPG.k24PlaceGone(D, before, 'bramblewick'), null);
  const G = RPG.k24PlaceGone(D, after, 'bramblewick');
  assert.ok(G && G.to === 'milldowns' && G.stop === 'smokehives' && G.rumour);
  const V = RPG.k24StopView(D, after, 'b_milldowns', 'bramblewick', DAY);
  assert.ok(V.ruin && V.kind === 'ruin' && V.seat === null && /Smoke Hives/.test(V.sign));
  assert.deepStrictEqual(RPG.k24SeatStopsNow(D, after, 'bee', DAY), [{ board: 'b_milldowns', stop: 'smokehives' }]);
  assert.deepStrictEqual(RPG.k24SeatStopsNow(D, before, 'bee', DAY), [{ board: 'b_milldowns', stop: 'bramblewick' }]);
  // the ruin is still a stop you can walk to: no dead end
  assert.ok(RPG.k24Next(D, after, 'b_milldowns', 'h1', DAY).includes('bramblewick'));
  // the burnt ferry house: one stop falls, the board stays
  assert.ok(RPG.k24StopView(D, st(['c1_brask']), 'b_lowferry', 'ferryhouse', DAY).ruin);
  assert.strictEqual(RPG.k24PlaceGone(D, st(['c1_brask']), 'lowferry'), null);
});

test('back-visits: Wat waits at Low Ferry after the Causeway, with rumour, letter and Seat Board line', () => {
  assert.ok(!RPG.k24BackVisits(D, st()).some((v) => v.seat === 'wat'));
  const s = st(['c3_causeway']);
  const v = RPG.k24BackVisits(D, s).find((x) => x.seat === 'wat');
  assert.ok(v && v.board === 'b_lowferry' && v.stop === 'hammering' && v.rumour && v.letter && v.line);
  assert.ok(RPG.k24StopShown(D, s, 'b_lowferry', 'hammering', DAY));
  s.seats.wat = true;
  assert.ok(!RPG.k24BackVisits(D, s).some((x) => x.seat === 'wat'));
});

test('war fronts move after army battles: Clasp camps become your outpost', () => {
  const before = st(), after = st(['c3_causeway']);
  assert.strictEqual(RPG.k24StopView(D, before, 'b_fencauseway', 'lines1', DAY).kind, 'fight');
  const V = RPG.k24StopView(D, after, 'b_fencauseway', 'lines1', DAY);
  assert.ok(V.kind === 'camp' && V.front === 'ours' && V.group === null);
  assert.strictEqual(RPG.k24StopView(D, after, 'b_fencauseway', 'lines2', DAY).kind, 'shop');
  // the land map: lands get their colour as the front pulls back
  assert.strictEqual(RPG.k24StopView(D, st(['c2_done']), 'b_landmap', 'steps', DAY).ink, 'clasp');
  assert.strictEqual(RPG.k24StopView(D, st(['c2_done', 'c3_causeway']), 'b_landmap', 'steps', DAY).ink, 'ours');
  assert.strictEqual(RPG.k24Front(D, st(['c3_causeway', 'c5_done']), 'b_landmap'), 5);
});

test('the paper map: the sea lane opens only with Mags; Seal Skerry only with the Mapmaker\'s rune', () => {
  const s = st(['c2_done', 'c3_done', 'c4_done', 'c5_docks']);
  const E = RPG.k24EdgeView(D, s, 'b_landmap', 'tallow', 'gull', DAY);
  assert.ok(E && !E.open && E.who === 'mags');
  s.seats.mags = true;
  assert.ok(RPG.k24EdgeView(D, s, 'b_landmap', 'tallow', 'gull', DAY).open);
  assert.strictEqual(RPG.k24StopShown(D, s, 'b_landmap', 'skerry', DAY), false);
  assert.strictEqual(RPG.k24StopShown(D, s, 'b_coppersteps', 'cairnvault', DAY), false);
  s.seats.wilda = true;
  assert.ok(RPG.k24Sees(D, s));
  assert.ok(RPG.k24EdgeView(D, s, 'b_landmap', 'gull', 'skerry', DAY).secret);
  assert.ok(RPG.k24StopShown(D, s, 'b_coppersteps', 'cairnvault', DAY));
  // the rune itself, attached to any hero, works the same
  const r = st();
  r.heroes.hedda = { runes: { head: 'pathmark' } };
  assert.ok(RPG.k24Sees(D, r));
});

test('walking: one open link at a time, no free roaming; the board also comes in engine route shape', () => {
  const s = st();
  assert.strictEqual(RPG.k24EnterBoard(D, s, 'b_lowferry'), 'landing');
  assert.strictEqual(RPG.k24Walk(D, s, 'b_lowferry', 'patrol', DAY), null);
  const w = RPG.k24Walk(D, s, 'b_lowferry', 'reeds', DAY);
  assert.ok(w && w.first && w.view.group === 'lowferry_g1');
  RPG.k24WalkBack(D, s);
  assert.strictEqual(s.world.at.b_lowferry, 'landing');
  const M = RPG.k24BoardMap(D, s, 'b_lowferry', DAY);
  assert.ok(M.places.landing && M.start === 'landing' && M.boss === 'fenroad');
  assert.ok(RPG.linked(M, 'landing').includes('reeds'));
  assert.ok(M.links.some((l) => l[2] && l[2].hint));   // the locked Fen road
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);   // save state stays plain JSON
});

test('the Void (framing D): a halftone board with Paper/Ink stops, red Wake stops and Corve at the edge', () => {
  const B = D.boards.b_void;
  assert.strictEqual(B.skin, 'halftone');
  const stops = Object.values(B.stops);
  assert.ok(stops.every((S) => ['paper', 'ink', undefined].includes(S.tone)));
  assert.ok(stops.filter((S) => S.kind === 'wake').every((S) => S.to.board === 'return' && S.accent));
  assert.strictEqual(D.dungeons[B.stops[B.boss].dungeon].boss, 'corve');
  assert.strictEqual(D.groups.d_voidedge_boss.boss, 'corve');
});

test('world files stay small and split (code under 40 KB)', () => {
  const dir = path.join(__dirname, '../games/rpg/k24/world');
  for (const f of fs.readdirSync(dir)) assert.ok(fs.statSync(path.join(dir, f)).size < 40 * 1024, f);
  const listed = require('../games/rpg/k24/world/files.js');
  for (const f of listed) assert.ok(fs.existsSync(path.join(dir, f)), f);
  assert.ok(!listed.includes('check.js'));
});
