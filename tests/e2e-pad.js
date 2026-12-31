// Browser test for the shared on-screen pad (js/pad.js) in Snake, Roll Brick, 2048 and Pip Burrow. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-pad.js [outDir]
// Per game at 390 (X-Pad) and 320 (2x2): a pad tap moves the hero, the pad sits under the board and fits; keys and swipes
// still work; the default (X-Pad on touch, Off with a mouse); one app-wide setting; Off keeps only the switch; keyboard
// zones; hold-to-repeat in Roll Brick; reduced motion; dark; 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { tapPad } = require('./e2e-pad-util.js');
const R = require('../games/rollbrick/rollbrick.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pad');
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    opts = opts || {};
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 1, hasTouch: true },
      opts.ctx || {}));
    context.on('request', (r) => requested.add(r.url()));
    if (opts.pad) await context.addInitScript((m) => { if (!sessionStorage.getItem('padset')) { localStorage.setItem('og.pad.v1', m); sessionStorage.setItem('padset', '1'); } }, opts.pad);
    if (opts.init) await context.addInitScript(opts.init, opts.arg);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  // The pad sits under the board, inside the screen width, and does not cover it.
  async function fits(page, W, board, name) {
    const b = await page.evaluate((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect(), f = document.querySelector('.gpad-face').getBoundingClientRect();
      return { bb: r.bottom, ft: f.top, fl: f.left, fr: f.right, fh: f.height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    }, board);
    check(b.ft >= b.bb - 1 && b.fl >= 0 && b.fr <= W && b.sw <= b.cw && b.fh >= 100, `${name} ${W}: the pad is under the board and fits (${Math.round(b.ft)} >= ${Math.round(b.bb)}, ${Math.round(b.fh)} tall)`);
  }

  try {
    // ---- Snake: a pad tap starts the game and steers; keys and swipes still steer ----
    const SPY = () => {
      window.__turns = [];
      document.addEventListener('DOMContentLoaded', () => {
        const t = setInterval(() => {
          if (!window.Snake || window.Snake.__spy) return;
          const orig = window.Snake.turn;
          window.Snake.turn = function (st, d) { window.__turns.push(d); return orig.apply(this, arguments); };
          window.Snake.__spy = true; clearInterval(t);
        }, 5);
      });
    };
    for (const [W, mode] of [[390, 'x'], [320, '2x2']]) {
      const { context, page } = await newPage(W, { pad: mode, init: SPY });
      await page.goto(BASE + 'games/snake/');
      await page.waitForSelector('.gpad');
      check(await page.getAttribute('.gpad', 'data-mode') === mode, `snake ${W}: pad in ${mode}`);
      await fits(page, W, '#wrap', 'snake');
      await tapPad(page, 'up');
      await page.waitForFunction(() => !document.getElementById('count').hidden || +document.getElementById('board').dataset.steps > 0, null, { timeout: 4000 }).catch(() => {});
      await tapPad(page, 'right');
      check((await page.evaluate(() => window.__turns)).join() === 'up,right', `snake ${W}: pad taps steer up then right`);
      await page.waitForFunction(() => +document.getElementById('board').dataset.steps > 1, null, { timeout: 8000 }).catch(() => {});
      check(+(await page.getAttribute('#board', 'data-steps')) > 1, `snake ${W}: the snake moves after a pad tap`);
      await page.keyboard.press('ArrowDown');
      const b = await page.locator('#board').boundingBox();
      await page.dispatchEvent('#wrap', 'pointerdown', { clientX: b.x + 100, clientY: b.y + 100, pointerId: 3, isPrimary: true });
      await page.dispatchEvent('#wrap', 'pointermove', { clientX: b.x + 60, clientY: b.y + 100, pointerId: 3, isPrimary: true });
      await page.dispatchEvent('#wrap', 'pointerup', { clientX: b.x + 60, clientY: b.y + 100, pointerId: 3, isPrimary: true });
      check((await page.evaluate(() => window.__turns)).slice(2).join() === 'down,left', `snake ${W}: arrow key and swipe still steer`);
      await page.screenshot({ path: path.join(OUT, `snake-${W}.png`) });
      await context.close();
    }

    // ---- 2048: a pad tap slides the tiles ----
    const SEED = (v) => {
      if (sessionStorage.getItem('s2048')) return;
      localStorage.setItem('og.2048.v1', JSON.stringify({ values: v, score: 0, prev: null, won: false, recorded: false }));
      sessionStorage.setItem('s2048', '1');
    };
    for (const [W, mode] of [[390, 'x'], [320, '2x2']]) {
      const vals = [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      const { context, page } = await newPage(W, { pad: mode, init: SEED, arg: vals });
      await page.goto(BASE + 'games/2048/');
      await page.waitForSelector('.gpad');
      await fits(page, W, '#board', '2048');
      await tapPad(page, 'right');
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.2048.v1')).values[3] === 2, null, { timeout: 3000 }).catch(() => {});
      let v = (await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')).values));
      check(v[3] === 2 && v.filter(Boolean).length === 2, `2048 ${W}: pad right slides the 2 to the right edge, a new tile comes (${v.join("")})`);
      await tapPad(page, 'down');
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.2048.v1')).values[15] >= 2, null, { timeout: 3000 }).catch(() => {});
      v = (await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')).values));
      check(v[15] >= 2, `2048 ${W}: pad down slides into the bottom-right corner`);
      const before = JSON.stringify(v);
      await page.keyboard.press('ArrowLeft'); await sleep(300);
      check(JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem('og.2048.v1')).values)) !== before, `2048 ${W}: arrow keys still move`);
      await page.screenshot({ path: path.join(OUT, `2048-${W}.png`) });
      await context.close();
    }

    // ---- Roll Brick: a pad tap tips the brick; hold repeats ----
    const pose = (page) => page.evaluate(() => { const b = RollBrick.ui.st.b; return b.x + ',' + b.y + ',' + b.o; });
    const settle = (page) => page.waitForFunction(() => !RollBrick.ui.anim && RollBrick.ui.mode !== 'falling', null, { timeout: 5000 }).catch(() => {});
    for (const [W, mode] of [[390, 'x'], [320, '2x2']]) {
      const { context, page } = await newPage(W, { pad: mode });
      await page.goto(BASE + 'games/rollbrick/');
      await page.waitForSelector('.gpad');
      await fits(page, W, '#wrap', 'rollbrick');
      check(await page.locator('.tools #undo').isVisible() && await page.locator('.tools #reset').isVisible() && !(await page.locator('.arrow').count()),
        `rollbrick ${W}: one control: the old arrows are gone, Undo and Reset stay`);
      await page.click('#go');
      const d = R.solve(R.level(1)).path[0], p0 = await pose(page);
      await tapPad(page, d); await settle(page);
      const want = R.move(R.grid(R.level(1)), R.startState(R.level(1)), d).b;
      check(await pose(page) === want.x + ',' + want.y + ',' + want.o, `rollbrick ${W}: a pad tap tips the brick (${p0} -> ${await pose(page)})`);
      await page.screenshot({ path: path.join(OUT, `rollbrick-${W}.png`) });
      await context.close();
    }
    {
      // hold: one press, several tips (each one through the game's own move, so a fall stops it)
      const { context, page } = await newPage(390, { pad: 'x', ctx: { reducedMotion: 'reduce' } });
      await page.goto(BASE + 'games/rollbrick/');
      await page.click('#go');
      await page.evaluate(() => {
        window.__fires = 0;
        new MutationObserver((ms) => ms.forEach((m) => { if (m.target.classList.contains('on') && !(m.oldValue || '').includes('on')) window.__fires++; }))
          .observe(document.querySelector('.gpad-face'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
      });
      const f = await page.locator('.gpad-face').boundingBox(), d1 = R.solve(R.level(1)).path[0];
      const at = { U: [0.5, 0.12], D: [0.5, 0.88], L: [0.06, 0.5], R: [0.94, 0.5] }[d1];
      await page.mouse.move(f.x + f.width * at[0], f.y + f.height * at[1]);
      await page.mouse.down(); await sleep(1000); await page.mouse.up();
      const after = await page.evaluate(() => ({ m: +document.getElementById('moves').textContent, mode: RollBrick.ui.mode, fires: window.__fires }));
      check(after.fires >= 3 && (after.m >= 2 || (after.m >= 1 && after.mode === 'fell')), `rollbrick: holding a zone tips again and again (${after.fires} tips sent, ${after.m} moves, ${after.mode})`);
      const m1 = after.m; await sleep(600);
      check(+(await page.textContent('#moves')) === m1 && await page.evaluate((n) => window.__fires === n, after.fires), 'rollbrick: letting go stops the repeat');
      await context.close();
    }

    // ---- Pip Burrow: up go, left / right turn, down turn round; the old 4 move buttons hide while the pad is on ----
    for (const [W, mode] of [[390, 'x'], [320, '2x2']]) {
      const { context, page } = await newPage(W, { pad: mode });
      await page.goto(BASE + 'games/pipburrow/');
      await page.fill('#code-in', 'B1007'); await page.click('#b-code'); await page.waitForSelector('#v-play:not([hidden])');
      await page.waitForSelector('.gpad');
      const st = () => page.evaluate(() => ({ face: window.PB.s.face, at: window.PB.s.at }));
      check(!(await page.isVisible('#b-go')) && await page.isVisible('#b-mark') && await page.isVisible('#b-trav'), `burrow ${W}: pad on: Go and turns move to the pad, Mark and Travel stay`);
      await fits(page, W, '#vb', 'burrow');
      const s0 = await st();
      await tapPad(page, 'right'); await sleep(150);
      check((await st()).face === (s0.face + 1) % 4, `burrow ${W}: pad right turns right`);
      await tapPad(page, 'left'); await sleep(150);
      await tapPad(page, 'down'); await sleep(150);
      check((await st()).face === (s0.face + 2) % 4, `burrow ${W}: pad left turns back, down turns round`);
      await page.evaluate(() => { const s = window.PB.s, B = window.PB.B; s.face = [0, 1, 2, 3].find((d) => B.passable(B.door(s, s.at, d), false)); window.PB.repaint(); });
      const at0 = (await st()).at;
      await tapPad(page, 'up'); await sleep(400);
      check((await st()).at !== at0, `burrow ${W}: pad up walks into the next room`);
      await page.screenshot({ path: path.join(OUT, `burrow-${W}.png`) });
      await context.close();
    }

    // ---- the setting: default by pointer, one for the whole app, Off keeps only the switch, keyboard zones ----
    {
      const { context, page } = await newPage(1280, { ctx: { hasTouch: false, viewport: { width: 1280, height: 900 } }, init: SEED, arg: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
      await page.goto(BASE + 'games/snake/');
      await page.waitForSelector('.gpad');
      check(await page.getAttribute('.gpad', 'data-mode') === 'off' && await page.locator('.gpad-face').isHidden() && await page.locator('.gpad-modes').isVisible(),
        'mouse screen: default Off, only the switch shows');
      await page.click('.gpad-m[data-mode="2x2"]');
      check(await page.evaluate(() => localStorage.getItem('og.pad.v1')) === '2x2' && await page.locator('.gpad-face').isVisible(), 'switch to 2x2: saved, pad shows');
      await page.goto(BASE + 'games/2048/');
      check(await page.getAttribute('.gpad', 'data-mode') === '2x2', 'the setting is app-wide: 2048 opens in 2x2 too');
      check(await page.getAttribute('.gpad-m[data-mode="2x2"]', 'aria-pressed') === 'true' && await page.getAttribute('.gpad-z[data-dir="up"]', 'aria-label') === 'Move up',
        'a11y: the mode buttons say which is on, each zone has a name');
      await page.focus('.gpad-z[data-dir="right"]');
      const before = await page.evaluate(() => localStorage.getItem('og.2048.v1'));
      await page.keyboard.press('Enter'); await sleep(300);
      check(await page.evaluate(() => localStorage.getItem('og.2048.v1')) !== before, 'keyboard: Enter on a zone works like a tap');
      await page.click('.gpad-m[data-mode="off"]');
      check(await page.locator('.gpad-face').isHidden(), 'Off hides the pad');
      await context.close();
    }
    {
      const { context, page } = await newPage(390);
      await page.goto(BASE + 'games/2048/');
      await page.waitForSelector('.gpad');
      check(await page.getAttribute('.gpad', 'data-mode') === 'x', 'touch screen: default X-Pad');
      // tap on the dead dot: nothing
      const f = await page.locator('.gpad-face').boundingBox();
      const b0 = await page.evaluate(() => localStorage.getItem('og.2048.v1'));
      await page.mouse.click(f.x + f.width / 2, f.y + f.height / 2); await sleep(250);
      check(await page.evaluate(() => localStorage.getItem('og.2048.v1')) === b0, 'a tap on the middle dot does nothing');
      // dark theme: the pad follows the app colours
      await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); window.dispatchEvent(new Event('themechange')); });
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.gpad-face')).backgroundColor);
      check(bg !== 'rgb(248, 248, 246)', `dark: the pad uses the dark card (${bg})`);
      await page.screenshot({ path: path.join(OUT, '2048-390-dark.png') });
      await context.close();
    }
    {
      const { context, page } = await newPage(390, { pad: 'x', ctx: { reducedMotion: 'reduce' } });
      await page.goto(BASE + 'games/snake/');
      await page.waitForSelector('.gpad');
      check(await page.evaluate(() => getComputedStyle(document.querySelector('.gpad-z')).transitionDuration) === '0s', 'reduced motion: no fade on the zones');
      await context.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++;
    console.log('FAIL crashed: ' + (e && e.stack || e));
  } finally {
    await browser.close().catch(() => {});
    server.kill();
  }
  console.log(failures ? `e2e-pad: ${passes} pass, ${failures} fail` : `e2e-pad: all pass (${passes})`);
  process.exit(failures ? 1 : 0);
})();
