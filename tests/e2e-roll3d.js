// Browser test for v1.260.0: the Pip Climb 3D dice tumble (games/dice/dice-roll3d.js) and the Penny spill
// (js/penny-fx.js). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-roll3d.js [framesDir]
// framesDir: slowed frames of both effects at 390 and 320 (light), for a GIF.
// Checks: the tumble runs on a roll, ends under 600 ms with the real faces showing, a tap ends it at once, reduced
// motion / Speed Off / Effects off show the plain faces; frame time at 4x CPU throttle (worst frame, frames drawn).
// The spill: a real win (Stats.record) pays Pennies and spills them into a counter that ends on the Passport total;
// reduced motion shows the count only; 0 outside requests, 0 script errors.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');
const { serveStatic } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const FRAMES = process.argv[2] || '';
let PORT = 0, BASE = '';   // set once the server listens (F16: no probe-then-bind race)
// F16: the frame-time bars are wall-clock times, so they also measure the host. On a busy host (load over half the
// cores we may use, or pinned to fewer cores) the same build drew a tumble frame in 2.5 ms on average instead of
// 0.55 ms. There the bars are relaxed (below); the tumble must still stay near the no-tumble base line.
function hostBusy() {
  const all = os.cpus().length, mine = os.availableParallelism ? os.availableParallelism() : all;
  const load = os.loadavg()[0];
  return { busy: mine < all || load / mine > 0.5, say: 'load ' + load.toFixed(1) + ' on ' + mine + ' of ' + all + ' cores' };
}
let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Slows rAF time and performance.now by k (frames for a GIF).
function slow(k) {
  const pn = performance.now.bind(performance), t0 = pn();
  performance.now = () => t0 + (pn() - t0) / k;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => raf((ts) => fn(t0 + (ts - t0) / k));
}

