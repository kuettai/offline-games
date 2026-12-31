// Linked games hub (v1.223.0): js/link.js and js/link-data.js. Pennies, caps, stamps, pages, Maths -> Snap / Spool,
// the Rewards box (claim, x hide and reshow), the switch, the shop, and the hook in js/stats.js.
// Design: offline-apps-design/linked-games/DESIGN.md section 7.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const D = require('../js/link-data.js');
const M = require('../js/mail.js');
const Menu = require('../js/menu.js');
const ROOT = path.join(__dirname, '..');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const D1 = '2026-12-27', D2 = '2026-12-28';
const win = (daily) => ({ result: 'win', daily: !!daily });
// v1.229.0: the festival week's group pays +1 on a first win (out.fb, tests/logic-link5.test.js); these count the Phase 1 pays.
const fb = (c) => (c && c.fb) || 0;

test('data: every menu game is on its page, with its stats ids', () => {
  const pages = D.PAGES.map((p) => p.id);
  assert.equal(D.GAMES.length, Menu.GAMES.length);
  for (const g of Menu.GAMES) {
    const row = D.GAMES.find((r) => r[0] === g.id);
    assert.ok(row && row[1] === g.group, g.id + ': its data line, on its page');
    // A Soon game (games/<id>/status.js, D.STATUS) counts nowhere yet: tests/logic-pipknights24.test.js.
    if (g.soon) { assert.ok(!L.BY_ID[g.id] && D.STATUS.includes(g.id), g.id + ': soon, not counted'); continue; }
    const o = L.BY_ID[g.id];
    assert.ok(o, g.id);
    assert.equal(o.page, g.group, g.id);
    assert.ok(pages.indexOf(g.group) >= 0, g.group);
    for (const s of g.stats || [g.id]) assert.equal(L.BY_STATS[s].id, g.id, s);
  }
  for (const it of D.ITEMS.concat(D.SHOP)) assert.ok(M.isId(it.box), it.box);
});

test('pennies: first win 1, daily 1 more, repeat 0, a loss 0, stamp once +5', () => {
  const st = mem();
  assert.equal(L.note(st, 'sudoku', { result: 'loss' }, at(D1)), null);
  const a = L.note(st, 'sudoku', win(false), at(D1));
  assert.equal(a.coins - fb(a), 1 + 5); assert.equal(a.stamp, true);
  assert.equal(fb(a), 1, '2026-12-27 is Grids Week');
  const b = L.note(st, 'sudoku', win(true), at(D1));
  assert.equal(b.coins, 1); assert.equal(b.stamp, false);
  assert.equal(L.note(st, 'sudoku', win(true), at(D1)), null, 'a second daily the same day pays nothing');
  assert.equal(L.note(st, 'sudoku', win(false), at(D1)), null);
  const s = L.read(st);
  assert.equal(s.coins, 8); assert.equal(s.t.coins, 3); assert.equal(s.stamps.sudoku, D1);
  assert.deepEqual(s.dsticks.sudoku, [D1]);
  const c = L.note(st, 'sudoku', win(false), at(D2));
  assert.equal(c.coins, 1, 'a new day pays the first win again (Pictures Week now: no bonus for Sudoku)');
  assert.equal(L.read(st).t.coins, 1, 'the tally resets');
});

test('pennies: the 20 a day cap; stamps and pages on top', () => {
  const st = mem(), s = L.fresh();
  s.day = s.hi = D1; s.t.coins = 19;
  st.setItem(L.KEY, JSON.stringify(s));
  const a = L.note(st, 'word', win(true), at(D1));
  assert.equal(a.coins, 5 + 1, 'stamp 5 + 1 left under the cap');
  assert.equal(L.read(st).t.coins, 20);
  const b = L.note(st, 'hive', win(true), at(D1));
  assert.equal(b.coins, 5, 'only the stamp');
});

// v1.227.0: Weekly Tour tasks pay on top (tests/logic-link3.test.js); these tests count the Phase 1 pays only.
const p1 = (c) => c.coins - (c.tour || []).length * 2 - (c.tourAll ? 10 : 0) - fb(c);

test('pennies: 3 dailies on one page +3, a full page +15 once', () => {
  const st = mem();
  for (const id of ['nonogram', 'dotlanes']) L.note(st, id, win(true), at(D1));
  L.note(st, 'pippicnic', win(false), at(D1));   // v1.265.0: Pip Picnic is on the page too (no daily)
  L.note(st, 'piptints', win(false), at(D1));    // v1.313.0: Pip Tints too (no daily)
  const c = L.note(st, 'spotdiff', win(true), at(D1));
  assert.equal(c.page, 'pics');
  assert.equal(c.coins, 5 + 15 + 1 + 1 + 3);
  assert.equal(L.read(st).pages.pics, D1);
  assert.equal(p1(L.note(st, 'spotdiff', win(false), at(D2))), 1, 'the page pays once');
});

