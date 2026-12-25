// Browser test for Bug Path. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-bugpath.js [outDir] [shotsDir]
// Categories card, the map list (locked maps), tap-build-upgrade-sell (full gold for a fresh tower), Start wave,
// pause (button, P, Esc, page hidden) stops time, 2x speed, the save between waves (reload in a wave),
// a map won opens the next, Exit + Continue row, 390 and 320 px (fits, 44 px taps, v1.120.0: the tower menus on
// the board, no page scroll), light only when the app theme is dark (like Pip Climb), reduced motion, offline, and no outside requests.
// v1.97.0: worlds and stars, the v1 -> v2 save migration, Crumbs, the tree, the loadout, next-wave chips, the toast on the board.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath');
const SHOTS = process.argv[3] || OUT;   // v1.120.0 the tower menu shots (design bug-path-2/tower-menu/build/)
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8675-8699').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/bugpath/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { context, page };
  }
  const ui = (page, f) => page.evaluate(f);
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v2')));
  const mode = (page) => page.evaluate(() => BugPath.ui.mode);
  // v1.116.0 the next-wave list covers no square where a road starts (a gate) or ends (a store)
  const clearOfEnds = async (page) => { await page.waitForTimeout(300); return page.evaluate(() => {
    const s = BugPath.ui.s, z = BugPath.ui.tile, b = document.getElementById('board').getBoundingClientRect(), q = document.getElementById('nwl').getBoundingClientRect();
    if (!q.width) return false;
    return s.paths.every((p) => [0, p.len].every((d) => {
      const e = BugPath.posAt(p, d), c = Math.max(0, Math.min(s.cols - 1, Math.floor(e[0]))), r = Math.max(0, Math.min(s.rows - 1, Math.floor(e[1])));
      const x = b.left + 2 + c * z, y = b.top + 2 + r * z;
      return !(x < q.right && q.left < x + z && y < q.bottom && q.top < y + z);
    }));
  }); };
  // Tap the centre of square (c, r) on the board.
  async function tap(page, c, r) {
    const b = await page.locator('#board').boundingBox(), t = await page.evaluate(() => BugPath.ui.tile);
    await page.mouse.click(b.x + 2 + (c + 0.5) * t, b.y + 2 + (r + 0.5) * t);
    await page.waitForTimeout(250);   // v1.120.0: a menu pops open in 0.16 s; measure it after
  }
  const time = (page) => page.evaluate(() => BugPath.ui.s.time);
  // v1.120.0 the build ring: tap the square, tap the tower's round button (it says what it does), tap it again
  // to build. The menu closes; build(page, c, r, k, true) taps the new tower after, so its popover opens.
  async function build(page, c, r, k, open) {
    await tap(page, c, r);
    await page.click('.tm-rb[data-k="' + k + '"]'); await page.click('.tm-rb[data-k="' + k + '"]');
    if (open) await tap(page, c, r);
  }
  // v1.103.0: a stage tap on Home; with a run saved Home asks 'Leave X?' first: Leave.
  // v1.123.0: the Garden brings 7 towers, so its stages open the loadout first: Start takes the picked 6 (keep: stay on it).
  // v1.169.0 the house map: a tap walks the kid to the spot, a tap on the kid's spot opens it (tap twice when it stood elsewhere).
  // v1.170.0 worlds + world maps: Home shows one world's map; showWorld opens the stage's world first (as a Worlds tap does).
  async function onMap(page, m) { await page.evaluate((m) => { if (BugPath.ui.mode === 'pick' && !document.querySelector('.wmap:not([hidden]) .mapb[data-map="' + m + '"]')) BugPathUI.showWorld(BugPath.worldOf(m).id); }, m); }
  async function stage(page, m, keep) {
    await onMap(page, m);
    await page.click('.mapb[data-map="' + m + '"]');
    if (await mode(page) === 'pick' && !(await page.isVisible('#leave'))) { await page.waitForFunction(() => !BugPathHouse.walking); await page.click('.mapb[data-map="' + m + '"]'); }
    if (await page.isVisible('#leave')) await page.click('#leave-go');
    if (!keep && await mode(page) === 'kit') await page.click('#go');
  }

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/bugpath/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Bug Path') && await card.locator('svg').count() > 0, 'Categories has a Bug Path card with its icon');
    await page.goto(GAME);
    await page.waitForSelector('#board', { state: 'attached' });

    // ---- the map list ----
    check(await mode(page) === 'pick' && await page.isVisible('#home') && await page.isHidden('#panel') && await page.isHidden('#board'), 'first visit: Home (its own page; no board)');
    check(await page.locator('.mapb').count() === 5 && await page.isEnabled('.mapb[data-map="1"]') &&
      await page.isDisabled('.mapb[data-map="2"]') && await page.isDisabled('.mapb[data-map="3"]'), 'map 1 open, maps 2 and 3 locked');
    check((await page.getAttribute('.mapb[data-map="2"]', 'aria-label')).includes('Spiral, locked'), 'a locked stage says so');
    check(await page.isHidden('#pause') && await page.isHidden('#start') && await page.isHidden('#lives') && await page.isHidden('#speed') && await page.isHidden('#howto'), 'Home: no HUD, Pause, Start, 2x or How to play (the ? holds it)');
    await stage(page, 1);
    check(await mode(page) === 'play' && await page.isHidden('#panel'), 'map 1 starts');
    check((await page.textContent('#lives')) === '20' && (await page.textContent('#gold')) === '180' && (await page.textContent('#wave')) === '0/12', 'HUD: 20 lives, 180 gold, wave 0/12 (review fix 10: Switchback has 12 waves)');
    check((await page.textContent('#next')).includes('Wave 1:'), 'the next wave is shown');

    // ---- tap, build, upgrade, sell ----
    await tap(page, 1, 1);
    check((await page.textContent('#toast')).includes('Bugs walk here') && await page.isHidden('#tmenu'), 'tap the path: Bugs walk here (on the board), no menu');
    await tap(page, 2, 2);
    check(await page.locator('.tm-rb').count() === 5 && await page.getAttribute('.tm-ring', 'role') === 'dialog', 'tap an empty square: a ring of 5 tower buttons (a dialog)');
    check(await page.getAttribute('.tm-rb[data-k="pin"]', 'aria-label') === 'Pin, 50 gold', 'ring buttons have aria labels');
    check(await ui(page, () => document.activeElement.dataset.k === 'pin'), 'the ring: focus on the first button');
    await page.click('.tm-rb[data-k="pin"]');
    check(await ui(page, () => BugPath.ui.s.towers.length) === 0 && (await page.textContent('.tm-cap')).includes('Pin') && (await page.textContent('.tm-cap')).includes('Tap it again to build') && await page.getAttribute('.tm-rb[data-k="pin"]', 'aria-pressed') === 'true', 'first tap: picked, the caption names it, nothing built');
    await page.click('.tm-rb[data-k="pin"]');
    check((await page.textContent('#gold')) === '130' && await ui(page, () => BugPath.ui.s.towers.length) === 1, 'second tap: Pin built, 130 gold');
    check(await page.isHidden('#tmenu') && (await page.textContent('#live')).includes('Pin built'), 'built: the ring closes, the news goes to aria-live');
    await tap(page, 2, 2);
    check(await page.isVisible('.tm-pop') && await page.getAttribute('.tm-pop', 'role') === 'dialog' && (await page.getAttribute('.tm-pop', 'aria-label')) === 'Pin, level 1 of 3', 'tap the tower: its popover (a dialog, Pin, level 1 of 3)');
    check(await page.isVisible('#up') && (await page.textContent('#sell')).includes('+50 gold, all back'), 'the new tower: upgrade and sell for all its gold');
    await page.click('#up');
    check((await page.textContent('#gold')) === '85' && await ui(page, () => BugPath.ui.s.towers[0].lvl) === 1, 'upgrade: Quick Pins, 85 gold');
    await page.click('#sell');
    check((await page.textContent('#gold')) === '180' && await ui(page, () => BugPath.ui.s.towers.length) === 0, 'sell between waves: all 95 back');
    await build(page, 2, 2, 'pin');
    await build(page, 2, 4, 'ink');
    check((await page.textContent('#gold')) === '40', 'Pin + Ink Pot: 40 gold');
    await tap(page, 4, 4);
    check(await ui(page, () => ['pin', 'stamp'].every((k) => document.querySelector('.tm-rb[data-k="' + k + '"]').classList.contains('poor'))) && (await page.getAttribute('.tm-rb[data-k="pin"]', 'aria-label')).includes('not enough gold'), 'buttons you cannot pay for are marked');
    await page.click('.tm-rb[data-k="pin"]'); await page.click('.tm-rb[data-k="pin"]');
    check(await ui(page, () => BugPath.ui.s.towers.length) === 2 && /Needs 10\s+more/.test(await page.textContent('.tm-cap')) && !!(await page.$('.tm-cap .si-coin')), 'too little gold: the caption says how much more, nothing built');
    await tap(page, 4, 4);
    check(await ui(page, () => BugPath.ui.sel === null), 'tap the same square again: cleared');
    let sv = await saved(page);
    check(sv.run && sv.run.towers.length === 2 && sv.run.wave === 0, 'saved between waves: 2 towers');

    // ---- start, pause, 2x ----
    await page.click('#start');
    check(await ui(page, () => BugPath.ui.s.running) && await page.isDisabled('#start') && (await page.textContent('#start-l')).includes('Wave 1 of '), 'Start wave 1: running, Start off, the button says Wave 1 of N');
    await page.waitForTimeout(500);
    check(await ui(page, () => BugPath.ui.s.bugs.length) > 0, 'bugs on the path');
    await page.click('#pause');
    check(await mode(page) === 'paused' && await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Paused', 'Pause: the paper cover');
    check(await page.getAttribute('#pause', 'aria-pressed') === 'true' && await page.getAttribute('#pause', 'aria-label') === 'Resume', 'pause button pressed, labelled Resume');
    let t0 = await time(page); await page.waitForTimeout(500);
    check(await time(page) === t0, 'paused: time stops');
    await page.keyboard.press('Escape');
    check(await mode(page) === 'play', 'Esc resumes');
    t0 = await time(page); await page.waitForTimeout(800); const d1 = await time(page) - t0;
    await page.click('#speed');
    check(await page.getAttribute('#speed', 'aria-pressed') === 'true' && (await page.textContent('#speed')) === '2x' && /Speed 2x\. Tap for 3x/.test(await page.getAttribute('#speed', 'aria-label')), '2x pressed, the button says 2x');
    t0 = await time(page); await page.waitForTimeout(800); const d2 = await time(page) - t0;
    check(d1 > 0.4 && d2 > d1 * 1.5, `2x runs about twice as fast (${d1.toFixed(2)} s, then ${d2.toFixed(2)} s)`);
    // Bug Path review fix 3: the same button (and key 2) goes on to 3x, then back to 1x; the choice is kept
    await page.keyboard.press('2');
    check(await ui(page, () => BugPath.ui.speed) === 3 && (await page.textContent('#speed')) === '3x' && await page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.settings')).speed) === 3, 'key 2: on to 3x, kept in the settings');
    t0 = await time(page); await page.waitForTimeout(800); const d3 = await time(page) - t0;
    check(d3 > d1 * 2.3, `3x runs about 3 times as fast (${d1.toFixed(2)} s, then ${d3.toFixed(2)} s)`);
    await page.click('#speed');
    check(await ui(page, () => BugPath.ui.speed) === 1 && (await page.textContent('#speed')) === '1x' && await page.getAttribute('#speed', 'aria-pressed') === 'false', 'the button: back to 1x');
    await page.keyboard.press('p');
    check(await mode(page) === 'paused', 'P pauses');
    await page.keyboard.press('p');
    // ---- reload in a wave: back to before it ----
    await page.reload();
    await page.waitForSelector('#board', { state: 'attached' });
    check(await mode(page) === 'pick' && await page.isVisible('#cont-go') && await ui(page, () => BugPath.ui.s.wave === 0 && !BugPath.ui.s.running && BugPath.ui.s.towers.length === 2), 'reload in a wave: Home with the Continue card, before wave 1, towers kept');
    check(await ui(page, () => BugPath.ui.s.towers.every((t) => t.fresh)), 'the towers are still fresh (wave 1 did not count)');
    await page.click('#cont-go');
    await page.keyboard.press('Space');
    check(await ui(page, () => BugPath.ui.s.running && BugPath.ui.s.wave === 1), 'Space starts the wave');
    await ui(page, () => BugPath.ui.step(4000));
    sv = await saved(page);
    check(await ui(page, () => !BugPath.ui.s.running) && sv.run.wave === 1 && sv.run.towers.every((t) => !t[5]), 'wave 1 held: saved at wave 1, towers no longer fresh');
    check(await ui(page, () => BugPath.ui.s.gold) >= 40 + 30, 'wave bonus paid');
    await tap(page, 2, 2);
    check((await page.textContent('#sell')).includes('+35 gold') && !(await page.textContent('#sell')).includes('all back'), 'after a wave: sell for 70%');

    // ---- hidden page pauses; Exit saves; Continue row ----
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    check(await mode(page) === 'paused', 'page hidden: paused');
    await page.evaluate(() => { delete document.visibilityState; });
    await page.click('#go');
    await page.click('a[data-exit]:visible');
    await page.waitForURL((u) => !u.pathname.includes('/games/'));
    await page.goto(BASE);
    await page.waitForSelector('#continue-wrap', { state: 'attached' });
    const cont = await page.locator('a.continue[href*="bugpath"]').first().textContent().catch(() => '');
    check(cont.includes('Bug Path') && cont.includes('Switchback') && cont.includes('Wave 2'), 'Continue row: Bug Path, Switchback, Wave 2 (' + cont.trim().replace(/\s+/g, ' ') + ')');

    // ---- a map won opens the next; best per map ----
    await page.goto(GAME);
    await page.waitForSelector('#board', { state: 'attached' });
    await page.click('#cont-go');
    await ui(page, () => { const s = BugPath.ui.s; s.wave = s.waves - 1; s.lives = 12; BugPath.ui.start(); s.queue = []; s.bugs = []; BugPath.ui.step(2); });
    check(await mode(page) === 'over' && (await page.textContent('#pn-title')) === 'Stage held' && (await page.textContent('#pn-text')).includes('Spiral is open'), 'win: Stage held, Spiral is open');
    sv = await saved(page);
    check(sv.run === null && sv.best[1].won && sv.best[1].lives === 12, 'saved: best for map 1, 12 lives, no run');
    check(await ui(page, () => (JSON.parse(localStorage.getItem('og.stats.v1')).games.bugpath || {}).won) === 1, 'Stats: one map held');
    await page.screenshot({ path: path.join(OUT, 'win-390.png') });
    await page.click('#again');
    check(await page.isEnabled('.mapb[data-map="2"]') && await page.isDisabled('.mapb[data-map="3"]') && (await page.getAttribute('.mapb[data-map="1"]', 'aria-label')).includes('won'), 'maps: Spiral open, Two Gates locked, Switchback marked won');
    await stage(page, 2);
    check(await ui(page, () => BugPath.ui.s.map) === 2, 'Spiral starts');
    await ui(page, () => { const s = BugPath.ui.s; BugPath.ui.start(); s.lives = 0; BugPath.ui.step(1); });
    check(await mode(page) === 'over' && (await page.textContent('#pn-title')) === 'The bugs got in', 'a loss: The bugs got in');
    await context.close();

    // ---- 390 and 320 (light only, like Pip Climb): fits, tap sizes, no sheet ----
    for (const W of [390, 320]) {
      const th = 'light';
      const { context: c3, page: p3 } = await newPage(W);
      await p3.goto(GAME);
      await p3.waitForSelector('#board', { state: 'attached' });
      await stage(p3, 1);
      const box = await p3.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect();
        return { board: r('board').bottom, ctl: r('ctl').bottom, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, tile: BugPath.ui.tile };
      });
      check(box.sw <= box.cw, `${W} ${th}: no sideways scroll`);
      check(box.board <= box.ih && box.ctl <= box.ih, `${W} ${th}: the board and Start fit the first screen (board ${Math.round(box.board)}, start ${Math.round(box.ctl)}, ${box.ih})`);
      check(box.tile >= 40, `${W} ${th}: squares at least 40 px (${box.tile})`);
      await tap(p3, 2, 8);
      const small = await p3.evaluate(() => [...document.querySelectorAll('.bar .btn, #start, #speed, .tm-rb')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => b.id || b.className));
      check(small.length === 0, `${W} ${th}: every button at least 44 px` + (small.length ? ': ' + small.join(', ') : ''));
      check(await p3.evaluate(() => document.documentElement.scrollHeight <= innerHeight && !document.getElementById('sheet')), `${W} ${th}: no bottom sheet, the page does not scroll (with the ring open)`);
      await p3.screenshot({ path: path.join(OUT, `build-${W}-${th}.png`) });
      await c3.close();
    }

    // ---- light only: the app theme Dark (and a dark phone) still shows the light page ----
    {
      const { context: c5, page: p5 } = await newPage(390, { colorScheme: 'dark' });
      await p5.addInitScript(() => { try { localStorage.setItem('og.theme.v1', 'dark'); } catch (e) { /* blocked */ } });
      await p5.goto(GAME);
      await p5.waitForSelector('#board', { state: 'attached' });
      const lt = await p5.evaluate(() => ({ th: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor,
        metas: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content), px: (() => { const t = BugPath.ui.tile * 2; return Array.from(document.getElementById('board').getContext('2d').getImageData(Math.round(3.5 * t), Math.round(1.2 * t), 1, 1).data).slice(0, 3); })() }));
      check(lt.th === 'light' && lt.bg === 'rgb(235, 235, 232)' && lt.metas.every((m) => m === '#ebebe8') && lt.px.every((v) => v > 180),
        `app theme Dark: Bug Path stays light (theme ${lt.th}, bg ${lt.bg}, metas ${lt.metas.join(' ')}, board ${lt.px.join(',')})`);
      await c5.close();
    }

    // ---- the Desk background (v1.96.0): cached once per map and size, wood at the corner, paper on a
    // free square, the road edge >= 3:1 against the paper; and effects: a Stamp hit shakes the board ----
    {
      const { context: c6, page: p6 } = await newPage(390);
      await p6.goto(GAME);
      await p6.waitForSelector('#board', { state: 'attached' });
      await stage(p6, 1);
      const bg = await p6.evaluate(() => {
        const U = BugPath.ui, n0 = U.fx.bgDraws; for (let i = 0; i < 30; i++) U.draw();
        const g = document.getElementById('board').getContext('2d'), t = U.tile * 2;
        const px = (x, y) => Array.from(g.getImageData(Math.round(x * t), Math.round(y * t), 1, 1).data).slice(0, 3);
        const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
        const paper = px(3.5, 1.2), edge = [0x4e, 0x4a, 0x40], a = lum(paper), b = lum(edge);
        return { same: U.fx.bgDraws === n0, wood: px(0.03, 0.03), paper, edgeRatio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), road: px(1.5, 1.2) };
      });
      check(bg.same, 'background: 30 draws paint the cached image (no new background)');
      check(bg.wood[0] > bg.wood[1] && bg.wood[1] > bg.wood[2] && bg.wood[0] > 170 && bg.wood[2] < 150, 'background: wood at the corner (' + bg.wood.join(',') + ')');
      check(bg.paper.every((v) => v > 235), 'background: paper on a free square (' + bg.paper.join(',') + ')');
      check(bg.road[0] < bg.paper[0] - 15, 'background: the road is darker than the paper (' + bg.road.join(',') + ')');
      check(bg.edgeRatio >= 3, 'background: road edge vs paper ' + bg.edgeRatio.toFixed(2) + ':1 (>= 3)');
      const nb = await p6.evaluate(() => BugPath.ui.fx.bgDraws);
      await p6.setViewportSize({ width: 320, height: 568 });
      await p6.waitForTimeout(200);
      check(await p6.evaluate(() => BugPath.ui.fx.bgDraws) === nb + 1, 'background: painted again once on resize');
      const sh = await p6.evaluate(() => {
        const U = BugPath.ui, s = U.s; s.gold = 999; BugPath.build(s, 'stamp', 2, 2); U.start();
        let maxS = 0; for (let i = 0; i < 200 && s.running; i++) { U.step(1); U.tick(1 / 60); maxS = Math.max(maxS, Math.abs(U.fx.shake[0]) + Math.abs(U.fx.shake[1])); }
        return { shakes: U.fx.shakes, maxS };
      });
      check(sh.shakes > 0 && sh.maxS > 0 && sh.maxS <= 6, `motion on: Stamp hits shake the board (${sh.shakes} shakes, max ${sh.maxS.toFixed(2)} px)`);
      await c6.close();
    }

    // ---- v1.97.0: worlds, stars from an old v1 best, save v2 migration, Crumbs, tree, loadout, next-wave chips, toast ----
    {
      const { context: c7, page: p7 } = await newPage(390);
      await p7.addInitScript(() => {
        if (!localStorage.getItem('og.bugpath.v2') && !sessionStorage.getItem('seeded')) {
          sessionStorage.setItem('seeded', '1');
          localStorage.setItem('og.bugpath.v1', JSON.stringify({ v: 1, best: { 1: { won: true, wave: 20, lives: 20 }, 2: { won: true, wave: 20, lives: 12 }, 3: { won: true, wave: 20, lives: 4 } }, run: null }));
        }
      });
      await p7.goto(GAME);
      await p7.waitForSelector('.world', { state: 'attached' });
      const mig = await p7.evaluate(() => ({ v2: JSON.parse(localStorage.getItem('og.bugpath.v2')), v1: JSON.parse(localStorage.getItem('og.bugpath.v1')) }));
      check(mig.v2 && mig.v2.v === 2 && mig.v2.best[1].lives === 20 && mig.v2.best[3].won && mig.v2.crumbs === 30 && mig.v2.starBack === 1 && mig.v1 && mig.v1.v === 1,
        'migration: v1 read and written on as og.bugpath.v2 (best kept; v1.123.0: its 6 stars pay 30 crumbs once), v1 left as it was');
      const stars = await p7.evaluate(() => [1, 2, 3, 4, 5].map((m) => document.querySelectorAll('.mapb[data-map="' + m + '"] .stars i.on').length));
      check(stars.join(',') === '3,2,1,0,0', 'stars from the old best: 3 (20 lives), 2 (12), 1 (4) (' + stars.join(',') + ')');
      check((await p7.getAttribute('.world', 'aria-label')).includes('6 of 15 stars') && await p7.evaluate(() => document.querySelector('.world .hv').dataset.to === '6'), 'The Desk shows 6/15 stars');
      check(await p7.isEnabled('.mapb[data-map="4"]') && await p7.isDisabled('.mapb[data-map="5"]'), 'stage 4 Margin open (map 3 won), stage 5 locked');
      const lock = await p7.evaluate(() => [...document.querySelectorAll('.world.locked:not(.soon)')].map((w) => w.textContent + '|' + w.getAttribute('aria-label')));
      check(lock.length === 5 && lock.every((x) => x.includes('locked')) && /10 Desk stars to open.*6\/10/.test(lock[0]) && /10 Garden stars to open.*0\/10/.test(lock[1]) && /10 Kitchen stars to open.*0\/10/.test(lock[2]) && /10 Attic stars to open.*0\/10/.test(lock[3]) && /10 Garage stars to open.*0\/10/.test(lock[4]) && (await p7.locator('.world.locked .mapb').count()) === 0,
        'world lock (6 stars): Garden, Kitchen, Attic, Garage and Roof Locked, each names the world before it + progress (10 Desk stars to open · 6/10), no stages');
      await p7.click('#libb');
      const lt = await p7.evaluate(() => [...document.querySelectorAll('#lib .ti.lock')].map((e) => e.textContent + '|' + e.getAttribute('aria-label')));
      check(lt.length > 0 && lt.some((t) => t.includes('The Garden') && t.includes('10 Desk stars to open · 6/10')) && lt.some((t) => t.includes('10 Kitchen stars to open · 0/10')), 'Library locked tiles: the same unlock text (' + (lt[0] || '') + ')');
      await p7.click('#lib-back');
      // a lost run pays Crumbs
      await stage(p7, 1);
      await p7.evaluate(() => { const U = BugPath.ui, s = U.s; s.wave = 6; s.lives = 1; U.start(); for (let i = 0; i < 4000 && !s.over; i++) U.step(1); });
      const lost = await p7.evaluate(() => ({ mode: BugPath.ui.mode, crumbs: BugPath.ui.save.crumbs, text: document.getElementById('pn-text').textContent, saved: JSON.parse(localStorage.getItem('og.bugpath.v2')).crumbs }));
      check(lost.mode === 'over' && lost.crumbs === 36 && lost.saved === 36 && lost.text.includes('+6 crumbs'), `crumbs after a lost run: lost in wave 7, 6 held = 6 crumbs (30 + 6) (${lost.crumbs}, '${lost.text}')`);
      // tree: buy, swap, respec
      await p7.click('#again');
      await p7.evaluate(() => { BugPath.ui.save.crumbs = 40; BugPath.ui.setMode('pick'); });
      check((await p7.textContent('#treeb')).includes('40 crumbs'), 'Tower tree button shows the crumbs');
      await p7.click('#treeb');
      check(await p7.isDisabled('.side[data-row="1"][data-side="a"]'), 'tree: row 2 waits for row 1');
      await p7.click('.side[data-row="0"][data-side="a"]');
      let tv = await p7.evaluate(() => ({ c: BugPath.ui.save.crumbs, t: BugPath.ui.save.tree, st: JSON.parse(localStorage.getItem('og.bugpath.v2')).tree }));
      check(tv.c === 30 && tv.t['common:0'] === 'a' && tv.st['common:0'] === 'a', 'tree: buy row 1 (Start gold) for 10, saved');
      await p7.click('.side[data-row="0"][data-side="b"]');
      tv = await p7.evaluate(() => ({ c: BugPath.ui.save.crumbs, t: BugPath.ui.save.tree }));
      check(tv.c === 30 && tv.t['common:0'] === 'b' && await p7.getAttribute('.side[data-row="0"][data-side="b"]', 'aria-pressed') === 'true', 'tree: swap sides free');
      await p7.click('.side[data-row="1"][data-side="a"]');
      await p7.click('.ttab[data-br="pin"]');
      await p7.click('.side[data-row="0"][data-side="a"]');
      check(await p7.evaluate(() => BugPath.ui.save.crumbs) === 0, 'tree: rows 10 + 20 + 10 spent');
      await p7.click('#respec');
      check(await p7.evaluate(() => BugPath.treeSpent(BugPath.ui.save.tree)) === 40 && (await p7.textContent('#respec')).includes('Tap again: +28') && !!(await p7.$('#respec .si-crumb')), 'respec: the first tap asks (28 back)');
      await p7.click('#respec');
      tv = await p7.evaluate(() => ({ c: BugPath.ui.save.crumbs, t: BugPath.ui.save.tree }));
      check(tv.c === 28 && Object.keys(tv.t).length === 0, 'respec: 70% back, tree cleared');
      await p7.screenshot({ path: path.join(OUT, 'tree-390.png') });
      // a run starts with the tree: Start gold +80 (review fix 11; was +10)
      await p7.evaluate(() => { BugPath.buyRow(BugPath.ui.save, 'common', 0, 'a'); BugPath.ui.setMode('pick'); });
      await stage(p7, 2);
      check(await p7.evaluate(() => BugPath.ui.s.gold === 260 && BugPath.ui.s.tree['common:0'] === 'a'), 'a run starts with the tree (260 gold)');
      // v1.116.0 the next-wave list on the board (no chips): a row a kind with its count, Elites and Leaders (as
      // tierPlan), the boss last with a crown, a wing on flyers; on all 30 stages (waves 1, 3, 7, 8, 9, last)
      const listOk = await p7.evaluate(() => {
        const U = BugPath.ui, BP = BugPath, bad = [];
        for (const m of BP.MAP_IDS) {
          for (const w of [1, 3, 7, 8, 9, BP.MAPS[m].waves.length]) {
            U.s.map = m; U.s.wave = w - 1; U.s.waves = BP.MAPS[m].waves.length; U.pick(5, 5); U.pick(5, 5);
            const want = {}, G = BP.MAPS[m].waves[w - 1]; G.forEach((g, i) => { want[g[0]] = (want[g[0]] || 0) + g[1]; if (!BP.BUGS[g[0]].boss && G[i + 1] && BP.BUGS[G[i + 1][0]].boss) BP.ridesOf(m).forEach((k) => { want[k] = (want[k] || 0) + BP.RIDE_N; }); });   // v1.149.0 + the trouble bugs with a boss
            const rows = [...document.querySelectorAll('#nwl .nw-row')], got = {};
            rows.forEach((r) => { got[r.dataset.k] = (got[r.dataset.k] || 0) + +r.dataset.n; });   // v1.126.0 a kind may have a hidden row too
            const tp = U.s.tiers && w >= U.s.tiers.from ? BP.tierPlan(m, w) : [0, 0], e = rows.reduce((a, r) => a + +r.dataset.e, 0), l = rows.reduce((a, r) => a + +r.dataset.l, 0);
            const ord = Object.keys(got), bossAt = ord.map((k) => !!BP.BUGS[k].boss), lastPlain = bossAt.lastIndexOf(false), firstBoss = bossAt.indexOf(true);
            const marks = rows.every((r) => !!r.querySelector('.nw-cr') === !!BP.BUGS[r.dataset.k].boss && !!r.querySelector('.wg') === !!BP.BUGS[r.dataset.k].fly && !!r.querySelector('canvas'));
            const tierMarks = rows.every((r) => !!r.querySelector('.nw-t.e') === +r.dataset.e > 0 && !!r.querySelector('.nw-t.l') === +r.dataset.l > 0 && (r.textContent.match(/\d+x/) || [''])[0] === r.dataset.n + 'x');
            const total = +document.querySelector('#nwl .nw-hd b').textContent;
            if (JSON.stringify(got) !== JSON.stringify(Object.fromEntries(Object.keys(want).sort((a, b) => !!BP.BUGS[a].boss - !!BP.BUGS[b].boss).map((k) => [k, want[k]]))) || e !== tp[0] || l !== tp[1] || (firstBoss >= 0 && firstBoss < lastPlain) || !marks || !tierMarks ||
              total !== Object.values(want).reduce((a, b) => a + b, 0)) bad.push(m + ':' + w + ' ' + JSON.stringify(got) + ' e' + e + '/' + tp[0] + ' l' + l + '/' + tp[1] + ' marks ' + marks + tierMarks + ' n ' + total);
          }
        }
        return bad;
      });
      check(listOk.length === 0, 'next-wave list matches the wave list on all 30 stages: kinds, counts, Elites, Leaders, boss last with a crown, wings on flyers' + (listOk.length ? ': ' + listOk.slice(0, 4).join(' | ') : ''));
      check(await p7.evaluate(() => !document.getElementById('wchips') && !document.querySelector('.wc')), 'no next-wave chips beside Start');
      const boss = await p7.evaluate(() => { const U = BugPath.ui; U.s.map = 1; U.s.wave = 11; U.s.waves = 12; U.pick(5, 5);   /* review fix 10: Switchback's boss is wave 12 */ U.pick(5, 5); const L = document.getElementById('nwl'), b = L.querySelector('.nw-row:last-child'); return { say: L.getAttribute('aria-label'), row: b && b.getAttribute('aria-label'), sheet: document.getElementById('tmenu').textContent }; });
      check(boss.row === 'Boss: 1 Queen Ant' && boss.say.startsWith('Next wave 12: ') && boss.say.includes('10 Ants'), 'wave 12: the boss row last, named for screen readers (' + boss.say + ')');
      check(!/Queen Ant/.test(boss.sheet), 'no chip tip sentence under the board');
      const fly = await p7.evaluate(() => { const U = BugPath.ui; U.s.map = 1; U.s.wave = 5; U.pick(5, 5); U.pick(5, 5); const r = document.querySelector('#nwl .nw-row[data-k="moth"]'); return r && r.getAttribute('aria-label'); });
      check(/Moths, flying$/.test(fly || ''), 'a flyer row says flying (' + fly + ')');
      // taps pass through the list to the board; the hide button takes a 44 px tap
      await p7.waitForTimeout(300);
      const through = await p7.evaluate(() => {
        const L = document.getElementById('nwl'), r = L.querySelector('.nw-row').getBoundingClientRect(), x = L.querySelector('.nw-x .bx').getBoundingClientRect(), w44 = L.querySelector('.nw-x').getBoundingClientRect(), cs = getComputedStyle(L);
        const at = (px, py) => document.elementFromPoint(px, py);
        return { row: at(r.left + r.width / 2, r.top + r.height / 2).id, btn: x.width === 24 && w44.width === 44 && w44.height === 44 && [at(x.left - 9, x.top - 9), at(x.right + 9, x.bottom + 9)].every((e) => e && e.closest('.nw-x')), op: +cs.opacity, bg: cs.backgroundColor };
      });
      check(through.row === 'board', 'a tap on the list lands on the board (' + through.row + ')');
      check(through.btn, 'the hide button: a 24 px box, a 44 px tap');
      check(through.op === 1 && /0\.7\)$/.test(through.bg), 'build time: the whole list, 70% see-through (' + through.bg + ')');
      await p7.click('#nwl .nw-x');
      const hid = await p7.evaluate(() => { const L = document.getElementById('nwl'); return { min: L.classList.contains('min'), rows: [...L.querySelectorAll('.nw-row')].filter((r) => r.offsetHeight).length, ex: L.querySelector('.nw-x').getAttribute('aria-expanded') }; });
      check(hid.min && hid.rows === 0 && hid.ex === 'false', 'the hide button folds the list to its header');
      await p7.click('#nwl .nw-x');
      check(await p7.evaluate(() => document.querySelectorAll('#nwl .nw-row').length > 0 && !document.getElementById('nwl').classList.contains('min')), 'a second tap shows it again');
      // during the wave: 55%, rows count down and drop off; after the last bug comes in, no list
      const run = await p7.evaluate(async () => {
        const U = BugPath.ui; U.s.map = 1; U.s.wave = 0; U.s.waves = 20; U.pick(5, 5); U.pick(5, 5);
        const n0 = +document.querySelector('#nwl .nw-hd b').textContent; U.start(); U.step(1);
        const L = document.getElementById('nwl'), live = L.classList.contains('live'), c1 = +L.querySelector('.nw-row').dataset.n;
        U.step(60); const c2 = L.querySelector('.nw-row') ? +L.querySelector('.nw-row').dataset.n : 0, say = L.getAttribute('aria-label');
        await new Promise((r) => setTimeout(r, 400)); const op = +getComputedStyle(L).opacity;
        let guard = 0; while (U.s.queue.length && guard++ < 2000) U.step(5);
        return { n0, live, c1, c2, say, op, gone: L.hidden || !L.querySelector('.nw-row') };
      });
      check(run.live && Math.abs(run.op - 0.55) < 0.02, 'wave on: the list fades to 55% (' + run.op + ')');
      check(run.c2 < run.c1 && run.c1 <= run.n0 && /still to come/.test(run.say), 'rows count down what is still to come (' + run.n0 + ' > ' + run.c1 + ' > ' + run.c2 + ')');
      check(run.gone, 'the list goes once every bug has come in');
      // loadout: with 7 towers you pick 6 before a stage (2 test towers added on the page only)
      await p7.evaluate(() => {
        const BP = BugPath;
        BP.TOWER_WORLD.tack = 1; BP.TOWER_WORLD.mirror = 1;   // 7 towers owned on the Desk (page only)
        BugPath.ui.setMode('pick');
      });
      await stage(p7, 1, true);
      check(await mode(p7) === 'kit' && (await p7.locator('.kitb').count()) === 7, 'loadout: 7 towers owned: the pick screen shows before the stage');
      await p7.evaluate(() => { const b = [...document.querySelectorAll('.kitb')]; b.forEach((x) => { if (x.getAttribute('aria-pressed') === 'true') x.click(); }); });
      for (const k of ['ink', 'glue', 'lamp', 'stamp', 'tack', 'mirror', 'pin']) await p7.click(`.kitb[data-k="${k}"]`);
      check(await p7.evaluate(() => document.querySelectorAll('.kitb[aria-pressed="true"]').length) === 6, 'loadout: 6 at most');
      await p7.click('#go');
      const kit = await p7.evaluate(() => ({ mode: BugPath.ui.mode, kit: BugPath.ui.s.kit, pin: !!BugPath.build(BugPath.ui.s, 'pin', 2, 2) }));
      check(kit.mode === 'play' && kit.kit.join() === 'ink,glue,lamp,stamp,tack,mirror' && !kit.pin, 'loadout: the stage takes the 6 picked; the Pin stays home (' + kit.kit.join() + ')');
      await c7.close();
    }
    // ---- v1.98.0 World 2 The Garden: unlock at 10 stars, 9 x 13 at 320, puddles, Hopper, Leafcutter, Sprinkler ----
    for (const W of [390, 320]) {
      const { context: c9, page: p9 } = await newPage(W);
      await p9.addInitScript(() => {
        if (sessionStorage.getItem('seeded9')) return;
        sessionStorage.setItem('seeded9', '1');
        // 9 stars on the Desk: 3 + 3 + 1 + 1 + 1
        const best = { 1: { won: true, wave: 20, lives: 20 }, 2: { won: true, wave: 20, lives: 20 }, 3: { won: true, wave: 20, lives: 5 }, 4: { won: true, wave: 12, lives: 5 }, 5: { won: true, wave: 20, lives: 5 } };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null }));
      });
      await p9.goto(GAME);
      await p9.waitForSelector('.world', { state: 'attached' });
      const g9 = await p9.evaluate(() => { const w = document.querySelectorAll('.world')[1]; return { locked: w.classList.contains('locked'), text: w.textContent, label: w.getAttribute('aria-label'), chips: document.querySelectorAll('.wmap[data-w="' + w.dataset.w + '"] .mapb').length }; });
      check(g9.locked && /locked/.test(g9.label) && /10 Desk stars to open.*9\/10/.test(g9.text) && g9.chips === 0, `${W}: 9 stars: the Garden is locked (10 Desk stars to open · 9/10)`);
      await p9.evaluate(() => { BugPath.ui.save.best[5].lives = 10; BugPath.ui.setMode('pick', { noFocus: true }); });
      const g10 = await p9.evaluate(() => { const w = document.querySelectorAll('.world')[1]; return { locked: w.classList.contains('locked'), open6: !!document.querySelector('.mapb[data-map="6"]:not([disabled])'), shut7: !!document.querySelector('.mapb[data-map="7"][disabled]') }; });
      check(!g10.locked && g10.open6 && g10.shut7, `${W}: 10 stars: the Garden opens, stage 1 (Lawn) open, stage 2 locked`);
      if (W === 390) await p9.screenshot({ path: path.join(OUT, 'worlds-garden-390.png') });
      await stage(p9, 6);
      const grid = await p9.evaluate(() => ({ cols: BugPath.ui.s.cols, rows: BugPath.ui.s.rows, tile: BugPath.ui.tile, bw: document.getElementById('board').getBoundingClientRect().width, vw: innerWidth }));
      check(grid.cols === 9 && grid.rows === 13 && grid.tile >= 33 && grid.bw <= grid.vw, `${W}: the Garden board is 9 x 13, ${grid.tile} px squares (33 at least), fits ${grid.vw} wide`);
      // every corner square takes its own tap
      const corners = [];
      for (const [c, r] of [[0, 0], [8, 0], [0, 12], [8, 12], [4, 7]]) {
        await tap(p9, c, r);
        corners.push(await p9.evaluate(([c, r]) => { const s = BugPath.ui.sel, S = BugPath.ui.s; return S.pathTiles[c + ',' + r] ? !s && /Bugs walk here|puddle/.test(document.getElementById('toast').textContent) : !!s && s.r === r && (s.c === undefined || s.c === c); }, [c, r]));
        await p9.evaluate(() => { document.getElementById('toast').textContent = ''; });
        await tap(p9, c, r);
      }
      check(corners.every(Boolean), `${W}: taps land on the right 9 x 13 square (corners and middle)`);
      // a puddle (v1.124.0): a water ring, the Sprinkler and the Bottle Cap only
      const pond = await p9.evaluate(() => { const s = BugPath.ui.s; return BugPath.MAPS[6].water.find((q) => !s.pathTiles[q[0] + ',' + q[1]]); });
      await tap(p9, pond[0], pond[1]);
      const pr = await p9.evaluate(() => [...document.querySelectorAll('#tmenu .tm-rb')].map((b) => b.dataset.k || b.dataset.base).join());
      check(pr === 'sprinkler,cap', `${W}: a puddle square: a ring of the water towers and the Bottle Cap (${pr})`);
      await p9.keyboard.press('Escape');
      // the build ring: 6 towers, 48 px round buttons, all on the board
      const sq0 = await p9.evaluate(() => { const s = BugPath.ui.s; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BugPath.canBuild(s, c, r, null, 'pin')) return [c, r]; });
      await tap(p9, sq0[0], sq0[1]);
      const picks = await p9.evaluate(() => { const b = document.getElementById('board').getBoundingClientRect(); return [...document.querySelectorAll('.tm-rb')].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.k, Math.round(r.width), Math.round(r.height), r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom]; }); });
      check(picks.length === 7 && picks.filter((p) => p[0]).length === 6 && picks.some((p) => p[0] === 'sprinkler') && picks.every((p) => p[1] >= 47 && p[2] >= 47 && p[3]), `${W}: a ring of 6 towers with the Sprinkler and the Base button (v1.128.0), 48 px each, on the board (${picks.map((p) => p[1]).join(',')})`);
      // v1.139.0 support cost cuts in the build ring: Sprinkler 55 (was 70), Glue 45 (was 60) when in the kit
      const rc = await p9.evaluate(() => [...document.querySelectorAll('.tm-rb[data-k]')].map((b) => [b.dataset.k, b.getAttribute('aria-label'), b.textContent]));
      const spr = rc.find((x) => x[0] === 'sprinkler'), gl = rc.find((x) => x[0] === 'glue');
      check(spr && spr[1] === 'Sprinkler, 55 gold' && /55/.test(spr[2]) && (!gl || (gl[1] === 'Glue, 45 gold' && /45/.test(gl[2]))), `${W}: the build ring shows the cut costs (Sprinkler 55${gl ? ', Glue 45' : ''}): ${rc.map((x) => x[1]).join(' | ')}`);
      await tap(p9, sq0[0], sq0[1]);
      // v1.116.0 a busy next-wave list (Mole Hill wave 20: 4 kinds and the boss) fits inside the board; Start on one line
      const row = await p9.evaluate(async () => {
        const U = BugPath.ui, s = U.s, m0 = s.map, w0 = s.wave; s.map = 10; s.wave = 19; s.waves = 20; U.pick(0, 0); U.pick(0, 0); await new Promise((r) => setTimeout(r, 300));
        const L = document.getElementById('nwl'), b = document.getElementById('board').getBoundingClientRect(), q = L.getBoundingClientRect(), st = document.getElementById('start');
        const r = { n: L.querySelectorAll('.nw-row').length, inside: q.left >= b.left && q.right <= b.right && q.top >= b.top && q.bottom <= b.bottom, clip: Math.max(0, ...[...L.querySelectorAll('.nw-row > *')].map((e) => e.getBoundingClientRect().right - q.right)), wrap: st.getBoundingClientRect().height > 60 };
        s.map = m0; s.wave = w0; s.waves = 12; U.pick(0, 0); U.pick(0, 0); return r;
      });
      check(row.n >= 3 && row.inside && row.clip <= 1 && !row.wrap, `${W}: a ${row.n}-row next-wave list fits inside the board, nothing cut off (${row.clip} px over), Start on one line`);
      if (W === 390) {
        // Hopper skips glue, Leafcutter blocks 2 hits, Sprinkler pushes back (in the page, on the real engine)
        const mech = await p9.evaluate(() => {
          const BP = BugPath, s = BugPath.ui.s; s.gold = 9999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; s.bugs.length = 0;
          const mk = (t, d) => { const B = BP.BUGS[t], b = { id: 900 + d * 10, t, hp: B.hp, max: B.hp, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; if (B.hop) b.hopT = B.hop; if (B.leaf) b.leaf = B.leaf; b.pos = BP.posAt(s.paths[0], d); s.bugs.push(b); return b; };
          const g = BP.build(s, 'glue', 2, 0); const h = mk('hopper', 1); g.cd = 0; BP.step(s, 0.05);   // v1.125.0 Lawn: the road runs down column 1
          const glued = h.slowT > 0; h.hopT = 0.04; const d0 = h.d; BP.step(s, 0.05);
          const hop = { glued, jumped: h.d - d0 > 1.9, free: h.slowT === 0 };
          BP.sell(s, g); s.bugs.length = 0;
          const st = BP.build(s, 'stamp', 2, 0), L = mk('leaf', 1); const out = [];
          for (let i = 0; i < 3; i++) { st.cd = 0; L.d = 1; L.pos = BP.posAt(s.paths[0], 1); BP.step(s, 0.05); out.push([L.leaf, +L.hp.toFixed(1)]); }
          BP.sell(s, st); s.bugs.length = 0;
          const sp = BP.build(s, 'sprinkler', 2, 3), A = mk('ant', 4); sp.cd = 0; const a0 = A.d; BP.step(s, 0.05);
          return { hop, leaf: out, push: +(a0 + BP.BUGS.ant.sp * 0.05 - A.d).toFixed(3), hpA: A.hp };
        });
        check(mech.hop.glued && mech.hop.jumped && mech.hop.free, 'Hopper: glued, then a jump of 2 takes it out of the glue');
        check(mech.leaf[0][0] === 1 && mech.leaf[1][0] === 0 && mech.leaf[1][1] === 5 && mech.leaf.length === 3, 'Leafcutter: its first 2 hits do nothing (' + JSON.stringify(mech.leaf) + ')');
        check(mech.push === 0.5 && mech.hpA === 2, 'Sprinkler: pushes an Ant 0.5 back, no damage (' + mech.push + ')');
        // the next-wave list rows for the Garden bugs
        const gch = await p9.evaluate(() => { const U = BugPath.ui; U.s.running = false; U.s.bugs.length = 0; U.s.queue.length = 0; U.s.wave = 0; U.pick(0, 0); U.pick(0, 0); return [...document.querySelectorAll('#nwl .nw-row')].map((b) => b.dataset.k + ':' + b.getAttribute('aria-label')); });
        check(gch.some((t) => /^hopper:\d+ Hoppers?$/.test(t)), 'Lawn wave 1: a Hopper row (' + gch.join(' | ') + ')');
        const lch = await p9.evaluate(() => { const U = BugPath.ui; U.s.wave = 1; U.pick(0, 0); U.pick(0, 0); return [...document.querySelectorAll('#nwl .nw-row')].map((b) => b.dataset.k + ':' + b.getAttribute('aria-label')); });
        check(lch.some((t) => /^leaf:\d+ Leafcutters?$/.test(t)), 'Lawn wave 2: a Leafcutter row (' + lch.join(' | ') + ')');
      }
      // v1.139.0 a pack (Lawn wave 6): 2 rows with a red bracket, TOGETHER on the first, the tip in words, all on the board
      const pk = await p9.evaluate(() => {
        const U = BugPath.ui, BP = BugPath; U.s.wave = 5; U.pick(0, 0); U.pick(0, 0);
        const L = document.getElementById('nwl'); L.getAnimations({ subtree: true }).forEach((a) => a.finish());
        const rows = [...L.querySelectorAll('.nw-row')], pr = rows.filter((r) => r.classList.contains('pk'));
        const tag = L.querySelector('.nw-pk'), b = document.getElementById('board').getBoundingClientRect(), q = L.getBoundingClientRect(), tr = tag && tag.getBoundingClientRect();
        const G = BP.MAPS[6].waves[5];
        return { n: pr.length, top: pr[0] && pr[0].classList.contains('top'), end: pr.length && pr[pr.length - 1].classList.contains('end'), kinds: pr.map((r) => r.dataset.k), want: [G[0][0], G[1][0]],
          tag: tag && tag.textContent, tagIn: tag && pr[0].contains(tag) && tr.right <= q.right + 0.5, col: pr[0] && getComputedStyle(pr[0], '::before').borderLeftColor, label: pr[0] && pr[0].getAttribute('aria-label'),
          plain: rows.filter((r) => !r.classList.contains('pk')).length, inside: q.left >= b.left && q.right <= b.right && q.top >= b.top && q.bottom <= b.bottom,
          tip: document.getElementById('next').textContent };
      });
      check(pk.n === 2 && pk.top && pk.end && pk.kinds.join() === pk.want.join() && pk.tag === 'TOGETHER' && pk.tagIn && pk.col === 'rgb(179, 32, 30)' && /^Together, in one pack: /.test(pk.label) && pk.inside,
        `${W}: Lawn wave 6: a pack of 2 rows (${pk.kinds.join(', ')}), a red bracket, TOGETHER on the first row, in the list, the list on the board (${JSON.stringify(pk)})`);
      check(/come together, in one pack\./.test(pk.tip), `${W}: the wave tip says the pack in words: ${pk.tip}`);
      const pk0 = await p9.evaluate(() => { const U = BugPath.ui; U.s.wave = 4; U.pick(0, 0); U.pick(0, 0); return document.querySelectorAll('#nwl .nw-row.pk').length + ':' + /together/.test(document.getElementById('next').textContent); });
      check(pk0 === '0:false', `${W}: Lawn wave 5: no pack yet (${pk0})`);
      await p9.evaluate(() => { const U = BugPath.ui; U.s.wave = 5; U.pick(0, 0); U.pick(0, 0); });
      await p9.waitForTimeout(800);
      if (SHOTS) await p9.screenshot({ path: path.join(SHOTS, `pack-${W}.png`) });
      // v1.139.0 Mole Hill stays a Stamp stage: its dig boss wave has the tip (Hose Line's does not)
      const dig = await p9.evaluate(() => { const U = BugPath.ui, BP = BugPath, out = {};
        for (const m of [9, 10]) { const w = BP.MAPS[m].waves.findIndex((g) => g.some((x) => x[0] === 'mole')) + 1; U.s.map = m; U.s.wave = w - 1; U.s.waves = BP.MAPS[m].waves.length; U.pick(0, 0); U.pick(0, 0); out[m] = document.getElementById('next').textContent; }
        U.s.map = 6; U.s.waves = 12; U.s.wave = 5; U.pick(0, 0); U.pick(0, 0); return out; });
      check(dig[10].includes('Dig boss: Stamp hits it when it pops up.') && !dig[9].includes('Dig boss:'), `${W}: Mole Hill's dig boss wave tip: 'Dig boss: Stamp hits it when it pops up.' (${dig[10]})`);
      await p9.screenshot({ path: path.join(OUT, `garden-${W}.png`) });
      await c9.close();
    }

    // ---- v1.99.0 World 3 The Kitchen: the loadout pick of 6, quarter squares, the short cut, a quarter save ----
    for (const W of [390, 320]) {
      const { context: ck, page: pk } = await newPage(W);
      await pk.addInitScript(() => {
        if (sessionStorage.getItem('seededK')) return;
        sessionStorage.setItem('seededK', '1');
        const best = {};
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((m) => { best[m] = { won: true, wave: m === 4 || (m >= 6 && m <= 9) ? 12 : 20, lives: 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null }));
      });
      await pk.goto(GAME);
      await pk.waitForSelector('.world', { state: 'attached' });
      check(await pk.isEnabled('.mapb[data-map="11"]') && await pk.isDisabled('.mapb[data-map="12"]'), `${W}: 15 Garden stars: the Kitchen opens (Counter open)`);
      await stage(pk, 11, true);
      const kit0 = await pk.evaluate(() => ({ mode: BugPath.ui.mode, n: document.querySelectorAll('.kitb').length, on: document.querySelectorAll('.kitb[aria-pressed="true"]').length }));
      check(kit0.mode === 'kit' && kit0.n === 12 && kit0.on === 6, `${W}: 12 towers owned (v1.123.0: + the Slingshot; v1.128.0: + the Flytrap, the Sugar Cube; v1.146.0: + the Factory): the loadout pick shows, 6 picked (${kit0.n}, ${kit0.on})`);
      await pk.click('.kitb[data-k="stamp"]');
      check(await pk.evaluate(() => document.querySelectorAll('.kitb[aria-pressed="true"]').length) === 6, `${W}: a 7th pick is refused (still 6)`);
      // v1.101.0: the Tack and the Pepper Shaker must come: first, pinned, and a tap does not take them off
      const req = await pk.evaluate(() => [...document.querySelectorAll('.kitb')].slice(0, 2).map((b) => [b.dataset.k, b.classList.contains('req'), b.getAttribute('aria-pressed'), !!b.querySelector('.pinr')].join()));
      check(req.join('|') === 'tack,true,true,true|pepper,true,true,true', `${W}: required towers first with a pin (${req.join('|')})`);
      await pk.click('.kitb[data-k="tack"]', { force: true }); await pk.click('.kitb[data-k="pepper"]', { force: true });
      check(await pk.evaluate(() => ['tack', 'pepper'].every((k) => document.querySelector('.kitb[data-k="' + k + '"]').getAttribute('aria-pressed') === 'true')), `${W}: a tap does not take a required tower off`);
      check((await pk.textContent('#panel')).includes('2 must come'), `${W}: the loadout says 2 must come`);
      await pk.click('.kitb[data-k="glue"]'); await pk.click('.kitb[data-k="stamp"]');
      const small = await pk.evaluate(() => [...document.querySelectorAll('.kitb')].map((b) => b.getBoundingClientRect()).every((r) => r.height >= 44));
      check(small, `${W}: loadout buttons 44 px tall`);
      await pk.click('#go');
      const k1 = await pk.evaluate(() => ({ mode: BugPath.ui.mode, kit: BugPath.ui.s.kit.join() }));
      check(k1.mode === 'play' && k1.kit === 'tack,pepper,pin,ink,lamp,stamp', `${W}: the stage takes the 2 required + the 4 picked (${k1.kit})`);
      // v1.125.0: Counter is one straight lane (no short cut); the short cut checks play on Stove (13), same kit
      await pk.evaluate(() => { const U = BugPath.ui; [11, 12].forEach((m) => { U.save.best[m] = { won: true, wave: 12, lives: 20 }; }); U.begin(13, U.s.kit.slice()); });
      // a split square opens the quarter picker; the short cut quarters say no build
      const sq = await pk.evaluate(() => { const s = BugPath.ui.s, k = Object.keys(s.laneQ)[0].split(',').map(Number); return k; });
      await tap(pk, sq[0], sq[1]);
      const qs = await pk.evaluate(() => [...document.querySelectorAll('.quarter')].map((b) => { const r = b.getBoundingClientRect(); return [b.disabled, b.textContent, Math.round(r.width), Math.round(r.height)]; }));
      check(qs.length === 4 && qs.filter((q) => q[0]).length === 2 && qs.filter((q) => q[0]).every((q) => q[1].includes('no build')) && qs.every((q) => q[2] >= 44 && q[3] >= 44),
        `${W}: a split square: 4 quarters (${qs.map((q) => q[2]).join(',')} px), the 2 short cut quarters 'no build' and off`);
      check(await pk.evaluate(([c, r, q]) => BugPath.build(BugPath.ui.s, 'tack', c, r, q) === null, sq), `${W}: no building on a short cut quarter`);
      const fq = await pk.evaluate(() => [...document.querySelectorAll('.quarter:not([disabled])')][0].dataset.q);
      await pk.click(`.quarter[data-q="${fq}"]`);
      const cards = await pk.evaluate(() => [...document.querySelectorAll('.tm-rb')].map((b) => b.dataset.k).join());
      check(cards === 'tack,pin', `${W}: a free quarter: a ring of the small towers only (${cards})`);
      await pk.click('.tm-rb[data-k="tack"]'); await pk.click('.tm-rb[data-k="tack"]');
      const built = await pk.evaluate(([c, r]) => { const t = BugPath.ui.s.towers.find((x) => x.c === c && x.r === r); return t && [t.k, t.q]; }, sq);
      check(built && built[0] === 'tack' && built[1] === +fq, `${W}: a Tack on the free quarter (q ${built && built[1]})`);
      check(await pk.evaluate(([c, r]) => BugPath.build(BugPath.ui.s, 'ink', c, r) === null && BugPath.build(BugPath.ui.s, 'stamp', c, r, 0) === null, sq), `${W}: a big tower is refused on a split square`);
      if (W === 390) {
        // keyboard: Q steps the quarters of a split square
        await pk.focus('#board');
        const qk = sq;
        // walk the cursor to the split square
        for (let i = 0; i < 12; i++) await pk.keyboard.press('ArrowUp');
        for (let i = 0; i < 12; i++) await pk.keyboard.press('ArrowLeft');
        for (let i = 0; i < qk[0]; i++) await pk.keyboard.press('ArrowRight');
        for (let i = 0; i < qk[1]; i++) await pk.keyboard.press('ArrowDown');
        await pk.keyboard.press('q'); await pk.keyboard.press('q');
        const said = await pk.textContent('#live');
        check(said.includes('Quarter 2 of 4'), 'keyboard: Q steps the quarters (' + said + ')');
        // Silverfish take the lane, Beetles the road
        const lanes = await pk.evaluate(() => {
          const U = BugPath.ui, s = U.s; s.wave = 1; U.start();   // wave 2: Silverfish + Beetles
          let onLane = 0, beetleOff = 0;
          for (let i = 0; i < 400; i++) {
            U.step(1);
            s.bugs.forEach((b) => {
              const c = Math.floor(b.pos[0]), r = Math.floor(b.pos[1]), k = c + ',' + r;
              if (b.t === 'silver' && s.split[k]) onLane++;
              if (b.t === 'beetle' && s.split[k]) beetleOff++;
            });
          }
          return { onLane, beetleOff, sfPath: s.bugs.filter((b) => b.t === 'silver').every((b) => b.path === s.lanes[0]) };
        });
        check(lanes.onLane > 0 && lanes.beetleOff === 0, `Silverfish take the short cut over split squares (${lanes.onLane} steps), Beetles keep to the road`);
        // quarter save round trip: a reload keeps the Tack on its quarter
        await pk.evaluate(() => { const U = BugPath.ui; for (let i = 0; i < 4000 && U.s.running; i++) U.step(1); });
        await pk.reload();
        await pk.waitForSelector('#board', { state: 'attached' });
        const rq = await pk.evaluate(([c, r]) => { const s = BugPath.ui.s, t = s && s.towers.find((x) => x.c === c && x.r === r); return { q: t && t.q, k: t && t.k, saved: JSON.parse(localStorage.getItem('og.bugpath.v2')).run.towers.find((x) => x[1] === c && x[2] === r) }; }, sq);
        check(rq.k === 'tack' && rq.q === +fq && rq.saved.length === 7 && rq.saved[6] === +fq, 'quarter save: the 7th slot keeps the Tack on its quarter after a reload');
        // chips for the Kitchen bugs
        const kc = await pk.evaluate(() => { const U = BugPath.ui; U.setMode('play'); U.s.wave = 2; U.pick(0, 12); U.pick(0, 12); return [...document.querySelectorAll('#nwl .nw-row')].map((b) => b.dataset.k + ':' + b.getAttribute('aria-label')); });
        check(kc.join() === 'weevil:4 Weevils,ant:11 Ants,click:2 Click Beetles', 'Stove wave 3: the list has 4 Weevils, 11 Ants and (v1.149.0) 2 Click Beetles (' + kc.join(' | ') + ')');
      }
      await pk.screenshot({ path: path.join(OUT, `kitchen-${W}.png`) });
      await ck.close();
    }

    // ---- v1.100.0 World 4 The Attic: unlock, dark range, Mirror bounce, Snap Trap, webs, road contrast ----
    for (const W of [390, 320]) {
      const { context: ca, page: pa } = await newPage(W);
      await pa.addInitScript(() => {
        if (sessionStorage.getItem('seededA')) return;
        sessionStorage.setItem('seededA', '1');
        const best = {};
        for (let m = 1; m <= 15; m++) best[m] = { won: true, wave: [4, 6, 7, 8, 9, 11, 12, 13, 14].includes(m) ? 12 : 20, lives: m >= 11 ? 9 : 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null }));
      });
      await pa.goto(GAME);
      await pa.waitForSelector('.world', { state: 'attached' });
      check(await pa.evaluate(() => document.querySelectorAll('.world')[3].classList.contains('locked')), `${W}: 5 Kitchen stars: the Attic is locked`);
      await pa.evaluate(() => { [11, 12, 13, 14, 15].forEach((m) => { BugPath.ui.save.best[m].lives = 10; }); BugPath.ui.setMode('pick', { noFocus: true }); });
      check(await pa.isEnabled('.mapb[data-map="16"]') && await pa.isDisabled('.mapb[data-map="17"]'), `${W}: 10 Kitchen stars: the Attic opens (Trunk Room)`);
      await stage(pa, 16, true);
      await pa.click('.kitb[data-k="sprinkler"]'); await pa.click('.kitb[data-k="glue"]');
      await pa.click('.kitb[data-k="mirror"]', { force: true }); await pa.click('.kitb[data-k="trap"]');
      await pa.click('#go');
      check(await pa.evaluate(() => BugPath.ui.mode === 'play' && BugPath.ui.s.kit.includes('mirror') && BugPath.ui.s.kit.includes('trap')), `${W}: the loadout takes the Mirror and the Snap Trap`);
      // road contrast in the dark: the road edge against the planks next to it, the worst sampled square
      const con = await pa.evaluate(() => {
        BugPath.ui.draw();
        const s = BugPath.ui.s, t = BugPath.ui.tile, g = document.getElementById('board').getContext('2d'), d = 2;
        const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
        // as the maps mock measures it: each ground square next to the road, the stronger of edge or road fill against it
        const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const at = (x, y) => lum(Array.from(g.getImageData(Math.round(x * t * d), Math.round(y * t * d), 1, 1).data));
        const edge = lum([0x2e, 0x22, 0x16]), roads = [];
        Object.keys(s.pathTiles).forEach((k) => { const [c, r] = k.split(',').map(Number); roads.push(at(c + 0.3, r + 0.3)); });
        const road = roads.sort((a, b) => a - b)[Math.floor(roads.length / 2)]; let worst = 99;
        for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
          const k = c + ',' + r; if (s.pathTiles[k] || s.split[k]) continue;
          if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some((q) => s.pathTiles[(c + q[0]) + ',' + (r + q[1])])) continue;
          const L = at(c + 0.5, r + 0.85), rt = Math.max(ratio(edge, L), ratio(road, L)); if (rt < worst) worst = rt;
        }
        return { worst: +worst.toFixed(2), roadVsEdge: +ratio(road, edge).toFixed(2) };
      });
      check(con.worst >= 3 && con.roadVsEdge >= 3, `${W}: Attic road reads in the dark: border vs ground worst ${con.worst}:1, road vs edge ${con.roadVsEdge}:1 (>= 3)`);
      if (W === 390) {
        const dark = await pa.evaluate(() => {
          const BP = BugPath, s = BugPath.ui.s; s.gold = 9999;
          const p = BP.build(s, 'pin', 0, 2), r0 = BP.runStats(s, p).range, n0 = BugPath.ui.fx.darkDraws;
          BugPath.ui.draw(); const n1 = BugPath.ui.fx.darkDraws;
          const l = BP.build(s, 'lamp', 2, 3); BugPath.ui.draw(); BugPath.ui.draw();   // (combo-balance: (0, 3) is Trunk Room's new road)
          return { r0, r1: BP.runStats(s, p).range, n: [n0, n1, BugPath.ui.fx.darkDraws] };
        });
        check(dark.r0 === 2.2 && dark.r1 === 2.2, `v1.126.0 the dark is merged into hidden bugs: a Pin keeps range 2.2 in the dark (${dark.r0}) and in the light (${dark.r1})`);
        check(dark.n[2] === dark.n[1] + 1, `the dark layer is painted again only when a Lamp changes (${dark.n.join(' -> ')})`);
        const mech = await pa.evaluate(() => {
          const BP = BugPath, s = BP.newGame(16, { ch: 1, kit: BP.ORDER.slice() }); s.gold = 9999; s.towers.length = 0; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];   // combo-balance: the old Trunk Room roads (its Challenge's), a fixture
          const put = (t, d) => { const B = BP.BUGS[t], b = { id: s.nextId++, t, hp: 50, max: 50, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 9, brT: 0 }; b.pos = BP.posAt(s.paths[0], d); s.bugs.push(b); return b; };
          const lamp = BP.build(s, 'lamp', 4, 7), m = BP.build(s, 'mirror', 3, 9), a = put('ant', 6), far = put('beetle', 7.5);   // v1.125.0 Trunk Room: row 8 runs left from (4.5, 8.5)
          s.towers.forEach((t) => { t.cd = t === lamp ? 0 : 99; }); BP.step(s, 0.05);
          const bounce = { far: 50 - far.hp, near: 50 - a.hp };
          s.bugs.length = 0;
          const trap = BP.build(s, 'trap', 1, 4), v = put('beetle', 12); v.pos = BP.towerPos(trap); BP.step(s, 0.05);
          const snap1 = 50 - v.hp, cd = trap.cd; v.pos = BP.towerPos(trap); BP.step(s, 0.05);
          s.bugs.length = 0; let resetT = 1; while (trap.cd > 0 && resetT < 200) { BP.step(s, 0.05); resetT++; }
          s.bugs.length = 0; trap.cd = 0;
          const sp = put('spider', 13.5); sp.webT = 0.01; sp.hp = 999; BP.step(s, 0.05);   // (1.5, 3): the trap is nearest
          const webbed = s.towers.filter((t) => t.webT > 0).map((t) => t.k);
          let frames = 0; while (s.towers.some((t) => t.webT > 0) && frames < 200) { sp.webT = 99; BP.step(s, 0.05); frames++; }
          return { bounce, snap1, cd, snapAfter: 50 - v.hp, reset: +(resetT * 0.05).toFixed(2), webbed, webS: +(frames * 0.05 + 0.05).toFixed(2), road: !!BP.build(s, 'trap', 0, 0) };
        });
        check(mech.bounce.near === 1 && mech.bounce.far === 0.5, `Mirror: the Lamp spark bounces on at full power: a Beetle is big, so half (near ${mech.bounce.near}, far ${mech.bounce.far})`);
        check(mech.snap1 === 30 && mech.cd === 4 && mech.reset >= 3.9 && mech.reset <= 4.05 && !mech.road, `Snap Trap: on the road, snaps for 30, resets in ${mech.reset} s, not off the road`);
        check(mech.webbed.length === 1 && mech.webS >= 2.95 && mech.webS <= 3.1, `web: the nearest tower (${mech.webbed.join()}) stops for ${mech.webS} s`);
        await pa.evaluate(() => { BugPath.ui.draw(); });
        const ac = await pa.evaluate(() => { const U = BugPath.ui; U.s.running = false; U.s.bugs.length = 0; U.s.wave = 0; U.pick(0, 12); U.pick(0, 12); return [...document.querySelectorAll('#nwl .nw-row')].map((b) => b.dataset.k + ':' + b.getAttribute('aria-label')); });
        check(ac.join(' | ') === 'ant:9 Ants | ant:1 Ant, hidden | spider:1 Spider | spider:1 Spider, hidden', 'Trunk Room wave 1: the list has 10 Ants and 2 Spiders, 1 of each hidden (every 6th, v1.126.0) (' + ac.join(' | ') + ')');
      }
      await pa.screenshot({ path: path.join(OUT, `attic-${W}.png`) });
      await ca.close();
    }

    // ---- v1.101.0 forks: the pick at level 2, locked, sell undo, save slot 8, old save migration, tree A/B tags ----
    for (const W of [390, 320]) {
      const { context: cf, page: pf } = await newPage(W);
      await pf.goto(GAME);
      await pf.waitForSelector('.mapb', { state: 'attached' });
      await stage(pf, 1);
      await build(pf, 2, 2, 'lamp', true);
      await pf.evaluate(() => { BugPath.ui.s.gold = 999; BugPath.ui.step(0); });
      check(await pf.isVisible('#up') && await pf.locator('.fcard').count() === 0, `${W}: level 1: one upgrade, no fork yet`);
      await pf.click('#up');
      const fk = await pf.evaluate(() => [...document.querySelectorAll('.fcard')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent + ' ' + b.getAttribute('aria-label'), w: r.width, h: r.height, right: r.right, on: !b.disabled }; }));
      check(fk.length === 2 && fk[0].t.includes('See Far') && fk[0].t.includes('100 gold') && fk[1].t.includes('Warm Glow') && fk[1].t.includes('100 gold') && fk[1].t.includes('25% faster'),
        `${W}: level 2: the final upgrade is a pick, A See Far 100 / B Warm Glow 100 (towers in its light 25% faster)`);
      check(fk.every((f) => f.h >= 44 && f.w >= 80 && f.right <= W && f.on), `${W}: fork cards fit and are 44 px+ (${fk.map((f) => Math.round(f.w) + 'x' + Math.round(f.h)).join(', ')})`);
      check((await pf.textContent('#tmenu')).includes('pick one') && (await pf.textContent('#fork-a')).includes('vs see far'), `${W}: the popover says pick one, each side its 'vs' line`);
      check((await pf.getAttribute('#fork-b', 'aria-label')).includes('25% faster') && (await pf.getAttribute('#fork-b', 'data-long')).includes('25% faster'), `${W}: the A/B lines: icon lines on the card, the sentence in aria-label and on a long press (v1.135.0)`);
      await pf.evaluate(() => { BugPath.ui.s.gold = 99; BugPath.ui.step(0); });
      check(await pf.isDisabled('#fork-a') && await pf.isDisabled('#fork-b'), `${W}: 99 gold: both picks off (100 each)`);
      await pf.evaluate(() => { BugPath.ui.s.gold = 999; BugPath.ui.step(0); });
      await pf.screenshot({ path: path.join(OUT, `fork-${W}.png`) });
      await pf.click('#fork-a');
      check((await pf.textContent('#live')).includes('You keep it; sell the tower to choose again.'), `${W}: picked: you keep it, sell to choose again (aria-live)`);
      const lk = await pf.evaluate(() => ({ t: BugPath.ui.s.towers[0], h: document.querySelector('#tmenu h3').textContent, cards: document.querySelectorAll('.fcard').length, up: !!document.getElementById('up') }));
      check(lk.t.lvl === 2 && lk.t.fork === 'a' && lk.cards === 0 && !lk.up && lk.h.includes('See Far'), `${W}: See Far taken: level 3, no more picks (${lk.h})`);
      check((await pf.textContent('#tmenu')).includes('sell to choose again') && await pf.evaluate(() => BugPath.upgrade(BugPath.ui.s, BugPath.ui.s.towers[0], 'b') === false), `${W}: locked: no switch to B`);
      await pf.screenshot({ path: path.join(OUT, `fork-locked-${W}.png`) });
      let sv8 = await saved(pf);
      check(JSON.stringify(sv8.run.towers[0].slice(6)) === '[-1,"a"]', `${W}: save slot 8 = 'a' (${JSON.stringify(sv8.run.towers[0])})`);
      await pf.reload(); await pf.waitForSelector('#board', { state: 'attached' });
      const back = await pf.evaluate(() => BugPath.ui.mode + ',' + BugPath.ui.s.towers[0].fork + ',' + BugPath.ui.s.towers[0].lvl);
      check(back === 'pick,a,2', `${W}: slot 8 round trip after a reload: Home, the run goes on with See Far (${back})`);
      await pf.click('#cont-go');
      // sell undo: sell the level 3 Lamp, build again, pick B this time
      await pf.evaluate(() => { const s = BugPath.ui.s; s.towers.length = 0; s.gold = 999; BugPath.ui.step(0); });
      await build(pf, 2, 2, 'pin', true); await pf.click('#up');
      check((await pf.textContent('#fork-a')).includes('Big Needle') && (await pf.getAttribute('#fork-a', 'aria-label')).includes('Hit 10 every 2 s, x1.5 on flyers') && (await pf.textContent('#fork-b')).includes('Triple Shot') && (await pf.getAttribute('#fork-b', 'aria-label')).includes('hit 1 each, every 0.63 s') && !(await pf.getAttribute('#fork-b', 'aria-label')).includes('sees hidden'),
        `${W}: Pin: A Big Needle hit 10 every 2 s x1.5 on flyers, B Triple Shot 3 x 1 every 0.63 s (v1.155.0, was 0.5; v1.138.1 was 3 x 2), no 'sees hidden'`);
      await pf.click('#fork-a'); const gold0 = await pf.evaluate(() => BugPath.ui.s.gold);
      await pf.click('#sell');
      await build(pf, 2, 2, 'pin', true); await pf.click('#up'); await pf.click('#fork-b');
      const und = await pf.evaluate(() => ({ f: BugPath.ui.s.towers[0].fork, n: BugPath.ui.s.towers.length }));
      check(und.f === 'b' && und.n === 1 && gold0 > 0, `${W}: sell is the undo: rebuilt as Triple Shot`);
      // an old save: a level 3 Pin and Lamp with no slot 8 take the today side (the old Sharp Eye Pin: Big Needle)
      await pf.evaluate(() => {
        BugPath.ui.s.over = true;   // so the pause on reload does not save this run over the old one
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: {}, crumbs: 0, tree: { 'pin:0': 'a', 'pin:1': 'b' },
          run: { map: 1, wave: 1, lives: 20, gold: 50, towers: [['pin', 2, 2, 2, 165, 0], ['lamp', 2, 4, 2, 260, 0]] } }));
      });
      await pf.reload(); await pf.waitForSelector('#board', { state: 'attached' });
      const old = await pf.evaluate(() => BugPath.ui.save.run.towers.map((t) => t[0] + ':' + t[7]).join());
      check(old === 'pin:a,lamp:b', `${W}: old save: Sharp Eye Pin -> Big Needle (a), Arc Lamp -> Warm Glow (b) (${old})`);
      // tree tags: boxes that help one side show A or B
      await pf.evaluate(() => { BugPath.ui.save.crumbs = 0; BugPath.ui.setMode('tree'); });
      await pf.click('.ttab[data-br="pin"]');
      const tags = await pf.evaluate(() => [...document.querySelectorAll('.side')].map((b) => (b.querySelector('.fk') || { textContent: '-' }).textContent + ':' + b.querySelector('b').textContent).join('|'));
      check(tags.includes('B:Wide Triple') && tags.includes('A:Sky Pin') && (await pf.innerHTML('#maps')).includes('Triple Shot range +0.2') && !(await pf.innerHTML('#maps')).includes('shells'), `${W}: tree: Wide Triple tagged B (was Shell Pin: no Pin box hurts shells), Sky Pin A`);
      await pf.screenshot({ path: path.join(OUT, `fork-tree-${W}.png`) });
      await cf.close();
    }
    // the Attic loadout: the Lamp and the Mirror are pinned first; the bot sim uses forks (no browser needed: a page check)
    for (const W of [390, 320]) {
      const { context: cr, page: pr } = await newPage(W);
      await pr.addInitScript(() => {
        if (sessionStorage.getItem('seededR')) return;
        sessionStorage.setItem('seededR', '1');
        const best = {};
        for (let m = 1; m <= 15; m++) best[m] = { won: true, wave: [4, 6, 7, 8, 9, 11, 12, 13, 14].includes(m) ? 12 : 20, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, kit: ['pin', 'ink', 'glue', 'stamp', 'sprinkler', 'tack'] }));
      });
      await pr.goto(GAME);
      await pr.waitForSelector('.world', { state: 'attached' });
      await stage(pr, 16, true);
      const rq = await pr.evaluate(() => ({ first: [...document.querySelectorAll('.kitb')].slice(0, 2).map((b) => b.dataset.k + (b.classList.contains('req') ? '*' : '')).join(), on: [...document.querySelectorAll('.kitb[aria-pressed="true"]')].map((b) => b.dataset.k).join() }));
      check(rq.first === 'lamp*,mirror*' && rq.on === 'lamp,mirror,pin,ink,glue,stamp', `${W}: the Attic: Lamp + Mirror pinned first; the last pick fills the rest, extras drop (${rq.on})`);
      await pr.screenshot({ path: path.join(OUT, `loadout-attic-${W}.png`) });
      await pr.click('.kitb[data-k="lamp"]', { force: true }); await pr.click('.kitb[data-k="mirror"]', { force: true }); await pr.click('.kitb[data-k="ink"]');
      await pr.click('#go');
      const kk = await pr.evaluate(() => BugPath.ui.s.kit.join());
      check(kk === 'lamp,mirror,pin,glue,stamp', `${W}: required towers cannot be removed (${kk})`);
      await cr.close();
    }

    // ---- the toast sits on the board: it never covers the tip line, the sheet or Start (390 and 320) ----
    for (const W of [390, 320]) {
      const { context: c8, page: p8 } = await newPage(W);
      await p8.goto(GAME);
      await p8.waitForSelector('.mapb', { state: 'attached' });
      await stage(p8, 1);
      await p8.waitForTimeout(100);
      const ov = await p8.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect(), t = r('toast'), b = r('board');
        const hit = (a, c) => a.width && c.width && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
        const others = ['ctl', 'next', 'start'].filter((id) => hit(t, r(id)));
        return { shown: !!document.getElementById('toast').textContent && t.height > 0, inBoard: t.top >= b.top && t.bottom <= b.bottom, others };
      });
      check(ov.shown && ov.inBoard && ov.others.length === 0, `${W}: the toast sits on the board, off the tip, sheet and Start` + (ov.others.length ? ' (covers ' + ov.others.join(', ') + ')' : ''));
      // v1.116.0 the next-wave list: bottom left inside the board, off the toast
      await p8.waitForTimeout(300);
      const fit = await p8.evaluate(() => {
        const c = document.getElementById('nwl').getBoundingClientRect(), b = document.getElementById('board').getBoundingClientRect(), t = document.getElementById('toast').getBoundingClientRect();
        return { inside: c.left >= b.left && c.right <= b.right && c.bottom <= b.bottom && c.top >= b.top, corner: c.left - b.left < 8 && b.bottom - c.bottom < 8, toast: c.top < t.bottom && t.top < c.bottom && c.left < t.right && t.left < c.right, n: document.querySelectorAll('#nwl .nw-row').length };
      });
      check(fit.n > 0 && fit.inside && fit.corner && !fit.toast, `${W}: the next-wave list sits bottom left on the board, off the toast`);
      await p8.screenshot({ path: path.join(OUT, `nextlist-${W}.png`) });
      await c8.close();
    }
    // ---- v1.116.0 the next-wave list under reduced motion: no slide, no flash, no fade in steps; the same values ----
    for (const W of [390, 320]) {
      const { context: cn, page: pn2 } = await newPage(W, { reducedMotion: 'reduce' });
      await pn2.goto(GAME);
      await pn2.waitForSelector('.mapb', { state: 'attached' });
      await stage(pn2, 1);
      const a = await pn2.evaluate(() => { const L = document.getElementById('nwl'), cs = getComputedStyle(L); return { anim: cs.animationName, tr: cs.transitionDuration, op: +cs.opacity, n: L.querySelectorAll('.nw-row').length }; });
      const b = await pn2.evaluate(() => { const U = BugPath.ui; U.start(); U.step(40); const L = document.getElementById('nwl'), r = L.querySelector('.nw-row'); return { op: +getComputedStyle(L).opacity, anim: r ? getComputedStyle(r).animationName : 'none', live: L.classList.contains('live') }; });
      check(a.n > 0 && a.anim === 'none' && parseFloat(a.tr) < 0.01 && a.op === 1, `${W}: reduced motion: the list shows at once, no slide (${a.anim}, ${a.tr})`);
      check(b.live && Math.abs(b.op - 0.55) < 0.01 && b.anim === 'none', `${W}: reduced motion: during the wave 55% at once, no flash (${b.op})`);
      await cn.close();
    }

    // ---- v1.102.0 Library (towers, bugs) + coloured world select with Tower tree and Library on top ----
    for (const W of [390, 320]) {
      const { context: cl, page: pl } = await newPage(W);
      await pl.goto(GAME);
      await pl.waitForSelector('#board', { state: 'attached' });
      const top = await pl.evaluate(() => {
        window.scrollTo(0, 0);   // v1.170.0 Home opens on the kid's world map, under the buttons
        const r = (q) => document.querySelector(q).getBoundingClientRect(), w = r('.wmap:not([hidden])');
        return { tree: r('#treeb').bottom <= w.top, lib: r('#libb').bottom <= w.top, row: Math.abs(r('#treeb').top - r('#libb').top) < 2, h: Math.min(r('#treeb').height, r('#libb').height) };
      });
      check(top.tree && top.lib && top.row && top.h >= 44, `${W}: Tower tree and Library sit side by side above the world cards`);
      const con = await pl.evaluate(() => {
        const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
        const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        return [...document.querySelectorAll('.world')].map((w) => {
          const bg = getComputedStyle(w).backgroundColor, cs = (q) => getComputedStyle(w.querySelector(q)).color;
          return { cls: w.className, bg, min: Math.min(ratio(cs('.wt b'), bg), ratio(cs('.wn'), bg), ratio(cs('.wt small'), bg), ratio(getComputedStyle(w).color, bg)) };
        });
      });
      check(con.length === 6 && new Set(con.map((c) => c.bg)).size === 6, `${W}: each of the 6 world cards has its own tint (${con.map((c) => c.bg).join(', ')})`);
      check(con.every((c) => c.min >= 4.5), `${W}: world tints keep text >= 4.5:1 (min ${con.map((c) => c.min.toFixed(1)).join(' ')})`);
      await pl.evaluate(() => BugPathUI.showWorlds()); await pl.waitForTimeout(300);   // v1.170.0 the cards are on Worlds
      const fitLock = await pl.evaluate(() => [...document.querySelectorAll('.world.locked')].every((w) => { const r = w.getBoundingClientRect(), t = w.querySelector('.wst').getBoundingClientRect(); return t.right <= r.right - 2 && t.left >= r.left; }));
      check(fitLock, `${W}: the locked world's unlock text fits inside its card`);
      await pl.screenshot({ path: path.join(OUT, `worlds-${W}.png`) });
      // 1: from world select
      await pl.click('#libb');
      const L = await pl.evaluate(() => {
        const S = BugPath.ui.save, tw = BugPath.ORDER.filter((k) => BugPath.worldOpen(S, BugPath.TOWER_WORLD[k] || 1)).length;
        const bk = Object.keys(BugPath.BUGS), bo = bk.filter((k) => BugPath.worldOpen(S, BugPathLib.bugWorld[k])).length;
        const tabs = [...document.querySelectorAll('.ltab')].map((b) => b.textContent);
        return { open: BugPathLib.isOpen, tabs, want: ['Towers ' + tw, 'Bugs ' + bo], total: BugPath.ORDER.length, alab: document.querySelector('.ltab').getAttribute('aria-label'), locks: document.querySelectorAll('#lib .ti.lock').length, closed: BugPath.ORDER.length - tw,
          tiles: document.querySelectorAll('#lib button.ti').length, groups: [...document.querySelectorAll('#lib .wl')].map((h) => h.textContent), wide: document.getElementById('lib').scrollWidth <= innerWidth,
          small: [...document.querySelectorAll('#lib button')].filter((b) => b.getBoundingClientRect().height < 44).length, focus: document.activeElement.id };
      });
      check(L.open && L.tabs[0] === L.want[0] && L.tabs[1] === L.want[1] && L.alab === L.want[0].replace(' ', ', ') + ' of ' + L.total + ' seen' && L.tabs.length === 6, `${W}: Library opens from world select with tab counts (${L.tabs.join(' / ')})`);
      check(L.locks === L.closed && L.closed > 0 && L.groups.some((g) => /The Attic · open it to see/.test(g)) && L.tiles === L.total - L.closed, `${W}: worlds not open show '?' tiles (${L.locks}), grouped by world`);
      check(L.wide && L.small === 0 && L.focus === 'lib-back', `${W}: the Library fits the width, every button is 44 px or more, Back has focus`);
      await pl.screenshot({ path: path.join(OUT, `lib-list-${W}.png`) });
      await pl.click('#lib button.ti[data-k="pin"]');
      await pl.waitForTimeout(400);
      const P = await pl.evaluate(() => {
        const T = BugPath.TOWERS.pin, st = [...document.querySelectorAll('#lib .lstats div')].map((d) => d.querySelector('b').textContent);
        return { st, want: [String(T.cost), String(T.dmg), String(T.range), T.rate + ' s'], cvs: document.querySelectorAll('#lib canvas#lib-cv').length, anim: BugPathLib.animating, f: BugPathLib.frames,
          l2: document.querySelector('#lib .lv2').textContent, w2: ['Level 2: ' + T.ups[0].name, ' ' + T.ups[0].cost + ' ', 'every ' + T.ups[0].rate + ' s'], forks: document.querySelectorAll('#lib .lfk').length, hasF: !!BugPath.FORKS,
          fk: [...document.querySelectorAll('#lib .lfk .t')].map((e) => e.textContent), ft: [...document.querySelectorAll('#lib .lfk')].map((e) => e.textContent),
          fn: BugPath.FORKS ? [BugPath.FORKS.pin.a.dmg, BugPath.FORKS.pin.a.rate, BugPath.FORKS.pin.a.airX, BugPath.FORKS.pin.b.dmg, BugPath.FORKS.pin.a.cost] : [], fw: BugPath.FORKS ? [BugPath.FORKS.pin.a.name, BugPath.FORKS.pin.b.name] : [],
          gb: document.querySelector('#lib .gb:not(.about)').textContent };
      });
      check(P.st.join('|') === P.want.join('|'), `${W}: the Pin card shows cost/hit/range/every from TOWERS (${P.st.join(', ')})`);
      check(P.cvs === 1 && P.anim && P.f > 5, `${W}: one mini animation runs on the open card (${P.f} frames)`);
      check(P.l2.startsWith(P.w2[0]) && P.l2.includes(P.w2[1]) && P.l2.includes(P.w2[2]) && /Bad vs.*Beetles.*shells block it/.test(P.gb), `${W}: the Pin card has its level 2 line and good / bad vs`);
      check(P.hasF && P.ft[0].includes('Hit ' + P.fn[0] + ' every ' + P.fn[1] + ' s, x' + P.fn[2] + ' on flyers') && P.ft[0].includes('Shells block it') && P.ft[1].includes('hit ' + P.fn[3] + ' each') && P.ft[0].includes(String(P.fn[4])),
        `${W}: the Pin fork cards show FORKS numbers (${P.ft.join(' / ')})`);
      check(P.hasF ? P.forks === 2 && P.fk[0].includes(P.fw[0]) && P.fk[1].includes(P.fw[1]) : P.forks === 0, `${W}: the fork cards read FORKS (${P.hasF ? P.fk.join(' / ') : 'no FORKS yet: hidden'})`);
      await pl.evaluate(() => BugPathLib.paintAt(0.42));
      await pl.screenshot({ path: path.join(OUT, `lib-pin-${W}.png`) });
      // v1.139.0 the Glue card: Glue Mark in Good vs; the Stamp card: hit 16 every 4 s, Heavy Stamp 28, the forks' numbers
      const libCard = async (k) => { await pl.click('.ltab[data-tab="towers"]'); await pl.click('#lib button.ti[data-k="' + k + '"]'); await pl.waitForTimeout(250);
        return pl.evaluate(() => ({ st: [...document.querySelectorAll('#lib .lstats div')].map((d) => d.querySelector('b').textContent), gb: document.querySelector('#lib .gb:not(.about)').textContent, l2: document.querySelector('#lib .lv2').textContent, ft: [...document.querySelectorAll('#lib .lfk')].map((e) => e.textContent).join(' / ') })); };
      const GC = await libCard('glue');
      check(/Good vs.*\(Glue Mark: \+55% from every hit while glued\)/.test(GC.gb) && GC.st[0] === '45', `${W}: the Glue card: cost 45, Glue Mark +55% in Good vs (v1.155.0) (${GC.st.join(', ')} | ${GC.gb})`);
      if (SHOTS) await pl.screenshot({ path: path.join(SHOTS, `lib-glue-${W}.png`) });
      const SC = await libCard('stamp');
      check(SC.st.join('|') === '120|16|1.5|4 s' && /28/.test(SC.l2) && /Every 3\.4 s|3\.4 s/.test(SC.ft) && /36/.test(SC.ft) && /4\.4 s/.test(SC.ft), `${W}: the Stamp card: hit 16 every 4 s, Heavy Stamp 28, Quake every 3.4 s, Big Boot 36 every 4.4 s (${SC.st.join(', ')} | ${SC.l2} | ${SC.ft})`);
      if (SHOTS) await pl.screenshot({ path: path.join(SHOTS, `lib-stamp-${W}.png`) });
      await pl.click('.ltab[data-tab="bugs"]');
      check(await pl.evaluate(() => !BugPathLib.animating && !document.getElementById('lib-cv')), `${W}: the animation stops when the card closes`);
      await pl.click('#lib button.ti[data-k="beetle"]');
      const B = await pl.evaluate(() => ({ st: [...document.querySelectorAll('#lib .lstats b')].map((b) => b.textContent).join('|'), want: [5, 0.8, 2, 5].join('|'),
        beat: [...document.querySelectorAll('#lib .lcard button.ti b')].map((b) => b.textContent), what: document.querySelector('#lib .gb').textContent }));
      check(B.st === B.want && B.beat[0] === 'Stamp' && B.beat.includes('Ink Pot') && /shell/i.test(B.what), `${W}: the Beetle card: health/speed/bite/gold, what it does, beat it with ${B.beat.join(', ')}`);
      await pl.evaluate(() => BugPathLib.paintAt(0.72));
      await pl.screenshot({ path: path.join(OUT, `lib-bug-${W}.png`) });
      await pl.click('#lib .lcard button.ti[data-k="stamp"]');
      check(await pl.evaluate(() => BugPathLib.view && BugPathLib.view.card === 'tower' && BugPathLib.view.k === 'stamp'), `${W}: a 'Beat it with' chip opens that tower`);
      await pl.keyboard.press('Escape');
      check(await pl.evaluate(() => BugPathLib.isOpen && BugPathLib.view.list === 'towers'), `${W}: Esc on a card goes back to the list`);
      await pl.keyboard.press('Escape');
      check(await pl.evaluate(() => !BugPathLib.isOpen && BugPath.ui.mode === 'pick' && document.activeElement.id === 'libb'), `${W}: Esc again closes it, focus back on Library`);
      // 2: the pause menu
      await stage(pl, 1);
      await pl.click('#pause');
      check(await pl.isVisible('#libp'), `${W}: the pause menu has a Library button`);
      await pl.click('#libp');
      check(await pl.evaluate(() => BugPathLib.isOpen && BugPath.ui.mode === 'paused'), `${W}: Library opens from the pause menu, the run stays paused`);
      await pl.click('#lib-back');
      check(await pl.evaluate(() => !BugPathLib.isOpen && BugPath.ui.mode === 'paused'), `${W}: Back closes it to the pause menu`);
      await pl.click('#go');
      // 3: the tower sheet
      await build(pl, 2, 2, 'pin', true);   // the new tower stays picked: its sheet shows
      check(await pl.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; BugPath.upgrade(s, s.towers[0]); BugPath.ui.pick(s.towers[0].c, s.towers[0].r); BugPath.ui.pick(s.towers[0].c, s.towers[0].r);
        return !!document.querySelector('#tmenu .tm-pop.fork #libt') && !!document.getElementById('fork-a'); }), `${W}: the fork pick popover has the Library button too`);
      await pl.click('#libt');
      check(await pl.evaluate(() => BugPathLib.isOpen && BugPath.ui.mode === 'paused' && BugPathLib.view.card === 'tower' && BugPathLib.view.k === 'pin'), `${W}: the tower sheet's Library button pauses and opens that tower's card`);
      await pl.click('#lib-back');
      check(await pl.evaluate(() => !BugPathLib.isOpen && document.activeElement.id === 'go'), `${W}: Back from the sheet's card goes straight back to the game (Resume focused)`);
      await cl.close();
    }
    {
      const { context: cr, page: pr } = await newPage(390, { reducedMotion: 'reduce' });
      await pr.addInitScript(() => { const b = {}; for (let m = 1; m <= 25; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await pr.goto(GAME);
      await pr.waitForSelector('#board', { state: 'attached' });
      await pr.click('#libb');
      const all = await pr.evaluate(() => ({ locks: document.querySelectorAll('#lib .ti.lock').length, tabs: [...document.querySelectorAll('.ltab')].map((b) => b.textContent) }));
      check(all.locks === 0 && all.tabs[0] === 'Towers 21' && all.tabs[1] === 'Bugs 32' && all.tabs[4] === 'Bases 5', `every world open: no '?' tiles (${all.tabs.join(' / ')})`);
      await pr.click('#lib button.ti[data-k="mirror"]');
      await pr.waitForTimeout(400);
      const rm = await pr.evaluate(() => ({ anim: BugPathLib.animating, f: BugPathLib.frames, loop: document.querySelector('#lib .loop').textContent }));
      check(!rm.anim && rm.f === 1 && /still/.test(rm.loop), `reduced motion: the card shows one still frame (${rm.f} frame, '${rm.loop}')`);
      await pr.screenshot({ path: path.join(OUT, 'lib-reduced-390.png') });
      await cr.close();
    }

    // ---- v1.104.0 combos + the hit table: Library Combos tab, hit table chips, marks and dots on the board, the tip ----
    for (const W of [390, 320]) {
      const { context: cc, page: pc } = await newPage(W);
      await pc.addInitScript(() => { const b = {}; for (let m = 1; m <= 20; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await pc.goto(GAME);
      await pc.waitForSelector('#board', { state: 'attached' });
      await pc.click('#libb');
      await pc.click('.ltab[data-tab="combos"]');
      const C = await pc.evaluate(() => ({ tabs: [...document.querySelectorAll('.ltab')].map((b) => b.textContent), tiles: [...document.querySelectorAll('#lib button.cti')].map((b) => b.dataset.k),
        locks: [...document.querySelectorAll('#lib .ti.lock')].map((t) => t.textContent), marks: [...document.querySelectorAll('#lib button.cti[data-kind="combo"]')].map((m) => m.dataset.mark),
        wide: document.getElementById('lib').scrollWidth <= innerWidth, small: [...document.querySelectorAll('#lib button')].filter((b) => b.getBoundingClientRect().height < 44).length,
        tabFit: [...document.querySelectorAll('.ltab')].every((b) => b.scrollWidth <= b.clientWidth + 1) }));
      check(C.tabs[2] === 'Combos 10' && C.tiles.join() === 'oilFire,wetSpark,wetFire,inkStamp,gluePep,inkLamp,downTrap,sugarTack,burnGlow,oilFan' && C.marks.join() === 'x2,x2,x½,x1.5,+1,1.6,x½,x1.5,seen,slide', `${W}: Combos tab 10/12 with the Garage open (v1.130.0: +7, open by world) (${C.tabs[2]}; ${C.tiles}; ${C.marks})`);
      check(C.locks.length === 2, `${W}: the 2 Roof combos still '?' tiles with the Garage open (${C.locks.length})`);
      check(C.wide && C.small === 0 && C.tabFit, `${W}: the 3 tabs and the combo tiles fit, 44 px taps`);
      await pc.screenshot({ path: path.join(OUT, `lib-combos-${W}.png`) });
      await pc.click('#lib button.cti[data-k="wetSpark"]');
      await pc.waitForTimeout(300);
      const K = await pc.evaluate(() => ({ view: BugPathLib.view, anim: BugPathLib.animating, f: BugPathLib.frames, rule: document.querySelector('#lib .lcard .g').textContent, tw: [...document.querySelectorAll('#lib .lcard button.ti')].map((b) => b.dataset.k) }));
      check(K.view.card === 'combo' && K.view.k === 'wetSpark' && K.anim && K.f > 1 && /x2/.test(K.rule) && K.tw.join() === 'sprinkler,lamp,mirror', `${W}: a combo card: the rule, its towers, a running 2 s loop (${K.tw})`);
      await pc.evaluate(() => BugPathLib.paintAt(1.05));
      await pc.screenshot({ path: path.join(OUT, `lib-combo-${W}.png`) });
      await pc.click('#lib .lcard button.ti[data-k="lamp"]');
      const T = await pc.evaluate(() => ({ chips: [...document.querySelectorAll('#lib .vsrow .vsc')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()), view: BugPathLib.view }));
      check(T.view.card === 'tower' && T.view.k === 'lamp' && T.chips.includes('Big x½ flyers x1') && T.chips.includes('Diggers (under) can’t hit') && T.chips.some((c) => /^Wet \+ spark x2/.test(c)), `${W}: Lamp card: hit table chips + its combo (${T.chips.join(' | ')})`);
      await pc.click('#lib .vsc.combo[data-k="wetSpark"]');
      check(await pc.evaluate(() => BugPathLib.view.card === 'combo'), `${W}: a combo chip on a tower card opens the combo`);
      await pc.evaluate(() => BugPathLib.open({ tower: 'stamp' }));
      const st = await pc.evaluate(() => [...document.querySelectorAll('#lib .vsrow .vsc')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()));
      check(st.includes('Big x1.5') && st.some((c) => /^Shells x1 inked x1.5/.test(c)), `${W}: Stamp card: Big x1.5, inked shells x1.5 (${st.join(' | ')})`);
      await pc.screenshot({ path: path.join(OUT, `lib-stamp-${W}.png`) });
      // v1.145.1: a 0 in the hit table reads "can't hit" (was a dash); the Sniper hits flyers (no Flyers chip)
      await pc.evaluate(() => BugPathLib.open({ tower: 'torch' }));
      const tc = await pc.evaluate(() => [...document.querySelectorAll('#lib .vsrow .vsc')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()));
      check(tc.includes('Flyers can’t hit') && !tc.some((c) => /–/.test(c)), `${W}: Torch card: Flyers can't hit (${tc.join(' | ')})`);
      await pc.evaluate(() => BugPathLib.open({ tower: 'sniper' }));
      const sc = await pc.evaluate(() => [...document.querySelectorAll('#lib .vsrow .vsc')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()));
      check(!sc.some((c) => /^Flyers/.test(c)) && sc.some((c) => /^Hidden can’t hit/.test(c)), `${W}: Sniper card: no Flyers chip, it hits them (${sc.join(' | ')})`);
      await pc.screenshot({ path: path.join(OUT, `lib-sniper-${W}.png`) });
      await pc.evaluate(() => BugPathLib.close());
      // the board: a Sprinkler wets, a Lamp sparks a wet bug x2: a mark and a dot
      await stage(pc, 6);
      if (await mode(pc) === 'kit') await pc.click('#go');
      await pc.waitForFunction(() => BugPath.ui.mode === 'play');
      const tip = await pc.evaluate(() => { const s = BugPath.ui.s, ws = BugPath.MAPS[s.map].waves; s.wave = ws.findIndex((w) => w.some((g) => BugPath.BUGS[g[0]].shell && !BugPath.BUGS[g[0]].boss)); BugPath.ui.step(0); return document.getElementById('next').textContent; });
      check(/Shells: .*x1.*–\./.test(tip), `${W}: the next-wave tip names the best towers for shells (${tip.slice(tip.indexOf('Shells'))})`);
      const M = await pc.evaluate(() => {
        const s = BugPath.ui.s; s.gold = 9999; s.wave = 0; s.kit = ['sprinkler', 'lamp', 'pin', 'ink', 'glue', 'stamp'];
        const sp = BugPath.build(s, 'sprinkler', 0, 2), la = BugPath.build(s, 'lamp', 2, 3);   // v1.125.0 Lawn: by the first road squares
        BugPath.ui.start(); let marks = [], wetSeen = 0;
        for (let i = 0; i < 300 && !marks.includes('x2'); i++) { BugPath.ui.step(1); marks = BugPath.ui.fx.marks; if (s.bugs.some((b) => b.wetT > 0)) wetSeen++; }
        return { marks, wetSeen, dots: BugPath.ui.fx.dots, sp: !!sp, la: !!la };
      });
      check(M.sp && M.la && M.wetSeen > 0 && M.marks.includes('x2') && M.dots > 0, `${W}: a Sprinkler wets bugs (dots ${M.dots}) and a Lamp hits them x2 (marks ${M.marks.join(' ')})`);
      await pc.screenshot({ path: path.join(OUT, `combo-board-${W}.png`) });
      await cc.close();
    }
    // ---- v1.105.0 World 5 The Garage: Home card live, the loadout, gates and chips, oil, Torch, Fan, the Library ----
    for (const W of [390, 320]) {
      const { context: cg, page: pgg } = await newPage(W);
      await pgg.addInitScript(() => { const b = {}; for (let m = 1; m <= 19; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await pgg.goto(GAME);
      await pgg.waitForSelector('.world', { state: 'attached' });
      const H = await pgg.evaluate(() => { const w = document.querySelector('.world[data-w="5"]'); return { cls: w.className, n: document.querySelectorAll('.wmap[data-w="' + w.dataset.w + '"] .mapb').length, open: !!document.querySelector('.mapb[data-map="21"]:not([disabled])'), roof: /locked/.test(document.querySelector('.world[data-w="6"]').className) && document.querySelector('.world[data-w="6"]').textContent.includes('10 Garage stars to open') }; });
      check(!/locked|soon/.test(H.cls) && H.n === 5 && H.open && H.roof, `${W}: 12 Attic stars: the Garage card is live with 5 stages, Oil Stain open; the Roof locked: 10 Garage stars to open`);
      await pgg.evaluate(() => BugPathUI.showWorld(5));
      await pgg.waitForTimeout(1500);
      await pgg.screenshot({ path: path.join(OUT, `home-garage-${W}.png`) });
      // Tool Wall needs Oil Stain won; open it straight from a save tweak
      await pgg.evaluate(() => { BugPath.ui.save.best[21] = { won: true, wave: 12, lives: 20 }; BugPath.ui.setMode('pick'); });
      await stage(pgg, 22, true);
      const kit = await pgg.evaluate(() => ({ mode: BugPath.ui.mode, req: [...document.querySelectorAll('.kitb.req')].map((b) => b.dataset.k) }));
      check(kit.mode === 'kit' && kit.req.join() === 'torch,fan', `${W}: the Garage loadout pins the Torch and the Fan (${kit.req})`);
      await pgg.click('#go');
      const G = await pgg.evaluate(() => { const s = BugPath.ui.s; return { kit: s.kit.join(), routes: s.routes.map((r) => r.gate + r.exit).join(), oil: Object.keys(s.oil).length, head: document.querySelector('#nwl .nw-hd b').textContent.trim(), say: document.getElementById('nwl').getAttribute('aria-label') }; });
      check(G.kit.startsWith('torch,fan') && G.routes === 'AX,BX' && G.oil === 5, `${W}: Tool Wall: routes A->X, B->X, 5 oil squares (${G.kit})`);
      check(G.head === 'A7 B7' && G.say.includes('(7 at gate A, 7 at gate B)'), `${W}: the list's top line counts each gate once: A 7, B 7 (${G.head})`);
      check(await clearOfEnds(pgg), `${W}: Tool Wall: the list covers no gate or store square`);
      // oil square: no building on it (road); a Torch by it; a wave: flames, an oiled bug, x2 marks
      const B = await pgg.evaluate(() => {
        const s = BugPath.ui.s; s.gold = 9999;
        const onOil = BugPath.canBuild(s, 3, 1, null, 'torch');
        const t1 = BugPath.build(s, 'torch', 3, 2), t2 = BugPath.build(s, 'torch', 5, 8), f = BugPath.build(s, 'fan', 7, 2), p1 = BugPath.build(s, 'pin', 2, 5), l = BugPath.build(s, 'stamp', 5, 3);   // v1.143.0 Tool Wall bans the Lamp
        BugPath.ui.start(); let oiled = 0, marks = [], fl = 0;
        for (let i = 0; i < 260; i++) { BugPath.ui.step(1); if (s.bugs.some((b) => b.oilT > 0)) oiled++; const fx = BugPath.ui.fx; marks = marks.concat(fx.marks); }
        return { onOil, built: !!(t1 && t2 && f && p1 && l), oiled, x2: marks.includes('x2'), dots: BugPath.ui.fx.dots };
      });
      check(!B.onOil && B.built && B.oiled > 0 && B.x2 && B.dots > 0, `${W}: oil is road (no build); bugs get oiled (dots ${B.dots}); Torches hit them x2`);
      await pgg.screenshot({ path: path.join(OUT, `garage-busy-${W}.png`) });
      await tap(pgg, 3, 2);
      const sh = await pgg.textContent('#tmenu');
      check(/Torch/.test(sh) && (W === 320 || /\b2\s+\u00b7\s+every/.test(sh)) && await pgg.isVisible('#sell'), `${W}: the Torch popover: ${W === 320 ? '' : 'hit 2, '}Sell`);
      await tap(pgg, 3, 2);
      const free = await pgg.evaluate(() => { const s = BugPath.ui.s; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r, null, 'torch')) return [c, r]; });
      await tap(pgg, free[0], free[1]); await pgg.click('.tm-rb[data-k="torch"]');
      const cap = await pgg.textContent('.tm-cap');
      check(/Torch/.test(cap) && /x2 on oiled bugs/.test(cap) && /gets past shells/.test(cap), `${W}: the build ring's Torch line says fire, x2 on oil, past shells (${cap})`);
      await pgg.screenshot({ path: path.join(OUT, `garage-ring-${W}.png`) });
      await tap(pgg, free[0], free[1]); await tap(pgg, 3, 2);
      await pgg.screenshot({ path: path.join(OUT, `garage-sheet-${W}.png`) });
      await pgg.evaluate(() => BugPathLib.open({ tower: 'torch' }));
      const T = await pgg.evaluate(() => ({ h: document.querySelector('#lib .lh').textContent, chips: [...document.querySelectorAll('#lib .vsrow .vsc')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()), forks: [...document.querySelectorAll('#lib .lfk .t')].map((e) => e.textContent) }));
      check(/Torch/.test(T.h) && /The Garage/.test(T.h) && T.forks.join().includes('Blowtorch') && T.forks.join().includes('Drip Torch') && T.chips.some((c) => /^Oil \+ fire x2/.test(c)), `${W}: Library Torch card: forks Blowtorch / Drip Torch, the Oil + fire combo (${T.chips.join(' | ')})`);
      await pgg.evaluate(() => BugPathLib.paintAt(0.5));
      await pgg.screenshot({ path: path.join(OUT, `lib-torch-${W}.png`) });
      await pgg.evaluate(() => BugPathLib.open({ bug: 'pill' }));
      const P = await pgg.evaluate(() => ({ beat: [...document.querySelectorAll('#lib .lcard button.ti')].map((b) => b.dataset.k) }));
      check(P.beat[0] === 'torch', `${W}: Pill Bug card: beat it with the Torch first (${P.beat})`);
      await pgg.evaluate(() => BugPathLib.close());
      await cg.close();
    }
    {
      // a fork map: the ring, X / Y stores, X, Y, X, Y
      const { context: cf, page: pf } = await newPage(390);
      await pf.addInitScript(() => { const b = {}; for (let m = 1; m <= 22; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'], run: null })); });
      await pf.goto(GAME);
      await pf.waitForSelector('.world', { state: 'attached' });
      await stage(pf, 23); if (await mode(pf) === 'kit') await pf.click('#go');
      check(await clearOfEnds(pf), 'fork map: the list covers no gate or store square');
      const F = await pf.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; BugPath.ui.start(); return { q: s.queue.slice(0, 6).map((q) => s.routes[q.path].exit).join('') }; });
      check(F.q === 'XYXYXY', `fork map: bugs take turns X, Y (${F.q})`);
      await pf.evaluate(() => BugPath.ui.step(80));
      await pf.screenshot({ path: path.join(OUT, 'garage-fork-390.png') });
      await cf.close();
    }
    // ---- elites-mid: a few Elites from the Kitchen on (Stove from wave 8): world tags, stage line, the next-wave tip and
    // list, the first-Elite toast once a save, the Library card under the Kitchen bugs; 390 and 320 ----
    for (const W of [390, 320]) {
      const { context: ce, page: pe } = await newPage(W);
      await pe.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); const b = {}; for (let m = 1; m <= 12; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await pe.goto(GAME);
      await pe.waitForSelector('.world', { state: 'attached' });
      const H = await pe.evaluate(() => { BugPathUI.showWorld(3); const w = document.querySelector('.wmap[data-w="3"]'), t = w.querySelector('.tags'); return { tags: t.textContent, fit: [...t.children].every((c) => c.getBoundingClientRect().right <= w.getBoundingClientRect().right + 1), line: w.textContent }; });
      check(/Elites/.test(H.tags) && H.fit, `${W}: the Kitchen card has an Elites tag, the tags fit (${H.tags})`);
      check(/Elites from wave 8/.test(H.line), `${W}: the Stove line says Elites from wave 8`);
      await stage(pe, 13);
      const N = await pe.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; s.wave = 7; BugPath.ui.step(0); const rows = [...document.querySelectorAll('#nwl .nw-row')]; return { note: document.getElementById('next').textContent, e: rows.reduce((a, r) => a + +r.dataset.e, 0), l: rows.reduce((a, r) => a + +r.dataset.l, 0), tp: BugPath.tierPlan(13, 8) }; });
      check(/Elites from this wave/.test(N.note) && N.e === N.tp[0] && N.e > 0 && N.l === 0, `${W}: Stove wave 8: the tip says Elites from this wave, the list has ${N.e} Elite, no Leader`);
      const T = await pe.evaluate(() => { BugPath.ui.start(); return { toast: document.getElementById('toast').textContent, el: BugPath.ui.save.el, tiers: BugPath.ui.s.queue.filter((q) => q.tier).length }; });
      check(/^Elites! Gold ring: x2 health, x1\.5 gold\.$/.test(T.toast) && T.el === 1 && T.tiers > 0, `${W}: the first Elite wave: a short toast (${T.toast}), saved once`);
      await pe.screenshot({ path: path.join(OUT, `elites-stove-${W}.png`) });
      const T2 = await pe.evaluate(() => { const s = BugPath.ui.s; s.queue = []; s.bugs = []; BugPath.ui.step(2); document.getElementById('toast').textContent = ''; BugPath.ui.start(); return { t: document.getElementById('toast').textContent, w: s.wave, n: s.queue.filter((q) => q.tier).length }; });
      check(!/Elites!/.test(T2.t) && T2.w === 9 && T2.n > 0, `${W}: the next Elite wave (${T2.w}, ${T2.n} Elite): no toast again`);
      await pe.reload(); await pe.waitForSelector('.world', { state: 'attached' });
      check(await pe.evaluate(() => BugPath.ui.save.el === 1), `${W}: the toast flag stays after a reload`);
      await pe.evaluate(() => { BugPathLib.open({ tab: 'bugs' }); });
      const LB = await pe.evaluate(() => { const b = document.querySelector('#lib button.ti[data-kind="tiers"]'); let h = b; while (h && !(h.previousElementSibling && h.previousElementSibling.matches && h.previousElementSibling.matches('h3.wl'))) h = h.parentElement; return { has: !!b, world: h ? h.previousElementSibling.textContent : '' }; });
      check(LB.has && /Kitchen/.test(LB.world), `${W}: Library: the Elite and Leader button sits with the Kitchen bugs (${LB.world})`);
      await pe.click('#lib button.ti[data-kind="tiers"]');
      const L = await pe.evaluate(() => ({ h: document.querySelector('#lib .lh').textContent, txt: document.querySelector('#lib .lcard').textContent, fit: document.querySelector('#lib .lcard').scrollWidth <= document.querySelector('#lib .lcard').clientWidth + 1 }));
      check(/From the Kitchen/.test(L.h) && /The Kitchen: a few Elites from wave 8/.test(L.txt) && /The Garage: Elites and Leaders from wave 6/.test(L.txt) && L.fit, `${W}: Library: the card says where they come, fits`);
      await pe.evaluate(() => BugPathLib.paintAt(1));
      await pe.screenshot({ path: path.join(OUT, `lib-tiers-kitchen-${W}.png`) });
      await pe.evaluate(() => BugPathLib.close());
      await ce.close();
    }
    // ---- v1.106.0 World 6 The Roof: Home card live, loadout, rain + gutter, tiers + chips, Shoot first + save slot 9, the fork arrow, Library ----
    for (const W of [390, 320]) {
      const { context: cr6, page: p6 } = await newPage(W);
      await p6.addInitScript(() => { const b = {}; for (let m = 1; m <= 25; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; b[26] = { won: 1, lives: 20, wave: 12 }; b[27] = { won: 1, lives: 20, wave: 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await p6.goto(GAME);
      await p6.waitForSelector('.world', { state: 'attached' });
      const H = await p6.evaluate(() => { const w = document.querySelector('.world[data-w="6"]'); return { cls: w.className, n: document.querySelectorAll('.wmap[data-w="' + w.dataset.w + '"] .mapb').length, open: !!document.querySelector('.mapb[data-map="28"]:not([disabled])'), soon: document.querySelectorAll('#home .world.soon').length }; });
      check(!/locked|soon/.test(H.cls) && H.n === 5 && H.open && H.soon === 0, `${W}: the Roof card is live with 5 stages (Slate Cross open), no Coming soon left`);
      await p6.evaluate(() => BugPathUI.showWorld(6)); await p6.waitForTimeout(1500);
      await p6.screenshot({ path: path.join(OUT, `home-roof-${W}.png`) });
      await stage(p6, 28, true);
      const kit = await p6.evaluate(() => ({ mode: BugPath.ui.mode, req: [...document.querySelectorAll('.kitb.req')].map((b) => b.dataset.k) }));
      check(kit.mode === 'kit' && kit.req.join() === 'rod,barrel', `${W}: the Roof loadout pins the Storm Rod and the Rain Barrel (${kit.req})`);
      await p6.click('#go');
      const R = await p6.evaluate(() => { const s = BugPath.ui.s; return { routes: s.routes.map((r) => r.gate + r.exit).join(), wet: Object.keys(s.wetSq).length, gutter: BugPath.canBuild(s, 0, 12, null, 'pin') }; });
      check(R.routes === 'AX,AY,BX,BY' && R.wet > 6 && !R.gutter, `${W}: Slate Cross: a crossroads (${R.routes}), rain squares, no tower on the gutter`);
      // wave 8: Elites and Leaders on their bugs' rows, counts as tierPlan and as the wave will have them; a Leader is
      // a red ring with an L (no crown: only the boss has one); gates once at the top
      const T = await p6.evaluate(() => {
        const s = BugPath.ui.s; s.wave = 7; BugPath.ui.step(0); const tp = BugPath.tierPlan(s.map, 8), rows = [...document.querySelectorAll('#nwl .nw-row')];
        const Q = BugPath.queueOf(s, 8), real = {}; Q.forEach((q) => { const kk = q.t + ':' + (q.hid || BugPath.BUGS[q.t].hide ? 1 : 0) + (q.col || '') + (q.sh ? 's' : ''), r = real[kk] = real[kk] || [0, 0]; if (q.tier === 2) r[0]++; if (q.tier === 3) r[1]++; });   // v1.126.0 hidden rows apart
        return { tp, e: rows.reduce((a, r) => a + +r.dataset.e, 0), l: rows.reduce((a, r) => a + +r.dataset.l, 0), per: rows.every((r) => +r.dataset.e === (real[r.dataset.k + ':' + r.dataset.h + r.dataset.c] || [0])[0] && +r.dataset.l === (real[r.dataset.k + ':' + r.dataset.h + r.dataset.c] || [0, 0])[1]),   /* combo-balance: a colour is a row of its own */
          lmark: [...document.querySelectorAll('#nwl .nw-t.l i')].every((i) => i.textContent === 'L' && !i.querySelector('svg')), crowns: document.querySelectorAll('#nwl .nw-cr').length, head: document.querySelector('#nwl .nw-hd b').textContent.trim(), spot: document.getElementById('nwl').dataset.spot };
      });
      check(T.e === T.tp[0] && T.l === T.tp[1] && T.l > 0 && T.per, `${W}: Elites (${T.e}) and Leaders (${T.l}) sit on their bugs' rows, as the wave queue has them`);
      check(T.lmark && T.crowns === 0 && /^A\d+ B\d+$/.test(T.head), `${W}: a Leader is a red ring with an L, no crown on a non-boss wave; gates at the top (${T.head})`);
      check(T.spot !== 'lb' && await clearOfEnds(p6), `${W}: Slate Cross: the store X is bottom left, so the list moves (${T.spot}) and covers no gate or store square`);
      await p6.screenshot({ path: path.join(OUT, `roof-list-${W}.png`) });
      // the wave: tiers drawn, Rod bolts on wet bugs (x2 marks), rain streaks (not reduced)
      const B = await p6.evaluate(() => {
        const s = BugPath.ui.s; s.gold = 9999;
        const rod = BugPath.build(s, 'rod', 5, 4), bar = BugPath.build(s, 'barrel', 3, 4), pin = BugPath.build(s, 'pin', 2, 2), lamp = BugPath.build(s, 'stamp', 6, 6);   // v1.143.0 Slate Cross bans the Lamp
        BugPath.ui.start(); let marks = [], tiers = 0;
        for (let i = 0; i < 400 && !marks.includes('x2'); i++) { BugPath.ui.step(1); marks = marks.concat(BugPath.ui.fx.marks); tiers = Math.max(tiers, s.bugs.filter((b) => b.tier).length); }
        return { built: !!(rod && bar && pin && lamp), x2: marks.includes('x2'), tiers, wet: s.bugs.some((b) => b.wetT > 0) };
      });
      check(B.built && B.x2 && B.tiers > 0, `${W}: Elites / Leaders walk in the wave (${B.tiers}), the Storm Rod hits wet bugs x2`);
      await p6.screenshot({ path: path.join(OUT, `roof-busy-${W}.png`) });
      // Shoot first on the Pin: 3 buttons, 44 px, the pick is kept in the save (slot 9)
      await tap(p6, 2, 2);
      const A = await p6.evaluate(() => ({ n: document.querySelectorAll('.aimb').length, on: (document.querySelector('.aimb[aria-pressed="true"]') || {}).dataset, h: Math.min(...[...document.querySelectorAll('.aimb')].map((b) => b.getBoundingClientRect().height)), fit: [...document.querySelectorAll('.aimb')].every((b) => b.scrollWidth <= b.clientWidth + 1) }));
      check(A.n === 3 && A.on.aim === 'f' && A.h >= 44 && A.fit, `${W}: the Pin sheet: Shoot first, First | Strongest | Leader, First on, 44 px, fits`);
      await p6.click('.aimb[data-aim="l"]');
      const A2 = await p6.evaluate(() => ({ aim: BugPath.ui.s.towers.find((t) => t.k === 'pin').aim, on: document.querySelector('.aimb[aria-pressed="true"]').dataset.aim }));
      check(A2.aim === 'l' && A2.on === 'l', `${W}: tap Leader: the Pin shoots Leaders first`);
      await p6.screenshot({ path: path.join(OUT, `roof-aim-${W}.png`) });
      await p6.keyboard.press('Escape'); await tap(p6, 5, 4);
      check(await p6.evaluate(() => document.querySelectorAll('.aimb').length === 3), `${W}: the Storm Rod has Shoot first too`);
      await p6.keyboard.press('Escape'); await tap(p6, 3, 4);
      check(await p6.evaluate(() => document.querySelectorAll('.aimb').length === 0), `${W}: the Rain Barrel has no Shoot first`);
      await p6.evaluate(() => { BugPathLib.close(); BugPathLib.open({ tab: 'bugs' }); });
      await p6.click('#lib button.ti[data-kind="tiers"]');
      const L = await p6.evaluate(() => ({ h: document.querySelector('#lib .lh').textContent, txt: document.querySelector('#lib .lcard').textContent }));
      check(/Elite and Leader/.test(L.h) && /10% faster/.test(L.txt) && /x1\.5/.test(L.txt), `${W}: Library: the Elite and Leader card`);
      await p6.evaluate(() => BugPathLib.paintAt(1));
      await p6.screenshot({ path: path.join(OUT, `lib-tiers-${W}.png`) });
      await p6.evaluate(() => BugPathLib.close());
      await cr6.close();
    }
    {
      // save slot 9 after a reload; the fork arrow; reduced motion: no moving rain
      const { context: cs9, page: ps } = await newPage(390, { reducedMotion: 'reduce' });
      await ps.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); const b = {}; for (let m = 1; m <= 27; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'], run: null })); });
      await ps.goto(GAME);
      await ps.waitForSelector('.world', { state: 'attached' });
      await stage(ps, 28); if (await mode(ps) === 'kit') await ps.click('#go');
      await ps.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; BugPath.build(s, 'stamp', 3, 6); BugPath.ui.draw(); });
      await tap(ps, 3, 6); await ps.click('.aimb[data-aim="s"]');
      const sv = await saved(ps);
      const row = sv.run && sv.run.towers.find((a) => a[0] === 'stamp');
      check(row && row[8] === 's' && row[7] === null, `save: the Stamp's mode in slot 9 (${JSON.stringify(row)})`);
      await ps.reload(); await ps.waitForSelector('#board', { state: 'attached' });
      if (await ps.isVisible('#cont-go')) await ps.click('#cont-go');
      const back = await ps.evaluate(() => BugPath.ui.s && (BugPath.ui.s.towers.find((t) => t.k === 'stamp') || {}).aim);
      check(back === 's', `after a reload the Stamp still shoots Strongest first (${back})`);
      const rain = await ps.evaluate(() => { BugPath.ui.tick(0.1); return BugPath.ui.fx.rain; });
      check(!rain, `reduced motion: no moving rain (${rain})`);
      await cs9.close();
      const { context: cfk, page: pk2 } = await newPage(390);
      await pk2.addInitScript(() => { const b = {}; for (let m = 1; m <= 22; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'], run: null })); });
      await pk2.goto(GAME); await pk2.waitForSelector('.world', { state: 'attached' });
      await stage(pk2, 23); if (await mode(pk2) === 'kit') await pk2.click('#go');
      const arr = await pk2.evaluate(() => { const s = BugPath.ui.s; BugPath.ui.start(); const out = []; for (let i = 0; i < 120; i++) { BugPath.ui.step(1); out.push((BugPath.ui.fx.arrows || []).join('')); } return out.filter(Boolean); });
      check(arr.length > 0 && arr.includes('X') && arr.includes('Y'), `the fork ring's arrow points X, then Y as bugs pass (${[...new Set(arr)].join(',')})`);
      await pk2.screenshot({ path: path.join(OUT, 'garage-fork-arrow-390.png') });
      await cfk.close();
    }
    {
      const { context: cm, page: pm } = await newPage(390, { reducedMotion: 'reduce' });
      await pm.addInitScript(() => { const b = {}; for (let m = 1; m <= 20; m++) b[m] = { won: 1, lives: 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
      await pm.goto(GAME);
      await pm.waitForSelector('#board', { state: 'attached' });
      await pm.click('#libb'); await pm.click('.ltab[data-tab="combos"]'); await pm.click('#lib button.cti[data-k="inkStamp"]');
      await pm.waitForTimeout(300);
      const rm = await pm.evaluate(() => ({ anim: BugPathLib.animating, f: BugPathLib.frames }));
      check(!rm.anim && rm.f === 1, `reduced motion: a combo card is one still frame (${rm.f})`);
      await pm.screenshot({ path: path.join(OUT, 'lib-combo-reduced-390.png') });
      await cm.close();
    }

    // ---- v1.102.1: numbers on screen keep 2 decimals at most (a tree +0.1 range made 'Range 2.300000000000003') ----
    {
      const { context: cn, page: pn } = await newPage(390);
      await pn.addInitScript(() => { localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: {}, crumbs: 500, tree: { 'pin:0': 'a', 'lamp:0': 'a', 'glue:0': 'a', 'glue:1': 'a', 'glue:2': 'b' }, kit: null, run: null })); });
      await pn.goto(GAME);
      await pn.waitForSelector('#board', { state: 'attached' });
      const LONG = /\d\.\d{3,}/;
      const raw = await pn.evaluate(() => { const s = BugPath.newGame(1, { tree: BugPath.ui.save.tree }); s.gold = 999; const t = BugPath.build(s, 'pin', 2, 2); return BugPath.runStats(s, t).range; });
      check(String(raw).length > 6, `the tree's +0.1 range is a long float inside the rules (${raw}): stored values are not rounded`);
      const seen = [];
      const grab = async (where) => { const t = await pn.evaluate(() => [document.getElementById('tmenu').textContent, document.getElementById('maps').textContent, (document.getElementById('lib') || {}).textContent || '',
        (document.getElementById('nwl') || { getAttribute: () => '' }).getAttribute('aria-label'), document.getElementById('toast').textContent, document.getElementById('live').textContent].join(' | ')); seen.push([where, t]); };
      await pn.click('#treeb'); await grab('tree');
      for (const br of ['pin', 'lamp', 'glue']) { await pn.click(`.ttab[data-br="${br}"]`); await grab('tree ' + br); }
      await pn.click('#again');
      await stage(pn, 1);
      await grab('chips');
      for (const [k, c, r] of [['pin', 2, 2], ['lamp', 2, 4], ['glue', 2, 7]]) {
        await build(pn, c, r, k, true); await grab('sheet ' + k);
        await pn.evaluate(() => { BugPath.ui.s.gold = 999; }); await tap(pn, c, r); await tap(pn, c, r);
        if (await pn.isVisible('#up')) { await pn.click('#up'); await grab('fork sheet ' + k); }
        await pn.click('#libt'); await pn.waitForTimeout(100); await grab('library ' + k); await pn.click('#lib-back'); await pn.click('#go');
      }
      const bad = seen.filter((x) => LONG.test(x[1])).map((x) => x[0] + ': ' + x[1].match(LONG)[0]);
      const range = seen.find((x) => x[0] === 'sheet pin');
      check(bad.length === 0 && /2\.3\s/.test(range ? range[1] : ''), `no number with more than 2 decimals on the sheet, fork sheet, tree, chips, toast or Library (Pin: Range 2.3)` + (range ? ' [' + range[1].slice(0, 160) + ']' : '') + (bad.length ? ': ' + bad.join('; ') : ''));
      await cn.close();
    }
    // ---- v1.102.3 the Lamp is support: Warm Glow speeds up the towers in its light (a ring), half on big bugs ----
    for (const RM of ['no-preference', 'reduce']) {
      const { context: cg, page: pg } = await newPage(390, { reducedMotion: RM });
      await pg.goto(GAME);
      await pg.waitForSelector('.mapb', { state: 'attached' });
      await stage(pg, 1);
      await pg.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; const L = BugPath.build(s, 'lamp', 2, 4); BugPath.upgrade(s, L); BugPath.upgrade(s, L, 'b'); BugPath.build(s, 'pin', 2, 5); BugPath.build(s, 'ink', 6, 10); BugPath.ui.tick(0.016); });
      const g = await pg.evaluate(() => ({ glow: BugPath.ui.fx.glow, rate: BugPath.runStats(BugPath.ui.s, BugPath.ui.s.towers[1]).rate }));
      check(g.glow === 1 && Math.abs(g.rate - 0.4) < 1e-9, `${RM}: Warm Glow: a ring on the 1 tower in its light, Pin every 0.4 s (${g.glow} rings)`);
      await tap(pg, 2, 5);
      const sh = await pg.textContent('#tmenu');
      check(/every 0\.4 s/.test(sh), `${RM}: the Pin's popover: every 0.4 s (in a Warm Glow)`);
      if (RM === 'reduce') {
        const ringPx = () => pg.evaluate(() => {   // the ring's band round the boosted Pin (2, 5)
          const U = BugPath.ui, c = document.getElementById('board'), g = c.getContext('2d'), k = c.width / (c.clientWidth - 4), t = U.tile;
          const x = Math.round((2.5 * t + t * 0.5) * k), y = Math.round(5.5 * t * k);
          return Array.from(g.getImageData(x - 3, y - 3, 6, 6).data).join(',');
        });
        await pg.evaluate(() => BugPath.ui.tick(0.016)); const r1 = await ringPx();
        await pg.evaluate(() => BugPath.ui.tick(0.37)); const r2 = await ringPx();
        check(r1 === r2, 'reduced motion: the glow ring is still (same pixels a moment later)');
      }
      await pg.keyboard.press('Escape'); await tap(pg, 2, 4);
      check((await pg.textContent('#tmenu')).includes('Lamp'), `${RM}: Esc, then a tap on the Lamp: its popover`);
      await pg.screenshot({ path: path.join(OUT, `glow-${RM === 'reduce' ? 'still' : 'move'}-390.png`) });
      await pg.click('#libt');
      const lc = await pg.evaluate(() => document.querySelector('#lib .lcard').textContent);
      check(/half on big ground bugs/.test(lc) && /Warm Glow/.test(lc) && /25% faster/.test(lc), `${RM}: the Lamp's Library card: bad vs big bugs (half), Warm Glow 25% faster`);
      await cg.close();
    }
    // ---- v1.103.0 Home (design bug-path-2/home): its own page, Continue card, ask before leaving, newest world in view ----
    for (const W of [390, 320]) {
      for (const RM of ['no-preference', 'reduce']) {
        if (W === 320 && RM === 'reduce') continue;
        const { context: ch, page: ph } = await newPage(W, { reducedMotion: RM });
        const best = { 1: { won: true, wave: 20, lives: 20 }, 2: { won: true, wave: 20, lives: 20 }, 3: { won: true, wave: 20, lives: 12 }, 4: { won: true, wave: 12, lives: 20 }, 5: { won: true, wave: 20, lives: 12 },
          6: { won: true, wave: 12, lives: 20 }, 7: { won: true, wave: 12, lives: 12 }, 8: { won: true, wave: 12, lives: 12 } };
        await ph.addInitScript((b) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 146, tree: {}, run: null })); } }, best);
        await ph.goto(GAME);
        await ph.waitForSelector('#home .world', { state: 'attached' });
        const tag = `${W}${RM === 'reduce' ? ' reduced' : ''}`;
        const h = await ph.evaluate(() => {
          const vis = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null); };
          const g = document.querySelector('.world[data-w="2"]').getBoundingClientRect(), bar = document.querySelector('.htop').getBoundingClientRect();
          const small = [...document.querySelectorAll('#home button, #home a')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 44).map((b) => b.id || b.className);
          return { mode: BugPath.ui.mode, home: vis('home'), hud: vis('lives') || vis('pause') || vis('start') || vis('speed') || vis('nwl') || vis('board'), n: document.querySelectorAll('#home .world').length,
            soon: [...document.querySelectorAll('#home .world.soon')].map((w) => w.textContent.includes('Coming soon')), garden: Math.round(g.top - bar.bottom), y: Math.round(scrollY), wide: document.documentElement.scrollWidth <= innerWidth, small,
            here: (() => { const e = document.querySelector('.mapb.here'), r = e && e.getBoundingClientRect(); return e ? { m: e.dataset.map, ok: r.top >= bar.bottom && r.bottom <= innerHeight } : null; })(), next: document.querySelector('.wmap[data-w="2"] .nextl').textContent, desk: document.querySelector('.wmap[data-w="1"] .nextl').textContent, nx: (document.querySelector('.mapb.next') || {}).dataset };
        });
        check(h.mode === 'pick' && h.home && !h.hud && h.n === 6, `${tag}: Home is its own page: 6 world cards, no HUD, Pause, Start, 2x, chips or board`);
        check(h.soon.length === 0, `${tag}: no Coming soon cards (v1.106.0: the Roof is open too)`);
        check(h.here && h.here.m === '9' && h.here.ok, `${tag}: v1.170.0 Home opens on the Garden's map with the kid on the newest open stage (Hose Line) in view under the bar (${JSON.stringify(h.here)}, scrolled ${h.y})`);
        check(h.wide && h.small.length === 0, `${tag}: no sideways scroll, every button 44 px or more` + (h.small.length ? ' (' + h.small.join(', ') + ')' : ''));
        check(/Next: 4 Hose Line/.test(h.next) && /All 5 won\. Replay for stars: 3 Two Gates, 5 Staple Run/.test(h.desk) && h.nx && h.nx.map === '9', `${tag}: 'Next: 4 Hose Line' on the Garden; the Desk: replay for stars (${h.desk})`);
        // motion: cards rise in and the stars fill; reduced motion: the end state at once, still
        const mo = await ph.evaluate(() => ({ enter: document.getElementById('home').classList.contains('enter'), anim: document.getAnimations().length, hv: document.querySelector('.world[data-w="1"] .hv').textContent, bar: document.querySelector('.world[data-w="1"] .wbar i').style.width }));
        if (RM === 'reduce') check(!mo.enter && mo.anim === 0 && mo.hv === '13' && mo.bar.startsWith('86.6'), `${tag}: reduced motion: no card motion, stars and bars at their end at once (13/15, ${mo.bar})`);
        else {
          check(mo.enter && mo.anim > 0, `${tag}: the cards rise in (${mo.anim} animations)`);
          await ph.waitForTimeout(2100);
          const end = await ph.evaluate(() => ({ hv: document.querySelector('.world[data-w="1"] .hv').textContent, lock: document.querySelector('.world[data-w="3"] .pbar i').style.width }));
          check(end.hv === '13' && end.lock === '70%', `${tag}: the star count fills to 13/15 and the Kitchen bar to 7/10, never past (${end.hv}, ${end.lock})`);
        }
        // a locked tap: shake (not under reduced motion), ink lock, a toast saying what opens it (v1.170.0 on Worlds)
        await ph.evaluate(() => BugPathUI.showWorlds()); await ph.waitForTimeout(400);
        await ph.click('.world[data-w="3"]');
        const lk = await ph.evaluate(() => ({ tapped: document.querySelector('.world[data-w="3"]').classList.contains('tapped'), shake: document.querySelector('.world[data-w="3"]').getAnimations().filter((a) => a.constructor === Animation).length, toast: document.getElementById('home-toast').textContent,
          text: document.querySelector('.world[data-w="3"] .lockl').textContent }));
        check(lk.tapped && lk.toast === '3 more Garden stars open the Kitchen. Try 4 Hose Line.' && /10 Garden stars to open\s*7\/10/.test(lk.text), `${tag}: a locked tap: ring + '${lk.toast}'`);
        check(RM === 'reduce' ? lk.shake === 0 : lk.shake === 1, `${tag}: the locked card ${RM === 'reduce' ? 'does not shake (reduced motion)' : 'shakes'}`);
        if (RM !== 'reduce') await ph.screenshot({ path: path.join(OUT, `home-lock-${W}.png`) });
        // the ? sheet: How to play and the keys
        await ph.click('#helpb');
        check(await ph.isVisible('#help') && (await ph.textContent('#help')).includes('Bugs walk the pencil path') && (await ph.textContent('#help')).includes('Keys:'), `${tag}: ? opens How to play and the keys`);
        // v1.151.0 no tower lines; the icon key (every icon in ui/icons.js) and the Library button; nothing past the edge
        const hk = await ph.evaluate(() => { const lis = [...document.querySelectorAll('#help-icons .ikey li')], vw = innerWidth;
          return { n: lis.length, all: Object.keys(BugPathIcons.I).every((k) => lis.some((l) => l.dataset.ic === k && l.textContent.trim() === BugPathIcons.I[k].key && l.querySelector('svg'))),
            table: !!document.querySelector('#help table'), over: [...document.querySelectorAll('#help .hsheet-in *')].filter((x) => x.getBoundingClientRect().right > vw + 0.5 || x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible').length,
            lib: document.getElementById('help-lib').getBoundingClientRect().height, h: document.querySelector('#help .hsheet-in').scrollHeight }; });
        check(hk.n === 25 && hk.all && !hk.table && hk.over === 0 && hk.lib >= 44 && hk.h < 2000, `${tag}: How to play: no tower table, the icon key (${hk.n} icons with words), the Library button ${hk.lib} px, nothing over the edge (${hk.over}), ${hk.h} px tall`);
        await ph.click('#help-lib');
        check(await ph.isHidden('#help') && await ph.evaluate(() => BugPathLib.isOpen), `${tag}: the How to play Library button closes the sheet and opens the Library`);
        await ph.click('.ltab[data-tab="icons"]');
        const li = await ph.evaluate(() => ({ n: document.querySelectorAll('#lib .ikey li').length, same: [...document.querySelectorAll('#lib .ikey li')].map((l) => l.dataset.ic + ':' + l.textContent.trim()).join() === Object.keys(BugPathIcons.I).map((k) => k + ':' + BugPathIcons.I[k].key).join(),
          tabs: [...document.querySelectorAll('#lib .ltab')].map((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth + 0.5 && b.getBoundingClientRect().height >= 44), over: [...document.querySelectorAll('#lib *')].filter((x) => x.getBoundingClientRect().right > innerWidth + 0.5).length }));
        check(li.n === 25 && li.same && li.tabs.length === 6 && li.tabs.every(Boolean) && li.over === 0, `${tag}: the Library's Icons tab: the same key (${li.n}), 6 tabs fit, nothing over the edge (${JSON.stringify(li)})`);
        await ph.evaluate(() => BugPathLib.open({ tower: 'honey' }));
        check(/What it does\s*One a map/.test(await ph.textContent('#lib .lcard')), `${tag}: a tower card has its What it does box (moved from How to play)`);
        await ph.evaluate(() => BugPathLib.close());
        await ph.click('#helpb');
        await ph.keyboard.press('Escape');
        check(await ph.isHidden('#help') && await ph.evaluate(() => document.activeElement.id) === 'helpb', `${tag}: Esc closes it, focus back on ?`);
        // the tree is a page of the home shell: '‹ Home' in place of Exit
        await ph.click('#treeb');
        check(await ph.isVisible('#home-back') && await ph.isHidden('.hexit') && (await ph.textContent('#home-h')) === 'Tower tree' && await ph.isHidden('#board') && (await ph.textContent('#again')) === 'Home', `${tag}: the Tower tree is a page: ‹ Home, no Exit, no board; its button says Home`);
        await ph.click('#home-back');
        check(await mode(ph) === 'pick' && await ph.isVisible('.hexit'), `${tag}: ‹ Home goes back`);
        // a run: pause says Home and has How to play; reload opens Home with the Continue card on top (Q1)
        await stage(ph, 4);
        check(await ph.isVisible('#lives') && await ph.isVisible('#start') && await ph.isHidden('#home'), `${tag}: the stage page has the HUD and Start; Home is hidden`);
        await ph.evaluate(() => { const s = BugPath.ui.s; s.wave = 5; s.gold = 230; s.lives = 14; });
        await ph.click('#pause');
        check((await ph.textContent('#again')) === 'Home' && await ph.isVisible('#helpp'), `${tag}: the pause menu says Home and has How to play`);
        await ph.click('#helpp');
        check(await ph.isVisible('#help'), `${tag}: How to play from the pause menu`);
        await ph.click('#help-close');
        await ph.reload();
        await ph.waitForSelector('#home .world', { state: 'attached' });
        const c = await ph.evaluate(() => { const cc = document.getElementById('cont'), first = document.querySelector('#home-body > section'); return { mode: BugPath.ui.mode, first: first === cc, text: cc && cc.textContent, y: scrollY, top: cc && cc.getBoundingClientRect().top >= document.querySelector('.htop').getBoundingClientRect().bottom - 1 }; });
        check(c.mode === 'pick' && c.first && c.y === 0 && c.top && /Continue your run/i.test(c.text) && c.text.includes('Desk 4 · Margin') && c.text.includes('Wave 6 of 12 · 14 lives · 230 gold'), `${tag}: a saved run opens Home with the Continue card first, in view (${(c.text || '').replace(/\s+/g, ' ')})`);
        if (RM !== 'reduce') { await ph.waitForTimeout(2000); await ph.screenshot({ path: path.join(OUT, `home-cont-${W}.png`) }); }
        // another stage while the run is saved: ask first (Q2); Keep keeps it, Leave counts it as a loss
        // v1.169.0: the first tap walks the kid to Hose Line (no ask yet), the second opens it (v1.170.0 on the Garden's map, from Pond Edge)
        await onMap(ph, 9); await ph.click('.mapb[data-map="8"]'); await ph.waitForFunction(() => !BugPathHouse.walking);
        await ph.click('.mapb[data-map="9"]'); await ph.waitForFunction(() => !BugPathHouse.walking);
        check(await ph.isHidden('#leave') && await ph.evaluate(() => BugPathHouse.here === 9 && BugPath.ui.mode === 'pick'), `${tag}: a tap on another spot walks the kid there, no ask yet`);
        await ph.click('.mapb[data-map="9"]');
        const ask = await ph.evaluate(() => ({ shown: !document.getElementById('leave').hidden, h: document.getElementById('leave-h').textContent, t: document.getElementById('leave-t').textContent, focus: document.activeElement.id }));
        check(ask.shown && ask.h === 'Leave Margin?' && ask.t === 'Wave 6 counts as a loss.' && ask.focus === 'leave-keep', `${tag}: another stage with a run saved asks '${ask.h} ${ask.t}' (Keep focused)`);
        if (RM !== 'reduce') await ph.screenshot({ path: path.join(OUT, `home-leave-${W}.png`) });
        await ph.click('#leave-keep');
        const kept = await ph.evaluate(() => ({ mode: BugPath.ui.mode, map: BugPath.ui.s.map, run: !!JSON.parse(localStorage.getItem('og.bugpath.v2')).run, hidden: document.getElementById('leave').hidden }));
        check(kept.hidden && kept.mode === 'pick' && kept.map === 4 && kept.run, `${tag}: Keep: the Margin run stays`);
        await ph.click('.mapb[data-map="9"]'); await ph.keyboard.press('Escape');
        check(await ph.isHidden('#leave') && await ph.evaluate(() => BugPath.ui.s.map === 4), `${tag}: Esc is Keep`);
        const loss0 = await ph.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1') || '{"games":{}}').games.bugpath || {}).played || 0);
        await ph.click('.mapb[data-map="9"]'); await ph.click('#leave-go');
        if (await mode(ph) === 'kit') await ph.click('#go');   // v1.123.0: the Garden picks 6 of 7 first
        const left = await ph.evaluate(() => ({ mode: BugPath.ui.mode, map: BugPath.ui.s.map, run: JSON.parse(localStorage.getItem('og.bugpath.v2')).run, played: (JSON.parse(localStorage.getItem('og.stats.v1')).games.bugpath || {}).played }));
        check(left.mode === 'play' && left.map === 9 && left.run && left.run.map === 9 && left.played === loss0 + 1, `${tag}: Leave: Hose Line starts, Margin counts as a loss (played ${loss0} -> ${left.played})`);
        // after a win: 'Next: <stage>' and Home
        await ph.evaluate(() => { const s = BugPath.ui.s; s.wave = s.waves - 1; BugPath.ui.start(); s.queue = []; s.bugs = []; BugPath.ui.step(2); });
        check(await mode(ph) === 'over' && (await ph.textContent('#go')) === 'Next: Mole Hill' && (await ph.textContent('#again')) === 'Home', `${tag}: a win: 'Next: Mole Hill' and Home`);
        await ph.click('#again');
        check(await ph.evaluate(() => !document.getElementById('cont') && document.getElementById('home').classList.contains('fill') === !matchMedia('(prefers-reduced-motion: reduce)').matches), `${tag}: back Home after a win: no Continue card, the stars fill again`);
        if (RM !== 'reduce') { await ph.evaluate(() => scrollTo(0, 0)); await ph.waitForTimeout(2000); await ph.screenshot({ path: path.join(OUT, `home-${W}.png`), fullPage: true }); }
        await ch.close();
      }
    }

    // ---- v1.120.0 the tower menus on the board (design bug-path-2/tower-menu): A, a popover beside a tower (middle,
    // edge, corner): on the board, off the tower and the next-wave list, the arrow on the tower, under its size
    // budget; buy, fork pick, aim, sell; Esc / tap outside / tap again close; another tower moves it; the game runs.
    // B, the build ring on middle / edge / corner squares: on the board, off the square and the list. No page scroll.
    // Reduced motion: no pop, no coins. Shots: offline-apps-design/bug-path-2/tower-menu/build/.
    for (const W of [390, 320]) {
      for (const RM of ['no-preference', 'reduce']) {
        if (RM === 'reduce' && W === 320) continue;
        const { context: cm, page: pm } = await newPage(W, { reducedMotion: RM });
        await pm.addInitScript(() => { if (sessionStorage.getItem('seededM')) return; sessionStorage.setItem('seededM', '1'); const b = {}; for (let m = 1; m <= 30; m++) b[m] = { won: 1, lives: 20, wave: 20 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null })); });
        await pm.goto(GAME);
        await pm.waitForSelector('.world', { state: 'attached' });
        const SHOT = (n) => path.join(SHOTS, `${n}-${W}${RM === 'reduce' ? '-reduced' : ''}.png`);
        // geometry of the open menu, board px: card / buttons, the tower or square, the list
        const geo = () => pm.evaluate(() => {
          const b = document.getElementById('board').getBoundingClientRect(), rel = (r) => ({ x: r.left - b.left - 2, y: r.top - b.top - 2, w: r.width, h: r.height });
          const nw = document.getElementById('nwl'), L = nw && !nw.hidden && nw.offsetWidth ? rel(nw.getBoundingClientRect()) : null;
          const card = document.querySelector('.tm-pop'), a = card && card.querySelector('.tm-arrow');
          return { card: card && rel(card.getBoundingClientRect()), arrow: a && rel(a.getBoundingClientRect()), btns: [...document.querySelectorAll('.tm-rb')].map((e) => rel(e.getBoundingClientRect())),
            L, bw: BugPath.ui.tile * BugPath.ui.s.cols, bh: BugPath.ui.tile * BugPath.ui.s.rows, z: BugPath.ui.tile, sm: document.getElementById('tmenu').classList.contains('sm'),
            role: (document.querySelector('#tmenu [role="dialog"]') || { getAttribute: () => '' }).getAttribute('aria-label'), focus: document.activeElement && document.activeElement.closest('#tmenu') ? 'menu' : document.activeElement && document.activeElement.id,
            scroll: document.documentElement.scrollHeight - innerHeight, pop: !!document.querySelector('#tmenu .pop'), budget: BugPathPlace.BUDGET };
        });
        const over = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
        const onBoard = (r, g) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= g.bw + 0.5 && r.y + r.h <= g.bh + 0.5;
        for (const m of [1, 6]) {
          await stage(pm, m); if (await mode(pm) === 'kit') await pm.click('#go');
          // v1.205.3 test flake (the first tap on map 6 at 390 reduced, about 1 run in 2 on a busy machine, branch and with
          // the tap fix off): let the new map settle (play mode, the board the same size and place for 2 frames) first
          await pm.waitForFunction(() => new Promise((ok) => { const b0 = JSON.stringify(document.getElementById('board').getBoundingClientRect()); requestAnimationFrame(() => requestAnimationFrame(() => ok(BugPath.ui.mode === 'play' && JSON.stringify(document.getElementById('board').getBoundingClientRect()) === b0))); }));
          // squares: a middle one, one on an edge, one in a corner (all empty and buildable)
          const sqs = await pm.evaluate(() => {
            const s = BugPath.ui.s, ok = (c, r) => BugPath.canBuild(s, c, r, null, 'pin'), out = {};
            const pickNear = (c0, r0) => { let best = null, bd = 99; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (ok(c, r)) { const d = Math.abs(c - c0) + Math.abs(r - r0); if (d < bd) { bd = d; best = [c, r]; } } return best; };
            out.mid = pickNear((s.cols - 1) / 2, (s.rows - 1) / 2);
            out.corner = [[0, 0], [s.cols - 1, 0], [0, s.rows - 1], [s.cols - 1, s.rows - 1]].find((q) => ok(q[0], q[1])) || pickNear(0, 0);
            out.edge = [...Array(s.rows).keys()].map((r) => [0, r]).concat([...Array(s.rows).keys()].map((r) => [s.cols - 1, r])).find((q) => ok(q[0], q[1]) && q[1] > 1 && q[1] < s.rows - 2);
            out.low = [...Array(s.rows).keys()].reverse().map((r) => [0, r]).concat([...Array(s.rows).keys()].reverse().map((r) => [1, r])).find((q) => ok(q[0], q[1]));   // by the list (bottom left)
            return out;
          });
          await pm.evaluate(() => { const s = BugPath.ui.s; if (s.kit.indexOf('pin') < 0) s.kit[s.kit.length - 1] = 'pin'; s.gold = 9999; BugPath.ui.step(0); });
          for (const where of ['mid', 'edge', 'corner', 'low']) {
            const q = sqs[where]; if (!q) { check(false, `${W} ${RM} map ${m}: no ${where} square`); continue; }
            // B: the ring
            await tap(pm, q[0], q[1]);
            let g = await geo();
            const sq = { x: q[0] * g.z, y: q[1] * g.z, w: g.z, h: g.z };
            // round buttons: the centre keeps 24 px from the square and the list
            const off = (r, o) => { const x = r.x + r.w / 2, y = r.y + r.h / 2; return Math.hypot(x - Math.max(o.x, Math.min(o.x + o.w, x)), y - Math.max(o.y, Math.min(o.y + o.h, y))) >= 23.5; };
            const ringOk = g.btns.length >= 5 && g.btns.every((r) => onBoard(r, g) && off(r, sq) && !(g.L && !off(r, g.L)) && r.w >= 47.5);
            check(ringOk, `${W} ${RM} map ${m} ${where} (${q}): the ring: ${g.btns.length} buttons, 48 px, on the board, off the square and the list` + (ringOk ? '' : ' ' + JSON.stringify({ b: g.btns.map((r) => [r.x, r.y, r.w].map(Math.round)), L: g.L, sq })));
            check(g.role.startsWith('Build on') && g.focus === 'menu' && g.scroll <= 0, `${W} ${RM} map ${m} ${where}: the ring is a dialog, focus in it, no page scroll`);
            check(g.pop === (RM !== 'reduce'), `${W} ${RM} map ${m} ${where}: ${RM === 'reduce' ? 'reduced motion: no pop' : 'the ring pops open'}`);
            if (m === 1) await pm.screenshot({ path: SHOT(`ring-${where}`) });
            const coins0 = await pm.evaluate(() => document.querySelectorAll('.bp-coin').length);
            await pm.click('.tm-rb[data-k="pin"]'); await pm.click('.tm-rb[data-k="pin"]');
            const coins = await pm.evaluate(() => document.querySelectorAll('.bp-coin').length);
            check(await pm.evaluate(([c, r]) => !!BugPath.towerAt(BugPath.ui.s, c, r), q) && (RM === 'reduce' ? coins === 0 : coins > coins0), `${W} ${RM} map ${m} ${where}: built a Pin` + (RM === 'reduce' ? ', no coin fly' : ', coins fly to it'));
            // A: the popover on that tower
            await tap(pm, q[0], q[1]);
            g = await geo();
            const ac = { x: g.arrow.x + g.arrow.w / 2, y: g.arrow.y + g.arrow.h / 2 }, B = g.sm ? g.budget.narrow : g.budget.wide;
            // the tip is by the tower, or the card slid past the list and the gap to the tower is over the list
            const gap = { x: Math.min(ac.x, sq.x + sq.w / 2), y: Math.min(ac.y, sq.y + sq.h / 2), w: Math.abs(ac.x - sq.x - sq.w / 2) + 1, h: Math.abs(ac.y - sq.y - sq.h / 2) + 1 };
            const near = (ac.x >= sq.x - 12 && ac.x <= sq.x + sq.w + 12 && ac.y >= sq.y - 12 && ac.y <= sq.y + sq.h + 12) || (!!g.L && over(gap, g.L));
            check(g.card && onBoard(g.card, g) && !over(g.card, sq) && !(g.L && over(g.card, g.L)), `${W} ${RM} map ${m} ${where}: the popover is on the board, off the tower and the list (${JSON.stringify(g.card)})`);
            check(near && (Math.abs(ac.x - (sq.x + sq.w / 2)) <= sq.w / 2 + 1 || Math.abs(ac.y - (sq.y + sq.h / 2)) <= sq.h / 2 + 1), `${W} ${RM} map ${m} ${where}: its arrow points at the tower`);
            check(g.card.w <= B.w + 0.5 && g.card.h <= B.h + 0.5 && g.sm === (W === 320), `${W} ${RM} map ${m} ${where}: inside its size budget (${Math.round(g.card.w)} x ${Math.round(g.card.h)} of ${B.w} x ${B.h})`);
            check(g.role === 'Pin, level 1 of 3' && g.focus === 'menu' && g.scroll <= 0, `${W} ${RM} map ${m} ${where}: a dialog 'Pin, level 1 of 3', focus in it, no page scroll`);
            if (m === 1) await pm.screenshot({ path: SHOT(`pop-${where}`) });
            // buy (one tap), the fork pick, aim, then Esc closes and gives focus back to the board
            const [gold0, uc] = await pm.evaluate(([c, r]) => [BugPath.ui.s.gold, BugPath.upCost(BugPath.towerAt(BugPath.ui.s, c, r), BugPath.ui.s)], q);
            await pm.click('#up');
            check(await pm.evaluate(([c, r, g0, u]) => BugPath.towerAt(BugPath.ui.s, c, r).lvl === 1 && BugPath.ui.s.gold === g0 - u, [q[0], q[1], gold0, uc]) && (await pm.textContent('#live')).includes('Quick Pins'), `${W} ${RM} map ${m} ${where}: Upgrade: one tap buys (${uc} gold), said in aria-live`);
            g = await geo();
            const B2 = g.sm ? g.budget.narrow : g.budget.wide;
            check(await pm.locator('.fcard').count() === 2 && onBoard(g.card, g) && !over(g.card, sq) && !(g.L && over(g.card, g.L)) && g.card.h <= B2.h + 0.5, `${W} ${RM} map ${m} ${where}: the A/B pick card fits the same rules (${Math.round(g.card.h)} px)`);
            if (m === 1 && where === 'mid') await pm.screenshot({ path: SHOT('pop-fork') });
            await pm.click('#fork-b');
            check(await pm.evaluate(([c, r]) => BugPath.towerAt(BugPath.ui.s, c, r).fork === 'b', q), `${W} ${RM} map ${m} ${where}: fork B picked`);
            await pm.click('.aimb[data-aim="s"]');
            check(await pm.evaluate(([c, r]) => BugPath.towerAt(BugPath.ui.s, c, r).aim === 's', q), `${W} ${RM} map ${m} ${where}: Shoot first: Strongest`);
            await pm.keyboard.press('Escape');
            check(await pm.evaluate(() => BugPath.ui.sel === null && BugPath.ui.mode === 'play' && document.activeElement.id === 'board') && await pm.isHidden('#tmenu'), `${W} ${RM} map ${m} ${where}: Esc closes it (no pause), focus back on the board`);
          }
          // tap outside closes; tap the tower again closes; another tower moves it; the game runs with it open
          const [a, b] = [sqs.mid, sqs.corner];
          await tap(pm, a[0], a[1]);
          await pm.click('#speed'); await pm.click('#speed'); await pm.click('#speed');   // (review fix 3: 1x, 2x, 3x, back to 1x)
          check(await pm.evaluate(() => BugPath.ui.sel === null), `${W} ${RM} map ${m}: a tap outside the board closes the menu`);
          await tap(pm, a[0], a[1]); await tap(pm, a[0], a[1]);
          check(await pm.evaluate(() => BugPath.ui.sel === null), `${W} ${RM} map ${m}: a tap on the tower again closes it`);
          await tap(pm, a[0], a[1]); await tap(pm, b[0], b[1]);
          check(await pm.evaluate(([c, r]) => { const s = BugPath.ui.sel; return !!s && s.tower === BugPath.towerAt(BugPath.ui.s, c, r); }, b) && await pm.isVisible('.tm-pop'), `${W} ${RM} map ${m}: a tap on another tower moves the menu to it`);
          await pm.evaluate(() => BugPath.ui.start());
          const t0 = await time(pm); await pm.waitForTimeout(500);
          check(await time(pm) > t0 && await pm.isVisible('.tm-pop'), `${W} ${RM} map ${m}: the game keeps running with the menu open`);
          // the sell button: refund, the tower goes, the menu closes
          await pm.evaluate(() => { const s = BugPath.ui.s; s.bugs.length = 0; s.queue.length = 0; BugPath.ui.step(2); });
          const sel0 = await pm.evaluate(() => BugPath.ui.s.towers.length);
          if (!(await pm.isVisible('.tm-pop'))) await tap(pm, b[0], b[1]);
          await pm.click('#sell');
          check(await pm.evaluate((n) => BugPath.ui.s.towers.length === n - 1 && BugPath.ui.sel === null, sel0) && (await pm.textContent('#live')).includes('Sold for'), `${W} ${RM} map ${m}: Sell: the tower goes, the menu closes`);
          await pm.evaluate(() => { BugPath.ui.s.over = true; BugPath.ui.setMode('pick'); });
        }
        await cm.close();
      }
    }
    // ---- reduced motion ----
    {
      const { context: c2, page: q } = await newPage(390, { reducedMotion: 'reduce' });
      await q.goto(GAME);
      await q.waitForSelector('#board', { state: 'attached' });
      await stage(q, 1);
      await q.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; BugPath.build(s, 'ink', 2, 2); BugPath.build(s, 'glue', 2, 4); BugPath.ui.start(); BugPath.ui.step(60); });
      check(await q.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches && BugPath.ui.s.running), 'reduced motion: the game plays');
      const rq = await q.evaluate(() => {
        const U = BugPath.ui, s = U.s; BugPath.build(s, 'stamp', 2, 7); BugPath.build(s, 'stamp', 0, 2);
        let maxS = 0, kills = s.kills; for (let i = 0; i < 300 && s.running; i++) { U.step(1); U.tick(1 / 60); maxS = Math.max(maxS, Math.abs(U.fx.shake[0]) + Math.abs(U.fx.shake[1])); }
        return { shakes: U.fx.shakes, maxS, coins: document.querySelectorAll('.bp-coin').length, kills: s.kills - kills };
      });
      check(rq.shakes === 0 && rq.maxS === 0, `reduced motion: no shake (${rq.shakes} shakes, ${rq.maxS} px)`);
      check(rq.coins === 0 && rq.kills > 0, `reduced motion: no flying coins (${rq.kills} kills)`);
      await q.screenshot({ path: path.join(OUT, 'reduced-390.png') });
      await c2.close();
    }

    // ---- v1.123.0: Sell in one spot, Restart stage, star Crumbs, the Slingshot (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cv1, page: pv } = await newPage(W);
      await pv.goto(GAME); await pv.waitForSelector('#board', { state: 'attached' });
      await pv.evaluate(() => localStorage.clear()); await pv.reload(); await pv.waitForSelector('#board', { state: 'attached' });
      // 1. Sell: the same box (from the card's bottom-right corner) on every card state; never where Upgrade or a fork card is
      await stage(pv, 1); await pv.evaluate(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); });
      const rel = () => pv.evaluate(() => {
        const c = document.querySelector('#tmenu .tm-pop').getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { x: c.right - r.right, y: c.bottom - r.bottom, w: r.width, h: r.height }; };
        return { sell: box(document.getElementById('sell')), buy: [...document.querySelectorAll('#tmenu #up, #tmenu .fcard')].map(box) };
      });
      const hitR = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      for (const [k, c, r] of [['pin', 2, 2], ['ink', 4, 2]]) {
        await build(pv, c, r, k, true); const st = [await rel()]; await pv.screenshot({ path: SH('sell-' + k + '-l1') });
        await pv.click('#up'); await pv.waitForTimeout(200); st.push(await rel()); await pv.screenshot({ path: SH('sell-' + k + '-fork') });
        await pv.click('#fork-a'); await pv.waitForTimeout(200); st.push(await rel()); await pv.screenshot({ path: SH('sell-' + k + '-max') });
        const s0 = st[0].sell, same = st.every((q) => Math.abs(q.sell.x - s0.x) <= 1 && Math.abs(q.sell.y - s0.y) <= 1 && Math.abs(q.sell.w - s0.w) <= 1 && Math.abs(q.sell.h - s0.h) <= 1);
        check(same, `${W} ${k}: Sell sits in one spot on level 1, the fork pick and max (${st.map((q) => [q.sell.x, q.sell.y, q.sell.w, q.sell.h].map(Math.round).join('/')).join(' | ')})`);
        check(st.every((q) => q.buy.every((b) => !st.some((o) => hitR(b, o.sell)))) && s0.h >= 44 && s0.w >= 44, `${W} ${k}: no Upgrade or fork card ever sits where Sell is; Sell is 44 px+`);
        await pv.keyboard.press('Escape');
      }
      // 2. Restart stage: pause menu, confirm, wave 1 with the same loadout, no Crumbs, the saved run cleared
      const before = await pv.evaluate(() => { const s = BugPath.ui.s; s.wave = 3; s.gold = 77; s.lives = 14; BugPath.ui.setMode('play'); return { crumbs: BugPath.ui.save.crumbs, pay: BugPath.crumbsOf(s), map: s.map, best: JSON.stringify(BugPath.ui.save.best), kit: s.kit.join() }; });
      await pv.keyboard.press('p');
      const rb = await pv.locator('#restartp').boundingBox();
      check(await pv.isVisible('#restartp') && rb.height >= 44 && (await pv.textContent('#restartp')) === 'Restart stage', `${W}: the pause menu has Restart stage (44 px+: ${Math.round(rb.height)})`);
      await pv.click('#restartp');
      check(await pv.isVisible('#restart') && (await pv.textContent('#restart-h')) === 'Restart this stage?' && await pv.evaluate(() => document.activeElement.id) === 'restart-keep', `${W}: it asks 'Restart this stage?', focus on Keep playing`);
      check((await pv.textContent('#restart-t')).includes('This run pays ' + before.pay + ' crumbs, as leaving does.'), `${W}: the ask says what the run pays`);
      await pv.screenshot({ path: SH('restart-ask') });
      await pv.keyboard.press('Escape');
      check(await pv.isHidden('#restart') && await mode(pv) === 'paused' && await pv.evaluate(() => document.activeElement.id) === 'restartp', `${W}: Esc keeps the run (still paused, focus back on Restart stage)`);
      await pv.focus('#restartp'); await pv.keyboard.press('Enter'); await pv.focus('#restart-go'); await pv.keyboard.press('Enter');
      const after = await pv.evaluate(() => { const s = BugPath.ui.s, sv = JSON.parse(localStorage.getItem('og.bugpath.v2')); return { mode: BugPath.ui.mode, wave: s.wave, gold: s.gold, lives: s.lives, towers: s.towers.length, kit: s.kit.join(), crumbs: BugPath.ui.save.crumbs, best: JSON.stringify(BugPath.ui.save.best), run: sv.run && sv.run.wave, rt: sv.run && sv.run.towers.length }; });
      check(after.mode === 'play' && after.wave === 0 && after.gold === 180 && after.lives === 20 && after.towers === 0 && after.kit === before.kit, `${W}: restarted by keys: wave 1, 180 gold, 20 lives, no towers, the same loadout`);
      // Bug Path review bug 7: the run left pays like leaving it (it paid nothing before)
      const bA = JSON.parse(after.best)[before.map];
      check(before.pay > 0 && after.crumbs === before.crumbs + before.pay && bA && bA.wave >= 3 && after.run === 0 && after.rt === 0, `${W}: the run left pays its ${before.pay} crumbs (as leaving does), its best counts, the saved run is the fresh one (${after.crumbs - before.crumbs})`);
      // 3. star Crumbs: an old save gets its back pay once, Home shows what the stars still give
      await pv.evaluate(() => {
        BugPath.ui.s.over = true;   // so the pause on reload does not save this run over the seeded save
        const best = {}; [1, 2, 3, 4, 5].forEach((m) => { best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; });
        [6, 7].forEach((m) => { best[m] = { won: true, wave: 12, lives: 20 }; }); best[8] = { won: true, wave: 12, lives: 5 }; best[9] = { won: true, wave: 12, lives: 12 }; best[10] = { won: true, wave: 20, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 4, tree: {}, run: null }));
      });
      await pv.reload(); await pv.waitForSelector('#board', { state: 'attached' });
      const bp = await pv.evaluate(() => ({ t: document.getElementById('home-toast').textContent, c: BugPath.ui.save.crumbs, n: document.getElementById('crumbs-n').textContent, f: JSON.parse(localStorage.getItem('og.bugpath.v2')).starBack }));
      check(bp.t === 'Star bonus: +150 crumbs for your 27 stars' && bp.c === 154 && bp.n === '154' && bp.f === 1, `${W}: old save: '${bp.t}', 4 -> ${bp.c} crumbs, flag saved`);
      const hint = await pv.evaluate(() => ({ s8: (document.querySelector('.mapb[data-map="8"] .scr') || {}).textContent, s9: (document.querySelector('.mapb[data-map="9"] .scr') || {}).textContent, s7: !!document.querySelector('.mapb[data-map="7"] .scr'),
        w: (document.querySelector('.wmap[data-w="2"] .wcl') || {}).textContent, nl: document.querySelector('.wmap[data-w="2"] .nextl').textContent, lab: document.querySelector('.mapb[data-map="8"]').getAttribute('aria-label') }));
      check(hint.s8 === '+13' && hint.s9 === '+6' && !hint.s7 && hint.w === '+19 crumbs left' && hint.nl.includes('+19 crumbs for the 3 stars left') && hint.lab.includes('13 star crumbs left'), `${W}: Home: +13 / +6 under stages 8 / 9, none on a 3-star stage, '+19 crumbs left' (${hint.nl})`);
      await pv.evaluate(() => BugPathUI.showWorld(2));
      await pv.screenshot({ path: SH('home-stars') });
      await pv.reload(); await pv.waitForSelector('#board', { state: 'attached' });
      check(await pv.evaluate(() => BugPath.ui.save.crumbs === 154 && document.getElementById('home-toast').textContent === ''), `${W}: the back pay runs once`);
      // a 3-star win on Pond Edge (best 1 star): 2 NEW stars, Win +28, +2 new stars +13, Crumbs +41
      await stage(pv, 8, true);
      const kt = await pv.evaluate(() => ({ m: BugPath.ui.mode, ks: [...document.querySelectorAll('.kitb')].map((b) => b.dataset.k).join() }));
      check(kt.m === 'kit' && kt.ks === 'sprinkler,pin,ink,glue,lamp,stamp,sling,flytrap,factory,tack,pepper,sugar', `${W}: the loadout (Kitchen open too): the Slingshot after the Desk towers, pick 6 (${kt.m}: ${kt.ks})`);
      await pv.screenshot({ path: SH('garden-kit') });
      if (kt.m === 'kit') await pv.click('#go');
      await pv.evaluate(() => { const s = BugPath.ui.s; s.wave = s.waves - 1; BugPath.ui.start(); s.queue = []; s.bugs = []; s.lives = 20; BugPath.ui.step(2); });
      const win = await pv.evaluate(() => ({ m: BugPath.ui.mode, nw: document.querySelectorAll('#maps .ws.new').length, tags: [...document.querySelectorAll('#maps .newt')].map((e) => e.textContent).join(), on: document.querySelectorAll('#maps .ws.on').length,
        box: [...document.querySelectorAll('#maps .crbox p')].map((p) => p.textContent).join(' | '), live: document.getElementById('live').textContent, cr: BugPath.ui.save.crumbs, fly: window.BugPathUI.winFly, tot: document.getElementById('cr-tot').textContent }));
      check(win.m === 'over' && win.on === 3 && win.nw === 2 && win.tags === 'NEW,NEW', `${W}: the win: 3 stars, 2 tagged NEW`);
      check(await pv.evaluate(() => ['restartp', 'libp', 'helpp'].every((id) => !document.getElementById(id).offsetParent)), `${W}: the win panel shows no pause-only buttons (Restart stage, Library, How to play)`);
      check(win.box.startsWith('Win · 12 waves held+28 | +2 new stars+13 | Crumbs+') && win.tot === '+28' && win.cr === 154 + 41 && win.live.includes('3 stars, 2 new. 41 crumbs.'), `${W}: the Crumbs box (${win.box}), saved ${win.cr}, said aloud`);
      await pv.waitForTimeout(2600);
      const fl = await pv.evaluate(() => ({ fly: window.BugPathUI.winFly, tot: document.getElementById('cr-tot').textContent, left: document.querySelectorAll('.crfly').length }));
      check(fl.fly === 6 && fl.tot === '+41' && fl.left === 0, `${W}: 3 crumbs fly from each new star; the total counts up to +41 (${fl.fly} flew)`);
      await pv.screenshot({ path: SH('win-stars') });
      await pv.click('#again');
      check(await pv.evaluate(() => !document.querySelector('.mapb[data-map="8"] .scr')), `${W}: Pond Edge at 3 stars: no hint left`);
      // 4. the Slingshot: in the ring, its card, its fork pick, the Library
      await pv.evaluate(() => { BugPath.ui.save.kit = ['sling', 'pin', 'ink', 'lamp', 'stamp']; });
      await stage(pv, 6); if (await mode(pv) === 'kit') await pv.click('#go');
      await pv.evaluate(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); });
      const sq = await pv.evaluate(() => { const s = BugPath.ui.s; for (let r = 2; r < s.rows; r++) for (let c = 1; c < s.cols; c++) if (BugPath.canBuild(s, c, r)) return [c, r]; return null; });
      await tap(pv, sq[0], sq[1]);
      check(await pv.isVisible('.tm-rb[data-k="sling"]') && (await pv.getAttribute('.tm-rb[data-k="sling"]', 'aria-label')) === 'Slingshot, 70 gold', `${W}: the ring has the Slingshot, 70 gold`);
      await pv.click('.tm-rb[data-k="sling"]');
      check((await pv.textContent('.tm-cap')).includes('Anti-air'), `${W}: its caption: anti-air`);
      await pv.click('.tm-rb[data-k="sling"]'); await tap(pv, sq[0], sq[1]);
      check((await pv.textContent('#tmenu')).includes('Slingshot') && (await pv.textContent('#up')).includes('Strong Band'), `${W}: its card: Slingshot, Strong Band next`);
      await pv.click('#up'); await pv.waitForTimeout(200);
      check((await pv.textContent('#fork-a')).includes('Pebble Burst') && (await pv.textContent('#fork-b')).includes('Net Shot') && (await pv.getAttribute('#fork-b', 'aria-label')).includes('Net Shot, 90 gold'), `${W}: the pick: A Pebble Burst, B Net Shot (a net 1.5 s)`);
      await pv.screenshot({ path: SH('sling-fork') });
      await pv.click('#libt'); await pv.waitForTimeout(300);
      check(await pv.isVisible('#lib') && (await pv.textContent('#lib')).includes('Slingshot') && (await pv.textContent('#lib')).includes('Pebble Burst'), `${W}: the Library has the Slingshot card with its sides`);
      await pv.screenshot({ path: SH('sling-lib') });
      await cv1.close();
    }
    // reduced motion: the win shows its end state at once, nothing flies
    {
      const { context: cr1, page: pr1 } = await newPage(390, { reducedMotion: 'reduce' });
      await pr1.goto(GAME); await pr1.waitForSelector('#board', { state: 'attached' });
      await pr1.evaluate(() => { const best = {}; [1, 2, 3, 4, 5].forEach((m) => { best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; }); localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await pr1.reload(); await pr1.waitForSelector('#board', { state: 'attached' });
      check(await pr1.evaluate(() => BugPath.ui.save.crumbs === 0 && document.getElementById('home-toast').textContent === ''), 'a save with the flag: no back pay');
      await stage(pr1, 6); if (await mode(pr1) === 'kit') await pr1.click('#go');
      await pr1.evaluate(() => { const s = BugPath.ui.s; s.wave = s.waves - 1; BugPath.ui.start(); s.queue = []; s.bugs = []; s.lives = 20; BugPath.ui.step(2); });
      const rq = await pr1.evaluate(() => ({ fly: window.BugPathUI.winFly, tot: document.getElementById('cr-tot').textContent, n: document.querySelectorAll('#maps .ws.new').length, an: getComputedStyle(document.querySelector('#maps .ws.new')).animationName }));
      check(rq.fly === 0 && rq.tot === '+47' && rq.n === 3 && rq.an === 'none', `reduced motion: the win's end state at once (+47 = 28 + 19, 3 NEW, no pop, nothing flies) (${JSON.stringify(rq)})`);
      await pr1.screenshot({ path: path.join(SHOTS, 'win-reduced-390.png') });
      await cr1.close();
    }

    // ---- v1.124.0: water squares, the Bottle Cap, the Sniper (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cw, page: pw } = await newPage(W);
      await pw.goto(GAME); await pw.waitForSelector('#board', { state: 'attached' });
      const seed = (upTo, kit) => pw.evaluate(([n, k]) => { if (BugPath.ui.s) BugPath.ui.s.over = true; const best = {}; for (let m = 1; m <= n; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: k })); }, [upTo, kit]);
      const UIq = (f) => pw.evaluate(f);
      // 1. the Garden: a Sprinkler picked marks the water squares it may use
      await seed(20, ['sprinkler', 'sniper', 'pin', 'ink', 'lamp', 'stamp']); await pw.reload(); await pw.waitForSelector('#board', { state: 'attached' });
      await stage(pw, 8); await UIq(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); });
      const sq = await UIq(() => { const s = BugPath.ui.s, out = { land: null, water: [] }; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { if (BugPath.waterSq(s, c, r)) out.water.push([c, r]); else if (!out.land && r > 2 && BugPath.canBuild(s, c, r)) out.land = [c, r]; } return out; });
      await tap(pw, sq.land[0], sq.land[1]); await pw.click('.tm-rb[data-k="sprinkler"]'); await pw.waitForTimeout(100);
      const marks = await UIq(() => window.BugPathUI.waterMarks);
      check(marks === sq.water.length && marks > 0 && (await pw.textContent('.tm-cap')).includes('Sprinkler'), `${W}: a Sprinkler picked: ${marks} water squares get a ring (of ${sq.water.length})`);
      await pw.screenshot({ path: SH('water-marks') });
      check(await pw.getAttribute('.tm-rb[data-k="sniper"]', 'class').then((c) => c.includes('no')) && (await pw.getAttribute('.tm-rb[data-k="sniper"]', 'aria-label')).includes('only in the Garage and the Roof'), `${W}: the Sniper in the Garden: in the ring, dimmed, says why`);
      await pw.click('.tm-rb[data-k="sniper"]'); await pw.click('.tm-rb[data-k="sniper"]');
      check(await UIq(() => !BugPath.ui.s.towers.some((t) => t.k === 'sniper')), `${W}: a second tap does not build it`);
      await pw.keyboard.press('Escape');
      // 2. a water square: water towers and the Bottle Cap only; the cap, then a Pin on it; sell keeps the cap; sell the cap
      const [wc, wr] = sq.water[0];
      await tap(pw, wc, wr);
      const wr1 = await UIq(() => [...document.querySelectorAll('#tmenu .tm-rb')].map((b) => b.dataset.k || 'base:' + b.dataset.base).join());
      check(wr1 === 'sprinkler,base:cap', `${W}: a water square's ring: the water towers in the loadout and the Bottle Cap (${wr1})`);
      await pw.screenshot({ path: SH('water-ring') });
      await pw.click('.tm-rb[data-base="cap"]');
      check((await pw.textContent('.tm-cap')).includes('Bottle Cap') && /20\s/.test(await pw.textContent('.tm-cap')) && !!(await pw.$('.tm-cap .si-coin')), `${W}: the cap's caption: Bottle Cap, 20 gold`);
      const g0 = await UIq(() => BugPath.ui.s.gold);
      await pw.click('.tm-rb[data-base="cap"]'); await pw.waitForTimeout(100);
      const placed = await UIq(() => ({ gold: BugPath.ui.s.gold, ks: [...document.querySelectorAll('#tmenu .tm-rb')].map((b) => b.dataset.k || b.dataset.base).join() }));
      check(placed.gold === g0 - 20 && placed.ks.startsWith('sprinkler,pin,ink'), `${W}: the cap placed (-20 gold); the ring stays with every tower (${placed.ks})`);
      await pw.click('.tm-rb[data-k="pin"]'); await pw.click('.tm-rb[data-k="pin"]'); await tap(pw, wc, wr);
      check((await pw.textContent('#tmenu h3')).includes('on a Bottle Cap') && (await pw.textContent('#sell')).includes('cap stays'), `${W}: a Pin on the cap: its card says so; Sell keeps the cap`);
      await pw.screenshot({ path: SH('cap-card') });
      await pw.click('#sell'); await tap(pw, wc, wr);
      const sb = await UIq(() => ({ has: !!document.querySelector('.tm-rb.sellb'), lab: (document.querySelector('.tm-rb.sellb') || {}).getAttribute && document.querySelector('.tm-rb.sellb').getAttribute('aria-label') }));
      check(sb.has && sb.lab === 'Sell the Bottle Cap, +14 gold', `${W}: an empty cap: Sell base +14 in the ring (${sb.lab})`);
      const g1 = await UIq(() => BugPath.ui.s.gold); await pw.click('.tm-rb.sellb');
      check(await UIq(() => BugPath.ui.s.gold) === g1 + 14 && await UIq(() => Object.keys(BugPath.ui.s.bases).length === 0), `${W}: the cap sold for 14`);
      // 3. a Sprinkler on water: its card says the bonus
      await tap(pw, wc, wr); await pw.click('.tm-rb[data-k="sprinkler"]'); await pw.click('.tm-rb[data-k="sprinkler"]'); await tap(pw, wc, wr);
      check(W === 320 || (await pw.textContent('#tmenu')).includes('on water: push +0.3'), `${W}: a Sprinkler on water: 'on water: push +0.3' on its card`);
      await pw.screenshot({ path: SH('water-sprinkler') });
      await pw.keyboard.press('Escape');
      // 4. the Sniper on a Garage stage: one a map, Strongest, whole map, the aim line in a wave
      await seed(20, ['torch', 'fan', 'sniper', 'pin', 'ink', 'stamp']); await pw.reload(); await pw.waitForSelector('#board', { state: 'attached' });
      await stage(pw, 21); await UIq(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); });
      const two = await UIq(() => { const s = BugPath.ui.s, L = []; for (let r = 2; r < s.rows && L.length < 2; r++) for (let c = 0; c < s.cols && L.length < 2; c++) if (BugPath.canBuild(s, c, r, null, 'sniper')) L.push([c, r]); return L; });
      await build(pw, two[0][0], two[0][1], 'sniper', true);
      const card = await pw.textContent('#tmenu');
      check(card.includes('Sniper') && (W === 320 || card.includes('whole map')) && await pw.getAttribute('.aimb[data-aim="s"]', 'aria-pressed') === 'true', `${W}: the Sniper's card: whole map, Strongest on`);
      await pw.screenshot({ path: SH('sniper-card') });
      await pw.keyboard.press('Escape');
      await tap(pw, two[1][0], two[1][1]);
      check((await pw.getAttribute('.tm-rb[data-k="sniper"]', 'aria-label')).includes('one Sniper a map'), `${W}: a second Sniper: one a map`);
      await pw.keyboard.press('Escape');
      await UIq(() => { BugPath.ui.start(); BugPath.ui.step(40); });
      const aim = await UIq(() => window.BugPathUI.aimDrawn);
      check(aim === 1, `${W}: in a wave the Sniper's aim line and cross show (${aim})`);
      await pw.screenshot({ path: SH('sniper-aim') });
      await cw.close();
    }

    // ---- v1.146.0 the Factory (design bug-path-2/factory): the card, soldiers and flag, Move flag, hold, a fall and its
    // timer, the forks (Mixer's Mix chip, Candy Press mini cubes), the Library card (390 + 320, light) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cf, page: pf } = await newPage(W);
      await pf.goto(GAME); await pf.waitForSelector('#board', { state: 'attached' });
      const UIq = (f, a) => pf.evaluate(f, a);
      await UIq(() => { const best = {}; for (let m = 1; m <= 5; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: ['sprinkler', 'factory', 'pin', 'ink', 'lamp', 'sling'] })); });
      await pf.reload(); await pf.waitForSelector('#board', { state: 'attached' });
      check(await UIq(() => BugPath.owned(BugPath.ui.save).includes('factory')), `${W}: the Garden open: the Factory is owned`);
      await stage(pf, 6); await UIq(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); });
      check(await UIq(() => BugPath.ui.s.kit.includes('factory')), `${W}: the Factory in the loadout`);
      // two squares whose Factory would have a flag with at least 2 road squares in its ring, far apart
      const sqs = await UIq(() => { const s = BugPath.ui.s, L = []; for (let r = 2; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (!BugPath.canBuild(s, c, r, null, 'factory') || s.water[c + ',' + r]) continue; const t = { k: 'factory', c, r, lvl: 0, mods: s.mods }; if (BugPath.flagSquares(s, t).length >= 3 && !L.some((q) => Math.abs(q[0] - c) + Math.abs(q[1] - r) < 4)) L.push([c, r]); } return L.slice(0, 2); });
      await tap(pf, sqs[0][0], sqs[0][1]); await pf.click('.tm-rb[data-k="factory"]');
      check((await pf.textContent('.tm-cap')).includes('Factory'), `${W}: the build ring caption names the Factory`);
      await pf.click('.tm-rb[data-k="factory"]'); await tap(pf, sqs[0][0], sqs[0][1]);
      const card = await UIq(() => ({ t: document.getElementById('tmenu').textContent, flag: !!document.getElementById('flagt'), drawn: [window.BugPathUI.flagsDrawn, window.BugPathUI.soldiersDrawn], box: document.querySelector('.tm-pop').getBoundingClientRect().right <= innerWidth + 0.5 }));
      check(card.t.includes('Factory') && card.flag && card.box, `${W}: the Factory card: its name, Move flag, inside the screen`);
      check(card.drawn[0] === 1 && card.drawn[1] === 2, `${W}: a flag and 2 soldiers drawn (${card.drawn})`);
      await pf.screenshot({ path: SH('factory-card') });
      // Move flag: the road squares in its ring are marked; a tap moves the flag there
      await pf.click('#flagt'); await UIq(() => BugPath.ui.step(0));
      const fm = await UIq(() => { const t = BugPath.ui.s.towers.find((x) => x.k === 'factory'); const sq = BugPath.flagSquares(BugPath.ui.s, t); return { marks: window.BugPathUI.flagMarks, n: sq.length, to: sq.find((q) => q[0] !== t.flag.c || q[1] !== t.flag.r) }; });
      check(fm.marks === fm.n && fm.n >= 2, `${W}: Move flag marks the ${fm.n} road squares in the ring (${fm.marks})`);
      await pf.screenshot({ path: SH('factory-flag') });
      await tap(pf, fm.to[0], fm.to[1]);
      check(await UIq((q) => { const t = BugPath.ui.s.towers.find((x) => x.k === 'factory'); return t.flag.c === q[0] && t.flag.r === q[1] && !window.BugPathUI.flagT; }, fm.to), `${W}: the flag moved to the tapped square`);
      // hold: a tough Ant walks to the flag and stops; a soldier stands at it
      await UIq(() => { const U = BugPath.ui, s = U.s; U.start(); s.queue = []; s.bugs = []; const t = s.towers.find((x) => x.k === 'factory'), rd = t.rd[0];
        const b = { id: s.nextId++, t: 'ant', hp: 500, max: 500, d: Math.max(0, rd[1] - 1), path: rd[0], slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BugPath.posAt(s.paths[rd[0]], b.d); s.bugs.push(b); U.step(30); });
      const hold = await UIq(() => { const s = BugPath.ui.s, t = s.towers.find((x) => x.k === 'factory'); return { held: t.men.some((u) => u.hold === s.bugs[0]), hit: s.bugs[0].hp < 500, drawn: window.BugPathUI.soldiersDrawn }; });
      check(hold.held && hold.hit && hold.drawn === 2, `${W}: a held Ant stops at the flag and takes hits; 2 soldiers drawn (${JSON.stringify(hold)})`);
      await pf.screenshot({ path: SH('factory-hold') });
      // a fall: a boss beats one soldier; the 'back in' timer shows on the Factory, 1 soldier drawn
      await UIq(() => { const U = BugPath.ui, s = U.s, t = s.towers.find((x) => x.k === 'factory'); s.bugs[0].t = 'queen'; s.bugs[0].hp = s.bugs[0].max = 1e6; let n = 0; while (!t.men.some((u) => u.hp <= 0) && n++ < 200) U.step(1); U.step(2); });
      const fall = await UIq(() => { const t = BugPath.ui.s.towers.find((x) => x.k === 'factory'); return { down: t.men.filter((u) => u.hp <= 0).length, timer: window.BugPathUI.timersDrawn, drawn: window.BugPathUI.soldiersDrawn, rt: Math.max(...t.men.map((u) => u.rt)) }; });
      check(fall.down >= 1 && fall.timer === 1 && fall.drawn === 2 - fall.down && fall.rt > 0 && fall.rt <= 8, `${W}: a soldier falls: the back-in timer shows (${JSON.stringify(fall)})`);
      await pf.screenshot({ path: SH('factory-timer') });
      await UIq(() => { const s = BugPath.ui.s, t = s.towers.find((x) => x.k === 'factory'); s.bugs = []; t.men.forEach((u) => { if (u.hp <= 0) u.rt = 0.04; }); BugPath.ui.step(3); });
      check(await UIq(() => BugPath.ui.s.towers.find((x) => x.k === 'factory').men.every((u) => u.hp > 0)), `${W}: the soldier is back after his timer`);
      // forks: Drill Yard (3 soldiers), then Mixer: the Mix chip row; Ink picked
      await UIq(() => { BugPath.ui.s.running = false; BugPath.ui.s.over = false; BugPath.ui.step(0); });
      await tap(pf, sqs[0][0], sqs[0][1]); await pf.click('#up'); await UIq(() => BugPath.ui.step(0));
      check(await UIq(() => BugPath.ui.s.towers.find((x) => x.k === 'factory').men.length === 3), `${W}: Drill Yard: 3 soldiers`);
      if (!(await pf.$('#fork-a'))) await tap(pf, sqs[0][0], sqs[0][1]);
      const fk = await UIq(() => [...document.querySelectorAll('.fcard > b')].map((b) => b.textContent).join());
      check(fk === 'Mixer,Candy Press', `${W}: the fork pick: Mixer or Candy Press (${fk})`);
      await pf.screenshot({ path: SH('factory-fork') });
      await pf.click('#fork-a'); if (!(await pf.$('.mixb'))) await tap(pf, sqs[0][0], sqs[0][1]);
      const mx = await UIq(() => [...document.querySelectorAll('.mixb')].map((b) => b.textContent + ':' + b.getAttribute('aria-pressed')).join());
      check(mx === 'Water:true,Ink:false,Oil:false', `${W}: the Mix chips, Water on (${mx})`);
      await pf.click('.mixb[data-mix="ink"]');
      check(await UIq(() => BugPath.ui.s.towers.find((x) => x.k === 'factory').mix === 'ink') && await pf.getAttribute('.mixb[data-mix="ink"]', 'aria-pressed') === 'true', `${W}: Ink picked`);
      await pf.screenshot({ path: SH('factory-mixer') });
      await pf.keyboard.press('Escape');
      // Candy Press on a 2nd Factory: a mini cube on the road in a wave; a tap on it only says what it is
      await build(pf, sqs[1][0], sqs[1][1], 'factory', true); await pf.click('#up'); if (!(await pf.$('#fork-b'))) await tap(pf, sqs[1][0], sqs[1][1]); await pf.click('#fork-b'); await pf.keyboard.press('Escape');
      await UIq(() => { const U = BugPath.ui, s = U.s; U.start(); s.queue = []; s.bugs = []; const t = s.towers.filter((x) => x.k === 'factory')[1], rd = t.rd[0];
        const b = { id: s.nextId++, t: 'ant', hp: 1e6, max: 1e6, d: Math.max(0, rd[1] - 2.5), path: rd[0], slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 1e6, brT: 0 }; b.pos = BugPath.posAt(s.paths[rd[0]], b.d); s.bugs.push(b); U.step(170); });
      const mini = await UIq(() => { const c = BugPath.ui.s.towers.find((x) => x.mini); return { c: c ? [c.c, c.r] : null, drawn: window.BugPathUI.miniDrawn }; });
      check(mini.c && mini.drawn >= 1, `${W}: Candy Press: a mini cube drawn on the road (${JSON.stringify(mini)})`);
      await pf.screenshot({ path: SH('factory-press') });
      if (mini.c) { await tap(pf, mini.c[0], mini.c[1]); check(!(await UIq(() => BugPath.ui.sel)) && /mini cube/.test(await pf.textContent('#toast').catch(() => '')), `${W}: a tap on a mini cube opens no card, it says what it is`); }
      // the Library card: what it does, the stats, Good / Bad vs, the 5 tree rows
      await UIq(() => { BugPath.ui.setMode('paused'); BugPathLib.open({ tower: 'factory' }); });
      const lib = await UIq(() => ({ t: document.getElementById('lib').textContent.replace(/\s+/g, ' '), rows: document.querySelectorAll('#lib .ltree .vsc').length, wide: document.documentElement.scrollWidth <= innerWidth }));
      check(/What it does/.test(lib.t) && /Soldiers/.test(lib.t) && /Back in/.test(lib.t) && /Good vs/.test(lib.t) && lib.rows === 5 && /Tough Boots/.test(lib.t) && /Sugar Rush/.test(lib.t) && lib.wide, `${W}: the Library card: what it does, stats, 5 tree rows, no side scroll`);
      check(/Nurse/.test(lib.t) && /Mole|Weevil|Hopper/.test(lib.t), `${W}: Good vs Nurses, Bad vs diggers / hops`);
      await pf.screenshot({ path: SH('lib-factory'), fullPage: true });
      await UIq(() => BugPathLib.close());
      await cf.close();
    }

    // ---- v1.126.0: hidden bugs from the Kitchen on, the Magnifier, the light tower (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: ch, page: ph3 } = await newPage(W);
      await ph3.goto(GAME); await ph3.waitForSelector('#board', { state: 'attached' });
      await ph3.evaluate(() => { const best = {}; for (let m = 1; m <= 12; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: ['pin', 'ink', 'lamp', 'stamp'] })); });
      await ph3.reload(); await ph3.waitForSelector('#board', { state: 'attached' });
      await stage(ph3, 13);
      const big = await ph3.evaluate(() => { const U = BugPath.ui, s = U.s; s.gold = 9999; s.wave = BugPath.MAPS[13].waves.findIndex((w, i) => i >= 4 && w.reduce((n, g) => n + (BugPath.BUGS[g[0]].boss ? 0 : g[1]), 0) >= 10); U.step(0); return s.wave + 1; });
      const ls = await ph3.evaluate(() => ({ rows: document.querySelectorAll('#nwl .nw-row.hid .ey').length, lab: document.getElementById('nwl').getAttribute('aria-label'), next: document.getElementById('next').textContent }));
      check(ls.rows >= 1 && /hidden/.test(ls.lab) && (W === 320 || /hidden .*: a Lamp shows them/.test(ls.next)), `${W}: Stove wave ${big}: the list has a hidden row with a crossed eye; the tip names them`);
      await ph3.screenshot({ path: SH('hidden-list') });
      // Magnifier: in the ring on land (30, v1.140.1), then a Pin on it sees
      const sq = await ph3.evaluate(() => { const s = BugPath.ui.s; for (let r = 3; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r) && !BugPath.waterSq(s, c, r) && !s.split[c + ',' + r]) return [c, r]; });
      await tap(ph3, sq[0], sq[1]);
      await ph3.click('.tm-rb.bmenu');   // v1.128.0 land bases sit behind the Base button
      check(await ph3.isVisible('.tm-rb.base[data-base="mag"]') && (await ph3.getAttribute('.tm-rb.base[data-base="mag"]', 'aria-label')).startsWith('Magnifier (a base), 30 gold'), `${W}: the ring on land has the Magnifier, 30 gold`);
      await ph3.click('.tm-rb.base[data-base="mag"]'); await ph3.click('.tm-rb.base[data-base="mag"]');
      await ph3.click('.tm-rb[data-k="pin"]'); await ph3.click('.tm-rb[data-k="pin"]'); await tap(ph3, sq[0], sq[1]);
      check((await ph3.textContent('#tmenu h3')).includes('on a Magnifier') && (await ph3.textContent('#sell')).includes('magnifier stays') && await ph3.evaluate(() => BugPath.runStats(BugPath.ui.s, BugPath.ui.s.towers[0]).see === 1), `${W}: a Pin on a Magnifier: its card says so; it sees`);
      await ph3.screenshot({ path: SH('magnifier-card') });
      await ph3.keyboard.press('Escape');
      // a hidden bug on the board: faded with a dashed edge until seen
      const hd = await ph3.evaluate(() => { const U = BugPath.ui, s = U.s; U.start(); for (let i = 0; i < 400 && !s.bugs.some((b) => b.hid); i++) U.step(1); const n0 = window.BugPathUI.hidDrawn || 0; U.draw(); return { hid: s.bugs.some((b) => b.hid), drawn: (window.BugPathUI.hidDrawn || 0) - n0 }; });
      check(hd.hid && hd.drawn >= 1, `${W}: a hidden bug comes in and is drawn with its mark (${hd.drawn})`);
      await ph3.screenshot({ path: SH('hidden-board') });
      // tall grass (Flower Bed) and a window light square (Trunk Room): drawn; a Lamp on a window has light 2.6
      await ph3.evaluate(() => { BugPath.ui.s.over = true; const best = {}; for (let m = 1; m <= 15; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await ph3.reload(); await ph3.waitForSelector('#board', { state: 'attached' });
      await stage(ph3, 7);
      const gr = await ph3.evaluate(() => { const U = BugPath.ui, s = U.s, k = Object.keys(s.grass)[0].split(',').map(Number); BugPath.addBug(s, 'ant', 0, 1, 0); const b = s.bugs[0]; b.pos = [k[0] + 0.5, k[1] + 0.5]; U.draw(); return { n: Object.keys(s.grass).length, hid: BugPath.hiddenNow(s, b) }; });
      check(gr.n === 2 && gr.hid, `${W}: Flower Bed: 2 tall grass squares; an Ant in one is hidden`);
      await ph3.screenshot({ path: SH('grass') });
      await ph3.evaluate(() => { BugPath.ui.s.bugs.length = 0; BugPath.ui.setMode('pick'); });
      await stage(ph3, 16);
      const wq = await ph3.evaluate(() => { const s = BugPath.ui.s; s.gold = 9999; BugPath.ui.step(0); return Object.keys(s.win)[0].split(',').map(Number); });
      await build(ph3, wq[0], wq[1], 'lamp', true);
      check(W === 320 || (await ph3.textContent('#tmenu')).includes('2.6'), `${W}: a Lamp on a window square: light 2.6 (2.0 x 1.3)`);
      await ph3.screenshot({ path: SH('window-lamp') });
      await ch.close();
    }

    // ---- v1.127.0: places (spilled ink, stove ring and top, high shelf, wind vent, the turning wind), 390 + 320 ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: ce, page: pe } = await newPage(W);
      await pe.goto(GAME); await pe.waitForSelector('#board', { state: 'attached' });
      await pe.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: ['pin', 'ink', 'lamp', 'stamp', 'torch', 'fan'] })); });
      await pe.reload(); await pe.waitForSelector('#board', { state: 'attached' });
      const home = async () => { await pe.evaluate(() => { BugPath.ui.s.over = true; BugPath.ui.setMode('pick'); }); };
      // spilled ink on Two Gates
      await stage(pe, 3); await pe.evaluate(() => BugPath.ui.draw());
      check(await pe.evaluate(() => Object.keys(BugPath.ui.s.ink).length === 2), `${W}: Two Gates: 2 spilled ink squares`);
      await pe.screenshot({ path: SH('ink') });
      // the stove ring and top on Stove: the top's caption says its rule
      await home(); await stage(pe, 13);
      const top = await pe.evaluate(() => { const s = BugPath.ui.s; s.gold = 9999; BugPath.ui.step(0); return Object.keys(s.bsq).find((q) => s.bsq[q] === 'top').split(',').map(Number); });
      await tap(pe, top[0], top[1]);
      check((await pe.textContent('.tm-cap')).includes('Stove top') && await pe.evaluate(() => Object.keys(BugPath.ui.s.ring).length === 3), `${W}: Stove: 3 ring squares; the top's ring says 'Stove top'`);
      await pe.screenshot({ path: SH('stove') });
      await pe.keyboard.press('Escape');
      // a high shelf on Tool Wall: every tower costs 40 more there
      await home(); await stage(pe, 22);
      const sh = await pe.evaluate(() => { const s = BugPath.ui.s; s.gold = 9999; BugPath.ui.step(0); return Object.keys(s.bsq).find((q) => s.bsq[q] === 'shelf').split(',').map(Number); });
      await tap(pe, sh[0], sh[1]);
      check((await pe.getAttribute('.tm-rb[data-k="pin"]', 'aria-label')) === 'Pin, 90 gold' && (await pe.textContent('.tm-cap')).includes('High shelf'), `${W}: a high shelf: a Pin costs 90 there; the caption says why`);
      await pe.click('.tm-rb[data-k="pin"]'); await pe.click('.tm-rb[data-k="pin"]'); await tap(pe, sh[0], sh[1]);
      check(W === 320 || (await pe.textContent('#tmenu')).includes('2.7'), `${W}: the Pin on the shelf: range 2.7`);
      await pe.screenshot({ path: SH('shelf') });
      await pe.keyboard.press('Escape');
      // the Roof: vents drawn; the wind blows every 10 s
      await home(); await stage(pe, 28);
      const gw = await pe.evaluate(() => { const U = BugPath.ui, s = U.s; s.gold = 9999; U.start(); const g0 = window.BugPathUI.gustsSeen || 0; U.step(110); U.tick(0.3); return { vents: Object.values(s.bsq).filter((v) => v === 'vent').length, gusts: (window.BugPathUI.gustsSeen || 0) - g0 }; });
      check(gw.vents === 2 && gw.gusts === 1, `${W}: Slate Cross: 2 wind vents; the first gust at 5 s (${gw.gusts})`);
      await pe.screenshot({ path: SH('wind') });
      await ce.close();
    }

    // ---- v1.128.0: Flytrap, Sugar Cube, Candle, Honey Pot; the Base button and the Cork Coaster (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cn, page: pn5 } = await newPage(W);
      await pn5.goto(GAME); await pn5.waitForSelector('#board', { state: 'attached' });
      const seed5 = (kit) => pn5.evaluate((k) => { if (BugPath.ui.s) BugPath.ui.s.over = true; const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: k })); }, kit);
      const go5 = async (m, kit) => { await seed5(kit); await pn5.reload(); await pn5.waitForSelector('#board', { state: 'attached' }); await stage(pn5, m); await pn5.evaluate(() => { BugPath.ui.s.gold = 9999; BugPath.ui.step(0); }); };
      const land = () => pn5.evaluate(() => { const s = BugPath.ui.s; for (let r = 3; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r) && !BugPath.waterSq(s, c, r) && !s.split[c + ',' + r] && !BugPath.sqOf(s, c, r) && !(s.win && s.win[c + ',' + r]) && Object.keys(s.pathTiles).some((q) => { const [x, y] = q.split(',').map(Number); return Math.abs(x - c) <= 1 && Math.abs(y - r) <= 1; })) return [c, r]; });
      // the Garden: the Flytrap; the Base button opens the bases; a Pin on a Cork Coaster
      await go5(7, ['sprinkler', 'flytrap', 'pin', 'ink', 'lamp', 'stamp']);
      let q = await land(); await build(pn5, q[0], q[1], 'flytrap', true);
      check((await pn5.textContent('#tmenu')).includes('Flytrap') && await pn5.getAttribute('.aimb[data-aim="s"]', 'aria-pressed') === 'true', `${W}: a Flytrap: its card, on Strongest`);
      await pn5.screenshot({ path: SH('flytrap') }); await pn5.keyboard.press('Escape');
      q = await land(); await tap(pn5, q[0], q[1]);
      check(await pn5.isVisible('.tm-rb.bmenu'), `${W}: the ring on land has a Base button`);
      await pn5.click('.tm-rb.bmenu');
      const br = await pn5.evaluate(() => [...document.querySelectorAll('#tmenu .tm-rb')].map((b) => b.dataset.base || (b.classList.contains('bback') ? 'back' : b.dataset.k)).join());
      check(br === 'cork,mag,coin,heat,back', `${W}: the base ring: Cork Coaster, Magnifier, Coin Dish, Heat Pad, Back (${br})`);
      await pn5.screenshot({ path: SH('base-ring') });
      await pn5.click('.tm-rb.base[data-base="cork"]'); await pn5.click('.tm-rb.base[data-base="cork"]');
      await pn5.click('.tm-rb[data-k="pin"]'); await pn5.click('.tm-rb[data-k="pin"]'); await tap(pn5, q[0], q[1]);
      check((await pn5.textContent('#tmenu h3')).includes('on a Cork Coaster') && (W === 320 || (await pn5.textContent('#tmenu')).includes('2.5')), `${W}: a Pin on a Cork Coaster: range 2.5`);
      await pn5.screenshot({ path: SH('cork-card') }); await pn5.keyboard.press('Escape');
      // the Kitchen: a Sugar Cube on the road
      await go5(13, ['tack', 'pepper', 'sugar', 'pin', 'ink', 'lamp']);
      const rq = await pn5.evaluate(() => { const s = BugPath.ui.s; return Object.keys(s.pathTiles).map((k) => k.split(',').map(Number)).filter(([c, r]) => r > 2).find(([c, r]) => BugPath.canBuild(s, c, r, null, 'sugar')); });
      await tap(pn5, rq[0], rq[1]);
      check(await pn5.isVisible('.tm-rb[data-k="sugar"]'), `${W}: a road square's ring has the Sugar Cube`);
      await pn5.click('.tm-rb[data-k="sugar"]'); await pn5.click('.tm-rb[data-k="sugar"]'); await tap(pn5, rq[0], rq[1]);
      check(W === 320 || (await pn5.textContent('#tmenu')).includes('20 / 20'), `${W}: the cube's card: health 20 of 20`);
      await pn5.screenshot({ path: SH('sugar') }); await pn5.keyboard.press('Escape');
      // the Attic: a Candle
      await go5(18, ['lamp', 'mirror', 'candle', 'pin', 'ink', 'stamp']);
      q = await land(); await build(pn5, q[0], q[1], 'candle', true);
      check(W === 320 || /^1\s+\u00b7\s+1\.5\/s/.test(await pn5.textContent('#tmenu .tm-stat')), `${W}: a Candle: flame 1 (its range), burn 1.5/s on its card`);
      await pn5.screenshot({ path: SH('candle') }); await pn5.keyboard.press('Escape');
      // the Roof: a Honey Pot pays 20 at a wave held; one a map
      await go5(26, ['rod', 'barrel', 'honey', 'pin', 'ink', 'lamp']);
      q = await land(); await build(pn5, q[0], q[1], 'honey', true);
      check(W === 320 || /20\s+a wave/.test(await pn5.textContent('#tmenu')), `${W}: a Honey Pot: pays 20 a wave`);
      await pn5.keyboard.press('Escape');
      const hp = await pn5.evaluate(() => { const U = BugPath.ui, s = U.s, g0 = s.gold; U.start(); s.queue = []; s.bugs = []; U.step(2); return { got: s.gold - g0, wave: s.wave, paid: s.towers.find((t) => t.k === 'honey').paid }; });
      check(hp.paid === 20 && hp.got === 20 + 30, `${W}: a wave held: +30 wave gold and +20 from the pot (${hp.got})`);
      await pn5.screenshot({ path: SH('honey') });
      await cn.close();
    }

    // ---- v1.129.0: Swarm marks (loadout rows, Home badges, the HUD count) and the Library's Places tab (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cm, page: pm } = await newPage(W);
      await pm.goto(GAME); await pm.waitForSelector('#board', { state: 'attached' });
      await pm.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mk: { 5: 5, 6: 2 }, kit: ['sprinkler', 'pin', 'ink', 'lamp', 'stamp', 'sling'] })); });
      await pm.reload(); await pm.waitForSelector('.world', { state: 'attached' });
      const hm = await pm.evaluate(() => ({ desk: [...document.querySelectorAll('.wc-1 .mkd')].map((e) => e.textContent).join(','), max: !!document.querySelector('.wc-1 .mapb[data-map="5"] .mkd.max'),
        g: (document.querySelector('.wc-2 .wmk') || {}).textContent, roof: (document.querySelector('.wc-6 .wmk.off') || {}).textContent }));
      check(hm.desk === '\u25c6,\u25c6,\u25c6,\u25c6,\u25c65' && hm.max && hm.g === '\u25c6 Marks 2/25' && hm.roof === 'Marks: win stage 5', `${W}: Home: a mark badge a stage (5 = the max badge), a world total, the Roof still locked (${JSON.stringify(hm)})`);
      await pm.waitForTimeout(2500); await pm.evaluate(() => document.querySelector('.wc-1').scrollIntoView()); await pm.waitForTimeout(300); await pm.screenshot({ path: SH('home-marks') });   // after the cards rise in
      await stage(pm, 7, true);
      const k0 = await pm.evaluate(() => ({ mode: BugPath.ui.mode, rows: document.querySelectorAll('.mkb').length, h: Math.min(...[...document.querySelectorAll('.mkb')].map((b) => b.getBoundingClientRect().height)), say: document.querySelector('.mkb[data-bit="1"] small').textContent }));
      check(k0.mode === 'kit' && k0.rows === 5 && k0.h >= 55 && k0.say === 'Bugs +3.6% health (bosses too)', `${W}: the loadout shows 5 mark rows, 56 px, the Garden's numbers (v1.144.0 MARK_K 0.45) (${JSON.stringify(k0)})`);
      await pm.click('.mkb[data-bit="1"]'); await pm.click('.mkb[data-bit="2"]');
      const k1 = await pm.evaluate(() => ({ on: [...document.querySelectorAll('.mkb[aria-pressed="true"]')].map((b) => b.dataset.bit).join(), sum: document.querySelector('.mksum').textContent, go: document.getElementById('go').textContent }));
      check(k1.on === '1,2' && k1.sum.includes('x1.4') && k1.go === 'Start \u00b7 2 marks', `${W}: 2 marks on: Crumbs x1.4, Start \u00b7 2 marks (${JSON.stringify(k1)})`);
      await pm.evaluate(() => document.querySelector('.mkg').scrollIntoView({ block: 'center' })); await pm.screenshot({ path: SH('loadout-marks') });
      await pm.click('#go');
      const r1 = await pm.evaluate(() => ({ mode: BugPath.ui.mode, mk: BugPath.ui.s.mk, hud: document.getElementById('mkhud').hidden ? '' : document.getElementById('mkhud').textContent, on: BugPath.ui.save.mkOn }));
      check(r1.mode === 'play' && r1.mk === 3 && r1.hud === '\u25c62' && r1.on && r1.on[2] === 3, `${W}: the run has the marks, the HUD shows \u25c62, the loadout keeps them (${JSON.stringify(r1)})`);
      await pm.screenshot({ path: SH('hud-marks') });
      // the Library: Places, 12 of 12 with every world open; a card with its rule, stages and towers
      await pm.evaluate(() => { BugPath.ui.setMode('paused'); BugPathLib.open({ tab: 'places' }); });
      const pl = await pm.evaluate(() => ({ tab: document.querySelector('.ltab[data-tab="places"]').textContent, n: document.querySelectorAll('#lib-body .ti[data-kind="place"]').length, lock: document.querySelectorAll('#lib-body .ti.lock').length }));
      check(pl.tab === 'Places 13' && pl.n === 13 && pl.lock === 0, `${W}: Library Places tab: 13 places (${JSON.stringify(pl)})`);
      await pm.screenshot({ path: SH('lib-places') });
      await pm.click('#lib-body .ti[data-k="ring"]');
      const pc = await pm.evaluate(() => ({ h: document.querySelector('.lcard .lh').textContent, rule: document.querySelector('.lcard .g.wide').textContent, st: document.querySelectorAll('.lcard .vsc').length, tw: [...document.querySelectorAll('.lcard .ti[data-kind="tower"]')].map((b) => b.dataset.k).join() }));
      check(pc.h.startsWith('Stove ring') && pc.rule.includes('burns 0.5 a second for 3 s') && pc.st === 3 && pc.tw === 'pepper,torch', `${W}: the Stove ring card: rule, 3 stages, Pepper and Torch (${JSON.stringify(pc)})`);
      await pm.screenshot({ path: SH('lib-place-card') });
      await cm.close();
    }
    // a locked world shows its places as '?' tiles (a new save: only the Desk)
    {
      const { context: cl, page: pl0 } = await newPage(390);
      await pl0.goto(GAME); await pl0.waitForSelector('#board', { state: 'attached' });
      const lk = await pl0.evaluate(() => { BugPathLib.open({ tab: 'places' }); return { tab: document.querySelector('.ltab[data-tab="places"]').textContent, open: [...document.querySelectorAll('#lib-body .ti[data-kind="place"]')].map((b) => b.dataset.k).join(), lock: document.querySelectorAll('#lib-body .ti.lock').length }; });
      check(lk.tab === 'Places 1' && lk.open === 'ink' && lk.lock === 12, `a new save: Places 1/13, the ink open, 12 '?' tiles (${JSON.stringify(lk)})`);
      await cl.close();
    }

    // ---- v1.130.0: boss escorts and auras, Elders, 7 new combos (banner, Library), a loop for each Place (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: cb, page: pb } = await newPage(W);
      await pb.goto(GAME); await pb.waitForSelector('#board', { state: 'attached' });
      await pb.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await pb.reload(); await pb.waitForSelector('.world', { state: 'attached' });
      // the board: Trunk Room (Attic 1) wave 10, an Elder Stag Beetle out first, his Beetles behind in his ring
      await stage(pb, 16);
      await pb.evaluate(() => { const s = BugPath.ui.s; s.wave = 9; s.lives = 999; BugPath.ui.start(); });
      await pb.evaluate(() => BugPath.ui.step(150));
      const bd = await pb.evaluate(() => { const s = BugPath.ui.s, st = s.bugs.find((b) => b.t === 'stag'); BugPath.ui.draw(); const U = window.BugPathUI;
        return { stag: !!st, elder: !!(st && st.elder), kind: st && BugPath.auraKind(st), q0: s.queue.length, inRing: s.bugs.filter((b) => b.aur && b.aur.shield).length, rings: U.ringsDrawn, icons: U.auraIconsDrawn, eld: U.eldersDrawn }; });
      check(bd.stag && bd.elder && bd.kind === 'shield' && bd.inRing >= 1 && bd.rings >= 1 && bd.icons >= 1 && bd.eld >= 1, `${W}: Trunk Room wave 10: an Elder Stag, his ring, Beetles in it with a shield badge, the gem crown (${JSON.stringify(bd)})`);
      await pb.screenshot({ path: SH('board-elder-stag') });
      // a new combo: the first-time banner once (save.cb), the toast
      const cbn = await pb.evaluate(() => { const s = BugPath.ui.s; s.fx.push({ k: 'combo', id: 'inkLamp', t: 0.3 }); BugPath.ui.step(1);
        const a = { cb: BugPath.ui.save.cb, toast: document.getElementById('toast').textContent };
        s.cmb = {}; s.fx.push({ k: 'combo', id: 'inkLamp', t: 0.3 }); BugPath.ui.step(1); a.cb2 = JSON.parse(localStorage.getItem('og.bugpath.v2')).cb; return a; });
      check(cbn.cb === 1 << 5 && cbn.toast === 'New combo: Ink + Lamp' && cbn.cb2 === 1 << 5, `${W}: a new combo shows its banner once and keeps a save bit (${JSON.stringify(cbn)})`);
      // the Library: 12 combos (all open), a new combo's card and loop
      await pb.evaluate(() => { BugPath.ui.setMode('paused'); BugPathLib.open({ tab: 'combos' }); });
      const cl = await pb.evaluate(() => ({ n: document.querySelectorAll('#lib-body .cti[data-kind="combo"]').length, lock: document.querySelectorAll('#lib-body .ti.lock').length, tab: document.querySelector('.ltab[data-tab="combos"]').textContent }));
      check(cl.n === 12 && cl.lock === 0 && cl.tab === 'Combos 12', `${W}: Library Combos: 12 open (${JSON.stringify(cl)})`);
      // every Place and every new combo draws its own loop (frames differ, enough drawn pixels), no errors
      const loops = await pb.evaluate(() => {
        const out = {}, ids = BugPathLib.places.map((p) => 'place:' + p.id).concat(BugPath.COMBOS.map((c) => 'combo:' + c.id));   // v1.140.2 all 12 combos
        const blank = (() => { BugPathLib.open({ place: 'ink' }); const c = document.getElementById('lib-cv'); return c.width * c.height; })();
        ids.forEach((id) => {
          const [kind, k] = id.split(':'); BugPathLib.open(kind === 'place' ? { place: k } : { combo: k });
          const c = document.getElementById('lib-cv'), g = c.getContext('2d'), sig = (t) => { BugPathLib.paintAt(t); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 0, n = 0; for (let i = 0; i < d.length; i += 16) { h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0; if (Math.abs(d[i] - 243) + Math.abs(d[i + 1] - 241) + Math.abs(d[i + 2] - 234) > 40) n++; } return [h, n]; };
          const a = sig(0.3), b = sig(1.3); out[k] = { moves: a[0] !== b[0], ink: Math.min(a[1], b[1]) };
        });
        BugPathLib.close(); return { out, blank };
      });
      const bad = Object.entries(loops.out).filter(([k, v]) => !v.moves || v.ink < 200).map(([k]) => k);
      check(Object.keys(loops.out).length === 25 && !bad.length, `${W}: 13 Places + 12 combos each draw their own moving loop (${bad.join(',') || 'all ok'})`);
      for (const pk of ['ink', 'shelf', 'tunnel', 'vent']) {
        await pb.evaluate((k) => { BugPathLib.open({ place: k }); BugPathLib.paintAt(1.3); }, pk);
        await pb.screenshot({ path: SH('lib-place-' + pk) });
      }
      await pb.evaluate(() => { BugPathLib.close(); BugPathLib.open({ combo: 'inkLamp' }); BugPathLib.paintAt(1.1); });
      await pb.screenshot({ path: SH('lib-combo-inklamp') });
      // a boss card: the aura line, and the Elder's
      await pb.evaluate(() => { BugPathLib.close(); BugPathLib.open({ bug: 'stag' }); BugPathLib.paintAt(0.8); });
      const ac = await pb.evaluate(() => ({ aura: (document.querySelector('.lcard .gb.aura .g') || {}).textContent || '', elder: (document.querySelector('.lcard .gb.elder .g') || {}).textContent || '' }));
      check(ac.aura.startsWith('Aura: Shield Wall') && ac.elder.includes('Elder Stag Beetle') && ac.elder.includes('every 3 s'), `${W}: the Stag card: Shield Wall, and the Elder line (${JSON.stringify(ac)})`);
      await pb.screenshot({ path: SH('lib-boss-stag') });
      await pb.evaluate(() => BugPathLib.close());
      await cb.close();
    }
    // reduced motion: a Place draws one still frame (no loop running)
    {
      const { context: cr0, page: pr0 } = await newPage(390, { reducedMotion: 'reduce' });
      await pr0.goto(GAME); await pr0.waitForSelector('#board', { state: 'attached' });
      const st = await pr0.evaluate(() => { BugPathLib.open({ place: 'ink' }); return { anim: BugPathLib.animating, frames: BugPathLib.frames, say: document.querySelector('.lanim .loop').textContent }; });
      check(!st.anim && st.frames === 1 && st.say.startsWith('still'), `reduced motion: a Place card draws one still frame (${JSON.stringify(st)})`);
      await cr0.close();
    }

    // ---- v1.140.1: the Library's Places are the board's own squares (one drawer, BugPathUI.drawPlace), 390 + 320 ----
    for (const W of [390, 320]) {
      const { context: cq, page: pq } = await newPage(W);
      await pq.goto(GAME); await pq.waitForSelector('#board', { state: 'attached' });
      await pq.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await pq.reload(); await pq.waitForSelector('.world', { state: 'attached' });
      const KIND = { ink: 'ink', water: 'water', grass: 'grass', tunnel: 'hole', ring: 'ring', top: 'top', shelf: 'shelf', swap: 'gate', win: 'win', bridge: 'bridge', vent: 'vent' };
      const sync = await pq.evaluate((KIND) => {
        const U = window.BugPathUI, out = { board: [], loop: [], tile: [] };
        // the board: a stage with each place draws it through the shared drawer
        Object.keys(KIND).forEach((id) => {
          const pl = BugPathLib.places.find((p) => p.id === id), m = BugPathLib.placeStages(pl).find((x) => { const v = BugPath.MAPS[x]; return id !== 'water' || (v.water && v.water.length); });
          U.placeKinds = {}; BugPath.ui.begin(m, ['pin']); BugPath.ui.draw(); BugPath.ui.draw();
          if (!(U.placeKinds[KIND[id]] > 0)) out.board.push(id + '@' + m);
        });
        BugPath.ui.setMode('paused');
        // each Library loop draws its place through the same drawer
        Object.keys(KIND).forEach((id) => { U.placeKinds = {}; BugPathLib.open({ place: id }); BugPathLib.paintAt(1.0); if (!(U.placeKinds[KIND[id]] > 0)) out.loop.push(id); });
        // each plain tile is the board's square, pixel for pixel: the same drawer on a fresh canvas
        BugPathLib.close(); BugPathLib.open({ tab: 'places' });
        ['ink', 'ring', 'top', 'shelf', 'vent', 'win', 'water', 'grass'].forEach((id) => {
          const c = document.querySelector('#lib-body canvas[data-icon="place:' + id + '"]'); if (!c) { out.tile.push(id + ':none'); return; }
          const r = document.createElement('canvas'); r.width = r.height = 60; const g = r.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
          const road = BugPathLib.places.find((p) => p.id === id).road;
          g.fillStyle = road ? '#e2d6bd' : '#f3f1ea'; g.fillRect(1, 1, 28, 28); g.strokeStyle = BugPathArt.colors().line; g.lineWidth = 1; g.strokeRect(1.5, 1.5, 27, 27);
          U.drawPlace(g, id, 2, 2, 26, { rm: 1, c: 1 }); if (id === 'grass') U.drawPlace(g, 'grass', 2, 2, 26, { rm: 1, c: 1, front: 1 });
          const a = c.getContext('2d').getImageData(0, 0, 60, 60).data, b = g.getImageData(0, 0, 60, 60).data; let diff = 0, ink = 0;
          for (let i = 0; i < a.length; i += 4) { if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) diff++; if (a[i + 3] > 0) ink++; }
          if (diff > 0 || ink < 2000) out.tile.push(id + ':' + diff + '/' + ink);
        });
        out.chips = document.querySelectorAll('#lib-body .pmark').length;
        BugPathLib.close(); return out;
      }, KIND);
      check(!sync.board.length, `${W}: the board draws all 11 place kinds with BugPathUI.drawPlace (${sync.board.join(',') || 'all ok'})`);
      check(!sync.loop.length, `${W}: every Library Places loop draws its square with the same drawer (${sync.loop.join(',') || 'all ok'})`);
      check(!sync.tile.length && sync.chips === 0, `${W}: Places tiles are the board's squares pixel for pixel, no colour chips (${sync.tile.join(',') || 'all ok'})`);
      await cq.close();
    }

    // ---- v1.140.2: every Library combo has its own loop drawn with the board's own drawers; tiles are board art, 390 + 320 ----
    for (const W of [390, 320]) {
      const { context: cx, page: px } = await newPage(W);
      await px.goto(GAME); await px.waitForSelector('#board', { state: 'attached' });
      await px.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await px.reload(); await px.waitForSelector('.world', { state: 'attached' });
      // which shared drawer each loop must use (a new combo without a loop fails the first check)
      const NEED = { oilFire: ['place:oil', 'dots'], wetFire: ['place:oil', 'dots'], oilFan: ['place:oil', 'dots'], rainAura: ['place:rain', 'aura:march', 'dots'], gluePep: ['cloud'],
        wetSpark: ['dots'], inkLamp: ['dots'], wetDrop: ['dots'] };
      const cs = await px.evaluate((NEED) => {
        const U = window.BugPathUI, out = { none: [], flat: [], need: [], tile: [], ids: BugPath.COMBOS.map((c) => c.id) };
        // the board itself: a Garage stage draws its oil squares and a Roof stage its rain through the same drawer
        const stage = (f) => BugPath.MAP_IDS.find((m) => f(BugPath.MAPS[m]));
        [['oil', stage((m) => m.oil && Object.keys(m.oil).length)], ['rain', stage((m) => m.rain && m.rain.length)]].forEach(([kd, m]) => {
          U.placeKinds = {}; BugPath.ui.begin(m, ['pin']); BugPath.ui.draw(); BugPath.ui.draw(); if (!(U.placeKinds[kd] > 0)) out.need.push('board:' + kd + '@' + m);
        });
        BugPath.ui.setMode('paused');
        out.ids.forEach((id) => {
          if (!BugPathLib.hasLoop(id)) { out.none.push(id); return; }
          U.placeKinds = {}; U.auraKinds = {}; U.cloudsDrawn = 0; U.dotsDrawn = 0;
          BugPathLib.close(); BugPathLib.open({ combo: id }); BugPathLib.paintAt(BugPathLib.still);
          if (BugPathLib.flat) out.flat.push(id);
          (NEED[id] || []).forEach((n) => {
            const [a, b] = n.split(':'), ok = a === 'place' ? U.placeKinds[b] > 0 : a === 'aura' ? U.auraKinds[b] > 0 : a === 'cloud' ? U.cloudsDrawn > 0 : U.dotsDrawn > 0;
            if (!ok) out.need.push(id + ':' + n);
          });
        });
        BugPathLib.close(); BugPathLib.open({ tab: 'combos' });
        out.chips = document.querySelectorAll('#lib-body .cmark').length;
        out.ids.forEach((id) => {
          const c = document.querySelector('#lib-body canvas[data-icon="combo:' + id + '"]'); if (!c) { out.tile.push(id + ':none'); return; }
          const d = c.getContext('2d').getImageData(0, 0, 60, 60).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) ink++;
          if (ink < 2000) out.tile.push(id + ':' + ink);
        });
        BugPathLib.close(); return out;
      }, NEED);
      check(cs.ids.length === 12 && !cs.none.length, `${W}: every combo id has its own loop (${cs.none.join(',') || 'all 12'})`);
      check(!cs.flat.length, `${W}: no combo loop draws a flat colour square (${cs.flat.join(',') || 'none'})`);
      check(!cs.need.length, `${W}: combo loops and the board use the shared drawers: oil, rain, aura ring, Pepper cloud, status dots (${cs.need.join(',') || 'all ok'})`);
      check(!cs.tile.length && cs.chips === 0, `${W}: combo tiles are board art on a canvas, no text chips (${cs.tile.join(',') || 'all ok'})`);
      await cx.close();
    }
    // ---- v1.140.2 Restart wave: pause menu mid-wave and the loss panel go back to the wave's start; a replay matches ----
    for (const W of [390, 320]) {
      const { context: cw0, page: pw } = await newPage(W);
      await pw.goto(GAME); await pw.waitForSelector('#board', { state: 'attached' });
      await pw.evaluate(() => localStorage.clear()); await pw.reload(); await pw.waitForSelector('#board', { state: 'attached' });
      const pre = await pw.evaluate(() => {
        BugPath.ui.begin(1, ['pin']); const s = BugPath.ui.s; let n = 0;
        for (let r = 0; r < s.rows && n < 3; r++) for (let c = 0; c < s.cols && n < 3; c++) if (BugPath.build(s, 'pin', c, r)) n++;
        BugPath.ui.setMode('play');
        const look = () => { const q = BugPath.ui.s; return JSON.stringify({ w: q.wave, run: q.running, g: q.gold, l: q.lives, t: q.towers.map((t) => [t.k, t.c, t.r, t.lvl, t.fork || 0, t.aim || 0]), list: BugPath.ui.waveList() }); };
        // the first run of wave 1, played on a copy (the engine is deterministic)
        const c1 = BugPath.cloneRun(s); BugPath.startWave(c1); let k = 0; while (c1.running && k++ < 20000) BugPath.step(c1, 0.05);
        window.__rw = { look, first: [c1.gold, c1.lives, c1.kills].join() };
        return look();
      });
      await pw.evaluate(() => { BugPath.ui.start(); BugPath.ui.step(120); });
      const mid = await pw.evaluate(() => ({ run: BugPath.ui.s.running, kills: BugPath.ui.s.kills }));
      await pw.keyboard.press('p');
      const rb = await pw.locator('#rewavep').boundingBox();
      check(mid.run && await pw.isVisible('#rewavep') && rb.height >= 44 && (await pw.textContent('#rewavep')) === 'Restart wave' && await pw.isVisible('#restartp'), `${W}: mid-wave the pause menu has Restart wave beside Restart stage (44 px+: ${Math.round(rb.height)})`);
      await pw.click('#rewavep');
      check(await pw.isVisible('#restart') && (await pw.textContent('#restart-h')) === 'Restart this wave?' && await pw.evaluate(() => document.activeElement.id) === 'restart-keep', `${W}: it asks 'Restart this wave?' first, focus on Keep playing`);
      await pw.screenshot({ path: path.join(SHOTS, `restart-wave-ask-${W}.png`) });
      await pw.click('#restart-go');
      const back = await pw.evaluate(() => ({ look: window.__rw.look(), mode: BugPath.ui.mode, run: JSON.parse(localStorage.getItem('og.bugpath.v2')).run }));
      check(back.mode === 'play' && back.look === pre && back.run && back.run.wave === 0 && back.run.towers.length === 3, `${W}: Restart wave: back at wave 1's start, same gold, lives, towers and next-wave list; the run save too`);
      const rep = await pw.evaluate(() => { BugPath.ui.start(); BugPath.ui.step(20000); const s = BugPath.ui.s; return [s.gold, s.lives, s.kills].join() + ' / ' + window.__rw.first; });
      check(rep.split(' / ')[0] === rep.split(' / ')[1], `${W}: the replayed wave ends as the first one did (${rep})`);
      // the loss panel: Restart wave there too; the save (Crumbs, best) goes back with the run
      const lost = await pw.evaluate(() => {
        const s = BugPath.ui.s, sv0 = JSON.stringify({ c: BugPath.ui.save.crumbs, b: BugPath.ui.save.best }); s.towers = [];
        BugPath.ui.start(); s.lives = 1; BugPath.ui.step(20000); return { mode: BugPath.ui.mode, over: s.over, sv0 };
      });
      check(lost.mode === 'over' && lost.over && await pw.isVisible('#rewavep'), `${W}: the loss panel offers Restart wave`);
      await pw.click('#rewavep'); await pw.click('#restart-go');
      const lb = await pw.evaluate(() => ({ mode: BugPath.ui.mode, s: [BugPath.ui.s.wave, BugPath.ui.s.lives, BugPath.ui.s.over ? 1 : 0, BugPath.ui.s.running ? 1 : 0].join(), sv: JSON.stringify({ c: BugPath.ui.save.crumbs, b: BugPath.ui.save.best }), run: !!BugPath.ui.save.run }));
      check(lb.mode === 'play' && lb.s === '1,20,0,0' && lb.sv === lost.sv0 && lb.run, `${W}: from the loss panel: wave 2's start with 20 lives; Crumbs, best and the run save as they were (${lb.s})`);
      // a challenge: a lost wave restarted is not a lost try (no extra hint, tries as before)
      const ch = await pw.evaluate(() => {
        for (let m = 1; m <= 29; m++) BugPath.ui.save.best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };   // (the challenge's towers are owned)
        BugPath.ui.beginChallenge(1); const s = BugPath.ui.s, l0 = JSON.stringify(BugPath.ui.save.chal || {});
        BugPath.ui.start(); s.lives = 1; BugPath.ui.step(20000); const l1 = JSON.stringify(BugPath.ui.save.chal || {});
        return { l0, l1, over: s.over };
      });
      await pw.click('#rewavep'); await pw.click('#restart-go');
      const ch2 = await pw.evaluate(() => ({ l: JSON.stringify(BugPath.ui.save.chal || {}), ch: BugPath.ui.s.ch, mode: BugPath.ui.mode }));
      check(ch.over && ch.l1 !== ch.l0 && ch2.l === ch.l0 && ch2.ch === 1 && ch2.mode === 'play', `${W}: a challenge wave restarted: still the challenge, its lost try taken back (${ch.l0} -> ${ch.l1} -> ${ch2.l})`);
      await cw0.close();
    }

    // reduced motion: a combo card draws one still frame
    {
      const { context: cr1, page: pr1 } = await newPage(390, { reducedMotion: 'reduce' });
      await pr1.goto(GAME); await pr1.waitForSelector('#board', { state: 'attached' });
      const st = await pr1.evaluate(() => { BugPathLib.open({ combo: 'oilFire' }); return { anim: BugPathLib.animating, frames: BugPathLib.frames, say: document.querySelector('.lanim .loop').textContent }; });
      check(!st.anim && st.frames === 1 && st.say.startsWith('still'), `reduced motion: a combo card draws one still frame (${JSON.stringify(st)})`);
      await cr1.close();
    }

    // ---- v1.131.1: tower icons on the Tower Tree (on top of each tower's tree) and on the loadout picks (390 + 320) ----
    for (const W of [390, 320]) {
      const SH = (n) => path.join(SHOTS, `${n}-${W}.png`);
      const { context: ci, page: pi } = await newPage(W);
      await pi.goto(GAME); await pi.waitForSelector('#board', { state: 'attached' });
      await pi.evaluate(() => { const best = {}; for (let m = 1; m <= 14; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 200, tree: {}, run: null, starBack: 1 })); });
      await pi.reload(); await pi.waitForSelector('.world', { state: 'attached' });
      const inked = (sel) => pi.evaluate((q) => [...document.querySelectorAll(q)].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; }), sel);
      await pi.click('#treeb');
      await pi.click('.ttab[data-br="ink"]');
      const tr = await pi.evaluate(() => ({ head: (document.querySelector('.trh b') || {}).textContent, n: document.querySelectorAll('.trh canvas[data-tic="ink"]').length }));
      const ti = await inked('.trh canvas[data-tic]');
      check(tr.head === 'Ink Pot' && tr.n === 1 && ti[0] > 80, `${W}: Tower Tree: the Ink Pot's icon on top of its tree (${JSON.stringify(tr)}, ${ti})`);
      await pi.screenshot({ path: SH('tree-icon') });
      await pi.click('.ttab[data-br="common"]');
      check(await pi.evaluate(() => !document.querySelector('.trh')), `${W}: the Common branch has no tower icon`);
      await pi.evaluate(() => BugPath.ui.setMode('pick')); await pi.waitForTimeout(200);
      await stage(pi, 13, true);
      const kt = await pi.evaluate(() => ({ mode: BugPath.ui.mode, b: document.querySelectorAll('.kitb').length, c: document.querySelectorAll('.kitb canvas[data-tic]').length, h: Math.min(...[...document.querySelectorAll('.kitb')].map((b) => b.getBoundingClientRect().height)) }));
      const ki = await inked('.kitb canvas[data-tic]');
      check(kt.mode === 'kit' && kt.b >= 8 && kt.c === kt.b && ki.every((n) => n > 80) && kt.h >= 44, `${W}: loadout: every pick shows its tower icon (${JSON.stringify(kt)})`);
      await pi.screenshot({ path: SH('kit-icons') });
      await ci.close();
    }

    // ---- v1.132.2: the Coin Dish pays +1 a kill (its tower's hits and damage over time) with a gold +1 pop; every tower card has a loop and full text ----
    {
      const { context: cq, page: pq } = await newPage(390);
      await pq.goto(GAME); await pq.waitForSelector('#board', { state: 'attached' });
      await pq.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, kit: ['lamp', 'mirror', 'pepper', 'pin', 'ink', 'candle'] })); });
      await pq.reload(); await pq.waitForSelector('.world', { state: 'attached' });
      await stage(pq, 16);
      // a Pepper Shaker on a Coin Dish by the road: its cloud kills pay +1 each, with a +1 pop
      const cp = await pq.evaluate(() => {
        const s = BugPath.ui.s; s.gold = 9999; s.lives = 999;
        const q = BugPath.posAt(s.paths[0], 6); let sp = null;
        for (let c = 0; c < s.cols && !sp; c++) for (let r = 0; r < s.rows && !sp; r++) if (BugPath.dist([c + 0.5, r + 0.5], q) < 1.6 && BugPath.canBase(s, 'coin', c, r)) sp = [c, r];
        BugPath.placeBase(s, 'coin', sp[0], sp[1]); BugPath.build(s, 'pepper', sp[0], sp[1]);
        s.running = true; s.wave = 1; s.queue = [{ t: 'snail', at: 1e9, scale: 1, path: 0 }];
        for (let i = 0; i < 4; i++) { const b = BugPath.addBug(s, 'ant', 5.4 + i * 0.25, 1, 0); b.hp = b.max = 1.2; }
        const g0 = s.gold, k0 = s.kills; window.BugPathUI.coinPlus = 0;
        for (let i = 0; i < 400 && s.kills - k0 < 4; i++) { s.bugs.forEach((b) => { if (b.d > 7) b.d = 5.4; }); BugPath.ui.step(1); }
        return { kills: s.kills - k0, coin: s.gold - g0 - (s.kills - k0) * BugPath.BUGS.ant.gold, pops: window.BugPathUI.coinPlus };
      });
      check(cp.kills === 4 && cp.coin === 4 && cp.pops === 4, `Coin Dish under a Pepper Shaker: 4 cloud kills pay +4 with 4 pops (${JSON.stringify(cp)})`);
      // every tower card: a moving loop (a tower with no loop fails), a Level 2 line with words, good and bad lines
      await pq.evaluate(() => BugPath.ui.setMode('paused'));
      const tc = await pq.evaluate(() => {
        const bad = [];
        Object.keys(BugPath.TOWERS).forEach((k) => {
          BugPathLib.open({ tower: k });
          const c = document.getElementById('lib-cv'), g = c.getContext('2d'), sig = (t) => { BugPathLib.paintAt(t); const d = g.getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 16) h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0; return h; };
          const moves = new Set([0.2, 0.7, 1.2, 1.7].map(sig)).size > 1;
          const l2 = [...document.querySelectorAll('.lcard .forkh')].map((p) => p.textContent).find((x) => x.startsWith('Level 2')) || '';
          const ln = document.querySelector('.lcard .lv2 .icl'), say = ln && (ln.textContent.trim() || ln.querySelector('.si')) ? 'ok' : '', gb = [...document.querySelectorAll('.lcard .gb .g, .lcard .gb .b')].map((x) => x.textContent.replace(/^(Good vs|Bad vs)/, '').trim());
          if (!moves) bad.push(k + ': no loop'); if (!say) bad.push(k + ': Level 2 line empty'); if (gb.some((x) => !x || x === '-')) bad.push(k + ': an empty good/bad box');
          const st4 = [...document.querySelectorAll('.lcard .st b, .lcard .sb b')].map((x) => x.textContent.trim()); if (st4.some((x) => x === '0' || x === '0 s')) bad.push(k + ': a 0 stat box');
        });
        BugPathLib.close(); return bad;
      });
      check(tc.length === 0, `every tower card has a moving loop, a Level 2 line and full good/bad text (${tc.join('; ') || 'all ' + 20})`);
      for (const k of ['sugar', 'candle', 'flytrap', 'honey']) { await pq.evaluate((x) => { BugPathLib.open({ tower: x }); BugPathLib.paintAt(1.0); }, k); await pq.screenshot({ path: path.join(SHOTS, 'lib-tower-' + k + '-390.png') }); }
      await pq.evaluate(() => BugPathLib.close());
      await cq.close();
    }

    // ---- v1.133.0: the support sides (b) on their Library cards and the tower menu ----
    {
      const { context: cs3, page: ps3 } = await newPage(390);
      await ps3.goto(GAME); await ps3.waitForSelector('#board', { state: 'attached' });
      await ps3.evaluate(() => { const best = {}; for (let m = 1; m <= 29; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await ps3.reload(); await ps3.waitForSelector('.world', { state: 'attached' });
      const sb = await ps3.evaluate(() => {
        const out = {};
        [['ink', 'Ink Well', '+100%'], ['mirror', 'Lens', '+0.3 range'], ['honey', 'Bee Keeper', '15% less']].forEach(([k, nm, say]) => {
          BugPathLib.open({ tower: k }); const b = document.querySelector('.lcard .lfk[data-side="b"]'); const t = b ? b.textContent : '';
          out[k] = t.includes(nm) && t.includes(say);
        });
        BugPathLib.close(); return out;
      });
      check(sb.ink && sb.mirror && sb.honey, `Library: the side B cards say Ink Well +100% (v1.155.0), Lens +0.3 range, Bee Keeper 15% less (${JSON.stringify(sb)})`);
      for (const k of ['ink', 'mirror', 'honey']) { await ps3.evaluate((x) => { BugPathLib.open({ tower: x }); BugPathLib.paintAt(0.8); document.querySelector('.lcard .lfk[data-side="b"]').scrollIntoView({ block: 'center' }); }, k); await ps3.screenshot({ path: path.join(SHOTS, 'support-' + k + '-390.png') }); }
      await ps3.evaluate(() => BugPathLib.close());
      await cs3.close();
    }

    // ---- v1.133.1: the Tower tree has 2 respecs: this branch only, and all (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: cr1, page: pr1 } = await newPage(W);
      await pr1.goto(GAME); await pr1.waitForSelector('#board', { state: 'attached' });
      await pr1.evaluate(() => { const best = {}; for (let m = 1; m <= 10; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 5, tree: { 'pin:0': 'a', 'pin:1': 'b', 'ink:0': 'a' }, run: null, starBack: 1 })); });
      await pr1.reload(); await pr1.waitForSelector('.world', { state: 'attached' });
      await pr1.click('#treeb'); await pr1.click('.ttab[data-br="pin"]');
      const lay = await pr1.evaluate(() => { const a = document.getElementById('respec-br').getBoundingClientRect(), b = document.getElementById('respec').getBoundingClientRect();
        return { br: document.getElementById('respec-br').textContent, all: document.getElementById('respec').textContent, side: Math.abs(a.top - b.top) < 2, stack: a.bottom <= b.top + 1, h: Math.min(a.height, b.height), fit: b.right <= innerWidth && a.left >= 0 }; });
      check(lay.br.startsWith('Respec Pin') && lay.all.startsWith('Respec all') && (lay.side || lay.stack) && lay.h >= 44 && lay.fit, `${W}: 2 respec buttons, ${lay.side ? 'side by side' : 'stacked'}, 44 px+ (${JSON.stringify(lay)})`);
      await pr1.screenshot({ path: path.join(SHOTS, `respec-${W}.png`), fullPage: true });
      await pr1.click('#respec-br');
      const ask = await pr1.textContent('#respec-br'), kept = await pr1.evaluate(() => Object.keys(BugPath.ui.save.tree).length);
      check(ask.includes('Tap again: +21') && kept === 3, `${W}: Respec Pin asks first: +21 crumbs (30 x 70%) (${ask}, ${kept} rows)`);
      await pr1.screenshot({ path: path.join(SHOTS, `respec-ask-${W}.png`), fullPage: true });
      await pr1.click('#respec-br');
      const done = await pr1.evaluate(() => ({ tree: BugPath.ui.save.tree, c: BugPath.ui.save.crumbs, dis: document.getElementById('respec-br').disabled, saved: JSON.parse(localStorage.getItem('og.bugpath.v2')).tree }));
      check(done.c === 26 && JSON.stringify(done.tree) === '{"ink:0":"a"}' && done.dis && JSON.stringify(done.saved) === '{"ink:0":"a"}', `${W}: the Pin rows back (+21), the Ink Pot row kept and saved, the Pin button off (${JSON.stringify(done)})`);
      await pr1.click('.ttab[data-br="common"]');
      check(await pr1.evaluate(() => document.getElementById('respec-br').disabled && document.getElementById('respec-br').textContent.startsWith('Respec Common')), `${W}: Common with nothing bought: its respec is off`);
      await pr1.click('#respec'); await pr1.click('#respec');
      check(await pr1.evaluate(() => Object.keys(BugPath.ui.save.tree).length === 0 && BugPath.ui.save.crumbs === 26 + 7), `${W}: Respec all: the rest back (+7)`);
      await cr1.close();
    }

    // ---- v1.135.0 the icon wording (design bug-path-2/stat-icons): short lines with icons, a long press, the Library's Bases tab and range preview (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: ci, page: pi } = await newPage(W);
      await pi.goto(GAME); await pi.waitForSelector('#board', { state: 'attached' });
      await pi.evaluate(() => { const best = {}; BugPath.MAP_IDS.forEach((m) => { best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 200, tree: { 'pin:0': 'a' }, run: null, starBack: 1 })); });
      await pi.reload(); await pi.waitForSelector('.world', { state: 'attached' });
      // the Tower tree: icon lines, the first upgrade line, the range preview; a long press shows the sentence
      await pi.click('#treeb'); await pi.click('.ttab[data-br="pin"]'); await pi.waitForTimeout(200);
      const tr = await pi.evaluate(() => ({ icl: document.querySelectorAll('#maps .side small.icl .si').length, trl: (document.querySelector('.trl') || {}).textContent || '', rng: document.querySelectorAll('#maps .rngp canvas').length, drawn: BugPathUI.rngDrawn || 0,
        lab: (document.querySelector('#maps .side') || { getAttribute: () => '' }).getAttribute('aria-label'), fit: document.documentElement.scrollWidth <= innerWidth }));
      check(tr.icl >= 4 && /^Level 2 /.test(tr.trl) && tr.rng === 1 && tr.drawn > 0 && /: /.test(tr.lab) && tr.fit, `${W}: tree: icon lines, the Level 2 line, the range preview drawn, the sentence in aria-label (${JSON.stringify(tr)})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-tree-${W}.png`), fullPage: true });
      await pi.locator('#maps .side small.icl').first().scrollIntoViewIfNeeded(); const lp = await pi.locator('#maps .side small.icl').first().boundingBox();
      await pi.mouse.move(lp.x + 5, lp.y + 5); await pi.mouse.down(); await pi.waitForTimeout(650);
      const bub = await pi.evaluate(() => { const b = document.querySelector('.lpb'), s = document.querySelector('#maps .side small.icl'); return { on: !!b && !b.hidden, t: b ? b.textContent : '', want: s.dataset.long, role: b && b.getAttribute('role') }; });
      const crumbs0 = await pi.evaluate(() => BugPath.ui.save.crumbs);
      await pi.mouse.up(); await pi.waitForTimeout(150);
      check(bub.on && bub.t === bub.want && bub.role === 'status' && await pi.evaluate((c) => BugPath.ui.save.crumbs === c, crumbs0), `${W}: a long press shows the full sentence (role=status); the tap that ends it buys nothing (${bub.t})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-long-${W}.png`) });
      const rs = await pi.evaluate(() => document.getElementById('respec').innerHTML);
      check(/si-crumb/.test(rs) && /\(70%\)/.test(rs), `${W}: Respec all shows the Crumbs back with the crumb icon`);
      // the Library: 5 short tabs that fit, the Bases tab, a tower card
      await pi.evaluate(() => BugPathLib.open({ tab: 'bases' })); await pi.waitForTimeout(150);
      const lb = await pi.evaluate(() => ({ tabs: [...document.querySelectorAll('.ltab')].map((b) => b.textContent), fit: [...document.querySelectorAll('.ltab')].every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth),
        tiles: [...document.querySelectorAll('#lib-body .ti[data-kind="base"]')].map((b) => b.dataset.k).join(), ic: document.querySelectorAll('#lib-body .ti[data-kind="base"] small .si').length, lock: document.querySelectorAll('#lib-body .ti.lock').length }));
      check(lb.tabs.join() === 'Towers 21,Bugs 32,Combos 12,Places 13,Bases 5,Icons 25' && lb.fit && lb.tiles === 'cap,cork,mag,coin,heat' && lb.ic >= 4 && lb.lock === 0, `${W}: Library: 6 short tabs fit (v1.151.0 Icons), Bases: 5 tiles with icon lines (${JSON.stringify(lb)})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-bases-${W}.png`) });
      await pi.click('#lib-body .ti[data-k="coin"]'); await pi.waitForTimeout(500);
      const bc = await pi.evaluate(() => ({ v: BugPathLib.view, anim: BugPathLib.animating, f: BugPathLib.frames, h: document.querySelector('.lcard .lh').textContent }));
      check(bc.v.card === 'base' && bc.v.k === 'coin' && bc.anim && bc.f > 3 && /Coin Dish/.test(bc.h), `${W}: the Coin Dish card plays its 2 s loop (${JSON.stringify(bc)})`);
      for (const k of ['cap', 'cork', 'mag', 'heat']) { const ok = await pi.evaluate((x) => { BugPathLib.open({ base: x }); return BugPathLib.paintAt(1); }, k); check(ok, `${W}: the ${k} card draws a frame`); }
      await pi.evaluate(() => { BugPathLib.open({ base: 'coin' }); BugPathLib.paintAt(1.4); }); await pi.screenshot({ path: path.join(SHOTS, `icons-base-card-${W}.png`) });
      await pi.evaluate(() => { BugPathLib.open({ tower: 'pin' }); BugPathLib.paintAt(0.4); }); await pi.waitForTimeout(150);
      const tc = await pi.evaluate(() => ({ st: document.querySelectorAll('.lcard .lstats .si').length, lv2: !!document.querySelector('.lcard .lv2 .icl'), rng: document.querySelectorAll('.lcard .rngp canvas').length, fk: document.querySelectorAll('.lcard .lfk .sls .icl').length,
        sr: (document.querySelector('.lcard .lfk .sr-only') || {}).textContent || '', fit: document.getElementById('lib').scrollWidth <= innerWidth }));
      check(tc.st >= 3 && tc.lv2 && tc.rng === 1 && tc.fk >= 2 && tc.sr.length > 10 && tc.fit, `${W}: the Pin card: stat icons, the Level 2 icon line, the range preview, fork lines (the sentence for screen readers) (${JSON.stringify(tc)})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-lib-card-${W}.png`) });
      await pi.evaluate(() => document.querySelector('.lcard .rngp').scrollIntoView({ block: 'center' })); await pi.screenshot({ path: path.join(SHOTS, `icons-range-${W}.png`) });
      await pi.evaluate(() => BugPathLib.close());
      // the board: the build ring caption and the tower popover (upgrade, then the fork cards one change a line)
      await pi.goto(GAME); await pi.waitForSelector('.mapb', { state: 'attached' });
      await stage(pi, 1); await tap(pi, 2, 2); await pi.click('.tm-rb[data-k="pin"]');
      const rc = await pi.evaluate(() => { const c = document.querySelector('#tmenu .tm-cap') || document.querySelector('#tmenu'); return { si: c.querySelectorAll('.si').length, sr: (c.querySelector('.sr-only') || {}).textContent || '' }; });
      check(rc.si >= 2 && rc.sr.length > 5, `${W}: the build ring caption: an icon line, the note for screen readers (${JSON.stringify(rc)})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-ring-${W}.png`) });
      await pi.click('.tm-rb[data-k="pin"]'); await tap(pi, 2, 2);
      await pi.evaluate(() => { BugPath.ui.s.gold = 999; BugPath.ui.step(0); });
      const up = await pi.evaluate(() => { const b = document.getElementById('up'); return { si: b.querySelectorAll('.si').length, lab: b.getAttribute('aria-label') }; });
      check(up.si >= 2 && /Upgrade to .+, \d+ gold: /.test(up.lab) && !/\{/.test(up.lab), `${W}: the Upgrade button: icon line, the words in aria-label (${up.lab})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-menu-up-${W}.png`) });
      await pi.click('#up');
      const fc = await pi.evaluate(() => [...document.querySelectorAll('.fcard')].map((b) => { const r = b.getBoundingClientRect(); return { n: b.querySelectorAll('.sls .icl').length, long: b.dataset.long, right: r.right, h: r.height }; }));
      check(fc.length === 2 && fc.every((f) => f.n >= 1 && f.long && f.right <= W && f.h >= 44), `${W}: the fork cards: one change a line, the sentence on a long press, they fit (${JSON.stringify(fc)})`);
      await pi.screenshot({ path: path.join(SHOTS, `icons-menu-fork-${W}.png`) });
      await ci.close();
    }

    // ---- v1.148.0 floor tips (design bug-path-2/floor-tips): the first-time card once a kind, a tapped special road
    // square's bubble, the build ring's 'Here' line for the picked tower; never over the next-wave list (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: cf, page: pf } = await newPage(W);
      await pf.goto(GAME); await pf.waitForSelector('#board', { state: 'attached' });
      await pf.evaluate(() => { const best = {}; BugPath.MAP_IDS.forEach((m) => { if (m <= 15) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await pf.reload(); await pf.waitForSelector('.mapb', { state: 'attached' });
      const card = () => pf.evaluate(() => { const e = document.getElementById('pnew'), n = document.getElementById('nwl'), t = document.getElementById('toast');
        const a = e && !e.hidden ? e.getBoundingClientRect() : null, b = n && !n.hidden ? n.getBoundingClientRect() : null, w = document.getElementById('board').getBoundingClientRect();
        return { on: !!a, rows: e ? [...e.querySelectorAll('.pnr')].map((r) => r.dataset.k + ':' + r.textContent) : [], icons: e ? e.querySelectorAll('canvas[data-place]').length : 0,
          clear: !a || !b || a.bottom <= b.top || a.top >= b.bottom, inBoard: !a || (a.top >= w.top && a.bottom <= w.bottom && a.left >= w.left && a.right <= w.right), toast: t.textContent, pt: JSON.parse(localStorage.getItem('og.bugpath.v2')).pt || 0 }; });
      const goStage = async (m) => { await pf.goto(GAME); await pf.waitForSelector('.mapb', { state: 'attached' }); await stage(pf, m); await pf.waitForTimeout(300); };
      await goStage(13);   // Stove: a stove ring (road) and stove tops (build squares)
      const c1 = await card();
      check(c1.on && c1.rows.length === 2 && /^ring:Stove ring.*burn 0\.5/.test(c1.rows[0]) && /^top:Stove top.*25% more often/.test(c1.rows[1]) && c1.icons === 2 && c1.clear && c1.inBoard && c1.toast === '' && c1.pt > 0,
        `${W}: floor tips: Stove opens with a card for its 2 new places, icon + line, inside the board, clear of the next-wave list (${JSON.stringify(c1)})`);
      await pf.screenshot({ path: path.join(SHOTS, `floor-card-${W}.png`) });
      // the bubble: a stove ring square (no road tower in the kit); the same tap closes the card and goes on to the board
      const ringSq = await pf.evaluate(() => Object.keys(BugPath.ui.s.ring)[0].split(',').map(Number));
      await tap(pf, ringSq[0], ringSq[1]);
      check(!(await card()).on, `${W}: floor tips: a tap on the board closes the card`);
      const bub = await pf.evaluate(() => { const e = document.querySelector('#tmenu .ptb'), n = document.getElementById('nwl'); const a = e && e.getBoundingClientRect(), b = n && !n.hidden ? n.getBoundingClientRect() : null;
        return { txt: e ? e.textContent : '', icon: !!(e && e.querySelector('canvas[data-place="ring"]')), clear: !a || !b || a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom, live: document.querySelector('[aria-live]') ? 1 : 0 }; });
      check(/^Stove ringBugs that cross it burn 0\.5 a second/.test(bub.txt) && bub.icon && bub.clear, `${W}: floor tips: a tap on a stove ring square shows its tip bubble, the same line (${bub.txt})`);
      await pf.screenshot({ path: path.join(SHOTS, `floor-bubble-${W}.png`) });
      await tap(pf, ringSq[0], ringSq[1]);
      check(!(await pf.evaluate(() => !!document.querySelector('#tmenu .ptb'))), `${W}: floor tips: a second tap closes the bubble`);
      // the ring: a stove top, Pepper picked: 'Here: +25% fire rate'; a Pin: nothing here
      const topSq = await pf.evaluate(() => { const s = BugPath.ui.s; return Object.keys(s.bsq).find((k) => s.bsq[k] === 'top' && !BugPath.towerAt(s, ...k.split(',').map(Number))).split(',').map(Number); });
      await tap(pf, topSq[0], topSq[1]);
      await pf.click('.tm-rb[data-k="pepper"]'); await pf.waitForTimeout(150);
      const rg = await pf.evaluate(() => { const c = document.querySelector('#tmenu .tm-cap'), n = document.getElementById('nwl'), a = c.getBoundingClientRect(), b = n && !n.hidden ? n.getBoundingClientRect() : null;
        return { txt: c.textContent, fx: (c.querySelector('.sqfx') || {}).textContent, clear: !b || a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom }; });
      check(/^Stove top: A Pepper Shaker or Torch here fires 25% more often/.test(rg.txt) && rg.fx === 'Here: +25% fire rate' && rg.clear, `${W}: floor tips: the ring on a stove top says what the picked Pepper Shaker gets (${rg.fx})`);
      await pf.screenshot({ path: path.join(SHOTS, `floor-ring-${W}.png`) });
      await pf.click('.tm-rb[data-k="tack"]'); await pf.waitForTimeout(150);
      check(await pf.evaluate(() => (document.querySelector('#tmenu .sqfx') || {}).textContent) === 'Here: nothing for a Tack', `${W}: floor tips: a Tack on a stove top gets nothing, and the ring says so`);
      // once ever: the Stove again shows no card; a stage with a new kind does (Sink: the ring is old news)
      await goStage(13);
      check(!(await card()).on, `${W}: floor tips: the card shows once a kind (Stove again: none)`);
      await goStage(3);   // Two Gates: spilled ink, new
      const c3 = await card();
      check(c3.on && c3.rows.length === 1 && /^ink:Spilled ink/.test(c3.rows[0]) && c3.clear && c3.inBoard, `${W}: floor tips: Two Gates: a card for the spilled ink only (${c3.rows})`);
      await pf.screenshot({ path: path.join(SHOTS, `floor-card-ink-${W}.png`) });
      await pf.click('#start'); await pf.waitForTimeout(150);
      check(!(await card()).on, `${W}: floor tips: the first wave closes the card`);
      await cf.close();
    }

    // ---- v1.159.0 rain-marks (design bug-path-2/rain-marks): Roof rain is a place (card before wave 1, bubble, ring),
    // the Wet drop under a bug, the blue x2 on a spark on a Wet bug (never announced), 'Wet bugs: x2' in the Lamp / Rod
    // ring, the Honey Pot's Paid / Profit / sell lines and its paid-out toast, the marks chip and its sheet, tree lines fit
    for (const W of [390, 320]) {
      const { context: cw, page: pw } = await newPage(W);
      await pw.goto(GAME); await pw.waitForSelector('#board', { state: 'attached' });
      await pw.evaluate(() => { const best = {}, mk = {}; BugPath.MAP_IDS.forEach((m) => { if (m <= 25) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; }); mk[1] = 3;
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, mk, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1, pt: 0 })); });
      await pw.reload(); await pw.waitForSelector('.mapb', { state: 'attached' });
      // the marks chip: it says what it counts; a tap opens the sheet (the Desk open, the Roof not yet)
      const chip = await pw.evaluate(() => { BugPathUI.showWorld(1); const a = document.querySelector('.wc-1 .wmk'), b = document.querySelector('.wc-6 .wmk'); const r = a.getBoundingClientRect();
        return { a: a.textContent, b: b.textContent, btn: a.tagName === 'BUTTON' && b.tagName === 'BUTTON', fit: r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth, label: a.getAttribute('aria-label') }; });
      check(chip.a === '\u25c6 Marks 3/25' && chip.b === 'Marks: win stage 5' && chip.btn && chip.fit && /3 of 25/.test(chip.label), `${W}: the world card's marks chip says Marks n/25, a button that fits (${JSON.stringify(chip)})`);
      await pw.evaluate(() => document.querySelector('.wc-1 .wmk').scrollIntoView({ block: 'center' }));
      await pw.screenshot({ path: path.join(SHOTS, `marks-chip-${W}.png`) });
      await pw.click('.wc-1 .wmk');
      const sh = await pw.evaluate(() => { const e = document.getElementById('mksheet'), t = e.textContent; return { on: !e.hidden, t, focus: document.activeElement.id, over: [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > innerWidth + 0.5).length }; });
      check(sh.on && sh.focus === 'mks-close' && !sh.over && /Thick Hide.*Swarm.*Elite Call.*Quick Feet.*Lean Purse/.test(sh.t) && /\u25c6 3\/25 is your best here: 5 marks x 5 stages/.test(sh.t) && /Pick your towers/.test(sh.t) && /\+20% a mark/.test(sh.t) && /\+5 crumbs a mark, once/.test(sh.t) && /Bugs \+/.test(sh.t),
        `${W}: the marks sheet: the 5 marks with their numbers, how to turn them on, the Crumbs, the best (${sh.t.slice(0, 160)})`);
      await pw.screenshot({ path: path.join(SHOTS, `marks-sheet-${W}.png`) });
      await pw.keyboard.press('Escape');
      check(await pw.evaluate(() => document.getElementById('mksheet').hidden && document.activeElement.classList.contains('wmk')), `${W}: Esc closes the marks sheet, focus back on the chip`);
      await pw.evaluate(() => BugPathUI.showWorld(6)); await pw.click('.wc-6 .wmk');
      check(/Not open yet\. Win stage 5, Storm Roof/.test(await pw.textContent('#mks-b')), `${W}: the Roof's chip: not open yet, win stage 5 (Storm Roof)`);
      await pw.click('#mks-close');
      // tree lines: every box's short line fits its button, every branch
      await pw.click('#treeb');
      const brs = await pw.evaluate(() => [...document.querySelectorAll('.ttab')].filter((b) => !b.disabled).map((b) => b.dataset.br));
      let over = [];
      for (const br of brs) { await pw.click(`.ttab[data-br="${br}"]`);
        over = over.concat(await pw.evaluate(() => [...document.querySelectorAll('.trow .side')].filter((b) => { const s = b.querySelector('small'), r = b.getBoundingClientRect(), q = s.getBoundingClientRect(); return b.scrollWidth > b.clientWidth + 1 || q.right > r.right + 0.5 || q.left < r.left - 0.5 || q.bottom > r.bottom + 0.5; }).map((b) => b.getAttribute('aria-label').split(':')[0]))); }
      check(brs.length === 22 && !over.length, `${W}: tree: no short line spills out of its box on any of ${brs.length} branches (${over.join(', ')})`);
      await pw.click('.ttab[data-br="common"]'); await pw.evaluate(() => [...document.querySelectorAll('.trow')][7].scrollIntoView({ block: 'center' }));
      await pw.screenshot({ path: path.join(SHOTS, `tree-common-${W}.png`) });
      await pw.click('#home-back');
      // the Roof: the rain card before wave 1
      await stage(pw, 26, true); await pw.evaluate(() => { [...document.querySelectorAll('#maps .kitb[aria-pressed="true"]:not(.req)')].forEach((b) => b.click()); });
      for (const k of ['lamp', 'honey', 'pin', 'ink']) if (!(await pw.$(`#maps .kitb[data-k="${k}"][aria-pressed="true"]`))) await pw.click(`#maps .kitb[data-k="${k}"]`);
      await pw.click('#go'); await pw.waitForTimeout(300);
      const rc = await pw.evaluate(() => { const e = document.getElementById('pnew'); return { on: !!e && !e.hidden, rows: e ? [...e.querySelectorAll('.pnr')].map((r) => r.dataset.k) : [], txt: e ? e.textContent : '', wave: BugPath.ui.s.wave, running: BugPath.ui.s.running, kit: BugPath.ui.s.kit.join() }; });
      check(rc.on && rc.rows.includes('rain') && /RainBugs here get Wet 3 s: sparks and bolts hit them x2, fire x\u00bd\./.test(rc.txt) && rc.wave === 0 && !rc.running, `${W}: Gutter Run opens with the rain card before wave 1 (${JSON.stringify(rc)})`);
      await pw.screenshot({ path: path.join(SHOTS, `rain-card-${W}.png`) });
      // a rain road square: its bubble; a rain build square: the ring says it, and Lamp / Rod say 'Wet bugs: x2'
      const sqs = await pw.evaluate(() => { const s = BugPath.ui.s, ks = Object.keys(s.wetSq); const rd = ks.find((k) => s.pathTiles[k] && !s.water[k] && BugPath.MAPS[26].rain.some((q) => { const [c, r] = k.split(',').map(Number); return c >= q[0] && c < q[0] + q[2] && r >= q[1] && r < q[1] + q[3]; }));
        const bd = ks.find((k) => !s.pathTiles[k] && !s.gutter[k] && BugPath.canBuild(s, ...k.split(',').map(Number), null, 'lamp')); return [rd.split(',').map(Number), bd.split(',').map(Number)]; });
      await tap(pw, sqs[0][0], sqs[0][1]);
      const rb = await pw.evaluate(() => { const e = document.querySelector('#tmenu .ptb'); return { txt: e ? e.textContent : '', icon: !!(e && e.querySelector('canvas')) }; });
      check(/^RainBugs here get Wet 3 s/.test(rb.txt) && rb.icon, `${W}: a tap on a rain road square: the Rain bubble (${rb.txt})`);
      await pw.screenshot({ path: path.join(SHOTS, `rain-bubble-${W}.png`) });
      await tap(pw, sqs[0][0], sqs[0][1]);
      await tap(pw, sqs[1][0], sqs[1][1]); await pw.click('.tm-rb[data-k="lamp"]'); await pw.waitForTimeout(150);
      const lr = await pw.evaluate(() => { const c = document.querySelector('#tmenu .tm-cap'); return { txt: c.textContent, wet: (c.querySelector('.wetx') || {}).textContent || '' }; });
      check(/^Rain: Bugs here get Wet/.test(lr.txt) && /Wet bugs: x2/.test(lr.wet), `${W}: the ring on a rain square: the rain line, and the Lamp's 'Wet bugs: x2' (${lr.txt.slice(0, 120)})`);
      await pw.screenshot({ path: path.join(SHOTS, `rain-ring-lamp-${W}.png`) });
      if (rc.kit.includes('rod')) { await pw.click('.tm-rb[data-k="rod"]'); await pw.waitForTimeout(150);
        check(/Wet bugs: x2/.test(await pw.evaluate(() => (document.querySelector('#tmenu .tm-cap .wetx') || {}).textContent || '')), `${W}: the Storm Rod in the ring: 'Wet bugs: x2'`); }
      else check(false, `${W}: the Roof kit has a Storm Rod (${rc.kit})`);
      await pw.click('.tm-rb[data-k="pin"]'); await pw.waitForTimeout(150);
      check(!(await pw.evaluate(() => !!document.querySelector('#tmenu .tm-cap .wetx'))), `${W}: a Pin in the ring: no Wet line`);
      await pw.keyboard.press('Escape');
      // the Wet drop and the blue x2 (live region unchanged)
      const wd = await pw.evaluate(() => { const U = BugPath.ui, s = U.s, b = BugPath.addBug(s, 'ant', 3, 1, 0); b.hp = b.max = 99; b.wetT = 3; const live = document.querySelector('#live, [aria-live="polite"]'); const l0 = live ? live.textContent : '';
        BugPath.hit(s, b, 1, 'spark', 0, false); U.step(1); U.draw && U.draw(); const f = U.fx; return { drops: f.wetDots, r: f.wetR, marks: f.wetLive, said: (live ? live.textContent : '') === l0 }; });
      check(wd.drops >= 1 && wd.r >= 5.5 && wd.marks.includes('x2') && wd.said, `${W}: a Wet bug shows its drop (r ${wd.r}), a spark on it pops a blue x2, nothing said (${JSON.stringify(wd)})`);
      await pw.waitForTimeout(60); await pw.screenshot({ path: path.join(SHOTS, `wet-x2-${W}.png`) });
      // the Honey Pot: Paid / Profit / waves left, the sell line; paid out: a toast, once
      const land = await pw.evaluate(() => { const s = BugPath.ui.s; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r, null, 'honey') && !s.wetSq[c + ',' + r]) return [c, r]; });
      await pw.evaluate(() => { BugPath.ui.s.gold = 999; }); await build(pw, land[0], land[1], 'honey', true);
      const hc = await pw.evaluate(() => document.getElementById('tmenu').textContent);
      check(/20\s*a wave \u00b7 Paid 0\/120 \u00b7 Profit \+40 \u00b7 6 waves left/.test(hc) && /Sell it once it has paid out: you keep half its cost \(40\)\./.test(hc), `${W}: the Honey Pot card: Paid 0/120, Profit +40, 6 waves left, sell for 40 (${hc.slice(0, 200)})`);
      await pw.screenshot({ path: path.join(SHOTS, `honey-card-${W}.png`) });
      await pw.keyboard.press('Escape');
      const ho = await pw.evaluate(() => { const U = BugPath.ui, s = U.s, t = s.towers.find((x) => x.k === 'honey'); t.paid = 100; s.bugs = []; U.start(); s.queue = []; s.bugs = []; U.step(3); const a = { toast: document.getElementById('toast').textContent, n: U.fx.honeyOut, paid: t.paid };
        U.start(); s.queue = []; s.bugs = []; U.step(3); a.n2 = U.fx.honeyOut; return a; });
      check(ho.paid === 120 && ho.toast === 'Honey Pot paid out. Sell it?' && ho.n === 1 && ho.n2 === 1, `${W}: a pot that pays out: the toast 'Honey Pot paid out. Sell it?', once (${JSON.stringify(ho)})`);
      await pw.screenshot({ path: path.join(SHOTS, `honey-toast-${W}.png`) });
      // the Library: the Rain card (its rule) and the Honey Pot card (Profit, sell)
      await pw.evaluate(() => { BugPath.ui.setMode('paused'); BugPathLib.open({ place: 'rain' }); BugPathLib.paintAt(1.5); });
      const lrn = await pw.evaluate(() => ({ t: document.querySelector('#lib .lcard').textContent, fit: document.querySelector('#lib .lcard').scrollWidth <= document.querySelector('#lib .lcard').clientWidth + 1 }));
      check(/Rain/.test(lrn.t) && /Wet 3 s/.test(lrn.t) && /x2 from sparks/.test(lrn.t) && /gutter/.test(lrn.t) && /Gutter Run/.test(lrn.t) && lrn.fit, `${W}: the Library's Rain card: the rule, its stages`);
      await pw.screenshot({ path: path.join(SHOTS, `lib-rain-${W}.png`) });
      await pw.evaluate(() => { BugPathLib.close(); BugPathLib.open({ tower: 'honey' }); BugPathLib.paintAt(1.0); });
      const lh = await pw.evaluate(() => document.querySelector('#lib .lcard').textContent); if (process.env.E2E_VERBOSE) console.log(lh);
      check(/Paid 0\/120 \u00b7 Profit \+40 in 6 waves \(Full Pot: 220 for 140\)/.test(lh) && /you keep half its cost \(40\)/.test(lh), `${W}: the Library's Honey Pot card: Paid 0/120, Profit +40, sell 40`);
      await pw.evaluate(() => document.querySelector('#lib .lcard .gb').scrollIntoView({ block: 'center' }));
      await pw.screenshot({ path: path.join(SHOTS, `lib-honey-${W}.png`) });
      await cw.close();
    }

    // ---- v1.136.0 kit aid: threat chips on the loadout (design bug-path-2/kit-aid; Hidden = Lamp or Magnifier) (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: ck, page: pk } = await newPage(W);
      await pk.goto(GAME); await pk.waitForSelector('#board', { state: 'attached' });
      const ST = await pk.evaluate(() => BugPath.MAP_IDS.find((m) => BugPath.MAPS[m].name === 'Stove')), LAWN = await pk.evaluate(() => BugPath.MAP_IDS.find((m) => BugPath.MAPS[m].name === 'Lawn'));
      await pk.evaluate(() => { const best = {}; BugPath.WORLDS[0].stages.forEach((m) => { best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; });   // the Desk won: the Garden open, no Magnifier yet
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 })); });
      await pk.reload(); await pk.waitForSelector('.mapb', { state: 'attached' });
      await stage(pk, LAWN, true);
      const setKit = async (ks) => { for (let i = 0; i < 12 && await pk.$('#maps .kitb[aria-pressed="true"]:not(.req)'); i++) await pk.click('#maps .kitb[aria-pressed="true"]:not(.req)');
        for (const k of ks) await pk.click(`#maps .kitb[data-k="${k}"]`); };
      const chips = () => pk.evaluate(() => ({ st: [...document.querySelectorAll('#maps .ka')].map((c) => c.dataset.k + ':' + c.className.split(' ')[1] + ':' + ((c.querySelector('small') || {}).textContent || '')),
        ic: document.querySelectorAll('#maps .ka .si').length, mark: [...document.querySelectorAll('#maps .ka > i')].map((i) => i.textContent).join(''), head: document.querySelector('#maps .kah small').textContent,
        lab: document.querySelector('#maps .ka[data-k="hide"]').getAttribute('aria-label'), heal: document.querySelector('#maps .ka[data-k="heal"]').getAttribute('aria-label'), yet: [...document.querySelectorAll('#maps .ka em')].map((e) => e.textContent).join(), fit: document.documentElement.scrollWidth <= innerWidth,
        rows: new Set([...document.querySelectorAll('#maps .ka')].map((c) => Math.round(c.getBoundingClientRect().top))).size, h: Math.min(...[...document.querySelectorAll('#maps .ka')].map((c) => c.getBoundingClientRect().height)) }));
      await setKit(['ink', 'stamp', 'glue', 'flytrap']);
      const bad = await chips();
      // v1.147.1 7 chips (Ground boss, Flyer boss); the Ink Pot and Flytrap answer Healers
      check(bad.st.slice(0, 7).join() === 'fly:no:17,shell:ok:14,hide:no:8,fast:ok:10,heal:ok:3,boss:ok:2,fboss:no:1' && bad.st.slice(7).join() === 'stink:ok:20' && bad.ic === 8 && bad.mark === '!\u2713!\u2713\u2713\u2713!\u2713' && bad.head === 'Flyers, Hidden, Flyer boss: nothing answers' && bad.heal === 'Healers: 3 on this stage, answered by Ink Pot, Flytrap' && bad.yet === '' && /^Hidden: 8 on this stage, nothing in your picks/.test(bad.lab) && bad.fit && bad.rows <= 4 && bad.h >= 30,
        `${W}: kit aid on Lawn: Flyers, Hidden, Flyer boss red with Sprinkler, Ink, Stamp, Glue, Flytrap; Healers answered by Ink Pot and Flytrap; 7 icon chips + Stink (v1.149.0 trouble bugs), a tick or '!', ${bad.rows} rows (${JSON.stringify(bad)})`);
      await pk.evaluate(() => scrollTo(0, 0)); await pk.screenshot({ path: path.join(SHOTS, `kit-aid-bad-${W}.png`) });
      await setKit(['pin', 'ink', 'glue', 'lamp']);
      const good = await chips();
      check(good.st.slice(0, 7).join() === 'fly:ok:17,shell:ok:14,hide:ok:8,fast:ok:10,heal:ok:3,boss:ok:2,fboss:ok:1' && good.head === 'your picks answer every threat' && /answered by Pin, Lamp$/.test(good.lab), `${W}: kit aid redraws on each pick: a Pin and a Lamp answer Hidden and the Flyer boss (${good.st.join(' ')})`);
      await pk.evaluate(() => scrollTo(0, 0)); await pk.screenshot({ path: path.join(SHOTS, `kit-aid-good-${W}.png`) });
      await setKit(['pin', 'ink', 'lamp', 'factory']);
      const fac = await chips();
      check(fac.st[3] === 'fast:ok:10' && fac.st[4] === 'heal:ok:3' && /Factory/.test(fac.heal), `${W}: v1.146.0 the Factory answers Fast and Healers (${fac.st.join(' ')} | ${fac.heal})`);
      await setKit(['pin', 'ink', 'glue', 'stamp']);
      { const pc = await chips(); check(pc.st[2] === 'hide:ok:8' && /answered by Pin$/.test(pc.lab), `${W}: v1.147.1 a Pin (Big Needle sees) answers Hidden (${pc.lab})`); }
      // the Magnifier: once the Kitchen is open it answers Hidden with no Lamp
      await pk.evaluate(() => { const S = JSON.parse(localStorage.getItem('og.bugpath.v2')); BugPath.MAP_IDS.forEach((m) => { S.best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; }); localStorage.setItem('og.bugpath.v2', JSON.stringify(S)); });
      await pk.reload(); await pk.waitForSelector('.mapb', { state: 'attached' }); await stage(pk, ST, true);
      await setKit(['sugar', 'glue', 'stamp', 'flytrap']);   // v1.143.0 Stove bans the Ink Pot (v1.147.1 no Pin: it answers Hidden too)
      const mg = await chips();
      check(mg.st[2] === 'hide:ok:22' && /answered by Magnifier base$/.test(mg.lab) && !mg.st.some((x) => x.includes(':none:')), `${W}: Stove: the Magnifier base answers Hidden (${mg.lab})`);
      await pk.evaluate(() => scrollTo(0, 0)); await pk.screenshot({ path: path.join(SHOTS, `kit-aid-stove-${W}.png`) });
      await setKit(['pin', 'sugar', 'lamp', 'sling']);   // v1.143.0 Glue answers Bosses now: no Glue, no Stamp: Bosses red
      const red = (await chips()).st.filter((x) => x.includes(':no:'));
      await pk.click('#go'); await pk.waitForTimeout(200);
      check(red.length > 0 && await mode(pk) !== 'kit' && await pk.evaluate(() => !!BugPath.ui.s && BugPath.ui.s.map), `${W}: not a lock: Start works with a red chip`);
      await ck.close();
    }

    // ---- v1.140.0 Challenge mode (design bug-path-2/challenge): unlock rules, Home flags, the loadout card, the sheet,
    // a hint and its ghost tower, a win by the proven plan (gold, +40 Crumbs, no run saved), a loss opens a hint (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: cc, page: pc } = await newPage(W);
      await pc.goto(GAME); await pc.waitForSelector('#board', { state: 'attached' });
      const seed = (upTo, extra) => pc.evaluate(([u, x]) => { const best = {}; BugPath.MAP_IDS.forEach((m) => { if (m <= u) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: m === 5 ? 12 : 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify(Object.assign({ v: 2, best, crumbs: 0, tree: { 'common:0': 'a', 'rod:0': 'a', 'rod:1': 'a', 'rod:2': 'a' }, run: null, starBack: 1 }, x || {}))); }, [upTo, extra]);   // combo-balance: Rod Sight, Soak and zap's key box (its plan's proof)
      const flags = () => pc.evaluate(() => [1, 2, 3, 4, 5].map((m) => { const b = document.querySelector('.mapb[data-map="' + m + '"] .chb'); return b ? b.className.split(' ')[1] : '-'; }).join());
      // Desk + Garden + Kitchen + Attic open (no Garage, no Roof): Switchback open, 2-4 need towers, 5 needs stars
      await seed(15); await pc.reload(); await pc.waitForSelector('.mapb', { state: 'attached' });
      check(await flags() === 'open,towers,towers,towers,stars', `${W}: Home flags: Switchback open (Attic towers), Spiral/Two Gates/Margin need towers, Staple Run 2 stars (${await flags()})`);
      check(/challenge locked: towers needed/.test(await pc.getAttribute('.mapb[data-map="2"]', 'aria-label')), `${W}: a stage button says its challenge state`);
      await stage(pc, 2, true);
      const lk = await pc.evaluate(() => ({ cls: document.querySelector('.chc').className, dis: document.getElementById('chgo').disabled, w: document.querySelector('.chw').textContent, ic: document.querySelectorAll('.chc canvas[data-tic]').length }));
      check(/towers/.test(lk.cls) && lk.dis && /Own Rain Barrel, Storm Rod, Honey Pot first \(The Roof\)/.test(lk.w) && lk.ic === 6, `${W}: locked card: 6 icons, says which towers (${JSON.stringify(lk)})`);
      await pc.evaluate(() => scrollTo(0, 0)); await pc.screenshot({ path: path.join(SHOTS, `ch-kit-locked-${W}.png`) });
      // every world won, Staple Run 2 stars, Switchback gold already
      await seed(30, { chal: { 1: { f: 2, l: 0 } } }); await pc.reload(); await pc.waitForSelector('.mapb', { state: 'attached' });
      check(await flags() === 'gold,open,open,open,stars' && /1 gold/.test(await pc.textContent('.wmap.wc-1 .chl')), `${W}: Home: Switchback gold, 2-4 open, 5 locked; the line counts them (${await flags()})`);
      await pc.evaluate(() => BugPathUI.showWorld(1)); await pc.waitForTimeout(1500);
      await pc.screenshot({ path: path.join(SHOTS, `ch-home-${W}.png`) });
      await stage(pc, 2, true);
      const ok = await pc.evaluate((w) => { const c = document.querySelector('.chc'), b = document.getElementById('chgo').getBoundingClientRect(); return { open: c.classList.contains('open'), dis: document.getElementById('chgo').disabled, h: b.height, fit: c.getBoundingClientRect().right <= w && b.right <= w }; }, W);
      check(ok.open && !ok.dis && ok.h >= 44 && ok.fit, `${W}: open card: Play challenge, 44 px, fits (${JSON.stringify(ok)})`);
      await pc.evaluate(() => scrollTo(0, 0)); await pc.screenshot({ path: path.join(SHOTS, `ch-kit-${W}.png`) });
      await pc.click('#chgo'); await pc.waitForTimeout(200);
      const sh = await pc.evaluate((w) => { const s = document.getElementById('chsheet'), r = s.querySelector('.hsheet-in').getBoundingClientRect();
        return { on: !s.hidden, h: document.getElementById('chs-h').textContent, t: [...s.querySelectorAll('.cht b')].map((b) => b.textContent).join(','), ic: s.querySelectorAll('canvas[data-tic]').length, foc: document.activeElement.id, fit: r.right <= w && r.bottom <= innerHeight + 1, hints: document.getElementById('chs-hints').textContent, lim: [...document.querySelectorAll('#chs-r span')].map((x) => x.textContent).join(','), cap: BugPath.CHALLENGES[2].cap }; }, W);
      check(sh.on && sh.h === 'Soak and zap' && sh.t === 'Rain Barrel,Storm Rod,Glue,Pepper Shaker,Snap Trap,Honey Pot' && sh.ic === 6 && sh.foc === 'chs-go' && sh.fit && sh.hints === '2 open. 1 more after each loss.' && sh.lim === '180 gold,20 lives,20 waves,Max ' + sh.cap + ' towers,Tree: these towers,From wave 9: hidden,From wave 12: 20% gold'   /* combo-balance: Soak and zap has a key row */, `${W}: the sheet: 6 towers, Start focused, fits (${JSON.stringify(sh)})`);
      await pc.screenshot({ path: path.join(SHOTS, `ch-intro-${W}.png`) });
      await pc.keyboard.press('Escape'); await pc.waitForTimeout(100);
      check(await pc.evaluate(() => document.getElementById('chsheet').hidden && document.activeElement.id === 'chgo' && BugPath.ui.mode === 'kit'), `${W}: Esc closes the sheet, focus back on Play challenge`);
      await pc.click('#chgo'); await pc.click('#chs-go'); await pc.waitForTimeout(200);
      const st = await pc.evaluate(() => { const s = BugPath.ui.s; return { ch: s.ch, gold: s.gold, kit: s.kit.join(), tree: Object.keys(s.tree).length, hud: !document.getElementById('chhud').hidden, hint: document.getElementById('hint').textContent.trim(), mode: BugPath.ui.mode }; });
      check(st.ch === 2 && st.gold === 180 && st.kit === 'barrel,rod,glue,pepper,trap,honey' && st.tree === 3 /* combo-balance: Soak and zap keeps its kit rows (Storm Rod 1-3) */ && st.hud && st.hint === 'Hint \u00b7 2 left' && st.mode === 'play', `${W}: a challenge run: the set kit, 180 gold, its kit tower rows, HUD flag, Hint 2 left (${JSON.stringify(st)})`);
      const fits = await pc.evaluate((w) => { const b = document.getElementById('hint').getBoundingClientRect(), s = document.getElementById('start').getBoundingClientRect(); return { ok: b.height >= 44 && b.right <= s.left && s.right <= w && document.documentElement.scrollWidth <= w, h: b.height, r: b.right, sl: s.left, sr: s.right }; }, W);
      check(fits.ok, `${W}: Hint, Start and 2x fit one row, 44 px (${JSON.stringify(fits)})`);
      await pc.click('#hint'); await pc.waitForTimeout(150);
      const g = await pc.evaluate(() => { const z = BugPath.ui.tile, q = document.querySelector('#chghost .chsq'); return { on: !document.getElementById('chghost').hidden, cap: document.querySelector('.chcap').textContent, x: parseFloat(q.style.left), y: parseFloat(q.style.top), z, ring: !!document.querySelector('.chring'), hint: document.getElementById('hint').textContent.trim() }; });
      const P0 = await pc.evaluate(() => BugPath.CHALLENGES[2].plan[0].concat([BugPath.CHALLENGES[2].plan.length, BugPath.CHALLENGES[2].cap]));
      check(g.on && g.cap === 'Hint 1 of ' + P0[5] + ' Before wave 1: a Storm Rod here.' && P0[4] === 'rod' && g.x === 2 + P0[2] * g.z && g.y === 2 + P0[3] * g.z && g.ring && g.hint === 'Hint \u00b7 1 left', `${W}: hint 1: a ghost Storm Rod on its square, its ring, the caption (${JSON.stringify(g)})`);
      await pc.screenshot({ path: path.join(SHOTS, `ch-hint-${W}.png`) });
      await build(pc, P0[2], P0[3], 'rod');
      check(await pc.evaluate(() => document.getElementById('chghost').hidden && BugPath.ui.s.towers.length === 1), `${W}: building the hint's tower clears the ghost`);
      // v1.144.1 the tower limit in the HUD: Towers 1/cap, fits the bar
      const ch = await pc.evaluate((w) => { const b = document.getElementById('cap-box'), r = b.getBoundingClientRect(); return { on: !b.hidden, t: b.textContent, say: b.getAttribute('aria-label'), fit: r.right <= w && document.documentElement.scrollWidth <= w }; }, W);
      check(ch.on && ch.t === 'Towers1/' + P0[6] && ch.say === 'Towers: 1 of ' + P0[6] && ch.fit, `${W}: HUD: Towers 1/${P0[6]} (${JSON.stringify(ch)})`);
      // play the rest of the proven plan, then check the win
      const win = await pc.evaluate(() => new Promise((res) => {
        const P = BugPath.CHALLENGES[2].plan.slice(1);
        const tick = () => {
          const s = BugPath.ui.s;
          if (BugPath.ui.mode === 'over') return res({ won: s.won, lives: s.lives, f: BugPath.ui.save.chal[2].f, cr: BugPath.ui.save.crumbs, run: BugPath.ui.save.run, saved: JSON.parse(localStorage.getItem('og.bugpath.v2')).chal, t: document.getElementById('pn-title').textContent, big: document.querySelector('.chbig').className, go: document.getElementById('go').textContent });
          if (!s.running) { while (P.length && P[0][0] <= s.wave + 1) BugPath.chApply(s, P.shift()); BugPath.ui.start(); }
          BugPath.ui.step(400); setTimeout(tick, 0);
        };
        tick();
      }));
      check(win.won && win.lives === 20 && win.f === 2 && win.cr === 40 && win.run === null && win.saved[2].f === 2 && win.t === 'Challenge held' && /gold new/.test(win.big) && win.go === 'Play again', `${W}: the proven plan wins in the page: gold flag, +40 crumbs, saved, no run saved (${JSON.stringify(win)})`);
      await pc.waitForTimeout(900); await pc.screenshot({ path: path.join(SHOTS, `ch-win-${W}.png`) });
      await pc.click('#again'); await pc.waitForTimeout(300);
      check(await flags() === 'gold,gold,open,open,stars', `${W}: Home: Spiral now gold (${await flags()})`);
      // a loss: Margin with nothing built; then 3 hints open
      await pc.evaluate(() => BugPath.ui.beginChallenge(4));
      const lost = await pc.evaluate(() => new Promise((res) => { const tick = () => { if (BugPath.ui.mode === 'over') return res({ won: BugPath.ui.s.won, l: BugPath.ui.save.chal[4].l, txt: document.getElementById('pn-text').textContent, go: document.getElementById('go').textContent, nh: !!document.querySelector('.chnew') });
        if (!BugPath.ui.s.running) BugPath.ui.start(); BugPath.ui.step(400); setTimeout(tick, 0); }; tick(); }));
      check(!lost.won && lost.l === 1 && /1 more hint is open/.test(lost.txt) && lost.go === 'Try again' && lost.nh, `${W}: a lost try: +1 hint, Try again (${JSON.stringify(lost)})`);
      await pc.click('#go'); await pc.waitForTimeout(200);
      check(await pc.evaluate(() => BugPath.ui.s.ch === 4 && BugPath.ui.s.wave === 0 && document.getElementById('hint').textContent.trim() === 'Hint \u00b7 3 left'), `${W}: Try again: the challenge again, 3 hints`);
      // v1.144.1 at the tower limit a build is refused with a toast; a sell frees the slot
      const fr = await pc.evaluate(() => { const s = BugPath.ui.s; s.gold = 9999; let n = 0, free = null;
        for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (n < s.cap) { if (BugPath.build(s, 'sling', c, r)) n++; } else if (!free && BugPath.canBuild(s, c, r, null, 'sling')) free = [c, r]; }
        BugPathUI.refresh(); return { free, cap: s.cap, n: s.towers.length, hud: document.getElementById('caphud').textContent, full: document.getElementById('cap-box').classList.contains('full') }; });
      check(fr.n === fr.cap && fr.hud === fr.cap + '/' + fr.cap && fr.full && fr.free, `${W}: Margin filled to its limit: HUD ${fr.hud} (${JSON.stringify(fr)})`);
      await build(pc, fr.free[0], fr.free[1], 'sling');
      const rf = await pc.evaluate(() => ({ n: BugPath.ui.s.towers.length, toast: document.getElementById('toast').textContent, cap: document.querySelector('.tm-cap').textContent }));
      check(rf.n === fr.cap && rf.toast === 'Tower limit ' + fr.cap + '/' + fr.cap + '. Sell one first.' && rf.cap.includes('Tower limit ' + fr.cap + '/' + fr.cap + '. Sell one first.'), `${W}: a build at the limit: refused, toast (${JSON.stringify(rf)})`);
      await pc.screenshot({ path: path.join(SHOTS, `ch-limit-${W}.png`) });
      await pc.evaluate(() => { BugPath.sell(BugPath.ui.s, BugPath.ui.s.towers[0]); BugPathUI.sel = null; BugPathUI.refresh(); });
      await build(pc, fr.free[0], fr.free[1], 'sling');
      check(await pc.evaluate((n) => BugPath.ui.s.towers.length === n && document.getElementById('caphud').textContent === n + '/' + n, fr.cap), `${W}: a sell frees a slot: the build goes in`);
      // v1.205.3 bug fix: Candy Press mini cubes (in s.towers mid-wave) and bases do not count toward the limit
      const mc = await pc.evaluate((fq) => { const s = BugPath.ui.s, road = Object.keys(s.pathTiles).filter((q) => { const [c, r] = q.split(',').map(Number); return !BugPath.towerAt(s, c, r); }).slice(0, 2);
        road.forEach((q, i) => { const [c, r] = q.split(',').map(Number); s.towers.push({ k: 'sugar', c, r, lvl: 0, cd: 0, spent: 0, id: s.nextId++, mods: s.mods, n: 0, hp: 6, max: 6, mini: -1 - i }); });
        let base = 0; for (let r = 0; r < s.rows && !base; r++) for (let c = 0; c < s.cols && !base; c++) if (BugPath.canBuild(s, c, r, null, 'sling') && BugPath.placeBase(s, 'mag', c, r)) base = 1;
        BugPath.sell(s, s.towers.find((t) => !t.mini && t.c === fq[0] && t.r === fq[1])); BugPathUI.sel = null; BugPathUI.refresh();
        const b = document.getElementById('cap-box'); return { cubes: s.towers.filter((t) => t.mini).length, base, hud: document.getElementById('caphud').textContent, say: b.getAttribute('aria-label'), full: b.classList.contains('full'), at: BugPath.atCap(s), cap: s.cap }; }, fr.free);
      check(mc.cubes === 2 && mc.hud === (mc.cap - 1) + '/' + mc.cap && mc.say === 'Towers: ' + (mc.cap - 1) + ' of ' + mc.cap && !mc.full && !mc.at, `${W}: 2 mini cubes out + a base, one sold: HUD ${mc.hud}, a slot free (${JSON.stringify(mc)})`);
      await build(pc, fr.free[0], fr.free[1], 'sling');
      check(await pc.evaluate((n) => BugPath.towerCount(BugPath.ui.s) === n && document.getElementById('caphud').textContent === n + '/' + n && document.getElementById('cap-box').classList.contains('full'), fr.cap), `${W}: with the cubes still out, the build goes in: HUD full again`);
      await pc.evaluate(() => { const s = BugPath.ui.s; s.towers = s.towers.filter((t) => !t.mini); BugPathUI.refresh(); });
      await pc.evaluate(() => BugPath.ui.setMode('pick')); await stage(pc, 4);
      check(await pc.evaluate(() => !BugPath.ui.s.ch && document.getElementById('hint').hidden && document.getElementById('chhud').hidden && document.getElementById('cap-box').hidden), `${W}: a stage run after it: no hint, no flag, no tower limit`);
      await cc.close();
    }

    // ---- v1.157.0 world challenges (design bug-path-2/challenge/worlds): a flag on every stage of worlds 2-6, a line a
    // world, a locked card names the world that brings its towers, a sheet with 2 bases, bans do not apply, the Lawn
    // plan wins at gold in the page (390 + 320) ----
    for (const W of [390, 320]) {
      const { context: cw, page: pw2 } = await newPage(W);
      await pw2.goto(GAME); await pw2.waitForSelector('#board', { state: 'attached' });
      const seedW = (upTo, extra) => pw2.evaluate(([u, x]) => { const best = {}; BugPath.MAP_IDS.forEach((m) => { if (m <= u) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify(Object.assign({ v: 2, best, crumbs: 0, tree: { 'common:0': 'a' }, run: null, starBack: 1 }, x || {}))); }, [upTo, extra]);
      const wflags = (w) => pw2.evaluate((w) => BugPath.WORLDS[w - 1].stages.map((m) => { const b = document.querySelector('.mapb[data-map="' + m + '"] .chb'); return b ? b.className.split(' ')[1] : '-'; }).join(), w);
      // the Attic won, no Roof yet: Lawn needs the Storm Rod
      await seedW(20); await pw2.reload(); await pw2.waitForSelector('.mapb', { state: 'attached' });
      check(/towers/.test((await wflags(2)).split(',')[0]), `${W}: Lawn's challenge waits for its towers (${await wflags(2)})`);
      await stage(pw2, 6, true);
      const lk = await pw2.evaluate(() => ({ dis: document.getElementById('chgo').disabled, w: document.querySelector('.chw').textContent }));
      check(lk.dis && /Own .*Storm Rod.* first \(The Roof\)\.$/.test(lk.w), `${W}: a locked world card names the Roof (${lk.w})`);
      // every world won
      await seedW(30); await pw2.reload(); await pw2.waitForSelector('.mapb', { state: 'attached' });
      const all = await pw2.evaluate(() => [2, 3, 4, 5, 6].filter((w) => BugPath.CHALLENGES[BugPath.WORLDS[w - 1].stages[0]]).map((w) => document.querySelector('.wmap.wc-' + w + ' .chl') ? document.querySelector('.wmap.wc-' + w + ' .chl').textContent : '-'));
      check(await wflags(2) === 'open,open,open,open,open' && all.length >= 2 && all.every((t) => /0 gold \u00b7 0 silver \u00b7 5 open/.test(t)), `${W}: Home: 5 open flags and a line on every world card with challenges (${all.join(' | ')})`);
      check(/challenge open/.test(await pw2.getAttribute('.mapb[data-map="9"]', 'aria-label')), `${W}: a Garden stage button says its challenge`);
      await pw2.evaluate(() => BugPathUI.showWorld(2)); await pw2.waitForTimeout(1500);
      await pw2.screenshot({ path: path.join(SHOTS, `chw-home-${W}.png`) });
      // Hose Line bans the Slingshot; its challenge has one
      await stage(pw2, 9, true);
      const bn = await pw2.evaluate(() => ({ ban: [...document.querySelectorAll('.kitb.ban')].map((b) => b.dataset.k).join(), open: document.querySelector('.chc').classList.contains('open'), ic: document.querySelectorAll('.chc canvas[data-tic]').length }));
      check(bn.ban.includes('sling') && bn.open && bn.ic === 6, `${W}: Hose Line: Slingshot banned for the stage, the challenge card open (${JSON.stringify(bn)})`);
      await pw2.evaluate(() => scrollTo(0, 0)); await pw2.screenshot({ path: path.join(SHOTS, `chw-kit-${W}.png`) });
      await pw2.click('#chgo'); await pw2.waitForTimeout(200);
      const sh = await pw2.evaluate((w) => { const s = document.getElementById('chsheet'), r = s.querySelector('.hsheet-in').getBoundingClientRect(), C = BugPath.CHALLENGES[9];
        return { h: document.getElementById('chs-h').textContent, name: C.name, ic: s.querySelectorAll('canvas[data-tic]').length, bs: document.getElementById('chs-bs').textContent, lim: [...document.querySelectorAll('#chs-r span')].map((x) => x.textContent).join(','), cap: C.cap, fit: r.right <= w && r.bottom <= innerHeight + 1 }; }, W);
      check(sh.h === sh.name && sh.ic === 6 && sh.bs === '+ bases: Magnifier, Cork Coaster' && sh.lim.startsWith('180 gold,20 lives,12 waves,Max ' + sh.cap + ' towers,Tree off') && sh.fit, `${W}: the Hose Line sheet: 6 towers, 2 bases, 12 waves, fits (${JSON.stringify(sh)})`);
      await pw2.screenshot({ path: path.join(SHOTS, `chw-intro-${W}.png`) });
      await pw2.click('#chs-go'); await pw2.waitForTimeout(200);
      const hk = await pw2.evaluate(() => ({ ch: BugPath.ui.s.ch, kit: BugPath.ui.s.kit.join(), bases: BugPath.ui.s.chBases.join() }));
      check(hk.ch === 9 && hk.kit.split(',').includes('sling') && hk.bases === 'mag,cork', `${W}: the Hose Line challenge run has its Slingshot (${JSON.stringify(hk)})`);
      // the Lawn plan in the page: gold
      await pw2.evaluate(() => BugPath.ui.beginChallenge(6));
      const win = await pw2.evaluate(() => new Promise((res) => {
        const P = BugPath.CHALLENGES[6].plan.slice();
        const tick = () => {
          const s = BugPath.ui.s;
          if (BugPath.ui.mode === 'over') return res({ won: s.won, lives: s.lives, f: BugPath.ui.save.chal[6].f, cr: BugPath.ui.save.crumbs, t: document.getElementById('pn-title').textContent });
          if (!s.running) { while (P.length && P[0][0] <= s.wave + 1) BugPath.chApply(s, P.shift()); BugPath.ui.start(); }
          BugPath.ui.step(400); setTimeout(tick, 0);
        };
        tick();
      }));
      check(win.won && win.lives === 20 && win.f === 2 && win.cr === 40 && win.t === 'Challenge held', `${W}: the Lawn plan wins in the page: gold, +40 crumbs (${JSON.stringify(win)})`);
      await pw2.waitForTimeout(900); await pw2.screenshot({ path: path.join(SHOTS, `chw-win-${W}.png`) });
      await pw2.click('#again'); await pw2.waitForTimeout(300);
      check(await wflags(2) === 'gold,open,open,open,open' && /1 gold/.test(await pw2.textContent('.wmap.wc-2 .chl')) && /0 gold/.test(await pw2.textContent('.wmap.wc-1 .chl')), `${W}: Home: Lawn gold, counted on the Garden card only (${await wflags(2)})`);
      await cw.close();
    }

    // ---- v1.144.0 trees v2 (design bug-path-2/trees-v2): 5 rows, a 3-pick row (pick 1 of 3, side c), Common 10 rows,
    // row costs, Free Move on a tower card, Aim All on any shooter, the new zones on the board (390 + 320)
    for (const W of [390, 320]) {
      const { context: ct, page: pt } = await newPage(W);
      await pt.addInitScript(() => {
        if (sessionStorage.getItem('seededT')) return;
        sessionStorage.setItem('seededT', '1');
        const best = {}; for (let m = 1; m <= 5; m++) best[m] = { won: true, wave: m === 4 ? 12 : 20, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 1000, tree: { 'pin:0': 'a', 'pin:1': 'a', 'pin:2': 'a' }, run: null, starBack: 1 }));
      });
      await pt.goto(GAME); await pt.waitForSelector('.world', { state: 'attached' });
      await pt.click('#treeb'); await pt.click('.ttab[data-br="pin"]');
      const tv = await pt.evaluate(() => ({ rows: document.querySelectorAll('.trow').length, three: [...document.querySelectorAll('.trow.three')].map((r) => r.querySelectorAll('.side').length), tag: (document.querySelector('.trow.three .p3') || {}).textContent,
        r4: document.querySelectorAll('.trow')[3].querySelector('.th small').textContent, r5: document.querySelectorAll('.trow')[4].querySelector('.th small').textContent, tab: document.querySelector('.ttab[data-br="pin"] small').textContent,
        over: document.documentElement.scrollWidth > innerWidth, h: Math.min(...[...document.querySelectorAll('.trow.three .side')].map((b) => b.getBoundingClientRect().height)), w: Math.min(...[...document.querySelectorAll('.trow.three .side')].map((b) => b.getBoundingClientRect().width)) }));
      check(tv.rows === 5 && tv.three.join() === '3' && tv.tag === 'pick 1 of 3' && /^50 crumbs/.test(tv.r4) && /^80 crumbs|opens after row 4/.test(tv.r5) && tv.tab === '3/5', `${W} trees v2: Pin tree: 5 rows, row 5 is pick 1 of 3, row 4 costs 50 (${JSON.stringify(tv)})`);
      check(!tv.over && tv.h >= 44 && tv.w >= 80, `${W} trees v2: 3 boxes fit a row, 44 px tall (${tv.w} px wide)`);
      await pt.click('.side[data-row="3"][data-side="a"]');
      await pt.click('.side[data-row="4"][data-side="c"]');
      const bt = await pt.evaluate(() => ({ t: BugPath.ui.save.tree, c: BugPath.ui.save.crumbs, st: JSON.parse(localStorage.getItem('og.bugpath.v2')).tree['pin:4'], on: document.querySelector('.side[data-row="4"][data-side="c"]').getAttribute('aria-pressed'), lab: document.querySelector('.side[data-row="4"][data-side="c"]').getAttribute('aria-label') }));
      check(bt.t['pin:3'] === 'a' && bt.t['pin:4'] === 'c' && bt.st === 'c' && bt.c === 1000 - 130 && bt.on === 'true' && /Last Guard/.test(bt.lab), `${W} trees v2: buy row 4 (50) and row 5 side c (80), saved (${bt.c})`);
      await pt.click('.side[data-row="4"][data-side="a"]');
      check(await pt.evaluate(() => BugPath.ui.save.tree['pin:4'] === 'a' && BugPath.ui.save.crumbs === 870), `${W} trees v2: swap a 3-pick row free`);
      await pt.evaluate(() => scrollTo(0, document.querySelector('.trow.three').getBoundingClientRect().top + scrollY - 120));
      if (SHOTS) await pt.screenshot({ path: path.join(SHOTS, `tree-pin-${W}.png`) });
      await pt.click('.ttab[data-br="common"]');
      const cv2 = await pt.evaluate(() => ({ rows: document.querySelectorAll('.trow').length, three: document.querySelectorAll('.trow.three').length, last: [...document.querySelectorAll('.trow')].pop().querySelector('.th small').textContent }));
      check(cv2.rows === 10 && cv2.three === 1 && /opens after row 9/.test(cv2.last), `${W} trees v2: Common: 10 rows, row 5 pick 1 of 3 (${JSON.stringify(cv2)})`);
      if (SHOTS) { await pt.evaluate(() => scrollTo(0, document.querySelectorAll('.trow')[4].getBoundingClientRect().top + scrollY - 120)); await pt.screenshot({ path: path.join(SHOTS, `tree-common-${W}.png`) }); }
      // Free Move and Aim All in a run (the boxes put in the save's tree)
      await pt.evaluate(() => { const U = BugPath.ui; Object.assign(U.save.tree, { 'common:0': 'a', 'common:1': 'a', 'common:2': 'a', 'common:3': 'a', 'common:4': 'a', 'common:5': 'a', 'common:6': 'a', 'common:7': 'a' }); U.setMode('pick'); });
      await stage(pt, 1);
      const g0 = await pt.evaluate(() => BugPath.ui.s.gold);
      await build(pt, 3, 2, 'ink', true);
      const mv = await pt.evaluate(() => ({ move: !!document.getElementById('movet'), aim: document.querySelectorAll('.aimb').length, gold: BugPath.ui.s.gold }));
      check(mv.move && mv.aim === 3 && mv.gold === g0 - 81, `${W} trees v2: Builder (Ink 81), the Ink Pot card has Move and 3 aim buttons (Aim All) (${JSON.stringify(mv)})`);
      if (SHOTS) await pt.screenshot({ path: path.join(SHOTS, `move-card-${W}.png`) });
      await pt.click('#movet');
      check((await pt.textContent('#toast')).includes('Tap a free square to move the Ink Pot'), `${W} trees v2: Move asks for a square`);
      await tap(pt, 3, 4);
      const mv2 = await pt.evaluate(() => { const t = BugPath.ui.s.towers[0]; return { c: t.c, r: t.r, moved: BugPath.ui.s.moved, gold: BugPath.ui.s.gold, run: JSON.parse(localStorage.getItem('og.bugpath.v2')).run }; });
      check(mv2.c === 3 && mv2.r === 4 && mv2.moved === 1 && mv2.gold === g0 - 81 && mv2.run && mv2.run.mv === 1, `${W} trees v2: the tower moves for free, once; the run save keeps it`);
      await tap(pt, 3, 4);
      check(await pt.evaluate(() => !document.getElementById('movet')), `${W} trees v2: no Move once it is used`);
      await pt.keyboard.press('Escape');
      // zones: a puddle, ink and oil on the road, a splinter, a Flash, an Aftershock ring are drawn
      const zn = await pt.evaluate(() => { const s = BugPath.ui.s; s.pools = [{ x: 3.5, y: 3.5, r: 0.6, t: 2, life: 2, slow: 0.3, wet: 1 }, { x: 5.5, y: 5.5, r: 0.6, t: 2, life: 3, slow: 0.3, wet: 0 }]; s.tmpInk = { '1,2': 2 }; s.tmpOil = { '2,3': 3 }; s.splinters = [{ x: 4.5, y: 3.5, t: 5, dmg: 2 }]; s.flashes = [{ p: [3.5, 2.5], r: 2, t: 2 }]; s.after = [{ p: [5.5, 4.5], r: 0.8, t: 0.5, dmg: 1 }]; BugPath.ui.draw(); return BugPath.ui.zones; });
      check(zn === 7, `${W} trees v2: 7 zones drawn (${zn})`);
      if (SHOTS) await pt.screenshot({ path: path.join(SHOTS, `zones-${W}.png`) });
      await ct.close();
    }

    // ---- v1.143.0 tower bans (design bug-path-2/bans): locked tiles, the reason line, the chips, the saved kit, the stage card
    for (const W of [390, 320]) {
      const { context: cb, page: pb } = await newPage(W);
      await pb.addInitScript(() => {
        if (sessionStorage.getItem('seededB')) return;
        sessionStorage.setItem('seededB', '1');
        const best = {};
        for (let m = 1; m <= 23; m++) best[m] = { won: true, wave: m <= 3 || m % 5 === 0 ? 20 : 12, lives: 20 };   // a win needs every wave held
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, kit: ['pin', 'ink', 'stamp', 'lamp'] }));
      });
      await pb.goto(GAME);
      await pb.waitForSelector('.world', { state: 'attached' });
      const nl = await pb.evaluate(() => { const w = document.querySelector('.wmap[data-w="5"] .nextl'); const b = document.querySelector('.mapb[data-map="24"]'); return [w ? w.textContent : '', b ? b.getAttribute('aria-label') : '']; });
      check(nl[0].includes('Paint Shelf') && nl[0].includes('Bans: Pin, Ink Pot') && nl[1].includes('bans: Pin, Ink Pot'), `${W} bans: the stage card says the bans (${nl[0].slice(-40)})`);
      await stage(pb, 24, true);
      const kv = await pb.evaluate(() => {
        const t = (k) => document.querySelector('.kitb[data-k="' + k + '"]');
        const ban = [...document.querySelectorAll('.kitb.ban')].map((b) => b.dataset.k).join();
        const one = t('pin');
        return { mode: BugPath.ui.mode, ban, dis: one.getAttribute('aria-disabled'), pr: one.getAttribute('aria-pressed'), lbl: one.getAttribute('aria-label'), lock: !!one.querySelector('svg.bnl'), word: (one.querySelector('.bnt') || {}).textContent,
          strike: getComputedStyle(one.querySelector('.kn')).textDecorationLine, box: [...document.querySelectorAll('.bnn .bnr')].map((p) => p.textContent), head: (document.querySelector('.bnh') || {}).textContent,
          pick: [...document.querySelectorAll('.kitb[aria-pressed="true"]')].map((x) => x.dataset.k).join(), chips: document.querySelectorAll('.kaid .ka').length, over: document.documentElement.scrollWidth > innerWidth,
          before: !!document.querySelector('.bnn + .kitg'), h: Math.min(...[...document.querySelectorAll('.kitb')].map((b) => b.getBoundingClientRect().height)), panel: document.getElementById('pn-text') ? document.getElementById('pn-text').textContent : '' };
      });
      check(kv.mode === 'kit' && kv.ban === 'pin,ink', `${W} bans: Paint Shelf locks Pin and Ink Pot (${kv.ban})`);
      check(kv.dis === 'true' && kv.pr === 'false' && kv.lock && kv.word === 'Banned' && kv.strike.includes('line-through') && kv.lbl === 'Pin: banned on this stage. Try Slingshot.', `${W} bans: a locked tile: off, a lock, BANNED, struck name, its label (${kv.lbl})`);
      check(kv.before && kv.head.startsWith('Banned on this stage') && kv.box.join('|') === 'Pin. Try Slingshot: it hits flyers.|Ink Pot. Try Sniper: it hits the Rhino hard.', `${W} bans: the reason box over the picks (${kv.box.join('|')})`);
      check(kv.pick === 'torch,fan,lamp,stamp,sling,sniper', `${W} bans: the saved kit drops Pin and Ink Pot, their Try towers fill (${kv.pick})`);
      check(kv.chips === 11 && !kv.over && kv.h >= 44, `${W} bans: 7 chips + 4 trouble-bug chips (v1.149.0), no side scroll, tiles 44 px (${kv.h})`);
      const ka = await pb.evaluate(() => [...document.querySelectorAll('.kaid .ka')].map((c) => c.getAttribute('aria-label')).join(' | '));
      check(!/answered by[^|]*(Pin|Ink Pot)\b/.test(ka), `${W} bans: the chips count no banned tower`);
      if (SHOTS) await pb.screenshot({ path: path.join(SHOTS, `bans-pick-${W}.png`) });
      if (SHOTS) await pb.screenshot({ path: path.join(SHOTS, `bans-pick-full-${W}.png`), fullPage: true });
      await pb.click('.kitb[data-k="pin"]', { force: true });
      const tp = await pb.evaluate(() => ({ t: document.getElementById('toast').textContent, pr: document.querySelector('.kitb[data-k="pin"]').getAttribute('aria-pressed'), n: !!document.querySelector('.kitb[data-k="pin"][aria-pressed="true"]') }));
      check(tp.t === 'Pin is banned on this stage. Try Slingshot: it hits flyers.' && tp.pr === 'false' && !tp.n, `${W} bans: a tap on a locked tile shows the reason, takes nothing (${tp.t})`);
      await pb.click('#go');
      const k1 = await pb.evaluate(() => ({ mode: BugPath.ui.mode, kit: BugPath.ui.s.kit.join(), run: (JSON.parse(localStorage.getItem('og.bugpath.v2')).run || {}).kit }));
      check(k1.mode === 'play' && !/\b(pin|ink)\b/.test(k1.kit) && k1.kit.includes('sling'), `${W} bans: the run's kit has no banned tower (${k1.kit})`);
      const sk = await pb.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v2')).kit.join());
      check(sk === 'torch,fan,lamp,stamp,pin,ink', `${W} bans: the saved pick keeps Pin and Ink Pot for later stages (${sk})`);
      // a stage 1 has no bans; a Desk replay keeps them (8+ owned); Challenge mode: none
      await pb.evaluate(() => BugPath.ui.begin(21));
      check(await pb.evaluate(() => BugPath.ui.mode === 'kit' && !document.querySelector('.bnn') && !document.querySelector('.kitb.ban')), `${W} bans: Oil Stain (stage 1): no bans`);
      await pb.evaluate(() => BugPath.ui.begin(4));
      check(await pb.evaluate(() => [...document.querySelectorAll('.kitb.ban')].map((b) => b.dataset.k).join()) === 'ink,stamp', `${W} bans: a Desk replay (Margin) keeps Stamp and Ink Pot`);
      await cb.close();
    }
    {
      const { context: cn, page: pn } = await newPage(390);
      await pn.goto(GAME); await pn.waitForSelector('.world', { state: 'attached' });
      check(await pn.evaluate(() => BugPath.bansOf(BugPath.ui.save, 4).length === 0 && !/Bans:/.test(document.body.textContent)), 'bans: a new player (5 towers): no bans anywhere');
      await cn.close();
    }

    // ---- v1.176.0 the tag filter on Pick your towers (design bug-path-2/tower-filter): chips, AND, count, Clear, card tags, keys
    for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
      const { context: cf, page: pf } = await newPage(W, { viewport: { width: W, height: H } });
      await pf.addInitScript(() => {
        if (sessionStorage.getItem('seededF')) return;
        sessionStorage.setItem('seededF', '1');
        const best = {};
        for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: 20, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null }));
      });
      await pf.goto(GAME); await pf.waitForSelector('.world', { state: 'attached' });
      await pf.evaluate(() => BugPath.ui.begin(24));
      const shown = () => pf.evaluate(() => [...document.querySelectorAll('#kitg-pick .kitb')].map((b) => b.dataset.k).join());
      const st = () => pf.evaluate(() => ({ n: document.getElementById('tf-n').textContent, live: document.getElementById('live').textContent, on: [...document.querySelectorAll('.tfc[aria-pressed="true"]')].map((b) => b.dataset.tag).join(),
        over: document.documentElement.scrollWidth > innerWidth, zero: !!document.querySelector('.tf0'), clear: !!document.querySelector('.tfr .tfx') }));
      const f0 = await pf.evaluate(() => ({ mode: BugPath.ui.mode, chips: [...document.querySelectorAll('.tfr .tfc')].map((b) => b.dataset.tag + ':' + b.getAttribute('aria-pressed')).join(),
        grp: document.querySelector('.tfr').getAttribute('role'), all: document.querySelectorAll('#kitg-pick .kitb').length,
        tags: [...document.querySelectorAll('#kitg-pick .kitb')].every((b) => b.querySelector('.ktg .si')), sr: (document.querySelector('#kitg-pick .kitb[data-k="lamp"] .sr-only') || {}).textContent,
        before: !!document.querySelector('.bnn + .kitg'), h: Math.min(...[...document.querySelectorAll('.tfc')].map((b) => b.getBoundingClientRect().height)) }));
      check(f0.mode === 'kit' && f0.chips === 'slow:false,fly:false,boss:false,shell:false,crowd:false,hide:false,heal:false,far:false,wet:false,fire:false,zap:false,gold:false' && f0.grp === 'group', `${W}x${H} filter: 12 tag chips (combo-balance: + Fire, Lightning), none on (${f0.chips})`);
      check(f0.all === 19 && f0.tags && f0.sr === ', Flyers, Shells, Crowds, Hidden, Far, Wet, Lightning' && f0.before && f0.h >= 34, `${W}x${H} filter: 19 towers, each card shows its tags, words for screen readers (${f0.sr}), chips ${f0.h} px`);
      let s = await st();
      check(s.n === 'all 19 towers' && !s.clear && !s.over, `${W}x${H} filter: count 'all 19 towers', no Clear, no side scroll (${s.n})`);
      await pf.click('.tfc[data-tag="fly"]'); await pf.click('.tfc[data-tag="boss"]');
      s = await st();
      check(await shown() === 'sniper,rod' && s.on === 'fly,boss' && s.n.startsWith('2 of 19 towers') && s.live === '2 towers with Flyers and Bosses.' && s.clear && !s.over, `${W}x${H} filter: Flyers + Bosses = Sniper, Storm Rod (AND), the count, read out (${s.n} / ${s.live})`);
      check(await pf.evaluate(() => document.querySelectorAll('#kitg-pick .ktg i.on').length === 4), `${W}x${H} filter: the picked tags are ringed on the cards`);
      await pf.click('.tfc[data-tag="boss"]');
      check(await pf.evaluate(() => { const p = document.querySelector('#kitg-pick .kitb[data-k="pin"]'); return !!p && p.classList.contains('ban') && !!document.querySelector('.bnn .bnr[data-k="pin"]'); }), `${W}x${H} filter: a banned tower that matches stays, greyed, its reason above`);
      // a pick while filtered: the pick still works and the filter stays
      const pk = await pf.evaluate(() => document.querySelector('#kitg-pick .kitb[aria-pressed="true"]:not(.ban)').dataset.k);
      await pf.click(`#kitg-pick .kitb[data-k="${pk}"]`);
      const off = await pf.evaluate((k) => document.querySelector('#kitg-pick .kitb[data-k="' + k + '"]').getAttribute('aria-pressed'), pk);
      await pf.click(`#kitg-pick .kitb[data-k="${pk}"]`);
      check(off === 'false' && await pf.evaluate((k) => document.querySelector('#kitg-pick .kitb[data-k="' + k + '"]').getAttribute('aria-pressed') === 'true' && document.querySelector('.tfc[data-tag="fly"]').getAttribute('aria-pressed') === 'true', pk), `${W}x${H} filter: a tap on a shown tower takes it off, a 2nd tap picks it again; the filter stays (${pk})`);
      await pf.click('.tfc[data-tag="gold"]');
      s = await st();
      check(s.zero && await shown() === '' && s.n.startsWith('0 of 19 towers') && /Clear a tag/.test(s.live) && !s.over, `${W}x${H} filter: Flyers + Gold: 0 towers, a 'No tower has all of these' line (${s.n})`);
      await pf.click('.tf0 .tfx');
      s = await st();
      check(!s.zero && s.on === '' && s.n === 'all 19 towers' && s.live === 'Filter cleared: all towers shown.', `${W}x${H} filter: Clear in the 0 line shows all again`);
      // keyboard: Tab to a chip, Space and Enter toggle it; focus stays on the chip
      await pf.focus('.tfc[data-tag="slow"]'); await pf.keyboard.press('Space');
      const k1 = await pf.evaluate(() => ({ on: document.querySelector('.tfc[data-tag="slow"]').getAttribute('aria-pressed'), f: document.activeElement.dataset.tag }));
      await pf.keyboard.press('Tab'); await pf.keyboard.press('Enter');
      const k2 = await pf.evaluate(() => ({ on: [...document.querySelectorAll('.tfc[aria-pressed="true"]')].map((b) => b.dataset.tag).join(), f: document.activeElement.dataset.tag }));
      check(k1.on === 'true' && k1.f === 'slow' && k2.on === 'slow,fly' && k2.f === 'fly' && await shown() === 'barrel', `${W}x${H} filter: keys: Space on Slow, Tab, Enter on Flyers: Rain Barrel (${k2.on}, ${await shown()})`);
      if (SHOTS) await pf.screenshot({ path: path.join(SHOTS, `filter-slowfly-${W}x${H}.png`) });
      // kept for this visit: another stage's loadout opens with the same filter; a reload clears it
      await pf.evaluate(() => BugPath.ui.begin(26));
      check(await pf.evaluate(() => BugPath.ui.mode === 'kit' && [...document.querySelectorAll('.tfc[aria-pressed="true"]')].map((b) => b.dataset.tag).join() === 'slow,fly'), `${W}x${H} filter: kept on the next loadout this visit`);
      await pf.reload(); await pf.waitForSelector('.world', { state: 'attached' }); await pf.evaluate(() => BugPath.ui.begin(24));
      check(await pf.evaluate(() => !document.querySelector('.tfc[aria-pressed="true"]') && document.querySelectorAll('#kitg-pick .kitb').length === 19), `${W}x${H} filter: a reload starts with no filter`);
      await cf.close();
    }

    // ---- v1.149.0 trouble bugs (design bug-path-2/disruptors): each draws, shows its effect, the card line, the Library page ----
    for (const W of [390, 320]) {
      const { context: cd, page: pd } = await newPage(W);
      await pd.addInitScript(() => {
        if (sessionStorage.getItem('seededD')) return; sessionStorage.setItem('seededD', '1');
        const best = {}; for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: m <= 5 || m % 5 === 0 ? 20 : 12, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null }));
      });
      await pd.goto(GAME); await pd.waitForSelector('.world', { state: 'attached' });
      const KINDS = { stink: [6, ['sprinkler', 'pin', 'ink', 'lamp', 'stamp', 'sling']], click: [11, ['tack', 'pepper', 'pin', 'ink', 'lamp', 'stamp']], spider: [16, ['lamp', 'mirror', 'pin', 'ink', 'stamp', 'glue']], termite: [21, ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp']], bomb: [21, ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp']] };
      for (const k of Object.keys(KINDS)) {
        const r = await pd.evaluate(([k, m, kit]) => {
          const BP = BugPath, U = BugPathUI; U.save.gold = 999;
          BugPath.ui.begin(m, kit);
          const s = BugPath.ui.s; s.gold = 9999; s.running = true; s.wave = 6; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
          const p = s.paths[0]; let d0 = p.len * 0.42; while (s.water && s.water[BP.posAt(p, d0).map(Math.floor).join()] && d0 < p.len) d0 += 0.5;   // (not on a puddle: a Wet bug cannot puff)
          const at = BP.posAt(p, d0), sq = [];
          for (let c = 0; c < s.cols; c++) for (let rr = 0; rr < s.rows; rr++) if (BP.canBuildOn(s, c, rr, null, 'pin')) sq.push([c, rr, BP.dist([c + 0.5, rr + 0.5], at)]);
          sq.sort((a, b) => a[2] - b[2]);
          const built = [];
          for (let i = 0; i < sq.length && built.length < 6; i++) { const t = BP.build(s, built.length % 2 ? 'ink' : 'pin', sq[i][0], sq[i][1]); if (t) built.push(t); }
          built.forEach((t) => { BP.upgrade(s, t); });
          const B = BP.BUGS[k], b = { id: s.nextId++, t: k, hp: 999, max: 999, d: d0, path: 0, slowT: 99, slowF: 1, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = at; s.bugs.push(b);
          if (k === 'stink') b.stkT = 0.01; if (k === 'termite') b.gnT = 0.01; if (k === 'spider') b.webT = 0.01; if (k === 'bomb') b.hp = 0;
          if (k === 'click') { b.hp = 999; s.towers.forEach((t) => { t.cd = 0; }); }
          let n = 0; const hit = () => (k === 'stink' ? s.stinks && s.stinks.length && s.towers.some((t) => BP.stinkAt(s, t)) : k === 'termite' ? s.towers.some((t) => t.gnawT > 0) : s.towers.some((t) => t.webT > 0));
          while (!hit() && n++ < 60) BugPath.ui.step(1);
          if (k === 'bomb') { const d2 = { id: s.nextId++, t: 'bomb', hp: 6, max: 6, d: d0 + 0.2, path: 0, slowT: 99, slowF: 1, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; d2.pos = BP.posAt(p, d0 + 0.2); s.bugs.push(d2); }   // one walking, to draw
          BugPath.ui.tick(0.1);
          const tw = s.towers.find((t) => t.webT > 0 || t.gnawT > 0 || BP.stinkAt(s, t));
          if (tw) { U.mode = 'play'; U.sel = { tower: tw, r: tw.r }; U.refresh(); }
          const line = document.querySelector('.tm-pop .tm-web'), pop = document.querySelector('.tm-pop');
          const box = pop ? pop.getBoundingClientRect() : null;
          return { hit: !!hit(), stops: U.stopsDrawn, stunk: U.stunkDrawn, gnaw: U.gnawDrawn, clouds: U.stinksDrawn, line: line ? line.dataset.trouble + ': ' + line.textContent : '', fit: !box || (box.left >= 0 && box.right <= innerWidth + 1),
            seen: { puffs: U.puffsSeen || 0, clicks: U.clicksSeen || 0, gnaws: U.gnawsSeen || 0, sprays: U.spraysSeen || 0 }, live: (document.querySelector('[aria-live]') || {}).textContent || '' };
        }, [k, KINDS[k][0], KINDS[k][1]]);
        const fx = k === 'stink' ? r.clouds >= 1 && r.stunk >= 1 && r.seen.puffs >= 1 : k === 'termite' ? r.gnaw >= 1 && r.seen.gnaws >= 1 : r.stops >= 1 && (k !== 'click' || r.seen.clicks >= 1) && (k !== 'bomb' || r.seen.sprays >= 1);
        check(r.hit && fx, `${W}: ${k}: its effect shows on the board (${JSON.stringify(r)})`);
        const wantLine = { stink: 'stink', click: 'click', spider: 'web', termite: 'gnaw', bomb: 'spray' }[k];
        check(r.line.startsWith(wantLine + ':') && r.fit, `${W}: ${k}: the tower card says it (${r.line})`);
        await pd.screenshot({ path: path.join(SHOTS, `dis-${k}-board-${W}.png`) });
        const lib = await pd.evaluate((k) => {
          BugPathLib.open({ bug: k }); BugPathLib.paintAt(0.8);
          const card = document.querySelector('#lib .lcard'), hb = card.querySelector('.gb.hits'), tiles = [...card.querySelectorAll('.tl .ti')];
          const cv = document.createElement('canvas'); cv.width = 60; cv.height = 60; BugPathLib.icon(cv, 'bug', k); const px = cv.getContext('2d').getImageData(0, 0, 60, 60).data; let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 40) ink++;
          return { hits: hb ? hb.textContent : '', tiles: tiles.map((t) => t.dataset.k + '=' + t.querySelector('small').textContent), ink, fit: document.getElementById('lib').scrollWidth <= innerWidth + 1, tag: card.querySelector('.lh small').textContent };
        }, k);
        check(/Hits your towers/.test(lib.hits) && lib.tiles.length >= 2 && lib.tiles.every((x) => x.split('=')[1].length > 8) && lib.ink > 150 && lib.fit, `${W}: ${k}: Library page: Hits your towers, ${lib.tiles.length} answers with reasons, its own drawing (${JSON.stringify(lib)})`);
        await pd.screenshot({ path: path.join(SHOTS, `dis-${k}-lib-${W}.png`), fullPage: true });
        await pd.evaluate(() => BugPathLib.close());
      }
      // kit aid: a chip per trouble bug on the stage (Big Garage has Stink, Clicks, Webs and Gnaws)
      const chips = await pd.evaluate(() => BugPath.kitAid(BugPath.ui.save, 25, ['torch', 'fan', 'sugar', 'trap', 'sniper', 'pin'], 0).filter((c) => c.n).map((c) => c.k + ':' + c.st).join(' '));
      check(/web:ok/.test(chips) && /stink:ok/.test(chips) && /click:ok/.test(chips) && /gnaw:ok/.test(chips), `${W}: Big Garage kit aid has the trouble chips, answered (${chips})`);
      await cd.close();
    }

    // ---- Bug Path review fixes (offline-apps-design/reviews/bug-path; build bug-path-2/review-ui): Pause in the docked
    // bottom bar at every height (and 460 px tall), the new-bugs card on short screens, 3x, a11y (cursor words, lives lost,
    // sheets keep focus), outline stars, dot shapes, no text under .7rem, the loss card, Fill gaps, ban reasons, the
    // update bar never mid-wave ----
    for (const [W, HT] of [[390, 844], [320, 568], [320, 460]]) {
      const { context: cv1, page: pr } = await newPage(W, { viewport: { width: W, height: HT } });
      const tag = W + 'x' + HT, SR = (n) => path.join(SHOTS, `review-${n}-${tag}.png`);
      await pr.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); const b = {}; for (let m = 1; m <= 23; m++) b[m] = { won: 1, lives: m === 2 ? 12 : 20, wave: m <= 3 || m % 5 === 0 ? 20 : 12 }; localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: b, crumbs: 0, tree: {}, kit: null, run: null, el: 1, pt: 4095 })); });
      await pr.goto(GAME); await pr.waitForSelector('.world', { state: 'attached' });
      // outline stars on Home: stage 2 has 2 of 3 lit, the third an outline
      const HS = await pr.evaluate(() => [...document.querySelectorAll('.mapb[data-map="2"] .stars i')].map((i) => (i.classList.contains('on') ? 'on' : 'off') + i.textContent).join(' '));
      check(HS === 'on\u2605 on\u2605 off\u2606', `${tag}: Home: lit stars filled, unlit an outline (${HS})`);
      // the world rules How to play cut in v1.151.0, back on each open world card (numbers from the engine)
      const WR = await pr.evaluate(() => { const o = {}; document.querySelectorAll('.world:not(.locked)').forEach((w) => { const d = document.querySelector('.wmap[data-w="' + w.dataset.w + '"] details.wrules'); o[w.dataset.w] = d ? d.textContent : ''; }); const sm = document.querySelector('.wmap:not([hidden]) .wrules summary').getBoundingClientRect(); return { o, h: sm.height, fit: [...document.querySelectorAll('.wrules')].every((d) => d.getBoundingClientRect().right <= innerWidth) }; });
      check(/x1\.25 health/.test(WR.o[2]) && /all x1\.25 here/.test(WR.o[2]) && /always come: Sprinkler\./.test(WR.o[2]) && /Split tiles/.test(WR.o[3]) && /Short cuts/.test(WR.o[3]) && /come hidden/.test(WR.o[3]) && /Dark: .*30% less range/.test(WR.o[4]) && /Oiled 3 s, and fire hits it x2/.test(WR.o[5]) && WR.h >= 44 && WR.fit,
        `${tag}: each open world card has its rules (${Object.keys(WR.o).join(',')}; summary ${Math.round(WR.h)} px)`);
      await pr.evaluate(() => { BugPathUI.showWorld(2); const d = document.querySelector('.wmap[data-w="2"] details.wrules'); d.open = true; d.scrollIntoView({ block: 'center' }); }); await pr.waitForTimeout(1500);
      await pr.screenshot({ path: SR('world-rules') });
      await pr.evaluate(() => scrollTo(0, 0));
      await stage(pr, 1);
      // the bottom bar: Pause, Start and speed in one row, docked to the bottom, 44 px+
      const BAR = await pr.evaluate(() => { const c = document.getElementById('ctl'), r = c.getBoundingClientRect(), bs = ['pause', 'start', 'speed'].map((id) => document.getElementById(id).getBoundingClientRect());
        return { inBar: c.contains(document.getElementById('pause')), pos: getComputedStyle(c).position, bottom: Math.round(r.bottom), ih: innerHeight, row: bs.every((b) => Math.abs(b.top - bs[0].top) < 2), big: bs.every((b) => b.height >= 44 && b.width >= 44), inside: bs.every((b) => b.left >= 0 && b.right <= innerWidth), top: !!document.querySelector('header.bar #pause') }; });
      check(BAR.inBar && !BAR.top && BAR.pos === 'fixed' && BAR.bottom === BAR.ih && BAR.row && BAR.big && BAR.inside, `${tag}: Pause sits in the bottom bar with Start and speed, docked, one row, 44 px+ (${JSON.stringify(BAR)})`);
      // bug 11: on a very short screen the board's last row scrolls clear of the bar
      for (const m of [1, 12]) {
        if (m === 12) { await pr.evaluate(() => { BugPath.ui.s.over = true; BugPath.ui.setMode('pick'); }); await stage(pr, 12); }
        const SC = await pr.evaluate(async () => { scrollTo(0, 1e5); await new Promise((r) => setTimeout(r, 100)); const b = document.getElementById('board').getBoundingClientRect(), c = document.getElementById('ctl').getBoundingClientRect(); const o = { bb: Math.round(b.bottom), ct: Math.round(c.top), sh: document.documentElement.scrollHeight, ih: innerHeight }; scrollTo(0, 0); return o; });
        check(SC.bb <= SC.ct + 1 && (HT < 600 || SC.sh <= SC.ih), `${tag} stage ${m}: scrolled down, the board's last row is clear of the bar (${JSON.stringify(SC)})`);
      }
      await pr.evaluate(() => { BugPath.ui.s.over = true; BugPath.ui.setMode('pick'); }); await stage(pr, 1);
      // fix 1: the new-bug tips: a card on the board on short screens (the line stays for screen readers), the line on tall ones
      const NB = await pr.evaluate(() => { const s = BugPath.ui.s; s.wave = 3; BugPath.ui.step(0); const c = document.getElementById('bnew'), n = document.getElementById('next'), b = document.getElementById('board').getBoundingClientRect(), r = c && c.getBoundingClientRect();
        return { card: !!c && !c.hidden, txt: c ? c.textContent : '', fit: !!r && r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1, line: n.textContent, lineHidden: n.hidden, sr: n.classList.contains('sr-only'), lineVis: n.getBoundingClientRect().height > 2 && !n.classList.contains('sr-only') }; });
      if (HT <= 760) check(NB.card && /Wave 4: new/.test(NB.txt) && /Beetles have shells/.test(NB.txt) && NB.fit && !NB.lineHidden && NB.sr && /Beetles have shells/.test(NB.line), `${tag}: wave 4: a 'Wave 4: new' card on the board with the Beetle tip; the tip line stays for screen readers (${NB.txt.slice(0, 60)})`);
      else check(!NB.card && NB.lineVis && /Beetles have shells/.test(NB.line), `${tag}: a tall screen keeps the tip line under the board, no card`);
      await pr.screenshot({ path: SR('newbugs') });
      if (HT <= 760) {
        await tap(pr, 3, 1);
        check(await pr.evaluate(() => document.getElementById('bnew').hidden), `${tag}: a tap on the board closes the card`);
        if (await pr.evaluate(() => !!BugPath.ui.sel)) await pr.keyboard.press('Escape');
        await pr.evaluate(() => { BugPath.ui.step(0); });
        check(await pr.evaluate(() => document.getElementById('bnew').hidden), `${tag}: it does not come back for the same wave`);
        const N5 = await pr.evaluate(() => { const s = BugPath.ui.s; s.wave = 4; BugPath.ui.step(0); return { on: !document.getElementById('bnew').hidden, t: document.getElementById('bnew').textContent }; });
        const N5b = await pr.evaluate(() => { BugPath.ui.start(); return document.getElementById('bnew').hidden; });
        check(N5b, `${tag}: Start closes it (wave 5: ${N5.on ? 'a card' : 'nothing new'})`);
        await pr.evaluate(() => { const s = BugPath.ui.s; s.queue = []; s.bugs = []; BugPath.ui.step(2); });
      }
      // fix 7: the board is an application; the cursor square is said; lives lost are said
      await pr.focus('#board'); await pr.keyboard.press('ArrowRight');
      const A1 = await pr.evaluate(() => ({ role: document.getElementById('board').getAttribute('role'), live: document.getElementById('live').textContent }));
      check(A1.role === 'application' && /^Column \d+, row \d+: (empty|road|water|.*level)/.test(A1.live), `${tag}: role=application; an arrow says the square (${A1.live})`);
      await pr.keyboard.press('ArrowDown'); await pr.keyboard.press('ArrowDown');
      const A2 = await pr.evaluate(() => document.getElementById('live').textContent);
      check(/^Column \d+, row \d+: /.test(A2) && A2 !== A1.live, `${tag}: the next square too (${A2})`);
      const LL = await pr.evaluate(() => { const s = BugPath.ui.s; s.lives = 6; BugPath.ui.start(); let said = ''; for (let i = 0; i < 2000 && !said; i++) { BugPath.ui.step(1); const t = document.getElementById('live').textContent; if (/^Lost /.test(t)) said = t; } return { said, low: document.getElementById('lives-box').classList.contains('low'), after: getComputedStyle(document.querySelector('#lives-box small'), '::after').content }; });
      check(/^Lost \d+ li(fe|ves)\. \d+ left\./.test(LL.said), `${tag}: a bite is said (${LL.said})`);
      check(!LL.low || /!/.test(LL.after), `${tag}: low lives show a "!" too, not only red (${LL.after})`);
      // fix 4: the loss card from the bite log
      const LS = await pr.evaluate(() => { const s = BugPath.ui.s; for (let i = 0; i < 4000 && !s.over; i++) { if (!s.running) BugPath.ui.start(); s.bites.moth = (s.bites.moth || 0) + (i === 0 ? 50 : 0); BugPath.ui.step(1); }
        const c = document.querySelector('#maps .lsb'), r = c && c.getBoundingClientRect(); return { mode: BugPath.ui.mode, won: s.won, card: !!c, h: c ? c.querySelector('.lsh').textContent : '', t: c ? c.querySelector('.lst').textContent : '', ic: c ? c.querySelectorAll('canvas[data-tic]').length : 0, fit: !!r && r.left >= 0 && r.right <= innerWidth, live: document.getElementById('live').textContent }; });
      check(LS.mode === 'over' && !LS.won && LS.card && /^Most bites: Moths, \d+ lives$/.test(LS.h) && /Slingshot|Lamp|Pin/.test(LS.t) && LS.ic > 0 && LS.fit, `${tag}: the loss card: ${LS.h}. ${LS.t}`);
      check(/Most bites: Moths/.test(LS.live), `${tag}: the loss card is said`);
      await pr.screenshot({ path: SR('loss') });
      // bug 10: the update bar waits for the wave to end, then sits above the docked bar
      await pr.click('#go'); await pr.waitForTimeout(100); if (await mode(pr) === 'kit') await pr.click('#go');
      const UB = await pr.evaluate(() => { const d = document.createElement('div'); d.id = 'update-banner'; d.className = 'update-banner'; d.textContent = 'New version ready'; document.body.appendChild(d);
        BugPath.ui.start(); const mid = getComputedStyle(d).display; const s = BugPath.ui.s; s.queue = []; s.bugs = []; BugPath.ui.step(2);
        const r = d.getBoundingClientRect(), c = document.getElementById('ctl').getBoundingClientRect(); const o = { mid, after: getComputedStyle(d).display, clear: r.bottom <= c.top + 1, running: s.running }; d.remove(); return o; });
      check(UB.mid === 'none' && UB.after !== 'none' && UB.clear && !UB.running, `${tag}: the update bar is hidden mid-wave, back between waves, above the Start bar (${JSON.stringify(UB)})`);
      // fix 7: a sheet keeps the keyboard in it
      await pr.keyboard.press('p'); await pr.click('#helpp'); await pr.waitForTimeout(100);
      let inside = true; for (let i = 0; i < 6; i++) { await pr.keyboard.press('Tab'); inside = inside && await pr.evaluate(() => document.getElementById('help').contains(document.activeElement)); }
      for (let i = 0; i < 4; i++) { await pr.keyboard.press('Shift+Tab'); inside = inside && await pr.evaluate(() => document.getElementById('help').contains(document.activeElement)); }
      check(inside, `${tag}: How to play keeps Tab and Shift+Tab inside it`);
      await pr.keyboard.press('Escape');
      check(await pr.evaluate(() => document.getElementById('help').hidden && document.activeElement.id === 'helpp'), `${tag}: closed, focus back on How to play`);
      await pr.click('#restartp');
      let inR = true; for (let i = 0; i < 4; i++) { await pr.keyboard.press('Tab'); inR = inR && await pr.evaluate(() => document.getElementById('restart').contains(document.activeElement)); }
      check(inR, `${tag}: the Restart ask keeps Tab inside it`);
      await pr.keyboard.press('Escape');
      // fix 14: no text under .7rem (11.2 px) on the board page with a tower card open, nor on the loadout
      await pr.keyboard.press('Escape');
      const small = async () => pr.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false; const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!t || e.closest('.sr-only')) return false; const r = e.getBoundingClientRect(); const f = parseFloat(getComputedStyle(e).fontSize); return r.width > 0 && f > 0 && f < 11.19; }).map((e) => e.tagName + '.' + e.className + ' ' + getComputedStyle(e).fontSize + ' ' + e.textContent.trim().slice(0, 12)).slice(0, 5));
      await pr.evaluate(() => { const s = BugPath.ui.s; s.gold = 999; BugPath.build(s, 'pin', 2, 2); BugPath.ui.step(0); });
      await tap(pr, 2, 2);
      const sm1 = await small();
      check(!sm1.length, `${tag}: the game page and a tower card: no text under .7rem (${sm1.join(' | ')})`);
      check(await pr.evaluate(() => new Set(Object.values(window.BugPathUI.DOT_SHAPE)).size === 3), `${tag}: Oiled, Wet and Inked dots are 3 shapes`);
      await pr.keyboard.press('Escape');
      // fix 13 + bug 3: Paint Shelf's loadout: red chips and a Fill gaps button that turns them green; ban lines fit their Try tower
      await pr.evaluate(() => { BugPath.ui.s.over = true; BugPath.ui.setMode('pick'); }); await stage(pr, 24, true);
      const K0 = await pr.evaluate(() => ({ mode: BugPath.ui.mode, red: [...document.querySelectorAll('.ka.no')].map((c) => c.dataset.k).join(), fill: !!document.getElementById('kafill'), bans: [...document.querySelectorAll('.bnr')].map((p) => p.textContent).join(' | ') }));
      check(K0.mode === 'kit' && K0.red && K0.fill, `${tag}: Paint Shelf: red chips (${K0.red}) and a Fill gaps button`);
      const KR = await pr.evaluate(() => (document.querySelector('.kitr') || { textContent: '' }).textContent);
      check(/^You own \d+ towers, so you take 6 into each stage\. The Garage\u2019s own towers always come\. Your pick is kept for the next stage\. A banned tower sits out/.test(KR), `${tag}: the loadout says the pick rule (${KR})`);
      check(/Pin\. Try Slingshot: it hits flyers\./.test(K0.bans) && /Ink Pot\. Try Sniper: it hits the Rhino hard\./.test(K0.bans), `${tag}: the ban lines (${K0.bans})`);
      const fb = await pr.locator('#kafill').boundingBox();
      check(fb.height >= 44 && fb.x >= 0 && fb.x + fb.width <= W, `${tag}: Fill gaps: 44 px, fits (${Math.round(fb.width)})`);
      await pr.screenshot({ path: SR('fill-before'), fullPage: true });
      await pr.click('#kafill'); await pr.waitForTimeout(100);
      const K1 = await pr.evaluate(() => ({ red: document.querySelectorAll('.ka.no').length, fill: !!document.getElementById('kafill'), n: BugPath.ui.kitPick ? 0 : 0, toast: document.getElementById('toast').textContent + document.getElementById('home-toast').textContent, live: document.getElementById('live').textContent, picks: document.querySelectorAll('.kitg .kitb[aria-pressed="true"]').length }));
      check(K1.red === 0 && !K1.fill && /Swapped|Added/.test(K1.live) && /Every threat has an answer/.test(K1.live), `${tag}: Fill gaps: no red chip left, the button goes, it says what it swapped (${K1.live})`);
      await pr.screenshot({ path: SR('fill-after'), fullPage: true });
      const sm2 = await small();
      check(!sm2.length, `${tag}: the loadout: no text under .7rem (${sm2.join(' | ')})`);
      await pr.click('#go');
      check(await mode(pr) === 'play' && await pr.evaluate(() => BugPath.ui.s.kit.includes('flytrap') || BugPath.ui.s.kit.includes('pepper')), `${tag}: the run takes the filled pick`);
      await cv1.close();
    }

    // ---- combo-balance (design bug-path-2/combo-balance): coloured bugs on the board (body colour + badge, x1/4 mark),
    // the next-wave chip (aria), the stage theme on the card, the Library card, split roads, the challenge tip (390 + 320) ----
    for (const W of [390, 320]) {
      const tag = 'combo-balance ' + W;
      const { context: cc, page: pc } = await newPage(W, { reducedMotion: 'reduce' });
      await pc.addInitScript(() => {
        if (sessionStorage.getItem('seededCB')) return; sessionStorage.setItem('seededCB', '1');
        const best = {}; for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: m <= 5 || m % 5 === 0 ? 20 : 12, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: { 'rod:0': 'a', 'rod:1': 'a', 'rod:2': 'b' }, run: null, chal: { 2: { f: 0, l: 1 } } }));
      });
      await pc.goto(GAME); await pc.waitForSelector('.world', { state: 'attached' });
      // a red wave on Car Bay with Torches by the left road: the badge draws, a Torch hit on a red bug is marked x1/4 (or x1/2 on oil)
      const red = await pc.evaluate(() => {
        const U = BugPath.ui; U.begin(23, ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp']); const s = U.s; s.gold = 9999;
        [[2, 5], [2, 8]].forEach((q) => BugPath.build(s, 'torch', q[0], q[1])); s.wave = 3; U.start();
        let seen = false, reds = 0; for (let i = 0; i < 400 && !seen; i++) { U.step(4); U.draw(); reds = Math.max(reds, s.bugs.filter((b) => b.col === 'r').length); seen = U.fx.marks.some((t) => /\u00bc|\u00bd/.test(t)); }
        return { seen, reds, tint: BugPathUI.tintDrawn || 0 };
      });
      check(red.reds > 0 && red.tint > 0, `${tag}: red bugs on Car Bay wave 4 draw their badge (${red.reds} red, ${red.tint} badges)`);
      check(red.seen, `${tag}: a Torch hit on a red bug shows its x\u00bc mark`);
      // the next-wave list: a yellow row has its chip and says what it means
      const nw = await pc.evaluate(() => { const U = BugPath.ui; U.setMode('pick'); U.begin(28, ['rod', 'barrel', 'pin', 'ink', 'lamp', 'sling']); U.s.wave = 8; U.draw(); BugPathUI.nextList();
        const rows = [...document.querySelectorAll('#nwl .nw-row')]; const y = rows.find((r) => r.dataset.c.includes('y'));
        return { n: rows.length, chip: !!(y && y.querySelector('.nw-tint')), say: y ? y.getAttribute('aria-label') : '' }; });
      check(nw.chip && /yellow: lightning does a quarter/.test(nw.say), `${tag}: Slate Cross wave 9 has a yellow row with its chip (${nw.say})`);
      // split roads: on Skylight no square reaches both roads with a Tall Rod (2.9)
      const split = await pc.evaluate(() => { const s = BugPath.newGame(27); let both = 0;
        for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { if (!BugPath.canBuild(s, c, r)) continue; const hit = s.paths.map((p) => { for (let d = 0; d < p.len; d += 0.25) if (BugPath.dist(BugPath.posAt(p, d), [c + 0.5, r + 0.5]) <= 2.9) return 1; return 0; }); if (hit[0] && hit[1]) both++; }
        return both; });
      check(split === 0, `${tag}: Skylight: no square reaches both roads at range 2.9 (${split})`);
      // the stage card says the theme; the Library has the Coloured bugs card
      const card = await pc.evaluate(() => BugPathUI.themeText(30));
      check(/Theme: Yellow bugs, then Blue bugs, then Shields/.test(card), `${tag}: Storm Roof's card line: ${card}`);
      await pc.evaluate(() => { BugPath.ui.setMode('home'); window.BugPathLib.open({ tab: 'bugs' }); });
      await pc.waitForTimeout(200);
      await pc.click('button.ti[data-kind="tints"]'); await pc.waitForTimeout(200);
      const lib = await pc.evaluate(() => { const a = document.querySelector('.lcard'); const r = a.getBoundingClientRect(); return { label: a.getAttribute('aria-label'), chips: a.querySelectorAll('.gb.tint svg').length, w: r.width, vw: innerWidth, sx: document.querySelector('.bp-lib') ? document.querySelector('.bp-lib').scrollWidth <= document.querySelector('.bp-lib').clientWidth : true }; });
      check(lib.label === 'Coloured bugs' && lib.chips === 3 && lib.w <= lib.vw && lib.sx, `${tag}: the Library's Coloured bugs card: 3 chips, fits (${JSON.stringify(lib)})`);
      await pc.screenshot({ path: path.join(OUT, `combo-lib-${W}.png`) });
      await pc.evaluate(() => window.BugPathLib.close());
      // the challenge sheet: after a loss, the tip names the key box; the row is bought on its other side: Use it switches it
      const tip = await pc.evaluate(() => { const C = BugPath.CHALLENGES[2]; if (!C.key) return null; BugPath.ui.setMode('home'); BugPathUI.chSheet(2);
        return { row: !document.getElementById('chs-tiprow').hidden, text: document.getElementById('chs-tip').textContent, use: !document.getElementById('chs-use').hidden, key: C.key }; });
      check(tip && tip.row && /helps here/.test(tip.text), `${tag}: the Soak and zap sheet shows the tip after a loss (${tip && tip.text})`);
      if (tip && tip.use) {
        const b = await pc.$('#chs-use'); const bb = await b.boundingBox(); check(bb.height >= 44, `${tag}: Use it is a 44 px tap (${bb.height})`);
        await pc.click('#chs-use');
        const after = await pc.evaluate((k) => { const p = k.split(':'); return [BugPath.ui.save.tree[p[0] + ':' + p[1]] === p[2], document.getElementById('chs-use').hidden, /You have it/.test(document.getElementById('chs-tip').textContent)]; }, tip.key);
        check(after.every(Boolean), `${tag}: Use it switches the row for free and says so (${after})`);
      }
      await pc.screenshot({ path: path.join(OUT, `combo-tip-${W}.png`) });
      await pc.evaluate(() => { document.getElementById('chsheet').hidden = true; });
      await cc.close();
    }

    // ---- offline: stop the server, reload the game from the cache ----
    {
      const { context: c4, page: p4 } = await newPage(390);
      await p4.goto(BASE);
      await p4.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await p4.goto(GAME);
      await p4.waitForSelector('#board', { state: 'attached' });
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('#board', { state: 'attached', timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof BugPath === 'object' && !!BugPath.ui), 'offline: the game loads from the cache');
      await stage(p4, 1);
      await build(p4, 2, 2, 'pin', true);
      await p4.click('#start');
      await p4.waitForTimeout(400);
      check(await p4.evaluate(() => BugPath.ui.s.running && BugPath.ui.s.towers.length === 1), 'offline: build and start a wave');
      await c4.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-bugpath: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
