// Pip Knights24 screens (games/rpg/k24/ui/, games/pipknights24/play.html) tests (OWNER: K6): registry, names,
// save state, saves and settings. Screen files have their own tests/logic-k24-ui-<part>.test.js.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const mem = () => ({ d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = String(v); } });

test('screen registry opens a screen and throws on an unknown one', () => {
  const host = { textContent: '' };
  K24UI.screens.__t = { open(h) { h.textContent = 'ok'; }, close() {} };
  K24UI.open('__t', host, {});
  assert.strictEqual(host.textContent, 'ok');
  assert.throws(() => K24UI.open('nope', host));
  delete K24UI.screens.__t;
});

test('every screen the contract names is registered', () => {
  for (const n of ['title', 'saves', 'settings', 'menus', 'muster', 'castle', 'rooms', 'smithy', 'runehall', 'seatboard', 'fight5', 'duel', 'board', 'town', 'cut', 'voidenter']) {
    if (!K24UI.screens[n]) { assert.fail('no screen ' + n); }
    assert.strictEqual(typeof K24UI.screens[n].open, 'function', n);
    assert.strictEqual(typeof K24UI.screens[n].close, 'function', n);
  }
});

test('names: cast renames and fallbacks', () => {
  // K3's story/text.js words win when present; the cast names must show either way
  assert.match(K24UI.name('heroes', 'gloamwell'), /Gloamwell/);
  assert.match(K24UI.name('people', 'banwick'), /Banwick/);
  assert.match(K24UI.name('people', 'hask'), /Hask/);
  assert.match(K24UI.name('foes', 'claspforeman'), /Harl/);
  assert.strictEqual(K24UI.name('places', 'lowferry'), 'Low Ferry');
  assert.strictEqual(K24UI.name('items', 'smokebomb'), 'Smokebomb');
  for (const id of RPG.k24Ids.heroes) assert.ok(K24UI.NAMES.heroes[id], id);
  for (const id of RPG.k24Ids.rooms) assert.ok(K24UI.NAMES.rooms[id], id);
  for (const id of RPG.k24Ids.places) assert.ok(K24UI.name('places', id).length > 1, id);
});

test('fresh game: Aled alone, full HP, valid save shape', () => {
  const st = K24UI.fresh(D);
  assert.deepStrictEqual(st.party, ['aled']);
  assert.deepStrictEqual(st.formation, { front: ['aled'], back: [] });
  assert.strictEqual(st.heroes.aled.hp, D.heroes.aled.hp);
  assert.strictEqual(st.heroes.aled.runes.head, 'heartwood');
  assert.ok(K24UI.validSave(st));
  JSON.parse(JSON.stringify(st));
});

test('demo saves: every tag is valid, party of 5 in 3 + 2 at ch3', () => {
  for (const tag of K24UI.DEMO_TAGS) assert.ok(K24UI.validSave(K24UI.demo(D, tag)), tag);
  const st = K24UI.demo(D, 'ch3');
  assert.strictEqual(st.party.length, 5);
  assert.strictEqual(st.formation.front.length, 3);
  assert.strictEqual(st.formation.back.length, 2);
  assert.strictEqual(Object.keys(st.seats).length, 11);
  for (const h of st.party) assert.ok(st.heroes[h].hp > 0, h);
  assert.strictEqual(Object.keys(K24UI.demo(D, 'full').seats).length, 24);
  assert.strictEqual(K24UI.demo(D, 'nope'), null);
});

