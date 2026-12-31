// Browser test for Pip Bricks. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8600-8624 node tests/e2e-pipbricks.js [outDir] [shotsDir]
// Plays through: menu card (Quick play), light only, Start + tap launch, a drag moves the bat, keys move it,
// a block breaks (score), a level clear (stars, Stats, next level opens), a loss (out of lives), Pause (button, P),
// reload + Continue on Home, Rising mode, 390 and 320 px (no sideways scroll), offline, 0 outside requests, no errors.
// shotsDir: start / mid / win at 390 and 320.
// Port: E2E_PORTS range (default 8700-8799), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipbricks');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 40; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A world with one brick right above a rising ball: the next frames break it and clear the level.
const ONE_LEFT = () => {
  const s = PipBricks.ui.s, b = s.bricks.filter((q) => q.kind !== 's')[0];
  s.bricks = [b];
  s.balls = [{ x: b.x + b.w / 2, y: b.y + b.h + 30, vx: 0, vy: -260, r: PipBricks.BALL_R, held: false, off: 0 }];
  s.launched = true;
  PipBricks.ui.set(s);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipbricks/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.pipbricks.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.pipbricks || null; });
  const world = () => page.evaluate(() => { const s = PipBricks.ui.s; return { mode: PipBricks.ui.mode, m: s.mode, level: s.level, score: s.score, lives: s.lives, x: s.pad.x, held: s.balls.some((b) => b.held), t: s.t, left: PipBricks.left(s), won: s.won, over: s.over }; });

  // ---- menu first, so the service worker is installed; then the game ----
  for (let i = 0; i < 20; i++) {
    const r = await page.goto(BASE).catch(() => null);
    if (r && r.ok()) break;
    await sleep(250);
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-quick a.card[href="games/pipbricks/"]') && (await page.textContent('a.card[href="games/pipbricks/"]')).includes('Pip Bricks'), 'menu: Pip Bricks card in Categories (Quick play)');
  await page.goto(GAME);
  await page.waitForSelector('#board');
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');
  check(await page.evaluate(() => document.documentElement.getAttribute('data-theme-only') === 'light'), 'light mode only');
  let w = await world();
  check(w.mode === 'ready' && w.m === 'levels' && w.level === 1 && w.lives === 3 && w.held && await page.isVisible('#panel'), 'a first visit: Level 1, ready panel, ball on the bat, 3 lives');
  check((await page.textContent('#pn-text')).includes('Drag'), 'the panel tells how to play');

  // ---- Start, tap to launch, drag the bat ----
  await page.click('#go');
  w = await world();
  check(w.mode === 'running' && w.held && !(await page.isVisible('#panel')), 'Start: running, ball still waits on the bat');
  const box = await page.locator('#board').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
  await page.mouse.down(); await page.mouse.up();
  await sleep(300);
  w = await world();
  check(!w.held && w.t > 0, 'a tap on the board launches the ball');
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.85);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.85, { steps: 3 });
  await sleep(250);
  w = await world();
  check(Math.abs(w.x - 320 * 0.25) < 30, 'a drag moves the bat under the finger (x ' + Math.round(w.x) + ')');
  await page.mouse.up();
  const x0 = (await world()).x;
  await page.keyboard.down('ArrowRight'); await sleep(350); await page.keyboard.up('ArrowRight');
  check((await world()).x > x0 + 40, 'Right arrow moves the bat');
  // let it play a few seconds: a block breaks
  for (let i = 0; i < 40 && (await world()).score === 0; i++) {
    await page.evaluate(() => { const s = PipBricks.ui.s, b = s.balls[0]; if (b && b.vy > 0) s.pad.x = Math.max(s.pad.w / 2, Math.min(320 - s.pad.w / 2, b.x)); });
    await sleep(150);
  }
  w = await world();
  check(w.score >= 10 && Number(await page.textContent('#score')) === w.score, 'a block breaks: score ' + w.score + ' shown');

  // ---- pause: the button and P ----
  await page.click('#pause');
  w = await world();
  const t1 = w.t; await sleep(300);
  check(w.mode === 'paused' && (await world()).t === t1 && await page.isVisible('#panel'), 'Pause stops the clock and shows the panel');
  await page.keyboard.press('p');
  check((await world()).mode === 'running', 'P resumes');
  await page.keyboard.press('p');
  check((await world()).mode === 'paused', 'P pauses');

  // ---- reload: the run is kept; Home offers Continue ----
  const sv = await saved();
  check(sv && sv.cur && sv.cur.level === 1 && sv.cur.score === w.score, 'paused run saved in og.pipbricks.v1');
  await page.goto(BASE);
  await page.waitForSelector('#mine');
  const cont = await page.locator('#continue-list a.continue[data-game="pipbricks"]').count();
  check(cont === 1, 'Home: Continue lists Pip Bricks');
  await page.goto(GAME); await page.waitForSelector('#board');
  w = await world();
  check(w.mode === 'paused' && w.score === sv.cur.score, 'reload: the same run, paused');
  await page.click('#go');

  // ---- clear the level: stars, Stats, Level 2 opens ----
  await page.evaluate(ONE_LEFT);
  await page.waitForFunction(() => PipBricks.ui.mode === 'win', null, { timeout: 5000 });
  check(await page.isVisible('#panel') && (await page.textContent('#pn-title')).includes('Level 1 clear'), 'level clear panel');
  check((await page.locator('#pn-stars .off').count()) === 0 && (await page.innerHTML('#pn-stars')).split('\u2605').length - 1 === 3, '3 stars with no life lost');
  let st = await stats();
  check(st && st.won === 1 && st.played === 1 && st.best.levels && st.best.levels.score === 1, 'Stats: a win, best level 1');
  check(!(await page.locator('.lvb[data-n="2"]').isDisabled()) && await page.locator('.lvb[data-n="3"]').isDisabled(), 'Level 2 opens, Level 3 still locked');
  await sleep(350);
  await page.click('#go');
  w = await world();
  check(w.level === 2 && w.mode === 'running' && w.lives === 3, 'Next level: Level 2');

  // ---- a loss: the last life falls ----
  await page.evaluate(() => { const s = PipBricks.ui.s; s.lives = 1; s.pad.x = 40; s.balls = [{ x: 280, y: 470, vx: 0, vy: 300, r: 7, held: false, off: 0 }]; s.launched = true; PipBricks.ui.set(s); });
  await page.waitForFunction(() => PipBricks.ui.mode === 'over', null, { timeout: 5000 });
  check((await page.textContent('#pn-title')).includes('Out of lives') && (await page.textContent('#go-label')) === 'Try again', 'out of lives: Try again');
  st = await stats();
  check(st.played === 2 && st.won === 1, 'Stats: the loss counts as played');
  await sleep(350);
  await page.click('#go');
  w = await world();
  check(w.level === 2 && w.lives === 3 && w.mode === 'running', 'Try again: Level 2 from the start');

  // ---- Rising ----
  await page.click('#m-rise');
  w = await world();
  check(w.m === 'rise' && w.mode === 'ready' && (await page.textContent('#lv')) === 'Rising', 'Rising mode: ready');
  await page.click('#go');
  await page.keyboard.press('Space');
  const rows0 = await page.evaluate(() => PipBricks.ui.s.rise.rows);
  await page.evaluate(() => { PipBricks.ui.s.rise.next = 0.05; });
  await sleep(400);
  check(await page.evaluate(() => PipBricks.ui.s.rise.rows) === rows0 + 1, 'Rising: a new row slides in');
  await page.evaluate(() => { const s = PipBricks.ui.s; while (PipBricks.lowest(s) < PipBricks.DANGER_Y) PipBricks.riseRow(s, true); s.score = 120; });
  await page.waitForFunction(() => PipBricks.ui.mode === 'over', null, { timeout: 5000 });
  check((await page.textContent('#pn-title')).includes('Run over'), 'Rising: a block at the red line ends the run');
  st = await stats();
  check(st.best.rise && st.best.rise.score >= 120 && (await saved()).rise >= 120, 'Rising best score in Stats and the save');
  check((await page.textContent('#rise-best')).includes('best'), 'Rising button shows the best');
  await page.click('#m-levels');
  check((await world()).m === 'levels', 'back to Levels');

  // ---- sizes: 390 and 320, no sideways scroll, the board fits ----
  for (const vw of [390, 320]) {
    await page.setViewportSize({ width: vw, height: vw === 320 ? 568 : 844 });
    await page.goto(GAME); await page.waitForSelector('#board'); await sleep(200);
    const m = await page.evaluate(() => { const r = document.getElementById('board').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, w: r.width, h: r.height, right: r.right }; });
    check(m.sw <= vw && m.right <= vw && Math.abs(m.h / m.w - 1.5) < 0.02, vw + ' px: board ' + Math.round(m.w) + ' x ' + Math.round(m.h) + ', no sideways scroll');
  }

  // ---- offline ----
  await context.setOffline(true);
  await page.goto(GAME); await page.waitForSelector('#board');
  await page.click('#go');
  check((await world()).mode === 'running', 'offline: the game loads and starts');
  await context.setOffline(false);

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  // ---- screenshots for review ----
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const vw of [390, 320]) {
      const ctx = await browser.newContext({ viewport: { width: vw, height: vw === 320 ? 568 : 844 }, deviceScaleFactor: 2 });
      const pg = await ctx.newPage();
      await pg.goto(GAME); await pg.waitForSelector('#board'); await sleep(300);
      await pg.screenshot({ path: path.join(SHOTS, `start-${vw}.png`) });
      await pg.evaluate(() => {
        const E = PipBricks, s = E.newGame('levels', 7, 5, PipBricksLevels);
        s.bricks.splice(30, 3); s.bricks.forEach((b, i) => { if (b.max > 1 && i % 3 === 0) b.hp = b.max - 1; });
        s.balls = [{ x: 200, y: 300, vx: -120, vy: -200, r: 7, held: false, off: 0 }, { x: 110, y: 250, vx: 150, vy: 180, r: 7, held: false, off: 0 }];
        s.pad.x = 150; s.drops.push({ x: 96, y: 210, k: 'multi' }); s.lives = 2; s.launched = true; s.score = 340;
        E.ui.set(s);
      });
      await sleep(120);
      await pg.click('#pause');
      await pg.evaluate(() => { document.getElementById('panel').hidden = true; });
      await pg.screenshot({ path: path.join(SHOTS, `mid-${vw}.png`) });
      await pg.click('#pause').catch(() => {});
      await pg.evaluate(() => { if (PipBricks.ui.mode !== 'running') document.getElementById('go').click(); });
      await pg.evaluate(ONE_LEFT);
      await pg.waitForFunction(() => PipBricks.ui.mode === 'win', null, { timeout: 5000 });
      await sleep(300);
      await pg.screenshot({ path: path.join(SHOTS, `win-${vw}.png`) });
      await ctx.close();
    }
    console.log('shots in ' + SHOTS);
  }

  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
