// Browser test: the loot screen (rpg-loot-variety). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-loot.js [shots dir]
// Pip Star Crew and Pip Ember & Ribbon, at 390 and 320 wide: a real won map fight (with a level up) shows the fight's
// stage, a sign, a pouch; a dungeon elite shows a plaque and a crate; a real won boss fight shows a crown and the boss
// chest; a potion-only drop starts no moment and no animation. Every moment that plays is centred on its target
// (|dx| <= 6 px, drawn-pixel box vs the target box). Effects off and reduced motion: one still frame that does not
// change. rules.lootStage / lootMoves false: the old strip, no canvas. 0 outside requests, 0 page/console errors.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const { skipCuts } = require('./e2e-rpg-nocuts');

const ROOT = path.join(__dirname, '..');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const FXKEY = 'og.fx.v1';
const SHOTS = process.argv[2] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// In the page: get the party ready (high level, about to level up), then start a fight on a real group.
const PREP = (o) => {
  const S = RPGUI.S, D = RPGUI.D;
  (o.join || []).forEach((x) => { if (S.party.indexOf(x) < 0) RPG.join(D, S, x, false); });
  S.pending = null;
  S.party.forEach((h) => { const H = S.heroes[h]; H.lv = o.lv || 20; H.away = false; H.exp = o.edge === false ? 0 : RPG.need(D, H.lv) - 1; });
  RPG.rest(D, S);
};
// In the page: every foe on 1 HP, no dodge; the heroes' aim high (so a Hit from each ends it).
const SOFT = () => {
  const b = RPGUI.S.fight.b;
  b.foes.forEach((f) => { f.hp = 1; f.dodge = 0; if (f.st) f.st.shell = 0; });
  Object.values(b.hs || {}).forEach((h) => { h.aim = 999; });
};

