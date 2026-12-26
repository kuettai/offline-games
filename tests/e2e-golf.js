// Browser test for Golf. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-golf.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const G = require('../games/golf/golf.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-golf');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.golf.v1';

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
  const GAME = BASE + 'games/golf/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  process.on('exit', () => { try { server.kill(); } catch (e) { /* gone */ } });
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
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.golf || null; });
  const toast = () => page.textContent('#status');
  // The board as the page shows it: card ids per column (top first), the waste top, the stock count.
  const shown = () => page.evaluate(() => {
    const cols = [...document.querySelectorAll('#cols .col')].map((c) => [...c.querySelectorAll('.pc')].sort((a, b) => a.dataset.k - b.dataset.k).map((e) => +e.dataset.c));
    const w = [...document.querySelectorAll('#waste .pc')].sort((a, b) => a.dataset.k - b.dataset.k).map((e) => +e.dataset.c);
    return { cols, top: w[w.length - 1], stock: +document.getElementById('stock-n').textContent };
  });
  const want = (b) => ({ cols: b.cols, top: G.top(b), stock: b.stock.length });
  const open = async (q, code) => {
    await page.goto(GAME + q);
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
    await page.waitForSelector('.pc', { state: 'attached' });
    await page.waitForTimeout(50);
  };
  // Play move m (a column or 'd') as a player would: tap the column's bottom card, or tap the stock.
  const tapMove = async (m, b) => {
    if (m === 'd') await page.tap('#stock');
    else await page.tap(`.pc[data-c="${b.cols[m][b.cols[m].length - 1]}"]`);
  };
  const dragTo = async (c) => {
    const cb = await page.locator(`.pc[data-c="${c}"]`).boundingBox(), a = { x: cb.x + cb.width / 2, y: cb.y + cb.height / 2 };
    const wb = await page.locator('#waste').boundingBox(), t = { x: wb.x + wb.width / 2, y: wb.y + wb.height / 2 };
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + t.x) / 2, (a.y + t.y) / 2, { steps: 3 });
    await page.mouse.move(t.x, t.y, { steps: 3 });
    await page.mouse.up();
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-cards a.card[href="games/golf/"]'), 'menu: Golf card in Categories, under Card games');
  await page.click('a.card[href="games/golf/"]');
  await page.waitForSelector('.pc', { state: 'attached' });
  const first = await save();
  check(/^G-\d{5}$/.test(first.code) && (await page.locator('#cols .pc').count()) === 35 && (await shown()).stock === 16, 'opens with a new deal: 35 cards in the columns, 16 in the stock: ' + first.code);

  // ---- a known deal: the board matches the rules ----
  const code = 'G-00001', d = G.fromCode(code);
  await open('?p=' + code, code);
  let b = G.fresh(d);
  check(JSON.stringify(await shown()) === JSON.stringify(want(b)), `?p=${code}: the columns, the waste and the stock match the deal`);
  const liveIds = await page.$$eval('.pc.live', (l) => l.map((e) => +e.dataset.c).sort((x, y) => x - y));
  const fitIds = G.plays(b).map((i) => b.cols[i][4]).sort((x, y) => x - y);
  check(JSON.stringify(liveIds) === JSON.stringify(fitIds), 'the lit cards are the bottom cards that fit: ' + liveIds.length);

  // ---- a card that does not fit: a message, no move ----
  const no = b.cols.findIndex((c) => G.check(b, b.cols.indexOf(c)) === 'fit');
  if (no >= 0) {
    await page.tap(`.pc[data-c="${b.cols[no][4]}"]`, { force: true });
    check((await save()).moves.length === 0 && /is not one away from/.test(await toast()), 'a card that does not fit says why');
  }
  await page.tap(`.pc[data-c="${b.cols[0][0]}"]`, { force: true, position: { x: 8, y: 6 } });
  check((await save()).moves.length === 0 && /Only the bottom card/.test(await toast()), 'a covered card says only the bottom card moves');

  // ---- play the answer: a drag, then taps; undo back to the last draw ----
  const ans = d.answer;
  const firstPlay = ans[0];
  if (firstPlay !== 'd') {
    await dragTo(b.cols[firstPlay][4]);
    G.apply(b, firstPlay);
    check((await save()).moves.length === 1 && JSON.stringify(await shown()) === JSON.stringify(want(b)), 'drag a lit card to the waste plays it');
    await page.click('#undo');
    b = G.fresh(d);
    check((await save()).moves.length === 0 && JSON.stringify(await shown()) === JSON.stringify(want(b)), 'Undo takes the play back');
  }
  await page.screenshot({ path: path.join(OUT, 'golf-390.png'), fullPage: true });
  // Hint: it lights the first move of the answer's line, as the rules module finds it.
  const h0 = G.hint(d, b, false);
  await page.click('#hint');
  const lit = await page.evaluate(() => { const e = document.querySelector('.hinted'); return e ? (e.id === 'stock' ? 'd' : +e.dataset.c) : null; });
  check(lit === (h0.move === 'd' ? 'd' : b.cols[h0.move][b.cols[h0.move].length - 1]) && /Play the|Draw from/.test(await page.textContent('#hint-text')), 'Hint lights its move: ' + JSON.stringify(h0));
  let ok = 0, drew = false;
  for (const m of ans) {
    if (await page.isVisible('#overlay.show')) break;
    await tapMove(m, b);
    G.apply(b, m);
    if ((await save()).moves.length === ok + 1) ok++;
    else { console.log('  stuck at', ok, m, await toast()); break; }
    if (m === 'd' && !drew && ok < ans.length) {
      drew = true;
      const off = await page.isDisabled('#undo');
      await page.keyboard.press('u');
      check(off && (await save()).moves.length === ok && /A draw stays/.test(await toast()), 'Undo does not take back a draw (button off, U says why)');
    }
  }
  check(ok === ans.length, `the answer's ${ans.length} moves all play by tap (${ok})`);
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const s1 = await save(), st = await stats();
  check((await page.textContent('#ov-title')) === 'Cleared!' && s1.over && st && st.won === 1 && st.sums.cleared === 35 && st.sums.hints === 1 &&
    (await page.textContent('#ov-score')) === String(G.score(b)), 'a win: Cleared!, score ' + G.score(b) + ', stats won 1, 35 cleared, 1 hint');
  await page.screenshot({ path: path.join(OUT, 'golf-win.png') });
  await page.click('#ov-close');
  check(await page.isDisabled('#undo') && await page.isDisabled('#stock'), 'after the round: Undo and the stock are off');
  check((await page.textContent('#new')) === 'New deal', 'one deal over: the bar button reads New deal');

  // ---- save and reload mid-round ----
  const q = G.fromCode('G-00042');
  await open('?p=G-00042', 'G-00042');
  let qb = G.fresh(q);
  await tapMove(q.answer[0], qb); G.apply(qb, q.answer[0]);
  await tapMove(q.answer[1], qb); G.apply(qb, q.answer[1]);
  await page.reload();
  await page.waitForSelector('.pc', { state: 'attached' });
  check((await save()).moves.length === 2 && JSON.stringify(await shown()) === JSON.stringify(want(qb)), 'reload: the same board after 2 moves');
  await page.keyboard.press('d');
  qb.stock.length && G.apply(qb, 'd');
  check((await save()).moves.slice(-1)[0] === 'd' && JSON.stringify(await shown()) === JSON.stringify(want(qb)), 'D draws from the stock');

  // ---- options and 9 holes ----
  await page.click('#opt-wrap');
  check((await save()).opts.wrap && !(await save()).wrap && /from the next deal/.test(await toast()), 'K and A connect mid-round: from the next deal');
  await page.click('#opt-wrap');
  await page.click('#new');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).moves.length === 0, KEY);
  await page.click('#opt-nine');
  let s9 = await save();
  check(s9.nine && s9.nine.hole === 1 && s9.nine.start === s9.code && await page.isVisible('#hole-wrap') && (await page.textContent('#hole')) === '1 / 9', '9 holes on a fresh deal: this deal is hole 1');
  // Finish hole 1 by drawing out the stock and playing nothing, then go on to hole 2.
  for (let i = 0; i < 16; i++) await page.keyboard.press('d');
  for (let i = 0; i < 35 && !(await save()).over; i++) await page.tap('#cols .pc.live');
  s9 = await save();
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const holeScore = G.replay(G.fromCode(s9.code, s9.tries), s9.moves, false).board;
  check(s9.over && s9.nine.scores.length === 1 && s9.nine.scores[0] === G.score(holeScore) && (await page.textContent('#ov-new')) === 'Next hole' &&
    (await page.locator('#ov-holes li').count()) === 9, 'hole 1 over: its score is in the hole table, Next hole');
  // Close the box to see the board: the bar's button goes on to the next hole (it used to start a new 9 from hole 1).
  await page.click('#ov-close');
  check((await page.textContent('#new')) === 'Next hole', 'Close between holes: the bar button reads Next hole');
  await page.reload();
  await page.waitForSelector('#cols .pc', { state: 'attached' });
  check((await page.textContent('#new')) === 'Next hole', 'reload between holes: still Next hole');
  await page.click('#new');
  s9 = await save();
  check(s9.nine.hole === 2 && s9.code === G.holeCode(s9.nine.start, 2) && s9.moves.length === 0 && (await page.textContent('#hole')) === '2 / 9', 'Next hole: hole 2 is the next code');
  await page.screenshot({ path: path.join(OUT, 'golf-nine.png'), fullPage: true });
  await page.click('#opt-nine');

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a deal code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', '77');
  await page.click('#code-go');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).code === 'G-00077', KEY);
  check(true, 'Enter #: 77 opens G-00077');
  await page.click('#daily');
  const daily = G.dailyCode(new Date());
  await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, daily]);
  check(await page.isVisible('#daily-tag') && !(await save()).nine, 'Daily plays today\'s deal ' + daily + ' with a Daily tag, one deal');

  // ---- 390 and 320 px, light and dark ----
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    for (const W of [390, 320]) {
      await page.setViewportSize({ width: W, height: 740 });
      await page.goto(GAME);
      await page.waitForSelector('.pc', { state: 'attached' });
      const m = await page.evaluate(() => {
        const pc = document.querySelector('#cols .pc'), r = pc.getBoundingClientRect();
        const small = [...document.querySelectorAll('button, .btn, summary')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.id || e.textContent.trim());
        const st = document.getElementById('stock').getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, w: r.width, fs: parseFloat(getComputedStyle(pc.querySelector('.rk')).fontSize), small, st: Math.min(st.width, st.height),
          theme: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor };
      });
      check(m.sw <= W && m.w >= 36 && m.fs >= 13 && m.theme === theme, `${W} px ${theme}: no sideways scroll (${m.sw}), cards ${m.w.toFixed(0)} px, rank ${m.fs.toFixed(1)} px`);
      check(m.small.length === 0 && m.st >= 44, `${W} px ${theme}: every button and the stock are 44 px or more` + (m.small.length ? ': ' + m.small : ''));
      const gap = await page.$eval('#cols .col', (c) => { const k = [...c.querySelectorAll('.pc')].sort((a, b) => a.dataset.k - b.dataset.k); return k.length > 1 ? k[1].offsetTop - k[0].offsetTop - k[0].querySelector('.rk').offsetHeight : 99; });
      check(gap >= 0, `${W} px ${theme}: covered cards show their corner (${gap.toFixed ? gap.toFixed(1) : gap} px spare)`);
      await page.screenshot({ path: path.join(OUT, `golf-${W}-${theme}.png`), fullPage: true });
    }
  }
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await page.setViewportSize({ width: 390, height: 844 });
  check(await page.$eval('#board', (e) => e.classList.contains('no-zoom')), 'the board is no-zoom');
  check((await page.getAttribute('#stock', 'aria-label')).startsWith('Stock, ') && /Column 1, \d cards?, bottom card /.test(await page.getAttribute('#cols .col', 'aria-label')), 'aria labels on the stock and columns');

  // ---- Continue on the menu, stats page ----
  { const dd = G.fromCode(daily), bb = G.fresh(dd); await page.goto(GAME); await page.waitForSelector('.pc', { state: 'attached' }); await tapMove(dd.answer[0], bb); }
  await page.goto(BASE);
  await page.waitForSelector('#continue', { timeout: 5000 }).catch(() => {});
  check((await page.textContent('#continue').catch(() => '')).includes('Golf'), 'menu Continue lists Golf');
  await page.goto(BASE + '#stats-golf');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-golf');
  check((await page.textContent('#stats-golf [data-field="won"] dd')) === '1', 'Stats page: Golf cleared 1');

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
  for (const [url, sel] of [[GAME, '.pc'], [GAME + 'index.html', '.pc'], [GAME + '?p=G-00042', '.pc'], [BASE + '#categories', 'a.card[href="games/golf/"]']]) {
    let okl = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); okl = true; } catch (e) { /* reported */ }
    check(okl, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'G-00042', 'offline: a code link still opens its deal');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
