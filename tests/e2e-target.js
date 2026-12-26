// Browser test for Target Sums. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-target.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const T = require('../games/target/target.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-target');
const SUB = '/' + path.basename(ROOT) + '/';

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
  const GAME = BASE + 'games/target/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.target.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.target || null; });
  const toast = () => page.textContent('#status');
  const tiles = () => page.$$eval('.tile', (bs) => bs.map((b) => (b.classList.contains('empty') ? null : +b.textContent)));
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.target.v1')) || {}).code === c, code);
    await page.waitForSelector('.tile', { state: 'attached' });
  };
  // Tap a line [a, op, b] by value: the first tile showing a, the sign, a tile showing b.
  const play = async (a, op, b) => {
    const t = await tiles(), i = t.indexOf(a), j = t.findIndex((v, k) => v === b && k !== i);
    await page.click(`.tile[data-i="${i}"]`);
    await page.click(`.op[data-op="${op}"]`);
    await page.click(`.tile[data-i="${j}"]`);
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: a new game's card is in Categories, not on the front page
  check(await page.isVisible('#g-maths a.card[href="games/target/"]') && !(await page.evaluate(() => Menu.mine().includes('target'))), 'menu: Target Sums card in Maths puzzles, not in My games');
  await page.click('a.card[href="games/target/"]');
  await page.waitForSelector('.tile', { state: 'attached' });
  const first = await save();
  check(/^E-\d{5}$/.test(first.code) && (await tiles()).filter((v) => v != null).length === 6, 'opens with a new Easy puzzle and six numbers: ' + first.code);

  // ---- play a known code to a win with the solver's answer ----
  const code = 'H-00001', p = T.fromCode(code), sol = T.solve(p.nums, p.target);
  await open(code);
  check(await page.textContent('#goal') === String(p.target) && JSON.stringify(await tiles()) === JSON.stringify(p.nums), `?p=${code}: target ${p.target} and its numbers`);
  check(await page.inputValue('#level') === '2', 'level picker shows Hard');
  // A bad step: smaller minus bigger.
  const sorted = p.nums.slice().sort((x, y) => x - y);
  await play(sorted[0], '-', sorted[5]);
  check(/not above 0/.test(await toast()) && (await save()).steps.length === 0, 'small minus big is refused with a plain message');
  await page.keyboard.press('Escape');
  // Two steps, undo one, reset.
  await play(sol[0][0], sol[0][1], sol[0][2]);
  { const t = (await tiles()).filter((v) => v != null); await play(t[0], '+', t[1]); }
  check((await save()).steps.length === 2 && (await page.locator('#lines li').count()) === 2, 'two steps, shown as lines');
  await page.click('#undo');
  check((await save()).steps.length === 1 && (await page.locator('.tile.empty').count()) === 1, 'Undo takes back one step');
  await page.click('#reset');
  check((await save()).steps.length === 0 && JSON.stringify(await tiles()) === JSON.stringify(p.nums), 'Reset: back to the six numbers');
  check((await page.textContent('#counts')).startsWith('Closest: '), 'closest shown: ' + await page.textContent('#counts'));
  await page.screenshot({ path: path.join(OUT, 'target-390.png'), fullPage: true });
  for (const l of sol) await play(l[0], l[1], l[2]);
  await page.waitForSelector('#overlay.show');
  const won = await stats();
  check((await page.textContent('#ov-title')) === 'Made it!' && (await save()).solved && won && won.won === 1, 'the answer wins: Made it!, saved solved, stats won 1');
  await page.screenshot({ path: path.join(OUT, 'target-win.png') });
  await page.click('#ov-close');

  // ---- keys, save and reload (paused), pause ----
  await open('E-00042');
  const q = T.fromCode('E-00042');
  await page.keyboard.press('1'); await page.keyboard.press('+'); await page.keyboard.press('2');
  check((await save()).steps.length === 1 && (await save()).steps[0][1] === '+', 'keys: 1 + 2 makes a step');
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('.tile', { state: 'attached' });
  const s2 = await save();
  check(s2.paused && await page.isVisible('#pause-ov') && s2.steps.length === 1 && (await tiles()).filter((v) => v != null).length === 5, 'reload: same board, opens paused');
  await page.click('#resume');
  check(!(await save()).paused && !(await page.isVisible('#pause-ov')), 'Resume');
  await page.click('#pause');
  check((await save()).paused && await page.isHidden('#lines'), 'Pause hides the steps');
  await page.keyboard.press('p');

  // ---- give up: closest and an answer ----
  await page.click('#giveup');
  await page.waitForSelector('#overlay.show');
  const ans = await page.$$eval('#ov-lines li', (ls) => ls.map((l) => l.textContent));
  const last = ans[ans.length - 1] || '';
  check((await page.textContent('#ov-title')) === 'One answer' && last.endsWith('= ' + q.target) && /Your closest was \d+/.test(await page.textContent('#ov-text')),
    'Show answer: closest and an answer ending in ' + q.target + ' (' + ans.join('; ') + ')');
  const st = await stats();
  check(st.played === 2 && st.won === 1 && st.sums.gaveup === 1, 'stats: a give-up is played, not won, and counted');
  await page.click('#ov-close');
  check(await page.isDisabled('#tiles .tile:not(.empty)') && await page.isDisabled('#giveup'), 'after giving up the board is locked');

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a puzzle code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', 'e 77');
  await page.click('#code-go');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.target.v1')) || {}).code === 'E-00077');
  check(true, 'Enter #: e 77 opens E-00077');
  await page.selectOption('#level', '2');
  await page.waitForFunction(() => /^H-/.test((JSON.parse(localStorage.getItem('og.target.v1')) || {}).code));
  await page.click('#daily');
  const want = T.dailyCode(2, new Date());
  await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.target.v1')) || {}).code === c, want);
  check(await page.isVisible('#daily-tag') && await page.textContent('#goal') === String(T.fromCode(want).target), 'Daily plays today\'s Hard puzzle ' + want + ' with a Daily tag');

  // ---- 320 px ----
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 700 });
    await page.goto(GAME);
    await page.waitForSelector('.tile', { state: 'attached' });
    if ((await save()).paused) await page.click('#resume');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const tb = await page.$eval('.tile', (b) => b.getBoundingClientRect().height);
    check(sw <= W && tb >= 44, `${W} px: no sideways scroll (${sw}), tiles ${Math.round(tb)} px tall`);
    check(await page.$eval('#tiles', (e) => e.classList.contains('no-zoom')), `${W} px: the board is no-zoom`);
    await page.screenshot({ path: path.join(OUT, `target-${W}-daily.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Continue on the menu ----
  await play(...(() => { const t = T.fromCode(want); return [t.nums[0], '+', t.nums[1]]; })());
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue')).includes('Target Sums'), 'menu Continue lists Target Sums');

  // ---- stats page ----
  await page.goto(BASE + '#stats-target');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-target');
  const fv = (f) => page.textContent(`#stats-target [data-field="${f}"] dd`);
  check((await fv('won')) === '1' && (await fv('sum-gaveup')) === '1' && (await page.textContent('#stats-target')).includes('Hard'), 'Stats page: Target Sums solved, answers shown, best per level');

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
  for (const [url, sel] of [[GAME, '.tile'], [GAME + 'index.html', '.tile'], [GAME + '?p=E-00042', '.tile'], [BASE + '#categories', 'a.card[href="games/target/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'E-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
