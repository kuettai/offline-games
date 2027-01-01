// Browser test for Sudoku v1.20.0: a number never replaces another ("Erase first"), press and hold
// to clear, Assist locks right numbers, a cell counts once for a combo, an Assist win is a plain win (v1.347.0),
// helped best times (Next trick / Pip hint) kept apart (game result + Stats page), and a v1.19.2 save resumes. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-sudoku.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Sudoku = require('../games/sudoku/sudoku.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-sudoku');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function watchFx() {
  window.__fx = { badge: 0, texts: [] };
  new MutationObserver((list) => {
    list.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.classList && n.classList.contains('fx-badge')) { window.__fx.badge++; setTimeout(() => window.__fx.texts.push(n.textContent), 0); }
    }));
  }).observe(document, { childList: true, subtree: true });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const errors = [];
  async function newPage() {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
    await context.addInitScript(watchFx);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) {
      const res = await page.goto(BASE).catch(() => null);
      if (res && res.ok()) break;
      await sleep(250);
    }
    return page;
  }
  const z = Sudoku.fromCode('E-00001');
  const empties = [];
  for (let i = 0; i < 81; i++) if (!z.puzzle[i]) empties.push(i);
  const cell = (p, i) => p.locator('.cell').nth(i);
  const enter = async (p, i, d) => { await cell(p, i).click(); await p.keyboard.press(String(d)); };
  const tapPad = async (p, i, d) => { await cell(p, i).click(); await p.click(`#pad [data-n="${d}"]`); };
  const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  const status = (p) => p.textContent('#status');
  const openSudoku = async (p) => {
    await p.goto(BASE + 'games/sudoku/?p=E-1');
    await p.waitForFunction(() => (JSON.parse(localStorage.getItem('og.sudoku.v1')) || {}).code === 'E-00001');
    await p.waitForSelector('.cell.given');
  };
  const wrong = (i) => z.solution[i] % 9 + 1;
  const a = empties[0], b = empties[1], c = empties[2];

  // ---- normal mode: no overwrite ----
  let page = await newPage();
  await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: true })));
  await openSudoku(page);
  await tapPad(page, a, z.solution[a]);
  await page.click(`#pad [data-n="${wrong(a)}"]`);
  let s = await state(page);
  check(s.values[a] === z.solution[a], 'a number on a square with a right number does not replace it');
  check((await status(page)) === 'Erase first: tap Erase, or press and hold the square.', 'it shows "Erase first: tap Erase, or press and hold the square."');
  await tapPad(page, b, wrong(b));
  await page.waitForFunction(() => !document.getElementById('status').textContent, null, { timeout: 4000 }).catch(() => null);
  check(!(await status(page)), 'the hint is short (gone within 4 s)');
  await page.click(`#pad [data-n="${z.solution[b]}"]`);
  s = await state(page);
  const said = await status(page);
  check(s.values[b] === wrong(b) && s.mistakes === 1, 'a wrong number is not replaced either (mistakes stay 1)');
  check(said === 'Erase first: tap Erase, or press and hold the square.', 'and the hint is the same words: it never tells if a number is right');
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(OUT, 'sudoku-erase-first-light-390.png') });
  await page.keyboard.press(String(z.solution[b]));
  check((await state(page)).values[b] === wrong(b), 'typing a digit on the keyboard is guarded too');
  // Erase, then the right number goes in.
  await page.click('#erase');
  check((await state(page)).values[b] === 0, 'Erase clears it');
  await page.click(`#pad [data-n="${z.solution[b]}"]`);
  check((await state(page)).values[b] === z.solution[b], 'then the right number goes in');
  // Undo still works (takes the last entry out).
  await page.click('#undo');
  check((await state(page)).values[b] === 0, 'Undo still works');
  await page.click('#undo');
  check((await state(page)).values[b] === wrong(b), 'Undo again brings back the erased number');
  // Press and hold a square to clear it.
  const box = await cell(page, b).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await sleep(750);
  await page.mouse.up();
  check((await state(page)).values[b] === 0, 'press and hold a square (550 ms) clears it');
  // A short press does not.
  await enter(page, b, wrong(b));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await sleep(150);
  await page.mouse.up();
  check((await state(page)).values[b] === wrong(b), 'a short press does not clear it');
  // Notes unaffected.
  await page.click('#notes');
  await enter(page, c, 4);
  await enter(page, c, 6);
  check((await state(page)).notes[c] === ((1 << 4) | (1 << 6)), 'notes still work on an empty square');
  await page.click('#notes');
  await page.keyboard.press(String(z.solution[c]));
  check((await state(page)).values[c] === z.solution[c], 'a number still goes on a square with only notes');

  // ---- combo farming ----
  const d = empties[10];
  await page.evaluate(() => { window.__fx.badge = 0; window.__fx.texts = []; });
  await sleep(10500);  // let earlier entries leave the 10 s combo window
  for (let k = 0; k < 4; k++) {
    await enter(page, d, z.solution[d]);
    await page.click('#erase');
  }
  let f = await page.evaluate(() => window.__fx);
  check(f.badge === 0, 'enter, erase, enter the same right number 4 times: no combo (v1.19.2 showed "Combo x3")');
  s = await state(page);
  check(s.counted[d] === 1, 'the square counted once (og.sudoku.v1 counted)');
  // Undo, redo the same right number: still no combo; three new squares: a combo.
  await enter(page, d, z.solution[d]);
  await page.click('#undo');
  await enter(page, d, z.solution[d]);
  for (let k = 11; k < 14; k++) await enter(page, empties[k], z.solution[empties[k]]);
  await sleep(50);
  f = await page.evaluate(() => window.__fx);
  check(f.badge >= 1 && f.texts.includes('Combo x3'), 'new squares quickly still make "Combo x3"');
  await page.context().close();

  // ---- Assist: right numbers locked ----
  page = await newPage();
  await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
  await openSudoku(page);
  await page.click('#assist');
  await tapPad(page, a, z.solution[a]);
  check(await cell(page, a).evaluate((e) => e.classList.contains('locked')), 'Assist: a right number gets the lock mark');
  check((await cell(page, a).getAttribute('aria-label')).includes('(locked)'), 'and its label says locked');
  await page.click(`#pad [data-n="${wrong(a)}"]`);
  check((await state(page)).values[a] === z.solution[a] && (await status(page)) === 'Assist: this digit is right, so it stays.', 'Assist: it cannot be changed ("Assist: this digit is right, so it stays.")');
  await page.click('#erase');
  check((await state(page)).values[a] === z.solution[a], 'Assist: it cannot be erased');
  const lb = await cell(page, a).boundingBox();
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.down(); await sleep(750); await page.mouse.up();
  check((await state(page)).values[a] === z.solution[a], 'Assist: press and hold does not clear it');
  await tapPad(page, b, wrong(b));
  check(!(await cell(page, b).evaluate((e) => e.classList.contains('locked'))), 'Assist: a wrong number has no lock');
  await page.click(`#pad [data-n="${z.solution[b]}"]`);
  check((await state(page)).values[b] === wrong(b) && (await status(page)).startsWith('Erase first'), 'Assist: a wrong number is guarded like normal mode');
  await page.click('#erase');
  check((await state(page)).values[b] === 0, 'Assist: a wrong number can be erased');
  await cell(page, a).click();
  await page.click(`#pad [data-n="${wrong(a)}"]`);
  check((await status(page)) === 'Assist: this digit is right, so it stays.', 'Assist: tapping another number on it shows the lock line');
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(OUT, 'sudoku-assist-locked-light-390.png') });
  // Undo still works in Assist.
  await page.click('#undo');
  await page.click('#undo');
  check((await state(page)).values[b] === 0 && (await state(page)).values[a] === z.solution[a], 'Assist: Undo steps back (wrong number back, then gone)');
  // Assist off: the lock is gone, the normal guard applies.
  await page.click('#assist');
  check(await page.locator('.cell.locked').count() === 0, 'Assist off: no lock marks');
  await page.click('#erase');
  await cell(page, a).click();
  await page.click('#erase');
  check((await state(page)).values[a] === 0, 'Assist off: the right number can be erased again');

  // ---- v1.347.0 an Assist win is a plain win ----
  // Solve with Assist shading on: the best goes to easy (it beats 999000), no easy-assist, no 'with' in the text.
  await page.click('#assist');   // shading on again
  await page.evaluate(() => localStorage.setItem('og.sudoku.best', JSON.stringify({ easy: 999000 })));
  for (const i of empties) {
    const v = (await state(page)).values[i];
    if (v === z.solution[i]) continue;
    await cell(page, i).click();
    if (v) await page.click('#erase');
    await page.keyboard.press(String(z.solution[i]));
  }
  await page.waitForSelector('#overlay.show');
  let best = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.best')));
  check(best.easy > 0 && best.easy < 999000 && !best['easy-assist'], 'an Assist win is a plain win: new easy best, no easy-assist');
  let ovText = await page.textContent('#ov-text'), ovBest = await page.textContent('#ov-best');
  check(!/with /.test(ovText) && /puzzle\.$/.test(ovText), `the result has no Assist mark ("${ovText}")`);
  check(/Easy/.test(ovBest) && !/Assist|helped/.test(ovBest), `its best is plain Easy ("${ovBest}")`);
  let stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.sudoku);
  check(stats.best.easy.timeMs < 999000 && !stats.best['easy-assist'] && !(stats.sums && stats.sums.assist), 'Stats: plain easy best, no easy-assist, no helped count');
  await page.context().close();

  // ---- older saves: Assist on alone is plain now; a game with a Next trick tap stays helped ----
  const nearDone = z.solution.slice(); nearDone[empties[0]] = 0;
  const oldSave = (extra) => Object.assign({ code: 'E-00001', daily: null, elapsed: 5000, difficulty: 'easy', puzzle: z.puzzle, solution: z.solution,
    values: nearDone, notes: new Array(81).fill(0), history: [], mistakes: 0, solved: false, paused: true, assist: true }, extra);
  page = await newPage();
  await page.evaluate((o) => localStorage.setItem('og.sudoku.v1', JSON.stringify(o)), oldSave({}));
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('.cell.given');
  await page.click('#resume');
  s = await state(page);
  check(s.helped === false && s.assist === undefined, 'an old save with Assist on and no hints is plain now');
  await page.context().close();
  page = await newPage();
  await page.evaluate((o) => localStorage.setItem('og.sudoku.v1', JSON.stringify(o)), oldSave({ tricks: 1 }));
  await page.evaluate(() => localStorage.setItem('og.sudoku.best', JSON.stringify({ easy: 999000 })));
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('.cell.given');
  await page.click('#resume');
  check((await state(page)).helped === true, 'an old save with a Next trick tap stays helped');
  await enter(page, empties[0], z.solution[empties[0]]);
  await page.waitForSelector('#overlay.show');
  best = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.best')));
  check(best.easy === 999000 && best['easy-assist'] > 0 && best['easy-assist'] < 999000, 'a helped win keeps its own best (easy-assist); the plain best is untouched');
  ovText = await page.textContent('#ov-text'); ovBest = await page.textContent('#ov-best');
  check(ovText.includes('with hints') && ovBest.includes('Easy helped'), `the result says "with hints" and its best is "Easy helped" ("${ovText}" / "${ovBest}")`);
  stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.sudoku);
  check(stats.best['easy-assist'] && stats.best['easy-assist'].timeMs > 0 && stats.best.easy.timeMs === 999000 && stats.sums.assist === 1, 'Stats: best easy-assist, plain easy kept, sums.assist 1');
  await page.goto(BASE + '#stats-sudoku');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-sudoku table.best');
  const heads = await page.$$eval('#stats-sudoku table.best thead th', (t) => t.map((x) => x.textContent));
  check(heads.join('|') === 'Normal|Helped', 'Stats page: Normal and Helped columns');
  const easyRow = await page.$$eval('#stats-sudoku tr[data-level="easy"] td', (t) => t.map((x) => x.textContent));
  check(easyRow[0] === '16:39' && /^\d\d:\d\d$/.test(easyRow[1]) && easyRow[1] !== '16:39', `Stats page: Easy row Normal ${easyRow[0]}, Helped ${easyRow[1]}`);
  check((await page.textContent('#stats-sudoku [data-field="sum-assist"]')).includes('Solved with hints'), 'Stats page: "Solved with hints" count');
  await page.locator('#stats-sudoku').scrollIntoViewIfNeeded();
  await page.locator('#stats-sudoku').screenshot({ path: path.join(OUT, 'stats-sudoku-assist-split-light-390.png') });
  await page.context().close();

  // ---- a v1.19.2 save (no counted) resumes; its right numbers already counted ----
  page = await newPage();
  const vals = z.puzzle.slice();
  vals[a] = z.solution[a]; vals[b] = wrong(b);
  const old = { code: 'E-00001', daily: null, elapsed: 12000, difficulty: 'easy', puzzle: z.puzzle, solution: z.solution, values: vals,
    notes: new Array(81).fill(0), history: [], mistakes: 1, solved: false, paused: true, assist: false };
  await page.evaluate((o) => localStorage.setItem('og.sudoku.v1', JSON.stringify(o)), old);
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('.cell.given');
  await page.click('#resume');
  s = await state(page);
  check(s.values[a] === z.solution[a] && s.values[b] === wrong(b) && s.elapsed >= 12000, 'a v1.19.2 save resumes as it was');
  check(s.counted && s.counted[a] === 1 && s.counted[b] === 0, 'its right numbers count as already counted');
  await tapPad(page, b, z.solution[b]);
  check((await state(page)).values[b] === wrong(b) && (await status(page)).startsWith('Erase first'), 'the guard applies to the old save too');
  await page.context().close();

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `${failures} FAILED` : 'ALL PASSED');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
