// Browser test for Pip Star Crew chapter frames. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-star-frames.js [outDir] [shotsDir]
// Each of the 6 chapter towns at 390 x 664 and 320 x 568 (games/pipstarcrew/): the town (walkable), a talk, the shop,
// the Book, a dungeon of the same chapter and the route board carry that chapter's data-frame id and its framed
// buttons; Gear and a fight stay plain; nothing sticks out past the screen, no sideways scroll, no button text cut,
// no button under 36 px, notes drawn at full strength in the chapter's note colour. Motion: panels rise in
// (fr-rise) with motion on, a tap mid-rise ends it at once (screen and talk box), the class is gone after 1 s;
// reduced motion and Effects off show them still.
// 0 outside requests, no page errors.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-rpg-star-frames');
const SHOTS = process.argv[3] || null;
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pipstarcrew/';
const KEY = 'og.pipstarcrew.v1';
const IDS = { 1: 'ember', 2: 'well', 3: 'salt', 4: 'lab', 5: 'moon', 6: 'drift' };
const SHOP = { ember: 'ember', wellspring: 'wellspring', c3_saltmarket: 'c3_market', c4_labcamp: 'c4_camp', c5_brindle: 'c5_brindle', c6_dock: 'c6_dockshop' };

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function placeOf(kind, id) {
  for (const mid of Object.keys(D.maps)) for (const pid of Object.keys(D.maps[mid].places)) if (D.maps[mid].places[pid][kind] === id) return { map: mid, place: pid };
  return null;
}
// A save standing in town (or dungeon) `id`, room 0, on the map that leads there.
function save(kind, id) {
  const w = placeOf(kind, id), M = D.maps[w.map], st = RPG.newGame(D, 'frames');
  st.ch = M.chapter;
  st.map = { id: w.map, at: w.place, from: null, seen: {}, won: {} };
  for (const p of Object.keys(M.places)) st.map.seen[p] = true;
  st.safe = { place: w.place };
  if (RPG.chapterParty) RPG.chapterParty(D, st, M);
  RPG.rest(D, st);
  st.gold = 500; st.dg = null; st.fight = null; st.pending = null; st.done = false;
  RPG.dgEnter(D, st, id, kind === 'town');
  st.screen = 'dungeon';
  return { st, ch: M.chapter };
}
function dungeonOf(ch) {
  return Object.keys(D.dungeons).find((id) => { const w = placeOf('dungeon', id); return w && D.maps[w.map].chapter === ch; });
}

