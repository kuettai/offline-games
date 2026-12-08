// Tack Wheel logic: collision, the 100 levels (fixed, all clearable), seeding, Daily, stars, save/load.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const T = require('../games/tackwheel/tackwheel.js');

// A simple player: waits until the landing spot is clear by 1.5 gaps, then fires. Returns the try.
function bot(lv, limit = 120) {
  const st = T.create(lv);
  let t = 0, last = -1;
  const dt = 1 / 240;
  while (!st.over && t < limit) {
    const turn = T.angleAt(lv, t + T.FLIGHT), a = T.landAt(turn);
    if (t - last > 0.15 && st.pins.every((p) => T.gap(a, p.a) >= T.MIN_GAP * 1.5)) { T.stick(st, turn); last = t; }
    t += dt;
  }
  return { st, t };
}

test('tackwheel: angles and gaps', () => {
  assert.equal(T.norm(-Math.PI / 2), Math.PI * 1.5);
  assert.ok(Math.abs(T.gap(0.1, T.TAU - 0.1) - 0.2) < 1e-9, 'gap wraps round');
  assert.ok(T.gap(1, 4) <= Math.PI);
  // A tack lands at the bottom: where it sits on the wheel moves back as the wheel turns.
  assert.ok(Math.abs(T.landAt(0) - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(T.landAt(0.5) - (Math.PI / 2 - 0.5)) < 1e-9);
  assert.ok(T.MIN_GAP > 0.1 && T.MIN_GAP < 0.13, 'heads touch within about 7 degrees: ' + T.MIN_GAP);
});

test('tackwheel: collision', () => {
  const lv = { num: 1, n: 3, pre: [1.0], motion: { type: 'steady', w: 1, dir: 1 } };
  const st = T.create(lv);
  assert.equal(T.clash(st, 1.0 + T.MIN_GAP * 0.99), 0, 'just inside the gap touches');
  assert.equal(T.clash(st, 1.0 + T.MIN_GAP * 1.01), -1, 'just outside is clear');
  assert.equal(T.clash(st, 1.0 - T.MIN_GAP * 0.5 + T.TAU), 0, 'checked round the wrap');
  // Land a tack at wheel angle a: turn = FIRE - a.
  const r1 = T.stick(st, T.FIRE - 2.0);
  assert.ok(r1.ok && r1.over === null && st.left === 2 && st.placed === 1 && st.pins.length === 2);
  const r2 = T.stick(st, T.FIRE - 2.05);
  assert.ok(!r2.ok && r2.hit === 1 && st.over === 'fail' && st.left === 2, 'touching the tack just placed fails');
  assert.equal(T.stick(st, 0), null, 'nothing after the try is over');
  const s2 = T.create(lv);
  T.stick(s2, T.FIRE - 2); T.stick(s2, T.FIRE - 3);
  const r3 = T.stick(s2, T.FIRE - 4);
  assert.ok(r3.ok && r3.over === 'win' && s2.over === 'win' && s2.left === 0);
});

test('tackwheel: motion is smooth, the same every time, and turns back where it should', () => {
  for (const lv of T.LEVELS) {
    let prev = T.angleAt(lv, 0);
    assert.ok(prev === 0, 'level ' + lv.num + ' starts at 0');
    let back = false, fwd = false;
    for (let t = 0.01; t < 12; t += 0.01) {
      const a = T.angleAt(lv, t), step = (a - prev) * lv.motion.dir;
      assert.ok(Math.abs(a - prev) < lv.motion.w * 3 * 0.01 + 1e-6, 'no jumps on level ' + lv.num);
      if (step < -1e-9) back = true;
      if (step > 1e-9) fwd = true;
      prev = a;
    }
    assert.ok(fwd, 'level ' + lv.num + ' turns');
    const m = lv.motion.type;
    assert.equal(back, m === 'surge' || m === 'flip', `level ${lv.num} (${m}) turns back only when it should`);
  }
});

test('tackwheel: 100 fixed levels, harder as they go, each one clearable', () => {
  assert.equal(T.LEVELS.length, 100);
  assert.deepEqual(T.LEVELS.map((l) => l.num), Array.from({ length: 100 }, (_, i) => i + 1));
  assert.equal(T.level(0), null);
  assert.equal(T.level(101), null);
  // Pinned: the list never changes (a change would move every player's stars to other levels).
  const hash = crypto.createHash('sha256').update(JSON.stringify(T.LEVELS)).digest('hex').slice(0, 16);
  assert.equal(hash, PINNED, 'level list hash');
  for (const lv of T.LEVELS.slice(0, 3)) assert.equal(lv.pre.length, 0, 'the first 3 levels start empty');
  for (const lv of T.LEVELS.slice(0, 8)) assert.equal(lv.motion.type, 'steady', 'the first 8 levels turn steadily');
  const types = new Set(T.LEVELS.map((l) => l.motion.type));
  assert.deepEqual([...types].sort(), ['flip', 'steady', 'surge', 'wobble']);
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const first = T.LEVELS.slice(0, 20), last = T.LEVELS.slice(80);
  assert.ok(avg(last.map((l) => l.n + l.pre.length)) > avg(first.map((l) => l.n + l.pre.length)) + 6, 'more tacks later');
  assert.ok(avg(last.map((l) => l.motion.w)) > avg(first.map((l) => l.motion.w)) + 1, 'faster later');
  for (const lv of T.LEVELS) {
    assert.ok(lv.n >= 6 && lv.n <= 17, 'tacks to place ' + lv.n);
    for (let i = 0; i < lv.pre.length; i++) for (let j = i + 1; j < lv.pre.length; j++) assert.ok(T.gap(lv.pre[i], lv.pre[j]) >= 2.5 * T.MIN_GAP);
    assert.ok(T.room(lv.pre) >= 2 * lv.n, 'room for twice the tacks on level ' + lv.num);
    const { st, t } = bot(lv);
    assert.equal(st.over, 'win', 'the bot clears level ' + lv.num);
    assert.ok(t < 15, 'level ' + lv.num + ' cleared in ' + t.toFixed(1) + ' s');
  }
});
const PINNED = '7e82475c16d0b4d9';

test('tackwheel: Daily is seeded by the date', () => {
  const a = T.daily('2026-12-08'), b = T.daily('2026-12-08'), c = T.daily('2026-12-09');
  assert.deepEqual(a, b, 'same day, same level');
  assert.notDeepEqual(a, c, 'next day, another level');
  assert.equal(a.day, '2026-12-08');
  assert.equal(T.dayKey(new Date(2026, 0, 5)), '2026-01-05');
  for (let d = 1; d <= 28; d++) {
    const lv = T.daily('2027-02-' + String(d).padStart(2, '0'));
    assert.ok(lv.n >= 8 && lv.n <= 17 && lv.num === 0);
    assert.equal(bot(lv).st.over, 'win', 'daily clearable ' + d);
  }
});

test('tackwheel: stars by tries', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(T.stars), [3, 2, 2, 1, 1]);
  const sv = T.blankSave();
  assert.equal(T.unlocked(sv), 1);
  assert.equal(T.clear(sv, T.level(1), 2), 2);
  assert.equal(T.clear(sv, T.level(1), 0), 3);
  assert.equal(T.clear(sv, T.level(1), 5), 1);
  assert.equal(sv.best[1], 3, 'best stars kept');
  assert.equal(T.unlocked(sv), 2, 'clearing opens the next level');
  T.clear(sv, T.daily('2026-12-08'), 0);
  assert.deepEqual(sv.days, { '2026-12-08': 3 });
  assert.equal(T.cleared(sv), 1, 'dailies are not levels');
  for (let n = 1; n <= 100; n++) T.clear(sv, T.level(n), 1);
  assert.equal(T.unlocked(sv), 100, 'never past 100');
});

