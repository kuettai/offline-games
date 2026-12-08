// Browser test for Tack Wheel. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-tackwheel.js [outDir]
// Plays level 1 to a clear, misses on level 2, pause + reload, levels list, Daily (button and ?daily),
// reduced motion, Exit, 390 and 320 px, offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-tackwheel');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

// Fire one tack when its landing spot is clear (hit=false) or right on another tack (hit=true).
// The tack lands at angleAt(t + FLIGHT) where t is the wheel clock when the tap comes in, so this is exact.
function fire(page, hit) {
  return page.evaluate((hit) => new Promise((res) => {
    const T = TackWheel, ui = T.ui, placed = ui.st.placed, t0 = performance.now();
    (function look() {
      if (performance.now() - t0 > 15000) return res('timeout');
      if (ui.mode !== 'running' || ui.fly) return requestAnimationFrame(look);
      const a = T.landAt(T.angleAt(ui.lv, ui.st.t + T.FLIGHT));
      const near = Math.min(...ui.st.pins.map((p) => T.gap(a, p.a)), 9);
      if (hit ? near < T.MIN_GAP * 0.4 : near > T.MIN_GAP * 1.4) {
        document.getElementById('board').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        (function wait() {
          if (ui.st.placed !== placed || ui.mode === 'fail' || ui.mode === 'win' || ui.st.over) return res(ui.st.over || 'ok');
          requestAnimationFrame(wait);
        })();
        return;
      }
      setTimeout(look, 4);
    })();
  }), hit);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/tackwheel/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  // A tap on the board, away from the panel's buttons.
  const tapBoard = async (page) => {
    const b = await page.locator('#wrap').boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + 24);
  };
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.tackwheel.v1')));
  const mode = (page) => page.evaluate(() => TackWheel.ui.mode);
  const panelShown = (page, title) => page.waitForFunction((t) => !document.getElementById('panel').hidden &&
    document.getElementById('pn-title').textContent.includes(t), title, { timeout: 5000 }).then(() => true, () => false);

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    // A new game is in Categories, not in a new player's My games.
    check(await page.locator('#view-mine a[href="games/tackwheel/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/tackwheel/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Tack Wheel') && await card.locator('svg').count() > 0,
      'Categories has a Tack Wheel card with its icon');
    await page.goto(GAME + 'index.html');
    await page.waitForSelector('#board');
    await page.goto(GAME);
    await page.waitForSelector('#board');
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- level 1: start panel, then a tap anywhere starts ----
    check(await panelShown(page, 'Level 1'), 'start panel: Level 1');
    check((await page.textContent('#pn-text')).includes('Place 7 tacks'), 'start panel says how many tacks');
    check((await page.textContent('#left')) === '7' && (await page.textContent('#lv')) === '1' && (await page.textContent('#tries')) === '1', 'top row: level 1, 7 left, try 1');
    await page.screenshot({ path: path.join(OUT, 'start-390.png') });
    await tapBoard(page);   // below the board, not on a button
    check(await mode(page) === 'running' && await page.isHidden('#panel'), 'a tap anywhere starts');
    const t1 = await page.evaluate(() => TackWheel.ui.st.t);
    await page.waitForTimeout(300);
    check(await page.evaluate(() => TackWheel.ui.st.t) > t1 + 0.15, 'the wheel clock runs while playing');
    let res = '';
    for (let i = 0; i < 6; i++) res = await fire(page, false);
    check(res === 'ok' && (await page.textContent('#left')) === '1', 'six tacks placed, 1 left: ' + res);
    await page.screenshot({ path: path.join(OUT, 'mid-390.png') });
    res = await fire(page, false);
    check(res === 'win', 'the last tack clears the level: ' + res);
    check(await panelShown(page, 'Level 1 cleared'), 'clear panel');
    check((await page.textContent('#pn-stars')).replace(/\s/g, '') === '\u2605\u2605\u2605' && await page.locator('#pn-stars .off').count() === 0, 'three stars on the first try');
    check((await page.textContent('#go-label')) === 'Next level' && await page.isVisible('#again'), 'Next level and Play again');
    let s = await saved(page);
    check(s.best[1] === 3 && s.cur === null && s.at === 2, 'saved: level 1 three stars, at level 2');
    const st = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.tackwheel);
    check(st && st.played === 1 && st.sums.tries === 1 && st.sums.tacks === 7 && st.best.all.score === 1 && st.dist['3'] === 1, 'stats: 1 clear, 1 try, 7 tacks, best level 1, a 3-star');
    await page.screenshot({ path: path.join(OUT, 'win-390.png') });

    // ---- level 2: a miss ----
    await page.waitForTimeout(300);
    await page.click('#go');
    check(await mode(page) === 'running' && (await page.textContent('#lv')) === '2', 'Next level starts level 2 running');
    await fire(page, false);
    res = await fire(page, true);
    check(res === 'fail', 'a tack on another tack fails: ' + res);
    check(await page.evaluate(() => document.getElementById('wrap').classList.contains('shake')), 'the board shakes');
    check(await panelShown(page, 'Missed'), 'Missed panel');
    check((await page.textContent('#go-label')) === 'Try again', 'Try again button');
    s = await saved(page);
    check(s.cur && s.cur.lv === 2 && s.cur.fails === 1 && s.cur.pins.length === 0, 'saved: level 2, 1 miss, fresh try');
    await page.screenshot({ path: path.join(OUT, 'miss-390.png') });
    await page.waitForTimeout(300);
    await page.click('#go');
    check(await mode(page) === 'running' && (await page.textContent('#tries')) === '2' && (await page.textContent('#left')) === String(await page.evaluate(() => TackWheel.level(2).n)), 'Try again: try 2, all tacks back');

    // ---- pause, save, reload ----
    await fire(page, false);
    await fire(page, false);
    await page.keyboard.press('p');
    check(await mode(page) === 'paused' && await panelShown(page, 'Paused'), 'P pauses');
    s = await saved(page);
    check(s.paused === true && s.cur.pins.length === 2 && s.cur.t > 0, 'paused save: 2 tacks and the wheel clock');
    const tPaused = s.cur.t;
    await page.waitForTimeout(250);
    check(Math.abs(await page.evaluate(() => TackWheel.ui.st.t) - tPaused) < 0.002, 'the clock stops while paused');
    await page.reload();
    await page.waitForSelector('#board');
    check(await mode(page) === 'paused' && await page.evaluate(() => TackWheel.ui.st.placed) === 2 &&
      Math.abs(await page.evaluate(() => TackWheel.ui.st.t) - tPaused) < 0.01, 'reload: still paused, 2 tacks, same clock');
    check((await page.textContent('#tries')) === '2', 'reload: try 2 kept');
    await tapBoard(page);
    check(await mode(page) === 'paused', 'a tap does not resume a pause');
    await page.keyboard.press('Escape');
    check(await mode(page) === 'running', 'Esc resumes');
    await page.keyboard.press(' ');
    await page.waitForTimeout(250);
    check(await page.evaluate(() => TackWheel.ui.st.placed + (TackWheel.ui.st.over === 'fail' ? 1 : 0)) === 3, 'Space fires');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.click('#pause').catch(() => {});

    // ---- levels list ----
    await page.click('#levels summary');
    check(await page.locator('.lvb').count() === 100, '100 level buttons');
    check(await page.isDisabled('.lvb[data-n="3"]') && !(await page.isDisabled('.lvb[data-n="2"]')), 'level 3 locked until level 2 is cleared');
    check((await page.getAttribute('.lvb[data-n="1"]', 'aria-label')).includes('3 stars'), 'level 1 shows its stars');
    check((await page.textContent('#levels-sum')).includes('1 of 100'), 'levels count: 1 of 100');
    await page.click('.lvb[data-n="1"]');
    check((await page.textContent('#lv')) === '1' && await mode(page) === 'ready', 'pick level 1 from the list');

    // ---- Daily ----
    await page.click('#daily');
    check(await page.isVisible('#daily-tag') && await panelShown(page, 'Daily'), 'Daily button: Daily tag and panel');
    const day = await page.evaluate(() => TackWheel.ui.lv.day);
    check(day === await page.evaluate(() => TackWheel.dayKey(new Date())), 'the Daily is today\u2019s');
    await page.goto(GAME + '?daily');
    await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 }).catch(() => {});
    check(await page.isVisible('#daily-tag') && !page.url().includes('daily'), '?daily opens the Daily');
    await tapBoard(page);
    for (let i = 0; i < 40 && (await page.evaluate(() => TackWheel.ui.st.over)) == null; i++) res = await fire(page, false);
    check(res === 'win' && await panelShown(page, 'Daily cleared'), 'Daily cleared');
    s = await saved(page);
    check(s.days[day] === 3, 'Daily stars saved for today');
    check(await page.evaluate(() => Stats.dailyDone('tackwheel')), 'Today tick: the Daily counts as done');
    await page.waitForTimeout(500);

    // ---- Exit ----
    await page.click('#go');
    await fire(page, false);
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('tackwheel'), { timeout: 5000 }).catch(() => {});
    check(!page.url().includes('tackwheel'), 'Exit opens the menu');
    s = await saved(page);
    check(s.paused === true && s.cur && s.cur.pins.length === 1, 'Exit saves the game paused');
    await context.close();

    // ---- reduced motion: slower, no shake ----
    {
      const { context: c2, page: p2 } = await newPage(390, { reducedMotion: 'reduce' });
      await p2.goto(GAME);
      await p2.waitForSelector('#board');
      await tapBoard(p2);
      const a0 = await p2.evaluate(() => [TackWheel.ui.st.t, performance.now()]);
      await p2.waitForTimeout(1000);
      const a1 = await p2.evaluate(() => [TackWheel.ui.st.t, performance.now()]);
      const rate = (a1[0] - a0[0]) / ((a1[1] - a0[1]) / 1000);
      check(rate > 0.4 && rate < 0.7, 'reduced motion: the wheel runs at 60% (' + rate.toFixed(2) + ')');
      check(await p2.evaluate(() => getComputedStyle(document.getElementById('wrap'), null).animationName === 'none' &&
        (document.getElementById('wrap').classList.add('shake'), getComputedStyle(document.getElementById('wrap')).animationName === 'none')), 'reduced motion: no shake');
      await c2.close();
    }

    // ---- 320 and 390 px: fits, no sideways scroll ----
    for (const W of [390, 320]) {
      const { context: c3, page: p3 } = await newPage(W, { viewport: { width: W, height: W === 320 ? 568 : 844 } });
      await p3.goto(GAME);
      await p3.waitForSelector('#board');
      const box = await p3.evaluate(() => {
        const r = document.getElementById('wrap').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect();
        return { l: r.left, r: r.right, w: r.width, h: r.height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, top: t.right };
      });
      check(box.l >= 0 && box.r <= W && box.sw <= box.cw && box.top <= W, `${W} px: board and top row fit, no sideways scroll`);
      check(Math.abs(box.h / box.w - 4 / 3) < 0.02, `${W} px: board is 3 by 4`);
      check(await p3.evaluate(() => getComputedStyle(document.getElementById('wrap')).touchAction) === 'manipulation', `${W} px: .no-zoom board`);
      await p3.screenshot({ path: path.join(OUT, `start-${W}.png`) });
      await tapBoard(p3);
      await fire(p3, false);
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
      await p4.waitForSelector('#board');
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('#board', { timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof TackWheel === 'object' && !!TackWheel.ui), 'offline: the game loads from the cache');
      await tapBoard(p4);
      check(await fire(p4, false) === 'ok', 'offline: a tack can be fired');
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
  console.log(`e2e-tackwheel: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
