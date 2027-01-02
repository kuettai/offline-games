// Browser test: the app-wide Effects switch (js/fx.js, og.fx.v1 { on: false }) calms RPG fights. Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-fxoff.js
// Pip Ember & Ribbon, Pip Star Crew, Pip Knights24, at 390 x 844, motion allowed (no reduced motion):
// Effects off -> html.fx-off on load, a fight round runs no animation (0 running Web/CSS animations; Knights24:
// only still damage numbers on its fx canvas), the damage numbers still show. Effects on -> no html.fx-off, the
// round's fx play. Turning Effects off in another tab (the Configuration page) calms the open game at once.
// 0 outside requests, 0 page/console errors.
const path = require('path');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');

const ROOT = path.join(__dirname, '..');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const FXKEY = 'og.fx.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// In the page: sample running animations every 20 ms and count damage-number pops (Ribbon / Star Crew).
const WATCH = () => {
  window.__run = 0; window.__pops = 0; window.__rfx = 0;
  const st = document.getElementById('fg-stage');
  const mo = new MutationObserver((list) => list.forEach((m) => {
    if (m.type === 'attributes' && (st.getAttribute('data-rfx') || st.getAttribute('data-cfx'))) window.__rfx++;
    m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('fx-pop') && n.textContent) window.__pops++; });
  }));
  mo.observe(st, { attributes: true, attributeFilter: ['data-rfx', 'data-cfx'], childList: true, subtree: true });
  window.__iv = setInterval(() => {
    const n = document.getAnimations().filter((a) => a.playState === 'running').length;
    window.__run = Math.max(window.__run, n);
  }, 20);
  window.__stop = () => { clearInterval(window.__iv); mo.disconnect(); };
};

