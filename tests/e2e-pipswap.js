// Browser test for Pip Swap. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap.js [outDir] [shotsDir]
// Swaps by touch (tap, tap), mouse (a drag) and keys (Space, arrow); a bad swap slides back; the idle hint and H;
// a win (stars, map, next level open), Again, a loss (a saved game with 1 move left), the Daily and ?daily; Back and
// Esc; 390 x 844, 320 x 568 and 844 x 390 with no side scroll; reduced motion and Effects off land at once;
// light only; 0 outside requests and no page errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const GAME = ORIGIN + SUB + 'games/pipswap/';
const KEY = 'og.pipswap.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(o) {
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: 1, hasTouch: true,
      colorScheme: o.scheme || 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
    await page.addInitScript(([k, save, fx]) => {
      if (!sessionStorage.getItem('ps-init')) {
        sessionStorage.setItem('ps-init', '1');
        if (save) localStorage.setItem(k, save);
        if (fx === false) localStorage.setItem('og.fx.v1', JSON.stringify({ on: false }));
      }
    }, [KEY, o.save || null, o.fx]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME + (o.q || '?seed=7')).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => window.__pipswap);
    return { cx, page };
  }
  const S = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
  const idle = (page, t) => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: t || 8000 });
  const hint = (page) => page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
  const center = (page, i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
  const head = (page) => page.evaluate(() => document.querySelector('header.bar a[data-exit]').textContent.trim());
  const fits = (page) => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5 && b.left >= 0; });
  const shot = async (page, name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const keyDir = (a, b) => (b - a === 1 ? 'ArrowRight' : b - a === -1 ? 'ArrowLeft' : b - a === 8 ? 'ArrowDown' : 'ArrowUp');

  // ---- 390 x 844, motion on: the map, the three ways to swap, the hint ----
  {
    const { cx, page } = await open({ motion: true });
    check(await page.isVisible('#v-map') && !(await page.isVisible('#v-play')), 'a new player starts on the map');
    check(/Exit/.test(await head(page)), 'the map has Exit');
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', 'light theme');
    check(await page.locator('.node').count() === 40 && await page.locator('.node[disabled]').count() === 39, '40 level buttons, 39 locked');
    check((await page.textContent('#play-next')) === 'Play level 1', 'Play level 1');
    await shot(page, 'map-390');
    await page.click('.node[data-lv="1"]');
    await page.waitForSelector('#v-play:not([hidden])');
    check(/Back/.test(await head(page)), 'the play screen has Back');
    check(await page.locator('#grid [role="gridcell"]').count() === 64 && await page.locator('#grid [role="row"]').count() === 8, 'role=grid: 8 rows of 8 cells');
    check(/^Row 1, column 1: \w+ \w+ button$/.test(await page.getAttribute('#grid .cell[data-i="0"]', 'aria-label')), 'a cell says what it holds: ' + await page.getAttribute('#grid .cell[data-i="0"]', 'aria-label'));
    check(await page.getAttribute('#cv', 'aria-hidden') === 'true', 'the canvas is hidden from screen readers');
    check(await fits(page), '390: the board fits, no side scroll');
    let st = await S(page);
    check(st.moves === 19 && st.id === 1, 'level 1: 19 moves');
    await shot(page, 'play-390');
    // touch: tap one, then the other
    let h = await hint(page);
    let a = await center(page, h[0]), b = await center(page, h[1]);
    await page.touchscreen.tap(a[0], a[1]);
    await sleep(60);
    check(await page.getAttribute(`#grid .cell[data-i="${h[0]}"]`, 'aria-selected') === 'true', 'touch: the first tap picks');
    await page.touchscreen.tap(b[0], b[1]);
    await sleep(100);
    check(await page.evaluate(() => window.__pipswap.busy()), 'motion: the move plays out');
    await shot(page, 'anim-mid-390');
    await idle(page);
    st = await S(page);
    check(st.moves === 18 && st.used === 1, 'touch: tap, tap swaps (18 moves)');
    check(/Matched|Zip|Snap|Spool|Chain/.test(await page.textContent('#say')), 'the line says what happened: ' + await page.textContent('#say'));
    // mouse: a drag toward the neighbour
    h = await hint(page); a = await center(page, h[0]); b = await center(page, h[1]);
    await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await page.mouse.move(b[0], b[1], { steps: 3 }); await page.mouse.up();
    await idle(page);
    check((await S(page)).moves === 17, 'mouse: a drag swaps (17 moves)');
    // keys: Space picks, an arrow swaps
    h = await hint(page);
    await page.focus(`#grid .cell[data-i="${h[0]}"]`);
    await page.keyboard.press('Space');
    check(/Picked/.test(await page.textContent('#say')), 'keys: Space picks');
    await page.keyboard.press(keyDir(h[0], h[1]));
    await idle(page);
    check((await S(page)).moves === 16, 'keys: an arrow swaps (16 moves)');
    // keys: arrows move the focus; Esc drops a pick
    await page.focus('#grid .cell[data-i="0"]');
    await page.keyboard.press('ArrowRight');
    check(await page.evaluate(() => document.activeElement.dataset.i) === '1', 'keys: an arrow moves the focus');
    await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    check(/Dropped/.test(await page.textContent('#say')) && await page.isVisible('#v-play'), 'Esc drops the pick and stays');
    // a swap with no line slides back, no move spent
    const bad = await page.evaluate(() => { const s = window.__pipswap.state(), E = window.PipSwap; for (let i = 0; i < 63; i++) if (i % 8 < 7 && s.p[i] >= 0 && s.p[i + 1] >= 0 && !E.canSwap(s, i, i + 1)) return i; return -1; });
    a = await center(page, bad); b = await center(page, bad + 1);
    await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
    await idle(page);
    check((await S(page)).moves === 16 && /slides back/.test(await page.textContent('#say')), 'a swap with no line slides back, no move spent');
    // the idle hint glows after 5 s; H says it
    await sleep(5400);
    const hp = await page.evaluate(() => window.__pipswap.hint());
    check(Array.isArray(hp) && hp.length === 2, 'after 5 s idle a swap glows: ' + JSON.stringify(hp));
    await shot(page, 'hint-390');
    await page.focus('#grid .cell[data-i="0"]');
    await page.keyboard.press('h');
    check(/^Hint: swap the .+ at row \d, column \d (right|down), with the/.test(await page.textContent('#say')), 'H says the hint in words');
    // the hint switch
    await page.click('header.bar a[data-exit]');
    await page.waitForSelector('#v-map:not([hidden])');
    check(/Exit/.test(await head(page)) && (await page.textContent('#play-next')) === 'Go on with level 1', 'Back to the map; it offers to go on with level 1');
    await page.click('#b-hint');
    check(await page.getAttribute('#b-hint', 'aria-pressed') === 'false', 'Hints off');
    await page.click('#play-next'); await page.waitForSelector('#v-play:not([hidden])');
    check((await S(page)).moves === 16, 'go on: the same game (16 moves)');
    await sleep(5400);
    check(await page.evaluate(() => window.__pipswap.hint()) === null, 'Hints off: no glow');
    // Esc on the play screen: the map
    await page.focus('#grid .cell[data-i="5"]'); await page.keyboard.press('Escape');
    await page.waitForSelector('#v-map:not([hidden])');
    check(true, 'Esc (nothing picked): back to the map');
    // How to play: Back
    await page.click('#b-how'); await page.waitForSelector('#v-how:not([hidden])');
    check(/Back/.test(await head(page)), 'How to play shows Back');
    await page.click('#how-back'); await page.waitForSelector('#v-map:not([hidden])');
    // the save
    const sv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(sv.v === 1 && sv.cur && sv.cur.id === 1 && sv.hint === false, 'saved: og.pipswap.v1 with the game in play');
    // reload: the game comes back on the play screen
    await page.reload(); await page.waitForSelector('#v-play:not([hidden])');
    check((await S(page)).moves === 16 && /Welcome back/.test(await page.textContent('#say')), 'reload: the game comes back');
    await cx.close();
  }

  // ---- a win, Again and the next level (reduced motion: each step lands at once) ----
  {
    const { cx, page } = await open({});
    await page.click('#play-next'); await page.waitForSelector('#v-play:not([hidden])');
    let h = await hint(page);
    await page.focus(`#grid .cell[data-i="${h[0]}"]`);
    const t0 = Date.now();
    await page.keyboard.press('Enter'); await page.keyboard.press(keyDir(h[0], h[1]));
    check(!(await page.evaluate(() => window.__pipswap.busy())) && Date.now() - t0 < 1500, 'reduced motion: the move lands at once');
    for (let n = 0; n < 40; n++) {
      const st = await S(page); if (st.over) break;
      h = await hint(page);
      await page.focus(`#grid .cell[data-i="${h[0]}"]`); await page.keyboard.press('Space'); await page.keyboard.press(keyDir(h[0], h[1]));
    }
    await page.waitForSelector('#overlay.show', { timeout: 4000 }).catch(() => {});
    const st = await S(page);
    check(st.over === 'won' && await page.isVisible('#overlay.show'), 'level 1 won: the panel shows');
    check((await page.textContent('#ov-title')) === 'Level 1 done' && /points, [123] stars?\./.test(await page.textContent('#ov-text')), 'the panel: ' + await page.textContent('#ov-text'));
    check(st.finish === 0 || /became/.test(await page.textContent('#ov-sm')), 'leftover moves became Zips: ' + await page.textContent('#ov-sm'));
    await shot(page, 'win-390');
    const sv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(sv.best['1'] && sv.best['1'].st === st.stars && sv.cur === null, 'saved: stars for level 1, no game in play');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipswap);
    check(stats && stats.won === 1 && stats.sums.stars === st.stars && stats.best.chain.score >= 1, 'stats: a win, stars, best chain');
    await page.click('#ov-again');
    const a2 = await S(page);
    check(!a2.over && a2.moves === 19 && a2.id === 1 && !(await page.isVisible('#overlay.show')), 'Again: level 1 from the start, a new board');
    await page.click('header.bar a[data-exit]'); await page.waitForSelector('#v-map:not([hidden])');
    check(!(await page.isDisabled('.node[data-lv="2"]')) && await page.isDisabled('.node[data-lv="3"]'), 'level 2 is open, 3 still locked');
    check(/[123] stars?/.test(await page.getAttribute('.node[data-lv="1"]', 'aria-label')), 'level 1 shows its stars');
    await cx.close();
  }

  // ---- a loss: a saved game on level 2 with 1 move left ----
  {
    const lose = await (async () => {
      const E = require('../games/pipswap/pipswap.js');
      const g = E.start(E.level(2), 5); g.moves = 1; g.used = 19;
      return JSON.stringify({ v: 1, best: { 1: { st: 2, sc: 9000 } }, days: {}, cur: g, hint: true, tries: 3 });
    })();
    const { cx, page } = await open({ save: lose, fx: false, motion: true });
    await page.waitForSelector('#v-play:not([hidden])');
    check((await S(page)).moves === 1, 'the saved level 2 opens with 1 move');
    check(/Back/.test(await head(page)), 'a game that comes back on load has Back');
    const h = await hint(page); const a = await center(page, h[0]), b = await center(page, h[1]);
    await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
    check(!(await page.evaluate(() => window.__pipswap.busy())), 'Effects off: the move lands at once');
    await page.waitForSelector('#overlay.show');
    check((await page.textContent('#ov-title')) === 'Out of moves' && /left\. Again is free\./.test(await page.textContent('#ov-text')) && await page.isHidden('#ov-next'), 'a loss: Out of moves, what was left, no Next');
    await shot(page, 'loss-390');
    await page.click('#ov-again');
    const st = await S(page);
    check(st.id === 2 && st.moves === 20 && !st.over, 'Again after a loss: level 2 with all its moves');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipswap);
    check(stats.played === 1 && stats.won === 0, 'stats: a loss');
    await cx.close();
  }

  // ---- sizes: 320 x 568, 844 x 390; the Daily; ?daily; light only in a dark phone ----
  for (const [W, H] of [[320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, scheme: 'dark', motion: W === 844 });
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', `${W}x${H}: light even when the phone is dark`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}x${H}: the map has no side scroll`);
    await shot(page, `map-${W}x${H}`);
    await page.click('#daily'); await page.waitForSelector('#v-play:not([hidden])');
    const st = await S(page);
    check(st.id === 'daily' && await page.isVisible('#daily-tag'), `${W}x${H}: the Daily opens`);
    check(await fits(page), `${W}x${H}: the board fits, no side scroll`);
    const c = await page.evaluate(() => window.__pipswap.cell().cell);
    check(c >= 30, `${W}x${H}: squares ${c} px`);
    await shot(page, `play-${W}x${H}`);
    const h = await hint(page); const a = await center(page, h[0]), b = await center(page, h[1]);
    await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
    await idle(page);
    check((await S(page)).used === 1, `${W}x${H}: a swap works`);
    await cx.close();
  }
  {
    const { cx, page } = await open({ q: '?daily' });
    await page.waitForSelector('#v-play:not([hidden])');
    const s1 = await S(page);
    check(s1.id === 'daily', '?daily opens today\u2019s Daily');
    await cx.close();
    const two = await open({ q: '?daily' });
    await two.page.waitForSelector('#v-play:not([hidden])');
    const s2 = await S(two.page);
    check(JSON.stringify(s2.mask) === JSON.stringify(s1.mask) && JSON.stringify(s2.goals) === JSON.stringify(s1.goals), 'the Daily is the same level on another visit');
    await two.cx.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\ne2e-pipswap: ${failures} check(s) failed` : '\ne2e-pipswap: all checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
