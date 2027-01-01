// Browser test for Pip Star Crew cut-scenes and style A portraits. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-cuts.js [outDir]
// Each story cut-scene (golemReveal, gogglesMemory, queenReveal, drawingMemory, wyrmReveal, titanReveal, hushReveal, gardenEnding) plays over the story
// screen, is skipped by a tap / Enter / Space / Escape, sets its seen flag and lands on the comic panels. Reduced
// motion: stills with a counter, a tap steps them, the last tap lands on the panels. The 'roots' scene unlocks Freeze
// Lock and plays its manga burst after the panels. A real fight: Frost + Ward fires the burst with "Combo scenes:
// Always" (the Book's setting), and not again with "First time only" (the default since v1.339.0). Portraits: the Gear card and the story
// actors draw the Sharp style at 390 and 320 wide, no text under 12 px, no sideways scroll. 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-cuts');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
const CUTS = { roots: 'golemReveal', goggles: 'gogglesMemory', queen: 'queenReveal', c3_drawing: 'drawingMemory', c3_wyrm: 'wyrmReveal',
  c5_titan: 'titanReveal', c6_core: 'hushReveal', c6_calm: 'gardenEnding' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function newPage(w, h, motion) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
    context.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.add(r.url()); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(GAME);
    await page.waitForSelector('#t-new');
    await page.click('#t-new');
    await page.waitForSelector('#st-stage');
    return { context, page };
  }
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png') });
  const on = (p) => p.evaluate(() => !!document.querySelector('.cs-wrap'));
  const cutId = (p) => p.evaluate(() => RPGUI.cutNow && document.querySelector('.cs-wrap') ? RPGUI.cutNow.id : null);
  const small = (p) => p.evaluate(() => [...document.querySelectorAll('.rp *, .cs-fit > span')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  const noSide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  async function playScene(p, sid) { await p.evaluate((s) => RPGUI.play(s, 'route'), sid); await p.waitForTimeout(120); }

  try {
    // ---- motion on, 390 wide: each story cut plays and skips with a different key ----
    {
      const { context, page } = await newPage(390, 844, true);
      await page.evaluate(() => { RPGUI.S.cuts = {}; RPGUI.save(); });
      const keys = ['tap', 'Enter', ' ', 'Escape', 'tap', 'Enter', ' ', 'Escape'];
      let i = 0;
      for (const sid of Object.keys(CUTS)) {
        await playScene(page, sid);
        check(await cutId(page) === CUTS[sid], sid + ' plays ' + CUTS[sid]);
        const a = await page.evaluate(() => { const s = document.querySelector('.cs-stage'); return { role: s.getAttribute('role'), label: s.getAttribute('aria-label') || '', focus: document.activeElement === s, skip: !!document.querySelector('.cs-skip') }; });
        check(a.role === 'img' && a.label.length > 20 && a.focus && a.skip, sid + ': stage is role img, labelled, focused, Tap to skip shown');
        await page.waitForTimeout(sid === 'roots' ? 1800 : 900);
        await shot(page, 'cut-' + CUTS[sid] + '-390');
        const k = keys[i++];
        if (k === 'tap') await page.mouse.click(195, 400); else await page.keyboard.press(k);
        await page.waitForTimeout(150);
        check(!(await on(page)), sid + ': ' + (k === ' ' ? 'Space' : k) + ' skips');
        check(await page.evaluate((c) => !!RPGUI.S.cuts[c], CUTS[sid]), sid + ': seen flag set');
        await page.waitForSelector('#st-bubbles .st-bub', { timeout: 4000 }).catch(() => null);
        check(await page.evaluate(() => document.body.getAttribute('data-rp') === 'story' && !!document.querySelector('#st-bubbles .st-bub')), sid + ': lands on the comic panels');
        if (sid === 'roots') {
          // the scene ends: Freeze Lock is unlocked, its manga burst plays once (not seen yet), then the boss fight
          await page.evaluate(() => { RPGUI.S.cuts.combo_freezelock = false; });
          await page.click('#st-skip');
          await page.waitForTimeout(150);
          check(await cutId(page) === 'combo_freezelock', 'roots unlocks Freeze Lock: its manga burst plays after the panels');
          await page.waitForTimeout(3000); await shot(page, 'cut-combo_freezelock-390');
          await page.mouse.click(195, 400); await page.waitForTimeout(200);
          check(!(await on(page)) && await page.evaluate(() => RPGUI.S.book.freezelock === true && !RPGUI.S.pending), 'after the burst: the scene ends (Freeze Lock in the book)');
          await page.evaluate(() => { RPGUI.S.fight = null; RPGUI.S.pending = null; RPGUI.save(); RPGUI.show('route'); });
        }
      }
      // a seen cut still plays (the skip pill is there from frame 0)
      await playScene(page, 'goggles');
      check(await cutId(page) === 'gogglesMemory', 'a seen cut-scene plays again on a replay, skippable');
      await page.keyboard.press('Enter'); await page.waitForTimeout(120);

      // ---- the setting in the Book ----
      await page.evaluate(() => { RPGUI.S.pending = null; RPGUI.show('book', 'route'); });
      const st = await page.evaluate(() => [...document.querySelectorAll('[data-cutpref]')].map((b) => b.textContent + '=' + b.getAttribute('aria-pressed')));
      check(st.join() === 'Always=false,First time only=true', 'Book: Combo scenes setting, First time only by default (' + st.join() + ')');
      await shot(page, 'book-setting-390');
      await page.click('[data-cutpref="always"]');
      check(await page.evaluate(() => JSON.parse(localStorage.getItem(RPGUI.key() + '.prefs')).combo === 'always'), 'setting: Always is stored');

      // ---- a real fight: Frost then Ward fires Freeze Lock ----
      async function comboRound() {
        await page.evaluate(() => {
          const S = RPGUI.S; S.book.freezelock = true; S.pending = null;
          for (const h of S.party) { S.heroes[h].lv = 4; } RPG.rest(RPGUI.D, S);
          RPGUI.fight('g_golem', { kind: 'boss', after: null }, 'pumps');
        });
        await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
        if (await page.evaluate(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') !== '1')) { await page.click('#fg-stage').catch(() => null); await page.waitForTimeout(300); }
        await page.click('[data-slot="kip"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="frost"]');
        if (await page.$('.fg-foe.tgt')) await page.click('.fg-foe.tgt');
        await page.click('[data-slot="oda"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="ward"]');
        if (await page.$('.fg-pc.tgt')) await page.click('.fg-pc.tgt');
        const ready = await page.evaluate(() => (document.querySelector('#fg-combo') || {}).textContent || '');
        await page.click('#fg-go');
        let saw = null;
        for (let k = 0; k < 40 && !saw; k++) { saw = await cutId(page); if (!saw) await page.waitForTimeout(100); }
        if (saw) { await page.waitForTimeout(400); await page.mouse.click(195, 400); }
        await page.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0', null, { timeout: 15000 }).catch(() => null);
        return { saw, ready };
      }
      let r = await comboRound();
      check(/Freeze Lock/.test(r.ready), 'fight: Combo ready shows Freeze Lock');
      check(r.saw === 'combo_freezelock', 'fight, Always: the Freeze Lock burst plays on a repeat use');
      await page.evaluate(() => { RPGUI.S.fight = null; RPGUI.save(); RPGUI.show('book', 'route'); });
      await page.click('[data-cutpref="first"]');
      check(await page.evaluate(() => JSON.parse(localStorage.getItem(RPGUI.key() + '.prefs')).combo === 'first' && document.querySelector('[data-cutpref="first"]').getAttribute('aria-pressed') === 'true'), 'setting: First time only is stored');
      r = await comboRound();
      check(r.saw === null, 'fight, First time only: a seen burst does not play again');
      await page.evaluate(() => { RPGUI.S.cuts.combo_freezelock = false; RPGUI.S.fight = null; });
      check(await page.evaluate(() => RPGUI.cutRule.combo('first', false)), 'First time only still plays an unseen burst (rule)');
      await context.close();
    }

    // ---- reduced motion: stills ----
    {
      const { context, page } = await newPage(390, 844, false);
      await playScene(page, 'queen');
      const calm = await page.evaluate(() => ({ c: document.querySelector('.cs-stage').classList.contains('calm'), t: document.querySelector('.cs-still').textContent }));
      check(calm.c && /Still 1 of 4/.test(calm.t), 'reduced motion: stills with a counter (' + calm.t + ')');
      await shot(page, 'cut-queenReveal-calm-390');
      for (let k = 0; k < 3; k++) { await page.mouse.click(195, 400); await page.waitForTimeout(60); }
      check(/Still 4 of 4/.test(await page.evaluate(() => document.querySelector('.cs-still').textContent)), 'reduced motion: taps step the stills');
      await page.mouse.click(195, 400); await page.waitForTimeout(100);
      check(!(await on(page)) && await page.evaluate(() => !!document.querySelector('#st-bubbles .st-bub')), 'reduced motion: the last tap lands on the panels');
      // a combo shows one still and moves on by itself
      await page.evaluate(() => { RPGUI.S.cuts = {}; window.__done = false; RPGUI.comboCut('icegale').then(() => { window.__done = true; }); });
      check(await page.evaluate(() => document.querySelector('.cs-still').textContent === 'Tap to go on'), 'reduced motion: a combo burst shows one still');
      await shot(page, 'cut-combo_icegale-calm-390');
      await page.waitForTimeout(2100);
      check(await page.evaluate(() => window.__done && !document.querySelector('.cs-wrap')), 'reduced motion: the combo still moves on by itself');
      await context.close();
    }

    // ---- portraits at 390 and 320 ----
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const { context, page } = await newPage(w, h, false);
      await page.evaluate(() => { const S = RPGUI.S; for (const id of ['bex', 'lumo']) { S.party.push(id); S.heroes[id] = JSON.parse(JSON.stringify(S.heroes.kip)); S.heroes[id].gear = { weapon: null, armor: null, charm: null }; } S.pending = null; RPGUI.show('gear', 'route'); });
      for (const hero of ['kip', 'oda', 'bex', 'lumo']) {
        await page.evaluate((x) => { const b = document.querySelector('[data-ghero="' + x + '"]'); if (b) b.click(); }, hero);
        await page.waitForTimeout(60);
        const g = await page.evaluate(() => { const a = document.querySelector('.gr-art'); return { pt: a.classList.contains('pt'), mask: !!a.querySelector('svg mask'), w: a.getBoundingClientRect().width }; });
        check(g.pt && g.mask && g.w > w * 0.35, w + ' Gear ' + hero + ': Sharp portrait on the bigger card (' + Math.round(g.w) + ' px)');
        if (hero === 'kip' || hero === 'lumo') await shot(page, 'gear-' + hero + '-' + w);
      }
      check(await small(page) === 0, w + ' Gear: no text under 12 px');
      check(await noSide(page), w + ' Gear: no sideways scroll');
      await playScene(page, 'c3_wyrm');
      await page.evaluate(() => RPGUI.cutNow.end()); await page.waitForTimeout(150);
      for (let k = 0; k < 4; k++) { await page.click('#st-next'); await page.waitForTimeout(60); }
      const act = await page.evaluate(() => [...document.querySelectorAll('#st-actors .st-actor')].map((a) => a.getAttribute('data-actor') + ':' + !!a.querySelector('svg mask')));
      check(act.length === 4 && act.every((x) => /:true$/.test(x)), w + ' story actors draw Sharp portraits (' + act.join() + ')');
      check(await small(page) === 0, w + ' story: no text under 12 px');
      check(await noSide(page), w + ' story: no sideways scroll');
      await shot(page, 'story-c3_wyrm-' + w);
      // a guest keeps her old face
      await page.evaluate(() => RPGUI.play('horn', 'route')); await page.waitForTimeout(150);
      check(!(await on(page)), w + ' a scene with no cut-scene goes straight to the panels');
      for (let k = 0; k < 4; k++) { await page.click('#st-next'); await page.waitForTimeout(60); }
      check(await page.evaluate(() => { const m = document.querySelector('#st-actors [data-actor="mara"]'); return !m || !m.querySelector('svg mask'); }), w + ' guest Mara keeps the old face');
      // a cut-scene fits the screen at this width
      await playScene(page, 'goggles');
      const fit = await page.evaluate(() => { const r = document.querySelector('.cs-fit').getBoundingClientRect(); return r.width <= innerWidth && r.height <= innerHeight; });
      check(fit, w + ' cut-scene stage fits the screen');
      check(await small(page) === 0, w + ' cut-scene pills: no text under 12 px');
      await shot(page, 'cut-gogglesMemory-calm-' + w);
      await context.close();
    }
  } catch (e) {
    failures++;
    console.log('FAIL exception: ' + (e && e.stack || e));
  }
  check(outside.size === 0, 'outside requests 0 (' + [...outside].slice(0, 3).join(' ') + ')');
  check(errors.length === 0, 'page errors 0 (' + errors.slice(0, 3).join(' | ') + ')');
  await browser.close();
  if (server) server.kill();
  console.log(`e2e-rpg-star-cuts: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
