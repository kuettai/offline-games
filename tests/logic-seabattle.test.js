// Logic tests for Sea Battle (v1.11.0, weapons draw + turn rules v1.12.0, defenses + pool v2 v1.15.0). Run: node --test tests/logic-seabattle.test.js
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
// load: 'a' = every ship its first weapon (Air strike, Cross bomb, Twin shot, Radar, Torpedo), as in v1.11.0.
function game(o) {
  const st = SB.create({ load: 'a', ...o });
  SB.setFleet(st, 0, ROWS()); SB.setFleet(st, 1, ROWS());
  return st;
}
// The player to move fires a single shot at the next water square they have not fired at.
function waste(st) { return SB.fire(st, WATER.find((i) => !st.shots[st.turn].includes(i))); }
const sorted = (a) => a.slice().sort((x, y) => x - y);

test('modes: Classic by default; weapons per fleet; an old Salvo + hit-again pair reads as Salvo', () => {
  assert.equal(CLASSIC.mode, 'classic');
  assert.equal(CLASSIC.salvo, false);
  assert.deepEqual(SB.weaponsOf(CLASSIC).map((w) => w.id), ['shot']);
  assert.deepEqual(SB.weaponsOf(SB.config({ mode: 'special' })).map((w) => w.id),
    ['shot', 'air', 'scout', 'cross', 'gun', 'twin', 'xbomb', 'radar', 'sonar', 'torpedo', 'depth']);
  assert.deepEqual(SB.weaponsOf(SB.config({ mode: 'special', fleet: 'small' })).map((w) => w.id),
    ['shot', 'cross', 'gun', 'twin', 'xbomb', 'radar', 'sonar', 'torpedo', 'depth'], 'Small fleet: no Carrier, so no Air strike or Scout');
  // v1.15.0 adds Bomber, Torpedo bomber, Atomic bomb, Dive bomb and Sub strike (pool v2 only).
  assert.deepEqual(SB.WEAPONS.map((w) => [w.id, w.uses, w.ship]), [['shot', 0, null], ['air', 1, 'carrier'], ['scout', 1, 'carrier'],
    ['bomber', 1, 'carrier'], ['tbomber', 1, 'carrier'], ['atomic', 1, 'carrier'],
    ['cross', 1, 'battleship'], ['gun', 1, 'battleship'], ['dive', 1, 'battleship'], ['twin', 1, 'cruiser'], ['xbomb', 1, 'cruiser'],
    ['radar', 2, 'submarine'], ['sonar', 2, 'submarine'], ['sub', 1, 'submarine'], ['torpedo', 1, 'destroyer'], ['depth', 1, 'destroyer']]);
  assert.deepEqual(SB.armsOf(game({ mode: 'special' }), 0).map((w) => w.id), ['shot', 'air', 'cross', 'twin', 'radar', 'torpedo'], 'one weapon per ship, fleet order');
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
  assert.deepEqual(st.scans[0], [{ w: 'radar', at: 11, n: 6 }]);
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
  const g2 = SB.create({ mode: 'special', again: true, load: 'a' });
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
  assert.deepEqual(a.map((x) => [x.id, x.left, x.lost]), [['shot', Infinity, false], ['air', 1, false], ['cross', 1, false],
    ['twin', 1, false], ['radar', 0, true], ['torpedo', 1, false]]);
  assert.deepEqual(SB.arsenal(st, 1).map((x) => x.left), [Infinity, 1, 1, 1, 2, 1], 'the other player keeps theirs');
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

test('save format: v3 round trip with weapons; a v1 Classic game from before still resumes', () => {
  const st = game({ mode: 'special', salvo: true });
  SB.turn(st, [{ w: 'radar', at: 11 }, { w: 'torpedo', at: 85, dir: 'right' }]);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
  assert.equal(SB.left(back, 0, 'radar'), 1);
  assert.equal(SB.restore({ ...st, used: [{ radar: 3 }, {}] }), null, 'more uses than a weapon has');
  assert.equal(SB.restore({ ...st, used: [{ laser: 1 }, {}] }), null, 'an unknown weapon');
  assert.equal(SB.restore({ ...st, scans: [[{ at: 200, n: 1 }], []] }), null, 'a scan off the sea');
  assert.equal(SB.restore({ ...st, v: 5 }), null, 'an unknown format');
  // Exactly what v1.11.0 before weapons saved mid-battle (og.seabattle.v1).
  const v1 = { v: 1, cfg: { fleet: 'classic', size: 10, touch: false, again: true }, phase: 'battle', turn: 0,
    fleets: [ROWS(), ROWS()], shots: [[0, 1], [50]], winner: null, reason: null,
    last: { p: 1, idx: 50, res: 'miss', ship: null }, draft: [], rec: false };
  const old = SB.restore(JSON.parse(JSON.stringify(v1)));
  assert.ok(old, 'v1 restores');
  assert.equal(old.v, 4);
  assert.deepEqual(old.cfg, { fleet: 'classic', size: 10, touch: false, mode: 'classic', rule: 'again', draw: 'same', salvo: false, again: true, pity: false,
    pool: 1, defenses: false, mines: 0, aa: 0, subWalk: 0 });
  assert.deepEqual(old.shots, [[0, 1], [50]]);
  assert.deepEqual(old.used, [{}, {}]);
  assert.deepEqual(old.last, { p: 1, acts: [{ w: 'shot', at: 50, cells: [50], hits: 0, sunk: [] }] });
  assert.equal(SB.fire(old, 2).res, 'hit', 'and play goes on');
  assert.equal(old.turn, 0, 'its "hit = shoot again" rule kept');
  const v1sunk = SB.restore({ ...v1, last: { p: 0, idx: 81, res: 'sunk', ship: 'destroyer' } });
  assert.deepEqual(v1sunk.last.acts[0].sunk, ['destroyer']);
  assert.equal(SB.restore({ ...v1, cfg: { ...v1.cfg, mode: 'special' } }).cfg.mode, 'classic', 'a v1 save is always Classic');
});

// ---- v1.12.0: two weapons per ship, the draw, one turn rule ----
test('new weapons: squares of Big gun, X bomb, Twin shot, Depth charge, Scout and Sonar, edges included', () => {
  const A = (w, at, dir, at2, cfg) => SB.area(cfg || CLASSIC, w, at, dir, at2);
  assert.deepEqual(A('gun', 55), [55, 56, 65, 66], 'Big gun: a 2 x 2 from the square picked, right and down');
  assert.deepEqual(A('gun', 99), [88, 89, 98, 99], 'bottom-right corner: kept inside the sea, still 4');
  assert.deepEqual(A('gun', 9), [8, 9, 18, 19], 'right edge');
  assert.deepEqual(A('gun', 63, null, null, SMALL), [54, 55, 62, 63], '8 x 8 corner');
  assert.deepEqual(sorted(A('xbomb', 55)), [44, 46, 55, 64, 66], 'X bomb: centre + 4 diagonals');
  assert.deepEqual(sorted(A('xbomb', 0)), [0, 11], 'corner: 2 squares');
  assert.deepEqual(sorted(A('xbomb', 5)), [5, 14, 16], 'top edge: 3 squares');
  assert.deepEqual(A('twin', 3, null, 77), [3, 77], 'Twin shot: the two squares picked');
  assert.equal(A('twin', 3, null, 3), null, 'not the same square twice');
  assert.equal(A('twin', 3), null, 'needs a second square');
  assert.deepEqual(A('depth', 0), [0, 1, 10, 11], 'Depth charge area: 3 x 3, cut at the corner');
  assert.deepEqual(A('scout', 34), [30, 31, 32, 33, 34, 35, 36, 37, 38, 39], 'Scout across: the row');
  assert.deepEqual(A('scout', 34, 'down'), [4, 14, 24, 34, 44, 54, 64, 74, 84, 94], 'Scout down: the column');
  assert.deepEqual(A('sonar', 34), [4, 14, 24, 34, 44, 54, 64, 74, 84, 94], 'Sonar: the column');
  assert.deepEqual(A('sonar', 63, null, null, SMALL), [7, 15, 23, 31, 39, 47, 55, 63]);
});

test('Scout and Sonar: tell only, never fire; counts skip squares already hit', () => {
  const st = game({ mode: 'special', load: 'b' });   // Scout, Big gun, X bomb, Sonar, Depth charge
  assert.deepEqual(SB.armsOf(st, 0).map((w) => w.id), ['shot', 'scout', 'gun', 'xbomb', 'sonar', 'depth']);
  let r = SB.turn(st, [{ w: 'scout', at: 35 }]);    // row 4 (cells 30-39): no ship
  assert.equal(r.acts[0].n, 0, 'Scout row 4: no');
  assert.deepEqual(st.shots[0], [], 'fires at nothing');
  assert.equal(st.turn, 1);
  waste(st);
  assert.equal(SB.checkTurn(st, [{ w: 'scout', at: 5, dir: 'down' }]), 'weapon', 'Scout: 1 use');
  const s2 = game({ mode: 'special', load: 'b' });
  r = SB.turn(s2, [{ w: 'scout', at: 5, dir: 'down' }]);   // column F: no ships in ROWS() past column E... Carrier 0-4 only
  assert.equal(r.acts[0].n, 0);
  const s3 = game({ mode: 'special', load: 'b' });
  r = SB.turn(s3, [{ w: 'scout', at: 2, dir: 'down' }]);   // column C: Carrier 2, Battleship 22, Cruiser 42, Submarine 62
  assert.equal(r.acts[0].n, 1, 'Scout column C: yes');
  assert.deepEqual(s3.scans[0], [{ w: 'scout', at: 2, n: 1, dir: 'down' }]);
  const s4 = game({ mode: 'special', load: 'b' });
  r = SB.turn(s4, [{ w: 'sonar', at: 51 }]);         // column B: 1, 21, 41, 61, 81
  assert.equal(r.acts[0].n, 5, 'Sonar column B: 5 ship squares');
  waste(s4);
  SB.fire(s4, 21); waste(s4);
  r = SB.turn(s4, [{ w: 'sonar', at: 1 }]);
  assert.equal(r.acts[0].n, 4, 'a square already hit is not counted');
  assert.equal(SB.left(s4, 0, 'sonar'), 0, 'Sonar: 2 uses');
  assert.equal(r.again, false);
  const ag = game({ mode: 'special', load: 'b', rule: 'again' });
  SB.turn(ag, [{ w: 'sonar', at: 1 }]);
  assert.equal(ag.turn, 1, 'a Sonar never shoots again');
});

test('Twin shot = two single shots; Big gun and X bomb fire at once', () => {
  const st = game({ mode: 'special' });
  assert.equal(SB.checkTurn(st, [{ w: 'twin', at: 0, at2: 0 }]), 'nothing');
  let r = SB.turn(st, [{ w: 'twin', at: 0, at2: 55 }]);
  assert.deepEqual(r.acts[0].cells, [0, 55]);
  assert.equal(r.acts[0].hits, 1);
  assert.deepEqual(st.shots[0], [0, 55], 'two squares fired at');
  assert.equal(st.turn, 1, 'one action');
  waste(st);
  assert.equal(SB.checkTurn(st, [{ w: 'twin', at: 1, at2: 2 }]), 'weapon', '1 use');
  const t2 = game({ mode: 'special' });
  SB.fire(t2, 0); waste(t2);
  assert.equal(SB.checkTurn(t2, [{ w: 'twin', at: 0, at2: 1 }]), 'nothing', 'both squares must be new');
  const b = game({ mode: 'special', load: 'b' });
  r = SB.turn(b, [{ w: 'gun', at: 21 }]);
  assert.deepEqual(r.acts[0].cells, [21, 22, 31, 32]);
  assert.equal(r.acts[0].hits, 2);
  waste(b);
  r = SB.turn(b, [{ w: 'xbomb', at: 51 }]);
  assert.deepEqual(sorted(r.acts[0].cells), [40, 42, 51, 60, 62]);
  assert.equal(r.acts[0].hits, 4);
});

test('Depth charge: 3 distinct new squares inside its 3 x 3, the same every time for the same game', () => {
  const run = (seed, at, pre) => {
    const st = game({ mode: 'special', load: 'b', seed });
    (pre || []).forEach((i) => { SB.fire(st, i); waste(st); });
    return SB.turn(st, [{ w: 'depth', at }]).acts[0].cells;
  };
  for (let seed = 1; seed <= 200; seed++) {
    const c = run(seed, 55), box = SB.area(CLASSIC, 'depth', 55);
    assert.equal(c.length, 3, 'three squares');
    assert.equal(new Set(c).size, 3, 'distinct');
    assert.ok(c.every((i) => box.includes(i)), 'inside the area');
    assert.deepEqual(run(seed, 55), c, 'deterministic');
  }
  const seen = new Set();
  for (let seed = 1; seed <= 50; seed++) seen.add(run(seed, 55).join());
  assert.ok(seen.size > 20, 'and it varies with the seed (' + seen.size + ')');
  const c = run(9, 0, [0, 1]);
  assert.deepEqual(c, [10, 11], 'corner with 2 squares fired at: only the 2 new ones');
  assert.deepEqual(SB.depthCells(game({ mode: 'special', load: 'b', seed: 9 }), 0, 55, []), run(9, 55), 'depthCells is what turn() fires');
});

test('the weapon draw: from the seed, same for both or each their own; 8 x 8 has no Carrier weapon', () => {
  const ids = (m) => JSON.stringify(m);
  for (let seed = 1; seed <= 100; seed++) {
    const a = SB.create({ mode: 'special', seed }), b = SB.create({ mode: 'special', seed });
    assert.deepEqual(a.load, b.load, 'same seed, same draw');
    assert.equal(ids(a.load[0]), ids(a.load[1]), 'default: the same for both players');
    for (const id of Object.keys(SB.POOL)) assert.ok(SB.POOL[id].includes(a.load[0][id]), 'each ship one of its two');
    const sm = SB.create({ mode: 'special', seed, fleet: 'small' });
    assert.ok(!('carrier' in sm.load[0]) && !SB.armsOf(sm, 0).some((w) => w.id === 'air' || w.id === 'scout'), '8 x 8: no Carrier weapon');
    assert.equal(SB.armsOf(sm, 0).length, 5, '8 x 8: the shot + 4 weapons');
    assert.deepEqual(sm.load[0], (({ carrier, ...rest }) => rest)(a.load[0]), '8 x 8 draws the same as 10 x 10 for its ships');
  }
  let differ = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const o = SB.create({ mode: 'special', seed, draw: 'own' });
    assert.deepEqual(o.load[0], SB.create({ mode: 'special', seed }).load[0], 'Player 1 draws the same either way');
    if (ids(o.load[0]) !== ids(o.load[1])) differ++;
  }
  assert.ok(differ > 85, 'each their own: the players differ in most games (' + differ + ' of 100)');
  const all = new Set();
  for (let seed = 1; seed <= 200; seed++) all.add(ids(SB.create({ mode: 'special', seed }).load[0]));
  assert.equal(all.size, 32, 'all 32 loadouts happen');
  assert.equal(SB.create({ seed: 5 }).load, null, 'Classic: no weapons');
});

test('turn rule: one of Normal, Salvo, Hit = shoot again, Pity; never combined', () => {
  assert.equal(CLASSIC.rule, 'normal');
  for (const rule of SB.RULES) {
    const c = SB.config({ rule });
    assert.deepEqual([c.salvo, c.again, c.pity], [rule === 'salvo', rule === 'again', rule === 'pity'], rule);
  }
  assert.equal(SB.config({ salvo: true, again: true }).rule, 'salvo', 'an old save with both: Salvo');
  assert.equal(SB.config({ again: true }).rule, 'again');
  assert.equal(SB.config({ rule: 'nope', salvo: true }).rule, 'salvo');
  assert.equal(SB.config({ rule: 'pity', salvo: true }).rule, 'pity', 'the rule wins over old flags');
});

test('Pity: a sink on your sea gives exactly one more action next turn, never more than 2', () => {
  const st = game({ rule: 'pity' });
  assert.equal(SB.movesLeft(st), 1);
  SB.fire(st, 80); waste(st);
  let r = SB.fire(st, 81);                          // Player 1 sinks Player 2's Destroyer
  assert.equal(r.res, 'sunk');
  assert.equal(st.turn, 1, 'the turn passes');
  assert.equal(SB.movesLeft(st), 2, 'Player 2 gets 2 actions');
  r = waste(st);
  assert.equal(r.again, true, 'after the first action Player 2 goes again');
  assert.equal(st.turn, 1);
  assert.equal(SB.movesLeft(st), 1);
  r = waste(st);
  assert.equal(r.again, false);
  assert.equal(st.turn, 0, 'then the turn passes');
  assert.equal(SB.movesLeft(st), 1, 'Player 1 lost nothing: 1 action');
  assert.equal(st.last.acts.length, 2, 'the other player hears both actions');
  waste(st);
  assert.equal(SB.movesLeft(st), 1, 'no sink: back to 1');
  // Two ships sunk in one turn: still 2 actions, not 3.
  const two = game({ rule: 'pity', mode: 'special' });
  waste(two);
  SB.fire(two, 80); waste(two); SB.fire(two, 0); waste(two); SB.fire(two, 1); waste(two); SB.fire(two, 2); waste(two); SB.fire(two, 3); waste(two);
  assert.equal(two.turn, 1);
  assert.ok(SB.turn(two, [{ w: 'twin', at: 81, at2: 4 }]), 'Player 2 sinks the Destroyer and the Carrier with one Twin shot');
  assert.equal(SB.sunkShips(two, 0).length, 2);
  assert.equal(two.turn, 0);
  assert.equal(SB.movesLeft(two), 2, 'two ships sunk: still only 2 actions');
  // A sink during your own 2-action turn gives the other player theirs.
  const own = game({ rule: 'pity' });
  own.moves = 2;
  SB.fire(own, 80);
  SB.fire(own, 81);
  assert.equal(own.turn, 1);
  assert.equal(SB.movesLeft(own), 2);
  // Normal and Hit = shoot again never give 2 actions for a sink.
  for (const rule of ['normal', 'again']) {
    const g = game({ rule });
    SB.fire(g, 80); waste(g);
    if (g.turn === 1) waste(g);
    SB.fire(g, 81);
    if (g.turn === 0) waste(g);
    assert.equal(SB.movesLeft(g), 1, rule + ': no Pity');
  }
  // Salvo: the count is ships afloat, Pity plays no part.
  const sv = game({ rule: 'salvo' });
  SB.turn(sv, [80, 81].map((at) => ({ w: 'shot', at })));
  assert.equal(SB.perTurn(sv), 4, 'Player 2 lost the Destroyer: 4 shots (ships afloat), no Pity +1');
  assert.deepEqual(sv.pity, [false, false]);
});

test('save format v3: the draw, Pity and new scans round trip; a v2 Special save resumes with its old weapons', () => {
  const st = game({ mode: 'special', load: 'b', rule: 'pity', seed: 77, draw: 'own' });
  SB.turn(st, [{ w: 'scout', at: 2, dir: 'down' }]);
  SB.turn(st, [{ w: 'sonar', at: 3 }]);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
  assert.equal(SB.restore({ ...st, load: [{ carrier: 'laser' }, st.load[1]] }), null, 'a weapon the ship cannot carry');
  assert.equal(SB.restore({ ...st, seed: 'x' }), null);
  assert.equal(SB.restore({ ...st, used: [{ radar: 1 }, {}] }), null, 'a weapon this player does not have');
  // What v1.11.0 saved in a Special + Salvo + hit-again game (rules set before Salvo forced hit-again off).
  const v2 = { v: 2, cfg: { fleet: 'classic', size: 10, touch: false, again: true, mode: 'special', salvo: true }, phase: 'battle', turn: 0,
    fleets: [ROWS(), ROWS()], shots: [[45, 54, 55, 56, 65], []], used: [{ cross: 1, radar: 1 }, {}], scans: [[{ at: 11, n: 6 }], []],
    winner: null, reason: null, last: { p: 1, acts: [{ w: 'radar', at: 33, cells: [22, 23, 24, 32, 33, 34, 42, 43, 44], hits: 0, sunk: [], n: 2 }] },
    draft: [], rec: false };
  const old = SB.restore(JSON.parse(JSON.stringify(v2)));
  assert.ok(old, 'v2 restores');
  assert.equal(old.cfg.rule, 'salvo', 'Salvo + hit-again: loaded as Salvo');
  assert.deepEqual(SB.armsOf(old, 0).map((w) => w.id), ['shot', 'air', 'cross', 'twin', 'radar', 'torpedo'], 'its v1.11.0 weapons (and the Cruiser\'s Twin shot)');
  assert.equal(SB.left(old, 0, 'radar'), 1);
  assert.equal(SB.left(old, 0, 'cross'), 0);
  assert.deepEqual(old.scans[0], [{ w: 'radar', at: 11, n: 6 }]);
  assert.equal(SB.perTurn(old), 5);
  assert.ok(SB.turn(old, [{ w: 'torpedo', at: 85 }, { w: 'shot', at: 99 }]), 'and play goes on');
  const v2c = SB.restore({ ...v2, cfg: { fleet: 'small', size: 8, touch: true, again: true, mode: 'classic', salvo: false }, fleets: [null, null], phase: 'setup', shots: [[], []], used: [{}, {}], scans: [[], []], last: null });
  assert.deepEqual([v2c.cfg.rule, v2c.cfg.fleet, v2c.cfg.touch, v2c.load], ['again', 'small', true, null], 'a v2 Classic setup with hit-again');
});

// ---- v1.14.0 ship sketches (games/seabattle/sketch.js with the vendored Rough.js) ----
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const roughCtx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'vendor', 'rough.min.js'), 'utf8') + ';this.rough = rough;', roughCtx);
const SK = require('../games/seabattle/sketch.js')(roughCtx.rough);

