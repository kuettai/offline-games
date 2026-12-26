// Animal Chess: move rules (steps, water, jumps, rat blocks, traps, rat vs elephant with both
// option values, dens), wins and draws, move counts from the start (checked by hand at depth 1-2,
// and the board rules agree with the computer's fast board deeper), and the computer (legal, in
// time, takes a win in 1, guards its den, respects the option, Medium beats Easy, Hard beats Medium).
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../games/animalchess/animalchess.js');

// 'd5' -> square index (row 0 = rank 9).
const sq = (n) => (9 - +n.slice(1)) * 7 + 'abcdefg'.indexOf(n[0]);
// A position from { square: letter }, side to move, option.
function pos(map, turn, ert) {
  const b = new Array(63).fill('');
  for (const k in map) b[sq(k)] = map[k];
  const rows = [];
  for (let r = 0; r < 9; r++) {
    let s = '', n = 0;
    for (let c = 0; c < 7; c++) { const p = b[r * 7 + c]; if (!p) { n++; continue; } if (n) s += n; n = 0; s += p; }
    rows.push(s + (n ? n : ''));
  }
  const fen = rows.join('/') + ' ' + (turn || 'r');
  return { fen, st: A.create(fen, { ert: ert !== false }) };
}
const to = (st, from) => A.targets(st, sq(from)).map(A.where).sort();
function slowPerft(st, d) {
  const list = A.allMoves(st.board, st.turn, st.opts);
  if (d === 1) return list.length;
  let n = 0;
  for (const [f, t] of list) { A.move(st, f, t); n += st.result ? 1 : slowPerft(st, d - 1); A.undo(st); }
  return n;
}
let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// A fake clock for the computer, so a busy machine never changes a result (v1.211.1). think() reads Date.now() once
// at the start, once every 1024 nodes and once at the end. Here each read moves the clock TICK ms, so its time limit
// becomes a node limit: Hard's 700 ms is about 1.75M nodes, what it searches alone on this machine (about 2500 nodes
// a ms). The same calls then search the same nodes on every run, quiet or busy. The game itself still uses real time.
const TICK = 0.4;
function think(st, opts) {
  const real = Date.now;
  let t = real();
  Date.now = () => (t += TICK);
  try { return A.think(st, opts); } finally { Date.now = real; }
}

test('animalchess: start position, Blue moves first, 8 animals a side in the design squares', () => {
  const st = A.create();
  assert.equal(st.turn, 'b');
  assert.equal(st.opts.ert, true, 'Elephant can take Rat: on by default');
  const want = { a1: 'T', g1: 'L', b2: 'C', f2: 'D', a3: 'E', c3: 'W', e3: 'P', g3: 'R',
    g9: 't', a9: 'l', f8: 'c', b8: 'd', g7: 'e', e7: 'w', c7: 'p', a7: 'r' };
  for (const k in want) assert.equal(st.board[sq(k)], want[k], k);
  assert.equal(st.board.filter(Boolean).length, 16);
  assert.equal(A.denOf(sq('d1')), 'r'); assert.equal(A.denOf(sq('d9')), 'b');
  assert.deepEqual(['c1', 'e1', 'd2'].map((k) => A.trapOf(sq(k))), ['r', 'r', 'r']);
  assert.deepEqual(['c9', 'e9', 'd8'].map((k) => A.trapOf(sq(k))), ['b', 'b', 'b']);
  assert.equal(['b4', 'c5', 'b6', 'e4', 'f6', 'f5'].every((k) => A.water(sq(k))), true);
  assert.equal(['a5', 'd5', 'g5', 'b3', 'b7'].some((k) => A.water(sq(k))), false);
});

