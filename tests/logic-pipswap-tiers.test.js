// Pip Swap tiers and bosses (v1.198.0, offline-apps-design/match3-game/tiers): the play order (10 easy, 5 medium,
// 5 hard, 2 bosses a world), what opens what, the save move from v1 (stars by id, never lower), the boss tricks
// (belt, moth, lid), and the bosses' one board and one drop list, with a winning line for each that replays on the
// engine (tests/data/pipswap-boss-lines.json, from tools/pipswap-boss.js). Run: node --test tests/logic-pipswap-tiers.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipswap/pipswap.js');
const I = require('../games/pipswap/items.js');
const LINES = require('./data/pipswap-boss-lines.json');
const at = (r, c) => r * 8 + c;
const won = (ids) => { const b = {}; ids.forEach((n) => { b[n] = { st: 1, sc: 1 }; }); return { best: b, open: {} }; };

test('tiers: 7 worlds of 22 in play order; tips on the easy levels; hard ones have 2-3 goals; bosses last', () => {
  assert.equal(E.LEVELS.length, 154);
  E.WORLDS.forEach((W, w) => {
    assert.equal(W.ids.length, 22);
    W.ids.forEach((n, j) => {
      const lv = E.level(n), p = j + 1;
      assert.deepEqual(E.pos(n), { w, p });
      assert.equal(E.tierOf(n), p <= 10 ? 'easy' : p <= 15 ? 'medium' : p <= 20 ? 'hard' : 'boss');
      assert.equal(E.label(n), p > 20 ? 'Boss ' + (p - 20) : String(20 * w + p));
      assert.equal(!!lv.boss, p > 20); if (lv.boss) assert.equal(lv.boss, p - 20);
      if (p > 15 && p <= 20) assert.ok(lv.goals.length >= 2 && lv.goals.length <= 3, n + ': a hard level has 2-3 goals');
      if (p > 20) assert.ok(lv.goals.length >= 2 && lv.fixed > 0 && lv.hs && lv.tip, n + ': a boss has goals, a fixed seed, hand stars and a tip');
    });
    assert.ok(E.level(W.ids[0]).tip, 'World ' + (w + 1) + ' opens with a tip');
  });
  // every medium level has a shaped board (holes or needle eyes)
  E.WORLDS.forEach((W) => W.ids.slice(10, 15).forEach((n) => assert.ok(E.level(n).rows.join('').includes('.'), n + ': a medium level has a shape')));
});

test('tiers: level 10 opens the next world; 15 opens both bosses; earlier levels stay open', () => {
  const W0 = E.WORLDS[0], W1 = E.WORLDS[1];
  let sv = won(W0.ids.slice(0, 9));
  assert.equal(E.worldOpen(sv, 1), false, '9 won: World 2 still shut');
  assert.equal(E.levelOpen(sv, W0.ids[9]), true);
  sv = won(W0.ids.slice(0, 10));
  assert.equal(E.worldOpen(sv, 1), true, 'level 10 won: World 2 open');
  assert.equal(E.levelOpen(sv, W1.ids[0]), true); assert.equal(E.levelOpen(sv, W1.ids[1]), false);
  assert.equal(E.levelOpen(sv, W0.ids[10]), true, 'level 11 still open to finish');
  assert.equal(E.worldOpen(sv, 2), false);
  W0.boss.forEach((b) => assert.equal(E.levelOpen(sv, b), false, 'bosses shut before 15'));
  sv = won(W0.ids.slice(0, 15));
  W0.boss.forEach((b) => assert.equal(E.levelOpen(sv, b), true, 'both bosses open once 15 is won'));
  assert.equal(E.after(sv, W0.ids[14]), W0.ids[15], 'after 15: 16');
  assert.equal(E.after(sv, W0.ids[19]), W0.boss[0], 'after 20: Boss 1');
  sv.best[W0.boss[0]] = { st: 1, sc: 1 };
  assert.equal(E.after(sv, W0.boss[0]), W0.boss[1], 'after Boss 1: Boss 2');
  sv.best[W0.boss[1]] = { st: 1, sc: 1 };
  assert.equal(E.after(sv, W0.boss[1]), W1.ids[0], 'after both: the next world');
  assert.equal(E.nextUp(won([])), W0.ids[0]);
});

