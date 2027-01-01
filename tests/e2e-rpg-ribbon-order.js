// Browser test for Pip Ember & Ribbon party order (RPG-RULES 8; games/rpg/ui/order.js, engine/party.js rules.lineup).
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-ribbon-order.js [outDir]
// A chapter 6 save (Soren, Lila, Dob, Bram) with no order yet (an old save), at 390 x 844 and 320 x 568: the Order icon
// button in the map bar (title bar not crushed, tools bar on screen); the Party order screen lists today's order;
// Bram up to 1 with the arrows, then tap Soren and Lila to swap; saved at once; Back; a fight starts in that order
// (stage and strip); an in-fight swap lasts that fight only; reload keeps the order; Order in the town and dungeon
// bars; chapter 5 (Lila + Dob) keeps their places and chapter 7 brings all four back in the saved order. No text
// under 12 px, no sideways scroll, 0 outside requests, no page or console errors. Dev-only, not shipped.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/ribbon/index.js').data;

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-ribbon-order');
const PORT = freePortSync(), BASE = `http://127.0.0.1:${PORT}/`, GAME = BASE + 'games/pipribbon/', KEY = 'og.pipribbon.v1';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function ch6State() {
  const st = RPG.newGame(D, 'order6');
  st.ch = 6; st.map = { id: 'ch6', at: D.maps.ch6.start, from: null, seen: {}, won: {} };
  st.map.seen[st.map.at] = true;
  RPG.chapterParty(D, st, D.maps.ch6);
  st.flags.tipKnots = true; st.screen = 'route';
  RPG.rest(D, st);
  return st;
}
const GROUP = Object.keys(D.groups).find((g) => g.startsWith('c6_') && !D.groups[g].boss);
const WANT = ['bram', 'lila', 'soren', 'dob'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const rows = (p) => p.$$eval('[data-po]', (xs) => xs.map((x) => x.getAttribute('data-po')));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const fightLine = (p) => p.evaluate(() => ({
    stage: [...document.querySelectorAll('.fg-heroes [data-hero]')].map((x) => x.getAttribute('data-hero')),
    strip: [...document.querySelectorAll('.fg-slot[data-slot]')].map((x) => x.getAttribute('data-slot'))
  }));
  // the screen's title box and the Gear / Book / Order bar
  const bars = (p) => p.evaluate(() => {
    const vis = [...document.querySelectorAll('.scr:not([hidden])')][0], t = vis.querySelector('.rp-title'), o = vis.querySelector('[id$="-order"]');
    const lh = parseFloat(getComputedStyle(t).lineHeight) || 20, tr = t.getBoundingClientRect(), orr = o && o.getBoundingClientRect();
    o && (o.style.display = 'none'); const t2 = t.getBoundingClientRect(); o && (o.style.display = '');   // the title without the Order button
    return { titleLines: Math.round(tr.height / lh), titleW: Math.round(tr.width), same: Math.abs(t2.width - tr.width) < 1 && Math.abs(t2.height - tr.height) < 1, order: !!o, icon: !!(o && o.querySelector('svg')), label: o && o.getAttribute('aria-label'),
      orderIn: !!orr && orr.left >= 0 && orr.right <= innerWidth && orr.bottom <= innerHeight && orr.width >= 40 && orr.height >= 34 };
  });
  const save = RPG.saveText(ch6State());
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const tag = w + 'x' + h;
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await skipCuts(context);
      context.on('request', (r) => requested.add(r.url()));
      await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem('e2e-set')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-set', '1'); } }, [KEY, save]);
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.goto(GAME); await page.waitForSelector('#t-cont'); await page.click('#t-cont');
      check(await scr(page) === 'route' && (await S(page)).lineup === undefined, tag + ': an old save (no order) loads on the map');
      let B = await bars(page);
      check(B.order && B.icon && /Party order/.test(B.label) && B.orderIn, tag + ': the Order icon button beside Gear and Book, on screen');
      check(B.titleLines <= 2 && B.same, tag + ': the map title keeps its room: the same box with or without Order (' + B.titleLines + ' lines, ' + B.titleW + ' px)');
      check(await noSide(page), tag + ': map, no sideways scroll');
      await page.screenshot({ path: path.join(OUT, 'route-' + tag + '.png') });
      await page.click('#mp-order');
      check(await scr(page) === 'order' && JSON.stringify(await rows(page)) === JSON.stringify(['soren', 'lila', 'dob', 'bram']), tag + ': Party order lists today\'s order');
      for (let i = 0; i < 3; i++) await page.click('[data-mv="bram,-1"]');
      await page.click('[data-pick="soren"]'); await page.click('[data-pick="lila"]');
      check(JSON.stringify(await rows(page)) === JSON.stringify(WANT), tag + ': Bram up to 1, then Soren and Lila swapped: ' + (await rows(page)).join(','));
      const sv = await saved(page);
      check(JSON.stringify(sv.party) === JSON.stringify(WANT) && JSON.stringify(sv.lineup) === JSON.stringify(WANT), tag + ': saved at once');
      check(await noSide(page) && await small(page) === 0, tag + ': order screen fits, no text under 12 px');
      await page.screenshot({ path: path.join(OUT, 'order-' + tag + '.png'), fullPage: true });
      await page.click('#po-back');
      check(await scr(page) === 'route', tag + ': Back to the map');
      // a fight starts in the saved order; an in-fight swap lasts that fight only
      await page.evaluate((g) => { RPGUI.fight(g, { kind: 'place', place: RPGUI.S.map.at }, 'pass'); }, GROUP);
      await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
      let L = await fightLine(page);
      check(JSON.stringify(L.stage) === JSON.stringify(WANT) && JSON.stringify(L.strip) === JSON.stringify(WANT), tag + ': the fight starts Bram, Lila, Soren, Dob (stage ' + L.stage.join(',') + '; strip ' + L.strip.join(',') + ')');
      check(!(await page.$('[data-scr="fight"] [id$="-order"]')), tag + ': no Order button in a fight');
      await page.click('[data-swap="bram,lila"]');
      L = await fightLine(page);
      check(L.strip[0] === 'lila' && JSON.stringify((await S(page)).party) === JSON.stringify(WANT), tag + ': an in-fight swap moves the strip only; the saved order stays');
      await page.evaluate(() => { RPGUI.S.fight = null; RPGUI.save(); RPGUI.show('route'); });
      // reload keeps it
      await page.reload(); await page.waitForSelector('#t-cont'); await page.click('#t-cont');
      check(JSON.stringify((await S(page)).party) === JSON.stringify(WANT), tag + ': reload keeps the order');
      // town and dungeon bars
      const town = await page.evaluate(() => { const S = RPGUI.S, M = RPGUI.D.maps[S.map.id], k = Object.keys(M.places).find((q) => M.places[q].kind === 'town'); RPG.townEnter(RPGUI.D, S, M.places[k].town); RPGUI.save(); RPGUI.show('dungeon'); return k; });
      B = await bars(page);
      check(!!town && B.order && B.icon && B.orderIn && B.titleLines <= 2 && B.same, tag + ': Order in the town bar, title box unchanged (title ' + B.titleLines + ' lines, ' + B.titleW + ' px)');
      await page.click('#dg-order');
      check(await scr(page) === 'order', tag + ': town: Order opens the screen');
      await page.click('#po-back');
      check(await scr(page) === 'dungeon', tag + ': town: Back to the town');
      await page.screenshot({ path: path.join(OUT, 'town-' + tag + '.png') });
      await page.evaluate(() => { const S = RPGUI.S, D = RPGUI.D, M = D.maps[S.map.id]; S.dg = null; RPG.dgEnter(D, S, M.places[M.boss].dungeon); RPGUI.save(); RPGUI.show('dungeon'); });
      B = await bars(page);
      check(B.order && B.icon && B.orderIn && B.titleLines <= 2 && B.same, tag + ': Order in the dungeon bar, title box unchanged (title ' + B.titleLines + ' lines, ' + B.titleW + ' px)');
      check(await noSide(page) && await small(page) === 0, tag + ': dungeon, no sideways scroll, no text under 12 px');
      await page.screenshot({ path: path.join(OUT, 'dungeon-' + tag + '.png') });
      // heroes who leave get their place back
      const back = await page.evaluate(() => {
        const S = RPGUI.S, D = RPGUI.D; S.dg = null;
        RPG.chapterParty(D, S, D.maps.ch5); const five = S.party.slice();
        RPG.chapterParty(D, S, D.maps.ch7); return { five, seven: S.party.slice() };
      });
      check(back.five.join() === 'lila,dob' && back.seven.join() === WANT.join(), tag + ': chapter 5 (' + back.five.join(',') + ') then chapter 7: all four in the saved order (' + back.seven.join(',') + ')');
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { failures++; console.log('FAIL exception', e && e.stack || e); }
  finally { await browser.close(); if (server) server.kill(); }
  console.log('e2e-rpg-ribbon-order: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
