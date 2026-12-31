// Linked games Phase 4 (v1.228.0, js/link-town.js): play days, Pip Town stages, the Pip avatar wardrobe (earned, bought,
// worn), missed-daily tickets and late sticks, the switch pausing it, the save cleaning, and looks never changing pays.
// Design: offline-apps-design/linked-games/phase4/NOTES.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const D = require('../js/link-data.js');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const day = (n) => L.addDays('2026-12-28', n);
const MON = day(0);
const set = (st, f) => { const s = L.read(st); f(s); st.setItem(L.KEY, JSON.stringify(s)); };
const rich = (st, coins, d) => set(st, (s) => { s.coins = coins; s.day = s.hi = d || MON; });

test('data: wardrobe ids are <avatar>.<slot>.<name>, a price or a need, real games; town kinds for every page', () => {
  const ids = new Set();
  for (const w of D.WEAR) {
    assert.match(w.id, /^avatar\.(hat|coat|badge)\.[a-z]+$/, w.id);
    assert.ok(!ids.has(w.id), w.id); ids.add(w.id);
    assert.ok(w.fest ? !!w.price && w.need.fest === w.fest : !!w.price !== !!w.need, w.id + ': a price or a need, not both (v1.239.0 a festival piece: both)');
    if (w.need && w.need.pd) w.need.pd.forEach((g) => assert.ok(L.BY_ID[g], w.id + ' ' + g));
    if (w.need && w.need.look) assert.ok(L.LOOK[w.need.look], w.id);
    if (w.go) assert.ok(L.BY_ID[w.go], w.id + ' go');
  }
  D.PAGES.forEach((p) => assert.ok(D.TOWN_KINDS[p.id], p.id));
  D.LATE_GAMES.forEach((g) => assert.ok(L.BY_ID[g], g));
  for (const k of ['hat', 'coat', 'badge']) assert.ok(D.WEAR.some((w) => w.id.split('.')[1] === k && w.price), k + ' has a shop item');
});

test('play days: once a game a day, a win or a finished game, never a loss', () => {
  const st = mem();
  L.note(st, 'sudoku', { result: 'win' }, at(MON));
  L.note(st, 'sudoku', { result: 'win' }, at(MON, 15));
  L.note(st, 'sudoku', { result: 'loss' }, at(day(1)));
  L.note(st, 'seabattle', { result: 'end' }, at(day(1)));
  L.note(st, 'sudoku', { result: 'win' }, at(day(2)));
  L.note(st, 'hidden-mul', { result: 'win' }, at(day(2)));
  const s = L.read(st);
  assert.equal(s.pd.sudoku, 2); assert.equal(s.pd.seabattle, 1); assert.equal(s.pd.hidden, 1);
});

test('old saves: play days start from the stamp day and daily sticks, dailies from the sticks', () => {
  const s = L.clean({ v: 1, stamps: { sudoku: '2026-12-20', target: '2026-12-21' }, dsticks: { sudoku: ['2026-12-20', '2026-12-22', '2026-12-23'] } });
  assert.equal(s.pd.sudoku, 3); assert.equal(s.pd.target, 1); assert.equal(s.dn, 3);
  const t = L.clean({ v: 1, stamps: { sudoku: '2026-12-20' }, pd: { sudoku: 9 }, dn: 40 });
  assert.equal(t.pd.sudoku, 9, 'a bigger count stays'); assert.equal(t.dn, 40);
});

test('town: build needs the stamp and 30; light up needs 5 play days and 40; flag 12 and 60; then the top', () => {
  const st = mem();
  rich(st, 500);
  assert.equal(L.build(st, 'sudoku', at(MON)).why, 'stamp');
  assert.equal(L.build(st, 'nope', at(MON)).why, 'game');
  L.note(st, 'sudoku', { result: 'win' }, at(MON));
  let c = L.read(st).coins;
  let r = L.build(st, 'sudoku', at(MON));
  assert.ok(r.ok); assert.equal(r.stage, 1); assert.equal(r.coins, c - 30);
  assert.equal(L.build(st, 'sudoku', at(MON)).why, 'days');
  for (let i = 1; i < 5; i++) L.note(st, 'sudoku', { result: 'win' }, at(day(i)));
  c = L.read(st).coins;
  r = L.build(st, 'sudoku', at(day(4)));
  assert.ok(r.ok); assert.equal(r.stage, 2); assert.equal(r.coins, c - 40);
  assert.equal(L.build(st, 'sudoku', at(day(4))).why, 'days');
  for (let i = 5; i < 12; i++) L.note(st, 'sudoku', { result: 'win' }, at(day(i)));
  r = L.build(st, 'sudoku', at(day(11)));
  assert.ok(r.ok); assert.equal(r.stage, 3);
  assert.equal(L.build(st, 'sudoku', at(day(11))).why, 'top');
  const t = L.townOf(L.read(st));
  assert.equal(t.all, L.GAMES.length); assert.equal(t.built, 1); assert.equal(t.flags, 1);
  assert.equal(t.streets.length, D.PAGES.length);
  assert.deepEqual(L.recent(L.read(st), 4).map((b) => [b.id, b.stage, b.kind]), [['sudoku', 3, 'tower']]);
});

