// Skyscrapers screenshots for v1.7.1: 5x5 mid-game with a clue tapped, 7x7 at 320 px,
// How to play; light and dark. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tools/sky-shots.js <outDir> [root] [prefix]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const OUT = process.argv[2];
const ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const PRE = process.argv[4] || 'sky';
let PORT = 8700 + Math.floor(Math.random() * 100);
if (PORT === 8765) PORT = 8766;
const BASE = `http://127.0.0.1:${PORT}/`;
const T = require(path.join(ROOT, 'games/skyscrapers/skyscrapers.js'));

async function fill(page, g, count) {
  const n = g.size, empty = [];
  for (let i = 0; i < n * n; i++) if (!g.givens[i]) empty.push(i);
  for (const i of empty.slice(0, count)) { await page.click(`#board .cell[data-i="${i}"]`); await page.keyboard.press(String(g.solution[i])); }
}
// The first clue whose line is full after filling the top rows (or any clue).
function pickClue(g, values) {
  const n = g.size;
  for (const side of [3, 1, 0, 2]) for (let k = 0; k < n; k++) {
    if (g.clues[side][k] && T.lineCells(n, side, k).every((i) => values[i])) return [side, k];
  }
  for (let k = 0; k < n; k++) if (g.clues[0][k]) return [0, k];
  return null;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];
  for (const scheme of ['light', 'dark']) {
    for (const [width, size] of [[390, 5], [320, 7]]) {
      const context = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => d.accept());
      const code = `T${size}-01234`, g = T.fromCode(code), n = g.size;
      await page.goto(BASE + `games/skyscrapers/?p=${code}`);
      await page.waitForSelector('#board .cell');
      const emptyCount = g.givens.filter((x) => !x).length;
      await fill(page, g, Math.floor(emptyCount * 0.55));
      await page.waitForTimeout(1700);
      const values = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).values, 'og.skyscrapers.v1');
      const pc = pickClue(g, values);
      if (pc && await page.locator('.clue[data-side]').count()) await page.click(`.clue[data-side="${pc[0]}"][data-k="${pc[1]}"]`);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, `${PRE}-${size}-${scheme}-${width}-mid.png`), fullPage: true });
      // How to play, open.
      await page.click('.howto summary');
      await page.locator('.howto').scrollIntoViewIfNeeded();
      await page.locator('.howto').screenshot({ path: path.join(OUT, `${PRE}-howto-${scheme}-${width}.png`) });
      await page.evaluate(() => localStorage.clear());
      await context.close();
    }
  }
  await browser.close();
  server.kill();
  console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'ok, no page errors');
})().catch((e) => { console.error(e); process.exit(1); });
