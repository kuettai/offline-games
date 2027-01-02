// Browser test for Pip Climb. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-dice.js [outDir] [shotsDir] [--shards N] [--only id,id]
//        [--tags tag,tag] [--changed[=base]] [--verbose] [--list] [--part K]   (--part K: only shard K of N; tools/gate.js)
// v1.38.1: the checks are split into sections (SECTIONS below). The sections run in N shards (default 3), each its own
// Node process, browser, server port (E2E_PORTS split per shard) and storage; each section starts from its own setup.
// Quiet by default: FAIL lines (with the section), one line a shard and a total. --verbose prints every PASS line in
// section order, as one long run did. --only runs some sections (mage, or mage:320 for one width); --tags runs the
// sections with a tag; --changed picks the tags from what `git diff <base>` (default main) touched; --list shows the sections picked. --shards 1: one process.
// Covers: menu card (Adventure), cover, the practice fight (drag + tap-tap, a wrong move,
// Skip, replay from How to play), map, a fight played through the page, rewards, reload and
// resume mid-fight, Pause, Exit + Continue, same code = same dice in a second browser, Daily,
// run over (score, share text, Paste a result, On this code), Stats, 320 px fit, offline, 0 external requests.
// v1.26.0: the Mage (unlock, wells, cast flow, mana, Aura, well +, rewards, a Mage win), Mute (Mage, Archer), rules 3 codes (N).
// v1.28.0: the Guardian (unlock after a Mage win, shields, Grudge meter, Thorns, Taunt, rewards, weapon +, a Guardian win), at 390 and 320.
// v1.30.0: Mage triangle d4 dice, Shock combo (Storm Well), Fireball and Fire Coat (Fire Well), Chill and Cold Crack (Rune Well).
// v1.31.0: foe guard (shield number), trait marks and tips, a boss trait, Herbs (half, then 1), a stuck die; 390 and 320.
// v1.35.0: the Herbs potion chip (fight, map, pick), an elite's heal, How to play (issue #3); 390 and 320.
// v1.39.0: quests (card line, Pause list, done toast, Lit, failed), Take 5 gold, gold Pips, Short text rows; 390 and 320.
// v1.43.0: class quests (Trap: Knotted Arrow, Ward: Kept Ward, Taunt: Sore Pride): card line, Pause, done, chip, reward, failed.
// v1.79.0: the cover sketch per class + weapon (data-art), the class line, no fade with reduced motion, no shift; 390 and 320.
// v1.81.0: the cover die shows the picked level (d6, the Mage's d4, the Magician's d10); the tumble; 390 and 320.
// v1.82.0: the cover door frame takes the class colour (coverart), with a darker shade; 390 and 320.
// v1.82.1: the Pause buttons in one column (pausecol): same width, 44 px, in order, no overlap; Escape resumes; 390 and 320.
// v1.82.1: reward cards fit the screen with Short text on and off (rewardfit): gear, artifact, hone, belt item, gift, elite; 390 and 320.
// v1.29.0: the Hero tree (locked, tabs, buy, prerequisites, Respec, a run gets it), threats (picker, kept, L3+N, foe hits), run-end Pips; 390 and 320.
// shotsDir: light + dark at 390 of every screen, and the fight at 320.
// Serves 127.0.0.1 on a random port 8700-8799 (never 8765, never 8000).
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn, execFileSync } = require('child_process');

// The sections, in run order. tags: what each covers (--tags, --changed). w: runs at 390 and 320 (one shard unit each).
// t: about how many seconds it takes (to balance the shards).
const SECTIONS = [
  { id: 'start', t: 27, tags: ['menu', 'cover', 'practice', 'map', 'fight', 'motion', 'reward', 'run', 'share', 'daily', 'stats'] },
  { id: 'xp', t: 8, w: 1, tags: ['map', 'xp', 'events', 'fight', 'reward', '320'] },   // v1.86.0 (was bossdoor)
  { id: 'mapextras', t: 9, tags: ['map', 'camp', 'chest', 'elite', 'reward'] },
  { id: 'howto', t: 2, tags: ['howto', 'practice'] },
  { id: 'levels', t: 5, tags: ['cover', 'levels', 'artifacts', 'stats', 'save'] },
  { id: 'thorns', t: 4, tags: ['fight', 'boss', 'stats', 'daily'] },
  { id: 'weapons', t: 8, tags: ['cover', 'weapons', 'warrior', 'status', 'fight'] },
  { id: 'archer', t: 20, tags: ['archer', 'howto', 'camp', 'gear'] },
  { id: 'w320', t: 7, tags: ['320', 'fight', 'archer', 'gear'] },
  { id: 'v125', t: 33, w: 1, tags: ['weapons', 'levels', 'reward', '320'] },
  { id: 'mage', t: 50, w: 1, tags: ['mage'] },
  { id: 'stats', t: 17, w: 1, tags: ['stats'] },
  { id: 'guardian', t: 22, w: 1, tags: ['guardian'] },
  { id: 'druid', t: 22, w: 1, tags: ['druid', 'tree'] },
  { id: 'magician', t: 20, w: 1, tags: ['magician', 'tree', 'fight'] },
  { id: 'perks', t: 14, w: 1, tags: ['tree', 'perks', 'shorttext', '320'] },
  { id: 'tree', t: 26, w: 1, tags: ['tree', 'threats', 'pips'] },
  { id: 'traits', t: 9, w: 1, tags: ['traits', 'herbs', 'fight'] },
  { id: 'pacts', t: 30, w: 1, tags: ['pacts', 'tree', 'weapons', 'duo'] },
  { id: 'mapart', t: 4, tags: ['map', 'art'] },
  { id: 'forks', t: 8, tags: ['map', 'forks', 'motion', '320'] },   // v1.173.0 map 4: richer forks
  { id: 'issue2', t: 7, tags: ['home', 'zoom', 'gear', 'shorttext', 'artifacts'] },
  { id: 'herbs', t: 15, w: 1, tags: ['herbs', 'shorttext', 'howto', 'elite'] },
  { id: 'quests', t: 14, w: 1, tags: ['quests', 'shorttext', 'pips', 'reward'] },
  { id: 'cquests', t: 20, w: 1, tags: ['quests', 'archer', 'mage', 'guardian'] },
  { id: 'paths', t: 14, w: 1, tags: ['paths', 'weapons', 'reward', 'boss', 'guardian'] },
  { id: 'arts41', t: 14, w: 1, tags: ['artifacts', 'fight', 'status', 'traits', 'threats'] },
  { id: 'bowtag', t: 4, w: 1, tags: ['archer', 'fight', 'shorttext', '320'] },   // v1.166.0 (F8) a bow's hidden extras
  { id: 'lit42', t: 6, w: 1, tags: ['quests', 'fight', 'howto'] },
  { id: 'notch', t: 16, w: 1, tags: ['notch', 'reward', 'camp', 'elite', 'tree', 'fight'] },
  { id: 'gifts', t: 14, w: 1, tags: ['gifts', 'tree', 'map', 'fight', 'artifacts', '320'] },
  { id: 'events', t: 8, w: 1, tags: ['map', 'events', 'save', '320'] },
  { id: 'fightfx', t: 30, w: 1, tags: ['fight', 'motion', 'fightfx', '320'] },
  { id: 'fightui', t: 30, w: 1, tags: ['fight', 'motion', 'fightfx', 'artifacts', 'gifts', 'herbs', 'druid', 'mage', '320'] },
  { id: 'uifix', t: 22, w: 1, tags: ['fight', 'gifts', 'boss', 'notch', 'paths', 'quests', 'shorttext', 'artifacts', '320'] },
  { id: 'hints', t: 12, w: 1, tags: ['reward', 'druid', 'warrior', 'mage', 'shorttext', '320'] },
  { id: 'foedice', t: 20, w: 1, tags: ['foedice', 'fight', 'magician', '320'] },
  { id: 'foedice2', t: 16, w: 1, tags: ['foedice', 'fight', 'map', 'camp', 'boss', 'guardian', 'magician', 'status', '320'] },
  { id: 'bosses3', t: 10, w: 1, tags: ['boss', 'traits', 'fight', 'status', '320'] },   // v1.93.0 the new bosses and traits
  { id: 'coverart', t: 8, w: 1, tags: ['cover', 'art', 'motion', '320'] },
  { id: 'coverdie', t: 6, w: 1, tags: ['cover', 'art', 'motion', 'mage', 'magician', '320'] },
  { id: 'lib', t: 14, w: 1, tags: ['lib', 'howto', 'shorttext', 'stats', '320'] },
  { id: 'pausecol', t: 6, w: 1, tags: ['pause', 'resign', 'shorttext', 'magician', '320'] },
  { id: 'rewardfit', t: 8, w: 1, tags: ['reward', 'shorttext', 'guardian', 'magician', 'druid', 'gifts', 'elite', '320'] },
  { id: 'r4', t: 14, w: 1, tags: ['tree', 'shop', 'pips', 'pacts', 'herbs', 'cover', 'fight', 'stats', '320'] },
  { id: 'sig', t: 10, w: 1, tags: ['tree', 'pacts', 'lib', 'stats', 'fight', 'guardian', '320'] },
  { id: 'won', t: 6, w: 1, tags: ['cover', 'levels', 'weapons', 'threats', '320'] },   // v1.88.0 won before
  { id: 'pactsw', t: 6, w: 1, tags: ['tree', 'pacts', 'cover', 'run', '320'] },   // v1.88.2 the pact switch
  { id: 'treeoff', t: 8, w: 1, tags: ['tree', 'cover', 'run', 'over', 'stats', '320'] },   // v1.168.0 a hero tree switched off for runs
  { id: 'arms', t: 12, w: 1, tags: ['magician', 'cover', 'weapons', 'fight', 'reward', '320'] },   // v1.94.0 the Armsmaster
  { id: 'freedice', t: 6, w: 1, tags: ['fight', 'status', 'reward', 'lib', '320'] },   // v1.95.0 Shake Off, Slip Free, Loose Knot
  { id: 'lib107', t: 8, w: 1, tags: ['lib', 'fight', 'traits', 'status', '320'] },   // v1.107.1 Statuses & tags, chips open the Library
  { id: 'icons', t: 8, w: 1, tags: ['fight', 'cover', 'reward', 'words', '320'] },   // v1.137.0 Icon text
  { id: 'iconsall', t: 14, w: 1, tags: ['fight', 'tree', 'lib', 'pacts', 'words', '320'] },   // v1.137.0 Icon text on everywhere
  { id: 'review153', t: 25, w: 1, tags: ['fight', 'howto', 'map', 'levels', 'pause', 'words', 'reward', '320'] },   // v1.153.0 the persona review's quick fixes
  { id: 'progress', t: 8, w: 1, tags: ['stats', 'cover', 'daily', 'tree', '320'] },   // v1.154.0 Your progress
  { id: 'fightfit', t: 14, tags: ['fight', 'pause', 'gear', 'shorttext', 'magician', '320'] },   // v1.168.2 the fight fits the screen
  { id: 'evart', t: 10, tags: ['events', 'art', '320'] },   // v1.171.0 a picture per ? event
  { id: 'wfx', t: 16, w: 1, tags: ['fight', 'motion', 'fightfx', 'wfx', '320'] },   // v1.345.0 weapon fx
  { id: 'offline', t: 3, tags: ['offline'] },
]; 
// --changed: a file picks tags; lines changed in the Pip Climb code pick tags by words.
const FILE_TAGS = { 'games/dice/dice-meta.js': ['tree', 'pacts', 'lib'], 'games/dice/meta/trees.js': ['tree', 'lib'], 'games/dice/meta/weapon-trees.js': ['tree', 'lib'],
  'games/dice/meta/pacts.js': ['pacts', 'tree', 'lib'], 'games/dice/meta/player.js': ['tree', 'pacts', 'threats'], 'games/dice/dice-lib.js': ['lib'], 'games/dice/map-art.js': ['map', 'art'], 'games/dice/art.js': ['art'], 'games/dice/event-art.js': ['events', 'art'],
  'games/dice/dice-stats.js': ['stats'], 'js/run.js': ['stats', 'share'], 'js/stats.js': ['stats'], 'js/menu.js': ['menu'], 'js/menu/draw.js': ['menu'], 'js/menu/lists.js': ['menu'], 'sw.js': ['offline'],
  'js/app.js': ['home', 'zoom'], 'css/common.css': ['home'] };
const WORD_TAGS = { pause: /pause|\bpz-|resign/i, quests: /quest|\blit\b/i, menu: /menu|continue/i, practice: /\btut|practice/i, map: /\bmap|floor|room|gate/i, motion: /anim|float|shake|lag\b/i,
  reward: /reward|offer/i, camp: /camp|\brest\b|upgrade/i, chest: /chest|\bkeys?\b/i, elite: /elite/i, howto: /howto|how to play/i,
  levels: /level/i, artifacts: /\barts?\b|artifact/i, save: /localStorage|og\.dice\.v/i, boss: /boss/i, daily: /daily/i, weapons: /weapon/i,
  warrior: /warrior|fury/i, status: /weak|clumsy|frozen|freeze/i, archer: /archer|\bbow|\baim|dodge|trap|corrode|quiver/i, gear: /gear|order/i,
  320: /@media|320/, mage: /mage|mana|\bwell|aura|spell|\bcast/i, guardian: /guardian|grudge|thorns|taunt/i, druid: /druid|grove|beast|boost|transform|\bowl\b|wyvern/i, tree: /tree|tnode|meta/i,
  threats: /threat/i, perks: /perk|honed/i, pips: /pips?\b/i, traits: /trait|\bguard\b/i, herbs: /herb/i, pacts: /pact|\bach\b/i, duo: /duo|two dice|split/i,
  notch: /notch/i, foedice: /\bfd|foe ?dice|fdice|lancet/i, events: /event/i, shorttext: /short/i, stats: /stats|record/i, share: /share/i, fight: /intent|\bfoe\b|tray|endTurn/i, cover: /cover/i, offline: /CACHE_VERSION|precache/i };

const ROOT = path.join(__dirname, '..');
// Flags: --shards N, --only a,b, --tags a,b, --changed[=base], --verbose, --list; the rest: outDir, shotsDir.
const OPT = { shards: 3, part: 0, only: null, tags: null, changed: null, verbose: false, list: false }, POS = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i], eq = a.indexOf('='), k = a.startsWith('--') ? (eq > 0 ? a.slice(2, eq) : a.slice(2)) : null;
  const val = () => (eq > 0 ? a.slice(eq + 1) : process.argv[++i]);
  if (k === 'shards') OPT.shards = Math.max(1, +val() || 1);
  else if (k === 'part') OPT.part = Math.max(1, +val() || 1);
  else if (k === 'only' || k === 'tags') OPT[k] = val().split(',').filter(Boolean);
  else if (k === 'changed') OPT.changed = eq > 0 ? a.slice(eq + 1) : 'main';
  else if (k === 'verbose' || k === 'list') OPT[k] = true;
  else if (k) throw new Error('unknown flag ' + a);
  else POS.push(a);
}
const OUT = POS[0] || path.join(ROOT, 'tests', 'out-dice');
const SHOTS = POS[1] || '';
const SHOTS31 = process.env.DICE_SHOTS31 || SHOTS;   // v1.31.0 screenshots (390 px, light) can go to their own folder
const TSHOTS = process.env.TREE_SHOTS || SHOTS;   // TREE_SHOTS (env): the v1.29.0 tree shots (the tree and pacts sections)
const SUB = '/' + path.basename(ROOT) + '/';
const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];

let failures = 0, UNIT = '';
let liveServer = null;
process.on('exit', () => { if (liveServer) try { liveServer.kill(); } catch (e) { /* gone */ } });
// In a shard each line carries its section (the runner sorts and counts them).
function check(ok, msg) {
  console.log((UNIT ? '@' + UNIT + '\t' : '') + (ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function free(port) {
  return new Promise((res) => {
    const s = net.createServer();
    s.once('error', () => res(false));
    s.listen(port, '127.0.0.1', () => s.close(() => res(true)));
  });
}
// E2E_PORTS=8770-8779 narrows the range (default 8700-8799).
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
// Map art (v1.31.0): the floor's stage is drawn behind the rooms, clicks go through it to every room,
// labels keep a paper edge, the gate face hides once the boss room is reached.
async function checkMapArt(page, check, floor, stage) {
  const r = await page.evaluate(() => {
    const svg = document.getElementById('fmap'), bg = svg.firstElementChild, boss = svg.querySelector('.node.boss');
    const sx = window.scrollX, sy = window.scrollY;
    const hits = [...svg.querySelectorAll('.node')].map((n) => {
      n.scrollIntoView({ block: 'center' });
      const c = Dice.mapOf(window.__dice.get()).pos[+n.dataset.n], q = svg.getScreenCTM(), el = document.elementFromPoint(q.a * c[0] + q.e, q.d * c[1] + q.f);
      return !!el && el.closest('.node') === n;
    });
    window.scrollTo(sx, sy);
    const gf = boss && boss.querySelector('.gateface');
    let hidden = null;
    if (gf) { const was = boss.classList.contains('here'); boss.classList.add('here'); hidden = getComputedStyle(gf).display === 'none'; if (!was) boss.classList.remove('here'); }
    return {
      stage: bg && bg.classList.contains('bg') ? bg.getAttribute('data-stage') : null,
      parts: bg ? bg.querySelectorAll('path').length : 0,
      pe: bg ? getComputedStyle(bg).pointerEvents : '', gpe: gf ? getComputedStyle(gf).pointerEvents : '',
      hits: hits.filter(Boolean).length, rooms: hits.length, want: Dice.mapOf(window.__dice.get()).boss + 1, gate: !!gf, hidden,
      edge: [...svg.querySelectorAll('text')].every((t) => getComputedStyle(t).paintOrder.startsWith('stroke') && getComputedStyle(t).stroke !== 'none'),
      icon: !!boss && !!boss.querySelector('.gateface + .g'),
    };
  });
  check(r.stage === stage && r.parts > 100, 'map art: floor ' + floor + ' draws stage ' + stage + ' (' + r.parts + ' pencil parts)');
  check(r.pe === 'none' && r.gpe === 'none' && r.hits === r.rooms && r.rooms === r.want, 'map art: floor ' + floor + ' art takes no taps, all ' + r.hits + '/' + r.want + ' rooms are on top');
  check(r.gate && r.icon && r.hidden === true, 'map art: floor ' + floor + ' boss door face under the crown, hidden once the boss room is reached');
  check(r.edge, 'map art: floor ' + floor + ' labels (Start, You, Boss) have a paper edge');
  const can = page.locator('#fmap .node.can >> nth=0');
  let ok = true;
  try { await can.click({ trial: true, timeout: 3000 }); } catch (e) { ok = false; }
  check(ok, 'map art: floor ' + floor + ' an open room takes a real tap');
}

// Play the current fight through the page: lift each die, drop it on the first card that
// lights up; End turn when nothing fits. Stops when the screen is no longer the fight.
// v1.75.0: a won fight's state leaves 'fight' at once while the win moment still shows the fight screen (Speed
// Normal / Fast), so "still fighting" reads the state too; and the win moment is waited out.
async function fighting(page) {
  if (await page.getAttribute('#dd', 'data-screen') !== 'fight') return false;
  if (await page.evaluate(() => { const s = window.__dice.get(); return !window.__dice.tut() && !!s && s.phase !== 'fight'; })) {
    await page.waitForFunction(() => document.getElementById('dd').dataset.screen !== 'fight', null, { timeout: 5000 });
    return false;
  }
  return true;
}
async function playFight(page, maxTurns) {
  for (let t = 0; t < (maxTurns || 30); t++) {
    if (!await fighting(page)) return;
    for (let k = 0; k < 12; k++) {
      const dice = await page.$$eval('#tray .die[data-d]', (ds) => ds.map((d) => d.dataset.d));
      let placed = false;
      for (const d of dice) {
        await page.click(`#tray .die[data-d="${d}"]`);
        if (await page.locator('#gear .eq.target').count()) { await page.click('#gear .eq.target >> nth=0'); placed = true; break; }
        await page.click(`#tray .die[data-d="${d}"]`);
      }
      if (!placed || !await fighting(page)) break;
    }
    if (!await fighting(page)) return;
    await page.click('#end');
  }
}
async function drag(page, from, to) {
  const a = await page.locator(from).boundingBox(), b = await page.locator(to).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + a.width / 2 + (b.x + b.width / 2 - a.x - a.width / 2) * i / 8, a.y + a.height / 2 + (b.y + b.height / 2 + 34 - a.y - a.height / 2) * i / 8);
  await page.mouse.up();
}

// ---- one shard: the sections in E2E_UNITS (id, or id:width), in order ----
async function worker() {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  if (TSHOTS) fs.mkdirSync(TSHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = ORIGIN + SUB.slice(1);
  const GAME = BASE + 'games/dice/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  liveServer = server;
  for (let i = 0; i < 30; i++) { await sleep(150); try { if ((await fetch(BASE + 'sw.js')).ok) break; } catch (e) { /* not up */ } }
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  // v1.68.0: every phone starts with fight Speed Off (no foe-turn wait, so a click right after End turn lands).
  // The fight effects section sets Normal / Fast itself.
  const newCtx = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const c = await newCtx(o);
    await c.addInitScript(() => { try { if (localStorage.getItem('og.dice.speed.v1') == null) localStorage.setItem('og.dice.speed.v1', 'off'); if (localStorage.getItem('og.dice.icons.v1') == null) localStorage.setItem('og.dice.icons.v1', 'off'); } catch (e) { /* no storage */ } });   // v1.137.0: the long texts the checks read (the icons section turns Icon text on)
    return c;
  };
  let context = null, page = null, s;
  const errors = [], requested = new Set();
  // The main page (390 px): a fresh context each section. setup: none (a new phone), 'cover' (practice done, light,
  // on the cover; lv: og.dice.level.v1), 'daily' (and today's Daily started, on the map), 'offline' (the menu, cache ready).
  const main = async (setup, lv) => {
    if (context) await context.close().catch(() => {});
    context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    context.on('request', (r) => requested.add(r.url()));
    page.on('dialog', (d) => d.accept());
    if (!setup) return;
    await page.goto(setup === 'offline' ? BASE : GAME);
    await page.evaluate((x) => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); if (x) localStorage.setItem('og.dice.level.v1', JSON.stringify(x)); }, lv || null);
    if (setup === 'offline') { await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 }); return; }
    await page.reload();
    if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    await page.waitForSelector('#cover.on');
    if (setup === 'daily') { await page.click('#daily'); await page.waitForSelector('#map.on'); }
  };
  // The saved storage of a run just started on floor 1 (practice done), for the map art section.
  const mapSnap = async () => {
    await main('cover'); await page.click('#new'); await page.waitForSelector('#map.on');
    const ls = await page.evaluate(() => JSON.stringify(localStorage));
    await context.close(); context = null;
    return ls;
  };
  const S = () => page.evaluate(() => window.__dice.get());
  // Walk into room n (a tap picks it, a second tap or Go enters; one open room is picked already).
  const goTo = async (n) => { await page.click(`#fmap .node[data-n="${n}"]`); if (await page.isVisible('#map.on #go')) await page.click('#go'); };
  const shotNow = async (name) => { if (SHOTS && !name.includes('-dark-')) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  // Write the run to storage and reload (the page reads it back paused), then Resume.
  const setRun = async (fn, arg) => {
  // v1.33.0: the sections before v1.33.0 play the plain weapon (a state set here drops the weapon -); the v1.33.0 section tests the -.
    await page.evaluate(([f, a]) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', 'a', f))(s, a); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, [fn, arg]);
    await page.reload();
    if (await page.isVisible('#resume')) await page.click('#resume');
  };
  // v1.23.0: Pip Climb is light only (data-theme-only), so no dark shots are taken.
  const shot = async (name, full) => { if (name.includes('-dark-')) return; if (SHOTS) await sleep(500); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); };
  const theme = async (t) => { await page.evaluate((x) => localStorage.setItem('og.theme.v1', x), t); };

  const SEC = {};
  const sec = (id, fn) => { SEC[id] = fn; };
  sec('start', async (SEC_W) => { await main();
  // ---- menu ----
  await page.goto(BASE);
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' installed');
  await page.goto(BASE + '#categories');   // v1.44.0: every game's card is in Categories
  const card = page.locator('a.card[href="games/dice/"]');
  check(await card.count() === 1 && (await card.textContent()).includes('Pip Climb'), 'menu card Pip Climb');
  const grp = await page.evaluate(() => { const a = document.querySelector('a.card[href="games/dice/"]'); const s = a.closest('section, .group'); return s ? s.textContent : ''; });
  check(grp.includes('Adventure'), 'the card sits in the Adventure group');
  await card.click();
  await page.waitForSelector('#cover.on');

  // ---- cover ----
  const today = await page.evaluate(() => Dice.dailyCode(undefined, 0, 'sword', Dice.RULES_NOW));   // v1.21.0: New run / Daily carry the weapon (RS- = Sword); v1.26.0: + N (rules 3)
  check(/^RSN-\d{6}$/.test(today) && (await page.textContent('#daily-code')) === today, 'cover: Daily shows today\u2019s code ' + today);
  check(await page.isVisible('#new') && await page.isVisible('#codeform') && !(await page.isVisible('#continue')), 'cover: New run, code box, no Continue yet');
  check((await page.textContent('#myruns')).includes('not played'), 'cover: Your runs says the Daily is not played');
  await page.fill('#code-in', 'R-12');
  await page.click('#codeform button');
  check((await page.textContent('#code-err')).includes('not a run code'), 'a bad code is refused with a short line');
  check(await page.$eval('#art-cover', (s) => s.querySelectorAll('path').length > 5), 'cover sketch drawn (Rough.js)');
  await theme('light'); await page.reload(); await shot('dice-1-cover-light-390', true);
  await theme('dark'); await page.reload(); await shot('dice-1-cover-dark-390', true);
  await theme('dark'); await page.reload();
  check(await page.getAttribute('html', 'data-theme') === 'light', 'Pip Climb stays light when the app theme is dark');
  await theme('light'); await page.reload();

  // ---- practice fight (first run only) ----
  await page.click('#new');
  await page.waitForSelector('#fight.on');
  check(await page.evaluate(() => !!window.__dice.tut()) && await page.isVisible('#skip') && !(await page.isVisible('#pause')), 'first New run opens the practice fight, with Skip');
  check((await page.textContent('#end')) === 'Roll' && (await page.textContent('#msg')).includes('Tap Roll'), 'step 1: Roll');
  await shot('dice-0-practice-light-390');
  await page.click('#end');
  const td = await page.$$eval('#tray .die', (ds) => ds.map((d) => d.querySelectorAll('i.p').length));
  check(JSON.stringify(td) === '[5,3,6,2]', 'practice dice 5 3 6 2: ' + td);
  check((await page.textContent('#msg')).includes('Put the 5 on Sword') && await page.locator('#gear .eq.tut-on').count() === 1, 'step 2 hint lights Sword');
  // A wrong move is refused.
  await page.click('#tray .die[data-d="3"]');
  await page.click('#gear .eq[data-c="0"]');
  check((await page.textContent('#msg')).startsWith('Follow the hint') && await page.evaluate(() => window.__dice.tut().fight.hp) === 12, 'a move off the script is refused');
  await page.click('#tray .die[data-d="3"]');
  // Step 2 by drag, step 3 and 4 by tap-tap.
  await drag(page, '#tray .die[data-d="0"]', '#gear .eq[data-c="0"]');
  check(await page.evaluate(() => window.__dice.tut().fight.hp) === 7, 'drag the 5 onto Sword: 12 -> 7');
  await page.click('#tray .die[data-d="1"]');
  check(await page.locator('#tray .die.lift').count() === 1 && await page.locator('#gear .eq.target').count() >= 1, 'tap lifts a die; fitting cards light up');
  await page.click('#gear .eq[data-c="1"]');
  check((await page.textContent('#me-block-n')) === '3' && (await page.getAttribute('#me-block', 'aria-label')) === 'Block 3', 'tap-tap the 3 onto Shield: Block 3 (v1.75.0: on the bar, shield + 3)');
  await page.click('#tray .die[data-d="2"]');
  await page.click('#gear .eq[data-c="3"]');
  check((await page.textContent('#foe-fx')).includes('Burn 3'), 'the 6 on Torch: Burn 3 (v1.39.0)');
  check((await page.textContent('#msg')).includes('End turn'), 'step 5: End turn');
  await page.click('#end');
  check(await page.evaluate(() => window.__dice.tut().fight.hp) === 4 && await page.evaluate(() => window.__dice.tut().hp) === 24, 'end turn: burn 3, the swing blocked');
  // Re-roll step: the two 1s.
  check((await page.textContent('#msg')).includes('Re-roll') && await page.locator('#reroll.tut-on').count() === 1, 'practice: the re-roll step lights Re-roll');
  await page.click('#tray .die[data-d="1"]');
  check(await page.evaluate(() => window.__dice.tut().fight.dice[1].on) === -1, 'practice: a die on a card is refused before the re-roll');
  await page.click('#reroll');
  await page.click('#tray .die[data-d="1"]');
  check((await page.textContent('#msg')).includes('two 1s'), 'practice: only the 1s can be picked');
  await page.click('#tray .die[data-d="0"]'); await page.click('#tray .die[data-d="2"]');
  check((await page.textContent('#end')) === 'Roll 2' && await page.locator('#tray .die.mark').count() === 2, 'practice: two dice picked, End turn reads Roll 2');
  await page.click('#end');
  const rrd = await page.evaluate(() => window.__dice.tut().fight.dice.map((x) => x.v));
  check(JSON.stringify(rrd) === '[4,5,6,3]' && await page.isDisabled('#reroll'), 'practice: re-rolled to 4 and 6, the 5 and 3 kept; no re-roll left: ' + rrd);
  await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="2"]');
  check(await page.locator('#gear .eq[data-c="2"] .slot.two .v').count() === 2, 'Cleaver shows the two halves');
  const two = await page.evaluate(() => window.__dice.tut().fight.dice.findIndex((x) => x.on < 0 && x.v === 2));
  await page.click(`#tray .die[data-d="${two}"]`); await page.click('#gear .eq[data-c="1"]');
  await page.click('#tray .die[data-d="1"]'); await page.click('#gear .eq[data-c="0"]');
  await page.waitForSelector('#tutdone.on');
  check((await page.textContent('#tut-go')) === 'Start my run' && await page.evaluate(() => localStorage.getItem('og.dice.tut.v1')) === '1', 'practice won; marked done; Start my run');
  await page.click('#tut-go');
  await page.waitForSelector('#map.on');
  s = await S();
  check(/^RSN-\d{5}$/.test(s.code) && s.rules === 3 && s.floor === 1 && s.at === -1, 'the run starts on its code: ' + s.code);
  check(!(await page.evaluate(() => !!window.__dice.tut())), 'practice state gone');

  // ---- map ----
  // v1.40.0: the floor's own map (7-11 rooms, from the code).
  const rooms1 = await page.evaluate(() => Dice.mapOf(window.__dice.get()).boss + 1);
  check(rooms1 >= 10 && rooms1 <= 14 && await page.locator('#fmap .node').count() === rooms1 && await page.locator('#fmap .node.can').count() === 1, 'map: ' + rooms1 + ' rooms, the start one open');
  // v1.40.0: links and room places as the map says: lines from the floor's edges, rooms centred in their rows.
  const geo = await page.evaluate(() => {
    const m = Dice.mapOf(window.__dice.get()), paths = [...document.querySelectorAll('#fmap path.edge')].map((p) => p.getAttribute('d'));
    const want = m.edges.map(([a, b]) => 'M' + m.pos[a][0] + ' ' + m.pos[a][1] + ' L' + m.pos[b][0] + ' ' + m.pos[b][1]);
    const rects = m.pos.map((p, n) => { const r = document.querySelector('#fmap .node[data-n="' + n + '"] rect.hit'); return r ? [+r.getAttribute('x') + 30, +r.getAttribute('y') + 27] : null; });
    return { edges: JSON.stringify(paths) === JSON.stringify(want), places: JSON.stringify(rects) === JSON.stringify(m.pos), rows: m.rows.map((r) => r.length).join('') };
  });
  check(geo.edges && geo.places, 'map: lines and rooms drawn from this floor\'s map (rows ' + geo.rows + ')');
  await checkMapArt(page, check, 1, '1');
  check((await page.textContent('#go')).startsWith('Fight:'), 'map button names the first fight: ' + (await page.textContent('#go')).trim());
  await sleep(2000);
  await shot('dice-2-map-light-390');
  await page.click('#go');
  await page.waitForSelector('#fight.on');
  s = await S();
  check(s.phase === 'fight' && (await page.textContent('#st-code')) === s.code && (await page.textContent('#st-v')) === '1', 'fight: code and Turn 1 in the status row');
  check((await page.textContent('#intent-t')).startsWith('Next: '), 'the intent shows: ' + await page.textContent('#intent-t'));
  check(await page.$eval('#foe-art', (s) => s.querySelectorAll('path').length > 3), 'the foe sketch is drawn');
  // A die that does not fit says why.
  const bad = await page.evaluate(() => { const s = window.__dice.get(); for (let d = 0; d < s.fight.dice.length; d++) for (let c = 0; c < s.gear.length; c++) if (Dice.why(s, d, c)) return [d, c]; return null; });
  if (bad) {
    await page.click(`#tray .die[data-d="${bad[0]}"]`);
    await page.click(`#gear .eq[data-c="${bad[1]}"]`);
    check((await page.getAttribute('#msg', 'class')).includes('spot') && /takes|used/.test(await page.textContent('#msg')), 'a die on the wrong card: a red line says why');
    await page.click(`#tray .die[data-d="${bad[0]}"]`);
  }
  // Reload mid-fight: same dice back.
  const dice1 = (await S()).fight.dice;
  await page.reload();
  await page.waitForSelector('#fight.on', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'reload mid-fight: back paused');
  await page.click('#resume');
  check(JSON.stringify((await S()).fight.dice) === JSON.stringify(dice1), 'reload mid-fight: the same fight and dice');
  // Same code in another browser: the same dice.
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();
  p2.on('dialog', (d) => d.accept());
  await p2.goto(GAME);
  await p2.evaluate(() => localStorage.setItem('og.dice.tut.v1', '1'));
  await p2.fill('#code-in', s.code.toLowerCase());
  await p2.click('#codeform button');
  await p2.waitForSelector('#map.on');
  await p2.click('#go');
  await p2.waitForSelector('#fight.on');
  check(JSON.stringify(await p2.evaluate(() => window.__dice.get().fight.dice)) === JSON.stringify(dice1), 'same code on another phone: the same first dice');
  await ctx2.close();
  // Pause hides the fight.
  await page.click('#pause');
  check(await page.isVisible('#pause-ov') && !(await page.isVisible('#gear')) && !(await page.isVisible('#tray')), 'Pause hides the gear and dice');
  await page.reload();
  check(await page.isVisible('#pause-ov'), 'paused after a reload');
  await page.click('#resume');
  check(await page.isVisible('#gear'), 'Resume shows the fight');
  await shot('dice-3-play-light-390');

  // ---- re-roll in a real fight: seeded, one a fight ----
  {
    const before = (await S()).fight.dice.map((x) => x.v);
    check(!(await page.isDisabled('#reroll')) && (await page.textContent('#reroll')).includes('2'), 'fight: Re-roll 2 is on (Normal: 2 a fight)');
    await page.click('#reroll');
    check(await page.locator('#tray.rr').count() === 1 && (await page.textContent('#end')) === 'Pick dice' && await page.isDisabled('#end'), 're-roll mode: pick dice first');
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#end')) === 'Roll 1', 'one die picked: Roll 1');
    await page.click('#end');
    const ss = await S();
    const want = await page.evaluate((x) => Dice.roll(x.seed, x.floor, x.at, x.fight.turn, 0, 101), ss);
    check(ss.fight.dice[0].v === want && JSON.stringify(ss.fight.dice.slice(1).map((x) => x.v)) === JSON.stringify(before.slice(1)), 're-roll: die 0 is the seeded roll (' + before[0] + ' -> ' + want + '), the rest stay');
    check(ss.fight.rrLeft === 1 && (await page.textContent('#reroll')).includes('1') && (await page.textContent('#msg')).includes('Rolled again'), 're-roll used: 1 left this fight');
    // A second phone on the same code, the same re-roll: the same face.
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p3 = await ctx3.newPage();
    await p3.goto(GAME);
    await p3.evaluate(() => localStorage.setItem('og.dice.tut.v1', '1'));
    await p3.fill('#code-in', ss.code); await p3.click('#codeform button');
    await p3.waitForSelector('#map.on'); await p3.click('#go'); await p3.waitForSelector('#fight.on');
    await p3.click('#reroll'); await p3.click('#tray .die[data-d="0"]'); await p3.click('#end');
    check(await p3.evaluate(() => window.__dice.get().fight.dice[0].v) === want, 'same code on another phone: the same re-roll');
    await ctx3.close();
  }
  // ---- motion: hit, foe hit, block, heal (v1.68.0: at Speed Normal) ----
  {
    await page.evaluate(() => localStorage.setItem('og.dice.speed.v1', 'normal'));
    await setRun(`const f = s.fight; f.hp = f.max = f.turnHp = 60; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 5; f.dice[1].v = 3; f.pBlock = 0;`);
    const sw = await page.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'sword'));
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${sw}"]`);
    await sleep(200);
    const m = await page.evaluate(() => ({ fl: [...document.querySelectorAll('.dd-float.hurt')].map((e) => e.textContent), lag: document.getElementById('foe-lag').getBoundingClientRect().width, bar: document.getElementById('foe-hpbar').getBoundingClientRect().width,
      anim: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.id === 'foe-art').length, slot: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.slot')).length }));
    check(m.fl.includes('\u22125'), 'your hit: a red \u22125 floats up from the foe: ' + m.fl);
    check(m.anim >= 1, 'your hit: the foe shakes');
    check(m.lag > m.bar, 'your hit: the red lag bar is still wider than the health bar (drains after): ' + Math.round(m.lag) + ' > ' + Math.round(m.bar));
    await shotNow('dice-6-hit-mid-light-390');
    await sleep(600);
    check(Math.abs(await page.evaluate(() => document.getElementById('foe-lag').getBoundingClientRect().width - document.getElementById('foe-hpbar').getBoundingClientRect().width)) < 1, 'the lag bar catches up');
    // Place a die and watch it fly to the card.
    const sh = await page.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'shield'));
    await page.click('#tray .die[data-d="1"]'); await page.click(`#gear .eq[data-c="${sh}"]`);
    await sleep(60);
    check(await page.evaluate(() => document.getAnimations().some((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.slot'))), 'a placed die flies into the card slot');
    await shotNow('dice-6-place-mid-light-390');
    // Foe hits for more than the block: lean, jolt, red flash, blue blocked.
    await page.evaluate(() => { const f = window.__dice.get().fight; f.foe = 'rat'; f.step = 0; f.stun = false; f.burn = 0; });
    await page.click('#end');
    await sleep(560);
    const h = await page.evaluate(() => ({ hurt: [...document.querySelectorAll('.dd-float.hurt')].map((e) => e.textContent), block: [...document.querySelectorAll('.dd-float.block')].map((e) => e.textContent),
      jolt: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.id === 'fight').length }));
    check(h.block.some((t) => t === '3 blocked'), 'block: a grey stamp "3 blocked" (the 3 struck through): ' + h.block);
    check(h.hurt.some((t) => t === '\u22122'), 'foe hit: a red \u22122 on your bar (Bite 4 + 1, block 3): ' + h.hurt);
    check(h.jolt >= 1, 'foe hit: the screen jolts');
    await shotNow('dice-6-foehit-mid-light-390');
    // Heal: green +n.
    await sleep(700);
    await setRun(`s.hp = 10; s.gear[s.gear.length - 1] = { id: 'herbs', up: false }; const f = s.fight; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 6;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${await page.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
    await sleep(200);
    check(await page.evaluate(() => [...document.querySelectorAll('.dd-float.heal')].some((e) => e.textContent === '+3')), 'heal: a green +3 rises (v1.31.0: Herbs heals half of a 6)');
    await shotNow('dice-6-heal-mid-light-390');
    // The same frames in dark.
    await sleep(900);
    await theme('dark');
    await setRun(`const f = s.fight; f.hp = f.max = f.turnHp = 60; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 5; f.dice[1].v = 3; f.pBlock = 0; s.hp = 20;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${sw}"]`);
    await sleep(200); await shotNow('dice-6-hit-mid-dark-390');
    await sleep(600);
    await page.click('#tray .die[data-d="1"]'); await page.click(`#gear .eq[data-c="${sh}"]`);
    await page.evaluate(() => { const f = window.__dice.get().fight; f.foe = 'rat'; f.step = 0; f.stun = false; f.burn = 0; });
    await page.click('#end');
    await sleep(560); await shotNow('dice-6-foehit-mid-dark-390');
    await sleep(900);
    await setRun(`s.hp = 10; s.gear[s.gear.length - 1] = { id: 'herbs', up: false }; const f = s.fight; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 6;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${await page.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
    await sleep(200); await shotNow('dice-6-heal-mid-dark-390');
    await theme('light');
    // Effects off: no motion; the number still shows (v1.345.0).
    await sleep(900);
    await page.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
    await setRun(`const f = s.fight; f.hp = f.max = f.turnHp = 60; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 5;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${sw}"]`);
    check(await page.evaluate(() => !!document.querySelector('.dd-float.hurt') && !document.getAnimations().some((a) => a.effect && a.effect.target && (a.effect.target.id === 'foe-art' || a.effect.target.id === 'fight'))), 'Effects off: the number still shows (v1.345.0), no shake');
    await page.evaluate(() => localStorage.removeItem('og.fx.v1'));
    // Reduced motion: the number still shows, nothing moves.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setRun(`const f = s.fight; f.hp = f.max = f.turnHp = 60; f.dice.forEach((x) => { x.on = -1; }); f.uses = {}; f.dice[0].v = 4;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${sw}"]`);
    await sleep(150);
    check(await page.evaluate(() => !!document.querySelector('.dd-float.hurt') && !document.getAnimations().some((a) => a.effect && a.effect.target && a.effect.target.id === 'foe-art')), 'reduced motion: the \u2212 number fades in, the foe does not shake');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await sleep(900);
    await setRun(`const f = s.fight; f.hp = f.turnHp = 8; f.max = 60; f.dice.forEach((x) => { x.on = -1; }); f.uses = {};`);
    await page.evaluate(() => localStorage.setItem('og.dice.speed.v1', 'off'));
  }

  // ---- play the fight through the page ----
  await playFight(page);
  s = await S();
  check(s.phase === 'reward' || s.phase === 'over', 'the first fight ends: ' + s.phase);
  if (s.phase === 'reward') {
    check(await page.locator('#picks .pick').count() === 3 && (await page.textContent('#pk-banner')).includes('beaten'), 'reward: banner and 3 picks');
    check(await page.isDisabled('#take'), 'Take waits for a pick');
    await page.click('#picks .pick >> nth=0');
    check(await page.getAttribute('#picks .pick >> nth=0', 'aria-pressed') === 'true' && !(await page.isDisabled('#take')), 'a pick lights up; Take is on');
    await shot('dice-4-reward-light-390');
    const before = (await S()).gear.length + (await S()).maxHp + (await S()).hp;
    await page.click('#take');
    await page.waitForSelector('#map.on');
    s = await S();
    check(s.gear.length + s.maxHp + s.hp !== before || s.gear.some((g) => g.up) || s.rerolls > 1, 'the pick is taken');
    check(await page.locator('#fmap .node.can').count() === await page.evaluate(() => Dice.choices(window.__dice.get()).length) && await page.locator('#fmap .node.can, #fmap .node.shut').count() === await page.evaluate(() => { const s = window.__dice.get(); return Dice.next(Dice.mapOf(s), s.at).length; }) && await page.locator('#fmap .node.done, #fmap .node.here').count() >= 1, 'map: the next rooms (2 or 3, v1.40.0) show (open, or shut with a reason), the start one done');
  }

  // ---- Back + Exit + Continue (back audit: on the map the top-left is Back, to the cover with the run kept; the cover's is Exit) ----
  check((await page.textContent('header a[data-exit]')).trim() === 'Back', 'map: the top-left button reads Back');
  await page.click('header a[data-exit]');
  await page.waitForSelector('#cover.on');
  check(await page.isVisible('#continue') && (await page.textContent('#continue-sub')).includes(s.code) && (await page.textContent('header a[data-exit]')).trim() === 'Exit', 'Back from the map: the cover, Continue ' + s.code + ', its Exit');
  await page.click('header a[data-exit]');
  await page.waitForURL(BASE);
  const cont = await page.evaluate(() => Menu.inProgress().map((x) => x.game.id + ' ' + x.info.code + ' ' + x.info.time));
  check(cont[0] === 'dice ' + s.code + ' Floor 1', 'menu Continue: ' + cont[0]);
  await page.goto(GAME);
  await page.waitForSelector('#map.on', { state: 'attached' });
  check(await page.isVisible('#pause-ov'), 'back from the menu: the run is there, paused');
  await page.click('#pz-cover');
  check(await page.isVisible('#continue') && (await page.textContent('#continue-sub')).includes(s.code), 'Start screen keeps the run: Continue ' + s.code);
  await page.click('#continue');
  await page.waitForSelector('#map.on');

  // ---- a run to its end: walk on, then lose on purpose ----
  for (let i = 0; i < 14 && (await S()).phase !== 'over'; i++) {
    const ph = (await S()).phase;
    if (ph === 'map') { await page.click('#fmap .node.can >> nth=0'); if (await page.isVisible('#go')) await page.click('#go'); }
    else if (ph === 'fight') {
      await page.evaluate(() => { window.__dice.get().hp = 1; window.__dice.get().fight.pBlock = 0; });
      await page.evaluate(() => { const f = window.__dice.get().fight; f.step = Dice.FOES[f.foe].moves.findIndex((m) => m.k === 'hit'); f.stun = false; });
      await page.click('#end');
    } else {
      // gate v1.278: wait for the pick screen to show (under load it can still be fading in), then use visible picks only
      await page.waitForSelector('#picks .pick:not(.poor):visible, #pass:visible', { timeout: 10000 }).catch(() => {});
      const pk = page.locator('#picks .pick:not(.poor):visible');
      if (!(await pk.count())) await page.click('#pass');
      else { await pk.first().click(); if (!(await page.isDisabled('#take'))) await page.click('#take'); else await page.click('#pass'); }
    }
    await sleep(100);
  }
  s = await S();
  check(s.phase === 'over' && await page.isVisible('#over.on'), 'run over screen');
  check((await page.textContent('#ov-banner')).startsWith('Run lost') && (await page.textContent('#ov-score')) === s.over.score.toLocaleString('en-US'), 'banner Run lost and the score ' + s.over.score);
  const share = await page.textContent('#sharebox');
  check(share.startsWith('Pip Climb\nCode ' + s.code + '\nLost on floor 1'), 'share text: ' + share.replace(/\n/g, ' | '));
  check(await page.locator('#versus tr.me').count() === 1, 'On this code: your row');
  const st = await page.evaluate(() => Stats.summary('dice'));
  check(st.played === 1 && st.won === 0 && st.best.all.score === s.over.score, 'Stats: 1 run, best score');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.dice.v2')).phase) === 'over', 'a finished run is saved as over (the menu shows no Continue for it)');
  // Paste a result.
  await page.click('#paste');
  await page.fill('#paste-in', 'hi\nPip Climb\nCode R-99999\nWon \u00b7 2,000 points \u00b7 20:00');
  await page.click('#pastebox button[type="submit"]');
  check((await page.textContent('#paste-err')).includes('R-99999'), 'a result for another code is refused');
  const theirs = 'Pip Climb\nCode ' + s.code + '\nLost on floor 2 \u00b7 1,234 points \u00b7 18:02\nRooms \u25a0';
  await page.fill('#paste-in', theirs);
  await page.click('#pastebox button[type="submit"]');
  const rows = await page.$$eval('#versus tr', (t) => t.map((r) => r.textContent));
  check(rows.length === 2 && rows[0].includes('Pasted 1') && rows[0].includes('1,234') && rows[0].includes('18:02'), 'Paste a result fills On this code (further first): ' + rows.join(' / '));
  await page.click('#paste'); await page.fill('#paste-in', theirs); await page.click('#pastebox button[type="submit"]');
  check((await page.textContent('#paste-err')).includes('already'), 'the same result twice is kept once');
  await page.click('#paste-x');
  await shot('dice-5-end-light-390', true);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await shot('dice-5-end-dark-390', true);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));

  // ---- Daily ----
  await page.click('#tocover');
  await page.click('#daily');
  await page.waitForSelector('#map.on');
  s = await S();
  check(s.code === today && s.daily && await page.isVisible('#daily-tag'), 'Daily starts ' + today + ' with the Daily tag');

  });
  sec('xp', async (SEC_W) => {
  // ---- v1.86.0 XP (no boss door): the bar by the weapon (map and fight), the line over the boss, every way open, '1 XP'
  // on the rooms, +1 XP after a win, a ? XP line that makes the weapon + and asks for its path; 390 and 320 ----
  const SHX = process.env.SHOTSXP || '';
  if (SHX) fs.mkdirSync(SHX, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name, el) => { if (!SHX) return; await p.waitForTimeout(450); const f = path.join(SHX, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f, fullPage: true }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', 'D', f))(s, window.Dice); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(150); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    const bar = (id) => p.evaluate((id) => {
      const el = document.getElementById(id); if (!el || el.hidden) return null;
      const r = el.getBoundingClientRect(), t = el.querySelector('.xpt').getBoundingClientRect(), f = el.querySelector('.xpt b').getBoundingClientRect();
      const cut = [...el.children].some((k) => { const q = k.getBoundingClientRect(); return q.right > r.right + 0.5 || q.left < r.left - 0.5 || k.scrollWidth > k.clientWidth + 1; });
      const fs = parseFloat(getComputedStyle(el).fontSize);
      return { txt: el.textContent, al: el.getAttribute('aria-label'), right: r.right, track: t.width, fill: f.width, cut, h: r.height, fs };
    }, id);
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    let b = await bar('map-xp');
    check(b && /^Sword-0 \/ 8 XP \u2192 Sword$/.test(b.txt) && b.al === 'Sword-: 0 of 8 XP. At 8 XP it becomes Sword.' && b.fill < 1, W + ' px v1.86.0 map: the XP bar by the weapon, 0 / 8 XP \u2192 Sword: ' + JSON.stringify(b));
    check((await p.textContent('#gate')) === 'Sword at 8 more XP' && /Battles give XP: a fight 1, an elite or boss 3/.test(await p.textContent('#map-msg')), W + ' px v1.86.0 map: the line over the boss and the note: ' + await p.textContent('#gate'));
    check(/, 1 XP/.test(await p.getAttribute('#fmap .node[data-n="0"]', 'aria-label')), W + ' px v1.86.0 the start fight says 1 XP');
    // After the start fight: 5 XP, every next room open (no door; a key for the chests).
    await vset(`s.at = 0; s.path[0] = [0]; s.cleared[0] = [0]; s.rooms = 1; s.foes = 1; s.fights = 1; s.xp = 5; s.keys = 1;`);
    b = await bar('map-xp');
    check(b && /5 \/ 8 XP/.test(b.txt) && Math.abs(b.fill / b.track - 5 / 8) < 0.08 && !b.cut && b.right <= W - 8 && b.h <= 48 && b.fs >= 12 && await sw() <= W, W + ' px v1.86.0 map: 5 / 8 fills 5/8 of the bar, fits, readable: ' + JSON.stringify(b));
    check(await p.locator('#fmap .node.shut').count() === 0 && await p.locator('#fmap .node.can').count() >= 2, W + ' px v1.86.0 no boss door: no shut room');
    check((await p.textContent('#gate')) === 'Sword at 3 more XP', W + ' px v1.86.0 the line over the boss counts down');
    await shot('map-xp');
    // Next to the boss with one battle won: the boss is open.
    await vset(`const m = D.mapOf(s); s.at = m.rows[4][0]; s.path[0] = [0, s.at];`);
    check(await p.locator('#fmap .node.boss.can').count() === 1, W + ' px v1.86.0 the boss is open with 1 battle won');
    // A fight: the bar over the gear.
    await vset(`const m = D.mapOf(s); s.at = 0; s.path[0] = [0]; D.enter(s, D.next(m, 0).find((n) => m.types[n] === 'fight'));`);
    await p.waitForSelector('#fight.on');
    b = await bar('me-xp');
    check(b && /^Sword-5 \/ 8 XP \u2192 Sword$/.test(b.txt) && !b.cut && b.right <= W - 8 && b.fs >= 12 && await sw() <= W, W + ' px v1.86.0 fight: the XP bar over the gear, fits: ' + JSON.stringify(b));
    await shot('fight-xp');
    // Win it: +1 XP in the win line.
    await vset(`Object.assign(s.fight, { hp: 1, block: 0, guard: 0, burn: 1 }); D.endTurn(s);`);
    await p.waitForSelector('#pick.on');
    check(/\+1 XP/.test(await p.textContent('#pk-banner')) && (await VS()).xp === 6, W + ' px v1.86.0 a fight won: +1 XP: ' + await p.textContent('#pk-banner'));
    // A ? event: Watch them play gives 2 XP; at 8 the plain Sword goes + and asks for its path, then the map.
    await vset(`s.phase = 'event'; s.offer = null; s.at = 5; s.ev = { id: 'bones', step: '' }; s.gear[0] = { id: 'sword', up: false }; s.xpN = 0; s.xp = 7;`);
    await p.waitForSelector('#event.on');
    const lines = await p.$$eval('#ev-lines .pick b', (x) => x.map((y) => y.textContent));
    check(lines.join('|') === 'Roll a die|Watch them play|Walk on' && /\+2 XP/.test(await p.textContent('#ev-lines')), W + ' px v1.86.0 Bone Dice Game: Watch them play, +2 XP: ' + lines.join(', '));
    await tapc('#ev-lines [data-ev="1"]'); await p.waitForSelector('#pick.on');
    check(/Your weapon grows/.test(await p.textContent('#pk-banner')) && /Sword\+/.test(await p.textContent('#pk-banner')) && await p.locator('#picks .pick.path').count() === 2 && /\+\+ at 17 XP/.test(await p.textContent('#picks')), W + ' px v1.86.0 the ? step to + asks for the path (++ at 17 XP): ' + await p.textContent('#pk-banner'));
    check(await sw() <= W, W + ' px v1.86.0 the path pick fits');
    await shot('event-path');
    await tapc('#picks .pick[data-i="0"]'); await tapc('#take'); await p.waitForSelector('#map.on');
    const st = await VS();
    check(st.phase === 'map' && st.gear[0].path === 'A' && st.xp === 9 && st.cleared[0].includes(5), W + ' px v1.86.0 the path taken: back on the map, the room done');
    b = await bar('map-xp');
    check(b && /9 \/ 17 XP \u2192 Sword\+\+$/.test(b.txt), W + ' px v1.86.0 map: 9 / 17 XP \u2192 Sword++: ' + (b && b.txt));
    await shot('map-xp-plus');
    // Mossy Shrine: 3 lines, Kneel and train last.
    await vset(`s.phase = 'event'; s.ev = { id: 'shrine', step: '' };`);
    await p.waitForSelector('#event.on');
    check(await p.locator('#ev-lines .pick').count() === 3 && /Kneel and train/.test(await p.textContent('#ev-lines')), W + ' px v1.86.0 Mossy Shrine: Kneel and train');
    // No step left: no bar, the line over the boss says Boss.
    await vset(`s.phase = 'map'; s.ev = null; s.xpN = 2; s.gear[0].up = 2;`);
    check(await bar('map-xp') === null && (await p.textContent('#gate')) === 'Boss', W + ' px v1.86.0 at ++: no bar');
    await cx.close();
  }
  });
  sec('mapextras', async (SEC_W) => { await main('daily');
  // ---- a map with an elite, a chest and keys; a locked chest; the camp choice ----
  {
    // v1.40.0: a row 1 chest that leads to a camp with a battle on past it, and a row 1 fight with a key.
    const { code, ch } = await page.evaluate(() => { for (let i = 0; i < 9999; i++) { const m = Dice.floorMap(i, 1); if (!m.rows[1].some((n) => m.types[n] === 'fight' && m.keys[n])) continue; for (const n of m.rows[1]) if (m.types[n] === 'chest' && Dice.mostFrom(m, n) >= Dice.GATE[0] - 1 && Dice.next(m, n).some((x) => m.types[x] === 'rest' && Dice.mostFrom(m, x) >= Dice.GATE[0] - 1)) return { code: 'R-' + String(i).padStart(5, '0'), ch: n }; } return {}; });
    await page.click('#pause'); await page.click('#pz-cover');
    await page.fill('#code-in', code); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    await setRun(`s.at = 0; s.path[0] = [0]; s.cleared[0] = [0]; s.rooms = 1; s.foes = 1; s.fights = 1; s.gold = 10;`);
    check(await page.locator('#fmap .node.elite').count() === 1 && await page.locator('#fmap .kmark').count() >= 1, 'map: one elite (skull) room and key marks');
    check(await page.locator(`#fmap .node.locked.shut[data-n="${ch}"]`).count() === 1 && (await page.getAttribute(`#fmap .node[data-n="${ch}"]`, 'aria-label')).includes('needs a key'), 'map: a chest with no key looks locked and is shut while a fight is open');
    check((await page.textContent('#map-bag')).includes('10 gold') && (await page.textContent('#map-bag')).includes('0 keys') && (await page.textContent('#map-bag')).includes('2 re-rolls'), 'map: gold, keys and re-rolls show: ' + await page.textContent('#map-bag'));
    await page.click(`#fmap .node[data-n="${ch}"]`, { force: true });
    check((await page.textContent('#toast')).includes('locked chest') && (await S()).at === 0, 'tapping the locked chest: you need a key, you stay');
    await shot('dice-2-map-elite-light-390');
    await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-2-map-elite-dark-390'); await theme('light'); await page.reload(); await page.click('#resume');
    // A locked chest you still walk into (a run saved before v1.19.2, or every way a locked chest).
    await setRun(`s.at = a; s.path[0].push(a); s.phase = 'chest'; s.locked = true; s.offer = [];`, ch);
    await page.waitForSelector('#pick.on');
    check((await page.textContent('#pk-banner')).includes('locked') && !(await page.isVisible('#take')) && (await page.textContent('#pass')) === 'Walk on', 'a chest with no key: locked, Walk on');
    await shot('dice-4-chest-locked-light-390');
    await page.click('#pass');
    await page.waitForSelector('#map.on');
    // The camp: sleep or upgrade, one only; an upgrade needs 20 gold.
    const rest = await page.evaluate(() => { const s = window.__dice.get(), m = Dice.mapOf(s); return Dice.next(m, s.at).find((n) => m.types[n] === 'rest'); });
    if (rest != null) {
      await goTo(rest);
      await page.waitForSelector('#pick.on');
      check((await page.textContent('#pk-banner')).includes('one only') && (await page.textContent('#pk-banner')).includes('You have 10 gold') && await page.locator('#picks .pick.poor').count() >= 1, 'camp: one only; with 10 gold the upgrades are out of reach');
      const live = await page.$$eval('#picks .pick:not(.poor) b', (b) => b.map((x) => x.textContent));
      check(live.length >= 2 && live.includes('Sleep') && live.includes('Train') && (await page.textContent('#picks')).includes('Upgrade \u00b7 20 gold'), 'camp with no gold: 2 live picks (Sleep, Train), upgrades show the price: ' + live.join(', '));
      await page.click('#picks .pick:not(.poor) >> nth=1');
      await shot('dice-4-camp-train-light-390');
      await page.click('#picks .pick.poor >> nth=0', { force: true });
      check((await page.getAttribute('#picks .pick.poor >> nth=0', 'aria-pressed')) === 'false' && (await page.textContent('#toast')).includes('20 gold'), 'tapping an upgrade you cannot pay for says why');
      await setRun(`s.gold = 30;`);
      check(await page.locator('#picks .pick.poor').count() === 0, 'with 30 gold the upgrades are on');
      await page.click('#picks .pick >> nth=1');
      await shot('dice-4-camp-light-390');
      await theme('dark'); await page.reload(); await page.click('#resume'); await page.click('#picks .pick >> nth=1'); await shot('dice-4-camp-dark-390'); await theme('light'); await page.reload(); await page.click('#resume');
      await page.click('#picks .pick >> nth=1');
      await page.click('#take');
      s = await S();
      check(s.gold === 10 && s.gear.some((g) => g.up) && s.phase === 'map', 'camp upgrade: 20 gold paid, a card is +, back to the map');
    } else check(false, 'no camp found next to the chest');
    // An elite fight: Elite tag, double red frame.
    const el = await page.evaluate(() => { const s = window.__dice.get(), m = Dice.mapOf(s); return m.types.indexOf('elite'); });
    await setRun(`s.at = Dice.prev(Dice.mapOf(s), a)[0]; s.phase = 'map';`, el);
    await goTo(el);
    await page.waitForSelector('#fight.on');
    check((await page.textContent('#foe-where')).includes('Elite') && await page.locator('#foe-art.elite').count() === 1, 'elite fight: Elite tag and a red frame');
    await shot('dice-3-elite-light-390');
    await setRun(`s.fight.hp = 1; s.fight.dice.forEach((x) => { x.on = -1; }); s.fight.uses = {};`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${await page.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'sword'))}"]`);
    await page.waitForSelector('#pick.on');
    const ban = await page.textContent('#pk-banner');
    check(ban.includes('Elite') && ban.includes('+20 gold') && ban.includes('+1 key') && ban.includes('+1 max health') && (await page.textContent('#picks')).includes('Rare gear'), 'elite won: +20 gold, +1 key, +1 max health, rare gear: ' + ban);
    await shot('dice-4-elite-reward-light-390');
    await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-4-elite-reward-dark-390'); await theme('light');
    await page.click('#pause'); await page.click('#pz-cover');
    await page.click('#daily');
    await page.waitForSelector('#map.on');
  }
  await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-2-map-dark-390');
  await page.click('#go'); await page.waitForSelector('#fight.on');
  await shot('dice-3-play-dark-390');
  // Lift a die for the screenshot of a lit card.
  await page.click('#tray .die[data-d="1"]');
  await shot('dice-3-play-lift-dark-390');
  await theme('light'); await page.reload(); await page.click('#resume');
  await page.click('#tray .die[data-d="1"]');
  await shot('dice-3-play-lift-light-390');
  await page.click('#tray .die[data-d="1"]');
  // Reward screen in dark.
  // v1.91.2: the Daily keeps Sword- (deals the die -1), so a rolled 1 dealt 0 and the foe lived on some days: every die is a 6.
  await page.evaluate(() => { window.__dice.get().fight.hp = 1; });
  await page.evaluate(() => { const s = window.__dice.get(); s.fight.block = 0; s.fight.dice.forEach((x) => { x.on = -1; x.v = 6; }); s.fight.uses = {}; });
  await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
  await page.waitForSelector('#pick.on');
  await page.click('#picks .pick >> nth=1');
  await theme('dark'); await page.reload(); await page.click('#resume'); await page.click('#picks .pick >> nth=1'); await shot('dice-4-reward-dark-390');
  await theme('light');

  });
  sec('howto', async (SEC_W) => { await main('daily');
  // ---- How to play: replay the practice ----
  await page.goto(GAME);
  await page.click('#pz-cover');
  await page.click('#howto summary');
  check((await page.textContent('#howto')).includes('Cleaver') && await page.locator('#howto .guide li').count() === 6, 'How to play: 6 picture steps and the gear table');
  const how = await page.textContent('#howto');
  check(['Re-roll', 'gold', 'key', 'elite', '250'].every((w) => how.includes(w)), 'How to play names re-roll, gold, keys, elites and the battle points');
  await page.click('#practice');
  await page.waitForSelector('#fight.on');
  check(await page.evaluate(() => !!window.__dice.tut()), 'Practice fight replays from How to play');
  await page.click('#skip');
  await page.waitForSelector('#cover.on');
  check(await page.isVisible('#continue'), 'Skip goes back to the cover; the Daily run is still there');

  });
  sec('levels', async (SEC_W) => { await main('cover');
  // ---- danger levels, artifacts, an old save ----
  {
    await page.goto(GAME);
    if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    check(await page.locator('#levels button').count() === 5 && await page.locator('#levels button:disabled').count() === 3, 'cover: 5 danger levels (v1.89.0: 0-3 and Zen); only Normal and Zen open on a new phone');
    await page.evaluate(() => localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 2, pick: 0 })));
    await page.reload();
    if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    check(await page.locator('#levels button:disabled').count() === 0, 'level 2 won: levels 0-3 and Zen open (v1.89.0: all of them)');
    await page.click('#levels button[data-lv="3"]');
    check((await page.getAttribute('#levels button[data-lv="3"]', 'aria-checked')) === 'true' && (await page.textContent('#level-rule')).includes('2 picks, not 3') && (await page.textContent('#level-rule')).includes('In all: foes +20% health, camps heal half, no re-rolls, 2 reward picks') && (await page.textContent('#level-rule')).includes('gets up once more') && (await page.textContent('#daily-code')).startsWith('R3SN-'), 'level 3 picked: its rule and all in effect show; the Daily code reads R3SN-: ' + await page.textContent('#daily-code'));
    await shot('dice-1-levels-light-390');
    await theme('dark'); await page.reload(); if (await page.isVisible('#pz-cover')) await page.click('#pz-cover'); await shot('dice-1-levels-dark-390'); await theme('light'); await page.reload(); if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    await page.click('#new');
    await page.waitForSelector('#map.on');
    s = await S();
    check(/^R3SN-\d{5}$/.test(s.code) && s.level === 3 && s.dice === 4 && s.rerolls === 0, 'New run on level 3: ' + s.code + ', 4 dice (v1.25.0), no re-rolls (v1.89.0)');
    check((await page.textContent('#st-code')) === s.code, 'the status row shows the level code');
    // v1.89.0 levels 0-3: an old save (best level 5, level 5 picked) reads as level 3; the threats show there.
    {
      const keep = await page.evaluate(() => [localStorage.getItem('og.dice.level.v1'), localStorage.getItem('og.dice.v2')]);
      await page.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 5, wonA: 4 })); });
      await page.reload(); if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
      await page.waitForSelector('#cover.on');
      check((await page.getAttribute('#levels button[data-lv="3"]', 'aria-checked')) === 'true' && await page.locator('#levels button').count() === 5 && await page.isVisible('#threats') && /^L3\+/.test(await page.textContent('#thr-lbl')),
        'v1.89.0 an old level 5 save: level 3 picked, 5 levels, threats on level 3');
      await page.evaluate((k) => { localStorage.setItem('og.dice.level.v1', k[0]); if (k[1]) localStorage.setItem('og.dice.v2', k[1]); }, keep);
      await page.reload(); if (await page.isVisible('#resume')) await page.click('#resume');
      if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    }
    // Artifacts under your health; tap one to read it; the Spyglass shows the move after next.
    await setRun(`s.arts = ['rabbit', 'spyglass', 'bone', 'lantern'];`);
    check(await page.locator('#map-arts button').count() === 4, 'map: the artifact row');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    check((await page.textContent('#me-bag-n')) === '4' && await page.isVisible('#intent-then') && (await page.textContent('#intent-then')).startsWith('Spyglass, then:'), 'fight: the bag shows 4 (v1.75.0); Spyglass shows the next move too');
    await page.click('#me-bag');
    check(await page.isVisible('#asheet') && await page.locator('#ash-list li').count() === 4 && /Lantern/.test(await page.textContent('#ash-list li[data-art="lantern"]')), 'tap the bag: the artifact sheet says what each does (v1.34.0, v1.75.0)');
    await page.click('#ash-close');
    check(await page.evaluate(() => { const s = window.__dice.get(); return Dice.needText(Dice.needOf(s, s.gear.findIndex((g) => g.id === 'torch'))); }) === '4+' && (await page.textContent('#gear')).includes('4+'), 'Lantern: the Torch card shows 4+ (v1.39.0: 5-6, one lower)');
    await shot('dice-3-arts-light-390');
    await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-3-arts-dark-390'); await theme('light'); await page.reload(); await page.click('#resume');
    // An artifact as a pick.
    await setRun(`s.fight = null; s.phase = 'reward'; s.won = { foe: 'goblin', kind: 'elite', turns: 3, points: 270, gold: 25, key: true, hp: 2 }; s.offer = [{ t: 'gear', id: 'bomb', up: true }, { t: 'art', id: 'boots' }, { t: 'reroll' }];`);
    check((await page.textContent('#picks')).includes('Thick Boots') && (await page.textContent('#picks')).includes('Artifact'), 'an artifact pick');
    await page.click('#picks .pick >> nth=1');
    await shot('dice-4-artifact-pick-light-390');
    await theme('dark'); await page.reload(); await page.click('#resume'); await page.click('#picks .pick >> nth=1'); await shot('dice-4-artifact-pick-dark-390'); await theme('light'); await page.reload(); await page.click('#resume');
    await page.click('#picks .pick >> nth=1');
    const g0 = (await S()).gear.length;
    await page.click('#take');
    s = await S();
    check(s.arts.includes('boots') && s.gear.length === g0, 'the artifact is held; no gear slot used');
    // Stats: best level won.
    const mx = await page.evaluate(() => { Stats.record('dice', { result: 'win', score: 10, level: 'all', extra: { level: 3 } }); Stats.record('dice', { result: 'win', score: 10, level: 'all', extra: { level: 1 } }); return Stats.summary('dice').max.level; });
    check(mx === 3, 'Stats: best level won = 3');
    // A run saved by v1.18 cannot carry on: it is dropped with a note.
    await page.evaluate(() => localStorage.setItem('og.dice.v1', JSON.stringify({ v: 1, code: 'R-11111', phase: 'map', floor: 2 })));
    await page.reload();
    if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
    check((await page.textContent('#old-note')).includes('R-11111') && await page.evaluate(() => localStorage.getItem('og.dice.v1') === null), 'an old v1.18 run: a note on the cover, the old save removed');
    await page.evaluate(() => localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 2, pick: 0 })));
  }

  });
  sec('thorns', async (SEC_W) => { await main('cover', { won: 2, pick: 0 });
  // ---- v1.20.1: a Thorn Shield kill ends the fight (it froze the screen); the last boss records the run ----
  {
    await page.fill('#code-in', 'R-48213'); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    const e0 = errors.length;
    await setRun(`s.gear.push({ id: 'thorns', up: false }); s.fight.hp = 2; s.fight.block = 0; s.fight.dice[0].v = 2;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${(await S()).gear.length - 1}"]`);
    await page.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    check(await page.isVisible('#pick.on') && (await S()).phase === 'reward' && errors.length === e0 && await page.evaluate(() => JSON.parse(localStorage.getItem('og.dice.v2')).phase) === 'reward',
      'Thorn Shield kill in a fight: the reward screen shows, saved, no page error');
    // Today's Daily on the floor-3 boss: a Thorn Shield kill wins and records the run.
    const day = await page.evaluate(() => Dice.dailyCode());
    await page.click('#pause'); await page.click('#pz-cover');
    await page.fill('#code-in', day); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    const st0 = await page.evaluate(() => Stats.summary('dice'));
    await setRun(`s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]]; s.fight.foe = 'king'; s.fight.hp = 2; s.fight.block = 0; s.fight.stun = false;
      s.gear.push({ id: 'thorns', up: false }); s.fight.dice[0].v = 2;`);
    await page.click('#tray .die[data-d="0"]'); await page.click(`#gear .eq[data-c="${(await S()).gear.length - 1}"]`);
    await page.waitForSelector('#over.on', { timeout: 3000 }).catch(() => {});
    const st1 = await page.evaluate(() => Stats.summary('dice'));
    const mine = await page.evaluate((c) => Run.results('dice', c).filter((r) => r.who === 'You'), day);
    check(await page.isVisible('#over.on') && (await page.textContent('#ov-banner')).startsWith('Run won') && errors.length === e0, 'Thorn Shield kills the Bone King: Run won screen, no page error');
    check(st1.played === st0.played + 1 && st1.won === st0.won + 1 && await page.evaluate(() => Stats.dailyDone('dice')) && mine.some((r) => r.won),
      'the run is recorded: Stats +1 won, Daily done, On this code row');
    await page.click('#tocover');
  }

  });
  sec('weapons', async (SEC_W) => { await main('cover');
  // ---- v1.21.0: starting weapons (unlocks, code letter), statuses, Freeze, Long Sword+ thrown, restarts ----
  {
    const lvSet = async (won) => { await page.evaluate((w) => localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: w, pick: 0 })), won); await page.reload(); if (await page.isVisible('#pz-cover')) await page.click('#pz-cover'); await page.waitForSelector('#cover.on'); };
    const open = () => page.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.disabled ? '-' : '+')).join(' '));
    await lvSet(-1);
    check(await open() === 'sword+ dual- long- fire-' && (await page.textContent('#weapon-rule')).includes('Dual Swords: win a run to open'), 'cover: only Sword is open before a win: ' + await open());
    check(/^R-\d{6}$/.test(await page.textContent('#daily-code')) === false && /^RSN-\d{6}$/.test(await page.textContent('#daily-code')), 'cover: the Daily code carries the weapon letter: ' + await page.textContent('#daily-code'));
    await lvSet(0);
    check(await open() === 'sword+ dual+ long- fire-', 'a run won opens Dual Swords');
    await lvSet(2);
    check(await open() === 'sword+ dual+ long+ fire+', 'level 2 won opens Long Sword and Fire Sword');
    await page.click('#weapons [data-wp="dual"]');
    check(await page.getAttribute('#weapons [data-wp="dual"]', 'aria-checked') === 'true' && /^RDN-\d{6}$/.test(await page.textContent('#daily-code')) && (await page.textContent('#weapon-rule')).startsWith('Dual Swords.'), 'pick Dual Swords: Daily RDN-, the rule shows');
    await shot('dice-1-cover-weapons-light-390', true);
    await page.click('#new');
    await page.waitForSelector('#map.on');
    let s = await S();
    check(/^RDN-\d{5}$/.test(s.code) && s.gear[0].id === 'dual' && s.rules === 3 && (await page.textContent('#gearline')).includes('Dual Swords'), 'New run: ' + s.code + ', Dual Swords in the bag');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    // Weak, Clumsy and Frozen on the fight screen; Shield frozen; the Dual Swords preview.
    await setRun(`delete s.gear[0].dn; s.fight.weak = 2; s.fight.clumsy = 2; s.fight.frozen = 1; s.fight.block = 0; s.fight.hp = 30; s.fight.max = 30; s.fight.dice[0].v = 4; s.fight.dice[1].v = 2; s.fight.dice[0].on = -1; s.fight.dice[1].on = -1;`);
    const fx = await page.textContent('#me-fx');
    check(fx.includes('Weak 2') && fx.includes('Clumsy 2') && fx.includes('Frozen 1') && await page.locator('#me-fx svg').count() === 3, 'status chips with icons and turns: ' + fx);
    check(await page.locator('#gear .eq.frozen[data-c="1"]').count() === 1 && (await page.textContent('#gear .eq[data-c="1"]')).includes('Frozen this turn'), 'Shield shows Frozen this turn');
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === '4 \u00d72, Weak \u22121 each = 6', 'Dual Swords preview: ' + await page.textContent('#gear .eq[data-c="0"] .pv'));
    await shot('dice-3-fight-status-light-390');
    await page.click('#tray .die[data-d="0"]');
    await page.click('#tray .die[data-d="1"]'); await page.click('#gear .eq[data-c="1"]', { force: true });
    check((await page.textContent('#msg')).includes('frozen this turn') && (await S()).fight.dice[1].on === -1, 'a frozen card refuses a die and says why');
    await page.click('#tray .die[data-d="1"]');
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
    check((await S()).fight.hp === 24 && (await page.textContent('#msg')).includes('hits twice: 6'), 'Dual Swords while Weak: 4 + 4 \u2212 2 = 6');
    // Restart turn from Pause: the die comes back, counted.
    await page.click('#pause');
    check(await page.isVisible('#pz-restart') && !(await page.isDisabled('#pz-turn')), 'Pause in a fight: Restart turn and Restart battle');
    await shot('dice-6-pause-restart-light-390');
    await page.click('#pz-turn');
    s = await S();
    check(!s.paused && s.restarts === 1 && s.fight.dice.every((x) => x.on < 0) && s.fight.turn === 1 && (await page.textContent('#msg')).includes('Same dice'), 'Restart turn: back to the start of the turn, 1 restart');
    // Not on the map: Restart is hidden there.
    // Long Sword+: a 1 throws it (6, dodge); v1.26.0: it is back 3 turns later.
    await page.click('#pause'); await page.click('#pz-cover');
    await page.fill('#code-in', 'RL-48213'); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    await page.click('#pause');
    check(await page.isHidden('#pz-restart'), 'Pause on the map: no restart');
    await page.click('#resume');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    // v1.25.0: a 4 deals 4 and blocks 1 (5 - 4); a 1 throws it, on the base sword too.
    await setRun(`s.fight.dice[0].v = 1; s.fight.dice[0].on = -1; s.fight.dice[1].v = 4; s.fight.dice[1].on = -1; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false; s.fight.block = 0; s.fight.hp = 40; s.fight.max = 40;`);
    await page.click('#tray .die[data-d="1"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === 'Deal 4, block 1' && (await page.textContent('#gear .eq[data-c="0"] p')).includes("block 5\u2212X"), 'Long Sword preview on a 4: Deal 4, block 1');
    await shot('v125-longsword-preview-4-light-390');
    await page.click('#tray .die[data-d="1"]');
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === 'Throw: 6, dodge all, back in 6', 'Long Sword (base) preview on a 1: the throw');
    await shot('v125-longsword-preview-1-light-390');
    await page.click('#tray .die[data-d="0"]');
    await setRun(`s.gear[0].up = true;`);
    const hp0 = (await S()).hp;
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === 'Throw: 6, dodge all, back in 6', 'Long Sword+ preview on a 1');
    await page.click('#gear .eq[data-c="0"]');
    check(await page.locator('#gear .eq.thrown[data-c="0"]').count() === 1 && (await page.textContent('#msg')).includes('back in 6 turns') && (await S()).fight.hp === 34 && (await page.textContent('#gear .eq[data-c="0"] .tagline')) === 'Back in 6', 'Long Sword+ thrown: 6 damage, the card shows Thrown, Back in 6 (v1.86.0)');
    await shot('dice-3-longsword-thrown-light-390');
    await page.click('#end');
    s = await S();
    check(s.hp === hp0 && (await page.textContent('#msg')).includes('dodge it all') && await page.locator('#gear .eq.thrown[data-c="0"]').count() === 1 && (await page.textContent('#gear .eq[data-c="0"] .tagline')) === 'Back in 5', 'the dodge: no health lost; next turn the sword is Back in 5 (v1.86.0: back 6; v1.66.0: back 4)');
    check((await page.getAttribute('#gear .eq[data-c="0"]', 'aria-label')).includes('thrown, back in 5 turns') && (await page.textContent('#gear .eq[data-c="0"] p')).includes('block 5\u2212X'), 'the thrown card says back in 5 turns and its own text again');
    await setRun(`s.hp = s.maxHp = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#end');
    check((await page.textContent('#gear .eq[data-c="0"] .tagline')) === 'Back in 4', 'the turn after: Back in 4');
    await setRun(`s.hp = s.maxHp = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#end');
    await setRun(`s.hp = s.maxHp = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#end');
    check((await page.textContent('#gear .eq[data-c="0"] .tagline')) === 'Back in 2', 'then: Back in 2');
    await setRun(`s.hp = s.maxHp = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#end');
    check((await page.textContent('#gear .eq[data-c="0"] .tagline')) === 'Back in 1', 'then: Back in 1');
    await setRun(`s.hp = s.maxHp = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#end');
    s = await S();
    check(await page.locator('#gear .eq.thrown[data-c="0"]').count() === 0 && !(s.fight.thrown[0] > s.fight.turn), 'six turns on: the Long Sword is back in hand');
    // Restart battle, then win on the Bone King: the restarts show on the result and in Stats per weapon.
    await page.click('#pause'); await page.click('#pz-fight');
    s = await S();
    check(s.restarts === 1 && s.fight.turn === 1 && !s.fight.thrown[0], 'Restart battle: back to turn 1, the Long Sword back');
    const w0 = await page.evaluate(() => Stats.summary('dice').sums.win_long || 0);
    await setRun(`s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]]; s.fight.foe = 'king'; s.fight.hp = 2; s.fight.block = 0; s.fight.dice[0].v = 5; s.fight.dice[0].on = -1;`);
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
    await page.waitForSelector('#over.on', { timeout: 3000 }).catch(() => {});
    const share = await page.textContent('#sharebox');
    check(share.startsWith('Pip Climb \u00b7 Long Sword\nCode RL-48213\nWon') && share.endsWith('Restarts 1'), 'share text names the weapon and the restarts: ' + share.replace(/\n/g, ' | '));
    check((await page.textContent('#ov-rows')).includes('Restarts (turn or battle)1') && (await page.textContent('#versus tr.me')).includes('1 restart'), 'run over and On this code show 1 restart');
    check(await page.evaluate(() => Stats.summary('dice').sums.win_long) === w0 + 1, 'Stats: a win with Long Sword');
    await page.click('#paste');
    await page.fill('#paste-in', 'Pip Climb \u00b7 Long Sword\nCode RL-48213\nLost on floor 2 \u00b7 999 points \u00b7 12:00\nRooms \u25a0\nRestarts 3');
    await page.click('#pastebox button[type="submit"]');
    check((await page.$$eval('#versus tr', (t) => t.map((r) => r.textContent).join(' / '))).includes('3 restarts'), 'a pasted result keeps its restarts');
    await page.click('#tocover');
    // v1.26.0 tuning: the Fire Sword at full burn hits with what would go past 5; burn drops by 1 after it ticks.
    await page.fill('#code-in', 'RFN-48213'); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    await setRun(`s.fight.dice.forEach((x) => { x.on = -1; }); s.fight.dice[0].v = 6; s.fight.burn = 5; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false; s.fight.block = 0; s.fight.hp = 40; s.fight.max = 40; s.hp = s.maxHp = 99;`);
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === 'Burn is full: hit 3' && (await page.textContent('#gear .eq[data-c="0"] p')).includes('past 5, hits instead') && (await page.textContent('#foe-fx')).includes('Burn 5'), 'Fire Sword preview at Burn 5 on a 6: Burn is full: hit 3');
    await shot('v126-firesword-spill-light-390');
    await page.click('#gear .eq[data-c="0"]');
    s = await S();
    check(s.fight.hp === 37 && s.fight.burn === 5 && (await page.textContent('#msg')).includes('Burn is full: Fire Sword hits for 3.'), 'Fire Sword spill-over: 3 damage at once, burn stays 5');
    await page.click('#end');
    s = await S();
    check(s.fight.hp === 32 && s.fight.burn === 4 && (await page.textContent('#foe-fx')).includes('Burn 4') && (await page.textContent('#msg')).includes('Burn drops to 4.'), 'end turn: burn 5 ticks, then drops to 4');
    await page.click('#pause'); await page.click('#pz-cover');
    // Old codes: R-48213 is the Sword with the old foes (no status in the red box).
    await page.fill('#code-in', 'R-48213'); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    s = await S();
    check(s.code === 'R-48213' && s.gear[0].id === 'sword' && s.rules === 1, 'an old code: Sword, old rules');
    await page.click('#pause'); await page.click('#pz-cover');
  }

  });
  sec('archer', async (SEC_W) => { await main('cover');
  // ---- v1.23.0: the Archer (class pick, bows, Aim, Dodge, Trap, Corrode), Heavy Hilt ----
  {
    const lvSet = async (won, extra) => { await page.evaluate(([w, x]) => localStorage.setItem('og.dice.level.v1', JSON.stringify(Object.assign({ won: w, pick: 0 }, x || {}))), [won, extra]); await page.reload(); if (await page.isVisible('#pz-cover')) await page.click('#pz-cover'); await page.waitForSelector('#cover.on'); };
    const cls = () => page.$$eval('#classes button', (b) => b.map((x) => x.dataset.cls + (x.disabled ? '-' : '+')).join(' '));
    const wps = () => page.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.disabled ? '-' : '+')).join(' '));
    const toCover = async () => { if (await page.isVisible('#pause')) { await page.click('#pause'); await page.click('#pz-cover'); } else if (await page.isVisible('#tocover')) await page.click('#tocover'); await page.waitForSelector('#cover.on'); };
    const play = async (code) => { await toCover(); await page.fill('#code-in', code); await page.click('#codeform button'); await page.waitForSelector('#map.on'); await page.click('#go'); await page.waitForSelector('#fight.on'); };
    await lvSet(-1);
    check(await cls() === 'warrior+ archer- mage- guardian- druid- magician-' && (await page.textContent('#class-rule')).includes('Archer: win a run to open') && (await page.textContent('#class-rule')).includes('Mage: win level 2 or higher to open'), 'cover: the Archer is locked before a win: ' + await cls());
    check(await wps() === 'sword+ dual- long- fire-', 'the Warrior keeps the v1.21 weapons');
    check((await page.textContent('#class-rule')).startsWith('Warrior. 24 health. Fury: hits you take power your next attack.'), 'cover: the Warrior pick says Fury: ' + await page.textContent('#class-rule'));
    // How to play follows the class: shared basics always, one class section, a link for the other.
    const how = () => page.$$eval('#howto section[data-class]', (x) => x.map((e) => e.dataset.class + (e.hidden ? '-' : '+')).join(' '));
    const howShot = async (name) => { if (SHOTS) { await page.evaluate(() => { document.getElementById('howto').open = true; }); await sleep(300); await page.locator('#howto').screenshot({ path: path.join(SHOTS, name + '.png') }); } };
    check(await how() === 'warrior+ archer- mage- guardian- druid- magician-' && (await page.textContent('#howto-other')).includes('the Archer opens after a win; the Mage opens after a level 2 win'), 'How to play, Archer locked: Warrior only; link: ' + await page.textContent('#howto-other'));
    await lvSet(0);
    check(await cls() === 'warrior+ archer+ mage- guardian- druid- magician-', 'a run won opens the Archer (not the Mage)');
    await page.click('#classes [data-cls="archer"]');
    check(await wps() === 'short+ longbow- cross- acid-' && (await page.textContent('#class-rule')).startsWith('Archer. 20 health'), 'Archer picked: only the Short Bow open (no Archer win yet): ' + await wps());
    check((await page.textContent('#weapon-rule')).includes('Long Bow: win a run as the Archer to open') && (await page.textContent('#weapon-rule')).includes('Acid Bow: win level 2 as the Archer to open'), 'cover: bow lock reasons: ' + await page.textContent('#weapon-rule'));
    await lvSet(5, { cls: 'archer' });
    check(await wps() === 'short+ longbow- cross- acid-', 'Warrior wins (level 3) open no bows');
    await lvSet(0, { cls: 'archer', wonA: 0 });
    check(await wps() === 'short+ longbow+ cross- acid-', 'an Archer win opens the Long Bow');
    await lvSet(1, { cls: 'archer', wonA: 1 });
    check(await wps() === 'short+ longbow+ cross+ acid-', 'an Archer win on level 1 opens the Crossbow');
    await lvSet(2, { cls: 'archer', wonA: 2 });
    check(await wps() === 'short+ longbow+ cross+ acid+', 'an Archer win on level 2 opens the Acid Bow');
    await lvSet(0, { wonA: 2 });
    check(await wps() === 'sword+ dual+ long- fire-', 'Archer wins count for the Warrior as runs won only (level 0 here)');
    await page.click('#classes [data-cls="archer"]');
    await page.click('#weapons [data-wp="cross"]');
    check(/^RAXN-\d{6}$/.test(await page.textContent('#daily-code')) && (await page.textContent('#weapon-rule')).startsWith('Crossbow.'), 'Crossbow picked: Daily ' + await page.textContent('#daily-code'));
    await shot('dice-1-cover-class-bow-light-390', true);
    await page.click('#classes [data-cls="warrior"]');
    check(/^RSN-\d{6}$/.test(await page.textContent('#daily-code')), 'back to the Warrior: its own pick (Sword) is kept: ' + await page.textContent('#daily-code'));
    await page.click('#classes [data-cls="archer"]');
    check(/^RAXN-/.test(await page.textContent('#daily-code')), 'and the bow pick is kept');
    check(await how() === 'warrior- archer+ mage- guardian- druid- magician-' && await page.textContent('#howto-other') === 'Show the other classes too (the Mage opens after a level 2 win; the Guardian opens after a Mage win; the Druid opens after a Guardian win; the Magician opens after a Druid win)', 'How to play, Archer picked: Archer section only: ' + await how());
    check(await page.$$eval('#howto section[data-class]', (x) => x.every((e) => !/Re-roll|Danger levels|Artifacts|Restart/.test(e.textContent))), 'shared basics (re-roll, levels, artifacts, restarts) sit outside the class sections');
    await page.click('#howto summary');
    check(await page.isVisible('#howto .guide') && await page.isVisible('#howto-archer') && !(await page.isVisible('#howto-warrior')), 'How to play open as the Archer: basics + Archer, no Warrior');
    await howShot('howto-archer');
    await page.click('#howto-other');
    check(await how() === 'warrior+ archer+ mage+ guardian+ druid+ magician+' && await page.getAttribute('#howto-other', 'aria-expanded') === 'true' && await page.textContent('#howto-other') === 'Hide the other classes', 'the link shows the Warrior and the Mage too');
    await page.click('#howto-other');
    check(await how() === 'warrior- archer+ mage- guardian- druid- magician-', 'and hides it again');
    await page.click('#classes [data-cls="warrior"]');
    check(await how() === 'warrior+ archer- mage- guardian- druid- magician-' && await page.textContent('#howto-other') === 'Show the other classes too (the Mage opens after a level 2 win; the Guardian opens after a Mage win; the Druid opens after a Guardian win; the Magician opens after a Druid win)', 'How to play, Warrior picked: Warrior section only');
    await howShot('howto-warrior');
    await page.click('#howto-other');
    check(await how() === 'warrior+ archer+ mage+ guardian+ druid+ magician+', 'the link shows the Archer and the Mage too');
    await page.click('#howto summary');
    await page.click('#classes [data-cls="archer"]');
    // A typed Archer code plays even when locked, and needs no practice fight.
    await lvSet(-1);
    await page.evaluate(() => { localStorage.removeItem('og.dice.tut.v1'); localStorage.removeItem('og.dice.tipA.v1'); });
    await page.fill('#code-in', 'ral-48213'); await page.click('#codeform button');
    await page.waitForSelector('#map.on');
    let s = await S();
    check(s.code === 'RAL-48213' && s.cls === 'archer' && s.hp === 20 && s.gear.map((g) => g.id).join() === 'longbow,dodge,trap,step,nock', 'a locked Archer code plays: ' + s.code + ', 20 health, 5 cards');
    check(!(await page.evaluate(() => window.__dice.tut())), 'no practice fight for the Archer');
    check(await how() === 'warrior- archer+ mage- guardian- druid- magician-', 'in a run, How to play follows the run\'s class (Archer code, Warrior on the cover)');
    await page.click('#go'); await page.waitForSelector('#fight.on');
    check((await page.textContent('#msg')).startsWith('Archer tip'), 'first Archer fight: a short tip');
    await page.evaluate(() => localStorage.setItem('og.dice.tut.v1', '1'));
    // Long Bow (v1.24.0): any number of dice, one shot: the first deals itself, each more die +1. it_e5eda82b: the first -1.
    await setRun(`s.fight.dice = [{ v: 4, on: -1 }, { v: 5, on: -1 }, { v: 6, on: -1 }, { v: 1, on: -1 }]; s.fight.hp = s.fight.max = 40; s.fight.block = 0; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false;`);
    await page.click('#tray .die[data-d="0"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === 'Deal 3; each more die +1', 'Long Bow preview on one die: ' + await page.textContent('#gear .eq[data-c="0"] .pv'));
    await page.click('#gear .eq[data-c="0"]');
    await page.click('#tray .die[data-d="1"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === '3 +1 = 4', 'Long Bow preview: 3 +1 = 4');
    await page.click('#gear .eq[data-c="0"]');
    await page.click('#tray .die[data-d="3"]');
    check((await page.textContent('#gear .eq[data-c="0"] .pv')) === '3 +1 +1 = 5', 'Long Bow preview, a 3rd die: 3 +1 +1 = 5');
    await page.click('#gear .eq[data-c="0"]');
    check((await S()).fight.hp === 35 && (await page.textContent('#msg')).includes('a shot of 5 (3 dice)'), 'Long Bow: 4, 5, 1 make a 5 shot (3 dice): ' + await page.textContent('#msg'));
    check(await page.locator('#gear .eq[data-c="0"] .slot.many .v').count() === 3 && await page.locator('#gear .eq[data-c="0"] .slot.many span:not(.v)').count() === 0, 'Long Bow card shows its 3 dice and no box for more (v1.25.0: 3 at most)');
    await page.click('#tray .die[data-d="2"]');
    check((await page.locator('#gear .eq[data-c="0"].nofit').count()) === 1 && (await page.textContent('#gear .eq[data-c="0"]')).includes('3 dice in this shot'), 'Long Bow: a 4th die does not fit');
    await page.click('#tray .die[data-d="2"]');
    await shot('v124-longbow-3-dice-light-390');
    // Aim: lift the 6, tap Aim; it comes back next turn, marked.
    await page.click('#tray .die[data-d="2"]');
    check(await page.locator('#tray .aimslot.target').count() === 1, 'a lifted die lights the Aim slot');
    await page.click('#tray .aimslot');
    s = await S();
    check(s.fight.aimV === 6 && await page.locator('#tray .aimslot.held').count() === 1 && (await page.textContent('#msg')).includes('waits for next turn'), 'Aim: the 6 waits in the Aim slot');
    await page.click('#end');
    s = await S();
    const aimed = s.fight.dice.findIndex((x) => x.aim);
    check(aimed >= 0 && s.fight.dice[aimed].v === 6 && await page.locator('#tray .die.aimed').count() === 1, 'next turn: the aimed 6 is back in the tray, marked');
    // Dodge: a 6 makes one hit of the next move miss ("Dodged!"), then it rests 2 turns.
    await setRun(`s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false; s.fight.pBlock = 0; s.fight.dice = [{ v: 6, on: -1 }, { v: 1, on: -1 }, { v: 3, on: -1 }]; s.fight.cd = {}; s.fight.aimV = null; s.fight.aimed = false;`);   // v1.33.0: a 1 on the split Trap is Weak 2
    const hpD = (await S()).hp;
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="1"]');
    check((await page.textContent('#me-fx')).includes('Duck ready'), 'Duck ready chip');
    await page.click('#tray .die[data-d="1"]'); await page.click('#gear .eq[data-c="2"]');
    check((await page.textContent('#foe-fx')).includes('Dazed 2') && (await page.textContent('#intent-t')).length > 0, 'Trap: the foe shows Dazed 2 (v1.153.0: one name)');
    check((await page.textContent('#foe-fx')).includes('\u221230%'), 'v1.92.0: the foe Weak chip shows \u221230%');
    await page.click('#end');
    await sleep(140);
    await shotNow('dice-3-archer-dodge-light-390');
    s = await S();
    check(s.hp === hpD && (await page.textContent('#msg')).includes('Dodged!'), 'Dodged! no health lost');
    check((await page.textContent('#gear .eq[data-c="1"]')).includes('Ready in 2') && (await page.textContent('#gear .eq[data-c="2"]')).includes('Ready in 2'), 'Dodge and Trap rest: Ready in 2');
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="1"]', { force: true });
    check((await page.textContent('#msg')).includes('ready again in 2'), 'a resting card says when it is ready');
    // Acid Bow: Corrode chip with stacks; Aim slot; each bow card.
    const bows = [['RAS-48213', 'short', 3], ['RAX-48213', 'cross', 5], ['RAA-48213', 'acid', 5]];
    for (const [code, id, v] of bows) {
      await play(code);
      await setRun(`s.fight.dice = [{ v: ${v}, on: -1 }, { v: 6, on: -1 }, { v: 1, on: -1 }, { v: 4, on: -1 }]; s.fight.hp = s.fight.max = 40; s.fight.block = ${id === 'cross' ? 4 : 0}; s.fight.corrode = ${id === 'acid' ? 3 : 0};`);
      await page.click('#tray .die[data-d="0"]');
      const pv = await page.textContent('#gear .eq[data-c="0"] .pv');
      const want = { short: 'Deal 1', cross: 'Deal 4 through Guard', acid: 'Deal 5 (Corrode +3), Corrode +1' }[id];   // v1.132.0: the Acid Bow half rounds down
      check(pv === want, id + ' preview: ' + pv);
      await shot('dice-3-bow-' + id + '-light-390');
      if (id === 'acid') {
        await page.click('#gear .eq[data-c="0"]');
        await page.click('#tray .die[data-d="1"]'); await page.click('#tray .aimslot');
        check((await page.textContent('#foe-fx')).includes('Corrode 4') && await page.locator('#foe-fx .fx-chip.corrode svg').count() === 1 && await page.locator('#tray .aimslot.held').count() === 1, 'Corrode chip with stacks (4) and the Aim slot holding a 6');
        await shot('dice-3-archer-aim-corrode-light-390');
        await theme('dark'); await page.reload(); await page.click('#resume'); await shot('dice-3-archer-aim-corrode-dark-390'); await theme('light'); await page.reload(); await page.click('#resume');
      }
    }
    // Win as the Archer on the Bone King: share text, Stats per class and bow.
    await play('RAX-48213');
    const w0 = await page.evaluate(() => [Stats.summary('dice').sums.win_archer || 0, Stats.summary('dice').sums.win_cross || 0]);
    await setRun(`s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]]; s.fight.foe = 'king'; s.fight.hp = 2; s.fight.block = 0; s.fight.dice[0].v = 6; s.fight.dice[0].on = -1;`);
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
    await page.waitForSelector('#over.on', { timeout: 3000 }).catch(() => {});
    const share = await page.textContent('#sharebox');
    check(share.startsWith('Pip Climb \u00b7 Archer \u00b7 Crossbow\nCode RAX-48213\nWon'), 'share text names class and bow: ' + share.replace(/\n/g, ' | '));
    const w1 = await page.evaluate(() => [Stats.summary('dice').sums.win_archer, Stats.summary('dice').sums.win_cross]);
    check(w1[0] === w0[0] + 1 && w1[1] === w0[1] + 1, 'Stats: a win as Archer and with Crossbow');
    const lvA = await page.evaluate(() => JSON.parse(localStorage.getItem('og.dice.level.v1')));
    check(lvA.wonA === 0 && lvA.won >= 0, 'an Archer win is kept as the best Archer level (wonA 0): ' + JSON.stringify(lvA));
    // Archer rewards: a fight offers Archer cards; Magic Quiver lights the row a die picks; Split Arrow copies a die.
    await play('RAS-48213');
    await setRun(`s.fight.hp = 1; s.fight.block = 0; s.fight.dice[0].v = 3; s.fight.dice[0].on = -1;`);
    await page.click('#tray .die[data-d="0"]'); await page.click('#gear .eq[data-c="0"]');
    await page.waitForSelector('#pick.on');
    const offer = await S();
    const archerIds = ['quick', 'cloak', 'firearrow', 'mark', 'herbs', 'split', 'sling', 'blow2', 'luck2', 'fieldkit', 'ladder', 'forked', 'snag', 'prey', 'wear', 'burr'];   // v1.33.0 + shared and Archer two-dice / split cards; v1.37.0 + the Weak cards
    check(offer.offer.filter((o) => o.t === 'gear').every((o) => archerIds.includes(o.id)) && offer.offer.some((o) => o.t === 'gear'), 'an Archer fight offers Archer cards: ' + offer.offer.map((o) => o.id || o.t).join(','));
    await shot('dice-4-archer-reward-light-390');
    check(await page.$$eval('#picks .pick', (x) => x.every((e) => { const t = e.querySelector('svg').dataset.tint; return !t || t === 'archer'; })), 'reward picks: Archer cards tinted green, others ink');
    await setRun(`s.phase = 'fight'; s.offer = null; s.won = null; s.gear = [{ id: 'short', up: false }, { id: 'magic', up: false }, { id: 'split', up: false }, { id: 'sling', up: false }, { id: 'step', up: false }, { id: 'nock', up: false }];
      s.fight = { foe: 'rat', hp: 40, max: 40, block: 0, burn: 0, rage: 0, stun: false, hex: 0, elite: false, key: false, add: 1, step: 0, turn: 1, dice: [{ v: 5, on: -1 }, { v: 2, on: -1 }, { v: 4, on: -1 }, { v: 6, on: -1 }], uses: {}, spent: {}, pBlock: 0, turnHp: 40, rr: 0, fixed: null, rrLeft: 2, rrN: 0, fx: true, weak: 0, clumsy: 0, freeze: 0, frozen: -1, dodge: false, thrown: {}, aimV: null, aimed: false, aimD: -1, evade: false, fweak: 0, corrode: 0, lb: {}, vol: {}, cd: {}, nock: null };`);
    await page.click('#tray .die[data-d="0"]');
    const mq = await page.$$eval('#gear .eq[data-c="1"] .mq li', (l) => l.map((x) => x.classList.contains('on') ? '+' : '-').join(''));
    check(mq === '--+' && (await page.textContent('#gear .eq[data-c="1"] .pv')) === 'Acid Arrow: deal 2, Corrode +2', 'Magic Quiver: a 5 lights the Acid Arrow row; preview: ' + await page.textContent('#gear .eq[data-c="1"] .pv'));
    const cut390 = await page.$$eval('#gear .eq-h b', (bs) => bs.filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
    check(cut390.length === 0, '390 px: every card name shows in full' + (cut390.length ? ': cut ' + cut390.join(', ') : ''));
    await shotNow('dice-3-archer-magic-light-390');
    await page.click('#tray .die[data-d="0"]');
    await page.click('#tray .die[data-d="1"]');
    check(await page.$$eval('#gear .eq[data-c="1"] .mq li', (l) => l.map((x) => x.classList.contains('on') ? '+' : '-').join('')) === '+--', 'Magic Quiver: a 2 lights the Steel Arrow row');
    await page.click('#tray .die[data-d="1"]');
    await page.click('#tray .die[data-d="2"]'); await page.click('#gear .eq[data-c="2"]');
    let sa = await S();
    check(sa.fight.dice.filter((x) => x.on < 0 && x.v === 4).length === 2 && sa.fight.cd[2] === 3, 'Split Arrow: a 4 gives a 4 and a copy 4; rests (ready on turn 3)');
    check(await page.locator('#gear .eq[data-c="2"] .slot.two .v').count() === 2, 'Split Arrow card shows the two dice');
    check(await page.$$eval('#gear .eq .eq-h > svg', (x) => x.every((e) => e.dataset.tint === 'archer' && getComputedStyle(e).color === 'rgb(47, 107, 58)')), 'Archer fight: every card icon is forest green');
    await shot('dice-3-archer-split-light-390');
    await page.click('#tray .die[data-d="3"]'); await page.click('#gear .eq[data-c="3"]');
    sa = await S();
    check(sa.fight.hp === 39 && sa.fight.sling === true, 'Sling Stone: deal 1, one more die next turn');
    await page.click('#end');
    sa = await S();
    check(sa.fight.dice.length === sa.dice + 1, 'next turn: one more die (' + sa.fight.dice.length + ')');
    // v1.39.0 (#10): a Dual Swords run has no Heavy Hilt curse.
    await play('RD-00042');
    check((await page.textContent('#me-bag-n')) === '0', 'Dual Swords: no Heavy Hilt curse (v1.39.0): the bag is empty');
    // Slow Crank (v1.23.1): a Crossbow run shows the curse; the first turn of a fight has 1 fewer die.
    await play('RAX-00042');
    await page.click('#me-bag');
    check(await page.locator('#ash-list li.curse[data-art="crank"]').count() === 1 && await page.locator('#ash-list li[data-art="crank"] svg').count() === 1, 'Crossbow: Slow Crank in the bag, a curse, with its icon');
    await page.click('#ash-close');
    sa = await S();
    if (sa.fight && sa.fight.turn === 1) check(sa.fight.dice.length === sa.dice - 1, 'Slow Crank: turn 1 rolls ' + sa.fight.dice.length + ' of ' + sa.dice + ' dice');
    await shot('dice-3-cross-crank-light-390');

    // ---- v1.24.0: card type strips and tags; the Gear order (map, camp), used in the fight ----
    const tyOf = () => page.$$eval('#gear .eq', (x) => x.map((e) => e.dataset.c + ':' + [...e.querySelectorAll('.ty i')].map((i) => i.className.replace('ty-', '')).join('+')).join(' '));
    await play('RS-00042');
    check(await tyOf() === '0:atk 1:def 2:util 3:atk', 'Warrior fight: Sword attack, Shield defense, Cleaver utility, Torch attack: ' + await tyOf());
    const tyc = await page.$$eval('#gear .eq .ty i', (x) => x.map((i) => getComputedStyle(i).backgroundColor).join(' '));
    check(tyc === 'rgb(166, 83, 0) rgb(36, 84, 138) rgb(107, 107, 102) rgb(166, 83, 0)', 'strip colours: orange attack, blue defense, grey utility: ' + tyc);
    // v1.25.0: a 4px strip with no shapes; the shape is a 12px mark after the name, in the type colour.
    const slim = await page.$$eval('#gear .eq', (x) => x.map((e) => { const t = e.querySelector('.ty').getBoundingClientRect(), m = e.querySelector('.eq-h b .tym svg'); return Math.round(t.width) + ':' + !e.querySelector('.ty svg') + ':' + (m ? Math.round(m.getBoundingClientRect().width) + getComputedStyle(m.parentNode).color : '-'); }));
    check(slim.join(' ') === '4:true:12rgb(166, 83, 0) 4:true:12rgb(36, 84, 138) 4:true:12rgb(107, 107, 102) 4:true:12rgb(166, 83, 0)', 'slim marks: 4px strips, no shape box, a 12px coloured mark by each name: ' + slim.join(' '));
    check(await page.$$eval('#gear .eq .tym i', (x) => x.every((i) => i.querySelector('use') && /#i-ty-(atk|def|util)$/.test(i.querySelector('use').getAttribute('href')))), 'every mark has its type shape');
    const eqH = await page.$$eval('#gear .eq', (x) => x.map((e) => Math.round(e.getBoundingClientRect().height)));
    check(eqH.every((h) => h <= 160), 'card heights back near v1.23 (v1.39.0: + the Torch quest line; ' + eqH.join(', ') + ' px)');
    check(await page.$$eval('#gear .eq', (x) => x.every((e) => /\((Attack|Defense|Utility)( and (Attack|Defense|Utility))?\)/.test(e.getAttribute('aria-label')))), 'each card says its type to a screen reader');
    await setRun(`s.gear.push({ id: 'thorns', up: false }); s.gear.push({ id: 'fang', up: true });`);
    check(await page.locator('#gear .eq .ty.two').count() === 2 && (await tyOf()).endsWith('4:def+atk 5:atk+def'), 'Thorn Shield and Fang+ split the strip in two: ' + await tyOf());
    await shot('v124-fight-types-warrior-light-390');
    // High contrast: the strips turn ink, the tag shapes stay.
    let hc = true;
    try { await page.emulateMedia({ contrast: 'more' }); } catch (e) { hc = false; }
    if (hc) {
      const hcs = await page.$$eval('#gear .eq .ty i', (x) => [...new Set(x.map((i) => getComputedStyle(i).backgroundColor))].join(' '));
      const hcm = await page.$$eval('#gear .eq .tym i', (x) => [...new Set(x.map((i) => getComputedStyle(i).color))].join(' '));
      check(hcs === 'rgb(17, 17, 17)' && hcm === 'rgb(17, 17, 17)' && await page.locator('#gear .eq .eq-h b .tym i use').count() === 8, 'high contrast: ink strips and ink marks, the shapes tell the types: ' + hcs + ' / ' + hcm);
      await page.emulateMedia({ contrast: 'no-preference' });
    } else check(true, 'high contrast: not emulated by this Playwright (skipped)');
    // The Archer: Long Bow attack, Duck / Trap / Step Back defense, Nock utility.
    await play('RAL-00042');
    check(await tyOf() === '0:atk 1:def 2:def 3:def 4:util', 'Archer fight types: ' + await tyOf());
    await shot('v124-fight-types-archer-light-390');
    // Reward and camp picks of a card carry the strip too.
    await setRun(`s.fight = null; s.phase = 'reward'; s.snapTurn = s.snapFight = null; s.won = { foe: 'rat', kind: 'fight', turns: 3, points: 120, gold: 10, key: false, hp: 2 }; s.offer = [{ t: 'gear', id: 'sling' }, { t: 'up', id: 'step' }, { t: 'heart' }];`);
    check(await page.locator('#picks .pick.typed .ty').count() === 2 && await page.locator('#picks .pick.typed .ty.two').count() === 1 && !(await page.isVisible('#pk-gear')),
      'reward: Sling Stone (attack + utility) and Step Back+ show their strips; no Gear button after a fight');
    // The Gear order from the map: buttons, focus stays on the moved card, a status line says where it is.
    await setRun(`s.phase = 'map'; s.offer = null; s.won = null; s.at = 0; s.path[0] = [0]; s.cleared[0] = [0];`);
    check(await page.isVisible('#map-gear'), 'map: a Gear button');
    await page.click('#map-gear'); await page.waitForSelector('#gearsheet.on');
    const gnames = () => page.$$eval('#gorder .gitem', (x) => x.map((e) => e.dataset.id).join());
    check(await gnames() === 'longbow,dodge,trap,step,nock' && await page.locator('#gorder .gitem .ty').count() === 5, 'Gear screen: the 5 cards in order, with type strips');
    // v1.25.0: the Long Bow is locked first: a lock, no dots, no move buttons; Duck's up button is off.
    check(await page.locator('#gorder .gitem.locked[data-p="0"] .gi-lock svg').count() === 1 && await page.locator('#gorder .gitem[data-p="0"] .grip, #gorder .gitem[data-p="0"] .btn.mv').count() === 0 &&
      await page.isDisabled('#gorder [data-mv="1"][data-dir="up"]'), 'Gear screen: the starting bow is locked first (lock icon, no moves)');
    for (let k = 4; k > 1; k--) await page.click(`#gorder [data-mv="${k}"][data-dir="up"]`);
    check(await gnames() === 'longbow,nock,dodge,trap,step', 'Nock moved up to just under the locked bow, 3 taps: ' + await gnames());
    check(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')) === 'Move Nock later' && (await page.textContent('#gorder-live')) === 'Nock: 2 of 5.',
      'at the top it can go, focus goes to Nock\u2019s later button; the status says 2 of 5');
    await page.keyboard.press('Enter');
    check(await gnames() === 'longbow,dodge,nock,trap,step', 'keyboard: Enter on the focused button moves Nock down');
    // Drag by the dots: Nock to the very top lands just under the locked bow.
    const g2 = await page.locator('#gorder .gitem[data-p="2"] .grip').boundingBox(), g0 = await page.locator('#gorder .gitem[data-p="0"]').boundingBox();
    await page.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2); await page.mouse.down();
    await page.mouse.move(g2.x + g2.width / 2, g0.y + 4, { steps: 8 }); await page.mouse.up();
    check(await gnames() === 'longbow,nock,dodge,trap,step', 'drag: Nock dragged to the top stops under the locked bow: ' + await gnames());
    let sg = await S();
    check(JSON.stringify(sg.order) === '[0,4,1,2,3]' && sg.gear.map((g) => g.id).join() === 'longbow,dodge,trap,step,nock', 'saved as s.order; the gear itself keeps the order you got it');
    await shot('v124-gear-order-light-390');
    await shot('v125-gear-locked-light-390');
    await page.click('#gs-done'); await page.waitForSelector('#map.on');
    check(await page.$$eval('#gearline .chip', (x) => x.map((e) => e.textContent).join()) === 'Long Bow,Nock,Duck,Trap,Step Back', 'map gear chips follow the order');
    // Saved: a reload keeps it; the fight shows the cards in this order and they work.
    await setRun(`Dice.startFight(s, 'rat', 0, false, false); s.fight.dice = [{ v: 6, on: -1 }, { v: 3, on: -1 }, { v: 2, on: -1 }]; s.fight.hp = s.fight.max = 40;`);
    check(await page.$$eval('#gear .eq', (x) => x.map((e) => e.dataset.c).join()) === '0,4,1,2,3', 'fight: cards in the saved order (the bow first, then Nock)');
    check(!(await page.isVisible('#map-gear')) && !(await page.isVisible('#gearsheet')), 'no Gear button or list in a fight');
    await page.click('#tray .die[data-d="1"]'); await page.click('#gear .eq >> nth=0');
    check((await S()).fight.hp === 38, 'fight: the 1st card shown (Long Bow) takes the die: 3 -1 = 2 damage');
    await shot('v124-fight-order-light-390');
    // The camp: a Gear button too.
    await setRun(`s.fight = null; s.phase = 'rest'; s.snapTurn = s.snapFight = null; s.offer = [{ t: 'rest', n: 8 }, { t: 'up', id: 'nock', cost: 20 }, { t: 'train', n: 3 }];`);
    check(await page.isVisible('#pk-gear') && await page.locator('#picks .pick.typed').count() === 1, 'camp: a Gear button; the upgrade shows its strip');
    await page.click('#pk-gear'); await page.waitForSelector('#gearsheet.on');
    await page.click('#gorder [data-mv="1"][data-dir="down"]');
    await page.keyboard.press('Escape'); await page.waitForSelector('#pick.on');
    check(JSON.stringify((await S()).order) === '[0,1,4,2,3]' && await page.evaluate(() => document.activeElement && document.activeElement.id) === 'pk-gear', 'camp: moved, Escape goes back to the camp, focus on Gear');
    // How to play: every card name in the tables has its type tags; the legend is there.
    const howTy = await page.$$eval('#howto th[data-card]', (x) => x.map((th) => th.dataset.card + ':' + [...th.querySelectorAll('.tym i')].map((i) => i.className.replace('ty-', '')).join('+')));
    const want = await page.evaluate((ids) => ids.map((id) => id + ':' + Dice.cardTypes(id).join('+')), howTy.map((t) => t.split(':')[0]));
    check(howTy.length >= 26 && JSON.stringify(howTy) === JSON.stringify(want), 'How to play: ' + howTy.length + ' card names carry their type tags');
    check(await page.locator('#howto-types .tyl .tym i').count() === 3, 'How to play: the card type legend');
    // v1.25.0: the Danger levels table, from D.LEVELS, each level's rule and all in effect.
    const lvRows = await page.$$eval('#howto-levels tr', (x) => x.map((r) => [...r.children].map((c) => c.textContent)));
    // v1.89.0 levels 0-3 and Zen: level 3 has the old levels 4 and 5.
    check(lvRows.length === 5 && lvRows[3][1] === 'No re-rolls. Rewards and chests show 2 picks, not 3. A boss heals you to 80%, an elite 7. Elites hit 2 harder, and each floor has one more elite. Each boss gets up once more with a quarter of its health.' && lvRows[3][2] === 'foes +20% health, camps heal half, no re-rolls, 2 reward picks, not 3, a boss heals to 80%, an elite 7, elites hit +4, 2 elites a floor, bosses get up once (1/4 health, hits +1), traits: fights 2, elites 2, bosses 1 boss trait + 2' && lvRows[3][3] === '\u00d72' && lvRows[4][3] === 'no score',
      'How to play: Danger levels table (5 rows; level 3 adds up): ' + JSON.stringify(lvRows[3]));
    await toCover();
  }

  });
  sec('w320', async (SEC_W) => {
  // ---- 320 px ----
  const small = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const sp = await small.newPage();
  sp.on('pageerror', (e) => errors.push(String(e)));
  sp.on('dialog', (d) => d.accept());
  await sp.goto(GAME);
  await sp.evaluate(() => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
  await sp.fill('#code-in', 'R-48213'); await sp.click('#codeform button');
  await sp.waitForSelector('#map.on');
  await sp.tap('#go');
  await sp.waitForSelector('#fight.on');
  await sp.waitForTimeout(400);  // the screen slides in 6 px (.22 s); measure after it
  const fit = await sp.evaluate(() => {
    const tr = document.getElementById('trayrow').getBoundingClientRect(), end = document.getElementById('end').getBoundingClientRect();
    const die = document.querySelector('#tray .die').getBoundingClientRect();
    return { sw: document.documentElement.scrollWidth, tb: tr.bottom, h: innerHeight, endTop: end.top, trTop: tr.top, die: die.width, endW: end.width };
  });
  check(fit.sw <= 320, '320 px: no sideways scroll (' + fit.sw + ')');
  check(fit.tb <= fit.h + 2 && fit.endTop >= fit.trTop, '320 px: the dice row and End turn stay on screen together ' + JSON.stringify(fit));
  check(Math.round(fit.die) === 40 && fit.endW >= 44, '320 px: dice 40 px, End turn >= 44 px');
  const tw = await sp.$$eval('#gear .eq .eq-h > svg', (x) => x.map((e) => (e.dataset.tint || '-') + ':' + getComputedStyle(e).color).join(' '));
  check(/^warrior:rgb\(138, 45, 31\)( warrior:rgb\(138, 45, 31\)){3}$/.test(tw), 'Warrior fight: the 4 card icons are brick red: ' + tw);
  check(await sp.$$eval('#gear .eq-h b', (x) => x.every((e) => getComputedStyle(e).color !== 'rgb(138, 45, 31)')), 'card names stay ink (tint on icons only)');
  // Tap-tap with touch at 320.
  const fs1 = await sp.evaluate(() => window.__dice.get().fight.hp);
  const pair = await sp.evaluate(() => { const s = window.__dice.get(); return [0, s.gear.findIndex((g) => g.id === 'sword')]; });
  await sp.tap(`#tray .die[data-d="${pair[0]}"]`); await sp.tap(`#gear .eq[data-c="${pair[1]}"]`);
  check(await sp.evaluate(() => window.__dice.get().fight.hp) < fs1, '320 px: tap-tap a die onto Sword hits');
  if (SHOTS) {
    await sp.screenshot({ path: path.join(SHOTS, 'dice-3-play-light-320.png') });
    await sp.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
    await sp.reload(); await sp.tap('#resume');
  }
  // v1.24.0 at 320: the type strips fit; the Gear list fits and moves a card.
  const sset = async (fn) => { await sp.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await sp.reload(); if (await sp.isVisible('#resume')) await sp.tap('#resume'); await sp.waitForTimeout(400); };
  await sset(`s.gear.push({ id: 'thorns', up: false });`);
  const tfit = await sp.evaluate(() => ({ sw: document.documentElement.scrollWidth, ok: [...document.querySelectorAll('#gear .eq')].every((e) => { const r = e.getBoundingClientRect(), t = e.querySelector('.ty').getBoundingClientRect(); return Math.round(t.width) === 4 && t.left >= r.left - 1.5 && t.height >= r.height - 2 && !!e.querySelector('.eq-h .tym'); }) }));
  check(tfit.sw <= 320 && tfit.ok, '320 px: every card has its full-height 4px type strip and a name mark, no sideways scroll ' + JSON.stringify(tfit));
  const cutT = await sp.$$eval('#gear .eq-h b', (bs) => bs.filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
  check(cutT.length === 0, '320 px with strips: every card name shows in full' + (cutT.length ? ': cut ' + cutT.join(', ') : ''));
  if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, 'v124-fight-types-warrior-light-320.png') });
  await sset(`s.fight = null; s.phase = 'map'; s.snapTurn = s.snapFight = null; s.at = 0; s.path[0] = [0]; s.cleared[0] = [0];`);
  await sp.tap('#map-gear'); await sp.waitForSelector('#gearsheet.on'); await sp.waitForTimeout(300);
  await sp.tap('#gorder [data-mv="3"][data-dir="up"]');
  const gfit = await sp.evaluate(() => ({ sw: document.documentElement.scrollWidth, btn: [...document.querySelectorAll('#gorder .btn.mv')].every((b) => b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44), order: window.__dice.get().order.join() }));
  check(gfit.sw <= 320 && gfit.btn && gfit.order === '0,1,3,2,4', '320 px: the Gear list fits; arrow buttons 44 px; a tap moves a card ' + JSON.stringify(gfit));
  if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, 'v124-gear-order-light-320.png'), fullPage: true });
  await sp.tap('#gs-done');
  // The Archer at 320: the Aim slot fits the dice row.
  await sp.evaluate(() => { localStorage.setItem('og.theme.v1', 'light'); localStorage.removeItem('og.dice.v2'); });
  await sp.reload();
  if (await sp.isVisible('#pz-cover')) await sp.tap('#pz-cover');
  await sp.fill('#code-in', 'RAA-48213'); await sp.click('#codeform button');
  await sp.waitForSelector('#map.on'); await sp.tap('#go'); await sp.waitForSelector('#fight.on');
  await sp.evaluate(() => { const s = window.__dice.get(); s.fight.corrode = 2; s.fight.dice.push({ v: 5, on: -1, aim: true }); localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
  await sp.reload(); await sp.tap('#resume');
  await sp.waitForTimeout(400);
  const afit = await sp.evaluate(() => {
    const tr = document.getElementById('trayrow').getBoundingClientRect(), a = document.querySelector('#tray .aimslot').getBoundingClientRect();
    return { sw: document.documentElement.scrollWidth, tb: tr.bottom, h: innerHeight, aw: a.width, ar: a.right };
  });
  check(afit.sw <= 320 && afit.tb <= afit.h + 2 && Math.round(afit.aw) === 40, '320 px Archer: Aim slot 40 px, no sideways scroll, dice row on screen ' + JSON.stringify(afit));
  if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, 'dice-3-archer-light-320.png') });
  // Magic Quiver at 320: three rows fit inside the card.
  await sp.evaluate(() => { const s = window.__dice.get(); s.gear[1] = { id: 'magic', up: true }; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
  await sp.reload(); await sp.tap('#resume'); await sp.waitForTimeout(400);
  await sp.tap('#tray .die[data-d="0"]');
  const mfit = await sp.evaluate(() => {
    const card = document.querySelector('#gear .eq[data-c="1"]'), r = card.getBoundingClientRect();
    const rows = [...card.querySelectorAll('.mq li')].map((l) => { const b = l.getBoundingClientRect(); return b.right <= r.right + 0.5 && b.left >= r.left - 0.5 && l.scrollWidth <= l.clientWidth + 1; });
    return { sw: document.documentElement.scrollWidth, rows: rows.join(), w: Math.round(r.width) };
  });
  check(mfit.sw <= 320 && mfit.rows === 'true,true,true', '320 px: Magic Quiver rows fit the card ' + JSON.stringify(mfit));
  // Card names show in full (2 lines at most, nothing clipped), e.g. "Magic Quiver+".
  const cut320 = await sp.$$eval('#gear .eq-h b', (bs) => bs.filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
  check(cut320.length === 0, '320 px: every card name shows in full' + (cut320.length ? ': cut ' + cut320.join(', ') : ''));
  if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, 'dice-3-archer-magic-light-320.png') });
  // v1.24.0 Long Bow with 3 dice at 320: the dice boxes wrap inside the card.
  await sset(`s.gear[0] = { id: 'longbow', up: false }; s.fight.dice = [{ v: 6, on: -1 }, { v: 1, on: -1 }, { v: 1, on: -1 }, { v: 5, on: -1 }]; s.fight.uses = {}; s.fight.lb = {}; s.fight.hp = s.fight.max = 40; s.fight.block = 0; s.fight.corrode = 0;`);
  for (const d of [0, 1, 2]) { await sp.tap(`#tray .die[data-d="${d}"]`); await sp.tap('#gear .eq[data-c="0"]'); }
  await sp.tap('#tray .die[data-d="3"]');
  const lfit = await sp.evaluate(() => {
    const card = document.querySelector('#gear .eq[data-c="0"]'), r = card.getBoundingClientRect();
    const boxes = [...card.querySelectorAll('.slot.many span')].every((b) => { const x = b.getBoundingClientRect(); return x.left >= r.left - 0.5 && x.right <= r.right + 0.5; });
    return { sw: document.documentElement.scrollWidth, boxes, n: card.querySelectorAll('.slot.many .v').length, pv: (card.querySelector('.pv') || {}).textContent, hp: window.__dice.get().fight.hp };
  });
  check(lfit.sw <= 320 && lfit.boxes && lfit.n === 3 && !lfit.pv && lfit.hp === 33, '320 px: Long Bow with 3 dice (6 -1 +1 +1 = 7 dealt) fits; a 4th die does not fit (v1.25.0) ' + JSON.stringify(lfit));
  if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, 'v124-longbow-3-dice-light-320.png') });
  if (SHOTS) {
    // The reward pick at 320: win the fight with one shot.
    await sp.evaluate(() => { const s = window.__dice.get(); s.fight.hp = 1; s.fight.block = 0; s.fight.dice[0] = { v: 3, on: -1 }; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await sp.reload(); await sp.tap('#resume'); await sp.waitForTimeout(400);
    await sp.tap('#tray .die[data-d="0"]'); await sp.tap('#gear .eq[data-c="0"]');
    await sp.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    await sp.waitForTimeout(400);
    await sp.screenshot({ path: path.join(SHOTS, 'dice-4-archer-reward-light-320.png') });
  }
  await small.close();

  });
  sec('v125', async (SEC_W) => {
  // ---- v1.25.0 at 390 and 320: slim marks, Long Sword split, the weapon going +, the locked weapon, level 3 picks, levels table ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const vshot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(350); };
    const vplay = async (code) => {
      await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350);
    };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tipA.v1', '1'); });
    // Fight with slim marks: the Warrior (two-type Thorn Shield, Fang+) and the Archer.
    await vplay('RS-00042');
    await vset(`s.gear.push({ id: 'thorns', up: false }); s.gear.push({ id: 'fang', up: true }); s.order = null;`);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, strip: [...document.querySelectorAll('#gear .eq .ty')].map((t) => Math.round(t.getBoundingClientRect().width)).join(),
      marks: [...document.querySelectorAll('#gear .eq')].map((e) => e.querySelectorAll('.eq-h b .tym svg').length).join(),
      cut: [...document.querySelectorAll('#gear .eq-h b')].filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).length }));
    check(m.sw <= W && m.strip === '4,4,4,4,4,4' && m.marks === '1,1,1,1,2,2' && m.cut === 0, W + ' px Warrior: 4px strips, one mark a type by each name (2 on two-type cards), names in full ' + JSON.stringify(m));
    await vshot('v125-fight-warrior');
    await vplay('RAL-00042');
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= W && await p.locator('#gear .eq .eq-h b .tym').count() === 5, W + ' px Archer: marks on all 5 cards');
    await vshot('v125-fight-archer');
    // Long Sword: preview 4 (deal 4, block 1) and 1 (the throw).
    await vplay('RL-48213');
    await vset(`s.fight.dice[0] = { v: 4, on: -1 }; s.fight.dice[1] = { v: 1, on: -1 };`);
    await tapc('#tray .die[data-d="0"]');
    check((await p.textContent('#gear .eq[data-c="0"] .pv')) === 'Deal 4, block 1', W + ' px Long Sword 4: Deal 4, block 1');
    await vshot('v125-longsword-preview-4');
    await tapc('#tray .die[data-d="0"]'); await tapc('#tray .die[data-d="1"]');
    check((await p.textContent('#gear .eq[data-c="0"] .pv')) === 'Throw: 6, dodge all, back in 6', W + ' px Long Sword 1: the throw');
    await vshot('v125-longsword-preview-1');
    // v1.25.0 Fury: two Cave Bat hits past your block give Fury +2 by your health; the next attack uses it.
    await vplay('RS-12345');
    await vset(`s.fight.foe = 'bat'; s.fight.step = 0; s.fight.stun = false; s.fight.add = 0; s.fight.hp = s.fight.max = 40; s.fight.block = 0; s.fight.dice.forEach((x) => { x.on = -1; x.v = 6; }); s.hp = s.maxHp;`);
    await tapc('#end'); await p.waitForTimeout(400);
    const fu = await p.evaluate(() => { const c = document.querySelector('#me-fx .fury'), hp = document.getElementById('me-hp'); if (!c) return null; const r = c.getBoundingClientRect(), h = hp.getBoundingClientRect();
      return { t: c.textContent, near: !!c.closest('#me-row') && Math.abs(r.bottom - h.top) < 40, sw: document.documentElement.scrollWidth, f: window.__dice.get().fight.fury, msg: document.getElementById('msg').textContent }; });
    check(fu && fu.t === 'Fury +2' && fu.f === 2 && fu.near && fu.sw <= W && /Fury \+2/.test(fu.msg), W + ' px Fury: 2 hits give a Fury +2 chip by your health ' + JSON.stringify(fu));
    await vshot('v125-fury', '#fight');
    await vset(`s.fight.dice = [{ v: 3, on: -1 }, { v: 3, on: -1 }]; s.fight.uses = {};`);
    await tapc('#tray .die[data-d="0"]');
    const fpv = await p.textContent('#gear .eq[data-c="0"] .pv');
    check(fpv === 'Deal 5 (Fury +2)', W + ' px Fury: the Sword preview adds it: ' + fpv);
    await vshot('v125-fury-preview');
    await tapc('#gear .eq[data-c="0"]');
    check(await p.locator('#me-fx .fury').count() === 0 && (await p.evaluate(() => window.__dice.get().fight.fury)) === 0, W + ' px Fury: used by the Sword, the chip is gone');
    await p.waitForTimeout(600);
    // v1.25.0 Prism Quiver: the aimed die has a rainbow ring; lifted, 3 numbers show above it; tap one, then place it.
    await vplay('RAS-12345');
    await vset(`s.arts.push('prism'); s.fight.foe = 'rat'; s.fight.step = 0; s.fight.stun = false; s.fight.hp = s.fight.max = 40; s.fight.block = 0; s.fight.corrode = 0;
      s.fight.dice = [{ v: 6, on: -1 }, { v: 6, on: -1 }, { v: 3, on: -1, aim: true, v0: 3 }, { v: 5, on: -1, aim: true, v0: 5 }]; s.fight.uses = {};`);
    const ring = await p.evaluate(() => { const d = document.querySelector('#tray .die[data-d="2"]'); return { prism: d.classList.contains('prism'), bg: getComputedStyle(d).backgroundImage }; });
    check(ring.prism && /conic-gradient/.test(ring.bg), W + ' px Prism Quiver: the aimed die has a rainbow ring');
    await tapc('#tray .die[data-d="2"]');
    const pk = await p.evaluate(() => { const g = document.querySelector('.prism-pick'); if (!g) return null; const r = g.getBoundingClientRect();
      return { n: [...g.querySelectorAll('.pv-b')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '')).join(), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0, sw: document.documentElement.scrollWidth }; });
    check(pk && pk.n === '2,3*,4' && pk.inside && pk.sw <= W, W + ' px Prism Quiver: lifted, it shows 2, 3, 4 above it ' + JSON.stringify(pk));
    await vshot('v125-prism-expanded');
    await tapc('.prism-pick .pv-b[data-pv="4"]');
    const after = await p.evaluate(() => ({ v: window.__dice.get().fight.dice[2].v, lift: document.querySelector('#tray .die[data-d="2"]').classList.contains('lift'), on: (document.querySelector('.pv-b.on') || {}).textContent }));
    check(after.v === 4 && after.lift && after.on === '4', W + ' px Prism Quiver: tap 4, the die is a 4 and still lifted ' + JSON.stringify(after));
    await vshot('v125-prism-picked');
    await tapc('#gear .eq[data-c="0"]');
    check((await p.evaluate(() => window.__dice.get().fight.hp)) === 38, W + ' px Prism Quiver: the 4 goes on the Short Bow (v1.132.0: deal 4 -2)');
    if (W === 390) {
      // Drag: lift the aimed 5, make it a 4, drag it onto the bow.
      await p.click('#tray .die[data-d="3"]'); await p.click('.prism-pick .pv-b[data-pv="4"]');
      const a = await p.locator('#tray .die[data-d="3"]').boundingBox(), b = await p.locator('#gear .eq[data-c="0"]').boundingBox();
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
      await p.mouse.move(a.x + 30, a.y - 30, { steps: 4 }); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 34, { steps: 8 }); await p.mouse.up();
      await p.waitForTimeout(300);
      check((await p.evaluate(() => window.__dice.get().fight.hp)) === 36, 'Prism Quiver: a picked 4 can be dragged onto the bow');
      await p.emulateMedia({ contrast: 'more' });
      await vset(`s.fight.dice = [{ v: 3, on: -1, aim: true, v0: 3 }]; s.fight.uses = {};`);
      const hc = await p.evaluate(() => getComputedStyle(document.querySelector('#tray .die.prism')).borderTopStyle);
      check(hc === 'dashed', 'high contrast: the Prism Quiver die has a dashed ring: ' + hc);
      await p.emulateMedia({ contrast: 'no-preference' });
    }
    // The weapon goes + after the floor 1 boss: a short "Sword+ !" in the banner.
    await vplay('RS-48213');
    await vset(`s.xp = 5; s.xpN = 0; s.at = Dice.mapOf(s).boss; s.path = [[0, 2, 5, 7, 8]]; s.cleared = [[0, 2, 5]]; Dice.startFight(s, 'toad', 0, false, false); s.fight.hp = 1; s.fight.block = 0; s.fight.dice[0] = { v: 4, on: -1 };`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    const wu = await p.evaluate(() => ({ t: (document.getElementById('pk-wup') || {}).textContent || '', up: window.__dice.get().gear[0].up }));
    check(/^Sword\+ !/.test(wu.t) && wu.up === true, W + ' px: after the floor 1 boss the banner says Sword+ ! and the Sword is +: ' + JSON.stringify(wu));
    await vshot('v125-weapon-up');
    // The Gear list: the Sword is locked first; the drop list cannot drop it.
    await vset(`s.phase = 'map'; s.offer = null; s.won = null; s.floor = 2; s.at = -1; s.path = [[0], []]; s.cleared = [[0], []];`);
    await tapc('#map-gear'); await p.waitForSelector('#gearsheet.on');
    check(await p.locator('#gorder .gitem.locked[data-id="sword"] .gi-lock').count() === 1 && (await p.textContent('#gorder .gitem[data-p="0"]')).includes('Sword+'), W + ' px Gear list: Sword+ locked first');
    await vshot('v125-gear-locked');
    await tapc('#gs-done');
    await vset(`s.gear.push({ id: 'spear', up: false }, { id: 'bow', up: false }); s.order = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'fight', turns: 2, points: 120, gold: 10, key: false, hp: 2 }; s.offer = [{ t: 'gear', id: 'hammer' }, { t: 'heart' }];`);
    await tapc('#picks .pick >> nth=0');
    check(await p.locator('#drop-list .gcard.locked[disabled]').count() === 1 && await p.locator('#drop-list .gcard[data-drop="0"]').count() === 0, W + ' px: the drop list shows the Sword locked');
    // Level 3: a reward shows 2 picks.
    await vplay('R3S-48213');
    await vset(`s.fight.hp = 1; s.fight.block = 0; s.fight.dice[0] = { v: 4, on: -1 };`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    check(await p.locator('#picks .pick').count() === 2 && (await p.evaluate(() => window.__dice.get().dice)) === 4, W + ' px level 3: 2 reward picks, 4 dice');
    await vshot('v125-level3-reward');
    // How to play: the Danger levels table; the glossary's too.
    await p.evaluate(() => { document.getElementById('howto').open = true; });
    await p.locator('.lvtable').scrollIntoViewIfNeeded();
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= W, W + ' px: the levels table fits');
    await vshot('v125-howto-levels', '.lvtable');
    const gl = await p.goto(GAME + 'glossary.html#levels').catch(() => null);
    if (gl && gl.ok()) {
      check((await p.textContent('#levels')).includes('All in effect') && (await p.textContent('#levels')).includes('2 reward picks, not 3'), W + ' px glossary: Danger levels with All in effect');
      await vshot('v125-glossary-levels', '#levels');
    } else check(true, 'glossary.html not built (run node tools/dice-glossary.js): skipped');
    await cx.close();
  }

  });
  sec('mage', async (SEC_W) => {
  // ---- v1.26.0 at 390 and 320: the Mage (unlock, cast flow, mana, Aura, staff going +, rewards), Mute ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const mshot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const mset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(350); };
    const mplay = async (code) => {
      await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350);
    };
    const lv = async (o) => { await p.evaluate((x) => localStorage.setItem('og.dice.level.v1', JSON.stringify(x)), o); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const MS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tipA.v1', '1'); localStorage.removeItem('og.dice.tipM.v1'); });
    // Unlock: the Mage opens with a run won on level 2+ (a level 1 win is not enough). Staffs count Mage wins.
    const clsS = () => p.$$eval('#classes button', (b) => b.map((x) => x.dataset.cls + (x.disabled ? '-' : '+')).join(' '));
    const wpS = () => p.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.disabled ? '-' : '+')).join(' '));
    await lv({ won: 1, pick: 0 });
    check(await clsS() === 'warrior+ archer+ mage- guardian- druid- magician-' && (await p.textContent('#class-rule')).includes('Mage: win level 2 or higher to open'), W + ' px a level 1 win: the Mage is locked: ' + await clsS());
    await lv({ won: 2, pick: 0, cls: 'mage' });
    check(await clsS() === 'warrior+ archer+ mage+ guardian- druid- magician-' && await wpS() === 'oak+ firestaff- rune- storm-' && (await p.textContent('#class-rule')).startsWith('Mage. 20 health'), W + ' px a level 2 win opens the Mage; only the Oak Well (no Mage win yet): ' + await wpS());
    check(/^RMO-\d{6}$/.test(await p.textContent('#daily-code')) && await p.getAttribute('#weapons', 'aria-label') === 'Well', W + ' px Mage Daily RMO-, no N: ' + await p.textContent('#daily-code'));
    const tint = await p.$eval('#classes [data-cls="mage"] svg', (e) => getComputedStyle(e).color);
    check(tint === 'rgb(106, 61, 154)' && await sw() <= W, W + ' px Mage icon purple ' + tint + ', 4 classes fit');
    await mshot('v126-cover-mage', '#cover');
    await lv({ won: 2, pick: 0, cls: 'mage', wonM: 1 });
    check(await wpS() === 'oak+ firestaff+ rune+ storm-' && (await p.textContent('#weapon-rule')).includes('Storm Well: win level 2 as the Mage to open'), W + ' px a Mage win on level 1 opens Fire and Rune: ' + await wpS());
    // How to play: the Mage section with the Mage picked.
    check(await p.$$eval('#howto section[data-class]', (x) => x.map((e) => e.dataset.class + (e.hidden ? '-' : '+')).join(' ')) === 'warrior- archer- mage+ guardian- druid- magician-', W + ' px How to play shows the Mage section');
    // A fight (v1.30.0): the Mage tip, 5 triangle dice (1-4), mana in the well (card 1), spells with their cost, Aura in the Block place.
    await mplay('RMO-48213');
    check((await p.textContent('#msg')).startsWith('Mage tip:'), W + ' px the first Mage fight gives the tip');
    let st = await MS();
    const tri = await p.$$eval('#tray .die[data-d]', (ds) => ds.map((d) => ({ tri: d.classList.contains('tri'), poly: !!d.querySelector('svg polygon.tri-f'), pips: d.querySelectorAll('svg circle').length, w: d.getBoundingClientRect().width, h: d.getBoundingClientRect().height })));
    check(tri.length === 5 && tri.every((x, i) => x.tri && x.poly && x.pips === st.fight.dice[i].v && st.fight.dice[i].v <= 4 && Math.abs(x.w - x.h) < 1 && x.w >= 39), W + ' px 5 triangle dice, pips 1-4, square tap box: ' + JSON.stringify(tri.map((x) => x.pips + '/' + Math.round(x.w))));
    const fillC = await p.$eval('#tray .die.tri polygon.tri-f', (e) => getComputedStyle(e).fill);
    check(fillC === 'rgb(106, 61, 154)', W + ' px the triangle is Mage purple: ' + fillC);
    await mset(`s.fight.dice = [{ v: 4, on: -1 }, { v: 4, on: -1 }, { v: 1, on: -1 }, { v: 2, on: -1 }, { v: 3, on: -1 }]; s.fight.mana = 0; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.add = 0; s.fight.hp = s.fight.max = 30;`);
    const wl = await p.$eval('#gear .eq.well', (e) => e.dataset.c), jo = await p.$eval('#gear .eq.spell[aria-label^="Arc"]', (e) => e.dataset.c);
    check(wl === '0' && (await p.textContent('#gear .eq[data-c="0"] b')).startsWith('Oak Well'), W + ' px the Oak Well is card 1');
    let g = await p.$eval(`#gear .eq[data-c="${jo}"]`, (e) => ({ cls: e.className, need: e.querySelector('.need').textContent, tag: (e.querySelector('.tagline') || {}).textContent }));
    check(/nomana/.test(g.cls) && g.need === '4 mana' && g.tag === 'needs 4 mana. You have 0.', W + ' px Arc greyed with its reason at 0 mana ' + JSON.stringify(g));
    await tapc('#tray .die[data-d="0"]');
    check((await p.textContent(`#gear .eq[data-c="${wl}"] .pv`)) === 'Mana +5', W + ' px the Oak Well preview: Mana +5 (a 4, Oak +1)');
    await tapc(`#gear .eq[data-c="${wl}"]`);
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${wl}"]`);
    st = await MS();
    check(st.fight.mana === 10 && (await p.textContent(`#gear .eq[data-c="${wl}"] .mana-n b`)) === '10' && (await p.textContent('#me-fx .mana')) === 'Mana 10/15', W + ' px mana 10: in the well and a chip on the You row');
    const slotTri = await p.locator('#gear .eq[data-c="0"] .die.tri').count();
    check(slotTri === 0, W + ' px the well shows mana, not a die');
    await mshot('v130-mage-dice');
    // A lifted die then a spell: the die drops, no cast; the next tap casts (Shock 1).
    await tapc('#tray .die[data-d="2"]'); await tapc(`#gear .eq[data-c="${jo}"]`);
    st = await MS();
    check(st.fight.mana === 10 && /takes no die/.test(await p.textContent('#msg')), W + ' px a spell tapped with a die lifted: no cast, it says why');
    await tapc(`#gear .eq[data-c="${jo}"]`);
    st = await MS();
    check(st.fight.mana === 6 && st.fight.hp === 28 && st.fight.shock === 1 && /Arc \(4 mana\)\. Shock 1\. Hits twice: 2/.test(await p.textContent('#msg')), W + ' px tap Arc: Shock 1, two hits of 1, mana 6: ' + await p.textContent('#msg'));
    const shc = await p.evaluate(() => { const c = document.querySelector('#me-fx .shock'); return c && { t: c.textContent, h: c.getBoundingClientRect().height }; });
    check(shc && shc.t === 'Shock 1' && shc.h <= 24, W + ' px a small Shock chip: ' + JSON.stringify(shc));
    const wd = await p.$eval('#gear .eq.spell[aria-label^="Ward"]', (e) => e.dataset.c);
    await tapc(`#gear .eq[data-c="${wd}"]`);
    const au = await p.$eval('#me-block', (e) => ({ t: e.textContent, cls: e.className, a: e.getAttribute('aria-label'), bs: getComputedStyle(document.getElementById('me-blk')).borderRightStyle }));
    check(au.t === '4' && /aura/.test(au.cls) && /^Aura 4 /.test(au.a) && au.bs === 'dashed', W + ' px Ward: Aura 4 where Block shows (v1.75.0: on the bar, dashed) ' + JSON.stringify(au));
    check(await sw() <= W, W + ' px Mage fight fits');
    await tapc('#end'); await p.waitForTimeout(350);
    st = await MS();
    check(st.fight.aura === 0 && st.hp === 20 && /Aura takes it all/.test(await p.textContent('#msg')) && st.fight.mana === 2 && st.fight.shock === 0, W + ' px the Bite hits the Aura; mana stays, Shock resets: ' + await p.textContent('#msg'));
    // v1.30.1 softlock: a frozen well (a save from v1.30.0) at 0 mana leaves nothing to do; End turn is lit and works.
    await mplay('RMO-12345');
    await mset(`s.fight.frozen = 0; s.fight.mana = 0; s.fight.mute = 1; s.fight.rrLeft = 0; s.fight.trr = 0; s.fight.dice.forEach((x) => { x.on = -1; }); s.fight.foe = 'slime'; s.fight.step = 1;`);
    let t0 = (await MS()).fight.turn;
    check(await p.locator('#gear .eq.frozen[data-c="0"]').count() === 1 && await p.locator('#end.tut-on').count() === 1 && !(await p.isDisabled('#end')), W + ' px a frozen well at 0 mana: End turn is lit');
    await tapc('#end'); await p.waitForTimeout(400);
    st = await MS();
    check(st.fight.turn === t0 + 1 && st.fight.frozen === -1 && await p.locator('#end.tut-on').count() === 0, W + ' px End turn ends it; the well takes dice again');
    // Freeze never picks the well now.
    let wellFrozen = 0;
    for (let k = 0; k < 4; k++) {
      await p.evaluate(() => { const s = window.__dice.get(); s.fight.freeze = 1; s.fight.foe = 'slime'; s.fight.step = 1; });
      await tapc('#end'); await p.waitForTimeout(250);
      st = await MS();
      if (st.fight.frozen === 0) wellFrozen++;
    }
    check(wellFrozen === 0 && /Your turn\./.test(await p.textContent('#msg')), W + ' px Freeze never picks the well (4 turns)');
    // Lightning (Storm Well): Jolt, Jolt, then Arc twice: Shock 3, 4: 2 + 2 + 6 + 8.
    await mplay('RMS-48213');
    await mset(`s.fight.mana = 15; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.add = 0; s.fight.hp = s.fight.max = 60; s.hp = s.maxHp = 40;`);
    const sj = await p.$eval('#gear .eq.spell[aria-label^="Jolt"]', (e) => e.dataset.c), sa = await p.$eval('#gear .eq.spell[aria-label^="Arc"]', (e) => e.dataset.c);
    check((await p.textContent(`#gear .eq[data-c="${sj}"] .need`)) === '2 mana' && (await p.textContent(`#gear .eq[data-c="${sa}"] .need`)) === '3 mana', W + ' px Storm Well: Jolt 2, Arc 3 mana');
    await tapc(`#gear .eq[data-c="${sj}"]`); await tapc(`#gear .eq[data-c="${sj}"]`);
    check(/2 casts a turn/.test(await p.textContent(`#gear .eq[data-c="${sj}"] .tagline`)), W + ' px Jolt: 2 casts a turn, then grey');
    await tapc(`#gear .eq[data-c="${sa}"]`); await tapc(`#gear .eq[data-c="${sa}"]`);
    st = await MS();
    check(st.fight.hp === 60 - 20 && st.fight.shock === 4 && st.hp === 37 && (await p.textContent(`#gear .eq[data-c="${sa}"] .uses`)) === '2 of 4 this turn', W + ' px Shock combo (v1.132.0 Jolt 3): 3 + 3 + 6 + 8 = 20, Blood Price 3 (3 a turn at most): ' + st.fight.hp + ' ' + st.hp);
    check(await sw() <= W, W + ' px Storm fight fits');
    await mshot('v130-shock');
    // Fire (Fire Well): Fireball only at full mana; Fire Coat burns now.
    await mplay('RMF-48213');
    await mset(`s.fight.mana = 14; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.add = 0; s.fight.hp = s.fight.max = 40; s.fight.block = 0;`);
    const fb = await p.$eval('#gear .eq.spell[aria-label^="Fireball"]', (e) => e.dataset.c), fs2 = await p.$eval('#gear .eq.spell[aria-label^="Fire Coat"]', (e) => e.dataset.c);
    check((await p.textContent(`#gear .eq[data-c="${fb}"] .need`)) === 'full mana' && /needs full mana \(15\)/.test(await p.textContent(`#gear .eq[data-c="${fb}"] .tagline`)), W + ' px Fireball grey under full mana');
    await mset(`s.fight.mana = 15;`);
    await tapc(`#gear .eq[data-c="${fb}"]`);
    st = await MS();
    check(st.fight.hp === 28 && st.fight.burn === 5 && st.fight.mana === 0, W + ' px Fireball: all 15 mana, deal 12 (v1.132.0), burn 5');
    const bc = await p.evaluate(() => { const c = document.querySelector('#foe-fx .burn'); return c && c.textContent; });
    check(bc === 'Burn 5', W + ' px a small Burn chip: ' + bc);
    await mshot('v130-fireball');
    await mset(`s.fight.mana = 3;`);
    await tapc(`#gear .eq[data-c="${fs2}"]`);
    st = await MS();
    check(st.fight.hp === 23 && st.fight.burn === 4 && st.fight.aura === 2 && /It burns now/.test(await p.textContent('#msg')), W + ' px Fire Coat: burns now (5), burn 4, Aura 2 (v1.132.0)');
    await tapc('#end'); await p.waitForTimeout(350);
    st = await MS();
    check(st.fight.burn === 5 && /attacked, burn \+2/.test(await p.textContent('#msg')), W + ' px the foe attacked: Fire Well Fire Coat burn +2 (4 ticks, 3 left, +2 = 5): ' + await p.textContent('#msg'));
    // Cold (Rune Well): Cold Hand x2, Frost Lance: Chill 3 (a chip), the foe move says (Chill); Cold Crack in hand.
    await mplay('RMR-48213');
    await mset(`s.gear.push({ id: 'shatter', up: false }); s.fight.mana = 15; s.fight.foe = 'bat'; s.fight.step = 0; s.fight.add = 0; s.fight.hp = s.fight.max = 40; s.fight.block = 0;`);
    const ch = await p.$eval('#gear .eq.spell[aria-label^="Cold Hand"]', (e) => e.dataset.c), sh = await p.$eval('#gear .eq.spell[aria-label^="Cold Crack"]', (e) => e.dataset.c);
    check(/needs Chill/.test(await p.textContent(`#gear .eq[data-c="${sh}"] .tagline`)), W + ' px Cold Crack grey with no Chill');
    await tapc(`#gear .eq[data-c="${ch}"]`); await tapc(`#gear .eq[data-c="${ch}"]`); await tapc('#gear .eq.spell[aria-label^="Frost Lance"]');
    st = await MS();
    const cc = await p.evaluate(() => { const c = document.querySelector('#foe-fx .chill'); return c && { t: c.textContent, h: c.getBoundingClientRect().height }; });
    check(st.fight.chill === 3 && st.fight.hp === 35 && cc && cc.t === 'Chill 3' && cc.h <= 22 && /\(Chill\)/.test(await p.textContent('#intent-t')), W + ' px Chill 3: a small chip; the foe move says (Chill) ' + JSON.stringify(cc));
    await mset(`s.fight.mana = 6;`);
    await tapc(`#gear .eq[data-c="${sh}"]`);
    st = await MS();
    check(st.fight.hp === 23 && st.fight.chill === 0 && /Cold Crack: 3 Chill broke/.test(await p.textContent('#msg')), W + ' px Cold Crack: 4 a Chill = 12, Chill gone: ' + await p.textContent('#msg'));
    check(await sw() <= W, W + ' px Rune fight fits');
    await mshot('v130-shatter');
    // Mute: the Spider's Pounce mutes (rules 3); the chip shows; the well gives half.
    await mplay('RMO-48213');
    await mset(`s.fight.foe = 'spider'; s.fight.step = 1; s.fight.add = 0; s.hp = s.maxHp = 40; s.fight.dice.forEach((x) => { x.on = -1; x.v = 4; });`);
    check(/Pounce 8 \+ Mute/.test(await p.textContent('#intent-t')), W + ' px the foe move says + Mute: ' + await p.textContent('#intent-t'));
    await tapc('#end'); await p.waitForTimeout(350);
    const mu = await p.evaluate(() => { const c = document.querySelector('#me-fx .mute'); return c && { t: c.textContent, l: c.getAttribute('aria-label') }; });
    check(mu && mu.t === 'Mute 1' && /half mana/.test(mu.l) && /Mute next turn/.test(await p.textContent('#msg')), W + ' px the Mute chip shows by your health ' + JSON.stringify(mu));
    await mset(`s.fight.dice = [{ v: 4, on: -1 }]; s.fight.mana = 0;`);
    await tapc('#tray .die[data-d="0"]');
    const ms0 = await MS(), mw = ms0.gear[0].dn ? (ms0.level === 3 ? 1 : 2) : 3;   // v1.33.0: a 4 (Oak Well: +1, not at Oak Well-; v1.298.0 level 3 Oak Well-: -2), half, round up
    check((await p.textContent('#gear .eq[data-c="0"] .pv')) === 'Mana +' + mw + ' (Mute: half)', W + ' px Mute: the well preview is half (round up): ' + await p.textContent('#gear .eq[data-c="0"] .pv'));
    await mshot('v126-mute');
    // A Mage fight won: Mage reward cards, tinted purple, with mana costs.
    await mplay('RMO-00042');
    await mset(`s.fight.hp = 1; s.fight.block = 0; s.fight.mana = 4;`);
    await tapc('#gear .eq.spell[aria-label^="Arc"]');
    await p.waitForSelector('#pick.on');
    st = await MS();
    const mIds = ['chill', 'lance', 'arc', 'flame', 'focus', 'siphon', 'herbs', 'shatter', 'spark', 'hex', 'luck2', 'fieldkit', 'sigil', 'moon'];   // v1.33.0 + shared and Mage two-dice / split cards
    check(st.offer.filter((o) => o.t === 'gear').every((o) => mIds.includes(o.id)) && await p.$$eval('#picks .pick', (x) => x.every((e) => { const t = e.querySelector('svg').dataset.tint; return !t || t === 'mage'; })), W + ' px a Mage fight offers Mage cards, purple: ' + st.offer.map((o) => o.id || o.t).join(','));
    await mshot('v126-mage-reward');
    // The floor 1 boss: the well goes + ("Oak Well+ !").
    await mplay('RMO-48213');
    await mset(`s.xp = 5; s.xpN = 0; s.fight.foe = 'toad'; s.at = Dice.mapOf(s).boss; s.path[0] = [8]; s.fight.hp = 1; s.fight.block = 0; s.fight.mana = 4; s.fight.elite = false;`);
    await tapc('#gear .eq.spell[aria-label^="Arc"]');
    await p.waitForSelector('#pick.on');
    check((await p.textContent('#pk-wup')).startsWith('Oak Well+ !') && (await MS()).gear[0].up === true, W + ' px the floor 1 boss: Oak Well+ !');
    await mshot('v126-staff-up');
    // Mute for the Archer: no Aim (rules 3 code).
    await mplay('RASN-48213');
    await mset(`s.fight.mute = 1;`);
    await tapc('#tray .die[data-d="0"]'); await tapc('.aimslot');
    check(/Mute this turn: no Aim/.test(await p.textContent('#msg')), W + ' px Archer Mute: no Aim: ' + await p.textContent('#msg'));
    // A Mage run won records the Mage win (opens staffs).
    if (W === 390) {
      await lv({ won: 2, pick: 0, cls: 'mage' });
      await mplay('R1MO-48213');
      await mset(`s.floor = 3; s.fight.foe = 'king'; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [8]]; s.cleared = [[], [], []]; s.fight.hp = 1; s.fight.block = 0; s.fight.mana = 4;`);
      await tapc('#gear .eq.spell[aria-label^="Arc"]');
      await p.waitForSelector('#over.on');
      const L = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.level.v1')));
      check(L.wonM === 1 && /Mage/.test(await p.textContent('#sharebox')), W + ' px a Mage win on level 1 is kept as wonM 1: ' + JSON.stringify(L));
    }
    await cx.close();
  }

  });
  sec('stats', async (SEC_W) => {
  // ---- v1.27.0 Record stats: off by default; a run records when on and not when off; Stats page; export + import ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320, acceptDownloads: true });
    await cx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    cx.on('request', (r) => requested.add(r.url()));
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const REC = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.rec.v1') || 'null'));
    const rshot = async (name, full) => { if (SHOTS && W === 390) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); } };
    const rset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    // Start a code, win its first fight with one die (foe at 1 health), take the first reward.
    const winFirst = async (code) => {
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
      await rset('s.fight.hp = 1; s.fight.block = 0;');
      const d = await p.evaluate(() => { const s = window.__dice.get(); return s.fight.dice.findIndex((x, i) => !Dice.why(s, i, 0)); });
      await tapc(`#tray .die[data-d="${d}"]`); await tapc('#gear .eq[data-c="0"]');
      await p.waitForSelector('#pick.on');
      await tapc('#picks .pick[data-i="0"]');
      if (await p.isVisible('#drop-list [data-drop]')) await tapc('#drop-list [data-drop] >> nth=0');
      await tapc('#take'); await p.waitForSelector('#map.on');
    };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    await p.reload(); await p.waitForSelector('#cover.on');
    check(await p.getAttribute('#rec-toggle', 'aria-pressed') === 'false' && (await REC()) === null && await p.isVisible('#stats-open'), W + ' px Record stats is off by default (nothing stored)');
    // Off: a run played records nothing.
    await winFirst('RSN-12345');
    check((await REC()) === null, W + ' px off: a run played records nothing');
    await p.click('[data-exit]').catch(() => {});
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    // On: the next new run records; leaving it for another code keeps it as quit; a won run is kept as won.
    await tapc('#rec-toggle');
    check(await p.getAttribute('#rec-toggle', 'aria-pressed') === 'true' && (await REC()).on === true, W + ' px the switch turns Record stats on (kept in localStorage)');
    if (W === 390 && SHOTS) { await p.locator('.settings').scrollIntoViewIfNeeded(); await p.waitForTimeout(2900); await rshot('stats-1-switch-390'); }   // after the toast
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('og.dice.rec.v1')); r.player = 'Ann'; localStorage.setItem('og.dice.rec.v1', JSON.stringify(r)); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    await winFirst('RSN-22222');
    let R1 = await REC();
    check(R1.cur && R1.cur.code === 'RSN-22222' && R1.cur.fx.length === 1 && R1.cur.fx[0].won === true && R1.cur.picks.length === 1 && R1.runs.length === 0, W + ' px on: the run records a fight and a pick: ' + JSON.stringify(R1.cur && { fx: R1.cur.fx, picks: R1.cur.picks }));
    const before = await p.evaluate(() => localStorage.getItem('og.dice.v2'));
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-33333'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    R1 = await REC();
    check(R1.runs.length === 1 && R1.runs[0].end === 'quit' && R1.runs[0].player === 'Ann' && /^[0-9a-f]{24}$/.test(R1.runs[0].id) && R1.cur.code === 'RSN-33333', W + ' px a run left for a new code is kept as quit, with a random id and the player');
    // The run save carries no stats fields.
    check(!/\"rec|\"stats/.test(before), W + ' px the run save has no stats fields');
    await tapc('#go'); await p.waitForSelector('#fight.on');
    await rset(`s.floor = 3; s.fight.foe = 'king'; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [8]]; s.cleared = [[], [], []]; s.fight.hp = 1; s.fight.block = 0;`);
    const d = await p.evaluate(() => { const s = window.__dice.get(); return s.fight.dice.findIndex((x, i) => !Dice.why(s, i, 0)); });
    await tapc(`#tray .die[data-d="${d}"]`); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#over.on');
    R1 = await REC();
    const wonRun = R1.runs[1] || {};
    check(R1.runs.length === 2 && wonRun.end === 'won' && wonRun.floor === 3 && wonRun.deck.length >= 4 && wonRun.ver === CV && !R1.cur, W + ' px a won run is kept as won (floor 3, deck, version ' + CV + ')');
    await tapc('#tocover'); await p.waitForSelector('#cover.on');
    // Stats page.
    await tapc('#stats-open'); await p.waitForSelector('#stats.on');
    const tb = await p.$$eval('#sx-tables table', (ts) => ts.map((x) => x.getAttribute('aria-label')));
    check(['By class', 'By weapon', 'By level', 'Cards', 'Foes'].every((x) => tb.includes(x)), W + ' px Stats page shows the tables: ' + tb.join(', '));
    check((await p.textContent('#sx-tables')).includes('Warrior') && await p.locator('#sx-tables tr.few').count() > 0, W + ' px Stats rows under 5 runs are grey');
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= W && !(await p.isVisible('#howto')), W + ' px Stats fits the width (no sideways scroll), no How to play under it');
    if (W === 390 && SHOTS) { await p.waitForTimeout(4000); await rshot('stats-2-page-390', true); }   // after the win confetti
    // Export: Save file (a download), Copy (clipboard). Import: clear, then the file back; the text again adds nothing.
    if (W === 390) {
      const [dl] = await Promise.all([p.waitForEvent('download'), tapc('#sx-save')]);
      const file = path.join(OUT, 'stats-export.json');
      await dl.saveAs(file);
      const ex = JSON.parse(fs.readFileSync(file, 'utf8'));
      check(ex.app === 'pip-climb-stats' && ex.v === 1 && ex.player === 'Ann' && ex.runs.length === 2 && /^pip-climb-stats-Ann-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), 'Save file downloads the JSON: ' + dl.suggestedFilename());
      await tapc('#sx-copy');
      await p.waitForFunction(() => /Copied/.test(document.getElementById('sx-msg').textContent));
      const clip = await p.evaluate(() => navigator.clipboard.readText());
      check(JSON.parse(clip).runs.length === 2, 'Copy puts the same JSON on the clipboard');
      await rshot('stats-3-export-390');
      await tapc('#sx-clear');
      check((await REC()).runs.length === 0 && (await p.textContent('#sx-tables')).includes('No runs'), 'Clear stats (after a confirm) empties it');
      await p.setInputFiles('#sx-file', file);
      await p.waitForFunction(() => /Added 2 runs/.test(document.getElementById('sx-msg').textContent));
      check(JSON.stringify((await REC()).runs) === JSON.stringify(ex.runs), 'Import a file: the runs come back as they were');
      await p.fill('#sx-in', clip); await tapc('#sx-add');
      check((await p.textContent('#sx-msg')).includes('Added 0 runs (2 already here)') && (await REC()).runs.length === 2, 'Import the same text again: no duplicates');
      const other = JSON.parse(clip); other.player = 'Bo'; other.runs.forEach((r, i) => { r.id = 'b0b0b0b0b0b0b0b0b0b0b0b' + i; r.player = 'Bo'; });
      await p.fill('#sx-in', JSON.stringify(other)); await tapc('#sx-add');
      check((await REC()).runs.length === 4 && (await p.$$eval('#sx-who option', (o) => o.map((x) => x.textContent))).join() === 'All players,Ann,Bo', 'Import another player: merged, and the Show list tells them apart');
      await p.selectOption('#sx-who', 'Bo');
      check(/Runs\s*2/.test(await p.textContent('#sx-tables ul.rows:not(#prog)')), 'Show one player: only their runs');
      await p.fill('#sx-in', 'not stats'); await tapc('#sx-add');
      check((await p.textContent('#sx-msg')).includes('not Pip Climb stats'), 'Bad text is refused with a short line');
      await tapc('#sx-back'); await p.waitForSelector('#cover.on');
      check(true, 'Back returns to the start screen');
    }
    await cx.close();
  }

  });
  sec('guardian', async (SEC_W) => {
  // ---- v1.28.0 at 390 and 320: the Guardian (unlock after a Mage win, shields, Grudge meter, Thorns, Taunt, rewards, weapon +) ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const gshot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const gset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(350); };
    const gplay = async (code) => {
      await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350);
    };
    const lv = async (o) => { await p.evaluate((x) => localStorage.setItem('og.dice.level.v1', JSON.stringify(x)), o); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const GS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tipA.v1', '1'); localStorage.setItem('og.dice.tipM.v1', '1'); localStorage.removeItem('og.dice.tipG.v1'); });
    const clsS = () => p.$$eval('#classes button', (b) => b.map((x) => x.dataset.cls + (x.disabled ? '-' : '+')).join(' '));
    const wpS = () => p.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.disabled ? '-' : '+')).join(' '));
    // Unlock: a run won as the Mage opens the Guardian (other wins do not). Shields count Guardian wins.
    await lv({ won: 5, pick: 0 });
    check(await clsS() === 'warrior+ archer+ mage+ guardian- druid- magician-' && (await p.textContent('#class-rule')).includes('Guardian: win a run as the Mage to open'), W + ' px level 5 won, no Mage win: the Guardian is locked: ' + await clsS());
    await lv({ won: 2, pick: 0, wonM: 0, cls: 'guardian' });
    check(await clsS() === 'warrior+ archer+ mage+ guardian+ druid- magician-' && await wpS() === 'tower+ spiked- mace- bash-' && (await p.textContent('#class-rule')).startsWith('Guardian. 28 health'), W + ' px a Mage win opens the Guardian; only the Tower Shield: ' + await wpS());
    check(/^RGT-\d{6}$/.test(await p.textContent('#daily-code')) && await p.getAttribute('#weapons', 'aria-label') === 'Shield or mace', W + ' px Guardian Daily RGT-, no N: ' + await p.textContent('#daily-code'));
    const tint = await p.$eval('#classes [data-cls="guardian"] svg', (e) => getComputedStyle(e).color);
    check(tint === 'rgb(74, 91, 108)' && await sw() <= W, W + ' px Guardian icon steel blue-grey ' + tint + ', 4 classes fit');
    check((await p.textContent('#weapon-rule')).includes('Spiked Shield: win a run as the Guardian to open') && (await p.textContent('#weapon-rule')).includes('Shove Shield: win level 2 as the Guardian to open'), W + ' px shield lock reasons');
    await gshot('v128-cover-guardian', '#cover');
    await lv({ won: 2, pick: 0, wonM: 0, cls: 'guardian', wonG: 1 });
    check(await wpS() === 'tower+ spiked+ mace+ bash-', W + ' px a Guardian win on level 1 opens Spiked and the Mace: ' + await wpS());
    await tapc('#weapons [data-wp="mace"]');
    check(/^RGM-\d{6}$/.test(await p.textContent('#daily-code')), W + ' px Grudge Mace picked: Daily RGM-');
    check(await p.$$eval('#howto section[data-class]', (x) => x.map((e) => e.dataset.class + (e.hidden ? '-' : '+')).join(' ')) === 'warrior- archer- mage- guardian+ druid- magician-', W + ' px How to play shows the Guardian section');
    // A fight: the tip, Spiked Shield (block + Thorns), Taunt, the Grudge meter, Thorns hitting back.
    await gplay('RGS-48213');
    check((await p.textContent('#msg')).startsWith('Guardian tip:'), W + ' px the first Guardian fight gives the tip');
    check((await p.textContent('#me-fx .grudge')) === 'Grudge 0/10', W + ' px the Grudge chip shows 0/10');
    await gset(`s.fight.dice = [{ v: 3, on: -1 }, { v: 2, on: -1 }, { v: 1, on: -1 }, { v: 1, on: -1 }]; s.fight.foe = 'bat'; s.fight.step = 0; s.fight.add = 0; s.fight.hp = s.fight.max = 30; s.fight.block = 0; s.fight.stun = false; s.fight.thorns = 2;`);
    await tapc('#tray .die[data-d="0"]');
    check((await p.textContent('#gear .eq[data-c="0"] .pv')) === 'Thorns +2', W + ' px Spiked Shield preview (v1.132.0: no block, Thorns the die -1): ' + await p.textContent('#gear .eq[data-c="0"] .pv'));
    await tapc('#gear .eq[data-c="0"]');
    const ta = await p.$eval('#gear .eq[aria-label^="Taunt"]', (e) => e.dataset.c);
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${ta}"]`);
    let st = await GS();
    check(st.fight.thorns === 5 && st.fight.taunt === true && (await p.textContent('#me-fx .thorns')) === 'Thorns 5' && (await p.textContent('#foe-fx')).includes('Taunted'), W + ' px Thorns 5 (the most) by your health, the foe Taunted');
    check(/Ready in 3/.test(await p.textContent(`#gear .eq[data-c="${ta}"]`)), W + ' px Taunt rests after use (ready on turn 4): ' + await p.textContent(`#gear .eq[data-c="${ta}"] .tagline`));
    await tapc('#end'); await p.waitForTimeout(400);
    st = await GS();
    check(st.fight.hp === 24 && st.fight.grudge === 4 && st.fight.thorns === 0 && /Thorns! Cave Bat loses 6/.test(await p.textContent('#msg')) && /Grudge 4/.test(await p.textContent('#msg')), W + ' px end turn (it_e5eda82b: a hit uses up 4 Thorns): Thorns hit back 5 then 1, two hits past block give Grudge 2 each: ' + await p.textContent('#msg'));
    check((await p.textContent('#me-fx .grudge')) === 'Grudge 4/10' && (await p.getAttribute('#me-fx .grudge', 'aria-label')).startsWith('Grudge 4 of 10'), W + ' px the chip reads 4/10');
    check(await sw() <= W, W + ' px Guardian fight fits');
    await gshot('v128-guardian-fight');
    // Taunt on a Guard move: the foe box says (Taunt) and shows the attack.
    await gset(`s.fight.foe = 'slime'; s.fight.step = 1; s.fight.cd = {}; s.fight.dice.forEach((x) => { x.on = -1; x.v = 2; });`);
    check(/^Next: Guard 4/.test(await p.textContent('#intent-t')), W + ' px the slime will Guard');
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${ta}"]`);
    check(/^Next: Slap 3 \(Taunt\)/.test(await p.textContent('#intent-t')), W + ' px Taunt turns it into Slap 3: ' + await p.textContent('#intent-t'));
    // A Guardian fight won: Guardian reward cards, tinted steel blue-grey.
    await gplay('RGM-00042');
    await gset(`s.fight.hp = 1; s.fight.block = 0; s.fight.dice = [{ v: 4, on: -1 }];`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on');
    st = await GS();
    const gIds = ['hide', 'hold', 'spite', 'herbs', 'buckler', 'blow2', 'luck2', 'fieldkit', 'lowwall', 'spikebash'];   // v1.33.0 + shared and Guardian two-dice / split cards
    check(st.offer.filter((o) => o.t === 'gear').every((o) => gIds.includes(o.id)) && await p.$$eval('#picks .pick', (x) => x.every((e) => { const t = e.querySelector('svg').dataset.tint; return !t || t === 'guardian' || t === 'warrior'; })), W + ' px a Guardian fight offers Guardian cards: ' + st.offer.map((o) => o.id || o.t).join(','));
    check(await sw() <= W, W + ' px Guardian reward fits');
    await gshot('v128-guardian-reward');
    // The floor 1 boss: the weapon goes + ("Grudge Mace+ !").
    await gplay('RGM-48213');
    await gset(`s.xp = 5; s.xpN = 0; s.fight.foe = 'toad'; s.at = Dice.mapOf(s).boss; s.path[0] = [8]; s.fight.hp = 1; s.fight.block = 0; s.fight.elite = false; s.fight.dice = [{ v: 5, on: -1 }];`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on');
    check((await p.textContent('#pk-wup')).startsWith('Grudge Mace+ !') && (await GS()).gear[0].up === true, W + ' px the floor 1 boss: Grudge Mace+ !');
    await gshot('v128-weapon-up');
    // Mute for the Guardian: no Grudge spent (the Mace deals the die only).
    await gplay('RGM-12345');
    await gset(`s.fight.mute = 1; s.fight.grudge = 4; s.fight.dice = [{ v: 3, on: -1 }]; s.fight.hp = s.fight.max = 40; s.fight.block = 0;`);
    await tapc('#tray .die[data-d="0"]');
    check(/Mute: no Grudge/.test(await p.textContent('#gear .eq[data-c="0"] .pv')), W + ' px Mute: the Mace preview says no Grudge: ' + await p.textContent('#gear .eq[data-c="0"] .pv'));
    // A Guardian run won records the Guardian win (opens shields).
    if (W === 390) {
      await lv({ won: 2, pick: 0, wonM: 0, cls: 'guardian' });
      await gplay('R1GM-48213');
      await gset(`s.floor = 3; s.fight.foe = 'king'; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [8]]; s.cleared = [[], [], []]; s.fight.hp = 1; s.fight.block = 0; s.fight.dice = [{ v: 5, on: -1 }];`);
      await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
      await p.waitForSelector('#over.on');
      const L = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.level.v1')));
      check(L.wonG === 1 && L.wonM === 0 && /Guardian/.test(await p.textContent('#sharebox')), W + ' px a Guardian win on level 1 is kept as wonG 1: ' + JSON.stringify(L));
    }
    await cx.close();
  }

  });
  sec('druid', async (SEC_W) => {
  // ---- v1.58.0 at 390 and 320: the Druid (unlock after a Guardian win, beasts, the Grove, a transform, boosts, the tree row) ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const dshot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const dset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350); };
    const lv = async (o) => { await p.evaluate((x) => localStorage.setItem('og.dice.level.v1', JSON.stringify(x)), o); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const GS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); ['A', 'M', 'G'].forEach((k) => localStorage.setItem('og.dice.tip' + k + '.v1', '1')); });
    const clsS = () => p.$$eval('#classes button', (b) => b.map((x) => x.dataset.cls + (x.disabled ? '-' : '+')).join(' '));
    const wpS = () => p.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.disabled ? '-' : '+')).join(' '));
    await lv({ won: 5, pick: 0, wonM: 2 });
    check((await clsS()).endsWith('guardian+ druid- magician-') && (await p.textContent('#class-rule')).includes('Druid: win a run as the Guardian to open'), W + ' px no Guardian win: the Druid is locked: ' + await clsS());
    await lv({ won: 2, pick: 0, wonM: 2, wonG: 0, cls: 'druid' });
    check((await clsS()).endsWith('druid+ magician-') && await wpS() === 'bear+ wolf- wyvern- owl-' && (await p.textContent('#class-rule')).startsWith('Druid, a shapeshifter. 22 health'), W + ' px a Guardian win opens the Druid; only the Bear: ' + await wpS());
    check(/^RHB-\d{6}$/.test(await p.textContent('#daily-code')) && await p.getAttribute('#weapons', 'aria-label') === 'Beast', W + ' px Druid Daily RHB-, no N: ' + await p.textContent('#daily-code'));
    const tint = await p.$eval('#classes [data-cls="druid"] svg', (e) => getComputedStyle(e).color);
    check(tint === 'rgb(107, 84, 24)' && await sw() <= W, W + ' px Druid icon olive brown ' + tint + ', 5 classes fit');
    await lv({ won: 2, pick: 0, wonM: 2, wonG: 0, wonD: 2, cls: 'druid' });
    check(await wpS() === 'bear+ wolf+ wyvern+ owl+', W + ' px Druid wins open the beasts: ' + await wpS());
    check((await p.$$eval('#howto section[data-class]', (x) => x.map((e) => e.dataset.class + (e.hidden ? '-' : '+')).join(' '))).endsWith('guardian- druid+ magician-'), W + ' px How to play shows the Druid section');
    await dshot('v158-cover-druid', '#cover');
    // A fight: the Grove card takes up to 2 dice a turn, pips add up; at 12 you transform, boosts go on the attack / block cards.
    await p.fill('#code-in', 'RHB-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    check((await p.textContent('#gear .eq[data-c="0"] .gnum')) === '0/12' && await p.locator('#gear .eq.grove').count() === 1, W + ' px the Grove card shows 0/12');
    await dset(`s.fight.dice = [{ v: 6, on: -1 }, { v: 5, on: -1 }, { v: 4, on: -1 }, { v: 2, on: -1 }]; s.fight.hp = s.fight.max = 40; s.fight.block = s.fight.guard = 0; s.fight.traits = [];`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    check((await p.textContent('#gear .eq[data-c="0"] .gnum')) === '6/12' && /Grove \+6: 6 of 12/.test(await p.textContent('#msg')), W + ' px a 6 in the Grove: 6/12');
    await tapc('#tray .die[data-d="3"]'); await tapc('#gear .eq[data-c="0"]');
    check((await p.textContent('#gear .eq[data-c="0"] .gnum')) === '8/12' && /used twice|2 of 2/.test(await p.textContent('#gear .eq[data-c="0"]')), W + ' px 2 dice a turn: 8/12, the Grove is full for this turn');
    await dset(`s.fight.grove = 10; s.fight.uses = {}; s.fight.dice.forEach((x) => { x.on = -1; });`);
    await tapc('#tray .die[data-d="3"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForTimeout(500);   // v1.75.0: the count reads 12/12 a moment first
    let st = await GS();
    check(st.fight.forms === 1 && /You are the Bear!/
.test(await p.textContent('#msg')) && (await p.textContent('#gear .eq[data-c="0"] .gnum')) === 'Rests 3' && await p.locator('#gear .eq.boosted').count() === 2, W + ' px 12 pips: the Bear, 2 cards boosted, the Grove rests 3: ' + await p.textContent('#msg'));
    await dshot('v158-fight-bear', '#fight');
    const claw = await p.$eval('#gear .eq[aria-label^="Claw"]', (e) => e.dataset.c);
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${claw}"]`);
    st = await GS();
    check(st.fight.hp === 33 && /Bear boost on Claw/.test(await p.textContent('#msg')) && await p.locator('#gear .eq.boosted').count() === 1, W + ' px Claw with the Bear- boost deals 5 + 2: ' + st.fight.hp);
    check(await sw() <= W, W + ' px the Druid fight fits (' + await sw() + ')');
    // The tree: Classes > Druid > Bear (option C rows).
    await p.evaluate(() => localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 40, earned: 40, own: [], played: { druid: true }, used: { bear: true }, threats: {}, ach: {} })));
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    await tapCls('druid');
    const subs = await p.$$eval('#tr-sub button', (b) => b.map((x) => x.dataset.sub).join(' '));
    check(subs === 'class bear wolf wyvern owl' && await p.locator('.tnode').count() === 17, W + ' px tree: Druid has Class + 4 beast tabs, 16 class boxes (v1.85.0) + the signature box (v1.87.0): ' + subs);
    await tapc('#tr-sub [data-sub="bear"]');
    check(await p.locator('.tnode').count() === 10 && (await p.textContent('#tr-crumb')).replace(/\s+/g, ' ') === 'Classes \u203a Druid \u203a Bear' && await sw() <= W, W + ' px tree: the Bear tree, the crumb line, fits');
    await dshot('v158-tree-bear', '#tree');
    await cx.close();
  }
  });
  sec('magician', async (SEC_W) => {
  // ---- v1.70.0 at 390 and 320: the Magician (opens after a Druid win, the hand: keep, re-roll, play 2 hands, Five of a
  // Kind, the Magic die, How to play, the tree row of 6 classes) ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const kshot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const kset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350); };
    const lv = async (o) => { await p.evaluate((x) => localStorage.setItem('og.dice.level.v1', JSON.stringify(x)), o); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const GS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    const clsS = () => p.$$eval('#classes button', (b) => b.map((x) => x.dataset.cls + (x.disabled ? '-' : '+')).join(' '));
    await lv({ won: 5, pick: 0, wonM: 2, wonG: 0 });
    check((await clsS()).endsWith('druid+ magician-') && (await p.textContent('#class-rule')).includes('Magician: win a run as the Druid to open'), W + ' px no Druid win: the Magician is locked: ' + await clsS());
    await lv({ won: 2, pick: 0, wonM: 2, wonG: 0, wonD: 0, cls: 'magician' });
    check((await clsS()).endsWith('magician+') && (await p.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp).join(' '))) === 'hands arms' && /^Magician, poker hands\. \d+ health/.test(await p.textContent('#class-rule')), W + ' px a Druid win opens the Magician: the Cardician and (v1.94.0) the secret Armsmaster, locked');
    check(/^RK-\d{6}$/.test(await p.textContent('#daily-code')) && await p.getAttribute('#weapons', 'aria-label') === 'Subclass', W + ' px Magician Daily RK-, no N: ' + await p.textContent('#daily-code'));
    const tint = await p.$eval('#classes [data-cls="magician"] svg', (e) => getComputedStyle(e).color);
    check(tint === 'rgb(122, 36, 87)' && await sw() <= W, W + ' px Magician icon plum ' + tint + ', 6 classes fit');
    check((await p.$$eval('#howto section[data-class]', (x) => x.map((e) => e.dataset.class + (e.hidden ? '-' : '+')).join(' '))).endsWith('druid- magician+') && await p.locator('#howto-hands tr').count() === 11, W + ' px How to play: the Magician section and its 11 hands');
    check((await p.locator('#howto-hands tr .kex').count()) === 11 && (await p.locator('#howto-hands tr .kd10 svg.d10 .d10-k').count()) === 55, W + ' px How to play: each hand shows an example as 5 d10s');
    // v1.82.0 the cover die for the Magician: five real d10s (the outline with its side facets, the kite, the facet lines).
    const cov = await p.evaluate(() => [...document.querySelectorAll('#art-cover .art-die > g')].map((g) => g.children.length));
    check(cov.length === 5 && cov.every((n) => n >= 4), W + ' px v1.82.0 cover: 5 d10s, each outline + kite + facets (+ number or dot): ' + cov.join());
    // ---- v1.82.0 the Magician 2: 10 d10 a turn, Zone A and Zone B of exactly 5, 2 shared re-rolls, Hands lookup, a zone
    // clears a foe die (and plays at half), Five of a Kind, a locked die; every die a d10 shape ----
    const zT = (z) => p.$$eval('#kzd-' + z + ' .kdie', (b) => b.map((x) => x.querySelector('b').textContent).join(' '));
    const trT = () => p.$$eval('#hand-dice .kdie', (b) => b.map((x) => x.querySelector('b').textContent).join(' '));
    await p.fill('#code-in', 'RK-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    check(await p.isVisible('#hand') && await p.isHidden('#gear') && await p.isHidden('#trayrow') && await p.locator('#hand-dice .kdie').count() === 10 && await p.locator('#kzd-A .kslot').count() === 5, W + ' px Magician fight: 10 dice not placed, two empty zones of 5, no gear or tray');
    // The d10 shape: every die draws the outline, the kite and the facet lines (SVG), the number sits in the kite.
    const shape = await p.$$eval('#hand .kdie', (b) => b.map((x) => { const sv = x.querySelector('svg.d10'), k = sv && sv.querySelector('.d10-k'), n = x.querySelector('b');
      const rg = document.createRange(); rg.selectNodeContents(n); const r = x.getBoundingClientRect(), kr = k.getBoundingClientRect(), nr = rg.getBoundingClientRect();
      return { o: !!sv.querySelector('.d10-o'), k: !!k, l: !!sv.querySelector('.d10-l'), w: r.width, h: r.height, numIn: nr.left >= kr.left - 1 && nr.right <= kr.right + 1 && nr.top >= kr.top - 1 && nr.bottom <= kr.bottom + 1, nw: nr.width, kw: kr.width,
        rad: getComputedStyle(x).borderTopWidth }; }));
    const sOk = shape.every((x) => x.o && x.k && x.l && x.numIn && x.rad === '0px'), minW = Math.min(...shape.map((x) => x.w)), minH = Math.min(...shape.map((x) => x.h));
    check(sOk && minH >= (W === 320 ? 50 : 56) && minW >= (W === 320 ? 48 : 58), W + ' px v1.82.0 each die is a d10 shape (no square border), the number inside the kite; targets ' + Math.round(minW) + ' x ' + Math.round(minH) + ' (v1.81: ' + (W === 320 ? '50 x 50' : '62 x 56') + ')');
    await kset('s.fight.dice = [8, 8, 3, 5, 1, 9, 9, 9, 2, 4].map((v) => ({ v, on: -1 })); s.fight.hp = s.fight.max = s.fight.turnHp = 60; s.fight.block = s.fight.guard = 0; s.fight.traits = []; s.fight.hrr = 2; s.fight.rrLeft = 1; s.fight.fd = [];');
    check(/Re-rolls 2 \+ 1 spare/.test(await p.textContent('#hand-rr')) && await p.isDisabled('#hand-play') && (await p.textContent('#hand-play')) === 'Fill both zones', W + ' px re-rolls 2 + 1 spare; Play is off until both zones hold 5');
    await tapc('#hand-dice .kdie[data-kd="0"]'); await tapc('#hand-dice .kdie[data-kd="1"]');
    check(await zT('A') === '8 8' && /Pair so far/.test(await p.textContent('#kzn-A')) && /2 of 5/.test(await p.textContent('#kzf-A')), W + ' px tap: into Zone A, live name: ' + await p.textContent('#kzn-A'));
    await tapc('#hand-reroll');
    let st = await GS();
    check(st.fight.dice[0].v === 8 && st.fight.dice[1].v === 8 && st.fight.hrr === 1 && /Rolled again/.test(await p.textContent('#msg')) && /Re-rolls 1 \+ 1/.test(await p.textContent('#hand-rr')), W + ' px re-roll: placed dice stay, the 8 others roll, 1 free left (shared by both zones)');
    // Fill both zones (set), then swap, take one out, put it back.
    await kset('s.fight.dice = [8, 8, 3, 5, 1, 9, 9, 9, 2, 4].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.hrr = 1;');
    check(!(await p.isDisabled('#hand-play')) && (await p.textContent('#hand-play')) === 'Play both' && /^Pair/.test(await p.textContent('#kzn-A')) && /^Three of a Kind/.test(await p.textContent('#kzn-B')) && /hit \d+/.test(await p.textContent('#kzf-B')), W + ' px both zones hold 5: Play both; Zone B ' + await p.textContent('#kzf-B'));
    check(await p.isDisabled('#hand-reroll'), W + ' px every die placed: no re-roll');
    await kshot('v182-zones', '#fight');
    await tapc('#kzd-A .kdie[data-kd="2"]');
    check(await p.getAttribute('#kzd-A .kdie[data-kd="2"]', 'aria-pressed') === 'true', W + ' px tap a placed die: picked');
    await tapc('#kzd-B .kdie[data-kd="5"]');
    st = await GS();
    check(st.fight.dice[2].z === 'B' && st.fight.dice[5].z === 'A', W + ' px then a die in the other zone: they swap');
    await tapc('#kzd-A .kdie[data-kd="5"]'); await tapc('#kzd-A .kdie[data-kd="5"]');
    check(await trT() === '9' && await p.isDisabled('#hand-play') && await p.locator('#kzd-A .kslot').count() === 1, W + ' px tap a placed die twice: back with the dice not placed, Play off');
    await tapc('#hand-dice .kdie[data-kd="5"]');
    check(await trT() === '' && await p.isHidden('#hand-tray'), W + ' px tap it: it goes back into the zone with room');
    // The Hands lookup: every hand, its effect, an example in d10s, and Can make / A / B / Not now.
    await tapc('#hand-look');
    const look = await p.$$eval('#hand-list .khl', (r) => r.map((x) => x.dataset.hand + ':' + x.dataset.mark + ':' + x.querySelectorAll('.kd10 svg.d10').length));
    check(await p.isVisible('#hand-sheet') && look.length === 11 && look.every((x) => x.endsWith(':5')) && look.some((x) => /^pair:A B:/.test(x)) && look.some((x) => /:can:/.test(x)) && look.some((x) => /:no:/.test(x)), W + ' px Hands lookup: 11 hands with d10 examples, A / B / Can make / Not now: ' + look.join(' '));
    check(await p.evaluate(() => { const r = document.getElementById('hand-sheet').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }) && await sw() <= W, W + ' px the lookup fits');
    await kshot('v182-hands');
    await p.keyboard.press('Escape');
    check(await p.isHidden('#hand-sheet') && await p.evaluate(() => document.activeElement && document.activeElement.id) === 'hand-look', W + ' px Escape closes it, focus back on Hands');
    // v1.82.0 Full Deck in the lookup (a tick per hand scored) and the Showman immunity chip.
    await kset('s.deck = 3; s.fight.imm5 = "next";');
    await tapc('#hand-look');
    check(/Full Deck 2\/9/.test(await p.textContent('#hand-quest')) && (await p.$$eval('#hand-list .khl[data-tick="true"]', (r) => r.map((x) => x.dataset.hand).join(' '))) === 'high pair pair', W + ' px Full Deck 2/9, ticks on High Card and Pair');
    await p.keyboard.press('Escape');
    check(/Immune: next/.test(await p.textContent('#me-fx')), W + ' px Showman immunity chip: Immune: next');
    await kset('s.fight.imm5 = null;');
    // Play both: Zone A then Zone B; then only End turn.
    const hp0 = (await GS()).fight.hp;
    await tapc('#hand-play');
    st = await GS();
    check(st.fight.hp < hp0 && st.fight.hn === 2 && /Zone A: /.test(await p.textContent('#msg')) && /Zone B: /.test(await p.textContent('#msg')) && await p.isDisabled('#hand-play') && await p.isDisabled('#hand-reroll'), W + ' px Play both: the foe takes ' + (hp0 - st.fight.hp) + ', then only End turn');
    await tapc('#hand-end');
    st = await GS();
    check(st.fight && st.fight.turn === 2 && st.fight.hn === 0 && st.fight.dice.length === 10 && st.fight.dice.every((x) => !x.z) && st.fight.hrr === 2, W + ' px End turn: turn 2, 10 fresh dice, 2 re-rolls');
    // A locked die (Cobweb): it shows Locked, never re-rolls, still goes in a zone.
    await kset('s.fight.dice.forEach((x) => { delete x.z; }); s.fight.dice[9].lock = "web"; s.fight.dice[9].v = 7; s.fight.hrr = 2;');
    check((await p.textContent('#hand-dice .kdie[data-kd="9"] small')) === 'Locked' && /locked by Cobweb/.test(await p.getAttribute('#hand-dice .kdie[data-kd="9"]', 'aria-label')), W + ' px a locked die: Locked tag and label');
    await tapc('#hand-reroll');
    st = await GS();
    check(st.fight.dice[9].v === 7, W + ' px the locked die does not re-roll');
    await tapc('#hand-dice .kdie[data-kd="9"]');
    check((await GS()).fight.dice[9].z === 'A', W + ' px the locked die still goes in a zone');
    // A zone clears a foe die: mark Zone A (its top die 9 >= the Cobweb 6), it plays at half; the Cobweb is gone.
    await kset('s.fight.dice = [9, 2, 3, 5, 1, 4, 4, 6, 6, 8].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.fdLv = 3; s.fight.fd = [{ id: "web", v: 6, c: 10 }]; s.fight.kt = null; s.fight.ktj = -1; s.fight.hn = 0; s.fight.hp = s.fight.max = s.fight.turnHp = 60;');
    check(await p.isVisible('#kz-A .kzclr') && (await p.getAttribute('#kz-A .kzclr', 'aria-pressed')) === 'false', W + ' px a foe die on you: each zone shows Clear a foe die');
    const full = await p.textContent('#kzf-A');
    await tapc('#kz-A .kzclr');
    check((await p.getAttribute('#kz-A .kzclr', 'aria-pressed')) === 'true' && /Clears the Cobweb 6/.test(await p.textContent('#kzf-A')) && /half/.test(await p.textContent('#kzf-A')) && (await p.textContent('#kzf-A')) !== full, W + ' px marked: Zone A clears the Cobweb and plays at half: ' + await p.textContent('#kzf-A'));
    await kshot('v182-clear', '#fight');
    await tapc('#hand-play');
    st = await GS();
    check(st.fight.fd.length === 0 && /Cobweb is gone/.test(await p.textContent('#msg')), W + ' px Play: the Cobweb is cleared');
    // Five of a Kind (any number): clear your statuses, a third of the foe's max health, heal 10.
    await kset('s.fight.dice = [2, 2, 2, 2, 2, 1, 3, 5, 7, 10].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.hn = 0; s.fight.hp = s.fight.max = s.fight.turnHp = 90; s.fight.weak = 2; s.hp = 5; s.fight.fd = [];');
    check(/clear your statuses/.test(await p.textContent('#kzf-A')) && /hit 30/.test(await p.textContent('#kzf-A')) && /heal 10/.test(await p.textContent('#kzf-A')), W + ' px five 2s: ' + await p.textContent('#kzf-A'));
    await tapc('#hand-play');
    st = await GS();
    check(await p.locator('.pf-banner').count() >= 1 && st.fight.weak === 0 && st.fight.hp <= 60 && st.hp >= 15 - 2, W + ' px Five of a Kind: banner, Weak gone, the foe ' + st.fight.hp + '/90, you ' + st.hp);
    await tapc('#hand-look');
    check((await p.getAttribute('#hand-list .khl[data-hand="five"]', 'data-mark')) === 'used' && (await p.textContent('#hand-list .khl[data-hand="five"] .ktag')) === 'Used' && /Once a fight/.test(await p.textContent('#hand-list .khl[data-hand="five"] p')), W + ' px Five of a Kind once a fight: the lookup shows Used');
    await tapc('#hand-close');
    check(await sw() <= W, W + ' px the Magician fight fits (' + await sw() + ')');
    // Wild: the Magic die (1-10); a Magic Five of a Kind plays as Four.
    await kset('s.gear[0] = { id: "hands", up: true, path: "B" }; s.fight.dice = [6, 6, 6, 6, 2, 1, 3, 5, 7, 9].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.hn = 0; s.fight.mag = 0;');
    check(await p.isVisible('#hand-magic') && (await p.textContent('#hand-magic')) === 'Magic 1', W + ' px Wild: Magic 1');
    await tapc('#hand-magic'); await tapc('#kzd-A .kdie[data-kd="4"]');
    check(await p.isVisible('#hand-pick') && await p.locator('#hand-pick button').count() === 10, W + ' px Magic: 10 numbers');
    await tapc('#hand-pick [data-kv="6"]');
    check(/^Four of a Kind/.test(await p.textContent('#kzn-A')) && (await p.textContent('#kzd-A .kdie[data-kd="4"] small')) === 'Magic' && (await p.textContent('#hand-magic')) === 'Magic 0', W + ' px a Magic 6: Four of a Kind, not Five');
    // The tree: Classes > Magician > Hands (6 classes in the row, 2 rows of 3 at a phone width).
    await p.evaluate(() => localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 40, earned: 40, own: [], played: { magician: true }, used: { hands: true }, threats: {}, ach: {} })));
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    await tapCls('magician');
    const subs = await p.$$eval('#tr-sub button', (b) => b.map((x) => x.dataset.sub).join(' '));
    check(subs === 'class hands' && await p.locator('.tnode').count() === 19 && await p.locator('#tr-cls button').count() === 6, W + ' px tree: Magician has Class + Hands, 19 boxes (v1.87.0 + Top Billing), 6 classes: ' + subs);
    const rows = await p.$$eval('#tr-cls button', (b) => new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size);
    const cut = await p.$$eval('#tr-cls button span:first-child', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).length);
    check(rows === 2 && cut === 0 && await sw() <= W, W + ' px tree: the 6 classes in 2 rows, no name cut, fits');
    await tapc('#tr-sub [data-sub="hands"]');
    check(await p.locator('.tnode').count() === 9 && (await p.textContent('#tr-crumb')).replace(/\s+/g, ' ') === 'Classes \u203a Magician \u203a Cardician' && await sw() <= W, W + ' px tree: the Hands tree (v1.94.0: named Cardician), 9 boxes, the crumb line');
    await cx.close();
  }
  });
  sec('perks', async (SEC_W) => {
  // ---- v1.74.0 at 390 and 320: Honed (a Common box behind Guard Up, the old class boxes refunded once) and the
  // Your perks sheet (start screen and Pause: Common + class + that weapon's tree + pacts that fit, the totals) ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const pshot = async (name) => { if (!SHOTS || W !== 390) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(SHOTS, name + '-light-' + W + '.png') }); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    const groups = () => p.$$eval('#psh-list .psh-g', (h) => h.map((x) => x.dataset.tree).join(' '));
    const boxes = () => p.$$eval('#psh-list li', (l) => l.map((x) => x.dataset.node).join(' '));
    const sums = () => p.$$eval('#psh-sums dt', (d) => d.map((x) => x.textContent + ' ' + x.nextElementSibling.textContent).join(', '));
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5, cls: 'warrior', wpn: 'fire' }));
      // An old save: two class 'starts plain' boxes (10 Pips each) and the rest.
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 5, earned: 300, own: ['tough1', 'tough2', 'fire', 'guard', 'w-hp', 'w-torch', 'w-wup', 'a-aim', 'a-wup', 'fire-a1', 'long-a1', 'dual-a1', 'p-paid', 'p-oath'], played: { warrior: true, archer: true }, used: { fire: true, long: true, dual: true }, threats: {}, ach: {} })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    await p.waitForTimeout(500);
    let m = await meta();
    check(m.pips === 25 && !m.own.includes('w-wup') && !m.own.includes('a-wup') && !('wupBack' in m) && /Honed is a Common box now\. 20 Pips back\./.test(await p.textContent('#toast')), W + ' px old class boxes: 20 Pips back, once: ' + m.pips + ' ' + await p.textContent('#toast'));
    await p.reload(); await p.waitForSelector('#cover.on'); await p.waitForTimeout(500);
    check((await meta()).pips === 25 && !/Honed/.test(await p.textContent('#toast')), W + ' px reload: no second refund');
    // The Common tree: Honed under Guard Up, 40 Pips.
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    check(await p.locator('.tnode').count() === 22 && await p.isVisible('.tnode[data-node="honed"]') && await p.isVisible('.tnode[data-node="clean"]'), W + ' px Common: 22 boxes (v1.85.0) with Honed and Clean Hands (v1.78.0)');
    await tapc('.tnode[data-node="honed"]');
    check(/Needs 25 more Pips/.test(await p.textContent('#tsh-buy')) && /Guard Up I \u2713/.test(await p.textContent('#tsh-rows')) && /50 Pips/.test(await p.textContent('#tsh-rows')), W + ' px Honed: 50 Pips (v1.85.0), needs Guard Up I: ' + await p.textContent('#tsh-buy'));
    await tapc('#tsh-close');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('og.dice.meta.v1')); o.own = o.own.filter((x) => x !== 'guard'); o.pips = 99; localStorage.setItem('og.dice.meta.v1', JSON.stringify(o)); });
    await p.reload(); await p.waitForSelector('#cover.on'); await tapc('#treebtn'); await p.waitForSelector('#tree.on'); await tapc('.tnode[data-node="honed"]');
    check((await p.textContent('#tsh-buy')) === 'Needs Guard Up I' && await p.isDisabled('#tsh-buy'), W + ' px Honed without Guard Up: locked');
    await tapc('#tsh-close');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('og.dice.meta.v1')); o.own.push('guard'); o.pips = 25; localStorage.setItem('og.dice.meta.v1', JSON.stringify(o)); });
    // Start screen: Warrior + Fire Sword.
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    check(await p.isVisible('#perks-btn') && /^12 boxes for Warrior \u00b7 Fire Sword$/.test(await p.textContent('#perks-sub')), W + ' px start screen: Your perks: ' + await p.textContent('#perks-sub'));
    await tapc('#perks-btn');
    check(await p.isVisible('#psheet') && await groups() === 'common warrior fire pact', W + ' px perks: Common, Warrior, Fire Sword, Pacts: ' + await groups());
    const bx = await boxes();
    check(bx === 'tough1 tough2 tough3 fire fire2 guard guard2 w-hp w-hp2 w-torch fire-a1 p-paid' && !/long-|dual-|p-oath/.test(bx), W + ' px perks: no Long Sword, Dual Swords or Thorn Oath: ' + bx);
    check(await sums() === 'Max health +6, Re-rolls a fight +3, Block on turn 1 +3, Camp sleep heals +3', W + ' px perks totals: ' + await sums());
    check(/Warrior \u00b7 Fire Sword/.test(await p.textContent('#psh-for')) && /Burn goes up to 6/.test(await p.textContent('#psh-list')), W + ' px perks: each box with its line');
    check(await sw() <= W && await p.$eval('#psheet', (e) => e.scrollWidth <= e.clientWidth + 1), W + ' px perks sheet fits');
    await pshot('v175-perks-cover');
    await p.keyboard.press('Escape');
    check(await p.isHidden('#psheet') && await p.evaluate(() => document.activeElement.id) === 'perks-btn', W + ' px Escape closes, focus back on Your perks');
    // Short text: the box lines are short too, the sheet still fits.
    await p.evaluate(() => localStorage.setItem('og.dice.short.v1', '1')); await p.reload(); await p.waitForSelector('#cover.on');
    await tapc('#perks-btn');
    check(await sw() <= W && await p.$eval('#psheet', (e) => e.scrollWidth <= e.clientWidth + 1) && (await p.textContent('#psh-list')).length > 20, W + ' px Short text: the perks sheet fits');
    await tapc('#psh-close');
    await p.evaluate(() => localStorage.removeItem('og.dice.short.v1'));
    // Another class: the Archer's group only.
    await tapc('#classes [data-cls="archer"]');
    await tapc('#perks-btn');
    check(await groups() === 'common archer pact' && (await boxes()).includes('a-aim') && !(await boxes()).includes('w-hp'), W + ' px Archer: Common, Archer, Pacts: ' + await groups());
    await tapc('#psh-close');
    await tapc('#classes [data-cls="warrior"]');
    await tapc('#weapons [data-wp="fire"]');
    // A run: Pause > Your perks shows what the run started with, even after a buy.
    await p.fill('#code-in', 'RFN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('og.dice.meta.v1')); o.own.push('fire-a2'); localStorage.setItem('og.dice.meta.v1', JSON.stringify(o)); });
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    check(await p.isVisible('#pz-perks'), W + ' px Pause: Your perks');
    await tapc('#pz-perks');
    check(await groups() === 'common warrior fire pact' && !(await boxes()).includes('fire-a2') && /this run/.test(await p.textContent('#psh-for')), W + ' px Pause perks: the run\u2019s boxes: ' + await boxes());
    check(await sw() <= W, W + ' px Pause perks fits');
    await pshot('v175-perks-pause');
    await tapc('#psh-close');
    check(await p.isHidden('#psheet') && await p.evaluate(() => document.activeElement.id) === 'pz-perks', W + ' px Close: focus back on Your perks');
    await cx.close();
  }
  });
  sec('tree', async (SEC_W) => {
  // ---- v1.29.0 Pips, the Hero tree, foe threats (390 and 320) ----
  // TREE_SHOTS (env): where the four v1.29.0 shots go (tree Common, a class tree, threat picker, run-end Pips) at 390.
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const tshot = async (name) => { if (!TSHOTS || W !== 390) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(TSHOTS, name + '.png'), fullPage: true }); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    const MS = () => p.evaluate(() => window.__dice.get());
    // v1.34.0: a node opens the buy sheet; only the sheet's Buy buys. buy(id): open, Buy if it can, else Close.
    const openNode = async (id) => { await tapc('.tnode[data-node="' + id + '"]'); await p.waitForSelector('#tsheet:not([hidden])'); };
    const closeSheet = async () => { await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' }); };
    const buy = async (id) => { await openNode(id); if (await p.isEnabled('#tsh-buy')) { await tapc('#tsh-buy'); await p.waitForSelector('#tsheet', { state: 'hidden' }); } else await closeSheet(); };
    const tabN = (sel) => p.$eval(sel, (b) => (b.querySelector('.tab-n').textContent || (b.querySelector('.tab-n svg') ? 'lock' : '')) + (b.querySelector('.tab-dot') ? '*' : ''));
    // Node names never touch each other and stay on the screen.
    const labelsOk = () => p.evaluate(() => {
      const bad = [];
      document.querySelectorAll('#tr-grid .tfield').forEach((f) => {
        const r = [...f.querySelectorAll('.tnm')].map((x) => [x.closest('.tnode').dataset.node, x.getBoundingClientRect()]);
        r.forEach(([a, x]) => { if (x.left < 0 || x.right > document.documentElement.clientWidth) bad.push(a + ' off screen'); });
        for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
          const a = r[i][1], b = r[j][1];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(r[i][0] + '/' + r[j][0]);
        }
      });
      return bad;
    });
    await p.goto(GAME);
    await p.evaluate(() => {
      localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tipA.v1', '1'); localStorage.setItem('og.dice.tipM.v1', '1');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: -1, pick: 0 }));
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 40, earned: 40, own: [], played: {}, threats: {} }));
    });
    await p.reload();
    await p.waitForSelector('#cover.on');
    // Locked before the first win: the screen opens, says why, and buys nothing.
    check(/40 Pips/.test(await p.textContent('#treebtn')) && /win a run/.test(await p.textContent('#treebtn')), W + ' px tree: cover button shows 40 Pips, locked until a win');
    await tapc('#treebtn');
    await p.waitForSelector('#tree.on');
    check(/Win a run/.test(await p.textContent('#tr-note')), W + ' px tree: locked note before the first win');
    check(await p.locator('.tnode').count() === 0 && await p.locator('#tr-grid .tlocknote').count() === 1 && await p.locator('#tr-tabs .tab-dot').count() === 0, W + ' px tree: a locked tree shows a lock note, no boxes, no red dot');
    check((await meta()).own.length === 0, W + ' px tree: a locked tree buys nothing');
    // Open it: a run won, and a Warrior run played.
    await p.evaluate(() => { localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 300, earned: 300, own: [], played: { warrior: true }, threats: {} })); });
    await p.reload();
    await p.waitForSelector('#cover.on');
    await tapc('#treebtn');
    await p.waitForSelector('#tree.on');
    const tabs = await p.$$eval('#tr-tabs button', (b) => b.map((x) => x.dataset.tab));
    check(tabs.join(' ') === 'common classes pact' && await p.isHidden('#tr-cls'), W + ' px tree: tabs Common, Classes, Pacts (v1.58.0 option C): ' + tabs.join(' '));
    const clip = await p.$$eval('#tr-tabs button', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.dataset.tab));
    check(clip.length === 0, W + ' px tree: no tab name is cut off' + (clip.length ? ': ' + clip : ''));
    check(await p.locator('.tnode.can[data-node="tough1"]').count() === 1 && await p.locator('.tnode.locked[data-node="tough2"]').count() === 1, W + ' px tree: Tough I can be bought, Tough II is locked');
    check(await p.locator('.tlegend li').count() === 6 && await p.locator('.tnode.cap').count() === 0, W + ' px tree: the key shows 6 marks');
    let lb = await labelsOk();
    check(lb.length === 0, W + ' px tree: Common node names do not touch' + (lb.length ? ': ' + lb : ''));
    // Tap a node: the sheet opens with its name, text, cost and 'you have N'; nothing is bought yet.
    await openNode('tough1');
    const sh = await p.evaluate(() => ({ n: document.getElementById('tsh-name').textContent, t: document.getElementById('tsh-text').textContent, r: document.getElementById('tsh-rows').textContent, st: document.getElementById('tsh-state').textContent, b: document.getElementById('tsh-buy').textContent, ex: document.querySelector('.tnode[data-node="tough1"]').getAttribute('aria-expanded'), f: document.activeElement.id }));
    check(sh.n === 'Tough I' && /max health/.test(sh.t) && /5 Pips/.test(sh.r) && /you have 300/.test(sh.r) && sh.st === 'Can buy' && sh.b === 'Buy: 5 Pips' && sh.ex === 'true' && sh.f === 'tsh-buy', W + ' px tree: tap a node opens the sheet (name, text, cost, you have 300, Buy): ' + JSON.stringify(sh));
    check((await meta()).own.length === 0, W + ' px tree: tapping a node does not buy it (Buy needs the sheet button)');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#tsheet', { state: 'hidden' });
    check((await meta()).own.length === 0 && await p.evaluate(() => document.activeElement && document.activeElement.dataset.node) === 'tough1', W + ' px tree: Esc shuts the sheet, buys nothing, focus back on the node');
    await openNode('tough1');
    await tapc('#tsh-back');
    await p.waitForSelector('#tsheet', { state: 'hidden' });
    check((await meta()).own.length === 0, W + ' px tree: a tap outside shuts the sheet');
    await openNode('tough1');
    await tapc('#tsh-buy');
    await p.waitForSelector('#tsheet', { state: 'hidden' });
    check((await meta()).own.join() === 'tough1' && await p.locator('.tnode.owned[data-node="tough1"]').count() === 1, W + ' px tree: the sheet\u2019s Buy buys it and shuts the sheet');
    await buy('purse');
    await buy('tough2');
    let m = await meta();
    check(m.own.join() === 'tough1,purse,tough2' && m.pips === 300 - 5 - 5 - 10, W + ' px tree: buy Tough I, Coin Purse, Tough II: ' + JSON.stringify(m));
    check(await p.locator('.tnode.owned').count() === 3 && /280 Pips/.test(await p.textContent('#tr-pips')), W + ' px tree: 3 boxes owned, 280 Pips left');
    await openNode('up');
    const upb = await p.textContent('#tsh-buy');
    check(!(await p.isEnabled('#tsh-buy')) && /^Needs Tough III \+ Guard Up I$/.test(upb) && /Locked/.test(await p.textContent('#tsh-state')) && /no/.test(await p.innerHTML('#tsh-rows')), W + ' px tree: a box with its prerequisites missing says so: ' + upb);
    await closeSheet();
    check((await meta()).own.length === 3, W + ' px tree: nothing bought from a locked box');
    // Tab counts (owned/all) and the red dot (a box you can buy there).
    const cn0 = [await tabN('#tr-tabs [data-tab="common"]'), await tabN('#tr-tabs [data-tab="classes"]')];
    await tapc('#tr-tabs [data-tab="classes"]');
    const cls5 = await p.$$eval('#tr-cls button', (b) => b.map((x) => x.dataset.tab));
    const cn = cn0.concat([await tabN('#tr-cls [data-tab="warrior"]'), await tabN('#tr-cls [data-tab="archer"]')]);
    check(cn.join() === '3/22*,0/18*,0/18*,lock' && cls5.join(' ') === 'warrior archer mage guardian druid magician', W + ' px tree: tab counts and red dots (v1.62.0 Notch Knife, v1.63.0 Trail Luck, v1.74.0 Honed, v1.77.0 Clean Hands: Common 3/14 dot, Classes 0/12 dot, Warrior 0/12 dot, Archer locked), 5 classes in their row: ' + cn.join() + ' ' + cls5.join(' '));
    const clip5 = await p.$$eval('#tr-cls button', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.dataset.tab));
    check(clip5.length === 0, W + ' px tree: no class name is cut off' + (clip5.length ? ': ' + clip5 : ''));
    await tapc('#tr-tabs [data-tab="common"]');
    check(await sw() <= W, W + ' px tree: Common fits (' + await sw() + ')');
    await tshot('tree-common-390');
    await tapCls('warrior');
    check(await p.locator('.tnode[data-node="w-start"]').count() === 1 && await p.locator('.tnode.can').count() >= 2, W + ' px tree: the Warrior tab is open (a Warrior run played)');
    check(await p.locator('.tnode.cap').count() === 2 && await p.locator('#tr-grid .tor').count() === 3, W + ' px tree: Warrior: 2 last boxes, 3 \u2018or\u2019 marks (v1.85.0: + the new pick)');
    lb = await labelsOk();
    check(lb.length === 0, W + ' px tree: Warrior node names do not touch' + (lb.length ? ': ' + lb : ''));
    await buy('w-hp');
    check(await sw() <= W, W + ' px tree: the Warrior tree fits');
    await tshot('tree-warrior-390');
    await tapCls('archer');
    check(/Play a run as the Archer/.test(await p.textContent('#tr-note')) && await p.locator('.tnode.can').count() === 0, W + ' px tree: the Archer tab stays shut until an Archer run');
    // Reset all trees (v1.69.0; Respec takes back one tab): every Pip back.
    await tapc('#tr-reset');
    m = await meta();
    check(m.own.length === 0 && m.pips === 300 - 25 + 17, W + ' px tree: Reset all gives 70% of the Pips back (v1.85.0): ' + JSON.stringify(m));
    await tapc('#tr-tabs [data-tab="common"]');
    await buy('tough1');
    await buy('purse');
    await tapc('#tr-done');
    await p.waitForSelector('#cover.on');
    // A new run gets the tree: 26 health, 15 gold.
    await tapc('#new');
    await p.waitForSelector('#map.on');
    let s = await MS();
    check(s.maxHp === 25 && s.gold === 10 && s.tree && s.tree.hp === 1, W + ' px tree: a new run has Tough I and Coin Purse I (v1.85.0: +1, 10 gold): ' + s.maxHp + ' health, ' + s.gold + ' gold');
    // ---- v1.32.0 weapon trees: a subtab row under each class tab; exclusive picks; respec ----
    // WTREE_SHOTS (env): where the v1.32.0 shots go (4 weapon trees and the Warrior class tree) at 390.
    const WSHOTS = process.env.WTREE_SHOTS || '';
    if (WSHOTS) fs.mkdirSync(WSHOTS, { recursive: true });
    const wshot = async (name) => { if (!WSHOTS || W !== 390) return; await p.waitForTimeout(400); await p.screenshot({ path: path.join(WSHOTS, name + '.png'), fullPage: true }); };
    await p.goto(GAME);
    // No live run (a paused run hides the tree): the page saves on pagehide, so drop the save after it does.
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); window.addEventListener('pagehide', () => localStorage.removeItem('og.dice.v2')); });
    await p.evaluate(() => localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 600, earned: 600, own: [], played: { warrior: true, archer: true, mage: true, guardian: true }, used: { fire: true, longbow: true, storm: true, mace: true }, threats: {} })));
    await p.reload();
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await tapc('#treebtn');
    await p.waitForSelector('#tree.on');
    check(await p.isHidden('#tr-sub'), W + ' px weapon trees: no subtab row on the Common tab');
    await tapCls('warrior');
    const subs = await p.$$eval('#tr-sub button', (b) => b.map((x) => x.dataset.sub + (x.querySelector('svg') ? '*' : '')));
    check(subs.join() === 'class,sword*,dual*,long*,fire', W + ' px weapon trees: Warrior subtabs Class + 4 weapons, unused ones locked: ' + subs.join());
    const sclip = await p.$$eval('#tr-sub button', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map((x) => x.dataset.sub));
    check(sclip.length === 0, W + ' px weapon trees: no subtab name is cut off' + (sclip.length ? ': ' + sclip : ''));
    check(await p.locator('.trbr').count() === 3 && await p.locator('.trsig').count() === 1 && await p.locator('.tnode[data-node="w-rg"]').count() === 1, W + ' px weapon trees: the Warrior class tree shows 2 branches with its new boxes and the signature panel (v1.87.0)');
    check(await tabN('#tr-cls [data-tab="warrior"]') === '0/26*' && await tabN('#tr-sub [data-sub="fire"]') === '0/8*' && await tabN('#tr-sub [data-sub="sword"]') === 'lock', W + ' px weapon trees: Warrior counts its class + open weapon trees (0/26), Fire Sword 0/8, Sword locked');
    await buy('w-start'); await buy('w-max'); await buy('w-rg');
    await wshot('class-warrior-390');
    await tapc('#tr-sub [data-sub="sword"]');
    check(/Use the Sword in a run/.test(await p.textContent('#tr-note')) && await p.locator('.tnode.can').count() === 0, W + ' px weapon trees: an unused weapon\u2019s tree is shut');
    await tapc('#tr-sub [data-sub="fire"]');
    check(await p.locator('.trbr').count() === 2 && await p.locator('.tnode').count() === 8, W + ' px weapon trees: Fire Sword tree: 2 branches, 8 boxes');
    await buy('fire-a1');
    await buy('fire-ax');
    let wm = await meta();
    const spent4 = await p.evaluate(() => ['w-start', 'w-max', 'w-rg', 'fire-a1', 'fire-ax'].reduce((a, id) => a + DiceMeta.node(id).cost, 0));
    check(wm.own.indexOf('fire-ax') >= 0 && wm.pips === 600 - spent4, W + ' px weapon trees: buy Dry Wood, then Blaze Up: ' + JSON.stringify(wm.own) + ' ' + wm.pips);
    await openNode('fire-ay');
    const tkb = await p.textContent('#tsh-buy');
    check(!(await p.isEnabled('#tsh-buy')) && tkb === 'Taken: Blaze Up' && /Respec to switch/.test(await p.textContent('#tsh-why')) && await p.getAttribute('#tsh-name', 'class') === 'struck', W + ' px weapon trees: Deep Burn\u2019s sheet says Taken: Blaze Up, no Buy: ' + tkb);
    await closeSheet();
    wm = await meta();
    check(wm.own.indexOf('fire-ay') < 0, W + ' px weapon trees: Deep Burn is blocked once Blaze Up is owned');
    const tkn = await p.evaluate(() => { const n = document.querySelector('.tnode[data-node="fire-ay"]'); return [n.classList.contains('taken'), getComputedStyle(n.querySelector('.tnm')).textDecorationLine, n.getAttribute('aria-label')]; });
    check(tkn[0] && /line-through/.test(tkn[1]) && /Taken: Blaze Up/.test(tkn[2]), W + ' px weapon trees: Deep Burn shows faded, x, struck name, Taken: Blaze Up: ' + tkn.join(' | '));
    await buy('fire-a3');
    check(await p.locator('.tnode.owned[data-node="fire-a3"]').count() === 1 && await p.locator('.tnode.cap[data-node="fire-a3"]').count() === 1, W + ' px weapon trees: the capstone (rounded square) is bought');
    lb = await labelsOk();
    check(lb.length === 0, W + ' px weapon trees: Fire Sword node names do not touch' + (lb.length ? ': ' + lb : ''));
    check(await sw() <= W, W + ' px weapon trees: the Fire Sword tree fits (' + await sw() + ')');
    await wshot('wtree-fire-390');
    for (const [tab, sub] of [['archer', 'longbow'], ['mage', 'storm'], ['guardian', 'mace']]) {
      await tapCls(tab);
      await tapc('#tr-sub [data-sub="' + sub + '"]');
      const nn = await p.evaluate((t) => DiceMeta.treeNodes(t).length, sub);
      check(await p.locator('.tnode').count() === nn && nn >= 8 && await sw() <= W, W + ' px weapon trees: the ' + sub + ' tree shows and fits');
      lb = await labelsOk();
      check(lb.length === 0, W + ' px weapon trees: ' + sub + ' node names do not touch' + (lb.length ? ': ' + lb : ''));
      await buy(sub + '-b1'); if (await p.evaluate((id) => !!DiceMeta.node(id), sub + '-b2')) await buy(sub + '-b2'); await buy(sub + '-by');
      await wshot('wtree-' + sub + '-390');
    }
    // The subtab pick is kept per class tab.
    await tapCls('warrior');
    check(await p.getAttribute('#tr-sub [data-sub="fire"]', 'aria-selected') === 'true', W + ' px weapon trees: the Warrior tab comes back on the Fire Sword');
    // Reset all trees frees the pick: 70% of the Pips back (v1.85.0), Deep Burn can be bought now.
    const pre = (await meta()).pips;
    await tapc('#tr-reset');
    wm = await meta();
    check(wm.own.length === 0 && wm.pips === pre + Math.floor((600 - pre) * 0.7), W + ' px weapon trees: Reset all gives 70% back: ' + pre + ' -> ' + wm.pips);
    await buy('fire-a1');
    await buy('fire-ay');
    wm = await meta();
    check(wm.own.join() === 'fire-a1,fire-ay' && await p.locator('.tnode.taken[data-node="fire-ax"]').count() === 1, W + ' px weapon trees: after respec Deep Burn is bought and Blaze Up is shut: ' + wm.own.join());
    // A run with the Fire Sword gets its weapon tree; a Sword run does not.
    await tapc('#tr-done');
    await p.waitForSelector('#cover.on');
    const wr = await p.evaluate(() => { const r = DiceMeta.apply(Dice.newRun('RFN-48213'), DiceMeta.clean(JSON.parse(localStorage.getItem('og.dice.meta.v1'))).own); const q = DiceMeta.apply(Dice.newRun('RSN-48213'), DiceMeta.clean(JSON.parse(localStorage.getItem('og.dice.meta.v1'))).own); return [r.wt, q.wt === undefined]; });
    const wfx = await p.evaluate(() => [DiceMeta.node('fire-a1').fx.fireMax, DiceMeta.node('fire-ay').fx.burnX]);
    check(wr[0] && wr[0].fireMax === wfx[0] && wr[0].burnX === wfx[1] && wr[1], W + ' px weapon trees: a Fire Sword run gets them, a Sword run not: ' + JSON.stringify(wr));
    // Threats: on the level picker for level 3 (v1.89.0; was 5; a level 3 win opens them); kept.
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    check(await p.isHidden('#threats'), W + ' px threats: hidden on level 0');
    await tapc('#levels [data-lv="3"]');
    check(await p.isVisible('#threats') && (await p.textContent('#thr-lbl')) === 'L3+0', W + ' px threats: shown on level 3, L3+0');
    await tapc('#threats [data-thr="hit"][data-d="1"]');
    await tapc('#threats [data-thr="hit"][data-d="1"]');
    check((await p.textContent('#thr-lbl')) === 'L3+4' && (await meta()).threats.hit === 2, W + ' px threats: Sharp Teeth 2 ranks = L3+4');
    check(await p.isDisabled('#threats [data-thr="hit"][data-d="1"]'), W + ' px threats: + stops at the last rank');
    await p.reload();
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    check((await p.textContent('#thr-lbl')) === 'L3+4' && /Level 3\+4/.test(await p.textContent('#new-sub')), W + ' px threats: the pick is kept after a reload');
    check(await sw() <= W, W + ' px threats: fits');
    if (TSHOTS && W === 390) { await p.waitForTimeout(400); await p.locator('.levelbox').screenshot({ path: path.join(TSHOTS, 'threat-picker-390.png') }); }
    // A level 3 run with threats: L3+4 next to the code; foes hit 2 harder; same map as without.
    await tapc('#new');
    await p.waitForSelector('#map.on');
    s = await MS();
    check(s.level === 3 && s.thrPick && s.thrPick.hit === 2 && /L3\+4/.test(await p.textContent('#st-code')), W + ' px threats: the run shows ' + await p.textContent('#st-code'));
    const same = await p.evaluate((c) => JSON.stringify(Dice.mapOf(Dice.newRun(c))) === JSON.stringify(Dice.mapOf(window.__dice.get())), s.code);
    check(same, W + ' px threats: same code, same map');
    await tapc('#go');
    await p.waitForSelector('#fight.on');
    const add = await p.evaluate((c) => { const a = Dice.newRun(c); Dice.enter(a, 0); return window.__dice.get().fight.add - a.fight.add; }, s.code);
    check(add === 2, W + ' px threats: foe hits +2');
    // Lose the run (as if 5 fights, an elite and a boss were won): the run-end screen shows the Pips earned.
    await p.evaluate(() => { const r = window.__dice.get(); r.fights = 5; r.elites = 1; r.bosses = 1; r.hp = 1; r.fight.pBlock = 0; r.fight.foe = 'rat'; r.fight.step = 0; r.fight.stun = false; r.fight.dodge = false; localStorage.setItem('og.dice.v2', JSON.stringify(r)); });
    await p.reload();
    if (await p.isVisible('#resume')) await tapc('#resume');
    const before = (await meta()).pips;
    await tapc('#end');
    await p.waitForSelector('#over.on');
    s = await MS();
    const want = await p.evaluate(() => DiceMeta.pips(window.__dice.get()));
    check(await p.isVisible('#ov-pips') && (await p.textContent('#ov-pips')).includes('+' + want + ' Pips') && s.pipsGot === want, W + ' px run end: ' + await p.textContent('#ov-pips'));
    check((await meta()).pips === before + want && /L3\+4/.test(await p.textContent('#ov-code')) && /Level 3\+4/.test(await p.textContent('#sharebox')), W + ' px run end: Pips in the wallet, L3+4 by the code and in the share text');
    check(await sw() <= W, W + ' px run end fits');
    await tshot('run-end-pips-390');
    await cx.close();
  }

  });
  sec('traits', async (SEC_W) => {
  // ---- v1.31.0 at 390 and 320: foe guard (a small shield number), trait marks and their tip, a boss trait, Herbs, a stuck die ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const vshot = async (name, el) => { if (!SHOTS31 || W !== 390) return; await p.waitForTimeout(450); const f = path.join(SHOTS31, name + '-390.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(350); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350);
    let st = await VS();
    check(Array.isArray(st.fight.traits) && st.fight.traits.length === 2 && typeof st.fight.guard === 'number', W + ' px a level 3 fight has 2 traits (v1.89.0; was 1) and a guard: ' + JSON.stringify([st.fight.traits, st.fight.guard]));
    // A foe with guard 2 and two traits.
    await vset(`s.fight.foe = 'skeleton'; s.fight.step = 1; s.fight.guard = 2; s.fight.block = 2; s.fight.traits = ['thick', 'hextouch']; s.fight.hp = s.fight.max = 30; s.fight.add = 0; s.fight.dice = [{ v: 6, on: -1 }, { v: 3, on: -1 }, { v: 2, on: -1 }, { v: 1, on: -1 }]; s.hp = 10; s.maxHp = 30;`);
    const marks = await p.$$eval('#foe-marks .fmark', (m) => m.map((e) => ({ t: e.textContent, cls: e.className, h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width })));
    check(marks.length === 3 && /guard/.test(marks[0].cls) && marks[0].t === '2' && marks[1].t === 'Thick' && marks[2].t === 'Hex Touch' && marks.every((m) => m.h <= 22), W + ' px a small guard shield (2) and 2 trait marks: ' + JSON.stringify(marks));
    check(await sw() <= W, W + ' px the fight with guard and traits fits');
    const nameTop = await p.$eval('#foe-name', (e) => e.getBoundingClientRect().top), markTop = await p.$eval('#foe-marks .fmark', (e) => e.getBoundingClientRect().top);
    check(markTop - nameTop < 40, W + ' px the marks sit by the foe name');
    await vshot('v131-guard-traits', '#fight .foe');
    // Tap a trait: its tip in plain words; tap again: it closes. The guard mark has its own tip.
    await tapc('#foe-marks [data-tip="thick"]');
    const tip = await p.textContent('#foe-tip');
    check(await p.isVisible('#foe-tip') && tip.includes('Thick') && tip.includes('Your block from dice is 1 less.'), W + ' px trait tip: ' + tip);
    check(await p.getAttribute('#foe-marks [data-tip="thick"]', 'title') === 'Thick: Your block from dice is 1 less.', W + ' px hover tip (title)');
    await vshot('v131-trait-tip', '#fight .foe');
    await tapc('#foe-marks [data-tip="thick"]');
    check(!(await p.isVisible('#foe-tip')), W + ' px the tip closes on a 2nd tap');
    await tapc('#foe-marks [data-tip="guard"]');
    check(/gets 2 block back at the start of each of its turns/.test(await p.textContent('#foe-tip')), W + ' px guard tip');
    // A hit breaks the guard first; Thick takes 1 off your block.
    const swc = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'sword')), shc = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'shield'));
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${swc}"]`);
    st = await VS();
    check(st.fight.hp === 30 - 4 && st.fight.block === 0, W + ' px a 6 against guard 2: 4 damage');
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${shc}"]`);
    st = await VS();
    check(st.fight.pBlock === 2, W + ' px Thick: a 3 on Shield blocks 2');
    await tapc('#end'); await p.waitForTimeout(400);
    st = await VS();
    check(st.fight.block === 2 + 5 && /guards 5/.test(await p.textContent('#msg')), W + ' px its guard comes back, plus its Guard 5 move: block ' + st.fight.block);
    // A boss trait: a red mark.
    await vset(`s.fight.foe = 'golem'; s.fight.step = 1; s.fight.guard = 1; s.fight.block = 1; s.fight.traits = ['oddeven', 'grows']; s.fight.hp = s.fight.max = 69; s.fight.add = 0;`);
    const bm = await p.$eval('#foe-marks .fmark.trait.boss', (e) => ({ t: e.textContent, c: getComputedStyle(e).color, a: e.getAttribute('aria-label') }));
    check(bm.t === 'Odd or Even' && bm.c === 'rgb(179, 32, 30)' && /^Boss trait Odd or Even/.test(bm.a), W + ' px a boss trait is a red mark: ' + JSON.stringify(bm));
    check(await sw() <= W, W + ' px the boss with marks fits');
    await tapc('#foe-marks [data-tip="oddeven"]');
    check(/\(boss trait\)/.test(await p.textContent('#foe-tip')), W + ' px boss trait tip says so');
    await vshot('v131-boss-trait', '#fight .foe');
    // Herbs: the 1st die heals half (round up), the 2nd 1. A stuck die says why.
    await vset(`s.gear.push({ id: 'herbs', up: false }); s.fight.traits = ['thief']; s.fight.foe = 'toad'; s.fight.step = 0; s.fight.hp = s.fight.max = 44; s.fight.dice = [{ v: 6, on: -1 }, { v: 5, on: -1 }, { v: 6, on: -1, stuck: 'thief' }]; s.hp = 10; s.maxHp = 30; s.fight.uses = {};`);
    const hb = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'herbs'));
    check((await p.textContent(`#gear .eq[data-c="${hb}"] .need`)) === 'any', W + ' px Herbs takes any die');
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${hb}"]`);
    check((await VS()).hp === 13 && /You heal 3/.test(await p.textContent('#msg')), W + ' px Herbs: a 6 heals 3');
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${hb}"]`);
    check((await VS()).hp === 14 && /You heal 1/.test(await p.textContent('#msg')), W + ' px Herbs: the 2nd die heals 1');
    await vshot('v131-herbs');
    const stuck = await p.$$eval('#tray .die.stuck', (d) => d.map((e) => e.getAttribute('aria-label')));
    check(stuck.length === 1 && /taken by the Dice Thief/.test(stuck[0]), W + ' px a stuck die is marked: ' + stuck);
    await tapc('#tray .die.stuck');
    check(/taken by the Dice Thief this turn/.test(await p.textContent('#msg')) && (await VS()).fight.dice[2].on < 0, W + ' px a stuck die says why and stays');
    check(await sw() <= W, W + ' px Herbs and the stuck die fit');
    await cx.close();
  }

  });
  sec('pacts', async (SEC_W) => {
  // ---- v1.33.0 at 390 and 320: weapon- to base, a d4 for a Warrior, two dice on one card, a split card, a pact buy ----
  const SH133 = process.env.SHOTS133 || '';
  if (SH133) fs.mkdirSync(SH133, { recursive: true });
  const SH138 = process.env.SHOTS138 || '';   // v1.38.0 pact challenge shots (390 and 320)
  if (SH138) fs.mkdirSync(SH138, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    let cx = await browser.newContext(opts), p = await cx.newPage();
    const hook = () => { p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept()); };
    hook();
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH133 || W !== 390) return; await p.waitForTimeout(450); const f = path.join(SH133, name + '-390.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(350);
    // Weapon-: the run starts with Sword-.
    const n0 = await p.textContent('#gear .eq[data-c="0"] .eq-h b');
    check(/^Sword-/.test(n0) && (await VS()).gear[0].dn === true, W + ' px the run starts with Sword-: ' + n0);
    check(/Deal X\u22121 damage/.test(await p.textContent('#gear .eq[data-c="0"] p')), W + ' px Sword- says deal X-1');
    await shot('v133-sword-minus', '#gear .eq[data-c="0"]');
    // A d4 for the Warrior: drawn as a triangle, and fits a 1-3 card.
    await vset(`s.ds = [6, 6, 6, 6, 4]; s.dice = 5; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40; s.fight.add = 0; s.fight.dice = [{ v: 5, on: -1 }, { v: 3, on: -1 }, { v: 4, on: -1 }, { v: 2, on: -1 }, { v: 3, on: -1, s: 4 }]; s.fight.uses = {}; s.fight.wait = {}; s.gear.push({ id: 'blow2', up: false }, { id: 'forkaxe', up: false });`);
    const tri = await p.$$eval('#tray .die', (d) => d.map((e) => e.classList.contains('tri')));
    check(tri.length === 5 && tri[4] && !tri[0], W + ' px a d4 in a Warrior run is a triangle: ' + JSON.stringify(tri));
    check(/d4 Die 3/.test(await p.getAttribute('#tray .die[data-d="4"]', 'aria-label')), W + ' px the d4 says so');
    check(/4 d6 \+ 1 d4|5 dice/.test(await p.evaluate(() => Dice.diceWords(window.__dice.get()))), W + ' px dice words');
    await shot('v133-d4-warrior', '#tray');
    const shc = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'shield'));
    await tapc('#tray .die[data-d="4"]'); await tapc(`#gear .eq[data-c="${shc}"]`);
    check((await VS()).fight.pBlock === 3, W + ' px the d4 3 blocks 3 on the Shield');
    check(await sw() <= W, W + ' px the fight with a d4 fits');
    // Two dice on one card: the 1st waits, tap the card to take it back, then 3 + 4 = 7.
    const bc = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'blow2'));
    check((await p.textContent(`#gear .eq[data-c="${bc}"] .need`)) === 'any 2', W + ' px Heave shows any 2 (v1.73.0 #15)');
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${bc}"]`);
    let st = await VS();
    check(st.fight.wait[bc] === 1 && st.fight.hp === 40 && /waits on Heave/.test(await p.textContent('#msg')), W + ' px the 1st die waits on the card');
    check(await p.locator(`#gear .eq.waiting[data-c="${bc}"] .slot.duo .wait`).count() === 1, W + ' px the waiting die shows in its box');
    await shot('v133-duo-waiting', `#gear .eq[data-c="${bc}"]`);
    await tapc(`#gear .eq[data-c="${bc}"]`);
    st = await VS();
    check(st.fight.wait[bc] == null && st.fight.dice[1].on === -1 && /Took back the 3/.test(await p.textContent('#msg')), W + ' px tap the card: the die comes back');
    await tapc('#tray .die[data-d="1"]'); await tapc(`#gear .eq[data-c="${bc}"]`);
    await tapc('#tray .die[data-d="2"]'); await tapc(`#gear .eq[data-c="${bc}"]`);
    st = await VS();
    check(st.fight.hp === 40 - 8 && st.fight.wait[bc] == null, W + ' px 3 + 4 on Heave: deal 8 (hp ' + st.fight.hp + ')');
    // A split card: two lines, the one the lifted die picks is lit.
    const fc = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'forkaxe'));
    const lines = await p.$$eval(`#gear .eq[data-c="${fc}"] .mq.split li`, (l) => l.map((e) => e.textContent));
    check(lines.length === 2 && /^Odd: deal X\+2/.test(lines[0]) && /^Even: block X\+2/.test(lines[1]), W + ' px Fork Axe shows two lines: ' + JSON.stringify(lines));
    await tapc('#tray .die[data-d="3"]');
    check(await p.locator(`#gear .eq[data-c="${fc}"] .mq.split li.on`).count() === 1 && /Even/.test(await p.textContent(`#gear .eq[data-c="${fc}"] .mq.split li.on`)), W + ' px a lifted 2 lights the Even line');
    await shot('v133-split', `#gear .eq[data-c="${fc}"]`);
    await tapc(`#gear .eq[data-c="${fc}"]`);
    check((await VS()).fight.pBlock === 3 + 4, W + ' px a 2 on Fork Axe blocks 4');
    check(await sw() <= W, W + ' px the fight with two-dice and split cards fits');
    await shot('v133-fight');
    // v1.73.0 (#15) Dead Eight: says it rests, the preview too; after a hit it rests 1 turn (kept over a reload), then is back.
    await vset(`s.gear.push({ id: 'eight', up: false }); s.order = null; Object.assign(s.fight, { uses: {}, wait: {}, cd: {}, hp: 40, max: 40, block: 0, dice: [3, 5, 4, 4, 1].map((v) => ({ v, on: -1 })) });`);
    const ec = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'eight'));
    check(/2 dice, then rests 1 turn/.test(await p.textContent(`#gear .eq[data-c="${ec}"] .uses`)), W + ' px Dead Eight says it rests 1 turn');
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${ec}"]`);
    await tapc('#tray .die[data-d="1"]');
    check(/then rests 1 turn/.test(await p.textContent(`#gear .eq[data-c="${ec}"] .pv`)), W + ' px the Dead Eight preview says it rests');
    await tapc(`#gear .eq[data-c="${ec}"]`);
    check((await VS()).fight.hp === 40 - 15, W + ' px 3 + 5 on Dead Eight: deal 15');
    await vset(`s.fight.turn += 1; s.fight.uses = {}; s.fight.dice.forEach((d) => { d.on = -1; });`);
    check(await p.locator(`#gear .eq.spent[data-c="${ec}"] .tagline.rest`).count() === 1, W + ' px the turn after: Dead Eight is greyed, Ready in 1');
    await tapc('#tray .die[data-d="2"]'); await tapc(`#gear .eq[data-c="${ec}"]`);
    check((await VS()).fight.wait[ec] == null && /ready again in 1 turn/.test(await p.textContent('#msg')), W + ' px a resting Dead Eight refuses a die');
    await vset(`s.fight.turn += 1; s.fight.uses = {}; s.fight.dice.forEach((d) => { d.on = -1; });`);
    check(await p.locator(`#gear .eq.spent[data-c="${ec}"]`).count() === 0, W + ' px the turn after that: Dead Eight is back');
    // Weapon- to base: the floor 1 boss lifts Sword- to Sword.
    await vset(`s.xp = 5; s.xpN = 0; s.at = Dice.mapOf(s).boss; s.path = [[0, 2, 5, 7, 8]]; s.cleared = [[0, 2, 5]]; Dice.startFight(s, 'toad', 0, false, false); s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; s.fight.traits = []; s.fight.dice[0] = { v: 4, on: -1 };`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    const wu = await p.evaluate(() => ({ t: (document.getElementById('pk-wup') || {}).textContent || '', dn: !!window.__dice.get().gear[0].dn, up: window.__dice.get().gear[0].up }));
    check(/^Sword !/.test(wu.t) && !wu.dn && !wu.up, W + ' px after the floor 1 boss Sword- is now Sword: ' + JSON.stringify(wu));
    await shot('v133-weapon-up');
    // A pact buy: the Pacts tab, Glass Heart, 2 at most, a fitted run gets it.
    // A fresh phone (the page saves its run when it closes, so a new context, not a reload).
    await cx.close(); cx = await browser.newContext(opts); p = await cx.newPage(); hook();
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 100, earned: 100, own: [], played: { warrior: true }, threats: {}, ach: Object.assign(Object.fromEntries(DiceMeta.ACH.map((a) => [a.id, a.need])), { 'p-bond': 5, 'p-small': 2 }) })); });
    await p.reload(); await p.waitForSelector('#cover.on');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    await tapc('#tr-tabs [data-tab="pact"]');
    const pn = await p.$$eval('#tr-grid .tnode', (b) => b.map((x) => x.dataset.node));
    check(pn.length >= 8 && pn.every((x) => /^p-/.test(x)), W + ' px the Pacts tab lists the pacts: ' + pn.length);
    check(/2 on at a time/i.test(await p.textContent('#tr-note')), W + ' px the Pacts note (v1.88.2: 2 on at a time)');
    const clip = await p.$$eval('#tr-tabs button', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.dataset.tab));
    check(clip.length === 0 && await sw() <= W, W + ' px tree tabs with Pacts fit' + (clip.length ? ': ' + clip : ''));
    // v1.34.0: a pact is a node; its sheet shows the upside, the downside and who it fits; only the sheet's Buy buys.
    const pbuy = async (id) => { await tapc('.tnode[data-node="' + id + '"]'); await p.waitForSelector('#tsheet:not([hidden])'); if (await p.isEnabled('#tsh-buy')) await tapc('#tsh-buy'); else await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' }); };
    check(await p.locator('#tr-grid .tnode').count() === pn.length && await p.isHidden('#tr-sub') && /0\/16\*/.test(await p.$eval('#tr-tabs [data-tab="pact"] .tab-n', (e) => e.textContent + (e.querySelector('.tab-dot') ? '*' : ''))), W + ' px Pacts: nodes, no subtabs, tab count 0/16 + red dot (v1.226.0 + 6 linked pacts)');
    await tapc('.tnode[data-node="p-small"]'); await p.waitForSelector('#tsheet:not([hidden])');
    const psh = await p.textContent('#tsh-rows');
    check(/Up\+1 die/.test(psh) && /ButTwo of your d6/.test(psh) && /Only: Sword/.test(psh) && (await p.textContent('#tsh-buy')) === 'Locked', W + ' px a pact\u2019s sheet shows its upside, downside and who it fits (v1.38.0: locked, 2/3): ' + psh);
    await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' });
    if (TSHOTS && W === 390) { await tapc('.tnode[data-node="p-glass"]'); await p.waitForSelector('#tsheet:not([hidden])'); await p.waitForTimeout(400); await p.screenshot({ path: path.join(TSHOTS, 'tree-pacts-panel-390.png'), fullPage: true }); await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' }); }
    // v1.38.0: a locked pact's sheet shows its challenge and progress; it cannot be bought.
    await tapc('.tnode[data-node="p-bond"]'); await p.waitForSelector('#tsheet:not([hidden])');
    const lk = await p.textContent('#tsh-rows');
    check(/OpenWin level 3 or up as the Archer, 8 times\.Archer L3\+ wins: 5\/8/.test(lk) && !(await p.isEnabled('#tsh-buy')) && (await p.textContent('#tsh-buy')) === 'Locked' && (await p.textContent('#tsh-state')) === 'Locked', W + ' px v1.38.0 a locked pact shows its challenge and progress: ' + lk + ' / ' + await p.textContent('#tsh-buy'));
    const lkFit = await p.evaluate(() => { const r = document.getElementById('tsheet').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
    check(lkFit, W + ' px v1.38.0 the locked pact sheet fits');
    if (SH138) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SH138, 'pact-locked-' + W + '.png') }); }
    await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' });
    await tapc('.tnode[data-node="p-glass"]'); await p.waitForSelector('#tsheet:not([hidden])');
    check(/Challenge done/.test(await p.textContent('#tsh-rows')) && /Buy: 30 Pips/.test(await p.textContent('#tsh-buy')), W + ' px v1.38.0 a done challenge: the pact costs Pips');
    if (SH138) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SH138, 'pact-open-' + W + '.png') }); }
    await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' });
    check(/do its challenge/i.test(await p.textContent('#tr-note')), W + ' px v1.38.0 the Pacts note says challenges');
    if (SH138) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SH138, 'pacts-tab-' + W + '.png'), fullPage: true }); }
    await pbuy('p-glass');
    await pbuy('p-chain');
    let mt = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mt.own.includes('p-glass') && mt.own.includes('p-chain') && mt.pips === 40, W + ' px bought Glass Heart and Chain Roll: ' + JSON.stringify(mt.own));
    await tapc('.tnode[data-node="p-heavy"]'); await p.waitForSelector('#tsheet:not([hidden])');
    check(!(await p.isEnabled('#tsh-buy')) && /2 pacts on already/.test(await p.textContent('#tsh-buy')) && /on 2\/2/.test(await p.textContent('#tr-grid .trbr-h')), W + ' px a 3rd pact: the sheet says 2 pacts on already (v1.88.2): ' + await p.textContent('#tsh-buy'));
    await tapc('#tsh-close'); await p.waitForSelector('#tsheet', { state: 'hidden' });
    mt = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(!mt.own.includes('p-heavy'), W + ' px a 3rd pact is refused');
    if (TSHOTS && W === 390) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(TSHOTS, 'tree-pacts-390.png'), fullPage: true }); }
    check(/Drop pacts: 42/.test(await p.textContent('#tr-respec')), W + ' px Drop pacts button (v1.85.0: 70% of 60)');
    await shot('v133-pacts');
    // Drop the pacts: Pips back; buy them again.
    await tapc('#tr-respec');
    mt = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mt.pips === 82 && !mt.own.some((x) => /^p-/.test(x)), W + ' px Drop pacts gives 70% of the Pips back');
    await pbuy('p-glass'); await pbuy('p-chain');
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    st = await VS();
    check(st.pact && st.pact.hit === 1 && st.pact.chain === 2 && st.maxHp === 24 - 12, W + ' px a new run gets the pacts: ' + JSON.stringify([st.pact, st.maxHp]));
    // Retry fight: lose the first fight, the run-over screen offers Retry fight; it goes back to the fight's start.
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    const f0 = await VS();
    await vset(`s.hp = 1; s.gold = 120; s.fight.step = 0; s.fight.foe = 'rat'; s.fight.pBlock = 0; s.fight.dice.forEach((x) => { x.on = 99; });`);   // v1.38.0: 120 gold, Small Change's 3rd run
    await tapc('#end'); await p.waitForSelector('#over.on', { timeout: 5000 }).catch(() => {});
    // v1.38.0: the run ended with 100+ gold: Small Change's challenge is done, a toast says so.
    await p.waitForFunction(() => /Small Change: challenge done/.test(document.getElementById('toast').textContent), null, { timeout: 3000 }).catch(() => {});
    check(/^Small Change: challenge done\. Pact open in the hero tree\.$/.test(await p.textContent('#toast')), W + ' px v1.38.0 unlock toast: ' + await p.textContent('#toast'));
    check((await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')))).ach['p-small'] === 3, W + ' px v1.38.0 Small Change 3/3 saved');
    if (SH138) await p.screenshot({ path: path.join(SH138, 'unlock-toast-' + W + '.png') });
    check(await p.isVisible('#ov-retry') && /No limit/.test(await p.textContent('#ov-rnote')), W + ' px a lost fight: Retry fight on the result screen');
    const pipsLost = (await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')))).pips;
    await shot('v133-retry', '#over');
    await tapc('#ov-retry'); await p.waitForSelector('#fight.on', { timeout: 5000 }).catch(() => {});
    st = await VS();
    check(st.phase === 'fight' && st.restarts === 1 && st.fight.foe === f0.fight.foe && JSON.stringify(st.fight.dice) === JSON.stringify(f0.fight.dice) && st.hp === f0.hp, W + ' px Retry fight: back to the fight start, same dice, a restart: ' + JSON.stringify([st.phase, st.restarts, st.hp, f0.hp]));
    check((await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')))).pips <= pipsLost, W + ' px the loss Pips go back');
    check((await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')))).ach['p-small'] === 3, W + ' px v1.38.0 Retry fight: a done challenge stays done');
    // Resign run (issue #1): Pause, Resign run, No keeps it; Yes ends it as a loss.
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    await tapc('#pz-resign');
    check(await p.isVisible('#pz-rask') && /Give up this run\?/.test(await p.textContent('#pz-rq')), W + ' px Resign run asks first');
    await shot('v133-resign-ask', '#pause-ov');
    await tapc('#pz-rno');
    check(!(await p.isVisible('#pz-rask')) && (await VS()).phase === 'fight', W + ' px No keeps the run');
    await tapc('#pz-resign'); await tapc('#pz-ryes');
    await p.waitForSelector('#over.on', { timeout: 5000 }).catch(() => {});
    st = await VS();
    check(st.phase === 'over' && st.over.won === false && st.over.cause === 'resigned' && /You gave up/.test(await p.textContent('#ov-banner')) && !(await p.isVisible('#ov-retry')), W + ' px Yes: the run ends as a loss (resigned)');
    // v1.38.0: buy after unlock. Small Change (done by the lost run's 120 gold) can be bought now, for Pips.
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on'); await tapc('#tr-tabs [data-tab="pact"]');
    await tapc('#tr-respec');
    const pb = (await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')))).pips;
    await tapc('.tnode[data-node="p-small"]'); await p.waitForSelector('#tsheet:not([hidden])');
    check(/Challenge done/.test(await p.textContent('#tsh-rows')) && await p.isEnabled('#tsh-buy'), W + ' px v1.38.0 Small Change is open after its challenge');
    await tapc('#tsh-buy'); await p.waitForSelector('#tsheet', { state: 'hidden' });
    mt = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mt.own.includes('p-small') && mt.pips === pb - 30, W + ' px v1.38.0 bought Small Change after unlock: ' + JSON.stringify([mt.own, pb, mt.pips]));
    await tapc('.tnode[data-node="p-bond"]'); await p.waitForSelector('#tsheet:not([hidden])');
    check(!(await p.isEnabled('#tsh-buy')) && /5\/8/.test(await p.textContent('#tsh-rows')), W + ' px v1.38.0 Twin Bond still locked at 5/8');
    await tapc('#tsh-close');
    await cx.close();
    // All to Well (the Mage): every unused die into the well at once.
    cx = await browser.newContext(opts); p = await cx.newPage(); hook();
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tipM.v1', '1'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0, wonM: 5 })); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RMO-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    await vset(`s.fight.traits = []; s.fight.mute = 0; s.fight.frozen = -1; s.fight.mana = 0; s.fight.uses = {}; s.fight.dice = [1, 2, 3, 4, 2].map((v) => ({ v, on: -1 }));`);
    check(await p.isVisible('#allwell'), W + ' px All to Well shows for the Mage');
    await shot('v133-allwell', '#trayrow');
    await tapc('#allwell');
    st = await VS();
    check(st.fight.mana === 12 && st.fight.dice.every((x) => x.on >= 0) && /All to Well: 5 dice, mana \+12/.test(await p.textContent('#msg')), W + ' px All to Well: 5 dice in, mana 12: ' + st.fight.mana);
    check(!(await p.isVisible('#allwell')) && await sw() <= W, W + ' px then the button hides; the fight fits');
    await cx.close();
  }

  });
  sec('mapart', async (SEC_W) => { const mapLS = await mapSnap();
  // ---- map art on floors 2 and 3 (and floor 1 again), 390 px ----
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    cx.on('request', (r) => requested.add(r.url()));
    await p.goto(GAME);
    await p.evaluate((ls) => { const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); }, mapLS);
    await p.reload();
    for (const f of [1, 2, 3]) {
      // Change the live run in place (the page saves it on the way out), then reload.
      await p.evaluate((fl) => {
        const s = window.__dice.get();
        s.phase = 'map'; s.fight = null; s.floor = fl; s.at = -1;
        s.path = Array.from({ length: fl }, (_, i) => (i < fl - 1 ? [0] : []));
        s.cleared = Array.from({ length: fl }, (_, i) => (i < fl - 1 ? [0] : []));
        localStorage.setItem('og.dice.v2', JSON.stringify(s));
      }, f);
      await p.reload();
      if (await p.isVisible('#resume')) await p.click('#resume');
      await p.waitForSelector('#map.on');
      await checkMapArt(p, check, f, ['1', '2', '3b'][f - 1]);
      if (process.env.MAP_SHOTS) {
        fs.mkdirSync(process.env.MAP_SHOTS, { recursive: true });
        await p.evaluate(() => window.scrollTo(0, 0));
        await sleep(300);
        await p.screenshot({ path: path.join(process.env.MAP_SHOTS, 'map-floor' + f + '-390.png') });
      }
    }
    // A real tap on a room through the art picks it and redraws the map: the same art comes back
    // (drawn once a floor). Floor 3, standing on the start room, two ways up (a key: a chest room is open too).
    // v1.40.0: the map is the floor's own (2 or 3 rooms in row 1). The boss door is met (every battle on the floor
    // counted won), so no way is shut and every row 1 room is open.
    await p.evaluate(() => {
      const s = window.__dice.get(), m = Dice.mapOf(s);
      s.keys = Math.max(s.keys || 0, 1); s.at = 0; s.path[2] = [0];
      s.cleared[2] = m.types.map((t, n) => (t === 'fight' || t === 'elite' ? n : -1)).filter((n) => n >= 0);
      localStorage.setItem('og.dice.v2', JSON.stringify(s));
    });
    await p.reload();
    if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#map.on');
    await p.evaluate(() => { document.querySelector('#fmap > g.bg').__kept = 1; });
    const pick = await p.getAttribute('#fmap .node.can:not(.sel) >> nth=0', 'data-n');
    await p.click('#fmap .node[data-n="' + pick + '"]');
    check(await p.evaluate((n) => { const g = document.querySelector('#fmap > g.bg'); return !!g && g.__kept === 1 && g === document.getElementById('fmap').firstElementChild && document.querySelector('#fmap .node[data-n="' + n + '"]').getAttribute('aria-pressed') === 'true'; }, pick), 'map art: a tap on room ' + pick + ' picks it; the art is kept across the redraw');
    await cx.close();
  }

  });
  sec('forks', async () => { const mapLS = await mapSnap();
  // ---- v1.173.0 map 4 (richer forks): a new run is on map 4; at a fork both rooms are open and differ; pick one by
  // keyboard (Enter picks, Enter again walks in) and by tap + Go, at 390x844, 320x568 and 844x390; reduced motion. ----
  for (const [W, H, rm] of [[390, 844, 'no-preference'], [320, 568, 'reduce'], [844, 390, 'no-preference']]) {
    const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: rm });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    cx.on('request', (r) => requested.add(r.url()));
    await p.goto(GAME);
    await p.evaluate((ls) => { const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); }, mapLS);
    await p.reload();
    if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#map.on');
    const tag = W + 'x' + H + (rm === 'reduce' ? ' reduced motion' : '');
    check(await p.evaluate(() => window.__dice.get().mapV === Dice.MAP_V && Dice.MAP_V === 4), tag + ' forks: a new run is on map 4');
    // The start fight won, a key in hand: every room the start leads to is open.
    await p.evaluate(() => {
      const s = window.__dice.get(), n = Dice.newRun('RSN-00042');   // a fixed code: its start leads to rooms of 2 kinds
      Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, JSON.parse(JSON.stringify(n)));
      s.phase = 'map'; s.fight = null; s.at = 0; s.path[0] = [0]; s.cleared[0] = [0]; s.keys = Math.max(1, s.keys || 0);
      localStorage.setItem('og.dice.v2', JSON.stringify(s));
    });
    await p.reload();
    if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#map.on');
    const f = await p.evaluate(() => {
      const s = window.__dice.get(), m = Dice.mapOf(s), can = [...document.querySelectorAll('#fmap .node.can')].map((g) => +g.dataset.n);
      return { can, next: Dice.next(m, 0), kinds: new Set(can.map((n) => m.types[n])).size, sw: document.documentElement.scrollWidth,
        box: document.getElementById('fmap').getBoundingClientRect().right };
    });
    check(f.can.length >= 2 && f.can.join() === f.next.join() && f.kinds >= 2, tag + ' forks: ' + f.can.length + ' rooms open at the fork, ' + f.kinds + ' kinds ' + JSON.stringify(f));
    check(f.sw <= W && f.box <= W + 0.5, tag + ' forks: the map fits, no sideways scroll');
    if (rm === 'reduce') check(await p.evaluate(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#map'))), tag + ' forks: nothing on the map moves at the fork');
    // Keyboard: focus a room, Enter picks it (aria-pressed), Enter again walks in.
    const kn = f.can[f.can.length - 1];
    await p.focus('#fmap .node[data-n="' + kn + '"]');
    await p.keyboard.press('Enter');
    check(await p.evaluate((n) => document.querySelector('#fmap .node[data-n="' + n + '"]').getAttribute('aria-pressed') === 'true' && document.activeElement.dataset.n === String(n), kn), tag + ' forks: Enter picks room ' + kn + ' and keeps focus');
    check(!(await p.isDisabled('#go')) && (await p.textContent('#go')).trim() !== 'Pick a room', tag + ' forks: Go is ready for the picked room');
    const keep = await p.evaluate(() => localStorage.getItem('og.dice.v2'));
    await p.keyboard.press('Enter');
    await p.waitForFunction((n) => window.__dice.get().at === n, kn);
    check(await p.evaluate((n) => { const s = window.__dice.get(); return s.path[0].join() === '0,' + n; }, kn), tag + ' forks: Enter again walks into room ' + kn);
    // Tap + Go on the other room, from the same fork.
    await p.evaluate((ls) => { const s = window.__dice.get(), o = JSON.parse(ls); Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, o); localStorage.setItem('og.dice.v2', ls); }, keep);   // the live run (the page saves it on the way out)
    await p.reload();
    if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#map.on');
    const tn = f.can[0];
    await p.click('#fmap .node[data-n="' + tn + '"]');
    await p.click('#go');
    await p.waitForFunction((n) => window.__dice.get().at === n, tn);
    check(true, tag + ' forks: tap room ' + tn + ' then Go walks in');
    await cx.close();
  }
  });
  sec('issue2', async (SEC_W) => {
  // ---- v1.34.0 (issue #2): home never scrolls sideways; no zoom on game boards; Pip Climb gear grid, Short text,
  // the artifact sheet, the replace step as fight cards ----
  for (const W of [390, 320]) {
    const cx = await browser.newContext({ viewport: { width: W, height: 700 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.goto(BASE + '#categories');   // the new home: a fresh phone's My games is empty; every card is in Categories
    await p.waitForSelector('.card');
    const hs = await p.evaluate(() => { window.scrollTo(200, 0); return { sw: document.documentElement.scrollWidth, x: window.scrollX, ox: getComputedStyle(document.documentElement).overflowX }; });
    check(hs.sw <= W && hs.x === 0 && /clip|hidden/.test(hs.ox), W + ' px #2 home: no sideways scroll ' + JSON.stringify(hs));
    await cx.close();
  }
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    const BOARDS = { '2048': '#board', calcudoku: '#board', codewords: '#pan', dice: '#fight', fivemoves: '#board', futoshiki: '#board', hidden: '#sheet-wrap', hive: '#comb', kingdoms: '#stage',
      letters: '#keys', nonogram: '#board', seabattle: '#stage', skyscrapers: '#board', snake: '#wrap', stacktac: '#board', sudoku: '#board', tile: '#map', word: '#board', wordhunt: '#grid', xiangqi: '#board',
      // the games added since (their boards, all no-zoom)
      animalchess: '#board', bugpath: '#wrap', gomoku: '#board', reversi: '#board', carpark: '#board', chess: '#board', dotlanes: '#board', fence: '#board', golf: '#board', klondike: '#board', gin: '#table', mancala: '#board', pipfarm: '#field', rollbrick: '#wrap', spotdiff: '#wrap', spider: '#board', suitsort: '#board', eights: '#table', pipflip: '#rows', pipswap: '#board', tackwheel: '#wrap', target: '#tiles', tiptoe: '#board', barmodels: '#board', anglehunt: '#card-wrap', shapearea: '#fig', fractions: '#board', pipdefenders: '#v-game', pipparade: '#v-game', pipswirl: '#main', pipburrow: '#vb', piprails: '#mapbox',
      pipatlas: '#mapbox', pipnaps: '#board', pipsuds: '#cv', pipdelve: '#board', piphatchery: '#track', pippicnic: '#wrap', pipstarcrew: '#rp', pipribbon: '#rp', pipknights24: '#rp', piprows: '#sheet-wrap', porch: '#table', pipbricks: '#wrap', piptints: '#stage' };
    const games = fs.readdirSync(path.join(ROOT, 'games')).filter((g) => fs.existsSync(path.join(ROOT, 'games', g, 'index.html')));
    check(games.every((g) => BOARDS[g]), '#2 boards: every game has a board on the list: ' + games.filter((g) => !BOARDS[g]));
    const bad = [];
    for (const g of games) {
      await p.goto(BASE + 'games/' + g + '/');
      const r = await p.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return 'missing';
        const ta = getComputedStyle(el).touchAction;
        const pinch = (t) => { const a = new Touch({ identifier: 1, target: t, clientX: 10, clientY: 10 }), b = new Touch({ identifier: 2, target: t, clientX: 60, clientY: 60 }); const e = new TouchEvent('touchmove', { touches: [a, b], cancelable: true, bubbles: true }); t.dispatchEvent(e); return e.defaultPrevented; };
        const h = document.querySelector('header.bar h1') || document.body;
        return el.classList.contains('no-zoom') && ta !== 'auto' && pinch(el) && !pinch(h) ? '' : 'class ' + el.classList.contains('no-zoom') + ', touch-action ' + ta;
      }, BOARDS[g]);
      if (r) bad.push(g + ': ' + r);
    }
    check(bad.length === 0, '#2 boards: every game board has .no-zoom (touch-action set, a pinch on it is stopped, not on the header)' + (bad.length ? ': ' + bad.join('; ') : ''));
    await cx.close();
  }
  {
    const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const VS = () => p.evaluate(() => window.__dice.get());
    const setRun = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); };
    const SHOTS2 = process.env.ISSUE2_SHOTS || '';
    const shot2 = async (n) => { if (!SHOTS2) return; fs.mkdirSync(SHOTS2, { recursive: true }); await sleep(350); await p.screenshot({ path: path.join(SHOTS2, n + '.png'), fullPage: true }); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    await p.reload();
    if (await p.isVisible('#pz-cover')) await p.click('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button');
    await p.waitForSelector('#map.on');
    await setRun(`s.gear.push({ id: 'spear', up: false }, { id: 'herbs', up: false }); s.order = [0, 5, 1, 2, 3, 4]; s.arts = ['rabbit', 'spyglass', 'boots'];`);   // v1.39.0: no Heavy Hilt
    // Gear order: the same 2-a-row grid and order as the fight.
    await p.click('#map-gear'); await p.waitForSelector('#gearsheet.on');
    const grid = (sel, attr) => p.$$eval(sel, (els, a) => els.map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute(a), Math.round(r.left), Math.round(r.top)]; }), attr);
    const go = await grid('#gorder .gitem', 'data-id');
    await shot2('gear-order-390');
    await p.click('#gs-done'); await p.waitForSelector('#map.on');
    await setRun(`Dice.startFight(s, 'rat', 0, false, false); s.fight.hp = s.fight.max = 40;`);
    const fg = await grid('#gear .eq', 'data-c'), ids = await p.evaluate(() => { const s = window.__dice.get(); return Dice.gearOrder(s).map((c) => s.gear[c].id); });
    const shape = (g) => g.map((x, i) => (new Set(g.map((y) => y[1])).size === 2) && (i % 2 ? x[1] > g[i - 1][1] && x[2] === g[i - 1][2] : i < 2 || x[2] > g[i - 2][2]));
    check(go.map((x) => x[0]).join() === ids.join() && shape(go).every(Boolean) && shape(fg).every(Boolean) && go.length === 6 && fg.length === 6,
      '#2 gear order: 2 a row (3 rows of 2) in the fight\u2019s order: ' + go.map((x) => x[0]).join() + ' / fight ' + ids.join());
    // Long-press a fight card: its full text in the message line; it places nothing.
    const herb = '#gear .eq[data-c="5"]';
    await p.click('#tray .die[data-d="0"]');
    const hb = await p.locator(herb).boundingBox();
    await p.mouse.move(hb.x + hb.width / 2, hb.y + 12); await p.mouse.down(); await sleep(650); await p.mouse.up();
    const lp = await VS();
    check(/^Herbs: Heal half of X, round up\. A 2nd die: heal 1/.test(await p.textContent('#msg')) && lp.fight.dice.every((d) => d.on < 0), '#2 long-press a card: full text, no die placed: ' + await p.textContent('#msg'));
    const fullP = await p.textContent(herb + ' p');
    // Short text: on the pause screen, kept in storage, shortens the cards.
    await p.click('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    check(await p.locator('#pz-alist li').count() === 3 && /Rabbit Foot/.test(await p.textContent('#pz-alist')) && /1 higher/.test(await p.textContent('#pz-alist')), '#2 pause: the artifact list with each text');
    check(await p.getAttribute('#pz-short', 'aria-pressed') === 'false', '#2 pause: Short text off at first');
    await p.click('#pz-short');
    await shot2('pause-short-390');
    check(await p.evaluate(() => localStorage.getItem('og.dice.short.v1')) === '1' && await p.getAttribute('#pz-short', 'aria-pressed') === 'true', '#2 Short text: on, saved');
    await p.reload();
    check(await p.getAttribute('#pz-short', 'aria-pressed') === 'true', '#2 Short text: still on after a reload');
    await p.click('#resume');
    const shortP = await p.textContent(herb + ' p'), oneLine = await p.$eval(herb + ' p', (e) => getComputedStyle(e).webkitLineClamp);   // v1.268.3: 2 lines at most, wrapped at a word (was one cut line)
    check(/A 2nd die/.test(fullP) && shortP === 'Heal half of X, round up' && oneLine === '2', '#2 Short text: the card shows the short words, 2 lines at most: \u2018' + shortP + '\u2019 (was \u2018' + fullP + '\u2019)');
    await shot2('fight-short-390');
    // The artifact sheet: tap the bag in the fight (v1.75.0).
    await p.click('#me-bag');
    await p.waitForSelector('#asheet:not([hidden])');
    check(await p.locator('#ash-list li').count() === 3 && /move after next/.test(await p.textContent('#ash-list')), '#2 artifacts: tap the bag, a sheet lists each artifact with its text');

    await shot2('artifacts-390');
    await p.keyboard.press('Escape'); await p.waitForSelector('#asheet', { state: 'hidden' });
    // The replace step: your gear as fight cards (2 a row, same order) with their effect; Short text applies.
    await setRun(`s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'fight', turns: 2, points: 120, gold: 10, key: false, hp: 2 }; s.offer = [{ t: 'gear', id: 'hammer' }, { t: 'heart' }];`);
    await p.click('#picks .pick >> nth=0');
    const dg = await grid('#drop-list .eq.gcard', 'data-drop'), dt = await p.$$eval('#drop-list .eq.gcard p', (x) => x.map((e) => e.textContent));
    check(dg.length === 6 && shape(dg).every(Boolean) && dt.every((t) => t.length > 2) && dt[1] === 'Heal half of X, round up' && await p.locator('#drop-list .eq.gcard.locked[disabled]').count() === 1,
      '#2 replace step: 6 fight cards, 2 a row, each with its effect (short): ' + dt.join(' | '));
    await p.click('#drop-list .eq.gcard[data-drop="5"]');
    check(/A 2nd die/.test(await p.textContent('#drop-list .eq.gcard[data-drop="5"] p')) && /Take Hammer/.test(await p.textContent('#take')), '#2 replace step: the card you tap shows its full text; Take is on');
    await shot2('replace-390');
    await p.evaluate(() => localStorage.removeItem('og.dice.short.v1'));
    await cx.close();
  }

  });
  sec('herbs', async (SEC_W) => {
  // ---- v1.35.0 at 390 and 320 (issue #3): the Herbs potion chip in a fight and on the map, an elite's heal, How to play ----
  const SH135 = process.env.SHOTS135 || '';
  if (SH135) fs.mkdirSync(SH135, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH135) return; await p.waitForTimeout(450); const f = path.join(SH135, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    // The map: a small leaf chip with the uses left (2), a button.
    const mb = await p.$eval('#map-bag .herb', (e) => ({ tag: e.tagName, t: e.textContent, a: e.getAttribute('aria-label'), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }));
    check(mb.tag === 'BUTTON' && mb.t === '2' && /^Herbs: 2 of 2 left this floor\. A use heals 5\./.test(mb.a) && mb.h >= 44 && mb.w >= 44, W + ' px map: the Herbs chip shows 2: ' + JSON.stringify(mb));
    await tapc('#map-bag .herb');
    check((await VS()).herbs === 2 && /full health/.test(await p.textContent('#toast')), W + ' px map: at full health the potion is kept');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // In a fight: the chip sits on your health row.
    await vset(`s.hp = 10; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40; s.fight.add = 0;`);
    const fb = await p.$eval('#me-herb', (e) => { const r = e.getBoundingClientRect(), row = document.getElementById('me-row').getBoundingClientRect(), bar = document.getElementById('me-hpbox').getBoundingClientRect(); return { t: e.textContent, vis: !e.hidden && r.width > 0, w: r.width, h: r.height, inRow: !!e.closest('#me-kbelt'), bar: bar.width }; });
    check(fb.vis && fb.t === '2' && fb.w >= 44 && fb.h >= 44 && fb.inRow && fb.bar >= 80, W + ' px fight: the Herbs chip in the belt (v1.75.0), the bar keeps room: ' + JSON.stringify(fb));
    check(await sw() <= W, W + ' px fight: the row with the chip fits');
    const dice0 = JSON.stringify((await VS()).fight.dice);
    await tapc('#me-herb'); await p.waitForTimeout(200);
    let st = await VS();
    check(st.hp === 15 && st.herbs === 1 && JSON.stringify(st.fight.dice) === dice0 && /Herbs: healed 5\. 1 left this floor\./.test(await p.textContent('#msg')), W + ' px fight: tap heals 5, no die used, 1 left');
    check((await p.textContent('#me-herb')) === '1' && (await p.textContent('#me-hp')).startsWith('15'), W + ' px fight: chip and health update');
    await shot('v135-herbs-fight', '#me-row');
    await tapc('#me-herb'); await p.waitForTimeout(200);
    st = await VS();
    check(st.hp === 20 && st.herbs === 0 && await p.$eval('#me-herb', (e) => e.classList.contains('off')), W + ' px fight: the 2nd use, then the chip greys out');
    await tapc('#me-herb');
    check(/No Herbs left until the next floor\./.test(await p.textContent('#msg')) && (await VS()).hp === 20, W + ' px fight: empty says when they come back');
    await shot('v135-fight', null);
    // Reload mid-fight: the uses are saved.
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300);
    check((await p.textContent('#me-herb')) === '0', W + ' px reload: 0 uses kept');
    // An elite won heals 10: the reward banner says so.
    await vset(`s.hp = 5; s.fight.elite = true; s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; s.fight.traits = []; s.fight.dice = [{ v: 6, on: -1 }]; s.fight.uses = {};`);
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on'); await p.waitForTimeout(300);
    st = await VS();
    check(st.hp === 5 + 10 && /heal 10/.test(await p.textContent('#pk-banner')), W + ' px an elite won heals 10, shown in the banner: ' + st.hp);
    check(/0\/2/.test(await p.textContent('#pk-bag')), W + ' px the pick screen shows the chip (0/2), not a button');
    await shot('v135-elite-heal', '#pk-banner');
    // The map again: a hurt run uses the potion from the map chip.
    await vset(`s.phase = 'map'; s.offer = null; s.won = null; s.hp = 6; s.herbs = 2;`);
    await p.waitForSelector('#map.on');
    await tapc('#map-bag .herb'); await p.waitForTimeout(150);
    st = await VS();
    check(st.hp === 11 && st.herbs === 1 && /Herbs: healed 5/.test(await p.textContent('#toast')) && (await p.textContent('#map-bag .herb')) === '1', W + ' px map: tap heals 5');
    check(await sw() <= W, W + ' px map with the chip fits');
    await shot('v135-herbs-map', '#map-bag');
    // How to play: the healing paragraph.
    check(/Herbs\b[\s\S]*2 uses a floor/.test(await p.$eval('#howto-heal', (e) => e.textContent)) && !(await p.$('#howto th[data-card="herbs"]')), W + ' px How to play: a Healing paragraph, no Herbs card row');
    // v1.35.0 fixes #6: Short text on vs off changes what you see (fight cards, split cards, rewards, the replace grid, artifacts, the tree sheet).
    if (W === 390) {
      // [shown characters, lines]: the lines are the rows the text's own boxes take (a range over the text, distinct tops).
      const lines = (sel) => p.$$eval(sel, (els) => els.filter((e) => e.offsetParent).map((e) => { const r = document.createRange(); r.selectNodeContents(e); const tops = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); return [e.textContent.length, tops.size]; }));
      const sum = (a) => a.reduce((x, y) => [x[0] + y[0], Math.max(x[1], y[1])], [0, 0]);
      const setShort = async (on) => { await p.evaluate((o) => localStorage.setItem('og.dice.short.v1', o ? '1' : '0'), on); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
      await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); s.gear = s.gear.slice(0, 4).concat([{ id: 'fieldkit', up: false }, { id: 'hammer', up: false }]); s.order = null; s.arts = ['rabbit', 'spyglass', 'iron']; s.fight.hp = s.fight.max = 40;`);
      await setShort(false);
      const offG = sum(await lines('#gear .eq p, #gear .mq.split li > span')), offSplit = await p.locator('#gear .mq.split li').count();
      // The toggle on the pause screen works at once: the artifact list there gets shorter.
      await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
      const offA = sum(await lines('#pz-alist li span'));
      await tapc('#pz-short'); await p.waitForTimeout(150);
      const onA = sum(await lines('#pz-alist li span'));
      // v1.69.0: the short words, wrapped, never cut to one line (a list or sheet is where you read a thing in full).
      const aCut = await p.$$eval('#pz-alist li span', (a) => a.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
      check(onA[0] < offA[0] && aCut === 0 && offA[1] >= 2, W + ' px #6 pause: Short text shortens the artifact list at once (v1.69.0: wrapped, not cut): ' + JSON.stringify([offA, onA]));
      await shot('v135-short-pause', '#pz-arts');
      await tapc('#resume'); await p.waitForTimeout(250);
      const onG = sum(await lines('#gear .eq p, #gear .mq.split li > span')), onSplit = await p.locator('#gear .mq.split li').count();
      check(onG[0] < offG[0] && onG[1] === 1 && onSplit === offSplit / 2, W + ' px #6 fight: cards one line, split cards one line: ' + JSON.stringify({ off: offG, on: onG, split: [offSplit, onSplit] }));
      await shot('v135-short-fight-on', '#gear');
      await setShort(false); await shot('v135-short-fight-off', '#gear');
      // Rewards and the replace grid.
      await vset(`s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'fight', turns: 2, points: 120, gold: 8, key: false, hp: 2 }; s.offer = [{ t: 'gear', id: 'spear' }, { t: 'heart' }, { t: 'train', n: 3 }];`);
      const rw = async () => { await tapc('#picks .pick >> nth=0'); await p.waitForTimeout(200); return [sum(await lines('#picks .pick:not([aria-pressed="true"]) > span > span')), sum(await lines('#drop-list .eq.gcard:not([aria-pressed="true"]) p'))]; };
      const offR = await rw();
      await setShort(true);
      const onR = await rw();
      check(onR[0][0] < offR[0][0] && onR[0][1] <= 2 && onR[1][1] <= 3 && onR[1][0] < offR[1][0], W + ' px #6 rewards and the replace grid: shorter, each wraps in full (v1.268.3, was one cut line): ' + JSON.stringify({ off: offR, on: onR }));
      // The tree sheet: the box text is one line.
      await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      const tree = async () => { await tapc('#treebtn'); await p.waitForSelector('#tree.on'); await tapc('.tnode[data-node="haggle"]'); await p.waitForSelector('#tsheet:not([hidden])'); const r = sum(await lines('#tsh-text')); await tapc('#tsh-close'); return r; };
      const onT = await tree();
      await p.evaluate(() => localStorage.setItem('og.dice.short.v1', '0')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      const offT = await tree();
      check(onT[0] < offT[0] && onT[1] === 1, W + ' px #6 tree sheet: shorter, one line: ' + JSON.stringify({ off: offT, on: onT }));
      await p.evaluate(() => localStorage.removeItem('og.dice.short.v1'));
    }
    await cx.close();
  }

  });
  sec('quests', async (SEC_W) => {
  // ---- v1.39.0 at 390 and 320: quest lines (Torch, Ember Fan), the Pause quest list, a quest done toast, Lit, Take 5 gold,
  // the run-end gold Pips line, Short text fight cards as rows (badge in the slot, two-dice slots stacked) ----
  const SH139 = process.env.SHOTS139 || '';
  if (SH139) fs.mkdirSync(SH139, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH139) return; await p.waitForTimeout(450); const f = path.join(SH139, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    await vset(`s.quests = { kindle: 3 }; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40;`);
    // The Torch card: its quest line.
    const tq = await p.$eval('#gear .eq[data-c="3"]', (e) => ({ q: (e.querySelector('.qline') || {}).textContent, a: e.getAttribute('aria-label'), h: Math.round(e.getBoundingClientRect().height) }));
    check(tq.q === 'Quest 3/9' && /Quest 3\/9: lights your weapon/.test(tq.a), W + ' px v1.39.0 the Torch card shows Quest 3/9 (v1.65.0: 9 wins) (the goal for a screen reader): ' + JSON.stringify(tq));
    check(await sw() <= W, W + ' px v1.39.0 the fight with a quest line fits');
    await shot('v139-quest-card', '#gear');
    // Pause: the quest list.
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    const pq = await p.$eval('#pz-quests', (e) => ({ vis: !e.hidden, t: e.textContent }));
    check(pq.vis && /Kindle Steel/.test(pq.t) && /Quest 3\/9/.test(pq.t) && /Earn 9 XP holding the Torch/.test(pq.t) && /breaks 2 of the foe\u2019s guard/.test(pq.t), W + ' px v1.39.0 Pause lists the quest and its goal: ' + pq.t);
    await shot('v139-pause-quests', '#pz-quests');
    await tapc('#resume'); await p.waitForTimeout(200);
    // The last (12th) win: a toast, the Torch is gone, the weapon is Lit.
    await vset(`s.quests = { kindle: 8 }; s.fight.hp = 1; s.fight.block = 0; s.fight.dice = [{ v: 6, on: -1 }];`);
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]');
    await p.waitForSelector('#pick.on');
    check(/Quest done: the Torch lights your Sword-/.test(await p.textContent('#toast')) && /Quest done/.test(await p.textContent('#pk-banner')), W + ' px v1.39.0 quest done: a toast and a banner chip');
    let st = await VS();
    check(st.quests.kindle === 'done' && !st.gear.some((g) => g.id === 'torch') && st.wmod.join() === 'lit', W + ' px v1.39.0 the Torch is used up, the weapon Lit');
    // Take 5 gold instead.
    check((await p.textContent('#pass')) === 'Take 5 gold instead', W + ' px v1.39.0 the skip button: Take 5 gold instead');
    const g0 = st.gold; await tapc('#pass'); await p.waitForSelector('#map.on');
    check((await VS()).gold === g0 + 5, W + ' px v1.39.0 skipping a reward gives 5 gold');
    await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false);`); await p.waitForSelector('#fight.on');
    const lit = await p.$eval('#gear .eq[data-c="0"] .qline.wmod', (e) => e.textContent).catch(() => '');
    check(lit === 'Lit', W + ' px v1.39.0 the weapon card shows Lit');
    await shot('v139-lit', '#gear');
    // A failed quest: greyed 'Quest failed' on the card.
    await vset(`s.gear.push({ id: 'torch', up: false }); s.order = null; s.quests = { kindle: 'failed' };`);
    const fq = await p.$eval('#gear .eq .qline.failed', (e) => ({ t: e.textContent, c: getComputedStyle(e).textDecorationLine })).catch(() => null);
    check(fq && fq.t === 'Quest failed' && /line-through/.test(fq.c), W + ' px v1.39.0 a failed quest: greyed Quest failed');
    // Short text: rows. Off first (unchanged: the need box top right, the slot under the name).
    await vset(`s.gear = s.gear.filter((g) => g.id !== 'torch').concat([{ id: 'blow2', up: false }]); s.order = null; s.quests = {}; s.wmod = [];`);
    const look = () => p.$$eval('#gear .eq', (x) => x.map((e) => {
      const sl = e.querySelector('.slot'), nd = e.querySelector('.need'), nm = e.querySelector('.eq-h b'), r = (q) => q ? q.getBoundingClientRect() : null;
      const a = r(sl), b = r(nd), n = r(nm);
      return { id: e.dataset.c, row: e.classList.contains('srow'), stack: !!e.querySelector('.s-left.stack'), h: Math.round(e.getBoundingClientRect().height),
        inSlot: !!(a && b && b.left >= a.left - 2 && b.right <= a.right + 2 && b.top >= a.top - 2 && b.bottom <= a.bottom + 2),
        slotLeft: !!(a && n && a.right <= n.left + 2), needRight: !!(b && n && b.left > n.right - 2) };
    }));
    const off = await look(), f2 = await p.evaluate(() => document.getElementById('dd').classList.contains('fit2'));
    // v1.168.2 a fight too tall for the screen (fit2): the same card as a row, the slot left of the name, the need box on the slot's edge
    check(off.every((c) => !c.row && !c.inSlot) && (f2 ? off.every((c) => c.slotLeft) : off.filter((c) => c.needRight).length >= 3), W + ' px v1.39.0 Short text off: cards as before (need box by the name' + (f2 ? '; fit2: slot left of the name' : '') + '): ' + JSON.stringify(off.map((c) => [c.row, c.needRight, c.slotLeft])));
    await shot('v139-short-off', '#gear');
    await p.evaluate(() => localStorage.setItem('og.dice.short.v1', '1')); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300);
    const on = await look();
    const one = on.filter((c) => !c.stack), two = on.filter((c) => c.stack);
    check(on.every((c) => c.row) && one.every((c) => c.inSlot && c.slotLeft), W + ' px v1.39.0 Short text on: each card a row, the need badge inside the slot, the slot left of the name: ' + JSON.stringify(on));
    check(two.length >= 1, W + ' px v1.39.0 Short text on: a two-dice card shows its slots stacked (' + two.length + ')');
    const tb = await p.$$eval('#gear .s-left.stack .slot.two span', (x) => x.slice(0, 2).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }));
    check(tb.length === 2 && tb[1][0] > tb[0][0] && tb[1][1] > tb[0][1] && tb[1][0] - tb[0][0] < 32, W + ' px v1.39.0 the two slots overlap on a slant: ' + JSON.stringify(tb));
    check(Math.max(...on.map((c) => c.h)) < Math.max(...off.map((c) => c.h)), W + ' px v1.39.0 Short text rows are shorter: ' + Math.max(...off.map((c) => c.h)) + ' -> ' + Math.max(...on.map((c) => c.h)));
    check(await sw() <= W, W + ' px v1.39.0 Short text rows fit');
    await shot('v139-short-on', '#gear');
    // A placed die shows in the slot (the badge hides).
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForTimeout(200);
    check(await p.locator('#gear .eq[data-c="0"] .s-left.has-die .slot.full .die').count() === 1 && !(await p.isVisible('#gear .eq[data-c="0"] .sbadge')), W + ' px v1.39.0 Short text: a placed die shows in the slot, the badge hides');
    await shot('v139-short-on-placed', '#gear');
    await p.evaluate(() => localStorage.removeItem('og.dice.short.v1'));
    // The Ember Fan (Fire Sword): quest line, greyed with no burn.
    await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RFN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    await vset(`s.fight.burn = 0;`);
    const fan = await p.$eval('#gear .eq[data-c="3"]', (e) => ({ nf: e.classList.contains('nofire'), t: e.textContent }));
    check(fan.nf && /Ember Fan/.test(fan.t) && /Needs burn/.test(fan.t) && /Quest 0\/8/.test(fan.t), W + ' px v1.39.0 the Ember Fan: greyed, Needs burn, Quest 0/8: ' + fan.t);
    await shot('v139-fan', '#gear');
    // Run end: the gold Pips line.
    await vset(`s.gold = 47;`);
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    await tapc('#pz-resign'); await tapc('#pz-ryes'); await p.waitForSelector('#over.on');
    check((await p.textContent('#ov-gpips')) === 'Gold won 47 \u2192 2 Pips', W + ' px v1.39.0 run end: Gold won 47 -> 2 Pips (v1.65.1)');
    await shot('v139-gold-pips', '#ov-pips');
    await cx.close();
  }

  });
  sec('cquests', async (SEC_W) => {
  // ---- v1.43.0 at 390 and 320: the class quests (Archer Trap: Knotted Arrow, Mage Ward: Kept Ward, Guardian Taunt:
  // Sore Pride): the item's quest line, Pause, the last win (toast, item used up, the weapon's chip), the reward in a
  // fight, a failed quest ----
  const SH143 = process.env.SHOTS143 || '';
  if (SH143) fs.mkdirSync(SH143, { recursive: true });
  const QS = [
    { code: 'RASN-48213', id: 'knotted', item: 'trap', name: 'Knotted Arrow', n: 18, goal: /Earn 18 XP holding the Trap/, done: /Quest done: the Trap is used up; Knotted Arrow/ },
    { code: 'RMO-48213', id: 'kept', item: 'ward', name: 'Kept Ward', n: 8, goal: /Earn 8 XP holding the Ward/, done: /Quest done: the Ward is used up; Kept Ward/ },
    { code: 'RGT-48213', id: 'pride', item: 'taunt', name: 'Sore Pride', n: 12, goal: /Earn 12 XP holding the Taunt/, done: /Quest done: the Taunt is used up; Sore Pride/ }];
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH143) return; await p.waitForTimeout(450); const f = path.join(SH143, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    for (const q of QS) {
      await p.evaluate(() => localStorage.removeItem('og.dice.v2'));
      await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', q.code); await p.click('#codeform button'); await p.waitForSelector('#map.on');
      await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
      await vset(`s.quests = { ${q.id}: 3 }; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40;`);
      // The item's card: its quest line.
      const ci = (await VS()).gear.findIndex((g) => g.id === q.item);
      const tq = await p.$eval('#gear .eq[data-c="' + ci + '"]', (e) => ({ q: (e.querySelector('.qline') || {}).textContent, a: e.getAttribute('aria-label') }));
      check(tq.q === 'Quest 3/' + q.n && new RegExp('Quest 3/' + q.n + ': ' + q.name).test(tq.a), W + ' px v1.43.0 ' + q.item + ' card shows Quest 3/' + q.n + ': ' + JSON.stringify(tq));
      check(await sw() <= W, W + ' px v1.43.0 ' + q.id + ': the fight with a quest line fits');
      await shot('v143-' + q.id + '-card', '#gear');
      // Pause: the quest, its count and goal.
      await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
      const pq = await p.$eval('#pz-quests', (e) => ({ vis: !e.hidden, t: e.textContent }));
      check(pq.vis && pq.t.includes(q.name) && pq.t.includes('Quest 3/' + q.n) && q.goal.test(pq.t), W + ' px v1.43.0 Pause lists ' + q.name + ': ' + pq.t);
      await shot('v143-' + q.id + '-pause', '#pz-quests');
      await tapc('#resume'); await p.waitForTimeout(200);
      if (q.id === 'knotted') {
        // v1.115.2: the win moment shows the count after this win at once (+1 XP: 'Quest 4/18' and 'Quest +1'),
        // and the next fight's card and Pause agree with it.
        await p.evaluate(() => localStorage.setItem('og.dice.speed.v1', 'normal'));
        await vset(`s.quests = { knotted: 3 }; s.fight.hp = 1; s.fight.burn = 1; s.fight.block = 0;`);
        const ti = (await VS()).gear.findIndex((g) => g.id === 'trap');
        await tapc('#end'); await p.waitForSelector('#fight .wstamp', { timeout: 2000 });
        const wq = await p.$eval('#gear .eq[data-c="' + ti + '"]', (e) => ({ q: e.querySelector('.qline').textContent, plus: (e.querySelector('.qplus') || {}).textContent, a: e.getAttribute('aria-label') }));
        check(wq.q === 'Quest 4/18Quest +1' && wq.plus === 'Quest +1' && /Quest 4\/18/.test(wq.a), W + ' px v1.115.2 the win moment: the Trap card shows Quest 4/18 and Quest +1: ' + JSON.stringify(wq));
        check(await sw() <= W, W + ' px v1.115.2 the Quest +1 tag fits');
        if (SH143) await p.screenshot({ path: path.join(SH143, 'v11152-winq-' + W + '.png') });
        await p.waitForSelector('#pick.on', { timeout: 4000 });
        await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40;`);
        await p.waitForSelector('#fight.on');
        const nq = await p.$eval('#gear .eq[data-c="' + ti + '"] .qline', (e) => e.textContent);
        await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
        const pz = await p.textContent('#pz-quests');
        check(nq === 'Quest 4/18' && pz.includes('Quest 4/18'), W + ' px v1.115.2 the next fight chip and Pause agree: ' + nq + ' | ' + pz);
        await tapc('#resume'); await p.waitForTimeout(200);
      }
      // The last win: a toast, the item is used up, the weapon gets the mod.
      await vset(`s.quests = { ${q.id}: ${q.n - 1} }; s.fight.hp = 1; s.fight.burn = 1; s.fight.block = 0;`);
      await tapc('#end'); await p.waitForSelector('#pick.on');
      check(q.done.test(await p.textContent('#toast')) && /Quest done/.test(await p.textContent('#pk-banner')), W + ' px v1.43.0 ' + q.id + ' done: a toast and a banner chip');
      await shot('v143-' + q.id + '-done');
      const st = await VS();
      check(st.quests[q.id] === 'done' && !st.gear.some((g) => g.id === q.item) && st.wmod.join() === q.id, W + ' px v1.43.0 ' + q.item + ' used up, mod ' + q.id);
      // Next fight: the chip on the weapon and the reward.
      await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40;`);
      await p.waitForSelector('#fight.on');
      const chip = await p.$eval('#gear .eq[data-c="0"] .qline.wmod', (e) => e.textContent).catch(() => '');
      check(chip === q.name, W + ' px v1.43.0 the weapon card shows ' + q.name + ': ' + chip);
      check(await sw() <= W, W + ' px v1.43.0 ' + q.id + ': the weapon chip fits');
      if (q.id === 'kept') check(/^Aura 4 /.test(await p.getAttribute('#me-block', 'aria-label')) && (await p.textContent('#me-block-n')) === '4', W + ' px v1.43.0 Kept Ward: the fight starts with Aura 4');
      if (q.id === 'pride') check(/^Grudge 3\//.test(await p.textContent('#me-fx .grudge')), W + ' px v1.43.0 Sore Pride: the fight starts with Grudge 3');
      if (q.id === 'knotted') {
        await vset(`s.fight.dice = [{ v: 3, on: -1 }, { v: 2, on: -1 }];`);
        await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForTimeout(250);
        const fx = await p.textContent('#foe-fx'), msg = await p.textContent('#msg');
        check(/Dazed 1/.test(fx) && /Knotted Arrow!/.test(msg), W + ' px v1.43.0 Knotted Arrow: the first shot leaves the foe Weak 1: ' + fx + ' | ' + msg);
        await p.click('#tray .die[data-d="1"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForTimeout(250);
        check(/Dazed 1/.test(await p.textContent('#foe-fx')), W + ' px v1.43.0 Knotted Arrow: the 2nd shot this turn adds none');
      }
      await shot('v143-' + q.id + '-reward', '#fight');
      // A failed quest: greyed 'Quest failed' on the item.
      await vset(`s.gear.push({ id: '${q.item}', up: false }); s.order = null; s.wmod = []; s.quests = { ${q.id}: 'failed' };`);
      const fq = await p.$eval('#gear .eq .qline.failed', (e) => ({ t: e.textContent, c: getComputedStyle(e).textDecorationLine })).catch(() => null);
      check(fq && fq.t === 'Quest failed' && /line-through/.test(fq.c), W + ' px v1.43.0 ' + q.id + ': a failed quest is greyed');
    }
    await cx.close();
  }

  });
  sec('paths', async (SEC_W) => {
  // ---- v1.56.0 at 390 and 320: the boss that makes the weapon + asks for a path (two cards side by side), the pick,
  // a reload on the pick, the reward after it, the path's name on the banner and the weapon card ----
  const SH144 = process.env.SHOTS156 || '';
  if (SH144) fs.mkdirSync(SH144, { recursive: true });
  const PS = [{ code: 'RSN-48213', a: 'Swing Again', b: 'Six Smash', br: ['Flurry', 'Heavy'], w: 'Sword', pp: ['A 2nd die a turn: deal it \u22121.', 'A 6 deals 2 more.'] },   // v1.132.0 (was: deal it too, 4 more)
    { code: 'RGT-48213', a: 'Wall Back', b: 'Root Thorns', br: ['Wall', 'Counter'], w: 'Tower Shield', pp: ['Takes 3\u20136.', 'Takes 3\u20136.'] }];   // v1.298.0: both ++ take a 3 (were 1 for each 3, Thorns +2)
  // v1.72.0: each path card also shows its ++ (a small line under the +): a few more weapons, beasts and hands.
  const PP = [{ id: 'short', pp: ['A 6 spills: hits of 1 and 2', 'twice a turn)'] }, { id: 'oak', pp: ['+1 as mana again', 'Chill +1 (3 times'] },   // v1.132.0
    { id: 'bear', pp: ['block 2 for each die', 'Corrode 4'] }, { id: 'hands', pp: ['never roll a 1 or 2', 'Twice a turn'] }, { id: 'acid', pp: ['Corrode up to 7', 'A 3 or 5'] }];
  // The ++ line of each path card: its label, its text, and whether any of the card's text is cut.
  const ppOf = (p) => p.$$eval('#picks .pick.path', (a) => a.map((b) => { const t = b.querySelector('.pp'), r = b.getBoundingClientRect(), sp = [...b.querySelectorAll(':scope > span > span')];
    return { lab: t ? t.querySelector('i').textContent : '', txt: t ? t.textContent : '', r: Math.round(r.right), cut: sp.some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1), below: t ? t.getBoundingClientRect().bottom <= r.bottom + 1 : false, al: b.getAttribute('aria-label') }; }));
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name) => { if (!SH144) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(SH144, name + '-' + W + '.png') }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    for (const q of PS) {
      await p.evaluate(() => localStorage.removeItem('og.dice.v2'));
      await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', q.code); await p.click('#codeform button'); await p.waitForSelector('#map.on');
      await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
      // The floor 2 boss with the weapon at base: the win makes it + and asks for a path.
      await vset(`delete s.gear[0].dn; s.gear[0].up = false; s.xp = 5; s.xpN = 0; s.floor = 2; s.cleared = [[], [], []]; s.path = [[], [], []]; s.at = Dice.mapOf(s).boss; s.path[1] = [s.at]; Dice.startFight(s, 'toad', 0, false, false); s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = 1; s.fight.burn = 1;`);
      await tapc('#end'); await p.waitForSelector('#pick.on');
      const pk = await p.evaluate(() => ({ h: document.getElementById('pk-h').textContent, cards: [...document.querySelectorAll('#picks .pick.path')].map((b) => ({ n: b.querySelector('b').textContent, k: b.querySelector('.kind').textContent, top: b.getBoundingClientRect().top, w: b.getBoundingClientRect().width, r: b.getBoundingClientRect().right })), pass: document.getElementById('pass').hidden, take: document.getElementById('take').textContent }));
      check(pk.h === 'Pick a path' && pk.cards.length === 2 && pk.cards[0].n === q.a && pk.cards[1].n === q.b, W + ' px v1.56.0 ' + q.w + ': a pick of two paths: ' + JSON.stringify(pk.cards.map((c) => c.n)));
      check(pk.cards[0].k === 'Path A \u00b7 ' + q.br[0] && pk.cards[1].k === 'Path B \u00b7 ' + q.br[1], W + ' px v1.56.0 ' + q.w + ': each card names its tree branch: ' + pk.cards.map((c) => c.k).join(' | '));
      check(Math.abs(pk.cards[0].top - pk.cards[1].top) < 2 && pk.cards[1].r <= W, W + ' px v1.56.0 the two path cards sit side by side and fit');
      check(pk.pass && /Pick a path/.test(pk.take), W + ' px v1.56.0 no Take nothing on the path pick; Take waits: ' + pk.take);
      check(await sw() <= W, W + ' px v1.56.0 the path pick fits');
      const pp = await ppOf(p);
      check(pp.length === 2 && pp.every((c, i) => c.lab === '++ at 17 XP:' && c.txt === c.lab + ' ' + q.pp[i] && c.al.endsWith(c.txt) && c.r <= W && !c.cut && c.below), W + ' px v1.72.0 ' + q.w + ': each path card shows its ++ under the +, nothing cut: ' + JSON.stringify(pp.map((c) => c.txt)));
      await shot('v156-' + q.code.slice(1, 3) + '-pick');
      if (q === PS[0]) {
        for (const x of PP) {
          await vset(`s.gear[0].id = '${x.id}'; s.weapon = '${x.id}';`);
          const xp = await ppOf(p);
          check(xp.length === 2 && xp.every((c, i) => c.lab === '++ at 17 XP:' && c.txt.includes(x.pp[i]) && c.r <= W && !c.cut && c.below) && await sw() <= W, W + ' px v1.72.0 ' + x.id + ': both path cards show their ++, nothing cut: ' + JSON.stringify(xp.map((c) => c.txt)));
        }
        await vset(`s.gear[0].id = 'sword'; s.weapon = 'sword';`);
      }
      // A reload on the pick: still the pick.
      await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300);
      check(await p.isVisible('#pick.on') && (await p.textContent('#pk-h')) === 'Pick a path', W + ' px v1.56.0 a reload keeps the path pick');
      await tapc('#picks .pick.path[data-path="B"]');
      check(new RegExp('Take ' + q.b).test(await p.textContent('#take')), W + ' px v1.56.0 Take names the path: ' + await p.textContent('#take'));
      await tapc('#take'); await p.waitForTimeout(300);
      const st = await VS();
      check(st.phase === 'reward' && st.gear[0].path === 'B' && st.gear[0].up === true, W + ' px v1.56.0 ' + q.w + '+ on Path B, then the reward');
      check((await p.textContent('#pk-h')) === 'Pick one' && !(await p.$('#picks .pick.path')) && !(await p.isHidden('#pass')), W + ' px v1.56.0 the reward picks after the path');
      check(new RegExp(q.w + '\\+ \u00b7 ' + q.b).test(await p.textContent('#pk-wup')), W + ' px v1.56.0 the banner names the path: ' + await p.textContent('#pk-wup'));
      await shot('v156-' + q.code.slice(1, 3) + '-reward');
      // The next fight: the weapon card's text leads with the path's name.
      await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = s.fight.max = 40;`);
      await p.waitForSelector('#fight.on');
      const al = await p.$eval('#gear .eq[data-c="0"]', (e) => e.getAttribute('aria-label') + ' | ' + e.textContent);
      check(al.includes(q.b), W + ' px v1.56.0 the weapon card names its path: ' + al.slice(0, 120));
      check(await sw() <= W, W + ' px v1.56.0 the fight with a path weapon fits');
      await shot('v156-' + q.code.slice(1, 3) + '-card');
    }
    await cx.close();
  }

  });
  sec('gifts', async (SEC_W) => {
  // ---- v1.63.0 at 390 and 320: Trail Gifts. The pick at a new floor (3 cards: kind, up, down), a tag row of its own
  // (not the artifact row), the sheet and Pause lists headed Gifts, the Flip Coin slot, Fog Path's ? rooms, the tree box ----
  const SH163 = process.env.SHOTS163 || '';
  if (SH163) fs.mkdirSync(SH163, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name, el) => { if (!SH163) return; await p.waitForTimeout(450); const f = path.join(SH163, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 0, earned: 40, own: ['trail'], played: { warrior: true }, used: {}, threats: {}, ach: {} })); });
    // The tree box: Trail Luck in the Common tree, owned.
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    const tn = await p.$eval('.tnode[data-node="trail"]', (e) => ({ c: e.className, l: e.getAttribute('aria-label') })).catch(() => null);
    check(tn && /owned/.test(tn.c) && /Trail Luck/.test(tn.l), W + ' px v1.63.0 Trail Luck box in the Common tree: ' + JSON.stringify(tn));
    check(await sw() <= W, W + ' px v1.63.0 the Common tree with Trail Luck fits');
    await shot('v163-tree', '#tr-grid');
    await tapc('.tnode[data-node="trail"]');
    check(/floors 2 and 3/.test(await p.textContent('#tsheet')), W + ' px v1.63.0 Trail Luck sheet text');
    await tapc('#tsh-close');
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    // The pick at floor 2.
    await vset(`s.floor = 2; s.path.push([]); s.cleared.push([]); s.at = -1; s.phase = 'gift'; s.giftOffer = ['cloak', 'edge', 'flip'];`);
    await p.waitForSelector('#gift.on');
    const cards = await p.$$eval('#gifts-pick .gcard', (a) => a.map((e) => ({ t: e.textContent, r: e.getBoundingClientRect().right, k: e.className })));
    check(cards.length === 3 && /Safe/.test(cards[0].t) && /Strong/.test(cards[1].t) && /Odd/.test(cards[2].t), W + ' px v1.63.0 gift pick: 3 cards, Safe / Strong / Odd');
    check(/Sharp Mood/.test(cards[1].t) && /But: Max health/.test(cards[1].t) && !/But:/.test(cards[0].t), W + ' px v1.63.0 the strong gift shows its downside');
    check(cards.every((c) => c.r <= W) && await sw() <= W, W + ' px v1.63.0 the gift pick fits');
    check(/Trail Gifts/.test(await p.textContent('#gf-banner')) && await p.isDisabled('#gf-take'), W + ' px v1.63.0 banner, Take off until a pick');
    check(!(await p.isHidden('#status')), W + ' px v1.63.0 the status bar shows on the gift pick');
    await shot('v163-pick');
    const hp0 = (await VS()).maxHp;
    await tapc('#gifts-pick [data-g="1"]');
    check((await p.getAttribute('#gifts-pick [data-g="1"]', 'aria-pressed')) === 'true' && /Take Sharp Mood/.test(await p.textContent('#gf-take')), W + ' px v1.63.0 a tap picks, Take names it');
    await shot('v163-picked');
    await tapc('#gf-take'); await p.waitForSelector('#map.on');
    const st = await VS();
    check(st.gifts.join() === 'edge' && st.maxHp === hp0 - 8 && st.phase === 'map', W + ' px v1.63.0 Sharp Mood taken: max health -8');
    check(/Sharp Mood/.test(await p.textContent('#toast')), W + ' px v1.63.0 toast');
    const row = await p.$$eval('#map-gifts .gtag', (a) => a.map((e) => e.getAttribute('aria-label')));
    check(row.length === 1 && /Trail Gift Sharp Mood/.test(row[0]) && (await p.$$('#map-arts [data-gift]')).length === 0, W + ' px v1.63.0 the gift is in its own row, not the artifact row');
    check(await sw() <= W, W + ' px v1.63.0 the map with a gift fits');
    await shot('v163-maprow', '.me-row ~ .gifts');
    await tapc('#map-gifts .gtag'); await p.waitForSelector('#asheet:not([hidden])');
    const sh = await p.$eval('#asheet', (e) => ({ t: e.textContent, ah: e.querySelector('#ash-h').hidden, g: !e.querySelector('#ash-gifts').hidden }));
    check(sh.g && /Gifts/.test(sh.t) && /Sharp Mood/.test(sh.t) && /But: Max health/.test(sh.t) && sh.ah, W + ' px v1.63.0 the sheet: Gifts, no artifact heading with none held');
    await shot('v163-sheet', '#asheet');
    await tapc('#ash-close');
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    const pz = await p.$eval('#pz-gifts', (e) => ({ v: !e.hidden, t: e.textContent }));
    check(pz.v && /^Gifts/.test(pz.t) && /Sharp Mood/.test(pz.t), W + ' px v1.63.0 Pause lists Gifts: ' + pz.t);
    check(await sw() <= W, W + ' px v1.63.0 Pause with gifts fits');
    await shot('v163-pause', '#pz-gifts');
    await tapc('#resume'); await p.waitForTimeout(200);
    // Fog Path: rooms past the next row are a ?, the boss shows.
    await vset(`s.gifts = ['fog']; s.fogFloor = s.floor; s.freeChest = s.floor;`);
    const fog = await p.$$eval('#fmap .node.fog', (a) => a.map((e) => e.getAttribute('aria-label')));
    check(fog.length >= 3 && fog.every((l) => /fog/.test(l)) && (await p.$$('#fmap .node.boss.fog')).length === 0 && (await p.$$('#fmap text.fogq')).length === fog.length, W + ' px v1.63.0 Fog Path: ' + fog.length + ' rooms in the fog, the boss shows');
    await shot('v163-fog', '#fmap');
    // Flip Coin: its tag by the artifacts is the flip spot (v1.69.0: no slot in the tray); then it rests 1 turn.
    await vset(`s.gifts = ['flip']; s.fogFloor = 0;`);
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    await vset(`s.fight.dice = [{ v: 2, on: -1 }, { v: 3, on: -1 }]; s.fight.traits = [];`);
    check((await p.$$('#tray .flipslot')).length === 0 && (await p.$$('#me-use .gtag.flipslot')).length === 1, W + ' px v1.63.0 (v1.69.0) no Flip slot in the tray; the gift tag in a fight');
    await p.click('#tray .die[data-d="0"]'); await p.click('#me-use .flipslot'); await p.waitForTimeout(250);
    const fv = await p.evaluate(() => window.__dice.get().fight.dice[0].v);
    check(fv === 5 && /Flip Coin: the 2 is now a 5/.test(await p.textContent('#msg')), W + ' px v1.63.0 Flip Coin: a 2 turns to a 5');
    check(await p.locator('#me-use .flipslot.used').count() === 1, W + ' px v1.63.0 Flip Coin: used this turn (greyed)');
    check(await sw() <= W, W + ' px v1.63.0 the fight with the Flip Coin tag fits');
    await shot('v163-flip', '#fight');
    await cx.close();
  }
  });
  sec('arts41', async (SEC_W) => {
  // ---- v1.41.0 at 390 and 320: status charms and the 'blocked' chip, Trait Breaker (struck through), the Sly Die slot,
  // Snail Shell's kept block, the artifact sheet and Pause list, Bitter Crown on a boss and in the threat picker ----
  const SH141 = process.env.SHOTS141 || '';
  if (SH141) fs.mkdirSync(SH141, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH141) return; await p.waitForTimeout(450); const f = path.join(SH141, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    // The threat picker lists Bitter Crown (1 pt).
    await tapc('#levels [data-lv="3"]');
    const crownRow = await p.textContent('#threats');
    check(/Bitter Crown/.test(crownRow) && /get past your charms/.test(crownRow), W + ' px threats: Bitter Crown in the picker');
    await tapc('#threats [data-thr="crown"][data-d="1"]');
    check((await p.textContent('#thr-lbl')) === 'L3+1' && await p.isDisabled('#threats [data-thr="crown"][data-d="1"]'), W + ' px threats: Bitter Crown 1 rank = L3+1');
    check(await sw() <= W, W + ' px threats with Bitter Crown fit');
    await shot('v141-threat-crown', '.levelbox');
    await tapc('#threats [data-thr="crown"][data-d="-1"]');
    await tapc('#levels [data-lv="0"]');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // A rat about to Bite + Weak 2, two traits (the first broken), 9 block up, the Sly Die.
    await vset(`s.arts = ['steady', 'coal', 'sly', 'shell', 'breaker']; const f = s.fight; f.foe = 'rat'; f.step = 2; f.guard = 0; f.block = 0; f.traits = ['hextouch', 'greedy']; f.off = 'hextouch'; f.hp = f.max = 40; f.add = 0; f.pBlock = 9; f.dice = [{ v: 2, on: -1 }, { v: 3, on: -1 }, { v: 1, on: -1 }]; f.slyUsed = false; s.hp = 20; s.maxHp = 30;`);
    const off = await p.$eval('#foe-marks .fmark.trait.off', (e) => ({ s: e.querySelector('s') && e.querySelector('s').textContent, a: e.getAttribute('aria-label') }));
    check(off.s === 'Hex Touch' && /broken by Trait Breaker/.test(off.a), W + ' px Trait Breaker: the first trait is struck through: ' + JSON.stringify(off));
    check(await p.locator('#foe-marks .fmark.trait:not(.off)').count() === 1, W + ' px the 2nd trait still shows plain');
    await tapc('#foe-marks [data-tip="hextouch"]');
    check(/Broken by your Trait Breaker/.test(await p.textContent('#foe-tip')), W + ' px broken trait tip');
    await tapc('#foe-marks [data-tip="hextouch"]');
    // Sly Die: the slot by the dice; a tap with no die explains; lift the 2, tap Sly: a 6.
    check(await p.isVisible('#me-use .slyslot') && /Sly Die: lift a die/.test(await p.getAttribute('#me-use .slyslot', 'aria-label')), W + ' px Sly Die in the kit row by the bag');
    await tapc('#me-use .slyslot');
    check(/lift a die, then tap Sly/.test(await p.textContent('#msg')), W + ' px Sly with no die lifted explains');
    await tapc('#tray .die[data-d="0"]'); await tapc('#me-use .slyslot');
    let st = await VS();
    check(st.fight.dice[0].v === 6 && st.fight.slyUsed && /Sly Die: now a 6/.test(await p.textContent('#msg')), W + ' px Sly Die: the 2 is a 6');
    check(await p.locator('#tray .die.sly').count() === 1 && await p.locator('#me-use .slyslot.used').count() === 1, W + ' px the die shows sly, the slot shows used');
    check(await sw() <= W, W + ' px the kit row with the Sly Die fits');
    await shot('v141-sly', '#fight');
    await tapc('#tray .die[data-d="1"]'); await tapc('#me-use .slyslot');
    check(/used this fight/.test(await p.textContent('#msg')) && (await VS()).fight.dice[1].v === 3, W + ' px Sly a 2nd time: used this fight');
    // End turn: Bite 5 into 9 block; Weak stopped (chip + words); 3 of the 4 left stay (Snail Shell).
    await tapc('#end'); await p.waitForTimeout(500);
    st = await VS();
    const chips = await p.$$eval('#me-fx .st-chip', (c) => c.map((e) => e.textContent));
    check(st.fight.weak === 0 && chips.some((t) => t === 'Weak blocked'), W + ' px Steady Charm: no Weak, a "Weak blocked" chip: ' + JSON.stringify(chips));
    check(/Steady Charm: no Weak/.test(await p.textContent('#msg')), W + ' px Steady Charm in the words: ' + await p.textContent('#msg'));
    check(st.fight.pBlock === 3 && chips.some((t) => t === 'Shell +3') && (await p.textContent('#me-block-n')) === '3', W + ' px Snail Shell: block 3 carried: ' + st.fight.pBlock);
    check(await sw() <= W, W + ' px the chips fit');
    await shot('v141-blocked', '#fight');
    // The artifact sheet and the Pause list: the new texts.
    await tapc('#me-bag');
    const sheet = await p.textContent('#ash-list');
    check(/Steady Charm/.test(sheet) && /Snail Shell/.test(sheet) && /Trait Breaker/.test(sheet) && /Sly Die.*Tap it in the row by your bag/.test(sheet), W + ' px artifact sheet lists the new ones; the Sly Die says where it is');
    await shot('v141-sheet', '#asheet');
    await tapc('#ash-close');
    await tapc('#pause');
    const pz = await p.textContent('#pz-alist');
    check(/Sly Die/.test(pz) && /Warm Coal/.test(pz), W + ' px Pause lists them');
    await shot('v141-pause', '#pause-ov');
    await tapc('#resume');
    // Bitter Crown: a boss with the crown freezes you through Warm Coal; the mark shows on the boss.
    await vset(`s.arts = ['coal', 'knot']; const f = s.fight; f.foe = 'toad'; f.crown = true; f.step = 0; f.guard = 0; f.block = 0; f.traits = []; f.off = undefined; f.hp = f.max = 60; f.add = 0; f.pBlock = 20; f.warded = null; f.shell = 0; f.dice = [{ v: 4, on: -1 }]; s.hp = 30;`);
    check(await p.isVisible('#foe-marks .fmark.crown') && /Bitter Crown/.test(await p.textContent('#foe-marks .fmark.crown')), W + ' px Bitter Crown mark on the boss');
    await tapc('#foe-marks [data-tip="crown"]');
    check(/get past your charms/.test(await p.textContent('#foe-tip')), W + ' px crown tip');
    await shot('v141-crown', '#fight .foe');
    await tapc('#foe-marks [data-tip="crown"]');
    await tapc('#end'); await p.waitForTimeout(500);
    st = await VS();
    check(st.fight.frozen >= 0 && !st.fight.knotUsed && (await p.locator('#me-fx .st-chip.ward').count()) === 0, W + ' px Bitter Crown: the boss Freeze gets past Warm Coal and the knot');
    check(await sw() <= W, W + ' px the crown fight fits');
    // Clang Bell: an elite's Mute is stopped.
    await vset(`s.arts = ['bell']; const f = s.fight; f.foe = 'rat'; f.crown = false; f.elite = true; f.r3 = true; f.step = 0; f.hp = f.max = 60; f.pBlock = 20; f.freeze = 0; f.frozen = -1; f.mute = 0; f.warded = null;`);
    await tapc('#end'); await p.waitForTimeout(500);
    st = await VS();
    check(st.fight.mute === 0 && (await p.$$eval('#me-fx .st-chip', (c) => c.map((e) => e.textContent))).includes('Mute blocked'), W + ' px Clang Bell: an elite\u2019s Mute is blocked');
    await cx.close();
  }
  });
  sec('bowtag', async (SEC_W) => {
  // ---- v1.166.0 (F8) at 390 and 320: a Short Bow's hidden first-shot extras show on the card, in the lifted die's
  // preview and in the hit line (user report: "[?] - 2, I put 3, it deal 5") ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2 }), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.click('#go'); await p.waitForSelector('#fight.on');
    const bow = async (short) => {
      await p.evaluate((sh) => {
        const s = window.__dice.get(), f = s.fight;
        s.gear[0] = { id: 'short', up: false }; s.tree = Object.assign({}, s.tree, { first: 2 }); s.arts = (s.arts || []).filter((a) => a !== 'edge');
        f.foe = 'rat'; f.step = 0; f.hp = f.max = f.turnHp = 60; f.block = 0; f.guard = 0; f.traits = []; f.weak = 0; f.corrode = 0; f.shot1 = false; f.uses = {};
        f.nock = { n: 2, until: f.turn }; f.dice = [3, 4].map((v) => ({ v, on: -1, s: 6 }));
        localStorage.setItem('og.dice.v2', JSON.stringify(s)); localStorage.setItem('og.dice.short.v1', sh ? '1' : '0');
      }, short);
      await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#fight.on');
    };
    await bow(false);
    const t0 = await p.evaluate(() => { const e = document.querySelector('#gear .eq[data-c="0"] .qline.bowx'); return e && { t: e.textContent, a: e.getAttribute('aria-label') }; });
    check(!!t0 && t0.t === '+4 this shot' && t0.a === 'Next shot +4: Opening Shot +2, Nock +2', W + ' px bow tag: the Short Bow card says +4 this shot (Opening Shot +2, Nock +2): ' + JSON.stringify(t0));
    await p.click('#tray .die[data-d="0"]');
    const pv = await p.textContent('#gear .eq[data-c="0"] .pv');
    check(pv === 'Deal 5: 3 \u22122 +2 Opening Shot +2 Nock', W + ' px bow tag: the lifted 3 previews Deal 5 with its parts: ' + pv);
    await p.click('#gear .eq[data-c="0"]');
    const m1 = await p.textContent('#msg'), hp1 = await p.evaluate(() => window.__dice.get().fight.hp);
    check(hp1 === 55 && m1.includes('hits for 5 (3 \u22122 +2 Opening Shot +2 Nock)'), W + ' px bow tag: it deals 5 and the line says why: ' + m1);
    check(await p.locator('#gear .eq[data-c="0"] .qline.bowx').count() === 0, W + ' px bow tag: gone once used (the 2nd shot has no extras)');
    await p.click('#tray .die[data-d="1"]');
    check((await p.textContent('#gear .eq[data-c="0"] .pv')) === 'Deal 2', W + ' px bow tag: the 4 then previews Deal 2');
    await p.click('#gear .eq[data-c="0"]');
    check(await p.evaluate(() => window.__dice.get().fight.hp) === 53, W + ' px bow tag: and deals 2');
    await bow(true);
    const t1 = await p.evaluate(() => { const e = document.querySelector('#gear .eq[data-c="0"] .qline.bowx'), r = e && e.getBoundingClientRect(), q = e && e.closest('.eq').getBoundingClientRect(); return e && { t: e.textContent, in: r.right <= q.right + 0.5 && r.left >= q.left - 0.5 }; });
    check(!!t1 && t1.t === '+4' && t1.in, W + ' px bow tag: Short text: the tag is +4 and sits inside the card: ' + JSON.stringify(t1));
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + ' px bow tag: no sideways scroll');
    await cx.close();
  }
  });
  sec('lit42', async (SEC_W) => {
  // ---- v1.42.0 at 390 and 320: Kindle Steel's Lit breaks 2 of the foe's guard a weapon use (no burn); 12 wins ----
  const SH142 = process.env.SHOTS142 || '';
  if (SH142) fs.mkdirSync(SH142, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // v1.58.0 tree option C: a class tab sits in the class row under Classes.
    const tapCls = async (id) => { if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]'); await tapc('#tr-cls [data-tab="' + id + '"]'); };
    const shot = async (name, el) => { if (!SH142) return; await p.waitForTimeout(450); const f = path.join(SH142, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // The quest done: no Torch, the Sword- Lit. A rat with guard 5, its block 5 up; a 2 on the Sword- (deals 1).
    await vset(`s.gear = s.gear.filter((g) => g.id !== 'torch'); s.order = null; s.quests = { kindle: 'done' }; s.wmod = ['lit']; const f = s.fight; f.foe = 'rat'; f.step = 0; f.traits = []; f.guard = 5; f.block = 5; f.burn = 0; f.hp = f.max = 40; f.dice = [{ v: 2, on: -1 }, { v: 1, on: -1 }];`);
    check(!/Guard/.test(await p.textContent('#foe-fx')) && (await p.textContent('#foe-bk')) === '5' && /^Guard 5/.test(await p.getAttribute('#foe-bk', 'aria-label')) && await p.isVisible('#foe-blk'), W + ' px v1.42.0 (v1.75.0) the foe shows Guard 5 on its bar');
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForTimeout(300);
    let st = await VS();
    const msg = await p.textContent('#msg');
    check(/Lit: 2 guard broken, 3 left\./.test(msg), W + ' px v1.42.0 the words: Lit breaks 2 (then the hit takes 1): ' + msg);
    check(st.fight.block === 2 && st.fight.hp === 40 && st.fight.burn === 0 && st.fight.guard === 5, W + ' px v1.42.0 block 5 - 2 - 1 = 2, no burn, the guard stays 5: ' + JSON.stringify([st.fight.block, st.fight.hp, st.fight.burn, st.fight.guard]));
    check((await p.textContent('#foe-bk')) === '2' && !/Burn/.test(await p.textContent('#foe-fx')), W + ' px v1.42.0 the foe bar: Guard 2, no Burn');
    check((await p.$eval('#gear .eq[data-c="0"] .qline.wmod', (e) => e.textContent).catch(() => '')) === 'Lit', W + ' px v1.42.0 the weapon card shows Lit');
    check(await sw() <= W, W + ' px v1.42.0 the fight fits');
    await shot('v142-lit', '#fight');
    // A foe with no guard: no Lit words.
    await vset(`const f = s.fight; f.guard = 0; f.block = 0; f.hp = 40; f.uses = {}; f.dice = [{ v: 3, on: -1 }];`);
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForTimeout(300);
    check(!/Lit:/.test(await p.textContent('#msg')) && (await VS()).fight.hp === 38, W + ' px v1.42.0 no guard: no Lit words, the plain hit (Sword- 3: 2)');
    // Pause: the quest done; How to play: the Kindle Steel row.
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    const pq = await p.textContent('#pz-quests');
    check(/Kindle Steel/.test(pq) && /Quest done/.test(pq) && /Earn 9 XP/.test(pq) && /breaks 2 of the foe\u2019s guard/.test(pq), W + ' px v1.42.0 Pause: Kindle Steel done, 9 wins (v1.66.0), breaks 2 guard: ' + pq);
    await tapc('#resume'); await p.waitForTimeout(200);
    const row = await p.$$eval('table[aria-label="Quests"] tr', (r) => r.map((e) => e.textContent).find((t) => /Kindle Steel/.test(t)) || '');
    check(/9 wins/.test(row) && /breaks 2 of the foe\u2019s guard/.test(row) && !/Burn 1/.test(row), W + ' px v1.42.0 How to play: the Kindle Steel row: ' + row);
    await cx.close();
  }
  });
  sec('notch', async (SEC_W) => {
  // ---- v1.62.0 at 390 and 320: notches. An elite's 'Notch a card' pick, the notch screen (notches, then a card; a card
  // that does not fit is greyed and says why; Back), the cut, the chip and text on the card in a fight, a twisted notch's
  // downside (Glass Bite breaks), a camp notch for gold (Notch Knife), the Notch Knife box in the hero tree ----
  const SH145 = process.env.SHOTS162 || '';
  if (SH145) fs.mkdirSync(SH145, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name, el) => { if (!SH145) return; await p.waitForTimeout(450); const f = path.join(SH145, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); if (s.gear && s.gear[0]) delete s.gear[0].dn; (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.removeItem('og.dice.short.v1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // An elite won: the 3rd pick is 'Notch a card'.
    await vset(`s.fight.elite = true; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = 1; s.fight.burn = 1;`);
    await tapc('#end'); await p.waitForSelector('#pick.on');
    const picks = await p.$$eval('#picks .pick b', (b) => b.map((x) => x.textContent));
    check(picks[2] === 'Notch a card' && /3 \(one twisted: 2 upsides, 1 downside\)/.test(await p.textContent('#picks .pick[data-i="2"]')), W + ' px v1.62.0 an elite shows Notch a card: ' + picks.join(' | '));
    await tapc('#picks .pick[data-i="2"]'); await tapc('#take'); await p.waitForTimeout(250);
    check((await p.textContent('#pk-h')) === 'Pick a notch' && await p.locator('#picks .notchpick').count() === 3 && await p.locator('#picks .notchpick.tw').count() === 1, W + ' px v1.62.0 the notch screen: 3 notches, one twisted');
    check(/0 of 3|3 of 3 left/.test(await p.textContent('#pk-banner')) && (await p.textContent('#pass')) === 'Back' && await p.isDisabled('#take'), W + ' px v1.62.0 notch screen: banner, Back, Cut waits');
    // Back: the room's picks again; then into the notch screen again with a known list.
    await tapc('#pass'); await p.waitForTimeout(200);
    check((await p.textContent('#pk-h')) === 'Pick one' && await p.locator('#picks .pick').count() === 3, W + ' px v1.62.0 Back returns to the picks');
    await tapc('#picks .pick[data-i="2"]'); await tapc('#take'); await p.waitForTimeout(200);
    await vset(`s.nOffer.list = ['wide', 'deep', 'glass'];`);
    await tapc('#picks .notchpick[data-i="0"]'); await p.waitForTimeout(150);
    const sword = await p.$eval('#drop-list [data-drop="0"]', (e) => ({ c: e.className, t: e.textContent }));
    check(/nofit/.test(sword.c) && /Wide does nothing on Sword/.test(sword.t) && /Pick a card/.test(await p.textContent('#drop-h')), W + ' px v1.62.0 Wide: the Sword is greyed and says why: ' + sword.t);
    await p.click('#drop-list [data-drop="0"]', { force: true }); await p.waitForTimeout(150);   // aria-disabled: Playwright waits for it
    check(/Wide does nothing on Sword/.test(await p.textContent('#toast')) && await p.isDisabled('#take'), W + ' px v1.62.0 a card that does not fit: a toast, no cut');
    check(await sw() <= W, W + ' px v1.62.0 the notch screen fits');
    await shot('v162-notch-screen');
    await tapc('#picks .notchpick[data-i="2"]'); await tapc('#drop-list [data-drop="0"]'); await p.waitForTimeout(150);
    check(/^Cut Glass Bite into Sword/.test(await p.textContent('#take')) && !(await p.isDisabled('#take')), W + ' px v1.62.0 Cut Glass Bite into Sword');
    await tapc('#take'); await p.waitForSelector('#map.on');
    let st = await VS();
    check(st.gear[0].n === 'glass' && st.notchN === 1 && /Glass Bite is cut into your Sword/.test(await p.textContent('#toast')), W + ' px v1.62.0 the cut: on the card, counted, a toast');
    // A fight: the chip, the long-press text, the words; Glass Bite deals double through guard and breaks after 3.
    await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); const f = s.fight; f.traits = []; f.guard = 3; f.block = 3; f.hp = f.max = 40; f.dice = [{ v: 4, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }];`);
    await p.waitForSelector('#fight.on');
    const chip = await p.$eval('#gear .eq[data-c="0"] .qline.notch', (e) => ({ t: e.textContent, tw: e.classList.contains('tw') })).catch(() => null);
    const al = await p.getAttribute('#gear .eq[data-c="0"]', 'aria-label');
    check(chip && chip.t === 'Glass Bite' && chip.tw && /Twisted notch Glass Bite: deals double, through guard/.test(al), W + ' px v1.62.0 the weapon shows its notch: ' + JSON.stringify(chip));
    check(await sw() <= W, W + ' px v1.62.0 a card with a notch chip fits');
    await shot('v162-notch-card', '#gear');
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="0"]'); await p.waitForTimeout(250);
    st = await VS();
    check(st.fight.hp === 32 && st.fight.block === 3, W + ' px v1.62.0 Glass Bite: a 4 deals 8 through 3 guard');
    await vset(`s.fight.uses = {};`); await tapc('#tray .die[data-d="1"]'); await tapc('#gear .eq[data-c="0"]'); await p.waitForTimeout(200);
    await vset(`s.fight.uses = {};`); await tapc('#tray .die[data-d="2"]'); await tapc('#gear .eq[data-c="0"]'); await p.waitForTimeout(250);
    check(/Glass Bite: it breaks for this fight/.test(await p.textContent('#msg')), W + ' px v1.62.0 the 3rd use: it breaks (words)');
    await vset(`s.fight.uses = {};`); await tapc('#tray .die[data-d="3"]'); await tapc('#gear .eq[data-c="0"]'); await p.waitForTimeout(200);
    check(/broken for this fight/.test(await p.textContent('#msg')) && (await VS()).fight.dice[3].on < 0, W + ' px v1.62.0 a broken card takes no die');
    // A camp with the Notch Knife: Notch a card for 25 gold; 2 notches; paid on the cut.
    await vset(`s.fight = null; s.phase = 'rest'; s.at = 2; s.gold = 40; s.tree = { notch: 1 }; s.offer = Dice._restOffer(s);`);
    await p.waitForSelector('#pick.on');
    const cn = await p.$$eval('#picks .pick', (b) => b.map((x) => x.textContent));
    const ni = cn.findIndex((t) => /Notch a card/.test(t));
    check(ni >= 0 && /Notch \u00b7 25 gold/.test(cn[ni]), W + ' px v1.62.0 a Notch Knife camp sells a notch: ' + cn[ni]);
    await tapc('#picks .pick[data-i="' + ni + '"]'); await tapc('#take'); await p.waitForTimeout(200);
    check(await p.locator('#picks .notchpick').count() === 2 && /Costs 25 gold; you have 40/.test(await p.textContent('#pk-banner')), W + ' px v1.62.0 the camp notch: 2 notches, its cost');
    await vset(`s.nOffer.list = ['deep', 'lift'];`);
    await tapc('#picks .notchpick[data-i="0"]'); await tapc('#drop-list [data-drop="1"]'); await p.waitForTimeout(150);
    check(/Cut Deep into Shield/.test(await p.textContent('#take')) && /25 gold/.test(await p.textContent('#take')), W + ' px v1.62.0 Cut Deep into Shield, 25 gold');
    await shot('v162-notch-camp');
    await tapc('#take'); await p.waitForSelector('#map.on');
    st = await VS();
    check(st.gear[1].n === 'deep' && st.gold === 15 && st.notchN === 2, W + ' px v1.62.0 the camp cut: Deep on the Shield, 25 gold paid');
    // it_7f2fd122 the Mage: Wide on a spell of 3+ mana (Frost Lance 6 -> 5); the notch screen's card box shows the cut.
    await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RMR-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    await vset(`s.fight.elite = true; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = 1; s.fight.burn = 1;`);
    await tapc('#end'); await p.waitForSelector('#pick.on');
    await tapc('#picks .pick[data-i="2"]'); await tapc('#take'); await p.waitForTimeout(200);
    await vset(`s.nOffer.list = ['wide', 'deep'];`);
    await tapc('#picks .notchpick[data-i="0"]'); await p.waitForTimeout(150);
    const li = (await VS()).gear.findIndex((g) => g.id === 'lance'), lbox = () => p.textContent('#drop-list [data-drop="' + li + '"] .need');
    check(li >= 0 && (await lbox()) === '6 mana' && !/nofit/.test(await p.getAttribute('#drop-list [data-drop="' + li + '"]', 'class')), W + ' px it_7f2fd122 Wide fits Frost Lance (6 mana): ' + (await lbox()));
    await tapc('#drop-list [data-drop="' + li + '"]'); await p.waitForTimeout(150);
    check(/^Cut Wide into Frost Lance/.test(await p.textContent('#take')), W + ' px it_7f2fd122 Cut Wide into Frost Lance');
    await tapc('#take'); await p.waitForSelector('#map.on');
    await vset(`s.phase = 'notch'; s.nOffer = { list: ['deep', 'ember'], from: 'reward', cost: 0 }; s.offer = [];`);
    await tapc('#picks .notchpick[data-i="0"]'); await p.waitForTimeout(150);
    check((await VS()).gear[li].n === 'wide' && (await lbox()) === '5 mana', W + ' px it_7f2fd122 the notch screen shows Wide Frost Lance at 5 mana: ' + (await lbox()));
    check(await sw() <= W, W + ' px it_7f2fd122 the Mage notch screen fits');
    // The hero tree: Notch Knife in Common, its text.
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 300, earned: 300, own: ['purse', 'haggle'], played: { warrior: true }, threats: {} })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    check(await p.locator('.tnode.can[data-node="knife"]').count() === 1, W + ' px v1.62.0 the tree: Notch Knife can be bought after Haggle');
    await tapc('.tnode[data-node="knife"]'); await p.waitForSelector('#tsheet:not([hidden])');
    check(/Notch Knife/.test(await p.textContent('#tsh-name')) && /25 gold/.test(await p.textContent('#tsh-text')), W + ' px v1.62.0 Notch Knife sheet');
    await tapc('#tsh-close');
    check(await sw() <= W, W + ' px v1.62.0 the tree with Notch Knife fits');
    await shot('v162-tree', '#tree');
    await cx.close();
  }
  });
  sec('events', async (SEC_W) => {
  // ---- v1.47.0 at 390 and 320: the 6-row map fits, the ? room, an event screen, a card step, the result, save and load ----
  const SH147 = process.env.SHOTS147 || '';
  if (SH147) fs.mkdirSync(SH147, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name, el) => { if (!SH147) return; await p.waitForTimeout(450); const f = path.join(SH147, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    // R-48213 floor 1: rows 3-2-3-3, an event in row 2 (room 5: Blue Toadstools since v1.64.0).
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await vset(`s.mapV = 3;`); await p.waitForSelector('#map.on');   // v1.173.0: these rooms are map 3's (a map-3 save keeps its map)
    const geo = await p.evaluate(() => { const svg = document.getElementById('fmap'), r = svg.getBoundingClientRect(), nodes = [...svg.querySelectorAll('.node rect.hit')].map((x) => x.getBoundingClientRect()); return { vb: svg.getAttribute('viewBox'), h: r.height, w: r.width, n: nodes.length, inside: nodes.every((b) => b.top >= r.top - 1 && b.bottom <= r.bottom + 1), tap: Math.min(...nodes.map((b) => b.width)), ev: svg.querySelectorAll('.node use[href="#i-event"]').length }; });
    check(geo.vb === '0 0 300 400' && geo.n === 13 && geo.inside && geo.ev === 1, W + ' px v1.47.0 the map: 300 x 400, 13 rooms (6 rows), all inside, one ? room: ' + JSON.stringify(geo));
    check(geo.tap >= 50 && await sw() <= W, W + ' px v1.47.0 the map fits, tap boxes ' + Math.round(geo.tap) + ' px');
    check(/Event/.test(await p.textContent('#map .legend')), W + ' px v1.47.0 the legend has Event');
    // Issue #12: rooms sit -5..5 off the grid (seeded), their tap boxes never overlap, the Start label under the start room.
    const jg = await p.evaluate(() => {
      const m = Dice.mapOf(window.__dice.get()), off = [];
      m.rows.forEach((r, k) => r.forEach((n, i) => off.push([m.pos[n][0] - (150 + (i - (r.length - 1) / 2) * Dice.ROW_GAP[r.length]), m.pos[n][1] - Dice.ROW_Y[k]])));
      const b = [...document.querySelectorAll('#fmap .node rect.hit')].map((x) => x.getBoundingClientRect());
      let over = 0; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (b[i].left < b[j].right - 0.5 && b[j].left < b[i].right - 0.5 && b[i].top < b[j].bottom - 0.5 && b[j].top < b[i].bottom - 0.5) over++;
      const st = [...document.querySelectorAll('#fmap text')].find((t) => t.textContent === 'Start');
      return { range: off.every((o) => Math.abs(o[0]) <= 5 && Math.abs(o[1]) <= 5), moved: off.filter((o) => o[0] || o[1]).length, over, start: st ? +st.getAttribute('x') === m.pos[0][0] : false };
    });
    check(jg.range && jg.moved >= 6 && jg.over === 0 && jg.start, W + ' px v1.47.0 issue #12: rooms off the grid by -5..5, tap boxes apart, Start under its room: ' + JSON.stringify(jg));
    check((await p.getAttribute('#fmap .node[data-n="5"]', 'aria-label')).startsWith('Event'), W + ' px v1.47.0 the ? room says Event');
    await shot('v147-map', '#map');
    // Stand next to the shrine (room 2 of row 1), then walk into it.
    await vset(`s.fight = null; s.phase = 'map'; s.at = 2; s.path[0] = [0, 2]; s.cleared[0] = [0, 2]; s.fights = 2; s.snapTurn = s.snapFight = null;`);
    await p.click('#fmap .node[data-n="5"]'); if (await p.isVisible('#map.on #go')) { check((await p.textContent('#go')).includes('an event'), W + ' px v1.47.0 Go says an event'); await tapc('#go'); }
    await p.waitForSelector('#event.on');
    check((await p.textContent('#ev-h')) === 'Blue Toadstools' && await p.locator('#ev-lines .pick').count() === 2, W + ' px v1.64.0 walking in: the map\u2019s event (Blue Toadstools)');
    await vset(`s.ev = { id: 'shrine', step: '' };`); await p.waitForSelector('#event.on');
    check((await p.textContent('#ev-h')) === 'Mossy Shrine' && /moss/.test(await p.textContent('#ev-scene')) && await p.locator('#ev-lines .pick').count() === 3, W + ' px v1.47.0 the event: name, scene, 3 choices (v1.86.0 Kneel and train)');
    check(await sw() <= W, W + ' px v1.47.0 the event fits');
    await shot('v147-event', '#event');
    // Swap: the cards (never the weapon), then Back, then a card.
    await tapc('#ev-lines [data-ev="0"]'); await p.waitForTimeout(200);
    const names = await p.$$eval('#ev-lines .pick b', (b) => b.map((x) => x.textContent));
    check(names[names.length - 1] === 'Back' && !names.some((n) => /Sword/.test(n)) && /Which card/.test(await p.textContent('#ev-scene')), W + ' px v1.47.0 the card step: your cards, not the weapon, and Back: ' + names.join(', '));
    await shot('v147-cards', '#event');
    // Save and load on the card step.
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#event.on');
    check((await VS()).ev.step === 'swap' && await p.locator('#ev-lines .pick').count() === names.length, W + ' px v1.47.0 reload keeps the card step');
    await tapc('#ev-lines [data-ev="' + (names.length - 1) + '"]'); await p.waitForTimeout(200);
    check(await p.locator('#ev-lines .pick').count() === 3, W + ' px v1.47.0 Back goes to the choices');
    await tapc('#ev-lines [data-ev="0"]'); await tapc('#ev-lines [data-ev="0"]'); await p.waitForSelector('#map.on');
    const st = await VS();
    check(st.phase === 'map' && st.cleared[0].includes(5) && st.gear.filter((g) => g.up === true).length >= 1 && /moss takes/.test(await p.textContent('#toast')), W + ' px v1.47.0 the swap: back on the map, a + card, the words: ' + await p.textContent('#toast'));
    // A shut choice: Toll Gate with no gold.
    await vset(`s.phase = 'event'; s.at = 5; s.ev = { id: 'toll', step: '' }; s.gold = 0;`);
    await p.waitForSelector('#event.on');
    check(await p.locator('#ev-lines .pick.poor').count() === 1, W + ' px v1.47.0 Toll Gate: Pay 15 gold is shut with no gold');
    await p.click('#ev-lines [data-ev="0"]', { force: true }); await p.waitForTimeout(200);
    check((await VS()).phase === 'event' && /0 gold/.test(await p.textContent('#toast')), W + ' px v1.47.0 a shut choice says why');
    // Fight the guard: a fight starts.
    await tapc('#ev-lines [data-ev="2"]'); await p.waitForSelector('#fight.on');
    check((await VS()).fight.toll === true, W + ' px v1.47.0 Fight the guard starts a fight');
    // Bone Dice Game hole: the status chip.
    await vset(`s.fight.hole = 3; s.fight.pBlock = 1;`);
    check(/Block \u22122/.test(await p.textContent('#me-fx')), W + ' px v1.47.0 the block hole chip: ' + await p.textContent('#me-fx'));
    // Cold Forge (v1.64.0): a fifth of your health for a notch; the notch screen says the cost; Back pays nothing.
    await vset(`s.fight = null; s.snapTurn = s.snapFight = null; s.phase = 'event'; s.at = 5; s.ev = { id: 'forge', step: '' }; s.hp = 20;`);
    await p.waitForSelector('#event.on');
    check((await p.textContent('#ev-h')) === 'Cold Forge' && /costs 4 health/.test(await p.textContent('#ev-lines')), W + ' px v1.64.0 Cold Forge: costs 4 of 20 health');
    await tapc('#ev-lines [data-ev="0"]'); await p.waitForSelector('#pick.on');
    check(/Costs 4 health \(Cold Forge\)/.test(await p.textContent('#pk-banner')) && await p.locator('#picks .notchpick').count() === 2 && await sw() <= W, W + ' px v1.64.0 the forge notch screen: 2 notches, the cost');
    await tapc('#pass'); await p.waitForSelector('#event.on');
    check((await VS()).hp === 20, W + ' px v1.64.0 Back from the forge: nothing paid');
    await cx.close();
  }
  });
  sec('fightui', async (SEC_W) => {
  // ---- v1.75.0 at 390 and 320: the fight screen rework (design you-row/mock2.html). The You row is You + statuses;
  // block (Aura) and the foe's Guard are drawn on the bars with a shield + number; no 'Health' word. The kit row:
  // the bag (every artifact and gift, its sheet), the tap-to-use items (Sly Die 1x / used, Flip Coin; lit for a
  // lifted die), the belt (Herbs + empty slots). The win moment (Normal, Fast, Off, a tap skips; 'Boss down!').
  // Ripe Grove: the preview says x2, the count reads 12/12, a x2 tag. v1.77.0 belt items (Shift Step, Sudden Grove). ----
  const SH175 = process.env.SHOTS175 || '';
  if (SH175) fs.mkdirSync(SH175, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name, now) => { if (!SH175 || W !== 390) return; if (!now) await p.waitForTimeout(450); await p.screenshot({ path: path.join(SH175, name + '-' + W + '.png'), fullPage: true }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); await p.waitForSelector('#resume', { state: 'visible', timeout: 3000 }).catch(() => {}); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(250); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    const box = (sel) => p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; });
    const speed = (v) => p.evaluate((x) => localStorage.setItem('og.dice.speed.v1', x), v);
    const start = async (code) => { await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(250); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.short.v1', '0'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 6, pick: 0, wonM: 2, wonG: 2, wonD: 2 })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await start('RSN-48213');
    // A busy Warrior fight (mock state b): 6 artifacts (Bone Charm used), 3 gifts, Block 12, the Orc-like foe with Guard 7.
    await vset(`s.arts = ['drum', 'boots', 'iron', 'bone', 'lantern', 'sly']; s.boneUsed = true; s.gifts = ['cloak', 'pouch', 'flip']; const f = s.fight; f.foe = 'rat'; f.step = 0; f.traits = []; f.guard = 2; f.block = 7; f.burn = 3; f.hp = 23; f.max = 40; f.turnHp = 23; f.pBlock = 12; f.weak = 2; f.mute = 1; f.clumsy = 1; f.slyUsed = false; s.hp = 30; s.maxHp = 45; f.dice = [{ v: 2, on: -1 }, { v: 4, on: -1 }, { v: 1, on: -1 }, { v: 5, on: -1 }];`);
    const row = await p.evaluate(() => { const r = document.getElementById('me-row'); return { t: r.querySelector('.nw-top').textContent, chips: [...r.querySelectorAll('#me-fx .st-chip')].map((e) => e.textContent), health: /Health/.test(document.getElementById('fight').querySelector('.foe').textContent + r.textContent) }; });
    check(row.t === 'YouWeak 2 \u22121Clumsy 1Mute 1' && row.chips.length === 3 && !row.health, W + ' px v1.75.0 the You row: You + statuses, no Health word: ' + JSON.stringify(row));
    const mb = await p.evaluate(() => ({ n: document.getElementById('me-block-n').textContent, a: document.getElementById('me-block').getAttribute('aria-label'), w: parseFloat(document.getElementById('me-blk').style.width), vis: !document.getElementById('me-blk').hidden, z: document.getElementById('me-block').classList.contains('zero') }));
    check(mb.n === '12' && mb.a === 'Block 12' && mb.vis && Math.abs(mb.w - 100 * 12 / 45) < 0.1 && !mb.z, W + ' px v1.75.0 Block 12 drawn on your bar (12/45 of it), shield + 12: ' + JSON.stringify(mb));
    const fb = await p.evaluate(() => ({ n: document.getElementById('foe-bk').textContent, a: document.getElementById('foe-bk').getAttribute('aria-label'), w: parseFloat(document.getElementById('foe-blk').style.width), fx: document.getElementById('foe-fx').textContent, mark: (document.querySelector('#foe-marks .fmark.guard') || {}).textContent }));
    check(fb.n === '7' && /^Guard 7/.test(fb.a) && Math.abs(fb.w - 100 * 7 / 40) < 0.1 && !/Guard/.test(fb.fx) && /Burn 3/.test(fb.fx) && fb.mark === '2', W + ' px v1.75.0 the foe: Guard 7 on its bar, no Guard chip, its Guard 2 mark stays: ' + JSON.stringify(fb));
    // The kit row: bag 9, Sly Die 1x, Flip Coin, the belt (Herbs + ghost slots); 44 px each, one line, nothing cut.
    const kit = await p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect(), k = document.getElementById('me-belt');
      const items = [document.getElementById('me-bag'), ...k.querySelectorAll('#me-use button'), document.getElementById('me-herb'), ...[...k.querySelectorAll('.bslot')].filter((e) => getComputedStyle(e).display !== 'none')];
      return { n: document.getElementById('me-bag-n').textContent, a: document.getElementById('me-bag').getAttribute('aria-label'), use: [...k.querySelectorAll('#me-use button')].map((e) => e.className + ':' + e.textContent), slots: [...k.querySelectorAll('.bslot')].filter((e) => getComputedStyle(e).display !== 'none').length,
        sizes: items.map((e) => Math.round(r(e).width) + 'x' + Math.round(r(e).height)), tops: new Set(items.map((e) => Math.round(r(e).top + r(e).height / 2))).size, right: Math.max(...items.map((e) => r(e).right)) };
    });
    check(kit.n === '9' && /^Your bag: 9 artifacts and gifts/.test(kit.a), W + ' px v1.75.0 the bag counts every artifact and gift: ' + kit.n);
    check(kit.use.length === 2 && /slyslot/.test(kit.use[0]) && /1\u00d7/.test(kit.use[0]) && /flipslot/.test(kit.use[1]), W + ' px v1.75.0 the middle: Sly Die 1x and the Flip Coin: ' + JSON.stringify(kit.use));
    check(kit.slots === (W === 320 ? 1 : 2) && kit.sizes.every((x) => x === '44x44') && kit.tops <= 2 && kit.right <= W && await sw() <= W, W + ' px v1.75.0 the belt: Herbs + ' + kit.slots + ' empty slots; every tap target 44x44, one line, fits: ' + JSON.stringify(kit));
    await shot('v175-busy');
    // The bag sheet: artifacts then gifts; the tap-to-use ones say where they are; Bone Charm used.
    await tapc('#me-bag'); await p.waitForSelector('#asheet:not([hidden])');
    const sh = await p.evaluate(() => ({ a: document.querySelectorAll('#ash-list li').length, g: document.querySelectorAll('#ash-glist li').length, where: [...document.querySelectorAll('#asheet .where')].map((e) => e.closest('li').dataset.art || e.closest('li').dataset.gift), bone: /used/.test(document.querySelector('#ash-list li[data-art="bone"]').textContent), focus: document.activeElement.id }));
    check(sh.a === 6 && sh.g === 3 && sh.where.join() === 'sly,flip' && sh.bone && sh.focus === 'ash-close', W + ' px v1.75.0 the bag sheet: 6 artifacts + 3 gifts, Sly and Flip say where they are: ' + JSON.stringify(sh));
    await shot('v175-bag');
    await p.keyboard.press('Escape'); await p.waitForSelector('#asheet', { state: 'hidden' });
    check(await p.evaluate(() => document.activeElement && document.activeElement.id === 'me-bag'), W + ' px v1.75.0 Esc closes the sheet, focus back on the bag');
    // Lift a die: Sly and Flip light up; Sly turns it to 6, then shows used.
    await tapc('#tray .die[data-d="0"]');
    check(await p.locator('#me-use .slyslot.target').count() === 1 && await p.locator('#me-use .flipslot.target').count() === 1, W + ' px v1.75.0 a lifted die lights the Sly Die and the Flip Coin');
    await tapc('#me-use .slyslot'); await p.waitForTimeout(150);
    check((await VS()).fight.dice[0].v === 6 && await p.locator('#me-use .slyslot.used').count() === 1 && (await p.textContent('#me-use .slyslot .usetag')) === 'used' && /used this fight/.test(await p.getAttribute('#me-use .slyslot', 'aria-label')), W + ' px v1.75.0 Sly Die: the 2 is a 6, then greyed "used"');
    // The Flip Coin by keyboard: lift, focus, Enter.
    await tapc('#tray .die[data-d="1"]'); await p.focus('#me-use .flipslot'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    check((await VS()).fight.dice[1].v === 3 && await p.locator('#me-use .flipslot.used').count() === 1 && await p.evaluate(() => document.activeElement && document.activeElement.matches('#me-use .flipslot')), W + ' px v1.75.0 Flip Coin by Enter: the 4 is a 3, it rests, focus stays');
    // Block 0: a faint shield 0; no hatched part.
    await vset(`s.fight.pBlock = 0; s.fight.block = 0;`);
    check((await p.textContent('#me-block-n')) === '0' && await p.$eval('#me-block', (e) => e.classList.contains('zero')) && await p.isHidden('#me-blk') && await p.isHidden('#foe-bk'), W + ' px v1.75.0 block 0: faint shield 0, nothing on the bars');
    // The win moment at Normal: Beaten!, the tally, then the rewards; about 1.2 s.
    await vset(`const f = s.fight; f.hp = 3; f.block = 0; f.guard = 0; f.dice = [{ v: 6, on: -1 }, { v: 2, on: -1 }]; f.flipT = null;`);
    await speed('normal');
    const sword = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'sword'));
    const t0 = Date.now();
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${sword}"]`);
    await p.waitForSelector('#fight .wstamp', { timeout: 2000 });
    await p.waitForSelector('#win-tally', { timeout: 2000 });
    const wm = await p.evaluate(() => ({ st: document.querySelector('#fight .wstamp').textContent, x: !!document.querySelector('#fight .xmark'), grey: document.querySelector('#fight .foe').classList.contains('fallen'), tally: document.getElementById('win-tally').textContent, hp: document.querySelector('#foe-hp b').textContent, phase: window.__dice.get().phase, scr: document.getElementById('dd').dataset.screen }));
    check(wm.st === 'Beaten!' && wm.x && wm.grey && /^1 turn \u00b7 \d+ dealt \u00b7 30 \/ 45 health left$/.test(wm.tally) && wm.hp === '0' && wm.phase === 'reward' && wm.scr === 'fight', W + ' px v1.75.0 win moment: X, grey, Beaten!, the tally, bar at 0: ' + JSON.stringify(wm));
    await shot('v175-win', true);
    await p.waitForSelector('#pick.on', { timeout: 3000 });
    const wt = Date.now() - t0;
    check(wt >= 1000 && wt < 2600 && await p.locator('#fight .wstamp, #win-tally').count() === 0, W + ' px v1.75.0 then the rewards, about 1.2 s at Normal: ' + wt + ' ms');
    // A tap skips to the rewards (a boss: Boss down!).
    await vset(`s.phase = 'fight'; Dice.startFight(s, 'golem', 0, false, false); const f = s.fight; f.hp = 3; f.block = 0; f.guard = 0; f.traits = []; f.dice = [{ v: 6, on: -1 }, { v: 2, on: -1 }];`);
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${sword}"]`);
    await p.waitForSelector('#fight .wstamp', { timeout: 2000 });
    const boss = await p.textContent('#fight .wstamp');
    const fo = await box('#fight .foe'), t1 = Date.now(); if (W === 320) await p.touchscreen.tap(fo.l + 20, fo.t + 20); else await p.mouse.click(fo.l + 20, fo.t + 20); await p.waitForSelector('#dd[data-screen="pick"], #dd[data-screen="path"], #dd[data-screen="over"]', { timeout: 1500 });
    check(boss === 'Boss down!' && Date.now() - t1 < 900, W + ' px v1.75.0 a boss: "Boss down!"; a tap skips to the rewards (' + (Date.now() - t1) + ' ms)');
    // Speed Off: straight to the rewards, no stamp.
    await speed('off');
    await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, false, false); const f = s.fight; f.hp = 3; f.block = 0; f.guard = 0; f.traits = []; f.dice = [{ v: 6, on: -1 }, { v: 2, on: -1 }];`);
    await tapc('#tray .die[data-d="0"]'); await tapc(`#gear .eq[data-c="${sword}"]`);
    check(await p.getAttribute('#dd', 'data-screen') === 'pick' && await p.locator('#fight .wstamp').count() === 0, W + ' px v1.75.0 Speed Off: no win moment, the rewards at once');
    // The Mage: Aura on the bar, Mana a chip.
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await start('RMO-48213');
    await vset(`const f = s.fight; f.aura = 5; f.mana = 3; f.shock = 2; s.hp = 17; s.maxHp = 20;`);
    const mg = await p.evaluate(() => ({ a: document.getElementById('me-block').getAttribute('aria-label'), aura: document.getElementById('me-block').classList.contains('aura') && document.getElementById('me-blk').classList.contains('aura'), chips: [...document.querySelectorAll('#me-fx .st-chip')].map((e) => e.textContent) }));
    check(/^Aura 5 of/.test(mg.a) && mg.aura && mg.chips[0] === 'Mana 3/15' && mg.chips.includes('Shock 2') && await sw() <= W, W + ' px v1.75.0 the Mage: Aura 5 on the bar, Mana and Shock chips: ' + JSON.stringify(mg));
    // The Druid: Ripe Grove (x2 ready, the preview, 12/12). v1.77.0 belt items: Shift Step and Sudden Grove+ on the
    // belt after Herbs (no gear slot), with the Sly Die and the Flip Coin in the middle (the fullest kit row): 44 px, one line.
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await start('RHB-48213');
    await vset(`s.wmod = ['ripe']; s.arts = ['sly']; s.gifts = ['flip']; s.belt = [{ id: 'shiftstep', up: false }, { id: 'suddengrove', up: true }]; const f = s.fight; f.hp = f.max = 40; f.block = f.guard = 0; f.traits = []; f.dice = [{ v: 6, on: -1 }, { v: 2, on: -1 }, { v: 3, on: -1 }, { v: 1, on: -1 }];`);
    const bk = await p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect(), kb = document.getElementById('me-kbelt');
      const items = [document.getElementById('me-bag'), ...document.querySelectorAll('#me-use button'), ...kb.querySelectorAll('button'), ...[...kb.querySelectorAll('.bslot')].filter((e) => getComputedStyle(e).display !== 'none')];
      return { ids: [...kb.querySelectorAll('button')].map((e) => e.dataset.item || (e.dataset.herb ? 'herb' : '?')), tags: [...kb.querySelectorAll('[data-item] .usetag')].map((e) => e.textContent), slots: kb.querySelectorAll('.bslot').length,
        a: kb.querySelector('[data-item="shiftstep"]').getAttribute('aria-label'), b: kb.querySelector('[data-item="suddengrove"]').getAttribute('aria-label'), gear: window.__dice.get().gear.map((g) => g.id).join(','),
        sizes: items.map((e) => Math.round(r(e).width) + 'x' + Math.round(r(e).height)), tops: new Set(items.map((e) => Math.round(r(e).top + r(e).height / 2))).size, right: Math.max(...items.map((e) => r(e).right)) };
    });
    check(bk.ids.join() === 'herb,shiftstep,suddengrove' && bk.tags.join() === '1\u00d7,+' && bk.slots === 0 && !/shiftstep|suddengrove/.test(bk.gear), W + ' px v1.77.0 the belt: Herbs, Shift Step 1x, Sudden Grove+ (no empty slot, not in the gear): ' + JSON.stringify(bk.ids) + ' ' + bk.tags);
    check(bk.sizes.every((x) => x === '44x44') && bk.tops === 1 && bk.right <= W && await sw() <= W, W + ' px v1.77.0 the fullest kit row (bag, Sly, Flip, Herbs + 2 belt items): 44x44 each, one line, fits: ' + JSON.stringify(bk));
    check(/^Shift Step, belt item, once a fight: Grove resting: end the rest now\. Grove open: add 4 to it\. Now: Grove \+4\. Tap to use\.$/.test(bk.a) && /^Sudden Grove\+, belt item, once a fight: The Grove fills now: transform, block 4\. Tap to use\.$/.test(bk.b), W + ' px v1.77.0 belt item labels say what they do now: ' + bk.a + ' | ' + bk.b);
    check((await p.textContent('#gear .eq[data-c="0"] .x2')) === '\u00d72 ready', W + ' px v1.75.0 the Grove card: x2 ready');
    await tapc('#tray .die[data-d="0"]');
    const gpv = await p.textContent('#gear .eq[data-c="0"] .pv');
    check(gpv === 'Grove: add 6 \u00d72 = 12. At 12: the Bear', W + ' px v1.75.0 preview: "' + gpv + '"');
    await tapc('#gear .eq[data-c="0"]');
    const g12 = await p.textContent('#gear .eq[data-c="0"] .gnum'), x2u = await p.textContent('#gear .eq[data-c="0"] .x2');
    await p.waitForTimeout(700);
    const gr = await p.textContent('#gear .eq[data-c="0"] .gnum');
    check(g12 === '12/12' && x2u === '\u00d72 used' && /^Rests \d/.test(gr), W + ' px v1.75.0 Ripe Grove: the count reads 12/12, then ' + gr + '; x2 used');
    // Resting: Shift Step says it ends the rest; Sudden Grove is off (needs the Grove open) and a tap says so.
    const rs = await p.evaluate(() => ({ a: document.querySelector('#me-kbelt [data-item="shiftstep"]').getAttribute('aria-label'), off: document.querySelector('#me-kbelt [data-item="suddengrove"]').classList.contains('off') }));
    check(/Now: ends the rest, the Grove opens\. Tap to use\.$/.test(rs.a) && rs.off, W + ' px v1.77.0 resting: Shift Step "ends the rest", Sudden Grove off: ' + JSON.stringify(rs));
    await tapc('#me-kbelt [data-item="suddengrove"]');
    check(/^Sudden Grove needs the Grove open/.test(await p.textContent('#msg')) && (await VS()).fight.bu == null, W + ' px v1.77.0 Sudden Grove while resting: refused, not used');
    await tapc('#me-kbelt [data-item="shiftstep"]');
    const st = await VS(), used = await p.evaluate(() => ({ c: document.querySelector('#me-kbelt [data-item="shiftstep"]').className, t: document.querySelector('#me-kbelt [data-item="shiftstep"] .usetag').textContent, f: document.activeElement && document.activeElement.dataset.item }));
    check(st.fight.bu.shiftstep && !(st.fight.restTo >= st.fight.turn) && /^Shift Step! The Grove is open again\./.test(await p.textContent('#msg')) && /used/.test(used.c) && used.t === 'used' && st.fight.dice.filter((x) => x.on >= 0).length === 1, W + ' px v1.77.0 Shift Step tapped: the rest ends, no die used, tag "used": ' + JSON.stringify(used));
    await tapc('#me-kbelt [data-item="shiftstep"]');
    check(/^Shift Step: used this fight\./.test(await p.textContent('#msg')), W + ' px v1.77.0 Shift Step: once a fight');
    await tapc('#me-kbelt [data-item="suddengrove"]');
    const sg = await VS();
    check(sg.fight.forms === 2 && sg.fight.bu.suddengrove && /^Sudden Grove\+! Grove \+12: 12 of 12\. You are the Bear!/.test(await p.textContent('#msg')), W + ' px v1.77.0 Sudden Grove+: the Grove fills, a 2nd transform: ' + await p.textContent('#msg'));
    await shot('v176-belt');
    // An old save with a Shift Step+ card on the map: it moves to the belt (the slot is free), a toast says so, the map bag shows it.
    await vset(`s.belt = []; s.gear.push({ id: 'shiftstep', up: true }); s.order = null; s.phase = 'map'; s.fight = null;`);
    const cv = await p.evaluate(() => ({ t: document.getElementById('toast').textContent, s: window.__dice.get(), bag: document.getElementById('map-bag').textContent }));
    check(cv.t === 'Shift Step+: a belt item now. Tap it in a fight, once a fight. Its card slot is free.' && !cv.s.gear.some((g) => g.id === 'shiftstep') && JSON.stringify(cv.s.belt) === '[{"id":"shiftstep","up":true}]' && /Shift Step\+/.test(cv.bag) && await sw() <= W, W + ' px v1.77.0 an old save: Shift Step+ card -> the belt, toast, map bag: ' + cv.t);
    // The offer view: a belt item pick and its + (a 2nd pick) show the belt tag, no die strip; taking one keeps the gear.
    await vset(`s.phase = 'reward'; s.won = null; s.offer = [{ t: 'item', id: 'suddengrove', up: true }, { t: 'itemup', id: 'shiftstep' }];`);
    const of = await p.evaluate(() => [...document.querySelectorAll('#picks .pick')].map((e) => ({ k: e.querySelector('.kind').textContent, n: e.querySelector('b').textContent, h: (e.querySelector('.hints') || {}).textContent, d: !!e.querySelector('.hdice'), r: Math.round(e.getBoundingClientRect().right) })));
    check(of.length === 2 && of[0].k === 'Rare belt item' && of[0].n === 'Sudden Grove+' && of[1].k === 'Upgrade' && of[1].n === 'Shift Step+' && of.every((x) => x.h === 'Belt: no slot, no die' && !x.d && x.r <= W) && await sw() <= W, W + ' px v1.77.0 belt item offers: kind, name, belt tag, no die strip: ' + JSON.stringify(of));
    const g0 = (await VS()).gear.length;
    await tapc('#picks .pick[data-i="0"]'); if (await p.isVisible('#take')) await tapc('#take');
    await p.waitForTimeout(300);
    const tk = await VS();
    check(tk.gear.length === g0 && tk.belt.some((b) => b.id === 'suddengrove' && b.up), W + ' px v1.77.0 taking a belt item: on the belt, gear unchanged: ' + JSON.stringify(tk.belt));
    await cx.close();
  }
  });
  sec('fightfx', async (SEC_W) => {
  // ---- v1.68.0 fight effects at 390 and 320: ink stamps, the foe turn step by step, skip, Speed Fast / Off, reduced motion ----
  const SHFX = process.env.FXSHOTS || '';
  if (SHFX) fs.mkdirSync(SHFX, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const shot = async (name) => { if (SHFX) await p.screenshot({ path: path.join(SHFX, name + '-' + W + '.png'), fullPage: true }); };
    const speed = (v) => p.evaluate((x) => localStorage.setItem('og.dice.speed.v1', x), v);
    const busy = () => p.evaluate(() => document.getElementById('fight').classList.contains('pf-busy'));
    const myHp = () => p.evaluate(() => +document.querySelector('#me-hp b').textContent);
    const set = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#fight.on'); };
    const rat = `delete s.gear[0].dn; const f = s.fight; f.foe = 'rat'; f.step = 0; f.stun = false; f.burn = 0; f.block = 0; f.hp = f.max = f.turnHp = 60; f.pBlock = 3; s.hp = 30; s.maxHp = 40; f.dice.forEach((x) => { x.on = -1; }); f.uses = {};`;
    const endWait = async () => { const t0 = Date.now(); await p.click('#end'); await p.waitForFunction(() => !document.getElementById('fight').classList.contains('pf-busy'), null, { timeout: 5000 }); return Date.now() - t0; };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'normal'); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.click('#go'); await p.waitForSelector('#fight.on');
    // The Pause screen: Fight speed Normal (default) / Fast / Off, kept.
    await p.click('#pause');
    check(await p.getAttribute('#pz-speed [data-speed="normal"]', 'aria-pressed') === 'true', W + ' px fx: Pause shows Fight speed, Normal on');
    await p.click('#pz-speed [data-speed="fast"]');
    check(await p.evaluate(() => localStorage.getItem('og.dice.speed.v1')) === 'fast' && await p.getAttribute('#pz-speed [data-speed="fast"]', 'aria-pressed') === 'true', W + ' px fx: Fast is saved and lit');
    await p.click('#pz-speed [data-speed="normal"]'); await p.click('#resume');
    // Your hit: an ink stamp, no wait (the next die lifts at once).
    const sw = await p.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'sword'));
    await set(rat + ` f.dice[0].v = 5; f.dice[1].v = 2;`);
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${sw}"]`);
    await p.click('#tray .die[data-d="1"]');
    const h1 = await p.evaluate(() => ({ st: [...document.querySelectorAll('.dd-float.pf-stamp.hurt')].map((e) => e.textContent), lift: document.querySelectorAll('#tray .die.lift').length }));
    check(h1.st.includes('\u22125') && h1.lift === 1, W + ' px fx: your hit stamps \u22125 and the next die lifts at once: ' + JSON.stringify(h1));
    // v1.166.0 hit-stop: a 5 holds the knocked pose 40 ms (280 + 40), and the backdrop bits hold with it.
    const hsd = await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.id === 'foe-art').map((a) => a.effect.getTiming().duration));
    // v1.166.0 the fight backdrop: floor 1's place behind the foe row, under every word, no taps.
    const fb = await p.evaluate(() => {
      const e = document.querySelector('#fight .foe > .fbg'), row = document.querySelector('#fight .foe'); row.scrollIntoView({ block: 'center' }); const r = e && e.getBoundingClientRect(), q = row.getBoundingClientRect();
      const on = (id) => { const t = document.getElementById(id).getBoundingClientRect(), h = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return !!h && !h.closest('.fbg'); };
      return { here: !!e, floor: e && e.dataset.floor, kind: e && e.dataset.kind, bits: e ? e.querySelectorAll('.fb').length : 0, pe: e && getComputedStyle(e).pointerEvents, first: row.firstElementChild === e,
        wide: r && Math.round(r.width - q.width), tall: r && Math.round(r.height - q.height), top: on('foe-name') && on('intent') && on('foe-hpbox') && on('foe-art'), sw: document.documentElement.scrollWidth <= innerWidth };
    });
    check(fb.here && fb.first && fb.floor === '1' && fb.kind === 'leaf' && fb.bits === 5 && fb.pe === 'none' && fb.wide === 16 && fb.tall === 0 && fb.top && fb.sw, W + ' px backdrop: floor 1 (leaf, 5 bits) behind the foe row, words on top, no taps, no sideways scroll: ' + JSON.stringify(fb));
    const fbb = await p.evaluate(() => {
      const s = window.__dice.get(), was = [s.floor, s.fight.foe]; s.floor = 3; s.fight.foe = 'king'; dispatchEvent(new Event('resize'));
      const e = document.querySelector('#fight .fbg'), o = { boss: e.classList.contains('boss'), kind: e.dataset.kind, bits: e.querySelectorAll('.fb').length, one: document.querySelectorAll('.fbg').length };
      s.floor = was[0]; s.fight.foe = was[1]; dispatchEvent(new Event('resize')); o.back = e.dataset.floor === '1' && !e.classList.contains('boss'); return o;
    });
    check(fbb.boss && fbb.kind === 'ember' && fbb.bits === 8 && fbb.one === 1 && fbb.back, W + ' px backdrop: a floor 3 boss gets the boss look (ember, 8 bits), one backdrop, and back: ' + JSON.stringify(fbb));
    await p.waitForTimeout(250); await shot('fx-1-hit');
    const hs1 = await p.evaluate((d) => ({ d, hold: +(document.querySelector('#fight .fbg') || { dataset: {} }).dataset.held > 0 }), hsd);
    check(hs1.d.includes(320) && hs1.hold, W + ' px fx: hit-stop 40 ms on a 5, the backdrop holds: ' + JSON.stringify(hs1));
    // Foe Guard first: grey "4 guard", then only the rest.
    await p.waitForTimeout(900);
    await set(rat + ` f.block = 4; f.dice[0].v = 6;`);
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${sw}"]`);
    await p.waitForTimeout(450);
    const g = await p.evaluate(() => ({ g: [...document.querySelectorAll('.dd-float.guard')].map((e) => e.textContent), s: !!document.querySelector('.dd-float.guard s'), h: [...document.querySelectorAll('.dd-float.hurt')].map((e) => e.textContent) }));
    check(g.g.includes('4 guard') && g.s && g.h.includes('\u22122'), W + ' px fx: foe Guard soaks first (4 struck through), then \u22122: ' + JSON.stringify(g));
    await shot('fx-4-guard');
    // A new status: a pencil ring and a pulse (Hammer 6: the foe is Weak).
    await p.waitForTimeout(900);
    await set(rat + ` s.gear.push({ id: 'hammer', up: false }); f.dice[0].v = 6;`);
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${await p.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
    await p.waitForTimeout(500);
    check(await p.evaluate(() => !!document.querySelector('#foe-fx .fweak.pf-new')), W + ' px fx: a new Weak mark gets the pencil ring');
    await shot('fx-6-status');
    // A big hit: a big stamp and a banner (v1.161.0: Bomb 15, +3 mark, doubled = 36).
    await p.waitForTimeout(1200);
    await set(rat + ` s.gear.push({ id: 'bomb', up: false }); f.dice[0].v = 6; f.mark = 3; f.markX = true;`);
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${await p.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
    await p.waitForTimeout(350);
    const bg = await p.evaluate(() => ({ big: [...document.querySelectorAll('.dd-float.big')].map((e) => e.textContent), ban: !!document.querySelector('.pf-banner') }));
    check(bg.big.includes('\u221236') && bg.ban, W + ' px fx: a hit of 36 gets a big stamp and the banner: ' + JSON.stringify(bg));
    const hs2 = await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.id === 'foe-art').map((a) => a.effect.getTiming().duration));
    check(hs2.includes(460), W + ' px fx: hit-stop 120 ms on a 36 (340 + 120): ' + JSON.stringify(hs2));
    await shot('fx-7-big');
    // Heal: a green +3 and a green ghost.
    await p.waitForTimeout(1200);
    await set(rat + ` s.hp = 10; s.gear.push({ id: 'herbs', up: false }); f.dice[0].v = 6;`);
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${await p.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
    await p.waitForTimeout(200);
    check(await p.evaluate(() => document.getElementById('me-hpbox').classList.contains('pf-heal') && [...document.querySelectorAll('.dd-float.heal')].some((e) => e.textContent === '+3')), W + ' px fx: heal stamps +3, the ghost goes green');
    await shot('fx-5-heal');
    // The foe turn at Normal: input waits, the bar steps down from 30, block first, then the rest; it ends by itself.
    await p.waitForTimeout(1200);
    await set(rat + ' f.fweak = 2; f.pBlock = 2;');   // v1.92.0: a Weak foe hits 30% less: Bite 5 -> 3, 2 blocked, -1
    // v1.166.0: note each element animated from here (the tell is 240 ms; a slow machine could miss it in getAnimations).
    await p.evaluate(() => { window.__anim = []; const a0 = Element.prototype.animate; Element.prototype.animate = function () { window.__anim.push(this.id); return a0.apply(this, arguments); }; });
    await p.click('#end');
    const b0 = { busy: await busy(), hp: await myHp() };
    check(b0.busy && b0.hp === 30, W + ' px fx: the foe turn plays (input waits), your health still shows 30: ' + JSON.stringify(b0));
    // v1.166.0 the tell: the foe's next-move chip flashes as it winds up.
    await p.waitForFunction(() => window.__anim.includes('foe-art'), null, { timeout: 3000 }).catch(() => {});
    check(await p.evaluate(() => window.__anim.includes('intent')), W + ' px fx: the next-move chip flashes before the foe hits (the tell)');
    await p.waitForTimeout(560);
    const mid = await p.evaluate(() => {
      const r = (e) => e && e.getBoundingClientRect(), b = r(document.querySelector('.dd-float.block')), h = r(document.querySelector('.dd-float.hurt'));
      return { b: [...document.querySelectorAll('.dd-float.block')].map((e) => e.textContent), h: [...document.querySelectorAll('.dd-float.hurt')].map((e) => e.textContent),
        apart: !!b && !!h && (b.right <= h.left || h.right <= b.left || b.bottom <= h.top || h.bottom <= b.top) };
    });
    check(mid.b.includes('2 blocked') && mid.h.includes('\u22121'), W + ' px fx: "2 blocked" first, then only \u22121 (Weak Bite 3): ' + JSON.stringify(mid));
    check(mid.apart, W + ' px fx: the "blocked" stamp and the hurt stamp do not overlap (v1.166.0)');
    await shot('fx-3-block');
    await p.waitForFunction(() => !document.getElementById('fight').classList.contains('pf-busy'), null, { timeout: 5000 });
    check(await myHp() === 29, W + ' px fx: the foe turn ends by itself at 29 health');
    // Skip: a tap jumps to the end and does not lift a die; the next tap does.
    await p.waitForTimeout(600);
    await set(rat + ' f.fweak = 2; f.pBlock = 2;');
    const d0 = await p.locator('#tray .die[data-d="0"]').boundingBox();
    await p.click('#end'); await p.waitForTimeout(80);
    check(await busy(), W + ' px fx: the foe turn is playing');
    if (W === 320) await p.touchscreen.tap(d0.x + d0.width / 2, d0.y + d0.height / 2); else await p.mouse.click(d0.x + d0.width / 2, d0.y + d0.height / 2);   // no wait for the page to settle
    const sk = { busy: await busy(), lift: await p.evaluate(() => document.querySelectorAll('#tray .die.lift').length), hp: await myHp() };
    check(!sk.busy && sk.lift === 0 && sk.hp === 29, W + ' px fx: a tap skips to the end and places nothing: ' + JSON.stringify(sk));
    await p.click('#tray .die[data-d="0"]');
    check(await p.evaluate(() => document.querySelectorAll('#tray .die.lift').length) === 1, W + ' px fx: the next tap lifts the die');
    await set(rat);
    const tb = await p.evaluate(() => window.__dice.get().fight.turn);
    await p.focus('#end'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
    check(await busy(), W + ' px fx: Enter on End turn starts the foe turn');
    await p.keyboard.press('Space');
    const spc = { busy: await busy(), hp: await myHp(), want: await p.evaluate(() => window.__dice.get().hp), turn: await p.evaluate(() => window.__dice.get().fight.turn), tb };
    check(!spc.busy && spc.hp === spc.want && spc.turn === tb + 1, W + ' px fx: Space skips to the end (and does not press End turn again): ' + JSON.stringify(spc));
    // Burn tick: a small stamp at the start of the foe turn.
    await set(rat + ` f.burn = 3;`);
    await p.click('#end'); await p.waitForTimeout(150);
    check(await p.evaluate(() => [...document.querySelectorAll('.dd-float.small')].some((e) => e.textContent === '\u22123')), W + ' px fx: burn ticks with a small \u22123');
    await shot('fx-6b-burn');
    await p.keyboard.press('Escape');
    // Fast: about half as long.
    await set(rat); const tn = await endWait();
    await speed('fast'); await set(rat); const tf = await endWait();
    check(tf < tn * 0.8, W + ' px fx: Fast plays the foe turn in about half the time: ' + tf + ' ms vs ' + tn + ' ms');
    // Off and reduced motion: no wait at all, the next tap lands.
    for (const mode of ['off', 'reduced']) {
      if (mode === 'off') await speed('off'); else { await speed('normal'); await p.emulateMedia({ reducedMotion: 'reduce' }); }
      await set(rat);
      await p.click('#end');
      const o = { busy: await busy(), hp: await myHp(), want: await p.evaluate(() => window.__dice.get().hp) };
      await p.click('#tray .die[data-d="0"]');
      o.lift = await p.evaluate(() => document.querySelectorAll('#tray .die.lift').length);
      o.moving = await p.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && (a.effect.target.id === 'foe-art' || a.effect.target.id === 'fight' || a.effect.target.id === 'pf-edge')).length);
      check(!o.busy && o.hp === o.want && o.lift === 1 && !o.moving, W + ' px fx: ' + (mode === 'off' ? 'Speed Off' : 'reduced motion') + ' adds no wait and no motion: ' + JSON.stringify(o));
      // v1.166.0 the backdrop stands still: its bits do not move, and stay seen.
      const st = await p.evaluate(() => { const b = [...document.querySelectorAll('#fight .fbg .fb')]; return { n: b.length, anim: b.filter((e) => e.getAnimations().length).length, seen: b.every((e) => +getComputedStyle(e).opacity > 0.3) }; });
      check(st.n > 0 && st.anim === 0 && st.seen, W + ' px backdrop: ' + mode + ': the bits stand still and stay seen: ' + JSON.stringify(st));
      if (mode === 'reduced') { await shot('fx-10-reduced'); await p.emulateMedia({ reducedMotion: 'no-preference' }); }
    }
    // A full fight at Normal still finishes (each foe turn ends by itself).
    await speed('normal');
    await set(`const f = s.fight; f.hp = f.turnHp = 14; s.hp = s.maxHp;`);
    for (let t = 0; t < 30 && await fighting(p); t++) {

      await playFight(p, 1);
      await p.waitForFunction(() => !document.getElementById('fight').classList.contains('pf-busy'), null, { timeout: 5000 });
    }
    const ph = await p.evaluate(() => window.__dice.get().phase);
    check(ph === 'reward' || ph === 'over' || ph === 'event' || ph === 'map', W + ' px fx: a full fight at Normal finishes: ' + ph);
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= W, W + ' px fx: nothing spills sideways');
    await cx.close();
  }
  });

  sec('uifix', async (SEC_W) => {
  // ---- v1.69.0 at 390 and 320 (phone feedback): artifacts + Trail Gifts on one row, Boss under the portrait (a boss with
  // 5 marks in 2 rows), the Flip Coin tag as the flip spot (tap, drop, keyboard; then it rests 1 turn), the notch
  // screen's card list, a quest done by a card after the quest item (the reward shows, no reload), the Short text
  // switch by Pause, the path pick with Short text on ----
  const SHU = process.env.SHOTSUI || '';
  if (SHU) fs.mkdirSync(SHU, { recursive: true });
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    const errs = [];
    p.on('pageerror', (e) => { errors.push(String(e)); errs.push(String(e)); }); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (!SHU) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(SHU, name + '-' + W + '.png') }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const VS = () => p.evaluate(() => window.__dice.get());
    const box = (sel) => p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height), w: Math.round(r.width) }; });
    const flipOk = (st) => st.fight.dice.findIndex((x) => x.on < 0 && !x.stuck && x.v * 2 !== 7);
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.short.v1', '0'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // 1-2. A floor 2 boss with 5 marks, an artifact and the Flip Coin.
    await vset(`s.floor = 2; s.cleared = [[], [], []]; s.path = [[], [], []]; s.at = Dice.mapOf(s).boss; s.path[1] = [s.at]; Dice.startFight(s, 'golem', 0, false, false); s.fight.traits = ['oddeven', 'grows', 'thick']; s.fight.guard = 1; s.fight.crown = true; s.arts = ['brace']; s.gifts = ['flip']; s.hp = s.maxHp = 300; s.fight.dice = [{ v: 2, on: -1 }, { v: 3, on: -1 }, { v: 6, on: -1 }, { v: 1, on: -1 }];`);
    const ar = await box('#me-bag'), gf = await box('#me-kbelt'), us = await box('#me-use'), fi = await box('#fight');
    check(Math.abs((ar.t + ar.b) / 2 - (gf.t + gf.b) / 2) < 4 && ar.r < us.l && us.r < gf.l && fi.r - gf.r < 4, W + ' px v1.75.0 bag left, use-now middle, belt right on one row: ' + JSON.stringify([ar, us, gf]));

    const art = await box('#foe-art'), wh = await box('#foe-where'), mk = await p.$$eval('#foe-marks .fmark', (a) => a.map((e) => Math.round(e.getBoundingClientRect().top)));
    check((await p.textContent('#foe-where')) === 'Boss' && wh.t >= art.b && wh.l >= art.l - 2 && wh.r <= art.r + 2, W + ' px v1.69.0 Boss sits under the portrait');
    const f3 = await p.evaluate(() => document.getElementById('dd').classList.contains('fit3'));   // v1.168.2 fit3: the health numbers share the name line
    check(mk.length === 5 && new Set(mk).size <= (f3 ? 3 : 2), W + ' px v1.69.0 a boss with 5 marks: ' + new Set(mk).size + ' rows of marks' + (f3 ? ' (fit3)' : ''));
    check(await sw() <= W, W + ' px v1.69.0 the boss fight fits');
    await shot('uifix-fight');
    // 3. Flip Coin: no tray slot; a lifted die lights the tag; a tap flips; then it rests 1 turn.
    check(await p.locator('#tray .flipslot').count() === 0 && await p.locator('#me-use .flipslot.target').count() === 0, W + ' px v1.69.0 no Flip slot in the tray; the tag is not lit with no die lifted');
    await p.click('#tray .die[data-d="0"]');
    check(await p.locator('#me-use .flipslot.target').count() === 1 && /turn the 2 over \(it becomes a 5\)/.test(await p.getAttribute('#me-use .flipslot', 'aria-label')), W + ' px v1.69.0 a lifted die lights the Flip Coin tag (its label says what it does)');
    await shot('uifix-flip-lit');
    await p.click('#me-use .flipslot'); await p.waitForTimeout(200);
    check((await VS()).fight.dice[0].v === 5 && /the 2 is now a 5/.test(await p.textContent('#msg')) && await p.locator('#me-use .flipslot.used').count() === 1, W + ' px v1.69.0 a tap on the tag flips the die; the tag greys');
    await p.click('#tray .die[data-d="1"]'); await p.click('#me-use .flipslot'); await p.waitForTimeout(150);
    check((await VS()).fight.dice[1].v === 3 && /used this turn/.test(await p.textContent('#msg')), W + ' px v1.69.0 a second flip this turn: no');
    await p.click('#tray .die[data-d="1"]');   // put it down
    // With no die lifted the tag still opens the gift sheet.
    await p.click('#me-use .flipslot'); await p.waitForTimeout(150);
    check(await p.isVisible('#asheet') && /Flip Coin/.test(await p.textContent('#asheet')) && /rests 1 turn/.test(await p.textContent('#asheet')), W + ' px v1.69.0 no die lifted: the tag opens the gift sheet (new text)');
    await p.click('#ash-close'); await p.waitForTimeout(100);
    await tapc('#end'); await p.waitForTimeout(500);
    let st = await VS();
    const d1 = flipOk(st);
    await p.click(`#tray .die[data-d="${d1}"]`);
    check(await p.locator('#me-use .flipslot.used').count() === 1 && await p.locator('#me-use .flipslot.target').count() === 0, W + ' px v1.69.0 the next turn the coin rests (greyed, not lit)');
    const v1 = (await VS()).fight.dice[d1].v;
    await p.click('#me-use .flipslot'); await p.waitForTimeout(150);
    check((await VS()).fight.dice[d1].v === v1 && /rests this turn/.test(await p.textContent('#msg')), W + ' px v1.69.0 a flip on the rest turn: no, it says why');
    await p.click(`#tray .die[data-d="${d1}"]`);
    await tapc('#end'); await p.waitForTimeout(500);
    // The turn after: back. Keyboard: Enter on a die, then Enter on the tag.
    st = await VS();
    const d2 = flipOk(st), v2 = st.fight.dice[d2].v;
    await p.focus(`#tray .die[data-d="${d2}"]`); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    await p.focus('#me-use .flipslot'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    check((await VS()).fight.dice[d2].v === 7 - v2 && await p.evaluate(() => !!document.activeElement && document.activeElement.matches('#me-use .flipslot')), W + ' px v1.69.0 two turns on it is back: keyboard Enter on a die, then on the tag, flips it (focus stays on the tag)');
    // Drop a die on the tag (mouse; 390 only, the 320 page is touch).
    if (W === 390) {
      await tapc('#end'); await p.waitForTimeout(500); await tapc('#end'); await p.waitForTimeout(500);
      st = await VS();
      const d3 = flipOk(st), v3 = st.fight.dice[d3].v;
      await drag(p, `#tray .die[data-d="${d3}"]`, '#me-use .flipslot'); await p.waitForTimeout(250);
      check((await VS()).fight.dice[d3].v === 7 - v3, W + ' px v1.69.0 a die dropped on the Flip Coin tag flips');
    }
    // 6. The Short text switch by Pause: same setting as the Pause row; fits at 320.
    const ss = await box('#st-short'), pz = await box('#pause'), cd = await box('#st-code');
    check(await p.isVisible('#st-short') && ss.w >= 40 && ss.r <= pz.l && cd.r <= ss.l && (await p.getAttribute('#st-short', 'aria-pressed')) === 'false', W + ' px v1.69.0 a square Short text switch by Pause (off), clear of the code');
    await tapc('#st-short'); await p.waitForTimeout(150);
    const on = await p.evaluate(() => ({ a: document.getElementById('st-short').getAttribute('aria-pressed'), c: document.getElementById('dd').classList.contains('short'), ls: localStorage.getItem('og.dice.short.v1'), bw: getComputedStyle(document.getElementById('st-short')).borderTopWidth }));
    check(on.a === 'true' && on.c && on.ls === '1' && on.bw === '2px', W + ' px v1.69.0 the switch turns Short text on (saved, dark border): ' + JSON.stringify(on));
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    check((await p.textContent('#pz-short')) === 'Short text: on', W + ' px v1.69.0 the Pause row shows the same setting');
    await tapc('#pz-short'); await tapc('#resume'); await p.waitForTimeout(150);
    check((await p.getAttribute('#st-short', 'aria-pressed')) === 'false', W + ' px v1.69.0 the Pause row turns it off, the switch follows');
    check(await sw() <= W, W + ' px v1.69.0 the status row with the switch fits');
    // 5. A quest done by a card after the quest item: the reward shows with no reload (it froze on the fight).
    await vset(`s.gifts = []; s.arts = []; s.floor = 1; Dice.startFight(s, 'rat', 0, false, false); s.quests = { kindle: 8 }; s.gear.push({ id: 'hammer', up: false }); s.order = null; const f = s.fight; f.traits = []; f.guard = 0; f.block = 0; f.hp = 1; f.dice = [{ v: 6, on: -1 }];`);
    const e0 = errs.length, gear = (await VS()).gear, hi = gear.findIndex((g) => g.id === 'hammer');
    check(hi > gear.findIndex((g) => g.id === 'torch'), W + ' px v1.69.0 the hammer sits after the Torch');
    await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${hi}"]`);
    await p.waitForSelector('#pick.on', { timeout: 3000 }).catch(() => {});
    check(await p.isVisible('#pick.on') && /Quest done/.test(await p.textContent('#pk-banner')) && /Quest done: the Torch/.test(await p.textContent('#toast')) && errs.length === e0, W + ' px v1.69.0 a quest done by a card after its item: the reward shows at once, no page error' + (errs.length > e0 ? ': ' + errs.slice(e0).join(' | ') : ''));
    await cx.close().catch(() => {});
  }
  for (const W of SEC_W) {
    const opts = { viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 };
    const cx = await browser.newContext(opts), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (!SHU) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(SHU, name + '-' + W + '.png') }); };
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForTimeout(300); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.short.v1', '1'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0 })); localStorage.removeItem('og.dice.meta.v1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
    // 7. The floor 1 boss beaten with Short text on: the path pick's texts wrap, nothing cut.
    await vset(`delete s.gear[0].dn; s.gear[0].up = false; s.xp = 5; s.xpN = 0; s.at = Dice.mapOf(s).boss; Dice.startFight(s, 'toad', 0, false, false); s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = 1; s.fight.burn = 1;`);
    await tapc('#end'); await p.waitForSelector('#pick.on'); await p.waitForTimeout(200);
    const pc = await p.$$eval('#picks .pick.path', (a) => a.map((b) => { const r = b.getBoundingClientRect(), ts = [...b.querySelectorAll(':scope > span > span')]; return { r: Math.round(r.right), n: ts.length, cut: ts.some((t) => t.scrollWidth > t.clientWidth + 1), ws: ts.every((t) => getComputedStyle(t).whiteSpace === 'normal'), full: ts.every((t) => /\.$/.test(t.textContent)), pp: (b.querySelector('.pp') || {}).textContent }; }));
    check(pc.length === 2 && pc.every((c) => c.r <= W && c.n === 2 && !c.cut && c.ws && c.full), W + ' px v1.69.0 Short text on: both path cards fit and their text (+ and ++) wraps in full: ' + JSON.stringify(pc));
    check(pc.length === 2 && pc[0].pp === '++ at 17 XP: A 2nd die a turn: deal it \u22121.' && pc[1].pp === '++ at 17 XP: A 6 deals 2 more.', W + ' px v1.72.0 Short text on: the floor 1 boss path pick shows each ++ in full: ' + JSON.stringify(pc.map((c) => c.pp)));
    check(await sw() <= W, W + ' px v1.69.0 the path pick with Short text fits');
    await shot('uifix-path-short');
    // 4. The notch screen: an elite won, Notch a card, a notch picked: each card's name across the card, text under it.
    await tapc('#picks .pick.path[data-path="A"]'); await tapc('#take'); await p.waitForTimeout(250);
    if (await p.isVisible('#pick.on')) { await tapc('#pass'); await p.waitForTimeout(250); }
    await vset(`s.phase = 'fight'; Dice.startFight(s, 'rat', 0, true, false); s.fight.elite = true; s.fight.traits = []; s.fight.guard = 0; s.fight.block = 0; s.fight.hp = 1; s.fight.burn = 1;`);
    await tapc('#end'); await p.waitForSelector('#pick.on');
    await tapc('#picks .pick[data-i="2"]'); await tapc('#take'); await p.waitForTimeout(250);
    await vset(`s.gear.push({ id: 'hammer', up: true }, { id: 'daggers', up: false }); s.order = null; s.gear[1].n = 'spark'; s.nOffer.list = ['wide', 'deep', 'glass'];`);
    await tapc('#picks .notchpick[data-i="0"]'); await p.waitForTimeout(150);
    const cards = await p.$$eval('#drop-list .eq.gcard', (a) => a.map((e) => { const b = e.querySelector('.eq-h b'), q = e.querySelector('p'), nd = e.querySelector('.need'), bb = b.getBoundingClientRect(), qq = q.getBoundingClientRect(), nn = nd.getBoundingClientRect(); return { n: b.textContent, bw: Math.round(bb.width), under: qq.top >= nn.bottom - 1 }; }));
    check(cards.length === 6 && cards.every((c) => c.bw > 40 && c.under), W + ' px v1.69.0 the notch screen: each card name across the card, its text under the number box: ' + JSON.stringify(cards.map((c) => c.n + ':' + c.bw + (c.under ? '' : ' OVER'))));
    check(await sw() <= W, W + ' px v1.69.0 the notch screen fits');
    await p.evaluate(() => document.getElementById('drop').scrollIntoView());
    await shot('uifix-notch');
    // 8. Hero tree with Short text on (still on here): the Fire Sword's Embers sheet shows its whole text, no box name is cut.
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 600, earned: 600, own: [], played: { warrior: true, archer: true, mage: true, guardian: true }, used: { fire: true }, threats: {} })); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on'); await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]');
    await tapc('#tr-cls [data-tab="warrior"]'); await tapc('#tr-sub [data-sub="fire"]'); await p.waitForTimeout(200);
    const tcut = await p.$$eval('.tnode .tnm', (a) => a.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
    await tapc('.tnode[data-node="fire-a3"]'); await p.waitForSelector('#tsheet:not([hidden])');
    const emb = await p.$eval('#tsh-text', (e) => ({ t: e.textContent, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, ws: getComputedStyle(e).whiteSpace, short: document.getElementById('dd').classList.contains('short') }));
    check(emb.short && !emb.cut && emb.ws !== 'nowrap' && /passes a quarter of its burn to the next foe/.test(emb.t) && tcut.length === 0, W + ' px v1.69.0 Short text on: the Embers sheet shows its whole text, no tree box name is cut: ' + JSON.stringify(emb) + (tcut.length ? ' cut: ' + tcut : ''));
    await shot('uifix-tree-embers');
    // 9. Respec per tab: the Fire Sword tab takes back the Fire Sword only, the class tab the Warrior class only;
    // Reset all trees takes back everything (pacts too).
    await tapc('#tsh-close'); await p.waitForTimeout(150);
    await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('og.dice.meta.v1')); m.own = ['tough1', 'w-start', 'w-rg', 'fire-a1', 'fire-ax']; m.pips = 100; localStorage.setItem('og.dice.meta.v1', JSON.stringify(m)); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on'); await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    if (await p.isHidden('#tr-cls')) await tapc('#tr-tabs [data-tab="classes"]');
    await tapc('#tr-cls [data-tab="warrior"]'); await tapc('#tr-sub [data-sub="fire"]'); await p.waitForTimeout(150);
    const costs = await p.evaluate(() => Object.fromEntries(['tough1', 'w-start', 'w-rg', 'fire-a1', 'fire-ax'].map((id) => [id, DiceMeta.node(id).cost])));
    // v1.85.0: 70% of the Pips paid (round down; no st.paid here: the box's cost).
    const back = (n) => Math.floor(n * 0.7), fireBack = back(costs['fire-a1'] + costs['fire-ax']), clsBack = back(costs['w-start'] + costs['w-rg']);
    const allBack = back(costs['fire-a1'] + costs['fire-ax'] + costs['w-start'] + costs['w-rg'] + costs.tough1);
    const rb = await p.evaluate(() => ({ r: document.getElementById('tr-respec').textContent, a: document.getElementById('tr-reset').textContent, cut: ['tr-respec', 'tr-reset'].filter((id) => { const e = document.getElementById(id); return e.scrollWidth > e.clientWidth + 1; }) }));
    check(rb.r === 'Respec Fire Sword: ' + fireBack + ' Pips back' && rb.a === 'Reset all trees: ' + allBack + ' Pips back' && rb.cut.length === 0, W + ' px v1.69.0 the Fire Sword tab: Respec names the tab and its Pips; Reset all trees below: ' + JSON.stringify(rb));
    await tapc('#tr-respec'); await p.waitForTimeout(150);
    let mm = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mm.own.slice().sort().join() === 'tough1,w-rg,w-start' && mm.pips === 100 + fireBack && await p.locator('.tnode[data-node="fire-ay"].taken').count() === 0 && await p.locator('.tnode[data-node="fire-a1"].can').count() === 1, W + ' px v1.69.0 Respec on the Fire Sword tab: only its boxes back, Deep Burn no longer Taken: ' + mm.own.join());
    await tapc('#tr-sub [data-sub="class"]'); await p.waitForTimeout(150);
    check((await p.textContent('#tr-respec')) === 'Respec Warrior class: ' + clsBack + ' Pips back', W + ' px v1.69.0 the class tab: Respec Warrior class');
    await tapc('#tr-respec'); await p.waitForTimeout(150);
    mm = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mm.own.join() === 'tough1' && mm.pips === 100 + fireBack + clsBack, W + ' px v1.69.0 Respec on the class tab: the Warrior class boxes only, Common stays');
    await tapc('#tr-reset'); await p.waitForTimeout(150);
    mm = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(mm.own.length === 0 && mm.pips === 100 + fireBack + clsBack + back(costs.tough1) && await p.isDisabled('#tr-reset') && await p.isDisabled('#tr-respec'), W + ' px v1.69.0 Reset all trees: every box back, both buttons then off');
    check(await sw() <= W, W + ' px v1.69.0 the tree with both respec buttons fits');
    await shot('uifix-tree-respec');
    await cx.close().catch(() => {});
  }
  });
  sec('hints', async (SEC_W) => {
  // ---- v1.76.0 at 390 and 320, Short text off and on: the hints on a card offer (type in words, the die strip, the
  // class hook) for a Druid Bear, a Warrior and a Mage reward ----
  const SHH = process.env.SHOTSHINT || SHOTS;
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const start = async (code, short) => {
      await p.goto(GAME);
      await p.evaluate((sh) => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.short.v1', sh ? '1' : '0'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); ['A', 'M', 'G', 'H', 'K'].forEach((k) => localStorage.setItem('og.dice.tip' + k + '.v1', '1')); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 0, wonA: 5, wonM: 5, wonG: 5, wonD: 5 })); localStorage.removeItem('og.dice.meta.v1'); }, short);
      await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    };
    const reward = async (offer) => {
      await p.evaluate((o) => { const s = window.__dice.get(); s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'fight', turns: 2, points: 120, gold: 10, key: false, hp: 2 }; s.offer = o; localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, offer);
      await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#pick.on'); await p.waitForTimeout(250);
    };
    // Per pick: the type words, the strip (n: not taken, h: your gear has it, g: only this card), fills text, hook, label, fit.
    const read = () => p.$$eval('#picks .pick', (a) => a.map((b) => {
      const h = b.querySelector('.hints'), r = b.getBoundingClientRect(), hr = h ? h.getBoundingClientRect() : null;
      const st = h ? [...h.querySelectorAll('.hdice i')].map((i) => (i.className === 'new' ? 'g' : i.className === 'have' ? 'h' : 'n')).join('') : null;
      return { ty: h ? [...h.querySelectorAll('.hty i')].map((i) => i.textContent).join('/') : null, st, fills: h && h.querySelector('.fills') ? h.querySelector('.fills').textContent : '',
        two: !!(h && h.querySelector('.hdice em:not(.fills)')), hk: h && h.querySelector('.hk') ? h.querySelector('.hk').textContent : '', hkIc: !!(h && h.querySelector('.hk svg')),
        lab: b.getAttribute('aria-label') || '', inside: !hr || (hr.left >= r.left - 1 && hr.right <= r.right + 1 && hr.bottom <= r.bottom + 1), cut: !!h && h.scrollWidth > h.clientWidth + 1,
        rows: h ? new Set([...h.children].map((c) => Math.round(c.getBoundingClientRect().top))).size : 0,
        atkC: h && h.querySelector('.hty .ty-atk') ? getComputedStyle(h.querySelector('.hty .ty-atk')).color : '', defC: h && h.querySelector('.hty .ty-def') ? getComputedStyle(h.querySelector('.hty .ty-def')).color : '',
        newC: h && h.querySelector('.hdice .new') ? getComputedStyle(h.querySelector('.hdice .new')).backgroundColor : '', edge: !!b.querySelector(':scope > .ty'), edgeDef: b.querySelector(':scope > .ty .ty-def') ? getComputedStyle(b.querySelector(':scope > .ty .ty-def')).backgroundColor : '' };
    }));
    for (const short of [false, true]) {
      const tag = W + ' px Short text ' + (short ? 'on' : 'off') + ' v1.76.0';
      // Druid Bear: Claw 4-6 (attack), Twig Fence 1-3 (block), Seed. The user's offer: Buckler, Field Kit, Hot meal, Stag Ram.
      await start('RHB-48213', short);
      await reward([{ t: 'gear', id: 'buckler' }, { t: 'gear', id: 'fieldkit' }, { t: 'meal' }, { t: 'gear', id: 'stagram' }]);
      let pk = await read();
      check(pk[0].ty === 'Defense' && pk[0].st === 'nnnggg' && pk[0].fills === 'fills 4\u20136' && pk[0].hk === 'Bear boost' && pk[0].hkIc && pk[0].edge, tag + ' Druid Buckler: Defense, strip 1-3 blank 4-6 green (Twig Fence has 1-3), fills 4-6, Bear boost: ' + JSON.stringify(pk[0]));
      check(pk[1].st === 'hhhgnn' && pk[1].fills === 'fills 4' && pk[1].hk === 'Bear boost', tag + ' Druid Field Kit (1-4): 1-3 grey, 4 green, 5-6 blank: ' + JSON.stringify(pk[1]));
      check(pk[2].ty === null && pk[2].st === null && pk[2].hk === '', tag + ' Druid Hot meal: no hints (not a card)');
      check(pk[3].ty === 'Attack' && pk[3].st === 'nnnnhh' && pk[3].fills === '' && pk[3].hk === 'Bear boost', tag + ' Druid Stag Ram (5-6): Claw has them, grey, no fills: ' + JSON.stringify(pk[3]));
      check(/Takes 4\u20136\. None of your other Defense cards take 4\u20136\. Your Bear boosts it when you transform\./.test(pk[0].lab) && /Takes 5\u20136\. Your other Attack cards take these too\. Your Bear boosts it/.test(pk[3].lab), tag + ' Druid labels say it in words: ' + pk[0].lab + ' | ' + pk[3].lab);
      check(pk[0].defC !== '' && pk[0].defC === pk[0].edgeDef && pk[0].newC !== '' && pk[0].newC !== 'rgba(0, 0, 0, 0)', tag + ' the type word has the edge colour (' + pk[0].defC + '); green faces: ' + pk[0].newC);
      check(pk.every((x) => x.inside && !x.cut) && await sw() <= W, tag + ' Druid hints fit inside each card, nothing cut: ' + JSON.stringify(pk.map((x) => [x.inside, x.cut, x.rows])));
      if (W === 390 && !short && SHH) { fs.mkdirSync(SHH, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHH, 'hints-druid-390.png') }); }
      // Picked: the full text shows, the hints stay.
      await tapc('#picks .pick[data-i="0"]'); await p.waitForTimeout(120);
      pk = await read();
      check(pk[0].st === 'nnnggg' && pk[0].inside && !pk[0].cut, tag + ' Druid Buckler picked: the hints stay and fit');
      // Warrior: Sword (attack, any), Shield 1-3, Cleaver, Torch 5-6. Fury on attack cards; two-dice Dead Eight; Bow odd.
      await start('RSN-48213', short);
      await reward([{ t: 'gear', id: 'hammer' }, { t: 'gear', id: 'buckler' }, { t: 'gear', id: 'eight' }, { t: 'up', id: 'shield' }]);
      pk = await read();
      check(pk[0].ty === 'Attack' && pk[0].hk === 'Fury' && pk[0].fills === '' && /Your Fury powers it\./.test(pk[0].lab), tag + ' Warrior hammer: Attack, Fury, the Sword has every face: ' + JSON.stringify(pk[0]));
      check(pk[1].ty === 'Defense' && pk[1].st === 'nnnggg' && pk[1].hk === '' && pk[1].fills === 'fills 4\u20136', tag + ' Warrior Buckler: no Fury tag (block), fills 4-6 past the Shield: ' + JSON.stringify(pk[1]));
      check(pk[2].two && pk[2].st === 'nhhhhh' && /Two dice\. Takes 2\u20136\./.test(pk[2].lab) && pk[2].hk === 'Fury', tag + ' Warrior Dead Eight: "2 dice", faces 2-6: ' + JSON.stringify(pk[2]));
      check(pk[3].st === 'ggggnn' && pk[3].fills === 'fills 1\u20134', tag + ' Warrior Shield+ upgrade: the held Shield is left out, so 1-4 are its own: ' + pk[3].st);
      check(pk.every((x) => x.inside && !x.cut) && await sw() <= W, tag + ' Warrior hints fit');
      // Mage: d4. Oak Well (a sink), spells. Buckler takes only a 4; a spell offer has no strip; no hook tag.
      await start('RMO-48213', short);
      await reward([{ t: 'gear', id: 'buckler' }, { t: 'gear', id: 'bow' }, { t: 'gear', id: 'arc', up: true }]);
      pk = await read();
      check(pk[0].st === 'nnng' && pk[0].fills === 'fills 4' && pk[0].hk === '', tag + ' Mage Buckler: a 1-4 strip, only the 4: ' + JSON.stringify(pk[0]));
      check(pk[1].ty === 'Attack/Defense' && pk[1].st === 'gngn' && pk[1].fills === 'fills 1, 3', tag + ' Mage Bow: odd faces of a d4: ' + JSON.stringify(pk[1]));
      check(pk[2].st === '' && pk[2].ty === 'Attack' && pk[2].hk === '', tag + ' Mage spell: type, no strip: ' + JSON.stringify(pk[2]));
      check(pk.every((x) => x.inside && !x.cut) && await sw() <= W, tag + ' Mage hints fit');
    }
    await cx.close().catch(() => {});
  }
  });
  sec('foedice', async (SEC_W) => {
  // ---- foe dice (curse and summon dice) at 390 and 320: the On you strip, the tip, clear by tap-tap and by drag, a chip,
  // end-of-turn ticks (Vesicle -1 health, Leech heals), the intent, a reload keeps them, the Magician sends a hand die ----
  const FDSHOTS = process.env.FDSHOTS || '';
  if (FDSHOTS) fs.mkdirSync(FDSHOTS, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (FDSHOTS && W === 390) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(FDSHOTS, name + '-' + W + '.png') }); } };
    const set = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); };
    const GS = () => p.evaluate(() => window.__dice.get());
    const tiles = () => p.$$eval('#fdice .fdie', (b) => b.map((x) => x.querySelector('b').textContent + (x.classList.contains('summon') ? 's' : 'c')).join(' '));
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 3, wonA: 5, wonM: 5, wonG: 5, wonD: 5 })); });
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    check(await p.isHidden('#fdwrap'), W + ' px no foe dice: no strip');
    const witch = `const f = s.fight; f.foe = 'moth'; f.step = 0; f.stun = false; f.burn = 0; f.block = f.guard = 0; f.traits = []; f.hp = f.max = f.turnHp = 37; f.hp = 25; f.fdLv = 3; s.hp = 18; s.maxHp = 30; f.pBlock = 0; f.uses = {};
      f.fd = [{ id: 'ves', v: 3, c: 4 }, { id: 'frost', v: 4, c: 6 }, { id: 'leech', v: 3, c: 4 }]; f.dice = [{ v: 5, on: -1, frost: 1 }, { v: 5, on: -1 }, { v: 1, on: -1 }, { v: 2, on: -1 }];`;
    await set(witch);
    check(await p.isVisible('#fdwrap') && await tiles() === '3c 4c 3s' && (await p.textContent('#fdice small')) === 'On you', W + ' px the On you strip: ' + await tiles());
    check(/Dust \d+ \+ Vesicle/.test(await p.textContent('#intent-t')), W + ' px the intent names the foe die: ' + await p.textContent('#intent-t'));
    check((await p.getAttribute('#fdice [data-fd="0"]', 'aria-label')).startsWith('Vesicle 3, a curse die.'), W + ' px a tile reads its name, number and kind');
    check(await sw() <= W, W + ' px the strip fits (' + await sw() + ')');
    await shot('fd-start');
    await tapc('#fdice [data-fd="0"]');
    check(await p.isVisible('#fd-tip') && /Vesicle 3/.test(await p.textContent('#fd-tip h3')) && /Curse die/.test(await p.textContent('#fd-tip')) && /Pox Moth.s Dust/.test(await p.textContent('#fd-tip')), W + ' px tap: the tip (' + (await p.textContent('#fd-tip h3')) + ')');
    await shot('fd-tip');
    await tapc('#fdice [data-fd="2"]');
    check(/Summon die/.test(await p.textContent('#fd-tip')) && /heals the foe/.test(await p.textContent('#fd-tip')), W + ' px a summon tip');
    await tapc('#fdice [data-fd="2"]');
    check(await p.isHidden('#fd-tip'), W + ' px tap again: the tip closes');
    // Tap a 5, then Hoarfrost 4: gone, and the frosted die is back up.
    await tapc('#tray .die[data-d="1"]');
    check((await p.getAttribute('#fdice [data-fd="1"]', 'class')).includes('can'), W + ' px a lifted die lights the foe dice');
    await tapc('#fdice [data-fd="1"]');
    let st = await GS();
    check(st.fight.fd.length === 2 && st.fight.fd.every((o) => o.id !== 'frost') && st.fight.dice[0].v === 6 && /Hoarfrost is gone/.test(await p.textContent('#msg')), W + ' px tap-tap clears Hoarfrost, the 6 is back: ' + await tiles());
    // The 1 on Vesicle 3: it drops to 2 (by drag at 390, tap-tap at 320).
    if (W === 390) {
      const a = await p.locator('#tray .die[data-d="2"]').boundingBox(), b = await p.locator('#fdice [data-fd="0"]').boundingBox();
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
      await p.mouse.move(a.x + 30, a.y - 20, { steps: 4 }); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 34, { steps: 6 }); await p.mouse.up();
    } else { await tapc('#tray .die[data-d="2"]'); await tapc('#fdice [data-fd="0"]'); }
    st = await GS();
    check(st.fight.fd[0].v === 2 && st.fight.dice[2].on === 101 && /Vesicle 3, your 1: it drops to 2/.test(await p.textContent('#msg')), W + ' px a 1 on Vesicle 3 chips it to 2 (' + (W === 390 ? 'drag' : 'tap-tap') + ')');
    // A reload keeps them (the save).
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on');
    check(await tiles() === '2c 3s', W + ' px reload keeps the foe dice: ' + await tiles());
    // End turn: Vesicle -1 health, the Leech heals the Witch 3.
    const hp0 = (await GS()).hp;
    await tapc('#end');
    st = await GS();
    const m = await p.textContent('#msg');
    check(/Vesicle: \u22121 health/.test(m) && /Leech: Pox Moth heals/.test(m) && st.hp <= hp0 - 1, W + ' px end of turn: the ticks (' + m.slice(0, 90) + ')');
    check(st.fight.fd.some((o) => o.id === 'ves') && st.fight.fd.some((o) => o.id === 'leech'), W + ' px they stay after the tick');
    // New foes have their own portraits; an elite with Revive and Fester; a new boss with a Skull Pup.
    await set(`const f = s.fight; f.foe = 'matron'; f.elite = true; f.step = 3; f.traits = []; f.fd = [{ id: 'ves', v: 2, c: 4 }]; f.fdGone = [{ id: 'leech', v: 3 }];`);
    check(/^Next: Revive \d \+ back: Leech/.test(await p.textContent('#intent-t')) && await p.locator('#foe-art path').count() > 5 && (await p.textContent('#foe-name')) === 'Pox Matron', W + ' px Pox Matron (elite): Revive is shown: ' + await p.textContent('#intent-t'));
    await shot('fd-elite');
    await tapc('#end');
    st = await GS();
    check(st.fight.fd.some((o) => o.id === 'leech' && o.rev) && /brings back the Leech 3/.test(await p.textContent('#msg')), W + ' px Revive brings the Leech back');
    await set(`const f = s.fight; f.foe = 'caller'; f.elite = false; f.step = 1; f.traits = []; f.fd = [{ id: 'pup', v: 3, c: 4 }, { id: 'splint', v: 4, c: 6 }]; f.hp = f.max = f.turnHp = 120;`);
    check((await p.textContent('#foe-name')) === 'Grave Caller' && await tiles() === '3s 4c', W + ' px Grave Caller (boss) with a Skull Pup');
    await shot('fd-boss');
    // v1.82.0 the Magician: no die goes on a foe die; one zone, marked before Play, clears it (and plays at half).
    await p.goto(GAME); await p.waitForSelector('#cover.on, #pz-cover');
    await p.evaluate(() => localStorage.removeItem('og.dice.v2')); await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3K-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    await set(`const f = s.fight; f.foe = 'knight'; f.step = 1; f.traits = []; f.block = f.guard = 0; f.hp = f.max = f.turnHp = 60; f.fdLv = 3; f.fd = [{ id: 'rust', v: 6, c: 10 }]; f.dice = [8, 8, 3, 5, 1, 2, 2, 4, 6, 9].map((v, i) => ({ v, on: -1, z: i < 5 ? 'A' : 'B' })); f.hn = 0; f.hrr = 2; f.kt = null; f.ktj = -1;`);
    check(await tiles() === '6c' && await p.isVisible('#hand'), W + ' px Magician: the strip over the zones');
    await tapc('#fdice [data-fd="0"]');
    check(/Clear a foe die/.test(await p.textContent('#msg')), W + ' px Magician: a foe die tap points at the zone clear');
    await tapc('#kz-B .kzclr'); await tapc('#hand-play');
    st = await GS();
    check(st.fight.fd.length === 0 && st.fight.dice.length === 10, W + ' px Magician: Zone B (top die 9) clears Rust Flake 6; all 10 dice played');
    check(await sw() <= W, W + ' px Magician fight fits');
    await cx.close();
  }
  });
  sec('foedice2', async (SEC_W) => {
  // ---- foe dice round 2 at 390 and 320: Time Bomb tiles (countdown badge, Damp), an exact-match refusal, a clear;
  // the Drink intent and chip; a Mote; the Sentry Die (tap it, then a foe die); Weak bands chip; the dark stair; the
  // secret floor 4 map (dark, a straight line); the Gold Camp (buys stay open, Walk on); the Deep run-over banner ----
  const SH = process.env.FD2SHOTS || '';
  if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (SH) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SH, name + '-' + W + '.png') }); } };
    const load = async (fn, wait) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector(wait || '#fight.on'); };
    const GS = () => p.evaluate(() => window.__dice.get());
    const tiles = () => p.$$eval('#fdice .fdie', (b) => b.map((x) => x.querySelector('b').textContent + (x.querySelector('.bt') ? 't' + x.querySelector('.bt').textContent : '')).join(' '));
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const tag = W + ' px foe dice 2';
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 5, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5 })); });
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    // A bomb fight: the Drain Maw, two Time Bombs (3 with 2 turns left, a Damp 1) and a Mote.
    await load(`s.floor = 4; s.path = [[0], [0], [0], [2]]; s.cleared = [[0], [0], [0], []]; s.at = 2; s.thrPick = { hp: 1 }; s.thr = { hp: 0.1 };
      const f = s.fight; f.foe = 'maw'; f.step = 2; f.stun = false; f.burn = 0; f.block = f.guard = 0; f.traits = ['waste']; f.hp = 150; f.max = f.turnHp = 160; f.fdLv = 5; s.hp = 30; s.maxHp = 40; f.pBlock = 0; f.uses = {}; f.weak = 3;
      f.fd = [{ id: 'bomb', v: 3, c: 4, t: 2 }, { id: 'bomb', v: 1, c: 4, damp: 1 }, { id: 'mote', v: 2, c: 4 }]; f.dice = [{ v: 4, on: -1 }, { v: 3, on: -1 }, { v: 6, on: -1 }, { v: 2, on: -1 }]; f.drk = null; f.sd = { v: 1, on: -1 };`);
    check(await tiles() === '3t2 1t\u2013 2', tag + ': bomb tiles with the countdown and Damp: ' + await tiles());
    check((await p.getAttribute('#fdice [data-fd="0"]', 'aria-label')).startsWith('Time Bomb 3, blows in 2.'), tag + ': a bomb reads its turns left');
    check((await p.textContent('#foe-name')) === 'Drain Maw' && await p.locator('#foe-art path').count() > 3, tag + ': the Drain Maw portrait');
    check(/Weak 3/.test(await p.textContent('#me-fx')) && /\u22122/.test(await p.textContent('#me-fx')), tag + ': Weak bands chip shows the cut (' + (await p.textContent('#me-fx')).trim().slice(0, 40) + ')');
    check(await p.isVisible('#tray .die.sentry'), tag + ': the Sentry Die at the end of the row');
    check(await sw() <= W, tag + ': the fight fits (' + await sw() + ')');
    await shot('fd2-bomb');
    await tapc('#fdice [data-fd="0"]');
    check(/Needs a die of exactly 3/.test(await p.textContent('#fd-tip')), tag + ': the bomb tip');
    await tapc('#fdice [data-fd="0"]');
    await tapc('#tray .die[data-d="0"]'); await tapc('#fdice [data-fd="0"]');
    let st = await GS();
    check(st.fight.fd.length === 3 && /Needs a 3/.test(await p.textContent('#msg')), tag + ': a 4 is refused (exact only)');
    await tapc('#tray .die[data-d="0"]');
    await tapc('#tray .die[data-d="1"]'); await tapc('#fdice [data-fd="0"]');
    st = await GS();
    check(st.fight.fd.length === 2 && /Time Bomb is gone/.test(await p.textContent('#msg')), tag + ': a 3 clears the bomb');
    // The Sentry Die: tap it, then the Damp Bomb (a 1).
    await tapc('#tray .die.sentry'); await tapc('#fdice [data-fd="0"]');
    st = await GS();
    check(st.fight.fd.length === 1 && st.fight.sd.on >= 0 && /Sentry Die: Time Bomb is gone/.test(await p.textContent('#msg')), tag + ': the Sentry Die clears the Damp Bomb');
    // Drink: the intent, then a hit goes into the chip.
    await load(`const f = s.fight; f.step = 1; f.fd = []; f.weak = 0; f.drk = { x: 9 }; f.dice = [{ v: 5, on: -1 }, { v: 3, on: -1 }, { v: 6, on: -1 }, { v: 2, on: -1 }];`);
    check(/^Next: Drink: your hits split \+ Lap/.test(await p.textContent('#intent-t')), tag + ': the Drink intent: ' + await p.textContent('#intent-t'));
    check(/Drink 9 \u2192 3\/3\/3/.test(await p.textContent('#foe-fx')), tag + ': the Drink chip');
    await shot('fd2-drink');
    const hp0 = (await GS()).hp;
    await tapc('#end');
    st = await GS();
    check(/Drink: 9 damage splits/.test(await p.textContent('#msg')) && st.hp <= hp0 - 3, tag + ': End turn: the split (' + (await p.textContent('#msg')).slice(0, 80) + ')');
    // The dark stair (after the floor 3 boss at level 3 with a threat).
    await load(`s.floor = 3; s.path = [[0], [0], [0]]; s.cleared = [[0], [0], [0]]; s.fight = null; s.phase = 'stair'; s.thrPick = { hp: 1 }; s.thr = { hp: 0.1 };`, '#event.on');
    check((await p.textContent('#ev-h')) === 'A dark stair' && (await p.$$('#ev-lines .pick')).length === 2, tag + ': the dark stair card');
    await shot('fd2-stair');
    await tapc('#ev-lines [data-ev="0"]');
    await p.waitForSelector('#map.on');
    check(await p.evaluate(() => document.getElementById('fmap').classList.contains('deep')) && /Floor 4 \u00b7 Secret/.test(await p.textContent('#fmap')) && (await p.$$('#fmap .node')).length === 3, tag + ': floor 4 map: dark, 3 rooms in a line');
    check(/Gold Camp/.test(await p.textContent('#go')) && await sw() <= W, tag + ': the Go button names the Gold Camp, fits');
    await shot('fd2-map');
    // The Gold Camp: buys stay open; Walk on.
    await p.evaluate(() => { const s = window.__dice.get(); s.gold = 80; s.gear.push({ id: 'cleaver', up: false }); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#pick.on');
    check(/Gold Camp/.test(await p.textContent('#pk-banner')) && /Gold left: 80/.test(await p.textContent('#pk-banner')) && (await p.textContent('#pass')) === 'Walk on', tag + ': the Gold Camp banner and Walk on');
    await shot('fd2-goldcamp');
    const n0 = (await p.$$('#picks .pick')).length;
    await tapc('#picks [data-i="0"]'); await tapc('#take');
    st = await GS();
    check(st.phase === 'rest' && st.gc && st.gold === 80 - 20 && (await p.$$('#picks .pick')).length === n0 - 1, tag + ': a buy stays in the Gold Camp');
    await tapc('#pass'); await p.waitForSelector('#map.on');
    // Deep: the run-over banner after a floor 4 win.
    // Walk into the Camp and on to the Drain Maw, then win it (burn on its last health).
    st = await GS();
    check(st.phase === 'map' && st.at === 0, tag + ': Walk on: back on the map');
    await tapc('#go'); await p.waitForSelector('#pick.on'); await tapc('#pass'); await p.waitForSelector('#map.on');
    await tapc('#go'); await p.waitForSelector('#fight.on');
    check((await p.textContent('#foe-name')) === 'Drain Maw', tag + ': the Drain Maw fight');
    await load(`const f = s.fight; f.phase2 = true; f.hp = 1; f.block = f.guard = 0; f.burn = 5; f.drk = null; f.fd = []; f.dice.forEach((x) => { x.on = 0; }); f.sd = null;`);
    await tapc('#end');
    await p.waitForSelector('#over.on');
    check(/^Deep!/.test(await p.textContent('#ov-banner')) && /Drain Maw/.test(await p.textContent('#ov-banner')), tag + ': the Deep banner');
    check(/Secret floor 4/.test(await p.textContent('#ov-rows')), tag + ': the score row');
    await cx.close();
  }
  });
  sec('bosses3', async (SEC_W) => {
  // ---- v1.93.0 bosses-3 at 390 and 320 (light only): the Bramble Boar (Scorn +N chip, its hits up), the Moss Tortoise
  // (Shrug hits left, Slick Hide), the Kiln Giant (Fuse, the Wind-Up bar and Blow), The Pale Hour (Wane chip, the drain at
  // End turn, the End 99 intent and warning). Portraits drawn, the fight fits. B3_SHOTS (env): the shots ----
  const SH = process.env.B3_SHOTS || '';
  if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (SH) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SH, name + '-' + W + '.png') }); } };
    const load = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); };
    const GS = () => p.evaluate(() => window.__dice.get());
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const txt = (sel) => p.textContent(sel);
    const tag = W + ' px bosses-3';
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 5, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5 })); });
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    const base = `const f = s.fight; f.scorn = 0; f.shrN = 0; f.stun = false; f.burn = 0; f.block = f.guard = 0; f.fd = []; f.drk = null; f.sd = null; f.weak = 0; f.uses = {}; f.pBlock = 0; f.add = 2; f.rage = 0; f.phase2 = false; f.elite = false; f.off = null; f.fx = true;
      f.dice = [{ v: 3, on: -1 }, { v: 5, on: -1 }, { v: 2, on: -1 }, { v: 6, on: -1 }]; s.hp = 40; s.maxHp = 50;`;
    // The Bramble Boar: Scorn +2 (2 block cards this turn).
    await load(base + `f.foe = 'boar'; f.step = 0; f.hp = f.max = f.turnHp = 51; f.traits = ['tide', 'scorn']; f.scornCap = 5; f.scorn = 2;`);
    check((await txt('#foe-name')) === 'Bramble Boar' && await p.locator('#foe-art path').count() > 3, tag + ': the Bramble Boar portrait');
    check(/Scorn \+2/.test(await txt('#foe-fx')), tag + ': the Scorn +2 chip');
    check(/^Next: Gore 11/.test(await txt('#intent-t')), tag + ': Scorn adds to its hit: ' + await txt('#intent-t'));
    check(/Scorn/.test(await txt('#foe-marks')), tag + ': the Scorn mark');
    check(await sw() <= W, tag + ': the Boar fight fits');
    await shot('b3-boar');
    // A block card: Scorn +3.
    const sh = (await GS()).gear.findIndex((g) => g.id === 'shield');
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="' + sh + '"]');
    check((await GS()).fight.scorn === 3 && /Scorn \+3/.test(await txt('#foe-fx')), tag + ': a block card: Scorn +3');
    // The Moss Tortoise: Shrug, 1 hit used.
    await load(base + `s.floor = 2; s.path = [[0], [0]]; s.cleared = [[0], []]; s.at = 0; f.foe = 'tortoise'; f.step = 1; f.hp = f.max = f.turnHp = 79; f.traits = ['slick', 'shrug']; f.shrugN = 3; f.shrN = 1; f.slick = 2;`);
    check((await txt('#foe-name')) === 'Moss Tortoise' && await p.locator('#foe-art path').count() > 3, tag + ': the Moss Tortoise portrait');
    check(/Shrug 2\/3/.test(await txt('#foe-fx')) && /Slick 2/.test(await txt('#foe-fx')), tag + ': Shrug 2/3 hits left, Slick 2');
    check(await sw() <= W, tag + ': the Tortoise fight fits');
    await shot('b3-tortoise');
    // The Kiln Giant: Fuse 6, Slick 4, Wind-Up (its Blow next, 7 of 20 dealt).
    await load(base + `s.floor = 3; s.path = [[0], [0], [0]]; s.cleared = [[0], [0], []]; s.at = 0; f.foe = 'kiln'; f.step = 0; f.hp = f.max = 137; f.turnHp = 144; f.traits = ['windup', 'fuse']; f.fuse = 6; f.fuseN = 2; f.wind = true; f.wuN = 3;`);
    check((await txt('#foe-name')) === 'Kiln Giant' && await p.locator('#foe-art path').count() > 3, tag + ': the Kiln Giant portrait');
    const fx = await txt('#foe-fx');
    check(/Fuse 6/.test(fx) && /Wind-Up 7\/20/.test(fx), tag + ': Fuse and Wind-Up chips: ' + fx.trim());
    check(/^Next: Blow 26 \(deal 20 this turn to stun it: 7\/20\)/.test(await txt('#intent-t')), tag + ': the Blow intent: ' + await txt('#intent-t'));
    check(await sw() <= W, tag + ': the Kiln fight fits');
    await shot('b3-kiln');
    await load(`const f = s.fight; f.turnHp = f.hp + 20;`);
    check(/Stunned/.test(await txt('#foe-fx')) && /^Next: Stunned \(no Blow/.test(await txt('#intent-t')), tag + ': 20 dealt: Stunned');
    // The Pale Hour (floor 4): Wane.
    await load(base + `s.floor = 4; s.path = [[0], [0], [0], [2]]; s.cleared = [[0], [0], [0], []]; s.at = 2; s.thrPick = { hp: 1 }; s.thr = { hp: 0.1 }; f.foe = 'doom'; f.step = 0; f.hp = f.max = f.turnHp = 324; f.traits = ['wane']; f.fdLv = 3;`);
    check((await txt('#foe-name')) === 'The Pale Hour' && await p.locator('#foe-art path').count() > 3, tag + ': The Pale Hour portrait');
    check(/Wane \u22121 max/.test(await txt('#me-fx')), tag + ': the Wane chip');
    check(/^Next: Veil: Guard 14 \+ Vesicle/.test(await txt('#intent-t')), tag + ': its intent: ' + await txt('#intent-t'));
    check(await sw() <= W, tag + ': the Pale Hour fight fits');
    await shot('b3-palehour');
    await tapc('#end');
    let st = await GS();
    check(st.maxHp === 49 && /Wane: your max health drops 1 \(now 49\)/.test(await txt('#msg')), tag + ': End turn: max health 49 (' + (await txt('#msg')).slice(0, 80) + ')');
    await load(`const f = s.fight; s.hp = 1; f.doomEnd = true;`);
    check(/^Next: End 99/.test(await txt('#intent-t')) && /End 99 next/.test(await txt('#me-fx')), tag + ': at 1 health: End 99');
    await shot('b3-palehour-end');
    await cx.close();
  }
  });
  sec('lib107', async (SEC_W) => {
  // ---- v1.107.1 the Library's Statuses & tags tab at 390 and 320 (light only): Foe traits (moved from Foes), Notches,
  // Quest tags, Card tags, the fight chips; a fight chip and the foe tip's Library button open their row, Back returns
  // to the fight. LIB_SHOTS (env): the shots ----
  const SH = process.env.LIB_SHOTS || '';
  if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shotEl = async (name, sel) => { if (SH) { await p.waitForTimeout(200); await p.locator(sel).first().screenshot({ path: path.join(SH, name + '-' + W + '.png') }); } };
    const shot = async (name) => { if (SH) { await p.waitForTimeout(200); await p.screenshot({ path: path.join(SH, name + '-' + W + '.png') }); } };
    const load = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const row = (key) => p.locator('#lib-body [data-key="' + key + '"]');
    const tag = W + ' px v1.107.1 Library';
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 5, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5 })); });
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    // The tab from the start screen: its groups, rows with real numbers, it fits.
    await tapc('#lib-open'); await p.waitForSelector('#lib.on');
    await tapc('#lib-tabs [data-tab="status"]');
    const tb = await p.locator('#lib-tabs [data-tab="status"]').boundingBox();
    check((await p.textContent('#lib-tabs [data-tab="status"]')) === 'Statuses & tags' && tb.height >= 44 && await p.locator('#lib-tabs [role="tab"]').count() === 8, tag + ': the Statuses & tags tab (8 tabs, 44 px)');
    const hs = await p.$$eval('#lib-body .lb-h', (h) => h.map((x) => x.textContent));
    check(['On you', 'On the foe', 'Foe traits', 'Notches', 'Quest tags', 'Card tags', 'Armsmaster and Magician words'].every((h) => hs.includes(h)), tag + ': the groups ' + hs.join(' | '));
    check(/5 at most; an elite 3/.test(await row('r:scorn').textContent()) && /Bramble Boar/.test(await row('r:scorn').textContent()), tag + ': Scorn row with its caps');
    check(/Twisted notch/.test(await row('x:glass').textContent()) && /25 gold/.test(await row('x:deep').textContent()), tag + ': notch rows');
    check(/Lit/.test(await row('m:lit').textContent()) && /Warrior/.test(await row('m:lit').textContent()) && /9 XP/.test(await row('m:lit').textContent()), tag + ': Lit, the Warrior quest tag');
    check(await sw() <= W, tag + ': the tab fits');
    if (SH) {
      for (const [n, h] of [['lib-traits', 'Foe traits'], ['lib-notches', 'Notches'], ['lib-quest', 'Quest tags'], ['lib-chips', 'On you']]) {
        await p.evaluate((t) => { const e = [...document.querySelectorAll('#lib-body .lb-h')].find((x) => x.textContent === t); e.scrollIntoView({ block: 'start' }); }, h);
        await shot(n);
      }
    }
    // Search finds Scorn in this tab.
    await p.fill('#lib-q', 'scorn');
    check(await row('r:scorn').count() === 1 && /Statuses & tags/.test(await p.textContent('#lib-body')), tag + ': search "scorn" finds the trait');
    await p.fill('#lib-q', '');
    await tapc('#lib-back'); await p.waitForSelector('#cover.on');
    // A fight: the Bramble Boar with Scorn +2, Mark x2 on you.
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    await load(`const f = s.fight; f.fd = []; f.drk = null; f.foe = 'boar'; f.step = 0; f.hp = f.max = f.turnHp = 51; f.traits = ['tide', 'scorn']; f.scornCap = 5; f.scorn = 2; f.markX = true;`);
    check(await p.locator('#foe-fx [data-lib="r:scorn"]').count() === 1 && await p.locator('#me-fx [data-lib="s:mark"]').count() === 1, tag + ': chips carry their row');
    await tapc('#foe-fx [data-lib="r:scorn"]'); await p.waitForSelector('#lib.on');
    check(await p.getAttribute('#lib-tabs [data-tab="status"]', 'aria-selected') === 'true' && await row('r:scorn').evaluate((e) => e.classList.contains('lb-hit') && document.activeElement === e), tag + ': the Scorn chip opens its row, marked and focused');
    const rb = await row('r:scorn').boundingBox();
    check(rb && rb.y >= 0 && rb.y < (W === 320 ? 640 : 844), tag + ': the row is in view');
    await shot('lib-from-chip');
    await tapc('#lib-back'); await p.waitForSelector('#fight.on');
    check(await p.isVisible('#fight.on') && /Scorn \+2/.test(await p.textContent('#foe-fx')), tag + ': Back: the fight again');
    await tapc('#me-fx [data-lib="s:mark"]'); await p.waitForSelector('#lib.on');
    check(await row('s:mark').evaluate((e) => e.classList.contains('lb-hit')) && /double/.test(await row('s:mark').textContent()), tag + ': Mark x2 chip opens its row');
    await p.keyboard.press('Escape'); await p.waitForSelector('#fight.on');
    // The foe tip: a Library button (44 px) opens the trait.
    await tapc('#foe-marks [data-tip="scorn"]');
    const lg = await p.locator('#foe-tip .lb-go').boundingBox();
    check(lg && lg.height >= 44 && await sw() <= W, tag + ': the foe tip has a Library button');
    await shotEl('lib-tip', '#foe-tip');
    await tapc('#foe-tip .lb-go'); await p.waitForSelector('#lib.on');
    check(await row('r:scorn').evaluate((e) => e.classList.contains('lb-hit')), tag + ': the tip button opens Scorn');
    await tapc('#lib-back'); await p.waitForSelector('#fight.on');
    await cx.close();
  }
  });
  sec('freedice', async (SEC_W) => {
  // ---- v1.95.0 at 390 and 320 (light only): Shake Off clears your statuses and heals, Slip Free blocks and frees a die
  // the Dice Thief took (the die plays), then rolls its die again when nothing is held; the Loose Knot frees a Sticky die at
  // the turn start (its line, the bag's 'used'). FREE_SHOTS (env): the shots ----
  const SH = process.env.FREE_SHOTS || '';
  if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (SH) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SH, name + '-' + W + '.png') }); } };
    const load = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); };
    const GS = () => p.evaluate(() => window.__dice.get());
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const txt = (sel) => p.textContent(sel);
    const tag = W + ' px free dice';
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); });
    await p.goto(GAME);
    if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    await load(`const f = s.fight; f.traits = []; f.fd = []; f.stun = false; f.hp = f.max = f.turnHp = 60; f.block = f.guard = 0; f.uses = {}; f.pBlock = 0;
      s.gear = s.gear.slice(0, 2).concat([{ id: 'shake', up: false }, { id: 'slip', up: false }]); s.order = null; s.hp = 30; s.maxHp = 40;
      f.weak = 2; f.mute = 1; f.dice = [{ v: 1, on: -1 }, { v: 6, on: -1, stuck: 'thief' }, { v: 2, on: -1 }, { v: 4, on: -1 }];`);
    let st = await GS();
    const so = st.gear.findIndex((g) => g.id === 'shake'), sp = st.gear.findIndex((g) => g.id === 'slip');
    check(/Shake Off/.test(await txt('#gear .eq[data-c="' + so + '"]')) && /Clear your statuses, heal 2/.test(await txt('#gear .eq[data-c="' + so + '"]')), tag + ': the Shake Off card');
    check(/Slip Free/.test(await txt('#gear .eq[data-c="' + sp + '"]')) && /Block 3/.test(await txt('#gear .eq[data-c="' + sp + '"]')), tag + ': the Slip Free card');
    check(await p.isVisible('#gear .eq[data-c="' + so + '"] svg use[href="#i-shake"]') && await p.isVisible('#gear .eq[data-c="' + sp + '"] svg use[href="#i-slip"]'), tag + ': both icons');
    check(await sw() <= W, tag + ': the fight fits');
    await shot('free-cards');
    await tapc('#tray .die[data-d="2"]'); await tapc('#gear .eq[data-c="' + so + '"]');
    st = await GS();
    check(st.fight.weak === 0 && st.fight.mute === 0 && st.hp === 32, tag + ': Shake Off: no Weak, no Mute, heal 2 (v1.161.0)');
    check(/Your statuses are gone/.test(await txt('#msg')) && /You heal 2/.test(await txt('#msg')), tag + ': its line: ' + (await txt('#msg')).slice(0, 80));
    await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq[data-c="' + sp + '"]');
    st = await GS();
    check(st.fight.pBlock === 3 && !st.fight.dice[1].stuck, tag + ': Slip Free: block 3, the 6 is free');
    check(/Your 6 is free again \(Dice Thief\)/.test(await txt('#msg')), tag + ': its line: ' + (await txt('#msg')).slice(0, 90));
    check(!(await p.isVisible('#tray .die.stuck')), tag + ': no held die in the tray');
    await shot('free-slip');
    // Nothing held: the die rolls again.
    await load(`const f = s.fight; f.uses = {}; f.dice.forEach((x) => { x.stuck = undefined; });`);
    const n0 = (await GS()).fight.dice.length;
    await tapc('#tray .die[data-d="3"]'); await tapc('#gear .eq[data-c="' + sp + '"]');
    st = await GS();
    check(st.fight.dice.length === n0 + 1 && /Rolled again: a \d/.test(await txt('#msg')), tag + ': nothing held: the die rolls again');
    // Loose Knot: a Sticky die at the turn start is free; the bag says used.
    await load(`const f = s.fight; s.arts = ['loose']; f.traits = ['sticky']; f.stun = true; f.dice.forEach((x) => { x.on = 0; });`);
    await tapc('#end');
    await p.waitForFunction(() => window.__dice.get().fight && window.__dice.get().fight.looseUsed);
    st = await GS();
    check(st.fight.looseT === st.fight.turn && st.fight.dice.every((x) => !x.stuck), tag + ': the Loose Knot frees the Sticky die');
    await p.waitForFunction(() => /Loose Knot: Your \d is free again/.test(document.querySelector('#msg').textContent), null, { timeout: 4000 }).catch(() => {});
    check(/Loose Knot: Your \d is free again \(Sticky\)/.test(await txt('#msg')), tag + ': its line: ' + (await txt('#msg')).slice(-80));
    await tapc('#me-bag'); await p.waitForSelector('#asheet [data-art="loose"]');
    check(/Loose Knot/.test(await txt('#asheet [data-art="loose"]')) && /used/.test(await txt('#asheet [data-art="loose"]')), tag + ': the bag: Loose Knot, used');
    await shot('free-knot');
    await cx.close();
  }
  });
  sec('coverart', async (SEC_W) => {
  // ---- v1.79.0 at 390 and 320: each class + weapon pick draws its own cover sketch (#art-cover data-art), the line
  // under it follows the class, the art box and New run do not move, a locked pick keeps the default, the fade ----
  const LINE = { warrior: 'Roll your dice. Put them on your gear. Beat one foe a room.', archer: 'Aim true. Keep a die for next turn.',
    mage: 'Fill your wells. Cast your spells.', guardian: 'Raise your shield. Hit back.', druid: 'Fill the Grove. Become the beast.', magician: 'Roll ten d10. Make two hands of five.' };
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const open = async (lv) => {
      await p.goto(GAME);
      await p.evaluate((x) => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify(x)); }, lv);
      await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    };
    const look = () => p.evaluate(() => { const a = document.getElementById('art-cover'), n = document.getElementById('new');
      return { art: a.getAttribute('data-art'), layers: a.querySelectorAll(':scope > g.art-l').length, h: Math.round(a.getBoundingClientRect().height),
        top: Math.round(n.getBoundingClientRect().top + scrollY), line: document.getElementById('cover-intro').textContent, sw: document.documentElement.scrollWidth,
        label: a.getAttribute('aria-label') }; });
    const tag = W + ' px v1.79.0 cover art';
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await open({ won: 5, pick: 0, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5 });
    const first = await look(), arts = new Set(), bad = [];
    for (const c of await p.$$eval('#classes [data-cls]', (a) => a.map((x) => x.dataset.cls))) {
      await tapc(`#classes [data-cls="${c}"]`);
      for (const w of await p.$$eval('#weapons [data-wp]:not([data-secret])', (a) => a.map((x) => x.dataset.wp))) {   // v1.94.0: the locked secret card has no sketch
        await tapc(`#weapons [data-wp="${w}"]`);
        const l = await look(); arts.add(l.art);
        if (l.art !== w || l.layers !== 1 || l.line !== LINE[c] || l.h !== first.h || l.top !== first.top || l.sw > W || !/^A die and .+ dungeon door$/.test(l.label)) bad.push(c + '/' + w + ' ' + JSON.stringify(l));
      }
    }
    check(arts.size === 21 && !bad.length, tag + ': 21 picks, each its own sketch, the class line, one layer (reduced motion: no fade), box ' + first.h + ' px and New run at ' + first.top + ' fixed, fits: ' + bad.join(' ; '));
    // v1.82.0: the door frame takes the class colour (Magician a rainbow gradient), with a darker shade on top of it;
    // the inside of the door stays hatched. Gradient ids are unique in the svg.
    const FR = { warrior: '#f2b9b1', archer: '#c3e3b6', guardian: '#e4e7eb', mage: '#cde7f6', druid: '#dcc3a4' }, fbad = [];
    for (const c of Object.keys(LINE)) {
      await tapc(`#classes [data-cls="${c}"]`);
      const f = await p.evaluate(() => { const a = document.getElementById('art-cover'), fr = a.querySelector('.art-frame'), sh = a.querySelector('.art-shade');
        const ref = (v) => { const m = /url\(#([^)]+)\)/.exec(v || ''); return m && a.querySelector('linearGradient[id="' + m[1] + '"]'); };
        const ids = [...a.querySelectorAll('[id]')].map((e) => e.id), all = [...document.querySelectorAll('[id]')].map((e) => e.id);
        return { cls: a.getAttribute('data-frame'), fill: fr && fr.getAttribute('fill'), stops: fr && ref(fr.getAttribute('fill')) ? ref(fr.getAttribute('fill')).querySelectorAll('stop').length : 0,
          shade: sh && !!ref(sh.getAttribute('fill')), n: a.querySelectorAll('.art-frame').length, dup: ids.filter((i) => all.filter((x) => x === i).length > 1).length + (ids.length ? 0 : 1),
          under: fr && [...fr.parentNode.children].indexOf(fr) < [...fr.parentNode.children].findIndex((e) => e.tagName === 'g' && !e.classList.contains('art-die')) }; });
      const ok = f.cls === c && f.n === 1 && f.shade && f.dup === 0 && f.under && (c === 'magician' ? f.stops === 6 : f.fill === FR[c]);
      if (!ok) fbad.push(c + ' ' + JSON.stringify(f));
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'dice-cover-frame-' + c + '-' + W + '.png'), clip: await p.evaluate(() => { const r = document.getElementById('art-cover').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top + scrollY - 70), width: innerWidth, height: r.height + 230 }; }) });
    }
    check(!fbad.length, W + ' px v1.82.0 door frame: each class gets its frame colour (Magician rainbow), shaded, under the lines, unique ids: ' + fbad.join(' ; '));
    await p.reload(); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    check((await look()).art === 'hands', tag + ': a reload keeps the picked sketch (Magician)');
    // The fade: a new pick puts its layer over the old one for 200 ms, then only the new one is left.
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await tapc('#classes [data-cls="druid"]');
    const mid = await p.evaluate(() => { const g = document.querySelectorAll('#art-cover > g.art-l'); return { n: g.length, dur: getComputedStyle(g[g.length - 1]).transitionDuration, old: g[0].style.opacity }; });
    await p.waitForTimeout(350);
    const end = await look();
    check(mid.n === 2 && mid.dur === '0.2s' && mid.old === '0' && end.layers === 1 && end.h === first.h, tag + ': the fade (2 layers, 0.2s, then 1): ' + JSON.stringify(mid) + ' ' + end.layers);
    // Locked: a new phone shows the Warrior's sword; a stored bow the Archer has not opened falls back to the first bow.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await open({ won: -1, pick: 0 });
    let l = await look();
    check(l.art === 'sword' && l.line === LINE.warrior && l.h === first.h, tag + ': a new phone: the sword, the Warrior line: ' + JSON.stringify(l));
    await open({ won: 5, pick: 0, cls: 'archer', bow: 'acid' });
    l = await look();
    check(l.art === 'short' && l.line === LINE.archer, tag + ': a locked Acid Bow pick keeps the first bow sketch: ' + l.art);
    await cx.close();
  }
  });

  sec('coverdie', async (SEC_W) => {
  // ---- v1.81.0 at 390 and 320: the cover die shows the picked level. d6: Zen/L0 6, L1-L3 1-3. Mage d4: Zen/L0 4, L1-L3
  // (v1.89.0 levels 0-3: no more two d4 at L5). Magician: one d10 shows 10 or the level, the other four keep their dot. Tumble 250 ms, none
  // with reduced motion; the label does not change; a locked level does nothing ----
  const WANT = { sword: { 6: '6', 0: '6', 1: '1', 2: '2', 3: '3' }, oak: { 6: '4', 0: '4', 1: '1', 2: '2', 3: '3' },
    hands: { 6: '10', 0: '10', 1: '1', 2: '2', 3: '3' } };
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const open = async (lv) => {
      await p.goto(GAME);
      await p.evaluate((x) => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.level.v1', JSON.stringify(x)); }, lv);
      await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    };
    // What the die draws: each g.art-d with its face and the pips (or the number) it shows.
    const die = () => p.evaluate(() => { const a = document.getElementById('art-cover'), b = a.querySelectorAll(':scope > g.art-l'), box = b[b.length - 1].querySelector('.art-die');
      return { face: a.getAttribute('data-face'), label: a.getAttribute('aria-label'), boxes: a.querySelectorAll('.art-die').length, tumble: box.classList.contains('tumble'),
        dice: [...box.querySelectorAll(':scope > .art-d')].map((d) => { const pp = d.querySelector('.art-pips'), t = d.querySelector('text');
          return d.dataset.face + ':' + (pp ? pp.children.length : t ? 't' + t.textContent : '?'); }),
        all: box.children.length, sw: document.documentElement.scrollWidth }; });
    const tag = W + ' px v1.81.0 cover die';
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await open({ won: 5, pick: 0, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5 });
    for (const [c, w] of [['warrior', 'sword'], ['mage', 'oak'], ['magician', 'hands']]) {
      await tapc(`#classes [data-cls="${c}"]`); await tapc(`#weapons [data-wp="${w}"]`);
      const bad = []; let label = null;
      for (const lv of [6, 0, 1, 2, 3]) {
        await tapc(`#levels [data-lv="${lv}"]`);
        const d = await die(), want = WANT[w][lv];
        const pipsOk = w === 'hands' ? d.all === 5 && d.dice.join() === want + ':t' + want
          : d.dice.join() === want.split('+').map((n) => n + ':' + n).join();
        label = label || d.label;
        if (d.face !== want || !pipsOk || d.boxes !== 1 || d.tumble || d.label !== label || d.sw > W) bad.push(lv + ' ' + JSON.stringify(d));
      }
      check(!bad.length, tag + ': ' + c + ' Zen, L0-L3 draw ' + Object.values(WANT[w]).join(' ') + ' (reduced motion: no tumble, label kept): ' + bad.join(' ; '));
    }
    // The Mage at L3 (v1.89.0: the top level): one d4, in the box.
    await tapc('#classes [data-cls="mage"]'); await tapc('#levels [data-lv="3"]');
    const two = await p.evaluate(() => [...document.querySelectorAll('#art-cover .art-die > .art-d')].map((d) => { const r = d.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width)]; }));
    const box = await p.evaluate(() => { const r = document.getElementById('art-cover').getBoundingClientRect(); return [r.left, r.right]; });
    check(two.length === 1 && two[0][0] >= box[0] && two[0][1] <= box[1] && two[0][2] > 20, tag + ': Mage L3 one d4 in the box: ' + JSON.stringify(two));
    // The tumble: a new level re-draws only the die (one layer) and spins it 0.25 s; a new class does it too.
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await tapc('#levels [data-lv="2"]');
    const t1 = await p.evaluate(() => { const a = document.getElementById('art-cover'), b = a.querySelector('.art-die'); return { layers: a.querySelectorAll(':scope > g.art-l').length, on: b.classList.contains('tumble'), dur: getComputedStyle(b).animationDuration }; });
    await p.waitForTimeout(350);
    const t2 = await die();
    await tapc('#classes [data-cls="warrior"]');
    const t3 = await p.evaluate(() => { const b = document.querySelectorAll('#art-cover .art-die'); return b[b.length - 1].classList.contains('tumble'); });
    await p.waitForTimeout(350);
    check(t1.layers === 1 && t1.on && t1.dur === '0.25s' && !t2.tumble && t2.face === '2' && t3 && (await die()).face === '2', tag + ': the tumble (0.25s, one layer, gone after): ' + JSON.stringify(t1) + ' ' + t3);
    // Locked: with L1 won, L3 is locked; a tap does nothing and the die keeps the picked level.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await open({ won: 1, pick: 2 });
    await p.evaluate(() => document.querySelector('#levels [data-lv="3"]').click());
    const lk = await die();
    check(await p.isDisabled('#levels [data-lv="3"]') && lk.face === '2' && lk.dice.join() === '2:2', tag + ': a locked L3 keeps the L2 die: ' + JSON.stringify(lk));
    await cx.close();
  }
  });

  sec('lib', async (SEC_W) => {
  // ---- v1.80.0 the Library at 390 and 320: from the start screen and Pause, 8 tabs, search across tabs, '?' rows for what
  // was not met (seen in the meta save, back-filled from the run), Show all (kept), Escape, Short text, fits ----
  const LSHOTS = process.env.LIBSHOTS || SHOTS;
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const shot = async (name) => { if (LSHOTS && W === 390) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(LSHOTS, name + '-' + W + '.png') }); } };
    const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')) || {});
    const row = (key) => p.locator('#lib-body [data-key="' + key + '"]');
    const qn = () => p.locator('#lib-body .lb-q').count();
    const tab = async (id) => { await tapc('#lib-tabs [data-tab="' + id + '"]'); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 0, pick: 0, cls: 'warrior', wpn: 'sword' }));
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 3, earned: 3, own: [], played: { warrior: true }, seen: { c: { hammer: 1, nope: 1 }, f: { rat: 1 } } })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    // From the start screen: the button sits right under How to play.
    check(await p.isVisible('#lib-open') && await p.evaluate(() => document.getElementById('howto').nextElementSibling.id) === 'lib-open', W + ' px start screen: Library under How to play');
    await tapc('#lib-open'); await p.waitForSelector('#lib.on');
    check(await p.locator('#lib-tabs [role="tab"]').count() === 8 && await p.getAttribute('#lib-tabs [data-tab="basics"]', 'aria-selected') === 'true', W + ' px 8 tabs, Basics first');
    check(await p.locator('#lib-body .lb-row:not(.lb-q)').count() >= 20 && /Re-rolls/.test(await p.textContent('#lib-body')) && await p.evaluate(() => document.activeElement.id) === 'lib-q', W + ' px Basics rows; focus in the search box');
    check(await sw() <= W, W + ' px Basics fits (' + await sw() + ')');
    await shot('lib-basics');
    // Classes: the Warrior and its open weapons; the Archer (a run won opens it) shows, the Mage is a '?'.
    await tab('classes');
    check(/Path A/.test(await row('w:sword').textContent()) && /\+\+:/.test(await row('w:sword').textContent()) && await row('k:archer').count() === 1, W + ' px Classes: Sword with paths, the Archer open');
    check(await row('k:mage').evaluate((e) => e.classList.contains('lb-q') && e.textContent === '?' && /not met yet/.test(e.parentElement.textContent)) && await row('w:long').evaluate((e) => e.classList.contains('lb-q')), W + ' px Classes: Mage and Long Sword are ? rows');
    // Cards: seen (Hammer) and kit cards have text; an unseen pool card is a '?'.
    await tab('cards');
    check(/Takes/.test(await row('c:hammer').textContent()) && /Takes/.test(await row('c:shield').textContent()) && await row('c:bomb').evaluate((e) => e.classList.contains('lb-q')), W + ' px Cards: Hammer and Shield shown, Bomb a ?');
    check(await sw() <= W, W + ' px Cards fits');
    await shot('lib-cards');
    // Foes: the Bog Rat (fought) with health and moves; the slime a '?'.
    await tab('foes');
    check(/Health \d+/.test(await row('f:rat').textContent()) && /Moves, in order/.test(await row('f:rat').textContent()) && await row('f:slime').evaluate((e) => e.classList.contains('lb-q')), W + ' px Foes: Bog Rat shown, Slime a ?');
    // Arrow keys move along the tabs.
    await p.focus('#lib-tabs [data-tab="foes"]'); await p.keyboard.press('ArrowRight');
    check(await p.getAttribute('#lib-tabs [data-tab="pacts"]', 'aria-selected') === 'true' && await p.evaluate(() => document.activeElement.dataset.tab) === 'pacts' && await row('p:p-glass').count() === 1, W + ' px ArrowRight: Pacts & Threats');
    await tab('tree');
    check(await row('n:tough1').count() === 1 && await row('n:a-aim').count() === 1 && await qn() > 0, W + ' px Tree: Common and Archer boxes, closed trees are ? rows');
    // Search: across tabs, a heading per tab; '?' rows never match.
    await p.fill('#lib-q', 'bite');
    check(await row('f:rat').count() === 1 && await p.locator('#lib-body .lb-t').count() >= 1 && /match/.test(await p.textContent('#lib-n')) && !(await p.locator('#lib-body .lb-q').count()), W + ' px search "bite": the Bog Rat, ' + await p.textContent('#lib-n'));
    await p.fill('#lib-q', 'fury');
    const tabsHit = await p.$$eval('#lib-body .lb-sec', (s) => s.map((x) => x.dataset.tab).join(' '));
    check(/classes/.test(tabsHit) && /status/.test(tabsHit), W + ' px search "fury" spans tabs: ' + tabsHit);
    await p.fill('#lib-q', 'zzzz');
    check(/Nothing matches/.test(await p.textContent('#lib-body')), W + ' px search: nothing matches');
    await p.keyboard.press('Escape');
    check(await p.inputValue('#lib-q') === '' && await p.isVisible('#lib.on'), W + ' px Escape clears the search first');
    // Show all: no '?' rows, kept in the meta save and after a reload.
    await tab('cards');
    const q0 = await qn();
    await tapc('#lib-all');
    check(q0 > 0 && await qn() === 0 && await p.getAttribute('#lib-all', 'aria-pressed') === 'true' && (await meta()).libAll === true && /Takes/.test(await row('c:bomb').textContent()), W + ' px Show all: ' + q0 + ' ? rows gone, saved');
    await p.reload(); await p.waitForSelector('#cover.on'); await tapc('#lib-open'); await tab('classes');
    check(await qn() === 1 && /mana/i.test(await row('k:mage').textContent()), W + ' px Show all kept after a reload (v1.94.0: one ? row, the secret subclass)');
    await tapc('#lib-all');
    check(!(await meta()).libAll && await qn() > 0, W + ' px Show all off again');
    // Short text: still every row, still fits.
    await p.evaluate(() => localStorage.setItem('og.dice.short.v1', '1')); await p.reload(); await p.waitForSelector('#cover.on'); await tapc('#lib-open'); await tab('classes');
    check(await sw() <= W && (await row('w:sword').textContent()).length < 400 && await row('w:sword').locator('p').count() >= 4, W + ' px Short text: shorter lines, fits');
    await p.evaluate(() => localStorage.removeItem('og.dice.short.v1'));
    await p.keyboard.press('Escape');
    check(await p.isVisible('#cover.on') && await p.evaluate(() => document.activeElement.id) === 'lib-open', W + ' px Escape: back to the start screen, focus on Library');
    // A run: the start fight marks its foe and the gear as seen; Pause has Library, Back goes back to Pause.
    await p.fill('#code-in', 'RS-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    const foe = await p.evaluate(() => window.__dice.get().fight.foe), m = await meta();
    check(m.seen && m.seen.f[foe] === 1 && m.seen.f.rat === 1 && m.seen.c.sword === 1 && m.seen.c.cleaver === 1 && !('nope' in m.seen.c), W + ' px seen: the foe (' + foe + ') and the gear held');
    await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    check(await p.isVisible('#pz-lib'), W + ' px Pause: Library');
    await tapc('#pz-lib'); await p.waitForSelector('#lib.on');
    await tab('foes');
    check(await p.isHidden('#pause-ov') && /Health/.test(await row('f:' + foe).textContent()), W + ' px Library from Pause: the foe just met has its row');
    const t0 = await p.evaluate(() => window.__dice.get().elapsed); await p.waitForTimeout(400);
    check(await p.evaluate(() => window.__dice.get().elapsed) === t0, W + ' px the clock stays paused');
    await tapc('#lib-back');
    check(await p.isVisible('#pause-ov') && await p.evaluate(() => document.activeElement.id) === 'pz-lib', W + ' px Back: Pause again, focus on Library');
    await tapc('#resume'); await p.waitForSelector('#fight.on');
    check(await p.isHidden('#lib-open'), W + ' px no Library button in a fight');
    // Back-fill: a recorded run (Record stats) marks its deck, artifacts and foes at load.
    await p.evaluate(() => { localStorage.setItem('og.dice.rec.v1', JSON.stringify({ v: 1, on: false, player: '', cur: null, runs: [{ code: 'RS-1', deck: ['bomb+'], arts: ['sly'], picks: [{ f: 1, at: '1', o: ['net'] }], fx: [{ foe: 'golem', kind: 'boss' }] }] })); });
    await p.reload(); await p.waitForTimeout(400);
    const m2 = await meta();
    check(m2.seen.c.bomb === 1 && m2.seen.c.net === 1 && m2.seen.a.sly === 1 && m2.seen.f.golem === 1, W + ' px back-fill from recorded runs: Bomb, Net, Sly Die, Stone Golem');
    if (await p.isVisible('#resume')) { await tapc('#resume'); }
    await tapc('#pause'); await tapc('#pz-lib'); await tab('arts');
    check(/Tap to use/.test(await row('a:sly').textContent()) && await sw() <= W, W + ' px Sly Die: Tap to use');
    await shot('lib-arts');
    await cx.close();
  }
  });
  sec('pausecol', async (SEC_W) => {
  // ---- v1.82.1 at 390 and 320: the Pause buttons in one column (user: 'buttons are all over the place'). Every button
  // the same width and at least 44 px high, top to bottom in the markup order (= Tab order), no overlap, Resume first,
  // Resign last; Fight speed as wide as the column; fits; Escape closes the Resign ask, else resumes ----
  const WANT = 'pz-turn pz-fight pz-perks pz-lib pz-short pz-icons pz-speed pz-exit pz-cover pz-resign resume';   // v1.153.0 Resume last; v1.168.2 Exit to menu (a fight hides the page header)
  for (const W of SEC_W) for (const [cls, wpn, sh] of [['warrior', 'sword', 0], ['magician', 'hands', 1]]) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const lay = () => p.evaluate(() => {
      const col = document.querySelector('#pause-ov .pz-col'), cr = col.getBoundingClientRect();
      const its = [...col.querySelectorAll('.btn:not(.pz-speed .btn), .pz-speed')].filter((b) => b.offsetParent && !b.closest('.resign-ask')).map((b) => { const r = b.getBoundingClientRect(); return { id: b.id || '?', l: r.left, w: r.width, t: r.top, b: r.bottom, h: r.height }; });
      const sp = [...col.querySelectorAll('.pz-speed .btn')].map((b) => b.getBoundingClientRect()).map((r) => [r.left, r.right, r.height]);
      return { its, sp, cw: cr.width, sw: document.documentElement.scrollWidth, pz: !!window.__dice.get().paused };
    });
    const bad = (L) => {
      const out = [];
      L.its.forEach((x, i) => { if (Math.abs(x.w - L.cw) > 1 || Math.abs(x.l - L.its[0].l) > 1) out.push(x.id + ' width ' + x.w); if (x.h < 44) out.push(x.id + ' h ' + x.h); if (i && x.t < L.its[i - 1].b - 0.5) out.push(x.id + ' overlaps'); });
      L.sp.forEach((r, i) => { if (r[2] < 44 || (i && r[0] < L.sp[i - 1][1] - 0.5)) out.push('speed ' + i); });
      if (L.sw > W) out.push('sw ' + L.sw);
      return out;
    };
    await p.goto(GAME);
    await p.evaluate(([cls, wpn, sh]) => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 3, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5, cls, wpn })); if (sh) localStorage.setItem('og.dice.short.v1', '1');
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 5, earned: 300, own: ['tough1'], played: { warrior: true, magician: true } })); }, [cls, wpn, sh]);
    {
      const tag = W + ' px v1.82.1 Pause ' + cls + (sh ? ' + Short text' : '');
      await p.goto(GAME); await p.waitForSelector('#cover.on');
      await p.fill('#code-in', 'RFN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
      await tapc('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
      let L = await lay();
      check(L.its.map((x) => x.id === '?' ? 'pz-speed' : x.id).join(' ') === WANT, tag + ': the buttons top to bottom: ' + L.its.map((x) => x.id).join(' '));
      check(!bad(L).length, tag + ': one column, same width (' + Math.round(L.cw) + '), 44 px, no overlap, fits: ' + bad(L).join(', '));
      // Tab order = what you see: from Resume, Tab walks the same buttons down.
      const want = await p.evaluate(() => [...document.querySelectorAll('#pause-ov .pz-col button, #pause-ov .pz-col a.btn')].filter((b) => b.offsetParent && !b.disabled).map((b) => b.id || b.dataset.speed));
      await p.focus('#' + want[0]); const tabs = [want[0]];   // v1.153.0 Resume is last: start at the top button
      for (let i = 1; i < want.length; i++) { await p.keyboard.press('Tab'); tabs.push(await p.evaluate(() => document.activeElement.id || document.activeElement.dataset.speed || '?')); }
      check(want.length >= 9 && tabs.join(' ') === want.join(' '), tag + ': Tab order matches: ' + tabs.join(' '));
      check(await p.$eval('#pz-resign', (b) => getComputedStyle(b).color) !== await p.$eval('#pz-lib', (b) => getComputedStyle(b).color), tag + ': Resign is red');
      // Resign ask: Escape closes it (still paused), a second Escape resumes.
      await tapc('#pz-resign');
      L = await lay();
      check(await p.isVisible('#pz-rask') && !bad(L).length && await p.$eval('#pz-ryes', (b) => b.getBoundingClientRect().height) >= 44, tag + ': the Resign ask fits under the column: ' + bad(L).join(', '));
      await p.keyboard.press('Escape');
      check(await p.isHidden('#pz-rask') && await p.isVisible('#pz-resign') && (await lay()).pz && await p.evaluate(() => document.activeElement.id) === 'pz-resign', tag + ': Escape closes the Resign ask, still paused');
      await p.keyboard.press('Escape');
      check(await p.isHidden('#pause-ov') && !(await p.evaluate(() => window.__dice.get().paused)) && await p.isVisible('#fight.on'), tag + ': Escape resumes');
      if (W === 390 && SHOTS) { await tapc('#pause'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, 'v1821-pause-' + cls + '-' + W + '.png') }); await p.keyboard.press('Escape'); }
    }
    await cx.close();
  }
  });
  sec('rewardfit', async (SEC_W) => {
  // ---- v1.82.1 at 390 and 320 (user screenshot: the reward cards ran off the right edge with Short text on): every reward
  // card ends inside the screen padding and the page does not scroll sideways, Short text on and off. Guardian elite
  // (gear + and artifacts, Old Scar), Magician hone, Druid belt item, Trail Gifts ----
  const SC = {
    guardian: ['guardian', 'shield', `s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'elite', turns: 9, points: 250, gold: 20, key: true, hp: 7 }; s.offer = [{ t: 'gear', id: 'retaliate', up: true }, { t: 'art', id: 'early' }, { t: 'gear', id: 'unbreak', up: true }, { t: 'art', id: 'heart' }];`],
    magician: ['magician', 'hands', `s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'elite', turns: 4, points: 250, gold: 20, key: true, hp: 7 }; s.offer = [{ t: 'hone', id: s.gear[0].id, n: 1, more: true }, { t: 'art', id: 'early' }, { t: 'reroll' }];`],
    druid: ['druid', 'oak', `s.fight = null; s.phase = 'reward'; s.won = { foe: 'rat', kind: 'fight', turns: 4, points: 120, gold: 10, key: false, hp: 2 }; s.offer = [{ t: 'item', id: 'shiftstep', up: false }, { t: 'heart' }, { t: 'art', id: 'early' }];`],
    gift: ['warrior', 'sword', `s.floor = 2; s.path.push([]); s.cleared.push([]); s.at = -1; s.phase = 'gift'; s.giftOffer = ['cloak', 'edge', 'flip'];`],
  };
  for (const W of SEC_W) {
    const bad = [];
    for (const sh of [0, 1]) for (const [k, [cls, wpn, js]] of Object.entries(SC)) {
      // Its own context each time: the page saves the run on pagehide, so one page would come back paused.
      const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
      const p = await cx.newPage();
      p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
      await p.goto(GAME);
      await p.evaluate(([c, w, x]) => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
        if (x) localStorage.setItem('og.dice.short.v1', '1');
        localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 3, wonA: 5, wonM: 5, wonG: 5, wonD: 5, wonK: 5, cls: c, wpn: w })); }, [cls, wpn, sh]);
      await p.goto(GAME); await p.waitForSelector('#cover.on');
      await p.fill('#code-in', 'R3GS-58559'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
      await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, js);
      await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume');
      await p.waitForSelector(k === 'gift' ? '#gift.on' : '#pick.on');
      const m = await p.evaluate(() => { const els = [...document.querySelectorAll('#picks .pick, #gifts-pick .gcard')].filter((e) => e.offsetParent);
        return { n: els.length, right: Math.max(...els.map((e) => e.getBoundingClientRect().right)), sw: document.documentElement.scrollWidth, iw: innerWidth,
          kinds: els.every((e) => { const q = e.querySelector('.kind'); return !q || q.getBoundingClientRect().right <= e.getBoundingClientRect().right; }) }; });
      if (m.n < 3 || m.right > m.iw - 8 || m.sw > m.iw || !m.kinds) bad.push(k + (sh ? ' short' : '') + ' ' + JSON.stringify(m));
      if (W === 390 && SHOTS && k === 'guardian' && sh) await p.screenshot({ path: path.join(SHOTS, 'v1821-reward-guardian-short-' + W + '.png') });
      await cx.close();
    }
    check(!bad.length, W + ' px v1.82.1 reward cards fit (right edge <= width - 8, no sideways scroll), Short text on and off, gear/artifact/hone/item/gift/elite: ' + bad.join(' ; '));
  }
  });
  sec('r4', async (SEC_W) => {
  // ---- v1.85.0 at 390 and 320: the Pip shop (cover button, buy / take back, 2 kinds x 2, Packrat 3), a run carries the
  // kit onto the belt (x2 tag, a tap uses one), the split class tree (2 lanes, rows, fits), respec shows 70%, first-win line ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    let asked = '';
    p.on('dialog', (d) => { asked = d.message(); d.accept(); });
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 3, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3, cls: 'warrior', wpn: 'sword' }));
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 100, earned: 300, tv: 2, own: ['w-start', 'w-max'], paid: { 'w-start': 5, 'w-max': 10 }, played: { warrior: true }, used: { sword: true } })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    const order = await p.evaluate(() => { const a = document.getElementById('shopbtn'), b = document.getElementById('new'); return !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)); });
    check(order && /one-run items/.test(await p.textContent('#shop-sub')), W + ' px v1.85.0 Pip shop button on the start screen, before New run');
    await p.click('#shopbtn'); await p.waitForSelector('#shop.on');
    const rows = await p.$$eval('#sh-list .shitem', (els) => els.length);
    check(rows >= 6 && rows <= 8, W + ' px shop: ' + rows + ' items');
    await p.click('[data-buy="sguard"]'); await p.click('[data-buy="sguard"]'); await p.click('[data-buy="stonic"]');
    await p.evaluate(() => document.querySelector('[data-buy="soil"]').click());   // a 3rd kind: refused (aria-disabled, still says why)
    let st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(st.pips === 100 - 10 - 10 - 12 && st.kit.sguard === 2 && st.kit.stonic === 1 && !st.kit.soil, W + ' px shop: buy 2 Guard Charm + 1 Tonic (32 Pips), a 3rd kind refused: ' + JSON.stringify(st.kit) + ' ' + st.pips);
    await p.click('[data-back="stonic"]');
    st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(st.pips === 80 && !st.kit.stonic, W + ' px shop: take one back for its Pips');
    await p.click('[data-buy="stonic"]');
    check(/Guard Charm \u00d72, Tonic \u00d71/.test(await p.textContent('#sh-bag')), W + ' px shop: the bag line');
    const fit = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, small: [...document.querySelectorAll('#sh-list button')].filter((b) => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).length }));
    check(fit.sw <= fit.iw && !fit.small, W + ' px shop fits, buttons 44 px: ' + JSON.stringify(fit));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'v185-shop-' + W + '.png'), fullPage: true });
    // The tree: Warrior class tab, 2 lanes, rows; respec shows 70%.
    await p.click('#sh-done'); await p.click('#treebtn'); await p.waitForSelector('#tree.on');
    await p.click('#tr-tabs [data-tab="classes"]'); await p.click('#tr-cls [data-tab="warrior"]');
    const tr = await p.evaluate(() => { const ns = [...document.querySelectorAll('#tr-grid .tnode')], r = ns.map((n) => n.getBoundingClientRect());
      let over = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) over++; }
      return { n: ns.length, over, sw: document.documentElement.scrollWidth, iw: innerWidth, w: Math.round(Math.min(...r.map((x) => x.width))), lab: document.getElementById('tr-respec').textContent }; });
    check(tr.n === 18 && !tr.over && tr.sw <= tr.iw && tr.w >= (W === 320 ? 58 : 74), W + ' px v1.85.0 Warrior tree: 17 boxes + the signature box, none overlap, fits, lane >= ' + (W === 320 ? 58 : 74) + ' px: ' + JSON.stringify(tr));
    check(/Respec Warrior class: 10 Pips back/.test(tr.lab), W + ' px respec label: 70% of 15 = 10: ' + tr.lab);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'v185-tree-warrior-' + W + '.png'), fullPage: true });
    await p.click('#tr-respec');
    check(/10 of the 15 Pips you paid back \(70%\)/.test(asked), W + ' px respec ask shows the refund: ' + asked);
    st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(st.own.length === 0 && st.pips === 80 - 12 + 10, W + ' px respec: 10 Pips back');
    // A run carries the kit: belt chips with x2 / x1, a tap uses one.
    await p.click('#tr-done'); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    const belt = await p.evaluate(() => window.__dice.get().belt);
    check(!Object.keys(st.kit || {}).length && belt.length === 2 && belt[0].n === 2, W + ' px a new run takes the kit onto its belt: ' + JSON.stringify(belt));
    await p.evaluate(() => { const s = window.__dice.get(); Dice.startFight(s, 'rat', 0, false, false); s.hp = 10; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#fight.on');
    const tag = await p.$$eval('#me-kbelt .bitem.shop .usetag', (els) => els.map((e) => e.textContent));
    check(tag.join() === '\u00d72,\u00d71', W + ' px belt: shop items show x2 / x1: ' + tag);
    const b0 = await p.evaluate(() => window.__dice.get().fight.pBlock);
    await p.click('#me-kbelt [data-item="sguard"]');
    const after = await p.evaluate(() => ({ blk: window.__dice.get().fight.pBlock, n: window.__dice.get().belt[0].n, tag: document.querySelector('#me-kbelt [data-item="sguard"] .usetag').textContent }));
    check(after.blk === b0 + 6 && after.n === 1 && after.tag === '\u00d71', W + ' px Guard Charm: block 6, one left (x1): ' + JSON.stringify(after));
    const bf = await p.evaluate(() => { const b = document.getElementById('me-kbelt').getBoundingClientRect(); return { r: b.right, iw: innerWidth, sw: document.documentElement.scrollWidth }; });
    check(bf.r <= bf.iw && bf.sw <= bf.iw, W + ' px belt fits: ' + JSON.stringify(bf));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'v185-belt-' + W + '.png') });
    // First win with a weapon: the floor 3 boss falls (a Thorn Shield kill): the run-over line and Stats.
    await p.evaluate(() => { const s = window.__dice.get(); s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]];
      Object.assign(s.fight, { foe: 'king', hp: 2, block: 0, guard: 0, stun: false, traits: [], phase2: true }); s.gear.push({ id: 'thorns', up: false }); s.order = null; s.fight.dice[0].v = 2; s.fight.dice[0].on = -1; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#fight.on');
    const gl = await p.evaluate(() => window.__dice.get().gear.length);
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="' + (gl - 1) + '"]');
    await p.waitForSelector('#over.on', { timeout: 4000 }).catch(() => {});
    const fwl = await p.evaluate(() => { const e = document.getElementById('ov-fw'); return e ? e.textContent : ''; });
    const fws = await p.evaluate(() => ({ fw: JSON.parse(localStorage.getItem('og.dice.meta.v1')).fw, sum: (Stats.summary('dice').sums || {}).firstwin }));
    check(/First win with the Sword: \+50 Pips/.test(fwl) && fws.fw && fws.fw.sword === 1, W + ' px run won: the first-win line, once a weapon: ' + fwl + ' ' + JSON.stringify(fws));
    check(!ext.length, W + ' px r4: no outside requests');
    await cx.close();
  }
  // Packrat (one width): 3 kinds in the shop; a run with it has no Herbs chip.
  const cx = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await cx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(GAME);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.dice.speed.v1', 'off');
    localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 3, cls: 'warrior', wpn: 'sword' }));
    localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 100, earned: 300, tv: 2, own: ['p-pack'], paid: { 'p-pack': 30 }, ach: { 'p-pack': 1 }, played: { warrior: true }, used: { sword: true } })); });
  await p.goto(GAME); await p.waitForSelector('#cover.on');
  await p.click('#shopbtn'); await p.waitForSelector('#shop.on');
  for (const id of ['sguard', 'stonic', 'soil']) await p.click('[data-buy="' + id + '"]');
  let st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
  check(Object.keys(st.kit).length === 3 && /3 kinds at most \(Packrat\)/.test(await p.textContent('#sh-note')), 'v1.85.0 Packrat: 3 kinds in the shop');
  await p.click('#sh-done'); await p.fill('#code-in', 'R3SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
  await p.evaluate(() => { const s = window.__dice.get(); Dice.startFight(s, 'rat', 0, false, false); localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
  await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume');
  await p.waitForSelector('#fight.on');
  const pk = await p.evaluate(() => ({ herb: !!document.querySelector('#me-kbelt .chip.herb:not([hidden])'), items: document.querySelectorAll('#me-kbelt .bitem.shop').length }));
  check(!pk.herb && pk.items === 3, 'v1.85.0 Packrat run: no Herbs chip, 3 shop items on the belt: ' + JSON.stringify(pk));
  await cx.close();
  });
  sec('sig', async (SEC_W) => {
  // ---- v1.87.0 at 390 and 320: the signature box on the class tree (a lock and its task, the sheet, open after the task,
  // buy), the pop when a task is done in a run, the Library row (Locked / Open), the Stats table. SIG_SHOTS (env): the tree shots ----
  const SIGSH = process.env.SIG_SHOTS || SHOTS;
  if (SIGSH) fs.mkdirSync(SIGSH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    const meta = (o) => p.evaluate((o) => { localStorage.setItem('og.dice.meta.v1', JSON.stringify(Object.assign({ pips: 100, earned: 300, tv: 2, own: ['w-start', 'w-max'], paid: { 'w-start': 5, 'w-max': 10 }, played: { warrior: true, guardian: true }, used: { sword: true } }, o))); }, o);
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.rec.v1', JSON.stringify({ v: 1, on: true, player: '', runs: [], cur: null }));
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 3, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3, cls: 'warrior', wpn: 'sword' })); });
    await meta({});
    const tree = async () => { await p.goto(GAME); await p.waitForSelector('#cover.on'); await p.click('#treebtn'); await p.waitForSelector('#tree.on'); await p.click('#tr-tabs [data-tab="classes"]'); await p.click('#tr-cls [data-tab="warrior"]'); };
    const look = () => p.evaluate(() => { const b = document.querySelector('#tr-grid .trsig .tnode'), t = document.querySelector('#tr-grid .trsig-task'), g = document.getElementById('tr-grid').getBoundingClientRect(), r = b && b.getBoundingClientRect();
      return { id: b && b.dataset.node, lock: !!(b && b.querySelector('.tnd svg')), cls: b && b.className, say: b && b.getAttribute('aria-label'), task: t && t.textContent, sw: document.documentElement.scrollWidth, iw: innerWidth, inside: !!r && r.left >= g.left && r.right <= g.right + 1 }; });
    await tree();
    let l = await look();
    check(l.id === 'p-wild' && l.lock && /locked/.test(l.cls) && /To open: As the Guardian, fill your Grudge to 10/.test(l.task) && /Locked: As the Guardian/.test(l.say) && l.sw <= l.iw && l.inside,
      W + ' px v1.87.0 Warrior tree: the Wild Fury signature box, a lock, its task (as the Guardian), fits: ' + JSON.stringify(l));
    if (SIGSH) await p.screenshot({ path: path.join(SIGSH, 'v187-sig-locked-' + W + '.png'), fullPage: true });
    await p.click('#tr-grid .trsig .tnode'); await p.waitForSelector('#tsheet:not([hidden])');
    const sh = await p.evaluate(() => ({ state: document.getElementById('tsh-state').textContent, rows: document.getElementById('tsh-rows').textContent, buy: document.getElementById('tsh-buy').textContent, dis: document.getElementById('tsh-buy').disabled }));
    check(sh.state === 'Locked' && /Up.*Each Fury stack deals \d+ more/.test(sh.rows) && /But.*Max health/.test(sh.rows) && /Open.*As the Guardian.*Task: not done yet/.test(sh.rows) && sh.dis && sh.buy === 'Locked',
      W + ' px the sheet: Up, But, Open (the task, not done), Locked: ' + JSON.stringify(sh));
    await p.click('#tsh-close');
    // The task done (Guardian runs): open, buy it, owned.
    await meta({ ach: { 'p-wild': 1 } }); await tree();
    l = await look();
    check(!l.lock && /can/.test(l.cls) && /Task done/.test(l.task), W + ' px task done: the box can be bought: ' + JSON.stringify(l));
    await p.click('#tr-grid .trsig .tnode'); await p.waitForSelector('#tsheet:not([hidden])'); await p.click('#tsh-buy');
    l = await look();
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(/owned/.test(l.cls) && st.own.includes('p-wild') && st.pips === 70, W + ' px bought for 30 Pips, owned: ' + JSON.stringify(l) + ' ' + st.pips);
    if (SIGSH) { await p.waitForTimeout(2800); await p.screenshot({ path: path.join(SIGSH, 'v187-sig-open-' + W + '.png'), fullPage: true }); }   // after the toast
    // Library (Tree tab): Locked / Open; Stats: the table.
    await p.click('#tr-done'); await p.waitForSelector('#cover.on'); await p.click('#lib-open'); await p.waitForSelector('#lib.on'); await p.click('#lib-tabs [data-tab="tree"]');
    const lib = await p.evaluate(() => ({ w: (document.querySelector('[data-key="n:p-wild"]') || {}).textContent || '', o: (document.querySelector('[data-key="n:p-oath"]') || {}).textContent || '' }));
    check(/Open/.test(lib.w) && /Done/.test(lib.w) && /Locked/.test(lib.o) && /To open: As the Warrior/.test(lib.o), W + ' px Library: Wild Fury open, Thorn Oath locked with its task: ' + JSON.stringify(lib));
    await p.click('#lib-back'); await p.waitForSelector('#cover.on'); await p.click('#stats-open'); await p.waitForSelector('#stats.on');
    const sx = await p.evaluate(() => { const t = [...document.querySelectorAll('#sx-tables caption')].find((c) => /Signature/.test(c.textContent)); return t ? t.textContent + ' | ' + t.parentElement.querySelector('tbody').textContent : ''; });
    check(/Signature boxes: 1 of 6 open/.test(sx) && /Wild Fury.*Guardian.*Owned/.test(sx), W + ' px Stats: the signature table: ' + sx);
    await p.click('#sx-back').catch(() => {});
    // A task done in a run: the pop says so (a Guardian fight, Grudge filled to 10 the 3rd time).
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    await p.evaluate(() => { const lv = JSON.parse(localStorage.getItem('og.dice.level.v1')); lv.cls = 'guardian'; lv.wpn = 'tower'; localStorage.setItem('og.dice.level.v1', JSON.stringify(lv)); });
    await p.fill('#code-in', 'R1GT-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.evaluate(() => { const s = window.__dice.get(); Dice.startFight(s, 'rat', 0, false, false); s.ach.g10 = 2; s.fight.grudge = 0; Dice.grudgeAdd(s, 10); localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector('#fight.on');
    const pop = await p.textContent('#sigpop');
    const pf = await p.evaluate(() => { const r = document.getElementById('sigpop').getBoundingClientRect(); return { l: r.left, r: r.right, iw: innerWidth }; });
    check(/Task done! Wild Fury \(Warrior tree\) opens when this run ends/.test(pop) && pf.l >= 0 && pf.r <= pf.iw, W + ' px the task pop in the fight: ' + pop + ' ' + JSON.stringify(pf));
    await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#fight.on');
    check(!(await p.textContent('#sigpop')), W + ' px the pop shows once');
    check(!ext.length, W + ' px sig: no outside requests');
    await cx.close();
  }
  });
  sec('won', async (SEC_W) => {
  // ---- v1.88.0 at 390 and 320: won before. The class and weapon picks show a tick and the best level won; the level
  // picks show a tick for each level won with the picked class + weapon, a flame with the threat points on level 3;
  // aria-labels say so; an old save is read in once. v1.89.0: the save's old level 5 key (7 points) is level 3 now. WON_SHOTS (env): the start screen shots ----
  const WSH = process.env.WON_SHOTS || SHOTS;
  if (WSH) fs.mkdirSync(WSH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 5, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3, cls: 'warrior', wpn: 'sword' }));
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 40, earned: 300, tv: 2, own: [], played: { warrior: true }, used: { sword: true }, wonV: 1,
        won: { c: { warrior: { 0: 0, 3: 0, 5: 7, z: 0 }, archer: { 2: 0 }, druid: { '?': 0 } }, w: { sword: { 0: 0, 3: 0, 5: 7, z: 0 }, dual: { 1: 0 }, short: { 2: 0 }, wolf: { '?': 0 } } } })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    const look = () => p.evaluate(() => {
      const one = (b) => { const m = b.querySelector('.won-mk, .won-tk'), f = b.querySelector('.won-thr'), r = b.getBoundingClientRect(), mr = m && m.getBoundingClientRect(), n = b.querySelector('span:not(.won-mk):not(.won-tk):not(.won-thr)'), nr = n && n.getBoundingClientRect();
        return { won: b.dataset.won || '', mk: m ? m.textContent : null, thr: f ? f.textContent : null, say: b.getAttribute('aria-label'),
          inside: !mr || (mr.left >= r.left && mr.right <= r.right + 0.5 && mr.top >= r.top && mr.bottom <= r.bottom + 0.5),
          clear: !mr || !nr || mr.right <= nr.left || mr.left >= nr.right || mr.bottom <= nr.top || mr.top >= nr.bottom }; };
      const all = (sel, k) => Object.fromEntries([...document.querySelectorAll(sel + ' button')].map((b) => [b.dataset[k], one(b)]));
      return { cls: all('#classes', 'cls'), wp: all('#weapons', 'wp'), lv: all('#levels', 'lv'), sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
    let l = await look();
    const fits = (o) => Object.values(o).every((x) => x.inside && x.clear);
    check(l.cls.warrior.mk === 'L3' && /Warrior, won at level 3/.test(l.cls.warrior.say) && l.cls.archer.mk === 'L2' && l.cls.druid.mk === '' && /won before/.test(l.cls.druid.say) &&
      l.cls.mage.mk === null && !/won/.test(l.cls.mage.say) && fits(l.cls) && l.sw <= l.iw,
      W + ' px v1.88.0 class picks: Warrior tick L3 (an old L5 win), Archer L2, Druid a tick (level not known), Mage none, inside, clear of the name: ' + JSON.stringify(l.cls));
    check(l.wp.sword.mk === 'L3' && /Sword, won at level 3/.test(l.wp.sword.say) && l.wp.dual.mk === 'L1' && l.wp.long.mk === null && fits(l.wp),
      W + ' px weapon picks: Sword L3, Dual Swords L1, Long Sword none: ' + JSON.stringify(l.wp));
    check(Object.keys(l.lv).join() === '0,1,2,3,6' && l.lv[0].won === '0' && l.lv[3].won === '3' && l.lv[6].won === 'z' && !l.lv[1].won && !l.lv[2].won && l.lv[3].thr === '7' &&
      /Level 3, won with 7 threat points/.test(l.lv[3].say) && !/won/.test(l.lv[1].say) && fits(l.lv),
      W + ' px level picks (Sword): ticks on 0, 3, Zen; a flame 7 on 3; aria: ' + JSON.stringify(l.lv));
    if (WSH) await p.screenshot({ path: path.join(WSH, 'won-marks-sword-' + W + '.png'), fullPage: true });
    // Dual Swords: its own levels (1 only).
    await p.click('#weapons [data-wp="dual"]');
    l = await look();
    check(l.lv[1].won === '1' && !l.lv[0].won && !l.lv[3].won && !l.lv[3].thr, W + ' px Dual Swords picked: the level ticks follow it (1 only): ' + JSON.stringify(l.lv));
    // The Archer: Short Bow L2.
    await p.click('#classes [data-cls="archer"]');
    l = await look();
    check(l.wp.short.mk === 'L2' && l.wp.longbow.mk === null && l.lv[2].won === '2' && Object.values(l.lv).filter((x) => x.won).length === 1, W + ' px Archer: Short Bow L2, level 2 ticked: ' + JSON.stringify(l.wp));
    if (WSH) await p.screenshot({ path: path.join(WSH, 'won-marks-archer-' + W + '.png'), fullPage: true });
    // Stats: the Won before table.
    await p.click('#stats-open'); await p.waitForSelector('#stats.on');
    const wt = await p.evaluate(() => { const t = [...document.querySelectorAll('#sx-tables caption')].find((c) => c.textContent === 'Won before'); return t ? [...t.parentElement.querySelectorAll('tbody tr')].map((r) => r.textContent) : null; });
    check(wt && wt.length === 4 && /^SwordWarriorL30 3\+7 Zen$/.test(wt[0]) && /^WolfDruid\u2713level not known$/.test(wt[3]) && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)),
      W + ' px Stats: the Won before table (Sword, Dual Swords, Short Bow, Wolf): ' + JSON.stringify(wt));
    await p.click('#sx-back').catch(() => {});
    // An old save (no won): read in once from the level save.
    await p.evaluate(() => { localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 2, pick: 0, wonA: 2, cls: 'archer', bow: 'short' })); localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 5, earned: 5, tv: 2, own: [] })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    l = await look();
    const mst = await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    check(l.cls.archer.mk === 'L2' && l.cls.warrior.mk === null && mst.wonV === 1 && mst.won.c.archer['2'] === 0, W + ' px an old save: the Archer best level read in (L2), kept: ' + JSON.stringify(mst.won));
    check(!ext.length, W + ' px won: no outside requests');
    await cx.close();
  }
  });
  sec('pactsw', async (SEC_W) => {
  // ---- v1.88.2 at 390 and 320: a held pact switches on or off for free (the tree sheet, Your perks on the start screen);
  // off = no effect, no slot; 2 on at most (a 3rd is greyed with a hint); a run keeps its pacts. PSW_SHOTS (env): the shots ----
  const PSH = process.env.PSW_SHOTS || SHOTS;
  if (PSH) fs.mkdirSync(PSH, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 5, pick: 3, cls: 'warrior', wpn: 'sword' }));
      // a v1.87.0 save: 2 pacts held, no off (both on, as before)
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 100, earned: 300, tv: 2, own: ['p-glass', 'p-paid'], paid: { 'p-glass': 30, 'p-paid': 30 }, played: { warrior: true }, used: { sword: true }, ach: Object.fromEntries(DiceMeta.ACH.map((a) => [a.id, a.need])) })); });
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    const tree = async () => { await p.goto(GAME); await p.waitForSelector('#cover.on, #map.on', { state: 'attached' }); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover'); await p.waitForSelector('#cover.on'); await p.click('#treebtn'); await p.waitForSelector('#tree.on'); await p.click('#tr-tabs [data-tab="pact"]'); };
    const node = (id) => p.evaluate((id) => { const b = document.querySelector('#tr-grid .tnode[data-node="' + id + '"]'); return { cls: b.className, say: b.getAttribute('aria-label'), dot: b.querySelector('.tnd').textContent, h: document.getElementById('tr-pon').textContent }; }, id);
    const sheet = () => p.evaluate(() => { const b = document.getElementById('tsh-sw'), r = document.getElementById('tsheet').getBoundingClientRect(), br = b.getBoundingClientRect();
      return { hid: b.hidden, buyHid: document.getElementById('tsh-buy').hidden, pr: b.getAttribute('aria-pressed'), dis: b.disabled,
        // v1.169.1 the switch shows On | Off; t = its label + the part filled in (white text on a fill)
        t: b.firstElementChild.textContent + [...b.querySelectorAll('.psw-seg > span')].filter((s) => getComputedStyle(s).color === 'rgb(255, 255, 255)' && getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)').map((s) => s.textContent).join(''), st: document.getElementById('tsh-state').textContent, why: document.getElementById('tsh-why').textContent,
        fit: r.left >= 0 && r.right <= innerWidth + 1 && br.right <= r.right + 1 && br.height >= 44 && document.documentElement.scrollWidth <= innerWidth }; });
    await tree();
    let n = await node('p-glass');
    check(/pon/.test(n.cls) && /Held, on/.test(n.say) && /on 2\/2/.test(n.h), W + ' px v1.88.2 an old save: both held pacts on: ' + JSON.stringify(n));
    await p.click('#tr-grid .tnode[data-node="p-glass"]'); await p.waitForSelector('#tsheet:not([hidden])');
    let sh = await sheet();
    check(!sh.hid && sh.buyHid && sh.pr === 'true' && !sh.dis && /Use in runs/.test(sh.t) && /On$/.test(sh.t) && sh.st === 'Held \u00b7 on' && sh.fit, W + ' px a held pact\u2019s sheet: the switch (on) in place of Buy: ' + JSON.stringify(sh));
    await p.click('#tsh-sw');
    sh = await sheet(); let mt = await meta();
    check(sh.pr === 'false' && /Off$/.test(sh.t) && sh.st === 'Held \u00b7 off' && /no run gets it/.test(sh.why) && mt.off && mt.off['p-glass'] === 1 && mt.pips === 100 && mt.own.includes('p-glass'),
      W + ' px switched off: free, still held, saved: ' + JSON.stringify(sh) + ' ' + JSON.stringify(mt.off) + ' ' + mt.pips);
    if (PSH && W === 390) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(PSH, 'pact-switch-off-390.png') }); }
    await p.click('#tsh-close');
    n = await node('p-glass');
    check(/poff/.test(n.cls) && /Held, off/.test(n.say) && n.dot === 'Off' && /on 1\/2/.test(n.h), W + ' px the tree: Glass Heart shows Off, 1 of 2 on: ' + JSON.stringify(n));
    // The free slot: a 3rd pact can be bought; then the off one cannot come on (greyed, with a hint).
    await p.click('#tr-grid .tnode[data-node="p-heavy"]'); await p.waitForSelector('#tsheet:not([hidden])'); await p.click('#tsh-buy');
    mt = await meta();
    check(mt.own.includes('p-heavy') && mt.pips === 70, W + ' px a 3rd pact bought into the free slot: ' + JSON.stringify(mt.own));
    await p.click('#tr-grid .tnode[data-node="p-glass"]'); await p.waitForSelector('#tsheet:not([hidden])');
    sh = await sheet();
    check(sh.dis && sh.pr === 'false' && /2 pacts are on\. Switch one off first\./.test(sh.why), W + ' px 2 on: the off pact\u2019s switch is greyed with a hint: ' + JSON.stringify(sh));
    if (PSH && W === 390) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(PSH, 'pact-switch-full-390.png') }); }
    await p.click('#tsh-close');
    check(/on 2\/2 \u00b7 held 3/.test((await node('p-glass')).h), W + ' px the header: on 2/2 \u00b7 held 3');
    // A run starts with Glass Heart off: no pact hit, full health.
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R1SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    let rs = await p.evaluate(() => { const s = window.__dice.get(); return { pact: s.pact, hp: s.maxHp, own: s.perkOwn }; });
    check(rs.pact && !rs.pact.hit && rs.pact.rr === 3 && rs.pact.heavy === 1 && !rs.own.includes('p-glass'), W + ' px a run: Glass Heart (off) gives nothing, the 2 on do: ' + JSON.stringify(rs));
    // Mid-run: switch Paid Rolls off and Glass Heart on in the tree; the run keeps what it started with.
    await tree();
    await p.click('#tr-grid .tnode[data-node="p-paid"]'); await p.waitForSelector('#tsheet:not([hidden])'); await p.click('#tsh-sw'); await p.click('#tsh-close');
    await p.click('#tr-grid .tnode[data-node="p-glass"]'); await p.waitForSelector('#tsheet:not([hidden])'); await p.click('#tsh-sw');
    const tt = await p.textContent('#toast');
    await p.click('#tsh-close');
    mt = await meta();
    check(mt.off['p-paid'] === 1 && !mt.off['p-glass'] && /This run keeps its pacts/.test(tt), W + ' px mid-run switches saved, the toast says the run keeps its pacts: ' + JSON.stringify(mt.off) + ' ' + tt);
    await p.goto(GAME); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#map.on, #fight.on, #pick.on');
    rs = await p.evaluate(() => { const s = window.__dice.get(); return { pact: s.pact, own: s.perkOwn }; });
    check(rs.pact && !rs.pact.hit && rs.pact.rr === 3 && rs.own.includes('p-paid'), W + ' px the run in progress keeps its pacts: ' + JSON.stringify(rs));
    // Your perks on the start screen: the held pacts that fit, each with a switch.
    await p.goto(GAME); await p.waitForSelector('#cover.on, #map.on', { state: 'attached' }); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover'); await p.waitForSelector('#cover.on');
    await p.click('#perks-btn'); await p.waitForSelector('#psheet:not([hidden])');
    const ps = () => p.evaluate(() => ({ b: [...document.querySelectorAll('#psh-list [data-psw]')].map((b) => b.dataset.psw + ':' + b.getAttribute('aria-pressed') + (b.disabled ? ':dis' : '')), h: (document.querySelector('#psh-list .psh-g[data-tree="pact"] small') || {}).textContent,
      sum: document.getElementById('psh-sums').textContent, fit: document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#psh-list .psw')].every((b) => { const r = b.getBoundingClientRect(), li = b.closest('li').getBoundingClientRect(); return r.right <= li.right + 1 && r.height >= 44; }) }));
    let pv = await ps();
    check(pv.b.join() === 'p-glass:true,p-heavy:true,p-paid:false:dis' && pv.h === '2 of 2 on' && pv.fit, W + ' px Your perks: 3 held pacts, 2 on, the 3rd greyed; fits: ' + JSON.stringify(pv));
    await p.click('#psh-list [data-psw="p-glass"]');
    pv = await ps(); mt = await meta();
    check(pv.b.join() === 'p-glass:false,p-heavy:true,p-paid:false' && pv.h === '1 of 2 on' && mt.off['p-glass'] === 1 && !/Max health/.test(pv.sum) && await p.evaluate(() => document.activeElement && document.activeElement.dataset.psw === 'p-glass'),
      W + ' px Your perks: Glass Heart switched off there (saved, its \u221212 gone from the sums, focus kept): ' + JSON.stringify(pv));
    if (PSH && W === 390) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(PSH, 'pact-switch-perks-390.png') }); }
    await p.click('#psh-close');
    check(!ext.length, W + ' px pactsw: no outside requests');
    await cx.close();
  }
  });
  sec('evart', async () => {
  // ---- v1.171.0 at 390 x 844, 320 x 568 and 844 x 390: every ? event (and the dark stair) shows its picture at the top
  // of the event card: alt text, the floor's colours, it fits, a card step keeps it, reduced motion is still, nothing
  // from outside. EVART_SHOTS (env): the shots ----
  const ESH = process.env.EVART_SHOTS || '';
  if (ESH) fs.mkdirSync(ESH, { recursive: true });
  const IDS = await (async () => { const cx = await browser.newContext(), p = await cx.newPage(); await p.goto(GAME); const x = await p.evaluate(() => Object.keys(Dice.EVENTS)); await cx.close(); return x; })();
  check(IDS.length >= 9, 'evart: the events: ' + IDS.join());
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320, reducedMotion: W === 320 ? 'reduce' : 'no-preference' });
    const p = await cx.newPage(), ext = [], tag = W + 'x' + H;
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.tipA.v1', '1'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    const vset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#event.on'); await p.waitForTimeout(150); };
    const look = () => p.evaluate(() => { const a = document.getElementById('ev-art'), box = document.getElementById('ev-artbox'), r = box.getBoundingClientRect(), b = document.getElementById('ev-banner').getBoundingClientRect(), l = document.querySelector('#ev-lines .pick').getBoundingClientRect();
      return { key: a.getAttribute('data-ev'), role: a.getAttribute('role'), alt: a.getAttribute('aria-label') || '', hidden: box.hidden, w: r.width, h: r.height, left: r.left, right: r.right, top: r.top - document.getElementById('event').getBoundingClientRect().top, under: b.top >= r.bottom - 1, pickTop: l.top, ink: a.querySelectorAll('.ev-ink path').length, wash: !!a.querySelector('.ev-wash rect'), sw: document.documentElement.scrollWidth,
        idle: [...a.querySelectorAll('.ev-sway,.ev-bob,.ev-glow')].map((e) => getComputedStyle(e).animationName) }; });
    const alts = new Set();
    for (let i = 0; i < IDS.length; i++) {
      const id = IDS[i], fl = 1 + i % 3;
      await vset(`s.phase = 'event'; s.offer = null; s.floor = ${fl}; while (s.cleared.length < ${fl}) s.cleared.push([]); while (s.path.length < ${fl}) s.path.push([0]); s.at = 5; s.ev = { id: '${id}', step: '' };`);
      const g = await look(); alts.add(g.alt);
      check(g.key === id + ':' + fl && g.role === 'img' && g.alt.length > 10 && !g.hidden && g.ink > 4 && g.wash, tag + ' evart ' + id + ' (floor ' + fl + '): a picture with alt text: ' + JSON.stringify({ key: g.key, alt: g.alt, ink: g.ink }));
      check(g.left >= 0 && g.right <= W + 0.5 && g.sw <= W && g.under && g.top < 16 && g.h >= 60 && g.h <= Math.max(140, H * 0.36) && g.pickTop < H, tag + ' evart ' + id + ': at the top, fits, the first choice on screen: ' + JSON.stringify({ w: g.w, h: g.h, top: g.top, pickTop: g.pickTop }));
      check(g.idle.length >= 1 && g.idle.every((n) => W === 320 ? n === 'none' : n !== 'none'), tag + ' evart ' + id + ': the idle part ' + (W === 320 ? 'is still (reduced motion)' : 'moves') + ': ' + g.idle.join());
      if (ESH) await p.screenshot({ path: path.join(ESH, 'ev-' + id + '-' + tag + '.png') });
    }
    check(alts.size === IDS.length, tag + ' evart: each picture has its own alt text');
    // a card step (the shrine's bowl) keeps the picture; Back keeps it
    await vset(`s.phase = 'event'; s.floor = 2; while (s.cleared.length < 2) s.cleared.push([]); while (s.path.length < 2) s.path.push([0]); s.at = 5; s.ev = { id: 'shrine', step: 'swap' };`);
    check((await look()).key === 'shrine:2', tag + ' evart: a card step keeps the picture');
    // the dark stair (after the floor 3 boss)
    await vset(`s.floor = 3; s.path = [[0], [0], [0]]; s.cleared = [[0], [0], [0]]; s.fight = null; s.ev = null; s.phase = 'stair'; s.thrPick = { hp: 1 }; s.thr = { hp: 0.1 };`);
    const st = await look();
    check(st.key === 'stair:3' && /steps/i.test(st.alt) && st.under, tag + ' evart: the dark stair has its picture: ' + st.key);
    if (ESH) await p.screenshot({ path: path.join(ESH, 'ev-stair-' + tag + '.png') });
    check(!ext.length, tag + ' evart: no outside requests: ' + ext.join(' '));
    await cx.close();
  }
  });
  sec('treeoff', async (SEC_W) => {
  // ---- v1.168.0 at 390 and 320: Your perks has an On/Off switch per tree (Common, the class, the subclass). Off: the
  // boxes stay bought (no refund), the next runs start without them, a dashed tag in the run's status row and at the run's
  // end, the same Pips, a win counted in Your progress. TREEOFF_SHOTS (env): the shots ----
  const TSH = process.env.TREEOFF_SHOTS || SHOTS;
  if (TSH) fs.mkdirSync(TSH, { recursive: true });
  const OWN = ['tough1', 'tough2', 'purse', 'fire', 'w-hp', 'w-hp2', 'w-start', 'sword-a1', 'sword-b1', 'a-hp'];
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    await p.goto(GAME);
    await p.evaluate((own) => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.tipA.v1', '1');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 1, cls: 'warrior', wpn: 'sword' }));
      // an old save (no toff): every tree on
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 40, earned: 900, tv: DiceMeta.TV, own, played: { warrior: true }, used: { sword: true } })); }, OWN);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.meta.v1')));
    const cover = async () => { await p.goto(GAME); await p.waitForSelector('#cover.on, #map.on', { state: 'attached' }); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); };
    const ps = () => p.evaluate(() => ({ b: [...document.querySelectorAll('#psh-list [data-tsw]')].map((b) => b.dataset.tsw + ':' + b.getAttribute('aria-pressed')),
      off: [...document.querySelectorAll('#psh-list .psh-g.toff')].map((h) => h.dataset.tree + ':' + h.querySelector('small').textContent), grey: [...document.querySelectorAll('#psh-list .plist.toff')].length,
      sum: document.getElementById('psh-sums').textContent, note: !!document.getElementById('psh-tn'),
      fit: document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#psh-list [data-tsw]')].every((b) => { const r = b.getBoundingClientRect(), h = b.closest('h4').getBoundingClientRect(); return r.right <= h.right + 1 && r.height >= 44; }) }));
    await cover();
    await tapc('#perks-btn'); await p.waitForSelector('#psheet:not([hidden])');
    let v = await ps();
    check(v.b.join() === 'common:true,warrior:true,sword:true' && !v.off.length && /Max health\+4/.test(v.sum) && v.note && v.fit, W + ' px Your perks: an old save, 3 tree switches, all on: ' + JSON.stringify(v));
    // v1.169.1 (user: "it looks like a text"): each switch is a framed On | Off control, the part in use filled, 44 px, a focus ring
    const look = (tree) => p.evaluate((tree) => { const b = document.querySelector('#psh-list [data-tsw="' + tree + '"]'), cs = getComputedStyle(b), r = b.getBoundingClientRect();
      const fill = [...b.querySelectorAll('.psw-seg > span')].filter((s) => getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(s).color === 'rgb(255, 255, 255)').map((s) => s.textContent);
      return { pr: b.getAttribute('aria-pressed'), fill: fill.join(), words: b.querySelector('.psw-seg').textContent, border: parseFloat(cs.borderTopWidth), h: r.height, w: r.width }; }, tree);
    let lk = await look('warrior');
    check(lk.pr === 'true' && lk.fill === 'On' && lk.words === 'OnOff' && lk.border >= 2 && lk.h >= 44 && lk.w >= 80, W + ' px the tree switch reads as a control: framed, On | Off, On filled: ' + JSON.stringify(lk));
    if (W === 390) {
      await p.focus('#psh-list [data-tsw="common"]'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      const ring = await p.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { tsw: a.dataset.tsw, o: cs.outlineStyle, ow: parseFloat(cs.outlineWidth) }; });
      check(ring.tsw === 'common' && ring.o === 'solid' && ring.ow >= 2, W + ' px the tree switch has a focus ring from the keyboard: ' + JSON.stringify(ring));
    }
    await tapc('#psh-list [data-tsw="warrior"]');
    lk = await look('warrior');
    check(lk.pr === 'false' && lk.fill === 'Off', W + ' px switched off: Off is the filled part: ' + JSON.stringify(lk));
    v = await ps(); let mt = await meta();
    check(v.b.join() === 'common:true,warrior:false,sword:true' && v.off.join() === 'warrior:3 \u00b7 off' && v.grey === 1 && /Max health\+2/.test(v.sum) && v.fit &&
      mt.toff && mt.toff.warrior === 1 && mt.pips === 40 && mt.own.length === OWN.length && await p.evaluate(() => document.activeElement && document.activeElement.dataset.tsw === 'warrior') && /Warrior tree off/.test(await p.textContent('#psh-live')),
      W + ' px the Warrior tree off: saved, no refund, boxes kept, grey, the sums without it, focus kept: ' + JSON.stringify(v) + ' ' + JSON.stringify(mt.toff));
    if (TSH) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(TSH, 'treeoff-perks-' + W + '.png') }); }
    await tapc('#psh-close');
    const pb = await p.evaluate(() => { const b = document.getElementById('perks-btn'), t = document.getElementById('perks-toff'), r = b.getBoundingClientRect(), q = t && t.getBoundingClientRect(); return { sub: document.getElementById('perks-sub').textContent, fit: !!t && q.right <= r.right + 1 && q.left >= r.left - 1 }; });
    check(pb.sub === '6 of 9 boxes \u00b7 1 tree off' && pb.fit, W + ' px the start screen says it: ' + JSON.stringify(pb));
    if (TSH) { await p.locator('#perks-btn').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(TSH, 'treeoff-start-' + W + '.png') }); }
    // A run: no Warrior boxes, the tag in the status row; it stays after a reload.
    await p.fill('#code-in', 'R1SN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    const run = () => p.evaluate(() => { const s = window.__dice.get(), t = document.getElementById('toff-tag'), r = t.getBoundingClientRect(), st = document.getElementById('status').getBoundingClientRect();
      return { toff: s.toff, own: s.perkOwn, hp: s.maxHp, tag: t.hidden ? null : t.textContent, say: t.getAttribute('aria-label'), fit: !t.hidden && r.right <= st.right + 1 && document.documentElement.scrollWidth <= innerWidth }; });
    let r = await run();
    const plain = await p.evaluate(() => Dice.newRun('R1SN-48213').maxHp);
    check(JSON.stringify(r.toff) === '["class"]' && !r.own.some((id) => id.startsWith('w-')) && r.own.includes('sword-a1') && r.hp === plain + 2 && r.tag === 'Off: Class' && r.say === 'Warrior tree off this run' && r.fit,
      W + ' px the run starts without the Warrior tree; the tag: ' + JSON.stringify(r));
    if (TSH) { await p.waitForTimeout(200); await p.screenshot({ path: path.join(TSH, 'treeoff-map-' + W + '.png') }); }
    // switched back on mid-run: the run keeps what it started with
    await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('og.dice.meta.v1')); m.toff = {}; localStorage.setItem('og.dice.meta.v1', JSON.stringify(m)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#map.on');
    r = await run();
    check(r.tag === 'Off: Class' && JSON.stringify(r.toff) === '["class"]' && r.hp === plain + 2, W + ' px after a reload the run keeps its trees and tag: ' + JSON.stringify(r));
    if (W === 390) {
      // All three off; win the run: the tag and a line at the end, the same Pips, Your progress counts it.
      await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('og.dice.meta.v1')); m.toff = { common: 1, warrior: 1, sword: 1 }; localStorage.setItem('og.dice.meta.v1', JSON.stringify(m)); localStorage.removeItem('og.dice.v2'); });
      await cover();
      check(/3 trees off/.test(await p.textContent('#perks-sub')), W + ' px all off on the start screen: ' + await p.textContent('#perks-sub'));
      p.once('dialog', (d) => d.accept()); await p.fill('#code-in', 'R1SN-11111'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
      r = await run();
      check(r.tag === 'Off: all trees' && r.own.join() === 'a-hp' && r.hp === await p.evaluate(() => Dice.newRun('R1SN-11111').maxHp), W + ' px all three off: no box, the tag says all: ' + JSON.stringify(r));
      await tapc('#go'); await p.waitForSelector('#fight.on');
      await p.evaluate(() => { const s = window.__dice.get(); delete s.gear[0].dn; s.floor = 3; s.fight.foe = 'king'; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [8]]; s.cleared = [[], [], []]; s.fight.hp = 1; s.fight.block = 0; s.fights = 6; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
      await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(300);
      await tapc('#tray .die[data-d="0"]'); await tapc('#gear .eq.target >> nth=0');
      await p.waitForSelector('#over.on', { timeout: 4000 }).catch(() => {});
      const o = await p.evaluate(() => { const s = window.__dice.get(); return { won: !!(s.over && s.over.won), got: s.pipsGot, want: DiceMeta.pips(s) + (s.fwGot || 0), tag: document.getElementById('ov-toff').hidden ? null : document.getElementById('ov-toff').textContent, line: (document.getElementById('ov-toffl') || {}).textContent }; });
      mt = await meta();
      check(o.won && o.got === o.want && o.tag === 'Off: all trees' && /Played with the Common, Warrior, Sword trees off\. Same Pips/.test(o.line) && mt.toffWins === 1, W + ' px a win with the trees off: the tag, the line, the same Pips: ' + JSON.stringify(o) + ' toffWins ' + mt.toffWins);
      if (TSH) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(TSH, 'treeoff-over-' + W + '.png') }); }
      await cover(); await tapc('#prog-open'); await p.waitForSelector('#prog-toff');
      check(/Wins with a tree off\s*1/.test(await p.textContent('#prog-toff')), W + ' px Your progress: wins with a tree off 1');
    }
    check(!ext.length, W + ' px treeoff: no outside requests');
    await cx.close();
  }
  });
  sec('arms', async (SEC_W) => {
  // ---- v1.94.0 at 390 and 320: the Armsmaster, a secret Magician subclass. Locked: a ? card, 'won n/16', a tap lists the
  // weapons still to win; 16 weapon wins open it (st.armsOpen stays). The fight: 4 boxes (Sword, Bow, Shield, Spell),
  // v1.108.0 one page a box (big Left / Right, tabs), values 1-4 one a box a turn, a used form stays used, the box resets after
  // its 4 forms; the Tower Guard blocks 2 every turn. Temper: pick a form (+3 its hits and blocks). ----
  const ALL16 = ['sword', 'dual', 'long', 'fire', 'short', 'longbow', 'cross', 'acid', 'tower', 'spiked', 'mace', 'bash', 'oak', 'firestaff', 'rune', 'storm'];
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const ashot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, name + '-light-' + W + '.png'); if (el) await p.locator(el).screenshot({ path: f }); else await p.screenshot({ path: f }); };
    const setup = async (won) => {
      await p.goto(GAME);
      await p.evaluate((w) => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off');
        localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 0, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3, cls: 'magician', hands: 'arms' }));
        localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 0, earned: 0, tv: 2, own: [], played: {}, used: {}, wonV: 1, won: { c: {}, w: Object.fromEntries(w.map((id) => [id, { 0: 0 }])) } })); }, won);
      await p.goto(GAME); await p.waitForSelector('#cover.on');
    };
    const wps = () => p.$$eval('#weapons button', (b) => b.map((x) => x.dataset.wp + (x.dataset.secret ? '?' : x.getAttribute('aria-checked') === 'true' ? '*' : '')).join(' '));
    await setup(ALL16.slice(0, 7));
    const sec0 = await p.$eval('#weapons [data-wp="arms"]', (b) => ({ t: b.textContent, say: b.getAttribute('aria-label') }));
    check(await wps() === 'hands* arms?' && sec0.t.includes('?') && sec0.t.includes('won 7/16') && /secret subclass, locked\. Win with all 16 weapons of the Warrior, Archer, Guardian and Mage\. Won 7 of 16/.test(sec0.say) &&
      await p.getAttribute('#weapons', 'aria-label') === 'Subclass' && (await p.textContent('#weapon-rule')).startsWith('Cardician.'),
      W + ' px v1.94.0 Magician subclasses: Cardician (the Hands, renamed) + a locked ? card, won 7/16: ' + await wps() + ' / ' + sec0.t);
    await (W === 320 ? p.tap('#weapons [data-wp="arms"]', { force: true }) : p.click('#weapons [data-wp="arms"]', { force: true }));   // aria-disabled: still tappable
    const tt = await p.textContent('#toast');
    check(/Still to win with \(9\): Acid Bow, Tower Shield, Spiked Shield, Grudge Mace, Shove Shield, Oak Well, Fire Well, Rune Well, Storm Well/.test(tt) && await wps() === 'hands* arms?', W + ' px a tap on the ? card lists the 9 weapons still to win: ' + tt);
    await ashot('arms-locked', '#cover');
    await p.fill('#code-in', 'RKA-48213'); await p.click('#codeform button'); await p.waitForTimeout(300);
    check(await p.isVisible('#cover.on') && /secret subclass you have not opened/.test(await p.textContent('#toast')), W + ' px an RKA- code does not start while it is locked');
    await setup(ALL16);
    const st0 = await p.evaluate(() => window.__dice.meta());
    check(await wps() === 'hands arms*' && st0.armsOpen === 1 && /^RKA-\d{6}$/.test(await p.textContent('#daily-code')) && (await p.textContent('#weapon-rule')).startsWith('Armsmaster.'),
      W + ' px 16 weapon wins (an old save) open the Armsmaster at once, st.armsOpen 1, Daily RKA-: ' + await wps() + ' ' + await p.textContent('#daily-code'));
    await ashot('arms-open', '#cover');
    // The fight.
    await p.fill('#code-in', 'RKA-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    // v1.108.0 the paged board: one page a box, a big Left / Right (wrap), a strip of 4 tabs (tap to jump), a placed
    // value goes on to the next page with a move, a new turn stays on the page. Speed Off: the page changes at once.
    const look = () => p.evaluate(() => {
      const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
      const tabs = [...document.querySelectorAll('#gear .atab')];
      return { page: (document.querySelector('#gear .aptitle b') || {}).textContent, sub: (document.querySelector('#gear .aptitle small') || {}).textContent,
        cards: [...document.querySelectorAll('#gear .apage .eq')].map((b) => b.querySelector('b').textContent + (b.classList.contains('aused') ? '*' : '') + (b.querySelector('.afin') ? '!' : '')),
        on: tabs.findIndex((t) => t.classList.contains('on')), full: tabs.map((t) => (t.querySelector('.tv .die') ? 'd' : '-') + t.querySelectorAll('.apips i.used').length).join(' '),
        cur: tabs.filter((t) => t.getAttribute('aria-current') === 'page').length, live: document.getElementById('apage-live').textContent,
        lbl: [...document.querySelectorAll('#gear .abig')].map((b) => b.getAttribute('aria-label')), tabl: tabs.map((t) => t.getAttribute('aria-label')),
        hmin: Math.min(...[...document.querySelectorAll('#gear .abig, #gear .atab')].map((b) => b.getBoundingClientRect().height)),
        right: Math.max(...[...document.querySelectorAll('#gear .abig, #gear .atab, #gear .apage .eq')].map((b) => b.getBoundingClientRect().right)),
        left: Math.min(...[...document.querySelectorAll('#gear .abig, #gear .atab, #gear .apage .eq')].map((b) => b.getBoundingClientRect().left)),
        old: document.querySelectorAll('#gear .aarrow, #gear .abox').length, lr: [r('#gear .abig.l'), r('#gear .abig.r')].map((x) => x && Math.round(x.width)),
        tray: [...document.querySelectorAll('#tray .die')].map((d) => d.dataset.v || d.getAttribute('aria-label')),
        guard: !!document.querySelector('#gear .aguard'), sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
    const card = (name) => p.evaluate((n) => { const b = [...document.querySelectorAll('#gear .apage .eq')].find((x) => x.querySelector('b').textContent === n); return b ? b.dataset.c : null; }, name);
    const put = async (d, name) => { await p.click('#tray .die[data-d="' + d + '"]'); await p.click('#gear .apage .eq[data-c="' + await card(name) + '"]'); };
    let l = await look(), g = await p.evaluate(() => window.__dice.get());
    check(l.page === 'Swords' && l.sub === 'Page 1/4 \u00b7 0 of 4 used' && l.cards.join(',') === 'Sword,Dual Swords,Long Sword,Fire Sword' && l.on === 0 && l.cur === 1 && l.full === '-0 -0 -0 -0' &&
      g.fight.dice.map((x) => x.v).join('') === '1234' && l.guard && g.fight.pBlock >= 2 && g.fight.thorns === 1 && l.old === 0,
      W + ' px Armsmaster fight: the Swords page (4 forms), the strip of 4, values 1 2 3 4, the Tower Guard (block 2, Thorns 1), no small arrows: ' + JSON.stringify([l.page, l.sub, l.cards, l.full]));
    check(l.sw <= l.iw && l.left >= 0 && l.right <= l.iw && l.hmin >= 44 && l.lr.every((x) => x >= 44),
      W + ' px the bar, the strip and the page fit (' + Math.round(l.left) + '-' + Math.round(l.right) + ' of ' + l.iw + '), every button 44 px or more (' + l.hmin + ', Left/Right ' + l.lr + ')');
    check(l.lbl.join(' | ') === 'Left: the Spells page | Right: the Bows page' && /^Swords page: no value this turn, 0 of 4 used this cycle$/.test(l.tabl[0]),
      W + ' px aria labels: ' + l.lbl.join(' | ') + ' / ' + l.tabl[0]);
    await tapc('#gear .abig.l'); l = await look();
    check(l.page === 'Spells' && l.cards.join(',') === 'Jolt,Sap,Ward,Cold Hand' && l.on === 3 && /^Spells, page 4 of 4/.test(l.live), W + ' px Left from Swords wraps to Spells; the live region says it: ' + l.live);
    await tapc('#gear .abig.r'); l = await look();
    check(l.page === 'Swords' && l.on === 0, W + ' px Right from Spells wraps to Swords');
    await p.keyboard.press('ArrowRight'); l = await look();
    check(l.page === 'Bows' && l.cards[0] === 'Short Bow', W + ' px the \u2192 key: Bows');
    await p.keyboard.press('ArrowLeft'); await tapc('#gear .atab[data-ap="2"]'); l = await look();
    check(l.page === 'Shields' && l.on === 2 && l.cards[0] === 'Tower Shield', W + ' px a tap on the Shield tab jumps to Shields');
    await ashot('arms-pages-shield', '#fight');
    await tapc('#gear .atab[data-ap="0"]');
    await put(3, 'Sword');
    g = await p.evaluate(() => window.__dice.get()); l = await look();
    check(g.fight.ubox[0] === 1 && g.fight.ucyc[0].sword === 1 && g.fight.dice[3].on >= 0 && l.page === 'Bows' && l.full.startsWith('d1 '),
      W + ' px the 4 on the Sword: placed, used this cycle, the strip shows it, and the board goes on to Bows: ' + l.page + ' ' + l.full);
    await tapc('#gear .atab[data-ap="0"]'); l = await look();
    check(l.cards.join(',') === 'Sword,Dual Swords,Long Sword,Fire Sword' && await p.locator('#gear .apage .eq.spent').count() === 3, W + ' px back on Swords: the 4 stays on the Sword, the other 3 grey');
    await put(2, 'Dual Swords');
    g = await p.evaluate(() => window.__dice.get());
    check(g.fight.dice[2].on < 0 && /Sword box has a value this turn/.test(await p.textContent('#toast') + await p.textContent('#msg')) && (await look()).page === 'Swords', W + ' px one value a box a turn: a 2nd value on the Sword box is refused, the page stays');
    await tapc('#gear .atab[data-ap="3"]'); await put(0, 'Jolt'); l = await look();
    check(l.page === 'Bows' && l.full === 'd1 -0 -0 d1', W + ' px a value on Spells: on to the next page with a move, wrapping past the used Swords: ' + l.page + ' ' + l.full);
    await ashot('arms-fight', '#fight');
    await tapc('#end'); await p.waitForTimeout(600); l = await look();
    check(l.page === 'Bows' && l.full === '-1 -0 -0 -1', W + ' px a new turn stays on the page (Bows); the strip is clear: ' + l.page + ' ' + l.full);
    // Reset: 3 Sword forms used, the 4th (Fire Sword) is the Finale; the other boxes have a value: no page left, it stays.
    await p.evaluate(() => { const s = window.__dice.get(); s.fight.ucyc = { 0: { sword: 1, dual: 1, long: 1 } }; s.fight.ubox = { 1: 1, 2: 1, 3: 1 }; s.fight.dice.forEach((x) => { x.on = -1; }); s.fight.hp = s.fight.max = 80; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on');
    l = await look();
    check(l.page === 'Swords' && l.cards.join(',') === 'Sword*,Dual Swords*,Long Sword*,Fire Sword!' && l.sub === 'Page 1/4 \u00b7 3 of 4 used', W + ' px 3 Sword forms used: grey with a tick, the Fire Sword has the Finale +3 tag: ' + l.cards.join(','));
    await put(1, 'Fire Sword'); l = await look();
    check(l.page === 'Swords', W + ' px no other page has a move: the board stays on Swords');
    await tapc('#end'); await p.waitForTimeout(600);
    g = await p.evaluate(() => window.__dice.get());
    l = await look();
    check(g.fight && Object.keys(g.fight.ucyc[0]).length === 0 && l.cards.join(',') === 'Sword,Dual Swords,Long Sword,Fire Sword' && l.full.startsWith('-0'), W + ' px the 4th form used: next turn the Sword box resets (all 4 forms back): ' + l.cards.join(','));
    // v1.132.2 (user: 'my Armsmaster is getting 10 dice each turn too'): a reload gave it the Cardician's 10 dice.
    check(g.dice === 4 && g.fight.dice.map((x) => x.v).join(',') === '1,2,3,4' && l.tray.length === 4, W + ' px v1.132.2 after a reload the next turn is 1, 2, 3, 4 (4 dice in the tray): ' + g.dice + ' / ' + l.tray.join(','));
    // Temper: a reward pick opens the form list; pick the Dual Swords.
    await p.evaluate(() => { const s = window.__dice.get(); s.fight = null; s.phase = 'reward'; s.won = null; s.offer = [{ t: 'temper', n: 1 }, { t: 'heart' }]; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#pick.on');
    await tapc('#picks .pick[data-i="0"]'); await tapc('#take'); await p.waitForTimeout(200);
    check(await p.locator('#picks .temperpick').count() === 16 && (await p.textContent('#pk-banner')).startsWith('Temper a form'), W + ' px Temper: the 16 forms to pick from');
    await ashot('arms-temper', '#pick');
    await tapc('#picks .temperpick[data-i="1"]'); await tapc('#take'); await p.waitForTimeout(200);
    g = await p.evaluate(() => window.__dice.get());
    check(g.gear[1].id === 'dual' && g.gear[1].t === 1 && g.phase === 'map', W + ' px Temper the Dual Swords: Dual Swords+ (hits +3), back to the map');
    check(ext.length === 0, W + ' px Armsmaster: no outside requests: ' + ext.join(' '));
    await cx.close();
  }
  });
  sec('icons', async (SEC_W) => {
  // ---- v1.137.0 at 390 and 320: Icon text (offline-apps-design/pip-wording/README.md). On unless switched off on Pause:
  // a card shows its short icon line (an svg with a word each), the die as ? until a die is on it, then its number; the long
  // text stays in the aria-label; foe Weak reads Dazed; rewards; the Pause switch; no sideways scroll, no outside requests. ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    const ishot = async (name, el) => { if (!SHOTS) return; await p.waitForTimeout(450); const f = path.join(SHOTS, 'icons-' + name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.icons.v1', 'on');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 0, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3, cls: 'guardian', shield: 'spiked' })); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    const wr = await p.evaluate(() => { const e = document.querySelector('#weapon-rule .words'); return e ? { n: e.querySelectorAll('svg.pi[role="img"][aria-label]').length, t: e.getAttribute('title') } : null; });
    check(wr && wr.n >= 3 && /Later ones block 1 each/.test(wr.t), W + ' px the cover\'s weapon line is icons, the long rule in its title: ' + JSON.stringify(wr));
    await ishot('cover', '#weapon-rule');
    await p.fill('#code-in', 'R3GS-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on');
    const card = () => p.evaluate(() => [...document.querySelectorAll('#gear .eq')].map((b) => { const w = b.querySelector('.words'); return { w: !!w, die: !!(w && w.querySelector('svg[aria-label="the die"]')), v: w && w.querySelector('.wv') ? w.querySelector('.wv').textContent : '', label: b.getAttribute('aria-label') || '' }; }));
    let c = await card();
    check(c.length >= 3 && c.every((x) => x.w) && c[0].die && c[1].die, W + ' px every fight card shows its icon line, the die as ?: ' + JSON.stringify(c.map((x) => x.w + '/' + x.die)));
    await ishot('fight', '#gear');
    // put a 1-3 die on the Shield: its line shows the number
    const d = await p.evaluate(() => { const s = window.__dice.get(); return s.fight.dice.findIndex((x) => x.v <= 3 && x.on < 0); });
    if (d >= 0) {
      await tapc('#tray .die[data-d="' + d + '"]'); await tapc('#gear .eq[data-c="1"]'); await p.waitForTimeout(200);
      c = await card();
      check(c[1].v && !c[1].die, W + ' px a die on the Shield: its line shows the die\'s number (' + c[1].v + ')');
    }
    // the foe's Weak chip reads Dazed
    await p.evaluate(() => { const s = window.__dice.get(); s.fight.fweak = 2; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on');
    const dz = await p.evaluate(() => { const e = document.querySelector('.fx-chip.fweak'); return e ? e.getAttribute('aria-label') + ' | ' + e.title : ''; });
    check(/^Foe Dazed 2/.test(dz) && /^Dazed 2/.test(dz.split(' | ')[1]), W + ' px foe Weak reads Dazed: ' + dz);
    // the Pause switch: off shows the long text, on again the icons; it is kept
    await tapc('#pause'); await p.waitForSelector('#pz-icons');
    check((await p.textContent('#pz-icons')) === 'Icon text: on' && await p.getAttribute('#pz-icons', 'aria-pressed') === 'true', W + ' px Pause: Icon text: on');
    await tapc('#pz-icons');
    check((await p.textContent('#pz-icons')) === 'Icon text: off' && await p.evaluate(() => localStorage.getItem('og.dice.icons.v1')) === 'off', W + ' px Icon text: off, kept');
    await tapc('#resume'); await p.waitForTimeout(150);
    c = await card();
    check(c.every((x) => !x.w), W + ' px Icon text off: the cards show their long text');
    await tapc('#pause'); await tapc('#pz-icons'); await tapc('#resume'); await p.waitForTimeout(150);
    check((await card()).every((x) => x.w), W + ' px Icon text on again');
    // a reward: gear and an artifact as icon lines
    await p.evaluate(() => { const s = window.__dice.get(); s.fight = null; s.phase = 'reward'; s.won = null; s.offer = [{ t: 'gear', id: 'hammer' }, { t: 'art', id: 'brace' }]; localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#pick.on');
    const rw = await p.evaluate(() => [...document.querySelectorAll('#picks .pick')].map((b) => !!b.querySelector('.words svg.pi')));
    check(rw.length === 2 && rw.every(Boolean), W + ' px reward picks show icon lines: ' + rw.join(','));
    const iw = await p.evaluate(() => { const e = document.querySelector('#picks .pick .words svg[aria-label="block"]'); const r = e && e.getBoundingClientRect(); return r ? [Math.round(r.width), Math.round(r.height)] : null; });
    check(iw && iw[0] <= 24 && iw[1] <= 24, W + ' px an icon in a reward card keeps its size (not the 52 px pick icon): ' + iw);
    await ishot('reward', '#pick');
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + ' px no sideways scroll');
    check(ext.length === 0, W + ' px icons: no outside requests: ' + ext.join(' '));
    await cx.close();
  }
  });
  sec('iconsall', async (SEC_W) => {
  // ---- v1.137.0 at 390 and 320, Icon text ON (the players' default): every class's fight cards, the dice, the tree sheet
  // and every Library row (cards, artifacts, statuses, foes, pacts and threats, the tree). Each icon line: no raw {token},
  // every icon an svg with a word for screen readers, a number and its icon on one line, no console errors. ----
  const ALL16 = ['sword', 'dual', 'long', 'fire', 'short', 'longbow', 'cross', 'acid', 'tower', 'spiked', 'mace', 'bash', 'oak', 'firestaff', 'rune', 'storm'];
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 1, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage(), ext = [], cerr = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') cerr.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    const tapc = (sel) => (W === 320 ? p.tap(sel) : p.click(sel));
    // What the icon lines inside sel look like: lines, raw tokens, icons with no word, a number split from its icon.
    const audit = (sel) => p.evaluate((sel) => {
      const ws = [...document.querySelectorAll(sel + ' .words')];
      const raw = ws.filter((w) => /\{[a-z0-9-]+\}|\[[a-z]+\]/.test(w.textContent)).map((w) => w.textContent.slice(0, 60));
      const svgs = ws.flatMap((w) => [...w.querySelectorAll('svg')]);
      const noword = svgs.filter((e) => e.getAttribute('role') !== 'img' || !e.getAttribute('aria-label')).length;
      const split = ws.flatMap((w) => [...w.querySelectorAll('.wn')]).filter((e) => { const r = e.getClientRects(); return r.length > 1 && Math.abs(r[0].top - r[r.length - 1].top) > 4; }).map((e) => e.textContent);
      // a line wider than its box (a row, a card) or the screen (v1.137.1: every Library row fits, so no box is let off)
      const wide = ws.filter((w) => { const box = (w.closest('.lb-row, .eq, .pick, .gitem, #tsheet, #weapon-rule') || w.parentElement).getBoundingClientRect(); return [...w.querySelectorAll('.wl')].some((l) => l.getBoundingClientRect().right > Math.min(box.right, innerWidth) + 1); }).map((w) => w.textContent.slice(0, 50));
      return { n: ws.length, icons: svgs.length, raw, noword, split, wide };
    }, sel);
    const ok = (a) => a.raw.length === 0 && a.noword === 0 && a.split.length === 0 && a.wide.length === 0;
    const SH1372 = process.env.SHOTS1372 || '';   // v1.137.2 shots: SHOTS1372=<dir>
    const shot1372 = async (name, el) => { if (!SH1372) return; fs.mkdirSync(SH1372, { recursive: true }); await p.waitForTimeout(300); const f = path.join(SH1372, name + '-' + W + '.png'); if (el) await p.locator(el).first().screenshot({ path: f }); else await p.screenshot({ path: f }); };
    await p.goto(GAME);
    await p.evaluate((w16) => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.icons.v1', 'on');
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 0, wonA: 3, wonM: 3, wonG: 3, wonD: 3, wonK: 3 }));
      localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 0, earned: 0, tv: 2, own: [], played: {}, used: {}, wonV: 1, libAll: true, won: { c: {}, w: Object.fromEntries(w16.map((id) => [id, { 0: 0 }])) } })); }, ALL16);
    // every class's fight: the cards and the dice
    await p.goto(GAME);
    for (const code of ['R3-48213', 'R3AS-48213', 'R3MO-48213', 'R3GT-48213', 'R3HB-48213', 'R3KA-48213']) {
      if (await p.isVisible('#pause')) { await tapc('#pause'); await tapc('#pz-cover'); }
      await p.waitForSelector('#cover.on');
      await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(150);
      const a = await audit('#gear');
      const dice = await p.$$eval('#tray .die', (d) => d.filter((x) => !(x.getAttribute('aria-label') || '').trim()).length + '/' + d.length);
      const cards = await p.$$eval('#gear .eq:not(.aguard)', (b) => b.length + '/' + b.filter((x) => x.querySelector('.words')).length + '/' + b.filter((x) => (x.getAttribute('aria-label') || '').length > 3).length);
      const [nc, nw, nl] = cards.split('/').map(Number);
      check(ok(a) && nc > 0 && nw === nc && nl === nc && dice.startsWith('0/'), W + ' px ' + code + ': every card an icon line with its long text read out, dice labelled: cards ' + cards + ', dice unlabelled ' + dice + ', ' + JSON.stringify(a));
    }
    // v1.137.1 texts the game builds on the fly, as icon lines: the gear list's cards with Long Trap (Dazed 3), an open
    // quest (Quest 2/18), a weapon mod (Lit) and a notch (Deep); in the fight, the Trap's line and the Magic Quiver's rows.
    const said = (sel) => p.$$eval(sel, (es) => es.map((e) => e.innerHTML.replace(/<svg[^>]*aria-label="([^"]*)"[^]*?<\/svg>/g, '[$1]').replace(/<[^>]+>/g, '')));
    await tapc('#pause'); await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'R3AS-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.evaluate(() => { const s = window.__dice.get(), t = s.gear.findIndex((g) => g.id === 'trap'), n = s.gear.findIndex((g, i) => i > 0 && g.id !== 'trap');
      s.tree = Object.assign({}, s.tree, { trap: 1 }); s.quests = Object.assign({}, s.quests, { knotted: 2 }); s.wmod = ['lit']; s.gear[n].n = 'deep'; s.gear[n].id = 'magic';
      localStorage.setItem('og.dice.v2', JSON.stringify(s)); });
    await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#map.on');
    await tapc('#map-gear'); await p.waitForSelector('#gearsheet.on'); await p.waitForTimeout(150);
    let a = await audit('#gearsheet');
    let gl = await said('#gorder .gi-t .words');
    const gn = await p.$$eval('#gorder .gi-t', (x) => x.length);
    check(ok(a) && gl.length === gn && gl.some((t) => /foe \[Dazed\]3/.test(t) && /Quest 2\/18 \[XP\]: Knotted Arrow/.test(t)) && gl.some((t) => /Lit: Each use: first breaks 2 foe \[foe guard\]/.test(t)) && gl.some((t) => /Notch Deep: /.test(t)),
      W + ' px v1.137.1 the gear list: every card an icon line, with Long Trap\'s Dazed 3, the quest, the weapon mod and the notch: ' + JSON.stringify(gl) + ' ' + JSON.stringify(a));
    const gt = await p.$$eval('#gorder .gi-t .words', (x) => x.map((e) => e.getAttribute('title')));
    check(gt.some((t) => /Dazed 3/.test(t) && /Quest 2\/18: Knotted Arrow/.test(t)), W + ' px v1.137.1 the long text stays in the title: ' + gt.filter((t) => /Trap|Dazed/.test(t)).join(' | '));
    await tapc('#gs-done'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(150);
    a = await audit('#gear');
    const tl = await said('#gear .eq .mq.split li .words'), mq = await said('#gear .eq .mq:not(.split) li .words');
    check(ok(a) && tl.some((t) => /^\[a 1\]: foe \[Dazed\]3$/.test(t)) && mq.length === 3 && /\[damage\] \[through guard\]/.test(mq[0]),
      W + ' px v1.137.1 the fight: the Trap\'s line says Dazed 3 (Long Trap), the quiver\'s 3 rows are icon lines: ' + JSON.stringify(tl) + ' ' + JSON.stringify(mq) + ' ' + JSON.stringify(a));
    // v1.137.2 lines the game builds in a fight: the foe's next move, a foe die's sheet, the quest done toast, the Magician's
    // zone. Each: an icon line with the same numbers as its long text, the long text for a screen reader (sr-only) and the title.
    const fset = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await tapc('#resume'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(250); };
    const digits = (t) => (t.replace(/\[a ([1-6])\]/g, ' $1 ').match(/\d+/g) || []).sort().join();
    const newRun = async (code) => { await tapc('#pause'); await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); await p.fill('#code-in', code); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await tapc('#go'); await p.waitForSelector('#fight.on'); };
    await newRun('RSN-48213');
    await fset(`s.fight.foe = 'spider'; s.fight.step = 0; s.fight.traits = []; s.fight.guard = 0; s.fight.fdLv = 3; s.fight.fd = [{ id: 'bomb', v: 3, c: 4, t: 2 }];`);
    a = await audit('#intent');
    const nx = { sr: await p.textContent('#intent-t .sr-only'), w: (await said('#intent-t .words'))[0] || '', ti: await p.getAttribute('#intent-t .words', 'title') };
    check(ok(a) && a.n === 1 && /^Next: Bite \d+ \[damage\]/.test(nx.w) && /^Next: Bite \d+/.test(nx.sr) && nx.ti === nx.sr && digits(nx.w) === digits(nx.sr),
      W + ' px v1.137.2 the next move: ' + JSON.stringify(nx) + ' ' + JSON.stringify(a));
    await tapc('#intent');
    check((await p.textContent('#msg')).includes(nx.sr), W + ' px v1.137.2 a tap on the next move says it long: ' + await p.textContent('#msg'));
    await tapc('#fdice [data-fd="0"]'); await p.waitForSelector('#fd-tip:not([hidden])');
    a = await audit('#fd-tip');
    const fdw = await said('#fd-tip .words'), fds = await p.$$eval('#fd-tip .sr-only', (x) => x.map((e) => e.textContent));
    check(ok(a) && a.n === 2 && /past \[block\]/.test(fdw[0]) && /exactly 3 clears it.*blows in 2 \[turns\]: 9 \[damage\] past \[block\]/.test(fdw[1]) && /^Clears only with a die of exactly its number/.test(fds[0]) && /It blows in 2 turns/.test(fds[1]) && digits(fdw[1]) === digits(fds[1]),
      W + ' px v1.137.2 the foe die sheet: what it does and how it clears as icon lines: ' + JSON.stringify(fdw) + ' ' + JSON.stringify(fds) + ' ' + JSON.stringify(a));
    await shot1372('fd-sheet', '#fight');
    // the quest done toast (the 9th Torch win): the done line with the weapon's name, the long text in the title
    await fset(`s.quests = { kindle: 8 }; s.fight.fd = []; s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; s.fight.dice = [{ v: 6, on: -1 }];`);
    await p.click('#tray .die[data-d="0"]'); await p.click('#gear .eq[data-c="0"]'); await p.waitForSelector('#pick.on');
    a = await audit('#toast');
    const qt = { w: (await said('#toast .words'))[0] || '', ti: await p.getAttribute('#toast .words', 'title') };
    check(ok(a) && a.n === 1 && /^Quest done: your \S.* is Lit/.test(qt.w) && /\[foe guard\]/.test(qt.w) && /^Quest done: the Torch lights your /.test(qt.ti || ''),
      W + ' px v1.137.2 the quest done toast is an icon line: ' + JSON.stringify(qt) + ' ' + JSON.stringify(a));
    // the Magician's zone line: Zone A full (a Full House), its icon line, the long text in the title
    await newRun('R3K-48213');
    await fset(`s.fight.dice = [2, 2, 3, 3, 3, 1, 4, 5, 6, 8].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.hn = 0; s.fight.fd = []; s.fight.kt = null;`);
    a = await audit('#kzf-A');
    const kz = { w: (await said('#kzf-A .words'))[0] || '', ti: await p.getAttribute('#kzf-A .words', 'title') };
    check(ok(a) && a.n === 1 && /\[damage\]/.test(kz.w) && /^Full House/.test(kz.ti || '') && digits(kz.w).length > 0,
      W + ' px v1.137.2 the Magician\'s zone line is an icon line: ' + JSON.stringify(kz) + ' ' + JSON.stringify(a));
    await shot1372('magician-zone', '#fight');
    // the tree sheet (a common box and a pact)
    await tapc('#pause'); await tapc('#pz-cover'); await p.waitForSelector('#cover.on');
    await tapc('#treebtn'); await p.waitForSelector('#tree.on');
    await tapc('.tnode[data-node="haggle"]'); await p.waitForSelector('#tsheet:not([hidden])');
    a = await audit('#tsheet');
    check(ok(a) && a.n === 1 && a.icons >= 2, W + ' px the tree sheet: Haggle as an icon line: ' + JSON.stringify(a) + ' ' + await p.textContent('#tsh-text'));
    await tapc('#tsh-close');
    // v1.137.2 a pact's sheet: the Up and But rows as icon lines, a class part with its class name, the long text read out
    await tapc('#tr-tabs [data-tab="pact"]'); await tapc('.tnode[data-node="p-heavy"]'); await p.waitForSelector('#tsheet:not([hidden])');
    a = await audit('#tsheet');
    const pr = { up: (await said('#tsh-rows dd.ok .words'))[0] || '', but: (await said('#tsh-rows dd.no .words'))[0] || '', sr: await p.$$eval('#tsh-rows .sr-only', (x) => x.map((e) => e.textContent)) };
    check(ok(a) && a.n === 2 && /^Each die rolls \+1/.test(pr.up) && /^Roll 1 die fewer.*Magician: 1 \[re-roll\] a turn, not 2/.test(pr.but) && pr.sr[0] === 'Each die rolls 1 higher (the top face stays top).' && /^You roll 1 die fewer each turn/.test(pr.sr[1]),
      W + ' px v1.137.2 the pact sheet: Up and But as icon lines: ' + JSON.stringify(pr) + ' ' + JSON.stringify(a));
    await shot1372('pact-sheet', null);
    await tapc('#tsh-close');
    // every Library row (all shown): the icon line above the long lines
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await tapc('#pz-cover'); await p.waitForSelector('#cover.on'); await tapc('#lib-open'); await p.waitForSelector('#lib.on');
    const tabs = await p.$$eval('#lib-tabs [data-tab]', (b) => b.map((x) => x.dataset.tab));
    let rows = 0, wrows = 0;
    for (const t of tabs) {
      await tapc('#lib-tabs [data-tab="' + t + '"]'); await p.waitForTimeout(80);
      a = await audit('#lib-body');
      const r = await p.$$eval('#lib-body .lb-row', (x) => [x.length, x.filter((e) => e.querySelector('.lb-w .words')).length]);
      rows += r[0]; wrows += r[1];
      check(ok(a), W + ' px Library ' + t + ': icon lines clean: ' + r.join(' rows, icons ') + ' ' + JSON.stringify(a));
      // v1.137.1 every row fits its list, and nothing in a row is wider than the row (the pact rows were 441 px at 390)
      const over = await p.$$eval('#lib-body .lb-row', (x) => x.filter((e) => { const r = e.getBoundingClientRect(), l = e.parentElement.getBoundingClientRect();
        return r.right > Math.min(l.right, innerWidth) + 0.5 || e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('*')].some((k) => { const q = k.getBoundingClientRect(); return q.width && q.right > r.right + 0.5; }); }).map((e) => e.dataset.key + ' ' + Math.round(e.getBoundingClientRect().width)));
      check(over.length === 0, W + ' px v1.137.1 Library ' + t + ': every row fits its box: ' + over.slice(0, 5).join(', '));
    }
    check(wrows >= 300, W + ' px Library: ' + wrows + ' of ' + rows + ' rows show an icon line');
    check(cerr.length === 0, W + ' px icon text on: no console errors: ' + cerr.slice(0, 3).join(' | '));
    check(ext.length === 0, W + ' px icon text on: no outside requests: ' + ext.join(' '));
    await cx.close();
  }
  });
  sec('review153', async (SEC_W) => {
  // ---- v1.153.0 the persona review's quick fixes (offline-apps-design/reviews/pip-climb/README.md, ranks 1-7 and 9-12, bug 10),
  // at 390x844 and 320x568: the hint in the sticky dice row, a full gear row at 320x568, How to play tables fit, focus
  // stays after a key action, card fit words, the next level after a first win (once), first-loss words, the tray Pause and
  // Resume last, the tapped map room after a reload, no sideways scroll, no outside requests. ----
  for (const W of SEC_W) {
    const H = W === 320 ? 568 : 844;
    const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await cx.newPage(), ext = [], e0 = errors.length;
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    const setRun = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); };
    const rshot = async (name) => { if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, 'review153-' + name + '-' + W + '.png') }); } };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'off'); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    // How to play: every table fits its column (bug 6)
    await p.click('#howto summary');
    const wide = await p.evaluate(() => [...document.querySelectorAll('#howto table')].filter((t) => t.getBoundingClientRect().width > t.parentElement.getBoundingClientRect().width + 1 || t.getBoundingClientRect().right > innerWidth).map((t) => t.getAttribute('aria-label')));
    check(wide.length === 0, W + ' px How to play: every table fits its column: ' + (wide.join(', ') || 'all fit'));
    await p.click('#howto summary');
    // a first fight: the hint in the sticky dice row, in view; the Sword− line once
    await p.fill('#code-in', 'R0SN-11111'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    // the tapped room comes back after a reload (bug 10): floor 1 has one first room, so walk one fight first
    await p.click('#go'); await p.waitForSelector('#fight.on');
    const L = await p.evaluate(() => { const m = document.querySelector('#msg').getBoundingClientRect(), t = document.querySelector('#trayrow').getBoundingClientRect(), g = document.querySelector('#gear .eq').getBoundingClientRect();
      return { inTray: !!document.querySelector('#trayrow #msg'), top: m.top >= t.top - 1, bottom: m.bottom <= innerHeight, gear: g.bottom <= t.top + 1, text: document.querySelector('#msg').textContent, sw: document.documentElement.scrollWidth }; });
    check(L.inTray && L.top && L.bottom, W + ' px the hint sits in the sticky dice row, in view: ' + JSON.stringify(L));
    check(L.gear, W + 'x' + H + ' a full gear row shows above the dice row (bug 9)');
    check(/Sword- is a step down/.test(L.text) && /At 8 XP it is back to plain/.test(L.text), W + ' px the first fight says why the Sword has a − and that 8 XP lifts it');
    check(L.sw <= W, W + ' px fight: no sideways scroll (' + L.sw + ')');
    check(/^Next: Guard \d+, blocks your hits$|Next: \S.* \d+/.test(await p.textContent('#intent-t')) && !/^Next: \d/.test(await p.textContent('#intent-t')), W + ' px the foe\'s next move keeps its name: ' + await p.textContent('#intent-t'));
    await rshot('fight');
    // card fit words for a screen reader (rank 11)
    await p.click('#tray .die[data-d="0"]');
    const fit = await p.evaluate(() => [...document.querySelectorAll('#gear .eq')].map((b) => b.getAttribute('aria-label').split(' (')[0]));
    check(fit.some((x) => / fits the \d$/.test(x)) && fit.every((x) => / fits the \d$| does not fit the \d: /.test(x)), W + ' px a lifted die: each card says fits / does not fit: ' + fit.join('; '));
    await p.click('#tray .die[data-d="0"]');
    // focus stays after a key action (bug 7)
    await p.focus('#tray .die[data-d="0"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    const f1 = await p.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.id || a.className) : 'body'; });
    await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    const f2 = await p.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.id || a.className) : 'body'; });
    check(f1 !== 'body' && f2 !== 'body', W + ' px focus stays after Enter on a die (lift, drop): ' + f1 + ' / ' + f2);
    // one Pause (v1.168.2: the dice row Pause is gone), Resume last
    await p.click('#pause'); await p.waitForSelector('#pause-ov:not([hidden])');
    const pz = await p.evaluate(() => { const b = [...document.querySelectorAll('#pause-ov .pz-col button')].filter((x) => x.offsetParent); return b[b.length - 1].id; });
    check(pz === 'resume', W + ' px Pause opens Pause; Resume is the last button: ' + pz);
    await p.click('#resume');
    // first loss: words that it is normal and the Pips stay (rank 9)
    await p.click('#pause'); await p.click('#pz-resign'); await p.click('#pz-ryes'); await p.waitForSelector('#over.on');
    check(/Most first runs end at the first boss\. Your Pips are kept/.test(await p.textContent('#ov-pips')), W + ' px a first loss: most first runs end at the first boss, Pips kept');
    // a first L0 win: Level 1 is open once, Play level 1, the cover picks level 1 (rank 3, bug 3)
    const win = async () => {
      if (await p.isVisible('#tocover')) await p.click('#tocover');
      await p.fill('#code-in', 'R0SN-22222'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await p.click('#go'); await p.waitForSelector('#fight.on');
      await setRun(`s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]]; s.fight.foe = 'king'; s.fight.hp = 2; s.fight.block = 0; s.fight.stun = false; s.fight.guard = 0; s.gear.push({ id: 'thorns', up: false }); s.fight.dice[0].v = 2;`);
      await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${await p.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
      await p.waitForSelector('#over.on', { timeout: 4000 }).catch(() => {});
      return p.textContent('#ov-banner');
    };
    let b = await win();
    check(/^Run won.*Level 1 is open\./.test(b) && await p.isVisible('#ov-next') && (await p.textContent('#ov-next')) === 'Play level 1', W + ' px a first L0 win: Level 1 is open, Play level 1: ' + b);
    await p.click('#tocover');
    check((await p.getAttribute('#levels button[data-lv="1"]', 'aria-checked')) === 'true', W + ' px the cover picks level 1 after the first L0 win');
    await p.click('#levels button[data-lv="0"]');
    b = await win();
    check(/^Run won/.test(b) && !/is open/.test(b) && !await p.isVisible('#ov-next'), W + ' px a 2nd L0 win: no "Level 1 is open" again, no Play level 1: ' + b);
    // the tapped map room after a reload (bug 10): floor 2's first step has two rooms on this code at some point; pick any
    await p.click('#tocover'); await p.fill('#code-in', 'R0SN-33333'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await setRun(`s.path[0] = [0]; s.cleared[0] = [0]; s.at = 0;`);
    const rooms = await p.evaluate(() => [...document.querySelectorAll('#fmap .node.can')].map((g) => g.dataset.n));
    if (rooms.length > 1) {
      await p.click('#fmap .node.can[data-n="' + rooms[1] + '"]');
      await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#map.on');
      check(await p.evaluate((n) => !!document.querySelector('#fmap .node.sel[data-n="' + n + '"]'), rooms[1]), W + ' px a tapped map room is still picked after a reload');
    } else check(false, W + ' px the map test needs a fork after the first room: ' + rooms.join(','));
    check(ext.length === 0 && errors.length === e0, W + ' px no outside requests, no page errors: ' + ext.length + ' / ' + (errors.length - e0));
    await cx.close();
  }
  });
  sec('progress', async (SEC_W) => {
  // ---- v1.154.0 Your progress (review rank 14): the cover button opens Stats at one progress view (boxes of 347 (v1.226.0: + 6 linked pacts), Pips
  // spent, weapons won of 22, signature tasks of 6, best level by class, the Daily of the last 7 days); Record stats is on
  // for a brand-new player and stays as it was on a phone that played before. ----
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 1 });
    const p = await cx.newPage(), ext = [], e0 = errors.length;
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('request', (r) => { if (!r.url().startsWith(BASE)) ext.push(r.url()); });
    await p.goto(GAME);
    await p.evaluate(() => localStorage.clear());
    await p.goto(GAME);
    if (await p.isVisible('#skip')) await p.click('#skip');
    await p.waitForSelector('#cover.on');
    check(await p.getAttribute('#rec-toggle', 'aria-pressed') === 'true' && await p.evaluate(() => JSON.parse(localStorage.getItem('og.dice.rec.v1')).on) === true, W + ' px a new player: Record stats is on');
    // a phone that played before (a level save, no stats store): stays off
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    check(await p.getAttribute('#rec-toggle', 'aria-pressed') === 'false', W + ' px a phone that played before: Record stats stays off');
    // a save with some progress and two Dailies this week
    await p.evaluate(() => {
      const st = window.__dice.meta(); st.own = ['tough1', 'tough2', 'purse']; st.pips = 12; st.earned = 40;
      st.won = { c: { warrior: { 0: 0, 1: 0 }, archer: { z: 0 } }, w: { sword: { 0: 0, 1: 0 }, short: { z: 0 } } }; st.wonV = 1;
      localStorage.setItem('og.dice.meta.v1', JSON.stringify(st));
      localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 1, pick: 0 }));
      const d = new Date(), y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
      const res = {}; res[Dice.dailyCode(d)] = [{ who: 'You', won: false, reached: 2, score: 900, time: '9:00' }]; res[Dice.dailyCode(y)] = [{ who: 'You', won: true, reached: 3, score: 2400, time: '19:00' }, { who: 'Ann', won: true, reached: 3, score: 9999, time: '1:00' }];
      localStorage.setItem('og.dice.results.v1', JSON.stringify(res));
    });
    await p.goto(GAME); await p.waitForSelector('#cover.on');
    check(/^3 of 347 boxes · 2 weapons won$/.test(await p.textContent('#prog-sub')), W + ' px the cover: Your progress ' + await p.textContent('#prog-sub'));
    await p.click('#prog-open'); await p.waitForSelector('#stats.on');
    const pr = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#prog li')].map((l) => l.textContent), cls: [...document.querySelectorAll('table[aria-label="Best level by class"] tbody tr')].map((r) => r.textContent),
      day: [...document.querySelectorAll('table[aria-label^="Daily, last 7 days"] tbody tr')].map((r) => r.textContent), cap: (document.querySelector('table[aria-label^="Daily, last 7 days"]') || {}).ariaLabel, focus: document.activeElement.id, sw: document.documentElement.scrollWidth }));
    check(pr.rows.join('|') === 'Hero tree boxes3 of 347|Pips spent' + (5 + 10 + 5) + ' · 12 to spend|Weapons won2 of 22|Signature tasks0 of 6', W + ' px Your progress rows: ' + pr.rows.join(' | '));
    check(pr.cls[0] === 'WarriorLevel 1' && pr.cls[1] === 'ArcherZen only' && pr.cls.slice(2).every((x) => /locked$/.test(x)), W + ' px best level by class: ' + pr.cls.join(' | '));
    check(pr.day.length === 7 && /^Today, .*floor 2 · 900$/.test(pr.day[0]) && /won · 2,400$/.test(pr.day[1]) && pr.day.slice(2).every((x) => /not played$/.test(x)) && /2 of 7 played/.test(pr.cap), W + ' px the Daily, last 7 days: ' + pr.day.slice(0, 3).join(' | '));
    check(pr.focus === 'prog-h' && pr.sw <= W, W + ' px Your progress takes focus, no sideways scroll (' + pr.sw + ')');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'progress-' + W + '.png'), fullPage: false });
    check(ext.length === 0 && errors.length === e0, W + ' px progress: no outside requests, no page errors');
    await cx.close();
  }
  });
  sec('fightfit', async () => {
  // ---- v1.168.2 the fight fits the screen (offline-apps-design/pip-layout): no page scroll at 390x844, 320x568 and
  // 844x390 with 4 and 6 cards and a long hint; every gear card above the dice row; one Pause (status row, P key, aria);
  // the hint wraps, never scrolls; no page header in a fight (Exit to menu is in Pause), the header on the map. ----
  const LONG = 'A long tip: the Cleaver cuts a die in two, so a 6 becomes a 3 and a 3, and both can go on other cards this turn. Then End turn.';
  for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
    const V = w + 'x' + h;
    let cx = await newCtx({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('dialog', (d) => d.accept());
    const toCover = async () => { if (await p.isVisible('#pz-cover')) await p.click('#pz-cover'); await p.waitForSelector('#cover.on'); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); });
    await p.reload(); await p.waitForSelector('#cover.on');
    const setRun = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(150); };
    const fit = () => p.evaluate(() => {
      const tr = document.getElementById('trayrow'), top = tr.hidden ? innerHeight : tr.getBoundingClientRect().top;
      const eqs = [...document.querySelectorAll('#gear .eq')].map((e) => e.getBoundingClientRect());
      const m = document.getElementById('msg'), cs = getComputedStyle(m);
      return { sh: document.documentElement.scrollHeight, vh: innerHeight, sw: document.documentElement.scrollWidth, vw: innerWidth, n: eqs.length,
        cut: eqs.filter((r) => r.top < -0.5 || r.bottom > top + 0.5 || r.right > innerWidth + 0.5).length,
        pauses: [...document.querySelectorAll('button[aria-label="Pause"]')].filter((b) => b.offsetParent).map((b) => b.id),
        msgSide: m.scrollWidth > m.clientWidth + 1, msgOv: cs.overflowX + '/' + cs.overflowY, msgText: m.textContent,
        header: !!document.querySelector('header.bar').offsetParent, fit: ['fit1', 'fit2', 'fit3'].filter((c) => document.getElementById('dd').classList.contains(c)).length };
    });
    await p.fill('#code-in', 'R-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    check(await p.isVisible('header.bar a[data-exit]'), V + ' the map keeps the page header and its Back');
    await p.click('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(150);
    for (const [k, fn] of [['4 cards', ''], ['6 cards', `s.gear.push({ id: 'thorns', up: false }, { id: 'sword', up: true });`]]) {
      if (fn) await setRun(fn);
      for (const long of [false, true]) {
        if (long) { await p.evaluate((t) => { document.getElementById('msg').textContent = t; }, LONG); await p.waitForTimeout(100); }
        const f = await fit(), L = V + ' ' + k + (long ? ', a long hint' : '') + ': ';
        check(f.sh <= f.vh + 1 && f.sw <= f.vw, L + 'no page scroll (' + f.sh + ' / ' + f.vh + ', ' + f.sw + ' / ' + f.vw + ', fit ' + f.fit + ')');
        check(f.n === (fn ? 6 : 4) && f.cut === 0, L + 'every gear card shows above the dice row (' + f.n + ' cards, ' + f.cut + ' cut)');
        check(f.pauses.length === 1 && f.pauses[0] === 'pause', L + 'one Pause, in the status row: ' + f.pauses.join(','));
        check(!f.msgSide && f.msgOv === 'visible/visible' && (!long || f.msgText === LONG), L + 'the hint wraps in full, no scroll (' + f.msgOv + ')');
        check(!f.header, L + 'no page header in a fight');
      }
    }
    // the one Pause: aria-label, title, the P key, Exit to menu in Pause (fight only), Resume last
    check(await p.getAttribute('#pause', 'aria-label') === 'Pause' && /\(P\)/.test(await p.getAttribute('#pause', 'title')) && !(await p.$('#tpause')), V + ' Pause keeps its aria-label and P title; no dice row Pause');
    await p.keyboard.press('p'); await p.waitForSelector('#pause-ov:not([hidden])');
    const ex = await p.evaluate(() => { const a = document.getElementById('pz-exit'), b = [...document.querySelectorAll('#pause-ov .pz-col button')].filter((x) => x.offsetParent); return { vis: !!a.offsetParent, href: a.getAttribute('href'), lab: a.getAttribute('aria-label'), last: b[b.length - 1].id, h: Math.round(a.getBoundingClientRect().height) }; });
    check(ex.vis && ex.href === '../../' && ex.lab === 'Exit to menu' && ex.last === 'resume' && ex.h >= 44, V + ' the P key opens Pause; Exit to menu is there (44 px); Resume last: ' + JSON.stringify(ex));
    await p.keyboard.press('Escape'); await p.waitForSelector('#pause-ov', { state: 'hidden' });
    // Exit from Pause: the run is kept, the menu shows it
    await p.keyboard.press('p'); await p.waitForSelector('#pause-ov:not([hidden])');
    await p.click('#pz-exit'); await p.waitForURL(BASE);
    check((await p.evaluate(() => Menu.inProgress().map((x) => x.game.id))).includes('dice'), V + ' Exit to menu from Pause: the menu has Continue for the run');
    await p.goto(GAME); await p.waitForSelector('#pause-ov:not([hidden])');
    await toCover();
    check(await p.evaluate(() => !!document.querySelector('header.bar').offsetParent && !document.getElementById('pz-exit').offsetParent), V + ' the cover: the page header is back');
    // the Magician (no gear, the hand): one Pause, no sideways scroll
    // (a fresh context each: the page saves its run again when it unloads)
    const fresh = async (fn) => { await cx.close(); cx = await newCtx({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); p = await cx.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
      await p.goto(GAME); await p.evaluate(fn); await p.reload(); await p.waitForSelector('#cover.on'); };
    if (w === 390) {
      await fresh(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 2, pick: 0, wonM: 2, wonG: 0, wonD: 0, cls: 'magician' })); });
      await p.fill('#code-in', 'RK-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await p.click('#go'); await p.waitForSelector('#fight.on'); await p.waitForTimeout(150);
      const mg = await p.evaluate(() => ({ hand: !document.getElementById('hand').hidden, sw: document.documentElement.scrollWidth, header: !!document.querySelector('header.bar').offsetParent, pauses: [...document.querySelectorAll('button[aria-label="Pause"]')].filter((x) => x.offsetParent).length }));
      check(mg.hand && mg.sw <= 390 && mg.pauses === 1 && !mg.header, V + ' the Magician: the hand shows, one Pause, no header, no sideways scroll ' + JSON.stringify(mg));
    }
    // the practice fight keeps the page header (no Pause there: Skip and Back)
    await fresh(() => { localStorage.clear(); });
    await p.click('#new'); await p.waitForSelector('#fight.on');
    check(!!(await p.evaluate(() => window.__dice.tut())) && await p.isVisible('header.bar a[data-exit]') && await p.isVisible('#skip'), V + ' the practice fight keeps the page header (Back) and Skip');
    await cx.close();
  }
  });

  sec('wfx', async (SEC_W) => {
  // ---- v1.345.0 weapon fx at 390 and 320 (ui/wfx.js): a play draws its look and ends; the stamps still land; a tap
  // skips; Speed Off and reduced motion draw nothing; a many-hits turn chains; the foe's hit; nothing cut at 320 ----
  const SHW = process.env.WFXSHOTS || '';
  if (SHW) fs.mkdirSync(SHW, { recursive: true });
  for (const W of SEC_W) {
    const cx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320 });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e))); p.on('dialog', (d) => d.accept());
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const set = async (fn) => { await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn); await p.reload(); if (await p.isVisible('#resume')) await p.click('#resume'); await p.waitForSelector('#fight.on'); };
    const rat = `delete s.gear[0].dn; const f = s.fight; f.foe = 'rat'; f.step = 0; f.stun = false; f.burn = 0; f.block = 0; f.hp = f.max = f.turnHp = 60; f.pBlock = 0; s.hp = 30; s.maxHp = 40; f.dice.forEach((x) => { x.on = -1; }); f.uses = {};`;
    // Inked pixels on the fx canvas now.
    const ink = () => p.evaluate(() => { const c = WFX.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i]) n++; return n; });
    const card = (id) => p.evaluate((x) => window.__dice.get().gear.findIndex((g) => g.id === x), id);
    const put = async (d, c) => { await p.click(`#tray .die[data-d="${d}"]`); await p.click(`#gear .eq[data-c="${c}"]`); };
    const shot = async (name, id, q, o) => { if (!SHW) return; await p.evaluate(([a, b, c]) => WFX.still(a, b, c), [id, q, o || {}]); await p.screenshot({ path: path.join(SHW, name + '-' + W + '.png') }); await p.evaluate(() => WFX.skip()); };
    await p.goto(GAME);
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'normal'); });
    await p.reload(); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RSN-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.click('#go'); await p.waitForSelector('#fight.on');
    const info = await p.evaluate(() => ({ ids: WFX.ids().length, owl: WFX.def('owl').len, cv: getComputedStyle(WFX.canvas).pointerEvents, aria: WFX.canvas.getAttribute('aria-hidden') }));
    check(info.ids >= 27 && info.owl === 850 && info.cv === 'none' && info.aria === 'true', W + ' px wfx: 27+ looks, Owl Transform 850 ms, the canvas takes no taps and is aria-hidden: ' + JSON.stringify(info));
    // The look map: weapons, families, the Druid claw by beast, the Armsmaster's form, a spell by its well, util none.
    const lk = await p.evaluate(() => {
      const L = (s, id, ev, x) => WFX.look(Object.assign({ weapon: 'sword' }, s), Object.assign({ id }, x || {}), ev.map((k) => ({ k })));
      return [L({}, 'sword', ['dmg']), L({}, 'volley', ['dmg']), L({}, 'hammer', ['dmg']), L({}, 'torch', ['burn']), L({ weapon: 'wolf' }, 'claw', ['dmg']), L({ weapon: 'wyvern' }, 'claw', ['dmg']),
        L({}, 'ujolt', ['dmg'], { box: 3 }), L({}, 'short', ['dmg'], { box: 1 }), L({ weapon: 'rune' }, 'lance', ['dmg']), L({}, 'herbs', ['heal']), L({}, 'shield', ['block']), L({}, 'cleaver', ['split']), L({}, 'bomb', ['dmg']),
        WFX.look({ weapon: 'owl' }, { id: 'owl' }, [{ k: 'grove' }, { k: 'transform', owl: true }])].join(',');
    });
    check(lk === 'sword,short,mace,fire,wolf,wyvern,jolt,short,lance,heal,block,,bomb,owl', W + ' px wfx: card to look (families, beast claw, Armsmaster form, util none, Owl): ' + lk);
    // A Sword play: the look draws at once, the stamp still lands, the next die lifts at once; it ends by itself.
    const sw = await card('sword');
    await set(rat + ' f.dice[0].v = 5; f.dice[1].v = 2; f.dice[2].v = 6; f.dice[3].v = 4;');
    await put(0, sw);
    await p.waitForTimeout(60);
    const a1 = await p.evaluate(() => ({ busy: WFX.busy(), last: WFX.played().pop() }));
    const i1 = await ink();
    await p.click('#tray .die[data-d="1"]');
    const a2 = await p.evaluate(() => ({ lift: document.querySelectorAll('#tray .die.lift').length, st: [...document.querySelectorAll('.dd-float.pf-stamp.hurt')].map((e) => e.textContent) }));
    check(a1.busy && a1.last === 'sword' && i1 > 20 && a2.lift === 1 && a2.st.includes('\u22125'), W + ' px wfx: a Sword play draws its slash (' + i1 + ' px), stamps \u22125, and the next die lifts at once: ' + JSON.stringify([a1, a2]));
    await p.waitForFunction(() => !WFX.busy(), null, { timeout: 3000 }).catch(() => {});
    check(await p.evaluate(() => !WFX.busy()) && await ink() === 0, W + ' px wfx: the Sword effect ends by itself and clears the canvas');
    // Tap skip: a tap on the fight (not a die or a card) ends it now.
    await p.click('#tray .die.lift');   // put the lifted die down
    await set(rat + ' s.gear.push({ id: \'bomb\', up: false }); f.dice[0].v = 6;');
    const bc = await card('bomb');
    await put(0, bc);
    await p.waitForTimeout(40);
    const b1 = await p.evaluate(() => WFX.busy());
    await p.click('#foe-name');
    await p.waitForTimeout(40);
    const b2 = { busy: await p.evaluate(() => WFX.busy()), ink: await ink() };
    check(b1 && !b2.busy && b2.ink === 0, W + ' px wfx: a tap on the fight skips the Bomb at once: ' + JSON.stringify([b1, b2]));
    // A many-hits turn: 3 plays fast (they chain), then the 8-look chain of the design within 1.6 s.
    await set(rat + ' s.gear.push({ id: \'hammer\', up: false }, { id: \'dual\', up: false }); f.dice[0].v = 6; f.dice[1].v = 5; f.dice[2].v = 3;');
    const hm = await card('hammer'), du = await card('dual');
    const n0 = await p.evaluate(() => WFX.played().length);
    await put(0, hm); await put(1, sw); await put(2, du);
    const m1 = await p.evaluate((n) => WFX.played().slice(n), n0);
    check(m1.join(',') === 'mace,sword,dual', W + ' px wfx: three plays in a row chain their looks (Hammer, Sword, Dual): ' + m1.join(','));
    await p.waitForFunction(() => !WFX.busy(), null, { timeout: 4000 }).catch(() => {});
    const ch = await p.evaluate(() => new Promise((res) => {
      const ids = ['sword', 'dual', 'short', 'short', 'mace', 'bomb', 'heal', 'block'], t0 = performance.now(), hits = ids.map((id) => WFX.run(id, { c: 0 }));
      const tick = () => { if (WFX.busy() && performance.now() - t0 < 5000) requestAnimationFrame(tick); else res({ hits, ms: Math.round(performance.now() - t0) }); };
      requestAnimationFrame(tick);
    }));
    check(ch.hits.every((h, i) => h > 0 && (!i || h >= ch.hits[i - 1])) && ch.hits[7] <= 1700 && ch.ms < 2300, W + ' px wfx: 8 looks in one turn chain in order, the last lands by 1.7 s, all gone in ' + ch.ms + ' ms: ' + ch.hits.join(','));
    // The foe's hit in the foe turn (its step), then nothing left.
    await set(rat);
    const n1 = await p.evaluate(() => WFX.played().length);
    await p.click('#end');
    await p.waitForTimeout(250);
    const fh = await p.evaluate((n) => WFX.played().slice(n), n1);
    check(fh.includes('foehit'), W + ' px wfx: the foe turn draws the foe\u2019s hit: ' + fh.join(','));
    await p.waitForFunction(() => !document.getElementById('fight').classList.contains('pf-busy') && !WFX.busy(), null, { timeout: 5000 }).catch(() => {});
    // Nothing cut: every look, 11 frames, drawn with an 80 px margin round the screen: no ink in the margin.
    const cut = await p.evaluate((c) => {
      const out = [], m = 80;
      WFX.ids().forEach((id) => {
        let n = 0;
        for (let i = 0; i <= 10; i++) {
          const cv = WFX.render(id, i / 10, m, { c }); if (!cv) { n = -1; break; }
          const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
          for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { if (x >= m && x < w - m && y >= m && y < h - m) continue; if (d[(y * w + x) * 4 + 3] > 8) n++; }
        }
        if (n) out.push(id + ':' + n);
      });
      return out;
    }, sw);
    check(!cut.length, W + ' px wfx: no look is cut at the screen edge (27 looks, 11 frames each): ' + (cut.join(' ') || 'none'));
    // Shots (WFXSHOTS): still frames on the real fight, the move and the ending.
    await shot('wfx-sword-hit', 'sword', 0.3, { c: sw }); await shot('wfx-sword-end', 'sword', 0.84, { c: sw });
    await shot('wfx-bomb-hit', 'bomb', 0.55, { c: sw }); await shot('wfx-mace-end', 'mace', 0.84, { c: sw });
    await shot('wfx-short-hit', 'short', 0.38, { c: sw }); await shot('wfx-heal', 'heal', 0.5);
    await shot('wfx-foehit', 'foehit', 0.5); await shot('wfx-owl', 'owl', 0.4);
    // Speed Off: no look is drawn; the stamp still shows.
    await p.evaluate(() => localStorage.setItem('og.dice.speed.v1', 'off'));
    await set(rat + ' f.dice[0].v = 5;');
    const n2 = await p.evaluate(() => WFX.played().length);
    await put(0, sw);
    await p.waitForTimeout(80);
    const o1 = await p.evaluate((n) => ({ n: WFX.played().length - n, busy: WFX.busy(), st: [...document.querySelectorAll('.dd-float.hurt')].map((e) => e.textContent) }), n2);
    check(o1.n === 0 && !o1.busy && await ink() === 0 && o1.st.length > 0, W + ' px wfx: Speed Off draws nothing, the hurt stamp still shows: ' + JSON.stringify(o1));
    // Reduced motion (at Normal): nothing drawn either.
    await p.evaluate(() => localStorage.setItem('og.dice.speed.v1', 'normal'));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await set(rat + ' f.dice[0].v = 5;');
    const n3 = await p.evaluate(() => WFX.played().length);
    await put(0, sw);
    await p.waitForTimeout(80);
    check(await p.evaluate((n) => WFX.played().length === n && !WFX.busy(), n3) && await ink() === 0, W + ' px wfx: reduced motion draws nothing');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + ' px wfx: no sideways scroll');
    // v1.345.0 fix round 1: the Magician draws one look for each zone that hits (both zones: two, chained).
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.speed.v1', 'normal'); });
    await p.goto(GAME); if (await p.isVisible('#pz-cover')) await p.click('#pz-cover');
    await p.waitForSelector('#cover.on');
    await p.fill('#code-in', 'RK-48213'); await p.click('#codeform button'); await p.waitForSelector('#map.on');
    await p.click('#go'); await p.waitForSelector('#fight.on');
    await set('s.fight.dice = [8, 8, 3, 5, 1, 9, 9, 9, 2, 4].map((v, i) => ({ v, on: -1, z: i < 5 ? "A" : "B" })); s.fight.hp = s.fight.max = s.fight.turnHp = 60; s.fight.block = s.fight.guard = 0; s.fight.traits = []; s.fight.fd = [];');
    const k0 = await p.evaluate(() => WFX.played().length);
    await p.click('#hand-play');
    await p.waitForTimeout(60);
    const kz = await p.evaluate((n) => ({ looks: WFX.played().slice(n), a: /Zone A: .*Hits for/.test(document.getElementById('msg').textContent), b: /Zone B: .*Hits for/.test(document.getElementById('msg').textContent) }), k0);
    check(kz.a && kz.b && kz.looks.join(',') === 'hands,hands', W + ' px wfx: Magician, both zones hit: two Cardician looks, chained: ' + JSON.stringify(kz));
    await p.waitForFunction(() => !WFX.busy(), null, { timeout: 3000 }).catch(() => {});
    await cx.close();
    // v1.345.0 fix round 1: on a short phone (320 x 568) the fight scrolls and the foe sits above the top edge; the
    // look still shows on the screen (at the top edge, under the foe).
    if (W !== 320) continue;
    const cs = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const q = await cs.newPage();
    q.on('pageerror', (e) => errors.push(String(e))); q.on('dialog', (d) => d.accept());
    await q.goto(GAME);
    await q.evaluate(() => { localStorage.removeItem('og.dice.v2'); localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.speed.v1', 'normal'); });
    await q.reload(); if (await q.isVisible('#pz-cover')) await q.tap('#pz-cover');
    await q.waitForSelector('#cover.on');
    await q.fill('#code-in', 'RAS-48213'); await q.click('#codeform button'); await q.waitForSelector('#map.on');
    await q.tap('#go'); await q.waitForSelector('#fight.on');
    await q.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, rat + ' f.dice[0].v = 3; f.dice[1].v = 4;');
    await q.reload(); if (await q.isVisible('#resume')) await q.tap('#resume'); await q.waitForSelector('#fight.on');
    const sb = await q.evaluate(() => window.__dice.get().gear.findIndex((g) => g.id === 'short'));
    await q.evaluate(() => window.scrollTo(0, 100000));
    await q.waitForTimeout(100);
    await q.tap('#tray .die[data-d="0"]');
    const pre = await q.evaluate(() => ({ y: Math.round(scrollY), top: Math.round(document.getElementById('foe-art').getBoundingClientRect().top) }));
    await q.tap(`#gear .eq[data-c="${sb}"]`);
    await q.waitForTimeout(110);
    const ik = await q.evaluate(() => {
      const c = WFX.canvas, w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, r = w / innerWidth; let n = 0, y0 = 1e9, y1 = -1;
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 8) { n++; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { n, y0: Math.round(y0 / r), y1: Math.round(y1 / r), last: WFX.played().pop() };
    });
    check(pre.y > 0 && pre.top < 0 && ik.last === 'short' && ik.n > 20 && ik.y0 >= 0 && ik.y1 <= 568, '320 x 568 wfx: scrolled so the foe is above the top (' + JSON.stringify(pre) + '), the Short Bow look still shows on screen: ' + JSON.stringify(ik));
    await cs.close();
    continue;
  }
  });
  sec('offline', async () => { await main('offline');
  // ---- offline ----
  server.kill();
  await context.setOffline(true);
  await page.goto(GAME);
  await page.waitForSelector('#cover.on, #map.on, #fight.on, #pick.on', { state: 'attached' });
  check(await page.evaluate(() => !!(window.Dice && window.Run && window.DiceArt && window.rough)), 'offline: the game and js/run.js load from the cache');
  // v1.188.1 (CODE-STRUCTURE.md): the page loads in parts (logic/, meta/, ui/, css/); each one it loads is in the cache.
  const notCached = await page.evaluate(async () => {
    const urls = [...document.querySelectorAll('script[src]')].map((s) => s.src).concat([...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href));
    const miss = [];
    for (const u of urls) if (!(await caches.match(u))) miss.push(u);
    return { n: urls.length, miss };
  });
  check(notCached.n >= 40 && notCached.miss.length === 0, 'offline: all ' + notCached.n + ' scripts and styles of the page are in the cache ' + JSON.stringify(notCached.miss));
  if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
  await page.click('#new');
  await page.waitForSelector('#map.on');
  await page.click('#go');
  await page.waitForSelector('#fight.on');
  check((await page.locator('#tray .die').count()) >= 1, 'offline: a new run starts and rolls');
  await context.setOffline(false);

  });
  // ---- run the units; the requests and page errors go to the runner, which checks them over all shards ----
  let reqDone = false;
  const reqOut = () => {
    if (reqDone) return;
    reqDone = true;
    const external = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:' + ORIGIN));   // v1.27.0: Save file is a local blob
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const pre = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
    const notPre = [...requested].filter((u) => u.startsWith(BASE) && !u.endsWith('/sw.js') && !pre.includes(u.split('?')[0]) && u.includes('/games/dice/'));
    console.log('@@req\t' + JSON.stringify({ external, notPre: notPre.map((u) => u.slice(BASE.length)) }));
  };
  for (const u of process.env.E2E_UNITS.split(',')) {
    const [id, w] = u.split(':'), t0 = Date.now();
    if (id === 'offline') reqOut();   // before the server stops
    UNIT = u;
    try { await SEC[id](w ? [+w] : [390, 320]); } catch (e) { check(false, 'the section stopped: ' + String((e && e.message) || e).split('\n').slice(0, 3).join(' | ')); }
    UNIT = '';
    if (context) { await context.close().catch(() => {}); context = null; }
    console.log('@@time\t' + u + '\t' + (Date.now() - t0));
  }
  reqOut();
  console.log('@@errors\t' + JSON.stringify(errors));
  await browser.close();
  server.kill();
}

// ---- the runner: pick the sections, split them over the shards, print the results in section order ----
const UNITS = [].concat(...SECTIONS.map((x) => (x.w ? [390, 320].map((w) => ({ u: x.id + ':' + w, id: x.id, t: x.t / 2, tags: x.tags })) : [{ u: x.id, id: x.id, t: x.t, tags: x.tags }])));
function changedTags(base) {
  const git = (a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
  const files = git(['diff', '--name-only', base]).split('\n').filter(Boolean);
  const tags = new Set();
  files.forEach((f) => (FILE_TAGS[f] || []).forEach((t) => tags.add(t)));
  const code = files.filter((f) => /^games\/dice\/(dice|dice-ui)\.js$|^games\/dice\/(logic|ui)\/[a-z0-9-]+\.js$|^games\/dice\/(dice\.css|index\.html)$|^games\/dice\/css\/[a-z0-9-]+\.css$/.test(f));
  if (code.length) {
    const lines = git(['diff', '-U0', base, '--'].concat(code)).split('\n').filter((l) => /^[+-][^+-]/.test(l));
    for (const t in WORD_TAGS) if (lines.some((l) => WORD_TAGS[t].test(l))) tags.add(t);
  }
  return { files, tags: [...tags] };
}
function pick() {
  let list = UNITS;
  if (OPT.only) list = list.filter((x) => OPT.only.includes(x.u) || OPT.only.includes(x.id));
  let tags = OPT.tags;
  if (OPT.changed) {
    const c = changedTags(OPT.changed);
    tags = (tags || []).concat(c.tags);
    console.log('--changed ' + OPT.changed + ': ' + c.files.length + ' files, tags: ' + (c.tags.join(' ') || 'none'));
  }
  if (tags) list = list.filter((x) => x.tags.some((t) => tags.includes(t)));
  return list;
}
const mmss = (ms) => Math.floor(ms / 60000) + 'm' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + 's';
function runner() {
  let list = pick();
  if (OPT.list) { list.forEach((x) => console.log(x.u.padEnd(14) + x.tags.join(' '))); return; }
  if (!list.length) { console.log('e2e-dice: no section picked'); process.exit(OPT.changed ? 0 : 1); }   // --changed with no tag hit: nothing to run
  // Longest first onto the least loaded shard; each shard keeps the section order.
  const n = Math.min(OPT.shards, list.length), shards = Array.from({ length: n }, () => ({ t: 0, units: [] }));
  list.slice().sort((a, b) => b.t - a.t).forEach((x) => { const sh = shards.reduce((a, b) => (b.t < a.t ? b : a)); sh.t += x.t; sh.units.push(x); });
  shards.forEach((sh) => sh.units.sort((a, b) => UNITS.indexOf(a) - UNITS.indexOf(b)));
  // --part K (tools/gate.js): run only shard K of N in this process, so a gate can run the shards as its own jobs.
  if (OPT.part) {
    if (OPT.part > n) { console.log('e2e-dice: no shard ' + OPT.part + ' of ' + n); process.exit(0); }
    const keep = shards[OPT.part - 1];
    shards.length = 0; shards.push(keep); list = list.filter((x) => keep.units.includes(x));
  }
  // E2E_PORTS split per shard.
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number), span = Math.floor((hi - lo + 1) / shards.length);
  if (span < 2) throw new Error('E2E_PORTS ' + lo + '-' + hi + ' is too small for ' + n + ' shards');
  const lines = {}, req = [], errs = [], t0 = Date.now();
  list.forEach((x) => { lines[x.u] = []; });
  const quietFail = (u, l) => { if (!OPT.verbose && l.startsWith('FAIL ')) console.log('FAIL [' + u + '] ' + l.slice(5)); };
  const jobs = shards.map((sh, k) => new Promise((done) => {
    const env = Object.assign({}, process.env, { E2E_UNITS: sh.units.map((x) => x.u).join(','), E2E_PORTS: (lo + k * span) + '-' + (lo + (k + 1) * span - 1) });
    const ch = spawn(process.execPath, [__filename].concat(POS), { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = '', err = '', got = false;
    const started = Date.now();
    ch.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const l = buf.slice(0, i), tab = l.indexOf('\t');
        buf = buf.slice(i + 1);
        if (l.startsWith('@@req\t')) req.push(JSON.parse(l.slice(6)));
        else if (l.startsWith('@@errors\t')) { errs.push(...JSON.parse(l.slice(9))); got = true; }
        else if (l.startsWith('@@time\t')) { if (process.env.E2E_TIMES) console.log(l); }   // ms a section (for the t numbers above)
        else if (l.startsWith('@') && tab > 0 && lines[l.slice(1, tab)]) { lines[l.slice(1, tab)].push(l.slice(tab + 1)); quietFail(l.slice(1, tab), l.slice(tab + 1)); }
        else if (l.trim()) err += l + '\n';
      }
    });
    ch.stderr.on('data', (d) => { err += d; });
    ch.on('close', (code) => { sh.ms = Date.now() - started; sh.code = code; sh.ok = got; sh.err = err; done(); });
  }));
  Promise.all(jobs).then(() => {
    const all = [];
    const add = (u, l) => { all.push(l); if (!lines[u]) quietFail(u, l); };
    list.filter((x) => x.id !== 'offline').forEach((x) => lines[x.u].forEach((l) => all.push(l)));
    if (req.length) {
      const ext = [].concat(...req.map((r) => r.external)), np = [...new Set([].concat(...req.map((r) => r.notPre)))];
      add('requests', (ext.length === 0 ? 'PASS ' : 'FAIL ') + '0 external requests' + (ext.length ? ': ' + ext.slice(0, 3) : ''));
      add('requests', (np.length === 0 ? 'PASS ' : 'FAIL ') + 'every Pip Climb file is precached' + (np.length ? ': ' + np : ''));
    }
    list.filter((x) => x.id === 'offline').forEach((x) => lines[x.u].forEach((l) => all.push(l)));
    add('errors', (errs.length === 0 ? 'PASS ' : 'FAIL ') + 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    shards.forEach((sh, k) => { if (!sh.ok) add('shard ' + (k + 1), 'FAIL shard ' + (k + 1) + ' stopped (exit ' + sh.code + '): ' + (sh.err.split('\n').find((l) => /Error|error:/.test(l)) || sh.err.trim().split('\n').pop() || '').trim()); });
    if (OPT.verbose) all.forEach((l) => console.log(l));
    const pass = all.filter((l) => l.startsWith('PASS ')).length, fail = all.length - pass;
    shards.forEach((sh, k) => {
      const ls = [].concat(...sh.units.map((x) => lines[x.u])), f = ls.filter((l) => !l.startsWith('PASS ')).length;
      console.log('shard ' + (k + 1) + '/' + n + ': ' + (ls.length - f) + ' pass, ' + f + ' fail, ' + mmss(sh.ms) + ' (' + sh.units.map((x) => x.u).join(' ') + ')');
    });
    console.log('e2e-dice: ' + pass + ' pass, ' + fail + ' fail, ' + (OPT.part ? 'shard ' + OPT.part + ' of ' + n : n + ' shard' + (n > 1 ? 's' : '')) + ', ' + mmss(Date.now() - t0));
    process.exit(fail ? 1 : 0);
  });
}

if (process.env.E2E_UNITS) worker().then(() => process.exit(failures ? 1 : 0), (e) => { console.error(e); process.exit(1); });
else runner();
