// Browser test for Spot the Difference. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-spotdiff.js [outDir]
// Categories card (New, not in My games), start panel, taps in both pictures, a wrong tap (+5 s), a tap on a
// found one (free), Hint (+20 s, in both), pause hides the pictures, reload reopens paused, a clear (stars,
// Stats, next picture), the picture list (both styles), codes (form and ?p=), Daily (button and ?daily),
// reduced motion, Exit saves, 390 / 320 / 900 px, dark, the 8 new themes (each won at 320 / 360 / 390, light
// and dark), offline, and no outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const S = require('../games/spotdiff/spotdiff.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-spotdiff');
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8675-8699').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/spotdiff/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    // Chrome may ask for /favicon.ico on the icons/icon.svg stop page; the test server has none there.
    page.on('console', (m) => { if (m.type() === 'error' && !/\/favicon\.ico$/.test(m.location().url || '')) errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.spotdiff.v1')));
  const mode = (page) => page.evaluate(() => SpotDiff.ui.mode);
  const ui = (page) => page.evaluate(() => ({ found: SpotDiff.ui.found, wrong: SpotDiff.ui.wrong, hints: SpotDiff.ui.hints, ms: SpotDiff.ui.ms, code: SpotDiff.ui.lv.code, day: SpotDiff.ui.day }));
  const panelShown = (page, title) => page.waitForFunction((t) => !document.getElementById('panel').hidden &&
    document.getElementById('pn-title').textContent.includes(t), title, { timeout: 5000 }).then(() => true, () => false);
  // Screen point of picture units (x, y) in picture 'L' or 'R'.
  const at = (page, side, x, y) => page.evaluate(([s, px, py]) => {
    const svg = document.querySelector('svg.sc[data-side="' + s + '"]'), pt = svg.createSVGPoint();
    pt.x = px; pt.y = py;
    const q = pt.matrixTransform(svg.getScreenCTM());
    return { x: q.x, y: q.y };
  }, [side, x, y]);
  const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // The rewards card (js/link-toast.js) sits over the lower picture for ~10 s after a win: a player closes it first.
  const noToast = (page) => page.evaluate(() => { const t = document.querySelector('.ln-toast'); if (t && !t.hidden) t.querySelector('.lt-x').click(); });
  const tapAt = async (page, side, x, y) => { await noToast(page); await frames(page); const p = await at(page, side, x, y); await page.mouse.click(p.x, p.y); await page.waitForTimeout(30); };
  const tapDiff = async (page, i, side, ring) => {
    const lv = await page.evaluate(() => SpotDiff.ui.lv);
    const r = lv.diffs[i].rings[ring || 0];
    await tapAt(page, side, r.cx, r.cy);
  };
  // A point no circle covers.
  function emptySpot(lv) {
    for (let y = 20; y < S.H; y += 9) for (let x = 20; x < S.W; x += 9) if (S.hitTest(lv, x, y) < 0) return { x, y };
    return null;
  }
  const shown = (page, i) => page.evaluate((k) => [...document.querySelectorAll('.hit[data-i="' + k + '"]')].map((g) => getComputedStyle(g).display !== 'none'), i);

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) {
      const r = await page.goto(BASE).catch(() => null);
      if (r && r.ok()) break;
      await new Promise((r2) => setTimeout(r2, 250));
    }
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    check(await page.locator('#mine-list a[href="games/spotdiff/"]').count() === 0, 'not in My games for a new player');
    await page.goto(BASE + '#categories');
    await page.waitForSelector('#view-cats:not([hidden])');
    const card = page.locator('a.card[href="games/spotdiff/"]');
    check(await card.count() === 1 && (await card.textContent()).includes('Spot the Difference') && await card.locator('svg').count() > 0,
      'Categories has a Spot the Difference card with its icon');
    {
      // A player who saw every other game before this one came: Spot the Difference has the New mark.
      const { context: cn, page: pn } = await newPage(390);
      const ids = require('../js/menu.js').GAMES.map((g) => g.id).filter((id) => id !== 'spotdiff');
      await pn.addInitScript((seen) => { if (!localStorage.getItem('og.mygames.v1')) localStorage.setItem('og.mygames.v1', JSON.stringify({ ids: ['sudoku'], seen })); }, ids);
      await pn.goto(BASE + '#categories');
      await pn.waitForSelector('#view-cats:not([hidden])');
      check(await pn.locator('a.card[href="games/spotdiff/"] .new-tag').count() === 1, 'the card has the New mark');
      check(await pn.locator('a.card .new-tag').count() === 1, 'only the new game is marked New');
      await cn.close();
    }
    const grp = await page.evaluate(() => { const a = document.querySelector('a.card[href="games/spotdiff/"]'), s = a.closest('section') || a.parentElement.parentElement; const h = s && s.querySelector('h2, h3'); return h ? h.textContent : ''; });
    check(/Picture puzzles/.test(grp), 'in Picture puzzles (' + grp + ')');
    await page.goto(GAME);
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'game page is controlled by the service worker');

    // ---- first picture: kitchen-0001 ----
    const lv1 = S.makeLevel('kitchen', 1), n1 = lv1.diffs.length;
    check(await panelShown(page, 'Kitchen 1/8'), 'start panel: Kitchen 1/8');
    check((await page.textContent('#pn-text')).includes('Ink Sketch') && (await page.textContent('#pn-text')).includes('Find ' + n1), 'start panel: style and how many');
    check((await page.textContent('#style-name')) === 'Ink Sketch' && (await page.textContent('#found')) === '0/' + n1, 'top row: style, 0 found');
    check(await page.evaluate(() => getComputedStyle(document.getElementById('pair')).visibility) === 'hidden', 'pictures hidden before Start');
    check(await page.locator('svg.sc').count() === 2 && await page.locator('svg.sc[data-side="L"] .hit').count() === n1, 'two pictures, a circle for each difference');
    await page.click('#go');
    check(await mode(page) === 'playing' && await page.isHidden('#panel'), 'Start: playing');
    await tapDiff(page, 0, 'L');
    let u = await ui(page);
    check(u.found.length === 1 && u.found[0] === 0 && (await shown(page, 0)).every(Boolean) && (await shown(page, 0)).length >= 2, 'a tap in the first picture finds it; circled in both');
    check((await page.textContent('#found')) === '1/' + n1, 'found 1');
    await tapDiff(page, 1, 'R');
    u = await ui(page);
    check(u.found.length === 2, 'a tap in the second picture finds one too');
    const mv = lv1.diffs.findIndex((d, i) => i > 1 && d.type === 'move');
    if (mv > 0) {
      await tapDiff(page, mv, 'R', 1);
      u = await ui(page);
      check(u.found.includes(mv) && await page.evaluate((k) => document.querySelector('svg.sc[data-side="L"] .hit[data-i="' + k + '"]').querySelectorAll('path').length >= 2, mv), 'a moved thing: the new spot counts, circles at both spots');
    }
    const t0 = (await ui(page)).ms;
    await tapDiff(page, 0, 'L');
    u = await ui(page);
    check(u.wrong === 0 && u.ms - t0 < 2000, 'a tap on a found one costs nothing');
    const e = emptySpot(lv1);
    await tapAt(page, 'L', e.x, e.y);
    u = await ui(page);
    check(u.wrong === 1 && u.ms - t0 >= 5000, 'a wrong tap adds 5 s');
    check(await page.locator('svg.sc .miss').count() === 1 && (await page.textContent('#msg')).includes('+5 s'), 'a wrong tap shows a mark and says +5 s');
    await page.screenshot({ path: path.join(OUT, 'play-390.png') });
    const t1 = (await ui(page)).ms;
    await page.click('#hint');
    u = await ui(page);
    check(u.hints === 1 && u.ms - t1 >= 20000, 'Hint adds 20 s');
    check(await page.locator('svg.sc .hintc').count() === 2, 'Hint rings a place in both pictures');
    const hc = await page.evaluate(() => { const c = document.querySelector('.hintc'); return { x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), r: +c.getAttribute('r') }; });
    const first = [...Array(n1).keys()].find((i) => !u.found.includes(i)), fr = lv1.diffs[first].rings[0];
    check(Math.hypot(hc.x - fr.cx, hc.y - fr.cy) < hc.r, 'the hint ring holds a difference not found yet');
    await page.screenshot({ path: path.join(OUT, 'hint-390.png') });

    // pause, save, reload
    await page.keyboard.press('p');
    check(await mode(page) === 'paused' && await panelShown(page, 'Paused'), 'P pauses');
    check(await page.evaluate(() => getComputedStyle(document.getElementById('pair')).visibility) === 'hidden', 'pause hides the pictures');
    check(await page.locator('.hintc').count() === 0, 'pause clears the hint');
    let s = await saved(page);
    check(s.paused === true && s.cur.code === 'kitchen-0001' && s.cur.found.length === u.found.length && s.cur.wrong === 1 && s.cur.hints === 1 && s.cur.t >= 25000, 'paused save: code, found, wrong, hints, time');
    const before = (await ui(page)).found.length;
    await page.reload();
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check(await mode(page) === 'paused' && (await ui(page)).found.length === before && (await page.textContent('#found')) === before + '/' + n1, 'reload: same picture, paused, found kept');
    check(await page.locator('svg.sc .hit.found').count() === 2 * before + (mv > 0 ? 0 : 0) || await page.locator('svg.sc .hit.found').count() >= 2 * before, 'reload: found circles back');
    await page.keyboard.press('Escape');
    check(await mode(page) === 'playing', 'Esc resumes');
    // finish
    for (let i = 0; i < n1; i++) if (!(await ui(page)).found.includes(i)) await tapDiff(page, i, i % 2 ? 'R' : 'L');
    check(await panelShown(page, 'Kitchen 1/8 cleared'), 'all found: cleared');
    const fin = await page.evaluate(() => document.getElementById('pn-stars').getAttribute('aria-label'));
    check(/^[123] stars?$/.test(fin), 'stars shown: ' + fin);
    check((await page.textContent('#go-label')) === 'Next: Kitchen 2/8' && await page.isVisible('#again'), 'Next: Kitchen 2/8 and Play again');
    s = await saved(page);
    check(s.best['kitchen-0001'] >= 1 && s.next.kitchen === 2 && s.cur === null, 'saved: stars, next kitchen 2, nothing in progress');
    const st = await page.evaluate(() => (JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games.spotdiff);
    check(st && st.played === 1 && st.sums.found === n1 && st.sums.wrong === 1 && st.sums.hints === 1 && st.best.ink && st.best.ink.timeMs > 25000, 'stats: 1 clear, found, wrong, hint, best Ink Sketch time');
    await page.screenshot({ path: path.join(OUT, 'win-390.png') });
    await page.waitForTimeout(350);
    await page.click('#go');
    check((await ui(page)).code === 'kitchen-0002' && await mode(page) === 'ready', 'Next: kitchen-0002');

    // ---- the Puzzles button at the top (v1.292.0): opens the sheet over the pictures; Esc closes; a pick loads ----
    const box = () => page.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect();
      return { pick: r('pick'), wrap: r('wrap'), sheet: r('levels'), sy: scrollY }; });
    const g0 = await box();
    check(g0.pick.bottom <= g0.wrap.top && g0.pick.height >= 44, 'Puzzles button at the top, above the pictures, 44 px+ tall');
    check(await page.locator('details#levels, .levels summary').count() === 0, 'no old Pictures box below the board');
    check(await page.isVisible('#pick2') && !(await page.isVisible('#levels')), 'start panel: Pick a puzzle shown; sheet closed');
    check((await page.getAttribute('#pick', 'aria-label')).includes('Ink Sketch, Kitchen 2/8'), 'Puzzles button names the look and picture: ' + await page.getAttribute('#pick', 'aria-label'));
    await page.click('#pick2');
    const g1 = await box();
    check(await page.isVisible('#levels') && (await page.getAttribute('#pick', 'aria-expanded')) === 'true', 'Pick a puzzle opens the sheet');
    check(g1.sheet.top < g1.wrap.top && Math.abs(g1.wrap.top - g0.wrap.top) < 1 && g1.sy === g0.sy, 'the sheet drops from the top over the pictures; the board does not move');
    check(await page.evaluate(() => document.activeElement.classList.contains('lk-chip')), 'focus goes to the look chips');
    await page.keyboard.press('Escape');
    check(!(await page.isVisible('#levels')) && await page.evaluate(() => document.activeElement.id) === 'pick' && await mode(page) === 'ready', 'Esc closes the sheet, focus back on the Puzzles button');
    await page.click('#go');
    check(await mode(page) === 'playing' && !(await page.isVisible('#pick2')), 'playing: no Pick a puzzle on the board');
    await page.click('#pick');
    check(await mode(page) === 'paused' && await page.isVisible('#levels'), 'the Puzzles button opens the sheet in play and pauses');
    await page.click('#levels-x');
    check(!(await page.isVisible('#levels')) && await mode(page) === 'paused', 'X closes the sheet');
    await page.click('#pick');
    await page.click('.thb[data-pid="park-ink"]');
    check((await ui(page)).code === S.code('park', S.puzzleSeeds('park-ink')[0]) && await mode(page) === 'ready' && !(await page.isVisible('#levels'))
      && (await page.textContent('#lv')) === 'Park 1', 'pick Park from the top sheet: it loads, the sheet closes');
    await page.click('#pick');
    await page.click('.thb[data-pid="kitchen-ink"]');
    check((await ui(page)).code === 'kitchen-0002', 'back to Kitchen: picture 2');
    for (const [W, H, th] of [[320, 640, 'light'], [320, 640, 'dark'], [390, 800, 'light'], [390, 800, 'dark']]) {
      await page.setViewportSize({ width: W, height: H });
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), th);
      await noToast(page);
      const nb = await page.evaluate(() => { const e = document.querySelector('#pick small span'), b = document.getElementById('lv'); return e.scrollWidth <= e.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1; });
      check(nb, W + ' px ' + th + ': Ink Sketch and Kitchen 2 fit the Puzzles button');
      await page.click('#pick');
      const f = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        s: document.getElementById('levels').getBoundingClientRect(), t: [...document.querySelectorAll('#levels button, #levels input')].filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().height >= 44) }));
      check(f.sw <= f.cw && f.s.right <= W && f.s.left >= 0 && f.t, W + ' px: the sheet fits, every tap target 44 px+');
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, 'picker-' + W + '-' + th + '.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, 'top-' + W + '-' + th + '.png') });
    }
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.setViewportSize({ width: 390, height: 844 });

    // ---- picture list ----
    await page.click('#pick');
    // v1.289.0: look chips, the current puzzle's 8 pictures, the look's 16 puzzles
    const chips = await page.$$eval('.lk-chip', (bs) => bs.map((b) => b.dataset.look + (b.classList.contains('on') ? '*' : '')));
    check(chips.join(',') === 'ink*,ht,fl,oc,bp,li,fb', '7 look chips, Ink Sketch on: ' + chips.join(','));
    check(await page.locator('.thb').count() === 16, '16 puzzles in the list');
    const cardFit = await page.$$eval('.thb', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(), s = b.querySelector('.thbg'), l = b.querySelector('.lbl');
      return !!s && l.getBoundingClientRect().right <= r.right + 0.5 && s.getBoundingClientRect().width >= r.width - 2 && document.documentElement.scrollWidth <= innerWidth; }));
    check(cardFit.every(Boolean), 'every puzzle card has its theme strip, words inside the card');
    const order = await page.$$eval('.th-group .thb', (bs) => bs.map((b) => b.dataset.theme).join(','));
    check(order === 'kitchen,park,garden,playroom,bedroom,classroom,farm,space,beach,market,harbour,cafe,train,campsite,snow,aquarium',
      'own-look puzzles first, old themes before new: ' + order);
    check((await page.textContent('.thb[data-theme="kitchen"] small')).startsWith('1/8') && (await page.textContent('.thb[data-theme="park"] small')).startsWith('0/8'), 'each puzzle shows n/8');
    check(await page.locator('.pz-cell').count() === 8 && await page.locator('.pz-cell.clr').count() === 1 && (await page.textContent('.pz-cell[data-n="1"] small')).includes('\u2605'), 'current puzzle: 8 pictures, picture 1 cleared with stars');
    check((await page.textContent('.pz-cur h3')).includes('Kitchen \u00b7 Ink Sketch') && (await page.textContent('#levels-sum')) === '0 of 112 puzzles done', 'puzzle title and 0 of 112 done');
    await page.click('.lk-chip[data-look="ht"]');
    check((await page.$$eval('.th-group .thb', (bs) => bs[0].dataset.theme)) === 'beach' && (await page.textContent('.th-group h3')).includes('Halftone Line'), 'Halftone chip: its own themes first');
    await page.click('.thb[data-theme="beach"]');
    check((await ui(page)).code === 'beach-0001' && (await page.textContent('#style-name')) === 'Halftone Line', 'pick Beach: beach-0001, Halftone Line');
    check(await page.evaluate(() => document.querySelector('svg.sc').classList.contains('st-ht') && !!document.querySelector('svg.sc g[filter]')), 'halftone pictures: paper and wobble');
    await page.click('#go');
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(OUT, 'halftone-390.png') });
    // a new look: Park in Flat, picture 3 from the cells, won; the puzzle shows 1/8
    await page.click('#pick');
    await page.click('.lk-chip[data-look="fl"]');
    await page.click('.thb[data-theme="park"]');
    const fseeds = S.puzzleSeeds('park-fl');
    check((await ui(page)).code === S.code('park', fseeds[0], 'fl') && (await page.textContent('#style-name')) === 'Flat' && await panelShown(page, 'Park 1/8'), 'pick Flat, Park: picture 1 of its 8');
    check(await page.evaluate(() => document.querySelector('svg.sc').classList.contains('st-new') && !document.querySelector('svg.sc g[filter]')), 'Flat pictures: a new look, no wobble');
    await page.click('#pick');
    await page.click('.pz-cell[data-n="3"]');
    check((await ui(page)).code === S.code('park', fseeds[2], 'fl') && await panelShown(page, 'Park 3/8'), 'cell 3 opens picture 3');
    await page.click('#go');
    const nf = S.makeLevel('park', fseeds[2], 'fl').diffs.length;
    for (let i = 0; i < nf; i++) await tapDiff(page, i, i % 2 ? 'R' : 'L');
    check(await panelShown(page, 'Park 3/8 cleared') && (await page.textContent('#go-label')) === 'Next: Park 1/8', 'Flat picture cleared; Next is the first one not cleared');
    s = await saved(page);
    check(s.best[S.code('park', fseeds[2], 'fl')] >= 1 && s.at === 'park-fl' && s.tab === 'fl', 'saved: stars under the look code, current puzzle and tab');
    await page.screenshot({ path: path.join(OUT, 'flat-win-390.png') });
    await page.click('#pick');
    check((await page.textContent('.thb[data-pid="park-fl"] small')).startsWith('1/8') && await page.locator('.pz-cell.clr').count() === 1, 'Park in Flat: 1/8');
    await page.screenshot({ path: path.join(OUT, 'list-flat-390.png'), fullPage: true });
    await page.click('#pick');
    // code form
    await page.click('#pick');
    await page.fill('#code-in', 'moon-3');
    await page.click('#code-form button');
    check((await page.textContent('#code-msg')).includes('park-0123'), 'a bad code says what a code looks like');
    await page.fill('#code-in', 'Market 9061');
    await page.click('#code-form button');
    check((await ui(page)).code === 'market-9061', 'a code opens its picture');
    await page.click('#pick');
    await page.fill('#code-in', 'Park 12 bp');
    await page.click('#code-form button');
    check((await ui(page)).code === 'park-0012-bp' && (await page.textContent('#style-name')) === 'Bold Pop', 'a code with a look opens it in that look');
    // ?p=
    await page.goto(GAME + '?p=park-0815');
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check((await ui(page)).code === 'park-0815' && (await page.textContent('#lv')) === 'Park 815', '?p= opens the code');
    const sameL = await page.evaluate(() => document.querySelector('svg.sc[data-side="L"]').outerHTML.length);
    await page.reload();
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check(await page.evaluate(() => document.querySelector('svg.sc[data-side="L"]').outerHTML.length) === sameL, 'same code, same picture');
    // an old (v1.282) save: theme in "at", next counters, no puzzles; it opens Park's own-look puzzle at picture 8
    const keep = await page.evaluate(() => localStorage.getItem('og.spotdiff.v1'));
    await page.goto(BASE + 'icons/icon.svg');   // off the game page, so its pagehide save cannot write over this
    await page.evaluate(() => localStorage.setItem('og.spotdiff.v1', JSON.stringify({ v: 1, best: { 'park-0001': 3, 'park-0815': 2 }, next: { park: 8, beach: 30 }, days: {}, cur: null, at: 'park', paused: false })));
    await page.goto(GAME);
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check((await ui(page)).code === 'park-0008' && await panelShown(page, 'Park 8/8'), 'old save: Park\u2019s own-look puzzle, picture 8');
    await page.click('#pick');
    check((await page.textContent('.thb[data-pid="park-ink"] small')).startsWith('7/8') && (await page.textContent('#levels-sum')) === '1 of 112 puzzles done', 'old save: Park 7/8, Beach done');
    await page.click('.lk-chip[data-look="ht"]');
    check((await page.textContent('.thb[data-pid="beach-ht"] small')).startsWith('8/8') && await page.locator('.thb[data-pid="beach-ht"] .tick').count() === 1, 'old save: Beach played past 8 is done');
    await page.goto(BASE + 'icons/icon.svg');
    await page.evaluate(() => localStorage.setItem('og.spotdiff.v1', '{"v":1,"best":7,"at":"moon","tab":"zz","cur":{"code":"park-0001-zz"}}'));
    await page.goto(GAME);
    await page.waitForSelector('svg.sc', { state: 'attached' });
    check((await ui(page)).code === 'kitchen-0001', 'a broken save: Kitchen 1, no crash');
    await page.goto(BASE + 'icons/icon.svg');
    await page.evaluate((k) => localStorage.setItem('og.spotdiff.v1', k), keep);
    await page.goto(GAME);
    await page.waitForSelector('svg.sc', { state: 'attached' });

    // ---- Daily ----
    await page.click('#daily');
    const today = await page.evaluate(() => SpotDiff.dayKey(new Date()));
    const dd = S.daily(today);
    check(await page.isVisible('#daily-tag') && await panelShown(page, 'Daily') && (await ui(page)).day === today && (await ui(page)).code === S.code(dd.theme, dd.seed, dd.look), 'Daily button: today\u2019s Daily');
    await page.goto(GAME + '?daily');
    await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 5000 }).catch(() => {});
    check(await page.isVisible('#daily-tag'), '?daily opens the Daily');
    await page.click('#go');
    const nd = (await page.evaluate(() => SpotDiff.ui.lv.diffs.length));
    for (let i = 0; i < nd; i++) await tapDiff(page, i, 'L');
    check(await panelShown(page, 'Daily cleared'), 'Daily cleared');
    s = await saved(page);
    check(s.days[today] >= 1, 'Daily stars saved for today');
    const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.spotdiff);
    check(st2.dailyDay === today && st2.sums.daily === 1, 'stats: Daily done today');

    // ---- Exit saves ----
    await page.goto(GAME + '?p=garden-0004');
    await page.waitForSelector('svg.sc', { state: 'attached' });
    await page.click('#go');
    await tapDiff(page, 0, 'R');
    await page.click('a[data-exit]');
    await page.waitForURL((url) => !url.pathname.includes('/games/'), { timeout: 5000 }).catch(() => {});
    s = await saved(page);
    check(s.cur && s.cur.code === 'garden-0004' && s.cur.found.length === 1, 'Exit saves the picture in progress');
    const cont = await page.locator('#continue-list a.continue[href*="spotdiff"]').count();
    check(cont === 1, 'the menu has a Continue row');
    await context.close();

    // ---- reduced motion ----
    {
      const { context: cr, page: pr } = await newPage(390, { reducedMotion: 'reduce' });
      await pr.goto(GAME + '?p=cafe-0001');
      await pr.waitForSelector('svg.sc', { state: 'attached' });
      await pr.reload();
      await pr.waitForSelector('svg.sc', { state: 'attached' });
      await pr.click('#go');
      await tapDiff(pr, 0, 'L');
      const an = await pr.evaluate(() => getComputedStyle(document.querySelector('.hit.found path')).animationName);
      check(an === 'none', 'reduced motion: circles appear without drawing in (' + an + ')');
      await pr.click('#hint');
      check(await pr.evaluate(() => getComputedStyle(document.querySelector('.hintc')).animationName) === 'none', 'reduced motion: hint does not pulse');
      await cr.close();
    }

    // ---- widths, dark, shots for each style ----
    for (const W of [390, 320, 900]) {
      const { context: c3, page: p3 } = await newPage(W);
      for (const code of ['kitchen-4127', 'beach-2203']) {
        await p3.goto(GAME + '?p=' + code);
        await p3.waitForSelector('svg.sc', { state: 'attached' });
        await p3.click('#go');
        const box = await p3.evaluate(() => {
          const a = document.querySelector('svg.sc[data-side="L"]').getBoundingClientRect(), b = document.querySelector('svg.sc[data-side="R"]').getBoundingClientRect(),
            t = document.querySelector('.top').getBoundingClientRect(), btns = [...document.querySelectorAll('.picks .btn, .pause-btn, #go')].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
          return { a, b, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, top: t.right, min: Math.min(...btns.map((r) => Math.min(r.width, r.height))) };
        });
        check(box.sw <= box.cw && box.a.right <= W && box.b.right <= W && box.top <= W, `${W} px ${code}: fits, no sideways scroll`);
        check(W >= 720 ? Math.abs(box.a.top - box.b.top) < 2 && box.b.left > box.a.right : box.b.top > box.a.bottom, `${W} px: pictures ${W >= 720 ? 'side by side' : 'stacked'}`);
        check(box.min >= 44, `${W} px: buttons 44 px or more (${Math.round(box.min)})`);
        check(box.a.width >= Math.min(W - 40, 280), `${W} px: picture ${Math.round(box.a.width)} px wide`);
        if (W === 390) {
          await p3.evaluate(() => document.querySelectorAll('.hit').forEach((g) => g.classList.add('found')));
          await p3.waitForTimeout(600);
          await p3.screenshot({ path: path.join(OUT, (code.startsWith('kitchen') ? 'ink' : 'halftone') + '-shown-390.png') });
        }
      }
      if (W === 320) {
        await p3.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
        await p3.waitForTimeout(100);
        const bg = await p3.evaluate(() => getComputedStyle(document.querySelector('svg.sc')).backgroundColor);
        check(bg === 'rgb(27, 26, 24)', '320 px dark: dark paper (' + bg + ')');
        await p3.screenshot({ path: path.join(OUT, 'play-320-dark.png') });
        // the puzzle list at 320, Flat chip: themed cards fit, no sideways scroll
        await p3.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
        await p3.click('#pick');
        await p3.click('.lk-chip[data-look="fl"]');
        const l320 = await p3.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
          cards: [...document.querySelectorAll('.thb.bg')].every((b) => b.getBoundingClientRect().right <= innerWidth && b.querySelector('.lbl').scrollWidth <= b.clientWidth) }));
        check(l320.sw <= l320.cw && l320.cards, '320 px: themed puzzle cards fit');
        await p3.locator('#levels').scrollIntoViewIfNeeded();
        await p3.screenshot({ path: path.join(OUT, 'list-flat-320.png'), fullPage: true });
      }
      if (W === 900) await p3.screenshot({ path: path.join(OUT, 'play-900.png') });
      await c3.close();
    }

    // ---- the 8 new themes (v1.280.0): open each, find every difference, win; 320 / 360 / 390, light and dark ----
    const NEWT = ['bedroom', 'classroom', 'farm', 'space', 'train', 'campsite', 'snow', 'aquarium'];
    for (const W of [320, 360, 390]) {
      for (const scheme of ['light', 'dark']) {
        const { context: c5, page: p5 } = await newPage(W, { colorScheme: scheme });
        for (let k = 0; k < NEWT.length; k++) {
          const t = NEWT[k], seed = 1 + ((W + k * 37 + (scheme === 'dark' ? 500 : 0)) % 9999), code = S.code(t, seed), lvN = S.makeLevel(t, seed);
          await p5.goto(GAME + '?p=' + code);
          await p5.waitForSelector('svg.sc', { state: 'attached' });
          const info = await p5.evaluate(() => ({ th: document.documentElement.getAttribute('data-theme'), n: document.querySelectorAll('svg.sc[data-side="L"] .hit').length,
            style: document.getElementById('style-name').textContent, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
            a: document.querySelector('svg.sc[data-side="L"]').getBoundingClientRect().right }));
          const tag = `${W} px ${scheme} ${code}`;
          check(info.th === scheme && info.n === lvN.diffs.length && info.style === S.STYLES[lvN.style].name, tag + ': opens (' + info.n + ' differences, ' + info.style + ')');
          check(info.sw <= info.cw && info.a <= W, tag + ': fits, no sideways scroll');
          await p5.click('#go');
          for (let i = 0; i < lvN.diffs.length; i++) await tapDiff(p5, i, i % 2 ? 'R' : 'L', lvN.diffs[i].type === 'move' && i % 3 === 0 ? 1 : 0);
          const u5 = await ui(p5);
          check(u5.found.length === lvN.diffs.length && u5.wrong === 0, tag + ': every difference found by its circle, no wrong taps');
          check(await panelShown(p5, S.THEMES[t].label + ' ' + seed + ' cleared'), tag + ': cleared');
          if (W === 390 && k < 2) await p5.screenshot({ path: path.join(OUT, 'new-' + t + '-' + scheme + '-390.png') });
        }
        const sv5 = await saved(p5);
        check(NEWT.every((t) => Object.keys(sv5.best).some((c) => c.startsWith(t + '-'))), `${W} px ${scheme}: a clear saved for each new theme`);
        await c5.close();
      }
    }

    // ---- offline: stop the server, reload the game from the cache ----
    {
      const { context: c4, page: p4 } = await newPage(390);
      await p4.goto(BASE);
      await p4.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
      await p4.goto(GAME);
      await p4.waitForSelector('svg.sc', { state: 'attached' });
      server.kill();
      await c4.setOffline(true);
      await p4.reload();
      await p4.waitForSelector('svg.sc', { state: 'attached', timeout: 5000 }).catch(() => {});
      check(await p4.evaluate(() => typeof SpotDiff === 'object' && !!SpotDiff.ui && typeof rough === 'object' && document.querySelectorAll('svg.sc').length === 2), 'offline: the game, Rough.js and the pictures load from the cache');
      await p4.click('#go');
      await tapDiff(p4, 0, 'L');
      check((await ui(p4)).found.length === 1, 'offline: a tap finds a difference');
      await p4.click('#daily');
      check(!!(await ui(p4)).day, 'offline: the Daily opens');
      await c4.close();
    }

    const outside = [...requested].filter((x) => !x.startsWith(ORIGIN));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-spotdiff: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