test('maths: 1st daily -> 1 Snap, 3rd different -> 1 Spool; same game twice no Spool; hidden-div and hidden-mul are one game', () => {
  const st = mem();
  const a = L.note(st, 'target', win(true), at(D1));
  assert.equal(a.snap, 1); assert.equal(a.spool, 0);
  assert.equal(L.read(st).wait.snap, 1);
  assert.equal(L.note(st, 'target', win(true), at(D1)), null);
  const b = L.note(st, 'hidden-div', win(true), at(D1));
  assert.equal(b.snap, 0, 'one Snap a day');
  assert.equal(L.note(st, 'hidden-mul', win(true), at(D1)), null, 'Hidden Sums counts once');
  assert.equal(L.read(st).wait.spool, undefined);
  const c = L.note(st, 'letters', win(true), at(D1));
  assert.equal(c.spool, 1);
  assert.deepEqual(L.read(st).wait, { snap: 1, spool: 1 });
  assert.equal(L.note(st, 'fractions', win(true), at(D1)).spool, 0, 'one Spool a day');
  assert.equal(L.todayOf(L.read(st), at(D1)).maths, 4);
  // Not a daily: no Snap. Another day: Snap again.
  assert.equal(L.note(st, 'anglehunt', win(false), at(D2)).snap, 0);
  assert.equal(L.note(st, 'anglehunt', win(true), at(D2)).snap, 1);
  assert.equal(L.read(st).wait.snap, 2);
});

test('maths: Snap and Spool still come at the Penny cap', () => {
  const st = mem(), s = L.fresh();
  s.day = s.hi = D1; s.t.coins = 20; s.stamps = { target: D1, letters: D1, barmodels: D1 };
  st.setItem(L.KEY, JSON.stringify(s));
  for (const id of ['target', 'letters']) L.note(st, id, win(true), at(D1));
  const c = L.note(st, 'barmodels', win(true), at(D1));
  assert.equal(p1(c), 0); assert.equal(c.spool, 1);
});

test('clock set back pays nothing until it passes the latest day', () => {
  const st = mem();
  L.note(st, 'golf', win(true), at(D2));
  assert.equal(L.note(st, 'spider', win(true), at(D1)), null);
  assert.equal(L.read(st).stamps.spider, undefined);
  assert.ok(L.note(st, 'spider', win(true), at(D2)));
});

test('switch off: pays nothing, keeps coins, stamps and items; on again pays from then', () => {
  const st = mem();
  L.note(st, 'target', win(true), at(D1));
  const was = L.read(st);
  assert.ok(L.setOn(st, false));
  assert.equal(L.isOn(st), false);
  assert.equal(L.note(st, 'letters', win(true), at(D1)), null);
  const s = L.read(st);
  assert.equal(s.coins, was.coins); assert.deepEqual(s.wait, was.wait); assert.equal(s.stamps.letters, undefined);
  assert.equal(L.cardShown(s, at(D1)), false, 'off hides the card');
  assert.equal(L.buy(st, 'snap', at(D1)).why, 'off');
  L.setOn(st, true);
  assert.equal(L.note(st, 'letters', win(true), at(D1)).stamp, true);
});

test('claim: posts to the mail box, empties wait; Claim all; a failed post keeps the item', () => {
  const st = mem();
  L.note(st, 'target', win(true), at(D1));
  for (const id of ['letters', 'barmodels']) L.note(st, id, win(true), at(D1));
  let s = L.read(st);
  assert.equal(L.waiting(s), 2);
  assert.deepEqual(L.rows(s).map((r) => r.kind).slice(0, 2), ['item', 'item']);
  assert.equal(L.rows(s)[0].id, 'spool', 'newest first');
  assert.deepEqual(L.claim(st, 'snap', at(D1)), { snap: 1 });
  assert.equal(M.peek(st, 'pipswapsnap'), 1);
  assert.equal(L.read(st).wait.snap, undefined);
  assert.deepEqual(L.claim(st, 'all', at(D1)), { spool: 1 });
  assert.equal(M.peek(st, 'pipswapspool'), 1);
  s = L.read(st);
  assert.equal(L.waiting(s), 0); assert.equal(s.seen, s.seq, 'all claimed clears the rows');
  assert.deepEqual(L.rows(s), []);
  // Storage refuses the mail write: nothing is lost.
  L.note(st, 'target', win(true), at(D2));
  const bad = Object.assign({}, st, { setItem: (k, v) => { if (k === M.KEY) throw new Error('full'); st.setItem(k, v); } });
  assert.deepEqual(L.claim(bad, 'all', at(D2)), {});
  assert.equal(L.read(st).wait.snap, 1);
  // Pip Farm's box is untouched by all this.
  M.send(st, 'pipswap', 1);
  L.claim(st, 'all', at(D2));
  assert.equal(M.peek(st, 'pipswap'), 1);
});

test('auto-claim on Pip Swap open: claim(store, "pipswap") takes what waits for it, then Pip Swap reads its mail', () => {
  const st = mem();
  for (const id of ['target', 'letters', 'barmodels']) L.note(st, id, win(true), at(D1));
  assert.deepEqual(L.claim(st, 'pipswap', at(D1)), { snap: 1, spool: 1 });
  const I = require('../games/pipswap/items.js');
  const sv = { items: {} };
  assert.deepEqual(I.takeMail(sv, st, M), { snap: 1, spool: 1 });
  assert.deepEqual(sv.items, { snap: 1, spool: 1 });
  assert.equal(L.cardShown(L.read(st), at(D1)), false);
});

