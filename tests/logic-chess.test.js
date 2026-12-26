// Chess logic: move counts (perft) from known positions, special moves, the end rules,
// the Shuffled start, the computer player (legal and in time), save / load and the menu row.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/chess/chess.js');

const perft = (fen, want) => {
  const p = C.parse(fen);
  want.forEach((n, i) => assert.equal(C.perft(p, i + 1), n, fen + ' depth ' + (i + 1)));
  assert.equal(C.fen(p), C.fen(C.parse(fen)), 'position unchanged after perft');
};
const sans = (g) => g.moves.map((m) => m.san).join(' ');
const play = (g, list) => list.split(' ').forEach((t) => assert.ok(C.play(g, t), 'legal: ' + t + ' after ' + sans(g)));
// A fake clock for the computer, so a busy machine never changes a result (v1.211.2, as Animal Chess in v1.211.1).
// think() reads Date.now() once at the start, once every 1024 nodes and once at the end. Here each read moves the
// clock TICK ms, so its time limit becomes a node limit: Hard's 700 ms is about 512K nodes, what it searches alone
// on this machine (about 730 nodes a ms). The same calls then search the same nodes on every run, quiet or busy.
// The game itself still uses real time.
const TICK = 1.4;
function think(st, opts) {
  const real = Date.now;
  let t = real();
  Date.now = () => (t += TICK);
  try { return C.think(st, opts); } finally { Date.now = real; }
}

