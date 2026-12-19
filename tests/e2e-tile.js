// Browser test for Tile Crawler (v1.18.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-tile.js [outDir] [shotsDir]
// Covers: the cover, the guided first floor (first run only, Skip, replay from How to play),
// tap to preview then tap again to move, the wide hit area, danger tiles, Charge preview, Jump,
// Shove, Toss, the stairs gift and going down, a lost run with share + Paste a result, Same code
// again, pause, resume from Continue after a reload, Exit saves, ?daily, 320 px, offline.
//
// It serves a scratch copy of the repo on 127.0.0.1 (a random port in 8700-8799, never 8000
// or 8765). Until the game is in sw.js, the copy's PRECACHE gets the Tile Crawler files added.
// shotsDir: cover, guide, play, gift, depth, end at 390 px light and dark; play at 320 px.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const T = require('../games/tile/tile.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-tile');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');
const KEY = 'og.tile.v1';

let failures = 0, liveServer = null;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function copyApp() {
  const base = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'tc-e2e-'));
  const dst = path.join(base, 'app');
  fs.cpSync(ROOT, dst, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|out-[^\\/]*|tests|tools)$/.test(src) });
  const swPath = path.join(dst, 'sw.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  const files = ['./games/tile/'].concat(fs.readdirSync(path.join(ROOT, 'games', 'tile')).filter((f) => f !== 'README.md').map((f) => './games/tile/' + f));  // the README is docs, not an app file
  const missing = files.filter((f) => !sw.includes(`'${f}'`));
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

// A state with a hand-made floor (no pits, rocks; stairs far up) for one rule.
function scene(me, foes, extra = {}) {
  const st = T.newRun('P-30517');
  Object.assign(st, { me, pits: [], rocks: [], bombs: [], stairs: T.at(4, -4), turn: 3 });
  st.foes = foes.map((f, i) => Object.assign({ id: i + 1, hp: T.KINDS[f.k].hp, stun: 0, cd: 0 }, f));
  st.nextId = st.foes.length + 1;
  return Object.assign(st, extra);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const app = copyApp();
  const { server, port } = await serve(app.base);
  liveServer = server;
  const BASE = `http://127.0.0.1:${port}/app/`;
  const GAME = BASE + 'games/tile/';
  console.log('serving a copy on ' + BASE + (app.patched ? ' (Tile Crawler files added to its PRECACHE)' : ''));

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:' + port + '/')) outside.push(r.url()); });

  const st = () => page.evaluate(() => window.TileUI.state());
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const point = (i) => page.evaluate((x) => window.TileUI.tilePoint(x), i);
  const tapTile = async (i) => { const p = await point(i); await page.mouse.click(p.x, p.y); await page.waitForTimeout(40); };
  const on = (id) => page.evaluate((x) => document.getElementById(x).classList.contains('on'), id);
  const msg = () => page.textContent('#msg');
  const tagText = () => page.evaluate(() => { const t = document.querySelector('#map .tag-g text'); return t ? t.textContent : ''; });
  const load = async (s) => { await page.evaluate((x) => window.TileUI.load(x), s); await page.waitForTimeout(40); };
  const shot = async (name, full) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full });
  // Two taps on the bot's next step (steps only).
  const botStep = async () => {
    const to = await page.evaluate(() => { const s = window.TileUI.state(); const k = s.code + '/' + s.floor; if (window.__seenK !== k) { window.__seenK = k; window.__seen = {}; } window.__seen[s.me] = (window.__seen[s.me] || 0) + 1; const a = window.Tile.botPick(s, window.__seen, true); return a.t === 'move' ? a.to : -1; });
    if (to < 0) return false;
    await tapTile(to); await tapTile(to);
    return true;
  };

  // ---- menu, service worker ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  const CV = fs.readFileSync(path.join(app.dst, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');
  const card = await page.$('a.card[href="games/tile/"]');
  if (card) check(true, 'menu has a Tile Crawler card');
  else console.log('note: no menu card yet (added with the shared files)');

  // ---- cover ----
  await page.goto(GAME);
  await page.waitForSelector('#cover.on');
  check(await page.isHidden('#continue'), 'cover: no Continue before any run');
  check((await page.textContent('#daily-code')).trim() === T.dailyCode(), 'cover: the Daily code is today, ' + T.dailyCode());
  check((await page.textContent('#runs')).includes('not played yet'), 'cover: Your runs says today is not played yet');
  check(await page.evaluate(() => document.querySelectorAll('#art-cover path').length > 10), 'cover: the Rough.js sketch is drawn');
  await page.click('#howto summary');
  check(await page.evaluate(() => document.querySelectorAll('#howto .pics svg').length >= 7), 'How to play has small pictures');
  await page.click('#howto summary');
  await shot('tile-1-cover-light-390', true);
  await page.fill('#code-in', 'hello');
  await page.click('#play-code');
  check((await page.textContent('#code-err')).includes('P-30517'), 'a bad code says what a code looks like');

  // ---- the guide: the first run starts with it ----
  await page.click('#new');
  await page.waitForSelector('#play.on');
  let s = await st();
  check(!!s.guide && s.guide.step === 0, 'first New run opens the guided floor');
  check(await page.isVisible('#guidebar') && (await page.textContent('#g-step')).includes('Step 1 of 5'), 'the guide shows Step 1 of 5');
  check(await page.isVisible('#g-skip'), 'the guide can be skipped');
  await shot('tile-guide-light-390');
  // Tap to preview, tap again to move.
  const t0 = (await page.evaluate(() => window.TileUI.targets()))[0].at;
  await tapTile(t0);
  s = await st();
  check(s.steps === 0 && (await tagText()) !== '' && (await msg()).includes('Tap again'), 'one tap only previews (tag "' + (await tagText()) + '")');
  await tapTile(t0);
  s = await st();
  check(s.steps === 1 && s.me === t0, 'the second tap on the same tile moves');
  check(s.guide.step === 1 && (await page.textContent('#g-text')).includes('sweep'), 'the guide moves on to the sweep (stab) step');
  // Play the rest of the guide with taps.
  for (let i = 0; i < 300; i++) {
    s = await st();
    if (!s || !s.guide || s.phase !== 'play') break;
    if (!(await botStep())) break;
  }
  await page.waitForTimeout(1200);
  s = await st();
  if (s && s.guide) console.log('guide stuck:', s.guide.step, s.phase, s.me, JSON.stringify(s.foes), await msg());
  check(s && !s.guide && s.floor === 1 && s.phase === 'play' && /^P-\d{5}$/.test(s.code), 'after the guide the real run starts on floor 1 (' + (s && s.code) + ')');
  check(await page.evaluate(() => !!localStorage.getItem('og.tile.guide.v1')), 'the guide is marked done');
  const runCode = s.code;
  check(JSON.stringify(s.foes) === JSON.stringify(T.newRun(runCode).foes), 'the floor matches the code (same foes as the rules make)');

  // ---- hit area wider than the hex ----
  s = await st();
  const tg = await page.evaluate(() => window.TileUI.targets());
  const far = tg[0].at, mc = await point(s.me), tc = await point(far);
  const off = { x: tc.x + (tc.x - mc.x) * 0.6, y: tc.y + (tc.y - mc.y) * 0.6 };
  await page.mouse.click(off.x, off.y);
  check((await tagText()) !== '' && (await page.evaluate(() => document.querySelector('#map .hx.sel') !== null)), 'a tap outside the drawn hex (0.6 hex beyond it) still picks the nearest step');
  await page.keyboard.press('Escape');

  // ---- danger tiles and the Charge preview ----
  await load(scene(T.at(0, 2), [{ k: 'foot', at: T.at(0, 0) }]));
  check(await page.evaluate(() => document.querySelectorAll('#map .hx.danger').length) === 6, 'a Brute marks its 6 tiles red (hatched, red edge)');
  await tapTile(T.at(0, 1));
  check((await tagText()) === 'Charge: kills', 'stepping straight at it shows "Charge: kills"');
  check(await page.evaluate(() => document.querySelectorAll('#map .ring').length) >= 1, 'the foe that falls gets a dashed ring');
  await shot('tile-2-play-light-390');
  await tapTile(T.at(0, 1));
  s = await st();
  check(s.foes.length === 0 && s.hp === 4 && (await msg()).includes('charge'), 'the charge (lunge) beats it, no heart lost');
  // Arriving next to a Brute: the preview warns.
  await load(scene(T.at(0, 3), [{ k: 'foot', at: T.at(1, 1) }]));
  await tapTile(T.at(1, 2));
  check((await tagText()).includes('heart'), 'a step onto red says "−1 heart" (' + (await tagText()) + ')');
  await page.keyboard.press('Escape');

  // ---- skills ----
  await load(scene(T.at(0, 3), [{ k: 'foot', at: T.at(-4, 0) }]));
  await page.click('#sk-leap');
  check(await page.getAttribute('#sk-leap', 'aria-pressed') === 'true', 'Jump arms (pressed)');
  const lt = (await page.evaluate(() => window.TileUI.targets())).map((x) => x.at);
  check(lt.length > 0 && lt.every((i) => T.dist(i, T.at(0, 3)) === 2), 'Jump targets are 2 tiles away');
  await tapTile(T.at(0, 1)); await tapTile(T.at(0, 1));
  s = await st();
  check(s.me === T.at(0, 1) && (await page.textContent('#sk-leap small')).includes('4 turns'), 'Jump jumps and rests 4 turns');
  await load(scene(T.at(0, 3), [{ k: 'foot', at: T.at(0, 0) }]));
  await page.click('#sk-throw');
  await tapTile(T.at(0, 1)); await tapTile(T.at(0, 1));
  s = await st();
  check(s.foes.length === 0 && s.spear === T.at(0, 0) && (await page.textContent('#sk-throw small')).includes('pick it up'), 'Toss beats the first foe on the line; the javelin lies there');
  await load(scene(T.at(0, 2), [{ k: 'foot', at: T.at(0, 1) }], { pits: [T.at(0, 0)] }));
  await page.click('#sk-bash');
  await tapTile(T.at(0, 1));
  check((await tagText()).includes('pit'), 'Shove toward a pit previews "Into the pit"');
  await tapTile(T.at(0, 1));
  check((await st()).foes.length === 0, 'Shove pushes the foe into the pit');

  // ---- stairs: gift, going down ----
  let g = T.newRun(runCode);
  g.foes = [];
  g.me = T.NB[g.stairs].find((n) => n >= 0 && T.walkable(g, n));
  await load(g);
  await tapTile(g.stairs);
  check((await tagText()) === 'Stairs', 'the stairs preview says "Stairs"');
  await tapTile(g.stairs);
  await page.waitForSelector('#gift.on', { timeout: 3000 });
  check(await page.evaluate(() => document.querySelectorAll('#picks .pick').length) === 3, 'the stairs offer 3 gifts');
  check(await page.isDisabled('#take'), 'Take waits for a pick');
  await shot('tile-3-upgrade-light-390');
  await page.click('#picks .pick >> nth=1');
  check(!(await page.isDisabled('#take')) && (await page.textContent('#take')).startsWith('Take '), 'a picked gift names the Take button');
  await page.click('#take');
  await page.waitForSelector('#depth.on');
  check(await page.evaluate(() => document.querySelectorAll('#ladder li').length) === 8, 'going down shows the 8-floor ladder');
  check((await page.textContent('#ladder')).includes('Floor 2 · next'), 'the ladder marks floor 2 next');
  await shot('tile-4-depth-light-390');
  await page.click('#down');
  await page.waitForSelector('#play.on');
  s = await st();
  check(s.floor === 2 && s.me === T.makeFloor(runCode, 2).start, 'Go down opens floor 2 from the code');

  // ---- resume and Exit ----
  await botStep();
  const before = await st();
  await page.reload();
  await page.waitForSelector('#cover.on');
  check(await page.isVisible('#continue') && (await page.textContent('#continue')).includes('Floor 2'), 'after a reload the cover offers Continue, floor 2');
  await page.click('#continue');
  s = await st();
  check(s.me === before.me && s.steps === before.steps && s.floor === 2, 'Continue resumes the same run, same tile');
  await page.click('#pause');
  check(await page.isVisible('#paused') && (await page.textContent('#pz-rows')).includes('2 of 8'), 'Pause covers the board');
  await page.click('#resume');
  check(await page.isHidden('#paused'), 'Resume');
  await page.click('header a[data-exit]');
  await page.waitForURL(BASE);
  check((await saved()).floor === 2, 'Exit keeps the save');

  // ---- a lost run, share, paste ----
  await page.goto(GAME);
  await page.waitForSelector('#cover.on');
  await load(scene(T.at(0, 3), [{ k: 'arch', at: T.at(0, -2) }], { hp: 1, code: 'P-30517', floor: 3, cleared: 2, kills: 4, steps: 40 }));
  await tapTile(T.at(0, 2)); await tapTile(T.at(0, 2));
  await page.waitForSelector('#end.on', { timeout: 3000 });
  check((await page.textContent('#e-title')).includes('An Archer on floor 3'), 'the end says what got you');
  const share = await page.textContent('#sharebox');
  check(share.includes('Code P-30517') && share.includes('Lost on floor 3') && /\d+ steps/.test(share), 'the share text has the code, the floor and the steps');
  const r = await page.evaluate(() => JSON.parse(localStorage.getItem('og.tile.runs.v1')));
  const res = await page.evaluate(() => JSON.parse(localStorage.getItem('og.tile.results.v1')));
  check(r.runs === 1 && r.deepest === 3 && res['P-30517'][0].who === 'You' && res['P-30517'][0].reached === 3, 'the run is recorded (runs 1, deepest floor 3, On this code row in og.tile.results.v1)');
  check(await page.evaluate(() => { const g = (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.tile; return !!g && g.played === 1; }), 'Stats counts the run');
  await page.click('#paste');
  await page.fill('#paste-in', 'Tile Crawler\nCode P-30518\nLost on floor 6 · 1,480 points · 7:12\n131 steps');
  await page.click('#paste-ok');
  check((await page.textContent('#paste-err')).includes('P-30518'), 'a result for another code is refused');
  await page.fill('#paste-in', 'Tile Crawler\nCode P-30517\nLost on floor 6 · 1,480 points · 7:12\n131 steps\nDepth ■■■■■□□□');
  await page.click('#paste-ok');
  await page.waitForTimeout(100);
  check(await page.evaluate(() => document.querySelectorAll('#versus tr').length) === 2 && (await page.textContent('#versus')).includes('1,480') && (await page.textContent('#versus')).includes('Pasted 1'), 'Paste a result fills "On this code"');
  await page.click('#paste');
  await page.fill('#paste-in', 'Tile Crawler\nCode P-30517\nLost on floor 6 · 1,480 points · 7:12\n131 steps');
  await page.click('#paste-ok');
  check((await page.textContent('#paste-err')).includes('already'), 'the same result is added once');
  await page.click('#paste-x');
  await page.click('#paste');
  await page.fill('#paste-in', 'nothing here');
  await page.click('#paste-ok');
  check((await page.textContent('#paste-err')).length > 0, 'a bad paste says why');
  await page.click('#paste-x');
  await page.evaluate(() => { document.getElementById('toast').textContent = ''; });
  await shot('tile-5-end-light-390', true);
  await page.click('#again');
  s = await st();
  check(s.code === 'P-30517' && s.floor === 1 && s.steps === 0, 'Same code again starts that code from floor 1');

  // ---- the guide again from How to play ----
  await page.click('header a[data-exit]');
  await page.goto(GAME);
  await page.click('#howto summary');
  await page.click('#guide-btn');
  s = await st();
  check(!!s.guide, 'How to play replays the guide');
  await page.click('#g-skip');
  await page.waitForSelector('#cover.on');
  check(true, 'Skip guide returns to the cover');

  // ---- ?daily ----
  await page.goto(GAME + '?daily');
  await page.waitForSelector('#play.on');
  s = await st();
  check(s.code === T.dailyCode() && s.daily && await page.isVisible('#daily-tag'), '?daily starts today\'s run with the Daily tag');

  // ---- v1.20.0 harder: a bomb costs 2 hearts; a Sapper throws every turn ----
  await page.goto(GAME);
  await load(scene(T.at(0, 2), [{ k: 'bomb', at: T.at(-3, 0), cd: 1 }, { k: 'foot', at: T.at(3, -3) }], { bombs: [{ at: T.at(1, 1), fuse: 1 }], hp: 4, max: 4 }));
  await tapTile(T.at(0, 1));
  check((await tagText()).includes('\u22122 hearts'), 'v1.20.0: stepping into a bomb blast previews \u22122 hearts (tag: ' + (await tagText()) + ')');
  check((await msg()).includes('A bomb hits you here (2 hearts).'), 'the preview line says the bomb costs 2 hearts');
  await shot('tile-bomb-2-hearts-light-390');
  await tapTile(T.at(0, 1));
  s = await st();
  check(s.hp === 2, 'the blast takes 2 hearts (4 -> 2)');
  check((await msg()).includes('A bomb hits you (2 hearts).') && (await msg()).includes('2 hearts left.'), 'the story says so: ' + (await msg()));
  check((await page.getAttribute('#hearts', 'aria-label')) === '2 of 4 hearts', 'hearts show 2 of 4');
  check((await page.textContent('#howto')).includes('A bomb costs 2 hearts.'), 'How to play: "A bomb costs 2 hearts."');

  // ---- dark ----
  await page.emulateMedia({ colorScheme: 'dark' });
  await load(scene(T.at(0, 2), [{ k: 'foot', at: T.at(0, 0) }, { k: 'arch', at: T.at(-3, 2) }, { k: 'bomb', at: T.at(3, -3) }], { bombs: [{ at: T.at(2, -1), fuse: 1 }], pits: [T.at(-2, 0), T.at(2, 1)], rocks: [T.at(1, 0), T.at(-4, 1)], stairs: T.at(-1, -3) }));
  await tapTile(T.at(0, 1));
  await shot('tile-2-play-dark-390');
  await page.goto(GAME);
  await page.waitForSelector('#cover.on');
  await shot('tile-1-cover-dark-390', true);
  g = T.newRun('P-30517'); g.foes = []; g.me = T.NB[g.stairs].find((n) => n >= 0 && T.walkable(g, n));
  await load(g); await tapTile(g.stairs); await tapTile(g.stairs);
  await page.waitForSelector('#gift.on');
  await page.click('#picks .pick >> nth=0');
  await shot('tile-3-upgrade-dark-390');
  await page.click('#take'); await page.waitForSelector('#depth.on');
  await shot('tile-4-depth-dark-390');
  await page.goto(GAME);
  await load(scene(T.at(0, 3), [{ k: 'arch', at: T.at(0, -2) }], { hp: 1, code: 'P-30517', floor: 5, cleared: 4, kills: 12, steps: 90 }));
  await tapTile(T.at(0, 2)); await tapTile(T.at(0, 2));
  await page.waitForSelector('#end.on', { timeout: 3000 });
  await shot('tile-5-end-dark-390', true);
  await page.emulateMedia({ colorScheme: 'light' });

  // ---- 320 px ----
  const small = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, hasTouch: true });
  const p2 = await small.newPage();
  p2.on('pageerror', (e) => errors.push(String(e)));
  await p2.goto(GAME);
  await p2.evaluate(() => localStorage.setItem('og.tile.guide.v1', '1'));
  await p2.reload();
  const cw = await p2.evaluate(() => document.documentElement.scrollWidth);
  check(cw <= 320, '320 px: the cover fits (' + cw + ')');
  await p2.screenshot({ path: path.join(SHOTS, 'tile-1-cover-light-320.png'), fullPage: true });
  await p2.fill('#code-in', 'P-30517');
  await p2.click('#play-code');
  await p2.waitForSelector('#play.on');
  const m = await p2.evaluate(() => {
    const b = document.getElementById('map').getBoundingClientRect(), h = document.querySelector('#map .hx').getBoundingClientRect();
    return { w: b.width, hw: h.width, sw: document.documentElement.scrollWidth };
  });
  check(m.sw <= 320, '320 px: nothing wider than the screen (' + m.sw + ')');
  check(m.hw >= 30, '320 px: hexes are ' + m.hw.toFixed(1) + ' px wide');
  const s2 = await p2.evaluate(() => window.TileUI.state());
  const t2 = (await p2.evaluate(() => window.TileUI.targets()))[0].at;
  const q2 = await p2.evaluate((x) => window.TileUI.tilePoint(x), t2), m2 = await p2.evaluate((x) => window.TileUI.tilePoint(x), s2.me);
  // Tap 0.6 hex beyond the tile (outside the drawn hex), then on its centre.
  await p2.mouse.click(q2.x + (q2.x - m2.x) * 0.6, q2.y + (q2.y - m2.y) * 0.6);
  await p2.mouse.click(q2.x, q2.y);
  check((await p2.evaluate(() => window.TileUI.state())).me === t2, '320 px: preview by a tap outside the hex, then move');
  await p2.screenshot({ path: path.join(SHOTS, 'tile-2-play-light-320.png') });
  await p2.emulateMedia({ colorScheme: 'dark' });
  await p2.screenshot({ path: path.join(SHOTS, 'tile-2-play-dark-320.png') });
  const skills = await p2.evaluate(() => Array.from(document.querySelectorAll('.skill')).map((b) => b.getBoundingClientRect().height));
  check(skills.every((x) => x >= 44), '320 px: skill buttons are 44 px or taller');
  await small.close();

  // ---- offline ----
  server.kill();
  await sleep(300);
  await context.setOffline(true);
  let offOk = false;
  try { await page.goto(GAME); await page.waitForSelector('#cover.on', { timeout: 5000 }); offOk = true; } catch (e) { /* reported */ }
  check(offOk, 'offline: the game opens on the cover');
  if (offOk) {
    await page.click('#new');
    await page.waitForSelector('#play.on');
    const b0 = await st();
    await botStep();
    check((await st()).steps === b0.steps + 1, 'offline: a step works');
  }
  await context.setOffline(false);

  check(outside.length === 0, 'no requests leave 127.0.0.1' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  fs.rmSync(app.base, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); if (liveServer) liveServer.kill(); process.exit(1); });
