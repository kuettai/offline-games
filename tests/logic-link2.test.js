// Linked games Phase 2 (v1.226.0): the only-way opens (6 Pip Climb pacts, 3 Bug Path boxes), Pip Rails solo quest
// prizes, big-game milestones, the Pip Farm Trade row (js/link.js mark), the Sudoku Challenge rules, and the 6 linked
// pacts in Pip Climb (locked until the Passport opens them; what each does). Design: offline-apps-design/linked-games/DESIGN.md 4.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const D = require('../js/link-data.js');
const Dice = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
global.SudokuLists = global.SudokuLists || {};
['hard', 'expert', 'master', 'extreme'].forEach((l) => require('../games/sudoku/lists/' + l + '.js'));
const Su = require('../games/sudoku/sudoku.js');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const D1 = '2026-12-27', D2 = '2026-12-28';
const opened = (st, u) => L.isOpen(st, L.OPEN[u].key);
const note = (st, id, r, day) => L.note(st, id, Object.assign({ result: 'win' }, r), at(day || D1));

test('opens: each task opens its pact or box, and only that', () => {
  const cases = [
    ['chess', { extra: { medium: 1 } }, 'temper'], ['xiangqi', { extra: { hard: 1 } }, 'temper'], ['animalchess', { extra: { medium: 1 } }, 'temper'],
    ['gomoku', { extra: { medium: 1 } }, 'temper'], ['word', { extra: { guesses: 4 } }, 'steady'], ['word', { extra: { guesses: 1 } }, 'steady'],
    ['nonogram', { level: 's10', extra: { random: false } }, 'bloom'], ['nonogram', { level: 'h10', extra: {} }, 'bloom'],
    ['sudoku', { level: 'master', extra: { mistakes: 2, challenge: true } }, 'marked'], ['target', { level: 'l2' }, 'tally'],
    ['anglehunt', { level: 'l6' }, 'ruler'], ['shapearea', { level: 'lC' }, 'ruler']
  ];
  for (const [g, r, u] of cases) {
    const st = mem(), out = note(st, g, r);
    assert.deepEqual(out.open, [u], g + ' ' + JSON.stringify(r));
    assert.ok(opened(st, u));
    assert.equal(Object.keys(L.read(st).open).length, 1);
  }
});

test('opens: near misses open nothing', () => {
  const miss = [
    ['chess', { extra: { easy: 1 } }], ['chess', { result: 'loss', extra: { medium: 1 } }], ['mancala', { extra: { medium: 1 } }],
    ['word', { extra: { guesses: 5 } }], ['word', { extra: {} }], ['nonogram', { level: 's10', extra: { random: true } }], ['nonogram', { level: 's15' }],
    ['sudoku', { level: 'master', extra: { mistakes: 2 } }], ['sudoku', { level: 'master', extra: { mistakes: 3, challenge: true } }],
    ['sudoku', { level: 'master-assist', extra: { mistakes: 0, assist: true, challenge: true } }], ['sudoku', { level: 'master', extra: { challenge: 1 } }],
    ['target', { level: 'l1' }], ['anglehunt', { level: 'l5' }], ['shapearea', { level: 'l4' }]
  ];
  for (const [g, r] of miss) {
    const st = mem();
    note(st, g, r);
    assert.deepEqual(L.read(st).open, {}, g + ' ' + JSON.stringify(r));
  }
});

test('opens: Car Park needs 5 different levels in Medium or harder', () => {
  const st = mem();
  for (let i = 0; i < 6; i++) note(st, 'carpark', { level: 'medium', link: 'L60' });
  note(st, 'carpark', { level: 'easy', link: 'L2' });
  note(st, 'carpark', { level: 'daily', daily: true, link: 'D1' });
  note(st, 'carpark', { level: 'hard' });   // no level id: counts nothing
  assert.deepEqual(L.read(st).prog.carpark, ['L60']);
  ['L101', 'L151', 'L52'].forEach((id) => note(st, 'carpark', { level: id === 'L151' ? 'expert' : 'hard', link: id }));
  assert.ok(!opened(st, 'spite'));
  const out = note(st, 'carpark', { level: 'medium', link: 'L77' });
  assert.deepEqual(out.open, ['spite']);
  assert.equal(note(st, 'carpark', { level: 'medium', link: 'L78' }, D2).open.length, 0, 'once');
});

