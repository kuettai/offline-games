// Browser test for Pip Farm. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-pipfarm.js [outDir]
// Categories card, the 6 lock and the guards' headland (v1.209.0), chores (v1.206.0: a plot tap rolls its die, Tended, the can, the farmer; at 390, 320 and 844 wide),
// tap + Space, shop, the harvest while open (one a minute, the ring), time away (Welcome back, 8 h cap),
// pause (nothing grows, survives a reload), goals, replant + Stats, reduced motion, Exit, 390 and 320 px,
// light only, the farm scene (crops, buildings that jump to their panel, the fx loop asleep when idle), offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipfarm');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipfarm.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipfarm/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { context, page };
  }
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const ui = (page) => page.evaluate(() => JSON.parse(PipFarm.toSave(PipFarm.ui.s)));
  // Write a save, then reload the game page so it opens from it.
  async function openWith(page, mk) {
    await page.evaluate(([k, src]) => {
      const s = PipFarm.fresh();
      // v1.189.0: these checks are about the core farm, so no daily quests (a set for a far day) and no farm events.
      // The depth parts have their own test (tests/e2e-pipfarm-depth.js).
      s.dq.day = '9999-12-31'; s.dq.list = []; s.ev.on = false;
      (new Function('s', 'P', src))(s, PipFarm);
      localStorage.setItem(k, PipFarm.toSave(s));
      // The page saves on its way out (hidden): keep this save instead.
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, v) { if (key !== k) set.call(this, key, v); };
    }, [KEY, mk]);
    await page.reload();
    await page.waitForSelector('#field .plot');
  }
  // v1.206.0: a tap goes to one plot (a chore). Scrolls it into view; force: a panel may cover it.
  const tapField = (page, i) => page.locator('#field .plot').nth(i || 0).click({ force: true });

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    // v1.200.0 Home: the Recently updated strip may link Pip Farm too; My games is the card list.
    check(await page.locator('#mine-list a[href="games/pipfarm/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/pipfarm/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Pip Farm') && await card.locator('svg').count() > 0,
      'Categories has a Pip Farm card with its icon');
    await page.goto(GAME + 'index.html');
    await page.waitForSelector('#field');
    await page.goto(GAME);
    await page.waitForSelector('#field .plot');
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- first look: one die, 11 empty plots, no panel ----
    check(await page.locator('#field .die').count() === 1 && await page.locator('#field .gap').count() === 11, 'a new field: one die, 11 empty plots');
    check(await page.isHidden('#panel') && (await page.textContent('#pips')) === '0', 'no panel, 0 pips');
    check((await page.textContent('#msg')).includes('Tap a plot'), 'says to tap a plot');
    check(await page.locator('#shop .up').count() === 6, 'shop: 6 upgrades');
    check(await page.isDisabled('button[data-buy="dice"]'), 'cannot buy a die with 0 pips');
    await page.screenshot({ path: path.join(OUT, 'start-390.png') });

    // FARM-1: the first chores show a pick of Tend / Water / Weed (Tend on), gone after 3 chores.
    check(await page.isVisible('#chore-pick') && await page.getAttribute('#chore-pick [data-kind="tend"]', 'aria-pressed') === 'true' &&
      (await page.textContent('#pick-n')).includes('3 left'), 'FARM-1: a new farm picks its first 3 chores, Tend on');
    await page.click('#chore-pick [data-kind="water"]');
    check(await page.getAttribute('#chore-pick [data-kind="water"]', 'aria-pressed') === 'true' && (await page.textContent('#msg')).includes('rolls again'), 'FARM-1: Water picked, the line says what it does');
    await page.click('#chore-pick [data-kind="tend"]');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    // ---- tap and Space roll ----
    await tapField(page);
    let s = await saved(page);
    const v0 = s.faces[0];
    check(s.rolls === 1 && s.chores === 1 && s.pips === v0 && (await page.textContent('#pips')) === String(v0), 'a plot tap is a chore: rolls its die, pips = the face ' + v0);
    check((await page.textContent('#msg')).includes('+' + v0), 'the roll is shown: +' + v0);
    await page.waitForTimeout(400);
    await page.keyboard.press(' ');
    s = await saved(page);
    check(s.rolls === 2, 'Space tends the next plot (no harvest yet: no rest)');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const f = document.querySelector('#field .plot .die'); for (let i = 0; i < 2; i++) f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); });
    check((await saved(page)).rolls === 3, 'two quick taps: the second waits for the dice to settle');
    check(await page.isHidden('#chore-pick'), 'FARM-1: after 3 chores the pick is gone (every tap is Tend)');

    // ---- chores at 390, 320 and 844 wide: the farmer, the pay, Tended into the harvest, the can rest, event taps ----
    for (const W of [390, 320, 844]) {
      const { context: cc, page: pc } = await newPage(W, { viewport: { width: W, height: W > 800 ? 390 : W === 320 ? 568 : 844 } });
      await pc.goto(GAME); await pc.waitForSelector('#field .plot');
      await openWith(pc, 's.lv.dice = 3; s.lv.auto = 4; s.faces = [1, 2, 3, 4]; s.life = 10; s.pips = 0; s.at = Date.now(); s.goals = P.GOALS.map((g) => g.id);');
      await pc.evaluate(() => { window.__r = []; PipFarm.ui.on('roll', (r) => window.__r.push(r)); });
      await tapField(pc, 1);
      let c = await ui(pc);
      const ch = await pc.evaluate(() => window.__r[0]);
      check(c.chores === 1 && ch.chore === 1 && c.pips === ch.pay && c.faces[1] === ch.faces[1], W + ' px: a chore on plot 2 pays its roll right away (+' + ch.pay + ')');
      // v1.221.0: Tend adds 1 (a 2 is a 3), never a roll; the die shows a +1 and its new pip pops
      check(c.faces[1] === 3 && await pc.locator('#field .plot').nth(1).locator('.plus1').count() === 1 && await pc.locator('#field .plot').nth(1).locator('.die i.n').count() === 1 &&
        /Tended 2 \u2192 3: \+/.test(await pc.textContent('#msg')), W + ' px: Tend makes the 2 a 3, with a +1: ' + (await pc.textContent('#msg')));
      check(await pc.evaluate(() => PipFarm.fx.running && PipFarm.fx.alive >= 1), W + ' px: the farmer runs over (fx awake)');
      check(await pc.locator('#field .plot').nth(1).locator('.tend').count() === 1 && await pc.locator('#field .plot').nth(1).locator('.can').count() === 1, W + ' px: plot 2 is Tended, its can fills');
      await pc.screenshot({ path: path.join(OUT, 'chore-' + W + '.png') });
      await pc.waitForTimeout(400);
      await tapField(pc, 1);
      check((await ui(pc)).chores === 1 && /can is filling|Locked 6/.test(await pc.textContent('#msg')), W + ' px: the rest blocks a second tap on plot 2');
      await pc.waitForTimeout(400);
      await pc.click('#roll');
      check((await ui(pc)).chores === 2 && await pc.locator('#field .tend').count() === 2, W + ' px: Tend works on the next ready plot');
      // the next harvest carries the Tended plots, then the marks clear
      await pc.evaluate(() => { PipFarm.ui.s.at -= 60000; });
      await pc.waitForFunction(() => window.__r.some((r) => r.harvest), null, { timeout: 3000 }).catch(() => {});
      const hv = await pc.evaluate(() => window.__r.find((r) => r.harvest));
      check(hv && hv.tended === 2 && hv.n === Math.floor(await pc.evaluate(() => PipFarm.harvestRolls(PipFarm.ui.s))) && (await pc.textContent('#msg')).includes('2 tended'), W + ' px: the harvest pays the 2 Tended plots (+20% of their share) ' + JSON.stringify(hv && { n: hv.n, tended: hv.tended }) + ' ' + (await pc.textContent('#msg')));
      check(await pc.locator('#field .tend').count() === 0, W + ' px: Tended marks clear after the harvest');
      // v1.209.0 the 6 lock: a 6 on show has a lock and takes no chore; a chore's 6 is kept (gold); Tend skips 6s
      await pc.evaluate(() => { const s = PipFarm.ui.s; s.faces[3] = 6; s.faces[0] = 1; s.cd = {}; PipFarm.ui.drawAll(); });
      check(await pc.locator('#field .plot').nth(3).locator('.lk').count() === 1, W + ' px: a 6 on show has a lock');
      const l0 = (await ui(pc)).chores;
      await pc.waitForTimeout(400);
      await tapField(pc, 3);
      check((await ui(pc)).chores === l0 && (await pc.textContent('#msg')).includes('Locked 6'), W + ' px: a locked 6 takes no chore: ' + (await pc.textContent('#msg')));
      await pc.waitForTimeout(400);
      await pc.evaluate(() => { const s = PipFarm.ui.s; s.faces[0] = 5; PipFarm.ui.chore(0); });
      check(await pc.locator('#field .plot.kept').count() === 1 && (await pc.textContent('#msg')).includes('Kept 6') && (await ui(pc)).faces[0] === 6, W + ' px: Tend on a 5 makes a 6 and keeps it (gold lock)');
      check(await pc.evaluate(() => { const s = PipFarm.ui.s, i = PipFarm.nextChore(s, Date.now()); return i < 0 || s.faces[i] !== 6; }), W + ' px: Tend skips the 6s');
      // the guards stand on the headland, clear of the plots; the fence runs under the field (Lv 2)
      await pc.evaluate(() => { const s = PipFarm.ui.s; s.guard = { scare: 3, fence: 2, barrel: 3 }; PipFarm.ui.drawAll(); });
      const gb = await pc.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect(), f = r('field'), h = r('headland');
        const sc = r('g-scare'), ba = r('g-barrel'), fe = r('fence'), w = document.documentElement.scrollWidth;
        return { ok: sc.height >= 40 && ba.height >= 36 && sc.bottom <= f.top + 1 && ba.bottom <= f.top + 1 && sc.top >= h.top - 1 && fe.height >= 20 && fe.top >= f.bottom - 6 && w <= innerWidth,
          sc: Math.round(sc.height), ba: Math.round(ba.height), fe: Math.round(fe.height), plotH: Math.round(document.querySelector('#field .plot').getBoundingClientRect().height) };
      });
      check(gb.ok, W + ' px: guards on the headland, fence under the field ' + JSON.stringify(gb));
      await pc.screenshot({ path: path.join(OUT, 'lock-' + W + '.png') });
      await pc.evaluate(() => { const s = PipFarm.ui.s; s.faces = s.faces.map((v) => (v === 6 ? 1 : v)); s.keep = {}; PipFarm.ui.drawAll(); });
      // event taps keep working and never rest: crows on plot 3
      await pc.evaluate(() => { const s = PipFarm.ui.s; s.ev.on = true; s.lv.dice = 3; s.faces[2] = 1; const rt = PipFarm.evUi.rt; rt.cur = { kind: 'crows', plots: [2], hits: {}, left: 20000, warn: 20000 }; PipFarm.ui.drawAll(); });
      const e0 = await ui(pc);
      await tapField(pc, 2);
      const e1 = await ui(pc);
      check(e1.chores === e0.chores && e1.acorns === e0.acorns + (await pc.evaluate(() => PipFarm.ui.s.wx === 'wind' ? 2 : 1)), W + ' px: a tap on the crows shoos them (no chore)');
      await pc.waitForTimeout(400);
      await tapField(pc, 2);
      check((await ui(pc)).chores === e0.chores + 1, W + ' px: then the plot takes a chore at once (event taps do not rest it)');
      const tb = await pc.evaluate(() => Math.min(...[...document.querySelectorAll('#field .plot')].map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); })));
      check(tb >= 44, W + ' px: plots at least 44 px (' + tb.toFixed(0) + ')');
      await cc.close();
    }

    // ---- shop ----
    await openWith(page, 's.pips = 2000; s.life = 2000; s.field = 2000; s.at = Date.now();');
    check(!(await page.isDisabled('button[data-buy="dice"]')), 'can buy a die with 2K pips');
    await page.click('button[data-buy="dice"]');
    s = await saved(page);
    check(s.lv.dice === 1 && s.pips === 1990 && await page.locator('#field .die').count() === 2, 'More dice: 2 dice, 10 pips spent');
    check((await page.textContent('.up[data-id="dice"] .what')).includes('2 dice'), 'shop row says 2 dice');
    await page.click('button[data-buy="pair"]');
    s = await saved(page);
    check(s.lv.pair === 1 && s.pips === 1590, 'Twin rows bought for 400');
    check((await page.textContent('#goals-sum')).startsWith(s.goals.length + ' of 19'), 'goals count shown');

    // ---- the harvest while open: one a minute, every roll for real, the ring counts down ----
    await openWith(page, 's.lv.dice = 2; s.lv.auto = 8; s.faces = [1, 2, 3]; s.life = 10; s.at = Date.now() - 59000;');
    const hn = await page.evaluate(() => PipFarm.harvestRolls(PipFarm.ui.s));
    check(await page.isVisible('#auto') && (await page.textContent('#auto-text')).includes('Harvest: ' + hn + ' rolls each minute'), 'harvest row: ' + hn + ' rolls each minute');
    check((await page.textContent('.up[data-id="auto"] .what')).includes('Harvest size'), 'the shop row is Harvest size');
    check(await page.evaluate(() => getComputedStyle(document.getElementById('auto-fill')).animationName === 'pf-count' && !document.querySelector('.auto-ring').hidden), 'the countdown ring runs');
    const r0 = (await saved(page)).rolls;
    await page.waitForTimeout(1600);
    const r1 = (await saved(page)).rolls;
    check(r1 - r0 === Math.floor(hn), 'one harvest after a minute: ' + (r1 - r0) + ' rolls');
    check(/Harvest: \+|Goal done/.test(await page.textContent('#msg')), 'the harvest is shown as one number (or a goal)');
    check(await page.evaluate(() => document.getElementById('field').classList.contains('wave')), 'the harvest wave plays');
    await page.waitForTimeout(1500);
    check((await saved(page)).rolls === r1, 'then quiet: no more rolls in the minute');

    // ---- pause: nothing grows, kept over a reload ----
    await page.click('#pause');
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Resting', 'Pause: Resting panel');
    check(await page.isDisabled('#roll'), 'Roll is off while resting');
    const rp = (await saved(page)).rolls;
    await page.waitForTimeout(2600);
    await tapField(page);
    check((await saved(page)).rolls === rp, 'resting: no auto roll and no tap roll');
    s = await saved(page);
    check(s.paused === true, 'saved resting');
    await page.evaluate((k) => { const o = JSON.parse(localStorage.getItem(k)); o.at = Date.now() - 3600 * 1000; localStorage.setItem(k, JSON.stringify(o)); }, KEY);
    const pipsPaused = (await saved(page)).pips;
    await page.reload();
    await page.waitForSelector('#field .plot');
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Resting', 'reload: still resting');
    check((await saved(page)).pips === pipsPaused, 'reload while resting: no time-away pips');
    await page.keyboard.press('Escape');
    check(await page.isHidden('#panel') && (await saved(page)).paused === false, 'Esc resumes');
    await page.keyboard.press('p');
    check((await saved(page)).paused === true, 'P pauses');
    await page.click('#go');
    check((await saved(page)).paused === false && !(await page.isDisabled('#roll')), 'Resume button');

    // ---- time away: paid from the saved time, Welcome back ----
    await openWith(page, 's.lv.dice = 3; s.lv.auto = 4; s.life = 500; s.pips = 100; s.at = Date.now() - 3 * 3600 * 1000;');
    s = await saved(page);
    // Today's weather counts (Rain: harvests 10% bigger), so the rolls come from the page's own harvestRolls.
    const [want, wantRolls] = await page.evaluate(() => { const t = PipFarm.fresh(); t.lv.dice = 3; t.lv.auto = 4; t.wx = PipFarm.ui.s.wx; const n = Math.floor(180 * PipFarm.harvestRolls(t) + 1e-9); return [Math.floor(n * PipFarm.expected(t)), n]; });
    check(await page.isVisible('#panel') && (await page.textContent('#pn-title')) === 'Welcome back', 'Welcome back panel after 3 h');
    const txt = await page.textContent('#pn-text');
    check(txt.includes('3 h') && txt.includes('180 harvests') && txt.includes(wantRolls.toLocaleString('en-US') + ' rolls'), 'says the time away, the harvests and the rolls: ' + txt);
    check(Math.abs(s.pips - 100 - want) <= 1, 'time away pays harvest rolls x the average: ' + (s.pips - 100) + ' vs ' + want);
    await page.screenshot({ path: path.join(OUT, 'away-390.png') });
    await page.click('#go');
    check(await page.isHidden('#panel'), 'Collect closes the panel');
    await openWith(page, 's.lv.auto = 1; s.life = 5; s.at = Date.now() - 30 * 3600 * 1000;');
    check((await page.textContent('#pn-text')).includes('8 h at most') && (await saved(page)).rolls === 0, 'away 30 h: paid for 8 h at most');
    const rolls8 = await page.evaluate(() => Math.floor(480 * PipFarm.harvestRolls(PipFarm.ui.s) + 1e-9).toLocaleString('en-US'));
    check((await page.textContent('#pn-text')).includes(rolls8 + ' rolls'), '8 h of harvests at 6 rolls (10% more in Rain): ' + rolls8 + ' rolls');
    await page.click('#go');
    await openWith(page, 's.life = 5; s.at = Date.now() + 3600 * 1000;');
    check(await page.isHidden('#panel') && (await saved(page)).pips === 0, 'clock set back: nothing paid, no panel');

    // ---- replant ----
    await openWith(page, 's.lv.dice = 6; s.lv.soil = 4; s.pips = 2e6; s.field = 1.2e6; s.life = 3e6; s.at = Date.now();');
    check((await page.textContent('#rp')).includes('Replant for 1 seed') && !(await page.isDisabled('#rp')), 'Replant for 1 seed');
    await page.click('#rp');
    check((await page.textContent('#pn-title')) === 'Replant?' && await page.isVisible('#no'), 'Replant asks first');
    await page.click('#no');
    check(await page.isHidden('#panel') && (await saved(page)).lv.dice === 6, 'Keep growing: nothing lost');
    await page.click('#rp');
    await page.click('#go');
    s = await saved(page);
    check(s.seeds === 1 && s.replants === 1 && s.lv.dice === 0 && s.pips === 0 && s.life === 3e6, 'replanted: 1 seed, one die, pips reset, life kept');
    check(await page.locator('#field .die').count() === 1, 'the field is back to one die');
    check((await page.textContent('#bonus')) === '+' + (10 + s.goals.length * 5) + '%', 'bonus shows seeds and goals');
    const st = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.pipfarm);
    check(st && st.played === 1 && st.sums.seeds === 1 && st.best.all.score === 1.2e6, 'Stats: 1 replant, 1 seed, best field 1.2M');
    await page.click('#goals summary');
    check(await page.locator('#goal-list li').count() === 19 && await page.locator('#goal-list li.done').count() === s.goals.length, 'goal list with ticks');
    await page.screenshot({ path: path.join(OUT, 'replant-390.png'), fullPage: true });

    // ---- Exit: saved, not resting ----
    await tapField(page);
    await page.click('a[data-exit]');
    await page.waitForURL((u) => !u.pathname.includes('games/pipfarm'), { timeout: 5000 }).catch(() => {});
    check(!page.url().includes('games/pipfarm'), 'Exit opens the menu');
    s = await saved(page);
    check(s.rolls >= 1 && s.paused === false && s.at > 0, 'Exit saves (not resting, so time away counts)');
    await page.waitForSelector('.continue, #continue, [data-continue]', { timeout: 3000 }).catch(() => {});
    check((await page.textContent('body')).includes('Pip Farm'), 'menu shows Pip Farm in Continue');
    await context.close();

    // ---- reduced motion: no tumble, no wave, no ring, no farmer: only the numbers ----
    {
      const { context: c2, page: p2 } = await newPage(390, { reducedMotion: 'reduce' });
      await p2.goto(GAME);
      await p2.waitForSelector('#field .plot');
      await openWith(p2, 's.lv.auto = 8; s.life = 5; s.faces = [1]; s.at = Date.now(); s.goals = P.GOALS.map((g) => g.id);');
      await tapField(p2);
      check(await p2.evaluate(() => !document.getElementById('field').classList.contains('rolled') &&
        [...document.querySelectorAll('#field .die')].every((d) => getComputedStyle(d).animationName === 'none')), 'reduced motion: a chore does not tumble the die');
      check(await p2.evaluate(() => document.querySelector('.auto-ring').hidden) && await p2.isVisible('#auto-text'), 'reduced motion: no ring, the text stays');
      check(/Tended \d \u2192 \d: \+|Kept 6! \+/.test(await p2.textContent('#msg')), 'reduced motion: the chore shows its number');
      check(await p2.evaluate(() => { const e = document.querySelector('#field .plus1'); return !e || getComputedStyle(e).display === 'none'; }), 'reduced motion: no +1 float (the words say it)');
      // v1.221.0: a buy that puts a thing out says so, with no pop
      await p2.evaluate(() => { const s = PipFarm.ui.s; s.pips = 1e9; PipFarm.ui.drawAll(); document.querySelector('button[data-buy="lucky"]').click(); });
      await p2.waitForTimeout(100);
      check(await p2.locator('[data-prop="shoe"]').count() === 1 && await p2.locator('.pr-new').count() === 0 && (await p2.textContent('#msg')).includes('New on the farm: Horseshoe'),
        'reduced motion: Lucky 6 Lv 1 hangs a Horseshoe on the Barn with no pop, and says so: ' + (await p2.textContent('#msg')) + ' ' + (await p2.locator('[data-prop]').count()));
      await p2.evaluate(() => { PipFarm.ui.s.at -= 60000; });
      await p2.waitForTimeout(600);
      check(await p2.evaluate(() => !document.getElementById('field').classList.contains('wave')) && (await p2.textContent('#msg')).includes('Harvest: +'), 'reduced motion: no harvest wave, only the number: ' + (await p2.textContent('#msg')));
      // v1.205.0: no payout pop and the frame loop never runs; crops do not pop.
      await p2.waitForTimeout(120);
      check(await p2.evaluate(() => PipFarm.fx.alive === 0 && !PipFarm.fx.running &&
        getComputedStyle(document.querySelector('#field .crop')).animationName === 'none'), 'reduced motion: no fx, the loop sleeps, crops still');
      await c2.close();
    }

    // ---- the scene (v1.205.0): a chore sends the farmer, the loop sleeps when idle; buildings jump to their panel; sky drawn ----
    {
      const { context: c5, page: p5 } = await newPage(390);
      await p5.goto(GAME);
      await p5.waitForSelector('#field .plot');
      await openWith(p5, 's.lv.dice = 6; s.life = 5; s.pips = 50; s.at = Date.now();');
      await tapField(p5);
      check(await p5.evaluate(() => PipFarm.fx.alive >= 1 && PipFarm.fx.running), 'scene: a chore sends the farmer and a pop, the loop wakes');
      await p5.waitForTimeout(1300);
      check(await p5.evaluate(() => PipFarm.fx.alive === 0 && !PipFarm.fx.running), 'scene: idle, the loop sleeps');
      check(await p5.evaluate(() => { const c = document.getElementById('sky'); return c.width > 0 && !!c.dataset.band; }), 'scene: the sky is drawn');
      const soil = await p5.evaluate(() => document.getElementById('field').dataset.soil);
      check(soil === '0', 'scene: Rich soil Lv 0 is sandy soil (' + soil + ')');
      for (const [b, sec] of [['#b-barn', '#shop-sec'], ['#b-board', '#today-sec'], ['#b-stall', '#stall-sec'], ['#b-mail', '#trade-sec']]) {
        await p5.evaluate(() => scrollTo(0, 0));
        await p5.click(b);
        await p5.waitForTimeout(700);
        const ok = await p5.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && document.activeElement === document.querySelector(q + ' h2'); }, sec);
        check(ok, 'scene: ' + b + ' jumps to ' + sec + ' and focuses its heading');
      }
      check(await p5.evaluate(() => !document.getElementById('b-barn-dot').hidden), 'scene: the barn dot shows when a row can be bought');
      await c5.close();
    }

    // ---- v1.221.0 farm props: a thing per shop level, on the headland, the buildings and the fence; never on a plot ----
    for (const W of [390, 320]) {
      const { context: c6, page: p6 } = await newPage(W, { viewport: { width: W, height: 740 } });
      await p6.goto(GAME); await p6.waitForSelector('#field .plot');
      const LV = { low: [{ dice: 3, auto: 1, soil: 1, weed: 1, pair: 0, lucky: 1 }, { scare: 1, fence: 1, barrel: 1 }],
        mid: [{ dice: 7, auto: 5, soil: 5, weed: 1, pair: 1, lucky: 3 }, { scare: 2, fence: 2, barrel: 2 }],
        max: [{ dice: 11, auto: 8, soil: 15, weed: 2, pair: 2, lucky: 5 }, { scare: 3, fence: 3, barrel: 3 }] };
      for (const k of Object.keys(LV)) {
        await openWith(p6, 's.lv = ' + JSON.stringify(LV[k][0]) + '; s.guard = ' + JSON.stringify(LV[k][1]) + '; s.faces = []; for (let i = 0; i <= s.lv.dice; i++) s.faces.push(1 + i % 5); s.at = Date.now(); s.ev.on = false;');
        const r = await p6.evaluate(() => {
          const P = PipFarm, list = P.props.props(P.ui.s), LOOK = { coat: 1, bunt: 1, bunt2: 1, stone: 1 }, box = (e) => e.getBoundingClientRect();
          const plots = [...document.querySelectorAll('#field .plot')].map(box), wrap = box(document.getElementById('wrap'));
          const bad = [];
          list.filter((p) => !LOOK[p.id]).forEach((p) => {
            const e = document.querySelector('[data-prop="' + p.id + '"]');
            if (!e) { bad.push(p.id + ' missing'); return; }
            const b = box(e);
            if (b.width < 8 || b.height < 8) bad.push(p.id + ' too small');
            if (b.left < wrap.left - 1 || b.right > wrap.right + 1) bad.push(p.id + ' out of the farm');
            if (plots.some((q) => b.left < q.right - 1 && b.right > q.left + 1 && b.top < q.bottom - 1 && b.bottom > q.top + 1)) bad.push(p.id + ' on a plot');
            if (getComputedStyle(e).pointerEvents !== 'none') bad.push(p.id + ' takes taps');
          });
          const shown = document.querySelectorAll('[data-prop]').length, want = list.filter((p) => !LOOK[p.id]).length;
          // the buildings still take their tap where a thing stands on them
          const barn = document.getElementById('b-barn'), bb = box(barn), hit = document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height * 0.45);
          if (!barn.contains(hit)) bad.push('barn tap blocked');
          return { bad, shown, want, ids: list.map((p) => p.id), sw: document.documentElement.scrollWidth,
            bunt: !document.getElementById('p-bunt').hasAttribute('hidden'), stone: document.getElementById('farm').hasAttribute('data-stone'),
            coat: document.querySelector('#g-scare use').getAttribute('href'), label: document.getElementById('headland').getAttribute('aria-label') };
        });
        check(!r.bad.length && r.shown === r.want && r.sw <= W, W + ' px ' + k + ': ' + r.want + ' things on show, clear of the plots, no tap taken ' + JSON.stringify(r.bad) + ' sw ' + r.sw);
        if (k === 'low') check(r.ids.join() === 'barrow,basket,sack,rake,shoe' && !r.bunt && !r.stone && r.coat === '#pf-scare', W + ' px low: ' + r.ids.join() + ' ' + JSON.stringify([r.bunt, r.stone, r.coat]));
        if (k === 'mid') check(r.ids.includes('crate') && r.ids.includes('clover') && r.ids.includes('heap') && r.ids.includes('barrel2') && r.ids.includes('gate') && r.bunt && r.coat === '#pf-scare2', W + ' px mid: ' + r.ids.join() + ' (coat on)');
        if (k === 'max') check(r.ids.includes('cart2') && r.ids.includes('mill') && r.ids.includes('scare2') && r.ids.includes('shoe2') && r.stone && r.label.includes('On the farm: ') && r.label.includes('Windmill pump'), W + ' px max: ' + r.ids.join() + ' (stone wall, label)');
        await p6.screenshot({ path: path.join(OUT, 'props-' + k + '-' + W + '.png') });
      }
      // a buy down in the Shop: the new thing pops once the farm is back on screen, and the message names it
      await openWith(p6, 's.lv.auto = 2; s.lv.dice = 3; s.faces = [1, 2, 3, 4]; s.pips = 1e7; s.at = Date.now(); s.ev.on = false;');
      await p6.locator('button[data-buy="auto"]').scrollIntoViewIfNeeded();
      await p6.click('button[data-buy="auto"]');
      await p6.waitForTimeout(60);
      const m = await p6.textContent('#msg');
      const pend = await p6.evaluate(() => PipFarm.propsUi.pending);
      await p6.evaluate(() => window.scrollTo(0, 0));
      await p6.waitForTimeout(80);
      const pop = await p6.evaluate(() => { const e = document.querySelector('[data-prop="basket2"]'); return !!e && e.classList.contains('pr-new') && getComputedStyle(e).animationName; });
      check(m.includes('New on the farm: Two baskets') && pop === 'pr-pop', W + ' px: Harvest size Lv 3 puts out two baskets; they pop when the farm is in view (' + JSON.stringify(pend) + ', ' + pop + ') ' + m);
      await p6.waitForTimeout(1500);
      check(await p6.locator('.pr-new').count() === 0, W + ' px: the pop plays once');
      await c6.close();
    }

    // ---- 390 and 320 px: fits, no sideways scroll; light only (v1.205.0) ----
    for (const W of [390, 320]) {
      const { context: c3, page: p3 } = await newPage(W, { viewport: { width: W, height: W === 320 ? 568 : 844 } });
      await p3.goto(GAME);
      await p3.waitForSelector('#field .plot');
      await openWith(p3, 's.lv.dice = 11; s.lv.auto = 3; s.lv.soil = 5; s.lv.pair = 2; s.lv.lucky = 2; s.life = 4e5; s.pips = 123456; s.at = Date.now();');
      await tapField(p3);
      const box = await p3.evaluate(() => {
        const f = document.getElementById('field').getBoundingClientRect(), t = document.querySelector('.top').getBoundingClientRect();
        const shop = [...document.querySelectorAll('.up')].map((e) => e.getBoundingClientRect().right);
        const dice = [...document.querySelectorAll('#field .die')].map((e) => e.getBoundingClientRect());
        const plots = [...document.querySelectorAll('#field .plot')].map((e) => e.getBoundingClientRect());
        return { l: f.left, r: f.right, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, top: t.right,
          shop: Math.max(...shop), dmin: Math.min(...dice.map((d) => d.width)), pmin: Math.min(...plots.map((d) => Math.min(d.width, d.height))) };
      });
      check(box.l >= 0 && box.r <= W && box.sw <= box.cw && box.top <= W && box.shop <= W, `${W} px: field, top row and shop fit, no sideways scroll`);
      // v1.205.0: the plot is the tap target (at least 44 px); the die sits in its corner, still easy to read.
      check(box.pmin >= 44 && box.dmin >= 28, `${W} px: plots at least 44 px (${box.pmin.toFixed(0)}), dice at least 28 px (${box.dmin.toFixed(0)})`);
      check(await p3.locator('#field .plot .crop').count() === 12, `${W} px: a crop on every die`);
      check(await p3.locator('#field .die').count() === 12, `${W} px: 12 dice`);
      check(await p3.evaluate(() => getComputedStyle(document.getElementById('field')).touchAction) === 'manipulation', `${W} px: .no-zoom field`);
      const btnH = await p3.evaluate(() => Math.min(...[...document.querySelectorAll('.up .btn, #roll, #pause, .yard .bld')].map((b) => b.getBoundingClientRect().height)));
      check(btnH >= 44, `${W} px: buttons at least 44 px tall`);
      await p3.waitForTimeout(450);
      await p3.screenshot({ path: path.join(OUT, `play-${W}.png`) });
      if (W === 320) {   // light only: the app's Dark choice does not change this page
        await p3.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
        await p3.reload(); await p3.waitForSelector('#field .plot');
        check(await p3.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', `${W} px: light only, even with Dark picked`);
        await p3.evaluate(() => localStorage.removeItem('og.theme.v1'));
      }
      await c3.close();
    }

    // ---- v1.343.0 Looks at the top; skins L1: the Looks button in the top bar opens the Looks sheet over the farm.
    // The farm loses no height, a locked look's message waits in the sheet, nothing on the page moves. ----
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const { context: c7, page: p7 } = await newPage(W, { viewport: { width: W, height: H } });
      await p7.goto(GAME);
      await p7.waitForSelector('#field .plot');
      await p7.waitForSelector('header.bar .lk-open');
      const at = () => p7.evaluate(() => {
        const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(b.left), Math.round(b.right)]; };
        const sh = document.querySelector('.lk-sheet'), say = sh && sh.querySelector('.lk-say');
        return { top: r(document.querySelector('.pf .top')), farm: r(document.getElementById('farm')), bar: r(document.querySelector('header.bar')),
          btn: r(document.querySelector('.lk-open')), sheet: sh && !sh.hidden ? r(sh) : null, text: say ? say.textContent : '', sw: document.documentElement.scrollWidth,
          inBar: !!document.querySelector('header.bar .lk-open'), pfRow: !!document.querySelector('.pf > .lk-page') };
      });
      const a = await at();
      check(a.inBar && !a.pfRow && a.btn[0] >= a.bar[0] && a.btn[1] <= a.bar[1] && a.top[0] >= a.bar[1], W + ': the Looks button is in the top bar, no row on the page ' + JSON.stringify(a));
      check(a.farm[1] <= H, W + 'x' + H + ': the farm fits on screen ' + JSON.stringify(a.farm));
      await p7.tap('.lk-open');
      await p7.waitForTimeout(250);
      const s1 = await at();
      check(!!s1.sheet && s1.sheet[0] >= s1.bar[1] && s1.sheet[2] >= 0 && s1.sheet[3] <= W && s1.sw === W, W + ': the sheet drops under the bar, inside the screen ' + JSON.stringify(s1.sheet));
      check(s1.top[0] === a.top[0] && s1.farm[1] === a.farm[1], W + ': opening the sheet moves nothing ' + JSON.stringify([a.top, s1.top]));
      const tapLook = (re) => p7.evaluate((src) => { const b = [...document.querySelectorAll('.lk-sheet .lk-b')].find((x) => new RegExp(src).test(x.textContent)); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); b.click(); }, re);
      await tapLook('Orchard');
      await p7.waitForTimeout(200);
      const l = await at();
      check(!!l.sheet && /Orchard/.test(l.text), W + ': a locked look says its task in the sheet ' + JSON.stringify(l.text));
      check(l.top[0] === a.top[0] && l.farm[1] === a.farm[1], W + ': a locked look tap moves nothing (Pips top, farm bottom) ' + JSON.stringify([a.top, l.top, a.farm, l.farm]));
      await p7.keyboard.press('Escape');
      await p7.waitForTimeout(150);
      const e1 = await at();
      check(!e1.sheet && await p7.evaluate(() => document.activeElement && document.activeElement.classList.contains('lk-open')), W + ': Escape closes the sheet, focus back on Looks');
      await p7.tap('.lk-open');
      await p7.waitForTimeout(200);
      await p7.tap('#pause');
      await p7.waitForTimeout(150);
      const pz = await p7.evaluate(() => [document.getElementById('pause').getAttribute('aria-pressed'), document.querySelector('.lk-sheet').hidden]);
      check(pz[0] === 'true' && pz[1] === true, W + ': with the sheet up, a tap on Pause closes it and pauses ' + JSON.stringify(pz));
      await p7.tap('#pause');
      await p7.tap('.lk-open');
      await p7.waitForTimeout(200);
      await tapLook('Meadow');
      await p7.waitForTimeout(200);
      const o = await at();
      check(o.top[0] === a.top[0] && o.farm[1] === a.farm[1], W + ': an open look tap moves nothing ' + JSON.stringify([o.top, o.farm]));
      await c7.close();
    }

    // ---- v1.346.0: each field look has its own scenery (sky backdrop, ground, edge strip); crops and save stay ----
    {
      const { context: c8, page: p8 } = await newPage(390);
      await p8.goto(GAME);
      await p8.waitForSelector('#field .plot');
      await p8.click('#roll'); await p8.waitForTimeout(400);
      const snap = (lk) => p8.evaluate(async (lk) => {
        const h = document.documentElement;
        h.className = h.className.replace(/\blk-field-\S+/g, '').trim();
        if (lk !== 'meadow') h.classList.add('lk-field-' + lk);
        await new Promise((r) => setTimeout(r, 120));
        const sum = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let s = 0; for (let i = 0; i < d.length; i += 97) s = (s * 31 + d[i]) % 1000000007; return s; };
        return { look: document.getElementById('farm').dataset.look, sky: sum(document.getElementById('sky')), edge: sum(document.getElementById('edge')),
          ground: getComputedStyle(document.getElementById('field')).backgroundColor, crops: [...document.querySelectorAll('#field .crop use')].map((u) => u.getAttribute('href')).join(','),
          save: localStorage.getItem('og.pipfarm.v1') };
      }, lk);
      const L = ['meadow', 'orchard', 'paddy', 'seaside', 'mandarin'], got = [];
      for (const lk of L) got.push(await snap(lk));
      check(got.every((g, i) => g.look === L[i]), 'looks: the farm carries data-look ' + got.map((g) => g.look).join(','));
      check(new Set(got.map((g) => g.sky)).size === 5 && new Set(got.map((g) => g.edge)).size === 5, 'looks: 5 different sky backdrops and edge strips');
      check(got[0].edge !== 0, 'looks: the edge strip is drawn');
      check(got.every((g) => g.crops === got[0].crops && g.crops.length > 0), 'looks: crops are the same symbols in every look');
      check(got.every((g) => g.save === got[0].save), 'looks: switching a look leaves the save as it was');
      await c8.close();
    }

    // ---- F2 (2027-01-02): Tend on the first screen with no scroll on short phones, in every look and time of day, with
    //      a fence, an event sign, or both (the sign floats over the sky there); Pips, Bonus, Pause and Tend are not
    //      under anything. 390x844 on a plain farm too (tall phones keep the old layout, so a fence or sign may push it) ----
    const F2 = [[320, 568, 'plain'], [320, 568, 'fence'], [320, 568, 'sign'], [320, 568, 'both'],
      [390, 664, 'plain'], [390, 664, 'fence'], [390, 664, 'sign'], [390, 664, 'both'], [390, 844, 'plain']];
    for (const [W, H, st] of F2) {
      for (const [band, hr] of [['dawn', 6], ['day', 12], ['dusk', 18], ['night', 22]]) {
        const { context: c9, page: p9 } = await newPage(W, { viewport: { width: W, height: H } });
        await c9.addInitScript((hr) => {
          const D = Date, t = new D(); t.setHours(hr, 10, 0, 0); const off = t - D.now();
          window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
        }, hr);
        await p9.goto(GAME);
        await p9.waitForSelector('#field .plot');
        await p9.evaluate((st) => {
          const s = PipFarm.ui.s;
          if (st === 'sign' || st === 'both') { s.ev.on = true; s.lv.dice = 3; s.faces[2] = 1; PipFarm.evUi.rt.cur = { kind: 'crows', plots: [2], hits: {}, left: 20000, warn: 20000 }; }
          if (st === 'fence' || st === 'both') s.guard = { scare: 3, fence: 3, barrel: 3 };
          PipFarm.ui.drawAll();
        }, st);
        if (st === 'sign' || st === 'both') check(await p9.isVisible('#ev-bar'), `${W}x${H} ${band} ${st}: the event sign shows`);
        for (const lk of ['meadow', 'orchard', 'paddy', 'seaside', 'mandarin']) {
          const r = await p9.evaluate(async (lk) => {
            const h = document.documentElement;
            h.className = h.className.replace(/\blk-field-\S+/g, '').trim();
            if (lk !== 'meadow') h.classList.add('lk-field-' + lk);
            await new Promise((res) => setTimeout(res, 80));
            window.scrollTo(0, 0);
            const on = (id) => { const e = document.getElementById(id), b = e.getBoundingClientRect(); const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
              return { id, t: Math.round(b.top), b: Math.round(b.bottom), free: !!top && (top === e || e.contains(top)) }; };
            return ['roll', 'pips', 'bonus', 'pause'].map(on);
          }, lk);
          const bad = r.filter((k) => k.t < 0 || k.b > H + 1 || !k.free);
          check(bad.length === 0, `${W}x${H} ${band} ${st} ${lk}: Tend, Pips, Bonus, Pause on screen with no scroll and not covered ` + JSON.stringify(bad.length ? bad : r[0]));
        }
        await c9.close();
      }
    }

    // ---- offline: stop the server, reload the game from the cache ----
    {
      const { context: c4, page: p4 } = await newPage(390);
      await p4.goto(BASE);
      await p4.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await p4.goto(GAME);
      await p4.waitForSelector('#field .plot');
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('#field .plot', { timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof PipFarm === 'object' && !!PipFarm.ui), 'offline: the game loads from the cache');
      await tapField(p4);
      const off = await p4.evaluate((k) => [localStorage.getItem(k), document.getElementById('panel').hidden, document.getElementById('msg').textContent], KEY);
      check(off[0] && JSON.parse(off[0]).rolls === 1, 'offline: a chore works ' + JSON.stringify(off));
      await c4.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-pipfarm: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