test('sketch: one drawing per ship type, the same every time, sized len x 1 squares', () => {
  assert.deepEqual(SK.types.sort(), SB.shipsOf(CLASSIC).map((d) => d.id).sort(), 'a sketch for every ship type');
  SB.shipsOf(CLASSIC).forEach((d) => {
    const a = SK.svg(d.id, d.len, false), b = SK.svg(d.id, d.len, true);
    assert.match(a, new RegExp('viewBox="0 0 ' + d.len * 100 + ' 100"'), d.id + ' across: len*100 x 100');
    assert.match(b, new RegExp('viewBox="0 0 100 ' + d.len * 100 + '"'), d.id + ' down: 100 x len*100');
    assert.match(b, /<g transform="matrix\(0 1 -1 0 100 0\)">/, d.id + ' down is the same drawing turned');
    assert.ok(/class="o"/.test(a) && /class="h"/.test(a), d.id + ' has ink outlines and hatching');
    assert.ok(!/#[0-9a-f]{3,6}|rgb\(/i.test(a), d.id + ' has no fixed colour (currentColor only)');
    assert.ok(a.length < 12000, d.id + ' is small (' + a.length + ' chars)');
  });
  const ctx2 = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'vendor', 'rough.min.js'), 'utf8') + ';this.rough = rough;', ctx2);
  const SK2 = require('../games/seabattle/sketch.js')(ctx2.rough);
  assert.equal(SK2.svg('carrier', 5, false), SK.svg('carrier', 5, false), 'a fixed seed: the same drawing in a fresh page');
  assert.equal(SK.svg('nothing', 2, false), '', 'an unknown ship draws nothing');
  assert.equal(require('../games/seabattle/sketch.js')(undefined), null, 'no Rough.js: no sketches (the UI falls back to Simple)');
});