test('opens: once ever, kept with the switch off; off opens nothing new', () => {
  const st = mem();
  assert.deepEqual(note(st, 'word', { extra: { guesses: 3 } }).open, ['steady']);
  const again = note(st, 'word', { extra: { guesses: 3 } }, D2);
  assert.deepEqual(again.open, []);
  L.setOn(st, false);
  assert.ok(opened(st, 'steady'), 'kept when off');
  assert.equal(note(st, 'chess', { extra: { hard: 1 } }, D2), null);
  assert.ok(!opened(st, 'temper'));
  const e = L.read(st).log.filter((x) => x.k === 'open');
  assert.equal(e.length, 1); assert.equal(e[0].g, 'steady');
});

test('Pip Rails quests: prizes at 2, 4 and 8 a world; the pact and the Spare Key; all 40', () => {
  const st = mem(), q = (w, i, day) => L.mark(st, 'piprails', 'q.' + w + '.q' + i, at(day || D1));
  assert.equal(q('shores', 1).open.length, 0);
  assert.equal(q('shores', 1), null, 'the same quest again');
  assert.deepEqual(q('shores', 2).open, ['spark']);
  q('wilds', 1); q('wilds', 2); q('wilds', 3);
  assert.deepEqual(q('wilds', 4).open, ['sparekey']);
  const c0 = L.read(st).coins;
  q('my', 1); assert.equal(q('my', 2).coins, 3);
  q('my', 3); assert.deepEqual(q('my', 4).looks, ['durian']);
  for (let i = 5; i < 8; i++) q('my', i);
  const m8 = q('my', 8);
  assert.equal(m8.coins, 10); assert.deepEqual(m8.looks, ['klsentral']);
  assert.equal(q('my', 9), null, '8 a world at most');
  assert.equal(L.read(st).coins - c0, 3 + 10, 'my 2 + my 8');
  assert.equal(L.mark(st, 'piprails', 'q.mars.q1', at(D1)), null);
  assert.equal(L.mark(st, 'piprails', 'shores', at(D1)), null);
  // All 40: +25 and the Rail Pass, outside the day cap.
  const all = mem(); let last = null;
  ['my', 'wilds', 'shores', 'realms', 'vale'].forEach((w) => { for (let i = 1; i <= 8; i++) last = L.mark(all, 'piprails', 'q.' + w + '.q' + i, at(D1)); });
  assert.ok(last.coins >= 25 && last.looks.indexOf('railpass') >= 0);
  const s = L.read(all);
  assert.equal(s.coins, 3 * 4 + 5 + 10 * 5 + 25);
  assert.equal(s.t.coins, 0, 'one-time pays are outside the cap');
});

test('milestones: +3 once a key, outside the cap; unknown kinds pay nothing', () => {
  const st = mem();
  assert.equal(L.mark(st, 'pipswap', 'boss.w2', at(D1)).coins, 3);
  assert.equal(L.mark(st, 'pipswap', 'boss.w2', at(D2)), null);
  assert.equal(L.mark(st, 'pipswap', 'boss.w3', at(D2)).coins, 3);
  assert.equal(L.mark(st, 'bugpath', 'world.attic', at(D2)).coins, 5);
  assert.equal(L.mark(st, 'pipswap', 'stars.w1', at(D2)), null);
  assert.equal(L.mark(st, 'nope', 'boss.w1', at(D2)), null);
  assert.equal(L.mark(st, 'pipswap', 'boss.W 2', at(D2)), null);
  const s = L.read(st);
  assert.equal(s.coins, 11); assert.equal(s.t.coins, 0);
  assert.ok(L.rows(s).some((r) => r.kind === 'mark' && r.n === 5));
});

test('Pip Farm Trade row: 2 Pennies once a day', () => {
  const st = mem();
  assert.equal(L.mark(st, 'pipfarm', 'trade', at(D1)).coins, 2);
  assert.equal(L.mark(st, 'pipfarm', 'trade', at(D1, 20)), null);
  assert.equal(L.mark(st, 'pipfarm', 'trade', at(D2)).coins, 2);
  assert.equal(L.mark(st, 'pipfarm', 'trade', at(D1)), null, 'clock set back');
  L.setOn(st, false);
  assert.equal(L.mark(st, 'pipfarm', 'trade', at('2026-12-29')), null, 'off');
  assert.equal(L.read(st).coins, 4);
});

