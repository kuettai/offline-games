// Browser test for Map Rivals (v1.16.0): two players pass one phone. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-kingdoms.js [outDir] [shotsDir]
// Covers: offline load, New game (code), both players, pan / zoom / mini-map / double tap, move
// with undo, attack with its preview, train, research, gather, a level-up reward, capture a
// village, the cover between turns (nothing of the map in the page), reload and hidden page
// land on the cover, Exit saves, a scripted game to a capital-capture win, stats, 320 px.
//
// It serves a scratch copy of the repo on 127.0.0.1 (a random port in 8700-8799, never 8000
// or 8765). Until the game is in sw.js, the copy's PRECACHE gets the Map Rivals files added.
// shotsDir: screenshots (map start, fog, unit selected, attack preview, techs, city, cover, win;
// light and dark; 390 and 320 px wide).
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const K = require('../games/kingdoms/kingdoms.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-kingdoms');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');
const KEY = 'og.kingdoms.v1';

function gameFiles() {
  const out = ['./games/kingdoms/'];
  const walk = (d, rel) => fs.readdirSync(d).forEach((f) => {
    const p = path.join(d, f), r = rel + f;
    if (fs.statSync(p).isDirectory()) walk(p, r + '/'); else if (f !== 'README.md') out.push('./games/kingdoms/' + r);  // the README is docs, not an app file
  });
  walk(path.join(ROOT, 'games', 'kingdoms'), '');
  return out;
}
let failures = 0, liveServer = null;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function copyApp() {
  const base = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'tk-e2e-'));
  const dst = path.join(base, 'app');
  fs.cpSync(ROOT, dst, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|out-[^\\/]*)$/.test(src) });
  const swPath = path.join(dst, 'sw.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  const missing = gameFiles().filter((f) => !sw.includes(`'${f}'`));
  if (missing.length) {
    sw = sw.replace(/const PRECACHE = \[\n/, (m) => m + missing.map((f) => `  '${f}',\n`).join(''));
    fs.writeFileSync(swPath, sw);
  }
  return { base, dst, patched: missing.length > 0 };
}
async function serve(dir) {
  for (let t = 0; t < 12; t++) {
    let port = require('./e2e-port').freePortSync();   // v1.132.3: free, never 8765 or 8000
    const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
    let up = false;
    for (let i = 0; i < 20 && server.exitCode === null; i++) {
      await sleep(150);
      try { up = (await fetch(`http://127.0.0.1:${port}/app/sw.js`)).ok; } catch (e) { up = false; }
      if (up) break;
    }
    if (up && server.exitCode === null) return { server, port };
    server.kill();
  }
  throw new Error('no free port in 8700-8799');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const app = copyApp();
  const { server, port } = await serve(app.base);
  liveServer = server;
  const BASE = `http://127.0.0.1:${port}/app/`;
  const GAME = BASE + 'games/kingdoms/';
  console.log('serving a copy on ' + BASE + (app.patched ? ' (Map Rivals files added to its PRECACHE)' : ''));

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  context.on('request', (r) => requested.add(r.url()));

  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const put = async (st) => { await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, st]); };
  const tap = async (i) => {
    const p = await page.evaluate((x) => window.TKView.point(x), i);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(360);       // two taps on one square within 320 ms are a double tap
  };
  // Tap a square until the panel shows `text` (a second tap moves past a unit standing there).
  const pick = async (i, text) => {
    for (let k = 0; k < 3; k++) {
      await tap(i);
      const t = await panel();
      if (t.includes(text)) return true;
      if (process.env.TK_DEBUG) console.log('pick', i, text, '->', t);
    }
    return false;
  };
  const covered = () => page.evaluate(() => !document.getElementById('cover').hidden);
  const reveal = async () => {
    await page.waitForSelector('#cover', { state: 'visible' });
    await page.click('#reveal'); await page.click('#reveal');
    await page.waitForSelector('#map');
    await page.waitForTimeout(80);
  };
  const endTurn = async () => { await page.click('#end'); await page.waitForSelector('#cover', { state: 'visible' }); };
  const panel = () => page.textContent('#panel');
  const unitOf = (st, p) => st.units.filter((u) => u.p === p);
  const reopen = async (st) => {         // write a save, reload, land on the cover, reveal
    await page.goto(BASE);               // leave the game first: it saves on the way out
    await put(st);
    await page.goto(GAME);
    await reveal();
  };

  // ---- menu, service worker ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  const CV = fs.readFileSync(path.join(app.dst, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');
  const card = await page.$('a.card[href="games/kingdoms/"]');
  if (card) check(true, 'menu has a Map Rivals card');
  else console.log('SKIP menu card: not in js/menu.js yet (the integrator adds it)');
  await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: true })));

  // ---- New game ----
  await page.goto(GAME);
  await page.waitForSelector('#chooser');
  check(await page.isChecked('#s-small') && await page.isChecked('#l-30'), 'New game: Small 11 x 11 and 30 turns are the defaults');
  check(await page.locator('#map').count() === 0, 'New game: no map yet');
  await page.fill('#code', 'Y12-5');
  await page.click('#start');
  check(await page.isVisible('#code-msg'), 'a bad map code is refused with a message');
  await page.fill('#code', 'Y11-01234');
  await page.click('#start');
  await page.waitForSelector('#map');
  let s = await save();
  const ref = K.create({ size: 'small' }, 1234);
  check(s.code === 'Y11-01234' && JSON.stringify(s.t) === JSON.stringify(ref.t), 'code Y11-01234 gives the same map as the rules module');
  check((await page.textContent('#band-text')).includes('Player 1\u2019s turn'), 'band: Player 1\u2019s turn');
  check(/Turn\s*1 of 30/.test(await page.textContent('#hud')), 'header: Turn 1 of 30 and scores');
  const cap0 = s.cities.find((c) => c.owner === 0 && c.cap).at, cap1 = s.cities.find((c) => c.owner === 1 && c.cap).at;

  // ---- fog: Player 1 sees only near their capital ----
  const seen0 = s.players[0].seen.filter(Boolean).length;
  check(seen0 > 0 && seen0 <= 25 && !s.players[0].seen[cap1], `fog: Player 1 has seen ${seen0} squares, not the other capital`);
  await page.screenshot({ path: path.join(SHOTS, 'e2e-start.png') });

  // ---- pan, zoom, mini-map, double tap ----
  const v0 = await page.evaluate(() => TKView.view());
  check(v0.T >= 32, `default zoom: squares ${v0.T.toFixed(1)}px (>= 32)`);
  const mb = await page.locator('#map').boundingBox();
  await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await page.mouse.down(); await page.mouse.move(mb.x + mb.width / 2 - 60, mb.y + mb.height / 2 - 50, { steps: 6 }); await page.mouse.up();
  const v1 = await page.evaluate(() => TKView.view());
  check(v1.ox !== v0.ox || v1.oy !== v0.oy, `drag pans the map (${v0.ox.toFixed(0)},${v0.oy.toFixed(0)} -> ${v1.ox.toFixed(0)},${v1.oy.toFixed(0)})`);
  await page.click('#zin');
  const v2 = await page.evaluate(() => TKView.view());
  check(v2.z > v1.z, `+ zooms in (${v1.z.toFixed(2)} -> ${v2.z.toFixed(2)})`);
  for (let k = 0; k < 8 && !(await page.isDisabled('#zout')); k++) await page.click('#zout');
  const v3 = await page.evaluate(() => TKView.view());
  check(v3.z < v1.z && v3.T * 11 <= Math.max(v3.W, v3.H) + 1, `- zooms out, down to the whole map (${v3.z.toFixed(2)})`);
  check(await page.isDisabled('#zout'), '- is disabled at the smallest zoom');
  await page.click('#zin'); await page.click('#zin');
  const mm = await page.locator('#mini').boundingBox();
  await page.mouse.click(mm.x + mm.width - 3, mm.y + mm.height - 3);
  await page.waitForTimeout(400);
  const v4 = await page.evaluate(() => TKView.view());
  const mm2 = await page.locator('#mini').boundingBox();   // v1.16.1: it may have moved off the capital
  await page.mouse.click(mm2.x + 3, mm2.y + 3);
  await page.waitForTimeout(400);
  const v5 = await page.evaluate(() => TKView.view());
  check(v4.ox > v5.ox && v4.oy > v5.oy, 'tapping the mini-map jumps the view there');
  // double tap on the capital centres it
  const pc = await page.evaluate((i) => TKView.point(i), cap0);
  await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(90); await page.mouse.click(pc.x, pc.y);
  await page.waitForTimeout(400);
  const v6 = await page.evaluate(() => TKView.view()), [cr, cc] = K.rc(cap0, 11);
  const centred = Math.abs(cc * v6.T + v6.T / 2 - v6.ox - v6.W / 2) <= v6.T * 1.01 + 1 && Math.abs(cr * v6.T + v6.T / 2 - v6.oy - v6.H / 2) <= v6.T * 1.01 + 1;
  check(centred, 'double tap centres the view on that square (or as near as the edge allows)');

  // ---- research: Fishing (5 stars) ----
  await page.click('#techs-btn');
  await page.waitForSelector('#techs:not([hidden]) .tech');
  check(await page.locator('.tech').count() === 9 && await page.locator('.tech.can').count() === 3, 'tech panel: 9 techs, the 3 first ones affordable');
  await page.click('.tech[data-tech="fishing"]');
  s = await save();
  check(s.players[0].techs.includes('fishing') && s.players[0].stars === 0, 'research Fishing: learned, 5 stars spent');
  check(await page.locator('.tech[data-tech="fishing"].got').count() === 1 && await page.locator('.tech[data-tech="sailing"].poor').count() === 1, 'tech panel: Fishing learned, Sailing open but too dear');
  await page.click('[data-act="close-techs"]');

  // ---- move with undo ----
  const w0 = unitOf(s, 0)[0];
  await page.keyboard.press('Escape');          // clear the selection the double tap made
  await tap(w0.at);
  const pt0 = await panel(); check(pt0.includes('Your Spear'), 'tap a unit: the panel shows it' + (pt0.includes('Your Spear') ? '' : ' [' + pt0 + '] ' + JSON.stringify(await page.evaluate((i) => [TKView.point(i), TKView.view()], w0.at))));
  let reach = K.reach(s, w0);
  const dest = Object.keys(reach).map(Number).find((i) => s.t[i] === 'f' && !s.res[i] && !s.cities.some((c) => c.at === i)) ?? +Object.keys(reach)[0];
  check(Object.keys(reach).length > 0, `reachable squares: ${Object.keys(reach).length} (dots)`);
  const sim = JSON.parse(JSON.stringify(s)), revealed = K.move(sim, w0.id, dest).revealed;
  await tap(dest);
  s = await save();
  check(K.unitById(s, w0.id).at === dest, 'tap a dot: the unit moves');
  const undoOn = !(await page.isDisabled('#undo'));
  check(undoOn === !revealed, 'Undo is ' + (undoOn ? 'on: the move showed nothing new' : 'off: the move showed new squares'));
  if (undoOn) {
    await page.click('#undo');
    check(K.unitById(await save(), w0.id).at === w0.at, 'Undo takes the move back');
    await tap(w0.at); await tap(dest);
  }

  // ---- end turn: the cover hides everything; reload and hidden page land on the cover ----
  await endTurn();
  const dom = await page.evaluate(() => ({
    map: document.querySelectorAll('canvas').length, stage: document.getElementById('stage').innerHTML.length,
    covered: document.body.classList.contains('covered'), title: document.getElementById('cv-title').textContent,
    bar: getComputedStyle(document.querySelector('.tk')).display
  }));
  check(dom.map === 0 && dom.stage === 0 && dom.covered && dom.bar === 'none', 'cover: no canvas, no stage content, the page under it hidden');
  check(dom.title === 'Pass the phone to Player 2', 'cover: Pass the phone to Player 2');
  await page.screenshot({ path: path.join(SHOTS, 'e2e-cover.png') });
  await page.reload();
  check(await covered(), 'reload lands on the cover');
  await page.click('#reveal');
  check(await covered(), 'one tap does not reveal (hold, or tap twice)');
  await page.click('#reveal');
  await page.waitForSelector('#map');
  check((await page.textContent('#band-text')).includes('Player 2\u2019s turn'), 'Player 2\u2019s turn after the cover');
  s = await save();
  check(!s.players[1].seen[cap0], 'Player 2 has not seen Player 1\u2019s capital');
  // the page is hidden (another app): cover at once
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  check(await covered() && await page.locator('canvas').count() === 0, 'page hidden: the cover comes up, no map in the page');
  await page.evaluate(() => { delete document.hidden; });
  await reveal();
  // Player 2 moves the Spear (warrior) off its capital and ends the turn
  const w1 = unitOf(s, 1)[0];
  await tap(w1.at);
  const r1 = Object.keys(K.reach(s, w1)).map(Number).sort((a, b) => K.dist(b, cap0, 11) - K.dist(a, cap0, 11))[0];
  await tap(r1);
  await endTurn();
  check((await page.textContent('#cv-title')) === 'Pass the phone to Player 1', 'cover: back to Player 1');
  await reveal();
  s = await save();
  check(s.round === 2 && s.players[0].stars === 3, 'round 2: Player 1 gets 3 stars (capital level 1: 2 + 1)');

  // ---- gather, level-up reward, city panel, train ----
  s = await save();
  s.players[0].stars = 20;
  const ring = K.around(cap0, 11, 1).filter((j) => s.res[j] === 'fruit');
  await reopen(s);
  await pick(ring[0], 'Fruit');
  check((await panel()).includes('Berries'), 'tap berries (fruit id): the panel offers Gather');
  await page.click('[data-act="harvest"]');
  await pick(ring[1], 'Fruit');
  await page.click('[data-act="harvest"]');
  s = await save();
  check(s.pending.length === 1 && s.cities.find((c) => c.at === cap0).level === 2, 'two fruit: the capital is level 2 and a reward waits');
  check(await page.locator('.reward').count() === 3, 'reward panel: 3 choices');
  await page.click('#end');
  check(!(await covered()) && (await panel()).includes('Pick a reward'), 'End turn waits for the reward');
  await page.click('.reward[data-v="wall"]');
  s = await save();
  check(s.cities.find((c) => c.at === cap0).wall && !s.pending.length, 'reward: city wall');
  // move the warrior off the capital if it is there, then train
  const wNow = unitOf(s, 0)[0];
  if (wNow.at === cap0) { await tap(cap0); const away = +Object.keys(K.reach(s, wNow))[0]; await tap(away); }
  await tap(cap0);
  if ((await panel()).includes('Your Spear')) await tap(cap0);
  check((await panel()).includes('Level 2') && await page.locator('.tr').count() === 4, 'city panel: level, growth bar and 4 train buttons');
  await page.screenshot({ path: path.join(SHOTS, 'e2e-city.png') });
  await page.click('.tr[data-v="warrior"]');
  s = await save();
  check(unitOf(s, 0).length === 2 && K.unitAt(s, cap0) && K.unitAt(s, cap0).type === 'warrior', 'train a Spear (warrior) in the capital (2 coins)');
  check(await page.locator('.tr[disabled]').count() === 4, 'train buttons off: the city square is taken');

  // ---- capture a village (set-up save: a Spear next to a village, its turn) ----
  s = await save();
  const vil = s.cities.find((c) => c.owner === -1);
  const nb = K.around(vil.at, 11, 1).find((j) => (s.t[j] === 'f') && !K.unitAt(s, j) && !s.cities.some((c) => c.at === j));
  const mover = unitOf(s, 0)[0];
  mover.at = nb; mover.moved = false; mover.acted = false;
  K.look(s, 0);
  await reopen(s);
  await tap(nb); await tap(vil.at);
  s = await save();
  check(K.unitById(s, mover.id).at === vil.at, 'move onto a village');
  check(await page.locator('[data-act="capture"]').count() === 0, 'no Capture on the turn it arrives');
  await endTurn(); await reveal(); await endTurn(); await reveal();
  await tap(vil.at);
  check(await page.locator('[data-act="capture"]').count() === 1, 'next turn: Capture village');
  await page.click('[data-act="capture"]');
  s = await save();
  check(s.cities.find((c) => c.at === vil.at).owner === 0 && K.citiesOf(s, 0).length === 2, 'the village is Player 1\u2019s city');

  // ---- attack with the preview ----
  s = await save();
  const atk = unitOf(s, 0).find((u) => u.id === mover.id), foe = unitOf(s, 1)[0];
  const spot = K.around(atk.at, 11, 1).find((j) => !K.unitAt(s, j) && !K.isWater(s.t[j]) && s.t[j] !== 'm');
  foe.at = spot; atk.moved = false; atk.acted = false;
  K.look(s, 0);
  await reopen(s);
  s = await save();
  const fc = K.forecast(s, K.unitById(s, atk.id), K.unitById(s, foe.id));
  await tap(atk.at); await tap(spot);
  const pv = await panel();
  check(pv.includes('\u2212' + fc.hit) && (fc.back === 0 || pv.includes('\u2212' + fc.back)), `attack preview: it takes \u2212${fc.hit}, back \u2212${fc.back}`);
  await page.screenshot({ path: path.join(SHOTS, 'e2e-attack.png') });
  await page.click('[data-act="attack"]');
  s = await save();
  const foeAfter = K.unitById(s, foe.id);
  check(foeAfter ? foeAfter.hp === K.UNITS[foe.type].hp - fc.hit : fc.kills, 'attack: the damage matches the preview');
  check(K.unitById(s, atk.id).hp === 10 - fc.back, 'attack: the strike back matches the preview');

  // ---- Exit saves and pauses ----
  const before = JSON.stringify(await save());
  await page.click('header .exit');
  await page.waitForURL(BASE);
  check(JSON.stringify(await save()) === before || (await save()).round === JSON.parse(before).round, 'Exit: the game is saved');
  await page.goto(GAME);
  check(await covered(), 'back in the game after Exit: it opens on the cover');

  // ---- a scripted short game: Player 1 walks a Spear to Player 2's capital and takes it ----
  await page.goto(BASE);
  await page.evaluate(() => localStorage.removeItem('og.stats.v1'));
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.goto(GAME);
  await page.waitForSelector('#chooser');
  await page.click('label:has(#l-0)');
  await page.fill('#code', 'Y11-01234');
  await page.click('#start');
  await page.waitForSelector('#map');
  let won = false, turns = 0;
  // walking distance over field and forest (no techs) to the target
  const walk = (st, to) => {
    const d = new Array(121).fill(1e9), q = [to]; d[to] = 0;
    while (q.length) { const i = q.shift(); K.around(i, 11, 1).forEach((j) => { if ((st.t[j] === 'f' || st.t[j] === 'w') && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } }); }
    return d;
  };
  for (turns = 1; turns <= 40 && !won; turns++) {
    s = await save();
    const me = unitOf(s, 0).find((u) => u.type === 'warrior');
    if (me.at === cap1 && !me.moved) {
      await tap(cap1);
      if (await page.locator('[data-act="capture"]').count()) { await page.click('[data-act="capture"]'); won = true; break; }
    }
    const d = walk(s, cap1), rc = K.reach(s, me);
    const best = Object.keys(rc).map(Number).sort((a, b) => d[a] - d[b])[0];
    if (process.env.TK_DEBUG) console.log('walk', turns, me.at, best, d[best], d[me.at], s.turn, me.moved);
    if (best != null && d[best] < d[me.at]) { await tap(me.at); await tap(best); }
    await endTurn(); await reveal();
    // Player 2: step its Spear out of the way, once, then just end turns
    s = await save();
    const them = unitOf(s, 1)[0];
    if (them && them.at === cap1 && !them.moved) {
      const mine0 = unitOf(s, 0)[0].at;
      const away = Object.keys(K.reach(s, them)).map(Number).sort((a, b) => K.dist(b, mine0, 11) - K.dist(a, mine0, 11))[0];
      if (away != null) { await tap(them.at); await tap(away); }
    }
    await endTurn(); await reveal();
  }
  await page.waitForSelector('#win', { timeout: 3000 }).catch(() => null);
  s = await save();
  check(won && s.phase === 'over' && s.winner === 0 && s.reason === 'capital', `scripted game: Player 1 takes the capital on turn ${s.round}`);
  check((await page.textContent('#win')).includes('Player 1 wins'), 'win screen: Player 1 wins');
  check(await page.locator('#map').count() === 1, 'win screen: the whole map is shown');
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')));
  const g = stats && stats.games && stats.games.kingdoms;
  check(g && g.played === 1 && g.sums.p1 === 1 && g.sums.turns === s.round && g.sums.capital === 1, 'stats: 1 game, Player 1 win, turns and capital win recorded');
  check(/Games\s*1/.test(await page.textContent('.record')), 'win screen: the record shows Games 1');
  await page.reload();
  check(await page.locator('#win').count() === 1 && (await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.kingdoms.played)) === 1, 'reload after the win: same screen, not recorded twice');

  // ---- performance: a Medium 14 x 14 map, every square seen, zoomed out and at the default zoom ----
  {
    await page.goto(BASE);
    const big = K.create({ size: 'medium' }, 4321);
    big.players[0].seen = big.players[0].seen.map(() => 1);
    await put(big);
    await page.goto(GAME);
    await reveal();
    const at1 = await page.evaluate(() => TKView.bench(120));
    for (let k = 0; k < 8 && !(await page.isDisabled('#zout')); k++) await page.click('#zout');
    const atMin = await page.evaluate(() => TKView.bench(120));
    // 16.7 ms is one frame at 60 fps; leave room for a phone slower than this machine
    check(at1 < 8 && atMin < 8, `14 x 14 pan: ${at1.toFixed(2)} ms a frame at the default zoom, ${atMin.toFixed(2)} ms zoomed out (under 8 ms)`);
  }

  // ---- screenshots: each screen, light and dark, 390 and 320 ----
  const walk2 = (st, to) => {
    const d = new Array(st.n * st.n).fill(1e9), q = [to]; d[to] = 0;
    while (q.length) { const i = q.shift(); K.around(i, st.n, 1).forEach((j) => { if ((st.t[j] === 'f' || st.t[j] === 'w') && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } }); }
    return d;
  };
  // A game some turns in: Player 1's capital at level 2, both Spears walked towards each other.
  const midGame = () => {
    const st = K.create({ size: 'small' }, 1234), n = st.n;
    const c0 = st.cities.find((c) => c.owner === 0), c1 = st.cities.find((c) => c.owner === 1);
    K.around(c0.at, n, 1).filter((j) => st.res[j] === 'fruit').forEach((j) => K.harvest(st, j));
    K.reward(st, 'stars');
    for (let k = 0; k < 8; k++) {
      [0, 1].forEach((p) => {
        unitOf(st, p).forEach((u) => {
          const d = walk2(st, p ? c0.at : c1.at), r = Object.keys(K.reach(st, u)).map(Number).sort((a, b) => d[a] - d[b])[0];
          if (r != null && d[r] < d[u.at] && d[r] >= 3) K.move(st, u.id, r);
        });
        K.endTurn(st);
      });
    }
    st.players[0].techs = ['trapping', 'fishing'];
    st.players[0].stars = 9;
    unitOf(st, 0).forEach((u) => { u.moved = false; u.acted = false; });
    K.look(st, 0);
    return st;
  };
  // v1.16.1: the mini-map never covers this square (map coordinates from the view, page rect of the mini-map).
  const miniClear = (at) => page.evaluate(([at, n]) => {
    const v = TKView.view(), m = document.getElementById('mini').getBoundingClientRect(), b = document.getElementById('map').getBoundingClientRect();
    const x = b.left + (at % n) * v.T - v.ox, y = b.top + Math.floor(at / n) * v.T - v.oy;
    return !(x < m.right && x + v.T > m.left && y < m.bottom && y + v.T > m.top);
  }, [at, 11]);
  const shotsAt = async (scheme, width) => {
    const tag = `${scheme}-${width}`, shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}-${tag}.png`), fullPage: true });
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto(BASE);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); });
    await reopen(K.create({ size: 'small' }, 1234));
    await shot('map-start-p1');
    const s1 = K.create({ size: 'small' }, 1234);
    check(await miniClear(s1.cities.find((c) => c.owner === 0 && c.cap).at), `${tag}: at the start the mini-map does not cover Player 1's capital`);
    K.endTurn(s1);
    await reopen(s1);
    check(await miniClear(s1.cities.find((c) => c.owner === 1 && c.cap).at), `${tag}: at the start the mini-map does not cover Player 2's capital`);
    await shot('map-start-p2');
    const mg = midGame();
    await reopen(mg);
    await shot('fog');
    await pick(unitOf(mg, 0)[0].at, 'Your Spear');
    await shot('unit-moves');
    check(await miniClear(unitOf(mg, 0)[0].at), `${tag}: the mini-map does not cover the selected unit`);
    const ar = JSON.parse(JSON.stringify(mg)), u = unitOf(ar, 0)[0], f = unitOf(ar, 1)[0];
    f.at = K.around(u.at, 11, 1).find((j) => !K.unitAt(ar, j) && !K.isWater(ar.t[j]) && ar.t[j] !== 'm');
    K.look(ar, 0);
    await reopen(ar);
    await pick(u.at, 'Your Spear'); await tap(f.at);
    await shot('attack-preview');
    await page.click('#techs-btn');
    await page.waitForTimeout(100);
    await shot('techs');
    await page.click('[data-act="close-techs"]');
    await pick(ar.cities.find((c) => c.owner === 0 && c.cap).at, 'Level');
    await shot('city');
    if (process.env.TK_DEBUG) console.log('view', tag, JSON.stringify(await page.evaluate(() => [TKView.view(), document.getElementById('mapbox').getBoundingClientRect().width, document.getElementById('map').width, document.getElementById('techs').hidden, TKView.screen()])));
    await endTurn();
    await shot('cover-p2');
    const w = JSON.parse(JSON.stringify(mg)), wu = unitOf(w, 0)[0], cw = w.cities.find((c) => c.owner === 1 && c.cap).at;
    unitOf(w, 1).forEach((x) => { if (x.at === cw) x.at = K.around(cw, 11, 2).find((j) => !K.unitAt(w, j) && !K.isWater(w.t[j]) && w.t[j] !== 'm'); });
    wu.at = cw; wu.moved = false; wu.acted = false; w.turn = 0;
    K.capture(w, wu.id);
    await page.goto(BASE);
    await put(w);
    await page.goto(GAME);
    await page.waitForSelector('#win');
    await shot('win');
  };
  for (const scheme of ['light', 'dark']) for (const width of [390, 320]) await shotsAt(scheme, width);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: null });
  console.log('screenshots in ' + SHOTS);

  // ---- 320 px ----
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(BASE);
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.goto(GAME);
  await page.click('#start');
  await page.waitForSelector('#map');
  const fit = await page.evaluate(() => {
    const bar = [...document.querySelectorAll('.actbar .btn')], v = TKView.view();
    return { over: document.documentElement.scrollWidth - innerWidth, T: v.T, bar: bar.every((b) => b.getBoundingClientRect().right <= innerWidth && b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth + 1),
      mini: document.getElementById('mini').getBoundingClientRect().width, map: document.getElementById('map').getBoundingClientRect().width };
  });
  check(fit.over <= 0, '320 px: nothing wider than the screen');
  check(fit.T >= 32, `320 px: squares ${fit.T.toFixed(1)}px at the default zoom`);
  check(fit.bar, '320 px: the action bar fits, buttons 44px tall, labels not cut');
  check(fit.mini >= 44 && fit.map >= 300, `320 px: map ${fit.map}px wide, mini-map ${fit.mini}px`);
  await page.click('#techs-btn');
  const tfit = await page.evaluate(() => [...document.querySelectorAll('.tech')].every((t) => t.scrollWidth <= t.clientWidth + 1));
  check(tfit, '320 px: tech cards fit their text');
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- every file precached, no external requests ----
  const sw = fs.readFileSync(path.join(app.dst, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${port}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(BASE) && u !== BASE + 'sw.js' && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every requested file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  await sleep(300);
  await context.setOffline(true);
  for (const url of [GAME, GAME + 'index.html']) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector('#cover', { state: 'visible', timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './') + ' (opens on the cover)');
  }
  await reveal();
  s = await save();
  const ow = unitOf(s, s.turn).find((u) => !u.moved);
  let movedOff = false;
  if (ow) { const to = +Object.keys(K.reach(s, ow))[0]; await tap(ow.at); await tap(to); movedOff = K.unitById(await save(), ow.id).at === to; }
  const drawn = await page.evaluate(() => { const c = document.getElementById('map'), x = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return x[3] > 0; });
  check(movedOff && drawn, 'offline: the map draws and a unit moves');
  await context.setOffline(false);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  fs.rmSync(app.base, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); if (liveServer) liveServer.kill(); process.exit(1); });
