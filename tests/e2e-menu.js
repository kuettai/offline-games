// Browser test for the home menu (v1.44.0): My games, Categories, add / remove / move, first-load
// migration, a new game, Continue, Today, 320 px. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_PORT=8590] node tests/e2e-menu.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Menu = require('../js/menu.js');
const Futoshiki = require('../games/futoshiki/futoshiki.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-menu');
const SHOTS = process.argv[3] || null;
// E2E_PORT, or 8700-8799 skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = +process.env.E2E_PORT || 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const ALL = Menu.GAMES.map((g) => g.id);
const N = ALL.length;
const DAILY = Menu.GAMES.filter((g) => g.daily);

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [], requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));
  page.on('dialog', (d) => d.accept());
  const mineIds = () => page.$$eval('#mine-list a.game-card', (as) => as.map((a) => a.dataset.game));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.mygames.v1')));
  const setMine = (ids, seen) => page.evaluate(([i, s]) => localStorage.setItem('og.mygames.v1', JSON.stringify({ ids: i, seen: s })), [ids, seen || ALL]);
  const shot = async (name, opts) => { if (SHOTS) await page.screenshot(Object.assign({ path: path.join(SHOTS, name + '.png'), fullPage: true }, opts || {})); };

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE);

  // ---- a new player: My games is Sudoku, Pip Climb, Word ----
  check(JSON.stringify(await mineIds()) === JSON.stringify(['sudoku', 'dice', 'word']), 'new player: My games is Sudoku, Pip Climb, Word: ' + await mineIds());
  check((await page.textContent('#mine-list')).includes('Pip Climb') && (await page.textContent('#mine-list')).includes('Word'), 'cards show the names');
  check(await page.getAttribute('#tab-mine', 'aria-current') === 'page' && !(await page.getAttribute('#tab-cats', 'aria-current')) &&
    await page.isVisible('#view-mine') && !(await page.isVisible('#view-cats')), 'My games tab is open, Categories hidden');
  check(!(await page.isVisible('a.card')), 'no Categories card is on the front page');
  check(!(await page.isVisible('#continue')), 'no Continue bar before any game');
  check(!(await page.isVisible('#wn-card')), 'first visit: no What\u2019s new card (og.mygames.v1 does not count as played)');
  const chips0 = await page.$$eval('#today-list a.chip', (as) => as.map((a) => a.dataset.game));
  check(JSON.stringify(chips0) === JSON.stringify(['sudoku', 'dice', 'word']) && (await page.textContent('#today-count')) === '0 of 3',
    'Today: a chip for each daily in My games, in its order: ' + chips0);
  const s0 = await saved();
  check(JSON.stringify(s0.ids) === JSON.stringify(['sudoku', 'dice', 'word']) && s0.seen.length === N, 'og.mygames.v1 saved, every game seen');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await shot(`home-new-light-${w}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Categories: every game, by group, in order ----
  await page.click('#tab-cats');
  check(page.url().endsWith('#categories') && await page.isVisible('#view-cats') && !(await page.isVisible('#view-mine')) &&
    await page.getAttribute('#tab-cats', 'aria-current') === 'page', 'Categories tab: #categories, the list shows, My games hides');
  const groups = await page.$$eval('#groups .group', (gs) => gs.map((g) => ({
    name: g.querySelector('.g-name').textContent,
    games: [...g.querySelectorAll('a.card')].map((a) => a.getAttribute('href'))
  })));
  const want = Menu.GROUPS.map((gr) => ({ name: gr.name, games: Menu.GAMES.filter((g) => g.group === gr.id).map((g) => g.url) })).filter((g) => g.games.length);
  check(JSON.stringify(groups) === JSON.stringify(want) && groups[0].name === 'Number grids' && groups.some((g) => g.name === 'Word games'),
    'groups in order with their games: ' + groups.map((g) => g.name + ' ' + g.games.length).join(', '));
  check(await page.locator('#groups a.card').count() === N && await page.locator('#groups button.c-add').count() === N, `all ${N} games have a row and a button`);
  const btns = await page.$$eval('#groups button.c-add', (bs) => bs.map((b) => [b.dataset.game, b.textContent, b.getAttribute('aria-pressed'), b.getAttribute('aria-label')]));
  check(btns.every(([id, t, p, l]) => (['sudoku', 'dice', 'word'].includes(id) ? t === 'Remove' && p === 'true' && /^Remove .* from My games$/.test(l) : t === 'Add' && p === 'false' && /^Add .* to My games$/.test(l))),
    'Remove on the 3 in My games, Add on the rest, with aria-pressed and labels');
  check(await page.locator('#groups .new-tag').count() === 0 && !(await page.isVisible('#cats-new')), 'no New marks for a new player');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await shot(`categories-light-${w}`);
    await shot(`categories-top-light-${w}`, { fullPage: false });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Add and Remove.
  await page.click('button.c-add[data-game="nonogram"]');
  check(await page.textContent('button.c-add[data-game="nonogram"]') === 'Remove' && await page.getAttribute('button.c-add[data-game="nonogram"]', 'aria-pressed') === 'true' &&
    await page.evaluate(() => document.activeElement.dataset.game) === 'nonogram', 'Add: the button turns to Remove and keeps focus');
  await page.click('button.c-add[data-game="dice"]');
  check(await page.textContent('button.c-add[data-game="dice"]') === 'Add', 'Remove: the button turns to Add');
  await page.focus('button.c-add[data-game="snake"]');
  await page.keyboard.press('Enter');
  check(JSON.stringify((await saved()).ids) === JSON.stringify(['sudoku', 'word', 'nonogram', 'snake']), 'keyboard Enter adds too; new games go last: ' + (await saved()).ids);
  // Back goes to My games.
  await page.goBack();
  await page.waitForTimeout(150);
  check(!page.url().includes('#') && await page.isVisible('#view-mine') && JSON.stringify(await mineIds()) === JSON.stringify(['sudoku', 'word', 'nonogram', 'snake']),
    'Back: My games again, with the changes: ' + await mineIds());
  check(JSON.stringify(await page.$$eval('#today-list a.chip', (as) => as.map((a) => a.dataset.game))) === JSON.stringify(['sudoku', 'word', 'nonogram']),
    'Today follows My games (Snake has no daily)');
  // A Categories card still opens its game, and a game not in My games opens fine.
  await page.goto(BASE + '#categories');
  check(await page.isVisible('#view-cats'), 'opening the address with #categories shows Categories');
  await page.click('a.card[href="games/tile/"]');
  await page.waitForURL((u) => u.pathname.endsWith('/games/tile/'));
  check(true, 'tapping a game in Categories opens it');
  await page.goBack();
  await page.waitForTimeout(300);
  check(await page.isVisible('#view-cats') && !(await saved()).ids.includes('tile'), 'Back from the game: Categories again; opening did not add it');

  // ---- every game is reachable from Categories ----
  let reach = 0;
  for (const g of Menu.GAMES) {
    await page.goto(BASE + '#categories');
    await page.click(`a.card[href="${g.url}"]`);
    try { await page.waitForURL((u) => u.pathname.endsWith('/' + g.url), { timeout: 5000 }); await page.waitForSelector('h1', { timeout: 5000 }); reach++; } catch (e) { /* counted */ }
  }
  check(reach === N, `every Categories card opens its game (${reach}/${N})`);

  // ---- Edit: move up and down, remove; kept after reload ----
  await page.goto(BASE);
  await page.click('#mine-edit');
  check(await page.getAttribute('#mine-edit', 'aria-pressed') === 'true' && (await page.textContent('#mine-edit')) === 'Done' &&
    await page.locator('#mine-list a').count() === 0 && await page.locator('#mine-list .m-row').count() === 4, 'Edit: rows with buttons, no links');
  check(await page.isDisabled('.m-row[data-game="sudoku"] .m-up') && await page.isDisabled('.m-row[data-game="snake"] .m-down'), 'first has no up, last has no down');
  await shot('home-edit-light-390');
  await page.click('.m-row[data-game="snake"] .m-up');
  check(JSON.stringify((await saved()).ids) === JSON.stringify(['sudoku', 'word', 'snake', 'nonogram']) &&
    await page.evaluate(() => document.activeElement.matches('.m-row[data-game="snake"] .m-up')), 'up moves it one place, focus stays on it');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  check(JSON.stringify((await saved()).ids) === JSON.stringify(['snake', 'sudoku', 'word', 'nonogram']) &&
    await page.evaluate(() => document.activeElement.matches('.m-row[data-game="snake"] .m-down')), 'at the top, focus moves to down');
  await page.click('.m-row[data-game="word"] .m-down');
  await page.click('.m-row[data-game="sudoku"] .m-rm');
  check(JSON.stringify((await saved()).ids) === JSON.stringify(['snake', 'nonogram', 'word']) &&
    await page.evaluate(() => document.activeElement.matches('.m-row[data-game="nonogram"] .m-rm')), 'Remove takes it out; focus on the next row');
  await page.setViewportSize({ width: 320, height: 844 });
  const editFit = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, small: [...document.querySelectorAll('.m-btn')].filter((b) => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).length }));
  check(editFit.sw <= 320 && editFit.small === 0, `320px edit rows fit (${editFit.sw}), buttons 44 px`);
  await shot('home-edit-light-320');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#mine-edit');
  check(JSON.stringify(await mineIds()) === JSON.stringify(['snake', 'nonogram', 'word']) && await page.getAttribute('#mine-edit', 'aria-pressed') === 'false', 'Done: cards again, in the new order');
  await page.reload();
  check(JSON.stringify(await mineIds()) === JSON.stringify(['snake', 'nonogram', 'word']), 'the order is kept after reload');
  // Empty: a line and Add games.
  await page.click('#mine-edit');
  for (let i = 0; i < 3; i++) await page.click('.m-row .m-rm');
  check(await page.isVisible('#mine-empty') && !(await page.isVisible('#mine-edit')) && !(await page.isVisible('#today')) &&
    await page.evaluate(() => document.activeElement.id) === 'add-more', 'all removed: "No games here yet", no Edit, no Today, focus on Add games');
  await shot('home-empty-light-390');
  await page.click('#add-more');
  check(page.url().endsWith('#categories') && await page.isVisible('#view-cats'), 'Add games opens Categories');
  await page.reload();
  check(await page.isVisible('#view-cats') && (await saved()).ids.length === 0, 'an empty list stays empty after reload');

  // ---- migration: a player from before v1.44.0 keeps the games they used ----
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('og.whatsnew.seen', 'v1.12.0');
    localStorage.setItem('og.recent.v1', JSON.stringify({ kingdoms: 100, letters: 300 }));
    localStorage.setItem('og.snake.v1', JSON.stringify({ st: { over: false, snake: [1, 2, 3] } }));
    Stats.record('codewords', { result: 'win', timeMs: 5000, level: 'easy' });
  });
  await page.goto(BASE);
  check(JSON.stringify(await mineIds()) === JSON.stringify(['letters', 'kingdoms', 'codewords', 'snake', 'sudoku', 'dice', 'word']),
    'migration: opened (latest first), stats, saves, then the defaults: ' + await mineIds());
  check(await page.isVisible('#wn-card'), 'an older player still gets the What\u2019s new card');
  check(await page.isVisible('#continue') && (await page.textContent('#continue')).includes('Snake'), 'Continue still shows the saved Snake');
  await shot('home-migrated-light-390');

  // ---- a new game in a later release: in Categories with New, not in My games ----
  await setMine(['sudoku'], ALL.filter((id) => id !== 'tile' && id !== 'hive'));
  await page.evaluate(() => localStorage.removeItem('og.recent.v1'));
  await page.goto(BASE);
  check(JSON.stringify(await mineIds()) === JSON.stringify(['sudoku']), 'new games are not added to My games');
  check(await page.isVisible('#cats-new') && (await page.textContent('#cats-new')) === '2 new', 'the Categories tab says 2 new');
  await page.click('#tab-cats');
  const news = await page.$$eval('#groups .new-tag', (ts) => ts.map((t) => t.closest('a.card').dataset.game));
  check(JSON.stringify(news.sort()) === JSON.stringify(['hive', 'tile']), 'New marks on the two new games: ' + news);
  await shot('categories-new-light-390', { fullPage: false });
  await page.click('button.c-add[data-game="hive"]');
  check(await page.locator('a.card[data-game="hive"] .new-tag').count() === 0 && (await page.textContent('#cats-new')) === '1 new', 'adding one clears its mark');
  await page.click('a.card[data-game="tile"]');
  await page.waitForURL((u) => u.pathname.endsWith('/games/tile/'));
  await page.goto(BASE + '#categories');
  check(await page.locator('#groups .new-tag').count() === 0 && !(await page.isVisible('#cats-new')), 'opening the other clears its mark too');

  // ---- Today with every daily game in My games ----
  await page.evaluate(() => localStorage.clear());
  await setMine(ALL);
  await page.goto(BASE);
  const chips = await page.$$eval('#today-list a.chip', (as) => as.map((a) => a.getAttribute('href')));
  const daily = DAILY.map((g) => g.url + '?daily');
  const ND = daily.length;
  check(JSON.stringify(chips) === JSON.stringify(daily), `Today has ${ND} chips: ` + chips.join(' '));
  let opened = 0;
  for (const g of DAILY) {
    await page.goto(BASE);
    await page.click(`#today-list a[href="${g.url}?daily"]`);
    try {
      await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 });
      opened++;
    } catch (e) { console.log('  no Daily tag on ' + g.id); }
    check(!page.url().includes('daily'), `${g.id}: ?daily is dropped from the address`);
  }
  check(opened === ND, `every chip opens today's daily, Daily tag shown (${opened}/${ND})`);

  // Solve today's Futoshiki from its chip: the chip gets a tick.
  await page.goto(BASE);
  check(await page.locator('#today-list a.chip.done').count() === 0 && (await page.textContent('#today-count')) === `0 of ${ND}`, `no ticks before a solve, count 0 of ${ND}`);
  await page.click('#today-list a[href="games/futoshiki/?daily"]');
  await page.waitForSelector('#daily-tag:not([hidden])');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('og.futoshiki.v1')));
  const p = Futoshiki.fromCode(st.code);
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
    (await page.textContent('#today-count')) === `1 of ${ND}`, 'after solving the daily, Futoshiki has a tick: ' + done);

  // A second daily done: done chips go last, smaller, ticked.
  await page.evaluate(() => Stats.record('calcudoku', { result: 'win', timeMs: 1000, level: 's4', daily: true }));
  await page.goto(BASE);
  const order = await page.$$eval('#today-list a.chip', (as) => as.map((a) => ({ id: a.dataset.game, done: a.classList.contains('done'),
    tick: !!a.querySelector('svg.tick'), fs: parseFloat(getComputedStyle(a).fontSize), h: a.getBoundingClientRect().height, left: a.getBoundingClientRect().left })));
  const todoIds = DAILY.filter((g) => g.id !== 'calcudoku' && g.id !== 'futoshiki').map((g) => g.id);
  check(JSON.stringify(order.map((c) => c.id)) === JSON.stringify(todoIds.concat(['calcudoku', 'futoshiki'])),
    'not done first in My games order, the 2 done last: ' + order.map((c) => c.id + (c.done ? '*' : '')).join(' '));
  check(order.slice(ND - 2).every((c) => c.done && c.tick && c.fs < order[0].fs && c.h >= 44) && order.slice(0, ND - 2).every((c) => !c.done && !c.tick),
    'the 2 done chips are ticked, smaller and still 44 px tall');
  await page.focus('#today-list a.chip');
  const tabbed = [];
  for (let i = 0; i < ND; i++) { tabbed.push(await page.evaluate(() => document.activeElement.dataset.game)); await page.keyboard.press('Tab'); }
  check(JSON.stringify(tabbed) === JSON.stringify(order.map((c) => c.id)) && order.every((c, i) => !i || c.left > order[i - 1].left), 'Tab order matches the left-to-right order');
  check(!(await page.isVisible('#today-all')), 'no "All done" line while some are left');

  // All done: one quiet line instead of the strip.
  await page.evaluate((ids) => ids.forEach((id) => Stats.record(id, { result: 'win', timeMs: 1000, level: 'easy', daily: true })),
    DAILY.map((g) => g.stats[0]).filter((id) => id !== 'calcudoku' && id !== 'futoshiki'));
  await page.goto(BASE);
  check(await page.isVisible('#today-all') && (await page.textContent('#today-all')) === `All ${ND} done today` &&
    !(await page.isVisible('#today-list')) && !(await page.isVisible('#today-count')), `all done: one line "All ${ND} done today", strip and count hidden`);
  await page.focus('#today-all');
  await page.keyboard.press('Enter');
  check(await page.getAttribute('#today-all', 'aria-expanded') === 'true' && await page.locator('#today-list a.chip.done:visible').count() === ND,
    'Enter on the line opens the done chips');
  // Only 1 daily in My games: "Done today".
  await setMine(['futoshiki', 'snake']);
  await page.goto(BASE);
  check((await page.textContent('#today-all')) === 'Done today', 'one daily, solved: "Done today"');
  await setMine(['snake']);
  await page.goto(BASE);
  check(!(await page.isVisible('#today')), 'no daily in My games: no Today');
  await page.evaluate(() => localStorage.removeItem('og.stats.v1'));
  // Streak line on a My games card.
  await setMine(['sudoku', 'word']);
  await page.evaluate(() => Stats.record('word', { result: 'win', daily: true }));
  await page.goto(BASE);
  check((await page.textContent('a.game-card[data-game="word"] .c-meta')) === '1-day streak' && !(await page.isVisible('a.game-card[data-game="sudoku"] .c-meta')),
    'a streak shows on its My games card');
  await page.evaluate(() => localStorage.removeItem('og.stats.v1'));

  // ---- Continue: one row per game, the latest first (also for games not in My games) ----
  await setMine(['sudoku', 'word']);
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
  check((await page.textContent('#continue')).startsWith('Continue: Sudoku E-00001 '), 'after opening Sudoku again, Continue picks Sudoku');
  await page.click('a.game-card[href="games/word/"]');
  await page.waitForSelector('.key');
  await page.goBack();
  await page.waitForTimeout(300);
  check((await page.textContent('#continue')).startsWith('Continue: Word'), 'Back to the menu: Continue follows the game just left');
  await setMine(['dice']);
  await page.goto(BASE);
  check((await page.$$eval('#continue-list a.continue', (as) => as.length)) === 2, 'Continue keeps rows for games not in My games');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await setMine(['sudoku', 'dice', 'word']);
    await page.goto(BASE);
    await shot(`home-continue-light-${w}`);
    await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
    await page.goto(BASE);
    await shot(`home-continue-dark-${w}`);
    await page.goto(BASE + '#categories');
    await shot(`categories-top-dark-${w}`, { fullPage: false });
    await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  }

  // ---- 390 to 290 px: no sideways scroll; My games 2 a row, 1 under 300 ----
  await setMine(ALL);
  for (const [w, cols] of [[390, 2], [320, 2], [290, 1]]) {
    await page.setViewportSize({ width: w, height: 700 });
    await page.goto(BASE);
    const fit = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#mine-list a.game-card')].slice(0, 4).map((a) => a.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, cols: new Set(cards.map((r) => Math.round(r.top))).size, n: cards.length,
        right: Math.max(...[...document.querySelectorAll('a.game-card, .tab, #mine-edit, #continue, footer')].map((x) => x.getBoundingClientRect().right)) };
    });
    check(fit.sw <= w && fit.right <= w && fit.n / fit.cols === cols, `${w}px My games: no sideways scroll (${fit.sw}), ${cols} card(s) a row`);
    await page.goto(BASE + '#categories');
    const fc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth,
      right: Math.max(...[...document.querySelectorAll('.cat-row .c-add, .cat-row a.card')].map((x) => x.getBoundingClientRect().right)) }));
    check(fc.sw <= w && fc.right <= w, `${w}px Categories: no sideways scroll (${fc.sw})`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE);
  const small = await page.$$eval('#today-list a.chip, .tab, #mine-edit, #add-more, footer .btn:not([hidden])', (xs) => xs.filter((x) => x.getBoundingClientRect().height < 44).length);
  await page.goto(BASE + '#categories');
  const small2 = await page.$$eval('.c-add', (xs) => xs.filter((x) => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).length);
  check(small === 0 && small2 === 0, 'chips, tabs, Edit, Add games, Add / Remove and footer buttons are 44 px or more');
  check(await page.isVisible('footer a.stats-link[href="stats/"]') && await page.isVisible('#fx-toggle') && await page.isVisible('#check-update') &&
    (await page.textContent('#app-version')).startsWith('Version v') && await page.locator('[data-theme-switch] [data-theme-set]').count() === 3,
    'footer on Categories too: Stats, Effects, theme switch, version, Check for updates');

  // ---- reduced motion ----
  await page.goto(BASE);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const tr = await page.$eval('.today-all .chev', (c) => [getComputedStyle(c).transitionProperty, parseFloat(getComputedStyle(c).transitionDuration)]);
  check(tr[0] === 'none' || tr[1] <= 0.01, 'reduced motion: the All done chevron does not animate: ' + tr);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // ---- offline: both views work with the network off ----
  await context.setOffline(true);
  await page.goto(BASE);
  const offMine = await page.locator('#mine-list a.game-card').count();
  await page.click('#tab-cats');
  check(offMine === N && await page.locator('#groups a.card').count() === N, 'offline: My games and Categories both draw');
  await context.setOffline(false);

  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(external.length === 0, 'no external requests' + (external.length ? ': ' + external : ''));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const notPre = [...requested].filter((u) => u.startsWith(BASE) && !u.includes('?') && !u.includes('#') && !u.endsWith('sw.js'))
    .map((u) => './' + u.slice(BASE.length)).filter((p) => !sw.includes(`'${p === './' ? './' : p}'`));
  check(notPre.length === 0, 'every file the menu loads is precached' + (notPre.length ? ': ' + notPre : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