// ---- v1.15.0: attack types, pool v2 (Bomber, Torpedo bomber, Atomic bomb, Dive bomb, Sub strike), defenses ----
// Both fleets are ROWS(). Player 1 attacks Player 2's sea, which holds `defs`.
// Water rows: 1, 3, 5, 7, 9. Row 0: Carrier 0-4, water 5-9.
const M = (at) => ({ t: 'mine', at }), T = (at) => ({ t: 'aa', at });
function dgame(w, defs, o = {}) {
  const mines = defs.filter((d) => d.t === 'mine').length, aa = defs.length - mines;
  const load = { carrier: 'air', battleship: 'cross', cruiser: 'twin', submarine: 'radar', destroyer: 'torpedo', ...w };
  const st = SB.create({ mode: 'special', pool: 2, defenses: true, mines, aa, seed: 1, load: [load, load], ...o });
  assert.ok(SB.setFleet(st, 0, ROWS(), SB.randomDefs(st.cfg, ROWS(), SB.rng(9))));
  assert.ok(SB.setFleet(st, 1, ROWS(), defs), 'defenses accepted');
  return st;
}
const def = (st, at) => st.defs[1].find((d) => d.at === at);
const one = (st, q) => SB.turn(st, [q]).acts[0];

test('attack types: every weapon has one; the Torpedo bomber is Air and Underwater', () => {
  const by = (t) => SB.WEAPONS.filter((w) => SB.isType(w, t)).map((w) => w.id);
  assert.deepEqual(by('air'), ['air', 'scout', 'bomber', 'tbomber', 'atomic', 'dive']);
  assert.deepEqual(by('under'), ['tbomber', 'sub', 'torpedo', 'depth']);
  assert.deepEqual(by('gun'), ['shot', 'cross', 'gun', 'twin', 'xbomb']);
  assert.deepEqual(by('scan'), ['radar', 'sonar']);
  assert.ok(SB.WEAPONS.every((w) => SB.TYPES[w.type]));
});

