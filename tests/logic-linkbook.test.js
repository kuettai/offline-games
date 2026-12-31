// The Link Book (v1.243.0, js/link-book.js, offline-apps-design/linked-games/link-book/DESIGN.md). Every link in the
// Linked games tables is in the book: each open, Pip Rails keepsake, Maths daily item, Collection link route, earned Pip
// item, festival piece, festival week, big win, Pip Town lot and Mastery piece. Every route and need kind is one the book
// knows, so a new kind fails here until the book reads it. The pact games match what really opens them (OGLink.note).
// Found links come from the saves, stay found once remembered, and Show all links is its own switch (default off).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const B = require('../js/link-book.js');
const C = require('../js/collect-data.js');
const D = require('../js/link-data.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 10);
const fresh = (x) => mem({ 'og.link.v1': Object.assign({ v: 1, on: 1, coins: 0, life: 0 }, x || {}) });
const ALL = B.links(), BY = {};
ALL.forEach((x) => { BY[x.id] = x; });
const GAMES = L.GAMES.map((g) => g[0]);   // the rows that count now (a Soon game, games/<id>/status.js, is left out)

test('every link has a known kind, real ends and words', () => {
  const ids = new Set();
  ALL.forEach((x) => {
    assert.ok(!ids.has(x.id), 'one id once: ' + x.id); ids.add(x.id);
    assert.ok(x.from.length >= 1, x.id + ': from');
    x.from.forEach((g) => assert.ok(g === 'any' || GAMES.includes(g), x.id + ': from ' + g));
    assert.ok(GAMES.includes(x.to) || ['passport', 'town', 'pip'].includes(x.to), x.id + ': to ' + x.to);
    assert.ok(!x.from.includes(x.to), x.id + ': not to itself');
    assert.ok(x.name && x.what && x.task, x.id + ': words');
  });
});

test('every open (pacts, Bug Path boxes) is in the book, and its games really open it', () => {
  D.OPENS.forEach((o) => {
    const x = BY['open.' + o.u];
    assert.ok(x, o.u); assert.strictEqual(x.to, o.game);
    assert.ok(x.from.includes(o.go), o.u + ': its go game');
  });
  // The pact games: a win in each opens it (the rules in js/link.js), and Pip Rails opens are from Pip Rails.
  const rec = { temper: { extra: { medium: true } }, ruler: { level: 'l6' } };
  Object.keys(rec).forEach((u) => {
    BY['open.' + u].from.forEach((g) => {
      const st = fresh(); L.note(st, g, Object.assign({ result: 'win' }, rec[u]), at('2027-01-10'));
      assert.ok(L.read(st).open[D.OPENS.find((o) => o.u === u).key], u + ' opens from ' + g);
    });
  });
  Object.keys(D.RAILS).forEach((w) => D.RAILS[w].forEach((p) => { if (p.open) assert.deepStrictEqual(BY['open.' + p.open].from, ['piprails'], p.open); }));
});

test('every Pip Rails keepsake, Maths daily item, festival and festival week is in the book', () => {
  Object.keys(D.RAILS).forEach((w) => D.RAILS[w].forEach((p) => {
    Object.keys(p).forEach((k) => assert.ok(['n', 'coins', 'look', 'open'].includes(k), 'a Pip Rails prize kind the book knows: ' + k));
    if (!p.look) return;
    const lk = D.LOOKS.find((x) => x.id === p.look);
    if (lk.to === 'piprails') assert.ok(!BY['look.' + p.look], 'a Pip Rails look for Pip Rails is not a link');
    else assert.strictEqual(BY['look.' + p.look].to, lk.to || 'passport', p.look);
  }));
  assert.ok(BY['look.' + D.RAILS_ALL.look]);
  D.ITEMS.forEach((it) => assert.strictEqual(BY['mail.' + it.id].to, it.game));
  assert.deepStrictEqual(BY['mail.snap'].from, L.PAGE_OF.maths);
  C.FESTS.forEach((f) => f.items.concat([f.wear]).forEach((id) => assert.ok(BY['fest.' + f.id + '.' + id], f.id + ' ' + id)));
  C.FW_ORDER.forEach((g) => assert.deepStrictEqual(BY['week.' + g].from, L.PAGE_OF[g]));
});

test('every Collection link route is in the book; every route kind is known', () => {
  const OWN = ['cpu', 'q', 'qall', 'solo', 'climb', 'climbAll', 'won', 'set', 'top', 'swapBoss', 'climbLv', 'qworlds', 'bpWorld', 'spider2', 'learn', 'learnAll', 'played'];   // v1.261.0 played: Pip Farm replants   // v1.244.0 Sudoku Learn (og.sudoku.learn)
  const LINK = ['rails', 'cf', 'stamps', 'pages', 'fest'], WORDS = ['own', 'n', 't', 'task', 'go', 'best', 'from'];
  C.ITEMS.forEach((it) => (it.routes || []).forEach((r, i) => {
    const kinds = Object.keys(r).filter((k) => !WORDS.includes(k));
    assert.strictEqual(kinds.length, 1, it.id + ' route ' + i + ': one kind, got ' + kinds);
    assert.ok(OWN.includes(kinds[0]) || LINK.includes(kinds[0]), it.id + ': a route kind the book knows: ' + kinds[0]);
    if (r.fest) assert.ok(ALL.some((x) => x.kind === 'fest' && x.fest === r.fest && x.id.endsWith('.' + it.id)), it.id + ': its festival link');
    else if (!r.own) assert.ok(BY['item.' + it.id + '.' + i], it.id + ' route ' + i);
    else if (r.climb || r.climbAll) assert.ok(ALL.some((x) => x.kind === 'climb' && x.items.includes(it.id)), it.id + ': in a Mastery row');
  }));
  assert.deepStrictEqual(BY['item.piprails.map.realms.1'].from, ['chess', 'xiangqi']);
  assert.strictEqual(BY['item.sudoku.mode.cross.1'].to, 'sudoku');
  assert.deepStrictEqual(BY['item.nonogram.mode.pip.1'].from, ['any']);
});

test('every earned Pip item, big win, Pip Town lot and Mastery piece is in the book', () => {
  D.WEAR.forEach((w) => {
    if (!w.need) return;
    Object.keys(w.need).forEach((k) => assert.ok(['pd', 'n', 'dn', 'stamps', 'pages', 'look', 'fest'].includes(k), w.id + ': a need kind the book knows: ' + k));
    if (w.need.look) assert.strictEqual(BY['look.' + w.need.look].to, 'pip', w.id);
    else if (w.need.fest) assert.ok(BY['fest.' + w.need.fest + '.' + w.id], w.id);
    else assert.deepStrictEqual(BY['wear.' + w.id].from, w.need.pd || ['any'], w.id);
  });
  D.BIG.forEach((b, i) => assert.ok(BY['big.' + i].from.length && BY['big.' + i].to === 'town'));
  GAMES.forEach((g) => assert.strictEqual(BY['lot.' + g].to, 'town', g));
  const climbItems = C.ITEMS.filter((it) => (it.routes || []).some((r) => r.climb || r.climbAll)).map((it) => it.id);
  const inBook = [].concat(...ALL.filter((x) => x.kind === 'climb').map((x) => x.items));
  assert.deepStrictEqual(inBook.slice().sort(), climbItems.slice().sort());
});

test('pages: Pip Climb takes the pacts in and gives Pip Town its pieces; Any game; the picker', () => {
  const p = B.page('dice', null);
  ['open.temper', 'open.steady', 'open.spark', 'open.spite', 'open.bloom', 'open.marked', 'look.starcliff'].forEach((id) => assert.ok(p.in.some((r) => r.link.id === id), id));
  assert.ok(p.out.some((r) => r.link.id === 'climb.warrior') && p.out.some((r) => r.link.id === 'item.piprails.map.shores.1'));
  assert.ok(B.page('chess', null).out.some((r) => r.link.id === 'open.temper' && r.other[0] === 'dice'));
  assert.ok(B.page('hidden', null).out.some((r) => r.link.id === 'mail.snap'));
  const any = B.page('any', null);
  assert.ok(any.in.length === 0 && any.out.some((r) => r.link.kind === 'fest'));
  const pk = B.picker({ found: {} });
  assert.strictEqual(pk[0].id, 'any');
  pk.slice(1).forEach((g) => g.games.forEach((x) => assert.ok(x.of > 0)));
  assert.strictEqual(pk.reduce((n, g) => n + g.games.length, 0) - 1, GAMES.length, 'every game has a link (its Pip Town lot)');
});

test('found: from the saves; remembered ones stay found; nothing found on a new phone', () => {
  assert.strictEqual(Object.keys(B.state(mem()).found).length, 0);
  const st = fresh();
  L.note(st, 'chess', { result: 'win', extra: { medium: true } }, at('2027-01-10'));
  L.note(st, 'hidden-div', { result: 'win', daily: true }, at('2027-01-10'));
  let s = B.state(st, at('2027-01-10'));
  assert.ok(s.found['open.temper'] && s.found['mail.snap'] && !s.found['mail.spool'] && !s.found['open.steady']);
  assert.ok(s.fresh.includes('open.temper'));
  assert.deepStrictEqual(B.remember(st, s, at('2027-01-10')).sort(), s.fresh.slice().sort());
  assert.strictEqual(B.state(st).fresh.length, 0, 'remembered: not fresh again');
  // the saves lose it (a restore of an older og.link.v1): the book still has it
  const o = JSON.parse(st.getItem('og.link.v1')); o.open = {}; o.dsticks = {}; o.log = []; st.setItem('og.link.v1', JSON.stringify(o));
  s = B.state(st);
  assert.ok(s.found['open.temper'] && s.found['mail.snap']);
  // a Pip Rails keepsake, a Pip Town lot, a Mastery piece
  const t = fresh({ looks: { durian: '2027-01-01' }, stamps: { sudoku: '2027-01-01' }, town: { sudoku: 1 } });
  t.setItem('og.dice.meta.v1', JSON.stringify({ won: { w: { sword: { 3: 0 } } } }));
  s = B.state(t);
  assert.ok(s.found['look.durian'] && s.found['lot.sudoku'] && s.found['climb.warrior'] && !s.found['climb.archer']);
  assert.deepStrictEqual(s.have['climb.warrior'], [1, 9]);
});

test('Show all links: off by default, its own key, a junk save reads as empty', () => {
  const st = mem();
  assert.strictEqual(B.showAll(st), false);
  B.setAll(st, true); assert.strictEqual(B.showAll(st), true);
  assert.deepStrictEqual(JSON.parse(st.getItem('og.link.book.v1')).all, 1);
  B.setAll(st, false); assert.strictEqual(B.showAll(st), false);
  const j = mem({ 'og.link.book.v1': { v: 1, all: 'yes', g: '<x>', f: { 'open.temper': 'bad', 'x"y': '2027-01-01', 'lot.dice': '2027-01-02' } } });
  assert.deepStrictEqual(B.read(j), { v: 1, all: 0, g: '', f: { 'lot.dice': '2027-01-02' } });
  assert.deepStrictEqual(B.read(mem({ 'og.link.book.v1': '{bad' })), { v: 1, all: 0, g: '', f: {} });
  // start page: saved, else the last game played with links, else Pip Climb
  assert.strictEqual(B.startPage(mem()), 'dice');
  assert.strictEqual(B.startPage(mem({ 'og.recent.v1': { sudoku: 5, chess: 9 } })), 'chess');
  B.setPage(st, 'word'); assert.strictEqual(B.startPage(st), 'word');
});
