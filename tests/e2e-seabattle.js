// Browser test for Sea Battle (v1.11.0; v1.12.0 mode chooser, weapon draw, turn rules): two players
// pass one phone. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-seabattle.js [outDir] [shotsDir] [weaponsShotsDir]
// Covers the New game screen (Special picked for a first game), Classic and Special weapons
// (all 10 weapons with preview + confirm, the loadout at setup, enemy counts, a lost weapon),
// Salvo, Pity, the cover, save/resume, stats, 320 px and offline.
//
// It serves a scratch copy of the repo on 127.0.0.1 (a random port in 8700-8799,
// never 8000 or 8765, retried when taken). Until the game is in sw.js, the copy's
// PRECACHE gets the Sea Battle files added (the integrator's lines), so the offline
// checks run on this branch too; once they are in sw.js nothing is changed.
// shotsDir: where the screenshots go (setup, cover, battle for each player, the end;
// light and dark; 390 and 320 px wide).
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const SB = require('../games/seabattle/seabattle.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-seabattle');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');
const FILES = ['./games/seabattle/', './games/seabattle/index.html', './games/seabattle/seabattle.css',
  './games/seabattle/seabattle.js', './games/seabattle/seabattle-ui.js', './games/seabattle/seabattle-ui-setup.js',
  './games/seabattle/seabattle-ui-battle.js', './games/seabattle/seabattle-ui-turn.js', './games/seabattle/seabattle-ui-end.js', './games/seabattle/sketch.js', './js/vendor/rough.min.js'];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A copy of the app to serve: everything but .git and test output.
