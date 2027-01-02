// Browser test for Pip Star Crew chapter 3 (Salt Sea) and the v1.307.0 ui adds. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-ch3.js [outDir]
// A chapter 2 save (cleared by the bots in node) at the end screen: Continue, the Chapter 3 button, the opening scene,
// the Salt Sea map; a fight tapped in (salt stage); the market stairs scene; Saltmarket (walk a room, a door in);
// the shop gear preview (stat changes, Can't use, Buy + equip); the library boat (Lumo joins: 4 heroes); the Wreck
// (Wade's boss hint, Way Back); the Salt Wyrm (core in the middle, countdown, dive) beaten by taps; the end screen
// with "The Buried Lab is next" and a Chapter 4 button. The Pump Golem with 2 Steam Puffs keeps the Body centred (390 and 320) with the
// puff tip. With motion on: the fight intro locks input and a tap skips it, the encounter flash, the win screen plays
// and a tap finishes it. 320 x 568: town, fight, boss with no sideways scroll and no text under 12 px.
// 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch3-bot.js');
const Sim2 = require('../tools/rpg-star-ch2-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-ch3');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 2 save at the end screen, cleared by the bots.
function ch2State() {
  const r = Sim2.run(4, {});
  const st = r.st;
  st.dgs.mothcave = { boss: true }; st.done = true; st.screen = 'end'; st.pending = null; st.dg = null; st.fight = null;
  return st;
}
// A chapter 3 save in the Wreck's keel, Lv 14 with chapter 3 shop gear (for the boss and the room checks).
function wreckState() {
  const st = ch2State();
  RPG.nextChapter(D, st); RPG.sceneEnd(D, st, 'c3intro'); RPG.sceneEnd(D, st, 'c3_reader'); RPG.sceneEnd(D, st, 'c3_drawing');
  for (const h of st.party) st.heroes[h].lv = 14;
  st.heroes.kip.gear = { weapon: 'c3_harpoon', armor: 'c3_saltmail', charm: 'frostlens' };
  st.heroes.bex.gear = { weapon: 'c3_tidefists', armor: 'c3_saltmail', charm: 'c3_brineboots' };
  st.heroes.lumo.gear = { weapon: 'c3_coralstaff', armor: 'c3_robe', charm: 'c3_pearlcharm' };
  st.items.c3_seagel = 3; st.done = false; st.screen = 'dungeon';
  RPG.rest(D, st);
  st.map.at = 'q19'; st.map.seen.q19 = true;
  RPG.dgEnter(D, st, 'c3_wreck');
  return st;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, save, motion) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
    context.on('request', (r) => requested.add(r.url()));
    if (save) await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem('e2e-set')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-set', '1'); } }, [KEY, save]);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(GAME);
    if (save) { await page.waitForSelector('#t-cont'); await page.click('#t-cont'); }
    return { context, page };
  }
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  let rounds = 0;
  async function reorder(p, want) {
    for (let k = 0; k < 12; k++) {
      const dom = await p.$$eval('.fg-slot[data-slot]', (xs) => xs.map((x) => x.getAttribute('data-slot')));
      const i = dom.findIndex((h, j) => h !== want[j]);
      if (i < 0) return true;
      const j = dom.indexOf(want[i]), sw = `[data-swap="${dom[j - 1]},${dom[j]}"]`;
      if (!(await p.$(sw))) return false;
      await p.click(sw);
    }
    return false;
  }
  async function tapRound(p, opts) {
    await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    const st = await S(p), b = st.fight.b;
    const orders = Bot.pick(D, st, b, opts || {}, rnd);
    const dom = await p.$$eval('.fg-slot[data-slot]', (xs) => xs.map((x) => x.getAttribute('data-slot')));
    await reorder(p, orders.map((o) => o.hero).concat(dom.filter((h) => !orders.some((o) => o.hero === h))));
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
    rounds++;
    await p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
  }
  async function fight(p, opts) {
    let n = 0;
    while (await scr(p) === 'fight' && n++ < 80) await tapRound(p, opts);
    if (await scr(p) === 'loot') { await p.click('#lt-ok'); return 'win'; }
    return 'lose';
  }
  async function walk(p, pid) { await p.click(`[data-place="${pid}"]`); await p.click('#mp-go'); }
  async function tile(p, x, y) {
    const box = await p.$eval('#dg-svg', (s) => { const r = s.getBoundingClientRect(), v = s.viewBox.baseVal; return { x: r.left, y: r.top, w: r.width, h: r.height, W: v.width / 40, H: v.height / 40 }; });
    await p.mouse.click(box.x + (x + 0.5) * box.w / box.W, box.y + (y + 0.5) * box.h / box.H);
  }
  // The boss row: the core's middle against the stage's middle (fraction of the stage width) and its width share.
  const coreBox = (p) => p.evaluate(() => {
    const s = document.querySelector('#fg-stage').getBoundingClientRect(), c = document.querySelector('.fg-foe.core').getBoundingClientRect();
    return { off: Math.abs((c.left + c.width / 2) - (s.left + s.width / 2)) / s.width, share: c.width / s.width, inside: c.left >= s.left - 1 && c.right <= s.right + 1 };
  });

  try {
    const st2 = ch2State(), save2 = RPG.saveText(st2);
    // ---- 390: the hand-off and chapter 3 ----
    const { context, page } = await newPage(390, 844, save2);
    check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('The Salt Sea is next'), 'Continue: the chapter 2 end screen says the Salt Sea is next');
    check(/Chapter 3/.test(await page.textContent('#end-next')), 'a Chapter 3 button on an old chapter 2 save');
    await page.click('#end-next');
    check(await scr(page) === 'story', 'Chapter 3: the opening scene');
    await page.click('#st-skip');
    let st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch3' && st.ch === 3, 'the save moved to the chapter 3 map');
    check((await page.textContent('[data-scr="route"] .rp-title')).includes('Salt Sea'), 'map title: Salt Sea');
    check(st.book.arcrush && st.heroes.bex.lv >= 9, 'the chapter 2 book and levels came along');
    await shot(page, 'ch3-route-390');
    await walk(page, 'q1');
    check(await scr(page) === 'fight' && (await S(page)).fight.bg === 'salt', 'Salt Sea fight (salt stage)');
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
    await shot(page, 'ch3-fight-390');
    check(await fight(page) === 'win', 'the first Salt Sea fight is won');
    await walk(page, 'q3');
    if (await scr(page) === 'story') await page.click('#st-skip');
    await walk(page, 'q4');
    if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
    st = await S(page);
    check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'c3_saltmarket', 'Saltmarket is walkable');
    const people = await page.$$eval('[data-npc]', (xs) => xs.length);
    check(people >= 3, 'Market Deck has people (' + people + ')');
    await shot(page, 'ch3-town-390');
    const at0 = [st.dg.x, st.dg.y];
    await tile(page, at0[0], at0[1] - 2);
    await page.waitForFunction(() => !RPGUI.screens.dungeon.busy());
    st = await S(page);
    check(st.dg.y < at0[1], 'walked up the deck');
    // the shop gear preview
    await page.evaluate(() => { RPGUI.S.gold = 2000; RPGUI.show('place', { kind: 'shop', shop: 'c3_market', back: 'dungeon' }); });
    await page.click('[data-peek="c3_harpoon"]');
    const peek = await page.textContent('#sh-peek');
    check(/Kip/.test(peek) && /ATK \d+ → \d+ \(\+\d+\)/.test(peek) && /Can't use/.test(peek), 'shop preview: Kip ATK a → b (+n), others Can\'t use');
    check(await page.$$eval('#sh-peek .sh-up', (xs) => xs.length) >= 1, 'a stat that goes up is green');
    check(!/common|rare|epic/i.test(await page.textContent('[data-scr="place"]')), 'no rarity words in the shop');
    check(await page.$$eval('[data-scr="place"] .gi', (xs) => xs.length) >= 5, 'gear icons in the shop');
    await shot(page, 'ch3-shop-preview-390');
    const oldW = (await S(page)).heroes.kip.gear.weapon;
    await page.click('[data-buyeq="kip"]');
    st = await S(page);
    check(st.heroes.kip.gear.weapon === 'c3_harpoon' && st.bag.includes(oldW), 'Buy + equip: Kip wears the Harpoon, the old blaster is in the bag');
    await page.click('#pl-map');
    // the library boat: Lumo joins
    await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPGUI.show('route'); });
    await walk(page, 'q5');
    if (await scr(page) === 'story') await page.click('#st-skip');
    st = await S(page);
    check(st.party.join() === 'kip,oda,bex,lumo' && st.heroes.lumo.lv >= 12, 'Lumo joins at Lv 12+');
    await context.close();

    // ---- the Wreck and the Salt Wyrm (390) ----
    {
      const ws = wreckState(), { context, page } = await newPage(390, 844, RPG.saveText(ws));
      check(await scr(page) === 'dungeon', 'the Wreck of the Gull');
      await page.click('[data-npc="wade"]');
      await page.waitForSelector('.tk');
      check(/Wyrm/.test(await page.textContent('.tk')), 'Wade at the door gives the boss hint');
      await page.evaluate(() => { RPGUI.talkEnd(); const S = RPGUI.S; S.dg.room = 2; S.dg.x = 4; S.dg.y = 5; RPGUI.show('dungeon'); });
      check(!!(await page.$('[data-field]')), 'Way Back shows away from the door');
      await page.click('[data-field]');
      st = await S(page);
      check(st.dg.room === 0 && st.dg.x === 4 && st.dg.y === 9, 'Way Back: at the door');
      await page.evaluate(() => { const S = RPGUI.S; S.dg.room = 3; S.dg.x = 4; S.dg.y = 2; RPGUI.screens.dungeon.bossFight ? RPGUI.fight('c3_g_wyrm', { kind: 'boss', after: 'c3_iknew' }, 'wreck') : 0; });
      await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      let cb = await coreBox(page);
      check(cb.off < 0.06 && cb.share > 0.38 && cb.inside, 'Wyrm: the head in the middle, big (' + cb.off.toFixed(2) + ', ' + cb.share.toFixed(2) + ')');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) === 3, 'Wyrm: head, tail and crust');
      await shot(page, 'ch3-wyrm-390');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 2; RPGUI.show('fight'); });
      check(/Tide Wave in 4/.test(await page.textContent('#fg-cd')), 'Tide Wave countdown badge');
      await page.evaluate(() => { const b = RPGUI.S.fight.b; b.round = 1; b.dived = true; b.diveFrom = 1; b.diveTo = 1; RPGUI.show('fight'); });
      check(!!(await page.$('#fg-dive')) && await page.$$eval('.fg-foe.gone', (xs) => xs.length) === 3, 'dive: a notice and no part to pick');
      await page.evaluate(() => { const b = RPGUI.S.fight.b; b.dived = false; b.diveFrom = b.diveTo = 0; RPGUI.show('fight'); });
      let res = await fight(page);
      for (let t = 1; t < 4 && res !== 'win'; t++) {
        await page.evaluate(() => { const S = RPGUI.S; RPG.rest(RPGUI.D, S); S.dg = S.dg || null; RPGUI.fight('c3_g_wyrm', { kind: 'boss', after: 'c3_iknew' }, 'wreck'); });
        res = await fight(page);
      }
      check(res === 'win', 'the Salt Wyrm is beaten (' + rounds + ' rounds tapped so far)');
      if (res === 'win') {
        if (await scr(page) === 'story') await page.click('#st-skip');
        st = await S(page);
        const endTxt = await page.textContent('[data-scr="end"]');
        check(await scr(page) === 'end' && endTxt.includes('Chapter 3 cleared') && endTxt.includes('The Buried Lab is next'), 'end screen: Chapter 3 cleared, the Buried Lab is next');
        check(st.flags.ch3done && st.items.c3_skiffkey > 0 && /Chapter 4/.test(await page.textContent('#end-next')), 'the Skiff Key; a Chapter 4 button');
        await shot(page, 'ch3-end-390');
      }
      await context.close();
    }

    // ---- Pump Golem with 2 Steam Puffs: the Body stays centred (390 and 320) ----
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const g = RPG.newGame(D, 'golem'); g.screen = 'route';
      const { context, page } = await newPage(w, h, RPG.saveText(g));
      await page.evaluate(() => {
        RPGUI.fight('g_golem', { kind: 'boss', after: 'hush' }, 'pumps');
        const b = RPGUI.S.fight.b, body = b.foes.find((f) => f.id === 'golembody');
        body.hp = Math.round(body.max * 0.4);
        b.foes.push(RPG._p.foeOf(RPGUI.D, 'steampuff', ++b.uid), RPG._p.foeOf(RPGUI.D, 'steampuff', ++b.uid));
        RPGUI.show('fight');
      });
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.share > 0.38 && cb.inside, w + ': Golem Body centred and big with 2 puffs (' + cb.off.toFixed(2) + ', ' + cb.share.toFixed(2) + ')');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) === 4 && await noSide(page), w + ': Body, Arm and 2 puffs, no sideways scroll');
      check(/Puffs come back while the Body is under half/.test(await page.textContent('#fg-tip')), w + ': the puff tip');
      if (w === 320) check(await small(page) === 0, '320: Golem, no text under 12 px');
      await shot(page, 'golem-2puffs-' + w);
      await context.close();
    }

    // ---- motion on: fight intro, skip, encounter flash, win screen ----
    {
      const ws = wreckState(), { context, page } = await newPage(390, 844, RPG.saveText(ws), true);
      await page.evaluate(() => RPGUI.fight('c3_g_crab2', { kind: 'place', place: 'q1' }, 'salt'));
      check(await page.getAttribute('[data-scr="fight"]', 'data-ready') === '0', 'intro: input waits');
      await page.click('[data-act="guard"]');
      check(await page.getAttribute('[data-scr="fight"]', 'data-ready') === '1' && !(await S(page)).fight.b.last, 'a tap skips the intro and is not a move');
      await page.evaluate(() => RPGUI.fight('c3_g_crab2', { kind: 'place', place: 'q1' }, 'salt'));
      const t0 = Date.now();
      await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      const ms = Date.now() - t0;
      check(ms > 1200 && ms < 2300, 'intro ends by itself under ~1.8 s (' + ms + ' ms)');
      // a win: the screen plays in, a tap finishes it
      await page.evaluate(() => { const b = RPGUI.S.fight.b; b.foes.forEach((f) => { f.hp = 1; }); });
      await page.evaluate(() => { const S = RPGUI.S; S.heroes.kip.exp = RPG.need(RPGUI.D, S.heroes.kip.lv) - 5; });
      await tapRound(page, { combos: false });
      for (let k = 0; k < 6 && await scr(page) === 'fight'; k++) await tapRound(page, { combos: false });
      check(await scr(page) === 'loot' && await page.getAttribute('[data-scr="loot"]', 'data-done') === '0', 'win screen plays in');
      await page.waitForTimeout(700);
      await shot(page, 'ch3-win-anim-390');
      await page.click('.lt-stage');   // v1.357.0: the strip is the place stage (.lt-art is only the old strip, lootStage off)
      check(await page.getAttribute('[data-scr="loot"]', 'data-done') === '1', 'a tap shows the final win screen');
      check(await page.$$eval('.lt-up.in', (xs) => xs.length) >= 1 && /ATK \+\d/.test(await page.textContent('.lt-up')), 'LEVEL UP with stat gains');
      await page.click('#lt-ok');
      // encounter flash: walk into a walker in the Hull Breach
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgEnter(RPGUI.D, S, 'c3_wreck'); S.dg.x = 1; S.dg.y = 7; S.dg.step = 0; RPGUI.show('dungeon'); });
      await page.click('[data-dir="up"]');
      const flash = !!(await page.$('.dg-meet'));
      await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'fight', null, { timeout: 3000 }).catch(() => {});
      check(flash && await scr(page) === 'fight', 'encounter flash, then the fight');
      await context.close();
    }

    // ---- 320 x 568 ----
    {
      const ws = wreckState(), { context, page } = await newPage(320, 568, RPG.saveText(ws));
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPG.townEnter(RPGUI.D, S, 'c3_saltmarket'); RPGUI.show('dungeon'); });
      check(await noSide(page) && await small(page) === 0, '320: Saltmarket, no sideways scroll, no text under 12 px');
      await shot(page, 'ch3-town-320');
      await page.evaluate(() => { RPGUI.S.gold = 2000; RPGUI.show('place', { kind: 'shop', shop: 'c3_market', back: 'dungeon' }); });
      await page.click('[data-peek="c3_saltmail"]');
      check(await page.$$eval('#sh-peek .sh-h', (xs) => xs.length) === 4 && await noSide(page) && await small(page) === 0, '320: shop preview, a row each hero, fits');
      await shot(page, 'ch3-shop-preview-320');
      await page.evaluate(() => RPGUI.fight('c3_g_gull2', { kind: 'place', place: 'q10' }, 'salt'));
      check(await page.$$eval('.fg-pc', (xs) => xs.length) === 4 && await noSide(page) && await small(page) === 0, '320: fight with 4 heroes fits');
      await shot(page, 'ch3-fight-320');
      await page.evaluate(() => RPGUI.fight('c3_g_wyrm', { kind: 'boss', after: 'c3_iknew' }, 'wreck'));
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.inside && await noSide(page) && await small(page) === 0, '320: Wyrm row fits, head centred');
      await shot(page, 'ch3-wyrm-320');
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
    console.log(`e2e-rpg-star-ch3: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
