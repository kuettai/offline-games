// Car Park: boards, moves (one slide = one move, the same car again = the same move), the solver's
// par, every level solvable at its par and in its band, the Daily draw, stars, Hint, save / load.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../games/carpark/carpark.js');

const rows = (...r) => r.join('');
// Red in front of an up-down car B (rows 2-3) and a truck C under it (rows 4-5): B must go up,
// but D (row 0, columns 2-3) is in its way. Shortest: D right, B up, red out = 3.
const THREE = rows(
  '..DD..',
  '......',
  'AA.B..',
  '...B..',
  '...C..',
  '...C..');

test('carpark: boards parse (red first, across or up-down, 2 or 3 long)', () => {
  const p = P.parse(THREE);
  assert.equal(p.cars.length, 4);
  assert.deepEqual(p.cars[0], { r: 2, c: 0, len: 2, h: true });
  assert.deepEqual(p.pos, [0, 2, 2, 4]);
  assert.equal(P.board(p.cars, p.pos), rows('..BB..', '......', 'AA.C..', '...C..', '...D..', '...D..'), 'letters by car order');
  assert.equal(P.parse(THREE.slice(1)), null, '35 letters');
  assert.equal(P.parse(THREE.replace(/A/g, '.')), null, 'no red car');
  assert.equal(P.parse(rows('......', '......', 'AA..EE', '......', '......', '......')), null, 'an across car right of red blocks the exit for ever');
  assert.equal(P.parse(rows('......', '......', 'AA....', '..BB..', '..B...', '......')), null, 'a bent car');
  assert.equal(P.parse(rows('......', '......', 'AA....', 'BBBB..', '......', '......')), null, 'too long');
  assert.equal(P.parse(rows('......', 'AA....', '......', '......', '......', '......')), null, 'red not on the exit row');
});

test('carpark: slides along its own line only, as far as the way is clear', () => {
  const st = P.create({ id: 'T', n: -1, board: THREE, par: 3 });
  assert.deepEqual(P.range(st.cars, st.pos, 0), [0, 1], 'red stops at B');
  assert.deepEqual(P.range(st.cars, st.pos, 2), [1, 2], 'B: up one (D is above), down none (C)');
  assert.deepEqual(P.range(st.cars, st.pos, 3), [4, 4], 'C cannot move');
  assert.deepEqual(P.range(st.cars, st.pos, 1), [0, 4], 'D slides the whole top row');
  assert.equal(P.move(st, 0, 3), false, 'blocked');
  assert.equal(P.move(st, 3, 3), false, 'C cannot move');
  assert.equal(P.move(st, 1, 4), true);
  assert.equal(P.moves(st), 1);
  // The same car again right away is still one move; back where it was = no move.
  assert.equal(P.move(st, 1, 3), true);
  assert.equal(P.moves(st), 1);
  assert.equal(P.move(st, 1, 2), true);
  assert.equal(P.moves(st), 0, 'back to the start: no move');
  P.move(st, 1, 4); P.move(st, 2, 0);
  assert.equal(P.moves(st), 2);
  assert.ok(P.undo(st));
  assert.deepEqual(st.pos, [0, 4, 2, 4]);
  P.move(st, 2, 0);
  assert.ok(P.reset(st));
  assert.deepEqual(st.pos, st.start);
  assert.equal(P.moves(st), 0);
  P.move(st, 1, 4); P.move(st, 2, 0); P.move(st, 0, 4);
  assert.ok(st.won && P.moves(st) === 3, 'out in 3');
  assert.equal(P.move(st, 1, 0), false, 'no moves after the win');
  assert.equal(P.undo(st), false);
});

test('carpark: the solver finds the shortest way', () => {
  const p = P.parse(THREE);
  const path = P.solve(p.cars, p.pos);
  assert.equal(path.length, 3);
  assert.deepEqual(path[path.length - 1], { car: 0, to: 4 });
  const open = P.parse(rows('......', '......', 'AA....', '......', '......', '......'));
  assert.equal(P.solve(open.cars, open.pos).length, 1, 'a clear road: one move');
  // reach() agrees with solve() on every position of this lot.
  const R = P.reach(p.cars, p.pos);
  assert.ok(R.keys.length > 10);
  for (let i = 0; i < R.keys.length; i += 3) assert.equal(P.solve(p.cars, R.at(R.keys[i])).length, R.dist[i]);
});

