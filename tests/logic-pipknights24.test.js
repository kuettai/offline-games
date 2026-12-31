// Pip Knights24 placeholder (v1.321.0): games/pipknights24/status.js is the one switch. While it says soon, Home
// marks the game "Soon" (no New, Continue or Recently played) and the Passport leaves it out of every count; once it
// says playable both take it in. A chapter release that flips it touches only games/pipknights24/ (the GAME lane).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ST = require('../games/pipknights24/status.js');
const Soon = require('../games/pipknights24/soon.js');
const { parseDiff, pick } = require('../tools/gate-pick.js');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
// Load the menu and the Passport fresh, with OGGameStatus set to `status` (or the real status.js when null).
function fresh(status) {
  for (const k of Object.keys(require.cache)) if (/[\\/]js[\\/](menu|link|collect|mail|menu[\\/])/.test(k) || /[\\/]js[\\/]menu[\\/]/.test(k)) delete require.cache[k];
  const keep = globalThis.OGGameStatus;
  if (status) globalThis.OGGameStatus = { pipknights24: status }; else delete globalThis.OGGameStatus;
  try {
    const Menu = require('../js/menu.js');
    const L = require('../js/link.js');
    require('../js/link-week.js'); require('../js/link-town.js'); require('../js/collect-data.js'); require('../js/link-collect.js');
    const B = require('../js/link-book.js');
    return { Menu, L, B };
  } finally { if (keep) globalThis.OGGameStatus = keep; else delete globalThis.OGGameStatus; }
}
const at = (day) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 10);

test('status.js: soon, no chapter out, the page says Chapter 1 coming soon', () => {
  assert.strictEqual(ST.soon, true);
  assert.strictEqual(ST.chapters, 0);
  assert.deepStrictEqual(Soon.text(ST), { when: 'Chapter 1 coming soon', seats: '0 of 24 seats' });
  assert.strictEqual(Soon.text({ chapters: 1 }).when, 'Chapter 2 coming soon');
  assert.strictEqual((Soon.oak().match(/class="k24-seat"/g) || []).length, 24, 'the Round Oak has 24 seats');
  // A flip must not read as a Linked games line to tools/gate-pick.js (LINK_HOOK): status.js names no such hook.
  assert.ok(!/\bOG(Link|Passport)\w*|js\/(link|passport)|\bpassport\b/i.test(fs.readFileSync(path.join(ROOT, 'games/pipknights24/status.js'), 'utf8')));
});

test('menu: Soon state from status.js (Soon tag, no New, Continue or Recently played)', () => {
  const { Menu } = fresh(null);
  const g = Menu.GAMES.find((x) => x.id === 'pipknights24');
  assert.ok(g && g.group === 'adventure' && g.soon === true && g.sub === ST.sub);
  assert.strictEqual(Menu.isNew('pipknights24'), false);
  assert.strictEqual(g.open(() => ({ ch: 1, heroes: { a: { lv: 3 } }, party: ['a'] })), null);
  assert.ok(!Menu.recentGames({ pipknights24: 5, sudoku: 3 }).some((x) => x.game.id === 'pipknights24'));
  assert.ok(Menu.recentGames({ pipknights24: 5, sudoku: 3 }).some((x) => x.game.id === 'sudoku'));
  assert.strictEqual(Menu.GAMES.filter((x) => x.soon).length, 1, 'only Knights24 is Soon');
  // A new phone that opened the Coming soon page first: Home's first list does not pin it.
  const keep = globalThis.localStorage, d = { 'og.recent.v1': JSON.stringify({ pipknights24: 9, sudoku: 3 }) };
  globalThis.localStorage = { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, key: (i) => Object.keys(d)[i], get length() { return Object.keys(d).length; } };
  try { assert.ok(!Menu.mine().includes('pipknights24') && Menu.mine().includes('sudoku'), Menu.mine().join()); } finally { globalThis.localStorage = keep; }
});

test('Passport while soon: Knights24 is in no page, stamp, town lot or Book line', () => {
  const { L, B } = fresh(null);
  assert.ok(!L.BY_ID.pipknights24 && !L.BY_STATS.pipknights24);
  assert.ok(!L.PAGE_OF.adventure.includes('pipknights24'));
  assert.ok(!L.GAMES.some((r) => r[0] === 'pipknights24'));
  assert.ok(L.DATA.GAMES.some((r) => r[0] === 'pipknights24'), 'the data line is there, final');
  const st = mem();
  assert.strictEqual(L.note(st, 'pipknights24', { result: 'win', score: 3, level: 'all' }, at('2027-01-02')), null, 'a record pays nothing');
  assert.ok(!B.links().some((x) => (x.from || []).includes('pipknights24')), 'no Book line');
});

