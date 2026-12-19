// Browser test for the easier Codewords (v1.11.0): Easy level by default, red Check,
// smart hint, word helper, letter guide, readable numbers at 320 px, offline.
// Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-codewords.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const CW = require('../games/codewords/codewords.js');
const CLUES = require('../games/codewords/clues.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-codewords');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const CK = 'og.codewords.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  process.on('exit', () => server.kill());
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  const get = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), CK);
  const waitCode = (code) => page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [CK, code]);

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // ---- a new player starts on Easy ----
  await page.goto(BASE + 'games/codewords/');
  await page.waitForFunction((k) => !!localStorage.getItem(k), CK);
  let s = await get();
  check(/^Q8-\d{4}$/.test(s.code) && s.level === 8 && (await page.inputValue('#level')) === '4' && (await page.locator('.sq').count()) === 81,
    'easy: a new player gets an Easy 9 x 9 puzzle with clues (' + s.code + ')');
  check((await page.locator('#level option').allTextContents()).join('|') === 'Easy|Medium|Hard|Expert', 'levels: Easy, Medium, Hard, Expert');
  check((await page.getAttribute('#helper-toggle', 'aria-pressed')) === 'false' && !(await page.isVisible('#helper')), 'easy: Pattern helper is off by default');
  check((await page.getAttribute('#clue-tap', 'aria-pressed')) === 'true' && await page.isVisible('#clue') && s.hints === 0, 'clues: On tap by default, no hint counted before a tap');
  check((await page.locator('#guide b').count()) === 26 && (await page.locator('#guide b').first().textContent()) === 'E', 'letter guide: 26 letters, E first');

  // ---- a fixed Easy puzzle ----
  const code = 'Q4-0010', p = CW.fromCode(code);
  await page.goto(BASE + 'games/codewords/?p=' + code);
  await waitCode(code);
  await page.waitForSelector('.sq', { state: 'attached' });
  const given = Object.keys(p.given).length;
  check(given >= 8 && (await page.locator('.kn.given').count()) === given, 'easy: ' + given + ' starting letters shown');
  const usedGuide = await page.locator('#guide b.used').count();
  check(usedGuide === given, 'letter guide: the ' + given + ' given letters are dim');
  // The v1.11.0 helper checks below run with clues off and the pattern helper on.
  await page.click('#clue-off');
  await page.click('#helper-toggle');
  check(!(await page.isVisible('#clue')) && await page.isVisible('#helper'), 'clues off, pattern helper on');

  // Helper: tap a square in a word with an open square; its word lights up and fitting words show.
  const openIn = (sl) => sl.cells.filter((c) => !p.given[p.nums[c]]).length;
  const slot = p.slots.slice().sort((a, b) => openIn(b) - openIn(a))[0];
  const at = slot.cells[0];
  await page.click(`.sq[data-i="${at}"]`);
  // If the square starts both an across and a down word, the first tap picks across; tap again for down.
  let lit = await page.$$eval('.sq.word, .sq.cur', (els) => els.map((e) => +e.dataset.i).sort((a, b) => a - b));
  if (lit.join() !== slot.cells.slice().sort((a, b) => a - b).join()) {
    await page.click(`.sq[data-i="${at}"]`);
    lit = await page.$$eval('.sq.word, .sq.cur', (els) => els.map((e) => +e.dataset.i).sort((a, b) => a - b));
  }
  check(lit.join() === slot.cells.slice().sort((a, b) => a - b).join(), 'helper: tapping a word highlights all its squares');
  const nums = slot.cells.map((c) => p.nums[c]);
  const want = CW.fits(nums, Object.assign({}, p.given), 8);
  const shown = await page.$$eval('#helper .fit', (els) => els.map((e) => e.textContent));
  const answer = slot.cells.map((c) => p.grid[c]).join('');
  check(shown.length > 0 && shown.length <= 8 && shown.join() === want.words.join(), 'helper: shows the common words that fit (' + shown.length + ' of ' + want.total + ')');
  check(want.total <= 8 || (await page.textContent('#helper')).includes('and ' + (want.total - 8) + ' more'), 'helper: says how many more');
  check(CW.fits(nums, p.given, 999).words.includes(answer), 'helper: the answer is among the words that fit');
  check((await page.locator('#helper button').count()) === 0, 'helper: words are text, never a fill button');
  await page.screenshot({ path: path.join(OUT, 'easy-helper.png'), fullPage: true });

  // ---- Check: wrong letters red in the grid, the number key and the letter keys ----
  const open = []; for (let n = 1; n <= p.count; n++) if (!p.given[n]) open.push(n);
  const unused = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((c) => !Object.values(p.key).includes(c));
  await page.click(`.kn[data-n="${open[0]}"]`);
  await page.click(`#abc [data-ch="${unused[0]}"]`);
  await page.click(`.kn[data-n="${open[1]}"]`);
  await page.click(`#abc [data-ch="${p.key[open[1]]}"]`);
  await page.click('#check');
  s = await get();
  const redSq = await page.locator('.sq.bad').count(), wantSq = p.nums.filter((n) => n === open[0]).length;
  check(s.mistakes === 1 && redSq === wantSq && (await page.locator(`.kn.bad[data-n="${open[0]}"]`).count()) === 1 &&
    (await page.locator(`#abc .btn.bad[data-ch="${unused[0]}"]`).count()) === 1 && (await page.locator('.kn.bad').count()) === 1,
    'check: the wrong letter is red in ' + redSq + ' squares, its number key and its letter key; 1 mistake');
  const red = await page.$eval('.sq.bad', (e) => getComputedStyle(e).color);
  check(/rgb\(179, 32, 30\)/.test(red), 'check: red is the spot colour (' + red + ')');
  check((await page.textContent('#line')).includes(unused[0]), 'check: the line names the wrong letter');
  await page.screenshot({ path: path.join(OUT, 'easy-check.png'), fullPage: true });
  await page.click('#undo');
  await page.click('#undo');

  // ---- Smart hint: the number with the most gain ----
  s = await get();
  const before = s.key, wantHint = CW.hint(p, before);
  await page.click('#hint');
  s = await get();
  check(s.hints === 1 && s.key[wantHint] === p.key[wantHint] && s.locked[wantHint], 'smart hint: reveals number ' + wantHint + ' (the most gain), counts a hint');
  let best = 0; for (let n = 1; n <= p.count; n++) best = Math.max(best, CW.hintGain(p, before, n));
  check(best > 0 && CW.hintGain(p, before, wantHint) === best, 'smart hint: no other number had more gain (' + best + ')');

  // ---- Solve via the UI ----
  for (const n of open) {
    if ((await get()).key[n] === p.key[n]) continue;
    await page.click(`.kn[data-n="${n}"]`);
    await page.click(`#abc [data-ch="${p.key[n]}"]`);
  }
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Solved!' && (await page.textContent('#ov-text')).includes('Easy'), 'easy: solves through the UI; result says Easy');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.codewords);
  check(st.won === 1 && st.best.l4 && st.best.l4.timeMs > 0, 'stats: Easy best time under l4');
  await page.click('#ov-close');

  // ---- Clues (v1.13.0) on a clued Easy puzzle ----
  await page.click('#helper-toggle');
  await page.click('#clue-tap');
  const cc = 'Q8-0010', cp = CW.fromCode(cc);
  await page.goto(BASE + 'games/codewords/?p=' + cc);
  await waitCode(cc);
  await page.waitForSelector('.sq', { state: 'attached' });
  const cslot = cp.slots.filter((sl) => sl.dir === 'a').sort((a, b) => b.cells.length - a.cells.length)[0];
  const cword = cslot.cells.map((i) => cp.grid[i]).join('');
  await page.click(`.sq[data-i="${cslot.cells[0]}"]`);
  let ct = await page.textContent('#clue');
  s = await get();
  check(ct.includes(CLUES[cword]) && ct.includes('Across') && s.hints === 1, 'clue on tap: "' + CLUES[cword] + '" for the across word, 1 hint');
  check(!ct.toUpperCase().includes(cword), 'clue on tap: the clue does not show the answer');
  await page.click(`.sq[data-i="${cslot.cells[1]}"]`);
  s = await get();
  check(s.hints === 1, 'clue on tap: the same word again costs no hint');
  await page.click('#clue-all');
  s = await get();
  const items = await page.locator('#clue-list .cl').count();
  check(await page.isVisible('#clue-list') && items === cp.slots.length && s.hints === 2, 'all clues: a list of all ' + items + ' clues, 1 hint');
  const texts = await page.$$eval('#clue-list .tx', (els) => els.map((e) => e.textContent));
  check(cp.slots.every((sl) => texts.includes(CLUES[sl.cells.map((i) => cp.grid[i]).join('')])), 'all clues: every word has its clue');
  await page.locator('#clue-list .cl').last().click();
  const dslot = cp.slots.filter((sl) => sl.dir === 'd').pop();
  const litD = await page.$$eval('.sq.word, .sq.cur', (els) => els.map((e) => +e.dataset.i).sort((a, b) => a - b));
  check(litD.join() === dslot.cells.slice().sort((a, b) => a - b).join(), 'all clues: tapping a clue selects its word');
  await page.click('#clue-off');
  s = await get();
  check(s.hints === 2 && !(await page.isVisible('#clue-list')), 'all clues: counted once; Off hides clues');
  await page.screenshot({ path: path.join(OUT, 'easy-clues.png'), fullPage: true });
  await page.click('#clue-tap');

  // ---- Helper is off elsewhere; the toggle is kept per level ----
  await page.selectOption('#level', '5');
  await page.waitForFunction(() => /^Q9-/.test((JSON.parse(localStorage.getItem('og.codewords.v1')) || {}).code));
  check((await page.getAttribute('#helper-toggle', 'aria-pressed')) === 'false' && !(await page.isVisible('#helper')), 'medium: Word helper is off by default');
  s = await get();
  check(Object.keys(CW.fromCode(s.code).given).length >= 6, 'medium: 6 or more starting letters');
  await page.click('#helper-toggle');
  check(await page.isVisible('#helper'), 'helper: the toggle turns it on');
  await page.reload();
  await page.waitForSelector('.sq', { state: 'attached' });
  check((await page.getAttribute('#helper-toggle', 'aria-pressed')) === 'true', 'helper: the choice is kept');
  await page.click('#helper-toggle');

  // ---- Old codes still play ----
  await page.goto(BASE + 'games/codewords/?p=Q3-0042');
  await waitCode('Q3-0042');
  await page.waitForSelector('.sq', { state: 'attached' });
  check((await page.locator('.kn.given').count()) === Object.keys(CW.fromCode('Q3-0042').given).length && (await page.inputValue('#level')) === '7',
    'old code Q3-0042: same puzzle, shown as Expert');

  // ---- Numbers 11 px or more at 320 px, every level; keys reachable ----
  for (const [c, label] of [['Q4-0001', 'Easy'], ['Q5-0001', 'Medium'], ['Q6-0001', 'Hard'], ['Q7-0001', 'Expert']]) {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(BASE + 'games/codewords/?p=' + c);
    await waitCode(c);
    await page.waitForSelector('.sq', { state: 'attached' });
    await page.waitForTimeout(100);
    const r = await page.evaluate(() => {
      const fs = [...document.querySelectorAll('.sq .no')].map((e) => parseFloat(getComputedStyle(e).fontSize));
      const pan = document.getElementById('pan');
      return { min: Math.min(...fs), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        pan: pan.scrollWidth > pan.clientWidth, abcRight: document.getElementById('abc').getBoundingClientRect().right };
    });
    check(r.min >= 11 && r.sw <= r.cw && r.abcRight <= 320, label + ' at 320: numbers ' + r.min + ' px, page fits, letter keys on screen' + (r.pan ? ' (grid pans)' : '') + (r.min >= 11 && r.sw <= r.cw && r.abcRight <= 320 ? '' : ' ' + JSON.stringify(r)));
    if (label === 'Expert') {
      check(r.pan, 'Expert at 320: the grid pans sideways');
      // Selecting a square on the far right scrolls it into view.
      const n = CW.fromCode(c), last = n.nums.map((x, i) => (x && i % 13 === 12 ? i : -1)).filter((i) => i >= 0)[0];
      await page.evaluate((i) => { document.querySelector(`.sq[data-i="${i}"]`).click(); }, last);
      const vis = await page.evaluate((i) => { const b = document.querySelector(`.sq[data-i="${i}"]`).getBoundingClientRect(); return b.right <= 320 && b.left >= 0; }, last);
      check(vis, 'Expert at 320: a selected square on the far right is scrolled into view');
      await page.screenshot({ path: path.join(OUT, 'expert-320.png'), fullPage: true });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const url of ['games/codewords/', 'games/codewords/?p=Q8-0123', 'games/codewords/?p=Q4-0123', 'games/codewords/?p=Q7-0005', 'games/codewords/?p=Q1-0003']) {
    let ok = false;
    try { await page.goto(BASE + url); await page.waitForSelector('.sq', { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ./' + url);
  }
  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
