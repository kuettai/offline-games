// Pip Farm depth pass (v1.189.0, offline-apps-design/pipfarm-depth): farm events (only while open, warn first, daily cap,
// the off switch, guards, storm + Rebuild), the seed bag (old saves keep every seed), Gold seeds and the stall,
// daily quests (local-date rollover, clock set back, reroll, chest, stamps), weather, the new goals, files and precache.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const P = require('../games/pipfarm/pipfarm.js');
const E = P.events, S = P.seeds, Q = P.quests;
const ROOT = path.join(__dirname, '..');

function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const fixed = (v) => () => v;
function farm() {
  const s = P.fresh();
  s.lv = { dice: 7, auto: 4, soil: 5, weed: 0, pair: 1, lucky: 1 };
  s.faces = [1, 2, 3, 4, 5, 6, 1, 2];
  return s;
}
const DAY = '2026-12-24', MIN = 60000;

test('events: none before the auto-roller and 4 dice, none while switched off', () => {
  const s = P.fresh();
  assert.equal(E.on(s), false, 'a new farm sees none');
  const f = farm();
  assert.equal(E.on(f), true);
  const rt = E.start(f, fixed(0));
  assert.equal(rt.next, 3 * MIN, 'the first comes 3 to 6 min after opening');
  f.ev.on = false;
  assert.deepEqual(E.step(rt, f, 60 * MIN, DAY, fixed(0)), [], 'off: nothing in an hour');
  assert.equal(f.ev.n, 0);
  assert.equal(E.onReturn(rt, f, 8 * 3600e3, DAY, fixed(0)), null, 'off: nothing waits on return');
  assert.equal(P.readSave(P.toSave(f)).ev.on, false, 'the switch is saved');
});

test('events: only open time counts; time away never hurts', () => {
  const s = farm(); s.pips = 1e6; s.at = 1000;
  const before = JSON.parse(P.toSave(s));
  const r = P.away(s, 1000 + 30 * 3600e3);   // 30 h away
  assert.ok(r.gain > 0);
  assert.equal(s.ev.n, 0, 'no event while away');
  assert.equal(s.flat, 0);
  assert.ok(s.pips >= before.pips, 'away only pays');
  // One may wait after 2 h+ (50%), the same chance for 2 h or 8 days; it warns from Collect on.
  const rt = E.start(s, fixed(0.9));
  assert.equal(E.onReturn(rt, s, 3600e3, DAY, fixed(0)), null, 'under 2 h: none');
  assert.equal(E.onReturn(rt, s, 3 * 3600e3, DAY, fixed(0.6)), null, 'the 50% missed');
  const k = E.onReturn(rt, s, 9 * 86400e3, DAY, fixed(0.1));
  assert.ok(k, 'one waits');
  assert.equal(rt.cur, null, 'nothing runs until Collect');
  assert.deepEqual(E.step(rt, s, 10 * MIN, DAY, fixed(0.1)), [], 'a waiting event holds the clock');
  const out = E.release(rt, s, DAY, fixed(0.99));
  assert.equal(out[0].type, 'warn');
  assert.equal(rt.cur.left, k.warn * 1000, 'the full warning');
  // Paused: nothing moves.
  s.paused = true;
  E.step(rt, s, 10 * MIN, DAY, fixed(0.99));
  assert.equal(rt.cur.left, k.warn * 1000);
  // Closing drops the warning, heals every plot, no harm.
  const pips = s.pips;
  E.close(rt, s);
  assert.equal(rt.cur, null); assert.equal(s.rest, null); assert.equal(s.pips, pips);
});

