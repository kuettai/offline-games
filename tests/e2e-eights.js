// Browser test for Crazy Eights. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8799] node tests/e2e-eights.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const E = require('../games/eights/eights.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-eights');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.eights.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(p) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(p, '127.0.0.1');
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
const C = (r, s) => s * 13 + r - 1;   // card from rank (1-13) and suit (0 S, 1 H, 2 D, 3 C)
// A made-up game: hands given, the rest in the stock, top card given.
function made(hands, topCard, opts, extra) {
  const st = E.create(hands.length, opts || {}, 7);
  const used = new Set([].concat(...hands, [topCard]));
  st.hands = hands.map((h) => h.slice());
  st.pile = [topCard];
  st.stock = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) st.stock.push(c);
  st.suit = E.suit(topCard); st.turn = 0; st.drew = 0; st.phase = 'play';
  return Object.assign(st, extra || {});
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/eights/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  const requested = new Set();
  const newCtx = async (W, more) => {
    const context = await browser.newContext(Object.assign({ viewport: { width: W, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' }, more || {}));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    context.on('request', (r) => requested.add(r.url()));
    page.on('dialog', (d) => d.accept());
    return { context, page };
  };
  let { context, page } = await newCtx(390);
  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  // Set a save from another page: the game saves itself when it is left (pagehide).
  const put = async (s) => {
    await page.goto(BASE + 'credits.html');
    await page.evaluate(([k, v]) => { localStorage.setItem(k, JSON.stringify(v)); }, [KEY, s]);
    await page.goto(GAME);
    await page.waitForSelector('#pile-top .pc', { state: 'attached' });
  };
  const handIds = () => page.$$eval('#hand .pc', (a) => a.map((e) => +e.dataset.c));
  const tap = async (c) => { await page.tap(`#hand .pc[data-c="${c}"]`, { force: true }); await page.waitForTimeout(60); };

  // ---- first visit: the New game box ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(GAME).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  check(await page.isVisible('#setup.show'), 'first visit opens the New game box');
  await page.click('[data-k="mode"][data-v="cpu"]');
  await page.click('[data-k="bots"][data-v="2"]');
  await page.click('[data-k="level"][data-v="hard"]');
  await page.click('#su-go');
  await page.waitForTimeout(100);
  let s = await save();
  check(s && s.mode === 'cpu' && s.level === 'hard' && s.g.n === 3 && s.g.hands.every((h) => h.length === 5), '3 players (2 computers): 5 cards each, Hard');
  check((await page.$$('#opps .opp')).length === 2, 'two computer players on the table');
  check((await handIds()).length === 5 || s.g.turn !== 0, 'your 5 cards in the hand');

  // ---- legal play, a bad tap, the computer answers ----
  await put({ v: 1, mode: 'cpu', level: 'easy', g: made([[C(5, 3), C(12, 1), C(2, 0), C(9, 2)], [C(1, 3), C(4, 3), C(6, 0)]], C(7, 3)), cover: false, rec: false });
  const ok = await page.$$eval('#hand .pc.ok', (a) => a.map((e) => +e.dataset.c));
  check(JSON.stringify(ok) === JSON.stringify([C(5, 3)]), 'only the card that fits is lifted: ' + ok);
  check(await page.getAttribute(`#hand .pc[data-c="${C(12, 1)}"]`, 'aria-disabled') === 'true', 'a card that does not fit is aria-disabled');
  await tap(C(12, 1));
  check((await page.textContent('#toast')).includes('does not fit') && (await handIds()).length === 4, 'a card that does not fit: a message, nothing played');
  check(await page.isDisabled('#drawbtn'), 'Draw is off while a card fits');
  await tap(C(5, 3));
  s = await save();
  check(E.top(s.g) === C(5, 3) && s.g.turn === 1 && s.g.hands[0].length === 3, 'tap a card that fits: it goes on the pile, the turn passes');
  check((await page.textContent('#turn-main')).includes('Owl'), 'the line says the computer is thinking');
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).g.turn === 0, KEY, { timeout: 4000 });
  s = await save();
  check(s.g.hands[1].length === 2 && E.suit(E.top(s.g)) === 3, 'the computer plays a club back');

  // ---- drag a card to the pile ----
  await put({ v: 1, mode: 'cpu', level: 'easy', g: made([[C(5, 3), C(12, 1), C(2, 0)], [C(1, 2), C(4, 2), C(6, 2)]], C(7, 3)), cover: false, rec: false });
  {
    const a = await page.locator(`#hand .pc[data-c="${C(5, 3)}"]`).boundingBox(), b = await page.locator('#pile').boundingBox();
    await page.mouse.move(a.x + 10, a.y + 10); await page.mouse.down();
    await page.mouse.move(a.x + 40, a.y - 40, { steps: 3 });
    await page.mouse.move(b.x + 30, b.y + 40, { steps: 4 });
    check(await page.$eval('#pile', (e) => e.classList.contains('drop-ok')), 'drag over the pile: it lights up');
    await page.mouse.up();
    s = await save();
    check(E.top(s.g) === C(5, 3) && s.g.turn === 1, 'drop on the pile: the card is played');
  }

  // ---- an 8 names a suit ----
  await put({ v: 1, mode: 'cpu', level: 'easy', g: made([[C(8, 0), C(3, 3), C(10, 3)], [C(1, 2), C(4, 2), C(6, 2)]], C(7, 1)), cover: false, rec: false });
  await tap(C(8, 0));
  check(await page.isVisible('#suit-ov.show'), 'an 8 opens the suit box');
  check(await page.evaluate(() => document.activeElement && document.activeElement.dataset.s) === '3', 'the suit box focuses your longest suit (clubs)');
  const sb = await page.locator('#suit-ov [data-s="3"]').boundingBox();
  check(sb.height >= 44 && sb.width >= 44, 'suit buttons are 44 px or more');
  await page.click('#suit-ov [data-s="3"]');
  s = await save();
  check(s.g.suit === 3 && s.g.turn === 1 && !(await page.isVisible('#suit-ov.show')), 'clubs named, the turn passes');
  check(await page.isVisible('#chip') && (await page.textContent('#chip')).includes('Clubs'), 'the pile shows a Clubs chip');
  check((await page.getAttribute('#pile', 'aria-label')).includes('clubs asked'), 'the pile label says clubs asked');

  // ---- draw until one fits ----
  const stockOrder = (st, cards) => { st.stock = st.stock.filter((c) => !cards.includes(c)).concat(cards.slice().reverse()); return st; };
  let g = made([[C(2, 0), C(3, 0)], [C(1, 2), C(4, 2)]], C(7, 1));
  stockOrder(g, [C(9, 0), C(13, 2), C(5, 1)]);   // draws: 9S, KD, then 5H fits
  await put({ v: 1, mode: 'cpu', level: 'easy', g, cover: false, rec: false });
  check(!(await page.isDisabled('#drawbtn')) && (await page.textContent('#turn-sub')).includes('draw'), 'no card fits: Draw is on and the line says draw');
  await page.click('#drawbtn'); await page.click('#drawbtn');
  check(!(await page.isDisabled('#drawbtn')), 'still no fit: you may draw again');
  await page.click('#stock');
  s = await save();
  check(s.g.hands[0].length === 5 && s.g.hands[0].includes(C(5, 1)) && s.g.turn === 0, 'draw until one fits: 3 cards, the 5 of hearts fits, still your turn');
  check(await page.isDisabled('#drawbtn') && (await page.$$('#hand .pc.ok')).length === 1, 'then Draw is off and the new card is lifted');

  // ---- draw 1, then pass ----
  g = made([[C(2, 0), C(3, 0)], [C(1, 2), C(4, 2)]], C(7, 1), { draw: 'one' });
  stockOrder(g, [C(9, 0)]);
  await put({ v: 1, mode: 'cpu', level: 'easy', g, cover: false, rec: false });
  await page.click('#drawbtn');
  check((await page.textContent('#drawbtn')).includes('Pass') && (await page.textContent('#turn-sub')).includes('pass'), 'Draw 1: no fit after one card, the button turns to Pass');
  await page.click('#drawbtn');
  s = await save();
  check(s.g.turn === 1 && s.g.hands[0].length === 3, 'Pass ends your turn');

  // ---- save and reload ----
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).g.turn === 0, KEY, { timeout: 4000 });
  const h1 = await handIds();
  await page.reload();
  await page.waitForSelector('#pile-top .pc', { state: 'attached' });
  check(JSON.stringify(await handIds()) === JSON.stringify(h1), 'reload: the same hand');

  // ---- round win, scoring, game end, stats ----
  await put({ v: 1, mode: 'cpu', level: 'medium', g: made([[C(5, 3)], [C(8, 2), C(13, 0), C(3, 1)]], C(7, 3), { to: 100 }, { scores: [10, 40] }), cover: false, rec: false });
  await tap(C(5, 3));
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'You win!' && (await page.textContent('#ov-text')).includes('played every card'), 'empty hand, someone past 100: You win!');
  s = await save();
  check(s.g.scores[1] === 40 + 50 + 10 + 3 && s.g.scores[0] === 10, 'scoring: 8 = 50, K = 10, 3 = 3 added to the other player: ' + s.g.scores);
  check(s.g.phase === 'game' && (await page.textContent('#ov-next')) === 'New game', 'someone at 100: the game ends, lowest score wins');
  const stats = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.eights; });
  check(stats && stats.played === 1 && stats.won === 1 && stats.sums.medium === 1, 'stats: 1 played, 1 won, Medium');
  // Game over -> See table: the bar leads back to the box (Scores) and to New game.
  await page.click('#ov-close');
  check(!(await page.isVisible('#overlay.show')) && await page.isVisible('#scoresbtn') && await page.isVisible('#new') && !(await page.isVisible('#nextbtn')) && !(await page.isVisible('#drawbtn')),
    'game over, See table: Scores and New game on the bar, no Next round or Draw');
  check((await page.textContent('#turn-sub')).includes('New game'), 'game over, See table: the line says tap New game');
  await page.reload();
  await page.waitForSelector('#overlay.show');
  await page.click('#ov-close');
  check(await page.isVisible('#scoresbtn'), 'reload at game over: the box comes back, See table keeps Scores on the bar');
  await page.click('#scoresbtn');
  check(await page.isVisible('#overlay.show') && (await page.textContent('#ov-next')) === 'New game', 'Scores opens the game-over box again');
  await page.click('#ov-next');
  check(await page.isVisible('#setup.show'), 'New game opens the New game box');
  await page.click('#su-x');

  // ---- round end -> See table -> Next round (issue: no way on after See table) ----
  await put({ v: 1, mode: 'cpu', level: 'medium', g: made([[C(5, 3)], [C(13, 0), C(3, 1)]], C(7, 3), { to: 100 }, { scores: [10, 20] }), cover: false, rec: false });
  await tap(C(5, 3));
  await page.waitForSelector('#overlay.show');
  check((await save()).g.phase === 'round' && (await page.textContent('#ov-next')) === 'Next round', 'round end, no one at 100: the Next round box');
  await page.click('#ov-close');
  check(!(await page.isVisible('#overlay.show')) && await page.isVisible('#nextbtn') && await page.isVisible('#scoresbtn') && !(await page.isVisible('#drawbtn')),
    'See table: Next round and Scores on the bar');
  check((await page.textContent('#turn-sub')).includes('Next round'), 'See table: the line says tap Next round');
  await page.screenshot({ path: path.join(OUT, 'eights-seetable-390.png') });
  await page.click('#scoresbtn');
  check(await page.isVisible('#overlay.show'), 'Scores opens the round box again');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#overlay.show')) && await page.evaluate(() => document.activeElement && document.activeElement.id) === 'nextbtn', 'Esc closes it, focus on Next round');
  await page.reload();
  await page.waitForSelector('#overlay.show');
  await page.click('#ov-close');
  check(await page.isVisible('#nextbtn'), 'reload between rounds: the box comes back, See table keeps Next round');
  await page.click('#nextbtn');
  s = await save();
  check((s.g.phase === 'play' || s.g.phase === 'suit') && s.g.round === 2 && s.g.hands[0].length + s.g.hands[1].length >= 13 && s.g.scores[0] === 10 && s.g.scores[1] === 33,
    'Next round from the bar: round 2 deals, scores kept ' + s.g.scores);
  check(!(await page.isVisible('#nextbtn')) && await page.isVisible('#drawbtn') && !(await page.isVisible('#scoresbtn')), 'round 2: Draw is back, the end buttons are gone');

  // ---- 2 players: the pass screen hides the hand ----
  await put({ v: 1, mode: 'two', level: 'medium', g: made([[C(5, 3), C(12, 1)], [C(1, 3), C(4, 0), C(6, 0)]], C(7, 3)), cover: true, rec: false });
  check(await page.isVisible('#cover') && (await page.$$('#hand .pc')).length === 0, '2 players: the cover is up, no hand in the page');
  check((await page.textContent('#cv-title')) === 'Pass to Player 1', 'cover: Pass to Player 1');
  await page.click('#cv-go');
  check(!(await page.isVisible('#cover')) && (await handIds()).length === 2, 'I\u2019m Player 1: the hand shows');
  await tap(C(5, 3));
  check(await page.isVisible('#cover') && (await page.$$('#hand .pc')).length === 0 && (await page.textContent('#cv-title')) === 'Pass to Player 2', 'after the turn: Pass to Player 2, the hand is gone');
  check((await page.textContent('#cv-text')).includes('Player 1 played the 5 of clubs'), 'the cover says what was played');
  await page.reload();
  await page.waitForSelector('#pile-top .pc', { state: 'attached' });
  check(await page.isVisible('#cover') && (await page.$$('#hand .pc')).length === 0, 'reload under the cover: still covered');
  await page.click('#cv-go');
  check(JSON.stringify((await handIds()).sort()) === JSON.stringify([C(1, 3), C(4, 0), C(6, 0)].sort()), 'Player 2 sees their own hand');
  await page.screenshot({ path: path.join(OUT, 'eights-2p-390.png') });
  // 2 players: round end -> See table -> Next round -> the cover.
  await put({ v: 1, mode: 'two', level: 'medium', g: made([[C(5, 3)], [C(1, 3), C(4, 0)]], C(7, 3), { to: 100 }), cover: false, rec: false });
  await tap(C(5, 3));
  await page.waitForSelector('#overlay.show');
  await page.click('#ov-close');
  check(await page.isVisible('#nextbtn') && !(await page.isVisible('#cover')), '2 players, See table: Next round on the bar');
  await page.reload();
  await page.waitForSelector('#overlay.show');
  await page.click('#ov-close');
  await page.click('#nextbtn');
  s = await save();
  check(s.g.phase === 'play' && s.g.round === 2 && await page.isVisible('#cover') && (await page.$$('#hand .pc')).length === 0, '2 players, Next round from the bar: round 2 under the cover');

  // ---- widths: 390 and 320 fit, 44 px targets, a big hand wraps ----
  const big = [C(1, 0), C(2, 0), C(3, 0), C(4, 0), C(5, 0), C(6, 0), C(9, 0), C(10, 0), C(11, 0), C(12, 0), C(13, 0), C(2, 1), C(3, 1), C(4, 1)];
  for (const W of [390, 320]) {
    await context.close();
    ({ context, page } = await newCtx(W));
    await page.goto(GAME);
    await put({ v: 1, mode: 'cpu', level: 'easy', g: made([big, [C(1, 2), C(4, 2)], [C(5, 2), C(6, 2)], [C(9, 2), C(10, 2)]], C(7, 0)), cover: false, rec: false });
    const m = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#hand .pc')].map((e) => e.getBoundingClientRect());
      const rows = {}; cs.forEach((r) => { const k = Math.round(r.top / 10); (rows[k] = rows[k] || []).push(r.left); });
      let minStep = 999; Object.values(rows).forEach((xs) => { xs.sort((a, b) => a - b); for (let i = 1; i < xs.length; i++) minStep = Math.min(minStep, xs[i] - xs[i - 1]); });
      const btns = [...document.querySelectorAll('.btn, #stock')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().height);
      return { sw: document.documentElement.scrollWidth, right: Math.max(...cs.map((r) => r.right)), minStep, rows: Object.keys(rows).length, minBtn: Math.min(...btns), n: cs.length };
    });
    check(m.sw <= W && m.right <= W, W + ' px: no sideways scroll, the hand fits ' + JSON.stringify(m));
    check(m.minStep >= 44 && m.rows >= 2 && m.n === 14, W + ' px: 14 cards wrap into rows, each card shows 44 px or more');
    check(m.minBtn >= 44, W + ' px: buttons 44 px tall');
    await page.screenshot({ path: path.join(OUT, `eights-${W}.png`), fullPage: true });
  }

  // ---- dark ----
  await context.close();
  ({ context, page } = await newCtx(390, { colorScheme: 'dark' }));
  await page.goto(GAME);
  await put({ v: 1, mode: 'cpu', level: 'easy', g: made([[C(5, 3), C(12, 1), C(8, 0)], [C(1, 3), C(4, 3)], [C(6, 1)]], C(8, 2), {}, { suit: 3 }), cover: false, rec: false });
  const dk = await page.evaluate(() => ({ t: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor, card: getComputedStyle(document.querySelector('#hand .pc')).backgroundColor }));
  check(dk.t === 'dark' && dk.bg === 'rgb(18, 18, 18)' && dk.card !== 'rgb(248, 248, 246)', 'dark: dark page and cards ' + JSON.stringify(dk));
  await page.screenshot({ path: path.join(OUT, 'eights-dark-390.png') });

  // ---- menu card, precache, no outside requests ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-cards a.card[href="games/eights/"]'), 'menu: Crazy Eights card under Card games');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((x) => BASE + x[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  let off = false;
  try { await page.goto(GAME); await page.waitForSelector('#pile-top .pc', { timeout: 5000, state: 'attached' }); off = true; } catch (e) { /* reported */ }
  check(off, 'offline: the game loads');
  check(off && (await handIds()).length === 3, 'offline: the saved game is there');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})();
