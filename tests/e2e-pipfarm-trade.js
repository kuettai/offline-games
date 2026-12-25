// Browser test for Pip Farm Trade (v1.167.0, js/mail.js). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-pipfarm-trade.js [outDir]
// The Trade rows (price, Sent, the daily cap over a reload, waiting gifts), a gift landing in Pip Climb (never opened),
// Bug Path (an old save: kept, + crumbs) and Pip Parade (a worlds save, wv: 3, with stars and gear: kept, + dust; and a
// pre-worlds save: the v1.175.1 move resets its stage stars, the dust and gear still land) with a toast each, claimed once,
// a game with no mail left as it was, the mailbox flag in the farm scene (v1.205.0), 390 and 320 (light only), 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipfarm-trade');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipfarm.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipfarm/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { context, page };
  }
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const ls = (page, k) => page.evaluate((key) => localStorage.getItem(key), k);
  const mail = async (page) => JSON.parse(await ls(page, 'og.mail.v1'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForSelector('#trade .up');
    check(await page.locator('#trade .up').count() === 4, 'Trade: 4 rows (v1.183.0 Pip Swap)');
    check((await page.textContent('#trade')).includes('5 Pips') && (await page.textContent('#trade')).includes('5 crumbs') && (await page.textContent('#trade')).includes('2 dust') && (await page.textContent('#trade')).includes('1 +3 Moves item'), 'Trade: the gifts');
    check(await page.isDisabled('button[data-trade="dice"]') && (await page.textContent('button[data-trade="dice"]')) === '100M', 'a new farm: 100M, off');
    const flag = () => page.evaluate(() => document.getElementById('b-mail-u').getAttribute('href'));
    check(await flag() === '#pf-mail', 'scene (v1.205.0): no trade to buy, the mailbox flag is down');
    // A farm with 3.1B pips (the page saves on its way out, so write it while the page is away).
    // v1.189.0: trades today cost 100M, 500M, 2.5B, 12.5B; no daily quests here (a set for a far day), so the pips are exact.
    // The old page must not save over it on its way out; the reloaded page saves as usual.
    await page.evaluate((k) => { const s = PipFarm.fresh(); s.dq.day = '9999-12-31'; s.dq.list = []; s.pips = 3.1e9; s.field = 4e8; s.life = 4e8; s.lv.dice = 5; s.faces = [1, 2, 3, 4, 5, 6]; localStorage.setItem(k, PipFarm.toSave(s));
      const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, x) { if (key !== k) set.call(this, key, x); }; }, KEY);
    await page.reload();
    await page.waitForSelector('#trade .up');
    check(!(await page.isDisabled('button[data-trade="dice"]')), '3.1B: Pip Climb trade on');
    check(await flag() === '#pf-mail-up', 'scene: a trade can be bought, the mailbox flag is up');
    await page.click('#b-mail'); await page.waitForTimeout(700);
    check(await page.evaluate(() => document.activeElement === document.getElementById('tr-title')), 'scene: Mail jumps to Trade');
    await page.click('button[data-trade="dice"]');
    let fs1 = await saved(page), m1 = await mail(page);
    check(fs1.pips === 3e9 && fs1.field === 4e8 && fs1.tr.done.join() === 'dice', 'paid from the wallet, marked today ' + JSON.stringify(fs1.tr));
    check(m1 && m1.box.dice === 5 && !m1.box.bugpath, 'the mailbox holds 5 Pips ' + JSON.stringify(m1));
    check((await page.textContent('button[data-trade="dice"]')) === 'Sent' && await page.isDisabled('button[data-trade="dice"]'), 'Sent, off');
    check((await page.textContent('#trade [data-tr="dice"]')).includes('Waiting: 5 Pips'), 'says what waits');
    check((await page.textContent('#msg')).includes('Sent 5 Pips to Pip Climb'), 'the message line');
    await page.reload();
    await page.waitForSelector('#trade .up');
    check((await page.textContent('button[data-trade="dice"]')) === 'Sent' && (await saved(page)).pips === 3e9, 'after a reload: still Sent today');
    check((await page.textContent('button[data-trade="bugpath"]')) === '500M' && (await page.textContent('#tr-note')).includes('trade 2 costs 500M'), 'the 2nd trade today costs 500M');
    await page.click('button[data-trade="bugpath"]');
    await page.click('button[data-trade="pipparade"]');
    check(JSON.stringify((await mail(page)).box) === JSON.stringify({ dice: 5, bugpath: 5, pipparade: 2 }), 'three gifts wait');
    check((await saved(page)).pips === 0 && await page.locator('#trade .up.sent').count() === 3, 'three trades paid: 100M + 500M + 2.5B');
    check((await page.textContent('button[data-trade="pipswap"]')) === '12.5B' && await page.isDisabled('button[data-trade="pipswap"]'), 'the 4th costs 12.5B');
    check(await flag() === '#pf-mail', 'scene: none affordable, the flag is down again');
    await page.locator('.trade').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, 'trade-light-390.png') });
    await context.close();
    for (const [W, th] of [[320, 'light'], [390, 'dark'], [320, 'dark']]) {
      const { context: c, page: p } = await newPage(W, { colorScheme: th });
      await p.goto(GAME);
      await p.evaluate(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('og.mail.v1', JSON.stringify({ v: 1, box: { dice: 10 } }));
        const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, x) { if (key !== k) set.call(this, key, x); }; }, [KEY, JSON.stringify(Object.assign(fs1, { pips: 2.5e8 }))]);
      await p.reload(); await p.waitForSelector('#trade .up');
      const wide = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      check(wide, W + ' ' + th + ': no side scroll');
      check(await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', W + ' ' + th + ' phone: the page stays light');
      check((await p.textContent('#trade')).includes('Waiting: 10 Pips. Open Pip Climb to collect.'), W + ' ' + th + ': waiting line');
      await p.locator('.trade').scrollIntoViewIfNeeded();
      await p.screenshot({ path: path.join(OUT, `trade-${th}-${W}.png`) });
      await c.close();
    }

    // ---- the gifts land: one context, the mailbox from above ----
    const { context: g, page: q } = await newPage(390);
    await q.goto(GAME);
    await q.evaluate(() => { localStorage.clear(); const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, x) { if (key !== 'og.pipfarm.v1') set.call(this, key, x); }; localStorage.setItem('og.mail.v1', JSON.stringify({ v: 1, box: { dice: 5, bugpath: 5, pipparade: 2 } }));
      // Bug Path: an old v2 save with crumbs, a tree and a best. Pip Parade: a save with stars and gear.
      localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: { 1: { won: true, wave: 12, lives: 20 } }, crumbs: 40, tree: {}, run: null }));
      // wv: 3 is the worlds save (v1.175.1, PQ.toWorlds); a save with no wv is a pre-worlds save, whose stage stars are reset on purpose.
      localStorage.setItem('og.pipparade.v1', JSON.stringify({ v: 1, wv: 3, run: null, stars: { 0: 3 }, charm: 'light', gear: { own: { pencil: 1 }, on: {}, dust: 3, pity: [1, 2], day: '', won: [], played: [] } }));
    });
    // Pip Climb, never opened.
    check(await ls(q, 'og.dice.meta.v1') === null, 'Pip Climb never opened: no save');
    await q.goto(BASE + 'games/dice/');
    await q.waitForFunction(() => /Pip Farm sent you 5 Pips/.test(document.getElementById('toast').textContent), null, { timeout: 5000 }).catch(() => {});
    check((await q.textContent('#toast')).includes('Pip Farm sent you 5 Pips.'), 'Pip Climb: the toast');
    await q.screenshot({ path: path.join(OUT, 'toast-dice-390.png') });
    let meta = JSON.parse(await ls(q, 'og.dice.meta.v1'));
    check(meta.pips === 5 && meta.earned === 5, 'Pip Climb: 5 Pips in the wallet ' + JSON.stringify([meta.pips, meta.earned]));
    check(JSON.stringify((await mail(q)).box) === JSON.stringify({ bugpath: 5, pipparade: 2 }), 'Pip Climb took only its own mail');
    await q.reload(); await sleep(800);
    meta = JSON.parse(await ls(q, 'og.dice.meta.v1'));
    check(meta.pips === 5 && !(await q.textContent('#toast')).includes('Pip Farm'), 'Pip Climb: claimed once');
    // Bug Path.
    await q.goto(BASE + 'games/bugpath/');
    await q.waitForFunction(() => /Pip Farm sent you 5 crumbs/.test(document.getElementById('home-toast').textContent), null, { timeout: 5000 }).catch(() => {});
    check((await q.textContent('#home-toast')).includes('Pip Farm sent you 5 crumbs'), 'Bug Path: the toast');
    await q.screenshot({ path: path.join(OUT, 'toast-bugpath-390.png') });
    let bp = JSON.parse(await ls(q, 'og.bugpath.v2'));
    check(bp.crumbs >= 45 && bp.best[1] && bp.best[1].won, 'Bug Path: +5 crumbs, the old best kept ' + bp.crumbs);
    const bpC = bp.crumbs;
    check((await q.textContent('body')).includes(String(bpC)), 'Bug Path: Home shows the new crumbs');
    await q.reload(); await sleep(600);
    check(JSON.parse(await ls(q, 'og.bugpath.v2')).crumbs === bpC, 'Bug Path: claimed once');
    check(JSON.stringify((await mail(q)).box) === JSON.stringify({ pipparade: 2 }), 'Bug Path took only its own mail');
    // Pip Parade.
    const pqBefore = JSON.parse(await ls(q, 'og.pipparade.v1'));
    await q.goto(BASE + 'games/pipparade/');
    await q.waitForSelector('#pq-toast');
    check((await q.textContent('#pq-toast')).includes('Pip Farm sent you 2 dust.'), 'Pip Parade: the toast');
    await q.screenshot({ path: path.join(OUT, 'toast-pipparade-390.png') });
    let pq = JSON.parse(await ls(q, 'og.pipparade.v1'));
    check(pq.gear.dust === 5 && pq.gear.own.pencil === 1 && pq.stars[0] === 3 && pqBefore.gear.dust === 3, 'Pip Parade: 3 + 2 dust, gear and stars kept');
    check(await ls(q, 'og.mail.v1') === null, 'all mail taken: the key is gone');
    await q.reload(); await sleep(500);
    check(JSON.parse(await ls(q, 'og.pipparade.v1')).gear.dust === 5 && (await q.textContent('#pq-toast')) === '', 'Pip Parade: claimed once, no toast');
    // A pre-worlds save (no wv) with a gift waiting: the worlds move resets its stage stars (v1.175.1, by design) and the dust still lands.
    await q.evaluate(() => { localStorage.setItem('og.pipparade.v1', JSON.stringify({ v: 1, run: null, stars: { 0: 3 }, charm: 'light', gear: { own: { pencil: 1 }, on: {}, dust: 3, pity: [1, 2], day: '', won: [], played: [] } }));
      localStorage.setItem('og.mail.v1', JSON.stringify({ v: 1, box: { pipparade: 2 } })); });
    await q.reload(); await q.waitForSelector('#pq-toast');
    const pqOld = JSON.parse(await ls(q, 'og.pipparade.v1'));
    check(pqOld.gear.dust === 5 && pqOld.gear.own.pencil === 1 && pqOld.wv === 3 && JSON.stringify(pqOld.stars) === '{}' && await ls(q, 'og.mail.v1') === null,
      'Pip Parade, a pre-worlds save: +2 dust and gear kept through the worlds move ' + JSON.stringify([pqOld.gear.dust, pqOld.wv, pqOld.stars]));
    // A game with no mail: its save is left as it was.
    const bpNow = await ls(q, 'og.bugpath.v2');
    await q.goto(BASE + 'games/bugpath/'); await sleep(800);
    check(await ls(q, 'og.bugpath.v2') === bpNow, 'Bug Path with no mail: save unchanged');
    check(!(await q.textContent('#home-toast')).includes('Pip Farm'), 'Bug Path with no mail: no toast');
    await g.close();
    // Pip Parade dark toast; a bad mailbox reads empty.
    {
      const { context: c, page: p } = await newPage(390, { colorScheme: 'dark' });
      await p.goto(BASE + 'games/pipparade/');
      await p.evaluate(() => { localStorage.setItem('og.mail.v1', JSON.stringify({ v: 1, box: { pipparade: 2 } })); });
      await p.reload(); await p.waitForSelector('#pq-toast');
      check((await p.textContent('#pq-toast')).includes('2 dust'), 'Pip Parade dark: the toast');
      await p.screenshot({ path: path.join(OUT, 'toast-pipparade-dark-390.png') });
      const d0 = JSON.parse(await ls(p, 'og.pipparade.v1')).gear.dust;
      await p.evaluate(() => localStorage.setItem('og.mail.v1', '{"v":1,"box":{"pipparade":"lots"}}'));
      await p.reload(); await sleep(400);
      check(JSON.parse(await ls(p, 'og.pipparade.v1')).gear.dust === d0, 'a bad mailbox gives nothing');
      await c.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-pipfarm-trade: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