test('saves: 3 slots, write / read / last, junk ignored', () => {
  const box = mem();
  assert.strictEqual(K24UI.lastSave(D, box), -1);
  const st = K24UI.demo(D, 'ch2');
  K24UI.writeSave(D, box, 1, st);
  assert.strictEqual(K24UI.lastSave(D, box), 1);
  const back = K24UI.loadSave(D, box, 1);
  assert.deepStrictEqual(back.party, st.party);
  assert.strictEqual(K24UI.readSaves(D, box).slots.length, 3);
  assert.throws(() => K24UI.writeSave(D, box, 3, st));
  box.setItem(D.saveKey, '{bad json');
  assert.deepStrictEqual(K24UI.readSaves(D, box).slots, [null, null, null]);
  box.setItem(D.saveKey, JSON.stringify({ v: 1, slots: [{ v: 1 }, null, null], last: 0 }));
  assert.strictEqual(K24UI.loadSave(D, box, 0), null);
  assert.match(K24UI.saveLine(D, st), /Chapter 2 · Lv 7 · 4\/24 seats/);
});

test('settings: bluffs default from D.rules, round trip', () => {
  const box = mem();
  const s = K24UI.readSettings(D, box);
  assert.strictEqual(s.bluffs, !!D.rules.duelBluffs);
  assert.strictEqual(s.cuts, true);
  K24UI.writeSettings(D, box, { bluffs: true, cuts: false, motion: 'calm' });
  assert.deepStrictEqual(K24UI.readSettings(D, box), { bluffs: true, cuts: false, motion: 'calm', pad: true });
  K24UI.writeSettings(D, box, { bluffs: true, cuts: false, motion: 'calm', pad: false });   // 15.22: the walk pad choice is kept
  assert.strictEqual(K24UI.readSettings(D, box).pad, false);
});

test('stand-ins only fill ids the data lacks', () => {
  assert.strictEqual(K24UI.heroData(D, 'aled'), D.heroes.aled);
  assert.ok(K24UI.heroData(D, 'nobody').demo);
  for (const h of ['ewan', 'wyn']) if (!D.heroes[h]) assert.ok(K24UI.heroData(D, h).demo, h); else assert.strictEqual(K24UI.heroData(D, h), D.heroes[h]);
  assert.strictEqual(K24UI.foeData(D, 'reedrat'), D.foes.reedrat);
  assert.ok(K24UI.foeData(D, 'nobow').demo);
  assert.strictEqual(K24UI.foeData(D, 'nobow').row, 'back');
});

test('muster plan: place swaps, bench, add, groups', () => {
  const P = K24UI.musterPlan;
  const f = { front: ['aled', 'ewan', 'hedda'], back: ['wyn', 'saffi'] };
  assert.deepStrictEqual(P.place(f, 'wyn', 'front', 0), { front: ['wyn', 'ewan', 'hedda'], back: ['aled', 'saffi'] });
  assert.deepStrictEqual(P.place(f, 'tansy', 'front', 1), { front: ['aled', 'tansy', 'hedda'], back: ['wyn', 'saffi'] });
  assert.deepStrictEqual(P.bench(f, 'ewan'), { front: ['aled', 'hedda'], back: ['wyn', 'saffi'] });
  assert.strictEqual(P.add(f, 'tansy', 'front'), null);
  assert.deepStrictEqual(P.add({ front: ['aled'], back: [] }, 'wyn', 'back'), { front: ['aled'], back: ['wyn'] });
  assert.deepStrictEqual(P.groups({ aled: 0, ewan: 1, wyn: 0, saffi: -1 }, 2), [['aled', 'wyn'], ['ewan']]);
  const st = K24UI.demo(D, 'ch3');
  const ros = P.roster(D, st);
  assert.deepStrictEqual(ros.slice(0, 5), st.party);
  assert.ok(ros.length > 5);
});

test('muster: k24SetParty accepts a demo swap (real K1 when merged)', () => {
  const st = K24UI.demo(D, 'ch3');
  const nf = K24UI.musterPlan.place(K24UI.rows(st), 'tansy', 'front', 2);
  const r = RPG.k24SetParty(D, st, nf.front, nf.back);
  if (r.why === 'stub') return;
  assert.ok(r.ok, r.why);
  assert.deepStrictEqual(st.formation.front, ['aled', 'ewan', 'tansy']);
});
