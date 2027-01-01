// Browser test for v1.4.0: effects (js/fx.js), the Effects setting, reduced motion,
// Sudoku combos and Assist, and one effect in each other game. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-fx.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Sudoku = require('../games/sudoku/sudoku.js');
const Word = require('../games/word/word.js');
const Snake = require('../games/snake/snake.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-fx');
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

// Counts every effects node ever added to the page (they remove themselves, so counting
// what is there now would miss them).
function watchFx() {
  window.__fx = { canvas: 0, badge: 0, texts: [] };
  new MutationObserver((list) => {
    list.forEach((m) => m.addedNodes.forEach((n) => {
      if (!n.classList) return;
      if (n.classList.contains('fx-canvas')) window.__fx.canvas++;
      if (n.classList.contains('fx-badge')) { window.__fx.badge++; setTimeout(() => window.__fx.texts.push(n.textContent), 0); }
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
  const requested = new Set();
  async function newPage(opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    await context.addInitScript(watchFx);
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return page;
  }
  const fx = (page) => page.evaluate(() => window.__fx);
  const anims = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.getAnimations().length : -1; }, sel);

  // ---- menu: Effects setting ----
  let page = await newPage();
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await sleep(250);
  }
  await page.waitForSelector('#fx-toggle', { state: 'attached' });
  check(await page.getAttribute('#fx-toggle', 'aria-pressed') === 'true', 'menu ☰ > Configuration: Effects is on by default');
  check(await page.getAttribute('#fx-haptic', 'aria-pressed') === 'false', 'menu ☰ > Configuration: Vibrate is off by default');
  await page.click('#menu-open');
  await page.click('#m-cfg');   // v1.204.0: Effects is in ☰ > Configuration
  await page.click('#fx-toggle');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('og.fx.v1')));
  check(saved && saved.on === false && await page.getAttribute('#fx-toggle', 'aria-pressed') === 'false', 'Effects off is saved (og.fx.v1 on:false)');
  check(await page.isDisabled('#fx-haptic'), 'Vibrate is disabled while Effects is off');
  await page.reload();
  await page.waitForSelector('#fx-toggle', { state: 'attached' });
  check(await page.getAttribute('#fx-toggle', 'aria-pressed') === 'false', 'Effects off survives a reload');

  // ---- Sudoku with Effects off: no effects nodes, no animations ----
  const z = Sudoku.fromCode('E-00001');
  const empties = [];
  for (let i = 0; i < 81; i++) if (!z.puzzle[i]) empties.push(i);
  const enter = async (p, i, d) => { await p.locator('.cell').nth(i).click(); await p.keyboard.press(String(d)); };
  const openSudoku = async (p) => {
    await p.goto(BASE + 'games/sudoku/?p=E-1');
    await p.waitForFunction(() => (JSON.parse(localStorage.getItem('og.sudoku.v1')) || {}).code === 'E-00001');
    await p.waitForSelector('.cell.given');
  };
  await openSudoku(page);
  check(await page.getAttribute('#more-sheet [data-fx-toggle]', 'aria-pressed') === 'false', 'Sudoku More sheet shows the same Effects setting (off)');
  for (let k = 0; k < 4; k++) await enter(page, empties[k], z.solution[empties[k]]);
  let f = await fx(page);
  check(f.canvas === 0 && f.badge === 0 && await anims(page, `.cell[data-i="${empties[3]}"]`) === 0,
    'Effects off: 4 quick correct entries make no effects nodes and no animations');

  // Turn it back on from the Sudoku More sheet (v1.251.0: Effects moved there).
  await page.click('#more-sheet [data-fx-toggle]');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.fx.v1')).on === true), 'Effects can be turned on from the Sudoku More sheet');
  await page.context().close();

  // ---- Sudoku combo ----
  page = await newPage();
  await page.goto(BASE);
  await openSudoku(page);
  const bodyKids0 = await page.evaluate(() => document.body.childElementCount);
  await enter(page, empties[0], z.solution[empties[0]]);
  check(await anims(page, `.cell[data-i="${empties[0]}"]`) > 0, 'a correct entry pops and glows its cell');
  const wrongD = z.solution[empties[1]] % 9 + 1;
  await enter(page, empties[1], wrongD);
  check(await anims(page, `.cell[data-i="${empties[1]}"]`) === 0 && await page.locator('.cell.wrong').count() === 1,
    'a wrong entry gets the mistake style and no celebration');
  await page.keyboard.press('Backspace');
  await enter(page, empties[1], z.solution[empties[1]]);
  await enter(page, empties[2], z.solution[empties[2]]);
  f = await fx(page);
  check(f.badge === 0, 'a wrong entry resets the combo: 1 correct, wrong, 2 correct = no combo');
  await enter(page, empties[3], z.solution[empties[3]]);
  await sleep(30);
  f = await fx(page);
  check(f.badge === 1 && f.texts.includes('Combo x3') && f.canvas >= 1, 'third quick correct entry since the wrong one: "Combo x3" badge and a burst');
  await enter(page, empties[4], z.solution[empties[4]]);
  await sleep(160);
  check((await page.textContent('.fx-badge')) === 'Combo x4', 'the next quick correct entry raises it to "Combo x4"');
  await page.screenshot({ path: path.join(OUT, 'sudoku-combo.png') });
  // Notes do not count and do not reset.
  await page.click('#notes');
  await enter(page, empties[6], 3);
  await page.click('#notes');
  await enter(page, empties[5], z.solution[empties[5]]);
  await sleep(160);
  check((await page.textContent('.fx-badge')) === 'Combo x5', 'a note in between does not reset it: "Combo x5"');
  // Many moves, then everything cleans up.
  for (let k = 6; k < 26; k++) await enter(page, empties[k], z.solution[empties[k]]);
  await sleep(2500);
  const left = await page.evaluate(() => ({ n: document.querySelectorAll('.fx-canvas, .fx-badge').length, kids: document.body.childElementCount }));
  check(left.n === 0 && left.kids === bodyKids0, `effects nodes clean up after 26 entries (fx nodes ${left.n}, body children ${left.kids} vs ${bodyKids0})`);

  // Slow entries: 3 correct with 5.5 s between them -> no combo.
  // A wrong entry first ends the combo still running from the quick entries above.
  await enter(page, empties[26], z.solution[empties[26]] % 9 + 1);
  await page.keyboard.press('Backspace');
  await page.evaluate(() => { window.__fx.badge = 0; window.__fx.texts = []; });
  await enter(page, empties[26], z.solution[empties[26]]);
  await sleep(5500);
  await enter(page, empties[27], z.solution[empties[27]]);
  await sleep(5500);
  await enter(page, empties[28], z.solution[empties[28]]);
  await sleep(50);
  f = await fx(page);
  check(f.badge === 0, '3 slow correct entries (5.5 s apart) make no combo');
  await page.context().close();

  // ---- Sudoku Assist ----
  for (const scheme of ['light', 'dark']) {
    page = await newPage({ colorScheme: scheme });
    await page.goto(BASE);
    await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));  // still frames
    await openSudoku(page);
    // The row with the fewest holes.
    let row = 0, best = 10;
    for (let r = 0; r < 9; r++) { const h = empties.filter((i) => (i / 9 | 0) === r).length; if (h >= 2 && h < best) { best = h; row = r; } }
    const holes = empties.filter((i) => (i / 9 | 0) === row);
    if (scheme === 'light') {
      check(!(await page.isVisible('#assist-tag')) && await page.getAttribute('#assist', 'aria-pressed') === 'false', 'Assist is off by default, no tag');
    }
    await page.click('#assist');
    if (scheme === 'light') {
      check(await page.isVisible('#assist-tag') && (await page.textContent('#assist-tag')) === 'Assist' &&
        await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.settings')).assist === true), 'Assist on: saved, and an "Assist" tag in the status line');
    }
    for (const i of holes.slice(0, -1)) await enter(page, i, z.solution[i]);
    const rowCells = `.cell:nth-child(n+${row * 9 + 1}):nth-child(-n+${row * 9 + 9})`;
    const last = holes[holes.length - 1];
    const doneInRow = () => page.locator(rowCells + '.a-done').count();
    if (scheme === 'light') check(await doneInRow() === 0, `partial row ${row + 1} (8 of 9) is not shaded`);
    await enter(page, last, z.solution[last] % 9 + 1);
    if (scheme === 'light') check(await doneInRow() === 0, 'a wrong digit fills the row but does not shade it');
    await page.keyboard.press('Backspace');
    await enter(page, last, z.solution[last]);
    if (scheme === 'light') check(await doneInRow() === 9, `completing row ${row + 1} correctly shades all 9 of its cells`);
    // Select a given digit: compare zones and done with the rule in sudoku.js.
    const g = z.puzzle.findIndex((v, i) => v && (i / 9 | 0) !== row && i > 40);
    await page.locator('.cell').nth(g).click();
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
    const want = Sudoku.assistShade(st.values, st.solution, z.puzzle[g]);
    const got = await page.$$eval('.cell', (cs) => cs.map((c) => c.classList.contains('a-done') ? 'd' : c.classList.contains('a-zone') ? 'z' : '-').join(''));
    const exp = want.done.map((d, i) => d ? 'd' : want.zone[i] ? 'z' : '-').join('');
    if (scheme === 'light') {
      check(got === exp && got.includes('z') && got.includes('-'), `digit ${z.puzzle[g]} selected: shaded cells match the rule (${(got.match(/z/g) || []).length} zone, ${(got.match(/d/g) || []).length} done)`);
      check(await page.locator('#pad .btn.pick').count() === 1 && (await page.textContent('#pad .btn.pick')) === String(z.puzzle[g]), 'the pad key for that digit is marked');
      // Contrast: shaded cells must look different from empty ones and keep text readable.
      const cols = await page.evaluate(() => {
        const bg = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).backgroundColor : ''; };
        return { done: bg('.cell.a-done:not(.sel):not(.same)'), empty: getComputedStyle(document.querySelector('.board')).backgroundColor };
      });
      check(cols.done && cols.done !== cols.empty, `done cells (${cols.done}) differ from empty paper (${cols.empty})`);
    } else {
      check(got === exp, 'dark mode: same shading rule');
    }
    await page.screenshot({ path: path.join(OUT, `sudoku-assist-${scheme}.png`) });
    if (scheme === 'light') {
      // Pause cover still hides the board.
      await page.click('#pause');
      check(await page.isVisible('#pause-ov') && await page.locator('.cell.a-zone').count() > 0, 'pause covers the shaded board');
      await page.click('#resume');
      await page.click('#assist');
      check(await page.locator('.cell.a-done, .cell.a-zone').count() === 0 && !(await page.isVisible('#assist-tag')), 'Assist off clears all shading and the tag');
      await page.click('#assist');
      // Solve it: v1.347.0 an Assist win is a plain win (no helped mark, plain best).
      for (const i of empties) {
        const v = await page.locator('.cell').nth(i).textContent();
        if (v !== String(z.solution[i])) await enter(page, i, z.solution[i]);
      }
      await page.waitForSelector('#overlay.show');
      const s = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.sudoku);
      const bst = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.best')) || {});
      check(s && s.won === 1 && !(s.sums && s.sums.assist) && s.best && s.best.easy && !s.best['easy-assist'] && bst.easy > 0 && !bst['easy-assist'],
        'a game played with Assist is a plain win in Stats (no sums.assist, plain easy best, no easy-assist)');
    }
    await page.context().close();
  }

  // ---- Sudoku solve with Effects on: confetti; reduced motion: none ----
  for (const rm of ['no-preference', 'reduce']) {
    page = await newPage({ reducedMotion: rm });
    await page.goto(BASE);
    await openSudoku(page);
    for (let k = 0; k < 3; k++) await enter(page, empties[k], z.solution[empties[k]]);
    const scaled = await page.evaluate(() => {
      const b = document.querySelector('.fx-badge');
      return b ? b.getAnimations().some((a) => JSON.stringify(a.effect.getKeyframes()).includes('scale')) : null;
    });
    if (rm === 'reduce') {
      check(scaled === false && await anims(page, `.cell[data-i="${empties[2]}"]`) > 0,
        'reduced motion: the combo badge only fades in (no scale), the cell still gets a colour/opacity cue');
    }
    for (const i of empties.slice(3)) await enter(page, i, z.solution[i]);
    await page.waitForSelector('#overlay.show');
    await sleep(100);
    f = await fx(page);
    if (rm === 'reduce') {
      check(f.canvas === 0, `reduced motion: no confetti and no bursts (canvas nodes ${f.canvas})`);
    } else {
      check(f.canvas >= 1 && await page.locator('.fx-badge').count() === 0, 'solving shows confetti and the win dialog; the combo badge steps aside');
      await page.screenshot({ path: path.join(OUT, 'sudoku-confetti.png') });
    }
    await page.context().close();
  }

  // ---- 2048: merge pop, new-best flash, cheer at 512 ----
  page = await newPage();
  await page.goto(BASE + 'games/2048/');
  await page.waitForSelector('.tile');
  await page.evaluate(() => {
    localStorage.setItem('og.2048.v1', JSON.stringify({ values: [256, 256, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2], score: 0, prev: null, won: false }));
    localStorage.setItem('og.2048.best', '8');
  });
  await page.reload();
  await page.waitForSelector('.tile');
  await page.keyboard.press('ArrowLeft');
  await sleep(200);
  f = await fx(page);
  check(f.texts.includes('512!') && f.canvas >= 1, '2048: first 512 tile -> "512!" cheer with a burst');
  check(await anims(page, '.tile.merged > span') > 0 && await page.evaluate(() => document.getElementById('best').parentNode.getAnimations().length > 0),
    '2048: the merged tile glows and Best flashes when passed');
  await page.screenshot({ path: path.join(OUT, '2048-cheer.png') });
  await page.context().close();

  // ---- Word: flip on reveal, bounce on win, streak flame ----
  page = await newPage();
  await page.goto(BASE + 'games/word/?p=W-9');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.word.v1')) || {}).code === 'W-9');
  const ans = Word.answer(9);
  const g1 = ['crane', 'stoop', 'light'].find((w) => w !== ans);
  await page.keyboard.type(g1);
  await page.keyboard.press('Enter');
  check(await page.evaluate(() => Array.from(document.querySelectorAll('.tile')).slice(0, 5).every((t) => t.getAnimations().length > 0)),
    'Word: each tile of the guess flips on reveal');
  await sleep(800);
  await page.keyboard.type(ans);
  await page.keyboard.press('Enter');
  await sleep(720);
  const hop = await page.evaluate(() => Array.from(document.querySelectorAll('.tile')).slice(5, 10).some((t) => t.getAnimations().some((a) => JSON.stringify(a.effect.getKeyframes()).includes('translateY'))));
  check(hop, 'Word: the winning row bounces');
  await page.screenshot({ path: path.join(OUT, 'word-bounce.png') });
  await page.waitForSelector('#overlay.show');
  check(await page.isVisible('#ov-streak') && /streak|Streak/.test(await page.textContent('#ov-streak')), 'Word: the result shows the streak with a flame');
  await page.screenshot({ path: path.join(OUT, 'word-streak.png') });
  await page.context().close();

  // ---- Snake: burst on an apple ----
  page = await newPage();
  await page.goto(BASE + 'games/snake/');
  await page.waitForSelector('#board');
  const sn = Snake.create({});
  sn.food = [6, sn.snake[0][1]];
  await page.evaluate((gm) => {
    localStorage.setItem('og.snake.settings', JSON.stringify({ speed: 'slow', wrap: false, grow: false }));
    localStorage.setItem('og.snake.v1', JSON.stringify(gm));
  }, { st: sn, set: { speed: 'slow', wrap: false, grow: false } });
  await page.reload();
  await page.waitForSelector('#board');
  await page.click('#go');
  await page.waitForFunction(() => document.getElementById('score').textContent === '1', null, { timeout: 8000 });
  await sleep(60);
  f = await fx(page);
  check(f.canvas >= 1, 'Snake: eating an apple makes a small burst');
  await page.screenshot({ path: path.join(OUT, 'snake-burst.png') });
  await page.context().close();

  // ---- Chinese chess: capture puff, check pulse ----
  page = await newPage();
  await page.goto(BASE + 'games/xiangqi/');
  await page.waitForSelector('.pt .pc');
  await page.click('#su-go');   // v1.65.0: the New game box opens on a first visit (Two players)
  const at = (r, c) => r * 9 + c;
  const tap = (i) => page.click(`.pt[data-i="${i}"]`);
  const mv = async (a, b) => { await tap(a); await tap(b); };
  await mv(at(7, 1), at(7, 4));   // red cannon to the centre
  await mv(at(0, 1), at(2, 2));   // black horse
  await mv(at(7, 4), at(3, 4));   // cannon jumps its soldier and takes the centre soldier
  await sleep(40);
  f = await fx(page);
  check(f.canvas >= 1 && await anims(page, `.pt[data-i="${at(3, 4)}"] .pc`) > 0, 'Chinese chess: a capture makes a small puff');
  await mv(at(0, 6), at(2, 8));   // black elephant
  await mv(at(7, 7), at(0, 7));   // second cannon jumps the black cannon, takes the horse: check
  await sleep(150);
  check(await page.isVisible('.pt.check') && await anims(page, '.pt.check .pc') > 0, 'Chinese chess: the checked general pulses');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-check.png') });
  await page.context().close();

  // ---- no external requests, no errors ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no requests to any other host: ' + external.join(' '));
  check(errors.length === 0, 'no page errors: ' + errors.join(' | '));

  await browser.close();
  server.kill();
  console.log(failures ? `${failures} check(s) failed` : 'All checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('FAIL crashed:', e); process.exit(1); });
