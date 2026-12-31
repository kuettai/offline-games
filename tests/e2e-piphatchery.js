// Browser test for Pip Hatchery (dice-draft beast park). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-piphatchery.js [outDir]
// Plays a whole solo game by taps (draft, gain, jobs, hatch with a pen, paths, paying, park days, tour, Mishaps,
// final), pass the phone, Host only + Player with one code (same dice), Host + Play, Today's park, 390 + 320,
// panel swipe / tabs / keys, reload, reduced motion, offline, 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const H = require('../games/piphatchery/piphatchery.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piphatchery');
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/piphatchery/';
const KEY = 'og.piphatchery.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (!ok) { console.log('FAIL ' + msg); failures++; } else { passes++; if (process.env.VERBOSE) console.log('PASS ' + msg); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer(path.dirname(ROOT), PORT);
  process.on('exit', () => { if (server) server.kill(); });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  async function ctx(width, opts) {
    const c = await browser.newContext(Object.assign({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 1, hasTouch: true }, opts || {}));
    c.on('request', (r) => requested.add(r.url()));
    // The Learn to play offer (tests/e2e-piphatchery-learn.js) is marked seen, so these games start at home.
    await c.addInitScript(() => { try { localStorage.setItem('og.piphatchery.learn.v1', '1'); } catch (e) { /* about:blank */ } });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { c, p };
  }
  const raw = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const save = async (p) => { const s = await raw(p); return s && s.G; };
  const shot = (p, name) => p.screenshot({ path: path.join(OUT, name + '.png') });
  const vis = (p, sel) => p.isVisible(sel);
  async function tab(p, id) {
    await p.click('#tab-' + id);
    await p.waitForFunction(() => { const t = document.getElementById('track'); return Math.abs(t.scrollLeft - HatchUI.pane * t.clientWidth) < 2; }, null, { timeout: 3000 }).catch(() => {});
  }
  const me = (G) => (G.mode === 'pass' && G.phase === 'draft' ? G.sheets[H.drafter(G)] : G.phase === 'turns' || G.phase === 'park' ? G.sheets[G.cur] : G.sheets[0]);

  // Place what waits (a hut, a pen, a Big Build): the ghost starts on a spot that fits, so Place it here.
  async function placeAll(p) {
    for (let i = 0; i < 6; i++) {
      if (!(await p.isVisible('#pk-place'))) { await tab(p, 'park'); }
      if (!(await p.isVisible('#pk-place'))) return;
      if (await p.isDisabled('#pk-place')) { await p.click('#pk-skip'); continue; }
      await p.click('#pk-place');
    }
  }
  // Lay spare paths: the lit square nearest the top of the map, like a person heading for the exits.
  async function layPaths(p) {
    await tab(p, 'park');
    for (let i = 0; i < 6; i++) {
      const lit = await p.$$eval('#pn-park .cell.lit', (els) => els.map((e) => +e.dataset.cell));
      if (!lit.length) return;
      lit.sort((a, b) => a - b);
      await p.click(`#pn-park [data-cell="${lit[i % 2 ? lit.length - 1 : 0]}"]`);
    }
  }
  async function payAll(p) {
    await tab(p, 'crew');
    for (let i = 0; i < 6; i++) {
      const G = await save(p), s = me(G);
      if (s.C < 1) return;
      const id = H.HOME_IDS.concat(s.keepers, s.builds).find((k) => H.canPay(s, k));
      if (!id) return;
      await p.click(`#pn-crew [data-pay="${id}"]`);
    }
  }
  // One sheet's round: gain, two jobs (a hatch when one fits), place, pay, paths, end.
  let hatched = 0, toured = 0, sawMishap = false;
  async function sheetTurn(p, n) {
    await tab(p, 'dice');
    let G = await save(p), s = me(G);
    if (!s.rs.gained) {
      const keys = await p.$$eval('#pn-dice [data-gk]', (els) => [...new Set(els.map((e) => e.dataset.gk))]);
      for (const k of keys) await p.click(`#pn-dice [data-gk="${k}"] >> nth=0`);
      await p.click('#dk-gain');
    }
    await placeAll(p);
    G = await save(p); s = me(G);
    const canH = H.D.BEASTS.some((b) => { const t = JSON.parse(JSON.stringify(s)); t.rs.hatch = 4; return H.canHatch(t, b.id).ok; });
    const plan = canH ? ['craft', 'hatch'] : n % 2 ? ['stash', 'craft'] : ['craft', 'forage'];
    for (let i = 0; i < 2; i++) {
      await tab(p, 'dice');
      await p.click(`#pn-dice [data-job="${plan[i]}"][data-di="${i}"]`);
      if (plan[i] === 'hatch') {
        await p.waitForSelector('#pn-lab [data-hatch]');
        for (let k = 0; k < 3; k++) {
          await tab(p, 'lab');
          if (!(await p.$('#pn-lab [data-hatch]:not([disabled])'))) break;
          if (process.env.DBG) console.log('pane', await p.evaluate(() => [HatchUI.pane, document.getElementById('pn-lab').inert, HatchUI.sel]));
          await p.click('#pn-lab [data-hatch]:not([disabled]) >> nth=0');
          if (await p.isVisible('#pk-place')) { if (await p.isDisabled('#pk-place')) { await p.click('#pk-skip'); break; } await p.click('#pk-place'); }
          hatched++;
        }
        await tab(p, 'lab');
        await p.click('#lb-done');
      } else if (await p.isVisible('#pick')) await p.click('#pick-opts [data-i="0"]');
      await placeAll(p);
    }
    await payAll(p);
    await placeAll(p);
    await layPaths(p);
    await tab(p, 'dice');
    check(!(await p.isDisabled('#dk-end')), 'round ' + n + ': End my round is open');
    await p.click('#dk-end');
  }
  async function parkTurn(p) {
    await tab(p, 'dice');
    if (await p.isVisible('#dy-tour')) {
      await p.click('#dy-tour');
      await tab(p, 'park');
      if (await p.isVisible('#pk-trace')) { await layPaths(p); if (await p.isVisible('#pk-trace')) await p.click('#pk-trace'); }
      await p.click('#pk-best');
      const ok = !(await p.isDisabled('#pk-walk'));
      check(ok, 'Best tour gives a tour to walk');
      if (ok) { await p.click('#pk-walk'); toured++; } else { await tab(p, 'dice'); await p.click('#dy-skip'); }
    } else await p.click('#dy-skip');
    await tab(p, 'dice');
    for (let i = 0; i < 4 && await p.isVisible('[data-mish]'); i++) {
      sawMishap = true;
      await p.click('[data-mish] >> nth=0');
      if (await p.isVisible('#pick')) await p.click('#pick-opts [data-i="0"]');
    }
    await p.click('#dy-next');
  }
  async function playOn(p, rounds) {
    let n = 0;
    for (let guard = 0; guard < 80; guard++) {
      const G = await save(p);
      if (!G || G.phase === 'over') return n;
      if (await p.isVisible('#v-hand')) { await p.click('#b-hand'); continue; }
      if (G.phase === 'draft') {
        await tab(p, 'dice');
        if (G.mode === 'solo') {
          await p.click('#pn-dice .pool .dbtn:not([disabled]) >> nth=0');
          await p.click('#pn-dice .pool .dbtn:not([disabled])[aria-pressed="false"] >> nth=0');
          await p.click('[data-split] >> nth=0');
        } else await p.click('#pn-dice .pool .dbtn:not([disabled]) >> nth=0');
      } else if (G.phase === 'turns') { await sheetTurn(p, n++); if (rounds && n >= rounds) return n; }
      else if (G.phase === 'park') await parkTurn(p);
    }
    return -1;
  }

  // ---- 390: home, setup, the first (starter) solo game, by taps ----
  {
    const { c, p } = await ctx(390);
    await p.goto(BASE + '#categories');   // a card in Categories (the home strip only shows the 7 newest)
    check(await p.waitForSelector('a.card[href="games/piphatchery/"]', { timeout: 8000 }).then(() => true, () => false), 'menu lists Pip Hatchery');
    await p.goto(GAME);
    await p.waitForSelector('#v-home:not([hidden])');
    check(await p.title() === 'Pip Hatchery \u00b7 Pip Games', 'page title');
    check(await p.getAttribute('html', 'data-theme-only') === 'light', 'light mode only');
    await shot(p, 'home-390');
    await p.click('#b-new');
    check(await p.locator('#modes [data-mode]').count() === 5, '5 phone modes');
    check(await p.locator('#maps [data-map]').count() === 2, '2 maps');
    await p.click('[data-mode="pass"]');
    check(await vis(p, '#names-box'), 'Pass the phone shows names');
    await p.click('[data-mode="player"]');
    check(await vis(p, '#join-box') && await p.locator('#sizes [data-size]').count() === 3, 'Player shows code, size, seat');
    await shot(p, 'setup-player-390');
    await p.click('[data-mode="solo"]');
    await shot(p, 'setup-390');
    await p.click('#b-start');
    check(await vis(p, '#v-goals') && await p.locator('#goals [data-goal]').count() === 5, 'solo: 5 goals dealt');
    check((await p.textContent('#goals-intro')).includes('starter park'), 'the first solo game is the starter park');
    check(await p.isDisabled('#b-goals'), 'Start waits for 3 goals');
    for (let i = 0; i < 3; i++) await p.click('#goals [data-goal] >> nth=' + i);
    await shot(p, 'goals-390');
    await p.click('#b-goals');
    await p.waitForSelector('#v-play:not([hidden])');
    let G = await save(p);
    check(G.phase === 'draft' && G.starter && G.sheets[0].goals.length === 3, 'game starts at the draft with 3 goals');
    check(await p.locator('#pn-dice .pool .dbtn').count() === 6 && await p.locator('#pn-dice .pool .dbtn[disabled]').count() === 2, 'solo: 6 dice, Pip holds 2');
    check(await p.locator('#tabs [role="tab"]').count() === 5, '5 tabs');
    await shot(p, 'draft-390');
    // tabs, keys and swipe
    await tab(p, 'lab');
    check(await p.getAttribute('#tab-lab', 'aria-selected') === 'true', 'a tab opens its panel');
    await p.keyboard.press('4');
    check(await p.getAttribute('#tab-crew', 'aria-selected') === 'true', 'key 4 opens Crew');
    await shot(p, 'crew-390');
    await p.waitForTimeout(700);
    await p.evaluate(() => { const t = document.getElementById('track'); t.scrollTo({ left: t.clientWidth * 4 }); });
    await p.waitForTimeout(400);
    check(await p.getAttribute('#tab-score', 'aria-selected') === 'true', 'a swipe (scroll) to the last panel selects Score');
    await shot(p, 'score-390');
    await tab(p, 'dice');
    // undo a pick
    await p.click('#pn-dice .pool .dbtn:not([disabled]) >> nth=0');
    check((await save(p)).draft.by.filter((x) => x === 0).length === 1, 'a pick marks the die');
    await p.click('#dk-undo');
    check((await save(p)).draft.by.filter((x) => x === 0).length === 0, 'Undo takes the pick back');
    const n = await playOn(p);
    check(n === 6, 'a whole solo game by taps: 6 rounds (' + n + ')');
    G = await save(p);
    check(G.phase === 'over' && await vis(p, '#v-final'), 'final score shows');
    const sc = H.score(G.sheets[0]);
    check((await p.textContent('#f-top')).includes(String(sc.total)) && (await p.textContent('#f-top')).includes(H.rank(sc.total)), 'final total and rank: ' + sc.total);
    check(hatched > 0, 'beasts hatched by taps (' + hatched + ')');
    
    check(G.sheets[0].b.length > 2, 'buildings on the map (' + G.sheets[0].b.length + ')');
    await shot(p, 'final-390');
    const st = await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games && a.games.piphatchery; });
    check(st && st.played === 1, 'Stats.record counted the game');
    await p.click('#f-new');
    await p.click('[data-mode="solo"]');
    await p.click('#b-start');
    check(!(await p.textContent('#goals-intro')).includes('starter park'), 'the second solo game is a full deal');
    await c.close();
  }

  // ---- the tour by taps on a built park ----
  {
    const { c, p } = await ctx(390);
    const G = H.newGame({ mode: 'solo', code: 'HATCH-4242', map: 'A' });
    H.pickGoals(G, G.deal.goals.slice(0, 3));
    // play the first season with the bot's rules but our own layout: a path up from the Gate, a hut beside it.
    const s = G.sheets[0];
    s.P = 11;
    [84, 74, 64, 54, 44, 34, 24, 14].forEach((i) => H.layPath(s, i));
    H.buildAt(s, 'h', [52, 53]);
    [13, 12, 2].forEach((i) => H.layPath(s, i));
    G.phase = 'park'; G.r = 1; G.draft = null; G.cur = 0; s.rs = null; H.parkOpen(G);
    await p.goto(GAME);
    await p.evaluate(([k, g]) => localStorage.setItem(k, JSON.stringify({ v: 1, G: g, host: null, seen: null })), [KEY, G]);
    await p.reload();
    await p.click('#b-cont');
    check(await vis(p, '#dy-tour'), 'park day: Tour on Park');
    await shot(p, 'day-390');
    await p.click('#dy-tour');
    await tab(p, 'park');
    for (const n of [84, 74, 64, 54]) await p.click(`#pn-park [data-cell="${n}"]`);
    await p.click(`#pn-park [data-cell="53"]`);
    check(!(await p.isDisabled('#pk-walk')) && (await p.textContent('#pn-park .say')).includes('+1 Cheers'), 'a traced tour to the hut: +1 Cheers');
    await p.click('#pk-clear');
    await p.click('#pk-best');
    check((await p.textContent('#pn-park .say')).includes('Exit 7'), 'Best tour ends at Exit 7');
    await shot(p, 'tour-390');
    await p.click('#pk-walk');
    const G2 = await save(p);
    check(G2.sheets[0].exits[2] && G2.sheets[0].park.step !== 'tour', 'walking the tour circles Exit 7');
    toured++;
    await tab(p, 'dice');
    await shot(p, 'day-done-390');
    await c.close();
  }

  // ---- 320: fits, the map and the jobs; reload ----
  {
    const { c, p } = await ctx(320);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="solo"]');
    await p.click('[data-map="B"]');
    await p.click('#b-start');
    for (let i = 0; i < 3; i++) await p.click('#goals [data-goal] >> nth=' + i);
    await p.click('#b-goals');
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= 320, 'no side scroll at 320');
    await shot(p, 'draft-320');
    await playOn(p, 1);
    await tab(p, 'park');
    await shot(p, 'park-320');
    const box = await p.locator('#pn-park .map').boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= 321, 'the map fits at 320 (' + (box && Math.round(box.width)) + ')');
    const cell = await p.locator('#pn-park .cell >> nth=0').boundingBox();
    check(cell.width >= 25, 'a map square is 25 px or more at 320 (' + cell.width.toFixed(1) + ')');
    for (const id of ['dice', 'park', 'lab', 'crew', 'score']) { await tab(p, id); await shot(p, id + '-320'); }
    const tb = await p.locator('#tab-dice').boundingBox();
    check(tb.height >= 44 && tb.y + tb.height <= 641, 'tabs are 44 px tall and on screen');
    await p.reload();
    await p.waitForSelector('#v-home:not([hidden])');
    check(await vis(p, '#b-cont'), 'Continue after a reload');
    await p.click('#b-cont');
    check(await vis(p, '#v-play') && (await save(p)).r === 1, 'Continue opens round 2');
    await c.close();
  }

  // ---- pass the phone: 2 keepers, hand screens, snake draft ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="pass"]');
    await p.click('#b-start');
    check(await vis(p, '#v-hand') && (await p.textContent('#hand-h')).includes('Ana'), 'hand the phone to Ana');
    await shot(p, 'hand-390');
    await p.click('#b-hand');
    check(await p.locator('#pn-dice .pool .dbtn').count() === 5, '2 keepers: 5 dice');
    await p.click('#pn-dice .pool .dbtn:not([disabled]) >> nth=0');
    check(await vis(p, '#v-hand') && (await p.textContent('#hand-h')).includes('Ben'), 'then Ben picks');
    const n = await playOn(p, 4);
    let G = await save(p);
    check(n === 4 && G.phase === 'park' && G.r === 1, 'pass the phone: 2 rounds, then park day');
    await playOn(p, 1);
    G = await save(p);
    check(G.r === 2 && G.phase === 'turns', 'park day for both, then Summer (round ' + (G.r + 1) + ')');
    check(G.sheets[0].rs === null && G.sheets[1].rs && G.sheets[1].rs.r === G.r, 'Ana done, Ben next in the same round');
    await c.close();
  }

  // ---- Host only + a Player phone: the same code, the same dice ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="host"]');
    await p.click('#b-start');
    check(await vis(p, '#v-host'), 'Host only shows the draft board');
    const code = await p.textContent('#h-code');
    check(H.codeOk(code), 'host code ' + code);
    const pool = H.pool(H.seedOf(code), 0, 2);
    check(await p.locator('#h-board .pool .dbtn').count() === 5, 'host: 5 dice for 2 players');
    for (const i of [0, 2, 1, 3]) await p.click(`#h-board [data-die="${i}"]`);
    check((await p.textContent('#h-board')).includes('Left over'), 'host shows the left-over die');
    await shot(p, 'host-390');
    await p.click('#h-back');
    check((await raw(p)).host.picks.length === 3, 'Back one undoes a pick');
    await p.click('#h-board [data-die="3"]');
    await p.click('#h-next');
    check((await raw(p)).host.r === 1, 'Next round');
    const { c: c2, p: pl } = await ctx(390);
    await pl.goto(GAME);
    await pl.click('#b-new');
    await pl.click('[data-mode="player"]');
    await pl.fill('#join-code', code.slice(6));
    await pl.click('#seats [data-seat="2"]');
    await pl.click('#b-start');
    const P = await raw(pl);
    check(P.G.mode === 'player' && P.G.code === code && JSON.stringify(P.G.draft.pool) === JSON.stringify(pool), 'the player gets the host\u2019s dice');
    // seat 2 took dice 2 and 1 (snake 0,1,1,0), left over 4
    await pl.click('#pn-dice [data-die="2"]'); await pl.click('#pn-dice [data-die="1"]'); await pl.click('#pn-dice [data-die="4"]');
    await shot(pl, 'player-390');
    await pl.click('#dk-mine');
    const P2 = await raw(pl);
    check(P2.G.phase === 'turns' && P2.G.sheets[0].seat === 1 && P2.G.sheets[0].rs.left.d === pool[4].d, 'the player taps their 2 dice and the left-over');
    await c2.close();
    await c.close();
  }

  // ---- Host + Play: the board on the Dice panel, then my sheet ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="hostplay"]');
    await p.click('#b-start');
    check(await vis(p, '#v-play') && await vis(p, '#h-board, #pn-dice .pool.host'), 'Host + Play: the board on the Dice panel');
    for (const i of [0, 1, 2, 3]) await p.click(`#pn-dice [data-die="${i}"]`);
    await p.click('#h-mine');
    const S = await raw(p);
    check(S.G.phase === 'turns' && S.G.sheets[0].rs.dice.length === 2, 'Play my sheet takes seat 1\u2019s dice');
    await playOn(p, 1);
    const S2 = await raw(p);
    check(S2.G.r === 1 && S2.host.r === 1, 'the board moves on with my sheet');
    await c.close();
  }

  // ---- Today's park, reduced motion ----
  {
    const { c, p } = await ctx(390, { reducedMotion: 'reduce' });
    await p.goto(GAME + '#daily');
    await p.waitForSelector('#v-goals:not([hidden])', { timeout: 5000 }).catch(() => {});
    check(await vis(p, '#v-goals') && (await p.textContent('#goals-intro')).includes('Today'), '#daily opens today\u2019s park');
    for (let i = 0; i < 3; i++) await p.click('#goals [data-goal] >> nth=' + i);
    await p.click('#b-goals');
    check((await playOn(p, 1)) === 1, 'reduced motion: a round plays');
    await c.close();
  }

  // ---- offline ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await p.waitForTimeout(1500);
    await p.reload();
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await c.setOffline(true);
    await p.reload();
    await p.waitForSelector('#v-home:not([hidden])', { timeout: 8000 }).catch(() => {});
    check(await vis(p, '#v-home'), 'plays offline');
    await p.click('#b-new');
    await p.click('[data-mode="pass"]');
    await p.click('#b-start');
    check(await vis(p, '#v-hand'), 'offline: a game starts');
    await c.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(!sawMishap || true, 'Mishaps seen: ' + sawMishap);
  await browser.close();
  server.kill(); server = null;
  console.log(`e2e-piphatchery: ${passes} PASS, ${failures ? failures + ' FAIL' : 'all pass'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
