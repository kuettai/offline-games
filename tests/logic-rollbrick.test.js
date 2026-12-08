// Roll Brick logic: tipping, falls, the hole, fragile tiles, switches and bridges, the solver
// (against a plain search), the 60 stored levels (each solved in its par, ideas one at a time),
// the Daily, stars, save/load, menu + precache + size.
// Run: node --test tests/logic-rollbrick.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const R = require('../games/rollbrick/rollbrick.js');

const lvOf = (rows, start, extra) => Object.assign({ rows, start, par: 0, idea: 'plain' }, extra || {});
const pose = (b) => b.x + ',' + b.y + ',' + b.o;

test('rollbrick: tipping, every pose and direction, and back again', () => {
  const S = { x: 5, y: 5, o: 'S' };
  assert.equal(pose(R.tip(S, 'R')), '6,5,H');
  assert.equal(pose(R.tip(S, 'L')), '3,5,H');
  assert.equal(pose(R.tip(S, 'D')), '5,6,V');
  assert.equal(pose(R.tip(S, 'U')), '5,3,V');
  const H = { x: 5, y: 5, o: 'H' };
  assert.equal(pose(R.tip(H, 'R')), '7,5,S');
  assert.equal(pose(R.tip(H, 'L')), '4,5,S');
  assert.equal(pose(R.tip(H, 'U')), '5,4,H');
  assert.equal(pose(R.tip(H, 'D')), '5,6,H');
  const V = { x: 5, y: 5, o: 'V' };
  assert.equal(pose(R.tip(V, 'D')), '5,7,S');
  assert.equal(pose(R.tip(V, 'U')), '5,4,S');
  assert.equal(pose(R.tip(V, 'L')), '4,5,V');
  assert.equal(pose(R.tip(V, 'R')), '6,5,V');
  const back = { U: 'D', D: 'U', L: 'R', R: 'L' };
  for (const b of [S, H, V]) for (const d of 'UDLR') assert.equal(pose(R.tip(R.tip(b, d), back[d])), pose(b), 'tip and tip back: ' + b.o + d);
  assert.deepEqual(R.cells(H), [[5, 5], [6, 5]]);
  assert.deepEqual(R.cells(V), [[5, 5], [5, 6]]);
});

test('rollbrick: falls off an edge, finishes only standing on the hole', () => {
  const lv = lvOf(['###.', '##G#'], [0, 0]);
  const g = R.grid(lv), s = R.startState(lv);
  assert.equal(R.move(g, s, 'U').fell, true, 'off the top');
  assert.equal(R.move(g, s, 'L').fell, true, 'off the left');
  const r = R.move(g, s, 'R');
  assert.ok(!r.fell && pose(r.b) === '1,0,H');
  const r2 = R.move(g, { b: r.b, mask: 0 }, 'R');
  assert.ok(r2.fell && r2.why === 'edge', 'standing on the gap at (3,0)');
  // Lying over the hole does not finish; standing on it does.
  assert.equal(R.play(lv, 'D').fell, true, 'lying down the board needs (0,1) and (0,2)');
  const lv2 = lvOf(['#G', '##', '##'], [0, 2]);
  assert.equal(R.play(lv2, 'U').won, false, 'lying across (0,0)-(0,1) is not a finish');
  const lv4 = lvOf(['G', '#', '#', '#'], [0, 3]);
  const w4 = R.play(lv4, 'U');
  assert.ok(!w4.won && pose(w4.state.b) === '0,1,V');
  const w5 = R.play(lv4, 'UU');
  assert.ok(w5.won && w5.n === 2 && pose(w5.state.b) === '0,0,S');
  assert.equal(R.solve(lv4).par, 2);
  assert.equal(R.solve(lv4).path, 'UU');
});

