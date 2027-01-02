// Browser test for Chinese Chess openings (games/xiangqi/openings.html). Dev-only, not shipped.
// The New game box's Openings mode, the list's two tabs, a walkthrough step by step (lit pieces, arrows, points match
// the data), Try it (a move off the line slides back, Show me, the book replies, seen only with no help), a Black
// defence on a turned board, Play from here into a vs computer game, light and dark at 390 and 320, offline, 0 outside
// requests. Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-xiangqi-openings.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const XO = require('../games/xiangqi/xiangqi-openings.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-xiangqi-openings');
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const OP = BASE + 'games/xiangqi/openings.html';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  context.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:' + PORT) && !r.url().startsWith('data:')) outside.push(r.url()); });
  const shot = (name) => page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
  const tap = (i) => page.click(`#xo-board .pt[data-i="${i}"]`);
  const open = async (hash) => { await page.goto('about:blank'); await page.goto(OP + (hash || '')); };
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.openings') || 'null'));
  const ui = () => page.evaluate(() => { const u = window.XQOpenUI; return { mode: u.mode, k: u.k, moves: u.st ? u.st.moves.length : -1, busy: u.busy }; });
  const moves = (n) => page.waitForFunction((x) => document.getElementById('xo-board').dataset.moves === String(x), n, { timeout: 8000 });
  const ready = () => page.waitForFunction(() => ['ready', 'done'].includes(document.getElementById('xo-board').dataset.state), null, { timeout: 8000 });
  const wide = async (name) => { const sw = await page.evaluate(() => document.documentElement.scrollWidth); const w = page.viewportSize().width; check(sw <= w, name + ': no sideways scroll at ' + w + ' (' + sw + ')'); };
  // Play the whole line in Try it: your moves by tapping, the book replies come by themselves.
  const playLine = async (o) => {
    for (const i of XO.yours(o)) {
      await moves(i); await ready();
      const [f, t] = XO.mv(o.moves[i]);
      await tap(f); await tap(t);
    }
  };

  for (let i = 0; i < 20; i++) { const res = await page.goto(BASE).catch(() => null); if (res && res.ok()) break; await new Promise((r) => setTimeout(r, 250)); }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.xiangqi.settings', JSON.stringify({ ftf: false })); });

  // ---- the New game box has Openings ----
  await page.goto(BASE + 'games/xiangqi/');
  await page.waitForSelector('#setup.show');
  await page.click('#setup [data-v="openings"]');
  check(await page.isVisible('#su-op') && !(await page.isVisible('#su-cpu')), 'New game box: Openings picked, its note shows');
  await shot('setup-390-light');
  await Promise.all([page.waitForURL(/openings\.html/), page.click('#su-go')]);
  check(/openings\.html$/.test(page.url()), 'Start opens the openings page');

  // ---- list: two tabs ----
  await page.waitForSelector('#xo-rows .xo-op');
  const ids = async () => page.$$eval('#xo-rows .xo-op', (l) => l.map((b) => b.dataset.id));
  check((await ids()).join() === XO.LIST.filter((o) => o.side === 'r').map((o) => o.id).join(), 'list: Red tab shows the 4 Red openings');
  check(await page.getAttribute('#tab-r', 'aria-selected') === 'true', 'list: Red tab selected first');
  check((await page.textContent('#xo-rows .xo-op[data-id="central-cannon"] .mv')).includes('炮二平五'), 'list: first move in Chinese notation');
  check((await page.textContent('#bar-end')).includes('0 / 9'), 'list: 0 / 9 seen');
  check((await page.textContent('header .back')).includes('Back'), 'list: header button is Back');
  await shot('list-red-390-light');
  await page.click('#tab-b');
  check((await ids()).join() === XO.LIST.filter((o) => o.side === 'b').map((o) => o.id).join(), 'list: Black tab shows the 5 Black defences');
  check((await page.textContent('#xo-rows .xo-op[data-id="screen-horses"] .mv')).includes('vs 炮二平五'), 'list: a defence names the Red move it answers');
  await shot('list-black-390-light');
  await page.focus('#tab-b'); await page.keyboard.press('ArrowLeft');
  check(await page.getAttribute('#tab-r', 'aria-selected') === 'true', 'list: arrow keys switch tabs');
  // Round 2 (play check): the phone's back from a Black defence keeps the Black tab.
  await page.click('#tab-b');
  await page.click('#xo-rows .xo-op[data-id="screen-horses"]');
  await page.waitForSelector('#scr-walk:not([hidden])');
  await page.evaluate(() => history.back());
  await page.waitForSelector('#scr-list:not([hidden])');
  await page.waitForTimeout(300);
  check(await page.getAttribute('#tab-b', 'aria-selected') === 'true' && (await ids()).join() === XO.LIST.filter((o) => o.side === 'b').map((o) => o.id).join(),
    'phone back from a Black defence: the Black tab still shows');
  await page.click('#tab-r');
  // Effects off: the dim veil does not fade (no transition), as under reduced motion.
  await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
  await open('#o=central-cannon');
  await page.waitForSelector('#scr-walk:not([hidden])');
  const tr = await page.evaluate(() => ({ still: document.getElementById('scr-walk').classList.contains('xo-still'),
    t: getComputedStyle(document.querySelector('#xo-board .pc'), '::after').transitionDuration }));
  check(tr.still && tr.t === '0s', 'Effects off: no dim fade (' + tr.t + ')');
  await page.evaluate(() => localStorage.removeItem('og.fx.v1'));
  await open();
  await page.waitForSelector('#xo-rows .xo-op');

  // ---- walkthrough: Central Cannon ----
  const cc = XO.byId('central-cannon');
  await page.click('#xo-rows .xo-op[data-id="central-cannon"]');
  await page.waitForSelector('#scr-walk:not([hidden])');
  for (let k = 0; k < cc.steps.length; k++) {
    if (k) await page.click('#xo-next');
    const s = cc.steps[k];
    await moves(s.at);
    await page.waitForFunction((n) => document.querySelectorAll('#xo-board .pt.lit').length === n, (s.lit || []).length, { timeout: 8000 });
    const got = await page.evaluate(() => ({
      lit: [...document.querySelectorAll('#xo-board .pt.lit')].map((p) => +p.dataset.i).sort((a, b) => a - b),
      dots: [...document.querySelectorAll('#xo-board .pt.dot')].map((p) => +p.dataset.i).sort((a, b) => a - b),
      arrows: [...document.querySelectorAll('#xo-board .xo-ar')].map((g) => g.getAttribute('class')),
      text: document.getElementById('xo-text').textContent, no: document.getElementById('xo-no').textContent }));
    const m = XO.marks(cc, k), sorted = (l) => l.slice().sort((a, b) => a - b);
    check(JSON.stringify(got.lit) === JSON.stringify(sorted(m.lit)) && JSON.stringify(got.dots) === JSON.stringify(sorted(m.dots)) &&
      got.arrows.join() === m.arrows.map((a) => 'xo-ar ' + a[2]).join() && got.text === s.say && got.no.startsWith(String(k + 1)),
    'walk step ' + (k + 1) + ': lit, points, arrows and words match the data');
    if (k === 1) { await page.waitForTimeout(900); await shot('walk-cc-2-390-light'); }
    if (k === 4) {
      await page.waitForTimeout(900); await shot('walk-cc-5-390-light');
      const bend = await page.evaluate(() => (document.querySelector('#xo-board .xo-ar .ln2').getAttribute('d').match(/L/g) || []).length);
      check(bend >= 2, 'walk: the horse arrow bends through its leg');
    }
  }
  check((await page.textContent('#xo-next')).includes('Try it'), 'walk: on the last step Next reads Try it');
  await page.click('#xo-prev');
  check((await ui()).k === cc.steps.length - 2, 'walk: Back goes one step back');
  await page.click('#xo-next');
  check((await page.textContent('header .back')).includes('Back'), 'walk: header button is Back');

  // ---- Try it: off the line, Show me, then the line (helped: not seen) ----
  await page.click('#xo-next');
  await page.waitForFunction(() => window.XQOpenUI.mode === 'try');
  check((await page.textContent('#xo-strip')).includes('炮二平五'), 'try: the strip names your move');
  await tap(XO.sq('h2')); await tap(XO.sq('h3'));
  await page.waitForSelector('#xo-strip.bad');
  check((await page.textContent('#xo-strip')).includes('this opening plays'), 'try: a move off the line says what the book plays');
  await page.waitForTimeout(250); await shot('try-off-390-light');
  await moves(0); await ready();
  check((await ui()).moves === 0, 'try: the move slid back');
  await page.click('#xo-show');
  check(await page.isVisible(`#xo-board .pt.hint[data-i="${XO.sq('h2')}"]`) && await page.isVisible(`#xo-board .pt.hint-t[data-i="${XO.sq('e2')}"]`), 'try: Show me rings the piece and marks the point');
  await shot('try-hint-390-light');
  await playLine(cc);
  await page.waitForFunction(() => window.XQOpenUI.mode === 'done', null, { timeout: 8000 });
  check(!((await save()) || { seen: {} }).seen['central-cannon'], 'try with Show me: not marked seen');
  check((await page.textContent('#xo-strip')).includes('no help'), 'done: says to try again with no help');

  // ---- Try it again, no help: seen ----
  await open('#t=central-cannon');
  await page.waitForFunction(() => window.XQOpenUI.mode === 'try');
  await playLine(cc);
  await page.waitForFunction(() => window.XQOpenUI.mode === 'done', null, { timeout: 8000 });
  check(((await save()) || { seen: {} }).seen['central-cannon'] === 1, 'try with no help: marked seen');
  check(await page.isVisible('#xo-done [data-level="medium"]'), 'done: Play from here levels show');
  await page.waitForTimeout(500); await shot('done-390-light');
  await page.click('header .back');
  await page.waitForSelector('#scr-list:not([hidden])');
  check((await page.textContent('#xo-rows .xo-op[data-id="central-cannon"] .rt')).includes('seen') && (await page.textContent('#bar-end')).includes('1 / 9'), 'list: the tick and 1 / 9 seen');

  // ---- Play from here: a Red opening ----
  await open('#d=central-cannon');
  await page.waitForSelector('#xo-done:not([hidden])');
  await Promise.all([page.waitForURL(/games\/xiangqi\/$/), page.click('#xo-done [data-level="easy"]')]);
  await page.waitForFunction(() => window.XiangqiUI && window.XiangqiUI.st.moves.length >= 5, null, { timeout: 10000 });
  let g = await page.evaluate(() => ({ meta: window.XiangqiUI.meta, n: window.XiangqiUI.st.moves.length, m: window.XiangqiUI.st.moves.slice(0, 5).map((x) => [x.f, x.t]) }));
  check(g.meta.mode === 'cpu' && g.meta.level === 'easy' && g.meta.you === 'r' && JSON.stringify(g.m) === JSON.stringify(cc.moves.map(XO.mv)),
    'Play from here: vs computer (Easy), you Red, the 5 moves played');
  check(!(await page.isVisible('#setup.show')), 'Play from here: no New game box');
  await page.waitForFunction(() => window.XiangqiUI.st.moves.length >= 6 && !window.XiangqiUI.thinking, null, { timeout: 15000 });
  check(true, 'Play from here: the computer answers');
  await shot('play-from-here-390-light');

  // ---- a Black defence: the board turned, Red's moves come by themselves ----
  const sh = XO.byId('screen-horses');
  await open('#o=screen-horses');
  await page.waitForSelector('#scr-walk:not([hidden])');
  const top = await page.evaluate(() => ({ bk: document.querySelector('#xo-board .pt[data-i="4"]').style.top, rk: document.querySelector('#xo-board .pt[data-i="85"]').style.top }));
  check(top.bk === '90%' && top.rk === '0%', 'defence: board turned, Black at the bottom');
  for (let k = 1; k < 3; k++) await page.click('#xo-next');
  await moves(sh.steps[2].at); await page.waitForTimeout(900);
  await shot('walk-sh-3-390-light');
  await page.click('#xo-try-b');
  await page.waitForFunction(() => window.XQOpenUI.mode === 'try');
  await moves(1);
  check(true, 'defence try: Red\u2019s first move plays by itself');
  await shot('try-black-390-light');
  await playLine(sh);
  await page.waitForFunction(() => window.XQOpenUI.mode === 'done', null, { timeout: 8000 });
  check(((await save()) || { seen: {} }).seen['screen-horses'] === 1, 'defence try: seen');
  await Promise.all([page.waitForURL(/games\/xiangqi\/$/), page.click('#xo-done [data-level="medium"]')]);
  await page.waitForFunction(() => window.XiangqiUI && window.XiangqiUI.st.moves.length >= 6, null, { timeout: 10000 });
  g = await page.evaluate(() => ({ meta: window.XiangqiUI.meta }));
  check(g.meta.you === 'b' && g.meta.level === 'medium', 'Play from here (defence): you Black, Medium');
  await page.waitForFunction(() => window.XiangqiUI.st.moves.length >= 7 && !window.XiangqiUI.thinking, null, { timeout: 15000 });
  check(true, 'Play from here (defence): the computer plays Red\u2019s next move');
  await shot('play-from-here-black-390-light');

  // ---- every opening: the walk and Try it play to the end ----
  for (const o of XO.LIST) {
    await open('#t=' + o.id);
    await page.waitForFunction(() => window.XQOpenUI.mode === 'try');
    await playLine(o);
    await page.waitForFunction(() => window.XQOpenUI.mode === 'done', null, { timeout: 8000 });
  }
  check(Object.keys(((await save()) || { seen: {} }).seen).length === 9, 'every opening: Try it plays to the end, all 9 seen');

  // ---- light and dark at 390 and 320 ----
  for (const th of ['light', 'dark']) {
    await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), th);
    for (const [w, h] of [[390, 844], [320, 568]]) {
      await page.setViewportSize({ width: w, height: h });
      const tag = '-' + w + '-' + th;
      await open(); await page.waitForSelector('#xo-rows .xo-op'); await wide('list' + tag); await shot('list-red' + tag);
      await open('#o=central-cannon'); await page.waitForSelector('#scr-walk:not([hidden])');
      await page.click('#xo-next'); await page.waitForTimeout(1300); await wide('walk' + tag); await shot('walk-cc-2' + tag);
      await open('#o=sandwiched-horses'); await page.waitForSelector('#scr-walk:not([hidden])');
      for (let k = 1; k < 4; k++) await page.click('#xo-next');
      await page.waitForTimeout(1300); await shot('walk-sw-4' + tag);
      await open('#t=central-cannon'); await page.waitForFunction(() => window.XQOpenUI.mode === 'try'); await page.click('#xo-show'); await wide('try' + tag); await shot('try-hint' + tag);
      await open('#d=central-cannon'); await page.waitForSelector('#xo-done:not([hidden])'); await page.waitForTimeout(500); await wide('done' + tag); await shot('done' + tag);
      await page.goto(BASE + 'games/xiangqi/?new'); await page.waitForSelector('#setup.show'); await page.click('#setup [data-v="openings"]'); await wide('setup' + tag); await shot('setup' + tag);
      const fits = await page.evaluate(() => { const p = document.querySelector('#setup .panel').getBoundingClientRect(); return [...document.querySelectorAll('#setup .seg.modes .btn')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right; }); });
      check(fits, 'setup' + tag + ': the four mode buttons fit in the box');
      if (w === 320) {
        await open('#o=central-cannon'); await page.waitForSelector('#scr-walk:not([hidden])');
        const b = await page.evaluate(() => document.getElementById('xo-board').getBoundingClientRect().width);
        check(b >= 300, '320 wide: the board is ' + Math.round(b) + ' px');
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));

  // ---- offline: the page and every file it loads come from the cache ----
  await context.setOffline(true);
  await open('#o=pawn');
  await page.waitForSelector('#scr-walk:not([hidden])');
  check(true, 'offline: the openings page opens with no network');
  const missing = await page.evaluate(async () => {
    const urls = [...document.scripts].map((s) => s.src).filter(Boolean).concat([...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href));
    const out = [];
    for (const u of urls) if (!(await caches.match(u))) out.push(u);
    return out;
  });
  check(!missing.length, 'every script and style is in the cache ' + missing.join(' '));
  await context.setOffline(false);

  check(!outside.length, '0 outside requests ' + outside.slice(0, 3).join(' '));
  check(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
  await browser.close();
  server.kill();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
