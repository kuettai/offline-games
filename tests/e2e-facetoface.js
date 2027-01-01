// Browser test for v1.22.0 Face-to-face (Chinese Chess, Cup Cover, Five Moves). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-facetoface.js [shotsDir] [mainRepo]
// shotsDir: light 390 px shots ON and OFF per game, one ON at 320 px.
// mainRepo (optional): a checkout of the release before; OFF must look the same as its game page.
const path = require('path');
const fs = require('fs');
const { serveStatic } = require('./e2e-port');
const { chromium } = require('playwright');
const F = require('../games/fivemoves/fivemoves.js');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || path.join(ROOT, 'tests', 'out-facetoface');
const OLD = process.argv[3] || '';
const UP = 'matrix(-1, 0, 0, -1, 0, 0)';  // rotate(180deg) as getComputedStyle writes it

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
// F16: served from this process (tests/e2e-port.js serveStatic). A python child on a random 8700-8799 port
// could lose its bind or die mid-run on a busy machine: "page.reload: net::ERR_CONNECTION_REFUSED".
async function serve(dir) {
  const proc = await serveStatic(path.dirname(dir));
  return { proc, base: `http://127.0.0.1:${proc.port}/${path.basename(dir)}/` };
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await serve(ROOT);
  const old = OLD ? await serve(OLD) : null;
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const ctxOpts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', serviceWorkers: 'block' };
  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  const tf = (q) => page.evaluate((s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).transform : 'missing'; }, q);
  const pressed = async () => (await page.getAttribute('#ftf', 'aria-pressed')) === 'true';
  const htmlOn = () => page.evaluate(() => document.documentElement.classList.contains('ftf-on'));
  const open = async (url, sel) => {
    for (let i = 0; i < 20; i++) {
      const res = await page.goto(url).catch(() => null);
      if (res && res.ok()) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    await page.waitForSelector(sel);
  };
  const shot = async (name) => { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, name) }); };
  // The toast copy: same words as the real toast, upside down at the top.
  // F16: the toast clears itself 2.2 s after it shows; on a busy machine a read after the tap could land later and
  // see "". So watchToast() (before the tap) keeps the first words the toast shows and the copy's look at that
  // moment; toastPair() waits for them (the state), not for a time.
  const watchToast = () => page.evaluate(() => {
    window.__tp = null;
    const a = document.querySelector('.toast:not(.ftf-toast)'), b = document.querySelector('.ftf-toast');
    const mo = new MutationObserver(() => {
      if (window.__tp || !a.textContent) return;
      const r = b.getBoundingClientRect();
      window.__tp = { a: a.textContent, b: b.textContent, shown: getComputedStyle(b).display !== 'none', top: r.top, hidden: b.getAttribute('aria-hidden'),
        tf: getComputedStyle(b).transform };
      mo.disconnect();
    });
    mo.observe(a, { childList: true, characterData: true, subtree: true });
  });
  const toastPair = async () => {
    await page.waitForFunction(() => window.__tp, null, { timeout: 5000 }).catch(() => {});
    return page.evaluate(() => window.__tp || { a: '', b: '', shown: false, top: 0, hidden: null, tf: '' });
  };
  // The dialog copy: the end title and text again, upside down, above the real panel.
  const dialogPair = () => page.evaluate(() => {
    const ov = document.getElementById('overlay'), c = ov.querySelector('.ftf-copy');
    return { title: document.getElementById('ov-title').textContent, text: document.getElementById('ov-text').textContent,
      copy: c ? c.textContent : '', shown: !!c && getComputedStyle(c).display !== 'none', tf: c ? getComputedStyle(c).transform : '',
      hidden: c && c.getAttribute('aria-hidden'), ids: c ? c.querySelectorAll('[id]').length : -1 };
  });
  const badges = () => page.$$eval('.fx-badge', (els) => els.map((e) => ({ t: e.textContent, up: e.classList.contains('fx-ftf'), rot: getComputedStyle(e).rotate })));
  async function offMatchesOld(game, sel, file, seed) {
    if (!old) return;
    const a = path.join(SHOTS, '.cmp-new.png'), b = path.join(SHOTS, '.cmp-old.png');
    await page.evaluate(() => scrollTo(0, 0));  // a reload keeps the scroll; the old page opens at the top
    await page.screenshot({ path: a });
    const p2 = await context.newPage();
    await p2.goto(old.base + 'games/' + game + '/'); await p2.waitForSelector(sel);
    await p2.evaluate((sd) => { localStorage.clear(); if (sd) localStorage.setItem(sd[0], JSON.stringify(sd[1])); }, seed || null);
    await p2.reload(); await p2.waitForSelector(sel);
    await p2.screenshot({ path: b });
    await p2.close();
    check(Buffer.compare(fs.readFileSync(a), fs.readFileSync(b)) === 0, `${file}: OFF looks exactly like the release before (screenshot bytes equal)`);
    if (process.env.KEEP_CMP) { fs.renameSync(a, a + file + ".png"); fs.renameSync(b, b + file + ".png"); } else { fs.unlinkSync(a); fs.unlinkSync(b); }
  }

  // ================= Chinese Chess =================
  {
    const G = srv.base + 'games/xiangqi/', at = (r, c) => r * 9 + c;
    await open(G, '.pt .pc');
    await page.evaluate(() => localStorage.clear());
    await page.reload(); await page.waitForSelector('.pt .pc');
    await page.click('#su-go');   // v1.65.0: the New game box opens on a first visit (Two players)
    check(await pressed() && await htmlOn(), 'Chess: Face-to-face is ON with no saved setting');
    check(await tf('#turn-top') === UP && await tf('#tray-top') === UP && await page.isVisible('#turn-top'),
      'Chess: Player 2\'s turn line and captured tray are turned 180 degrees');
    check(await tf(`.pt[data-i="${at(0, 4)}"] .pc i`) === UP && await tf(`.pt[data-i="${at(9, 4)}"] .pc i`) === 'none',
      'Chess: Black\'s pieces face Player 2, Red\'s stay upright');
    check(await tf('#turn') === 'none' && await tf('.tools') === 'none' && await tf('#overlay .panel') === 'none',
      'Chess: Player 1\'s line, the buttons and the dialog stay facing Player 1');
    const lbl = await page.getAttribute(`.pt[data-i="${at(0, 4)}"]`, 'aria-label');
    // A short game: Red's cannon takes the centre soldier, Black in check.
    const LINE = [[at(7, 1), at(7, 4)], [at(0, 7), at(2, 6)], [at(9, 1), at(7, 2)], [at(3, 6), at(4, 6)], [at(9, 0), at(9, 1)],
      [at(0, 8), at(0, 7)], [at(9, 1), at(5, 1)], [at(2, 1), at(2, 4)], [at(7, 4), at(3, 4)]];
    for (const [f, t] of LINE) { await page.click(`.pt[data-i="${f}"]`); await page.click(`.pt[data-i="${t}"]`); }
    check((await page.textContent('#turn-top')).includes('Check') && (await page.textContent('#turn')).includes('Check'),
      'Chess: "Check" shows in both turn lines');
    await watchToast();
    await page.click(`.pt[data-i="${at(9, 4)}"]`);  // a red piece on Black's turn
    let tp = await toastPair();
    check(tp.a && tp.a === tp.b && tp.shown && tp.tf.startsWith('matrix(-1') && tp.top < 120 && tp.hidden === 'true',
      `Chess: the hint toast shows twice, the copy upside down at the top ("${tp.b}")`);
    await shot('chess-on-390.png');
    // Checkmate banner: one copy per half of the board (FX.badge with two stand-in anchors).
    await page.evaluate(() => FaceToFace.badge(document.getElementById('board'), 'Checkmate', { place: 'over', ms: 3000 }));
    let bs = await badges();
    check(bs.length === 2 && bs.every((b) => b.t === 'Checkmate') && bs.filter((b) => b.up && b.rot === '180deg').length === 1,
      'Chess: the Checkmate banner shows twice, one upside down');
    await page.waitForTimeout(3400);  // banner and toast gone: a clean shot of the end message
    await page.click('#resign');
    await page.waitForSelector('#overlay.show');
    let dp = await dialogPair();
    check(dp.shown && dp.copy === dp.title + dp.text && dp.title === 'Red wins' && dp.tf === UP && dp.hidden === 'true' && dp.ids === 0,
      `Chess: the end message shows for both players ("${dp.copy}"), the copy upside down`);
    await shot('chess-on-win-390.png');
    check(await page.getAttribute(`.pt[data-i="${at(0, 4)}"]`, 'aria-label') === lbl, 'Chess: screen-reader labels unchanged');
    await page.click('#ov-new');
    await page.click('#su-go');
    // OFF: today's layout, remembered.
    await page.click('#ftf');
    check(!(await pressed()) && !(await htmlOn()) && await tf('#tray-top') === 'none' && !(await page.isVisible('#turn-top')) &&
      await tf(`.pt[data-i="${at(0, 4)}"] .pc i`) === 'none', 'Chess: OFF turns nothing round');
    await page.reload(); await page.waitForSelector('.pt .pc');
    check(!(await pressed()) && !(await htmlOn()), 'Chess: OFF is remembered after a reload');
    await shot('chess-off-390.png');
    await offMatchesOld('xiangqi', '.pt .pc', 'Chess');
    await watchToast();
    await page.click(`.pt[data-i="${at(0, 0)}"]`);
    tp = await toastPair();
    check(tp.a && !tp.shown, 'Chess: OFF shows the toast once');
    await page.click('#ftf');
    await page.reload(); await page.waitForSelector('.pt .pc');
    check(await pressed() && await htmlOn(), 'Chess: ON is remembered after a reload');
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ rotate: true, ftf: false })), 'og.xiangqi.settings');
    await page.reload(); await page.waitForSelector('.pt .pc');
    check(!(await pressed()) && (await page.getAttribute('#rotate', 'aria-pressed')) === 'true', 'Chess: a saved "Rotate each turn" is kept');
    await page.evaluate(() => localStorage.clear());
  }

  // ================= Cup Cover =================
  {
    const G = srv.base + 'games/stacktac/';
    const place = async (p, s, i) => { await page.click(`.res[data-p="${p}"][data-s="${s}"]`); await page.click(`.sq[data-i="${i}"]`); };
    await open(G, '.sq');
    check(await pressed() && await htmlOn(), 'Cup Cover: Face-to-face is ON with no saved setting');
    check(await tf('#turn') === UP && await tf('#tray-top') === UP && await page.isVisible('#turn-bot') && await tf('#turn-bot') === 'none',
      'Cup Cover: Player 2\'s band and cups are turned 180 degrees; Player 1 has an upright copy');
    const lbl = await page.getAttribute('#tray-top', 'aria-label');
    await place(1, 0, 0);
    await watchToast();
    await page.click('.res[data-p="1"][data-s="0"]');  // Player 1's cup on Player 2's turn
    let tp = await toastPair();
    check(tp.a && tp.a === tp.b && tp.shown && tp.tf.startsWith('matrix(-1'), `Cup Cover: the hint toast shows twice ("${tp.b}")`);
    await place(2, 0, 3); await place(1, 0, 1); await place(2, 0, 4);
    await shot('cupcover-on-390.png');
    await place(1, 1, 2);  // three in a row
    await page.waitForFunction(() => document.querySelectorAll('.fx-badge').length >= 2, null, { timeout: 3000 }).catch(() => {});
    const bs = await badges();
    check(bs.length === 2 && bs.every((b) => b.t === 'Player 1 wins') && bs.filter((b) => b.up).length === 1,
      'Cup Cover: the win banner shows twice, one upside down');
    await page.waitForSelector('#overlay.show');
    const dp = await dialogPair();
    check(dp.shown && dp.copy === dp.title + dp.text && dp.title.includes('Player 1 wins') && dp.tf === UP,
      `Cup Cover: the end message shows for both players ("${dp.copy}")`);
    check((await page.textContent('#turn')).includes('Player 1 wins') && (await page.textContent('#turn-bot')).includes('Player 1 wins'),
      'Cup Cover: both bands say who won');
    await shot('cupcover-on-win-390.png');
    check(await page.getAttribute('#tray-top', 'aria-label') === lbl, 'Cup Cover: screen-reader labels unchanged');
    await page.click('#ov-new');
    await page.click('#ftf');
    check(!(await pressed()) && await tf('#turn') === 'none' && await tf('#tray-top') === 'none' && !(await page.isVisible('#turn-bot')),
      'Cup Cover: OFF turns nothing round');
    await page.reload(); await page.waitForSelector('.sq');
    check(!(await pressed()) && !(await htmlOn()), 'Cup Cover: OFF is remembered after a reload');
    await shot('cupcover-off-390.png');
    await offMatchesOld('stacktac', '.sq', 'Cup Cover');
    await page.click('#ftf');
    await page.reload(); await page.waitForSelector('.sq');
    check(await pressed(), 'Cup Cover: ON is remembered after a reload');
    await page.evaluate(() => localStorage.clear());
  }

  // ================= Five Moves =================
  {
    const G = srv.base + 'games/fivemoves/', at = (r, c) => r * 5 + c, SEED = 31337;
    const LINE = [[1, at(4, 2), at(3, 3)], [1, at(0, 0), at(2, 0)], [0, at(3, 3), at(2, 2)], [0, at(0, 2), at(1, 3)], [0, at(2, 2), at(0, 2)]];
    const st = F.create(SEED);
    const play = async ([slot, f, t]) => {
      await page.click(`.card[data-side="${st.turn}"][data-slot="${slot}"]`);
      await page.click(`.sq[data-i="${f}"]`); await page.click(`.sq[data-i="${t}"]`);
      F.move(st, slot, f, t);
    };
    await open(G, '.sq .pc');
    await page.evaluate((s) => localStorage.setItem('og.fivemoves.v1', JSON.stringify(s)),
      { code: F.code(SEED), seed: SEED, moves: [], result: null, paused: false, rec: false });
    await page.reload(); await page.waitForSelector('.sq .pc');
    check(await pressed() && await htmlOn(), 'Five Moves: Face-to-face is ON with no saved setting');
    check(await tf('#hand-top .card[data-slot="0"]') === UP && await tf('#hand-bot .card[data-slot="0"]') === 'none' &&
      await tf('#band > span') === UP && await tf('#band-bot > span') === 'none' && await tf('#msg-top') === UP,
      'Five Moves: Player 2\'s cards, band and hint face them; Player 1 has an upright band');
    check((await page.textContent('#msg-top')) === (await page.textContent('#msg')) && (await page.getAttribute('#msg-top', 'aria-hidden')) === 'true',
      'Five Moves: the hint shows for both players');
    const spareSide = await page.evaluate(() => document.querySelector('.card.spare').parentNode.id);
    check(spareSide === (st.turn === 2 ? 'hand-top' : 'hand-bot') &&
      (await tf('.card.spare')) === (st.turn === 2 ? UP : 'none'), 'Five Moves: the spare card faces the player who takes it next');
    const lbl = await page.getAttribute('#hand-top .card[data-slot="0"]', 'aria-label');
    await play(LINE[0]);
    check((await tf('.card.spare')) === UP, 'Five Moves: after Player 1 moves, the spare turns to face Player 2');
    // v1.285.0 (FM-1): Player 1's card on Player 2's turn opens the big card, once, for Player 1 (no toast).
    await page.click('#hand-bot .card[data-slot="0"]');
    const zm = await page.evaluate(() => ({ n: document.querySelectorAll('.overlay.show').length, zoom: document.getElementById('zoom').classList.contains('show'),
      copies: document.querySelectorAll('#zoom .ftf-copy').length, text: document.getElementById('zm-text').textContent,
      toast: document.querySelector('.toast:not(.ftf-toast)').textContent }));
    check(zm.zoom && zm.n === 1 && zm.copies === 0 && zm.toast === '' && zm.text.includes('Player 2\u2019s turn'),
      `Five Moves: the other player's card opens the big card once, no toast ("${zm.text}")`);
    await page.click('#zm-close');
    check(!(await page.isVisible('#zoom')), 'Five Moves: Close shuts the big card');
    // Player 1's pawn on Player 2's turn (a card tap opens the card close-up since FM-1, so it is no hint).
    await watchToast();
    await page.click(`.sq[data-i="${at(4, 0)}"]`);
    const tp = await toastPair();
    check(tp.a && tp.a === tp.b && tp.shown && tp.tf.startsWith('matrix(-1'), `Five Moves: the hint toast shows twice ("${tp.b}")`);
    await page.waitForTimeout(2400);
    await shot('fivemoves-on-390.png');
    for (const m of LINE.slice(1)) await play(m);
    await page.waitForFunction(() => document.querySelectorAll('.fx-badge').length >= 2, null, { timeout: 3000 }).catch(() => {});
    const bs = await badges();
    check(bs.length === 2 && bs.every((b) => b.t === 'Home reached') && bs.filter((b) => b.up).length === 1,
      'Five Moves: the win banner shows twice, one upside down');
    await page.waitForSelector('#overlay.show');
    const dp = await dialogPair();
    check(dp.shown && dp.copy === dp.title + dp.text && dp.title === 'Player 1 wins' && dp.tf === UP,
      `Five Moves: the end message shows for both players ("${dp.copy}")`);
    check((await page.textContent('#band')).includes('Player 1 wins') && (await page.textContent('#band-bot')).includes('Player 1 wins') &&
      await tf('#band > span') === UP && await tf('#band-bot > span') === 'none', 'Five Moves: both bands say who won, each facing its player');
    await shot('fivemoves-on-win-390.png');
    await page.click('#ov-close');
    await page.click('#ftf');
    check(!(await pressed()) && !(await page.isVisible('#band-bot')) && !(await page.isVisible('#msg-top')) &&
      await tf('#hand-top .card[data-slot="0"]') === 'none', 'Five Moves: OFF turns nothing round, no copies');
    await page.reload(); await page.waitForSelector('.sq .pc');
    check(!(await pressed()) && !(await htmlOn()), 'Five Moves: OFF is remembered after a reload');
    await page.evaluate((s) => localStorage.setItem('og.fivemoves.v1', JSON.stringify(s)),
      { code: F.code(SEED), seed: SEED, moves: [], result: null, paused: false, rec: false });
    await page.reload(); await page.waitForSelector('.sq .pc');
    check(await page.getAttribute('#hand-top .card[data-slot="0"]', 'aria-label') === lbl, 'Five Moves: screen-reader labels the same ON and OFF');
    await shot('fivemoves-off-390.png');
    await offMatchesOld('fivemoves', '.sq .pc', 'Five Moves', ['og.fivemoves.v1', { code: F.code(SEED), seed: SEED, moves: [], result: null, paused: false, rec: false }]);
    await page.click('#ftf');
    await page.reload(); await page.waitForSelector('.sq .pc');
    check(await pressed(), 'Five Moves: ON is remembered after a reload');
    await page.evaluate(() => localStorage.clear());
  }

  // ================= 320 px, ON =================
  {
    const ctx = await browser.newContext({ ...ctxOpts, viewport: { width: 320, height: 640 } });
    const p = await ctx.newPage();
    for (const [g, sel, name] of [['xiangqi', '.pt .pc', 'chess'], ['stacktac', '.sq', 'cupcover'], ['fivemoves', '.sq .pc', 'fivemoves']]) {
      await p.goto(srv.base + 'games/' + g + '/'); await p.waitForSelector(sel);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth);
      check(wide <= 320, `${name} 320 px ON: no sideways scroll (${wide})`);
      await p.screenshot({ path: path.join(SHOTS, name + '-on-320.png') });
    }
    await ctx.close();
  }

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  srv.proc.kill();
  if (old) old.proc.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
