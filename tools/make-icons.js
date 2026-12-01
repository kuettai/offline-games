// Renders icons/*.svg to the PNG sizes the manifest lists. Dev-only, not shipped.
// Needs Playwright: NODE_PATH=<dir with node_modules/playwright> node tools/make-icons.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ICONS = path.join(__dirname, '..', 'icons');
const JOBS = [
  ['icon.svg', 'icon-192.png', 192],
  ['icon.svg', 'icon-512.png', 512],
  ['icon-maskable.svg', 'icon-maskable-192.png', 192],
  ['icon-maskable.svg', 'icon-maskable-512.png', 512]
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [src, out, size] of JOBS) {
    const svg = fs.readFileSync(path.join(ICONS, src), 'utf8');
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      '<style>html,body{margin:0;background:transparent}svg{display:block;width:' + size + 'px;height:' + size + 'px}</style>' + svg
    );
    await page.screenshot({ path: path.join(ICONS, out), omitBackground: true });
    console.log('wrote', out);
  }
  await browser.close();
})();
