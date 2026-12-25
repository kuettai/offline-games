// Browser test for Pip Swap. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap.js [outDir] [shotsDir]
// Swaps by touch (tap, tap), mouse (a drag) and keys (Space, arrow); a bad swap slides back; the idle hint and H;
// a win (stars, map, next level open), Again, a loss (a saved game with 1 move left), the Daily and ?daily; Back and
// Esc; 390 x 844, 320 x 568 and 844 x 390 with no side scroll; reduced motion and Effects off land at once;
// light only; 0 outside requests and no page errors. v1.179.0: the Worlds carousel (4 cards in order, locks, keys) and a
// world's road (1-20 in order, the next one glowing, a level card with the star marks), Back to Worlds; a Zip swiped
// with no line fires; a combo and the hint that points at it; World 3 and 4 blockers on the board (mildew, bobbins,
// needle eyes, double knots); the moves-left stars under the moves; an old save keeps its stars and opens World 2. v1.184.0: the refill on 1.10 (a slide through the neck) and 1.17 (fed
// through 3 eyes) at 390, 320 and 844 wide, every square full after the move.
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
const E = require('../games/pipswap/pipswap.js');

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
    check(await page.isVisible('#wpick') && await page.isHidden('#wmap'), 'it opens on Worlds');
    check(await page.locator('.wcard').count() === 7 && await page.locator('.wcard.locked').count() === 6, '7 world cards, 6 locked');
    const names = await page.$$eval('.wcard .wn', (x) => x.map((e) => e.textContent));
    check(names.join('|') === '1 \u00b7 The Sewing Tin|2 \u00b7 The Quilt Basket|3 \u00b7 The Button Jar|4 \u00b7 The Tailor\u2019s Bench|5 \u00b7 The Embroidery Hoop|6 \u00b7 The Pincushion|7 \u00b7 The Dye Pot', 'cards in play order: ' + names.join(', '));
    check(/Win level 10 to open/.test(await page.textContent('.wcard[data-w="1"]')), 'a locked card says what opens it');
    check((await page.textContent('#play-next')) === 'Play level 1', 'Play level 1');
    await shot(page, 'worlds-390');
    await page.click('.wcard[data-w="1"]');
    check(await page.isVisible('#wpick') && /Win level 10 in World 1/.test(await page.textContent('#toast')), 'a locked world stays shut and says why');
    // keys on the carousel
    await page.focus('.wcard[data-w="0"]'); await page.keyboard.press('ArrowRight');
    check(await page.evaluate(() => document.activeElement.dataset.w) === '1', 'keys: an arrow moves to the next world');
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter');
    await page.waitForSelector('#wmap:not([hidden])');
    check(/Back/.test(await head(page)), 'a world map has Back');
    check((await page.textContent('#wm-h')) === '1 \u00b7 The Sewing Tin', 'World 1 map');
    const order = await page.$$eval('#worlds .node', (x) => x.map((e) => +e.dataset.lv));
    check(order.join(',') === E.WORLDS[0].ids.join(','), 'levels 1-20 and the 2 bosses in play order on one road');
    check(await page.locator('#worlds .node[disabled]').count() === 21 && await page.getAttribute('#worlds .node.now', 'data-lv') === '1', '19 levels and 2 bosses locked, level 1 glows');
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '390: the world map has no side scroll');
    await page.click('.node[data-lv="1"]');
    check(await page.isVisible('#lcard') && new RegExp('2 stars: ' + E.level(1).s[0] + ' left, 3 stars: ' + E.level(1).s[1] + ' left').test(await page.textContent('#lcard')), 'tap: the level card with its star marks: ' + await page.textContent('#lcard'));
    await shot(page, 'map-390');
    await page.keyboard.press('Escape');
    check(await page.isHidden('#lcard'), 'Esc closes the level card');
    await page.click('header.bar a[data-exit]');
    check(await page.isVisible('#wpick') && /Exit/.test(await head(page)), 'Back: Worlds again, with Exit');
    await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]'); await page.click('#lc-go');
    await page.waitForSelector('#v-play:not([hidden])');
    check(/Back/.test(await head(page)), 'the play screen has Back');
    check(await page.locator('#grid [role="gridcell"]').count() === 64 && await page.locator('#grid [role="row"]').count() === 8, 'role=grid: 8 rows of 8 cells');
    check(/^Row 1, column 1: \w+ \w+ button$/.test(await page.getAttribute('#grid .cell[data-i="0"]', 'aria-label')), 'a cell says what it holds: ' + await page.getAttribute('#grid .cell[data-i="0"]', 'aria-label'));
    check(await page.getAttribute('#cv', 'aria-hidden') === 'true', 'the canvas is hidden from screen readers');
    check(await fits(page), '390: the board fits, no side scroll');
    let st = await S(page);
    const M1 = E.level(1).m;
    check(st.moves === M1 && st.id === 1, 'level 1: ' + M1 + ' moves');
    check((await page.textContent('#mst')).replace(/\s/g, '') === '\u2605\u2605\u2605', 'three stars under the moves at the start');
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
    check(st.moves === M1 - 1 && st.used === 1, 'touch: tap, tap swaps');
    check(/Matched|Zip|Snap|Spool|Chain|fired/.test(await page.textContent('#say')), 'the line says what happened: ' + await page.textContent('#say'));
    // mouse: a drag toward the neighbour
    h = await hint(page); a = await center(page, h[0]); b = await center(page, h[1]);
    await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await page.mouse.move(b[0], b[1], { steps: 3 }); await page.mouse.up();
    await idle(page);
    check((await S(page)).moves === M1 - 2, 'mouse: a drag swaps');
    // keys: Space picks, an arrow swaps
    h = await hint(page);
    await page.focus(`#grid .cell[data-i="${h[0]}"]`);
    await page.keyboard.press('Space');
    check(/Picked/.test(await page.textContent('#say')), 'keys: Space picks');
    await page.keyboard.press(keyDir(h[0], h[1]));
    await idle(page);
    check((await S(page)).moves === M1 - 3, 'keys: an arrow swaps');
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
    check((await S(page)).moves === M1 - 3 && /slides back/.test(await page.textContent('#say')), 'a swap with no line slides back, no move spent');
    // the idle hint glows after 5 s; H says it
    await sleep(5400);
    const hp = await page.evaluate(() => window.__pipswap.hint());
    check(Array.isArray(hp) && hp.length === 2, 'after 5 s idle a swap glows: ' + JSON.stringify(hp));
    await shot(page, 'hint-390');
    await page.focus('#grid .cell[data-i="0"]');
    await page.keyboard.press('h');
    check(/^(A combo is ready! )?Hint: swap the .+ at row \d, column \d (right|down), with the/.test(await page.textContent('#say')), 'H says the hint in words');
    // the hint switch
    await page.click('header.bar a[data-exit]');
    await page.waitForSelector('#v-map:not([hidden])');
    check(await page.isVisible('#wmap') && /Back/.test(await head(page)) && (await page.textContent('#play-next')) === 'Go on with level 1', 'Back to World 1\u2019s map; it offers to go on with level 1');
    await page.click('#wback');
    check(await page.isVisible('#wpick') && /Exit/.test(await head(page)), 'Worlds: Exit');
    await page.click('#b-hint');
    check(await page.getAttribute('#b-hint', 'aria-pressed') === 'false', 'Hints off');
    await page.click('#play-next'); await page.waitForSelector('#v-play:not([hidden])');
    check((await S(page)).moves === M1 - 3, 'go on: the same game');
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
    check(sv.v === 2 && sv.cur && sv.cur.id === 1 && sv.hint === false, 'saved: og.pipswap.v1 (v 2) with the game in play');
    // reload: the game comes back on the play screen
    await page.reload(); await page.waitForSelector('#v-play:not([hidden])');
    check((await S(page)).moves === M1 - 3 && /Welcome back/.test(await page.textContent('#say')), 'reload: the game comes back');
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
    check((await page.textContent('#ov-title')) === 'Level 1 done' && /Goal met with \d+ moves? left: [123] stars?\./.test(await page.textContent('#ov-text')), 'the panel: ' + await page.textContent('#ov-text'));
    check(st.stars === E.starsFor(st.left, E.level(1).s) && st.finish === st.left, 'stars from the moves left (' + st.left + '), then they became Zips');
    check(/2 stars: \d+ left, 3 stars: \d+ left/.test(await page.textContent('#ov-sm')), 'the win says the star marks: ' + await page.textContent('#ov-sm'));
    await shot(page, 'win-390');
    const sv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(sv.best['1'] && sv.best['1'].st === st.stars && sv.cur === null, 'saved: stars for level 1, no game in play');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipswap);
    check(stats && stats.won === 1 && stats.sums.stars === st.stars && stats.best.chain.score >= 1, 'stats: a win, stars, best chain');
    await page.click('#ov-again');
    const a2 = await S(page);
    check(!a2.over && a2.moves === E.level(1).m && a2.id === 1 && !(await page.isVisible('#overlay.show')), 'Again: level 1 from the start, a new board');
    await page.click('header.bar a[data-exit]'); await page.waitForSelector('#v-map:not([hidden])');
    check(!(await page.isDisabled('.node[data-lv="2"]')) && await page.isDisabled('.node[data-lv="3"]'), 'level 2 is open, 3 still locked');
    check(/[123] stars?/.test(await page.getAttribute('.node[data-lv="1"]', 'aria-label')), 'level 1 shows its stars');
    await cx.close();
  }

  // ---- a loss: a saved game on level 2 with 1 move left ----
  {
    const lose = await (async () => {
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
    check(st.id === 2 && st.moves === E.level(2).m && !st.over, 'Again after a loss: level 2 with all its moves');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipswap);
    check(stats.played === 1 && stats.won === 0, 'stats: a loss');
    await cx.close();
  }

  // ---- sizes: 320 x 568, 844 x 390; the Daily; ?daily; light only in a dark phone ----
  for (const [W, H] of [[320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, scheme: 'dark', motion: W === 844 });
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', `${W}x${H}: light even when the phone is dark`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}x${H}: Worlds has no side scroll`);
    await shot(page, `worlds-${W}x${H}`);
    await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]');
    check(await page.isVisible('#lcard') && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${W}x${H}: a world map and its level card, no side scroll`);
    const cardIn = await page.evaluate(() => { const b = document.querySelector('#lc-go').getBoundingClientRect(); return b.bottom <= innerHeight + 1 && b.top >= 0; });
    check(cardIn, `${W}x${H}: the card's Play is on screen`);
    await shot(page, `map-${W}x${H}`);
    await page.click('#wback');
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

  // ---- swipe a Zip with no line: it fires; a combo; the hint points at it (saved games) ----
  {
    const g = E.start(E.level(3), 11);
    let zi = -1, nb = -1;
    for (let i = 0; i < 64 && zi < 0; i++) if (E.fires(g.p[i])) for (const j of [i + 1, i - 1, i + 8, i - 8]) {
      if (j < 0 || j > 63 || !E.adjacent(i, j) || !g.mask[j] || E.special(g.p[j])) continue;
      const t = JSON.parse(JSON.stringify(g)); const x = t.p[i]; t.p[i] = t.p[j]; t.p[j] = x;
      if (!E.hasRuns(t)) { zi = i; nb = j; break; }
    }
    const { cx, page } = await open({ save: JSON.stringify({ v: 1, best: { 1: { st: 1, sc: 1 }, 2: { st: 1, sc: 1 } }, days: {}, cur: g, hint: true, tries: 1 }) });
    await page.waitForSelector('#v-play:not([hidden])');
    check(zi >= 0, 'level 3 has a Zip to swipe with no line');
    const a = await center(page, zi), b = await center(page, nb);
    await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(b[0], b[1], { steps: 4 }); await page.mouse.up();
    await idle(page);
    const st = await S(page);
    check(st.used === 1 && st.moves === g.moves - 1, 'swiped a Zip with no line: one move spent');
    check(/The (Zip|Snap) fired/.test(await page.textContent('#say')) || st.score > 0, 'it fired: ' + await page.textContent('#say'));
    check(st.score >= 8 * 20, 'its whole line cleared (score ' + st.score + ')');
    await cx.close();
  }
  {
    const g = E.start(E.level(25), 4);
    const pair = E.hint(g);
    const { cx, page } = await open({ save: JSON.stringify({ v: 1, best: {}, days: {}, cur: g, hint: true, tries: 1 }) });
    await page.waitForSelector('#v-play:not([hidden])');
    check(E.special(g.p[pair[0]]) && E.special(g.p[pair[1]]) && JSON.stringify(await hint(page)) === JSON.stringify(pair), 'the hint points at a combo');
    await page.focus('#grid .cell[data-i="0"]'); await page.keyboard.press('h');
    check(/^A combo is ready!/.test(await page.textContent('#say')), 'H says a combo is ready');
    const a = await center(page, pair[0]), b = await center(page, pair[1]);
    await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
    await idle(page);
    check(/^(Zip|Snap|Spool) \+ (Zip|Snap|Spool)/.test(await page.textContent('#say')), 'a combo and its words: ' + await page.textContent('#say'));
    await shot(page, 'combo-390');
    await cx.close();
  }

  // ---- v1.184.0 refill: 1.10 Hourglass fills its bottom through the neck (a short diagonal slide); 1.17 Two islands
  // feeds its right side through 3 needle eyes. 390 x 844, 320 x 568, 844 x 390, motion on; light only ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    for (const n of [10, 17]) {
      const best = {}; for (let k = 1; k < n; k++) best[k] = { st: 2, sc: 5000 };
      const { cx, page } = await open({ W, H, motion: true, save: JSON.stringify({ v: 1, best, days: {}, cur: null, hint: true, tries: 1 }) });
      await page.click('.wcard[data-w="0"]'); await page.click(`.node[data-lv="${n}"]`); await page.click('#lc-go');
      await page.waitForSelector('#v-play:not([hidden])');
      const s0 = await S(page);
      check(s0.id === n, `${W}: level ${n} opens`);
      if (n === 17) {
        check(/left side drop into the right side/.test(await page.textContent('#say')), `${W}: 1.17 tip says how its buttons flow`);
        const labels = await page.$$eval('#grid .cell', (x) => x.map((e) => e.getAttribute('aria-label')).join(' | '));
        check(/needle eye 3 below/.test(labels) && /needle eye 3 above/.test(labels), `${W}: 1.17 board names its eyes`);
      }
      // pick a move whose fall slides a button (1.10) or sends one through an eye (1.17)
      const pick = await page.evaluate((n) => {
        const E = window.PipSwap, s = window.__pipswap.state();
        const turns = (p) => p.some((x, k) => k && (x % 8) !== (p[k - 1] % 8));
        for (const m of E.legalMoves(s)) {
          const t = JSON.parse(JSON.stringify(s)), o = E.move(t, m[0], m[1]);
          const f = o.steps.filter((x) => x.type === 'fall');
          if (f.some((x) => x.moves.some((y) => turns(y[2])) || x.spawns.some((y) => turns(y.path)))) return m;
        }
        return null;
      }, n);
      check(!!pick, `${W}: level ${n}: a move that ${n === 10 ? 'slides a button through the neck' : 'feeds the right side'}`);
      if (pick) {
        const a = await center(page, pick[0]), b = await center(page, pick[1]);
        await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
        if (SHOTS) { await sleep(720); await page.screenshot({ path: path.join(SHOTS, `refill-${n}-${W}-mid.png`) }); }
        await idle(page);
        const s1 = await S(page);
        check(s1.used === 1 && s1.p.every((v, i) => !s1.mask[i] || s1.lint[i] || v >= 0), `${W}: level ${n}: the move lands, every square full`);
      }
      check(await fits(page), `${W}: level ${n}: the board fits, no side scroll`);
      check(await page.evaluate(() => matchMedia('(prefers-color-scheme: light)').matches && getComputedStyle(document.body).backgroundColor !== 'rgb(0, 0, 0)'), `${W}: level ${n}: light`);
      await shot(page, `refill-${n}-${W}`);
      await cx.close();
    }
  }

  // ---- World 3 and 4 blockers on the board; an old save keeps its stars and opens World 2 ----
  for (const [n, pat, nm] of [[45, /mildew/, 'mildew'], [43, /double knot on/, 'double knot'], [61, /bobbin, \d+ left/, 'bobbin'], [63, /needle eye 1 (below|above)/, 'needle eye']]) {
    const g = E.start(E.level(n), 21);
    const old = { v: 1, best: {}, days: {}, cur: g, hint: true, tries: 1 };
    const { cx, page } = await open({ save: JSON.stringify(old), motion: n === 63 });
    await page.waitForSelector('#v-play:not([hidden])');
    const labels = await page.$$eval('#grid .cell', (x) => x.map((e) => e.getAttribute('aria-label')).join(' | '));
    check(pat.test(labels), `level ${n}: the board says ${nm}`);
    check(new RegExp(E.level(n).tip.split('.')[0]).test(await page.textContent('#say')) || /Welcome back/.test(await page.textContent('#say')), `level ${n}: opens`);
    const h = await hint(page); const a = await center(page, h[0]), b = await center(page, h[1]);
    await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]);
    await idle(page);
    check((await S(page)).used === 1 && await fits(page), `level ${n}: a move plays, the board fits`);
    await shot(page, `w34-${nm.replace(' ', '-')}-390`);
    await cx.close();
  }
  {
    const best = {}; for (let n = 1; n <= 25; n++) best[n] = { st: 1 + (n % 3), sc: 5000 };
    const { cx, page } = await open({ save: JSON.stringify({ v: 1, best, days: {}, cur: null, hint: true, tries: 1 }) });
    const total = Object.values(best).reduce((x, y) => x + y.st, 0);
    check((await page.textContent('#m-sum')).startsWith(total + ' of 462 stars'), 'an old save keeps every star: ' + await page.textContent('#m-sum'));
    check(await page.locator('.wcard.locked').count() === 5 && !(await page.locator('.wcard[data-w="1"].locked').count()), 'World 2 open, 3-7 locked');
    await page.click('.wcard[data-w="1"]');
    // v1.198.0: what is open comes from ps-tiers.js (levels won, the old save's next level, the one after a win in play order)
    const mv = E.readSave(JSON.stringify({ v: 1, best })), shut = E.WORLDS[1].ids.filter((n) => !E.levelOpen(mv, n)).length;
    check(await page.getAttribute('#worlds .node.now', 'data-lv') === String(E.nextUp(mv, 1)) && await page.locator('#worlds .node[disabled]').count() === shut, 'World 2: level ' + E.label(E.nextUp(mv, 1)) + ' glows, ' + shut + ' locked');
    await cx.close();
  }

  // ---- v1.205.2: a button on felt draws smaller (a ring of felt shows), every colour; taps still take the whole square ----
  for (const [W, H] of [[390, 844], [320, 568]]) {
    const { cx, page } = await open({ W, H });
    await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]'); await page.click('#lc-go');
    await page.waitForSelector('#v-play:not([hidden])');
    // row 0: kinds 0-5 on 1 layer; row 1: on 2 layers; row 2: no felt
    const px = await page.evaluate(() => {
      const S = window.__pipswap.state(), UI = window.PipSwapUI;
      for (let i = 0; i < 64; i++) { const r = i >> 3, k = (i & 7) % 6; S.p[i] = k; S.felt[i] = r === 0 ? 1 : r === 1 ? 2 : 0; S.lint[i] = 0; S.mold[i] = 0; }
      UI.stopHint(); UI.done(); UI.stopHint();
      const cv = document.querySelector('#cv'), g = cv.getContext('2d'), c = window.__pipswap.cell(), d = cv.width / cv.getBoundingClientRect().width;
      const fill = window.PSArt.KINDS.map((K) => [1, 3, 5].map((j) => parseInt(K.c.substr(j, 2), 16)));
      // pixels of the button's own fill colour in square i
      const count = (i) => {
        const k = S.p[i], x = Math.round((c.ox + (i & 7) * c.cell) * d), y = Math.round((c.oy + (i >> 3) * c.cell) * d), n = Math.round(c.cell * d);
        const a = g.getImageData(x, y, n, n).data; let m = 0;
        for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - fill[k][0]) < 14 && Math.abs(a[j + 1] - fill[k][1]) < 14 && Math.abs(a[j + 2] - fill[k][2]) < 14) m++;
        return m;
      };
      return [0, 1, 2, 3, 4, 5].map((k) => [count(k), count(8 + k), count(16 + k)]);
    });
    check(px.every(([one, two, off]) => off > 0 && one < off * 0.95 && two < off * 0.95), W + ': every colour draws smaller on 1 and 2 layers of felt: ' + JSON.stringify(px));
    const c = await page.evaluate(() => window.__pipswap.cell()), b = await page.evaluate(() => { const r = document.querySelector('#cv').getBoundingClientRect(); return [r.left, r.top]; });
    await page.mouse.click(b[0] + c.ox + c.cell + 2, b[1] + c.oy + 2);
    check(await page.evaluate(() => window.PipSwapUI.sel) === 1, W + ': a tap in the felt ring (2 px in) still picks that square');
    await cx.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\ne2e-pipswap: ${failures} check(s) failed` : '\ne2e-pipswap: all checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
