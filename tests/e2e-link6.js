// Browser test for Linked games Phase 6 (v1.232.0, offline-apps-design/linked-games/phase6/NOTES.md). At 390 and 320, light:
// Klondike's Back row (a locked back says its task, 5 wins make Star Ready, a tap claims and wears it, it is saved in
// og.cards.looks.v1 and stays after a reload); the shared back on Spider, Golf, Crazy Eights, Gin Rummy and Pip Flip;
// Try it once today with a back (shows, not saved, ends when a game is recorded); Word Wood tiles, Minesweeper Acorns and
// Sudoku Graph paper; the Collection's Card games block and Frames; wearing KL Sentral and seeing it on the Passport cover,
// Pip Town and the Home town card; and in dark, Klondike's back in its dark colours. No sideways scroll, 0 outside
// requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-link6.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { lkClick, lkWait, lkOpen } = require('./e2e-looks-util');   // skins L1: look rows live in the Looks sheet

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link6');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dayAt = (n) => { const d = new Date(Date.now() + n * 864e5), z = (k) => (k < 10 ? '0' : '') + k; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60, stamps: { klondike: dayAt(-2) } }, x || {}));
const STATS = (won) => { const g = {}; Object.keys(won).forEach((k) => { g[k] = { played: won[k], won: won[k], streak: 0, bestStreak: 0, lastDay: null, best: {}, sums: {}, dist: {} }; }); return JSON.stringify({ v: 1, games: g }); };
const hex = (h) => 'rgb(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
const STAR = hex('#2c4a7c'), STAR_DARK = hex('#1f3558');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(300); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const cls = () => page.evaluate(() => document.documentElement.className);
      const bg = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).backgroundColor : ''; }, sel);
      const seed = (o, theme) => page.evaluate(([o, theme]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', theme || 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, [o, theme]);
      await go(BASE);

      // 1. Klondike, fresh: the Back row, Star locked with its task
      await seed({ 'og.link.v1': LINK() });
      await go(BASE + 'games/klondike/');
      await lkWait(page, '.lk-page .lk-b[data-id="cards.back.star"]');
      check(await page.locator('.lk-page .lk-b').count() === 11, tag + ': Klondike: a Back row of 11');   // v1.239.0 + Kite, v1.240.0 + Mandarin
      check(await page.locator('.lk-page .lk-b.lock[data-id="cards.back.star"]').count() === 1, tag + ': Star locked on a fresh save');
      await lkClick(page, '.lk-page .lk-b[data-id="cards.back.star"]');
      check(/Win 5 Klondike deals\. 0 of 5/.test(await page.textContent('.lk-say')), tag + ': tap a locked back: its task and count');
      check(await page.locator('.lk-say .lk-try').count() === 1, tag + ': Try it once today is offered');
      check(await cls() === '', tag + ': Classic back: no class on <html>');

      // 2. Try it once today: Leaf shows for this game, is not saved, ends when the game is recorded
      await lkClick(page, '.lk-page .lk-b[data-id="cards.back.leaf"]');
      await lkClick(page, '.lk-say .lk-try');
      check(/lk-back-leaf/.test(await cls()) && await get('og.cards.looks.v1') === null, tag + ': try: Leaf on, nothing saved');
      check((await link()).tried.id === 'cards.back.leaf', tag + ': try marked for today');
      await page.evaluate(() => { Stats.record('klondike', { result: 'loss' }); });
      await sleep(200);
      check(await cls() === '' && /Your try of Leaf is over/.test(await page.textContent('.lk-say')), tag + ': a recorded game ends the try');
      check(await wide(), tag + ': Klondike no sideways scroll');

      // 3. 5 Klondike wins: Star Ready; tap claims and wears it; saved and kept after a reload
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ klondike: 5 }) });
      await go(BASE + 'games/klondike/');
      await lkWait(page, '.lk-page .lk-b.ready[data-id="cards.back.star"]');
      check(true, tag + ': 5 wins: Star is Ready');
      await lkClick(page, '.lk-page .lk-b[data-id="cards.back.star"]');
      check(/lk-back-star/.test(await cls()) && (await get('og.cards.looks.v1')).back === 'star', tag + ': tap: Star worn and saved');
      check(!!(await link()).own['cards.back.star'], tag + ': and claimed');
      check(await bg('.pc.back') === STAR, tag + ': Klondike face-down cards are Star blue');
      await shot(page, 'after-klondike-star-' + W, '.klondike');
      await page.reload();
      await lkWait(page, '.lk-page .lk-b[aria-pressed="true"][data-id="cards.back.star"]');
      check(/lk-back-star/.test(await cls()), tag + ': kept after a reload');

      // 4. The same back on the other card games
      for (const [g, sel] of [['spider', '.stock .bk'], ['golf', '.stock .back'], ['eights', '.fan i'], ['gin', '.gc.back'], ['pipflip', '#deck .pc.back']]) {
        await go(BASE + 'games/' + g + '/');
        await lkWait(page, '.lk-page .lk-b');
        await page.waitForSelector(sel, { state: 'attached' });
        check(/lk-back-star/.test(await cls()) && await bg(sel) === STAR, tag + ': ' + g + ': Star backs (' + sel + ')');
        check(await page.locator('.lk-page .lk-b[aria-pressed="true"][data-id="cards.back.star"]').count() === 1, tag + ': ' + g + ': its row shows Star worn');
        check(await wide(), tag + ': ' + g + ' no sideways scroll');
      }

      // 5. Word, Minesweeper, Sudoku looks
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ word: 10, tiptoe: 5, sudoku: 10 }) });
      for (const [g, id, c] of [['word', 'word.tiles.wood', 'lk-tiles-wood'], ['tiptoe', 'tiptoe.hazard.acorn', 'lk-hazard-acorn'], ['sudoku', 'sudoku.paper.graph', 'lk-paper-graph']]) {
        await go(BASE + 'games/' + g + '/');
        await lkWait(page, '.lk-page .lk-b.ready[data-id="' + id + '"]');
        await lkClick(page, '.lk-page .lk-b[data-id="' + id + '"]');
        check(new RegExp(c).test(await cls()) && (await get('og.' + g + '.looks.v1'))[id.split('.')[1]] === id.split('.')[2], tag + ': ' + g + ': ' + id + ' claimed, worn, saved');
        check(await wide(), tag + ': ' + g + ' no sideways scroll');
      }
      await go(BASE + 'games/word/');
      check((await bg('.tile')) === hex('#f1dcb4'), tag + ': Word blank tiles are wood');
      await shot(page, 'after-word-wood-' + W, 'main');
      await go(BASE + 'games/tiptoe/');
      await page.evaluate(() => { const c = document.querySelector('.tc'); if (c) c.classList.add('f'); });
      check(/acorn|data:image/.test(await page.evaluate(() => getComputedStyle(document.querySelector('.tc.f')).backgroundImage)), tag + ': Minesweeper flag is a leaf');
      await go(BASE + 'games/sudoku/');
      check(/linear-gradient/.test(await page.evaluate(() => getComputedStyle(document.querySelector('.cell:not(.sel):not(.same):not(.rel)')).backgroundImage)), tag + ': Sudoku cells have the graph grid');
      await shot(page, 'after-sudoku-graph-' + W, '#board');

      // 6. The Collection: Card games block, Frames, wear KL Sentral
      const q = {}; for (let i = 0; i < 8; i++) q['q' + i] = 1;
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ klondike: 5, golf: 2 }), 'og.piprails.quests.v1': JSON.stringify({ my: q }) });
      await go(BASE + 'passport/#collection');
      await page.click('#cl-filt [data-f="looks"]');
      check(await page.locator('#cl-list .cl-tile[data-id^="cards.back."]').count() === 11, tag + ': Collection: 11 card back tiles');   // v1.240.0 + Mandarin
      check(/Card games/.test(await page.textContent('#cl-list')), tag + ': under Card games');
      await page.click('#cl-list [data-id="cards.back.leaf"]');
      const sh = await page.textContent('#cl-sheet');
      check(/Win 5 Golf deals/.test(sh) && /2 of 5/.test(sh) && /Pebble Wilds/.test(sh) && /20 Pip Pennies/.test(sh), tag + ': Leaf sheet: Golf 2 of 5, Pip Rails link, 20 Pennies');
      check(await page.locator('#cl-sheet a[href$="games/golf/"]').count() === 1 && await page.locator('#cl-sheet a[href*="games/klondike/?try=cards.back.leaf"], #cl-sheet a[href*="games/golf/?try=cards.back.leaf"]').count() === 1, tag + ': Go: Golf, and a Try link to a card game');
      await shot(page, 'after-sheet-leaf-' + W, '#cl-sheet .in');
      await page.click('#cl-sheet [data-act="x"]');
      await page.click('#cl-filt [data-f="wardrobe"]');
      check(await page.locator('#cl-list .cl-tile[data-id^="passport.frame."]').count() === 5, tag + ': Frames: 5 tiles');
      await page.click('#cl-list [data-id="passport.frame.klsentral"]');
      await page.click('#cl-sheet [data-act="claim"]');
      await page.click('#cl-sheet [data-act="wear"]');
      check((await link()).frame === 'klsentral', tag + ': KL Sentral claimed and worn');
      await page.click('#cl-sheet [data-act="x"]');
      check(/Frame: KL Sentral/.test(await page.textContent('#cl-cover')) && await page.locator('#cl-cover .tw-frame').count() === 1, tag + ': cover: the frame line and the ring');
      await shot(page, 'after-frames-' + W, '#cl');
      await page.click('#cl-list [data-id="passport.frame.globe"]');
      check(await page.locator('#cl-sheet [data-act="wear"]').count() === 0 && /Only from that game|not for sale/.test(await page.textContent('#cl-sheet')), tag + ': a locked frame: no Wear, not for sale');
      await page.click('#cl-sheet [data-act="x"]');
      check(await wide(), tag + ': Collection no sideways scroll');
      await go(BASE + 'town/');
      await page.waitForSelector('#tw-me svg');
      check(await page.locator('#tw-me .tw-frame').count() === 1, tag + ': Pip Town: your Pip in its frame');
      await go(BASE);
      await page.waitForSelector('#twc-pip svg', { state: 'attached' });
      check(await page.locator('#twc-pip .tw-frame').count() === 1, tag + ': Home town card: the frame');
      await context.close();
    }

    // 7. Dark: card games follow the app theme
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push('dark ' + String(e)));
    await page.goto(BASE);
    await page.evaluate(([l, s]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'dark'); localStorage.setItem('og.link.v1', l); localStorage.setItem('og.stats.v1', s); localStorage.setItem('og.cards.looks.v1', '{"back":"star"}'); }, [LINK(), STATS({ klondike: 5 })]);
    await page.goto(BASE + 'games/klondike/');
    await page.waitForSelector('.pc.back');
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark' && await page.evaluate(() => getComputedStyle(document.querySelector('.pc.back')).backgroundColor) === STAR_DARK, 'dark: Klondike Star back in its dark colours');
    if (SHOTS) await page.locator('.klondike').screenshot({ path: path.join(SHOTS, 'after-klondike-dark-390.png') });
    await page.evaluate(() => localStorage.setItem('og.cards.looks.v1', '{"back":"gold"}'));
    await page.reload(); await page.waitForSelector('.pc.back');
    check(await page.evaluate(() => document.documentElement.className) === '', 'a locked back in the save goes back to Classic');
    check(/Gold back: all 7 card backs/.test(await page.textContent('.lk-say')), 'and says how to keep it');
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link6: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
