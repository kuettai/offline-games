// Browser test for Pip Ember & Ribbon (games/pipribbon/), chapters 1-7. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-ribbon.js [outDir]
// 390 x 844: a new game (the opening scene), the Ember Pass map, a fight with Knot pips and '?' weak icons, Ember Cut
// cuts a Knot (and finds the weak kind), the Steps picker ("1 Step: 2 hits") puts an extra Hit on the slot, the fight is
// won; Millbrook: Read on Wick works (rank 1), Sella shows "rank 2" (too low); the Chain Hound beaten, the after scene,
// "Chapter 1 cleared!" with a Chapter 2 button; chapter 2 (Lila alone, Lv 1); Pell: Charm on Tam brings a cheer; the
// Lantern Eel beaten; "Chapter 2 cleared!" with a Chapter 3 button; chapter 3 (Soren back, Dob joins on the road);
// Big Moss, the mid boss on the map, goes back to the route (row 4.3); Hunter Thorne, the split (Soren away),
// "Chapter 3 cleared!"; chapter 4 (Soren alone, Bram joins), the Lantern Stag, a mid boss in its own dungeon, goes back
// to the route (row 4.3); The Shade, "Chapter 4 cleared!"; chapter 5 (Lila and Dob, +1500 gold), the Stagehand
// (mid-boss dungeon, back to the route), the Gilded Puppet, "Chapter 5 cleared!"; chapter 6 (all four at Lv 16), the
// War Tortoise (mid-boss dungeon, back to the route), General Hask, "Chapter 6 cleared!"; chapter 7: the Twin Gate
// Knights (mid-boss dungeon), Varek then the Shade Storm (the between scene mid-fight, the Queen joins), the ending
// scenes, The End and the credits (no "More chapters soon!"), Keep playing back to the ch7 map (optional bosses open). 320 x 640: map, town, fight with the Steps picker: no
// sideways scroll, no text under 12 px. 320 x 568 and 390 x 664 with 4 heroes (tests/e2e-rpg-fit.js): GO and every move
// button on screen, the tip off the foe art. 0 outside requests, no page errors, no console errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const { fightFit } = require('./e2e-rpg-fit');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/ribbon/index.js').data;
const Bot = require('../tools/rpg-ribbon-bot.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-ribbon');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipribbon/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await skipCuts(context);   // cut-scenes: tools/rpg-ribbon-shots.js
    context.on('request', (r) => requested.add(r.url()));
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
  const idle = (p) => p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0');
  const rnd = RPG.rng(+(process.env.E2E_SEED || 7));
  let rounds = 0;

  async function pick(p, hero, a) {
    await p.click(`[data-slot="${hero}"]`);
    if (a.steps && await p.$(`[data-step="steps:${a.steps}"]:not([disabled])`)) await p.click(`[data-step="steps:${a.steps}"]`);
    else if (a.surge && await p.$(`[data-step="surge:${a.surge}"]:not([disabled])`)) await p.click(`[data-step="surge:${a.surge}"]`);
    if (a.type === 'tech' || a.type === 'skill') { await p.click(`[data-act="${a.type}"]`); await p.click(`[data-tech="${a.tech}"]`); }
    else if (a.type === 'item') { await p.click('[data-act="item"]'); await p.click(`[data-item="${a.item}"]`); }
    else await p.click(`[data-act="${a.type}"]`);
    if (await p.$('.fg-foe.tgt')) await p.click(`[data-foe="${a.target}"]`);
    else if (await p.$('.fg-pc.tgt')) await p.click(`[data-pc="${a.target}"]`);
  }
  async function tapRound(p) {
    const st = await S(p), b = st.fight.b;
    const orders = Bot.pickSmart(D, st, b, {}, rnd);
    for (const o of orders) await pick(p, o.hero, o.act);
    await p.click('#fg-go');
    rounds++;
    await idle(p);
  }
  let formSeen = 0, queenIn = false;   // a boss in forms: its between scene plays mid-fight (engine/forms.js)
  async function fight(p) {
    let n = 0;
    while (n++ < 120) {
      const sc = await scr(p);
      if (sc === 'fight') { await tapRound(p); if (!queenIn) queenIn = await p.evaluate(() => !!(RPGUI.S.fight && RPGUI.S.party.includes('queen'))); continue; }
      if (sc === 'story' && await p.evaluate(() => !!RPGUI.S.fight)) { formSeen++; await p.click('#st-skip'); continue; }
      break;
    }
    if (await scr(p) === 'loot') { await p.click('#lt-ok'); return 'win'; }
    return 'lose';
  }
  async function walk(p, pid) { await settle(p); await p.click(`[data-place="${pid}"]`); await p.click('#mp-go'); }
  // back to the route map from a loot or place panel
  async function settle(p) {
    for (let k = 0; k < 3; k++) {
      const s = await scr(p);
      if (s === 'loot' && await p.$('#lt-ok')) await p.click('#lt-ok');
      else if (s === 'place' && await p.$('#pl-map')) await p.click('#pl-map');
      else return;
    }
  }
  async function skipStory(p) { for (let k = 0; k < 4 && await scr(p) === 'story'; k++) await p.click('#st-skip'); }
  async function tile(p, x, y) {
    const box = await p.$eval('#dg-svg', (s) => { const r = s.getBoundingClientRect(), v = s.viewBox.baseVal; return { x: r.left, y: r.top, w: r.width, h: r.height, W: v.width / 40, H: v.height / 40 }; });
    await p.mouse.click(box.x + (x + 0.5) * box.w / box.W, box.y + (y + 0.5) * box.h / box.H);
  }
  async function go(p, x, y) {
    for (let k = 0; k < 14; k++) {
      await tile(p, x, y);
      await p.waitForFunction(() => !RPGUI.screens.dungeon.busy());
      if (await scr(p) !== 'dungeon') return scr(p);
      if (await p.$('.tk')) return 'talk';
      const g = (await S(p)).dg;
      if (Math.abs(g.x - x) + Math.abs(g.y - y) <= 1) return 'ok';
    }
    return 'stuck';
  }
  async function talkToEnd(p) { while (await p.$('#tk-next')) await p.click('#tk-next'); }
  // The chapter boss through the ui at a set level: enter its dungeon, fight (retry like a player), the after scene.
  async function boss(p, dg, lv) {
    await p.evaluate(([dg, lv]) => {
      const S = RPGUI.S, D = RPGUI.D; S.dg = null;
      S.party.forEach((h) => { S.heroes[h].lv = lv; });
      RPG.rest(D, S); RPG.dgEnter(D, S, dg);
      const R = D.dungeons[dg].rooms.find((r) => r.boss); S.dg.room = D.dungeons[dg].rooms.indexOf(R);
      RPGUI.save(); RPGUI.fight(R.boss.group, { kind: 'boss', after: R.boss.after }, D.dungeons[dg].bg);
    }, [dg, lv]);
    let res = await fight(p);
    for (let t = 1; t < 5 && res !== 'win'; t++) {
      await p.evaluate((dg) => { const S = RPGUI.S, D = RPGUI.D, R = D.dungeons[dg].rooms.find((r) => r.boss); RPG.rest(D, S); RPG.dgEnter(D, S, dg); S.dg.room = D.dungeons[dg].rooms.indexOf(R); RPGUI.fight(R.boss.group, { kind: 'boss', after: R.boss.after }, D.dungeons[dg].bg); }, dg);
      res = await fight(p);
    }
    return res;
  }

  try {
    // ---- 390: chapter 1 ----
    const { context, page } = await newPage(390, 844);
    await page.goto(GAME);
    await page.waitForSelector('#t-new');
    check((await page.textContent('[data-scr="title"]')).includes('Pip Ember & Ribbon'), 'title screen');
    check(await page.evaluate(() => document.documentElement.classList.contains('rpg2')), 'the dusk look: html.rpg2');
    await page.click('#t-new');
    check(await scr(page) === 'story', 'new game: the opening scene');
    await skipStory(page);
    let st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch1' && st.party.join() === 'soren', 'the Ember Pass map, Soren alone');
    check(await noSide(page), '390: map, no sideways scroll');
    await shot(page, 'ch1-route-390');
    await walk(page, 'p1');
    await skipStory(page);
    await walk(page, 'p2');
    check(await scr(page) === 'fight', 'Guard hall: a fight');
    await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
    const knotSum = (p) => p.$$eval('.fg-kp .fg-kn', (x) => x.reduce((s, e) => s + +e.getAttribute('data-left'), 0));
    check(await knotSum(page) === 4 && await page.$$eval('.fg-kp .fg-weak.q', (x) => x.length) === 4, 'two Husk Soldiers: a Knot badge of 2 each, weak kinds show ?');
    check(await page.$('#fg-learn') !== null && (await page.textContent('#fg-learn')).includes('UNDONE'), 'the first fight: the Knots / Undone / Steps tip');
    check(await page.$$eval('[data-act="hit"] .fg-ki', (x) => x.length) === 1, 'Hit shows its weapon kind icon');
    check(await page.$$eval('.fg-pc .fg-sp.on', (x) => x.length) === 1, 'the party card: 1 Step pip lit');
    check((await page.textContent('.fg-steps')).includes('Steps 1'), 'the Steps picker: Steps 1');
    st = await S(page);
    const husk = st.fight.b.foes[0];
    await pick(page, 'soren', { type: 'tech', tech: 'embercut', target: husk.uid });
    await page.click('#fg-go'); rounds++; await idle(page);
    check(!(await page.$('#fg-learn')) && !(await S(page)).flags.tipKnots, 'round 2 of the first fight: the tip is put away after the first tap, not yet marked seen');
    st = await S(page);
    let h1 = st.fight && st.fight.b.foes[0];
    check(st.weak && st.weak.c1_husk && st.weak.c1_husk.includes('ember') && (!h1 || h1.down || h1.knots === 1 || h1.undone > 0), 'Ember Cut cuts a Knot and finds Ember (saved)');
    if (await scr(page) === 'fight') {
      check(await page.$$eval('.fg-kp .fg-weak.k-ember .fg-ki', (x) => x.length) >= 1, 'the found weak kind shows its icon');
      if ((await S(page)).fight.b.foes.filter((f) => !f.down).length > 1) {
        await page.click('[data-slot="soren"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="embercut"]');
        check(await page.$$eval('.fg-foe.tgt.wk', (x) => x.length) >= 1, 'picking a target for Ember Cut: the foes known weak to Ember say Weak!');
        await page.click('#fg-reset');
      }
      check(await page.$('[data-step="steps:1"]:not([disabled])') !== null, 'a round later: 2 Steps, 1 can be spent');
      await page.click('[data-slot="soren"]');
      await page.click('[data-step="steps:1"]');
      check((await page.textContent('.fg-steps-w')).includes('1 Step: 2 hits'), 'the card says "1 Step: 2 hits"');
      await page.click('[data-act="hit"]');
      if (await page.$('.fg-foe.tgt')) await page.click('.fg-foe.tgt');
      check((await page.textContent('.fg-slot[data-slot="soren"]')).includes('Hit +1 Step'), 'the strip slot says Hit +1 Step');
      await shot(page, 'ch1-fight-390');
      check(await small(page) === 0, '390: fight, no text under 12 px');
      await page.click('#fg-go'); rounds++; await idle(page);
      const ev = await page.evaluate(() => RPGUI.S.fight ? RPGUI.S.fight.b.log : []);
      check(!(await S(page)).fight || ev.filter((e) => e.t === 'hit' && e.hero === 'soren').length === 2 || ev.some((e) => e.t === 'steps'), '1 Step: two Hits this round');
    }
    check(await fight(page) === 'win' || await scr(page) === 'route', 'the Guard hall fight is won');
    check((await S(page)).flags.tipKnots === true, 'the first fight ended: the tip is marked seen (saved) without Got it');
    // ---- Millbrook ----
    await walk(page, 'p4');
    await walk(page, 'p7');
    if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
    st = await S(page);
    check(await scr(page) === 'dungeon' && st.dg && st.dg.town && st.dg.id === 'c1_millbrook', 'Millbrook is walkable');
    check(await go(page, 2, 6) === 'talk', 'walk up to Wick: he talks');
    await talkToEnd(page);
    check(/Read · rank 1/.test(await page.textContent('#dg-talk')), 'Wick has a Read badge, rank 1');
    await shot(page, 'ch1-town-390');
    await page.click('[data-move="read"]');
    check((await page.textContent('#tk-text')).includes('Crows?') && (await S(page)).flags.c1_wickread, 'Read works: his secret, and its flag');
    await page.click('#tk-bye');
    check(await go(page, 8, 5) === 'talk', 'walk up to Sella');
    await talkToEnd(page);
    check(await page.$('[data-move="read"].low') !== null && /rank 2/.test(await page.textContent('#dg-talk')), 'Sella: Read rank 2, too high for now');
    await page.click('[data-move="read"]');
    check((await page.textContent('#tk-text')).includes('Come back stronger (rank 2)'), 'a fail: "Come back stronger (rank 2)"');
    await page.click('#tk-bye');
    // Challenge Brin: a duel, Soren alone, no Run; win or lose, back in Millbrook
    check(await go(page, 8, 8) === 'talk', 'walk up to Brin');
    await talkToEnd(page);
    await page.click('[data-move="challenge"]');
    check(await scr(page) === 'fight' && !(await page.$('[data-act="run"]')), 'Challenge: a duel with Brin, no Run');
    const duel = await fight(page);
    if (await scr(page) === 'loot') await page.click('#lt-ok');
    st = await S(page);
    check(await scr(page) === 'dungeon' && st.dg && st.dg.id === 'c1_millbrook' && st.party.join() === 'soren' && (duel === 'win' ? st.flags.c1_brinwon : st.heroes.soren.hp === RPG.heroStats(D, st, 'soren').hp), 'after the duel (' + duel + '): back in Millbrook' + (duel === 'win' ? ', Brin\'s gift' : ', full HP'));
    check(await noSide(page), '390: town, no sideways scroll');
    // ---- the Chain Hound and the end of chapter 1 ----
    check(await boss(page, 'c1_bridge', 6) === 'win', 'the Chain Hound is beaten (' + rounds + ' rounds tapped so far)');
    check(await scr(page) === 'story', 'the after scene plays');
    await skipStory(page);
    let endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 1 cleared!') && !endTxt.includes('More chapters soon'), 'end screen: Chapter 1 cleared!');
    check(/Chapter 2/.test(await page.textContent('#end-next')), 'a Chapter 2 button');
    check(await page.evaluate(() => JSON.stringify(localStorage).includes('pipribbon')), 'Stats: a chapter cleared is recorded (onChapterEnd)');
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch2' && st.party.join() === 'lila' && st.heroes.lila.lv === 1 && st.heroes.soren.away, 'chapter 2: Lila alone at Lv 1, Soren away');
    // ---- Pell: Charm on Tam ----
    await walk(page, 'q1');
    await skipStory(page);
    await walk(page, 'q2');
    if (await scr(page) !== 'dungeon' && await page.$('#mp-open')) await page.click('#mp-open');
    check(await scr(page) === 'dungeon' && (await S(page)).dg.id === 'c2_pell', 'Pell is walkable');
    check(await go(page, 2, 6) === 'talk', 'walk up to Tam');
    await talkToEnd(page);
    await page.click('[data-move="charm"]');
    st = await S(page);
    check(st.cheer === 'tam' && (await page.textContent('#tk-text')).includes('cheers for you'), 'Charm on Tam: Tam cheers for Lila');
    await page.click('#tk-bye');
    await shot(page, 'ch2-town-390');
    // ---- the Lantern Eel and the end of chapter 2 ----
    check(await boss(page, 'c2_seacave', 6) === 'win', 'the Lantern Eel is beaten');
    await skipStory(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 2 cleared!') && !(await page.$('#end-more')), 'end screen: Chapter 2 cleared!');
    check(/Chapter 3/.test(await page.textContent('#end-next')), 'a Chapter 3 button');
    await shot(page, 'ch2-end-390');
    // ---- chapter 3: the Coast Road ----
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch3' && st.party.join() === 'soren,lila' && st.heroes.soren.lv >= 6 && !st.heroes.soren.away, 'chapter 3: Soren and Lila at Lv 6, Soren back');
    await walk(page, 's1');
    await skipStory(page);
    st = await S(page);
    check(st.party.join() === 'soren,lila,dob' && st.heroes.dob.lv >= 6, 'the coast road scene: Dob joins');
    // Big Moss is a mid boss on the map: winning goes back to the route, not to the end screen (row 4.3)
    await page.evaluate(() => {
      const S = RPGUI.S, D = RPGUI.D; S.party.forEach((h) => { S.heroes[h].lv = 9; }); RPG.rest(D, S);
      S.map.at = 's11'; RPGUI.save(); RPGUI.fight('c3_g_moss', { kind: 'place', place: 's11' }, D.maps.ch3.bg);
    });
    check((await page.textContent('[data-scr="fight"] .rp-top')).includes('Big Moss'), 'Big Moss: a boss fight on the route map');
    let moss = await fight(page);
    for (let t = 1; t < 4 && moss !== 'win'; t++) { await page.evaluate(() => { RPG.rest(RPGUI.D, RPGUI.S); RPGUI.fight('c3_g_moss', { kind: 'place', place: 's11' }, RPGUI.D.maps.ch3.bg); }); moss = await fight(page); }
    await settle(page);
    st = await S(page);
    check(moss === 'win' && await scr(page) === 'route' && !st.done && st.map.won.s11, 'Big Moss beaten: back on the route map, the chapter goes on');
    // ---- Hunter Thorne and the end of chapter 3 ----
    check(await boss(page, 'c3_alley', 11) === 'win', 'Hunter Thorne is beaten');
    await skipStory(page);
    st = await S(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 3 cleared!') && !(await page.$('#end-more')), 'end screen: Chapter 3 cleared!');
    check(st.heroes.soren.away && st.party.join() === 'lila,dob' && st.flags.c3done, 'the split: Soren steps away, Lila and Dob stay');
    check(/Chapter 4/.test(await page.textContent('#end-next')), 'a Chapter 4 button');
    await shot(page, 'ch3-end-390');
    // ---- chapter 4: the Shade Wood (Soren's road) ----
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch4' && st.party.join() === 'soren' && st.heroes.soren.lv >= 11 && st.heroes.lila.away && st.heroes.dob.away, 'chapter 4: Soren alone at Lv 11, Lila and Dob away');
    await page.evaluate(() => { const S = RPGUI.S; RPG.sceneEnd(RPGUI.D, S, 'c4_meet'); RPGUI.save(); RPGUI.show('route'); });
    check((await S(page)).party.join() === 'soren,bram', 'the exile camp: Bram joins');
    // the Lantern Stag is a mid boss in its own dungeon: winning plays its scene and goes back to the route (row 4.3)
    check(await boss(page, 'c4_glade', 17) === 'win', 'the Lantern Stag is beaten');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && !st.done && !st.dg && st.dgs.c4_glade.boss && st.map.id === 'ch4', 'a mid boss in a dungeon: back on the route map, the chapter goes on');
    await shot(page, 'ch4-route-390');
    // ---- The Shade and the end of chapter 4 ----
    check(await boss(page, 'c4_shrine', 18) === 'win', 'The Shade is calmed');
    await skipStory(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 4 cleared!') && !(await page.$('#end-more')), 'end screen: Chapter 4 cleared!');
    check(/Chapter 5/.test(await page.textContent('#end-next')), 'a Chapter 5 button');
    await shot(page, 'ch4-end-390');
    // ---- chapter 5: Star of Bellmarch (Lila's road) ----
    const gold4 = (await S(page)).gold;
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch5' && st.party.join() === 'lila,dob' && st.heroes.lila.lv >= 11 && st.heroes.soren.away && st.heroes.bram.away, 'chapter 5: Lila and Dob at Lv 11, Soren and Bram away');
    check(st.gold === gold4 + 1500, 'the opening scene: Ostra\'s signing fee, +1500 gold');
    check(await boss(page, 'c5_backstage', 17) === 'win', 'the Runaway Stagehand is beaten');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && !st.done && !st.dg && st.dgs.c5_backstage.boss, 'the Stagehand (a mid-boss dungeon): back on the route map');
    check(await boss(page, 'c5_grandstage', 18) === 'win', 'the Gilded Puppet is beaten');
    await skipStory(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 5 cleared!') && !(await page.$('#end-more')), 'end screen: Chapter 5 cleared!');
    check(/Chapter 6/.test(await page.textContent('#end-next')), 'a Chapter 6 button');
    await shot(page, 'ch5-end-390');
    // ---- chapter 6: War Drums (all four together) ----
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch6' && st.party.join() === 'soren,lila,dob,bram' && st.party.every((h) => st.heroes[h].lv >= 16 && !st.heroes[h].away), 'chapter 6: all four together at Lv 16');
    check(await noSide(page), '390: the chapter 6 map, no sideways scroll');
    check(await boss(page, 'c6_thornfield', 21) === 'win', 'the War Tortoise is beaten');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && !st.done && !st.dg && st.dgs.c6_thornfield.boss, 'Thornfield (a mid-boss dungeon): back on the route map');
    check(await boss(page, 'c6_front', 22) === 'win', 'General Hask lays down his spear');
    await skipStory(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('Chapter 6 cleared!') && !(await page.$('#end-more')), 'end screen: Chapter 6 cleared!');
    check(/Chapter 7/.test(await page.textContent('#end-next')), 'a Chapter 7 button');
    await shot(page, 'ch6-end-390');
    // ---- chapter 7: the Last Stage ----
    await page.click('#end-next');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch7' && st.party.join() === 'soren,lila,dob,bram' && st.party.every((h) => st.heroes[h].lv >= 21), 'chapter 7: all four at Lv 21, back in Cinder Vale');
    check(await boss(page, 'c7_lowkeep', 25) === 'win', 'the Twin Gate Knights are beaten');
    await skipStory(page);
    st = await S(page);
    check(await scr(page) === 'route' && !st.done && !st.dg && st.dgs.c7_lowkeep.boss, 'the low keep (a mid-boss dungeon): back on the route map');
    check(await boss(page, 'c7_highkeep', 27) === 'win', 'Varek, then the Shade Storm: won');
    check(formSeen >= 1 && queenIn, 'form 2: its scene plays mid-fight and the Queen joins (' + formSeen + ' between scenes)');
    for (let k = 0; k < 8 && await scr(page) === 'story'; k++) await page.click('#st-skip');   // the ending, scene by scene
    st = await S(page);
    endTxt = await page.textContent('[data-scr="end"]');
    check(await scr(page) === 'end' && endTxt.includes('The End') && st.flags.c7done, 'the ending scenes play, then The End');
    check(await page.$('#end-credits') !== null && (await page.textContent('#end-credits')).includes('Thank you for playing!') && !(await page.$('#end-more')), 'the credits roll; no "More chapters soon!"');
    check(!(await page.$('#end-next')) && await page.$('#end-new') !== null, 'no next chapter; Start again');
    await shot(page, 'ch7-end-390');
    // after the credits the ch7 map stays open: the optional bosses can still be fought (row 4.7)
    await page.click('#end-map');
    st = await S(page);
    check(await scr(page) === 'route' && st.map.id === 'ch7' && !st.dgs.c7_seacave && !st.dgs.c7_forge, 'Keep playing: the chapter 7 map, the Sea Cave and the Sealed Forge still open');
    await page.reload();
    await page.click('#t-cont');
    check(await scr(page) === 'route' && (await S(page)).map.id === 'ch7', 'reload + Continue: still on the chapter 7 map');
    await context.close();

    // ---- the fight layout with four heroes (Varek, then a plain fight): moves on screen, cards on their lines ----
    async function layout(w, h) {
      const { context, page } = await newPage(w, h);
      await page.goto(GAME); await page.click('#t-new'); await skipStory(page);
      const four = (g) => page.evaluate((g) => {
        const S = RPGUI.S, D = RPGUI.D; ['lila', 'dob', 'bram'].forEach((x) => { if (S.party.indexOf(x) < 0) RPG.join(D, S, x, false); });
        S.party.forEach((x) => { S.heroes[x].lv = 24; S.heroes[x].away = false; }); RPG.rest(D, S); RPGUI.fight(g, { kind: 'place', place: 'p3' }, 'pass');
      }, g);
      const tag = w + 'x' + h;
      // the tip shows in the first fight; Got it closes it and it stays closed
      await four('c7_g_varek');
      await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
      check(await page.$('#fg-learn') !== null, tag + ': first fight ever: the tip');
      await page.click('#fg-learn-ok');
      check(!(await page.$('#fg-learn')) && (await S(page)).flags.tipKnots === true, tag + ': Got it: the tip closes, saved');
      for (const g of ['c7_g_varek', 'c6_g_pike3']) {
        await four(g);
        await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
        await page.click('[data-slot="soren"]');
        const m = await page.evaluate(() => {
          const sm = document.querySelector('.fg-pc small'), spans = [...sm.querySelectorAll(':scope > span:not(.sep)')];
          return { acts: document.querySelector('.fg-acts').getBoundingClientRect().bottom + scrollY, lines: spans.map((x) => Math.round(x.getBoundingClientRect().height)), steps: document.querySelector('.fg-steps').getBoundingClientRect().height, tip: !!document.getElementById('fg-learn') };
        });
        check(!m.tip, tag + ' ' + g + ': no tip after the first fight');
        check(m.acts <= h, tag + ' ' + g + ': the move buttons are on screen without scrolling (bottom ' + Math.round(m.acts) + ' of ' + h + ')');
        check(m.lines.length >= 2 && m.lines.every((x) => x <= 18), tag + ' ' + g + ': the first card: HP, EN, Shade each on one line (' + m.lines.join(',') + ' px)');
        if (w >= 390) check(m.steps <= 44, tag + ' ' + g + ': the Boost picker is one row (' + Math.round(m.steps) + ' px)');
        check(await noSide(page) && await small(page) === 0, tag + ' ' + g + ': no sideways scroll, no text under 12 px');
        await shot(page, 'four-' + g + '-' + tag);
      }
      // Varek Undone when his big move is due: the badge says it is off (Hask does this in real play: 14 of 100 bot fights)
      await four('c7_g_varek');
      await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
      const off = await page.evaluate(() => {
        const D = RPGUI.D, b = RPGUI.S.fight.b;
        for (let i = 0; i < 12 && RPG.bigCountdown(D, b) !== 0; i++) b.round++;
        RPG.bossLeads(D, b).forEach((f) => { f.skip = 1; f.undone = 2; f.knots = 0; });
        RPGUI.screens.fight.show();
        const e = document.querySelector('#fg-cd.off'); return e ? e.textContent : null;
      });
      check(!!off && /is off/.test(off) && /Undone/.test(off), tag + ': the big move badge while Varek is Undone: ' + off);
      await shot(page, 'bigoff-' + tag);
      await context.close();
    }
    await layout(320, 568);
    await layout(390, 844);

    // ---- 320 x 640 ----
    {
      const { context, page } = await newPage(320, 640);
      await page.goto(GAME); await page.click('#t-new'); await skipStory(page);
      check(await scr(page) === 'route' && await noSide(page), '320: map, no sideways scroll');
      await shot(page, 'ch1-route-320');
      await page.evaluate(() => { RPGUI.S.party.forEach((h) => { RPGUI.S.heroes[h].lv = 3; }); RPG.rest(RPGUI.D, RPGUI.S); RPGUI.fight('c1_g_wraithhusk', { kind: 'place', place: 'p3' }, 'pass'); });
      await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
      check(await page.$('#fg-learn') !== null, '320: the first fight: the tip');
      await page.click('[data-slot="soren"]');
      check(await page.$('.fg-steps') !== null && await page.$$eval('.fg-kp .fg-kn', (x) => x.length) >= 1 && await noSide(page), '320: fight with Knots and the Steps picker, no sideways scroll');
      check(await small(page) === 0, '320: fight, no text under 12 px');
      await shot(page, 'ch1-fight-320');
      const f320 = await fight(page);
      check((await S(page)).flags.tipKnots === true, '320: the first fight ended (' + f320 + '): the tip is marked seen (no Got it)');
      await page.evaluate(() => { RPGUI.fight('c1_g_wraithhusk', { kind: 'place', place: 'p3' }, 'pass'); });
      await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
      check(!(await page.$('#fg-learn')), '320: the next fight: no tip');
      await page.evaluate(() => { RPGUI.S.fight = null; RPG.townEnter(RPGUI.D, RPGUI.S, 'c1_millbrook'); RPGUI.save(); RPGUI.show('dungeon'); });
      check(await scr(page) === 'dungeon' && await noSide(page) && await small(page) === 0, '320: town, no sideways scroll, no small text');
      await shot(page, 'ch1-town-320');
      await context.close();
    }

    // ---- short phones, 4 heroes: GO, Repeat, Clear and every move button on screen, the tip off the art (F1) ----
    for (const [w, h] of [[320, 568], [390, 664]]) {
      const { context, page } = await newPage(w, h);
      await page.goto(GAME); await page.click('#t-new'); await skipStory(page);
      const m = await fightFit(page), tag = w + 'x' + h;
      check(m.party === 4 && m.tip && m.moves >= 5, tag + ': first fight, 4 heroes, tip up, moves and Steps (' + m.moves + ' buttons)');
      check(m.go <= h && m.off === 0 && m.under === 0, tag + ': GO, Repeat, Clear and every move button on screen (GO bottom ' + m.go + ' of ' + h + ', ' + m.off + ' off, ' + m.under + ' under GO)');
      check(m.cover === 0 && !m.side, tag + ': the tip covers no foe art, no sideways scroll');
      check(m.missed === 0, tag + ': a tap at each button centre lands on it (' + m.missed + ' missed)');
      const L = m.late;
      check(L.off === 0 && L.under === 0 && L.missed === 0 && !L.side, tag + ': round 5, 2 heroes Down, 3 statuses: every button on screen and tappable (GO bottom ' + L.go + ', ' + L.off + ' off, ' + L.under + ' under GO, ' + L.missed + ' missed)');
      check(L.cards === m.cards, tag + ': round 5: the party cards keep their height (' + m.cards + ' -> ' + L.cards + ' px)');
      await shot(page, 'fit-' + tag);
      await page.screenshot({ path: path.join(OUT, 'fit-late-' + tag + '.png') });
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++; console.log('FAIL exception', e && e.stack || e);
  } finally {
    await browser.close();
    if (server) server.kill();
    console.log(`e2e-rpg-ribbon: ${passes} pass, ${failures} fail (${rounds} fight rounds tapped)`);
    process.exit(failures ? 1 : 0);
  }
})();
