// Browser test for v1.6.0 Hidden Sums (Division and Multiplication). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-hidden.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const H = require('../games/hidden/hidden.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-hidden');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/hidden/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const boxesOf = (p) => H.boxes(p).slice().sort((x, y) => x.r - y.r || x.c - y.c);
// The widest layout among the first 100 seeds of a level (for the 320 px check).
const widest = (mode, lv) => {
  let best = null;
  for (let s = 0; s < 100; s++) { const p = H.fromCode(`${mode}${lv}-${s}`); if (!best || p.layout.cols > best.layout.cols) best = p; }
  return best;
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

  const save = (m) => page.evaluate((m) => JSON.parse(localStorage.getItem('og.hidden.' + m + '.v1')), m || 'D');
  const stats = (id) => page.evaluate((id) => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games[id] || null; }, id);
  const toast = () => page.textContent('#status');
  const put = async (key, d) => { await page.click(`.box[data-key="${key}"]`); await page.click(`#pad [data-d="${d}"]`); };
  const open = async (code) => {
    const m = code[0];
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction(([m, c]) => (JSON.parse(localStorage.getItem('og.hidden.' + m + '.v1')) || {}).code === c, [m, code]);
    await page.waitForSelector('.box', { state: 'attached' });
  };
  const solveRest = async (p, m) => {
    for (const c of boxesOf(p)) {
      const s = await save(m);
      if (s.solved) break;
      if (s.grid[c.key] === c.v) continue;
      await put(c.key, c.v);
    }
  };

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');   // v1.44.0: every game's card is in Categories
  check((await page.evaluate((s) => { const h = document.querySelector(s); return h ? h.firstChild.textContent.trim() : null; }, 'a.card[href="games/hidden/"] h3')) === 'Hidden Sums' &&
    (await page.textContent('a.card[href="games/hidden/"] p')).includes('long division'), 'menu has a Hidden Sums card, "Fill in the long division..."');
  check(await page.locator('a.card').count() >= 7, 'menu lists at least 7 games (the exact count is in e2e-games.js)');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(/^v1\.([6-9]|\d{2,})\.\d+$/.test(CV), 'CACHE_VERSION is v1.6.0 or later: ' + CV);

  // ---- first open: Division, Level 1 ----
  await page.click('a.card[href="games/hidden/"]');
  await page.waitForSelector('.box', { state: 'attached' });
  let s0 = await save('D');
  check(/^D1-\d{5}$/.test(s0.code) && (await page.getAttribute('#tab-D', 'aria-selected')) === 'true' &&
    await page.locator('.box').count() === H.boxes(H.fromCode(s0.code)).length, 'first open: the Division tab with a Level 1 puzzle: ' + s0.code);

  // ---- a Division puzzle by link ----
  const code = 'D2-01234', g = H.fromCode(code), bx = boxesOf(g);
  await open(code);
  check(await page.locator('.box').count() === bx.length && await page.locator('#sheet .giv').count() === Object.keys(g.clues).length &&
    (await page.textContent('#code')) === code, '?p= opens that puzzle: one box per hidden digit, the clues printed');
  check(await page.locator('#sheet .rule').count() === g.layout.work.m && await page.locator('#sheet .vbar').count() === 1 &&
    await page.locator('#sheet .mark svg').count() === 1, 'worksheet: division bracket and bar, one rule per step');
  const givTexts = await page.$$eval('#sheet .giv', (els) => els.map((e) => e.textContent).sort().join(''));
  check(givTexts === Object.values(g.clues).map(String).sort().join(''), 'printed clues are the clue digits');
  // Two wrong and one right, then Check: says how many are wrong (not which).
  await put(bx[0].key, bx[0].v);
  await put(bx[1].key, (bx[1].v + 1) % 10);
  await put(bx[2].key, (bx[2].v + 3) % 10);
  await page.click('#check');
  let st = await save('D');
  check((await toast()).includes('2 boxes are wrong') && st.mistakes === 1, 'Check: "2 boxes are wrong", counts a mistake');
  await page.click('#undo');
  st = await save('D');
  check(st.grid[bx[2].key] == null, 'Undo takes back the last digit');
  // Keyboard: arrows move, digits fill, Backspace clears.
  await page.click(`.box[data-key="${bx[1].key}"]`);
  await page.keyboard.press('Backspace');
  check((await save('D')).grid[bx[1].key] == null, 'Backspace clears the selected box');
  const right = bx.find((c) => c.r === bx[1].r && c.c === bx[1].c + 1);
  if (right) {
    await page.keyboard.press('ArrowRight');
    check((await page.getAttribute(`.box[data-key="${right.key}"]`, 'class')).includes('on'), 'ArrowRight moves to the next box in the row');
    await page.keyboard.press('ArrowLeft');
  }
  const below = bx.filter((c) => c.r > bx[1].r).sort((a, b) => a.r - b.r || Math.abs(a.c - bx[1].c) - Math.abs(b.c - bx[1].c))[0];
  await page.keyboard.press('ArrowDown');
  check((await page.getAttribute(`.box[data-key="${below.key}"]`, 'class')).includes('on'), 'ArrowDown moves to the nearest box below');
  await page.keyboard.press(String(below.v));
  check((await save('D')).grid[below.key] === below.v, 'a digit key fills the selected box');
  // Hint 1, then Reveal (hint 2).
  await page.click('#hint');
  st = await save('D');
  const hText = await page.textContent('#hint-text');
  const want = H.stepHint(g, Object.fromEntries(Object.entries(st.grid)));
  check(st.hints === 1 && hText.includes('?') && hText === st.hintText && /Step \d|divisor|dividend/.test(hText), 'Hint gives one step of the working: ' + hText);
  check(want == null || (await page.getAttribute(`.box[data-key="${st.hintKey}"]`, 'class')).includes('on'), 'the hinted box is selected');
  await page.click('#hint');
  check((await save('D')).hints === 1, 'the same hint again is not counted twice');
  const filledBefore = Object.keys((await save('D')).grid).length;
  await page.click('#reveal');
  st = await save('D');
  const rev = Object.keys(st.revealed);
  const rc = bx.find((c) => c.key === rev[0]);
  check(rev.length === 1 && st.grid[rev[0]] === rc.v && st.hints === 2 && Object.keys(st.grid).length === filledBefore + 1 &&
    (await page.getAttribute(`.box[data-key="${rev[0]}"]`, 'class')).includes('given'), 'Reveal shows one box (locked), counts a hint');
  await page.click(`.box[data-key="${rev[0]}"]`);
  await page.click('#pad [data-d="0"]');
  check((await save('D')).grid[rev[0]] === rc.v, 'a revealed box cannot be changed');
  // Fill the rest: the last box auto-checks and wins.
  await solveRest(g, 'D');
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-title')) === 'Solved!' && (await page.textContent('#ov-hints')) === '2' &&
    (await page.textContent('#ov-code')) === code && (await page.textContent('#ov-mistakes')) === '1', 'solving shows Solved! with hints 2, mistakes 1, the code');
  let sd = await stats('hidden-div');
  check(sd && sd.played === 1 && sd.won === 1 && sd.best.l2 && sd.best.l2.timeMs > 0 && sd.sums.hints === 2 && sd.streak === 1,
    'Division stats: played 1, solved 1, Level 2 best time, hints 2, streak 1');
  check(!(await stats('hidden-mul')), 'Multiplication stats untouched');
  await page.click('#ov-share');
  await page.waitForTimeout(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip.includes(code) && clip.includes('2 hints') && /\d\d:\d\d/.test(clip) && clip.includes('?p=' + code) &&
    !clip.includes(String(g.a)) && !clip.includes(String(g.layout.work.q)), 'Share result: time, hints, code and link, no answer');
  await page.click('#ov-close');

  // ---- Multiplication tab ----
  await page.click('#tab-M');
  await page.waitForFunction(() => /^M1-/.test((JSON.parse(localStorage.getItem('og.hidden.M.v1')) || {}).code));
  check((await page.getAttribute('#tab-M', 'aria-selected')) === 'true' && (await save('D')).code === code, 'Multiplication tab starts its own game; the Division one is kept');
  const mc = 'M2-00005', gm = H.fromCode(mc);
  await open(mc);
  check(await page.locator('.box').count() === H.boxes(gm).length && (await page.textContent('#sheet .mark')).includes('\u00d7') &&
    await page.locator('#sheet .rule').count() === 2, 'Multiplication worksheet: x sign, two rules, one box per hidden digit');
  await page.click('#hint');
  const mh = await page.textContent('#hint-text');
  check(mh.includes('?') && (await save('M')).hints === 1, 'Multiplication hint: ' + mh);
  // Solve with the keyboard: select a box, type its digit.
  for (const c of boxesOf(gm)) {
    if ((await save('M')).solved) break;
    await page.click(`.box[data-key="${c.key}"]`);
    await page.keyboard.press(String(c.v));
  }
  await page.waitForSelector('#overlay.show');
  const sm = await stats('hidden-mul');
  sd = await stats('hidden-div');
  check(sm && sm.played === 1 && sm.won === 1 && sm.best.l2 && sm.sums.hints === 1 && sd.played === 1 && sd.sums.hints === 2,
    'Multiplication win goes to its own stats; Division stats unchanged');
  await page.screenshot({ path: path.join(OUT, 'mul-solved.png'), fullPage: true });
  await page.click('#ov-close');

  // ---- row pop (fx) when a whole number is filled, and pause / save / reopen ----
  const pc = 'D3-00042', gp = H.fromCode(pc), bp = boxesOf(gp);
  await page.click('#tab-D');
  await open(pc);
  await page.evaluate(() => { window.__pops = 0; const p = FX.pop; FX.pop = function () { window.__pops++; return p.apply(this, arguments); }; });
  const grp = {};
  bp.forEach((c) => { const k = c.r + c.g + c.i; (grp[k] = grp[k] || []).push(c); });
  const two = Object.values(grp).find((x) => x.length >= 2);
  await put(two[0].key, (two[0].v + 1) % 10);
  const pops1 = await page.evaluate(() => window.__pops);
  for (const c of two.slice(1)) await put(c.key, c.v);
  const pops2 = await page.evaluate(() => window.__pops);
  check(pops1 === 0 && pops2 === two.length, 'a small pop only when a whole number of boxes is filled (one wrong, so not tied to right answers)');
  await page.waitForTimeout(1200);
  await page.keyboard.press('p');
  check(await page.isVisible('#pause-ov') && !(await page.isVisible('#pad')) && (await save('D')).paused === true, 'P pauses: cover over the sum, pad hidden, saved');
  const tPaused = (await save('D')).elapsed;
  await page.waitForTimeout(1200);
  check((await save('D')).elapsed === tPaused, 'clock stops while paused');
  await page.keyboard.press('Escape');
  check(!(await page.isVisible('#pause-ov')) && (await save('D')).paused === false, 'Esc resumes');
  await page.reload();
  await page.waitForSelector('.box', { state: 'attached' });
  st = await save('D');
  check(await page.isVisible('#pause-ov') && st.code === pc && st.grid[two[1].key] === two[1].v, 'reopen: the same game, its digits kept, opens paused');
  await page.click('#resume');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const tHid = (await save('D')).elapsed;
  await page.waitForTimeout(800);
  check((await save('D')).elapsed === tHid && (await save('D')).paused === true, 'hidden page: clock stops and the game pauses');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  // Tabs keep their games.
  await page.click('#tab-M');
  await page.waitForFunction(() => document.getElementById('code').textContent.startsWith('M'));
  await page.click('#tab-D');
  await page.waitForFunction((c) => document.getElementById('code').textContent === c, pc);
  check((await save('D')).grid[two[1].key] === two[1].v, 'switching tabs back opens the Division game where it was');

  // ---- Enter code box, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'banana');
  await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a puzzle code'), 'Enter #: a bad code gets a clear message');
  await page.fill('#code-input', 'm3 7');
  await page.click('#code-go');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.hidden.M.v1')) || {}).code === 'M3-00007');
  check((await page.getAttribute('#tab-M', 'aria-selected')) === 'true', 'Enter #: "m3 7" plays M3-00007 on the Multiplication tab');
  await page.selectOption('#level', '4');
  await page.waitForFunction(() => /^M4-/.test((JSON.parse(localStorage.getItem('og.hidden.M.v1')) || {}).code));
  await page.click('#daily');
  const dm = H.dailyCode('M', 4, new Date());
  await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.hidden.M.v1')) || {}).code === c, dm);
  check(await page.isVisible('#daily-tag') && (await page.locator('.box').count()) === H.boxes(H.fromCode(dm)).length, "Daily plays today's Multiplication Level 4 puzzle " + dm);

  // ---- stats page ----
  await page.goto(BASE + '#stats-hidden-div');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-hidden-div');
  const fv = (id, f) => page.textContent(`#stats-${id} [data-field="${f}"] dd`);
  check((await fv('hidden-div', 'won')) === '1' && (await fv('hidden-div', 'sum-hints')) === '2' && (await fv('hidden-mul', 'won')) === '1' &&
    (await page.getAttribute('#stats-hidden-mul a.btn', 'href')) === 'games/hidden/?mode=M', 'Stats page: Division and Multiplication apart, Play opens the right tab');
  await page.click('#stats-hidden-mul a.btn');
  await page.waitForSelector('.box', { state: 'attached' });
  check((await page.getAttribute('#tab-M', 'aria-selected')) === 'true', '?mode=M opens the Multiplication tab');

  // ---- fits 320 px: the widest Level 4 layouts ----
  const narrow = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, hasTouch: true });
  const np = await narrow.newPage();
  for (const p of [widest('D', 4), widest('M', 4)]) {
    await np.goto(GAME + '?p=' + p.code);
    await np.waitForSelector('.box', { state: 'attached' });
    const m = await np.evaluate(() => {
      const sh = document.getElementById('sheet'), b = document.querySelector('.box').getBoundingClientRect();
      return { doc: document.documentElement.scrollWidth, sw: sh.scrollWidth, cw: sh.clientWidth, box: Math.round(b.width) };
    });
    check(m.doc <= 320 && m.sw <= m.cw && m.box >= 28, `320 px: ${p.code} (${p.layout.cols} columns) fits with no sideways scroll, boxes ${m.box}px`);
  }
  await narrow.close();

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
  for (const [url, sel] of [[GAME, '.box'], [GAME + 'index.html', '.box'], [GAME + '?p=D1-00042', '.box'], [BASE + '#categories', 'a.card[href="games/hidden/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save('D')).code === 'D1-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
