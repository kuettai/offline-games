// Browser test for Hem In. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8600-8624 node tests/e2e-fence.js [outDir] [shotsDir]
// Plays through: board, a fence + the runner's step, Undo once, Pause, reload + Continue, a win (the bot's
// fences), a loss, Same board again, Hard, Daily (+ ?daily), a bad code, Exit + the menu's Continue,
// 390 and 320 px, offline, 0 outside requests. shotsDir: start / mid / win at 390 and 320, light and dark.
// Port: E2E_PORTS range (default 8700-8799), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-fence');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const F = require('../games/fence/fence.js');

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

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/fence/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const attr = async (a) => page.getAttribute('#board', a);
  const moves = async () => Number(await attr('data-moves'));
  const runner = async () => Number(await attr('data-runner'));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.fence.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.fence || null; });
  const tap = (i) => page.click(`polygon.hx[data-i="${i}"]`, { force: true });
  // The bot's next fence for the game as saved (the same rules as the page).
  const botNext = async () => { const st = F.decode(await saved()); return F.botPick(st); };
  const playCode = async (c) => { await page.fill('#code-in', c); await page.click('#play-code'); };

  // ---- menu first, so the service worker is installed; then the game ----
  for (let i = 0; i < 20; i++) {
    const r = await page.goto(BASE).catch(() => null);
    if (r && r.ok()) break;
    await new Promise((r2) => setTimeout(r2, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: a new game's card is in Categories, not on the front page
  check(await page.isVisible('#g-quick a.card[href="games/fence/"]') && (await page.textContent('a.card[href="games/fence/"]')).includes('Hem In'), 'menu: Hem In card in Categories');
  await page.goto(GAME + 'index.html');
  await page.waitForSelector('polygon.hx');
  await page.goto(GAME);
  await page.waitForSelector('polygon.hx');
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');
  check(await page.locator('polygon.hx[data-i]').count() === 121, 'board: 121 hexes');
  check(/^E-\d{5}$/.test(await page.textContent('#code')) && await page.locator('polygon.hx.fence.start').count() === 13, 'a new Easy board: E- code, 13 start fences');

  // ---- a board code; one fence; the runner steps ----
  await playCode('e-30517');
  check((await page.textContent('#code')) === 'E-30517', 'Play code: E-30517');
  const pin = F.create('E-30517').start;
  const shown = await page.$$eval('polygon.hx.fence.start', (ps) => ps.map((p) => +p.dataset.i).sort((a, b) => a - b));
  check(JSON.stringify(shown) === JSON.stringify(pin), 'same code = same board as the rules');
  check(await runner() === F.MID && (await page.textContent('#out')) === String(F.stepsOut(F.create('E-30517'))), 'runner in the middle; Steps out shown');
  const first = await botNext();
  await tap(first);
  const want = F.create('E-30517'); F.place(want, first);
  check(await moves() === 1 && await runner() === want.runner && F.nb(F.MID).includes(await runner()), 'a fence, then the runner steps next to the middle (as the rules say)');
  check(await page.isVisible(`polygon.hx.fence.last[data-i="${first}"]`), 'the new fence is marked');
  await tap(first);
  check(await moves() === 1, 'a tap on a fence does nothing');

  // ---- Undo once ----
  await playCode('E-30517');
  await tap(first);
  check(!(await page.isDisabled('#undo')), 'Undo is on after a fence');
  await page.click('#undo');
  check(await moves() === 0 && await runner() === F.MID && (await page.textContent('#undo-n')) === '0', 'Undo takes back the fence and the step');
  await tap(first);
  check(await page.isDisabled('#undo'), 'only one Undo a game');

  // ---- Pause, reload, Continue ----
  await page.click('#pause');
  check(await page.isVisible('#panel') && (await page.textContent('#pn-text')).includes('E-30517'), 'Pause covers the board');
  await page.click('#resume');
  check(!(await page.isVisible('#panel')), 'Resume');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel'), 'P pauses');
  await page.keyboard.press('p');
  const before = await runner();
  await page.reload(); await page.waitForSelector('polygon.hx');
  check(await page.isVisible('#panel') && await moves() === 1 && await runner() === before, 'reload: the game is back, paused');
  await page.click('#resume');

  // ---- Exit: the menu shows Continue for Hem In ----
  await page.click('a[data-exit]');
  await page.waitForURL((u) => u.href === BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue').catch(() => '')).includes('Hem In'), 'menu: Continue row for Hem In');
  await page.goto(GAME); await page.waitForSelector('polygon.hx');
  if (await page.isVisible('#panel')) await page.click('#resume');

  // ---- a win with the bot's fences ----
  await playCode('E-30517');
  for (let t = 0; t < 80 && !(await attr('data-result')); t++) await tap(await botNext());
  check((await attr('data-result')) === 'win', 'bot fences: the runner is hemmed in');
  await page.waitForSelector('#overlay.show');
  const won = await moves();
  check((await page.textContent('#ov-title')) === 'Hemmed in!' && (await page.textContent('#ov-text')).includes(won + ' fences'), 'win box: "Hemmed in!" with the fence count');
  let s = await stats();
  check(s && s.played === 1 && s.won === 1 && s.sums.fences === won && s.best.easy && s.best.easy.timeMs > 0, 'Stats: a win, fences, best time on Easy');
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.fence.best.v1')))).easy === won, 'fewest fences kept');
  await page.screenshot({ path: path.join(OUT, 'win.png') });
  await page.click('#ov-close');
  check(!(await page.isVisible('#overlay')) && await page.isDisabled('#undo'), 'See board: the end board, no Undo');

  // ---- a loss: fences far away ----
  await page.click('#new');
  for (let t = 0; t < 30 && !(await attr('data-result')); t++) {
    const st = F.decode(await saved());
    const far = [...Array(F.SIZE).keys()].filter((j) => F.canPlace(st, j)).pop();
    await tap(far);
  }
  check((await attr('data-result')) === 'lose', 'fences far away: it gets to the edge');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'It got away', 'loss box: "It got away"');
  s = await stats();
  check(s.played === 2 && s.won === 1 && s.streak === 0, 'Stats: a loss ends the streak');
  const lostCode = await page.textContent('#code');
  await page.click('#ov-again');
  check((await page.textContent('#code')) === lostCode && await moves() === 0 && !(await page.isVisible('#overlay')), 'Same board again');

  // ---- Hard, Daily, ?daily, a bad code ----
  await page.click('#lv-hard');
  check(/^H-\d{5}$/.test(await page.textContent('#code')) && await page.locator('polygon.hx.fence.start').count() === 9 &&
    (await page.getAttribute('#lv-hard', 'aria-pressed')) === 'true', 'Hard: H- code, 9 start fences');
  await page.click('#daily');
  const dc = F.dailyCode('hard', new Date());
  check((await page.textContent('#code')) === dc && await page.isVisible('#daily-tag'), 'Daily: today\'s code ' + dc + ', Daily tag');
  await page.click('#lv-easy');
  check((await page.textContent('#code')) === F.dailyCode('easy', new Date()), 'Easy on a Daily: Easy daily');
  await page.click('#new');
  await page.goto(GAME + '?daily'); await page.waitForSelector('polygon.hx');
  check((await page.textContent('#code')) === F.dailyCode('easy', new Date()) && await page.isVisible('#daily-tag'), '?daily opens today\'s board');
  await playCode('Z-1');
  check((await page.textContent('#code-err')).includes('E-04213'), 'a bad code: a plain error');

  // ---- 320 px ----
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: w === 320 ? 640 : 844 });
    await page.goto(GAME); await page.waitForSelector('polygon.hx');
    if (await page.isVisible('#panel')) await page.click('#resume');
    const m = await page.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect(), h = document.querySelector('polygon.hx').getBoundingClientRect();
      const btns = [...document.querySelectorAll('.tools .btn, .seg .btn, #pause, #play-code')].map((x) => x.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, bw: b.right, hex: h.width, minH: Math.min(...btns.map((r) => r.height)), right: Math.max(...btns.map((r) => r.right)) };
    });
    check(m.sw <= w && m.bw <= w && m.right <= w, `${w}px: nothing wider than the screen (page ${m.sw}, board ${Math.round(m.bw)})`);
    check(m.hex >= 23 && m.minH >= 44, `${w}px: hexes ${m.hex.toFixed(1)} px, buttons 44 px+`);
    const before2 = await moves();
    const st = F.decode(await saved());
    await tap(F.botPick(st));
    check(await moves() === before2 + 1, `${w}px: a tap places a fence`);
    await page.screenshot({ path: path.join(OUT, `play-${w}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- no outside requests ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const url of [GAME, GAME + 'index.html']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('polygon.hx', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  if (await page.isVisible('#panel')) await page.click('#resume');
  await page.click('#new');
  await tap(await botNext());
  check(await moves() === 1, 'offline: a new board and a fence');
  await context.setOffline(false);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  // ---- screenshots for review ----
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const srv2 = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 800));
    const mid = F.create('E-30517'); for (let t = 0; t < 4; t++) F.place(mid, F.botPick(mid));
    const win = F.create('E-30517'); F.botPlay(win);
    for (const w of [390, 320]) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2 });
        const pg = await ctx.newPage();
        for (const [name, st] of [['start', null], ['mid', mid], ['win', win]]) {
          await pg.goto(BASE + 'whatsnew/');  // not the game: its pagehide save would win
          await pg.evaluate(([t, o]) => {
            localStorage.setItem('og.theme.v1', t);
            localStorage.setItem('og.fence.v1', JSON.stringify(o || { code: 'E-30517', moves: [] }));
          }, [theme, st ? Object.assign(F.encode(st), { result: st.result, recorded: true }) : null]);
          await pg.goto(GAME); await pg.waitForSelector('polygon.hx');
          if (await pg.isVisible('#panel')) await pg.click('#resume');
          await pg.screenshot({ path: path.join(SHOTS, `${name}-${theme}-${w}.png`), fullPage: true });
        }
        await ctx.close();
      }
    }
    srv2.kill();
    console.log('shots in ' + SHOTS);
  }

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
