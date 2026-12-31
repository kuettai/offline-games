// Browser test for Roll Brick. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-rollbrick.js [outDir]
// Categories card, level 1 by arrows / keys / swipes to a clear, a fall + Undo, Reset, a switch and bridge,
// pause + reload, levels list, Daily (button and ?daily), reduced motion, Exit, 390 and 320 px, dark,
// offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const R = require('../games/rollbrick/rollbrick.js');
const { tapPad, padMode } = require('./e2e-pad-util.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rollbrick');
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
const ARROW = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/rollbrick/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    await padMode(context, 'x');
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.rollbrick.v1')));
  const mode = (page) => page.evaluate(() => RollBrick.ui.mode);
  const pose = (page) => page.evaluate(() => { const b = RollBrick.ui.st.b; return b.x + ',' + b.y + ',' + b.o; });
  const panelShown = (page, title) => page.waitForFunction((t) => !document.getElementById('panel').hidden &&
    document.getElementById('pn-title').textContent.includes(t), title, { timeout: 5000 }).then(() => true, () => false);
  const settle = (page) => page.waitForFunction(() => !RollBrick.ui.anim && RollBrick.ui.mode !== 'falling', null, { timeout: 5000 }).catch(() => {});
  const arrow = async (page, d) => { await tapPad(page, d); await settle(page); };
  const key = async (page, d) => { await page.keyboard.press(ARROW[d]); await settle(page); };
  const swipe = async (page, d) => {
    const b = await page.locator('#board').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    const [dx, dy] = R.DIRS[d];
    await page.dispatchEvent('#board', 'pointerdown', { clientX: cx, clientY: cy, pointerId: 7, button: 0, isPrimary: true });
    await page.dispatchEvent('#board', 'pointerup', { clientX: cx + dx * 60, clientY: cy + dy * 60, pointerId: 7, button: 0, isPrimary: true });
    await settle(page);
  };

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    check(await page.locator('#mine-list a[href="games/rollbrick/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/rollbrick/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Roll Brick') && await card.locator('svg').count() > 0,
      'Categories has a Roll Brick card with its icon');
    await page.goto(GAME + 'index.html');
    await page.waitForSelector('#board', { state: 'attached' });
    await page.goto(GAME);
    await page.waitForSelector('#board', { state: 'attached' });
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- level 1: start panel, a fall, Undo, Reset, then the answer by arrows, keys and swipes ----
    const l1 = R.level(1), p1 = R.solve(l1).path;
    check(await panelShown(page, 'Level 1'), 'start panel: Level 1');
    check((await page.textContent('#pn-text')).includes('Par ' + l1.par), 'start panel gives the par');
    check((await page.textContent('#par')) === String(l1.par) && (await page.textContent('#moves')) === '0', 'top row: par and 0 moves');
    await page.screenshot({ path: path.join(OUT, 'start-390.png') });
    // Find a first move that falls off.
    const g1 = R.grid(l1), bad = 'UDLR'.split('').find((d) => R.move(g1, R.startState(l1), d).fell);
    await page.click('#go');
    check(await mode(page) === 'playing' && await page.isHidden('#panel'), 'Start: playing');
    await arrow(page, bad);
    check(await panelShown(page, 'It fell'), 'off the floor: It fell');
    check((await page.textContent('#go-label')) === 'Undo' && await page.isVisible('#again'), 'fall panel: Undo and Reset');
    check(await page.evaluate(() => RollBrick.ui.falls) === 1 && (await page.textContent('#moves')) === '0', 'a fall is not a move');
    await page.screenshot({ path: path.join(OUT, 'fell-390.png') });
    await page.waitForTimeout(300);
    await page.click('#go');
    check(await mode(page) === 'playing' && await pose(page) === l1.start.join(',') + ',S', 'Undo after a fall: back where it was');
    await arrow(page, p1[0]);
    await arrow(page, p1[1]);
    check((await page.textContent('#moves')) === '2', 'two moves counted');
    await page.click('#undo'); await settle(page);
    check((await page.textContent('#moves')) === '1', 'Undo takes back one move');
    await page.click('#reset'); await settle(page);
    check((await page.textContent('#moves')) === '0' && await pose(page) === l1.start.join(',') + ',S', 'Reset: back to the start');
    for (let i = 0; i < p1.length; i++) {
      const d = p1[i];
      if (i % 3 === 0) await arrow(page, d); else if (i % 3 === 1) await key(page, d); else await swipe(page, d);
    }
    check(await panelShown(page, 'Level 1 cleared'), 'the answer clears level 1 (arrows, keys and swipes)');
    check((await page.textContent('#pn-stars')).replace(/\s/g, '') === '\u2605\u2605\u2605' && await page.locator('#pn-stars .off').count() === 0, 'three stars in par');
    check((await page.textContent('#go-label')) === 'Next level' && await page.isVisible('#again'), 'Next level and Play again');
    let s = await saved(page);
    check(s.best[1] === 3 && s.moves[1] === l1.par && s.cur === null && s.at === 2, 'saved: level 1 three stars, par moves, at level 2');
    const st = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.rollbrick);
    check(st && st.played === 1 && st.sums.moves === l1.par && st.sums.falls === 1 && st.best.all.score === 1 && st.dist['3'] === 1, 'stats: 1 clear, moves, 1 fall, best level 1, a 3-star');
    await page.screenshot({ path: path.join(OUT, 'win-390.png') });

    // ---- level 2: pause, save, reload ----
    await page.waitForTimeout(300);
    await page.click('#go');
    check((await page.textContent('#lv')) === '2' && await mode(page) === 'ready', 'Next level: level 2');
    const p2 = R.solve(R.level(2)).path;
    await key(page, p2[0]);
    await key(page, p2[1]);
    check(await mode(page) === 'playing', 'an arrow key starts the level');
    await page.waitForTimeout(200);
    await page.keyboard.press('p');
    check(await mode(page) === 'paused' && await panelShown(page, 'Paused'), 'P pauses');
    check(await page.evaluate(() => getComputedStyle(document.getElementById('board')).visibility) === 'hidden', 'pause hides the board');
    s = await saved(page);
    check(s.paused === true && s.cur.lv === 2 && s.cur.path === p2.slice(0, 2) && s.cur.t > 100, 'paused save: level 2, 2 moves, time');
    await key(page, p2[2]);
    check((await page.textContent('#moves')) === '2', 'no moves while paused');
    await page.reload();
    await page.waitForSelector('#board', { state: 'attached' });
    check(await mode(page) === 'paused' && (await page.textContent('#moves')) === '2' && (await page.textContent('#lv')) === '2', 'reload: level 2 paused, 2 moves');
    await page.keyboard.press('Escape');
    check(await mode(page) === 'playing', 'Esc resumes');
    for (const d of p2.slice(2)) await key(page, d);
    check(await panelShown(page, 'Level 2 cleared'), 'level 2 cleared after reload');

    // ---- a level with a switch and a bridge (its own page, levels 1-20 cleared) ----
    {
      const n21 = 21, l21 = R.level(n21), p21 = R.solve(l21).path;
      const { context: cs, page: ps } = await newPage(390);
      await ps.addInitScript((n) => {
        if (sessionStorage.getItem('seeded')) return;
        const best = {}; for (let i = 1; i < n; i++) best[i] = 2;
        localStorage.setItem('og.rollbrick.v1', JSON.stringify({ v: 1, best, moves: {}, days: {}, cur: null, at: n }));
        sessionStorage.setItem('seeded', '1');
      }, n21);
      await ps.goto(GAME);
      await ps.waitForSelector('#board', { state: 'attached' });
      check((await ps.textContent('#lv')) === String(n21) && (await ps.textContent('#pn-text')).includes('round switch'), 'level 21 says what is new: a round switch');
      const g21 = R.grid(l21);
      let stt = R.startState(l21), firstToggle = -1;
      for (let i = 0; i < p21.length; i++) { const r = R.move(g21, stt, p21[i]); stt = { b: r.b, mask: r.mask }; if (r.toggled.length) { firstToggle = i; break; } }
      await ps.click('#go');
      for (let i = 0; i <= firstToggle; i++) await arrow(ps, p21[i]);
      check((await ps.textContent('#msg')).includes('Bridge 1 opened'), 'the switch opens bridge 1');
      await ps.screenshot({ path: path.join(OUT, 'switch-390.png') });
      for (const d of p21.slice(firstToggle + 1)) await arrow(ps, d);
      check(await panelShown(ps, 'Level ' + n21 + ' cleared'), 'level 21 cleared over the bridge');
      await cs.close();
    }

    // ---- levels list ----
    await page.waitForTimeout(300);
    await page.click('#levels summary');
    check(await page.locator('.lvb').count() === 60, '60 level buttons');
    check(await page.isDisabled('.lvb[data-n="4"]') && !(await page.isDisabled('.lvb[data-n="3"]')), 'level 4 locked, 3 open');
    check((await page.getAttribute('.lvb[data-n="1"]', 'aria-label')).includes('3 stars'), 'level 1 shows its stars');
    await page.click('.lvb[data-n="1"]');
    check((await page.textContent('#lv')) === '1' && await mode(page) === 'ready', 'pick level 1 from the list');

    // ---- Daily ----
    await page.click('#daily');
    check(await page.isVisible('#daily-tag') && await panelShown(page, 'Daily'), 'Daily button: Daily tag and panel');
    const day = await page.evaluate(() => RollBrick.ui.lv.day);
    check(day === await page.evaluate(() => RollBrick.dayKey(new Date())), 'the Daily is today\u2019s');
    await page.goto(GAME + '?daily');
    await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 }).catch(() => {});
    check(await page.isVisible('#daily-tag'), '?daily opens the Daily');
    const pd = await page.evaluate(() => RollBrick.solve(RollBrick.ui.lv).path);
    for (const d of pd) await key(page, d);
    check(await panelShown(page, 'Daily cleared'), 'Daily cleared');
    s = await saved(page);
    check(s.days[day] === 3, 'Daily stars saved for today');
    check(await page.evaluate(() => Stats.dailyDone('rollbrick')), 'Today tick: the Daily counts as done');
    await page.waitForTimeout(400);

    // ---- Exit ----
    await page.click('#go');
    const pn = await page.evaluate(() => RollBrick.solve(RollBrick.ui.lv).path);
    await key(page, pn[0]);
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('rollbrick'), { timeout: 5000 }).catch(() => {});
    check(!page.url().includes('rollbrick'), 'Exit opens the menu');
    s = await saved(page);
    check(s.paused === true && s.cur && s.cur.path === pn[0], 'Exit saves the game paused');
    check((await page.textContent('#continue-list')).includes('Roll Brick'), 'the menu offers Continue for it');
    await context.close();

    // ---- reduced motion: no tween, no drop, no shake ----
    {
      const { context: c2, page: q } = await newPage(390, { reducedMotion: 'reduce' });
      await q.goto(GAME);
      await q.waitForSelector('#board', { state: 'attached' });
      await q.click('#go');
      const lv = R.level(1), d = R.solve(lv).path[0];
      await tapPad(q, d);
      check(await q.evaluate(() => RollBrick.ui.anim === null), 'reduced motion: the brick jumps (no tween)');
      const badD = 'UDLR'.split('').find((x) => R.move(R.grid(lv), R.startState(lv), x).fell);
      await q.click('#undo');
      await tapPad(q, badD);
      check(await q.evaluate(() => RollBrick.ui.mode === 'fell' && !document.getElementById('wrap').classList.contains('shake')), 'reduced motion: a fall shows at once, no shake');
      await c2.close();
    }

    // ---- 320 and 390 px: fits, no sideways scroll ----
    for (const W of [390, 320]) {
      const { context: c3, page: p3 } = await newPage(W, { viewport: { width: W, height: W === 320 ? 568 : 844 } });
      await p3.addInitScript(() => {
        if (!sessionStorage.getItem('seeded')) {
          const best = {}; for (let i = 1; i < 60; i++) best[i] = 2;
          localStorage.setItem('og.rollbrick.v1', JSON.stringify({ v: 1, best, moves: {}, days: {}, cur: null, at: 60 }));
          sessionStorage.setItem('seeded', '1');
        }
      });
      await p3.goto(GAME);
      await p3.waitForSelector('#board', { state: 'attached' });
      const box = await p3.evaluate(() => {
        const r = document.getElementById('wrap').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect(),
          pad = document.querySelector('.gpad').getBoundingClientRect();
        const btn = [...document.querySelectorAll('.tools .btn')].map((b) => b.getBoundingClientRect());
        return { l: r.left, r: r.right, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, top: t.right, pad: pad.right,
          minBtn: Math.min(...btn.map((b) => Math.min(b.width, b.height))), padBottom: document.querySelector('.gpad-face').getBoundingClientRect().bottom, face: document.querySelector('.gpad-face').getBoundingClientRect().height };
      });
      check(box.l >= 0 && box.r <= W && box.sw <= box.cw && box.top <= W && box.pad <= W, `${W} px: board, top row and pad fit, no sideways scroll`);
      check(box.minBtn >= 44, `${W} px: Undo and Reset 44 px or more (${Math.round(box.minBtn)})`);
      check(box.face >= 110, `${W} px: the pad is a big target (${Math.round(box.face)} px tall)`);
      check(W !== 320 || box.padBottom <= 568 + 40, `${W} px: the arrows are near the first screen on a short phone (${Math.round(box.padBottom)})`);
      check(await p3.evaluate(() => getComputedStyle(document.getElementById('wrap')).touchAction) === 'manipulation', `${W} px: .no-zoom board`);
      check((await p3.textContent('#lv')) === '60', `${W} px: level 60 (the widest)`);
      await p3.click('#go');
      await tapPad(p3, R.solve(R.level(60)).path[0]);
      await settle(p3);
      await p3.screenshot({ path: path.join(OUT, `play-${W}.png`) });
      if (W === 320) {
        await p3.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); window.dispatchEvent(new Event('themechange')); });
        await p3.waitForTimeout(100);
        await p3.screenshot({ path: path.join(OUT, 'play-320-dark.png') });
      }
      await c3.close();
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
      check(await p4.evaluate(() => typeof RollBrick === 'object' && !!RollBrick.ui && RollBrick.COUNT === 60), 'offline: the game and its levels load from the cache');
      await p4.click('#go');
      await arrow(p4, R.solve(R.level(1)).path[0]);
      check((await p4.textContent('#moves')) === '1', 'offline: the brick tips');
      await p4.click('#daily');
      check(await p4.evaluate(() => !!RollBrick.ui.lv.day), 'offline: the Daily opens');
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
  console.log(`e2e-rollbrick: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
