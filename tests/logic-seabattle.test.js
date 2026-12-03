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
  assert.deepEqual(st.last, { p: 1, acts: [{ w: 'shot', at: 81, cells: [81], hits: 1, sunk: ['destroyer'] }] });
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

// ---- Special weapons and Salvo ----
// Both players use ROWS(): Carrier 0-4, Battleship 20-23, Cruiser 40-42, Submarine 60-62, Destroyer 80-81.
const WATER = [...Array(100).keys()].filter((i) => !SB.shipAt(ROWS(), i, 10));
function game(o) {
  const st = SB.create(o);
  SB.setFleet(st, 0, ROWS()); SB.setFleet(st, 1, ROWS());
  return st;
}
// The player to move fires a single shot at the next water square they have not fired at.
function waste(st) { return SB.fire(st, WATER.find((i) => !st.shots[st.turn].includes(i))); }
const sorted = (a) => a.slice().sort((x, y) => x - y);

test('modes: Classic by default; weapons per fleet; Salvo turns "hit = shoot again" off', () => {
  assert.equal(CLASSIC.mode, 'classic');
  assert.equal(CLASSIC.salvo, false);
  assert.deepEqual(SB.weaponsOf(CLASSIC).map((w) => w.id), ['shot']);
  assert.deepEqual(SB.weaponsOf(SB.config({ mode: 'special' })).map((w) => w.id), ['shot', 'radar', 'cross', 'torpedo', 'air']);
  assert.deepEqual(SB.weaponsOf(SB.config({ mode: 'special', fleet: 'small' })).map((w) => w.id), ['shot', 'radar', 'cross', 'torpedo'],
    'Small fleet: no Carrier, so no Air strike');
  assert.deepEqual(SB.WEAPONS.map((w) => [w.id, w.uses, w.ship]), [['shot', 0, null], ['radar', 2, 'submarine'],
    ['cross', 1, 'battleship'], ['torpedo', 1, 'destroyer'], ['air', 1, 'carrier']]);
  assert.equal(SB.config({ again: true, salvo: true }).again, false, 'hit-again is off with Salvo');
  assert.equal(SB.config({ again: true }).again, true);
  assert.equal(SB.config({ mode: 'nope' }).mode, 'classic');
  const st = game();
  assert.equal(SB.left(st, 0, 'shot'), Infinity);
  assert.equal(SB.left(st, 0, 'radar'), 0, 'no weapons in Classic');
  assert.equal(SB.turn(st, [{ w: 'radar', at: 11 }]), null);
});

test('areas: each weapon\'s squares, cut off at the edges of the sea', () => {
  const A = (w, at, dir, cfg) => SB.area(cfg || CLASSIC, w, at, dir);
  assert.deepEqual(A('shot', 55), [55]);
  assert.deepEqual(A('radar', 55), [44, 45, 46, 54, 55, 56, 64, 65, 66]);
  assert.deepEqual(A('radar', 0), [0, 1, 10, 11], 'top-left corner: 4 squares');
  assert.deepEqual(A('radar', 99), [88, 89, 98, 99], 'bottom-right corner');
  assert.deepEqual(A('radar', 5), [4, 5, 6, 14, 15, 16], 'top edge: 6 squares');
  assert.deepEqual(sorted(A('cross', 55)), [45, 54, 55, 56, 65]);
  assert.deepEqual(sorted(A('cross', 0)), [0, 1, 10], 'corner: 3 squares');
  assert.deepEqual(sorted(A('cross', 9)), [8, 9, 19], 'top-right corner');
  assert.deepEqual(sorted(A('cross', 50)), [40, 50, 51, 60], 'left edge: 4 squares');
  assert.deepEqual(A('air', 55), [54, 55, 56]);
  assert.deepEqual(A('air', 55, 'down'), [45, 55, 65]);
  assert.deepEqual(A('air', 0), [0, 1], 'left edge: 2 squares');
  assert.deepEqual(A('air', 99, 'down'), [89, 99]);
  assert.deepEqual(A('torpedo', 34), [30, 31, 32, 33, 34, 35, 36, 37, 38, 39], 'from the left: the whole row, left to right');
  assert.deepEqual(A('torpedo', 34, 'right'), [39, 38, 37, 36, 35, 34, 33, 32, 31, 30], 'from the right');
  assert.deepEqual(A('radar', 63, null, SMALL), [54, 55, 62, 63], '8 x 8 corner');
  assert.deepEqual(A('torpedo', 63, 'right', SMALL), [63, 62, 61, 60, 59, 58, 57, 56]);
  assert.equal(A('radar', 100), null);
  assert.equal(A('radar', -1), null);
  assert.equal(A('laser', 5), null);
});