test('pool v1: the draws and Depth charges of v1.12.0 seeds are unchanged', () => {
  const fx = require('./fixtures/seabattle-pool-v1.json');
  const enc = (m) => Object.keys(m).map((id) => 'ab'[SB.POOLS[1][id].indexOf(m[id])]).join('');
  for (let seed = 1; seed <= 200; seed++) {
    const L = (o) => SB.create({ mode: 'special', seed, ...o }).load.map(enc).join(' ');
    const d = SB.depthCells(SB.create({ mode: 'special', seed }), seed % 2, (seed * 7) % 100, [1, 2, 3].slice(0, seed % 4)).join(',');
    assert.equal([L({}), L({ draw: 'own' }), L({ fleet: 'small', draw: 'own' }), d].join('|'), fx[seed], 'seed ' + seed);
  }
  assert.equal(SB.config({ mode: 'special' }).pool, 1, 'pool v1 unless asked for');
});

test('pool v2: from the seed, 2-5 weapons a ship, the Atomic bomb in about 1 game in 4', () => {
  const seen = {}, N = 4000;
  let atomic = 0;
  for (let seed = 1; seed <= N; seed++) {
    const a = SB.create({ mode: 'special', pool: 2, seed });
    assert.deepEqual(a.load, SB.create({ mode: 'special', pool: 2, seed }).load, 'same seed, same draw');
    for (const id of Object.keys(SB.POOLS[2])) { assert.ok(SB.POOLS[2][id].includes(a.load[0][id])); seen[a.load[0][id]] = 1; }
    if (a.load[0].carrier === 'atomic') atomic++;
  }
  assert.deepEqual(Object.keys(seen).sort(), SB.WEAPONS.filter((w) => w.ship).map((w) => w.id).sort(), 'every weapon is drawn');
  assert.ok(atomic / N > 0.22 && atomic / N < 0.28, 'Atomic bomb ' + (atomic / N));
  assert.ok(Object.values(SB.POOLS[2]).every((l) => l.length >= 2 && l.length <= 5));
  assert.deepEqual(SB.weaponsOf(SB.config({ mode: 'special', pool: 2, fleet: 'small' })).map((w) => w.id),
    ['shot', 'cross', 'gun', 'dive', 'twin', 'xbomb', 'radar', 'sonar', 'sub', 'torpedo', 'depth']);
  const st = SB.create({ mode: 'special', pool: 2, seed: 3 });
  assert.equal(SB.restore(JSON.parse(JSON.stringify(st))).cfg.pool, 2);
});

test('Sub strike: a 1 x 3 spot; each shot runs up or down from the seed and stops at the first object', () => {
  assert.deepEqual(SB.area(CLASSIC, 'sub', 0), [0, 1, 2], 'left edge: kept inside');
  assert.deepEqual(SB.area(CLASSIC, 'sub', 99), [97, 98, 99], 'right edge');
  assert.deepEqual(SB.area(CLASSIC, 'sub', 55), [54, 55, 56]);
  // Directions: the same for the same game and moment, both ways happen across seeds.
  const ways = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const g = dgame({ submarine: 'sub' }, [], { seed });
    assert.deepEqual(SB.subDirs(g, 0, 55, []), SB.subDirs(g, 0, 55, []));
    SB.subDirs(g, 0, 55, []).forEach((d) => ways.add(d));
  }
  assert.deepEqual([...ways].sort(), ['down', 'up']);
  // Row 5 between the Cruiser (row 4) and the Submarine (row 6): every shot hits after one step.
  let st = dgame({ submarine: 'sub' }, []);
  let a = one(st, { w: 'sub', at: 51 });
  assert.equal(a.hits, 3);
  assert.deepEqual(sorted(a.cells), sorted([50, 51, 52, ...a.dirs.map((d, k) => (d === 'up' ? 40 : 60) + k)]));
  // Bottom right: columns 7-9 have no ships, so a shot up runs to the top edge, a shot down ends at once.
  for (let seed = 1; seed <= 30; seed++) {
    st = dgame({ submarine: 'sub' }, [M(38), T(19)], { seed });
    const dirs = SB.subDirs(st, 0, 98, st.shots[0]);
    a = one(st, { w: 'sub', at: 98 });
    assert.deepEqual(a.dirs, dirs, 'directions drawn as subDirs says');
    const want = [];
    dirs.forEach((d, k) => {
      const c = 7 + k;
      if (d === 'down') { want.push(90 + c); return; }
      for (let r = 9; r >= 0; r--) {
        const i = r * 10 + c;
        if (i === 38) break;           // the mine stops it before the square
        want.push(i);
        if (i === 19) break;           // the turret is fired at and destroyed
      }
    });
    assert.deepEqual(sorted(a.cells), sorted(want), 'seed ' + seed);
    assert.equal(def(st, 38).end, dirs[1] === 'up' ? 'stop' : null, 'the mine is used up only when reached');
    assert.equal(def(st, 19).end, dirs[2] === 'up' ? 'shot' : null);
    assert.equal(a.hits, 0);
  }
  // A shot that meets a square already fired at runs on past it.
  st = dgame({ submarine: 'sub' }, []);
  st.shots[0].push(50, 40);
  a = one(st, { w: 'sub', at: 51 });
  assert.ok(!a.cells.includes(50) && !a.cells.includes(40));
  if (a.dirs[0] === 'up') assert.ok(a.cells.includes(30) && a.cells.includes(20), 'on past 40 to the Battleship at 20');
});

