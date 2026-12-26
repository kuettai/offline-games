// Chinese chess computer player: move counts (perft) from the published positions, the
// rules engine agrees with the fast one, the computer (legal, in time, mate in one, takes a
// free chariot, steers off a repeat when ahead), save / load by move list and the menu row.
// The move rules themselves are in tests/logic.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../games/xiangqi/xiangqi.js');

// Chess Programming Wiki, "Chinese Chess Perft Results" (horse = H, elephant = E).
const PERFT = [
  ['rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR w', [44, 1920, 79666, 3290240]],
  ['r1ea1a3/4kh3/2h1e4/pHp1p1p1p/4c4/6P2/P1P2R2P/1CcC5/9/2EAKAE2 w', [38, 1128, 43929, 1339047]],
  ['1ceak4/9/h2a5/2p1p3p/5cp2/2h2H3/6PCP/3AE4/2C6/3A1K1H1 w', [7, 281, 8620, 326201]],
  ['5a3/3k5/3aR4/9/5r3/5h3/9/3A1A3/5K3/2EC2E2 w', [25, 424, 9850, 202884]],
  ['CRH1k1e2/3ca4/4ea3/9/2hr5/9/9/4E4/4A4/4KA3 w', [28, 516, 14808, 395483]],
  ['C1hHk4/9/9/9/9/9/h1pp5/E3C4/9/3A1K3 w', [28, 222, 6241, 64971]],
  ['4ka3/4a4/9/9/4H4/p8/9/4C3c/7h1/2EK5 w', [23, 345, 8124, 149272]],
  ['1C2ka3/9/C1Hae1h2/p3p3p/6p2/9/P3P3P/3AE4/3p2c2/c1EAK4 w', [30, 830, 22787, 649866]]
];
const at = (r, c) => r * 9 + c;
// The rules engine the board uses (xiangqi.js move / undo), counted the slow way.
function slowPerft(st, d) {
  const list = X.allMoves(st.board, st.turn);
  if (d === 1) return list.length;
  let n = 0;
  for (const [f, t] of list) {
    const b = st.board.slice(), turn = st.turn;
    st.board[t] = st.board[f]; st.board[f] = ''; st.turn = turn === 'r' ? 'b' : 'r';
    n += slowPerft(st, d - 1);
    st.board = b; st.turn = turn;
  }
  return n;
}
const legal = (st, r) => X.allMoves(st.board, st.turn).some(([f, t]) => f === r.f && t === r.t);
// A fake clock for the computer, so a busy machine never changes a result (v1.211.2, as Animal Chess in v1.211.1).
// think() reads Date.now() once at the start, once every 1024 nodes and once at the end. Here each read moves the
// clock TICK ms, so its time limit becomes a node limit: Hard's 700 ms is about 1.02M nodes, what it searches alone
// on this machine (about 1400 nodes a ms). The same calls then search the same nodes on every run, quiet or busy.
// The game itself still uses real time.
const TICK = 0.7;
function think(st, opts) {
  const real = Date.now;
  let t = real();
  Date.now = () => (t += TICK);
  try { return X.think(st, opts); } finally { Date.now = real; }
}

test('xiangqi: perft from the start and 7 published positions, to depth 4', () => {
  for (const [fen, want] of PERFT) want.forEach((n, i) => assert.equal(X.perft(fen, i + 1), n, fen + ' depth ' + (i + 1)));
  assert.equal(X.key(X.create(PERFT[0][0]).board, 'r'), X.key(X.create().board, 'r'), 'H / E read as N / B: the same start');
});

test('xiangqi: the board rules give the same counts as the computer (depth 2)', () => {
  for (const [fen, want] of PERFT) assert.equal(slowPerft(X.create(fen), 2), want[1], fen);
});

