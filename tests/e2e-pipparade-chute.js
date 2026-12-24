// Browser test for Pip Parade v1.195.0 (design offline-apps-design/pipparade/cq-mechanics 3.10-3.11): the Laundry Chute
// card (today's ban by the local date, a party that has a banned hero, a floor won into dust and the next floor), the
// Keepsakes shelf and the Night Owl secret, a keepsake found after a run, and the Gauntlet's between-bosses panel kept
// over a reload (Go on resumes, Take banks the dust). 390x844, 320x640, 844x390, light and dark: no text on text, none cut
// or off screen, no sideways scroll. 0 outside requests, 0 console errors.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pipparade-chute.js [outDir] [shotsDir]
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
const STARS = (n) => Object.fromEntries([...Array(n).keys()].map((i) => [i, 2]));
const SAVE = (extra) => Object.assign({ v: 1, wv: 3, lc: 2, run: null, charm: 'light', stars: STARS(15),
  heroes: { pip: { xp: 900 }, peg: { xp: 900 }, brew: { xp: 900 }, tuff: { xp: 900 }, nip: { xp: 900 }, zap: { xp: 900 } }, met: ['pip', 'peg', 'brew', 'zap', 'nip', 'tuff'],
  party: ['pip', 'peg', 'brew'], skills: {}, captain: null }, extra || {});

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
  const winNow = (page) => page.evaluate(() => { const S = window.PQUI.get(), st = window.PQ.stageOf(S); S.wave = st.waves.length - 1; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.2); S.foes.forEach((f, i) => { f.hp = i ? 0 : 1; f.lid = 0; f.umb = 0; }); S.relays = 1; const h = S.party.find((id) => !window.PQ.hero(S, id).down); S.lane = [h, h, h]; window.PQUI.advance(0); }); // one foe left at 1 HP; any hero's 3-chain ends it

  for (const [VW, VH] of [[390, 844], [320, 640], [844, 390]]) for (const theme of ['light', 'dark']) {
    const tag = `${VW}x${VH} ${theme}`;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ': ' + m.text()); });
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }

    // ---- before 3.5: no Chute card; an old save gets chute, keep, keepc and keeps its stars and met
    await load(page, SAVE({ stars: STARS(5) }), theme);
    let s = await sv(page);
    check(await page.isHidden('#chute') && s.chute && s.chute.best === 0 && s.keep && s.keepc && JSON.stringify(s.stars) === JSON.stringify(STARS(5)) && s.met.length === 6, `${tag}: an old save gets chute and keep, keeps stars and met; no Chute card yet`);

    // ---- the Chute: today's ban; a party with a banned hero must change; an allowed party starts floor 1
    const ban = await page.evaluate(() => window.PQ.chuteBan(window.PQGear.today(), 0));
    const party = ['tuff', 'pip', 'peg', 'brew', 'zap', 'nip'].filter((id) => !ban.includes(id)).slice(0, 3);
    await load(page, SAVE({ party: [ban[0]].concat(party.slice(0, 2)) }), theme);
    check(await page.isVisible('#chute') && new RegExp(await page.evaluate((b) => window.PQ.HEROES[b].name, ban[0])).test(await page.textContent('#chute .cbans')), `${tag}: the Chute card names today's ban (${ban[0]})`);
    check(await page.locator('#b-chparty').count() === 1 && await page.locator('#b-chute').count() === 0 && /sits out today/.test(await page.textContent('#chute')), `${tag}: a party with today's banned hero is told to change`);
    let r = await clash(page, '#chute, #b-keep'); check(r.bad.length === 0, `${tag}: the Chute card and Keepsakes button: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(!(await overflow(page)), `${tag}: no sideways scroll on Home`);
    await page.locator('#chute').scrollIntoViewIfNeeded(); await shot(page, `pq-chute-${theme}-${VW}`);
    await load(page, SAVE({ party }), theme);
    const dust0 = (await sv(page)).gear.dust;
    await page.evaluate(() => window.PQUI.manual());
    await page.click('#b-chute');
    check(await page.evaluate(() => window.PQUI.get().cf != null && window.PQUI.get().cf % 10 === 0) && /Chute 1 Lint Trap/.test(await page.textContent('#room')), `${tag}: floor 1 starts and says so`);
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-panel #ov-home', { timeout: 5000 }).catch(() => null);
    s = await sv(page);
    check(/Floor 1 cleared/.test(await page.textContent('#ov-panel')) && s.chute.done === 1 && s.chute.best === 1 && s.gear.dust === dust0 + 1, `${tag}: floor 1 won: +1 dust, floor 2 next, best 1`);
    check(/Keepsake found: .*Ribbon Spool/.test(await page.textContent('#ov-panel')) && s.keep.spool, `${tag}: a Relay in the run finds the Ribbon Spool`);
    r = await clash(page, '#ov-panel'); check(r.bad.length === 0, `${tag}: the floor's end panel: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await shot(page, `pq-chuteend-${theme}-${VW}`);
    await page.click('#ov-home');
    check(/Floor 2 of 10/.test(await page.textContent('#chute')) && /Best: 1/.test(await page.textContent('#chute')), `${tag}: Home shows floor 2 today, best 1`);

    // ---- Keepsakes: the shelf, the Night Owl secret
    check(/1\/12/.test(await page.textContent('#b-keep')), `${tag}: the Keepsakes button counts 1 of 12`);
    await page.click('#b-keep');
    check(await page.locator('#ov-panel .kp').count() === 12 && await page.locator('#ov-panel .kp.got').count() === 1, `${tag}: the shelf shows 12, 1 found`);
    r = await clash(page, '#ov-panel'); check(r.bad.length === 0, `${tag}: the shelf: nothing cut or on another` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await shot(page, `pq-shelf-${theme}-${VW}`);
    await page.click('#ov-kclose');
    if (VW !== 844) { for (let i = 0; i < 7; i++) await page.click('#h-home'); } else await page.evaluate(() => { for (let i = 0; i < 7; i++) document.getElementById('h-home').click(); }); // the title is hidden on a turned phone
    check((await sv(page)).keep.owl != null && /2\/12/.test(await page.textContent('#b-keep')), `${tag}: 7 taps on the title find the Night Owl`);

    // ---- the Gauntlet panel survives a reload: Go on resumes; Take banks the dust
    await load(page, SAVE({ stars: STARS(25) }), theme);
    const g0 = (await sv(page)).gear.dust;
    await page.evaluate(() => window.PQUI.manual());
    await page.click('#b-gaunt');
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-goon', { timeout: 5000 }).catch(() => null);
    check((await sv(page)).gpend && (await sv(page)).gpend.k === 1, `${tag}: the between-bosses panel is saved`);
    await page.reload();
    check(/Gauntlet paused/.test(await page.textContent('#gaunt')) && await page.locator('#b-gon').count() === 1 && await page.locator('#b-gtake').count() === 1, `${tag}: after a reload Home offers Go on or Take`);
    r = await clash(page, '#gaunt'); check(r.bad.length === 0, `${tag}: the paused Gauntlet card: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await page.evaluate(() => window.PQUI.manual());
    await page.click('#b-gon');
    check(await page.evaluate(() => window.PQUI.get().gk === 1) && !(await sv(page)).gpend, `${tag}: Go on after a reload: boss 2`);
    await winNow(page); await page.click('#lane [data-i="0"]'); await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-goon', { timeout: 5000 }).catch(() => null);
    await page.reload();
    await page.click('#b-gtake');
    s = await sv(page);
    check(!s.gpend && s.gear.dust === g0 + 8 && s.gnt.best === 2 && await page.locator('#b-gaunt').count() === 1, `${tag}: Take after a reload banks 8 dust, best 2`);
    await context.close();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade-chute: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