test('v1.20.0 Sub strike: each shot walks at most 4 squares (start included); older games and saves run to the edge', () => {
  assert.equal(SB.SUB_WALK, 4);
  assert.equal(SB.config({}).subWalk, 0, 'off unless asked for (old saves have no subWalk)');
  assert.equal(SB.config({ subWalk: 4 }).subWalk, 4);
  assert.equal(SB.config({ subWalk: 7 }).subWalk, 0, 'only the one shipped cap');
  assert.deepEqual(SB.column(SB.config({ subWalk: 4 }), 98, 'up'), [98, 88, 78, 68]);
  assert.deepEqual(SB.column(SB.config({}), 98, 'up'), [98, 88, 78, 68, 58, 48, 38, 28, 18, 8]);
  assert.deepEqual(SB.column(SB.config({ subWalk: 4 }), 18, 'up'), [18, 8], 'the edge still stops it first');
  // Reach for the preview: the 3 columns, 3 squares above and below the spot.
  assert.deepEqual(SB.subReach(SB.config({ subWalk: 4 }), 55).filter((i) => i % 10 === 5), [25, 35, 45, 55, 65, 75, 85]);
  // Bottom right (columns 7-9 empty): a shot up stops after 4 squares; a square already fired at still counts as walked.
  for (let seed = 1; seed <= 30; seed++) {
    const st = dgame({ submarine: 'sub' }, [], { seed, subWalk: 4 });
    st.shots[0].push(87);
    const a = one(st, { w: 'sub', at: 98 }), want = [];
    a.dirs.forEach((d, k) => {
      const c = 7 + k;
      if (d === 'down') { want.push(90 + c); return; }
      for (let r = 9; r >= 6; r--) if (r * 10 + c !== 87) want.push(r * 10 + c);
    });
    assert.deepEqual(sorted(a.cells), sorted(want), 'seed ' + seed);
    // Saved and read back, the game keeps the cap.
    const back = SB.restore(JSON.parse(JSON.stringify(st)));
    assert.equal(back.cfg.subWalk, 4);
  }
  // A v1.19.2 save (no subWalk in its cfg) resumes and keeps the run to the edge.
  const old = dgame({ submarine: 'sub' }, [], { seed: 3 });
  const saved = JSON.parse(JSON.stringify(old));
  delete saved.cfg.subWalk;
  const back = SB.restore(saved);
  assert.ok(back, 'old save resumes');
  assert.equal(back.cfg.subWalk, 0);
  const a = one(back, { w: 'sub', at: 98 });
  a.dirs.forEach((d, k) => { if (d === 'up') assert.ok(a.cells.includes(7 + k), 'runs to the top edge'); });
});

test('Sub strike: a sea mine in its 1 x 3 spot stops it all; a mine on a path stops that shot only', () => {
  let st = dgame({ submarine: 'sub' }, [M(97)]);
  let a = one(st, { w: 'sub', at: 98 });
  assert.deepEqual([a.cells, a.hits, a.nul], [[], 0, true]);
  assert.deepEqual(a.defs, [{ t: 'mine', at: 97, how: 'null' }]);
  assert.equal(def(st, 97).end, 'null');
  assert.equal(SB.left(st, 0, 'sub'), 0, 'the use is spent');
  assert.ok(!st.shots[0].includes(97), 'a used-up mine\'s square is not fired at');
  assert.deepEqual(SB.shownDefs(st, 0).map((d) => d.at), [97], 'shown to the attacker');
  assert.equal(st.turn, 1);
});

test('Bomber: 3 distinct new squares inside its 2 x 3 (3 x 2 down), the same for the same game', () => {
  assert.deepEqual(SB.area(CLASSIC, 'bomber', 55), [54, 55, 56, 64, 65, 66], 'the pick top centre');
  assert.deepEqual(SB.area(CLASSIC, 'bomber', 0), [0, 1, 2, 10, 11, 12], 'corner: kept inside');
  assert.deepEqual(SB.area(CLASSIC, 'bomber', 99), [87, 88, 89, 97, 98, 99]);
  assert.deepEqual(SB.area(CLASSIC, 'bomber', 55, 'down'), [45, 46, 55, 56, 65, 66]);
  assert.deepEqual(SB.area(CLASSIC, 'bomber', 99, 'down'), [78, 79, 88, 89, 98, 99]);
  const got = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    const st = dgame({ carrier: 'bomber' }, [], { seed });
    const want = SB.bomberCells(st, 0, 55, 'across', st.shots[0]);
    const a = one(st, { w: 'bomber', at: 55, dir: 'across' });
    assert.deepEqual(sorted(a.cells), want);
    assert.equal(new Set(a.cells).size, 3);
    assert.ok(a.cells.every((i) => SB.area(CLASSIC, 'bomber', 55).includes(i)));
    got.add(want.join());
  }
  assert.ok(got.size > 10, 'varies by seed');
  const st = dgame({ carrier: 'bomber' }, []);
  st.shots[0].push(54, 55, 56, 64);
  assert.deepEqual(sorted(one(st, { w: 'bomber', at: 55 }).cells), [65, 66], 'fewer than 3 new: all of them');
});

test('Dive bomb: a miss next to a ship square not hit yet hits it instead (up, right, down, left)', () => {
  let st = dgame({ battleship: 'dive' }, []);
  let a = one(st, { w: 'dive', at: 10 });
  assert.deepEqual([a.cells, a.hits, a.to], [[0], 1, 0], 'up to the Carrier');
  st = dgame({ battleship: 'dive' }, []);
  a = one(st, { w: 'dive', at: 31 });
  assert.deepEqual(a.cells, [21], 'up first (21) before down (41)');
  st = dgame({ battleship: 'dive' }, []);
  st.shots[0].push(21);
  assert.deepEqual(one(st, { w: 'dive', at: 31 }).cells, [41], 'up already hit: down');
  st = dgame({ battleship: 'dive' }, []);
  assert.deepEqual(one(st, { w: 'dive', at: 5 }).cells, [4], 'left on the same row');
  st = dgame({ battleship: 'dive' }, []);
  a = one(st, { w: 'dive', at: 77 });
  assert.deepEqual([a.cells, a.hits, a.to], [[77], 0, undefined], 'no ship next to it: a plain miss');
  st = dgame({ battleship: 'dive' }, []);
  assert.deepEqual(one(st, { w: 'dive', at: 41 }).cells, [41], 'on a ship: a plain hit');
  st = dgame({ battleship: 'dive' }, [M(10)]);
  a = one(st, { w: 'dive', at: 10 });
  assert.deepEqual([a.cells, def(st, 10).end], [[10], 'shot'], 'on a defense: destroys it, no move');
});

