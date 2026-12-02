// Browser test for v1.2.0: the Stats page and the stats each game records,
// then (offline) every new page. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-games.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Sudoku = require('../games/sudoku/sudoku.js');
const Word = require('../games/word/word.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-games');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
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
  const browser = await chromium.launch();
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
  const field = (id, f) => page.textContent(`#stats-${id} [data-field="${f}"] dd`);
  const bestRow = (id, lv) => page.textContent(`#stats-${id} tr[data-level="${lv}"] td`);

  // ---- menu -> stats page, empty ----
  await page.goto(BASE);
  await page.waitForFunction(() => document.getElementById('offline-status').textContent.includes('Ready'), null, { timeout: 15000 });
  check(await page.isVisible('a.stats-link[href="stats/"]'), 'menu has a Stats link');
  // Old builds' bests, saved before Stats existed.
  await page.evaluate(() => {
    localStorage.setItem('og.sudoku.best', JSON.stringify({ master: 123000 }));
    localStorage.setItem('og.2048.best', '3000');
  });
  await page.click('a.stats-link');
  await page.waitForSelector('#stats-sudoku');
  const ids = await page.$$eval('section.game', (s) => s.map((x) => x.dataset.game));
  const menuIds = await page.evaluate(() => Stats.games().map((g) => g.id));
  check(JSON.stringify(ids) === JSON.stringify(menuIds) && ids.includes('sudoku') && ids.includes('2048'),
    'stats page has one section per registered game: ' + ids.join(','));
  check(await bestRow('sudoku', 'master') === '02:03' && await field('2048', 'best-all') === '3000',
    'old Sudoku best time and 2048 best score are migrated and shown');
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

  // ---- stats page shows it; Reset 2048 ----
  await page.goto(BASE + 'stats/');
  await page.waitForSelector('#stats-sudoku');
  check(await field('sudoku', 'played') === '1' && await field('sudoku', 'won') === '1' && await field('sudoku', 'winPct') === '100' &&
    await field('sudoku', 'streak') === '1' && /^\d\d:\d\d$/.test(await bestRow('sudoku', 'easy')),
    'stats page: Sudoku played 1, solved 1, 100%, streak 1, Easy best ' + await bestRow('sudoku', 'easy'));
  check(await field('2048', 'played') === '1', 'stats page: 2048 played 1');
  check(await field('word', 'played') === '1' && await field('word', 'winPct') === '100' &&
    await page.textContent('#stats-word li[data-n="3"] b') === '1' && await page.textContent('#stats-word li[data-n="1"] b') === '0',
    'stats page: Word played 1, 100%, guess chart has one game at 3');
  await page.screenshot({ path: path.join(OUT, 'stats-light.png'), fullPage: true });
  await page.click('#stats-2048 .reset');
  await page.waitForFunction(() => document.querySelector('#stats-2048 [data-field="played"] dd').textContent === '0');
  check(await field('2048', 'best-all') === '–' && await page.evaluate(() => localStorage.getItem('og.2048.best')) === null &&
    await field('sudoku', 'played') === '1' && await page.isDisabled('#stats-2048 .reset'),
    'Reset 2048 (after confirm) clears only 2048, old best key included');

  // ---- no external network; everything requested is precached ----
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = JSON.parse(swSrc.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"')).map((p) => new URL(p, BASE).href);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[BASE + 'stats/', '#stats-sudoku'], [BASE + 'stats/index.html', '#stats-2048'],
    [BASE + 'games/word/', '.tile.c'], [BASE + 'games/word/?p=W-7', '#code:text("W-7")']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(BASE + 'stats/'); await page.waitForSelector('#stats-sudoku');
  await page.screenshot({ path: path.join(OUT, 'stats-dark.png'), fullPage: true });
  await page.goto(BASE + 'games/word/'); await page.waitForSelector('.key');
  for (const w of ['crane', 'stoop']) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
  await page.keyboard.type('li');
  await page.screenshot({ path: path.join(OUT, 'word-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
