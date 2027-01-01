// Browser test for Linked games Phase 3 (v1.227.0). At 390 and 320, light: the Passport's Weekly Tour (5 tasks from 5
// pages) and Day streak cards; a matching win (through Stats.record on the Sudoku page) ticks a Tour task with the
// "Tour task done" toast; the swap (4 Pennies, once a week); a streak freeze (8, hold 2); a Pip hint bought (2) and used
// in Sudoku (fills one right digit, the game counts as helped) and CalcuDoku; no Pip hint in the Sudoku daily; the switch
// off hides it. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-link3.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link3');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(400); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f, fullPage: true }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

      // 1. A fresh Passport: the Tour (5 tasks, 5 pages) and the streak card
      await go(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); });
      await go(BASE + 'passport/');
      check(await page.locator('#pw-tour .pw-tasks li').count() === 5, tag + ': Tour has 5 tasks');
      const pages = await page.locator('#pw-tour .pw-pg').allTextContents();
      check(new Set(pages).size === 5, tag + ': 5 different pages: ' + pages.join(','));
      check(/Week \d+ · \d+ days? left/.test(await page.textContent('#pw-tour .pw-left')), tag + ': week and days left');
      check((await page.textContent('#pw-streak')).includes('Win any game to start a streak'), tag + ': streak starts empty');
      check(await page.locator('#pw-tour .pw-rr:disabled').count() === 5, tag + ': swap needs 4 Pennies');
      check(await page.isDisabled('#pw-frz') && await page.isDisabled('#pw-hint'), tag + ': freeze and hint need Pennies');

      // 2. A win that matches task 0, on the Sudoku page (it has the Linked toast)
      const task = await page.evaluate(() => { const w = OGLink.weekOf(OGLink.read(localStorage)); return OGLink.TASK[w.rows[0].id]; });
      await page.evaluate(() => { const s = OGLink.read(localStorage); s.coins = 40; localStorage.setItem('og.link.v1', JSON.stringify(s)); });
      await go(BASE + 'games/sudoku/');
      const statsId = task.st ? task.st[0] : (await page.evaluate((pg) => OGLink.PAGE_OF[pg][0], task.pg));
      const sid = statsId === 'hidden' ? 'hidden-div' : statsId;
      for (let i = 0; i < (task.n || 1); i++) {
        await page.evaluate(([id, t]) => Stats.record(id, { result: 'win', daily: !!t.d, level: 'x', extra: t.x ? { [t.x[0]]: t.x[1] } : {} }), [sid, task]);
      }
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      const t2 = await page.textContent('.ln-toast').catch(() => '');
      check(t2.includes('Tour task done: +2') && t2.includes(task.text), tag + ': toast: ' + t2);
      check(/passport\/$/.test(await page.getAttribute('.ln-toast a', 'href')), tag + ': Open goes to the Passport');
      const l2 = await link();
      check(l2.tour.done[0] === 1 && l2.streak.n === 1, tag + ': saved: task 0 done, streak 1');
      await shot(page, 'after-toast-tour-' + W);

      // 3. Passport: task 0 done, the swap, a freeze, a Pip hint
      await go(BASE + 'passport/');
      check(await page.locator('#pw-tour .pw-tasks li.done').count() === 1, tag + ': 1 task done');
      check((await page.textContent('#pw-tour .pw-foot')).includes('1 of 5 done'), tag + ': 1 of 5 done');
      check(await page.locator('#pw-tour .pw-stop.on').count() === 1, tag + ': one stop filled on the trail');
      check((await page.textContent('#pw-streak')).includes('Won today'), tag + ': streak won today');
      const before = await page.textContent('#pw-tour .pw-tasks li:nth-child(2) b');
      const c0 = (await link()).coins;
      await page.click('#pw-tour .pw-tasks li:nth-child(2) .pw-rr');
      const after = await page.textContent('#pw-tour .pw-tasks li:nth-child(2) b');
      check(after !== before && (await link()).coins === c0 - 4, tag + ': swap: ' + before + ' -> ' + after + ', -4');
      check(await page.locator('#pw-tour .pw-rr:not(:disabled)').count() === 0, tag + ': one swap a week');
      check((await page.textContent('#pp-say')).includes('Swapped'), tag + ': swap said');
      await page.click('#pw-frz');
      check((await link()).streak.frz === 1 && await page.locator('#pw-streak .pw-ice.on').count() === 1, tag + ': a freeze bought, shown');
      await page.click('#pw-hint'); await page.click('#pw-hint');
      check((await link()).hint === 2 && (await page.textContent('#pw-hints')).includes('you have 2'), tag + ': 2 Pip hints bought');
      check((await link()).coins === c0 - 4 - 8 - 4, tag + ': Pennies taken');
      check(await wide(), tag + ': Passport no sideways scroll');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot(page, 'after-passport-' + W);
      await shot(page, 'after-tour-' + W, '#pw-tour');
      await shot(page, 'after-streak-' + W, '#pw-streak');
      await page.click('.pp-how summary');
      check((await page.textContent('.pp-how')).includes('Weekly Tour'), tag + ': How it works tells the Tour');
      const logTxt = await page.evaluate(() => { document.querySelector('.pp-log').open = true; return document.getElementById('pp-log').textContent; });
      check(logTxt.includes('Tour ·') && logTxt.includes('Bought a streak freeze') && logTxt.includes('Bought a Pip hint'), tag + ': log rows');

      // 4. Sudoku: a new (not daily) game shows Pip hint 2; it fills one right digit, the game counts as helped
      await go(BASE + 'games/sudoku/');
      await sleep(400);
      if (await page.isVisible('#resume')) await page.click('#resume');   // a saved game opens paused: no Pip hint until play
      await sleep(200);
      check(await page.isVisible('#ln-hint'), tag + ': Pip hint shows');
      check((await page.textContent('#ln-hint')).includes('2'), tag + ': Pip hint 2');
      const right = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.sudoku.v1')); let n = 0; for (let i = 0; i < 81; i++) if (!s.puzzle[i] && s.values[i] === s.solution[i]) n++; return { n, helped: s.helped === true, assist: 'assist' in s, h: s.phints || 0 }; });
      const r0 = await right();
      await page.click('#ln-hint');
      const r1 = await right();
      check(r1.n === r0.n + 1 && r1.helped && !r1.assist && r1.h === 1, tag + ': one right digit filled, the game is helped: ' + JSON.stringify([r0, r1]));
      check((await link()).hint === 1 && (await page.textContent('#ln-hint')).includes('1'), tag + ': 1 Pip hint left');
      check(await page.locator('.cell.ln-hinted').count() === 1, tag + ': the cell glows');
      check((await page.textContent('#status')).includes('Pip hint filled one digit'), tag + ': said');
      check(await wide(), tag + ': Sudoku no sideways scroll');
      await shot(page, 'after-sudoku-hint-' + W);
      await page.click('#daily');
      await sleep(400);
      check(!(await page.isVisible('#ln-hint')), tag + ': no Pip hint in the daily');

      // 5. CalcuDoku: the same button fills one digit
      await go(BASE + 'games/calcudoku/');
      await sleep(400);
      const cd = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.calcudoku.v1') || 'null'));
      if (!(await page.isVisible('#ln-hint'))) { await page.selectOption('#level', '4').catch(() => {}); await sleep(400); }
      check(await page.isVisible('#ln-hint'), tag + ': CalcuDoku Pip hint shows');
      const v0 = (await cd()).values.filter(Boolean).length;
      await page.click('#ln-hint');
      const s1 = await cd();
      check(s1.values.filter(Boolean).length === v0 + 1 && s1.phints === 1, tag + ': CalcuDoku one digit filled');
      check((await link()).hint === 0 && !(await page.isVisible('#ln-hint')), tag + ': no hints left: the button hides');
      await shot(page, 'after-calcudoku-hint-' + W);

      // 6. Switch off: hints held stay but the button hides; the Passport buttons are off
      await page.evaluate(() => { const s = OGLink.read(localStorage); s.hint = 3; localStorage.setItem('og.link.v1', JSON.stringify(s)); OGLink.setOn(localStorage, false); });
      await go(BASE + 'games/calcudoku/');
      await sleep(300);
      check(!(await page.isVisible('#ln-hint')), tag + ': off: no Pip hint');
      await go(BASE + 'passport/');
      check(await page.isDisabled('#pw-frz') && await page.isDisabled('#pw-hint'), tag + ': off: Passport buys off');
      check((await link()).streak.off !== '', tag + ': off: the streak is paused');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link3: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
