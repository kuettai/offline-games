// Pip Suds rules: hex cells, snap, pop, drop, ceiling, Endless rows, win / lose, saves, levels, bot.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../games/pipsuds/logic/game.js');
const G = P.Grid, S = P.Shot;

// A grid from strings: '.' empty, digits colours; row 0 first.
function grid(lines, par) {
  const g = G.make(par || 0);
  lines.forEach((l, r) => { G.ensure(g, r); for (let c = 0; c < l.length; c++) g.rows[r][c] = l[c] === '.' ? -1 : +l[c]; });
  return g;
}
function state(lines, cur, next) {
  const st = P.start({ level: 1 });
  st.g = grid(lines); st.cur = cur; st.next = next == null ? cur : next; st.left = st.k = 5;
  return st;
}

test('grid: widths, shift and centres', () => {
  const g = G.make(0);
  assert.equal(G.width(g, 0), 8); assert.equal(G.width(g, 1), 7);
  assert.equal(G.cx(g, 0, 0), 1); assert.equal(G.cx(g, 1, 0), 2); assert.equal(G.cx(g, 0, 7), 15);
  assert.ok(Math.abs(G.cy(g, 1) - (1 + Math.sqrt(3))) < 1e-9);
  g.drop = 2;
  assert.ok(Math.abs(G.cy(g, 0) - (1 + 2 * Math.sqrt(3))) < 1e-9, 'the ceiling moves every row down');
});

test('grid: neighbours on plain and shifted rows', () => {
  const g = G.make(0);
  G.ensure(g, 3);
  const key = (a) => a.map((p) => p.join(',')).sort().join(' ');
  assert.equal(key(G.neighbours(g, 2, 3)), key([[2, 2], [2, 4], [1, 2], [1, 3], [3, 2], [3, 3]]));
  assert.equal(key(G.neighbours(g, 1, 3)), key([[1, 2], [1, 4], [0, 3], [0, 4], [2, 3], [2, 4]]));
  assert.equal(G.neighbours(g, 0, 0).length, 2, 'corner: right and below-right only');
  // every neighbour pair is 2 apart (touching)
  for (const [r, c] of [[2, 3], [1, 3], [1, 0], [2, 7]]) for (const [rr, cc] of G.neighbours(g, r, c)) {
    assert.ok(Math.abs(Math.hypot(G.cx(g, r, c) - G.cx(g, rr, cc), G.cy(g, r) - G.cy(g, rr)) - 2) < 1e-9);
  }
});

test('shot: straight up sticks under the bubble above, snapped to a joined cell', () => {
  const g = grid(['00000000', '1111111']);
  const t = S.trace(g, 90);
  assert.equal(t.bounces, 0);
  assert.equal(t.r, 2);
  assert.ok([3, 4].includes(t.c), 'below the middle');
  assert.ok(G.neighbours(g, t.r, t.c).some((n) => G.get(g, n[0], n[1]) >= 0), 'joined to a bubble');
});

test('shot: an empty board sticks to the sponge bar in row 0', () => {
  const g = G.make(0);
  const t = S.trace(g, 90);
  assert.equal(t.r, 0); assert.ok([3, 4].includes(t.c));
});

test('shot: a low angle bounces off the wall and the path mirrors', () => {
  const g = grid(['00000000']);
  const t = S.trace(g, 20);
  assert.ok(t.bounces >= 1);
  assert.equal(t.path[1][0], G.FIELD - 1, 'first bounce on the right wall');
  const m = S.trace(g, 160);
  assert.equal(m.path[1][0], 1, 'mirror angle bounces on the left wall');
  assert.equal(m.c, G.width(g, m.r) - 1 - t.c, 'and sticks in the mirror cell');
  assert.equal(S.clamp(0), S.MIN); assert.equal(S.clamp(200), S.MAX);
  const gd = S.guide(g, 20, 0.4);
  assert.equal(gd.pts.length, 3, 'aim line: to the bounce and a stub');
});

test('shot: angleTo points at a cell', () => {
  const g = grid(['00000000']);
  const d = S.angleTo(G.cx(g, 0, 6), G.cy(g, 1));
  const t = S.trace(g, d);
  assert.equal(t.r, 1);
});

test('pop: 3 of a colour pop, 2 do not', () => {
  const st = state(['22000000', '1111111'], 2);
  // a 2 under the two 2s: aim at row 1 col 0 is taken; place directly
  const g = st.g;
  assert.equal(G.group(g, 0, 0).length, 2);
  G.set(g, 1, 0, 2);
  assert.equal(G.group(g, 0, 0).length, 3);
  const st2 = state(['00000000', '1111111'], 1);
  const ev = P.shoot(st2, 90);
  assert.equal(ev.popped.length, 8, 'the shot joins the 7 ones: 8 pop');
  assert.equal(ev.gain, 8 * P.POP);
  assert.equal(st2.left, 5, 'a pop keeps the counter');
  const st3 = state(['00000000', '1111111'], 2);
  const ev3 = P.shoot(st3, 90);
  assert.equal(ev3.popped.length, 0);
  assert.equal(st3.left, 4, 'a miss takes one off');
});

