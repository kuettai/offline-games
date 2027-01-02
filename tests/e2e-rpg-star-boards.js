// Browser test for Pip Star Crew route boards (offline-apps-design/new-ideas/star-route-boards/). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-boards.js [outDir]
// CH4 board A with fog (only the next branch drawn, Lab 0 as a silhouette, a job ring on the Survey stake); a step
// reveals new places (pop + fog holes grow, motion on); board B (descent) with its gate pill; Lab 0 -> Caretaker bay
// swaps boards under a banner; the Skiff from Lab Camp to Wellspring (inn 40 g), a side trip fight won by taps readies
// The Kite, ride home; the Book's Jobs part lists a past job; the Book, Gear and Order bar on the Skiff screen.
// 390 and 320 wide: no sideways scroll, no text under 12 px. 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch4-bot.js');
const Sim3 = require('../tools/rpg-star-ch3-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-boards');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 4 save (from a chapter 3 save cleared by the bots), Lv 16, on the route map at `at` with `seen` visited.
function ch4(at, seen) {
  const st = Sim3.run(4, {}).st;
  st.dgs.c3_wreck = { boss: true }; st.done = true; st.dg = null; st.fight = null; st.pending = null;
  RPG.nextChapter(D, st);
  RPG.sceneEnd(D, st, 'c4_intro');
  for (const h of st.party) st.heroes[h].lv = 16;
  (seen || []).forEach((p) => { st.map.seen[p] = true; });
  st.map.at = at || st.map.at; st.screen = 'route'; st.gold = 500;
  RPG.rest(D, st);
  return st;
}
const A_ALL = ['c4_p0', 'c4_p1', 'c4_p3', 'c4_p5', 'c4_p8', 'c4_p9', 'c4_p10'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, save, motion) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
    context.on('request', (r) => requested.add(r.url()));
    await skipCuts(context);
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
  // full page only for long screens (the Book): a full-page shot grows the viewport, so 60vh board boxes lose their scroll