test('events: a warning first, a tap stops it (pay + acorn), a miss costs a few minutes and rests the plot', () => {
  const s = farm(); s.pips = 1e7;
  const rt = E.start(s, fixed(0));
  // rng 0.1: crows (first 40 of 100), no guard; plot 0.
  let out = E.step(rt, s, 3 * MIN, DAY, fixed(0.1));
  assert.equal(out[0].type, 'warn'); assert.equal(rt.cur.kind, 'crows'); assert.equal(rt.cur.left, 20000);
  assert.equal(E.tap(rt, s, 5), null, 'another plot: not for the event');
  const pm = P.payMin(s), pips = s.pips;
  const st = E.tap(rt, s, rt.cur.plots[0]);
  assert.equal(st.type, 'stopped');
  assert.equal(s.pips - pips, Math.round(E.SHOO_MIN * pm));
  assert.equal(s.acorns, 1); assert.equal(s.ev.stops, 1);
  // A mole needs 2 taps; a miss takes 8 min of pay from the wallet and rests the plot for 10 min of open time.
  rt.next = 0;
  E.step(rt, s, 1000, DAY, (() => { const v = [0.5, 0.5, 0.5]; let i = 0; return () => v[i++ % 3]; })());
  assert.equal(rt.cur.kind, 'mole');
  const p = rt.cur.plots[0];
  assert.equal(E.tap(rt, s, p).type, 'hit');
  const w = s.pips;
  out = E.step(rt, s, 30000, DAY, fixed(0.5));
  assert.equal(out[0].type, 'miss');
  assert.equal(w - s.pips, Math.round(8 * P.payMin(s)));
  assert.equal(s.rest[p], 0, 'the plot pays nothing while it rests');
  const r = P.score(s, s.faces);
  assert.equal(r.base, s.faces.reduce((a, v, i) => a + (i === p ? 0 : (v + s.lv.soil) * P.pairX(s, s.faces.filter((x) => x === v).length) * (v === 6 ? 2 : 1)), 0));
  E.step(rt, s, 10 * MIN, DAY, fixed(0.99));
  assert.equal(s.rest, null, 'healed after 10 min');
  // A miss never takes the wallet below 0, nor the field total or seeds.
  s.pips = 3; s.seeds = 9; const field = s.field;
  rt.cur = { kind: 'crows', plots: [0], hits: {}, left: 1, warn: 1 };
  E.step(rt, s, 5, DAY, fixed(0.99));
  assert.equal(s.pips, 0); assert.equal(s.seeds, 9); assert.equal(s.field, field);
});

test('events: at most 6 a local day; a new day starts again', () => {
  const s = farm();
  const rt = E.start(s, fixed(0));
  let warns = 0;
  for (let m = 0; m < 600; m++) {
    for (const o of E.step(rt, s, MIN, DAY, fixed(0.1))) if (o.type === 'warn') { warns++; E.tap(rt, s, rt.cur.plots[0]); }
  }
  assert.equal(warns, E.DAY_MAX);
  assert.equal(E.left(s, DAY), 0);
  assert.equal(E.onReturn(rt, s, 5 * 3600e3, DAY, fixed(0)), null, 'the cap holds on return too');
  assert.equal(E.left(s, '2026-12-25'), E.DAY_MAX);
  // Windy: events come 1.5 times as often (gaps / 1.5) and stops give 2 acorns.
  s.wx = 'wind';
  const w = E.start(s, fixed(0));
  assert.equal(w.next, 2 * MIN);
});

