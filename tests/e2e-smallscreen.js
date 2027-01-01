// Browser test for v1.251.0 small screens: on a 320 x 568 and a 390 x 664 phone, every grid or keypad game
// shows its board keys with no scroll (the play keys and the row of at most 4 tools); at most 4 buttons sit in
// the tools row; v1.251.2: shrunk keys back at the 44 px tap floor; v1.251.5: older small taps (Defenders tabs, Parade errands + world row, Climb Clear, Bug Path chips) too; Codewords' number keys are 24 px or wider at 320; Pip Rails' "New game" stays on one line.
// The shared More sheet (js/more.js) is checked in light and dark: same order, opens, closes, keeps focus.
// Dev-only, not shipped. Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-smallscreen.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-smallscreen');
let PORT = require('./e2e-port').freePortSync();   // a free port the system picks, 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const SIZES = [[320, 568], [390, 664]];

// Game -> the keys you use on every move. Each must be fully on screen at the top of the page.
const KEYS = {
  sudoku: ['#board', '#pad', '#undo', '#more-btn'],
  calcudoku: ['#board', '#pad', '#undo', '#more-btn'],
  futoshiki: ['#board', '#pad', '#undo', '#more-btn'],
  skyscrapers: ['#pad', '#undo', '#more-btn'],
  codewords: ['#board', '#abc', '#undo', '#check', '#more-btn'],
  nonogram: ['#mode-fill', '#mode-x', '#undo', '#check', '#more-btn'],
  hidden: ['#pad', '#undo', '#check', '#more-btn'],
  letters: ['#keys', '#pad', '#undo', '#check', '#more-btn'],
  target: ['#tiles', '#ops', '#undo', '#more-btn'],
  word: ['#keys'],
  wordhunt: ['#grid', '#clear', '#enter', '#more-btn'],
  hive: ['#comb', '#del', '#enter'],
  anglehunt: ['#pad', '#hint', '#more-btn'],
  barmodels: ['#pad', '#hint', '#more-btn'],
  fractions: ['#pad', '#hint', '#more-btn'],
  shapearea: ['#pad', '#hint', '#more-btn'],
  pipsuds: ['#cv', '#restart', '#swap', '#more-btn'],
  dotlanes: ['#undo', '#more-btn'],
  fivemoves: ['#hand-bot'],
  pipfarm: ['#roll', '#pips', '#pause'],   // F2 2027-01-02: Tend on the first screen
};
// A fixed puzzle for games whose keys depend on the puzzle (v1.251.4). Fraction Pieces hides #pad on Steps-only
// and tray kinds (fractions-ui.js typedKind), so a random puzzle made the #pad check flaky; 4-00001 is an 'equal'
// puzzle, which is typed and shows the pad.
const QUERY = { fractions: '?p=4-00001', pipsuds: '?level=1' };
// Games with the More sheet: the tools row holds at most 4 buttons, More last.
const MORE = ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'codewords', 'klondike', 'spider', 'suitsort', 'golf',
  'dotlanes', 'hidden', 'letters', 'hive', 'nonogram', 'target', 'tiptoe', 'pipnaps', 'wordhunt', 'anglehunt', 'barmodels',
  'fractions', 'shapearea', 'chess', 'xiangqi', 'animalchess', 'gomoku', 'fivemoves', 'stacktac', 'mancala', 'reversi', 'carpark', 'fence', 'pipsuds'];
const ORDER = ['new', 'restart', 'daily', 'code', 'random', 'share', 'opt', 'learn', 'fx'];

