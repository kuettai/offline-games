// Browser test for Pip Parade v1.187.0 (design offline-apps-design/pipparade/cq-mechanics): the Relay cue (bar over the
// lane, lit blocks with the size they fire at), the Tick back marker (a clock by a foe with a big hit, the "+n s" pop) and
// the Errands panel (cards, Take, New), and an old save keeping its stars and met list. 390x844, 320x640, 844x390, light
// and dark: no text on text, nothing cut or off screen, no sideways scroll. 0 outside requests, 0 console errors.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pipparade-cq.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

// A save with the first 7 stages won (World 2 open, Errands open), heroes at Lv 3-4. met / wopen kept as given.
const SAVE = (extra) => Object.assign({ v: 1, wv: 3, run: null, charm: 'light', stars: { 0: 3, 1: 3, 2: 2, 3: 3, 4: 1, 5: 2, 6: 1 },
  heroes: { pip: { xp: 160 }, peg: { xp: 90 }, brew: { xp: 160 }, tuff: { xp: 0 }, nip: { xp: 0 }, zap: { xp: 90 } }, party: ['pip', 'peg', 'brew'], skills: { pip: 1 }, captain: null }, extra || {});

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
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  // text boxes inside `sel`: none on another (a hit is > 2 px and a quarter of the shorter box), none off screen, none cut
  const clash = (page, sel, cut = true) => page.evaluate(([sel, cut]) => {
    const boxes = [], bad = [];
    document.querySelectorAll(sel).forEach((root) => root.querySelectorAll('*').forEach((e) => {
      if (e.closest('[hidden], .sr-only')) return;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (cut && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible') bad.push('cut: ' + e.textContent.trim().slice(0, 24));
      e.childNodes.forEach((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return; const rg = document.createRange(); rg.selectNodeContents(n);
        [...rg.getClientRects()].forEach((r) => { if (r.width > 0 && r.height > 0) boxes.push({ e, r, t: e.textContent.trim().slice(0, 24) }); }); });
    }));
    boxes.forEach((a, i) => {
      if (a.r.left < -0.5 || a.r.right > innerWidth + 0.5) bad.push('off screen: ' + a.t);
      for (let j = i + 1; j < boxes.length; j++) { const c = boxes[j]; if (a.e === c.e) continue;
        const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
        if (x > 2 && y > Math.max(2, 0.25 * Math.min(a.r.height, c.r.height))) bad.push('"' + a.t + '" on "' + c.t + '"'); }
    });
    return { bad, n: boxes.length };
  }, [sel, cut]);
  const inside = (page, a, b) => page.evaluate(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b); if (!x || !y) return false;
    const r = x.getBoundingClientRect(), q = y.getBoundingClientRect(); return r.left >= q.left - 0.5 && r.right <= q.right + 0.5 && r.top >= q.top - 0.5 && r.bottom <= q.bottom + 0.5; }, [a, b]);

  for (const [VW, VH] of [[390, 844], [320, 640], [844, 390]]) for (const theme of ['light', 'dark']) {
    const tag = `${VW}x${VH} ${theme}`;
    const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ': ' + m.text()); });
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }
    // an old save (no err): loads, keeps its stars, met and wopen; Errands open
    const old = SAVE({ met: ['pip', 'peg', 'brew', 'zap'], wopen: [0, 1] });
    await page.evaluate(([s, t]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', t); localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); }, [old, theme]);
    await page.reload();
    const sv = await page.evaluate(() => window.PQUI.save());
    check(JSON.stringify(sv.stars) === JSON.stringify(old.stars) && JSON.stringify(sv.met) === JSON.stringify(old.met) && JSON.stringify(sv.wopen) === JSON.stringify(old.wopen), `${tag}: an old save keeps its stars, met and wopen`);
    check(sv.err && sv.err.list.length === 3, `${tag}: an old save gets 3 errands`);

    // ---- Errands panel on the world screen
    await page.click('#worlds [data-w="1"]');
    check(await page.isVisible('#errs') && await page.locator('#errs .err').count() === 3, `${tag}: the Errands panel shows 3 cards`);
    check(/2\.3/.test(await page.textContent('#errs .err.wq')), `${tag}: the world errand points at 2.3 first`);
    let r = await clash(page, '#errs'); check(r.n >= 6 && r.bad.length === 0, `${tag}: Errands: no text on text, none cut or off screen (${r.n} boxes)` + (r.bad.length ? ': ' + r.bad.slice(0, 4).join(' | ') : ''));
    r = await clash(page, '#wsetup', false); check(r.bad.length === 0, `${tag}: calm world still holds with Errands` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(!(await overflow(page)), `${tag}: no sideways scroll on the world screen`);
    // a done errand: Take gives its XP and a new card comes
    const xp0 = sv.heroes.zap.xp;
    await page.evaluate(() => { const s = window.PQUI.save(); const e = s.err.list.find((x) => x.w === 1); e.have = e.n; localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); });
    await page.reload(); await page.click('#worlds [data-w="1"]');
    check(await page.locator('#errs [data-etake]').count() === 1, `${tag}: a done errand has a Take button`);
    r = await clash(page, '#errs'); check(r.bad.length === 0, `${tag}: a done card: nothing cut` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    await page.locator('#errs .err').first().scrollIntoViewIfNeeded(); await shot(page, `pq-err-${theme}-${VW}`);
    await page.click('#errs [data-etake]');
    const s2 = await page.evaluate(() => window.PQUI.save());
    check(s2.heroes.zap.xp === xp0 + 30 && s2.err.wq[1] === 1 && s2.err.list.length === 3 && /2\.4/.test(await page.textContent('#errs .err.wq')), `${tag}: Take: +30 XP Zap, the world errand moves to 2.4`);
    const before = await page.evaluate(() => JSON.stringify(window.PQUI.save().err.list[1]));
    await page.click('#errs [data-enew]');
    check(await page.evaluate((b) => JSON.stringify(window.PQUI.save().err.list[1]) !== b && window.PQUI.save().err.list.length === 3, before), `${tag}: New swaps a random errand`);

    // ---- the fight: the Tick back clock (2.5 Toaster Top's boss wave) and the Relay cue
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(9, 'light', 5, ['pip', 'peg', 'brew'], { pip: 1, peg: 0, brew: 0 }, null); });
    await page.evaluate(() => { const S = window.PQUI.get(); S.wave = 2; S.phase = 'walk'; S.walk = 0.1; window.PQUI.advance(0.2);
      S.heroes.forEach((h) => { h.cd = 99; }); S.foes.forEach((f) => { f.cd = 99; f.max = f.hp = 9999; if (window.PQ.FOES[f.kind].big) { f.big = 3; f.wind = 0; } }); S.lane = []; window.PQUI.advance(0); });
    check(await page.locator('#units .u.f .clk').count() >= 1, `${tag}: a foe with a big hit shows its clock`);
    check(await inside(page, '#units .u.f .clk', '#scene'), `${tag}: the clock sits inside the scene`);
    r = await clash(page, '#scene'); check(r.bad.length === 0, `${tag}: the scene: no text on text with the clock` + (r.bad.length ? ': ' + r.bad.slice(0, 3).join(' | ') : ''));
    check(/in 3 s/.test(await page.getAttribute('#scene', 'aria-label')), `${tag}: the scene words say when the big hit comes`);
    const t1 = await page.textContent('#units .u.f.boss .clk b');
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['peg']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    await page.waitForTimeout(450);
    check(await page.locator('#floats .fl.tickf').count() >= 1, `${tag}: a Shot shows the +1.5 s pop`);
    await page.evaluate(() => window.PQUI.advance(0));
    const t2 = await page.textContent('#units .u.f.boss .clk b');
    check(parseFloat(t2) > parseFloat(t1), `${tag}: the clock moved back (${t1} -> ${t2})`);
    if (theme === 'light' || VW === 390) await shot(page, `pq-tick-${theme}-${VW}`);
    // Relay: a 3-chain lights the bar; the other heroes' blocks glow with the size they fire at
    await page.evaluate(() => { const S = window.PQUI.get(); S.lane = ['pip', 'pip', 'pip', 'peg', 'peg', 'brew']; window.PQUI.advance(0); });
    await page.click('#lane [data-i="0"]');
    await page.evaluate(() => window.PQUI.advance(0));
    check(await page.isVisible('#rlybar'), `${tag}: Relay: the bar shows`);
    check(await page.locator('#lane .blk.rly').count() === 3, `${tag}: Relay: 3 lit blocks (Peg x2, Brew x1)`);
    check((await page.locator('#lane .blk .rup').allTextContents()).join(',') === 'x3,x2', `${tag}: Relay: the lit groups say x3 and x2`);
    check(/Relay: fires as a 3-chain/.test(await page.getAttribute('#lane .blk.rly >> nth=1', 'aria-label')), `${tag}: Relay: the block's words say it`);
    check(await page.evaluate(() => { const b = document.getElementById('rlybar').getBoundingClientRect(), l = document.getElementById('lane').getBoundingClientRect(); return b.bottom <= l.top + 0.5 && b.left >= l.left - 12 && b.right <= l.right + 12; }), `${tag}: Relay: the bar sits above the lane, not on the blocks`);
    check(await page.evaluate(() => [...document.querySelectorAll('#lane .blk .rup')].every((u) => { const r = u.getBoundingClientRect(), b = u.parentElement.getBoundingClientRect(); return r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.bottom <= b.bottom + 0.5 && u.scrollWidth <= u.clientWidth + 1; })), `${tag}: Relay: each size tag sits inside its block, not cut`);
    check(await page.evaluate(() => { const u = document.querySelector('#lane .blk .rup'), n = u && u.parentElement.querySelector('.n'); if (!n || !n.textContent) return true; const a = u.getBoundingClientRect(), b = n.getBoundingClientRect(); return Math.min(a.right, b.right) <= Math.max(a.left, b.left) || Math.min(a.bottom, b.bottom) <= Math.max(a.top, b.top); }), `${tag}: Relay: the size tag does not cover the chain count`);
    check(/Relay/.test(await page.textContent('#skill')), `${tag}: Relay: the skill line says it`);
    await shot(page, `pq-relay-${theme}-${VW}`);
    await page.click('#lane [data-i="0"]'); // Peg x2 fires as a 3-chain
    await page.evaluate(() => window.PQUI.advance(0));
    check(await page.evaluate(() => window.PQUI.get().relays === 1 && window.PQUI.get().relayT === 0) && await page.locator('#lane .blk.rly').count() === 0 && await page.isHidden('#rlybar'), `${tag}: Relay used: the cue goes`);
    check(!(await overflow(page)), `${tag}: no sideways scroll in the fight`);
    await context.close();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipparade-cq: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failures ? 1 : 0);
})();
