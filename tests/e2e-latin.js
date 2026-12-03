// Browser test for v1.7.0: CalcuDoku, Futoshiki, Skyscrapers. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-latin.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-latin');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAMES = [
  { id: 'calcudoku', name: 'CalcuDoku', L: 'C', M: require('../games/calcudoku/calcudoku.js'), clue: '.cage-lbl' },
  { id: 'futoshiki', name: 'Futoshiki', L: 'F', M: require('../games/futoshiki/futoshiki.js'), clue: '.sign' },
  { id: 'skyscrapers', name: 'Skyscrapers', L: 'T', M: require('../games/skyscrapers/skyscrapers.js'), clue: '.clue' }
];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(/^v1\.([7-9]|\d{2,})\.\d+$/.test(CV), 'CACHE_VERSION is v1.7.0 or later: ' + CV);

  for (const G of GAMES) {
    const GAME = BASE + `games/${G.id}/`, KEY = `og.${G.id}.v1`, M = G.M;
    const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    const stats = () => page.evaluate((id) => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games[id] || null; }, G.id);
    const cell = (i) => `#board .cell[data-i="${i}"]`;
    const put = async (i, d) => { await page.click(cell(i)); await page.keyboard.press(String(d)); };
    const open = async (code) => {
      await page.goto(GAME + '?p=' + code);
      await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
      await page.waitForSelector('#board .cell', { state: 'attached' });
    };

    // ---- menu card and first open ----
    await page.goto(BASE);
    const card = `a.card[href="games/${G.id}/"]`;
    check((await page.locator(card).count()) === 1 && (await page.textContent(card + ' h2')) === G.name, `${G.name}: menu card`);
    if (await page.locator(card).count()) await page.click(card); else await page.goto(GAME);
    await page.waitForSelector('#board .cell', { state: 'attached' });
    let st = await save();
    check(M.parseCode(st.code) && M.parseCode(st.code).size === 4 && (await page.locator('#board .cell').count()) === 16 &&
      (await page.locator('#pad [data-n]').count()) === 4, `${G.name}: first open is a 4 x 4 puzzle with a 1-4 pad: ${st.code}`);

    // ---- code link, wrong entry, notes, undo ----
    const code = `${G.L}5-00321`, g = M.fromCode(code), n = 5;
    await open(code);
    check((await page.textContent('#code')) === code && (await page.locator('#board .cell').count()) === 25, `${G.name}: ?p=${code} opens that puzzle`);
    const empty = [];
    for (let i = 0; i < n * n; i++) if (!g.givens[i]) empty.push(i);
    const a = empty[0], wrongD = g.solution[a] === 1 ? 2 : 1;
    await put(a, wrongD);
    st = await save();
    check(st.mistakes === 1 && (await page.getAttribute(cell(a), 'class')).includes('wrong') && (await page.textContent('#mistakes')) === 'Mistakes: 1',
      `${G.name}: a wrong digit is struck in red and counts a mistake`);
    // A duplicate in the row: both cells get the clash ring.
    let mis = 1;
    const row = Math.floor(a / n), twin = empty.find((j) => j !== a && Math.floor(j / n) === row && g.solution[j] !== wrongD);
    if (twin != null) {
      await put(twin, wrongD);
      check((await page.getAttribute(cell(a), 'class')).includes('clash') && (await page.getAttribute(cell(twin), 'class')).includes('clash'),
        `${G.name}: the same digit twice in a row marks both cells`);
      await page.keyboard.press('u');
      mis = 2;
    }
    await page.keyboard.press('u');
    st = await save();
    check(st.values[a] === 0 && st.mistakes === mis, `${G.name}: Undo takes the digits back; the mistake stays counted`);
    // Notes.
    await page.click(cell(a));
    await page.click('#notes');
    await page.click('#pad [data-n="1"]'); await page.click('#pad [data-n="3"]');
    await page.click('#notes');
    st = await save();
    check(st.notes[a] === ((1 << 1) | (1 << 3)) && st.values[a] === 0 && (await page.textContent(cell(a) + ' .notes')).replace(/\s/g, '') === '13',
      `${G.name}: notes mode pencils 1 and 3 in a cell`);
    // A broken clue turns red: fill the whole grid with a wrong Latin square (rows swapped).
    const bad = g.solution.slice();
    for (let c = 0; c < n; c++) { const t = bad[c]; bad[c] = bad[n + c]; bad[n + c] = t; }
    // Givens stay, so only fill the first two rows where they are not givens.
    for (let i = 0; i < 2 * n; i++) if (!g.givens[i]) await put(i, bad[i]);
    const flat = (b) => [].concat(...b.map((x) => (Array.isArray(x) ? x : [x])));
    const want = flat(M.broken(g, (await save()).values)).filter(Boolean).length;
    check(want === 0 || (await page.locator(`#board ${G.clue}.bad`).count()) === want, `${G.name}: broken clues are marked (${want})`);
    for (let i = 0; i < 2 * n; i++) if (!g.givens[i]) { await page.click(cell(i)); await page.keyboard.press('Backspace'); }
    mis = (await save()).mistakes;   // the wrong rows counted too

    // ---- pause, save, reopen paused, hidden page ----
    await put(empty[1], g.solution[empty[1]]);
    await page.waitForTimeout(1100);
    await page.keyboard.press('p');
    check(await page.isVisible('#pause-ov') && !(await page.isVisible('#pad [data-n="1"]')) && (await save()).paused === true, `${G.name}: P pauses, covers the board, hides the pad, saved`);
    const tP = (await save()).elapsed;
    await page.waitForTimeout(900);
    check((await save()).elapsed === tP, `${G.name}: clock stops while paused`);
    await page.keyboard.press('Escape');
    check(!(await page.isVisible('#pause-ov')), `${G.name}: Esc resumes`);
    await page.reload();
    await page.waitForSelector('#board .cell', { state: 'attached' });
    st = await save();
    check(await page.isVisible('#pause-ov') && st.code === code && st.values[empty[1]] === g.solution[empty[1]] && st.mistakes === mis,
      `${G.name}: reopen keeps the game and opens paused`);
    await page.click('#resume');
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const tH = (await save()).elapsed;
    await page.waitForTimeout(700);
    check((await save()).elapsed === tH, `${G.name}: clock stops when the page is hidden`);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });

    // ---- solve via the UI ----
    for (const i of empty) if ((await save()).values[i] !== g.solution[i]) await put(i, g.solution[i]);
    await page.waitForSelector('#overlay.show');
    check((await page.textContent('#ov-title')) === 'Solved!' && (await page.textContent('#ov-code')) === code && (await page.textContent('#ov-mistakes')) === String(mis),
      `${G.name}: solving shows Solved! with the code and the mistakes (${mis})`);
    const ss = await stats();
    check(ss && ss.won === 1 && ss.best.s5 && ss.best.s5.timeMs > 0 && ss.sums.mistakes === mis, `${G.name}: stats record the win, 5 x 5 best time, mistakes`);
    await page.click('#ov-share');
    await page.waitForTimeout(200);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    check(clip.includes(code) && clip.includes('?p=' + code) && /\d\d:\d\d/.test(clip), `${G.name}: Share result has the time, code and link`);
    await page.click('#ov-close');

    // ---- Enter code box, daily, How to play ----
    await page.click('#enter');
    await page.fill('#code-input', 'banana');
    await page.click('#code-go');
    check((await page.textContent('#code-err')).includes('not a puzzle code'), `${G.name}: Enter #: a bad code gets a clear message`);
    await page.fill('#code-input', `${G.L.toLowerCase()}6 77`);
    await page.click('#code-go');
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, `${G.L}6-00077`]);
    check((await page.locator('#board .cell').count()) === 36, `${G.name}: Enter #: "${G.L.toLowerCase()}6 77" plays ${G.L}6-00077`);
    await page.selectOption('#level', '7');
    await page.waitForFunction((k) => /^[A-Z]7-/.test((JSON.parse(localStorage.getItem(k)) || {}).code), KEY);
    await page.click('#daily');
    const dc = M.dailyCode(7, new Date());
    await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, dc]);
    check(await page.isVisible('#daily-tag'), `${G.name}: Daily plays today's 7 x 7 puzzle ${dc} with a Daily tag`);
    await page.click('.howto summary');
    check((await page.locator('#howto-board .cell').count()) === 9 && (await page.textContent('.howto-body')).length > 100, `${G.name}: How to play opens with a 3 x 3 solved example`);

    // ---- fits 320 px with the largest grid ----
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(100);
    const fit = await page.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect(), p = document.getElementById('pad').getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, l: b.left, r: b.right, pr: p.right, cell: document.querySelector('#board .cell').getBoundingClientRect().width };
    });
    check(fit.sw <= 320 && fit.l >= 0 && fit.r <= 320 && fit.pr <= 320 && fit.cell >= 28, `${G.name}: 7 x 7 fits 320 px (board ${Math.round(fit.l)}-${Math.round(fit.r)}, cell ${fit.cell.toFixed(1)} px)`);
    await page.screenshot({ path: path.join(OUT, `${G.id}-7-320.png`), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });

    // ---- stats page ----
    await page.goto(BASE + 'stats/');
    const sec = await page.waitForSelector(`#stats-${G.id}`, { timeout: 5000 }).catch(() => null);
    check(sec && (await page.textContent(`#stats-${G.id}`)).includes('5 × 5'), `${G.name}: Stats page shows it with a 5 x 5 best`);
  }

  // ---- every file precached, no external requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  // A fresh context-less check: drop the runtime copies so only the precache can answer.
  for (const G of GAMES) {
    const GAME = BASE + `games/${G.id}/`;
    for (const url of [GAME, GAME + 'index.html', GAME + `?p=${G.L}4-00042`]) {
      let ok = false;
      try { await page.goto(url); await page.waitForSelector('#board .cell', { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
      check(ok, 'offline load: ' + url.replace(BASE, './'));
    }
    const c = await page.evaluate((k) => (JSON.parse(localStorage.getItem(k)) || {}).code, `og.${G.id}.v1`);
    check(c === `${G.L}4-00042`, `${G.name}: offline, a code link still opens its puzzle`);
  }
  let menuOk = false;
  try { await page.goto(BASE); await page.waitForSelector('a.card[href="games/skyscrapers/"]', { timeout: 5000 }); menuOk = true; } catch (e) { /* reported */ }
  check(menuOk, 'offline load: menu');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