test('Radar: counts ship squares not hit yet in its area, fires at nothing, 2 uses', () => {
  const st = game({ mode: 'special' });
  let r = SB.turn(st, [{ w: 'radar', at: 11 }]);   // rows 1-3, columns A-C: Carrier 0,1,2 and Battleship 20,21,22
  assert.equal(r.acts[0].n, 6);
  assert.deepEqual(r.acts[0].cells, [0, 1, 2, 10, 11, 12, 20, 21, 22]);
  assert.deepEqual(st.shots[0], [], 'no square fired at');
  assert.deepEqual(st.scans[0], [{ at: 11, n: 6 }]);
  assert.equal(st.turn, 1, 'a scan is the whole turn');
  assert.equal(SB.left(st, 0, 'radar'), 1);
  waste(st);
  SB.fire(st, 0);                                    // Player 1 hits A1
  waste(st);
  r = SB.turn(st, [{ w: 'radar', at: 11 }]);
  assert.equal(r.acts[0].n, 5, 'the square already hit is not counted');
  waste(st);
  assert.equal(SB.left(st, 0, 'radar'), 0);
  assert.equal(SB.checkTurn(st, [{ w: 'radar', at: 55 }]), 'weapon', 'no third scan');
  const st2 = game({ mode: 'special' });
  [0, 1, 10, 11].forEach((i) => { SB.fire(st2, i); waste(st2); });
  assert.equal(SB.checkTurn(st2, [{ w: 'radar', at: 0 }]), 'nothing', 'a corner already all fired at');
  const g2 = SB.create({ mode: 'special', again: true });
  SB.setFleet(g2, 0, ROWS()); SB.setFleet(g2, 1, ROWS());
  SB.turn(g2, [{ w: 'radar', at: 11 }]);
  assert.equal(g2.turn, 1, 'a scan never shoots again, even with "hit = shoot again"');
});

test('Cross bomb and Air strike: fire at every new square of the area at once', () => {
  const st = game({ mode: 'special' });
  let r = SB.turn(st, [{ w: 'cross', at: 21 }]);
  assert.deepEqual(sorted(r.acts[0].cells), [11, 20, 21, 22, 31]);
  assert.equal(r.acts[0].hits, 3);
  assert.deepEqual(sorted(st.shots[0]), [11, 20, 21, 22, 31]);
  assert.equal(SB.left(st, 0, 'cross'), 0);
  waste(st);
  assert.equal(SB.checkTurn(st, [{ w: 'cross', at: 55 }]), 'weapon', 'one use');
  r = SB.turn(st, [{ w: 'air', at: 22 }]);           // 21, 22 fired already: only 23 is new
  assert.deepEqual(r.acts[0].cells, [23]);
  assert.deepEqual(r.acts[0].sunk, ['battleship'], 'and that sinks the Battleship');
  waste(st);
  assert.equal(SB.checkTurn(st, [{ w: 'air', at: 50 }]), 'weapon');
  const again = game({ mode: 'special', again: true });
  r = SB.turn(again, [{ w: 'air', at: 51, dir: 'down' }]);   // 41, 51, 61: Cruiser 41 and Submarine 61 hit
  assert.deepEqual(r.acts[0].cells, [41, 51, 61]);
  assert.equal(r.acts[0].hits, 2);
  assert.equal(r.again, true, 'a weapon with a hit shoots again when the rule is on');
  assert.equal(SB.checkTurn(again, [{ w: 'cross', at: 41 }]) === null, true, 'the cross still has new squares around 41');
  assert.equal(SB.checkTurn(again, [{ w: 'shot', at: 41 }]), 'nothing', 'a square already fired at');
});