test('tackwheel: save and load', () => {
  assert.deepEqual(T.readSave(null), T.blankSave());
  assert.deepEqual(T.readSave('not json'), T.blankSave());
  assert.deepEqual(T.readSave({ v: 2, best: { 1: 3 } }), T.blankSave(), 'unknown version: fresh');
  const sv = T.readSave(JSON.stringify({ v: 1, best: { 1: 3, 2: 2, 3: 9, 0: 1, 200: 2, x: 1 }, days: { '2026-12-08': 2, bad: 3 }, cur: null }));
  assert.deepEqual(sv.best, { 1: 3, 2: 2 }, 'bad stars and level numbers dropped');
  assert.deepEqual(sv.days, { '2026-12-08': 2 });
  // A try in progress on level 3: placed tacks come back where they were.
  const lv = T.level(3), st = T.create(lv);
  T.stick(st, T.FIRE - 1); T.stick(st, T.FIRE - 2.5);
  const pins = st.pins.filter((p) => !p.pre).map((p) => p.a);
  const raw = JSON.stringify({ v: 1, best: { 1: 3, 2: 2 }, days: {}, cur: { lv: 3, fails: 2, pins, t: 4.25 } });
  const back = T.readSave(raw);
  assert.deepEqual(back.cur, { lv: 3, day: undefined, fails: 2, pins, t: 4.25 });
  const r = T.resume(back.cur);
  assert.equal(r.lv, lv);
  assert.equal(r.st.placed, 2);
  assert.equal(r.st.left, lv.n - 2);
  assert.equal(r.st.t, 4.25);
  assert.deepEqual(r.st.pins, st.pins);
  // A locked level, touching tacks or too many tacks: the try is dropped, stars kept.
  assert.equal(T.readSave(JSON.stringify({ v: 1, best: {}, cur: { lv: 3, fails: 0, pins: [], t: 0 } })).cur, null, 'locked level');
  assert.equal(T.readSave(JSON.stringify({ v: 1, best: { 1: 3, 2: 2 }, cur: { lv: 3, pins: [1, 1.01], t: 0 } })).cur, null, 'touching tacks');
  assert.equal(T.readSave(JSON.stringify({ v: 1, best: { 1: 3, 2: 2 }, cur: { lv: 3, pins: Array.from({ length: 40 }, (_, i) => i * 0.15), t: 0 } })).cur, null, 'too many');
  assert.equal(T.readSave(JSON.stringify({ v: 1, best: { 1: 3, 2: 2 }, cur: { lv: 3, pins: ['a'], t: 0 } })).cur, null, 'not a number');
  // Daily try.
  const d = T.readSave(JSON.stringify({ v: 1, best: {}, cur: { lv: 'daily', day: '2026-12-08', fails: 1, pins: [], t: 1 } }));
  assert.equal(d.cur.lv, 'daily');
  assert.deepEqual(T.resume(d.cur).lv, T.daily('2026-12-08'));
});

