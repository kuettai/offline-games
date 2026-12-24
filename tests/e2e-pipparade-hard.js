// Browser test for Pip Parade v1.194.0 (design offline-apps-design/pipparade/cq-mechanics 3.8-3.9): the Normal / Hard switch,
// a Hard stage (its words, the Mousetrap, a snap, a win into Hard stars), the Gauntlet card, go on and take the loot, a loss,
// and an old save. 390x844, 320x640, 844x390, light and dark: no text on text, none cut or off screen, no sideways scroll.
// 0 outside requests, 0 console errors. Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pipparade-hard.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { overflow, clash } = require('./e2e-pq-util');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const ALL = Object.fromEntries([...Array(25).keys()].map((i) => [i, 2]));
const SAVE = (extra) => Object.assign({ v: 1, wv: 3, lc: 2, run: null, charm: 'light', stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 2 },
  heroes: { pip: { xp: 900 }, peg: { xp: 900 }, brew: { xp: 900 }, tuff: { xp: 900 }, nip: { xp: 900 }, zap: { xp: 900 } }, met: ['pip', 'peg', 'brew', 'zap', 'nip', 'tuff'],
  party: ['pip', 'peg', 'brew'], skills: { pip: 1 }, captain: null }, extra || {});

(async () => {
  const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const GAME = `http://127.0.0.1:${PORT}${SUB}games/pipparade/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const load = async (page, s, theme) => { await page.goto('about:blank'); await page.goto(GAME); await page.evaluate(([s, t]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', t); if (s) localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); }, [s, theme]); await page.reload(); };
  const sv = (page) => page.evaluate(() => window.PQUI.save());
  // end the run's last wave at once (the engine decides; the page shows its own end panel)
  const winNow = (page) => page.evaluate(() => { const S = window.PQUI.get(); S.wave = window.PQ.STAGES[S.stage].waves.length - 1; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.2); S.foes.forEach((f) => { f.hp = 1; f.lid = 0; f.umb = 0; }); S.sk.peg = 2; S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0); }); // Peg Rain: every foe
  const loseNow = (page) => page.evaluate(() => { const S = window.PQUI.get(); S.heroes.forEach((h) => { h.hp = 1; h.sh = 0; }); S.foes.forEach((f) => { f.cd = 0; f.stun = 0; }); window.PQUI.advance(6); });

  for (const [VW, VH] of [[390, 844], [320, 640], [844, 390]]) for (const theme of ['light', 'dark']) {
    const tag = `${VW}x${VH} ${theme}`;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ': ' + m.text()); });
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }

    // ---- an old save (no hstars, no gnt): loads, keeps stars and met; the Kitchen has no Hard yet
    await load(page, SAVE(), theme);
    let s = await sv(page);
    check(JSON.stringify(s.stars) === JSON.stringify(SAVE().stars) && s.met.length === 6 && s.hstars && s.gnt && s.gnt.best === 0, `${tag}: an old save keeps stars and met, gets hstars and gnt`);
    await page.click('#worlds [data-w="1"]');
    check(await page.isHidden('#w-mode'), `${tag}: no Hard before the world's Normal boss`);
    await page.click('#b-worlds');
    check(await page.isHidden('#gaunt'), `${tag}: no Gauntlet card before the Attic`);
    await load(page, SAVE({ stars: Object.fromEntries([...Array(20).keys()].map((i) => [i, 2])) }), theme);
    check(/Beat 5\.5/.test(await page.textContent('#gaunt')) && await page.locator('#b-gaunt').count() === 0, `${tag}: in the Attic the Gauntlet card says how it opens`);
    await load(page, SAVE(), theme);

    // ---- the Hallway's Hard: the switch, the Hard map, the words
    await page.click('#worlds [data-w="0"]');
    check(await page.isVisible('#w-mode') && await page.locator('#w-mode [data-mode]').count() === 2, `${tag}: the Normal / Hard switch shows`);
    await page.click('#w-mode [data-mode="1"]');
    check((await page.getAttribute('#w-mode [data-mode="1"]', 'aria-pressed')) === 'true' && await page.locator('#stages.hard').count() === 1, `${tag}: Hard is on, the map is the Hard map`);
    check(await page.locator('#scard .hnote').count() === 1 && /Mousetrap/.test(await page.textContent('#scard .hnote')) && await page.locator('#scard .sloot').count() === 0, `${tag}: the stage card says what Hard adds, no loot line`);
    check(await page.locator('#stages .snode:not([disabled])').count() === 1, `${tag}: only Hard 1.1 is open`);
    let r = await clash(page, '#w-mode, #scard'); check(r.bad.length === 0, `${tag}: switch and stage card: nothing cut or on another` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    r = await clash(page, '#wsetup', false); check(r.bad.length === 0, `${tag}: calm world holds on Hard` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(!(await overflow(page)), `${tag}: no sideways scroll`);
    await page.locator('#w-mode').scrollIntoViewIfNeeded(); await shot(page, `pq-hardmap-${theme}-${VW}`);

    // ---- a Hard stage: its title, the Mousetrap, a snap, a win
    await page.evaluate(() => window.PQUI.manual());
    await page.click('#b-start');
    await page.evaluate(() => { const S = window.PQUI.get(); S.walk = 0.1; window.PQUI.advance(0.2); });
    check(await page.evaluate(() => window.PQUI.get().hard === 1) && /Hard/.test(await page.textContent('#room')), `${tag}: the fight is Hard and says so`);
    check(await page.evaluate(() => window.PQUI.get().foes.some((f) => f.kind === 'trap')) && await page.locator('#units .u.f').count() >= 2, `${tag}: a Mousetrap stands in the wave`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.foes.forEach((f) => { if (f.kind !== 'trap') f.hp = 0; f.cd = 99; }); S.foes = S.foes.filter((f) => f.hp > 0); S.foes.forEach((f) => { f.max = f.hp = 999; }); S.heroes.forEach((h) => { h.cd = 99; }); S.lane = ['pip', 'pip', 'pip']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    await page.waitForTimeout(500);
    check(await page.evaluate(() => window.PQUI.get().snaps === 1) && await page.locator('#floats .fl.snapf').count() >= 1, `${tag}: a 3-chain into the Mousetrap snaps back`);
    if (VW !== 844 || theme === 'light') await shot(page, `pq-snap-${theme}-${VW}`);
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-panel #ov-hnext', { timeout: 5000 }).catch(() => null);
    s = await sv(page);
    check(/Hard cleared/.test(await page.textContent('#ov-panel')) && s.hstars[0] > 0 && s.stars[0] === 3, `${tag}: a Hard win: Hard stars kept apart, Normal stars unchanged`);
    r = await clash(page, '#ov-panel'); check(r.bad.length === 0, `${tag}: the Hard end panel: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await page.click('#ov-home');

    // ---- the Gauntlet: start, beat boss 1, take the loot; again, go on, lose
    await load(page, SAVE({ stars: ALL }), theme);
    check(await page.locator('#b-gaunt').count() === 1, `${tag}: after the Dust King the Gauntlet opens`);
    r = await clash(page, '#gaunt'); check(r.bad.length === 0, `${tag}: the Gauntlet card: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    if (VW !== 844) { await page.locator('#gaunt').scrollIntoViewIfNeeded(); await shot(page, `pq-gaunt-${theme}-${VW}`); }
    const dust0 = (await sv(page)).gear.dust;
    await page.evaluate(() => window.PQUI.manual());
    await page.click('#b-gaunt');
    check(await page.evaluate(() => window.PQUI.get().gk === 0 && window.PQUI.get().foes.length === 0) && /Gauntlet 1\/4/.test(await page.textContent('#room')), `${tag}: the Gauntlet starts at boss 1`);
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-take', { timeout: 5000 }).catch(() => null);
    check(/Boss 1 of 4 beaten/.test(await page.textContent('#ov-panel')) && await page.locator('#ov-goon').count() === 1, `${tag}: after boss 1: go on or take the loot`);
    r = await clash(page, '#ov-panel'); check(r.bad.length === 0, `${tag}: the Gauntlet panel: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await shot(page, `pq-gpanel-${theme}-${VW}`);
    await page.click('#ov-take');
    s = await sv(page);
    check(s.gear.dust === dust0 + 3 && s.gnt.best === 1 && s.gnt.runs === 1 && !s.run, `${tag}: Take: +3 dust, best 1`);
    await page.click('#b-gaunt');
    await page.evaluate(() => { const S = window.PQUI.get(); S.heroes[0].hp = Math.round(S.heroes[0].max * 0.3); });
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-goon', { timeout: 5000 }).catch(() => null);
    await page.click('#ov-goon');
    check(await page.evaluate(() => { const S = window.PQUI.get(); return S.gk === 1 && S.heroes[0].hp < S.heroes[0].max; }) && /Gauntlet 2\/4/.test(await page.textContent('#room')), `${tag}: Go on: boss 2, HP carried`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.walk = 0.1; window.PQUI.advance(0.2); });
    await loseNow(page);
    await page.waitForSelector('#ov-gagain', { timeout: 5000 }).catch(() => null);
    s = await sv(page);
    check(/The Gauntlet ends/.test(await page.textContent('#ov-panel')) && s.gear.dust === dust0 + 3 && s.gnt.best === 1 && s.gnt.runs === 2, `${tag}: a loss: the run's loot is lost, best kept`);
    await context.close();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade-hard: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
