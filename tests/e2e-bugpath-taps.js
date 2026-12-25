// Browser test (v1.205.3): Bug Path taps land on a busy wave. Dev-only, not shipped.
// User report: "sometimes I have to press many many times for upgrade or build tower to function". A busy Roof wave
// (many bugs, 12 towers of 10 kinds, a Candy Press, gold changing every 100 ms so buy buttons flip poor and back),
// the CPU throttled 4x (CDP), 390 wide. Real taps (down, 90 ms, up): 20 x a build square, 20 x the ring's tower
// twice (pick, then build), 20 x a tower, 20 x Upgrade. Every tap must land. Logs frame times (p95, max) and long tasks.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8719] node tests/e2e-bugpath-taps.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-taps');
const SUB = '/' + path.basename(ROOT) + '/';
const N = +(process.env.TAPS || 20);
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8719').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const KIT = ['pin', 'ink', 'glue', 'lamp', 'sling', 'factory', 'tack', 'pepper', 'torch', 'rod'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort(), ORIGIN = `http://127.0.0.1:${PORT}/`, GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
    await context.addInitScript(() => { if (localStorage.getItem('og.bugpath.v2')) return; const best = {}; for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: 20, lives: 20 };
      localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1 })); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(GAME); await page.waitForFunction(() => window.BugPath && BugPath.ui);
    // ---- the busy wave: Roof stage 26, 12 towers by the road (a Candy Press among them), wave 18, lives kept up
    const setup = await page.evaluate((KIT) => {
      const U = BugPath.ui, B = BugPath; U.setMode('pick'); U.begin(26, KIT);
      const s = U.s; s.kit = KIT.slice(); s.gold = 99999; const near = [], far = [];
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) { if (s.pathTiles[c + ',' + r] || !B.canBuild(s, c, r, null, 'pin')) continue; let adj = 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.pathTiles[(c + dc) + ',' + (r + dr)]) adj++; (adj ? near : far).push([c, r]); }
      const want = ['factory', 'pin', 'ink', 'glue', 'lamp', 'sling', 'tack', 'pepper', 'torch', 'rod', 'sling', 'pin'];
      let built = 0; want.forEach((k) => { const all = near.concat(far); for (let j = 0; j < all.length; j++) { const q = all[j]; const t = B.canBuild(s, q[0], q[1], null, k) && B.build(s, k, q[0], q[1]); if (t) { built++; if (k === 'factory') { B.upgrade(s, t); B.upgrade(s, t, 'b'); } else B.upgrade(s, t); break; } } });
      const spot = near.concat(far).reverse().find((q) => B.canBuild(s, q[0], q[1], null, 'pin'));
      s.wave = Math.max(0, s.waves - 3); s.lives = 9999; U.speed = 1; U.start();
      // a long wave (its queue 8 times over), so no wave end or Start closes a menu mid-test
      const q0 = s.queue.slice(), span = Math.max.apply(null, q0.map((q) => q.at)) + 2; for (let k = 1; k < 8; k++) q0.forEach((q) => s.queue.push(Object.assign({}, q, { at: q.at + k * span })));
      // busy: the next wave starts as soon as one ends; gold moves every 100 ms (as kills pay on a busy wave), across the
      // dearest ring button's cost, so buy buttons flip between poor and not (pin and its upgrade stay affordable)
      const top = Math.max.apply(null, KIT.map((k) => B.costOf(s, k)));
      window.__busy = setInterval(() => { const S = U.s; if (!S) return; S.lives = 9999; if (!S.running && U.mode === 'play') { if (S.wave >= S.waves - 1) S.wave = S.waves - 4; U.start(); } S.gold = top - (S.gold === top ? 1 : 0); }, 100);
      // frame times and long tasks
      window.__cl = 0; document.getElementById('board').addEventListener('click', () => window.__cl++); window.__ft = []; let last = 0; const f = (t) => { if (last) window.__ft.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
      window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch (e) { /* no long tasks API */ }
      return { built, spot, top, pinCost: B.costOf(s, 'pin') };
    }, KIT);
    check(setup.built >= 11 && setup.spot, `a busy Roof wave: ${setup.built} towers, a free square ${setup.spot}`);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.waitForTimeout(5000);
    const bugs = await page.evaluate(() => BugPath.ui.s.bugs.length);
    check(bugs >= 10, `the wave is busy: ${bugs} bugs on the board`);
    // a real tap: down, 90 ms, up (a finger is on the glass for about that long)
    async function tapAt(x, y) { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); await page.waitForTimeout(260); }
    const sqXY = (c, r) => page.evaluate(([c, r]) => { const b = document.getElementById('board').getBoundingClientRect(), z = BugPath.ui.tile; return [b.left + 2 + (c + 0.5) * z, b.top + 2 + (r + 0.5) * z]; }, [c, r]);
    const elXY = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
    if (process.env.PROFILE) {   // PROFILE=1: 4 s of the busy wave, the top functions by self time
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); await page.waitForTimeout(4000);
      const { profile } = await cdp.send('Profiler.stop'), self = {}, dt = profile.timeDeltas, ids = profile.samples, byId = {};
      profile.nodes.forEach((n) => { byId[n.id] = n; });
      ids.forEach((id, i) => { const f = byId[id].callFrame, k = (f.functionName || '(anon)') + ' ' + f.url.split('/').slice(-2).join('/') + ':' + f.lineNumber; self[k] = (self[k] || 0) + (dt[i] || 0) / 1000; });
      Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log(`  ${Math.round(v)} ms  ${k}`));
    }
    const [c0, r0] = setup.spot, miss = { square: 0, ring: 0, tower: 0, upgrade: 0 };
    await page.evaluate(() => { window.__ft = []; window.__lt = []; window.__pg = window.BugPathUI.pageBgs; });
    for (let i = 0; i < N; i++) {
      await page.evaluate(() => { const UI = window.BugPathUI; if (UI.sel) { UI.sel = null; UI.refresh(); } });
      const [x, y] = await sqXY(c0, r0);
      // 1 a build square: the ring opens (taps again until it does, each extra one a miss)
      let g = 0; for (;;) { await tapAt(x, y); if (await page.evaluate(() => !!document.querySelector('.tm-ring .tm-rb[data-k="pin"]'))) break; if (process.env.E2E_DEBUG) console.log('square miss', JSON.stringify(await page.evaluate(() => ({ sel: window.BugPathUI.sel, hid: window.BugPathUI.menuEl.hidden, html: window.BugPathUI.menuEl.innerHTML.slice(0, 120), clicks: window.__cl, toast: document.getElementById('toast').textContent })))); miss.square++; if (++g > 10) break; }
      // 2 the ring's Pin: tap 1 picks it, tap 2 builds it
      for (const want of ['pick', 'built']) {
        g = 0; for (;;) {
          const p = await elXY('.tm-rb[data-k="pin"]'); if (p) await tapAt(p[0], p[1]);
          const ok = await page.evaluate(([w, c, r]) => w === 'pick' ? !!document.querySelector('.tm-rb[data-k="pin"][aria-pressed="true"]') : !!BugPath.towerAt(BugPath.ui.s, c, r), [want, c0, r0]);
          if (ok) break; if (process.env.E2E_DEBUG) console.log('ring miss', want, JSON.stringify(await page.evaluate(() => ({ sel: window.BugPathUI.sel && Object.keys(window.BugPathUI.sel), kit: BugPath.ui.s.kit, gold: BugPath.ui.s.gold, mode: BugPath.ui.mode, rb: [].map.call(document.querySelectorAll('.tm-rb'), (b) => b.dataset.f + ':' + b.getAttribute('aria-pressed')).join(' '), cap: (document.querySelector('.tm-cap') || {}).textContent, toast: document.getElementById('toast').textContent })))); miss.ring++; if (++g > 10) break;
        }
      }
      // 3 the new tower: its card opens
      g = 0; for (;;) { await tapAt(x, y); if (await page.evaluate(() => !!document.getElementById('up'))) break; miss.tower++; if (++g > 10) break; }
      // 4 Upgrade: the level goes up
      g = 0; for (;;) {
        const p = await elXY('#up'); if (p) await tapAt(p[0], p[1]);
        if (await page.evaluate(([c, r]) => { const t = BugPath.towerAt(BugPath.ui.s, c, r); return !!t && t.lvl === 1; }, [c0, r0])) break; miss.upgrade++; if (++g > 10) break;
      }
      await page.evaluate(([c, r]) => { const U = BugPath.ui, t = BugPath.towerAt(U.s, c, r); if (t) BugPath.sell(U.s, t); window.BugPathUI.sel = null; window.BugPathUI.refresh(); }, [c0, r0]);
    }
    const st = await page.evaluate(() => { const a = window.__ft.slice().sort((p, q) => p - q); return { n: a.length, p95: a.length ? Math.round(a[Math.floor(a.length * 0.95)]) : 0, max: a.length ? Math.round(a[a.length - 1]) : 0, lt: window.__lt.length, ltMax: window.__lt.reduce((m, e) => Math.max(m, e[1]), 0), lt50: window.__lt.filter((e) => e[1] > 50).length, pages: window.BugPathUI.pageBgs - window.__pg }; });
    console.log(`frames at 4x CPU, 390: ${st.n} frames, p95 ${st.p95} ms, max ${st.max} ms; long tasks ${st.lt} (over 50 ms: ${st.lt50}, max ${st.ltMax} ms); page backdrop built ${st.pages} times`);
    console.log(`misses (${N} each): square ${miss.square}, ring ${miss.ring} (of ${2 * N}), tower ${miss.tower}, upgrade ${miss.upgrade}`);
    check(miss.square === 0, `build square: every tap opens the ring (${miss.square} missed)`);
    check(miss.ring === 0, `the ring's tower: every tap picks, then builds (${miss.ring} missed)`);
    check(miss.tower === 0, `a tower: every tap opens its card (${miss.tower} missed)`);
    check(miss.upgrade === 0, `Upgrade: every tap upgrades (${miss.upgrade} missed)`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.evaluate(() => clearInterval(window.__busy));
    check(!errors.length, `no page errors (${errors.slice(0, 3).join(' | ')})`);
    check(!outside.size, `0 outside requests (${[...outside].slice(0, 3).join(', ')})`);
    await context.close();
  } catch (e) { failures++; console.log('FAIL ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  console.log(`e2e-bugpath-taps: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