test('tackwheel: in the menu, Stats and the offline list', () => {
  const fs = require('fs'), path = require('path');
  const ROOT = path.join(__dirname, '..');
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'tackwheel');
  assert.ok(g && g.group === 'quick' && g.daily);
  const mem = { 'og.tackwheel.v1': JSON.stringify({ v: 1, best: {}, cur: { lv: 4, fails: 1, pins: [1, 2], t: 3 } }) };
  assert.deepEqual(g.open((k) => (k in mem ? JSON.parse(mem[k]) : null)), { code: 'Level 4', time: '2 tacks' });
  assert.equal(g.open(() => ({ v: 1, cur: { lv: 4, fails: 0, pins: [], t: 0 } })), null, 'nothing played: no Continue');
  assert.equal(g.open(() => null), null);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['', 'index.html', 'tackwheel.css', 'tackwheel.js', 'tackwheel-ui.js']) assert.ok(sw.includes(`'./games/tackwheel/${f}'`), 'precached: ' + f);
  // Small: under 150 KB, no outside addresses.
  const dir = path.join(ROOT, 'games', 'tackwheel');
  let size = 0;
  for (const f of fs.readdirSync(dir)) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    size += Buffer.byteLength(txt);
    if (f !== 'README.md') assert.ok(!/https?:\/\//.test(txt), f + ' has no outside address');
  }
  assert.ok(size < 150 * 1024, 'size ' + size);
});
