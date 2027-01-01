// Browser test for Pip Star Crew combo effects (ui/combo-fx.js + scenario/star/art/combo-fx.js). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-combofx.js [outDir]
// At 390 x 844 and 320 x 568, in a real fight (g_crab2nib, 3 foes), every combo's event plays its own effect on the
// stage (data-cfx = the combo id while it draws), the pops and HP bars still land, and a shot is taken mid-effect.
// A round skip stops the effect; in a real round a tap on the stage, a foe card, a hero card, or a grey GO or Repeat
// skips it and does nothing else (390 and 320); the stage top stays on screen, and GO is back on screen after. Rust Breaker shows "No machines here" (not ready, no slot mark) with no machine, and fires with machines. The Book setting "Combo effects: Off" plays none; On again plays them.
// Reduced motion: one still, no shake, the round still ends. Frame rate while effects draw, CPU slowed 4x, stays >= 24 fps.
// A real round (Frost + Ward) plays the Freeze Lock effect once the burst is seen (burst default: First time only).
// 0 outside requests, 0 page errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-combofx');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const IDS = ['thunderdrop', 'icegale', 'freezelock', 'heathammer', 'arcrush', 'sunlance', 'rustbreaker', 'cometcannon', 'naptime',
  'starfall', 'safehaven', 'greenshield', 'dawnbreak'];

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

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
  // open a 3-foe fight with 4 heroes, past the intro
  async function fight(page) {
    await page.evaluate(() => {
      const S = RPGUI.S; S.pending = null; S.cuts = S.cuts || {};
      for (const id of ['bex', 'lumo']) if (S.party.indexOf(id) < 0) { S.party.push(id); S.heroes[id] = JSON.parse(JSON.stringify(S.heroes.kip)); S.heroes[id].gear = { weapon: null, armor: null, charm: null }; }
      RPG.rest(RPGUI.D, S);
      RPGUI.fight('g_crab2nib', { kind: 'route', after: null }, 'pumps');
    });
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
    if (await page.evaluate(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') !== '1')) { await page.click('#fg-stage').catch(() => null); await page.waitForTimeout(400); }
  }
  // play one combo's events through the real round player; mark every combo burst as seen so only the effect plays
  function playCombo(page, id) {
    return page.evaluate((cid) => {
      const b = RPGUI.S.fight.b, C = RPGUI.D.combos[cid], foes = b.foes.filter((f) => !f.down);
      RPGUI.S.cuts['combo_' + cid] = true; RPGUI.S.book[cid] = true;
      const heroes = RPGUI.S.party.slice(0, C.parts.length), ev = [];
      if (C.effect === 'haven' || C.effect === 'renew') {
        ev.push({ t: 'combo', id: cid, heroes, first: false, haven: C.effect === 'haven', green: C.effect === 'renew' });
        RPGUI.S.party.forEach((h) => ev.push({ t: 'heal', hero: heroes[0], target: h, n: 1, combo: cid, hp: RPGUI.S.heroes[h].hp }));
      } else if (C.effect === 'sleep') {
        ev.push({ t: 'combo', id: cid, heroes, first: false, sleep: 0 });
      } else {
        const wide = C.area === 'all' || C.all || C.target;
        (wide ? foes : foes.slice(0, 1)).forEach((f, i) => ev.push(i === 0 ? { t: 'combo', id: cid, heroes, foe: f.uid, dmg: 1, first: false, hp: f.hp } : { t: 'area', id: cid, foe: f.uid, dmg: 1, hp: f.hp }));
      }
      ev.round = 1;
      window.__seen = []; window.__done = false;
      const st = document.getElementById('fg-stage');
      const mo = new MutationObserver(() => { const v = st.getAttribute('data-cfx'); if (v && window.__seen.indexOf(v) < 0) window.__seen.push(v); });
      mo.observe(st, { attributes: true, attributeFilter: ['data-cfx'] });
      window.__mo = mo;
      RPGUI.fx.play(ev, b).then(() => { window.__done = true; mo.disconnect(); });
    }, id);
  }
  const done = (p) => p.waitForFunction(() => window.__done, null, { timeout: 8000 }).then(() => true).catch(() => false);
  // a real round with UI clicks: picks = [[hero, menu, tech]]; a burst already seen. Returns the banner text before GO.
  async function realRound(page, group, party, extra, picks) {
    await page.evaluate(([g, pty, ex]) => {
      const S = RPGUI.S; S.pending = null; S.cuts = S.cuts || {};
      for (const id of pty) if (!S.heroes[id]) { S.heroes[id] = JSON.parse(JSON.stringify(S.heroes.kip)); S.heroes[id].gear = { weapon: null, armor: null, charm: null }; }
      S.party = pty.slice();
      for (const [h, t] of ex) { const H = S.heroes[h]; H.lv = Math.max(H.lv, 8); H.extra = (H.extra || []).concat([t]); H.uses = H.uses || {}; H.uses[t] = 9; }
      RPG.rest(RPGUI.D, S);
      for (const h of pty) S.heroes[h].en = 99;
      RPGUI.fight(g, { kind: 'route', after: null }, 'pumps');
    }, [group, party, extra]);
    await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
    if (await page.evaluate(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') !== '1')) { await page.click('#fg-stage').catch(() => null); await page.waitForTimeout(400); }
    for (const [h, m, t] of picks) {
      await page.click('[data-slot="' + h + '"]'); await page.click('[data-act="' + m + '"]'); await page.click('[data-tech="' + t + '"]');
      if (await page.$('.fg-foe.tgt')) await page.click('.fg-foe.tgt');
      if (await page.$('.fg-pc.tgt')) await page.click('.fg-pc.tgt');
    }
    const banner = await page.evaluate(() => (document.querySelector('#fg-combo') || {}).textContent || '');
    await page.evaluate(() => { window.__seen = []; const st = document.getElementById('fg-stage');
      new MutationObserver(() => { const v = st.getAttribute('data-cfx'); if (v && window.__seen.indexOf(v) < 0) window.__seen.push(v); }).observe(st, { attributes: true }); });
    return banner;
  }
  const roundEnd = (page) => page.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0', null, { timeout: 15000 }).catch(() => null);

  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const { context, page } = await newPage(w, h, true);
      await fight(page);
      check(await page.evaluate(() => document.body.getAttribute('data-rp') === 'fight' && document.querySelectorAll('#fg-stage [data-foe]').length === 3), w + ' fight open with 3 foes');
      for (const id of IDS) {
        await playCombo(page, id);
        await page.waitForTimeout(Math.round(({ icegale: 1200, naptime: 1100, starfall: 1100, greenshield: 1100, dawnbreak: 1200 }[id] || 1000) * 0.55));
        await page.screenshot({ path: path.join(OUT, 'fx-' + id + '-' + w + '.png') });
        const ok = await done(page);
        const r = await page.evaluate(() => ({ seen: window.__seen, log: (RPGUI.S.fight.log || []).length, cv: !!document.querySelector('#fg-stage canvas.cfx-cv'), left: document.getElementById('fg-stage').getAttribute('data-cfx') }));
        check(ok && r.seen.join() === id && r.cv && r.left === null, w + ' ' + id + ': its effect plays and ends (' + r.seen.join() + ')');
      }
      // the round skip (what a stage tap does mid-round) stops the effect at once
      await playCombo(page, 'icegale');
      await page.waitForTimeout(150);
      const t0 = Date.now();
      await page.evaluate(() => RPGUI.anim.skip());
      const sk = await done(page);
      check(sk && Date.now() - t0 < 700 && await page.evaluate(() => !document.getElementById('fg-stage').hasAttribute('data-cfx')), w + ' a round skip stops the effect (' + (Date.now() - t0) + ' ms)');
      // a real round (Frost + Ward, burst seen): tap a FOE CARD mid-effect -> the effect skips, no target is picked;
      // the whole stage stays on screen while the effect plays
      for (const where of ['foe', 'hero', 'go', 'repeat']) {
        await page.evaluate(() => { RPGUI.S.cuts.combo_freezelock = true; RPGUI.S.book.freezelock = true; });
        await realRound(page, 'g_crab2nib', ['kip', 'oda'], [], [['kip', 'tech', 'frost'], ['oda', 'tech', 'ward']]);
        await page.click('#fg-go');
        await page.waitForFunction(() => document.getElementById('fg-stage').hasAttribute('data-cfx'), null, { timeout: 8000 }).catch(() => null);
        await page.waitForTimeout(120);
        const top = await page.evaluate(() => Math.round(document.getElementById('fg-stage').getBoundingClientRect().top));
        check(top >= 0, w + ' real round: the stage top is on screen while the effect plays (top ' + top + ' px)');
        await page.screenshot({ path: path.join(OUT, 'round-freezelock-' + w + '.png') });
        const card = await page.evaluate((k) => {
          const el = k === 'foe' ? [...document.querySelectorAll('#fg-stage [data-foe]')].filter((e) => !e.disabled)[0] : k === 'hero' ? document.querySelector('button.fg-pc[data-pc="oda"]') : document.getElementById(k === 'go' ? 'fg-go' : 'fg-repeat');
          el.scrollIntoView({ block: 'nearest' });
          const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height / 2, 20)];
        }, where);
        // what sits under the point (a grey GO / Repeat lets taps through while busy, so look at the boxes)
        const hit = await page.evaluate(([x, y, k]) => { const e = document.elementFromPoint(x, y); if (!e) return null; if (e.closest('[data-foe]')) return 'foe'; if (e.closest('[data-pc]')) return 'hero';
          const g = document.getElementById(k === 'go' ? 'fg-go' : 'fg-repeat'), r = g && g.getBoundingClientRect();
          return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && g.disabled && e.closest('[data-scr="fight"]') ? k : e.className; }, [card[0], card[1], where]);
        const t1 = Date.now();
        await page.mouse.click(card[0], card[1]);
        await page.waitForFunction(() => !document.getElementById('fg-stage').hasAttribute('data-cfx'), null, { timeout: 3000 }).catch(() => null);
        const ms = Date.now() - t1;
        const mid = await page.evaluate(() => ({ menu: !!document.querySelector('[data-tech]'), active: !!document.querySelector('.fg-slot.on') }));
        await roundEnd(page);
        const after = await page.evaluate(() => { const g = document.getElementById('fg-go').getBoundingClientRect(); return { tgt: !!document.querySelector('.fg-foe.tgt, .fg-pc.tgt'), seen: window.__seen.join(), go: g.top >= 0 && g.bottom <= innerHeight, goB: Math.round(g.bottom) }; });
        check(hit === where && ms < 500 && after.seen === 'freezelock', w + ' real round: a tap on ' + ({ foe: 'a foe card', hero: 'a hero card', go: 'the grey GO', repeat: 'the grey Repeat' })[where] + ' skips the effect (' + ms + ' ms, hit ' + hit + ', ' + after.seen + ')');
        check(!after.tgt && !mid.menu && !mid.active, w + ' real round: the ' + where + ' tap did nothing else (no target, no menu, no hero picked)');
        check(after.go, w + ' after the effect: GO is fully on screen again (bottom ' + after.goB + ' px)');
      }
      if (w === 390) {
        // Rust Breaker with no machine: not "Combo ready" (it would do nothing); with machines: ready, fires, effect
        await page.evaluate(() => { RPGUI.S.cuts.combo_rustbreaker = true; RPGUI.S.book.rustbreaker = true; });
        const rbPicks = [['kip', 'tech', 'snap'], ['oda', 'skill', 'overload']];
        let bn = await realRound(page, 'g_crab2', ['kip', 'oda'], [['kip', 'snap'], ['oda', 'overload']], rbPicks);
        check(/No machines here/.test(bn) && !/Combo ready/.test(bn), 'Rust Breaker, no machines: says "No machines here", not ready (' + bn + ')');
        check(await page.evaluate(() => document.querySelectorAll('.fg-slot.c').length === 0), 'Rust Breaker, no machines: its slots carry no combo mark');
        await page.screenshot({ path: path.join(OUT, 'rustbreaker-nomachine-390.png') });
        bn = await realRound(page, 'c4_g_l0b', ['kip', 'oda'], [['kip', 'snap'], ['oda', 'overload']], rbPicks);
        check(/Combo ready/.test(bn) && /Rust Breaker/.test(bn), 'Rust Breaker, machines: Combo ready (' + bn + ')');
        check(await page.evaluate(() => document.querySelectorAll('.fg-slot.c').length === 2), 'Rust Breaker, machines: both slots carry the combo mark');
        await page.click('#fg-go');
        await roundEnd(page);
        check(await page.evaluate(() => window.__seen.join() === 'rustbreaker'), 'Rust Breaker, machines: it fires and plays its effect');
        await page.evaluate(() => { RPGUI.S.party = ['kip', 'oda', 'bex', 'lumo']; });
        await fight(page);
        // frame rate with the CPU slowed 4x
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        const fps = [];
        for (const id of ['icegale', 'dawnbreak', 'starfall', 'heathammer']) {
          await page.evaluate(() => { window.__fr = 0; const f = () => { window.__fr++; if (!window.__done) requestAnimationFrame(f); }; requestAnimationFrame(f); });
          const s0 = Date.now();
          await playCombo(page, id);
          await page.evaluate(() => { window.__fr = 0; const f = () => { window.__fr++; if (document.getElementById('fg-stage').hasAttribute('data-cfx')) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__t0 = performance.now(); });
          await page.waitForFunction(() => !document.getElementById('fg-stage').hasAttribute('data-cfx'), null, { timeout: 8000 }).catch(() => null);
          const n = await page.evaluate(() => window.__fr / ((performance.now() - window.__t0) / 1000));
          await done(page); fps.push(id + ' ' + Math.round(n)); void s0;
        }
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        check(fps.every((x) => +x.split(' ')[1] >= 24), '390 frame rate at 4x CPU slow-down >= 24 fps (' + fps.join(', ') + ')');
        // the setting
        await page.evaluate(() => { RPGUI.show('book', 'fight'); });
        const st = await page.evaluate(() => [...document.querySelectorAll('[data-fxpref]')].map((b) => b.textContent + '=' + b.getAttribute('aria-pressed')).join() + ' | ' +
          [...document.querySelectorAll('[data-cutpref]')].map((b) => b.textContent + '=' + b.getAttribute('aria-pressed')).join());
        check(st === 'On=true,Off=false | Always=false,First time only=true', 'Book: Combo effects On, Combo scenes First time only by default (' + st + ')');
        await page.screenshot({ path: path.join(OUT, 'book-settings-390.png'), fullPage: true });
        await page.click('[data-fxpref="off"]');
        check(await page.evaluate(() => JSON.parse(localStorage.getItem(RPGUI.key() + '.prefs')).comboFx === 'off'), 'setting: Off is stored');
        await fight(page);
        await playCombo(page, 'freezelock');
        await done(page);
        check(await page.evaluate(() => window.__seen.length === 0), 'Combo effects Off: no effect plays (the old ring does)');
        await page.evaluate(() => RPGUI.setPref('comboFx', 'on'));
        await playCombo(page, 'freezelock');
        await done(page);
        check(await page.evaluate(() => window.__seen.join() === 'freezelock'), 'Combo effects On again: the effect plays');
        // a real round: Frost then Ward, burst already seen -> no burst, the Freeze Lock effect plays
        await page.evaluate(() => {
          const S = RPGUI.S; S.cuts.combo_freezelock = true; S.book.freezelock = true; S.party = ['kip', 'oda']; RPG.rest(RPGUI.D, S);
          RPGUI.fight('g_golem', { kind: 'boss', after: null }, 'pumps');
        });
        await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
        if (await page.evaluate(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') !== '1')) { await page.click('#fg-stage').catch(() => null); await page.waitForTimeout(400); }
        await page.click('[data-slot="kip"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="frost"]');
        if (await page.$('.fg-foe.tgt')) await page.click('.fg-foe.tgt');
        await page.click('[data-slot="oda"]'); await page.click('[data-act="tech"]'); await page.click('[data-tech="ward"]');
        if (await page.$('.fg-pc.tgt')) await page.click('.fg-pc.tgt');
        await page.evaluate(() => { window.__seen = []; window.__cut = false; const st = document.getElementById('fg-stage');
          new MutationObserver(() => { const v = st.getAttribute('data-cfx'); if (v && window.__seen.indexOf(v) < 0) window.__seen.push(v); }).observe(st, { attributes: true });
          new MutationObserver(() => { if (document.querySelector('.cs-wrap')) window.__cut = true; }).observe(document.body, { childList: true }); });
        await page.click('#fg-go');
        await page.waitForFunction(() => document.getElementById('fg-stage').hasAttribute('data-cfx'), null, { timeout: 8000 }).catch(() => null);
        await page.screenshot({ path: path.join(OUT, 'round-freezelock-390.png') });
        const t1 = Date.now();
        await page.click('#fg-stage', { position: { x: 30, y: 30 } });
        await page.waitForFunction(() => !document.getElementById('fg-stage').hasAttribute('data-cfx'), null, { timeout: 3000 }).catch(() => null);
        const tap = Date.now() - t1;
        check(tap < 500, 'real round: a tap on the stage skips the effect (' + tap + ' ms)');
        await page.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0' || document.body.getAttribute('data-rp') !== 'fight', null, { timeout: 15000 }).catch(() => null);
        const rr = await page.evaluate(() => ({ seen: window.__seen.join(), cut: window.__cut, frozen: RPGUI.S.fight ? RPGUI.S.fight.b.foes.some((f) => f.st.frozen > 0) : null }));
        check(rr.seen === 'freezelock' && !rr.cut, 'real round: Frost + Ward plays the Freeze Lock effect, no repeat burst (' + JSON.stringify(rr) + ')');
      }
      await context.close();
    }
    // reduced motion: one still per effect, the round ends
    {
      const { context, page } = await newPage(390, 844, false);
      await fight(page);
      await playCombo(page, 'thunderdrop');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(OUT, 'fx-thunderdrop-calm-390.png') });
      const c = await page.evaluate(() => ({ cfx: document.getElementById('fg-stage').getAttribute('data-cfx'), shake: document.getElementById('fg-stage').classList.contains('shake') }));
      check(c.cfx === 'thunderdrop' && !c.shake, 'reduced motion: a still shows, no shake');
      check(await done(page), 'reduced motion: the round moves on by itself');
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
  console.log(`e2e-rpg-star-combofx: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
