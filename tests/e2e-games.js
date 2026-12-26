// Browser test for v1.2.0 (+ v1.2.1 Enter word #): the Stats page and the stats each game records,
// then (offline) every new page. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-games.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Sudoku = require('../games/sudoku/sudoku.js');
const Word = require('../games/word/word.js');
const Snake = require('../games/snake/snake.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-games');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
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
  const server = await startServer();
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());
  const stats = (id) => page.evaluate((id) => {
    const all = JSON.parse(localStorage.getItem('og.stats.v1') || 'null');
    return all && all.games[id] || null;
  }, id);
  // v1.211.0 each game's stats are in its (i) sheet on the home page: #stats-<id> opens it there.
  const openStats = async (id) => { await page.goto(BASE + '#stats-' + id); await page.waitForSelector('#stats-' + id); };
  const field = (id, f) => page.textContent(`#stats-${id} [data-field="${f}"] dd`);
  const bestRow = (id, lv) => page.textContent(`#stats-${id} tr[data-level="${lv}"] td`);

  // ---- menu -> stats page, empty ----
  // The test server can take a moment to start: retry the first load.
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  check(await page.getAttribute('#m-stats', 'href') === '#stats', 'menu ☰ has a Stats link (the home Stats list, v1.211.0)');
  check(await page.locator('a.card').count() === require('../js/menu.js').GAMES.length && (await page.textContent('a.card[href="games/sudoku/"] p')).includes('Six levels'),
    'menu lists every game in js/menu.js (Categories) and the new Sudoku line');
  await page.screenshot({ path: path.join(OUT, 'menu-light.png'), fullPage: true });
  // Old builds' bests, saved before Stats existed.
  await page.evaluate(() => {
    localStorage.setItem('og.sudoku.best', JSON.stringify({ master: 123000 }));
    localStorage.setItem('og.2048.best', '3000');
  });
  await page.click('#menu-open');
  await page.click('#m-stats');
  await page.waitForSelector('#st-list .st-row');
  const ids = await page.$$eval('#st-list .st-row', (s) => s.map((x) => x.dataset.game));
  check(ids.length === 2 && ids.includes('sudoku') && ids.includes('2048'),
    'Stats list: one row a game with stats (the old bests): ' + ids.join(','));
  await openStats('sudoku');
  const oldSudoku = await bestRow('sudoku', 'master');
  await openStats('2048');
  check(oldSudoku === '02:03' && await field('2048', 'best-all') === '3000',
    'old Sudoku best time and 2048 best score are migrated and shown');
  await openStats('sudoku');
  check(await field('sudoku', 'played') === '0', 'no games played yet');

  // ---- Sudoku: solve E-00001 -> played 1, solved 1, best Easy time ----
  await page.goto(BASE + 'games/sudoku/?p=E-1');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.sudoku.v1')) || {}).code === 'E-00001');
  await page.waitForSelector('.cell.given');
  const sz = Sudoku.fromCode('E-00001');
  for (let i = 0; i < 81; i++) {
    if (!sz.puzzle[i]) { await page.locator('.cell').nth(i).click(); await page.keyboard.press(String(sz.solution[i])); }
  }
  await page.waitForSelector('#overlay.show');
  const ss = await stats('sudoku');
  check(ss && ss.played === 1 && ss.won === 1 && ss.best.easy.timeMs > 0 && ss.best.master.timeMs === 123000,
    'Sudoku win is recorded: played 1, won 1, Easy best time, old Master time kept');

  // ---- 2048: a started game replaced by New -> played 1 ----
  await page.goto(BASE + 'games/2048/');
  await page.waitForSelector('.tile');
  await page.evaluate(() => localStorage.setItem('og.2048.v1', JSON.stringify(
    { values: [2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2], score: 120, prev: null, won: false })));
  await page.reload();
  await page.waitForSelector('.tile');
  await page.click('#new');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.2048.v1')).score === 0);
  const s2 = await stats('2048');
  check(s2 && s2.played === 1 && s2.best.all.score === 3000, '2048 game is recorded on New: played 1, best stays 3000');


  // ---- Word ----
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const wstate = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.word.v1')));
  const today = Word.daily(new Date());
  await page.goto(BASE + 'games/word/');
  await page.waitForSelector('.key');
  check(await page.textContent('#code') === today.code && await page.isVisible('#daily-tag') && (await wstate()).daily === today.date,
    'Word opens today\'s daily word first: ' + today.code);
  const ansW = Word.answer(today.index);
  const [g1, g2] = ['crane', 'stoop', 'light'].filter((w) => w !== ansW);
  await page.keyboard.type('xqzzv');
  await page.keyboard.press('Enter');
  check((await page.textContent('#status')).includes('Not in the word list') && (await wstate()).rows.length === 0,
    'Word: a made-up word is refused with a message');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type(g1);          // physical keyboard
  await page.keyboard.press('Enter');
  for (const ch of g2) await page.click(`.key[data-k="${ch}"]`);  // on-screen keyboard
  await page.click('.key[data-k="Enter"]');
  const cls = await page.$$eval('.row', (rs) => rs.slice(0, 2).map((r) => [...r.children].map((t) => (t.className.match(/\b([cpa])\b/) || ['', '-'])[1]).join('')));
  check(cls[0] === Word.score(g1, ansW) && cls[1] === Word.score(g2, ansW),
    `Word: tiles show the same feedback as Node (${g1} ${cls[0]}, ${g2} ${cls[1]})`);
  const shape = await page.evaluate(() => {
    const p = document.querySelector('.tile.p'), c = document.querySelector('.tile.c'), a = document.querySelector('.tile.a');
    return { p: p && getComputedStyle(p).borderRadius, c: c && getComputedStyle(c).borderRadius, a: !!a };
  });
  check(!shape.p || shape.p === '50%', 'Word: "in the word" tiles are circles (second cue besides colour): ' + JSON.stringify(shape));
  await page.keyboard.type(ansW.slice(0, 2));
  await page.reload();
  await page.waitForSelector('.tile.filled');
  let ws = await wstate();
  check(ws.rows.length === 2 && ws.cur === ansW.slice(0, 2) &&
    (await page.$$eval('.row:nth-child(3) .tile', (ts) => ts.map((t) => t.textContent).join(''))) === ansW.slice(0, 2),
    'Word: guesses and the half-typed row survive a reload');
  await page.screenshot({ path: path.join(OUT, 'word-light.png') });
  await page.keyboard.type(ansW.slice(2));
  await page.keyboard.press('Enter');
  await page.waitForSelector('#overlay.show');
  const sw = await stats('word');
  check((await page.textContent('#ov-title')) === 'Solved' && sw && sw.played === 1 && sw.won === 1 && sw.dist['3'] === 1,
    'Word: solving in 3 shows Solved and records played 1, won 1, distribution 3');
  await page.click('#ov-share');
  await page.waitForFunction(() => document.getElementById('status').textContent.length > 0);
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  const wantShare = Word.shareText({ code: today.code, rows: [g1, g2, ansW].map((w) => ({ word: w, score: Word.score(w, ansW) })), won: true, hard: false, daily: today.date });
  check(clip.startsWith(wantShare + '\n') && clip.includes(new URL('games/word/?p=' + today.code, BASE).href) && !clip.toLowerCase().includes(ansW),
    'Word share: emoji grid + code + link, no letters: ' + JSON.stringify(clip));
  await page.click('#ov-close');
  // A shared link opens that exact word, and it is not marked daily.
  await page.goto(BASE + 'games/word/?p=w-123');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.word.v1')).code === 'W-123');
  check(await page.textContent('#code') === 'W-123' && !(await page.isVisible('#daily-tag')) && !page.url().includes('?p='),
    'Word: ?p=W-123 opens word W-123');
  // Hard mode: on before the first guess, then a guess that drops a green is refused.
  await page.click('#hard');
  const a123 = Word.answer(123);
  let probe = null;
  for (let i = 0; i < Word.COUNT && !probe; i++) { const w = Word.answer(i); if (w !== a123 && /c/.test(Word.score(w, a123))) probe = w; }
  if (probe) {
    await page.keyboard.type(probe); await page.keyboard.press('Enter');
    const gi = Word.score(probe, a123).indexOf('c');
    let breaker = null;
    for (let i = 0; i < Word.COUNT && !breaker; i++) { const w = Word.answer(i); if (w[gi] !== probe[gi]) breaker = w; }
    await page.keyboard.type(breaker); await page.keyboard.press('Enter');
    ws = await wstate();
    check(ws.hard === true && ws.rows.length === 1 && /must be/.test(await page.textContent('#status')),
      `Word hard mode: "${breaker}" after "${probe}" is refused: ` + await page.textContent('#status'));
  } else {
    check(true, 'Word hard mode: (no probe word with a green for W-123; covered by logic tests)');
  }
  // Enter word #: bad code, too-new code, a bare number, Esc. Letters typed in the box never reach the board.
  const codeOpen = () => page.locator('#code-ov.show').count().then((n) => n === 1);
  const curBefore = (await wstate()).cur;
  await page.click('#enter');
  await page.fill('#code-input', 'Q-9');
  await page.press('#code-input', 'Enter');
  check(/not a word code/.test(await page.textContent('#code-err')) && await codeOpen() &&
    await page.getAttribute('#code-input', 'aria-invalid') === 'true' && (await wstate()).cur === curBefore,
    'Enter word #: "Q-9" is refused with a message, box stays open, board untouched');
  await page.screenshot({ path: path.join(OUT, 'word-enter-light.png') });
  await page.fill('#code-input', 'W-' + Word.COUNT);
  await page.click('#code-go');
  check(/not in this version/.test(await page.textContent('#code-err')) && await codeOpen() && (await wstate()).code === 'W-123',
    `Enter word #: W-${Word.COUNT} (past the list) says to update the app`);
  await page.keyboard.press('Escape');
  check(!(await codeOpen()) && (await wstate()).code === 'W-123', 'Enter word #: Esc closes the box and keeps the game');
  await page.click('#enter');
  check(await page.inputValue('#code-input') === '' && await page.textContent('#code-err') === '', 'Enter word #: opens empty, no old error');
  // The word being played, as a bare number: keeps its progress (no loss counted). Switching is checked offline below.
  const rowsBefore = (await wstate()).rows.length;
  await page.fill('#code-input', ' 123 ');
  await page.click('#code-go');
  check(!(await codeOpen()) && await page.textContent('#code') === 'W-123' && (await wstate()).rows.length === rowsBefore,
    'Enter word #: "123" (the current word) closes the box and keeps progress');


  // ---- Snake ----
  const steps = async () => Number(await page.getAttribute('#board', 'data-steps'));
  const panelTitle = async () => (await page.isVisible('#panel')) ? await page.textContent('#pn-title') : '';
  await page.goto(BASE + 'games/snake/');
  await page.waitForSelector('#board');
  // Apples land at random. The wrap game below runs straight down column 3 for seconds and is recorded at its last
  // speed (Fast); when it ate 2 apples, Best on Fast became 2 and the score-1 checks failed. Math.random 0 puts every
  // new apple at [0, 0], off that column, so it eats at most the first one. A reload brings the real Math.random back.
  await page.evaluate(() => { Math.random = () => 0; });
  check(await panelTitle() === 'Snake' && await page.textContent('#go-label') === 'Start' && await steps() === 0,
    'Snake opens ready, with a Start button');
  // Step rate: wrap edges, so a straight run never ends; measure Slow, Normal and Fast. v1.211.1: on a page of its own
  // with Playwright's fake clock, so a busy machine can't drop frames or stretch the 1.5 s between two reads: the clock
  // stands still and runFor() plays exactly 300 ms, then 1500 ms, of animation frames.
  const rctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await rctx.clock.install();
  const rp = await rctx.newPage();
  rp.on('pageerror', (e) => errors.push(String(e)));
  await rp.goto(BASE + 'games/snake/');
  await rp.waitForSelector('#board');
  await rp.clock.pauseAt(Date.now() + 1000);
  const rsteps = async () => Number(await rp.getAttribute('#board', 'data-steps'));
  const rate = async (speed) => {
    await rp.selectOption('#speed', speed);
    await rp.keyboard.press('ArrowDown');            // starts and turns
    await rp.clock.runFor(300);
    const a = await rsteps();
    await rp.clock.runFor(1500);
    const b = await rsteps();
    await rp.keyboard.press('p');
    return (b - a) / 1.5;
  };
  await rp.selectOption('#edges', 'wrap');
  const slow = await rate('slow'), normal = await rate('normal'), fast = await rate('fast');
  await rctx.close();
  // The same settings on the real page, then a short real run: P below pauses it.
  await page.selectOption('#edges', 'wrap');
  await page.selectOption('#speed', 'fast');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(300);
  await page.keyboard.press('p');
  check(slow > 5 && slow < 8 && normal > 8 && normal < 11.5 && fast > 13 && fast < 17 && fast > slow * 1.8,
    `Snake speed changes the step rate: slow ${slow.toFixed(1)}/s, normal ${normal.toFixed(1)}/s, fast ${fast.toFixed(1)}/s (want ~6.7, 10, 15.4)`);
  check(await panelTitle() === 'Paused' && await page.getAttribute('#pause', 'aria-pressed') === 'true', 'Snake: P pauses');
  let sp0 = await steps();
  await page.waitForTimeout(600);
  check(await steps() === sp0, 'Snake: no steps while paused');
  await page.keyboard.press('Escape');
  // Wait for a step (up to 5 s) rather than a fixed 400 ms: a busy machine can hold back the first frames.
  await page.waitForFunction((n) => Number(document.getElementById('board').dataset.steps) > n, sp0, { timeout: 5000 }).catch(() => {});
  check(await steps() > sp0 && !(await page.isVisible('#panel')), 'Snake: Esc resumes');
  await page.screenshot({ path: path.join(OUT, 'snake-light.png') });
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  });
  sp0 = await steps();
  await page.waitForTimeout(500);
  check(await panelTitle() === 'Paused' && await steps() === sp0, 'Snake: pauses by itself when the page is hidden');
  await page.reload();
  await page.waitForSelector('#board');
  check(await panelTitle() === 'Paused' && await steps() === sp0 && await page.inputValue('#speed') === 'fast' && await page.inputValue('#edges') === 'wrap',
    'Snake: a paused game and the settings survive a reload');
  // Eat one apple, then hit the wall: walls, Fast, food right in front of the head.
  await page.selectOption('#edges', 'walls');
  const sn = Snake.create({});
  sn.food = [5, sn.snake[0][1]];
  await page.evaluate((g) => localStorage.setItem('og.snake.v1', JSON.stringify(g)), { st: sn, set: { speed: 'fast', wrap: false, grow: false } });
  await page.reload();
  await page.waitForSelector('#board');
  // The next apple is random: about 1 game in 25 it fell on the row ahead (x 6-16), the snake ate it too and scored 2.
  // Math.random 0 puts it at [0, 0], off the row, so this game always scores 1. Restored after the game.
  await page.evaluate(() => { window.__rnd = Math.random; Math.random = () => 0; });
  await page.click('#go');
  await page.waitForFunction(() => document.getElementById('pn-title').textContent === 'Game over' && !document.getElementById('panel').hidden, null, { timeout: 8000 });
  await page.evaluate(() => { Math.random = window.__rnd; });
  const ssn = await stats('snake');
  check(await page.textContent('#score') === '1' && ssn && ssn.best.fast.score === 1 && ssn.sums.apples >= 1 && ssn.played >= 2 && await page.textContent('#best') === '1',
    `Snake: game over records score 1 as best on Fast, score ${await page.textContent('#score')}, apples ${ssn && ssn.sums.apples}, played ${ssn && ssn.played}`);
  // Swipe on the board starts a new game and steers.
  await page.click('#go');
  await page.keyboard.press('p');
  const bb = await page.locator('#board').boundingBox();
  await page.selectOption('#speed', 'slow');
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2 - 60, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => Number(document.getElementById('board').dataset.steps) > 0, null, { timeout: 5000 }).catch(() => {});
  check(await steps() > 0 && !(await page.isVisible('#panel')), 'Snake: a swipe starts the game');
  await page.keyboard.press('p');

  // ---- stats page shows it; Reset 2048 ----
  await openStats('sudoku');
  check(await field('sudoku', 'played') === '1' && await field('sudoku', 'won') === '1' && await field('sudoku', 'winPct') === '100' &&
    await field('sudoku', 'streak') === '1' && /^\d\d:\d\d$/.test(await bestRow('sudoku', 'easy')),
    'stats page: Sudoku played 1, solved 1, 100%, streak 1, Easy best ' + await bestRow('sudoku', 'easy'));
  await openStats('2048');
  check(await field('2048', 'played') === '1', 'stats page: 2048 played 1');
  await openStats('word');
  check(await field('word', 'played') === '1' && await field('word', 'winPct') === '100' &&
    await page.textContent('#stats-word li[data-n="3"] b') === '1' && await page.textContent('#stats-word li[data-n="1"] b') === '0',
    'stats page: Word played 1, 100%, guess chart has one game at 3');
  await openStats('snake');
  check(Number(await field('snake', 'played')) >= 2 && await bestRow('snake', 'fast') === '1' && Number(await field('snake', 'sum-apples')) >= 1,
    'stats page: Snake played, best on Fast 1, apples eaten');
  await page.goto(BASE + '#stats'); await page.waitForSelector('#st-list .st-row');
  await page.screenshot({ path: path.join(OUT, 'stats-light.png'), fullPage: true });
  await openStats('2048');
  await page.click('#stats-2048 .reset');
  await page.waitForFunction(() => document.querySelector('#stats-2048 [data-field="played"] dd').textContent === '0');
  check(await field('2048', 'best-all') === '–' && await page.evaluate(() => localStorage.getItem('og.2048.best')) === null &&
    await page.evaluate(() => Stats.summary('sudoku').played) === 1 && await page.isDisabled('#stats-2048 .reset'),
    'Reset 2048 (after confirm) clears only 2048, old best key included');

  // ---- no external network; everything requested is precached ----
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = JSON.parse(swSrc.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/^\s*\/\/.*$/gm, '').replace(/'/g, '"')).map((p) => new URL(p, BASE).href);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[BASE + 'stats/', '#st-list .st-row'], [BASE + 'stats/#stats-sudoku', '#stats-sudoku'], [BASE + 'stats/index.html', '#view-stats'],
    [BASE + 'games/word/', '.tile.c'], [BASE + 'games/word/?p=W-7', '#code:text("W-7")'], [BASE + 'games/snake/', '#panel'],
    [BASE + '#categories', 'a.card[href="games/snake/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.emulateMedia({ colorScheme: 'dark' });
  await openStats('sudoku');
  await page.screenshot({ path: path.join(OUT, 'stats-dark.png'), fullPage: true });
  await page.goto(BASE + 'games/word/'); await page.waitForSelector('.key');
  for (const w of ['crane', 'stoop']) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
  await page.keyboard.type('li');
  await page.screenshot({ path: path.join(OUT, 'word-dark.png') });
  await page.click('#enter');
  await page.fill('#code-input', 'w-9');
  await page.screenshot({ path: path.join(OUT, 'word-enter-dark.png') });
  await page.press('#code-input', 'Enter');
  let offCode = false;
  try { await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.word.v1')).code === 'W-9', null, { timeout: 5000 }); offCode = true; } catch (e) { /* reported */ }
  check(offCode && await page.textContent('#code') === 'W-9' && (await wstate()).rows.length === 0,
    'offline: Enter word # w-9 opens word W-9 on a fresh board');
  await page.goto(BASE + 'games/snake/'); await page.waitForSelector('#board');
  await page.selectOption('#edges', 'wrap'); await page.selectOption('#speed', 'normal');
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(900); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'snake-dark.png') });
  await page.keyboard.press('p');
  await page.goto(BASE); await page.waitForSelector('.game-card');
  await page.screenshot({ path: path.join(OUT, 'menu-dark.png'), fullPage: true });
  await page.emulateMedia({ colorScheme: 'light' });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
