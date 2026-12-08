// Browser test for v1.8.0: the grouped home menu. Continue, Today, groups, folding, 320 px.
// Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-menu.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Menu = require('../js/menu.js');
const Futoshiki = require('../games/futoshiki/futoshiki.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-menu');
// 8700-8799 (or E2E_PORT), skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = +process.env.E2E_PORT || 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [], requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // ---- groups, in order, with the right games ----
  const groups = await page.$$eval('#groups .group', (gs) => gs.map((g) => ({
    name: g.querySelector('.g-name').textContent,
    games: [...g.querySelectorAll('a.card')].map((a) => a.getAttribute('href'))
  })));
  const want = [
    ['Number grids', ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers']],
    ['Picture puzzles', ['nonogram']],
    ['Maths puzzles', ['hidden', 'letters', 'target']],
    ['Word', ['word', 'hive', 'codewords', 'wordhunt']],
    ['Quick play', ['2048', 'snake', 'fence']],
    ['Adventure', ['dice', 'tile']],
    ['Two players', ['xiangqi', 'stacktac', 'fivemoves', 'seabattle', 'kingdoms']]
  ].map(([name, ids]) => ({ name, games: ids.map((id) => `games/${id}/`) }));
  check(JSON.stringify(groups) === JSON.stringify(want), 'groups in order with their games: ' + groups.map((g) => g.name + ' ' + g.games.length).join(', '));
  check(await page.locator('a.card').count() === 22 && Menu.GAMES.length === 22, 'all 22 games have a card');
  check(!(await page.isVisible('#continue')), 'no Continue bar before any game');

  // ---- every game is reachable from its card ----
  let reach = 0;
  for (const g of Menu.GAMES) {
    await page.goto(BASE);
    await page.click(`a.card[href="${g.url}"]`);
    try { await page.waitForURL((u) => u.pathname.endsWith('/' + g.url), { timeout: 5000 }); await page.waitForSelector('h1', { timeout: 5000 }); reach++; } catch (e) { /* counted */ }
  }
  check(reach === Menu.GAMES.length && reach === 22, `every card opens its game (${reach}/22)`);
  // Visiting games only opened them: nothing in progress yet except what each game starts by itself.

  // ---- fold a group: aria-expanded, hidden list, saved across reload ----
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE);
  const head = '.group[data-group="quick"] .g-head button';
  check(await page.getAttribute(head, 'aria-expanded') === 'true' && await page.isVisible('#g-quick a.card'), 'Quick play starts open');
  await page.focus(head);
  await page.keyboard.press('Enter');
  check(await page.getAttribute(head, 'aria-expanded') === 'false' && !(await page.isVisible('#g-quick')) &&
    await page.getAttribute(head, 'aria-controls') === 'g-quick', 'keyboard: Enter on the heading folds it (aria-expanded false, list hidden)');
  await page.reload();
  check(await page.getAttribute(head, 'aria-expanded') === 'false' && !(await page.isVisible('#g-quick')) &&
    JSON.parse(await page.evaluate(() => localStorage.getItem('og.menu.v1'))).folded.includes('quick'), 'fold is saved (og.menu.v1) and kept after reload');
  await page.click('.group[data-group="two"] .g-head button');
  await page.screenshot({ path: path.join(OUT, 'menu-folded.png'), fullPage: true });
  await page.click('.group[data-group="two"] .g-head button');
  await page.click(head);
  check(await page.getAttribute(head, 'aria-expanded') === 'true' && await page.isVisible('#g-quick a.card'), 'tap again unfolds it');

  // ---- Today: a chip per daily game, each opens that game's daily ----
  const chips = await page.$$eval('#today-list a.chip', (as) => as.map((a) => a.getAttribute('href')));
  const daily = Menu.GAMES.filter((g) => g.daily).map((g) => g.url + '?daily');
  check(JSON.stringify(chips) === JSON.stringify(daily) && chips.length === 15, 'Today has 15 chips: ' + chips.join(' '));
  let opened = 0;
  for (const g of Menu.GAMES.filter((x) => x.daily)) {
    await page.goto(BASE);
    await page.click(`#today-list a[href="${g.url}?daily"]`);
    try {
      await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 });
      opened++;
    } catch (e) { console.log('  no Daily tag on ' + g.id); }
    check(!page.url().includes('daily'), `${g.id}: ?daily is dropped from the address`);
  }
  check(opened === 15, `every chip opens today's daily, Daily tag shown (${opened}/15)`);

  // Solve today's Futoshiki from its chip: the chip gets a tick.
  await page.goto(BASE);
  check(await page.locator('#today-list a.chip.done').count() === 0 && (await page.textContent('#today-count')) === '0 of 15', 'no ticks before a solve, count 0 of 15');
  await page.click('#today-list a[href="games/futoshiki/?daily"]');
  await page.waitForSelector('#daily-tag:not([hidden])');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.futoshiki.v1')));
  const p = Futoshiki.fromCode(st.code);
  // Opened before (each chip was tried above): a saved game reopens paused.
  if (await page.isVisible('#resume')) await page.click('#resume');
  for (let i = 0; i < p.solution.length; i++) {
    if (p.givens[i]) continue;
    await page.click(`#board .cell[data-i="${i}"]`);
    await page.keyboard.press(String(p.solution[i]));
  }
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('og.futoshiki.v1')).solved);
  await page.goto(BASE);
  const done = await page.$$eval('#today-list a.chip.done', (as) => as.map((a) => a.textContent));
  check(done.length === 1 && done[0] === 'Futoshiki, solved today' && await page.locator('#today-list a.chip.done svg.tick').count() === 1 &&
    (await page.textContent('#today-count')) === '1 of 15', 'after solving the daily, Futoshiki has a tick: ' + done);
  await page.locator('#today').screenshot({ path: path.join(OUT, 'today-tick.png') });

  // ---- a second daily done: done chips go last, smaller, ticked; count 2 of 15 ----
  await page.evaluate(() => Stats.record('calcudoku', { result: 'win', timeMs: 1000, level: 's4', daily: true }));
  await page.goto(BASE);
  const order = await page.$$eval('#today-list a.chip', (as) => as.map((a) => ({ id: a.dataset.game, done: a.classList.contains('done'),
    tick: !!a.querySelector('svg.tick'), fs: parseFloat(getComputedStyle(a).fontSize), w: a.getBoundingClientRect().width, h: a.getBoundingClientRect().height,
    left: a.getBoundingClientRect().left })));
  const todoIds = Menu.GAMES.filter((g) => g.daily && g.id !== 'calcudoku' && g.id !== 'futoshiki').map((g) => g.id);
  check(JSON.stringify(order.map((c) => c.id)) === JSON.stringify(todoIds.concat(['calcudoku', 'futoshiki'])),
    'not done first in menu order, the 2 done last: ' + order.map((c) => c.id + (c.done ? '*' : '')).join(' '));
  check(order.slice(13).every((c) => c.done && c.tick) && order.slice(0, 13).every((c) => !c.done && !c.tick), 'the 2 done chips are marked done with a tick, the rest are not');
  check(order.slice(13).every((c) => c.fs < order[0].fs && c.h >= 44), `done chips are smaller (${order[13].fs}px vs ${order[0].fs}px) and still 44 px tall`);
  check((await page.textContent('#today-count')) === '2 of 15' && await page.isVisible('#today-count'), 'count beside Today: ' + await page.textContent('#today-count'));
  // Keyboard order follows what you see: Tab goes left to right through the chips.
  await page.focus('#today-list a.chip');
  const tabbed = [];
  for (let i = 0; i < 15; i++) { tabbed.push(await page.evaluate(() => document.activeElement.dataset.game)); await page.keyboard.press('Tab'); }
  check(JSON.stringify(tabbed) === JSON.stringify(order.map((c) => c.id)) && order.every((c, i) => !i || c.left > order[i - 1].left), 'Tab order matches the left-to-right order');
  check(!(await page.isVisible('#today-all')), 'no "All done" line while some are left');
  for (const [theme, name] of [['light', 'today2-two-done-light-390.png'], ['dark', 'today2-two-done-dark-390.png']]) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.goto(BASE);
    await page.screenshot({ path: path.join(OUT, name), clip: { x: 0, y: 0, width: 390, height: 360 } });
    // The strip scrolled to its end, where the done chips are.
    await page.$eval('#today-list', (u) => { u.scrollLeft = u.scrollWidth; });
    await page.locator('#today').screenshot({ path: path.join(OUT, name.replace('two-done', 'two-done-end')) });
  }
  // A done chip still opens today's (solved) daily.
  await page.click('#today-list a.chip.done[data-game="futoshiki"]');
  await page.waitForSelector('#daily-tag:not([hidden])');
  check(page.url().includes('/games/futoshiki/'), 'a done chip still opens its daily');

  // ---- all 15 done: one quiet line instead of the strip ----
  await page.goto(BASE);
  await page.evaluate(() => ['sudoku', 'skyscrapers', 'nonogram', 'hidden-div', 'letters', 'target', 'word', 'hive', 'codewords', 'wordhunt', 'dice', 'tile', 'fence'].forEach((id) =>
    Stats.record(id, { result: 'win', timeMs: 1000, level: 'easy', daily: true })));
  await page.goto(BASE);
  check(await page.isVisible('#today-all') && (await page.textContent('#today-all')) === 'All 15 done today' &&
    await page.locator('#today-all svg.tick').count() === 1, 'all done: one line "All 15 done today" with a tick');
  check(!(await page.isVisible('#today-list')) && !(await page.isVisible('#today-count')), 'all done: the strip and the count are hidden');
  for (const [theme, name] of [['light', 'today2-all-done-light-390.png'], ['dark', 'today2-all-done-dark-390.png']]) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
    await page.goto(BASE);
    await page.screenshot({ path: path.join(OUT, name), clip: { x: 0, y: 0, width: 390, height: 300 } });
  }
  await page.focus('#today-all');
  await page.keyboard.press('Enter');
  check(await page.getAttribute('#today-all', 'aria-expanded') === 'true' && await page.locator('#today-list a.chip.done:visible').count() === 15,
    'Enter on the line opens the 15 done chips (aria-expanded true)');
  await page.screenshot({ path: path.join(OUT, 'today2-all-done-open-dark-390.png'), clip: { x: 0, y: 0, width: 390, height: 340 } });
  await page.click('#today-all');
  check(await page.getAttribute('#today-all', 'aria-expanded') === 'false' && !(await page.isVisible('#today-list')), 'tap again folds them');
  await page.evaluate(() => { localStorage.removeItem('og.theme.v1'); localStorage.removeItem('og.stats.v1'); });
  // A random (not daily) solve does not tick.
  check(await page.evaluate(() => { Stats.record('sudoku', { result: 'win', timeMs: 1000, level: 'easy' }); return Stats.dailyDone('sudoku'); }) === false,
    'a non-daily win gives no tick');

  // ---- Continue: one row per game, the latest first ----
  await page.goto(BASE + 'games/sudoku/?p=E-1');
  await page.waitForSelector('.cell');
  const z = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
  const e = z.puzzle.findIndex((v) => !v);
  await page.click(`.cell[data-i="${e}"]`);
  await page.keyboard.press(String(z.solution[e]));
  await page.waitForTimeout(150);
  await page.goto(BASE + 'games/word/?p=W-9');
  await page.waitForSelector('.key');
  await page.keyboard.type('crane'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('og.word.v1')) || { rows: [] }).rows.length === 1);
  await page.goto(BASE);
  check(await page.isVisible('#continue') && (await page.textContent('#continue')) === 'Continue: Word W-9 1/6' &&
    await page.getAttribute('#continue', 'href') === 'games/word/', 'Continue shows the game opened last: ' + await page.textContent('#continue'));
  const more = await page.$$eval('#continue-list a.continue', (as) => as.map((a) => a.getAttribute('href')));
  check(more.join(' ') === 'games/word/ games/sudoku/', 'a second Continue row for Sudoku: ' + more.join(' '));
  await page.click('#continue-list a[href="games/sudoku/"]');
  await page.waitForSelector('.cell');
  await page.goto(BASE);
  check((await page.textContent('#continue')).startsWith('Continue: Sudoku E-00001 '), 'after opening Sudoku again, Continue picks Sudoku: ' + await page.textContent('#continue'));
  // Back from a game (page restored from the cache) redraws it.
  await page.click('a.card[href="games/word/"]');
  await page.waitForSelector('.key');
  await page.goBack();
  await page.waitForTimeout(300);
  check((await page.textContent('#continue')).startsWith('Continue: Word'), 'Back to the menu: Continue follows the game just left');

  // ---- 320 px and narrower: no page scroll sideways, 2 per row, 1 per row under 300 ----
  for (const [w, cols] of [[390, 2], [320, 2], [290, 1]]) {
    await page.setViewportSize({ width: w, height: 700 });
    const fit = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#g-grids a.card')].map((a) => a.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, cols: new Set(cards.map((r) => Math.round(r.top))).size, n: cards.length,
        right: Math.max(...[...document.querySelectorAll('a.card, .g-head button, #continue, footer')].map((x) => x.getBoundingClientRect().right)) };
    });
    check(fit.sw <= w && fit.right <= w && fit.n / fit.cols === cols, `${w}px: no sideways scroll (${fit.sw}), ${cols} card(s) per row`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Touch targets: chips and group headings at least 44 px tall.
  const small = await page.$$eval('#today-list a.chip, .g-head button, footer .btn:not([hidden])', (xs) => xs.filter((x) => x.getBoundingClientRect().height < 44).length);
  check(small === 0, 'chips, headings and footer buttons are 44 px or taller');
  // Footer still has every function.
  check(await page.isVisible('footer a.stats-link[href="stats/"]') && await page.isVisible('#fx-toggle') && await page.isVisible('#check-update') &&
    (await page.textContent('#app-version')).startsWith('Version v') && await page.locator('[data-theme-switch] [data-theme-set]').count() === 3,
    'footer bar: Stats, Effects, theme switch, version, Check for updates');

  // ---- reduced motion: no transition on the fold chevron ----
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const tr = await page.$eval('.g-head .chev', (c) => [getComputedStyle(c).transitionProperty, parseFloat(getComputedStyle(c).transitionDuration)]);
  check(tr[0] === 'none' || tr[1] <= 0.01, 'reduced motion: the chevron does not animate: ' + tr);
  const tr2 = await page.$eval('.today-all .chev', (c) => [getComputedStyle(c).transitionProperty, parseFloat(getComputedStyle(c).transitionDuration)]);
  check(tr2[0] === 'none' || tr2[1] <= 0.01, 'reduced motion: the All done chevron does not animate: ' + tr2);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(external.length === 0, 'no external requests' + (external.length ? ': ' + external : ''));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const notPre = [...requested].filter((u) => u.startsWith(BASE) && !u.includes('?') && !u.endsWith('sw.js'))
    .map((u) => './' + u.slice(BASE.length)).filter((p) => !sw.includes(`'${p === './' ? './' : p}'`));
  check(notPre.length === 0, 'every file the menu loads is precached' + (notPre.length ? ': ' + notPre : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
