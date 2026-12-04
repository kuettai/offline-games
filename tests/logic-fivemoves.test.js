// Logic tests for Five Moves. Run: node --test tests/logic-fivemoves.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../games/fivemoves/fivemoves.js');

const at = (r, c) => r * 5 + c;
const sorted = (a) => a.slice().sort((x, y) => x - y);
// A state with an empty board, given hands and pieces: { 'r,c': 'A' }.
function custom(pieces, h1, h2, spare, turn) {
  const st = F.create(0);
  st.board = Array(25).fill('');
  for (const k in pieces) { const [r, c] = k.split(',').map(Number); st.board[at(r, c)] = pieces[k]; }
  st.hands = { 1: h1, 2: h2 }; st.spare = spare; st.turn = turn || 1; st.moves = []; st.result = null;
  return st;
}

test('fivemoves: 16 own cards, none with the classic names, 8 symmetric + 4 mirror pairs, half of each mark', () => {
  assert.equal(F.CARDS.length, 16);
  const classic = /tiger|dragon|crab|frog|rabbit|elephant|goose|rooster|monkey|mantis|horse|ox|crane|boar|eel|cobra/i;
  F.CARDS.forEach((c) => {
    assert.ok(!classic.test(c.name), c.name);
    assert.ok(c.m.length >= 2 && c.m.length <= 4, c.name + ' has 2-4 moves');
    c.m.forEach(([dx, dy]) => assert.ok(Math.abs(dx) <= 2 && Math.abs(dy) <= 2 && (dx || dy), c.name + ' fits a 5x5 card'));
  });
  const key = (m) => m.map((v) => v.join(',')).sort().join(' ');
  const mirror = (m) => m.map(([dx, dy]) => [-dx, dy]);
  const sym = F.CARDS.filter((c) => key(c.m) === key(mirror(c.m)));
  assert.equal(sym.length, 8);
  const rest = F.CARDS.filter((c) => !sym.includes(c));
  rest.forEach((c) => assert.ok(rest.some((d) => d !== c && key(d.m) === key(mirror(c.m))), c.name + ' has a mirror twin'));
  assert.equal(F.CARDS.filter((c) => c.who === 1).length, 8);
  assert.equal(new Set(F.CARDS.map((c) => c.id)).size, 16);
});

test('fivemoves: start position, temples, hands of two and one spare', () => {
  const st = F.create(123);
  assert.equal(st.board.join(''), 'bbBbbaaAaa');
  assert.equal(st.board[F.TEMPLE[1]], 'A');
  assert.equal(st.board[F.TEMPLE[2]], 'B');
  const all = [...st.hands[1], ...st.hands[2], st.spare];
  assert.equal(new Set(all).size, 5);
  assert.equal(st.turn, F.card(st.spare).who, 'the spare card\'s mark says who starts');
  assert.equal(st.code, 'U-00123');
});

test('fivemoves: the deal is the same for the same code, and differs across codes', () => {
  assert.deepEqual(F.deal(4711), F.deal(4711));
  const seen = new Set();
  for (let s = 0; s < 200; s++) seen.add(JSON.stringify(F.deal(s)));
  assert.ok(seen.size > 190, 'deals vary: ' + seen.size);
  // Pinned so a code shared today gives the same deal later.
  assert.deepEqual(F.deal(0), {"p1":["breeze","bridge"],"p2":["gale","umbrella"],"spare":"feather","first":2});
  assert.deepEqual(F.deal(1234), {"p1":["bridge","sail"],"p2":["quill","kite"],"spare":"feather","first":2});
  const firsts = new Set();
  for (let s = 0; s < 50; s++) firsts.add(F.deal(s).first);
  assert.deepEqual([...firsts].sort(), [1, 2], 'either player can start');
});

test('fivemoves: deal codes parse and print', () => {
  assert.equal(F.parseCode('U-01234'), 1234);
  assert.equal(F.parseCode('u 99999'), 99999);
  assert.equal(F.parseCode('U#7'), 7);
  assert.equal(F.parseCode('G-01234'), null);
  assert.equal(F.parseCode('U-123456'), null);
  assert.equal(F.code(42), 'U-00042');
  assert.equal(F.create(F.parseCode(F.code(777))).code, 'U-00777');
});

