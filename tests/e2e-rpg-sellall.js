// Browser test: Sell all in the RPG shops (games/rpg/ui/town.js Sell tab, engine/gear.js sellAll / sellJunk). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-sellall.js [outDir]
// Pip Star Crew and Pip Ember & Ribbon, at 390 x 844 and 320 x 568: the Sell tab shows 'Sell all junk +N g' with the
// total, a stack of 2+ has 'Sell all +N g', tapping sells it all and says 'Sold n items, +N g.', key and job-need
// items stay, the junk button is gone once no junk is left. No sideways scroll at 320. Also with Effects off
// (html.fx-off) and High contrast (html[data-contrast=more] + forced colours). rules.enableJunkSellAll: missing = on,
// false = no Sell all buttons. 0 outside requests, 0 page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-sellall');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

// junk: two junk stacks; keep: a key item and (Ribbon) a job-need item; stack: a 2+ battle item with Sell all
const GAMES = [
  { name: 'Star Crew', dir: 'pipstarcrew', D: require('../games/rpg/scenario/star/index.js').data, shop: 'trader1',
    items: { scrap: 10, wingdust: 3, goggles: 1, mendgel: 4 }, junk: ['scrap', 'wingdust'], keep: ['goggles'], stack: 'mendgel' },
  { name: 'Ribbon', dir: 'pipribbon', D: require('../games/rpg/scenario/ribbon/index.js').data, shop: 'c1_trader',
    items: { c1_crest: 10, c2_crabshell: 2, c1_bell: 1, c3_lampoil: 4, salve: 3 }, junk: ['c1_crest', 'c2_crabshell'], keep: ['c1_bell', 'c3_lampoil'], stack: 'salve' }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function open(G, w, h, mode) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block',
      forcedColors: mode === 'hc' ? 'active' : 'none' });
    await skipCuts(context);
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) outside.add(u); });
    if (mode === 'fxoff') await context.addInitScript(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'games/' + G.dir + '/', { waitUntil: 'load' });
    if (mode === 'hc') await p.evaluate(() => document.documentElement.setAttribute('data-contrast', 'more'));
    await p.click('#t-new');
    for (let k = 0; k < 4 && await p.evaluate(() => document.body.getAttribute('data-rp')) === 'story'; k++) await p.click('#st-skip').catch(() => null);
    await p.evaluate(([items, shop]) => {
      RPGUI.S.items = Object.assign({}, items); RPGUI.S.gold = 0;
      RPGUI.show('place', { kind: 'shop', shop: shop, name: 'Shop', back: 'route' });
    }, [G.items, G.shop]);
    await p.click('[data-tab="sell"]');
    return { context, p };
  }
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(RPGUI.S)));
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const onScreen = (p, sel) => p.$eval(sel, (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 1; });

  try {
    for (const G of GAMES) {
      const D = G.D, junkGold = G.junk.reduce((t, id) => t + G.items[id] * RPG.sellPrice(D, id), 0), junkN = G.junk.reduce((t, id) => t + G.items[id], 0);
      for (const [w, h, mode] of [[390, 844, ''], [320, 568, ''], [390, 844, 'fxoff'], [320, 568, 'hc']]) {
        const tag = G.name + ' ' + w + (mode ? ' ' + mode : '');
        const { context, p } = await open(G, w, h, mode);
        const jb = await p.$('#sh-junk');
        check(!!jb && (await jb.textContent()).includes('Sell all junk +' + junkGold + ' g') && (await jb.textContent()).includes(junkN + ' items'), tag + ': Sell all junk +' + junkGold + ' g (' + junkN + ' items)');
        const st = G.stack, stp = G.items[st] * RPG.sellPrice(D, st);
        check(((await p.textContent('[data-sellall="' + st + '"]').catch(() => '')) || '').trim() === 'Sell all +' + stp + ' g', tag + ': ' + st + ' x' + G.items[st] + ' has Sell all +' + stp + ' g');
        check(!(await p.$('[data-sellall="' + G.keep[G.keep.length - 1] + '"]')), tag + ': no Sell all on ' + G.keep[G.keep.length - 1]);
        if (G.name === 'Ribbon') check(((await p.textContent('.rp-line:has([data-sellitem="c3_lampoil"]) small')) || '').startsWith('A job needs these.'), tag + ': Lamp Oil says a job needs it');
        check(await noSide(p) && await onScreen(p, '#sh-junk') && await onScreen(p, '[data-sellall="' + st + '"]'), tag + ': buttons fit, no sideways scroll');
        if (mode === 'fxoff') check(await p.evaluate(() => document.documentElement.classList.contains('fx-off')), tag + ': html.fx-off');
        if (mode === 'hc') check(await p.$eval('#sh-junk', (b) => { const s = getComputedStyle(b); return s.color !== s.backgroundColor && s.visibility === 'visible'; }), tag + ': High contrast: button readable');
        if (!mode) await p.screenshot({ path: path.join(OUT, G.dir + '-sell-' + w + '.png'), fullPage: true });
        await p.click('#sh-junk');
        let s = await S(p);
        check(s.gold === junkGold && G.junk.every((id) => !s.items[id]) && G.keep.every((id) => s.items[id] === G.items[id]), tag + ': junk sold, key / job items kept (gold ' + s.gold + ')');
        check(((await p.textContent('#sh-sold').catch(() => '')) || '').includes('Sold ' + junkN + ' items, +' + junkGold + ' g.'), tag + ': Sold ' + junkN + ' items, +' + junkGold + ' g.');
        check(!(await p.$('#sh-junk')), tag + ': no junk left: the button is gone');
        if (!mode) await p.screenshot({ path: path.join(OUT, G.dir + '-sold-' + w + '.png'), fullPage: true });
        await p.click('[data-sellall="' + st + '"]');
        s = await S(p);
        check(s.gold === junkGold + stp && !s.items[st], tag + ': Sell all ' + st + ' +' + stp + ' g');
        check(((await p.textContent('#sh-sold').catch(() => '')) || '').includes('Sold ' + G.items[st] + ' items, +' + stp + ' g.'), tag + ': the Sold line moves on');
        const saved = await p.evaluate(() => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join(''));
        check(saved.includes('"gold":' + (junkGold + stp)), tag + ': saved');
        await context.close();
      }
      // rules.enableJunkSellAll: missing (above) = on; false = no Sell all buttons, the single sell stays
      check(G.D.rules.enableJunkSellAll === undefined, G.name + ': sets no enableJunkSellAll (default on)');
      const { context, p } = await open(G, 390, 844, '');
      await p.evaluate(() => { RPGUI.D.rules.enableJunkSellAll = false; });
      await p.click('[data-tab="buy"]'); await p.click('[data-tab="sell"]');
      check(!(await p.$('#sh-junk')) && !(await p.$('[data-sellall]')) && !!(await p.$('[data-sellitem="' + G.stack + '"]')), G.name + ' enableJunkSellAll false: no Sell all buttons, single sell stays');
      await context.close();
    }
  } catch (e) { failures++; console.log('FAIL ' + (e && e.stack || e)); }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(' ') : ''));
  check(errors.length === 0, '0 page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  if (server) server.kill();
  console.log(passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();
