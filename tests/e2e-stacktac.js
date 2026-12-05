// Browser test for Cup Cover (two players, one device). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-stacktac.js [outDir] [shotsDir]
// shotsDir (optional): writes start / mid / win at 390 and 320 px, light and dark.
// Serves 127.0.0.1 on a random port 8700-8799 (never 8765, the local games app; never 8000).
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-stacktac');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const S = 0, M = 1, L = 2;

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
  for (let i = 0; i < 30; i++) {
    const p = 8700 + Math.floor(Math.random() * 100);
    if (p !== 8765 && await free(p)) return p;
  }
  throw new Error('no free port in 8700-8799');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/stacktac/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const sq = (i) => page.click(`.sq[data-i="${i}"]`);
  const res = (p, s) => page.click(`.res[data-p="${p}"][data-s="${s}"]`);
  const place = async (p, s, i) => { await res(p, s); await sq(i); };
  const moves = async () => Number(await page.getAttribute('#board', 'data-moves'));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.stacktac.v1')));
  const turn = () => page.textContent('#turn');
  const toast = () => page.textContent('.toast');
  const stats = () => page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('og.stats.v1') || 'null');
    return all && all.games.stacktac || null;
  });

  // ---- menu first, so the service worker is installed; then the game ----
  for (let i = 0; i < 20; i++) {
    const r = await page.goto(BASE).catch(() => null);
    if (r && r.ok()) break;
    await new Promise((r2) => setTimeout(r2, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  // Both addresses once while online, so the worker caches them (the integrator adds them to PRECACHE).
  await page.goto(GAME + 'index.html');
  await page.waitForSelector('.sq');
  await page.goto(GAME);
  await page.waitForSelector('.sq');
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');
  check((await turn()).includes('Player 1\u2019s turn') && await page.isVisible('#turn .mark.p1'), 'band: Player 1\u2019s turn with the dot marker');
  check(await page.locator('.sq').count() === 9 && await page.locator('#tray-bot .res').count() === 3 &&
    (await page.textContent('#tray-bot')).includes('×2'), '3 x 3 board, 3 sizes x 2 in each tray');
  const bandCol = await page.evaluate(() => getComputedStyle(document.getElementById('band')).borderBottomColor);
  await page.screenshot({ path: path.join(OUT, 'start.png') });

  // ---- a short game to a win: P1 takes the top row ----
  await place(1, S, 0);
  check(await moves() === 1 && (await turn()).includes('Player 2') && await page.isVisible('#turn .mark.p2'), 'after a move: Player 2\u2019s turn with the triangle');
  await page.waitForTimeout(400);
  check(await page.evaluate(() => getComputedStyle(document.getElementById('band')).borderBottomColor) !== bandCol, 'band edge changes colour with the turn');
  check(await page.getAttribute('.sq[data-i="0"]', 'class').then((c) => c.includes('last')), 'last move is marked');
  await place(2, S, 3);
  await place(1, S, 1);
  await place(2, S, 4);
  await res(1, M);
  check(await page.locator('.sq.tgt').count() === 9 && await page.locator('.sq.tgt.cover').count() === 4, 'a medium cup: 5 empty squares and 4 smalls it can cover are marked');
  await sq(2);
  await page.waitForSelector('#overlay.show', { timeout: 4000 });
  let s = await stats();
  check((await page.textContent('#ov-title')).includes('Player 1 wins') && await page.isVisible('#ov-title .mark.p1'),
    'win dialog names Player 1 with the dot marker');
  check(await page.locator('.sq.win').count() === 3, 'the winning row is marked');
  check(s && s.played === 1 && s.sums.p1 === 1 && !s.sums.p2 && !s.sums.draws, 'stats: played 1, P1 wins 1');
  await page.screenshot({ path: path.join(OUT, 'win.png') });

  // ---- new game; illegal cover rejected ----
  await page.click('#ov-new');
  check(await moves() === 0, 'New game from the dialog');
  await place(1, M, 4);
  await res(2, S);
  await sq(4);
  check(await moves() === 1 && (await toast()).includes('smaller'), 'small cannot cover medium: rejected with a message');
  await place(2, M, 4);
  check(await moves() === 1, 'same size cannot cover');
  await place(2, L, 4);
  check(await moves() === 2 && (await page.getAttribute('.sq[data-i="4"] .cup', 'class')).includes('p2 s2') &&
    (await page.getAttribute('.sq[data-i="4"]', 'aria-label')).includes('stack of 2'), 'large covers medium: stack of 2');
  // Move a board cup: P1 cannot pick P2's cup.
  await sq(4);
  check((await toast()).includes('Player 2'), 'cannot pick the other player\u2019s cup');
  await place(1, S, 0);
  await sq(4); await sq(8);   // P2 moves the large away: P1 medium shows again
  check((await page.getAttribute('.sq[data-i="4"] .cup', 'class')).includes('p1 s1'), 'moving the large reveals the medium under it');

  // ---- undo (more than once) ----
  await page.click('#undo');
  check(await moves() === 3 && (await page.getAttribute('.sq[data-i="4"] .cup', 'class')).includes('p2 s2'), 'undo puts the large back');
  await page.click('#undo'); await page.click('#undo');
  check(await moves() === 1 && (await turn()).includes('Player 2'), 'undo twice more: back to move 1');

  // ---- save + reopen paused ----
  await place(2, S, 0); await place(1, S, 8);
  const before = (await saved()).moves;
  await page.reload();
  await page.waitForSelector('.sq');
  check(await page.isVisible('#panel') && (await page.textContent('#pn-text')).includes('Move 4'), 'reopens paused at move 4');
  check(JSON.stringify((await saved()).moves) === JSON.stringify(before) && await moves() === 3, 'saved move list restored');
  await page.click('#resume');
  check(!(await page.isVisible('#panel')), 'Resume hides the panel');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel'), 'P pauses');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#panel')), 'Esc resumes');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check(await page.isVisible('#panel'), 'pauses when the page is hidden');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
  await page.click('#resume');

  // ---- keyboard ----
  await page.focus('.sq[tabindex="0"]');
  await page.keyboard.press('ArrowRight');
  const fi = await page.evaluate(() => document.activeElement.dataset.i);
  check(fi === '5', 'arrow keys move focus between squares');

  // ---- face-to-face and rotate ----
  // Face-to-face is ON by default (v1.22.0): set it, do not toggle it blind.
  const ftf = async (on) => { if ((await page.getAttribute('#ftf', 'aria-pressed') === 'true') !== on) await page.click('#ftf'); };
  await ftf(true);
  const rot = (sel) => page.evaluate((q) => getComputedStyle(document.querySelector(q)).transform, sel);
  check((await rot('#turn')).startsWith('matrix(-1') && (await rot('#tray-top')).startsWith('matrix(-1') &&
    await page.isVisible('#turn-bot') && (await rot('#turn-bot')) === 'none', 'face-to-face: top band and top tray upside down, a bottom band upright');
  await page.screenshot({ path: path.join(OUT, 'ftf.png') });
  await page.click('#rotate');
  check(await page.getAttribute('#ftf', 'aria-pressed') === 'false' && !(await page.isVisible('#turn-bot')), 'rotate turns face-to-face off');
  check(await page.getAttribute('#board', 'data-flipped') === '1' && await page.getAttribute('#tray-bot', 'data-p') === '2',
    'rotate each turn: Player 2 to move sees the board turned, their tray at the bottom');
  await page.click('#rotate');

  // ---- resign; 4 x 4 ----
  await page.click('#resign');
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')).includes('Player 1 wins') && s.played === 2 && s.sums.p1 === 2, 'P2 resigns: Player 1 wins, played 2');
  await page.click('#ov-close');
  await page.click('#big');
  check(await page.locator('.sq').count() === 16 && (await page.textContent('#tray-bot')).includes('×3'), '4 x 4: 16 squares, 3 of each size');
  await page.click('#big');
  check(await page.locator('.sq').count() === 9, 'back to 3 x 3');

  // ---- repetition draw ----
  await place(1, L, 0); await place(2, L, 8);
  for (const [f, t] of [[0, 1], [8, 7], [1, 0], [7, 8], [0, 1], [8, 7], [1, 0], [7, 8]]) {
    if (await page.isVisible('#overlay.show')) break;
    await sq(f); await sq(t);
  }
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')) === 'Draw' && (await page.textContent('#ov-text')).includes('3 times') && s.sums.draws === 1, 'same position 3 times: draw');
  await page.click('#ov-new');

  // ---- no external requests ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));

  // ---- offline (from this branch: files cached by the worker on first visit; PRECACHE is the integrator's) ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const url of [GAME, GAME + 'index.html']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('.sq'); await page.waitForSelector('#tray-bot .res .cup', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await place(1, S, 4);
  check(await moves() === 1, 'offline: a move can be played');
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  await page.reload(); await page.waitForSelector('.sq .cup');
  check(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark theme loads');
  await page.screenshot({ path: path.join(OUT, 'dark.png') });
  await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  await context.setOffline(false);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  // ---- screenshots for review ----
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const srv2 = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 800));
    const MID = [[-1, 4, M], [-1, 4, L], [-1, 0, S], [-1, 2, M], [-1, 0, M], [-1, 5, S], [0, 8]];
    const WIN = [[-1, 0, S], [-1, 3, S], [-1, 4, M], [-1, 4, L], [-1, 8, L], [-1, 6, M], [-1, 1, S], [-1, 7, M], [-1, 2, M]];
    for (const w of [390, 320]) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2 });
        const pg = await ctx.newPage();
        for (const [name, list] of [['start', null], ['mid', MID], ['win', WIN]]) {
          await pg.goto(GAME);
          await pg.evaluate(([t, l]) => {
            localStorage.setItem('og.theme.v1', t);
            if (l) localStorage.setItem('og.stacktac.v1', JSON.stringify({ n: 3, moves: l, rec: true }));
            else localStorage.removeItem('og.stacktac.v1');
          }, [theme, list]);
          await pg.reload(); await pg.waitForSelector('.sq');
          if (await pg.isVisible('#panel')) await pg.click('#resume');
          if (name === 'mid') { await pg.click('#tray-top .res[data-s="2"]'); }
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
