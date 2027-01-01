// Browser test for the Pip Knights24 top bars (v1.338.0 fix round 1). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-k24-topbar.js [outDir]
// At 320 x 568 and 390 x 844, on the board, town, dungeon, walk and castle screens: the top-bar title is not cut
// (scrollWidth <= clientWidth), at most 2 lines tall, at least 94 px wide (320) / 160 px (390): main 3abf9c13 had 96-102 / 166-172, and no letter column;
// Book (and Order, where the bar has it) are on screen and one tap away; the bar has no sideways scroll.
// 0 outside requests, no page errors.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || path.join(ROOT, 'tests'), 'out-k24-topbar');
const PORT = freePortSync();
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SCREENS = [
  ['board', () => K24UI.go('board', { board: 'b_lowferry' }), true],
  ['town', () => K24UI.go('town', { place: 'lowferry' }), true],
  ['dungeon', () => K24UI.go('dungeon', { dungeon: Object.keys(K24UI.D().dungeons)[0], back: { screen: 'board', args: { board: 'b_lowferry' } } }), true],
  ['walk', () => K24UI.go('walk', { at: K24UI.walkAt(K24UI.D(), K24UI.D().boards.b_lowferry.stops.ferryhouse, 'b_lowferry'), stop: 'ferryhouse', fresh: true, back: { screen: 'board', args: { board: 'b_lowferry' } } }), true],
  ['castle', () => K24UI.go('castle', {}), false]   // the castle bar has no Book or Order (as on main)
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer(ROOT, PORT), BASE = `http://127.0.0.1:${PORT}/`;
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {}));
  const outside = new Set(), errors = [];
  try {
    for (const [w, hgt, minW] of [[320, 568, 94], [390, 844, 160]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      ctx.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.add(u); });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await p.goto(BASE + 'games/pipknights24/play.html', { waitUntil: 'load' });
      await p.evaluate(() => { localStorage.clear(); const K = K24UI, st = K.fresh(K.D()); st.flags.c1_start = true; st.seen = { ch1_open: true };
        st.at = { board: 'b_lowferry', stop: 'landing' }; K.st = st; K.slot = -1; });
      for (const [name, open, hasOrder] of SCREENS) {
        await p.evaluate(open); await sleep(300);
        const m = await p.evaluate(() => {
          const bar = document.querySelector('#k24 .k24-top'), t = bar && bar.querySelector('.k24-title');
          if (!t) return null;
          const r = t.getBoundingClientRect(), lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.2;
          const vis = (s) => { const e = bar.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.width >= 40 && b.height >= 40 && b.right <= innerWidth + 1 && b.left >= -1; };
          return { text: t.textContent, w: Math.round(r.width), lines: Math.round(r.height / lh), cut: t.scrollWidth > t.clientWidth + 1, book: vis('[data-book]'), order: vis('[data-order]'),
            side: bar.scrollWidth > bar.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1, cur: K24UI.curName };
        });
        const tag = w + ' ' + name;
        if (!m) { check(false, tag + ': a top bar with a title'); continue; }
        check(m.cur === name, tag + ': the screen opened (' + m.cur + ')');
        check(!m.cut && m.lines <= 2 && m.w >= minW, tag + ': title "' + m.text + '" readable (' + m.w + ' px, ' + m.lines + ' lines' + (m.cut ? ', cut' : '') + ')');
        check(!hasOrder || m.book, tag + ': Book on screen, one tap away' + (hasOrder ? '' : ' (no Book here)'));
        check(!hasOrder || m.order, tag + ': Order on screen' + (hasOrder ? '' : ' (no Order here)'));
        check(!m.side, tag + ': no sideways scroll');
        await p.screenshot({ path: path.join(OUT, 'bar-' + w + '-' + name + '.png'), clip: { x: 0, y: 0, width: w, height: 160 } });
      }
      // the narrow Order button still opens the Order screen with one tap
      await p.evaluate(() => K24UI.go('board', { board: 'b_lowferry' })); await sleep(200);
      await p.click('.k24-top [data-order]'); await sleep(200);
      check(await p.evaluate(() => K24UI.curName) === 'order', w + ': one tap on Order opens Party order');
      await ctx.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++; console.log('FAIL exception', e && e.stack || e);
  } finally {
    await browser.close();
    if (srv) srv.kill();
    console.log(`e2e-k24-topbar: ${passes} pass, ${failures} fail`);
    process.exit(failures ? 1 : 0);
  }
})();
