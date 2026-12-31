// Browser test for Pip Suds. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pipsuds.js [outDir] [shotsDir]
// Plays through: menu card, start screen (30 levels, 1 open), a drag-to-aim shot, a pop, keys (aim, shoot, swap),
// reload + Continue, a win (level 2 opens, stars, Stats), a loss (past the line), Endless, at 390 and 320 px:
// no sideways scroll, board and tools on screen, offline, 0 outside requests, no errors.
// shotsDir: start / play / win at 390 and 320.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipsuds');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipsuds/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  const errors = [], outside = new Set();

  async function run(W, H) {
    const tag = W + 'px';
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + e));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
    context.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:' + PORT + '/')) outside.add(r.url()); });
    const S = () => page.evaluate(() => { const s = window.__pipsuds.state(); return s && { shots: s.shots, score: s.score, over: s.over, mode: s.mode, level: s.level, cur: s.cur, next: s.next, left: s.left, n: window.PipSuds.Grid.count(s.g) }; });
    // Level 1 is easy: a lucky drop can clear it early. Then play it again so the next step has a board.
    const fresh = async () => { if ((await S()).over) { await page.waitForSelector('#overlay.show'); await page.click('#ov-again'); await page.waitForSelector('#overlay:not(.show)', { state: 'attached' }); } };
    const idle = () => page.waitForFunction(() => !window.__pipsuds.busy(), null, { timeout: 8000 });
    const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '.png') }); };

    for (let i = 0; i < 20; i++) { const r = await page.goto(BASE).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
    if (W === 390) {
      await page.goto(BASE + '#categories');
      check(await page.isVisible('#g-quick a.card[href="games/pipsuds/"]') && (await page.textContent('a.card[href="games/pipsuds/"]')).includes('Pip Suds'), tag + ': menu: Pip Suds card in Quick games');
    }
    await page.goto(GAME);
    await page.waitForSelector('#lv-grid button.lv');
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), tag + ': page is controlled by the service worker');
    check(await page.locator('#lv-grid button.lv').count() === 30 && await page.locator('#lv-grid button.lv:not([disabled])').count() === 1, tag + ': start: 30 levels, 1 open');
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme-only')) === 'light', tag + ': light mode only');
    await shot('start');

    // ---- level 1: a drag shot ----
    await page.click('#lv-grid button.lv[data-n="1"]');
    await page.waitForSelector('#v-play:not([hidden])');
    const box = await page.locator('#cv').boundingBox();
    const fit = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, tb: document.querySelector('.tools').getBoundingClientRect().bottom, ih: innerHeight }));
    check(fit.sw <= fit.iw, tag + ': no sideways scroll');
    check(box.y + box.height <= H && fit.tb <= H + 1, tag + ': board and tools on screen (' + Math.round(box.y + box.height) + ', ' + Math.round(fit.tb) + ' of ' + H + ')');
    const s0 = await S();
    check(s0.mode === 'levels' && s0.level === 1 && s0.shots === 0, tag + ': level 1 starts');
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.45, { steps: 4 });
    await page.mouse.up();
    await idle();
    const s1 = await S();
    check(s1.shots === 1, tag + ': drag and let go shoots');
    // ---- a pop: find an angle that joins 2 of the current colour ----
    await fresh();
    const ang = await page.evaluate(() => {
      const P = window.PipSuds, G = P.Grid, st = window.__pipsuds.state();
      for (let d = 15; d <= 165; d += 1) {
        const t = P.Shot.trace(st.g, d), h = G.clone(st.g); G.set(h, t.r, t.c, st.cur);
        if (G.group(h, t.r, t.c).length >= 3) return d;
      }
      return -1;
    });
    check(ang > 0, tag + ': a popping angle exists');
    const before = await S();
    await page.evaluate((d) => window.__pipsuds.fire(d), ang);
    await idle();
    const s2 = await S();
    check(s2.score > before.score && s2.n < before.n + 1, tag + ': 3 of a colour pop (score ' + before.score + ' -> ' + s2.score + ')');
    // ---- keys ----
    await fresh();
    await page.focus('#cv');
    const a0 = await page.evaluate(() => window.__pipsuds.aim(90));
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
    check(a0 === 90 && await page.evaluate(() => window.__pipsuds.angle()) === 94, tag + ': Left key aims left (90 -> 94)');
    const k0 = await S();
    await page.keyboard.press('s');
    const k1 = await S();
    check(k1.cur === k0.next && k1.next === k0.cur, tag + ': S swaps the next bubble');
    await page.keyboard.press('Space');
    await idle();
    check((await S()).shots === k0.shots + 1, tag + ': Space shoots');
    await shot('play');
    // ---- reload: back on the same board ----
    if ((await S()).over) { await fresh(); await page.evaluate(() => window.__pipsuds.fire(100)); await idle(); }
    const r0 = await S();
    await page.reload();
    await page.waitForSelector('#v-play:not([hidden])');
    const r1 = await S();
    check(r1.shots === r0.shots && r1.score === r0.score && r1.cur === r0.cur, tag + ': reload goes on with the same board');
    await page.click('#to-levels');
    check(await page.isVisible('#m-continue') && (await page.textContent('#m-continue')).includes('Level 1'), tag + ': Continue on the start screen');
    await page.click('#m-continue');
    await page.waitForSelector('#v-play:not([hidden])');
    // ---- a win: leave two of the current colour, shoot the third ----
    const wa = await page.evaluate(() => {
      const P = window.PipSuds, G = P.Grid, st = window.__pipsuds.state();
      st.g = G.make(0); G.ensure(st.g, 0); st.g.rows[0][0] = st.cur; st.g.rows[0][1] = st.cur; st.next = st.cur;
      return P.Shot.angleTo(G.cx(st.g, 0, 2), G.cy(st.g, 0));
    });
    await page.evaluate((d) => window.__pipsuds.fire(d), wa);
    await page.waitForSelector('#overlay.show', { timeout: 5000 });
    check((await page.textContent('#ov-title')).includes('Clean'), tag + ': cleared board: Clean!');
    check(await page.locator('#ov-stars i').count() === 3 && await page.isVisible('#ov-next'), tag + ': stars and Next level');
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipsuds.v1')));
    check(sv.open === 2 && sv.stars[1] >= 1 && !sv.cur, tag + ': level 2 opens, stars saved');
    const stats = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.pipsuds; });
    check(stats && stats.won >= 1 && stats.played === stats.won, tag + ': Stats: every board so far cleared and counted');
    await shot('win');
    // ---- next level, then a loss ----
    await page.click('#ov-next');
    await page.waitForSelector('#overlay:not(.show)', { state: 'attached' });
    check((await S()).level === 2, tag + ': Next level plays level 2');
    await page.evaluate(() => {
      const P = window.PipSuds, G = P.Grid, st = window.__pipsuds.state();
      st.g.drop = G.LIMIT - 1 - G.lowest(st.g); st.left = 1; st.cur = 5; st.next = 5;
    });
    await page.evaluate(() => window.__pipsuds.fire(90));
    await page.waitForSelector('#overlay.show', { timeout: 5000 });
    check((await page.textContent('#ov-title')).includes('Too low') && !(await page.isVisible('#ov-next')), tag + ': past the line: Too low!, no Next');
    await page.click('#ov-close');
    // ---- endless ----
    await page.click('#m-endless');
    await page.waitForSelector('#v-play:not([hidden])');
    for (let i = 0; i < 4; i++) { await page.evaluate((d) => window.__pipsuds.fire(d), 50 + i * 25); await idle(); }
    const e1 = await S();
    check(e1.mode === 'endless' && e1.shots === 4 && (await page.textContent('#mode-lbl')) === 'Endless', tag + ': Endless plays');
    // ---- offline ----
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('#v-play:not([hidden])');
    await page.evaluate((d) => window.__pipsuds.fire(d), 80); await idle();
    check((await S()).shots === 5, tag + ': offline: reloads and plays');
    await context.setOffline(false);
    await context.close();
  }

  try {
    await run(390, 664);
    await run(320, 568);
  } catch (e) {
    check(false, 'crashed: ' + (e && e.stack || e));
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? 'e2e-pipsuds: ' + failures + ' FAILED' : 'e2e-pipsuds: all passed');
  process.exit(failures ? 1 : 0);
})();
