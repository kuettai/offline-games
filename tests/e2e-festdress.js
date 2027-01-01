// Browser test for the Home festival dress (skins plan step 11, offline-apps-design/new-ideas/skins-plan/L3-festival/
// DESIGN.md; REVIEW.md #26). At 390 x 844 and 320 x 568, with the clock faked per context (a day in localStorage
// '__day' wins, so one context can move to the next festival): each of the 5 festival weeks shows the string (#fsg),
// the sky (#fss), the top-bar drawing (#fsd) and the banner; a day outside all of them shows none. The dress takes no
// room and covers no button (behind the page, taps land on Home, Search and the menu), no sideways scroll, light and
// dark. Reduced motion and Effects off: the sky is a still frame; else it moves. The banner's X turns it off
// (og.festdress.v1, in a backup), it stays off on reload and at the next festival, and the Configuration row turns it
// back on. Linked games off: dress without the banner. Clock set back: all hidden. 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-festdress.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-festdress');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8675-8699').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 0, life: 0 }, x || {}));
const FEST = [['cny', '2027-02-10', 'Chinese New Year'], ['kite', '2027-03-03', 'Kite Week'], ['rain', '2027-06-03', 'Rain Week'],
  ['lantern', '2027-09-03', 'Lantern Week'], ['snow', '2027-12-17', 'Snow Week']];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];

  async function open(W, H, day, o) {
    o = o || {};
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, colorScheme: o.dark ? 'dark' : 'light', reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await context.addInitScript((d) => {
      let day = d; try { day = localStorage.getItem('__day') || d; } catch (e) { /* about:blank */ }
      const a = day.split('-'), T = new Date(+a[0], +a[1] - 1, +a[2], 10).getTime(), R = Date, off = T - R.now();
      class F extends R { constructor(...x) { if (!x.length) super(R.now() + off); else super(...x); } static now() { return R.now() + off; } }
      globalThis.Date = F;
    }, day);
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT + '/') && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(W + ' ' + day + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(W + ' ' + m.text()); });
    const go = async () => { for (let i = 0; i < 20; i++) { const r = await page.goto(BASE).catch(() => null); if (r && r.ok()) break; await sleep(250); } await sleep(400); };
    const put = (kv) => page.evaluate((kv) => { localStorage.clear(); Object.keys(kv).forEach((k) => localStorage.setItem(k, kv[k])); }, kv);
    const vis = (sel) => page.isVisible(sel);
    const dressed = async () => (await vis('#fsg')) && (await vis('#fss')) && (await vis('#fsd'));
    const none = async () => !(await vis('#fsg')) && !(await vis('#fss')) && !(await vis('#fsd')) && !(await vis('#fsn'));
    await go(); await put(Object.assign({ 'og.link.v1': LINK() }, o.store || {})); await go();
    return { context, page, go, put, vis, dressed, none };
  }
  // Pixels of the sky canvas, as a short hash.
  const skyHash = (page) => page.evaluate(() => { const c = document.getElementById('fss'); if (!c) return ''; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return String(h); });
  const shot = async (page, name) => { if (!SHOTS) return; await page.screenshot({ path: path.join(SHOTS, name + '.png'), clip: { x: 0, y: 0, width: page.viewportSize().width, height: Math.min(460, page.viewportSize().height) } }); };

  try {
    for (const [W, H] of [[390, 844], [320, 568]]) {
      for (const dark of [false, true]) {
        const tag = W + (dark ? ' dark' : ' light');
        for (const [id, day, name] of FEST) {
          const c = await open(W, H, day, { dark, reduce: true });
          const t = tag + ' ' + id;
          check(await c.dressed(), t + ': string, sky and top-bar drawing show');
          check(await c.vis('#fsn') && (await c.page.textContent('#fsn-n')) === name, t + ': banner names ' + name);
          check(await c.page.$$eval('#fsg .fd-s', (a) => a.length) >= 6, t + ': the string has 6+ pieces');
          const lay = await c.page.evaluate(() => {
            const g = getComputedStyle(document.getElementById('fsg')), s = getComputedStyle(document.getElementById('fss'));
            const hit = ['home-btn', 'q-open', 'menu-open'].every((k) => { const b = document.getElementById(k), r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && b.contains(e); });
            const low = ['home-btn', 'q-open', 'menu-open'].every((k) => { const b = document.getElementById(k), r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.bottom - 2); return e && b.contains(e); });
            return { behind: g.position === 'absolute' && g.zIndex === '-1' && g.pointerEvents === 'none' && s.position === 'absolute' && s.zIndex === '-1' && s.pointerEvents === 'none', hit, low,
              wide: document.documentElement.scrollWidth <= innerWidth + 1, dark: document.documentElement.getAttribute('data-theme') };
          });
          check(lay.behind, t + ': string and sky sit behind the page and take no taps');
          check(lay.hit && lay.low, t + ': Home, Search and the menu buttons stay tappable');
          check(lay.wide, t + ': no sideways scroll');
          const p = await c.page.evaluate(() => document.querySelector('#fsg path').getAttribute('stroke'));
          const pal = await c.page.evaluate(([id, dk]) => window.OGDressArt.pal(id, dk).s, [id, dark]);
          check(p === pal, t + ': string in the ' + (dark ? 'dark' : 'light') + ' colours');
          await shot(c.page, 'dress-' + id + '-' + W + (dark ? '-dark' : '-light'));
          await c.context.close();
        }
        // Outside every festival
        const c = await open(W, H, '2027-01-05', { dark, reduce: true });
        check(await c.none(), tag + ' 5 Jan: no dress, no banner');
        await c.context.close();
      }
      const tag = String(W);
      // Takes no room: with Linked games off (no banner), Home's content sits where it sits with the dress off.
      let c = await open(W, H, '2027-03-03', { reduce: true, store: { 'og.link.v1': LINK({ on: 0 }) } });
      check(await c.dressed() && !(await c.vis('#fsn')), tag + ' Linked games off: dress shows, no banner');
      const top = () => c.page.evaluate(() => { const m = document.querySelector('#view-mine'); const k = [...m.children].find((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0); return k ? Math.round(k.getBoundingClientRect().top) + ':' + document.documentElement.scrollHeight : ''; });
      const on = await top();
      await c.put({ 'og.link.v1': LINK({ on: 0 }), 'og.festdress.v1': JSON.stringify({ on: false }) }); await c.go();
      check(await c.none(), tag + ' Linked games off, dress off: nothing');
      check(on !== '' && on === await top(), tag + ' the dress does not move Home content (' + on + ')');
      await c.context.close();
      // Motion: moves with Effects on, still with reduced motion or Effects off
      c = await open(W, H, '2027-12-17', {});
      let a = await skyHash(c.page); await sleep(700); let b = await skyHash(c.page);
      check(a !== b, tag + ' Effects on: the sky moves');
      check(await c.page.evaluate(() => getComputedStyle(document.querySelector('#fsg .fd-s')).animationName) === 'fsg-sway', tag + ' Effects on: the string sways');
      await c.context.close();
      c = await open(W, H, '2027-12-17', { reduce: true });
      a = await skyHash(c.page); await sleep(700); b = await skyHash(c.page);
      check(a === b && a !== '0', tag + ' reduced motion: the sky is one still frame');
      check(await c.page.evaluate(() => getComputedStyle(document.querySelector('#fsg .fd-s')).animationName) === 'none', tag + ' reduced motion: the string is still');
      await c.context.close();
      c = await open(W, H, '2027-12-17', { store: { 'og.fx.v1': JSON.stringify({ on: false }) } });
      a = await skyHash(c.page); await sleep(700); b = await skyHash(c.page);
      check(a === b && a !== '0', tag + ' Effects off: the sky is one still frame');
      check(await c.page.evaluate(() => getComputedStyle(document.querySelector('#fsg .fd-s')).animationName) === 'none', tag + ' Effects off: the string is still');
      await c.context.close();
      // The off switch: the banner's X, remembered, in a backup, off at the next festival, back on in Configuration
      c = await open(W, H, '2027-03-03', { reduce: true });
      await c.page.click('#fsn-x'); await sleep(200);
      check(await c.none(), tag + ' X: the dress and banner hide');
      check(/menu › Configuration/.test(await c.page.textContent('#fsn-say')), tag + ' X: says where to turn it back on');
      check(await c.page.evaluate(() => JSON.parse(localStorage.getItem('og.festdress.v1')).on) === false, tag + ' X: og.festdress.v1 saved off');
      check(await c.page.evaluate(() => 'og.festdress.v1' in window.OGBackup.collect(localStorage, 'x').keys), tag + ' the setting is in a backup');
      await c.go();
      check(await c.none(), tag + ' off stays off after a reload');
      await c.page.evaluate(() => localStorage.setItem('__day', '2027-06-03')); await c.go();
      check(await c.none() && await c.page.evaluate(() => new Date().getMonth()) === 5, tag + ' off stays off at the next festival (Rain Week)');
      await c.page.click('#menu-open'); await c.page.click('#m-cfg'); await sleep(200);
      check(/Festival dress: Off/.test(await c.page.textContent('#fd-toggle')) && await c.page.getAttribute('#fd-toggle', 'aria-pressed') === 'false', tag + ' Configuration row says Off');
      await c.page.click('#fd-toggle'); await sleep(200);
      check(/Festival dress: On/.test(await c.page.textContent('#fd-toggle')) && await c.page.getAttribute('#fd-toggle', 'aria-pressed') === 'true', tag + ' Configuration row turns it On');
      await c.page.click('#cfg-close'); await sleep(200);
      check(await c.dressed() && /Rain Week/.test(await c.page.textContent('#fsn-n')), tag + ' back on: Rain Week dress and banner show');
      await c.context.close();
      // Clock set back (behind the latest day seen): all hidden
      c = await open(W, H, '2027-03-03', { reduce: true, store: { 'og.link.v1': LINK({ hi: '2027-03-06', day: '2027-03-06' }) } });
      check(await c.none(), tag + ' clock set back: no dress, no banner');
      await c.context.close();
    }
  } catch (e) {
    failures++; console.log('FAIL exception: ' + (e && e.stack || e));
  } finally {
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    await browser.close();
    server.kill();
    console.log(failures ? 'FAIL ' + failures + ' of ' + (passes + failures) : 'ALL PASSED (' + passes + ')');
    process.exit(failures ? 1 : 0);
  }
})();
