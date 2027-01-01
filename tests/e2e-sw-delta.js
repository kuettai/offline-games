// Browser test of the v1.250.0 service worker: delta updates, every game offline after the first visit (HO-01),
// the "all games offline" button.
// Serves a COPY of the app from a scratch folder with a tiny Node server (127.0.0.1 only) that logs every
// request and its bytes, so the test can count exactly what the worker downloads.
//  1. First install: the shell plus My games first (the 12 defaults for a new player, v1.259.0), then every other game
//     in the background (HO-01): first paint and size and time of each part, each file once, no folder duplicates.
//  2. A game opened online is cached whole and works offline after.
//  3. Update: one file changes (and the version); the new worker downloads only that file (and sw files).
//  4. Offline: Home, My games, and 3 games never on Home and never opened load; a game not cached (its files taken
//     out of the cache) shows "needs the internet once".
//  5. A second phone: Home once, Configuration shows the background run (progress, then "57 of 57 games ready
//     offline"), offline 3 games never opened load, a later update keeps them all.
//  6. A Save-Data phone: no background run; the Configuration button does it, with progress.
//  7. 0 outside requests.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-sw-delta.js [outDir]
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const zlib = require('zlib');
const { chromium } = require('playwright');
const T = require('../tools/sw-files.js');
const P = require('../sw-plan.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'out-sw-delta');
let PORT = 0;   // set when the server listens (F16: no probe-then-bind race)
const SRV = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'og-swdelta-'));
const NAME = path.basename(ROOT);
const APP = path.join(SRV, NAME);
let BASE = '';
const NOT_SHIPPED = new Set(['.git', 'tests', 'tools', 'node_modules']);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kb = (n) => (n / 1e3).toFixed(1) + ' KB';

// The request log: [app path, bytes, gzip bytes] for each 200. Like GitHub Pages: an ETag and max-age=600,
// so a revalidation that finds the same file is a 304 with no body (not logged).
let log = [];
let slow = 0;   // ms each game file waits, so a phone can watch the background run (a real network is slower)
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, BASE).pathname);
  if (!p.startsWith('/' + NAME + '/')) { res.writeHead(404); res.end(); return; }
  let rel = p.slice(NAME.length + 2);
  let file = path.join(APP, rel);
  if (!file.startsWith(APP)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); res.end(); return; }
    file = path.join(file, 'index.html'); rel += 'index.html';
  }
  if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  const body = fs.readFileSync(file);
  const etag = '"' + T.hashOf(body) + '"';
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': 'max-age=600' }); res.end(); return; }
  if (slow && rel.startsWith('games/')) await sleep(slow);
  log.push(['./' + rel, body.length, zlib.gzipSync(body).length]);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: etag });
  res.end(body);
});

