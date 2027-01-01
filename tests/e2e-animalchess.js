// Browser test for Animal Chess: two players on one device and the computer. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORT=8790] node tests/e2e-animalchess.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const A = require('../games/animalchess/animalchess.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-animalchess');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/animalchess/';
const sq = (n) => (9 - +n.slice(1)) * 7 + 'abcdefg'.indexOf(n[0]);
const line = (s) => s.split(' ').map((m) => [sq(m.slice(0, 2)), sq(m.slice(2))]);

// Blue first. Red's Tiger walks a1-b1-c1-c2-c3 (the Wolf steps aside), then jumps the pool to take the Leopard on c7.
const JUMP = line('b8b7 c3d3 f8f7 a1b1 g9g8 b1c1 a9b9 c1c2 b9a9 c2c3 g8g9');
// A whole game for the win: Medium (Red) against Easy (Blue), from a fixed seed, ending in a den or all taken.
function winLine() {
  let seed = 5;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 6; k++) {
    const st = A.create();
    while (!st.result && st.moves.length < 240) {
      const r = A.think(st, { level: st.turn === 'r' ? 'medium' : 'easy', rand, depth: st.turn === 'r' ? 3 : 1 });
      A.move(st, r.f, r.t);
    }
    if (st.result && st.result.winner === 'r' && st.result.reason === 'den') return st.moves.map((m) => [m.f, m.t]);
  }
  throw new Error('no den win found');
}

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  { const st = A.create(); for (const m of JUMP) if (!A.move(st, m[0], m[1])) throw new Error('bad JUMP line at ' + m); }
  const WIN = winLine();
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  process.on('exit', () => { try { server.kill(); } catch (e) { /* gone */ } });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('og.animalchess.learn.v1', '1'));   // Learn to play has its own test (e2e-animalchess-learn.js)
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const tapOn = (p) => (i) => p.click(`.sq[data-i="${i}"]`);
  const tap = tapOn(page);
  const moves = async (p = page) => Number(await p.getAttribute('#board', 'data-moves'));
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.animalchess.v1')));
  const settings = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.animalchess.settings')));
  const turn = (p = page) => p.textContent('#turn');
  const ui = (f, p = page) => p.evaluate(f);
  const stats = () => page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('og.stats.v1') || 'null');
    return all && all.games.animalchess || null;
  });
  // Leave the game first: a game in progress saves itself on the way out (pause on hide), over the test's save.
  const putSave = async (p, mv, extra) => {
    await p.goto(BASE + 'credits.html');
    await p.evaluate((s) => localStorage.setItem('og.animalchess.v1', JSON.stringify(s)),
      Object.assign({ v: 1, mode: 'two', level: 'medium', you: 'r', ert: true, moves: mv, result: null, paused: false, rec: false }, extra || {}));
    await p.goto(GAME);
  };
  const inked = (p = page) => p.evaluate(() => {
    const c = document.getElementById('cv'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) n++;
    return n / (d.length / (4 * 97));
  });
  const playLine = async (list, p = page) => { for (const [f, t] of list) { await tapOn(p)(f); await tapOn(p)(t); } };

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  const card = 'a.card[href="games/animalchess/"]';
  check(await page.isVisible(card) && (await page.textContent(card + ' h3')) === 'Animal Chess' &&
    await page.evaluate((c) => { const g = document.querySelector(c).closest('[data-group]'); return g && g.dataset.group; }, card) === 'two' &&
    await page.locator(card + ' svg').count() === 1, 'menu: an Animal Chess card with its icon, in Two players');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');

  // ---- New game box on a first visit ----
  await page.click(card);
  await page.waitForSelector('.sq');
  check(await page.isVisible('#setup.show') && await page.getAttribute('#setup [data-v="two"]', 'aria-pressed') === 'true' &&
    !(await page.isVisible('#su-cpu')), 'first visit: the New game box opens, Two players picked');
  check(await page.getAttribute('#setup [data-k="ert"][data-v="1"]', 'aria-pressed') === 'true' &&
    (await page.textContent('#su-ert-note')).includes('main rule'), 'Elephant can take Rat: On by default, called the main rule');
  await page.click('#setup [data-v="cpu"]');
  const levels = await page.$$eval('#setup [data-k="level"]', (es) => es.map((e) => e.textContent));
  check(JSON.stringify(levels) === '["Easy","Medium","Hard"]' && await page.isVisible('#setup [data-k="you"][data-v="b"]') &&
    (await page.textContent('#setup [data-k="you"][data-v="b"]')) === 'Blue', 'vs computer: Easy, Medium, Hard (no Beginner), Red or Blue');
  await page.click('#setup [data-k="ert"][data-v="0"]');
  check((await page.textContent('#su-ert-note')).includes('may not take'), 'Off: the note says the Elephant may not take the Rat');
  await page.screenshot({ path: path.join(OUT, 'ac-setup-390.png') });
  await page.click('#setup [data-k="ert"][data-v="1"]');
  await page.click('#setup [data-v="two"]');
  await page.click('#su-go');
  check(!(await page.isVisible('#setup.show')) && (await page.textContent('#info')).startsWith('Two players.') &&
    (await page.textContent('#info')).includes('Elephant can take Rat: On.'), 'Start: two players, the option in the info line');
  check(await ui(() => window.AnimalChessUI.st.board.filter(Boolean).length) === 16 && await page.locator('.sq').count() === 63 &&
    (await turn()).includes('Blue to move'), '16 animals on 63 squares; Blue moves first');
  check(await inked() > 0.95, 'the board is drawn on the canvas');
  const cell = await page.$eval('.sq', (e) => e.getBoundingClientRect().width);
  check(cell >= 44, `squares are at least 44 px (${cell.toFixed(1)})`);
  check(await page.evaluate(() => document.getElementById('ac').classList.contains('ftf')) && await page.isVisible('#turn-top'),
    'Face-to-face is on by default: a turn line for the top player');
  check(await page.isDisabled('#undo') && await page.isDisabled('#resign') && await page.isDisabled('#pause'), 'Undo, Resign, Pause off before the first move');
  await page.screenshot({ path: path.join(OUT, 'ac-start-390.png') });

  // ---- pick, targets, refusals ----
  await tap(sq('a1'));
  check(await page.locator('.sq.sel').count() === 0, 'a Red animal cannot be picked on Blue\'s turn');
  await tap(sq('b8'));
  const want = A.targets(A.create(), sq('b8')).length;
  check(await page.locator('.sq.sel').count() === 1 && await page.locator('.sq.tgt').count() === want && want === 4,
    'the Blue Dog shows its 4 squares');
  await tap(sq('b6'));
  check(await moves() === 0 && (await page.textContent('.toast')).includes('Only the Rat may swim'), 'into the water: refused with a reason');
  await playLine(JUMP.slice(0, 2));
  check(await moves() === 2 && (await turn()).includes('Blue to move') && (await page.textContent('#say')).includes('Red Wolf to d3.'),
    'two moves played; the move is said');
  await page.screenshot({ path: path.join(OUT, 'ac-move-390.png') });

  // ---- threats: Off / Marks / Arrows (default Arrows) ----
  await playLine(JUMP.slice(2, 10));
  const st10 = A.replay(JUMP.slice(0, 10));
  const wantThr = [];
  for (let j = 0; j < 63; j++) if (A.side(st10.board[j]) === 'b' && A.attackers(st10.board, j, st10.opts).length) wantThr.push(j);
  const shown = () => page.$$eval('.sq.threat', (es) => es.map((e) => +e.dataset.i).sort((a, b) => a - b));
  check(wantThr.includes(sq('c7')) && JSON.stringify(await shown()) === JSON.stringify(wantThr) &&
    await page.getAttribute('#threat [data-t="arrows"]', 'aria-pressed') === 'true' &&
    (await page.getAttribute(`.sq[data-i="${sq('c7')}"]`, 'aria-label')).includes('can be taken'),
    'Arrows by default: the Blue Leopard the Tiger can jump to is marked and says "can be taken"');
  check((await turn()).includes(wantThr.length + ' in danger') && (await page.textContent('#say')).includes('Leopard on c7 by Tiger on c3'),
    'the turn line chip and the live region name the danger');
  check((await page.textContent('#legend')).includes('by this animal'), 'the legend explains the arrows');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'ac-threat-arrows-390.png') });
  await page.click('#threat [data-t="marks"]');
  check(JSON.stringify(await shown()) === JSON.stringify(wantThr) && !(await page.textContent('#legend')).includes('by this animal') &&
    (await settings()).threat === 'marks', 'Marks: the same marks, no arrows, saved');
  await page.screenshot({ path: path.join(OUT, 'ac-threat-marks-390.png') });
  await page.click('#threat [data-t="off"]');
  check(await page.locator('.sq.threat').count() === 0 && !(await turn()).includes('in danger'), 'Off: no marks, no chip');
  await page.reload(); await page.waitForSelector('.sq');
  await page.click('#resume');
  check(await page.getAttribute('#threat [data-t="off"]', 'aria-pressed') === 'true' && await page.locator('.sq.threat').count() === 0,
    'Threats Off stays after a reload');
  await page.click('#threat [data-t="arrows"]');

  // ---- a jump: the Tiger jumps the pool and takes the Leopard ----
  await playLine(JUMP.slice(10, 11));
  await page.waitForTimeout(350);
  await tap(sq('c3'));
  check(await page.locator(`.sq.tgt.cap.jump[data-i="${sq('c7')}"]`).count() === 1, 'the Tiger shows the jump to c7 as a take');
  await page.screenshot({ path: path.join(OUT, 'ac-jump-pick-390.png') });
  await tap(sq('c7'));
  const an = await ui(() => { const a = window.AnimalChessUI.anim; return a && { jump: a.jump, dur: a.dur }; });
  check(an && an.jump && an.dur === 620, 'the jump flies in an arc (620 ms)');
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT, 'ac-jump-air-390.png') });
  await page.waitForTimeout(900);
  check(await moves() === 12 && (await page.textContent('#say')).includes('Red Tiger takes Blue Leopard on c7.') &&
    await page.locator('#tray-bot canvas').count() === 1 && (await page.getAttribute('#tray-bot', 'aria-label')).includes('Blue Leopard') &&
    await ui(() => window.AnimalChessUI.anim) === null, 'the Leopard is taken, in Red\'s tray, said aloud; the motion ends: ' +
    [await moves(), await page.textContent('#say'), await page.locator('#tray-bot canvas').count(), JSON.stringify(await ui(() => window.AnimalChessUI.anim))].join(' | '));

  // ---- undo, rotate, face-to-face ----
  await page.click('#undo');
  check(await moves() === 11 && await page.locator('#tray-bot canvas').count() === 0, 'Undo takes back the jump');
  await page.click('#rotate');
  check(await page.getAttribute('#rotate', 'aria-pressed') === 'true' && await page.getAttribute('#ftf', 'aria-pressed') === 'false' &&
    await page.getAttribute('#board', 'data-flipped') === '0', 'Rotate and Face-to-face are one or the other; Red to move: Red at the bottom');
  await playLine([[sq('c3'), sq('c7')]]);
  await page.waitForTimeout(700);
  check(await page.getAttribute('#board', 'data-flipped') === '1' &&
    (await page.$eval(`.sq[data-i="${sq('g9')}"]`, (e) => e.style.top)).startsWith('88.8'), 'Rotate each turn: Blue to move sees Blue at the bottom');
  await page.click('#ftf');

  // ---- save, reopen paused ----
  await page.reload(); await page.waitForSelector('.sq');
  check(await page.isVisible('#panel') && await moves() === 12 && (await page.textContent('#pn-text')).includes('Move 13'),
    'reopening a game in progress opens it paused at the same move');
  check(await page.isDisabled('#undo'), 'no undo while paused');
  await page.click('#resume');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel') && (await save()).paused === true, 'P pauses (and is saved)');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#panel')), 'Esc resumes');

  // ---- a win: into the den ----
  await putSave(page, WIN.slice(0, -1));
  await page.waitForSelector('.sq');
  await page.click('#resume');
  const lastM = WIN[WIN.length - 1];
  check((await turn()).includes('Red to move'), 'one move from the end, Red to move: ' + (await turn()) + ' ' + WIN.length + ' ' + JSON.stringify(lastM));
  await tap(lastM[0]); await tap(lastM[1]);
  await page.waitForSelector('.fx-badge.ac-win', { timeout: 2000 }).catch(() => {});
  check(await page.locator('.fx-badge.ac-win').count() >= 1, 'a banner over the board: Into the den!');
  await page.waitForSelector('#overlay.show', { timeout: 4000 });
  let s = await stats();
  check((await page.textContent('#ov-title')) === 'Red wins' && (await page.textContent('#ov-text')).includes('walked into the Blue den') &&
    s && s.played === 1 && s.sums.red === 1 && s.best.all.score === WIN.length, 'Red walks into the Blue den: "Red wins", counted with its length');
  await page.screenshot({ path: path.join(OUT, 'ac-win-390.png') });
  await page.reload(); await page.waitForSelector('.sq');
  check((await turn()).includes('Red wins') && (await stats()).played === 1, 'a finished game reopens finished and is not counted twice');

  // ---- option Off: kept in the save and the settings, shown in How to play ----
  await page.click('#new');
  await page.click('#setup [data-k="ert"][data-v="0"]');
  await page.click('#su-go');
  check((await save()).ert === false && (await settings()).ert === false && (await page.textContent('#info')).includes('Elephant can take Rat: Off.') &&
    (await page.textContent('#ht-ert')).includes('Off (this game)'), 'Elephant can take Rat Off: saved with the game and the settings, in How to play');
  await tap(sq('b8')); await tap(sq('b7'));
  await page.reload(); await page.waitForSelector('.sq');
  check(await ui(() => window.AnimalChessUI.st.opts.ert) === false && await moves() === 1, 'the Off game reloads with the option Off');
  await page.click('#resume');
  // A draw offer, accepted.
  await page.click('#draw');
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')) === 'Draw' && s.played === 2 && s.sums.draws === 1, 'an accepted draw offer ends the game: draws 1');
  await page.click('#ov-close');
  await page.evaluate(() => { document.querySelector('.howto').open = true; });
  await page.locator('.howto').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, 'ac-howto-390.png') });

  // ---- against the computer: Easy, you are Red, the computer (Blue) opens ----
  const waitMoves = (n, ms = 6000, p = page) => p.waitForFunction((k) => +document.getElementById('board').dataset.moves === k, n, { timeout: ms });
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="easy"]'); await page.click('#setup [data-k="you"][data-v="r"]');
  await page.click('#setup [data-k="ert"][data-v="1"]');
  await page.click('#su-go');
  await waitMoves(1);
  check((await page.textContent('#info')).startsWith('Against the computer, Easy. You are Red.') && !(await page.$eval('#view', (e) => !e.hidden)) &&
    (await turn()).includes('You (Red) to move'), 'vs computer: Blue (the computer) moves first, then your turn');
  check([...requested].some((u) => u.endsWith('games/animalchess/animalchess-worker.js')), 'the computer runs in the Web Worker');
  await tap(sq('g3')); await tap(sq('g4'));
  await tap(sq('a1'));
  check(await page.locator('.sq.sel').count() === 0 || await moves() === 3, 'no picking while the computer thinks');
  await waitMoves(3);
  const sv = await save();
  check(sv.mode === 'cpu' && sv.level === 'easy' && sv.you === 'r' && sv.ert === true && (await turn()).includes('You (Red) to move'),
    'the computer replies; saved with mode, level, side and option');
  await page.click('#undo');
  check(await moves() === 1 && !(await ui(() => window.AnimalChessUI.thinking)), 'Undo takes your move and its reply');
  await tap(sq('g3')); await tap(sq('g4'));
  await page.click('#pause');
  await page.waitForTimeout(700);
  check(await moves() === 2 && await page.isVisible('#panel'), 'Pause stops the computer');
  await page.click('#resume');
  await waitMoves(3);
  check(true, 'Resume: the computer replies');
  await page.click('#draw');
  check((await page.textContent('.toast')).includes('says no'), 'an even position: the computer turns down a draw');
  await page.waitForTimeout(2400);
  await page.screenshot({ path: path.join(OUT, 'ac-cpu-390.png') });

  // ---- Hard, you are Blue: your move first, Blue at the bottom ----
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="hard"]'); await page.click('#setup [data-k="you"][data-v="b"]');
  await page.click('#su-go');
  check(await page.getAttribute('#board', 'data-flipped') === '1' && (await turn()).includes('You (Blue) to move') && await moves() === 0,
    'Hard, you are Blue: you move first, Blue at the bottom');
  await tap(sq('b8')); await tap(sq('b7'));
  await waitMoves(2, 4000);
  check((await turn()).includes('You (Blue) to move'), 'Hard replies in time');
  const set2 = await settings();
  check(set2.mode === 'cpu' && set2.level === 'hard' && set2.you === 'b', 'the New game box choices are kept');

  // ---- dark mode ----
  await page.evaluate(() => { document.querySelector('.howto').open = false; window.scrollTo(0, 0); });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(400);
  check(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark' &&
    await page.evaluate(() => getComputedStyle(document.body, '::before').backgroundColor) === 'rgb(22, 26, 20)', 'dark mode: a dark sage page');
  await page.screenshot({ path: path.join(OUT, 'ac-dark-390.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  // ---- 320 px: the box, a move, a jump, threats ----
  {
    const nc = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, hasTouch: true });
    await nc.addInitScript(() => localStorage.setItem('og.animalchess.learn.v1', '1'));   // Learn to play has its own test (e2e-animalchess-learn.js)
    const np = await nc.newPage();
    np.on('pageerror', (e) => errors.push(String(e)));
    np.on('dialog', (d) => d.accept());
    nc.on('request', (r) => requested.add(r.url()));
    await np.goto(GAME); await np.waitForSelector('.sq');
    check(await np.evaluate(() => { const r = document.querySelector('#setup .panel').getBoundingClientRect(); return r.left >= 0 && r.right <= 320; }) &&
      await np.isVisible('#setup [data-k="ert"][data-v="0"]'), '320 px: the New game box fits, with the option');
    await np.screenshot({ path: path.join(OUT, 'ac-setup-320.png') });
    await np.click('#su-go');
    const c320 = await np.$eval('.sq', (e) => e.getBoundingClientRect().width);
    check(c320 >= 44 && await np.evaluate(() => document.documentElement.scrollWidth <= 320) &&
      await np.evaluate(() => { const r = document.getElementById('threat').getBoundingClientRect(); return r.left >= 0 && r.right <= 320; }),
      `320 px: squares ${c320.toFixed(1)} px, no sideways scroll, the Threats switch fits`);
    await playLine(JUMP.slice(0, 2), np);
    check(await moves(np) === 2, '320 px: a move');
    await np.screenshot({ path: path.join(OUT, 'ac-move-320.png') });
    await playLine(JUMP.slice(2, 10), np);
    check(await np.locator(`.sq.threat[data-i="${sq('c7')}"]`).count() === 1, '320 px: threat marks');
    await np.waitForTimeout(400);
    await np.screenshot({ path: path.join(OUT, 'ac-threat-320.png') });
    await playLine(JUMP.slice(10, 11), np);
    await np.waitForTimeout(350);
    await tapOn(np)(sq('c3'));
    await np.screenshot({ path: path.join(OUT, 'ac-jump-pick-320.png') });
    await tapOn(np)(sq('c7'));
    await np.waitForTimeout(900);
    check(await moves(np) === 12 && await np.locator('#tray-bot canvas').count() === 1, '320 px: the jump takes the Leopard');
    await np.screenshot({ path: path.join(OUT, 'ac-jump-320.png') });
    await putSave(np, WIN);
    await np.waitForSelector('#overlay.show');
    await np.screenshot({ path: path.join(OUT, 'ac-win-320.png') });
    await np.emulateMedia({ colorScheme: 'dark' });
    await np.click('#ov-close');
    await np.screenshot({ path: path.join(OUT, 'ac-dark-320.png') });
    await nc.close();
  }

  // ---- reduced motion: each step lands at once; marks still show ----
  {
    const rc = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
    await rc.addInitScript(() => localStorage.setItem('og.animalchess.learn.v1', '1'));   // Learn to play has its own test (e2e-animalchess-learn.js)
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e)));
    rc.on('request', (r) => requested.add(r.url()));
    await rp.goto(GAME); await rp.waitForSelector('.sq');
    await putSave(rp, JUMP);
    await rp.waitForSelector('.sq');
    await rp.click('#resume');
    await tapOn(rp)(sq('c3')); await tapOn(rp)(sq('c7'));
    check(await ui(() => window.AnimalChessUI.anim, rp) === null && await moves(rp) === 12, 'reduced motion: the jump lands at once');
    await tapOn(rp)(sq('a9')); await tapOn(rp)(sq('b9'));
    check(await rp.locator('.sq.threat').count() === await ui(() => window.AnimalChessUI.marks.thr.length, rp), 'reduced motion: marks still show');
    await rp.screenshot({ path: path.join(OUT, 'ac-reduced-390.png') });
    await rc.close();
  }

  // ---- v1.354.0: a new game started while the winning move still slides: no late banner, no TypeError ----
  {
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
    await dc.addInitScript(() => localStorage.setItem('og.animalchess.learn.v1', '1'));
    const dp = await dc.newPage();
    const dErr = [];
    dp.on('dialog', (d) => d.accept());
    dp.on('pageerror', (e) => dErr.push(String(e)));
    dc.on('request', (r) => requested.add(r.url()));
    await dp.goto(GAME); await dp.waitForSelector('.sq');
    await putSave(dp, WIN.slice(0, -1));
    await dp.waitForSelector('.sq');
    await dp.click('#resume');
    const lm = WIN[WIN.length - 1];
    // One task: the winning move, then New game and Go before the slide ends (the banner waits for the slide).
    const mid = await dp.evaluate((m) => {
      const q = (i) => document.querySelector('.sq[data-i="' + i + '"]');
      q(m[0]).click(); q(m[1]).click();
      const sliding = !!window.AnimalChessUI.anim && !!window.AnimalChessUI.st.result;
      document.getElementById('new').click(); document.getElementById('su-go').click();
      return sliding && !window.AnimalChessUI.st.result && window.AnimalChessUI.st.moves.length === 0;
    }, lm);
    await dp.waitForTimeout(1800);
    check(mid && dErr.length === 0 && await dp.locator('.fx-badge.ac-win').count() === 0 && !(await dp.isVisible('#overlay.show')),
      'den win, then a new game before the slide ends: no late banner, no error' + (dErr.length ? ': ' + dErr.join(' | ') : '') + (mid ? '' : ' (not mid-slide)'));
    await dc.close();
  }

  // ---- every file precached, no outside requests ----
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...swText.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));
  for (const f of ['index.html', 'animalchess.css', 'animalchess.js', 'animalchess-draw.js', 'animalchess-ui.js', 'animalchess-worker.js']) {
    check(precache.includes(GAME + f), 'precached: ' + f);
  }

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.sq'], [GAME + 'index.html', '.sq'], [BASE + '#categories', card]]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.goto(GAME); await page.waitForSelector('.sq');
  await page.click('#resume').catch(() => {});
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="medium"]'); await page.click('#setup [data-k="you"][data-v="r"]');
  await page.click('#su-go');
  await waitMoves(1);
  check(await moves() === 1, 'offline: the computer moves (worker from the cache)');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
