// Browser test for Gomoku (five in a row), like tests/e2e-xiangqi.js. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORT=8790] node tests/e2e-gomoku.js [outDir]
// The page's computer counts nodes, not time; the test waits for the board, never for a clock.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const G = require('../games/gomoku/gomoku.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-gomoku');
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/gomoku/';
const at = G.at;

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer(path.dirname(ROOT), PORT);
  process.on('exit', () => { if (server) server.kill(); });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const tap = (i) => page.click(`.pt[data-i="${i}"]`);
  const place = async (i) => { await tap(i); await tap(i); };
  const moves = async () => Number(await page.getAttribute('#board', 'data-moves'));
  const waitMoves = (n) => page.waitForFunction((k) => +document.getElementById('board').dataset.moves >= k, n, { timeout: 15000 }).catch(() => {});
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.gomoku.v1')));
  const turn = () => page.textContent('#turn');
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.gomoku || null; });
  // Open the game with a saved position (move list), then resume it.
  async function open(p, list, meta, settings) {
    // Leave the game first: it saves itself on the way out, which would overwrite the position.
    await p.goto(BASE + 'credits.html');
    await p.evaluate(([l, m, s]) => {
      localStorage.setItem('og.gomoku.v1', JSON.stringify(Object.assign({ mode: 'two', level: 'medium', you: 'b', moves: l, result: null, paused: true }, m || {})));
      if (s) localStorage.setItem('og.gomoku.settings', JSON.stringify(s));
    }, [list, meta, settings]);
    await p.goto(GAME);
    await p.waitForSelector('.pt');
    if (await p.isVisible('#resume')) await p.click('#resume');
  }
  // Moves from Black's and White's points, in turn.
  const line = (b, w) => { const out = []; for (let k = 0; k < b.length; k++) { out.push(at(...b[k])); if (k < w.length) out.push(at(...w[k])); } return out; };

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  const card = 'a.card[href="games/gomoku/"]';
  check(await page.isVisible(card) && (await page.textContent(card + ' h3')) === 'Gomoku', 'menu has a Gomoku card in Categories');
  check(await page.locator(card + ' svg').count() >= 1, 'the card has an icon');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');

  // ---- first visit: the New game box ----
  await page.click(card);
  await page.waitForSelector('.pt');
  check(await page.locator('#board .pt').count() === 225, '225 points (15 x 15)');
  check(await page.isVisible('#setup.show') && await page.getAttribute('#setup [data-v="two"]', 'aria-pressed') === 'true' && !(await page.isVisible('#su-cpu')),
    'first visit: the New game box opens, Two players picked');
  await page.click('#setup [data-v="cpu"]');
  check(await page.isVisible('#setup [data-v="hard"]') && await page.isVisible('#setup [data-k="you"][data-v="w"]'), 'vs computer shows the level and Black / White');
  await page.click('#setup [data-v="two"]');
  await page.screenshot({ path: path.join(OUT, 'gomoku-setup.png') });
  await page.click('#su-go');
  check((await turn()).includes('Black to move') && (await page.textContent('#info')).startsWith('Two players.'), 'Start: two players, "Black to move"');
  check(await page.isDisabled('#undo') && await page.isDisabled('#resign') && await page.isDisabled('#pause'), 'Undo, Resign, Pause off before the first move');
  const cell = await page.$eval('.pt', (e) => e.getBoundingClientRect().width);
  check(cell >= 24, '390 px: a point is ' + cell.toFixed(1) + ' px wide');

  // ---- tap, tap: the ghost, then the stone ----
  await tap(at(7, 7));
  check(await page.locator('.pt.sel .stone.ghost.b').count() === 1 && await moves() === 0, 'first tap: a see-through black stone, nothing placed');
  await tap(at(7, 8));
  check(await page.locator(`.pt.sel[data-i="${at(7, 8)}"]`).count() === 1 && await moves() === 0, 'tap another point: the ghost moves');
  await tap(at(7, 8));
  check(await moves() === 1 && await page.locator(`.pt[data-i="${at(7, 8)}"] .stone.b:not(.ghost)`).count() === 1 && (await turn()).includes('White to move'),
    'second tap: a black stone, White to move');
  check(await page.locator(`.pt.last[data-i="${at(7, 8)}"]`).count() === 1, 'the last stone is marked');
  await tap(at(7, 8));
  check(await moves() === 1 && (await page.textContent('.toast:not(.ftf-toast)')).includes('taken'), 'a taken point is refused with a toast');
  await place(at(8, 8));
  check(await page.locator(`.pt[data-i="${at(8, 8)}"] .stone.w`).count() === 1, 'White places a white stone');
  // Undo (two players): one stone a tap.
  await page.click('#undo');
  check(await moves() === 1 && (await turn()).includes('White to move') && await page.locator(`.pt[data-i="${at(8, 8)}"] .stone`).count() === 0, 'Undo takes back one stone');
  // One tap.
  await page.click('#onetap');
  await tap(at(6, 6));
  check(await moves() === 2, 'One tap: placed at once');
  await page.click('#onetap');
  // Numbers.
  await page.click('#nums');
  check(await page.textContent(`.pt[data-i="${at(7, 8)}"] .stone i`) === '1' && await page.textContent(`.pt[data-i="${at(6, 6)}"] .stone i`) === '2', 'Numbers: move numbers on the stones');
  await page.click('#nums');
  check(await page.textContent(`.pt[data-i="${at(7, 8)}"] .stone i`) === '', 'Numbers off: no numbers');

  // ---- a win by taps: Black makes five on a slant ----
  const WIN = line([[3, 3], [4, 4], [5, 5], [6, 6], [7, 7]], [[3, 10], [4, 10], [5, 10], [6, 10]]);
  await open(page, WIN.slice(0, -1));
  check((await turn()).includes('Black to move') && await page.locator('.pt.th-can').count() === 0, 'saved game opens paused, resumes, Black to move');
  // Black has an open four: Mine marks show White's four for Black? White has four on col 10: two five points.
  check(await page.locator('.pt.th-free').count() >= 1 && (await turn()).includes('to block'), 'threat marks: the other side\'s five point is ringed, "! N to block"');
  await page.screenshot({ path: path.join(OUT, 'gomoku-threat-390.png') });
  await place(at(7, 7));
  await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
  const s = await save();
  check(s.result && s.result.winner === 'b' && s.result.reason === 'five', 'five on a slant: Black wins (saved)');
  check(await page.locator('.pt.five').count() === 5 && await page.locator('svg.winline line').count() === 1, 'the five stones and the five-line show');
  check((await page.textContent('#ov-title')) === 'Black wins' && (await page.textContent('#ov-text')).includes('Five in a row.'), 'end box: "Black wins", "Five in a row."');
  const sts = await stats();
  check(sts && sts.played === 1, 'stats: one game played');
  await page.screenshot({ path: path.join(OUT, 'gomoku-win-390.png') });
  await page.click('#ov-close');

  // ---- face-to-face ----
  await open(page, [at(7, 7)], null, { ftf: true });
  check(await page.isVisible('#turn-top') && (await page.$eval('#turn-top', (e) => getComputedStyle(e).transform)) !== 'none', 'face-to-face: the top turn line is upside down');
  await open(page, [at(7, 7)], null, { ftf: false });
  check(!(await page.isVisible('#turn-top')), 'face-to-face off: no top line');

  // ---- vs computer (Hard): it blocks a four ----
  // You are Black with three in a row and a four next: the computer (White) must block.
  const B4 = line([[7, 4], [7, 5], [7, 6], [2, 2]], [[0, 0], [0, 14], [14, 0]]);
  await open(page, B4, { mode: 'cpu', level: 'hard', you: 'b' });
  check((await page.textContent('#info')).startsWith('Against the computer, Hard. You are Black.'), 'vs computer: the info line');
  check(!(await page.isVisible('#ftf')), 'vs computer: no Face-to-face button');
  // White to move? B4 has 4 black, 3 white: White to move -> the computer thinks now.
  await waitMoves(8);
  let sv = await save();
  check(sv.moves.length === 8, 'the computer answers (worker)');
  // It blocked the open three at one end.
  const b8 = G.replay(sv.moves).board;
  check(G.spots(b8, 'b').open4.length === 0, 'Hard blocks the open three: no open four left for you');
  // Now make a four: the computer blocks it.
  const end = [at(7, 3), at(7, 7), at(7, 2), at(7, 8)].find((i) => !b8[i] && (() => { const bb = b8.slice(); bb[i] = 1; return G.spots(bb, 'b').five.length; })());
  if (end !== undefined) {
    await place(end);
    await waitMoves(10);
    sv = await save();
    const bb = G.replay(sv.moves).board;
    check(G.spots(bb, 'b').five.length === 0, 'Hard blocks your four');
  } else check(true, 'no four left to make (blocked both ways)');
  // Undo vs computer: back to your turn.
  const nBefore = (await save()).moves.length;
  await page.click('#undo');
  check((await save()).moves.length === nBefore - 2 && (await turn()).includes('You (Black) to move'), 'Undo vs computer: your move and its reply');
  await page.screenshot({ path: path.join(OUT, 'gomoku-cpu-390.png') });

  // ---- 320 and dark ----
  for (const W of [390, 320]) {
    const tc = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true });
    const tp = await tc.newPage();
    tp.on('pageerror', (e) => errors.push(String(e)));
    tc.on('request', (r) => requested.add(r.url()));
    await tp.goto(GAME); await tp.waitForSelector('.pt');
    await open(tp, WIN.slice(0, -1), null, { ftf: false, threat: 'both', nums: true });
    const bw = await tp.$eval('#board', (e) => e.getBoundingClientRect().toJSON());
    check(bw.left >= 0 && bw.right <= W && await tp.evaluate(() => document.documentElement.scrollWidth) <= W, W + ' px: the board fits, no sideways scroll');
    check(await tp.locator('.pt.th-can').count() >= 1, W + ' px: Both marks your own five point');
    const tb = await tp.$eval('#thr-btn', (e) => e.getBoundingClientRect().toJSON());
    check(tb.width >= 44 && tb.height >= 44, W + ' px: the ! button is 44 px or more');
    await tp.click(`.pt[data-i="${at(7, 7)}"]`);
    await tp.screenshot({ path: path.join(OUT, `gomoku-light-${W}.png`) });
    await tp.emulateMedia({ colorScheme: 'dark' });
    await tp.waitForTimeout(300);
    check(await tp.evaluate(() => document.documentElement.dataset.theme) === 'dark', W + ' px: dark theme follows the app');
    const blk = await tp.$eval('.stone.b:not(.ghost)', (e) => getComputedStyle(e).backgroundImage);
    check(/rgb\(18, 18, 18\)|#121212/.test(blk), W + ' px dark: black stones stay black');
    await tp.screenshot({ path: path.join(OUT, `gomoku-dark-${W}.png`) });
    await tp.emulateMedia({ colorScheme: 'light' });
    // Threat sheet fits.
    await tp.click('#thr-btn');
    const sh = await tp.$eval('#thr-sheet .panel', (e) => e.getBoundingClientRect().toJSON());
    check(sh.left >= 0 && sh.right <= W, W + ' px: the Threat marks sheet fits');
    await tp.click('#th-x');
    if (W === 390) {
      // Reduced motion: the five-line shows with no draw-on.
      await tp.emulateMedia({ reducedMotion: 'reduce' });
      await open(tp, WIN.slice(0, -1), null, { ftf: false });
      await tp.click(`.pt[data-i="${at(7, 7)}"]`); await tp.click(`.pt[data-i="${at(7, 7)}"]`);
      await tp.waitForSelector('svg.winline line');
      check(await tp.$eval('svg.winline line', (e) => getComputedStyle(e).animationName) === 'none', 'reduced motion: the five-line just shows');
      await tp.emulateMedia({ reducedMotion: 'no-preference' });
      // Keys: arrows move focus, Enter picks then places.
      await open(tp, [], null, { ftf: false });
      await tp.focus(`.pt[data-i="${at(7, 7)}"]`);
      await tp.keyboard.press('ArrowRight'); await tp.keyboard.press('Enter');
      check(await tp.locator(`.pt.sel[data-i="${at(7, 8)}"]`).count() === 1, 'keys: arrow + Enter picks');
      await tp.keyboard.press('Enter');
      check(await tp.locator(`.pt[data-i="${at(7, 8)}"] .stone.b:not(.ghost)`).count() === 1, 'keys: Enter again places');
      await tp.keyboard.press('p');
      check(await tp.isVisible('#panel'), 'P pauses');
      await tp.keyboard.press('Escape');
      check(!(await tp.isVisible('#panel')), 'Esc resumes');
    }
    await tc.close();
  }

  // ---- Hints On/Off (v1.218.1): the switch turns every threat mark off, both modes, and is remembered ----
  {
    const marks = () => page.locator('.pt.th-free, .pt.th-guard, .pt.th-can').count();
    const setGet = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.gomoku.settings')));
    await open(page, WIN.slice(0, -1), null, { ftf: false, hints: false, threat: 'both' });
    check(await marks() === 0 && !(await turn()).includes('to block') && await page.getAttribute('#thr-btn', 'aria-label') === 'Hints off',
      'Hints Off (two players): no threat marks, no "to block", the ! button says Hints off');
    await page.click('#thr-btn');
    check(await page.getAttribute('#th-hints', 'role') === 'switch' && await page.getAttribute('#th-hints', 'aria-checked') === 'false' &&
      (await page.textContent('#th-hints .tgl-v')) === 'Off' && await page.isDisabled('#thr-sheet .seg .btn[data-v="both"]'),
      'Hints sheet: a real switch, Off, the Mine/Both buttons greyed');
    await page.click('#th-hints');
    check(await page.getAttribute('#th-hints', 'aria-checked') === 'true' && await marks() >= 1 && (await setGet()).hints === true,
      'Hints switch On in the ! sheet: marks show again, saved');
    await page.click('#th-hints');
    await page.click('#th-x');
    check(await marks() === 0 && (await setGet()).hints === false, 'Hints switch Off again: marks gone, saved');
    await page.reload(); await page.waitForSelector('.pt');
    if (await page.isVisible('#resume')) await page.click('#resume');
    check(await marks() === 0, 'Hints Off is remembered after a reload');
    // New game box: the same switch; Start keeps it.
    await page.click('#new');
    check(await page.getAttribute('#su-hints', 'aria-checked') === 'false', 'New game box: Hints switch shows Off');
    await page.click('#su-hints');
    check(await page.getAttribute('#su-hints', 'aria-checked') === 'true' && (await page.textContent('#su-hints .tgl-v')) === 'On', 'New game box: tap turns Hints On');
    await page.click('#su-x');
    check((await setGet()).hints === false, 'Cancel keeps the old Hints choice');
    // vs computer, Hints Off: the computer's four is not marked on your turn. On: it is.
    const CPU4 = line([[0, 0], [0, 14], [14, 0], [14, 14]], [[3, 10], [4, 10], [5, 10], [6, 10]]);
    await open(page, CPU4, { mode: 'cpu', level: 'easy', you: 'b' }, { ftf: false, hints: false });
    check((await turn()).includes('You') && await marks() === 0, 'Hints Off (vs computer): no threat marks on your turn');
    await open(page, CPU4, { mode: 'cpu', level: 'easy', you: 'b' }, { ftf: false, hints: true });
    check(await page.locator('.pt.th-free').count() >= 1, 'Hints On (vs computer): the computer\'s five point is marked');
    await page.click('#new');
    check(await page.getAttribute('#su-hints', 'aria-checked') === 'true', 'New game box: Hints switch shows On by default');
    await page.click('#su-hints'); await page.click('#su-go');
    check((await setGet()).hints === false && await marks() === 0, 'New game with Hints Off: saved, no marks');
    // An old save with threat 'off' reads as Hints Off.
    await open(page, WIN.slice(0, -1), { mode: 'two' }, { ftf: false, threat: 'off' });
    check(await marks() === 0 && await page.getAttribute('#thr-btn', 'aria-label') === 'Hints off', 'an old threat "off" setting reads as Hints Off');
    await page.evaluate(() => localStorage.setItem('og.gomoku.settings', JSON.stringify({ ftf: false })));
  }

  // ---- tablets (v1.218.1): the board fills the width or the height left after the buttons, no scroll ----
  for (const [W, H] of [[820, 1180], [1180, 820], [768, 1024], [1024, 768]]) {
    const tc = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true });
    const tp = await tc.newPage();
    tp.on('pageerror', (e) => errors.push(String(e)));
    await tp.goto(GAME); await tp.waitForSelector('.pt');
    await open(tp, [], null, { ftf: false });
    const r = await tp.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect();
      const low = Math.max(...[...document.querySelectorAll('.status, .tools, .view')].map((e) => e.getBoundingClientRect().bottom));
      return { w: b.width, h: b.height, low, sw: document.documentElement.scrollWidth };
    });
    const free = H - (r.low - r.h);   // the height the board could take
    check(r.w >= 0.9 * Math.min(W, free) && r.low <= H && r.sw <= W,
      `${W}x${H}: board ${Math.round(r.w)} px >= 90% of min(width ${W}, free height ${Math.round(free)}), buttons on screen`);
    await tc.close();
  }

  // ---- every file precached, no external requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  server = null;
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.pt'], [GAME + 'index.html', '.pt'], [BASE + '#categories', card]]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await open(page, [], { mode: 'cpu', level: 'medium', you: 'b' });
  await place(at(7, 7));
  await waitMoves(2);
  check(await moves() === 2, 'offline: the computer answers (worker from the cache)');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