test('events: guards block a share (never all); storm flattens 1 die a day at 5+ dice; Rebuild at half price', () => {
  const s = farm(); s.pips = 1e12;
  assert.equal(E.guardPrice(s, 'scare'), 5e4);
  assert.ok(E.buyGuard(s, 'scare') && E.buyGuard(s, 'scare') && E.buyGuard(s, 'scare'));
  assert.equal(E.guardPrice(s, 'scare'), null, 'Lv 3 is the top');
  assert.equal(E.blockOf(s, E.KIND.crows), 0.8, 'never 100%');
  s.lv.weed = 2;
  assert.equal(E.blockOf(s, E.KIND.weeds), 0.5, 'Weeding Lv 2 pulls half');
  const rt = E.start(s, fixed(0));
  // Storm: rng 0.95 picks storm; 0.95 > block 0 -> a warning.
  E.step(rt, s, 3 * MIN, DAY, fixed(0.95));
  assert.equal(rt.cur.kind, 'storm');
  assert.equal(E.nextTarget(rt), 'cover');
  const dice = P.nDice(s);
  const out = E.step(rt, s, 60000, DAY, fixed(0.95));
  assert.equal(out[0].type, 'miss'); assert.equal(out[0].flat, true);
  assert.equal(P.nDice(s), dice - 1); assert.equal(s.flat, 1); assert.equal(s.faces.length, dice - 1);
  rt.cur = { kind: 'storm', plots: [], hits: {}, left: 1, warn: 1 };
  assert.equal(E.step(rt, s, 5, DAY, fixed(0.99))[0].flat, false, 'one die a day at most');
  const half = Math.round(P.price(s, 'dice') / 2);
  assert.equal(E.rebuildPrice(s), half);
  const pips = s.pips;
  assert.ok(E.rebuild(s));
  assert.equal(pips - s.pips, half); assert.equal(P.nDice(s), dice); assert.equal(s.flat, 0);
  // Never below 4 dice: with 4 a storm flattens nothing.
  const t = P.fresh(); t.lv.dice = 3; t.lv.auto = 1; t.faces = [1, 2, 3, 4];
  const rt2 = E.start(t, fixed(0));
  rt2.cur = { kind: 'storm', plots: [], hits: {}, left: 1, warn: 1 };
  assert.equal(E.step(rt2, t, 5, '2026-12-26', fixed(0.99))[0].flat, false);
  assert.equal(P.nDice(t), 4);
  // Guards, acorns and counts survive a Replant and a reload; a new field has nothing flat.
  s.flat = 1; s.field = 4e6; s.acorns = 7;
  const n = P.replant(s, 1).s;
  assert.equal(n.guard.scare, 3); assert.equal(n.acorns, 7); assert.equal(n.flat, 0);
  const back = P.readSave(P.toSave(s));
  assert.equal(back.guard.scare, 3); assert.equal(back.flat, 1);
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1, guard: { scare: 9, fence: -1 }, acorns: 99, flat: 'x' })).guard, { scare: 0, fence: 0, barrel: 0 });
});

test('seeds: the bag holds 60; extra seeds make Gold seeds (20 = 1); old saves keep every seed', () => {
  const s = farm(); s.field = 1e8;   // sqrt(100) = 10 seeds
  assert.equal(s.bag, S.BAG0);
  s.seeds = 55;
  const r = P.replant(s, 1);
  assert.equal(r.fit, 5); assert.equal(r.extra, 5); assert.equal(r.s.seeds, 60); assert.equal(r.s.spare, 5);
  const t = r.s; t.field = 4.9e9;    // 70 seeds, none fit: 5 + 70 = 75 -> 3 Gold, 15 kept
  const v = S.preview(t);
  assert.deepEqual([v.k, v.fit, v.gold, v.spare], [70, 0, 3, 15]);
  const r2 = P.replant(t, 1);
  assert.equal(r2.s.seeds, 60); assert.equal(r2.s.gold, 3); assert.equal(r2.s.spare, 15); assert.equal(r2.s.goldEver, 3);
  // Old saves (before the bag): every seed kept, the bag sized up to fit (rounded up to 10).
  for (const [seeds, bag] of [[0, 60], [59, 60], [61, 70], [185, 190], [246, 250]]) {
    const o = P.readSave(JSON.stringify({ v: 1, seeds }));
    assert.equal(o.seeds, seeds); assert.equal(o.bag, bag, String(seeds));
    assert.equal(P.bonus(o), seeds * P.SEED_PCT, 'the bonus is unchanged');
  }
  // Bigger bag: +10 for 3, then 4, 5 ... Gold.
  const g = P.fresh(); g.gold = 7;
  assert.ok(S.buyBag(g)); assert.equal(g.bag, 70); assert.equal(g.gold, 4);
  assert.ok(S.buyBag(g)); assert.equal(g.bag, 80); assert.equal(g.gold, 0);
  assert.equal(S.buyBag(g), null);
  const back = P.readSave(P.toSave(g));
  assert.equal(back.bag, 80); assert.equal(back.bags, 2);
  assert.equal(P.readSave(JSON.stringify({ v: 1, bag: 5, bags: 1 })).bag, 70, 'a bad bag is mended');
});

