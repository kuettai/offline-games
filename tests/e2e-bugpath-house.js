// Browser test for Bug Path's house map on Home (v1.169.0, design bug-path-2/house-map). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8620-8639] node tests/e2e-bugpath-house.js [outDir] [shotsDir]
// The rooms stack as a house (Roof on top, the Garden at the bottom), each stage a spot on its room's path; a tap walks
// the kid there (facing its way, stairs included, 1.5 s at most), a tap on its spot opens the stage; locks, stars,
// marks and challenge flags on the spots; the spot is saved; arrows and Enter; reduced motion jumps; 390 x 844,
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
    await page.goto(GAME); await page.waitForSelector('#house .walker', { state: 'attached' });
    await page.evaluate(() => { const B = BugPath, s = BugPath.ui.save; Object.keys(s.best).forEach((m) => { s.best[m].wave = B.MAPS[m].waves.length; }); localStorage.setItem('og.bugpath.v2', JSON.stringify(s)); });
    await page.reload(); await page.waitForSelector('#house .walker', { state: 'attached' }); await page.waitForTimeout(500);
    return { context, page };
  }
  const H = (page) => page.evaluate(() => BugPathHouse.test());
  const mode = (page) => page.evaluate(() => BugPath.ui.mode);
  try {
    for (const [W, Ht] of [[390, 844], [320, 568], [844, 390]]) {
      const tag = W + 'x' + Ht;
      const { context, page } = await open(W, Ht);
      // the house: 6 rooms stacked Roof, Attic, Desk, Kitchen, Garage, Garden; DOM keeps play order
      const L = await page.evaluate(() => {
        const secs = [...document.querySelectorAll('#house .world')];
        const vis = secs.slice().sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((s) => +s.dataset.w);
        const spots = [...document.querySelectorAll('#house .stg')].map((b) => { const r = b.querySelector('.n').getBoundingClientRect(); return [r.width, r.height]; });
        return { dom: secs.map((s) => +s.dataset.w), vis, n: document.querySelectorAll('#house .stg').length, art: document.querySelectorAll('#house .sart svg').length, walls: document.querySelectorAll('#house .hwalls svg').length,
          big: spots.every((s) => s[0] >= 44 && s[1] >= 44), sz: spots.map((s) => s.map(Math.round).join('x')).join(' '), wide: document.documentElement.scrollWidth <= innerWidth, cur: (document.querySelector('[aria-current="location"]') || {}).dataset };
      });
      check(L.dom.join() === '1,2,3,4,5,6' && L.vis.join() === '6,4,1,3,5,2', `${tag}: rooms in play order, drawn as the house top to bottom (${L.vis})`);
      check(L.n === 10 && L.art === 6 && L.walls === 1, `${tag}: 10 open spots (Desk + Garden), 6 room scenes and the walls drawn once (${L.n}, ${L.art})`);
      check(L.big && L.wide, `${tag}: spots are 44 px or more, no page side-scroll (${L.sz}; wide ${L.wide})`);
      check(L.cur && L.cur.map === '8', `${tag}: the kid starts on the newest open stage, Pond Edge (aria-current ${L.cur && L.cur.map})`);
      // overlap: no two spots' discs touch
      const ov = await page.evaluate(() => { const r = [...document.querySelectorAll('#house .stg .n')].map((e) => e.getBoundingClientRect()); let bad = 0;
        r.forEach((a, i) => r.forEach((b, j) => { if (i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad++; })); return bad; });
      check(ov === 0, `${tag}: no two spots overlap`);
      // locks, stars, marks, challenge on spots
      const S = await page.evaluate(() => ({ s3: document.querySelectorAll('.mapb[data-map="3"] .stars i.on').length, s5: document.querySelectorAll('.mapb[data-map="5"] .stars i.on').length,
        lock9: document.querySelector('.mapb[data-map="9"]').disabled, lab9: document.querySelector('.mapb[data-map="9"]').getAttribute('aria-label'), mk5: (document.querySelector('.mapb[data-map="5"] .mkd') || {}).textContent,
        boss: document.querySelector('.mapb[data-map="5"]').classList.contains('boss'), ch: !!document.querySelector('.mapb[data-map="1"] .chb'), lab1: document.querySelector('.mapb[data-map="1"]').getAttribute('aria-label'),
        kLock: document.querySelector('.world[data-w="3"]').classList.contains('locked') && !document.querySelector('.world[data-w="3"] .mapb') && /10 Garden stars to open/.test(document.querySelector('.world[data-w="3"]').textContent) }));
      check(S.s3 === 2 && S.s5 === 1 && S.lock9 && /Hose Line, locked/.test(S.lab9), `${tag}: stars on each spot (Two Gates 2, Staple Run 1); Hose Line locked and says so`);
      check(S.mk5 === '\u25c62' && S.boss && S.ch && /challenge/.test(S.lab1) && /Stage 1, Switchback, won, 3 stars/.test(S.lab1), `${tag}: stage 5 is the boss spot with its marks; the challenge flag; labels name the stage and stars`);
      check(S.kLock, `${tag}: the Kitchen room is locked: no spots, its lock line`);
      // tap stage 6 (Lawn, in the yard, the stairs between): the kid walks, faces left then right, then stands
      await page.evaluate(() => document.querySelector('.mapb[data-map="6"]').scrollIntoView({ block: 'center' }));
      const h0 = await H(page); await page.click('.mapb[data-map="6"]');
      const faces = new Set(), xs = []; let walking = false;
      for (let i = 0; i < 12; i++) { const t = await H(page); if (t.walking) { walking = true; faces.add(t.face); xs.push(Math.round(t.x) + '/' + t.face); } await page.waitForTimeout(60); }
      await page.waitForFunction(() => !BugPathHouse.walking, null, { timeout: 3000 });
      const h1 = await H(page);
      check(walking && h1.m === 6 && h0.m === 8 && await mode(page) === 'pick', `${tag}: a tap walks the kid from Pond Edge to Lawn and does not open it`);
      check(h1.dur <= 1.5 && h1.dur >= 0.28, `${tag}: the walk takes ${h1.dur.toFixed(2)} s (0.28-1.5)`);
      // the Garden's path runs right to left (stage 1 by the stairs on the right), so 8 -> 6 walks right: face 1
      check(faces.has(1) && !faces.has(-1), `${tag}: the kid faces the way it walks (${[...faces]}; ${xs.join(' ')})`);
      const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.bugpath.v2')).hs);
      check(sv === 6 && /Lawn: tap again to play/.test(await page.textContent('#home-toast')), `${tag}: the spot is saved (hs ${sv}); the toast says tap again`);
      if (W === 390) await page.screenshot({ path: path.join(SHOTS, `house-walked-${W}.png`) });
      // a tap on the kid's spot opens the stage (the Garden: Pick your towers first)
      await page.click('.mapb[data-map="6"]');
      const m1 = await mode(page);
      check(m1 === 'kit' || m1 === 'play', `${tag}: a tap on the kid's spot opens Lawn (${m1})`);
      await page.evaluate(() => BugPath.ui.setMode('pick'));
      // walk back to the Desk: the far walk is fast, the kid climbs the stairs; turn round mid-walk
      await page.evaluate(() => document.querySelector('.mapb[data-map="2"]').scrollIntoView({ block: 'center' }));
      await page.click('.mapb[data-map="2"]'); await page.waitForTimeout(150);
      const mid = await H(page);
      await page.click('.mapb[data-map="2"]');   // a tap on the spot it walks to: ends the walk and opens it
      check(mid.walking && mid.dur <= 1.5 && await mode(page) !== 'pick', `${tag}: tapping the target mid-walk ends the walk and opens it (${await mode(page)})`);
      await page.evaluate(() => BugPath.ui.setMode('pick')); await page.waitForTimeout(200);
      check((await H(page)).m === 2, `${tag}: after Back to Home the kid stands on Spiral`);
      // the kid's loop stops when it stands
      const f0 = await page.evaluate(() => BugPathHouse.frames); await page.waitForTimeout(400);
      check(await page.evaluate((f0) => BugPathHouse.frames === f0 && !BugPathHouse.walking, f0), `${tag}: nothing draws while the kid stands`);
      // keyboard: arrows walk and move focus; Enter opens
      await page.focus('.mapb[data-map="2"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80);
      const k1 = await page.evaluate(() => ({ f: document.activeElement.dataset.map, to: BugPathHouse.target }));
      await page.waitForFunction(() => !BugPathHouse.walking); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100);
      const lf = await H(page);
      check(lf.walking && lf.face === -1, `${tag}: walking left (Two Gates to Spiral), the kid faces left`);
      await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => !BugPathHouse.walking);
      const k2 = await page.evaluate(() => ({ f: document.activeElement.dataset.map, here: BugPathHouse.here }));
      await page.keyboard.press('End'); await page.waitForFunction(() => !BugPathHouse.walking);
      const k3 = await page.evaluate(() => document.activeElement.dataset.map);
      check(k1.f === '3' && k1.to === 3 && k2.f === '1' && k2.here === 1 && k3 === '8', `${tag}: arrows walk the kid with focus (2 -> 3 -> 1), End goes to Pond Edge (${k1.f} ${k2.f} ${k3})`);
      await page.focus('.mapb[data-map="4"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      const k4 = await page.evaluate(() => [BugPath.ui.mode, BugPath.ui.mode === 'kit' ? window.BugPathUI.kitFor : BugPath.ui.s && BugPath.ui.s.map]);
      check((k4[0] === 'kit' || k4[0] === 'play') && k4[1] === 4, `${tag}: Enter on a spot opens it at once (Margin: ${k4})`);
      await page.evaluate(() => BugPath.ui.setMode('pick')); await page.waitForTimeout(200);
      // reload: the spot is kept
      await page.reload(); await page.waitForSelector('#house .walker', { state: 'attached' }); await page.waitForTimeout(300);
      check((await H(page)).m === 4, `${tag}: a reload keeps the kid on Margin`);
      // resize keeps the kid on its spot
      await page.setViewportSize({ width: Math.max(320, W - 40), height: Ht }); await page.waitForTimeout(300);
      const rz = await page.evaluate(() => { const t = BugPathHouse.test(), b = document.querySelector('.mapb[data-map="4"] .n').getBoundingClientRect(), hr = document.getElementById('house').getBoundingClientRect();
        return { m: t.m, dx: Math.abs(t.x - (b.left + b.width / 2 - hr.left)), wide: document.documentElement.scrollWidth <= innerWidth }; });
      check(rz.m === 4 && rz.dx < 2 && rz.wide, `${tag}: a resize keeps the kid on its spot, no side-scroll (dx ${rz.dx.toFixed(1)})`);
      await page.setViewportSize({ width: W, height: Ht });
      await page.evaluate(() => document.querySelector('.mapb[data-map="4"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(SHOTS, `house-${W}.png`) });
      await context.close();
    }
    // reduced motion: the kid jumps, no walk
    {
      const { context, page } = await open(390, 844, true);
      await page.click('.mapb[data-map="2"]');
      const t = await H(page);
      check(!t.walking && t.m === 2 && await mode(page) === 'pick', 'reduced motion: a tap moves the kid at once, no walk');
      check(await page.evaluate(() => getComputedStyle(document.getElementById('house')).animationName === 'none'), 'reduced motion: the house does not fade in');
      await page.screenshot({ path: path.join(SHOTS, 'house-reduced-390.png') });
      await context.close();
    }
    // a win walks the kid on to the stage it opened
    {
      const { context, page } = await open(390, 844, false, { hs: 8 });
      // the win's save write (as noteBest does), then Back to Home
      await page.evaluate(() => { const U = BugPath.ui; U.save.best[8] = { won: true, wave: BugPath.MAPS[8].waves.length, lives: 20 }; });
      const won = true;
      await page.evaluate(() => BugPath.ui.setMode('pick'));
      await page.waitForTimeout(700); await page.waitForFunction(() => !BugPathHouse.walking, null, { timeout: 3000 });
      const t = await H(page);
      check(won && t.m === 9, `after winning Pond Edge, Home walks the kid on to Hose Line (won ${won}, at ${t.m})`);
      await context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-bugpath-house: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
