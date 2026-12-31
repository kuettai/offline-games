// Browser test for Pip Star Crew chapter 6 (The Drift), the last chapter. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-ch6.js [outDir]
// A chapter 5 save (cleared by the bots in node) at the end screen: "Next stop: the Drift", the Chapter 6 button, the
// opening scene, The Drift map with Kip, Oda, Bex and Lumo (Rook-7 still away); a fight tapped in (drift stage);
// Drift Dock (walkable, Old Ozzie's speaker hint, the Job Board's two jobs); the Ring Station (floor label, a bridge
// switch sets its flag, the Quiet Deck speakers: a wrong one resets, low-middle-high plays c6_quiet and Bex learns
// Iron Stance; Tock's tips by the Core); the Hush Core in three forms tapped through (Form 1/3 with 4 Roots and the
// Shell and a Root Crush badge, c6_late and Rook-7 back for Form 2/3 with the Eyes, c6_form3 and the Heart); "Quiet
// at last."; the ending scene by scene; the end screen "The End" with the credits roll, no Chapter 7, Start again.
// 320 x 568: Drift Dock, a 5-hero fight, form 1's row and the end screen fit with no sideways scroll and no text under
// 12 px. 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const Bot = require('../tools/rpg-star-ch6-bot.js');
const Sim5 = require('../tools/rpg-star-ch5-sim.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-ch6');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 5 save at the end screen, cleared by the bots.
function ch5State() {
  const st = Sim5.run(4, {}).st;
  st.dgs.c5_icevents = { boss: true }; st.done = true; st.screen = 'end'; st.pending = null; st.dg = null; st.fight = null;
  return st;
}
// A chapter 6 save after the opening, Lv lv with chapter 6 shop gear, on the route map at place `at`.
function driftState(lv, at) {
  const st = ch5State();
  RPG.nextChapter(D, st);
  RPG.sceneEnd(D, st, 'c6_intro');
  for (const h of st.party) st.heroes[h].lv = lv;
  st.heroes.kip.gear = { weapon: 'c6_ringblaster', armor: 'c6_driftsuit', charm: 'frostlens' };
  st.heroes.bex.gear = { weapon: 'c6_ringfists', armor: 'c6_ringplate', charm: 'c3_brineboots' };
  st.heroes.lumo.gear = { weapon: 'c6_skystaff', armor: 'c6_driftsuit', charm: 'c3_pearlcharm' };
  st.heroes.oda.gear = { weapon: 'c6_gardenwrench', armor: 'c6_driftsuit', charm: 'pumpgear' };
  st.items.c6_stargel = 4; st.items.c6_ringcell = 3; st.items.c6_lifedew = 1; st.done = false; st.screen = 'route';
  RPG.teach(D, st, 'kip', 'cometshot');
  ['c6_p1', 'c6_p3', 'c6_p4'].forEach((p) => { st.map.seen[p] = true; });
  st.map.won.c6_p1 = 1;
  st.map.at = at || 'c6_p4';
  RPG.rest(D, st);
  return st;
}
function ringState(lv, room) {
  const st = driftState(lv, 'c6_p21');
  ['c6_drift', 'c6_beam'].forEach((s) => RPG.sceneEnd(D, st, s));
  ['c6_p5', 'c6_p9', 'c6_p11', 'c6_p13', 'c6_p16', 'c6_p20', 'c6_p21'].forEach((p) => { st.map.seen[p] = true; });
  st.screen = 'dungeon';
  RPG.dgEnter(D, st, 'c6_ring');
  if (room != null) { const R = D.dungeons.c6_ring.rooms[room]; st.dg.room = room; st.dg.x = 4; st.dg.y = 9; void R; }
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
    const chill = orders.filter((o) => b.hs[o.hero] && b.hs[o.hero].chill > 0).map((o) => o.hero);
    const want = orders.map((o) => o.hero).filter((h) => !chill.includes(h)).concat(chill);
    await reorder(p, want);
    await p.click('#fg-go');
    rounds++;
    await p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
  }
  // Tap a fight until it is over; a form change plays its between scene (skipped here) and the fight goes on.
  async function fight(p, opts, onForm) {
    let n = 0;
    for (;;) {
      while (await scr(p) === 'fight' && n++ < 160) await tapRound(p, opts);
      if (await scr(p) === 'story' && (await S(p)).fight) { if (onForm) await onForm(p); await p.click('#st-skip'); await p.waitForFunction(() => document.body.getAttribute('data-rp') === 'fight'); continue; }
      break;
    }
    if (await scr(p) === 'loot') return 'win';
    return 'lose';
  }
  async function walk(p, pid) { await p.click(`[data-place="${pid}"]`); await p.click('#mp-go'); }
  async function talk(p, key) { await p.click(`[data-npc="${key}"]`); await p.waitForSelector('.tk'); let t = ''; for (let k = 0; k < 12; k++) { t += ' ' + await p.textContent('#tk-text'); if (!(await p.$('#tk-next'))) break; await p.click('#tk-next'); } return t; }
  const toast = (p) => p.evaluate(() => (document.getElementById('rp-toast') || {}).textContent || '');
  const at = (p, room, x, y, face) => p.evaluate(([r, x, y, f]) => { const S = RPGUI.S; RPGUI.talkEnd && RPGUI.talking && RPGUI.talking() && RPGUI.talkEnd(); S.dg.room = r; S.dg.x = x; S.dg.y = y; S.dg.face = f; RPGUI.show('dungeon'); }, [room, x, y, face]);

  try {
    // ---- 390: the hand-off, the map, a fight, Drift Dock ----
    {
      const c5 = ch5State(), rookLv = c5.heroes.rook.lv;
      const { context, page } = await newPage(390, 844, RPG.saveText(c5));
      check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('Next stop: the Drift'), 'Continue: the chapter 5 end screen says next stop the Drift');
      check(/Chapter 6/.test(await page.textContent('#end-next')), 'a Chapter 6 button on a chapter 5 save');
      await page.click('#end-next');
      check(await scr(page) === 'story', 'Chapter 6: the opening scene');
      await page.click('#st-skip');
      let st = await S(page);
      check(await scr(page) === 'route' && st.map.id === 'ch6' && st.ch === 6, 'the save moved to the chapter 6 map');
      check((await page.textContent('[data-scr="route"] .rp-title')).includes('The Drift'), 'map title: The Drift');
      check(st.party.join() === 'kip,oda,bex,lumo' && st.heroes.rook.away && st.heroes.rook.lv === rookLv, 'Kip, Oda, Bex and Lumo; Rook-7 still away, level kept');
      await shot(page, 'ch6-route-390');
      await walk(page, 'c6_p1');
      check(await scr(page) === 'fight' && (await S(page)).fight.bg === 'drift', 'a Drift fight (drift stage)');
      await ready(page);
      await shot(page, 'ch6-fight-390');
      await page.evaluate(() => { const S = RPGUI.S; for (const h of S.party) S.heroes[h].lv = 26; RPG.rest(RPGUI.D, S); RPGUI.show('fight'); });
      check(await fight(page) === 'win', 'the first Drift fight is won');
      await page.click('#lt-ok');
      await walk(page, 'c6_p3');
      if (await scr(page) === 'story') await page.click('#st-skip');
      await walk(page, 'c6_p4');
      if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
      st = await S(page);
      check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'c6_dock', 'Drift Dock is walkable');
      const people = await page.$$eval('[data-npc]', (xs) => xs.map((x) => x.getAttribute('data-npc')));
      check(['ozzie', 'dot', 'board'].every((k) => people.includes(k)), 'Dock Hall: Old Ozzie, Dot, the Job Board (' + people.join() + ')');
      await shot(page, 'ch6-town-390');
      await page.evaluate(() => { const S = RPGUI.S; S.dg.room = 3; S.dg.x = 4; S.dg.y = 7; RPGUI.show('dungeon'); });
      const oz = await talk(page, 'ozzie2');
      check(/low, then middle, then high/.test(oz), "Old Ozzie's hint: the speakers sing low, middle, high");
      await page.evaluate(() => RPGUI.talkEnd());
      await page.evaluate(() => RPGUI.show('place', { kind: 'jobs', back: 'dungeon' }));
      const board = await page.textContent('[data-scr="place"]');
      check(/Ring Repair/.test(board) && /Last Letters/.test(board), 'Job Board: Ring Repair, Last Letters');
      await context.close();
    }

    // ---- 390: the Ring Station, the switches, the Quiet Deck, Tock ----
    {
      const rs = ringState(30), { context, page } = await newPage(390, 844, RPG.saveText(rs));
      check(await scr(page) === 'dungeon' && /Floor 1/.test(await page.textContent('[data-scr="dungeon"] .rp-title')), 'the Ring Station: Floor 1 in the title');
      await at(page, 2, 2, 8, 'left');
      await page.click('#dg-a');
      let st = await S(page);
      check(st.flags.c6_bridge1 && /bridge slides/.test(await toast(page)), 'Bridge One: the switch sets c6_bridge1 and says so');
      await at(page, 5, 6, 3, 'up');
      check(/Floor 2/.test(await page.textContent('[data-scr="dungeon"] .rp-title')), 'the Quiet Deck is on Floor 2');
      await page.click('#dg-a');   // low
      await at(page, 5, 4, 3, 'up');
      await page.click('#dg-a');   // high: wrong
      check(/Try again/.test(await toast(page)), 'a speaker out of order: silent, try again');
      await at(page, 5, 6, 3, 'up'); await page.click('#dg-a');
      await at(page, 5, 2, 3, 'up'); await page.click('#dg-a');
      await at(page, 5, 4, 3, 'up'); await page.click('#dg-a');
      check(await scr(page) === 'story', 'low, middle, high: the quiet deck scene plays');
      await page.click('#st-skip');
      st = await S(page);
      check(await scr(page) === 'dungeon' && st.heroes.bex.extra.includes('ironstance') && st.flags.c6_ironstance, 'Bex learned Iron Stance');
      await shot(page, 'ch6-deck-390');
      await at(page, 11, 2, 1, 'left');
      const tock = await talk(page, 'tock');
      check(/all four in one round/.test(tock) && /Last Hush/.test(tock), "Tock's tips: all four Roots in one round; Last Hush");
      await page.evaluate(() => RPGUI.talkEnd());
      // the Hush Core: three forms
      await at(page, 11, 4, 2, 'up');
      await page.click('#dg-a');
      check(await scr(page) === 'story', 'the Core: the c6_core scene first');
      await page.click('#st-skip');
      await ready(page);
      check(/Form 1\/3/.test(await page.textContent('[data-scr="fight"] .rp-top')), 'Form 1/3 in the fight header');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) === 5 && await page.$$eval('.fg-pc', (xs) => xs.length) === 4, 'Form 1: the Shell and 4 Roots, 4 heroes');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 2; RPGUI.show('fight'); });
      check(/Root Crush in 3/.test(await page.textContent('#fg-cd')), 'Root Crush countdown badge');
      await shot(page, 'ch6-form1-390');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 1; RPGUI.show('fight'); });
      const seen = [];
      const res = await fight(page, {}, async (p) => { const s2 = await S(p); seen.push(s2.pending && s2.pending.scene); });
      check(seen[0] === 'c6_late' && seen[1] === 'c6_form3', 'between the forms: c6_late, then c6_form3 (' + seen.join() + ')');
      st = await S(page);
      check(res === 'win' && st.party.includes('rook') && !st.heroes.rook.away, 'the Hush Core is calmed; Rook-7 came back mid-fight (' + rounds + ' rounds tapped)');
      check(/Quiet at last\./.test(await page.textContent('[data-scr="loot"]')), 'the win says "Quiet at last."');
      await page.click('#lt-ok');
      const ending = [];
      for (let k = 0; k < 10 && await scr(page) === 'story'; k++) { ending.push((await S(page)).pending.scene); await page.click('#st-skip'); }
      check(ending.join() === D.maps.ch6.ending.join(), 'the ending plays scene by scene (' + ending.length + ')');
      st = await S(page);
      const endTxt = await page.textContent('[data-scr="end"]');
      check(await scr(page) === 'end' && /The End/.test(endTxt) && /Thank you for playing!/.test(endTxt), 'end screen: The End, with the credits');
      check(st.flags.ch6done && st.items.c6_gardenseed === 1 && !(await page.$('#end-next')) && await page.$('#end-new'), "ch6done, the Gardener's Seed; no Chapter 7, Start again");
      await shot(page, 'ch6-end-390');
      await context.close();
    }

    // ---- 390: form 2 and 3 on screen ----
    {
      const rs = ringState(28, 11), { context, page } = await newPage(390, 844, RPG.saveText(rs));
      await page.evaluate(() => { const D = RPGUI.D, S = RPGUI.S; RPGUI.fight('c6_g_hush1', { kind: 'boss', after: 'c6_calm' }, 'ring'); const b = S.fight.b; b.over = 'form'; RPG.nextForm(D, S, b); RPGUI.show('fight'); });
      await ready(page);
      check(/Form 2\/3/.test(await page.textContent('[data-scr="fight"] .rp-top')) && await page.$$eval('.fg-pc', (xs) => xs.length) === 5 && await page.$$eval('.fg-foe', (xs) => xs.length) === 3, 'Form 2/3: the Core and 2 Eyes, 5 heroes with Rook-7');
      await shot(page, 'ch6-form2-390');
      await page.evaluate(() => { const D = RPGUI.D, S = RPGUI.S, b = S.fight.b; b.over = 'form'; RPG.nextForm(D, S, b); RPGUI.show('fight'); });
      await ready(page);
      check(/Form 3\/3/.test(await page.textContent('[data-scr="fight"] .rp-top')) && await page.$$eval('.fg-foe', (xs) => xs.length) === 1, 'Form 3/3: the Hush Heart');
      await shot(page, 'ch6-form3-390');
      await context.close();
    }

    // ---- 320 x 568 ----
    {
      const rs = ringState(28);
      const { context, page } = await newPage(320, 568, RPG.saveText(rs));
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPG.townEnter(RPGUI.D, S, 'c6_dock'); RPGUI.show('dungeon'); });
      check(await noSide(page) && await small(page) === 0, '320: Drift Dock, no sideways scroll, no text under 12 px');
      await shot(page, 'ch6-town-320');
      await page.evaluate(() => { const S = RPGUI.S; RPG.join(RPGUI.D, S, 'rook', false); RPGUI.fight('c6_g_lastcamp', { kind: 'place', place: 'c6_p20' }, 'ring'); });
      await ready(page);
      check(await page.$$eval('.fg-pc', (xs) => xs.length) === 5 && await noSide(page) && await small(page) === 0, '320: a fight with 5 heroes fits');
      await shot(page, 'ch6-fight-320');
      await page.evaluate(() => RPGUI.fight('c6_g_hush1', { kind: 'boss', after: 'c6_calm' }, 'ring'));
      await ready(page);
      check(await noSide(page) && await small(page) === 0, '320: form 1 (Shell + 4 Roots) fits');
      await shot(page, 'ch6-form1-320');
      await page.evaluate(() => { const S = RPGUI.S; S.fight = null; S.map.won = S.map.won || {}; S.dgs.c6_ring.boss = true; S.done = true; S.screen = 'end'; RPG.sceneEnd(RPGUI.D, S, 'c6_calm'); RPGUI.show('end'); });
      check(await noSide(page) && await small(page) === 0 && await page.$('#end-credits'), '320: the end screen with the credits fits');
      await shot(page, 'ch6-end-320');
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
    console.log(`e2e-rpg-star-ch6: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
