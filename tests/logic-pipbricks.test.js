// Pip Bricks rules (games/pipbricks/logic/engine.js, data/levels.js) and the human-like bot (tools/pipbricks-bot.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipbricks/logic/engine.js');
const L = require('../games/pipbricks/data/levels.js');
const B = require('../tools/pipbricks-bot.js');

const free = (s, x, y, vx, vy) => { s.balls = [{ x, y, vx, vy, r: E.BALL_R, held: false, off: 0 }]; s.launched = true; return s.balls[0]; };
const only = (s, bricks) => { s.bricks = bricks; return s; };
const brick = (x, y, hp, kind) => ({ x, y, w: 28, h: 15, hp: kind === 's' ? 0 : hp, max: kind === 's' ? 0 : hp, kind: kind || 'n', c: 0, row: 0 });

test('levels: 30, each row 10 cells of . 1 2 3 G S, each level has bricks to break', () => {
  assert.equal(L.length, 30);
  L.forEach((lv, i) => {
    lv.forEach((r) => assert.match(r, /^[.123GS]{10}$/, 'level ' + (i + 1) + ' row ' + r));
    const s = E.newGame('levels', i + 1, 1, L);
    assert.ok(E.left(s) >= 20, 'level ' + (i + 1));
  });
  // level 1-3 have no steel and no tough blocks
  for (let n = 1; n <= 3; n++) assert.ok(L[n - 1].join('').replace(/[.1G]/g, '') === '', 'level ' + n);
});

test('a new level: ball on the bat, straight up on level 1, 3 lives; tune rises with the level', () => {
  const s = E.newGame('levels', 1, 5, L);
  assert.equal(s.lives, 3); assert.equal(s.balls.length, 1); assert.ok(s.balls[0].held); assert.equal(s.balls[0].off, 0);
  E.step(s, 1 / 60, { launch: true });
  assert.ok(!s.balls[0].held && Math.abs(s.balls[0].vx) < 1e-9 && s.balls[0].vy < 0, 'launched straight up');
  const a = E.tune(1), z = E.tune(30);
  assert.ok(a.speed < z.speed && a.bat > z.bat);
});

test('circle vs box: the normal points out of the side it touched', () => {
  assert.deepEqual(E.touch(10, 0, 5, 0, 3, 20, 10).ny, -1);          // above
  assert.equal(E.touch(-3, 8, 5, 0, 3, 20, 10).nx, -1);               // left
  assert.equal(E.touch(10, 40, 5, 0, 3, 20, 10), null);               // far below
});

test('ball hits a brick from below: it bounces down, the brick breaks, 10 points', () => {
  const s = only(E.newGame('levels', 1, 5, L), [brick(150, 100, 1)]);
  const b = free(s, 164, 130, 0, -240);
  for (let i = 0; i < 30 && s.bricks.length; i++) E.step(s, 1 / 60, {});
  assert.equal(s.bricks.length, 0);
  assert.equal(s.score, 10 + 50 * 3, '10 a block + 50 a life left'); assert.equal(s.broken, 1);
  assert.ok(b.vy > 0, 'now falling');
  assert.ok(s.won, 'level clear when no breakable brick is left');
  assert.equal(E.stars(s), 3);
});

test('a 3-hit brick needs 3 hits and scores 30; steel never breaks and does not count', () => {
  const s = only(E.newGame('levels', 1, 5, L), [brick(150, 100, 3), brick(10, 10, 0, 's')]);
  assert.equal(E.left(s), 1);
  for (let k = 0; k < 3; k++) {
    free(s, 164, 130, 0, -240);
    for (let i = 0; i < 20; i++) E.step(s, 1 / 60, {});
  }
  assert.equal(s.bricks.filter((b) => b.kind === 'n').length, 0);
  assert.equal(s.score, 30 + 150);
  assert.equal(s.bricks.length, 1, 'steel stays');
  assert.ok(s.won);
});

test('the bat: centre sends it up, the edge out at 60 degrees, never flatter than 22 degrees off a wall', () => {
  const b = { x: 100, y: 0, vx: 0, vy: 0 };
  E.batBounce(b, 100, 70, 200); assert.ok(Math.abs(b.vx) < 1e-9 && b.vy < 0);
  E.batBounce(b, 65, 70, 200); assert.ok(Math.abs(Math.atan2(b.vx, -b.vy) - Math.PI / 3) < 1e-9);
  const f = { vx: 200, vy: -5 }; E.fixAngle(f, 200);
  assert.ok(Math.abs(Math.atan2(-f.vy, f.vx)) >= 22 * Math.PI / 180 - 1e-9 && Math.abs(Math.hypot(f.vx, f.vy) - 200) < 1e-9);
});

test('ball bounces off the bat and comes back up; speed rises a little, up to the cap', () => {
  const s = only(E.newGame('levels', 1, 5, L), [brick(10, 10, 1)]);
  s.pad.x = 160;
  const b = free(s, 160, E.PAD_Y - 30, 0, 200);
  const sp0 = s.speed;
  for (let i = 0; i < 20; i++) E.step(s, 1 / 60, { x: 160 });
  assert.ok(b.vy < 0, 'up again'); assert.ok(s.speed > sp0 && s.speed <= s.cap);
  assert.equal(s.lives, 3);
});

