// Screenshots of Middle Letter, Codewords and Word Hunt: start, mid-game and end,
// light and dark, 390 and 320 px wide. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tools/word-shots.js <outDir>
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Hive = require('../games/hive/hive.js');
const CW = require('../games/codewords/codewords.js');
const WH = require('../games/wordhunt/wordhunt.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-word-shots');
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const BASE = `http://127.0.0.1:${PORT}/`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];
  for (const scheme of ['light', 'dark']) {
    for (const width of [390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => d.accept());
      const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}-${scheme}-${width}.png`), fullPage: true });

      // Middle Letter
      const hp = Hive.fromCode('V-00002');
      await page.goto(BASE + 'games/hive/?p=V-00002');
      await page.waitForSelector('.cell');
      await shot('hive-1start');
      for (const w of hp.answers.slice(0, 14)) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
      await page.keyboard.type(hp.center + hp.outer.slice(0, 2).join(''));
      await page.waitForTimeout(1600);
      await shot('hive-2mid');
      await page.keyboard.press('Escape');
      for (const w of hp.answers) {
        if (await page.isVisible('#overlay.show')) break;
        const s = await page.evaluate(() => JSON.parse(localStorage.getItem('og.hive.v1')));
        if (s.found.includes(w)) continue;
        await page.keyboard.type(w); await page.keyboard.press('Enter');
      }
      await page.waitForTimeout(2600);
      await shot('hive-3end');

      // Codewords, 13 x 13
      const cp = CW.fromCode('Q3-0010');
      await page.goto(BASE + 'games/codewords/?p=Q3-0010');
      await page.waitForSelector('.sq');
      await shot('codewords-1start');
      const open = []; for (let n = 1; n <= cp.count; n++) if (!cp.given[n]) open.push(n);
      for (const n of open.slice(0, Math.floor(open.length / 2))) { await page.click(`.kn[data-n="${n}"]`); await page.keyboard.press(cp.key[n]); }
      const wn = open[Math.floor(open.length / 2)];
      await page.click(`.kn[data-n="${wn}"]`);
      const wrong = 'ZQXJ'.split('').find((c) => !Object.values(cp.key).includes(c)) || 'Z';
      await page.click(`#abc [data-ch="${wrong}"]`);
      await page.click('#check');
      await page.click(`.kn[data-n="${open[open.length - 1]}"]`);
      await page.waitForTimeout(400);
      await shot('codewords-2mid');
      for (const n of open) { await page.click(`.kn[data-n="${n}"]`); await page.keyboard.press(cp.key[n]); if (await page.isVisible('#overlay.show')) break; }
      await page.waitForTimeout(900);
      await shot('codewords-3end');

      // Word Hunt, 4 x 4, timed
      const wg = WH.fromCode('G4-00007');
      await page.goto(BASE + 'games/wordhunt/?p=G4-00007');
      await page.waitForSelector('.tile');
      await shot('wordhunt-1start');
      for (const w of wg.common.slice(0, 9)) { await page.keyboard.type(w); await page.keyboard.press('Enter'); }
      await page.keyboard.type(wg.common[12]);
      await page.waitForTimeout(1400);
      await shot('wordhunt-2mid');
      await page.keyboard.press('Escape');
      await page.click('#finish');
      await page.waitForSelector('#overlay.show');
      await page.waitForTimeout(600);
      await shot('wordhunt-3end');
      await context.close();
    }
  }
  await browser.close();
  server.kill();
  console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
})().catch((e) => { console.error(e); process.exit(1); });
