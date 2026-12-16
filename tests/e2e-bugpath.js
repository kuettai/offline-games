// Browser test for Bug Path. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-bugpath.js [outDir]
// Categories card, the map list (locked maps), tap-build-upgrade-sell (full gold for a fresh tower), Start wave,
// pause (button, P, Esc, page hidden) stops time, 2x speed, the save between waves (reload in a wave),
// a map won opens the next, Exit + Continue row, 390 and 320 px (fits, 44 px taps, the sheet
// docks away from the square), light only when the app theme is dark (like Pip Climb), reduced motion, offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath');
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
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v1')));
  const mode = (page) => page.evaluate(() => BugPath.ui.mode);
  // Tap the centre of square (c, r) on the board.
  async function tap(page, c, r) {
    const b = await page.locator('#board').boundingBox(), t = await page.evaluate(() => BugPath.ui.tile);
    await page.mouse.click(b.x + 2 + (c + 0.5) * t, b.y + 2 + (r + 0.5) * t);
  }
  const time = (page) => page.evaluate(() => BugPath.ui.s.time);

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
    check(await mode(page) === 'pick' && await page.isVisible('#panel'), 'first visit: the map list');
    check(await page.locator('.mapb').count() === 3 && await page.isEnabled('.mapb[data-map="1"]') &&
      await page.isDisabled('.mapb[data-map="2"]') && await page.isDisabled('.mapb[data-map="3"]'), 'map 1 open, maps 2 and 3 locked');
    check((await page.getAttribute('.mapb[data-map="2"]', 'aria-label')).includes('Win Switchback to open'), 'a locked map says how to open it');
    check(await page.isDisabled('#pause') && await page.isDisabled('#start'), 'no pause or start before a map');
    await page.click('.mapb[data-map="1"]');
    check(await mode(page) === 'play' && await page.isHidden('#panel'), 'map 1 starts');
    check((await page.textContent('#lives')) === '20' && (await page.textContent('#gold')) === '180' && (await page.textContent('#wave')) === '0/20', 'HUD: 20 lives, 180 gold, wave 0/20');
    check((await page.textContent('#next')).includes('Wave 1:'), 'the next wave is shown');

    // ---- tap, build, upgrade, sell ----
    await tap(page, 1, 1);
    check((await page.textContent('#sheet')).includes('Bugs walk here'), 'tap the path: Bugs walk here');
    await tap(page, 2, 2);
    check(await page.locator('.pick').count() === 5, 'tap an empty square: 5 tower cards');
    check(await page.getAttribute('.pick[data-k="pin"]', 'aria-label') === 'Build Pin, 50 gold', 'cards have aria labels');
    await page.click('.pick[data-k="pin"]');
    check((await page.textContent('#gold')) === '130' && await ui(page, () => BugPath.ui.s.towers.length) === 1, 'Pin built: 130 gold');
    check(await page.isVisible('#up') && (await page.textContent('#sell')).includes('+50 gold, all back'), 'the new tower: upgrade and sell for all its gold');
    await page.click('#up');
    check((await page.textContent('#gold')) === '85' && await ui(page, () => BugPath.ui.s.towers[0].lvl) === 1, 'upgrade: Quick Pins, 85 gold');
    await page.click('#sell');
    check((await page.textContent('#gold')) === '180' && await ui(page, () => BugPath.ui.s.towers.length) === 0, 'sell between waves: all 95 back');
    await tap(page, 2, 2); await page.click('.pick[data-k="pin"]');
    await tap(page, 2, 4); await page.click('.pick[data-k="ink"]');
    check((await page.textContent('#gold')) === '40', 'Pin + Ink Pot: 40 gold');
    await tap(page, 4, 4);
    check(await page.isDisabled('.pick[data-k="pin"]') && await page.isDisabled('.pick[data-k="stamp"]'), 'cards you cannot pay for are off');
    await tap(page, 4, 4);
    check(await ui(page, () => BugPath.ui.sel === null), 'tap the same square again: cleared');
    let sv = await saved(page);
    check(sv.run && sv.run.towers.length === 2 && sv.run.wave === 0, 'saved between waves: 2 towers');

    // ---- start, pause, 2x ----
    await page.click('#start');
    check(await ui(page, () => BugPath.ui.s.running) && await page.isDisabled('#start') && (await page.textContent('#start-l')).includes('Wave 1 coming'), 'Start wave 1: running, Start off');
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
    check(await page.getAttribute('#speed', 'aria-pressed') === 'true', '2x pressed');
    t0 = await time(page); await page.waitForTimeout(800); const d2 = await time(page) - t0;
    check(d1 > 0.4 && d2 > d1 * 1.5, `2x runs about twice as fast (${d1.toFixed(2)} s, then ${d2.toFixed(2)} s)`);
    await page.keyboard.press('2');
    check(await ui(page, () => BugPath.ui.speed) === 1, 'key 2: back to 1x');
    await page.keyboard.press('p');
    check(await mode(page) === 'paused', 'P pauses');
    await page.keyboard.press('p');
    // ---- reload in a wave: back to before it ----
    await page.reload();
    await page.waitForSelector('#board', { state: 'attached' });
    check(await mode(page) === 'paused' && await ui(page, () => BugPath.ui.s.wave === 0 && !BugPath.ui.s.running && BugPath.ui.s.towers.length === 2), 'reload in a wave: paused, before wave 1, towers kept');
    check(await ui(page, () => BugPath.ui.s.towers.every((t) => t.fresh)), 'the towers are still fresh (wave 1 did not count)');
    await page.click('#go');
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
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('/games/'));
    await page.goto(BASE);
    await page.waitForSelector('#continue-wrap', { state: 'attached' });
    const cont = await page.locator('a.continue[href*="bugpath"]').first().textContent().catch(() => '');
    check(cont.includes('Bug Path') && cont.includes('Switchback') && cont.includes('Wave 2'), 'Continue row: Bug Path, Switchback, Wave 2 (' + cont.trim().replace(/\s+/g, ' ') + ')');

    // ---- a map won opens the next; best per map ----
    await page.goto(GAME);
    await page.waitForSelector('#board', { state: 'attached' });
    await page.click('#go');
    await ui(page, () => { const s = BugPath.ui.s; s.wave = 19; s.lives = 12; BugPath.ui.start(); s.queue = []; s.bugs = []; BugPath.ui.step(2); });
    check(await mode(page) === 'over' && (await page.textContent('#pn-title')) === 'Map held' && (await page.textContent('#pn-text')).includes('Spiral is open'), 'win: Map held, Spiral is open');
    sv = await saved(page);
    check(sv.run === null && sv.best[1].won && sv.best[1].lives === 12, 'saved: best for map 1, 12 lives, no run');
    check(await ui(page, () => (JSON.parse(localStorage.getItem('og.stats.v1')).games.bugpath || {}).won) === 1, 'Stats: one map held');
    await page.screenshot({ path: path.join(OUT, 'win-390.png') });
    await page.click('#again');
    check(await page.isEnabled('.mapb[data-map="2"]') && await page.isDisabled('.mapb[data-map="3"]') && (await page.textContent('.mapb[data-map="1"]')).includes('Won'), 'maps: Spiral open, Two Gates locked, Switchback marked won');
    await page.click('.mapb[data-map="2"]');
    check(await ui(page, () => BugPath.ui.s.map) === 2, 'Spiral starts');
    await ui(page, () => { const s = BugPath.ui.s; BugPath.ui.start(); s.lives = 0; BugPath.ui.step(1); });
    check(await mode(page) === 'over' && (await page.textContent('#pn-title')) === 'The bugs got in', 'a loss: The bugs got in');
    await context.close();

    // ---- 390 and 320 (light only, like Pip Climb): fits, tap sizes, sheet ----
    for (const W of [390, 320]) {
      const th = 'light';
      const { context: c3, page: p3 } = await newPage(W);
      await p3.goto(GAME);
      await p3.waitForSelector('#board', { state: 'attached' });
      await p3.click('.mapb[data-map="1"]');
      const box = await p3.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect();
        return { board: r('board').bottom, ctl: r('ctl').bottom, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, tile: BugPath.ui.tile };
      });
      check(box.sw <= box.cw, `${W} ${th}: no sideways scroll`);
      check(box.board <= box.ih && box.ctl <= box.ih, `${W} ${th}: the board and Start fit the first screen (board ${Math.round(box.board)}, start ${Math.round(box.ctl)}, ${box.ih})`);
      check(box.tile >= 40, `${W} ${th}: squares at least 40 px (${box.tile})`);
      await tap(p3, 2, 8);
      const small = await p3.evaluate(() => [...document.querySelectorAll('.bar .btn, #start, #speed, .pick')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => b.id || b.className));
      check(small.length === 0, `${W} ${th}: every button at least 44 px` + (small.length ? ': ' + small.join(', ') : ''));
      if (W === 320) {
        const sh = await p3.evaluate(() => { const r = document.getElementById('sheet').getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
        const sq = await p3.locator('#board').boundingBox();
        check(sh.bottom <= sq.y + 2 + 8 * box.tile + 1, `320 ${th}: a low square: the sheet floats above it`);
        await tap(p3, 2, 2);
        await tap(p3, 2, 2);
        await tap(p3, 4, 2);
        const sh2 = await p3.evaluate(() => document.getElementById('sheet').getBoundingClientRect().top);
        check(sh2 >= sq.y + 2 + 3 * box.tile, `320 ${th}: a high square: the sheet sits below it`);
      }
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
      await p6.click('.mapb[data-map="1"]');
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

    // ---- reduced motion ----
    {
      const { context: c2, page: q } = await newPage(390, { reducedMotion: 'reduce' });
      await q.goto(GAME);
      await q.waitForSelector('#board', { state: 'attached' });
      await q.click('.mapb[data-map="1"]');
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
      await p4.click('.mapb[data-map="1"]');
      await tap(p4, 2, 2); await p4.click('.pick[data-k="pin"]');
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
