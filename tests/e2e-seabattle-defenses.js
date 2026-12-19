// Browser test for Sea Battle v1.15.0: Defenses (sea mines, AA turrets), attack types and the new
// attacks (Bomber, Torpedo bomber, Atomic bomb, Dive bomb, Sub strike). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-seabattle-defenses.js [outDir] [shotsDir]
// Serves a scratch copy of the repo on 127.0.0.1 (a random port in 8700-8799, never 8000 or 8765).
// shotsDir: defense placement, AA guard band, mine trigger, turret shoot-down, Sub strike preview
// and result, Bomber; light and dark; 390 and 320 px wide.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const SB = require('../games/seabattle/seabattle.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-seabattle-defenses');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function copyApp() {
  const base = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'sbd-e2e-'));
  const dst = path.join(base, 'app');
  fs.cpSync(ROOT, dst, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|out-[^\\/]*)$/.test(src) });
  return { base, dst };
}
// A free port: the server must still be running after a moment (a taken port makes it exit),
// and the sw.js it serves must be this copy's (another app on the port would answer too).
async function serve(dir) {
  const want = fs.readFileSync(path.join(dir, 'app', 'sw.js'), 'utf8');
  for (let t = 0; t < 12; t++) {
    let port = require('./e2e-port').freePortSync();   // v1.132.3: free, never 8765 or 8000
    const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
    let up = false;
    await sleep(400);
    for (let i = 0; i < 20 && server.exitCode === null && !up; i++) {
      try { const r = await fetch(`http://127.0.0.1:${port}/app/sw.js`); up = r.ok && (await r.text()) === want; } catch (e) { up = false; }
      if (!up) await sleep(150);
    }
    if (up && server.exitCode === null) return { server, port };
    server.kill();
  }
  throw new Error('no free port in 8700-8799');
}

