// Browser test for Pip Star Crew (games/pipstarcrew, the RPG try-out, chapter 1). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star.js [outDir]
// At 390 x 844 (reduced motion): start, the intro scene, white circles that turn over, fights played by tapping
// (moves from the human-like bot of tools/rpg-star-bot.js), a won fight to replay, trader buy, gear equip with the
// stat change, walking back on the map, the quiet spot, the dungeon (tap-to-walk, pad, chests 3/3, switch gate,
// cracked wall, refill pad, camp), the boss (countdown badge, "Combo ready: Freeze Lock", frozen part), the end
// screen, save + Continue after a reload. With motion: typed bubbles, tap finishes the line, Skip. At 320 x 568:
// no sideways scroll on map, fight, boss and dungeon. 320 x 568 and 390 x 664 with 4 heroes (tests/e2e-rpg-fit.js): GO and
// every move button on screen. The menu card (Try-out), offline play, 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const { fightFit } = require('./e2e-rpg-fit');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const D_TECH_KIND = Object.fromEntries(Object.entries(D.techs).map(([k, v]) => [k, v.kind]));
const Bot = require('../tools/rpg-star-bot.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: false }, opts || {}));
    await skipCuts(context);   // cut-scenes have their own suite
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return { context, page };
  }
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true });
  const rnd = RPG.rng(+(process.env.E2E_SEED || 99));
  let rounds = 0;

  // Pick one round's moves with the bot (in node, on a copy of the page's state) and tap them in.
  async function tapRound(p, opts) {
    const st = await S(p), b = st.fight.b;
    const orders = Bot.pick(D, st, b, opts || {}, rnd);
    const dom = await p.$$eval('.fg-slot[data-slot]', (xs) => xs.map((x) => x.getAttribute('data-slot')));
    const want = orders.map((o) => o.hero).concat(dom.filter((h) => !orders.some((o) => o.hero === h)));
    if (want.join() !== dom.join() && await p.$('[data-swap]')) await p.click('[data-swap]');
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
    const s = await scr(p);
    if (s === 'loot') { await p.click('#lt-ok'); return 'win'; }
    return 'lose';
  }
  // After a step: play whatever opened (scene, fight, loot, place panel) until the given screen shows.
  async function settle(p, until) {
    for (let i = 0; i < 20; i++) {
      const s = await scr(p);
      if (s === until) return true;
      if (s === 'story') await p.click('#st-skip');
      else if (s === 'fight') await fight(p);
      else if (s === 'loot') await p.click('#lt-ok');
      else if (s === 'place') await p.click('#pl-map');
      else return false;
    }
    return false;
  }
  async function walk(p, pid) {
    await p.click(`[data-place="${pid}"]`);
    await p.click('#mp-go');
  }
  async function tile(p, x, y) {
    const box = await p.$eval('#dg-svg', (s) => { const r = s.getBoundingClientRect(), v = s.viewBox.baseVal; return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height, W: v.width / 40, H: v.height / 40 }; });
    await p.mouse.click(box.x + (x + 0.5) * box.w / box.W, box.y - (await p.evaluate(() => window.scrollY)) + (y + 0.5) * box.h / box.H);
  }
  // Walk to a tile (fights on the way are played); for a solid thing, walk next to it and press A.
  async function go(p, x, y, room, boss) {
    for (let k = 0; k < 14; k++) {
      await tile(p, x, y);
      await p.waitForFunction(() => !RPGUI.screens.dungeon.busy());
      const s = await scr(p);
      if (s === 'fight' && boss) return 'fight';
      if (s === 'fight') { await fight(p); if (await scr(p) === 'loot') await p.click('#lt-ok'); continue; }
      if (s === 'loot') return 'loot';
      if (s !== 'dungeon') return s;
      const g = (await S(p)).dg;
      if (!g) return 'route';
      if (room != null && g.room !== room) return 'door';
      if (Math.abs(g.x - x) + Math.abs(g.y - y) <= 1) return 'ok';
    }
    return 'stuck';
  }

  try {
    // ---- 390, reduced motion: the whole chapter ----
    const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce', serviceWorkers: 'block' });
    const hurtSeen = { calm: 0, still: 0 };
    await page.exposeFunction('e2eHurt', (k) => { hurtSeen[k]++; });
    await page.addInitScript(() => {
      new MutationObserver((ms) => ms.forEach((m) => { const c = m.target.classList; if (!m.oldValue || !c) return; if (c.contains('hurt') && !/\bhurt\b/.test(m.oldValue)) window.e2eHurt('calm'); if (c.contains('hit-still') && !/hit-still/.test(m.oldValue)) window.e2eHurt('still'); }))
        .observe(document, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    });
    await page.goto(GAME);
    await page.waitForSelector('#t-new');
    check(await page.textContent('#t-new') === 'Start' && !(await page.$('#t-cont')), 'title: Start, no Continue without a save');
    check((await page.textContent('.rp-titlebox')).includes('Try-out'), 'title: marked Try-out');
    await shot(page, 'title-390');
    await page.click('#t-new');
    // a fixed save seed (the fight dice) so the run is the same every time; the bot's picks are seeded too
    await page.evaluate((s) => { RPGUI.S.seed = s; RPGUI.save(); }, process.env.E2E_SEED_GAME || 'e2e-1');
    check(await scr(page) === 'story', 'start plays the intro scene');
    check(await page.textContent('#st-bubbles .now .st-text') === D.scenes.intro.lines[0].text, 'reduced motion: the bubble shows its whole line at once');
    await page.click('#st-stage');
    check((await page.getAttribute('#st-stage', 'data-line')) === '1', 'tap: the next bubble');
    check((await page.$$('#st-bubbles .st-bub')).length === 2 && !!(await page.$('#st-bubbles .old')), 'the bubble before stays, dimmed');
    await page.click('#st-skip');
    check(await scr(page) === 'route', 'Skip ends the scene: route map');
    const looks = await page.$$eval('[data-place]', (xs) => Object.fromEntries(xs.map((x) => [x.getAttribute('data-place'), x.getAttribute('data-look')])));
    // fog (star-route-boards): only the next branch is drawn; the dungeon is a silhouette in the mist
    check(looks.p0 === 'town' && !looks.p14 && !!(await page.$('[data-ghost="p14"]')) && looks.p1 === 'unknown' && !looks.p2, 'map: town shown, the next place a white circle, the rest in fog, the dungeon a silhouette');
    check(await noSide(page), '390: no sideways scroll on the map');
    await shot(page, 'route-390');
    // ---- the walkable town: people teach, give jobs, a riddle job, shop, rest ----
    await page.click('#mp-open');
    check(await scr(page) === 'dungeon' && (await S(page)).dg.town && (await page.$$('[data-npc]')).length === 4, 'town: Ember Dome is walkable, 4 people in the Market Ring');
    check(await page.$eval('#dg-me', (g) => g.getAttribute('data-face')) === 'down', 'the lead hero faces you (front view) on the way in');
    const talkTo = async (x, y) => { await go(page, x, y); return !!(await page.$('.tk')); };
    const E0 = D.towns.ember.rooms[0].npcs, E3 = D.towns.ember.rooms[3].npcs;
    check(await talkTo(...E0.bo.at) && (await page.textContent('#tk-text')) === D.towns.ember.rooms[0].npcs.bo.lines[0], 'walk up to Coach Bo: the talk panel, his first line');
    await page.click('#tk-next');
    check((await page.textContent('#tk-text')) === D.towns.ember.rooms[0].npcs.bo.lines[1], 'Next: his next line (fight basics)');
    await shot(page, 'town-390');
    check(await noSide(page), '390: town, no sideways scroll');
    await page.click('#tk-bye');
    check(!(await page.$('.tk')), 'Bye closes the talk');
    await talkTo(...E0.fenn.at);
    while (await page.$('#tk-next')) await page.click('#tk-next');
    await page.click('#tk-take');
    check((await S(page)).jobs.riddle === 'taken' && !!(await page.$('.tk-q')), 'Old Fenn: take the riddle job, question 1');
    await page.click('[data-ans="0"]');
    check((await page.textContent('#tk-text')) === D.jobs.riddle.wrong && !(await S(page)).jobs.riddle.done, 'a wrong answer: "ask around town", nothing lost');
    await page.click('#tk-bye');
    await talkTo(...E0.fenn.at);
    await page.click('#tk-ask');
    for (const k of [1, 1, 2]) await page.click(`[data-ans="${k}"]`);
    check(await scr(page) === 'loot' && (await page.textContent('[data-scr="loot"]')).includes('Wind Charm'), 'three right answers: the job pays (Wind Charm)');
    await page.click('#lt-ok');
    check(await scr(page) === 'dungeon' && (await S(page)).jobs.riddle === 'done', 'back in town, the riddle job done');
    const take = async (x, y) => { await talkTo(x, y); while (await page.$('#tk-next')) await page.click('#tk-next'); await page.click('#tk-take'); await page.click('#tk-bye'); };
    await take(...E0.pell.at);
    // the east gate: the Pipe Yard (Tam, Moll, Ivy)
    check(await go(page, 10, 4, 0) === 'door' && (await S(page)).dg.room === 3 && (await page.textContent('[data-scr="dungeon"] .rp-top')).includes('Pipe Yard'), 'the east gate: the Pipe Yard');
    check(await page.$eval('#dg-me', (g) => g.getAttribute('data-face')) === 'right', 'walking right: the side view, facing right');
    await take(...E3.tam.at);
    check((await S(page)).jobs.tamcrate === 'taken' && (await S(page)).jobs.lostgoggles === 'taken', "Tam's Crate and Lost Goggles taken by talking");
    await shot(page, 'town-pipeyard-390');
    check(await go(page, 0, 4, 3) === 'door' && (await S(page)).dg.room === 0, 'the gate back: the Market Ring');
    check(await page.$eval('#dg-me', (g) => g.getAttribute('data-face')) === 'left', 'walking left: the side view, facing left');
    // a house door: Tess's Gear Shop
    check(await go(page, 3, 2, 0) === 'door' && (await S(page)).dg.room === 1, "the shop door: inside Tess's Gear Shop");
    check(await page.$eval('#dg-me', (g) => g.getAttribute('data-face')) === 'up', 'walking up: the back view');
    await shot(page, 'town-shop-390');
    await talkTo(...D.towns.ember.rooms[1].npcs.tess.at); while (await page.$('#tk-next')) await page.click('#tk-next');
    await page.click('#tk-shop');
    check(await scr(page) === 'place' && !!(await page.$('[data-buy]')), 'Tess: her shop');
    await page.click('#pl-map');
    check(await scr(page) === 'dungeon' && (await S(page)).dg.room === 1, 'shop Back: the shop room again');
    check(await go(page, 4, 5, 1) === 'door' && (await S(page)).dg.room === 0, 'out of the shop door: the Market Ring');
    check(await go(page, 5, 9) === 'route', 'the green exit: back to the route map');
    // fog (star-route-boards): Loose sand and Windmill shade are still in the mist, so no pins yet; the Book's Jobs says so
    const fogJobs = await page.evaluate(() => RPG.jobList(RPGUI.D, RPGUI.S).list.filter((x) => x.where === 'fog').length);
    check((await page.$$('.mp-jobpin')).length === 0 && fogJobs === 2, 'map: the two job spots are in fog, no pins yet; the Book lists them as not found');
    await walk(page, 'p1');
    check(await scr(page) === 'story' && (await page.textContent('.st-title')).includes('goggles'), 'the dry well: the goggles scene');
    await page.click('#st-skip');
    await walk(page, 'p2');
    check(await scr(page) === 'fight', 'a white circle turns into a fight');
    await shot(page, 'fight-390');
    await tapRound(page);
    if (await scr(page) === 'fight') {
      const lines = await page.$$eval('#fg-log li', (xs) => xs.map((x) => x.textContent));
      check(lines.length === 3 && lines.some((l) => / uses .+ on (Kip|Oda): (\d+ damage|.+dodges)/.test(l)), 'battle log stays: 3 lines, says what the foe did (' + lines.join(' | ') + ')');
      await page.click('#fg-log');
      const all = await page.$$eval('#fg-log li', (xs) => xs.length);
      check(await page.$('#fg-log.open') && all >= 3, 'tap the log: the whole fight (' + all + ' lines)');
      check((await page.$$('.fg-pc .rp-bar.hp[class*="b-"]')).length === 2 && (await page.$$('.fg-hp .rp-bar[class*="b-"]')).length >= 1, 'HP bars carry a colour band');
      check(hurtSeen.calm === 0, 'reduced motion: nothing shakes');
    }
    check(await fight(page) === 'win', 'first fight won by taps');
    check(hurtSeen.still > 0 && hurtSeen.calm === 0, 'reduced motion: a still flash on hits, no shake (' + hurtSeen.still + ' flashes)');
    check(await page.getAttribute('[data-place="p2"]', 'data-look') === 'replay' && await page.getAttribute('[data-place="p1"]', 'data-look') === 'scene', 'visited places keep their icon; a won fight shows replay');
    // save + reload + Continue
    const before = await S(page);
    await page.reload();
    await page.waitForSelector('#t-cont');
    await page.click('#t-cont');
    const after = await S(page);
    check(await scr(page) === 'route' && after.map.at === 'p2' && after.gold === before.gold && after.heroes.kip.exp === before.heroes.kip.exp, 'reload: Continue puts the crew back where they were');
    // farm: fight p2 again from the place panel
    await page.click('#mp-open');
    check(await scr(page) === 'place' && !!(await page.$('#pl-again')), 'a won fight offers Fight again');
    const exp0 = (await S(page)).heroes.oda.exp;
    await page.click('#pl-again');
    await fight(page);
    const st2 = await S(page);
    check(st2.map.won.p2 === 2 && (st2.heroes.oda.exp !== exp0 || st2.heroes.oda.lv > before.heroes.oda.lv), 'replay pays EXP again (x2 won)');
    // trader: buy, then equip with the stat change shown
    await walk(page, 'p5');
    check(await scr(page) === 'place', 'trader panel');
    const g0 = (await S(page)).gold;
    if (g0 >= 50) {
      await page.click('[data-buy="dunecoat"]');
      check((await S(page)).gold === g0 - 50 && (await S(page)).bag.includes('dunecoat'), 'buy: gold spent, gear in the bag');
      await page.click('#pl-gear');
      await page.click('[data-ghero="oda"]');
      const i = (await S(page)).bag.indexOf('dunecoat');
      await page.click(`[data-bag="${i}"]`);
      check(!!(await page.$('.gr-st em.up')), 'gear: the stat change shows in green');
      check(!(await page.$('[data-info]')), 'gear: the Gear tab shows gear only, no moves');
      await page.click('[data-gtab="techs"]');
      const techs = await page.$$eval('[data-info]', (xs) => xs.map((x) => x.getAttribute('data-info')));
      check(techs.includes('mend') && !techs.includes('hit') && techs.every((t) => D_TECH_KIND[t] === 'tech'), 'gear: the Techs tab lists only techs');
      await page.click('[data-info="mend"]');
      const card = await page.textContent('#gr-card');
      check(/Mend/.test(card) && /3 EN/.test(card) && /one hero/.test(card) && /never misses/.test(card), 'gear: tap a move for its card (cost, target, never misses)');
      await shot(page, 'gear-techs-390');
      await page.click('[data-gtab="skills"]');
      const skills = await page.$$eval('[data-info]', (xs) => xs.map((x) => x.getAttribute('data-info')));
      check(skills[0] === 'hit' && skills[1] === 'guard' && !skills.includes('mend'), 'gear: the Skills tab lists Hit, Guard and the skills, no techs');
      await page.click('[data-info="hit"]');
      check(/can crit/.test(await page.textContent('#gr-card')), 'gear: the Hit card');
      await page.click('[data-gtab="gear"]');
      check(!!(await page.$('.gr-it.sel')), 'gear: the picked bag item stays picked across tabs');
      await shot(page, 'gear-390');
      await page.click('#gr-eq');
      check((await S(page)).heroes.oda.gear.armor === 'dunecoat', 'equip: Oda wears the Dune Coat');
      await page.click('#gr-back');
    } else check(true, 'trader (no gold to buy)');
    await settle(page, 'place'); await page.click('#pl-map');
    await walk(page, 'p7'); await settle(page, 'route');
    // ---- an event with a fixed choice: Loose sand ----
    await walk(page, 'p9');
    check(await scr(page) === 'story' && (await page.textContent('.st-title')) === 'Loose sand', 'Loose sand: an event scene');
    await page.click('#st-skip');
    check((await page.$$('#st-choice [data-choice]')).length === 2, 'the event ends with a fixed choice');
    await shot(page, 'event-390');
    const hp0 = (await S(page)).heroes.kip.hp;
    await page.click('[data-choice="0"]');
    const sv = await S(page);
    check(await scr(page) === 'loot' && sv.items.tamcrate === 1 && sv.heroes.kip.hp < hp0, 'Dig it out: -10% HP, Tam\'s Crate + gold');
    await page.click('#lt-ok');
    await page.click('[data-place="p9"]');
    check(await scr(page) === 'route' && (await S(page)).seen.dunes, 'the event plays once');
    await walk(page, 'p7'); await settle(page, 'route');
    await walk(page, 'p8'); await settle(page, 'route');
    await walk(page, 'p10'); await settle(page, 'route');
    await walk(page, 'p8');
    check((await S(page)).map.at === 'p8', 'walk back along a path to a place you have seen');
    await settle(page, 'route');
    await walk(page, 'p12');
    check(await scr(page) === 'story', 'Windmill shade: an event scene');
    await page.click('#st-skip');
    check(await scr(page) === 'route' && (await S(page)).items.goggles === 1, 'the shade event gives the Lost Goggles (a job step)');
    await walk(page, 'p13'); await settle(page, 'route');
    await walk(page, 'p14');
    check(await scr(page) === 'dungeon', 'the Old Pump Works: explore view');
    await shot(page, 'dungeon-390');
    // room 0: chest, then the door
    check(['ok', 'loot'].includes(await go(page, 1, 8)), 'walk to the chest');
    if (await scr(page) === 'loot') await page.click('#lt-ok');
    const c1 = await S(page);
    check(c1.opened['pumpworks:c1'] && (await page.textContent('[data-scr="dungeon"] .rp-pill')).includes('1/6'), 'chest opened: Chest 1/6');
    await page.click('[data-dir="up"]');
    check((await S(page)).dg.y === 7 || (await scr(page)) !== 'dungeon', 'the pad walks one tile');
    if (await scr(page) === 'fight') { await fight(page); }
    // meet the crab pair on row 1 too (a player who sneaks past is a level short at the boss)
    await go(page, 4, 2, 0);
    for (let i = 0; i < 24 && !(await S(page)).dg.gone.f2 && await scr(page) === 'dungeon'; i++) {
      await page.click(i % 2 ? '[data-dir="up"]' : '[data-dir="down"]');
      if (await scr(page) === 'fight') { await fight(page); }
    }
    check((await S(page)).dg.gone.f2, 'a walking foe that sees the party starts a fight');
    const gd = await go(page, 4, 0, 0);
    check(gd === 'door', 'door to the Valve Room (autosave): ' + gd + ' ' + JSON.stringify((await S(page)).dg));
    // room 1: switch, pad, chest behind the gate
    check(await go(page, 7, 9) === 'ok', 'walk to the switch');
    check((await S(page)).dgs.pumpworks.sw[1] === true, 'A on the switch: the gate opens');
    await go(page, 1, 9);
    check((await S(page)).heal && (await S(page)).heal['dg:pumpworks:1:pad'] != null, 'refill pad used (RPG-RULES 6: it now needs 3 wins to refill)');
    const gc = await go(page, 1, 1);
    if (process.env.E2E_VERBOSE) console.log('c2 go', gc, await scr(page), JSON.stringify((await S(page)).dg));
    if (await scr(page) === 'loot') await page.click('#lt-ok');
    check((await S(page)).bag.includes('coil') || (await S(page)).heroes.kip.gear.weapon === 'coil', 'chest behind the gate: Coil Blaster');
    await page.click('#dg-gear');
    const ci = (await S(page)).bag.indexOf('coil');
    await page.click('[data-ghero="kip"]');
    if (ci >= 0) { await page.click(`[data-bag="${ci}"]`); await page.click('#gr-eq'); }
    await page.click('#gr-back');
    // the Boss Hall's valve lock opens from the Pipe Gallery (a side room east of the Valve Room)
    check(await go(page, 8, 7, 1) === 'door' && (await S(page)).dg.room === 4, 'east door: the Pipe Gallery');
    check(await go(page, 1, 6, 4) === 'ok' && (await S(page)).flags.c1_pump_valve === true, 'pull the valve lever in the side room');
    check(await go(page, 0, 4, 4) === 'door' && (await S(page)).dg.room === 1, 'back to the Valve Room');
    check(await go(page, 4, 0, 1) === 'door', 'door to the Boss Hall');
    // room 2: camp, cracked wall, secret chest, boss
    await go(page, 3, 5);
    check((await S(page)).safe && (await S(page)).safe.dg && (await S(page)).safe.dg.room === 2, 'camp: rest and a safe spot');
    await go(page, 2, 5);
    check((await S(page)).dgs.pumpworks.wall['2:2,5'] === true, 'the cracked wall opens');
    await go(page, 1, 6);
    if (await scr(page) === 'loot') await page.click('#lt-ok');
    check((await S(page)).opened['pumpworks:c3'] && (await page.textContent('[data-scr="dungeon"] .rp-pill')).includes('3/6'), 'secret chest: Chest 3/6');
    await page.click('#dg-gear'); await page.click('[data-ghero="kip"]');
    const li = (await S(page)).bag.indexOf('frostlens');
    if (li >= 0) { await page.click(`[data-bag="${li}"]`); await page.click('#gr-eq'); }
    check((await S(page)).heroes.kip.gear.charm === 'frostlens', 'Kip wears the Frost Lens from the secret chest');
    await page.click('#gr-back');
    await go(page, 3, 5);   // rest again before the boss
    let won = false;
    for (let t = 0; t < 4 && !won; t++) {
      const gb = await go(page, 4, 1, null, true);
      if (process.env.E2E_VERBOSE) { const z = await S(page); console.log('boss go', gb, await scr(page), JSON.stringify(z.heroes), JSON.stringify(z.items)); }
      if (await scr(page) === 'story') { check((await page.textContent('.st-title')).includes('Quiet roots'), 'boss room scene'); await page.click('#st-skip'); }
      check(await scr(page) === 'fight', 'boss fight starts (try ' + (t + 1) + ')');
      if (t === 0) {
        const st = await S(page), arm = st.fight.b.foes.find((f) => f.id === 'valvearm');
        await page.click('[data-slot="kip"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="frost"]'); await page.click(`[data-foe="${arm.uid}"]`);
        await page.click('[data-slot="oda"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="ward"]'); await page.click('[data-pc="kip"]');
        const ban = await page.textContent('#fg-combo');
        check(/Combo ready/.test(ban) && /Freeze Lock/.test(ban), 'strip: Combo ready, Freeze Lock');
        await shot(page, 'boss-390');
        await page.click('#fg-go');
        await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
        check(!!(await page.$('.fg-foe .fg-st.ice')), 'Freeze Lock: the Valve Arm is frozen');
        for (let r = 0; r < 1 && await scr(page) === 'fight'; r++) await tapRound(page);
        const armUp = await page.evaluate(() => RPGUI.S.fight && RPGUI.S.fight.b.foes.some((f) => f.id === 'valvearm' && !f.down));
        check(!armUp || /Pipe Burst in 4/.test(await page.textContent('#fg-cd')), 'round 3: the big-move countdown badge (4)');
      }
      won = await fight(page) === 'win';
      if (!won) {
        // farm like a player: walk out, fight the Pump Works gate again (full EXP), walk back in (foes are back too)
        check(await go(page, 4, 10, 2) === 'door' && await go(page, 4, 10, 1) === 'door' && await go(page, 4, 10) === 'route', 'lost: walk out of the dungeon to farm');
        await walk(page, 'p13');
        // RPG-RULES 7: passing a won stop starts the fight 30% of the time; else Open offers Fight again
        if (await scr(page) !== 'fight') { await page.click('#mp-open'); await page.click('#pl-again'); }
        check(await fight(page) === 'win', 'farm: the gate fight again');
        await settle(page, 'route');
        await page.click('[data-place="p14"]'); await page.click('#mp-go');
        await go(page, 4, 0, 0); await go(page, 4, 0, 1);
        await go(page, 3, 5);
      }
    }
    check(won, 'Pump Golem beaten');
    await settle(page, 'end');
    check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('Chapter 1 cleared') && !!(await page.$('#end-next')), 'end screen: Chapter 1 cleared, a Chapter 2 button');
    const fin = await S(page);
    check(fin.done && fin.dgs.pumpworks.boss && fin.items.goggles === 1, 'chapter 1 done, saved');
    await shot(page, 'end-390');
    await page.click('#end-map');
    await context.close();

    // ---- with motion: typed bubbles ----
    {
      const { context, page } = await newPage(390, 844, { serviceWorkers: 'block' });
      await page.goto(GAME);
      await page.click('#t-new');
      await page.waitForTimeout(700);
      const part = (await page.textContent('#st-bubbles .now .st-text')).length;
      check(part > 0 && part < D.scenes.intro.lines[0].text.length, 'typing: the line types in (' + part + ' letters so far)');
      await page.click('#st-stage');
      check(await page.textContent('#st-bubbles .now .st-text') === D.scenes.intro.lines[0].text, 'tap while typing finishes the line');
      await page.click('#st-stage');
      check((await page.getAttribute('#st-stage', 'data-line')) === '1', 'tap after: the next line');
      await page.waitForTimeout(150);
      await shot(page, 'story-390');
      await page.click('#st-skip');
      check(await scr(page) === 'route', 'Skip with motion on');
      // fight motion: anything hit shakes, the HP bar drains (not a jump), tap skips the round
      await page.evaluate(() => { RPGUI.S.seed = 'e2e-motion'; RPGUI.fight('g_crab2', { kind: 'place', place: 'p2' }, 'sand'); });
      const crab = (await S(page)).fight.b.foes[0].uid;
      for (const h of ['kip', 'oda']) { await page.click(`[data-slot="${h}"]`); await page.click('[data-act="hit"]'); if (await page.$('.fg-foe.tgt')) await page.click(`[data-foe="${crab}"]`); }
      await page.click('#fg-go');
      const t0 = Date.now();
      await page.waitForSelector('.hurt', { timeout: 4000 }).catch(() => null);
      const shook = !!(await page.$('.hurt'));
      const w1 = await page.evaluate(() => [...document.querySelectorAll('.fg-hp .rp-bar i, .fg-pc .rp-bar.hp i')].map((i) => i.getBoundingClientRect().width));
      await page.waitForTimeout(220);
      const w2 = await page.evaluate(() => [...document.querySelectorAll('.fg-hp .rp-bar i, .fg-pc .rp-bar.hp i')].map((i) => i.getBoundingClientRect().width));
      await page.waitForTimeout(600);
      const w3 = await page.evaluate(() => [...document.querySelectorAll('.fg-hp .rp-bar i, .fg-pc .rp-bar.hp i')].map((i) => i.getBoundingClientRect().width));
      check(shook, 'motion: the hit part shakes (.hurt)');
      check(w1.some((w, i) => Math.abs(w - w2[i]) > 0.5 && Math.abs(w2[i] - w3[i]) > 0.3), 'motion: the HP bar drains over time, not a jump (' + w1.map(Math.round) + ' > ' + w2.map(Math.round) + ' > ' + w3.map(Math.round) + ')');
      check(!!(await page.$('canvas.fg-cv')), 'motion: the fx canvas is on the stage');
      await shot(page, 'fight-motion-390');
      if (await page.getAttribute('[data-scr="fight"]', 'data-busy') === '1') await page.click('#fg-stage', { position: { x: 30, y: 30 } });
      await page.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0', null, { timeout: 5000 });
      check(Date.now() - t0 < 6000, 'tap the stage: the round ends at once (' + (Date.now() - t0) + ' ms in all)');
      await context.close();
    }

    // ---- 320 x 568 ----
    {
      const { context, page } = await newPage(320, 568, { reducedMotion: 'reduce', serviceWorkers: 'block' });
      await page.goto(GAME);
      await page.click('#t-new'); await page.click('#st-skip');
      check(await noSide(page), '320: map, no sideways scroll');
      await shot(page, 'route-320');
      await walk(page, 'p1'); await page.click('#st-skip'); await walk(page, 'p2');
      check(await scr(page) === 'fight' && await noSide(page), '320: fight, no sideways scroll');
      await shot(page, 'fight-320');
      await fight(page);
      await page.evaluate(() => { RPG.dgEnter(RPGUI.D, RPGUI.S, 'pumpworks'); RPGUI.show('dungeon'); });
      check(await scr(page) === 'dungeon' && await noSide(page), '320: dungeon, no sideways scroll');
      await shot(page, 'dungeon-320');
      await page.evaluate(() => RPGUI.fight('g_golem', { kind: 'boss', after: 'hush' }, 'pumps'));
      check(!(await page.$('#fg-cd')), 'boss round 1: no countdown yet');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 5; RPGUI.show('fight'); });
      check(/Pipe Burst in 2/.test(await page.textContent('#fg-cd')), 'boss round 5: countdown badge "2", Pipe Burst');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 7; RPGUI.show('fight'); });
      check(/this round/.test(await page.textContent('#fg-cd')), 'boss round 7: Pipe Burst this round');
      check(await noSide(page), '320: boss fight, no sideways scroll');
      await shot(page, 'boss-320');
      const small = await page.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
      check(small === 0, '320: no text under 12 px (' + small + ')');
      await context.close();
    }

    // ---- short phones, 4 heroes: GO, Repeat, Clear and every move button on screen (F1) ----
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const { context, page } = await newPage(w, h, { reducedMotion: 'reduce', serviceWorkers: 'block' });
      await page.goto(GAME); await page.click('#t-new'); await page.click('#st-skip');
      const m = await fightFit(page), tag = w + 'x' + h;
      check(m.party === 4 && m.moves >= 5, tag + ': the Pump Golem with 4 heroes (' + m.moves + ' move buttons)');
      check(m.go <= h && m.off === 0 && m.under === 0 && !m.side, tag + ': GO, Repeat, Clear and every move button on screen, no sideways scroll (GO bottom ' + m.go + ' of ' + h + ')');
      check(m.missed === 0, tag + ': a tap at each button centre lands on it (' + m.missed + ' missed)');
      const L = m.late;
      check(L.off === 0 && L.under === 0 && L.missed === 0 && !L.side, tag + ': round 5, 2 heroes Down, 3 statuses: every button on screen and tappable (GO bottom ' + L.go + ', ' + L.off + ' off, ' + L.under + ' under GO, ' + L.missed + ' missed)');
      check(L.cards === m.cards, tag + ': round 5: the party cards keep their height (' + m.cards + ' -> ' + L.cards + ' px)');
      await shot(page, 'fit-' + tag);
      await page.screenshot({ path: path.join(OUT, 'fit-late-' + tag + '.png') });
      await context.close();
    }

    // ---- the menu card ----
    {
      const { context, page } = await newPage(390, 844, { serviceWorkers: 'block' });
      await page.goto(BASE);
      await page.waitForSelector('body');
      const g = await page.evaluate(() => { const x = (window.Menu && Menu.GAMES || []).find((y) => y.id === 'pipstarcrew'); return x ? x.group + '|' + x.name + '|' + x.sub : ''; });
      check(/^adventure\|Pip Star Crew\|Try-out/.test(g), 'menu: Pip Star Crew in Adventure, marked Try-out (' + g + ')');
      await context.close();
    }

    // ---- offline: stop the server, reload from the cache ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await page.goto(BASE);
      await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 }).catch(() => {});
      await page.goto(GAME);
      await page.waitForSelector('#t-new');
      await page.waitForTimeout(2000);
      server.kill(); server = null;
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector('#t-new', { timeout: 8000 }).catch(() => {});
      check(await page.evaluate(() => !!window.RPGUI && !!window.RPGScenario), 'offline: the game loads from the cache');
      await page.click('#t-new').catch(() => {});
      await page.click('#st-skip').catch(() => {});
      check(await scr(page) === 'route', 'offline: a new game starts');
      await context.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !/^(data|blob):/.test(u));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    if (server) server.kill();
  }
  console.log(`e2e-rpg-star: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
  process.exit(failures ? 1 : 0);
})();
