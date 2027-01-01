// Browser test for Pip Tints. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8600-8624 node tests/e2e-piptints.js [outDir] [shotsDir]
// Plays through: menu card, light only, the picker (13 cards), open Red Apple, a wrong tap, a tap fill, a drag that
// paints, zoom (buttons, wheel, two-finger pinch) and pan, numbers that hide until you zoom, Hint, reload keeps it,
// finish (replay, done box, Stats, save), Next picture, the picker's tick, Start over, Reef Day at 320,
// 390 and 320 px; the big pictures (Balloon Day, Harbour Town, Garden Day, Snow Town, Camp Night, Market Day,
// Space Trip, Rose Window) zoom to 16x and are coloured to the end with Hint and a real tap on every spot at 320
// (Garden Day and Rose Window at 390 too); offline, 0 outside requests, no errors.
// PT_BIG=320:snowtown,camp runs only those big pictures at that width (for a quick rerun).
// shotsDir: picker / play / done at 390 and 320, and done-<big picture>-<width>.
// Port: E2E_PORTS range (default 8700-8799), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piptints');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 40; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/piptints/';
  let server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  const requested = new Set();

  for (const w of [390, 320]) {
    const context = await browser.newContext({ viewport: { width: w, height: w === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'dark' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    context.on('request', (r) => requested.add(r.url()));
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.piptints.v1')));
    const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.piptints || null; });
    const vb = async () => (await page.getAttribute('#pic', 'viewBox')).split(' ').map(Number);
    // the screen point of spot i's number, in the current view
    const at = (id, i) => page.evaluate(([id, i]) => {
      const PT = window.PipTints, pic = window.PipTintsPics.find((p) => p.id === id), lay = PT.layout(pic, 1);
      const svg = document.getElementById('pic'), b = svg.getBoundingClientRect(), v = svg.getAttribute('viewBox').split(' ').map(Number);
      return { x: b.left + (lay.lx[i] - v[0]) / v[2] * b.width, y: b.top + (lay.ly[i] - v[1]) / v[3] * b.height, n: pic.shapes[i][0] + 1 };
    }, [id, i]);
    const nums = (id) => page.evaluate((id) => window.PipTintsPics.find((p) => p.id === id).shapes.map((s) => s[0] + 1), id);
    const isFilled = (i) => page.evaluate((i) => document.querySelector(`#pic path.r[data-r="${i}"]`).classList.contains('f'), i);
    const pick = async (n) => { await page.click(`.sw[data-n="${n}"]`); };
    const tapSpot = async (id, i) => { const p = await at(id, i); await page.mouse.click(p.x, p.y); await sleep(30); };

    // ---- menu, so the service worker is installed ----
    if (w === 390) {
      for (let i = 0; i < 20; i++) { const r = await page.goto(BASE).catch(() => null); if (r && r.ok()) break; await sleep(250); }
      await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await page.goto(BASE + '#categories');
      check(await page.isVisible('#g-pics a.card[href="games/piptints/"]') && (await page.textContent('a.card[href="games/piptints/"]')).includes('Pip Tints'), 'menu: Pip Tints card in Categories (Pictures)');
    }

    // ---- the picker ----
    await page.goto(GAME);
    await page.waitForSelector('.pcard');
    check(await page.getAttribute('html', 'data-theme') === 'light', w + ': light only, even when the phone is dark');
    check(await page.locator('.pcard').count() === 13 && await page.isHidden('#play'), w + ': picker: 13 picture cards');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    check(sw <= w, w + ': no sideways scroll on the picker (' + sw + ')');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `picker-${w}.png`), fullPage: true });

    // ---- open Red Apple ----
    await page.click('.pcard[data-id="apple"]');
    await page.waitForSelector('#pic path.r');
    check(await page.isVisible('#play') && await page.locator('#pic path.r').count() === 19, w + ': Red Apple: 19 spots');
    check(await page.locator('#pal .sw').count() === 9 && await page.getAttribute('.sw[data-n="1"]', 'aria-pressed') === 'true', w + ': 9 paint pots, number 1 picked');
    check(await page.locator('#pic path.r.on').count() === 1, w + ': the 1 spots are grey');
    const N = await nums('apple');

    // a wrong tap, then a fill
    const red = N.indexOf(4);
    await tapSpot('apple', red);
    check(!(await isFilled(red)) && (await page.getAttribute('#msg', 'class')).includes('oops') && (await page.textContent('#msg')).includes('number 4'), w + ': a spot of another number does not fill and says its number');
    await tapSpot('apple', 0);
    await sleep(700);
    check(await isFilled(0) && await page.getAttribute('#pic path.r[data-r="0"]', 'style').then((s) => /169, 216, 242|#a9d8f2/i.test(s)), w + ': a tap fills the sky in its colour');
    check(await page.locator('.sw[data-n="1"].ok').count() === 1 && await page.getAttribute('.sw[data-n="2"]', 'aria-pressed') === 'true', w + ': number 1 done: its pot ticks, number 2 is next');
    check((await saved()).p.apple.o.join() === '0', w + ': saved after the fill');

    // a drag from a grey spot paints the grey spots it crosses (the three puffs of the first cloud)
    const puffs = N.map((n, i) => n === 2 ? i : -1).filter((i) => i >= 0).slice(0, 3);
    const p0 = await at('apple', puffs[0]), p1 = await at('apple', puffs[1]), p2 = await at('apple', puffs[2]);
    await page.mouse.move(p0.x, p0.y); await page.mouse.down();
    for (const q of [p1, p2]) { await page.mouse.move(q.x, q.y, { steps: 6 }); }
    await page.mouse.up();
    await sleep(700);
    const pf = await Promise.all(puffs.map(isFilled));
    check(pf.every(Boolean), w + ': a drag from a grey spot paints all 3 puffs ' + pf);
    check((await vb())[2] === 200, w + ': painting does not move the picture');

    // ---- zoom and pan ----
    await page.click('#zin');
    await sleep(100);
    let v = await vb();
    check(v[2] < 200 && v[2] > 100, w + ': + zooms in (' + v[2].toFixed(1) + ')');
    const st = await page.locator('#stage').boundingBox();
    const sx = st.x + st.width * 0.3, sy = st.y + st.height * 0.25;   // starts on a filled or other-number spot: a pan
    const before = v;
    await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx + 60, sy + 40, { steps: 6 }); await page.mouse.up();
    await sleep(100);
    v = await vb();
    check(v[0] < before[0] || v[1] < before[1], w + ': a drag elsewhere pans ' + before.map(Math.round) + ' -> ' + v.map(Math.round));
    await page.click('#zfit'); await sleep(500);
    check((await vb())[2] === 200, w + ': whole picture');
    await page.mouse.move(st.x + st.width / 2, st.y + st.height / 2);
    await page.mouse.wheel(0, -400); await sleep(150);
    check((await vb())[2] < 150, w + ': the wheel zooms');
    await page.click('#zfit'); await sleep(500);
    // two fingers spread: zoom in (pointer events, as a phone sends them)
    const sc = await page.evaluate(() => {
      const el = document.getElementById('stage'), b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const ev = (t, id, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: id === 11 }));
      ev('pointerdown', 11, cx - 20, cy); ev('pointerdown', 12, cx + 20, cy);
      for (let k = 1; k <= 6; k++) { ev('pointermove', 11, cx - 20 - k * 10, cy); ev('pointermove', 12, cx + 20 + k * 10, cy); }
      ev('pointerup', 11, cx - 80, cy); ev('pointerup', 12, cx + 80, cy);
      return true;
    });
    await sleep(150);
    v = await vb();
    check(sc && v[2] < 60 && v[2] > 40, w + ': a two-finger spread (40 px to 160 px) zooms in about 4x (' + v[2].toFixed(1) + ')');
    check(await isFilled(red) === false, w + ': a pinch fills nothing');

    // ---- hint ----
    await page.click('#zfit'); await sleep(500);
    await page.click('#hint'); await sleep(600);
    check(await page.locator('#pic path.r.hint').count() === 1 && (await page.textContent('#msg')).includes('number 2'), w + ': Hint: a missed spot of number 2 blinks');
    check((await saved()).p.apple.h === 1, w + ': the hint is saved');

    // ---- reload keeps it ----
    await page.reload();
    await page.waitForSelector('#pic path.r');
    const fl = await page.locator('#pic path.r.f').count();
    check(await page.isVisible('#play') && fl === 4 && (await page.textContent('#pname')) === 'Red Apple', w + ': reload opens Red Apple again with its 4 fills (' + fl + ')');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `play-${w}.png`), fullPage: true });

    // ---- finish ----
    for (let i = 0; i < N.length; i++) {
      if (await isFilled(i)) continue;
      if (await page.getAttribute(`.sw[data-n="${N[i]}"]`, 'aria-pressed') !== 'true') await pick(N[i]);
      await tapSpot('apple', i);
    }
    await page.waitForSelector('#overlay.show', { timeout: 8000 }).catch(() => null);
    check(await page.isVisible('#overlay.show') && (await page.textContent('#ov-text')).includes('19 spots'), w + ': done: the replay, then the done box');
    check(await page.locator('#pic.done').count() === 1 && await page.locator('#pic .nums text').count() === 0, w + ': done: no numbers left, lines off');
    const s1 = await stats(), sv = await saved();
    check(s1 && s1.won === 1 && s1.sums.pictures === 1 && s1.sums.hints === 1, w + ': Stats: 1 picture done, 1 new, 1 hint ' + JSON.stringify(s1 && s1.sums));
    check(sv.p.apple.d === 1 && sv.cur === null, w + ': save: done, nothing in progress');
    if (SHOTS) { await sleep(900); await page.screenshot({ path: path.join(SHOTS, `done-${w}.png`), fullPage: true }); }
    await page.click('#ov-next');
    await page.waitForSelector('#pic path.r');
    check((await page.textContent('#pname')) === 'Sail Away' && await page.locator('#pic path.r').count() === 37, w + ': Next picture: Sail Away');
    await page.click('#back');
    await page.waitForSelector('.pcard');
    check(await page.locator('.pcard.done[data-id="apple"] .tick').count() === 1, w + ': the picker ticks Red Apple');

    // ---- Start over (two taps) ----
    await page.click('.pcard[data-id="apple"]');
    await page.waitForSelector('#pic path.r');
    check((await page.textContent('#msg')).includes('Done'), w + ': a done picture opens done');
    // clicks by script: the first win's Passport toast can sit over the tools row for a few seconds
    await page.evaluate(() => document.getElementById('restart').click());
    check((await page.textContent('#restart')).includes('again'), w + ': Start over asks for a second tap');
    await page.evaluate(() => document.getElementById('restart').click());
    await page.waitForSelector('#pic path.r');
    { const fc = await page.locator('#pic path.r.f').count(), so = (await saved()).p.apple; check(fc === 0 && so.o.length === 0, w + ': Start over: a clean picture ' + fc + ' ' + JSON.stringify(so)); }
    check((await stats()).won === 1, w + ': Start over keeps the Stats');

    // ---- the big one: numbers hide until you zoom ----
    await page.click('#back');
    await page.click('.pcard[data-id="reef"]');
    await page.waitForSelector('#pic path.r');
    check(await page.locator('#pic path.r').count() === 120, w + ': Reef Day: 120 spots');
    const seen = () => page.evaluate(() => [...document.querySelectorAll('#pic .nums text')].filter((t) => t.style.display !== 'none').length);
    const s0 = await seen();
    for (let k = 0; k < 3; k++) await page.click('#zin');
    await sleep(200);
    const sZ = await page.evaluate(() => {
      const svg = document.getElementById('pic'), v = svg.getAttribute('viewBox').split(' ').map(Number);
      return [...document.querySelectorAll('#pic .nums text')].filter((t) => t.style.display !== 'none').length + '/' + v[2].toFixed(1);
    });
    check(s0 < 120 && parseInt(sZ, 10) > 0, w + ': small numbers hide at full view (' + s0 + ' of 120 shown), zoom shows the ones in view (' + sZ + ')');
    const ph = await page.evaluate(() => document.documentElement.scrollWidth);
    check(ph <= w, w + ': no sideways scroll while colouring (' + ph + ')');
    const kb = await page.locator('.tools').boundingBox(), stg = await page.locator('#stage').boundingBox();
    check(kb && stg && stg.width >= w - 20 && kb.x >= 0 && kb.x + kb.width <= w, w + ': the picture is full width and the tools fit');
    await context.close();
  }

  // ---- the big pictures: zoom to 16x, and colour every spot to the end with Hint + a real tap ----
  // At 320 all three, at 390 the biggest. Reduced motion, so a hint jumps at once and a fill shows at once.
  for (const [w, ids] of (process.env.PT_BIG ? [[+process.env.PT_BIG.split(':')[0], process.env.PT_BIG.split(':')[1].split(',')]] : [[320, ['balloons', 'harbour', 'garden', 'snowtown', 'camp', 'market', 'space', 'rose']], [390, ['garden', 'rose']]])) {
    const context = await browser.newContext({ viewport: { width: w, height: w === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ' big: ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ' big: ' + m.text()); });
    context.on('request', (r) => requested.add(r.url()));
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.piptints.v1')));
    const vb = async () => (await page.getAttribute('#pic', 'viewBox')).split(' ').map(Number);
    const isFilled = (i) => page.evaluate((i) => document.querySelector(`#pic path.r[data-r="${i}"]`).classList.contains('f'), i);
    for (const id of ids) {
      await page.goto(GAME + '?p=' + id);
      await page.waitForSelector('#pic path.r');
      const info = await page.evaluate((id) => {
        const p = window.PipTintsPics.find((q) => q.id === id);
        return { n: p.shapes.length, name: p.name, zoom: p.zoom, w: document.getElementById('stage').getBoundingClientRect().width };
      }, id);
      check(await page.locator('#pic path.r').count() === info.n && (await page.textContent('#pinfo')).includes(info.n + ' spots'), w + ': ' + info.name + ': ' + info.n + ' spots');
      for (let k = 0; k < 9; k++) await page.click('#zin');
      await sleep(100);
      const vz = await vb();
      check(Math.abs(vz[2] - 200 / info.zoom) < 0.01, w + ': ' + info.name + ': + zooms up to ' + info.zoom + 'x (' + vz[2].toFixed(2) + ' wide)');
      await page.click('#zfit'); await sleep(50);
      let missed = 0, fills = 0, minPx = 1e9;
      for (let k = 0; k < info.n + 5; k++) {
        await page.click('#hint');
        const h = await page.evaluate(() => {
          const e = document.querySelector('#pic path.r.hint'); if (!e) return null;
          const i = +e.getAttribute('data-r'), PT = window.PipTints, id = new URLSearchParams(location.search).get('p');
          const pic = window.PipTintsPics.find((q) => q.id === id), lay = PT.layout(pic, 1);
          const svg = document.getElementById('pic'), b = svg.getBoundingClientRect(), v = svg.getAttribute('viewBox').split(' ').map(Number);
          e.classList.remove('hint');
          return { i, x: b.left + (lay.lx[i] - v[0]) / v[2] * b.width, y: b.top + (lay.ly[i] - v[1]) / v[3] * b.height, px: Math.min(12, lay.ls[i]) * b.width / v[2], top: b.top, bot: b.bottom, l: b.left, r: b.right };
        });
        if (!h) break;
        minPx = Math.min(minPx, h.px);
        if (h.x < h.l || h.x > h.r || h.y < h.top || h.y > h.bot) { missed++; break; }
        await page.mouse.click(h.x, h.y);
        if (await isFilled(h.i)) fills++; else { missed++; break; }
        if (await page.isVisible('#overlay.show')) break;
      }
      await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => null);
      const sv = (await saved()).p[id];
      check(missed === 0 && fills === info.n && await page.isVisible('#overlay.show') && sv && sv.d === 1 && sv.o.length === info.n,
        w + ': ' + info.name + ': every spot found by Hint and filled by a tap, to the done box (' + fills + '/' + info.n + ', missed ' + missed + ', smallest number ' + minPx.toFixed(1) + ' px)');
      check(minPx >= 17.9, w + ': ' + info.name + ': Hint zooms until even the smallest number is 18 px or more (' + minPx.toFixed(1) + ')');
      check(await page.evaluate(() => document.documentElement.scrollWidth) <= w, w + ': ' + info.name + ': no sideways scroll');
      if (SHOTS) { await page.click('#ov-see'); await sleep(200); await page.screenshot({ path: path.join(SHOTS, `done-${id}-${w}.png`), fullPage: true }); }
    }
    await context.close();
  }

  // ---- no outside requests ----
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, '0 outside requests' + (external.length ? ': ' + external : ''));

  // ---- offline (the service worker from the menu) ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    for (let i = 0; i < 20; i++) { const r = await page.goto(BASE).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    await page.goto(GAME); await page.waitForSelector('.pcard');   // a game's files are cached on its first visit
    await sleep(1500);
    server.kill(); server = null;
    await sleep(300);
    await context.setOffline(true);
    let ok = false;
    try { await page.goto(GAME); await page.click('.pcard[data-id="cat"]', { timeout: 6000 }); await page.waitForSelector('#pic path.r', { timeout: 6000 }); ok = await page.locator('#pic path.r').count() === 64; } catch (e) { /* reported */ }
    check(ok, 'offline: Pip Tints opens Nap Time');
    await context.close();
  }

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  if (server) server.kill();
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
