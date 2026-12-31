// Browser test for v1.262.0 iPad sideways (css/wide.css): at 1024 x 768, 1180 x 820 and 1366 x 1024 the key boards
// keep their own ratio (a canvas or SVG is never stretched: its CSS box matches its pixels or viewBox), sit fully on
// screen with no sideways scroll, are bigger than the old 440 px column, and the keys for every move are on screen
// with no scroll. Phones (568 x 320, 390 x 664) keep the one-column page: <main> is never the wide grid there.
// Dev-only, not shipped. Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-ipad.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out', 'ipad');
const PORT = require('./e2e-port').freePortSync();   // a free port the system picks, 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const WIDE = [[1024, 768], [1180, 820], [1366, 1024]];
const PHONES = [[568, 320], [390, 664]];

// Game -> [board, ratio (width / height; 0 = its own pixels or viewBox), keys that must be on screen].
const BOARDS = {
  sudoku: ['#board', 1, ['#pad', '#undo', '#more-btn']],
  calcudoku: ['#board', 1, ['#pad', '#undo', '#more-btn']],
  futoshiki: ['#board', 1, ['#pad', '#undo', '#more-btn']],
  chess: ['#board', 1, ['.tools']],
  gomoku: ['#board', 1, ['.tools']],
  xiangqi: ['#board', 0.9, ['.tools']],
  animalchess: ['#cv', 0, ['.tools']],
  codewords: ['#board', 1, ['#abc', '#check', '#more-btn']],
  wordhunt: ['#grid', 1, ['#enter', '#more-btn']],
  word: ['#board', 0, ['#keys']],
  2048: ['#board', 1, []],
  snake: ['#board', 0, []],
  dotlanes: ['#board', 0, ['#undo', '#more-btn']],
  tiptoe: ['#board', 0, ['#more-btn']],
  pipnaps: ['#board', 0, ['.tools']],
  pipsuds: ['#cv', 0, ['.tools']],
  reversi: ['#board', 0, ['.tools']],
  stacktac: ['#board', 1, ['.tools']],
  carpark: ['#board', 0, ['.tools']],
  fence: ['#board', 0, ['.tools']],
  klondike: ['#board', 0, ['.tools']],
  fractions: ['#board', 0, ['#pad', '#hint']],
};
const QUERY = { fractions: '?p=4-00001', pipsuds: '?level=1' };

let failures = 0, passes = 0;
function check(ok, msg) { if (!ok) { console.log('FAIL ' + msg); failures++; } else { passes++; if (process.env.VERBOSE) console.log('PASS ' + msg); } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  async function open(game, w, h) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(game + ': ' + e));
    for (let i = 0; i < 20; i++) { const r = await p.goto(BASE + 'games/' + game + '/' + (QUERY[game] || '')).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show')));
    await p.waitForTimeout(100);
    return { p, ctx };
  }

  try {
    for (const [game, [sel, ratio, keys]] of Object.entries(BOARDS)) {
      for (const [w, h] of WIDE) {
        const { p, ctx } = await open(game, w, h);
        const r = await p.evaluate(([sel, keys]) => {
          window.scrollTo(0, 0);
          const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
          const e = document.querySelector(sel);
          const out = { grid: getComputedStyle(document.querySelector('main')).display === 'grid', sw: document.documentElement.scrollWidth, iw: innerWidth };
          if (!e) return out;
          out.box = box(e);
          if (e.tagName === 'CANVAS') out.own = e.width / e.height;
          else if (e.tagName.toLowerCase() === 'svg') {
            const vb = e.viewBox && e.viewBox.baseVal;
            out.own = vb && vb.width ? vb.width / vb.height : (+e.getAttribute('width') / +e.getAttribute('height')) || 0;
            const cs = getComputedStyle(e);   // the viewBox is drawn inside the border and padding
            out.inW = out.box.w - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            out.inH = out.box.h - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
          }
          out.keys = keys.map((k) => { const x = document.querySelector(k); return x ? { k, ...box(x) } : { k, missing: true }; });
          return out;
        }, [sel, keys]);
        const tag = `${game} ${w}x${h}`;
        check(r.grid, `${tag}: wide layout on`);
        check(!!r.box, `${tag}: ${sel} found`);
        if (r.box) {
          const b = r.box;
          const shown = (r.inW || b.w) / (r.inH || b.h);
          const want = ratio || r.own || shown;
          check(Math.abs(shown / want - 1) < 0.015, `${tag}: ${sel} keeps its ratio (${shown.toFixed(3)} vs ${want.toFixed(3)})`);
          check(b.l >= 0 && b.t >= 0 && b.r <= w + 1 && b.b <= h + 1, `${tag}: ${sel} fully on screen (${Math.round(b.l)},${Math.round(b.t)} ${Math.round(b.w)}x${Math.round(b.h)})`);
          check(Math.max(b.w, b.h) > 460, `${tag}: ${sel} bigger than the phone column (${Math.round(Math.max(b.w, b.h))} px)`);
          for (const k of r.keys) check(!k.missing && k.w > 0 && k.t >= 0 && k.b <= h + 1 && k.r <= w + 1, `${tag}: ${k.k} on screen with no scroll (${k.missing ? 'missing' : Math.round(k.t) + '-' + Math.round(k.b)})`);
        }
        check(r.sw <= r.iw, `${tag}: no sideways scroll (${r.sw})`);
        if (w === 1180) await p.screenshot({ path: path.join(OUT, `${game}-${w}x${h}.png`), scale: 'css' });
        await ctx.close();
      }
      for (const [w, h] of PHONES) {
        const { p, ctx } = await open(game, w, h);
        const grid = await p.evaluate(() => getComputedStyle(document.querySelector('main')).display === 'grid');
        check(!grid, `${game} ${w}x${h}: phone keeps the one-column page`);
        await ctx.close();
      }
    }
    check(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`ipad: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