test('save: Phase 2 fields read strictly', () => {
  const st = mem({ 'og.link.v1': JSON.stringify({ v: 1, open: { 'dice.pact.p-temper': D1, 'dice.pact.nope': D1, 'bugpath.box.tally': 'x' },
    looks: { durian: D1, hat: D1 }, marks: { 'pipswap.boss.w2': D1, 'evil.boss.w1': D1 }, rails: { shores: ['q1', 'q1', 'Q!', 'q2'], mars: ['q1'] },
    prog: { carpark: ['L1', 'L1', '<b>', 'L2'] }, t: { trade: 1 } }) });
  const s = L.read(st);
  assert.deepEqual(s.open, { 'dice.pact.p-temper': D1 });
  assert.deepEqual(s.looks, { durian: D1 });
  assert.deepEqual(s.marks, { 'pipswap.boss.w2': D1 });
  assert.deepEqual(s.rails, { shores: ['q1', 'q2'] });
  assert.deepEqual(s.prog.carpark, ['L1', 'L2']);
  assert.equal(s.t.trade, 1);
  assert.equal(L.opensOf(s).length, D.OPENS.length);
});

test('data: every open has a short id, a key and its game', () => {
  const keys = new Set();
  for (const o of D.OPENS) {
    assert.match(o.u, /^[a-z0-9]{1,8}$/); assert.ok(!keys.has(o.key)); keys.add(o.key);
    assert.ok(L.BY_ID[o.game] && L.BY_ID[o.go], o.u);
  }
  for (const w in D.RAILS) for (const p of D.RAILS[w]) { if (p.open) assert.ok(L.OPEN[p.open]); if (p.look) assert.ok(L.LOOK[p.look]); }
  // The 6 Pip Climb pacts: the keys js/link.js opens are the ones Pip Climb reads.
  assert.deepEqual(D.OPENS.filter((o) => o.game === 'dice').map((o) => o.key).sort(), M.LINKED.map((x) => 'dice.pact.' + x.id).sort());
});

test('Sudoku Challenge: a fresh shuffle of a Master or Extreme puzzle, one answer', () => {
  let r = 7;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const a = Su.challengeDeal(rnd), b = Su.challengeDeal(rnd);
  for (const g of [a, b]) {
    assert.ok(Su.CHALLENGE.levels.indexOf(g.difficulty) >= 0);
    assert.equal(Su.countSolutions(g.puzzle, 2), 1);
    assert.ok(Su.isValidSolution(g.solution));
    g.puzzle.forEach((v, i) => { if (v) assert.equal(v, g.solution[i]); });
  }
  assert.notDeepEqual(a.puzzle, b.puzzle);
  // Not a list puzzle as it stands (shuffled), for every list entry of its level.
  assert.ok(Su.list(a.difficulty).every((p) => p !== a.puzzle.join('')));
});

test('Sudoku Challenge: 2 mistakes at most, Assist off', () => {
  assert.equal(Su.challengeState({ mistakes: 0 }), 'play');
  assert.equal(Su.challengeState({ mistakes: 2, solved: true }), 'won');
  assert.equal(Su.challengeState({ mistakes: 3 }), 'lost');
  assert.equal(Su.challengeState({ mistakes: 3, solved: true }), 'lost');
  assert.equal(Su.challengeState({ mistakes: 0, assist: true, solved: true }), 'lost');
  assert.equal(Su.challengeState({ mistakes: 0, helped: true, solved: true }), 'lost', 'v1.347.0 a helped try (Next trick) is lost');
});