test('Torpedo bomber: runs as a Torpedo; an AA turret on its row stops it first, else a mine on its path', () => {
  let st = dgame({ carrier: 'tbomber' }, []);
  assert.deepEqual(one(st, { w: 'tbomber', at: 5, dir: 'right' }).cells, [9, 8, 7, 6, 5, 4], 'stops at the Carrier');
  st = dgame({ carrier: 'tbomber' }, [M(15), T(9)]);
  let a = one(st, { w: 'tbomber', at: 12, dir: 'left' });
  assert.deepEqual([a.cells, a.nul, a.defs], [[], true, [{ t: 'aa', at: 9, how: 'null' }]], 'the turret (rows 1-2) shoots it down');
  assert.equal(def(st, 15).end, null, 'the mine never sees it');
  waste(st);
  a = one(st, { w: 'torpedo', at: 12, dir: 'left' });
  assert.deepEqual([a.cells, a.defs], [[10, 11, 12, 13, 14], [{ t: 'mine', at: 15, how: 'stop' }]], 'a Torpedo on the same row stops at the mine');
  st = dgame({ carrier: 'tbomber' }, [M(15), T(90)]);
  a = one(st, { w: 'tbomber', at: 12, dir: 'left' });
  assert.deepEqual([a.cells, def(st, 15).end, def(st, 90).end], [[10, 11, 12, 13, 14], 'stop', null], 'no turret on row 1: the mine stops it');
});

test('Atomic bomb: every square of its 3 x 3; an AA turret guarding any of its rows stops it', () => {
  assert.deepEqual(SB.area(CLASSIC, 'atomic', 0), [0, 1, 10, 11]);
  let st = dgame({ carrier: 'atomic' }, [T(70)]);
  let a = one(st, { w: 'atomic', at: 45 });
  assert.deepEqual([sorted(a.cells), a.hits], [[34, 35, 36, 44, 45, 46, 54, 55, 56], 0], 'rows 3-5, the turret guards 7-8');
  st = dgame({ carrier: 'atomic' }, [T(50)]);
  a = one(st, { w: 'atomic', at: 45 });
  assert.deepEqual([a.cells, a.nul, def(st, 50).end], [[], true, 'null'], 'row 5 of 3-5 is guarded (5-6): stopped');
});

test('AA turret: the first Air attack touching its 2 rows fires at nothing; then it is used up', () => {
  let st = dgame({ carrier: 'air', battleship: 'dive' }, [T(30)]);
  assert.deepEqual(SB.guards(CLASSIC, 30), [3, 4]);
  assert.deepEqual(SB.guards(CLASSIC, 95), [9], 'last row: its own only');
  assert.equal(SB.guardCells(CLASSIC, 30).length, 20);
  let a = one(st, { w: 'air', at: 65, dir: 'down' });
  assert.ok(!a.nul && a.cells.length === 3 && def(st, 30).end === null, 'rows 5-7: not guarded');
  waste(st);
  a = one(st, { w: 'dive', at: 41 });
  assert.deepEqual([a.cells, a.nul, a.defs], [[], true, [{ t: 'aa', at: 30, how: 'null' }]], 'row 4: shot down');
  assert.equal(st.turn, 1, 'no hit, so no more shots');
  assert.deepEqual(SB.shownDefs(st, 0), [{ t: 'aa', at: 30, end: 'null', by: 'dive' }]);
  // Scout counts as Air; down a column it crosses every row.
  st = dgame({ carrier: 'scout' }, [T(90)]);
  a = one(st, { w: 'scout', at: 7, dir: 'down' });
  assert.deepEqual([a.nul, st.scans[0]], [true, []], 'no answer, no scan');
  st = dgame({ carrier: 'scout' }, [T(90)]);
  a = one(st, { w: 'scout', at: 70, dir: 'across' });
  assert.ok(!a.nul && st.scans[0].length === 1);
  // Two turrets: the first in the list that guards the rows is used, the other stays.
  st = dgame({ carrier: 'air' }, [T(50), T(59)]);
  one(st, { w: 'air', at: 55 });
  assert.deepEqual([def(st, 50).end, def(st, 59).end], ['null', null]);
  // Gun and Underwater attacks pass a turret's rows.
  st = dgame({}, [T(30)]);
  assert.equal(one(st, { w: 'cross', at: 41 }).cells.length, 5);
  assert.equal(def(st, 30).end, null);
});

test('sea mine: stops each Underwater weapon once; then it is used up', () => {
  let st = dgame({}, [M(7)]);
  let a = one(st, { w: 'torpedo', at: 5, dir: 'right' });
  assert.deepEqual([a.cells, a.defs], [[9, 8], [{ t: 'mine', at: 7, how: 'stop' }]], 'stopped before the mine');
  waste(st);
  st.used[0].torpedo = 0;
  assert.deepEqual(one(st, { w: 'torpedo', at: 5, dir: 'right' }).cells, [7, 6, 5, 4], 'a used-up mine stops nothing');
  st = dgame({ destroyer: 'depth' }, [M(16)]);
  a = one(st, { w: 'depth', at: 15 });
  assert.deepEqual([a.cells, a.nul, def(st, 16).end], [[], true, 'null'], 'in the Depth charge\'s 3 x 3');
  st = dgame({ destroyer: 'depth' }, [M(36)]);
  assert.equal(one(st, { w: 'depth', at: 15 }).cells.length, 3, 'outside it: fires as usual');
  st = dgame({}, [M(16)]);
  assert.equal(one(st, { w: 'cross', at: 15 }).cells.length, 5, 'Gun attacks are not stopped');
  assert.equal(def(st, 16).end, 'shot', 'and destroy it');
});

test('a shot or Gun attack on a defense destroys it (a miss); scans ignore defenses', () => {
  let st = dgame({}, [M(15), T(30)]);
  const r = SB.fire(st, 15);
  assert.equal(r.res, 'miss');
  assert.deepEqual(def(st, 15), { t: 'mine', at: 15, end: 'shot', by: 'shot' });
  assert.equal(SB.seen(st, 0, 15), 'miss');
  waste(st);
  assert.deepEqual(one(st, { w: 'twin', at: 30, at2: 31 }).defs, [{ t: 'aa', at: 30, how: 'shot' }]);
  waste(st);
  assert.ok(!one(st, { w: 'air', at: 35 }).nul, 'a destroyed turret stops nothing');
  // Radar counts ship squares only, sees no defense and spends none.
  st = dgame({}, [M(10), T(11)]);
  const a = one(st, { w: 'radar', at: 11 });
  assert.equal(a.n, 6);
  assert.ok(st.defs[1].every((d) => d.end === null) && !a.defs);
});

