// Browser test for Klondike. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-klondike.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const K = require('../games/klondike/klondike.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-klondike');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.klondike.v1';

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
  const GAME = BASE + 'games/klondike/';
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
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.klondike || null; });
  const toast = () => page.textContent('#status');
  // The board as the page shows it: card ids per pile, bottom first, and the face-down counts.
  const shown = () => page.evaluate(() => {
    const ids = (sel) => [...document.querySelectorAll(sel + ' .pc')].sort((a, b) => a.dataset.k - b.dataset.k).map((e) => +e.dataset.c);
    const cols = [0, 1, 2, 3, 4, 5, 6].map((p) => ids('#cols .col[data-pile="' + p + '"]'));
    const down = [0, 1, 2, 3, 4, 5, 6].map((p) => document.querySelectorAll('#cols .col[data-pile="' + p + '"] .pc.back').length);
    return { cols, down, stock: ids('.slot[data-pile="7"]'), waste: ids('.slot[data-pile="8"]'), home: [9, 10, 11, 12].map((p) => ids('.slot[data-pile="' + p + '"]').length) };
  });
  const want = (b) => ({ cols: b.cols, down: b.down, stock: b.stock, waste: b.waste, home: b.home });
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
    await page.waitForSelector('.pc', { state: 'attached' });
    await page.waitForTimeout(50);
  };
  const center = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 20) }; };
  const pileSel = (t) => (t < 7 ? `#cols .col[data-pile="${t}"]` : `.slot[data-pile="${t}"]`);
  // Drag the card c onto pile t.
  const dragTo = async (c, t) => {
    const cb = await page.locator(`.pc[data-c="${c}"]`).boundingBox(), a = { x: cb.x + cb.width / 2, y: cb.y + 6 };
    let b = await center(pileSel(t));
    // Onto a column: aim at its top card.
    if (t < 7) {
      const top = await page.$$eval(pileSel(t) + ' .pc', (l) => { const e = l.sort((x, y) => x.dataset.k - y.dataset.k).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (top) b = top;
    }
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x + (b.x - a.x) / 2, a.y + (b.y - a.y) / 2, { steps: 3 });
    await page.mouse.move(b.x, b.y, { steps: 3 });
    await page.mouse.up();
  };
  // Play move m = [from, to, n]: the stock by a tap, the rest by dragging the bottom card of the run.
  const playMove = async (m, b) => {
    if (m[0] === K.STOCK) { await page.click('.slot.stock', { position: { x: 10, y: 10 } }); return; }
    const src = K.cardsAt(b, m[0]);
    await dragTo(src[src.length - (m[2] || 1)], m[1]);
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-cards a.card[href="games/klondike/"]') && await page.isVisible('#g-cards a.card[href="games/suitsort/"]'),
    'menu: Klondike card in Categories, under Card games, beside FreeCell');
  await page.click('a.card[href="games/klondike/"]');
  await page.waitForSelector('.pc', { state: 'attached' });
  const first = await save();
  check(/^K-\d{5}$/.test(first.code) && first.draw === 1 && (await page.locator('.pc').count()) === 52, 'opens with a new Draw 1 deal and 52 cards: ' + first.code);

  // ---- a known deal: the board matches the rules ----
  const code = 'K-00001', d = K.fromCode(code);
  await open(code);
  const start = K.replay(d, [], 1).board;
  check(JSON.stringify(await shown()) === JSON.stringify(want(start)), `?p=${code}: columns, face-down cards, stock and home match the deal`);
  check((await page.textContent('#code')) === code && /^Moves 0 · Score 0/.test(await page.textContent('#counts')), 'code, Moves 0, Score 0 shown');
  check(await page.$eval('#cols .col[data-pile="6"] .pc', (e) => e.classList.contains('back') && getComputedStyle(e.querySelector('.rk')).visibility === 'hidden'), 'face-down cards hide their rank');

  // ---- the stock: tap turns one; hint lights a move ----
  await page.click('.slot.stock', { position: { x: 10, y: 10 } });
  let s = await save();
  check(JSON.stringify(s.moves) === JSON.stringify([K.DRAW]) && (await shown()).waste.length === 1, 'tap the stock: one card on the waste');
  let b = K.replay(d, s.moves, 1).board;
  await page.click('#hint');
  const hm = K.hint(b);
  const litOk = await page.evaluate(() => document.querySelectorAll('.lit').length);
  check(hm && litOk >= 1 && (await page.textContent('#hint-text')).length > 5, 'Hint lights a move: ' + await page.textContent('#hint-text'));
  await page.screenshot({ path: path.join(OUT, 'klondike-390-hint.png'), fullPage: true });

  // ---- tap: a card goes to the best spot ----
  let tapMv = null, tapCard = null;
  for (let p = 0; p < 7 && !tapMv; p++) {
    const col = b.cols[p];
    const m = col.length && K.bestMove(b, p, col.length - 1);
    if (m) { tapMv = m; tapCard = col[col.length - 1]; }
  }
  if (tapMv) {
    await page.tap(`.pc[data-c="${tapCard}"]`);
    s = await save();
    check(JSON.stringify(s.moves[1]) === JSON.stringify(tapMv), `tap ${K.name(tapCard)}: moved to pile ${tapMv[1]}`);
    check(JSON.stringify(await shown()) === JSON.stringify(want(K.replay(d, s.moves, 1).board)), 'the board shows the move (a card turned over)');
  } else check(true, 'no tap move on this deal');
  // A bad drop is refused.
  b = K.replay(d, s.moves, 1).board;
  let bad = null;
  for (let p = 0; p < 7 && !bad; p++) for (let t = 0; t < 7 && !bad; t++) {
    if (p !== t && b.cols[p].length && b.cols[t].length && K.check(b, p, t, 1) === 'fit') bad = [p, t];
  }
  const nBefore = s.moves.length;
  await dragTo(b.cols[bad[0]][b.cols[bad[0]].length - 1], bad[1]);
  check((await save()).moves.length === nBefore && /rank higher, of the other colour/.test(await toast()), 'a bad drop is refused with a plain message');
  // A face-down card says so.
  await page.tap('#cols .col[data-pile="6"] .pc.back >> nth=0', { force: true, position: { x: 8, y: 3 } });
  check((await save()).moves.length === nBefore && /face down/.test(await toast()), 'a face-down card says it is face down');

  // ---- undo, restart ----
  await page.click('#undo');
  check((await save()).moves.length === nBefore - 1, 'Undo takes back the last move');
  await page.keyboard.press('u');
  check((await save()).moves.length === nBefore - 2, 'U undoes too');
  await page.click('.slot.stock', { position: { x: 10, y: 10 } });
  await page.click('#restart');
  check((await save()).moves.length === 0 && JSON.stringify(await shown()) === JSON.stringify(want(start)), 'Restart: back to the start of the deal');

  // ---- play the solver's answer (drag, stock taps), to a win with auto-finish ----
  b = K.replay(d, [], 1).board;
  let okMoves = 0;
  for (const m of d.answer) {
    await playMove(m, b);
    K.apply(b, m[0], m[1], m[2]); K.settle(b);
    if ((await save()).moves.length === okMoves + 1) okMoves++;
    else { console.log('  stuck at', okMoves, JSON.stringify(m), await toast()); break; }
  }
  check(okMoves === d.answer.length, `the solver's ${d.answer.length} moves all play (${okMoves})`);
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const won = await stats();
  const fin = K.replay(d, d.answer, 1);
  check((await page.textContent('#ov-title')) === 'You won!' && (await save()).won && won && won.won === 1 &&
    (await page.textContent('#ov-moves')) === String(d.answer.length) && (await page.textContent('#ov-score')) === String(fin.board.score),
    'a win: You won!, saved won, stats won 1, moves and score ' + fin.board.score + ' shown');
  check(fin.auto.some((a) => a.length > 0), 'the auto-finish sent the last cards home');
  check((await shown()).home.every((h) => h === 13), 'all four homes hold A to K');
  check(won && won.best && won.best.d1 && won.best.d1.timeMs > 0, 'stats: a Draw 1 best time');
  await page.screenshot({ path: path.join(OUT, 'klondike-win.png') });
  await page.click('#ov-close');

  // ---- Draw 3: switches now when no move is made, else from the next deal ----
  await open('K-00042');
  await page.click('#draw');
  s = await save();
  check(s.draw === 3 && (await page.textContent('#draw')) === 'Draw 3', 'Draw 3: this unplayed deal switches now');
  await page.click('.slot.stock', { position: { x: 10, y: 10 } });
  check((await shown()).waste.length === 3, 'Draw 3: the stock turns three');
  const fanned = await page.$$eval('.slot.waste .pc', (l) => new Set(l.slice(-3).map((e) => Math.round(e.getBoundingClientRect().left))).size);
  check(fanned === 3, 'Draw 3: the top three waste cards fan out');
  await page.screenshot({ path: path.join(OUT, 'klondike-390-draw3.png'), fullPage: true });
  await page.click('#draw');
  s = await save();
  check(s.draw === 3 && /next deal/.test(await toast()) && (await page.textContent('#draw')) === 'Draw 1', 'Draw 1 again: from the next deal (this one stays Draw 3)');

  // ---- save and reload (paused) ----
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('.pc', { state: 'attached' });
  s = await save();
  const q = K.fromCode('K-00042');
  check(s.paused && await page.isVisible('#pause-ov') && s.moves.length === 1 && s.draw === 3 &&
    JSON.stringify(await shown()) === JSON.stringify(want(K.replay(q, s.moves, 3).board)), 'reload: same board, Draw 3, opens paused');
  await page.click('#resume');
  check(!(await save()).paused && !(await page.isVisible('#pause-ov')), 'Resume');
  await page.keyboard.press('p');
  check((await save()).paused && await page.isVisible('#pause-ov'), 'P pauses');
  await page.keyboard.press('Escape');
  await page.keyboard.press('d');
  check((await save()).moves.length === 2, 'D turns the stock');

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a deal code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', '77');
  await page.click('#code-go');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).code === 'K-00077', KEY);
  check((await save()).draw === 1, 'Enter #: 77 opens K-00077, in Draw 1 (the chosen mode)');
  await page.click('#daily');
  const today = K.dailyCode(new Date());
  await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, today]);
  check(await page.isVisible('#daily-tag'), 'Daily plays today\'s deal ' + today + ' with a Daily tag');

  // ---- 390 and 320 px, light and dark ----
  for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark'], [320, 'dark']]) {
    await page.setViewportSize({ width: W, height: 700 });
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.goto(GAME);
    await page.waitForSelector('.pc', { state: 'attached' });
    if ((await save()).paused) await page.click('#resume');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const m = await page.$eval('#cols .pc', (e) => ({ w: e.getBoundingClientRect().width, fs: parseFloat(getComputedStyle(e.querySelector('.rk')).fontSize) }));
    check(sw <= W && m.w >= 36 && m.fs >= 13, `${W} px ${theme}: no sideways scroll (${sw}), cards ${m.w.toFixed(0)} px wide, rank ${m.fs.toFixed(1)} px`);
    const small = await page.$$eval('.tools .btn, .settings .btn, .pause-btn', (l) => l.filter((e) => e.offsetParent && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44)).map((e) => e.id || e.textContent.trim()));
    const stockBox = await page.locator('.slot.stock').boundingBox();
    check(small.length === 0 && stockBox.width >= 36 && stockBox.height >= 44, `${W} px: buttons 44 px, stock ${stockBox.width.toFixed(0)} x ${stockBox.height.toFixed(0)}` + (small.length ? ': ' + small : ''));
    const bg = await page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
    check(bg[0] === theme && (theme === 'dark' ? bg[1] === 'rgb(18, 18, 18)' : bg[1] === 'rgb(235, 235, 232)'), `${W} px: ${theme} theme (${bg[1]})`);
    check(await page.$eval('#board', (e) => e.classList.contains('no-zoom')), `${W} px: the board is no-zoom`);
    await page.screenshot({ path: path.join(OUT, `klondike-${W}-${theme}.png`), fullPage: true });
  }
  await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Continue on the menu ----
  await page.click('.slot.stock', { position: { x: 10, y: 10 } });
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#continue', { timeout: 5000 }).catch(() => {});
  check((await page.textContent('#continue').catch(() => '')).includes('Klondike'), 'menu Continue lists Klondike');

  // ---- stats page ----
  await page.goto(BASE + 'stats/');
  await page.waitForSelector('#stats-klondike');
  const fv = (f) => page.textContent(`#stats-klondike [data-field="${f}"] dd`);
  check((await fv('won')) === '1', 'Stats page: Klondike won 1');

  // ---- every file precached, no outside requests ----
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...swText.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.pc'], [GAME + 'index.html', '.pc'], [GAME + '?p=K-00042', '.pc'], [BASE + '#categories', 'a.card[href="games/klondike/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'K-00042', 'offline: a code link still opens its deal');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
