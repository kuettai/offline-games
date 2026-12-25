// Browser test for Pip Swap tiers and bosses (v1.198.0, offline-apps-design/match3-game/tiers). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-tiers.js [outDir] [shotsDir]
// At 390 x 844, 320 x 568 and 844 x 390: the road rings each level by tier (10 easy, 5 medium, 5 hard) and branches to
// 2 bosses, shut until level 15 is won; winning level 10 opens the next world; a boss card (plum, 'Same board every
// try'); a boss in play (its look, the same board on Again, a belt that turns, a moth); a boss won from a saved game one
// swap short of its solver line (the boss panel, Next to Boss 2); an old v1 save keeps its stars. No side scroll, light
// only, 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-tiers');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const GAME = ORIGIN + SUB + 'games/pipswap/';
const KEY = 'og.pipswap.v1';
const E = require('../games/pipswap/pipswap.js');
const LINES = require('./data/pipswap-boss-lines.json');

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W0 = E.WORLDS[0];
const saveWith = (ids, extra) => JSON.stringify(Object.assign({ v: 2, best: Object.fromEntries(ids.map((n) => [n, { st: 2, sc: 5000 }])), open: {}, days: {}, cur: null, hint: false, tries: 1 }, extra || {}));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(o) {
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: 1, hasTouch: true,
      colorScheme: 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
    await page.addInitScript(([k, save]) => {
      if (!sessionStorage.getItem('ps-init')) { sessionStorage.setItem('ps-init', '1'); if (save) localStorage.setItem(k, save); }
    }, [KEY, o.save || null]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME + '?seed=7').catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => window.__pipswap);
    return { cx, page };
  }
  const S = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
  const idle = (page, t) => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: t || 8000 });
  const center = (page, i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
  const swap = async (page, a, b) => { const p = await center(page, a), q = await center(page, b); await page.touchscreen.tap(p[0], p[1]); await sleep(40); await page.touchscreen.tap(q[0], q[1]); await idle(page); };
  const noSide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const fits = (page) => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5 && b.left >= 0; });
  const shot = async (page, name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); } };

  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tag = W + 'x' + H;
    // ---- a new player: World 1's road by tier, bosses shut ----
    {
      const { cx, page } = await open({ W, H });
      await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
      const n = async (c) => page.locator('#worlds .node.' + c).count();
      check(await n('t-e') === 10 && await n('t-m') === 5 && await n('t-h') === 5 && await n('t-b') === 2, tag + ': 10 easy, 5 medium, 5 hard, 2 bosses on the road');
      check(await page.locator('#worlds .node.t-b[disabled]').count() === 2 && /win level 15 to open/.test(await page.getAttribute('#worlds .node.t-b', 'aria-label')), tag + ': bosses shut until 15, and say so');
      check(await page.locator('#worlds .gate.shut').count() === 1 && /locked: win level 15 to open/.test(await page.getAttribute('#gate', 'aria-label')) && /Win 15/.test(await page.textContent('#gate')), tag + ': the gate at the fork after 15 is shut, and says so');
      check(/1-10 easy/.test(await page.textContent('#wm-teach')), tag + ': the tier key');
      check(await noSide(page), tag + ': no side scroll on the road');
      await shot(page, 'road-new-' + tag);
      await cx.close();
    }
    // ---- level 10 won: World 2 opens; 15 won: the bosses open ----
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 10)) });
      check(!(await page.locator('.wcard[data-w="1"].locked').count()) && await page.locator('.wcard[data-w="2"].locked').count() === 1, tag + ': level 10 won opens World 2 (not 3)');
      await cx.close();
    }
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 15)) });
      await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
      check(await page.locator('#worlds .node.t-b:not([disabled])').count() === 2, tag + ': 15 won: both bosses open');
      await page.waitForFunction(() => !document.querySelector('#gate').classList.contains('shut'));
      check(/open/.test(await page.getAttribute('#gate', 'aria-label')) && /Bosses/.test(await page.textContent('#gate')) && await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).map.gate[0] === 1, KEY), tag + ': 15 won: the gate opens (once, saved)');
      await page.click(`#worlds .node[data-lv="${W0.boss[0]}"]`);
      check(await page.locator('#lcard.bc').count() === 1 && /Same board every try/.test(await page.textContent('#lcard')) && /Boss 1/.test(await page.textContent('#lcard h3')), tag + ': a boss card: plum, Boss 1, the same board every try');
      await shot(page, 'boss-card-' + tag);
      await page.click('#lc-go'); await page.waitForSelector('#v-play:not([hidden])');
      const s1 = await S(page);
      check(s1.id === W0.boss[0] && await page.locator('#v-play.bossplay').count() === 1 && /Boss 1/.test(await page.textContent('#lvl')), tag + ': in play: the boss look and its name');
      check(await fits(page), tag + ': the boss board fits');
      await shot(page, 'boss1-play-' + tag);
      // one swap: the outer ring turns (Spool Wheel)
      const B = E.level(W0.boss[0]).belt[0].path.map((q) => q[0] * 8 + q[1]);
      const line = LINES[W0.boss[0]];
      await swap(page, line[0][0], line[0][1]);
      const s2 = await S(page);
      check(s2.used === 1, tag + ': a swap played');
      const ref = E.start(E.level(W0.boss[0]), 1); E.move(ref, line[0][0], line[0][1]);
      check(B.every((i) => s2.p[i] === ref.p[i]) && s2.p.join() === ref.p.join(), tag + ': the page plays the boss exactly as the engine (belt turned, same drops)');
      await cx.close();
    }
    // ---- the moth boss: the same board on every try ----
    {
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 15)) });
      await page.evaluate((n) => { window.PipSwapUI.startLevel(n); }, W0.boss[1]);
      await page.waitForSelector('#v-play:not([hidden])');
      const a = await S(page);
      check(a.p.filter((v) => v === E.MOTH).length === 2, tag + ': two moths on the board');
      await page.evaluate(() => { window.PipSwapUI.toMap(); });
      await page.evaluate((n) => { window.PipSwapUI.sv.cur = null; window.PipSwapUI.startLevel(n); }, W0.boss[1]);
      const b = await S(page);
      check(a.p.join() === b.p.join(), tag + ': a new try: the same board');
      await shot(page, 'boss2-play-' + tag);
      await cx.close();
    }
    // ---- a boss won: its panel, Next goes to Boss 2 ----
    {
      const id = W0.boss[0], line = LINES[id], g = E.start(E.level(id), 1);
      line.slice(0, -1).forEach((m) => E.move(g, m[0], m[1]));
      const { cx, page } = await open({ W, H, save: saveWith(W0.ids.slice(0, 20), { cur: g }) });
      await page.waitForSelector('#v-play:not([hidden])');
      const last = line[line.length - 1];
      await swap(page, last[0], last[1]);
      await page.waitForSelector('#overlay.show', { timeout: 15000 });
      check(await page.locator('#overlay.ov-boss').count() === 1 && /Boss beaten/.test(await page.textContent('#ov-title')), tag + ': the boss win panel');
      check((await page.textContent('#ov-next')).trim() === 'Boss 2' && !(await page.isHidden('#ov-next')), tag + ': Next goes to Boss 2');
      check(/1 of 2 bosses beaten/.test(await page.textContent('#ov-sm')), tag + ': bosses beaten in the world');
      const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipswap.v1')));
      check(sv.v === 2 && sv.best[id] && sv.best[id].st >= 1, tag + ': the boss win is saved');
      await shot(page, 'boss-win-' + tag);
      await cx.close();
    }
  }
  // ---- map v2: every world's scene and road, Pip, the fork; no overlap, no cut words, 44 px taps ----
  const allOpen = saveWith([].concat(...E.WORLDS.map((w) => w.ids.slice(0, 12))));
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tag = 'map v2 ' + W + 'x' + H;
    const { cx, page } = await open({ W, H, save: allOpen });
    for (let wi = 0; wi < 7; wi++) {
      await page.click('#wback').catch(() => {});
      await page.locator(`.wcard[data-w="${wi}"]`).scrollIntoViewIfNeeded(); await page.click(`.wcard[data-w="${wi}"]`); await page.waitForSelector('#wmap:not([hidden])');
      const r = await page.evaluate((wi) => {
        const tr = document.querySelector('#worlds .track'), tb = tr.getBoundingClientRect(), nodes = [...tr.querySelectorAll('.node')], R = window.PipSwapMapPath.road(wi, tb.width);
        const rects = nodes.map((n) => n.getBoundingClientRect()), bad = [];
        const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {   // discs (round) apart, ring included
          const a = rects[i], b = rects[j], d = Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
          if (d < (a.width + b.width) / 2 + 4) bad.push(i + 1 + '/' + (j + 1));
        }
        nodes.forEach((n, i) => { const st = n.querySelector('.st'); if (st) rects.forEach((b, j) => { if (j !== i && hit(st.getBoundingClientRect(), b)) bad.push('stars ' + (i + 1) + ' on ' + (j + 1)); }); });
        const g = document.querySelector('#gate'), gb = g.getBoundingClientRect(), tagEl = g.querySelector('.gtag'), tg = tagEl.getBoundingClientRect();
        const inside = rects.concat([gb, tg]).every((b) => b.left >= tb.left - 0.5 && b.right <= tb.right + 0.5 && b.top >= tb.top - 0.5 && b.bottom <= tb.bottom + 0.5);
        const onRoad = nodes.every((n, i) => Math.abs(parseFloat(n.style.left) - R.nodes[i][0]) < 1 && Math.abs(parseFloat(n.style.top) - R.nodes[i][1]) < 1);
        const order = R.nodes.slice(0, 20).every((p, i, a) => !i || p[3] > a[i - 1][3]) && R.nodes[20][3] < R.nodes[21][3] && R.gate[2] < R.nodes[20][3];
        const nodeHit = rects.concat([gb]).every((b) => b.width >= 44 && b.height >= 44);
        const gNear = Math.hypot(R.gate[0] - R.nodes[14][0], R.gate[1] - R.nodes[14][1]);
        const ML = window.PipSwapMapLive, pip = tr.querySelector('.pip');
        return { n: nodes.length, bad, inside, onRoad, order, nodeHit, gNear, scene: !!tr.querySelector('canvas.scene'), amb: tr.querySelectorAll('.amb').length, here: ML.here, pip: !!pip,
          tagCut: tagEl.scrollWidth > tagEl.clientWidth + 1, side: document.documentElement.scrollWidth > innerWidth, gap: window.PipSwapMapPath.minGap(R) };
      }, wi);
      const w = tag + ' world ' + (wi + 1);
      check(r.n === 22 && r.scene && r.amb > 0 && r.pip, w + ': a scene, 22 stages, its ambient bits and Pip');
      check(r.onRoad && r.order, w + ': the stages sit on its road in play order; the gate before Boss 1, Boss 1 before Boss 2');
      check(r.bad.length === 0 && r.gap >= 60, w + ': no two stages touch (closest ' + Math.round(r.gap) + ' px)' + (r.bad.length ? ' ' + r.bad.join(' ') : ''));
      check(r.inside && !r.tagCut && !r.side, w + ': every stage, the gate and its tag inside the scene, no cut words, no side scroll');
      check(r.nodeHit, w + ': every stage and the gate are 44 px or more');
      check(r.gNear < 130, w + ': the gate sits at the fork after 15 (' + Math.round(r.gNear) + ' px)');
      check(r.here === 12, w + ': Pip stands on the next stage (13)');
      if (W === 390 && (wi === 0 || wi === 4)) await shot(page, `map2-w${wi + 1}-${W}`);
      // reduced motion: a tap lands Pip at once and opens the card
      const id = E.WORLDS[wi].ids[3];
      await page.click(`#worlds .node[data-lv="${id}"]`);
      const rm = await page.evaluate(() => ({ card: !document.querySelector('#lcard').hidden, here: window.PipSwapMapLive.here, walking: window.PipSwapMapLive.walking }));
      check(rm.card && rm.here === 3 && !rm.walking, w + ': reduced motion: Pip jumps to 4 and the card opens at once');
      await page.click('#lc-x');
    }
    await page.click('#wback');
    // the shut gate says what opens it
    await page.click('.wcard[data-w="0"]'); await page.click('#gate');
    check(/Win level 15 to open the gate/.test(await page.textContent('#toast').catch(() => '')), tag + ': a tap on the shut gate says how to open it');
    await cx.close();
  }
  // ---- map v2 with motion: Pip walks there, then the card; a second tap skips; a boss walk turns at 15 ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const tag = 'map v2 motion ' + W + 'x' + H;
    const { cx, page } = await open({ W, H, motion: true, save: saveWith(W0.ids.slice(0, 15)) });
    await page.click('.wcard[data-w="0"]'); await page.waitForSelector('#wmap:not([hidden])');
    await page.waitForFunction(() => window.PipSwapMapLive.here === 15 && !window.PipSwapMapLive.walking);
    check(await page.evaluate(() => window.PipSwapMapLive.animating), tag + ': the scene moves (ambient bits)');
    await page.click(`#worlds .node[data-lv="${W0.ids[4]}"]`);
    const mid = await page.evaluate(() => ({ walking: window.PipSwapMapLive.walking, card: !document.querySelector('#lcard').hidden }));
    check(mid.walking && !mid.card, tag + ': a tap: Pip walks, the card waits');
    await page.waitForFunction(() => !document.querySelector('#lcard').hidden, null, { timeout: 4000 });
    const at = await page.evaluate(() => { const ML = window.PipSwapMapLive, t = ML.test(), n = document.querySelector('#worlds .node[data-j="4"]'); return { here: t.here, dx: Math.abs(t.pos[0] - parseFloat(n.style.left)), dy: Math.abs(t.pos[1] - parseFloat(n.style.top)) }; });
    check(at.here === 4 && at.dx < 1 && at.dy < 1 && /Level 5/.test(await page.textContent('#lcard h3')), tag + ': Pip lands on 5, then its card opens');
    check(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).map.at[0], KEY) === W0.ids[4], tag + ': where Pip stands is saved');
    await page.click(`#worlds .node[data-lv="${W0.boss[1]}"]`);
    const legs = await page.evaluate(() => window.PipSwapMapLive.test());
    check(legs.walking && !(await page.isVisible('#lcard')), tag + ': a walk to Boss 2 starts and the old card closes');
    await page.click(`#worlds .node[data-lv="${W0.boss[1]}"]`);
    check(await page.evaluate(() => !window.PipSwapMapLive.walking && window.PipSwapMapLive.here === 21 && !document.querySelector('#lcard').hidden), tag + ': a second tap skips the walk: Boss 2\'s card');
    await page.click('#lc-x');
    await page.waitForFunction(() => !window.PipSwapMapLive.walking);
    await cx.close();
  }
  // ---- an old v1 save: every star kept by id, the bosses of a world past old level 15 open ----
  {
    const best = {}; for (let n = 1; n <= 20; n++) best[n] = { st: 1 + (n % 3), sc: 5000 };
    const { cx, page } = await open({ save: JSON.stringify({ v: 1, best, days: {}, cur: null, hint: true, tries: 1 }) });
    const total = Object.values(best).reduce((x, y) => x + y.st, 0);
    check((await page.textContent('#m-sum')).startsWith(total + ' of 462 stars'), 'v1 save: every star kept: ' + await page.textContent('#m-sum'));
    await page.click('.wcard[data-w="0"]');
    check(await page.locator('#worlds .node.t-b:not([disabled])').count() === 2 && await page.locator('#worlds .node.t-e[disabled], #worlds .node.t-m[disabled], #worlds .node.t-h[disabled]').count() === 0, 'v1 save: World 1 all open, its bosses too');
    await cx.close();
  }

  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\ne2e-pipswap-tiers: ${failures} check(s) failed` : '\ne2e-pipswap-tiers: all checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