test('animalchess: move counts, by hand at depth 1-2, and the two engines agree to depth 4', () => {
  // Blue at the start: Lion 2 (b9, a8), Tiger 2, Dog 4, Cat 4, Rat 3 (a8, a6, b7),
  // Leopard 3 (c8, b7, d7; c6 is water), Wolf 3 (e8, d7, f7), Elephant 3 (g8, g6, f7) = 24.
  assert.equal(A.perft(null, 1), 24);
  assert.equal(A.perft(A.START.replace(' b', ' r'), 1), 24, 'Red the same, turned round');
  // No Blue move reaches a Red animal or changes a Red move: 24 x 24.
  assert.equal(A.perft(null, 2), 576);
  for (const ert of [true, false]) {
    const st = A.create(null, { ert });
    for (let d = 1; d <= 4; d++) assert.equal(slowPerft(st, d), A.perft(null, d, { ert }), 'depth ' + d + ' ert ' + ert);
  }
  assert.equal(A.perft(null, 3), 12240);
  // The option only shows once an elephant meets a rat.
  assert.equal(A.perft(null, 4, { ert: true }) - A.perft(null, 4, { ert: false }), 1);
  // A lone Red Lion on d5: d6, d4 and the two jumps a5, g5 = 4. Blue Rat a9: a8, b9 = 2. Depth 2 = 4 x 2.
  const { fen } = pos({ d5: 'L', a9: 'r' }, 'r');
  assert.equal(A.perft(fen, 1), 4);
  assert.equal(A.perft(fen, 2), 8);
  assert.equal(slowPerft(A.create(fen), 3), A.perft(fen, 3));
});

test('animalchess: steps, no diagonals, only the rat swims, never into your own den', () => {
  let { st } = pos({ d5: 'D', a9: 'r' });
  assert.deepEqual(to(st, 'd5'), ['d4', 'd6'], 'dog between the pools: water left and right');
  ({ st } = pos({ c2: 'W', a9: 'r' }));
  assert.deepEqual(to(st, 'c2'), ['b2', 'c1', 'c3', 'd2']);
  ({ st } = pos({ d2: 'C', a9: 'r' }));
  assert.deepEqual(to(st, 'd2'), ['c2', 'd3', 'e2'], 'not into the own den d1');
  ({ st } = pos({ c3: 'R', a9: 'r' }));
  assert.deepEqual(to(st, 'c3'), ['b3', 'c2', 'c4', 'd3'], 'the rat walks into the water');
  ({ st } = pos({ b5: 'R', a9: 'r' }));
  assert.deepEqual(to(st, 'b5'), ['a5', 'b4', 'b6', 'c5'], 'and swims');
});

test('animalchess: lion and tiger jump the pools both ways; a rat of either side in the water blocks', () => {
  let { st } = pos({ d5: 'L', a9: 'r' });
  assert.deepEqual(to(st, 'd5'), ['a5', 'd4', 'd6', 'g5']);
  ({ st } = pos({ c3: 'T', a9: 'r' }));
  assert.deepEqual(to(st, 'c3'), ['b3', 'c2', 'c7', 'd3'], 'tiger jumps up over c4-c6');
  ({ st } = pos({ c7: 'T', a9: 'r' }));
  assert.ok(to(st, 'c7').includes('c3'), 'and down');
  ({ st } = pos({ a5: 'l', a1: 'R' }, 'b'));
  assert.ok(to(st, 'a5').includes('d5'), 'blue lion jumps left to right');
  for (const rat of ['r', 'R']) {
    ({ st } = pos({ d5: 'L', f5: rat, a9: 'd', a1: 'C' }));
    assert.deepEqual(to(st, 'd5'), ['a5', 'd4', 'd6'], 'rat ' + rat + ' in f5 blocks the jump to g5');
    assert.deepEqual(A.blockedJumps(st.board, sq('d5')).map((j) => [A.where(j.to), A.where(j.by)]), [['g5', 'f5']]);
    ({ st } = pos({ c3: 'T', c5: rat, a9: 'd', a1: 'C' }));
    assert.ok(!to(st, 'c3').includes('c7'), 'rat ' + rat + ' in c5 blocks the tiger');
  }
  // Take where it lands, if the rank allows.
  ({ st } = pos({ d5: 'L', g5: 'p', a5: 'e', a9: 'r' }));
  assert.deepEqual(to(st, 'd5'), ['d4', 'd6', 'g5'], 'takes the leopard on g5, not the elephant on a5');
  ({ st } = pos({ d5: 'L', g5: 'D', a9: 'r' }));
  assert.ok(!to(st, 'd5').includes('g5'), 'not onto its own animal');
  ({ st } = pos({ d5: 'P', a9: 'r' }));
  assert.deepEqual(to(st, 'd5'), ['d4', 'd6'], 'a leopard does not jump');
  const r = A.move(st = pos({ d5: 'L', a9: 'r' }).st, sq('d5'), sq('a5'));
  assert.equal(r.jump, true);
});