test('rollbrick: fragile tiles break only under a standing brick', () => {
  const lv = lvOf(['#F##'], [0, 0]);
  const g = R.grid(lv), s = R.startState(lv);
  const r = R.move(g, s, 'R');
  assert.ok(!r.fell && pose(r.b) === '1,0,H', 'lying on it is fine');
  const lv2 = lvOf(['##F#'], [0, 0]);
  const r2 = R.play(lv2, 'R');
  assert.ok(!r2.fell, 'lying');
  const r3 = R.play(lv2, 'RR');
  assert.ok(!r3.fell && pose(r3.state.b) === '3,0,S');
  const lv3 = lvOf(['###F'], [0, 0]);
  const r4 = R.play(lv3, 'RR');
  assert.ok(r4.fell && r4.why === 'fragile' && r4.at === 1, 'standing on F breaks it');
  assert.equal(R.solve(lvOf(['#F#G'], [0, 0])).par, 2, 'lying across a cracked tile is fine');
  // The only way to the hole stands on a cracked tile first.
  assert.equal(R.solve(lvOf(['#', 'F', '#', 'G'], [0, 0])).par, 2);
  const blocked = lvOf(['#', '#', '#', 'F', '#', '#', 'G'], [0, 0]);
  assert.equal(R.solve(blocked), null, 'DD stands on F, so the brick cannot get to the hole');
  assert.equal(R.solve(blocked, { noFragile: true }).par, 4, 'as plain floor: DDDD');
});

test('rollbrick: switches open and close bridges; cross switches need a standing brick', () => {
  // Round switch at (1,0) pressed by a lying brick opens bridge 1 at (3,0).
  const lv = lvOf(['#a#1#'], [0, 0]);
  const g = R.grid(lv), s = R.startState(lv);
  const r = R.move(g, s, 'R');
  assert.ok(!r.fell && r.mask === 1 && r.toggled.length === 1 && r.toggled[0] === 0, 'opened');
  const back = R.move(g, { b: r.b, mask: r.mask }, 'L');
  assert.ok(!back.fell && back.mask === 1 && back.toggled.length === 0, 'leaving the switch leaves the bridge open');
  const closed = R.move(g, { b: { x: 1, y: 0, o: 'H' }, mask: 0 }, 'R');
  assert.ok(closed.fell && closed.why === 'edge', 'standing on the closed bridge');
  const open = R.move(g, { b: { x: 1, y: 0, o: 'H' }, mask: 1 }, 'R');
  assert.ok(!open.fell && pose(open.b) === '3,0,S');
  // Each press toggles: press twice, closed again.
  const lvT = lvOf(['##a#'], [0, 0]);
  assert.equal(R.play(lvT, 'R').state.mask, 1);
  assert.equal(R.play(lvT, 'RR').state.mask, 1, 'stood up off it: still open');
  assert.equal(R.play(lvT, 'RRL').state.mask, 0, 'back on it: pressed again, closed');
  // Cross switch: lying does nothing, standing presses.
  const lvA = lvOf(['#A##', '####'], [3, 0]);
  const gA = R.grid(lvA);
  const lie = R.move(gA, R.startState(lvA), 'L');
  assert.ok(!lie.fell && lie.mask === 0 && pose(lie.b) === '1,0,H', 'lying on A: nothing');
  const stand = R.move(gA, { b: { x: 1, y: 1, o: 'V' }, mask: 0 }, 'U');
  assert.ok(!stand.fell && stand.mask === 1 && pose(stand.b) === '1,0,S', 'standing on A: pressed');
  // A bridge that closes under the brick drops it.
  const lvD = lvOf(['a1#'], [0, 0]);
  const gD = R.grid(lvD);
  const drop = R.move(gD, { b: { x: 2, y: 0, o: 'S' }, mask: 1 }, 'L');
  assert.ok(drop.fell, 'lying on a and 1: a closes 1 under it');
  assert.equal(drop.why, 'bridge');
  // Group 2 has its own bit.
  const lv2 = lvOf(['#b#2#'], [0, 0]);
  assert.equal(R.move(R.grid(lv2), R.startState(lv2), 'R').mask, 2);
});

