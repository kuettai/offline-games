// What's new by game (v1.200.0): every item has valid game tags, and the home's Recently updated strip.
// Run: node --test tests/logic-gamelog.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/menu/gamelog.js');
const C = require('../js/changelog.js');
const OLD = require('../js/changelog-old.js');
const Menu = require('../js/menu.js');
const { named } = require('../tools/changelog-tag.js');

const ALL = C.list.concat(OLD.list);
const IDS = Menu.GAMES.map((g) => g.id);

test('gamelog: every What\'s new item is { g: [game ids or "app"], t: text } (run node tools/changelog-tag.js)', () => {
  for (const v of ALL) {
    for (const it of v.items) {
      assert.ok(it && typeof it === 'object' && typeof it.t === 'string' && it.t.length > 0,
        v.version + ': an item is { g, t }; run node tools/changelog-tag.js to tag plain strings: ' + JSON.stringify(it).slice(0, 80));
      assert.ok(Array.isArray(it.g) && it.g.length >= 1 && new Set(it.g).size === it.g.length, v.version + ': g is a list of tags: ' + it.t.slice(0, 60));
      for (const id of it.g) assert.ok(id === G.APP || IDS.includes(id), v.version + ': "' + id + '" is a menu game id or "app": ' + it.t.slice(0, 60));
    }
  }
});

test('gamelog: a line that names a game carries that game\'s tag', () => {
  for (const v of ALL) for (const it of v.items) {
    for (const id of named(it.t)) assert.ok(it.g.includes(id), v.version + ': names ' + id + ' but is tagged ' + it.g + ': ' + it.t.slice(0, 60));
  }
  assert.deepEqual(named('Chinese Chess and Animal Chess: a new look'), ['xiangqi', 'animalchess']);
  assert.deepEqual(named('Word Hunt: bigger letters'), ['wordhunt']);
  assert.deepEqual(named('Dice Dungeon is now Pip Climb'), ['dice']);
  assert.deepEqual(named('Three new word games'), []);
});

test('gamelog: every menu game has at least one item; forGame keeps the order and only its items', () => {
  for (const id of IDS) assert.ok(G.forGame(ALL, id).length >= 1, id + ' has a What\'s new item');
  const swap = G.forGame(ALL, 'pipswap');
  for (let i = 1; i < swap.length; i++) assert.ok(G.cmp(swap[i - 1].version, swap[i].version) > 0);
  const raw = ALL.reduce((n, v) => n + v.items.filter((it) => it.g.includes('pipswap')).length, 0);
  assert.equal(swap.reduce((n, v) => n + v.items.length, 0), raw);
  assert.ok(G.forGame(ALL, G.APP).length >= 5, 'App and home has its own list');
});

test('gamelog: the strip is exactly the 7 games changed last, newest first, from the data', () => {
  const idx = G.index(ALL);
  const s = G.strip(idx, IDS);
  assert.equal(s.length, 7);
  assert.equal(new Set(s.map((x) => x.id)).size, 7);
  // By hand: walk the items newest first and take the first 7 different games (menu order within one item).
  // v1.202.0 lines marked np (no play change) do not count.
  const byItem = [];
  for (const v of ALL) for (const it of v.items) {
    if (it.np) continue;
    for (const id of IDS.filter((x) => it.g.includes(x))) if (!byItem.includes(id)) byItem.push(id);
  }
  assert.deepEqual(s.map((x) => x.id), byItem.slice(0, 7));
  for (const x of s) {
    const v = ALL.find((y) => y.items.some((it) => it.g.includes(x.id) && !it.np));
    assert.equal(x.v, v.version, x.id + ' latest version');
    assert.equal(x.d, v.date);
    assert.equal(x.nw, v.items.some((it) => it.g.includes(x.id) && G.isDebut(it.t)), x.id + ' New or Updated');
    assert.ok(typeof x.h === 'string' && x.h.split(' ').length >= 3 && x.h.split(' ').length <= 6, x.id + ' has a 3-6 word poster hook (h) on its latest version: ' + x.h);
  }
  // Only ids given count, and n caps it.
  assert.deepEqual(G.strip(idx, ['sudoku', 'dice'], 7).map((x) => x.id).sort(), ['dice', 'sudoku']);
  assert.equal(G.strip(idx, IDS, 3).length, 3);
});

test('gamelog: New when the latest version brings the game in; a later fix makes it Updated', () => {
  const list = [
    { version: 'v2.0.1', date: '2027-01-03', items: [{ g: ['snake'], t: 'Snake: faster.' }] },
    { version: 'v2.0.0', date: '2027-01-02', items: [{ g: ['piprails'], t: 'New game: Pip Rails. Draw track.' }, { g: ['snake', 'app'], t: 'Snake and the menu: bigger buttons.' }] },
    { version: 'v1.9.0', date: '2027-01-01', items: [{ g: ['snake'], t: 'New games: Word and Snake.' }] }
  ];
  const idx = G.index(list);
  assert.deepEqual(G.strip(idx, ['snake', 'piprails', 'word']), [
    { id: 'snake', v: 'v2.0.1', d: '2027-01-03', nw: false },
    { id: 'piprails', v: 'v2.0.0', d: '2027-01-02', nw: true }]);
  assert.ok(!idx.app);
  assert.ok(G.isDebut('New card game: Golf.') && G.isDebut('Three new word games: X') && !G.isDebut('New names for four games'));
});

test('gamelog: the new-since-you-played dot', () => {
  const idx = { dice: { v: 'v1.200.0', d: '2026-12-25' } };
  assert.equal(G.newSince(idx, 'dice', 'v1.198.0'), true);
  assert.equal(G.newSince(idx, 'dice', 'v1.200.0'), false);
  assert.equal(G.newSince(idx, 'dice', null, 0), false, 'never played: no dot');
  assert.equal(G.newSince(idx, 'dice', null, new Date(2026, 11, 24, 20).getTime()), true, 'played the day before');
  assert.equal(G.newSince(idx, 'dice', null, new Date(2026, 11, 25, 9).getTime()), false, 'played that day');
  assert.equal(G.newSince(idx, 'sudoku', 'v1.0.0'), false);
  assert.equal(G.short('2026-12-25', new Date(2026, 5, 1).getTime()), '25 Dec');
  assert.equal(G.short('2025-01-02', new Date(2026, 5, 1).getTime()), '2 Jan 2025');
  assert.equal(G.text('plain'), 'plain');
  assert.deepEqual(G.tags('plain'), ['app']);
});
