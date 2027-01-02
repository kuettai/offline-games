// Browser test for Sudoku Ring count (v1.286.0): the lesson 28 tally has its labels on the right rows (320, 360, 390,
// light and dark); in play Ring count is locked before the lesson (its button opens the lesson), opens after it with
// a one-time note, is off until turned on, its strip counts the board and fits 320 x 568 with the keys on screen,
// and turns off again. No outside requests. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-sudoku-ring.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-sudoku-ring');
const PORT = require('./e2e-port').freePortSync();   // 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/games/sudoku/`;
let failures = 0, passes = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) passes++; else failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // buttons in the More sheet stay clickable by id
  const errors = [], outside = [];
  async function page(W, H, scheme) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: scheme || 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) outside.push(r.url()); });
    p.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) { const res = await p.goto(BASE + '?p=E-1').catch(() => null); if (res && res.ok()) break; await sleep(250); }
    await p.waitForSelector('#board .cell.given');
    await p.waitForFunction(() => window.SudokuLearnUI && SudokuLearnUI.lesson && document.getElementById('more-btn'));
    return p;
  }
  const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  // The y of each line in a tally: the label column's Corners and Ring, and digit 1's header, corner and ring lines.
  const lines = (p, sel) => p.evaluate((sel) => {
    const el = document.querySelector(sel), lab = el.querySelector('.l-tl'), c1 = el.querySelector('.l-tc');
    const top = (node) => { const r = document.createRange(); r.selectNodeContents(node); return Math.round(r.getBoundingClientRect().top); };
    const txt = (box, n) => Array.from(box.childNodes).filter((x) => x.nodeType === 3)[n];
    return { corners: top(lab.querySelector('.l-tla')), ring: top(txt(lab, 0)), head: top(c1.querySelector('b')), a: top(txt(c1, 0)), b: top(txt(c1, 1)),
      blank: lab.querySelector('b').textContent.trim() === '' };
  }, sel);

  // 1. The lesson tally labels sit beside their own rows
  for (const [W, scheme] of [[390, 'light'], [360, 'dark'], [320, 'light'], [320, 'dark'], [390, 'dark'], [360, 'light']]) {
    const p = await page(W, 820, scheme);
    await p.evaluate(() => { SudokuLearnUI.open('ring'); SudokuLearnUI.lesson('ring'); });
    for (let f = 0; f < 3; f++) await p.click('[data-a="next"]');
    check(/4\/5/.test(await p.textContent('#l-step')) && await p.isVisible('#l-tally'), `${W} ${scheme}: lesson 28 step 4 shows the tally`);
    const y = await lines(p, '#l-tally');
    check(y.blank && y.head < y.corners, `${W} ${scheme}: the digit row has no label`);
    check(Math.abs(y.corners - y.a) <= 2, `${W} ${scheme}: Corners is beside the corner counts (${y.corners} vs ${y.a})`);
    check(Math.abs(y.ring - y.b) <= 2, `${W} ${scheme}: Ring is beside the ring counts (${y.ring} vs ${y.b})`);
    check(await wide(p), `${W} ${scheme}: the lesson fits ${W} wide`);
    await sleep(400);
    await p.locator('#l-lesson').screenshot({ path: `${OUT}/lesson-tally-${W}-${scheme}.png` });
    await p.context().close();
  }

  // 2. Ring count in play: locked, earned, toggled, fits
  for (const [W, H, scheme] of [[320, 568, 'light'], [390, 664, 'dark'], [320, 568, 'dark']]) {
    const p = await page(W, H, scheme);
    check(await p.isHidden('#ring-strip'), `${W} ${scheme}: no strip before the lesson`);
    check(!(await p.evaluate(() => document.getElementById('ring-btn').hasAttribute('aria-pressed'))) &&
      (await p.getAttribute('#ring-btn', 'title')) === 'Learn Phistomefel ring to unlock', `${W} ${scheme}: Ring count shows locked`);
    if (W === 320 && scheme === 'light') {
      await p.click('#more-btn'); await sleep(200);
      await p.screenshot({ path: `${OUT}/more-locked-${W}-${scheme}.png` });
      await p.click('#ring-btn');
    } else await p.click('#ring-btn');
    await p.waitForSelector('#l-lesson:not([hidden])');
    check((await p.textContent('#l-title')) === '28 \u00b7 Phistomefel ring', `${W} ${scheme}: the locked button opens lesson 28`);
    // do the lesson's Try it
    await p.evaluate(() => SudokuLearnUI.lesson('ring', 'try'));
    const mv = await p.evaluate(() => SudokuLearn.ready(SudokuLearn.position('ring', 1)).mv.place);
    await p.locator('#l-board .cell').nth(mv[0]).click(); await p.click(`#l-pad [data-n="${mv[1]}"]`);
    check(/^Yes.*New in play: Ring count, in More\.$/.test(await p.textContent('#l-card')), `${W} ${scheme}: the right answer says Ring count is now open`);
    check(await p.evaluate(() => SudokuRing.unlocked(SudokuLearnUI.load())), `${W} ${scheme}: the lesson tick opens it`);
    await p.evaluate(() => SudokuLearnUI.close()); await sleep(200);
    check(/Ring count is open/.test(await p.textContent('#status')), `${W} ${scheme}: back in play a note says it is open`);
    check(await p.isHidden('#ring-strip') && (await p.getAttribute('#ring-btn', 'aria-pressed')) === 'false', `${W} ${scheme}: off until turned on`);
    await p.click('#ring-btn'); await sleep(150);
    check(await p.isVisible('#ring-strip') && (await p.getAttribute('#ring-btn', 'aria-pressed')) === 'true', `${W} ${scheme}: the toggle turns it on`);
    if (await p.evaluate(() => window.MoreSheet && MoreSheet.isOpen())) await p.evaluate(() => MoreSheet.close(false));
    const want = await p.evaluate(() => SudokuRing.rows(SudokuGame.state().values).map((r) => r.d + ':' + r.a + '/' + r.b).join(' '));
    const got = await p.evaluate(() => Array.from(document.querySelectorAll('#ring-strip .l-tc')).map((c) => {
      const t = Array.from(c.childNodes).filter((x) => x.nodeType === 3).map((x) => x.textContent);
      return c.querySelector('b').textContent + ':' + t[0] + '/' + t[1];
    }).join(' '));
    check(want === got && got.split(' ').length === 9, `${W} ${scheme}: the strip counts the board (${got})`);
    const hot = await p.evaluate(() => SudokuRing.rows(SudokuGame.state().values).filter((r) => r.hot).length);
    check((await p.locator('#ring-strip .l-tc-on').count()) === hot, `${W} ${scheme}: columns light where the counts differ (${hot})`);
    const y = await lines(p, '#ring-strip');
    check(Math.abs(y.corners - y.a) <= 2 && Math.abs(y.ring - y.b) <= 2, `${W} ${scheme}: play strip labels on their rows`);
    // place a digit in a corner cell and the count follows
    const at = await p.evaluate(() => { const S = SudokuGame.state(); return SudokuSteps.CORNERS.find((x) => !S.values[x]); });
    if (at != null) {
      const d = await p.evaluate((x) => SudokuGame.state().solution[x], at);
      const a0 = await p.evaluate((d) => SudokuRing.rows(SudokuGame.state().values)[d - 1].a, d);
      await p.locator('#board .cell').nth(at).click(); await p.click(`#pad [data-n="${d}"]`); await sleep(100);
      const a1 = await p.evaluate((d) => { const c = document.querySelectorAll('#ring-strip .l-tc')[d - 1]; return +Array.from(c.childNodes).filter((x) => x.nodeType === 3)[0].textContent; }, d);
      check(a1 === a0 + 1, `${W} ${scheme}: placing a ${d} in a corner box adds one (${a0} -> ${a1})`);
    }
    // fits: board and keys on screen, no sideways scroll
    await p.evaluate(() => window.scrollTo(0, 0));
    const fit = await p.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect(), k = document.getElementById('pad').getBoundingClientRect(), s = document.getElementById('ring-strip').getBoundingClientRect();
      return { board: b.top >= 0 && b.bottom <= innerHeight, pad: k.bottom <= innerHeight + 1, strip: s.top >= b.bottom - 1 && s.bottom <= k.top + 1, kb: Math.round(k.bottom), h: innerHeight };
    });
    check(fit.board && fit.pad && fit.strip, `${W}x${H} ${scheme}: board, strip and keys all on screen (keys end ${fit.kb} of ${fit.h})`);
    check(await wide(p), `${W} ${scheme}: fits ${W} wide`);
    await p.screenshot({ path: `${OUT}/play-on-${W}-${scheme}.png` });
    // reload keeps it on; toggle off
    await p.reload(); await p.waitForSelector('#board .cell.given'); await sleep(200);
    if (await p.evaluate(() => SudokuGame.state().paused)) await p.click('#resume');
    check(await p.isVisible('#ring-strip'), `${W} ${scheme}: stays on after a reload`);
    await p.click('#ring-btn'); await sleep(150);
    check(await p.isHidden('#ring-strip') && (await p.getAttribute('#ring-btn', 'aria-pressed')) === 'false', `${W} ${scheme}: the toggle turns it off`);
    check(!(await p.evaluate(() => document.querySelector('main.sudoku').classList.contains('ring-on'))), `${W} ${scheme}: the board gets its full size back`);
    await p.context().close();
  }

  // 3. UR finder: locked, earned, Find UR lights a rectangle from your notes, cycles, says when there is none
  for (const [W, H, scheme] of [[320, 568, 'light'], [390, 664, 'dark']]) {
    const p = await page(W, H, scheme);
    check(await p.isHidden('#ur-find') && (await p.getAttribute('#ur-btn', 'title')) === 'Learn Unique rectangle to unlock' &&
      !(await p.evaluate(() => document.getElementById('ur-btn').hasAttribute('aria-pressed'))), `${W} ${scheme}: UR finder shows locked, no Find UR`);
    await p.click('#ur-btn');
    await p.waitForSelector('#l-lesson:not([hidden])');
    check(/Unique rectangle$/.test(await p.textContent('#l-title')), `${W} ${scheme}: the locked button opens the Unique rectangle lesson`);
    await p.evaluate(() => SudokuLearnUI.lesson('unique-rect', 'try'));
    const cl = await p.evaluate(() => { const P = SudokuLearn.ready(SudokuLearn.position('unique-rect', 1)); return { clear: SudokuLearn.clearCells(P.mv), then: P.pos.t }; });
    for (const x of cl.clear) await p.locator('#l-board .cell').nth(x).click();
    await p.click('[data-a="check"]');
    if (cl.then) { await p.locator('#l-board .cell').nth(cl.then[0]).click(); await p.click(`#l-pad [data-n="${cl.then[1]}"]`); }
    check(/New in play: UR finder, in More\.$/.test(await p.textContent('#l-card')), `${W} ${scheme}: the right answer says UR finder is now open`);
    await p.evaluate(() => SudokuLearnUI.close()); await sleep(200);
    check(/UR finder is open/.test(await p.textContent('#status')), `${W} ${scheme}: back in play a note says it is open`);
    check(await p.isHidden('#ur-find') && (await p.getAttribute('#ur-btn', 'aria-pressed')) === 'false', `${W} ${scheme}: off until turned on`);
    await p.click('#ur-btn'); await sleep(150);
    if (await p.evaluate(() => window.MoreSheet && MoreSheet.isOpen())) await p.evaluate(() => MoreSheet.close(false));
    check(await p.isHidden('#ur-find') && await p.isHidden('#find-row'), `${W} ${scheme}: on, but Find UR only shows in Simulate`);
    await p.click('#sim-go'); await sleep(150);
    check(await p.isHidden('#ur-find') && await p.isVisible('#find-note'), `${W} ${scheme}: Simulate with no notes: Add notes to use Find.`);
    // one note only: Find UR shows; none, and add notes first
    await p.evaluate(() => { const S = SudokuGame.state(); const x = S.values.findIndex((v) => !v); S.notes[x] = 1 << 5; SudokuGame.render(); });
    check(await p.isVisible('#ur-find'), `${W} ${scheme}: the toggle shows Find UR in Simulate with notes`);
    await p.click('#ur-find');
    check((await p.textContent('#tr-line')) === 'No unique rectangle in your notes. Some empty cells have no notes: add notes first.', `${W} ${scheme}: no notes says so, nothing lit`);
    check((await p.locator('#board .cell.tr-pat').count()) === 0, `${W} ${scheme}: nothing lit with no notes`);
    // put two rectangles into the player's own notes on open cells
    const set = await p.evaluate(() => {
      const S = SudokuGame.state(), open = [];
      for (let r1 = 0; r1 < 9 && open.length < 2; r1++) for (let r2 = r1 + 1; r2 < 9 && open.length < 2; r2++) {
        if ((r1 / 3 | 0) !== (r2 / 3 | 0)) continue;
        for (let c1 = 0; c1 < 9 && open.length < 2; c1++) for (let c2 = c1 + 1; c2 < 9 && open.length < 2; c2++) {
          if ((c1 / 3 | 0) === (c2 / 3 | 0)) continue;
          const f = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
          if (f.some((x) => S.values[x] || open.some((o) => o.includes(x)))) continue;
          open.push(f);
        }
      }
      for (let x = 0; x < 81; x++) S.notes[x] = 0;
      const m = (1 << 1) | (1 << 2);
      open.forEach((f) => { f.forEach((x) => { S.notes[x] = m; }); S.notes[f[3]] = m | (1 << 6); });
      const before = JSON.stringify([S.values, S.notes]);
      SudokuGame.render();
      return { open, before, n: SudokuUR.find(S.values, S.notes).length };
    });
    await p.click('#ur-find');
    const lit = await p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).map((c, i) => c.classList.contains('tr-pat') ? i : -1).filter((i) => i >= 0));
    check(set.n >= 2 && lit.length === 4, `${W} ${scheme}: Find UR lights the 4 cells (${set.n} found)`);
    check((await p.locator('#board .cell.tr-clr.tr-c1.tr-c2').count()) === 1, `${W} ${scheme}: the extra-note cell is marked to lose 1 and 2`);
    check(/^Unique rectangle on 1 and 2: row \d, column \d can lose 1 and 2\. 1 of \d+\.$/.test(await p.textContent('#tr-line')), `${W} ${scheme}: the line names it, 1 of n`);
    await p.screenshot({ path: `${OUT}/ur-lit-${W}-${scheme}.png` });
    await p.click('#ur-find');
    const lit2 = await p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).map((c, i) => c.classList.contains('tr-pat') ? i : -1).filter((i) => i >= 0));
    check(lit2.length === 4 && lit2.join() !== lit.join() && / 2 of /.test(await p.textContent('#tr-line')), `${W} ${scheme}: tap again goes to the next one`);
    check((await p.evaluate(() => { const S = SudokuGame.state(); return JSON.stringify([S.values, S.notes]); })) === set.before, `${W} ${scheme}: it changes no digit and no note`);
    check(await wide(p), `${W} ${scheme}: fits ${W} wide`);
    // notes that differ: none
    await p.evaluate(() => { const S = SudokuGame.state(); for (let x = 0; x < 81; x++) if (S.notes[x]) S.notes[x] = (1 << 1) | (1 << ((x % 7) + 2)); SudokuGame.onMove(); SudokuGame.render(); });
    await p.click('#ur-find');
    check(/^No unique rectangle in your notes\./.test(await p.textContent('#tr-line')), `${W} ${scheme}: notes that differ find none`);
    await p.click('#ur-btn'); await sleep(150);
    if (await p.evaluate(() => window.MoreSheet && MoreSheet.isOpen())) await p.evaluate(() => MoreSheet.close(false));
    check(await p.isHidden('#ur-find') && await p.isHidden('#find-row'), `${W} ${scheme}: the toggle hides Find UR again`);
    await p.context().close();
  }

  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(!outside.length, '0 outside requests' + (outside.length ? ': ' + outside[0] : ''));
  console.log(`e2e-sudoku-ring: ${passes} pass, ${failures} fail`);
  await browser.close();
  server.kill();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
