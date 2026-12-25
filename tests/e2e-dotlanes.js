// Browser test for Dot Lanes. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-dotlanes.js [outDir] [shotsDir]
// Port: E2E_PORT, or a random one in 8675-8699 (never 8000 or 8765).
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const D = require('../games/dotlanes/dotlanes.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-dotlanes');
const SHOTS = process.argv[3] || OUT;
const PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/dotlanes/';
const KEY = 'og.dotlanes.v1';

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
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.dotlanes || null; });
  const note = () => page.textContent('#note');
  async function center(n, i) {
    const r = await page.locator('#board').boundingBox();
    const cs = (r.width - 4) / n;
    return { x: r.x + 2 + (i % n + 0.5) * cs, y: r.y + 2 + (Math.floor(i / n) + 0.5) * cs };
  }
  // Drags the mouse through these cells, one by one.
  async function trace(n, cells, opts) {
    let p = await center(n, cells[0]);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    for (let j = 1; j < cells.length; j++) {
      p = await center(n, cells[j]);
      await page.mouse.move(p.x, p.y, { steps: (opts && opts.steps) || 2 });
    }
    await page.mouse.up();
  }
  async function open(id) {
    // Leave the game first: its pagehide save would write over the board set here.
    await page.goto(BASE + 'whatsnew/');
    await page.evaluate(([k, v]) => { localStorage.setItem(k, JSON.stringify(v)); }, [KEY, {
      id, lanes: D.emptyLanes(D.board(id)), undo: [], elapsed: 0, moves: 0, hints: 0, over: null, paused: false }]);
    await page.goto(GAME);
    await page.waitForSelector('#board circle.dot', { state: 'attached' });
    if (await page.isVisible('#resume')) await page.click('#resume');
  }
  async function solveAll(id) {
    const b = D.board(id);
    for (let p = 0; p < b.k; p++) await trace(b.n, D.answerLane(b, p));
  }

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // ---- menu: a new game is in Categories, not in My games ----
  const card = 'a.card[href="games/dotlanes/"]';
  await page.goto(BASE + '#categories');
  check(await page.locator('#g-pics ' + card).count() === 1 &&
    (await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, card + ' h3')) === 'Dot Lanes' &&
    (await page.textContent(card + ' p')).includes('Fill every cell'), 'menu: Dot Lanes card in Picture puzzles (Categories)');
  check(await page.locator(card + ' > svg').count() === 1, 'menu: the card has its icon');
  check(!(await page.evaluate(() => Menu.mine().includes('dotlanes'))), 'menu: not in My games for a new player');
  await page.click('button.c-add[data-game="dotlanes"]');
  await page.goto(BASE);
  check(await page.locator('#mine-list a.game-card[href="games/dotlanes/"]').count() === 1, 'menu: after Add, My games has a Dot Lanes card');
  await page.click('a.game-card[href="games/dotlanes/"]');
  await page.waitForSelector('#board circle.dot', { state: 'attached' });
  let s = await save();
  const b0 = D.board('L0');
  check(s && s.id === 'L0' && !s.over, 'a first visit opens 5 x 5 level 1: ' + (s && s.id));
  check(await page.locator('#board circle.dot').count() === 2 * b0.k, 'two dots a pair: ' + 2 * b0.k);
  check((await page.textContent('#board text.num')) === '1' && (await page.$$eval('#board text.num', (t) => t.map((x) => x.textContent))).includes(String(b0.k)),
    'every dot shows its pair number (not colour alone)');
  check((await page.textContent('#lvl')).startsWith('Level 1 of 10') && (await page.textContent('#code')) === '5\u00d75 #1', 'Level 1 of 10, board 5x5 #1');
  check((await note()) === 'Pairs 0 of ' + b0.k + ' \u00b7 Cells ' + Math.floor(2 * b0.k * 100 / 25) + '%', 'Pairs 0, cells = the dots: ' + await note());
  check((await page.textContent('#caption')).includes('Drag from a dot'), 'caption: drag from a dot');

  // ---- draw a lane ----
  const lane0 = D.answerLane(b0, 0);
  await trace(5, lane0);
  s = await save();
  check(JSON.stringify(s.lanes[0]) === JSON.stringify(lane0) && s.moves === 1, 'dragging dot 1 to its twin draws lane 1: ' + s.lanes[0]);
  check((await note()).startsWith('Pairs 1 of '), 'Pairs 1 of k');
  check(await page.locator('#board polyline.lane').count() === 1, 'the lane is drawn');
  // Shorten: grab a middle cell and let go.
  await trace(5, [lane0[1]]);
  s = await save();
  check(s.lanes[0].length === 2 && (await note()).startsWith('Pairs 0'), 'tapping a lane cell cuts it back there');
  check((await page.isEnabled('#undo')), 'Undo is on');
  await page.click('#undo');
  s = await save();
  check(JSON.stringify(s.lanes[0]) === JSON.stringify(lane0), 'Undo brings the whole lane back');
  // Into another pair's dot: refused.
  const lane1 = D.answerLane(b0, 1);
  // Drag from dot 2 along its lane, then onto a cell of lane 1: it stops.
  const into0 = lane1.find((x) => D.neighbours(5)[x].some((y) => lane0.indexOf(y) > 0 && lane0.indexOf(y) < lane0.length - 1));
  if (into0 != null) {
    const path1 = lane1.slice(0, lane1.indexOf(into0) + 1);
    const blocked = D.neighbours(5)[into0].find((y) => lane0.indexOf(y) > 0 && lane0.indexOf(y) < lane0.length - 1);
    await trace(5, path1.concat([blocked]));
    s = await save();
    check(!s.lanes[1].includes(blocked) && JSON.stringify(s.lanes[0]) === JSON.stringify(lane0), 'a lane cannot cross another lane');
  } else check(true, 'no crossing spot on this board');
  // Back the same way shortens.
  await trace(5, [lane1[0]]);
  s = await save();
  check(s.lanes[1].length === 1, 'tapping a dot starts its lane again');
  // Reset + Undo.
  await page.click('#reset');
  s = await save();
  check(s.lanes.every((l) => l.length === 0), 'Reset clears every lane');
  await page.click('#undo');
  s = await save();
  check(JSON.stringify(s.lanes[0]) === JSON.stringify(lane0), 'Undo after Reset brings the lines back');

  // ---- hint ----
  await page.click('#hint');
  s = await save();
  const right = (p) => { const A = D.answerLane(b0, p), L = s.lanes[p]; return JSON.stringify(L) === JSON.stringify(A) || JSON.stringify(L) === JSON.stringify(A.slice().reverse()); };
  check(s.hints === 1 && right(1) && right(0), 'Hint draws one more right lane (lane 2), keeps lane 1: hints ' + s.hints);
  check((await page.textContent('#status')).includes('Hint: lane 2'), 'Hint says which lane');

  // ---- save and reload: paused ----
  await page.waitForTimeout(1100);
  await page.reload(); await page.waitForSelector('#board circle.dot', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'reopening a game in progress starts paused');
  const s2 = await save();
  check(JSON.stringify(s2.lanes) === JSON.stringify(s.lanes) && s2.id === 'L0', 'the saved lanes load back');
  await page.click('#resume');
  check(!(await page.isVisible('#pause-ov')), 'Resume shows the board');
  await page.keyboard.press('p');
  check(await page.isVisible('#pause-ov') && (await page.textContent('#pz-code')) === '5\u00d75 #1', 'P pauses; the cover shows the board');
  check(await page.locator('#board').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'pause hides the board');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')), 'Esc resumes');

  // ---- win ----
  await solveAll('L0');
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  check((await page.textContent('#ov-title')) === 'All joined!', 'every pair joined and every cell used: All joined!');
  s = await save();
  let st = await stats();
  check(s.over === 'win' && st && st.won === 1 && st.best && st.best.s5, 'win saved, Stats has the win and a best 5 x 5 time');
  check((await page.textContent('#ov-hints')) === '1', 'the result shows 1 hint');
  await page.screenshot({ path: path.join(SHOTS, 'win-390.png'), fullPage: true });
  await page.click('#ov-close');
  check((await page.textContent('#lvl')).includes('\u2713'), 'the solved level has a tick');
  check(await page.isDisabled('#undo') && await page.isDisabled('#hint'), 'a solved board: Undo and Hint are off');
  await page.click('#next');
  s = await save();
  check(s.id === 'L1' && (await page.textContent('#lvl')).startsWith('Level 2 of 10'), 'Next opens level 2');
  await page.click('#prev');
  check((await save()).id === 'L0', 'Prev goes back to level 1');

  // A whole new board with a fresh win, Next level in the dialog.
  await open('L5');
  await solveAll('L5');
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  await page.click('#ov-next');
  check((await save()).id === 'L6', 'Next level in the dialog opens the next one');

  // ---- every pair joined, cells left: no win ----
  // Find a level where lane 1 can go straight while its answer goes around: try them in order.
  let left = null;
  for (let i = 0; i < 10 && !left; i++) {
    const b = D.board('L' + i);
    const lanes = D.emptyLanes(b);
    for (let p = 0; p < b.k; p++) lanes[p] = D.answerLane(b, p);
    for (let p = 0; p < b.k && !left; p++) {
      const A = lanes[p];
      for (let a = 0; a < A.length && !left; a++) for (let z = a + 2; z < A.length && !left; z++) {
        if (D.adjacent(b.n, A[a], A[z])) {
          const L2 = lanes.map((l) => l.slice());
          L2[p] = A.slice(0, a + 1).concat(A.slice(z));
          if (D.valid(b, L2)) left = { id: 'L' + i, lanes: L2 };
        }
      }
    }
  }
  if (left) {
    await open(left.id);
    const b = D.board(left.id);
    for (let p = 0; p < b.k; p++) await trace(b.n, left.lanes[p]);
    check(!(await page.isVisible('#overlay')) && (await page.textContent('#caption')).includes('use every cell'),
      'all pairs joined with a cell empty is not a win: ' + await page.textContent('#caption'));
  } else check(false, 'found a board to leave a cell empty');

  // ---- size ----
  await page.selectOption('#size', '9');
  s = await save();
  const b9 = D.board(s.id);
  check(b9.n === 9 && s.id === 'L40' && await page.locator('#board circle.dot').count() === 2 * b9.k, '9 x 9 opens level 41 (9 x 9 #1)');
  await page.screenshot({ path: path.join(SHOTS, 'nine-390.png'), fullPage: true });

  // ---- daily ----
  const today = D.dailyId(new Date());
  await page.click('#daily');
  s = await save();
  check(s.id === today && await page.isVisible('#daily-tag') && D.board(today).n === 7, 'Daily opens today\'s 7 x 7 board with a Daily tag: ' + today);
  await page.goto(GAME + '?daily'); await page.waitForSelector('#board circle.dot', { state: 'attached' });
  check((await save()).id === today, '?daily (the Today chip) opens it too');
  await solveAll(today);
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  st = await stats();
  check(st.best && st.best.daily && st.dailyDay, 'Daily win: a Daily best time and today ticked');
  await page.click('#ov-close');

  // ---- timer ----
  await page.click('#show-timer');
  check(await page.locator('#timer').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'Timer off hides the clock');
  await page.click('#show-timer');
  check(await page.locator('#timer').evaluate((e) => getComputedStyle(e).visibility) === 'visible', 'Timer on shows it');

  // ---- keyboard: Space picks up dot 1, arrows draw, the twin ends the lane ----
  await open('L2');
  const bk = D.board('L2'), lk = D.answerLane(bk, 0);
  await page.focus('#board');
  // cur starts on dot 1 (the first dot).
  await page.keyboard.press(' ');
  for (let j = 1; j < lk.length; j++) {
    const d = lk[j] - lk[j - 1];
    await page.keyboard.press(d === 1 ? 'ArrowRight' : d === -1 ? 'ArrowLeft' : d > 0 ? 'ArrowDown' : 'ArrowUp');
  }
  s = await save();
  check(JSON.stringify(s.lanes[0]) === JSON.stringify(lk), 'keyboard: Space and arrows draw lane 1 to its twin');
  await page.keyboard.press('u');
  check((await save()).lanes[0].length <= 1, 'U undoes it');
  await page.keyboard.press('h');
  check((await save()).hints === 1, 'H gives a hint');

  // ---- fit: 390 and 320, every size, no pan ----
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: W === 390 ? 844 : 640 });
    for (const id of ['L0', 'L10', 'L20', 'L30', 'L40']) {
      await open(id);
      const n = D.board(id).n;
      const f = await page.evaluate(() => {
        const b = document.getElementById('board').getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, left: b.left, right: b.right, w: b.width };
      });
      const cell = (f.w - 4) / n;
      check(f.sw <= W && f.left >= 0 && f.right <= W && cell >= 28, `${W} px ${n} x ${n}: fits, no pan, cells ${cell.toFixed(0)} px`);
      if (n === 9 || n === 5) {
        const b = D.board(id);
        for (let p = 0; p < Math.min(3, b.k); p++) await trace(n, D.answerLane(b, p));
        await page.screenshot({ path: path.join(SHOTS, `${n}x${n}-${W}.png`), fullPage: true });
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  await open('L25');
  for (let p = 0; p < 4; p++) await trace(7, D.answerLane(D.board('L25'), p));
  await page.screenshot({ path: path.join(SHOTS, 'dark-390.png'), fullPage: true });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- saves from before v1.58 (30 levels a size, ids L0-L149) ----
  async function oldSaves(game, done, last) {
    await page.goto(BASE + 'whatsnew/');
    await page.evaluate(([g, d, l]) => {
      localStorage.setItem('og.dotlanes.v1', JSON.stringify(g));
      localStorage.setItem('og.dotlanes.done.v1', JSON.stringify(d));
      localStorage.setItem('og.dotlanes.settings.v1', JSON.stringify({ size: 5, last: l, timer: true }));
    }, [game, done, last]);
    await page.goto(GAME);
    await page.waitForSelector('#board circle.dot', { state: 'attached' });
  }
  const read = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem(x)), k);
  const errsBefore = errors.length;
  // Old 6 x 6 #6 (L35) in progress: that level is gone, so 6 x 6 opens at its first unsolved level.
  // Old L50 (6 x 6 #21) was dropped too; old L51 (6 x 6 #22) is now 6 x 6 #2 (L11) and stays solved.
  await oldSaves({ id: 'L35', lanes: [[1, 2]], undo: [], elapsed: 9000, moves: 4, hints: 0, over: null, paused: true },
    { L0: 1, L50: 1, L51: 1, L149: 1 }, { 5: 3, 6: 35 });
  s = await save();
  check(s.id === 'L10' && (await page.textContent('#code')) === '6\u00d76 #1' && (await page.textContent('#lvl')).startsWith('Level 1 of 10'),
    'old save on a dropped level: 6 x 6 opens at level 1 of 10: ' + s.id);
  check((await page.textContent('#status')).includes('10 levels'), 'a short note says why: ' + await page.textContent('#status'));
  check(JSON.stringify(await read('og.dotlanes.done.v1')) === '{"L11":1,"L49":1}', 'old ticks kept only on kept levels, new numbers');
  const set1 = await read('og.dotlanes.settings.v1');
  check(set1.lv === D.LEVELS_V && set1.size === 6 && set1.last[6] === 10 && !(5 in set1.last), 'settings moved once (lv), last played mapped');
  await page.click('#next');
  check((await page.textContent('#lvl')).includes('\u2713'), '6 x 6 #2 (old #22) keeps its tick');
  // Old 5 x 5 #24 (L23) in progress: kept as 5 x 5 #4 (L3), lines and time intact.
  const b3 = D.board('L3'), keptLanes = D.emptyLanes(b3);
  keptLanes[0] = D.answerLane(b3, 0);
  await oldSaves({ id: 'L23', lanes: keptLanes, undo: [], elapsed: 61000, moves: 3, hints: 0, over: null, paused: true }, ['L1'], null);
  s = await save();
  check(s.id === 'L3' && JSON.stringify(s.lanes[0]) === JSON.stringify(keptLanes[0]) && s.elapsed >= 61000 && s.paused,
    'old save on a kept level opens it under its new number with its lines, paused');
  check((await page.textContent('#code')) === '5\u00d75 #4', 'labelled 5x5 #4');
  check(JSON.stringify(await read('og.dotlanes.done.v1')) === '{}', 'a broken solved list (an array) loads as none');
  check(errors.length === errsBefore, 'old saves: no page errors');
  await page.click('#resume');

  // ---- how to play, Exit ----
  await open('L3');
  await page.click('details.howto summary');
  check(await page.locator('#howto-board circle.dot').count() === 6 && await page.locator('#howto-board polyline.lane').count() === 3, 'How to play shows a small solved board');
  await page.locator('details.howto').screenshot({ path: path.join(SHOTS, 'howto-390.png') });
  await trace(5, D.answerLane(D.board('L3'), 0));
  await page.waitForTimeout(1100);
  await page.click('a[data-exit]');
  await page.waitForSelector('#mine');
  s = await save();
  check(s.paused && s.moves > 0, 'Exit saves and pauses');
  check((await page.textContent('#continue')).includes('Dot Lanes'), 'the menu Continue lists Dot Lanes');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 740 });
    for (const url of [GAME, GAME + 'index.html', GAME + '?daily']) {
      let ok = false;
      try { await page.goto(url); await page.waitForSelector('#board circle.dot', { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
      check(ok, `offline ${W} px load: ` + url.replace(BASE, './'));
    }
  }
  check((await save()).id === today, 'offline, the Daily still opens');
  let menuOk = false;
  try { await page.goto(BASE + '#categories'); await page.waitForSelector(card, { timeout: 5000 }); menuOk = true; } catch (e) { /* reported */ }
  check(menuOk, 'offline load: menu');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
