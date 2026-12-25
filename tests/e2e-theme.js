// Browser test for the v1.7.0 theme switch (Auto / Light / Dark). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-theme.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-theme');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const PAGES = ['', 'stats/'].concat(fs.readdirSync(path.join(ROOT, 'games')).filter((d) =>
  fs.existsSync(path.join(ROOT, 'games', d, 'index.html'))).sort().map((d) => `games/${d}/`));
const LIGHT_ONLY = ['games/bugpath/', 'games/dice/', 'games/pipswirl/', 'games/pipburrow/', 'games/pipswap/', 'games/piprails/'];
const BG = { light: 'rgb(235, 235, 232)', dark: 'rgb(18, 18, 18)' };
const META = { light: '#ebebe8', dark: '#121212' };

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
// Records data-theme the moment <body> appears: it must already be set (no flash).
const EARLY = `new MutationObserver(function (m, o) {
  if (document.body) { window.__early = document.documentElement.getAttribute('data-theme') || 'none'; o.disconnect(); }
}).observe(document, { childList: true, subtree: true });`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];

  async function newPage(scheme, width) {
    const context = await browser.newContext({ viewport: { width: width || 390, height: 844 }, colorScheme: scheme });
    await context.addInitScript(EARLY);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const state = (page) => page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    choice: document.documentElement.getAttribute('data-theme-choice'),
    early: window.__early,
    bg: getComputedStyle(document.body).backgroundColor,
    metas: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content)
  }));
  const go = async (page, p) => {
    for (let i = 0; i < 20; i++) {
      const res = await page.goto(BASE + p).catch(() => null);
      if (res && res.ok()) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    await page.waitForLoadState('load');
  };
  // v1.204.0: the switch is in ☰ > Configuration (a modal sheet) on the menu page.
  async function openCfg(page) {
    if (await page.evaluate(() => document.getElementById('cfg-sheet').open)) return;
    await page.click('#menu-open');
    await page.click('#m-cfg');
  }
  async function allPages(page, want, label) {
    const bad = [];
    for (const p of PAGES) {
      await go(page, p);
      const s = await state(page);
      // v1.23.0: Pip Climb (v1.90.1: and Bug Path) is light only (<html data-theme-only="light">), whatever the choice.
      const w = LIGHT_ONLY.includes(p) ? 'light' : want;
      if (s.theme !== w || s.early !== w || s.bg !== BG[w] || !s.metas.every((m) => m === META[w])) bad.push(`${p || 'menu'} ${JSON.stringify(s)}`);
    }
    check(bad.length === 0, `${label}: all ${PAGES.length} pages are ${want} from the first paint, with a ${META[want]} bar` + (bad.length ? ': ' + bad.join(' | ') : ''));
  }

  // ---- system light: Auto, then Dark forced ----
  let { context, page } = await newPage('light');
  await go(page, '');
  let s = await state(page);
  check(s.choice === 'auto' && s.theme === 'light' && (await page.getAttribute('[data-theme-set="auto"]', 'aria-pressed')) === 'true',
    'default is Auto, light on a light system; Auto is pressed');
  check((await page.locator('[data-theme-switch][role="group"][aria-label="Theme"] button[data-theme-set]').count()) === 3, 'the switch is a labelled group of three buttons');
  await openCfg(page);
  await page.locator('#cfg-sheet').screenshot({ path: path.join(OUT, 'menu-cfg-light.png') });
  await openCfg(page);
  await page.click('[data-theme-set="dark"]');
  s = await state(page);
  check(s.theme === 'dark' && s.bg === BG.dark && (await page.getAttribute('[data-theme-set="dark"]', 'aria-pressed')) === 'true' &&
    (await page.getAttribute('[data-theme-set="auto"]', 'aria-pressed')) === 'false' &&
    (await page.evaluate(() => localStorage.getItem('og.theme.v1'))) === 'dark', 'Dark: applies at once, is pressed and saved');
  await page.locator('#cfg-sheet').screenshot({ path: path.join(OUT, 'menu-cfg-dark.png') });
  await allPages(page, 'dark', 'Dark on a light system');
  await go(page, 'games/sudoku/');
  await page.reload(); await page.waitForLoadState('load');
  s = await state(page);
  check(s.theme === 'dark' && s.early === 'dark', 'Dark survives a reload (and is set before the body)');
  await page.screenshot({ path: path.join(OUT, 'sudoku-forced-dark-system-light.png'), fullPage: true });
  await go(page, 'games/calcudoku/');
  await page.waitForSelector('#board .cell');
  await page.screenshot({ path: path.join(OUT, 'calcudoku-forced-dark-system-light.png'), fullPage: true });
  // Canvas: Snake redraws in the new colours when the theme changes.
  await go(page, 'games/snake/');
  await page.waitForTimeout(300);
  const px = () => page.evaluate(() => { const c = document.getElementById('board'); return Array.from(c.getContext('2d').getImageData(2, 2, 1, 1).data.slice(0, 3)); });
  const darkPx = await px();
  await page.evaluate(() => Theme.set('light'));
  await page.waitForTimeout(200);
  const lightPx = await px();
  check(darkPx[0] < 80 && lightPx[0] > 180, `Snake canvas follows the theme (dark ${darkPx}, light ${lightPx})`);
  // Effects read the colours when they run: confetti uses the dark ink in dark.
  await page.evaluate(() => Theme.set('dark'));
  const fg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fg').trim().toLowerCase());
  check(fg === '#edede8', 'effect colours (--fg read by js/fx.js) are the dark ones: ' + fg);
  // Keyboard: Tab from Auto to Light, Enter picks it.
  await go(page, '');
  await openCfg(page);
  await page.focus('[data-theme-set="auto"]');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  s = await state(page);
  check(s.choice === 'light' && s.theme === 'light' && (await page.evaluate(() => document.activeElement.getAttribute('data-theme-set'))) === 'light', 'keyboard: Tab + Enter picks Light');
  await context.close();

  // ---- system dark: Light forced, then Auto follows the system live ----
  ({ context, page } = await newPage('dark'));
  await go(page, '');
  s = await state(page);
  check(s.theme === 'dark' && s.choice === 'auto' && s.early === 'dark', 'Auto on a dark system is dark from the first paint');
  await openCfg(page);
  await page.click('[data-theme-set="light"]');
  await allPages(page, 'light', 'Light on a dark system');
  await go(page, 'games/futoshiki/');
  await page.waitForSelector('#board .cell');
  await page.screenshot({ path: path.join(OUT, 'futoshiki-forced-light-system-dark.png'), fullPage: true });
  await go(page, '');
  await openCfg(page);
  await page.click('[data-theme-set="auto"]');
  check((await state(page)).theme === 'dark' && (await page.evaluate(() => localStorage.getItem('og.theme.v1'))) === null, 'back to Auto: dark again, nothing saved');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForTimeout(100);
  s = await state(page);
  check(s.theme === 'light' && s.bg === BG.light && s.metas.every((m) => m === META.light), 'Auto follows the system when it turns light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(100);
  check((await state(page)).theme === 'dark', 'Auto follows the system when it turns dark');
  await openCfg(page);
  await page.click('[data-theme-set="light"]');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  check((await state(page)).theme === 'light', 'a forced Light ignores system changes');
  await context.close();

  // ---- 320 px: the switch fits ----
  ({ context, page } = await newPage('light', 320));
  await go(page, '');
  await openCfg(page);
  const fit = await page.evaluate(() => {
    const r = document.querySelector('[data-theme-switch]').getBoundingClientRect();
    return { l: r.left, r: r.right, sw: document.documentElement.scrollWidth, h: Math.min(...[...document.querySelectorAll('[data-theme-set]')].map((b) => b.getBoundingClientRect().height)) };
  });
  check(fit.l >= 0 && fit.r <= 320 && fit.sw <= 320 && fit.h >= 44, `the switch fits 320 px with 44 px targets (${Math.round(fit.l)}-${Math.round(fit.r)}, ${fit.h}px)`);
  await page.locator('#cfg-sheet').screenshot({ path: path.join(OUT, 'menu-cfg-320.png') });
  await context.close();

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  check(sw.includes("'./js/theme.js'"), 'js/theme.js is precached');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
