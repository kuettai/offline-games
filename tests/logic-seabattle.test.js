// Logic tests for Sea Battle (v1.11.0). Run: node --test tests/logic-seabattle.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const SB = require('../games/seabattle/seabattle.js');

const CLASSIC = SB.config();
const SMALL = SB.config({ fleet: 'small' });
const ship = (id, len, r, c, v) => ({ id, len, r, c, v: !!v });
// A fixed legal classic fleet: rows 0, 2, 4, 6, 8, all across from column 0.
const ROWS = () => [ship('carrier', 5, 0, 0), ship('battleship', 4, 2, 0), ship('cruiser', 3, 4, 0),
  ship('submarine', 3, 6, 0), ship('destroyer', 2, 8, 0)];

// Independent check of a fleet: bounds, overlap and 8-neighbour touching by brute force.
function bruteValid(ships, cfg) {
  const n = cfg.size, owner = new Array(n * n).fill(-1);
  const want = SB.shipsOf(cfg).map((d) => d.id + d.len).sort().join();
  if (ships.map((s) => s.id + s.len).sort().join() !== want) return false;
  for (let k = 0; k < ships.length; k++) {
    const s = ships[k];
    for (let j = 0; j < s.len; j++) {
      const r = s.r + (s.v ? j : 0), c = s.c + (s.v ? 0 : j);
      if (r < 0 || c < 0 || r >= n || c >= n || owner[r * n + c] >= 0) return false;
      owner[r * n + c] = k;
    }
  }
  if (cfg.touch) return true;
  for (let i = 0; i < n * n; i++) {
    if (owner[i] < 0) continue;
    const r = Math.floor(i / n), c = i % n;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const o = owner[rr * n + cc];
      if (o >= 0 && o !== owner[i]) return false;
    }
  }
  return true;
}

test('fleets: classic 10 x 10 with 5, 4, 3, 3, 2; small 8 x 8 with 4, 3, 3, 2; rules off by default', () => {
  assert.equal(CLASSIC.size, 10);
  assert.deepEqual(SB.shipsOf(CLASSIC).map((s) => s.len), [5, 4, 3, 3, 2]);
  assert.equal(SMALL.size, 8);
  assert.deepEqual(SB.shipsOf(SMALL).map((s) => s.len), [4, 3, 3, 2]);
  assert.equal(CLASSIC.touch, false);
  assert.equal(CLASSIC.again, false);
  assert.equal(SB.config({ fleet: 'nope' }).fleet, 'classic');
  assert.equal(SB.name(0, 10), 'A1');
  assert.equal(SB.name(99, 10), 'J10');
  assert.equal(SB.name(63, 8), 'H8');
});

test('placement: bounds, overlap and the touching rule', () => {
  assert.deepEqual(SB.cells(ship('x', 3, 0, 7), 10), [7, 8, 9]);
  assert.deepEqual(SB.cells(ship('x', 3, 7, 0, true), 10), [70, 80, 90]);
  assert.equal(SB.cells(ship('x', 3, 0, 8), 10), null, 'runs off the right edge');
  assert.equal(SB.check([], ship('x', 3, 0, 8), CLASSIC), 'bounds');
  assert.equal(SB.check([], ship('x', 3, 8, 0, true), CLASSIC), 'bounds', 'runs off the bottom');
  assert.equal(SB.check([], ship('x', 2, -1, 0), CLASSIC), 'bounds');
  assert.equal(SB.check([], ship('x', 3, 7, 0, true), CLASSIC), null, 'ends exactly on the last row');
  const a = [ship('carrier', 5, 4, 2)];
  assert.equal(SB.check(a, ship('d', 2, 3, 4, true), CLASSIC), 'overlap', 'crosses the carrier');
  assert.equal(SB.check(a, ship('d', 2, 5, 2), CLASSIC), 'touch', 'side by side');
  assert.equal(SB.check(a, ship('d', 2, 3, 0), CLASSIC), 'touch', 'corner to corner');
  assert.equal(SB.check(a, ship('d', 2, 4, 7), CLASSIC), 'touch', 'end to end');
  assert.equal(SB.check(a, ship('d', 2, 4, 8), CLASSIC), null, 'one gap is enough');
  const touchOk = SB.config({ touch: true });
  assert.equal(SB.check(a, ship('d', 2, 5, 2), touchOk), null, '"ships may touch" allows side by side');
  assert.equal(SB.check(a, ship('d', 2, 4, 6), touchOk), 'overlap', 'but never overlap');
  assert.equal(SB.check(a, ship('carrier', 5, 4, 2, true), CLASSIC), null, 'a ship never clashes with itself (rotate in place)');
  assert.ok(SB.validFleet(ROWS(), CLASSIC));
  assert.ok(!SB.validFleet(ROWS().slice(1), CLASSIC), 'a ship missing');
  const close = ROWS(); close[1].r = 1;
  assert.ok(!SB.validFleet(close, CLASSIC), 'two ships touching');
  assert.ok(SB.validFleet(close, touchOk));
  const wrong = ROWS(); wrong[0].len = 4;
  assert.ok(!SB.validFleet(wrong, CLASSIC), 'wrong length');
});

