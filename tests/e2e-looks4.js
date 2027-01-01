// Browser test for the Looks rows of Pip Parade, Pip Farm, Pip Swap and Bug Path (v1.261.0,
// offline-apps-design/new-ideas/looks-4/NOTES.md). At 390 and 320, light: each game's row (5 looks, the default on, a
// locked one says its task and price), an open look worn by a tap, saved in og.<game>.looks.v1 and kept after a reload,
// and drawn: Pip Swap buttons (the canvas reads the set), Bug Path tower boxes, the Pip Parade garland in the fight
// scene behind the units, Pip Farm field colours. Snow Week 2026 done: the Frost box is Ready and a tap claims it. The
// Collection lists the 4 games under Looks and sells one for Pennies. A locked look in the save goes back to the
// default. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-looks4.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { lkClick, lkWait, lkOpen } = require('./e2e-looks-util');   // skins L1: look rows live in the Looks sheet

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-looks4');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8650-8674').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60 }, x || {}));
const STATS = (o) => { const g = {}; Object.keys(o).forEach((k) => { g[k] = { played: o[k][0], won: o[k][1], streak: 0, bestStreak: 0, lastDay: null, best: {}, sums: {}, dist: {} }; }); return JSON.stringify({ v: 1, games: g }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      const cls = () => page.evaluate(() => document.documentElement.className);
      const seed = (o) => page.evaluate((o) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o);
      const shot = async (name, sel) => { if (!SHOTS) return; await sleep(250); const f = path.join(SHOTS, name + '-' + W + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };
      const row = async (g, kind, def) => {
        await lkWait(page, '.lk-page[data-look-game="' + g + '"] .lk-b');
        check(await page.locator('.lk-page .lk-b').count() === 5, tag + ' ' + g + ': a ' + kind + ' row of 5');
        check(await page.locator('.lk-page .lk-b[data-id="' + def + '"][aria-pressed="true"]').count() === 1, tag + ' ' + g + ': the default is on');
        await lkOpen(page);   // skins L1: the row is in the Looks sheet
        const sz = await page.evaluate(() => [...document.querySelectorAll('.lk-page .lk-b')].map((b) => Math.round(b.getBoundingClientRect().height)));
        check(sz.every((h) => h >= 44), tag + ' ' + g + ': taps 44 px (' + sz + ')');
      };
      await go(BASE);

      // 1. Pip Swap: Wood open by a World 1 boss win; Sweet locked says its task and price; tap Wood: worn, saved, drawn
      await seed({ 'og.link.v1': LINK(), 'og.pipswap.v1': JSON.stringify({ v: 2, best: { 141: { st: 2, sc: 10 } } }) });
      await go(BASE + 'games/pipswap/');
      await row('pipswap', 'Buttons', 'pipswap.buttons.classic');
      await lkClick(page, '.lk-page .lk-b[data-id="pipswap.buttons.sweet"]');
      check(/Sweet Shop: Beat a World 3 boss\. 0 of 1\. Or 25 Pennies/.test(await page.textContent('.lk-say')), tag + ' pipswap: a locked look says its task and price');
      check(await page.evaluate(() => PSArt.look()) === null, tag + ' pipswap: Classic: no set');
      await lkClick(page, '.lk-page .lk-b[data-id="pipswap.buttons.wood"]');
      check(/lk-buttons-wood/.test(await cls()) && (await get('og.pipswap.looks.v1')).buttons === 'wood', tag + ' pipswap: Wood worn and saved');
      check(await page.evaluate(() => PSArt.look() && PSArt.look().fx) === 'grain', tag + ' pipswap: the canvas draws the Wood set');
      check(await page.locator('.wsr.lk').first().evaluate((e) => getComputedStyle(e).flexDirection).catch(() => 'row') === 'row', tag + ' pipswap: the locked world line stays one row');
      check(await wide(), tag + ' pipswap: no sideways scroll');
      await shot('pipswap-row', '.lk-page');
      await page.reload();
      await lkWait(page, '.lk-page .lk-b[data-id="pipswap.buttons.wood"][aria-pressed="true"]');
      check(/lk-buttons-wood/.test(await cls()), tag + ' pipswap: kept after a reload');
      await page.click('#play-next'); await page.waitForSelector('#v-play:not([hidden])'); await sleep(400);
      await shot('pipswap-board', '#v-play');
      // a locked set in the save goes back to Classic
      await page.evaluate(() => localStorage.setItem('og.pipswap.looks.v1', '{"buttons":"sweet"}'));
      await go(BASE + 'games/pipswap/');
      await lkWait(page, '.lk-page .lk-b', { state: 'attached' });
      check(!/lk-buttons-/.test(await cls()) && /Sweet Shop buttons: beat a World 3 boss to keep it/.test(await page.textContent('.lk-say')), tag + ' pipswap: a locked set in the save goes back to Classic and says why');

      // 2. Bug Path: Picnic open by world 1; Snow Week 2026 done: Frost Ready, a tap claims and wears it; the board draws it
      const best = {}; for (let m = 1; m <= 5; m++) best[m] = { won: true, wave: 20, lives: 20 };
      await seed({ 'og.link.v1': LINK({ fy: { snow: 2026 }, own: { 'season.fest.snow': '2026-12-16' } }), 'og.bugpath.v2': JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1 }) });
      await go(BASE + 'games/bugpath/');
      await row('bugpath', 'Towers', 'bugpath.box.card');
      check(await page.locator('.lk-page .lk-b.ready[data-id="bugpath.box.frost"]').count() === 1, tag + ' bugpath: Snow Week 2026 done: Frost is Ready');
      check(await page.locator('.lk-page .lk-b.lock[data-id="bugpath.box.crane"]').count() === 1 && await page.locator('.lk-page .lk-b.lock[data-id="bugpath.box.picnic"]').count() === 0, tag + ' bugpath: Picnic open (world 1), Paper Crane locked');
      await lkClick(page, '.lk-page .lk-b[data-id="bugpath.box.frost"]');
      check(/lk-box-frost/.test(await cls()) && (await get('og.bugpath.looks.v1')).box === 'frost', tag + ' bugpath: Frost claimed, worn and saved');
      check(!!(await get('og.link.v1')).own['bugpath.box.frost'] && !!(await get('og.link.v1')).own['season.fest.snow'], tag + ' bugpath: owned, the sticker still owned');
      check(await wide(), tag + ' bugpath: no sideways scroll');
      await shot('bugpath-row', '.lk-page');
      await page.evaluate(() => {
        const U = BugPath.ui, B = BugPath; U.setMode('pick'); U.begin(1, ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling']);
        const s = U.s; s.gold = 5000; const near = [];
        for (let r = 1; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (s.pathTiles[c + ',' + r]) continue; let adj = 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.pathTiles[(c + dc) + ',' + (r + dr)]) adj++; if (adj) near.push([c, r]); }
        const want = ['pin', 'ink', 'sling', 'stamp', 'glue', 'pin'], step = Math.max(1, Math.floor(near.length / want.length));
        want.forEach((k, i) => { for (let j = 0; j < near.length; j++) { const q = near[(i * step + j) % near.length]; if (B.canBuild(s, q[0], q[1], null, k) && B.build(s, k, q[0], q[1])) break; } });
        U.draw(); const t = document.getElementById('toast'); if (t) t.style.visibility = 'hidden'; window.scrollTo(0, 0);
      });
      check(await page.evaluate(() => !!BPLooks.look() && BPLooks.look().fx === 'frost'), tag + ' bugpath: the board draws the Frost boxes');
      await shot('bugpath-board', '#board');

      // 3. Pip Parade: Paper Bunting open by 5 wins; the garland hangs in the fight scene, behind the units
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ pipparade: [8, 6] }) });
      await go(BASE + 'games/pipparade/');
      await row('pipparade', 'Garland', 'pipparade.garland.none');
      await lkClick(page, '.lk-page .lk-b[data-id="pipparade.garland.bunting"]');
      check(/lk-garland-bunting/.test(await cls()) && (await get('og.pipparade.looks.v1')).garland === 'bunting', tag + ' pipparade: Bunting worn and saved');
      check(await wide(), tag + ' pipparade: no sideways scroll');
      await shot('pipparade-row', '.lk-page');
      await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(0, 'light', 11, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null); window.PQUI.advance(4.6); });
      await sleep(250);
      const gar = await page.evaluate(() => { const sc = document.getElementById('scene'), g = sc.querySelector('.pq-gar'), kids = [...sc.children]; return g ? { svg: !!g.querySelector('svg path'), h: Math.round(g.getBoundingClientRect().height), w: Math.round(g.getBoundingClientRect().width), sw: sc.clientWidth, before: kids.indexOf(g) < kids.indexOf(document.getElementById('units')), after: kids.indexOf(g) > kids.indexOf(sc.querySelector('.floor')) } : null; });
      check(gar && gar.svg && gar.h === 44 && Math.abs(gar.w - gar.sw) < 2 && gar.before && gar.after, tag + ' pipparade: the garland spans the scene, after the floor and before the units (' + JSON.stringify(gar) + ')');
      await shot('pipparade-fight', '#scene');
      await page.evaluate(() => { localStorage.setItem('og.pipparade.looks.v1', '{"garland":"none"}'); });

      // 4. Pip Farm: Orchard open by 2 replants; the farm takes its colours
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ pipfarm: [2, 0] }) });
      await go(BASE + 'games/pipfarm/');
      await row('pipfarm', 'Field', 'pipfarm.field.meadow');
      const g0 = await page.evaluate(() => getComputedStyle(document.getElementById('farm')).backgroundColor);
      await lkClick(page, '.lk-page .lk-b[data-id="pipfarm.field.orchard"]'); await sleep(700);
      const g1 = await page.evaluate(() => getComputedStyle(document.getElementById('farm')).backgroundColor);
      check(/lk-field-orchard/.test(await cls()) && (await get('og.pipfarm.looks.v1')).field === 'orchard', tag + ' pipfarm: Orchard worn and saved');
      check(g0 === 'rgb(52, 226, 196)' && g1 === 'rgb(126, 224, 106)', tag + ' pipfarm: the field turns Orchard green (v1.296.0: Bold Pop, Meadow is mint) (' + g0 + ' -> ' + g1 + ')');
      check(await wide(), tag + ' pipfarm: no sideways scroll');
      await shot('pipfarm-row', '.lk-page');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot('pipfarm-farm', '#wrap');

      // 5. The Collection: the 4 games under Looks; buy Seashell buttons for 20 Pennies
      await seed({ 'og.link.v1': LINK({ coins: 30, life: 30 }) });
      await go(BASE + 'passport/#collection');
      await page.click('#cl-filt [data-f="looks"]');
      const txt = await page.textContent('#cl-list');
      check(['Pip Parade', 'Pip Farm', 'Pip Swap', 'Bug Path'].every((n) => txt.indexOf(n) >= 0), tag + ': Collection Looks lists the 4 games');
      check(await page.locator('#cl-list .cl-tile[data-id="pipswap.map.attic"]').count() === 0, tag + ': places stay out of Looks');
      await page.click('#cl-list [data-id="pipswap.buttons.shell"]');
      check(/a light-only game/.test(await page.textContent('#cl-sheet')), tag + ': the sheet says light only');
      await page.click('#cl-sheet [data-act="buy"]');
      const l = await get('og.link.v1');
      check(!!l.own['pipswap.buttons.shell'] && l.coins === 10, tag + ': Seashell bought for 20 (' + l.coins + ' left)');
      await page.click('#cl-sheet [data-act="x"]');
      await shot('collection', '#cl-list');
      await go(BASE + 'games/pipswap/');
      await lkWait(page, '.lk-page .lk-b[data-id="pipswap.buttons.shell"]:not(.lock)');
      check(true, tag + ': the bought look is open in Pip Swap');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-looks4: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
