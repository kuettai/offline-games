// Browser test for Pip Parade fight backdrops (v1.164.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipparade-bg.js [outDir] [shotsDir]
// Every room builds its backdrop (far, mid, floor, at most 10 ambient bits) at 390, 320 and 844 x 390, light and dark; a theme
// switch rebuilds it; the walk scrolls every layer LEFT (far 30%, mid 60%: mid moves twice as far as far); a 3-chain's shake
// moves far 25% and mid 50% of the units and holds the ambient in its hit-stop; the Attic turns to its boss room on the
// wave-3 walk, where far and mid shake 50% / 75% and the Dust King's hits shake 1.5x (cap 7); reduced motion: no walk
// scroll, no ambient motion, no layer shake; 0 outside requests, 0 console errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipparade-bg');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const ROOMS = ['hallway', 'kitchen', 'bathroom', 'stairs', 'attic'];
const SAVE = { v: 1, run: null, stars: { 0: 3, 1: 3, 2: 3, 3: 3 }, charm: 'light', heroes: { pip: { xp: 160 }, peg: { xp: 150 }, brew: { xp: 120 } },
  party: ['pip', 'peg', 'brew'], skills: { pip: 0, peg: 0, brew: 0 }, captain: null };
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const GAME = `http://127.0.0.1:${PORT}${SUB}games/pipparade/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(w, h, theme, opt) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, colorScheme: theme }, opt || {}));
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    await context.addInitScript(() => { window.__tx = (sel) => { const m = getComputedStyle(document.querySelector(sel)).transform; return m === 'none' ? 0 : new DOMMatrix(m).m41; }; });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }
    await page.evaluate(([s, t]) => { localStorage.clear(); localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); localStorage.setItem('og.theme.v1', t); }, [SAVE, theme]);
    await page.reload(); await page.waitForTimeout(150);
    return { context, page };
  }
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  const bg = (page) => page.evaluate(() => window.PQUI.bg());
  // a fight frame in stage s: the party, foes, numbers and a lane; boss: the Attic's Dust King winding up Dust Storm
  async function fight(page, s, boss) {
    await page.evaluate(([st, b]) => {
      window.PQUI.manual(); window.PQUI.start(st, 'light', 11, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null);
      if (b) { const S = window.PQUI.get(); S.wave = 1; S.phase = 'fight'; S.foes = []; window.PQUI.advance(0.1); window.PQUI.advance(4); window.PQUI.advance(5.2); }
      else window.PQUI.advance(st === 5 ? 6.2 : 4.6);
    }, [s, boss]);
    await page.waitForTimeout(250);
  }
  async function shot(page, name) {
    if (!SHOTS) return;
    const bot = await page.evaluate(() => { const r = document.querySelector('.lanebox').getBoundingClientRect(); return Math.ceil(r.bottom + 8); });
    const v = page.viewportSize(); await page.screenshot({ path: path.join(SHOTS, name + '.png'), clip: { x: 0, y: 0, width: v.width, height: Math.min(v.height, bot) } });
  }

  // every room and the boss wave, 390 and 320, light and dark (the shots for backgrounds/build)
  for (const [w, h] of [[390, 844], [320, 640]]) for (const theme of ['light', 'dark']) {
    const tag = `${w} ${theme}`, { context, page } = await open(w, h, theme, { reducedMotion: 'reduce' });
    for (let s = 0; s < 6; s++) {
      const st = Math.min(4, s), boss = s === 5;
      await fight(page, boss ? 24 : st * 5, boss); // v1.175.0: stage x.1 of each world (a room is a world), 5.5 for the boss
      const b = await bg(page), dom = await page.evaluate(() => ({ far: !!document.querySelector('#scene .bd .bdf svg'), mid: !!document.querySelector('#scene .bd .bdm svg'), floor: !!document.querySelector('#scene .floor .bds svg'), bds: document.querySelectorAll('#scene .bd').length, cls: document.getElementById('scene').className }));
      const name = boss ? 'attic-boss' : ROOMS[st];
      check(b && b.key === [st, theme, b.key.split(',')[2], b.key.split(',')[3], boss].join(), `${tag} ${name}: the backdrop is built for this room and theme (${b && b.key})`);
      check(dom.far && dom.mid && dom.floor && dom.bds === 1, `${tag} ${name}: far, mid and floor are on the page, one backdrop (${JSON.stringify(dom)})`);
      const sz = await page.evaluate(() => ['#scene .bdf svg', '#scene .bdm svg', '#scene .floor svg'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().width)).concat(document.getElementById('scene').clientWidth));
      check(Math.abs(sz[0] - b.fw) < 2 && Math.abs(sz[1] - 2 * sz[3]) < 2 && Math.abs(sz[2] - sz[3] - b.tile) < 2, `${tag} ${name}: each layer keeps its own width: far ${b.fw}, mid 2 rooms, floor room + 1 tile (${sz})`);
      check(b.amb > 0 && b.amb <= 10, `${tag} ${name}: 1-10 ambient bits (${b.amb})`);
      check(b.boss === boss && /bdboss/.test(dom.cls) === boss, `${tag} ${name}: boss room ${boss}`);
      check(!(await overflow(page)), `${tag} ${name}: no sideways scroll`);
      await shot(page, `${name}-${w}-${theme}`);
    }
    // the theme switch rebuilds the room
    await page.evaluate(() => { document.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
    await page.waitForTimeout(100);
    const b2 = await bg(page);
    check(b2.key.split(',')[1] !== theme, `${tag}: a theme switch rebuilds the backdrop (${b2.key})`);
    await context.close();
  }

  // the walk: every layer scrolls LEFT; mid moves twice as far as far (60% vs 30%)
  for (const theme of ['light', 'dark']) {
    const { context, page } = await open(390, 844, theme);
    await page.evaluate(() => window.PQUI.start(1, 'light', 3, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null));
    const sm = await page.evaluate(async () => {
      const tx = window.__tx;
      const out = []; for (let i = 0; i < 6; i++) { out.push([tx('#scene .bdf .bds'), tx('#scene .bdm .bds'), document.querySelector('#scene .floor .bds').getAnimations().length]); await new Promise((r) => setTimeout(r, 180)); }
      const fa = document.querySelector('#scene .floor .bds').getAnimations()[0], kf = fa ? fa.effect.getKeyframes() : [];
      return { out: out, floorTo: kf.length ? kf[kf.length - 1].transform : '', step: window.PQUI.bg().step };
    });
    const f = sm.out.map((x) => x[0]), m = sm.out.map((x) => x[1]);
    const left = f.slice(1, 5).every((x, i) => x < f[i]) && m.slice(1, 5).every((x, i) => x < m[i]);
    check(left, `walk ${theme}: far and mid translateX go down (left) through the walk (far ${f.map(Math.round)}, mid ${m.map(Math.round)})`);
    const df = f[4] - f[0], dmid = m[4] - m[0];
    check(df < 0 && Math.abs(dmid / df - 2) < 0.25, `walk ${theme}: mid moves 2x far, 60% vs 30% (${(dmid / df).toFixed(2)})`);
    check(/translateX\(-\d/.test(sm.floorTo) && sm.out[1][2] === 1, `walk ${theme}: the floor runs left (${sm.floorTo})`);
    await page.waitForTimeout(900);
    const end = await page.evaluate(() => [window.PQUI.get().phase, window.PQUI.bg().anims, window.__tx('#scene .bdf .bds')]);
    check(end[0] === 'fight' && end[1] === 0 && Math.abs(end[2] + sm.step) < 1, `walk ${theme}: the walk lands on wave 1's spot, -${sm.step} px (${end})`);
    // a 3-chain: far and mid take back 75% and 50% of the shake; the ambient holds in the hit-stop
    await page.evaluate(() => { window.PQUI.manual(); const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0.1); });
    await page.click('#lane [data-i="0"]');
    const sh = await page.evaluate(async () => {
      const tx = window.__tx, r = []; let hold = 0, paused = 0;
      for (let i = 0; i < 60; i++) { await new Promise((q) => requestAnimationFrame(q)); const s = tx('#scene'); if (s) r.push([s, tx('#scene .bdf'), tx('#scene .bdm')]);
        if (document.getElementById('scene').classList.contains('hold')) { hold++; const a = document.querySelector('#scene .am'); if (a && getComputedStyle(a).animationPlayState.indexOf('paused') === 0) paused++; } }
      return { r: r, hold: hold, paused: paused };
    });
    const big = sh.r.filter((x) => Math.abs(x[0]) > 0.8);
    check(big.length > 0 && big.every((x) => Math.abs(x[1] / x[0] + 0.75) < 0.12 && Math.abs(x[2] / x[0] + 0.5) < 0.12), `shake ${theme}: far moves 25%, mid 50% of the units (${big.slice(0, 3).map((x) => x.map((v) => v.toFixed(1)).join('/')).join(' ')})`);
    check(sh.hold > 0 && sh.paused === sh.hold, `shake ${theme}: the ambient holds in the hit-stop (${sh.hold} frames, ${sh.paused} paused)`);
    await context.close();
  }

  // the Attic: the boss room comes on the wave-3 walk, not before; boss shakes 50% / 75%, the King's hits 1.5x (cap 7)
  {
    const { context, page } = await open(390, 844, 'light');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(24, 'light', 11, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null); window.PQUI.get().heroes.forEach((h) => { h.max = h.hp = 9999; }); window.PQUI.advance(3); }); // v1.190.0: the Attic is harder, the party must last for the shake checks
    check((await bg(page)).boss === false, 'boss: Attic waves 1 and 2 are the plain room');
    await page.evaluate(() => { const S = window.PQUI.get(); S.wave = 1; S.foes = []; window.PQUI.advance(0.1); });
    await page.waitForTimeout(600);
    const b = await bg(page), ph = await page.evaluate(() => [window.PQUI.get().phase, window.PQUI.get().wave]);
    check(ph[0] === 'walk' && ph[1] === 2 && b.boss === true, `boss: the wave-3 walk turns the room (${ph}, boss ${b.boss})`);
    await page.waitForTimeout(700);
    check(await page.evaluate(() => document.querySelectorAll('#scene .bd').length === 1), 'boss: the old room fades out and leaves');
    await page.evaluate(() => { window.PQUI.advance(2); window.PQUI.advance(11); });
    await page.waitForTimeout(1500);
    const amps = await page.evaluate(() => window.PQUI.feel().stat.amps);
    check(amps.length && Math.max.apply(null, amps) === 7, `boss: Dust Storm shakes 1.5x, capped at 7 (${amps})`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0.1); });
    await page.click('#lane [data-i="0"]');
    const sh = await page.evaluate(async () => {
      const tx = window.__tx, r = [];
      for (let i = 0; i < 40; i++) { await new Promise((q) => requestAnimationFrame(q)); const s = tx('#scene'); if (Math.abs(s) > 0.8) r.push([s, tx('#scene .bdf'), tx('#scene .bdm')]); }
      return r;
    });
    check(sh.length > 0 && sh.every((x) => Math.abs(x[1] / x[0] + 0.5) < 0.12 && Math.abs(x[2] / x[0] + 0.25) < 0.12), `boss: far moves 50%, mid 75% of the units (${sh.slice(0, 3).map((x) => x.map((v) => v.toFixed(1)).join('/')).join(' ')})`);
    const hero = await page.evaluate(() => window.PQUI.feel().stat.amps.slice(-1)[0]);
    check(hero === 4, `boss: a hero's 3-chain keeps its own shake (${hero})`);
    await context.close();
  }

  // landscape 844 x 390
  for (const theme of ['light', 'dark']) {
    const { context, page } = await open(844, 390, theme, { reducedMotion: 'reduce' });
    await fight(page, theme === 'light' ? 5 : 24, theme === 'dark');
    const b = await bg(page), sw = await page.evaluate(() => document.getElementById('scene').clientWidth);
    check(b && +b.key.split(',')[2] === sw && sw > 700, `844 ${theme}: the backdrop spans the wide room (${b && b.key})`);
    check(!(await overflow(page)), `844 ${theme}: no sideways scroll`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, (theme === 'light' ? 'kitchen' : 'attic-boss') + '-844x390-' + theme + '.png') });
    await context.close();
  }

  // reduced motion: no walk scroll, no ambient motion, no layer shake
  {
    const { context, page } = await open(320, 640, 'light', { reducedMotion: 'reduce' });
    await page.evaluate(() => window.PQUI.start(0, 'light', 3, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null));
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ anims: document.querySelectorAll('#scene .bds').length && [...document.querySelectorAll('#scene .bds')].reduce((n, e) => n + e.getAnimations().length, 0),
      am: [...document.querySelectorAll('#scene .am')].map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none').length, bg: window.PQUI.bg() }));
    check(r.anims === 0 && r.bg.anims === 0, `reduced motion: no walk scroll (${r.anims})`);
    check(r.am === 0, `reduced motion: the ambient stands still (${r.am} moving)`);
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.advance(3); const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0.1); });
    await page.click('#lane [data-i="0"]'); await page.waitForTimeout(120);
    const t = await page.evaluate(() => ['#scene', '#scene .bdf', '#scene .bdm'].map((s) => getComputedStyle(document.querySelector(s)).transform));
    check(t.every((x) => x === 'none'), `reduced motion: no shake on the room (${t})`);
    await context.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); server.kill();
  console.log(`e2e-pipparade-bg: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
