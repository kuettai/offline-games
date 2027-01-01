// Browser test for Sudoku Learn (v1.244.0): the lesson list, Show, Try it (place, clear, notes), Check right and wrong,
// Show me, Practice to the star, A real puzzle, #learn links, the Next trick hint, the Chalk board and Cross routes,
// 390 and 320 wide, light and dark, no outside requests. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-sudoku-learn.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-sudoku-learn');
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
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const errors = [], outside = [];
  async function page(W, scheme) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2, colorScheme: scheme || 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) outside.push(r.url()); });
    p.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) { const res = await p.goto(BASE + '?p=E-1').catch(() => null); if (res && res.ok()) break; await sleep(250); }
    await p.waitForSelector('#board .cell.given');
    return p;
  }
  const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.learn') || 'null'));
  const card = (p) => p.textContent('#l-card');
  const cell = (p, i) => p.locator('#l-board .cell').nth(i);
  const ask = (p, id, i) => p.evaluate(([id, i]) => { const P = SudokuLearn.ready(SudokuLearn.position(id, i)); return { place: P.mv.place, clear: SudokuLearn.clearCells(P.mv), note: P.mv.note, then: P.pos.t }; }, [id, i]);
  const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

  for (const [W, scheme] of [[390, 'light'], [320, 'dark'], [390, 'dark'], [320, 'light']]) {
    const p = await page(W, scheme);
    // the list
    await p.click('#learn-btn');
    check(await p.isVisible('#l-list') && !(await p.isVisible('#board')), W + ': Learn opens the lesson list and covers the game');
    check((await p.locator('.l-row').count()) === 28, W + ': 28 lessons in the list');
    check(/Next up: 1 The rules/.test(await p.textContent('#l-next')), W + ': Next up is lesson 1');
    check(await wide(p), W + ': the list fits ' + W + ' wide');
    await p.screenshot({ path: `${OUT}/list-${W}-${scheme}.png`, fullPage: true });
    const t0 = await p.textContent('#timer'); await sleep(1300);
    check((await p.textContent('#timer')) === t0, W + ': the game clock waits while Learn is open');

    // Show: Back / Next through the frames
    await p.locator('.l-ch').nth(2).locator('summary').click();
    await p.locator('.l-row[data-go="naked-pair"]').click();
    check((await p.textContent('#l-title')) === '9 \u00b7 Naked pair', W + ': a lesson opens with its number and name');
    check(/1\/4/.test(await p.textContent('#l-step')), W + ': Show starts at frame 1 of 4');
    await p.click('[data-a="next"]'); await p.click('[data-a="next"]');
    check((await p.locator('#l-board .cell.l-pat').count()) === 2, W + ': the pair cells are ringed');
    await p.click('[data-a="back"]');
    check(/2\/4/.test(await p.textContent('#l-step')), W + ': Back goes one frame back');
    await p.click('[data-a="next"]'); await p.click('[data-a="next"]');
    check((await p.locator('#l-board .cell.l-clr').count()) >= 1, W + ': the last frame strikes the notes that go');
    check(await wide(p), W + ': the lesson fits ' + W + ' wide');
    await sleep(400);
    await p.screenshot({ path: `${OUT}/naked-pair-show-${W}-${scheme}.png`, fullPage: true });

    // Try it, a clearing trick: wrong, Show me shows up, then right, then the single
    await p.evaluate(() => SudokuLearnUI.lesson('x-wing', 'try'));
    const xa = await ask(p, 'x-wing', 1);
    const pat = await p.evaluate(() => SudokuLearn.ready(SudokuLearn.position('x-wing', 1)).mv.cells[0]);
    check(await p.isHidden('#l-pad'), W + ': a clearing try has no number pad');
    await cell(p, pat).click(); await p.click('[data-a="check"]');
    check((await card(p)) === 'This cell is a corner of the X-Wing.', W + ': a wrong tap says why in one line');
    check(await p.isVisible('[data-a="showme"]'), W + ': Show me shows after one wrong check');
    await cell(p, pat).click();
    for (const x of xa.clear) await cell(p, x).click();
    await p.click('[data-a="check"]');
    if (xa.then) {
      check((await card(p)) === 'Now a single shows up. Place it.', W + ': a clear leads to a single');
      await cell(p, xa.then[0]).click(); await p.click(`#l-pad [data-n="${xa.then[1]}"]`);
    }
    check(/^Yes/.test(await card(p)), W + ': Check right shows a Yes line');
    await p.screenshot({ path: `${OUT}/x-wing-right-${W}-${scheme}.png`, fullPage: true });
    check((await save(p)).l['x-wing'].t === 1, W + ': Try it done is saved');

    // Try it, a placing trick, with the pad; a wrong digit first
    await p.evaluate(() => SudokuLearnUI.lesson('hidden-single', 'try'));
    const ha = await ask(p, 'hidden-single', 1);
    await cell(p, ha.place[0]).click(); await p.click(`#l-pad [data-n="${ha.place[1] % 9 + 1}"]`);
    check(/^Right cell, but not/.test(await card(p)), W + ': the wrong digit in the right cell says so');
    await p.click(`#l-pad [data-n="${ha.place[1]}"]`);
    check(/^Yes/.test(await card(p)), W + ': the right digit is a Yes');
    // Practice to the star, then A real puzzle
    for (let k = 1; k <= 3; k++) {
      await p.click('[data-a="go"]');
      const pa = await ask(p, 'hidden-single', 1 + k);
      await cell(p, pa.place[0]).click(); await p.click(`#l-pad [data-n="${pa.place[1]}"]`);
    }
    check(/Practice 3\/3/.test(await p.textContent('#l-step')) && /^Yes/.test(await card(p)), W + ': three practice boards');
    await p.click('[data-a="go"]');
    check(/has its star/.test(await card(p)), W + ': the lesson ends with its star');
    await p.click('[data-a="list"]');
    await p.evaluate(() => document.querySelectorAll('.l-ch').forEach((d) => { d.open = true; }));
    check((await p.textContent('.l-row[data-go="hidden-single"] .l-mark')) === '\u2605', W + ': the list shows the star');

    // Notes lesson
    await p.evaluate(() => SudokuLearnUI.lesson('notes', 'try'));
    const na = await ask(p, 'notes', 1);
    for (let d = 1; d <= 9; d++) if (na.note[1] & (1 << d)) await p.click(`#l-pad [data-n="${d}"]`);
    await p.click('[data-a="check"]');
    check(/^Yes/.test(await card(p)), W + ': writing the right notes is a Yes');

    // Hint: area, cells, plays it
    await p.evaluate(() => SudokuLearnUI.lesson('pointing', 'try'));
    await p.click('[data-a="hint"]');
    check((await p.locator('#l-board .cell.l-area').count()) > 0, W + ': Hint 1 lights the area');
    await p.click('[data-a="hint"]');
    check((await p.locator('#l-board .cell.l-pat').count()) > 0, W + ': Hint 2 lights the trick cells');
    await p.click('[data-a="hint"]'); await sleep(900);
    check(/^Yes|Now a single/.test(await card(p)), W + ': Hint 3 plays the move');

    // Turbot fish (v1.263.0): lesson 17, chain links drawn, its last frame links Skyscraper, 2-String Kite, X-Chain
    await p.evaluate(() => SudokuLearnUI.lesson('turbot'));
    check((await p.textContent('#l-title')) === '17 \u00b7 Turbot fish', W + ': Turbot fish is lesson 17, after the kite');
    check(await p.isHidden('#l-see'), W + ': frame 1 has no see-also links');
    for (let f = 0; f < 4; f++) await p.click('[data-a="next"]');
    check(/5\/5/.test(await p.textContent('#l-step')) && /X-Chain/.test(await card(p)), W + ': the last frame names the family');
    check((await p.locator('#l-links line, #l-links path').count()) >= 3, W + ': the chain links are drawn');
    check((await p.locator('#l-see [data-see]').allTextContents()).join('|') === 'Skyscraper|2-String Kite|X-Chain', W + ': three see-also links');
    check(await wide(p), W + ': the Turbot fish lesson fits ' + W + ' wide');
    await sleep(400);
    await p.screenshot({ path: `${OUT}/turbot-${W}-${scheme}.png`, fullPage: true });
    await p.click('#l-see [data-see="kite"]');
    check((await p.textContent('#l-title')) === '16 \u00b7 2-String Kite' && await p.isHidden('#l-see'), W + ': a see-also link opens that lesson');
    await p.evaluate(() => SudokuLearnUI.lesson('turbot', 'try'));
    const tk = await ask(p, 'turbot', 1);
    for (const x of tk.clear) await cell(p, x).click();
    await p.click('[data-a="check"]'); await sleep(300);
    check(/^Yes|Now a single/.test(await card(p)), W + ': the Turbot fish try takes the right cells');

    // Ring lesson: the tally strip
    await p.evaluate(() => SudokuLearnUI.lesson('ring', 'try'));
    check(await p.isVisible('#l-tally'), W + ': the ring lesson shows the corners and ring tally');
    await sleep(400);   // marks fade in 250 ms
    await p.screenshot({ path: `${OUT}/ring-try-${W}-${scheme}.png`, fullPage: true });

    // A real puzzle opens a normal game with its code
    await p.evaluate(() => SudokuLearnUI.lesson('x-wing', 'end'));
    const real = await p.evaluate(() => SudokuLearn.grids('x-wing').real);
    await p.click('[data-a="real"]');
    await p.waitForFunction((c) => (JSON.parse(localStorage.getItem('og.sudoku.v1')) || {}).code === c, real, { timeout: 5000 }).catch(() => null);
    check((await p.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')).code)) === real && (await p.isVisible('#board')), W + ': A real puzzle plays ' + real);

    // Next trick hint
    await p.goto(BASE + '?p=X-0013'); await p.waitForSelector('#board .cell.given'); await sleep(200);
    check(await p.isVisible('#trick'), W + ': Next trick shows in a normal game');
    await p.click('#trick');
    check(/^Next: .+ on \d/.test(await p.textContent('#tr-line')), W + ': tap 1 names the trick');
    await p.click('#trick');
    check((await p.locator('#board .cell.tr-pat').count()) > 0, W + ': tap 2 lights its cells');
    await p.screenshot({ path: `${OUT}/trick-${W}-${scheme}.png`, fullPage: true });
    const before = await p.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')).values.filter(Boolean).length);
    await p.click('#trick');
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
    check(st.values.filter(Boolean).length === before + 1 || (st.tk || []).some(Boolean), W + ': tap 3 plays the move');
    check(st.helped === true && st.tricks === 3, W + ': each tap marks the game helped (tricks 3)');
    // v1.263.0: on a Turbot fish move the hint's "Learn it" opens the Turbot fish lesson
    await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('og.sudoku.learn')); delete s.l.turbot; localStorage.setItem('og.sudoku.learn', JSON.stringify(s));
      const S = SudokuGame.state(), pos = SudokuLearn.grids('turbot').pos[0], P = SudokuLearn.position('turbot', 0), F = SudokuSteps.fresh(P.g).c;
      S.puzzle = pos.g.split('').map(Number); S.values = Array.from(P.g); S.solution = Sudoku.solve(S.puzzle).solution;
      S.tk = Array.from(F, (m, x) => P.g[x] ? 0 : m & ~P.c[x]);
      SudokuGame.onMove(); SudokuGame.render();
    });
    await p.click('#trick');
    check(/^Next: Turbot fish on \d/.test(await p.textContent('#tr-line')), W + ': the hint finds the Turbot fish');
    await p.click('#tr-line .tr-learn');
    check((await p.textContent('#l-title')) === '17 \u00b7 Turbot fish', W + ': its Learn it opens the Turbot fish lesson');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await sleep(200);
    // a wrong digit is pointed out first
    const wr = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('og.sudoku.v1')); const i = S.values.indexOf(0); return [i, S.solution[i] % 9 + 1]; });
    await p.locator('#board .cell').nth(wr[0]).click(); await p.click(`#pad [data-n="${wr[1]}"]`);
    await p.click('#trick');
    check(/^One digit is wrong/.test(await p.textContent('#tr-line')) && (await p.locator('#board .cell.tr-wrong').count()) === 1, W + ': a wrong digit is shown first');
    // hidden in a Challenge
    await p.click('#challenge'); await sleep(200);
    check(await p.isHidden('#trick'), W + ': no Next trick in a Challenge');
    await p.context().close();
  }

  // #learn links, the Chalk board and the Cross route
  const p = await page(390);
  await p.evaluate(() => {
    const l = {}; ['rules', 'scanning', 'last-cell', 'notes', 'naked-single', 'hidden-single', 'pointing', 'claiming', 'naked-pair'].forEach((k) => { l[k] = { t: 1, p: 0 }; });
    localStorage.setItem('og.sudoku.learn', JSON.stringify({ v: 1, l, at: '' }));
  });
  await p.goto(BASE + '#learn-kite'); await p.waitForSelector('#l-lesson:not([hidden])');
  check((await p.textContent('#l-title')) === '16 \u00b7 2-String Kite', '#learn-kite opens that lesson');
  const chalk = (pg) => pg.evaluate(() => OGLink.itemOf(localStorage, 'sudoku.paper.chalk'));
  let ck = await chalk(p);
  check(!ck.open && ck.have === 9 && ck.need === 10, 'Chalk board: 9 of 10 tricks');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.sudoku.learn')); s.l['hidden-pair'] = { t: 1, p: 0 }; localStorage.setItem('og.sudoku.learn', JSON.stringify(s)); });
  ck = await chalk(p);
  check(ck.open, 'Chalk board opens at 10 tricks');
  check(!(await p.evaluate(() => OGModeGate.state('sudoku.mode.cross').open)), 'Cross stays locked before chapter 4');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.sudoku.learn')); ['x-wing', 'skyscraper', 'kite', 'swordfish', 'xy-wing', 'xyz-wing', 'jellyfish'].forEach((k) => { s.l[k] = { t: 1, p: 0 }; }); localStorage.setItem('og.sudoku.learn', JSON.stringify(s)); });
  check(await p.evaluate(() => OGModeGate.state('sudoku.mode.cross').open), 'the 7 chapter 4 tricks open Cross (Turbot fish not needed)');
  await p.evaluate(() => localStorage.setItem('og.sudoku.looks.v1', JSON.stringify({ paper: 'chalk' })));
  await p.goto(BASE + '?p=E-1'); await p.waitForSelector('#board .cell.given'); await sleep(200);
  check(await p.evaluate(() => document.documentElement.classList.contains('lk-paper-chalk')), 'the Chalk board look goes on');
  await p.screenshot({ path: `${OUT}/chalk-390.png` });
  await p.context().close();

  check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(!outside.length, '0 outside requests' + (outside.length ? ': ' + outside[0] : ''));
  console.log(`e2e-sudoku-learn: ${passes} pass, ${failures} fail`);
  await browser.close();
  server.kill();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
