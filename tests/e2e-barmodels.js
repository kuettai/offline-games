// Browser test for Bar Models. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-barmodels.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const BM = require('../games/barmodels/barmodels.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-barmodels');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.bars.v1';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
function free(p) {
  return new Promise((res) => { const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true))); s.listen(p, '127.0.0.1'); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) { const p = lo + Math.floor(Math.random() * (hi - lo + 1)); if (p !== 8765 && p !== 8000 && await free(p)) return p; }
  throw new Error('no free port in ' + lo + '-' + hi);
}
// The first code of a level whose puzzle has this type.
function find(level, type, test) {
  for (let i = 0; i < 5000; i++) { const c = level + '-' + String(i).padStart(5, '0'), p = BM.fromCode(c); if (p.type === type && (!test || test(p))) return p; }
  throw new Error('no ' + type);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`, GAME = BASE + 'games/barmodels/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = (p) => (p || page).evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.barmodels || null; });
  const open = async (code, p) => {
    p = p || page;
    await p.goto(GAME + '?p=' + code);
    await p.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, code]);
    if ((await save(p)).paused) await p.click('#resume');
  };
  const type = async (v, p) => { for (const ch of String(v)) await (p || page).click(`#pad [data-k="${ch}"]`); await (p || page).click('#pad [data-k="ok"]'); };
  // Builds a model through the tools, as a player would.
  const build = async (M, p) => {
    p = p || page;
    for (const b of M.bars) {
      await p.click('#t-bar');
      await p.click(`#chips [data-q="${b.q}"]`);
      for (let n = 1; n < b.n; n++) await p.click('#st-plus');
      for (const v of b.bits) { await p.click('#t-bit'); if (v === '?') await p.click('#pad [data-k="?"]'); else if (v != null) await type(v, p); }
    }
    for (const br of M.braces) {
      await p.click('#t-brace');
      if (br.k === 't') { await p.click(`[data-bar="${br.i0}"][data-part="0"]`); await p.click(`[data-bar="${br.i1}"][data-part="0"]`); }
      else { await p.click(`[data-bar="${br.bar}"][data-part="${br.a}"]`); await p.click(`[data-bar="${br.bar}"][data-part="${br.b}"]`); }
      if (br.lab === '?') await p.click('#pad [data-k="?"]'); else await type(br.lab, p);
    }
  };

  // ---- menu card ----
  for (let i = 0; i < 20; i++) { const res = await page.goto(BASE).catch(() => null); if (res && res.ok()) break; await new Promise((r) => setTimeout(r, 250)); }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#g-maths a.card[href="games/barmodels/"]'), 'menu: Bar Models card in Maths puzzles');
  await page.click('a.card[href="games/barmodels/"]');
  await page.waitForSelector('#story');
  const first = await save();
  check(first.code === BM.dailyCode('4', new Date()) && await page.isVisible('#daily-tag') && first.mode === 'steps', 'opens on today\'s P4 daily in Steps: ' + first.code);
  check(!/Singapore/i.test(await page.content()), 'the page never says Singapore');

  // ---- P4 Steps: build, Check, the units solve themselves, Model built ----
  const P4 = find('4', 'times', (p) => p.answer === p.chips[0].v);
  await open(P4.code);
  check((await page.textContent('#story')).includes(BM.storyText(P4).split('. ')[0]), 'story shown for ' + P4.code);
  check(await page.inputValue('#level') === '4' && (await page.textContent('#ans-unit')) === (P4.th.money ? 'dollars' : P4.th.n), 'level P4, unit printed after the answer line');
  await build(P4.model);
  const built = await save();
  check(BM.check(P4, built.M).ok && built.history.length > 0, 'the model built with the tools checks');
  await page.screenshot({ path: path.join(SHOTS, 'bars-build-390.png'), fullPage: true });
  await page.click('#t-check');
  await page.waitForSelector('#overlay.show', { timeout: 8000 });
  const L4 = P4.lines(1);
  check(await page.locator('#lines li').count() === L4.length && (await page.textContent('#lines li:last-child')).includes(String(P4.answer)), 'Check: ' + L4.length + ' lines solve themselves, the last is ' + P4.answer);
  check(await page.isVisible('#ov-badge') && (await page.textContent('#ov-stamp')) === 'Solved', 'win: Solved stamp and Model built badge');
  const unitTexts = await page.$$eval('#fig text.lab', (ts) => ts.map((t) => t.textContent));
  check(unitTexts.filter((t) => t === String(P4.U)).length === P4.model.bars[0].n + 1 && unitTexts.includes(String(P4.answer)), 'each unit fills with ' + P4.U + ', the ? shows ' + P4.answer);
  let st = await stats();
  check(st && st.won === 1 && st.sums.model === 1 && st.best.p4, 'stats: solved, with the model, best P4');
  await page.screenshot({ path: path.join(SHOTS, 'bars-win-390.png') });
  await page.click('#ov-close');

  // ---- a wrong model: red ring, one line, a wrong try ----
  const P4b = find('4', 'diff');
  await open(P4b.code);
  const wrongM = JSON.parse(JSON.stringify(P4b.model)); wrongM.bars[1].n = 2;
  await build(wrongM);
  await page.click('#t-check');
  let s = await save();
  check(!s.checked && s.tries === 1 && s.bad && await page.locator('#fig .bad').count() === 1 && /bar should be/.test(await page.textContent('#say')),
    'wrong model: a red ring and "' + (await page.textContent('#say')) + '"');
  check(await page.$eval('#ans', (e) => e.classList.contains('shake')), 'wrong Check shakes');
  // Undo the extra unit and the model checks.
  await page.click('[data-name="1"]');
  await page.click('#st-minus');
  await page.click('#t-check');
  await page.waitForSelector('#overlay.show', { timeout: 8000 });
  check((await save()).solved && (await save()).badge, 'fixed with − : solved with the model');
  await page.click('#ov-close');

  // ---- Type answer: wrong shakes, right wins with no badge ----
  const P5 = find('5', 'ratio');
  await open(P5.code);
  await page.click('#mode-type');
  check(await page.isHidden('#board') && await page.isDisabled('#pad [data-k="?"]'), 'Type answer hides the model; the ? key is greyed');
  await type(P5.answer + 1);
  s = await save();
  check(s.tries === 1 && !s.solved && /Not yet/.test(await page.textContent('#say')) && await page.$eval('#ans', (e) => e.classList.contains('shake')), 'a wrong answer: shake, Not yet, a wrong try');
  await page.click('#hint');
  check(/Hint 1 of 3/.test(await page.textContent('#say')) && !(await page.textContent('#say')).includes('= ' + P5.answer), 'Type answer hint 1: working, not the answer');
  await page.screenshot({ path: path.join(SHOTS, 'bars-type-390.png'), fullPage: true });
  await type(P5.answer);
  await page.waitForSelector('#overlay.show');
  check((await save()).solved && await page.isHidden('#ov-badge'), 'the right answer wins with no badge');
  await page.click('#ov-close');
  await page.click('#new');
  await page.click('#mode-steps');

  // ---- hints in Steps: ring, then the tool glows, then it is done ----
  const P5b = find('5', 'gave');
  await open(P5b.code);
  await page.click('#hint');
  check(await page.locator('#fig .ring-mark').count() === 1 && /Hint 1 of 3/.test(await page.textContent('#say')), 'hint 1: a dashed red ring on the next part');
  await page.click('#hint');
  check(await page.locator('#btools .glow').count() === 1 && /Hint 2 of 3/.test(await page.textContent('#say')), 'hint 2: the tool glows, one line why: ' + await page.locator('#btools .glow').textContent());
  await page.screenshot({ path: path.join(SHOTS, 'bars-hint-390.png'), fullPage: true });
  await page.click('#hint');
  s = await save();
  check(s.M.bars.length === 1 && s.hints === 3 && await page.isDisabled('#hint'), 'hint 3 adds the bar; no hints left');

  // ---- save and reload mid-build: same model, paused ----
  await page.click('#t-bar');
  await page.waitForTimeout(1100);
  await page.reload();
  await page.waitForSelector('#story');
  s = await save();
  check(s.paused && await page.isVisible('#pause-ov') && s.M.bars.length === 2 && s.hints === 3, 'reload: same model, opens paused');
  await page.click('#resume');
  await page.click('#pause');
  check((await save()).paused && await page.$eval('#pad', (e) => getComputedStyle(e).visibility) === 'hidden', 'Pause hides the pad');
  await page.keyboard.press('p');

  // ---- Show answer ----
  await page.click('#giveup');
  await page.waitForSelector('#overlay.show');
  s = await save();
  check(s.solved && s.shown && (await page.textContent('#ov-stamp')) === 'Answer shown' && await page.locator('#lines li').count() === P5b.lines(1).length, 'Show answer: the model and the lines, not solved');
  st = await stats();
  check(st.sums.gaveup === 1, 'stats: answers shown 1');
  await page.click('#ov-close');

  // ---- P6 Steps: the player types each line ----
  const P6 = find('6', 'rem');
  await open(P6.code);
  await build(P6.model);
  await page.click('#t-check');
  s = await save();
  const L6 = P6.lines(1);
  check(s.checked && !s.solved && await page.locator('#lines li.now').count() === 1, 'P6 Check: the first line waits for you');
  await type(L6[0].v + 1);
  check((await save()).tries === 1 && (await save()).lineVals.length === 0, 'a wrong line: a wrong try');
  await page.screenshot({ path: path.join(SHOTS, 'bars-lines-390.png'), fullPage: true });
  for (let i = 0; i < L6.length; i++) {
    const at = (await save()).lineVals.length;
    if (at >= L6.length) break;
    await type(L6[at].v);
  }
  await page.waitForSelector('#overlay.show');
  check((await save()).solved && (await save()).badge, 'P6: every line typed, solved with the model');
  await page.click('#ov-close');

  // ---- Challenge: names above long bars, still fits ----
  const PC = find('C', 'remDiff');
  await open(PC.code);
  await build(PC.model);
  check(BM.check(PC, (await save()).M).ok, 'Challenge model (3 bars, ' + PC.model.bars[2].n + ' units) builds with the tools');
  await page.screenshot({ path: path.join(SHOTS, 'bars-challenge-390.png'), fullPage: true });

  // ---- Enter #, daily ----
  await page.click('#enter');
  await page.fill('#code-input', 'nope');
  await page.click('#code-go');
  check(/not a puzzle code/.test(await page.textContent('#code-err')), 'Enter #: a bad code is refused');
  await page.fill('#code-input', 'c 42');
  await page.click('#code-go');
  await page.waitForFunction((k) => (JSON.parse(localStorage.getItem(k)) || {}).code === 'C-00042', KEY);
  check(true, 'Enter #: c 42 opens C-00042');
  await page.selectOption('#level', '6');
  await page.waitForFunction((k) => /^6-/.test((JSON.parse(localStorage.getItem(k)) || {}).code), KEY);
  await page.click('#daily');
  const want = BM.dailyCode('6', new Date());
  await page.waitForFunction(([k, c]) => (JSON.parse(localStorage.getItem(k)) || {}).code === c, [KEY, want]);
  check(await page.isVisible('#daily-tag'), 'Daily plays today\'s P6 puzzle ' + want);

  // ---- 390 + 320, light + dark ----
  for (const scheme of ['light', 'dark']) {
    for (const W of [390, 320]) {
      const cx = await browser.newContext({ viewport: { width: W, height: 800 }, colorScheme: scheme, hasTouch: true });
      const p = await cx.newPage();
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('dialog', (d) => d.accept());
      cx.on('request', (r) => requested.add(r.url()));
      await open(P4.code, p);
      await p.selectOption('#level', 'C').catch(() => {});
      await open(PC.code, p);
      await build(PC.model, p);
      const m = await p.evaluate(() => {
        const sel = document.getElementById('level'), r = sel.getBoundingClientRect(), h = document.querySelector('.bar h1');
        const ctx = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(sel);
        ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        const need = ctx.measureText(sel.options[sel.selectedIndex].text).width + 26;
        const units = [...document.querySelectorAll('#fig rect.unit')].map((u) => u.getBoundingClientRect().width);
        return { sw: document.documentElement.scrollWidth, selR: r.right, selW: r.width, need, h1: h.scrollWidth <= h.clientWidth + 1, theme: document.documentElement.dataset.theme,
          minUnit: Math.min(...units), pad: document.querySelector('#pad .btn').getBoundingClientRect().height, tools: Math.min(...[...document.querySelectorAll('#btools .btn')].map((b) => b.getBoundingClientRect().height)) };
      });
      check(m.sw <= W && m.selR <= W && m.h1, `${W} ${scheme}: no sideways scroll (${m.sw}), header fits`);
      check(m.selW >= m.need - 2, `${W} ${scheme}: "Challenge" fits the level picker (${Math.round(m.selW)} >= ${Math.round(m.need)} px)`);
      check(m.theme === scheme, `${W} ${scheme}: theme ${m.theme}`);
      check(m.minUnit >= 17.5 && m.pad >= 44 && m.tools >= 44, `${W} ${scheme}: units ${m.minUnit.toFixed(1)} px, pad ${m.pad} px, tools ${m.tools} px`);
      await p.screenshot({ path: path.join(SHOTS, `bars-challenge-${scheme}-${W}.png`), fullPage: true });
      if (W === 320 && scheme === 'light') {
        await open(P4.code, p); await p.click('#new').catch(() => {});
        const q = find('4', 'more');
        await open(q.code, p); await build(q.model, p);
        await p.screenshot({ path: path.join(SHOTS, 'bars-build-320.png'), fullPage: true });
      }
      await cx.close();
    }
  }

  // ---- reduced motion: the lines appear at once ----
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    await open(P4.code, p);
    await build(P4.model, p);
    await p.click('#t-check');
    const n = await p.locator('#lines li').count(), ov = await p.isVisible('#overlay.show');
    const anim = await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#fig, #lines, #ans')).length);
    check(n === P4.lines(1).length && ov, 'reduced motion: every line at once, the win shows (' + n + ' lines)');
    check(anim === 0 || anim <= 1, 'reduced motion: no moving parts on the board (' + anim + ')');
    await cx.close();
  }

  // ---- Continue on the menu, stats page ----
  await open('C-00077');
  await page.click('#t-bar');
  await page.waitForTimeout(1100);
  await page.goto(BASE);
  await page.waitForSelector('#mine');
  check((await page.textContent('#continue')).includes('Bar Models'), 'menu Continue lists Bar Models');
  await page.goto(BASE + '#stats-barmodels');   // v1.211.0 stats are in the game's (i) sheet on the home page
  await page.waitForSelector('#stats-barmodels');
  check((await page.textContent('#stats-barmodels')).includes('Challenge') && (await page.textContent('#stats-barmodels [data-field="sum-model"] dd')) === '3', 'Stats page: Bar Models, solved with the model 3');

  // ---- every file precached, no outside requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no outside network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0].split('#')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, '#story'], [GAME + 'index.html', '#story'], [GAME + '?p=5-00042', '#story'], [BASE + '#categories', 'a.card[href="games/barmodels/"]']]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000, state: 'attached' }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.waitForTimeout(200);
  check((await save()).code === '5-00042', 'offline: a code link still opens its puzzle');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
