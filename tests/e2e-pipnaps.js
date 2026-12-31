// Browser test for Pip Naps. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8600-8624 node tests/e2e-pipnaps.js [outDir] [shotsDir]
// Plays through: menu card, a board code = the rules' board, tap X -> clear (hearts kept), double-tap a cat,
// a wrong cat (heart, red X), Hint, Clear X, Pause, reload + Continue, a win (the answer), a loss (3 wrong cats),
// Same board again, Medium / Hard sizes, Daily (+ ?daily), a bad code, keys, 390 and 320 px, offline, 0 outside requests, no errors.
// shotsDir: start / mid / win at 390 and 320, light and dark.
// Port: E2E_PORTS range (default 8700-8799), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipnaps');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const C = require('../games/pipnaps/logic/pipnaps.js');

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
const answer = (code) => { const b = C.create(code); return b.sol.map((c, r) => r * b.n + c); };
const notAnswer = (code) => { const a = new Set(answer(code)), b = C.create(code); return [...Array(b.n * b.n).keys()].filter((i) => !a.has(i)); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipnaps/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // buttons in the More sheet stay clickable by id
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const attr = async (a) => page.getAttribute('#board', a);
  const mark = async (i) => Number(await page.getAttribute(`rect.cell[data-i="${i}"]`, 'data-mark'));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.pipnaps.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.pipnaps || null; });
  const tap = async (i) => { await page.click(`rect.cell[data-i="${i}"]`, { force: true }); await page.waitForTimeout(400); };
  const doubleTap = async (i) => { await page.dblclick(`rect.cell[data-i="${i}"]`, { force: true }); await page.waitForTimeout(400); };
  const cat = async (i) => { await doubleTap(i); };
  const playCode = async (c) => { await page.fill('#code-in', c); await page.click('#play-code'); };

  // ---- menu first, so the service worker is installed; then the game ----
  for (let i = 0; i < 20; i++) {
    const r = await page.goto(BASE).catch(() => null);
    if (r && r.ok()) break;
    await new Promise((r2) => setTimeout(r2, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // a new game's card is in Categories, not on the front page
  check(await page.isVisible('#g-grids a.card[href="games/pipnaps/"]') && (await page.textContent('a.card[href="games/pipnaps/"]')).includes('Pip Naps'), 'menu: Pip Naps card in Categories (Number grids)');
  await page.goto(GAME + 'index.html');
  await page.waitForSelector('rect.cell');
  await page.goto(GAME);
  await page.waitForSelector('rect.cell');
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');
  check(await page.locator('rect.cell').count() === 25 && /^E-\d{5}$/.test(await page.textContent('#code')), 'a new Easy board: 5 x 5, E- code');
  check(await page.locator('#hearts svg.full').count() === 3, '3 hearts');

  // ---- a board code; the board is the rules' board ----
  const CODE = 'E-30517';
  await playCode('e-30517');
  check((await page.textContent('#code')) === CODE, 'Play code: ' + CODE);
  const shown = await page.$$eval('rect.cell', (rs) => rs.map((r) => r.dataset.patch).join(''));
  check(shown === C.create(CODE).region.join(''), 'same code = same patches as the rules');
  const ans = answer(CODE), bad = notAnswer(CODE);

  // ---- tap: X then clear (no heart lost); double-tap: a cat; a tap clears the cat ----
  await tap(ans[0]);
  check(await mark(ans[0]) === C.X && await page.locator('path.mark-x').count() === 1, 'one tap: an X');
  check(await page.locator('#hearts svg.full').count() === 3 && (await attr('data-mistakes')) === '0', 'an X costs no heart');
  await tap(ans[0]);
  check(await mark(ans[0]) === C.EMPTY && await page.locator('path.mark-x').count() === 0, 'tap an X: clear, no mistake');
  check(await page.locator('#hearts svg.full').count() === 3 && (await attr('data-mistakes')) === '0', 'clearing an X keeps all 3 hearts');
  await doubleTap(ans[0]);
  check(await mark(ans[0]) === C.CAT && await page.locator('g.cat').count() === 1, 'double-tap: a cat, with no X left behind');
  check((await saved()).taps === 3, 'double-tap counts as one tap, not an X then a cat');
  check(await page.locator('circle.mark-dot').count() > 0, 'cells the cat rules out get a dot');
  await tap(ans[0]);
  check(await mark(ans[0]) === C.EMPTY && await page.locator('g.cat').count() === 0, 'tap a cat: clear');

  // ---- long press: a cat ----
  const lpBox = await page.locator(`rect.cell[data-i="${ans[0]}"]`).boundingBox();
  await page.mouse.move(lpBox.x + lpBox.width / 2, lpBox.y + lpBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await page.waitForTimeout(100);
  check(await mark(ans[0]) === C.CAT && await page.locator('#hearts svg.full').count() === 3, 'long press: a cat, no X on the way');
  await tap(ans[0]);
  check(await mark(ans[0]) === C.EMPTY, 'tap clears the long-press cat');

  // ---- a wrong cat: a heart, a red X, a red line ----
  await doubleTap(bad[0]);
  check(await mark(bad[0]) === C.X && await page.locator('path.mark-x.wrong').count() === 1, 'a wrong cat turns into a red X');
  check(await page.locator('#hearts svg.full').count() === 2 && (await attr('data-mistakes')) === '1', 'it costs a heart');
  check((await page.getAttribute('#msg', 'class')).includes('oops'), 'the message says so, in red');
  await tap(bad[0]);
  check(await mark(bad[0]) === C.X, 'a red X stays');

  // ---- Hint and Clear X ----
  await tap(ans[1]);  // an X on an answer cell: the hint takes it off first
  await page.click('#hint');
  check(await mark(ans[1]) === C.EMPTY && (await page.textContent('#msg')).startsWith('Hint:'), 'Hint: a wrong X comes off first, with a reason');
  await page.click('#hint');
  check((await page.textContent('#msg')).startsWith('Hint:') && await page.locator('rect.cell.hint').count() === 1, 'Hint: the next step is marked and explained');
  const xi = bad.find((i) => i !== bad[0]);
  if (await mark(xi) === C.EMPTY) await tap(xi);
  await page.click('#clear');
  check(await mark(xi) === C.EMPTY && await mark(bad[0]) === C.X, 'Clear X: your Xs go, the red one stays');

  // ---- keys ----
  await page.focus('#board');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('x');
  if (await mark(1) !== C.X) await page.keyboard.press('x');
  check(await mark(1) === C.X, 'keys: arrow + X marks a cell');
  await page.keyboard.press(' ');
  check(await mark(1) === C.EMPTY, 'keys: Space clears an X like a tap');
  await page.keyboard.press(' ');
  check(await mark(1) === C.X, 'keys: Space on an empty cell marks an X');
  await page.keyboard.press('x');
  check(await mark(1) === C.EMPTY, 'keys: X clears it again');
  const kc = ans[0] % 5;
  for (let k = 1; k < kc; k++) await page.keyboard.press('ArrowRight');
  for (let k = 1; k > kc; k--) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('c');
  check(await mark(ans[0]) === C.CAT, 'keys: C places a cat');
  await page.keyboard.press(' ');
  check(await mark(ans[0]) === C.EMPTY, 'keys: Space on a cat clears it like a tap');
  await page.keyboard.press('c');
  check(await mark(ans[0]) === C.CAT, 'keys: C places a cat again');
  await page.keyboard.press('c');
  check(await mark(ans[0]) === C.EMPTY, 'keys: C clears a cat');

  // ---- Pause, reload, Continue ----
  await page.click('#pause');
  check(await page.isVisible('#panel') && (await page.textContent('#pn-text')).includes(CODE), 'Pause covers the board');
  await page.click('#resume');
  check(!(await page.isVisible('#panel')), 'Resume');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel'), 'P pauses');
  await page.keyboard.press('p');
  const marksBefore = (await saved()).marks;
  await page.reload(); await page.waitForSelector('rect.cell');
  check(await page.isVisible('#panel') && (await saved()).marks === marksBefore && (await attr('data-mistakes')) === '1', 'reload: the game is back, paused, hearts kept');
  await page.click('#resume');

  // ---- Exit: the menu shows Continue for Pip Naps ----
  await page.click('a[data-exit]');
  await page.waitForURL((u) => u.href === BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue').catch(() => '')).includes('Pip Naps'), 'menu: Continue row for Pip Naps');
  await page.goto(GAME); await page.waitForSelector('rect.cell');
  if (await page.isVisible('#panel')) await page.click('#resume');

  // ---- a win: every cat in its spot ----
  await playCode(CODE);
  for (const i of ans) await cat(i);
  check((await attr('data-result')) === 'win', 'every cat placed: a win');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'All asleep!' && /0 mistakes/.test(await page.textContent('#ov-text')), 'win box: "All asleep!" with mistakes and hints');
  check((await page.textContent('#ov-text')).includes('Fastest yet!'), 'the first win on a level says "Fastest yet!", not "Fastest: 0:00."');
  const hadFx = await page.evaluate(() => !!document.querySelector('canvas.fx-canvas'));
  check(hadFx, 'the win threw confetti');
  let s = await stats();
  check(s && s.played === 1 && s.won === 1 && s.best.easy && s.best.easy.timeMs > 0, 'Stats: a win, best time on Easy');
  await page.screenshot({ path: path.join(OUT, 'win.png') });
  await page.click('#ov-again');
  check((await page.textContent('#code')) === CODE && (await attr('data-mistakes')) === '0' && !(await page.isVisible('#overlay')), 'Try again: the same board, fresh');
  check(await page.evaluate(() => !document.querySelector('canvas.fx-canvas')), 'Try again: the old confetti is gone (no fx canvas left over the new board)');
  for (const i of ans) await cat(i);
  await page.waitForSelector('#overlay.show');
  await page.click('#ov-close');
  check(!(await page.isVisible('#overlay')) && await page.isDisabled('#hint'), 'See board: the end board, no Hint');

  // ---- a loss: three wrong cats ----
  await playCode('M-01234');
  check(await page.locator('rect.cell').count() === 49, 'Medium code: 7 x 7');
  const bad2 = notAnswer('M-01234');
  for (const i of bad2.slice(0, 3)) { await doubleTap(i); }
  check((await attr('data-result')) === 'lose', 'three wrong cats: out of hearts');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'The nap is over', 'loss box');
  s = await stats();
  check(s.played === 3 && s.won === 2 && s.streak === 0, 'Stats: a loss ends the streak');
  await page.click('#ov-again');
  check((await page.textContent('#code')) === 'M-01234' && (await attr('data-mistakes')) === '0' && !(await page.isVisible('#overlay')), 'Same board again: hearts back');

  // ---- Hard, Daily, ?daily, a bad code ----
  await page.click('#lv-hard');
  check(/^H-\d{5}$/.test(await page.textContent('#code')) && await page.locator('rect.cell').count() === 81 &&
    (await page.getAttribute('#lv-hard', 'aria-pressed')) === 'true', 'Hard: H- code, 9 x 9');
  await page.click('#daily');
  const dc = C.dailyCode('hard', new Date());
  check((await page.textContent('#code')) === dc && await page.isVisible('#daily-tag'), 'Daily: today\'s code ' + dc + ', Daily tag');
  await page.click('#lv-easy');
  check((await page.textContent('#code')) === C.dailyCode('easy', new Date()), 'Easy on a Daily: Easy daily');
  await page.click('#new');
  await page.goto(GAME + '?daily'); await page.waitForSelector('rect.cell');
  check((await page.textContent('#code')) === C.dailyCode('easy', new Date()) && await page.isVisible('#daily-tag'), '?daily opens today\'s board');
  await playCode('Z-1');
  check((await page.textContent('#code-err')).includes('M-04213'), 'a bad code: a plain error');

  // ---- 390 and 320 px, Hard (the smallest cells) ----
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: w === 320 ? 568 : 844 });
    await page.goto(GAME); await page.waitForSelector('rect.cell');
    if (await page.isVisible('#panel')) await page.click('#resume');
    await playCode('H-05555');
    const m = await page.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect(), c = document.querySelector('rect.cell').getBoundingClientRect();
      const btns = [...document.querySelectorAll('.tools .btn, .seg .btn, #pause, #play-code')].map((x) => x.getBoundingClientRect()).filter((r) => r.height > 0);
      return { sw: document.documentElement.scrollWidth, bw: b.right, cell: c.width, minH: Math.min(...btns.map((r) => r.height)), right: Math.max(...btns.map((r) => r.right)) };
    });
    check(m.sw <= w && m.bw <= w && m.right <= w, `${w}px: nothing wider than the screen (page ${m.sw}, board ${Math.round(m.bw)})`);
    check(m.cell >= 30 && m.minH >= 44, `${w}px: 9 x 9 cells ${m.cell.toFixed(1)} px, buttons 44 px+`);
    const a = answer('H-05555')[4];
    await doubleTap(a);
    check(await mark(a) === C.CAT, `${w}px: double-tap places a cat`);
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
    try { await page.goto(url); await page.waitForSelector('rect.cell', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  if (await page.isVisible('#panel')) await page.click('#resume');
  await page.click('#new');
  const off = answer(await page.textContent('#code'))[0];
  await doubleTap(off);
  check(await mark(off) === C.CAT, 'offline: a new board and a cat');
  await context.setOffline(false);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  // ---- screenshots for review ----
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const srv2 = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 800));
    const code = 'M-04213', mid = C.create(code), a = answer(code), b = notAnswer(code);
    C.setMark(mid, a[0], C.CAT); C.setMark(mid, a[3], C.CAT); C.setMark(mid, b[b.length - 1], C.CAT);
    for (let k = 0; k < 4; k++) C.setMark(mid, b[k * 3 + 1], C.X);
    const win = C.create(code); a.forEach((i) => C.setMark(win, i, C.CAT));
    for (const w of [390, 320]) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: w === 320 ? 568 : 844 }, deviceScaleFactor: 2 });
        const pg = await ctx.newPage();
        for (const [name, st] of [['start', null], ['mid', mid], ['win', win]]) {
          await pg.goto(BASE + 'whatsnew/');  // not the game: its pagehide save would win
          await pg.evaluate(([t, o]) => {
            localStorage.setItem('og.theme.v1', t);
            localStorage.setItem('og.pipnaps.v1', JSON.stringify(o));
          }, [theme, Object.assign(C.encode(st || C.create(code)), { result: st ? st.result : null, recorded: true })]);
          await pg.goto(GAME); await pg.waitForSelector('rect.cell');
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
