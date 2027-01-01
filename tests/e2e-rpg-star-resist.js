// Browser test for Pip Star Crew element resist gear (v1.340.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-resist.js [outDir]
// A chapter 3 save on the Salt Sea map, the crew in Kelp Wrap (Frost hits -50%) and an Eel Skin Charm in the bag. At
// 390 x 844 and 320 x 568: the Gear page shows the armor's "Frost hits -50%" and a Resist row, a tapped bag charm says
// "Snap hits -50%"; the Scan card (Skills tab) says it shows attack elements; a fight with Spray Jellies (Cold Sting, Spray: Frost) shows a "Frost -50%" tag on the hurt hero and
// the log says "Frost cut by gear". No sideways scroll, no text under 12 px, 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch3-bot.js');
const Sim2 = require('../tools/rpg-star-ch2-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-resist');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 3 save on the route map, Lv 14, every hero in Kelp Wrap, an Eel Skin Charm in the bag.
function ch3State() {
  const st = Sim2.run(4, {}).st;
  st.dgs.mothcave = { boss: true }; st.pending = null; st.dg = null; st.fight = null;
  RPG.nextChapter(D, st); RPG.sceneEnd(D, st, 'c3intro'); RPG.sceneEnd(D, st, 'c3_reader'); RPG.sceneEnd(D, st, 'c3_drawing');
  for (const h of st.party) { st.heroes[h].lv = 14; if (!RPG.isGuest(st, h)) st.heroes[h].gear.armor = 'c3_kelpwrap'; }
  st.heroes.kip.gear.weapon = 'c3_harpoon'; st.heroes.bex.gear.weapon = 'c3_tidefists';
  st.bag = st.bag.filter((id) => id !== 'c3_eelcharm').slice(0, 20).concat(['c3_eelcharm']);
  RPG.teach(D, st, 'kip', 'scan');   // Rook-7's Scan, taught to Kip so its card shows in chapter 3
  st.done = false; st.screen = 'route';
  RPG.rest(D, st);
  return st;
}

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
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  // One round by the bot; guard: every hero Guards (round 1, so the Jellies get their Cold Sting in).
  async function tapRound(p, guard) {
    await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    const st = await S(p), b = st.fight.b;
    const orders = guard ? RPG.liveHeroes(st).map((h) => ({ hero: h, act: { type: 'guard' } })) : Bot.pick(D, st, b, { combos: false }, rnd);
    for (const o of orders) {
      await p.click(`[data-slot="${o.hero}"]`);
      const a = o.act;
      if (a.type === 'tech' || a.type === 'skill') { await p.click(`[data-act="${a.type}"]`); await p.click(`[data-tech="${a.tech}"]`); }
      else if (a.type === 'item') { await p.click('[data-act="item"]'); await p.click(`[data-item="${a.item}"]`); }
      else await p.click(`[data-act="${a.type}"]`);
      if (await p.$('.fg-foe.tgt')) await p.click(`[data-foe="${a.target}"]`);
      else if (await p.$('.fg-pc.tgt')) await p.click(`[data-pc="${a.target}"]`);
    }
    await p.click('#fg-go');
    if (shotName && !tagShot) {   // the tag is on screen for under a second: catch it as it shows
      const seen = await p.waitForSelector('.fx-pop.resist', { timeout: 3000 }).then(() => true, () => false);
      if (seen) { tagShot = true; await shot(p, shotName); }
    }
    await p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
  }
  let shotName = null, tagShot = false;

  try {
    const save = RPG.saveText(ch3State());
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const tag = w + 'x' + h;
      const { context, page } = await newPage(w, h, save);
      check(await scr(page) === 'route', tag + ': Continue opens the Salt Sea map');
      // the Gear page
      await page.click('#mp-gear');
      await page.waitForSelector('[data-scr="gear"] .gr-slots');
      const slots = await page.textContent('[data-scr="gear"] .gr-slots');
      check(/Kelp Wrap/.test(slots) && /Frost hits -50%/.test(slots), tag + ': the worn Kelp Wrap says Frost hits -50%');
      const row = await page.$eval('[data-scr="gear"] .gr-res', (e) => e.textContent).catch(() => '');
      check(/Resist/.test(row) && /Frost -50%/.test(row), tag + ': a Resist row on the stats card: ' + row);
      const bi = (await S(page)).bag.lastIndexOf('c3_eelcharm');
      await page.click(`[data-bag="${bi}"]`);
      const cmp = await page.textContent('[data-scr="gear"] .gr-cmp');
      check(/Eel Skin Charm/.test(cmp) && /Snap hits -50%/.test(cmp), tag + ': a tapped bag charm says Snap hits -50%');
      await page.click('#gr-eq');   // wear it: two resists in the row, each value on one line
      const vals = await page.$$eval('[data-scr="gear"] .gr-res i', (xs) => xs.map((x) => [x.textContent, x.getClientRects().length]));
      check(vals.length === 2 && vals.every((v) => v[1] === 1) && vals.some((v) => v[0] === 'Snap -50%'), tag + ': Resist row, each value on one line: ' + JSON.stringify(vals));
      await page.click(`[data-bag="${(await S(page)).bag.length - 1}"]`);
      check(await noSide(page), tag + ': gear, no sideways scroll');
      check(await small(page) === 0, tag + ': gear, no text under 12 px');
      await shot(page, 'gear-' + tag);
      // the Scan card (Skills tab): its Effect line names attack elements
      await page.click('[data-gtab="skills"]');
      await page.click('[data-info="scan"]');
      const card = await page.textContent('#gr-card');
      check(/Effect/.test(card) && /the elements it attacks with/.test(card), tag + ': Scan card says it shows attack elements: ' + card.replace(/\s+/g, ' ').slice(0, 160));
      check(await noSide(page), tag + ': Scan card, no sideways scroll');
      check(await small(page) === 0, tag + ': Scan card, no text under 12 px');
      await shot(page, 'scan-card-' + tag);
      await page.click('#gr-back');
      // a fight with Frost moves: the tag and the log line
      await page.evaluate(() => {
        window.__tags = [];
        new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('resist')) window.__tags.push(n.textContent); }))).observe(document.body, { childList: true, subtree: true });
        RPGUI.fight('c3_g_jellyeel', { kind: 'place', place: RPGUI.S.map.at }, 'salt');
      });
      let log = [], n = 0, shotDone = false;
      shotName = 'fight-tag-' + tag; tagShot = false;
      while (await scr(page) === 'fight' && n++ < 30) {
        await tapRound(page, n === 1);
        const L = await page.evaluate(() => (RPGUI.S.fight && RPGUI.S.fight.log) || []);
        log = log.concat(L.filter((x) => !log.includes(x)));
        if (!shotDone && (await page.evaluate(() => window.__tags.length)) && await scr(page) === 'fight') {
          shotDone = true;
          check(await noSide(page), tag + ': fight, no sideways scroll');
          check(await small(page) === 0, tag + ': fight, no text under 12 px');
        }
      }
      check(tagShot, tag + ': the tag is on screen (shot fight-tag-' + tag + '.png)');
      const tags = await page.evaluate(() => window.__tags);
      check(tags.includes('Frost -50%'), tag + ': a Frost -50% tag when the gear cut a Frost hit (' + tags.join(', ') + ')');
      check(log.some((x) => /Frost cut by gear\./.test(x)), tag + ': the log says Frost cut by gear');
      check(await scr(page) === 'loot', tag + ': the crew wins the fight');
      await context.close();
    }
  } catch (e) {
    failures++; console.log('FAIL exception: ' + (e && e.stack || e));
  }
  const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:'));
  check(outside.length === 0, '0 outside requests (' + outside.join(' ') + ')');
  check(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close(); if (server) server.kill();
  console.log(`e2e-rpg-star-resist: ${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})();
