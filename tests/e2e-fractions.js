// Browser test for Fraction Pieces. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-fractions.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const X = require('../games/fractions/fractions.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-fractions');
const SUB = '/' + path.basename(ROOT) + '/';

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
// The first code of a style at a level.
function codeOf(level, kind) {
  for (let s = 0; s < 5000; s++) { const c = X.formatCode(level, s); if (X.fromCode(c).kind === kind) return c; }
  throw new Error('no ' + kind);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/fractions/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.fracs.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.fractions || null; });
  const say = () => page.textContent('#say');
  const open = async (code) => {
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.fracs.v1')) || {}).code === c, code);
    await page.waitForSelector('#art svg');
    if (await page.isVisible('#resume')) await page.click('#resume');
  };
  const type = async (text) => { for (const ch of text) await page.click(`#pad [data-k="${ch}"]`); };
  const ok = () => page.click('#pad [data-k="ok"]');
  const shaking = () => page.evaluate(() => !!document.querySelector('.shake'));

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-maths a.card[href="games/fractions/"]'), 'menu: Fraction Pieces card in Maths puzzles');
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await page.click('a.card[href="games/fractions/"]');
  await page.waitForSelector('#art svg');
  const first = await save();
  check(/^4-\d{5}$/.test(first.code) && (await page.inputValue('#level')) === '4', 'opens with a new P4 puzzle: ' + first.code);

  // ---- Steps: P5 2/3 + 1/4 style (add), cut, lines appear, type the answer ----
  const addCode = codeOf('5', 'add'), pa = X.fromCode(addCode);
  await open(addCode);
  await page.click('#m-steps');
  check(await page.isVisible('#cuts') && (await page.locator('#cuts .cut').count()) === pa.cuts.length, 'Steps: cut sizes shown: ' + pa.cuts);
  const bad = pa.cuts.find((c) => !pa.fits(c)), good = pa.cuts.find(pa.fits);
  await page.click(`.cut[data-c="${bad}"]`);
  check(/does not|Not every/.test(await say()) && (await page.locator('#lines li').count()) === 0, 'a size that does not fit: no lines, a plain message');
  await page.click(`.cut[data-c="${good}"]`);
  const nl = pa.lines(good).length;
  check((await page.locator('#lines li').count()) === nl, 'P5: the right size fills the ' + nl + ' working lines by itself');
  await type('1/99'); await ok();
  await page.waitForTimeout(50);
  const sv = await save();
  check(await shaking() && /Not yet/.test(await say()) && sv.tries === 1 && !sv.solved, 'wrong answer: shake, Not yet, a wrong try counted');
  await page.click('#pad [data-k="back"]'); await page.click('#pad [data-k="back"]'); await page.click('#pad [data-k="back"]'); await page.click('#pad [data-k="back"]');
  // An equal fraction counts, with a note.
  const eqv = pa.ans.n * 2 + '/' + pa.ans.d * 2;
  await type(eqv);
  await page.screenshot({ path: path.join(OUT, 'fractions-steps-390.png'), fullPage: true });
  await ok();
  await page.waitForSelector('#overlay.show');
  const w1 = await stats();
  check((await page.textContent('#ov-title')) === 'Solved' && await page.isVisible('#ov-badge') && /Simplest is/.test(await page.textContent('#ov-text')) && w1.won === 1 && w1.sums.steps === 1 && w1.sums.tries === 1,
    'Steps solve: Solved, Steps badge, "Simplest is" note, stats won 1, steps 1, tries 1');
  check(await page.isVisible('#stamp'), 'the green Solved stamp is on the board');
  await page.screenshot({ path: path.join(OUT, 'fractions-win-390.png') });
  await page.click('#ov-close');

  // ---- Type answer: skip the steps ----
  const setCode = codeOf('4', 'set'), ps = X.fromCode(setCode);
  await open(setCode);
  await page.click('#m-type');
  check(await page.isHidden('#cuts') && await page.isVisible('#pad') && await page.isDisabled('#pad [data-k="/"]'), 'Type answer: no cut row, pad shown, / greyed for a whole-number answer');
  await type(String(ps.ans.n)); await ok();
  await page.waitForSelector('#overlay.show');
  check(await page.isHidden('#ov-badge') && (await stats()).won === 2, 'Type answer solve: no Steps badge');
  await page.click('#ov-close');
  await page.click('#m-steps');

  // ---- P6: the player types each line ----
  const p6 = codeOf('6', 'ratio'), pr = X.fromCode(p6);
  await open(p6);
  await page.click(`.cut[data-c="${pr.ratio[0] + pr.ratio[1]}"]`);
  const L6 = pr.lines(pr.ratio[0] + pr.ratio[1]);
  check((await page.locator('#lines li').count()) === 1 && await page.isVisible('#lines .blank.on'), 'P6: one line at a time, the blank is waiting');
  await type(String(L6[0].a + 1)); await ok();
  check(await shaking() && (await save()).tries === 1, 'P6: a wrong line shakes');
  await page.click('#pad [data-k="back"]'); if (String(L6[0].a + 1).length > 1) await page.click('#pad [data-k="back"]');
  for (const l of L6) { await type(String(l.a)); await ok(); }
  check((await page.locator('#lines li.done').count()) === L6.length, 'P6: both lines typed');
  // Hints: ring, then glow + why, then it fills the answer in.
  await page.click('#hint');
  check(await page.locator('.ringed').count() === 1, 'hint 1: a dashed red ring on the next part');
  await page.click('#hint');
  check(await page.locator('.glow').count() === 1 && await page.evaluate(() => document.getElementById('say').classList.contains('why')), 'hint 2: the tool glows, one line why');
  await page.click('#hint');
  check((await page.textContent('#ans-t')) === String(pr.ans.n), 'hint 3: the answer is filled in: ' + await page.textContent('#ans-t'));
  await ok();
  await page.waitForSelector('#overlay.show');
  check((await stats()).sums.hints === 3, 'hints counted in stats');
  await page.click('#ov-close');

  // ---- Fill the whole: Steps only, pieces snap, pizza ----
  const fillCode = codeOf('4', 'fill'), pf = X.fromCode(fillCode);
  await open(fillCode);
  check(await page.isHidden('#pad') && await page.evaluate(() => document.getElementById('m-type').classList.contains('off')), 'Fill: Steps only (Type answer greyed, no pad)');
  await page.click('#m-type', { force: true });
  check(/Steps only/.test(await page.textContent('#status')), 'tapping Type answer on a Steps-only puzzle says so');
  await page.click('#v-pizza');
  const sol = X.solutionIdx(pf);
  // a wrong piece first (too big or off the answer), then undo
  await page.click(`.piece[data-i="${sol[0]}"]`);
  check((await save()).acts.length === 1 && await page.locator('#art .pc').count() >= 1, 'a tapped piece snaps into the pizza');
  await page.click('#undo');
  check((await save()).acts.length === 0, 'Undo takes the piece back');
  await page.click(`.piece[data-i="${sol[0]}"]`);
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('#art svg');
  const s2 = await save();
  check(s2.paused && await page.isVisible('#pause-ov') && s2.acts.length === 1 && s2.view === 'pizza', 'reload: same pieces, pizza view, opens paused');
  await page.click('#resume');
  for (const i of sol.slice(1)) await page.click(`.piece[data-i="${i}"]`);
  await page.waitForSelector('#overlay.show');
  check((await page.textContent('#ov-badge')) === 'Pieces placed', 'Fill solved with the pieces: Pieces placed badge');
  await page.click('#ov-close');
  await page.screenshot({ path: path.join(OUT, 'fractions-fill-pizza-390.png'), fullPage: true });
  await page.click('#v-bars');

  // ---- Balance, fewest: too big refused; level with too many is not a win ----
  const fw = codeOf('C', 'fewest'), pw = X.fromCode(fw);
  await open(fw);
  const big = pw.tray.findIndex((t) => t.bits > X.trayState(pw, []).goal);
  if (big >= 0) {
    await page.click(`.piece[data-i="${big}"]`);
    check(/too big/.test(await say()) && (await save()).acts.length === 0, 'a piece too big for the gap is refused');
  }
  const goal = X.trayState(pw, []).goal;
  const small = pw.tray.map((t, i) => i).filter((i) => goal % pw.tray[i].bits === 0 && goal / pw.tray[i].bits > pw.min).pop();
  if (small != null) {
    const g = goal / pw.tray[small].bits;
    for (let i = 0; i < g; i++) await page.click(`.piece[data-i="${small}"]`);
    check(/fewer/.test(await say()) && !(await save()).solved, 'level with ' + g + ' small pieces: not the fewest, not a win');
    for (let i = 0; i < g; i++) await page.click('#undo');
  }
  for (const i of X.solutionIdx(pw)) await page.click(`.piece[data-i="${i}"]`);
  await page.waitForSelector('#overlay.show');
  check((await save()).solved, 'the fewest pieces win: ' + pw.min);
  await page.screenshot({ path: path.join(OUT, 'fractions-fewest-390.png') });
  await page.click('#ov-close');

  // ---- Show answer ----
  await open(codeOf('5', 'mixadd'));
  await page.click('#giveup');
  await page.waitForSelector('#overlay.show');
  const st = await stats();
  check((await page.textContent('#ov-title')) === 'The answer' && st.sums.gaveup === 1 && (await save()).gaveUp, 'Show answer: the answer, counted as not solved');
  await page.click('#ov-close');

  // ---- keys, pause, Enter #, daily ----
  await open(codeOf('4', 'equal'));
  await page.click('#m-type');
  await page.keyboard.press('7'); await page.keyboard.press('Backspace');
  await page.keyboard.press('p');
  check((await save()).paused && await page.isVisible('#pause-ov') && await page.isHidden('#q-text'), 'P pauses and hides the puzzle');
  await page.keyboard.press('Escape');
  check(!(await save()).paused, 'Esc resumes');
  await page.click('#enter');
  await page.fill('#code-input', 'nope'); await page.click('#code-go');
  check(/not a puzzle code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', 'c 77'); await page.click('#code-go');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.fracs.v1')) || {}).code === 'C-00077');
  check((await page.inputValue('#level')) === 'C', 'Enter #: c 77 opens C-00077, the picker shows Challenge');
  await page.click('#daily');
  const want = X.dailyCode('C', new Date());
  await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.fracs.v1')) || {}).code === c, want);
  check(await page.isVisible('#daily-tag'), "Daily plays today's Challenge puzzle " + want);

  // ---- 390 + 320, light + dark: fits, the C picker, the 1/12 label ----
  for (const theme of ['light', 'dark']) {
    for (const W of [390, 320]) {
      await page.setViewportSize({ width: W, height: 800 });
      await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
      await open(codeOf('C', 'fewest'));
      const m = await page.evaluate(() => {
        const sel = document.getElementById('level'), h1 = document.querySelector('.bar h1');
        const p12 = [...document.querySelectorAll('.piece')].find((b) => /1 over 12|1\/12/.test(b.getAttribute('aria-label')));
        const lab = p12 && p12.querySelector('.fr'), pr = p12 && p12.getBoundingClientRect(), lr = lab && lab.getBoundingClientRect();
        return { sw: document.documentElement.scrollWidth, opt: sel.options[sel.selectedIndex].textContent, selFits: (() => { const cs = getComputedStyle(sel), c = document.createElement('canvas').getContext('2d'); c.font = cs.font; return sel.clientWidth >= c.measureText(sel.options[sel.selectedIndex].textContent).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) - 1; })(), selW: sel.clientWidth, selR: sel.getBoundingClientRect().right,
          h1: h1.scrollWidth <= h1.clientWidth + 1, lab: !!lab && lr.left >= pr.left - 0.5 && lr.right <= pr.right + 0.5, pw: pr ? Math.round(pr.width) : 0,
          theme: document.documentElement.dataset.theme, minKey: Math.min(...[...document.querySelectorAll('.piece, #cuts .btn, .tools .btn')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().height)) };
      });
      check(m.sw <= W && m.selR <= W && m.h1 && m.theme === theme, `${W} px ${theme}: no sideways scroll (${m.sw}), title fits, picker inside ` + JSON.stringify(m));
      check(m.opt === 'Challenge' && m.selFits, `${W} px: the closed picker shows "${m.opt}" whole`);
      check(m.lab && m.pw >= 44 && m.minKey >= 44, `${W} px: the 1/12 piece label fits inside its ${m.pw} px piece; taps >= 44 px`);
      check(await page.$eval('#board', (e) => e.classList.contains('no-zoom')), `${W} px: the board is no-zoom`);
      await page.screenshot({ path: path.join(OUT, `fractions-${theme}-${W}.png`), fullPage: true });
      // a cut puzzle at this size too
      await open(codeOf('6', 'howmany'));
      await page.click('#m-steps');
      const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw2 <= W, `${W} px ${theme}: a cut puzzle fits (${sw2})`);
      await page.screenshot({ path: path.join(OUT, `fractions-cut-${theme}-${W}.png`), fullPage: true });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- reduced motion: no shake or snap animation runs ----
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    cx.on('request', (r) => requested.add(r.url()));
    await p.goto(GAME + '?p=' + addCode);
    await p.waitForSelector('#art svg');
    await p.click('#m-type');
    for (const ch of '1/99') await p.click(`#pad [data-k="${ch}"]`);
    await p.click('#pad [data-k="ok"]');
    const anims = await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.getTiming().duration > 50 && a.playState === 'running').length);
    check(anims === 0 && /Not yet/.test(await p.textContent('#say')), 'reduced motion: a wrong answer still says Not yet, with no shake running');
    await cx.close();
  }

  // ---- Continue on the menu, stats page ----
  await open(codeOf('5', 'times'));
  await page.click('#m-type');
  await type('1');
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue')).includes('Fraction Pieces'), 'menu Continue lists Fraction Pieces');
  await page.goto(BASE + '#stats-fractions');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-fractions');
  const fv = (f) => page.textContent(`#stats-fractions [data-field="${f}"] dd`);
    check((await fv('won')) === '5' && (await fv('sum-gaveup')) === '1' && (await page.textContent('#stats-fractions')).includes('Challenge'), 'Stats page: Fraction Pieces solved 5, answers shown 1, levels');

  // ---- every file precached, no outside requests ----
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...swSrc.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0].split('#')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '#art svg'], [GAME + 'index.html', '#art svg'], [GAME + '?p=6-00042', '#art svg'], [BASE + '#categories', 'a.card[href="games/fractions/"]']]) {
    let okk = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); okk = true; } catch (e) { /* reported */ }
    check(okk, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === '6-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
