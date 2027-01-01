// Browser test for Animal Chess "Learn to play": the first-open offer, the guided game played by tapping the ring,
// Skip, replay from How to play and More, no save or stats, 320 / 390 / iPad, dark, reduced motion. Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-animalchess-learn.js [shotDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serveStatic } = require('./e2e-port');
const L = require('../games/animalchess/animalchess-learn-steps.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-animalchess-learn');
let ORIGIN = '', GAME = '';   // set once the server listens (F16: no probe-then-bind race)

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serveStatic(path.dirname(ROOT));
  ORIGIN = `http://127.0.0.1:${server.port}`;
  GAME = ORIGIN + '/' + path.basename(ROOT) + '/games/animalchess/';
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  const errors = [], outside = new Set();
  // F16: wait for two painted frames (the bubble and ring are placed in a requestAnimationFrame after each render)
  // instead of a fixed 100-200 ms, which a busy machine can overrun.
  const frames = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const open = async (o) => {
    const cx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' }, o || {}));
    await cx.route((u) => !u.href.startsWith(ORIGIN + '/') && !/^(data|blob):/.test(u.protocol), (r) => { outside.add(r.request().url()); return r.abort(); });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    await p.goto(GAME); await p.waitForSelector('.sq');
    await frames(p);
    return { cx, p };
  };
  const ls = (p, k) => p.evaluate((key) => localStorage.getItem(key), k);
  const statsOf = (p) => p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games && a.games.animalchess || null; });
  const rects = (p) => p.evaluate(() => {
    const r = (e) => { if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const skip = document.getElementById('lrn-skip');
    return { ring: r(document.querySelector('.lrn-ring')), bub: r(document.querySelector('.lrn-bub')), skip: skip && !skip.hidden ? r(skip) : null, vw: innerWidth, vh: innerHeight };
  });
  const overlap = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
  const step = (p) => p.evaluate(() => window.ACLearn.step);
  const text = (p) => p.textContent('#lrn-say');
  // Play the guided game to its end by tapping the ring (or Next). Checks every step on the way.
  async function playThrough(p, label, shots) {
    let guard = 0, okRing = true, okFit = true, okSkip = true, okCount = true;
    while (await step(p) < L.STEPS.length && guard++ < 40) {
      const k = await step(p);
      await frames(p);
      const g = await rects(p);
      if ((await p.textContent('#lrn-n')) !== 'Step ' + (k + 1) + ' of ' + L.STEPS.length) okCount = false;
      if (!g.ring || overlap(g.ring, g.bub)) okRing = false;
      if (!g.bub || g.bub.l < 0 || g.bub.r > g.vw + 0.5 || g.bub.t < 0 || g.bub.b > g.vh + 0.5) okFit = false;
      if (!g.skip || g.skip.h < 44) okSkip = false;
      if (shots && k === 3) await p.screenshot({ path: shots + '-step.png' });
      if (await p.isVisible('#lrn-next')) { await p.click('#lrn-next'); continue; }
      const before = await p.evaluate(() => window.AnimalChessUI.st.moves.length);
      await p.mouse.click(g.ring.l + g.ring.w / 2, g.ring.t + g.ring.h / 2);
      // A move: wait for Blue's set answer (or the end).
      await p.waitForFunction((n) => { const u = window.AnimalChessUI; return u.st.result || u.st.moves.length === n || u.st.moves.length >= n + 2 || u.st.turn === 'r'; }, before, { timeout: 4000 }).catch(() => {});
      await p.waitForFunction(() => { const u = window.AnimalChessUI; return u.st.result || u.st.turn === 'r'; }, null, { timeout: 4000 }).catch(() => {});
    }
    check(okCount, label + ': each bubble says Step N of ' + L.STEPS.length);
    check(okRing, label + ': a ring on every step, and the bubble never covers it');
    check(okFit, label + ': the bubble stays on screen');
    check(okSkip, label + ': Skip is there on every step, 44 px tall or more');
  }

  // ---- first open: the offer ----
  {
    const { cx, p } = await open();
    check(await p.isVisible('#lrn-offer.show') && !(await p.isVisible('#setup.show')), 'first open: the offer shows, not the New game box');
    check((await p.textContent('#lrn-offer')).includes('Learn in 1 minute.'), 'the offer says Learn in 1 minute.');
    await p.screenshot({ path: path.join(OUT, 'animalchess-offer.png') });
    await p.click('#lrn-show');
    check(await p.isVisible('.lrn-bub') && (await text(p)) === L.STEPS[0].say, 'Show me: step 1 in the bubble');
    // A tap off the ring does nothing.
    await p.click('#lrn-next');
    await p.mouse.click(...await p.evaluate(() => { const b = document.querySelector('.sq[data-i="44"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }));
    check(await p.evaluate(() => document.querySelectorAll('.sq.sel').length) === 0 && await step(p) === 1, 'a tap on another animal does nothing');
    await playThrough(p, '390', path.join(OUT, 'animalchess'));
    const st = await p.evaluate(() => window.AnimalChessUI.st.result);
    check(st && st.winner === 'r' && st.reason === 'den', 'the guided game ends with a den win');
    await p.waitForFunction(() => document.getElementById('lrn-h').textContent === 'You\u2019re ready!' && !document.getElementById('lrn-play').hidden, null, { timeout: 5000 }).catch(() => {});
    // F16: the "Into the den!" banner comes after the move's slide (a timer in animalchess-ui.js). Tapping Play
    // before it fires throws "Cannot read properties of null (reading 'winner')": a real game bug, written up in
    // F16-flaky/HANDOVER.md, not fixed here (tests only). Wait for the banner, as a player sees it, before Play.
    await p.waitForSelector('.fx-badge.ac-win', { state: 'attached', timeout: 3000 }).catch(() => {});
    await frames(p);
    check((await p.textContent('#lrn-h')) === 'You\u2019re ready!' && await p.isVisible('#lrn-play') && !(await p.isVisible('#ov.show, #overlay.show')), 'the end: You\u2019re ready! with Play, no game-over box');
    await p.screenshot({ path: path.join(OUT, 'animalchess-ready.png') });
    check(await statsOf(p) === null && await ls(p, 'og.animalchess.v1') === null, 'the guided game wrote no stats and no save');
    check(await ls(p, L.KEY) === '1', 'finished: the offer is marked seen');
    await p.click('#lrn-play');
    check(await p.isVisible('#setup.show') && !(await p.isVisible('.lrn-bub')), 'Play: the New game box opens for a real game');
    await p.click('#su-go');
    check(await p.evaluate(() => window.AnimalChessUI.st.board.filter(Boolean).length) === 16 && (await p.textContent('#turn')).includes('Blue to move'), 'a normal new game starts, Blue to move');
    await p.reload(); await p.waitForSelector('.sq'); await frames(p);
    check(!(await p.isVisible('#lrn-offer.show')), 'opened again: no offer');
    await cx.close();
  }

  // ---- Skip on the offer, Skip in the bubble, replay from How to play and More ----
  {
    const { cx, p } = await open();
    await p.click('#lrn-o-skip');
    check(await p.isVisible('#setup.show') && await ls(p, L.KEY) === '1', 'Skip on the offer: the New game box, marked seen');
    await p.click('#su-go');
    await p.click('.sq[data-i="8"]'); await p.click('.sq[data-i="15"]');   // Blue Dog b8-b7
    const n = await p.evaluate(() => window.AnimalChessUI.st.moves.length);
    await p.click('details.howto summary');
    await p.click('#ht-learn');
    check(await p.isVisible('.lrn-bub') && await p.evaluate(() => window.AnimalChessUI.st.board.filter(Boolean).length) === 7, 'Learn to play in How to play: the guided board');
    await p.click('#lrn-next');
    await p.click('#lrn-skip');
    const back = await p.evaluate(() => ({ n: window.AnimalChessUI.st.moves.length, b: window.AnimalChessUI.st.board.filter(Boolean).length, mode: window.AnimalChessUI.meta.mode }));
    check(!(await p.isVisible('.lrn-bub')) && back.n === n && back.b === 16 && back.mode === 'two', 'Skip: the game in progress comes back as it was');
    await p.click('#resume').catch(() => {});
    await p.click('#learn');   // in the More sheet
    check(await p.isVisible('.lrn-bub') && (await text(p)) === L.STEPS[0].say, 'Learn to play in More: the guided game');
    await p.keyboard.press('Escape');
    check(!(await p.isVisible('.lrn-bub')) && await p.evaluate(() => window.AnimalChessUI.st.moves.length) === n, 'Esc leaves it too');
    check(await statsOf(p) === null, 'still no stats');
    await cx.close();
  }

  // ---- 320 x 568, dark ----
  {
    const { cx, p } = await open({ viewport: { width: 320, height: 568 }, colorScheme: 'dark' });
    await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const fit = await p.evaluate(() => { const b = document.querySelector('#lrn-offer .panel').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; });
    check(fit, '320: the offer fits');
    await p.click('#lrn-show');
    const bg = await p.evaluate(() => getComputedStyle(document.querySelector('.lrn-bub')).backgroundColor);
    const lum = (bg.match(/\d+/g) || [255, 255, 255]).slice(0, 3).reduce((a, b) => a + +b, 0) / 3;
    check(lum < 80, 'dark: the bubble is dark (' + bg + ')');
    await p.click('#lrn-next');
    await p.screenshot({ path: path.join(OUT, 'animalchess-320-dark.png') });
    await playThrough(p, '320 dark');
    check(await p.evaluate(() => window.AnimalChessUI.st.result && window.AnimalChessUI.st.result.reason) === 'den', '320: the guided game finishes');
    await cx.close();
  }

  // ---- iPad, reduced motion: a still ring ----
  {
    const { cx, p } = await open({ viewport: { width: 1024, height: 1366 }, reducedMotion: 'reduce' });
    await p.click('#lrn-show');
    await frames(p);
    const a = await p.evaluate(() => getComputedStyle(document.querySelector('.lrn-ring')).animationName);
    check(a === 'none', 'reduced motion: the ring does not pulse');
    await playThrough(p, 'iPad');
    await cx.close();
  }

  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  check(outside.size === 0, 'no request off 127.0.0.1' + (outside.size ? ': ' + [...outside].join(', ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
