// Browser test for v1.263.0 Simulate (js/simulate.js, js/simulate-ui.js) in every number-grid game. Dev-only, not shipped.
// For each game: Simulate, a wrong digit counts no mistake and shows no colour; reload keeps the clone; Reset brings the
// board back; Simulate again, Submit copies the tries and the game's normal rules judge them; one Undo takes Submit back.
// Then fit at 320 x 568 and 390 x 844, light and dark, and a screenshot of each.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-simulate.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || ROOT, 'out-simulate');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;

// kind 'arr': values[] + notes[] (Sudoku, Latin); 'grid': Hidden Sums boxes; 'map': Letter Sums letters.
const GAMES = [
  { id: 'sudoku', key: 'og.sudoku.v1', kind: 'arr', judged: true },
  { id: 'calcudoku', key: 'og.calcudoku.v1', kind: 'arr', judged: true, G: 'CalcuDoku' },
  { id: 'futoshiki', key: 'og.futoshiki.v1', kind: 'arr', judged: true, G: 'Futoshiki' },
  { id: 'skyscrapers', key: 'og.skyscrapers.v1', kind: 'arr', judged: true, G: 'Skyscrapers' },
  { id: 'hidden', key: 'og.hidden.D.v1', kind: 'grid' },
  { id: 'letters', key: 'og.letters.v1', kind: 'map' }
];

let failures = 0, passes = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) passes++; else failures++; }

