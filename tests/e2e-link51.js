// Browser test for Linked games Phase 5.1 (v1.230.0). At 390 and 320, light:
// the Collection's Modes filter (3 tiles; Owned once used); Bug Path opens a challenge early at 2 stars (Pennies); Pip
// Parade opens Hard early after the 4 stages before the boss; Pip Swap opens the boss gate early after level 10; Chess
// Try it once today (the look shows, is not saved, ends when the game is recorded; one a day); the Collection sheet's
// Try link; Pip Rails "Played with a friend" on a locked world (Solo); your Pip on Pip Flip, Pip Rails, Chess and
// Mancala; a missed Nonogram daily opens on its day; CalcuDoku shows the late-win toast; a big win in Chess gives a free
// Pip Town stage (toast, Free on the lot, built for 0). No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-link51.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { lkClick, lkWait, lkOpen } = require('./e2e-looks-util');   // skins L1: look rows live in the Looks sheet

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link51');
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
// local day n days from now, as YYYY-MM-DD
const dayAt = (n) => { const d = new Date(Date.now() + n * 864e5), z = (k) => (k < 10 ? '0' : '') + k; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 200, life: 200, wear: { hat: 'avatar.hat.party', coat: 'avatar.coat.rain', badge: '' }, own: { 'avatar.hat.party': dayAt(0), 'avatar.coat.rain': dayAt(0) } }, x || {}));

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
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const seed = (o) => page.evaluate((o) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o);
      await go(BASE);

      // 1. The Collection: Modes filter
      await seed({ 'og.link.v1': LINK() });
      await go(BASE + 'passport/#collection');
      await page.click('#cl-filt [data-f="modes"]');
      check(await page.locator('#cl-list .cl-tile.mode').count() === 3, tag + ': Modes: 3 early mode tiles');
      check((await page.textContent('#cl-list [data-id="pipparade.mode.early"]')).includes('40 Pennies a world'), tag + ': Early Hard says 40 a world');
      await page.click('#cl-list [data-id="bugpath.mode.early"]');
      check((await page.textContent('#cl-sheet')).includes('2 stars on the stage') && await page.locator('#cl-sheet a[href$="games/bugpath/"]').count() === 1, tag + ': mode sheet: when, and Go to Bug Path');
      await shot(page, 'after-modes-sheet-' + W, '#cl-sheet .in');
      await page.click('#cl-sheet [data-act="x"]');
      check(await wide(), tag + ': Collection no sideways scroll');

      // 2. Bug Path: Staple Run (5) at 2 stars: open its challenge early for 30
      await go(BASE + 'games/bugpath/');
      await page.waitForSelector('#board', { state: 'attached' });
      await page.evaluate(() => {
        const best = {}; BugPath.MAP_IDS.forEach((m) => { if (m <= 30) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: m === 5 ? 12 : 20 }; });
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1 }));
      });
      await page.reload(); await page.waitForSelector('.mapb', { state: 'attached' });
      const bpStage = async (m) => {
        await page.evaluate((m) => { if (BugPath.ui.mode === 'pick' && !document.querySelector('.wmap:not([hidden]) .mapb[data-map="' + m + '"]')) BugPathUI.showWorld(BugPath.worldOf(m).id); }, m);
        await page.click('.mapb[data-map="' + m + '"]');
        if (await page.evaluate(() => BugPath.ui.mode) === 'pick' && !(await page.isVisible('#leave'))) { await page.waitForFunction(() => !BugPathHouse.walking); await page.click('.mapb[data-map="' + m + '"]'); }
        if (await page.isVisible('#leave')) await page.click('#leave-go');
      };
      await bpStage(5);
      check(await page.isVisible('#chearly') && (await page.textContent('#chearly')).includes('30') && await page.isDisabled('#chgo'), tag + ': Bug Path: 2 stars: Open it early \u00b7 30, Play is shut');
      await page.evaluate(() => scrollTo(0, 0));
      await shot(page, 'after-bugpath-early-' + W, '.chc');
      await page.click('#chearly');
      check(!(await page.isDisabled('#chgo')) && !(await page.isVisible('#chearly')) && (await link()).early.bugpath.includes(5) && (await link()).coins === 170, tag + ': bought: the challenge is open, -30');
      check(/Open early/.test(await page.textContent('.chc .chw')), tag + ': the card says it opened early');
      check(await wide(), tag + ': Bug Path no sideways scroll');

      // 3. Pip Parade: the Kitchen's 4 stages won, its boss not: Hard early for 40
      await go(BASE + 'games/pipparade/');
      await page.evaluate(() => localStorage.setItem('og.pipparade.v1', JSON.stringify({ v: 1, wv: 3, lc: 2, run: null, charm: 'light', stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 2, 5: 3, 6: 3, 7: 3, 8: 2 },
        heroes: { pip: { xp: 900 }, peg: { xp: 900 }, brew: { xp: 900 }, tuff: { xp: 900 }, nip: { xp: 900 }, zap: { xp: 900 } }, met: ['pip', 'peg', 'brew', 'zap', 'nip', 'tuff'], party: ['pip', 'peg', 'brew'], skills: { pip: 1 }, captain: null })));
      await page.reload();
      await page.click('#worlds [data-w="1"]');
      check(await page.isVisible('#b-hearly') && (await page.textContent('#b-hearly')).includes('40'), tag + ': Pip Parade: Hard early \u00b7 40 on the Kitchen');
      await shot(page, 'after-pipparade-early-' + W, '#w-mode');
      await page.click('#b-hearly');
      check(await page.locator('#w-mode [data-mode]').count() === 2 && (await link()).early.pipparade.includes(1) && (await link()).coins === 130, tag + ': bought: the Normal / Hard switch shows, -40');
      await page.click('#w-mode [data-mode="1"]');
      check(await page.locator('#stages.hard').count() === 1, tag + ': the Hard map opens');
      await page.click('#b-worlds');
      await page.click('#worlds [data-w="0"]');
      check(await page.locator('#w-mode [data-mode]').count() === 2 && !(await page.isVisible('#b-hearly')), tag + ': a world with its boss won: the switch as before');

      // 4. Pip Swap: World 1 levels 1-10 won: the gate opens early for 30
      await go(BASE + 'games/pipswap/');
      const ids10 = await page.evaluate(() => PipSwap.WORLDS[0].ids.slice(0, 10));
      await go(BASE);   // seed from another page: Pip Swap saves its own state when it closes
      await page.evaluate((ids10) => { const best = {}; ids10.forEach((n) => { best[n] = { st: 2, sc: 100 }; }); localStorage.setItem('og.pipswap.v1', JSON.stringify({ v: 2, best, open: {}, days: {}, cur: null, hint: true, tries: 0, items: {}, map: { at: {}, gate: {} } })); }, ids10);
      await go(BASE + 'games/pipswap/');
      await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
      check(/or open it early/.test(await page.getAttribute('#gate', 'aria-label')), tag + ': Pip Swap: the shut gate says it can open early');
      await page.click('#gate');
      check(await page.isVisible('#gc-go') && (await page.textContent('#gc-go')).includes('30'), tag + ': the gate card: Open the gate early \u00b7 30');
      await shot(page, 'after-pipswap-gate-' + W, '#lcard');
      await page.click('#gc-go');
      await page.waitForFunction(() => !document.querySelector('#gate').classList.contains('shut'), null, { timeout: 5000 }).catch(() => {});
      check(await page.locator('#worlds .node.t-b[disabled]').count() === 0 && (await link()).early.pipswap.includes(0) && (await link()).coins === 100, tag + ': bought: both bosses open, -30');
      check(await wide(), tag + ': Pip Swap no sideways scroll');

      // 5. Chess: Try it once today (Marble locked), not saved, ends at the game's record; a second try waits for tomorrow
      await seed({ 'og.link.v1': LINK(), 'og.chess.v1': JSON.stringify({ v: 1, mode: 'cpu', level: 'easy', you: 'w', n: 1, moves: [], result: null, paused: false, rec: false }) });
      await go(BASE + 'games/chess/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
      check(await page.locator('#turn .pip-seat svg').count() === 1, tag + ': Chess vs the computer: your Pip on your turn line');
      await lkClick(page, '#looks [data-id="chess.board.marble"]');
      check(await page.locator('.lk-say .lk-try').count() === 1, tag + ': a locked look: Try it once today');
      await lkClick(page, '.lk-say .lk-try');
      const set1 = await page.evaluate(() => JSON.parse(localStorage.getItem('og.chess.settings') || '{}'));
      check((await page.getAttribute('#ch', 'class')).includes('bd-marble') && set1.board !== 'marble', tag + ': trying: Marble shows, not saved');
      check(await page.locator('#looks [data-id="chess.board.marble"].trying').count() === 1 && (await page.textContent('.lk-say')).includes('this game only'), tag + ': the tile says Today');
      await page.evaluate(() => scrollTo(0, 0));
      await shot(page, 'after-chess-try-' + W);
      await page.evaluate(() => Stats.record('chess', { result: 'loss', level: 'easy' }));
      await sleep(100);
      check(!(await page.getAttribute('#ch', 'class')).includes('bd-marble') && (await page.textContent('.lk-say')).includes('Your try of Marble is over'), tag + ': the game ended: the try is over');
      await lkClick(page, '#looks [data-id="chess.board.marble"]');
      check((await page.textContent('.lk-say')).includes('Try used today'), tag + ': one try a day');
      await page.reload();
      if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
      check(!(await page.getAttribute('#ch', 'class')).includes('bd-marble'), tag + ': after a reload: still the saved board');
      // the Collection sheet's Try link starts it (a new day: clear the try)
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.link.v1')); s.tried = { day: '', id: '', done: 0 }; localStorage.setItem('og.link.v1', JSON.stringify(s)); });
      await go(BASE + 'passport/#collection');
      await page.click('#cl-list [data-id="gomoku.board.bamboo"]');
      const tl = page.locator('#cl-sheet a', { hasText: 'Try it once today' });
      check(await tl.count() === 1, tag + ': the item sheet has Try it once today');
      await tl.click(); await page.waitForURL(/games\/gomoku\//);
      await sleep(300);
      check((await page.getAttribute('#gm', 'class')).includes('bd-bamboo') && (await link()).tried.id === 'gomoku.board.bamboo', tag + ': Gomoku opens with the Bamboo try');

      // 6. Pip Rails: a locked world played with a friend; your Pip on the round chip
      await seed({ 'og.link.v1': LINK(), 'og.piprails.friend.v1': JSON.stringify({ maps: { shores: dayAt(0) } }) });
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
      check((await page.textContent('#maps [data-map="shores"] .wlock')).includes('Played with a friend (Day)'), tag + ': Solo: Shores locked, played with a friend');
      check(!(await page.textContent('#maps [data-map="realms"] .wlock')).includes('friend'), tag + ': Realms: no friend line');
      await mapDot(2);
      check(await page.isDisabled('#b-map'), tag + ': still locked');
      await shot(page, 'after-rails-friend-' + W, '#maps [data-map="shores"]');
      await page.evaluate(() => { RailsUI.friendMark('realmsb'); RailsUI.paintLocks('solo', 'realms', 'B'); });
      check((await page.textContent('#maps [data-map="realms"] .wlock')).includes('Played with a friend (Night)'), tag + ': a Player game marks the map (Night)');
      await mapDot(0); await page.click('#b-map'); await page.waitForSelector('#st-pen:not([hidden])');
      await page.click('[data-pen="orange"]'); await page.click('[data-goals="off"]'); await page.click('#b-start');
      await page.waitForSelector('#v-play:not([hidden])');
      check(await page.locator('#p-status .pip-seat svg').count() === 1, tag + ': Pip Rails: your Pip on the round chip');
      check(await wide(), tag + ': Pip Rails no sideways scroll');
      await shot(page, 'after-rails-chip-' + W, '#p-status');

      // 7. Pip Flip: your Pip on the person seat, not on the bot
      await page.evaluate(() => localStorage.setItem('og.pipflip.settings', JSON.stringify({ n: 2, seats: [{ name: 'Ana', bot: '' }, { name: 'Bo', bot: 'easy' }], to: 150, chip: true })));
      await go(BASE + 'games/pipflip/');
      await page.waitForSelector('.who', { timeout: 8000 }).catch(() => {});
      check(await page.locator('.who .pip-seat').count() === 1, tag + ': Pip Flip: one Pip, on your seat');
      await shot(page, 'after-pipflip-seat-' + W, '.who:has(.pip-seat)');
      // 8. Mancala vs the computer: your side's name
      await page.evaluate(() => localStorage.setItem('og.mancala.v1', JSON.stringify({ mode: 'easy', moves: [], result: null, paused: false, rec: false })));
      await go(BASE + 'games/mancala/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
      check(await page.locator('#who-bot .pip-seat').count() === 1 && await page.locator('#who-top .pip-seat').count() === 0, tag + ': Mancala: your Pip by your side');
      // off: no Pip
      await page.evaluate(() => OGLink.setOn(localStorage, false));
      await page.reload();
      if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
      await sleep(2100);
      await page.evaluate(() => { const b = document.querySelector('#sow .pit'); if (b) b.blur(); });
      check(await page.locator('#who-bot .pip-seat').count() === 0, tag + ': Linked games off: no Pip');

      // 9. Missed dailies: Nonogram opens a bought ticket's day; CalcuDoku shows the late-win toast
      const late = dayAt(-2);
      await seed({ 'og.link.v1': LINK({ late: { open: { nonogram: late, calcudoku: late }, done: {} } }) });
      await go(BASE + 'games/nonogram/?late=' + late);
      await sleep(900);
      const ng = await page.evaluate((late) => { const p = late.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2], 12), S = JSON.parse(localStorage.getItem('og.nonogram.v1') || 'null'); return { st: document.getElementById('status') ? document.getElementById('status').textContent : '', code: S && S.code, want: Nonogram.parseCode(Nonogram.dailyCode(S ? S.size : 5, d)).code }; }, late).catch((e) => ({ err: String(e) }));
      check(ng.code && ng.code === ng.want && /Missed daily/.test(ng.st), tag + ': Nonogram: the missed day\u2019s daily (' + JSON.stringify(ng) + ')');
      await go(BASE + 'games/calcudoku/');
      await page.evaluate((late) => window.dispatchEvent(new CustomEvent('oglink', { detail: { late: late, coins: 0 } })), late);
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      check(/late stick/.test(await page.textContent('.ln-toast').catch(() => '')), tag + ': CalcuDoku: the late-win toast');
      await shot(page, 'after-calcudoku-late-' + W, '.ln-toast');

      // 10. A big win: a free Town stage (toast in Chess, Free in Pip Town, built for 0)
      await seed({ 'og.link.v1': LINK({ coins: 5, life: 5 }), 'og.chess.v1': JSON.stringify({ v: 1, mode: 'cpu', level: 'hard', you: 'w', n: 1, moves: [], result: null, paused: false, rec: false }) });
      await go(BASE + 'games/chess/');
      if (await page.isVisible('#setup.show')) await page.click('#su-x').catch(() => {});
      await page.evaluate(() => Stats.record('chess', { result: 'win', level: 'hard', extra: { hard: 1 } }));
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      const toastT = await page.textContent('.ln-toast').catch(() => '');
      check((await link()).tf.g === 'chess', tag + ': a win vs Hard: a free stage held for Chess');
      check(/Big win/.test(toastT), tag + ': a toast after the big win (' + toastT.slice(0, 60) + ')');
      await go(BASE + 'town/');
      check(await page.isVisible('#tw-free') && (await page.textContent('#tw-free')).includes('Chess'), tag + ': Pip Town says the free stage');
      check(await page.locator('.tw-lot.tw-free[data-game="chess"]').count() === 1, tag + ': the Chess lot says Free');
      await page.click('.tw-lot[data-game="chess"]');
      check((await page.textContent('#tw-lot-go')).includes('Free') && !(await page.isDisabled('#tw-lot-go')), tag + ': Build \u00b7 Free, with 6 Pennies');
      await shot(page, 'after-town-free-' + W, '#tw-lot');
      await page.click('#tw-lot-go');
      const l2 = await link();
      check(l2.town.chess === 1 && l2.tf.g === '' && l2.coins >= 5, tag + ': built for 0, the free stage used');
      check(await wide(), tag + ': Pip Town no sideways scroll');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link51: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