test('x hides the card for now; a new item or the next day shows it again; nothing is lost', () => {
  const st = mem();
  L.note(st, 'target', win(true), at(D1));
  assert.equal(L.cardShown(L.read(st), at(D1)), true);
  L.hide(st, at(D1));
  let s = L.read(st);
  assert.equal(L.cardShown(s, at(D1)), false);
  assert.equal(s.wait.snap, 1, 'still waits');
  assert.equal(L.cardShown(s, at(D2)), true, 'next day');
  for (const id of ['letters', 'barmodels']) L.note(st, id, win(true), at(D1));
  assert.equal(L.cardShown(L.read(st), at(D1)), true, 'a new item (the Spool)');
  L.hide(st, at(D1));
  L.note(st, 'golf', win(true), at(D1));
  assert.equal(L.cardShown(L.read(st), at(D1)), false, 'Pennies alone do not bring it back');
  L.claim(st, 'all', at(D1));
  assert.equal(L.cardShown(L.read(st), at(D2)), false, 'nothing waits');
});

test('shop: price, 3 a day, not enough coins, sent to the mail box', () => {
  const st = mem(), s = L.fresh();
  s.coins = s.life = 30; s.day = s.hi = D1;
  st.setItem(L.KEY, JSON.stringify(s));
  assert.equal(L.buy(st, 'nope', at(D1)).ok, false);
  assert.deepEqual(L.buy(st, 'spool', at(D1)), { ok: true, coins: 24, left: 2 });
  assert.equal(M.peek(st, 'pipswapspool'), 1);
  assert.equal(L.buy(st, 'moves3', at(D1)).ok, true);
  assert.equal(M.peek(st, 'pipswap'), 1);
  assert.equal(L.buy(st, 'snap', at(D1)).ok, true);
  assert.equal(L.buy(st, 'snap', at(D1)).why, 'cap');
  assert.equal(L.read(st).coins, 15);
  const t = L.read(st); t.coins = 3; st.setItem(L.KEY, JSON.stringify(t));
  assert.equal(L.buy(st, 'snap', at(D2)).why, 'coins');
});

test('bad saves read clean; the log keeps 40', () => {
  for (const raw of ['', 'x', '[]', '{"v":2}', JSON.stringify({ v: 1, coins: 'a', stamps: { zz: D1, word: 'no' }, wait: { snap: -1, bomb: 3 }, log: [1, { s: 1 }] })]) {
    const st = mem({ [L.KEY]: raw });
    const s = L.read(st);
    assert.equal(s.coins, 0); assert.deepEqual(s.stamps, {}); assert.deepEqual(s.wait, {}); assert.deepEqual(s.log, []);
    assert.equal(s.on, 1);
  }
  const st = mem();
  const s = L.fresh(); s.day = s.hi = D1;
  st.setItem(L.KEY, JSON.stringify(s));
  for (let i = 0; i < 60; i++) { const x = L.read(st); x.t.win = []; x.stamps = {}; st.setItem(L.KEY, JSON.stringify(x)); L.note(st, 'golf', win(false), at(D1)); }
  const y = L.read(st);
  assert.equal(y.log.length, 40);
  assert.equal(y.log[39].s, y.seq);
});

test('the hook in Stats.record pays through OGLink when the page loaded it', () => {
  global.OGLink = L;
  try {
    delete require.cache[require.resolve('../js/stats.js')];
    const S = require('../js/stats.js');
    const st = mem();
    S._setStorage(st);
    const out = S.record('target', { result: 'win', daily: true }, at(D1));
    assert.equal(out.link.snap, 1);
    assert.equal(L.read(st).stamps.target, D1);
    S._setStorage(null);
  } finally { delete global.OGLink; delete require.cache[require.resolve('../js/stats.js')]; }
});

// v1.251.3 game first (tools/defer-meta.js): on most game pages they load after the game, all deferred; a record made
// before js/link.js has run is paid at DOMContentLoaded (js/stats.js metaWait). So: all loaded, link-data before link.
test('every page that loads js/stats.js loads mail, and link-data then link', () => {
  const pages = [];
  (function walk(dir) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      if (f.isDirectory()) { if (!/^(node_modules|tests|tools|\.git)$/.test(f.name)) walk(path.join(dir, f.name)); }
      else if (f.name.endsWith('.html')) pages.push(path.join(dir, f.name));
    }
  })(ROOT);
  let n = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p, 'utf8'), i = html.search(/js\/stats\.js"/);
    if (i < 0) continue;
    n++;
    const at = (f) => html.indexOf('js/' + f + '.js"'), last = at('link');
    assert.ok(at('mail') >= 0 && at('link-data') >= 0 && at('link-data') < last, path.relative(ROOT, p) + ': mail, link-data, then link');
    if (last > i) assert.ok(/<script defer src="[^"]*js\/link\.js"/.test(html), path.relative(ROOT, p) + ': link.js after stats.js is deferred');
  }
  assert.ok(n >= 50, n + ' pages');
});
