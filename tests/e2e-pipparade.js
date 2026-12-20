// Browser test for Pip Parade (v1.138.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipparade.js [outDir] [shotsDir]
// A stage won and one lost through the page's own lane buttons (time moved by PQUI.advance, the bot from
// tools/pipparade-bot.js picks), resume from the save, pause, keys, 390 and 320, light and dark, reduced motion,
// 0 outside requests, 0 console errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipparade');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const BOT = fs.readFileSync(path.join(ROOT, 'tools', 'pipparade-bot.js'), 'utf8');
const WIN_SEED = 1, LOSE_SEED = 6; // Hallway with Night Light: the bot wins seed 1 and loses seed 6 (tools/pipparade-sim.js play)

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipparade/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(w, opt) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opt || {}));
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.PQUI.get())));
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  async function fresh(page, theme) {
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }
    await page.evaluate((t) => { localStorage.removeItem('og.pipparade.v1'); localStorage.removeItem('og.stats.v1'); localStorage.setItem('og.theme.v1', t); }, theme || 'light');
    await page.reload();
    await page.addScriptTag({ content: BOT });
  }
  // Plays the fight to its end: time moves 0.5 s, then the bot's pick is clicked on the page.
  async function playOut(page) {
    for (let k = 0; k < 2400; k++) {
      await page.evaluate(() => window.PQUI.advance(0.5));
      const a = await page.evaluate(() => { const S = window.PQUI.get(); return S.phase === 'won' || S.phase === 'lost' ? { end: S.phase } : window.PQBot(S, window.PQ); });
      if (a && a.end) return a.end;
      if (a && a.charm) await page.click('#b-charm');
      else if (a) await page.click(`#lane [data-i="${a.tap}"]`);
    }
    return 'timeout';
  }

  for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
    const tag = W + ' ' + theme;
    const { context, page } = await open(W);
    await fresh(page, theme);
    check(await page.textContent('header.bar h1') === 'Pip Parade' && (await page.title()).startsWith('Pip Parade'), `${tag}: the page is called Pip Parade`);
    check(await page.locator('#stages [data-st]').count() === 5, `${tag}: 5 stages on the home`);
    check(!(await page.isDisabled('[data-st="0"]')) && await page.isDisabled('[data-st="1"]') && await page.isDisabled('[data-st="4"]'), `${tag}: only stage 1 open at first`);
    check(await page.locator('#charms [data-ch]').count() === 2, `${tag}: 2 charms`);
    check(!(await overflow(page)), `${tag}: home has no sideways scroll`);
    await shot(page, `pq-home-${theme}-${W}`);

    // a win, through the lane buttons
    await page.click('[data-ch="light"]');
    await page.click('#b-start');
    check(await page.isVisible('#v-game') && await page.isVisible('#scene'), `${tag}: Start opens the fight`);
    await page.evaluate((s) => { window.PQUI.manual(); window.PQUI.start(0, 'light', s); }, WIN_SEED);
    check((await st(page)).phase === 'walk', `${tag}: the party walks in first`);
    await page.evaluate(() => window.PQUI.advance(4));
    const mid = await st(page);
    check(mid.phase === 'fight' && mid.lane.length >= 1 && await page.locator('#lane .blk').count() === mid.lane.length, `${tag}: blocks in the lane (${mid.lane.length}) match the buttons`);
    check(await page.locator('#units .u.f').count() >= 1 && await page.locator('#units .u.h').count() === 3, `${tag}: the party and a foe in the scene`);
    const lbl = await page.getAttribute('#lane [data-i="0"]', 'aria-label');
    check(/^(Pip|Peg|Brew), (1 block|[23]-chain), /.test(lbl), `${tag}: a block has a label: ${lbl}`);
    check(!(await overflow(page)), `${tag}: fight has no sideways scroll`);
    await shot(page, `pq-fight-${theme}-${W}`);
    const end = await playOut(page);
    check(end === 'won', `${tag}: the bot wins the Hallway through the page (${end})`);
    check(await page.isVisible('#ov') && /Hallway cleared/.test(await page.textContent('#ov-panel')), `${tag}: the win panel`);
    const sv = await page.evaluate(() => window.PQUI.save());
    check(sv.run === null && sv.stars[0] >= 1, `${tag}: save has stars and no run`);
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1') || '{}'));
    check(JSON.stringify(stats).includes('pipparade'), `${tag}: Stats recorded the win`);
    await shot(page, `pq-won-${theme}-${W}`);
    await page.click('#ov-home');
    check(!(await page.isDisabled('[data-st="1"]')), `${tag}: the win opens stage 2`);

    // a loss
    await page.evaluate((s) => window.PQUI.start(0, 'light', s), LOSE_SEED);
    const end2 = await playOut(page);
    check(end2 === 'lost' && /The party fell/.test(await page.textContent('#ov-panel')), `${tag}: a lost stage shows The party fell (${end2})`);
    await shot(page, `pq-lost-${theme}-${W}`);
    await page.click('#ov-home');

    if (W === 390 && theme === 'light') {
      // keys, pause, resume from the save
      await page.evaluate(() => window.PQUI.start(1, 'bottle', 99));
      await page.evaluate(() => window.PQUI.advance(5));
      const a = await st(page);
      await page.focus('#lane [data-i="0"]');
      await page.keyboard.press('1');
      const b = await st(page);
      check(b.lane.length < a.lane.length, `${tag}: key 1 taps the first block (${a.lane.length} -> ${b.lane.length})`);
      await page.keyboard.press('p');
      check(await page.isVisible('#ov') && /Paused/.test(await page.textContent('#ov-panel')), `${tag}: P pauses`);
      await page.keyboard.press('Escape');
      check(await page.isHidden('#ov'), `${tag}: Escape resumes`);
      await page.click('#b-pause'); await page.click('#ov-quit');
      check(await page.isVisible('#cont') && /Kitchen/.test(await page.textContent('#cont-what')), `${tag}: Home shows Continue for the Kitchen fight`);
      await page.reload();
      await page.click('#b-cont');
      await page.evaluate(() => window.PQUI.manual());
      const c = await st(page);
      check(c.stage === 1 && c.t === b.t && JSON.stringify(c.lane) === JSON.stringify(b.lane), `${tag}: Continue resumes the same fight (t ${c.t})`);
      // real time runs on its own
      await page.reload(); await page.click('#b-cont');
      const t1 = (await st(page)).t; await page.waitForTimeout(1200); const t2 = (await st(page)).t;
      check(t2 > t1, `${tag}: time runs (${t1} -> ${t2})`);
      await page.click('#b-menu');
      check(await page.isVisible('#sheet'), `${tag}: the menu opens and pauses`);
      await page.click('#sheet [data-o="0"]');
      // How to play
      await page.click('#b-pause'); await page.click('#ov-how');
      check(await page.isVisible('#v-how') && await page.locator('#how-heroes tr').count() === 3 && await page.locator('#how-foes tr').count() === 5, `${tag}: How to play lists 3 heroes and 5 foes`);
      await page.click('#v-how [data-back]');
      check(await page.isVisible('#v-game'), `${tag}: Back returns to the fight`);
    }
    await context.close();
  }

  // reduced motion
  {
    const { context, page } = await open(320, { reducedMotion: 'reduce' });
    await fresh(page, 'light');
    await page.click('#b-start');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.advance(6); });
    const an = await page.evaluate(() => { const b = document.querySelector('#lane .blk'); return b ? getComputedStyle(b).animationName : 'none'; });
    check(an === 'none', `reduced motion: no block animation (${an})`);
    await shot(page, 'pq-reduced-320');
    await context.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
