// Browser test for the home menu (v1.44.0): My games, Categories, add / remove / move, first-load
// migration, a new game, Continue (v1.204.0: no Today; Stats and Configuration in ☰), 320 px. v1.211.0 Home, the Stats list, stats in the sheet. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_PORT=8590] node tests/e2e-menu.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Menu = require('../js/menu.js');
const GameLog = require('../js/menu/gamelog.js');
const CL = require('../js/changelog.js');
const CLOLD = require('../js/changelog-old.js');
const TITLE = require('../js/title.js');
const Posters = require('../js/menu/posters.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-menu');
const SHOTS = process.argv[3] || null;
// E2E_PORT, or 8700-8799 skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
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
  // v1.202.0 Categories is in the menu sheet (☰).
  const goCats = async () => { await page.click('#menu-open'); await page.click('#tab-cats'); };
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
  check(await page.locator('#today, #today-list, .today-all').count() === 0, 'v1.204.0: no Today section on the home');
  const s0 = await saved();
  check(JSON.stringify(s0.ids) === JSON.stringify(['sudoku', 'dice', 'word']) && s0.seen.length === N, 'og.mygames.v1 saved, every game seen');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await shot(`home-new-light-${w}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- Categories: every game, by group, in order ----
  await goCats();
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
  check(await page.locator('#groups .new-tag').count() === 0 && !(await page.isVisible('#menu-new')) && await page.getAttribute('#menu-new', 'hidden') !== null, 'no New marks for a new player (none on ☰)');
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
  check(await page.isVisible('#mine-empty') && !(await page.isVisible('#mine-edit')) &&
    await page.evaluate(() => document.activeElement.id) === 'add-more', 'all removed: "No games here yet", no Edit, focus on Add games');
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
  check(await page.isVisible('#menu-new') && (await page.textContent('#menu-new')) === '2' && (await page.getAttribute('#menu-open', 'aria-label')) === 'Menu, 2 new games',
    'the ☰ button shows 2 new (and says so to a screen reader)');
  await page.click('#menu-open');
  check(await page.isVisible('#cats-new') && (await page.textContent('#cats-new')) === '2 new', 'in the menu, the Categories row says 2 new');
  await page.keyboard.press('Escape');
  await goCats();
  const news = await page.$$eval('#groups .new-tag', (ts) => ts.map((t) => t.closest('a.card').dataset.game));
  check(JSON.stringify(news.sort()) === JSON.stringify(['hive', 'tile']), 'New marks on the two new games: ' + news);
  await shot('categories-new-light-390', { fullPage: false });
  await page.click('button.c-add[data-game="hive"]');
  check(await page.locator('a.card[data-game="hive"] .new-tag').count() === 0 && (await page.textContent('#cats-new')) === '1 new', 'adding one clears its mark');
  await page.click('a.card[data-game="tile"]');
  await page.waitForURL((u) => u.pathname.endsWith('/games/tile/'));
  await page.goto(BASE + '#categories');
  check(await page.locator('#groups .new-tag').count() === 0 && !(await page.isVisible('#menu-new')), 'opening the other clears its mark too (and the one on ☰)');

  // ---- v1.204.0: no Today. ?daily still opens each daily game's puzzle (a link a player can keep). ----
  await page.evaluate(() => localStorage.clear());
  await setMine(ALL);
  await page.goto(BASE);
  check(await page.locator('#today, #today-list, a.chip').count() === 0, 'every game in My games: still no Today');
  const ND = DAILY.length;
  let opened = 0;
  for (const g of DAILY) {
    await page.goto(BASE + g.url + '?daily');
    try {
      await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 });
      opened++;
    } catch (e) { console.log('  no Daily tag on ' + g.id); }
    check(!page.url().includes('daily'), `${g.id}: ?daily is dropped from the address`);
  }
  check(opened === ND, `every ?daily link opens today's daily, Daily tag shown (${opened}/${ND})`);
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
  // v1.204.0: 3 rows at most. With 5 in progress: 2 rows and "3 more in progress", which shows the rest.
  await page.evaluate(() => {
    const t = { solved: false, elapsed: 5000, history: [1] };
    localStorage.setItem('og.calcudoku.v1', JSON.stringify(Object.assign({ code: 'C-1' }, t)));
    localStorage.setItem('og.futoshiki.v1', JSON.stringify(Object.assign({ code: 'F-1' }, t)));
    localStorage.setItem('og.dice.v2', JSON.stringify({ code: 'K7Q2M', phase: 'battle', floor: 2 }));
  });
  await page.goto(BASE);
  const cap = await page.evaluate(() => ({ rows: document.querySelectorAll('#continue-list a.continue').length,
    more: (document.querySelector('#continue-list .c-mb') || {}).textContent, h: Math.round(document.getElementById('continue-wrap').getBoundingClientRect().height) }));
  check(cap.rows === 2 && cap.more === '3 more in progress' && cap.h < 160, '5 in progress: 2 rows and "3 more in progress" (' + JSON.stringify(cap) + ')');
  await page.focus('#continue-list .c-mb');
  await page.keyboard.press('Enter');
  const capd = await page.evaluate(() => ({ rows: document.querySelectorAll('#continue-list a.continue').length, more: !!document.querySelector('#continue-list .c-mb'),
    focus: document.activeElement === document.querySelectorAll('#continue-list a.continue')[2] }));
  check(capd.rows === 5 && !capd.more && capd.focus, 'Enter on it shows all 5, focus on the 3rd: ' + JSON.stringify(capd));
  await page.evaluate(() => ['og.calcudoku.v1', 'og.futoshiki.v1', 'og.dice.v2'].forEach((k) => localStorage.removeItem(k)));
  await page.goto(BASE);
  check((await page.$$eval('#continue-list a.continue', (as) => as.length)) === 2 && !(await page.isVisible('#continue-list .c-mb')), '2 in progress: 2 rows, no "more" row');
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
  const small = await page.$$eval('.hb-b, #mine-edit, #add-more, footer .btn:not([hidden])', (xs) => xs.filter((x) => x.getBoundingClientRect().height < 44).length);
  await page.goto(BASE + '#categories');
  const small2 = await page.$$eval('.c-add', (xs) => xs.filter((x) => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).length);
  check(small === 0 && small2 === 0, 'Search and ☰, Edit, All games, Add / Remove and footer buttons are 44 px or more');
  check(await page.isVisible('#check-update') && (await page.textContent('#app-version')).startsWith('Version v') &&
    await page.locator('footer .stats-link, footer [data-fx-toggle], footer [data-theme-set]').count() === 0 &&
    await page.locator('#cfg-sheet [data-theme-switch] [data-theme-set]').count() === 3 && await page.locator('#cfg-sheet [data-fx-toggle]').count() === 1,
    'footer on Categories too: version, Check for updates; Stats, Effects and the theme are not in it (they are in ☰)');

  // ---- Categories v2 (v1.122.0): search, chips, list / grid, Recently played ----
  const cvNames = () => page.$$eval('#groups a.card', (as) => as.map((a) => a.dataset.game));
  const cvPressed = () => page.$$eval('#cv-chips [aria-pressed="true"]', (bs) => bs.map((b) => b.dataset.chip));
  for (const theme of ['light', 'dark']) {
    for (const W of [390, 320]) {
      const tag = `${W}px ${theme}:`;
      await page.setViewportSize({ width: W, height: 844 });
      await page.evaluate((t) => {
        localStorage.clear();
        localStorage.setItem('og.theme.v1', t);
        localStorage.setItem('og.whatsnew.seen', 'v9.0.0');
        const now = Date.now();
        localStorage.setItem('og.recent.v1', JSON.stringify({ golf: now - 3 * 3600e3, chess: now - 60e3 * 5, sudoku: now - 30 * 3600e3, word: now - 5 * 86400e3, snake: now - 9 * 86400e3 }));
      }, theme);
      await setMine(['sudoku', 'word']);
      await page.goto(BASE + '#categories');
      await page.reload();   // a fresh page: the same address with a # alone does not reload
      const top = await page.evaluate(() => ({
        ph: document.getElementById('cv-q').placeholder, lbl: document.getElementById('cv-q').getAttribute('aria-label'),
        chips: [...document.querySelectorAll('#cv-chips .cv-chip')].map((b) => b.textContent),
        role: document.getElementById('cv-chips').getAttribute('role'), view: document.getElementById('cv-view').getAttribute('aria-label'),
        list: document.querySelectorAll('#groups .cat-row').length, grid: document.querySelectorAll('#groups .cv-tile').length,
        rec: [...document.querySelectorAll('#cv-recent a.cv-rcard')].map((a) => a.dataset.game + ' ' + a.querySelector('.cv-rago').textContent),
        sticky: getComputedStyle(document.querySelector('.cv-top')).position, bg: getComputedStyle(document.body).backgroundColor
      }));
      // v1.200.0: My games and Recent come after All (2 in My games, 5 played), then the groups.
      const wantChips = ['All ' + N, 'My games 2', 'Recent 5'].concat(Menu.CHIPS.slice(1).map((c) => c.name + ' ' + Menu.chipGames(c.id).length));
      check(top.ph === `Search ${N} games` && top.lbl === 'Search games' && top.role === 'group' && JSON.stringify(top.chips) === JSON.stringify(wantChips) &&
        JSON.stringify(await cvPressed()) === '["all"]', `${tag} search box, chips with counts in group order, All on: ` + top.chips.join(' | '));
      check(top.list === N && top.grid === 0 && top.view === 'Show as grid', `${tag} default view is the list (${top.list} rows)`);
      check(JSON.stringify(top.rec) === JSON.stringify(['chess 5 min ago', 'golf 3 h ago', 'sudoku Yesterday', 'word 5 days ago']), `${tag} Recently played: the last 4, with "ago": ` + top.rec);
      check(top.sticky === 'sticky' && (theme === 'dark') === (top.bg === 'rgb(18, 18, 18)'), `${tag} sticky search row; ${theme} theme`);
      const day = await page.evaluate(() => ({ s: !!document.querySelector('a.card[data-game="sudoku"] .cv-day'), snake: !!document.querySelector('a.card[data-game="snake"] .cv-day') }));
      check(day.s && !day.snake, `${tag} the small calendar on a daily game, none on Snake`);
      const fit0 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth,
        small: [...document.querySelectorAll('.cv-chip, #cv-view, .c-add, .cv-rcard')].filter((b) => b.getBoundingClientRect().height < 44).length }));
      check(fit0.sw <= W && fit0.small === 0, `${tag} fits (${fit0.sw}), chips and buttons 44 px tall`);
      await shot(`cats2-list-${theme}-${W}`, { fullPage: false });

      // Search "che": the three chess games; the chip jumps to All; the live line counts.
      await page.click('#cv-chips [data-chip="cards"]');
      check(JSON.stringify(await cvNames()) === JSON.stringify(Menu.chipGames('cards').map((g) => g.id)) && JSON.stringify(await cvPressed()) === '["cards"]' &&
        !(await page.isVisible('#cv-recent')), `${tag} chip Cards: only the card games, no Recently played`);
      await page.waitForFunction(() => document.getElementById('cv-live').textContent === 'Showing 9 games');
      check(true, `${tag} chip Cards: live line "Showing 9 games"`);
      await shot(`cats2-chip-cards-${theme}-${W}`, { fullPage: false });
      await page.fill('#cv-q', 'che');
      check(JSON.stringify(await cvNames()) === '["chess","animalchess","xiangqi"]' && JSON.stringify(await cvPressed()) === '["all"]' &&
        (await page.textContent('#groups .g-name')) === '3 games' && await page.isVisible('#cv-clear'), `${tag} search "che": Chess, Animal Chess, Chinese Chess; chip back to All`);
      await page.waitForFunction(() => document.getElementById('cv-live').textContent === 'Showing 3 games');
      check(true, `${tag} live line "Showing 3 games"`);
      await shot(`cats2-search-che-${theme}-${W}`, { fullPage: false });
      await page.fill('#cv-q', 'patience');
      check(JSON.stringify((await cvNames()).sort()) === '["golf","klondike","spider","suitsort"]', `${tag} tags: "patience" finds Klondike, Spider, FreeCell, Golf`);
      await page.fill('#cv-q', 'zebra');
      check((await page.textContent('.cv-e1')) === 'No games for \u201czebra\u201d' && await page.isVisible('#cv-empty-clear') && await page.locator('#groups a.card').count() === 0,
        `${tag} empty search: "No games for \u201czebra\u201d" + Clear search`);
      await shot(`cats2-empty-${theme}-${W}`, { fullPage: false });
      await page.click('#cv-empty-clear');
      check(await page.inputValue('#cv-q') === '' && await page.locator('#groups a.card').count() === N && await page.isVisible('#cv-recent') &&
        await page.evaluate(() => document.activeElement.id) === 'cv-q', `${tag} Clear search: every game back, focus in the box`);

      // Grid: remembered after reload; + / tick in the corner with a toast.
      await page.click('#cv-view');
      const g1 = await page.evaluate(() => {
        const t = [...document.querySelectorAll('#groups .cv-tile')], r = t.slice(0, 3).map((x) => x.getBoundingClientRect());
        return { n: t.length, row: new Set(r.map((x) => Math.round(x.top))).size, sw: document.documentElement.scrollWidth, lbl: document.getElementById('cv-view').getAttribute('aria-label'),
          add: [...document.querySelectorAll('.cv-add')].filter((b) => b.getBoundingClientRect().width < 44 || b.getBoundingClientRect().height < 44).length };
      });
      check(g1.n === N && g1.row === 1 && g1.sw <= W && g1.lbl === 'Show as list' && g1.add === 0, `${tag} grid: ${g1.n} tiles, 3 across, fits (${g1.sw}), corner taps 44 px`);
      await page.reload();
      check(await page.locator('#groups .cv-tile').count() === N && JSON.parse(await page.evaluate(() => localStorage.getItem('og.cats.v1'))).view === 'grid', `${tag} grid is remembered after reload`);
      await shot(`cats2-grid-${theme}-${W}`, { fullPage: false });
      await page.click('.cv-add[data-game="spider"]');
      check((await saved()).ids.includes('spider') && await page.getAttribute('.cv-add[data-game="spider"]', 'aria-pressed') === 'true' &&
        (await page.getAttribute('.cv-add[data-game="spider"]', 'aria-label')) === 'Remove Spider from My games' &&
        (await page.textContent('#cv-toast')) === 'Added Spider to My games' && await page.isVisible('#cv-toast'), `${tag} grid +: Spider added, tick, toast`);
      await shot(`cats2-grid-added-${theme}-${W}`, { fullPage: false });
      await page.click('.cv-add[data-game="sudoku"]');
      check(!(await saved()).ids.includes('sudoku') && (await page.textContent('#cv-toast')) === 'Removed Sudoku from My games' &&
        await page.evaluate(() => document.activeElement.dataset.game) === 'sudoku', `${tag} grid tick: Sudoku removed, toast, focus kept`);
      // Chip and view come back; the search text does not.
      await page.click('#cv-chips [data-chip="two"]');
      await page.fill('#cv-q', 'chess');
      await page.reload();
      check(JSON.stringify(await cvPressed()) === '["all"]' && await page.inputValue('#cv-q') === '' && await page.locator('#groups .cv-tile').count() === N,
        `${tag} after reload: grid kept, search text not kept (typing had moved the chip to All)`);
      await page.click('#cv-chips [data-chip="two"]');
      await page.reload();
      check(JSON.stringify(await cvPressed()) === '["two"]' && await page.locator('#groups .cv-tile').count() === Menu.chipGames('two').length, `${tag} chip Two players remembered after reload`);
      await page.click('#cv-view');
      await page.reload();
      check(await page.locator('#groups .cat-row').count() === Menu.chipGames('two').length && JSON.parse(await page.evaluate(() => localStorage.getItem('og.cats.v1'))).view === 'list',
        `${tag} back to list, remembered`);
    }
  }
  await page.evaluate(() => localStorage.removeItem('og.theme.v1'));
  await page.setViewportSize({ width: 390, height: 844 });

  // Keyboard: "/" to the box, Enter with one match opens it, Esc clears. Daily mark goes once done.
  await page.evaluate(() => localStorage.removeItem('og.cats.v1'));
  await page.goto(BASE + '#categories');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('/');
  check(await page.evaluate(() => document.activeElement.id) === 'cv-q', '"/" puts focus in the search box');
  await shot('cats2-focus-search-light-390', { fullPage: false });
  await page.keyboard.type('zz');
  await page.keyboard.press('Escape');
  check(await page.inputValue('#cv-q') === '' && await page.locator('#groups a.card').count() === N, 'Esc clears the search');
  await page.keyboard.type('fraction');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.pathname.endsWith('/games/fractions/'));
  check(true, 'Enter with one match opens that game');
  await page.goto(BASE + '#categories');
  check(await page.inputValue('#cv-q') === '', 'back on Categories: the box is empty');
  check(await page.locator('a.card[data-game="futoshiki"] .cv-day').count() === 1, 'Futoshiki shows the calendar before today\u2019s daily');
  await page.evaluate(() => Stats.record('futoshiki', { result: 'win', timeMs: 1000, level: 'easy', daily: true }));
  await page.reload();
  check(await page.locator('a.card[data-game="futoshiki"] .cv-day').count() === 0 && await page.locator('a.card[data-game="calcudoku"] .cv-day').count() === 1,
    'after today\u2019s daily: no calendar on Futoshiki, still one on CalcuDoku');
  await page.evaluate(() => localStorage.removeItem('og.stats.v1'));
  // A new player: no Recently played.
  await page.evaluate(() => localStorage.removeItem('og.recent.v1'));
  await page.reload();
  check(!(await page.isVisible('#cv-recent')), 'nothing played: no Recently played row');
  // Motion: a chip tap animates; under reduced motion it is instant.
  await page.click('#cv-chips [data-chip="word"]');
  const anim = await page.evaluate(() => document.getAnimations().filter((a) => a.constructor.name === 'Animation').length);
  await page.waitForTimeout(600);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.click('#cv-chips [data-chip="maths"]');
  await page.fill('#cv-q', 'sum');
  await page.click('#cv-view');
  const calmN = await page.evaluate(() => document.getAnimations().filter((a) => a.constructor.name === 'Animation').length);
  check(anim > 0 && calmN === 0, `motion: a chip tap slides (${anim}); reduced motion: chip, typing and the view switch are instant (${calmN})`);
  await shot('cats2-reduced-grid-light-390', { fullPage: false });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => localStorage.removeItem('og.cats.v1'));
  await setMine(ALL);

  // ---- Home v1.200.0: search box, Recently updated, dots, the game sheet, own chips (390 / 320 / 844, light + dark) ----
  {
    const LOG = CL.list.concat(CLOLD.list), IDX = GameLog.index(LOG), STRIP = GameLog.strip(IDX, ALL);
    const fresh = async (theme, card) => {
      await page.goto(BASE);
      await page.evaluate(([t, cv, card]) => {
        localStorage.clear();
        localStorage.setItem('og.theme.v1', t);
        localStorage.setItem('og.whatsnew.seen', card ? 'v1.12.0' : cv);
        const now = Date.now();
        localStorage.setItem('og.recent.v1', JSON.stringify({ dice: now - 3600e3, sudoku: now - 3 * 86400e3 }));
        localStorage.setItem('og.gamelog.v1', JSON.stringify({ dice: 'v1.196.0' }));
        // v1.204.0: a Sudoku in progress, so the first screen has Continue.
        localStorage.setItem('og.sudoku.v1', JSON.stringify({ code: 'E-00001', solved: false, elapsed: 754000, history: [1] }));
      }, [theme, CL.current, card]);
      await setMine(['sudoku', 'dice', 'word']);
      await page.goto(BASE);
      await page.waitForFunction(() => document.querySelectorAll('#upd-list a').length > 0, null, { timeout: 5000 }).catch(() => null);
    };
    let first = true;
    for (const theme of ['light', 'dark']) for (const W of [390, 320, 844]) {
      const tag = `v1.200.0 ${W}px ${theme}:`;
      await page.setViewportSize({ width: W, height: 844 });
      await fresh(theme, true);
      await page.waitForFunction(() => [...document.querySelectorAll('#upd-list img.upd-art')].every((i) => i.complete), null, { timeout: 5000 }).catch(() => null);
      const st = await page.evaluate(() => {
        const r = (e) => e.getBoundingClientRect();
        const tiles = [...document.querySelectorAll('#upd-list a.upd-tile')];
        const boxes = ['#wn-card', '#home-q', '#continue-wrap', '#today', '#upd', '#mine'].map((q) => document.querySelector(q))
          .filter((e) => e && e.offsetParent !== null).map((e) => [r(e).top, r(e).bottom]);
        let stack = true;
        for (let i = 1; i < boxes.length; i++) if (boxes[i][0] < boxes[i - 1][1] - 0.5) stack = false;
        let apart = true;
        for (let i = 1; i < tiles.length; i++) if (r(tiles[i]).left < r(tiles[i - 1]).right - 0.5 || Math.abs(r(tiles[i]).top - r(tiles[0]).top) > 0.5) apart = false;
        const cut = [...document.querySelectorAll('.upd-name, .upd-tag, #mine-list h3, #mine-list .c-sub, #upd .t-head')]
          .filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 20));
        // Every word on a tile stays inside it.
        const spill = tiles.filter((a) => [...a.querySelectorAll('.upd-tag, .upd-name, .upd-hook')].some((e) => r(e).left < r(a).left - 0.5 || r(e).right > r(a).right + 0.5 || r(e).bottom > r(a).bottom + 0.5)).map((a) => a.dataset.game);
        const small = [...document.querySelectorAll('#upd-list a, #mine-list .g-info, #upd .t-link, .hb-b')].filter((e) => r(e).height < 44 || r(e).width < 44).length;
        const art = tiles.map((a) => { const i = a.querySelector('img.upd-art'); return i ? { src: i.getAttribute('src'), ok: i.complete && i.naturalWidth === 320, alt: i.alt, hid: i.getAttribute('aria-hidden') } : null; });
        // Words on art: white on the scrim (the ::after gradient), which is at least 74% black under the hook.
        const ink = tiles.filter((a) => a.classList.contains('art')).map((a) => [getComputedStyle(a.querySelector('.upd-name')).color, getComputedStyle(a, '::after').backgroundImage.slice(0, 15)]);
        const bar = document.querySelector('header.bar'), h1 = document.getElementById('app-title');
        return { ids: tiles.map((a) => a.dataset.game), tags: tiles.map((a) => a.querySelector('.upd-tag').firstChild.textContent.trim()),
          hooks: tiles.map((a) => { const h = a.querySelector('.upd-hook'); return h ? h.textContent : null; }), labels: tiles.map((a) => a.getAttribute('aria-label')),
          dates: tiles.map((a) => a.querySelector('time').getAttribute('datetime')), hrefs: tiles.map((a) => a.getAttribute('href')),
          art, ink, spill, stack, apart, cut, small, sw: document.documentElement.scrollWidth,
          barH: Math.round(r(bar).height), btns: [...bar.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')), h1: h1.textContent, h1w: r(h1).width,
          title: document.title, tabs: !!document.querySelector('.tabs'), introTop: !!document.querySelector('main > .intro, header .intro'),
          introFoot: !!document.querySelector('footer .intro'), qHidden: document.getElementById('home-q').hidden, stripTop: Math.round(r(document.getElementById('upd')).top),
          dotDice: !!document.querySelector('#mine-list a[data-game="dice"] .g-dot'), dotWord: !!document.querySelector('#mine-list a[data-game="word"] .g-dot'),
          infos: document.querySelectorAll('#mine-list .g-info').length,
          cont: (() => { const c = document.getElementById('continue'); return c && c.offsetParent ? { t: c.textContent, h: Math.round(r(document.getElementById('continue-wrap')).height),
            above: r(document.getElementById('continue-wrap')).bottom <= r(document.getElementById('upd')).top } : null; })(),
          today: document.querySelectorAll('#today, #today-list, a.chip').length };
      });
      check(st.cont && st.cont.t.startsWith('Continue: Sudoku') && st.cont.h <= 60 && st.cont.above && st.today === 0,
        `${tag} v1.204.0 Continue first (one row, ${st.cont && st.cont.h} px), above the strip; no Today: ` + JSON.stringify(st.cont));
      check(JSON.stringify(st.ids) === JSON.stringify(STRIP.map((x) => x.id)) && st.ids.length === 7, `${tag} Recently updated: the 7 games changed last, from What’s new: ` + st.ids);
      check(JSON.stringify(st.tags) === JSON.stringify(STRIP.map((x) => (x.nw ? 'New' : 'Updated'))) && JSON.stringify(st.dates) === JSON.stringify(STRIP.map((x) => x.d)) &&
        st.hrefs.every((h, i) => h === 'games/' + st.ids[i] + '/'), `${tag} each tile: New / Updated, its date, opens its game: ` + st.tags);
      check(JSON.stringify(st.hooks) === JSON.stringify(STRIP.map((x) => x.h || null)) && st.labels.every((l, i) => l.startsWith(Menu.GAMES.find((g) => g.id === st.ids[i]).name + ', ') && (!STRIP[i].h || l.includes(STRIP[i].h))),
        `${tag} v1.202.0 each tile has its hook from What’s new, and one label for screen readers: ` + st.hooks.join(' | '));
      check(st.art.every((a, i) => (Posters.files[st.ids[i]] ? a && a.ok && a.src === 'img/posters/' + Posters.files[st.ids[i]] && a.alt === '' && a.hid === 'true' : a === null)),
        `${tag} v1.202.0 posters: the shipped art for ${Object.keys(Posters.files).length}, loaded; the big icon for ${Posters.none.join(', ') || 'none'}`);
      check(st.ink.length && st.ink.every((x) => x[0] === 'rgb(255, 255, 255)' && x[1].startsWith('linear-gradient')) && st.spill.length === 0,
        `${tag} words on art: white on the dark scrim, nothing spills out of a tile: ` + JSON.stringify(st.spill));
      check(st.stack && st.apart && st.cut.length === 0 && st.small === 0 && st.sw <= W, `${tag} no overlap, no cut text, 44 px taps, fits (${st.sw}): ` + JSON.stringify(st.cut));
      check(JSON.stringify(st.btns) === '["Search","Menu"]' && st.barH <= 52 && st.h1 === TITLE.name && st.h1w <= 1 && st.title === TITLE.name && !st.tabs && !st.introTop && st.introFoot && st.qHidden,
        `${tag} v1.202.0 top bar: only Search and ☰ (${st.barH} px), the name in a hidden h1 and the tab title, no tabs, the line in About, search closed`);
      check(st.dotDice && !st.dotWord && st.infos === 3, `${tag} dot on Pip Climb (changed since played), none on Word (never played); an (i) on each card`);
      await shot(`home2-${theme}-${W}`, { fullPage: true });

      // The sheet: Pip Climb's info. Play, star on, its own What's new; the dot goes.
      await page.click('#mine-list li[data-game="dice"] .g-info');
      await page.waitForFunction(() => document.querySelectorAll('#gs-list li').length > 0, null, { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(320);   // the sheet slides up 24 px first
      const sh = await page.evaluate(() => {
        const d = document.getElementById('g-sheet'), r = d.getBoundingClientRect();
        const cut = [...d.querySelectorAll('h2, .gs-sub, .gs-play, .gs-star, .gs-v, .gs-list li, .gs-all')].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
        return { open: d.open, name: d.querySelector('#gs-name').textContent, play: d.querySelector('#gs-play').getAttribute('href'),
          star: d.querySelector('#gs-star').getAttribute('aria-pressed'), vs: [...d.querySelectorAll('.gs-v b')].map((b) => b.textContent),
          all: d.querySelector('#gs-all').getAttribute('href'), left: r.left, right: r.right, bottom: r.bottom, vh: innerHeight, cut,
          focus: document.activeElement && document.activeElement.id,
          seen: JSON.parse(localStorage.getItem('og.gamelog.v1')).dice };
      });
      const want = GameLog.forGame(LOG, 'dice').slice(0, 3).map((v) => v.version);
      check(sh.open && sh.name === 'Pip Climb' && sh.play === 'games/dice/' && sh.star === 'true' && JSON.stringify(sh.vs) === JSON.stringify(want) &&
        sh.all === 'whatsnew/?game=dice' && sh.focus === 'gs-play', `${tag} sheet: Pip Climb, Play, star on, its last 3 versions ${sh.vs}, link to its log`);
      check(sh.left >= -0.5 && sh.right <= W + 0.5 && sh.bottom <= sh.vh + 0.5 && sh.cut === 0 && sh.seen === CL.current, `${tag} sheet fits, nothing cut; read = seen (${sh.seen}): ` + JSON.stringify([sh.left, sh.right, sh.bottom, sh.vh, sh.cut]));
      await page.screenshot({ path: SHOTS ? path.join(SHOTS, `home2-sheet-${theme}-${W}.png`) : path.join(OUT, 'sheet.png') });
      await page.keyboard.press('Escape');
      check(!(await page.evaluate(() => document.getElementById('g-sheet').open)) && await page.evaluate(() => !document.querySelector('#mine-list a[data-game="dice"] .g-dot') &&
        document.activeElement.matches('#mine-list li[data-game="dice"] .g-info')), `${tag} Esc closes, focus back on (i), the dot is gone`);

      // v1.202.0 Search: closed until the button (or /) opens it, with the cursor in it; it lists the games that match.
      const hq = () => page.evaluate(() => ({ open: !document.getElementById('home-q').hidden, exp: document.getElementById('q-open').getAttribute('aria-expanded'),
        focus: document.activeElement && document.activeElement.id, rows: [...document.querySelectorAll('#hq-res a.hq-row')].map((a) => a.dataset.game),
        v: document.getElementById('hq-in').value, h: Math.round(document.getElementById('home-q').getBoundingClientRect().height) }));
      await page.click('#q-open');
      let q1 = await hq();
      check(q1.open && q1.exp === 'true' && q1.focus === 'hq-in' && q1.h >= 44, `${tag} Search opens the box, cursor in it: ` + JSON.stringify(q1));
      await page.keyboard.type('swap');
      q1 = await hq();
      check(JSON.stringify(q1.rows) === '["pipswap"]', `${tag} search "swap": Pip Swap: ` + q1.rows);
      await shot(`home3-search-${theme}-${W}`, { fullPage: false });
      await page.click('#mine-h');
      check((await hq()).open, `${tag} a tap outside keeps the box while it has words`);
      await page.click('#hq-in');
      await page.keyboard.press('Escape');
      q1 = await hq();
      check(!q1.open && q1.exp === 'false' && q1.focus === 'q-open' && q1.v === '' && q1.rows.length === 0, `${tag} Esc closes and clears it, focus back on Search`);
      await page.keyboard.press('/');
      check((await hq()).open && (await hq()).focus === 'hq-in', `${tag} the / key opens it`);
      await page.click('#mine-h');
      check(!(await hq()).open, `${tag} a tap outside an empty box closes it`);
      await page.click('#q-open');
      await page.keyboard.type('sud');
      await page.click('#hq-clear');
      q1 = await hq();
      check(!q1.open && q1.v === '' && q1.focus === 'q-open', `${tag} the x clears and closes it`);
      // The menu: a modal sheet; focus starts on My games and stays inside; Esc closes it.
      await page.click('#menu-open');
      const ms = await page.evaluate(() => ({ open: document.getElementById('menu-sheet').open, exp: document.getElementById('menu-open').getAttribute('aria-expanded'),
        focus: document.activeElement.id, rows: [...document.querySelectorAll('#menu-sheet .m-row')].map((a) => [a.id, a.getBoundingClientRect().height >= 44]),
        fits: (() => { const b = document.getElementById('menu-sheet').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })() }));
      check(ms.open && ms.exp === 'true' && ms.focus === 'tab-mine' && JSON.stringify(ms.rows.map((x) => x[0])) === '["tab-mine","tab-cats","m-news","m-stats","m-cfg","m-about"]' && ms.rows.every((x) => x[1]) && ms.fits,
        `${tag} ☰: My games, Categories, What’s new, Stats, Configuration, About (44 px rows); focus on My games: ` + JSON.stringify(ms));
      await page.waitForTimeout(250);   // the sheet fades in
      await shot(`home3-menu-${theme}-${W}`, { fullPage: false });
      let inside = true;
      for (let k = 0; k < 8; k++) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('#menu-sheet')))) inside = false; }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);   // the dialog's close event comes after the key
      const mc = await page.evaluate(() => [document.getElementById('menu-sheet').open, document.getElementById('menu-open').getAttribute('aria-expanded'), document.activeElement.id]);
      check(inside && JSON.stringify(mc) === '[false,"false","menu-open"]', `${tag} focus stays in the menu; Esc closes it, focus back on ☰: ` + mc);
      // v1.211.0 Home at the left of the bar: goes to My games from any view; "you are here" on My games.
      const hb = await page.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect(), h = r('home-btn'), q = r('q-open'), m = r('menu-open');
        return { cur: document.getElementById('home-btn').getAttribute('aria-current'), label: document.getElementById('home-btn').getAttribute('aria-label'),
          w: Math.round(h.width), h: Math.round(h.height), row: Math.abs(h.top - q.top) < 1 && Math.abs(q.top - m.top) < 1, order: h.right <= q.left && q.right <= m.left,
          bar: Math.round(document.querySelector('.bar.hb').getBoundingClientRect().height), col: getComputedStyle(document.getElementById('home-btn')).color,
          fg: getComputedStyle(document.getElementById('q-open')).color };
      });
      check(hb.cur === 'page' && hb.label === 'Home: My games' && hb.w >= 44 && hb.h >= 44 && hb.row && hb.order && hb.bar <= 52 && hb.col !== hb.fg,
        `${tag} v1.211.0 Home, Search, ☰ in one slim row (${hb.bar} px); Home greyed as current on My games: ` + JSON.stringify(hb));
      // v1.211.0 ☰ > Stats: the home Stats list, one row a game with stats; a row opens that game's (i) sheet at its stats.
      check(await page.getAttribute('#m-stats', 'href') === '#stats', `${tag} ☰ > Stats links to the home Stats list (#stats)`);
      const keptStats = await page.evaluate(() => [localStorage.getItem('og.stats.v1'), localStorage.getItem('og.recent.v1')]);
      await page.evaluate(() => {
        const k = Stats.dayKey();
        localStorage.setItem('og.stats.v1', JSON.stringify({ v: 1, games: {
          sudoku: { played: 7, won: 5, streak: 2, bestStreak: 3, lastDay: k, best: { easy: { timeMs: 999000 } }, sums: {}, dist: {} },
          word: { played: 4, won: 4, streak: 1, bestStreak: 4, lastDay: k, best: {}, sums: {}, dist: { 3: 2, 4: 1, 5: 1 } },
          '2048': { played: 3, won: 0, streak: 0, bestStreak: 0, lastDay: k, best: { all: { score: 5120 } }, sums: {}, dist: {} } } }));
        localStorage.setItem('og.recent.v1', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('og.recent.v1') || '{}'), { word: Date.now() + 9e9, sudoku: Date.now() + 8e9, '2048': 1 })));
      });
      await page.click('#menu-open');
      await page.click('#m-stats');
      await page.waitForSelector('#st-list .st-row');
      const sl = await page.evaluate(() => ({ hash: location.hash, mine: document.getElementById('view-mine').hidden, cats: document.getElementById('view-cats').hidden,
        stats: !document.getElementById('view-stats').hidden, menu: document.getElementById('menu-sheet').open,
        rows: [...document.querySelectorAll('#st-list .st-row')].map((b) => [b.dataset.game, b.querySelector('.st-k').textContent]),
        small: [...document.querySelectorAll('#st-list .st-row')].filter((b) => b.getBoundingClientRect().height < 44).length,
        cut: [...document.querySelectorAll('.st-row .st-n, .st-row .st-k')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
        sw: document.documentElement.scrollWidth, home: document.getElementById('home-btn').getAttribute('aria-current'), cur: document.getElementById('m-stats').getAttribute('aria-current') }));
      check(sl.hash === '#stats' && sl.mine && sl.cats && sl.stats && !sl.menu && JSON.stringify(sl.rows) === '[["word","Played 4"],["sudoku","Solved 5"],["2048","Best score 5120"]]' &&
        sl.small === 0 && sl.cut === 0 && sl.sw <= W && sl.home === null && sl.cur === 'page',
        `${tag} Stats list: Word, Sudoku, 2048 (played last first) with one key number each; fits, 44 px rows: ` + JSON.stringify(sl));
      await shot(`home5-stats-${theme}-${W}`, { fullPage: false });
      await page.click('#st-list .st-row[data-game="sudoku"]');
      await page.waitForSelector('#stats-sudoku');
      await page.waitForTimeout(320);
      const gs = await page.evaluate(() => {
        const d = document.getElementById('g-sheet'), p = d.querySelector('#gs-stats');
        return { open: d.open, name: d.querySelector('#gs-name').textContent, focus: document.activeElement.id, shown: !p.hidden, secs: p.querySelectorAll('section.game').length,
          won: p.querySelector('[data-field="won"] dd').textContent, easy: p.querySelector('tr[data-level="easy"] td').textContent, log: !!d.querySelector('#gs-lh'),
          before: !!(p.compareDocumentPosition(d.querySelector('.gs-log')) & Node.DOCUMENT_POSITION_FOLLOWING),
          cut: [...p.querySelectorAll('dt, dd, th, td, .reset')].filter((e) => e.scrollWidth > e.clientWidth + 1).length, sw: d.scrollWidth <= d.clientWidth + 1 };
      });
      check(gs.open && gs.name === 'Sudoku' && gs.focus === 'gs-sh' && gs.shown && gs.secs === 1 && gs.won === '5' && gs.easy === '16:39' && gs.log && gs.before && gs.cut === 0 && gs.sw,
        `${tag} a row opens Sudoku's sheet at "Your stats" (solved 5, Easy 16:39), What's new under it, nothing cut: ` + JSON.stringify(gs));
      await shot(`home5-sheet-${theme}-${W}`, { fullPage: false });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      check(await page.evaluate(() => !document.getElementById('g-sheet').open && document.activeElement.matches('.st-row[data-game="sudoku"]')), `${tag} Esc closes it, focus back on the Sudoku row`);
      // A game with no stats: its sheet has no stats part.
      await page.evaluate(() => MenuParts.openSheet(document, 'chess', null));
      check(await page.evaluate(() => document.getElementById('gs-stats').hidden && !document.querySelector('#gs-stats section')), `${tag} Chess (no stats): no stats part in its sheet`);
      await page.keyboard.press('Escape');
      // Home from Stats, Categories and an open search goes to My games.
      await page.click('#home-btn');
      const back = async () => page.evaluate(() => ({ hash: location.hash, mine: !document.getElementById('view-mine').hidden, cur: document.getElementById('home-btn').getAttribute('aria-current'), q: document.getElementById('home-q').hidden }));
      let hm = await back();
      check(hm.hash === '' && hm.mine && hm.cur === 'page' && hm.q, `${tag} Home from Stats: My games: ` + JSON.stringify(hm));
      await goCats();
      check(await page.getAttribute('#home-btn', 'aria-current') === null, `${tag} on Categories Home is not current`);
      await page.click('#home-btn');
      hm = await back();
      check(hm.hash === '' && hm.mine && hm.cur === 'page', `${tag} Home from Categories: My games: ` + JSON.stringify(hm));
      await page.click('#q-open');
      await page.keyboard.type('sud');
      await page.click('#home-btn');
      hm = await back();
      check(hm.mine && hm.q && await page.inputValue('#hq-in') === '' && await page.evaluate(() => scrollY) === 0, `${tag} Home with the search open closes it, at the top`);
      // Search from the Stats view opens the box on My games.
      await page.click('#menu-open'); await page.click('#m-stats');
      await page.click('#q-open');
      hm = await back();
      check(hm.mine && !hm.q && await page.evaluate(() => document.activeElement.id) === 'hq-in', `${tag} Search on Stats opens the box on My games`);
      await page.click('#hq-clear');
      // Old links: stats/#stats-word opens Word's sheet at its stats; closing it leaves the Stats list.
      await page.goto(BASE + 'stats/#stats-word');
      await page.waitForSelector('#stats-word');
      const wl = await page.evaluate(() => ({ url: location.hash, name: document.getElementById('gs-name').textContent, three: document.querySelector('#stats-word li[data-n="3"] b').textContent }));
      check(wl.url === '#stats-word' && wl.name === 'Word' && wl.three === '2', `${tag} stats/#stats-word goes to Word's sheet at its stats (guess chart): ` + JSON.stringify(wl));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      check(await page.evaluate(() => location.hash === '#stats' && !document.getElementById('view-stats').hidden), `${tag} closing it leaves the Stats list`);
      await page.click('#home-btn');
      await page.evaluate((k) => { ['og.stats.v1', 'og.recent.v1'].forEach((n, i) => (k[i] == null ? localStorage.removeItem(n) : localStorage.setItem(n, k[i]))); }, keptStats);
      await page.reload();
      await page.waitForSelector('#mine-list li');
      // v1.204.0 ☰ > Configuration: its own modal sheet with Effects (+ Vibrate) and Auto / Light / Dark.
      await page.click('#menu-open');
      await page.click('#m-cfg');
      await page.waitForTimeout(250);
      const cf = await page.evaluate(() => {
        const d = document.getElementById('cfg-sheet'), b = d.getBoundingClientRect();
        const btns = [...d.querySelectorAll('button:not([hidden])')];
        return { open: d.open, menu: document.getElementById('menu-sheet').open, focus: document.activeElement.id,
          fits: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, small: btns.filter((x) => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).length,
          cut: btns.filter((x) => x.scrollWidth > x.clientWidth + 1).length, fx: d.querySelectorAll('[data-fx-toggle]').length, th: d.querySelectorAll('[data-theme-set]').length,
          pressed: (d.querySelector('[data-theme-set][aria-pressed="true"]') || {}).textContent };
      });
      check(cf.open && !cf.menu && cf.focus === 'fx-toggle' && cf.fits && cf.small === 0 && cf.cut === 0 && cf.fx === 1 && cf.th === 3 && cf.pressed === (theme === 'light' ? 'Light' : 'Dark'),
        `${tag} ☰ > Configuration: the sheet opens (menu closed), focus on Effects, Effects and 3 theme buttons, 44 px, fits: ` + JSON.stringify(cf));
      await shot(`home4-cfg-${theme}-${W}`, { fullPage: false });
      let cin = true;
      for (let k = 0; k < 7; k++) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('#cfg-sheet')))) cin = false; }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      const cc = await page.evaluate(() => [document.getElementById('cfg-sheet').open, document.activeElement.id]);
      check(cin && JSON.stringify(cc) === '[false,"menu-open"]', `${tag} focus stays in Configuration; Esc closes it, focus back on ☰: ` + cc);
      if (first) {
        // Settings are saved and applied: Effects off, Dark (or Light), across a reload; then back.
        const other = theme === 'light' ? 'dark' : 'light';
        await page.click('#menu-open'); await page.click('#m-cfg');
        await page.click('#fx-toggle');
        await page.click(`#cfg-sheet [data-theme-set="${other}"]`);
        await page.reload();
        const sv = await page.evaluate(() => ({ fx: JSON.parse(localStorage.getItem('og.fx.v1') || '{}').on, th: localStorage.getItem('og.theme.v1'),
          html: document.documentElement.getAttribute('data-theme'), on: window.FX && FX.on(), btn: document.getElementById('fx-toggle').getAttribute('aria-pressed'),
          tb: document.querySelector('#cfg-sheet [data-theme-set][aria-pressed="true"]').getAttribute('data-theme-set') }));
        check(sv.fx === false && sv.on === false && sv.btn === 'false' && sv.th === other && sv.html === other && sv.tb === other,
          `${tag} Configuration: Effects off and ${other} are saved and applied after a reload: ` + JSON.stringify(sv));
        // The backdrop closes it too.
        await page.click('#menu-open'); await page.click('#m-cfg');
        await page.click('#fx-toggle');
        await page.click(`#cfg-sheet [data-theme-set="${theme}"]`);
        await page.mouse.click(5, W === 844 ? 990 : 830);
        await page.waitForTimeout(80);
        check(!(await page.evaluate(() => document.getElementById('cfg-sheet').open)) && await page.evaluate(() => FX.on() && localStorage.getItem('og.theme.v1')) === theme,
          `${tag} back to Effects on and ${theme}; a tap on the backdrop closes Configuration`);
      }
      // Routes: ☰ > Categories is #categories; Back is My games again; All games at the end of My games opens Categories.
      await goCats();
      check(page.url().endsWith('#categories') && await page.isVisible('#view-cats') && !(await page.evaluate(() => document.getElementById('menu-sheet').open)), `${tag} ☰ > Categories: #categories, the sheet closes`);
      await page.goBack();
      await page.waitForFunction(() => !document.getElementById('view-mine').hidden, null, { timeout: 3000 }).catch(() => null);
      check(!page.url().includes('#') && await page.isVisible('#view-mine'), `${tag} Back from Categories: My games`);
      check((await page.textContent('#add-more')).trim() === 'All games', `${tag} My games ends with All games`);
      await page.click('#add-more');
      check(page.url().endsWith('#categories') && await page.isVisible('#view-cats'), `${tag} All games opens Categories`);
      await page.goto(BASE);
      await page.waitForSelector('#upd-list a');
      if (!first) continue;
      first = false;
      // Star off from the sheet: Word leaves My games; star on again puts it back.
      await page.click('#mine-list li[data-game="word"] .g-info');
      await page.click('#gs-star');
      check(JSON.stringify((await saved()).ids) === '["sudoku","dice"]' && await page.getAttribute('#gs-star', 'aria-pressed') === 'false' && !(await mineIds()).includes('word'),
        `${tag} star off: Word leaves My games`);
      await page.click('#gs-star');
      check(JSON.stringify((await saved()).ids) === '["sudoku","dice","word"]', `${tag} star on: Word back, last`);
      await page.click('#gs-close');
      await page.goto(BASE + '#categories');
      // Search on Categories: the Search button puts the cursor in that page's box.
      await page.click('#q-open');
      check(await page.evaluate(() => document.activeElement.id) === 'cv-q', `${tag} on Categories, Search goes to its own box`);
      await page.keyboard.type('swap');
      check(JSON.stringify(await cvNames()) === '["pipswap"]', `${tag} Categories search "swap": Pip Swap`);
      await page.click('#cv-clear');
      await page.click('#cv-chips [data-chip="mine"]');
      check(JSON.stringify(await cvNames()) === '["sudoku","dice","word"]', `${tag} chip My games: the starred list in its order`);
      await page.click('#cv-chips [data-chip="recent"]');
      check(JSON.stringify(await cvNames()) === '["dice","sudoku"]', `${tag} chip Recent: latest first`);
      // A row's (i) in Categories opens the sheet too.
      await page.click('#groups .cat-row[data-k="sudoku"] .g-info');
      check(await page.evaluate(() => document.getElementById('g-sheet').open && document.getElementById('gs-name').textContent === 'Sudoku'), `${tag} Categories row (i) opens the sheet`);
      await page.keyboard.press('Escape');
      // Tapping a strip tile opens the game and keeps the version for it.
      await page.evaluate(() => localStorage.removeItem('og.sudoku.v1'));
      await page.goto(BASE);
      const t0 = STRIP[0].id;
      await page.click(`#upd-list a[data-game="${t0}"]`);
      await page.waitForURL('**/games/' + t0 + '/**');
      check(JSON.parse(await page.evaluate(() => localStorage.getItem('og.gamelog.v1')))[t0] === CL.current, `${tag} a strip tile opens ${t0}; seen = ${CL.current}`);
      await page.goto(BASE);
      await page.evaluate(() => localStorage.removeItem('og.cats.v1'));
    }
    // v1.202.0 About: the footer, with the name and the line that used to be at the top (v1.204.0: settings in Configuration).
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE);
    await page.click('#menu-open');
    await page.click('#m-about');
    await page.waitForTimeout(400);
    const ab = await page.evaluate(() => ({ focus: document.activeElement.id, text: document.getElementById('about').textContent, top: Math.round(document.getElementById('about').getBoundingClientRect().top), h: innerHeight }));
    check(ab.focus === 'about' && ab.text.includes('About ' + TITLE.name) && ab.text.includes('No ads. No tracking. Works without internet.') && ab.top < ab.h,
      '☰ > About: About ' + TITLE.name + ', the line; in view with focus: ' + JSON.stringify([ab.focus, ab.top]));
    // Drift: the posters slide a few px as the strip scrolls; the New chip shines. Neither with reduced motion.
    const motion = async () => {
      await page.goto(BASE);
      await page.waitForSelector('#upd-list img.upd-art');
      return page.evaluate(async () => {
        const h = document.getElementById('upd-list');
        h.scrollLeft = 220; h.dispatchEvent(new Event('scroll'));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const px = [...h.querySelectorAll('.upd-art')].map((i) => i.style.getPropertyValue('--px')).filter((v) => v && v !== '0.0px').length;
        const tr = [...h.querySelectorAll('.upd-art')].map((i) => getComputedStyle(i).transform).filter((t) => t !== 'none').length;
        const t = h.querySelector('.upd-tag'); t.classList.add('nw');
        return { px, tr, sh: getComputedStyle(t).animationName };
      });
    };
    const mv = await motion();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const mr = await motion();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(mv.px > 0 && mv.tr > 0 && mv.sh === 'upd-sh' && mr.px === 0 && mr.tr === 0 && mr.sh === 'none',
      `posters drift as the strip scrolls (${mv.px}) and New shines; reduced motion: still (${mr.px}, ${mr.sh})`);
    // The index is kept a version: the next visit does not load the older list again.
    await page.setViewportSize({ width: 390, height: 844 });
    const oldReq = [];
    const onReq = (r) => { if (/changelog-old\.js/.test(r.url())) oldReq.push(r.url()); };
    await page.goto(BASE);
    page.on('request', onReq);
    await page.reload();
    await page.waitForSelector('#upd-list a');
    page.off('request', onReq);
    check(oldReq.length === 0 && await page.evaluate((v) => JSON.parse(localStorage.getItem('og.updates.v1')).v === v, CL.current), 'Recently updated: kept for ' + CL.current + ', the older list is not read again');
    await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  }
  await setMine(ALL);

  // ---- offline: both views work with the network off ----
  await context.setOffline(true);
  await page.goto(BASE);
  const offMine = await page.locator('#mine-list a.game-card').count();
  await goCats();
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
