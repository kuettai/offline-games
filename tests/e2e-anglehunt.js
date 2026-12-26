// Browser test for Angle Hunt. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-anglehunt.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const A = require('../games/anglehunt/anglehunt.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-angle');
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
const chipOf = (p, st) => A.BY_ID[p.t].rels[st.rel].c;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/anglehunt/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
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

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.anglehunt.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.anglehunt || null; });
  const say = () => page.textContent('#say');
  const open = async (code, mode) => {
    if (mode) await page.evaluate((m) => localStorage.setItem('og.anglehunt.settings', JSON.stringify({ mode: m, level: '4' })), mode);
    await page.goto(GAME + '?p=' + code);
    await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.anglehunt.v1')) || {}).code === c, code);
    await page.waitForSelector('svg.fig', { state: 'attached' });
  };
  const type = async (n) => { for (const d of String(n)) await page.click(`#pad [data-k="${d}"]`); await page.click('#pad [data-k="ok"]'); };
  const tapMark = (v) => page.click(`.mk[data-v="${v}"] .tap`);
  // Play the worked plan in Steps mode; at P6 and Challenge, type each line's answer.
  const playSteps = async (p) => {
    for (const st of p.plan) {
      await tapMark(st.v);
      await page.click(`.chip[data-c="${chipOf(p, st)}"]`);
      if (p.level === '6' || p.level === 'C') await type(p.vals[st.v]);
    }
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-maths a.card[href="games/anglehunt/"]'), 'menu: Angle Hunt card in Maths puzzles');
  await page.click('a.card[href="games/anglehunt/"]');
  await page.waitForSelector('svg.fig', { state: 'attached' });
  const first = await save();
  check(/^4-\d{5}$/.test(first.code) && await page.isVisible('#pad') && !(await page.isVisible('#chips')), 'opens a new P4 puzzle in Type answer: ' + first.code);
  check(await page.textContent('.nts') === 'Not drawn to scale', 'the figure says Not drawn to scale');

  // ---- Type answer: wrong shakes and counts; x then y wins (Challenge) ----
  const cCode = 'C-00004', pc = A.fromCode(cCode);
  await open(cCode, 'T');
  check(/Find x, then y\./.test(await page.textContent('#ask')) && await page.inputValue('#level') === 'C', 'Challenge: Find x, then y; level picker on Challenge');
  await type(pc.vals[pc.x] + 1);
  check(await page.$eval('#answer', (e) => e.classList.contains('shake')) && (await save()).wrong === 1 && /Not yet/.test(await say()), 'a wrong answer shakes, says Not yet, counts a wrong try');
  await type(pc.vals[pc.x]);
  const s1 = await save();
  check(s1.found[pc.x] && (await page.textContent('#ans-v')) === 'y' && await page.textContent(`.mk[data-v="${pc.x}"] text`) === pc.vals[pc.x] + '\u00b0', 'x right: x fills in on the figure, the answer line asks for y');
  await page.screenshot({ path: path.join(OUT, 'angle-ch-typing-390.png'), fullPage: true });
  await type(pc.vals[pc.y]);
  await page.waitForSelector('#overlay.show');
  const won = await stats();
  check((await page.textContent('#ov-title')) === 'Solved' && (await save()).solved && won && won.won === 1 && await page.isVisible('#stamp'), 'y right: Solved stamp, saved solved, stats won 1');
  check((await page.textContent('#ov-wrong')) === '1', 'result shows 1 wrong try');
  await page.screenshot({ path: path.join(OUT, 'angle-win-390.png') });
  await page.click('#ov-close');

  // ---- Steps at P5: the game writes each line ----
  let p5 = null;
  for (let s = 1; !p5; s++) { const q = A.generate('5', s); if (q.plan.length === 2) p5 = q; }
  await open(p5.code, 'S');
  check(await page.isVisible('#chips') && !(await page.isVisible('#pad')) && (await page.locator('.chip').count()) === 8, 'Steps at P5: 8 rule chips, no pad');
  // A rule that does not fit: a reason, a wrong try.
  const st0 = p5.plan[0], wrongChip = A.LEVELS['5'].chips.find((c) => !A.tryStep(p5, {}, st0.v, c).ok);
  await tapMark(st0.v);
  await page.click(`.chip[data-c="${wrongChip}"]`);
  check((await save()).wrong === 1 && /(does not fit|needs the other angles)/.test(await say()), 'a rule that does not fit gives a reason and a wrong try: ' + await say());
  await tapMark(st0.v);
  await page.click(`.chip[data-c="${chipOf(p5, st0)}"]`);
  check((await page.locator('#lines li').count()) === 1 && (await page.textContent('#lines li')).includes('= ' + p5.vals[st0.v] + '\u00b0'), 'the right rule writes line 1: ' + await page.textContent('#lines li'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'angle-steps-390.png'), fullPage: true });
  await page.click('#undo');
  check((await page.locator('#lines li').count()) === 0 && !(await save()).found[st0.v], 'Undo takes back the line');
  await playSteps(p5);
  await page.waitForSelector('#overlay.show');
  check((await save()).solved && (await page.locator('#lines li').count()) === 2, 'Steps: a full P5 solve, two lines');
  await page.click('#ov-close');

  // ---- Steps at P6: the player types each line; hints ----
  let p6 = null;
  for (let s = 1; !p6; s++) { const q = A.generate('6', s); if (q.t !== 'sqEqui') p6 = q; }
  await open(p6.code, 'S');
  const h0 = p6.plan[0];
  await page.click('#hint');
  check(await page.$eval(`.mk[data-v="${h0.v}"] .ring`, (e) => e.style.display !== 'none') && /Hint 1 of 3/.test(await say()), 'Hint 1: a ring on the next angle');
  await page.click('#hint');
  check(await page.$eval(`.chip[data-c="${chipOf(p6, h0)}"]`, (e) => e.classList.contains('glow')) && /Hint 2 of 3/.test(await say()), 'Hint 2: its rule glows, with one line why');
  await page.click('#hint');
  check((await save()).found[h0.v] && (await save()).hints === 3 && (await page.locator('#lines li').count()) === 1, 'Hint 3 fills the angle; 3 hints counted');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'angle-hint-390.png'), fullPage: true });
  const st1 = p6.plan[1];
  await tapMark(st1.v);
  await page.click(`.chip[data-c="${chipOf(p6, st1)}"]`);
  check(await page.isVisible('#pad') && /= \?$/.test(await page.textContent('#lines li.now .t')), 'P6 Steps: the line ends "= ?" and the pad asks for it');
  await type(p6.vals[st1.v] + 2);
  check((await save()).wrong === 1 && await page.$eval('#answer', (e) => e.classList.contains('shake')), 'a wrong line answer shakes and counts');
  await type(p6.vals[st1.v]);
  check((await save()).found[st1.v] && (await page.locator('#lines li').count()) === 2, 'the right line answer fills it');

  // ---- save, reload (paused), pause ----
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('svg.fig', { state: 'attached' });
  const s2 = await save();
  check(s2.paused && await page.isVisible('#pause-ov') && s2.lines.length === 2 && s2.hints === 3, 'reload: same lines and hints, opens paused');
  await page.click('#resume');
  check(!(await save()).paused && !(await page.isVisible('#pause-ov')), 'Resume');
  for (const st of p6.plan.slice(2)) {
    await tapMark(st.v);
    await page.click(`.chip[data-c="${chipOf(p6, st)}"]`);
    await type(p6.vals[st.v]);
  }
  await page.waitForSelector('#overlay.show');
  check((await save()).solved && (await stats()).won === 3, 'Steps: a full P6 solve after reload');
  await page.click('#ov-close');

  // ---- Show answer ----
  await open('5-00042', 'T');
  await page.click('#giveup');
  await page.waitForSelector('#overlay.show');
  const pz = A.fromCode('5-00042');
  check((await page.textContent('#ov-title')) === 'Answer shown' && (await page.locator('#lines li').count()) === pz.plan.length && (await stats()).sums.gaveup === 1,
    'Show answer: every step shown, counted');
  await page.click('#ov-close');

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a puzzle code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', 'c 77');
  await page.click('#code-go');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.anglehunt.v1')) || {}).code === 'C-00077');
  check(true, 'Enter #: c 77 opens C-00077');
  await page.selectOption('#level', '6');
  await page.waitForFunction(() => /^6-/.test((JSON.parse(localStorage.getItem('og.anglehunt.v1')) || {}).code));
  await page.click('#daily');
  const want = A.dailyCode('6', new Date());
  await page.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.anglehunt.v1')) || {}).code === c, want);
  check(await page.isVisible('#daily-tag'), 'Daily plays today\'s P6 puzzle ' + want + ' with a Daily tag');

  // ---- 390 + 320, light + dark: fits, level picker, chips ----
  for (const theme of ['light', 'dark']) {
    for (const W of [390, 320]) {
      await page.setViewportSize({ width: W, height: 844 });
      await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
      for (const [code, mode] of [['C-00004', 'S'], ['6-00003', 'T']]) {
        await open(code, mode);
        if ((await save()).paused) await page.click('#resume');
        const m = await page.evaluate(() => {
          const sel = document.getElementById('level'), card = document.getElementById('card').getBoundingClientRect();
          const chips = [...document.querySelectorAll('.chip')].map((c) => c.getBoundingClientRect());
          const fig = document.querySelector('svg.fig').getBoundingClientRect();
          return { sw: document.documentElement.scrollWidth, theme: document.documentElement.getAttribute('data-theme'),
            selFits: sel.scrollWidth <= sel.clientWidth + 1, selText: sel.options[sel.selectedIndex].text,
            chipsIn: chips.filter((r) => r.width).every((r) => r.right <= card.right + 1 && r.height >= 44), figW: Math.round(fig.width),
            bg: getComputedStyle(document.querySelector('.card')).backgroundColor };
        });
        check(m.sw <= W && m.chipsIn && m.theme === theme && m.selFits, `${W} px ${theme} ${code}: no sideways scroll (${m.sw}), chips fit and 44 px tall, "${m.selText}" fits the picker`);
        await page.screenshot({ path: path.join(OUT, `angle-${code}-${mode}-${W}-${theme}.png`), fullPage: true });
      }
    }
  }
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await page.setViewportSize({ width: 390, height: 844 });
  check(await page.$eval('#card-wrap', (e) => e.classList.contains('no-zoom')), 'the card is no-zoom');

  // ---- reduced motion: no shake, no pop ----
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const rp = await cx.newPage();
    rp.on('pageerror', (e) => errors.push(String(e)));
    cx.on('request', (r) => requested.add(r.url()));
    rp.on('dialog', (d) => d.accept());
    await rp.goto(GAME + '?p=4-00009');
    await rp.waitForSelector('svg.fig', { state: 'attached' });
    const q = A.fromCode('4-00009');
    for (const d of String(q.vals[q.x] + 1)) await rp.click(`#pad [data-k="${d}"]`);
    await rp.click('#pad [data-k="ok"]');
    const anim = await rp.evaluate(() => getComputedStyle(document.getElementById('answer')).animationName);
    for (const d of String(q.vals[q.x])) await rp.click(`#pad [data-k="${d}"]`);
    await rp.click('#pad [data-k="ok"]');
    const moving = await rp.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none')).length);
    check(anim === 'none' && moving === 0, `reduced motion: no shake (${anim}), nothing moves (${moving})`);
    await rp.waitForSelector('#overlay.show');
    await rp.screenshot({ path: path.join(OUT, 'angle-reduced-390.png') });
    await cx.close();
  }

  // ---- Continue on the menu ----
  await open('5-00077', 'T');
  await type(1);
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue')).includes('Angle Hunt'), 'menu Continue lists Angle Hunt');

  // ---- stats page ----
  await page.goto(BASE + '#stats-anglehunt');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-anglehunt');
  check((await page.textContent('#stats-anglehunt')).includes('Challenge'), 'Stats page: Angle Hunt with its levels');

  // ---- every file precached, no outside requests ----
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...swText.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(GAME) && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every Angle Hunt file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, 'svg.fig'], [GAME + 'index.html', 'svg.fig'], [GAME + '?p=C-00042', 'svg.fig'], [BASE + '#categories', 'a.card[href="games/anglehunt/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === 'C-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