test('tiers: a v1 save keeps every star by id, keeps what it had open, and gets bosses past old level 15', () => {
  // a v1 player: World 1 all won (stars 1-3), World 2 ids 21-37 won, a game in play on 38; World 3 never opened
  const old = { v: 1, best: {}, days: { '2026-12-20': { st: 3, sc: 9000 } }, hint: false, tries: 7 };
  for (let n = 1; n <= 37; n++) old.best[n] = { st: 1 + (n % 3), sc: 4000 + n, lf: n % 5 };
  old.cur = E.start(E.level(38), 5);
  const sv = E.readSave(JSON.stringify(old));
  for (let n = 1; n <= 37; n++) { assert.equal(sv.best[n].st, old.best[n].st, n + ': same stars'); assert.equal(sv.best[n].sc, old.best[n].sc); }
  assert.equal(E.totalStars(sv), E.totalStars(old), 'no star lost');
  assert.equal(sv.v, 2); assert.equal(sv.hint, false); assert.equal(sv.tries, 7); assert.equal(sv.days['2026-12-20'].st, 3);
  assert.equal(sv.cur.id, 38); assert.equal(E.levelOpen(sv, 38), true, 'the game in play stays open');
  for (let n = 1; n <= 38; n++) assert.equal(E.levelOpen(sv, n), true, n + ' open as before');
  [141, 142, 143, 144].forEach((b) => assert.equal(E.levelOpen(sv, b), true, b + ': past old level 15 of its world, the boss opens'));
  assert.equal(E.worldOpen(sv, 2), true, 'World 3: its new level 10 is won (ids 21-37 hold it)');
  // a v1 player with World 1 ids 1-14 won only: no bosses, World 2 shut unless its new level 10 is won
  const o2 = { v: 1, best: {} }; for (let n = 1; n <= 14; n++) o2.best[n] = { st: 2, sc: 1 };
  const s2 = E.readSave(JSON.stringify(o2));
  assert.equal(E.levelOpen(s2, 141), false); assert.equal(E.levelOpen(s2, 15), true, 'old next level 15 kept open');
  assert.equal(E.worldOpen(s2, 1), !!s2.best[E.idAt(0, 10)]);
  // a v2 save round trips; a new win never lowers stars (the UI keeps the max)
  const s3 = E.readSave(JSON.stringify(sv));
  assert.deepEqual(s3.best, sv.best); assert.deepEqual(s3.open, sv.open);
  assert.ok(Object.keys(s3.open).every((k) => !s3.best[k]), 'open lists only levels not won');
});

test('bosses: the same board every try, and the same drops whatever the moves', () => {
  for (const lv of E.LEVELS.filter((l) => l.boss)) {
    const a = E.start(lv, 1), b = E.start(lv, 987654);
    assert.deepEqual(a.p, b.p, lv.n + ': same start');
    // two different first moves: the new buttons that drop are the next ones of one list
    const ms = E.legalMoves(a), drops = (S, m) => { const o = E.move(S, m[0], m[1]); return o.steps.filter((s) => s.type === 'fall').reduce((x, s) => x.concat(s.spawns.map((q) => E.kind(q.v))), []); };
    if (ms.length < 2) continue;
    const d1 = drops(a, ms[0]), d2 = drops(b, ms[ms.length - 1]), k = Math.min(d1.length, d2.length);
    assert.deepEqual(d1.slice(0, k), d2.slice(0, k), lv.n + ': the same drop list');
    // a saved game plays on the same (the drop stream is in the save)
    const c = JSON.parse(JSON.stringify(a)), m = E.legalMoves(a)[0];
    if (m) { E.move(a, m[0], m[1]); E.move(c, m[0], m[1]); assert.deepEqual(c.p, a.p, lv.n + ': after a reload too'); }
  }
  // normal levels keep their random drops
  assert.notDeepEqual(E.start(E.level(1), 1).p, E.start(E.level(1), 2).p);
});

