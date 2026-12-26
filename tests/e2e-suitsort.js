// Browser test for FreeCell. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-suitsort.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const SS = require('../games/suitsort/suitsort.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-suitsort');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.suitsort.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(p) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(p, '127.0.0.1');
  });
}
// A free port in E2E_PORTS (default 8700-8799), never 8765 (the local games app) or 8000.
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/suitsort/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  // Reduced motion: cards land at once, so their boxes can be measured right after a move.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.suitsort || null; });
  const toast = () => page.textContent('#status');
  // The board as the page shows it: card ids per pile, bottom first.
  const shown = () => page.evaluate(() => {
    const ids = (sel) => [...document.querySelectorAll(sel + ' .pc')].sort((a, b) => a.dataset.k - b.dataset.k).map((e) => +e.dataset.c);
    const cols = [...document.querySelectorAll('#cols .col')].map((c) => ids('#cols .col[data-pile="' + c.dataset.pile + '"]'));
    const cells = [8, 9, 10, 11].map((p) => { const x = ids('.slot[data-pile="' + p + '"]'); return x.length ? x[0] : null; });
    const home = [12, 13, 14, 15].map((p) => ids('.slot[data-pile="' + p + '"]').length);
    return { cols, cells, home };
  });
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
    await page.waitForSelector('.pc', { state: 'attached' });
    await page.waitForTimeout(50);
  };
  const center = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 20) }; };
  // Drag the card c onto pile t.
  const dragTo = async (c, t) => {
    // Grab the card by its corner strip: the only part a covered card shows.
    const cb = await page.locator(`.pc[data-c="${c}"]`).boundingBox(), a = { x: cb.x + cb.width / 2, y: cb.y + 6 };
    const b = t < 8 ? await center(`#cols .col[data-pile="${t}"]`) : await center(`.slot[data-pile="${t}"]`);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x + (b.x - a.x) / 2, a.y + (b.y - a.y) / 2, { steps: 3 });
    await page.mouse.move(b.x, b.y, { steps: 3 });
    await page.mouse.up();
  };
  // Play move m = [from, to, n] by dragging the card at the bottom of the moved run.
  const playMove = async (m, b) => {
    const src = SS.cardsAt(b, m[0]);
    await dragTo(src[src.length - (m[2] || 1)], m[1]);
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: a new game's card is in Categories, not on the front page
  check(await page.isVisible('#g-cards a.card[href="games/suitsort/"]') && (await page.textContent('[data-group="cards"] .g-name')) === 'Card games',
    'menu: FreeCell card in Categories, under Card games');
  await page.click('a.card[href="games/suitsort/"]');
  await page.waitForSelector('.pc', { state: 'attached' });
  const first = await save();
  check(/^S-\d{5}$/.test(first.code) && (await page.locator('.pc').count()) === 52, 'opens with a new deal and 52 cards: ' + first.code);

  // ---- a known deal: the board matches the rules ----
  const code = 'S-00001', d = SS.fromCode(code);
  await open(code);
  const start = SS.replay(d, []).board;
  check(JSON.stringify(await shown()) === JSON.stringify(start), `?p=${code}: the columns, cells and home match the deal`);
  check((await page.textContent('#code')) === code && /^Moves 0/.test(await page.textContent('#counts')), 'code and Moves 0 shown');

  // ---- tap: the card goes to the best spot ----
  let b = SS.clone(start), tapMv = null, tapCard = null;
  for (let p = 0; p < 8 && !tapMv; p++) {
    const col = b.cols[p];
    const m = col.length && SS.bestMove(b, p, col.length - 1);
    if (m && m[1] < 12) { tapMv = m; tapCard = col[col.length - 1]; }
  }
  await page.tap(`.pc[data-c="${tapCard}"]`);
  let s = await save();
  check(JSON.stringify(s.moves) === JSON.stringify([tapMv]), `tap ${SS.name(tapCard)}: moved to pile ${tapMv[1]} (${JSON.stringify(s.moves)})`);
  check(JSON.stringify(await shown()) === JSON.stringify(SS.replay(d, s.moves).board), 'the board shows the move');

  // ---- drag: to a cell; a bad drop is refused ----
  b = SS.replay(d, s.moves).board;
  const p0 = b.cols.findIndex((c) => c.length > 1), cellAt = b.cells.lastIndexOf(null);
  const top0 = b.cols[p0][b.cols[p0].length - 1];
  await dragTo(top0, 8 + cellAt);
  s = await save();
  check(s.moves.length === 2 && JSON.stringify(s.moves[1]) === JSON.stringify([p0, 8 + cellAt, 1]) && (await shown()).cells[cellAt] === top0, `drag ${SS.name(top0)} to cell ${cellAt + 1}`);
  b = SS.replay(d, s.moves).board;
  let bad = null;
  for (let p = 0; p < 8 && !bad; p++) for (let t = 0; t < 8 && !bad; t++) {
    if (p !== t && b.cols[p].length && b.cols[t].length && SS.check(b, p, t, 1) === 'fit') bad = [p, t];
  }
  await dragTo(b.cols[bad[0]][b.cols[bad[0]].length - 1], bad[1]);
  check((await save()).moves.length === 2 && /rank higher, of the other colour/.test(await toast()), 'a bad drop is refused with a plain message');
  // A buried card out of order cannot move.
  const deep = b.cols.findIndex((c) => c.length > 2 && SS.runLen(c) < c.length - 1);
  await page.tap(`.pc[data-c="${b.cols[deep][0]}"]`, { force: true, position: { x: 8, y: 6 } });
  check((await save()).moves.length === 2 && /Only the cards on top can move/.test(await toast()), 'a buried card says only the cards on top can move');
  await page.screenshot({ path: path.join(OUT, 'suitsort-390.png'), fullPage: true });

  // ---- undo, restart ----
  await page.click('#undo');
  check((await save()).moves.length === 1 && (await shown()).cells[cellAt] === null, 'Undo takes back the last move');
  await page.keyboard.press('u');
  check((await save()).moves.length === 0, 'U undoes too');
  await page.tap(`.pc[data-c="${tapCard}"]`);
  await page.click('#restart');
  check((await save()).moves.length === 0 && JSON.stringify(await shown()) === JSON.stringify(start), 'Restart: back to the start of the deal');

  // ---- play the solver's answer by dragging, to a win ----
  b = SS.replay(d, []).board;
  let okMoves = 0;
  for (const m of d.answer) {
    await playMove(m, b);
    SS.apply(b, m[0], m[1], m[2] || 1); SS.settle(b);
    if ((await save()).moves.length === okMoves + 1) okMoves++;
    else { console.log('  stuck at', okMoves, JSON.stringify(m), await toast(), JSON.stringify((await save()).moves.slice(-1))); break; }
  }
  check(okMoves === d.answer.length, `the solver's ${d.answer.length} moves all play by drag (${okMoves})`);
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const won = await stats();
  check((await page.textContent('#ov-title')) === 'All sorted!' && (await save()).won && won && won.won === 1 &&
    (await page.textContent('#ov-moves')) === String(d.answer.length), 'a win: All sorted!, saved won, stats won 1, moves shown');
  check((await shown()).home.every((h) => h === 13), 'all four homes hold A to K');
  await page.screenshot({ path: path.join(OUT, 'suitsort-win.png') });
  await page.click('#ov-close');

  // ---- save and reload (paused), pause, auto-finish ----
  await open('S-00042');
  const q = SS.fromCode('S-00042');
  await playMove(q.answer[0], SS.replay(q, []).board);
  check((await save()).moves.length === 1, 'one move on S-00042');
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('.pc', { state: 'attached' });
  s = await save();
  check(s.paused && await page.isVisible('#pause-ov') && s.moves.length === 1 && JSON.stringify(await shown()) === JSON.stringify(SS.replay(q, s.moves).board), 'reload: same board, opens paused');
  await page.click('#resume');
  check(!(await save()).paused && !(await page.isVisible('#pause-ov')), 'Resume');
  await page.keyboard.press('p');
  check((await save()).paused && await page.isVisible('#pause-ov'), 'P pauses');
  await page.keyboard.press('Escape');
  // Auto-finish: once nothing is stuck, the rest go home with no more moves.
  const finishAt = (() => {
    const r = SS.fresh(q.cols); SS.settle(r);
    for (let i = 0; i < q.answer.length; i++) {
      const m = q.answer[i]; SS.apply(r, m[0], m[1], m[2] || 1);
      const before = SS.clone(r); SS.settle(r);
      if (SS.sorted(before) && !SS.won(before)) return i + 1;
    }
    return 0;
  })();
  check(finishAt > 0 && finishAt < q.answer.length + 1, 'the answer reaches a board with nothing stuck at move ' + finishAt);

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a deal code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', '77');
  await page.click('#code-go');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).code === 'S-00077', KEY);
  check(true, 'Enter #: 77 opens S-00077');
  await page.click('#daily');
  const want = SS.dailyCode(new Date());
  await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, want]);
  check(await page.isVisible('#daily-tag'), 'Daily plays today\'s deal ' + want + ' with a Daily tag');

  // ---- 390 and 320 px ----
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 700 });
    await page.goto(GAME);
    await page.waitForSelector('.pc', { state: 'attached' });
    if ((await save()).paused) await page.click('#resume');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const m = await page.$eval('#cols .pc', (e) => ({ w: e.getBoundingClientRect().width, fs: parseFloat(getComputedStyle(e.querySelector('.rk')).fontSize) }));
    check(sw <= W && m.w >= 30 && m.fs >= 11, `${W} px: no sideways scroll (${sw}), cards ${m.w.toFixed(0)} px wide, rank ${m.fs.toFixed(1)} px`);
    // The rank and suit corner of each covered card shows (the next card starts below it).
    const gap = await page.$eval('#cols .col', (c) => { const k = [...c.querySelectorAll('.pc')].sort((a, b) => a.dataset.k - b.dataset.k); return k.length > 1 ? k[1].offsetTop - k[0].offsetTop - k[0].querySelector('.rk').offsetHeight : 99; });
    check(gap >= 0, `${W} px: covered cards show their corner (${gap.toFixed ? gap.toFixed(1) : gap} px spare)`);
    check(await page.$eval('#board', (e) => e.classList.contains('no-zoom')), `${W} px: the board is no-zoom`);
    await page.screenshot({ path: path.join(OUT, `suitsort-${W}-daily.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Continue on the menu ----
  { const dd = SS.fromCode(want); await playMove(dd.answer[0], SS.replay(dd, []).board); }
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#continue', { timeout: 5000 }).catch(() => {});
  check((await page.textContent('#continue').catch(() => '')).includes('FreeCell'), 'menu Continue lists FreeCell');

  // ---- stats page ----
  await page.goto(BASE + '#stats-suitsort');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-suitsort');
  const fv = (f) => page.textContent(`#stats-suitsort [data-field="${f}"] dd`);
  check((await fv('won')) === '1', 'Stats page: FreeCell sorted 1');

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.pc'], [GAME + 'index.html', '.pc'], [GAME + '?p=S-00042', '.pc'], [BASE + '#categories', 'a.card[href="games/suitsort/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'S-00042', 'offline: a code link still opens its deal');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