(async () => {
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  async function open(url, w, o) {
    o = o || {};
    const context = await browser.newContext({ viewport: { width: w, height: w === 320 ? 568 : 844 }, deviceScaleFactor: 2, reducedMotion: o.reduced ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
    await skipCuts(context);
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) outside.add(u); });
    await context.addInitScript(([k, on]) => { localStorage.setItem(k, JSON.stringify({ on })); }, [FXKEY, o.fx !== false]);
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await p.goto(url, { waitUntil: 'load' });
    await p.click('#t-new');
    for (let k = 0; k < 6 && await p.evaluate(() => document.body.getAttribute('data-rp')) === 'story'; k++) await p.click('#st-skip').catch(() => null);
    return { context, p };
  }
  const scr = (p) => p.evaluate(() => document.body.getAttribute('data-rp'));
  // Win the open fight: foes on 1 HP, every hero Hits the first foe, GO; a few rounds at most.
  async function win(p) {
    await p.waitForFunction(() => document.querySelector('[data-scr="fight"]').getAttribute('data-ready') === '1', null, { timeout: 8000 }).catch(() => null);
    for (let round = 0; round < 6 && await scr(p) === 'fight'; round++) {
      await p.evaluate(SOFT);
      const tip = await p.$('#fg-learn'); if (tip) await p.click('#fg-learn button, [data-pc]').catch(() => null);
      const slots = await p.$$eval('.fg-slot[data-slot]', (xs) => xs.map((x) => x.getAttribute('data-slot')));
      for (const h of slots) {
        await p.click(`[data-slot="${h}"]`).catch(() => null);
        await p.click('[data-act="hit"]').catch(() => null);
        if (await p.$('.fg-foe.tgt')) await p.click('.fg-foe.tgt').catch(() => null);
      }
      await p.click('#fg-go').catch(() => null);
      await p.waitForFunction(() => document.body.getAttribute('data-rp') !== 'fight' || document.querySelector('[data-scr="fight"]').getAttribute('data-busy') === '0', null, { timeout: 15000 }).catch(() => null);
      await sleep(100);
    }
    return scr(p);
  }
  // In the page: the canvas's drawn box (px, relative to the canvas), whether it touches the canvas edge (cut), and
  // how many drawn pixels sit on a word (every text line box in the loot screen).
  const INFO = () => {
    window.__cvInfo = function () {
      const c = document.querySelector('canvas.lt-fx'); if (!c) return null;
      const g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data, k = W / c.offsetWidth, cr = c.getBoundingClientRect();
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const px = (i >> 2) % W, py = ((i >> 2) / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      const words = [], walk = document.createTreeWalker(document.querySelector('.lt-wrap'), NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || n.parentElement.closest('.lt-sr, .lt-stage svg')) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) {
          let hit = 0;
          for (let y = Math.max(0, Math.floor((r.top - cr.top) * k)); y < Math.min(H, Math.ceil((r.bottom - cr.top) * k)); y++)
            for (let x = Math.max(0, Math.floor((r.left - cr.left) * k)); x < Math.min(W, Math.ceil((r.right - cr.left) * k)); x++) if (d[(y * W + x) * 4 + 3] > 40) hit++;
          if (hit) words.push(n.textContent.trim().slice(0, 24) + ' ' + hit + 'px');
        }
      }
      return x1 < 0 ? { empty: true, words } : { box: [x0, y0, x1, y1, W, H], cx: (x0 + x1) / 2 / k, cy: (y0 + y1) / 2 / k, cut: x0 <= 0 || y0 <= 0 || x1 >= W - 1 || y1 >= H - 1, words };
    };
  };
  // Watch the loot screen's moments: at 30%, 60% and 85% of each one, the drawn box vs its target box, cut, words hit.
  const WATCH = () => new Promise((res) => {
    const out = [], seen = {}, t0 = performance.now();
    (function tick() {
      const n = RPGUI.lootFx.now();
      if (n && n.box) for (const f of [0.3, 0.6, 0.85]) {
        const key = n.kind + f;
        if (seen[key] || n.p < f || n.p > f + 0.12) continue;
        seen[key] = 1;
        const I = window.__cvInfo(), c = document.querySelector('canvas.lt-fx').getBoundingClientRect(), w = document.querySelector('.lt-wrap').getBoundingClientRect();
        const bcx = n.box.cx + w.left - c.left, bcy = n.box.cy + w.top - c.top;
        out.push({ kind: n.kind, f, dx: I && !I.empty ? +(I.cx - bcx).toFixed(1) : null, dy: I && !I.empty ? +(I.cy - bcy).toFixed(1) : null, cut: !!(I && I.cut), words: I ? I.words : [], bb: I && I.box,
          seen: n.box.cy + w.top >= 0 && n.box.cy + w.top <= innerHeight });
      }
      if (document.querySelector('[data-scr="loot"]').getAttribute('data-done') === '1' || performance.now() - t0 > 9000) return res(out);
      requestAnimationFrame(tick);
    })();
  });
  // Text vs its own background, WCAG ratio, for the banner (and its small line) and every tag on the loot screen.
  const CONTRAST = () => {
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number), lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const out = [];
    for (const el of document.querySelectorAll('.lt-bn, .lt-bn small, .lt-tag, .lt-up .rp-tag')) {
      const cs = getComputedStyle(el); let bgEl = el;
      while (bgEl && rgb(getComputedStyle(bgEl).backgroundColor)[3] === 0) bgEl = bgEl.parentElement;
      const bg = rgb(getComputedStyle(bgEl).backgroundColor), fg0 = rgb(cs.color), op = +cs.opacity * (el.parentElement ? +getComputedStyle(el.parentElement).opacity : 1);
      const fg = fg0.slice(0, 3).map((x, i) => bg[i] + (x - bg[i]) * op * (fg0[3] == null ? 1 : fg0[3]));
      const a = lum(fg), b = lum(bg);
      out.push({ what: el.className || el.tagName, ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2) });
    }
    return out;
  };
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
  const strip = (p) => p.evaluate(() => { const s = document.querySelector('.lt-stage'); return s ? { bg: s.getAttribute('data-bg'), chest: s.getAttribute('data-chest'), banner: s.getAttribute('data-banner'), title: (s.querySelector('.lt-bn') || {}).textContent || '' } : null; });
  const stripFits = (p) => p.evaluate(() => {
    const s = document.querySelector('.lt-stage'); if (!s) return false;
    const b = s.querySelector('.lt-bn').getBoundingClientRect(), c = s.querySelector('[data-lt="chest"] svg').getBoundingClientRect(), r = s.getBoundingClientRect();
    return b.bottom <= c.top + 1 && b.left >= r.left && b.right <= r.right && document.documentElement.scrollWidth <= innerWidth && Math.abs(c.left + c.width / 2 - (r.left + r.width / 2)) < 1.5;
  });
  const watchStart = (p) => p.evaluate(() => { window.__W = null; window.__Wp = (function wait() { return new Promise((r) => { (function go() { if (document.body.getAttribute('data-rp') === 'loot' && window.RPGUI.lootFx) return r(); requestAnimationFrame(go); })(); }); })().then(WATCH_FN); });
  // Each moment: centred (dx <= 1.5; dy <= 1 for gear, rare, level up; the boss rays rise, dy <= 10), whole (not cut
  // by the canvas edge), on screen when it plays, and on no word at any of the three samples.
  const centred = (tag, list) => {
    for (const m of list.filter((x) => x.f === 0.6)) check(m.dx != null && Math.abs(m.dx) <= 1.5 && Math.abs(m.dy) <= (m.kind === 'boss' ? 10 : 1) && !m.cut && m.seen, tag + ': ' + m.kind + ' centred, whole, on screen (dx ' + m.dx + ', dy ' + m.dy + ', cut ' + m.cut + (m.cut ? ' ' + m.bb : '') + ', seen ' + m.seen + ')');
    for (const m of list) check(!m.words.length, tag + ': ' + m.kind + ' at ' + m.f + ' covers no word' + (m.words.length ? ' (' + m.words.join('; ') + ')' : ''));
  };
  const contrast = async (p, tag) => { for (const c of await p.evaluate(CONTRAST)) check(c.ratio >= 4.5, tag + ': contrast ' + c.what + ' ' + c.ratio + ':1'); };

  const GAMES = [
    { name: 'Star Crew', url: BASE + 'games/pipstarcrew/', key: 'star', join: [],
      road: { group: 'g_crab2nib', bg: 'sand' },
      boss: () => { const D = RPGUI.D; return Object.keys(D.groups).find((g) => D.groups[g].boss && !(D.bosses[D.groups[g].boss].forms) && Object.values(D.maps).some((M) => Object.values(M.places).some((P) => P.group === g))); } },
    { name: 'Ember & Ribbon', url: BASE + 'games/pipribbon/', key: 'ribbon', join: ['soren', 'lila', 'dob', 'bram'],
      road: { group: 'c3_g_bandit3', bg: 'pass' },
      boss: () => { const D = RPGUI.D; return Object.keys(D.groups).find((g) => D.groups[g].boss && !(D.bosses[D.groups[g].boss].forms) && Object.values(D.maps).some((M) => Object.values(M.places).some((P) => P.group === g))); } }
  ];
  try {
    for (const G of GAMES) for (const w of [390, 320]) {
      const tag = G.name + ' ' + w;
      // 1. a real won map fight, everyone about to level up
      let { context, p } = await open(G.url, w);
      await p.evaluate(PREP, { join: G.join });
      await p.evaluate((o) => { const M = RPG.curMap(RPGUI.D, RPGUI.S), pid = Object.keys(M.places).find((k) => M.places[k].kind === 'fight') || Object.keys(M.places)[0]; RPGUI.fight(o.group, { kind: 'place', place: pid }, o.bg); }, G.road);
      await p.evaluate(INFO); await p.evaluate(`window.WATCH_FN = ${WATCH.toString()}`);
      await watchStart(p);
      check(await win(p) === 'loot', tag + ' road: the fight is won, the loot screen opens');
      let st = await strip(p);
      check(st && st.bg === G.road.bg && st.chest === 'pouch' && st.banner === 'sign', tag + ' road: stage ' + (st && st.bg) + ', ' + (st && st.chest) + ', ' + (st && st.banner) + ' (' + (st && st.title) + ')');
      await contrast(p, tag + ' road');
      check(await stripFits(p), tag + ' road: banner above the chest, chest centred, no sideways scroll');
      await sleep(700); await shot(p, G.key + '-road-' + w + '-play');
      let mv = await p.evaluate(() => window.__Wp);
      check(mv.some((m) => m.kind === 'up'), tag + ' road: a level up moment plays (' + mv.map((m) => m.kind).join(', ') + ')');
      centred(tag + ' road', mv);
      check(await p.evaluate(() => document.querySelectorAll('.lt-up.in').length > 0), tag + ' road: Level up! shows');
      await shot(p, G.key + '-road-' + w);
      await context.close();
      // 2. dungeon elite with a common gear drop (in a real dungeon's first room)
      ({ context, p } = await open(G.url, w));
      await p.evaluate(PREP, { join: G.join, lv: 3, edge: false });
      const dg = await p.evaluate(() => {
        const D = RPGUI.D, S = RPGUI.S, id = Object.keys(D.dungeons)[0], gear = Object.keys(D.gear).find((g) => D.gear[g].grade === 'c' && D.gear[g].price > 0);
        const junk = Object.keys(D.items).find((i) => D.items[i].left);
        S.dg = { id, room: 0, x: 0, y: 0 };
        RPGUI.loot({ title: 'Victory!', loot: { items: [gear, junk, junk], gold: 20 }, exp: 5, ups: RPG.addExp(D, S, 5), then: 'route', src: { kind: 'elite', bg: D.dungeons[id].bg } });
        return { bg: D.dungeons[id].bg, name: D.dungeons[id].name };
      });
      await p.evaluate(INFO); await p.evaluate(`window.WATCH_FN = ${WATCH.toString()}`);
      await p.evaluate(() => { window.__Wp = window.WATCH_FN(); });
      st = await strip(p);
      check(st && st.bg === dg.bg && st.chest === 'crate' && st.banner === 'plaque' && st.title.includes(dg.name), tag + ' dungeon: stage ' + (st && st.bg) + ', crate, plaque (' + (st && st.title) + ')');
      check(await stripFits(p), tag + ' dungeon: banner above the chest, chest centred');
      check(await p.evaluate(() => [...document.querySelectorAll('.lt-bit')].length >= 1), tag + ' dungeon: leftovers on the ground');
      mv = await p.evaluate(() => window.__Wp);
      check(mv.every((m) => m.kind === 'gear') && mv.length > 0, tag + ' dungeon: only the gear moment plays (' + mv.map((m) => m.kind).join(', ') + ')');
      centred(tag + ' dungeon', mv);
      await shot(p, G.key + '-dungeon-' + w);
      await context.close();
      // 3. a real won boss fight on the map: crown, boss chest, moments one at a time
      ({ context, p } = await open(G.url, w));
      await p.evaluate(PREP, { join: G.join });
      const bg = await p.evaluate(`(${G.boss.toString()})()`);
      await p.evaluate((g) => { const D = RPGUI.D, S = RPGUI.S; const M = Object.values(D.maps).find((m) => Object.values(m.places).some((P) => P.group === g)); const pid = Object.keys(M.places).find((k) => M.places[k].group === g); S.map.id = Object.keys(D.maps).find((k) => D.maps[k] === M); RPGUI.fight(g, { kind: 'place', place: pid }, M.bg); }, bg);
      await p.evaluate(INFO); await p.evaluate(`window.WATCH_FN = ${WATCH.toString()}`);
      await watchStart(p);
      check(await win(p) === 'loot', tag + ' boss: the boss fight (' + bg + ') is won, the loot screen opens');
      st = await strip(p);
      check(st && st.chest === 'boss' && st.banner === 'crown', tag + ' boss: boss chest, crown (' + (st && st.title) + ')');
      await contrast(p, tag + ' boss');
      check(await stripFits(p), tag + ' boss: banner above the chest, chest centred');
      await sleep(500); await shot(p, G.key + '-boss-' + w + '-play');
      mv = await p.evaluate(() => window.__Wp);
      check(mv.length >= 1 && mv[0].kind === 'boss', tag + ' boss: the boss chest moment plays first (' + mv.map((m) => m.kind).join(', ') + ')');
      centred(tag + ' boss', mv);
      check(await p.evaluate(() => document.querySelector('[data-lt="chest"]').getAttribute('data-open') === '1'), tag + ' boss: the boss chest ends open');
      await shot(p, G.key + '-boss-' + w);
      await context.close();
      // 4a. a town job turned in: the town's own look, a tag, a parcel; only the LAST hero levels up (its card is last)
      ({ context, p } = await open(G.url, w));
      await p.evaluate(PREP, { join: G.join, lv: 3, edge: false });
      await p.evaluate(INFO); await p.evaluate(`window.WATCH_FN = ${WATCH.toString()}`);
      const jb = await p.evaluate(() => {
        const D = RPGUI.D, S = RPGUI.S, M = RPG.curMap(D, S), pid = Object.keys(M.places).find((k) => M.places[k].town) || Object.keys(M.places).find((k) => M.places[k].kind === 'town');
        S.map.at = pid;
        const last = S.party.filter((h) => !RPG.isGuest(S, h)).slice(-1)[0], H = S.heroes[last]; H.exp = RPG.need(D, H.lv) - 1;
        const job = Object.keys(D.jobs)[0], pot = Object.keys(D.items).find((i) => D.items[i].use);
        RPGUI.loot({ title: D.jobs[job].name, note: D.jobs[job].thanks || 'Thanks!', loot: { items: [pot], gold: 10 }, exp: 3, ups: RPG.addExp(D, S, 3), then: function () { RPGUI.show('route'); } });
        window.__Wp = window.WATCH_FN();
        const T = M.places[pid].town && D.towns[M.places[pid].town];
        return { last, look: T ? T.look : '', town: T ? T.name : M.places[pid].name };
      });
      st = await strip(p);
      check(st && st.bg === 'town:' + (jb.look || 'town') && st.chest === 'parcel' && st.banner === 'tag' && st.title.includes(jb.town), tag + ' job: the town\u2019s own look (' + (st && st.bg) + '), parcel, tag (' + (st && st.title) + ')');
      check(await p.evaluate(() => / [,·] |, /.test(document.querySelector('.lt-bn').textContent)), tag + ' job: the banner text has a gap between place and line for screen readers');
      mv = await p.evaluate(() => window.__Wp);
      check(mv.some((m) => m.kind === 'up'), tag + ' job: the last card\u2019s level up plays (' + jb.last + ')');
      centred(tag + ' job', mv);
      await contrast(p, tag + ' job');
      await shot(p, G.key + '-job-' + w);
      await context.close();
      // 4. potion only: plain lines at once, no moment, no animation
      ({ context, p } = await open(G.url, w));
      await p.evaluate(PREP, { join: G.join, lv: 3, edge: false });
      await p.evaluate(() => {
        const D = RPGUI.D, S = RPGUI.S, pot = Object.keys(D.items).find((i) => D.items[i].use && D.items[i].heal);
        RPGUI.loot({ title: 'Victory!', loot: { items: [pot], gold: 6 }, exp: 2, ups: RPG.addExp(D, S, 2), then: 'route', src: { kind: 'fight', bg: RPG.curMap(D, S).bg } });
        window.__px = 0; window.__an = 0;
        const iv = setInterval(() => { window.__an = Math.max(window.__an, document.querySelector('[data-scr="loot"]').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length); const c = document.querySelector('canvas.lt-fx'); if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) { window.__px++; break; } } }, 30);
        setTimeout(() => clearInterval(iv), 1500);
      });
      const inAtOnce = await p.evaluate(() => [...document.querySelectorAll('.lt-it')].every((x) => x.classList.contains('in')));
      await sleep(1600);
      const pr = await p.evaluate(() => ({ px: window.__px, an: window.__an, gold: document.getElementById('lt-gold').textContent }));
      check(inAtOnce && pr.px === 0 && pr.an === 0 && pr.gold === '6 gold', tag + ' potion only: rows at once, gold at once, 0 fx frames, 0 animations');
      await shot(p, G.key + '-potion-' + w);
      await context.close();
    }
    // Effects off and reduced motion: a boss loot shows at once with one still frame that does not change
    for (const G of GAMES) for (const mode of ['fxoff', 'reduced']) for (const w of [390, 320]) {
      const tag = G.name + ' ' + mode + ' ' + w;
      const { context, p } = await open(G.url, w, mode === 'fxoff' ? { fx: false } : { reduced: true });
      await p.evaluate(INFO);
      await p.evaluate(PREP, { join: G.join });
      await p.evaluate(() => {
        const D = RPGUI.D, S = RPGUI.S, rare = Object.keys(D.gear).find((g) => D.gear[g].grade === 'r');
        RPGUI.loot({ title: 'Victory!', loot: { items: [rare], gold: 50 }, exp: 5, ups: RPG.addExp(D, S, 5), then: 'route', src: { kind: 'boss', bg: RPG.curMap(D, S).bg, title: 'Boss' } });
      });
      const a = await p.evaluate(() => ({ done: document.querySelector('[data-scr="loot"]').getAttribute('data-done'), img: document.querySelector('canvas.lt-fx').toDataURL(), an: document.getAnimations().filter((x) => x.playState === 'running').length, open: document.querySelector('[data-lt="chest"]').getAttribute('data-open') }));
      await sleep(600);
      const b = await p.evaluate(() => document.querySelector('canvas.lt-fx').toDataURL());
      check(a.done === '1' && a.open === '1' && a.an === 0 && a.img.length > 2000 && a.img === b, tag + ': all at once, boss chest open, one still frame (same after 600 ms), 0 animations');
      const si = await p.evaluate(() => window.__cvInfo());
      check(si && !si.empty && !si.cut && !si.words.length, tag + ': the still frame is whole and on no word' + (si && si.words.length ? ' (' + si.words.join('; ') + ')' : '') + (si && si.cut ? ' (cut)' : ''));
      await shot(p, G.key + '-still-' + mode + '-' + w);
      await context.close();
    }
    // The switches off: the old strip and no canvas
    for (const G of GAMES) {
      const { context, p } = await open(G.url, 390);
      const r = await p.evaluate(() => {
        const D = RPGUI.D, S = RPGUI.S; D.rules = Object.assign({}, D.rules, { lootStage: false, lootMoves: false });
        const rare = Object.keys(D.gear).find((g) => D.gear[g].grade === 'r');
        RPGUI.loot({ title: 'Victory!', loot: { items: [rare], gold: 5 }, then: 'route', src: { kind: 'boss' } });
        return { old: !!document.querySelector('.lt-art'), stage: !!document.querySelector('.lt-stage'), moves: !!document.querySelector('[data-moves]') };
      });
      await sleep(600);
      const cv = await p.evaluate(() => !!document.querySelector('canvas.lt-fx'));
      check(r.old && !r.stage && !r.moves && !cv, G.name + ': lootStage and lootMoves false give the old strip and no moments');
      await context.close();
    }
    check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
    check(errors.length === 0, '0 page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { failures++; console.log('FAIL exception', e && e.stack || e); }
  finally { await browser.close(); if (server) server.kill(); }
  console.log('e2e-rpg-loot: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