test('seeds: the packet (1 a day, while the bag has room) and the stall perks', () => {
  const s = farm(); s.pips = 1e12;
  assert.equal(S.packetPrice(s), Math.max(1e6, Math.round(60 * P.payMin(s))));
  assert.ok(S.buyPacket(s, DAY)); assert.equal(s.seeds, 1);
  assert.equal(S.packetState(s, DAY), 'done');
  assert.equal(S.buyPacket(s, DAY), null, 'once a day');
  s.seeds = 60;
  assert.equal(S.packetState(s, '2026-12-25'), 'full');
  // Perks: each once; some need a shop level.
  s.gold = 20;
  assert.equal(S.canPerk(s, 'lucky6'), false, 'needs Lucky 6 Lv 5');
  const away = P.awayCap(s);
  assert.ok(S.buyPerk(s, 'roots1'));
  assert.equal(P.awayCap(s), away + 2 * 3600e3, 'Deep roots I: 10 h');
  assert.equal(S.buyPerk(s, 'roots1'), null, 'once');
  s.lv.lucky = 5;
  const e5 = P.expected(s);
  assert.ok(S.buyPerk(s, 'lucky6'));
  assert.equal(P.luckyLv(s), 6);
  assert.ok(P.expected(s) > e5);
  s.lv.pair = 2;
  const f = [3, 3, 3, 3, 1, 2, 4, 5];
  const before = P.score(s, f).base;
  assert.ok(S.buyPerk(s, 'twin3'));
  assert.equal(P.score(s, f).base - before, 4 * (3 + s.lv.soil), 'four 3s pay x4, not x3');
  assert.equal(P.readSave(P.toSave(s)).perk.twin3, 1);
  assert.equal(P.replant(Object.assign(s, { field: 2e6 }), 1).s.perk.roots1, 1, 'perks are kept');
});

test('the exact average still matches real rolls with every perk and the weather', () => {
  const s = P.fresh();
  s.lv = { dice: 11, auto: 8, soil: 3, weed: 2, pair: 2, lucky: 5 }; s.perk = { lucky6: 1, lucky7: 1, twin3: 1 }; s.wx = 'sun';
  const rng = mulberry32(7); let sum = 0; const N = 60000;
  for (let i = 0; i < N; i++) { const f = []; for (let k = 0; k < 12; k++) f.push(P.rollDie(s, rng)); sum += P.score(s, f).base * P.mult(s); }
  assert.ok(Math.abs(sum / N / P.expected(s) - 1) < 0.01, (sum / N) + ' vs ' + P.expected(s));
  s.wx = 'rain';
  assert.ok(Math.abs(P.harvestRolls(s) - 33) < 1e-9, "Rain: a harvest is 10% bigger (30 -> 33 rolls, the old 2 s / 1.1)");
});

test('quests: 3 a day from the local date, rollover, a clock set back keeps the set', () => {
  const s = farm(); s.life = 5e6;
  assert.equal(Q.rollover(s, DAY), true);
  assert.equal(s.dq.list.length, 3);
  assert.equal(new Set(s.dq.list).size, 3);
  const set = s.dq.list.slice();
  const t = farm(); t.life = 5e6; Q.rollover(t, DAY);
  assert.deepEqual(t.dq.list, set, 'the same set for the same date (a reload)');
  assert.equal(Q.rollover(s, DAY), false);
  assert.equal(Q.rollover(s, '2026-12-23'), false, 'clock set back: the set stays');
  assert.deepEqual(s.dq.list, set);
  Q.rollover(s, '2026-12-25');
  assert.equal(s.dq.day, '2026-12-25');
  // Only quests that fit: a new farm never gets four of a kind, a trade or a farm event.
  for (let d = 1; d <= 28; d++) {
    const n = P.fresh(); Q.rollover(n, '2027-02-' + String(d).padStart(2, '0'));
    for (const id of n.dq.list) assert.ok(!['four', 'trade', 'stop', 'run', 'away4', 'packet'].includes(id), id);
  }
  // Saved and read back; bad values mended.
  const back = P.readSave(P.toSave(s));
  assert.deepEqual(back.dq.list, s.dq.list); assert.equal(back.dq.day, '2026-12-25');
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1, dq: { day: 'x', list: ['taps'] } })).dq.list, []);
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1, dq: { day: DAY, list: ['taps', 'nope', 'taps', 'earn'] } })).dq.list, ['taps', 'earn']);
});

