// Browser test for Pip Ember & Ribbon (games/pipribbon/): every boss fight (each dungeon boss room's group and every
// boss group in the data) at 320x568, 320x640 and 390x844, with 2 and 4 heroes: each foe's HP box and Knot plate sit
// fully inside the fight stage (the stage clips what hangs out), and the move buttons are on screen without
// scrolling while a hero picks. Also: the first fight with the tip up keeps the move buttons on screen.
// 0 outside requests, no page or console errors. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-ribbon-plates.js
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const D = require('../games/rpg/scenario/ribbon/index.js').data;

const PORT = freePortSync(), BASE = `http://127.0.0.1:${PORT}/`, GAME = BASE + 'games/pipribbon/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const BOSSES = Object.keys(D.groups).filter((g) => D.groups[g].boss);

(async () => {
  const server = await startServer(require('path').join(__dirname, '..'), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  try {
    for (const [w, h] of [[320, 568], [320, 640], [390, 844]]) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await skipCuts(context);
      context.on('request', (r) => requested.add(r.url()));
      const p = await context.newPage();
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await p.goto(GAME); await p.click('#t-new');
      for (let k = 0; k < 4 && await p.evaluate(() => document.body.getAttribute('data-rp')) === 'story'; k++) await p.click('#st-skip');
      const tag = w + 'x' + h;
      const measure = () => p.evaluate(() => {
        const st = document.getElementById('fg-stage').getBoundingClientRect(), out = [];
        document.querySelectorAll('#fg-stage .fg-foe:not(.down)').forEach((f) => ['.fg-hp', '.fg-kp'].forEach((s) => {
          const e = f.querySelector(s); if (!e) return;
          const r = e.getBoundingClientRect();
          if (r.top < st.top - 0.5 || r.bottom > st.bottom + 0.5 || r.left < st.left - 0.5 || r.right > st.right + 0.5) out.push(f.getAttribute('data-foe') + s + ' ' + Math.round(r.top - st.top) + '..' + Math.round(r.bottom - st.top) + ' of ' + Math.round(st.height));
        }));
        return { out, plates: document.querySelectorAll('#fg-stage .fg-kp').length, acts: document.querySelector('.fg-acts').getBoundingClientRect().bottom };
      });
      // the first fight ever: the tip is up, the move buttons are still on screen
      await p.evaluate(() => { RPGUI.fight('c1_g_husk2', { kind: 'place', place: 'p2' }, 'pass'); });
      await p.waitForSelector('[data-scr="fight"][data-ready="1"]');
      let m = await measure();
      check(!!(await p.$('#fg-learn')) && m.acts <= h, tag + ': first fight, tip up (over the stage): moves on screen (bottom ' + Math.round(m.acts) + ')');
      // tall phone: the tip sits inside the stage (over the heroes' backs); short phone (under 700 px): over the cards
      // and strip, so it covers no foe art (F1). Either way it ends above the move buttons.
      const tipIn = await p.evaluate((short) => {
        const t = document.getElementById('fg-learn').getBoundingClientRect(), st = document.getElementById('fg-stage').getBoundingClientRect(), a = document.querySelector('.fg-acts').getBoundingClientRect();
        const cover = [...document.querySelectorAll('#fg-stage .fg-foe > svg')].filter((e) => { const f = e.getBoundingClientRect(); return Math.min(f.bottom, t.bottom) - Math.max(f.top, t.top) > 1 && Math.min(f.right, t.right) - Math.max(f.left, t.left) > 1; }).length;
        if (t.bottom > a.top + 0.5) return 'over the moves';
        if (short) return cover ? 'covers ' + cover + ' foe' : 'in';
        return t.top >= st.top && t.bottom <= st.bottom + 0.5 ? 'in' : Math.round(t.top - st.top) + '..' + Math.round(t.bottom - st.top) + ' of ' + Math.round(st.height);
      }, h <= 700);
      check(tipIn === 'in', tag + ': the tip fits (' + (h <= 700 ? 'off the foe art' : 'inside the stage') + '): ' + tipIn);
      if (process.env.E2E_SHOTS) await p.screenshot({ path: process.env.E2E_SHOTS + '/' + tag + '-tip.png' });
      await p.click('[data-slot="soren"]');
      check(!(await p.$('#fg-learn')), tag + ': the first tap puts the tip away');
      for (const n of [2, 4]) for (const g of BOSSES) {
        await p.evaluate(([g, n]) => {
          const S = RPGUI.S, D = RPGUI.D, P = ['soren', 'lila', 'dob', 'bram'].slice(0, n);
          P.forEach((x) => { if (S.party.indexOf(x) < 0) RPG.join(D, S, x, false); });
          S.party = S.party.filter((x) => P.indexOf(x) >= 0);
          S.party.forEach((x) => { S.heroes[x].lv = 20; S.heroes[x].away = false; }); RPG.rest(D, S);
          RPGUI.fight(g, { kind: 'place', place: 'p2' }, 'pass');
        }, [g, n]);
        await p.waitForSelector('[data-scr="fight"][data-ready="1"]');
        await p.click('[data-slot="soren"]'); await p.evaluate(() => scrollTo(0, 0));
        m = await measure();
        check(m.plates > 0 && m.out.length === 0, tag + ' ' + n + ' heroes ' + g + ': every HP box and Knot plate inside the stage' + (m.out.length ? ': ' + m.out.join(', ') : ''));
        check(m.acts <= h, tag + ' ' + n + ' heroes ' + g + ': moves on screen (bottom ' + Math.round(m.acts) + ')');
        if ((m.out.length || process.env.E2E_ALL) && process.env.E2E_SHOTS) await p.screenshot({ path: process.env.E2E_SHOTS + '/' + tag + '-' + n + '-' + g + '.png' });
      }
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { failures++; console.log('FAIL exception', e && e.stack || e); }
  finally { await browser.close(); if (server) server.kill(); }
  console.log('e2e-rpg-ribbon-plates: ' + passes + ' pass, ' + failures + ' fail (' + BOSSES.length + ' boss groups)');
  process.exit(failures ? 1 : 0);
})();
