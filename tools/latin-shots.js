// Screenshots of the three Latin-square games: start, mid-game and solved,
// light and dark, 390 and 320 px wide. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tools/latin-shots.js <outDir> [size]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-latin-shots');
const SIZE = +(process.argv[3] || 7);
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const BASE = `http://127.0.0.1:${PORT}/`;
const GAMES = [
  ['calcudoku', require('../games/calcudoku/calcudoku.js'), 'C'],
  ['futoshiki', require('../games/futoshiki/futoshiki.js'), 'F'],
  ['skyscrapers', require('../games/skyscrapers/skyscrapers.js'), 'T']
];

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
      for (const [id, M, letter] of GAMES) {
        const code = `${letter}${SIZE}-01234`, g = M.fromCode(code), n = g.size;
        await page.goto(BASE + `games/${id}/?p=${code}`);
        await page.waitForSelector('#board .cell');
        const tag = `${id}-${SIZE}-${scheme}-${width}`;
        await page.screenshot({ path: path.join(OUT, `${tag}-1start.png`), fullPage: true });
        // Mid-game: about half the cells right, one wrong, notes in one cell.
        const empty = [];
        for (let i = 0; i < n * n; i++) if (!g.givens[i]) empty.push(i);
        const half = empty.slice(0, Math.floor(empty.length / 2));
        for (const i of half) { await page.click(`#board .cell[data-i="${i}"]`); await page.keyboard.press(String(g.solution[i])); }
        const w = empty[half.length];
        await page.click(`#board .cell[data-i="${w}"]`);
        await page.keyboard.press(String(g.solution[w] === 1 ? 2 : 1));
        const nt = empty[half.length + 1];
        await page.click(`#board .cell[data-i="${nt}"]`);
        await page.keyboard.press('n'); await page.keyboard.press('1'); await page.keyboard.press('3'); await page.keyboard.press('n');
        await page.waitForTimeout(1700);  // let the combo badge and glows fade
        await page.screenshot({ path: path.join(OUT, `${tag}-2mid.png`), fullPage: true });
        for (const i of empty.slice(half.length)) { await page.click(`#board .cell[data-i="${i}"]`); await page.keyboard.press(String(g.solution[i])); }
        await page.waitForSelector('#overlay.show');
        await page.screenshot({ path: path.join(OUT, `${tag}-3solved.png`), fullPage: false });
        await page.click('#ov-close');
        await page.evaluate((k) => localStorage.removeItem(k), `og.${id}.v1`);
      }
      // How to play, open.
      for (const [id] of GAMES) {
        await page.goto(BASE + `games/${id}/`);
        await page.waitForSelector('#board .cell');
        await page.click('.howto summary');
        await page.locator('.howto').screenshot({ path: path.join(OUT, `${id}-howto-${scheme}-${width}.png`) });
      }
      await context.close();
    }
  }
  await browser.close();
  server.kill();
  console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'ok, no page errors');
})().catch((e) => { console.error(e); process.exit(1); });
