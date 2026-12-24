// Browser test for Pip Parade gear and loot (v1.163.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipparade-gear.js [outDir] [shotsDir]
// An old save loads with an empty bag; stage tags (Loot / +1 XP); a won stage through the page drops gear, Wear it opens the
// sheet, Wear puts it on; a repeat win: Played today, +1 XP; a double melts into dust; the 1-Epic cap in the sheet; compare;
// upgrade in the bag; the fight mark; a new local date resets the tags; the Library Gear tab; 390, 320 and 844 x 390, light
// and dark: no sideways scroll; 0 outside requests, 0 console errors.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipparade-gear');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const today = (() => { const d = new Date(), p = (n) => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
// A save from v1.162 (no gear field): stars, XP, party, skills, a Captain.
// a v1.175.0 save (wv: 2 made fresh, so its stars are real) from before the bag; v1.175.1 keeps its stars
const OLD = { v: 1, wv: 2, run: null, stars: Object.fromEntries([...Array(20).keys()].map((i) => [i, i < 10 ? 3 : 2])), charm: 'light', heroes: { pip: { xp: 160 }, peg: { xp: 150 }, brew: { xp: 120 }, tuff: { xp: 0 }, nip: { xp: 0 }, zap: { xp: 40 } },
  party: ['pip', 'peg', 'brew'], skills: { pip: 0, peg: 0, brew: 0 }, captain: 'pip' };

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = require('./e2e-port').freePortSync();
  const GAME = `http://127.0.0.1:${PORT}${SUB}games/pipparade/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function open(w, h, theme, save) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, colorScheme: theme });
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.add(u); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(w + ': ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ': ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((res) => setTimeout(res, 250)); }
    await page.evaluate(([s, t]) => { localStorage.clear(); if (s) localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); localStorage.setItem('og.theme.v1', t); }, [save || null, theme]);
    await page.reload(); await page.waitForTimeout(150);
    return { context, page };
  }
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const sv = (page) => page.evaluate(() => window.PQUI.save());
  // v1.175.0 worlds: Home opens on the world cards; the gear row and a world's stages sit in a world's view
  const openW = async (page, w) => { if (await page.isVisible('#wpick')) await page.click(`#worlds [data-w="${w || 0}"]`); };
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  // Wins the stage at once through the page's own end panel: the last wave, no foes left, one tick.
  async function win(page, st) {
    await page.evaluate((s) => { window.PQUI.manual(); window.PQUI.start(s, 'light', 11); const S = window.PQUI.get(); S.wave = window.PQ.STAGES[s].waves.length - 1; S.phase = 'fight'; S.foes = []; window.PQUI.advance(0.1); }, st);
    await page.waitForSelector('#ov:not([hidden])');
  }
  async function lose(page, st) {
    await page.evaluate((s) => { window.PQUI.manual(); window.PQUI.start(s, 'light', 11); const S = window.PQUI.get(); S.phase = 'fight'; S.heroes.forEach((h) => { h.hp = 0; h.down = 1; }); window.PQUI.advance(0.1); }, st);
    await page.waitForSelector('#ov:not([hidden])');
  }

  for (const [w, h] of [[390, 844], [320, 640]]) for (const theme of ['light', 'dark']) {
    const tag = `${w} ${theme}`;
    const { context, page } = await open(w, h, theme, OLD);
    // old save
    let s = await sv(page);
    check(s.gear && Object.keys(s.gear.own).length === 0 && s.gear.dust === 0 && s.gear.day === today, `${tag}: an old save gets an empty bag and today`);
    check(s.wv === 3 && s.stars[19] === 2 && s.stars[0] === 3 && !s.wopen && s.heroes.pip.xp >= 160 && s.lc === 2 && await page.evaluate((x) => window.PQ.levelOf(x) === 4, s.heroes.pip.xp) && s.captain === 'pip' && s.party.join() === 'pip,peg,brew', `${tag}: a fresh v1.175.0 save keeps its stars, XP, party and Captain`);
    check(await page.textContent('#bag-n') === '0/29', `${tag}: Bag 0/29`);
    await openW(page, 0);
    check(await page.locator('#gears .gs').count() === 6 && await page.locator('#gears .gt.empty').count() === 6, `${tag}: gear row: 3 heroes x 2 empty slots`);
    check(await page.locator('#stages .slt').count() === 5 && await page.locator('#scard .sloot .today.ready').count() === 1, `${tag}: every open stage: Loot`);
    check(!(await overflow(page)), `${tag}: Home: no sideways scroll`);
    await shot(page, `gear-home-${w}-${theme}`);
    // a first win today drops gear
    await page.evaluate(() => { window.__r = Math.random; Math.random = () => 0.3; }); // 0.3: a Common from the fresh table
    await win(page, 2);
    check(await page.isVisible('#ov-panel .loot .ribbon') && /first win today/i.test(await page.textContent('#ov-panel .loot .ribbon')), `${tag}: the win panel shows a First win today loot card`);
    s = await sv(page);
    const got = Object.keys(s.gear.own);
    check(got.length === 1 && s.gear.won.indexOf(2) >= 0, `${tag}: one item in the bag, Bathroom won today (${got})`);
    check(await page.isVisible('#ov-wear'), `${tag}: Wear it on a new item`);
    await shot(page, `gear-win-${w}-${theme}`);
    await page.click('#ov-wear');
    check(await page.isVisible('#gsheet') && await page.getAttribute(`#gsheet [data-gi="${got[0]}"]`, 'aria-pressed') === 'true', `${tag}: Wear it opens the sheet with the item picked`);
    check(!(await overflow(page)), `${tag}: the sheet: no sideways scroll`);
    await shot(page, `gear-sheet-${w}-${theme}`);
    await page.click('#gsheet [data-gwear]');
    s = await sv(page);
    check(Object.values(s.gear.on).some((x) => x && x.indexOf(got[0]) >= 0), `${tag}: Wear puts it on (saved)`);
    await page.keyboard.press('Escape');
    check(!(await page.isVisible('#gsheet')), `${tag}: Escape closes the sheet`);
    check(await page.locator('#gears .gt:not(.empty)').count() === 1, `${tag}: the gear row shows the worn item`);
    check(/plus 1 XP/.test(await page.getAttribute('#stages [data-st="2"]', 'aria-label')) && await page.locator('#stages .slt').count() === 1, `${tag}: 1.3: +1 XP today; the world's stages 1-4 share the drop, only the boss has Loot left`);
    // a repeat win: Played today, +1 XP, no loot (the 10% roll misses at 0.3)
    const xp0 = (await sv(page)).heroes.pip.xp;
    await win(page, 2);
    check(/Played today/.test(await page.textContent('#ov-panel .loot.small')), `${tag}: a repeat win shows Played today`);
    check((await sv(page)).heroes.pip.xp === xp0 + 1, `${tag}: a repeat win gives +1 XP`);
    check(!(await page.isVisible('#ov-wear')), `${tag}: no Wear it on a repeat`);
    await shot(page, `gear-repeat-${w}-${theme}`);
    await page.click('#ov-home');
    // a first loss: full XP; a 2nd loss: Played today +1
    const xp1 = (await sv(page)).heroes.pip.xp;
    await lose(page, 3); const xp2 = (await sv(page)).heroes.pip.xp; await page.click('#ov-home');
    await lose(page, 3); const xp3 = (await sv(page)).heroes.pip.xp;
    check(xp2 - xp1 > 1 && xp3 - xp2 === 1 && /Played today/.test(await page.textContent('#ov-panel .loot.small')), `${tag}: first loss full XP (${xp2 - xp1}), 2nd loss +1`);
    await page.click('#ov-home');
    // a double melts into dust: own every item, then win the Stairs
    await page.evaluate(() => { const s = window.PQUI.save(); window.PQGear.IDS.forEach((id) => { if (s.gear.own[id] == null) s.gear.own[id] = 0; }); localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); });
    await page.reload(); await page.waitForTimeout(100);
    await page.evaluate(() => { Math.random = () => 0.3; });
    const d0 = (await sv(page)).gear.dust;
    await win(page, 4);
    check(/melts into/.test(await page.textContent('#ov-panel .loot')) && (await sv(page)).gear.dust > d0, `${tag}: a double melts into dust`);
    await page.click('#ov-home');
    // the 1-Epic cap: Peg wears the Rubber Band; Brew can't wear the Tea Strainer
    await page.evaluate(() => { const s = window.PQUI.save(); s.gear.on = { peg: ['band', null] }; s.gear.dust = 20; localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); });
    await page.reload(); await page.waitForTimeout(100); await openW(page, 0);
    await page.click('[data-gslot="brew:0"]'); await page.click('#gsheet [data-gi="strainer"]');
    check(await page.isDisabled('#gsheet [data-gwear]') && /1 Epic/.test(await page.textContent('#gsheet .gsay')), `${tag}: a 2nd Epic can't be worn: 1 Epic per party`);
    // compare + upgrade
    await page.click('#gsheet [data-gi="ladle"]'); await page.click('#gsheet [data-gcmp]');
    const rows = await page.locator('#gsheet .cmp tr').count();
    check(rows >= 3 && /Sip/.test(await page.textContent('#gsheet .cmp')), `${tag}: compare shows HP, Sip and Auto hit rows (${rows})`);
    await shot(page, `gear-compare-${w}-${theme}`);
    await page.click('#gsheet [data-gwear]'); await page.click('#gsheet [data-gbag]'); await page.click('#gsheet [data-gi="ladle"]');
    await page.click('#gsheet [data-gup]');
    s = await sv(page);
    check(s.gear.own.ladle === 1 && s.gear.dust === 16, `${tag}: Make it +1 costs 4 dust`);
    check(!(await overflow(page)), `${tag}: the bag: no sideways scroll`);
    await shot(page, `gear-bag-${w}-${theme}`);
    await page.keyboard.press('Escape');
    // the fight mark: Brew's Ladle (Rare), Peg's Rubber Band (Epic: a glow)
    await page.evaluate(() => { window.PQUI.manual(); window.PQUI.start(0, 'light', 3); window.PQUI.advance(2); });
    check(await page.locator('#heroes .hc.c-brew .gmk').count() === 1 && await page.locator('#heroes .hc.c-pip .gmk').count() === 0, `${tag}: one rarity mark on a geared hero's card`);
    check(await page.locator('#units .u.h.ep').count() === 1, `${tag}: the Epic glows under its hero`);
    await shot(page, `gear-fight-${w}-${theme}`);
    await page.evaluate(() => { window.PQUI.pause(); });
    // a new local date: loot again
    // (the page saves itself on pagehide while a fight is open: edit the save after that)
    await page.evaluate(() => { window.addEventListener('pagehide', () => { const s = window.PQUI.save(); s.run = null; s.gear.day = '2000-01-01'; localStorage.setItem('og.pipparade.v1', JSON.stringify(s)); }); });
    await page.reload(); await page.waitForTimeout(100);
    await openW(page, 0);
    check(await page.locator('#stages .slt').count() === 5 && (await sv(page)).gear.won.length === 0, `${tag}: a new date: every world has loot again`);
    // Library Gear tab
    await page.click('#b-worlds'); // the Library button sits on the world cards
    await page.click('#b-lib'); await page.click('[data-tab="gear"]');
    check(await page.locator('#v-lib .gtl').count() === 29 && /29\/29/.test(await page.textContent('[data-tab="gear"]')), `${tag}: Library Gear: 29 found`);
    await page.click('#v-lib [data-card="mitt"]'); check(/Kitchen/.test(await page.textContent('#v-lib .lcard')) && /whole party/.test(await page.textContent('#v-lib .lcard')), `${tag}: the Oven Mitt card: drops most in the Kitchen, the whole party gets it`);
    await page.click('#v-lib [data-list]');
    await page.click('#v-lib [data-card="band"]');
    check(/Peg only/.test(await page.textContent('#v-lib .lcard')) && /Shot/.test(await page.textContent('#v-lib .lcard')), `${tag}: Library Gear card: who and which skill`);
    check(!(await overflow(page)), `${tag}: Library Gear: no sideways scroll`);
    await context.close();
  }
  // landscape 844 x 390
  for (const theme of ['light', 'dark']) {
    const tag = `844 ${theme}`;
    const { context, page } = await open(844, 390, theme, OLD);
    await page.evaluate(() => { Math.random = () => 0.3; });
    await win(page, 4);
    check(await page.isVisible('#ov-panel .loot') && /boss/.test(await page.textContent('#ov-panel .loot .ribbon')), `${tag}: a boss stage's first win (1.5): a boss drop`);
    const s = await sv(page), id = Object.keys(s.gear.own)[0];
    check(id && window_r(s, id), `${tag}: the boss drops a Rare at this roll (${id})`);
    await shot(page, `gear-win-844-${theme}`);
    await page.click('#ov-wear');
    check(await page.isVisible('#gsheet') && !(await overflow(page)), `${tag}: the sheet fits`);
    const bx = await page.evaluate(() => { const r = document.getElementById('gsheet').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; });
    check(bx[0] >= 0 && bx[1] <= bx[2] + 1, `${tag}: the sheet is on screen (${bx})`);
    await shot(page, `gear-sheet-844-${theme}`);
    await context.close();
  }
  function window_r(s, id) { return ['r', 'e'].indexOf(require(path.join(ROOT, 'games', 'pipparade', 'gear.js')).ITEMS[id].r) >= 0; }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, '0 console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); server.kill();
  console.log(`e2e-pipparade-gear: ${passes} pass, ${failures} fail, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