test('Torpedo: stops at the first ship square not hit yet; new squares on the way are misses', () => {
  let st = game({ mode: 'special' });
  let r = SB.turn(st, [{ w: 'torpedo', at: 85, dir: 'right' }]);  // row 9 from the right; Destroyer at 80, 81
  assert.deepEqual(r.acts[0].cells, [89, 88, 87, 86, 85, 84, 83, 82, 81]);
  assert.equal(r.acts[0].hits, 1);
  assert.equal(SB.seen(st, 0, 81), 'hit');
  assert.equal(SB.seen(st, 0, 82), 'miss');
  assert.equal(SB.seen(st, 0, 80), null, 'it stops: 80 not reached');
  assert.equal(SB.left(st, 0, 'torpedo'), 0);
  st = game({ mode: 'special' });
  r = SB.turn(st, [{ w: 'torpedo', at: 85 }]);
  assert.deepEqual(r.acts[0].cells, [80], 'from the left it hits at once');
  st = game({ mode: 'special' });
  r = SB.turn(st, [{ w: 'torpedo', at: 95 }]);
  assert.deepEqual(r.acts[0].cells, [90, 91, 92, 93, 94, 95, 96, 97, 98, 99], 'no ship in row 10: it crosses the whole row');
  assert.equal(r.acts[0].hits, 0);
  // Squares already fired at are passed over, a hit ship square too.
  st = game({ mode: 'special' });
  SB.fire(st, 81); waste(st); SB.fire(st, 85); waste(st);
  r = SB.turn(st, [{ w: 'torpedo', at: 80, dir: 'right' }]);
  assert.deepEqual(r.acts[0].cells, [89, 88, 87, 86, 84, 83, 82, 80]);
  assert.deepEqual(r.acts[0].sunk, ['destroyer']);
  st = game({ mode: 'special' });
  for (let c = 0; c < 10; c++) { if (st.turn === 0) SB.fire(st, 90 + c); waste(st); }
  assert.equal(SB.checkTurn(st, [{ w: 'torpedo', at: 90 }]), 'nothing', 'a row with nothing new');
});

test('a weapon is lost when its ship is sunk', () => {
  const st = game({ mode: 'special' });
  waste(st);
  [60, 61, 62].forEach((i, k) => { SB.fire(st, i); if (k < 2) waste(st); });   // Player 2 sinks Player 1's Submarine
  assert.equal(st.turn, 0);
  assert.equal(SB.lost(st, 0, 'radar'), true);
  assert.equal(SB.left(st, 0, 'radar'), 0);
  assert.equal(SB.checkTurn(st, [{ w: 'radar', at: 55 }]), 'weapon');
  const a = SB.arsenal(st, 0);
  assert.deepEqual(a.map((x) => [x.id, x.left, x.lost]), [['shot', Infinity, false], ['radar', 0, true], ['cross', 1, false],
    ['torpedo', 1, false], ['air', 1, false]]);
  assert.deepEqual(SB.arsenal(st, 1).map((x) => x.left), [Infinity, 2, 1, 1, 1], 'the other player keeps theirs');
});

