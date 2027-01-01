// Browser test for Pip Rows at a table: Host only, Host + Play, Player. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-piprows-table.js [outDir] [shotsDir]
// Screens at 390 and 320, light and dark; join by code, the same dice on the host and two players, the roller's
// step 2, reported locks, Game over, stats, undo, reload, offline, 0 outside requests.
const path = require('path');
const fs = require('fs');
const { serveStatic } = require('./e2e-port');
const { chromium } = require('playwright');
const R = require('../games/piprows/piprows.js');
const PT = require('../games/piprows/piprows-table.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piprows-table');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.piprows.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (!ok) { console.log('FAIL ' + msg); failures++; } else { passes++; if (process.env.VERBOSE) console.log('PASS ' + msg); }
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  // F16: served from this process. The python child got 800 ms to start before the first page.goto, which has
  // no retry: on a busy machine that load could be refused. This one listens before anything opens.
  const server = await serveStatic(path.dirname(ROOT));
  const PORT = server.port;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/piprows/';
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function ctx(w, theme, reduced) {
    const c = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: reduced === false ? 'no-preference' : 'reduce', colorScheme: theme || 'light' });
    c.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.add(u); });
    const page = await c.newPage();
    page.on('pageerror', (e) => errors.push(w + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ' ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    return { c, page };
  }
  const save = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = (page) => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.piprows || null; });
  async function fresh(page, settings, st) {
    await page.goto(BASE + 'credits.html');
    await page.evaluate(([k, s, g]) => {
      localStorage.clear();
      localStorage.setItem('og.theme', 'auto');
      if (s) localStorage.setItem('og.piprows.settings', JSON.stringify(s));
      if (g) localStorage.setItem(k, JSON.stringify(g));
    }, [KEY, settings || null, st || null]);
    await page.goto(GAME);
    await page.waitForSelector('#v-setup:not([hidden]), #v-host:not([hidden]), #v-table:not([hidden])');
  }
  const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
  const dice = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s + ' .die')].map((d) => (d.getAttribute('aria-label') || '').replace(/, out$/, '')), sel);
  // Play one turn on a table phone: show the roll, first pick or skip, step 2 first pick or skip.
  // PR-01: a Player phone needs the host's check word; word: the word to type (none on Host + Play).
  async function turn(page, skip, word) {
    if (word && await page.isVisible('#t-word')) await page.fill('#t-word', word);
    if (await page.isVisible('#t-go')) await page.click('#t-go');
    for (let k = 0; k < 2; k++) {
      if (!(await page.isVisible('#t-picks'))) break;
      const n = await page.locator('#t-picks .pick:not(.skip)').count();
      await page.click(n && !skip ? '#t-picks .pick:not(.skip) >> nth=0' : '#t-picks .pick.skip');
    }
  }
  const HOST = { mode: 'table', phone: 'host', names: ['Ana', 'Ben', 'Cai'] };

  for (const w of (process.env.W ? [+process.env.W] : [390, 320])) for (const theme of (process.env.TH ? [process.env.TH] : ['light', 'dark'])) {
    const tag = w + '-' + theme;
    // ---- setup: the table section ----
    const h = await ctx(w, theme);
    await fresh(h.page, HOST);
    check(await h.page.isVisible('#m-table.picked'), tag + ' setup: table picked');
    check((await h.page.textContent('#start')) === 'Start hosting', tag + ' setup: Start hosting');
    await shot(h.page, 'table-setup-host-' + tag);
    // ---- Host only ----
    await h.page.click('#start');
    await h.page.waitForSelector('#v-host:not([hidden])');
    const code = (await save(h.page)).T.code;
    check(/^R-\d{5}$/.test(code), tag + ' host: a code ' + code);
    check((await h.page.textContent('#h-card')).includes('3 players'), tag + ' host: join line');
    check((await h.page.locator('#h-tray .die.blank').count()) === 6, tag + ' host: no dice before Roll');
    // ---- a Player on another page: seat 2 of 3 ----
    const p = await ctx(w, theme);
    await fresh(p.page, { mode: 'table', phone: 'player', size: 3, seat: 1 });
    check(await p.page.isVisible('#t-join'), tag + ' player: join box');
    await p.page.click('#t-join [data-k="seat"][data-v="2"]');
    await p.page.fill('#t-code', 'zz');
    await p.page.click('#start');
    check((await p.page.textContent('#t-err')).length > 0, tag + ' player: bad code says so');
    await p.page.fill('#t-code', code.toLowerCase());
    if (w === 390 && theme === 'light') await shot(p.page, 'table-setup-player-' + tag);
    await p.page.click('#start');
    await p.page.waitForSelector('#v-table:not([hidden])');
    const ps = await save(p.page);
    check(ps.mode === 'player' && ps.T.seat === 1 && ps.T.size === 3 && ps.T.code === code, tag + ' player: seat 2 of 3, same code');
    check((await p.page.textContent('#t-card')).includes('Seat 2 of 3'), tag + ' player: seat line');
    // The word for the player's turn now, from the host's salt (what the host shows for that turn).
    const pword = async () => PT.word((await save(h.page)).T.salt, (await save(p.page)).T.n);
    // PR-01: before the host rolls, the player cannot see turn 1's dice: no word, no roll; a typo is refused.
    check(await p.page.isVisible('#t-word'), tag + ' player: a check word box before Show the roll (PR-01)');
    await p.page.click('#t-go');
    check((await save(p.page)).T.turn === null && (await p.page.textContent('.toast')).includes('check word'), tag + ' player: no word, no dice');
    await p.page.fill('#t-word', 'qqq');
    await p.page.press('#t-word', 'Enter');
    check((await save(p.page)).T.turn === null && (await p.page.textContent('.toast')).includes('Not a check word'), tag + ' player: a typo is refused');
    // turns: the host rolls and shows the word, the player types it and shows the roll, same dice every time
    let same = 0, mineSeen = false, otherNoStep2 = true, wordsOk = true;
    for (let n = 0; n < 6; n++) {
      await h.page.click('#h-next');
      if (await p.page.isHidden('#t-go')) break;
      const hw = ((await h.page.textContent('#h-ckw b')) || '').trim();
      if (hw.toLowerCase() !== await pword()) wordsOk = false;
      await p.page.fill('#t-word', n % 2 ? hw : hw.toLowerCase());
      await p.page.click('#t-go');
      const hd = await dice(h.page, '#h-tray'), pd = await dice(p.page, '#t-tray');
      if (JSON.stringify(hd) === JSON.stringify(pd) && hd.length === 6) same++;
      const who = (await h.page.textContent('#h-turn'));
      const mine = (await save(p.page)).T.turn.mine;
      if (mine) { mineSeen = true; check(who.includes('Ben rolls'), tag + ' turn ' + n + ': host says Ben (seat 2) rolls'); }
      if (n === 1 && w === 390) await shot(p.page, 'table-player-roll-' + tag);
      if (n === 1 && w === 320) await shot(p.page, 'table-player-roll-' + tag);
      // step 1
      const n1 = await p.page.locator('#t-picks .pick:not(.skip)').count();
      if (await p.page.isVisible('#t-picks')) await p.page.click(n1 ? '#t-picks .pick:not(.skip) >> nth=0' : '#t-picks .pick.skip');
      const step2 = await p.page.isVisible('#t-picks') && (await p.page.locator('#t-picks [data-cp]').count()) > 0;
      if (step2 && !mine) otherNoStep2 = false;
      if (step2) { if (n === 1) await shot(p.page, 'table-player-step2-' + tag); await p.page.click('#t-picks [data-cp] >> nth=0'); }
    }
    check(same === 6, tag + ' same dice on host and player: ' + same + '/6');
    check(wordsOk, tag + ' host: shows the check word for each roll (PR-01)');
    check(mineSeen, tag + ' player: turn 2 is my roll');
    check(otherNoStep2, tag + ' player: no step 2 on others\' rolls');
    check((await p.page.textContent('#t-said')).startsWith('Turn 6'), tag + ' player: turn line says what I did');
    if (w === 390) await shot(h.page, 'table-host-' + tag);
    if (w === 320) await shot(h.page, 'table-host-' + tag);
    // host: history, back one
    check((await h.page.locator('#h-hist .r').count()) === 6, tag + ' host: 6 rolls so far');
    await h.page.click('#h-back');
    check((await save(h.page)).T.n === 4, tag + ' host: Back one');
    await h.page.click('#h-next');
    // player: undo goes back over the last turn; reload keeps the sheet
    const before = (await save(p.page)).T.n;
    await p.page.click('#t-undo');
    check((await save(p.page)).T.n <= before, tag + ' player: undo');
    await turn(p.page, false, await pword());
    await p.page.reload();
    await p.page.waitForSelector('#v-table:not([hidden])');
    check((await save(p.page)).T.code === code, tag + ' player: reload goes on');
    // a reported lock: Berry on the host and on the player
    await h.page.click('#h-locks [data-lk="0"]');
    check((await save(h.page)).T.locked[0] === 1, tag + ' host: Berry chip locks');
    check((await h.page.locator('#h-tray .die.out').count()) === 1, tag + ' host: Berry die out');
    await p.page.click('#t-locks [data-lk="0"]');
    check((await save(p.page)).T.locked[0] === 1, tag + ' player: Berry reported');
    await p.page.fill('#t-word', await pword());
    await p.page.click('#t-go');
    check((await p.page.locator('#t-tray .die.out').count()) === 1, tag + ' player: Berry die out');
    check((await p.page.locator('#t-picks [data-wr="0"]').count()) === 0, tag + ' player: no Berry pick');
    for (let k = 0; k < 2; k++) if (await p.page.isVisible('#t-picks')) await p.page.click('#t-picks .pick.skip');
    // a second lock ends it everywhere
    await h.page.click('#h-locks [data-lk="2"]');
    check(await h.page.isVisible('#h-end'), tag + ' host: 2 locks, game over');
    await shot(h.page, 'table-host-over-' + tag);
    await h.page.click('#h-next');
    check(!(await save(h.page)).T.over, tag + ' host: Not over yet');
    await p.page.click('#t-locks [data-lk="2"]');
    check(await p.page.isVisible('#t-end'), tag + ' player: 2 locks, game over');
    check((await p.page.textContent('#t-end')).includes('Berry and Leaf locked'), tag + ' player: says why');
    const st = await stats(p.page);
    check(st && st.played === 1, tag + ' player: stats recorded once' + (st ? ' (' + st.played + ')' : ''));
    await shot(p.page, 'table-player-end-' + tag);
    await p.page.click('#t-again');
    check(!(await save(p.page)).T.over && (await save(p.page)).T.code === code, tag + ' player: same code, new sheet');
    await h.c.close(); await p.c.close();

    // ---- Host + Play ----
    const q = await ctx(w, theme);
    await fresh(q.page, { mode: 'table', phone: 'hostplay', names: ['Ana', 'Ben'] });
    await q.page.click('#start');
    await q.page.waitForSelector('#v-table:not([hidden])');
    const qs = await save(q.page);
    check(qs.mode === 'hostplay' && qs.T.size === 2 && qs.T.seat === 0, tag + ' host+play: seat 1 of 2');
    check((await q.page.textContent('#t-go')) === 'Roll', tag + ' host+play: Roll button');
    check((await q.page.textContent('#t-card')).includes('Ana (you)'), tag + ' host+play: seats on the card');
    await q.page.click('#t-go');
    const qd = await dice(q.page, '#t-tray'), want = PT.keyRoll(qs.T.seed, 0, PT.word(qs.T.salt, 0));
    check(qd.every((l, i) => l.endsWith(' ' + want[i])), tag + ' host+play: turn 1 dice from the code + check word');
    check(((await q.page.textContent('#t-ckw b')) || '').toLowerCase() === PT.word(qs.T.salt, 0) && !(await q.page.isVisible('#t-word')),
      tag + ' host+play: shows the check word, asks for none (PR-01)');
    check(await q.page.evaluate(() => document.getElementById('t-turn').classList.contains('mine')), tag + ' host+play: my roll first');
    await shot(q.page, 'table-hostplay-' + tag);
    await turn(q.page);
    await turn(q.page);
    check((await q.page.locator('#t-hist .r').count()) === 2, tag + ' host+play: rolls so far');
    // Game over (someone else's 4th miss), with the Sure step
    await q.page.click('#t-over');
    check(await q.page.isVisible('#t-sure'), tag + ' host+play: Sure?');
    await q.page.click('#t-sure-y');
    check(await q.page.isVisible('#t-end'), tag + ' host+play: game over');
    // a miss on my roll when I skip both steps
    await q.page.click('#t-undo');
    check(!(await save(q.page)).T.over, tag + ' host+play: undo the Game over');
    await turn(q.page, true);
    const m = (await save(q.page)).T;
    check(m.players[0].miss >= 1, tag + ' host+play: skipping my roll is a miss');
    if (w === 390 && theme === 'light') {
      // offline
      await q.page.goto(BASE);
      await q.page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 }).catch(() => {});
      await q.c.setOffline(true);
      await q.page.goto(GAME);
      await q.page.waitForSelector('#v-table:not([hidden])');
      check(true, 'offline: a table game opens');
      await q.c.setOffline(false);
    }
    await q.c.close();
  }

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(', ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-piprows-table: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