test('a lost ball costs a life and puts a new ball on the bat; 3 lost = over', () => {
  const s = E.newGame('levels', 1, 5, L);
  s.pad.x = 30;
  free(s, 300, 470, 0, 300); for (let i = 0; i < 5; i++) E.step(s, 1 / 30, { x: 30 });
  assert.equal(s.lives, 2); assert.ok(s.balls[0].held); assert.equal(s.lost, 1);
  for (let k = 0; k < 2; k++) { free(s, 300, 470, 0, 300); for (let i = 0; i < 5; i++) E.step(s, 1 / 30, { x: 30 }); }
  assert.equal(s.lives, 0); assert.ok(s.over && !s.won);
  assert.equal(E.stars(s), 0);
});

test('stars: one life lost = 2, two = 1', () => {
  const s = only(E.newGame('levels', 1, 5, L), [brick(150, 100, 1)]);
  s.lost = 1; free(s, 164, 130, 0, -240);
  for (let i = 0; i < 20; i++) E.step(s, 1 / 60, {});
  assert.ok(s.won); assert.equal(E.stars(s), 2);
  s.lost = 2; assert.equal(E.stars(s), 1);
});

test('power-ups: wide, triple, slow, catch, fire, life', () => {
  const s = E.newGame('levels', 5, 5, L);
  const w = s.pad.w;
  E.applyPower(s, 'wide'); assert.equal(s.pad.w, Math.round(w * 1.5));
  for (let i = 0; i < 16 * 60; i++) E.step(s, 1 / 60, {});
  assert.equal(s.pad.w, w, 'wide ends');
  free(s, 160, 200, 50, -200);
  E.applyPower(s, 'multi'); assert.equal(s.balls.length, 3);
  E.applyPower(s, 'slow'); assert.ok(Math.abs(Math.hypot(s.balls[0].vx, s.balls[0].vy) - s.speed * 0.68) < 1e-6);
  s.lives = 4; E.applyPower(s, 'life'); E.applyPower(s, 'life'); assert.equal(s.lives, E.MAX_LIVES);
  // catch: the ball sticks to the bat, then launch sends it off
  const c = only(E.newGame('levels', 1, 5, L), [brick(10, 10, 1)]);
  E.applyPower(c, 'catch'); c.pad.x = 160;
  free(c, 165, E.PAD_Y - 20, 0, 200);
  for (let i = 0; i < 10; i++) E.step(c, 1 / 60, { x: 160 });
  assert.ok(c.balls[0].held, 'caught');
  E.step(c, 1 / 60, { x: 160, launch: true }); assert.ok(!c.balls[0].held && c.balls[0].vy < 0);
  // fire: goes through a 3-hit brick and breaks it in one pass
  const f = only(E.newGame('levels', 1, 5, L), [brick(150, 100, 3), brick(10, 10, 1)]);
  E.applyPower(f, 'fire');
  const fb = free(f, 164, 130, 0, -240);
  for (let i = 0; i < 12; i++) E.step(f, 1 / 60, {});
  assert.equal(f.bricks.length, 1); assert.ok(fb.vy < 0, 'still going up: no bounce');
});

test('a gift brick always drops a power-up; catching it applies it', () => {
  const s = only(E.newGame('levels', 1, 5, L), [Object.assign(brick(150, 300, 1), { kind: 'g' }), brick(10, 10, 1)]);
  free(s, 164, 330, 0, -240);
  for (let i = 0; i < 6; i++) E.step(s, 1 / 60, {});
  assert.equal(s.drops.length, 1);
  const k = s.drops[0].k;
  s.balls = [{ x: 20, y: 200, vx: 0, vy: -100, r: E.BALL_R, held: false, off: 0 }];
  for (let i = 0; i < 120 && s.drops.length; i++) E.step(s, 1 / 60, { x: s.drops.length ? s.drops[0].x : 160 });
  assert.equal(s.drops.length, 0);
  assert.ok(s.fx.some((f) => f.type === 'power' && f.k === k) || k === 'life', 'caught ' + k);
});

test('Rising: rows slide down while the ball is in play; a brick at the red line ends the run', () => {
  const s = E.newGame('rise', 0, 9);
  const rows = s.rise.rows, y0 = E.lowest(s);
  for (let i = 0; i < 120; i++) E.step(s, 1 / 60, {});   // ball held: no rows
  assert.equal(s.rise.rows, rows);
  E.step(s, 1 / 60, { launch: true });
  s.rise.next = 0.01;
  E.step(s, 1 / 60, {});
  assert.equal(s.rise.rows, rows + 1); assert.ok(E.lowest(s) > y0);
  while (E.lowest(s) < E.DANGER_Y) E.riseRow(s, true);
  s.balls[0].y = 300; s.balls[0].vy = -100;
  E.step(s, 1 / 60, {});
  assert.ok(s.over && !s.won);
});

test('same seed, same input: the same game; saves round-trip as JSON', () => {
  const run = () => { const s = E.newGame('levels', 8, 77, L); B.play(s, 0.5, 3, 40); return s; };
  const a = run(), b = run();
  assert.equal(a.score, b.score); assert.equal(a.t, b.t); assert.equal(a.bricks.length, b.bricks.length);
  const back = E.load(JSON.parse(JSON.stringify(E.save(a))));
  assert.equal(back.score, a.score); assert.deepEqual(back.fx, []);
  assert.equal(E.load({ v: 2 }), null);
});

test('human-like bot: early levels are easy, the last ones are not', () => {
  const rate = (n, N) => { let w = 0; for (let i = 0; i < N; i++) if (B.play(E.newGame('levels', n, 1000 + i * 7, L), 0.5, 31 + i * 13, 400).won) w++; return w / N; };
  assert.ok(rate(1, 6) >= 0.8, 'level 1');
  assert.ok(rate(30, 6) <= 0.8, 'level 30');
});