test('animalchess: the rat, the water and the elephant (option on and off)', () => {
  for (const ert of [true, false]) {
    // A Rat in the water cannot take the Elephant on land; from land it can.
    let { st } = pos({ b5: 'R', a5: 'e', g9: 'c' }, 'r', ert);
    assert.ok(!to(st, 'b5').includes('a5'), 'rat in b5 water: no');
    ({ st } = pos({ a4: 'R', a5: 'e', g9: 'c' }, 'r', ert));
    assert.ok(to(st, 'a4').includes('a5'), 'rat on land takes the elephant');
    // A Rat in the water takes nothing on land, and is taken only by a Rat in the water.
    ({ st } = pos({ b5: 'R', a5: 'c', g9: 'c' }, 'r', ert));
    assert.ok(!to(st, 'b5').includes('a5'), 'not even a cat');
    ({ st } = pos({ b5: 'R', b4: 'r', g9: 'c' }, 'r', ert));
    assert.ok(to(st, 'b5').includes('b4'), 'water rat takes water rat');
    ({ st } = pos({ a5: 'R', b5: 'r', g9: 'c' }, 'r', ert));
    assert.ok(!to(st, 'a5').includes('b5'), 'land rat cannot take a rat in the water');
    ({ st } = pos({ a5: 'E', b5: 'r', g9: 'c' }, 'r', ert));
    assert.ok(!to(st, 'a5').includes('b5'), 'nor can an elephant');
    // Elephant next to a Rat on land: the option decides.
    ({ st } = pos({ a4: 'E', a5: 'r', g9: 'c' }, 'r', ert));
    assert.equal(to(st, 'a4').includes('a5'), ert, 'elephant takes rat: ' + ert);
    assert.equal(A.canTake(st.board, sq('a4'), sq('a5'), st.opts), ert);
  }
  // The rat takes the elephant, but not the cat (rank 2).
  const { st } = pos({ a4: 'R', a5: 'c', g9: 'c' });
  assert.ok(!to(st, 'a4').includes('a5'));
});

test('animalchess: traps: rank 0 in a foe trap, a trapped animal still bites, own traps do nothing', () => {
  // Blue Lion in Red trap c1: the Red Cat on b1 takes it.
  let { st } = pos({ c1: 'l', b1: 'C', c2: 'W', a9: 'r' }, 'r');
  assert.ok(to(st, 'b1').includes('c1'), 'cat takes the trapped lion');
  assert.ok(to(st, 'c2').includes('c1'), 'wolf too');
  // The Lion, still in the trap, takes the Wolf with its own rank.
  ({ st } = pos({ c1: 'l', c2: 'W', a1: 'C' }, 'b'));
  assert.ok(to(st, 'c1').includes('c2'), 'trapped lion takes the wolf');
  // Red Wolf in its own trap c1: the Blue Dog next to it does not take it.
  ({ st } = pos({ c1: 'W', c2: 'd', a9: 'r' }, 'b'));
  assert.ok(!to(st, 'c2').includes('c1'), 'own trap: the wolf keeps rank 4');
  // Blue's own trap d8 the other way round.
  ({ st } = pos({ d8: 'w', d7: 'D', a1: 'R' }, 'r'));
  assert.ok(!to(st, 'd7').includes('d8'));
  ({ st } = pos({ d8: 'E', d7: 'c', a1: 'R' }, 'b'));
  assert.ok(to(st, 'd7').includes('d8'), 'Red Elephant in a Blue trap: the Blue Cat takes it');
  assert.deepEqual(A.attackers(st.board, sq('d8'), st.opts).map(A.where), ['d7']);
});

