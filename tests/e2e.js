// Browser test: pages load, SW precaches everything, offline reload works,
// games respond to keys and restore saved state. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
// Node copy of the logic: the browser must build the same puzzle from a code.
const Sudoku = require('../games/sudoku/sudoku.js');
for (const n of ['hard', 'expert', 'master', 'extreme']) require(`../games/sudoku/lists/${n}.js`);

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
// Serve from a subfolder, like GitHub Pages /<repo>/, to prove relative paths work.
const SUB = '/' + path.basename(ROOT) + '/';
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
  const nCards = require('../js/menu.js').GAMES.length;
  check(await page.locator('.card').count() === nCards && nCards >= 2, `menu shows ${nCards} game cards`);
  check(!(await page.isVisible('#continue')), 'menu: no "Continue" bar before any game');
  const swVer = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  await page.waitForFunction(() => document.getElementById('app-version').textContent !== '', null, { timeout: 5000 }).catch(() => {});
  check(/^v\d+\.\d+\.\d+$/.test(swVer), 'CACHE_VERSION is semver v<MAJOR>.<MINOR>.<BUG_FIX>: ' + swVer);
  check(await page.textContent('#app-version') === 'Version ' + swVer, 'footer shows the cached version: ' + await page.textContent('#app-version'));
  check(await page.isVisible('#check-update'), 'footer shows the "Check for updates" button');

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
  const precache = JSON.parse(swSrc.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/^\s*\/\/.*$/gm, '').replace(/'/g, '"'));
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
  const won = { time: await page.textContent('#ov-time'), code: await page.textContent('#ov-code'),
    mistakes: await page.textContent('#ov-mistakes'), best: await page.textContent('#ov-best') };
  check(/^\d\d:\d\d$/.test(won.time) && won.code === hard.code && /^H-\d{5}$/.test(won.code) && won.mistakes === '0',
    `win dialog shows time, mistakes and code: ${won.time}, ${won.mistakes}, ${won.code}`);
  const bestStore = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.best')));
  check(bestStore && bestStore.hard > 0 && won.best.startsWith(won.time), 'best time saved per level: ' + won.best);
  await page.screenshot({ path: path.join(OUT, 'sudoku-win.png') });
  await page.click('#ov-close');
  await page.screenshot({ path: path.join(OUT, 'sudoku-light.png') });
  const boxS = await page.locator('#board').boundingBox();
  check(boxS.x >= 0 && boxS.x + boxS.width <= 390, 'sudoku board fits a 390px phone width');

  // ---- sudoku: puzzle codes, daily, timer, share ----
  const sstate = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  const shownPuzzle = () => page.$$eval('.cell', (cs) => cs.map((c) => c.classList.contains('given') ? c.textContent : '0').join(''));
  await page.click('#new');
  await page.waitForFunction((old) => JSON.parse(localStorage.getItem('og.sudoku.v1')).code !== old, hard.code);
  let st = await sstate();
  const codeShown = await page.textContent('#code');
  check(/^E-\d{5}$|^M-\d{5}$|^H-\d{5}$/.test(codeShown) && codeShown === st.code, 'puzzle code shown during play: ' + codeShown);
  check(st.puzzle.join('') === Sudoku.fromCode(codeShown).puzzle.join(''), 'browser puzzle for the shown code equals Node puzzle');

  await page.click('#enter');
  await page.fill('#code-input', 'Q-12');  // bad letter (X is a level now)
  await page.click('#code-go');
  check((await page.textContent('#code-err')).length > 10 && await page.locator('#code-ov.show').count() === 1,
    'bad code shows a friendly error and keeps the dialog open');
  await page.fill('#code-input', 'm-48213');
  await page.click('#code-go');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.sudoku.v1')).code === 'M-48213');
  await page.waitForSelector('#code:text("M-48213")');
  st = await sstate();
  const nodeM = Sudoku.fromCode('M-48213');
  check(st.puzzle.join('') === nodeM.puzzle.join('') && st.solution.join('') === nodeM.solution.join(''),
    'Enter puzzle # loads the exact puzzle for M-48213');
  check(await shownPuzzle() === nodeM.puzzle.join('') && st.difficulty === 'medium' &&
    await page.inputValue('#difficulty') === 'medium', 'board shows those givens and level medium');

  // Timer: runs, pauses while the page is hidden, resumes, survives reload.
  const secs = async () => { const [m, s] = (await page.textContent('#timer')).split(':').map(Number); return m * 60 + s; };
  await page.waitForTimeout(2300);
  const t1 = await secs();
  check(t1 >= 2, 'timer advances: ' + await page.textContent('#timer'));
  const setVis = (v) => page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
    Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, v);
  await setVis('hidden');
  const tHidden = await secs();
  const savedHidden = (await sstate()).elapsed;
  await page.waitForTimeout(2200);
  check(await secs() === tHidden && (await sstate()).elapsed === savedHidden && savedHidden >= 2000,
    `timer pauses while hidden (${tHidden}s, saved ${savedHidden} ms)`);
  await setVis('visible');
  await page.waitForTimeout(1300);
  const tBack = await secs();
  check(tBack >= tHidden + 1, `timer resumes when visible again (${tHidden}s -> ${tBack}s)`);
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForSelector('#code:text("M-48213")');
  check(await secs() >= tBack, 'timer restored from the saved game after reload: ' + await page.textContent('#timer'));

  // ---- sudoku: pause ----
  const paused = async () => await page.isVisible('#pause-ov') && await page.getAttribute('#pause', 'aria-pressed') === 'true' &&
    (await sstate()).paused === true && await page.getAttribute('#board', 'aria-hidden') === 'true' &&
    await page.evaluate(() => getComputedStyle(document.getElementById('pad')).visibility === 'hidden');
  const notPaused = async () => !(await page.isVisible('#pause-ov')) && await page.getAttribute('#pause', 'aria-pressed') === 'false' &&
    (await sstate()).paused === false && await page.isVisible('#pad .btn');
  // The reload above reopened a game in progress: it opens paused, clock still.
  let tp = await secs(), ep = (await sstate()).elapsed;
  await page.waitForTimeout(2200);
  check(await paused() && await secs() === tp && (await sstate()).elapsed === ep,
    `reopen mid-game opens paused, clock still (${tp}s ${ep}ms -> ${await secs()}s ${(await sstate()).elapsed}ms, overlay ${await page.isVisible('#pause-ov')}, saved paused ${(await sstate()).paused})`);
  check(await page.textContent('#pz-code') === 'M-48213' && await page.textContent('#pz-level') === 'Medium' &&
    await page.textContent('#pz-time') === await page.textContent('#timer') && /^\d+$/.test(await page.textContent('#pz-mistakes')),
    'pause panel shows code, level, time and mistakes: ' + (await page.innerText('#pause-ov')).replace(/\s+/g, ' '));
  await page.click('#resume');
  await page.waitForTimeout(1300);
  check(await notPaused() && await secs() >= tp + 1 && await page.evaluate(() => document.activeElement.classList.contains('cell')),
    `Resume restarts the timer (${tp}s -> ${await secs()}s) and focuses the board`);
  await page.click('#pause');
  tp = await secs(); ep = (await sstate()).elapsed;
  check(await paused() && await page.evaluate(() => document.activeElement.id === 'resume') &&
    (await page.textContent('#pause-live')).includes('Paused'), 'Pause button: overlay covers board, pad hidden, focus on Resume, announced');
  await page.waitForTimeout(2200);
  check(await secs() === tp && (await sstate()).elapsed === ep, `pause stops the timer (${tp}s stays ${await secs()}s)`);
  await page.screenshot({ path: path.join(OUT, 'sudoku-paused-light.png') });
  // Input is ignored while paused: digits, erase, notes, undo, arrows.
  const before = JSON.stringify(await sstate());
  for (const k of ['5', 'Backspace', 'n', '3', 'u', 'ArrowRight', '7']) await page.keyboard.press(k);
  await page.locator('#board .cell').nth(0).click({ force: true }).catch(() => {});
  check(JSON.stringify(await sstate()) === before && await paused() && await page.isDisabled('#erase') && await page.isDisabled('#notes') &&
    await page.isDisabled('#undo'), 'input (digits, erase, notes, undo) is ignored while paused');
  // Hidden then visible while paused: stays paused.
  await setVis('hidden'); await setVis('visible');
  await page.waitForTimeout(1200);
  check(await paused() && await secs() === tp, 'page hidden then shown while paused: stays paused');
  // Reload while paused: still paused at the same time.
  await page.reload();
  await page.waitForSelector('#code:text("M-48213")');
  await page.waitForTimeout(1200);
  check(await paused() && await secs() === tp && (await sstate()).elapsed === ep, `reload while paused stays paused at ${tp}s`);
  // Esc resumes; P pauses and P resumes.
  await page.keyboard.press('Escape');
  // v1.191.1: wait up to 3 s for the next whole second (a fixed 1.2 s failed when the pause fell just after a tick).
  for (let i = 0; i < 30 && !(await secs() >= tp + 1); i++) await page.waitForTimeout(100);
  check(await notPaused() && await secs() >= tp + 1, 'Esc resumes and the timer runs');
  await page.keyboard.press('p');
  const tP = await secs();
  await page.waitForTimeout(1200);
  check(await paused() && await secs() === tP, 'P pauses');
  await page.keyboard.press('P');
  await page.waitForTimeout(1200);
  check(await notPaused() && await secs() >= tP + 1, 'P again resumes');
  // Not paused by the user: hidden then shown resumes (old behaviour kept).
  await setVis('hidden'); await setVis('visible');
  await page.waitForTimeout(1200);
  check(await notPaused(), 'hidden then shown without Pause: timer resumes, no overlay');
  // Narrow phone: the pause panel fits on the board.
  await page.keyboard.press('p');
  await page.setViewportSize({ width: 320, height: 640 });
  const bw = await page.locator('#board').boundingBox(), rb = await page.locator('#resume').boundingBox(),
    ib = await page.locator('.info').boundingBox(), pb = await page.locator('#pause').boundingBox();
  check(bw.x >= 0 && bw.x + bw.width <= 320 && rb.y >= bw.y && rb.y + rb.height <= bw.y + bw.height &&
    pb.x + pb.width <= 320 && ib.height < 60, 'pause panel and button fit a 320px phone');
  await page.screenshot({ path: path.join(OUT, 'sudoku-paused-320.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  // Menu shows "Continue: Sudoku <code> <mm:ss>"; the card brings the game back paused.
  const saved = (await sstate()).elapsed, mmss = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  await page.click('a.back');
  await page.waitForSelector('#continue');
  check(await page.isVisible('#continue') && await page.textContent('#continue') === 'Continue: Sudoku M-48213 ' + mmss(Math.floor(saved / 1000)) &&
    await page.getAttribute('#continue', 'href') === 'games/sudoku/',
    'menu Continue bar shows: ' + await page.textContent('#continue'));
  await page.screenshot({ path: path.join(OUT, 'menu-continue-light.png') });
  await page.click('a.game-card[href="games/sudoku/"]');
  await page.waitForSelector('#code:text("M-48213")');
  check(await paused(), 'opening Sudoku from the menu continues the game, paused');

  // Daily puzzle for the current level, from the local date.
  await page.click('#daily');
  const dCode = Sudoku.dailyCode('medium', new Date());
  await page.waitForFunction((c) => JSON.parse(localStorage.getItem('og.sudoku.v1')).code === c, dCode);
  st = await sstate();
  check(st.puzzle.join('') === Sudoku.fromCode(dCode).puzzle.join('') && await page.textContent('#code') === dCode &&
    await page.isVisible('#daily-tag'), 'Daily loads today\'s medium puzzle and shows its code: ' + dCode);

  // Share: no navigator.share in desktop headless Chromium, so it copies code + link.
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const hasShare = await page.evaluate(() => !!navigator.share);
  await page.click('#share');
  if (hasShare) {
    check(true, 'share uses navigator.share (present)');
  } else {
    await page.waitForFunction(() => document.getElementById('status').textContent.length > 0);
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    const want = new URL('games/sudoku/?p=' + dCode, BASE).href;
    check(clip.includes(dCode) && clip.includes(want) && (await page.textContent('#status')).includes(dCode),
      'Share copies the code and ?p= link: ' + clip);
  }
  await page.screenshot({ path: path.join(OUT, 'sudoku-code-light.png') });

  // ---- sudoku: list levels (Hard K, Expert X, Master S, Extreme Z) ----
  const opts = await page.$$eval('#difficulty option', (os) => os.map((o) => o.value + ':' + o.textContent));
  check(opts.join(',') === 'easy:Easy,medium:Medium,khard:Hard,expert:Expert,master:Master,extreme:Extreme,hard:Classic hard',
    'level picker lists all levels in order: ' + opts.join(','));
  for (const [diff, L] of [['khard', 'K'], ['expert', 'X'], ['master', 'S'], ['extreme', 'Z']]) {
    await page.selectOption('#difficulty', diff);
    await page.waitForFunction((d) => JSON.parse(localStorage.getItem('og.sudoku.v1')).difficulty === d, diff);
    st = await sstate();
    const shownCode = await page.textContent('#code');
    const node = Sudoku.fromCode(shownCode);
    check(new RegExp('^' + L + '-\\d{4}$').test(shownCode) && shownCode === st.code && node &&
      st.puzzle.join('') === node.puzzle.join('') && await shownPuzzle() === node.puzzle.join('') &&
      Sudoku.list(diff).includes(node.puzzle.join('')),
      `${diff} level loads a list puzzle and shows its code: ${shownCode}`);
  }
  // Expert daily: D-<date>-X, same as Node, Daily tag shown.
  await page.selectOption('#difficulty', 'expert');
  await page.click('#daily');
  const xDaily = Sudoku.dailyCode('expert', new Date());
  await page.waitForFunction((c) => JSON.parse(localStorage.getItem('og.sudoku.v1')).code === c, xDaily);
  st = await sstate();
  check(/^D-\d{8}-X$/.test(xDaily) && await page.textContent('#code') === xDaily && await page.isVisible('#daily-tag') &&
    st.puzzle.join('') === Sudoku.fromCode(xDaily).puzzle.join('') && await shownPuzzle() === st.puzzle.join(''),
    'Expert daily shows its code and the same shuffled puzzle as Node: ' + xDaily);
  // Notes and undo on a list level.
  const xf = st.values.indexOf(0);
  await page.locator('.cell').nth(xf).click();
  await page.keyboard.press('n'); await page.keyboard.press('5'); await page.keyboard.press('n');
  const xw = (st.solution[xf] % 9) + 1;
  await page.keyboard.press(String(xw));
  const xs1 = await sstate();
  await page.keyboard.press('u');
  const xs2 = await sstate();
  check(xs1.values[xf] === xw && xs1.mistakes === 1 && xs2.values[xf] === 0 && xs2.notes[xf] === (1 << 5),
    'notes, mistakes and undo work on an Expert puzzle');
  // Solve it: best time saved under Expert, shown with its label.
  for (let i = 0; i < 81; i++) {
    if (!st.puzzle[i]) { await page.locator('.cell').nth(i).click(); await page.keyboard.press(String(st.solution[i])); }
  }
  const bestX = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.best')));
  check(await page.locator('#overlay.show').count() === 1 && bestX.expert > 0 && bestX.hard > 0 &&
    (await page.textContent('#ov-best')).includes('Expert') && (await page.textContent('#ov-text')).includes("today's Expert"),
    'solving Expert saves a best time per level: ' + await page.textContent('#ov-best'));
  await page.click('#ov-close');
  // Enter puzzle # with a code past the end of the list: friendly "update the app".
  await page.click('#enter');
  await page.fill('#code-input', 'X-0412');
  await page.click('#code-go');
  check(/not in this version/.test(await page.textContent('#code-err')) && await page.locator('#code-ov.show').count() === 1,
    'Enter puzzle # X-0412 (past the list) says to update the app');
  await page.click('#code-cancel');
  await page.screenshot({ path: path.join(OUT, 'sudoku-expert-light.png') });

  // ---- 2048 ----
  await page.goto(BASE + '#categories');   // v1.44.0: 2048 is in Categories, not in a new player's My games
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
  for (const [url, sel] of [[BASE, '.game-card'], [BASE + 'games/sudoku/', '.cell.given'], [BASE + 'games/2048/', '.tile'],
    [BASE + 'index.html', '.game-card'], [BASE + 'games/sudoku/index.html?x=1', '.cell.given']]) {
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
  try { await page.goto(BASE + 'no-such-page/'); await page.waitForSelector('.game-card', { timeout: 5000 }); fb = true; } catch (e) { /* reported */ }
  check(fb, 'offline navigation fallback to the menu');

  // A shared ?p= link opens that exact puzzle with the server gone and the network off.
  let linkOk = false, linkMsg = '';
  try {
    await page.goto(BASE + 'games/sudoku/?p=h-42');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.sudoku.v1')).code === 'H-00042', null, { timeout: 8000 });
    await page.waitForSelector('#code:text("H-00042")');
    const lp = await sstate();
    linkOk = lp.puzzle.join('') === Sudoku.fromCode('H-00042').puzzle.join('') &&
      await shownPuzzle() === lp.puzzle.join('') && !page.url().includes('?p=');
    linkMsg = page.url().replace(BASE, './');
  } catch (e) { linkMsg = String(e).slice(0, 120); }
  check(linkOk, 'offline ?p=H-00042 link loads that exact puzzle (then drops ?p): ' + linkMsg);

  // List-level links offline: X-0212 opens that list puzzle; a D- daily link opens the same daily.
  for (const [link, want] of [['x-212', 'X-0212'], [Sudoku.dailyCode('extreme', new Date()), Sudoku.dailyCode('extreme', new Date())]]) {
    let ok = false, msg = '';
    try {
      await page.goto(BASE + 'games/sudoku/?p=' + link);
      await page.waitForFunction((c) => JSON.parse(localStorage.getItem('og.sudoku.v1')).code === c, want, { timeout: 8000 });
      await page.waitForSelector(`#code:text("${want}")`);
      const lp = await sstate();
      ok = lp.puzzle.join('') === Sudoku.fromCode(want).puzzle.join('') && await shownPuzzle() === lp.puzzle.join('');
      msg = want;
    } catch (e) { msg = String(e).slice(0, 120); }
    check(ok, 'offline ?p=' + link + ' link loads that exact puzzle: ' + msg);
  }
  let tooNew = false, tooNewMsg = '';
  try {
    const before = (await sstate()).code;
    await page.goto(BASE + 'games/sudoku/?p=X-0412');
    await page.waitForFunction(() => /not in this version/.test(document.getElementById('status').textContent), null, { timeout: 5000 });
    tooNewMsg = await page.textContent('#status');
    tooNew = (await sstate()).code === before && await page.textContent('#code') === before;
  } catch (e) { tooNewMsg = String(e).slice(0, 120); }
  check(tooNew, 'offline ?p=X-0412 (past the list) shows "update the app" and keeps the game: ' + tooNewMsg);

  // ---- dark mode screenshots (offline, from cache) ----
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(BASE); await page.waitForSelector('.game-card');
  await page.screenshot({ path: path.join(OUT, 'menu-dark.png') });
  await page.goto(BASE + 'games/sudoku/'); await page.waitForSelector('.cell.given');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check(bg === 'rgb(18, 18, 18)', 'dark mode applies: ' + bg);
  const ovBg = await page.evaluate(() => getComputedStyle(document.getElementById('pause-ov')).backgroundColor);
  check(await page.isVisible('#pause-ov') && ovBg === 'rgb(28, 28, 27)', 'dark mode: game in progress opens paused, dark pause panel: ' + ovBg);
  await page.screenshot({ path: path.join(OUT, 'sudoku-dark.png') });
  await page.goto(BASE + 'games/2048/'); await page.waitForSelector('.tile');
  await page.screenshot({ path: path.join(OUT, '2048-dark.png') });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