test('town: not enough Pennies keeps all; a building with no stamp cleans away', () => {
  const st = mem();
  L.note(st, 'chess', { result: 'win', extra: {} }, at(MON));
  set(st, (s) => { s.coins = 29; });
  assert.equal(L.build(st, 'chess', at(MON)).why, 'coins');
  assert.equal(L.read(st).coins, 29); assert.deepEqual(L.read(st).town, {});
  assert.deepEqual(L.clean({ v: 1, town: { chess: 2, sudoku: 9, nope: 1 }, stamps: { sudoku: MON } }).town, { sudoku: 3 });
});

test('wardrobe: earned by play days, dailies, stamps, a page and the Banner keepsake; it lands on its own', () => {
  const st = mem();
  for (let i = 0; i < 4; i++) L.note(st, 'pipfarm', { result: 'end' }, at(day(i)));
  assert.ok(!L.read(st).own['avatar.hat.chef']);
  const out = L.note(st, 'pipfarm', { result: 'end' }, at(day(4)));
  assert.deepEqual(out.wear, ['avatar.hat.chef']);
  assert.ok(L.read(st).own['avatar.hat.chef']);
  assert.ok(L.rows(L.read(st)).some((r) => r.kind === 'wear' && r.g === 'chef'), 'a Rewards row');
  // Knight helm: 5 days over Chess, Chinese Chess and Animal Chess together
  const k = mem();
  ['chess', 'xiangqi', 'animalchess', 'chess', 'xiangqi'].forEach((g, i) => L.note(k, g, { result: 'win', extra: {} }, at(day(i))));
  assert.ok(L.read(k).own['avatar.hat.knight']);
  // Banner hat: the Pip Rails Banner Realms 8-quest keepsake (a mark)
  const b = mem();
  let last = null;
  for (let q = 1; q <= 8; q++) last = L.mark(b, 'piprails', 'q.realms.q' + q, at(MON));
  assert.ok(L.read(b).looks.banner); assert.deepEqual(last.wear, ['avatar.hat.banner']);
  // Stamp badge (25 stamps) and Gold page (a full page) from an old save: Ready, then Claim
  const o = mem();
  set(o, (s) => { D.GAMES.slice(0, 25).forEach((g) => { s.stamps[g[0]] = MON; }); s.pages.grids = MON; });
  const w = L.wardrobe(L.read(o));
  assert.ok(w.find((x) => x.id === 'avatar.badge.stamp').ready); assert.ok(w.find((x) => x.id === 'avatar.badge.gold').ready);
  assert.ok(!w.find((x) => x.id === 'avatar.badge.daily').ready);
  assert.ok(L.claimWear(o, 'avatar.badge.stamp', at(MON)).ok);
  assert.equal(L.claimWear(o, 'avatar.badge.stamp', at(MON)).why, 'own');
  assert.equal(L.claimWear(o, 'avatar.badge.daily', at(MON)).why, 'task');
  assert.equal(L.claimWear(o, 'avatar.hat.beanie', at(MON)).why, 'item', 'shop items are bought');
});