test('bosses: each has a winning line within its own moves (1 star or more, no items), replayed on the engine', () => {
  for (const lv of E.LEVELS.filter((l) => l.boss)) {
    const line = LINES[lv.n];
    assert.ok(Array.isArray(line) && line.length > 0 && line.length <= lv.m, lv.n + ': a line of ' + (line || []).length + ' in ' + lv.m);
    const S = E.start(lv, 31337);
    line.forEach((m, j) => { assert.ok(!S.over, lv.n + ': still playing at swap ' + j); assert.equal(E.move(S, m[0], m[1]).ok, true, lv.n + ': swap ' + j + ' is legal'); });
    assert.equal(S.over, 'won', lv.n + ': the line wins'); assert.ok(S.stars >= 1 && !S.bought, lv.n + ': with a star, no items');
  }
});

test('bosses: hard for the human-like bot (about 15-30%: 7-40% of 60 runs), never shut to a first-time player (200 runs)', () => {
  for (const lv of E.LEVELS.filter((l) => l.boss)) {
    let h = 0, c = 0;
    for (let s = 1; s <= 60; s++) if (E.botRun(lv, s * 7919, { human: true }).won) h++;
    for (let s = 1; s <= 200 && !c; s++) if (E.botRun(lv, s * 7919, { human: 'casual' }).won) c++;
    assert.ok(h >= 4 && h <= 24, lv.n + ': human-like bot ' + h + ' of 60');
    assert.ok(c > 0, lv.n + ': the first-time bot wins some');
  }
});

test('bosses: +3 Moves works, and stars still count from the boss\u2019s own moves', () => {
  const lv = E.level(141), sv = E.blankSave(); sv.items.moves3 = 1;
  const S = E.start(lv, 1), m0 = S.moves;
  assert.equal(I.use(sv, S, 'moves3'), true); assert.equal(S.moves, m0 + 3); assert.equal(E.starLeft(S), m0);
});

test('boss tricks: a belt turns its pieces one square, a moth walks and waits, a lid holds until its key', () => {
  // belt: a row loop on a plain board
  const B = E.start({ n: 900, kinds: 5, rows: ['########', '########', '########', '########', '########', '########', '########', '########'], belt: [{ path: [[0, 0], [0, 1], [1, 1], [1, 0]] }], goals: [{ t: 'score', n: 1e9 }], m: 30, s: [1, 2] }, 5);
  const before = [at(0, 0), at(0, 1), at(1, 1), at(1, 0)].map((i) => B.p[i]);
  const turned = E.beltTurn(B);
  assert.equal(turned.length, 4);
  assert.deepEqual([at(0, 1), at(1, 1), at(1, 0), at(0, 0)].map((i) => B.p[i]), before, 'each piece one square along');
  // moth: steps along its path, swapping with the button there; never swappable; nothing falls past it
  const M = E.start({ n: 901, kinds: 5, rows: ['########', '########', '########', '########', '########', '########', '########', '########'], moth: [{ path: [[3, 3], [3, 4]] }], goals: [{ t: 'score', n: 1e9 }], m: 30, s: [1, 2] }, 5);
  assert.equal(M.p[at(3, 3)], E.MOTH);
  assert.equal(E.canSwap(M, at(3, 3), at(3, 2)), false, 'a moth is not swapped');
  const v = M.p[at(3, 4)]; E.mothWalk(M);
  assert.equal(M.p[at(3, 4)], E.MOTH); assert.equal(M.p[at(3, 3)], v);
  M.p[at(4, 4)] = E.EMPTY; E.fall(M); assert.equal(M.p[at(3, 4)], E.MOTH, 'the moth stays put in a fall');
  // lid: felt under it is safe until goal 0 is met
  const L = E.start({ n: 902, kinds: 5, rows: ['########', '########', '########', '########', '########', '########', 'ffffffff', 'ffffffff'], lid: [{ at: [6, 0, 7, 7], key: [0, 0] }], goals: [{ t: 'score', n: 100 }, { t: 'felt' }], m: 30, s: [1, 2] }, 5);
  assert.equal(L.lid[at(7, 0)], 1);
  L.p[at(7, 0)] = 0; L.p[at(7, 1)] = 0; L.p[at(7, 2)] = 0;
  E.resolve(L, [], 1, [], null);
  assert.equal(L.felt[at(7, 1)], 1, 'felt under a shut lid is not taken');
  L.score = 100; E.lidLift(L);
  assert.equal(L.lid[at(7, 0)], 0, 'the lid lifts when its key is met');
});
