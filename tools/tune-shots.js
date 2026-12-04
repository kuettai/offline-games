// Screenshots for v1.13.0: Nonogram Hard and 20 x 20 (zoomed), Middle Letter Easy with
// the hints grid and bonus words, Codewords clue on tap and All clues; light and
// dark, 390 and 320 px wide. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tools/tune-shots.js <outDir>
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const CW = require('../games/codewords/codewords.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-tune-shots');
let PORT = 8700 + Math.floor(Math.random() * 100);
const BASE = `http://127.0.0.1:${PORT}/`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  process.on('exit', () => server.kill());
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];
  const cw = CW.fromCode('Q8-0010');
  for (const scheme of ['light', 'dark']) {
    for (const width of [390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => d.accept());
      const shot = (name, full) => page.screenshot({ path: path.join(OUT, `${name}-${scheme}-${width}.png`), fullPage: full !== false });

      // Nonogram Hard 15 x 15
      await page.goto(BASE + 'games/nonogram/?p=L15-00042');
      await page.waitForSelector('.nc');
      await page.click('#lv-hard');
      await page.waitForTimeout(150);
      await shot('ng-1hard-15');
      // Nonogram 20 x 20, zoomed, scrolled a little
      await page.goto(BASE + 'games/nonogram/?p=N20-0001');
      await page.waitForSelector('.nc');
      if (await page.isVisible('#zoom')) await page.click('#zoom');
      await page.waitForTimeout(150);
      await page.evaluate(() => { const w = document.querySelector('.ng-wrap'); w.scrollLeft = 120; w.scrollTop = 60; });
      await shot('ng-2zoom-20', false);
      // Middle Letter Easy: a few words, a bonus word, hints open
      await page.goto(BASE + 'games/hive/?p=B-00042');
      await page.waitForSelector('.cell');
      for (const w of ['dude', 'duel', 'fluff', 'flute']) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
      await page.keyboard.type('feud'); await page.keyboard.press('Enter');
      await page.keyboard.type('tufa'); await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
      await shot('hv-1easy');
      await page.click('#hints');
      await page.click('#first');
      await page.waitForTimeout(150);
      await shot('hv-2hints', false);
      // Codewords: clue on tap
      await page.goto(BASE + 'games/codewords/?p=Q8-0010');
      await page.waitForSelector('.sq');
      const slot = cw.slots.slice().sort((a, b) => b.cells.length - a.cells.length)[0];
      await page.click(`.sq[data-i="${slot.cells[0]}"]`);
      if (slot.dir === 'd') await page.click(`.sq[data-i="${slot.cells[0]}"]`);
      await page.waitForTimeout(150);
      await shot('cw-1clue-tap');
      await page.click('#clue-all');
      await page.waitForTimeout(150);
      await shot('cw-2clue-all');
      await page.click('#clue-tap');
      await context.close();
    }
  }
  await browser.close();
  console.log(errors.length ? 'page errors:\n' + errors.join('\n') : 'no page errors');
  console.log('shots in', OUT);
  process.exit(0);
})();