// A plain search for the shortest number of moves (string states, no tricks).
function slowPar(lv) {
  const g = R.grid(lv), s0 = R.startState(lv);
  const k = (s) => pose(s.b) + '/' + s.mask;
  const seen = new Set([k(s0)]);
  let front = [s0];
  for (let d = 1; d < 200 && front.length; d++) {
    const next = [];
    for (const s of front) for (const m of 'UDLR') {
      const r = R.move(g, s, m);
      if (r.fell) continue;
      if (r.won) return d;
      const ns = { b: r.b, mask: r.mask };
      if (!seen.has(k(ns))) { seen.add(k(ns)); next.push(ns); }
    }
    front = next;
  }
  return -1;
}

test('rollbrick: the solver agrees with a plain search on 200 random boards', () => {
  const rnd = R.mulberry32(42);
  let solved = 0;
  for (let i = 0; i < 200; i++) {
    const w = 4 + Math.floor(rnd() * 4), h = 3 + Math.floor(rnd() * 3), chars = '###...Fa1A';
    const rows = [];
    for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) r += chars[Math.floor(rnd() * chars.length)]; rows.push(r); }
    const sx = Math.floor(rnd() * w), sy = Math.floor(rnd() * h);
    let gx, gy;
    do { gx = Math.floor(rnd() * w); gy = Math.floor(rnd() * h); } while (gx === sx && gy === sy);
    rows[sy] = rows[sy].slice(0, sx) + '#' + rows[sy].slice(sx + 1);
    rows[gy] = rows[gy].slice(0, gx) + 'G' + rows[gy].slice(gx + 1);
    const lv = lvOf(rows, [sx, sy]);
    const r = R.solve(lv), p = slowPar(lv);
    assert.equal(r ? r.par : -1, p, rows.join('/'));
    if (r) {
      solved++;
      const pl = R.play(lv, r.path);
      assert.ok(pl.won && pl.n === r.par, 'its path wins in par: ' + rows.join('/'));
    }
  }
  assert.ok(solved > 20, 'enough solvable boards to mean something: ' + solved);
});

