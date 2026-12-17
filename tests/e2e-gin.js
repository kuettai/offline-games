// Browser test for Gin Rummy. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-gin.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const G = require('../games/gin/gin.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-gin');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.gin.v1';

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
// A deal where you (player 0, the dealer's other player) can knock on your first turn after taking the stock card.
function knockSeed() {
  for (let s = 1; s < 200000; s++) {
    const h = G.deal(s, 1);
    G.draw(h, 'stock');
    const t = G.throws(h.hands[0], -1).sort((a, b) => a.dw - b.dw)[0];
    if (t.dw <= 10 && t.dw > 0) return { seed: s, c: t.c, dw: t.dw };
  }
  throw new Error('no seed');
}
// A finished game: hands played by the computer for both seats until one side passes 100.
function finishedGame() {
  const hands = [], ends = [];
  let dealer = 0;
  for (let s = 1; s < 500; s++) {
    const h = G.autoHand(s * 101, dealer, ['medium', 'easy'], G.rng(s));
    hands.push({ seed: s * 101, dealer, moves: h.moves });
    ends.push(h.end);
    dealer = 1 - dealer;
    if (G.tally(ends).over) break;
  }
  return { v: 1, mode: 'cpu', level: 'hard', hands, cover: false, rec: false, seen: hands.length - 1, t: G.tally(ends) };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/gin/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const put = (s) => page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, s]);
  // Leave the game first: it saves on pagehide, which would write over the new save.
  const openWith = async (s) => { await page.goto(BASE + 'credits.html'); await put(s); await page.goto(GAME); };
  const state = () => page.evaluate(() => ({ turn: GinUI.H.turn, phase: GinUI.H.phase, end: !!GinUI.H.end, hand0: GinUI.H.hands[0].slice(), hand1: GinUI.H.hands[1].slice(), thinking: GinUI.thinking }));
  const inHand = () => page.$$eval('#hand .gc', (l) => l.map((e) => +e.dataset.c));
  const faceIds = () => page.$$eval('#table .gc:not(.back)', (l) => l.map((e) => +e.dataset.c));
  const yourTurn = () => page.waitForFunction(() => GinUI.H.end || (GinUI.H.turn === 0 && !GinUI.thinking), null, { timeout: 10000 });

  // ---- menu card, then the first visit opens the New game box ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-cards a.card[href="games/gin/"]'), 'menu: Gin Rummy card under Card games');
  await page.click('a.card[href="games/gin/"]');
  await page.waitForSelector('#setup.show');
  check(true, 'first visit: the New game box opens');
  check(await save() === null, 'first visit: nothing saved before Start');

  // ---- vs the computer: a turn, the computer answers ----
  await page.click('[data-k="mode"][data-v="cpu"]');
  await page.click('[data-k="level"][data-v="easy"]');
  await page.click('#su-go');
  await yourTurn();
  let s = await state();
  check((await inHand()).length === 10 || (await inHand()).length === 11, 'vs computer: your hand is on the table');
  check(!(await faceIds()).some((c) => s.hand1.includes(c)), 'vs computer: no computer card is drawn face up');
  check(await page.$$eval('#opp .gc.back', (l) => l.length) === s.hand1.length, 'vs computer: the computer hand shows as backs (' + s.hand1.length + ')');
  check(/Deadwood/.test(await page.textContent('#dwline')), 'deadwood shows live: ' + (await page.textContent('#dwline')));
  check(await page.textContent('#say').then((t) => /take a card/.test(t)), 'say: take a card');
  // Tap a card before drawing: a toast, nothing moves.
  await page.click('#hand .gc >> nth=0');
  check(/First take a card/.test(await page.textContent('#status')), 'tap a card before drawing: told to take one first');
  await page.click('#stock');
  s = await state();
  check(s.phase === 'throw' && s.hand0.length === 11, 'tap the stock: 11 cards, now throw');
  const drawn = s.hand0[10];
  check(await page.$eval(`#hand .gc[data-c="${drawn}"]`, (e) => e.classList.contains('new')), 'the card just taken is marked');
  const thr = G.best(s.hand0).dead.slice(-1)[0];
  await page.click(`#hand .gc[data-c="${thr}"]`);
  check(await page.$eval(`#hand .gc[data-c="${thr}"]`, (e) => e.classList.contains('sel') && e.getAttribute('aria-pressed') === 'true'), 'tap: the card lifts (picked)');
  check(/Throw/.test(await page.textContent('#dwline')), 'deadwood line names the picked throw: ' + (await page.textContent('#dwline')));
  await page.click('#pile');
  await page.waitForFunction(() => GinUI.H.turn === 1 || GinUI.thinking || GinUI.H.end);
  const t0 = Date.now();
  await yourTurn();
  check(Date.now() - t0 < 6000, 'the computer moves in ' + (Date.now() - t0) + ' ms');
  const sv = await save();
  check(sv.hands[0].moves.length >= 4 && sv.hands[0].moves.includes('x' + thr), 'saved: the move tokens (' + sv.hands[0].moves.join(' ') + ')');
  check(/no undo/i.test(await page.textContent('.howto-body')) && !(await page.$('#undo')), 'no Undo button; How to play says why');

  // ---- save and reload ----
  const before = await state();
  await page.reload();
  await page.waitForSelector('#hand .gc');
  const after = await state();
  check(JSON.stringify(after.hand0) === JSON.stringify(before.hand0) && after.phase === before.phase, 'reload: the same hand and turn');
  check(!(await page.isVisible('#setup.show')), 'reload: no New game box');

  // ---- knock: the hand-end panel ----
  const k = knockSeed();
  await openWith({ v: 1, mode: 'cpu', level: 'medium', hands: [{ seed: k.seed, dealer: 1, moves: [] }], cover: false, rec: false, seen: 0 });
  await page.waitForSelector('#hand .gc');
  check(await page.isDisabled('#knock'), 'knock: off before you draw');
  await page.click('#stock');
  await page.click(`#hand .gc[data-c="${k.c}"]`);
  check(!(await page.isDisabled('#knock')) && (await page.textContent('#knock')).includes('deadwood ' + k.dw), 'knock: on, with the deadwood (' + (await page.textContent('#knock')) + ')');
  await page.click('#knock');
  await page.waitForSelector('#end.show');
  const end = await page.evaluate(() => GinUI.H.end);
  const sum = await page.textContent('#end-sum');
  check(end.knocker === 0 && /Knock|Undercut/.test(sum) && sum.includes(String(end.pts)), 'hand end: the tally line (' + sum + ')');
  check(await page.$$eval('#end .lay .gc', (l) => l.length) === 20, 'hand end: both lay-downs show 20 cards');
  if (end.d.lay.length) check(await page.$$eval('#end .gc.laid', (l) => l.length) === end.d.lay.length, 'hand end: lay offs are marked');
  check(await page.$eval('#end-scores .pl b', (e) => +e.textContent) === (end.winner === 0 ? end.pts : 0), 'hand end: your score');
  await page.screenshot({ path: path.join(OUT, 'gin-knock-390.png') });
  await page.click('#end-next');
  const s2 = await save();
  check(s2.hands.length === 2 && s2.hands[1].dealer === 0, 'next hand: the deal swaps');
  check(await page.textContent('#meta').then((t) => t.includes('Hand 2')), 'next hand: Hand 2');

  // ---- a finished game: bonuses and stats ----
  const fg = finishedGame();
  await openWith(fg);
  await page.waitForSelector('#end.show');
  const bon = await page.textContent('#end-bon');
  check(!(await page.isHidden('#end-bon')) && bon.includes('Game bonus') && bon.includes(String(fg.t.final[0])) && bon.includes(String(fg.t.final[1])), 'game end: game and box bonus, totals ' + fg.t.final.join(' - '));
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.gin);
  const won = fg.t.winner === 0;
  check(st.played === 1 && st.won === (won ? 1 : 0) && st.sums[won ? 'hardW' : 'hardL'] === 1, 'stats: one game, at level Hard (' + (won ? 'win' : 'loss') + ')');
  await page.reload();
  await page.waitForTimeout(200);
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.gin.played)) === 1, 'stats: counted once (reload does not count it again)');
  await page.goto(BASE + 'stats/');
  await page.waitForSelector('#stats-gin');
  check(/Won vs Hard|Lost vs Hard/.test(await page.textContent('#stats-gin')), 'Stats page: Gin Rummy with per-level lines');

  // ---- two players: the pass screen hides the hand ----
  await page.goto(GAME);
  await page.click('#new');
  await page.click('[data-k="mode"][data-v="two"]');
  await page.click('#su-go');
  check(await page.isVisible('#cover') && (await inHand()).length === 0, '2 players: a cover first, no hand on the table');
  const tturn = (await state()).turn;
  check((await page.textContent('#cv-title')) === 'Pass to Player ' + (tturn + 1), '2 players: ' + (await page.textContent('#cv-title')));
  await page.click('#cv-go');
  let s3 = await state();
  const mine = await inHand();
  check(mine.length === 10 && mine.every((c) => s3['hand' + tturn].includes(c)), '2 players: Show my hand shows the right hand');
  check(!(await faceIds()).some((c) => s3['hand' + (1 - tturn)].includes(c)), '2 players: the other hand is never face up');
  await page.click('#stock');
  const t2 = G.best((await state())['hand' + tturn]).dead.slice(-1)[0];
  await page.click(`#hand .gc[data-c="${t2}"]`);
  await page.click(`#hand .gc[data-c="${t2}"]`);
  check(await page.isVisible('#cover') && (await inHand()).length === 0, '2 players: after a throw the cover is back, the hand is gone');
  check((await page.textContent('#cv-title')) === 'Pass to Player ' + (2 - tturn) && (await page.textContent('#cv-text')).includes('threw'), '2 players: ' + (await page.textContent('#cv-text')));
  await page.screenshot({ path: path.join(OUT, 'gin-pass-390.png') });
  await page.click('#cv-go');
  check((await inHand()).length === 10, '2 players: the next player sees their own hand');
  await page.reload();
  await page.waitForSelector('#cover', { state: 'visible' });
  check((await inHand()).length === 0, '2 players: reload starts covered');
  await page.click('#cv-go');

  // ---- 390 and 320 px, light and dark ----
  for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark'], [320, 'dark']]) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.setViewportSize({ width: W, height: 760 });
    await openWith({ v: 1, mode: 'cpu', level: 'hard', hands: [{ seed: 777, dealer: 1, moves: ['s'] }], cover: false, rec: false, seen: 0 });
    await page.waitForSelector('#hand .gc');
    const m = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const cards = [...document.querySelectorAll('#hand .gc')].map((e) => e.getBoundingClientRect());
      const hand = r('#hand');
      return {
        sw: document.documentElement.scrollWidth, theme: document.documentElement.dataset.theme,
        btn: ['#stock', '#pile', '#knock', '#new', '#cv-go'].map((s) => { const b = r(s); return b.width === 0 ? 99 : Math.min(b.width, b.height); }),
        inside: cards.every((c) => c.left >= hand.left - 1 && c.right <= hand.right + 1), strip: Math.min(...cards.slice(0, -1).map((c, i) => cards[i + 1].left - c.left)), h: cards[0].height
      };
    });
    check(m.sw <= W && m.inside, `${W} ${theme}: no sideways scroll (${m.sw}), 11 cards inside the table`);
    check(m.btn.every((x) => x >= 44), `${W} ${theme}: stock, pile, Knock, New game 44 px or more (${m.btn.map((x) => x.toFixed(0)).join(' ')})`);
    check(m.strip >= 18 && m.h >= 44, `${W} ${theme}: each card shows a ${m.strip.toFixed(0)} x ${m.h.toFixed(0)} px strip`);
    check(m.theme === theme, `${W}: theme ${theme}`);
    await page.screenshot({ path: path.join(OUT, `gin-${W}-${theme}.png`) });
  }
  await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((x) => BASE + x[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));
  check(['gin.js', 'gin-ui.js', 'gin-worker.js', 'gin.css', 'index.html'].every((f) => precache.includes(GAME + f)), 'sw.js precaches the game files and the worker');

  // ---- offline: the game loads and the computer still plays (worker from the cache) ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  let ok = false;
  try { await openWith({ v: 1, mode: 'cpu', level: 'hard', hands: [{ seed: 99, dealer: 1, moves: [] }], cover: false, rec: false, seen: 0 }); await page.waitForSelector('#hand .gc', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
  check(ok, 'offline: the game loads');
  if (ok) {
    await page.click('#stock');
    const h0 = (await state()).hand0, tc = G.best(h0).dead.slice(-1)[0];
    await page.click(`#hand .gc[data-c="${tc}"]`);
    await page.click('#pile');
    let back = false;
    try { await yourTurn(); back = true; } catch (e) { /* reported */ }
    check(back, 'offline: the computer answers');
  }
  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
