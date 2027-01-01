// Place screenshots for the RPG scenarios (dev-only, not shipped): one PNG of every chapter's route board, every
// town's room 0, and every dungeon's room 0 plus its largest other room, for Pip Star Crew and Pip Ember & Ribbon.
// Reads the data of the checkout it runs in, builds a save in node (RPG.newGame, then the chapter map / RPG.dgEnter),
// puts it in localStorage and opens the real page (390 x 844, light mode, reduced motion) with Continue.
// Run (hold the e2e lock for the whole run):
//   flock <e2e.lock> env NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] \
//     node tools/rpg-place-shots.js <outDir> [star|ribbon]
// Files: <game>-board-chN.png, <game>-town-<id>.png, <game>-dg-<id>-r<room>.png. Serves on 127.0.0.1 only;
// exits 1 on any outside request or page error.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('../tests/e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2];
if (!OUT) { console.error('usage: node tools/rpg-place-shots.js <outDir> [star|ribbon]'); process.exit(2); }
const ONLY = process.argv[3];
const GAMES = [
  { name: 'pipstarcrew', scen: 'star', key: 'og.pipstarcrew.v1' },
  { name: 'pipribbon', scen: 'ribbon', key: 'og.pipribbon.v1' }
].filter((g) => !ONLY || g.scen === ONLY);

const RPG = require('../games/rpg/engine/rpg.js');

// The map whose route has a place leading to this town or dungeon (or null).
function mapOf(D, kind, id) {
  for (const mid of Object.keys(D.maps)) {
    const P = D.maps[mid].places;
    for (const pid of Object.keys(P)) if (P[pid][kind] === id) return { map: mid, place: pid };
  }
  return null;
}
// A save on map `mid`, standing at `at` (start when null), every place seen.
function mapSave(D, mid, at) {
  const st = RPG.newGame(D, 'shots'), M = D.maps[mid];
  st.ch = M.chapter || st.ch;
  st.map = { id: mid, at: at || M.start, from: null, seen: {}, won: {} };
  for (const p of Object.keys(M.places)) st.map.seen[p] = true;
  st.safe = { place: st.map.at };
  if (RPG.chapterParty) RPG.chapterParty(D, st, M);
  RPG.rest(D, st);
  st.dg = null; st.fight = null; st.pending = null; st.done = false; st.screen = 'route';
  return st;
}
const area = (R) => R.tiles.length * Math.max(...R.tiles.map((r) => r.length));
// A tile to stand on in room i: its start, else a door landing into it, else its first floor tile.
function standAt(G, i) {
  const R = G.rooms[i];
  if (R.start) return R.start.slice();
  for (const O of G.rooms) for (const d of (O.doors || [])) if (d.to === i && d.toAt) return d.toAt.slice();
  for (let y = 0; y < R.tiles.length; y++) { const x = R.tiles[y].indexOf('.'); if (x >= 0) return [x, y]; }
  return [1, 1];
}
function dgSave(D, town, id, room) {
  const where = mapOf(D, town ? 'town' : 'dungeon', id);
  const st = mapSave(D, where ? where.map : D.start.map, where && where.place);
  RPG.dgEnter(D, st, id, town);
  if (room) { const G = (town ? D.towns : D.dungeons)[id], p = standAt(G, room); st.dg.room = room; st.dg.x = p[0]; st.dg.y = p[1]; }
  st.screen = 'dungeon';
  return st;
}
function jobs(g) {
  const D = require('../games/rpg/scenario/' + g.scen + '/index.js').data, list = [];
  for (const mid of Object.keys(D.maps)) {
    list.push({ file: `${g.name}-board-ch${D.maps[mid].chapter || mid.replace(/\D/g, '')}.png`, screen: 'route', st: mapSave(D, mid) });
  }
  for (const id of Object.keys(D.towns || {})) list.push({ file: `${g.name}-town-${id}.png`, screen: 'dungeon', st: dgSave(D, true, id, 0) });
  for (const id of Object.keys(D.dungeons || {})) {
    const rooms = D.dungeons[id].rooms;
    // The largest room after room 0 (ties: the most non-wall tiles, then the first), so each shot pair shows two rooms.
    const size = (R) => area(R) * 1000 + R.tiles.join('').replace(/#/g, '').length;
    let big = 0;
    rooms.forEach((R, i) => { if (i && (!big || size(R) > size(rooms[big]))) big = i; });
    for (const r of big ? [0, big] : [0]) list.push({ file: `${g.name}-dg-${id}-r${r}.png`, screen: 'dungeon', st: dgSave(D, false, id, r) });
  }
  return list;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = freePortSync(), BASE = `http://127.0.0.1:${PORT}/`;
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  let shots = 0;
  try {
    for (const g of GAMES) {
      for (const j of jobs(g)) {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' });
        context.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) outside.add(r.url()); });
        await context.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [g.key, RPG.saveText(j.st)]);
        const page = await context.newPage();
        page.on('pageerror', (e) => errors.push(j.file + ': ' + e));
        page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(j.file + ': ' + m.text()); });
        try {
          await page.goto(BASE + 'games/' + g.name + '/');
          await page.waitForSelector('#t-cont', { timeout: 10000 });
          await page.click('#t-cont');
          await page.waitForFunction((s) => document.body.getAttribute('data-rp') === s, j.screen, { timeout: 10000 });
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(OUT, j.file), fullPage: true });
          shots++;
        } catch (e) {
          errors.push(j.file + ': ' + String(e).split('\n')[0] + ' (screen ' + await page.evaluate(() => document.body.getAttribute('data-rp')).catch(() => '?') + ')');
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`${shots} shots in ${OUT}`);
  if (outside.size) console.log('OUTSIDE REQUESTS: ' + [...outside].join(' '));
  if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
  process.exit(outside.size || errors.length ? 1 : 0);
})();
