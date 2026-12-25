// Browser test for Pip Swap tiers and bosses (v1.198.0, offline-apps-design/match3-game/tiers). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-tiers.js [outDir] [shotsDir]
// At 390 x 844, 320 x 568 and 844 x 390: the road rings each level by tier (10 easy, 5 medium, 5 hard) and branches to
// 2 bosses, shut until level 15 is won; winning level 10 opens the next world; a boss card (plum, 'Same board every
// try'); a boss in play (its look, the same board on Again, a belt that turns, a moth); a boss won from a saved game one
// swap short of its solver line (the boss panel, Next to Boss 2); an old v1 save keeps its stars. No side scroll, light
// only, 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-tiers');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const GAME = ORIGIN + SUB + 'games/pipswap/';
const KEY = 'og.pipswap.v1';
const E = require('../games/pipswap/pipswap.js');
const LINES = require('./data/pipswap-boss-lines.json');

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W0 = E.WORLDS[0];
const saveWith = (ids, extra) => JSON.stringify(Object.assign({ v: 2, best: Object.fromEntries(ids.map((n) => [n, { st: 2, sc: 5000 }])), open: {}, days: {}, cur: null, hint: false, tries: 1 }, extra || {}));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(o) {
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: 1, hasTouch: true,
      colorScheme: 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
    await page.addInitScript(([k, save]) => {
      if (!sessionStorage.getItem('ps-init')) { sessionStorage.setItem('ps-init', '1'); if (save) localStorage.setItem(k, save); }
    }, [KEY, o.save || null]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME + '?seed=7').catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => window.__pipswap);
    return { cx, page };
  }
  const S = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
  const idle = (page, t) => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: t || 8000 });
  const center = (page, i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
  const swap = async (page, a, b) => { const p = await center(page, a), q = await center(page, b); await page.touchscreen.tap(p[0], p[1]); await sleep(40); await page.touchscreen.tap(q[0], q[1]); await idle(page); };
  const noSide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const fits = (page) => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5 && b.left >= 0; });
  const shot = async (page, name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); } };

  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tag = W + 'x' + H;
    // ---- a new player: World 1's road by tier, bosses shut ----
    {
      const { cx, page } = await open({ W, H });
      await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
      const n = async (c) => page.locator('#worlds .node.' + c).count();
      check(await n('t-e') === 10 && await n('t-m') === 5 && await n('t-h') === 5 && await n('t-b') === 2, tag + ': 10 easy, 5 medium, 5 hard, 2 bosses on the road');
      check(await page.locator('#worlds .node.t-b[disabled]').count() === 2 && /win level 15 to open/.test(await page.getAttribute('#worlds .node.t-b', 'aria-label')), tag + ': bosses shut until 15, and say so');
      check(await page.locator('#worlds svg.tape path[stroke="#8a4fb8"]').count() === 1, tag + ': the boss branch is drawn');
      check(/1-10 easy/.test(await page.textContent('#wm-teach')), tag + ': the tier key');
      check(await noSide(page), tag + ': no side scroll on the road');
      await shot(page, 'road-new-' + tag);
      await cx.close();
    }
    // ---- level 10 won: World 2 opens; 15 won: the bosses open ----
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 10)) });
      check(!(await page.locator('.wcard[data-w="1"].locked').count()) && await page.locator('.wcard[data-w="2"].locked').count() === 1, tag + ': level 10 won opens World 2 (not 3)');
      await cx.close();
    }
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 15)) });
      await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
      check(await page.locator('#worlds .node.t-b:not([disabled])').count() === 2, tag + ': 15 won: both bosses open');
      await page.click(`#worlds .node[data-lv="${W0.boss[0]}"]`);
      check(await page.locator('#lcard.bc').count() === 1 && /Same board every try/.test(await page.textContent('#lcard')) && /Boss 1/.test(await page.textContent('#lcard h3')), tag + ': a boss card: plum, Boss 1, the same board every try');
      await shot(page, 'boss-card-' + tag);
      await page.click('#lc-go'); await page.waitForSelector('#v-play:not([hidden])');
      const s1 = await S(page);
      check(s1.id === W0.boss[0] && await page.locator('#v-play.bossplay').count() === 1 && /Boss 1/.test(await page.textContent('#lvl')), tag + ': in play: the boss look and its name');
      check(await fits(page), tag + ': the boss board fits');
      await shot(page, 'boss1-play-' + tag);
      // one swap: the outer ring turns (Spool Wheel)
      const B = E.level(W0.boss[0]).belt[0].path.map((q) => q[0] * 8 + q[1]);
      const line = LINES[W0.boss[0]];
      await swap(page, line[0][0], line[0][1]);
      const s2 = await S(page);
      check(s2.used === 1, tag + ': a swap played');
      const ref = E.start(E.level(W0.boss[0]), 1); E.move(ref, line[0][0], line[0][1]);
      check(B.every((i) => s2.p[i] === ref.p[i]) && s2.p.join() === ref.p.join(), tag + ': the page plays the boss exactly as the engine (belt turned, same drops)');
      await cx.close();
    }
    // ---- the moth boss: the same board on every try ----
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 15)) });
      await page.evaluate((n) => { window.PipSwapUI.startLevel(n); }, W0.boss[1]);
      await page.waitForSelector('#v-play:not([hidden])');
      const a = await S(page);
      check(a.p.filter((v) => v === E.MOTH).length === 2, tag + ': two moths on the board');
      await page.evaluate(() => { window.PipSwapUI.toMap(); });
      await page.evaluate((n) => { window.PipSwapUI.sv.cur = null; window.PipSwapUI.startLevel(n); }, W0.boss[1]);
      const b = await S(page);
      check(a.p.join() === b.p.join(), tag + ': a new try: the same board');
      await shot(page, 'boss2-play-' + tag);
      await cx.close();
    }
    // ---- a boss won: its panel, Next goes to Boss 2 ----
    {
      const id = W0.boss[0], line = LINES[id], g = E.start(E.level(id), 1);
      line.slice(0, -1).forEach((m) => E.move(g, m[0], m[1]));
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 20), { cur: g }) });
      await page.waitForSelector('#v-play:not([hidden])');
      const last = line[line.length - 1];
      await swap(page, last[0], last[1]);
      await page.waitForSelector('#overlay.show', { timeout: 15000 });
      check(await page.locator('#overlay.ov-boss').count() === 1 && /Boss beaten/.test(await page.textContent('#ov-title')), tag + ': the boss win panel');
      check((await page.textContent('#ov-next')).trim() === 'Boss 2' && !(await page.isHidden('#ov-next')), tag + ': Next goes to Boss 2');
      check(/1 of 2 bosses beaten/.test(await page.textContent('#ov-sm')), tag + ': bosses beaten in the world');
      const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipswap.v1')));
      check(sv.v === 2 && sv.best[id] && sv.best[id].st >= 1, tag + ': the boss win is saved');
      await shot(page, 'boss-win-' + tag);
      await cx.close();
    }
  }
  // ---- an old v1 save: every star kept by id, the bosses of a world past old level 15 open ----
  {
    const best = {}; for (let n = 1; n <= 20; n++) best[n] = { st: 1 + (n % 3), sc: 5000 };
    const { cx, page } = await open({ save: JSON.stringify({ v: 1, best, days: {}, cur: null, hint: true, tries: 1 }) });
    const total = Object.values(best).reduce((x, y) => x + y.st, 0);
    check((await page.textContent('#m-sum')).startsWith(total + ' of 462 stars'), 'v1 save: every star kept: ' + await page.textContent('#m-sum'));
    await page.click('.wcard[data-w="0"]');
    check(await page.locator('#worlds .node.t-b:not([disabled])').count() === 2 && await page.locator('#worlds .node.t-e[disabled], #worlds .node.t-m[disabled], #worlds .node.t-h[disabled]').count() === 0, 'v1 save: World 1 all open, its bosses too');
    await cx.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\ne2e-pipswap-tiers: ${failures} check(s) failed` : '\ne2e-pipswap-tiers: all checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
