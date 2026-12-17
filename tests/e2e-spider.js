// Browser test for Spider. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-spider.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const SP = require('../games/spider/spider.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-spider');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.spider.v1';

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
  const GAME = BASE + 'games/spider/';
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
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.spider || null; });
  const toast = () => page.textContent('#status');
  // The board as the page shows it: card ids per column (bottom first), face-down counts, deals left, home runs.
  const shown = () => page.evaluate(() => {
    const ids = (el) => [...el.querySelectorAll('.pc')].sort((a, b) => a.dataset.k - b.dataset.k);
    const cols = [...document.querySelectorAll('#cols .col')].map((c) => ids(c).map((e) => +e.dataset.c));
    const down = [...document.querySelectorAll('#cols .col')].map((c) => c.querySelectorAll('.pc.back').length);
    const home = [...document.querySelectorAll('#homes .home')].map((h) => h.querySelectorAll('.pc').length);
    return { cols, down, home, deals: +document.getElementById('stock-n').textContent };
  });
  const same = (sh, b) => JSON.stringify(sh.cols) === JSON.stringify(b.cols) && JSON.stringify(sh.down) === JSON.stringify(b.down) &&
    sh.deals === Math.ceil(b.stock.length / 10) && sh.home.filter((x) => x === 13).length === b.home.length;
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
    await page.waitForSelector('.pc', { state: 'attached' });
    await page.waitForTimeout(50);
  };
  // Drag the card c onto column t (grab it by its top strip, the part a covered card shows).
  const dragTo = async (c, t) => {
    const cb = await page.locator(`.pc[data-c="${c}"]`).boundingBox(), a = { x: cb.x + cb.width / 2, y: cb.y + 5 };
    const col = await page.locator(`#cols .col[data-pile="${t}"]`).boundingBox(), b = { x: col.x + col.width / 2, y: col.y + col.height - 10 };
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x + (b.x - a.x) / 2, a.y + (b.y - a.y) / 2, { steps: 3 });
    await page.mouse.move(b.x, b.y, { steps: 3 });
    await page.mouse.up();
  };
  // Play move m: a deal taps the stock; else drag the card at the bottom of the moved run.
  const playMove = async (m, b) => {
    if (m[0] === SP.STOCK) { await page.click('#stock'); return; }
    const src = b.cols[m[0]];
    await dragTo(src[src.length - m[2]], m[1]);
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-cards a.card[href="games/spider/"]'), 'menu: Spider card in Categories, under Card games');
  await page.click('a.card[href="games/spider/"]');
  await page.waitForSelector('.pc', { state: 'attached' });
  const first = await save();
  check(/^SP1-\d{5}$/.test(first.code) && (await page.locator('#cols .pc').count()) === 54, 'opens with a new 1-suit deal, 54 cards dealt: ' + first.code);
  check((await page.getAttribute('.levels [data-ns="1"]', 'aria-pressed')) === 'true', '1 suit is the default level');

  // ---- a known deal: the board matches the rules ----
  const code = 'SP1-00002', d = SP.fromCode(code);
  await open(code);
  check(same(await shown(), d.board), `?p=${code}: columns, face-down cards and stock match the deal`);
  check((await page.textContent('#code')) === code && (await page.textContent('#counts')) === 'Score 500 \u00b7 Moves 0', 'code and Score 500 shown');
  check((await page.locator('#cols .pc.back').count()) === 44 && (await page.getAttribute('#cols .pc.back', 'aria-label')) === 'Face-down card', '44 face-down cards, labelled');

  // ---- tap: the run goes to the best spot ----
  let b = SP.clone(d.board), tapMv = null, tapCard = null;
  for (let p = 0; p < 10 && !tapMv; p++) {
    const m = SP.bestMove(b, p, b.cols[p].length - 1);
    if (m) { tapMv = m; tapCard = b.cols[p][b.cols[p].length - 1]; }
  }
  await page.tap(`.pc[data-c="${tapCard}"]`);
  let s = await save();
  check(JSON.stringify(s.moves) === JSON.stringify([tapMv]), `tap ${SP.name(tapCard, 1)}: moved to column ${tapMv[1] + 1}`);
  check(same(await shown(), SP.replay(d, s.moves).board), 'the board shows the move and the card turned over');
  check(/^Score 499/.test(await page.textContent('#counts')), 'a move costs 1 point');
  // A face-down card cannot move.
  b = SP.replay(d, s.moves).board;
  const deep = b.cols.findIndex((c, i) => b.down[i] > 1);
  await page.tap(`.pc[data-c="${b.cols[deep][0]}"]`, { force: true, position: { x: 8, y: 3 } });
  check((await save()).moves.length === 1 && /face down/.test(await toast()), 'a face-down card says it is face down');

  // ---- hint ----
  await page.click('#hint');
  const hm = SP.hint(b);
  const hs = await page.evaluate(() => ({ src: [...document.querySelectorAll('.pc.hint-src')].map((e) => +e.dataset.c), dst: [...document.querySelectorAll('.hint-dst')].map((e) => e.dataset.pile), text: document.getElementById('hint-text').textContent }));
  const hsrc = hm[0] === SP.STOCK ? [] : b.cols[hm[0]].slice(b.cols[hm[0]].length - hm[2]);
  check(JSON.stringify(hs.src) === JSON.stringify(hsrc) && hs.dst.length === 1 && +hs.dst[0] === (hm[0] === SP.STOCK ? 10 : hm[1]) && /Move|Deal/.test(hs.text),
    'Hint lights the move ' + JSON.stringify(hm) + ': ' + hs.text);
  check((await save()).hints === 1, 'hints are counted');

  // ---- deal, undo, restart ----
  await page.click('#stock');
  s = await save();
  check(s.moves.length === 2 && s.moves[1][0] === SP.STOCK && (await shown()).deals === 4 && (await page.locator('#cols .pc').count()) === 64, 'tap the stock: 10 more cards, 4 deals left');
  await page.screenshot({ path: path.join(OUT, 'spider-390.png'), fullPage: true });
  await page.click('#undo');
  check((await save()).moves.length === 1 && (await shown()).deals === 5 && /^Score 498/.test(await page.textContent('#counts')), 'Undo takes back the deal and costs 1 more point');
  await page.keyboard.press('d');
  check((await save()).moves.length === 2, 'D deals');
  await page.keyboard.press('u');
  check((await save()).moves.length === 1, 'U undoes');
  await page.click('#restart');
  check((await save()).moves.length === 0 && same(await shown(), d.board), 'Restart: back to the start of the deal');

  // ---- play the solver's answer to a win (drags and stock taps) ----
  const answer = SP.solve(d.board, 30000);
  b = SP.clone(d.board);
  let okMoves = 0;
  for (const m of answer) {
    await playMove(m, b);
    SP.apply(b, m);
    if ((await save()).moves.length === okMoves + 1) okMoves++;
    else { console.log('  stuck at', okMoves, JSON.stringify(m), await toast()); break; }
  }
  check(okMoves === answer.length, `the solver's ${answer.length} moves all play by drag and stock taps (${okMoves})`);
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const won = await stats();
  const sv = await save();
  const pts = 500 - answer.length - sv.undos + 800;
  check((await page.textContent('#ov-title')) === 'All eight runs home!' && sv.won && won && won.won === 1 &&
    (await page.textContent('#ov-score')) === String(pts) && won.best.s1.score === pts, 'a win: result box, saved won, stats won 1, best score ' + pts);
  check((await shown()).home.every((h) => h === 13), 'all eight homes hold a run');
  await page.screenshot({ path: path.join(OUT, 'spider-win.png') });
  check(await page.evaluate(() => { const r = document.querySelector('#homes .home:nth-child(5)').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && e.closest('#overlay')); }),
    'the result box covers the home cards');
  await page.click('#ov-close');

  // ---- levels ----
  await page.click('.levels [data-ns="4"]');
  s = await save();
  check(/^SP4-/.test(s.code) && s.ns === 4 && (await page.getAttribute('.levels [data-ns="4"]', 'aria-pressed')) === 'true', '4 suits: a new SP4 deal');
  const suits = await page.evaluate(() => new Set([...document.querySelectorAll('#cols .pc:not(.back) .su use')].map((u) => u.getAttribute('href'))).size);
  const suitsAll = await page.evaluate(() => new Set([...document.querySelectorAll('#cols .pc .su use')].map((u) => u.getAttribute('href'))).size);
  check(suitsAll === 4 && suits >= 1, '4 suits: the cards wear all four suits');

  // ---- save and reload (paused), pause ----
  await open('SP2-00042');
  const q = SP.fromCode('SP2-00042');
  const qm = SP.hint(q.board);
  await playMove(qm, q.board);
  check((await save()).moves.length === 1, 'one move on SP2-00042');
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('.pc', { state: 'attached' });
  s = await save();
  check(s.paused && await page.isVisible('#pause-ov') && s.moves.length === 1 && same(await shown(), SP.replay(q, s.moves).board), 'reload: same board, opens paused');
  await page.click('#resume');
  check(!(await save()).paused && !(await page.isVisible('#pause-ov')), 'Resume');
  await page.keyboard.press('p');
  check((await save()).paused && await page.isVisible('#pause-ov'), 'P pauses');
  await page.keyboard.press('Escape');

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a deal code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', 'SP4-77');
  await page.click('#code-go');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).code === 'SP4-00077', KEY);
  check(true, 'Enter #: SP4-77 opens SP4-00077');
  await page.click('.levels [data-ns="1"]');
  await page.click('#daily');
  const want = SP.dailyCode(new Date(), 1);
  await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, want]);
  check(await page.isVisible('#daily-tag'), 'Daily plays today\'s 1-suit deal ' + want + ' with a Daily tag');

  // ---- 390 and 320 px, light and dark ----
  for (const W of [390, 320]) {
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
      await page.setViewportSize({ width: W, height: 700 });
      await page.goto(GAME);
      await page.waitForSelector('.pc', { state: 'attached' });
      if ((await save()).paused) await page.click('#resume');
      check((await page.getAttribute('html', 'data-theme')) === theme, `${W} px ${theme}: theme set`);
      const pz = await page.$eval('#pause', (e) => ({ d: e.disabled, svg: !!e.querySelector('svg'), s: JSON.parse(localStorage.getItem('og.spider.v1')) }));
      check(!pz.d && pz.svg, `${W} px: the pause button is on ` + JSON.stringify({ d: pz.d, svg: pz.svg, won: pz.s.won, paused: pz.s.paused }));
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      const m = await page.$eval('#cols .pc:not(.back)', (e) => ({ w: e.getBoundingClientRect().width, fs: parseFloat(getComputedStyle(e.querySelector('.rk')).fontSize) }));
      const cols = await page.$$eval('#cols .col', (cs) => cs.map((c) => c.getBoundingClientRect().right));
      check(sw <= W && cols.length === 10 && Math.max(...cols) <= W && m.w >= 27 && m.fs >= 11, `${W} px: 10 columns fit, no sideways scroll (${sw}), cards ${m.w.toFixed(1)} px wide, rank ${m.fs.toFixed(1)} px`);
      const tg = await page.$$eval('.tools .btn, .levels .btn, #pause, #stock', (bs) => bs.filter((x) => x.getBoundingClientRect().height < 44).length);
      check(tg === 0, `${W} px: buttons and the stock are at least 44 px tall`);
      const bg = await page.$eval('#cols .pc.back', (e) => getComputedStyle(e).backgroundColor);
      check(theme === 'dark' ? bg === 'rgb(43, 52, 64)' : bg === 'rgb(214, 221, 230)', `${W} px ${theme}: card backs use the theme (${bg})`);
      await page.screenshot({ path: path.join(OUT, `spider-${W}-${theme}.png`), fullPage: true });
    }
  }
  await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  await page.setViewportSize({ width: 390, height: 844 });
  // Covered face-up cards show their corner: deal twice on SP1-00002 and measure each column.
  await open('SP1-00002');
  await page.click('#stock'); await page.click('#stock'); await page.click('#stock');
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 700 });
    await page.waitForTimeout(200);
    const gap = await page.$$eval('#cols .col', (cs) => Math.min(...cs.map((c) => { const k = [...c.querySelectorAll('.pc:not(.back)')].sort((a, b) => a.dataset.k - b.dataset.k); let g = 99; for (let i = 1; i < k.length; i++) g = Math.min(g, k[i].offsetTop - k[i - 1].offsetTop - k[i - 1].querySelector('.rk').offsetHeight); return g; })));
    check(gap >= -1, `${W} px: covered face-up cards show their rank (${gap.toFixed(1)} px spare)`);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Continue on the menu ----
  await page.goto(BASE);
  await page.waitForSelector('#continue', { timeout: 5000 }).catch(() => {});
  check((await page.textContent('#continue').catch(() => '')).includes('Spider'), 'menu Continue lists Spider');

  // ---- stats page ----
  await page.goto(BASE + 'stats/');
  await page.waitForSelector('#stats-spider');
  check((await page.textContent('#stats-spider [data-field="won"] dd')) === '1', 'Stats page: Spider won 1');

  // ---- every file precached, no outside requests ----
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...swText.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const local = `http://${'127.0.0.1'}:${PORT}/`;
  const external = [...requested].filter((u) => !u.startsWith(local) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.pc'], [GAME + 'index.html', '.pc'], [GAME + '?p=SP2-00042', '.pc'], [BASE + '#categories', 'a.card[href="games/spider/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'SP2-00042', 'offline: a code link still opens its deal');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
