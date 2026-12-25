// Browser test for Pip Swap v1.193.0 level types (Worlds 5-7). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-types.js [outDir] [shotsDir]
// At 390 x 844, 320 x 568 and 844 x 390: the Worlds map (7 cards, World 5 open after World 4, 6 and 7 locked) and World
// 5's road; a thread level (frame with pin and form, goal chip, square labels, played to a win by taps); a needle level
// (the needle and cushion labels, a needle step by touch, a refused step says why); an indigo level (chip, labels, a
// blue or blast dye); a combo order (the hint shows the pair; played to a win); How to play has the new rows. No side
// scroll, the board on screen, light only, 0 outside requests and no page errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-types');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const GAME = ORIGIN + SUB + 'games/pipswap/';
const KEY = 'og.pipswap.v1';
const E = require('../games/pipswap/pipswap.js');

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const saveUpTo = (n) => { const best = {}; for (let k = 1; k <= n; k++) best[k] = { st: 2, sc: 5000 }; return JSON.stringify({ v: 1, best, days: {}, cur: null, hint: false, tries: 0, items: {} }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(o) {
    const cx = await browser.newContext({ viewport: { width: o.W, height: o.H }, deviceScaleFactor: 1, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
    await page.addInitScript(([k, save]) => { if (!sessionStorage.getItem('ps-init')) { sessionStorage.setItem('ps-init', '1'); localStorage.setItem(k, save); } }, [KEY, o.save]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME + '?seed=7').catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => window.__pipswap);
    return { cx, page };
  }
  const S = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
  const idle = (page) => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: 8000 });
  const center = (page, i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
  const fits = (page) => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.right <= innerWidth + 0.5 && b.left >= 0; });
  const label = (page, i) => page.getAttribute(`#grid .cell[data-i="${i}"]`, 'aria-label');
  const shot = async (page, name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  async function tapSwap(page, a, b) {
    const pa = await center(page, a), pb = await center(page, b);
    await page.touchscreen.tap(pa[0], pa[1]); await page.touchscreen.tap(pb[0], pb[1]); await idle(page);
  }
  async function playLevel(page, n) {
    const wi = E.worldOf(n);
    if (await page.isVisible('#wmap')) await page.click('#wback');
    await page.click(`.wcard[data-w="${wi}"]`); await page.click(`.node[data-lv="${n}"]`); await page.click('#lc-go');
    await page.waitForSelector('#v-play:not([hidden])');
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  async function playToEnd(page, cap) {
    for (let k = 0; k < cap; k++) {
      const st = await S(page); if (st.over) return st;
      const h = await page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
      if (!h) return st;
      await tapSwap(page, h[0], h[1]);
    }
    return S(page);
  }

  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tagW = W + 'x' + H;
    const { cx, page } = await open({ W, H, save: saveUpTo(80) });
    // ---- the map ----
    check(await page.locator('.wcard').count() === 7, tagW + ': 7 world cards');
    check(await page.locator('.wcard.locked').count() === 2 && !(await page.locator('.wcard[data-w="4"].locked').count()), tagW + ': World 5 open after World 4; 6 and 7 locked');
    check(/Win level 90 to open/.test(await page.textContent('.wcard[data-w="5"]')), tagW + ': World 6 says what opens it');
    await page.locator('.wcard[data-w="4"]').scrollIntoViewIfNeeded();
    await shot(page, 'map-worlds-' + tagW);
    await page.click('.wcard[data-w="4"]');
    check(/Embroidery Hoop/.test(await page.textContent('#wm-h')) && /thread paths/.test(await page.textContent('#wm-teach')), tagW + ': World 5 road and what it teaches');
    check(await page.getAttribute('#worlds .node.now', 'data-lv') === '81' && await page.locator('#worlds .node[disabled]').count() === 21, tagW + ': 81 glows, the other 19 and the 2 bosses locked');
    await shot(page, 'map-road5-' + tagW);
    // ---- thread: 81 ----
    await page.click('.node[data-lv="81"]'); await page.click('#lc-go'); await page.waitForSelector('#v-play:not([hidden])');
    let st = await S(page);
    const c = await page.evaluate(() => window.__pipswap.cell());
    check(st.thr && st.thr.length === 1 && c.ox > 4 + c.cell * 0.4, tagW + ': a thread level has its frame (ox ' + c.ox + ', cell ' + c.cell + ')');
    check(await fits(page), tagW + ': the thread board fits, no side scroll');
    check(/Threads/.test(await page.textContent('#goals')), tagW + ': the goal chip says Threads');
    check(/thread path, thread here/.test(await label(page, 24)) && /thread path$/.test(await label(page, 31)), tagW + ': squares say where the thread is: ' + await label(page, 24));
    check(/New: thread/.test(await page.textContent('#say')), tagW + ': the tip opens the level');
    await shot(page, 'thread-' + tagW);
    st = await playToEnd(page, 10);
    check(st.over === 'won', tagW + ': 81 won by taps (' + st.used + ' moves)');
    await page.waitForSelector('#overlay.show');
    await page.click('#ov-map'); await page.waitForSelector('#v-map:not([hidden])');
    await cx.close();
  }

  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tagW = W + 'x' + H;
    const { cx, page } = await open({ W, H, save: saveUpTo(140) });
    // ---- needle: 103 Lint fence ----
    await playLevel(page, 103);
    let st = await S(page);
    const nd = st.p.findIndex((v) => E.isNeedle(v));
    check(nd === 9 && st.cushion === 50, tagW + ': the needle at row 2, the cushion at row 7');
    check(/needle, \d+ steps from the pincushion/.test(await label(page, nd)), tagW + ': the needle says how far: ' + await label(page, nd));
    check(/the pincushion/.test(await label(page, 50)), tagW + ': the cushion square says so');
    check(/Needles/.test(await page.textContent('#goals')) && await fits(page), tagW + ': Needles chip, the board fits');
    await shot(page, 'needle-' + tagW);
    const m0 = st.moves;
    await tapSwap(page, nd, nd + 1);
    st = await S(page);
    check(E.isNeedle(st.p[nd + 1]) && st.moves === m0 - 1, tagW + ': a tap, a tap: the needle stepped right for 1 move');
    // a step onto a special is refused and says why
    await page.evaluate((i) => { const s = window.__pipswap.state(); s.p[i] = (s.p[i] & 7) + 8; }, nd + 2);
    await tapSwap(page, nd + 1, nd + 2);
    check(/needle steps only onto a plain button/.test(await page.textContent('#say')), tagW + ': a refused needle step says why');
    // ---- indigo: 121 ----
    await page.click('header.bar a[data-exit]'); await page.waitForSelector('#v-map:not([hidden])');
    await playLevel(page, 121);
    st = await S(page);
    check(st.dye && st.dye.filter(Boolean).length === 4, tagW + ': 121 has 4 indigo squares');
    check(/Indigo/.test(await page.textContent('#goals')) && /indigo cloth, not dyed/.test(await label(page, 27)), tagW + ': Indigo chip and square label: ' + await label(page, 27));
    await shot(page, 'indigo-' + tagW);
    st = await playToEnd(page, 15);
    check(st.dye.filter((x) => x === 2).length >= 1, tagW + ': a blue line or a blast dyed the cloth (' + st.dye.filter((x) => x === 2).length + ' of 4)');
    if (st.over) { await page.waitForSelector('#overlay.show'); await page.click('#ov-map'); }
    else await page.click('header.bar a[data-exit]');
    await page.waitForSelector('#v-map:not([hidden])', { timeout: 4000 }).catch(() => {});
    // ---- combo order: 126 ----
    if (await page.isVisible('#v-map')) {
      await playLevel(page, 126);
      st = await S(page);
      const h = await page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
      check(h && E.special(st.p[h[0]]) && E.special(st.p[h[1]]), tagW + ': the hint shows the pair to swap');
      check(/Combos/.test(await page.textContent('#goals')), tagW + ': the Combos chip');
      await shot(page, 'combo-' + tagW);
      await tapSwap(page, h[0], h[1]);
      st = await S(page);
      check(st.over === 'won', tagW + ': one combo wins 126');
    } else check(false, tagW + ': back on the map for 126');
    await cx.close();
  }

  // ---- How to play ----
  {
    const { cx, page } = await open({ W: 390, H: 844, save: saveUpTo(0) });
    await page.click('#b-how');
    const t = await page.textContent('#v-how');
    check(/Thread/.test(t) && /Needle/.test(t) && /Indigo cloth/.test(t) && /Combo order/.test(t) && /140 levels and 14 bosses in 7 worlds/.test(t) && /Glass lid/.test(t), 'How to play has thread, needle, indigo, combo orders, bosses, 140 levels');
    await shot(page, 'how-390');
    await cx.close();
  }

  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(!outside.size, '0 outside requests' + (outside.size ? ': ' + [...outside].join(', ') : ''));
  await browser.close(); server.kill();
  console.log(failures ? failures + ' FAILED' : 'all checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