function edit(rel, from, to) {
  const p = path.join(APP, rel), s = fs.readFileSync(p, 'utf8');
  if (!s.includes(from)) throw new Error(rel + ': "' + from + '" not found');
  fs.writeFileSync(p, s.replace(from, to));
}
const sum = (rows, i) => rows.reduce((n, r) => n + r[i], 0);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.cpSync(ROOT, APP, { recursive: true, filter: (src) => !NOT_SHIPPED.has(path.relative(ROOT, src).split(path.sep)[0]) });
  T.write(APP);
  // F16: E2E_PORT if it is free, else a port the system picks (port 0): a probe that lets the port go before the
  // bind lost it to another test now and then ("listen EADDRINUSE 127.0.0.1:8800").
  const listen = (port) => new Promise((res, rej) => {
    const onErr = (e) => { server.removeListener('listening', onOk); rej(e); };
    const onOk = () => { server.removeListener('error', onErr); res(); };
    server.once('error', onErr).once('listening', onOk);
    server.listen(port, '127.0.0.1');
  });
  const want = +process.env.E2E_PORT;
  await (want && want !== 8765 && want !== 8000 ? listen(want).catch(() => listen(0)) : listen(0));
  PORT = server.address().port;
  BASE = `http://127.0.0.1:${PORT}/${NAME}/`;
  const startVer = T.readSw(APP).version;
  const man = JSON.parse(fs.readFileSync(path.join(APP, 'sw-files.json'), 'utf8'));
  const LIST = Object.keys(man.files);
  // What the worker before v1.250.0 downloaded for any install or update: every PRECACHE line, folders twice.
  const pre = T.readSw(APP).precache;
  const oldRows = pre.map((u) => { const f = P.norm(u); const b = fs.readFileSync(path.join(APP, f)); return [f, b.length, zlib.gzipSync(b).length]; });
  console.log(`before v1.250.0: every install and update = ${pre.length} downloads, ${kb(sum(oldRows, 1))} raw, ${kb(sum(oldRows, 2))} gzip`);

  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const errors = [], requested = new Set();
  let failed = [];
  async function phone(saveData) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    if (saveData) await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    context.on('request', (r) => requested.add(r.url()));
    context.on('requestfailed', (r) => failed.push(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    return { context, page };
  }
  const ready = (page) => page.waitForFunction(() => /Ready/.test((document.getElementById('offline-status') || {}).textContent || ''), null, { timeout: 30000 });
  const cached = (page) => page.evaluate(async (base) => {
    const out = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(k + ' ./' + r.url.slice(base.length));
    return out;
  }, BASE);
  const has = async (page, files) => { const c = new Set((await cached(page)).map((x) => x.split(' ')[1])); return files.filter((f) => !c.has(f)); };
  const NOT_HOME = ['gomoku', 'xiangqi', 'futoshiki'];   // not in DEFAULT_MINE, never opened in this test
  // Offline: the game's page and every file it asks for come from the cache (no failed request, no page error).
  async function playsOffline(page, id) {
    failed = []; const e0 = errors.length;
    await page.goto(BASE + 'games/' + id + '/');
    await page.waitForLoadState('load');
    await sleep(300);
    const ok = page.url() === BASE + 'games/' + id + '/' && !failed.length && errors.length === e0 &&
      !/needs the internet once/.test(await page.textContent('body'));
    if (!ok) console.log('  ' + id + ': url ' + page.url() + ', failed ' + failed.slice(0, 3).join(' ') + ', errors ' + errors.slice(e0).join(' | '));
    return ok;
  }
  const allIn = async (page, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms && (await has(page, LIST)).length) await sleep(250); return (await has(page, LIST)).length === 0; };

  try {
    // ---- 1. first install ----
    const A = await phone();
    log = [];
    const t0 = Date.now();
    await A.page.goto(BASE);
    const fcp = await A.page.evaluate(() => new Promise((r) => {
      const f = () => { const e = performance.getEntriesByName('first-contentful-paint')[0]; if (e) r(Math.round(e.startTime)); else setTimeout(f, 50); };
      f();
    }));
    await ready(A.page);
    const tCore = Date.now() - t0;
    const core = log.slice();
    const shell = LIST.filter((u) => P.isShell(u, man));
    const mine = require('../js/menu/core.js').DEFAULT_MINE;   // v1.259.0 the 12 a new player starts with
    const mineFiles = [...new Set(mine.flatMap((id) => P.gameFiles(LIST, man, id)))];
    const keys = await cached(A.page);
    check(keys.every((k) => k.startsWith('offline-games-' + startVer + ' ')), 'one cache, offline-games-' + startVer);
    check((await has(A.page, shell)).length === 0, `first install: the whole shell is cached (${shell.length} files)`);
    check((await has(A.page, mineFiles)).length === 0, 'first install: My games (the ' + mine.length + ' defaults) are cached');
    const other = LIST.filter((u) => P.isShell(u, man) === false && !mineFiles.includes(u));
    check(await allIn(A.page, 120000), 'first visit: then every other game is cached in the background (' + other.length + ' files)');
    const tAll = Date.now() - t0;
    await sleep(300);
    const first = log.slice(), bg = first.slice(core.length);
    check(!(await cached(A.page)).some((k) => /\/ $|\/$/.test(k)), 'no folder duplicates in the cache');
    // Twice on purpose: sw-plan.js (the worker imports it by version, sw-plan.js?v..., and caches it), and the
    // first page (Chromium keeps a page load apart from the worker's fetches in its HTTP cache).
    const dup = first.map((r) => r[0]).filter((u, i, a) => a.indexOf(u) !== i && u !== './sw-plan.js' && u !== './index.html');
    check(dup.length === 0, 'first install downloads each file once' + (dup.length ? ': ' + dup.slice(0, 5).join(' ') : ''));
    console.log(`first install, core (shell + My games): ${core.length} downloads, ${kb(sum(core, 1))} raw, ${kb(sum(core, 2))} gzip, ` +
      `ready ${tCore} ms, first paint ${fcp} ms`);
    console.log(`first install, background (every other game): ${bg.length} downloads, ${kb(sum(bg, 1))} raw, ${kb(sum(bg, 2))} gzip ` +
      `(plan ${kb(P.bytes(other, man, true))} gzip), all in at ${tAll} ms`);
    await A.page.screenshot({ path: path.join(OUT, 'home-first-install.png') });

    // ---- 2. a game opened online is cached whole ----
    await A.page.goto(BASE + 'games/snake/');
    await A.page.waitForSelector('#board');
    const g2048 = P.gameFiles(LIST, man, 'snake');
    for (let i = 0; i < 50 && (await has(A.page, g2048)).length; i++) await sleep(100);
    check((await has(A.page, g2048)).length === 0, 'opening Snake (not on Home) caches all its files');

    // ---- 3. update: one file changes ----
    await A.page.goto(BASE);
    await ready(A.page);
    const NEW = startVer + '-delta';
    edit('sw.js', `CACHE_VERSION = '${startVer}'`, `CACHE_VERSION = '${NEW}'`);
    edit('games/sudoku/index.html', '<h1>Sudoku</h1>', '<h1>Sudoku!</h1>');
    T.write(APP);
    log = [];
    await A.page.goto(BASE);
    await A.page.waitForSelector('#update-banner', { timeout: 20000 });
    await sleep(300);
    const upd = log.slice();
    const files = upd.map((r) => r[0]).filter((u) => !/^\.\/sw(-plan\.js|-files\.json|\.js)$/.test(u));
    check(JSON.stringify(files) === JSON.stringify(['./games/sudoku/index.html']), 'the update downloads only the changed file: ' + files.join(' '));
    console.log(`one-file update, after: ${upd.length} downloads (${upd.map((r) => r[0]).join(' ')}), ${kb(sum(upd, 1))} raw, ${kb(sum(upd, 2))} gzip`);
    check(await A.page.isVisible('#update-banner'), 'the update waits for a tap: banner shows');
    await Promise.all([A.page.waitForEvent('load', { timeout: 10000 }), A.page.click('#update-reload')]);
    // F16: wait for the state (the old cache gone), not 800 ms: a busy machine runs the worker's clean-up later.
    await A.page.waitForFunction((n) => caches.keys().then((k) => k.length === 1 && k[0] === n), 'offline-games-' + NEW, { timeout: 15000 }).catch(() => {});
    const names = await A.page.evaluate(() => caches.keys());
    check(JSON.stringify(names) === JSON.stringify(['offline-games-' + NEW]), 'after Reload only the new cache: ' + names);
    check((await has(A.page, [...shell, ...mineFiles, ...g2048])).length === 0, 'the new cache has the shell, My games and Snake');
    const sud = await A.page.evaluate(async () => (await (await caches.match('games/sudoku/index.html')).text()).includes('<h1>Sudoku!</h1>'));
    check(sud, 'the new cache holds the changed Sudoku page');

    // ---- 4. offline ----
    await A.context.setOffline(true);
    await A.page.goto(BASE);
    await A.page.waitForSelector('#mine-list a.game-card', { timeout: 8000 }).catch(() => {});
    check(await A.page.locator('#mine-list a.game-card').count() >= 3, 'offline: Home draws My games');
    await A.page.goto(BASE + 'games/sudoku/');
    check(await A.page.waitForSelector('.cell.given', { timeout: 8000 }).then(() => true, () => false) && (await A.page.textContent('h1')) === 'Sudoku!', 'offline: Sudoku (a My game) plays, new version');
    await A.page.goto(BASE + 'games/dice/');
    check(await A.page.evaluate(() => !!window.Dice && !!document.querySelector('header')), 'offline: Pip Climb (a My game) loads');
    await A.page.goto(BASE + 'games/snake/');
    check(await A.page.waitForSelector('#board', { timeout: 8000 }).then(() => true, () => false), 'offline: Snake (opened once) plays');
    for (const id of NOT_HOME) check(await playsOffline(A.page, id), 'offline: ' + id + ' (never on Home, never opened) loads');
    // A game whose files are not in the cache (a run cut short, Save-Data) still gets the friendly page.
    await A.page.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (/\/games\/gomoku\//.test(r.url)) await c.delete(r); } });
    await A.page.goto(BASE + 'games/gomoku/');
    await A.page.waitForSelector('#off1', { timeout: 8000 }).catch(() => {});
    check(/needs the internet once/.test(await A.page.textContent('body')) && /offline\.html\?game=gomoku/.test(A.page.url()), 'offline: a game not cached shows "needs the internet once"');
    check(await A.page.getAttribute('#off1-try', 'href') === 'games/gomoku/', 'its Try again goes back to the game');
    await A.page.screenshot({ path: path.join(OUT, 'offline-not-cached.png') });
    await A.context.setOffline(false);
    await A.context.close();

    // ---- 5. a second phone: Home once, Configuration shows the background run ----
    edit('sw.js', `CACHE_VERSION = '${NEW}'`, `CACHE_VERSION = '${startVer}'`);
    edit('games/sudoku/index.html', '<h1>Sudoku!</h1>', '<h1>Sudoku</h1>');
    T.write(APP);
    const all = P.allGames(LIST).length;
    const B = await phone();
    slow = 40;
    const tB = Date.now();
    await B.page.goto(BASE);
    await ready(B.page);
    await B.page.click('#menu-open');
    await B.page.click('#m-cfg');
    const sawBar = await B.page.waitForFunction(() => { const b = document.getElementById('off-bar'); return !b.hidden && b.value > 0; }, null, { timeout: 15000 }).then(() => true, () => false);
    check(sawBar, 'Configuration shows the background run: the progress bar shows and moves');
    // F16: the note only changes when the worker answers OFFLINE_INFO; a busy worker can send the bar's first
    // progress before that answer, so for a moment the note still has the words from before the run. Wait for
    // the note's state (5 s at most), then check the words. (Written up in F16-flaky/HANDOVER.md as a small UI lag.)
    await B.page.waitForFunction(() => / Saving the rest/.test(document.getElementById('off-help').textContent), null, { timeout: 5000 }).catch(() => {});
    const mid = await B.page.textContent('#off-help'), midSay = await B.page.textContent('#off-say');
    check(new RegExp('^\\d+ of ' + all + ' games ready offline\\. Saving the rest').test(mid) && /^Saving games\u2026 \d+%$/.test(midSay), 'while it runs: "' + mid + '" / "' + midSay + '"');
    const rose = await B.page.waitForFunction(() => { const m = /^(\d+) of \d+ games ready offline\. Saving/.exec(document.getElementById('off-help').textContent); return m && +m[1] > 12; }, null, { timeout: 30000 }).then(() => true, () => false);
    check(rose, 'the count goes up while it runs: "' + await B.page.textContent('#off-help') + '"');
    await B.page.screenshot({ path: path.join(OUT, 'cfg-offline-saving-390.png') });
    await B.page.waitForFunction((n) => document.getElementById('off-help').textContent === n + ' of ' + n + ' games ready offline.', all, { timeout: 120000 }).catch(() => {});
    check(await B.page.textContent('#off-help') === `${all} of ${all} games ready offline.` && await B.page.isDisabled('#off-all'), 'then the note says ' + all + ' of ' + all + ' games ready offline, the button is done');
    check(/Every game works offline/.test(await B.page.textContent('#off-say')), 'it says every game works offline');
    await B.page.screenshot({ path: path.join(OUT, 'cfg-offline-done-390.png') });
    slow = 0;
    console.log(`phone 2 (each game file 40 ms late): ${all} of ${all} ready ${Date.now() - tB} ms after the first visit`);
    check((await has(B.page, LIST)).length === 0, 'every precached file is in the cache');
    await B.context.setOffline(true);
    for (const id of NOT_HOME) check(await playsOffline(B.page, id), 'phone 2 offline: ' + id + ' (never opened) loads');
    await B.page.goto(BASE + 'games/xiangqi/');
    await B.page.screenshot({ path: path.join(OUT, 'offline-xiangqi-390.png') });
    await B.context.setOffline(false);
    // A later update keeps them all (and new games).
    edit('sw.js', `CACHE_VERSION = '${startVer}'`, `CACHE_VERSION = '${NEW}2'`);
    T.write(APP);
    log = [];
    await B.page.goto(BASE);
    await B.page.waitForSelector('#update-banner', { timeout: 20000 });
    const upd2 = log.map((r) => r[0]).filter((u) => !/^\.\/sw(-plan\.js|-files\.json|\.js)$/.test(u));
    check(upd2.length === 0, 'an update with no file change downloads no app file: ' + upd2.join(' '));
    await Promise.all([B.page.waitForEvent('load', { timeout: 10000 }), B.page.click('#update-reload')]);
    check(await allIn(B.page, 15000), 'after the update every game is still cached');   // F16: a wait on the cache, not 800 ms
    await B.context.close();

    // ---- 6. Save-Data: no background run; the button does it ----
    const C = await phone(true);
    log = [];
    await C.page.goto(BASE);
    await ready(C.page);
    await sleep(3000);
    check(log.every((r) => P.isShell(r[0], man) || mineFiles.includes(r[0]) || !LIST.includes(r[0])), 'Save-Data: only My games are downloaded');
    await C.page.click('#menu-open');
    await C.page.click('#m-cfg');
    await C.page.waitForFunction(() => /^12 of \d+ games ready offline/.test(document.getElementById('off-help').textContent), null, { timeout: 5000 }).catch(() => {});
    const help = await C.page.textContent('#off-help');
    check(new RegExp('^12 of ' + all + ' games ready offline\\. The rest: about [\\d.]+ MB to download\\.$').test(help), 'Save-Data: Configuration says the count and the size of the rest: ' + help);
    await C.page.screenshot({ path: path.join(OUT, 'cfg-offline-savedata-390.png') });
    log = [];
    await C.page.click('#off-all');
    check(await C.page.waitForFunction(() => { const b = document.getElementById('off-bar'); return !b.hidden && b.value > 0; }, null, { timeout: 5000 }).then(() => true, () => false), 'the button: the progress bar shows and moves');
    await C.page.waitForFunction(() => /Done/.test(document.getElementById('off-say').textContent), null, { timeout: 120000 }).catch(() => {});
    check(/Every game works offline/.test(await C.page.textContent('#off-say')) && (await has(C.page, LIST)).length === 0, 'the button caches every game');
    console.log(`all games offline by the button: ${log.length} downloads, ${kb(sum(log, 1))} raw, ${kb(sum(log, 2))} gzip`);
    await C.context.close();
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e)); failures++;
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(SRV, { recursive: true, force: true });
  }
  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  const errs = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e));
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(failures ? `e2e-sw-delta: ${failures} FAIL` : 'e2e-sw-delta: all pass');
  process.exit(failures ? 1 : 0);
})();
