// Browser test for v1.9.0: Nonogram. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-nonogram.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pictures.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-nonogram');
const SHOTS = process.argv[3] || OUT;
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/nonogram/';
const KEY = 'og.nonogram.v1';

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

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.nonogram || null; });
  const cell = (i) => `#board .nc[data-i="${i}"]`;
  const classes = (sel) => page.$$eval(sel, (els) => els.map((e) => e.className));
  async function open(code) {
    await page.goto(GAME + (code ? '?p=' + code : ''));
    await page.waitForSelector('#board .nc');
    if (await page.isVisible('#resume')) await page.click('#resume');
  }
  async function solveByTaps(code) {
    const g = N.fromCode(code).grid;
    for (let i = 0; i < g.length; i++) if (g[i]) await page.click(cell(i));
  }

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(/^v1\.(9|\d{2,})\.\d+$/.test(CV), 'CACHE_VERSION is v1.9.0 or later: ' + CV);

  // ---- menu ----
  await page.goto(BASE + '#categories');   // v1.44.0: every game's card is in Categories
  check((await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, '#g-pics a.card[href="games/nonogram/"] h3')) === 'Nonogram' &&
    (await page.textContent('a.card[href="games/nonogram/"] p')).includes('Paint the hidden picture'), 'menu: Nonogram card in Picture puzzles, "Paint the hidden picture."');
  // Add Nonogram to My games (v1.44.0; Today went in v1.204.0).
  await page.click('button.c-add[data-game="nonogram"]');
  await page.goto(BASE);
  check(await page.locator('#mine-list a.game-card[href="games/nonogram/"]').count() === 1, 'menu: after Add, My games has a Nonogram card');
  await page.click('a.game-card[href="games/nonogram/"]');
  await page.waitForSelector('#board .nc');
  const first = await save();
  check(first && first.code === 'N5-0001' && !first.solved, 'a first visit opens the first 5 x 5 picture: ' + (first && first.code));
  check(await page.locator('#board .nc').count() === 25 && await page.locator('#board .ng-row').count() === 5 && await page.locator('#board .ng-col').count() === 5,
    '5 x 5: 25 squares, 5 row clues, 5 column clues');
  const p1 = N.fromCode('N5-0001');
  const rowText = await page.$$eval('#board .ng-row', (els) => els.map((e) => [...e.querySelectorAll('span')].map((s) => s.textContent).join(' ')));
  check(JSON.stringify(rowText) === JSON.stringify(p1.clues.rows.map((r) => (r.length ? r : [0]).join(' '))), 'row clues are drawn from the picture: ' + rowText.join(' | '));
  for (const [theme, name] of [['light', 'n5-start-light-390.png'], ['dark', 'n5-start-dark-390.png']]) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.reload(); await page.waitForSelector('#board .nc');
    if (await page.isVisible('#resume')) await page.click('#resume');
    await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
  }
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- solve a 5 x 5 by taps: the picture shows in colour, title, win ----
  await open('N5-0001');
  await solveByTaps('N5-0001');
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const won = await save(), st = await stats();
  const bg = await page.$eval(cell(p1.grid.indexOf(1)), (e) => getComputedStyle(e).getPropertyValue('--pc').trim());
  check(won.solved && await page.locator('#board.revealed').count() === 1 && bg === p1.colors[p1.grid.indexOf(1)],
    `solved by taps: the board is revealed in the picture's colours (${bg})`);
  check((await page.textContent('#caption')) === p1.title && (await page.textContent('#ov-text')).includes(p1.title.toLowerCase()),
    `the title shows on solve: "${await page.textContent('#caption')}", "${await page.textContent('#ov-text')}"`);
  check(st && st.won === 1 && st.best.s5 && st.best.s5.timeMs > 0 && st.sums.pictures === 1, 'Stats: a win, best time for 5 x 5, 1 picture collected');
  const pics = await page.evaluate(() => JSON.parse(localStorage.getItem('og.nonogram.pics.v1')));
  check(JSON.stringify(pics) === '["N5-0001"]' && (await page.textContent('#gallery-count')) === '1 of ' + N.PICTURES.length, 'the picture is in the gallery: ' + await page.textContent('#gallery-count'));
  await page.click('#ov-close');
  await page.screenshot({ path: path.join(SHOTS, 'n5-solved-light-390.png'), fullPage: false });
  await page.click('#gallery summary');
  check(await page.locator('.ng-thumb.got svg rect').count() === p1.grid.filter(Boolean).length, 'the gallery draws the solved picture');
  await page.click('#gallery summary');
  // Share: code and time, no title.
  await page.evaluate(() => { delete navigator.share; });
  await page.evaluate(() => document.getElementById('ov-share').click());
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip.includes('N5-0001') && /\d\d:\d\d/.test(clip) && !clip.toLowerCase().includes(p1.title.toLowerCase()) && clip.includes('?p=N5-0001'),
    'Share result: code, time and link, no spoiler: ' + clip);
  // Stats page shows Nonogram.
  await page.goto(BASE + '#stats-nonogram');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-nonogram');
  check((await page.textContent('#g-sheet')).includes('Nonogram') && (await page.textContent('#stats-nonogram')).includes('Pictures collected'), 'the Nonogram sheet shows its stats and Pictures collected');

  // ---- drag paints a run in one stroke; undo takes it back ----
  await open('R10-01234');
  const box = async (i) => (await page.locator(cell(i)).boundingBox());
  let a = await box(10), b = await box(15);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 3, { steps: 6 });
  await page.mouse.up();
  let s = await save();
  check(s.cells.slice(10, 16).every((v) => v === 1) && s.cells[16] === 0 && s.history.length === 1,
    'drag along row 2 fills 6 squares in one stroke (one undo step): ' + s.cells.slice(10, 17).join(''));
  // A drag that wanders off the line stays on its row.
  a = await box(30); b = await box(43);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  s = await save();
  check(s.cells.slice(30, 34).every((v) => v === 1) && s.cells[43] === 0 && s.cells[40] === 0, 'a diagonal drag keeps to the row it started on');
  await page.click('#undo');
  await page.click('#undo');
  s = await save();
  check(s.cells.every((v) => v === 0) && s.history.length === 0, 'undo twice takes both strokes back');
  // Touch: a tap on the touch screen fills too.
  await page.tap(cell(0));
  check((await save()).cells[0] === 1, 'a touch tap fills a square');
  await page.tap(cell(0));
  check((await save()).cells[0] === 0, 'a second tap empties it');

  // ---- X: the mode button, and holding a square ----
  await page.click('#mode-x');
  await page.click(cell(1));
  check((await save()).cells[1] === 2 && (await classes(cell(1)))[0].includes(' x') && (await page.getAttribute('#mode-x', 'aria-pressed')) === 'true',
    'Mark X mode: a tap marks the square X');
  await page.click('#mode-fill');
  const c2 = await box(2);
  await page.mouse.move(c2.x + c2.width / 2, c2.y + c2.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  check((await save()).cells[2] === 2, 'Fill mode: holding a square marks it X');
  await page.click('#undo'); await page.click('#undo');

  // ---- a clue goes grey when its line matches ----
  const p10 = N.fromCode('R10-01234');
  const rk = p10.clues.rows.findIndex((r) => r.length >= 1);
  for (let c = 0; c < 10; c++) if (p10.grid[rk * 10 + c]) await page.click(cell(rk * 10 + c));
  const done = await page.$$eval('#board .ng-row', (els) => els.map((e) => e.classList.contains('done')));
  check(done[rk] === true && done.filter((x, i) => x && p10.clues.rows[i].length).length === 1,
    `row ${rk + 1} clue goes grey once its runs match (${p10.clues.rows[rk].join(' ')})`);
  const greyColour = await page.evaluate((k) => getComputedStyle(document.querySelectorAll('#board .ng-row')[k]).color, rk);
  const inkColour = await page.evaluate((k) => getComputedStyle(document.querySelectorAll('#board .ng-row')[k]).color, (rk + 1) % 10);
  check(greyColour !== inkColour, `grey (${greyColour}) differs from ink (${inkColour})`);
  await page.screenshot({ path: path.join(SHOTS, 'n10-mid-light-390.png'), fullPage: true });

  // ---- Check counts wrong squares ----
  const wrongI = p10.grid.findIndex((v, i) => !v && Math.floor(i / 10) !== rk);
  await page.click(cell(wrongI));
  await page.click('#check');
  const toast = await page.textContent('#status');
  check(toast.includes('1 square is wrong') && (await page.locator('#board .nc.wrong').count()) === 1 && (await save()).checks === 1 &&
    (await page.textContent('#note')) === 'Checks: 1', 'Check: "' + toast + '", one square marked, Checks: 1');
  await page.click(cell(wrongI));
  check((await page.locator('#board .nc.wrong').count()) === 0, 'the marks go after the next move');
  await page.click('#show-mistakes');
  await page.click(cell(wrongI));
  check((await page.locator('#board .nc.wrong').count()) === 1 && (await page.getAttribute('#show-mistakes', 'aria-pressed')) === 'true',
    'Show mistakes on: a wrong square is marked at once');
  await page.click('#show-mistakes');
  check((await page.locator('#board .nc.wrong').count()) === 0, 'Show mistakes is off by default and can be turned off again');
  await page.click('#undo');
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  await page.reload(); await page.waitForSelector('#board .nc'); await page.click('#resume');
  await page.screenshot({ path: path.join(SHOTS, 'n10-mid-dark-390.png'), fullPage: true });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- keyboard ----
  await page.focus(cell(0));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press(' ');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('x');
  s = await save();
  check(s.cells[11] === 1 && s.cells[12] === 2, 'keyboard: arrows move, Space fills, X marks');
  await page.keyboard.press('Backspace');
  check((await save()).cells[12] === 0, 'keyboard: Backspace empties');

  // ---- pause, save, reopen paused ----
  await page.keyboard.press('p');
  check(await page.isVisible('#pause-ov') && (await save()).paused, 'P pauses: the cover hides the board');
  const t1 = (await save()).elapsed;
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')) && (await save()).elapsed - t1 < 400, 'Esc resumes; the clock did not run while paused');
  await page.reload();
  await page.waitForSelector('#board .nc');
  s = await save();
  check(await page.isVisible('#pause-ov') && s.code === 'R10-01234' && s.cells[11] === 1, 'reopening: same puzzle, squares kept, opens paused');
  await page.click('#resume');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check((await save()).paused, 'leaving the page pauses the game');
  await page.reload(); await page.waitForSelector('#board .nc');
  // Menu Continue knows about it.
  await page.goto(BASE);
  check((await page.textContent('#continue')).includes('Nonogram'), 'menu Continue offers the Nonogram in progress');

  // ---- codes: link, Enter #, daily ----
  await page.goto(GAME + '?p=N15-0003');
  await page.waitForSelector('#board .nc');
  check((await page.textContent('#code')) === 'N15-0003' && !page.url().includes('?p=') && (await page.locator('#board .nc').count()) === 225,
    '?p=N15-0003 opens that picture (225 squares) and drops the query');
  await page.click('#enter');
  await page.fill('#code-input', 'Q10-0001');
  await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a puzzle code'), 'Enter #: a bad code says what a code looks like');
  await page.fill('#code-input', 'r5 777');
  await page.click('#code-go');
  check((await page.textContent('#code')) === 'R5-00777', 'Enter #: r5 777 plays R5-00777');
  await page.selectOption('#level', '10');
  await page.goto(GAME + '?daily');
  await page.waitForSelector('#daily-tag:not([hidden])');
  const today = await page.evaluate(() => Nonogram.dailyCode(10, new Date()));
  check((await page.textContent('#code')) === today, "?daily opens today's 10 x 10 picture: " + today);

  // ---- 320 px: it fits, 15 x 15 squares stay 18 px or more ----
  await page.setViewportSize({ width: 320, height: 640 });
  for (const code of ['N15-0001', 'N15-0011', 'N15-0017', 'R15-04242', 'N10-0001', 'N5-0005']) {
    await page.goto(GAME + '?p=' + code);
    await page.waitForSelector('#board .nc');
    if (await page.isVisible('#resume')) await page.click('#resume');
    const fit = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cell: document.querySelector('#board .nc').getBoundingClientRect().width,
      right: document.getElementById('board').getBoundingClientRect().right,
      overflow: [...document.querySelectorAll('#board .ng-row')].some((e) => e.scrollWidth > e.clientWidth + 1) }));
    const min = code.includes('15') ? 18 : 24;
    check(fit.sw <= 320 && fit.right <= 320 && fit.cell >= min && !fit.overflow, `${code} at 320 px: no sideways scroll, squares ${fit.cell} px (>= ${min}), row clues fit`);
  }
  // ---- v1.13.0: Hard (L codes) at 320 px ----
  await page.goto(GAME + '?p=L15-00042');
  await page.waitForSelector('#board .nc');
  check((await page.textContent('#code')) === 'L15-00042' && (await page.textContent('#lv-note')).includes('Hard') && (await page.locator('#board .nc').count()) === 225,
    'Hard: ?p=L15-00042 opens a Hard 15 x 15');
  const hl = N.fromCode('L15-00042');
  const rowsDrawn = await page.$$eval('#board .ng-row', (els) => els.map((e) => [...e.children].map((c) => c.textContent).join(' ')));
  check(JSON.stringify(rowsDrawn) === JSON.stringify(hl.clues.rows.map((r) => (r.length ? r : [0]).join(' '))), 'Hard: clues drawn from the L code');
  await page.click('#lv-hard');
  check((await page.getAttribute('#lv-hard', 'aria-pressed')) === 'true', 'Hard: the Level choice is Hard');
  await page.click('#random');
  check(/^L15-\d{5}$/.test(await page.textContent('#code')), 'Hard: Random gives an L code: ' + await page.textContent('#code'));
  await page.click('#daily');
  check((await page.textContent('#code')) === N.dailyHardCode(15, new Date()), "Hard: Daily gives today's Hard puzzle");
  await page.click('#lv-normal');

  // ---- v1.13.0: 20 x 20 with Zoom at 320 px; Grey finished clues ----
  await page.goto(GAME + '?p=N20-0001');
  await page.waitForSelector('#board .nc');
  if (await page.isVisible('#resume')) await page.click('#resume');
  const z0 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cell: document.querySelector('#board .nc').getBoundingClientRect().width }));
  check(z0.sw <= 320 && z0.cell < 22 && await page.isVisible('#zoom') && !(await page.isVisible('#mode-move')), `20 x 20 at 320: fits (${z0.cell} px squares), Zoom offered, no Move yet`);
  await page.click('#zoom');
  const z1 = await page.evaluate(() => { const w = document.querySelector('.ng-wrap'); return { sw: document.documentElement.scrollWidth, cell: document.querySelector('#board .nc').getBoundingClientRect().width, pans: w.scrollWidth > w.clientWidth, right: w.getBoundingClientRect().right }; });
  check(z1.cell >= 28 && z1.pans && z1.sw <= 320 && z1.right <= 320 && await page.isVisible('#mode-move'), `Zoom: ${z1.cell} px squares, the grid pans inside its strip, page fits, Move shows`);
  await page.evaluate(() => { const w = document.querySelector('.ng-wrap'); w.scrollTop = 200; w.scrollLeft = 150; });
  const sticky = await page.evaluate(() => { const w = document.querySelector('.ng-wrap').getBoundingClientRect(); const c = document.querySelector('#board .ng-col:nth-child(12)').getBoundingClientRect(); const r = document.querySelector('#board .ng-row').getBoundingClientRect(); return { top: Math.abs(c.top - w.top) < 3, left: Math.abs(r.left - w.left) < 3 }; });
  check(sticky.top && sticky.left, 'Zoom: column and row clues stay in view while panning');
  await page.click('#mode-move');
  await page.evaluate(() => { document.querySelector('.ng-wrap').scrollTop = 0; });
  await page.tap(cell(9));
  check((await save()).cells[9] === 0, 'Move: a touch on the grid does not paint');
  await page.click('#mode-fill');
  await page.locator(cell(9)).scrollIntoViewIfNeeded();
  await page.tap(cell(9));
  await page.tap(cell(10));
  check((await save()).cells[9] === 1 && (await save()).cells[10] === 1, 'Fill again: taps paint the zoomed grid');
  check(await page.$eval('#board .ng-row', (e) => e.classList.contains('done')), 'Grey finished clues (on): row 1 [2] goes grey');
  await page.click('#grey-clues');
  check(!(await page.$eval('#board .ng-row', (e) => e.classList.contains('done'))) && (await page.getAttribute('#grey-clues', 'aria-pressed')) === 'false',
    'Grey finished clues off: the finished clue stays ink');
  await page.screenshot({ path: path.join(SHOTS, 'n20-zoom-light-320.png') });
  await page.click('#grey-clues');
  await page.click('#zoom');
  check(!(await page.isVisible('#mode-move')), 'Zoom off: back to the whole grid');

  await page.goto(GAME + '?p=N15-0001');
  await page.waitForSelector('#board .nc');
  const p15 = N.fromCode('N15-0001');
  for (let i = 0; i < 225; i++) if (p15.grid[i] && i < 120) await page.click(cell(i));
  await page.screenshot({ path: path.join(SHOTS, 'n15-mid-light-320.png'), fullPage: true });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  await page.reload(); await page.waitForSelector('#board .nc'); await page.click('#resume');
  await page.screenshot({ path: path.join(SHOTS, 'n15-mid-dark-320.png'), fullPage: true });
  for (let i = 120; i < 225; i++) if (p15.grid[i]) await page.click(cell(i));
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  await page.screenshot({ path: path.join(SHOTS, 'n15-solved-dialog-dark-320.png') });
  await page.click('#ov-close');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(SHOTS, 'n15-solved-dark-320.png') });
  check((await page.textContent('#caption')) === 'Owl' && (await stats()).best.s15, 'a 15 x 15 solves at 320 px: "Owl", best time for 15 x 15');
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await page.reload(); await page.waitForSelector('#board .nc');
  await page.screenshot({ path: path.join(SHOTS, 'n15-solved-light-320.png') });
  // Reduced motion: no fade delay.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(GAME + '?p=N5-0002');
  await page.waitForSelector('#board .nc');
  await solveByTaps('N5-0002');
  const delay = await page.$eval('#board .nc.er.eb', (e) => getComputedStyle(e).transitionDelay);
  check(delay === '0s', 'reduced motion: the colour reveal has no delay (' + delay + ')');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(GAME + '?p=N10-0001');
  await page.waitForSelector('#board .nc');
  await solveByTaps('N10-0001');
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  await page.click('#ov-close');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(SHOTS, 'n10-solved-light-390.png') });
  await page.click('#gallery summary');
  await page.locator('#gallery').screenshot({ path: path.join(SHOTS, 'gallery-light-390.png') });
  await page.click('details.howto:not(#gallery) summary');
  await page.locator('details.howto:not(#gallery)').screenshot({ path: path.join(SHOTS, 'howto-light-390.png') });
  check(await page.locator('#howto-board .nc').count() === 25 && await page.locator('#howto-board .nc.f').count() === 16, 'How to play shows the 5 x 5 heart example');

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
  for (const url of [GAME, GAME + 'index.html', GAME + '?p=R15-00042']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('#board .nc', { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  check((await save()).code === 'R15-00042', 'offline, a code link still opens its puzzle');
  let menuOk = false;
  try { await page.goto(BASE + '#categories'); await page.waitForSelector('a.card[href="games/nonogram/"]', { timeout: 5000 }); menuOk = true; } catch (e) { /* reported */ }
  check(menuOk, 'offline load: menu');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
