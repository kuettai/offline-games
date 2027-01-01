// Browser test for Chinese chess: two players on one device (v1.3.0) and the computer (v1.65.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-xiangqi.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { lkClick, lkWait, lkOpen } = require('./e2e-looks-util');   // skins L1: look rows live in the Looks sheet
const X = require('../games/xiangqi/xiangqi.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-xiangqi');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/xiangqi/';
const at = (r, c) => r * 9 + c;

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const tap = (i) => page.click(`.pt[data-i="${i}"]`);
  const moves = async () => Number(await page.getAttribute('#board', 'data-moves'));
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.v1')));
  const turn = () => page.textContent('#turn');
  const stats = () => page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('og.stats.v1') || 'null');
    return all && all.games.xiangqi || null;
  });

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: every game's card is in Categories
  check(await page.isVisible('a.card[href="games/xiangqi/"]') &&
    (await page.textContent('a.card[href="games/xiangqi/"] h3')) === 'Chinese Chess' &&
    (await page.textContent('a.card[href="games/xiangqi/"] .sub')) === '象棋', 'menu has a Chinese Chess card with 象棋');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' (from sw.js) is installed');

  // ---- start ----
  await page.click('a.card[href="games/xiangqi/"]');
  await page.waitForSelector('.pt .pc');
  // ---- New game box on a first visit ----
  check(await page.isVisible('#setup.show') && await page.getAttribute('#setup [data-v="two"]', 'aria-pressed') === 'true' &&
    !(await page.isVisible('#su-cpu')), 'first visit: the New game box opens, Two players picked, no computer options');
  await page.click('#setup [data-v="cpu"]');
  check(await page.isVisible('#su-cpu') && await page.isVisible('#setup [data-v="hard"]') && await page.isVisible('#setup [data-k="you"][data-v="b"]'),
    'vs computer shows the level and the side');
  await page.click('#setup [data-v="two"]');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-setup.png') });
  await page.click('#su-go');
  check(!(await page.isVisible('#setup.show')) && await page.$eval('#view', (e) => !e.hidden) && (await page.textContent('#info')) === 'Two players.',
    'Start: two players, the view buttons show');
  check(await page.locator('#board .pc').count() === 32 && (await turn()).includes('Red to move'), 'starts with 32 pieces, "Red to move"');
  check(await page.textContent(`.pt[data-i="${at(9, 4)}"]`) === '帥' && await page.textContent(`.pt[data-i="${at(0, 4)}"]`) === '將',
    'red general 帥 at the bottom, black 將 at the top');
  check(await page.isDisabled('#undo') && await page.isDisabled('#resign') && await page.isDisabled('#pause'), 'Undo, Resign, Pause off before the first move');
  const pc = await page.$eval('.pt .pc', (e) => e.getBoundingClientRect().width);
  check(pc >= 32, `pieces are at least 32px (${pc.toFixed(1)})`);

  // ---- select, targets, illegal move ----
  await tap(at(0, 0));
  check(await page.locator('.pt.sel').count() === 0, 'a black piece cannot be picked on Red\'s turn');
  await tap(at(7, 1));
  const want = X.targets(X.create(), at(7, 1)).length;
  check(await page.locator('.pt.sel').count() === 1 && await page.locator('.pt.tgt').count() === want &&
    await page.locator(`.pt.tgt.cap[data-i="${at(0, 1)}"]`).count() === 1,
    `cannon shows its ${want} legal points, the horse behind the screen as a capture ring`);
  await tap(at(5, 5));
  check(await moves() === 0 && await page.locator('.pt.sel').count() === 0 && (await page.textContent('.toast')).includes('Not a legal move'),
    'an illegal move is refused with a message; nothing moves');
  await tap(at(9, 1)); await tap(at(8, 1));
  check(await moves() === 0, 'a horse cannot step straight ahead');

  // ---- a short game: central cannon takes the centre soldier, check ----
  const GAMELINE = [[at(7, 1), at(7, 4)], [at(0, 7), at(2, 6)], [at(9, 1), at(7, 2)], [at(3, 6), at(4, 6)], [at(9, 0), at(9, 1)],
    [at(0, 8), at(0, 7)], [at(9, 1), at(5, 1)], [at(2, 1), at(2, 4)], [at(7, 4), at(3, 4)]];
  for (const [f, t] of GAMELINE.slice(0, 2)) { await tap(f); await tap(t); }
  check(await moves() === 2 && (await turn()).includes('Red to move') && await page.locator('.pt.last').count() === 2,
    'two legal moves played; last move marked on both points');
  await page.click('#rotate');
  for (const [f, t] of GAMELINE.slice(2, 3)) { await tap(f); await tap(t); }
  const top = await page.$eval(`.pt[data-i="${at(0, 4)}"]`, (e) => e.style.top);
  check(await page.getAttribute('#board', 'data-flipped') === '1' && top === '90%' && (await turn()).includes('Black to move'),
    'Rotate each turn: Black to move sees the board turned (black general at the bottom)');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-rotated.png') });
  for (const [f, t] of GAMELINE.slice(3, 4)) { await tap(f); await tap(t); }
  check(await page.getAttribute('#board', 'data-flipped') === '0', 'Rotate: turns back for Red');
  await page.click('#rotate');
  for (const [f, t] of GAMELINE.slice(4, 8)) { await tap(f); await tap(t); }
  // XQ-1: Big pieces, open from the start: bigger characters, Black a solid dark disc; kept in settings.
  {
    const size = () => page.$eval('.board .pc', (e) => parseFloat(getComputedStyle(e).fontSize));
    const before = await size();
    await page.click('#bigpc');
    const after = await size();
    const bfill = await page.$eval('.board .pc.b', (e) => getComputedStyle(e).backgroundColor);
    const rfill = await page.$eval('.board .pc.r', (e) => getComputedStyle(e).backgroundColor);
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.settings')).big);
    check(await page.getAttribute('#bigpc', 'aria-pressed') === 'true' && after >= before * 1.25 && bfill !== rfill && kept === true,
      `Big pieces: characters ${before}px -> ${after}px, Black ${bfill} vs Red ${rfill}, kept (XQ-1)`);
    await page.screenshot({ path: path.join(OUT, 'xiangqi-big.png') });
    await page.click('#bigpc');
    check(await page.getAttribute('#bigpc', 'aria-pressed') === 'false' && await size() === before, 'Big pieces off: back to normal');
  }

  // ---- v1.111.0 threat marks (issue #25): Strong marks by default (Mine), the sheet Off / Mine / Both, Soft / Strong ----
  const threatsOf = (n) => { const s8 = X.replay(GAMELINE.slice(0, n)); return X.threats(s8.board, s8.turn).map((e) => e.i); };
  const shown = () => page.$$eval('.pt.th-free, .pt.th-guard', (es) => es.map((e) => +e.dataset.i).sort((a, b) => a - b));
  const want8 = threatsOf(8);
  check(want8.length === 2 && JSON.stringify(await shown()) === JSON.stringify(want8) &&
    (await page.getAttribute(`.pt[data-i="${want8[0]}"]`, 'aria-label')).includes('under threat, guarded'),
    'threat marks on by default (Mine, Strong): the 2 red pieces Black can take have a dashed ring, and say "under threat, guarded"');
  check(await page.locator('.pt.threat').count() === 0 && !(await turn()).includes('can be taken'), 'Strong: no soft glow; nothing free, so no "N pieces can be taken"');
  const sheet = async (k, v) => { await page.click('#thr-btn'); await page.click(`#thr-sheet [data-k="${k}"][data-v="${v}"]`); await page.click('#th-x'); };
  const xset = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.settings')));
  await page.click('#thr-btn');
  check(await page.isVisible('#thr-sheet.show') && await page.getAttribute('#thr-sheet [data-v="mine"]', 'aria-pressed') === 'true' &&
    await page.getAttribute('#thr-sheet [data-v="strong"]', 'aria-pressed') === 'true', 'the ! button opens Threat marks: Mine and Strong picked');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#thr-sheet.show')) && await page.evaluate(() => document.activeElement.id) === 'thr-btn', 'Esc closes the sheet, focus back on the button');
  await sheet('marks', 'soft');
  const glowOf = () => page.$eval('.pt.threat .pc', (e) => getComputedStyle(e).boxShadow);
  check(JSON.stringify(await page.$$eval('.pt.threat', (es) => es.map((e) => +e.dataset.i))) === JSON.stringify(want8) && /12px 3px/.test(await glowOf()) &&
    (await xset()).marks === 'soft', 'Soft: the old soft glow on the same pieces (light), saved');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(100);
  check(/12px 3px/.test(await glowOf()) && await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'Soft: the glow is drawn (dark)');
  await page.emulateMedia({ colorScheme: 'light' });
  await sheet('marks', 'strong');
  await sheet('threat', 'off');
  let xs = await xset();
  check(await page.locator('.pt.threat, .pt.th-free, .pt.th-guard, .pt.th-can').count() === 0 && xs.threat === 'off' &&
    await page.evaluate(() => document.getElementById('thr-btn').classList.contains('off')), 'Off: no marks, saved');
  await page.reload(); await page.waitForSelector('.pt .pc');
  await page.click('#resume');
  check(await page.locator('.pt.th-free, .pt.th-guard').count() === 0, 'Off stays off after a reload');
  await sheet('threat', 'both');
  const s8 = X.replay(GAMELINE.slice(0, 8)), can8 = X.threats(s8.board, 'b').map((e) => e.i);
  check(JSON.stringify(await shown()) === JSON.stringify(want8) && can8.length > 0 &&
    JSON.stringify(await page.$$eval('.pt.th-can', (es) => es.map((e) => +e.dataset.i).sort((a, b) => a - b))) === JSON.stringify(can8) &&
    await page.$eval('.pt.th-can .pc', (e) => getComputedStyle(e, '::after').content) === '"+"' &&
    (await page.getAttribute(`.pt[data-i="${can8[0]}"]`, 'aria-label')).includes('you can take it') && (await xset()).threat === 'both',
    'Both: also a blue ring and a square "+" on the ' + can8.length + ' black piece(s) Red can take, saved');
  await sheet('threat', 'mine');
  xs = await xset();
  check(JSON.stringify(await shown()) === JSON.stringify(want8) && await page.locator('.pt.th-can').count() === 0 && xs.threat === 'mine', 'Mine again: saved');

  // ---- v1.91.0 capture and check effects: the cannon takes the soldier with check ----
  { const [f, t] = GAMELINE[8]; await tap(f); await tap(t); }
  const ghost = await page.evaluate(() => {
    const g = document.querySelector('.xq-ghost .pc');
    return g && { p: g.dataset.p, crack: !!g.querySelector('.crack'), moving: g.getAnimations().length > 0 };
  });
  check(ghost && ghost.p === 'p' && ghost.crack && ghost.moving, 'capture: the taken soldier shakes and cracks over its point');
  const said = await page.textContent('#say');
  check(said.includes('Red cannon takes Black soldier on e7.') && said.includes('Check!') &&
    await page.getAttribute('#say', 'aria-live') === 'polite', 'capture and check are said in the live region: ' + said);
  await page.waitForSelector('.fx-badge.xq-check', { timeout: 1500 });
  check((await page.textContent('.fx-badge.xq-check')) === 'Check! 将军' && await page.evaluate(() => document.querySelector('.board-wrap').classList.contains('shake')),
    'check: the board shakes and "Check! 将军" pops up after the capture');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-check-390-light.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(OUT, 'xiangqi-check-390-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForTimeout(700);
  check(await page.locator('.xq-ghost').count() === 0 && await page.locator('.pt.landing').count() === 0, 'the taken piece is gone once the effect ends');
  check(await page.$eval(`.pt.check[data-i="${at(0, 4)}"] .pc`, (e) => getComputedStyle(e).animationName) === 'xq-glow',
    'the checked general glows');
  const want9 = threatsOf(9);
  check(JSON.stringify(await shown()) === JSON.stringify(want9), 'Black to move: Black\'s pieces Red can take glow (' + want9.length + ')');
  check(await moves() === 9 && (await turn()).includes('Black to move') && (await turn()).includes('Check') &&
    await page.locator(`.pt.check[data-i="${at(0, 4)}"]`).count() === 1, 'nine moves; Black is in check, shown in words and on the general');
  check(await page.locator('#tray-bot .pc').count() === 1 && (await page.getAttribute('#tray-bot', 'aria-label')).includes('Black soldier'),
    'the captured soldier shows in Red\'s tray');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-check.png') });

  // ---- undo ----
  await page.click('#undo');
  check(await moves() === 8 && !(await turn()).includes('Check') && await page.locator('#tray-bot .pc').count() === 0 &&
    await page.textContent(`.pt[data-i="${at(3, 4)}"]`) === '卒', 'Undo takes back the capture');
  await page.click('#undo'); await page.click('#undo');
  check(await moves() === 6 && (await save()).moves.length === 6, 'Undo works several times and is saved');

  // ---- face-to-face ----
  await page.click('#ftf');
  const rot = await page.$eval(`.pt[data-i="${at(0, 4)}"] .pc i`, (e) => getComputedStyle(e).transform);
  const rotRed = await page.$eval(`.pt[data-i="${at(9, 4)}"] .pc i`, (e) => getComputedStyle(e).transform);
  check(await page.getAttribute('#ftf', 'aria-pressed') === 'true' && rot.startsWith('matrix(-1') && rotRed === 'none' &&
    await page.isVisible('#turn-top'), 'Face-to-face: black pieces drawn upside down, a turn line for the top player');
  await page.click('#rotate');
  check(await page.getAttribute('#ftf', 'aria-pressed') === 'false' && await page.getAttribute('#rotate', 'aria-pressed') === 'true',
    'Rotate and Face-to-face are one or the other');
  await page.click('#rotate');

  // ---- save, reopen paused ----
  await page.reload();
  await page.waitForSelector('.pt .pc');
  check(await page.isVisible('#panel') && await moves() === 6 && (await page.textContent('#pn-text')).includes('Move 7'),
    'reopening a game in progress opens it paused at the same move');
  await tap(at(9, 8)).catch(() => {});
  check(await page.locator('.pt.sel').count() === 0 && await page.isDisabled('#undo'), 'no play or undo while paused');
  await page.click('#resume');
  check(!(await page.isVisible('#panel')) && (await turn()).includes('Red to move'), 'Resume carries on');
  await page.keyboard.press('p');
  check(await page.isVisible('#panel') && (await save()).paused === true, 'P pauses (and is saved)');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#panel')), 'Esc resumes');

  // ---- game end: resign, then a draw by agreement; stats ----
  await page.click('#resign');   // dialogs are accepted: Red resigns
  await page.waitForSelector('#overlay.show');
  let s = await stats();
  check((await page.textContent('#ov-title')) === 'Black wins' && s && s.played === 1 && s.sums.black === 1 && s.sums.red === 0 &&
    s.best.all.score === 6, 'Red resigns: "Black wins", stats played 1, black wins 1, longest game 6');
  check(await page.isDisabled('#undo') && await page.isDisabled('#draw'), 'no undo after the game is over');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-over.png') });
  await page.reload();
  await page.waitForSelector('.pt .pc');
  check((await turn()).includes('Black wins') && (await stats()).played === 1, 'a finished game reopens finished and is not counted twice');
  await page.click('#new');
  check(await page.isVisible('#setup.show'), 'New opens the New game box');
  await page.click('#su-go');
  check(await moves() === 0 && (await turn()).includes('Red to move'), 'New starts a fresh game');
  await tap(at(6, 4)); await tap(at(5, 4));
  await page.click('#draw');
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')) === 'Draw' && s.played === 2 && s.sums.draws === 1 && s.best.all.score === 6,
    'a draw offer accepted ends the game: draws 1, played 2');
  await page.evaluate(() => localStorage.removeItem('og.xiangqi.v1'));
  await page.goto(BASE + '#stats-xiangqi');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-xiangqi');
  const fv = (f) => page.textContent(`#stats-xiangqi [data-field="${f}"] dd`);
  check(await fv('played') === '2' && await fv('sum-black') === '1' && await fv('sum-red') === '0' && await fv('sum-draws') === '1' &&
    await fv('best-all') === '6' && (await page.textContent('#stats-xiangqi')).includes('Longest game'),
    'Stats page: played, Red wins, Black wins, draws, longest game');

  // ---- old saves (before v1.65.0, no mode) open as two-player games ----
  await page.goto(GAME); await page.waitForSelector('.pt .pc');
  await page.evaluate(() => localStorage.setItem('og.xiangqi.v1', JSON.stringify({ moves: [[64, 67]], result: null, paused: false, rec: false })));
  await page.reload(); await page.waitForSelector('.pt .pc');
  check(await page.isVisible('#panel') && !(await page.isVisible('#setup.show')) && await moves() === 1 &&
    (await page.textContent('#info')) === 'Two players.' && await page.$eval('#view', (e) => !e.hidden), 'an old save opens paused as a two-player game');

  // ---- against the computer: Easy, you are Red ----
  const ui = (f) => page.evaluate(f);
  const waitMoves = (n, ms = 6000) => page.waitForFunction((k) => +document.getElementById('board').dataset.moves === k, n, { timeout: ms });
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="easy"]'); await page.click('#setup [data-k="you"][data-v="r"]');
  await page.click('#su-go');
  check((await page.textContent('#info')) === 'Against the computer, Easy. You are Red.' && !(await page.$eval('#view', (e) => !e.hidden)) &&
    (await turn()).includes('You (Red) to move'), 'vs computer: info line, no view buttons, your turn');
  await tap(at(7, 1)); await tap(at(7, 4));
  check((await turn()).includes('Thinking') || await moves() === 2, 'the computer thinks after your move');
  if (await ui(() => window.XiangqiUI.thinking)) check(await page.locator('.pt.threat, .pt.th-free, .pt.th-guard').count() === 0, 'no threat marks while the computer is to move');
  await tap(at(9, 1));
  check(await page.locator('.pt.sel').count() === 0, 'no picking while the computer thinks');
  await waitMoves(2);
  let sv = await save();
  check(sv.mode === 'cpu' && sv.level === 'easy' && sv.you === 'r' && sv.moves.length === 2 && (await turn()).includes('You (Red) to move'),
    'the computer replies with a legal move; saved with mode, level and side');
  check([...requested].some((u) => u.endsWith('games/xiangqi/xiangqi-worker.js')), 'the computer runs in the Web Worker');
  await page.click('#undo');
  check(await moves() === 0 && !(await ui(() => window.XiangqiUI.thinking)), 'Undo takes your move and its reply');
  await page.click('#draw').catch(() => {});
  check(await page.isDisabled('#draw'), 'no draw offer before a move');
  // Pause while it thinks: no reply until Resume.
  await tap(at(9, 1)); await tap(at(7, 2));
  await page.click('#pause');
  await page.waitForTimeout(900);
  check(await moves() === 1 && await page.isVisible('#panel') && !(await ui(() => window.XiangqiUI.thinking)), 'Pause stops the computer thinking');
  await page.click('#resume');
  await waitMoves(2);
  check(true, 'Resume: the computer carries on and replies');
  await page.click('#draw');
  check((await page.textContent('.toast')).includes('says no') && await page.isHidden('#overlay.show'), 'an even position: the computer turns down a draw');
  // A short game: four more moves of yours, each the first legal one, each answered.
  for (let k = 0; k < 4; k++) {
    const m = await ui(() => { const s = window.XiangqiUI.st; return s.result ? null : Xiangqi.allMoves(s.board, s.turn)[0]; });
    if (!m) break;
    const n = await moves();
    await tap(m[0]); await tap(m[1]);
    await waitMoves(n + 2).catch(() => {});
  }
  const played = await moves();
  check(played >= 8 || !!(await ui(() => window.XiangqiUI.st.result)), 'a short game against the computer: ' + played + ' moves');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-cpu-390.png') });
  await page.click('#resign');
  await page.waitForSelector('#overlay.show');
  s = await stats();
  check((await page.textContent('#ov-title')) === 'Computer wins' && (await page.textContent('#ov-text')).includes('You (Red) resigned') && s.played === 3,
    'resign against the computer: "Computer wins", counted');
  await page.click('#ov-close');

  // ---- Hard, you are Black: the computer opens, the board turns ----
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="hard"]'); await page.click('#setup [data-k="you"][data-v="b"]');
  await page.click('#su-go');
  await waitMoves(1, 4000);
  check(await page.getAttribute('#board', 'data-flipped') === '1' && (await turn()).includes('You (Black) to move') &&
    (await page.$eval(`.pt[data-i="${at(0, 4)}"]`, (e) => e.style.top)) === '90%', 'Hard as Red opens in time; your Black general at the bottom');
  sv = await save();
  check(sv.mode === 'cpu' && sv.level === 'hard' && sv.you === 'b', 'saved: Hard, you are Black');
  await page.reload(); await page.waitForSelector('.pt .pc');
  check(await page.isVisible('#panel') && await moves() === 1 && (await page.textContent('#pn-text')).includes('You (Black) to move'),
    'reopened paused, your move next');
  await page.click('#resume');
  const set = await page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.settings')));
  check(set.mode === 'cpu' && set.level === 'hard' && set.you === 'b', 'the New game box choices are kept');
  // Narrow phone: nothing sticks out sideways.
  await page.setViewportSize({ width: 320, height: 700 });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= 320), '320 px: no sideways scroll');
  await page.click('#new');
  check(await page.evaluate(() => { const r = document.querySelector('#setup .panel').getBoundingClientRect(); return r.left >= 0 && r.right <= 320; }),
    '320 px: the New game box fits');
  await page.screenshot({ path: path.join(OUT, 'xiangqi-setup-320.png') });
  await page.click('#su-x');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.screenshot({ path: path.join(OUT, 'xiangqi-cpu-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  // ---- v1.91.0 reduced motion at 320 px: no shake or slide, a still crack that fades, a still glow ----
  {
    const rc = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce' });
    const rp = await rc.newPage();
    rp.on('pageerror', (e) => errors.push(String(e)));
    rc.on('request', (r) => requested.add(r.url()));
    await rp.goto(GAME); await rp.waitForSelector('.pt .pc');
    await rp.evaluate((mv) => localStorage.setItem('og.xiangqi.v1', JSON.stringify({ mode: 'two', moves: mv, result: null, paused: false, rec: false })),
      GAMELINE.slice(0, 8));
    await rp.reload(); await rp.waitForSelector('.pt .pc');
    await rp.click('#resume');
    check(await rp.locator('.pt.th-guard').count() === 2 && await rp.evaluate(() => document.documentElement.scrollWidth <= 320) &&
      await rp.evaluate(() => { const r = document.getElementById('thr-btn').getBoundingClientRect(); return r.left >= 0 && r.right <= 320 && r.bottom <= 568; }),
      '320 px: the threat marks show, the ! button fits above the fold, no sideways scroll');
    const [f, t] = GAMELINE[8];
    await rp.click(`.pt[data-i="${f}"]`); await rp.click(`.pt[data-i="${t}"]`);
    const g = await rp.evaluate(() => {
      const d = document.querySelector('.xq-ghost .pc'), path = d && d.querySelector('.crack path');
      return d && { disc: d.getAnimations().length, off: getComputedStyle(path).strokeDashoffset, fade: d.parentNode.getAnimations().length };
    });
    check(g && g.disc === 0 && g.off === '0px' && g.fade === 1, 'reduced motion: the taken piece does not shake; a still crack, then it fades');
    await rp.waitForSelector('.fx-badge.xq-check', { timeout: 1500 });
    await rp.waitForTimeout(400);
    check(!(await rp.evaluate(() => document.querySelector('.board-wrap').classList.contains('shake'))), 'reduced motion: the board does not shake; the banner still shows');
    const gen = await rp.$eval('.pt.check .pc', (e) => ({ a: getComputedStyle(e).animationName, s: getComputedStyle(e).boxShadow }));
    check(gen.a === 'none' && /12px 4px/.test(gen.s), 'reduced motion: the checked general has a still glow');
    check((await rp.textContent('#say')).includes('Check!'), 'reduced motion: the check is still said');
    const rm = await rp.evaluate(() => ({ strip: document.getElementById('strip').hidden, arrows: [...document.querySelectorAll('.arrows .shaft, .arrows .jump')].map((e) => getComputedStyle(e).animationName),
      ring: [...document.querySelectorAll('.pt.th-free .pc, .pt.th-guard .pc')].map((e) => getComputedStyle(e, '::before').animationName) }));
    check(!rm.strip && rm.arrows.length >= 2 && rm.arrows.every((n) => n === 'none') && rm.ring.length > 0 && rm.ring.every((n) => n === 'none'),
      'reduced motion: the check strip and line show; rings and arrows do not move');
    await rp.screenshot({ path: path.join(OUT, 'xiangqi-check-320-reduced.png') });
    await rc.close();
  }

  // ---- v1.111.0 threat marks at 390 and 320: a free piece, tap arrows, the cannon's jump, the check strip ----
  const SHOTS = process.env.XQ_SHOTS || OUT;
  // Red to move: Black's cannon on b4 jumps a soldier to hit the soldier on e4 (free);
  // Red's soldier on a6, and the horses, are guarded.
  const FREE = [[54, 45], [0, 9], [45, 36], [19, 55]];
  for (const W of [390, 320]) {
    const H = W === 320 ? 568 : 844;
    const tc = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
    const tp = await tc.newPage();
    tp.on('pageerror', (e) => errors.push(String(e)));
    tc.on('request', (r) => requested.add(r.url()));
    const open = async (moves, extra, setx) => {
      // Off the game page first: leaving it saves the game over what we write.
      await tp.goto(BASE + 'credits.html');
      await tp.evaluate(([mv, ex, sx]) => {
        localStorage.setItem('og.xiangqi.settings', JSON.stringify(Object.assign({ ftf: false }, sx || {})));
        localStorage.setItem('og.xiangqi.v1', JSON.stringify(Object.assign({ mode: 'two', moves: mv, result: null, paused: false, rec: false }, ex || {})));
      }, [moves, extra, setx]);
      await tp.goto(GAME); await tp.waitForSelector('.pt .pc');
      if (await tp.isVisible('#resume')) await tp.click('#resume');
    };
    await open(FREE);
    const st4 = X.replay(FREE), thr = X.threats(st4.board, 'r'), fr = thr.filter((e) => e.free);
    check(fr.length === 1 && fr[0].i === 58 && fr[0].by[0].screen === 56, W + ' px: the test position has one free piece, hit by a cannon jumping a soldier');
    const cls = await tp.$$eval('.pt.th-free, .pt.th-guard', (es) => es.map((e) => [+e.dataset.i, e.classList.contains('th-free')]).sort((a, b) => a[0] - b[0]));
    check(JSON.stringify(cls) === JSON.stringify(thr.map((e) => [e.i, e.free])), W + ' px: free = thick ring, guarded = dashed ring, as X.threats says');
    const ring = await tp.$eval('.pt[data-i="58"] .pc', (e) => ({ b: getComputedStyle(e, '::before').borderTopStyle, w: parseFloat(getComputedStyle(e, '::before').borderTopWidth),
      tag: getComputedStyle(e, '::after').content, a: getComputedStyle(e, '::before').animationName }));
    const g = await tp.$eval('.pt.th-guard .pc', (e) => getComputedStyle(e, '::before').borderTopStyle);
    check(ring.b === 'solid' && ring.w >= 3 && ring.tag === '"!"' && g === 'dashed', W + ' px: free has a solid thick ring and a "!" tag; guarded a dashed ring');
    check(ring.a === 'xq-ring', W + ' px: the free ring pops in with one pulse (xq-ring)');
    check((await tp.textContent('#turn')).includes('1 piece can be taken') && !(await tp.textContent('#turn')).includes('free') && (await tp.getAttribute('.pt[data-i="58"]', 'aria-label')).includes('under threat, free'),
      W + ' px: the turn line says "1 piece can be taken" in plain words (XQ-3); the piece says "under threat, free"');
    const btn = await tp.$eval('#thr-btn', (e) => e.getBoundingClientRect().toJSON());
    check(btn.bottom <= H && btn.width >= 44 && btn.height >= 44 && await tp.evaluate(() => document.documentElement.scrollWidth) <= W,
      W + ' px: the ! button is above the fold, 44 px or more; no sideways scroll');
    await tp.waitForTimeout(1200);
    await tp.screenshot({ path: path.join(SHOTS, `marks-${W}.png`) });
    // Tap the free piece: an arrow from the cannon, a dotted ring on the soldier it jumps.
    await tp.click('.pt[data-i="58"]');
    const ar = await tp.$$eval('.arrows .arrow.atk', (es) => es.map((e) => [+e.dataset.f, +e.dataset.t, e.querySelector('.jump') ? +e.querySelector('.jump').dataset.i : -1]));
    const anim = await tp.$eval('.arrows .shaft', (e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration);
    check(JSON.stringify(ar) === JSON.stringify([[55, 58, 56]]) && anim === 'xq-draw 0.35s', W + ' px: tap: one arrow from the cannon, a dotted ring on the jumped soldier, drawn in 0.35 s');
    check(await tp.locator('.pt.sel[data-i="58"]').count() === 1, W + ' px: the tapped piece is also picked to move');
    await tp.waitForTimeout(500);
    await tp.screenshot({ path: path.join(SHOTS, `arrows-${W}.png`) });
    await tp.click('.pt[data-i="58"]');
    check(await tp.locator('.arrows .arrow').count() === 0, W + ' px: tap again: the arrows go');
    // Both, dark mode.
    await tp.click('#thr-btn'); await tp.click('#thr-sheet [data-v="both"]');
    const sh = await tp.$eval('#thr-sheet .panel', (e) => e.getBoundingClientRect().toJSON());
    check(sh.left >= 0 && sh.right <= W && sh.bottom <= H, W + ' px: the Threat marks sheet fits');
    await tp.screenshot({ path: path.join(SHOTS, `sheet-${W}.png`) });
    await tp.click('#th-x');
    const can = X.threats(st4.board, 'b').map((e) => e.i);
    check(JSON.stringify(await tp.$$eval('.pt.th-can', (es) => es.map((e) => +e.dataset.i).sort((a, b) => a - b))) === JSON.stringify(can), W + ' px: Both marks ' + can.length + ' black piece(s) Red can take');
    await tp.emulateMedia({ colorScheme: 'dark' });
    await tp.waitForTimeout(600);
    check(await tp.evaluate(() => document.documentElement.dataset.theme) === 'dark' &&
      await tp.$eval('.pt[data-i="58"] .pc', (e) => getComputedStyle(e, '::after').content) === '"!"', W + ' px dark: the marks show');
    await tp.screenshot({ path: path.join(SHOTS, `both-dark-${W}.png`) });
    await tp.emulateMedia({ colorScheme: 'light' });
    // Check: the strip names the piece, a line from the checker to the general; other marks stay.
    await open(GAMELINE.slice(0, 9));
    const s9 = X.replay(GAMELINE.slice(0, 9)), gen = s9.board.indexOf('k'), ck = X.checkers(s9.board, 'b');
    check(await tp.isVisible('#strip') && (await tp.textContent('#strip')) === 'Check! by ' + X.NAME[s9.board[ck[0].f].toLowerCase()],
      W + ' px check: the strip says "' + await tp.textContent('#strip') + '"');
    const cl = await tp.$$eval('.arrows .arrow.chk', (es) => es.map((e) => [+e.dataset.f, +e.dataset.t]));
    check(JSON.stringify(cl) === JSON.stringify(ck.map((c) => [c.f, gen])), W + ' px check: a line from the checker to the general');
    check(await tp.locator('.pt.th-free, .pt.th-guard').count() === X.threats(s9.board, 'b').length, W + ' px check: the other marks stay');
    check((await tp.textContent('#turn')).includes('Check') && await tp.$eval('#turn .chk', (e) => e.getBoundingClientRect().width) <= 1, W + ' px check: the turn line keeps "Check" for screen readers; the strip shows it');
    const sb = await tp.$eval('#thr-btn', (e) => e.getBoundingClientRect().bottom);
    check(sb <= H, W + ' px check: the ! button is still above the fold (' + Math.round(sb) + ' of ' + H + ')');
    await tp.waitForTimeout(1000);
    await tp.screenshot({ path: path.join(SHOTS, `check-${W}.png`) });
    await tp.emulateMedia({ colorScheme: 'dark' });
    await tp.waitForTimeout(200);
    await tp.screenshot({ path: path.join(SHOTS, `check-dark-${W}.png`) });
    await tp.emulateMedia({ colorScheme: 'light' });
    // Face-to-face, Black in check: the strip turns to Black.
    await open(GAMELINE.slice(0, 9), null, { ftf: true });
    check(await tp.$eval('#strip', (e) => getComputedStyle(e).transform) !== 'none', W + ' px face-to-face: the strip faces Black');
    if (W === 390) {
      // Old settings: Show threats on reads as Mine, off as Off.
      await open(FREE, null, { threat: true });
      check(await tp.locator('.pt.th-free').count() === 1, 'old settings: Show threats on = Mine');
      await open(FREE, null, { threat: false });
      check(await tp.locator('.pt.th-free, .pt.th-guard').count() === 0 && await tp.evaluate(() => document.getElementById('thr-btn').classList.contains('off')), 'old settings: Show threats off = Off');
      // Vs computer: marks on your turn only.
      await open(FREE, { mode: 'cpu', level: 'easy', you: 'b' });
      check(await tp.locator('.pt.th-free, .pt.th-guard').count() === 0, 'vs computer: no marks on the computer\'s turn');
      await open(FREE, { mode: 'cpu', level: 'easy', you: 'r' });
      check(await tp.locator('.pt.th-free').count() === 1, 'vs computer: marks on your turn');
      // Effects off: the marks just show.
      await tp.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
      await open(FREE);
      check(await tp.$eval('.pt[data-i="58"] .pc', (e) => getComputedStyle(e, '::before').animationName) === 'none', 'Effects off: the ring does not pop');
      await tp.evaluate(() => localStorage.removeItem('og.fx.v1'));
    }
    await tc.close();
  }

  // ---- tablets (v1.218.1): the board (10/9 as tall as wide) fills the width or the height left after
  // the buttons, no scroll, both looks ----
  for (const [W, H] of [[820, 1180], [1180, 820], [768, 1024], [1024, 768]]) for (const look of ['trad', 'modern']) {
    const tc = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true });
    const tp = await tc.newPage();
    tp.on('pageerror', (e) => errors.push(String(e)));
    await tp.goto(BASE + 'credits.html');
    await tp.evaluate((l) => { localStorage.clear(); localStorage.setItem('og.xiangqi.settings', JSON.stringify({ ftf: false, mode: 'two', look: l })); }, look);
    await tp.goto(GAME); await tp.waitForSelector('.pt .pc');
    await tp.evaluate(() => document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show')));
    const r = await tp.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect();
      const low = Math.max(...[...document.querySelectorAll('.status, .tools, .view, .xq-look, #look')].map((e) => e.getBoundingClientRect().bottom));
      const t = document.querySelector('.tools').getBoundingClientRect();
      return { w: b.width, h: b.height, top: b.top, left: b.left, right: b.right, bottom: b.bottom, tl: t.left, low, sw: document.documentElement.scrollWidth };
    });
    // v1.268.2: landscape 900x600+ (css/wide.css, v1.262.0) puts the buttons in a side panel right of the board,
    // so the board can take the height under its top and the width left of the panel (as e2e-chess, v1.262.1).
    const side = r.tl >= r.right - 1;
    const free = side ? H - r.top : H - (r.low - r.h);   // the height the board could take
    const room = side ? r.tl - r.left : W;               // the width the board could take
    check(r.h >= 0.9 * Math.min(room * 10 / 9, free) && r.low <= H && r.bottom <= H && r.sw <= W,
      `${W}x${H} ${look}: board ${Math.round(r.w)}x${Math.round(r.h)} >= 90% of min(width ${Math.round(room)} as height, free height ${Math.round(free)})${side ? ' (side panel)' : ''}, board, buttons and Pieces row on screen`);
    await tc.close();
  }

  // ---- every file precached, no external requests ----
  // ---- Modern pieces (v1.214.0): Pieces Traditional | Modern, remembered; units face the other side ----
  for (const [W, scheme] of [[390, 'light'], [320, 'dark']]) {
    const mc = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: scheme });
    const mp = await mc.newPage();
    mp.on('pageerror', (e) => errors.push(String(e)));
    mc.on('request', (r) => requested.add(r.url()));
    mp.on('dialog', (d) => d.accept());
    await mp.clock.install();   // fake clock: effects and timers run only when we say
    await mp.goto(BASE + 'credits.html');
    // v1.229.0: Modern pieces and the Meadow camp board are Collection looks; own them here (their locks: e2e-link5.js).
    await mp.evaluate(() => { localStorage.removeItem('og.xiangqi.v1'); localStorage.setItem('og.xiangqi.settings', JSON.stringify({ ftf: false, mode: 'two' }));
      localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, own: { 'xiangqi.pieces.modern': '2026-12-28', 'xiangqi.board.meadow': '2026-12-28' } })); });
    await mp.goto(GAME); await mp.waitForSelector('.pt .pc');
    if (await mp.isVisible('#setup.show')) await mp.click('#su-x');
    const look = () => mp.evaluate(() => (JSON.parse(localStorage.getItem('og.xiangqi.settings')) || {}).look);
    const shown = (sel) => mp.$eval(sel, (e) => getComputedStyle(e).display !== 'none');
    check(!(await mp.getAttribute('#xq', 'class')).includes('modern') && await shown(`.pt[data-i="${at(9, 4)}"] .pc i`) &&
      !(await shown(`.pt[data-i="${at(9, 4)}"] .pc .unit`)) && await mp.getAttribute('#look [data-id="xiangqi.pieces.trad"]', 'aria-pressed') === 'true',
    W + ' px: a save with no look is Traditional (characters, no units)');
    // v1.218.0: the meadow scenery is Modern only; the paper board is as it was.
    const tradBg = await mp.$eval('#board', (e) => getComputedStyle(e).backgroundColor);
    check(!(await shown('.lines .mod')) && await mp.$eval('.lines .sc-dk', (e) => e.getBoundingClientRect().width) === 0 && !['rgb(227, 235, 207)', 'rgb(31, 42, 34)'].includes(tradBg),
      W + ' px: Traditional shows no scenery (paper board ' + tradBg + ')');
    await lkClick(mp, '#look [data-id="xiangqi.pieces.modern"]');
    await lkClick(mp, '#look [data-id="xiangqi.board.meadow"]');
    await mp.keyboard.press('Escape');   // skins L1: close the Looks sheet, so the board is on top again
    check((await mp.getAttribute('#xq', 'class')).includes('modern') && (await mp.getAttribute('#xq', 'class')).includes('bd-meadow') && await look() === 'modern' &&
      await mp.getAttribute('#look [data-id="xiangqi.pieces.modern"]', 'aria-pressed') === 'true', W + ' px: the Looks rows turn on Modern pieces and the Meadow camp board and save them');
    const unit = await mp.$eval(`.pt[data-i="${at(9, 4)}"] .pc`, (e) => {
      const u = e.querySelector('.unit'), r = u.getBoundingClientRect();
      return { i: getComputedStyle(e.querySelector('i')).display, w: r.width, href: u.querySelector('use').getAttribute('href'), txt: e.textContent };
    });
    check(unit.i === 'none' && unit.w >= 22 && unit.href === '#xqm-k' && unit.txt === '帥', W + ' px: the red general is a top-down unit (' + Math.round(unit.w) + ' px), its character kept for tests');
    check(await mp.locator('.xqm-sprite symbol').count() === 7, W + ' px: one sprite with the 7 unit types');
    const tr = await mp.$$eval(`.pt[data-i="${at(0, 4)}"] .unit, .pt[data-i="${at(9, 4)}"] .unit`, (es) => es.map((e) => getComputedStyle(e).transform));
    check(tr[0] !== 'none' && tr[1] === 'none', W + ' px: Black units turned to face Red, Red units face up');
    check(await mp.$eval('.lines .river', (e) => getComputedStyle(e).display !== 'none'), W + ' px: Modern board shows the river band');
    // v1.218.0: meadow scenery (lawn, tufts, bushes, plank bridge, reeds, palace flags), day or night.
    const scn = await mp.evaluate(() => ({
      bg: getComputedStyle(document.getElementById('board')).backgroundColor,
      flags: document.querySelectorAll('.lines .mod .sc-fg').length, tufts: document.querySelector('.lines .sc-tf').getAttribute('d').split('M').length / 3 | 0,
      bridge: getComputedStyle(document.querySelector('.lines .sc-dk')).display, anim: getComputedStyle(document.querySelector('.lines .sc-wg')).animationName
    }));
    check(scn.bg === (scheme === 'dark' ? 'rgb(31, 42, 34)' : 'rgb(227, 235, 207)') && scn.flags === 4 && scn.tufts >= 10 && scn.bridge !== 'none',
      W + ' px: Modern shows the ' + (scheme === 'dark' ? 'night' : 'day') + ' meadow (' + scn.bg + ', ' + scn.tufts + ' tufts, bridge, 4 flags)');
    check(scn.anim === 'xq-shimmer', W + ' px: the river shimmers when the board opens');
    // The scenery never takes a tap: the top element at every point is that point's button.
    await mp.evaluate(() => window.scrollTo(0, 0));   // v1.229.0: the Looks rows are below the board
    const hits = await mp.evaluate(() => [...document.querySelectorAll('.pt')].filter((b) => {
      const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !(e && e.closest('.pt') === b);
    }).length);
    check(hits === 0, W + ' px: all 90 points are on top of the scenery (' + hits + ' covered)');
    await mp.emulateMedia({ reducedMotion: 'reduce' });
    check(await mp.$eval('.lines .sc-wg', (e) => getComputedStyle(e).animationName) === 'none' &&
      await mp.$eval('.lines .sc-pn', (e) => getComputedStyle(e).animationName) === 'none', W + ' px: reduced motion: river and flags are still');
    await mp.emulateMedia({ reducedMotion: 'no-preference' });
    // Play: cannon to the centre, horse out, cannon takes the middle soldier.
    for (const [f, t] of [[at(7, 7), at(7, 4)], [at(0, 7), at(2, 6)], [at(7, 4), at(3, 4)]]) {
      await mp.click(`.pt[data-i="${f}"]`); await mp.click(`.pt[data-i="${t}"]`);
      await mp.clock.runFor(800);
    }
    check(Number(await mp.getAttribute('#board', 'data-moves')) === 3 && (await mp.textContent(`.pt[data-i="${at(3, 4)}"]`)) === '炮' &&
      await mp.$eval(`.pt[data-i="${at(3, 4)}"] .unit use`, (e) => e.getAttribute('href')) === '#xqm-c', W + ' px: 3 moves in Modern; the cannon unit took the soldier');
    // The capture copy (shake, crack, fade) is drawn as the same Modern unit.
    const ghost = await mp.$$eval('.xq-ghost .pc .unit', (es) => es.map((e) => getComputedStyle(e).display));
    check(await mp.locator('#tray-bot .pc .unit').count() === 1 && (ghost.length === 0 || ghost[0] === 'block'),
      W + ' px: the taken soldier is a unit in the tray; the capture copy is a unit too');
    const sz = await mp.$eval('#board .pc', (e) => e.getBoundingClientRect().width);
    check(sz >= 30, W + ' px: Modern pieces stay ' + Math.round(sz) + ' px wide (>= 30)');
    await mp.screenshot({ path: path.join(OUT, `xiangqi-modern-${W}-${scheme}.png`) });
    // The row under the board switches back at once, and the choice stays after a reload.
    await lkClick(mp, '#look [data-id="xiangqi.pieces.trad"]');
    check(!(await mp.getAttribute('#xq', 'class')).includes('modern') && await look() === 'trad' && await shown(`.pt[data-i="${at(3, 4)}"] .pc i`), W + ' px: Pieces Traditional under the board switches back');
    await lkClick(mp, '#look [data-id="xiangqi.pieces.modern"]');
    await mp.reload(); await mp.waitForSelector('.pt .pc');
    check((await mp.getAttribute('#xq', 'class')).includes('modern'), W + ' px: Modern is remembered after a reload');
    await mp.click('.howto summary');
    check(await mp.locator('#legend li').count() === 7 && await mp.locator('#legend .pc .unit').count() === 14 &&
      (await mp.textContent('#legend')).includes('Chariot'), W + ' px: How to play shows the 7 Modern pieces for both sides with names');
    const over = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(!over, W + ' px: nothing wider than the screen');
    if (W === 390) await mp.locator('#legend').screenshot({ path: path.join(OUT, 'xiangqi-modern-legend.png') });
    await mc.close();
  }

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '.pt .pc'], [GAME + 'index.html', '.pt .pc'], [BASE + '#categories', 'a.card[href="games/xiangqi/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.goto(GAME); await page.waitForSelector('.pt .pc');
  await page.click('#resume').catch(() => {});
  check(await moves() === 1, 'offline: the Hard game is still there');
  await page.click('#new');
  await page.click('#setup [data-v="cpu"]'); await page.click('#setup [data-v="medium"]'); await page.click('#setup [data-k="you"][data-v="r"]');
  await page.click('#su-go');
  await tap(at(9, 1)); await tap(at(7, 2));
  await waitMoves(2);
  check(await moves() === 2, 'offline: a move against the computer is answered (worker from the cache)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.screenshot({ path: path.join(OUT, 'xiangqi-dark.png') });
  await page.emulateMedia({ colorScheme: 'light' });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