test('animalchess: wins: the den, all taken, no move; the den counts at once', () => {
  let { st } = pos({ d8: 'R', a1: 'c', g1: 'e' }, 'r');
  assert.deepEqual(A.denDanger(st.board, 'b').map(A.where), ['d8'], 'a red rat next to the blue den');
  let r = A.move(st, sq('d8'), sq('d9'));
  assert.deepEqual(st.result, { winner: 'r', reason: 'den' });
  assert.equal(A.move(st, sq('a1'), sq('a2')), false, 'nothing after the end');
  ({ st } = pos({ a4: 'L', a5: 'r' }, 'r'));
  A.move(st, sq('a4'), sq('a5'));
  assert.deepEqual(st.result, { winner: 'r', reason: 'all' });
  // A lone Blue Cat in the a9 corner, boxed in by bigger animals.
  ({ st } = pos({ a9: 'c', a8: 'L', c9: 'E', g1: 'D' }, 'r'));
  r = A.move(st, sq('c9'), sq('b9'));
  assert.ok(r);
  assert.equal(A.allMoves(st.board, 'b', st.opts).length, 0);
  assert.deepEqual(st.result, { winner: 'r', reason: 'stuck' });
  ({ st } = pos({ a1: 'T', g9: 't' }, 'r'));
  A.resign(st, 'r');
  assert.deepEqual(st.result, { winner: 'b', reason: 'resign' });
});

test('animalchess: draws: the same position 3 times, 100 moves with no take, an agreed offer; undo clears it', () => {
  let { st } = pos({ a1: 'T', g9: 't' }, 'r');
  const loop = [['a1', 'a2'], ['g9', 'g8'], ['a2', 'a1'], ['g8', 'g9']];
  for (const [f, t] of loop.concat(loop)) A.move(st, sq(f), sq(t));
  assert.deepEqual(st.result, { winner: null, reason: 'repetition' });
  A.undo(st);
  assert.equal(st.result, null);
  // 100 quiet moves: a long walk that never repeats three times.
  ({ st } = pos({ a1: 'T', g9: 't', c4: 'R', e6: 'r' }, 'r'));
  let n = 0;
  while (!st.result && n < 400) {
    const list = A.allMoves(st.board, st.turn, st.opts).filter(([f, t]) => !st.board[t] && !A.denOf(t));
    // A fixed pseudo-random walk.
    const [f, t] = list[Math.floor(rand() * list.length)];
    A.move(st, f, t); n++;
  }
  assert.ok(st.result && st.result.winner === null, 'ends in a draw: ' + JSON.stringify(st.result));
  if (st.result.reason === 'quiet') assert.equal(st.quiet, 100);
  // A take resets the count; undo puts it back.
  ({ st } = pos({ a1: 'T', a2: 'c', g9: 't' }, 'r'));
  st.quiet = 57;
  A.move(st, sq('a1'), sq('a2'));
  assert.equal(st.quiet, 0);
  A.undo(st);
  assert.equal(st.quiet, 57);
  A.agreeDraw(st);
  assert.deepEqual(st.result, { winner: null, reason: 'agreed' });
  // A quiet count of 99 and one more quiet move: draw.
  ({ st } = pos({ a1: 'T', g9: 't' }, 'r'));
  st.quiet = 99;
  A.move(st, sq('a1'), sq('a2'));
  assert.deepEqual(st.result, { winner: null, reason: 'quiet' });
});

test('animalchess: save as a move list; replay keeps the option and stops at a bad move', () => {
  const st = A.create(null, { ert: false });
  for (let i = 0; i < 12; i++) { const r = think(st, { level: 'easy', rand }); A.move(st, r.f, r.t); }
  const list = JSON.parse(JSON.stringify(st.moves.map((m) => [m.f, m.t])));
  const back = A.replay(list, { ert: false });
  assert.equal(A.key(back.board, back.turn), A.key(st.board, st.turn));
  assert.equal(back.opts.ert, false);
  assert.equal(A.replay(list.concat([[0, 62]]), { ert: false }).moves.length, 12, 'a bad move is dropped');
});

// In time: on the fake clock it stops within one read of its limit, so its work is at most (limit / TICK + 2) x 1024
// nodes, the same on every run. One real-clock Hard move is timed in the last test.
test('animalchess: the computer is legal, in time (fake clock), and leaves the game alone', () => {
  const mid = A.replay([[sq('a7'), sq('a6')], [sq('g3'), sq('g4')], [sq('c7'), sq('d7')]]);
  for (const level of ['easy', 'medium', 'hard']) {
    const L = A.LEVELS[level];
    for (const st of [A.create(), mid, A.create(null, { ert: false })]) {
      const before = A.key(st.board, st.turn), n = st.moves.length;
      const r = think(st, { level, rand });
      assert.ok(A.targets(st, r.f).includes(r.t), level + ' legal');
      assert.ok(r.ms <= L.ms + 2 * TICK, level + ' in time: ' + r.ms.toFixed(1) + ' ms on the fake clock');
      assert.ok(r.nodes <= (L.ms / TICK + 2) * 1024, level + ' work: ' + r.nodes + ' nodes');
      assert.equal(A.key(st.board, st.turn), before);
      assert.equal(st.moves.length, n);
    }
  }
  assert.ok(think(A.create(), { level: 'hard' }).depth >= 5, 'hard looks deep');
});

