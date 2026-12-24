// Browser test for Bug Path's backgrounds and themed squares (v1.165.0, design bug-path-2/backgrounds). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8640-8659] node tests/e2e-bugpath-bg.js [outDir] [shotsDir]
// Every world's stage and all 6 boss stages at 390 and 320 (the page SVG, 1-18 ambient bits, built once per stage),
// 844 x 390, reduced motion is one still frame, Pause stops the ambient, 3x speed keeps it at 1x, build squares still
// open the build ring (the gutter does not), rule marks (rain, oil, water, the dark) draw over the squares, offline.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-bg');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8640-8659').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const NORMAL = [[2, 'desk'], [8, 'garden'], [13, 'kitchen'], [19, 'attic'], [21, 'garage'], [26, 'roof']];
const BOSS = [[5, 'desk-boss'], [10, 'garden-boss'], [15, 'kitchen-boss'], [20, 'attic-boss'], [25, 'garage-boss'], [30, 'roof-boss']];

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort(), ORIGIN = `http://127.0.0.1:${PORT}/`, GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function open(w, h, rm) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: rm ? 'reduce' : 'no-preference' });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
    await context.addInitScript(() => { if (localStorage.getItem('og.bugpath.v2')) return; const best = {}; for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: 20, lives: 20 };
      localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1 })); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(GAME); await page.waitForFunction(() => window.BugPath && BugPath.ui && window.BugPathBG);
    return { context, page };
  }
  // a stage mid-wave with towers by the road (the same setup as the design shots)
  const midWave = (page, m) => page.evaluate((m) => {
    const U = BugPath.ui, B = BugPath; U.setMode('pick'); U.begin(m, ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling']);
    const s = U.s; s.gold = 5000; const near = [];
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (s.pathTiles[c + ',' + r]) continue; let adj = 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.pathTiles[(c + dc) + ',' + (r + dr)]) adj++; if (adj) near.push([c, r]); }
    const want = s.dark ? ['lamp', 'pin', 'lamp', 'ink', 'sling', 'lamp'] : ['pin', 'ink', 'sling', 'glue', 'pin', 'stamp'], step = Math.max(1, Math.floor(near.length / want.length));
    want.forEach((k, i) => { for (let j = 0; j < near.length; j++) { const q = near[(i * step + j) % near.length]; if (B.canBuild(s, q[0], q[1], null, k) && B.build(s, k, q[0], q[1])) break; } });
    s.wave = 3; U.start(); U.step(70); let g = 0; while (s.bugs.length < 5 && s.running && g++ < 20) U.step(10);
    U.draw(); document.getElementById('toast').style.visibility = 'hidden'; if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0);
  }, m);
  const fresh = (page, m) => page.evaluate((m) => { const U = BugPath.ui; U.setMode('pick'); U.begin(m, ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling']); U.s.gold = 5000; U.draw(); window.scrollTo(0, 0); }, m);
  const info = (page) => page.evaluate(() => { const UI = window.BugPathUI, el = document.getElementById('bpbg'), sv = el && el.querySelector('svg');
    return { amb: UI.ambN, pages: UI.pageBgs, svg: !!sv, w: sv ? +sv.getAttribute('width') : 0, h: el ? el.offsetHeight : 0, docH: document.documentElement.scrollHeight, vw: document.documentElement.clientWidth, shown: el ? getComputedStyle(el).display !== 'none' : false }; });
  const hash = (page) => page.evaluate(() => { const c = document.getElementById('board'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d[i]) | 0; return h; });
  // the average colour of a 5 x 5 px spot at square (c, r) + (fx, fy) of a square, in board pixels
  const px = (page, c, r, fx, fy) => page.evaluate(([c, r, fx, fy]) => { const z = BugPath.ui.tile, d = window.BugPathUI.dpr, cv = document.getElementById('board');
    const a = cv.getContext('2d').getImageData(Math.round((c + fx) * z * d) - 2, Math.round((r + fy) * z * d) - 2, 5, 5).data; const o = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) { o[0] += a[i]; o[1] += a[i + 1]; o[2] += a[i + 2]; } return o.map((v) => v / 25); }, [c, r, fx === undefined ? 0.5 : fx, fy === undefined ? 0.5 : fy]);
  const lum = (p) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  try {
    // ---- every world + every boss stage, 390 and 320 (reduced motion: the still frame is the shot)
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const { context, page } = await open(w, h, true);
      for (const [m, name] of NORMAL.concat(BOSS)) {
        await midWave(page, m); await page.waitForTimeout(120);
        const a = await info(page);
        check(a.svg && a.shown && a.w === a.vw, `${w} ${name}: the page SVG is on, as wide as the page (${a.w}/${a.vw})`);
        check(a.h >= a.docH - 1, `${w} ${name}: it covers the page height (${a.h}/${a.docH})`);
        check(a.amb >= 1 && a.amb <= 18, `${w} ${name}: ${a.amb} ambient bits (1-18)`);
        await page.waitForTimeout(400); const p0 = (await info(page)).pages;   // (the page settles: a tip line, the bar)
        await page.evaluate(() => { for (let i = 0; i < 40; i++) BugPath.ui.draw(); });
        check((await info(page)).pages === p0, `${w} ${name}: the page is built once per stage, not per frame`);
        await page.screenshot({ path: path.join(SHOTS, `${name}-${w}.png`) });
      }
      // Home: no page backdrop
      await page.evaluate(() => BugPath.ui.setMode('pick')); await page.waitForTimeout(100);
      check(!(await info(page)).shown, `${w}: Home shows no stage backdrop`);
      await context.close();
    }
    // ---- landscape 844 x 390: the page is taller than the screen; props stand in the side space
    {
      const { context, page } = await open(844, 390, true);
      for (const [m, name] of [[8, 'garden'], [30, 'roof-boss']]) {
        await midWave(page, m); await page.waitForTimeout(500); const a = await info(page);   // (the page settles; it is checked every 10 frames)
        check(a.svg && a.w === 844 && a.h >= a.docH - 1 && a.amb >= 1, `844x390 ${name}: page ${a.w} x ${a.h} (doc ${a.docH}), ${a.amb} bits`);
        await page.screenshot({ path: path.join(SHOTS, `${name}-844x390.png`) });
      }
      await context.close();
    }
    // ---- reduced motion: one still frame; with motion: the ambient moves on UI.T
    for (const rm of [true, false]) {
      const { context, page } = await open(390, 844, rm);
      for (const m of [2, 8, 13, 21, 26]) {
        await fresh(page, m);
        await page.evaluate(() => { window.BugPathUI.T = 1; BugPath.ui.draw(); }); const h1 = await hash(page);
        await page.evaluate(() => { window.BugPathUI.T = 6.3; BugPath.ui.draw(); }); const h2 = await hash(page);
        check(rm ? h1 === h2 : h1 !== h2, `${rm ? 'reduced motion: still' : 'motion: the ambient moves'} on stage ${m}`);
      }
      await context.close();
    }
    // ---- Pause stops the ambient; 3x speed keeps it at 1x
    {
      const { context, page } = await open(390, 844, false);
      await fresh(page, 8); await page.click('#start'); await page.waitForTimeout(700);
      await page.click('#pause'); await page.waitForTimeout(100);
      const t0 = await page.evaluate(() => window.BugPathUI.T), h0 = await hash(page); await page.waitForTimeout(700);
      const t1 = await page.evaluate(() => window.BugPathUI.T), h1 = await hash(page);
      check(t0 === t1 && h0 === h1, `Pause: the ambient clock and the board hold (${t0} -> ${t1})`);
      await page.click('#pause'); await page.waitForTimeout(200);
      while (await page.evaluate(() => BugPath.ui.speed) !== 3) await page.click('#speed');
      const a = await page.evaluate(() => [window.BugPathUI.T, BugPath.ui.s.time, performance.now()]); await page.waitForTimeout(1500);
      const b = await page.evaluate(() => [window.BugPathUI.T, BugPath.ui.s.time, performance.now()]);
      const wall = (b[2] - a[2]) / 1000, amb = b[0] - a[0], game = b[1] - a[1];
      check(amb > wall * 0.6 && amb < wall * 1.25, `3x: the ambient runs at 1x (${amb.toFixed(2)} s in ${wall.toFixed(2)} s)`);
      check(game > wall * 2, `3x: the game runs faster (${game.toFixed(2)} s in ${wall.toFixed(2)} s)`);
      await context.close();
    }
    // ---- build squares still open the build ring; the Roof gutter does not
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const { context, page } = await open(w, h, true);
      for (const m of [2, 8, 13, 19, 21, 26, 30, 10]) {
        await fresh(page, m);
        const sq = await page.evaluate(() => { const s = BugPath.ui.s, o = []; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r, null, 'pin')) o.push([c, r]); return [o[0], o[Math.floor(o.length / 3)], o[Math.floor(o.length * 2 / 3)], o[o.length - 1]]; });
        let ok = 0;
        for (const [c, r] of sq) {
          const b = await page.locator('#board').boundingBox(), z = await page.evaluate(() => BugPath.ui.tile);
          await page.evaluate(() => window.scrollTo(0, 0));
          const bb = await page.locator('#board').boundingBox();
          await page.mouse.click(bb.x + 2 + (c + 0.5) * z, bb.y + 2 + (r + 0.5) * z); await page.waitForTimeout(250);
          if (await page.locator('#tmenu .tm-rb[data-k="pin"]').count() && await page.isVisible('#tmenu')) ok++;
          await page.keyboard.press('Escape'); await page.waitForTimeout(150); void b;
        }
        check(ok === 4, `${w} stage ${m}: 4 of 4 build squares open the build ring (${ok})`);
      }
      await fresh(page, 26);
      const gq = await page.evaluate(() => { const s = BugPath.ui.s; for (let c = 0; c < s.cols; c++) if (s.gutter[c + ',12'] && !s.pathTiles[c + ',12']) return c; return -1; });
      const bb = await page.locator('#board').boundingBox(), z = await page.evaluate(() => BugPath.ui.tile);
      await page.mouse.click(bb.x + 2 + (gq + 0.5) * z, bb.y + 2 + 12.5 * z); await page.waitForTimeout(250);
      check(!(await page.isVisible('#tmenu')) || !(await page.locator('#tmenu .tm-rb[data-k="pin"]').count()), `${w} Gutter Run: a gutter square opens no build ring`);
      await page.keyboard.press('Escape');
      await context.close();
    }
    // ---- rule marks draw over the squares
    {
      const { context, page } = await open(390, 844, true);
      const find = (key) => page.evaluate((key) => { const s = BugPath.ui.s, o = s[key] || {}; const k = Object.keys(o)[0]; return k ? k.split(',').map(Number) : null; }, key);
      const build1 = () => page.evaluate(() => { const s = BugPath.ui.s; for (let r = 2; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BugPath.canBuild(s, c, r, null, 'pin')) return [c, r]; });
      await fresh(page, 8); const wq = await find('water'), b8 = await build1(), pw = await px(page, wq[0], wq[1]), pg = await px(page, b8[0], b8[1], 0.2, 0.2);
      check(pw[2] - pw[0] > pg[2] - pg[0] + 30, `water reads blue over the lawn (${pw.map(Math.round)} vs ${pg.map(Math.round)})`);
      await fresh(page, 21); const oq = await find('oil'), b21 = await build1();
      let oilMin = 255; for (const [fx, fy] of [[0.5, 0.5], [0.4, 0.5], [0.6, 0.5], [0.5, 0.4], [0.5, 0.6]]) oilMin = Math.min(oilMin, lum(await px(page, oq[0], oq[1], fx, fy)));
      const gl = lum(await px(page, b21[0], b21[1], 0.3, 0.7));
      check(oilMin < gl - 60 && gl > 185, `oil stays the darkest mark on the Garage floor (oil ${Math.round(oilMin)}, slab ${Math.round(gl)})`);
      await fresh(page, 26); const rq = await page.evaluate(() => BugPath.MAPS[26].rain[0]), b26 = await build1();
      const pr = await px(page, rq[0], rq[1], 0.5, 0.5), ps = await px(page, b26[0], b26[1], 0.3, 0.3);
      check(pr[2] - pr[0] > ps[2] - ps[0] + 8, `rain squares read bluer than slate (${pr.map(Math.round)} vs ${ps.map(Math.round)})`);
      await fresh(page, 19); const lit = await page.evaluate(() => { const s = BugPath.ui.s; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (r >= 3 && BugPath.canBuild(s, c, r, null, 'lamp')) { BugPath.build(s, 'lamp', c, r); BugPath.ui.draw(); return [c, r]; } });
      // two build squares (both planks): one by the Lamp, one far out of its light (v1.173.1: the Lamp from row 3, clear of
      // Chimney's top-left window)
      const pair = await page.evaluate(([c0, r0]) => { const s = BugPath.ui.s, R = BugPath.stats(s.towers[0]).range; let a = null, b = null;
        for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (!BugPath.canBuild(s, c, r, null, 'pin') || s.win[c + ',' + r]) continue; const d = Math.hypot(c - c0, r - r0);   // (not a window square: its own panes)
          if (!a && d >= 1 && d < 1.5) a = [c, r]; if (!b && d > R + 2) b = [c, r]; } return [a, b]; }, lit);
      const near = lum(await px(page, pair[0][0], pair[0][1], 0.5, 0.5)), farL = lum(await px(page, pair[1][0], pair[1][1], 0.5, 0.5));
      check(near > farL + 15, `the Attic dark: lamp light ${Math.round(near)} vs dark ${Math.round(farL)}`);
      await context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-bugpath-bg: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
