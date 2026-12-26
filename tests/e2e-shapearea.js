// Browser test for Shape Area. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8799] node tests/e2e-shapearea.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const A = require('../games/shapearea/shapearea.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-shapearea');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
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
// The first code of a level whose puzzle fits `pred`.
function find(lv, pred) {
  for (let s = 0; s < 5000; s++) { const p = A.fromCode(lv + '-' + s); if (pred(p)) return p; }
  throw new Error('no puzzle for ' + lv);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/shapearea/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  const ctxOpts = (w, more) => Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, more || {});
  async function newPage(cx) {
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    cx.on('request', (r) => requested.add(r.url()));
    return page;
  }
  const context = await browser.newContext(ctxOpts(390));
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${PORT}` });
  const page = await newPage(context);

  const save = (pg) => (pg || page).evaluate(() => JSON.parse(localStorage.getItem('og.shapearea.v1')));
  const stats = (pg) => (pg || page).evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.shapearea || null; });
  const open = async (code, pg) => {
    pg = pg || page;
    await pg.goto(GAME + '?p=' + code);
    await pg.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.shapearea.v1')) || {}).code === c, code);
    await pg.waitForSelector('#fig svg');
  };
  const typeNum = async (v, pg) => { for (const ch of A.fmt(v)) await (pg || page).click(`#pad [data-k="${ch}"]`); };
  const shot = async (name, pg) => { if (!SHOTS) return; await sleep(250); await (pg || page).screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const mode = async (m, pg) => { await (pg || page).click(m === 'steps' ? '#mode-steps' : '#mode-type'); };
  // Steps: tap each plan rule's chip, and type the sum's answer at P6 and Challenge.
  const playSteps = async (p, pg) => {
    pg = pg || page;
    for (const i of p.plan) {
      await pg.click(`.chip[data-chip="${p.rules[i].chip}"]`);
      if (p.level === '6' || p.level === 'C') { await typeNum(p.vals[p.rules[i].out], pg); await pg.click('#pad [data-k="ok"]'); }
    }
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) { const res = await page.goto(BASE).catch(() => null); if (res && res.ok()) break; await sleep(250); }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-maths a.card[href="games/shapearea/"]'), 'menu: Shape Area card in Maths puzzles');
  await page.click('a.card[href="games/shapearea/"]');
  await page.waitForSelector('#fig svg');
  check((await save()).level === '4' && await page.isVisible('#pad'), 'first visit: a P4 puzzle in Type answer, pad shown');
  const opts = await page.$$eval('#level option', (os) => os.map((o) => o.textContent));
  check(opts.join(',') === 'P4,P5,P6,Challenge', 'levels: P4, P5, P6, Challenge');

  // ---- Type answer: a wrong try shakes, then the right one solves ----
  const p4 = find('4', (p) => p.tpl === 'rect-side');
  await open(p4.code);
  check(await page.isDisabled('#pad [data-k="."]'), 'P4: the point key is greyed (whole numbers)');
  check((await page.textContent('#ans-unit')) === 'cm' && (await page.textContent('#ans-x')) === '?', 'answer line: ? = ... cm, unit printed');
  await typeNum(p4.vals.s + 1); await page.click('#pad [data-k="ok"]');
  check(await page.evaluate(() => document.getElementById('ans').classList.contains('shake')), 'wrong answer: the answer line shakes');
  check((await save()).wrong === 1 && (await page.textContent('#say')).includes('Not yet') && (await page.textContent('#ans-val')) === '', 'wrong answer: counted, "Not yet", cleared');
  await shot('type-p4-390');
  await page.keyboard.type(A.fmt(p4.vals.s)); await page.keyboard.press('Enter');
  await page.waitForSelector('#done:not([hidden])');
  check((await page.textContent('#done-stamp')) === 'Solved' && (await save()).solved, 'Type answer (keys): solved, green Solved stamp');
  let st = await stats();
  check(st && st.won === 1 && st.played === 1 && st.sums.wrong === 1 && st.best.l4, 'stats: solved, wrong tries, best time at P4');
  check(await page.isHidden('#pad-wrap') && await page.isDisabled('#hint'), 'solved: pad gone, hint off');

  // ---- Steps at P4: the game writes each line ----
  const lp = A.fromCode('4-00010');
  await open(lp.code);
  await mode('steps');
  check(await page.isHidden('#pad-wrap') && (await page.$$('.chip')).length === 4, 'P4 Steps: 4 chips, no pad');
  await page.click('.chip[data-chip="add"]');
  check((await save()).wrong === 1 && (await page.textContent('#say')).includes('Add sides needs'), 'Steps: a chip that does not fit says why and counts');
  await page.click('.chip[data-chip="opp"]');
  check((await page.$$('#lines li')).length === 1 && (await page.textContent('#lines')).includes('a = 10 \u2212 5 = 5 cm'), 'Steps: Opposite sides writes a = 10 - 5 = 5 cm');
  await page.click('#fig [data-part="b"]');
  check(await page.$('#fig [data-part="b"].sel') !== null, 'Steps: tapping b on the figure picks it');
  await page.click('.chip[data-chip="opp"]');
  await shot('steps-p4-390');
  // save + reload mid game: paused, same lines
  await page.reload(); await page.waitForSelector('#fig svg');
  check(await page.isVisible('#resume') && (await page.$$('#lines li')).length === 2, 'reload: starts paused, the two lines are back');
  await page.click('#resume');
  await page.click('.chip[data-chip="add"]');
  await page.waitForSelector('#done:not([hidden])');
  check((await page.$$('#lines li')).length === 3 && (await page.textContent('#lines')).includes('= 36 cm'.replace('36', String(lp.vals.P))), 'Steps P4: full solve in 3 lines');

  // ---- Hints at P5 in Steps: ring, then glow, then the step ----
  const p5 = find('5', (p) => p.tpl === 'rect-corner');
  await open(p5.code);
  await mode('steps');
  check((await page.$$('.chip')).length === 7, 'P5: 7 chips');
  await page.click('#hint');
  const nx = A.next(p5, A.givenSet(p5)), nxOut = p5.rules[nx].out, onFig = !!(await page.$(`#fig [data-part="${nxOut}"]`));
  check((await page.textContent('#say')).includes('Hint 1 of 3') && (!onFig || await page.$(`#fig [data-part="${nxOut}"].ring`)), 'hint 1: names the next part (ring on the figure when drawn)');
  await page.click('#hint');
  check(await page.$(`.chip.glow[data-chip="${p5.rules[nx].chip}"]`) !== null && (await page.textContent('#say')).includes('Hint 2 of 3'), 'hint 2: the chip to use glows, one line why');
  await shot('hint-p5-390');
  await page.click('#hint');
  check((await page.$$('#lines li')).length === 1 && (await save()).hints === 3, 'hint 3: fills the step; 3 hints counted');
  await page.click('#undo');
  check((await page.$$('#lines li')).length === 0, 'Undo takes the line back');
  await page.click('#giveup');
  await page.waitForSelector('#done:not([hidden])');
  check((await page.textContent('#done-stamp')) === 'Answer shown' && (await page.$$('#lines li')).length === p5.steps, 'Show answer: the full working, not solved');
  st = await stats();
  check(st.sums.gaveup === 1, 'stats: answers shown');

  // ---- P6 Steps: the player types each line ----
  const p6 = find('6', (p) => p.steps >= 2 && p.pis === '3.14' && !Number.isInteger(p.vals[p.targets[0]]));
  await open(p6.code);
  check(!(await page.isDisabled('#pad [data-k="."]')) && (await page.textContent('#given')).includes('3.14'), 'P6: point key on, the card says which pi');
  await mode('steps');
  await page.click(`.chip[data-chip="${p6.rules[p6.plan[0]].chip}"]`);
  check(await page.isVisible('#pad') && (await page.textContent('#lines li.now')).includes('= ?'), 'P6 Steps: the line waits for your answer (= ?)');
  await page.click('#undo');
  await playSteps(p6);
  await page.waitForSelector('#done:not([hidden])');
  check((await save()).solved && (await page.$$('#lines li')).length === p6.steps, 'P6 Steps: full solve, decimals typed');

  // ---- Challenge Type answer: x, then y ----
  const pc = find('C', (p) => p.tpl === 'sq-circle');
  await open(pc.code);
  await mode('type');
  check((await page.textContent('#ans-x')) === 'x' && (await page.textContent('#ask')).includes('then'), 'Challenge: x first');
  await typeNum(pc.vals.x); await page.click('#pad [data-k="ok"]');
  check((await page.textContent('#ans-x')) === 'y' && (await page.textContent('#ans-unit')) === 'cm\u00b2' && (await page.textContent('#say')).includes('\u2713'), 'Challenge: x ticked, now y in cm2');
  await shot('type-ch-390');
  await typeNum(pc.vals.y); await page.click('#pad [data-k="ok"]');
  await page.waitForSelector('#done:not([hidden])');
  check((await save()).solved, 'Challenge Type answer: solved with x then y');
  await shot('win-ch-390');

  // ---- Pause, daily, code dialog, level picker ----
  await page.click('#r-next');
  await page.waitForFunction(() => !JSON.parse(localStorage.getItem('og.shapearea.v1')).solved);
  await page.click('#pause');
  check(await page.isVisible('#pause-ov') && (await save()).paused, 'Pause covers the card');
  await page.click('#resume');
  await page.selectOption('#level', '5');
  check((await save()).level === '5', 'level picker: a new P5 puzzle');
  await page.click('#daily');
  const sd = await save();
  check(sd.code === A.dailyCode('5', new Date()) && sd.daily === A.dateKey(new Date()) && await page.isVisible('#daily-tag'), 'Daily: today\'s P5 code, tagged');
  await page.click('#enter'); await page.fill('#code-input', 'zz'); await page.click('#code-go');
  check((await page.textContent('#code-err')).includes('not a puzzle code'), '# Code: a bad code is refused');
  await page.fill('#code-input', 'c 22051'); await page.click('#code-go');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.shapearea.v1')).code === 'C-22051');
  check(true, '# Code: c 22051 opens C-22051');

  // ---- 320 wide, light and dark: nothing cut off ----
  for (const theme of ['light', 'dark']) for (const W of [390, 320]) {
    const cx = await browser.newContext(ctxOpts(W));
    const pg = await newPage(cx);
    await pg.goto(GAME);
    await pg.evaluate((t) => { localStorage.setItem('og.theme.v1', t); }, theme);
    await open('C-22051', pg);
    const fit = await pg.evaluate(() => {
      const sel = document.getElementById('level'), d = document.documentElement;
      const chal = Array.from(sel.options).find((o) => o.value === 'C');
      const c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(sel);
      c.font = cs.fontSize + ' ' + cs.fontFamily;
      const room = sel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.5;
      return { over: d.scrollWidth - d.clientWidth, sel: c.measureText(chal.textContent).width <= room, theme: d.dataset.theme || "light" };
    });
    check(fit.over <= 0 && fit.sel, `${W} ${theme}: no side scroll, "Challenge" fits the level picker`);
    if (theme === 'dark') {
      const col = await pg.evaluate(() => [getComputedStyle(document.querySelector('#fig .lb .tv')).fill, getComputedStyle(document.querySelector('.qcard')).backgroundColor]);
      check(fit.theme === 'dark' && col[0] !== col[1], `${W} dark: figure labels show on the dark card`);
    }
    await mode('steps', pg);
    await shot(`steps-ch-${W}-${theme}`, pg);
    await mode('type', pg);
    const lpp = A.fromCode('4-00010');
    await open(lpp.code, pg);
    await shot(`type-p4-${W}-${theme}`, pg);
    await mode('steps', pg);
    await playSteps(lpp, pg);
    await pg.waitForSelector('#done:not([hidden])');
    check(true, `${W} ${theme}: P4 Steps solve`);
    await shot(`win-p4-${W}-${theme}`, pg);
    const chips = await pg.$$eval('.chip', (cs) => cs.every((c) => c.scrollWidth <= c.clientWidth + 1));
    check(chips, `${W} ${theme}: chip words fit`);
    await cx.close();
  }

  // ---- reduced motion: no shake, no slide ----
  {
    const cx = await browser.newContext(ctxOpts(390, { reducedMotion: 'reduce' }));
    const pg = await newPage(cx);
    await open(p4.code, pg);
    await typeNum(p4.vals.s + 2, pg); await pg.click('#pad [data-k="ok"]');
    check(!(await pg.evaluate(() => document.getElementById('ans').classList.contains('shake'))) && (await save(pg)).wrong === 1, 'reduced motion: a wrong try counts with no shake');
    await open('4-00010', pg); await mode('steps', pg);
    await pg.click('.chip[data-chip="opp"]');
    check(await pg.$eval('#lines li', (li) => getComputedStyle(li).animationName) === 'none', 'reduced motion: lines appear still');
    await shot('reduced-390', pg);
    await cx.close();
  }

  // ---- stats page ----
  await page.goto(BASE + '#stats-shapearea');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-shapearea');
  check((await page.textContent('#stats-shapearea')).includes('Challenge'), 'Stats page: Shape Area with best per level');

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside network requests' + (external.length ? ': ' + external : ''));
  const notPre = [...requested].filter((u) => u.startsWith(GAME) && !precache.includes(u.split('?')[0]));
  check(notPre.length === 0, 'every Shape Area file is precached' + (notPre.length ? ': ' + notPre : ''));

  // ---- offline ----
  server.kill();
  await sleep(300);
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '#fig svg'], [GAME + '?p=6-00042', '#fig svg'], [BASE + '#categories', 'a.card[href="games/shapearea/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  check((await save()).code === '6-00042', 'offline: a code link still opens its puzzle');

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(`e2e-shapearea: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
