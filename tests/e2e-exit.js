// Browser test for v1.12.0: the Exit control on every game, and the x on each Continue row.
// Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-exit.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Menu = require('../js/menu.js');
const Calcu = require('../games/calcudoku/calcudoku.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-exit');
const SHOTS = process.argv[3] || '';
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await sleep(250);
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  const exitBox = (sel = 'header.bar a[data-exit]') => page.evaluate((sel) => {
    const a = document.querySelector(sel);
    if (!a) return null;
    const r = a.getBoundingClientRect(), bar = a.parentElement;
    return { x: Math.round(r.left), y: Math.round(r.top), w: r.width, h: r.height, first: bar.firstElementChild === a,
      text: a.textContent.trim(), label: a.getAttribute('aria-label'), svg: !!a.querySelector('svg'), href: a.getAttribute('href'),
      sw: document.documentElement.scrollWidth };
  }, sel);
  const atMenu = () => page.url() === BASE || page.url() === BASE + 'index.html';
  const clickExit = async () => {
    await page.locator('a[data-exit]:visible').first().click();
    await page.waitForURL((u) => u.href === BASE, { timeout: 5000 });
    await page.waitForSelector('#mine');
  };
  const rows = () => page.$$eval('#continue-list a.continue', (as) => as.map((a) => a.getAttribute('data-game')));

  // Bug Path draws its own top rows: it opens on its Home page (v1.103.0; header.bar is hidden there, the Exit is
  // .hexit), and its stage header is compact on short screens. Both Exits keep every rule below but the shared spot.
  const OWN = { bugpath: { home: '#home .hexit', open: '.mapb[data-map="1"]' } };
  // ---- every game: Exit in the same place, same words, 44 px, and it goes to the menu ----
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 760 });
    const boxes = {};
    for (const g of Menu.GAMES) {
      await page.goto(BASE + g.url, { waitUntil: 'load' });
      boxes[g.id] = await exitBox(OWN[g.id] && OWN[g.id].home);
      if (OWN[g.id]) {
        await page.click(OWN[g.id].open);
        await page.waitForTimeout(300);
        if (await page.isVisible('#leave')) await page.click('#leave-go'); // a stage left open from the 390 pass
        await page.waitForSelector('header.bar a[data-exit]', { state: 'visible' });
        boxes[g.id + ' stage'] = await exitBox();
      }
    }
    const own = Object.keys(boxes).filter((id) => OWN[id.split(' ')[0]]);
    const ownBad = own.filter((id) => { const b = boxes[id]; return !b || b.x > 16 || b.y > 16; });
    check(!ownBad.length, `${w}px: Bug Path's own Exit (Home + stage page) is top-left` + (ownBad.length ? ': not in ' + ownBad : ''));
    const missing = Menu.GAMES.filter((g) => !boxes[g.id]).map((g) => g.id);
    check(!missing.length, `${w}px: every game has an Exit link in its header` + (missing.length ? ': missing ' + missing : ''));
    const ref = boxes.sudoku || {};
    const off = Menu.GAMES.filter((g) => !OWN[g.id]).filter((g) => { const b = boxes[g.id]; return !b || Math.abs(b.x - ref.x) > 1 || Math.abs(b.y - ref.y) > 1 || Math.abs(b.w - ref.w) > 1 || Math.abs(b.h - ref.h) > 1; }).map((g) => g.id);
    check(!off.length, `${w}px: Exit sits at the same spot and size in all ${Menu.GAMES.length - Object.keys(OWN).length} games with the shared header (x ${ref.x}, y ${ref.y}, ${Math.round(ref.w)} x ${Math.round(ref.h)})` + (off.length ? ': off in ' + off : ''));
    const bad = Object.keys(boxes).filter((id) => { const b = boxes[id]; return !b || !b.first || b.text !== 'Exit' || b.label !== 'Exit to menu' || !b.svg || b.w < 44 || b.h < 44 || b.href !== '../../' || b.sw > w; });
    check(!bad.length, `${w}px: Exit is first in the header, icon + "Exit", label "Exit to menu", 44 px or more, no sideways scroll` + (bad.length ? ': not in ' + bad : ''));
    check(ref.x <= 16 && ref.y <= 16, `${w}px: Exit is top-left (${ref.x}, ${ref.y})`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Tapping Exit fires the save hook and opens the menu, in every game.
  const notBack = [];
  for (const g of Menu.GAMES) {
    await page.goto(BASE + g.url, { waitUntil: 'load' });
    await page.evaluate((id) => { sessionStorage.removeItem('og.test.exit'); document.addEventListener('og:exit', () => sessionStorage.setItem('og.test.exit', id)); }, g.id);
    await clickExit().catch(() => {});
    const fired = await page.evaluate(() => sessionStorage.getItem('og.test.exit'));
    if (!atMenu() || fired !== g.id) notBack.push(g.id);
  }
  check(!notBack.length, 'Exit fires og:exit and lands on the menu in all 20 games' + (notBack.length ? ': not in ' + notBack : ''));
  // A page that forgot the link still gets one from js/app.js (no service worker here, so the route sees the page).
  {
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p2 = await ctx2.newPage();
    await p2.route(/\/games\/2048\/$/, async (r) => {
      const res = await r.fetch();
      const html = (await res.text()).replace(/<a class="btn back exit"[^]*?<\/a>/, '<span></span>');
      await r.fulfill({ response: res, body: html });
    });
    await p2.goto(BASE + 'games/2048/', { waitUntil: 'load' });
    const got = await p2.evaluate(() => {
      const a = document.querySelector('header.bar a[data-exit]');
      return a && a.parentElement.firstElementChild === a && a.textContent.trim() === 'Exit' && a.getAttribute('aria-label') === 'Exit to menu' &&
        document.querySelector('header.bar').children.length === 3;
    });
    check(got, 'a game page without the link gets the same Exit from js/app.js');
    await ctx2.close();
  }

  // ---- Exit saves the game, like being hidden; opening it again resumes ----
  // Sudoku: a digit in, clock running; Exit pauses the clock and saves.
  await page.goto(BASE + 'games/sudoku/?p=E-1');
  await page.waitForSelector('.cell');
  let z = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  const e = z.puzzle.findIndex((v) => !v);
  await page.click(`.cell[data-i="${e}"]`);
  await page.keyboard.press(String(z.solution[e]));
  await sleep(1300);
  await clickExit();
  z = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  check(z.values[e] === z.solution[e] && z.elapsed >= 1000 && z.history.length === 1, `Sudoku: Exit saved the digit and the time (${z.elapsed} ms)`);
  check((await rows()).includes('sudoku'), 'Sudoku: the menu offers Continue for it');
  await sleep(1200);
  await page.click('#continue-list a[data-game="sudoku"]');
  await page.waitForSelector('.cell');
  const z2 = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  check(z2.code === z.code && z2.values[e] === z.solution[e] && Math.abs(z2.elapsed - z.elapsed) < 300 && await page.isVisible('#pause-ov'),
    'Sudoku: reopened from Continue, same game and digit, clock did not run while away, opens paused');

  // Word: one guess, Exit, reopen.
  await page.goto(BASE + 'games/word/?p=W-9');
  await page.waitForSelector('.key');
  await page.keyboard.type('crane'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.word.v1')) || { rows: [] }).rows.length === 1);
  await clickExit();
  check((await rows())[0] === 'word' && (await page.textContent('#continue')) === 'Continue: Word W-9 1/6', 'Word: Exit, then Continue: Word W-9 1/6 on top');
  await page.click('#continue');
  await page.waitForSelector('.key');
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.word.v1')))).rows.length === 1, 'Word: reopened with the guess');

  // CalcuDoku (the shared Latin page): a digit, Exit, reopen.
  await page.goto(BASE + 'games/calcudoku/?p=C5-00321');
  await page.waitForSelector('#board .cell', { state: 'attached' });
  const cg = Calcu.fromCode('C5-00321'), ci = [...Array(25).keys()].find((i) => !cg.givens[i]);
  await page.click(`#board .cell[data-i="${ci}"]`);
  await page.keyboard.press(String(cg.solution[ci]));
  await sleep(1200);
  await clickExit();
  const cs = await page.evaluate(() => JSON.parse(localStorage.getItem('og.calcudoku.v1')));
  check(cs.code === 'C5-00321' && cs.values[ci] === cg.solution[ci] && cs.elapsed >= 1000 && (await rows()).includes('calcudoku'),
    'CalcuDoku: Exit saved the digit and the time; Continue offers it');

  // Snake: running, Exit pauses and keeps it.
  await page.goto(BASE + 'games/snake/');
  await page.waitForSelector('#board');
  await page.selectOption('#edges', 'wrap');
  await page.click('#go');
  await sleep(500);
  await clickExit();
  const sn = await page.evaluate(() => JSON.parse(localStorage.getItem('og.snake.v1')));
  check(sn && sn.st && !sn.st.over && (await rows()).includes('snake'), 'Snake: Exit while running keeps the game (paused); Continue offers it');
  await page.click('#continue-list a[data-game="snake"]');
  await page.waitForSelector('#board');
  check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Paused', 'Snake: reopened, paused');

  // Sea Battle: Exit in battle; the next open is a cover with no board in the page.
  await page.goto(BASE + 'games/seabattle/');
  await page.waitForSelector('#chooser');
  await page.click('label:has(#m-classic)');
  await page.click('#start');
  await page.waitForSelector('.sea-own .cell');
  const reveal = async () => { await page.click('#reveal'); await page.click('#reveal'); await page.waitForSelector('#cover', { state: 'hidden' }); await sleep(320); };
  await page.click('#random'); await page.click('#ready');
  await page.waitForSelector('#cover', { state: 'visible' });
  await reveal();
  await page.click('#random'); await page.click('#ready');
  await page.waitForSelector('#cover', { state: 'visible' });
  await reveal();
  const sb = await page.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.v1')));
  check(sb.phase === 'battle' && await page.locator('.own .cell.ship').count() === 17, 'Sea Battle: in battle, own fleet showing');
  // Watch what the page shows right as it goes (listeners run in order: the game's first).
  await page.evaluate(() => { document.addEventListener('og:exit', () => {
    sessionStorage.setItem('og.test.sb', String(!document.getElementById('cover').hidden) + ',' + document.querySelectorAll('.cell').length);
  }); });
  await clickExit();
  check((await page.evaluate(() => sessionStorage.getItem('og.test.sb'))) === 'true,0' && (await rows()).includes('seabattle'),
    'Sea Battle: Exit covers the boards first (no square left in the page), saves; Continue offers it');
  await page.click('#continue-list a[data-game="seabattle"]');
  await page.waitForSelector('#cover', { state: 'visible' });
  check((await page.textContent('#cv-title')) === 'Paused' && await page.locator('.cell, .grid').count() === 0,
    'Sea Battle: reopened on the Paused cover, no board shown');
  const cvx = await page.$eval('#cover a[data-exit]', (a) => { const r = a.getBoundingClientRect(); return [Math.round(r.left), r.width, r.height, a.textContent.trim(), a.getAttribute('aria-label')]; });
  check(cvx[0] === 12 && cvx[2] >= 44 && cvx[3] === 'Exit' && cvx[4] === 'Exit to menu', 'Sea Battle: the cover has the same Exit at the same left edge: ' + cvx.join(' '));
  // Browser Back after Exit (page from the cache) is still covered.
  await clickExit();
  await page.goBack();
  await sleep(300);
  check(await page.isVisible('#cover') && await page.locator('.cell, .grid').count() === 0, 'Sea Battle: Back after Exit shows the cover, not the boards');

  // ---- Continue x: hide a row, the save stays, Undo, back when played again ----
  await page.goto(BASE);
  let r0 = await rows();
  check(r0.length === 5 && r0.join(' ').includes('word') && r0[0] === 'seabattle', 'menu: five Continue rows, the last game first: ' + r0.join(' '));
  const xs = await page.$$eval('#continue-list .c-x', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [b.getAttribute('aria-label'), r.width, r.height]; }));
  check(xs.length === 5 && xs.every(([l, w, h]) => /^Hide Continue for .+/.test(l) && w >= 44 && h >= 44) && xs[0][0] === 'Hide Continue for Sea Battle',
    'each row has its own x, 44 px, "Hide Continue for <game>"');
  if (SHOTS) {
    for (const [scheme, w] of [['light', 390], ['dark', 390], ['light', 320], ['dark', 320]]) {
      await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), scheme);
      await page.setViewportSize({ width: w, height: 700 });
      await page.goto(BASE);
      await page.screenshot({ path: path.join(SHOTS, `home-continue-${scheme}-${w}.png`) });
      for (const id of ['sudoku', 'hive', 'seabattle']) {
        await page.goto(BASE + 'games/' + id + '/', { waitUntil: 'load' });
        await sleep(200);
        await page.screenshot({ path: path.join(SHOTS, `header-${id}-${scheme}-${w}.png`), clip: { x: 0, y: 0, width: w, height: 120 } });
      }
    }
    await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE);
  }
  const wordSave = await page.evaluate(() => localStorage.getItem('og.word.v1'));
  await page.click('#continue-list .c-x[data-game="word"]');
  check(!(await rows()).includes('word') && (await rows()).length === 4, 'x hides the Word row only');
  check(await page.isVisible('#continue-toast') && (await page.textContent('#continue-toast')).includes('Undo'), 'an Undo toast shows');
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.className + ' ' + document.activeElement.getAttribute('data-game'));
  check(/c-x/.test(focused), 'focus moves to the next row\'s x: ' + focused);
  check((await page.evaluate(() => localStorage.getItem('og.word.v1'))) === wordSave, 'the Word save is not touched');
  await page.reload();
  await page.waitForSelector('#mine');
  check(!(await rows()).includes('word') && !(await page.isVisible('#continue-toast')), 'after reload Word stays hidden; no toast');
  // Undo.
  await page.click('#continue-list .c-x[data-game="sudoku"]');
  check(!(await rows()).includes('sudoku'), 'x hides Sudoku');
  await page.click('#continue-undo');
  check((await rows()).includes('sudoku') && !(await page.isVisible('#continue-toast')) &&
    (await page.evaluate(() => document.activeElement.getAttribute('data-game'))) === 'sudoku', 'Undo brings Sudoku back and focuses it; the toast goes');
  // The toast goes by itself after about 4 s.
  await page.click('#continue-list .c-x[data-game="sudoku"]');
  await sleep(3000);
  const stillUp = await page.isVisible('#continue-toast');
  await sleep(1500);
  check(stillUp && !(await page.isVisible('#continue-toast')) && !(await rows()).includes('sudoku'), 'the toast stays ~4 s, then goes; Sudoku stays hidden');
  // Opening a hidden game without playing keeps it hidden; playing it brings the row back.
  await page.goto(BASE + 'games/word/');
  await page.waitForSelector('.key');
  await page.goto(BASE);
  check(!(await rows()).includes('word'), 'opening Word without playing: still hidden');
  await page.goto(BASE + 'games/sudoku/');
  await page.waitForSelector('#pause-ov', { state: 'visible' });
  await sleep(1200);
  await clickExit();
  check(!(await rows()).includes('sudoku'), 'opening Sudoku (it opens paused) and leaving: still hidden');
  await page.goto(BASE + 'games/word/');
  await page.waitForSelector('.key');
  await page.keyboard.type('slate'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.word.v1')) || { rows: [] }).rows.length === 2);
  await clickExit();
  check((await rows())[0] === 'word' && (await page.textContent('#continue')) === 'Continue: Word W-9 2/6', 'played Word again: its row is back, on top');
  // Hide every row: the Continue area goes.
  let n = (await rows()).length;
  while (n--) await page.click('#continue-list .c-x');
  check(await page.isHidden('#continue-wrap') && (await rows()).length === 0, 'after the last x the Continue area is gone');
  check((await page.evaluate(() => document.activeElement && document.activeElement.id)) === 'continue-undo', 'with no rows left, focus is on Undo');
  await page.click('#continue-undo');
  check(await page.isVisible('#continue-wrap') && (await rows()).length === 1, 'Undo brings the last one back');
  const saves = await page.evaluate(() => ['og.sudoku.v1', 'og.word.v1', 'og.snake.v1', 'og.seabattle.v1', 'og.calcudoku.v1'].every((k) => localStorage.getItem(k)));
  check(saves, 'every hidden game still has its save');

  // ---- 320 px: rows fit, x stays 44 px; keyboard ----
  await page.evaluate(() => localStorage.removeItem('og.continue.hidden.v1'));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(BASE);
  const fit = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth,
    right: Math.max(...[...document.querySelectorAll('#continue-list li, #continue-list .c-x')].map((x) => x.getBoundingClientRect().right)),
    x: [...document.querySelectorAll('#continue-list .c-x')].every((b) => b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44) }));
  check(fit.sw <= 320 && fit.right <= 320 && fit.x, `320px: Continue rows fit (${fit.sw}, ${Math.round(fit.right)}), every x 44 px`);
  await page.focus('#continue-list .c-x');
  await page.keyboard.press('Enter');
  check((await rows()).length === 4, 'keyboard: Enter on an x hides that row');
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- reduced motion / forced colours: the x and the toast still show ----
  await page.emulateMedia({ forcedColors: 'active' });
  const fc = await page.$eval('#continue-list .c-x', (b) => getComputedStyle(b).borderLeftStyle);
  check(fc === 'solid', 'forced colours: the x keeps its rule');
  await page.emulateMedia({ forcedColors: 'none' });

  // ---- v1.169.1 deep screens: the header's Exit reads Back there; the Back button, Esc and the browser's back all go to
  // the game's home (js/app.js OGBack). On the home it is Exit again and leaves the game. 390 and 320 ----
  const head = () => page.evaluate(() => { const a = document.querySelector('header.bar a[data-exit]'), r = a.getBoundingClientRect();
    return { t: a.textContent.trim(), l: a.getAttribute('aria-label'), back: a.classList.contains('is-back'), top: r.top < 80 && r.left < 40, h: r.height, on: !!(window.OGBack && OGBack.on) }; });
  const DEEP = [
    { g: 'dice', id: 'prog', open: '#stats-open', deep: '#stats.on', home: '#cover.on', prep: () => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.dice.speed.v1', 'off'); } },
    { g: 'dice', id: 'tree', open: '#treebtn', deep: '#tree.on', home: '#cover.on' },
    { g: 'dice', id: 'lib', open: '#lib-open', deep: '#lib.on', home: '#cover.on' },
    { g: 'pipparade', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'pipparade', id: 'lib', open: '#b-lib', deep: '#v-lib:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'pipdefenders', id: 'lib', open: '#b-lib', deep: '#v-lib:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'pipdefenders', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'pipburrow', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'piprails', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-home:not([hidden])' },
    { g: 'pipflip', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-play:not([hidden])' },
    { g: 'pipswirl', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-camp:not([hidden])' },
    { g: 'pipswirl', id: 'lib', open: '#b-lib', deep: '#v-lib:not([hidden])', home: '#v-camp:not([hidden])' },
    { g: 'pipswap', id: 'how', open: '#b-how', deep: '#v-how:not([hidden])', home: '#v-map:not([hidden])' },
  ];
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: W === 320 ? 640 : 844 });
    for (const d of DEEP) {
      const tag = `${W}px ${d.g} ${d.id}`;
      await page.goto(BASE + 'games/' + d.g + '/');
      if (d.prep) { await page.evaluate(d.prep); await page.reload(); }
      await page.waitForSelector(d.home);
      let h = await head();
      check(/Exit/.test(h.t) && !h.back && !h.on, `${tag}: the home has Exit: ${JSON.stringify(h)}`);
      for (const how of ['button', 'esc', 'history']) {
        await page.click(d.open); await page.waitForSelector(d.deep);
        h = await head();
        check(h.t === 'Back' && h.l === 'Back' && h.back && h.top && h.h >= 44 && h.on, `${tag}: the header shows Back at the top (${how}): ${JSON.stringify(h)}`);
        if (how === 'button') await page.click('header.bar a[data-exit]');
        else if (how === 'esc') { await page.locator('header.bar h1').click(); await page.keyboard.press('Escape'); }
        else await page.goBack();
        await page.waitForSelector(d.home, { timeout: 4000 }).catch(() => {});
        h = await head();
        check(await page.isVisible(d.home) && /Exit/.test(h.t) && !h.back && page.url().includes('/games/' + d.g + '/'), `${tag}: ${how} goes back to the game's home, Exit again: ${JSON.stringify(h)}`);
        await sleep(150);   // the history entry (clear's history.back) settles
      }
      if (d.id === 'how' || (d.g === 'dice' && d.id === 'prog')) { await clickExit(); check(atMenu(), `${tag}: Exit on the home still leaves the game`); }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
