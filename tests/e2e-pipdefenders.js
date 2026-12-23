// Browser test for Pip Defenders. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> E2E_PORTS=8640-8659 node tests/e2e-pipdefenders.js [outDir] [shotsDir]
// Plays through: home picks, a pay-by-discard play, Undo, flip, Swing with a target pick, Library, How to play,
// a full game to a WIN through the page's own buttons (the greedy bot picks, the test taps), a full game to a
// LOSS (end turn until the mess wins), Stats, reload + Continue, keys, 390 and 320 px, light and dark,
// 0 outside requests, 0 console errors. shotsDir: home / board / pay / target / block / win / library.
// Port: E2E_PORTS range (default 8640-8659), never 8765 (the local games app), never 8000.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipdefenders');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const BOT = fs.readFileSync(path.join(ROOT, 'tools', 'pipdefenders-bot.js'), 'utf8');

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8640-8659').split('-').map(Number);
  for (let i = 0; i < 40; i++) { const p = lo + Math.floor(Math.random() * (hi - lo + 1)); if (p !== 8765 && p !== 8000 && await free(p)) return p; }
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipdefenders/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(w, opt) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opt || {}));
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.PDUI.state())));
  const idle = (page) => page.waitForFunction(() => !window.PDUI.busy(), null, { timeout: 15000 });
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  // One bot action, done with the page's own buttons.
  async function doAction(page, a) {
    const tgt = async (t) => { if (t && await page.locator('#v-game .pick-t').count()) await page.click(`#v-game [data-t="${t}"].pick-t`); };
    const sheetBtn = async (re) => { const b = page.locator('#sheet [data-o]').filter({ hasText: re }); await b.first().click(); };
    const S = await st(page);
    if (a.t === 'block') {
      const w = await page.evaluate(() => window.PipDefenders.blockers(window.PDUI.state()));
      const k = a.who ? w.indexOf(a.who) : w.length;
      await page.click(`#sheet [data-o="${k}"]`);
    } else if (a.t === 'chore') {
      if (a.pay && a.pay.length) { await sheetBtn(/Pay 2/); for (const k of a.pay) await page.click(`#hand [data-i="${k}"]`); await page.click('#b-pay'); }
      else await sheetBtn(/Take it/);
    } else if (a.t === 'doodle') await sheetBtn(a.bottom ? /bottom/ : /top/);
    else if (a.t === 'play') {
      await page.click(`#hand [data-i="${a.i}"]`);
      for (const k of a.pay) await page.click(`#hand [data-i="${k}"]`);
      await page.click('#b-pay'); await tgt(a.target);
    } else if (a.t === 'swing' || a.t === 'tidy') { await page.click(a.t === 'swing' ? '#b-a1' : '#b-a2'); await tgt(a.target); }
    else if (a.t === 'rest') await page.click('#b-a1');
    else if (a.t === 'power') await page.click('#b-a2');
    else if (a.t === 'flip') { await page.click('#b-flip'); await page.waitForTimeout(450); }
    else if (a.t === 'aswing' || a.t === 'atidy') { await page.click(`[data-ally="${a.u}"]`); await sheetBtn(a.t === 'aswing' ? /^Swing/ : /^Tidy/); await tgt(a.target); }
    else if (a.t === 'use') { await page.click(`[data-gear="${a.u}"]`); await tgt(a.target); }
    else if (a.t === 'cut') { await page.click(`[data-att="${a.u}"]`); for (const k of a.pay) await page.click(`#hand [data-i="${k}"]`); await page.click('#b-pay'); }
    else if (a.t === 'end') await page.click('#b-end');
    await idle(page);
    const T = await st(page);
    return JSON.stringify(S) !== JSON.stringify(T);
  }
  async function playOut(page, pick, max) {
    let n = 0, stuck = 0;
    while (n++ < (max || 900)) {
      const S = await st(page); if (S.over) return S;
      const a = await page.evaluate((p) => p === 'end' ? (function (S) { const PD = window.PipDefenders; if (S.pend) return S.pend.k === 'block' ? { t: 'block', who: null } : { t: 'chore' }; if (S.peek) return { t: 'doodle', bottom: false }; return { t: 'end' }; })(window.PDUI.state()) : window.PDBot.choose(window.PDUI.state()), pick);
      const moved = await doAction(page, a);
      if (!moved) { if (++stuck > 3) { check(false, 'no change after ' + JSON.stringify(a)); return await st(page); } } else stuck = 0;
    }
    return st(page);
  }

  try {
    // ---- 390: home, a first turn, Library, How to play --------------------------------------
    let { context, page } = await open(390);
    await page.goto(GAME);
    await page.addScriptTag({ content: BOT });
    check(await page.locator('#heroes [data-hero]').count() === 3, 'home: 3 heroes');
    check(await page.locator('#villains [data-vil]').count() === 2, 'home: 2 villains');
    check(await page.locator('#heroes [data-art] svg').count() === 3, 'home: hero pictures drawn');
    await shot(page, 'home-390');
    await page.click('[data-hero="witch"]'); await page.click('[data-vil="mildew"]'); await page.click('[data-mode="exp"]');
    const set = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipdefenders.settings')));
    check(set && set.hero === 'witch' && set.villain === 'mildew' && set.mode === 'exp', 'home: picks saved');
    await page.click('[data-hero="tin"]'); await page.click('[data-vil="dust"]'); await page.click('[data-mode="std"]');
    await page.click('#b-start');
    let S = await st(page);
    check(S.hero === 'tin' && S.villain === 'dust' && S.mode === 'std', 'start: the picks');
    check(S.id.side === 'ae' && S.hand.length === 6, 'start: alter-ego, 6 cards');
    check(await page.locator('#hand [data-i]').count() === 6, 'board: 6 hand cards drawn');
    check(!(await overflow(page)), '390: no sideways scroll');
    // A fixed setup: pay Tin Can for a Toy Soldier.
    await page.evaluate(() => { const S = window.PipDefenders.newGame({ hero: 'tin', villain: 'dust', mode: 'std', seed: 26 }); S.hand = ['soldier', 'tincan', 'lance', 'tidyup', 'note', 'pincush']; window.PDUI.setup(S); window.PDUI.fast(true); });
    await page.waitForTimeout(300);
    await shot(page, 'board-390');
    await page.click('#hand [data-i="0"]');
    check(await page.isVisible('#pay'), 'pay: the bar opens');
    check(await page.isDisabled('#b-pay'), 'pay: Pay waits for 2 icons');
    await page.click('#hand [data-i="1"]');
    check(!(await page.isDisabled('#b-pay')), 'pay: Tin Can (2 Stars) pays 2');
    check((await page.textContent('#meter')).includes('2/2'), 'pay: meter 2/2');
    await shot(page, 'pay-390');
    await page.click('#b-pay');
    S = await st(page);
    check(S.play.some((c) => c.c === 'soldier') && S.discard.includes('tincan') && S.hand.length === 4, 'pay: Toy Soldier in, Tin Can discarded');
    check(await page.locator('[data-ally]').count() === 1, 'board: the ally is drawn');
    await page.click('#b-undo');
    S = await st(page);
    check(S.play.length === 0 && S.hand.length === 6, 'undo: back before the play');
    // Flip with F, then Swing with a target pick (a minion is added so there is a choice).
    await page.keyboard.press('f'); await page.waitForTimeout(450);
    S = await st(page);
    check(S.id.side === 'hero', 'key F: flip to the hero side');
    await page.evaluate(() => { const S = window.PDUI.state(); S.minions.push({ u: 900, c: 'bunny', hp: 3 }); window.PDUI.setup(S); });
    await page.click('#b-a1');
    check(await page.locator('#v-game .pick-t').count() === 2, 'swing: 2 targets lit (villain, minion)');
    await shot(page, 'target-390');
    await page.click('[data-t="m:900"]');
    S = await st(page);
    check(S.minions[0].hp === 1 && S.id.ex, 'swing: 2 to the Dust Bunny, Tin Knight used');
    // A block sheet: end the turn on the hero side with the bunny on you.
    await page.evaluate(() => { const S = window.PDUI.state(); S.edeck.push('sock', 'sock'); window.PDUI.setup(S); });
    await page.click('#b-end'); await idle(page);
    S = await st(page);
    check(S.pend && S.pend.k === 'block' && await page.isVisible('#sheet'), 'villain phase: the block sheet');
    await shot(page, 'block-390');
    await page.click('#sheet [data-o]:last-child'); await idle(page);
    S = await st(page);
    while (S.pend) { await page.click('#sheet [data-o]:last-child'); await idle(page); S = await st(page); }
    check(S.phase === 'player' && S.round === 2, 'villain phase: back to round 2');
    const keepM = S.minions.length, keepH = JSON.stringify(S.hand);
    // Reload: Continue.
    await page.reload(); await page.addScriptTag({ content: BOT });
    check(await page.isVisible('#cont'), 'reload: Continue shows');
    check((await page.textContent('#cont-sub')).includes('Round 2'), 'reload: Round 2');
    await page.click('#b-cont');
    S = await st(page);
    check(S.round === 2 && S.minions.length === keepM && JSON.stringify(S.hand) === keepH, 'continue: same game');
    // Library and How to play.
    await page.click('#b-menu'); await page.click('#sheet [data-o]:nth-child(2)');
    check(await page.isVisible('#v-lib'), 'library: opens');
    check(await page.locator('#lib-tabs [data-tab]').count() === 7, 'library: 7 sets');
    check(await page.locator('#tiles .tile').count() >= 12, 'library: tiles');
    await shot(page, 'library-390');
    await page.click('#tiles .tile >> nth=0');
    check(await page.isVisible('#ov .big'), 'library: close-up');
    await page.keyboard.press('Escape');
    await page.click('[data-tab="3"]');
    check(await page.locator('#tiles .t-vil').count() === 3, 'library: villain stages');
    await page.click('header.bar a[data-exit]');
    check(await page.isVisible('#v-game'), 'library: back to the game');
    await context.close();

    // ---- 390: a full game to a win, all taps --------------------------------------------------
    ({ context, page } = await open(390));
    await page.goto(GAME); await page.addScriptTag({ content: BOT });
    await page.evaluate(() => { window.PDUI.fast(true); window.PDUI.setup(window.PipDefenders.newGame({ hero: 'tin', villain: 'dust', mode: 'std', seed: 26 })); });
    S = await playOut(page, 'bot');
    check(S.over && S.over.win, 'full game: the bot wins Tin Knight vs Dust King (seed 26) by taps, round ' + (S.over && S.over.round));
    check(await page.isVisible('#ov') && (await page.textContent('#ov-h')).includes('win'), 'win: the end panel');
    await shot(page, 'win-390');
    let stats = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1') || '{}').games || {}).pipdefenders);
    check(stats && stats.played === 1 && stats.won === 1 && stats.sums.tin === 1, 'win: Stats records a win as Tin Knight');
    let sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipdefenders.v1')));
    check(sv.run === null && sv.best['tin-dust-std'].w === 1, 'win: save cleared, best kept');
    // A full game to a loss: end turn until the mess wins.
    await page.click('#ov-home');
    await page.click('[data-hero="ninja"]'); await page.click('[data-vil="mildew"]'); await page.click('#b-start');
    S = await playOut(page, 'end');
    check(S.over && !S.over.win, 'full game: ending every turn loses (' + (S.over && S.over.why) + ')');
    check((await page.textContent('#ov-h')).includes('Not this time'), 'loss: the end panel');
    stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipdefenders);
    check(stats.played === 2 && stats.won === 1, 'loss: Stats counts it');
    check(errors.length === 0, '390: no console errors: ' + errors.slice(0, 3).join(' | '));
    await context.close();

    // ---- 320, dark: home and a full game by taps ----------------------------------------------
    ({ context, page } = await open(320, { colorScheme: 'dark' }));
    await page.goto(GAME); await page.addScriptTag({ content: BOT });
    check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', '320: dark theme');
    check(!(await overflow(page)), '320 home: no sideways scroll');
    await shot(page, 'home-320-dark');
    await page.evaluate(() => { window.PDUI.fast(true); window.PDUI.setup(window.PipDefenders.newGame({ hero: 'witch', villain: 'dust', mode: 'std', seed: 3 })); });
    check(!(await overflow(page)), '320 board: no sideways scroll');
    const small = await page.evaluate(() => Array.from(document.querySelectorAll('#acts .gb, #hand .hc')).filter((b) => b.getBoundingClientRect().height < 44).length);
    check(small === 0, '320: buttons and cards at least 44 px tall');
    await shot(page, 'board-320-dark');
    S = await playOut(page, 'bot');
    check(!!S.over, '320: a full game by taps ends (' + (S.over && S.over.why) + ')');
    await shot(page, 'end-320-dark');
    await context.close();

    // ---- 320 light, reduced motion: a few turns by taps -------------------------------------
    ({ context, page } = await open(320, { reducedMotion: 'reduce' }));
    await page.goto(GAME); await page.addScriptTag({ content: BOT });
    await page.evaluate(() => { window.PDUI.fast(true); window.PDUI.setup(window.PipDefenders.newGame({ hero: 'ninja', villain: 'mildew', mode: 'exp', seed: 11 })); });
    await shot(page, 'board-320');
    S = await playOut(page, 'bot', 60);
    check(S.round >= 2, '320 reduced motion: turns go on (round ' + S.round + ')');
    check(!(await overflow(page)), '320 mid-game: no sideways scroll');
    await shot(page, 'mid-320');
    await context.close();
  } catch (e) {
    check(false, 'crash: ' + (e && e.stack || e));
  }
  check(errors.length === 0, 'no console errors: ' + errors.slice(0, 3).join(' | '));
  check(outside.size === 0, '0 outside requests: ' + Array.from(outside).slice(0, 3).join(', '));
  await browser.close(); server.kill();
  console.log(`e2e-pipdefenders: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failures ? 1 : 0);
})();
