// Browser test for Dice Dungeon. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-dice.js [outDir] [shotsDir]
// Covers: menu card (Adventure), cover, the practice fight (drag + tap-tap, a wrong move,
// Skip, replay from How to play), map, a fight played through the page, rewards, reload and
// resume mid-fight, Pause, Exit + Continue, same code = same dice in a second browser, Daily,
// run over (score, share text, Paste a result, On this code), Stats, 320 px fit, offline, 0 external requests.
// shotsDir: light + dark at 390 of every screen, and the fight at 320.
// Serves 127.0.0.1 on a random port 8700-8799 (never 8765, never 8000).
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-dice');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];

let failures = 0;
let liveServer = null;
process.on('exit', () => { if (liveServer) try { liveServer.kill(); } catch (e) { /* gone */ } });
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  for (let i = 0; i < 30; i++) {
    const p = 8700 + Math.floor(Math.random() * 100);
    if (p !== 8765 && await free(p)) return p;
  }
  throw new Error('no free port in 8700-8799');
}

// Play the current fight through the page: lift each die, drop it on the first card that
// lights up; End turn when nothing fits. Stops when the screen is no longer the fight.
async function playFight(page, maxTurns) {
  for (let t = 0; t < (maxTurns || 30); t++) {
    if (await page.getAttribute('#dd', 'data-screen') !== 'fight') return;
    for (let k = 0; k < 12; k++) {
      const dice = await page.$$eval('#tray .die[data-d]', (ds) => ds.map((d) => d.dataset.d));
      let placed = false;
      for (const d of dice) {
        await page.click(`#tray .die[data-d="${d}"]`);
        if (await page.locator('#gear .eq.target').count()) { await page.click('#gear .eq.target >> nth=0'); placed = true; break; }
        await page.click(`#tray .die[data-d="${d}"]`);
      }
      if (!placed || await page.getAttribute('#dd', 'data-screen') !== 'fight') break;
    }
    if (await page.getAttribute('#dd', 'data-screen') !== 'fight') return;
    await page.click('#end');
  }
}
async function drag(page, from, to) {
  const a = await page.locator(from).boundingBox(), b = await page.locator(to).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + a.width / 2 + (b.x + b.width / 2 - a.x - a.width / 2) * i / 8, a.y + a.height / 2 + (b.y + b.height / 2 + 34 - a.y - a.height / 2) * i / 8);
  await page.mouse.up();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = ORIGIN + SUB.slice(1);
  const GAME = BASE + 'games/dice/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  liveServer = server;
  for (let i = 0; i < 30; i++) { await sleep(150); try { if ((await fetch(BASE + 'sw.js')).ok) break; } catch (e) { /* not up */ } }
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
  const page = await context.newPage();
  const errors = [], requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());
  const S = () => page.evaluate(() => window.__dice.get());
  const shot = async (name, full) => { if (SHOTS) await sleep(500); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); };
  const theme = async (t) => { await page.evaluate((x) => localStorage.setItem('og.theme.v1', x), t); };

  // ---- menu ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' installed');
  const card = page.locator('a.card[href="games/dice/"]');
  check(await card.count() === 1 && (await card.textContent()).includes('Dice Dungeon'), 'menu card Dice Dungeon');
  const grp = await page.evaluate(() => { const a = document.querySelector('a.card[href="games/dice/"]'); const s = a.closest('section, .group'); return s ? s.textContent : ''; });
  check(grp.includes('Adventure'), 'the card sits in the Adventure group');
  await card.click();
  await page.waitForSelector('#cover.on');

  // ---- cover ----
  const today = await page.evaluate(() => Dice.dailyCode());
  check(/^R-\d{6}$/.test(today) && (await page.textContent('#daily-code')) === today, 'cover: Daily shows today\u2019s code ' + today);
  check(await page.isVisible('#new') && await page.isVisible('#codeform') && !(await page.isVisible('#continue')), 'cover: New run, code box, no Continue yet');
  check((await page.textContent('#myruns')).includes('not played'), 'cover: Your runs says the Daily is not played');
  await page.fill('#code-in', 'R-12');
  await page.click('#codeform button');
  check((await page.textContent('#code-err')).includes('not a run code'), 'a bad code is refused with a short line');
  check(await page.$eval('#art-cover', (s) => s.querySelectorAll('path').length > 5), 'cover sketch drawn (Rough.js)');
  await theme('light'); await page.reload(); await shot('dice-1-cover-light-390', true);
  await theme('dark'); await page.reload(); await shot('dice-1-cover-dark-390', true);
  await theme('light'); await page.reload();

  // ---- practice fight (first run only) ----
  await page.click('#new');
  await page.waitForSelector('#fight.on');
  check(await page.evaluate(() => !!window.__dice.tut()) && await page.isVisible('#skip') && !(await page.isVisible('#pause')), 'first New run opens the practice fight, with Skip');
  check((await page.textContent('#end')) === 'Roll' && (await page.textContent('#msg')).includes('Tap Roll'), 'step 1: Roll');
  await shot('dice-0-practice-light-390');
  await page.click('#end');
  const td = await page.$$eval('#tray .die', (ds) => ds.map((d) => d.querySelectorAll('i.p').length));
  check(JSON.stringify(td) === '[5,3,6,2]', 'practice dice 5 3 6 2: ' + td);
  check((await page.textContent('#msg')).includes('Put the 5 on Sword') && await page.locator('#gear .eq.tut-on').count() === 1, 'step 2 hint lights Sword');
  // A wrong move is refused.
  await page.click('#tray .die[data-d="3"]');
  await page.click('#gear .eq[data-c="0"]');
  check((await page.textContent('#msg')).startsWith('Follow the hint') && await page.evaluate(() => window.__dice.tut().fight.hp) === 12, 'a move off the script is refused');
  await page.click('#tray .die[data-d="3"]');
  // Step 2 by drag, step 3 and 4 by tap-tap.
  await drag(page, '#tray .die[data-d="0"]', '#gear .eq[data-c="0"]');
  check(await page.evaluate(() => window.__dice.tut().fight.hp) === 7, 'drag the 5 onto Sword: 12 -> 7');
  await page.click('#tray .die[data-d="1"]');
  check(await page.locator('#tray .die.lift').count() === 1 && await page.locator('#gear .eq.target').count() >= 1, 'tap lifts a die; fitting cards light up');
  await page.click('#gear .eq[data-c="1"]');
  check((await page.textContent('#me-block-n')) === 'Block 3', 'tap-tap the 3 onto Shield: Block 3');
  await page.click('#tray .die[data-d="2"]');
  await page.click('#gear .eq[data-c="3"]');
  check((await page.textContent('#foe-fx')).includes('Burn 2'), 'the 6 on Torch: Burn 2');
  check((await page.textContent('#msg')).includes('End turn'), 'step 5: End turn');
  await page.click('#end');
  check(await page.evaluate(() => window.__dice.tut().fight.hp) === 5 && await page.evaluate(() => window.__dice.tut().hp) === 24, 'end turn: burn 2, the swing blocked');
  await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="2"]');
  check(await page.locator('#gear .eq[data-c="2"] .slot.two .v').count() === 2, 'Cleaver shows the two halves');
  const two = await page.evaluate(() => window.__dice.tut().fight.dice.findIndex((x) => x.on < 0 && x.v === 2));
  await page.click(`#tray .die[data-d="${two}"]`); await page.click('#gear .eq[data-c="1"]');
  await page.click('#tray .die[data-d="1"]'); await page.click('#gear .eq[data-c="0"]');
  await page.waitForSelector('#tutdone.on');
  check((await page.textContent('#tut-go')) === 'Start my run' && await page.evaluate(() => localStorage.getItem('og.dice.tut.v1')) === '1', 'practice won; marked done; Start my run');
  await page.click('#tut-go');
  await page.waitForSelector('#map.on');
  let s = await S();
  check(/^R-\d{5}$/.test(s.code) && s.floor === 1 && s.at === -1, 'the run starts on its code: ' + s.code);
  check(!(await page.evaluate(() => !!window.__dice.tut())), 'practice state gone');

  // ---- map ----
  check(await page.locator('#fmap .node').count() === 9 && await page.locator('#fmap .node.can').count() === 1, 'map: 9 rooms, the start one open');
  check((await page.textContent('#go')).startsWith('Fight:'), 'map button names the first fight: ' + (await page.textContent('#go')).trim());
  await sleep(2000);
  await shot('dice-2-map-light-390');
  await page.click('#go');
  await page.waitForSelector('#fight.on');
  s = await S();
  check(s.phase === 'fight' && (await page.textContent('#st-code')) === s.code && (await page.textContent('#st-v')) === '1', 'fight: code and Turn 1 in the status row');
  check((await page.textContent('#intent-t')).startsWith('Next: '), 'the intent shows: ' + await page.textContent('#intent-t'));
  check(await page.$eval('#foe-art', (s) => s.querySelectorAll('path').length > 3), 'the foe sketch is drawn');
  // A die that does not fit says why.
  const bad = await page.evaluate(() => { const s = window.__dice.get(); for (let d = 0; d < s.fight.dice.length; d++) for (let c = 0; c < s.gear.length; c++) if (Dice.why(s, d, c)) return [d, c]; return null; });
  if (bad) {
    await page.click(`#tray .die[data-d="${bad[0]}"]`);
    await page.click(`#gear .eq[data-c="${bad[1]}"]`);
    check((await page.getAttribute('#msg', 'class')).includes('spot') && /takes|used/.test(await page.textContent('#msg')), 'a die on the wrong card: a red line says why');
    await page.click(`#tray .die[data-d="${bad[0]}"]`);
  }
  // Reload mid-fight: same dice back.
  const dice1 = (await S()).fight.dice;
  await page.reload();
  await page.waitForSelector('#fight.on', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'reload mid-fight: back paused');
  await page.click('#resume');
  check(JSON.stringify((await S()).fight.dice) === JSON.stringify(dice1), 'reload mid-fight: the same fight and dice');
  // Same code in another browser: the same dice.
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();
  p2.on('dialog', (d) => d.accept());
  await p2.goto(GAME);
  await p2.evaluate(() => localStorage.setItem('og.dice.tut.v1', '1'));
  await p2.fill('#code-in', s.code.toLowerCase());
  await p2.click('#codeform button');
  await p2.waitForSelector('#map.on');
  await p2.click('#go');
  await p2.waitForSelector('#fight.on');
  check(JSON.stringify(await p2.evaluate(() => window.__dice.get().fight.dice)) === JSON.stringify(dice1), 'same code on another phone: the same first dice');
  await ctx2.close();
  // Pause hides the fight.
  await page.click('#pause');
  check(await page.isVisible('#pause-ov') && !(await page.isVisible('#gear')) && !(await page.isVisible('#tray')), 'Pause hides the gear and dice');
  await page.reload();
  check(await page.isVisible('#pause-ov'), 'paused after a reload');
  await page.click('#resume');
  check(await page.isVisible('#gear'), 'Resume shows the fight');
  await shot('dice-3-play-light-390');

  // ---- play the fight through the page ----
  await playFight(page);
  s = await S();
  check(s.phase === 'reward' || s.phase === 'over', 'the first fight ends: ' + s.phase);
  if (s.phase === 'reward') {
    check(await page.locator('#picks .pick').count() === 3 && (await page.textContent('#pk-banner')).includes('beaten'), 'reward: banner and 3 picks');
    check(await page.isDisabled('#take'), 'Take waits for a pick');
    await page.click('#picks .pick >> nth=0');
    check(await page.getAttribute('#picks .pick >> nth=0', 'aria-pressed') === 'true' && !(await page.isDisabled('#take')), 'a pick lights up; Take is on');
    await shot('dice-4-reward-light-390');
    const before = (await S()).gear.length + (await S()).maxHp + (await S()).hp;
    await page.click('#take');
    await page.waitForSelector('#map.on');
    s = await S();
    check(s.gear.length + s.maxHp + s.hp !== before || s.gear.some((g) => g.up), 'the pick is taken');
    check(await page.locator('#fmap .node.can').count() === 2 && await page.locator('#fmap .node.done, #fmap .node.here').count() >= 1, 'map: two rooms open next, the start one done');
  }

  // ---- Exit + Continue ----
  await page.click('header a[data-exit]');
  await page.waitForURL(BASE);
  const cont = await page.evaluate(() => Menu.inProgress().map((x) => x.game.id + ' ' + x.info.code + ' ' + x.info.time));
  check(cont[0] === 'dice ' + s.code + ' Floor 1', 'menu Continue: ' + cont[0]);
  await page.goto(GAME);
  await page.waitForSelector('#map.on', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'back from the menu: the run is there, paused');
  await page.click('#pz-cover');
  check(await page.isVisible('#continue') && (await page.textContent('#continue-sub')).includes(s.code), 'Start screen keeps the run: Continue ' + s.code);
  await page.click('#continue');
  await page.waitForSelector('#map.on');

  // ---- a run to its end: walk on, then lose on purpose ----
  for (let i = 0; i < 6 && (await S()).phase !== 'over'; i++) {
    const ph = (await S()).phase;
    if (ph === 'map') { await page.click('#fmap .node.can >> nth=0'); await page.click('#go'); }
    else if (ph === 'fight') {
      await page.evaluate(() => { window.__dice.get().hp = 1; window.__dice.get().fight.pBlock = 0; });
      await page.evaluate(() => { const f = window.__dice.get().fight; f.step = Dice.FOES[f.foe].moves.findIndex((m) => m.k === 'hit'); f.stun = false; });
      await page.click('#end');
    } else { await page.click('#picks .pick >> nth=0'); if (!(await page.isDisabled('#take'))) await page.click('#take'); else await page.click('#pass'); }
    await sleep(100);
  }
  s = await S();
  check(s.phase === 'over' && await page.isVisible('#over.on'), 'run over screen');
  check((await page.textContent('#ov-banner')).startsWith('Run lost') && (await page.textContent('#ov-score')) === s.over.score.toLocaleString('en-US'), 'banner Run lost and the score ' + s.over.score);
  const share = await page.textContent('#sharebox');
  check(share.startsWith('Dice Dungeon\nCode ' + s.code + '\nLost on floor 1'), 'share text: ' + share.replace(/\n/g, ' | '));
  check(await page.locator('#versus tr.me').count() === 1, 'On this code: your row');
  const st = await page.evaluate(() => Stats.summary('dice'));
  check(st.played === 1 && st.won === 0 && st.best.all.score === s.over.score, 'Stats: 1 run, best score');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.dice.v1')).phase) === 'over', 'a finished run is saved as over (the menu shows no Continue for it)');
  // Paste a result.
  await page.click('#paste');
  await page.fill('#paste-in', 'hi\nDice Dungeon\nCode R-99999\nWon \u00b7 2,000 points \u00b7 20:00');
  await page.click('#pastebox button[type="submit"]');
  check((await page.textContent('#paste-err')).includes('R-99999'), 'a result for another code is refused');
  const theirs = 'Dice Dungeon\nCode ' + s.code + '\nLost on floor 2 \u00b7 1,234 points \u00b7 18:02\nRooms \u25a0';
  await page.fill('#paste-in', theirs);
  await page.click('#pastebox button[type="submit"]');
  const rows = await page.$$eval('#versus tr', (t) => t.map((r) => r.textContent));
  check(rows.length === 2 && rows[0].includes('Pasted 1') && rows[0].includes('1,234') && rows[0].includes('18:02'), 'Paste a result fills On this code (further first): ' + rows.join(' / '));
  await page.click('#paste'); await page.fill('#paste-in', theirs); await page.click('#pastebox button[type="submit"]');
  check((await page.textContent('#paste-err')).includes('already'), 'the same result twice is kept once');
  await page.click('#paste-x');
  await shot('dice-5-end-light-390', true);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await shot('dice-5-end-dark-390', true);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));

  // ---- Daily ----
  await page.click('#tocover');
  await page.click('#daily');
  await page.waitForSelector('#map.on');
  s = await S();
  check(s.code === today && s.daily && await page.isVisible('#daily-tag'), 'Daily starts ' + today + ' with the Daily tag');
  await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-2-map-dark-390');
  await page.click('#go'); await page.waitForSelector('#fight.on');
  await shot('dice-3-play-dark-390');
  // Lift a die for the screenshot of a lit card.
  await page.click('#tray .die[data-d="1"]');
  await shot('dice-3-play-lift-dark-390');
  await theme('light'); await page.reload(); await page.click('#resume');
  await page.click('#tray .die[data-d="1"]');
  await shot('dice-3-play-lift-light-390');
  await page.click('#tray .die[data-d="1"]');
  // Reward screen in dark.
  await page.evaluate(() => { window.__dice.get().fight.hp = 1; });
  await page.evaluate(() => { const s = window.__dice.get(); s.fight.dice.forEach((x) => { x.on = -1; }); s.fight.uses = {}; });
  await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
  await page.waitForSelector('#pick.on');
  await page.click('#picks .pick >> nth=1');
  await theme('dark'); await page.reload(); await page.click('#resume'); await page.click('#picks .pick >> nth=1'); await shot('dice-4-reward-dark-390');
  await theme('light');

  // ---- How to play: replay the practice ----
  await page.goto(GAME);
  await page.click('#pz-cover');
  await page.click('#howto summary');
  check((await page.textContent('#howto')).includes('Cleaver') && await page.locator('#howto .guide li').count() === 5, 'How to play: 5 picture steps and the gear table');
  await page.click('#practice');
  await page.waitForSelector('#fight.on');
  check(await page.evaluate(() => !!window.__dice.tut()), 'Practice fight replays from How to play');
  await page.click('#skip');
  await page.waitForSelector('#cover.on');
  check(await page.isVisible('#continue'), 'Skip goes back to the cover; the Daily run is still there');

  // ---- 320 px ----
  const small = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const sp = await small.newPage();
  sp.on('pageerror', (e) => errors.push(String(e)));
  sp.on('dialog', (d) => d.accept());
  await sp.goto(GAME);
  await sp.evaluate(() => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
  await sp.fill('#code-in', 'R-48213'); await sp.click('#codeform button');
  await sp.waitForSelector('#map.on');
  await sp.tap('#go');
  await sp.waitForSelector('#fight.on');
  const fit = await sp.evaluate(() => {
    const tr = document.getElementById('trayrow').getBoundingClientRect(), end = document.getElementById('end').getBoundingClientRect();
    const die = document.querySelector('#tray .die').getBoundingClientRect();
    return { sw: document.documentElement.scrollWidth, tb: tr.bottom, h: innerHeight, endTop: end.top, trTop: tr.top, die: die.width, endW: end.width };
  });
  check(fit.sw <= 320, '320 px: no sideways scroll (' + fit.sw + ')');
  check(fit.tb <= fit.h + 2 && fit.endTop >= fit.trTop, '320 px: the dice row and End turn stay on screen together ' + JSON.stringify(fit));
  check(Math.round(fit.die) === 40 && fit.endW >= 44, '320 px: dice 40 px, End turn >= 44 px');
  // Tap-tap with touch at 320.
  const fs1 = await sp.evaluate(() => window.__dice.get().fight.hp);
  const pair = await sp.evaluate(() => { const s = window.__dice.get(); return [0, s.gear.findIndex((g) => g.id === 'sword')]; });
  await sp.tap(`#tray .die[data-d="${pair[0]}"]`); await sp.tap(`#gear .eq[data-c="${pair[1]}"]`);
  check(await sp.evaluate(() => window.__dice.get().fight.hp) < fs1, '320 px: tap-tap a die onto Sword hits');
  if (SHOTS) {
    await sp.screenshot({ path: path.join(SHOTS, 'dice-3-play-light-320.png') });
    await sp.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
    await sp.reload(); await sp.tap('#resume');
    await sp.screenshot({ path: path.join(SHOTS, 'dice-3-play-dark-320.png') });
  }
  await small.close();

  // ---- requests ----
  const external = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:'));
  check(external.length === 0, '0 external requests' + (external.length ? ': ' + external.slice(0, 3) : ''));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const pre = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const notPre = [...requested].filter((u) => u.startsWith(BASE) && !u.endsWith('/sw.js') && !pre.includes(u.split('?')[0]) && u.includes('/games/dice/'));
  check(notPre.length === 0, 'every Dice Dungeon file is precached' + (notPre.length ? ': ' + notPre : ''));

  // ---- offline ----
  server.kill();
  await context.setOffline(true);
  await page.goto(GAME);
  await page.waitForSelector('#cover.on, #map.on, #fight.on, #pick.on', { state: 'attached' });
  check(await page.evaluate(() => !!(window.Dice && window.Run && window.DiceArt && window.rough)), 'offline: the game and js/run.js load from the cache');
  if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
  await page.click('#new');
  await page.waitForSelector('#map.on');
  await page.click('#go');
  await page.waitForSelector('#fight.on');
  check((await page.locator('#tray .die').count()) >= 1, 'offline: a new run starts and rolls');
  await context.setOffline(false);

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