(async () => {
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function open(url, fxOn) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'no-preference', serviceWorkers: 'block' });
    await skipCuts(context);
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) outside.add(u); });
    await context.addInitScript(([k, on]) => { if (!sessionStorage.getItem('__fxset')) { sessionStorage.setItem('__fxset', '1'); localStorage.setItem(k, JSON.stringify({ on })); } }, [FXKEY, fxOn]);
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(url, { waitUntil: 'load' });
    return { context, p };
  }
  const fxOffClass = (p) => p.evaluate(() => document.documentElement.classList.contains('fx-off'));

  // Ribbon and Star Crew share games/rpg/ui: one real fight, one round through the real round player (RPGUI.fx.play).
  async function rpgRound(name, url, fightFn, evFn) {
    for (const on of [false, true]) {
      const tag = name + ' Effects ' + (on ? 'on' : 'off');
      const { context, p } = await open(url, on);
      check(await fxOffClass(p) === !on, tag + ': html.fx-off is ' + !on + ' on load');
      await p.click('#t-new');
      for (let k = 0; k < 4 && await p.evaluate(() => document.body.getAttribute('data-rp')) === 'story'; k++) await p.click('#st-skip').catch(() => null);
      await p.evaluate(fightFn);
      await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
      if (await p.evaluate(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') !== '1')) { await p.click('#fg-stage').catch(() => null); await sleep(400); }
      const tip = await p.$('#fg-learn'); if (tip) await p.click('[data-pc], [data-slot]').catch(() => null);
      await p.evaluate(WATCH);
      const t0 = Date.now();
      const ok = await p.evaluate(evFn).then(() => true, () => false);
      await sleep(150);
      const r = await p.evaluate(() => { window.__stop(); return { run: window.__run, pops: window.__pops, rfx: window.__rfx }; });
      const ms = Date.now() - t0;
      if (on) check(ok && r.run > 0 && r.pops >= 1, tag + ': the round plays fx (' + r.run + ' running animations, ' + r.rfx + ' drawings, ' + r.pops + ' numbers, ' + ms + ' ms)');
      else check(ok && r.run === 0 && r.pops >= 1, tag + ': no running animation, the damage numbers show (' + r.run + ' running, ' + r.pops + ' numbers, ' + ms + ' ms)');
      if (on) {   // Effects off from the Configuration page in another tab: this game calms at once
        const p2 = await context.newPage();
        await p2.goto(BASE + 'index.html', { waitUntil: 'load' });
        await p2.evaluate((k) => localStorage.setItem(k, JSON.stringify({ on: false })), FXKEY);
        await p.waitForFunction(() => document.documentElement.classList.contains('fx-off'), null, { timeout: 3000 }).catch(() => null);
        check(await fxOffClass(p) && await p.evaluate(() => RPGUI.calm()), tag + ': Effects off in another tab sets html.fx-off here, calm() is true');
        await p2.evaluate((k) => localStorage.setItem(k, JSON.stringify({ on: true })), FXKEY);
        await p.waitForFunction(() => !document.documentElement.classList.contains('fx-off'), null, { timeout: 3000 }).catch(() => null);
        check(!(await fxOffClass(p)), tag + ': Effects back on clears html.fx-off');
        await p2.close();
      }
      await context.close();
    }
  }

  try {
    const hitEv = (tech) => {
      const b = RPGUI.S.fight.b, f = b.foes.filter((x) => !x.down)[0], hero = RPGUI.S.party[0];
      const ev = [{ t: tech ? 'tech' : 'hit', hero, foe: f.uid, dmg: 4, tech: tech || null, hp: f.hp }, { t: 'hit', hero: RPGUI.S.party[1] || hero, foe: f.uid, dmg: 3, tech: null, hp: f.hp }];
      ev.round = 1;
      return RPGUI.fx.play(ev, b);
    };
    await rpgRound('Ribbon', BASE + 'games/pipribbon/', () => {
      const S = RPGUI.S, D = RPGUI.D, P = ['soren', 'lila', 'dob', 'bram'];
      P.forEach((x) => { if (S.party.indexOf(x) < 0) RPG.join(D, S, x, false); });
      S.party = P.slice(); S.party.forEach((x) => { S.heroes[x].lv = 25; S.heroes[x].away = false; }); RPG.rest(D, S);
      RPGUI.fight('c3_g_bandit3', { kind: 'place', place: 'p2' }, 'pass');
    }, new Function('return (' + hitEv.toString() + ')("cleave")'));
    await rpgRound('Star Crew', BASE + 'games/pipstarcrew/', () => {
      const S = RPGUI.S; S.pending = null; RPG.rest(RPGUI.D, S);
      RPGUI.fight('g_crab2nib', { kind: 'route', after: null }, 'pumps');
    }, new Function('return (' + hitEv.toString() + ')(null)'));

    // Knights24: its own fight screen (fight5) with a canvas fx layer; count what the fx layer takes in a real round.
    for (const on of [false, true]) {
      const tag = 'Knights24 Effects ' + (on ? 'on' : 'off');
      const { context, p } = await open(BASE + 'games/pipknights24/play.html', on);
      check(await fxOffClass(p) === !on, tag + ': html.fx-off is ' + !on + ' on load');
      check(await p.evaluate(() => K24UI.calm() && K24UI.army.calm()) === !on, tag + ': K24UI.calm() and army calm() are ' + !on);
      await p.evaluate(() => {
        window.__k = { num: 0, other: 0 };
        const mk = K24UI.fight5Fx.create;
        K24UI.fight5Fx.create = function (cv, o) {
          const api = mk(cv, o), push = api.push;
          api.push = function (type) { const f = push.apply(api, arguments); if (f) window.__k[type === 'num' ? 'num' : 'other']++; return f; };
          return api;
        };
        K24UI.st = K24UI.st || K24UI.fresh(K24UI.D());
        K24UI.go('fight5', { group: 'lowferry_g1', back: { screen: 'board', args: { board: 'b_lowferry' } } });
      });
      await sleep(500);
      await p.evaluate(() => { window.__run = 0; window.__iv = setInterval(() => { window.__run = Math.max(window.__run, document.getAnimations().filter((a) => a.playState === 'running').length); }, 20); });
      const ok = await p.evaluate(() => { K24UI.fight5Test.auto(); return K24UI.fight5Test.go(); }).then(() => true, () => false);
      await sleep(150);
      const r = await p.evaluate(() => { clearInterval(window.__iv); return { run: window.__run, num: window.__k.num, other: window.__k.other }; });
      if (on) check(ok && r.other > 0 && r.num >= 1, tag + ': the round plays fx (' + r.other + ' flying fx, ' + r.num + ' numbers, ' + r.run + ' running animations)');
      else check(ok && r.other === 0 && r.run === 0 && r.num >= 1, tag + ': no flying fx, no running animation, the damage numbers show (' + r.other + ' fx, ' + r.run + ' running, ' + r.num + ' numbers)');
      await context.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, '0 page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { failures++; console.log('FAIL exception', e && e.stack || e); }
  finally { await browser.close(); if (server) server.kill(); }
  console.log('e2e-rpg-fxoff: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
