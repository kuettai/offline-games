// Browser test for What's new (v1.13.0): the footer version link opens the page,
// the current version is first, the menu card shows once after an update and not
// after Close, 320 px, dark theme, keyboard, offline. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-whatsnew.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const C = require('../js/changelog.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-whatsnew');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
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
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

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
  check((await page.locator('#wn section').count()) === C.list.length && (await page.textContent('#wn section:last-of-type h2')).startsWith('v1.0.0'),
    'page: every version from ' + CV + ' down to v1.0.0 (' + C.list.length + ')');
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

  // Offline.
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  let ok = false;
  try { await page.goto(BASE + 'whatsnew/'); await page.waitForSelector('#wn section', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
  check(ok, 'offline: ./whatsnew/ loads from the cache');
  const real = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(real.length === 0, 'no page errors' + (real.length ? ': ' + real.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
