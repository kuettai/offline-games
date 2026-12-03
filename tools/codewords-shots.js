// Screenshots of the easier Codewords: Easy start, Easy mid-game with the word
// helper open, Check with a red letter, Expert at 320 px (panned grid); light
// and dark, 390 and 320 px wide. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tools/codewords-shots.js <outDir>
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const CW = require('../games/codewords/codewords.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-codewords-shots');
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const BASE = `http://127.0.0.1:${PORT}/`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  process.on('exit', () => server.kill());
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];
  const code = 'Q4-0010', p = CW.fromCode(code);
  const open = []; for (let n = 1; n <= p.count; n++) if (!p.given[n]) open.push(n);
  for (const scheme of ['light', 'dark']) {
    for (const width of [390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => d.accept());
      const shot = (name, full) => page.screenshot({ path: path.join(OUT, `${name}-${scheme}-${width}.png`), fullPage: full !== false });

      await page.goto(BASE + 'games/codewords/?p=' + code);
      await page.waitForSelector('.sq');
      await page.waitForTimeout(200);
      await shot('cw-1easy-start');
      // Mid-game: half the open numbers right, then tap a word with open squares.
      for (const n of open.slice(0, Math.floor(open.length / 2))) { await page.click(`.kn[data-n="${n}"]`); await page.click(`#abc [data-ch="${p.key[n]}"]`); }
      const s = await page.evaluate(() => JSON.parse(localStorage.getItem('og.codewords.v1')));
      const openIn = (sl) => sl.cells.filter((c) => !s.key[p.nums[c]]).length;
      const slot = p.slots.slice().sort((a, b) => openIn(b) - openIn(a) || b.cells.length - a.cells.length)[0];
      await page.click(`.sq[data-i="${slot.cells[0]}"]`);
      if (slot.dir === 'd') await page.click(`.sq[data-i="${slot.cells[0]}"]`);
      await page.waitForTimeout(150);
      await shot('cw-2easy-helper');
      // Check with a wrong letter.
      const rest = open.filter((n) => !s.key[n]);
      const wrong = 'ZQXJVK'.split('').find((c) => !Object.values(p.key).includes(c)) || 'Z';
      await page.click(`.kn[data-n="${rest[0]}"]`);
      await page.click(`#abc [data-ch="${wrong}"]`);
      await page.click('#check');
      await page.waitForTimeout(150);
      await shot('cw-3check-red');
      // Expert 13 x 13 (at 390 it fits; at 320 the grid pans).
      await page.goto(BASE + 'games/codewords/?p=Q7-0010');
      await page.waitForSelector('.sq');
      await page.waitForTimeout(200);
      await shot('cw-4expert');
      await context.close();
    }
  }
  await browser.close();
  console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
  console.log('shots in ' + OUT + ': ' + fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).length);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
