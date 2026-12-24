// Browser test for Pip Swap items (v1.184.0, offline-apps-design/pipswap-items). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-items.js [outDir]
// At 390 x 844, 320 x 568 and 844 x 390: Pip Farm's Pip Swap trade row -> the mailbox -> Pip Swap takes it on open
// (toast, bag, mailbox emptied) -> the level card's Bag line -> the item button in a level (+3 moves, the count, the stars
// under the moves do not go up, an empty bag says where to get more) -> Out of moves with +3 Moves in the bag (Use it:
// the level goes on, the loss is not counted; leave with Map: it is) -> the Daily has no items. No side scroll, the
// board fits, 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-items');
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SWAP = ORIGIN + SUB + 'games/pipswap/', FARM = ORIGIN + SUB + 'games/pipfarm/';
const KEY = 'og.pipswap.v1', FKEY = 'og.pipfarm.v1', MAIL = 'og.mail.v1';
const E = require('../games/pipswap/pipswap.js');

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// A level 1 game with 1 move left and a goal it cannot meet: the next swap runs out of moves.
function lastMove() { const g = E.start(E.level(1), 7); g.moves = 1; g.used = g.moves; g.goals = [{ t: 'score', k: -1, n: 1e9, got: 0 }]; return g; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  try {
    for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
      const tag = `${W}x${H}`;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
      cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
      const page = await cx.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const ls = (k) => page.evaluate((key) => localStorage.getItem(key), k);
      const sv = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.save())));
      const S = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
      const idle = () => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: 8000 });
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const fits = () => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5 && b.left >= 0; });
      const center = (i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
      const swap = async () => { const h = await page.evaluate(() => window.PipSwap.botPick(window.__pipswap.state())); const a = await center(h[0]), b = await center(h[1]);
        await page.touchscreen.tap(a[0], a[1]); await sleep(40); await page.touchscreen.tap(b[0], b[1]); await idle(); };
      // write a save while the page is away (it saves on its way out), then reload
      const put = async (pairs, url) => {
        await page.evaluate((pp) => { pp.forEach(([k, v]) => localStorage.setItem(k, v)); const keys = pp.map((p) => p[0]);
          const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, x) { if (keys.indexOf(key) < 0) set.call(this, key, x); }; }, pairs);
        await go(url);
      };

      // ---- 1 Pip Farm: the Pip Swap row, trade, the mailbox ----
      await go(FARM);
      await page.evaluate(() => localStorage.clear());
      await put([[FKEY, await page.evaluate(() => { const s = PipFarm.fresh(); s.pips = 3.5e8; s.field = 4e8; s.life = 4e8; return PipFarm.toSave(s); })]], FARM);
      await page.waitForSelector('#trade .up');
      const row = await page.textContent('#trade [data-tr="pipswap"]');
      check(row.includes('Pip Swap') && row.includes('1 +3 Moves item') && (await page.textContent('button[data-trade="pipswap"]')) === '100M', tag + ': Pip Farm has a Pip Swap row, 100M');
      await page.click('button[data-trade="pipswap"]');
      check(JSON.parse(await ls(MAIL)).box.pipswap === 1, tag + ': the mailbox holds one +3 Moves');
      check((await page.textContent('#trade [data-tr="pipswap"]')).includes('Waiting: 1 +3 Moves item. Open Pip Swap to collect.'), tag + ': the row says what waits');
      check(await page.isDisabled('button[data-trade="pipswap"]'), tag + ': Sent for today');
      check(await wide(), tag + ': Pip Farm no side scroll');
      await page.locator('[data-tr="pipswap"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(OUT, `farm-trade-${tag}.png`) });

      // ---- 2 Pip Swap takes it on open ----
      await go(SWAP + '?seed=7');
      await page.waitForFunction(() => window.__pipswap);
      await page.waitForFunction(() => document.getElementById('toast').textContent.length > 0, null, { timeout: 3000 }).catch(() => {});
      check((await page.textContent('#toast')).includes('Pip Farm sent 1'), tag + ': a toast says Pip Farm sent it');
      check((await sv()).items.moves3 === 1 && JSON.parse(await ls(KEY)).items.moves3 === 1, tag + ': in the bag and saved');
      check(await ls(MAIL) === null, tag + ': the mailbox is empty');
      await page.reload(); await page.waitForFunction(() => window.__pipswap); await sleep(400);
      check((await sv()).items.moves3 === 1, tag + ': claimed once (a reload adds nothing)');

      // ---- 3 the level card ----
      await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]');
      check((await page.textContent('#lc-bag')).includes('Bag: +3 Moves \u00d71'), tag + ': the level card shows the bag');
      check(await wide(), tag + ': map no side scroll');
      await page.screenshot({ path: path.join(OUT, `card-${tag}.png`) });

      // ---- 4 use it in the level ----
      await page.click('#lc-go'); await page.waitForSelector('#v-play:not([hidden])');
      const ib = '#items [data-item="moves3"]';
      check(await page.isVisible(ib) && (await page.textContent(ib + ' .n')) === '1', tag + ': the item button by the goals, 1');
      check(await fits() && await wide(), tag + ': the board still fits');
      const m0 = (await S()).moves, st0 = await page.innerHTML('#mst');
      await page.click(ib);
      const s1 = await S();
      check(s1.moves === m0 + 3 && s1.bought === 3 && +(await page.textContent('#moves')) === m0 + 3, tag + ': +3 moves (' + m0 + ' -> ' + s1.moves + ')');
      check((await sv()).items.moves3 === undefined && JSON.parse(await ls(KEY)).cur.bought === 3, tag + ': one from the bag, the game saved with it');
      check(await page.innerHTML('#mst') === st0, tag + ': the stars under the moves do not go up');
      check((await page.textContent('#say')).includes('Stars still count from the level'), tag + ': the line says the stars rule');
      check(await page.evaluate((s) => document.querySelector(s).classList.contains('none'), ib), tag + ': empty: faded');
      await page.screenshot({ path: path.join(OUT, `play-used-${tag}.png`) });
      await page.click(ib);
      check((await page.textContent('#say')).includes('Get more in Pip Farm'), tag + ': empty bag says where to get more');
      check((await S()).moves === m0 + 3, tag + ': nothing more added');

      // ---- 5 Out of moves with +3 Moves in the bag ----
      const base = JSON.parse(await ls(KEY));
      base.items = { moves3: 2 }; base.cur = lastMove();
      await put([[KEY, JSON.stringify(base)], ['og.stats.v1', '{}']], SWAP + '?seed=7');
      await page.waitForSelector('#v-play:not([hidden])');
      check((await S()).moves === 1, tag + ': a game with 1 move left');
      await swap();
      await page.waitForSelector('#overlay.show');
      check((await page.textContent('#ov-title')) === 'Out of moves' && await page.isVisible('#ov-use'), tag + ': Out of moves offers the item');
      check((await page.textContent('#ov-use')).includes('Use +3 Moves (2 left)'), tag + ': "Use +3 Moves (2 left)"');
      check(!(await ls('og.stats.v1')).includes('pipswap'), tag + ': the loss is not counted yet');
      await page.screenshot({ path: path.join(OUT, `out-${tag}.png`) });
      await page.click('#ov-use');
      const s2 = await S();
      check(!(await page.isVisible('#overlay.show')) && s2.over === null && s2.moves === 3 && s2.bought === 3, tag + ': the level goes on with 3 moves');
      check((await sv()).items.moves3 === 1 && JSON.parse(await ls(KEY)).cur.moves === 3, tag + ': 1 left in the bag, saved');
      await swap(); await swap(); await swap();
      await page.waitForSelector('#overlay.show');
      check((await page.textContent('#ov-use')).includes('(1 left)'), tag + ': out again, 1 left');
      await page.click('#ov-map');
      const stats = await ls('og.stats.v1');
      check(stats.includes('pipswap'), tag + ': leaving with Map counts the loss');
      check((await sv()).items.moves3 === 1, tag + ': the item not used is kept');
      // none left: the panel says where to get more
      const b2 = JSON.parse(await ls(KEY)); b2.items = {}; b2.cur = lastMove();
      await put([[KEY, JSON.stringify(b2)]], SWAP + '?seed=7');
      await page.waitForSelector('#v-play:not([hidden])');
      check(await page.evaluate(() => document.querySelector('#items .itm.none') !== null), tag + ': empty bag: the button stays, faded');
      await swap(); await page.waitForSelector('#overlay.show');
      check(!(await page.isVisible('#ov-use')) && (await page.textContent('#ov-sm')).includes('Get +3 Moves in Pip Farm'), tag + ': no item: the panel says where to get one');
      await page.screenshot({ path: path.join(OUT, `out-none-${tag}.png`) });
      await page.click('#ov-map');

      // ---- 6 the Daily has none ----
      await page.waitForSelector('#v-map:not([hidden])');
      if (await page.isVisible('#wback')) await page.click('#wback');
      await page.click('#daily'); await page.waitForSelector('#v-play:not([hidden])');
      check((await S()).id === 'daily' && await page.evaluate(() => document.getElementById('items').children.length === 0), tag + ': the Daily has no items');
      await cx.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e)); failures++;
  } finally {
    await browser.close(); server.kill();
  }
  console.log(`e2e-pipswap-items: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
