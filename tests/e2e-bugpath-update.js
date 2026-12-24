// Browser test (v1.102.1): Bug Path's file split reaches a phone safely. Dev-only, not shipped.
// Serves a scratch copy of the app at OLD_REF (default 5773e82 = v1.102.0: bugpath.js + bugpath-ui.js + bugpath-lib.js),
// installs it, saves a Bug Path run, then swaps in this tree (data/, save.js, ui/) as a service-worker update.
// Checks: the banner, one reload, only the new cache, the run kept, and the game loads and plays offline.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [OLD_REF=<git ref>] node tests/e2e-bugpath-update.js [outDir]
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, execSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-update');
const OLD_REF = process.env.OLD_REF || '5773e82';
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SRV = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'og-bp-update-'));
const NAME = path.basename(ROOT);
const APP = path.join(SRV, NAME);
const BASE = `http://127.0.0.1:${PORT}/${NAME}/`;
const NOT_SHIPPED = new Set(['.git', 'tests', 'tools', 'node_modules']);

let failures = 0, passes = 0, server = null;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function startServer() {
  const proc = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', SRV], { stdio: 'ignore' });
  return new Promise((resolve) => setTimeout(() => resolve(proc), 800));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(APP, { recursive: true });
  execSync(`git -C "${ROOT}" archive ${OLD_REF} | tar -x -C "${APP}"`);
  for (const d of NOT_SHIPPED) fs.rmSync(path.join(APP, d), { recursive: true, force: true });
  const oldVer = fs.readFileSync(path.join(APP, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  const newVer = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(fs.existsSync(path.join(APP, 'games/bugpath/bugpath-ui.js')) && oldVer !== newVer, `the old copy is the one-file UI (${oldVer} -> ${newVer})`);
  server = await startServer();
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [], requested = new Set();
  context.on('request', (r) => requested.add(r.url()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await page.goto(BASE);
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    await page.goto(BASE + 'games/bugpath/');
    await page.waitForSelector('#board', { state: 'attached' });
    await page.click('.mapb[data-map="1"]');
    await page.evaluate(() => { const s = BugPath.ui.s; BugPath.build(s, 'pin', 2, 2); BugPath.build(s, 'ink', 2, 4); });
    await page.click('#pause');   // pausing saves the run (between waves)
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v2')));
    check(before && before.run && before.run.towers.length === 2, 'old version: a run with 2 towers is saved');

    // ---- the update: this tree replaces the copy ----
    await page.waitForTimeout(1100);   // the test server's Last-Modified has 1 s steps
    fs.rmSync(APP, { recursive: true, force: true });
    fs.cpSync(ROOT, APP, { recursive: true, filter: (src) => !NOT_SHIPPED.has(path.relative(ROOT, src).split(path.sep)[0]) });
    await page.goto(BASE);
    await page.waitForSelector('#update-banner', { timeout: 15000 });
    check(await page.isVisible('#update-banner'), 'the update banner shows');
    let loads = 0; const onLoad = () => loads++;
    page.on('load', onLoad);
    await Promise.all([page.waitForEvent('load', { timeout: 10000 }), page.click('#update-reload')]);
    await page.waitForTimeout(1500);
    page.off('load', onLoad);
    const names = await page.evaluate(() => caches.keys());
    check(loads === 1 && JSON.stringify(names) === JSON.stringify(['offline-games-' + newVer]), `one reload, only the new cache left (${names})`);
    const cached = await page.evaluate(async (v) => {
      const c = await caches.open('offline-games-' + v);
      const want = ['data/towers.js', 'data/bugs.js', 'data/worlds.js', 'data/tree.js', 'logic/core.js', 'logic/step.js', 'save.js', 'ui/state.js', 'ui/fx.js', 'ui/board.js', 'ui/board-draw.js', 'ui/screens.js',
        'ui/screens-mode.js', 'ui/home.js', 'ui/main.js', 'ui/library.js', 'ui/library-anim.js', 'css/base.css', 'css/extras.css'];
      const got = await Promise.all(want.map((f) => c.match(new URL('games/bugpath/' + f, location.href).href)));
      return want.filter((f, i) => !got[i]);
    }, newVer);
    check(cached.length === 0, 'every new Bug Path file is in the new cache' + (cached.length ? ' (missing ' + cached.join(', ') + ')' : ''));

    // ---- offline ----
    server.kill(); server = null;
    await context.setOffline(true);
    await page.goto(BASE + 'games/bugpath/');
    await page.waitForSelector('#board', { state: 'attached', timeout: 8000 }).catch(() => {});
    const off = await page.evaluate(() => ({ ui: !!(window.BugPath && BugPath.ui && window.BugPathUI && window.BugPathLib), mode: BugPath.ui && BugPath.ui.mode, towers: BugPath.ui && BugPath.ui.s && BugPath.ui.s.towers.length, scripts: [...document.scripts].map((s) => s.getAttribute('src')).filter(Boolean).join(' ') }));
    check(off.ui && /ui\/main\.js/.test(off.scripts) && !/bugpath-ui\.js/.test(off.scripts), 'offline after the update: the split game loads from the cache');
    check((off.mode === 'pick' || off.mode === 'paused') && off.towers === 2, `offline: the saved run comes back (${off.mode}, ${off.towers} towers)`);
    await page.click((await page.isVisible('#cont-go')) ? '#cont-go' : '#go');   // v1.103.0: Home's Continue card
    await page.click('#start');
    await page.waitForTimeout(500);
    check(await page.evaluate(() => BugPath.ui.s.running && BugPath.ui.s.time > 0), 'offline: the wave runs');
    await page.click('#pause'); await page.click('#libp');
    check(await page.evaluate(() => BugPathLib.isOpen && document.querySelectorAll('#lib button.ti').length > 0), 'offline: the Library opens');
    await page.screenshot({ path: path.join(OUT, 'offline-after-update.png') });
    const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.filter((e) => !/net::ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)).length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e)); failures++;
  } finally {
    await browser.close();
    if (server) server.kill();
    fs.rmSync(SRV, { recursive: true, force: true });
  }
  console.log(`e2e-bugpath-update: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