const shot = (p, n, full) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: !!full });
  const drawn = (p) => p.$$eval('[data-scr="route"] .mp[data-place]:not(.mp-gate)', (xs) => xs.map((x) => x.getAttribute('data-place')).sort());
  const rnd = RPG.rng(7);
  let rounds = 0;
  async function fight(p) {
    let n = 0;
    while (await scr(p) === 'fight' && n++ < 60) {
      await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      const st = await S(p), orders = Bot.pick(D, st, st.fight.b, {}, rnd);
      for (const o of orders) {
        await p.click(`[data-slot="${o.hero}"]`);
        const a = o.act;
        if (a.type === 'tech' || a.type === 'skill') { await p.click(`[data-act="${a.type}"]`); await p.click(`[data-tech="${a.tech}"]`); }
        else if (a.type === 'item') { await p.click('[data-act="item"]'); await p.click(`[data-item="${a.item}"]`); }
        else await p.click(`[data-act="${a.type}"]`);
        if (await p.$('.fg-foe.tgt')) await p.click(`[data-foe="${a.target}"]`);
        else if (await p.$('.fg-pc.tgt')) await p.click(`[data-pc="${a.target}"]`);
      }
      await p.click('#fg-go'); rounds++;
      await p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
    }
    if (await scr(p) === 'loot') { await p.click('#lt-ok'); return 'win'; }
    return 'lose';
  }
  try {
    // ---- board A with fog, a job ring, then a step reveals the next branch (motion on) ----
    for (const w of [390, 320]) {
      const st = ch4('c4_p3', ['c4_p1', 'c4_p3']); st.map.won.c4_p1 = 1; st.jobs.c4_notes = 'taken';
      const { context, page } = await newPage(w, w === 390 ? 844 : 568, RPG.saveText(st), w === 390);
      check(await page.getAttribute('[data-scr="route"] .mp-svg', 'data-board') === 'a', w + ': board A drawn');
      check((await page.textContent('[data-scr="route"] .rp-title')).includes('Lab Road'), w + ': title Lab Road');
      check(JSON.stringify(await drawn(page)) === JSON.stringify(['c4_p0', 'c4_p1', 'c4_p2', 'c4_p3', 'c4_p4', 'c4_p5', 'c4_p6']), w + ': fog: only seen places and the next branch are drawn');
      check(!!(await page.$('.mp-fog')) && !!(await page.$('[data-ghost="c4_p10"]')), w + ': mist and the Lab 0 silhouette');
      check(!!(await page.$('[data-ring="c4_p5"]')), w + ': job ring on the Survey stake (Dad\'s Notebook)');
      check(await page.$$eval('.mp.can', (xs) => xs.length) >= 4 && !!(await page.$('#mp-book')), w + ': next places ringed; Book on the bar');
      check(await noSide(page) && await small(page) === 0, w + ': board A fits, no text under 12 px');
      await shot(page, 'boardA-fog-' + w);
      if (w === 390) {
        await page.click('[data-place="c4_p6"]'); await page.click('#mp-go');   // the Scrap cart (a trader): back to the map
        await page.evaluate(() => RPGUI.show('route'));
        const now = await drawn(page);
        check(now.includes('c4_p8') && !now.includes('c4_p9'), '390: a step to the Scrap cart reveals the Dig cache, not the lab door');
        check(!!(await page.$('.mp[data-place="c4_p8"].mp-pop')), '390: the new place pops in (motion on)');
        const r0 = +(await page.getAttribute('[data-hole="c4_p8"]', 'r'));
        await page.waitForTimeout(900);
        const r1 = +(await page.getAttribute('[data-hole="c4_p8"]', 'r'));
        check(r0 < r1 && r1 >= 50, '390: its fog hole grows (' + r0 + ' -> ' + r1 + ')');
        await shot(page, 'boardA-reveal-390');
      }
      await context.close();
    }
    // ---- board B (descent) and the gate ----
    for (const w of [390, 320]) {
      const st = ch4('c4_p15', A_ALL.concat(['c4_p11', 'c4_p13', 'c4_p15'])); st.jobs.c4_quiet = 'taken';
      ['c4_door', 'c4_boot', 'c4_pod'].forEach((s) => RPG.sceneEnd(D, st, s));
      const { context, page } = await newPage(w, w === 390 ? 844 : 568, RPG.saveText(st));
      check(await page.getAttribute('[data-scr="route"] .mp-svg', 'data-board') === 'b' && (await page.textContent('[data-scr="route"] .rp-sub')).includes('Board 2 of 2'), w + ': board B (Under Lab) drawn');
      check(!!(await page.$('.mp-gate[data-place="c4_p10"]')) && !!(await page.$('[data-ghost="c4_p24"]')), w + ': gate pill up to Lab Road; Lab 1 silhouette');
      check(await noSide(page) && await small(page) === 0, w + ': board B fits');
      await shot(page, 'boardB-' + w);
      await context.close();
    }
    {
      const st = ch4('c4_p10', A_ALL); ['c4_door', 'c4_boot'].forEach((s) => RPG.sceneEnd(D, st, s));
      st.dgs.c4_lab0 = { boss: true, sw: {}, wall: {} };
      const { context, page } = await newPage(390, 844, RPG.saveText(st), true);
      check(!!(await page.$('.mp-gate.can[data-place="c4_p11"]')), 'board A: the gate pill down to Under Lab can be picked');
      await page.click('[data-place="c4_p11"]'); await page.click('#mp-go');
      await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'route');
      check(await page.getAttribute('[data-scr="route"] .mp-svg', 'data-board') === 'b', 'walk the gate: board B');
      check(!!(await page.$('.mp-banner')) && await page.evaluate(() => document.getElementById('mp-box').classList.contains('mp-in-down')), 'board B slides in under a banner');
      await shot(page, 'board-swap-390');
      await page.waitForTimeout(2600);
      await page.click('[data-place="c4_p10"]'); await page.click('#mp-go');
      check((await S(page)).map.at === 'c4_p10', 'and back up the gate to Lab 0');
      await context.close();
    }
    // ---- the Skiff: Lab Camp -> Wellspring, a side trip, the Book's Jobs, home ----
    for (const w of [390, 320]) {
      const st = ch4('c4_p3', ['c4_p1', 'c4_p3']);
      st.jobs.kite = 'taken'; delete st.past.ch2.won.q7;
      st.jobs.water = 'taken'; st.flags.waterjug = true;
      RPG.townEnter(D, st, 'c4_labcamp'); st.screen = 'dungeon';
      const { context, page } = await newPage(w, w === 390 ? 844 : 568, RPG.saveText(st));
      await page.evaluate(() => RPGUI.show('book', 'dungeon'));
      const bk = await page.textContent('[data-scr="book"]');
      check(bk.indexOf('Jobs') >= 0 && bk.indexOf('Jobs') < bk.indexOf('Techs') && /Wellspring \(Ch 2\)/.test(bk) && /Ride the Skiff there/.test(bk), w + ': Book: Jobs first, a past job with its town and chapter');
      check(await noSide(page) && await small(page) === 0, w + ': Book fits');
      await shot(page, 'book-jobs-' + w, true);
      await page.click('#bk-back');
      await page.click('[data-npc="skiff"]'); await page.waitForSelector('.tk');
      for (let k = 0; k < 4 && await page.$('#tk-next'); k++) await page.click('#tk-next');
      await page.click('#tk-travel');
      check(await scr(page) === 'travel' && await page.$$eval('[data-town]', (xs) => xs.map((x) => x.getAttribute('data-town')).sort().join()) === 'c3_saltmarket,ember,wellspring', w + ': Skiff: talk to the post, three past towns');
      check(!!(await page.$('#tv-book')) && !!(await page.$('#tv-gear')) && /40 gold/.test(await page.textContent('[data-scr="travel"]')), w + ': Skiff: Book and Gear on the bar; inn price 40 gold');
      await page.click('[data-town="wellspring"]');
      check(await noSide(page) && await small(page) === 0, w + ': Skiff fits');
      await shot(page, 'skiff-' + w);
      if (w === 320) { await context.close(); continue; }
      await page.click('#tv-go');
      await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'dungeon');
      let s2 = await S(page);
      check(s2.visit && s2.visit.town === 'wellspring' && s2.dg.id === 'wellspring' && s2.map.id === 'ch4', 'landed in Wellspring; the ch4 map kept');
      check(await page.evaluate(() => RPG.innCost(RPGUI.D, RPGUI.S, 'wellspring')) === 40, 'Wellspring inn: 40 gold on a visit');
      await page.evaluate(() => RPGUI.show('place', { kind: 'jobs', back: 'dungeon' }));
      check(!!(await page.$('[data-trip="kite"]')) && !!(await page.$('[data-turn="water"]')), 'Job Board: The Kite has a side trip; Water can be turned in');
      await page.click('[data-trip="kite"]');
      check(await scr(page) === 'fight', 'side trip: the kite fight');
      check(await fight(page) === 'win', 'side trip fight won by taps');
      s2 = await S(page);
      check(s2.past.ch2.won.q7 >= 1 && await scr(page) === 'dungeon' && s2.dg.id === 'wellspring', 'back in Wellspring; the old board remembers the win');
      check(await page.evaluate(() => RPG.jobState(RPGUI.D, RPGUI.S, 'kite')) === 'ready', 'The Kite is ready to turn in');
      await page.evaluate(() => RPGUI.show('travel'));
      await page.click('[data-town="c4_labcamp"]'); await page.click('#tv-go');
      await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'dungeon');
      s2 = await S(page);
      check(!s2.visit && s2.dg.id === 'c4_labcamp', 'rode home to Lab Camp');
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
    console.log(`e2e-rpg-star-boards: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
