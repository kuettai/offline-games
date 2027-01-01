// Browser test for Linked games Phase 5.0 (v1.229.0). At 390 and 320, light:
// a fresh save sees the locks (Chinese Chess Looks rows; Pip Rails Solo: only Malaysia Day), Host only opens every world
// Day and Night, a saved Modern look with no win falls back with a line; an old save with progress gets its unlocks
// (Stats sums and quests): the Collection shows Ready, Claim, then Dry Plain picked in Chinese Chess; Pennies buy Marble;
// the Home festival strip and a pin; switch off hides the strip and keeps owned looks. Also Chess, Gomoku, Animal
// Chess and Mancala rows. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-link5.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { lkClick, lkWait, lkOpen } = require('./e2e-looks-util');   // skins L1: look rows live in the Looks sheet

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link5');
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
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(400); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f, fullPage: true }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      await context.addInitScript((() => { for (const g of ['piprails', 'piphatchery', 'animalchess', 'gin', 'pipdefenders', 'hidden']) try { localStorage.setItem('og.' + g + '.learn.v1', '1'); } catch (e) { /* about:blank */ } }));   // v1.282.0: Learn to play offers marked seen (each game has its own learn test)
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const xq = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.settings') || '{}'));
      const cls = (sel) => page.getAttribute(sel, 'class');

      // 1. Fresh save, Chinese Chess: Modern saved with no win falls back to Traditional with a line; locks in the rows
      await go(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.xiangqi.settings', JSON.stringify({ look: 'modern', ftf: false, mode: 'two' })); });
      await go(BASE + 'games/xiangqi/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x');
      check(!(await cls('#xq')).includes('modern') && !(await cls('#xq')).includes('bd-meadow'), tag + ': fresh: Modern and Meadow fall back');
      check((await page.textContent('.lk-say')).includes('Modern pieces: win 1 game vs the computer to keep it.'), tag + ': the line says how to keep it');
      check(await page.locator('#look .lk-b.lock').count() === 6 && await page.locator('#look .lk-b:not(.lock)').count() === 2, tag + ': 6 locked, 2 defaults');   // v1.239.0 + Lantern River
      await lkClick(page, '#look [data-id="xiangqi.board.dryplain"]');
      check((await page.textContent('.lk-say')).includes('Dry Plain: Win 3 games vs Medium or Hard. 0 of 3.'), tag + ': a locked tap says its task');
      check((await xq()).board !== 'dryplain' && !(await cls('#xq')).includes('bd-dryplain'), tag + ': a locked look is not picked');
      check(await wide(), tag + ': Chinese Chess no sideways scroll');
      await shot(page, 'after-xiangqi-fresh-' + W, '#look');

      // 2. Fresh save, Pip Rails Solo: Malaysia Day only; Host only: every world, Day and Night
      await go(BASE + 'games/piprails/');
      const railsNew = async (role) => {
        if (await page.isVisible('#v-home')) await page.click('#b-new'); else { await page.click('#b-menu'); await page.click('#m-new'); }
        if (await page.isVisible('#ask.show')) await page.click('#ask-yes');
        await page.waitForSelector('#st-role:not([hidden])');
        await page.click('#car-role + .car-dots [data-dot="' + ['player', 'hostplay', 'solo', 'host'].indexOf(role) + '"]');
        await page.click('#b-role');
        await page.waitForSelector('#st-map:not([hidden])');
      };
      const mapDot = (i) => page.click('#car-map + .car-dots [data-dot="' + i + '"], #car-map ~ .car-dots [data-dot="' + i + '"]');
      await railsNew('solo');
      await mapDot(0);
      check(!(await page.isDisabled('#b-map')), tag + ': Solo: Malaysia Day open');
      await page.click('#side-pick [data-side="B"]');
      check(await page.isDisabled('#b-map') && (await page.textContent('#map-lock')).includes('2 solo quests on Malaysia, 0 of 2'), tag + ': Solo: Malaysia Night locked with its task');
      await page.click('#side-pick [data-side="A"]');
      for (let i = 1; i < 5; i++) { await mapDot(i); check(await page.isDisabled('#b-map'), tag + ': Solo: world ' + i + ' locked'); }
      check((await page.textContent('#map-lock')).includes('10 solo quests in all, 0 of 10'), tag + ': Vale says 10 quests');
      await mapDot(5);   // Kite Coast (v1.238.0)
      check(await page.isDisabled('#b-map') && (await page.textContent('#map-lock')).includes('16 solo quests in all, 0 of 16'), tag + ': Solo: Kite Coast locked, 16 quests');
      check(await page.locator('#maps .wban.locked').count() === 5, tag + ': 5 world cards greyed (Kite Coast since v1.238.0)');
      await shot(page, 'after-rails-locked-' + W);
      await page.click('#b-map-back');
      await page.click('#car-role + .car-dots [data-dot="3"]'); await page.click('#b-role');
      await page.waitForSelector('#st-map:not([hidden])');
      let allOpen = true;
      for (let i = 0; i < 5; i++) for (const sd of ['A', 'B']) { await mapDot(i); await page.click('#side-pick [data-side="' + sd + '"]'); if (await page.isDisabled('#b-map')) allOpen = false; }
      check(allOpen && await page.locator('#maps .wban.locked').count() === 0, tag + ': Host only: every world, Day and Night, open');
      await page.click('#side-pick [data-side="B"]'); await mapDot(4); await page.click('#b-map');
      await page.waitForSelector('#st-pen:not([hidden])');
      check(true, tag + ': Host only picks Hollowmere Vale Night');
      await page.click('#b-pen-back'); await page.click('#b-map-back');
      await page.click('#car-role + .car-dots [data-dot="0"]'); await page.click('#b-role');
      await page.waitForSelector('#st-map:not([hidden])');
      await mapDot(3);
      check(!(await page.isDisabled('#b-map')), tag + ': Player: a locked world still plays');

      // 3. Old save with progress: Stats sums, 12 quests. Back pay; Collection Ready; Claim Dry Plain; use it in the game
      await page.evaluate(() => {
        localStorage.clear(); localStorage.setItem('og.theme.v1', 'light');
        localStorage.setItem('og.stats.v1', JSON.stringify({ v: 1, games: { xiangqi: { played: 4, won: 4, sums: { medium: 3, easy: 1 } }, chess: { played: 1, won: 1, sums: { medium: 1 } } } }));
        localStorage.setItem('og.piprails.quests.v1', JSON.stringify({ my: { a: 1, b: 1, c: 1 }, wilds: { a: 1, b: 1 }, shores: { a: 1, b: 1, c: 1, d: 1 }, realms: { a: 1, b: 1 }, vale: { a: 1 } }));
        localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, coins: 30, life: 30 }));
      });
      await go(BASE);
      check(!!(await link()).cf['two.medium'] && (await link()).bp === 1, tag + ': back pay: a Medium win counts once');
      check(await page.isVisible('#fw') && (await page.textContent('#fw-n')).includes('Week'), tag + ': Home festival strip: ' + await page.textContent('#fw-n'));
      check(await wide(), tag + ': Home no sideways scroll');
      await shot(page, 'after-home-fest-' + W, '#fw');
      await go(BASE + 'passport/#collection');
      check(await page.isVisible('#cl') && !(await page.isVisible('#pp-tabs')), tag + ': Collection tab shows, Stamps parts hide');
      const dot = +(await page.textContent('#pp-tab-dot'));
      check(dot >= 10, tag + ': ' + dot + ' to claim');
      check(await page.locator('#cl-list .cl-tile.ready[data-id="xiangqi.board.dryplain"]').count() === 1, tag + ': Dry Plain Ready');
      check(await page.locator('#cl-list .cl-tile.lock[data-id="piprails.map.valeb"]').count() === 1, tag + ': Vale Night still locked (1 of 2)');
      check(await page.locator('#cl-list .cl-tile.ready[data-id="piprails.map.vale"]').count() === 1, tag + ': Vale Day Ready (10 quests)');
      check(await wide(), tag + ': Collection no sideways scroll');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot(page, 'after-collection-' + W);
      await page.click('#cl-list [data-id="xiangqi.board.dryplain"]');
      check(await page.isVisible('#cl-sheet'), tag + ': item sheet opens');
      await shot(page, 'after-sheet-ready-' + W, '#cl-sheet .in');
      await page.click('#cl-sheet [data-act="claim"]');
      check(!!(await link()).own['xiangqi.board.dryplain'] && (await page.textContent('#cl-say')).includes('Claimed'), tag + ': claimed');
      await page.click('#cl-sheet [data-act="x"]');
      check(await page.locator('#cl-list .cl-tile.own[data-id="xiangqi.board.dryplain"]').count() === 1, tag + ': tile reads Owned');
      // Pennies: Marble (20), Pin Lantern
      await page.click('#cl-list [data-id="chess.board.marble"]');
      await page.click('#cl-sheet [data-act="buy"]');
      check(!!(await link()).own['chess.board.marble'] && (await link()).coins === 10, tag + ': Marble bought, -20');
      await page.click('#cl-sheet [data-act="x"]');
      await page.click('#cl-list [data-id="xiangqi.pieces.lantern"]');
      await page.click('#cl-sheet [data-act="pin"]');
      check((await link()).pin === 'xiangqi.pieces.lantern', tag + ': pinned');
      await shot(page, 'after-sheet-locked-' + W, '#cl-sheet .in');
      await page.click('#cl-sheet [data-act="x"]');
      await page.click('#cl-filt [data-f="festival"]');
      check(await page.locator('#cl-list .cl-tile[data-id^="fest.sticker."]').count() === 8, tag + ': 8 week stickers');   // v1.239.0 the festival filter also lists seasonal festivals
      await page.click('#pp-tab-s');
      check(await page.isVisible('#pp-tabs') && !(await page.isVisible('#cl')), tag + ': back to Stamps');
      await go(BASE);
      check(await page.isVisible('#fw-pin') && (await page.textContent('#fw-pin')).includes('Lantern'), tag + ': Home pin line');
      // In the game: pick Dry Plain and Modern
      await go(BASE + 'games/xiangqi/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x');
      await lkClick(page, '#look [data-id="xiangqi.board.dryplain"]');
      await lkClick(page, '#look [data-id="xiangqi.pieces.modern"]');
      const s3 = await xq();
      check(s3.board === 'dryplain' && s3.look === 'modern' && (await cls('#xq')).includes('bd-dryplain') && (await cls('#xq')).includes('modern'), tag + ': Dry Plain and Modern picked and saved');
      check(await page.locator('#xq .lines .dry .dp-tn').count() === 4, tag + ': Dry Plain tents drawn');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot(page, 'after-xiangqi-dryplain-' + W);
      // Pip Rails Solo: the ladder is open
      await go(BASE + 'games/piprails/');
      await railsNew('solo');
      await mapDot(2);
      check(!(await page.isDisabled('#b-map')), tag + ': old save: Shores open');
      await mapDot(4);
      check((await page.textContent('#b-map')).includes('Claim and choose') || !(await page.isDisabled('#b-map')), tag + ': old save: Vale open');

      // 4. The other games' rows
      for (const [g, id, klass, main] of [['chess', 'chess.board.marble', 'bd-marble', '#ch'], ['gomoku', 'gomoku.board.bamboo', null, '#gm'], ['animalchess', 'animalchess.pieces.paper', null, '#ac'], ['mancala', 'mancala.board.stone', null, '#sow']]) {
        await go(BASE + 'games/' + g + '/');
        if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
        check(await page.locator('#looks .lk-b').count() >= 2, tag + ' ' + g + ': Looks row');
        await lkClick(page, '#looks [data-id="' + id + '"]');
        if (klass) check((await cls(main)).includes(klass), tag + ' ' + g + ': owned look picked');
        else check(await page.locator('#looks [data-id="' + id + '"][aria-pressed="true"]').count() === 0, tag + ' ' + g + ': locked look not picked');
        check(await wide(), tag + ' ' + g + ': no sideways scroll');
      }

      // 5. Switch off: the strip hides; owned looks stay
      await page.evaluate(() => OGLink.setOn(localStorage, false));
      await go(BASE);
      check(!(await page.isVisible('#fw')) && !(await page.isVisible('#fw-pin')), tag + ': off: no festival strip');
      await go(BASE + 'games/xiangqi/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x');
      check((await cls('#xq')).includes('bd-dryplain'), tag + ': off: Dry Plain stays');
      await go(BASE + 'passport/#collection');
      check((await page.textContent('#cl-fest')).includes('Linked games is off'), tag + ': off: Collection says so');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link5: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