test('drop: bubbles hanging from a popped group fall and score', () => {
  // row 0: 1s across, row 1: a 3 under; row 2: a 3 under that; pop the 1s -> the 3s drop.
  const g = grid(['.11.....', '.3.....', '..3.....']);
  assert.equal(G.floating(g).length, 0);
  g.rows[0][1] = -1; g.rows[0][2] = -1;
  const f = G.floating(g);
  assert.equal(f.length, 2);
  const st = state(['11......', '22.....', '2.......'], 1);
  // shoot a 1 under the top-left 1s? Use a direct place via trace to the left area instead:
  G.set(st.g, 0, 2, 1);
  const grp = G.group(st.g, 0, 0);
  assert.equal(grp.length, 3);
  grp.forEach((p) => { st.g.rows[p[0]][p[1]] = -1; });
  assert.equal(G.floating(st.g).length, 3, 'the three 2s hang from nothing');
});

test('drop: a shot pops and drops, big drop bonus', () => {
  // Two 1s at the top hold five 2s; a 1 straight up joins them: 3 ones pop, the 2s drop.
  const st = state(['...11...', '..2.2..', '..2..2..', '.2.....'], 1);
  const ev = P.shoot(st, 90);
  assert.deepEqual([ev.r, ev.c], [1, 3]);
  assert.equal(ev.popped.length, 3);
  assert.equal(ev.dropped.length, 5);
  assert.ok(ev.big);
  assert.equal(ev.gain, 3 * P.POP + 5 * P.DROP + P.BIG + P.CLEAR);
  assert.equal(st.over, 'win');
});

test('ceiling: k misses bring the sponge bar down one row; too low loses', () => {
  const st = state(['00000000', '1111111', '00000000', '1111111', '00000000', '1111111', '00000000', '1111111', '00000000', '1111111'], 2);
  st.k = st.left = 2;
  let ev = P.shoot(st, 60); assert.equal(ev.ceil, null);
  ev = P.shoot(st, 120);
  assert.equal(ev.ceil, 'drop'); assert.equal(st.g.drop, 1); assert.equal(st.left, 2);
  let n = 0;
  while (!st.over && n++ < 20) { st.cur = 2; P.shoot(st, 90 + (n % 2 ? 30 : -30)); }
  assert.equal(st.over, 'lose');
  assert.ok(G.lowest(st.g) + st.g.drop >= G.LIMIT);
  assert.equal(P.shoot(st, 90), null, 'no shot after the end');
});

test('win: clear the board, clear bonus and stars', () => {
  const st = state(['11......'], 1);
  const ev = P.shoot(st, S.angleTo(G.cx(st.g, 0, 2), G.cy(st.g, 0)));
  assert.equal(ev.over, 'win');
  assert.equal(st.over, 'win');
  assert.equal(P.stars(st), 3);
  assert.ok(st.score >= P.CLEAR);
});

test('hand: swap, and colours come from the board', () => {
  const st = P.start({ level: 6, hand: 5 });
  const a = st.cur, b = st.next;
  P.swap(st);
  assert.equal(st.cur, b); assert.equal(st.next, a);
  for (let i = 0; i < 30 && !st.over; i++) {
    P.shoot(st, 40 + (i * 37) % 100);
    if (st.over) break;
    const on = G.colours(st.g);
    assert.ok(on.includes(st.cur) && on.includes(st.next), 'hand colours are on the board');
  }
});

test('levels: 30, each fills its rows, no floating bubbles, same board each time', () => {
  assert.equal(P.levelCount(), 30);
  for (let n = 1; n <= 30; n++) {
    const a = P.start({ level: n }), b = P.start({ level: n });
    assert.deepEqual(a.g, b.g, 'level ' + n + ' is fixed');
    assert.equal(G.floating(a.g).length, 0);
    assert.ok(G.count(a.g) > 10);
    assert.ok(G.colours(a.g).length <= P.level(n).cols);
    assert.ok(!G.over(a.g));
  }
  assert.equal(P.band(1).id, 'rinse'); assert.equal(P.band(30).id, 'soak');
});

test('endless: a row pushes in on top, old rows keep their places', () => {
  const st = P.start({ mode: 'endless', hand: 3 });
  const before = G.clone(st.g);
  const x0 = G.cx(st.g, 0, 0);
  st.k = st.left = 1; st.cur = 9; // a colour not on the board: never pops
  const ev = P.shoot(st, 30);
  assert.equal(ev.ceil, 'row');
  assert.equal(st.g.rows.length >= before.rows.length + 1, true);
  assert.equal(G.cx(st.g, 1, 0), x0, 'old row 0 is now row 1 at the same x');
  assert.equal(st.g.rows[1][0], before.rows[0][0]);
});

test('save: a JSON copy goes on with the same bubbles', () => {
  const a = P.start({ level: 9, hand: 77 });
  P.shoot(a, 70);
  const b = JSON.parse(JSON.stringify(a));
  const ea = P.shoot(a, 100), eb = P.shoot(b, 100);
  assert.deepEqual([ea.r, ea.c, a.cur, a.next], [eb.r, eb.c, b.cur, b.next]);
});

test('bot: the first level is easy for a casual player', () => {
  const sim = require('../tools/pipsuds-sim.js');
  let win = 0;
  for (let i = 0; i < 10; i++) if (sim.play(P.start({ level: 1, hand: 500 + i }), { rs: 9 + i }).over === 'win') win++;
  assert.ok(win >= 9, 'won ' + win + ' of 10');
});
