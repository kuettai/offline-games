// Browser test for the Pip Knights24 preview page (games/pipknights24/play.html). Dev-only, not shipped.
// At 390x844 and 320x568: title -> New game (real taps) -> the first cut -> the Low Ferry board; a real fight round
// and a real duel exchange; then the scripted player (tests/logic-k24-flow-driver.js) plays New game -> ch1-ch9 ->
// the Void -> an ending IN THE PAGE, opening every screen it routes to; then the castle, its rooms, the Seat Board
// ("Can join now") and Bonds. Checks 0 page errors, 0 console errors, 0 outside requests, no sideways scroll.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipknights24.js [outDir]
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || path.join(ROOT, 'tests'), 'out-pipknights24');
const PORT = freePortSync();
let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer(ROOT, PORT), BASE = `http://127.0.0.1:${PORT}/games/pipknights24/`;
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {}));
  const outside = new Set();
  try {
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + H, errors = [];
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
      cx.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT + '/') && !/^(data|blob):/.test(u)) outside.add(u); });
      const p = await cx.newPage();
      p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
      p.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
      const shot = (n) => p.screenshot({ path: path.join(OUT, n + '-' + W + '.png') });
      const sideways = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const cur = () => p.evaluate(() => window.K24UI.curName);

      // 1. real taps: title -> New game -> cut -> board
      await p.goto(BASE + 'play.html', { waitUntil: 'load' });
      await p.evaluate(() => localStorage.clear());
      await p.reload({ waitUntil: 'load' }); await sleep(400);
      check(await p.locator('text=New game').count() > 0, tag + ' title shows New game');
      await shot('01-title');
      await p.click('text=New game'); await sleep(900);
      check(await cur() === 'cut', tag + ' New game plays the first cut-scene');
      await shot('02-cut');
      for (let i = 0; i < 30 && (await cur()) === 'cut'; i++) {
        const skip = p.locator('.k24c-skip, button:has-text("Skip")');
        if (await skip.count()) await skip.first().click({ timeout: 2000 }).catch(() => {});
        else await p.mouse.click(W / 2, H * 0.6);
        await sleep(250);
      }
      check(await cur() === 'board', tag + ' the cut-scenes lead to the Low Ferry board (' + (await cur()) + ')');
      check(await p.evaluate(() => !!(K24UI.st.flags.c1_start)), tag + ' ch1 start flag set');
      await shot('03-board');
      check(await sideways() <= 0, tag + ' board: no sideways scroll');

      // 2. a real fight round: Attack, pick a target, play; then a real duel exchange
      await p.evaluate(() => K24UI.go('fight5', { group: 'lowferry_g1', back: { screen: 'board', args: { board: 'b_lowferry' } } }));
      await sleep(500); await shot('04-fight');
      const atk = p.locator('button:has-text("Attack")');
      check(await atk.count() > 0, tag + ' fight: Attack button');
      if (await atk.count()) { await atk.first().click(); await sleep(300); }
      await shot('05-fight-target');
      check(await sideways() <= 0, tag + ' fight: no sideways scroll');
      await p.evaluate(() => K24UI.go('duel', { duel: 'du_brask', back: { screen: 'board', args: { board: 'b_lowferry' } } }));
      await sleep(500);
      const cutBtn = p.locator('button:has-text("Cut")');
      check(await cutBtn.count() > 0, tag + ' duel: Cut / Guard / Lunge');
      if (await cutBtn.count()) { await cutBtn.first().click(); await sleep(900); }
      await shot('06-duel');

      // 3. the scripted player: New game to an ending, every routed screen opened for real
      await p.addScriptTag({ url: `http://127.0.0.1:${PORT}/tests/logic-k24-flow-driver.js` });
      const run = await p.evaluate(() => {
        const K = window.K24UI, R = window.RPG, D = R.k24D;
        K.st = K.fresh(D); K.slot = -1;
        const d = window.K24Driver.makeDriver(R, K, { st: K.st }), seen = {}, bad = [];
        let r = d.start(), n = 0;
        const strip = (a) => { const o = Object.assign({}, a); delete o.won; delete o.result; delete o.duelAt; delete o.duel; return o; };
        for (; n < 4000; n++) {
          if (r.screen && K.screens[r.screen] && r.screen !== 'title') {
            const args = r.screen === 'board' ? { board: r.args.board, stop: r.args.stop } : r.screen === 'duel' ? { duel: r.args.duel, back: r.args.back } : strip(r.args);
            try { K.go(r.screen, args); seen[r.screen] = (seen[r.screen] || 0) + 1; } catch (e) { bad.push(r.screen + ': ' + e.message); }
            K.st = d.st;
          }
          r = d.step(r);
          if (r.end || r.dead) break;
        }
        return { end: !!r.end, dead: r.dead || null, n, seen, bad: bad.slice(0, 5), seats: Object.keys(d.st.seats).length,
          ch: d.st.ch, flags: ['c3_done', 'v_done', 'c9_done', 'end_full', 'end_held'].filter((f) => d.st.flags[f]) };
      });
      check(run.end && !run.dead, tag + ' scripted play reaches an ending (' + run.n + ' steps, dead: ' + run.dead + ')');
      check(run.flags.includes('c9_done') && run.flags.includes('v_done') && (run.flags.includes('end_held') || run.flags.includes('end_full')), tag + ' flags ' + run.flags.join(' '));
      check(!run.bad.length, tag + ' every routed screen opens (' + JSON.stringify(run.seen) + ') ' + run.bad.join(' | '));
      check(['board', 'cut', 'fight5', 'duel', 'dungeon', 'armyPrep', 'choice'].every((s) => run.seen[s]), tag + ' screens visited: board, cut, fight5, duel, dungeon, armyPrep, choice');
      console.log('  seats lit ' + run.seats);
      await sleep(300);

      // 4. castle, rooms, Seat Board + Bonds on the finished save; army map; the Void board
      const late = [['castle', {}], ['smithy', {}], ['runehall', {}], ['rooms', { room: 'inn' }], ['seatboard', {}], ['seatboard', { tab: 'bonds' }],
        ['board', { board: 'b_void' }], ['board', { board: 'b_coppersteps' }], ['dungeon', { dungeon: 'd_reedden', back: { screen: 'board', args: { board: 'b_fenedge' } } }]];
      let i = 7;
      for (const [s, a] of late) {
        const ok = await p.evaluate(([s, a]) => { try { K24UI.go(s, a); return K24UI.curName === s; } catch (e) { return String(e.message); } }, [s, a]);
        check(ok === true, tag + ' opens ' + s + ' ' + JSON.stringify(a) + (ok !== true ? ' :: ' + ok : ''));
        await sleep(350); await shot(String(i++).padStart(2, '0') + '-' + s + (a.tab ? '-' + a.tab : '') + (a.board ? '-' + a.board : '') + (a.room ? '-' + a.room : '') + (a.dungeon ? '-' + a.dungeon : ''));
        check(await sideways() <= 0, tag + ' ' + s + ': no sideways scroll');
      }
      // Seat Board says "Can join now" for a seat that can join (a fresh ch1 save after the seed glows)
      await p.evaluate(() => { const K = K24UI, st = K.fresh(K.D()); st.flags.c1_start = true; st.flags.c1_seed = true; K.st = st; K.go('seatboard', {}); });
      await sleep(300);
      check(await p.locator('text=Can join now').count() > 0, tag + ' Seat Board shows "Can join now"');
      await shot(String(i++).padStart(2, '0') + '-seatboard-canjoin');
      // the army War Room and map
      await p.evaluate(() => { const K = K24UI; K.st = K.demo(K.D(), 'ch3'); K.go('armyPrep', { st: K.st, battle: 'ab_causeway', onMarch: (pr) => K.go('army', { st: K.st, battle: 'ab_causeway', prep: pr, onEnd: () => {} }) }); });
      await sleep(400); await shot(String(i++).padStart(2, '0') + '-armyprep');
      const march = p.locator('button:has-text("March")');
      if (await march.count()) { await march.first().click(); await sleep(700); }
      check(await cur() === 'army', tag + ' War Room -> March -> army map');
      await shot(String(i++).padStart(2, '0') + '-army');

      check(!errors.length, tag + ' 0 page / console errors' + (errors.length ? ' :: ' + errors.slice(0, 4).join(' | ') : ''));
      await cx.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ' :: ' + [...outside].slice(0, 3).join(' ') : ''));
  } finally { await browser.close(); srv.kill(); }
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})();
