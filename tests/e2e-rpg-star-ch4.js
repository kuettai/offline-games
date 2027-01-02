// Browser test for Pip Star Crew chapter 4 (Buried Lab). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-ch4.js [outDir]
// A chapter 3 save (cleared by the bots in node) at the end screen: Continue, the Chapter 4 button, the opening scene,
// the Buried Lab map; a fight tapped in (lab stage); Lab Camp (walkable, Rook-7 and Joss not there yet, the Job Board);
// Lab 0 (Fay's hint at the door, the Sleepy Bot gives Nap Time); Rook-7 joins (5 heroes); Lamp on the map shows the
// white circles in view (2 links out under fog); the hold-out at the Pod Hall doors (the Warden takes no damage, the tip line counts down, won by taps
// after round 4: "You held on!", then its scene); Rook-7 in Lab Camp with The Quiet Room on the board; Lab 1 (Bram's
// Warden hint); the Hush Warden (body centred and big with 3 parts, Shielded, the Quiet Pulse badge, the Caretaker
// Pass in the item menu, Hushed turns the Tech button off) beaten by taps; the end screen "Chapter 4 cleared" with
// "The cold moon is next" and a Chapter 5 button; Joss in Lab Camp after. 320 x 568: Lab Camp, a fight with 5 heroes,
// the Warden and the hold-out fit with no sideways scroll and no text under 12 px. 0 outside requests, no page errors.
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
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-ch4');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
// A chapter 3 save at the end screen, cleared by the bots.
function ch3State() {
  const st = Sim3.run(4, {}).st;
  st.dgs.c3_wreck = { boss: true }; st.done = true; st.screen = 'end'; st.pending = null; st.dg = null; st.fight = null;
  return st;
}
// A chapter 4 save after Rook-7 joins and the pod, Lv lv with chapter 4 shop gear, on the route map at place `at`.
function labState(lv, at) {
  const st = ch3State();
  RPG.nextChapter(D, st);
  ['c4_intro', 'c4_door', 'c4_boot', 'c4_pod'].forEach((s) => RPG.sceneEnd(D, st, s));
  for (const h of st.party) st.heroes[h].lv = lv;
  st.heroes.kip.gear = { weapon: 'c4_ionblaster', armor: 'c4_labcoat', charm: 'frostlens' };
  st.heroes.bex.gear = { weapon: 'c4_rootfists', armor: 'c4_rootmail', charm: 'c3_brineboots' };
  st.heroes.lumo.gear = { weapon: 'c4_glowstaff', armor: 'c3_robe', charm: 'c3_pearlcharm' };
  st.heroes.oda.gear = { weapon: 'c4_labwrench', armor: 'c3_saltmail', charm: 'pumpgear' };
  st.items.c4_labgel = 3; st.done = false; st.screen = 'route';
  ['c4_p1', 'c4_p3', 'c4_p4', 'c4_p7', 'c4_p9', 'c4_p10', 'c4_p11', 'c4_p13', 'c4_p15'].forEach((p) => { st.map.seen[p] = true; });
  st.map.at = at || 'c4_p15';
  RPG.rest(D, st);
  return st;
}
function wardenState(lv) {
  const st = labState(lv, 'c4_p24');
  ['c4_doors', 'c4_arm', 'c4_warden'].forEach((s) => RPG.sceneEnd(D, st, s));
  st.items.c4_pass = 1;
  st.screen = 'dungeon';
  RPG.dgEnter(D, st, 'c4_lab1');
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
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  let rounds = 0;
  async function reorder(p, want) {
    for (let k = 0; k < 16; k++) {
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
    if (await scr(p) === 'loot') { const t = await p.textContent('[data-scr="loot"]'); await p.click('#lt-ok'); return t.includes('held on') ? 'held' : 'win'; }
    return 'lose';
  }
  async function walk(p, pid) { await p.click(`[data-place="${pid}"]`); await p.click('#mp-go'); }
  async function talk(p, key) { await p.click(`[data-npc="${key}"]`); await p.waitForSelector('.tk'); let t = ''; for (let k = 0; k < 12; k++) { t += ' ' + await p.textContent('#tk-text'); if (!(await p.$('#tk-next'))) break; await p.click('#tk-next'); } return t; }
  const coreBox = (p) => p.evaluate(() => {
    const s = document.querySelector('#fg-stage').getBoundingClientRect(), c = document.querySelector('.fg-foe.core').getBoundingClientRect();
    return { off: Math.abs((c.left + c.width / 2) - (s.left + s.width / 2)) / s.width, share: c.width / s.width, inside: c.left >= s.left - 1 && c.right <= s.right + 1 };
  });

  try {
    // ---- 390: the hand-off, the map, Lab Camp, Lab 0 ----
    {
      const { context, page } = await newPage(390, 844, RPG.saveText(ch3State()));
      check(await scr(page) === 'end' && (await page.textContent('[data-scr="end"]')).includes('The Buried Lab is next'), 'Continue: the chapter 3 end screen says the Buried Lab is next');
      check(/Chapter 4/.test(await page.textContent('#end-next')), 'a Chapter 4 button on an old chapter 3 save');
      await page.click('#end-next');
      check(await scr(page) === 'story', 'Chapter 4: the opening scene');
      await page.click('#st-skip');
      let st = await S(page);
      check(await scr(page) === 'route' && st.map.id === 'ch4' && st.ch === 4, 'the save moved to the chapter 4 map');
      check((await page.textContent('[data-scr="route"] .rp-title')).includes('Lab Road') && (await page.textContent('[data-scr="route"] .rp-sub')).includes('Board 1 of 2 · Buried Lab'), 'map title: Lab Road, board 1 of 2 of the Buried Lab');
      check(st.book.icegale && st.heroes.lumo.lv >= 14, 'the chapter 3 book and levels came along');
      await shot(page, 'ch4-route-390');
      await walk(page, 'c4_p1');
      check(await scr(page) === 'fight' && (await S(page)).fight.bg === 'lab', 'Buried Lab fight (lab stage)');
      await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      await shot(page, 'ch4-fight-390');
      check(await fight(page) === 'win', 'the first Buried Lab fight is won');
      await walk(page, 'c4_p3');
      if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
      st = await S(page);
      check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'c4_labcamp', 'Lab Camp is walkable');
      const people = await page.$$eval('[data-npc]', (xs) => xs.map((x) => x.getAttribute('data-npc')));
      check(people.includes('moss') && people.includes('tik') && !people.includes('rook') && !people.includes('joss'), 'Camp Yard: Moss and Tik; no Rook-7 or Joss yet (' + people.join() + ')');
      await shot(page, 'ch4-town-390');
      await page.evaluate(() => RPGUI.show('place', { kind: 'jobs', back: 'dungeon' }));
      const board = await page.textContent('[data-scr="place"]');
      check(/Dad's Notebook/.test(board) && !/Quiet Room|Pod Check/.test(board), 'Job Board: only Dad\'s Notebook before Rook-7 joins');
      // Lab 0: Fay at the door, the Sleepy Bot
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPG.dgEnter(RPGUI.D, S, 'c4_lab0'); RPGUI.show('dungeon'); });
      const fay = await talk(page, 'fay');
      check(/Snap/.test(fay) && /four rounds/.test(fay), 'Fay at the Lab 0 door: machines hate Snap, hold the doors four rounds');
      await page.evaluate(() => { RPGUI.talkEnd(); const S = RPGUI.S; S.dg.room = 2; S.dg.x = 4; S.dg.y = 2; RPGUI.show('dungeon'); });
      const nap = await talk(page, 'napbot');
      st = await S(page);
      check(st.book.naptime && /Nap Time is in the Combo Book/.test(nap), 'the Sleepy Bot: Nap Time goes in the Combo Book');
      await context.close();
    }

    // ---- 390: Rook-7, Lamp, the hold-out ----
    {
      const ls = labState(16), { context, page } = await newPage(390, 844, RPG.saveText(ls));
      let st = await S(page);
      check(st.party.join() === 'kip,oda,bex,lumo,rook' && st.heroes.rook && st.flags.c4_rookjoin, 'Rook-7 joins: 5 heroes');
      check(await page.$('#mp-light') && /Lamp/.test(await page.textContent('#mp-light')), 'Lamp button on the map (Oda, Lv 16)');
      const before = await page.$$eval('[data-look="unknown"]', (xs) => xs.length);
      await page.click('#mp-light');
      const after = await page.$$eval('[data-look="unknown"]', (xs) => xs.length);
      check(before > 0 && after === 0 && !(await page.$('#mp-light')), 'Lamp: every white circle in view shows what it holds (' + before + ' -> 0), once a board');
      await shot(page, 'ch4-lamp-390');
      await walk(page, 'c4_p16');
      check(await scr(page) === 'fight' && (await S(page)).fight.b.boss === 'c4_holdout', 'the Pod Hall doors: the hold-out');
      await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      check(/doors close in 4 rounds/.test(await page.textContent('#fg-tip')), 'hold-out tip: the doors close in 4 rounds');
      check(!(await page.$('[data-act="run"]')), 'no Run in the hold-out');
      await shot(page, 'ch4-holdout-390');
      await tapRound(page);
      st = await S(page);
      const w = st.fight.b.foes.find((f) => f.id === 'c4_hwarden');
      check(w.hp === w.max && /doors close in 3 rounds/.test(await page.textContent('#fg-tip')), 'the Warden behind the doors takes no damage; 3 rounds left');
      check(await fight(page) === 'held', 'the hold-out ends after round 4: "You held on!"');
      check(await scr(page) === 'story', 'its scene plays after');
      await page.click('#st-skip');
      st = await S(page);
      check(await scr(page) === 'route' && st.map.won.c4_p16 && st.seen.c4_doors && st.party.every((h) => !st.heroes[h].down), 'back on the map, nobody down');
      await page.evaluate(() => { const S = RPGUI.S; RPG.townEnter(RPGUI.D, S, 'c4_labcamp'); RPGUI.show('dungeon'); });
      const people = await page.$$eval('[data-npc]', (xs) => xs.map((x) => x.getAttribute('data-npc')));
      check(people.includes('rook') && !people.includes('joss'), 'Lab Camp: Rook-7 is there now, Joss not yet');
      await page.evaluate(() => RPGUI.show('place', { kind: 'jobs', back: 'dungeon' }));
      check(/The Quiet Room/.test(await page.textContent('[data-scr="place"]')), 'Job Board: The Quiet Room is up');
      await context.close();
    }

    // ---- 390: Lab 1 and the Hush Warden ----
    {
      const ws = wardenState(20), { context, page } = await newPage(390, 844, RPG.saveText(ws));   // Lv 20: this checks the flow; balance is the sim's job
      check(await scr(page) === 'dungeon', 'Lab 1');
      const bram = await talk(page, 'bram');
      check(/Shield Core/.test(bram) && /Rust Breaker/.test(bram) && /Quiet Pulse/.test(bram), 'Bram at the Lab 1 door: the Warden hint');
      await page.evaluate(() => { RPGUI.talkEnd(); const S = RPGUI.S; S.dg.room = 3; S.dg.x = 4; S.dg.y = 2; RPGUI.fight('c4_g_warden', { kind: 'boss', after: 'c4_dad' }, 'lab'); });
      await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1');
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.share > 0.3 && cb.inside, 'Warden: the body in the middle, big (' + cb.off.toFixed(2) + ', ' + cb.share.toFixed(2) + ')');
      check(await page.$$eval('.fg-foe', (xs) => xs.length) === 4 && await page.$$eval('.fg-pc', (xs) => xs.length) === 5, 'Warden: 4 parts, 5 heroes');
      check(/Shielded/.test(await page.textContent('.fg-foe.core')), 'the body shows Shielded');
      await shot(page, 'ch4-warden-390');
      await page.evaluate(() => { RPGUI.S.fight.b.round = 2; RPGUI.show('fight'); });
      check(/Quiet Pulse in 3/.test(await page.textContent('#fg-cd')), 'Quiet Pulse countdown badge');
      await page.click('[data-slot="kip"]'); await page.click('[data-act="item"]');
      check(!!(await page.$('[data-item="c4_pass"]')), 'the Caretaker Pass is in the item menu');
      // RPG-RULES 2: each item says what it does; ? opens its full text
      check(/Break the shield/.test(await page.textContent('[data-item="c4_pass"] .it-line')), 'the Pass says what it does: ' + await page.textContent('[data-item="c4_pass"] .it-line'));
      await page.click('[data-iteminfo="c4_pass"]');
      check(!!(await page.$('#fg-itcard')) && (await page.textContent('#fg-itcard')).length > 20, 'the ? card shows the full item text');
      await shot(page, 'ch4-items-390');
      await page.click('[data-iteminfo="c4_pass"]');
      check(!(await page.$('#fg-itcard')), 'tap ? again: the card closes');
      await page.evaluate(() => { const b = RPGUI.S.fight.b; b.round = 1; b.hs.lumo.hush = 2; RPGUI.show('fight'); });
      await page.click('[data-slot="lumo"]');
      check(await page.$eval('[data-act="tech"]', (x) => x.disabled && /Hushed/.test(x.textContent)), 'Hushed: the Tech button is off');
      await page.evaluate(() => { const b = RPGUI.S.fight.b; b.hs.lumo.hush = 0; RPGUI.show('fight'); });
      let res = await fight(page, { pass: true });
      for (let t = 1; t < 4 && res !== 'win'; t++) {
        await page.evaluate(() => { const S = RPGUI.S; RPG.rest(RPGUI.D, S); RPGUI.fight('c4_g_warden', { kind: 'boss', after: 'c4_dad' }, 'lab'); });
        res = await fight(page, { pass: true });
      }
      check(res === 'win', 'the Hush Warden is beaten (' + rounds + ' rounds tapped so far)');
      if (res === 'win') {
        if (await scr(page) === 'story') await page.click('#st-skip');
        const st = await S(page), endTxt = await page.textContent('[data-scr="end"]');
        check(await scr(page) === 'end' && endTxt.includes('Chapter 4 cleared') && endTxt.includes('The cold moon is next'), 'end screen: Chapter 4 cleared, the cold moon is next');
        check(st.flags.ch4done && /Chapter 5/.test(await page.textContent('#end-next')), 'ch4done; a Chapter 5 button');
        await shot(page, 'ch4-end-390');
        await page.evaluate(() => { const S = RPGUI.S; S.done = false; RPG.townEnter(RPGUI.D, S, 'c4_labcamp'); RPGUI.show('dungeon'); });
        check((await page.$$eval('[data-npc]', (xs) => xs.map((x) => x.getAttribute('data-npc')))).includes('joss'), 'Joss is in Lab Camp after the Warden');
      }
      await context.close();
    }

    // ---- 320 x 568 ----
    {
      const ws = wardenState(18), { context, page } = await newPage(320, 568, RPG.saveText(ws));
      await page.evaluate(() => { const S = RPGUI.S; RPG.dgLeave(RPGUI.D, S); RPG.townEnter(RPGUI.D, S, 'c4_labcamp'); RPGUI.show('dungeon'); });
      check(await noSide(page) && await small(page) === 0, '320: Lab Camp, no sideways scroll, no text under 12 px');
      await shot(page, 'ch4-town-320');
      await page.evaluate(() => RPGUI.fight('c4_g_l1b', { kind: 'place', place: 'c4_p22' }, 'lab'));
      check(await page.$$eval('.fg-pc', (xs) => xs.length) === 5 && await noSide(page) && await small(page) === 0, '320: fight with 5 heroes fits');
      await shot(page, 'ch4-fight-320');
      await page.evaluate(() => RPGUI.fight('c4_g_warden', { kind: 'boss', after: 'c4_dad' }, 'lab'));
      const cb = await coreBox(page);
      check(cb.off < 0.06 && cb.inside && await noSide(page) && await small(page) === 0, '320: Warden row fits, body centred');
      await shot(page, 'ch4-warden-320');
      await page.evaluate(() => RPGUI.fight('c4_g_hold', { kind: 'place', place: 'c4_p16' }, 'lab'));
      check(await noSide(page) && await small(page) === 0 && !!(await page.$('#fg-tip')), '320: hold-out fits with its tip');
      await shot(page, 'ch4-holdout-320');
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
    console.log(`e2e-rpg-star-ch4: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