// In time: on the fake clock it stops within one read of its limit, so its work is at most (limit / TICK + 2) x 1024
// nodes, the same on every run. One real-clock Hard move is timed in the last test.
test('xiangqi: the computer plays a legal move, in time (fake clock), at every level, and leaves the game alone', () => {
  const mid = X.replay([[64, 67], [19, 22], [70, 52], [9, 18]]);
  for (const level of ['easy', 'medium', 'hard']) {
    for (const st of [X.create(), X.create(PERFT[2][0]), mid]) {
      const before = X.key(st.board, st.turn), n = st.moves.length;
      const r = think(st, { level });
      assert.ok(r && legal(st, r), level + ' legal');
      const L = X.LEVELS[level];
      assert.ok(r.ms <= L.ms + 2 * TICK, level + ' in time: ' + r.ms.toFixed(1) + ' ms on the fake clock');
      assert.ok(r.nodes <= (L.ms / TICK + 2) * 1024, level + ' work: ' + r.nodes + ' nodes');
      assert.equal(X.key(st.board, st.turn), before, 'board unchanged');
      assert.equal(st.moves.length, n, 'moves unchanged');
    }
  }
  assert.equal(think(X.replay([[64, 67]]), { level: 'hard' }).depth >= 4, true, 'hard looks at least 4 moves deep');
  // Easy is weaker: over many tries it does not always pick the same move.
  const picks = new Set();
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 12; i++) { const r = think(X.create(), { level: 'easy', rand }); picks.add(r.f + '-' + r.t); }
  assert.ok(picks.size >= 3, 'easy varies: ' + [...picks]);
});

test('xiangqi: the computer mates in one and takes a free chariot', () => {
  // Red chariot a9 holds row 1; the other chariot goes to the back row: checkmate.
  for (const level of ['easy', 'medium', 'hard']) {
    const st = X.create('4k4/R8/9/9/9/8R/9/9/9/3K5 w');
    const r = think(st, { level });
    X.move(st, r.f, r.t);
    assert.equal(st.result && st.result.reason, 'checkmate', level + ' mates');
  }
  // Black to move as well: the same picture upside down.
  const sb = X.create('3k5/9/9/9/8r/9/9/9/r8/4K4 b');
  const rb = think(sb, { level: 'hard' });
  X.move(sb, rb.f, rb.t);
  assert.equal(sb.result && sb.result.winner, 'b', 'black mates');
  // A Black chariot left alone in front of a Red chariot on an open file.
  // Black advisors guard the file, so there is no check trick: just take it.
  const free = X.create('3ak4/4a4/9/9/r8/9/9/9/9/R3K4 w');
  for (const level of ['medium', 'hard']) {
    const r = think(free, { level });
    assert.deepEqual([r.f, r.t], [at(9, 0), at(4, 0)], level + ' takes the chariot');
  }
});

test('xiangqi: when ahead the computer does not go back to a position seen before', () => {
  // Red is a chariot up. Shuffle the chariot and the general once, back to the start position.
  const fen = '9/4k4/9/9/9/R8/9/9/9/3K5 w';
  const st = X.create(fen);
  for (const [f, t] of [[at(5, 0), at(6, 0)], [at(1, 4), at(1, 5)], [at(6, 0), at(5, 0)], [at(1, 5), at(1, 4)]]) assert.ok(X.move(st, f, t));
  const r = think(st, { level: 'hard', ms: 300 });
  assert.notDeepEqual([r.f, r.t], [at(5, 0), at(6, 0)], 'not the repeat');
  assert.ok(r.score > 300, 'still sees it is winning: ' + r.score);
  // The rule itself: the third time is a draw.
  const d = X.create(fen);
  const loop = [[at(5, 0), at(6, 0)], [at(1, 4), at(1, 5)], [at(6, 0), at(5, 0)], [at(1, 5), at(1, 4)]];
  for (const [f, t] of loop.concat(loop)) X.move(d, f, t);
  assert.equal(d.result && d.result.reason, 'repetition');
  assert.equal(think(d, { level: 'hard' }), null, 'no move once the game is over');
});

test('xiangqi: draw offers (score), save and load by move list, the menu row', () => {
  // Score: Red a chariot up is clearly better for Red, clearly worse for Black.
  const up = X.create('9/4k4/9/9/9/R8/9/9/9/3K5 w');
  assert.ok(X.score(up, 'r') > 800 && X.score(up, 'b') < -800);
  assert.equal(X.score(X.create(), 'r'), 0, 'start is even');
  // A saved game is its move list; the computer carries on from the replay.
  const st = X.replay([[64, 67], [19, 22], [70, 52]]);
  const back = X.replay(JSON.parse(JSON.stringify(st.moves.map((m) => [m.f, m.t]))));
  assert.equal(X.key(back.board, back.turn), X.key(st.board, st.turn));
  const r = think(back, { level: 'medium' });
  assert.ok(legal(back, r));

  const Menu = require('../js/menu.js');
  const entry = Menu.GAMES.find((x) => x.id === 'xiangqi');
  assert.equal(entry.group, 'two');
  assert.equal(entry.sub, 'Play a friend or the computer.');
  const get = (v) => () => v;
  assert.equal(entry.open(get(null)), null);
  assert.deepEqual(entry.open(get({ moves: [[64, 67]], result: null })), { code: '', time: 'Move 1' }, 'old saves: two players');
  assert.deepEqual(entry.open(get({ mode: 'cpu', moves: [[64, 67], [19, 22]] })), { code: 'vs computer', time: 'Move 2' });
});