test('rollbrick: 60 stored levels, each solved in its par, one new idea at a time', () => {
  assert.equal(R.COUNT, 60);
  assert.equal(R.level(0), null);
  assert.equal(R.level(61), null);
  const ideas = R.LEVELS.map((l) => l.idea);
  const want = R.PLAN.flatMap((b) => Array(b.n).fill(b.idea));
  assert.deepEqual(ideas, want, 'bands in order: ' + R.PLAN.map((b) => b.idea).join(', '));
  const seen = new Set();
  for (const lv of R.LEVELS) {
    const w = lv.rows[0].length;
    assert.ok(lv.rows.every((r) => r.length === w), 'level ' + lv.num + ' rows the same width');
    assert.ok(w <= 10 && lv.rows.length <= 8, 'level ' + lv.num + ' fits a phone: ' + w + ' x ' + lv.rows.length);
    const flat = lv.rows.join('');
    assert.equal((flat.match(/G/g) || []).length, 1, 'one hole');
    assert.ok(/^[.#GFaAbB12]+$/.test(flat));
    assert.equal(R.at(R.grid(lv), lv.start[0], lv.start[1]), '#', 'starts on plain floor');
    const r = R.solve(lv);
    assert.ok(r, 'level ' + lv.num + ' solvable');
    assert.equal(r.par, lv.par, 'level ' + lv.num + ' par');
    assert.equal(slowPar(lv), lv.par, 'level ' + lv.num + ' par by a plain search');
    const pl = R.play(lv, r.path);
    assert.ok(pl.won && pl.n === lv.par);
    // The idea is really in it.
    const has = (re) => re.test(flat);
    if (lv.idea === 'plain') assert.ok(!has(/[FaAbB12]/), 'plain floor only');
    if (lv.idea === 'fragile') {
      assert.ok(has(/F/) && !has(/[aAbB12]/));
      assert.ok(R.solve(lv, { noFragile: true }).par < lv.par, 'level ' + lv.num + ': the cracked tiles make it longer');
    }
    if (lv.idea === 'soft') assert.ok(has(/a/) && has(/1/) && !has(/[FAbB2]/));
    if (lv.idea === 'heavy') assert.ok(has(/A/) && has(/1/) && !has(/[FabB2]/));
    if (lv.idea === 'two') assert.ok(has(/[aA]/) && has(/[bB]/) && has(/1/) && has(/2/) && !has(/F/));
    if (lv.idea === 'all') assert.ok(has(/F/) && has(/[aA]/) && has(/[bB]/));
    if (/[12]/.test(flat)) {
      // The switches matter: with the bridges always closed there is no way.
      const noBridge = Object.assign({}, lv, { rows: lv.rows.map((x) => x.replace(/[aAbB]/g, '#')) });
      assert.equal(R.solve(noBridge), null, 'level ' + lv.num + ' needs its switches');
    }
    assert.ok(!seen.has(flat), 'no repeats');
    seen.add(flat);
  }
  // Harder as they go: each band's last level has a higher par than the first, and par grows overall.
  for (let b = 0; b < 6; b++) assert.ok(R.level(b * 10 + 10).par > R.level(b * 10 + 1).par);
  assert.ok(R.level(60).par >= 30 && R.level(1).par <= 8);
  // Each band's first level says what is new.
  assert.ok(R.newIdea(R.level(11)).includes('cracked'));
  assert.ok(R.newIdea(R.level(21)).includes('round switch'));
  assert.ok(R.newIdea(R.level(31)).includes('cross switch'));
  assert.equal(R.newIdea(R.level(12)), '');
});

test('rollbrick: the stored file is what the tool writes (same seeds, same levels)', () => {
  const txt = fs.readFileSync(path.join(__dirname, '..', 'games', 'rollbrick', 'rollbrick-levels.js'), 'utf8');
  assert.ok(txt.includes("'" + R.encode(R.level(1)) + "'"));
  // Spot check: the generator is deterministic.
  const a = R.make(12345, { w: 8, h: 6, idea: 'two', iters: 400 }), b = R.make(12345, { w: 8, h: 6, idea: 'two', iters: 400 });
  assert.deepEqual(a, b);
});

test('rollbrick: Daily from the date, solvable, quick to make', () => {
  const a = R.daily('2026-12-08'), b = R.daily('2026-12-08'), c = R.daily('2026-12-09');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.rows, c.rows);
  assert.equal(a.day, '2026-12-08');
  assert.equal(R.dayKey(new Date(2026, 0, 5)), '2026-01-05');
  const ideas = new Set();
  const t0 = Date.now();
  for (let d = 1; d <= 60; d++) {
    const key = '2027-' + String(Math.ceil(d / 28)).padStart(2, '0') + '-' + String((d - 1) % 28 + 1).padStart(2, '0');
    const lv = R.daily(key);
    const r = R.solve(lv);
    assert.ok(r && r.par === lv.par && lv.par >= 12, key + ' par ' + lv.par);
    assert.ok(lv.rows[0].length <= 10 && lv.rows.length <= 8);
    ideas.add(lv.idea);
  }
  assert.ok(ideas.size >= 5, 'the Daily mixes ideas: ' + [...ideas]);
  assert.ok((Date.now() - t0) / 60 < 300, 'about ' + Math.round((Date.now() - t0) / 60) + ' ms a Daily');
});

test('rollbrick: stars by moves', () => {
  assert.equal(R.stars(10, 10), 3);
  assert.equal(R.stars(9, 10), 3);
  assert.equal(R.stars(15, 10), 2);
  assert.equal(R.stars(16, 10), 1);
  assert.equal(R.stars(8, 7), 2, 'par 7: up to 11 is 2 stars');
  assert.equal(R.stars(12, 7), 1);
});

test('rollbrick: save and load', () => {
  const sv = R.blankSave();
  assert.equal(R.unlocked(sv), 1);
  const l1 = R.level(1);
  assert.equal(R.clear(sv, l1, l1.par + 1), 2);
  assert.equal(R.clear(sv, l1, l1.par), 3);
  assert.equal(R.clear(sv, l1, l1.par + 30), 1);
  assert.equal(sv.best[1], 3, 'best stars kept');
  assert.equal(sv.moves[1], l1.par, 'fewest moves kept');
  assert.equal(R.unlocked(sv), 2);
  const day = R.daily('2026-12-08');
  R.clear(sv, day, day.par);
  assert.equal(sv.days['2026-12-08'], 3);
  const l2 = R.level(2), half = R.solve(l2).path.slice(0, 3);
  sv.cur = { lv: 2, path: half, t: 4200, falls: 1 };
  const back = R.readSave(JSON.stringify(sv));
  assert.deepEqual(back.best, { 1: 3 });
  assert.deepEqual(back.moves, { 1: l1.par });
  assert.deepEqual(back.days, { '2026-12-08': 3 });
  assert.deepEqual(back.cur, { lv: 2, day: undefined, path: half, t: 4200, falls: 1 });
  // Bad saves: dropped, never thrown.
  assert.deepEqual(R.readSave('not json'), R.blankSave());
  assert.deepEqual(R.readSave(JSON.stringify({ v: 2, best: { 1: 3 } })), R.blankSave());
  const bad = R.readSave(JSON.stringify({ v: 1, best: { 1: 9, 70: 3, 2: 2 }, moves: { 1: -4 }, days: { x: 3 }, cur: { lv: 5, path: 'R' } }));
  assert.deepEqual(bad.best, { 2: 2 });
  assert.deepEqual(bad.moves, {});
  assert.deepEqual(bad.days, {});
  assert.equal(bad.cur, null, 'level 5 is locked');
  const fall = R.readSave(JSON.stringify({ v: 1, best: {}, cur: { lv: 1, path: 'UUUUUU' } }));
  assert.equal(fall.cur, null, 'a path that falls is dropped');
  const junk = R.readSave(JSON.stringify({ v: 1, best: {}, cur: { lv: 1, path: 'RX' } }));
  assert.equal(junk.cur, null);
  const dcur = R.readSave(JSON.stringify({ v: 1, best: {}, cur: { lv: 'daily', day: '2026-12-08', path: 'R', t: 5 } }));
  assert.equal(dcur.cur.lv, 'daily');
});

test('rollbrick: in the menu, Stats and the offline list, small, no outside addresses', () => {
  const ROOT = path.join(__dirname, '..');
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'rollbrick');
  assert.ok(g && g.group === 'quick' && g.daily);
  const mem = { 'og.rollbrick.v1': JSON.stringify({ v: 1, best: {}, cur: { lv: 4, path: 'RRD', t: 3 } }) };
  assert.deepEqual(g.open((k) => (k in mem ? JSON.parse(mem[k]) : null)), { code: 'Level 4', time: '3 moves' });
  assert.deepEqual(g.open(() => ({ v: 1, cur: { lv: 'daily', path: 'R' } })), { code: 'Daily', time: '1 move' });
  assert.equal(g.open(() => ({ v: 1, cur: { lv: 4, path: '' } })), null, 'nothing played: no Continue');
  assert.equal(g.open(() => null), null);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const dir = path.join(ROOT, 'games', 'rollbrick');
  for (const f of ['', 'index.html', 'rollbrick.css', 'rollbrick-levels.js', 'rollbrick.js', 'rollbrick-ui.js']) assert.ok(sw.includes(`'./games/rollbrick/${f}'`), 'precached: ' + f);
  const stats = fs.readFileSync(path.join(ROOT, 'js', 'stats.js'), 'utf8');
  assert.ok(stats.includes("id: 'rollbrick'"));
  let size = 0;
  for (const f of fs.readdirSync(dir)) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    size += Buffer.byteLength(txt);
    if (f !== 'README.md') assert.ok(!/https?:\/\//.test(txt), f + ' has no outside address');
  }
  assert.ok(size < 150 * 1024, 'size ' + size);
});