test('fivemoves: move generation per card for Player 1 (forward = up)', () => {
  const st = custom({ '2,2': 'a' }, ['hammer', 'bridge'], ['kite', 'flag'], 'saw', 1);
  assert.deepEqual(sorted(F.targets(st, 0, at(2, 2))), sorted([at(1, 1), at(1, 2), at(1, 3)]), 'Hammer: three squares forward');
  assert.deepEqual(sorted(F.targets(st, 1, at(2, 2))), sorted([at(2, 0), at(2, 4), at(3, 2)]), 'Bridge: two to each side, one back');
  F.CARDS.forEach((c) => {
    st.hands[1] = [c.id, 'bridge'];
    const want = c.m.map(([dx, dy]) => at(2 - dy, 2 + dx));
    assert.deepEqual(sorted(F.targets(st, 0, at(2, 2))), sorted(want), c.name);
  });
});

test('fivemoves: Player 2 moves are mirrored (forward = down, right = left on the board)', () => {
  const st = custom({ '2,2': 'b' }, ['kite', 'flag'], ['gale', 'hammer'], 'saw', 2);
  // Gale for its owner: two left, forward-left, one right. Seen from the board: two right, down-right, one left.
  assert.deepEqual(sorted(F.targets(st, 0, at(2, 2))), sorted([at(2, 4), at(3, 3), at(2, 1)]));
  assert.deepEqual(sorted(F.targets(st, 1, at(2, 2))), sorted([at(3, 1), at(3, 2), at(3, 3)]), 'Hammer points down for Player 2');
  F.CARDS.forEach((c) => {
    st.hands[2] = [c.id, 'hammer'];
    const want = c.m.map(([dx, dy]) => at(2 + dy, 2 - dx));
    assert.deepEqual(sorted(F.targets(st, 0, at(2, 2))), sorted(want), c.name);
  });
});

test('fivemoves: board edges cut moves; own pieces block; the wrong side cannot move', () => {
  const st = custom({ '4,0': 'a', '3,0': 'a', '0,4': 'b' }, ['bridge', 'gale'], ['ladder', 'quill'], 'kite', 1);
  assert.deepEqual(F.targets(st, 0, at(4, 0)), [at(4, 2)], 'Bridge in the corner: only two to the right');
  assert.deepEqual(sorted(F.targets(st, 1, at(4, 0))), [at(4, 1)], 'Gale: left is off the board, forward-left too');
  assert.deepEqual(F.targets(st, 0, at(0, 4)), [], 'a Player 2 piece cannot move on Player 1\'s turn');
  st.hands[1] = ['ladder', 'gale'];
  assert.deepEqual(F.targets(st, 0, at(4, 0)), [at(2, 0)], 'Ladder: one forward is blocked by an own piece, two forward is free, back is off');
  st.turn = 2;
  assert.deepEqual(sorted(F.targets(st, 0, at(0, 4))), sorted([at(1, 4), at(2, 4)]), 'Player 2 at the top edge: back is off the board');
});

test('fivemoves: a capture removes the piece; the card goes to the middle and the spare to the mover', () => {
  const st = custom({ '4,2': 'A', '3,2': 'a', '2,2': 'b', '0,2': 'B' }, ['lantern', 'bridge'], ['kite', 'flag'], 'saw', 1);
  const m = F.move(st, 0, at(3, 2), at(2, 2));
  assert.ok(m && m.x === 'b');
  assert.equal(st.board[at(2, 2)], 'a');
  assert.equal(st.board[at(3, 2)], '');
  assert.deepEqual(st.hands[1], ['saw', 'bridge'], 'the spare takes the used card\'s place');
  assert.equal(st.spare, 'lantern');
  assert.equal(st.turn, 2);
  assert.equal(st.result, null);
});

test('fivemoves: illegal moves are refused and change nothing', () => {
  const st = F.create(5);
  const before = JSON.stringify(st);
  const side = st.turn, f = side === 1 ? at(4, 0) : at(0, 0);
  assert.equal(F.move(st, 0, f, at(2, 2)), null);
  assert.equal(F.move(st, 2, f, f), null);
  assert.equal(F.move(st, 0, side === 1 ? at(0, 0) : at(4, 0), at(2, 0)), null, 'other side\'s piece');
  assert.equal(F.pass(st, 0), null, 'no passing while a move exists');
  assert.equal(JSON.stringify(st), before);
});