// v1.111.0 threat marks (issue #25): free vs guarded, cannon screens, check by.
test('xiangqi threats: free vs guarded, the cannon screen, check by', () => {
  // The design position: Red to move, a black chariot came in.
  const A = X.create('r1bakab2/9/1cn3n2/p1p1c1p1p/9/1r4N2/P1P1P3P/1C2C4/9/R1BAKAB1R w');
  const t = X.threats(A.board, 'r');
  assert.deepEqual(t.map((e) => [e.i, e.free]), [[51, true], [64, true], [67, false]], 'horse and left cannon free, centre cannon guarded');
  const left = t.find((e) => e.i === 64);
  assert.deepEqual(left.by, [{ f: 19, screen: 46, back: false }, { f: 46, screen: -1, back: false }], 'left cannon: the chariot, and the cannon jumping the chariot');
  const mid = t.find((e) => e.i === 67);
  assert.deepEqual(mid.by, [{ f: 31, screen: 58, back: true }], 'centre cannon: the cannon jumps your soldier; you take back');
  assert.deepEqual(X.threats(A.board, 'b').map((e) => [e.i, e.free]), [[19, false], [31, false]], 'Both: the black cannons you can take, both guarded');
  // Start: the two red horses can be taken by the cannons, both guarded; the general is never a threat.
  const S = X.create();
  assert.deepEqual(X.threats(S.board, 'r').map((e) => [e.i, e.free, e.by[0].screen]), [[82, false, 64], [88, false, 70]]);
  const K = X.create('4k4/9/9/9/9/9/9/9/4r4/4K4 w');
  assert.deepEqual(X.threats(K.board, 'r'), [], 'a checked general is not a threat mark');
  // A piece the general guards is guarded; one only the general could take back, but into check, is free.
  const G = X.create('3k5/9/9/9/9/9/9/4R4/9/4K4 w');
  assert.deepEqual(X.threats(G.board, 'b'), [], 'nothing of Black is attacked');
  const H = X.create('3k5/9/9/9/9/9/9/4r4/4A4/4K4 w');
  assert.deepEqual(X.threats(H.board, 'r').map((e) => [e.i, e.free]), [[76, false]], 'the advisor: the general takes back');
  const H2 = X.create('3kr4/9/9/9/9/9/9/4r4/4A4/4K4 w');
  assert.deepEqual(X.threats(H2.board, 'r').map((e) => [e.i, e.free]), [[76, true]], 'the general cannot take back onto a file the other chariot holds');
  // Check by: the cannon jumps a soldier; a horse; a double check names both.
  const D = X.create('r1bakab2/9/1cn3n2/p1p1c1p1p/9/6N2/P1P1P3P/1C7/9/R1BAKAB1R w');
  assert.ok(X.inCheck(D.board, 'r'));
  assert.deepEqual(X.checkers(D.board, 'r'), [{ f: 31, screen: 58 }]);
  const N = X.create('4k4/9/9/9/9/9/9/5n3/9/4K4 w');
  assert.deepEqual(X.checkers(N.board, 'r'), [{ f: 68, screen: -1 }], 'a horse checks');
  const DD = X.create('4k4/9/9/9/9/9/4r4/5n3/9/4K4 w');
  assert.deepEqual(X.checkers(DD.board, 'r').map((c) => DD.board[c.f]), ['r', 'n'], 'double check: chariot and horse');
  assert.deepEqual(X.checkers(S.board, 'r'), [], 'no check at the start');
  assert.equal(X.screenOf(A.board, 19, 64), 46);
  assert.equal(X.screenOf(A.board, 46, 64), -1, 'a chariot has no screen');
});

// The real clock, last so it never touches the checks above: a Hard move is under 1100 ms on a quiet machine; when
// the 1-minute load average is over a quarter of the cores the limit widens to 4000 ms.
test('xiangqi: a real-clock Hard move is in time (wider when the machine is busy)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 4000 : 1100;
  const r = X.think(X.replay([[64, 67], [19, 22]]), { level: 'hard' });
  assert.ok(r.ms < wallMax, 'a real Hard move: ' + r.ms + ' ms (limit ' + wallMax + ' ms' + (busy ? ', machine busy' : '') + ')');
});
