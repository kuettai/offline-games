// Browser test for the Sudoku Skyscraper finder and XY-Wing finder (sudoku-sky.js, sudoku-xy.js, sudoku-helpers-ui.js):
// each is locked before its Learn lesson (the More button says which lesson, and opens it); the lesson's Try it opens it
// with a one-time note; it is off until turned on; the Find row shows only in Simulate (round 3 ruling), with just "Add
// notes to use Find." while the board has no notes; Find lights a pattern from the player's own notes, cycles, changes
// nothing and does not mark the game helped; it says when there is none; Submit and Reset clear its lights; a Challenge
// hides it. Round 2: lights never outlive the line (Find pairs; Next trick and Simulate). With all 4 helpers on,
// the board and keys stay on screen at 320 x 568 and 390 x 664 (light and dark). No outside requests. Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-sudoku-skyxy.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-sudoku-skyxy');
const SHOTS = process.argv[3] || OUT;
const PORT = require('./e2e-port').freePortSync();   // 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/games/sudoku/`;
let failures = 0, passes = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) passes++; else failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const HELPERS = [
  { id: 'sky', lesson: 'skyscraper', learn: 'Skyscraper', name: 'Skyscraper finder', mod: 'SudokuSky', none: 'No skyscraper in your notes.', line: /^Skyscraper on \d: .+ can lose \d\. 1 of \d+\.$/ },
  { id: 'xy', lesson: 'xy-wing', learn: 'XY-Wing', name: 'XY-Wing finder', mod: 'SudokuXY', none: 'No XY-Wing in your notes.', line: /^XY-Wing, middle cell row \d, column \d \(\d \d\): .+ can lose \d\. 1 of \d+\.$/ }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // buttons in the More sheet stay clickable by id
  const errors = [], outside = [];
  async function page(W, H, scheme, pre) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: scheme || 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) outside.push(r.url()); });
    p.on('dialog', (d) => d.accept());
    if (pre) await ctx.addInitScript(pre);
    for (let i = 0; i < 20; i++) { const res = await p.goto(BASE + '?p=E-1').catch(() => null); if (res && res.ok()) break; await sleep(250); }
    await p.waitForSelector('#board .cell.given');
    await p.waitForFunction(() => window.SudokuLearnUI && SudokuLearnUI.lesson && document.getElementById('more-btn'));
    return p;
  }
  const closeMore = (p) => p.evaluate(() => { if (window.MoreSheet && MoreSheet.isOpen()) MoreSheet.close(false); });
  const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const lightsAll = (p) => p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).filter((c) => /\btr-(pat|clr|area|place|wrong)\b/.test(c.className)).length);
  const litCells = (p) => p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).map((c, i) => c.classList.contains('tr-pat') ? i : -1).filter((i) => i >= 0));
  // Fill the open cells with made-up notes (2 or 3 of 1-5, seeded) until the finder sees at least 2: these are the
  // player's own notes as far as the finder knows (it never looks at the solution).
  const seed = (p, mod) => p.evaluate((mod) => {
    const S = SudokuGame.state(); let s = 11;
    const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let t = 0; t < 400; t++) {
      for (let x = 0; x < 81; x++) {
        S.notes[x] = 0;
        if (S.values[x]) continue;
        const k = r() < 0.6 ? 2 : 3;
        while (SudokuSteps.POP[S.notes[x]] < k) S.notes[x] |= 1 << (1 + ((r() * 5) | 0));
      }
      const f = window[mod].find(S.values, S.notes);
      if (f.length >= 2) { SudokuGame.onMove(); SudokuGame.render(); return { n: f.length, cells: f[0].cells.slice().sort((a, z) => a - z), clear: f[0].clear.map((e) => e[0]), before: JSON.stringify([S.values, S.notes]) }; }
    }
    return null;
  }, mod);

  // 1. Each finder: locked, earned in its lesson, toggled, Find lights from notes, Challenge hides it
  for (const h of HELPERS) {
    for (const [W, H, scheme] of [[320, 568, 'light'], [390, 664, 'dark']]) {
      const p = await page(W, H, scheme);
      const tag = `${h.id} ${W} ${scheme}`;
      check(await p.isHidden(`#${h.id}-find`) && (await p.getAttribute(`#${h.id}-btn`, 'title')) === `Learn ${h.learn} to unlock` &&
        !(await p.evaluate((id) => document.getElementById(id + '-btn').hasAttribute('aria-pressed'), h.id)) &&
        (await p.evaluate((id) => document.getElementById(id + '-btn').classList.contains('help-locked'), h.id)), `${tag}: shows locked, no Find button`);
      await p.click(`#${h.id}-btn`);
      await p.waitForSelector('#l-lesson:not([hidden])');
      check(new RegExp(h.learn + '$').test(await p.textContent('#l-title')), `${tag}: the locked button opens the ${h.learn} lesson`);
      check(new RegExp(`Learn ${h.learn} to unlock ${h.name}`).test(await p.textContent('#status')), `${tag}: a note says which lesson opens it`);
      await p.evaluate((id) => SudokuLearnUI.lesson(id, 'try'), h.lesson);
      const cl = await p.evaluate((id) => { const P = SudokuLearn.ready(SudokuLearn.position(id, 1)); return { clear: SudokuLearn.clearCells(P.mv), then: P.pos.t }; }, h.lesson);
      for (const x of cl.clear) await p.locator('#l-board .cell').nth(x).click();
      await p.click('[data-a="check"]');
      if (cl.then) { await p.locator('#l-board .cell').nth(cl.then[0]).click(); await p.click(`#l-pad [data-n="${cl.then[1]}"]`); }
      check(new RegExp(`New in play: ${h.name}, in More\\.$`).test(await p.textContent('#l-card')), `${tag}: the right answer says ${h.name} is now open`);
      await p.evaluate(() => SudokuLearnUI.close()); await sleep(200);
      check(new RegExp(`${h.name} is open`).test(await p.textContent('#status')), `${tag}: back in play a toast says it is open`);
      check(await p.isHidden('#find-row') && (await p.getAttribute(`#${h.id}-btn`, 'aria-pressed')) === 'false', `${tag}: off until turned on`);
      await p.reload(); await p.waitForSelector('#board .cell.given'); await sleep(200);
      if (await p.evaluate(() => SudokuGame.state().paused)) await p.click('#resume');
      check(!/is open/.test(await p.textContent('#status')), `${tag}: the open note shows once`);
      await p.click(`#${h.id}-btn`); await sleep(150); await closeMore(p);
      check((await p.getAttribute(`#${h.id}-btn`, 'aria-pressed')) === 'true' && await p.isHidden('#find-row'), `${tag}: on, but no Find row outside Simulate`);
      await seed(p, h.mod);
      check(await p.isHidden('#find-row'), `${tag}: notes on the board, still no Find row outside Simulate`);
      await p.evaluate(() => { const S = SudokuGame.state(); for (let x = 0; x < 81; x++) S.notes[x] = 0; SudokuGame.render(); });
      await p.click('#sim-go'); await sleep(150);
      check(await p.isVisible('#find-row') && await p.isHidden(`#${h.id}-find`) && (await p.textContent('#find-note')) === 'Add notes to use Find.' && await p.isVisible('#find-note'),
        `${tag}: Simulate with no notes: the row says Add notes to use Find., no buttons`);
      if (h.id === 'sky') await p.screenshot({ path: `${SHOTS}/sim-no-notes-${W}x${H}-${scheme}.png`, fullPage: true });
      const keys0 = await p.evaluate(() => Math.round(document.getElementById('pad').getBoundingClientRect().top));
      const set = await seed(p, h.mod);
      check(await p.isVisible(`#${h.id}-find`) && await p.isHidden('#ur-find') && await p.isHidden('#find-note'), `${tag}: Simulate with notes: its Find button only`);
      check(keys0 === await p.evaluate(() => Math.round(document.getElementById('pad').getBoundingClientRect().top)), `${tag}: the keys stay still when the buttons come`);
      check(!!set, `${tag}: made-up notes hold ${set ? set.n : 0} patterns`);
      await p.click(`#${h.id}-find`);
      const lit = await litCells(p);
      check(set && lit.join() === set.cells.join(), `${tag}: Find lights the pattern's cells (${lit.join(' ')})`);
      const clr = await p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).map((c, i) => c.classList.contains('tr-clr') ? i : -1).filter((i) => i >= 0));
      check(set && clr.join() === set.clear.join(), `${tag}: the cells that lose the digit are struck (${clr.join(' ')})`);
      check(h.line.test(await p.textContent('#tr-line')), `${tag}: the line names it, 1 of n: ${await p.textContent('#tr-line')}`);
      if (W === 390) await p.screenshot({ path: `${OUT}/${h.id}-lit-${W}-${scheme}.png` });
      await p.click(`#${h.id}-find`);
      check(/ 2 of /.test(await p.textContent('#tr-line')), `${tag}: tap again goes to the next one`);
      check((await p.evaluate(() => { const S = SudokuGame.state(); return JSON.stringify([S.values, S.notes]); })) === set.before, `${tag}: it changes no digit and no note`);
      check(!(await p.evaluate(() => SudokuGame.state().helped)), `${tag}: the game is not marked helped`);
      check(await wide(p), `${tag}: fits ${W} wide`);
      // Leaving Simulate clears the lights and the line: Submit, then Reset the clone
      await p.click('#sim-submit'); await sleep(150);
      check(await p.isHidden('#find-row') && (await lightsAll(p)) === 0 && await p.isHidden('#tr-line'), `${tag}: Submit clears the Find lights, line and row`);
      await p.click('#sim-go'); await sleep(150);
      check(await p.isVisible(`#${h.id}-find`), `${tag}: back in Simulate the submitted notes bring Find back`);
      await p.click(`#${h.id}-find`);
      check((await lightsAll(p)) > 0, `${tag}: lit again`);
      await p.click('#sim-reset'); await sleep(150);
      check(await p.isHidden('#find-row') && (await lightsAll(p)) === 0 && await p.isHidden('#tr-line'), `${tag}: Reset the clone clears the Find lights, line and row`);
      // Challenge: the Find row goes, in Simulate too
      await p.click('#challenge'); await sleep(400); await closeMore(p);
      if (await p.evaluate(() => SudokuGame.state().paused)) await p.click('#resume');
      await p.click('#sim-go'); await sleep(150); await seed(p, h.mod);
      check(await p.evaluate(() => !!SudokuGame.state().challenge && !!SudokuGame.state().sim) && await p.isHidden('#find-row') && await p.isHidden(`#${h.id}-find`), `${tag}: a Challenge hides Find, in Simulate too`);
      await p.context().close();
    }
  }

  // 1b. (round 2) Lights never outlive the line: a second Find that finds nothing clears the first one's lights, for each
  // ordered pair of finders; Next trick and Find clear each other both ways. The notes are made up (seeded) so that the
  // first finder sees a pattern and the second sees none.
  const FIND = { ur: { mod: 'SudokuUR', none: 'No unique rectangle in your notes.' }, sky: { mod: 'SudokuSky', none: HELPERS[0].none }, xy: { mod: 'SudokuXY', none: HELPERS[1].none } };
  const seedPair = (p, a, b) => p.evaluate(([a, b]) => {
    const S = SudokuGame.state(); let s = 29;
    const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let t = 0; t < 3000; t++) {
      const k = 4 + ((r() * 6) | 0), two = a === 'SudokuUR' ? 0 : 0.2 + r() * 0.6;
      for (let x = 0; x < 81; x++) {
        S.notes[x] = 0;
        if (S.values[x]) continue;
        const n = r() < two ? 2 : 3;
        while (SudokuSteps.POP[S.notes[x]] < n) S.notes[x] |= 1 << (1 + ((r() * k) | 0));
      }
      if (a === 'SudokuUR') {   // no two-note cells but one unique rectangle (1 2, and 1 2 3 in its fourth cell)
        const r1 = (r() * 9) | 0, r2 = (r1 / 3 | 0) * 3 + ((r1 % 3 + 1 + ((r() * 2) | 0)) % 3), c1 = (r() * 9) | 0, c2 = (c1 + 3 + ((r() * 6) | 0)) % 9;
        const f = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
        if (f.some((x) => S.values[x])) continue;
        f.forEach((x) => { S.notes[x] = 6; }); S.notes[f[3]] = 14;
      }
      if ((!a || window[a].find(S.values, S.notes).length) && (!b || !window[b].find(S.values, S.notes).length)) {
        SudokuGame.onMove(); SudokuGame.render(); return true;
      }
    }
    return false;
  }, [a, b]);
  const lights = (p) => p.evaluate(() => Array.from(document.querySelectorAll('#board .cell')).filter((c) => /\btr-(pat|clr|area|place|wrong)\b/.test(c.className)).length);
  const three = () => {
    localStorage.setItem('og.sudoku.learn', JSON.stringify({ v: 1, l: { 'unique-rect': { t: 1, p: 0 }, skyscraper: { t: 1, p: 0 }, 'xy-wing': { t: 1, p: 0 } } }));
    ['ur', 'sky', 'xy'].forEach((k) => localStorage.setItem('og.sudoku.' + k, '1'));
  };
  for (const [W, H, scheme] of [[390, 844, 'light'], [320, 568, 'dark']]) {
    const p = await page(W, H, scheme, three);
    const tag = `mix ${W} ${scheme}`;
    await p.click('#sim-go'); await sleep(150);   // round 3: Find works only in Simulate
    for (const a of ['ur', 'sky', 'xy']) for (const b of ['ur', 'sky', 'xy']) {
      if (a === b) continue;
      const ok = await seedPair(p, FIND[a].mod, FIND[b].mod);
      await p.click(`#${a}-find`);
      const lit1 = await lights(p);
      await p.click(`#${b}-find`);
      const lit2 = await lights(p), line = await p.textContent('#tr-line');
      check(ok && lit1 > 0 && lit2 === 0 && line === FIND[b].none, `${tag}: Find ${a} lit ${lit1}, then Find ${b} finds none: ${lit2} lit, "${line}"`);
    }
    // Next trick is off in Simulate; its lights and Find's never meet on one board. Leave, light Next trick, enter:
    await p.click('#sim-reset'); await sleep(150);
    const before = await p.evaluate(() => JSON.stringify(SudokuGame.state().values));
    await p.click('#trick'); await p.click('#trick');
    const litT = await lights(p);
    await p.click('#sim-go'); await sleep(150);
    const ok1 = await seedPair(p, null, FIND.sky.mod);
    const litS = await lights(p);
    await p.click('#sky-find');
    check(litT > 0 && ok1 && litS === 0 && (await lights(p)) === 0 && (await p.textContent('#tr-line')) === FIND.sky.none, `${tag}: Next trick lit ${litT}, then Simulate: its lights go; Find Sky finds none: 0 lit`);
    await p.click('#sim-reset'); await sleep(150);
    await p.click('#trick');
    check(/^Next: /.test(await p.textContent('#tr-line')) && (await lights(p)) === 0 &&
      (await p.evaluate(() => JSON.stringify(SudokuGame.state().values))) === before, `${tag}: back out, the next Next trick tap names the trick again, plays nothing`);
    // Find lit in Simulate, Submit, then Next trick: no Find lights under the hint; its second tap lights its own
    await p.click('#sim-go'); await sleep(150);
    const ok2 = await seedPair(p, FIND.xy.mod, null);
    await p.click('#xy-find');
    const litX = await lights(p);
    await p.click('#sim-submit'); await sleep(150);
    check(ok2 && litX > 0 && (await lights(p)) === 0, `${tag}: Find XY lit ${litX}, Submit clears it`);
    await p.click('#trick');
    check(/^Next: /.test(await p.textContent('#tr-line')) && (await lights(p)) === 0, `${tag}: then Next trick: no XY-Wing lights under the hint`);
    await p.click('#trick');
    check((await lights(p)) > 0 && !(await p.evaluate(() => SudokuGame.marks && SudokuGame.marks.ur)), `${tag}: Next trick's second tap lights its own cells`);
    await p.click('#sim-go'); await sleep(150);
    check((await lights(p)) === 0, `${tag}: entering Simulate clears Next trick's lights`);
    await p.click('#xy-find');
    check(/^XY-Wing.*(1 of \d+\.|lose \d\.)$/.test(await p.textContent('#tr-line')), `${tag}: Find XY starts at the first one again`);
    await p.context().close();
  }

  // 2. All 4 helpers on: the Find row holds 3 buttons side by side, board and keys on screen; shots for the hand-over
  const all = () => {
    localStorage.setItem('og.sudoku.learn', JSON.stringify({ v: 1, l: { ring: { t: 1, p: 0 }, 'unique-rect': { t: 1, p: 0 }, skyscraper: { t: 1, p: 0 }, 'xy-wing': { t: 1, p: 0 } } }));
    ['ring', 'ur', 'sky', 'xy'].forEach((k) => localStorage.setItem('og.sudoku.' + k, '1'));
  };
  for (const [W, H, scheme] of [[320, 568, 'light'], [320, 568, 'dark'], [390, 664, 'light'], [390, 664, 'dark'], [390, 844, 'light'], [390, 844, 'dark']]) {
    const p = await page(W, H, scheme, all);
    const tag = `all 4 ${W}x${H} ${scheme}`;
    check(await p.isHidden('#find-row'), `${tag}: no Find row outside Simulate`);
    await p.click('#sim-go'); await sleep(150); await seed(p, 'SudokuSky');
    await p.evaluate(() => window.scrollTo(0, 0));
    const fit = await p.evaluate(() => {
      const q = (id) => document.getElementById(id).getBoundingClientRect();
      const b = q('board'), k = q('pad'), s = q('ring-strip'), f = ['ur-find', 'sky-find', 'xy-find'].map(q);
      return { board: b.top >= 0 && b.bottom <= innerHeight, pad: k.bottom <= innerHeight + 1, strip: s.top >= b.bottom - 1 && s.bottom <= k.top + 1,
        row: f.every((r) => Math.abs(r.top - f[0].top) < 2 && r.top >= k.bottom), gap: f[1].left >= f[0].right && f[2].left >= f[1].right, kb: Math.round(k.bottom) };
    });
    check(fit.board && fit.pad && fit.strip, `${tag}: board, strip and keys on screen (keys end ${fit.kb} of ${H})`);
    check(fit.row && fit.gap, `${tag}: Find UR, Find Sky and Find XY side by side under the keys`);
    check(await wide(p), `${tag}: fits ${W} wide`);
    // light something so the shot shows a finder at work
    await p.click('#sky-find'); await sleep(150);
    if (H !== 844) await p.screenshot({ path: `${SHOTS}/all4-${W}x${H}-${scheme}.png`, fullPage: true });
    await p.context().close();
  }

  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(!outside.length, '0 outside requests' + (outside.length ? ': ' + outside[0] : ''));
  console.log(`e2e-sudoku-skyxy: ${passes} pass, ${failures} fail`);
  await browser.close();
  server.kill();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
