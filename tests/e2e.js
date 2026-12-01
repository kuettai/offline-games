// Browser test: pages load, SW precaches everything, offline reload works,
// games respond to keys and restore saved state. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out');
const PORT = 8000 + Math.floor(Math.random() * 900);
// Serve from a subfolder, like GitHub Pages /<repo>/, to prove relative paths work.
const SUB = '/offline-apps/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

function startServer() {
  const proc = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  return new Promise((resolve) => setTimeout(() => resolve(proc), 800));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  // ---- menu + service worker ----
  await page.goto(BASE);
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null || document.getElementById('offline-status').textContent.includes('Ready'), null, { timeout: 15000 });
  check((await page.textContent('#offline-status')).includes('Ready'), 'service worker registered and ready');
  check(await page.locator('.card').count() === 2, 'menu shows 2 game cards');

  const swInfo = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const names = await caches.keys();
    const cache = await caches.open(names[0]);
    const keys = (await cache.keys()).map((r) => r.url);
    return { scope: reg.scope, names, keys };
  });
  check(swInfo.scope === BASE, 'SW scope is the app root: ' + swInfo.scope);
  check(swInfo.names.length === 1 && swInfo.names[0].startsWith('offline-games-'), 'one versioned cache: ' + swInfo.names.join(','));
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = JSON.parse(swSrc.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const expected = precache.map((p) => new URL(p, BASE).href);
  const missing = expected.filter((u) => !swInfo.keys.includes(u));
  check(missing.length === 0, `all ${expected.length} precache entries cached` + (missing.length ? ' missing: ' + missing : ''));
  const onDisk = precache.filter((p) => !p.endsWith('/')).filter((p) => !fs.existsSync(path.join(ROOT, p)));
  check(onDisk.length === 0, 'every precache entry exists on disk' + (onDisk.length ? ': ' + onDisk : ''));

  const manifest = await (await page.request.get(BASE + 'manifest.webmanifest')).json();
  check(manifest.display === 'standalone' && manifest.start_url === './' && manifest.scope === './', 'manifest: standalone, start_url and scope "./"');
  check(manifest.icons.some((i) => i.purpose === 'maskable') && manifest.icons.some((i) => i.sizes === '512x512'), 'manifest has 512 and maskable icons');
  await page.screenshot({ path: path.join(OUT, 'menu-light.png') });

  // ---- sudoku ----
  await page.click('a[href="games/sudoku/"]');
  await page.waitForSelector('.cell');
  await page.waitForFunction(() => document.querySelectorAll('.cell.given').length > 0);
  const givens = await page.locator('.cell.given').count();
  check(givens === 40, 'sudoku easy has 40 givens: ' + givens);
  // Enter a deliberately wrong digit into the selected (first empty) cell.
  const sol = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  const first = sol.values.indexOf(0);
  const wrong = (sol.solution[first] % 9) + 1;
  await page.keyboard.press(String(wrong));
  check(await page.locator('.cell.wrong').count() === 1, 'wrong digit is highlighted');
  check((await page.textContent('#mistakes')).includes('1'), 'mistake counter is 1');
  await page.keyboard.press('u');
  check(await page.locator('.cell.wrong').count() === 0, 'undo removes the wrong digit');
  await page.keyboard.press('n');
  await page.keyboard.press('3');
  await page.keyboard.press('7');
  check(await page.locator('.cell.sel .notes span').filter({ hasText: /[37]/ }).count() === 2, 'notes mode adds pencil marks');
  await page.keyboard.press('n');
  await page.keyboard.press(String(sol.solution[first]));
  await page.reload();
  await page.waitForSelector('.cell.given');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  check(after.values[first] === sol.solution[first] && after.puzzle.join() === sol.puzzle.join(), 'sudoku game restored after reload');
  await page.selectOption('#difficulty', 'hard');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.sudoku.v1')).difficulty === 'hard');
  const hardGivens = await page.locator('.cell.given').count();
  check(hardGivens >= 24 && hardGivens <= 30, 'hard puzzle has 24-30 givens: ' + hardGivens);
  // Solve the puzzle through the UI to check the win dialog.
  const hard = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  await page.locator('.cell').nth(0).click();
  for (let i = 0; i < 81; i++) {
    if (!hard.puzzle[i]) {
      await page.locator('.cell').nth(i).click();
      await page.keyboard.press(String(hard.solution[i]));
    }
  }
  check(await page.locator('#overlay.show').count() === 1, 'solving shows the win dialog');
  await page.click('#ov-close');
  await page.screenshot({ path: path.join(OUT, 'sudoku-light.png') });
  const boxS = await page.locator('#board').boundingBox();
  check(boxS.x >= 0 && boxS.x + boxS.width <= 390, 'sudoku board fits a 390px phone width');

  // ---- 2048 ----
  await page.goto(BASE);
  await page.click('a[href="games/2048/"]');
  await page.waitForSelector('.tile');
  check(await page.locator('.tile').count() === 2, '2048 starts with 2 tiles');
  let movedOnce = false;
  for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
    const before = await page.evaluate(() => localStorage.getItem('og.2048.v1'));
    await page.keyboard.press(k);
    await page.waitForTimeout(150);
    if (before !== await page.evaluate(() => localStorage.getItem('og.2048.v1'))) movedOnce = true;
  }
  check(movedOnce, 'arrow keys move tiles and save state');
  // Swipe with a touch-like pointer drag.
  const box = await page.locator('#board').boundingBox();
  const st1 = await page.evaluate(() => localStorage.getItem('og.2048.v1'));
  for (const [dx, dy] of [[-120, 0], [0, -120], [120, 0], [0, 120]]) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(150);
  }
  check(st1 !== await page.evaluate(() => localStorage.getItem('og.2048.v1')), 'swipe gestures move tiles');
  const s2048 = await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')));
  check(await page.locator('#undo').isEnabled(), 'undo is available after a move');
  await page.click('#undo');
  check(await page.locator('#undo').isDisabled(), 'undo works once, then is disabled');
  const sAfterUndo = await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')));
  check(JSON.stringify(sAfterUndo.values) === JSON.stringify(s2048.prev.values), 'undo restores previous board');
  await page.reload();
  await page.waitForSelector('.tile');
  const sReload = await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')));
  const shown = (await page.locator('.tile').allTextContents()).map(Number).sort((a, b) => a - b);
  check(JSON.stringify(shown) === JSON.stringify(sReload.values.filter(Boolean).sort((a, b) => a - b)), '2048 board restored after reload');
  check(Number(await page.textContent('#best')) >= Number(await page.textContent('#score')), 'best score >= score');
  await page.screenshot({ path: path.join(OUT, '2048-light.png') });

  // ---- no external network ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !expected.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline: stop the server AND go offline, then reload every page ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[BASE, '.card'], [BASE + 'games/sudoku/', '.cell.given'], [BASE + 'games/2048/', '.tile'],
    [BASE + 'index.html', '.card'], [BASE + 'games/sudoku/index.html?x=1', '.cell.given']]) {
    let ok = false;
    try {
      await page.goto(url);
      await page.waitForSelector(sel, { timeout: 5000 });
      ok = true;
    } catch (e) { /* reported below */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  // Unknown page offline falls back to the menu.
  let fb = false;
  try { await page.goto(BASE + 'no-such-page/'); await page.waitForSelector('.card', { timeout: 5000 }); fb = true; } catch (e) { /* reported */ }
  check(fb, 'offline navigation fallback to the menu');

  // ---- dark mode screenshots (offline, from cache) ----
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(BASE); await page.waitForSelector('.card');
  await page.screenshot({ path: path.join(OUT, 'menu-dark.png') });
  await page.goto(BASE + 'games/sudoku/'); await page.waitForSelector('.cell.given');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check(bg === 'rgb(21, 23, 27)', 'dark mode applies: ' + bg);
  await page.screenshot({ path: path.join(OUT, 'sudoku-dark.png') });
  await page.goto(BASE + 'games/2048/'); await page.waitForSelector('.tile');
  await page.screenshot({ path: path.join(OUT, '2048-dark.png') });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
