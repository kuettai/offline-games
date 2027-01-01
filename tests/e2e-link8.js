// Browser test for Linked games Phase 8 (v1.239.0, offline-apps-design/linked-games/phase8/NOTES.md), seasonal
// festivals. At 390 and 320, light, with the clock faked per context: a fresh save on 3 Mar 2027 shows the Kite Week
// banner and top-bar drawing on Home; 28 Dec 2026 shows neither; the Collection's Seasonal festivals block lists 4
// festivals; out of season the Snowballs sell for 50 (double) and in season the Kite back has no Buy; 5 wins in 3 groups
// finish Kite Week (its 3 pieces owned, the banner says done); one piece of each festival makes the Festival Book done;
// Linked games off hides the banner (the festival dress drawing stays, skins step 11) and stops the shop; the 4 looks put their class on 4 games. No sideways scroll,
// 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-link8.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link8');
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
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 120, life: 120 }, x || {}));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(250); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  // One context a (width, day): the clock is faked to that local day, 10:00.
  async function open(W, day) {
    const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
    await context.addInitScript((d) => {
      const a = d.split('-'), T = new Date(+a[0], +a[1] - 1, +a[2], 10).getTime(), R = Date, off = T - R.now();
      class F extends R { constructor(...x) { if (!x.length) super(R.now() + off); else super(...x); } static now() { return R.now() + off; } }
      globalThis.Date = F;
    }, day);
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(W + ' ' + day + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(W + ' ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
    const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
    const put = (o) => page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o);
    const noScroll = async (tag) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tag + ': no sideways scroll');
    return { context, page, go, get, put, noScroll };
  }

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      // ---- In season: 3 Mar 2027 (Kite Week)
      let c = await open(W, '2027-03-03');
      await c.go(BASE);
      await c.put({});
      await c.go(BASE);
      await sleep(300);
      check(await c.page.isVisible('#fsn'), tag + ' fresh save: Home shows the Kite Week banner');
      check(/Kite Week/.test(await c.page.textContent('#fsn-n')), tag + ' banner names Kite Week');
      check(/0 of 5/.test(await c.page.textContent('#fsn-s')) && /5 days left/.test(await c.page.textContent('#fsn-s')), tag + ' banner: 0 of 5, 5 days left');
      check(await c.page.isVisible('#fsd') && (await c.page.$$('#fsd svg g')).length >= 2, tag + ' top-bar drawing');
      check(await c.page.$$eval('#fsn-g i', (a) => a.length) === 4, tag + ' banner shows 4 pieces');   // v1.261.0 + the Pip Parade Kite String
      await c.noScroll(tag + ' Home in season');
      await shot(c.page, 'home-kite-' + W);
      // 5 wins in 3 groups (Stats records through OGLink)
      await c.page.evaluate(() => { ['sudoku', 'futoshiki', 'word', 'klondike', 'chess'].forEach((g) => window.OGLink.note(localStorage, g, { result: 'win' })); });
      const s1 = await c.get('og.link.v1');
      check(s1 && s1.fy && s1.fy.kite === 2027, tag + ' 5 wins in 3 groups finish Kite Week');
      check(s1 && ['season.fest.kite', 'cards.back.kite', 'avatar.hat.kite'].every((id) => s1.own[id]), tag + ' sticker, Kite back and Kite cap are owned');
      await c.go(BASE); await sleep(300);
      check(/Done this year/.test(await c.page.textContent('#fsn-s')), tag + ' banner says done');
      await shot(c.page, 'home-kite-done-' + W, '#fsn');
      // Collection: festival block, in-season sheet has no Buy
      await c.put({ 'og.link.v1': LINK() });
      await c.go(BASE + 'passport/#collection'); await sleep(400);
      await c.page.click('[data-f="festival"]'); await sleep(200);
      check(await c.page.$$eval('.cf-row', (a) => a.length) === 5, tag + ' Collection lists 5 festivals (v1.240.0 Chinese New Year)');
      check(/On now/.test(await c.page.textContent('.cf-row[data-fest="kite"] .cf-st')), tag + ' Kite Week row says On now');
      await c.noScroll(tag + ' Collection');
      await shot(c.page, 'collection-fest-' + W, '.cf');
      await c.page.click('.cf-row[data-fest="kite"] [data-id="cards.back.kite"]'); await sleep(200);
      check(!(await c.page.$('#cl-sheet [data-act="buy"]')), tag + ' in season: the Kite back has no Buy');
      check(/is on now/.test(await c.page.textContent('#cl-sheet')), tag + ' in season: the sheet says it is on now');
      await shot(c.page, 'sheet-kite-' + W, '#cl-sheet .in');
      await c.page.click('#cl-sheet [data-act="x"]'); await sleep(150);
      // out of season piece: Snowballs at double price
      await c.page.click('.cf-row[data-fest="snow"] [data-id="gomoku.stones.snow"]'); await sleep(200);
      check(/Buy for 50/.test(await c.page.textContent('#cl-sheet')), tag + ' out of season: Snowballs Buy for 50');
      check(/comes back on 15 Dec 2027/.test(await c.page.textContent('#cl-sheet')), tag + ' sheet says when Snow Week comes back');
      await shot(c.page, 'sheet-snow-' + W, '#cl-sheet .in');
      await c.page.click('#cl-sheet [data-act="buy"]'); await sleep(200);
      const s2 = await c.get('og.link.v1');
      check(s2.coins === 70 && s2.own['gomoku.stones.snow'], tag + ' bought for 50 Pennies');
      await c.page.click('#cl-sheet [data-act="x"]'); await sleep(150);
      // Festival Book: one piece of each festival
      await c.put({ 'og.link.v1': LINK({ own: { 'season.fest.kite': '2027-03-02', 'tiptoe.hazard.rain': '2026-12-20', 'avatar.badge.lantern': '2026-12-20', 'gomoku.stones.snow': '2026-12-20' } }) });
      await c.go(BASE + 'passport/#collection'); await sleep(400);
      await c.page.click('[data-f="sets"]'); await sleep(200);
      const setsTxt = await c.page.textContent('#cl-list');
      check(/Festival Book/.test(setsTxt) && /Festival Friend\u201d is yours/.test(setsTxt), tag + ' Festival Book done gives Festival Friend');
      check(/Week Keeper/.test(setsTxt), tag + ' week stickers set is Week Keeper');
      await shot(c.page, 'sets-' + W, '.cl-sets');
      // Linked games off
      await c.put({ 'og.link.v1': LINK({ on: 0 }) });
      await c.go(BASE); await sleep(300);
      // Skins step 11: the festival dress (drawing, string) shows on its own; the banner (the task) needs Linked games.
      check(!(await c.page.isVisible('#fsn')) && await c.page.isVisible('#fsd'), tag + ' Linked games off: no banner, the festival dress drawing stays');
      await c.page.evaluate(() => { window.OGLink.note(localStorage, 'sudoku', { result: 'win' }); });
      check(await c.page.evaluate(() => window.OGLink.read(localStorage).fz.n) === 0, tag + ' Linked games off: a win does not count');
      await c.context.close();

      // ---- Out of season: 28 Dec 2026
      c = await open(W, '2026-12-28');
      await c.go(BASE); await c.put({ 'og.link.v1': LINK() }); await c.go(BASE); await sleep(300);
      check(!(await c.page.isVisible('#fsn')) && !(await c.page.isVisible('#fsd')), tag + ' out of season: no banner, no drawing');
      // clock behind the latest day seen, in Kite Week: no banner
      await c.context.close();
      c = await open(W, '2027-03-03');
      await c.go(BASE); await c.put({ 'og.link.v1': LINK({ hi: '2027-03-06', day: '2027-03-06' }) }); await c.go(BASE); await sleep(300);
      check(!(await c.page.isVisible('#fsn')), tag + ' clock behind the latest day seen: no banner');
      // ---- The 4 looks in their games
      const owned = { own: { 'cards.back.kite': '2026-12-20', 'tiptoe.hazard.rain': '2026-12-20', 'xiangqi.board.lantern': '2026-12-20', 'gomoku.stones.snow': '2026-12-20' } };
      const looks = [
        ['klondike', 'og.cards.looks.v1', { back: 'kite' }, () => document.documentElement.classList.contains('lk-back-kite')],
        ['tiptoe', 'og.tiptoe.looks.v1', { hazard: 'rain' }, () => document.documentElement.classList.contains('lk-hazard-rain')],
        ['xiangqi', 'og.xiangqi.settings', { board: 'lantern' }, () => !!document.querySelector('.xq.bd-lantern .lines .lant')],
        ['gomoku', 'og.gomoku.settings', { stones: 'snow' }, () => !!document.querySelector('.gm.st-snow')]
      ];
      for (const [g, key, val, test] of looks) {
        const o = { 'og.link.v1': LINK(owned) }; o[key] = JSON.stringify(val);
        await c.put(o); await c.go(BASE + 'games/' + g + '/'); await sleep(500);
        check(await c.page.evaluate(test), tag + ' ' + g + ': the festival look is on');
        await c.noScroll(tag + ' ' + g);
        await shot(c.page, 'look-' + g + '-' + W);
      }
      // a locked festival look falls back
      await c.put({ 'og.link.v1': LINK(), 'og.gomoku.settings': JSON.stringify({ stones: 'snow' }) });
      await c.go(BASE + 'games/gomoku/'); await sleep(400);
      check(!(await c.page.$('.gm.st-snow')), tag + ' a locked festival look is not used');
      await c.context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }

  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log('e2e-link8: ' + passes + ' pass, ' + failures + ' fail, ' + outside.length + ' outside requests');
  process.exit(failures ? 1 : 0);
})();