test('defenses: placing, counts, random, rules off by default', () => {
  const c = SB.config({ mode: 'special', defenses: true });
  assert.deepEqual([c.mines, c.aa], [2, 1], '10 x 10 defaults');
  const s = SB.config({ mode: 'special', defenses: true, fleet: 'small' });
  assert.deepEqual([s.mines, s.aa], [1, 1], '8 x 8 defaults');
  assert.deepEqual([SB.config({ mode: 'special', defenses: true, mines: 0, aa: 2 }).mines, SB.config({ mode: 'special', defenses: true, mines: 9, aa: 7 }).aa], [0, 1]);
  assert.deepEqual([SB.config({ mode: 'special' }).defenses, SB.config({ defenses: true }).defenses, SB.config({ defenses: true }).mines], [false, false, 0], 'Special only');
  const f = ROWS(), cfg = SB.config({ mode: 'special', defenses: true, mines: 2, aa: 1 });
  assert.equal(SB.checkDef(cfg, f, [], M(0)), 'ship');
  assert.equal(SB.checkDef(cfg, f, [M(10)], M(10)), 'taken');
  assert.equal(SB.checkDef(cfg, f, [], M(100)), 'bounds');
  assert.ok(SB.validDefs([M(10), M(11), T(12)], f, cfg), 'next to each other and to ships is fine');
  assert.ok(!SB.validDefs([M(10), T(12)], f, cfg), 'one mine short');
  assert.ok(!SB.validDefs([M(10), M(10), T(12)], f, cfg));
  const st = SB.create({ mode: 'special', pool: 2, defenses: true });
  assert.ok(!SB.setFleet(st, 0, f, [M(10)]), 'wrong count refused');
  assert.ok(!SB.setFleet(st, 0, f, [M(0), M(10), T(12)]), 'on a ship refused');
  assert.ok(!SB.setFleet(SB.create({ mode: 'special' }), 0, f, [M(10)]), 'defenses without the rule refused');
  for (const fl of ['classic', 'small']) for (let seed = 1; seed <= 200; seed++) {
    const g = SB.config({ mode: 'special', defenses: true, fleet: fl, mines: 3, aa: 2 }), ships = SB.random(g, SB.rng(seed));
    assert.ok(SB.validDefs(SB.randomDefs(g, ships, SB.rng(seed)), ships, g));
  }
});

test('defenses: no extra shots from a stopped attack; Salvo goes on after one', () => {
  let st = dgame({ carrier: 'air' }, [T(39)], { rule: 'again' });
  const r = SB.turn(st, [{ w: 'air', at: 45 }]);
  assert.deepEqual([r.acts[0].nul, r.again, st.turn], [true, false, 1]);
  st = dgame({ carrier: 'air' }, [T(39)], { rule: 'salvo' });
  const s = SB.turn(st, [{ w: 'air', at: 45 }, { w: 'shot', at: 41 }]);
  assert.deepEqual([s.acts[0].nul, s.acts[1].hits], [true, 1]);
});

test('save format v4: defenses round trip; a v3 save loads with pool v1 and Defenses off', () => {
  const st = dgame({ submarine: 'sub', carrier: 'tbomber' }, [M(97), M(15), T(9)], { rule: 'pity' });
  one(st, { w: 'sub', at: 98 });
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
  assert.equal(back.v, 4);
  assert.equal(SB.restore({ ...st, defs: [st.defs[0], [M(0), M(15), T(9)]] }), null, 'a defense on a ship');
  assert.equal(SB.restore({ ...st, defs: [st.defs[0], [M(15), T(9)]] }), null, 'a defense missing');
  assert.equal(SB.restore({ ...st, defs: [st.defs[0], [{ ...M(97), end: 'boom' }, M(15), T(9)]] }), null);
  // What v1.12.0 saved (format v3): no pool, no defenses.
  const v3 = JSON.parse(JSON.stringify(game({ mode: 'special', load: 'b', seed: 12 })));
  v3.v = 3; delete v3.defs; ['pool', 'defenses', 'mines', 'aa'].forEach((k) => delete v3.cfg[k]);
  const old = SB.restore(v3);
  assert.ok(old, 'v3 restores');
  assert.deepEqual([old.cfg.pool, old.cfg.defenses, old.defs], [1, false, [[], []]]);
  assert.deepEqual(old.load, v3.load);
  assert.deepEqual(SB.restore({ ...v3, defs: [[M(10)], []] }).defs, [[], []], 'v3: any defenses are ignored');
});

test('sketch: the defense marks (sea mine, AA turret) are drawn the same way, the same every time', () => {
  for (const t of ['mine', 'aa']) {
    const a = SK.def(t, 'dic');
    assert.match(a, /^<svg class="skd dic" viewBox="0 0 100 100"/);
    assert.ok(/class="o"/.test(a) && /class="h"/.test(a) && !/#[0-9a-f]{3,6}|rgb\(/i.test(a), t + ': ink outline + hatching, currentColor only');
    assert.equal(SK.def(t, 'dic'), a);
  }
  assert.equal(SK.def('laser'), '');
});

// ---- v1.16.1: Random defenses with sense (guard mines on a ship's left, one decoy, turrets on ship rows) ----
// Brute-force helpers, independent of the code under test.
function grid(ships, n) {
  const g = new Array(n * n).fill(-1);
  ships.forEach((s, k) => { for (let j = 0; j < s.len; j++) g[(s.r + (s.v ? j : 0)) * n + s.c + (s.v ? 0 : j)] = k; });
  return g;
}
// The ship (index) a mine at i guards from its left: within 3 squares to its right in the same row, water between.
function guardOf(g, n, i) {
  const r = Math.floor(i / n), c = i % n;
  for (let cc = c + 1; cc < n && cc <= c + 3; cc++) if (g[r * n + cc] >= 0) return g[r * n + cc];
  return -1;
}
function nearAny(g, n, i) {
  const r = Math.floor(i / n), c = i % n;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && cc >= 0 && rr < n && cc < n && g[rr * n + cc] >= 0) return true;
  }
  return false;
}
// The plain random placement from v1.15.0, to compare with.
function plainDefs(cfg, ships, rand) {
  const out = [], want = [];
  for (let k = 0; k < cfg.mines; k++) want.push('mine');
  for (let k = 0; k < cfg.aa; k++) want.push('aa');
  want.forEach((t) => {
    const free = [];
    for (let i = 0; i < cfg.size * cfg.size; i++) if (!SB.checkDef(cfg, ships, out, { t, at: i })) free.push(i);
    out.push({ t, at: free[Math.floor(rand() * free.length)] });
  });
  return out;
}
const shipRowsGuarded = (g, n, defs) => {
  const rows = new Set();
  defs.filter((d) => d.t === 'aa').forEach((d) => SB.guards({ size: n }, d.at).forEach((r) => rows.add(r)));
  let a = 0; rows.forEach((r) => { for (let c = 0; c < n; c++) if (g[r * n + c] >= 0) a++; });
  return a;
};

test('Random defenses: guard mines sit 1-3 squares left of a ship, in line, on different ships; one decoy with 3 mines', () => {
  for (const [fl, mines, aa] of [['classic', 2, 1], ['classic', 3, 2], ['classic', 1, 0], ['small', 1, 1], ['small', 3, 1]]) {
    const cfg = SB.config({ mode: 'special', defenses: true, fleet: fl, mines, aa }), n = cfg.size;
    let guards = 0, left = 0, decoys = 0, spread = 0, spreadable = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const ships = SB.random(cfg, SB.rng(seed)), defs = SB.randomDefs(cfg, ships, SB.rng(seed + 5000)), g = grid(ships, n);
      assert.ok(SB.validDefs(defs, ships, cfg), fl + ' seed ' + seed + ': legal');
      assert.deepEqual(SB.randomDefs(cfg, ships, SB.rng(seed + 5000)), defs, 'same rand, same defenses');
      const m = defs.filter((d) => d.t === 'mine'), gm = mines >= 3 ? m.slice(0, mines - 1) : m;
      guards += gm.length;
      const by = gm.map((d) => guardOf(g, n, d.at));
      left += by.filter((k) => k >= 0).length;
      if (by.length > 1) { spreadable++; if (new Set(by).size === by.length) spread++; }
      if (mines >= 3) {
        const d = m[mines - 1];
        if (guardOf(g, n, d.at) < 0 && !nearAny(g, n, d.at)) decoys++;
      }
    }
    assert.ok(left / guards >= 0.97, fl + ' ' + mines + ': guard mines on a ship\'s left ' + left + '/' + guards);
    if (spreadable) assert.ok(spread / spreadable >= 0.95, fl + ': guards on different ships ' + spread + '/' + spreadable);
    if (mines >= 3) assert.ok(decoys >= 990, fl + ': a decoy in open water ' + decoys + '/1000');
  }
});

