// Browser test for Minesweeper. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-tiptoe.js [outDir] [shotsDir]
// Port: E2E_PORT, or a random one in 8675-8699 (never 8000 or 8765).
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const T = require('../games/tiptoe/tiptoe.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-tiptoe');
const SHOTS = process.argv[3] || OUT;
const PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/tiptoe/';
const KEY = 'og.tiptoe.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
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

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.tiptoe || null; });
  const cell = (i) => `#board .tc[data-i="${i}"]`;
  const cls = (i) => page.getAttribute(cell(i), 'class');
  const openCount = () => page.locator('#board .tc.o').count();
  async function open(code) {
    await page.goto(GAME + (code ? '?p=' + code : ''));
    await page.waitForSelector('#board .tc', { state: 'attached' });
    if (await page.isVisible('#resume')) await page.click('#resume');
  }
  // Opens every safe cell by tapping it (hidden ones only).
  async function clearAll(code) {
    const b = T.fromCode(code);
    await page.click(cell(b.start));
    for (let i = 0; i < b.mines.length; i++) {
      if (b.mines[i]) continue;
      if ((await cls(i)).includes(' h')) await page.click(cell(i));
    }
  }

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // ---- menu: a new game is in Categories, not in My games ----
  const card = 'a.card[href="games/tiptoe/"]';
  await page.goto(BASE + '#categories');
  check(await page.locator('#g-grids ' + card).count() === 1 &&
    (await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, card + ' h3')) === 'Minesweeper' &&
    (await page.textContent(card + ' p')).includes('No guessing'), 'menu: Minesweeper card in Number grids (Categories)');
  check(await page.locator(card + ' > svg').count() === 1, 'menu: the card has its icon');
  check(!(await page.evaluate(() => Menu.mine().includes('tiptoe'))), 'menu: not in My games for a new player');
  await page.click('button.c-add[data-game="tiptoe"]');
  await page.goto(BASE);
  check(await page.locator('#mine-list a.game-card[href="games/tiptoe/"]').count() === 1, 'menu: after Add, My games has a Minesweeper card');
  await page.click('a.game-card[href="games/tiptoe/"]');
  await page.waitForSelector('#board .tc', { state: 'attached' });
  let s = await save();
  check(s && /^WE-\d{5}$/.test(s.code) && !s.over, 'a first visit opens an Easy square board: ' + (s && s.code));
  check(await page.locator('#board .tc').count() === 81, 'Easy: 9 x 9 = 81 cells');
  check(await page.locator('#board .tc.start').count() === 1, 'one ringed start cell');
  check((await page.textContent('#note')) === 'Hazards left: 10', 'Hazards left: 10');

  // ---- first tap: only the start; it is safe and opens an area ----
  const code1 = 'WE-00321', b1 = T.fromCode(code1);
  await open(code1);
  const other = b1.mines.findIndex((m, i) => i !== b1.start && !b1.nb[b1.start].includes(i));
  await page.click(cell(other));
  check(await openCount() === 0 && (await page.textContent('#status')).includes('ringed'), 'a first tap off the start opens nothing and says start on the ringed cell');
  await page.click(cell(b1.start));
  const opened = await openCount();
  check(opened >= 1 + b1.nb[b1.start].length, 'tapping the start opens an area: ' + opened + ' cells');
  check(await page.locator('#board .tc.start').count() === 0 && await page.locator('#board .tc.boom').count() === 0, 'no hazard, the ring is gone');
  const nShown = await page.$$eval('#board .tc.o', (els) => els.map((e) => [+e.dataset.i, e.textContent]));
  check(nShown.every(([i, t]) => (b1.nums[i] ? String(b1.nums[i]) : '') === t), 'every open number counts the touching hazards');
  await page.screenshot({ path: path.join(SHOTS, 'easy-start-390.png'), fullPage: true });

  // ---- flags: hold, right-click, Flag mode; chord ----
  const hid = b1.mines.map((m, i) => i).filter((i) => b1.mines[i]);
  const hz = hid[0];
  const box = await page.locator(cell(hz)).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
  check((await cls(hz)).includes(' f'), 'holding a cell flags it');
  check((await page.textContent('#note')) === 'Hazards left: 9', 'Hazards left goes down to 9');
  await page.click(cell(hz), { button: 'right' });
  check(!(await cls(hz)).includes(' f'), 'right-click takes the flag off');
  await page.click('#mode-flag');
  await page.click(cell(hz));
  check((await cls(hz)).includes(' f'), 'Flag mode: a tap flags');
  await page.click(cell(hz));
  check(!(await cls(hz)).includes(' f'), 'Flag mode: a tap again unflags');
  await page.click('#mode-open');
  // Chord: flag all hazards around an open number, then tap it.
  s = await save();
  const cellsNow = s.cells;
  const chordAt = b1.nb.findIndex((l, i) => cellsNow[i] === 1 && b1.nums[i] > 0 && l.some((x) => cellsNow[x] === 0 && !b1.mines[x]));
  if (chordAt >= 0) {
    for (const x of b1.nb[chordAt]) if (b1.mines[x] && cellsNow[x] === 0) await page.click(cell(x), { button: 'right' });
    const before = await openCount();
    await page.click(cell(chordAt));
    check(await openCount() > before && await page.locator('#board .tc.boom').count() === 0, 'tapping a number with all its flags opens the rest around it');
  } else check(true, 'chord: no number to try on this board');
  s = await save();
  check(s.moves > 0 && !s.over && s.elapsed >= 0, 'the game is saved after each move');

  // ---- save and reload: paused, same cells ----
  await page.waitForTimeout(1100);
  await page.reload(); await page.waitForSelector('#board .tc', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'reopening a game in progress starts paused');
  const s2 = await save();
  check(JSON.stringify(s2.cells) === JSON.stringify(s.cells) && s2.code === code1, 'the saved cells and code load back');
  await page.click('#resume');
  check(!(await page.isVisible('#pause-ov')), 'Resume shows the field');
  await page.keyboard.press('p');
  check(await page.isVisible('#pause-ov') && (await page.textContent('#pz-code')) === code1, 'P pauses; the cover shows the code');
  check(await page.locator('#board').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'pause hides the field');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')), 'Esc resumes');

  // ---- win ----
  const win = 'WE-04242';
  await open(win);
  await clearAll(win);
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  check((await page.textContent('#ov-title')) === 'Field cleared!', 'opening every safe cell wins: Field cleared!');
  check(!(await page.isVisible('#ov-again')) && await page.isVisible('#ov-share') && (await page.textContent('#ov-text')).includes('an Easy'), 'win box: Share result, no Try again');
  s = await save();
  check(s.over === 'win' && T.fromCode(win).mines.every((m, i) => !m || s.cells[i] === 2), 'won: every hazard is flagged');
  let st = await stats();
  check(st && st.won >= 1 && st.best && st.best.sE, 'Stats: a win and a best time for Easy');
  await page.screenshot({ path: path.join(SHOTS, 'easy-win-390.png') });
  await page.click('#ov-close');

  // ---- loss and Try again ----
  const lossCode = 'WE-05555', bl = T.fromCode(lossCode);
  await open(lossCode);
  await page.click(cell(bl.start));
  const bad = bl.mines.indexOf(1);
  await page.click(cell(bad));
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  check((await page.textContent('#ov-title')) === 'Oops, a hazard' && await page.locator('#board .tc.boom').count() === 1, 'stepping on a hazard loses and shows it');
  check(await page.locator('#board .tc.mine').count() === bl.n - 1, 'the other hazards are shown');
  check(await page.isVisible('#ov-again') && !(await page.isVisible('#ov-share')), 'loss box: Try again, no Share result');
  st = await stats();
  check(st.played >= 2 && st.won === 1, 'Stats: the loss is counted');
  await page.click('#ov-again');
  s = await save();
  check(s.code === lossCode && !s.over && s.cells.every((v) => v === 0), 'Try again: the same board, fresh');

  // ---- codes: Enter #, links, bad code ----
  await page.click('#enter');
  await page.fill('#code-input', 'wh6 42');
  await page.click('#code-go');
  s = await save();
  check(s.code === 'WH6-00042', 'Enter # plays a hex Hard code: ' + s.code);
  check(await page.locator('#board.hex .tc').count() === 13 * 18, 'Hard Hex: 13 x 18 cells');
  check((await page.getAttribute('#shape-hex', 'aria-pressed')) === 'true' && (await page.inputValue('#level')) === 'H', 'Hex and Hard are shown as chosen');
  await page.click('#enter');
  await page.fill('#code-input', 'Q12');
  await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a board code'), 'a bad code is refused');
  await page.click('#code-cancel');
  await open('WM-00007');
  check((await save()).code === 'WM-00007' && await page.locator('#board .tc').count() === 168, '?p= link opens its board (Medium 12 x 14)');

  // ---- hex: 6 neighbours on screen ----
  const hexCode = 'WE6-00077', bh = T.fromCode(hexCode);
  await open(hexCode);
  await page.click(cell(bh.start));
  const hexShown = await page.$$eval('#board .tc.o', (els) => els.map((e) => [+e.dataset.i, e.textContent]));
  check(hexShown.length > 1 && hexShown.every(([i, t]) => (bh.nums[i] ? String(bh.nums[i]) : '') === t), 'hex numbers count 6 neighbours');
  check(bh.nums.every((k) => k <= 6), 'no hex number above 6');
  // Hex neighbours touch on screen: centres about one cell apart.
  const geo = await page.evaluate((nb) => {
    const r = (i) => document.querySelector(`#board .tc[data-i="${i}"]`).getBoundingClientRect();
    const c = (b) => [b.left + b.width / 2, b.top + b.height / 2];
    const a = r(nb.i), ca = c(a);
    return { w: a.width, d: nb.list.map((j) => { const cb = c(r(j)); return Math.hypot(cb[0] - ca[0], cb[1] - ca[1]); }) };
  }, { i: 4 * 8 + 4, list: T.neighbours(8, 9, true, 4 * 8 + 4) });
  check(geo.d.length === 6 && geo.d.every((x) => Math.abs(x - geo.w) < 2), 'the 6 hex neighbours sit one cell away on screen');
  await page.click('#shape-sq');
  s = await save();
  check(/^WE-\d{5}$/.test(s.code), 'Square switches back to a square board');

  // ---- daily ----
  await page.click('#daily');
  s = await save();
  const today = T.dailyCode('E', false, new Date());
  check(s.code === today && await page.isVisible('#daily-tag'), 'Daily opens today\'s board with a Daily tag: ' + today);
  await page.goto(GAME + '?daily'); await page.waitForSelector('#board .tc', { state: 'attached' });
  check((await save()).code === today, '?daily (the Today chip) opens it too');

  // ---- timer setting ----
  await page.click('#show-timer');
  check(await page.locator('#timer').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'Timer off hides the clock');
  await page.click('#show-timer');
  check(await page.locator('#timer').evaluate((e) => getComputedStyle(e).visibility) === 'visible', 'Timer on shows it');

  // ---- keyboard ----
  const kc = 'WE-00900', bk = T.fromCode(kc);
  await open(kc);
  await page.focus(cell(bk.start));
  await page.keyboard.press(' ');
  check(await openCount() > 1, 'Space opens the cell in focus');

  // ---- fit: 390 and 320, every level and shape, no pan ----
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: W === 390 ? 844 : 640 });
    for (const code of ['WE-00001', 'WM-00001', 'WH-00001', 'WE6-00001', 'WM6-00001', 'WH6-00001']) {
      await open(code);
      const f = await page.evaluate(() => {
        const b = document.getElementById('board').getBoundingClientRect(), c = document.querySelector('#board .tc').getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, left: b.left, right: b.right, cell: c.width };
      });
      check(f.sw <= W && f.left >= 0 && f.right <= W && f.cell >= 20, `${W} px ${code}: fits, no pan, cells ${f.cell.toFixed(0)} px`);
      if (code === 'WH-00001' || code === 'WH6-00001') {
        await page.click(cell(T.fromCode(code).start));
        await page.screenshot({ path: path.join(SHOTS, `${code}-${W}.png`), fullPage: true });
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  await open('WM6-00003');
  await page.click(cell(T.fromCode('WM6-00003').start));
  await page.screenshot({ path: path.join(SHOTS, 'hex-dark-390.png'), fullPage: true });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- how to play, Exit ----
  await open(null);
  await page.click('details.howto summary');
  check(await page.locator('#howto-board .tc').count() === 15 && await page.locator('#howto-board .tc.f').count() === 2, 'How to play shows a small solved field');
  await page.locator('details.howto').screenshot({ path: path.join(SHOTS, 'howto-390.png') });
  await page.click(cell((await save()) ? T.fromCode((await save()).code).start : 0));
  await page.waitForTimeout(1100);
  await page.click('a[data-exit]');
  await page.waitForSelector('#mine');
  s = await save();
  check(s.paused && s.moves > 0, 'Exit saves and pauses');
  check((await page.textContent('#continue')).includes('Minesweeper'), 'the menu Continue lists Minesweeper');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 740 });
    for (const url of [GAME, GAME + 'index.html', GAME + '?p=WH6-00099']) {
      let ok = false;
      try { await page.goto(url); await page.waitForSelector('#board .tc', { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
      check(ok, `offline ${W} px load: ` + url.replace(BASE, './'));
    }
  }
  check((await save()).code === 'WH6-00099', 'offline, a code link still opens its board');
  let menuOk = false;
  try { await page.goto(BASE + '#categories'); await page.waitForSelector(card, { timeout: 5000 }); menuOk = true; } catch (e) { /* reported */ }
  check(menuOk, 'offline load: menu');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