// What the current screen shows: its frame id, the frames of a button / panel, and what sticks out.
async function look(page) {
  return page.evaluate(() => {
    const rp = document.getElementById('rp'), sc = document.querySelector('.scr:not([hidden])'), W = innerWidth;
    const out = [], cut = [], small = [];
    sc.querySelectorAll('*').forEach((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || e.closest('svg')) return;
      if (r.left < -0.5 || r.right > W + 0.5) out.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
    });
    sc.querySelectorAll('.rp-btn').forEach((b) => {
      const r = b.getBoundingClientRect();
      if (!r.width) return;
      if (b.scrollWidth > b.clientWidth + 1) cut.push(b.textContent.trim());
      if (r.height < 35.5) small.push(b.textContent.trim() + ' ' + Math.round(r.height));
    });
    const btn = sc.querySelector('.rp-btn'), card = sc.querySelector('.rp-card'), note = sc.querySelector('.rp-note, .rp-line small, .rp-sub');
    const cs = (e, k) => (e ? getComputedStyle(e)[k] : '');
    return {
      frame: rp.getAttribute('data-frame'), screen: document.body.getAttribute('data-rp'),
      btnImg: cs(btn, 'borderImageSource').slice(0, 30), cardImg: cs(card, 'borderImageSource').slice(0, 30),
      noteOp: cs(note, 'opacity'), noteColor: cs(note, 'color'), mute: getComputedStyle(rp).getPropertyValue('--fr-mute').trim(),
      scroll: document.scrollingElement.scrollWidth - W, out: out.slice(0, 4), cut, small
    };
  });
}
const hex = (rgb) => '#' + (rgb.match(/\d+/g) || []).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('');
function fits(L, tag) {
  check(L.scroll <= 0, tag + ': no sideways scroll (' + L.scroll + ')');
  check(!L.out.length, tag + ': nothing past the screen edge ' + L.out.join(' | '));
  check(!L.cut.length, tag + ': no button text cut ' + L.cut.join(' | '));
  check(!L.small.length, tag + ': no button under 36 px ' + L.small.join(' | '));
}
function framed(L, id, tag) {
  check(L.frame === id, tag + ': data-frame ' + id + ' (got ' + L.frame + ')');
  check(/^url\("data:image\/svg/.test(L.btnImg), tag + ': buttons framed');
  if (L.noteColor) check(L.noteOp === '1' && hex(L.noteColor) === L.mute, tag + ': notes in the note colour at full strength (' + hex(L.noteColor) + ' / ' + L.mute + ')');
}

async function open(browser, st, size, opts) {
  const context = await browser.newContext(Object.assign({ viewport: size, deviceScaleFactor: 1, colorScheme: 'light', serviceWorkers: 'block' }, opts || {}));
  await skipCuts(context);
  context.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) outside.add(r.url()); });
  await context.addInitScript(([k, v, fx]) => { localStorage.setItem(k, v); if (fx) localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); }, [KEY, RPG.saveText(st), !!(opts && opts.fxOff)]);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(GAME);
  await page.waitForSelector('#t-cont', { timeout: 10000 });
  await page.click('#t-cont');
  await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'dungeon', null, { timeout: 10000 });
  return { context, page };
}
const outside = new Set(), errors = [];
async function shot(page, name) { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  try {
    check(Object.keys(D.towns).length === 6, 'six chapter towns');
    for (const size of [{ width: 390, height: 664 }, { width: 320, height: 568 }]) {
      for (const town of Object.keys(D.towns)) {
        const { st, ch } = save('town', town), id = IDS[ch], tag = size.width + ' ch' + ch + ' ' + town;
        const { context, page } = await open(browser, st, size, { reducedMotion: 'reduce' });
        let L = await look(page); framed(L, id, tag + ' town'); fits(L, tag + ' town');
        await shot(page, 'frames-' + id + '-town-' + size.width);
        // talk: the first person who is not a job board
        const who = Object.keys(D.towns[town].rooms[0].npcs).find((k) => D.towns[town].rooms[0].npcs[k].who !== 'board' && !D.towns[town].rooms[0].npcs[k].does);
        await page.evaluate(([t, k]) => RPGUI.talk(RPGUI.D.towns[t].rooms[0].npcs[k], k), [town, who]);
        await page.waitForSelector('.tk');
        L = await look(page); framed(L, id, tag + ' talk'); fits(L, tag + ' talk');
        check(/^url\("data:image\/svg/.test(await page.evaluate(() => getComputedStyle(document.querySelector('.tk')).borderImageSource)), tag + ' talk: talk panel framed');
        await shot(page, 'frames-' + id + '-talk-' + size.width);
        await page.evaluate(() => RPGUI.talkEnd());
        // shop
        await page.evaluate((s) => RPGUI.show('place', { kind: 'shop', shop: s, name: RPGUI.D.shops[s].name, back: 'dungeon' }), SHOP[town]);
        L = await look(page); framed(L, id, tag + ' shop'); fits(L, tag + ' shop');
        await shot(page, 'frames-' + id + '-shop-' + size.width);
        // Book (from the shop's tool bar)
        await page.click('#pl-book');
        L = await look(page); framed(L, id, tag + ' book'); fits(L, tag + ' book');
        if (ch === 1 || ch === 4) await shot(page, 'frames-' + id + '-book-' + size.width);
        // Gear stays plain
        await page.evaluate(() => RPGUI.show('gear', { back: 'dungeon' }));
        L = await look(page); check(L.frame === null, tag + ' gear: plain (no data-frame)');
        // route board: framed tool bar
        await page.evaluate(() => { RPGUI.S.dg = null; RPGUI.show('route'); });
        L = await look(page); framed(L, id, tag + ' route'); fits(L, tag + ' route');
        // a fight stays plain
        await page.evaluate(() => RPGUI.fight(Object.keys(RPGUI.D.groups).find((g) => !RPGUI.D.groups[g].boss), { kind: 'test' }, 'sand'));
        check(await page.evaluate(() => document.body.getAttribute('data-rp') === 'fight' && !document.getElementById('rp').hasAttribute('data-frame')), tag + ' fight: plain (no data-frame)');
        await context.close();
        // a dungeon of this chapter uses the chapter's frame
        const dg = dungeonOf(ch);
        if (dg) {
          const o = await open(browser, save('dungeon', dg).st, size, { reducedMotion: 'reduce' });
          L = await look(o.page); framed(L, id, tag + ' dungeon ' + dg); fits(L, tag + ' dungeon ' + dg);
          await shot(o.page, 'frames-' + id + '-dungeon-' + size.width);
          await o.context.close();
        }
      }
    }
    // motion: rise in with motion on, still with reduced motion or Effects off
    const { st } = save('town', 'ember');
    for (const m of [{ name: 'motion on', opts: { reducedMotion: 'no-preference' }, anim: true }, { name: 'reduced motion', opts: { reducedMotion: 'reduce' }, anim: false }, { name: 'Effects off', opts: { reducedMotion: 'no-preference', fxOff: true }, anim: false }]) {
      const { context, page } = await open(browser, st, { width: 390, height: 664 }, m.opts);
      const a = await page.evaluate(() => ({ cls: !!document.querySelector('.scr:not([hidden]).fr-in'), name: getComputedStyle(document.querySelector('.scr:not([hidden]) .rp-card')).animationName, op: getComputedStyle(document.querySelector('.scr:not([hidden]) .rp-card')).opacity }));
      if (m.anim) {
        check(a.cls && a.name === 'fr-rise', m.name + ': panels rise in (' + a.name + ')');
        // a tap mid-rise ends it at once: the screen, then a talk box
        const tap = (sel) => document.querySelector(sel).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        const s = await page.evaluate((f) => { (0, eval)(f); tap('.scr:not([hidden]) .dg-hint'); const c = document.querySelector('.scr:not([hidden]) .rp-card'); return { fr: !!document.querySelector('.fr-in'), op: getComputedStyle(c).opacity }; }, 'var tap = ' + tap.toString());
        check(!s.fr && s.op === '1', m.name + ': a tap mid-rise shows the screen at once (opacity ' + s.op + ')');
        const t = await page.evaluate(async (f) => {
          (0, eval)(f);
          const n = RPGUI.D.towns.ember.rooms[0].npcs, k = Object.keys(n).find((x) => n[x].who !== 'board' && !n[x].does);
          RPGUI.talk(n[k], k);
          const during = document.getElementById('dg-talk').classList.contains('fr-in');
          await new Promise((r) => setTimeout(r, 80));
          const mid = getComputedStyle(document.querySelector('.tk')).opacity;
          tap('.tk');
          return { during, mid, fr: document.getElementById('dg-talk').className, op: getComputedStyle(document.querySelector('.tk')).opacity };
        }, 'var tap = ' + tap.toString());
        check(t.during && +t.mid < 1, m.name + ': the talk box rises in (opacity ' + t.mid + ' at 80 ms)');
        check(!/fr-in/.test(t.fr) && t.op === '1', m.name + ': a tap mid-rise shows the talk box at once (class "' + t.fr + '", opacity ' + t.op + ')');
        await page.evaluate(() => RPGUI.talkEnd());
      }
      else check(a.name === 'none' && a.op === '1', m.name + ': panels still and shown (' + a.name + ', opacity ' + a.op + ')');
      await page.waitForTimeout(1100);
      check(await page.evaluate(() => !document.querySelector('.fr-in') && getComputedStyle(document.querySelector('.scr:not([hidden]) .rp-card')).opacity === '1'), m.name + ': settled after 1 s');
      await context.close();
    }
    check(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
    check(!outside.size, 'no outside requests ' + [...outside].join(' '));
  } catch (e) {
    failures++; console.log('FAIL ' + String(e).split('\n')[0]);
  } finally {
    await browser.close();
    server.kill();
  }
  console.log('e2e-rpg-star-frames: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
