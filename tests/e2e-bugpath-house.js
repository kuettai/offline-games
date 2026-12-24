// Browser test for Bug Path's worlds + world maps on Home (v1.170.0, design bug-path-2/world-map). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8620-8639] node tests/e2e-bugpath-house.js [outDir] [shotsDir]
// Home opens on the kid's world map: its 5 stages in order on one road (portrait top to bottom, landscape left to right),
// a tap walks the kid there (1 s at most) and the stage card shows it, a second tap or Play opens it; Worlds: 6 cards
// in play order in a carousel, locks, arrows, Enter, Esc; Next world; the spot is saved; reduced motion jumps; 390 x 844,
// 320 x 568, 844 x 390 with no page side-scroll; the kid's loop stops when it stands; offline, no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-house');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8620-8639').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort(), ORIGIN = `http://127.0.0.1:${PORT}/`, GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function open(w, h, rm, extra) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: rm ? 'reduce' : 'no-preference' });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
    await context.addInitScript((extra) => {
      if (localStorage.getItem('og.bugpath.v2')) return;
      const lives = { 1: 20, 2: 20, 3: 12, 4: 20, 5: 3, 6: 20, 7: 12 }, best = {};
      Object.keys(lives).forEach((m) => { best[m] = { won: true, wave: 99, lives: lives[m] }; });
      localStorage.setItem('og.bugpath.v2', JSON.stringify(Object.assign({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1, mk: { 5: 2 } }, extra || {})));
    }, extra || null);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(GAME); await page.waitForSelector('.wmap:not([hidden]) .walker', { state: 'attached' });
    await page.evaluate(() => { const B = BugPath, s = BugPath.ui.save; Object.keys(s.best).forEach((m) => { s.best[m].wave = B.MAPS[m].waves.length; }); localStorage.setItem('og.bugpath.v2', JSON.stringify(s)); });
    await page.reload(); await page.waitForSelector('.wmap:not([hidden]) .walker', { state: 'attached' }); await page.waitForTimeout(500);
    return { context, page };
  }
  const H = (page) => page.evaluate(() => BugPathHouse.test());
  const mode = (page) => page.evaluate(() => BugPath.ui.mode);
  const view = (page) => page.evaluate(() => BugPathUI.homeView());
  try {
    for (const [W, Ht] of [[390, 844], [320, 568], [844, 390]]) {
      const tag = W + 'x' + Ht;
      const { context, page } = await open(W, Ht);
      // opens on the Garden's map (the kid's world), stage 3 Pond Edge; the 5 stages read 1 -> 5 on screen
      const L = await page.evaluate(() => {
        const sec = document.querySelector('.wmap:not([hidden])'), b = [...sec.querySelectorAll('.stg')];
        const c = b.map((e) => { const r = e.querySelector('.n').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; });
        return { w: +sec.dataset.w, maps: b.map((e) => +e.dataset.map), c, nums: b.map((e) => e.querySelector('.n').textContent), shown: document.querySelectorAll('.wmap:not([hidden])').length, pick: document.getElementById('wpick').hidden,
          art: sec.querySelectorAll('.sart svg').length, road: !!sec.querySelector('.sart path.done'), big: c.every((x) => x[2] >= 44 && x[3] >= 44), wide: document.documentElement.scrollWidth <= innerWidth,
          cur: (sec.querySelector('[aria-current="location"]') || {}).dataset, land: BugPathHouse.land, card: sec.querySelector('.scard').textContent, h2: sec.querySelector('.mt').textContent };
      });
      check(L.w === 2 && L.shown === 1 && L.pick && /Garden/.test(L.h2) && L.maps.join() === '6,7,8,9,10', `${tag}: Home opens on one world's map, the Garden's (${L.w}, ${L.h2})`);
      const ys = L.c.map((x) => Math.round(x[1])), xs = L.c.map((x) => Math.round(x[0]));
      const inOrder = L.land ? xs.every((x, i) => !i || x > xs[i - 1]) : ys.every((y, i) => !i || y > ys[i - 1]);
      check(inOrder && (L.land || xs[0] < W / 2), `${tag}: stages 1 -> 5 run ${L.land ? 'left to right' : 'top to bottom, stage 1 on the left'} (x ${xs}; y ${ys})`);
      check(L.art === 1 && L.road && L.big && L.wide, `${tag}: one scene, the won road inked, nodes 44 px or more, no page side-scroll (${L.c.map((x) => Math.round(x[2])).join(' ')})`);
      check(L.cur && L.cur.map === '8' && /Stage 3 \u00b7 Pond Edge/.test(L.card) && /Play/.test(L.card), `${tag}: the kid stands on Pond Edge; the stage card shows it (${L.card.slice(0, 40)})`);
      const ov = await page.evaluate(() => { const r = [...document.querySelectorAll('.wmap:not([hidden]) .stg .n')].map((e) => e.getBoundingClientRect()); let bad = 0;
        r.forEach((a, i) => r.forEach((b, j) => { if (i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad++; })); return bad; });
      check(ov === 0, `${tag}: no two nodes overlap`);
      const S = await page.evaluate(() => ({ s6: document.querySelectorAll('.mapb[data-map="6"] .stars i.on').length, s7: document.querySelectorAll('.mapb[data-map="7"] .stars i.on').length,
        lock9: document.querySelector('.mapb[data-map="9"]').disabled, lab9: document.querySelector('.mapb[data-map="9"]').getAttribute('aria-label'), boss: document.querySelector('.mapb[data-map="10"]').classList.contains('boss'),
        next: document.querySelector('.mapb[data-map="8"]').classList.contains('next'), glow: getComputedStyle(document.querySelector('.mapb[data-map="8"] .n')).animationName }));
      check(S.s6 === 3 && S.s7 === 2 && S.lock9 && /Hose Line, locked/.test(S.lab9) && S.boss && S.next && S.glow === 'bpGlow', `${tag}: stars on nodes, Hose Line locked, stage 5 the boss, the next stage glows (${S.glow})`);
      // tap Lawn: the kid walks back up the road, faces its way, the card shows Lawn; nothing opens
      await page.evaluate(() => document.querySelector('.mapb[data-map="6"]').scrollIntoView({ block: 'center' }));
      await page.click('.mapb[data-map="6"]');
      let walking = false; const faces = new Set();
      for (let i = 0; i < 10; i++) { const t = await H(page); if (t.walking) { walking = true; faces.add(t.face); } await page.waitForTimeout(50); }
      await page.waitForFunction(() => !BugPathHouse.walking, null, { timeout: 3000 });
      const h1 = await H(page), card1 = await page.textContent('.wmap:not([hidden]) .scard');
      check(walking && h1.m === 6 && await mode(page) === 'pick' && h1.dur >= 0.28 && h1.dur <= 1, `${tag}: a tap walks the kid to Lawn in ${h1.dur.toFixed(2)} s and opens nothing`);
      check(faces.size >= 1 && /Stage 1 \u00b7 Lawn/.test(card1), `${tag}: the stage card shows Lawn after the walk (faces ${[...faces]})`);
      check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v2')).hs) === 6, `${tag}: the spot is saved (hs 6)`);
      if (W === 390) await page.screenshot({ path: path.join(SHOTS, `map-walked-${W}.png`) });
      await page.click('.mapb[data-map="6"]');
      const m1 = await mode(page);
      check(m1 === 'kit' || m1 === 'play', `${tag}: a tap on the kid's stage opens Lawn (${m1})`);
      await page.evaluate(() => BugPath.ui.setMode('pick'));
      // Play on the stage card opens the stage
      await page.click('.wmap:not([hidden]) .scard .sgo');
      check(await mode(page) !== 'pick', `${tag}: Play on the stage card opens it (${await mode(page)})`);
      await page.evaluate(() => BugPath.ui.setMode('pick')); await page.waitForTimeout(150);
      check((await H(page)).m === 6 && (await view(page)).world === 2, `${tag}: back on Home: the Garden's map, the kid on Lawn`);
      const f0 = await page.evaluate(() => BugPathHouse.frames); await page.waitForTimeout(350);
      check(await page.evaluate((f0) => BugPathHouse.frames === f0 && !BugPathHouse.walking, f0), `${tag}: nothing draws while the kid stands`);
      // keyboard on the map: arrows walk with focus, End, Enter opens
      await page.focus('.mapb[data-map="6"]'); await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => !BugPathHouse.walking);
      const k1 = await page.evaluate(() => [document.activeElement.dataset.map, BugPathHouse.here].join());
      await page.keyboard.press('End'); await page.waitForFunction(() => !BugPathHouse.walking);
      const k2 = await page.evaluate(() => [document.activeElement.dataset.map, BugPathHouse.here].join());
      await page.keyboard.press('Home'); await page.waitForFunction(() => !BugPathHouse.walking);
      const k3 = await page.evaluate(() => document.activeElement.dataset.map);
      check(k1 === '7,7' && k2 === '8,8' && k3 === '6', `${tag}: arrows and End / Home walk the kid with focus (${k1} | ${k2} | ${k3})`);
      await page.focus('.mapb[data-map="7"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
      check(await mode(page) !== 'pick', `${tag}: Enter on a stage opens it at once (${await mode(page)})`);
      await page.evaluate(() => BugPath.ui.setMode('pick')); await page.waitForTimeout(150);
      // Worlds: 6 cards in play order, left to right; the Garden ringed; a locked tap shakes and says what opens it
      await page.click('.wmap:not([hidden]) .wback'); await page.waitForTimeout(500);
      const P = await page.evaluate(() => { const c = [...document.querySelectorAll('#wcar .world')];
        return { vis: !document.getElementById('wpick').hidden && !document.querySelector('.wmap:not([hidden])'), ids: c.map((e) => +e.dataset.w), xs: c.map((e) => Math.round(e.getBoundingClientRect().left)),
          here: (document.querySelector('#wcar .world.here') || {}).dataset, f: document.activeElement.dataset.w, locked: c.filter((e) => e.classList.contains('locked')).map((e) => +e.dataset.w), art: document.querySelectorAll('#wcar .wart svg').length,
          wide: document.documentElement.scrollWidth <= innerWidth, lab: c[1].getAttribute('aria-label'), lab3: c[2].getAttribute('aria-label') }; });
      check(P.vis && P.ids.join() === '1,2,3,4,5,6' && P.xs.every((x, i) => !i || x > P.xs[i - 1]) && P.art === 6, `${tag}: Worlds: 6 world cards in play order, left to right, each with its art (${P.ids})`);
      check(P.here && P.here.w === '2' && P.f === '2' && P.locked.join() === '3,4,5,6' && /Garden, 5 of 15 stars/.test(P.lab) && /locked\. 10 Garden stars to open/.test(P.lab3) && P.wide, `${tag}: the Garden card is ringed and focused; 3-6 locked and say what opens them; no side-scroll`);
      if (W !== 844) await page.screenshot({ path: path.join(SHOTS, `worlds-${W}.png`) });
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(350);
      const kc = await page.evaluate(() => document.activeElement.dataset.w);
      await page.keyboard.press('Enter');
      check(kc === '3' && /\d+ more Garden stars? opens? the Kitchen/.test(await page.textContent('#home-toast')) && !(await page.isHidden('#wpick')), `${tag}: arrows move along the cards; Enter on a locked one says what opens it (${kc})`);
      await page.keyboard.press('Home'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
      const D = await page.evaluate(() => ({ v: BugPathUI.homeView(), m: BugPathHouse.here, nw: (document.querySelector('.wmap:not([hidden]) .nextw') || {}).textContent, f: document.activeElement.dataset.map }));
      check(D.v.view === 'map' && D.v.world === 1 && D.m === 5 && D.f === '5', `${tag}: Enter on the Desk card opens its map, the kid on its last stage (${D.m})`);
      check(/Next world: 2 The Garden/.test(D.nw || ''), `${tag}: a Next world button after the boss (${D.nw})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      check((await view(page)).view === 'worlds', `${tag}: Esc on a map goes back to Worlds`);
      await page.click('#wcar .world[data-w="1"]'); await page.waitForTimeout(200);
      await page.click('.wmap:not([hidden]) .nextw'); await page.waitForTimeout(200);
      check((await view(page)).world === 2 && (await H(page)).m === 8, `${tag}: Next world opens the Garden's map, the kid on its next stage, Pond Edge`);
      // reload keeps the world and the spot; a resize keeps the kid on its node
      await page.reload(); await page.waitForSelector('.wmap:not([hidden]) .walker', { state: 'attached' }); await page.waitForTimeout(300);
      check((await H(page)).m === 8 && (await view(page)).world === 2, `${tag}: a reload keeps the Garden map, the kid on Pond Edge`);
      await page.setViewportSize({ width: Math.max(320, W - 40), height: Ht }); await page.waitForTimeout(300);
      const rz = await page.evaluate(() => { const t = BugPathHouse.test(), b = document.querySelector('.mapb[data-map="8"] .n').getBoundingClientRect(), sc = document.querySelector('.wmap:not([hidden]) .scene').getBoundingClientRect();
        return { m: t.m, dx: Math.abs(t.x - (b.left + b.width / 2 - sc.left - 2)), wide: document.documentElement.scrollWidth <= innerWidth }; });
      check(rz.m === 8 && rz.dx < 3 && rz.wide, `${tag}: a resize keeps the kid on its node, no side-scroll (dx ${rz.dx.toFixed(1)})`);
      await page.setViewportSize({ width: W, height: Ht }); await page.waitForTimeout(250);
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: path.join(SHOTS, `map-${W}.png`) });
      await context.close();
    }
    // reduced motion: the kid jumps, no glow, no fade
    {
      const { context, page } = await open(390, 844, true);
      await page.click('.mapb[data-map="6"]');
      const t = await H(page);
      check(!t.walking && t.m === 6 && await mode(page) === 'pick', 'reduced motion: a tap moves the kid at once, no walk');
      check(await page.evaluate(() => getComputedStyle(document.querySelector('.mapb[data-map="8"] .n')).animationName === 'none' && getComputedStyle(document.querySelector('.wmap:not([hidden])')).animationName === 'none'), 'reduced motion: no glow pulse, no fade');
      await context.close();
    }
    // a win walks the kid on to the stage it opened
    {
      const { context, page } = await open(390, 844, false, { hs: 8 });
      await page.evaluate(() => { const U = BugPath.ui; U.save.best[8] = { won: true, wave: BugPath.MAPS[8].waves.length, lives: 20 }; });
      await page.evaluate(() => BugPath.ui.setMode('pick'));
      await page.waitForTimeout(700); await page.waitForFunction(() => !BugPathHouse.walking, null, { timeout: 3000 });
      check((await H(page)).m === 9, `after winning Pond Edge, Home walks the kid on to Hose Line (at ${(await H(page)).m})`);
      await context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-bugpath-house: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