let failures = 0;
function check(ok, msg) { if (!ok) { console.log('FAIL ' + msg); failures++; } else if (process.env.VERBOSE) console.log('PASS ' + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  let passes = 0;
  async function open(game, w, h, scheme) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, colorScheme: scheme || 'light', serviceWorkers: 'block' });
    await ctx.addInitScript((() => { for (const g of ['piprails', 'piphatchery', 'animalchess', 'gin', 'pipdefenders', 'hidden']) try { localStorage.setItem('og.' + g + '.learn.v1', '1'); } catch (e) { /* about:blank */ } }));   // v1.282.0: Learn to play offers marked seen (each game has its own learn test)
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(game + ': ' + e));
    for (let i = 0; i < 20; i++) { const r = await p.goto(BASE + 'games/' + game + '/' + (QUERY[game] || '')).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await p.waitForTimeout(500);
    // A first-visit setup or how-to dialog (Chess vs the computer, ...) is closed, as a player would.
    await p.evaluate(() => document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show')));
    return { p, ctx };
  }

  // 1. Keys on screen with no scroll.
  for (const [game, sels] of Object.entries(KEYS)) {
    for (const [w, h] of SIZES) {
      const { p, ctx } = await open(game, w, h);
      const r = await p.evaluate((sels) => {
        window.scrollTo(0, 0);
        return sels.map((s) => {
          const e = document.querySelector(s);
          if (!e) return { s, missing: true };
          const b = e.getBoundingClientRect();
          return { s, top: Math.round(b.top), bottom: Math.round(b.bottom), w: Math.round(b.width) };
        }).concat([{ sw: document.documentElement.scrollWidth, iw: innerWidth }]);
      }, sels);
      const sw = r.pop();
      for (const k of r) {
        const ok = !k.missing && k.w > 0 && k.top >= 0 && k.bottom <= h + 1;
        check(ok, `${game} ${w}x${h}: ${k.s} on screen with no scroll (${k.missing ? 'missing' : k.top + '-' + k.bottom})`);
        if (ok) passes++;
      }
      check(sw.sw <= sw.iw, `${game} ${w}x${h}: no sideways scroll (${sw.sw})`);
      if (sw.sw <= sw.iw) passes++;
      await p.screenshot({ path: path.join(OUT, `${game}-${w}x${h}.png`) });
      await ctx.close();
    }
  }

  // 2. Codewords number keys at 320 (shown when the phone is tall enough) are 24 px or wider.
  {
    const { p, ctx } = await open('codewords', 320, 800);
    const ws = await p.$$eval('#keyrow .kn', (ks) => ks.map((k) => k.getBoundingClientRect().width));
    check(ws.length > 0 && Math.min(...ws) >= 24, `codewords 320: number keys 24 px or wider (min ${Math.min(...ws).toFixed(1)})`);
    passes++;
    await ctx.close();
  }

  // 3. Pip Rails: "New game" on one line at 320.
  {
    const { p, ctx } = await open('piprails', 320, 568);
    const r = await p.evaluate(() => {
      const b = document.getElementById('b-new'); const t = b.firstChild; const range = document.createRange(); range.selectNodeContents(t);
      return range.getClientRects().length;
    });
    check(r === 1, `piprails 320: "New game" on one line (${r} lines)`);
    passes++;
    await ctx.close();
  }

  // 4. The More sheet: at most 4 in the tools row, More last, the shared order; light and dark.
  for (const game of MORE) {
    for (const scheme of ['light', 'dark']) {
      if (scheme === 'dark' && !['sudoku', 'codewords', 'klondike', 'chess', 'hidden'].includes(game)) continue;
      const { p, ctx } = await open(game, 320, 568, scheme);
      const r = await p.evaluate(() => {
        const btn = document.getElementById('more-btn'); const row = btn && btn.parentElement;
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
        const inRow = row ? [...row.querySelectorAll('button, select, a.btn')].filter(vis) : [];
        const slots = [...document.querySelectorAll('#more-sheet .more-list > [data-more]')].map((e) => e.getAttribute('data-more'));
        return { has: !!btn, n: inRow.length, last: inRow.length && inRow[inRow.length - 1] === btn, slots, open: !document.getElementById('more-sheet').hidden };
      });
      check(r.has && r.n <= 4 && r.last, `${game} ${scheme}: tools row has ${r.n} buttons, More last`);
      const order = r.slots.map((s) => (ORDER.indexOf(s) < 0 ? ORDER.indexOf('opt') : ORDER.indexOf(s)));
      check(order.every((v, i) => !i || v >= order[i - 1]), `${game} ${scheme}: More sheet in the shared order (${r.slots.join(',')})`);
      check(!r.open, `${game} ${scheme}: sheet starts closed`);
      await p.click('#more-btn');
      const o = await p.evaluate(() => {
        const s = document.getElementById('more-sheet'); const panel = s.querySelector('.more-panel');
        const items = [...s.querySelectorAll('.more-list > .btn:not([hidden]), .more-list > .more-wide')];
        const pb = panel.getBoundingClientRect();
        return { open: !s.hidden, exp: document.getElementById('more-btn').getAttribute('aria-expanded'),
          inside: s.contains(document.activeElement), bg: getComputedStyle(panel).backgroundColor,
          fits: pb.top >= 0 && pb.bottom <= innerHeight + 1, minH: Math.min(...items.map((e) => e.getBoundingClientRect().height)),
          theme: document.documentElement.getAttribute('data-theme') };
      });
      check(o.open && o.exp === 'true' && o.inside, `${game} ${scheme}: More opens, focus inside`);
      check(o.fits, `${game} ${scheme}: sheet fits the screen`);
      check(o.minH >= 44, `${game} ${scheme}: sheet buttons 44 px or taller (${o.minH})`);
      if (scheme === 'dark' && o.theme === 'dark') check(o.bg === 'rgb(28, 28, 27)', `${game} dark: sheet uses the dark card colour (${o.bg})`);
      if (scheme === 'light') check(o.bg === 'rgb(248, 248, 246)' || game === 'never', `${game} light: sheet uses the card colour (${o.bg})`);
      if (game === 'sudoku' || game === 'klondike' || game === 'codewords') await p.screenshot({ path: path.join(OUT, `more-${game}-${scheme}.png`) });
      await p.keyboard.press('Escape');
      const c = await p.evaluate(() => ({ open: !document.getElementById('more-sheet').hidden, back: document.activeElement && document.activeElement.id }));
      check(!c.open && c.back === 'more-btn', `${game} ${scheme}: Esc closes, focus back on More`);
      // A toggle keeps the sheet open; the dim area closes it.
      const fx = await p.$('#more-sheet [data-fx-toggle]');
      if (fx) {
        await p.click('#more-btn');
        const before = await fx.getAttribute('aria-pressed');
        await fx.click();
        const t = await p.evaluate(() => ({ open: !document.getElementById('more-sheet').hidden, pr: document.querySelector('#more-sheet [data-fx-toggle]').getAttribute('aria-pressed') }));
        check(t.open && t.pr !== before, `${game} ${scheme}: Effects flips and the sheet stays open`);
        await fx.click();
        await p.mouse.click(160, 20);
        check(await p.evaluate(() => document.getElementById('more-sheet').hidden), `${game} ${scheme}: tap on the dim area closes`);
      }
      passes += 6;
      await ctx.close();
    }
  }

  // 4b. v1.251.2 Tap floor: buttons v1.251.0 had shrunk under 44 px are 44 px or taller again, at both sizes.
  const TAPS = {
    codewords: ['#abc .btn'],
    calcudoku: ['.lgame .tools .btn'], futoshiki: ['.lgame .tools .btn'], skyscrapers: ['.lgame .tools .btn'],
    nonogram: ['.lgame .tools .btn', '.ng-mode .btn', '.ng-level .btn'],
  };
  for (const [game, sels] of Object.entries(TAPS)) {
    for (const [w, h] of SIZES) {
      const { p, ctx } = await open(game, w, h);
      for (const s of sels) {
        const hs = await p.$$eval(s, (es) => es.map((e) => e.getBoundingClientRect().height).filter((v) => v > 0));
        check(hs.length > 0 && Math.min(...hs) >= 44, `${game} ${w}x${h}: ${s} 44 px or taller (min ${hs.length ? Math.min(...hs).toFixed(1) : 'none'})`);
        passes++;
      }
      await ctx.close();
    }
  }
  // Pip Parade's "‹ All heroes" back button (library card view): its own rule, measured on a stand-in.
  for (const [w, h] of SIZES) {
    const { p, ctx } = await open('pipparade', w, h);
    const ch = await p.evaluate(() => {
      const host = document.querySelector('.pq') || document.body; const b = document.createElement('button');
      b.className = 'gb cback'; b.textContent = '\u2039 All heroes'; host.appendChild(b);
      const v = b.getBoundingClientRect().height; b.remove(); return v;
    });
    check(ch >= 44, `pipparade ${w}x${h}: back button 44 px or taller (${ch.toFixed(1)})`);
    passes++;
    await ctx.close();
  }

  // 4c. v1.251.5 Tap floor for older small taps. Pip Defenders' library tabs are measured on the real library;
  // the rest sit on screens a fresh save does not reach, so each is measured on a stand-in inside its own class chain
  // (the game e2e suites check those screens still fit). [game, w, h, wrapper classes outer -> inner, button class, label]
  for (const [w, h] of SIZES) {
    const { p, ctx } = await open('pipdefenders', w, h);
    await p.click('#b-menu'); await p.click('#sheet [data-o]:nth-child(2)');
    const hs = await p.$$eval('#lib-tabs [data-tab]', (es) => es.map((e) => e.getBoundingClientRect().height));
    check(hs.length === 7 && Math.min(...hs) >= 44, `pipdefenders ${w}x${h}: library tabs 44 px or taller (min ${hs.length ? Math.min(...hs).toFixed(1) : 'none'})`);
    passes++;
    await ctx.close();
  }
  const STAND = [];
  for (const [w, h] of SIZES) {
    STAND.push(['pipparade', w, h, ['pq', 'errs', 'err'], 'gb sm', 'Take']);   // Errands card button
    STAND.push(['dice', w, h, ['khand', 'kzone', 'kzh'], 'kzclr', 'Clear a foe die']);   // Pip Climb Magician zone
    STAND.push(['bugpath', w, h, ['tfl', 'tfr'], 'btn tfc', 'Flyers']);   // Pick your towers tag filter chip
  }
  // Pip Parade's world row and Start on the smallest turned phone (568 x 320): Library / Gear row and the hub's play button.
  STAND.push(['pipparade', 568, 320, ['pq', 'wpick', 'row2 hl'], 'gb', 'Library']);
  STAND.push(['pipparade', 568, 320, ['pq', 'hub'], 'gb play', 'Start']);
  for (const [game, w, h, wraps, cls, label] of STAND) {
    const { p, ctx } = await open(game, w, h);
    const v = await p.evaluate(([wraps, cls, label]) => {
      const top = document.createElement('div'); top.style.cssText = 'position:fixed;left:0;top:0;width:100%;z-index:99'; document.body.appendChild(top); let host = top;
      for (const c of wraps) { const d = document.createElement('div'); d.className = c; host.appendChild(d); host = d; }
      const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; host.appendChild(b);
      const r = b.getBoundingClientRect(); top.remove(); return r.height;
    }, [wraps, cls, label]);
    check(v >= 44, `${game} ${w}x${h}: .${cls.split(' ').pop()} 44 px or taller (${v.toFixed(1)})`);
    passes++;
    await ctx.close();
  }

  // 5. A plain item closes the sheet, then does its job (Sudoku New starts a new puzzle).
  {
    const { p, ctx } = await open('sudoku', 390, 664);
    const code0 = await p.textContent('#code');
    await p.click('#more-btn');
    await p.click('#more-sheet #new');
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ open: !document.getElementById('more-sheet').hidden, code: document.getElementById('code').textContent }));
    check(!r.open && r.code !== code0, `sudoku: New in More closes the sheet and starts a new puzzle (${code0} -> ${r.code})`);
    passes++;
    await ctx.close();
  }

  check(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close();
  server.kill();
  console.log(`e2e-smallscreen: ${failures ? failures + ' fail' : 'all passed'} (${passes} checks)`);
  process.exit(failures ? 1 : 0);
})();
