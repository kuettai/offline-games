// Browser test for Pip Farm. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-pipfarm.js [outDir]
// Categories card, tap + Space roll, shop, auto-roller while open, time away (Welcome back, 8 h cap),
// pause (nothing grows, survives a reload), goals, replant + Stats, reduced motion, Exit, 390 and 320 px,
// light only, the farm scene (crops, buildings that jump to their panel, the fx loop asleep when idle), offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipfarm');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipfarm.v1';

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
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipfarm/';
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
    return { context, page };
  }
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const ui = (page) => page.evaluate(() => JSON.parse(PipFarm.toSave(PipFarm.ui.s)));
  // Write a save, then reload the game page so it opens from it.
  async function openWith(page, mk) {
    await page.evaluate(([k, src]) => {
      const s = PipFarm.fresh();
      // v1.189.0: these checks are about the core farm, so no daily quests (a set for a far day) and no farm events.
      // The depth parts have their own test (tests/e2e-pipfarm-depth.js).
      s.dq.day = '9999-12-31'; s.dq.list = []; s.ev.on = false;
      (new Function('s', 'P', src))(s, PipFarm);
      localStorage.setItem(k, PipFarm.toSave(s));
      // The page saves on its way out (hidden): keep this save instead.
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, v) { if (key !== k) set.call(this, key, v); };
    }, [KEY, mk]);
    await page.reload();
    await page.waitForSelector('#field .plot');
  }
  const tapField = (page) => page.locator('#field').click({ force: true });   // scrolls it into view; force: a panel may cover it

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    // v1.200.0 Home: the Recently updated strip may link Pip Farm too; My games is the card list.
    check(await page.locator('#mine-list a[href="games/pipfarm/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/pipfarm/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Pip Farm') && await card.locator('svg').count() > 0,
      'Categories has a Pip Farm card with its icon');
    await page.goto(GAME + 'index.html');
    await page.waitForSelector('#field');
    await page.goto(GAME);
    await page.waitForSelector('#field .plot');
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- first look: one die, 11 empty plots, no panel ----
    check(await page.locator('#field .die').count() === 1 && await page.locator('#field .gap').count() === 11, 'a new field: one die, 11 empty plots');
    check(await page.isHidden('#panel') && (await page.textContent('#pips')) === '0', 'no panel, 0 pips');
    check((await page.textContent('#msg')).includes('Tap the field'), 'says to tap the field');
    check(await page.locator('#shop .up').count() === 6, 'shop: 6 upgrades');
    check(await page.isDisabled('button[data-buy="dice"]'), 'cannot buy a die with 0 pips');
    await page.screenshot({ path: path.join(OUT, 'start-390.png') });

    // ---- tap and Space roll ----
    await tapField(page);
    let s = await saved(page);
    const v0 = s.faces[0];
    check(s.rolls === 1 && s.pips === v0 && (await page.textContent('#pips')) === String(v0), 'a tap rolls: pips = the face ' + v0);
    check((await page.textContent('#msg')).includes('+' + v0), 'the roll is shown: +' + v0);
    await page.waitForTimeout(400);
    await page.keyboard.press(' ');
    s = await saved(page);
    check(s.rolls === 2, 'Space rolls');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const f = document.getElementById('field'); for (let i = 0; i < 2; i++) f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); });
    check((await saved(page)).rolls === 3, 'two quick taps: the second waits for the dice to settle');

    // ---- shop ----
    await openWith(page, 's.pips = 2000; s.life = 2000; s.field = 2000; s.at = Date.now();');
    check(!(await page.isDisabled('button[data-buy="dice"]')), 'can buy a die with 2K pips');
    await page.click('button[data-buy="dice"]');
    s = await saved(page);
    check(s.lv.dice === 1 && s.pips === 1990 && await page.locator('#field .die').count() === 2, 'More dice: 2 dice, 10 pips spent');
    check((await page.textContent('.up[data-id="dice"] .what')).includes('2 dice'), 'shop row says 2 dice');
    await page.click('button[data-buy="pair"]');
    s = await saved(page);
    check(s.lv.pair === 1 && s.pips === 1590, 'Twin rows bought for 400');
    check((await page.textContent('#goals-sum')).startsWith(s.goals.length + ' of 19'), 'goals count shown');

    // ---- the auto-roller while open ----
    await openWith(page, 's.lv.dice = 2; s.lv.auto = 8; s.faces = [1, 2, 3]; s.life = 10; s.at = Date.now();');
    check(await page.isVisible('#auto') && (await page.textContent('#auto-text')).includes('every 2 s'), 'auto-roller row: every 2 s');
    const r0 = (await saved(page)).rolls;
    await page.waitForTimeout(4600);
    const r1 = (await saved(page)).rolls;
    check(r1 - r0 >= 2 && r1 - r0 <= 3, 'the auto-roller rolls while open: ' + (r1 - r0) + ' rolls in 4.6 s');
    check(/auto|Goal done/.test(await page.textContent('#msg')), 'an auto roll is marked auto (or shows a goal)');
    check(await page.evaluate(() => parseFloat(document.getElementById('auto-fill').style.width) > 0), 'the auto bar fills');

    // ---- pause: nothing grows, kept over a reload ----
    await page.click('#pause');
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Resting', 'Pause: Resting panel');
    check(await page.isDisabled('#roll'), 'Roll is off while resting');
    const rp = (await saved(page)).rolls;
    await page.waitForTimeout(2600);
    await tapField(page);
    check((await saved(page)).rolls === rp, 'resting: no auto roll and no tap roll');
    s = await saved(page);
    check(s.paused === true, 'saved resting');
    await page.evaluate((k) => { const o = JSON.parse(localStorage.getItem(k)); o.at = Date.now() - 3600 * 1000; localStorage.setItem(k, JSON.stringify(o)); }, KEY);
    const pipsPaused = (await saved(page)).pips;
    await page.reload();
    await page.waitForSelector('#field .plot');
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Resting', 'reload: still resting');
    check((await saved(page)).pips === pipsPaused, 'reload while resting: no time-away pips');
    await page.keyboard.press('Escape');
    check(await page.isHidden('#panel') && (await saved(page)).paused === false, 'Esc resumes');
    await page.keyboard.press('p');
    check((await saved(page)).paused === true, 'P pauses');
    await page.click('#go');
    check((await saved(page)).paused === false && !(await page.isDisabled('#roll')), 'Resume button');

    // ---- time away: paid from the saved time, Welcome back ----
    await openWith(page, 's.lv.dice = 3; s.lv.auto = 4; s.life = 500; s.pips = 100; s.at = Date.now() - 3 * 3600 * 1000;');
    s = await saved(page);
    // Today's weather counts (Rain: the auto-roller 10% faster), so the rolls come from the page's own autoMs.
    const [want, wantRolls] = await page.evaluate(() => { const t = PipFarm.fresh(); t.lv.dice = 3; t.lv.auto = 4; t.wx = PipFarm.ui.s.wx; const n = Math.floor(3 * 3600e3 / PipFarm.autoMs(t)); return [Math.floor(n * PipFarm.expected(t)), n]; });
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Welcome back', 'Welcome back panel after 3 h');
    const txt = await page.textContent('#pn-text');
    check(txt.includes('3 h') && txt.includes(wantRolls.toLocaleString('en-US') + ' times'), 'says the time away and the rolls: ' + txt);
    check(Math.abs(s.pips - 100 - want) <= 1, 'time away pays rolls x the average: ' + (s.pips - 100) + ' vs ' + want);
    await page.screenshot({ path: path.join(OUT, 'away-390.png') });
    await page.click('#go');
    check(await page.isHidden('#panel'), 'Collect closes the panel');
    await openWith(page, 's.lv.auto = 1; s.life = 5; s.at = Date.now() - 30 * 3600 * 1000;');
    check((await page.textContent('#pn-text')).includes('8 h at most') && (await saved(page)).rolls === 0, 'away 30 h: paid for 8 h at most');
    const rolls8 = await page.evaluate(() => Math.floor(8 * 3600e3 / PipFarm.autoMs(PipFarm.ui.s)).toLocaleString('en-US'));
    check((await page.textContent('#pn-text')).includes(rolls8 + ' times'), '8 h at 10 s (11% faster in Rain): ' + rolls8 + ' rolls');
    await page.click('#go');
    await openWith(page, 's.life = 5; s.at = Date.now() + 3600 * 1000;');
    check(await page.isHidden('#panel') && (await saved(page)).pips === 0, 'clock set back: nothing paid, no panel');

    // ---- replant ----
    await openWith(page, 's.lv.dice = 6; s.lv.soil = 4; s.pips = 2e6; s.field = 1.2e6; s.life = 3e6; s.at = Date.now();');
    check((await page.textContent('#rp')).includes('Replant for 1 seed') && !(await page.isDisabled('#rp')), 'Replant for 1 seed');
    await page.click('#rp');
    check((await page.textContent('#pn-title')) === 'Replant?' && await page.isVisible('#no'), 'Replant asks first');
    await page.click('#no');
    check(await page.isHidden('#panel') && (await saved(page)).lv.dice === 6, 'Keep growing: nothing lost');
    await page.click('#rp');
    await page.click('#go');
    s = await saved(page);
    check(s.seeds === 1 && s.replants === 1 && s.lv.dice === 0 && s.pips === 0 && s.life === 3e6, 'replanted: 1 seed, one die, pips reset, life kept');
    check(await page.locator('#field .die').count() === 1, 'the field is back to one die');
    check((await page.textContent('#bonus')) === '+' + (10 + s.goals.length * 5) + '%', 'bonus shows seeds and goals');
    const st = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.pipfarm);
    check(st && st.played === 1 && st.sums.seeds === 1 && st.best.all.score === 1.2e6, 'Stats: 1 replant, 1 seed, best field 1.2M');
    await page.click('#goals summary');
    check(await page.locator('#goal-list li').count() === 19 && await page.locator('#goal-list li.done').count() === s.goals.length, 'goal list with ticks');
    await page.screenshot({ path: path.join(OUT, 'replant-390.png'), fullPage: true });

    // ---- Exit: saved, not resting ----
    await tapField(page);
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('games/pipfarm'), { timeout: 5000 }).catch(() => {});
    check(!page.url().includes('games/pipfarm'), 'Exit opens the menu');
    s = await saved(page);
    check(s.rolls >= 1 && s.paused === false && s.at > 0, 'Exit saves (not resting, so time away counts)');
    await page.waitForSelector('.continue, #continue, [data-continue]', { timeout: 3000 }).catch(() => {});
    check((await page.textContent('body')).includes('Pip Farm'), 'menu shows Pip Farm in Continue');
    await context.close();

    // ---- reduced motion: no tumble, no moving bar ----
    {
      const { context: c2, page: p2 } = await newPage(390, { reducedMotion: 'reduce' });
      await p2.goto(GAME);
      await p2.waitForSelector('#field .plot');
      await openWith(p2, 's.lv.auto = 8; s.life = 5; s.at = Date.now();');
      await tapField(p2);
      check(await p2.evaluate(() => !document.getElementById('field').classList.contains('rolled') &&
        getComputedStyle(document.querySelector('#field .die')).animationName === 'none'), 'reduced motion: dice do not tumble');
      check(await p2.evaluate(() => document.querySelector('.auto-bar').hidden) && await p2.isVisible('#auto-text'), 'reduced motion: no bar, the text stays');
      // v1.205.0: no payout pop and the frame loop never runs; crops do not pop.
      await p2.waitForTimeout(120);
      check(await p2.evaluate(() => PipFarm.fx.alive === 0 && !PipFarm.fx.running &&
        getComputedStyle(document.querySelector('#field .crop')).animationName === 'none'), 'reduced motion: no fx, the loop sleeps, crops still');
      await c2.close();
    }

    // ---- the scene (v1.205.0): a roll pops, the loop sleeps when idle; buildings jump to their panel; sky drawn ----
    {
      const { context: c5, page: p5 } = await newPage(390);
      await p5.goto(GAME);
      await p5.waitForSelector('#field .plot');
      await openWith(p5, 's.lv.dice = 6; s.life = 5; s.pips = 50; s.at = Date.now();');
      await tapField(p5);
      check(await p5.evaluate(() => PipFarm.fx.alive >= 1 && PipFarm.fx.running), 'scene: a roll makes a payout pop and wakes the loop');
      await p5.waitForTimeout(1300);
      check(await p5.evaluate(() => PipFarm.fx.alive === 0 && !PipFarm.fx.running), 'scene: idle, the loop sleeps');
      check(await p5.evaluate(() => { const c = document.getElementById('sky'); return c.width > 0 && !!c.dataset.band; }), 'scene: the sky is drawn');
      const soil = await p5.evaluate(() => document.getElementById('field').dataset.soil);
      check(soil === '0', 'scene: Rich soil Lv 0 is sandy soil (' + soil + ')');
      for (const [b, sec] of [['#b-barn', '#shop-sec'], ['#b-board', '#today-sec'], ['#b-stall', '#stall-sec'], ['#b-mail', '#trade-sec']]) {
        await p5.evaluate(() => scrollTo(0, 0));
        await p5.click(b);
        await p5.waitForTimeout(700);
        const ok = await p5.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && document.activeElement === document.querySelector(q + ' h2'); }, sec);
        check(ok, 'scene: ' + b + ' jumps to ' + sec + ' and focuses its heading');
      }
      check(await p5.evaluate(() => !document.getElementById('b-barn-dot').hidden), 'scene: the barn dot shows when a row can be bought');
      await c5.close();
    }

    // ---- 390 and 320 px: fits, no sideways scroll; light only (v1.205.0) ----
    for (const W of [390, 320]) {
      const { context: c3, page: p3 } = await newPage(W, { viewport: { width: W, height: W === 320 ? 568 : 844 } });
      await p3.goto(GAME);
      await p3.waitForSelector('#field .plot');
      await openWith(p3, 's.lv.dice = 11; s.lv.auto = 3; s.lv.soil = 5; s.lv.pair = 2; s.lv.lucky = 2; s.life = 4e5; s.pips = 123456; s.at = Date.now();');
      await tapField(p3);
      const box = await p3.evaluate(() => {
        const f = document.getElementById('field').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect();
        const shop = [...document.querySelectorAll('.up')].map((e) => e.getBoundingClientRect().right);
        const dice = [...document.querySelectorAll('#field .die')].map((e) => e.getBoundingClientRect());
        const plots = [...document.querySelectorAll('#field .plot')].map((e) => e.getBoundingClientRect());
        return { l: f.left, r: f.right, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, top: t.right,
          shop: Math.max(...shop), dmin: Math.min(...dice.map((d) => d.width)), pmin: Math.min(...plots.map((d) => Math.min(d.width, d.height))) };
      });
      check(box.l >= 0 && box.r <= W && box.sw <= box.cw && box.top <= W && box.shop <= W, `${W} px: field, top row and shop fit, no sideways scroll`);
      // v1.205.0: the plot is the tap target (at least 44 px); the die sits in its corner, still easy to read.
      check(box.pmin >= 44 && box.dmin >= 28, `${W} px: plots at least 44 px (${box.pmin.toFixed(0)}), dice at least 28 px (${box.dmin.toFixed(0)})`);
      check(await p3.locator('#field .plot .crop').count() === 12, `${W} px: a crop on every die`);
      check(await p3.locator('#field .die').count() === 12, `${W} px: 12 dice`);
      check(await p3.evaluate(() => getComputedStyle(document.getElementById('field')).touchAction) === 'manipulation', `${W} px: .no-zoom field`);
      const btnH = await p3.evaluate(() => Math.min(...[...document.querySelectorAll('.up .btn, #roll, #pause, .yard .bld')].map((b) => b.getBoundingClientRect().height)));
      check(btnH >= 44, `${W} px: buttons at least 44 px tall`);
      await p3.waitForTimeout(450);
      await p3.screenshot({ path: path.join(OUT, `play-${W}.png`) });
      if (W === 320) {   // light only: the app's Dark choice does not change this page
        await p3.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
        await p3.reload(); await p3.waitForSelector('#field .plot');
        check(await p3.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', `${W} px: light only, even with Dark picked`);
        await p3.evaluate(() => localStorage.removeItem('og.theme.v1'));
      }
      await c3.close();
    }

    // ---- offline: stop the server, reload the game from the cache ----
    {
      const { context: c4, page: p4 } = await newPage(390);
      await p4.goto(BASE);
      await p4.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await p4.goto(GAME);
      await p4.waitForSelector('#field .plot');
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('#field .plot', { timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof PipFarm === 'object' && !!PipFarm.ui), 'offline: the game loads from the cache');
      await tapField(p4);
      const off = await p4.evaluate((k) => [localStorage.getItem(k), document.getElementById('panel').hidden, document.getElementById('msg').textContent], KEY);
      check(off[0] && JSON.parse(off[0]).rolls === 1, 'offline: a roll works ' + JSON.stringify(off));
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
  console.log(`e2e-pipfarm: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
