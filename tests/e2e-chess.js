// Browser test for Chess. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-chess.js [outDir]
// Categories card, New game box, two players (moves, dots, illegal move, castling by the rook, promotion pick,
// checkmate, stats), Face-to-face and Rotate, pause + reload, the computer (Easy reply, Undo, playing Black,
// Hard in time), Shuffled start, resign and draw, Exit, 390 and 320 px, dark, offline, no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-chess');
const SUB = '/' + path.basename(ROOT) + '/';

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
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/chess/';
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
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.chess.v1')));
  const nMoves = (page) => page.evaluate(() => ChessUI.g.moves.length);
  const move = async (page, a, z) => { await page.click(`.sq[data-sq="${a}"]`); await page.click(`.sq[data-sq="${z}"]`); };
  const moves = async (page, list) => { for (const t of list.split(' ')) await move(page, t.slice(0, 2), t.slice(2, 4)); };
  const piece = (page, sq) => page.evaluate((s) => { const u = document.querySelector(`.sq[data-sq="${s}"] use`); return u ? u.getAttribute('href') + (u.closest('svg').classList.contains('b') ? ':b' : ':w') : ''; }, sq);
  const setup = async (page, picks) => {
    if (!(await page.isVisible('#setup'))) await page.click('#new');
    for (const [k, v] of picks) await page.click(`#setup .seg .btn[data-k="${k}"][data-v="${v}"]`);
    await page.click('#su-go');
  };
  const waitMoves = (page, n, ms) => page.waitForFunction((n) => ChessUI.g.moves.length >= n && !ChessUI.thinking, n, { timeout: ms || 8000 }).then(() => true, () => false);
  const putSave = (page, s) => page.evaluate((s) => localStorage.setItem('og.chess.v1', JSON.stringify(s)), s);

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    check(await page.locator('#mine-list a[href="games/chess/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/chess/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Chess') && await card.locator('svg').count() > 0,
      'Categories has a Chess card with its icon');
    await page.goto(GAME + 'index.html');
    await page.waitForSelector('#board');
    await page.goto(GAME);
    await page.waitForSelector('#board .sq');
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- first visit: the New game box ----
    check(await page.isVisible('#setup'), 'first visit opens the New game box');
    check(await page.isHidden('#su-cpu'), 'level and colour only show for the computer');
    await page.click('#setup .btn[data-k="mode"][data-v="cpu"]');
    check(await page.isVisible('#su-cpu'), 'The computer shows level and colour');
    await page.screenshot({ path: path.join(OUT, 'setup-390.png') });
    await page.click('#setup .btn[data-k="mode"][data-v="two"]');
    await page.click('#su-go');
    check(await page.isHidden('#setup') && await page.locator('.sq use').count() === 32, 'two players: 32 pieces');
    check(await piece(page, 'e1') === '#cp-k:w' && await piece(page, 'd8') === '#cp-q:b', 'pieces on their squares (our own SVG)');

    // ---- two players: dots, an illegal move, a game ----
    await page.click('.sq[data-sq="e2"]');
    check(await page.locator('.sq.tgt').count() === 2 && await page.locator('.sq.sel[data-sq="e2"]').count() === 1, 'a pawn shows 2 dots');
    await page.click('.sq[data-sq="e5"]');
    check(await nMoves(page) === 0 && (await page.textContent('.toast')).includes('Not a legal move'), 'illegal move refused');
    await moves(page, 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6');
    check((await page.textContent('#turn')).includes('White to move'), 'turn line: White to move');
    check(await page.locator('.sq.last').count() === 2, 'last move marked on two squares');
    await page.screenshot({ path: path.join(OUT, 'two-390.png') });
    await move(page, 'h5', 'f7');
    check(await page.waitForSelector('#overlay.show', { timeout: 4000 }).then(() => true, () => false), 'checkmate dialog');
    check((await page.textContent('#ov-title')) === 'White wins' && (await page.textContent('#ov-text')).includes('Checkmate'), 'White wins by checkmate');
    check((await page.evaluate(() => [...document.querySelectorAll('#moves li')].map((l) => l.textContent).join(' '))) === '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#', 'move list');
    let st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.chess);
    check(st && st.played === 1 && st.sums.white === 1, 'stats: 1 game, a White win');
    await page.screenshot({ path: path.join(OUT, 'mate-390.png') });
    await page.click('#ov-close');

    // ---- Face-to-face (on by default) and Rotate ----
    await setup(page, [['mode', 'two'], ['shuffle', '0']]);
    check(await page.evaluate(() => document.getElementById('ch').classList.contains('ftf')) && await page.isVisible('#turn-top'), 'Face-to-face is on by default');
    check(await page.evaluate(() => getComputedStyle(document.querySelector('.sq[data-sq="e8"] .pc')).transform !== 'none' &&
      getComputedStyle(document.querySelector('.sq[data-sq="e1"] .pc')).transform === 'none'), 'Face-to-face: Black pieces upside down');
    await page.click('#rotate');
    await move(page, 'e2', 'e4');
    check(await page.getAttribute('#board', 'data-flipped') === '1' && await page.isHidden('#turn-top'), 'Rotate: the board turns for Black');
    await page.click('#ftf');
    check(await page.getAttribute('#board', 'data-flipped') === '0', 'Face-to-face back on: board fixed');

    // ---- castling by tapping the rook ----
    await moves(page, 'e7e5 g1f3 b8c6 f1c4 g8f6');
    await page.click('.sq[data-sq="e1"]');
    check(await page.locator('.sq.tgt[data-sq="g1"]').count() === 1 && await page.locator('.sq.tgt[data-sq="h1"]').count() === 1, 'castle: g1 and the rook are marked');
    await page.click('.sq[data-sq="h1"]');
    check(await piece(page, 'g1') === '#cp-k:w' && await piece(page, 'f1') === '#cp-r:w', 'castled: king g1, rook f1');
    check((await page.textContent('#moves')).includes('O-O'), 'move list says O-O');

    // ---- Undo (two players: one move a tap) ----
    await page.click('#undo');
    check(await nMoves(page) === 6 && await piece(page, 'e1') === '#cp-k:w', 'Undo takes back one move');

    // ---- promotion: pick a knight ----
    await page.goto(BASE);   // leaving saves the game; write the test save after that
    await putSave(page, { v: 1, mode: 'two', level: 'medium', you: 'w', n: null, moves: 'a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 b8c6'.split(' '), result: null, paused: true });
    await page.goto(GAME);
    await page.waitForSelector('#board .sq');
    check(await page.evaluate(() => ChessUI.paused) && await page.isVisible('#panel'), 'a saved game opens paused');
    await page.click('#resume');
    await move(page, 'b7', 'a8');
    check(await page.isVisible('#promo') && await page.locator('#promo-row .btn').count() === 4, 'promotion: pick one of 4 pieces');
    check(await page.evaluate(() => getComputedStyle(document.getElementById('promo')).transform === 'none'), 'promotion box faces White');
    await page.screenshot({ path: path.join(OUT, 'promo-390.png') });
    await page.click('#promo-row .btn[data-p="n"]');
    check(await piece(page, 'a8') === '#cp-n:w' && (await page.textContent('#moves')).includes('bxa8=N'), 'promoted to a knight');

    // ---- pause, reload, P / Esc ----
    await page.keyboard.press('p');
    check(await page.isVisible('#panel') && (await saved(page)).paused === true, 'P pauses and saves');
    await page.reload();
    await page.waitForSelector('#board .sq');
    check(await page.isVisible('#panel') && await nMoves(page) === 9, 'reload: still paused, 9 moves');
    await page.keyboard.press('Escape');
    check(await page.isHidden('#panel'), 'Esc resumes');

    // ---- resign and draw (two players) ----
    await page.click('#resign');
    check((await page.textContent('#ov-title')) === 'White wins' && (await page.textContent('#ov-text')).includes('Black resigned'), 'Black resigns');
    await page.click('#ov-close');
    await setup(page, [['mode', 'two']]);
    await move(page, 'e2', 'e4');
    await page.click('#draw');
    check((await page.textContent('#ov-title')) === 'Draw' && (await page.textContent('#ov-text')).includes('Draw agreed'), 'draw agreed');
    await page.click('#ov-close');

    // ---- the computer ----
    await setup(page, [['mode', 'cpu'], ['level', 'easy'], ['you', 'w'], ['shuffle', '0']]);
    check(await page.isHidden('#view') && (await page.textContent('#info')).includes('Easy'), 'computer game: no view row, info says Easy');
    await move(page, 'e2', 'e4');
    check(await waitMoves(page, 2), 'the computer replies');
    check((await page.textContent('#turn')).includes('You (White) to move'), 'turn line: You (White) to move');
    await page.click('#undo');
    check(await nMoves(page) === 0 && !(await page.evaluate(() => ChessUI.thinking)), 'Undo takes back your move and its reply');
    await move(page, 'd2', 'd4');
    check(await waitMoves(page, 2), 'the computer replies again');
    await page.screenshot({ path: path.join(OUT, 'cpu-390.png') });
    // Playing Black: the computer opens, the board is turned.
    await setup(page, [['mode', 'cpu'], ['level', 'medium'], ['you', 'b']]);
    check(await waitMoves(page, 1), 'as Black: the computer moves first');
    check(await page.getAttribute('#board', 'data-flipped') === '1', 'as Black: Black at the bottom');
    // Pause while it thinks, then resume: it still moves.
    const before = await nMoves(page);
    const legal = await page.evaluate(() => Chess.moves(ChessUI.g).map(Chess.token).filter((t) => t.length === 4)[0]);
    await move(page, legal.slice(0, 2), legal.slice(2));
    await page.click('#pause');
    check(!(await page.evaluate(() => ChessUI.thinking)) && await nMoves(page) === before + 1, 'pause stops the thinking');
    await page.click('#resume');
    check(await waitMoves(page, before + 2), 'resume: the computer moves');
    // Hard, in time.
    await setup(page, [['mode', 'cpu'], ['level', 'hard'], ['you', 'w']]);
    await move(page, 'e2', 'e4');
    const t0 = Date.now();
    check(await waitMoves(page, 2, 6000), 'Hard replies');
    check(Date.now() - t0 < 3000, 'Hard replies in under 3 s (' + (Date.now() - t0) + ' ms)');
    // The computer declines a draw in an even game.
    await page.click('#draw');
    check(!(await page.evaluate(() => ChessUI.g.result)) && (await page.textContent('.toast')).includes('says no'), 'the computer says no to a draw when even');
    await page.click('#resign');
    check((await page.textContent('#ov-title')) === 'Computer wins', 'resign: Computer wins');
    st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.chess);
    check(st.played === 4, 'stats: 4 games counted (' + st.played + ')');
    await page.click('#ov-close');

    // ---- Shuffled start ----
    await setup(page, [['mode', 'two'], ['shuffle', '1']]);
    const s = await saved(page);
    const row = await page.evaluate(() => Chess.fen(ChessUI.g.pos).split('/')[7].split(' ')[0]);
    const want = await page.evaluate((n) => Chess.shuffled(n).split('/')[7].split(' ')[0], s.n);
    check(typeof s.n === 'number' && s.n !== 518 && row === want, 'Shuffled start: saved number, its back row (' + row + ')');
    check((await page.textContent('#info')).includes('Shuffled start no. ' + s.n), 'info shows the Shuffled start number');
    await page.screenshot({ path: path.join(OUT, 'shuffled-390.png') });
    await setup(page, [['shuffle', '0']]);

    // ---- Exit ----
    await move(page, 'e2', 'e4');
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('/chess/games/chess') && !u.pathname.endsWith('games/chess/'), { timeout: 5000 }).catch(() => {});
    check(!page.url().includes('games/chess'), 'Exit opens the menu');
    const ex = await saved(page);
    check(ex.moves.length === 1 && ex.moves[0] === 'e2e4', 'Exit keeps the game');
    await context.close();

    // ---- 390 and 320 px ----
    for (const W of [390, 320]) {
      const { context: c3, page: p3 } = await newPage(W, { viewport: { width: W, height: W === 320 ? 568 : 844 } });
      await p3.goto(GAME);
      await p3.waitForSelector('#board .sq');
      await p3.click('#su-go');
      const box = await p3.evaluate(() => {
        const r = document.getElementById('board').getBoundingClientRect(), t = document.querySelector('.tools').getBoundingClientRect();
        return { l: r.left, r: r.right, w: r.width, h: r.height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, tr: t.right };
      });
      check(box.l >= 0 && box.r <= W && box.sw <= box.cw && box.tr <= W, `${W} px: board and buttons fit, no sideways scroll`);
      check(Math.abs(box.h - box.w) < 1.5 && box.w / 8 >= 36, `${W} px: square board, squares >= 36 px (${(box.w / 8).toFixed(1)})`);
      check(await p3.evaluate(() => getComputedStyle(document.getElementById('board')).touchAction) === 'manipulation', `${W} px: .no-zoom board`);
      await move(p3, 'e2', 'e4');
      await p3.screenshot({ path: path.join(OUT, `play-${W}.png`) });
      if (W === 320) {
        await p3.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); });
        await p3.waitForTimeout(100);
        await p3.screenshot({ path: path.join(OUT, 'play-320-dark.png') });
        await p3.click('#new');
        await p3.screenshot({ path: path.join(OUT, 'setup-320-dark.png') });
      }
      await c3.close();
    }

    // ---- tablets (v1.218.1): the board fills the width or the height left after the buttons, no scroll ----
    for (const [W, H] of [[820, 1180], [1180, 820], [768, 1024], [1024, 768]]) {
      const { context: tc, page: tp } = await newPage(W, { viewport: { width: W, height: H } });
      await tp.goto(BASE + 'credits.html');
      await tp.evaluate(() => { localStorage.clear(); localStorage.setItem('og.chess.settings', JSON.stringify({ ftf: false, mode: 'two' })); });
      await tp.goto(GAME); await tp.waitForSelector('#board .sq');
      await tp.evaluate(() => document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show')));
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

    // ---- offline: stop the server, reload, play the computer from the cache ----
    {
      const { context: c4, page: p4 } = await newPage(390);
      await p4.goto(BASE);
      await p4.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await p4.goto(GAME);
      await p4.waitForSelector('#board .sq');
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('#board .sq', { timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof Chess === 'object' && !!window.ChessUI), 'offline: the game loads from the cache');
      await setup(p4, [['mode', 'cpu'], ['level', 'easy'], ['you', 'w']]);
      await move(p4, 'e2', 'e4');
      check(await waitMoves(p4, 2), 'offline: the computer (worker from the cache) replies');
      await c4.close();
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
  console.log(`e2e-chess: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