// Both fleets: rows 0, 2, 4, 6, 8 across from column 0 (Carrier 0-4, Battleship 20-23, Cruiser 40-42,
// Submarine 60-62, Destroyer 80-81). Water rows 1, 3, 5, 7, 9.
const ship = (id, len, r, c) => ({ id, len, r, c, v: false });
const ROWS = () => [ship('carrier', 5, 0, 0), ship('battleship', 4, 2, 0), ship('cruiser', 3, 4, 0), ship('submarine', 3, 6, 0), ship('destroyer', 2, 8, 0)];
const M = (at) => ({ t: 'mine', at }), T = (at) => ({ t: 'aa', at });
// A battle with Defenses on: Player 2's sea holds `defs`, Player 1 carries `load`.
function battle(load, defs, o = {}) {
  const mines = defs.filter((d) => d.t === 'mine').length, aa = defs.length - mines;
  const l = { carrier: 'air', battleship: 'cross', cruiser: 'twin', submarine: 'radar', destroyer: 'torpedo', ...load };
  const st = SB.create({ mode: 'special', pool: 2, defenses: true, mines, aa, seed: 7, load: [l, l], ...o });
  SB.setFleet(st, 0, ROWS(), SB.randomDefs(st.cfg, ROWS(), SB.rng(3)).map((d, k) => ({ t: d.t, at: [19, 39, 59, 99][k] })));
  SB.setFleet(st, 1, ROWS(), defs);
  return st;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const app = copyApp();
  const { server, port } = await serve(app.base);
  const BASE = `http://127.0.0.1:${port}/app/`;
  const GAME = BASE + 'games/seabattle/';
  console.log('serving a copy on ' + BASE);

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.seabattle.v1')));
  const stats = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.seabattle || null; });
  const msgText = () => page.textContent('#msg');
  const reveal = async () => { await page.click('#reveal'); await page.click('#reveal'); await page.waitForSelector('#cover', { state: 'hidden' }); await sleep(320); };
  const tapCell = (i) => page.click(`.sea-target .cell[data-i="${i}"]`);
  const own = (i) => `.own .cell[data-i="${i}"]`;
  const tgt = (i) => `.sea-target .cell[data-i="${i}"]`;
  const hasCls = (sel, c) => page.$eval(sel, (e, c) => e.classList.contains(c), c);
  const load = async (st) => {
    await page.goto(BASE);
    await page.evaluate((st) => { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); localStorage.setItem('og.seabattle.v1', JSON.stringify(st)); }, st);
    await page.goto(GAME);
    await page.waitForSelector('#cover', { state: 'visible' });
    await reveal();
  };
  const use = async (w, at, dir) => {
    await page.click(`.arm[data-w="${w}"]`);
    if (dir) await page.click('#dir');
    await tapCell(at); await tapCell(at);
  };
  const pass = async () => { await page.click('#pass'); await reveal(); };
  const coverClean = async (what) => {
    const n = await page.evaluate(() => document.querySelectorAll('.cell, .grid, .dic, .defbtn').length);
    check(await page.isVisible('#cover') && n === 0, what + ': cover up, no square, defense or defense button in the page');
  };

  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // ---- New game screen: Defenses on by default in Special, counts per fleet ----
  await page.goto(GAME);
  await page.waitForSelector('#chooser');
  check(await page.isVisible('#defset') && await page.isChecked('#d-on') && (await page.textContent('#n-mines')) === '2' && (await page.textContent('#n-aa')) === '1',
    'Special: Defenses On, 2 sea mines and 1 AA turret by default (10 x 10)');
  await page.click('label:has(#f-small)');
  check((await page.textContent('#n-mines')) === '1' && (await page.textContent('#n-aa')) === '1', 'Small fleet: 1 sea mine, 1 AA turret');
  await page.click('label:has(#f-classic)');
  await page.click('.step[data-k="mines"][data-d="1"]');
  check((await page.textContent('#n-mines')) === '3' && await page.isDisabled('.step[data-k="mines"][data-d="1"]'), 'sea mines go up to 3, then the + is off');
  await page.click('.step[data-k="aa"][data-d="-1"]');
  check((await page.textContent('#n-aa')) === '0' && await page.isDisabled('.step[data-k="aa"][data-d="-1"]'), 'AA turrets go down to 0');
  await page.click('.step[data-k="aa"][data-d="1"]');
  await page.click('.step[data-k="mines"][data-d="-1"]');
  await page.click('label:has(#m-classic)');
  check(await page.isHidden('#defset'), 'Classic hides Defenses');
  await page.click('label:has(#m-special)');
  check(await page.isChecked('#d-on') && (await page.textContent('#n-mines')) === '2', 'and they come back as they were');
  await page.click('#start');
  await page.waitForSelector('.sea-own .cell');
  let s = await save();
  check(s.v === 4 && s.cfg.pool === 2 && s.cfg.defenses && s.cfg.mines === 2 && s.cfg.aa === 1, 'the game: save v4, weapon pool v2, Defenses 2 + 1');
  check(s.cfg.subWalk === 4, 'v1.20.0: a game started from New game caps Sub strike shots at 4 squares (cfg.subWalk 4)');
  check(await page.locator('#dtray .defbtn').count() === 3 && (await page.textContent('.rules-line')).includes('2 sea mines, 1 AA turret'),
    'setup: 3 defense buttons, and the rules line names them');
  check(await page.locator('#loadout .types .ty').count() >= 5, 'the loadout shows a type mark for each weapon');

  // ---- placing defenses ----
  await page.click('#random');
  s = await save();
  check(s.draft.length === 5 && s.ddraft.length === 3 && SB.validDefs(s.ddraft, s.draft, SB.config(s.cfg)) && !(await page.isDisabled('#ready')),
    'Random places the ships and the 3 defenses on water; Ready is on');
  const aa = s.ddraft.find((d) => d.t === 'aa');
  const gcount = await page.locator('.sea-own .cell.guard').count();
  const shipsInGuard = SB.guardCells(SB.config(s.cfg), aa.at).filter((i) => SB.shipAt(s.draft, i, 10)).length;
  check(gcount === SB.guardCells(SB.config(s.cfg), aa.at).length && await page.locator('.sea-own .cell .dic').count() === 3,
    `the AA turret at ${SB.name(aa.at, 10)} shows its guarded rows (${gcount} squares, ${shipsInGuard} under ships), all 3 marks drawn`);
  // Move the turret: pick it up, try a ship square (refused), then water.
  await page.click(`.sea-own .cell[data-i="${aa.at}"]`);
  check(await page.getAttribute(`.defbtn[data-k="aa0"]`, 'aria-pressed') === 'true', 'tapping a placed defense picks it up');
  const shipSq = SB.cells(s.draft[0], 10)[0];
  await page.click(`.sea-own .cell[data-i="${shipSq}"]`);
  s = await save();
  check(s.ddraft.find((d) => d.k === 'aa0').at === aa.at, 'a ship square picks up that ship instead; the turret stays');
  await page.click('.defbtn[data-k="aa0"]');
  const water = [...Array(100).keys()].find((i) => !SB.shipAt(s.draft, i, 10) && !s.ddraft.some((d) => d.at === i) && i >= 50);
  await page.click(`.sea-own .cell[data-i="${water}"]`);
  s = await save();
  check(s.ddraft.find((d) => d.k === 'aa0').at === water && (await msgText()).includes('guarding rows'), 'the turret moves to ' + SB.name(water, 10) + ': "guarding rows …"');
  await page.click('#clear');
  check(await page.locator('.sea-own .cell .dic').count() === 0 && await page.isDisabled('#ready'), 'Clear removes ships and defenses');
  await page.click('#random');
  s = await save();
  const d1 = s.ddraft.find((d) => d.t === 'mine'), dest = JSON.stringify(s.draft.find((x) => x.id === 'destroyer'));
  await page.click('.shipbtn[data-id="destroyer"]');
  await page.click(`.sea-own .cell[data-i="${d1.at}"]`);
  s = await save();
  check(JSON.stringify(s.draft.find((x) => x.id === 'destroyer')) === dest && await page.getAttribute(`.defbtn[data-k="${d1.k}"]`, 'aria-pressed') === 'true',
    'a ship never lands on a defense: tapping the mine with a ship picked picks up the mine');
  await page.click('#random');
  await page.click('#ready');
  await coverClean('after Player 1 is ready');
  await reveal();
  check(await page.locator('.sea-own .cell .dic').count() === 0 && await page.locator('.sea-own .cell.guard').count() === 0,
    'Player 2 setup: none of Player 1\'s defenses or guard rows are shown');
  await page.click('#random');
  await page.click('#ready');
  await coverClean('after Player 2 is ready');
  await reveal();
  s = await save();
  check(await page.locator('.sea-target .cell .dic').count() === 0 && await page.locator('.sea-target .cell.guard').count() === 0,
    'battle: the target sea shows no hidden defense');
  check(await page.locator('.own .cell .dic').count() === 3 && await page.locator('.own .cell.guard').count() >= 10, 'your fleet view shows your own defenses and guard rows');
  check(s.phase === 'battle' && s.defs[0].length === 3 && s.defs[1].length === 3, 'both players\' defenses are saved');

  // ---- each defense triggers once, with the right message ----
  // Player 2's sea: mines F2 (15), H10 (97), F6 (55); turret A4 (30, guards rows 4-5).
  await load(battle({ submarine: 'sub', battleship: 'dive' }, [M(15), M(97), M(55), T(30)]));
  await use('torpedo', 12);
  check((await msgText()).includes('Your Torpedo hit a sea mine at F2 and was stopped') && await hasCls(tgt(15), 'def-used') && await hasCls(tgt(15), 'def-mine'),
    'Torpedo along row 2: "Your Torpedo hit a sea mine at F2 and was stopped", the mine shown');
  s = await save();
  check(s.shots[0].join() === '10,11,12,13,14' && s.defs[1][0].end === 'stop', 'it fired at A2-E2 only; the mine is used up');
  await page.screenshot({ path: path.join(OUT, 'mine-trigger.png') });
  await pass();
  check((await msgText()).includes('It hit your sea mine at F2') && await hasCls(own(15), 'def-used'), 'Player 2 is told, and sees the used-up mine on their own sea');
  await tapCell(77); await tapCell(77); await pass();
  await use('air', 45);
  check((await msgText()).includes('Your Air strike was shot down by an AA turret at A4') && await hasCls(tgt(30), 'def-aa') &&
    (await save()).shots[0].length === 5, 'Air strike on row 5: "shot down by an AA turret at A4", nothing fired');
  await page.screenshot({ path: path.join(OUT, 'turret-shootdown.png') });
  await pass();
  check((await msgText()).includes('Your AA turret at A4 shot it down'), 'Player 2: "Your AA turret at A4 shot it down"');
  await tapCell(78); await tapCell(78); await pass();
  await use('dive', 41);
  check(/hit/i.test(await msgText()) && !(await msgText()).includes('shot down'), 'the turret is used up: a Dive bomb on row 5 gets through');
  await pass(); await tapCell(79); await tapCell(79); await pass();
  await use('sub', 98);
  check((await msgText()).includes('Your Sub strike hit a sea mine at H10 and was stopped') && (await msgText()).includes('Nothing was fired at'),
    'Sub strike with a mine in its 3 squares: stopped, nothing fired');
  await pass(); await tapCell(87); await tapCell(87); await pass();
  await tapCell(55); await tapCell(55);
  check((await msgText()).includes('Mine destroyed at F6') && await hasCls(tgt(55), 'def-gone'), 'a single shot on a mine: "Mine destroyed at F6", struck out');
  await pass();
  check((await msgText()).includes('Your sea mine at F6 was destroyed'), 'Player 2 is told the mine was destroyed');
  await page.click('#resign');
  await page.waitForSelector('#win');
  const sm = await stats();
  const ex = (sm && sm.sums) || {};
  check(ex.defenses === 1 && ex.defTrig === 3 && ex.defNull === 2 && ex.defShot === 1 && ex.sub === 1 && ex.dive === 1,
    'stats: 1 game with defenses, 3 set off, 2 attacks stopped, 1 destroyed, Sub strike and Dive bomb counted');
  await page.click('#show-both');
  check(await page.locator('#both .cell .dic').count() === 8, 'Reveal both boards shows every defense (4 + 4)');

  // ---- the new attacks through the UI: preview, confirm, result ----
  await load(battle({ carrier: 'bomber', submarine: 'sub' }, [M(9), M(19), T(99)]));
  await page.click('.arm[data-w="bomber"]');
  check(await page.locator('.arm[data-w="bomber"] .types .ty').count() === 1 && (await page.getAttribute('.arm[data-w="bomber"] .types', 'title')) === 'Air',
    'the Bomber button has the Air type mark');
  await tapCell(55);
  check(await page.locator('.sea-target .cell.pv-depth').count() === 6 && (await msgText()).includes('3 random squares'), 'Bomber preview: a dashed 2 x 3, "3 random squares"');
  await page.click('#dir');
  check(await page.locator('.sea-target .cell.pv-depth').count() === 6 && (await page.textContent('#dir')).includes('3 × 2'), 'the button turns it 3 x 2');
  await page.click('#dir');
  s = await save();
  const want = SB.bomberCells(SB.restore(s), 0, 55, 'across', s.shots[0]);
  await tapCell(55);
  s = await save();
  check(s.shots[0].slice().sort((a, b) => a - b).join() === want.join(), 'Bomber fires at the 3 squares the seed draws: ' + want.map((i) => SB.name(i, 10)).join(' '));
  await pass(); await tapCell(77); await tapCell(77); await pass();
  await page.click('.arm[data-w="sub"]');
  await tapCell(31);
  check(await page.locator('.sea-target .cell.pv').count() === 3 && await page.locator('.sea-target .cell.pv-col').count() > 10 &&
    (await msgText()).includes('runs up or down'), 'Sub strike preview: 3 squares and the columns its shots may run');
  await page.screenshot({ path: path.join(OUT, 'sub-preview.png') });
  s = await save();
  const dirs = SB.subDirs(SB.restore(s), 0, 31, s.shots[0]);
  await tapCell(31);
  s = await save();
  check(s.last.acts[0].dirs.join() === dirs.join() && s.last.acts[0].hits === 3, 'Sub strike from row 4: directions as the seed says (' + dirs.join(' ') + '), 3 hits');
  await page.screenshot({ path: path.join(OUT, 'sub-result.png') });

  // ---- v1.20.0: in a new game each Sub strike shot walks at most 4 squares ----
  // (the game above has no subWalk, like a save from before v1.20.0: its shots run to the edge.)
  await load(battle({ submarine: 'sub' }, [M(9), M(19), T(99)], { subWalk: 4 }));
  await page.click('.arm[data-w="sub"]');
  check((await msgText()).includes('at most 4 squares'), 'v1.20.0 Sub strike hint: "at most 4 squares"');
  await tapCell(55);
  const reach = await page.$$eval('.sea-target .cell.pv-col', (els) => els.map((e) => +e.dataset.i).sort((a, b) => a - b));
  const wantReach = [];
  for (let r = 2; r <= 8; r++) if (r !== 5) for (const c of [4, 5, 6]) wantReach.push(r * 10 + c);
  check(reach.join() === wantReach.sort((a, b) => a - b).join(), 'preview: the 3 columns only 3 squares above and below the spot (rows 3-9 of E-G, 18 squares)');
  check((await msgText()).includes('at most 4 squares'), 'preview line: "at most 4 squares"');
  await page.screenshot({ path: path.join(SHOTS, 'seabattle-sub-strike-preview-light-390.png') });
  await tapCell(55);
  s = await save();
  const act = s.last.acts[0];
  check(s.cfg.subWalk === 4 && act.cells.every((i) => Math.abs(Math.floor(i / 10) - 5) <= 3), 'each shot stopped within 4 squares of its start (' + act.cells.map((i) => SB.name(i, 10)).join(' ') + ')');

  await load(battle({ carrier: 'tbomber' }, [M(15), T(9)]));
  check((await page.getAttribute('.arm[data-w="tbomber"] .types', 'title')) === 'Air + Underwater', 'Torpedo bomber: Air + Underwater marks');
  await use('tbomber', 12);
  check((await msgText()).includes('shot down by an AA turret at J1') && (await save()).defs[1][0].end === null,
    'Torpedo bomber on row 2: the turret (rows 1-2) shoots it first; the mine stays hidden');
  await load(battle({ carrier: 'atomic' }, [M(15), T(90)]));
  await page.click('.arm[data-w="atomic"]');
  await tapCell(41);
  check(await page.locator('.sea-target .cell.pv').count() === 9, 'Atomic bomb preview: 9 squares');
  await tapCell(41);
  s = await save();
  check(s.shots[0].length === 9 && s.last.acts[0].hits === 3, 'Atomic bomb: every square fired at, 3 hits on the Cruiser');

  // ---- an old v1.12.0 save resumes with pool v1 and no defenses ----
  const old = SB.create({ mode: 'special', load: 'b', seed: 12 });
  SB.setFleet(old, 0, ROWS()); SB.setFleet(old, 1, ROWS());
  const v3 = JSON.parse(JSON.stringify(old)); v3.v = 3; delete v3.defs; ['pool', 'defenses', 'mines', 'aa'].forEach((k) => delete v3.cfg[k]);
  await load(v3);
  check(await page.locator('.arm').count() === 6 && await page.locator('.own .cell .dic').count() === 0 && (await save()).cfg.pool === 1,
    'a v1.12.0 save (format v3) resumes: its 5 weapons, no defenses, pool v1');

  // ---- offline ----
  await load(battle({ submarine: 'sub' }, [M(97), T(30)]));
  await context.setOffline(true);
  await page.goto(GAME);
  await page.waitForSelector('#cover', { state: 'visible' });
  await reveal();
  await use('sub', 51);
  check((await save()).last.acts[0].w === 'sub', 'offline: the game opens and a Sub strike works');
  await context.setOffline(false);

  // ---- screenshots ----
  const setupState = (() => { const st = SB.create({ mode: 'special', pool: 2, defenses: true, seed: 21 }); return st; })();
  const placed = { draft: SB.random(setupState.cfg, SB.rng(4)) };
  placed.ddraft = SB.randomDefs(setupState.cfg, placed.draft, SB.rng(5)).map((d, k) => ({ k: ['mine0', 'mine1', 'aa0'][k], t: d.t, at: d.at }));
  const plan = [
    ['defense-placement', { ...setupState, draft: placed.draft, ddraft: placed.ddraft.slice(0, 2) }, async () => {}],
    ['guard-band', { ...setupState, draft: placed.draft, ddraft: placed.ddraft }, async () => {}],
    ['mine-trigger', battle({}, [M(15), M(97), T(30)]), async () => { await use('torpedo', 12); }],
    ['turret-shootdown', battle({}, [M(15), M(97), T(30)]), async () => { await use('air', 45); }],
    ['sub-preview', battle({ submarine: 'sub' }, [M(9), M(19), T(99)]), async () => { await page.click('.arm[data-w="sub"]'); await tapCell(33); }],
    ['sub-result', battle({ submarine: 'sub' }, [M(9), M(19), T(99)]), async () => { await use('sub', 33); }],
    ['bomber-preview', battle({ carrier: 'bomber' }, [M(9), M(19), T(99)]), async () => { await page.click('.arm[data-w="bomber"]'); await tapCell(55); }],
    ['bomber-result', battle({ carrier: 'bomber' }, [M(9), M(19), T(99)]), async () => { await use('bomber', 55); }],
    ['defender-view', (() => { const st = battle({}, [M(15), M(97), T(30)]); SB.turn(st, [{ w: 'torpedo', at: 12 }]); return st; })(), async () => {}],
    ['types-howto', battle({}, [M(15), M(97), T(30)]), async () => {
      await page.click('#howto summary');
      await page.$eval('.types-t', (e) => e.previousElementSibling.previousElementSibling.scrollIntoView());
    }]
  ];
  for (const width of [390, 320]) {
    for (const scheme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 640 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const [name, state, act] of plan) {
        await page.goto(BASE);
        await page.evaluate((st) => { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); localStorage.setItem('og.seabattle.v1', JSON.stringify(st)); }, state);
        await page.goto(GAME);
        await page.waitForSelector('#cover', { state: 'visible' });
        await reveal();
        await act();
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SHOTS, `${name}-${scheme}-${width}.png`), fullPage: name !== 'types-howto' });
      }
      // 320-390 fit: no sideways scroll on setup and battle with defenses.
      const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      check(!over, `${width} px ${scheme}: no sideways scroll`);
    }
  }
  console.log('screenshots in ' + SHOTS);

  // forced colours: the marks stay visible
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
  await load(battle({}, [M(15), M(97), T(30)]));
  await use('torpedo', 12);
  const fc = await page.$eval(tgt(15) + ' .dic', (e) => getComputedStyle(e).color);
  check(!!fc && fc !== 'rgba(0, 0, 0, 0)', 'forced colours: the used-up mine mark is drawn (' + fc + ')');
  await page.screenshot({ path: path.join(SHOTS, 'mine-trigger-forced-390.png') });
  await page.emulateMedia({ forcedColors: 'none', colorScheme: 'light', reducedMotion: null });

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  server.kill();
  fs.rmSync(app.base, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
