// Browser test for v1.5.0 Letter Sums. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-letters.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const L = require('../games/letters/letters.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-letters');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/letters/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const firstTwist = (lv, none) => {
  for (let s = 0; s < 500; s++) if (L.fromCode(`S${lv}N-${s}`).noSolution === none) return L.fromCode(`S${lv}N-${s}`);
  return null;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.letters.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.letters || null; });
  const toast = () => page.textContent('#status');
  const set = async (l, d) => { await page.click(`.key[data-l="${l}"]`); await page.click(`#pad [data-d="${d}"]`); };
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code === c, code);
    await page.waitForSelector('.key', { state: 'attached' });
  };

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: every game's card is in Categories
  check((await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, 'a.card[href="games/letters/"] h3')) === 'Letter Sums' &&
    (await page.textContent('a.card[href="games/letters/"] p')).includes('Crack the digits'), 'menu has a Letter Sums card, "Crack the digits"');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(/^v1\.([5-9]|\d{2,})\.\d+$/.test(CV), 'CACHE_VERSION is v1.5.0 or later: ' + CV);

  // ---- first open: a Level 1 puzzle ----
  await page.click('a.card[href="games/letters/"]');
  await page.waitForSelector('.key', { state: 'attached' });
  const s0 = await save();
  check(L.parseCode(s0.code) && L.parseCode(s0.code).level === 1 && !s0.twist, 'first open starts a Level 1 puzzle without the twist: ' + s0.code);

  // ---- solve via the UI ----
  const code = 'S2-01234', g = L.fromCode(code), ls = L.letters(g.puzzle);
  await open(code);
  check(await page.locator('#sheet .g[data-l]').count() === g.puzzle.terms.join('').length + g.puzzle.result.length &&
    await page.locator('.key').count() === ls.length && (await page.textContent('#code')) === code,
  'code link ?p= opens that puzzle: worksheet and one key per letter');
  check(await page.locator('#sheet .rule').count() === 1 && (await page.textContent('#sheet .g.op')).includes('+'), 'worksheet has a + and a rule line');
  // Wrong digits, then Check: says how many are wrong.
  const wrongDigit = (l) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => d !== g.solution[l] && !Object.values(g.solution).includes(d));
  await set(ls[0], g.solution[ls[0]]);
  await set(ls[1], wrongDigit(ls[1]));
  check((await page.getAttribute(`#pad [data-d="${g.solution[ls[0]]}"]`, 'class')).includes('taken') &&
    (await page.textContent(`#pad [data-d="${g.solution[ls[0]]}"] .by`)) === ls[0], 'a used digit is marked taken, with its letter');
  await page.click('#check');
  check((await toast()).includes('1 letter is wrong') && (await save()).mistakes === 1, 'Check: "1 letter is wrong" (not which), counts a mistake');
  // Taking a taken digit moves it.
  await set(ls[2], g.solution[ls[0]]);
  let st = await save();
  check(st.map[ls[2]] === g.solution[ls[0]] && st.map[ls[0]] === null, 'tapping a taken digit moves it to the selected letter');
  await page.click('#undo');
  st = await save();
  check(st.map[ls[0]] === g.solution[ls[0]] && st.map[ls[2]] === null, 'Undo puts it back');
  // Keyboard: letter, digit, Backspace.
  await page.keyboard.press(ls[1].toLowerCase());
  await page.keyboard.press('Backspace');
  check((await save()).map[ls[1]] === null, 'keyboard: a letter key selects, Backspace clears');
  // Hint, then Reveal.
  await page.click('#hint');
  st = await save();
  const hText = await page.textContent('#hint-text');
  check(st.hints === 1 && hText.length > 10 && hText === st.hintText, 'Hint shows a column-logic hint and counts it: ' + hText);
  await page.click('#hint');
  check((await save()).hints === 1, 'the same hint again is not counted twice');
  const filledBefore = Object.values((await save()).map).filter((v) => v != null).length;
  await page.click('#reveal');
  st = await save();
  const rev = Object.keys(st.revealed);
  check(rev.length === 1 && st.map[rev[0]] === g.solution[rev[0]] && st.hints === 2 &&
    Object.values(st.map).filter((v) => v != null).length === filledBefore + 1 && (await page.getAttribute(`.key[data-l="${rev[0]}"]`, 'class')).includes('given'),
  'Reveal shows one letter (locked), counts a hint');
  // Fill the rest with the keyboard: last one auto-checks and wins.
  for (const l of ls) {
    if ((await save()).map[l] === g.solution[l]) continue;
    await page.keyboard.press(l); await page.keyboard.press(String(g.solution[l]));
  }
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Solved!' && (await page.textContent('#ov-hints')) === '2' &&
    (await page.textContent('#ov-code')) === code && (await page.textContent('#ov-mistakes')) === '1', 'solving shows Solved! with hints 2, mistakes 1, the code');
  let ss = await stats();
  check(ss && ss.played === 1 && ss.won === 1 && ss.best.l2 && ss.best.l2.timeMs > 0 && ss.sums.hints === 2, 'stats: played 1, solved 1, Level 2 best time, hints 2');
  await page.click('#ov-share');
  await page.waitForTimeout(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip.includes(code) && clip.includes('2 hints') && /\d\d:\d\d/.test(clip) && clip.includes('?p=' + code) &&
    !ls.some((l) => clip.includes(l + '=')), 'Share result: time, hints, code and link, no answer');
  await page.click('#ov-close');

  // ---- wrong check counts letters (fresh puzzle, two wrong) ----
  const g3 = L.fromCode('S3-00042'), l3 = L.letters(g3.puzzle);
  await open('S3-00042');
  const free3 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !Object.values(g3.solution).includes(d));
  await set(l3[0], g3.solution[l3[0]]);
  await set(l3[1], free3[0]);
  await set(l3[2], free3[1] != null ? free3[1] : g3.solution[l3[1]]);
  await page.click('#check');
  check((await toast()).includes('2 letters are wrong'), 'Check counts 2 wrong letters: ' + (await toast()));

  // ---- pause, save, reopen paused ----
  await page.waitForTimeout(1200);
  await page.keyboard.press('p');
  check(await page.isVisible('#pause-ov') && !(await page.isVisible('.key')) && (await save()).paused === true, 'P pauses: cover over the sum, keys hidden, saved');
  const tPaused = (await save()).elapsed;
  await page.waitForTimeout(1200);
  check((await save()).elapsed === tPaused, 'clock stops while paused');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')) && (await save()).paused === false, 'Esc resumes');
  await page.reload();
  await page.waitForSelector('.key', { state: 'attached' });
  st = await save();
  check(await page.isVisible('#pause-ov') && st.code === 'S3-00042' && st.map[l3[0]] === g3.solution[l3[0]], 'reopen: the same game, its letters kept, opens paused');
  await page.click('#resume');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const tHid = (await save()).elapsed;
  await page.waitForTimeout(800);
  check((await save()).elapsed === tHid, 'clock stops when the page is hidden');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });

  // ---- no-solution twist ----
  check((await page.getAttribute('#twist', 'aria-pressed')) === 'false' && !(await page.isVisible('#nosol')), 'twist is off by default; no No solution button');
  await page.click('#twist');
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.letters.settings')).twist)) === true, 'twist setting is saved');
  await page.click('#new');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code !== 'S3-00042');
  st = await save();
  check(/^S3N-\d{5}$/.test(st.code) && await page.isVisible('#nosol') && await page.isVisible('#twist-tag'), 'with the twist on, New gives an S3N- code with a No solution button');
  const yes = firstTwist(2, false), none = firstTwist(2, true);
  await open(yes.code);
  await page.click('#nosol');
  check((await save()).mistakes === 1 && (await toast()).includes('does have an answer') && !(await page.isVisible('#overlay.show')),
    'No solution on a solvable twist puzzle: a mistake, play goes on (' + yes.code + ')');
  await page.click('#check');
  check((await toast()).includes('Fill every letter'), 'twist Check waits until every letter is filled');
  await open(none.code);
  await page.click('#nosol');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'No solution!' && (await save()).solved === true, 'No solution on a proven no-answer puzzle wins (' + none.code + ')');
  ss = await stats();
  check(ss.won === 2 && ss.played >= 3, 'stats record the twist win');
  await page.click('#ov-close');
  await page.click('#twist');
  await page.click('#new');
  await page.waitForFunction(() => /^S2-/.test((JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code));
  check(!(await page.isVisible('#nosol')), 'twist off again: plain codes, no No solution button');

  // ---- Enter code box, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'banana');
  await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a puzzle code'), 'Enter #: a bad code gets a clear message');
  await page.fill('#code-input', 's1 7');
  await page.click('#code-go');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code === 'S1-00007');
  check(true, 'Enter #: "s1 7" plays S1-00007');
  await page.selectOption('#level', '4');
  await page.waitForFunction(() => /^S4-/.test((JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code));
  await page.click('#daily');
  const want = L.dailyCode(4, new Date());
  await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.letters.v1')) || {}).code === c, want);
  check(await page.isVisible('#daily-tag') && (await page.locator('.key').count()) === L.letters(L.fromCode(want).puzzle).length, 'Daily plays today\'s Level 4 puzzle ' + want + ' with a Daily tag');
  await page.screenshot({ path: path.join(OUT, 'letters-l4.png'), fullPage: true });

  // ---- stats page ----
  await page.goto(BASE + 'stats/');
  await page.waitForSelector('#stats-letters');
  const fv = (f) => page.textContent(`#stats-letters [data-field="${f}"] dd`);
  check((await fv('won')) === '2' && (await fv('sum-hints')) === '2' && (await page.textContent('#stats-letters')).includes('Level 2'), 'Stats page: Letter Sums solved, hints used, best per level');

  // ---- every file precached, no external requests ----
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
  for (const [url, sel] of [[GAME, '.key'], [GAME + 'index.html', '.key'], [GAME + '?p=S1-00042', '.key'], [BASE + '#categories', 'a.card[href="games/letters/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'S1-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