test('chess: perft from the start and from known positions', () => {
  perft(C.START, [20, 400, 8902, 197281]);
  perft('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]);    // castling, pins, en passant
  perft('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]);                         // en passant pins
  perft('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]);          // promotions
  perft('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]);
  perft('bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w HFhf - 2 9', [21, 528, 12189]);       // a Chess960 position
});

test('chess: castling both ways, and not through check or after the king moved', () => {
  const g = C.create('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const t = C.moves(g).map(C.token);
  assert.ok(t.includes('O-O') && t.includes('O-O-O'));
  C.play(g, 'O-O');
  assert.equal(C.fen(g.pos).split(' ')[0], 'r3k2r/8/8/8/8/8/8/R4RK1');
  assert.equal(g.moves[0].san, 'O-O');
  C.play(g, 'O-O-O');
  assert.equal(C.fen(g.pos).split(' ').slice(0, 3).join(' '), '2kr3r/8/8/8/8/8/8/R4RK1 w -');
  // A rook on f8 covers f1: no king-side castle; queen side is fine.
  let t2 = C.moves(C.create('5r1k/8/8/8/8/8/8/R3K2R w KQ - 0 1')).map(C.token);
  assert.ok(!t2.includes('O-O') && t2.includes('O-O-O'));
  // In check: no castling.
  t2 = C.moves(C.create('4r2k/8/8/8/8/8/8/R3K2R w KQ - 0 1')).map(C.token);
  assert.ok(!t2.includes('O-O') && !t2.includes('O-O-O'));
  // b1 attacked does not stop queen-side castling (only the king's squares count).
  t2 = C.moves(C.create('1r5k/8/8/8/8/8/8/R3K2R w KQ - 0 1')).map(C.token);
  assert.ok(t2.includes('O-O-O'));
  // The king went and came back: no castling.
  const g3 = C.create('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  play(g3, 'e1e2 e8e7 e2e1 e7e8');
  assert.ok(!C.moves(g3).map(C.token).some((x) => x.startsWith('O-')));
  // A rook taken on its square loses that right.
  const g4 = C.create('r3k2r/6B1/8/8/8/8/8/R3K2R w KQkq - 0 1');
  play(g4, 'g7h8');
  assert.equal(C.fen(g4.pos).split(' ')[2], 'KQq');
});

test('chess: en passant only on the very next move, promotion to any piece', () => {
  const g = C.create();
  play(g, 'e2e4 a7a6 e4e5 d7d5');
  assert.ok(C.find(g, 'e5d6'), 'en passant right after the double step');
  const r = C.play(g, 'e5d6');
  assert.equal(r.san, 'exd6');
  assert.equal(g.pos.b[C.sqOf('d5')], 0, 'the passed pawn is taken');
  const g2 = C.create();
  play(g2, 'e2e4 a7a6 e4e5 d7d5 h2h3 h7h6');
  assert.ok(!C.find(g2, 'e5d6'), 'one move later it is gone');
  const g3 = C.create('7k/1P6/8/8/8/8/8/K7 w - - 0 1');
  const promos = C.moves(g3).filter((m) => C.to(m) === C.sqOf('b8')).map(C.token).sort();
  assert.deepEqual(promos, ['b7b8b', 'b7b8n', 'b7b8q', 'b7b8r']);
  assert.equal(C.play(g3, 'b7b8n').san, 'b8=N');
  assert.equal(g3.pos.b[C.sqOf('b8')], 2, 'a knight');
  assert.equal(C.play(C.create('7k/1P6/8/8/8/8/8/K7 w - - 0 1'), 'b7b8q').san, 'b8=Q+');
});

test('chess: move names, with the file or rank when two pieces could go', () => {
  const g = C.create('k7/8/8/8/8/8/8/KR3R2 w - - 0 1');
  assert.equal(C.play(g, 'b1d1').san, 'Rbd1');
  const g2 = C.create('7k/8/8/8/R7/8/8/R6K w - - 0 1');
  assert.equal(C.play(g2, 'a1a2').san, 'R1a2');
  const g3 = C.create();
  play(g3, 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7');
  assert.equal(sans(g3), 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7');
});

test('chess: checkmate, stalemate, three times, 50 moves, too few pieces', () => {
  const g = C.create();
  play(g, 'f2f3 e7e5 g2g4 d8h4');
  assert.deepEqual(g.result, { winner: 'b', reason: 'checkmate' });
  assert.equal(g.moves[3].san, 'Qh4#');
  assert.equal(C.play(g, 'a2a3'), null, 'no move after the end');
  assert.ok(C.undo(g) && g.result === null, 'undo clears the result');

  const s = C.create('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(s.result, { winner: null, reason: 'stalemate' });

  const r = C.create();
  play(r, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(r.result, null, 'twice is not yet a draw');
  play(r, 'f6g8');
  assert.deepEqual(r.result, { winner: null, reason: 'repetition' });

  const f = C.create('k7/8/8/8/8/8/8/K6R w - - 99 80');
  play(f, 'h1h2');
  assert.deepEqual(f.result, { winner: null, reason: 'fifty' });
  const f2 = C.create('k7/p7/8/8/8/8/P7/K6R w - - 99 80');
  play(f2, 'a2a3');
  assert.equal(f2.result, null, 'a pawn move starts the count again');

  const m = C.create('k7/8/8/8/8/8/1q6/K7 w - - 0 1');
  play(m, 'a1b2');
  assert.deepEqual(m.result, { winner: null, reason: 'material' }, 'king takes the last piece');
  assert.equal(C.create('k7/8/8/8/8/8/8/KB6 w - - 0 1').result.reason, 'material', 'K+B v K');
  assert.equal(C.create('k7/8/8/8/8/8/8/KN6 w - - 0 1').result.reason, 'material', 'K+N v K');
  assert.equal(C.create('kb6/8/8/8/8/8/8/K1B5 w - - 0 1').result.reason, 'material', 'bishops on one colour');
  assert.equal(C.create('k1b5/8/8/8/8/8/8/K1B5 w - - 0 1').result, null, 'bishops on both colours can mate');
  assert.equal(C.create('kn6/8/8/8/8/8/8/KN6 w - - 0 1').result, null, 'K+N v K+N is played on');
  assert.equal(C.create('k7/8/8/8/8/8/8/KP6 w - - 0 1').result, null);
});

test('chess: Shuffled start, all 960 rows legal, 518 is the normal start, castling lands on g / c', () => {
  const seen = new Set();
  for (let n = 0; n < 960; n++) {
    const fen = C.shuffled(n), row = fen.split(' ')[0].split('/')[7];
    seen.add(row);
    assert.equal([...row].sort().join(''), 'BBKNNQRR', 'eight back-row pieces: ' + row);
    const b = [...row].map((c, i) => c === 'B' ? i % 2 : -1).filter((x) => x >= 0);
    assert.notEqual(b[0], b[1], 'bishops on both colours: ' + row);
    assert.ok(row.indexOf('R') < row.indexOf('K') && row.indexOf('K') < row.lastIndexOf('R'), 'king between the rooks: ' + row);
    assert.equal(fen.split(' ')[0].split('/')[0], row.toLowerCase(), 'Black mirrors White');
    const g = C.create(fen);
    assert.deepEqual([...g.pos.castle].map((s) => s >= 0), [true, true, true, true], 'all four castling rooks found');
    if (n % 97 === 0) assert.ok(C.perft(g.pos, 2) >= 300, 'moves from ' + row);
  }
  assert.equal(seen.size, 960, '960 different rows');
  assert.equal(C.shuffled(518), C.START);
  // King on b1, rooks a1 and h1: queen side puts the king on c1 and the rook on d1.
  const g = C.create('k7/8/8/8/8/8/8/RK5R w KQ - 0 1');
  play(g, 'O-O-O');
  assert.equal(C.fen(g.pos).split(' ')[0].split('/')[7], '2KR3R');
  // King on g1 with its rook on h1: king side moves only the rook (king stays on g1).
  const g2 = C.create('k7/8/8/8/8/8/8/R5KR w KQ - 0 1');
  play(g2, 'O-O');
  assert.equal(C.fen(g2.pos).split(' ')[0].split('/')[7], 'R4RK1');
  C.undo(g2);
  assert.equal(C.fen(g2.pos), 'k7/8/8/8/8/8/8/R5KR w KQ - 0 1', 'undo puts both back');
  // The rook leaving b1 would open the king to a1's rook on c1: not legal.
  const g3 = C.create('k7/8/8/8/8/8/8/rRK4R w B - 0 1');
  assert.ok(!C.moves(g3).map(C.token).includes('O-O-O'), 'castling into check from behind the rook');
});

// In time: on the fake clock it stops within one read of its limit, so its work is at most (limit / TICK + 2) x 1024
// nodes, the same on every run. One real-clock Hard move is timed in the last test.
test('chess: the computer always plays a legal move, in time (fake clock), at every level', () => {
  const spots = [C.START, 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', C.shuffled(100)];
  for (const level of ['easy', 'medium', 'hard']) {
    for (const fen of spots) {
      const g = C.create(fen), before = C.fen(g.pos);
      const r = think(g, { level });
      assert.ok(r && C.moves(g).includes(r.m), level + ' legal from ' + fen);
      const L = C.LEVELS[level];
      assert.ok(r.ms <= L.ms + 2 * TICK, level + ' in time: ' + r.ms.toFixed(1) + ' ms on the fake clock');
      assert.ok(r.nodes <= (L.ms / TICK + 2) * 1024, level + ' work: ' + r.nodes + ' nodes');
      assert.equal(C.fen(g.pos), before, 'the game is not changed by thinking');
    }
  }
  // Mate in one is found, at Medium and Hard.
  for (const level of ['medium', 'hard']) {
    const g = C.create('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    assert.equal(think(g, { level }).tk, 'a1a8', level + ' finds the back-row mate');
  }
  // A free queen is taken, at Medium and Hard.
  for (const level of ['medium', 'hard']) {
    const g = C.create('rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3');
    assert.equal(think(g, { level }).tk, 'f3h4', level + ' takes the queen');
  }
  // Easy is weaker: over many tries it does not always pick the same move.
  const picks = new Set();
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 12; i++) picks.add(think(C.create(), { level: 'easy', rand }).tk);
  assert.ok(picks.size >= 3, 'easy varies: ' + [...picks]);
  // A whole game, computer against computer, ends by the rules.
  const g = C.create();
  while (!g.result && g.moves.length < 300) C.play(g, think(g, { level: 'easy', ms: 40 }).m);
  assert.ok(g.result || g.moves.length === 300);
});

test('chess: save and load by move tokens; a bad token stops the replay; the menu row', () => {
  const g = C.create(C.shuffled(300));
  play(g, 'e2e4 e7e5 g2g3 g7g6');
  const tks = g.moves.map((m) => m.tk);
  const back = C.replay(C.shuffled(300), JSON.parse(JSON.stringify(tks)));
  assert.equal(C.fen(back.pos), C.fen(g.pos));
  assert.equal(sans(back), sans(g));
  assert.equal(C.replay(C.START, ['e2e4', 'e2e4', 'd7d5']).moves.length, 1, 'stops at the first bad token');
  const fm = C.create();
  play(fm, 'f2f3 e7e5 g2g4 d8h4');
  assert.equal(C.replay(C.START, fm.moves.map((m) => m.tk)).result.reason, 'checkmate');

  const Menu = require('../js/menu.js');
  const entry = Menu.GAMES.find((x) => x.id === 'chess');
  assert.equal(entry.name, 'Chess');
  assert.equal(entry.group, 'two');
  const get = (v) => () => v;
  assert.equal(entry.open(get(null)), null);
  assert.equal(entry.open(get({ moves: [] })), null);
  assert.equal(entry.open(get({ moves: ['e2e4'], result: { winner: 'w', reason: 'resign' } })), null);
  assert.deepEqual(entry.open(get({ mode: 'cpu', moves: ['e2e4', 'e7e5', 'g1f3'] })), { code: 'vs computer', time: 'Move 2' });
});

// The real clock, last so it never touches the checks above: a Hard move is under 1100 ms on a quiet machine; when
// the 1-minute load average is over a quarter of the cores the limit widens to 4000 ms.
test('chess: a real-clock Hard move is in time (wider when the machine is busy)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 4000 : 1100;
  const r = C.think(C.create('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3'), { level: 'hard' });
  assert.ok(r.ms < wallMax, 'a real Hard move: ' + r.ms + ' ms (limit ' + wallMax + ' ms' + (busy ? ', machine busy' : '') + ')');
});
