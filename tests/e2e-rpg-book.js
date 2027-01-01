// RPG-RULES 1 browser test (fix round 1) for Pip Star Crew and Pip Ember & Ribbon. Dev-only, not shipped.
// At 390 x 844 and 320 x 568, with no scrolling, the Book button is fully inside the viewport on every route board,
// every room of every walkable town, every room of every dungeon, and a camp and trader place panel per chapter.
// It also checks that the Book opens from a board, a town and a dungeon and Back returns. 0 outside requests, no
// page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-rpg-book.js [star|ribbon]
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const { freePortSync, startServer } = require('./e2e-port');
const RPG = require('../games/rpg/engine/rpg.js');

const ROOT = path.join(__dirname, '..');
const ONLY = ['star', 'ribbon'].includes(process.argv[2]) ? process.argv[2] : null;   // any other arg (an out dir) is ignored
const GAMES = [
  { name: 'pipstarcrew', scen: 'star', key: 'og.pipstarcrew.v1' },
  { name: 'pipribbon', scen: 'ribbon', key: 'og.pipribbon.v1' }
].filter((g) => !ONLY || g.scen === ONLY);
const SIZES = [[390, 844], [320, 568]];

let passes = 0, failures = 0;
function check(ok, msg) { if (ok) passes++; else { failures++; console.log('FAIL ' + msg); } }

function mapSave(D, mid, at) {
  const st = RPG.newGame(D, 'book'), M = D.maps[mid];
  st.ch = M.chapter || st.ch;
  st.map = { id: mid, at: at || M.start, from: null, seen: {}, won: {} };
  for (const p of Object.keys(M.places)) st.map.seen[p] = true;
  st.safe = { place: st.map.at };
  if (RPG.chapterParty) RPG.chapterParty(D, st, M);
  RPG.rest(D, st);
  st.screen = 'route';
  return st;
}
function placeOf(D, kind, id) {
  for (const mid of Object.keys(D.maps)) for (const pid of Object.keys(D.maps[mid].places)) if (D.maps[mid].places[pid][kind] === id) return [mid, pid];
  return [D.start.map, null];
}
function standAt(G, i) {
  const R = G.rooms[i];
  if (R.start) return R.start.slice();
  for (const O of G.rooms) for (const d of (O.doors || [])) if (d.to === i && d.toAt) return d.toAt.slice();
  for (let y = 0; y < R.tiles.length; y++) { const x = R.tiles[y].indexOf('.'); if (x >= 0) return [x, y]; }
  return [1, 1];
}
// Every screen to check: { label, st, screen, arg, btn }.
function screens(g) {
  const D = require('../games/rpg/scenario/' + g.scen + '/index.js').data, out = [];
  for (const mid of Object.keys(D.maps)) {
    out.push({ label: 'board ' + mid, st: mapSave(D, mid), screen: 'route', btn: '#mp-book' });
    const P = D.maps[mid].places;
    for (const kind of ['camp', 'trader']) {
      const pid = Object.keys(P).find((p) => P[p].kind === kind);
      if (pid) out.push({ label: kind + ' panel ' + mid + ':' + pid, st: mapSave(D, mid, pid), screen: 'place', arg: { kind, pid }, btn: '#pl-book' });
    }
  }
  for (const [tbl, town] of [['towns', true], ['dungeons', false]]) {
    for (const id of Object.keys(D[tbl] || {})) {
      const G = D[tbl][id], w = placeOf(D, town ? 'town' : 'dungeon', id);
      G.rooms.forEach((R, i) => {
        const st = mapSave(D, w[0], w[1]);
        RPG.dgEnter(D, st, id, town);
        const p = standAt(G, i); st.dg.room = i; st.dg.x = p[0]; st.dg.y = p[1];
        st.screen = 'dungeon';
        out.push({ label: (town ? 'town ' : 'dungeon ') + id + ' room ' + i, st, screen: 'dungeon', btn: '#dg-book' });
      });
    }
  }
  return out;
}

(async () => {
  const PORT = freePortSync(), BASE = `http://127.0.0.1:${PORT}/`;
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  let n = 0;
  try {
    for (const g of GAMES) {
      const list = screens(g);
      for (const [W, H] of SIZES) {
        const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' });
        context.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) outside.add(r.url()); });
        await context.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [g.key, RPG.saveText(list[0].st)]);
        const page = await context.newPage();
        page.on('pageerror', (e) => errors.push(g.name + ' ' + W + ': ' + e));
        await page.goto(BASE + 'games/' + g.name + '/');
        await page.waitForSelector('#t-cont');
        await page.click('#t-cont');
        await page.waitForFunction(() => document.body.getAttribute('data-rp') === 'route');
        for (const s of list) {
          const box = await page.evaluate(([text, scr, arg, btn]) => {
            RPGUI.S = JSON.parse(text);
            RPGUI.show(scr, arg || undefined);
            window.scrollTo(0, 0);
            const b = document.querySelector(btn);
            if (!b || document.body.getAttribute('data-rp') !== scr) return null;
            const r = b.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight };
          }, [RPG.saveText(s.st), s.screen, s.arg || null, s.btn]);
          n++;
          check(box && box.top >= 0 && box.left >= 0 && box.bottom <= box.vh && box.right <= box.vw,
            `${g.name} ${W}x${H} ${s.label}: Book on screen with no scroll ${box ? JSON.stringify([Math.round(box.top), Math.round(box.bottom)]) : 'missing'}`);
        }
        // the Book opens and Back returns (board, town, dungeon)
        for (const s of [list.find((x) => x.screen === 'route'), list.find((x) => /^town/.test(x.label)), list.find((x) => /^dungeon/.test(x.label))].filter(Boolean)) {
          await page.evaluate(([text, scr]) => { RPGUI.S = JSON.parse(text); RPGUI.show(scr); window.scrollTo(0, 0); }, [RPG.saveText(s.st), s.screen]);
          await page.click(s.btn);
          const inBook = await page.evaluate(() => document.body.getAttribute('data-rp') === 'book');
          await page.click('#bk-back');
          const back = await page.evaluate(() => document.body.getAttribute('data-rp'));
          check(inBook && back === s.screen, `${g.name} ${W}x${H} ${s.label}: Book opens in one tap and Back returns (${back})`);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
  check(n > (ONLY ? 100 : 400), 'screens checked: ' + n);
  check(!outside.size, 'no outside requests ' + [...outside].join(' '));
  check(!errors.length, 'no page errors ' + errors.join(' | '));
  console.log(`e2e-rpg-book: ${passes} pass, ${failures} fail (${n} screens)`);
  process.exit(failures ? 1 : 0);
})();