test('Salvo: shots a turn = ships afloat, fired together, no shoot-again; weapons count as one', () => {
  const st = game({ salvo: true, again: true });
  assert.equal(st.cfg.again, false);
  assert.equal(SB.perTurn(st), 5);
  const six = [0, 1, 2, 3, 4, 10].map((at) => ({ w: 'shot', at }));
  assert.equal(SB.checkTurn(st, six), 'count');
  assert.equal(SB.checkTurn(st, [{ w: 'shot', at: 0 }, { w: 'shot', at: 0 }]), 'nothing', 'the same square twice');
  let r = SB.turn(st, six.slice(0, 5));                 // sinks the Carrier
  assert.equal(r.acts.length, 5);
  assert.deepEqual(r.acts[4].sunk, ['carrier']);
  assert.equal(r.again, false, 'hits never shoot again with Salvo');
  assert.equal(st.turn, 1);
  assert.equal(SB.perTurn(st), 4, 'Player 2 lost the Carrier: 4 shots');
  assert.equal(SB.checkTurn(st, [10, 11, 12, 13, 14].map((at) => ({ w: 'shot', at }))), 'count');
  r = SB.turn(st, [{ w: 'shot', at: 10 }, { w: 'shot', at: 11 }]);
  assert.ok(r, 'fewer shots than allowed is fine');
  assert.equal(SB.perTurn(st), 5, 'Player 1 still has 5 ships');
  SB.turn(st, [80, 81].map((at) => ({ w: 'shot', at })));
  assert.equal(SB.perTurn(st), 3, 'Player 2 lost the Destroyer too: 3 shots');

  // Special + Salvo: a weapon use is one of the shots; each weapon only as often as it has uses.
  const sp = game({ mode: 'special', salvo: true });
  assert.equal(SB.checkTurn(sp, [{ w: 'cross', at: 55 }, { w: 'cross', at: 11 }]), 'weapon', 'one Cross bomb only');
  assert.equal(SB.checkTurn(sp, [{ w: 'radar', at: 55 }, { w: 'radar', at: 11 }]), null, 'Radar twice is fine');
  assert.equal(SB.checkTurn(sp, [{ w: 'cross', at: 21 }, { w: 'shot', at: 21 }]), 'nothing', 'a shot inside the bomb\'s squares');
  r = SB.turn(sp, [{ w: 'radar', at: 11 }, { w: 'cross', at: 21 }, { w: 'torpedo', at: 80 }, { w: 'shot', at: 99 }, { w: 'shot', at: 40 }]);
  assert.deepEqual(r.acts.map((a) => a.w), ['radar', 'cross', 'torpedo', 'shot', 'shot'], 'resolved in the order placed');
  assert.equal(r.acts[0].n, 6, 'the scan sees the squares before the bomb lands');
  assert.deepEqual(r.acts.map((a) => a.hits), [0, 3, 1, 0, 1]);
  assert.deepEqual(sp.last.acts.length, 5);
  assert.equal(sp.turn, 1);
  assert.deepEqual(sp.used[0], { radar: 1, cross: 1, torpedo: 1 });

  // A salvo that sinks the last ship ends the game; the shots after it are not fired.
  const end = game({ salvo: true });
  const all = ROWS().flatMap((s) => SB.cells(s, 10));
  while (end.phase === 'battle') {
    if (end.turn === 1) { waste(end); continue; }
    const left = all.filter((i) => !end.shots[0].includes(i));
    const n = SB.perTurn(end), picks = left.slice(0, n).map((at) => ({ w: 'shot', at }));
    if (left.length < n) picks.push({ w: 'shot', at: 99 });
    r = SB.turn(end, picks);
  }
  assert.equal(end.winner, 0);
  assert.ok(!end.shots[0].includes(99), 'no shot after the win');
});

test('save format: v2 round trip with weapons; a v1 Classic game from before still resumes', () => {
  const st = game({ mode: 'special', salvo: true });
  SB.turn(st, [{ w: 'radar', at: 11 }, { w: 'torpedo', at: 85, dir: 'right' }]);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
  assert.equal(SB.left(back, 0, 'radar'), 1);
  assert.equal(SB.restore({ ...st, used: [{ radar: 3 }, {}] }), null, 'more uses than a weapon has');
  assert.equal(SB.restore({ ...st, used: [{ laser: 1 }, {}] }), null, 'an unknown weapon');
  assert.equal(SB.restore({ ...st, scans: [[{ at: 200, n: 1 }], []] }), null, 'a scan off the sea');
  assert.equal(SB.restore({ ...st, v: 3 }), null, 'an unknown format');
  // Exactly what v1.11.0 before weapons saved mid-battle (og.seabattle.v1).
  const v1 = { v: 1, cfg: { fleet: 'classic', size: 10, touch: false, again: true }, phase: 'battle', turn: 0,
    fleets: [ROWS(), ROWS()], shots: [[0, 1], [50]], winner: null, reason: null,
    last: { p: 1, idx: 50, res: 'miss', ship: null }, draft: [], rec: false };
  const old = SB.restore(JSON.parse(JSON.stringify(v1)));
  assert.ok(old, 'v1 restores');
  assert.equal(old.v, 2);
  assert.deepEqual(old.cfg, { fleet: 'classic', size: 10, touch: false, again: true, mode: 'classic', salvo: false });
  assert.deepEqual(old.shots, [[0, 1], [50]]);
  assert.deepEqual(old.used, [{}, {}]);
  assert.deepEqual(old.last, { p: 1, acts: [{ w: 'shot', at: 50, cells: [50], hits: 0, sunk: [] }] });
  assert.equal(SB.fire(old, 2).res, 'hit', 'and play goes on');
  assert.equal(old.turn, 0, 'its "hit = shoot again" rule kept');
  const v1sunk = SB.restore({ ...v1, last: { p: 0, idx: 81, res: 'sunk', ship: 'destroyer' } });
  assert.deepEqual(v1sunk.last.acts[0].sunk, ['destroyer']);
  assert.equal(SB.restore({ ...v1, cfg: { ...v1.cfg, mode: 'special' } }).cfg.mode, 'classic', 'a v1 save is always Classic');
});
