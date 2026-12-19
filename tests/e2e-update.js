// Browser test of the update path: a CACHE_VERSION bump reaches users safely.
// First, a phone still on the old live cache 'offline-games-v5' updates to the
// current version and is left with only that cache.
// Serves a COPY of the app from a scratch folder, installs it, saves games,
// then edits the copy (new CACHE_VERSION + a visible change) twice: once seen
// from the menu, once from inside Sudoku. Checks the new worker waits, the
// banner shows, a tap switches versions with one reload, only the new cache is
// left, saved games survive, and everything still works offline. Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-update.js [outDir]
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-update');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SRV = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'og-update-'));
const NAME = path.basename(ROOT);
const APP = path.join(SRV, NAME);
const BASE = `http://127.0.0.1:${PORT}/${NAME}/`;
const NOT_SHIPPED = new Set(['.git', 'tests', 'tools', 'node_modules']);

let failures = 0;
let server = null;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

function edit(rel, from, to) {
  const p = path.join(APP, rel);
  const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(from)) throw new Error(`${rel}: "${from}" not found`);
  fs.writeFileSync(p, s.replace(from, to));
}

// Semver BUG_FIX bump, as a small fix would: v1.1.0 -> v1.1.1.
function bumpFix(v) {
  const m = v.match(/^v(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error('CACHE_VERSION is not v<MAJOR>.<MINOR>.<BUG_FIX>: ' + v);
  return `v${m[1]}.${m[2]}.${+m[3] + 1}`;
}

function startServer() {
  const proc = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', SRV],
    { stdio: 'ignore' });
  return new Promise((resolve) => setTimeout(() => resolve(proc), 800));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.cpSync(ROOT, APP, { recursive: true,
    filter: (src) => !NOT_SHIPPED.has(path.relative(ROOT, src).split(path.sep)[0]) });
  const startVer = fs.readFileSync(path.join(APP, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  server = await startServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  const cacheNames = () => page.evaluate(() => caches.keys());
  const ls = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  const intro = () => page.textContent('.intro');

  // ---- a phone with the old live cache offline-games-v5 updates ----
  {
    const old = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const p = await old.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    edit('sw.js', `CACHE_VERSION = '${startVer}'`, "CACHE_VERSION = 'v5'");
    await p.goto(BASE);
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const before = await p.evaluate(() => caches.keys());
    check(JSON.stringify(before) === '["offline-games-v5"]', 'old phone: starts with only offline-games-v5: ' + before);
    // The test server's Last-Modified has 1 s steps: wait so the new sw.js is not a 304.
    await p.waitForTimeout(1100);
    edit('sw.js', "CACHE_VERSION = 'v5'", `CACHE_VERSION = '${startVer}'`);
    await p.goto(BASE);
    await p.waitForSelector('#update-banner', { timeout: 15000 });
    await Promise.all([p.waitForEvent('load', { timeout: 10000 }), p.click('#update-reload')]);
    await p.waitForFunction(() => document.getElementById('app-version').textContent !== '', null, { timeout: 5000 }).catch(() => {});
    const after = await p.evaluate(() => caches.keys());
    check(JSON.stringify(after) === JSON.stringify(['offline-games-' + startVer]) &&
      await p.textContent('#app-version') === 'Version ' + startVer,
      `old phone: after Reload only offline-games-${startVer}, footer "Version ${startVer}": ` + after);
    await old.close();
  }

  // ---- install the starting version ----
  await page.goto(BASE);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  check(JSON.stringify(await cacheNames()) === JSON.stringify(['offline-games-' + startVer]),
    'start: one cache offline-games-' + startVer);
  const oldIntro = await intro();

  // ---- save a Sudoku game in progress and a 2048 board ----
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('.cell.given');
  let s = await ls('og.sudoku.v1');
  const cell = s.values.indexOf(0);
  await page.locator('.cell').nth(cell).click();
  await page.keyboard.press(String(s.solution[cell]));
  const sudoku = await ls('og.sudoku.v1');
  check(sudoku.values[cell] === sudoku.solution[cell], 'sudoku: a move is saved (game in progress)');

  await page.goto(BASE + 'games/2048/');
  await page.waitForSelector('.tile');
  for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) { await page.keyboard.press(k); await page.waitForTimeout(120); }
  const board = await ls('og.2048.v1');
  check(board && board.values.filter(Boolean).length >= 3, '2048: board with moves is saved');

  const sudokuKept = async () => {
    const now = await ls('og.sudoku.v1');
    return now && now.code === sudoku.code && now.puzzle.join() === sudoku.puzzle.join() && now.values.join() === sudoku.values.join();
  };
  const boardKept = async () => {
    const now = await ls('og.2048.v1');
    return now && now.values.join() === board.values.join() && now.score === board.score;
  };

  // Tap Reload, then count how many times the page loads in the next moments.
  async function tapReload() {
    let loads = 0;
    const onLoad = () => loads++;
    page.on('load', onLoad);
    await Promise.all([page.waitForEvent('load', { timeout: 10000 }), page.click('#update-reload')]);
    await page.waitForTimeout(1500);
    page.off('load', onLoad);
    return loads;
  }

  // ---- update 1, seen from the menu ----
  const v1 = bumpFix(startVer);
  edit('sw.js', `CACHE_VERSION = '${startVer}'`, `CACHE_VERSION = '${v1}'`);
  edit('index.html', 'Works without internet.', 'Works without internet. Update one is here.');
  await page.goto(BASE);
  await page.waitForSelector('#update-banner', { timeout: 15000 });
  check(await page.isVisible('#update-banner') && (await page.textContent('#update-banner')).includes('New version ready'),
    'menu: banner "New version ready" appears');
  await page.waitForTimeout(1000);
  const waiting = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return { waiting: !!reg.waiting, names: await caches.keys() };
  });
  check(waiting.waiting && await intro() === oldIntro && waiting.names.includes('offline-games-' + startVer) &&
    waiting.names.includes('offline-games-' + v1), 'new worker waits: old page still served, both caches present: ' + waiting.names);
  const bb = await page.locator('#update-banner').boundingBox();
  check(bb.x >= 0 && bb.x + bb.width <= 390 && bb.height < 70, `banner fits 390px phone width (${Math.round(bb.width)}x${Math.round(bb.height)})`);
  await page.screenshot({ path: path.join(OUT, 'banner-menu-light.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  // js/theme.js (Auto) switches data-theme on the media-query change event.
  await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', null, { timeout: 2000 }).catch(() => null);
  const dbg = await page.evaluate(() => getComputedStyle(document.getElementById('update-banner')).backgroundColor);
  check(dbg === 'rgb(28, 28, 27)', 'banner uses dark colors in dark mode: ' + dbg);
  await page.screenshot({ path: path.join(OUT, 'banner-menu-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  const loads1 = await tapReload();
  check(loads1 === 1, 'tap Reload: page reloads exactly once: ' + loads1);
  check(JSON.stringify(await cacheNames()) === JSON.stringify(['offline-games-' + v1]),
    'after update 1: only the new cache, old one deleted: ' + await cacheNames());
  check((await intro()).includes('Update one is here.'), 'after update 1: changed menu file is served');
  check(await page.locator('#update-banner').count() === 0, 'after update 1: no banner');
  check(await sudokuKept() && await boardKept(), 'after update 1: saved Sudoku game and 2048 board kept');

  // ---- update 2, seen from inside a Sudoku game in progress ----
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('.cell.given');
  const v2 = bumpFix(v1);
  edit('sw.js', `CACHE_VERSION = '${v1}'`, `CACHE_VERSION = '${v2}'`);
  edit('games/sudoku/index.html', '<h1>Sudoku</h1>', '<h1>Sudoku 2</h1>');
  await page.reload();
  await page.waitForSelector('#update-banner', { timeout: 15000 });
  check(await page.textContent('h1') === 'Sudoku', 'in game: banner appears, old game page still served until the tap');
  const bbG = await page.locator('#update-banner').boundingBox();
  check(bbG.x >= 0 && bbG.x + bbG.width <= 390, 'in game: banner fits 390px phone width');
  await page.screenshot({ path: path.join(OUT, 'banner-sudoku-light.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.screenshot({ path: path.join(OUT, 'banner-sudoku-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  const loads2 = await tapReload();
  check(loads2 === 1, 'in game: tap Reload reloads exactly once: ' + loads2);
  await page.waitForSelector('.cell.given');
  check(await page.textContent('h1') === 'Sudoku 2', 'after update 2: changed game file is served');
  check(JSON.stringify(await cacheNames()) === JSON.stringify(['offline-games-' + v2]),
    'after update 2: only the new cache: ' + await cacheNames());
  const shownVal = await page.locator('.cell').nth(cell).textContent();
  check(await sudokuKept() && shownVal.trim() === String(sudoku.solution[cell]),
    'after update 2: Sudoku game in progress survived, move still on the board');
  await page.goto(BASE + 'games/2048/');
  await page.waitForSelector('.tile');
  const tiles = (await page.locator('.tile').allTextContents()).map(Number).sort((a, b) => a - b);
  check(await boardKept() && tiles.join() === board.values.filter(Boolean).sort((a, b) => a - b).join(),
    'after update 2: 2048 board survived and is shown');

  // ---- update 3, found by the "Check for updates" button on the menu ----
  await page.goto(BASE);
  await page.waitForFunction(() => document.getElementById('app-version').textContent !== '', null, { timeout: 5000 }).catch(() => {});
  check(await page.textContent('#app-version') === 'Version ' + v2, 'menu footer shows the active version: ' + await page.textContent('#app-version'));
  const status = () => page.textContent('#update-status');
  // Click and read in one go: the handler sets "Checking" and disables the button synchronously.
  const during = await page.evaluate(() => {
    const b = document.getElementById('check-update');
    b.click();
    return { disabled: b.disabled, text: document.getElementById('update-status').textContent };
  });
  check(during.disabled && during.text.startsWith('Checking'), 'check: button disabled and "Checking" shown while it runs: ' + during.text);
  await page.waitForFunction(() => !/^Checking/.test(document.getElementById('update-status').textContent), null, { timeout: 10000 });
  check(await status() === 'You have the latest version' && !(await page.isDisabled('#check-update')),
    'check, no new version: "You have the latest version", button enabled again: ' + await status());
  check(await page.getAttribute('#update-status', 'aria-live') === 'polite', 'check status is an aria-live region');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 700 });
    const fb = await page.locator('footer').boundingBox();
    const bt = await page.locator('#check-update').boundingBox();
    check(fb.x >= 0 && fb.x + fb.width <= w && bt.x >= 0 && bt.x + bt.width <= w, `footer and button fit ${w}px width`);
  }
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, 'check-latest-320-light.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.screenshot({ path: path.join(OUT, 'check-latest-320-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 390, height: 844 });

  const v3 = bumpFix(v2);
  edit('sw.js', `CACHE_VERSION = '${v2}'`, `CACHE_VERSION = '${v3}'`);
  edit('index.html', 'Update one is here.', 'Update one is here. Three too.');
  // Keyboard: focus the button and press Enter.
  await page.focus('#check-update');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !/^Checking/.test(document.getElementById('update-status').textContent), null, { timeout: 10000 });
  check(await status() === 'New version found', 'check, after a bump: "New version found": ' + await status());
  await page.waitForSelector('#update-banner', { timeout: 15000 });
  check(await page.isVisible('#update-banner'), 'check: the "New version ready" banner appears');
  await page.screenshot({ path: path.join(OUT, 'check-found-light.png') });
  const loads3 = await tapReload();
  check(loads3 === 1, 'check: tap Reload reloads exactly once: ' + loads3);
  await page.waitForFunction(() => document.getElementById('app-version').textContent !== '', null, { timeout: 5000 }).catch(() => {});
  check((await intro()).includes('Three too.') && await page.textContent('#app-version') === 'Version ' + v3 &&
    JSON.stringify(await cacheNames()) === JSON.stringify(['offline-games-' + v3]),
    'check: Reload applied it: new text, footer "Version ' + v3 + '", only the new cache: ' + await cacheNames());

  // ---- offline after the update ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  const offFail = []; page.on('requestfailed', (r) => offFail.push(r.url().replace(BASE, './')));
  for (const [url, sel, test] of [
    [BASE, '#mine-list a.game-card', async () => (await intro()).includes('Update one is here. Three too.')],   // v1.132.3: the home shows My games (a.game-card) since v1.44.0; .card is only in Categories
    [BASE + 'games/sudoku/', '.cell.given', async () => await page.textContent('h1') === 'Sudoku 2' && await sudokuKept()],
    [BASE + 'games/2048/', '.tile', boardKept]]) {
    let ok = false, why = '';
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = await test(); if (!ok) why = 'its check said no'; } catch (e) { why = String(e.message || e).split('\n')[0] + '; failed: ' + offFail.slice(0, 4).join(', ') + '; page: ' + (await page.evaluate(() => document.body ? document.body.innerText.slice(0, 120) : '').catch(() => '?')); }
    check(ok, 'offline after update: ' + url.replace(BASE, './') + ' loads the new version' + (ok ? '' : ' (' + why + ')'));
  }

  // Offline tap on the menu button.
  await page.goto(BASE);
  await page.waitForSelector('#check-update:not([hidden])', { timeout: 5000 });
  await page.click('#check-update');
  check(await status() === "You're offline. Try again when online.", 'check while offline: offline message: ' + await status());
  // Online, but the server is gone: the failed fetch is treated as offline too.
  await context.setOffline(false);
  await page.click('#check-update');
  await page.waitForFunction(() => !/^Checking/.test(document.getElementById('update-status').textContent), null, { timeout: 10000 });
  check(await status() === "You're offline. Try again when online.", 'check with the server down: offline message: ' + await status());
  await context.setOffline(true);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  await browser.close();
  fs.rmSync(SRV, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); if (server) server.kill(); process.exit(1); });