// Two empty boxes of the game, a right and a wrong digit for each, and how to tap them. Runs in the page.
function plan(G) {
  const s = JSON.parse(localStorage.getItem(G.key));
  if (G.kind === 'arr') {
    const sol = s.solution || window[G.G].fromCode(s.code).solution, giv = s.puzzle || window[G.G].fromCode(s.code).givens;
    const n = Math.round(Math.sqrt(sol.length)), free = [];
    for (let i = 0; i < sol.length && free.length < 2; i++) if (!giv[i] && !s.values[i]) free.push(i);
    return free.map((i) => ({ at: i, right: sol[i], wrong: sol[i] % n + 1, cell: `#board .cell[data-i="${i}"]` }));
  }
  if (G.kind === 'grid') {
    const g = Hidden.fromCode(s.code);
    return Hidden.boxes(g).filter((b) => s.grid[b.key] == null).slice(0, 2)
      .map((b) => ({ at: b.key, right: b.v, wrong: (b.v + 1) % 10, cell: `#sheet .box[data-key="${b.key}"]` }));
  }
  // A wrong digit that is not the other letter's right one (a digit belongs to one letter at a time).
  const g = Letters.fromCode(s.code), two = Letters.letters(g.puzzle).filter((l) => s.map[l] == null).slice(0, 2);
  return two.map((l, k) => {
    const other = g.solution[two[1 - k]];
    let w = (g.solution[l] + 1) % 10;
    if (w === other) w = (w + 1) % 10;
    return { at: l, right: g.solution[l], wrong: w, cell: `#keys [data-l="${l}"]` };
  });
}
function readBoard(G) {
  const s = JSON.parse(localStorage.getItem(G.key));
  const board = G.kind === 'arr' ? s.values : G.kind === 'grid' ? s.grid : s.map;
  return { board: board, mistakes: s.mistakes, sim: !!s.sim, simulating: document.querySelector('main').classList.contains('simulating'),
    bar: !document.getElementById('sim-bar').hidden, infoShown: getComputedStyle(document.querySelector('main .info')).display !== 'none',
    marks: document.querySelectorAll('main .wrong, main .clash, #board .bad, main .clue.ok').length, newDigits: document.querySelectorAll('main .sim-new').length,
    history: s.history.length };
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  try {
    for (const G of GAMES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.addInitScript(() => { window.confirm = () => true; });
      const page = await ctx.newPage();
      const errors = [], outside = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`)) outside.push(r.url()); });
      const url = BASE + 'games/' + G.id + '/';
      const ready = async () => {
        await page.waitForSelector('#sim-go', { state: 'attached' });
        await page.waitForFunction((k) => !!localStorage.getItem(k), G.key);
        await page.evaluate(() => { const ov = document.getElementById('pause-ov'); if (ov && !ov.hidden) document.getElementById('resume').click(); });
      };
      const put = async (box, d) => {
        await page.click(box.cell);
        await page.click(G.kind === 'arr' ? `#pad [data-n="${d}"]` : `#pad [data-d="${d}"]`);
      };
      const read = () => page.evaluate(readBoard, G);
      await page.goto(url);
      await ready();
      const boxes = await page.evaluate(plan, G);
      const start = await read();
      check(boxes.length === 2 && !start.simulating && start.infoShown, `${G.id}: two empty boxes to try (${boxes.map((b) => b.at).join(', ')})`);

      // Simulate: a wrong digit is free and uncoloured.
      await page.click('#sim-go');
      await put(boxes[0], boxes[0].wrong);
      let s = await read();
      check(s.simulating && s.bar && !s.infoShown && s.sim, `${G.id}: Simulate shows the bar and the clone edge, hides the info row`);
      check(String(s.board[boxes[0].at]) === String(boxes[0].wrong) && s.mistakes === start.mistakes && s.marks === 0 && s.newDigits >= 1,
        `${G.id}: a wrong ${boxes[0].wrong} in Simulate: no mistake (${s.mistakes}), no red or clash marks, shown as a try`);
      const edge = await page.evaluate(() => { const b = document.querySelector('#board') || document.querySelector('#sheet'); const c = getComputedStyle(b); return c.outlineStyle + ' ' + c.outlineWidth; });
      check(edge === 'dashed 3px', `${G.id}: the board has the dashed Simulate edge (${edge})`);
      if (G.kind !== 'arr') {
        check(await page.isDisabled('#check') && await page.isDisabled('#hint') && await page.isDisabled('#reveal'), `${G.id}: Check, Hint and Reveal are off in Simulate`);
      }
      // Fill the second box too, then reload: the clone and the real board are both kept.
      await put(boxes[1], boxes[1].right);
      await page.reload();
      await ready();
      s = await read();
      check(s.simulating && s.bar && String(s.board[boxes[0].at]) === String(boxes[0].wrong) && String(s.board[boxes[1].at]) === String(boxes[1].right),
        `${G.id}: after a reload the game is still simulating with both tries`);

      // Reset the clone: back to the board as it was.
      await page.click('#sim-reset');
      s = await read();
      const empty = (v) => v == null || v === 0;
      check(!s.simulating && !s.sim && s.infoShown && empty(s.board[boxes[0].at]) && empty(s.board[boxes[1].at]) && s.mistakes === start.mistakes &&
        s.history === start.history, `${G.id}: Reset the clone puts the board back (no tries, mistakes ${s.mistakes}, Undo steps ${s.history})`);

      // Simulate again and Submit: the tries go on the board, judged as if typed now.
      await page.click('#sim-go');
      await put(boxes[0], boxes[0].wrong);
      await put(boxes[1], boxes[1].right);
      await page.click('#sim-submit');
      s = await read();
      check(!s.simulating && String(s.board[boxes[0].at]) === String(boxes[0].wrong) && String(s.board[boxes[1].at]) === String(boxes[1].right),
        `${G.id}: Submit to board copies both tries onto the board`);
      if (G.judged) {
        check(s.mistakes === start.mistakes + 1 && s.marks >= 1, `${G.id}: after Submit the wrong digit counts 1 mistake (${s.mistakes}) and shows red`);
      } else {
        check(s.mistakes === start.mistakes, `${G.id}: after Submit no mistake yet (a mistake comes from Check)`);
        await page.click('#check');
        s = await read();
        check(s.mistakes === start.mistakes + 1, `${G.id}: Check after Submit judges the tries: 1 mistake`);
      }
      check(s.history === start.history + 1, `${G.id}: Submit is one Undo step`);
      await page.click('#undo');
      s = await read();
      check(empty(s.board[boxes[0].at]) && empty(s.board[boxes[1].at]), `${G.id}: one Undo takes the whole Submit back`);
      // Fill notes (games with notes): in the More sheet, only while simulating; one Undo step; Submit carries, Reset drops.
      if (G.kind === 'arr') {
        const fillShown = () => page.evaluate(() => { const b = document.getElementById('sim-fill'); return !!b && !b.hidden; });
        check(!(await fillShown()), `${G.id}: no Fill notes outside Simulate`);
        const m0 = (await read()).mistakes;
        await page.click('#sim-go');
        await put(boxes[0], boxes[0].wrong);   // a try counts for the elimination too
        const want = await page.evaluate((G) => {
          const s = JSON.parse(localStorage.getItem(G.key)), n = Math.round(Math.sqrt(s.values.length));
          return Simulate.fillNotes(s.values, s.notes, n, G.id === 'sudoku' ? [3, 3] : null);   // the clone's values: the try counts
        }, G);
        await page.click('#more-btn');
        check(await fillShown(), `${G.id}: Fill notes is in the More sheet while simulating`);
        await page.click('#sim-fill');
        s = await page.evaluate((G) => JSON.parse(localStorage.getItem(G.key)), G);
        const shown = await page.locator(`${boxes[1].cell} .notes`).count();
        check(JSON.stringify(s.notes) === JSON.stringify(want) && s.notes[boxes[1].at] > 0 && shown === 1 && s.mistakes === m0,
          `${G.id}: Fill notes puts every row/column${G.id === 'sudoku' ? '/box' : ''}-free digit in each empty square, no mistake`);
        await page.click('#undo');
        let u = await page.evaluate((G) => JSON.parse(localStorage.getItem(G.key)), G);
        check(u.notes[boxes[1].at] === 0 && String(u.values[boxes[0].at]) === String(boxes[0].wrong), `${G.id}: one Undo takes the notes back, the try stays`);
        await page.click('#more-btn');
        await page.click('#sim-fill');
        await page.click('#sim-reset');
        u = await page.evaluate((G) => JSON.parse(localStorage.getItem(G.key)), G);
        check(u.notes.every((m) => !m) && !u.sim, `${G.id}: Reset the clone drops the filled notes`);
        await page.click('#sim-go');
        await page.click('#more-btn');
        await page.click('#sim-fill');
        const filled = (await page.evaluate((G) => JSON.parse(localStorage.getItem(G.key)), G)).notes;
        await page.click('#sim-submit');
        u = await page.evaluate((G) => JSON.parse(localStorage.getItem(G.key)), G);
        check(!u.sim && JSON.stringify(u.notes) === JSON.stringify(filled) && u.mistakes === m0 &&
          (await page.locator(`${boxes[1].cell} .notes`).count()) === 1, `${G.id}: Submit to board carries the filled notes as normal notes`);
      } else {
        check((await page.locator('#sim-fill').count()) === 0, `${G.id}: no notes in this game, so no Fill notes`);
      }
      check(errors.length === 0 && outside.length === 0, `${G.id}: no errors (${errors.slice(0, 2).join(' | ')}), no outside requests (${outside.length})`);
      await ctx.close();

      // Fit: phones, light and dark. Bar, board and pad on screen with no scroll; 44 px exits; text 12 px or more.
      for (const [w, h] of [[320, 568], [390, 844]]) {
        for (const scheme of ['light', 'dark']) {
          const c2 = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
          const p2 = await c2.newPage();
          await p2.goto(url);
          await p2.waitForSelector('#sim-go', { state: 'attached' });
          await p2.evaluate(() => { const ov = document.getElementById('pause-ov'); if (ov && !ov.hidden) document.getElementById('resume').click(); });
          const before = await p2.evaluate(() => { const b = document.getElementById('sim-go').getBoundingClientRect(), bd = (document.querySelector('#board') || document.querySelector('#sheet')).getBoundingClientRect();
            return { w: b.width, h: b.height, right: b.right, vw: innerWidth, top: bd.top }; });
          await p2.click('#sim-go');
          await p2.waitForTimeout(250);
          const fit = await p2.evaluate(() => {
            const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
            const bar = r('#sim-bar'), board = r('#board') || r('#sheet');
            const btns = ['#sim-reset', '#sim-submit'].map((q) => r(q));
            const small = [...document.querySelectorAll('#sim-bar, #sim-bar *, #sim-go, #sim-go *')].filter((e) => e.textContent.trim() && e.children.length === 0)
              .map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((f) => f < 12).length;
            return { bar: bar.top >= 0 && bar.right <= innerWidth + 0.5, top: board.top, right: board.right <= innerWidth + 0.5, taps: btns.every((b) => b.height >= 44),
              small, theme: document.documentElement.dataset.theme, x: document.documentElement.scrollWidth <= innerWidth };
          });
          check(before.h >= 44 && before.w >= 44 && before.right <= before.vw, `${G.id} ${w}x${h} ${scheme}: Simulate button is ${Math.round(before.w)}x${Math.round(before.h)} and on screen`);
          // The bar takes the info row's place: the board moves down by at most 6 px (the play fit is tests/e2e-smallscreen.js).
          check(fit.bar && fit.right && fit.top - before.top <= 6 && fit.taps && fit.small === 0 && fit.x,
            `${G.id} ${w}x${h} ${scheme}: the bar and 44 px exits fit, the board moves ${Math.round(fit.top - before.top)} px, no text under 12 px, no side scroll`);
          await p2.screenshot({ path: path.join(SHOTS, `${G.id}-${w}-${scheme}.png`) });
          const row = await p2.evaluate(() => [...document.querySelector('[data-more-row]').children].filter((b) => b.offsetParent && b.tagName === 'BUTTON').length);
          check(row <= 4, `${G.id} ${w}x${h} ${scheme}: ${row} buttons under the board in Simulate (4 at most)`);
          if (G.kind === 'arr') {
            await p2.click('#more-btn');
            const fb = await p2.evaluate(() => { const b = document.getElementById('sim-fill').getBoundingClientRect(); return { h: b.height, r: b.right, vw: innerWidth, fs: parseFloat(getComputedStyle(document.getElementById('sim-fill')).fontSize) }; });
            check(fb.h >= 44 && fb.r <= fb.vw && fb.fs >= 12, `${G.id} ${w}x${h} ${scheme}: Fill notes in the More sheet is ${Math.round(fb.h)} px tall, on screen`);
            if (scheme === 'light') await p2.screenshot({ path: path.join(SHOTS, `${G.id}-${w}-more.png`) });
          }
          await c2.close();
        }
      }
    }
    // Not cheating (user ruling 2026-12-29): a win after Simulate + Fill notes + Submit scores the same as a plain win:
    // the same Stats record (level, extras: no assist or hint), and the same Passport pay (stamps, Pennies, daily credit).
    for (const G of GAMES.filter((g) => g.id === 'sudoku' || g.id === 'calcudoku')) {
      const win = async (code, viaSim) => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        await ctx.addInitScript(() => { window.confirm = () => true; });
        const page = await ctx.newPage();
        await page.goto(BASE + 'games/' + G.id + '/' + (code ? '?p=' + code : ''));
        await page.waitForSelector('#sim-go', { state: 'attached' });
        await page.waitForFunction((k) => !!localStorage.getItem(k), G.key);
        await page.waitForTimeout(300);
        const got = await page.evaluate(async ({ G, viaSim }) => {
          const ov = document.getElementById('pause-ov'); if (ov && !ov.hidden) document.getElementById('resume').click();
          const recs = [], orig = Stats.record;
          Stats.record = function (id, r) { const out = orig.apply(this, arguments); recs.push({ id, r: JSON.parse(JSON.stringify(r)), link: out && out.link ? JSON.parse(JSON.stringify(out.link)) : null }); return out; };
          const s = JSON.parse(localStorage.getItem(G.key));
          const sol = s.solution || window[G.G].fromCode(s.code).solution, giv = s.puzzle || window[G.G].fromCode(s.code).givens;
          if (viaSim) { document.getElementById('sim-go').click(); document.getElementById('sim-fill').click(); }
          for (let i = 0; i < sol.length; i++) {
            if (giv[i]) continue;
            document.querySelector(`#board .cell[data-i="${i}"]`).click();
            document.querySelector(`#pad [data-n="${sol[i]}"]`).click();
          }
          const midSim = Simulate.on(JSON.parse(localStorage.getItem(G.key)));
          if (viaSim) document.getElementById('sim-submit').click();
          await new Promise((r) => setTimeout(r, 400));
          const end = JSON.parse(localStorage.getItem(G.key));
          return { code: end.code, solved: end.solved, assist: !!end.assist, helped: end.helped, phints: end.phints || 0, midSim, recs };
        }, { G, viaSim });
        await ctx.close();
        return got;
      };
      const plain = await win(null, false);
      const viaSim = await win(plain.code, true);
      const winRec = (g) => g.recs.filter((x) => x.r.result === 'win')[0];
      const a = winRec(plain), b = winRec(viaSim);
      const strip = (x) => { const r = JSON.parse(JSON.stringify(x.r)); delete r.timeMs; return r; };
      check(plain.solved && viaSim.solved && viaSim.midSim && !viaSim.assist && !viaSim.phints, `${G.id}: a full board typed in Simulate wins on Submit, with no Assist or hint mark`);
      // v1.347.0 Sudoku marks hints as helped (S.helped, a boolean on every game): both wins must carry it as false.
      if (G.id === 'sudoku') check(plain.helped === false && viaSim.helped === false, `sudoku: both wins are not helped (helped ${plain.helped} / ${viaSim.helped})`);
      check(!!a && !!b && JSON.stringify(strip(a)) === JSON.stringify(strip(b)) && !/assist|-h$/.test(b.r.level) && !('hints' in b.r.extra) && !('assist' in b.r.extra),
        `${G.id}: the win after Simulate + Fill notes + Submit records the same as a plain win (${JSON.stringify(b && strip(b))})`);
      check(!!a && !!b && JSON.stringify(a.link) === JSON.stringify(b.link), `${G.id}: and pays the same (${JSON.stringify(b && b.link).slice(0, 160)})`);
    }
  } finally {
    await browser.close();
    srv.kill();
  }
  console.log(`e2e-simulate: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
