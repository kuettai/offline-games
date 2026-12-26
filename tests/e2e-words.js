// Browser test for v1.10.0 Middle Letter, Codewords and Word Hunt. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-words.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Hive = require('../games/hive/hive.js');
const CW = require('../games/codewords/codewords.js');
const WH = require('../games/wordhunt/wordhunt.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-words');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;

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
  const get = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k);
  const stats = (id) => page.evaluate((i) => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games[i] || null; }, id);
  const waitCode = (key, code) => page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [key, code]);
  const fits = async (w) => {
    await page.setViewportSize({ width: w, height: 700 });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await page.setViewportSize({ width: 390, height: 844 });
    return r.sw <= r.cw;
  };

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  for (const [id, name] of [['hive', 'Middle Letter'], ['codewords', 'Codewords'], ['wordhunt', 'Word Hunt']]) {
    const card = `a.card[href="games/${id}/"]`;
    await page.goto(BASE + '#categories');   // v1.132.3: the home shows My games only (v1.44.0); every card is in Categories
    check(await page.locator(card).count() === 1 && (await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, card + ' h3')) === name &&
      (await page.locator(`#g-word ${card}`).count()) === 1, `menu: ${name} card in the Word group`);
    // Today shows the dailies of My games: add it first (v1.44.0).
    await page.goto(BASE + '#categories');
    await page.click(`button.c-add[data-game="${id}"]`);
    await page.goto(BASE);
    check(await page.locator(`#mine-list a.game-card[href="games/${id}/"]`).count() === 1, `menu: after Add, My games card for ${name}`);
  }
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(/^v1\.\d{2,}\.\d+$/.test(CV), 'CACHE_VERSION is v1.10.0 or later: ' + CV);   // v1.132.3: 3-digit minors too

  // ================= Middle Letter =================
  const HK = 'og.hive.v1';
  await page.goto(BASE + 'games/hive/');
  await page.waitForSelector('.cell', { state: 'attached' });
  const h0 = await get(HK);
  check(Hive.parseCode(h0.code) && (await page.locator('.cell').count()) === 7, 'hive: first open starts a puzzle with 7 cells: ' + h0.code);
  check(/^B-\d{5}$/.test(h0.code) && (await page.getAttribute('#kind-easy', 'aria-pressed')) === 'true', 'hive: a new player gets an Easy hive (B code), Easy picked');
  const e0 = Hive.fromCode(h0.code);
  check(e0.answers.length >= 12 && e0.answers.length <= 25 && (await page.textContent('#found-n')) === '0 of ' + e0.answers.length, 'hive Easy: 12-25 words to find (' + e0.answers.length + ')');
  const hc = 'V-00002', hp = Hive.fromCode(hc);
  await page.goto(BASE + 'games/hive/?p=' + hc);
  await waitCode(HK, hc);
  await page.waitForSelector('.cell', { state: 'attached' });
  check((await page.textContent('#code')) === hc && (await page.textContent('.cell.mid')).toLowerCase() === hp.center, 'hive: ?p= opens that hive, centre letter in the middle');
  await page.screenshot({ path: path.join(OUT, 'hive-start.png'), fullPage: true });
  // Taps: click cells for the first answer.
  const w0 = hp.answers[0];
  for (const ch of w0) await page.click(`.cell[data-l="${ch}"]`);
  check((await page.textContent('#entry')).toLowerCase() === w0, 'hive: tapping cells types the word');
  await page.click('#enter');
  let hs = await get(HK);
  check(hs.found.includes(w0) && (await page.textContent('#found')).toLowerCase().includes(w0), 'hive: Enter takes a right word into the found list');
  // Invalid words are rejected with a reason.
  const tryWord = async (w) => { await page.keyboard.type(w); await page.keyboard.press('Enter'); await page.waitForTimeout(50); return page.textContent('#line'); };
  check(/Too short/.test(await tryWord(hp.center + hp.outer[0])), 'hive: a short word is rejected');
  check(/centre letter/.test(await tryWord(hp.outer.slice(0, 4).join(''))), 'hive: a word without the centre letter is rejected');
  check(/word list|this hive/.test(await tryWord(hp.center.repeat(4))), 'hive: a made-up word is rejected');
  check(/Already found/.test(await tryWord(w0)), 'hive: a word found twice is rejected');
  check((await get(HK)).found.length === 1, 'hive: rejected words are not counted');
  // A real word that is not one of the scored (common) words is a bonus word: kept, no points.
  const bonusW = Hive.generate(2).answers.find((w) => !hp.answers.includes(w));
  const scoreBefore = await page.textContent('#score');
  await tryWord(bonusW);
  hs = await get(HK);
  check(hs.bonus.includes(bonusW) && !hs.found.includes(bonusW) && (await page.textContent('#score')) === scoreBefore &&
    await page.isVisible('#bonus-wrap') && (await page.textContent('#bonus')).toLowerCase().includes(bonusW), 'hive: ' + bonusW + ' is a bonus word, shown apart, no points');
  check(/Already found/.test(await tryWord(bonusW)), 'hive: a bonus word twice is rejected');
  // Shuffle keeps the centre.
  await page.click('#shuffle');
  check((await page.textContent('.cell.mid')).toLowerCase() === hp.center, 'hive: Shuffle keeps the centre letter');
  // Hints panel counts once; reveal counts a hint and gives no points.
  await page.click('#hints');
  await page.waitForSelector('#hint-ov.show');
  check((await page.locator('#hint-two span').count()) > 0 && (await get(HK)).hints === 1, 'hive: Hints shows words left by first two letters, counts 1 hint');
  const gridRows = await page.locator('#hint-grid tbody tr').count();
  const h1 = Hive.hints(hp, (await get(HK)).found);
  check(gridRows === Object.keys(h1.grid).length + 1 && (await page.textContent('#hint-grid tbody tr:last-child td:last-child')) === String(hp.answers.length - 1),
    'hive: the hints grid has a row per first letter and the total left (' + (hp.answers.length - 1) + ')');
  await page.click('#first');
  hs = await get(HK);
  check(hs.hints === 2 && hs.starts.length === 1 && (await page.textContent('#hint-starts')).includes(hs.starts[0][0].toUpperCase()), 'hive: Show first letter shows a start and counts a hint');
  await page.click('#reveal');
  hs = await get(HK);
  check(hs.hints === 3 && hs.revealed.length === 1 && hs.found.length === 2 && (await page.textContent('#score')) === String(Hive.score(w0)), 'hive: Reveal adds a word for no points and counts a hint');
  // Pause, save, reopen.
  await page.keyboard.press('Escape');
  check(await page.isVisible('#pause-ov') && (await get(HK)).paused === true, 'hive: Esc pauses; the cover hides the letters');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')), 'hive: Esc resumes');
  await page.screenshot({ path: path.join(OUT, 'hive-mid.png'), fullPage: true });
  await page.reload();
  await page.waitForSelector('.cell', { state: 'attached' });
  check(await page.isVisible('#pause-ov') && (await get(HK)).found.length === 2, 'hive: reopening keeps the words and starts paused');
  await page.click('#resume');
  check(await fits(320), 'hive: fits 320 px');
  // Play to Brilliant, then to Full hive.
  for (const w of hp.answers) {
    if ((await get(HK)).found.includes(w)) continue;
    if (await page.isVisible('#overlay.show')) await page.click('#ov-keep');
    await page.keyboard.type(w); await page.keyboard.press('Enter');
  }
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Full hive!' && (await get(HK)).full === true, 'hive: every word found shows Full hive!');
  await page.screenshot({ path: path.join(OUT, 'hive-end.png'), fullPage: true });
  let st = await stats('hive');
  check(st && st.played === 1 && st.won === 1 && st.best.all && st.best.all.timeMs > 0, 'hive: Stats recorded once at Brilliant (played 1, won 1, time)');
  // Daily.
  await page.click('#ov-new');
  await page.click('#daily');
  await waitCode(HK, Hive.dailyCode(new Date(), true));
  check(await page.isVisible('#daily-tag'), 'hive: Daily opens today\'s hive with a Daily tag');

  // ================= Codewords =================
  const CK = 'og.codewords.v1';
  const cc = 'Q1-0003', cp = CW.fromCode(cc);
  await page.goto(BASE + 'games/codewords/?p=' + cc);
  await waitCode(CK, cc);
  await page.waitForSelector('.sq', { state: 'attached' });
  check((await page.locator('.sq:not(.blk)').count()) === cp.nums.filter(Boolean).length && (await page.locator('.kn').count()) === cp.count,
    'codewords: ?p= opens that grid, one key per number');
  const givenN = Object.keys(cp.given).map(Number);
  check((await page.locator('.kn.given').count()) === givenN.length, 'codewords: starting letters are shown in the key');
  await page.screenshot({ path: path.join(OUT, 'codewords-start.png'), fullPage: true });
  const open = []; for (let n = 1; n <= cp.count; n++) if (!cp.given[n]) open.push(n);
  const unused = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((c) => !Object.values(cp.key).includes(c));
  // A wrong letter, then Check: red, a mistake.
  await page.click(`.kn[data-n="${open[0]}"]`);
  await page.click(`#abc [data-ch="${unused[0] || 'Z'}"]`);
  await page.click('#check');
  let cs = await get(CK);
  check(cs.mistakes === 1 && cs.bad[open[0]] && (await page.locator(`.kn.bad[data-n="${open[0]}"]`).count()) === 1, 'codewords: Check marks a wrong letter red and counts a mistake');
  await page.click('#undo');
  check(!(await get(CK)).key[open[0]], 'codewords: Undo clears it');
  // Hint reveals a letter.
  await page.click('#hint');
  cs = await get(CK);
  const hinted = open.find((n) => cs.key[n]);
  check(cs.hints === 1 && hinted && cs.key[hinted] === cp.key[hinted] && cs.locked[hinted], 'codewords: Hint shows one letter and locks it');
  // Pause and reopen.
  await page.keyboard.press('Escape');
  check(await page.isVisible('#pause-ov'), 'codewords: Esc pauses');
  await page.reload();
  await page.waitForSelector('.sq', { state: 'attached' });
  check(await page.isVisible('#pause-ov') && (await get(CK)).hints === 1, 'codewords: reopening keeps the game and starts paused');
  await page.click('#resume');
  check(await fits(320), 'codewords: fits 320 px');
  // Fill the rest: tap a number, then type its letter.
  let half = 0;
  for (const n of open) {
    if ((await get(CK)).key[n] === cp.key[n]) continue;
    await page.click(`.kn[data-n="${n}"]`);
    await page.keyboard.press(cp.key[n]);
    if (++half === Math.floor(open.length / 2)) await page.screenshot({ path: path.join(OUT, 'codewords-mid.png'), fullPage: true });
  }
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Solved!' && (await page.textContent('#ov-mis')) === '1' && (await page.textContent('#ov-hints')) === '1', 'codewords: solving shows Solved! with 1 mistake, 1 hint');
  await page.screenshot({ path: path.join(OUT, 'codewords-end.png'), fullPage: true });
  st = await stats('codewords');
  check(st && st.won === 1 && st.best.l1 && st.best.l1.timeMs > 0, 'codewords: Stats recorded the win and best time for 9 x 9');
  await page.click('#ov-close');
  check((await page.inputValue('#level')) === '5', 'codewords: a Q1 code shows as Medium');
  await page.selectOption('#level', '7');
  await page.waitForFunction(() => /^Q7-/.test((JSON.parse(localStorage.getItem('og.codewords.v1')) || {}).code));
  await page.click('#daily');
  await waitCode(CK, CW.dailyCode(7, new Date()));
  check(await page.isVisible('#daily-tag') && (await page.locator('.sq').count()) === 169, 'codewords: Daily plays today\'s 13 x 13 puzzle');
  check(await fits(320), 'codewords: 13 x 13 fits 320 px');
  await page.click('#enter-code');
  await page.fill('#code-input', 'Q0-1');
  await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a puzzle code'), 'codewords: Enter # rejects a bad code');
  await page.fill('#code-input', 'q2 5');
  await page.click('#code-go');
  await waitCode(CK, 'Q2-0005');
  check(true, 'codewords: Enter # plays Q2-0005');

  // ================= Word Hunt =================
  const WK = 'og.wordhunt.v1';
  const wc = 'G4-00007', wg = WH.fromCode(wc);
  await page.goto(BASE + 'games/wordhunt/?p=' + wc);
  await waitCode(WK, wc);
  await page.waitForSelector('.tile', { state: 'attached' });
  check((await page.locator('.tile').count()) === 16 && (await page.textContent('#mode-tag')) === '2 min', 'wordhunt: ?p= opens that 4 x 4 grid, timed 2 min by default');
  await page.screenshot({ path: path.join(OUT, 'wordhunt-start.png'), fullPage: true });
  // Drag a word.
  // v1.132.3: read each tile's live centre (the grid moves when the found list and the line grow).
  const at = async (i) => page.$eval(`.tile[data-i="${i}"]`, (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const drag = async (cells) => {
    const p0 = await at(cells[0]); await page.mouse.move(p0.x, p0.y); await page.mouse.down();
    for (const i of cells.slice(1)) { const p = await at(i); await page.mouse.move(p.x, p.y, { steps: 5 }); }
    await page.mouse.up();
  };
  const dw = wg.common.find((w) => w.length >= 4);
  await drag(WH.pathOf(wg.tiles, 4, dw));
  let ws = await get(WK);
  check(ws.found.includes(dw), 'wordhunt: dragging across tiles finds ' + dw);
  // Tap a word: tap each tile, tap the last again.
  const tw = wg.common.find((w) => w.length === 3 && w !== dw);
  const tp = WH.pathOf(wg.tiles, 4, tw);
  for (const i of tp) await page.click(`.tile[data-i="${i}"]`);
  await page.click(`.tile[data-i="${tp[tp.length - 1]}"]`);
  check((await get(WK)).found.includes(tw), 'wordhunt: tapping tiles then the last again finds ' + tw);
  // Invalid: not a word; not touching; too short.
  await page.keyboard.type('qqq'); await page.keyboard.press('Enter');
  check(/touch|word list/.test(await page.textContent('#line')), 'wordhunt: a word not on the grid is rejected');
  await drag([0, 1]);
  check((await get(WK)).found.length === 2 && /short/.test(await page.textContent('#line')), 'wordhunt: a 2-letter drag is too short: ' + (await get(WK)).found.length + ' found, line "' + await page.textContent('#line') + '"');
  await page.keyboard.type(dw); await page.keyboard.press('Enter');
  check(/Already/.test(await page.textContent('#line')), 'wordhunt: a word found twice is rejected');
  // Pause (timed), reopen.
  await page.keyboard.press('p');
  const tPaused = await page.textContent('#timer');
  await page.waitForTimeout(1300);
  check(await page.isVisible('#pause-ov') && (await page.textContent('#timer')) === tPaused, 'wordhunt: P pauses the timed clock');
  await page.reload();
  await page.waitForSelector('.tile', { state: 'attached' });
  check(await page.isVisible('#pause-ov') && (await get(WK)).found.length === 2, 'wordhunt: reopening keeps the words and starts paused');
  await page.click('#resume');
  await page.screenshot({ path: path.join(OUT, 'wordhunt-mid.png'), fullPage: true });
  check(await fits(320), 'wordhunt: fits 320 px');
  // Time runs out: push the saved clock near the end.
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.elapsed = 119000; s.paused = true; localStorage.setItem(k, JSON.stringify(s));
    Storage.prototype.setItem = function () {};   // the page's own save on unload must not undo this
  }, WK);
  await page.reload();
  await page.waitForSelector('.tile', { state: 'attached' });
  await page.click('#resume');
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  ws = await get(WK);
  const possible = new Set(wg.common.concat(ws.found)).size;
  check((await page.textContent('#ov-title')) === 'Time!' && ws.over && (await page.locator('#all li').count()) === possible &&
    (await page.locator('#all li.miss').count()) === possible - 2, 'wordhunt: time up shows every word, the 2 found ones in pencil');
  await page.screenshot({ path: path.join(OUT, 'wordhunt-end.png'), fullPage: true });
  st = await stats('wordhunt');
  check(st && st.played === 1 && st.best['s4-t2'] && st.best['s4-t2'].score === WH.points([dw, tw]), 'wordhunt: Stats recorded the score for 4 x 4, 2 min');
  // Relaxed mode and Finish, on 5 x 5.
  await page.click('#ov-close');
  await page.click('.modes [data-mode="r"]');
  await page.selectOption('#size', '5');
  await page.waitForFunction(() => /^G5-/.test((JSON.parse(localStorage.getItem('og.wordhunt.v1')) || {}).code));
  ws = await get(WK);
  check(ws.mode === 'r' && (await page.locator('.tile').count()) === 25, 'wordhunt: Relaxed 5 x 5 grid');
  await page.click('#daily');
  await waitCode(WK, WH.dailyCode(5, new Date()));
  const g5 = WH.fromCode(WH.dailyCode(5, new Date()));
  await page.keyboard.type(g5.common[0]); await page.keyboard.press('Enter');
  await page.click('#finish');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Finished' && (await get(WK)).over, 'wordhunt: Finish ends a relaxed grid');
  check(await page.evaluate(() => Stats.dailyDone('wordhunt')), 'wordhunt: the daily counts as done');
  check(await fits(320), 'wordhunt: 5 x 5 fits 320 px');

  // ---- stats page ----
  await page.goto(BASE + '#stats');   // v1.211.0 the home Stats list: one row a game with stats
  await page.waitForSelector('#st-list .st-row');
  for (const id of ['hive', 'codewords', 'wordhunt']) check(await page.locator('#st-list .st-row[data-game="' + id + '"]').count() === 1, 'Stats list has a row for ' + id);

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
  for (const [url, sel] of [['games/hive/', '.cell'], ['games/hive/?p=V-00042', '.cell'], ['games/codewords/', '.sq'], ['games/codewords/?p=Q2-0001', '.sq'],
    ['games/wordhunt/', '.tile'], ['games/wordhunt/?p=G4-00042', '.tile']]) {
    let ok = false;
    try { await page.goto(BASE + url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ./' + url);
  }
  await page.waitForTimeout(200);
  check((await get(WK)).code === 'G4-00042', 'offline: a code link still opens its grid');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