test('random placement: 500 seeds each for classic, small and "may touch" are always legal', () => {
  for (const cfg of [CLASSIC, SMALL, SB.config({ touch: true }), SB.config({ fleet: 'small', touch: true })]) {
    const seen = new Set();
    for (let seed = 1; seed <= 500; seed++) {
      const f = SB.random(cfg, SB.rng(seed));
      assert.ok(SB.validFleet(f, cfg), `seed ${seed} ${cfg.fleet}`);
      assert.ok(bruteValid(f, cfg), `brute force agrees, seed ${seed} ${cfg.fleet}`);
      assert.deepEqual(f.map((s) => s.id), SB.shipsOf(cfg).map((s) => s.id), 'in fleet order');
      seen.add(JSON.stringify(f));
    }
    assert.ok(seen.size > 490, `layouts vary (${seen.size} distinct of 500)`);
  }
  assert.deepEqual(SB.random(CLASSIC, SB.rng(7)), SB.random(CLASSIC, SB.rng(7)), 'same seed, same layout');
});

test('shots: miss, hit, sunk with the ship, no second shot at a cell, turn switching', () => {
  const st = SB.create();
  assert.equal(SB.fire(st, 0), null, 'no shots during setup');
  assert.ok(!SB.setFleet(st, 1, ROWS()), 'Player 2 cannot go first');
  assert.ok(SB.setFleet(st, 0, ROWS()));
  assert.equal(st.turn, 1);
  assert.equal(st.phase, 'setup');
  const bad = ROWS(); bad[4].r = 0;
  assert.ok(!SB.setFleet(st, 1, bad), 'an illegal fleet is refused');
  assert.ok(SB.setFleet(st, 1, SB.random(CLASSIC, SB.rng(3))));
  assert.equal(st.phase, 'battle');
  assert.equal(st.turn, 0, 'Player 1 fires first');
  // Player 1 fires at Player 2's random sea; find a water cell and the destroyer.
  const p2 = st.fleets[1], water = [...Array(100).keys()].find((i) => !SB.shipAt(p2, i, 10));
  let r = SB.fire(st, water);
  assert.equal(r.res, 'miss');
  assert.equal(r.again, false);
  assert.equal(st.turn, 1, 'a miss passes the turn');
  assert.equal(SB.fire(st, -1), null);
  assert.equal(SB.fire(st, 100), null);
  // Player 2 hits the carrier at A1, then the turn passes back.
  r = SB.fire(st, 0);
  assert.equal(r.res, 'hit');
  assert.equal(r.ship.id, 'carrier');
  assert.equal(st.turn, 0, 'a hit passes the turn too (house rule off)');
  assert.equal(SB.seen(st, 1, 0), 'hit');
  assert.equal(SB.seen(st, 1, 1), null);
  assert.equal(SB.seen(st, 0, water), 'miss');
  // Player 2 sinks the destroyer at A9-B9 (cells 80, 81), one shot a turn; Player 1 keeps missing.
  const p1water = [...Array(100).keys()].filter((i) => !SB.shipAt(p2, i, 10) && !st.shots[0].includes(i));
  assert.equal(SB.fire(st, water), null, 'Player 1 cannot fire at the same cell twice');
  assert.equal(SB.fire(st, p1water[0]).res, 'miss');
  assert.equal(SB.fire(st, 80).res, 'hit');
  SB.fire(st, p1water[1]);
  assert.equal(SB.fire(st, 80), null, 'a cell already fired at is refused');
  assert.equal(st.turn, 1, 'and the turn stays');
  r = SB.fire(st, 81);
  assert.equal(r.res, 'sunk');
  assert.equal(r.ship.id, 'destroyer');
  assert.equal(SB.seen(st, 1, 80), 'sunk', 'every cell of a sunk ship reads sunk');
  assert.deepEqual(SB.sunkShips(st, 0).map((s) => s.id), ['destroyer']);
  assert.equal(r.win, false);
  assert.deepEqual(st.last, { p: 1, idx: 81, res: 'sunk', ship: 'destroyer' });
});

