// Browser test for Reversi (games/reversi/). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-reversi.js [outDir]
// Menu card, first-visit New game box, a move and the computer's reply, a bad tap, undo, a pass, the end and Stats,
// Hints, Face-to-face, the flip motion, light + dark at 390 and 320, every file precached, no outside requests, offline.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const R = require('../games/reversi/reversi.js');
const Sim = require('../tools/reversi-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-reversi');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.reversi.v1', SET = 'og.reversi.settings';

let failures = 0, passes = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (ok) passes++; else failures++;
}
function free(p) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(p, '127.0.0.1');
  });
}
// A free port in E2E_PORTS (default 8700-8799), never 8765 (the local games app) or 8000.
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
// Random games (seeded) until one has a move that makes the other side pass: the moves before it, and that move.
function passGame() {
  for (let seed = 1; seed < 500; seed++) {
    const rnd = Sim.rng(seed), st = R.create();
    while (!st.result) {
      const ms = R.legal(st), i = ms[Math.floor(rnd() * ms.length)], before = st.moves.slice(), m = R.move(st, i);
      if (m.pass && !st.result) return { before, i, p: m.p, pass: m.pass };
    }
  }
  throw new Error('no pass found');
}
function endGame(seed) {
  const rnd = Sim.rng(seed), st = R.create();
  while (!st.result) { const ms = R.legal(st); R.move(st, ms[Math.floor(rnd() * ms.length)]); }
  return st;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/reversi/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // buttons in the More sheet stay clickable by id
  // Reduced motion: a move lands at once, so the board can be read right after a tap (the motion has its own check).
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.reversi || null; });
  const discs = () => page.evaluate(() => [...document.querySelectorAll('#board .sq')].map((e) => { const d = e.querySelector('.disc'); return d ? (d.classList.contains('w') ? 2 : 1) : 0; }));
  const can = () => page.evaluate(() => [...document.querySelectorAll('#board .sq.can')].map((e) => +e.dataset.i));
  const turn = () => page.textContent('#turn');
  const toast = () => page.evaluate(() => (document.querySelector('.toast[role="status"]') || {}).textContent || '');
  const sq = (i) => `#board .sq[data-i="${i}"]`;
  const idle = () => page.waitForFunction(() => document.getElementById('board').dataset.busy === '0', null, { timeout: 10000 });
  // Leave the game first: a game page saves itself when it is hidden, which would undo the setup.
  const fresh = async (set, moves, pg) => {
    pg = pg || page;
    await pg.goto(BASE + 'credits.html');
    await pg.evaluate(([k, sk, s, mv]) => {
      localStorage.setItem(sk, JSON.stringify(Object.assign({ mode: 'two', level: 'easy', you: 1, hints: true, ftf: true }, s)));
      const g = Object.assign({ mode: 'two', level: 'easy', you: 1 }, s);
      if (mv) localStorage.setItem(k, JSON.stringify({ mode: g.mode, level: g.level, you: g.you, moves: mv, result: null, paused: false, rec: false }));
      else localStorage.removeItem(k);
    }, [KEY, SET, set || {}, moves || null]);
    await pg.goto(GAME);
    await pg.waitForSelector('#board .sq');
  };

  // ---- menu card, first visit ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('a.card[href="games/reversi/"]') &&
    (await page.evaluate(() => { const a = document.querySelector('a.card[href="games/reversi/"]'); const g = a && a.closest('[data-group]'); return g && g.dataset.group; })) === 'two',
    'menu: Reversi card in Categories, under Two players');
  check(!/othello/i.test(await page.content()), 'menu: the brand name is nowhere on Home');
  await page.click('a.card[href="games/reversi/"]');
  await page.waitForSelector('#board .sq');
  await page.waitForSelector('#setup.show');
  check(await page.locator('#setup [data-k="level"]').count() === 3 && await page.locator('#setup [data-k="mode"]').count() === 2,
    'first visit: the New game box asks Players, level (Easy / Medium / Hard), colour');
  check(!/othello/i.test(await page.content()), 'game page: the brand name is nowhere');

  // ---- vs the computer: start, a move, its reply ----
  await page.click('#setup [data-k="mode"][data-v="cpu"]');
  await page.click('#setup [data-k="level"][data-v="easy"]');
  await page.click('#setup [data-k="you"][data-v="1"]');
  await page.click('#su-go');
  check(!(await page.isVisible('#setup')), 'Start closes the box');
  const b0 = await discs();
  check(b0.filter((v) => v === 1).length === 2 && b0.filter((v) => v === 2).length === 2 && b0[27] === 2 && b0[28] === 1,
    'start: 2 black, 2 white in the middle');
  check(JSON.stringify((await can()).sort((a, b) => a - b)) === JSON.stringify([19, 26, 37, 44]), 'start: dots on the 4 legal squares');
  check(/Your turn/.test(await turn()), 'turn line: Your turn');
  await page.click(sq(0), { force: true });
  check(/No flips/.test(await toast()) && (await save()).moves.length === 0, 'a tap on a square with no flips: a toast, no move');
  await page.click(sq(19));
  await page.waitForFunction(() => document.getElementById('board').dataset.moves === '2' && document.getElementById('board').dataset.busy === '0', null, { timeout: 10000 });
  const b1 = await discs(), s1 = await save();
  check(s1.moves[0] === 19 && b1[19] === 1 && s1.moves.length === 2, 'my move at d3 is saved, the computer replies');
  check(R.replay(s1.moves).b.join('') === b1.join(''), 'the board matches the rules after both moves');
  check(await page.evaluate((i) => document.querySelector('#board .sq.last').dataset.i === String(i), s1.moves[1]), 'last move: the red dot is on the computer\u2019s disc');
  check((await page.textContent('#sc-1')) === String(b1.filter((v) => v === 1).length) && (await page.textContent('#sc-2')) === String(b1.filter((v) => v === 2).length), 'score pills count the discs');
  check(/Your turn/.test(await turn()), 'back to Your turn');

  // ---- undo ----
  await page.click('#undo');
  await idle();
  check((await save()).moves.length === 0 && (await discs()).join('') === R.start().join(''), 'Undo vs the computer: back to before my move and its reply');
  await page.screenshot({ path: path.join(OUT, 'reversi-390-light-start.png') });

  // ---- Hints ----
  await page.click('#hints');
  check(!(await page.evaluate(() => document.getElementById('rv').classList.contains('hints'))) && (await page.getAttribute('#hints', 'aria-pressed')) === 'false', 'Hints off: no dots');
  await page.click('#hints');
  check(await page.evaluate(() => document.getElementById('rv').classList.contains('hints')), 'Hints on again');

  // ---- two players: Face-to-face, a pass ----
  const P = passGame();
  await fresh({ mode: 'two' }, P.before);
  check(await page.isVisible('#panel'), 'a saved game in progress opens paused');
  await page.click('#resume');
  check(await page.evaluate(() => document.documentElement.classList.contains('ftf-on')), 'two players: Face-to-face is on by default');
  await page.click(sq(P.i));
  await page.waitForFunction(() => document.getElementById('banner').classList.contains('show'), null, { timeout: 5000 }).catch(() => {});
  const ban = await page.textContent('#banner');
  check(new RegExp((P.pass === 1 ? 'Black' : 'White') + ' has no move: pass').test(ban), 'pass: the banner says who passes (' + ban + ')');
  await page.screenshot({ path: path.join(OUT, 'reversi-390-light-pass.png') });
  await idle();
  check(new RegExp((P.p === 1 ? 'Black' : 'White') + '\u2019s turn').test(await turn()) && !(await page.evaluate(() => document.getElementById('banner').classList.contains('show'))),
    'after the pass the same side plays again');
  await page.click('#undo');
  await idle();
  check((await save()).moves.length === P.before.length, 'Undo, two players: one move back');

  // ---- the end and Stats ----
  const E = endGame(5);
  const st0 = await stats();
  await fresh({ mode: 'two' }, E.moves.slice(0, -1));
  await page.click('#resume');
  await page.click(sq(E.moves[E.moves.length - 1]));
  await page.waitForSelector('#overlay.show', { timeout: 8000 });
  const r = E.result, want = r.winner ? (r.winner === 1 ? 'Black wins' : 'White wins') : 'Draw';
  check((await page.textContent('#ov-title')).includes(want) && (await page.textContent('#ov-text')).includes('Black ' + r.score[1] + ', White ' + r.score[2]),
    'the end: ' + want + ', Black ' + r.score[1] + ' White ' + r.score[2]);
  const st1 = await stats();
  check(st1 && st1.played === ((st0 && st0.played) || 0) + 1, 'Stats: one game played');
  await page.screenshot({ path: path.join(OUT, 'reversi-390-light-end.png') });
  await page.click('#ov-close');
  check((await page.isDisabled('#resign')) && /wins|Draw/.test(await turn()), 'See board: the result stays in the turn line');
  await page.goto(BASE + '#stats-reversi');   // stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-reversi', { timeout: 8000 }).catch(() => {});
  check((await page.textContent('#stats-reversi [data-field="played"] dd').catch(() => '')) === String(st1.played), 'Stats sheet: Reversi played ' + st1.played);

  // ---- resign vs the computer ----
  await fresh({ mode: 'cpu', level: 'medium', you: 2 });
  await page.waitForFunction(() => document.getElementById('board').dataset.moves === '1' && document.getElementById('board').dataset.busy === '0', null, { timeout: 10000 });
  check(/Your turn/.test(await turn()) && (await discs()).filter((v) => v === 1).length === 4, 'you play White: the computer opens as Black');
  await page.click('#resign');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')).includes('Computer wins'), 'resign: the computer wins');
  await page.click('#ov-close');

  // ---- the flip motion (Effects on, normal motion) ----
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    ctx.on('request', (q) => requested.add(q.url()));
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errors.push(String(e)));
    await fresh({ mode: 'two' }, null, p2);
    await p2.click('#su-x').catch(() => {});
    await p2.click(sq(19));
    const anim = await p2.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList.contains('disc')).length);
    check(anim >= 2 && (await p2.getAttribute('#board', 'data-busy')) === '1', 'a move: the new disc drops in and the flipped one turns (' + anim + ' animations), the board waits');
    await p2.waitForFunction(() => document.getElementById('board').dataset.busy === '0', null, { timeout: 5000 });
    check(/White/.test(await p2.textContent('#turn')), 'after the flip: White\u2019s turn');
    await ctx.close();
  }

  // ---- light and dark, 390 and 320: fits, no zoom, tap size ----
  for (const scheme of ['light', 'dark']) {
    for (const W of [390, 320]) {
      const ctx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, hasTouch: true, colorScheme: scheme, reducedMotion: 'reduce' });
      ctx.on('request', (q) => requested.add(q.url()));
      const p3 = await ctx.newPage();
      p3.on('pageerror', (e) => errors.push(String(e)));
      await fresh({ mode: 'cpu', level: 'easy' }, [19, 18, 17], p3);
      await p3.click('#resume');
      await p3.waitForFunction(() => document.getElementById('board').dataset.moves === '4' && document.getElementById('board').dataset.busy === '0', null, { timeout: 10000 }).catch(() => {});
      const fit = await p3.evaluate(() => {
        const cs = [...document.querySelectorAll('#board .sq')].map((p) => p.getBoundingClientRect());
        const b = document.getElementById('board').getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, w: innerWidth, min: Math.min(...cs.map((r) => Math.min(r.width, r.height))),
          noZoom: document.getElementById('board').classList.contains('no-zoom'), theme: document.documentElement.dataset.theme,
          felt: getComputedStyle(document.querySelector('#board .sq')).backgroundColor, bottom: b.bottom };
      });
      check(fit.sw <= fit.w && fit.min >= 34 && fit.noZoom, `${scheme} ${W}px: no sideways scroll, squares ${fit.min.toFixed(0)} px, .no-zoom board`);
      check(fit.theme === scheme && fit.felt === (scheme === 'dark' ? 'rgb(42, 90, 65)' : 'rgb(63, 125, 92)'), `${scheme} ${W}px: the app theme is ${scheme}, felt ${fit.felt}`);
      await p3.screenshot({ path: path.join(OUT, `reversi-${W}-${scheme}.png`) });
      await ctx.close();
    }
  }

  // ---- Exit saves and pauses ----
  await fresh({ mode: 'two' }, [19]);
  await page.click('#resume');
  await page.click('[data-exit]');
  await page.waitForURL((u) => !u.pathname.includes('/games/'));
  check((await save()).paused === true, 'Exit: the game is saved paused');

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const mine = [...requested].filter((u) => u.startsWith(GAME));
  const notPrecached = mine.filter((u) => !precache.includes(u.split('?')[0]));
  check(mine.length >= 7 && notPrecached.length === 0, 'every Reversi file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '#board .sq'], [GAME + 'index.html', '#board .sq'], [BASE + '#categories', 'a.card[href="games/reversi/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await fresh({ mode: 'cpu', level: 'hard' });
  await page.click(sq(19));
  await page.waitForFunction(() => document.getElementById('board').dataset.moves === '2' && document.getElementById('board').dataset.busy === '0', null, { timeout: 15000 }).catch(() => {});
  check((await save()).moves.length === 2, 'offline: the Hard computer still plays');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed, ${passes} passed` : `\nALL PASSED (${passes} checks)`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