test('wardrobe: shop items once each, outside the 3 items cap; earned ones never sold; wear only what you own', () => {
  const st = mem();
  rich(st, 100);
  set(st, (s) => { s.t.buy = 3; });
  const r = L.buyWear(st, 'avatar.hat.beanie', at(MON));
  assert.ok(r.ok); assert.equal(r.coins, 90);
  assert.equal(L.buyWear(st, 'avatar.hat.beanie', at(MON)).why, 'own');
  assert.equal(L.buyWear(st, 'avatar.hat.chef', at(MON)).why, 'item');
  assert.equal(L.buyWear(st, 'avatar.coat.rain', at(MON)).ok, true);
  set(st, (s) => { s.coins = 5; });
  assert.equal(L.buyWear(st, 'avatar.badge.penny', at(MON)).why, 'coins');
  assert.equal(L.wear(st, 'hat', 'avatar.hat.party'), false, 'not owned');
  assert.equal(L.wear(st, 'coat', 'avatar.hat.beanie'), false, 'wrong slot');
  assert.equal(L.wear(st, 'hat', 'avatar.hat.beanie'), true);
  assert.deepEqual(L.wearOf(L.read(st)), { hat: 'avatar.hat.beanie', coat: '', badge: '', frame: '' });   // v1.232.0 + frame
  assert.equal(L.wear(st, 'hat', ''), true);
  assert.equal(L.wearOf(L.read(st)).hat, '');
  const c = L.clean({ v: 1, own: { 'avatar.hat.party': MON, 'avatar.hat.fake': MON }, wear: { hat: 'avatar.hat.beanie', coat: 'avatar.hat.party', badge: 7 } });
  assert.deepEqual(Object.keys(c.own), ['avatar.hat.party']); assert.deepEqual(c.wear, { hat: '', coat: '', badge: '' });
});

test('missed daily: 3 Pennies, 1 a day, last 7 days only, not a day won, one open ticket a game', () => {
  const st = mem();
  L.note(st, 'sudoku', { result: 'win', daily: true }, at(day(-2)));
  rich(st, 50);
  assert.equal(L.buyLate(st, 'sudoku', MON, at(MON)).why, 'day', 'not today');
  assert.equal(L.buyLate(st, 'sudoku', day(-8), at(MON)).why, 'day', 'too old');
  assert.equal(L.buyLate(st, 'sudoku', day(1), at(MON)).why, 'day', 'the future');
  assert.equal(L.buyLate(st, 'sudoku', day(-2), at(MON)).why, 'won');
  assert.equal(L.buyLate(st, 'word', day(-1), at(MON)).why, 'game');
  const o = L.lateOf(L.read(st), at(MON)).games.find((g) => g.g === 'sudoku');
  assert.equal(o.pick, day(-1)); assert.equal(o.days.length, D.LATE_DAYS + 1); assert.ok(o.days.find((x) => x.d === day(-2)).won);
  const c = L.read(st).coins;
  const r = L.buyLate(st, 'sudoku', day(-1), at(MON));
  assert.ok(r.ok); assert.equal(r.coins, c - D.LATE);
  assert.equal(L.lateTicket(st, 'sudoku'), day(-1));
  assert.equal(L.buyLate(st, 'target', day(-1), at(MON)).why, 'cap');
  assert.equal(L.buyLate(st, 'sudoku', day(-3), at(day(1))).why, 'open');
  assert.ok(L.buyLate(st, 'target', day(-3), at(day(1))).ok, 'a new day, a new buy');
});

test('missed daily: the late win puts a late stick, no daily tick, no daily pay, no Snap; other wins keep the ticket', () => {
  const st = mem();
  rich(st, 50);
  L.note(st, 'target', { result: 'win' }, at(MON));   // stamp and first win today, so the next win pays nothing
  assert.ok(L.buyLate(st, 'target', day(-3), at(MON)).ok);
  let out = L.note(st, 'target', { result: 'win', extra: { late: day(-4) } }, at(MON));
  assert.equal(L.lateTicket(st, 'target'), day(-3), 'a win of another day keeps the ticket');
  const before = L.read(st);
  out = L.note(st, 'target', { result: 'win', extra: { late: day(-3) } }, at(MON));
  const s = L.read(st);
  assert.equal(out.late, day(-3)); assert.equal(out.coins, 0); assert.equal(out.snap, 0); assert.equal(out.daily, false);
  assert.deepEqual(s.late.done.target, [day(-3)]); assert.equal(s.late.open.target, undefined);
  assert.deepEqual(s.dsticks.target || [], before.dsticks.target || []); assert.equal(s.dn, before.dn);
  assert.equal(L.lateTicket(st, 'target'), '');
  assert.ok(L.lateOf(s, at(MON)).games.find((g) => g.g === 'target').days.find((x) => x.d === day(-3)).late);
  assert.equal(L.buyLate(st, 'target', day(-3), at(day(1))).why, 'won');
});