test('"hit = shoot again": a hit keeps the turn, a miss passes it', () => {
  const st = SB.create({ again: true });
  SB.setFleet(st, 0, ROWS()); SB.setFleet(st, 1, ROWS());
  let r = SB.fire(st, 0);
  assert.equal(r.res, 'hit');
  assert.equal(r.again, true);
  assert.equal(st.turn, 0);
  r = SB.fire(st, 80); SB.fire(st, 81);
  assert.equal(st.turn, 0, 'a sink keeps it too');
  r = SB.fire(st, 10);
  assert.equal(r.res, 'miss');
  assert.equal(st.turn, 1);
});

test('win: the last ship sunk ends the game; accuracy; resign', () => {
  const st = SB.create();
  SB.setFleet(st, 0, ROWS()); SB.setFleet(st, 1, ROWS());
  const targets = ROWS().flatMap((s) => SB.cells(s, 10));   // 17 cells
  const waste = [...Array(100).keys()].filter((i) => !targets.includes(i));
  let r;
  targets.forEach((t, k) => {
    r = SB.fire(st, t);                                   // Player 1 hits
    if (k < targets.length - 1) SB.fire(st, waste[k]);     // Player 2 misses
  });
  assert.equal(r.res, 'sunk');
  assert.equal(r.win, true);
  assert.equal(st.phase, 'over');
  assert.equal(st.winner, 0);
  assert.equal(st.reason, 'sunk');
  assert.equal(SB.fire(st, 99), null, 'no shots after the end');
  assert.equal(SB.hits(st, 0), 17);
  assert.equal(SB.accuracy(st, 0), 100);
  assert.equal(SB.accuracy(st, 1), 0);
  assert.equal(SB.sunkShips(st, 1).length, 5);

  const st2 = SB.create();
  assert.equal(SB.accuracy(st2, 0), null);
  SB.setFleet(st2, 0, ROWS()); SB.setFleet(st2, 1, ROWS());
  assert.ok(SB.resign(st2, 0));
  assert.equal(st2.winner, 1);
  assert.equal(st2.reason, 'resign');
  assert.ok(!SB.resign(st2, 1), 'only once');
});

test('save and restore: a round trip, and bad saves give null', () => {
  const st = SB.create({ fleet: 'small', again: true });
  SB.setFleet(st, 0, SB.random(st.cfg, SB.rng(1)));
  SB.setFleet(st, 1, SB.random(st.cfg, SB.rng(2)));
  SB.fire(st, 5); SB.fire(st, 6);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
  assert.equal(SB.restore(null), null);
  assert.equal(SB.restore({ v: 2 }), null);
  assert.equal(SB.restore({ ...st, shots: [[999], []] }), null, 'a shot off the sea');
  assert.equal(SB.restore({ ...st, fleets: [st.fleets[0], st.fleets[0].slice(1)] }), null, 'a broken fleet');
  assert.equal(SB.restore({ ...st, fleets: [st.fleets[0], null] }), null, 'battle without both fleets');
  const setup = SB.create();
  assert.deepEqual(SB.restore(JSON.parse(JSON.stringify(setup))), setup);
});