test('fivemoves: win by taking the master', () => {
  const st = custom({ '4,2': 'A', '1,1': 'a', '0,2': 'B', '0,0': 'b' }, ['hammer', 'bridge'], ['kite', 'flag'], 'saw', 1);
  F.move(st, 0, at(1, 1), at(0, 2));
  assert.deepEqual(st.result, { winner: 1, reason: 'master' });
  assert.deepEqual(F.legal(st), [], 'no moves after the end');
  assert.equal(F.move(st, 0, at(0, 0), at(1, 0)), null);
});

test('fivemoves: win by the master reaching the other temple (and only the master)', () => {
  const st = custom({ '1,2': 'a', '3,2': 'A', '4,4': 'B' }, ['lantern', 'ladder'], ['kite', 'flag'], 'saw', 1);
  F.move(st, 0, at(1, 2), at(0, 2));
  assert.equal(st.result, null, 'a pawn on the home square does not win');
  const st2 = custom({ '1,2': 'A', '4,4': 'B' }, ['lantern', 'ladder'], ['kite', 'flag'], 'saw', 1);
  F.move(st2, 0, at(1, 2), at(0, 2));
  assert.deepEqual(st2.result, { winner: 1, reason: 'temple' });
  // Player 2's master reaching square 22.
  const st3 = custom({ '3,2': 'B', '0,0': 'A' }, ['lantern', 'ladder'], ['kite', 'flag'], 'saw', 2);
  F.move(st3, 1, at(3, 2), at(4, 2));  // Flag: forward for Player 2 is down
  assert.deepEqual(st3.result, { winner: 2, reason: 'temple' });
});

test('fivemoves: undo restores board, hands, spare and turn, many times', () => {
  const st = F.create(31337), start = JSON.stringify(st);
  for (let k = 0; k < 8 && !st.result; k++) { const m = F.legal(st)[k % F.legal(st).length]; F.move(st, m.slot, m.f, m.t); }
  const n = st.moves.length;
  assert.ok(n >= 4);
  while (F.undo(st)) { /* all the way */ }
  assert.equal(JSON.stringify(st), start);
  assert.equal(F.undo(st), false);
});

test('fivemoves: pass only when no move exists', () => {
  // A lone master on the far row holding only forward moves (Hammer twice, a test-only hand): nothing can move.
  const blocked = custom({ '0,0': 'A', '4,4': 'B' }, ['hammer', 'hammer'], ['kite', 'flag'], 'saw', 1);
  assert.deepEqual(F.legal(blocked), []);
  const m = F.pass(blocked, 1);
  assert.ok(m && m.pass);
  assert.deepEqual(blocked.hands[1], ['hammer', 'saw']);
  assert.equal(blocked.spare, 'hammer');
  assert.equal(blocked.turn, 2);
  assert.ok(F.undo(blocked));
  assert.equal(blocked.turn, 1);
  assert.equal(blocked.spare, 'saw');
  assert.equal(F.replay(0, [[0]]).moves.length, 0, 'a saved pass with moves available is refused');
});

test('fivemoves: replay rebuilds a saved game and stops at a bad move; resign and draw', () => {
  const st = F.create(2024);
  for (let k = 0; k < 6 && !st.result; k++) { const m = F.legal(st)[0]; F.move(st, m.slot, m.f, m.t); }
  const back = F.replay(2024, F.record(st));
  assert.deepEqual(back.board, st.board);
  assert.deepEqual(back.hands, st.hands);
  assert.equal(back.spare, st.spare);
  const bad = F.replay(2024, [...F.record(st).slice(0, 2), [0, 0, 24], ...F.record(st).slice(2)]);
  assert.equal(bad.moves.length, 2);
  const r = F.create(1);
  F.resign(r, 1);
  assert.deepEqual(r.result, { winner: 2, reason: 'resign' });
  assert.equal(F.agreeDraw(r), false);
  const d = F.create(1);
  F.agreeDraw(d);
  assert.deepEqual(d.result, { winner: 0, reason: 'agreed' });
});

test('fivemoves: random games always end in a win within a sane length, both rules seen', () => {
  const seen = { master: 0, temple: 0 };
  for (let s = 0; s < 300; s++) {
    const st = F.create(s), rnd = F.mulberry32(s + 99);
    while (!st.result && st.moves.length < 400) {
      const L = F.legal(st);
      if (!L.length) { F.pass(st, 0); continue; }
      const m = L[Math.floor(rnd() * L.length)];
      F.move(st, m.slot, m.f, m.t);
    }
    if (st.result) seen[st.result.reason]++;
  }
  assert.ok(seen.master > 0 && seen.temple > 0, JSON.stringify(seen));
});