test('Pip Climb: 6 linked pacts, one a class, locked until the Passport opens them', () => {
  assert.equal(M.LINKED.length, 6);
  const cls = M.LINKED.map((x) => x.cls[0]).sort();
  assert.deepEqual(cls, Dice.CLASSES.map((k) => k.id).sort());
  const st = M.blank();
  for (const x of M.LINKED) {
    assert.ok(M.node(x.id) && M.node(x.id).tree === 'pact', x.id);
    assert.equal(M.node(x.id).cost, M.PACT_COST);
    assert.ok(!M.achDone(st, x.id), x.id + ' locked');
    assert.match(M.ach(x.id).text, /^Unlock: /);
  }
  // A run never opens one (only another game does).
  const s = Dice.newRun('RSN-48213'); s.over = { won: true }; s.ach = {}; s.level = 3;
  M.achRun(st, s);
  M.LINKED.forEach((x) => assert.ok(!M.achDone(st, x.id)));
  assert.deepEqual(M.linkSync(st, { 'dice.pact.p-temper': D1, 'bugpath.box.tally': D1 }), ['p-temper']);
  assert.ok(M.achDone(st, 'p-temper'));
  assert.deepEqual(M.linkSync(st, { 'dice.pact.p-temper': D1 }), [], 'once');
  assert.deepEqual(M.linkSync(st, {}), [], 'stays open');
  assert.ok(M.achDone(st, 'p-temper'));
  // Each fits its own class only.
  M.LINKED.forEach((x) => Dice.CLASSES.forEach((k) => assert.equal(M.pactFits(x, k.id, k.weapons[0].id), k.id === x.cls[0])));
});

function run(code, own) { const s = Dice.newRun(code); M.apply(s, own || [], null); return s; }
test('Pip Climb: what each linked pact does', () => {
  // Short Temper: Fury 2 at the start of a fight.
  let s = run('RSN-48213', ['p-temper']);
  Dice.startFight(s, 'rat', 0, false, false);
  assert.equal(s.fight.fury, Math.min(2, Dice.furyMax(s)));
  // ... and Fury cools 1 after every foe move (here a stunned one); without the pact it does not.
  const s0 = run('RSN-48213');
  Dice.startFight(s0, 'rat', 0, false, false);
  [s, s0].forEach((x) => { x.fight.fury = 2; x.fight.stun = true; x.fight.hp = 999; x.fight.max = 999; Dice.endTurn(x); });
  assert.equal(s.fight.fury, 1); assert.equal(s0.fight.fury, 2);
  // Steady Draw: 1 re-roll less a fight (never below 0).
  const a0 = run('RAS-48213'), a1 = run('RAS-48213', ['p-steady']);
  Dice.startFight(a0, 'rat', 0, false, false); Dice.startFight(a1, 'rat', 0, false, false);
  assert.equal(a1.fight.rrLeft, Math.max(0, a0.fight.rrLeft - 1));
  // Last Grudge: Grudge max 3 less.
  const g0 = run('RGT-48213'), g1 = run('RGT-48213', ['p-spite']);
  assert.equal(Dice.grudgeMax(g1), Dice.grudgeMax(g0) - 3);
  // Marked Deck: High Card plays as One Pair of its top die; max health -3.
  const k0 = run('RK-48213'), k1 = run('RK-48213', ['p-marked']);
  assert.equal(k1.maxHp, k0.maxHp - 3);
  Dice.startFight(k1, 'rat', 0, false, false); Dice.startFight(k0, 'rat', 0, false, false);
  const h0 = Dice.handEval(k0, [1, 3, 5, 7, 10], false, 0, false), h1 = Dice.handEval(k1, [1, 3, 5, 7, 10], false, 0, false);
  assert.equal(h0.id, 'high'); assert.equal(h1.id, 'pair'); assert.equal(h1.v, 10);
  assert.equal(Dice.handEval(k1, [2, 2, 5, 7, 9], false, 0, false).id, 'pair', 'a real pair stays a pair');
  assert.equal(Dice.handEval(k1, [4, 4, 4, 4, 4], false, 0, false).id, Dice.handEval(k0, [4, 4, 4, 4, 4], false, 0, false).id, 'Five of a Kind untouched');
  // Late Bloom: the Grove is shut on turn 1, open on turn 2.
  const d1 = run('RHB-48213', ['p-bloom']);
  Dice.startFight(d1, 'rat', 0, false, false);
  assert.equal(d1.fight.turn, 1);
  assert.ok(!Dice.groveOpen(d1.fight));
  const d0 = run('RHB-48213'); Dice.startFight(d0, 'rat', 0, false, false);
  assert.ok(Dice.groveOpen(d0.fight));
});
