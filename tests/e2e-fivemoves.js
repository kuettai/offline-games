// Browser test for Five Moves (two players, one device). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-fivemoves.js [outDir] [shotsDir]
// Works before the game is in the menu or PRECACHE: the service worker caches the
// page's files as they load (cache-first with fill), and the offline checks use that.
const path = require('path');
const fs = require('fs');
const { serveStatic } = require('./e2e-port');
const { chromium } = require('playwright');
const F = require('../games/fivemoves/fivemoves.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-fivemoves');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
const at = (r, c) => r * 5 + c;
// Deal U-31337: Player 1 starts and can walk the leader to the far home square in 3 of its moves.
const SEED = 31337;
const LINE = [[1, at(4, 2), at(3, 3)], [1, at(0, 0), at(2, 0)], [0, at(3, 3), at(2, 2)], [0, at(0, 2), at(1, 3)], [0, at(2, 2), at(0, 2)]];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  // F16: served from this process (no python child, no probe-then-bind race, no 800 ms guess at its start).
  const server = await serveStatic(path.dirname(ROOT));
  const PORT = server.port;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/fivemoves/';
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  let promptAnswer = '';
  page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept(promptAnswer) : d.accept()));

  const sq = (i) => page.click(`.sq[data-i="${i}"]`);
  const card = (side, slot) => page.click(`.card[data-side="${side}"][data-slot="${slot}"]`);
  const moves = async () => Number(await page.getAttribute('#board', 'data-moves'));
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.fivemoves.v1')));
  const band = () => page.textContent('#band');
  const stats = () => page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('og.stats.v1') || 'null');
    return all && all.games.fivemoves || null;
  });
  const play = async (st, [slot, f, t]) => { await card(st.turn, slot); await sq(f); await sq(t); F.move(st, slot, f, t); };

  // ---- the service worker first (from the menu), then the game ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  // F16: a wait on the state; 60 s only bounds it (the first install took over 15 s on a busy machine).
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 60000 });
  await page.goto(GAME);
  await page.waitForSelector('.sq .pc');
  check(await page.title() === 'Five Moves · Pip Games', 'game page loads');

  // ---- start: a fixed deal from its code ----
  promptAnswer = 'U-31337';
  await page.click('#enter');
  await page.waitForFunction(() => document.getElementById('code').textContent === 'U-31337');
  const st = F.create(SEED);
  check(await page.locator('#board .pc').count() === 10 && await page.locator('#board .pc.m').count() === 2,
    '10 pieces, 2 leaders');
  check((await band()).includes('Player ' + st.turn + '\u2019s turn') &&
    await page.locator('#band .mk.p' + st.turn).count() === 1, `turn band: "Player ${st.turn}'s turn" with its mark`);
  check(await page.locator('.sq.temple.t1[data-i="22"]').count() === 1 && await page.locator('.sq.temple.t2[data-i="2"]').count() === 1,
    'temples marked: Player 1 on c1 (bottom), Player 2 on c5 (top)');
  const hands = await page.$$eval('.card[data-slot]', (els) => els.map((e) => e.dataset.side + ':' + e.dataset.card).sort());
  const want = [...st.hands[1].map((c) => '1:' + c), ...st.hands[2].map((c) => '2:' + c)].sort();
  check(JSON.stringify(hands) === JSON.stringify(want) && await page.getAttribute('.card.spare', 'data-card') === st.spare,
    'cards dealt as the code says, spare beside the player to move');
  check(await page.isDisabled('#undo') && await page.isDisabled('#resign') && await page.isDisabled('#pause'),
    'Undo, Resign, Pause off before the first move');
  const sqW = await page.$eval('.sq', (e) => e.getBoundingClientRect().width);
  check(sqW >= 44, `squares are at least 44px (${sqW.toFixed(1)})`);
  await page.screenshot({ path: path.join(OUT, 'fm-start.png') });

  // ---- select, targets, illegal move ----
  await sq(at(0, 0));
  check(await page.locator('.sq.sel').count() === 0, 'a Player 2 piece cannot be picked on Player 1\'s turn');
  await card(1, 1); await sq(at(4, 2));
  const tg = F.targets(st, 1, at(4, 2)).sort((a, b) => a - b);
  const shown = (await page.$$eval('.sq.tgt', (els) => els.map((e) => +e.dataset.i))).sort((a, b) => a - b);
  check(JSON.stringify(tg) === JSON.stringify(shown) && await page.locator('.card.sel').count() === 1,
    `card + leader show exactly the ${tg.length} legal squares`);
  await page.screenshot({ path: path.join(OUT, 'fm-targets.png') });
  await sq(at(2, 4));
  check(await moves() === 0 && (await page.textContent('.toast')).includes('Not a legal move'),
    'an illegal square is refused with a message; nothing moves');
  await card(2, 0);
  check(await moves() === 0 && await page.isVisible('#zoom') && (await page.textContent('#zm-text')).includes('Player 1\u2019s turn') &&
    (await page.textContent('#zm-title')) === F.card(st.hands[2][0]).name && await page.locator('#zm-pat .mv').count() === F.card(st.hands[2][0]).m.length,
    'Player 2\'s card cannot be used on Player 1\'s turn: it opens big instead (FM-1)');
  await page.click('#zm-close');
  check(!(await page.isVisible('#zoom')), 'Close shuts the big card');
  await page.click('.card.spare');
  check(await page.isVisible('#zoom') && (await page.textContent('#zm-text')).includes('spare'), 'the spare card opens big too');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#zoom')) && await moves() === 0, 'Esc shuts the big card');

  // ---- a short legal game, part 1 (piece first, then card) ----
  await page.click('.card.sel').catch(() => {});  // clear any card
  await sq(at(4, 2));
  const both = await page.locator('.sq.tgt').count();
  check(both >= tg.length, 'piece first: targets from both cards together');
  await card(1, 1); await sq(at(3, 3)); F.move(st, 1, at(4, 2), at(3, 3));
  check(await moves() === 1 && (await band()).includes('Player 2') && await page.locator('.sq.last').count() === 2,
    'move 1 played; last move marked on both squares; Player 2\'s turn');
  check(await page.getAttribute(`.card[data-side="1"][data-slot="1"]`, 'data-card') === st.hands[1][1] &&
    await page.getAttribute('.card.spare', 'data-card') === st.spare && st.spare === F.create(SEED).hands[1][1],
    'the used card goes to the middle, the spare comes to the mover');
  await play(st, LINE[1]);
  check(await moves() === 2, 'move 2 (Player 2, mirrored card) played');

  // ---- undo ----
  await page.click('#undo');
  check(await moves() === 1 && (await band()).includes('Player 2') && await page.textContent(`.sq[data-i="${at(0, 0)}"]`) !== null &&
    await page.locator(`.sq[data-i="${at(0, 0)}"] .pc.p2`).count() === 1, 'Undo takes the move back');
  await page.click('#undo');
  check(await moves() === 0 && (await save()).moves.length === 0 && await page.locator(`.sq[data-i="22"] .pc.m.p1`).count() === 1,
    'Undo works more than once and is saved');
  F.undo(st); F.undo(st);
  await play(st, LINE[0]); await play(st, LINE[1]);

  // ---- face-to-face: top cards and the top player's words upside down ----
  // Face-to-face is ON by default (v1.22.0): set it, do not toggle it blind.
  const ftf = async (on) => { if ((await page.getAttribute('#ftf', 'aria-pressed') === 'true') !== on) await page.click('#ftf'); };
  await ftf(true);
  const topCard = await page.$eval('#hand-top .card[data-slot="0"]', (e) => getComputedStyle(e).transform);
  const botCard = await page.$eval('#hand-bot .card[data-slot="0"]', (e) => getComputedStyle(e).transform);
  const topPiece = await page.$eval(`.sq[data-i="${at(0, 1)}"] .pc`, (e) => getComputedStyle(e).transform);
  check(await page.getAttribute('#ftf', 'aria-pressed') === 'true' && topCard.startsWith('matrix(-1') && botCard === 'none' &&
    topPiece.startsWith('matrix(-1'), 'Face-to-face: the top player\'s cards and pieces are drawn turned round');
  await play(st, LINE[2]);
  const bandTop = await page.$eval('#band > span', (e) => getComputedStyle(e).transform);
  check((await band()).includes('Player 2') && bandTop.startsWith('matrix(-1'), 'Face-to-face: on the top player\'s turn the turn words face them');
  await page.screenshot({ path: path.join(OUT, 'fm-ftf.png') });
  await ftf(false);

  // ---- rotate each turn ----
  await page.click('#rotate');
  check(await page.getAttribute('#board', 'data-flipped') === '1' && await page.getAttribute('#hand-bot', 'data-side') === '2' &&
    await page.getAttribute('.sq:first-child', 'data-i') === '24', 'Rotate each turn: Player 2 to move sees the board from their side');
  await page.click('#rotate');
  check(await page.getAttribute('#rotate', 'aria-pressed') === 'false' && await page.getAttribute('#board', 'data-flipped') === '0', 'Rotate off again');

  // ---- save, reopen paused ----
  await page.reload();
  await page.waitForSelector('.sq .pc');
  check(await page.isVisible('#panel') && await moves() === 3 && (await page.textContent('#pn-text')).includes('Move 4'),
    'reopening a game in progress opens it paused at the same move');
  check(await page.textContent('#code') === 'U-31337', 'the deal code is kept');
  await card(2, 0).catch(() => {});
  check(await page.locator('.card.sel').count() === 0 && await page.isDisabled('#undo'), 'no play or undo while paused');
  await page.click('#resume');
  check(!(await page.isVisible('#panel')), 'Resume carries on');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel') && (await save()).paused === true, 'P pauses (and is saved)');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#panel')), 'Esc resumes');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  check(await page.isVisible('#panel'), 'hiding the page pauses the game');
  await page.evaluate(() => { delete document.hidden; });
  await page.click('#resume');

  // ---- to the win: Player 1's leader walks onto Player 2's home square ----
  await play(st, LINE[3]);
  await play(st, LINE[4]);
  await page.waitForSelector('#overlay.show');
  let s = await stats();
  check((await page.textContent('#ov-title')) === 'Player 1 wins' && await page.locator('#ov-title .mk.p1').count() === 1 &&
    (await page.textContent('#ov-text')).includes('Reached the home square'), 'win banner: "Player 1 wins" with the circle mark, "Reached the home square"');
  check(s && s.played === 1 && s.sums.p1 === 1 && s.sums.p2 === 0 && s.best.all.score === 5, 'stats: played 1, Player 1 wins 1, longest game 5');
  check(await page.isDisabled('#undo') && await page.isDisabled('#draw'), 'no undo after the game is over');
  await page.screenshot({ path: path.join(OUT, 'fm-win.png') });
  await page.reload();
  await page.waitForSelector('.sq .pc');
  check((await band()).includes('Player 1 wins') && (await stats()).played === 1, 'a finished game reopens finished and is not counted twice');

  // ---- new game, resign; then a draw ----
  await page.click('#new');
  check(await moves() === 0 && await page.textContent('#code') !== 'U-31337' && /^U-\d{5}$/.test(await page.textContent('#code')),
    'New starts a fresh random deal');
  const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem('og.fivemoves.v1')));
  const g2 = F.create(st2.seed), m2 = F.legal(g2)[0];
  await card(g2.turn, m2.slot); await sq(m2.f); await sq(m2.t);
  await page.click('#resign');  // dialogs are accepted: the player to move resigns
  await page.waitForSelector('#overlay.show');
  s = await stats();
  const resigner = F.other(g2.turn);
  check((await page.textContent('#ov-title')) === `Player ${F.other(resigner)} wins` && s.played === 2 && s.sums['p' + F.other(resigner)] >= 1,
    'resign ends the game for the other player; stats played 2');
  await page.click('#ov-new');
  const g3 = F.create((await save()).seed), m3 = F.legal(g3)[0];
  await card(g3.turn, m3.slot); await sq(m3.f); await sq(m3.t);
  await page.click('#draw');
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')) === 'Draw' && s.played === 3 && s.sums.draws === 1, 'a draw offer accepted: draws 1, played 3');
  await page.click('#ov-close');

  // ---- vs Computer (v1.294.0): Easy; its reply after a pause, input locked, undo, reload keeps the mode, a game to the end ----
  const s0 = await stats();
  const myTurn = () => page.waitForFunction(() => document.getElementById('board').dataset.turn === '1' ||
    document.getElementById('overlay').classList.contains('show'), null, { timeout: 5000 });
  // One move for you, picked in the page by the computer's own code at Normal (card first, so a square is never ambiguous).
  const mine = async () => {
    const m = await page.evaluate(() => {
      const g = JSON.parse(localStorage.getItem('og.fivemoves.v1')), st = FiveMoves.replay(g.seed, g.moves);
      return st.turn === 1 && !st.result ? FiveMovesAI.pick(st, 'normal') : null;
    });
    if (!m) return false;
    await card(1, m.slot);
    if (m.pass) await page.click('#pass'); else { await sq(m.f); await sq(m.t); }
    return true;
  };
  await page.click('#m-easy');
  await myTurn();
  check((await band()).includes('Your turn') && (await save()).cpu === 'easy' &&
    (await page.getAttribute('#hand-top', 'aria-label')).includes('computer'), 'vs Computer: your turn; the top cards are the computer\u2019s');
  const n0 = await moves();
  await mine();
  check((await band()).includes('thinking') && await moves() === n0 + 1, 'after your move: the computer is thinking');
  await sq(12);
  check((await page.textContent('.toast')).includes('computer is moving'), 'a tap during its turn is refused');
  await myTurn();
  check(await moves() === n0 + 2 && (await band()).includes('Your turn'), 'the computer replied after a short pause');
  await page.click('#undo');
  await myTurn();
  check(await moves() === n0 && (await band()).includes('Your turn'), 'undo takes back your move and its reply');
  await mine(); await myTurn();
  await page.reload(); await page.waitForSelector('.sq .pc');
  if (await page.isVisible('#panel')) await page.click('#resume');
  check((await band()).includes('Your turn') && (await save()).cpu === 'easy', 'reload: still vs Computer, your turn');
  for (let k = 0; k < 80 && !(await page.isVisible('#overlay.show')); k++) { await mine(); await myTurn(); }
  await page.waitForSelector('#overlay.show', { timeout: 5000 });
  s = await stats();
  check(s.sums.cpuEasy === 1 && s.sums.p1 === s0.sums.p1 && s.sums.p2 === s0.sums.p2 && /You win|Computer wins/.test(await page.textContent('#ov-title')),
    'a game vs Computer ends and counts as cpuEasy, not as Player 1 / 2 wins');
  await page.click('#ov-close');
  await page.click('#m-two');
  check((await band()).includes('Player') && !(await save()).cpu, 'back to 2 players');

  // ---- no external requests ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const sizes = ['index.html', 'fivemoves.css', 'fivemoves.js', 'fivemoves-ai.js', 'fivemoves-ui.js'].map((f) => fs.statSync(path.join(ROOT, 'games/fivemoves', f)).size);
  console.log('INFO size games/fivemoves: ' + sizes.reduce((a, b) => a + b, 0) + ' bytes (' + sizes.join(' + ') + ')');

  // ---- screenshots: start, mid (highlighted moves), win; light + dark; 390 and 320 ----
  const mid = F.create(SEED);
  for (const mv of LINE.slice(0, 2)) F.move(mid, ...mv);
  const saves = {
    start: { code: 'U-31337', seed: SEED, moves: [], result: null, paused: false, rec: false },
    mid: { code: 'U-31337', seed: SEED, moves: LINE.slice(0, 2), result: null, paused: false, rec: false },
    win: { code: 'U-31337', seed: SEED, moves: LINE, result: { winner: 1, reason: 'temple' }, paused: false, rec: false }
  };
  // Each shot opens a fresh page with its save put in place before the game's scripts run
  // (a reload would let the old page's pause-on-hide write over it).
  for (const w of [390, 320]) {
    for (const scheme of ['light', 'dark']) {
      for (const [name, sv] of Object.entries(saves)) {
        const pg = await context.newPage();
        await pg.setViewportSize({ width: w, height: w === 390 ? 844 : 640 });
        await pg.emulateMedia({ colorScheme: scheme });
        await pg.addInitScript((v) => {
          localStorage.setItem('og.fivemoves.v1', v);
          localStorage.setItem('og.fivemoves.settings', '{}');
          localStorage.setItem('og.fx.v1', '{"on":false}');
        }, JSON.stringify(sv));
        await pg.goto(GAME);
        await pg.waitForSelector('.sq .pc');
        if (name === 'mid') {
          if (await pg.isVisible('#panel')) await pg.click('#resume');
          await pg.click('.card[data-side="1"][data-slot="0"]');
          await pg.click(`.sq[data-i="${at(3, 3)}"]`);
        }
        if (name === 'win') {
          await pg.waitForSelector('#overlay.show');
          await pg.screenshot({ path: path.join(SHOTS, `fivemoves-win-banner-${scheme}-${w}.png`) });
          await pg.click('#ov-close');
          await pg.evaluate(() => window.scrollTo(0, 0));
        }
        await pg.screenshot({ path: path.join(SHOTS, `fivemoves-${name}-${scheme}-${w}.png`) });
        const over = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        check(!over, `${name} ${scheme} ${w}px: no sideways scroll`);
        if (name === 'start' && scheme === 'light') {
          const pat = await pg.evaluate(() => Math.round(document.querySelector('#hand-bot .card .pat').getBoundingClientRect().width));
          check(pat >= 55, `${w}px: a hand card's move picture is ${pat}px wide (FM-1: 55+)`);
        }
        await pg.close();
      }
    }
  }
  await page.evaluate(() => localStorage.removeItem('og.fx.v1'));

  // ---- offline (the game was cached as it loaded) ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const url of [GAME, GAME + 'index.html']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('.sq .pc', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.click('#new');
  const g4 = F.create((await save()).seed), m4 = F.legal(g4)[0];
  await card(g4.turn, m4.slot); await sq(m4.f); await sq(m4.t);
  check(await moves() === 1, 'offline: a move can be played');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