test('Passport: a save with the full Adventure page today stays complete, and a new last stamp still fills it', () => {
  const { L } = fresh(null);
  const adv = L.PAGE_OF.adventure.slice();
  // A save made before the placeholder: every Adventure stamp and the page.
  const s = L.fresh(); adv.forEach((g) => { s.stamps[g] = '2026-12-30'; }); s.pages.adventure = '2026-12-30'; s.day = s.hi = '2026-12-30';
  const st = mem({ [L.KEY]: JSON.stringify(s) });
  const r = L.read(st);
  assert.strictEqual(r.pages.adventure, '2026-12-30', 'the page stays complete');
  assert.strictEqual(L.PAGE_OF.adventure.filter((g) => r.stamps[g]).length, L.PAGE_OF.adventure.length, 'every stamp on the page is got');
  // A player one stamp short: the last one fills the page, Knights24 is not needed.
  const last = adv.filter((g) => !(L.DATA.STAMP_ONLY || []).includes(g)).pop();
  const t = L.fresh(); adv.forEach((g) => { if (g !== last) t.stamps[g] = '2026-12-30'; }); t.day = t.hi = '2026-12-30';
  const st2 = mem({ [L.KEY]: JSON.stringify(t) });
  const stats = Object.keys(L.BY_STATS).find((k) => L.BY_STATS[k].id === last);
  const out = L.note(st2, stats, { result: 'win', score: 1, level: 'all' }, at('2027-01-02'));
  assert.ok(out && out.stamp && out.page === 'adventure', 'page filled by ' + last + ': ' + JSON.stringify(out));
});

test('later: status.js playable puts Knights24 in the menu (New, Continue) and on the Adventure page', () => {
  const open = (get) => { const s = get('og.pipknights24.v1'); return s ? { code: 'Chapter ' + s.ch, time: 'Lv 3' } : null; };
  const { Menu, L } = fresh({ soon: false, chapters: 1, sub: 'Chapter 1: the Mist Fen.', open });
  const g = Menu.GAMES.find((x) => x.id === 'pipknights24');
  assert.ok(!g.soon && g.sub === 'Chapter 1: the Mist Fen.' && g.open === open);
  assert.ok(L.BY_ID.pipknights24 && L.PAGE_OF.adventure.includes('pipknights24') && L.BY_STATS.pipknights24);
  const out = L.note(mem(), 'pipknights24', { result: 'win', score: 3, level: 'all' }, at('2027-01-02'));
  assert.ok(out && out.stamp, 'its first chapter gives the stamp');
  fresh(null);   // back to the real status for the other tests in this process
});

test('pages: every page with the Passport loads status.js before js/link-data.js; Home before the menu; all precached', () => {
  const html = execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  let n = 0;
  for (const f of html) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), ld = s.indexOf('js/link-data.js"');
    if (ld < 0) continue;
    n++;
    const at = s.search(/src="(?:\.\.\/)*(?:games\/pipknights24\/)?status\.js"|src="[^"]*games\/pipknights24\/status\.js"/);
    assert.ok(at >= 0 && at < ld, f + ': games/pipknights24/status.js before js/link-data.js');
  }
  assert.ok(n >= 60, 'pages with the Passport: ' + n);
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(home.indexOf('games/pipknights24/status.js') < home.indexOf('js/menu/games.js'));
  ['', 'hooks.js', 'index.html', 'status.js', 'soon.js', 'soon.css'].forEach((p) => assert.ok(sw.includes("'./games/pipknights24/" + p + "'"), 'precache ' + p));
});

test('gate-pick: flipping status.js to playable (and a version bump) is the GAME lane', () => {
  const diff = [
    'diff --git a/games/pipknights24/status.js b/games/pipknights24/status.js', '--- a/games/pipknights24/status.js', '+++ b/games/pipknights24/status.js',
    '@@ -11 +11 @@', '-    soon: true,', '+    soon: false,',
    'diff --git a/sw.js b/sw.js', '--- a/sw.js', '+++ b/sw.js', '@@ -8 +8 @@', "-const CACHE_VERSION = 'v1.321.0';", "+const CACHE_VERSION = 'v1.322.0';", ''
  ].join('\n');
  const p = pick(parseDiff(diff), {});
  assert.strictEqual(p.lane, 'GAME', JSON.stringify(p.why));
  assert.deepStrictEqual(p.games, ['pipknights24']);
});
