// Browser test for What's new (v1.13.0): the footer version link opens the page,
// the current version is first, the menu card shows once after an update and not
// after Close, 320 px, dark theme, keyboard, offline,
// the Configuration switch that turns the card off (v1.348.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-whatsnew.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const C = require('../js/changelog.js');
const OLD = require('../js/changelog-old.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-whatsnew');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  process.on('exit', () => server.kill());
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Only 127.0.0.1: the app makes 0 outside requests.
  const outside = [];
  context.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  const oldLoads = [];
  context.on('request', (r) => { if (/changelog-old\.js/.test(r.url())) oldLoads.push(r.url()); });

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // A first visit with nothing saved: no card, the version is recorded.
  check(!(await page.isVisible('#wn-card')) && (await page.evaluate(() => localStorage.getItem('og.whatsnew.seen'))) === CV, 'first visit: no card; seen = ' + CV);
  await page.reload();
  await page.waitForFunction(() => /Version v/.test(document.getElementById('app-version').textContent), null, { timeout: 10000 });
  const link = await page.$eval('#app-version', (e) => ({ tag: e.tagName, href: e.getAttribute('href'), text: e.textContent }));
  check(link.tag === 'A' && link.href === 'whatsnew/' && link.text === 'Version ' + CV, 'footer: "' + link.text + '" is a link to What\'s new');

  // The footer link opens the page; the current version is first.
  await page.click('#app-version');
  await page.waitForSelector('#wn section');
  const first = await page.textContent('#wn section h2');
  check(first.startsWith(CV) && first.includes('Latest'), 'page: ' + CV + ' is listed first (' + first + ')');
  // v1.132.1: only the latest 10; Show older versions loads the rest on tap.
  check(C.list.length === 10 && (await page.locator('#wn section').count()) === 10 && (await page.isVisible('#wn-older')),
    'page: the latest 10 (' + CV + ' down to ' + C.list[9].version + ') and a Show older versions button');
  check(await page.evaluate(() => !window.ChangelogOld && !document.querySelector('script[src*="changelog-old"]')), 'page: the older list is not loaded until the tap');
  await page.click('#wn-older');
  await page.waitForFunction((n) => document.querySelectorAll('#wn section').length === n, C.list.length + OLD.list.length, { timeout: 5000 }).catch(() => null);
  check((await page.locator('#wn section').count()) === C.list.length + OLD.list.length && (await page.textContent('#wn section:last-of-type h2')).startsWith('v1.0.0') && !(await page.isVisible('#wn-older')),
    'Show older: every version down to v1.0.0 (' + (C.list.length + OLD.list.length) + '), button gone');
  check(await page.evaluate((v) => document.activeElement && document.activeElement.textContent.startsWith(v), OLD.list[0].version), 'Show older: focus moves to ' + OLD.list[0].version);
  // v1.200.0 per game: whatsnew/?game=pipswap shows only Pip Swap's items, from both lists; the Show box changes it.
  const GL = require('../js/menu/gamelog.js');
  const LOG = C.list.concat(OLD.list);
  for (const W of [390, 320]) for (const theme of ['light', 'dark']) {
    const tag = `per game ${W}px ${theme}:`;
    await page.setViewportSize({ width: W, height: 844 });
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.goto(BASE + 'whatsnew/?game=pipswap');
    const want = GL.forGame(LOG, 'pipswap');
    await page.waitForFunction((n) => document.querySelectorAll('#wn section').length === n, want.length, { timeout: 5000 }).catch(() => null);
    const pg = await page.evaluate(() => ({ sel: document.getElementById('wn-game').value, name: document.querySelector('.wn-gname').textContent,
      play: document.querySelector('#wn-head a').getAttribute('href'), vs: [...document.querySelectorAll('#wn section h2')].map((h) => h.firstChild.textContent.trim()),
      items: [...document.querySelectorAll('#wn li')].map((l) => l.textContent), sw: document.documentElement.scrollWidth,
      seen: JSON.parse(localStorage.getItem('og.gamelog.v1') || '{}').pipswap, small: [...document.querySelectorAll('#wn-game, #wn-head a')].filter((e) => e.getBoundingClientRect().height < 44).length }));
    check(pg.sel === 'pipswap' && pg.name === 'Pip Swap' && pg.play === '../games/pipswap/' && JSON.stringify(pg.vs) === JSON.stringify(want.map((v) => v.version)) &&
      JSON.stringify(pg.items) === JSON.stringify([].concat(...want.map((v) => v.items))), `${tag} ?game=pipswap: ${want.length} versions, only its ${pg.items.length} items, Play link`);
    check(pg.sw <= W && pg.small === 0 && pg.seen === CV, `${tag} fits (${pg.sw}), 44 px controls, counts as seen for the home dot`);
    await page.screenshot({ path: path.join(OUT, `whatsnew-game-${theme}-${W}.png`), fullPage: false });
    await page.selectOption('#wn-game', 'app');
    const app = GL.forGame(LOG, 'app');
    await page.waitForFunction((n) => document.querySelectorAll('#wn section').length === n, app.length, { timeout: 5000 }).catch(() => null);
    check((await page.locator('#wn section').count()) === app.length && /\?game=app$/.test(page.url()) && !(await page.isVisible('#wn-head')), `${tag} Show: App and home (${app.length} versions), the address follows`);
    await page.selectOption('#wn-game', '');
    check((await page.locator('#wn section').count()) === 10 && await page.isVisible('#wn-older') && !/game=/.test(page.url()), `${tag} Show: All games is the latest 10 again`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'auto'));
  // v1.200.0 the home reads the older list once a version (for Recently updated), then keeps the index.
  await page.goto(BASE);
  await page.waitForSelector('#upd-list a');
  await page.goto(BASE);
  await page.waitForSelector('#upd-list a');
  check(await page.evaluate(() => !window.ChangelogOld && !document.querySelector('script[src*="changelog-old"]') && window.Changelog.list.length === 10), 'home: loads only the latest 10 (the strip index is kept)');
  await page.goBack();
  await page.waitForSelector('#wn section');
  const fit = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  check(fit, 'page: no sideways scroll at 390');
  await page.screenshot({ path: path.join(OUT, 'whatsnew-390.png'), fullPage: true });

  // A simulated update: an older seen version (and a saved game) -> the card shows once.
  await page.goto(BASE);
  await page.evaluate(() => { localStorage.setItem('og.whatsnew.seen', 'v1.12.0'); localStorage.setItem('og.theme.v1', 'dark'); });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.reload();
  await page.waitForSelector('#wn-card');
  check((await page.textContent('#wn-card h2')) === 'What\u2019s new in ' + CV && (await page.locator('#wn-card li').count()) >= 1 && (await page.locator('#wn-card a[href="whatsnew/"]').count()) === 1,
    'after an update: the card "What\u2019s new in ' + CV + '" with items and See all');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= 320), 'card: fits 320 px (dark)');
  await page.screenshot({ path: path.join(OUT, 'whatsnew-card-dark-320.png'), fullPage: true });
  await page.reload();
  check(await page.isVisible('#wn-card'), 'the card stays until it is closed');
  // Keyboard: Tab to Close and press Enter.
  await page.focus('#wn-card a');
  await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.activeElement.classList.contains('wn-close')), 'keyboard: Tab reaches Close');
  await page.keyboard.press('Enter');
  check(!(await page.isVisible('#wn-card')) && (await page.evaluate(() => localStorage.getItem('og.whatsnew.seen'))) === CV, 'Close hides the card and remembers ' + CV);
  await page.reload();
  check(!(await page.isVisible('#wn-card')), 'after Close: no card on the next visit');
  // A player from before v1.13.0 (saved games, no seen key) gets the card too.
  await page.evaluate(() => { localStorage.removeItem('og.whatsnew.seen'); localStorage.setItem('og.stats.v1', '{}'); });
  await page.reload();
  check(await page.isVisible('#wn-card'), 'an existing player with no seen version gets the card');
  await page.click('#wn-card a');
  await page.waitForSelector('#wn section');
  await page.screenshot({ path: path.join(OUT, 'whatsnew-dark-320.png'), fullPage: true });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= 320), 'page: fits 320 px (dark)');
  await page.goto(BASE);
  check(!(await page.isVisible('#wn-card')), 'See all also counts as seen');

  // v1.348.0 Configuration > What's new after an update (#wn-toggle, og.whatsnew.card.v1): Off, an update shows no card
  // and the new version is recorded as seen; On again, the card shows once. 390 and 320, light and dark.
  const SHOTS = process.env.WN_SHOTS || OUT;
  fs.mkdirSync(SHOTS, { recursive: true });
  async function openCfg() {
    await page.click('#menu-open');
    await page.click('#m-cfg');
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => { localStorage.setItem('og.whatsnew.seen', 'v1.12.0'); localStorage.setItem('og.theme.v1', 'light'); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForSelector('#wn-card');
  await openCfg();
  const w0 = await page.$eval('#wn-toggle', (b) => ({ p: b.getAttribute('aria-pressed'), t: b.textContent, k: localStorage.getItem('og.whatsnew.card.v1') }));
  check(w0.p === 'true' && w0.t === 'What\u2019s new card: On' && w0.k === null, 'switch: On by default ' + JSON.stringify(w0));
  await page.click('#wn-toggle');
  const w1 = await page.evaluate(() => ({ p: document.getElementById('wn-toggle').getAttribute('aria-pressed'), t: document.getElementById('wn-toggle').textContent,
    k: localStorage.getItem('og.whatsnew.card.v1'), card: !!document.getElementById('wn-card'), seen: localStorage.getItem('og.whatsnew.seen') }));
  check(w1.p === 'false' && w1.t === 'What\u2019s new card: Off' && w1.k === 'off' && !w1.card && w1.seen === CV, 'switch Off: saves off, closes the showing card, seen = ' + CV + ' ' + JSON.stringify(w1));
  for (const W of [390, 320]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: W, height: W === 320 ? 640 : 844 });
    await page.evaluate((t) => { localStorage.setItem('og.theme.v1', t); localStorage.setItem('og.whatsnew.seen', 'v1.12.0'); }, theme);
    await page.reload();
    await page.waitForSelector('#app-version');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ card: !!document.getElementById('wn-card'), seen: localStorage.getItem('og.whatsnew.seen') }));
    check(!r.card && r.seen === CV, `switch Off ${W}px ${theme}: an update shows no card, seen = ${CV} ` + JSON.stringify(r));
    await openCfg();
    await page.$eval('#wn-toggle', (b) => b.scrollIntoView({ block: 'center' }));
    const f = await page.evaluate((w) => { const b = document.getElementById('wn-toggle').getBoundingClientRect(), d = document.getElementById('cfg-sheet').getBoundingClientRect();
      return { h: b.height, fit: b.left >= d.left && b.right <= d.right && d.right <= w && document.documentElement.scrollWidth <= w }; }, W);
    check(f.h >= 44 && f.fit, `switch ${W}px ${theme}: 44 px, fits ` + JSON.stringify(f));
    await page.screenshot({ path: path.join(SHOTS, `cfg-whatsnew-${theme}-${W}.png`), fullPage: false });
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await openCfg();
  await page.click('#wn-toggle');
  check(await page.evaluate(() => localStorage.getItem('og.whatsnew.card.v1') === null && document.getElementById('wn-toggle').getAttribute('aria-pressed') === 'true'), 'switch On again: the key is removed');
  await page.keyboard.press('Escape');
  await page.evaluate(() => localStorage.setItem('og.whatsnew.seen', 'v1.12.0'));
  await page.reload();
  await page.waitForSelector('#wn-card');
  check(await page.isVisible('#wn-card'), 'switch On: an update shows the card again');
  await page.click('#wn-card .wn-close');
  await page.reload();
  await page.waitForSelector('#app-version');
  check(!(await page.isVisible('#wn-card')), 'switch On: after Close, once only');
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'auto'));

  // Offline.
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  let ok = false;
  try { await page.goto(BASE + 'whatsnew/'); await page.waitForSelector('#wn section', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
  check(ok, 'offline: ./whatsnew/ loads from the cache');
  let okOld = false;
  try { await page.click('#wn-older'); await page.waitForFunction((n) => document.querySelectorAll('#wn section').length === n, C.list.length + OLD.list.length, { timeout: 5000 }); okOld = true; } catch (e) { /* reported */ }
  check(okOld, 'offline: Show older versions loads from the cache');
  check(oldLoads.length >= 1, 'the older list was fetched (precache and tap: ' + oldLoads.length + ')');
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  const real = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(real.length === 0, 'no page errors' + (real.length ? ': ' + real.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
