// Browser test for the Pip Star Crew Party order screen (v1.337.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-order.js [outDir]
// A chapter 3 save on the Salt Sea map with Lumo in the crew (kip, oda, bex, lumo). 390 x 844: the Order button in the
// Gear / Book bar; the screen lists the crew in today's order; Lumo moved up with the arrows to place 1 and Kip
// swapped in by two taps to place 2; Back to the map; a fight starts with Lumo on the left and first in the strip,
// Kip next; a reload resumes that fight in the same order; Order in a town and a dungeon bar too.
// 320 x 568: the screen fits with no sideways scroll and no text under 12 px. 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Sim2 = require('../tools/rpg-star-ch2-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-order');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 3 save on the route map, Lumo in (the library boat scene played), no lineup yet (an old save).
function ch3State() {
  const st = Sim2.run(4, {}).st;
  st.dgs.mothcave = { boss: true }; st.done = true; st.pending = null; st.dg = null; st.fight = null;
  RPG.nextChapter(D, st); RPG.sceneEnd(D, st, 'c3intro'); RPG.sceneEnd(D, st, 'c3_reader');
  st.done = false; st.screen = 'route'; st.pending = null;
  RPG.rest(D, st);
  delete st.lineup;
  return st;
}
const GROUP = 'c3_g_gull2';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, save) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
    context.on('request', (r) => requested.add(r.url()));
    await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem('e2e-set')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-set', '1'); } }, [KEY, save]);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(GAME);
    await page.waitForSelector('#t-cont'); await page.click('#t-cont');
    return { context, page };
  }
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const rows = (p) => p.$$eval('[data-po]', (xs) => xs.map((x) => x.getAttribute('data-po')));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const fightLine = (p) => p.evaluate(() => ({
    stage: [...document.querySelectorAll('.fg-heroes [data-hero]')].map((x) => x.getAttribute('data-hero')),
    strip: [...document.querySelectorAll('.fg-slot[data-slot]')].map((x) => x.getAttribute('data-slot'))
  }));
  const WANT = ['lumo', 'kip', 'oda', 'bex'];

  try {
    const st0 = ch3State();
    check(JSON.stringify(st0.party) === JSON.stringify(['kip', 'oda', 'bex', 'lumo']), 'the ch3 save: kip, oda, bex, lumo');
    const save = RPG.saveText(st0);
    // ---- 390 ----
    const { context, page } = await newPage(390, 844, save);
    check(await scr(page) === 'route', 'an old save (no order) loads on the map');
    check(!!(await page.$('#mp-order')), 'Order in the Gear / Book bar');
    await page.click('#mp-order');
    check(await scr(page) === 'order', 'Order opens the Party order screen');
    check(JSON.stringify(await rows(page)) === JSON.stringify(st0.party), "it lists today's order");
    await shot(page, 'order-start-390');
    await page.click('[data-mv="lumo,-1"]'); await page.click('[data-mv="lumo,-1"]'); await page.click('[data-mv="lumo,-1"]');
    check(JSON.stringify(await rows(page)) === JSON.stringify(['lumo', 'kip', 'oda', 'bex']), 'three ups: Lumo is number 1, Kip next');
    await page.click('[data-pick="kip"]');
    check(await page.$eval('[data-po="kip"]', (x) => x.classList.contains('sel')) && (await page.textContent('#po-tip')).includes('swap with Kip'), 'a tap picks Kip');
    await shot(page, 'order-pick-390');
    await page.click('[data-pick="oda"]');
    check(JSON.stringify(await rows(page)) === JSON.stringify(['lumo', 'oda', 'kip', 'bex']), 'a second tap swaps Kip and Oda');
    await page.click('[data-pick="oda"]'); await page.click('[data-pick="kip"]');
    check(JSON.stringify(await rows(page)) === JSON.stringify(WANT), 'swapped back: Lumo, Kip, Oda, Bex');
    const figs = await page.$$eval('.po-fig', (xs) => xs.map((x) => x.getAttribute('data-fig')));
    check(JSON.stringify(figs) === JSON.stringify(WANT), 'the line picture shows the same order, Lumo on the left');
    let sv = await saved(page);
    check(JSON.stringify(sv.party) === JSON.stringify(WANT) && JSON.stringify(sv.lineup) === JSON.stringify(WANT), 'saved at once (party and lineup)');
    check(await noSide(page) && await small(page) === 0, '390: fits, no text under 12 px');
    check(/swap turns; that lasts only that fight/.test(await page.textContent('[data-scr="order"]')) && !/for one round/.test(await page.textContent('[data-scr="order"]')), 'the in-fight swap words: it lasts that fight (not one round)');
    await shot(page, 'order-done-390');
    await page.click('#po-back');
    check(await scr(page) === 'route', 'Back goes to the map');
    await page.evaluate((g) => RPGUI.fight(g, { kind: 'place', place: RPGUI.S.map.at }, 'salt'), GROUP);
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    let fl = await fightLine(page);
    check(JSON.stringify(fl.stage) === JSON.stringify(WANT), 'the fight: Lumo stands on the left, Kip next to her (' + fl.stage.join(',') + ')');
    check(JSON.stringify(fl.strip.slice(0, 4)) === JSON.stringify(WANT), 'the strip: Lumo acts first, then Kip (' + fl.strip.join(',') + ')');
    check(!(await page.$('[data-scr="fight"] [id$="-order"]')), 'no Order button in a fight');
    await shot(page, 'order-fight-390');
    await page.reload();
    await page.waitForSelector('#t-cont'); await page.click('#t-cont');
    check(await scr(page) === 'fight', 'reload: the fight resumes');
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    fl = await fightLine(page);
    check(JSON.stringify(fl.stage) === JSON.stringify(WANT) && JSON.stringify(fl.strip.slice(0, 4)) === JSON.stringify(WANT), 'reload keeps the order in the fight');
    // the next fight after a reload too
    await page.evaluate(() => { RPGUI.S.fight = null; RPGUI.save(); });
    await page.reload();
    await page.waitForSelector('#t-cont'); await page.click('#t-cont');
    check(JSON.stringify((await S(page)).party) === JSON.stringify(WANT), 'reload: the save keeps the order');
    await page.evaluate((g) => RPGUI.fight(g, { kind: 'place', place: RPGUI.S.map.at }, 'salt'), GROUP);
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    fl = await fightLine(page);
    check(JSON.stringify(fl.stage) === JSON.stringify(WANT), 'a new fight after reload starts Lumo, Kip, Oda, Bex');
    // town and dungeon bars
    await page.evaluate(() => { RPGUI.S.fight = null; RPG.townEnter(RPGUI.D, RPGUI.S, 'c3_saltmarket'); RPGUI.show('dungeon'); });
    check(!!(await page.$('#dg-order')), 'Order in the town bar');
    await page.click('#dg-order');
    check(await scr(page) === 'order', 'town: Order opens the screen');
    await page.click('#po-back');
    check(await scr(page) === 'dungeon', 'town: Back goes to the town');
    await context.close();
    // ---- 320 ----
    {
      const { context, page } = await newPage(320, 568, save);
      await page.click('#mp-order');
      check(await noSide(page) && await small(page) === 0, '320: the Party order screen fits, no text under 12 px');
      await page.click('[data-pick="lumo"]');
      await shot(page, 'order-320');
      await page.click('[data-pick="kip"]');
      check(JSON.stringify(await rows(page)) === JSON.stringify(['lumo', 'oda', 'bex', 'kip']), '320: two taps swap Lumo and Kip');
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++; console.log('FAIL exception', e && e.stack || e);
  } finally {
    await browser.close();
    if (server) server.kill();
    console.log(`e2e-rpg-star-order: ${passes} pass, ${failures} fail`);
    process.exit(failures ? 1 : 0);
  }
})();