test('animalchess: the computer takes a win in 1, guards its den, and respects the option', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    // Red Wolf on e9 (a Blue trap) walks into the den.
    let { st } = pos({ e9: 'W', a1: 'T', g7: 'e', a7: 'l' }, 'r');
    let r = think(st, { level, rand });
    A.move(st, r.f, r.t);
    assert.deepEqual(st.result, { winner: 'r', reason: 'den' }, level + ' walks in');
    // A Blue Cat in the Red trap c1: Red must take it (rank 0) or lose.
    ({ st } = pos({ c1: 'c', b1: 'R', g9: 't', a3: 'E', g3: 'L' }, 'r'));
    r = think(st, { level, rand });
    assert.deepEqual([A.where(r.f), A.where(r.t)], ['b1', 'c1'], level + ' takes the animal in its trap');
  }
  // A free Blue Rat next to the Red Elephant: taken with the option on, never with it off.
  for (const ert of [true, false]) {
    const { st } = pos({ d3: 'E', d4: 'r', a1: 'T', g9: 't' }, 'r', ert);
    for (const level of ['medium', 'hard']) {
      const r = think(st, { level, rand });
      assert.ok(A.targets(st, r.f).includes(r.t), 'legal');
      const tookRat = r.f === sq('d3') && r.t === sq('d4');
      assert.equal(tookRat, ert, level + ' ert ' + ert + ': ' + A.where(r.f) + A.where(r.t));
    }
  }
});

test('animalchess: draw offers use the score; the menu row', () => {
  const { st } = pos({ a1: 'T', a2: 'L', g9: 't' }, 'r');
  assert.ok(A.score(st, 'r') > 500 && A.score(st, 'b') < -500);
  assert.equal(A.score(A.create(), 'r'), 0, 'start is even');
  const Menu = require('../js/menu.js');
  const entry = Menu.GAMES.find((x) => x.id === 'animalchess');
  assert.equal(entry.group, 'two');
  assert.equal(entry.open(() => null), null);
  assert.deepEqual(entry.open(() => ({ mode: 'cpu', moves: [[14, 21], [44, 37]], result: null })), { code: 'vs computer', time: 'Move 2' });
  assert.equal(entry.open(() => ({ moves: [[14, 21]], result: { winner: 'r' } })), null);
});

function match(a, b, games) {
  const won = { [a]: 0, [b]: 0, draw: 0 };
  for (let g = 0; g < games; g++) {
    const st = A.create(null, { ert: g % 2 === 0 });
    const blue = g % 2 ? a : b, red = g % 2 ? b : a;
    while (!st.result && st.moves.length < 300) {
      const r = think(st, { level: st.turn === 'b' ? blue : red, rand });
      A.move(st, r.f, r.t);
    }
    const w = st.result && st.result.winner;
    won[w ? (w === 'b' ? blue : red) : 'draw']++;
  }
  return won;
}
test('animalchess: Medium beats Easy, Hard beats Medium', () => {
  const me = match('medium', 'easy', 4);
  assert.ok(me.medium >= 3 && me.easy === 0, 'medium vs easy: ' + JSON.stringify(me));
  const hm = match('hard', 'medium', 2);
  assert.ok(hm.hard >= 1 && hm.medium === 0, 'hard vs medium: ' + JSON.stringify(hm));
});

// The real clock, last so its search table never touches the checks above: a Hard move is under 1100 ms on a quiet
// machine; when the 1-minute load average is over a quarter of the cores the limit widens to 4000 ms.
test('animalchess: a real-clock Hard move is in time (wider when the machine is busy)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 4000 : 1100;
  const r = A.think(A.replay([[sq('a7'), sq('a6')], [sq('g3'), sq('g4')]]), { level: 'hard' });
  assert.ok(r.ms < wallMax, 'a real Hard move: ' + r.ms + ' ms (limit ' + wallMax + ' ms' + (busy ? ', machine busy' : '') + ')');
});
