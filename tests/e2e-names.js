// Browser test for the v1.19.1 renames (shown names only). Saves and Stats written by
// v1.19.0 (tests/fixtures/saves-v1.19.0.json, made from the v1.19.0 rules files) must still
// load under the same keys: the menu shows Continue with the new name, each game opens its
// old save, the Stats page shows the old counts under the new names. Also the Credits page
// (footer link, offline). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-names.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-names');
// 8700-8799, skipping 8765 (the local games app). Never 8000 (another app on this host).
let PORT = require('./e2e-port').freePortSync();   // v1.132.3: a free port the system picks (E2E_PORT if free), 127.0.0.1 only
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'saves-v1.19.0.json'), 'utf8'));

// id, save key, new shown name, old shown name, how the open game shows it kept the save
const GAMES = [
  { id: 'dice', key: 'og.dice.v2', name: 'Pip Climb', old: 'Dice Dungeon', code: 'R-48213' },
  { id: 'kingdoms', key: 'og.kingdoms.v1', name: 'Map Rivals', old: 'Tiny Kingdoms', code: 'Y11-01234' },
  { id: 'stacktac', key: 'og.stacktac.v1', name: 'Cup Cover', old: 'Stack Tac Toe', code: '' },
  { id: 'fivemoves', key: 'og.fivemoves.v1', name: 'Five Moves', old: null, code: 'U-31337' },
  { id: 'hive', key: 'og.hive.v1', name: 'Middle Letter', old: 'Word Hive', code: 'V-04242' },
  { id: 'tile', key: 'og.tile.v1', name: 'Tile Crawler', old: null, code: 'P-30517' }
];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  process.on('exit', () => server.kill());
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });

  // The v1.19.0 saves and Stats, under their unchanged keys.
  await page.evaluate((fx) => {
    for (const k in fx.saves) localStorage.setItem(k, JSON.stringify(fx.saves[k]));
    localStorage.setItem('og.stats.v1', JSON.stringify(fx.stats));
  }, FIX);
  await page.reload();
  await page.waitForSelector('#continue-list .c-row');

  // ---- menu: new names on the cards and in Continue ----
  const cards = await page.$$eval('a.card', (as) => as.map((a) => ({ href: a.getAttribute('href'), text: a.textContent })));
  for (const g of GAMES) {
    const c = cards.find((x) => x.href === 'games/' + g.id + '/');
    check(!!c && c.text.includes(g.name) && (!g.old || !c.text.includes(g.old)), `menu card games/${g.id}/ says "${g.name}"`);
  }
  const rows = await page.$$eval('#continue-list .c-row', (ls) => ls.map((l) => ({
    href: (l.querySelector('a.continue') || {}).getAttribute && l.querySelector('a.continue').getAttribute('href'),
    game: (l.querySelector('.c-game') || {}).textContent, code: (l.querySelector('.c-code') || {}).textContent })));
  for (const g of GAMES) {
    const r = rows.find((x) => x.game === g.name);
    check(!!r && (!g.code || r.code === g.code), `old save ${g.key}: Continue row "${g.name}"` + (g.code ? ' ' + g.code : '') + (r ? '' : ' [rows: ' + rows.map((x) => x.game).join(', ') + ']'));
  }
  const menuText = await page.textContent('body');
  check(['Dice Dungeon', 'Tiny Kingdoms', 'Stack Tac Toe', 'Word Hive'].every((n) => !menuText.includes(n)), 'menu shows none of the old names');
  check(await page.getAttribute('#credits-link', 'href') === 'credits.html' && (await page.textContent('#credits-link')).trim() === 'Credits', 'footer has a Credits link');

  // ---- each game opens its old save ----
  for (const g of GAMES) {
    await page.goto(BASE + 'games/' + g.id + '/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(600);
    const title = await page.title();
    check(title.startsWith(g.name + ' '), `${g.id}: page title "${title}"`);
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), g.key);
    const old = FIX.saves[g.key];
    const kept = !!saved && (old.code ? saved.code === old.code : true) &&
      (Array.isArray(old.moves) ? Array.isArray(saved.moves) && saved.moves.length === old.moves.length : true) &&
      (Array.isArray(old.found) ? Array.isArray(saved.found) && old.found.every((w) => saved.found.includes(w)) : true) &&
      (old.floor ? saved.floor === old.floor : true);
    check(kept, `${g.id}: the v1.19.0 save under ${g.key} is loaded and kept`);
    const body = await page.textContent('body');
    if (g.code) check(body.includes(g.code), `${g.id}: the page shows its code ${g.code}`);
  }

  // ---- Stats: old counts under the new names ----
  for (const g of GAMES) {
    await page.goto(BASE + '#stats-' + g.id);   // v1.211.0 each game's (i) sheet on the home page
    await page.waitForSelector(`#stats-${g.id}`);
    const h = await page.textContent('#gs-name');
    const played = await page.textContent(`#stats-${g.id} [data-field="played"] dd`).catch(() => null);
    check(h === g.name && played === '1', `Stats: ${g.id} is "${h}", played ${played} (the v1.19.0 record)`);
  }

  // ---- Credits ----
  await page.goto(BASE);
  await page.waitForSelector('#credits-link');
  await page.click('#credits-link');
  await page.waitForSelector('#credits h2');
  const cr = await page.textContent('#credits');
  check(cr.includes('Copyright (c) 2019 Preet Shihn') && cr.includes('THE SOFTWARE IS PROVIDED "AS IS"'), 'Credits: the full Rough.js MIT notice');
  check(cr.includes('WordNet 3.0 Copyright 2006 by Princeton University') && cr.includes('appear on ALL copies'), 'Credits: the WordNet 3.0 licence');
  check(cr.includes('12dicts') && cr.includes('Public Domain by Alan Beale') && cr.includes('claudedraw'), 'Credits: 12dicts (public domain) and the claudedraw note');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Credits: no sideways scroll at 390');
  await page.screenshot({ path: path.join(OUT, 'credits-390.png'), fullPage: true });

  // Offline: the Credits page comes from the cache.
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  let ok = false;
  try { await page.goto(BASE + 'credits.html'); await page.waitForSelector('#credits h2', { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
  check(ok, 'offline: credits.html loads from the cache');

  const real = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(real.length === 0, 'no page errors' + (real.length ? ': ' + real.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