test('Random defenses: never right, above or below a ship; a ship at column A is skipped', () => {
  const cfg = SB.config({ mode: 'special', defenses: true, mines: 2, aa: 1 }), n = cfg.size;
  // A horizontal ship at D1 (r 0, c 3): its left lane is A1-C1 only.
  const one = [ship('carrier', 5, 0, 3), ship('battleship', 4, 9, 0), ship('cruiser', 3, 4, 0), ship('submarine', 3, 6, 0), ship('destroyer', 2, 8, 0)];
  for (let seed = 1; seed <= 200; seed++) {
    const defs = SB.randomDefs(cfg, one, SB.rng(seed)), m = defs.filter((d) => d.t === 'mine');
    assert.ok(m.some((d) => [0, 1, 2].includes(d.at)), 'one mine left of the Carrier: ' + m.map((d) => d.at));
    // Nothing right of a ship's end in its row, nor in the squares straight above/below its ends.
    m.forEach((d) => assert.ok(![8, 9, 13, 14, 15, 16, 17].includes(d.at), 'not right of / below the Carrier: ' + d.at));
  }
  // A vertical ship at column C, rows 3-5: lane is A-B in rows 3-5 (6 squares).
  const v = [ship('carrier', 5, 0, 5), ship('battleship', 4, 9, 5), ship('cruiser', 3, 3, 2, true), ship('submarine', 3, 5, 8, true), ship('destroyer', 2, 7, 0)];
  const lane = [30, 31, 40, 41, 50, 51];
  for (let seed = 1; seed <= 200; seed++) {
    const m = SB.randomDefs(SB.config({ mode: 'special', defenses: true, mines: 1, aa: 0 }), v, SB.rng(seed));
    const g = grid(v, n), k = guardOf(g, n, m[0].at);
    assert.ok(k >= 0, 'the mine guards a ship from its left');
    if (k === 2) assert.ok(lane.includes(m[0].at), 'Cruiser lane: ' + m[0].at);
  }
  // All ships at column A: no left spot, so the mines go on any empty water (still legal).
  for (let seed = 1; seed <= 50; seed++) {
    const defs = SB.randomDefs(cfg, ROWS(), SB.rng(seed));
    assert.ok(SB.validDefs(defs, ROWS(), cfg));
  }
});

test('Random defenses: turrets guard more ship squares than plain random', () => {
  for (const [fl, aa] of [['classic', 1], ['classic', 2], ['small', 1]]) {
    const cfg = SB.config({ mode: 'special', defenses: true, fleet: fl, mines: 2, aa }), n = cfg.size;
    let smart = 0, plain = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const ships = SB.random(cfg, SB.rng(seed)), g = grid(ships, n);
      smart += shipRowsGuarded(g, n, SB.randomDefs(cfg, ships, SB.rng(seed + 9)));
      plain += shipRowsGuarded(g, n, plainDefs(cfg, ships, SB.rng(seed + 9)));
    }
    assert.ok(smart > plain * 1.3, fl + ' ' + aa + ' AA: ship squares guarded ' + smart / 1000 + ' vs plain ' + plain / 1000);
  }
});

// ---- v1.215.0: 5 x 5 Classic (fleet 'tiny') ----
test('5 x 5 Classic: 3 ships (3, 2, 2) on 5 x 5; always Classic, Normal turns, no touching', () => {
  const T = SB.config({ fleet: 'tiny' });
  assert.equal(T.size, 5);
  assert.deepEqual(SB.shipsOf(T).map((d) => [d.id, d.len]), [['cruiser', 3], ['submarine', 2], ['destroyer', 2]]);
  // Whatever else is asked for, the 5 x 5 game stays the true classic.
  const asked = SB.config({ fleet: 'tiny', mode: 'special', rule: 'salvo', touch: true, defenses: true, mines: 3, aa: 2, draw: 'own' });
  assert.equal(asked.mode, 'classic');
  assert.equal(asked.rule, 'normal');
  assert.equal(asked.salvo || asked.again || asked.pity, false);
  assert.equal(asked.touch, false);
  assert.equal(asked.defenses, false);
  assert.equal(asked.mines + asked.aa, 0);
});

test('5 x 5 Classic: random placement always fits and is legal (2000 seeds)', () => {
  const T = SB.config({ fleet: 'tiny' });
  for (let seed = 1; seed <= 2000; seed++) {
    const f = SB.random(T, SB.rng(seed));
    assert.ok(SB.validFleet(f, T), 'seed ' + seed);
    assert.ok(bruteValid(f, T), 'brute seed ' + seed);
  }
});

test('5 x 5 Classic: no weapons or defenses offered; only the single shot', () => {
  const st = SB.create({ fleet: 'tiny', mode: 'special', defenses: true, seed: 7 });
  assert.equal(st.load, null);
  assert.deepEqual(SB.weaponsOf(st.cfg).map((w) => w.id), ['shot']);
  assert.deepEqual(SB.armsOf(st, 0).map((w) => w.id), ['shot']);
  assert.deepEqual(SB.armsOf(st, 1).map((w) => w.id), ['shot']);
  SB.setFleet(st, 0, SB.random(st.cfg, SB.rng(1))); SB.setFleet(st, 1, SB.random(st.cfg, SB.rng(2)));
  assert.equal(st.phase, 'battle');
  assert.equal(SB.left(st, 0, 'radar'), 0);
  assert.equal(SB.turn(st, [{ w: 'radar', at: 6 }]), null, 'a weapon is refused');
  assert.equal(SB.turn(st, [{ w: 'air', at: 6, dir: 'across' }]), null);
});

test('5 x 5 Classic: one shot a turn (a hit passes too); the last ship sunk wins; save round trip', () => {
  const T = { fleet: 'tiny' };
  const F = () => [ship('cruiser', 3, 0, 0), ship('submarine', 2, 2, 0), ship('destroyer', 2, 4, 0)];
  const st = SB.create(T);
  SB.setFleet(st, 0, F()); SB.setFleet(st, 1, F());
  const targets = F().flatMap((s) => SB.cells(s, 5));   // 7 cells
  const waste = [...Array(25).keys()].filter((i) => !targets.includes(i));
  let r;
  targets.forEach((t, k) => {
    assert.equal(st.turn, 0);
    r = SB.fire(st, t);
    if (k < targets.length - 1) {
      assert.equal(st.turn, 1, 'a hit does not shoot again');
      SB.fire(st, waste[k]);
    }
  });
  assert.equal(r.res, 'sunk');
  assert.equal(r.win, true);
  assert.equal(st.phase, 'over');
  assert.equal(st.winner, 0);
  assert.equal(SB.sunkShips(st, 1).length, 3);
  assert.equal(SB.accuracy(st, 0), 100);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.equal(back.cfg.fleet, 'tiny');
  assert.equal(back.cfg.size, 5);
  assert.equal(back.winner, 0);
  assert.equal(SB.name(24, 5), 'E5');
});