(async () => {
  if (FRAMES) fs.mkdirSync(FRAMES, { recursive: true });
  const server = await serveStatic(path.dirname(ROOT));
  PORT = server.port;
  BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(url, o) {
    o = o || {};
    const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: 2, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    await ctx.addInitScript((x) => { try { localStorage.setItem('og.theme.v1', 'light'); if (x.speed) localStorage.setItem('og.dice.speed.v1', x.speed); if (x.fxOff) localStorage.setItem('og.fx.v1', '{"on":false}'); } catch (e) { /* none */ } }, o);
    if (o.slow) await ctx.addInitScript(slow, o.slow);
    ctx.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.add(u); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + url);
    return { ctx, page };
  }
  // The practice fight's Roll: the first rolled tray (4 dice, 5 3 6 2).
  async function practice(o) {
    const P = await open('games/dice/', o);
    await P.page.click('#new');
    await P.page.waitForSelector('#fight.on');
    return P;
  }
  const faces = (page) => page.$$eval('#tray .die', (ds) => ds.map((d) => d.querySelectorAll('i.p').length).join(''));

  // ---- the tumble ----
  let { ctx, page } = await practice();
  await page.click('#end');
  check(await page.evaluate(() => !!document.querySelector('.d3-cv') && document.querySelectorAll('#tray .die.d3-hide').length === 4), 'Roll: a canvas over the tray, the 4 dice buttons wait under it');
  check(await faces(page) === '5362', 'the roll is the same (5 3 6 2): the tumble reads, never sets');
  await page.waitForFunction(() => !window.DiceRoll3D.busy(), null, { timeout: 2000 });
  let last = await page.evaluate(() => window.DiceRoll3D.last);
  // F16: it ends on the first frame past its time, so a busy host's late frame adds up to ~100 ms.
  const lag = hostBusy().busy ? 100 : 0;
  check(last && !last.skipped && last.ms < 600 + lag, 'it ends by itself under ' + (600 + lag) + ' ms: ' + (last && last.ms) + ' ms');
  check(await page.evaluate(() => !document.querySelector('.d3-cv') && !document.querySelector('#tray .die.d3-hide')), 'then the canvas is gone and the real dice show');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('#tray .die')).animationName === 'none'), 'the old CSS drop does not play after it');
  await ctx.close();

  // F16: slowed 4x and a wait for the tumble to be running (the state), not 60 ms: on a busy host the tap came
  // after the tumble had already ended by itself.
  ({ ctx, page } = await practice({ slow: 4 }));
  await page.click('#end');
  await page.waitForFunction(() => window.DiceRoll3D.busy(), null, { timeout: 2000 }).catch(() => {});
  await page.mouse.click(10, 300);
  last = await page.evaluate(() => window.DiceRoll3D.last);
  check(last && last.skipped && !(await page.evaluate(() => !!document.querySelector('.d3-cv'))), 'a tap ends it at once');
  await ctx.close();

  for (const [o, name] of [[{ reduced: true }, 'reduced motion'], [{ speed: 'off' }, 'Speed Off'], [{ fxOff: true }, 'Effects off']]) {
    ({ ctx, page } = await practice(o));
    await page.click('#end');
    check(!(await page.evaluate(() => !!document.querySelector('.d3-cv') || window.DiceRoll3D.busy())) && await faces(page) === '5362', name + ': no tumble, the plain faces at once');
    await ctx.close();
  }

  ({ ctx, page } = await practice({ speed: 'fast' }));
  await page.click('#end');
  await page.waitForFunction(() => !window.DiceRoll3D.busy(), null, { timeout: 2000 });
  last = await page.evaluate(() => window.DiceRoll3D.last);
  check(last && last.ms < 400 + lag, 'Speed Fast: half as long: ' + last.ms + ' ms');
  await ctx.close();

  // Frame time at 4x CPU throttle: the tumble, and the same Roll with Speed Off (no tumble) for a base line.
  const ft = {};
  for (const speed of ['normal', 'off']) {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      ({ ctx, page } = await practice({ speed }));
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.evaluate(() => {
        window.__ft = []; let l = 0;
        const f = (ts) => { if (l) window.__ft.push(ts - l); l = ts; if (window.__ft.length < 60) requestAnimationFrame(f); };
        requestAnimationFrame(f);
      });
      await page.click('#end');
      await sleep(900);
      const r = await page.evaluate(() => ({ ft: window.__ft.slice(0, 40), last: window.DiceRoll3D.last }));
      runs.push(r);
      await ctx.close();
    }
    const all = runs.flatMap((r) => r.ft).filter((x) => x > 0);
    all.sort((a, b) => a - b);
    ft[speed] = { frames: all.length, p50: all[Math.floor(all.length / 2)], p95: all[Math.floor(all.length * 0.95)], worst: all[all.length - 1], long: all.filter((x) => x > 25).length, draw: runs.map((r) => r.last ? r.last.draw : 0), drawAvg: runs.map((r) => r.last ? r.last.drawAvg : 0) };
  }
  console.log('frame time at 4x CPU (ms): ' + JSON.stringify(ft));
  const dm = Math.max.apply(null, ft.normal.draw), da = ft.normal.drawAvg.reduce((a, b) => a + b, 0) / ft.normal.drawAvg.length;
  // F16: busy host: twice the draw bars, and the median may be up to 4 ms over the no-tumble median of this same run.
  const hb = hostBusy(), k = hb.busy ? 2 : 1, p50Bar = hb.busy ? Math.max(20, ft.off.p50 + 4) : 20;
  if (hb.busy) console.log('busy host (' + hb.say + '): frame bars relaxed (draw x2, median against the no-tumble base line)');
  check(da < 2 * k && dm < 16.7 * k, 'at 4x CPU one tumble frame costs ' + da.toFixed(2) + ' ms on average, at most (after the first) ' + dm.toFixed(2) + ' ms (bar ' + 2 * k + ' / ' + (16.7 * k).toFixed(1) + '; a 60 Hz frame is 16.7)');
  check(ft.normal.p50 < p50Bar, 'at 4x CPU the frames during a roll stay at 60 Hz (median ' + ft.normal.p50.toFixed(1) + ' ms, ' + ft.off.p50.toFixed(1) + ' ms with no tumble; bar ' + p50Bar.toFixed(1) + ')');

  // ---- the Penny spill ----
  // v1.257.0 every game page has the "You got" card (js/link-toast.js): its Pennies row is the counter.
  const ROW = "[...document.querySelectorAll('.ln-toast.lt-card:not([hidden]) .lt-rows li')].find((x) => /^\\+\\d+ Pip Penn/.test(x.querySelector('b').textContent))";
  ({ ctx, page } = await open('games/golf/'));
  await page.waitForFunction(() => !!window.OGLink && !!window.PennyFx && !!window.OGLinkToast);
  await page.evaluate(() => Stats.record('golf', { result: 'win' }));
  await page.waitForSelector('.pfx-cv', { timeout: 3000 });
  let pl = await page.evaluate((R) => { const li = eval(R); return { card: !!li, have: li && li.querySelector('.lt-t span').textContent, chip: !!document.querySelector('.pfx-chip') }; }, ROW);
  check(pl.card && !pl.chip, 'a win that pays Pennies: the "You got" card is up, and coins spill on a canvas towards its Pennies row (no extra chip)');
  await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 6000 });
  pl = await page.evaluate((R) => { const li = eval(R); return { last: window.PennyFx.last, have: li && li.querySelector('.lt-t span').textContent, total: OGLink.read(localStorage).coins }; }, ROW);
  check(pl.last.n > 0 && !pl.last.calm && pl.last.to === pl.total && pl.have === 'You have ' + pl.total, 'they fly into the card\'s Pennies row, which counts up to the Passport total: ' + pl.have + ' (+' + pl.last.n + ')');
  check(!(await page.evaluate(() => !!document.querySelector('.pfx-cv'))), 'the canvas goes when the last coin lands');
  await page.evaluate(() => Stats.record('golf', { result: 'loss' }));
  await sleep(1500);
  check(!(await page.evaluate(() => !!document.querySelector('.pfx-cv') || window.PennyFx.busy())), 'a loss pays nothing: no spill');
  await ctx.close();

  ({ ctx, page } = await open('games/golf/', { reduced: true }));
  await page.waitForFunction(() => !!window.OGLink && !!window.PennyFx && !!window.OGLinkToast);
  await page.evaluate(() => Stats.record('golf', { result: 'win' }));
  await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 4000 });
  pl = await page.evaluate((R) => { const li = eval(R); return { cv: !!document.querySelector('.pfx-cv'), last: window.PennyFx.last, have: li && li.querySelector('.lt-t span').textContent, total: OGLink.read(localStorage).coins }; }, ROW);
  check(!pl.cv && pl.last && pl.last.calm && pl.have === 'You have ' + pl.total, 'reduced motion: the count only (' + pl.have + '), no coins');
  await ctx.close();

  // No card (a direct spill): our own small chip, a status line, gone after.
  ({ ctx, page } = await open('games/golf/'));
  await page.waitForFunction(() => !!window.PennyFx);
  await page.evaluate(() => window.PennyFx.spill(3, 43));
  await page.waitForSelector('.pfx-chip', { timeout: 2000 });
  check(await page.getAttribute('.pfx-chip', 'role') === 'status' && /\+3 Pip Pennies, 43 in all/.test(await page.textContent('.pfx-chip')), 'no card: its own chip, a status line in words');
  await page.waitForFunction(() => window.PennyFx.last && !document.querySelector('.pfx-chip'), null, { timeout: 7000 });
  check((await page.evaluate(() => window.PennyFx.last.to)) === 43, 'the chip ends on 43 and goes');
  await ctx.close();

  // With the sound kit (js/sfx.js, Sudoku has it): one coin sound, as the first coin lands, not before.
  ({ ctx, page } = await open('games/sudoku/'));
  await page.waitForFunction(() => !!window.OGLink && !!window.PennyFx && !!window.SFX);
  await page.evaluate(() => { window.__snd = []; const p = SFX.play; SFX.play = function (n, o) { window.__snd.push([n, (o && o.delay) || 0, !!document.querySelector('.pfx-cv')]); return p.apply(this, arguments); }; });
  await page.evaluate(() => Stats.record('sudoku', { result: 'win', level: 'easy' }));
  await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 6000 });
  const snd = await page.evaluate(() => window.__snd.filter((x) => x[0] === 'coin'));
  // js/sfx.js calls its own play (not this spy) only when PennyFx.moving() is false, so it stays quiet here.
  check(snd.length === 1 && snd[0][1] === 0 && snd[0][2] && await page.evaluate(() => window.PennyFx.moving() && window.PennyFx.last.sound !== undefined), 'Penny spill + sound: one coin sound, played as the first coin lands (the kit\'s own 900 ms one is left out): ' + JSON.stringify(snd));
  await ctx.close();
  ({ ctx, page } = await open('games/sudoku/', { reduced: true }));
  await page.waitForFunction(() => !!window.OGLink && !!window.PennyFx && !!window.SFX);
  await page.evaluate(() => { window.__snd = []; const p = SFX.play; SFX.play = function (n, o) { window.__snd.push([n, (o && o.delay) || 0]); return p.apply(this, arguments); }; });
  await page.evaluate(() => Stats.record('sudoku', { result: 'win', level: 'easy' }));
  await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 6000 });
  const snd2 = await page.evaluate(() => window.__snd.filter((x) => x[0] === 'coin'));
  check(snd2.length === 0 && !(await page.evaluate(() => window.PennyFx.moving())), 'reduced motion: the count only; the spill plays no sound, so the kit plays its own coin sound after the win sound');
  await ctx.close();

  // Pip Climb and Pip Parade: a big-win card (js/bigwin.js) and a Penny win at once: the spill waits for the card.
  for (const g of ['dice', 'pipparade']) {
    ({ ctx, page } = await open('games/' + g + '/'));
    await page.waitForFunction(() => !!window.PennyFx && !!window.BigWin);
    await page.evaluate(() => {
      window.__ov = 0;
      const t = setInterval(() => { if (document.body.classList.contains('bw-on') && document.querySelector('.pfx-cv, .pfx-chip')) window.__ov++; if (window.PennyFx.last) clearInterval(t); }, 30);
      BigWin.show({ title: 'You won!', sub: 'Test', art: 'crown' });
      window.dispatchEvent(new CustomEvent('oglink', { detail: { coins: 5 } }));
    });
    await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 9000 });
    const ov = await page.evaluate(() => ({ ov: window.__ov, up: window.BigWin.up(), last: window.PennyFx.last }));
    check(ov.ov === 0 && !ov.up && ov.last.n === 5 && !ov.last.calm, g + ': big-win card first, then the Penny spill, never both on screen');
    await ctx.close();
  }

  // Penny spill frame time at 4x CPU (12 coins).
  ({ ctx, page } = await open('games/golf/'));
  await page.waitForFunction(() => !!window.PennyFx);
  { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await page.evaluate(() => window.PennyFx.spill(12, 52));
  await page.waitForFunction(() => window.PennyFx.last, null, { timeout: 8000 });
  pl = await page.evaluate(() => window.PennyFx.last);
  console.log('penny spill at 4x CPU: ' + pl.frames + ' frames, worst ' + pl.worst + ' ms');
  { const b = hostBusy().busy, minF = b ? 60 : 90, maxW = b ? 200 : 100;   // F16: relaxed on a busy host, as above
    check(pl.frames >= minF && pl.worst < maxW, 'the spill at 4x CPU stays smooth: ' + pl.frames + ' frames in about 2 s, worst ' + pl.worst + ' ms (bar ' + minF + ' frames, worst < ' + maxW + ')'); }
  await ctx.close();

  // ---- frames for a GIF (slowed 8x) ----
  if (FRAMES) {
    for (const w of [390, 320]) {
      ({ ctx, page } = await practice({ w, h: w === 320 ? 568 : 844, slow: 8 }));
      await page.click('#end');
      const box = await page.evaluate(() => { const b = document.getElementById('tray').getBoundingClientRect(); return { x: 0, y: Math.max(0, b.top - 150), width: innerWidth, height: b.height + 190 }; });
      for (let i = 0; i < 12; i++) { await page.screenshot({ path: path.join(FRAMES, `tumble-${w}-${String(i).padStart(2, '0')}.png`), clip: box }); await sleep(380); }
      await ctx.close();
      ({ ctx, page } = await open('games/golf/', { w, h: w === 320 ? 568 : 844, slow: 4 }));
      await page.waitForFunction(() => !!window.PennyFx);
      await page.evaluate(() => window.PennyFx.spill(12, 52));
      for (let i = 0; i < 14; i++) { await page.screenshot({ path: path.join(FRAMES, `penny-${w}-${String(i).padStart(2, '0')}.png`) }); await sleep(600); }
      await ctx.close();
    }
  }

  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
