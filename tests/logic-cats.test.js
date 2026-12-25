// Categories v2 (v1.122.0): search (names, sub lines, hidden tags), chips, Recently played, og.cats.v1.
// Run: node --test tests/logic-cats.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const Menu = require('../js/menu.js');

const ids = (gs) => gs.map((g) => g.id);

test('cats search: name starts first, then word starts, then sub line / tags; no case, no accents', () => {
  assert.deepEqual(ids(Menu.search('che')), ['chess', 'animalchess', 'xiangqi'], 'che: Chess, then Animal Chess and Chinese Chess A to Z');
  assert.deepEqual(ids(Menu.search('CHESS')), ids(Menu.search('chess')), 'no case');
  assert.deepEqual(ids(Menu.search('  ch\u00e9ss ')), ids(Menu.search('chess')), 'no accents, spaces trimmed');
  assert.deepEqual(ids(Menu.search('fra')), ['fractions'], 'name word start: Fraction Pieces');
  assert.deepEqual(ids(Menu.search('象')), ['xiangqi'], 'the Chinese name');
  assert.deepEqual(ids(Menu.search('zebra')), [], 'no match');
  assert.deepEqual(ids(Menu.search('')), [], 'empty: nothing (the page shows the groups instead)');
  // Sub line word starts count, inside a word does not.
  assert.ok(ids(Menu.search('hazards')).includes('tiptoe'), 'sub line: Minesweeper');
  assert.ok(!ids(Menu.search('azards')).includes('tiptoe'), 'sub line: word starts only');
  // A name match ranks above a tag match.
  const by = (id) => Menu.GAMES.find((g) => g.id === id);
  assert.deepEqual([Menu.score(by('chess'), 'chess'), Menu.score(by('xiangqi'), 'chess'), Menu.score(by('target'), 'ar'), Menu.score(by('animalchess'), 'jungle')], [4, 3, 2, 1],
    'name start 4, name word 3, inside the name 2, tag 1');
});

test('cats search: hidden tags (patience, chess, maths topics, 2 players)', () => {
  assert.deepEqual(ids(Menu.search('patience')).sort(), ['golf', 'klondike', 'spider', 'suitsort'], 'patience: Klondike, Spider, FreeCell, Golf');
  assert.deepEqual(ids(Menu.search('solitaire')).sort(), ['golf', 'klondike', 'spider', 'suitsort']);
  assert.deepEqual(ids(Menu.search('chess')).sort(), ['animalchess', 'chess', 'xiangqi'], 'the three chess games');
  for (const [q, id] of [['division', 'hidden'], ['perimeter', 'shapearea'], ['angles', 'anglehunt'], ['geometry', 'anglehunt'], ['geometry', 'shapearea'],
    ['fractions', 'fractions'], ['word problems', 'barmodels'], ['arithmetic', 'target'], ['addition', 'letters']]) {
    assert.ok(ids(Menu.search(q)).includes(id), `${q} finds ${id}`);
  }
  const maths = Menu.GAMES.filter((g) => g.group === 'maths').map((g) => g.id).sort();
  assert.deepEqual(ids(Menu.search('maths')).filter((id) => maths.includes(id)).sort(), maths, 'maths finds every maths game');
  const two = ids(Menu.search('2 players'));
  for (const g of Menu.GAMES.filter((x) => x.group === 'two')) assert.ok(two.includes(g.id), `2 players finds ${g.id}`);
  assert.ok(two.includes('gin'), '2 players finds Gin Rummy (play a friend)');
  // Tags are short, plain words; every game has some.
  for (const g of Menu.GAMES) {
    assert.ok(g.tags && /^[a-z0-9 ]+$/.test(g.tags) && g.tags.length <= 80, `${g.id} has a short tag list: ${g.tags}`);
  }
  for (const id of Object.keys(Menu.TAGS)) assert.ok(Menu.GAMES.some((g) => g.id === id), `tag entry ${id} is a game`);
});

test('cats chips: All then the groups in list order, counts add up', () => {
  assert.deepEqual(Menu.CHIPS.map((c) => c.id), ['all'].concat(Menu.GROUPS.map((g) => g.id)));
  assert.deepEqual(Menu.CHIPS.map((c) => c.name), ['All', 'Number grids', 'Pictures', 'Maths', 'Word', 'Cards', 'Quick', 'Adventure', 'Two players']);
  assert.equal(Menu.chipGames('all').length, Menu.GAMES.length);
  assert.deepEqual(ids(Menu.chipGames('cards')), ['suitsort', 'eights', 'golf', 'spider', 'klondike', 'gin', 'pipdefenders', 'pipflip', 'piprails']);
  assert.equal(Menu.CHIPS.slice(1).reduce((n, c) => n + Menu.chipGames(c.id).length, 0), Menu.GAMES.length, 'every game in exactly one chip');
});

test('cats Recently played: the last 4 opened from og.recent.v1, latest first; bad data is empty', () => {
  const r = Menu.recentGames({ golf: 300, chess: 500, sudoku: 100, word: 200, snake: 50, nope: 900, dice: 0 }, 4);
  assert.deepEqual(r.map((x) => x.game.id), ['chess', 'golf', 'word', 'sudoku'], 'unknown ids and 0 left out');
  assert.equal(r[0].t, 500);
  assert.deepEqual(Menu.recentGames(null, 4), []);
  assert.deepEqual(Menu.recentGames([1, 2], 4), []);
  assert.deepEqual(Menu.recentGames('x', 4), []);
  assert.equal(Menu.recentGames({ golf: 1, chess: 2 }, 4).length, 2, 'fewer than 4 played: only those');
  const now = 1e12;
  assert.equal(Menu.ago(now - 20e3, now), 'Just now');
  assert.equal(Menu.ago(now - 5 * 60e3, now), '5 min ago');
  assert.equal(Menu.ago(now - 3 * 3600e3, now), '3 h ago');
  assert.equal(Menu.ago(now - 30 * 3600e3, now), 'Yesterday');
  assert.equal(Menu.ago(now - 5 * 86400e3, now), '5 days ago');
});

test('cats og.cats.v1: chip and view kept; bad data falls back to All and List', () => {
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  try {
    assert.deepEqual(Menu.catsPrefs(), { chip: 'all', view: 'list' }, 'new player: All, List');
    mem[Menu.CATS_KEY] = JSON.stringify({ chip: 'cards', view: 'grid', q: 'chess' });
    assert.deepEqual(Menu.catsPrefs(), { chip: 'cards', view: 'grid' }, 'kept; no search text');
    mem[Menu.CATS_KEY] = JSON.stringify({ chip: 'gone', view: 'tiles' });
    assert.deepEqual(Menu.catsPrefs(), { chip: 'all', view: 'list' }, 'unknown chip and view');
    mem[Menu.CATS_KEY] = '{bad';
    assert.deepEqual(Menu.catsPrefs(), { chip: 'all', view: 'list' }, 'broken JSON');
  } finally { delete globalThis.localStorage; }
});