test('switch off: no play days, no new looks, no builds or buys, tickets hidden; what you own stays and can be worn', () => {
  const st = mem();
  rich(st, 200);
  L.note(st, 'sudoku', { result: 'win' }, at(MON));
  assert.ok(L.buyWear(st, 'avatar.hat.party', at(MON)).ok);
  assert.ok(L.buyLate(st, 'sudoku', day(-1), at(MON)).ok);
  L.setOn(st, false, at(MON));
  L.note(st, 'sudoku', { result: 'win' }, at(day(1)));
  assert.equal(L.read(st).pd.sudoku, 1);
  assert.equal(L.build(st, 'sudoku', at(day(1))).why, 'off');
  assert.equal(L.buyWear(st, 'avatar.hat.beanie', at(day(1))).why, 'off');
  assert.equal(L.lateTicket(st, 'sudoku'), '');
  assert.equal(L.wear(st, 'hat', 'avatar.hat.party'), true);
  L.setOn(st, true, at(day(2)));
  assert.equal(L.lateTicket(st, 'sudoku'), day(-1));
  assert.equal(L.read(st).own['avatar.hat.party'], MON);
});

test('looks never change what a win pays', () => {
  const plain = mem(), dressed = mem();
  rich(plain, 300); rich(dressed, 300);
  L.note(dressed, 'chess', { result: 'win', extra: {} }, at(MON));
  L.note(plain, 'chess', { result: 'win', extra: {} }, at(MON));
  L.buyWear(dressed, 'avatar.hat.party', at(MON)); L.wear(dressed, 'hat', 'avatar.hat.party'); L.build(dressed, 'chess', at(MON));
  set(plain, (s) => { s.coins = L.read(dressed).coins; });
  for (const [g, r] of [['sudoku', { result: 'win', daily: true }], ['target', { result: 'win', daily: true }], ['word', { result: 'win', extra: { guesses: 3 } }]]) {
    const a = L.note(plain, g, r, at(MON)), b = L.note(dressed, g, r, at(MON));
    assert.deepEqual(b, a, g);
  }
  assert.equal(L.read(dressed).coins, L.read(plain).coins);
});

test('clean: bad Phase 4 fields read safe', () => {
  const s = L.clean({ v: 1, pd: { sudoku: -4, nope: 3, chess: 'x', golf: 5000 }, pdd: { sudoku: 'bad' }, dn: 'z', late: { open: { sudoku: 'x', word: MON, target: MON }, done: { target: ['bad', MON, MON] } }, t: { lbuy: 9 } });
  assert.deepEqual(s.pd, { golf: D.PD_MAX }); assert.deepEqual(s.pdd, {}); assert.equal(s.dn, 0);
  assert.deepEqual(s.late, { open: { target: MON }, done: { target: [MON] } }); assert.equal(s.t.lbuy, D.LATE_BUY);
  assert.deepEqual(Object.keys(L.clean(JSON.parse(JSON.stringify(L.fresh())))).sort(), Object.keys(L.fresh()).sort());
});

test('every page that loads js/link-week.js loads js/link-town.js right after it; the 5 late pages load js/link-late.js', () => {
  const root = path.join(__dirname, '..');
  const pages = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name === 'node_modules' || f.name === 'tests' || f.name.startsWith('.')) continue;
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) pages.push(p);
    }
  })(root);
  let n = 0;
  for (const p of pages) {
    const h = fs.readFileSync(p, 'utf8');
    if (!/js\/link-week\.js"/.test(h)) continue;
    n++;
    assert.match(h, /js\/link-week\.js"><\/script>\s*<script (?:defer )?src="[./]*js\/link-town\.js"><\/script>/, path.relative(root, p));
  }
  assert.ok(n > 40, n + ' pages');
  for (const g of D.LATE_GAMES) assert.match(fs.readFileSync(path.join(root, 'games', g, 'index.html'), 'utf8'), /js\/link-late\.js"/, g);
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const f of ['js/link-town.js', 'js/link-late.js', 'js/town-art.js', 'js/town-ui.js', 'js/menu/town-card.js', 'js/passport-late.js', 'css/town.css', 'css/town-card.css', 'css/passport-late.css', 'town/index.html']) assert.ok(sw.includes("'./" + f + "'"), f);
});

test('town art: every kind at every stage and every wardrobe part draws an svg', () => {
  const A = require('../js/town-art.js');
  for (const k of A.KINDS) for (let s = 0; s <= 3; s++) assert.match(A.building(k, s, A.colours(2, '9')), /^<svg viewBox[^>]*>[\s\S]*<\/svg>$/, k + s);
  for (const w of D.WEAR) {
    const look = {}; look[w.id.split('.')[1]] = w.id;
    assert.ok(A.pip(look).length > A.pip({}).length, w.id + ' adds art');
  }
});
