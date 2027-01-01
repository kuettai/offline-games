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

      // 2b. RPG-RULES.md in the page: Book one tap away (1), items explain themselves in battle (2), a camp rests once (6),
      // a won fight stop is quiet 70% of passes with a fought mark (7)
      await p.evaluate(() => { K24UI.st.bag.herb = 2; K24UI.go('board', { board: 'b_lowferry', stop: 'landing' }); });
      await sleep(400);
      check(await p.locator('[data-book]').count() === 1, tag + ' rule 1: Book button on the board');
      await p.click('[data-book]'); await sleep(300);
      check(await cur() === 'book', tag + ' rule 1: one tap opens the Book');
      await p.click('[data-tab="bag"]'); await sleep(250);
      check(await p.locator('text=Heal 30 HP, one ally').count() > 0, tag + ' rule 2: the Book bag says what Fen Herb does');
      await shot('07-book-bag');
      await p.evaluate(() => K24UI.go('town', { place: 'ringmoot', back: { screen: 'board', args: { board: 'b_ringmoot' } } })); await sleep(300);
      check(await p.locator('[data-book]').count() === 1, tag + ' rule 1: Book button in a town');
      await p.evaluate(() => K24UI.go('dungeon', { dungeon: 'd_reedden', back: { screen: 'board', args: { board: 'b_fenedge' } } })); await sleep(300);
      check(await p.locator('[data-book]').count() === 1, tag + ' rule 1: Book button in a dungeon');
      await p.evaluate(() => K24UI.go('fight5', { group: 'lowferry_g1', back: { screen: 'board', args: { board: 'b_lowferry' } } }));
      await sleep(500);
      const itm = p.locator('button[data-cmd="items"]');
      if (await itm.count()) { await itm.first().click(); await sleep(250); }
      check(await p.locator('.f5-sp:has-text("Heal 30 HP, one ally")').count() > 0, tag + ' rule 2: battle item list says what Fen Herb does');
      const info = p.locator('button[data-info="herb"]');
      if (await info.count()) { await info.first().click(); await sleep(250); }
      check(await p.locator('.k24-sheet:has-text("Use it in battle")').count() > 0, tag + ' rule 2: the i button shows the full item text');
      await shot('08-fight-iteminfo');
      await p.evaluate(() => { const b = document.querySelector('.k24-sheet-bg'); if (b) b.remove(); });
      const camp = await p.evaluate(() => {
        const K = K24UI, st = K.st, D = K.D(), h = Object.keys(st.heroes)[0], R = window.RPG;
        st.rest = null; st.heroes[h].hp = 1;
        const a1 = K.roam.action(D, st, 'b_lowferry', 'landing', new Date(), K.has);
        if (a1.camp) R.k24CampUse(D, st, a1.camp);
        const hp1 = st.heroes[h].hp; st.heroes[h].hp = 1;
        const a2 = K.roam.action(D, st, 'b_lowferry', 'landing', new Date(), K.has);
        R.k24Won(D, st, 'b_lowferry', 'reeds'); K.save();
        return { first: !!a1.rest && hp1 > 1, second: !a2.rest, toast: a2.toast };
      });
      check(camp.first && camp.second, tag + ' rule 6: the camp rests once, then "' + camp.toast + '"');
      await p.evaluate(() => K24UI.go('board', { board: 'b_lowferry', stop: 'landing' })); await sleep(400);
      check(await p.locator('[data-stop="reeds"] .k24b-fought').count() === 1, tag + ' rule 7: the won stop shows a fought mark');
      await shot('09-board-fought');

      // 2b. walk maps (15.22): real taps on the map canvas; a board stop opens its walk; Book on every walk screen
      const tapTile = async (x, y) => {
        const b = await p.locator('.kw-cv').boundingBox(), c = await p.evaluate(() => K24UI.walkState().cam);
        await p.mouse.click(b.x + x * 32 + 16 - c.x, b.y + y * 32 + 16 - c.y);
      };
      const walkIdle = async () => { for (let i = 0; i < 60; i++) { const s = await p.evaluate(() => K24UI.curName === 'walk' && K24UI.walkState()); if (!s || s.idle) return s; await sleep(100); } return null; };
      const act = await p.evaluate(() => K24UI.roam.action(K24UI.D(), K24UI.st, 'b_fenedge', 'denmouth', new Date(), K24UI.has));
      check(act.screen === 'walk' && act.args.at === 'dg:d_reedden', tag + ' walk: the dungeon stop opens its walk map');
      await p.evaluate((a) => K24UI.go(a.screen, a.args), act); await sleep(400);
      check(await p.locator('.k24-walk [data-book]').count() === 1 && await p.locator('.kw-cv').count() === 1, tag + ' walk: canvas and Book button in the dungeon room');
      check(await p.locator('.kw-mini').count() === 1, tag + ' walk: the room mini-map');
      await shot('10-walk-dungeon');
      const s0 = await p.evaluate(() => K24UI.walkState());
      const foe = await p.evaluate(() => { const P = K24UI.walkPlace(K24UI.D(), K24UI.st, 'dg:d_reedden'); const f = P.map.things.find((t) => t.k === 'foe'); return { x: f.x, y: f.y, id: f.id }; });
      await tapTile(foe.x, foe.y); await sleep(200);
      for (let i = 0; i < 40 && (await cur()) === 'walk'; i++) await sleep(100);
      check(await cur() === 'fight5', tag + ' walk: tap the foe mark, walk there, must-fight (' + s0.x + ',' + s0.y + ' -> ' + foe.x + ',' + foe.y + ')');
      await p.evaluate((fk) => K24UI.go('walk', { at: 'dg:d_reedden', back: { screen: 'board', args: { board: 'b_fenedge', stop: 'denmouth' } }, won: fk, result: { over: 'win' } }), foe.id); await sleep(400);
      const fm = await p.evaluate((fk) => ({ f: !!K24UI.walkPlace(K24UI.D(), K24UI.st, 'dg:d_reedden').vs.fought[fk], dg: JSON.stringify((K24UI.st.dg || {}).d_reedden || null), cur: K24UI.curName }), foe.id);
      check(fm.f, tag + ' walk: the won fight is kept (fought mark) ' + (fm.f ? '' : fm.cur + ' ' + fm.dg));
      await tapTile(5, 1); await walkIdle(); await tapTile(5, 0); await sleep(200);
      for (let i = 0; i < 40 && (await p.evaluate(() => (K24UI.walkState() || {}).room)) === 'mouth'; i++) await sleep(100);
      check(await p.evaluate(() => (K24UI.walkState() || {}).room) === 'reeds', tag + ' walk: through the north door into the Reed Tunnel');
      await shot('11-walk-room2');
      await p.click('[data-padtoggle]'); await sleep(100);
      check(await p.evaluate(() => K24UI.set().pad === false) && await p.locator('.kw-ctr.off').count() === 1, tag + ' walk: pad off, choice saved');
      await p.click('[data-padtoggle]'); await sleep(100);
      check(await p.evaluate(() => K24UI.set().pad === true), tag + ' walk: pad back on');
      // a town: tap the inn door -> the inn tab; back -> the walk map
      await p.evaluate(() => K24UI.go('walk', { at: 'town:lowferry', fresh: true, back: { screen: 'board', args: { board: 'b_lowferry' } } })); await sleep(400);
      check(await p.locator('.k24-walk [data-book]').count() === 1, tag + ' walk: Book button in a town');
      await shot('12-walk-town');
      await p.locator('.kw-pad-down').dispatchEvent('pointerdown'); await sleep(450); await p.locator('.kw-pad-down').dispatchEvent('pointerup'); await walkIdle();
      check(await p.evaluate(() => K24UI.walkState().y) > 2, tag + ' walk: the pad walks');
      await tapTile(9, 6); for (let i = 0; i < 60 && (await cur()) === 'walk'; i++) await sleep(100);
      check(await cur() === 'town' && await p.locator('text=Rest the night').count() > 0, tag + ' walk: the inn door opens the inn (' + (await cur()) + ')');
      await p.click('text=Back outside'); await sleep(300);
      check(await cur() === 'walk', tag + ' walk: back outside to the town map');
      // the castle yard: a room door opens its room screen; that screen's Back comes back to the yard
      await p.evaluate(() => K24UI.go('walk', { at: 'castle', fresh: true, back: { screen: 'board', args: { board: 'b_ringmoot' } } })); await sleep(400);
      await shot('14-walk-castle');
      const door = await p.evaluate(() => { const t = K24UI.walkPlace(K24UI.D(), K24UI.st, 'castle').map.things.find((x) => x.door === 'room'); return t && { x: t.x + t.d, y: t.y + t.h - 1, room: t.room }; });
      check(!!door, tag + ' walk: the castle yard has a room door');
      if (door) {
        await p.evaluate((d) => K24UI.walkTap(d.x, d.y), door); for (let i = 0; i < 60 && (await cur()) === 'walk'; i++) await sleep(100);
        const inRoom = await cur();
        check(inRoom !== 'walk', tag + ' walk: the ' + door.room + ' door opens ' + inRoom);
        await p.click('.k24-back'); await sleep(300);
        check(await cur() === 'walk', tag + ' walk: Back from the room comes back to the castle yard (' + (await cur()) + ')');
      }
      // Continue after a reload comes back into the walk map, on the tile you stood on
      await p.evaluate(() => K24UI.go('walk', { at: 'town:lowferry', fresh: true, back: { screen: 'board', args: { board: 'b_lowferry' } } })); await sleep(300);
      await tapTile(6, 5); await walkIdle();
      const here = await p.evaluate(() => { const s = K24UI.walkState(); return s.x + ',' + s.y; });
      await p.reload({ waitUntil: 'load' }); await sleep(500);
      await p.click('text=Continue'); await sleep(500);
      const back1 = await p.evaluate(() => K24UI.curName + ' ' + (K24UI.walkState() ? K24UI.walkState().x + ',' + K24UI.walkState().y : ''));
      check(back1 === 'walk ' + here, tag + ' walk: Continue after a reload is back in the walk map at ' + here + ' (' + back1 + ')');
      await p.goto(BASE + 'play.html?night=1', { waitUntil: 'load' }); await sleep(400);
      await p.evaluate(() => { K24UI.st = K24UI.st || K24UI.fresh(K24UI.D()); K24UI.go('walk', { at: 'town:coppersteps', fresh: true, back: { screen: 'board', args: { board: 'b_coppersteps' } } }); }); await sleep(400);
      check(await p.evaluate(() => K24UI.walkPlace(K24UI.D(), K24UI.st, 'town:coppersteps', new Date(2027, 0, 1, 22)).vs.flags.night) && await p.locator('text=Night: lamps are lit.').count() === 1, tag + ' walk: night look after 20:00');
      await shot('13-walk-night');
      check(await sideways() <= 0, tag + ' walk: no sideways scroll');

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
          if (!window.__k24join && r.screen === 'board' && K.seatRows(D, d.st).some((x) => x.join)) window.__k24join = JSON.parse(JSON.stringify(d.st));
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
      // Seat Board says "Can join now" on the save the scripted REAL play had at the first board where a seat could join
      // (fix round 1, bug 6: not a built save)
      const js = await p.evaluate(() => { const K = K24UI; if (!window.__k24join) return null; K.st = window.__k24join; K.go('seatboard', {}); return K.st.ch; });
      check(!!js && ['ch1', 'ch2', 'ch3'].includes(js), tag + ' real play reaches a Can join now moment in ' + js);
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
      // fix round 1, bug 1: tap "Tap to skip" mid-playback, then End turn again: the battle must go on (no softlock)
      const turnOf = () => p.evaluate(() => (K24UI.st.army || {}).turn || 0);
      const t0 = await turnOf();
      for (let k = 0; k < 3; k++) {
        await p.click('button[data-act="end"]', { timeout: 3000 }).catch(() => {});
        await sleep(300);
        const sk = p.locator('button[data-act="skip"]:visible');
        if (await sk.count()) await sk.first().click({ timeout: 2000 }).catch(() => {});
        await sleep(400);
      }
      const t1 = await turnOf();
      check(t1 >= t0 + 2, tag + ' army: skip then End turn keeps playing (turn ' + t0 + ' -> ' + t1 + ')');
      check(await p.evaluate(() => !document.querySelector('button[data-act="skip"]') || document.querySelector('button[data-act="skip"]').hidden), tag + ' army: skip button hides after the playback');

      // fix round 1, bug 4: fast taps (350 ms) advance each cut-scene line
      await p.evaluate(() => { const K = K24UI; K.st = K.fresh(K.D()); K.go('cut', { scene: 'ch2_camp', then: { screen: 'board', args: { board: 'b_mistfen' } }, talk: true }); });
      await sleep(300);
      const lineNo = () => p.evaluate(() => { const s = document.querySelector('.k24c-talk small'); return s ? +s.textContent.split('/')[0] : -1; });
      const l0 = await lineNo();
      for (let k = 0; k < 4; k++) { await p.click('.k24c-talk', { timeout: 2000 }).catch(() => {}); await sleep(350); }
      const l1 = await lineNo();
      check(l0 >= 1 && (l1 === l0 + 4 || (await cur()) !== 'cut'), tag + ' cut: 4 fast taps move 4 lines (' + l0 + ' -> ' + l1 + ')');

      // fix round 1, bug 2: a lost fight wakes the party at the last rest, healed, and the next fight starts with HP
      await p.evaluate(() => { const K = K24UI, st = K.fresh(K.D()); st.flags.c1_start = true; K.st = st; K.slot = -1;
        st.at = { board: 'b_lowferry', stop: 'landing' }; K.flow.rested(st); st.at = { board: 'b_lowferry', stop: 'reeds' };
        Object.keys(st.heroes).forEach((h) => { st.heroes[h].hp = 0; });
        K.go('board', { board: 'b_lowferry', won: 'reeds', result: { over: 'lose' } }); });
      await sleep(400);
      const lost = await p.evaluate(() => ({ at: K24UI.st.at, hp: K24UI.st.heroes.aled.hp, max: RPG.k24HeroStats(K24UI.D(), K24UI.st, 'aled').hp, cur: K24UI.curName }));
      check(lost.cur === 'board' && lost.at.stop === 'landing' && lost.hp === lost.max, tag + ' lose: back at the last rest (' + lost.at.stop + '), HP ' + lost.hp + '/' + lost.max);

      // fix round 1, bug 3: the castle Inn's Party HP list shows the new HP after Rest (and the rest costs gold)
      await p.evaluate(() => { const K = K24UI; K.st.heroes.aled.hp = 3; K.st.gold = 100; K.go('rooms', { room: 'inn' }); });
      await sleep(300);
      await p.click('button:has-text("Rest")'); await sleep(300);
      const inn = await p.evaluate(() => ({ txt: [...document.querySelectorAll('.k24-hprow b')].map((b) => b.textContent).join(' '), max: RPG.k24HeroStats(K24UI.D(), K24UI.st, 'aled').hp, gold: K24UI.st.gold }));
      check(inn.txt.startsWith(inn.max + '/' + inn.max) && inn.gold < 100, tag + ' inn: Party HP shows ' + inn.txt + ' after Rest, gold 100 -> ' + inn.gold);

      check(!errors.length, tag + ' 0 page / console errors' + (errors.length ? ' :: ' + errors.slice(0, 4).join(' | ') : ''));
      await cx.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ' :: ' + [...outside].slice(0, 3).join(' ') : ''));
  } finally { await browser.close(); srv.kill(); }
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})();
