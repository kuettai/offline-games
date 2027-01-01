// Browser test for Pip Ember & Ribbon move effects (games/pipribbon/fx/: kit.js, moves-0..5.js, play.js). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-ribbon-movefx.js [outDir] [shotsDir]
// At 390 x 844 and 320 x 568, in a real 3-foe fight with Soren, Lila, Dob and Bram (the Queen for her two moves):
// every ported move and state layer plays once through the real round player (RPGUI.fx.play), drawn on the stage
// (data-rfx = its id) and inked inside the stage; its hit still lands (the pop shows); a multi-hit move draws once
// and shows every pop; an all-foe move draws once for the row. A tap on the stage stops a drawing. Reduced motion and
// Effects off: one still, the round ends, the damage number still shows. The stage is on screen while a drawing plays.
// shotsDir: the stage at p = 0.8 (the ending) for five moves at both widths. 0 outside requests, 0 page/console errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-ribbon-movefx');
const SHOTS = process.argv[3] || '';
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipribbon/';
// id -> how the round player sees it: [hero, event kind, extra]
const MOVES = {
  hit_soren: ['soren', 'hit'], embercut: ['soren', 'tech'], emberedge: ['soren', 'hits', 2], breath: ['soren', 'heal'],
  cleave: ['soren', 'tech'], emberarc: ['soren', 'row'], cinderfall: ['soren', 'tech'], calmember: ['soren', 'tech'], shadeheart: ['soren', 'tech'],
  hit_lila: ['lila', 'hit'], gust: ['lila', 'tech'], flurry: ['lila', 'hits', 3], passbeat: ['lila', 'pass'], mendstep: ['lila', 'heal'],
  calmstep: ['lila', 'calm'], galespin: ['lila', 'row'], encore: ['lila', 'partyheal'], whirlwind: ['lila', 'tech'], stilldance: ['lila', 'hits', 4],
  hit_dob: ['dob', 'hit'], frostnote: ['dob', 'tech'], drumroll: ['dob', 'hits', 2], quickbeat: ['dob', 'buff'], icechorus: ['dob', 'row'],
  bigboom: ['dob', 'hits', 4], frostfinale: ['dob', 'tech'], warbeat: ['dob', 'hits', 5],
  hit_bram: ['bram', 'hit'], shieldbash: ['bram', 'hits', 1], holdfast: ['bram', 'buff'], cover: ['bram', 'buff'], oathstrike: ['bram', 'tech'],
  wallup: ['bram', 'partybuff'], lastwall: ['bram', 'partybuff'], kingsguard: ['bram', 'hits', 2],
  lullaby: ['queen', 'partyheal'], dawnlight: ['queen', 'row'], lamptoss: ['wes', 'cheer'],
  weakhit: ['soren', 'knot'], bind: ['bram', 'status', 'daze'], burn: ['', 'herostatus', 'burn'], soot: ['', 'herostatus', 'soot'], surge: ['soren', 'surge']
};
const ENDINGS = ['cleave', 'galespin', 'frostfinale', 'lastwall', 'dawnlight'];

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function open(w, h, motion) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
    await skipCuts(context);
    context.on('request', (r) => requested.add(r.url()));
    // a clock the test can hold: performance.now() = real time + a shift, or a held value
    await context.addInitScript(() => { const real = performance.now.bind(performance); window.__clk = { hold: null }; performance.now = () => window.__clk.hold != null ? window.__clk.hold : real(); });
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(GAME); await p.click('#t-new');
    for (let k = 0; k < 4 && await p.evaluate(() => document.body.getAttribute('data-rp')) === 'story'; k++) await p.click('#st-skip');
    return { context, p };
  }
  async function fight(p, queen) {
    await p.evaluate((queen) => {
      const S = RPGUI.S, D = RPGUI.D, P = ['soren', 'lila', 'dob', queen ? 'queen' : 'bram'];
      P.forEach((x) => { if (S.party.indexOf(x) < 0) RPG.join(D, S, x, false); });
      S.party = P.slice();
      S.party.forEach((x) => { S.heroes[x].lv = 25; S.heroes[x].away = false; }); RPG.rest(D, S);
      RPGUI.fight('c3_g_bandit3', { kind: 'place', place: 'p2' }, 'pass');
    }, queen);
    await p.waitForSelector('[data-scr="fight"][data-ready="1"]');
    const tip = await p.$('#fg-learn'); if (tip) await p.click('[data-slot="soren"]');
  }
  // play one move through the real round player; record what drew
  function start(p, id) {
    return p.evaluate(([id, M]) => {
      const b = RPGUI.S.fight.b, foes = b.foes.filter((f) => !f.down), f = foes[1] || foes[0], party = RPGUI.S.party;
      const [hero, kind, x] = M, ev = [], tech = /^hit_/.test(id) ? null : id, other = party.find((h) => h !== hero) || party[0];
      if (kind === 'hit') ev.push({ t: 'hit', hero, foe: f.uid, dmg: 3, tech: null, hp: f.hp });
      else if (kind === 'hits') for (let i = 0; i < x; i++) ev.push({ t: 'hit', hero, foe: f.uid, dmg: 2 + i, tech, hp: f.hp });
      else if (kind === 'tech') ev.push({ t: 'tech', hero, foe: f.uid, tech, dmg: 7, hp: f.hp });
      else if (kind === 'row') foes.forEach((o) => ev.push({ t: 'tech', hero, foe: o.uid, tech, dmg: 5, hp: o.hp }));
      else if (kind === 'heal') ev.push({ t: 'heal', hero, target: other, n: 4, tech, hp: RPGUI.S.heroes[other].hp });
      else if (kind === 'partyheal') party.forEach((h) => ev.push({ t: 'heal', hero, target: h, n: 4, tech, hp: RPGUI.S.heroes[h].hp }));
      else if (kind === 'buff') ev.push({ t: 'buff', hero, target: other, buff: 'x', tech, rounds: 1 });
      else if (kind === 'partybuff') party.forEach((h) => ev.push({ t: 'buff', hero, target: h, buff: 'x', tech, rounds: 1 }));
      else if (kind === 'calm') ev.push({ t: 'calm', hero, target: other, tech, ok: true });
      else if (kind === 'pass') { ev.push({ t: 'pass', hero, target: 'dob', n: 1, left: 2 }); ev.push({ t: 'hit', hero, foe: foes[0].uid, dmg: 2, tech, hp: foes[0].hp }); }
      else if (kind === 'cheer') ev.push({ t: 'cheer', hero: 'wes', foe: foes[0].uid, dmg: 9, hp: foes[0].hp });
      else if (kind === 'knot') { ev.push({ t: 'hit', hero, foe: f.uid, dmg: 3, tech: null, hp: f.hp }); ev.push({ t: 'knot', foe: f.uid, hero, n: 1, left: 2, el: 'sword' }); }
      else if (kind === 'status') ev.push({ t: 'status', foe: f.uid, status: x, from: hero });
      else if (kind === 'herostatus') ev.push({ t: 'status', hero: 'lila', status: x, from: f.uid });
      else if (kind === 'surge') ev.push({ t: 'surge', hero, n: 2, hp: RPGUI.S.heroes[hero].hp });
      ev.round = 1;
      const st = document.getElementById('fg-stage');
      window.__seen = []; window.__pops = 0; window.__done = false; window.__top = null; window.__ink = 0;
      const mo = new MutationObserver((list) => list.forEach((m) => {
        if (m.type === 'attributes' && m.target === st) {   // one entry each time a drawing starts
          const v = st.getAttribute('data-rfx');
          if (v && v !== m.oldValue) { window.__seen.push(v); if (window.__top == null) window.__top = Math.round(st.getBoundingClientRect().top); }
        }
        m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('fx-pop')) window.__pops++; });
      }));
      mo.observe(st, { attributes: true, attributeOldValue: true, attributeFilter: ['data-rfx'], childList: true, subtree: true });
      // ink drawn at the hit beat, read off the canvas
      const iv = setInterval(() => {
        const cv = st.querySelector('canvas.rfx-cv'); if (!cv || !st.getAttribute('data-rfx')) return;
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0;
        for (let i = 3; i < d.length; i += 16) if (d[i] > 200) n++;
        window.__ink = Math.max(window.__ink, n);
      }, 60);
      RPGUI.fx.play(ev, b).then(() => { window.__done = true; mo.disconnect(); clearInterval(iv); });
      return ev.length;
    }, [id, MOVES[id]]);
  }
  const done = (p) => p.waitForFunction(() => window.__done, null, { timeout: 8000 }).then(() => true, () => false);
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const tag = w + 'x' + h;
      const { context, p } = await open(w, h, true);
      const ids = await p.evaluate(() => Object.keys(window.RPGRibbonMoveFx.fx));
      check(ids.length === Object.keys(MOVES).length && ids.every((i) => MOVES[i]), tag + ': ' + ids.length + ' drawings loaded, one for each ported move');
      for (const queen of [false, true]) {
        await fight(p, queen);
        for (const id of Object.keys(MOVES).filter((i) => (MOVES[i][0] === 'queen') === queen)) {
          await p.evaluate(() => scrollTo(0, 0));
          const n = await start(p, id);
          const ok = await done(p);
          const r = await p.evaluate(() => ({ seen: window.__seen, pops: window.__pops, ink: window.__ink, top: window.__top }));
          const kind = MOVES[id][1], pops = kind === 'status' || kind === 'herostatus' || kind === 'surge' || kind === 'calm' || kind === 'buff' || kind === 'partybuff' ? 0 : n - (kind === 'pass' || kind === 'knot' ? 1 : 0);
          check(ok && r.seen.join(',') === (kind === 'knot' ? 'hit_soren,' + id : id),
            tag + ' ' + id + ': drawn once on the stage (' + r.seen.join(',') + ')');
          check(r.ink > 20, tag + ' ' + id + ': ink on the canvas (' + r.ink + ' px)');
          check(r.pops >= pops, tag + ' ' + id + ': ' + pops + ' pops still land (' + r.pops + ')');
          check(r.top != null && r.top >= 0 && r.top < h, tag + ' ' + id + ': stage on screen while it draws (top ' + r.top + ')');
        }
        // endings at p = 0.8 in the real game: hold the clock there and shoot the stage
        if (SHOTS) for (const id of ENDINGS.filter((i) => (MOVES[i][0] === 'queen') === queen)) {
          await p.evaluate(() => { window.__clk.hold = performance.now(); });
          await start(p, id);
          await p.waitForFunction((id) => document.getElementById('fg-stage').getAttribute('data-rfx') === id, id, { timeout: 4000 });
          const len = await p.evaluate((id) => window.RPGRibbonMoveFx.fx[id].len, id);
          await p.evaluate((ms) => { window.__clk.hold += ms; }, len * 0.8 + 4);
          await p.waitForTimeout(120);
          await (await p.$('#fg-stage')).screenshot({ path: path.join(SHOTS, 'ending-' + id + '-' + w + '.png') });
          await p.evaluate(() => { window.__clk.hold = null; });
          await done(p);
        }
      }
      // a tap on the stage stops a drawing at once
      await fight(p, false);
      await start(p, 'warbeat');
      await p.waitForFunction(() => document.getElementById('fg-stage').getAttribute('data-rfx'), null, { timeout: 4000 });
      await p.evaluate(() => RPGUI.anim.skip());
      check(await done(p) && await p.evaluate(() => !document.getElementById('fg-stage').getAttribute('data-rfx')), tag + ': skip stops the drawing and ends the round');
      // a real round (GO): each hero's pick plays its own drawing, in the round's order
      await fight(p, false);
      await p.evaluate(() => { window.__real = [];   // the stage is drawn again after each pick: watch the whole page
        new MutationObserver((l) => l.forEach((m) => { const v = m.target.getAttribute('data-rfx'); if (v && v !== m.oldValue) window.__real.push(v); })).observe(document.body, { attributes: true, attributeOldValue: true, attributeFilter: ['data-rfx'], subtree: true }); });
      const picks = [['soren', 'tech', 'emberarc'], ['lila', 'tech', 'gust'], ['dob', 'skill', 'drumroll'], ['bram', 'skill', 'cover', 'lila']];
      for (const [hero, act, tech, ally] of picks) {
        await p.click(`[data-slot="${hero}"]`); await p.click(`[data-act="${act}"]`); await p.click(`[data-tech="${tech}"]`);
        if (ally) await p.click(`[data-pc="${ally}"]`);
        else if (await p.$('.fg-foe.tgt')) await p.click('.fg-foe.tgt');
      }
      await p.click('#fg-go');
      await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0' || document.body.getAttribute('data-rp') !== 'fight', null, { timeout: 20000 });
      const real = await p.evaluate(() => window.__real);
      check(['emberarc', 'gust', 'drumroll', 'cover'].every((x) => real.filter((y) => y === x).length === 1), tag + ': a real round plays each pick once (' + real.join(',') + ')');
      if (w === 320) {   // the page scrolled down: the stage comes into view while a move draws, then the page goes back
        await fight(p, false);
        const y0 = await p.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); return scrollY; });
        await start(p, 'cleave'); await done(p);
        const r = await p.evaluate(() => ({ top: window.__top, y: scrollY }));
        check(y0 === 0 || (r.top != null && r.top >= 0 && Math.abs(r.y - y0) <= 1), tag + ': scrolled page (y ' + y0 + '): the stage shows while it draws (top ' + r.top + '), the page goes back (y ' + r.y + ')');
      }
      await context.close();
      // calm: reduced motion, then Effects off: one still, the number still shows
      for (const how of ['reduce', 'fx-off']) {
        const c = await open(w, h, how !== 'reduce');
        if (how === 'fx-off') await c.p.evaluate(() => document.documentElement.classList.add('fx-off'));
        await fight(c.p, false);
        const t0 = Date.now();
        await start(c.p, 'cleave');
        const ok = await done(c.p), r = await c.p.evaluate(() => ({ seen: window.__seen, pops: window.__pops, ink: window.__ink }));
        check(ok && r.seen[0] === 'cleave' && r.ink > 20 && r.pops >= 1 && Date.now() - t0 < 3000, tag + ' ' + how + ': one still, the pop shows, the round ends (' + (Date.now() - t0) + ' ms)');
        await c.context.close();
      }
    }
    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, '0 page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { failures++; console.log('FAIL exception', e && e.stack || e); }
  finally { await browser.close(); if (server) server.kill(); }
  console.log('e2e-rpg-ribbon-movefx: ' + passes + ' pass, ' + failures + ' fail (' + Object.keys(MOVES).length + ' moves x 2 widths)');
  process.exit(failures ? 1 : 0);
})();
