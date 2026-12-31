// Pip Ember & Ribbon cut-scene shots from the live page (dev-only; CUTS=id,id for any others): the ch1 opening (ink wash, the Queen falls asleep,
// the bridge breaks) and the ch2 opening (paper theatre, the lantern pier dance). For each: every still in reduced
// motion (tap to the next still) and frames of the moving cut, at 390 x 844 and 320 x 640. Counts outside requests
// and page errors (both must be 0). Run: NODE_PATH=<playwright> [E2E_CHROME=<chrome>] node tools/rpg-ribbon-shots.js <outDir>
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('../tests/e2e-port');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/ribbon/index.js').data;
const Sim = require('./rpg-ribbon-chapters-sim.js');

const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-ribbon-shots');
const PORT = freePortSync(), GAME = `http://127.0.0.1:${PORT}/games/pipribbon/`, KEY = 'og.pipribbon.v1';
function ch1Save() {
  for (let i = 0; i < 20; i++) {
    const st = RPG.newGame(D, 'shot' + i), rnd = RPG.rng(RPG.hash('shot' + i));
    RPG.sceneEnd(D, st, D.start.scene);
    if (!Sim.chapter(st, 'ch1', rnd).clear) continue;
    st.done = true; st.screen = 'end'; st.pending = null; st.dg = null; st.fight = null;
    st.cuts = { c1Opening: true, c1Hound: true };
    return RPG.saveText(st);
  }
  throw new Error('no ch1 save');
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  let outside = 0, errors = 0, n = 0;
  const save1 = ch1Save();
  // CUTS=c3Meeting,c3Moss shoots those cuts instead, played straight from the title screen (RPGUI.cutPlay)
  const LIST = process.env.CUTS ? process.env.CUTS.split(',') : ['c1Opening', 'c2Opening'];
  for (const [w, h] of [[390, 844], [320, 640]]) for (const reduce of [true, false]) for (const cut of LIST) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: reduce ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
    ctx.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(r.url())) { outside++; console.log('OUTSIDE', r.url()); } });
    if (cut === 'c2Opening') await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('s')) { localStorage.setItem(k, v); sessionStorage.setItem('s', '1'); } }, [KEY, save1]);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => { errors++; console.log('ERR', e.message); });
    p.on('console', (m) => { if (m.type() === 'error') { errors++; console.log('CONSOLE', m.text()); } });
    await p.goto(GAME);
    await p.waitForSelector('#t-new, #t-cont');
    if (process.env.CUTS) await p.evaluate((id) => RPGUI.cutPlay(id, function () {}), cut);
    else if (cut === 'c1Opening') await p.click('#t-new');
    else { await p.click('#t-cont'); await p.waitForSelector('#end-next'); await p.click('#end-next'); }
    await p.waitForSelector('.cs-stage');
    const S = await p.evaluate((id) => RPGCutScenes[id], cut);
    const tag = cut + '-' + (reduce ? 'still' : 'move') + '-' + w;
    if (reduce) {
      for (let i = 0; i < S.stills.length; i++) {
        await p.waitForTimeout(250);
        await p.screenshot({ path: path.join(OUT, tag + '-' + (i + 1) + '.png') }); n++;
        await p.click('.cs-wrap');
      }
    } else {
      let at = 0;
      for (const t of S.stills) {
        await p.waitForTimeout(Math.max(0, (t - at) * 1000)); at = t;
        await p.screenshot({ path: path.join(OUT, tag + '-t' + t + '.png') }); n++;
      }
    }
    await ctx.close();
  }
  await browser.close();
  if (server && server.close) server.close();
  console.log('shots ' + n + ', outside requests ' + outside + ', page errors ' + errors);
  process.exit(outside || errors ? 1 : 0);
})();
