// Browser test for Pip Star Crew chapter 2 (Wind Road). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-ch2.js [outDir]
// A chapter 1 save (cleared by the bot in node) carries over: Continue shows "Chapter 1 cleared" and a Chapter 2
// button; the opening scene; the Wind Road map (town and dungeon shown, white circles); a fight tapped in; the wagon
// scene (Bex joins, guest Mara joins: 4 hero cards); Wellspring (walkable, people, a job taken, its own Job Board);
// Mara's fixed gear; the Moth Cave (cave fight background); the Dust Queen (countdown, "Combo ready: Arc Rush" after a
// swap across a fast-foe pin, breaking a Wing stops Sand Spiral), the horn scene (Mara leaves), "Chapter 2 cleared"
// and "The Salt Sea is next" with a Chapter 3 button; a reload keeps chapter 2. At 320 x 568 with 4 heroes: fight, boss, town and map
// have no sideways scroll and no text under 12 px. 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch2-bot.js');
const Sim = require('../tools/rpg-star-ch2-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-ch2');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 1 save at the end screen, cleared by the bot (the same steps as tools/rpg-star-sim.js).
function ch1Save() {
  const st = Sim.playCh1(3);
  st.done = true; st.screen = 'end'; st.pending = null; st.dg = null;
  return RPG.saveText(st);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, save) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await skipCuts(context);   // cut-scenes have their own suite
    context.on('request', (r) => requested.add(r.url()));
    if (save) await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem('e2e-set')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-set', '1'); } }, [KEY, save]);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return { context, page };
  }
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  let rounds = 0;

  // Put the heroes in the wanted strip order with the swap buttons (bubble sort, one swap at a time).
  async function reorder(p, want) {
    for (let k = 0; k < 12; k++) {
      const dom = await p.$$eval('.fg-slot[data-slot]', (xs) => xs.map((x) => x.getAttribute('data-slot')));
      const i = dom.findIndex((h, j) => h !== want[j]);
      if (i < 0) return true;
      const j = dom.indexOf(want[i]);
      const sw = `[data-swap="${dom[j - 1]},${dom[j]}"]`;
      if (!(await p.$(sw))) return false;
      await p.click(sw);
    }
    return false;
  }
  async function tapRound(p, opts) {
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
  async function go(p, x, y, stopAtFight) {
    for (let k = 0; k < 14; k++) {
      await tile(p, x, y);
      await p.waitForFunction(() => !RPGUI.screens.dungeon.busy());
      const s = await scr(p);
      if (s === 'fight' && stopAtFight) return 'fight';
      if (s === 'fight') { await fight(p); continue; }
      if (s !== 'dungeon') return s;
      if (await p.$('.tk')) return 'talk';
      const g = (await S(p)).dg;
      if (!g) return 'route';
      if (Math.abs(g.x - x) + Math.abs(g.y - y) <= 1) return 'ok';
    }
    return 'stuck';
  }

  try {
    const save = ch1Save();
    // ---- 390: the hand-off and chapter 2 ----
    const { context, page } = await newPage(390, 844, save);
    await page.goto(GAME);
    await page.waitForSelector('#t-cont');
    await page.click('#t-cont');
    check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('Chapter 1 cleared'), 'Continue: the chapter 1 end screen');
    await page.click('#end-next');
    check(await scr(page) === 'story' && (await page.textContent('.st-title')).includes('Chapter 2'), 'Chapter 2: the opening scene');
    await page.click('#st-skip');
    let st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch2' && st.ch === 2, 'the save moved to the chapter 2 map');
    check((await page.textContent('[data-scr="route"] .rp-title')).includes('Wind Road'), 'map title: Wind Road');
    const looks = await page.$$eval('[data-place]', (xs) => Object.fromEntries(xs.map((x) => [x.getAttribute('data-place'), x.getAttribute('data-look')])));
    // fog (star-route-boards): the next places are white circles; the town and the dungeon show as silhouettes
    check((looks.q4 === 'town' || !!(await page.$('[data-ghost="q4"]'))) && !looks.q18 && !!(await page.$('[data-ghost="q18"]')) && looks.q1 === 'unknown' && looks.q2 && !looks.q3, 'map: town and dungeon silhouettes in the fog, the next places white circles, the rest hidden');
    check(st.book.freezelock && st.heroes.kip.lv >= 5, 'the chapter 1 book and levels came along');
    check(await noSide(page), '390: map, no sideways scroll');
    await shot(page, 'ch2-route-390');
    await walk(page, 'q1');
    check(await scr(page) === 'fight' && (await S(page)).fight.bg === 'sand', 'Wind Road fight (sand stage)');
    check(await fight(page) === 'win', 'the first Wind Road fight is won');
    await walk(page, 'q3');
    check(await scr(page) === 'story' && (await page.textContent('.st-title')).includes('stuck wagon'), 'the wagon scene');
    await page.click('#st-skip');
    st = await S(page);
    check(st.party.join() === 'kip,oda,bex,mara' && st.heroes.mara.guest && st.heroes.bex.lv >= 6, 'Bex joins, Captain Mara joins as a guest');
    // ---- Wellspring ----
    await walk(page, 'q4');
    if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
    st = await S(page);
    check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'wellspring' && (await page.$$('[data-npc]')).length === 4, 'Wellspring is walkable, 4 people in Caravan Square (with the Skiff post)');
    const W0 = D.towns.wellspring.rooms[0];
    check(await go(page, ...W0.npcs.nell.at) === 'talk' && (await page.textContent('#tk-text')).length > 0, 'walk up to Nell the cook: she talks');
    while (await page.$('#tk-next')) await page.click('#tk-next');
    await page.click('#tk-take');
    check((await S(page)).jobs.water === 'taken', 'job taken: Water for Wellspring');
    await page.click('#tk-bye');
    check(await noSide(page), '390: town, no sideways scroll');
    await shot(page, 'ch2-town-390');
    await go(page, W0.npcs.board.at[0] - 1, W0.npcs.board.at[1]);   // stand beside the board, then tap it
    const gb = await go(page, ...W0.npcs.board.at);
    if (process.env.E2E_VERBOSE) console.log('board go', gb, await page.$eval('#dg-talk', (e) => e.innerText));
    while (await page.$('#tk-next')) await page.click('#tk-next');
    if (await page.$('#tk-jobs')) await page.click('#tk-jobs');
    if (process.env.E2E_VERBOSE) console.log('jobs', await scr(page), await page.$eval('[data-scr="place"]', (e) => e.innerText.slice(0, 400)));
    const rows = await page.$$eval('[data-jobrow]', (xs) => xs.map((x) => x.getAttribute('data-jobrow')).sort());
    check(rows.join() === 'kite,ranch,water', 'the Wellspring Job Board lists only its own 3 jobs (' + rows.join() + ')');
    await page.click('#pl-map');
    // ---- the west gate: Ranch Road (Dov and Pia), and back ----
    const door = async (x, y) => { await tile(page, x, y); await page.waitForFunction(() => !RPGUI.screens.dungeon.busy()); return (await S(page)).dg.room; };
    check(await door(0, 5) === 3 && (await page.textContent('[data-scr="dungeon"] .rp-top')).includes('Ranch Road') && (await page.$$('[data-npc]')).length === 2, 'the west gate: Ranch Road, 2 people');
    check(await page.$eval('#dg-me', (g) => g.getAttribute('data-face')) === 'left', 'walking left: Kip faces left');
    await shot(page, 'ch2-ranch-390');
    check(await door(10, 5) === 0, 'the gate back: Caravan Square');
    // ---- Mara's gear is fixed ----
    await page.click('#dg-gear'); await page.click('[data-ghero="mara"]');
    check((await page.textContent('[data-scr="gear"]')).includes('fixed gear') && await page.$eval('#gr-eq', (b) => b.disabled), 'Gear: Mara is a guest, fixed gear, Equip off');
    await page.click('#gr-back');
    // ---- the Moth Cave and the Dust Queen (levels set to the chapter's no-farm level) ----
    await page.evaluate(() => {
      const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S);
      S.party.forEach((h) => { if (!S.heroes[h].guest) S.heroes[h].lv = 10; });
      S.heroes.kip.gear.weapon = 'arcblaster'; S.heroes.bex.gear.weapon = 'ironfists'; S.items.cookgel = 4;
      RPG.rest(RPGUI.D, S); RPG.dgEnter(RPGUI.D, S, 'mothcave'); S.dg.room = 3; S.dg.x = 4; S.dg.y = 3; RPGUI.save(); RPGUI.show('dungeon');
    });
    check(await go(page, 4, 1, true) === 'story' && (await page.textContent('.st-title')).includes('Dust Queen'), 'the Queen\'s nest: her scene');
    await page.click('#st-skip');
    st = await S(page);
    check(await scr(page) === 'fight' && st.fight.bg === 'cave' && st.book.arcrush, 'Dust Queen fight on the cave stage; Arc Rush is in the book');
    const bgOk = await page.$eval('.fg-bg', (e) => e.innerHTML.includes('#4fe3ec'));
    check(bgOk, 'the fight background is the Moth Cave');
    // round 1: Oda first (a Dust Moth pin comes after the first hero only once moths are out), then Kip Snap + Bex Charge
    const wing = st.fight.b.foes.find((f) => f.id === 'stormwing');
    await page.click('[data-slot="kip"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="snap"]'); await page.click(`[data-foe="${wing.uid}"]`);
    check(await reorder(page, ['kip', 'bex', 'oda', 'mara']), 'swap buttons put Bex next to Kip');
    await page.click('[data-slot="bex"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="charge"]'); await page.click(`[data-foe="${wing.uid}"]`);
    const ban = await page.textContent('#fg-combo');
    check(/Combo ready/.test(ban) && /Arc Rush/.test(ban), 'strip: Combo ready, Arc Rush');
    check(await page.$$eval('.fg-pc', (xs) => xs.length) === 4, '4 hero cards in the fight');
    await shot(page, 'ch2-boss-390');
    await page.click('[data-slot="oda"]'); await page.click('[data-act="guard"]');
    await page.click('[data-slot="mara"]'); await page.click('[data-act="guard"]');
    await page.click('#fg-go');
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
    st = await S(page);
    check(st.fight.b.foes.find((f) => f.id === 'stormwing').down, 'Arc Rush breaks the Storm Wing in one round');
    await page.evaluate(() => { RPGUI.S.fight.b.round = 4; RPGUI.show('fight'); });
    check(!(await page.$('#fg-cd')), 'a Wing is broken: no Sand Spiral countdown');
    let res = await fight(page);
    // lost: back at the camp like a player, rest, try the Queen again (an RPG: no game over)
    for (let t = 1; t < 4 && res !== 'win'; t++) {
      await page.evaluate(() => { const S = RPGUI.S; RPG.rest(RPGUI.D, S); RPGUI.fight('g2_queen', { kind: 'boss', after: 'horn' }, 'cave'); });
      res = await fight(page);
    }
    check(res === 'win', 'the Dust Queen is beaten (' + rounds + ' rounds tapped)');
    if (res === 'win') {
      check(await scr(page) === 'story' && (await page.textContent('.st-title')).includes('horn'), 'the horn scene');
      await page.click('#st-skip');
      st = await S(page);
      const endTxt = await page.textContent('[data-scr="end"]');
      check(await scr(page) === 'end' && endTxt.includes('Chapter 2 cleared') && endTxt.includes('The Salt Sea is next') && !endTxt.includes('More chapters'), 'end screen: Chapter 2 cleared, the Salt Sea is next');
      check(st.party.join() === 'kip,oda,bex' && !st.heroes.mara && st.flags.ch2done, 'Mara drives home; Bex stays');
      check(/Chapter 3/.test(await page.textContent('#end-next')) && !(await page.$('#end-new')), 'a Chapter 3 button');
      await shot(page, 'ch2-end-390');
      await page.reload();
      await page.click('#t-cont');
      check((await S(page)).map.id === 'ch2' && await scr(page) === 'end', 'reload + Continue: still chapter 2');
    }
    await context.close();

    // ---- 320 x 568, 4 heroes ----
    {
      const st2 = JSON.parse(save);
      const s4 = RPG.loadSave(D, save);
      s4.dgs.pumpworks = { boss: true };
      RPG.nextChapter(D, s4); RPG.sceneEnd(D, s4, 'ch2intro'); RPG.sceneEnd(D, s4, 'wagon');
      s4.map.seen.q1 = s4.map.seen.q3 = true; s4.map.at = 'q3'; s4.screen = 'route';
      const { context, page } = await newPage(320, 568, RPG.saveText(s4));
      await page.goto(GAME); await page.click('#t-cont');
      check(await scr(page) === 'route' && await noSide(page), '320: chapter 2 map, no sideways scroll');
      await shot(page, 'ch2-route-320');
      await walk(page, 'q4');
      if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
      check(await scr(page) === 'dungeon' && await noSide(page), '320: Wellspring, no sideways scroll');
      await shot(page, 'ch2-town-320');
      await page.evaluate(() => RPGUI.fight('g2_wisp2scorp', { kind: 'place', place: 'q9' }, 'sand'));
      check(await page.$$eval('.fg-pc', (xs) => xs.length) === 4 && await noSide(page), '320: fight with 4 heroes, no sideways scroll');
      check(await small(page) === 0, '320: fight, no text under 12 px');
      await shot(page, 'ch2-fight-320');
      await page.evaluate(() => RPGUI.fight('g2_queen', { kind: 'boss', after: 'horn' }, 'cave'));
      await page.evaluate(() => { RPGUI.S.fight.b.round = 3; RPGUI.show('fight'); });
      check(/Sand Spiral in 3/.test(await page.textContent('#fg-cd')), '320: boss countdown badge, Sand Spiral in 3');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) >= 3 && await noSide(page), '320: Queen and 2 Wings, no sideways scroll');
      check(await small(page) === 0, '320: boss, no text under 12 px');
      await shot(page, 'ch2-boss-320');
      void st2;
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
    console.log(`e2e-rpg-star-ch2: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