test('carpark: 200 levels, 50 a band, all different, each solvable at its par and in its band', () => {
  assert.equal(P.LEVELS.length, 200);
  assert.equal(new Set(P.LEVELS.map((l) => l.slice(0, 36))).size, 200, 'no two the same');
  let last = -1;
  for (let n = 0; n < 200; n++) {
    const lv = P.level(n), b = P.bandOf(n), p = P.parse(lv.board);
    assert.ok(p, 'L' + (n + 1) + ' parses');
    assert.equal(lv.band, b.id);
    assert.ok(lv.par >= b.lo && lv.par <= b.hi, `L${n + 1} par ${lv.par} in ${b.name}`);
    if (n % 50) assert.ok(lv.par >= last, 'easiest first in a band');
    last = lv.par;
    const path = P.solve(p.cars, p.pos);
    assert.equal(path.length, lv.par, `L${n + 1}: solver par`);
    // Playing the solver's moves wins in exactly par moves.
    const st = P.create(n);
    path.forEach((m) => assert.ok(P.move(st, m.car, m.to)));
    assert.ok(st.won && P.moves(st) === lv.par);
  }
  assert.equal(P.find('l7').id, 'L7');
  assert.equal(P.find('201'), null);
  assert.ok(P.level(199).par >= 24, 'Expert ends hard');
});

test('carpark: the Daily is drawn from the date (same day, same lot) with par 10-22', () => {
  const a = P.daily('D-261208'), b = P.daily('d261208'), c = P.daily('D-261209');
  assert.equal(a.board, b.board);
  assert.notEqual(a.board, c.board);
  assert.ok(a.daily && a.id === 'D-261208');
  for (const d of [a, c]) {
    assert.ok(d.par >= P.DAILY.lo && d.par <= P.DAILY.hi);
    const p = P.parse(d.board);
    assert.equal(P.solve(p.cars, p.pos).length, d.par);
  }
  assert.equal(P.dailyCode(new Date(2026, 11, 8)), 'D-261208');
  assert.equal(P.daily('D-261308'), null, 'month 13');
  assert.equal(P.daily('D-12345'), null, 'not a date');
  // Pinned so a change to the draw is caught (NEVER change it once shipped).
  assert.equal(a.board + a.par, PIN_DAILY);
});
const PIN_DAILY = '.HHH....BB..AAEJ.D..EJ.D.FCC.D.FIIGG10';

test('carpark: Hint gives the next move on a shortest way; stars', () => {
  const st = P.create(120);
  for (let k = 0; k < 3; k++) {
    const any = P.hint(st);
    assert.equal(any.left, st.lv.par - k);
    assert.ok(P.move(st, any.car, any.to));
  }
  // Following hints from a wrong move still gets out.
  const s2 = P.create(10);
  const p = P.parse(s2.lv.board);
  for (let i = 1; i < s2.cars.length; i++) {
    const rg = P.range(s2.cars, s2.pos, i);
    if (rg[0] !== rg[1]) { P.move(s2, i, s2.pos[i] === rg[0] ? rg[1] : rg[0]); break; }
  }
  for (let k = 0; k < 60 && !s2.won; k++) { const h = P.hint(s2); P.move(s2, h.car, h.to); }
  assert.ok(s2.won && p);
  assert.equal(P.stars(10, 10, 0), 3);
  assert.equal(P.stars(14, 10, 0), 2);
  assert.equal(P.twoStar(10), 14);
  assert.equal(P.stars(15, 10, 0), 1);
  assert.equal(P.stars(10, 10, 1), 2, 'a hint: 2 at most');
  assert.equal(P.twoStar(3), 5);
});

test('carpark: save and load replay the moves', () => {
  const st = P.create(60), path = P.solve(st.cars, st.pos);
  P.move(st, path[0].car, path[0].to); P.move(st, path[1].car, path[1].to);
  st.hints = 1;
  const o = JSON.parse(JSON.stringify(P.encode(st)));
  assert.equal(o.id, 'L61');
  const back = P.decode(o);
  assert.deepEqual(back.pos, st.pos);
  assert.equal(P.moves(back), 2);
  assert.equal(back.hints, 1);
  assert.equal(P.decode({ id: 'L61', hist: [[0, 4]] }), null, 'a move the rules do not allow');
  assert.equal(P.decode({ id: 'L999', hist: [] }), null);
  assert.equal(P.decode(null), null);
  assert.equal(P.decode({ id: 'L61', hist: [[path[0].car, path[0].to], [path[0].car, st.start[path[0].car]]] }), null, 'one car twice in a row');
  const d = P.create('D-261208');
  const back2 = P.decode(JSON.parse(JSON.stringify(P.encode(d))));
  assert.equal(back2.lv.board, d.lv.board);
});
