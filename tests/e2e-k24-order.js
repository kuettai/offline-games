// Browser test for the Pip Knights24 Party order screen (RPG-RULES 8). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-k24-order.js [outDir]
// A save with 5 knights (aled + 4 joins, rows by the game's own join), on the Low Ferry board. 390 x 844: Order sits
// beside Book; the screen shows both rows (stage + cards); Ewan moved to place 1 with the arrows, Tansy to the back row,
// a full row refuses; tap-two swap across rows; saved at once; Back to the board; a fight starts in those rows and
// places; reload keeps them; Order in a town bar too. 320 x 568: fits, no sideways scroll, no text under 12 px.
// 0 outside requests, no page errors.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || path.join(ROOT, 'tests'), 'out-k24-order');
const PORT = freePortSync();
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer(ROOT, PORT), BASE = `http://127.0.0.1:${PORT}/`;
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {}));
  const outside = new Set(), errors = [];
  async function newPage(w, hgt) {
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    ctx.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.add(u); });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'games/pipknights24/play.html', { waitUntil: 'load' });
    await p.evaluate(() => {
      localStorage.clear();
      const K = K24UI, D = K.D(), st = K.fresh(D);
      st.flags.c1_start = true; st.seen = { ch1_open: true };   // past the chapter 1 opening cut
      for (const h of ['hedda', 'ewan', 'tansy', 'rook']) { delete st.seats[h]; K.flow.join(D, st, h); }
      st.at = { board: 'b_lowferry', stop: 'landing' };
      K.st = st; K.slot = 0; K.save();
      K.go('board', { board: 'b_lowferry' });
    });
    await sleep(300);
    return { ctx, p };
  }
  const cur = (p) => p.evaluate(() => K24UI.curName);
  const rows = (p) => p.evaluate(() => ({
    front: [...document.querySelectorAll('.k24-m-front [data-po]')].map((x) => x.getAttribute('data-po')),
    back: [...document.querySelectorAll('.k24-m-back [data-po]')].map((x) => x.getAttribute('data-po')) }));
  const saved = (p) => p.evaluate(() => { const K = K24UI, s = K.loadSave(K.D(), K.box(), 0); return { f: s.formation, lineup: s.lineup, rowOf: s.lineupRow }; });
  const fightRows = (p) => p.evaluate(() => {
    const o = { front: [], back: [] };
    [...document.querySelectorAll('.f5-hero[data-hero]')].map((e) => ({ id: e.getAttribute('data-hero'), row: e.classList.contains('back') ? 'back' : 'front', x: parseFloat(e.style.left) }))
      .sort((a, b) => a.x - b.x).forEach((e) => o[e.row].push(e.id));
    return o;
  });
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('#k24 *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const J = (x) => JSON.stringify(x);

  try {
    const { ctx, p } = await newPage(390, 844);
    check(await cur(p) === 'board', 'a 5-knight save on the Low Ferry board');
    const start = await p.evaluate(() => RPG.k24Party(K24UI.st));
    check(start.front.length === 3 && start.back.length === 2, 'the join put 3 in front, 2 behind (' + J(start) + ')');
    const bar = await p.$$eval('.k24-topr button', (xs) => xs.map((x) => x.textContent));
    check(bar[0] === 'Order' && bar[1] === 'Book', 'Order sits beside Book in the board bar');
    await p.click('.k24-topr [data-order]');
    check(await cur(p) === 'order', 'Order opens the Party order screen');
    check(J(await rows(p)) === J(start), 'the cards list the rows as they are');
    check((await p.$$('.k24o-fig')).length === 5, 'the stage shows 5 knights');
    await shot(p, 'k24-order-start-390');
    const F = start.front;
    // Ewan to place 1 with the arrows
    if (F.indexOf('ewan') < 0) { check(false, 'ewan is in the front row'); }
    while ((await rows(p)).front[0] !== 'ewan') await p.click('[data-mv="ewan,-1"]');
    check((await rows(p)).front[0] === 'ewan', 'the up arrow moves Ewan to place 1');
    // the front row is full: a back-row knight's To front is off
    const b0 = (await rows(p)).back[0];
    check(await p.$eval(`[data-row="${b0}"]`, (x) => x.disabled), 'a full front row: To front is off');
    // Tansy (wherever she is) to the back row: make room first by swapping with a back-row knight by two taps
    let r = await rows(p);
    if (r.front.indexOf('tansy') >= 0) {
      await p.click('[data-pick="tansy"]');
      check(await p.$eval('[data-po="tansy"]', (x) => x.classList.contains('sel')) && (await p.textContent('#k24o-tip')).includes('swap with'), 'a tap picks Tansy');
      await shot(p, 'k24-order-pick-390');
      await p.click(`[data-pick="${r.back[r.back.length - 1]}"]`);
    }
    r = await rows(p);
    check(r.back.indexOf('tansy') >= 0 && r.front.length === 3 && r.back.length === 2, 'tap-two swaps across rows: Tansy in the back (' + J(r) + ')');
    // To back from the front: the back is full, so it is off; take one back knight to the front first is also full: use swap only
    check(await p.$eval(`[data-row="${r.front[1]}"]`, (x) => x.disabled), 'a full back row: To back is off');
    // move a back knight to the front: front is full -> off; so benchless row toggle works once a row has room:
    // swap Ewan down and up again to check the down arrow
    await p.click('[data-mv="ewan,1"]'); await p.click('[data-mv="ewan,-1"]');
    r = await rows(p);
    check(r.front[0] === 'ewan', 'down then up: Ewan back at place 1');
    const sv = await saved(p);
    check(J(sv.f) === J(r) && J(sv.lineup) === J(r.front.concat(r.back)) && sv.rowOf.tansy === 'back', 'saved at once (rows, lineup, lineupRow)');
    check(await noSide(p) && await small(p) === 0, '390: fits, no text under 12 px');
    await shot(p, 'k24-order-done-390');
    await p.click('#k24o-back');
    check(await cur(p) === 'board', 'Back goes to the board');
    await p.evaluate(() => K24UI.go('fight5', { group: 'lowferry_g1', back: { screen: 'board', args: { board: 'b_lowferry' } } }));
    await sleep(500);
    const fr = await fightRows(p);
    check(J(fr) === J(r), 'the fight starts in those rows and places (' + J(fr) + ')');
    await shot(p, 'k24-order-fight-390');
    // reload: Continue resumes on the board; the rows hold; the next fight too
    await p.reload({ waitUntil: 'load' }); await sleep(300);
    await p.click('button:has-text("Continue")'); await sleep(300);
    check(J(await p.evaluate(() => RPG.k24Party(K24UI.st))) === J(r), 'reload keeps the rows');
    await p.evaluate(() => K24UI.go('fight5', { group: 'lowferry_g1', back: { screen: 'board', args: { board: 'b_lowferry' } } }));
    await sleep(500);
    check(J(await fightRows(p)) === J(r), 'a fight after reload starts in the same rows');
    // a knight to the bench and back (Muster): the same place again
    await p.evaluate(() => { const K = K24UI, D = K.D(), st = K.st, f = RPG.k24Party(st);
      RPG.k24SetParty(D, st, f.front.filter((h) => h !== 'ewan'), f.back); RPG.k24LineupNote(st);
      RPG.k24SetParty(D, st, f.front.filter((h) => h !== 'ewan').concat(['ewan']), f.back); RPG.k24LineupApply(D, st); K.save(); });
    check(J(await p.evaluate(() => RPG.k24Party(K24UI.st))) === J(r), 'bench and back: Ewan takes place 1 again');
    // a town bar
    await p.evaluate(() => { const K = K24UI; K.go('town', { place: Object.keys(K.D().towns || {})[0] }); });
    await sleep(300);
    const tb = await p.$('.k24-topr [data-order]');
    check(!!tb, 'Order sits in the town bar too');
    if (tb) { await tb.click(); await sleep(200); check(await cur(p) === 'order', 'town: Order opens the screen'); await p.click('#k24o-back'); await sleep(200); check(await cur(p) === 'town', 'town: Back goes to the town'); }
    await ctx.close();
    {
      const { ctx, p } = await newPage(320, 568);
      await p.click('.k24-topr [data-order]');
      check(await noSide(p) && await small(p) === 0, '320: the Party order screen fits, no text under 12 px');
      const r2 = await rows(p);
      await p.click(`[data-pick="${r2.front[0]}"]`);
      await shot(p, 'k24-order-320');
      await p.click(`[data-pick="${r2.back[0]}"]`);
      const r3 = await rows(p);
      check(r3.front[0] === r2.back[0] && r3.back[0] === r2.front[0], '320: two taps swap a front and a back knight');
      // 4 knights (one to the bench): the back row has room, so To back works and the row sizes update
      await p.evaluate(() => { const K = K24UI, f = RPG.k24Party(K.st); RPG.k24SetParty(K.D(), K.st, f.front, f.back.slice(0, 1)); K.go('order', { back: { screen: 'board', args: { board: 'b_lowferry' } } }); });
      await sleep(200);
      const r4 = await rows(p), mv = r4.front[0];
      check(!(await p.$eval(`[data-row="${mv}"]`, (x) => x.disabled)), '4 knights: To back is on');
      await p.click(`[data-row="${mv}"]`);
      const r5 = await rows(p);
      check(r5.front.length === 2 && r5.back.length === 2 && r5.back[1] === mv && (await p.textContent('.k24-m-back h2')).includes('2/2'), 'To back moves a knight to the end of the back row');
      await ctx.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++; console.log('FAIL exception', e && e.stack || e);
  } finally {
    await browser.close();
    if (srv) srv.kill();
    console.log(`e2e-k24-order: ${passes} pass, ${failures} fail`);
    process.exit(failures ? 1 : 0);
  }
})();
