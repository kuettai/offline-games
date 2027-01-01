// Browser test for Pip Star Crew chapter 5 (Cold Moon). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-ch5.js [outDir]
// A chapter 4 save (cleared by the bots in node) at the end screen: "The cold moon is next", the Chapter 5 button, the
// opening scene (Rook-7 stays, Joss joins), the Cold Moon map with Kip, Oda, Bex, Lumo and the guest Joss; a fight
// tapped in (moon stage); Brindle Base (walkable, Old Quill's Titan hint); the Drill Cart gate; the Combo Book shows
// Green Shield locked while Rook-7 is away; the Ice Vents (Kes's hint at the door, Survey lights the ice wall, Frost
// III breaks it, the Star Room chest teaches Kip Comet Shot); the Frost Titan (body centred, 4 parts, 5 heroes, the
// Ice Heart Sealed, the Titan Quake badge) beaten by taps; the end screen "Chapter 5 cleared" with "Next stop: the
// Drift" and the Chapter 6 button; Joss has flown home. 320 x 568: Brindle Base, a fight with 5 heroes, the Titan and
// the Combo Book fit with no sideways scroll and no text under 12 px. 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch5-bot.js');
const Sim4 = require('../tools/rpg-star-ch4-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-ch5');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 4 save at the end screen, cleared by the bots.
function ch4State() {
  const st = Sim4.run(4, {}).st;
  st.dgs.c4_lab1 = { boss: true }; st.done = true; st.screen = 'end'; st.pending = null; st.dg = null; st.fight = null;
  return st;
}
// A chapter 5 save after the opening, Lv lv with chapter 5 shop gear, on the route map at place `at`.
function moonState(lv, at) {
  const st = ch4State();
  RPG.nextChapter(D, st);
  ['c5_door', 'c5_landing'].forEach((s) => RPG.sceneEnd(D, st, s));
  for (const h of st.party) if (!RPG.isGuest(st, h)) st.heroes[h].lv = lv;
  st.heroes.kip.gear = { weapon: 'c5_rimeblaster', armor: 'c5_furcoat', charm: 'frostlens' };
  st.heroes.bex.gear = { weapon: 'c5_glacierfists', armor: 'c5_furcoat', charm: 'c3_brineboots' };
  st.heroes.lumo.gear = { weapon: 'c5_starstaff', armor: 'c4_labcoat', charm: 'c3_pearlcharm' };
  st.heroes.oda.gear = { weapon: 'c5_moonwrench', armor: 'c4_rootmail', charm: 'pumpgear' };
  st.items.c5_moongel = 3; st.items.c5_thawgel = 3; st.done = false; st.screen = 'route';
  ['c5_p1', 'c5_p3', 'c5_p4'].forEach((p) => { st.map.seen[p] = true; });
  st.map.won.c5_p1 = 1;
  st.map.at = at || 'c5_p4';
  RPG.rest(D, st);
  return st;
}
function ventsState(lv) {
  const st = moonState(lv, 'c5_p23');
  ['c5_drill', 'c5_doorknows'].forEach((s) => RPG.sceneEnd(D, st, s));
  ['c5_p9', 'c5_p11', 'c5_p12', 'c5_p15', 'c5_p17', 'c5_p20', 'c5_p22', 'c5_p23'].forEach((p) => { st.map.seen[p] = true; });
  st.screen = 'dungeon';
  RPG.dgEnter(D, st, 'c5_icevents');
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
    await skipCuts(context);   // cut-scenes end at once (tests/e2e-rpg-star-cuts.js covers them)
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
  const ready = (p) => p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  let rounds = 0;
  async function reorder(p, want) {
    for (let k = 0; k < 20; k++) {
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
    await ready(p);
    const st = await S(p), b = st.fight.b;
    const orders = Bot.pick(D, st, b, opts || {}, rnd);
    for (const o of orders) {
      await p.click(`[data-slot="${o.hero}"]`);
      const a = o.act;
      if (a.type === 'tech' || a.type === 'skill') { await p.click(`[data-act="${a.type}"]`); await p.click(`[data-tech="${a.tech}"]`); }
      else if (a.type === 'item') { await p.click('[data-act="item"]'); await p.click(`[data-item="${a.item}"]`); }
      else await p.click(`[data-act="${a.type}"]`);
      if (await p.$('.fg-foe.tgt')) await p.click(`[data-foe="${a.target}"]`);
      else if (await p.$('.fg-pc.tgt')) await p.click(`[data-pc="${a.target}"]`);
    }
    // order after picking: a Chilled hero is moved to the end by the strip itself
    const chill = orders.filter((o) => b.hs[o.hero] && b.hs[o.hero].chill > 0).map((o) => o.hero);
    const want = orders.map((o) => o.hero).filter((h) => !chill.includes(h)).concat(chill);
    await reorder(p, want);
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
  async function talk(p, key) { await p.click(`[data-npc="${key}"]`); await p.waitForSelector('.tk'); let t = ''; for (let k = 0; k < 12; k++) { t += ' ' + await p.textContent('#tk-text'); if (!(await p.$('#tk-next'))) break; await p.click('#tk-next'); } return t; }
  const coreBox = (p) => p.evaluate(() => {
    const s = document.querySelector('#fg-stage').getBoundingClientRect(), c = document.querySelector('.fg-foe.core').getBoundingClientRect();
    return { off: Math.abs((c.left + c.width / 2) - (s.left + s.width / 2)) / s.width, share: c.width / s.width, inside: c.left >= s.left - 1 && c.right <= s.right + 1 };
  });
  const toast = (p) => p.evaluate(() => (document.getElementById('rp-toast') || {}).textContent || '');

  try {
    // ---- 390: the hand-off, the map, a fight, Brindle Base ----
    {
      const c4 = ch4State(), rookLv = c4.heroes.rook.lv;
      const { context, page } = await newPage(390, 844, RPG.saveText(c4));
      check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('The cold moon is next'), 'Continue: the chapter 4 end screen says the cold moon is next');
      check(/Chapter 5/.test(await page.textContent('#end-next')), 'a Chapter 5 button on a chapter 4 save');
      await page.click('#end-next');
      check(await scr(page) === 'story', 'Chapter 5: the opening scene');
      await page.click('#st-skip');
      let st = await S(page);
      check(await scr(page) === 'route' && st.map.id === 'ch5' && st.ch === 5, 'the save moved to the chapter 5 map');
      check((await page.textContent('[data-scr="route"] .rp-title')).includes('Cold Moon'), 'map title: Cold Moon');
      check(st.party.join() === 'kip,oda,bex,lumo,joss' && st.heroes.joss.guest, 'Rook-7 stays; Joss joins as a guest (5 heroes)');
      check(st.heroes.rook.away && st.heroes.rook.lv === rookLv && st.heroes.rook.gear.weapon, 'Rook-7 keeps his level and gear');
      await shot(page, 'ch5-route-390');
      await walk(page, 'c5_p1');
      check(await scr(page) === 'fight' && (await S(page)).fight.bg === 'moon', 'Cold Moon fight (moon stage)');
      await ready(page);
      await shot(page, 'ch5-fight-390');
      check(await fight(page) === 'win', 'the first Cold Moon fight is won');
      await walk(page, 'c5_p3');
      if (await scr(page) === 'story') await page.click('#st-skip');
      await walk(page, 'c5_p4');
      if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
      st = await S(page);
      check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'c5_brindle', 'Brindle Base is walkable');
      const people = await page.$$eval('[data-npc]', (xs) => xs.map((x) => x.getAttribute('data-npc')));
      check(['quill', 'hob', 'dot', 'board'].every((k) => people.includes(k)), 'Dome Hall: Old Quill, Chief Hob, Dot, the Job Board (' + people.join() + ')');
      await shot(page, 'ch5-town-390');
      const quill = await talk(page, 'quill');
      check(/Spark/.test(quill) && /fist/.test(quill), "Old Quill's Titan hint: Spark hurts it most, break a fist first");
      await page.evaluate(() => RPGUI.talkEnd());
      await page.evaluate(() => RPGUI.show('place', { kind: 'jobs', back: 'dungeon' }));
      const board = await page.textContent('[data-scr="place"]');
      check(/Seed Count/.test(board) && /Frozen Choir/.test(board) && /Hob's Quiz/.test(board), 'Job Board: Seed Count, Frozen Choir, Hob\'s Quiz');
      await context.close();
    }

    // ---- 390: the Drill Cart gate, the Combo Book lock ----
    {
      const ms = moonState(20, 'c5_p11');
      ms.map.seen.c5_p11 = true; ms.seen.c5_drill = false; delete ms.items.c5_drillcart;
      ms.book.greenshield = true;
      const { context, page } = await newPage(390, 844, RPG.saveText(ms));
      const gate = await page.evaluate(() => { const D = RPGUI.D, S = RPGUI.S, before = RPG.nextPlaces(D, S).length; S.items.c5_drillcart = 1; return [before, RPG.nextPlaces(D, S).length]; });
      check(gate[0] === 0 && gate[1] === 3, 'Drill Cart gate: no way on without the cart, three with it');
      await page.evaluate(() => RPGUI.show('book', 'route'));
      const book = await page.textContent('[data-scr="book"]');
      check(/Green Shield/.test(book) && /Locked: Rook-7 is away\./.test(book), 'Combo Book: Green Shield is locked while Rook-7 is away');
      await shot(page, 'ch5-book-390');
      await context.close();
    }

    // ---- 390: the Ice Vents and the Frost Titan ----
    {
      const vs = ventsState(20), { context, page } = await newPage(390, 844, RPG.saveText(vs));
      check(await scr(page) === 'dungeon', 'the Ice Vents');
      const kes = await talk(page, 'kes');
      check(/round six/.test(kes) && /Spark leads/.test(kes), "Kes at the door: Titan Quake on round six, Spark leads Star Fall");
      await page.evaluate(() => { RPGUI.talkEnd(); const S = RPGUI.S; S.dg.room = 1; S.dg.x = 2; S.dg.y = 5; S.dg.face = 'left'; RPGUI.show('dungeon'); });
      check(/Thick ice\. Frost III could break it/.test(await page.textContent('#dg-hint')), 'the ice wall hint names Frost III');
      const surveyBtn = await page.$$eval('[data-field]', (xs) => xs.map((x) => x.textContent));
      check(surveyBtn.some((t) => /Survey/.test(t)), 'a Survey button in the dungeon (' + surveyBtn.join() + ')');
      await page.click('[data-field]:has-text("Survey")');
      check(await page.$$eval('.dg-spot', (xs) => xs.length) === 1, 'Survey: the hidden ice wall glows');
      await shot(page, 'ch5-survey-390');
      await page.click('#dg-a');
      let st = await S(page);
      check(st.dgs.c5_icevents.wall['1:1,5'] && /Frost III cracks/.test(await toast(page)), 'Frost III breaks the ice wall');
      await page.evaluate(() => { const S = RPGUI.S; S.dg.room = 5; S.dg.x = 4; S.dg.y = 5; S.dg.face = 'up'; RPGUI.show('dungeon'); });
      await page.click('#dg-a');
      check(await scr(page) === 'loot' && /Kip learned Comet Shot!/.test(await page.textContent('[data-scr="loot"]')), 'the Star Room chest: Kip learned Comet Shot!');
      await page.click('#lt-ok');
      st = await S(page);
      check(st.heroes.kip.extra.includes('cometshot'), 'Comet Shot is Kip\'s');
      await page.evaluate(() => { const S = RPGUI.S; for (const h of S.party) if (!S.heroes[h].guest) S.heroes[h].lv = 24; RPG.rest(RPGUI.D, S); RPG.sceneEnd(RPGUI.D, S, 'c5_titan'); S.dg.room = 4; S.dg.x = 4; S.dg.y = 2; RPGUI.screens.dungeon.bossFight(); });
      await ready(page);
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.share > 0.25 && cb.inside, 'Titan: the body in the middle, big (' + cb.off.toFixed(2) + ', ' + cb.share.toFixed(2) + ')');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) === 4 && await page.$$eval('.fg-pc', (xs) => xs.length) === 5, 'Titan: 4 parts, 5 heroes');
      const heart = await page.evaluate(() => { const b = RPGUI.S.fight.b, f = b.foes.find((x) => x.id === 'c5_iceheart'), el = document.querySelector('[data-foe="' + f.uid + '"]'); return { sealed: /Sealed/.test(el.textContent), off: el.disabled }; });
      check(heart.sealed && heart.off, 'the Ice Heart shows Sealed and cannot be picked');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 2; RPGUI.show('fight'); });
      check(/Titan Quake in 4/.test(await page.textContent('#fg-cd')), 'Titan Quake countdown badge');
      await shot(page, 'ch5-titan-390');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 1; RPGUI.show('fight'); });
      let res = await fight(page);
      for (let t = 1; t < 4 && res !== 'win'; t++) {
        await page.evaluate(() => { const S = RPGUI.S; RPG.rest(RPGUI.D, S); RPGUI.screens.dungeon.bossFight(); });
        res = await fight(page);
      }
      check(res === 'win', 'the Frost Titan is beaten (' + rounds + ' rounds tapped so far)');
      if (res === 'win') {
        if (await scr(page) === 'story') await page.click('#st-skip');
        st = await S(page);
        const endTxt = await page.textContent('[data-scr="end"]');
        check(await scr(page) === 'end' && endTxt.includes('Chapter 5 cleared') && endTxt.includes('Next stop: the Drift'), 'end screen: Chapter 5 cleared, next stop the Drift');
        check(st.flags.ch5done && /Chapter 6/.test(await page.textContent('#end-next')), 'ch5done; a Chapter 6 button');
        check(!st.party.includes('joss') && st.items.c5_firstseed === 1, 'Joss flew home; Oda keeps the first seed');
        await shot(page, 'ch5-end-390');
      }
      await context.close();
    }

    // ---- 320 x 568 ----
    {
      const vs = ventsState(21);
      vs.book.greenshield = true;
      const { context, page } = await newPage(320, 568, RPG.saveText(vs));
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPG.townEnter(RPGUI.D, S, 'c5_brindle'); RPGUI.show('dungeon'); });
      check(await noSide(page) && await small(page) === 0, '320: Brindle Base, no sideways scroll, no text under 12 px');
      await shot(page, 'ch5-town-320');
      await page.evaluate(() => RPGUI.fight('c5_g_switch2', { kind: 'place', place: 'c5_p22' }, 'moon'));
      await ready(page);
      check(await page.$$eval('.fg-pc', (xs) => xs.length) === 5 && await noSide(page) && await small(page) === 0, '320: fight with 5 heroes fits');
      await shot(page, 'ch5-fight-320');
      await page.evaluate(() => RPGUI.fight('c5_g_titan', { kind: 'boss', after: 'c5_note' }, 'icevents'));
      await ready(page);
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.inside && await noSide(page) && await small(page) === 0, '320: Titan row fits, body centred');
      await shot(page, 'ch5-titan-320');
      await page.evaluate(() => RPGUI.show('book', 'route'));
      check(await noSide(page) && await small(page) === 0, '320: Combo Book with the lock line fits');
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
    console.log(`e2e-rpg-star-ch5: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
