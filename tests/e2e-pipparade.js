// Browser test for Pip Parade (v1.138.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipparade.js [outDir] [shotsDir]
// A stage won and one lost through the page's own lane buttons (time moved by PQUI.advance, the bot from
// tools/pipparade-bot.js picks), resume from the save, pause, keys, 390 and 320, light and dark, reduced motion,
// 0 outside requests, 0 console errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipparade');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const BOT = fs.readFileSync(path.join(ROOT, 'tools', 'pipparade-bot.js'), 'utf8');
const WIN_SEED = 1, LOSE_SEED = 41; // 1.1 Coat Hooks with Night Light: the bot wins seed 1 and loses seed 41 (tools/pipparade-sim.js play; v1.187.0 retune)

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/pipparade/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(w, opt) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opt || {}));
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.PQUI.get())));
  const st2 = st;
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  async function fresh(page, theme) {
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }
    await page.evaluate((t) => { localStorage.removeItem('og.pipparade.v1'); localStorage.removeItem('og.stats.v1'); localStorage.setItem('og.theme.v1', t); }, theme || 'light');
    await page.reload();
    await page.addScriptTag({ content: BOT });
  }
  // v1.175.0 worlds: Home opens on the world cards; the party, skills, gear, charm and Start sit in a world's view.
  async function openW(page, w) { if (await page.isVisible('#wpick')) await page.click(`#worlds [data-w="${w || 0}"]`); }
  // Plays the fight to its end: time moves 0.5 s, then the bot's pick is clicked on the page.
  async function playOut(page) {
    for (let k = 0; k < 2400; k++) {
      await page.evaluate(() => window.PQUI.advance(0.5));
      const a = await page.evaluate(() => { const S = window.PQUI.get(); return S.phase === 'won' || S.phase === 'lost' ? { end: S.phase } : window.PQBot(S, window.PQ); });
      if (a && a.end) { await page.waitForSelector('#ov', { state: 'visible', timeout: 5000 }).catch(() => null); return a.end; } // v1.162.0: the panel waits for the last swing
      if (a && a.charm) await page.click('#b-charm');
      else if (a) await page.click(`#lane [data-i="${a.tap}"]`);
    }
    return 'timeout';
  }

  for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
    const tag = W + ' ' + theme;
    const { context, page } = await open(W);
    await fresh(page, theme);
    check(await page.textContent('header.bar h1') === 'Pip Parade' && (await page.title()).startsWith('Pip Parade'), `${tag}: the page is called Pip Parade`);
    check(await page.locator('#worlds [data-w]').count() === 5 && await page.locator('#worlds .world.locked').count() === 4, `${tag}: 5 world cards on the home, 4 locked`);
    check(await page.isHidden('#wsetup') && await page.isHidden('#b-start'), `${tag}: the world cards come first`);
    await shot(page, `pq-worlds-${theme}-${W}`);
    await page.click('#worlds [data-w="2"]');
    check(await page.isVisible('#wpick') && /locked/.test(await page.textContent('#live')), `${tag}: a locked world says what opens it`);
    await openW(page, 0);
    check(await page.locator('#stages [data-st]').count() === 5 && await page.locator('#stages .snode.boss').count() === 1, `${tag}: a world's map: 5 stages, the 5th the boss`);
    check(!(await page.isDisabled('[data-st="0"]')) && await page.isDisabled('[data-st="1"]') && await page.isDisabled('[data-st="4"]'), `${tag}: only stage 1.1 open at first`);
    check(/1\.1/.test(await page.textContent('#scard')) && await page.locator('#scard .pa').count() >= 0, `${tag}: the stage card names 1.1`);
    check(await page.locator('#charms [data-ch]').count() === 6 && await page.locator('#charms [data-ch]:not([disabled])').count() === 2, `${tag}: 6 charms, 2 open on a new save (v1.190.0 boss charms)`);
    check(!(await overflow(page)), `${tag}: home has no sideways scroll`);
    await shot(page, `pq-home-${theme}-${W}`);

    // a win, through the lane buttons
    await page.click('[data-ch="light"]');
    await page.click('#b-start');
    check(await page.isVisible('#v-game') && await page.isVisible('#scene'), `${tag}: Start opens the fight`);
    await page.evaluate((s) => { window.PQUI.manual(); window.PQUI.start(0, 'light', s); }, WIN_SEED);
    check((await st(page)).phase === 'walk', `${tag}: the party walks in first`);
    await page.evaluate(() => window.PQUI.advance(4));
    const mid = await st(page);
    check(mid.phase === 'fight' && mid.lane.length >= 1 && await page.locator('#lane .blk').count() === mid.lane.length, `${tag}: blocks in the lane (${mid.lane.length}) match the buttons`);
    check(await page.locator('#units .u.f').count() >= 1 && await page.locator('#units .u.h').count() === 3, `${tag}: the party and a foe in the scene`);
    const lbl = await page.getAttribute('#lane [data-i="0"]', 'aria-label');
    check(/^(Pip|Peg|Brew), (1 block|[23]-chain), /.test(lbl), `${tag}: a block has a label: ${lbl}`);
    check(!(await overflow(page)), `${tag}: fight has no sideways scroll`);
    await shot(page, `pq-fight-${theme}-${W}`);
    const end = await playOut(page);
    check(end === 'won', `${tag}: the bot wins the Hallway through the page (${end})`);
    check(await page.isVisible('#ov') && /1\.1 Coat Hooks cleared/.test(await page.textContent('#ov-panel')), `${tag}: the win panel`);
    const sv = await page.evaluate(() => window.PQUI.save());
    check(sv.run === null && sv.stars[0] >= 1, `${tag}: save has stars and no run`);
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1') || '{}'));
    check(JSON.stringify(stats).includes('pipparade'), `${tag}: Stats recorded the win`);
    await shot(page, `pq-won-${theme}-${W}`);
    await page.click('#ov-home');
    check(await page.isVisible('#wsetup') && !(await page.isDisabled('[data-st="1"]')), `${tag}: Home returns to the world's map; the win opens 1.2`);

    // a loss
    await page.evaluate((s) => window.PQUI.start(0, 'light', s), LOSE_SEED);
    const end2 = await playOut(page);
    check(end2 === 'lost' && /The party fell/.test(await page.textContent('#ov-panel')), `${tag}: a lost stage shows The party fell (${end2})`);
    await shot(page, `pq-lost-${theme}-${W}`);
    await page.click('#ov-home');

    if (W === 390 && theme === 'light') {
      // keys, pause, resume from the save
      await page.evaluate(() => window.PQUI.start(5, 'bottle', 99));
      await page.evaluate(() => window.PQUI.advance(5));
      const a = await st(page);
      await page.focus('#lane [data-i="0"]');
      await page.keyboard.press('1');
      const b = await st(page);
      check(b.lane.length < a.lane.length, `${tag}: key 1 taps the first block (${a.lane.length} -> ${b.lane.length})`);
      await page.keyboard.press('p');
      check(await page.isVisible('#ov') && /Paused/.test(await page.textContent('#ov-panel')), `${tag}: P pauses`);
      await page.keyboard.press('Escape');
      check(await page.isHidden('#ov'), `${tag}: Escape resumes`);
      await page.click('#b-pause'); await page.click('#ov-quit');
      await page.click('#b-worlds');
      check(await page.isVisible('#cont') && /2\.1 Bread Bin/.test(await page.textContent('#cont-what')), `${tag}: the world cards show Continue for the 2.1 fight`);
      await page.reload();
      await page.click('#b-cont');
      await page.evaluate(() => window.PQUI.manual());
      const c = await st(page);
      check(c.stage === 5 && c.t === b.t && JSON.stringify(c.lane) === JSON.stringify(b.lane), `${tag}: Continue resumes the same fight (t ${c.t})`);
      // real time runs on its own
      await page.reload(); await page.click('#b-cont');
      const t1 = (await st(page)).t; await page.waitForTimeout(1200); const t2 = (await st(page)).t;
      check(t2 > t1, `${tag}: time runs (${t1} -> ${t2})`);
      await page.click('#b-menu');
      check(await page.isVisible('#sheet'), `${tag}: the menu opens and pauses`);
      await page.click('#sheet [data-o="0"]');
      // How to play
      await page.click('#b-pause'); await page.click('#ov-how');
      const hw = await page.evaluate(() => document.getElementById('v-how').innerText.split(/\s+/).filter(Boolean).length);
      check(await page.isVisible('#v-how') && await page.locator('#how-body .hl2').count() === 8 && await page.isVisible('#how-body [data-lib]') && hw <= 118, `${tag}: How to play is 8 short lines and a Library button (${hw} words)`);
      check(!(await overflow(page)), `${tag}: How to play has no sideways scroll`);
      await page.click('header.bar a[data-exit]');
      check(await page.isVisible('#v-game') && await page.isVisible('#ov-go'), `${tag}: Back returns to the paused fight`);
      await page.click('#ov-go');
    }
    await context.close();
  }

  // proto: party pick and unlocks, XP and levels, a wind-up blocked by Guard on the page, the lane slides (same elements)
  {
    const { context, page } = await open(390);
    await fresh(page, 'light'); await openW(page, 0);
    check(await page.locator('#party [data-hero]').count() === 6, 'proto: 6 heroes in the party picker');
    check(await page.isDisabled('[data-hero="zap"]') && await page.isDisabled('[data-hero="tuff"]'), 'proto: new heroes locked at 0 stars');
    await page.click('[data-hero="peg"]');
    check(await page.isDisabled('#b-start'), 'proto: 2 heroes = Start is off');
    await page.click('[data-hero="peg"]');
    // an old v1 save (no heroes, no party) still loads; 9 stars open every hero
    await page.evaluate(() => localStorage.setItem('og.pipparade.v1', JSON.stringify({ v: 1, run: null, stars: { 0: 3, 1: 3, 2: 3 }, charm: 'light' })));
    await page.reload(); await page.addScriptTag({ content: BOT }); await openW(page, 0);
    check(!(await page.isDisabled('[data-hero="tuff"]')) && !(await page.isDisabled('[data-hero="nip"]')) && !(await page.isDisabled('[data-hero="zap"]')), 'proto: 9 stars open Zap, Nip and Tuff (old save migrated)');
    const sv0 = await page.evaluate(() => window.PQUI.save());
    check(sv0.heroes && sv0.heroes.tuff && sv0.heroes.tuff.xp === 0 && sv0.party.length === 3, 'proto: the save gets heroes and party');
    check(sv0.wv === 3 && Object.keys(sv0.stars).length === 0 && sv0.wopen.join() === '0,1,2,3' && !sv0.reset, 'v1.175.1: the old save\u2019s stars reset, worlds 1-4 stay open');
    check(/Stars were reset after the new worlds update\. Your heroes, levels and gear are kept\./.test(await page.textContent('#pq-toast')), 'v1.175.1: the reset note shows');
    check(await page.locator('#stages .snode:not([disabled])').count() === 1, 'v1.175.1: in a world only x.1 is open again');
    check(await page.locator('#worlds .world.locked').count() === 1 && await page.locator('#worlds [data-w="4"].locked').count() === 1, 'v1.175.1: worlds 1-4 open on the world pick, the Attic shut');
    await page.reload(); await page.addScriptTag({ content: BOT }); await openW(page, 0);
    check(!/Stars were reset/.test(await page.textContent('#pq-toast')) && (await page.evaluate(() => window.PQUI.save().wv)) === 3, 'v1.175.1: the note shows once');
    for (const id of ['pip', 'peg']) await page.click(`[data-hero="${id}"]`);
    for (const id of ['tuff', 'zap']) await page.click(`[data-hero="${id}"]`);
    await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('og.pipparade.v1')); v.heroes.zap.xp = 70; v.heroes.tuff.xp = 30; v.stars = { 0: 3, 1: 3 }; localStorage.setItem('og.pipparade.v1', JSON.stringify(v)); });
    await page.reload(); await page.addScriptTag({ content: BOT }); await openW(page, 0);
    check(/Lv 2/.test(await page.textContent('[data-hero="zap"]')), 'proto: XP 70 = Zap level 2 on the home');
    await page.click('[data-st="2"]');
    check(await page.locator('#skills .skr').count() === 3 && await page.locator('#skills [data-sk]').count() === 9, 'proto: a skill row for each picked hero, 3 skills each');
    check(await page.isDisabled('[data-sk="zap:2"]') && !(await page.isDisabled('[data-sk="zap:1"]')) && await page.isDisabled('[data-sk="brew:1"]'), 'proto: skills open by level (Zap Lv 2: 2 of 3, Brew Lv 1: 1 of 3)');
    check(await page.isVisible('#skwarn') && /Big Bonk/.test(await page.textContent('#skwarn')), 'proto: 1.3 Doormat with no guard skill warns');
    await page.click('[data-sk="tuff:1"]'); await page.click('[data-sk="zap:1"]');
    check(await page.isHidden('#skwarn') && await page.getAttribute('[data-sk="tuff:1"]', 'aria-pressed') === 'true', 'proto: Tuff Wall picked, the warning goes');
    check((await page.evaluate(() => window.PQUI.save())).skills.tuff === 1, 'proto: the skill pick is saved');
    await shot(page, 'proto-1-party');
    await page.click('#b-start');
    let S = await st(page);
    check(JSON.stringify(S.party) === JSON.stringify(['tuff', 'zap', 'brew']) && S.lv.zap === 2 && S.sk.tuff === 1 && S.sk.zap === 1 && S.sk.brew === 0, 'proto: the fight has the picked party, levels and skills');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(1, 'light', 5, ['tuff', 'zap', 'brew'], { tuff: 1, zap: 1, brew: 0 }); }); // a fixed seed from here
    // wind-up: force the Lid Guard's Big Bonk, put a Wall in the lane, tap it through the page
    await page.evaluate(() => { const S = window.PQUI.get(); window.PQUI.advance(2); S.foes = []; });
    await page.evaluate(() => { const S = window.PQUI.get(); S.foes.push({ uid: 99, kind: 'lid', hp: 88, max: 88, cd: 9, stun: 0, lid: 1, big: 0.1, wind: 0, blk: 0, calls: 0 }); S.lane = ['zap', 'tuff', 'tuff', 'brew']; window.PQUI.advance(0.5); });
    S = await st(page);
    check(S.foes.some((f) => f.wind > 0), 'proto: the Lid Guard winds up');
    check(await page.locator('#units .u.warn .wind').count() === 1 && /Big Bonk/.test(await page.textContent('#capt')), 'proto: a wind-up bar and a Guard call in the caption');
    check(await page.locator('#lane .blk.guardme').count() >= 2 && await page.locator('#lane .blk.zap.guardme').count() === 0, 'proto: the Wall blocks glow as the answer, Zap does not');
    await page.waitForTimeout(400);
    await shot(page, 'proto-2-windup');
    const ids0 = await page.evaluate(() => [...document.querySelectorAll('#lane .blk')].map((b) => b.getAttribute('data-b')));
    await page.click('#lane .blk.guardme');
    S = await st(page);
    check(S.foes.some((f) => f.kind === 'lid' && f.blk === 1) && S.blocks === 1, 'proto: tapping Wall blocks the Big Bonk');
    const ids1 = await page.evaluate(() => [...document.querySelectorAll('#lane .blk')].map((b) => [b.getAttribute('data-b'), b.style.getPropertyValue('--i')]));
    check(ids1.length >= 2 && ids1[0][0] === ids0[0] && ids1[1][0] === ids0[3] && ids1[1][1] === '1', 'proto: the lane keeps its blocks and Brew slides left to slot 2 (' + JSON.stringify(ids1) + ')');
    await page.waitForTimeout(150);
    await shot(page, 'proto-3-blocked');
    const hp0 = S.heroes[0].hp + S.heroes[0].sh;
    await page.evaluate(() => window.PQUI.advance(3));
    S = await st(page);
    check(hp0 - (S.heroes[0].hp + S.heroes[0].sh) <= (await page.evaluate(() => Math.round(Math.round(PQ.FOES.lid.big.n * PQ.BLOCKED) * PQ.STAGES[1].hit))) && S.bigs === 1, 'proto: the blocked Big Bonk hits light (' + (hp0 - S.heroes[0].hp - S.heroes[0].sh) + ')');
    // a chain formed by a slide glows: lane zap, brew, zap -> tap brew
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['zap', 'brew', 'zap']; window.PQUI.advance(0.1); });
    await page.click('#lane [data-i="1"]');
    check(await page.locator('#lane .blk.snap').count() >= 2, 'proto: zap + zap meet after the slide and snap');
    // hit feel: a big hit shakes the scene (motion on)
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['zap', 'zap', 'zap']; window.PQUI.advance(0.1); });
    const sk0 = (await page.evaluate(() => window.PQUI.feel().stat.shakes));
    await page.click('#lane [data-i="0"]');
    await page.waitForTimeout(450);
    check((await page.evaluate(() => window.PQUI.feel().stat.shakes)) > sk0 && await page.locator('#floats .fl.huge').count() >= 1, 'proto: a 3-chain shakes the scene and shows big numbers');
    await shot(page, 'proto-4-fireworks');
    // win the stage: XP and level-up on the end panel
    await page.evaluate(() => { const S = window.PQUI.get(); S.wave = 2; S.foes.forEach((f) => { f.hp = 1; }); S.meter = 20; window.PQUI.advance(0.1); });
    await page.click('#b-charm');
    await page.evaluate(() => window.PQUI.advance(2));
    const P = await page.evaluate(() => { const S = window.PQUI.get(); window.PQUI.advance(0); return S.phase; });
    await page.waitForSelector('#ov', { state: 'visible', timeout: 5000 }).catch(() => null);
    check(P === 'won' && /XP/.test(await page.textContent('#ov-panel')) && /Level 3!/.test(await page.textContent('#ov-panel')), 'proto: the win panel shows XP and Zap levels up (' + P + ')');
    const sv1 = await page.evaluate(() => window.PQUI.save());
    const gain1 = sv1.heroes.tuff.xp - 30;
    check(sv1.heroes.zap.xp === 70 + gain1 && gain1 > 0 && sv1.heroes.pip.xp === Math.floor(gain1 * 0.5) && sv1.heroes.peg.xp === Math.floor(gain1 * 0.5), 'proto: the party gets full XP, the bench half (v1.175.0)');
    check(/bench: \+\d+ XP/.test(await page.textContent('#ov-panel')), 'v1.175.0: the win panel names the bench XP');
    await shot(page, 'proto-5-xp');
    await page.click('#ov-home'); await page.waitForTimeout(2500);
    // the boss with a wind-up, for a picture
    await page.evaluate(() => window.PQUI.start(24, 'light', 3, ['tuff', 'nip', 'brew'], { tuff: 1, nip: 0, brew: 0 }));
    await page.evaluate(() => { const S = window.PQUI.get(); window.PQUI.advance(2); S.wave = 2; S.foes = []; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.3); });
    await page.evaluate(() => { const S = window.PQUI.get(); const k = S.foes.find((f) => f.kind === 'king'); k.big = 0.1; k.hp = 380; S.lane = ['nip', 'nip', 'brew', 'brew', 'tuff', 'tuff', 'tuff']; window.PQUI.advance(1); });
    await page.waitForTimeout(400);
    check(/Dust Storm/.test(await page.textContent('#capt')), 'proto: the Dust King winds up a Dust Storm');
    await shot(page, 'proto-6-boss');
    await context.close();
  }

  // landscape (a turned phone): no scroll, the lane and the charm on screen, hero chips, the next-wave peek, Exit in pause;
  // the home's party and skill pick in two columns
  for (const [LW, LH, theme] of [[844, 390, 'light'], [844, 390, 'dark'], [568, 320, 'light']]) {
    const tag = `land ${LW}x${LH} ${theme}`;
    const context = await browser.newContext({ viewport: { width: LW, height: LH }, deviceScaleFactor: 2, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    await fresh(page, theme);
    await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('og.pipparade.v1')); v.stars = { 0: 3, 1: 3, 2: 3 }; v.heroes.tuff.xp = 30; v.heroes.pip.xp = 30; v.party = ['tuff', 'pip', 'brew']; v.skills = { tuff: 1, pip: 1 }; localStorage.setItem('og.pipparade.v1', JSON.stringify(v)); });
    await page.reload(); await page.addScriptTag({ content: BOT });
    await shot(page, `land-worlds-${theme}-${LW}`);
    check(!(await overflow(page)) && await page.locator('#worlds .world').count() === 5, `${tag}: the world cards fit, no sideways scroll`);
    await openW(page, 0);
    const box = (sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, sel);
    const cols = await page.evaluate(() => [...document.querySelectorAll('#v-home .hcol')].map((c) => Math.round(c.getBoundingClientRect().left)));
    check(cols.length === 2 && cols[1] > cols[0] + 200, `${tag}: home in two columns (${cols})`);
    check(await page.isVisible('header.bar') && await page.isVisible('header.bar [data-exit]'), `${tag}: home keeps the app bar and Exit`);
    check(await page.locator('#skills .skr').count() === 3 && !(await overflow(page)), `${tag}: the skill pick shows, no sideways scroll`);
    const st = await box('#b-start');
    check(st && st.b <= LH + 1 && st.y >= 0, `${tag}: Start is on the first screen (bottom ${st && Math.round(st.b)} of ${LH})`);
    await shot(page, `land-home-${theme}-${LW}`);
    await page.click('[data-st="1"]');
    await page.click('#b-start');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(1, 'light', 5); });
    await page.evaluate(() => window.PQUI.advance(0.5));
    check(await page.isHidden('header.bar'), `${tag}: the fight hides the app bar`);
    const peek1 = await page.locator('#peek .u.ghost').count();
    check(peek1 >= 1 && /Coming up/.test(await page.textContent('#peek')), `${tag}: walking in, the wave about to come waits faded (${peek1})`);
    await page.evaluate(() => window.PQUI.advance(6));
    const sc = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
    check(sc.h <= LH + 1 && sc.w <= LW + 1, `${tag}: the fight fits, no scroll (${sc.w}x${sc.h})`);
    const ln = await box('#lane'), ch = await box('#b-charm'), last = await box('#lane span.slot:last-of-type');
    check(ln && ln.y >= 0 && ln.b <= LH && last && last.r <= LW, `${tag}: the lane is on screen (y ${ln && Math.round(ln.y)}-${ln && Math.round(ln.b)})`);
    check(ch && ch.b <= LH && ch.r <= LW && ch.w >= 44 && LW - ch.r < 40 && LH - ch.b < 40, `${tag}: the charm is at the bottom right (${ch && Math.round(ch.x)},${ch && Math.round(ch.y)} ${ch && Math.round(ch.w)} px)`);
    const bw = await page.evaluate(() => { const b = document.querySelector('#lane .slot'); return b ? b.getBoundingClientRect().width : 0; });
    check(bw >= 44, `${tag}: a lane slot is ${Math.round(bw)} px wide (44+)`);
    check(await page.locator('#hchips .hchip').count() === 3 && await page.isHidden('#heroes'), `${tag}: hero chips in the top bar stand in for the hero cards`);
    const S2 = await st2(page);
    check(await page.locator('#peek .u.ghost').count() >= 1 && /Next wave/.test(await page.textContent('#peek')) && S2.phase === 'fight', `${tag}: in a fight, the next wave waits past the door`);
    const ux = await page.evaluate(() => { const r = document.getElementById('scene').getBoundingClientRect(), u = document.querySelector('#units .u.h'); return Math.round(u.getBoundingClientRect().left + u.offsetWidth / 2 - r.left); });
    check(ux < 200, `${tag}: units keep their portrait spots (front hero at ${ux} px)`);
    // a wind-up, as in portrait
    await page.evaluate(() => { const S = window.PQUI.get(); const f = S.foes.find((x) => x.kind === 'lid') || S.foes[0]; S.foes.push({ uid: 98, kind: 'lid', hp: 88, max: 88, cd: 9, stun: 0, lid: 1, big: 0.1, wind: 0, blk: 0, calls: 0 }); window.PQUI.advance(0.5); });
    await page.waitForTimeout(350);
    check(await page.isVisible('#capt') && /Guard/.test(await page.textContent('#capt')), `${tag}: the Guard call shows in the top bar`);
    await shot(page, `land-fight-${theme}-${LW}`);
    await page.click('#b-pause');
    check(await page.isVisible('#ov-exit'), `${tag}: Exit is in the pause panel`);
    const pb = await box('#ov-panel');
    check(pb && pb.b <= LH && pb.y >= 0, `${tag}: the pause panel fits`);
    await shot(page, `land-pause-${theme}-${LW}`);
    await Promise.all([page.waitForURL((u) => !/pipparade/.test(u.pathname), { timeout: 10000 }).catch(() => null), page.click('#ov-exit')]);
    check(!/pipparade/.test(new URL(page.url()).pathname), `${tag}: Exit leaves to the menu (${new URL(page.url()).pathname})`);
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipparade.v1')));
    check(sv && sv.run && sv.run.stage === 1, `${tag}: Exit saved the fight`);
    await context.close();
  }
  {
    // portrait has no peek, no chips, no Exit in pause
    const { context, page } = await open(390);
    await fresh(page, 'light'); await openW(page, 0);
    await page.click('#b-start');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.advance(4); });
    check(await page.locator('#peek .u.ghost').count() === 0 && await page.isHidden('#hchips') && await page.isVisible('header.bar'), 'portrait: no next-wave peek, no hero chips, the app bar stays');
    await page.click('#b-pause');
    check(await page.locator('#ov-exit').count() === 0, 'portrait: the pause panel has no Exit (the app bar has it)');
    await context.close();
  }

  // v1.145.0 the Library: tabs, '?' tiles, a hero card, numbers from the PQ tables, pause -> Library -> back to the same fight
  const SAVE6 = { v: 1, wv: 2, run: null, stars: { 0: 3, 1: 2, 2: 1 }, charm: 'light', heroes: { pip: { xp: 90 }, peg: { xp: 85 }, brew: { xp: 40 }, zap: { xp: 0 }, nip: { xp: 0 }, tuff: { xp: 0 } }, party: ['pip', 'peg', 'brew'], skills: {} };
  const SAVEALL = Object.assign({}, SAVE6, { stars: Object.fromEntries([...Array(25).keys()].map((i) => [i, 3])) });
  async function withSave(page, sv, theme) {
    await fresh(page, theme);
    await page.evaluate((v) => localStorage.setItem('og.pipparade.v1', JSON.stringify(v)), sv);
    await page.reload();
  }
  const locks = (page) => page.locator('#v-lib .tile.lock').count();
  const libN = async (page) => (await page.textContent('#lib-n')).trim();
  for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
    const tag = 'library ' + W + ' ' + theme;
    const { context, page } = await open(W);
    // a new save: 3 heroes, 1 foe (Hallway), no big hit
    await fresh(page, theme);
    check(await libN(page) === '13/70', `${tag}: Home shows the Library button with 13/70 on a new save (29 gear, 15 foes, 4 effects: v1.175.0; 6 charms: v1.190.0; the Mousetrap: v1.194.0) (${await libN(page)})`);
    await page.click('#b-lib');
    check(await page.isVisible('#v-lib') && await page.locator('#v-lib .lt').count() === 7, `${tag}: the Library opens with 7 tabs (Effects, v1.175.0)`);
    check(await locks(page) === 3, `${tag}: new save: 3 heroes are '?' (${await locks(page)})`);
    await page.click('[data-tab="foes"]'); check(await locks(page) === 15, `${tag}: new save: 15 foes are '?' (v1.194.0: + the Mousetrap)`);
    await page.click('[data-tab="big"]'); check(await locks(page) === 6 && await page.locator('#v-lib .lcard').count() === 0, `${tag}: new save: all 6 big hits are '?'`);
    await page.click('[data-tab="fx"]'); check(await page.locator('#v-lib .crow').count() === 7 && /Physical and Spell/.test(await page.textContent('#v-lib .lbody')), `${tag}: Effects: damage types, rows, 4 elements, clean`);
    await shot(page, `lib-fx-${theme}-${W}`);
    check(!(await page.isVisible('#lib-back')), `${tag}: upright, the Library's own Back is hidden (the header has Back)`); await page.click('header.bar a[data-exit]'); check(await page.isVisible('#v-home'), `${tag}: Back returns to Home`);
    // 6 stars, Stairs open
    await withSave(page, SAVE6, theme);
    check(await libN(page) === '19/70', `${tag}: Home count 19/70 (${await libN(page)})`);
    await page.click('#b-lib');
    const want = { heroes: [1, 5], foes: [12, 4], big: [5, 0], fx: [0, 0], blocks: [0, 0], charms: [4, 0] }; // v1.190.0: 4 boss charms are ? on a new save
    for (const t of ['heroes', 'foes', 'big', 'fx', 'blocks', 'charms']) {
      await page.click(`[data-tab="${t}"]`);
      const pressed = await page.getAttribute(`[data-tab="${t}"]`, 'aria-pressed'), nLock = await locks(page), nTile = await page.locator('#v-lib [data-card]').count();
      const body = (await page.textContent('#v-lib .lbody')).trim().length;
      check(pressed === 'true' && nLock === want[t][0] && nTile === want[t][1] && body > 40 && !(await overflow(page)), `${tag}: tab ${t}: ${nLock} '?', ${nTile} tiles, no sideways scroll`);
      await shot(page, `lib-${t}-${theme}-${W}`);
    }
    await page.click('[data-tab="big"]');
    const big = await page.textContent('#v-lib .lcard');
    const bb = await page.evaluate(() => { const b = PQ.FOES.lid.big; return [b.name, Math.round(b.n * PQ.BLOCKED), b.n]; });
    check(big.includes(bb[0]) && big.includes(bb[1] + ', not ' + bb[2]) && /Pip Guard/.test(big) && /Brew Bubble/.test(big), `${tag}: Big Bonk card shows the answer ${bb[1]}, not ${bb[2]}, and the guard skills`);
    await page.click('[data-tab="charms"]');
    check(await page.locator('#v-lib .lcard').count() === 2 && await page.locator('#v-lib .tile.lock').count() === 4, `${tag}: 2 charm cards and 4 locked boss charms`);
    await page.click('[data-tab="heroes"]');
    const note = await page.textContent('#v-lib .lnote'), rest = await page.evaluate(() => Math.round(PQ.TUNE.rest * 100) + '%');
    check(note.includes(rest), `${tag}: the Heroes tab notes the ${rest} rest heal`);
    await page.click('[data-card="pip"]');
    const card = await page.textContent('#v-lib .lcard');
    const nums = await page.evaluate(() => [1, 2, 3].map((n) => Math.round(PQ.HEROES.pip.sk[0].v[0] * PQ.MUL[n])).join('/'));
    check(/Bash/.test(card) && card.includes(nums) && /XP 9\d\/160/.test(card) && await page.locator('#v-lib .skrow.shut').count() === 1, `${tag}: Pip's card: Bash ${nums}, XP 9x/160 (v1.190.0 curve: an old save's 90 XP moves to 91), Slam still shut`);
    check(!(await overflow(page)), `${tag}: a hero card has no sideways scroll`);
    await shot(page, `lib-pip-${theme}-${W}`);
    await page.click('[data-list]'); check(await page.locator('#v-lib [data-card]').count() === 5, `${tag}: '‹ All heroes' goes back to the list`);
    // all stages open: the boss is in Foes with a gold tag; no foe is '?'
    await withSave(page, SAVEALL, theme);
    await page.click('#b-lib'); await page.click('[data-tab="foes"]');
    check(await locks(page) === 0 && await page.locator('[data-card="king"] .tag.boss').count() === 1, `${tag}: all stages open: no '?' foe, the Dust King has a boss tag`);
    await page.click('[data-tab="big"]'); check(await page.locator('#v-lib .lcard').count() === 6, `${tag}: all stages open: 6 big hit cards`);
    await page.click('[data-tab="foes"]'); await page.click('[data-card="spring"]');
    check(/Charged/.test(await page.textContent('#v-lib .lcard')) && /Back row|Front row/.test(await page.textContent('#v-lib .lcard')), `${tag}: the Spring Lord card explains Charged and its row`);
    await page.click('[data-list]'); await page.click('[data-card="can"]'); check(/Armour 70%/.test(await page.textContent("#v-lib .lcard")), `${tag}: the Tin Can card: Armour 70%, answer Spell`);
    await page.keyboard.press('Escape'); check(await page.isVisible('#v-home'), `${tag}: Escape leaves the Library`);
    // How to play -> Library -> Back -> How to play
    await page.click('#b-how'); await page.click('#how-body [data-lib]');
    check(await page.isVisible('#v-lib'), `${tag}: How to play opens the Library`);
    await page.click('header.bar a[data-exit]'); check(await page.isVisible('#v-how'), `${tag}: Back returns to How to play`);
    // pause -> Library -> Back: the same fight, paused, then it runs on
    await page.click('header.bar a[data-exit]');
    await openW(page, 0); await page.click('#b-start');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(1, 'light', 3); window.PQUI.advance(6); });
    const a = await st(page);
    await page.click('#b-pause'); await page.click('#ov-lib');
    check(await page.isVisible('#v-lib'), `${tag}: the pause panel opens the Library`);
    await page.click('[data-tab="foes"]');
    await page.waitForTimeout(300);
    await page.click('header.bar a[data-exit]');
    const b = await st(page);
    check(await page.isVisible('#v-game') && await page.isVisible('#ov-go') && b.t === a.t && b.seed === a.seed && JSON.stringify(b.lane) === JSON.stringify(a.lane), `${tag}: Back returns to the same paused fight (t ${a.t} -> ${b.t})`);
    await page.click('#ov-go'); await page.evaluate(() => window.PQUI.advance(1));
    const c = await st(page);
    check(c.t > b.t && c.seed === a.seed, `${tag}: Resume runs the same fight on (t ${b.t} -> ${c.t})`);
    await context.close();
  }
  // landscape: the app bar hides, one top row, list and card side by side, all inside the screen
  for (const [LW, LH] of [[844, 390], [568, 320]]) {
    const tag = `library land ${LW}x${LH}`;
    const { context, page } = await open(LW, { viewport: { width: LW, height: LH } });
    await withSave(page, SAVE6, 'light');
    await page.click('#b-lib');
    const fit = await page.evaluate(() => {
      const t = document.querySelector('#v-lib .ltabs').getBoundingClientRect(), cols = [...document.querySelectorAll('#v-lib .lcol')].map((e) => e.getBoundingClientRect());
      return { bar: getComputedStyle(document.querySelector('header.bar')).display, tabs: t.bottom <= innerHeight && t.right <= innerWidth, cols: cols.length,
        colsIn: cols.every((r) => r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1), shown: document.querySelector('#v-lib .lbody').dataset.cardShown };
    });
    check(fit.bar === 'none' && fit.tabs && fit.cols === 2 && fit.colsIn && fit.shown === 'pip' && !(await overflow(page)), `${tag}: fits: no app bar, tabs in view, list + card side by side (${JSON.stringify(fit)})`);
    await page.click('[data-card="peg"]');
    check((await page.getAttribute('#v-lib .lbody', 'data-card-shown')) === 'peg' && await page.locator('#v-lib [data-list]').count() === 0, `${tag}: a tile swaps the card beside the list`);
    for (const t of ['foes', 'big', 'blocks', 'charms']) { await page.click(`[data-tab="${t}"]`); check(!(await overflow(page)), `${tag}: tab ${t} has no sideways scroll`); }
    await page.click('[data-tab="foes"]');
    await shot(page, `lib-land-${LW}`);
    await page.click('#lib-back'); check(await page.isVisible('#v-home'), `${tag}: Back returns to Home`);
    await context.close();
  }

  // v1.147.0 the Captain: the crown pick (old save: none), the 5 gold pips fill, the gold block drops (and waits while the lane
  // is full), each hero's Ultimate fires from its gold block (Iron Hug only in a wind-up); portrait 390/320, landscape 844/568, light and dark
  const CAPSAVE = () => { const v = JSON.parse(localStorage.getItem('og.pipparade.v1')); v.stars = { 0: 3, 1: 3, 2: 3, 3: 3 }; delete v.wv; ['tuff', 'pip', 'nip', 'peg', 'zap'].forEach((id) => { v.heroes[id].xp = 160; }); v.heroes.brew.xp = 40;
    v.party = ['pip', 'peg', 'brew']; v.skills = { pip: 1 }; delete v.captain; localStorage.setItem('og.pipparade.v1', JSON.stringify(v)); };
  for (const [VW, VH, theme] of [[390, 844, 'light'], [320, 640, 'light'], [390, 844, 'dark'], [844, 390, 'light'], [844, 390, 'dark'], [568, 320, 'light']]) {
    const tag = `captain ${VW}x${VH} ${theme}`, land = VW > VH;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    await fresh(page, theme);
    await page.evaluate(CAPSAVE);
    await page.reload(); await page.addScriptTag({ content: BOT }); await openW(page, 0);
    const inView = (sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1; }, sel);
    // home: an old save has no Captain; Brew (Lv 2) cannot wear the crown
    check(await page.locator('#caps [data-cap]').count() === 3 && await page.locator('#caps [aria-pressed="true"]').count() === 0, `${tag}: 3 Captain chips, none crowned (old save)`);
    check(await page.isDisabled('[data-cap="brew"]') && /Opens at Lv 3/.test(await page.textContent('[data-cap="brew"]')), `${tag}: a Lv 2 hero shows "Opens at Lv 3"`);
    check((await page.evaluate(() => window.PQUI.save().captain)) === null, `${tag}: save.captain is null`);
    await page.click('[data-cap="peg"]');
    check(await page.getAttribute('[data-cap="peg"]', 'aria-pressed') === 'true' && await page.locator('#party [data-hero="peg"] .capb').count() === 1, `${tag}: tap Peg: crowned, a crown on the party card`);
    check(/Clothesline/.test(await page.textContent('#ultd')) && (await page.evaluate(() => window.PQUI.save().captain)) === 'peg', `${tag}: the line names Clothesline, the save keeps peg`);
    check(!(await overflow(page)) && await inView('#caps [data-cap="pip"]') && await inView('#ultd'), `${tag}: home with the crown row has no sideways scroll`);
    await shot(page, `pq-cap-home-${theme}-${VW}`);
    await page.click('[data-cap="peg"]');
    check((await page.evaluate(() => window.PQUI.save().captain)) === null, `${tag}: tap again: no Captain`);
    await page.click('[data-cap="peg"]');
    // the fight: the bar fills from Peg blocks (a 2-chain adds 2), at 5 a gold block drops in
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(3, 'light', 11, ['pip', 'peg', 'brew'], { pip: 1, peg: 0, brew: 0 }); window.PQUI.advance(2); const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'pip']; window.PQUI.advance(0); });
    check((await st(page)).cap === 'peg', `${tag}: the fight has Captain Peg (from the home pick)`);
    const pipsOn = () => page.evaluate((L) => document.querySelectorAll((L ? '#hchips .hchip.capt' : '#heroes .hc.capt') + ' .pips i.on').length, land);
    check(await page.locator(land ? '#hchips .hchip.capt .pips i' : '#heroes .hc.capt .pips i').count() === 5 && await pipsOn() === 0, `${tag}: 5 empty gold pips on the Captain's ${land ? 'chip' : 'card'}`);
    await page.click('#lane [data-i="0"]');
    check((await st(page)).star === 2 && await pipsOn() === 2, `${tag}: a Peg 2-chain lights 2 pips`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.star = 4; S.lane = ['pip', 'peg']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="1"]');
    await page.evaluate(() => window.PQUI.advance(0.1));
    let s1 = await st(page);
    check(s1.star === 0 && s1.lane.filter((c) => c === '*peg').length === 1 && await page.locator('#lane .blk.gold').count() === 1, `${tag}: the 5th Peg block drops a gold block, the bar starts again`);
    check(await inView('#lane .blk.gold') && /Clothesline/.test(await page.getAttribute('#lane .blk.gold', 'aria-label')), `${tag}: the gold block is on screen and named`);
    await shot(page, `pq-cap-gold-${theme}-${VW}`);
    // it never chains: Peg next to it stays its own block
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['*peg', 'peg', 'peg']; window.PQUI.advance(0); });
    check(JSON.stringify(await page.evaluate(() => window.PQ.groups(window.PQUI.get().lane).map((g) => g.n))) === '[1,2]', `${tag}: the gold block never chains`);
    const hp0 = (await st(page)).foes.reduce((a, f) => a + f.hp, 0), meter0 = (await st(page)).meter;
    await page.click('#lane .blk.gold');
    s1 = await st(page);
    check(s1.ults === 1 && s1.foes.reduce((a, f) => a + f.hp, 0) < hp0 && s1.meter === meter0, `${tag}: tap it: Clothesline hits, the charm does not fill`);
    check(await page.locator('#floats .ultban').count() === 1 && /Clothesline/.test(await page.textContent('#floats .ultban')), `${tag}: the Ultimate banner shows`);
    await shot(page, `pq-cap-ult-${theme}-${VW}`);
    // a full lane: the gold block waits, then drops into the first free slot
    await page.evaluate(() => { const S = window.PQUI.get(); S.star = 5; S.lane = ['pip', 'peg', 'brew', 'pip', 'peg', 'brew', 'pip', 'peg']; S.spawn = 0; window.PQUI.advance(0.1); });
    s1 = await st(page);
    check(s1.star === 5 && !s1.lane.some((c) => c[0] === '*') && s1.lane.length === 8, `${tag}: lane full: no gold block yet, the bar holds at 5`);
    await page.click('#lane [data-i="0"]');
    await page.evaluate(() => window.PQUI.advance(0.1));
    s1 = await st(page);
    check(s1.lane.indexOf('*peg') >= 0 && s1.star === 0, `${tag}: a slot frees: the gold block drops in`);
    check(!(await overflow(page)), `${tag}: the fight has no sideways scroll`);
    if (land) check(await page.evaluate(() => { const r = document.querySelector('#lane .blk.gold').getBoundingClientRect(); return r.bottom <= innerHeight + 1; }), `${tag}: the gold block is inside the screen`);
    await context.close();
  }
  // each Ultimate fires from its gold block (Bathroom: a Lid Guard winds up Big Bonk); Iron Hug waits for a wind-up
  {
    const { context, page } = await open(390);
    await fresh(page, 'light');
    await page.evaluate(CAPSAVE);
    await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('og.pipparade.v1')); v.heroes.brew.xp = 160; localStorage.setItem('og.pipparade.v1', JSON.stringify(v)); });
    await page.reload(); await page.addScriptTag({ content: BOT });
    for (const id of ['tuff', 'pip', 'nip', 'peg', 'zap', 'brew']) {
      const party = [id].concat(['pip', 'peg', 'zap'].filter((x) => x !== id)).slice(0, 3);
      await page.evaluate(([p, c]) => { window.PQUI.manual(); window.PQUI.start(2, 'light', 7, p, {}, c); window.PQUI.advance(2);
        const S = window.PQUI.get(); S.lane = ['*' + c]; if (c === 'brew') { const h = S.heroes.find((x) => x.id !== 'brew'); h.hp = 0; h.down = 1; } window.PQUI.advance(0); }, [party, id]);
      const name = await page.evaluate((c) => window.PQ.ULT[c].name, id);
      let s = await st(page);
      check(s.cap === id, `ult ${id}: Captain ${id}`);
      if (id === 'tuff') {
        await page.click('#lane .blk.gold');
        s = await st(page);
        check(s.ults === 0 && /only while a big attack winds up/.test(await page.textContent('#skill')) && await page.locator('#lane .blk.gold.wait').count() === 1, 'ult tuff: no wind-up: Iron Hug waits (dimmed, a line says why)');
        await page.evaluate(() => { const S = window.PQUI.get(); const f = S.foes.find((x) => x.kind === 'lid'); f.wind = 2; f.blk = 0; window.PQUI.advance(0); });
      }
      const before = await st(page);
      await page.click('#lane .blk.gold');
      s = await st(page);
      const foeHp = (x) => x.foes.reduce((a, f) => a + f.hp, 0);
      const did = { tuff: () => s.foes.some((f) => f.blk === 2) && s.safe > 0, pip: () => foeHp(s) < foeHp(before) && s.foes.some((f) => f.stun > 0),
        nip: () => foeHp(s) < foeHp(before), peg: () => s.foes.every((f) => f.hp < (before.foes.find((b) => b.uid === f.uid) || f).hp || f.hp === 0),
        zap: () => s.storm === 2 && foeHp(s) < foeHp(before), brew: () => s.heroes.every((h) => !h.down) }[id]();
      check(s.ults === 1 && did && /!/.test(await page.textContent('#floats .ultban')) && (await page.textContent('#floats .ultban')).includes(name), `ult ${id}: ${name} fires and does its job`);
    }
    if (SHOTS) await shot(page, 'pq-cap-fullpot-390');
    await context.close();
  }

  // fight feel (v1.162.0): a flinch after the foe has attacked, the killing tap plays its swing, numbers wait for the
  // impact, hit-stop 40 / 70 / 120, fast taps never lose or double a hit, light and dark
  for (const theme of ['light', 'dark']) {
    const tag = 'feel ' + theme;
    const { context, page } = await open(390);
    await fresh(page, theme);
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(0, 'light', 1, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }, null); window.PQUI.advance(2); });
    // the largest |translateX| of an element over t ms, and when the first new number showed, counted from the tap itself
    // (window.__tap, stamped in the page by a capture listener: under load page.click() returns late, so a clock started
    // after it read 123 ms for a 200 ms impact). It also waits, up to 5 s, for that number when slow frames delay it.
    await page.evaluate(() => { document.getElementById('lane').addEventListener('click', () => { window.__tap = performance.now(); }, true); });
    const watch = (sel, ms) => page.evaluate(([q, t]) => new Promise((res) => {
      let mx = 0, firstNum = -1; const t0 = performance.now(), tap = window.__tap || t0;
      (function f() { const el = document.querySelector(q); if (el) { const m = new DOMMatrix(getComputedStyle(el).transform); mx = Math.max(mx, Math.abs(m.m41)); }
        if (firstNum < 0 && window.PQUI.feel().stat.nums > window.__n0) firstNum = performance.now() - tap;
        const age = performance.now() - t0;
        if (age < t || (firstNum < 0 && window.__n0 != null && age < 5000)) requestAnimationFrame(f); else res({ mx: Math.round(mx * 10) / 10, firstNum: Math.round(firstNum) }); })();
    }), [sel, ms]);
    // the Bunny attacks first (that once froze every later flinch: v1.161 F1)
    await page.evaluate(() => { const S = window.PQUI.get(); S.foes.forEach((f) => { f.cd = 0.05; }); window.PQUI.advance(0.1); });
    await page.waitForTimeout(900);
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['pip', 'peg']; S.heroes.forEach((h) => { h.cd = 99; }); S.foes.forEach((f) => { f.cd = 99; }); window.PQUI.advance(0); window.__n0 = window.PQUI.feel().stat.nums; });
    const fk = await page.evaluate(() => 'f-' + window.PQ.live(window.PQUI.get())[0].uid);
    await page.click('#lane [data-i="0"]');
    const w1 = await watch(`#units [data-k="${fk}"] .pic`, 700);
    check(w1.mx >= 5, `${tag}: the foe flinches after it has attacked (${w1.mx} px)`);
    check(w1.firstNum >= 150, `${tag}: the number waits for the impact (${w1.firstNum} ms after the tap)`);
    const st1 = await page.evaluate(() => window.PQUI.feel().stat.stops.slice(-1)[0]);
    check(st1 === 40, `${tag}: a 1-block hit-stop is 40 ms (${st1})`);
    if (theme === 'light') await shot(page, 'pq-feel-hit-390');
    // a 3-chain: 120 ms stop
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['pip', 'pip', 'pip']; S.relayT = 0; S.foes.forEach((f) => { f.max = f.hp = 999; }); window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    await page.waitForTimeout(330);
    if (SHOTS) await shot(page, `pq-feel-3chain-${theme}-390`);
    await page.waitForTimeout(400);
    const st3 = await page.evaluate(() => window.PQUI.feel().stat.stops.slice(-1)[0]);
    check(st3 === 120, `${tag}: a 3-chain hit-stop is 120 ms (${st3})`);
    // fast taps: 6 taps in a row, every hit shown once, bars end on the engine's HP
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['pip', 'peg', 'brew', 'pip', 'peg', 'brew', 'pip', 'peg']; S.relayT = 0; S.foes.forEach((f) => { f.max = f.hp = 999; }); window.PQUI.advance(0); });
    for (let k = 0; k < 6; k++) await page.click('#lane [data-i="0"]', { delay: 0 });
    await page.waitForTimeout(1600);
    const fz = await page.evaluate(() => window.PQUI.feel());
    check(fz.shows === 0 && fz.stat.played === fz.stat.planned && fz.stat.planned > 0, `${tag}: fast taps: every planned hit played once (${fz.stat.played}/${fz.stat.planned})`);
    check(fz.bars.length >= 4 && fz.bars.every((b) => b[1] === b[2]), `${tag}: the bars end on the engine's HP (${JSON.stringify(fz.bars)})`);
    // the killing tap: the wave ends in the engine at once, but Pip still swings and the foe stays for the hit
    await page.evaluate(() => { const S = window.PQUI.get(); S.foes.forEach((f, i) => { f.hp = i ? 0 : 1; }); window.PQUI.advance(0); S.lane = ['pip']; window.PQUI.advance(0); window.__n0 = window.PQUI.feel().stat.nums; });
    const fk2 = await page.evaluate(() => 'f-' + window.PQ.live(window.PQUI.get())[0].uid);
    await page.click('#lane [data-i="0"]');
    const ph = await page.evaluate(() => window.PQUI.get().phase);
    const stays = await page.evaluate((k) => !!document.querySelector(`#units [data-k="${k}"]`), fk2);
    const w2 = await watch('#units [data-k="h-pip"] .pic', 600);
    check(ph === 'walk' && stays && w2.mx >= 8, `${tag}: the killing tap plays its swing (${ph}, foe stays ${stays}, ${w2.mx} px)`);
    await page.waitForTimeout(700);
    check(!(await page.evaluate((k) => !!document.querySelector(`#units [data-k="${k}"]`), fk2)), `${tag}: then the foe pops and leaves`);
    await context.close();
  }

  // v1.175.1 the home fills the screen: the hub (party + Captain, Play on the next stage), 5 world cards with stars,
  // next stage, today's loot and the boss; no big empty area, no sideways scroll, the buttons on screen, keys work.
  for (const [VW, VH, theme] of [[390, 844, 'light'], [320, 568, 'dark'], [844, 390, 'dark']]) {
    const tag = `home ${VW}x${VH} ${theme}`;
    const { context, page } = await open(VW, { viewport: { width: VW, height: VH } });
    await fresh(page, theme);
    await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('og.pipparade.v1')); v.stars = { 0: 3, 1: 2, 2: 3, 3: 1, 4: 3, 5: 2 }; v.heroes.pip.xp = 160; v.captain = 'pip';
      v.gear.day = ''; v.gear.won = []; localStorage.setItem('og.pipparade.v1', JSON.stringify(v)); });
    await page.reload(); await page.addScriptTag({ content: BOT });
    const m = await page.evaluate(() => {
      const H = innerHeight, vis = (q) => { const e = document.querySelector(q); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; };
      let bot = 0; document.querySelectorAll('#wpick > *').forEach((e) => { if (e.offsetParent) bot = Math.max(bot, e.getBoundingClientRect().bottom); });
      const cards = [...document.querySelectorAll('#worlds .world')].map((e) => e.getBoundingClientRect());
      return { fill: Math.min(bot, H) / H, side: document.documentElement.scrollWidth > innerWidth + 1, play: vis('#b-play'), team: vis('#b-team'), how: vis('#b-how'), bag: vis('#b-bag'),
        cardsIn: cards.filter((r) => r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 1).length, H, W: innerWidth,
        playT: document.getElementById('b-play').textContent, team3: document.querySelectorAll('#team .tf').length, crown: !!document.querySelector('#team .tf.c-pip .capb'),
        k: document.querySelector('#worlds [data-w="1"]').textContent, kl: document.querySelector('#worlds [data-w="1"]').getAttribute('aria-label') };
    });
    check(m.fill >= 0.8 && !m.side, `${tag}: the home fills ${Math.round(m.fill * 100)}% of the height (>= 80%), no sideways scroll`);
    check(m.cardsIn === 5, `${tag}: all 5 world cards sit side by side or stacked, none cut off sideways`);
    check(m.play && m.play.b <= m.H && m.team && m.team.b <= m.H, `${tag}: Play and the party are on the first screen`);
    check(m.how && m.bag && m.bag.r <= m.W + 1 && (VH < 600 || m.bag.b <= m.H), `${tag}: How to play, Library and Bag are reachable${VH < 600 ? '' : ' on the first screen'}`);
    check(/^Play 2\.2 /.test(m.playT), `${tag}: Play names the next stage (${m.playT})`);
    check(m.team3 === 3 && m.crown, `${tag}: the hub shows the 3 heroes and the Captain's crown`);
    check(/2\/15/.test(m.k) && /Next: 2\.2/.test(m.k) && /Loot \u00d71/.test(m.k) && /loot drop left today/.test(m.kl), `${tag}: the Kitchen card: stars x/15, next stage, today's loot`);
    check(await page.locator('#worlds .world .wboss svg').count() === 5, `${tag}: each world shows its boss`);
    await shot(page, `pq-home-${theme}-${VW}x${VH}`);
    // keys: Tab reaches the party then Play; Enter on Play opens the world on that stage
    await page.focus('#b-team'); await page.keyboard.press('Tab');
    check(await page.evaluate(() => document.activeElement.id) === 'b-play', `${tag}: Tab goes from the party to Play`);
    await page.keyboard.press('Enter');
    check(await page.isVisible('#wsetup') && /Kitchen/.test(await page.textContent('#w-name')) && await page.getAttribute('#stages [data-st="6"]', 'aria-pressed') === 'true', `${tag}: Enter on Play opens the Kitchen on 2.2`);
    await page.click('#b-worlds'); await page.click('#b-team');
    check(await page.isVisible('#party') && await page.evaluate(() => !!document.activeElement.closest('#party')), `${tag}: a tap on the party opens the team setup with a hero focused`);
    await context.close();
  }

  // v1.175.0 worlds: the cards, a world's map and stage card with the party check, a boss fight with a Burn icon and a
  // resist chip, the back row and armour badges, the umbrella, the loot card naming its world; 390 / 320 / 844x390, light and dark
  const WSAVE = { v: 1, wv: 2, run: null, charm: 'light', stars: Object.fromEntries([...Array(9).keys()].map((i) => [i, 2])),
    heroes: { pip: { xp: 160 }, peg: { xp: 160 }, brew: { xp: 160 }, tuff: { xp: 90 }, nip: { xp: 90 }, zap: { xp: 160 } }, party: ['pip', 'peg', 'brew'], skills: { pip: 1 }, captain: null,
    gear: { own: { mitt: 2 }, on: { brew: [null, 'mitt'] }, dust: 0, pity: [0, 0], day: '', won: [], played: [] } };
  for (const [VW, VH, theme] of [[390, 844, 'light'], [320, 640, 'dark'], [844, 390, 'light'], [390, 844, 'dark']]) {
    const tag = `worlds ${VW}x${VH} ${theme}`;
    const { context, page } = await open(VW, { viewport: { width: VW, height: VH } });
    await fresh(page, theme);
    await page.evaluate((v) => localStorage.setItem('og.pipparade.v1', JSON.stringify(v)), WSAVE);
    await page.reload(); await page.addScriptTag({ content: BOT });
    check(await page.locator('#worlds .world.locked').count() === 3 && /Next: <b>2\.5/.test(await page.innerHTML('#worlds [data-w="1"]')), `${tag}: worlds 1-2 open, the Kitchen card says Next: 2.5`);
    check(!(await overflow(page)), `${tag}: the world cards have no sideways scroll`);
    await page.click('#worlds [data-w="1"]');
    check(await page.isVisible('#wsetup') && /Kitchen/.test(await page.textContent('#w-name')) && await page.getAttribute('#stages [data-st="9"]', 'aria-pressed') === 'true', `${tag}: the Kitchen map opens on its next stage, 2.5 (the boss)`);
    const card = await page.textContent('#scard');
    check(['Heat', 'Weak to Spell', 'Back row', 'Burn', 'Hot Crumbs', 'Front', 'Back'].every((t) => card.includes(t)), `${tag}: the stage card shows the world's question`);
    const fit = () => page.evaluate(() => [...document.querySelectorAll('#scard .pa')].map((x) => (x.classList.contains('ok') ? '+' : '-') + x.firstChild.nextSibling.textContent).join(' '));
    const f1 = await fit();
    check(/-Spell hitter/.test(f1) && /\+Back-row reach/.test(f1) && /\+Clean/.test(f1) && /\+Heat resist/.test(f1) && /\+Guard/.test(f1), `${tag}: the party check: ${f1}`);
    await page.click('[data-hero="peg"]'); await page.click('[data-hero="zap"]');
    const f2 = await fit();
    check(/\+Spell hitter/.test(f2) && /\+Back-row reach/.test(f2), `${tag}: swap Peg for Zap (Spark hits many): the check follows (${f2})`);
    check(!(await overflow(page)), `${tag}: the world's map has no sideways scroll`);
    await shot(page, `pq-wmap-${theme}-${VW}`);
    if (VW === 390 && theme === 'light') { // Escape / the header Back go back to the world cards
      await page.click('header.bar a[data-exit]'); check(await page.isVisible('#wpick'), `${tag}: the header Back returns to the world cards`);
      await page.click('#worlds [data-w="1"]');
    }
    // the boss: Hot Crumbs lands, a Burn icon with its stacks, Brew's Oven Mitt gives the party Heat resist
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(9, 'light', 4, ['pip', 'zap', 'brew'], { pip: 1, zap: 1, brew: 0 }); window.PQUI.advance(2);
      const S = window.PQUI.get(); S.wave = 1; S.foes = []; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.3); });
    let S = await st(page);
    check(S.foes.some((f) => f.kind === 'ember') && await page.locator('#units .u.f.back').count() >= 1 && await page.locator('#units .u .fbs').count() >= 1, `${tag}: back-row foes stand apart, the Tin Can wears its armour badge`);
    const xs = await page.evaluate(() => { const r = [...document.querySelectorAll('#units .u.f')].map((e) => [e.classList.contains('back'), e.offsetLeft]); return r; });
    check(xs.filter((x) => x[0]).every((b) => xs.filter((x) => !x[0]).every((f) => b[1] > f[1])), `${tag}: the back row stands behind the front row (${JSON.stringify(xs)})`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.wave = 2; S.foes = []; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.3);
      const t = S.foes.find((f) => f.kind === 'toast'); t.big = 0.1; t.cd = 99; S.heroes.forEach((h) => { h.cd = 99; }); window.PQUI.advance(2.8); });
    S = await st(page);
    check(S.heroes.every((h) => h.burn === 3), `${tag}: Hot Crumbs gives every hero Burn 3`);
    const land = VW > VH, sts = land ? '#hchips .sts' : '#heroes .sts';
    check(await page.locator(`${sts} .sti.s-burn`).count() === 3 && /^3$/.test((await page.textContent(`${sts} .sti.s-burn b`)).trim()), `${tag}: a Burn icon with its 3 stacks on each hero`);
    if (!land) {
      check(await page.locator('#heroes .sts .sti.res').count() === 3 && /-15%/.test(await page.textContent('#heroes .sts .sti.res')), `${tag}: the Oven Mitt +2: a Heat resist chip (15%) on every card`);
      check(/Burn 3/.test(await page.getAttribute('#heroes .sts', 'aria-label')) && /Heat resist 15%/.test(await page.getAttribute('#heroes .sts', 'aria-label')), `${tag}: the card's status says it in words`);
    }
    const hp0 = S.heroes.map((h) => h.hp);
    await page.evaluate(() => window.PQUI.advance(1));
    S = await st(page);
    check(S.heroes.every((h, i) => h.hp < hp0[i]), `${tag}: the Burn ticks`);
    await page.waitForTimeout(250);
    await shot(page, `pq-wboss-${theme}-${VW}`);
    // Brew Sip 3-chain cleans everyone
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['brew', 'brew', 'brew']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    S = await st(page);
    check(S.heroes.every((h) => !h.burn) && await page.locator(`${sts} .sti.s-burn`).count() === 0, `${tag}: a Sip 3-chain cleans every hero, the icons go`);
    // a win: the loot card names the Kitchen's own gear
    await page.evaluate(() => { const S = window.PQUI.get(); S.foes.forEach((f) => { f.hp = 1; }); S.meter = 20; window.PQUI.advance(0.1); });
    await page.click('#b-charm'); await page.evaluate(() => window.PQUI.advance(2));
    await page.waitForSelector('#ov', { state: 'visible', timeout: 5000 }).catch(() => null);
    check(/2\.5 Toaster Top cleared/.test(await page.textContent('#ov-panel')) && await page.locator('#ov-panel .loot').count() === 1, `${tag}: the win panel and its boss loot card`);
    check(!(await overflow(page)), `${tag}: the win panel has no sideways scroll`);
    await shot(page, `pq-wloot-${theme}-${VW}`);
    const sv = await page.evaluate(() => window.PQUI.save());
    check(sv.stars[9] >= 1 && sv.gear.won.includes(9), `${tag}: the save has 2.5 won today`);
    await page.click('#ov-home');
    check(!(await page.isDisabled('#stages [data-st="9"]')) && await page.locator('#worlds [data-w="2"].locked').count() === 0, `${tag}: the win opens the Bathroom`);
    await context.close();
  }
  // the umbrella: Umbrella Up on the page, a lid-off 3-chain knocks it off
  {
    const { context, page } = await open(390);
    await fresh(page, 'light');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(4, 'light', 2, ['pip', 'peg', 'brew'], { pip: 0, peg: 0, brew: 0 }); window.PQUI.advance(2);
      const S = window.PQUI.get(); S.wave = 2; S.foes = []; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.3);
      const u = S.foes.find((f) => f.kind === 'umb'); u.big = 0.1; S.heroes.forEach((h) => { h.cd = 99; }); window.PQUI.advance(3); });
    let S = await st(page);
    check(S.foes[0].umb > 0 && /Umbrella/.test(await page.textContent('#units .u.f.umb .tag')), 'umbrella: Umbrella Up shows on the boss');
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    S = await st(page);
    check(S.foes[0].umb === 0 && await page.locator('#units .u.f.umb').count() === 0, 'umbrella: a Shot 3-chain (lid-off) knocks it off');
    await context.close();
  }

  // reduced motion
  {
    const { context, page } = await open(320, { reducedMotion: 'reduce' });
    await fresh(page, 'light'); await openW(page, 0);
    await page.click('#b-start');
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.advance(6); });
    const an = await page.evaluate(() => { const b = document.querySelector('#lane .blk'); return b ? getComputedStyle(b).animationName : 'none'; });
    check(an === 'none', `reduced motion: no block animation (${an})`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0.1); });
    await page.click('#lane [data-i="0"]');
    check(await page.evaluate(() => !/shake/.test(document.getElementById('scene').className)), 'reduced motion: no screen shake');
    const tr = await page.evaluate(() => { const b = document.querySelector('#lane .blk'); return b ? getComputedStyle(b).transitionDuration : '0s'; });
    check(/^0s/.test(tr), `reduced motion: blocks jump, no slide (${tr})`);
    await page.waitForTimeout(250);
    const tfs = await page.evaluate(() => [...document.querySelectorAll('#units .u .pic, #units .u .pic svg, #scene')].map((e) => getComputedStyle(e).transform).filter((t) => t !== 'none'));
    check(tfs.length === 0, `reduced motion: no transform on the units or the scene after a hit (${tfs.join(' ')})`);
    const fz = await page.evaluate(() => window.PQUI.feel());
    check(fz.shows === 0 && fz.stat.stops.length === 0 && fz.stat.shakes === 0 && fz.stat.played === fz.stat.planned, `reduced motion: every hit shows at once, no stop, no shake (${JSON.stringify(fz.stat)})`);
    await shot(page, 'pq-reduced-320');
    await context.close();
  }

  // v1.183.1 calm world screen (design offline-apps-design/pipparade/world-screen): on every world's view, no text box
  // sits on another text box and none leaves the screen; 390 / 320 / 844x390, light and dark; a new save and one with all 5 worlds open.
  // Text boxes: each line of each text node; two lines of one paragraph may touch by a pixel (line-height), so a hit is
  // more than 2 px and a quarter of the shorter box.
  const OPEN = { v: 1, wv: 3, run: null, charm: 'light', stars: Object.fromEntries([...Array(24).keys()].map((i) => [i, 1 + (i % 3)])),
    heroes: { pip: { xp: 160 }, peg: { xp: 40 }, brew: { xp: 160 }, tuff: { xp: 90 }, nip: { xp: 90 }, zap: { xp: 160 } }, party: ['pip', 'peg', 'brew'], skills: {}, captain: null };
  const clash = (page) => page.evaluate(() => {
    const root = document.getElementById('wsetup'), boxes = [], bad = [];
    root.querySelectorAll('*').forEach((e) => {
      if (e.closest('[hidden], .sr-only')) return;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      e.childNodes.forEach((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return; const rg = document.createRange(); rg.selectNodeContents(n);
        [...rg.getClientRects()].forEach((r) => { if (r.width > 0 && r.height > 0) boxes.push({ e, r, t: e.textContent.trim().slice(0, 24) }); }); });
    });
    boxes.forEach((a, i) => {
      if (a.r.left < -0.5 || a.r.right > innerWidth + 0.5) bad.push('off screen: ' + a.t);
      for (let j = i + 1; j < boxes.length; j++) { const c = boxes[j]; if (a.e === c.e) continue;
        const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
        if (x > 2 && y > Math.max(2, 0.25 * Math.min(a.r.height, c.r.height))) bad.push('"' + a.t + '" on "' + c.t + '"'); }
    });
    // the map stops: no two stops, and no badge on another stop
    const st = [...root.querySelectorAll('.snode')].map((e) => e.getBoundingClientRect());
    st.forEach((a, i) => st.slice(i + 1).forEach((c) => { if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0) bad.push('stops touch'); }));
    return { bad, n: boxes.length };
  });
  for (const [VW, VH] of [[390, 844], [320, 640], [844, 390]]) for (const theme of ['light', 'dark']) for (const sv of ['new', 'open']) {
    const tag = `calm world ${VW}x${VH} ${theme} ${sv}`;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    await fresh(page, theme);
    if (sv === 'open') { await page.evaluate((s) => localStorage.setItem('og.pipparade.v1', JSON.stringify(s)), OPEN); await page.reload(); }
    for (const w of sv === 'open' ? [0, 1, 2, 3, 4] : [0]) {
      if (await page.isVisible('#wsetup')) await page.click('#b-worlds');
      await page.click(`#worlds [data-w="${w}"]`);
      const r = await clash(page);
      check(r.n > 20 && r.bad.length === 0, `${tag} world ${w + 1}: no text on text, none off screen (${r.n} boxes)` + (r.bad.length ? ': ' + r.bad.slice(0, 4).join(' | ') : ''));
      check(await page.isVisible('#w-name') && (await page.textContent('#w-name')).trim().length > 2, `${tag} world ${w + 1}: the world name shows`);
      check(!(await overflow(page)), `${tag} world ${w + 1}: no sideways scroll`);
      if (sv === 'open' && w === 2) await shot(page, `pq-calm-${theme}-${VW}`);
    }
    if (sv === 'new') check(await page.isHidden('#caps') && /Lv 3/.test(await page.textContent('#ultd')), `${tag}: no hero can be Captain yet: one line, no row of locked chips`);
    else check(await page.locator('#caps [data-cap]').count() === 3, `${tag}: a Lv 3 hero in the party: the Captain row shows`);
    check(sv === 'new' || await page.locator('#stages .snode .bt').count() === 0, `${tag}: the boss stop has no BOSS word`);
    await context.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
