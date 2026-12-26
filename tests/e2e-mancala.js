// Browser test for Mancala. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-mancala.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const S = require('../games/mancala/mancala.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-mancala');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.mancala.v1';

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
// A free port in E2E_PORTS (default 8700-8799), never 8765 (the local games app) or 8000.
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
// A finished game's move list (Easy vs Easy, seeded), for the end-of-game checks.
function endgame(seed) {
  let a = seed;
  const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const st = S.create();
  while (!st.result) S.move(st, S.ai(st, 'easy', r));
  return st;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/mancala/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  // Reduced motion: a sowing lands at once, so the board can be read right after a tap.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.mancala || null; });
  const counts = () => page.evaluate(() => [...document.querySelectorAll('#board [data-i]')].sort((a, b) => a.dataset.i - b.dataset.i).map((e) => +e.querySelector('.cnt').textContent));
  const turn = () => page.textContent('#turn');
  const toast = () => page.evaluate(() => (document.querySelector('.toast[role="status"]') || {}).textContent || '');
  const pit = (i) => `#board .pit[data-i="${i}"]`;
  const idle = () => page.waitForFunction(() => document.getElementById('board').dataset.busy === '0', null, { timeout: 8000 });
  // Leave the game first: a game page saves itself when it is hidden, which would undo the setup.
  const fresh = async (mode, moves) => {
    await page.goto(BASE + 'credits.html');
    await page.evaluate(([k, m, mv]) => {
      localStorage.setItem('og.mancala.settings', JSON.stringify({ ftf: true, mode: m }));
      if (mv) localStorage.setItem(k, JSON.stringify({ mode: m, moves: mv, result: null, paused: false, rec: false }));
      else localStorage.removeItem(k);
    }, [KEY, mode, moves || null]);
    await page.goto(GAME);
    await page.waitForSelector('#board .pit');
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // a new game's card is in Categories, not on the front page
  check(await page.isVisible('a.card[href="games/mancala/"]') &&
    (await page.evaluate(() => { const a = document.querySelector('a.card[href="games/mancala/"]'); const g = a && a.closest('[data-group]'); return g && g.dataset.group; })) === 'two',
    'menu: Mancala card in Categories, under Two players');
  await page.click('a.card[href="games/mancala/"]');
  await page.waitForSelector('#board .pit');

  // ---- the board ----
  check((await page.locator('#board .pit').count()) === 12 && (await page.locator('#board .store').count()) === 2, '12 pits and 2 stores');
  check(JSON.stringify(await counts()) === JSON.stringify([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]), '4 seeds in every pit, stores empty');
  check((await page.locator(pit(0) + ' .sd i').count()) === 4, 'a pit draws its 4 seeds');
  check(/Player 1.s turn/.test(await turn()), 'Player 1 starts: ' + await turn());
  check(await page.evaluate(() => document.documentElement.classList.contains('ftf-on')), 'two players: Face-to-face is on by default');
  const geo = await page.evaluate(() => {
    const b = (s) => document.querySelector(s).getBoundingClientRect();
    return { p0: b('.pit[data-i="0"]'), p5: b('.pit[data-i="5"]'), p12: b('.pit[data-i="12"]'), s6: b('.store[data-i="6"]'), s13: b('.store[data-i="13"]') };
  });
  check(geo.p0.x < geo.p5.x && geo.p0.y > geo.p12.y && Math.abs(geo.p12.x - geo.p0.x) < 2 && geo.s13.x < geo.p0.x && geo.s6.x > geo.p5.x,
    'layout: P1 row at the bottom left to right, pit 12 above pit 0, P2 store left, P1 store right');

  // ---- sowing, extra turn, wrong side ----
  await page.click(pit(2));             // 4 seeds: 3, 4, 5, store
  await idle();
  check(JSON.stringify(await counts()) === JSON.stringify([4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0]), 'pit 3 sown one seed a slot into the store');
  check(/Player 1.s turn/.test(await turn()) && /again/.test(await toast()), 'last seed in the store: Player 1 goes again: ' + await toast());
  await page.click(pit(9), { force: true });
  check(/Player 1.s turn/.test(await toast()) && (await save()).moves.length === 1, 'a pit on the other side is refused with a plain line');
  await page.click(pit(5));
  await idle();
  check(/Player 2.s turn/.test(await turn()) && JSON.stringify((await save()).moves) === JSON.stringify([2, 5]), 'turn passes; the save has the moves');
  // Undo (two players): one move.
  await page.click('#undo');
  check(JSON.stringify((await save()).moves) === JSON.stringify([2]) && /Player 1.s turn/.test(await turn()), 'Undo takes back one move');
  await page.click(pit(5));
  await idle();

  // ---- reopen paused, pause, keyboard ----
  await page.reload();
  await page.waitForSelector('#board .pit');
  check(await page.isVisible('#panel') && /Move 3\. Player 2 to play/.test(await page.textContent('#pn-text')), 'reopens paused: ' + await page.textContent('#pn-text'));
  await page.click('#resume');
  check(!(await page.isVisible('#panel')), 'Resume hides the panel');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel'), 'P pauses');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#panel')), 'Esc resumes');

  // ---- capture ----
  {
    // A position from real moves where Player 1 can capture: search a short game.
    let list = null;
    for (let s = 1; s < 400 && !list; s++) {
      let a = s; const r = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
      const st = S.create();
      for (let k = 0; k < 30 && !st.result && !list; k++) {
        if (st.turn === 1) {
          const c = S.legal(st).find((i) => { const t = S.clone(st); const m = S.move(t, i); return m.cap && !t.result && !m.extra; });
          if (c !== undefined) { list = { moves: st.moves.slice(), pit: c, after: (() => { const t = S.clone(st); const m = S.move(t, c); return { b: t.b, m }; })() }; break; }
        }
        S.move(st, S.ai(st, 'easy', r));
      }
    }
    await fresh('two', list.moves);
    await page.click('#resume');
    await page.click(pit(list.pit));
    await idle();
    check(JSON.stringify(await counts()) === JSON.stringify(list.after.b), `capture: pit ${list.after.m.cap.at} and across ${list.after.m.cap.from} go to the store (${list.after.m.cap.n} seeds)`);
    check(/took \d+ seeds/.test(await toast()), 'capture toast: ' + await toast());
    await page.screenshot({ path: path.join(OUT, 'mancala-390-capture.png') });
  }

  // ---- the end ----
  const end = endgame(42);
  await fresh('two', end.moves.slice(0, -1));
  await page.click('#resume');
  await page.click(pit(end.moves[end.moves.length - 1]));
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  const w = end.result.winner;
  check((await page.textContent('#ov-title')).includes(w ? 'Player ' + w + ' wins' : 'Draw') && (await page.textContent('#ov-text')).includes('Player 1: ' + end.result.score[1]),
    'end: ' + await page.textContent('#ov-title') + ' / ' + await page.textContent('#ov-text'));
  const st1 = await stats();
  check(st1 && st1.played === 1 && st1.best.two.score === Math.max(end.result.score[1], end.result.score[2]), 'Stats: one game, best seeds (two players)');
  await page.reload();
  await page.waitForSelector('#board .pit');
  check((await stats()).played === 1 && !(await page.isVisible('#panel')), 'a reload does not count the game twice or pause it');
  await page.screenshot({ path: path.join(OUT, 'mancala-390-end.png') });

  // ---- sowing animation (motion allowed) ----
  {
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'no-preference' });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => errors.push(String(e)));
    ctx2.on('request', (r) => requested.add(r.url()));
    await p2.goto(BASE + 'credits.html');
    await p2.evaluate(() => { localStorage.removeItem('og.mancala.v1'); localStorage.setItem('og.mancala.settings', JSON.stringify({ ftf: true, mode: 'two' })); });
    await p2.goto(GAME);
    await p2.waitForSelector('#board .pit');
    await p2.click('#board .pit[data-i="0"]');
    const mid = await p2.evaluate(() => ({ busy: document.getElementById('board').dataset.busy, n4: +document.querySelector('.pit[data-i="4"] .cnt').textContent,
      drop: !!document.querySelector('#board .drop') }));
    check(mid.busy === '1' && mid.n4 === 4, 'with motion: seeds drop one pit at a time (pit 4 not reached yet)');
    await p2.waitForFunction(() => document.getElementById('board').dataset.busy === '0', null, { timeout: 5000 });
    check(await p2.textContent('.pit[data-i="4"] .cnt') === '5' && !(await p2.locator('#board .drop').count()), 'with motion: the sowing ends on the real board');
    await ctx2.close();
  }

  // ---- vs computer ----
  await fresh('two');
  await page.click('#m-easy');
  check((await page.getAttribute('#m-easy', 'aria-pressed')) === 'true' && /Your turn/.test(await turn()) && !(await page.isVisible('#ftf')) &&
    !(await page.evaluate(() => document.documentElement.classList.contains('ftf-on'))), 'Computer: Easy: Your turn, no Face-to-face');
  await page.click(pit(0));             // 4 seeds to 1-4: the computer replies
  await page.waitForFunction(() => /Your turn/.test(document.getElementById('turn').textContent), null, { timeout: 15000 });
  await idle();
  const g1 = await save();
  check(g1.mode === 'easy' && g1.moves.length >= 2 && S.owner(g1.moves[1]) === 2, 'the computer played a pit on its side: ' + g1.moves);
  await page.click(pit(12), { force: true });
  check((await save()).moves.length === g1.moves.length, 'the computer\u2019s pits cannot be tapped');
  await page.click('#undo');
  check((await save()).moves.length === 0 && /Your turn/.test(await turn()), 'Undo takes back your move and the computer\u2019s reply');
  // Hard; the menu's Continue.
  await page.click('#m-hard');
  await page.click(pit(2));             // free turn, then pit 5
  await idle();
  await page.click(pit(5));
  await page.waitForFunction(() => /Your turn/.test(document.getElementById('turn').textContent), null, { timeout: 15000 });
  await idle();
  const g2 = await save();
  const rep = S.replay(g2.moves);
  check(g2.mode === 'hard' && rep.moves.length === g2.moves.length && rep.turn === 1, 'Hard: legal replies, back to you: ' + g2.moves);
  await page.screenshot({ path: path.join(OUT, 'mancala-390-hard.png') });
  // A finished game vs the computer counts as a win or a loss.
  {
    let a = 9; const r = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
    const st = S.create();
    while (!st.result) S.move(st, S.ai(st, st.turn === 1 ? 'hard' : 'easy', r));
    let cut = st.moves.length - 1;
    while (S.replay(st.moves.slice(0, cut)).turn !== 1) cut--;
    const mv = st.moves.slice(0, cut);
    await fresh('easy', mv);
    await page.click('#resume');
    // Play Hard's moves for "you" until the end (the computer answers on its own).
    for (let k = 0; k < 40; k++) {
      const s = await save();
      if (s.result) break;
      const now = S.replay(s.moves);
      if (now.result) break;
      if (now.turn === 1) await page.click(pit(S.ai(now, 'hard')));
      await page.waitForTimeout(150);
      await idle();
    }
    await page.waitForSelector('#overlay.show', { timeout: 10000 });
    const s = await stats(), fin = await save();
    check(s.played === 2 && (s.won === (fin.result.winner === 1 ? 1 : 0)) && s.best.easy && s.best.easy.score === fin.result.score[1],
      'vs computer: Stats has the game, ' + (fin.result.winner === 1 ? 'a win' : 'not a win') + ', your seeds ' + fin.result.score[1]);
  }
  await page.click('#ov-close');
  await page.click('#m-hard');
  await page.click(pit(0));
  await page.waitForFunction(() => /Your turn/.test(document.getElementById('turn').textContent), null, { timeout: 15000 });
  await page.goto(BASE);
  await page.waitForSelector('#continue', { timeout: 5000 }).catch(() => {});
  check((await page.textContent('#continue').catch(() => '')).includes('Mancala'), 'menu Continue lists Mancala');

  // ---- stats page ----
  await page.goto(BASE + '#stats-mancala');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-mancala');
  check((await page.textContent(`#stats-mancala [data-field="played"] dd`)) === '2', 'Stats page: Mancala played 2');

  // ---- 320 and 390: fits, no zoom, tap size ----
  for (const W of [390, 320]) {
    await page.setViewportSize({ width: W, height: 720 });
    await fresh('two');
    const fit = await page.evaluate(() => {
      const pits = [...document.querySelectorAll('#board .pit')].map((p) => p.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, w: innerWidth, minW: Math.min(...pits.map((r) => r.width)), minH: Math.min(...pits.map((r) => r.height)),
        noZoom: document.getElementById('board').classList.contains('no-zoom'), cnt: getComputedStyle(document.querySelector('.pit[data-i="9"] .cnt')).transform };
    });
    check(fit.sw <= fit.w && fit.minW >= 30 && fit.minH >= 60 && fit.noZoom, `${W}px: no sideways scroll, pits ${fit.minW.toFixed(0)} x ${fit.minH.toFixed(0)} px, .no-zoom board`);
    check(fit.cnt !== 'none', `${W}px: Face-to-face turns Player 2's numbers upside down`);
    await page.screenshot({ path: path.join(OUT, `mancala-${W}.png`), fullPage: true });
    await page.click('.howto summary');
    await page.screenshot({ path: path.join(OUT, `mancala-${W}-howto.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Exit saves and pauses ----
  await fresh('two', [0]);
  await page.click('#resume');
  await page.click('[data-exit]');
  await page.waitForURL((u) => !u.pathname.includes('/games/'));
  check((await save()).paused === true, 'Exit: the game is saved paused');

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '#board .pit'], [GAME + 'index.html', '#board .pit'], [BASE + '#categories', 'a.card[href="games/mancala/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await fresh('easy');
  await page.click(pit(1));
  await page.waitForFunction(() => /Your turn/.test(document.getElementById('turn').textContent) && document.getElementById('board').dataset.moves !== '0', null, { timeout: 15000 }).catch(() => {});
  check((await save()).moves.length >= 2, 'offline: the computer still plays');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