function copyApp() {
  const base = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'sb-e2e-'));
  const dst = path.join(base, 'app');
  fs.cpSync(ROOT, dst, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|out-[^\\/]*)$/.test(src) });
  const swPath = path.join(dst, 'sw.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  const missing = FILES.filter((f) => !sw.includes(`'${f}'`));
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
  const BASE = `http://127.0.0.1:${port}/app/`;
  const GAME = BASE + 'games/seabattle/';
  console.log('serving a copy on ' + BASE + (app.patched ? ' (Sea Battle files added to its PRECACHE)' : ''));

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.seabattle || null; });
  const band = () => page.textContent('#band-text');
  const covered = () => page.isVisible('#cover');
  const cellCount = () => page.evaluate(() => document.querySelectorAll('.cell, .grid, .sea, .arm, .tracker, .scan-n, .pick-n').length);
  const reveal = async () => { await page.click('#reveal'); await page.click('#reveal'); await page.waitForSelector('#cover', { state: 'hidden' }); await sleep(320); };
  const coverClean = async (what) => {
    const ok = await covered() && await cellCount() === 0 && !(await page.isVisible('#sb')) &&
      (await page.evaluate(() => document.getElementById('stage').children.length)) === 0;
    check(ok, what + ': cover is up and no board square, grid or sea is in the page');
  };
  const tapCell = (i) => page.click(`.sea-target .cell[data-i="${i}"]`);
  // The New game screen: pick options by their input ids (m-, f-, t-, d-, o-touch), then Place ships.
  // v1.15.0: Defenses are on by default in Special mode; the checks from before them turn them
  // off (random defenses would stop weapons at random). Pass 'df-on' to keep them on.
  const choose = async (ids) => {
    await page.waitForSelector('#chooser');
    for (const id of ids || []) if (id !== 'df-on') await page.click(`label:has(#${id})`);
    if (await page.isVisible('#defset') && !(ids || []).includes('df-on') && await page.isChecked('#d-on')) await page.click('label:has(#d-off)');
    if ((ids || []).includes('df-on') && await page.isChecked('#d-off')) await page.click('label:has(#d-on)');
    await page.click('#start');
    await page.waitForSelector('.sea-own .cell');
  };
  // Give both players a fixed weapon draw (load 'a' or 'b' for every ship) and come back on the cover.
  const forceLoad = async (k) => {
    const g = await save();
    g.load = [0, 1].map(() => Object.fromEntries(SB.shipsOf(SB.config(g.cfg)).map((d) => [d.id, SB.POOL[d.id][k === 'b' ? 1 : 0]])));
    await page.goto(BASE);
    await page.evaluate((x) => localStorage.setItem('og.seabattle.v1', JSON.stringify(x)), g);
    await page.goto(GAME);
    await page.waitForSelector('#cover', { state: 'visible' });
    await reveal();
  };
  const fireAt = async (i) => {
    await tapCell(i);
    await tapCell(i);    // tap twice = fire
  };

  // ---- menu, service worker ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  const CV = fs.readFileSync(path.join(app.dst, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');
  const card = await page.$('a.card[href="games/seabattle/"]');
  if (card) check(true, 'menu has a Sea Battle card');
  else console.log('SKIP menu card: not in js/menu.js yet (the integrator adds it)');

  // ---- New game screen, then setup, Player 1 ----
  await page.goto(GAME);
  await page.waitForSelector('#chooser');
  check(await page.isChecked('#m-special') && !(await page.isChecked('#m-classic')) && await page.locator('.cell, .grid').count() === 0,
    'a first game opens on the New game screen with Special weapons picked, no board');
  check(await page.isChecked('#f-classic') && await page.isChecked('#t-normal') && await page.isChecked('#d-same') && !(await page.isChecked('#o-touch')),
    'defaults: 10 x 10, Turn rule Normal, Weapon draw Same for both, Ships may touch off');
  check(await page.locator('.chooser .opt').count() === 13 && (await page.textContent('#chooser')).includes('Lose a ship, and your next turn has 2 shots'),
    'every option has a one-line explanation (fleet, touch, 4 turn rules, 2 draws, 2 ship styles, Defenses on / off)');
  check(await page.isChecked('#s-sketch') && await page.getAttribute('html', 'data-ships') === 'sketch', 'Ship style: Sketch by default');
  await page.click('label:has(#m-classic)');
  check(await page.isHidden('#drawset'), 'Classic hides the Weapon draw');
  await choose([]);
  check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.settings')))).mode === 'classic', 'the choice is remembered for the next game');
  check((await band()).includes('Player 1, place your ships') && await page.getAttribute('#band', 'class') === 'band p0' &&
    await page.locator('#band .mk.p0 circle').count() === 1, 'setup: band says "Player 1, place your ships" with the circle marker');
  const bandBg = await page.$eval('#band', (e) => getComputedStyle(e).borderBottomColor);
  check(await page.isDisabled('#ready'), 'Ready is off until every ship is placed');
  check(await page.getAttribute('.shipbtn[data-id="carrier"]', 'aria-pressed') === 'true', 'the Carrier is picked first');
  await page.click('.sea-own .cell[data-i="0"]');
  let s = await save();
  check(s.draft.length === 1 && s.draft[0].id === 'carrier' && s.draft[0].r === 0 && s.draft[0].c === 0 && !s.draft[0].v,
    'tap A1: the Carrier goes across from A1 (saved as a draft)');
  check(await page.getAttribute('.shipbtn[data-id="battleship"]', 'aria-pressed') === 'true', 'then the Battleship is picked');
  await page.click('.sea-own .cell[data-i="10"]');
  check((await page.textContent('#msg')).includes('may not touch') && (await save()).draft.length === 1, 'a ship next to another is refused: "Ships may not touch"');
  await page.click('.sea-own .cell[data-i="8"]');
  check((await page.textContent('#msg')).includes('Off the sea'), 'a ship off the edge is refused');
  await page.click('#rotate');
  await page.click('.sea-own .cell[data-i="29"]');
  s = await save();
  check(s.draft[1] && s.draft[1].id === 'battleship' && s.draft[1].v && s.draft[1].r === 2 && s.draft[1].c === 9, 'Rotate, then tap J3: the Battleship goes down');
  // Pick the Carrier up and drag it down two rows.
  const box = await page.$eval('.sea-own .grid', (g) => { const r = g.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width / 10 }; });
  const at = (i) => ({ x: box.x + (i % 10 + 0.5) * box.w, y: box.y + (Math.floor(i / 10) + 0.5) * box.w });
  await page.mouse.move(at(1).x, at(1).y);
  await page.mouse.down();
  await page.mouse.move(at(31).x, at(31).y, { steps: 6 });
  check(await page.locator('.sea-own .cell.ghost').count() === 5, 'dragging a ship shows where it would go');
  await page.mouse.up();
  s = await save();
  check(s.draft[0].id === 'carrier' && s.draft[0].r === 3 && s.draft[0].c === 0, 'drag the Carrier by its 2nd square to B4: it moves to A4');
  await page.click('#clear');
  check((await save()).draft.length === 0 && await page.locator('.sea-own .cell.ship').count() === 0, 'Clear empties the sea');
  await page.click('#random');
  s = await save();
  check(SB.validFleet(s.draft, SB.config()) && await page.locator('.sea-own .cell.ship').count() === 17 && !(await page.isDisabled('#ready')),
    'Random places a legal fleet (17 squares) and turns Ready on');
  await page.screenshot({ path: path.join(OUT, 'setup-p1.png') });
  await page.click('#ready');

  // ---- cover for Player 2 ----
  await page.waitForSelector('#cover', { state: 'visible' });
  check((await page.textContent('#cv-title')) === 'Pass the phone to Player 2' && await page.getAttribute('#cover', 'class') === 'cover p1' &&
    await page.locator('#cover .mk.p1 path').count() === 1 && (await page.textContent('#reveal')).includes("I'm Player 2, show my board"),
    'cover: "Pass the phone to Player 2", P2 colour and triangle, "I\'m Player 2, show my board"');
  await coverClean('after Player 1 is ready');
  await page.click('#reveal');
  check(await covered() && (await page.textContent('#cv-hint')).includes('Tap again'), 'one tap does not reveal (asks for a second tap)');
  await page.waitForTimeout(2700);
  check((await page.textContent('#cv-hint')).includes('hold'), 'the armed tap times out after 2.5 s');
  // Hold to reveal.
  const rb = await page.$eval('#reveal', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(rb.x, rb.y); await page.mouse.down(); await page.waitForTimeout(250); await page.mouse.up();
  check(await covered(), 'a short press does not reveal');
  await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  await page.waitForSelector('#cover', { state: 'hidden' });
  check((await band()).includes('Player 2, place your ships') && await page.getAttribute('#band', 'class') === 'band p1' &&
    await page.locator('.sea-own .cell.ship').count() === 0, 'hold reveals Player 2\'s own empty sea, band in P2 colours');
  check(await page.locator('#change').count() === 0 && (await page.textContent('.rules-line')).includes('10 × 10. Classic. Normal'), 'Player 2 sees the rules but cannot change them');
  await page.click('#random');
  await page.click('#ready');
  await page.waitForSelector('#cover', { state: 'visible' });
  check((await page.textContent('#cv-title')) === 'Pass the phone to Player 1', 'then the cover for Player 1');
  await coverClean('after Player 2 is ready');

  // ---- battle ----
  await reveal();
  s = await save();
  const f1 = s.fleets[0], f2 = s.fleets[1];
  check(s.phase === 'battle' && s.turn === 0 && (await band()).includes('Player 1\u2019s turn'), 'battle starts: "Player 1\'s turn"');
  check(await page.locator('.sea-target .cell.ship').count() === 0 && await page.locator('.own .cell.ship').count() === 17,
    'Player 1 sees none of Player 2\'s ships, and all 17 squares of their own fleet small');
  const cellPx = await page.$eval('.sea-target .cell', (e) => e.getBoundingClientRect().width);
  check(cellPx >= 28, `target squares are ${cellPx.toFixed(1)}px at 390`);
  const ship2 = f2.flatMap((x) => SB.cells(x, 10));
  const water1 = [...Array(100).keys()].filter((i) => !SB.shipAt(f1, i, 10));
  await tapCell(ship2[0]);
  check(await page.locator('.sea-target .cell.aim').count() === 1 && !(await page.isDisabled('#fire')) &&
    (await page.textContent('#fire')).includes('Fire at'), 'one tap aims (Fire is on), nothing fired yet');
  check((await save()).shots[0].length === 0, 'aiming is not a shot');
  await page.click('#fire');
  s = await save();
  check(s.shots[0].length === 1 && (await page.textContent('#msg')).includes('Hit') &&
    await page.locator(`.sea-target .cell.hit[data-i="${ship2[0]}"] svg.x`).count() === 1, 'Fire: "Hit", a red square with a cross');
  check(await page.isVisible('#pass') && s.turn === 1, 'the turn passed; "Hide and pass" shows');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  check(true, 'the cover comes up by itself after the result');
  await coverClean('between turns');
  check((await page.textContent('#cv-text')).includes('Player 1 fired at'), 'the cover says where Player 1 fired');
  await reveal();
  check((await band()).includes('Player 2\u2019s turn') && await page.getAttribute('#band', 'class') === 'band p1' &&
    (await page.textContent('#msg')).includes('Player 1 fired at ' + SB.name(ship2[0], 10)), 'Player 2\'s turn: told where Player 1 fired');
  check(await page.locator('.own .cell.hit').count() === 1 && await page.locator('.sea-target .cell.hit, .sea-target .cell.miss').count() === 0,
    'Player 2 sees the hit on their own fleet, and a blank target');
  await fireAt(water1[0]);
  check((await page.textContent('#msg')).includes('Miss') && await page.locator(`.sea-target .cell.miss[data-i="${water1[0]}"]`).count() === 1,
    'tap twice fires: "Miss", a dot');
  await page.click('#pass');
  await coverClean('after "Hide and pass"');

  // ---- reload during battle lands on the cover ----
  await page.reload();
  await page.waitForSelector('#cover', { state: 'visible' });
  check((await page.textContent('#cv-title')) === 'Paused' && (await page.textContent('#reveal')).includes('Player 1'), 'reload during battle: a cover for Player 1');
  await coverClean('after reload');
  await reveal();
  check((await band()).includes('Player 1\u2019s turn') && await page.locator('.sea-target .cell.hit').count() === 1, 'reveal: back to Player 1\'s turn with the shot kept');

  // ---- pause and hidden page ----
  await page.keyboard.press('p');
  await page.waitForSelector('#cover', { state: 'visible' });
  await coverClean('P pauses');
  await page.keyboard.press('Escape');
  check(await covered(), 'Esc does not lift the cover');
  await reveal();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  await coverClean('page hidden (app switch)');
  await reveal();

  // ---- play it out: Player 1 hits every ship square, Player 2 misses ----
  let shot = 1, wv = 1, mid = false;
  while (shot < ship2.length) {
    await fireAt(ship2[shot]);
    shot++;
    if (shot === ship2.length) break;
    if (shot === 9 && !mid) { await page.screenshot({ path: path.join(OUT, 'battle-p1.png') }); }
    await page.click('#pass');
    await reveal();
    await fireAt(water1[wv++]);
    if (shot === 9 && !mid) { mid = true; await page.screenshot({ path: path.join(OUT, 'battle-p2.png') }); }
    await page.click('#pass');
    await reveal();
    if (shot === 5) {
      check(await page.locator('.sea-target .cell.sunk').count() === 5 && await page.locator('#tracker li.down').count() === 1,
        'the Carrier sunk: outlined on the target, struck in the ship list');
    }
  }
  check((await page.textContent('#msg')).includes('fleet'), 'the last shot: "The whole fleet is down"');
  await page.waitForSelector('#win', { timeout: 4000 });
  check((await page.textContent('#win h2')) === 'Player 1 wins' && await page.locator('#win .mk.p0').count() === 1 && await page.getAttribute('#band', 'class') === 'band p0',
    'win banner: "Player 1 wins" with the circle, in P1 colours');
  check(await page.isHidden('#both'), 'boards stay hidden until "Reveal both boards"');
  await page.click('#show-both');
  check(await page.locator('#both .sea').count() === 2 && await page.locator('#both .cell.ship').count() === 34 &&
    await page.locator('#both .both-sea.p1 .cell.sunk').count() === 17, 'both boards: both fleets, Player 2\'s all sunk');
  check(await page.locator('#both .both-sea.p0 .skp:not(.sunk)').count() === 5 && await page.locator('#both .both-sea.p1 .skp.sunk .sk-strike').count() === 5,
    'both boards: 10 ship sketches; Player 2\'s 5 struck through as sunk');
  await page.screenshot({ path: path.join(OUT, 'win.png'), fullPage: true });
  let g = await stats();
  check(g && g.played === 1 && g.sums.p1 === 1 && (g.sums.p2 || 0) === 0 && g.sums.winShots === 17 && g.sums.sinkWins === 1 &&
    g.best.classic.score === 100, 'stats: 1 game, Player 1 wins 1, 17 shots to win, best accuracy 100%');
  check((await page.textContent('.record')).includes('Average shots to win17'), 'the end shows average shots to win');
  await page.reload();
  await page.waitForSelector('#win');
  check((await stats()).played === 1, 'a reload after the end records nothing more');

  // ---- New game, small fleet, resign ----
  await page.click('#new');
  check(await page.isChecked('#m-classic'), 'New game: the New game screen again, with the last choice (Classic)');
  await choose(['f-small', 't-again']);
  check(await page.locator('.sea-own .cell').count() === 64 && (await save()).cfg.fleet === 'small' &&
    await page.locator('.shipbtn').count() === 4, 'Small fleet gives an 8 x 8 sea and 4 ships');
  check((await save()).cfg.rule === 'again' && (await save()).cfg.again === true, 'Turn rule: Hit = shoot again');
  await page.click('#random'); await page.click('#ready'); await reveal();
  await page.click('#random'); await page.click('#ready'); await reveal();
  s = await save();
  const sm2 = s.fleets[1].flatMap((x) => SB.cells(x, 8));
  await fireAt(sm2[0]);
  check((await page.textContent('#msg')).includes('Shoot again') && !(await covered()) && (await save()).turn === 0, 'hit = shoot again: the same player fires again, no cover');
  await page.click('#resign');
  await page.waitForSelector('#win');
  check((await page.textContent('#win h2')) === 'Player 2 wins' && (await page.textContent('#win p')).includes('Player 1 resigned'), 'Resign (confirmed): Player 2 wins');
  g = await stats();
  check(g.played === 2 && g.sums.p2 === 1 && g.sums.resigns === 1 && g.sums.winShots === 17, 'stats: a resign counts for Player 2, not in shots to win');
  await page.click('#new');
  await choose([]);
  await page.click('#random');
  await page.click('#new');   // confirm accepted
  await page.waitForSelector('#chooser');
  check((await save()).draft.length === 0, 'New game asks first, then starts over');
  await page.evaluate(() => localStorage.setItem('og.seabattle.settings', JSON.stringify({ fleet: 'classic' })));

  // ---- Special weapons: setup, each weapon once with preview + confirm ----
  const sorted = (a) => a.slice().sort((x, y) => x - y).join();
  const nextTurn = async () => { await page.click('#pass'); await reveal(); };
  await page.goto(BASE);   // leave the game first: its pagehide saves, so clear the save from the menu
  await page.evaluate(() => localStorage.removeItem('og.seabattle.v1'));
  await page.goto(GAME);
  await choose(['m-special']);
  s = await save();
  const lo1 = await page.$$eval('#loadout li', (l) => l.map((x) => x.dataset.ship + ':' + x.dataset.w));
  check(s.cfg.mode === 'special' && lo1.join() === SB.shipsOf(SB.config()).map((d) => d.id + ':' + s.load[0][d.id]).join() &&
    (await page.textContent('#loadout')).includes('the same for both players'),
    'setup shows this game\'s weapons, one per ship, as drawn: ' + lo1.join(' '));
  check(await page.locator('#loadout li .ic').count() === 5 && /×[12]/.test(await page.textContent('#loadout li')), 'each with its icon, name and uses');
  await page.click('#random'); await page.click('#ready'); await reveal();
  const lo2 = await page.$$eval('#loadout li', (l) => l.map((x) => x.dataset.ship + ':' + x.dataset.w));
  check(lo2.join() === lo1.join() && (await page.textContent('.rules-line')).includes('Special weapons'), 'Player 2 sees "Special weapons" and the same weapons (Same for both)');
  await page.click('#random'); await page.click('#ready'); await reveal();
  await forceLoad('a');
  s = await save();
  const W1 = s.fleets[0], W2 = s.fleets[1];
  const water1w = [...Array(100).keys()].filter((i) => !SB.shipAt(W1, i, 10));
  let wv2 = 0;
  const p2Waste = async () => { await fireAt(water1w[wv2++]); await nextTurn(); };
  const arms = await page.$$eval('.arm', (b) => b.map((x) => x.dataset.w + ' ' + x.querySelector('.ac').textContent + (x.getAttribute('aria-pressed') === 'true' ? ' (on)' : '')));
  check(arms.join(', ') === 'shot Any (on), air ×1, cross ×1, twin ×1, radar ×2, torpedo ×1', 'weapon picker, in fleet order: ' + arms.join(', '));
  check(await page.$eval('.dock-arms', (d) => !!d.querySelector('.arms') && !!d.querySelector('#fire')), 'the weapons sit in one framed dock with Fire');
  check((await page.getAttribute('.arm[data-w="radar"]', 'aria-label')) === 'Radar, 2 left, on your Submarine', 'weapon buttons have names for screen readers');
  const foeArms = await page.$$eval('.tracker .tw', (t) => t.map((x) => x.textContent));
  check(foeArms.join() === '×1,×1,×1,×2,×1', 'the enemy\'s weapons next to their ships (Carrier to Destroyer): ' + foeArms.join(' '));

  // Radar at E5.
  await page.click('.arm[data-w="radar"]');
  await tapCell(44);
  check(await page.locator('.sea-target .cell.pv').count() === 9 && (await page.textContent('#fire')).includes('Scan at E5') &&
    (await save()).scans[0].length === 0, 'Radar: one tap previews its 9 squares, button "Scan at E5", nothing done yet');
  await page.click('#fire');
  s = await save();
  const wantN = SB.area(SB.config(), 'radar', 44).filter((i) => SB.shipAt(W2, i, 10)).length;
  check(s.scans[0].length === 1 && s.scans[0][0].n === wantN && s.shots[0].length === 0 &&
    (await page.textContent('.sea-target .cell[data-i="44"] .scan-n')) === String(wantN), `Radar result: ${wantN} on E5, no square fired at`);
  check((await page.textContent('#msg')).includes('Radar at E5'), 'the message gives the Radar result');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  await coverClean('after the Radar');
  check((await page.textContent('#cv-text')).includes('Player 1 used the Radar'), 'the cover says a Radar was used');
  await reveal();
  check((await page.textContent('#msg')).includes('Player 1 used the Radar around E5'), 'Player 2 is told the Radar was used, not its count');
  check((await page.textContent('.tracker li:nth-child(4) .tw')) === '×1', 'Player 2 sees Player 1\'s Radar: ×1 left');
  check(await page.locator('.sea-target .scan-n').count() === 0, 'Player 2 does not see Player 1\'s scan');
  await p2Waste();
  check(await page.locator('.sea-target .cell[data-i="44"] .scan-n').count() === 1, 'the scan number stays on Player 1\'s target');

  // Cross bomb at F6, confirmed by a second tap.
  await page.click('.arm[data-w="cross"]');
  await tapCell(55);
  check(await page.locator('.sea-target .cell.pv').count() === 5 && (await page.textContent('#fire')).includes('Bomb at F6'), 'Cross bomb: preview of 5 squares, "Bomb at F6"');
  await tapCell(55);
  s = await save();
  check(sorted(s.shots[0]) === '45,54,55,56,65' && s.used[0].cross === 1, 'Cross bomb: the second tap fires at the 5 squares together');
  await nextTurn();
  await p2Waste();

  // Torpedo along row 8, from the right.
  await page.click('.arm[data-w="torpedo"]');
  check(await page.isVisible('#dir') && (await page.textContent('#dir')).includes('From left'), 'Torpedo: the side button shows "From left"');
  await tapCell(72);
  const pvL = await page.locator('.sea-target .cell.pv').count();
  await page.click('#dir');
  check(pvL === 10 && (await page.textContent('#dir')).includes('From right') && (await page.textContent('#msg')).includes('from the right') &&
    await page.locator('.sea-target .cell.aim').count() === 1, 'Torpedo: the row previews (10 squares); the side button flips it to From right, still aimed');
  const sim = SB.restore(await save());
  const rr = SB.turn(sim, [{ w: 'torpedo', at: 72, dir: 'right' }]);
  check((await page.textContent('#fire')).includes('Torpedo row 8'), 'the button reads "Torpedo row 8"');
  await page.click('#fire');
  s = await save();
  check(sorted(s.shots[0]) === sorted(sim.shots[0]) && s.used[0].torpedo === 1,
    `Torpedo: ${rr.acts[0].cells.length} squares from the right, ${rr.acts[0].hits ? 'stops at the first ship' : 'no ship in the row'}, as the rules say`);
  await nextTurn();
  await p2Waste();

  // Air strike at H4, turned down with R.
  await page.click('.arm[data-w="air"]');
  await tapCell(37);
  await page.keyboard.press('r');
  const airPv = await page.$$eval('.sea-target .cell.pv', (c) => c.map((x) => +x.dataset.i).sort((a, b) => a - b).join());
  check(airPv === '27,37,47' && (await page.textContent('#dir')).includes('Down'), 'Air strike: R turns it down; preview H3, H4, H5');
  await page.click('#fire');
  s = await save();
  check([27, 37, 47].every((i) => s.shots[0].includes(i)) && s.used[0].air === 1, 'Air strike fires at the 3 squares');
  await nextTurn();
  await p2Waste();

  // Twin shot: two squares, then fire.
  await page.click('.arm[data-w="twin"]');
  await tapCell(90);
  check(await page.isDisabled('#fire') && (await page.textContent('#fire')).includes('Pick a 2nd square') && (await page.textContent('#msg')).includes('Tap a second square'),
    'Twin shot: the first square asks for a second; Fire waits');
  await tapCell(99);
  check(await page.locator('.sea-target .cell.aim').count() === 2 && (await page.textContent('#fire')).includes('Fire at A10, J10'), 'Twin shot: both squares aimed, "Fire at A10, J10"');
  const twinBefore = (await save()).shots[0].length;
  await page.click('#fire');
  s = await save();
  check(s.shots[0].length === twinBefore + 2 && s.shots[0].includes(90) && s.shots[0].includes(99) && s.used[0].twin === 1, 'Twin shot fires at both squares as one action');
  await nextTurn();
  await p2Waste();
  const after = await page.$$eval('.arm', (b) => b.map((x) => x.dataset.w + ' ' + x.querySelector('.ac').textContent + (x.disabled ? ' off' : '')));
  check(after.join(', ') === 'shot Any, air ×0 off, cross ×0 off, twin ×0 off, radar ×1, torpedo ×0 off', 'used weapons are spent: ' + after.join(', '));

  // A weapon is lost with its ship: Player 2 sinks Player 1's Submarine (set in the save), reload.
  s = await save();
  const subCells = SB.cells(W1.find((x) => x.id === 'submarine'), 10);
  s.shots[1] = [...new Set(s.shots[1].concat(subCells))];
  await page.goto(BASE);
  await page.evaluate((g) => localStorage.setItem('og.seabattle.v1', JSON.stringify(g)), s);
  await page.goto(GAME);
  await page.waitForSelector('#cover', { state: 'visible' });
  await reveal();
  check((await page.textContent('.arm[data-w="radar"] .ac')) === 'Lost' && await page.isDisabled('.arm[data-w="radar"]'),
    'the Submarine sunk: Player 1\'s Radar shows "Lost" and cannot be picked');

  // ---- the other weapon of each ship: Scout plane, Big gun, X bomb, Sonar, Depth charge ----
  await page.click('#new');
  await choose([]);
  await page.click('#random'); await page.click('#ready'); await reveal();
  await page.click('#random'); await page.click('#ready'); await reveal();
  await forceLoad('b');
  s = await save();
  const B1 = s.fleets[0], B2 = s.fleets[1];
  const waterB = [...Array(100).keys()].filter((i) => !SB.shipAt(B1, i, 10));
  let wb = 0;
  const p2WasteB = async () => { await fireAt(waterB[wb++]); await nextTurn(); };
  const armsB = await page.$$eval('.arm', (b) => b.map((x) => x.dataset.w + ' ' + x.querySelector('.ac').textContent));
  check(armsB.join(', ') === 'shot Any, scout ×1, gun ×1, xbomb ×1, sonar ×2, depth ×1', 'the B draw: ' + armsB.join(', '));
  const hidden = (cells, shots) => cells.filter((i) => SB.shipAt(B2, i, 10) && !shots.includes(i)).length;

  // Scout plane: row 4, turned to column E with the side button.
  await page.click('.arm[data-w="scout"]');
  await tapCell(34);
  const scRow = await page.locator('.sea-target .cell.pv.pv-scan').count();
  await page.click('#dir');
  const scCol = await page.$$eval('.sea-target .cell.pv', (c) => c.map((x) => +x.dataset.i).join());
  check(scRow === 10 && scCol === '4,14,24,34,44,54,64,74,84,94' && (await page.textContent('#dir')).includes('Column') &&
    (await page.textContent('#fire')).includes('Scout column E'), 'Scout plane: previews row 4 (10 squares), the button turns it to column E, "Scout column E"');
  await page.click('#fire');
  s = await save();
  const scWant = hidden(SB.area(SB.config(), 'scout', 34, 'down'), []) ? 1 : 0;
  check(s.scans[0].length === 1 && s.scans[0][0].w === 'scout' && s.scans[0][0].n === scWant && s.shots[0].length === 0 &&
    await page.locator('.sea-target .cell[data-i="34"] .s-scout').count() === 1 && (await page.textContent('#msg')).includes(scWant ? 'yes' : 'no'),
    `Scout result: ${scWant ? 'yes' : 'no'}, shown on E4 and in words; nothing fired at`);
  check((await page.textContent('#scanlog')).includes('Scout column E: ' + (scWant ? 'yes' : 'no')), 'the scan list under the sea names it');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  await coverClean('after the Scout plane');
  await reveal();
  check((await page.textContent('#msg')).includes('Player 1 sent the Scout plane over column E.') && await page.locator('.sea-target .scan-n').count() === 0,
    'Player 2 is told where the Scout flew, not what it saw');
  await p2WasteB();

  // Big gun at F6: 2 x 2.
  await page.click('.arm[data-w="gun"]');
  await tapCell(55);
  const gunPv = await page.$$eval('.sea-target .cell.pv', (c) => c.map((x) => +x.dataset.i).join());
  check(gunPv === '55,56,65,66' && (await page.textContent('#fire')).includes('Fire gun at F6'), 'Big gun: previews F6, G6, F7, G7; "Fire gun at F6"');
  await tapCell(55);
  s = await save();
  check(sorted(s.shots[0]) === '55,56,65,66' && s.used[0].gun === 1, 'Big gun: the second tap fires at the 4 squares');
  await nextTurn(); await p2WasteB();

  // X bomb at D4.
  await page.click('.arm[data-w="xbomb"]');
  await tapCell(33);
  const xPv = await page.$$eval('.sea-target .cell.pv', (c) => c.map((x) => +x.dataset.i).join());
  check(xPv === '22,24,33,42,44' && (await page.textContent('#fire')).includes('Bomb at D4'), 'X bomb: previews the X of 5 around D4');
  await page.click('#fire');
  s = await save();
  check(['22', '24', '33', '42', '44'].every((i) => s.shots[0].includes(+i)) && s.used[0].xbomb === 1, 'X bomb fires at the 5 squares');
  await nextTurn(); await p2WasteB();

  // Sonar on column H.
  await page.click('.arm[data-w="sonar"]');
  await tapCell(7);
  check(await page.locator('.sea-target .cell.pv.pv-scan').count() === 10 && (await page.textContent('#fire')).includes('Sonar column H'), 'Sonar: previews column H, "Sonar column H"');
  const soShots = (await save()).shots[0].slice();
  await page.click('#fire');
  s = await save();
  const soWant = hidden(SB.area(SB.config(), 'sonar', 7), soShots);
  check(s.scans[0][1].w === 'sonar' && s.scans[0][1].n === soWant && s.shots[0].length === soShots.length &&
    (await page.textContent('.sea-target .cell[data-i="7"] .s-sonar')) === String(soWant) && (await page.textContent('#scanlog')).includes('Sonar column H: ' + soWant),
    `Sonar result: ${soWant} on column H, nothing fired at`);
  await nextTurn(); await p2WasteB();

  // Depth charge at H8: 3 random squares of the 3 x 3.
  await page.click('.arm[data-w="depth"]');
  await tapCell(77);
  check(await page.locator('.sea-target .cell.pv.pv-depth').count() === 9 && (await page.textContent('#msg')).includes('3 random squares') &&
    (await page.textContent('#fire')).includes('Drop at H8'), 'Depth charge: previews the 3 x 3 (dashed), "3 random squares", "Drop at H8"');
  const dpre = await save();
  const dWant = SB.depthCells(SB.restore(dpre), 0, 77, dpre.shots[0]);
  await page.click('#fire');
  s = await save();
  check(s.shots[0].slice(-3).join() === dWant.join() && dWant.every((i) => SB.area(SB.config(), 'depth', 77).includes(i)),
    'Depth charge: fires at the 3 squares the rules draw from the game seed (' + dWant.map((i) => SB.name(i, 10)).join(', ') + ')');
  await page.screenshot({ path: path.join(OUT, 'weapons-b.png'), fullPage: true });

  // ---- Pity: Player 1 sinks a ship, Player 2 gets 2 shots ----
  await nextTurn();
  await page.click('#new');
  await choose(['m-classic', 't-pity']);
  check((await save()).cfg.rule === 'pity', 'Turn rule: Pity');
  await page.click('#random'); await page.click('#ready'); await reveal();
  await page.click('#random'); await page.click('#ready'); await reveal();
  s = await save();
  const dP2 = SB.cells(s.fleets[1].find((x) => x.id === 'destroyer'), 10);
  const waterP = [...Array(100).keys()].filter((i) => !SB.shipAt(s.fleets[0], i, 10));
  check(await page.locator('#pity').count() === 0, 'no Pity banner on a normal turn');
  await fireAt(dP2[0]); await nextTurn();
  await fireAt(waterP[0]); await nextTurn();
  await fireAt(dP2[1]);
  check((await page.textContent('#msg')).includes('Sunk: Destroyer'), 'Player 1 sinks Player 2\'s Destroyer');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  check((await page.textContent('#cv-text')).includes('Pity: Player 2 gets 2 shots this turn'), 'the cover says Player 2 gets 2 shots');
  await reveal();
  check(await page.isVisible('#pity') && (await page.textContent('#pity')).includes('Pity: 2 shots this turn') &&
    await page.locator('#pity .mk.p1').count() === 1 && (await page.textContent('#msg')).includes('you get 2 shots'),
    'Pity banner: "Pity: 2 shots this turn" with Player 2\'s triangle');
  await page.screenshot({ path: path.join(OUT, 'pity.png') });
  await fireAt(waterP[1]);
  check(!(await covered()) && (await save()).turn === 1 && (await page.textContent('#msg')).includes('Pity: one more shot') &&
    (await page.textContent('#pity')).includes('1 more shot'), 'after the first shot Player 2 shoots again: "Pity: one more shot"');
  await fireAt(waterP[2]);
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  check((await save()).turn === 0 && (await page.textContent('#cv-text')).includes('Player 2 took 2 shots'), 'after the second shot the turn passes; the cover says 2 shots');
  await coverClean('after a Pity turn');
  await reveal();
  check(await page.locator('#pity').count() === 0 && (await page.textContent('#msg')).includes('Player 2 fired at ' + SB.name(waterP[1], 10)) &&
    (await page.textContent('#msg')).includes(SB.name(waterP[2], 10)), 'Player 1 is told both shots, and has no banner');

  // ---- Salvo (with Special weapons) ----
  await page.click('#new');
  await choose(['m-special', 't-salvo']);
  s = await save();
  check(s.cfg.rule === 'salvo' && s.cfg.salvo && !s.cfg.again, 'Turn rule: Salvo (one rule only)');
  await page.click('#random'); await page.click('#ready'); await reveal();
  await page.click('#random'); await page.click('#ready'); await reveal();
  await forceLoad('a');
  check((await page.textContent('#msg')).includes('Salvo: place 5 shots') && await page.isDisabled('#fire') &&
    (await page.textContent('#fire')).includes('Fire salvo'), 'Salvo turn: "place 5 shots"; Fire salvo is off until one is placed');
  await tapCell(0); await tapCell(0);
  check(await page.locator('.sea-target .cell.pick').count() === 1 && (await page.textContent('.sea-target .cell[data-i="0"] .pick-n')) === '1' &&
    (await save()).shots[0].length === 0, 'tap twice adds shot 1 to the salvo (numbered); nothing fired yet');
  await page.click('.arm[data-w="cross"]');
  await tapCell(55);
  check((await page.textContent('#fire')).includes('Add F6 (2 of 5)'), 'a weapon in the salvo: "Add F6 (2 of 5)"');
  await page.click('#fire');
  check(await page.locator('.sea-target .cell.pick').count() === 6 && await page.isDisabled('.arm[data-w="cross"]') &&
    (await page.getAttribute('.arm[data-w="shot"]', 'aria-pressed')) === 'true', 'the Cross bomb is one salvo shot (its 5 squares marked); back to single shots');
  await tapCell(0);
  check(await page.locator('.sea-target .cell.pick').count() === 5, 'tapping a number takes that shot back');
  for (const i of [0, 9, 90]) { await tapCell(i); await tapCell(i); }
  check((await page.textContent('#fire')).includes('Fire salvo (4 of 5)'), 'Fire salvo (4 of 5)');
  await tapCell(99); await tapCell(99);
  await tapCell(98);
  check((await page.textContent('#msg')).includes('All 5 shots are placed'), 'a sixth shot is refused: "All 5 shots are placed"');
  await page.click('#fire');
  s = await save();
  check(sorted(s.shots[0]) === sorted([0, 9, 90, 99, 45, 54, 55, 56, 65]) && s.last.acts.length === 5 && (await page.textContent('#msg')).startsWith('Salvo:'),
    'Fire salvo: all 5 land together (9 squares), one result line');
  check(s.turn === 1 && await page.isVisible('#pass'), 'the turn passes even after hits (no shoot-again with Salvo)');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  await coverClean('after a salvo');
  check((await page.textContent('#cv-text')).includes('Player 1 fired a salvo of 5'), 'the cover: "Player 1 fired a salvo of 5"');
  await reveal();
  const per2 = SB.perTurn(SB.restore(await save()));
  check((await page.textContent('#msg')).includes('Player 1 fired a salvo of 5') && (await page.textContent('#msg')).includes(`place ${per2} shot`),
    `Player 2 is told about the salvo, and gets ${per2} shots (ships afloat)`);
  await page.evaluate(() => localStorage.setItem('og.seabattle.settings', JSON.stringify({ fleet: 'classic', mode: 'special' })));

  if (await page.evaluate(() => !!(window.Stats && Stats.get('seabattle')))) {
    await page.goto(BASE + '#stats-seabattle');   // v1.211.0 stats are in the game's (i) sheet on the home page
    await page.waitForSelector('#stats-seabattle');
    check((await page.textContent('#stats-seabattle')).includes('Player 1 wins'), 'Stats page shows Sea Battle');
  } else console.log('SKIP Stats page: seabattle is not registered in js/stats.js yet (the integrator adds it)');

  // ---- Ship style: Sketch (v1.14.0) ----
  {
    const ROW = (id, len, r, c, v) => ({ id, len, r, c, v: !!v });
    const A = [ROW('carrier', 5, 0, 0), ROW('battleship', 4, 2, 0, 1), ROW('cruiser', 3, 2, 2), ROW('submarine', 3, 4, 4, 1), ROW('destroyer', 2, 8, 6)];
    const B = [ROW('carrier', 5, 0, 0, 1), ROW('battleship', 4, 6, 0), ROW('cruiser', 3, 0, 3, 1), ROW('submarine', 3, 9, 5), ROW('destroyer', 2, 2, 8, 1)];
    check(SB.validFleet(A, SB.config()) && SB.validFleet(B, SB.config()), 'sketch test fleets are legal');
    const open = async (state) => {
      await page.goto(BASE);
      await page.evaluate((x) => { localStorage.removeItem('og.seabattle.style'); localStorage.setItem('og.seabattle.v1', JSON.stringify(x)); }, state);
      await page.goto(GAME);
      await page.waitForSelector('#cover', { state: 'visible' });
      await reveal();
    };
    // Each sketch over exactly its squares: its box = the box from its first to its last square.
    const geometry = (sel) => page.evaluate((sel) => {
      const g = document.querySelector(sel), n = +getComputedStyle(g.closest('.sea')).getPropertyValue('--n');
      return [...g.querySelectorAll('.sk-layer .skp')].map((e) => {
        const r = e.getBoundingClientRect(), len = +e.dataset.len, v = e.dataset.v === '1';
        const area = e.getAttribute('style'), m = area.match(/grid-row:(\d+) \/ span (\d+);grid-column:(\d+) \/ span (\d+)/);
        const i0 = (m[1] - 1) * n + (m[3] - 1), i1 = i0 + (v ? (len - 1) * n : len - 1);
        const a = g.querySelector(`.cell[data-i="${i0}"]`).getBoundingClientRect(), b = g.querySelector(`.cell[data-i="${i1}"]`).getBoundingClientRect();
        const ok = Math.abs(r.left - a.left) < 1.5 && Math.abs(r.top - a.top) < 1.5 && Math.abs(r.right - b.right) < 1.5 && Math.abs(r.bottom - b.bottom) < 1.5;
        const vb = e.querySelector('svg.sk').getAttribute('viewBox');
        return { id: e.dataset.id, v, len, r: m[1] - 1, c: m[3] - 1, ok, vbOk: vb === (v ? `0 0 100 ${len * 100}` : `0 0 ${len * 100} 100`), long: v ? r.height > r.width : r.width > r.height, cls: e.className };
      });
    }, sel);
    const sameAs = (geo, fleet) => fleet.every((s) => geo.some((x) => x.id === s.id && x.v === s.v && x.r === s.r && x.c === s.c && x.len === s.len && x.ok && x.vbOk && x.long));
    for (const [nm, F] of [['A', A], ['B', B]]) {
      const st0 = SB.create({ mode: 'classic' });
      await open({ ...st0, draft: F, rec: false });
      const geo = await geometry('.sea-own .grid');
      check(geo.length === 5 && sameAs(geo, F), `setup, fleet ${nm}: each of the 5 ship types has its sketch over exactly its squares, across or down as placed`);
    }
    check(await page.locator('.shipbtn .sk-mini svg.sk').count() === 5 && await page.locator('.shipbtn .blocks:visible').count() === 0,
      'the ship tray shows a small sketch of each ship (no blocks)');
    check(await page.locator('.sea-own .cell.ship').count() === 17, 'the squares still carry the ships (17)');
    // Pick up the Carrier (B: down at A1) and move the mouse: a pencil sketch shows where it would go.
    await page.click('.sea-own .cell[data-i="0"]');
    check(await page.locator('.sea-own .skp.sel[data-id="carrier"]').count() === 1, 'the picked-up ship is drawn in pencil');
    const gb = await page.$eval('.sea-own .grid', (g) => { const r = g.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width / 10 }; });
    await page.mouse.move(gb.x + 6.5 * gb.w, gb.y + 4.5 * gb.w);
    await page.mouse.move(gb.x + 6.5 * gb.w, gb.y + 4.6 * gb.w);
    const gh = (await geometry('.sea-own .grid')).filter((x) => / ghost/.test(x.cls));
    check(gh.length === 1 && gh[0].id === 'carrier' && gh[0].v && gh[0].ok && gh[0].r === 4 && gh[0].c === 6, 'the drag preview is the Carrier\'s sketch over the 5 squares it would take');
    // Style toggle on setup: Simple drops the sketches, and is remembered.
    await page.click('[data-style="simple"]');
    check(await page.locator('.sk-layer').count() === 0 && await page.getAttribute('html', 'data-ships') === 'simple' &&
      await page.locator('.shipbtn .blocks:visible').count() === 5 && await page.locator('.sea-own .cell.ship').count() === 17 &&
      await page.getAttribute('[data-style="simple"]', 'aria-pressed') === 'true', 'Ship style Simple: no sketches, the shaded squares and tray blocks again');
    check(await page.evaluate(() => localStorage.getItem('og.seabattle.style')) === 'simple', 'the ship style is saved');
    await page.reload(); await page.waitForSelector('#cover', { state: 'visible' }); await reveal();
    check(await page.locator('.sk-layer').count() === 0, 'Simple stays after a reload');
    await page.click('[data-style="sketch"]');
    check(await page.locator('.sea-own .skp').count() === 5, 'Sketch again: 5 sketches');
    // Forced colours (Windows high contrast): Simple outline, no sketches.
    await page.emulateMedia({ forcedColors: 'active' });
    await page.waitForTimeout(100);
    check(await page.locator('.sk-layer').count() === 0 && await page.getAttribute('html', 'data-ships') === 'simple', 'forced colours: simple outlines, no sketches');
    await page.emulateMedia({ forcedColors: 'none' });
    await page.waitForTimeout(100);
    check(await page.locator('.sea-own .skp').count() === 5, 'forced colours off: sketches back');

    // Battle: Player 1 (fleet A) sank Player 2's Destroyer and hit their Cruiser once; Player 2 hit the Carrier twice.
    const st = SB.create({ mode: 'classic' });
    SB.setFleet(st, 0, A); SB.setFleet(st, 1, B);
    const d2 = SB.cells(B[4], 10), c2 = SB.cells(B[2], 10), k1 = SB.cells(A[0], 10);
    for (const [p, i] of [[0, d2[0]], [1, k1[0]], [0, d2[1]], [1, k1[1]], [0, c2[0]], [1, 99]]) { if (st.turn !== p) throw new Error('turn order'); SB.fire(st, i); }
    await open(st);
    const tgt = await geometry('.sea-target .grid');
    check(tgt.length === 1 && tgt[0].id === 'destroyer' && / sunk/.test(tgt[0].cls) && tgt[0].ok && tgt[0].v,
      'target sea: only the sunk Destroyer is drawn, over its squares, down');
    check(await page.locator('.sea-target svg.sk').count() === 1 && await page.locator('.sea-target .skp[data-id="cruiser"], .sea-target .skp[data-id="carrier"]').count() === 0,
      'unsunk enemy ships are not in the page at all (the hit Cruiser neither)');
    check(await page.locator('.sea-target .skp.sunk .sk-strike').count() === 1 && (await page.textContent('.sea-target .skp.sunk .sk-tag')) === 'sunk',
      'the sunk ship is struck through, with a "sunk" tag');
    const own = await geometry('.own .grid');
    check(own.length === 5 && sameAs(own, A), 'own fleet: all 5 sketches over their squares, across or down');
    const xs = await page.$$eval('.own .cell.ship.hit .x', (a) => a.map((e) => getComputedStyle(e).stroke));
    check(xs.length === 2 && xs.every((c) => { const m = c.match(/\d+/g).map(Number); return m[0] > m[1] + 60 && m[0] > m[2] + 60; }),
      'own fleet: the 2 hits are red X marks on the sketch (' + xs[0] + ')');
    check(await page.locator('.sea-target .cell.miss, .own .cell.miss').count() >= 1, 'misses keep their ink dot');
    // Dark mode: the strokes follow the theme ink, never a fixed black.
    const ink = () => page.$eval('.own .skp svg.sk path.o', (e) => getComputedStyle(e).stroke);
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
    const inkLight = await ink();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload(); await page.waitForSelector('#cover', { state: 'visible' }); await reveal();
    const inkDark = await ink(), fgDark = await page.evaluate(() => getComputedStyle(document.body).color);
    check(lum(inkLight) < 0.35 && lum(inkDark) > 0.6 && inkDark === fgDark, `dark mode: sketch strokes are the theme ink (${inkLight} light, ${inkDark} dark), not fixed black`);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(BASE);
    await page.evaluate(() => localStorage.removeItem('og.seabattle.v1'));
  }

  // ---- 320 px ----
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(BASE);   // leave the game first: its pagehide saves, so clear the save from the menu
  await page.evaluate(() => localStorage.removeItem('og.seabattle.v1'));
  await page.goto(GAME);
  await choose([]);
  await page.click('#random'); await page.click('#ready'); await reveal();
  await page.click('#random'); await page.click('#ready'); await reveal();
  const px320 = await page.$eval('.sea-target .cell', (e) => e.getBoundingClientRect().width);
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  check(px320 >= 28 && !over, `320 px: target squares ${px320.toFixed(1)}px, no sideways scroll`);
  const fit = await page.evaluate(() => {
    const bs = [...document.querySelectorAll('.arm')], g = document.querySelector('.sea-target .grid').getBoundingClientRect();
    return { n: bs.length, ok: bs.every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth &&
      b.getBoundingClientRect().top >= g.bottom && b.getBoundingClientRect().height >= 44), w: Math.min(...bs.map((b) => b.getBoundingClientRect().width)),
      bar: document.querySelector('.arms').getBoundingClientRect().right <= innerWidth };
  });
  check(fit.n === 6 && fit.ok && fit.bar, `320 px, Special: the 6 weapon buttons fit under the sea (narrowest ${fit.w.toFixed(0)}px, at least 44px tall), labels not cut`);
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- v1.215.0: 5 x 5 Classic, a whole game on Playwright's fake clock (its own context) ----
  {
    const T = SB.config({ fleet: 'tiny' });
    const ctx5 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    await ctx5.clock.install();
    ctx5.on('request', (r) => requested.add(r.url()));
    const p5 = await ctx5.newPage();
    p5.on('pageerror', (e) => errors.push(String(e)));
    p5.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p5.on('dialog', (d) => d.accept());
    const save5 = () => p5.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.v1')));
    const reveal5 = async () => {
      await p5.waitForSelector('#cover', { state: 'visible' });
      await p5.click('#reveal'); await p5.click('#reveal');
      await p5.waitForSelector('#cover', { state: 'hidden' });
      await p5.clock.runFor(400);   // past the 300 ms tap guard
    };
    const tap5 = (i) => p5.click(`.sea-target .cell[data-i="${i}"]`);
    const place5 = async () => { await p5.click('#random'); await p5.click('#ready'); };
    await p5.goto(BASE);
    await p5.evaluate(() => { localStorage.removeItem('og.seabattle.v1'); localStorage.removeItem('og.seabattle.settings'); });
    await p5.goto(GAME);
    await p5.waitForSelector('#chooser');
    check(await p5.locator('#m-tiny').count() === 1 && !(await p5.isChecked('#m-tiny')), '5 x 5: a third card, "5 × 5 Classic", not picked by default');
    await p5.click('label:has(#m-tiny)');
    check(await p5.isHidden('#fleetset') && await p5.isHidden('#ruleset') && await p5.isHidden('#drawset') && await p5.isHidden('#defset') &&
      (await p5.textContent('#tinyline')).includes('Cruiser 3, Submarine 2, Destroyer 2'),
      '5 x 5: picking it hides Fleet, Turn rule, Weapon draw and Defenses, and names the fleet');
    check((await p5.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.settings')))).mode === 'tiny', '5 x 5: the choice is saved with the other setup choices');
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-chooser-390.png'), fullPage: true });
    await p5.click('#start');
    await p5.waitForSelector('.sea-own .cell');
    let g = await save5();
    check(g.cfg.fleet === 'tiny' && g.cfg.size === 5 && g.cfg.mode === 'classic' && g.cfg.rule === 'normal' && !g.cfg.touch && !g.cfg.defenses && g.load === null,
      '5 x 5: the game is 5 x 5, Classic, Normal turns, no touching, no weapons or defenses');
    check(await p5.locator('.sea-own .cell').count() === 25 && await p5.locator('.shipbtn').count() === 3 && await p5.locator('#loadout').count() === 0 &&
      (await p5.textContent('.rules-line')).includes('5 × 5 Classic'), '5 x 5: 25 squares, 3 ships to place, no weapon list, rules line says 5 × 5 Classic');
    await p5.click('#random');
    g = await save5();
    check(SB.validFleet(g.draft, T) && await p5.locator('.sea-own .cell.ship').count() === 7, '5 x 5: Random places a legal 3-ship fleet (7 squares)');
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-setup-390.png'), fullPage: true });
    await p5.click('#ready');
    await reveal5(); await place5(); await reveal5();
    g = await save5();
    check(g.phase === 'battle' && await p5.locator('.arm:not([data-w="shot"])').count() === 0, '5 x 5: battle, no weapon buttons');
    const px5 = await p5.$eval('.sea-target .cell', (e) => e.getBoundingClientRect().width);
    check(px5 >= 56, `5 x 5: target squares are ${px5.toFixed(1)}px at 390 (big taps)`);
    const ships2 = g.fleets[1].flatMap((x) => SB.cells(x, 5)), water1 = [...Array(25).keys()].filter((i) => !SB.shipAt(g.fleets[0], i, 5));
    let turns = 0;
    for (let k = 0; k < ships2.length; k++) {
      await tap5(ships2[k]); await tap5(ships2[k]);
      const s5 = await save5();
      if (k === 0) check(s5.turn === 1 && s5.shots[0].length === 1, '5 x 5: one shot a turn, a hit passes the turn too');
      if (s5.phase === 'over') break;
      await p5.clock.runFor(4000); await reveal5();
      await tap5(water1[k]); await tap5(water1[k]);
      await p5.clock.runFor(4000); await reveal5();
      turns++;
    }
    await p5.clock.runFor(4000);
    await p5.waitForFunction(() => document.getElementById('band-text').textContent.includes('Game over'));
    g = await save5();
    check(g.phase === 'over' && g.winner === 0 && g.reason === 'sunk' && g.shots[0].length === 7, `5 x 5: Player 1 sinks all 3 ships in 7 shots and wins (${turns} misses by Player 2)`);
    const st5 = await p5.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.seabattle);
    check(st5.best && st5.best.tiny && st5.best.tiny.score === 100 && !(st5.best.classic) && st5.sums.tiny === 1,
      '5 x 5: stats keep it apart (level tiny, best 100%, 5 × 5 games 1)');
    check((await p5.textContent('.record')).includes('5 × 5 games'), '5 x 5: the end screen shows 5 × 5 games');
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-over-390.png'), fullPage: true });
    // 320 wide: a new game remembers 5 x 5; the sea fits with big squares.
    await p5.setViewportSize({ width: 320, height: 640 });
    await p5.goto(BASE);
    await p5.evaluate(() => localStorage.removeItem('og.seabattle.v1'));
    await p5.goto(GAME);
    await p5.waitForSelector('#chooser');
    check(await p5.isChecked('#m-tiny'), '5 x 5: the next New game opens on 5 × 5 Classic');
    const over320 = await p5.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(!over320, '320 px: the 5 x 5 chooser has no sideways scroll');
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-chooser-320.png'), fullPage: true });
    await p5.click('#start');
    await p5.waitForSelector('.sea-own .cell');
    await p5.click('#random');
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-setup-320.png'), fullPage: true });
    await p5.click('#ready'); await reveal5(); await place5(); await reveal5();
    const px5s = await p5.$eval('.sea-target .cell', (e) => e.getBoundingClientRect().width);
    const o5 = await p5.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(px5s >= 48 && !o5, `320 px: 5 x 5 target squares ${px5s.toFixed(1)}px, no sideways scroll`);
    await tap5(0);
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-battle-320.png'), fullPage: true });
    await p5.setViewportSize({ width: 390, height: 844 });
    await p5.screenshot({ path: path.join(SHOTS, 'tiny-battle-390.png'), fullPage: true });
    await ctx5.close();
  }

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
  const w2 = [...Array(100).keys()].find((i) => !s.shots[0].includes(i));
  await fireAt(w2);
  check((await save()).shots[0].length === s.shots[0].length + 1, 'offline: a shot can be fired');
  await page.waitForSelector('#cover', { state: 'visible', timeout: 4000 });
  await reveal();
  const subW = (await save()).load[1].submarine;
  await page.click(`.arm[data-w="${subW}"]`);
  await tapCell(55); await tapCell(55);
  // The Submarine's draw is random here: Radar / Sonar add a scan, a Sub strike (pool v2) does not.
  const aw = await save();
  check(aw.last.p === 1 && aw.last.acts[0].w === subW && (subW === 'sub' || aw.scans[1].length === 1), `offline: a weapon (${subW}) works too`);
  await context.setOffline(false);

  // ---- screenshots: each screen, light and dark, 390 and 320 ----
  await page.evaluate(() => localStorage.clear());
  const shotStates = () => {
    const cfg = SB.config();
    const st = SB.create();
    SB.setFleet(st, 0, SB.random(cfg, SB.rng(11)));
    SB.setFleet(st, 1, SB.random(cfg, SB.rng(12)));
    const r = SB.rng(5), t2 = st.fleets[1].flatMap((x) => SB.cells(x, 10)), t1 = st.fleets[0].flatMap((x) => SB.cells(x, 10));
    // 14 rounds: Player 1 sinks the Destroyer and hits more; Player 2 mostly misses.
    const p1 = [...SB.cells(st.fleets[1][4], 10), t2[0], t2[1], 44, 45, 12, 77, t2[6], 3, 90, 66, 58, 21];
    const p2 = [t1[0], 50, 51, 9, 88, t1[7], 33, 34, 70, 2, 96, 63, 14];
    for (let k = 0; k < 13; k++) {
      if (st.turn === 0) { const i = p1.find((x) => !st.shots[0].includes(x)); SB.fire(st, i); }
      if (st.turn === 1) { const i = p2.find((x) => !st.shots[1].includes(x)) ?? Math.floor(r() * 100); SB.fire(st, i); }
    }
    return st;
  };
  const mid2 = shotStates();
  const win = JSON.parse(JSON.stringify(mid2));
  { const w = SB.restore(win); const rest = w.fleets[1].flatMap((x) => SB.cells(x, 10)); let k = 0;
    while (w.phase === 'battle') {
      if (w.turn === 0) SB.fire(w, rest.find((i) => !w.shots[0].includes(i)));
      else { while (w.shots[1].includes(k)) k++; SB.fire(w, k); }
    } Object.assign(win, w); }
  const plan = [
    ['setup-p1', null, async () => { await page.click('#random'); await page.click('.shipbtn[data-id="destroyer"]'); }],
    ['cover-p2', { ...SB.restore(JSON.parse(JSON.stringify(mid2))), turn: 1 }, null],
    ['battle-p1', { ...mid2, turn: 0 }, 'reveal'],
    ['battle-p2', { ...mid2, turn: 1 }, 'reveal'],
    ['win', win, async () => { await page.click('#show-both'); }]
  ];
  for (const width of [390, 320]) {
    for (const scheme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 640 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const [name, state, act] of plan) {
        await page.goto(BASE);   // a clean page
        await page.evaluate((st) => { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false }));
          if (st) localStorage.setItem('og.seabattle.v1', JSON.stringify(st)); else localStorage.removeItem('og.seabattle.v1'); }, state);
        await page.goto(GAME);
        await page.waitForSelector(state ? (state.phase === 'over' ? '#win' : '#cover') : '#chooser');
        if (!state) { await page.click('#start'); await page.waitForSelector('.sea-own .cell'); }
        if (act === 'reveal') {
          await reveal();
          // Show the message a player sees right after their shot lands, for the battle shot.
        } else if (act) await act();
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SHOTS, `${name}-${scheme}-${width}.png`), fullPage: name === 'win' });
      }
    }
  }
  console.log('screenshots in ' + SHOTS);

  // ---- weapons screenshots: picker, each preview, Radar result, Salvo turn ----
  const WSHOTS = process.argv[4] || path.join(SHOTS, 'weapons');
  fs.mkdirSync(WSHOTS, { recursive: true });
  const mkW = (salvo, load) => {
    const st = SB.create({ mode: 'special', salvo, load: load || 'a' });
    SB.setFleet(st, 0, SB.random(st.cfg, SB.rng(11)));
    SB.setFleet(st, 1, SB.random(st.cfg, SB.rng(12)));
    const t2 = st.fleets[1].flatMap((x) => SB.cells(x, 10));
    const turns = salvo
      ? [[{ w: 'radar', at: 66 }, { w: 'shot', at: t2[0] }, { w: 'shot', at: 12 }], [{ w: 'cross', at: 44 }, { w: 'shot', at: 0 }], ]
      : [[{ w: 'radar', at: 66 }], [{ w: 'shot', at: 0 }], [{ w: 'shot', at: t2[0] }], [{ w: 'cross', at: 44 }], [{ w: 'shot', at: 12 }], [{ w: 'shot', at: 77 }]];
    for (const t of turns) if (!SB.turn(st, t)) throw new Error('screenshot state: refused ' + JSON.stringify(t));
    return st;
  };
  const W = mkW(false), WS = mkW(true);
  const WB = SB.create({ mode: 'special', load: 'b', seed: 4 });
  SB.setFleet(WB, 0, SB.random(WB.cfg, SB.rng(11))); SB.setFleet(WB, 1, SB.random(WB.cfg, SB.rng(12)));
  for (const t of [[{ w: 'sonar', at: 3 }], [{ w: 'shot', at: 0 }], [{ w: 'shot', at: 12 }], [{ w: 'shot', at: 1 }]]) SB.turn(WB, [t[0]]);
  // Pity: Player 2 has just lost the Destroyer, so this turn has 2 shots.
  const WP = SB.create({ rule: 'pity' });
  SB.setFleet(WP, 0, SB.random(WP.cfg, SB.rng(11))); SB.setFleet(WP, 1, SB.random(WP.cfg, SB.rng(12)));
  { const d = SB.cells(WP.fleets[1].find((x) => x.id === 'destroyer'), 10); SB.fire(WP, d[0]); SB.fire(WP, 5); SB.fire(WP, d[1]); }
  const wplan = [
    ['picker', W, async () => {}],
    ['radar-preview', W, async () => { await page.click('.arm[data-w="radar"]'); await tapCell(33); }],
    ['cross-preview', W, async () => { await page.click('.arm[data-w="cross"]'); await tapCell(55); }],
    ['torpedo-preview', W, async () => { await page.click('.arm[data-w="torpedo"]'); await tapCell(83); await page.click('#dir'); }],
    ['air-preview', W, async () => { await page.click('.arm[data-w="air"]'); await tapCell(48); await page.keyboard.press('r'); }],
    ['radar-result', W, async () => { await page.click('.arm[data-w="radar"]'); await tapCell(33); await page.click('#fire'); }],
    ['twin-preview', W, async () => { await page.click('.arm[data-w="twin"]'); await tapCell(22); await tapCell(57); }],
    ['scout-preview', WB, async () => { await page.click('.arm[data-w="scout"]'); await tapCell(44); }],
    ['gun-preview', WB, async () => { await page.click('.arm[data-w="gun"]'); await tapCell(55); }],
    ['xbomb-preview', WB, async () => { await page.click('.arm[data-w="xbomb"]'); await tapCell(66); }],
    ['sonar-preview', WB, async () => { await page.click('.arm[data-w="sonar"]'); await tapCell(46); }],
    ['depth-preview', WB, async () => { await page.click('.arm[data-w="depth"]'); await tapCell(77); }],
    ['pity', WP, async () => {}],
    ['salvo', WS, async () => {
      await tapCell(1); await tapCell(1);
      await page.click('.arm[data-w="torpedo"]'); await tapCell(95); await page.click('#fire');
      await page.click('.arm[data-w="air"]'); await tapCell(58); await page.click('#fire');
      await tapCell(29);
    }]
  ];
  for (const width of [390, 320]) {
    for (const scheme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 640 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const [name, state, act] of wplan) {
        await page.goto(BASE);
        await page.evaluate((st) => { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false }));
          localStorage.setItem('og.seabattle.v1', JSON.stringify(st)); }, state);
        await page.goto(GAME);
        await page.waitForSelector('#cover');
        await reveal();
        await act();
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(WSHOTS, `${name}-${scheme}-${width}.png`), fullPage: true });
      }
    }
  }
  for (const width of [390, 320]) {
    for (const scheme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 640 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); });
      await page.goto(GAME);
      await page.waitForSelector('#chooser');
      await page.screenshot({ path: path.join(WSHOTS, `mode-chooser-${scheme}-${width}.png`), fullPage: true });
      await page.click('#start');
      await page.waitForSelector('#loadout');
      await page.click('#random');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(WSHOTS, `setup-loadout-${scheme}-${width}.png`), fullPage: true });
    }
  }
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: null });
  console.log('weapons screenshots in ' + WSHOTS);

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  check(bandBg !== '', 'band edge colour: ' + bandBg);
  await browser.close();
  fs.rmSync(app.base, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
