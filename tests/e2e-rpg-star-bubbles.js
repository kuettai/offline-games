// Browser test for Pip Star Crew story bubbles. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-bubbles.js [outDir]
// Every line of every scene in chapters 1 and 2, at 390 and 320 wide: each speech bubble (the new one and the dimmed
// one before) has its tail centred on the bubble's bottom edge (it joins the box, no gap, no float), inside the box's
// width, and right over the speaker (within 6 px of the speaker's middle, or as near as the box allows when the box
// cannot reach). Captions ('say') have no tail. The bubbles never stick out of the stage. 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const D = require('../games/rpg/scenario/star/index.js').data;

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-bubbles');
const PORT = freePortSync();
const GAME = `http://127.0.0.1:${PORT}/games/pipstarcrew/`;

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await skipCuts(context);   // cut-scenes have their own suite
      context.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !r.url().startsWith('data:')) outside.add(r.url()); });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(GAME);
      await page.waitForSelector('#t-new');
      await page.click('#t-new');
      let lines = 0, bad = 0;
      for (const id of Object.keys(D.scenes)) {
        const sc = D.scenes[id];
        await page.evaluate((s) => RPGUI.show('story', s), id);
        await page.waitForSelector('#st-bubbles .now');
        for (let i = 0; i < sc.lines.length; i++) {
          if (i) { await page.click('#st-next'); await page.waitForFunction((k) => document.getElementById('st-stage').getAttribute('data-line') === String(k), i); }
          const res = await page.evaluate(() => {
            const out = [], st = document.getElementById('st-stage').getBoundingClientRect();
            document.querySelectorAll('#st-bubbles .st-bub').forEach((b) => {
              const old = b.classList.contains('old'), k = +document.getElementById('st-stage').getAttribute('data-line') - (old ? 1 : 0);
              const r = b.getBoundingClientRect(), t = b.querySelector('.st-tail');
              const o = { old, k, cap: b.classList.contains('cap'), tail: !!t, out: r.left < st.left - 1 || r.right > st.right + 1 };
              if (t) {
                const tr = t.getBoundingClientRect(), cs = getComputedStyle(b), bw = parseFloat(cs.borderBottomWidth) * (old ? 0.94 : 1);
                o.tx = tr.left + tr.width / 2; o.tcy = tr.top + tr.height / 2;
                o.edge = r.bottom - bw / 2; o.l = r.left; o.r = r.right; o.tw = tr.width;
              }
              out.push(o);
            });
            return out;
          });
          for (const o of res) {
            const L = sc.lines[o.k], where = `${w} ${id} line ${o.k}${o.old ? ' (old)' : ''}`;
            lines++;
            if (o.out) { bad++; check(false, where + ': the bubble sticks out of the stage'); }
            if (L.who === 'say') { if (o.tail) { bad++; check(false, where + ': a caption has a tail'); } continue; }
            if (!o.tail) { bad++; check(false, where + ': no tail'); continue; }
            // joins: the tail's middle is on the bottom border line (within 2 px)
            if (Math.abs(o.tcy - o.edge) > 2) { bad++; check(false, where + `: the tail is ${(o.tcy - o.edge).toFixed(1)} px off the bubble edge`); }
            // inside the box's width, clear of the round corners
            if (o.tx < o.l + 12 || o.tx > o.r - 12) { bad++; check(false, where + ': the tail is outside the box'); }
            // over the speaker
            const sx = await page.evaluate((who) => { const a = document.querySelector('#st-actors [data-actor="' + who + '"]'); if (!a) return null; const r = a.getBoundingClientRect(); return r.left + r.width / 2; }, L.who);
            const want = sx == null ? null : Math.max(o.l + 18 * (o.old ? 0.94 : 1), Math.min(o.r - 18 * (o.old ? 0.94 : 1), sx));
            if (want != null && Math.abs(o.tx - want) > 6) { bad++; check(false, where + `: the tail is ${Math.round(o.tx - sx)} px from ${L.who}`); }
          }
          if (id === 'intro' && i === 3) await page.screenshot({ path: path.join(OUT, `bubbles-intro-${w}.png`) });
        }
      }
      check(bad === 0, `${w}: every bubble tail (${lines} bubbles in ${Object.keys(D.scenes).length} scenes) joins its box and points at the speaker`);
      await context.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-rpg-star-bubbles: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
