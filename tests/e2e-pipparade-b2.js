// Browser test for Pip Parade v1.190.0 (design offline-apps-design/pipparade/cq-mechanics 3.6-3.7): the charm pick with 4
// boss charms (locked until their boss), the Tricks (silver pips on the hero cards, the silver block, a tap), hero and
// Captain names not cut at 320, an old save's levels kept on the new curve, and the New charm note after a boss.
// 390x844, 320x640, 844x390, light and dark: no text on text, none cut or off screen. 0 outside requests, 0 console errors.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pipparade-b2.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { overflow, clash, inside } = require('./e2e-pq-util');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
// stages 1.1-1.5 won (Pillow Fort open), heroes at Lv 4-5 on the new curve (lc: 2), every hero open
const SAVE = (extra) => Object.assign({ v: 1, wv: 3, lc: 2, run: null, charm: 'light', stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 2 },
  heroes: { pip: { xp: 320 }, peg: { xp: 320 }, brew: { xp: 320 }, tuff: { xp: 200 }, nip: { xp: 200 }, zap: { xp: 200 } }, met: ['pip', 'peg', 'brew', 'zap', 'nip', 'tuff'],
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
  // leave the page first: its pagehide stores the open run, which would overwrite the save we set
  const load = async (page, s, theme) => { await page.goto('about:blank'); await page.goto(GAME); await page.evaluate(([s, t]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', t); if (s) localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); }, [s, theme]); await page.reload(); };

  for (const [VW, VH] of [[390, 844], [320, 640], [844, 390]]) for (const theme of ['light', 'dark']) {
    const tag = `${VW}x${VH} ${theme}`;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e) + (process.env.VERBOSE ? ' ' + e.stack : '')));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ': ' + m.text()); });
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }

    // ---- a new save: 6 charms, 4 locked with where they come from
    await load(page, null, theme);
    await page.click('#worlds [data-w="0"]');
    check(await page.locator('#charms [data-ch]').count() === 6 && await page.locator('#charms .ch.lk[disabled]').count() === 4, `${tag}: new save: 6 charms, 4 locked`);
    check(/Beat 1\.5/.test(await page.textContent('#charms [data-ch="fort"]')) && /Beat 4\.5/.test(await page.textContent('#charms [data-ch="key"]')), `${tag}: a locked charm says which boss opens it`);
    let r = await clash(page, '#charms'); check(r.n >= 6 && r.bad.length === 0, `${tag}: charms: no text on text, none cut (${r.n} boxes)` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));

    // ---- 1.5 won: Pillow Fort opens and can be picked; party and Captain names fit
    await load(page, SAVE(), theme);
    await page.click('#worlds [data-w="0"]');
    check(await page.locator('#charms .ch.lk').count() === 3 && !(await page.isDisabled('#charms [data-ch="fort"]')), `${tag}: 1.5 won: Pillow Fort is open`);
    await page.click('#charms [data-ch="fort"]');
    check((await page.evaluate(() => window.PQUI.save().charm)) === 'fort', `${tag}: Pillow Fort picked`);
    r = await clash(page, '#party, #caps, #charms'); check(r.bad.length === 0, `${tag}: party, Captain and charm names: none cut, none on another` + (r.bad.length ? ': ' + r.bad.slice(0, 4).join(' | ') : ''));
    check(/Knight · Lv 5/.test(await page.textContent('#party [data-hero="pip"]')), `${tag}: Pip's card says Knight · Lv 5`);
    r = await clash(page, '#wsetup', false); check(r.bad.length === 0, `${tag}: calm world holds` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(!(await overflow(page)), `${tag}: no sideways scroll`);
    if (VW !== 844) { await page.locator('#party').scrollIntoViewIfNeeded(); await shot(page, `pq-names-${theme}-${VW}`); await page.locator('#charms').scrollIntoViewIfNeeded(); await shot(page, `pq-charms-${theme}-${VW}`); }

    // ---- Tricks: silver pips on the cards, a silver block, a tap
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(10, 'light', 5, ['pip', 'peg', 'brew'], { pip: 1, peg: 0, brew: 0 }, null); });
    await page.evaluate(() => { const S = window.PQUI.get(); S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.2); S.heroes.forEach((h) => { h.cd = 99; }); S.foes.forEach((f) => { f.cd = 99; f.max = f.hp = 9999; f.big = 99; }); S.lane = []; S.tr.peg = 5; window.PQUI.advance(0); });
    check(await page.locator('#heroes .hc .pips.sv').count() === 3, `${tag}: Lv 5 heroes show silver pips`);
    check(await page.evaluate(() => [...document.querySelectorAll('#heroes .hc')].every((c) => { const p = c.querySelector('.pips.sv'); if (!p) return false; const a = p.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.bottom <= b.bottom + 0.5; })), `${tag}: the silver pips sit inside each hero card`);
    check(await page.locator('#heroes [data-hc="peg"] .pips.sv i.on').count() === 5, `${tag}: Peg's card shows 5 of 8`);
    await page.evaluate(() => { const S = window.PQUI.get(); S.tr.peg = window.PQ.TRICK.bar; window.PQUI.advance(0.1); });
    check(await page.locator('#lane .blk.silver').count() === 1, `${tag}: a silver block drops in`);
    check(/Silver block: Peg Trick, Shot as a 3-chain/.test(await page.getAttribute('#lane .blk.silver', 'aria-label')), `${tag}: the silver block's words`);
    check(await inside(page, '#lane .blk.silver .ul', '#lane .blk.silver') && await page.evaluate(() => { const u = document.querySelector('#lane .blk.silver .ul'); return u.textContent === 'TRICK' && u.scrollWidth <= u.clientWidth + 1; }), `${tag}: TRICK sits inside the block, not cut`);
    if (theme === 'light' || VW === 390) await shot(page, `pq-trick-${theme}-${VW}`);
    const at = await page.evaluate(() => window.PQUI.get().lane.indexOf('~peg'));
    await page.click(`#lane [data-i="${at}"]`);
    await page.evaluate(() => window.PQUI.advance(0));
    check(await page.evaluate(() => window.PQUI.get().tricks === 1 && !window.PQUI.get().lane.includes('~peg')) && /Trick/.test(await page.textContent('#skill')), `${tag}: a tap fires the Trick`);
    r = await clash(page, '#heroes'); check(r.bad.length === 0, `${tag}: hero cards with pips: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(!(await overflow(page)), `${tag}: no sideways scroll in the fight`);

    // ---- an old save (no lc): levels kept on the new curve, XP not lowered
    await load(page, SAVE({ lc: undefined, heroes: { pip: { xp: 550 }, peg: { xp: 150 }, brew: { xp: 80 }, tuff: { xp: 0 }, nip: { xp: 0 }, zap: { xp: 0 } } }), theme);
    const sv = await page.evaluate(() => window.PQUI.save());
    check(sv.lc === 2 && sv.heroes.pip.xp >= 550 && sv.heroes.peg.xp >= 150 && await page.evaluate((h) => [h.pip.xp, h.peg.xp, h.brew.xp].map(window.PQ.levelOf).join(), sv.heroes) === '7,4,3', `${tag}: an old save keeps Lv 7 / 4 / 3 on the new curve`);
    check(JSON.stringify(sv.stars) === JSON.stringify(SAVE().stars) && sv.met.length === 6, `${tag}: an old save keeps its stars and met`);

    // ---- beat 2.5 the first time: the New charm note
    await load(page, SAVE({ stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 2, 5: 1, 6: 1, 7: 1, 8: 1 } }), theme);
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(9, 'light', 5, ['pip', 'peg', 'brew'], { pip: 1, peg: 0, brew: 0 }, null); const S = window.PQUI.get(); S.wave = 2; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.2); S.foes.forEach((f) => { f.hp = 1; }); S.lane = ['peg', 'peg', 'peg']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    await page.evaluate(() => window.PQUI.advance(3));
    await page.waitForSelector('#ov-panel .opened', { timeout: 5000 }).catch(() => null);
    check(/New charm: Ice Cube/.test(await page.textContent('#ov-panel')), `${tag}: beating 2.5 the first time opens Ice Cube`);
    r = await clash(page, '#ov-panel'); check(r.bad.length === 0, `${tag}: the end panel: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await context.close();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade-b2: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