test('quests: progress, pay, chest, stamps (7 = 1 Gold), reroll', () => {
  const s = farm(); s.life = 5e6;
  Q.newDay(s, DAY);
  s.dq.list = ['taps', 'stop', 'trade'];
  const pm = P.payMin(s), pips = s.pips;
  for (let i = 0; i < 39; i++) Q.noteRoll(s, { faces: [1, 1], auto: false });
  assert.equal(Q.isDone(s, 'taps'), false);
  Q.noteRoll(s, { faces: [1, 1], auto: true });
  assert.equal(Q.isDone(s, 'taps'), false, 'auto rolls are not taps');
  const o = Q.noteRoll(s, { faces: [1, 1], auto: false });
  assert.equal(o[0].type, 'quest'); assert.equal(s.pips - pips, Math.round(Q.Q_MIN * pm));
  // Reroll: 1 a day, only an unfinished one, never one already in the list.
  assert.equal(Q.reroll(s, 0, fixed(0)), null, 'a done quest stays');
  const q = Q.reroll(s, 2, fixed(0));
  assert.ok(q && !['taps', 'stop'].includes(q.id));
  assert.equal(Q.rerolls(s), 0);
  assert.equal(Q.reroll(s, 1, fixed(0)), null, 'no rerolls left');
  s.perk.reroll = 1;
  assert.equal(Q.rerolls(s), 1, 'Spare reroll: 2 a day');
  s.dq.list[2] = 'buy';
  Q.note(s, 'stops');
  const out = Q.note(s, 'buys');
  assert.deepEqual(out.map((x) => x.type), ['quest', 'chest']);
  assert.equal(s.stamps, 1); assert.equal(s.dq.chest, true);
  assert.equal(Q.note(s, 'buys').length, 0, 'the chest opens once');
  // A missed day keeps the stamps; the 7th gives a Gold seed.
  s.stamps = 6; const g = s.gold;
  Q.newDay(s, '2026-12-30'); s.dq.list = ['taps', 'buy', 'stop'];
  Q.note(s, 'taps', 40); Q.note(s, 'buys'); const last = Q.note(s, 'stops');
  assert.equal(last.find((x) => x.type === 'chest').gold, 1);
  assert.equal(s.gold, g + 1); assert.equal(s.stamps, 7);
  // Visits: 2 opens 2 h apart; 4 h away counts for Collect 4 h.
  const v = farm(); Q.newDay(v, DAY);
  Q.visit(v, 1e9, 0); Q.visit(v, 1e9 + 3600e3, 0);
  assert.equal(v.dq.c.visits, 1);
  Q.visit(v, 1e9 + 2 * 3600e3, 5 * 3600e3);
  assert.equal(v.dq.c.visits, 2); assert.equal(v.dq.c.away4, 1);
});

test('weather: from the date, 1 in 4 each, the same on every reload', () => {
  assert.equal(Q.weatherOf(DAY).id, Q.weatherOf(DAY).id);
  const n = { sun: 0, rain: 0, wind: 0, calm: 0 };
  for (let d = 0; d < 400; d++) n[Q.weatherOf(new Date(Date.UTC(2027, 0, 1) + d * 864e5).toISOString().slice(0, 10)).id]++;
  for (const k in n) assert.ok(n[k] > 60 && n[k] < 140, k + ' ' + n[k]);
});

test('goals: 6 new ones (19 in all), each +5%', () => {
  assert.equal(P.GOALS.length, 19);
  const s = farm();
  s.ev.stops = 25; s.seeds = 60; s.goldEver = 1; s.stamps = 7; s.ev.covers = 1; s.guard = { scare: 1, fence: 1, barrel: 1 };
  const got = P.checkGoals(s, null).map((g) => g.id);
  for (const id of ['events25', 'bagfull', 'gold', 'stamps7', 'storm', 'guards3']) assert.ok(got.includes(id), id);
});

test('files: each part is its own file, small, precached, no outside addresses, no big inline code', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'games/pipfarm/index.html'), 'utf8');
  for (const f of fs.readdirSync(path.join(ROOT, 'games/pipfarm')).filter((f) => /\.(js|css)$/.test(f))) {
    const body = fs.readFileSync(path.join(ROOT, 'games/pipfarm', f), 'utf8');
    assert.ok(body.length < 40 * 1024, f + ' ' + body.length);
    assert.ok(sw.includes("'./games/pipfarm/" + f + "'"), f + ' precached');
    assert.ok(!/https?:\/\//.test(body), f + ' no outside addresses');
    assert.ok(html.includes('"' + f + '"'), f + ' loaded by the page');
  }
  assert.ok(!/<style|<script>[^<]/.test(html), 'no inline style or script');
});
