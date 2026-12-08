// Browser test for Car Park. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8600-8624 node tests/e2e-carpark.js [outDir] [shotsDir]
// Plays through: the first level, a drag, tap-then-tap, a blocked tap, Undo, Reset, Hint, a win at par
// (3 stars, Stats, best), Next level, a win with hints (2 stars), Pause, reload, Exit + the menu's
// Continue, the level picker, last / next level, keys, Daily (+ ?daily), 390 and 320 px, offline,
// 0 outside requests. shotsDir: start / mid / win at 390 and 320, light and dark.
// Port: E2E_PORTS range (default 8600-8624), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-carpark');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const P = require('../games/carpark/carpark.js');

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let i = 0; i < 40; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/carpark/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const attr = async (a) => page.getAttribute('#board', a);
  const moves = async () => Number(await attr('data-moves'));
  const pos = async () => (await attr('data-pos')).split(',').map(Number);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.carpark.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.carpark || null; });
  const state = async () => P.decode(await saved());
  // Screen point of the middle of cell (r, c) of the lot.
  const at = (r, c) => page.evaluate(([r2, c2]) => {
    const b = document.getElementById('board'), m = b.getScreenCTM(), p = b.createSVGPoint();
    p.x = 2 + c2 * 10 + 5; p.y = 2 + r2 * 10 + 5;
    const q = p.matrixTransform(m);
    return { x: q.x, y: q.y };
  }, [r, c]);
  const cellOf = (st, i, p, k) => { const c = st.cars[i]; return c.h ? [c.r, p + k] : [p + k, c.c]; };
  const tapCell = async (r, c) => { const q = await at(r, c); await page.mouse.click(q.x, q.y); };
  const tapCar = async (st, i) => { const [r, c] = cellOf(st, i, st.pos[i], 0); await tapCell(r, c); };
  // Tap-then-tap: the car, then the far cell it should cover.
  const tapMove = async (st, i, to) => {
    await tapCar(st, i);
    const len = st.cars[i].len, k = to < st.pos[i] ? 0 : len - 1, [r, c] = cellOf(st, i, to, k);
    await tapCell(r, c);
  };
  const dragMove = async (st, i, to) => {
    const [r, c] = cellOf(st, i, st.pos[i], 0), [r2, c2] = cellOf(st, i, to, 0);
    const a = await at(r, c), b = await at(r2, c2);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let k = 1; k <= 5; k++) await page.mouse.move(a.x + (b.x - a.x) * k / 5, a.y + (b.y - a.y) * k / 5);
    await page.mouse.up();
  };
  const ready = async () => { await page.waitForSelector('g.car'); if (await page.isVisible('#panel')) await page.click('#resume'); };

  // ---- menu first, so the service worker is installed; then the game ----
  for (let i = 0; i < 20; i++) {
    const r = await page.goto(BASE).catch(() => null);
    if (r && r.ok()) break;
    await new Promise((r2) => setTimeout(r2, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // a new game's card is in Categories, not on the front page
  check(await page.isVisible('#g-quick a.card[href="games/carpark/"]') && (await page.textContent('a.card[href="games/carpark/"]')).includes('Car Park'), 'menu: Car Park card in Categories');
  await page.goto(GAME + 'index.html');
  await page.waitForSelector('g.car');
  await page.goto(GAME);
  await page.waitForSelector('g.car');
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');
  const L1 = P.create(0);
  check((await page.textContent('#code')) === 'Level 1' && (await page.textContent('#band')) === 'Easy' && (await page.textContent('#par')) === String(L1.lv.par),
    'a first visit opens Level 1 (Easy) with its par');
  check(await page.locator('g.car').count() === L1.cars.length && await page.locator('g.car.cred').count() === 1, 'every car drawn, one red car');
  check((await pos()).join() === L1.pos.join(), 'cars where the level says');

  // ---- a drag, tap-then-tap, a blocked tap ----
  const path1 = P.solve(L1.cars, L1.pos);
  let st = await state();
  await dragMove(st, path1[0].car, path1[0].to);
  st = await state();
  check(await moves() === 1 && st.pos[path1[0].car] === path1[0].to, 'a drag slides the car (1 move)');
  if (path1.length > 2) {
    await tapMove(st, path1[1].car, path1[1].to);
    st = await state();
    check(await moves() === 2 && st.pos[path1[1].car] === path1[1].to, 'tap a car, then a square: it slides there (2 moves)');
  }
  const red = await state();
  const rg = P.range(red.cars, red.pos, 0);
  if (rg[1] < 4) {
    await tapCar(red, 0);
    check((await page.textContent('#msg')).includes('tap where'), 'a tapped car is chosen: "Now tap where it should go"');
    check(await page.locator('g.car.cred.sel').count() === 1, 'the chosen car is outlined');
    if (P.grid(red.cars, red.pos)[2 * 6 + 5] < 0) {
      await tapCell(2, 5);
      const after = await state();
      check(after.pos[0] === rg[1] && (rg[1] > red.pos[0] || (await page.textContent('#msg')).includes('blocked')),
        'a tap past a blocker: the car goes as far as it can, or "That way is blocked."');
    } else {
      await tapCar(red, 0);
      check(await page.locator('g.car.sel').count() === 0, 'tap the chosen car again: let go');
    }
  }

  // ---- Undo, Reset ----
  const m0 = await moves();
  await page.click('#undo');
  check(await moves() === m0 - 1, 'Undo takes back a move');
  await page.click('#reset');
  check(await moves() === 0 && (await pos()).join() === L1.pos.join() && await page.isDisabled('#undo'), 'Reset puts every car back');

  // ---- a win at par with tap-then-tap: 3 stars ----
  for (const m of path1) { const s = await state(); await tapMove(s, m.car, m.to); }
  check((await attr('data-won')) === '1' && await moves() === L1.lv.par, `out in par (${L1.lv.par} moves)`);
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-stars')) === '\u2605\u2605\u2605' && (await page.textContent('#ov-title')).includes('par'), 'win box: 3 stars, "on par"');
  let s = await stats();
  check(s && s.won === 1 && s.sums.stars === 3 && s.best.easy && s.best.easy.timeMs > 0, 'Stats: a win, 3 stars, best time on Easy');
  check(JSON.stringify((await page.evaluate(() => JSON.parse(localStorage.getItem('og.carpark.best.v1')))).L1) === JSON.stringify({ m: L1.lv.par, s: 3 }), 'best kept: L1 par moves, 3 stars');
  await page.screenshot({ path: path.join(OUT, 'win.png') });
  await page.click('#ov-next');
  check((await page.textContent('#code')) === 'Level 2' && await moves() === 0, 'Next level: Level 2');

  // ---- Hint: shows the next move; following hints wins with 2 stars ----
  await page.click('#hint');
  const h = P.hint(await state());
  check(await page.locator(`g.car.hint[data-i="${h.car}"]`).count() === 1 && await page.isVisible('rect.ghost') &&
    (await page.textContent('#msg')).includes(h.left + ' moves to go'), 'Hint marks the car and a dashed spot, "N moves to go"');
  for (let k = 0; k < 40 && !(await attr('data-won')); k++) {
    const cur = await state(), hh = P.hint(cur);
    await dragMove(cur, hh.car, hh.to);
  }
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-stars')) === '\u2605\u2605\u2606' && (await page.textContent('#ov-text')).includes('Hints: 1'), 'with a hint: 2 stars at most');
  await page.click('#ov-close');
  check(!(await page.isVisible('#overlay')) && await page.isDisabled('#undo') && await page.isDisabled('#hint'), 'See lot: the end lot, no Undo or Hint');

  // ---- Pause, reload, Continue ----
  await page.click('#next');
  check((await page.textContent('#code')) === 'Level 3', 'next: Level 3');
  st = await state();
  const p3 = P.solve(st.cars, st.pos);
  await dragMove(st, p3[0].car, p3[0].to);
  await page.click('#pause');
  check(await page.isVisible('#panel') && (await page.textContent('#pn-text')).includes('Level 3'), 'Pause covers the lot');
  await page.click('#resume');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel'), 'P pauses');
  await page.keyboard.press('p');
  const before = await pos();
  await page.reload(); await page.waitForSelector('g.car');
  check(await page.isVisible('#panel') && await moves() === 1 && (await pos()).join() === before.join(), 'reload: the game is back, paused');
  await page.click('#resume');
  await page.click('a[data-exit]');
  await page.waitForURL((u) => u.href === BASE);
  await page.waitForSelector('#mine');
  const cont = await page.textContent('#continue').catch(() => '');
  check(cont.includes('Car Park') && cont.includes('Level 3'), 'menu: Continue row for Car Park, Level 3');
  await page.goto(GAME); await ready();

  // ---- keys: Space picks a car, arrows slide it ----
  await page.click('#prev');
  check((await page.textContent('#code')) === 'Level 2', 'last level: Level 2');
  await page.focus('#board');
  st = await state();
  let mover = -1, dir = 0;
  for (let i = 0; i < st.cars.length && mover < 0; i++) {
    const r2 = P.range(st.cars, st.pos, i);
    if (r2[1] > st.pos[i]) { mover = i; dir = 1; } else if (r2[0] < st.pos[i]) { mover = i; dir = -1; }
  }
  for (let k = 0; k <= mover; k++) await page.keyboard.press(' ');
  check(await page.locator(`g.car.sel[data-i="${mover}"]`).count() === 1, 'Space picks the next car');
  await page.keyboard.press(st.cars[mover].h ? (dir > 0 ? 'ArrowRight' : 'ArrowLeft') : (dir > 0 ? 'ArrowDown' : 'ArrowUp'));
  check(await moves() === 1 && (await pos())[mover] === st.pos[mover] + dir, 'an arrow slides it one square');
  await page.keyboard.press('u');
  check(await moves() === 0, 'U: undo');

  // ---- the level picker ----
  await page.click('#levels');
  check(await page.isVisible('#picker') && await page.locator('#pk-grid button').count() === 50, 'Levels: 50 a band');
  check((await page.getAttribute('#pk-grid button:nth-child(1)', 'aria-label')).includes('3 of 3 stars') &&
    (await page.getAttribute('#pk-grid button:nth-child(2)', 'aria-label')).includes('2 of 3 stars'), 'Levels: stars shown on solved levels');
  await page.click('#pk-bands button:nth-child(4)');
  check((await page.textContent('#pk-sum')).startsWith('Expert'), 'Expert band');
  await page.click('#pk-grid button:nth-child(1)');
  check(!(await page.isVisible('#picker')) && (await page.textContent('#code')) === 'Level 151' && (await page.textContent('#band')) === 'Expert' &&
    (await page.textContent('#par')) === String(P.level(150).par), 'pick Level 151 (Expert)');

  // ---- Daily, ?daily ----
  await page.click('#daily');
  const dc = P.dailyCode(new Date());
  check((await page.textContent('#code')) === dc && await page.isVisible('#daily-tag') && await page.isDisabled('#next') &&
    (await page.textContent('#par')) === String(P.daily(dc).par), 'Daily: today\'s lot ' + dc + ', its par, Daily tag');
  await page.click('#levels');
  await page.click('#pk-grid button:nth-child(1)');
  await page.goto(GAME + '?daily'); await ready();
  check((await page.textContent('#code')) === dc && !page.url().includes('daily'), '?daily opens today\'s lot');

  // ---- 390 and 320 px ----
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: w === 320 ? 640 : 844 });
    await page.goto(GAME); await ready();
    const m = await page.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect();
      const btns = [...document.querySelectorAll('.tools .btn, #pause')].map((x) => x.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, bw: b.right, cell: b.width * 10 / 69, minH: Math.min(...btns.map((r) => r.height)), right: Math.max(...btns.map((r) => r.right)) };
    });
    check(m.sw <= w && m.bw <= w && m.right <= w, `${w}px: nothing wider than the screen (page ${m.sw}, lot ${Math.round(m.bw)})`);
    check(m.cell >= 40 && m.minH >= 44, `${w}px: squares ${m.cell.toFixed(1)} px, buttons 44 px+`);
    const before2 = await moves(), cur = await state(), hh = P.hint(cur);
    await dragMove(cur, hh.car, hh.to);
    check(await moves() === before2 + 1, `${w}px: a drag moves a car`);
    await page.screenshot({ path: path.join(OUT, `play-${w}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- no outside requests ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const url of [GAME, GAME + 'index.html']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('g.car', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await ready();
  await page.click('#levels');
  await page.click('#pk-grid button:nth-child(5)');
  const off = await state(), oh = P.hint(off);
  await dragMove(off, oh.car, oh.to);
  check(await moves() === 1, 'offline: another level and a move');
  await context.setOffline(false);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));

  // ---- screenshots for review ----
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const srv2 = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 800));
    const lv = P.create(120), sol = P.solve(lv.cars, lv.pos);
    const mid = P.create(120); sol.slice(0, 5).forEach((m) => P.move(mid, m.car, m.to));
    const win = P.create(120); sol.forEach((m) => P.move(win, m.car, m.to));
    for (const w of [390, 320]) {
      for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2 });
        const pg = await ctx.newPage();
        for (const [name, g] of [['start', lv], ['mid', mid], ['win', win]]) {
          await pg.goto(BASE + 'whatsnew/');  // not the game: its pagehide save would win
          await pg.evaluate(([t, o]) => {
            localStorage.setItem('og.theme.v1', t);
            localStorage.setItem('og.carpark.v1', JSON.stringify(o));
          }, [theme, Object.assign(P.encode(g), { won: g.won, recorded: true })]);
          await pg.goto(GAME); await pg.waitForSelector('g.car');
          if (await pg.isVisible('#panel')) await pg.click('#resume');
          await pg.waitForTimeout(450);
          await pg.screenshot({ path: path.join(SHOTS, `${name}-${theme}-${w}.png`), fullPage: true });
        }
        await ctx.close();
      }
    }
    srv2.kill();
    console.log('shots in ' + SHOTS);
  }

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
