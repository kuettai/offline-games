// Browser test for the Looks sheet (skins L1, LOOKS-RULES.md 2): in all 18 looks games at 390 x 844 and 320 x 568,
// light (and dark where the game has it): the Looks button is in the top bar and covers no title or control; no
// sideways scroll; the sheet opens under the bar with at most 2 rows and the board still shows below it; a pick
// shows at once on the page while the sheet is open; X, Esc and a tap outside close it and focus goes back to the
// button; 'oglooks' fires open and shut; the Sudoku clock stops while the sheet is open and goes on after. Pip Delve
// has no Looks. 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-looks-sheet.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-looks-sheet');
const SHOTS = process.argv[3] || '';
let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8650-8674').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// game: [the look to pick (an open one: all are owned in the save below), the page element that wears it, light only]
const GAMES = {
  xiangqi: ['xiangqi.board.meadow', '#xq'], chess: ['chess.board.marble', '#ch'], gomoku: ['gomoku.board.bamboo', '#gm'],
  animalchess: ['animalchess.pieces.paper', '#ac'], mancala: ['mancala.board.stone', '#sow'], klondike: ['cards.back.star', 'html'],
  spider: ['cards.back.leaf', 'html'], eights: ['cards.back.crane', 'html'], gin: ['cards.back.button', 'html'], golf: ['cards.back.durian', 'html'],
  pipflip: ['cards.back.star', 'html'], word: ['word.tiles.wood', 'html'], tiptoe: ['tiptoe.hazard.acorn', 'html'], sudoku: ['sudoku.paper.graph', 'html'],
  pipparade: ['pipparade.garland.bunting', 'html', 1], pipfarm: ['pipfarm.field.orchard', 'html', 1], pipswap: ['pipswap.buttons.wood', 'html', 1],
  bugpath: ['bugpath.box.picnic', 'html', 1]
};
const CLS = { board: 'bd-', stones: 'st-', pieces: 'pc-' };
const wornClass = (id) => { const [, k, n] = id.split('.'); return (CLS[k] || 'lk-' + k + '-') + n; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    const own = {};
    Object.values(GAMES).forEach((g) => { own[g[0]] = '2027-01-01'; });
    for (const [g, [id, wear, light]] of Object.entries(GAMES)) {
      for (const [W, H] of [[390, 844], [320, 568]]) for (const dark of (light ? [0] : [0, 1])) {
        const tag = g + ' ' + W + (dark ? ' dark' : '');
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
        const page = await ctx.newPage();
        page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) outside.add(r.url()); });
        page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
        await page.goto(BASE + 'games/' + g + '/');
        await page.evaluate((own) => { localStorage.clear(); localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, on: 1, coins: 60, life: 60, own })); }, own);
        await page.goto(BASE + 'games/' + g + '/');
        await page.waitForSelector('.lk-open', { state: 'attached' });
        await sleep(500);
        await page.evaluate(() => {
          window.__lk = [];
          addEventListener('oglooks', (e) => window.__lk.push(e.detail.open));
          document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show'));   // a first-run box: not what this test is about
        });
        const box = () => page.evaluate(() => {
          const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
          const b = document.querySelector('.lk-open'), rb = b.getBoundingClientRect(), hit = [];
          document.querySelectorAll('h1, button, a, select, input, canvas, [role="button"], .board, #board').forEach((e) => {
            if (e === b || b.contains(e) || e.contains(b) || e.closest('.lk-sheet')) return;
            const q = e.getBoundingClientRect(); if (!q.width || !q.height) return;
            if (q.left < rb.right - 0.5 && q.right > rb.left + 0.5 && q.top < rb.bottom - 0.5 && q.bottom > rb.top + 0.5) hit.push(e.id || e.tagName);
          });
          const sh = document.querySelector('.lk-sheet'), bar = b.closest('header.bar, .hr1');
          const board = document.querySelector('.board, #board, #field, #worlds, .scene, #tableau, .tableau');
          // no two items of the bar overlap (the title, Exit, the game's own control, Looks)
          const items = bar ? [...bar.querySelectorAll(':scope > *, .lk-end > *')].filter((e) => !e.classList.contains('lk-end') && e.getBoundingClientRect().width) : [];
          for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
            const p = items[i].getBoundingClientRect(), q = items[j].getBoundingClientRect();
            if (p.left < q.right - 0.5 && q.left < p.right - 0.5 && p.top < q.bottom - 0.5 && q.top < p.bottom - 0.5) hit.push('bar: ' + (items[i].id || items[i].tagName) + '/' + (items[j].id || items[j].tagName));
          }
          if (bar && bar.scrollWidth > bar.clientWidth + 1) hit.push('bar scrolls ' + bar.scrollWidth + '>' + bar.clientWidth);
          return { btn: r(b), bar: r(bar), hit, sw: document.documentElement.scrollWidth, sheet: sh && !sh.hidden ? r(sh) : null,
            rows: sh ? sh.querySelectorAll('.lk-row').length : 0, board: r(board), focus: document.activeElement === b };
        });
        const a = await box();
        check(!!a.bar && a.btn[1] >= a.bar[1] - 1 && a.btn[3] <= a.bar[3] + 1, tag + ': the Looks button is in the top bar ' + JSON.stringify([a.btn, a.bar]));
        check(a.hit.length === 0, tag + ': the Looks button covers no title or control ' + JSON.stringify(a.hit));
        check(a.sw <= W, tag + ': no sideways scroll (' + a.sw + ')');
        // open, pick, see it on the page
        await page.click('.lk-open');
        await sleep(250);
        const o = await box();
        check(!!o.sheet && o.sheet[1] >= a.bar[3] - 1 && o.sheet[0] >= 0 && o.sheet[2] <= W && o.rows >= 1 && o.rows <= 2, tag + ': the sheet drops under the bar, 1-2 rows, inside the screen ' + JSON.stringify(o.sheet));
        if (o.board && o.sheet && W === 320 && !/pip/.test(g) && g !== 'bugpath') check(o.board[3] > o.sheet[3] + 40, tag + ': the board still shows below the open sheet ' + JSON.stringify([o.board, o.sheet]));
        check(JSON.stringify(await page.evaluate(() => window.__lk)) === '[true]', tag + ': oglooks { open: true }');
        await page.click('.lk-sheet .lk-b[data-id="' + id + '"]');
        await sleep(200);
        const worn = await page.evaluate(([sel, c]) => document.querySelector(sel).classList.contains(c), [wear, wornClass(id)]);
        const still = await page.evaluate(() => !document.querySelector('.lk-sheet').hidden);
        check(worn && still, tag + ': a pick is worn at once (' + wornClass(id) + ') and the sheet stays open');
        if (SHOTS && !dark) await page.screenshot({ path: path.join(SHOTS, g + '-' + W + '-sheet.png') });
        await page.keyboard.press('Escape');
        await sleep(100);
        const e1 = await box();
        check(!e1.sheet && e1.focus, tag + ': Esc closes it, focus on Looks');
        check(JSON.stringify(await page.evaluate(() => window.__lk)) === '[true,false]', tag + ': oglooks { open: false }');
        await page.click('.lk-open'); await sleep(150);
        await page.click('.lk-sheet .lk-x'); await sleep(100);
        const x1 = await box();
        check(!x1.sheet && x1.focus, tag + ': X closes it, focus on Looks');
        await page.click('.lk-open'); await sleep(150);
        await page.mouse.click(Math.round(W / 2), H - 8); await sleep(100);
        check(!(await box()).sheet, tag + ': a tap outside closes it');
        await ctx.close();
      }
    }
    // Sudoku: the clock stops while the sheet is open, and goes on after
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push('sudoku clock ' + String(e)));
      await page.goto(BASE + 'games/sudoku/');
      await page.waitForSelector('#timer');
      if (await page.isVisible('#resume')) await page.click('#resume');
      await page.click('.cell:not(.given)').catch(() => {});
      await sleep(1300);
      const t0 = await page.textContent('#timer');
      await page.click('.lk-open');
      await sleep(200);
      const t1 = await page.textContent('#timer');
      await sleep(2300);
      const t2 = await page.textContent('#timer');
      await page.keyboard.press('Escape');
      await sleep(2300);
      const t3 = await page.textContent('#timer');
      check(t0 !== '00:00' && t1 === t2 && t3 !== t2, 'Sudoku: the clock runs, stops while Looks is open, goes on after ' + JSON.stringify([t0, t1, t2, t3]));
      await ctx.close();
    }
    // Pip Delve: no Looks
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.goto(BASE + 'games/pipdelve/');
      await sleep(600);
      check(await page.locator('.lk-open, .lk-sheet').count() === 0, 'Pip Delve: no Looks button (its unused look-row includes are gone)');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  check(outside.size === 0, 'no outside requests ' + [...outside].slice(0, 3).join(' '));
  check(errors.length === 0, 'no page errors ' + errors.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'result.txt'), passes + ' pass, ' + failures + ' fail\n');
  console.log('e2e-looks-sheet: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
