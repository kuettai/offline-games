// Browser test for Pip Swirl. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswirl.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const PS = require('../games/pipswirl/pipswirl.js');
const Bot = require('../tools/pipswirl-bot.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswirl');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/pipswirl/';
const KEY = 'og.pipswirl.v1';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PROG = { sh: { E: 26, W: 31, L: 40, G: 4 }, cr: 2, heroes: { cinder: 2, ripple: 1, sprout: 2, glint: 1, dusk: 1 }, team: ['cinder', 'ripple', 'sprout', 'glint'],
  first: ['s1', 's2', 's3'], stars: { s1: 3, s2: 2, s3: 1 }, best: {}, built: ['board'], quests: [], day: '', today: [], week: '', weekWon: false, pick: 'E' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  // o: { W, H, motion, fast, prog, mode }
  async function open(o) {
    o = o || {};
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    cx.on('request', (r) => requested.add(r.url()));
    const save = o.prog === null ? null : JSON.stringify({ v: 1, mode: o.mode || 'timer', prog: o.prog || PROG });
    await page.addInitScript(([k, v, fast]) => {
      if (!sessionStorage.getItem('ps-init')) { if (v) localStorage.setItem(k, v); sessionStorage.setItem('ps-init', '1'); }
      if (fast) window.__psFast = 1;
      window.__psSeed = 4242;
    }, [KEY, save, o.fast !== false]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForFunction(() => window.__ps && window.PSFight);
    return { cx, page };
  }
  const shot = async (page, name) => { if (!SHOTS) return; await sleep(500); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const noSide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const fstate = (page) => page.evaluate(() => { const F = window.PSFight.state(); return F ? JSON.parse(JSON.stringify({ st: F.st, busy: F.busy, mode: F.mode, drag: F.drag ? { path: F.drag.path } : null })) : null; });
  // A one-swap move that makes a set of a team hero's kind (or any set). Computed with the engine on the page's board.
  function findMove(st, any) {
    const kinds = st.team.map((h) => h.k);
    for (let i = 0; i < st.b.c.length; i++) for (let j = i + 1; j < st.b.c.length; j++) {
      if (!PS.adj(st.b, i, j, st.diag) || st.b.f[i] || st.b.f[j]) continue;
      const b = JSON.parse(JSON.stringify(st.b)); PS.swap(b, i, j); const s = PS.sets(b);
      if (s.length && (any || s.some((x) => kinds.includes(x.k)))) return [i, j];
    }
    return null;
  }
  function findDud(st) { // a swap that makes no set
    for (let i = 0; i < st.b.c.length; i++) for (let j = i + 1; j < st.b.c.length; j++) {
      if (!PS.adj(st.b, i, j, st.diag) || st.b.f[i] || st.b.f[j] || !PS.live(st.b.c[i])) continue;
      const b = JSON.parse(JSON.stringify(st.b)); PS.swap(b, i, j); if (!PS.sets(b).length) return [i, j];
    }
    return null;
  }
  async function centre(page, i) {
    const r = await page.evaluate((i) => { const c = document.getElementById('boardc').getBoundingClientRect(), g = window.PSFight.geo(), w = window.PSFight.state().st.b.w; return { x: c.left + (i % w + 0.5) * g.cell, y: c.top + ((i / w | 0) + 0.5) * g.cell }; }, i);
    return r;
  }
  async function mouseDrag(page, cells) {
    let p = await centre(page, cells[0]); await page.mouse.move(p.x, p.y); await page.mouse.down();
    for (let k = 1; k < cells.length; k++) { p = await centre(page, cells[k]); await page.mouse.move(p.x, p.y, { steps: 6 }); }
    await page.mouse.up();
  }
  async function touchDrag(page, cells) {
    const s = await page.context().newCDPSession(page);
    let p = await centre(page, cells[0]);
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
    for (let k = 1; k < cells.length; k++) {
      const q = await centre(page, cells[k]);
      for (let t = 1; t <= 6; t++) await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x + (q.x - p.x) * t / 6, y: p.y + (q.y - p.y) * t / 6 }] });
      p = q;
    }
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const idle = (page) => page.waitForFunction(() => { const F = window.PSFight.state(); return !F || !F.busy; }, null, { timeout: 20000 });

  // ---- 1. camp, a new save, 3 sizes ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, prog: null });
    const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s && s.v === 1 && s.prog.team.join() === 'cinder,ripple,sprout', `${W}x${H} new save: v1, the 3 start heroes`);
    check(await page.isVisible('#v-camp') && await page.isVisible('#t-hill') && await noSide(page), `${W}x${H} camp: tiles, no side scroll`);
    check((await page.getAttribute('html', 'data-theme')) === 'light', `${W}x${H} light only`);
    check(await page.evaluate(() => document.getElementById('res').getAttribute('aria-label')) === 'Ember 0, Wave 0, Leaf 0, Glow 0 shards, 0 Crests', `${W}x${H} resources read as one line`);
    await shot(page, `camp-new-${W}`);
    await cx.close();
  }

  // ---- 2. hill, stage card, a fight at 3 sizes: the board fits, mouse drag makes a turn ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H });
    await page.click('#t-hill');
    check(await page.isVisible('#v-hill') && (await page.$$('#stages .st')).length === 8 && await page.isDisabled('#stages [data-place="s5"]'), `${W}x${H} hill: 8 stages, Lantern Path locked`);
    check((await page.textContent('#stages [data-place="s4"]')).includes('first clear: 20'), `${W}x${H} hill: Bramble shows its first clear`);
    await shot(page, `hill-${W}`);
    await page.click('#stages [data-place="s2"]');
    check(await page.isVisible('#ov') && (await page.textContent('#ov-panel')).includes('Brook'), `${W}x${H} stage card`);
    const weak = await page.evaluate(() => { const e = document.getElementById('ps-weak'), p = document.getElementById('ov-panel'); return e ? { t: e.textContent, inside: e.getBoundingClientRect().right <= p.getBoundingClientRect().right + 1, icons: e.querySelectorAll('canvas[data-art^="orb:"]').length } : null; });
    check(weak && /Weak to: Leaf/.test(weak.t) && weak.icons >= 1 && weak.inside, `${W}x${H} stage card: Weak to: Leaf with an orb icon, inside the card`);
    check(await noSide(page), `${W}x${H} stage card: no side scroll`);
    await shot(page, `stage-card-${W}`);
    await page.click('#ov [data-act="play"]');
    await page.waitForSelector('#v-fight:not([hidden])');
    const fit = await page.evaluate(() => { const r = document.getElementById('boardc').getBoundingClientRect(), m = document.getElementById('modebar').getBoundingClientRect(); return { bottom: Math.max(r.bottom, m.bottom), h: innerHeight, w: r.width }; });
    check(fit.bottom <= fit.h + 1 && fit.w > 150 && await noSide(page), `${W}x${H} fight: board and drag bar fit (${Math.round(fit.bottom)} <= ${fit.h}), no side scroll`);
    let st = (await fstate(page)).st;
    check(PS.sets(st.b).length === 0, `${W}x${H} the board has no ready line`);
    await shot(page, `fight-${W}`);
    const mv = findMove(st);
    await mouseDrag(page, mv); await idle(page);
    st = (await fstate(page)).st;
    check(st.turn === 1, `${W}x${H} mouse drag: one turn`);
    await page.waitForFunction(() => /combo/.test(document.getElementById('live').textContent), null, { timeout: 3000 }).catch(() => {});
    const said = await page.textContent('#live');
    check(/combo/.test(said), `${W}x${H} the live line says the turn: ${said.slice(0, 60)}`);
    await cx.close();
  }

  // ---- 3. touch drag, a win, the rewards card ----
  {
    const { cx, page } = await open({ motion: true, fast: true, prog: null });
    await page.evaluate(() => window.__ps.startFight('s1'));
    await page.evaluate(() => { const st = window.PSFight.state().st; st.foes.forEach((f) => { f.hp = 1; }); window.PSFight.redraw(); });
    let st = (await fstate(page)).st;
    await touchDrag(page, findMove(st)); await idle(page);
    st = (await fstate(page)).st;
    check(st.turn === 1 && st.wave === 1, 'touch drag: a turn, the wave is beaten, wave 2 comes');
    await page.evaluate(() => { const st = window.PSFight.state().st; st.foes.forEach((f) => { f.hp = 1; }); window.PSFight.redraw(); });
    st = (await fstate(page)).st;
    await touchDrag(page, findMove(st));
    await page.waitForSelector('#ov:not([hidden])', { timeout: 10000 });
    const card = await page.textContent('#ov-panel');
    check(/You won/.test(card) && /First clear: \+20/.test(card) && /Glint joins/.test(card), 'win: rewards card with first clear and the new hero');
    const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.first.includes('s1') && s.prog.heroes.glint === 1 && s.prog.sh.L >= 26 && s.run === null, 'win: saved (first clear, hero, shards, no fight left)');
    await shot(page, 'win-390');
    await page.click('#ov [data-act="again"]');
    await page.evaluate(() => { const st = window.PSFight.state().st; st.foes.forEach((f) => { f.hp = 1; }); st.wave = 1; st.foes = st.foes.slice(0, 1); window.PSFight.redraw(); });
    st = (await fstate(page)).st;
    await page.evaluate((m) => window.PSFight.drag(m), findMove(st));
    await page.waitForSelector('#ov:not([hidden])');
    check(/Win again today: \+1/.test(await page.textContent('#ov-panel')), 'a second win today: +1');
    await cx.close();
  }

  // ---- 4. a loss: no reward, today's first win kept ----
  {
    const { cx, page } = await open();
    await page.evaluate(() => window.__ps.startFight('s2'));
    await page.evaluate(() => { const st = window.PSFight.state().st; st.hp = 1; st.foes.forEach((f) => { f.d = 1; f.hp = 99999; f.max = 99999; }); window.PSFight.redraw(); });
    const st = (await fstate(page)).st;
    await page.evaluate((m) => window.PSFight.drag(m), findDud(st));
    await page.waitForSelector('#ov:not([hidden])');
    const card = await page.textContent('#ov-panel');
    check(/The team fell/.test(card) && /No reward/.test(card), 'loss: the card says no reward');
    const tip = await page.evaluate(() => { const e = document.getElementById('ps-tip'); return e ? { id: e.getAttribute('data-tip'), t: e.textContent } : null; });
    check(tip && tip.id === 'combo' && /Tip: Make 3\+ sets in one drag/.test(tip.t), 'loss: one tip on the card (few combos: make 3+ sets in one drag)');
    check(/Tip:/.test(await page.textContent('#live')), 'loss: the live line reads the tip');
    const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.sh.W === 31 && !s.prog.today.includes('s2') && s.run === null, 'loss: no shards, today\u2019s first win still there');
    await shot(page, 'loss-390');
    await cx.close();
  }

  // ---- 5. Calm and Tap path, Undo and Go; keyboard ----
  {
    const { cx, page } = await open({ mode: 'calm' });
    await page.evaluate(() => window.__ps.startFight('s3'));
    let st = (await fstate(page)).st;
    check((await page.textContent('#steps')) === '0 / 22' && await page.isVisible('#b-undo'), 'Calm: 0 / 22 steps (Steam +2), Undo shown');
    // drag 3 steps without letting go, then check the counter (mouse)
    const a = 0, path = [0, 1, 2, 8];
    let p = await centre(page, a); await page.mouse.move(p.x, p.y); await page.mouse.down();
    for (const c of path.slice(1)) { p = await centre(page, c); await page.mouse.move(p.x, p.y, { steps: 6 }); }
    check((await page.textContent('#steps')) === '3 / 22', 'Calm: 3 steps counted');
    await page.mouse.up(); await idle(page);
    st = (await fstate(page)).st;
    check(st.turn === 1, 'Calm: a turn on let go');
    // Tap path
    await page.click('#mode-fight [data-mode="tap"]');
    check(await page.isVisible('#b-go') && await page.isDisabled('#b-go'), 'Tap path: Go shown, off before a step');
    p = await centre(page, 12); await page.mouse.click(p.x, p.y);
    p = await centre(page, 13); await page.mouse.click(p.x, p.y);
    p = await centre(page, 19); await page.mouse.click(p.x, p.y);
    check((await page.textContent('#steps')) === '2 / 22', 'Tap path: 2 steps');
    await page.click('#b-undo');
    check((await page.textContent('#steps')) === '1 / 22', 'Undo: back to 1');
    await shot(page, 'tap-390');
    await page.click('#b-go'); await idle(page);
    st = (await fstate(page)).st;
    check(st.turn === 2, 'Go ends the move: a turn');
    // keyboard: Timer mode, arrows, Space picks up, arrows move, Space drops
    await page.click('#mode-fight [data-mode="timer"]');
    await page.focus('#boardc');
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');
    check((await fstate(page)).drag !== null, 'keyboard: Space picks up');
    await page.keyboard.press('Escape');
    check((await fstate(page)).drag === null, 'keyboard: Escape before a swap puts it back');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('c');
    check(JSON.stringify((await fstate(page)).drag.path) === '[7,8,15]', 'keyboard: arrows and C (diagonal) move the orb');
    await page.keyboard.press(' '); await idle(page);
    check((await fstate(page)).st.turn === 3, 'keyboard: Space drops, a turn');
    const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.mode === 'timer' && s.run && s.run.turn === 3, 'the mode and the fight in progress are saved');
    // Continue after a reload: the saved fight comes back
    await page.goto(GAME); await page.waitForFunction(() => window.__ps);
    check(await page.isVisible('#cont') && /Mill/.test(await page.textContent('#cont-what')), 'camp: Continue shows the saved fight');
    await page.click('#b-cont');
    check((await fstate(page)).st.turn === 3, 'Continue: the same fight, turn 3');
    await cx.close();
  }

  // ---- 6. a skill, the aim, timer from the first swap ----
  {
    const { cx, page } = await open({ fast: true });
    await page.evaluate(() => window.__ps.startFight('s3'));
    await page.evaluate(() => { const st = window.PSFight.state().st; st.team[3].cd = 0; window.PSFight.redraw(); });
    await page.click('#team [data-hero="3"]');
    check(/A new board/.test(await page.textContent('#ov-panel')), 'hero card: Glint\u2019s skill');
    await page.click('#ov [data-act="use"]');
    const st = (await fstate(page)).st;
    check(st.team[3].cd === st.team[3].max && PS.sets(st.b).length === 0, 'Use: the count starts again, a fresh board');
    await page.click('#foes [data-foe="1"]');
    check((await fstate(page)).st.aim === 1, 'tap a foe to aim');
    // timer: pressing does not start the clock
    const p = await centre(page, 0); await page.mouse.move(p.x, p.y); await page.mouse.down(); await sleep(400);
    check((await page.evaluate(() => window.PSFight.state().drag.t0)) === 0, 'Timer: the clock waits for the first swap');
    await page.mouse.up();
    check((await fstate(page)).st.turn === 0, 'a pick up and drop with no swap is not a turn');
    await cx.close();
  }

  // ---- 7. reduced motion: the show runs in steps and ends ----
  {
    const { cx, page } = await open({ fast: false });
    await page.evaluate(() => window.__ps.startFight('s2'));
    const st = (await fstate(page)).st;
    await page.evaluate((m) => window.PSFight.drag(m), findMove(st));
    check((await fstate(page)).busy === true, 'reduced motion: the turn shows in steps');
    await idle(page);
    check((await fstate(page)).st.turn === 1, 'reduced motion: the show ends, the board is ready');
    await cx.close();
  }
  // motion on: the same turn with motion, no errors
  {
    const { cx, page } = await open({ fast: false, motion: true, W: 320, H: 568 });
    await page.evaluate(() => window.__ps.startFight('s2'));
    const st = (await fstate(page)).st;
    await mouseDrag(page, findMove(st));
    await sleep(700); await shot(page, 'motion-pop-320');
    await idle(page);
    check((await fstate(page)).st.turn === 1, 'motion: the show ends');
    await cx.close();
  }

  // ---- 8. build a place, team pick, recruit and level ----
  {
    const prog = JSON.parse(JSON.stringify(PROG)); prog.sh.E = 45; prog.sh.W = 40; prog.sh.G = 12; prog.first.push('s4');
    const { cx, page } = await open({ prog });
    await page.click('#t-build');
    check(await page.isEnabled('#builds [data-build="trialL"]') && await page.isDisabled('#builds [data-build="maze"]'), 'build: Leaf Trial ready (40 Leaf), Maze has no plot');
    await shot(page, 'build-390');
    await page.click('#builds [data-build="trialL"]');
    let s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.built.includes('trialL') && s.prog.sh.L === 15, 'build: Leaf Trial built for 25 Leaf');
    // team
    await page.goto(GAME); await page.waitForFunction(() => window.__ps);
    await page.click('#t-team');
    check((await page.$$('#roster .rh')).length === 15, 'roster: 15 heroes');
    await page.click('#roster [data-hero="dusk"]');
    check(await page.isDisabled('#ov [data-act="add"]'), 'a full team: Add is off');
    await page.click('#ov [data-act="close"]');
    await page.click('#roster [data-hero="ripple"]'); await page.click('#ov [data-act="out"]');
    await page.click('#roster [data-hero="dusk"]'); await page.click('#ov [data-act="add"]');
    await page.click('#roster [data-hero="dusk"]'); await page.click('#ov [data-act="lead"]');
    s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.team.join() === 'dusk,cinder,sprout,glint', 'team pick: Ripple out, Dusk in and leads');
    check((await page.textContent('#leadl')).includes('Dusk'), 'the leader line');
    await page.click('#roster [data-hero="coalby"]'); await page.click('#ov [data-act="rec"]');
    await page.click('#roster [data-hero="glint"]'); await page.click('#ov [data-act="lv"]');
    s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.heroes.coalby === 1 && s.prog.sh.E === 5 && s.prog.heroes.glint === 2, 'recruit Coalby (40 Ember), Glint Lv 2');
    await shot(page, 'team-390');
    // the Trial takes only Leaf heroes
    await page.click('[data-exit]').catch(() => {});
    await page.goto(GAME); await page.waitForFunction(() => window.__ps);
    await page.click('#t-spec'); await page.click('#places [data-place="trialL"]');
    check((await page.textContent('#ov-panel .tm2')).replace(/\s/g, '') === '\u265bSprout', 'Leaf Trial card: only Sprout');
    await shot(page, 'trial-card-390');
    await page.click('#ov [data-act="play"]');
    const st = (await fstate(page)).st;
    check(st.team.length === 1 && !st.b.c.includes('H'), 'Leaf Trial: one Leaf hero, no Heart orbs');
    await cx.close();
  }

  // ---- 9. Notice Board: a quest solved, the quest of the day ----
  {
    const { cx, page } = await open({ fast: true });
    await page.click('#t-spec'); await page.click('#places [data-place="board"]');
    check((await page.$$('#quests [data-q]')).length === 19, 'Notice Board: 18 quests + quest of the day');
    await shot(page, 'quests-390');
    await page.click('#quests [data-q="a1"]');
    check(await page.isVisible('#goal') && (await page.textContent('#goal')).includes('3 combos'), 'quest: the goal shows');
    await shot(page, 'quest-390');
    const q = PS.quest('a1'), sol = Bot.solveQuest(q, { max: 3000 });
    await page.evaluate((m) => window.PSFight.drag(m), sol);
    await page.waitForSelector('#ov:not([hidden])');
    check(/Quest done/.test(await page.textContent('#ov-panel')), 'quest: done');
    const s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    check(s.prog.quests.includes('a1') && s.prog.sh.L === 44, 'quest: saved, +4 Leaf');
    await cx.close();
  }

  // ---- 10. How to play, Library, menu entry ----
  {
    const { cx, page } = await open();
    await page.click('#b-how');
    check(await page.isVisible('#v-how') && /Drag one orb/.test(await page.textContent('#v-how')), 'How to play');
    await shot(page, 'how-390');
    await page.click('[data-exit]');
    check(await page.isVisible('#v-camp'), 'Back from How to play: camp');
    await page.click('#b-lib');
    check((await page.$$('#lib-body .lrow')).length === 15, 'Library: 15 heroes');
    await page.click('#lib-tabs [data-tab="foes"]');
    check((await page.$$('#lib-body .lrow')).length === 10, 'Library: 10 foes');
    await shot(page, 'lib-foes-390');
    await page.goto(BASE);
    await page.waitForSelector('[data-game="pipswirl"], a[href*="pipswirl"]', { timeout: 10000 }).catch(() => {});
    check(await page.evaluate(() => !!window.Menu && window.Menu.GAMES.some((g) => g.id === 'pipswirl' && g.group === 'adventure')), 'menu: Pip Swirl in Adventure');
    await cx.close();
  }

  // ---- 11. Library levels side by side, team skills on the team screen and in the Library, 3 sizes ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H });
    await page.click('#b-lib');
    check((await page.$$('#lib-body .lvt')).length === 15, `${W}x${H} Library: a level table for each of 15 heroes`);
    const cin = await page.evaluate(() => { const t = document.querySelector('#lib-body [data-lvt="cinder"]'); const row = t.closest('.lrow');
      return { head: [...t.querySelectorAll('thead th')].map((x) => x.textContent), now: [...t.querySelectorAll('thead th.now')].map((x) => x.textContent), cur: t.querySelector('[aria-current]').textContent,
        rows: [...t.querySelectorAll('tbody tr')].map((r) => r.textContent), next: row.querySelector('.nextlv').textContent }; });
    check(cin.head.join('|') === 'Lv 1|Lv 2 now|Lv 3' && cin.now.join() === 'Lv 2 now' && cin.cur === 'Lv 2 now', `${W}x${H} Library: Cinder Lv 2 is marked now`);
    check(cin.rows[0] === 'Skill6 turns5 turns4 turns' && /^\u265b Leader\u00d71\.3 tier 1\u00d71\.3 tier 1\u00d71\.5 tier 2$/.test(cin.rows[1]) && /Cost\u20141020 \+ 1/.test(cin.rows[2]), `${W}x${H} Library: Cinder skill 6/5/4, leader x1.3/x1.3/x1.5 tier 1/1/2, cost 10, 20 + 1 Crest`);
    check(/Next: Lv 3 for 20 \+ 1 \(you have 26 and 2 Crests\)/.test(cin.next), `${W}x${H} Library: Cinder's next level cost: ${cin.next}`);
    const off = await page.evaluate(() => { const t = document.querySelector('#lib-body [data-lvt="coalby"]'); return { now: t.querySelectorAll('.now').length, next: !!t.closest('.lrow').querySelector('.nextlv') }; });
    check(off.now === 0 && !off.next, `${W}x${H} Library: a hero you have not got marks no level`);
    check(/\+3 s/.test(await page.textContent('#lib-body [data-lvt="sprout"]')), `${W}x${H} Library: Sprout's Lv 3 leader +3 s`);
    check(await noSide(page), `${W}x${H} Library heroes: no side scroll`);
    check(await page.evaluate(() => [...document.querySelectorAll('#lib-tabs button')].every((b) => { const r = b.getBoundingClientRect(), p = b.parentNode.getBoundingClientRect(); return r.right <= p.right + 1 && r.right <= innerWidth; })), `${W}x${H} Library: all 5 tabs show`);
    if (W !== 844) await shot(page, 'lib-levels-' + W);
    await page.click('#lib-tabs [data-tab="team"]');
    const ts = await page.evaluate((ids) => [...document.querySelectorAll('#lib-body .tsrow[data-ts]')].filter((r) => ids.includes(r.getAttribute('data-ts'))).map((r) => [r.getAttribute('data-ts'), r.classList.contains('on')]), PS.TEAM_SKILLS.map((s) => s.id));
    check(ts.length === PS.TEAM_SKILLS.length && ts.filter((x) => x[1]).map((x) => x[0]).join() === 'rainbow,steam', `${W}x${H} Library: ${ts.length} team skills, Rainbow and Steam on for this team`);
    check(/Ember \+ Wave/.test(await page.textContent('#lib-body [data-ts="steam"]')) && await noSide(page), `${W}x${H} Library team skills: Steam needs Ember + Wave, no side scroll`);
    if (W !== 844) await shot(page, 'lib-team-' + W);
    // the team screen
    await page.click('[data-exit]'); await page.click('#t-team');
    const tl = await page.evaluate(() => [...document.querySelectorAll('#tsl .tsl')].map((p) => p.textContent));
    check(tl.length === 2 && tl[1] === '\u2726 Team skill: Ember + Wave, Steam: +1 s drag (Calm, Tap: +2 steps)' && /Rainbow/.test(tl[0]), `${W}x${H} team screen: ${tl.join(' / ')}`);
    await page.click('#roster [data-hero="cinder"]');
    check(await page.isVisible('#ov-panel .lvt') && (await page.textContent('#ov-panel .lvt [aria-current]')) === 'Lv 2 now' && /Next: Lv 3/.test(await page.textContent('#ov-panel .nextlv')), `${W}x${H} team hero card: level table, Lv 2 now, next cost`);
    const fit = await page.evaluate(() => { const r = document.getElementById('ov-panel').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; });
    check(fit && await noSide(page), `${W}x${H} team hero card fits`);
    if (W !== 844) await shot(page, 'team-card-levels-' + W);
    await page.click('#ov [data-act="close"]');
    // take Ripple out: Steam goes, the line follows
    await page.click('#roster [data-hero="ripple"]'); await page.click('#ov [data-act="out"]');
    const tl2 = await page.evaluate(() => [...document.querySelectorAll('#tsl .tsl')].map((p) => p.getAttribute('data-ts')));
    check(tl2.join() === 'wildfire', `${W}x${H} team screen: Ripple out, Steam off, Wildfire on (${tl2.join()})`);
    if (W === 390) {
      await page.click('#roster [data-hero="ripple"]'); await page.click('#ov [data-act="add"]');
      await page.click('[data-exit]'); await page.click('#t-hill'); await page.click('#stages [data-place="s2"]');
      check(/Steam/.test(await page.textContent('#ov-panel')), 'stage card: the team skills for this fight');
      await page.click('#ov [data-act="play"]');
      const st = (await fstate(page)).st;
      check(st.ts.join() === 'rainbow,steam' && /Timer 6 s/.test(await page.textContent('#mode-fight')), 'fight: Rainbow and Steam on, Timer 6 s');
    }
    await cx.close();
  }

  // ---- 12. v1.185.0: Steep path card, Danger, Gleam and Burr orbs, Bubble and Prism tags, smart aim, Hurry, the new Library and How to play text; 3 sizes ----
  // "fits": inside the screen and its box, no cut text (scrollWidth <= clientWidth), no two given boxes on top of each other.
  const fitAll = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect(); return { cut: e.scrollWidth > e.clientWidth + 1, out: r.right > innerWidth + 1 || r.left < -1, t: (e.textContent || '').slice(0, 30) };
  }).filter((x) => x.cut || x.out), sel);
  const apart = (page, a, b) => page.evaluate(([a, b]) => { const x = document.querySelector(a).getBoundingClientRect(), y = document.querySelector(b).getBoundingClientRect(); return x.right <= y.left + 0.5 || y.right <= x.left + 0.5 || x.bottom <= y.top + 0.5 || y.bottom <= x.top + 0.5; }, [a, b]);
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, prog: Object.assign({}, PROG, { stars: { s1: 3, s2: 2, s3: 1 } }) });
    await page.click('#t-hill');
    check(/Steep open/.test(await page.textContent('#stages [data-place="s1"]')) && !/Steep/.test(await page.textContent('#stages [data-place="s2"]')), `${W}x${H} hill: Meadow shows Steep open (3 stars), Brook does not`);
    check((await fitAll(page, '#stages .st, #stages .st .end small')).length === 0, `${W}x${H} hill rows: no cut or off-screen text`);
    await page.click('#stages [data-place="s2"]');
    check(await page.isDisabled('#ov-panel [data-act="steep"]') && /3 stars to open/.test(await page.textContent('#ov-panel')), `${W}x${H} Brook card: Steep path locked until 3 stars`);
    await page.click('#ov [data-act="close"]');
    await page.click('#stages [data-place="s1"]');
    await page.click('#ov-panel [data-act="steep"]');
    const card = await page.textContent('#ov-panel');
    check(/Stage 1: Meadow/.test(card) && /Burr Beetle/.test(card) && /1 Crest/.test(card) && (await page.getAttribute('#ov-panel [data-act="steep"]', 'aria-pressed')) === 'true', `${W}x${H} Meadow Steep card: Burr Beetle, 1 Crest, Steep pressed`);
    check((await fitAll(page, '#ov-panel, #ov-panel .seg.path button, #ov-panel p, #ov-panel .foes-l small')).length === 0 && await noSide(page), `${W}x${H} Steep card: fits, no cut text`);
    if (W !== 844) await shot(page, 'steep-card-' + W);
    await page.click('#ov-panel [data-act="easy"]');
    check((await page.getAttribute('#ov-panel [data-act="easy"]', 'aria-pressed')) === 'true' && !/Burr Beetle/.test(await page.textContent('#ov-panel')), `${W}x${H} back to the Easy path`);
    await page.click('#ov-panel [data-act="steep"]');
    await page.click('#ov [data-act="play"]');
    await page.waitForSelector('#v-fight:not([hidden])');
    check((await fstate(page)).st.place === 's1h', `${W}x${H} Steep fight starts (s1h)`);
    // rig: 3 foes (Foam Frog, Prism Crab, Tick Cricket) at dial 1, low HP: Danger; a Gleam and a Burr on the board
    await page.evaluate(() => {
      const F = window.PSFight.state(), st = F.st, PS = window.PipSwirl, base = st.foes[0];
      st.foes = ['frog', 'crab', 'cricket'].map((id) => Object.assign({}, base, { id, k: PS.FOES[id].k, trick: PS.FOES[id].trick, hp: 400, max: 400, d: 1, dial: 2, hit: 60, pops: 0 }));
      st.hp = 100; st.b.g = st.b.c.map(() => 0); st.b.g[2] = 1; st.b.f[9] = 2; F.danger = PS.danger(st); window.PSFight.redraw();
    });
    const dz = await page.evaluate(() => ({ ko: document.getElementById('hpbar').classList.contains('ko'), w: !document.getElementById('hp-w').hidden, labels: [...document.querySelectorAll('#foes .foe-b')].map((b) => b.getAttribute('aria-label')) }));
    check(dz.ko && dz.w && dz.labels.every((l) => /danger/.test(l)), `${W}x${H} Danger: red HP bar, the word Danger, every foe button says danger`);
    check(await apart(page, '#hp-w', '#hp-t') && (await fitAll(page, '#hpbar')).length === 0, `${W}x${H} Danger word and HP numbers do not overlap`);
    check(/bubble: 4 hits left/.test(dz.labels[0]) && /hurt only with 3 kinds/.test(dz.labels[1]) && /1 second shorter/.test(dz.labels[2]) && dz.labels.every((l) => /tap to aim/.test(l)), `${W}x${H} foe buttons: Bubble, Prism, Hurry in words; tap to aim`);
    const hu = await page.evaluate(() => { const st = window.PSFight.state().st, PS = window.PipSwirl, a = PS.limits(st).secs, txt = document.querySelector('#mode-fight [data-mode="timer"]').textContent; st.foes[2].hp = 0; const b = PS.limits(st).secs; st.foes[2].hp = 400; return { a, b, txt }; });
    check(hu.b - hu.a === 1 && (hu.txt === 'Timer ' + hu.a + ' s' || (hu.a === 5 && /^Timer( 5 s)?$/.test(hu.txt))), `${W}x${H} Hurry: drags 1 s shorter while Tick Cricket stands (${hu.txt})`);
    const grid = await page.evaluate(() => [...document.querySelectorAll('#grid [role="gridcell"]')].map((c) => c.textContent));
    check(/Gleam/.test(grid[2]) && /with a burr/.test(grid[9]), `${W}x${H} screen reader board: Gleam and burr cells`);
    const fitF = await page.evaluate(() => { const r = document.getElementById('boardc').getBoundingClientRect(), m = document.getElementById('modebar').getBoundingClientRect(); return Math.max(r.bottom, m.bottom) <= innerHeight + 1; });
    check(fitF && await noSide(page) && (await fitAll(page, '#team .hc, #modebar .seg button, .info')).length === 0, `${W}x${H} fight with the new marks: fits, no cut text`);
    if (W !== 844) await shot(page, 'fight-new-' + W);
    // tap to aim, tap again: smart aim
    await page.click('#foes [data-foe="1"]');
    check(/aimed: tap again/.test(await page.getAttribute('#foes [data-foe="1"]', 'aria-label')) && (await fstate(page)).st.aimSet === 1, `${W}x${H} tap a foe: aimed`);
    await page.click('#foes [data-foe="1"]');
    check((await fstate(page)).st.aimSet === 0 && /tap to aim/.test(await page.getAttribute('#foes [data-foe="1"]', 'aria-label')), `${W}x${H} tap it again: smart aim`);
    // a drag onto the burr stops there: one swap, one turn
    const stB = (await fstate(page)).st, from = [3, 8, 10, 15].find((i) => PS.canPick(stB, i) && PS.adj(stB.b, i, 9, stB.diag));
    const to2 = [3, 4, 10, 14, 15, 16].find((j) => j !== from && PS.adj(stB.b, 9, j, stB.diag));
    await page.evaluate(([a, b, c]) => window.PSFight.drag([a, b, c]), [from, 9, to2]);
    await idle(page);
    const after = await fstate(page);
    check(after.st.turn === 1, `${W}x${H} a drag onto a burr ends there and is one turn`);
    await cx.close();
  }
  // How to play and Library: the new rows, 3 sizes
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H });
    await page.click('#b-how');
    const how = await page.textContent('#v-how');
    check(/Smart aim/.test(how) && /Danger/.test(how) && /Steep path/.test(how) && /Gleam/.test(how), `${W}x${H} How to play: Smart aim, Danger, Steep path, Gleam`);
    check((await fitAll(page, '#v-how table.rules td, #v-how table.rules th, #v-how p')).length === 0 && await noSide(page), `${W}x${H} How to play: no cut text`);
    if (W !== 844) await shot(page, 'how-new-' + W);
    await page.click('[data-exit]'); await page.click('#b-lib');
    await page.click('#lib-tabs [data-tab="orbs"]');
    const orbs = await page.textContent('#lib-body');
    check(/Gleam/.test(orbs) && /Burr/.test(orbs) && (await page.$$('#lib-body canvas[data-art="orb:E:g"], #lib-body canvas[data-art="orb:L:b"]')).length === 2, `${W}x${H} Library orbs: Gleam and Burr with icons`);
    await page.click('#lib-tabs [data-tab="foes"]');
    const foes = await page.textContent('#lib-body');
    check(['Burr Beetle', 'Prism Crab', 'Foam Frog', 'Tick Cricket'].every((n) => foes.includes(n)) && /On: Steep paths: Meadow, Mill/.test(foes) && /and on Steep paths/.test(foes), `${W}x${H} Library foes: the 4 new foes, on Steep paths`);
    check((await fitAll(page, '#lib-body .lrow, #lib-body .lrow p, #lib-body .lrow b')).length === 0 && await noSide(page), `${W}x${H} Library foes: no cut text`);
    if (W !== 844) await shot(page, 'lib-foes-new-' + W);
    await page.click('#lib-tabs [data-tab="places"]');
    check(/Steep paths/.test(await page.textContent('#lib-body')) && (await fitAll(page, '#lib-body p')).length === 0, `${W}x${H} Library places: Steep paths line fits`);
    await cx.close();
  }

  // ---- 13. v1.188.0: Long Climb card, a climb, Leave and the end card, today's climb done; the Helper card and fight; 3 sizes ----
  const CLIMB_PROG = Object.assign({}, PROG, { first: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'], stars: { s1: 3, s2: 2, s3: 1 }, built: ['board', 'climb'], heroes: Object.assign({}, PROG.heroes, { goldie: 1, sable: 1 }), lost: { s2: 2 }, pick: 'W' });
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, prog: CLIMB_PROG });
    await page.evaluate(() => { window.__psToday = '2026-12-25'; });
    await page.click('#t-spec');
    check(/Today\u2019s climb is ready/.test(await page.textContent('#places [data-place="climb"]')) && (await fitAll(page, '#places .st, #places .st .pv')).length === 0, `${W}x${H} Places: Long Climb ready today, no cut text`);
    await page.click('#places [data-place="climb"]');
    const lad = await page.evaluate(() => ({ cells: document.querySelectorAll('#ov-panel .ladder li').length, rest: document.querySelectorAll('#ov-panel .ladder li.rest').length, now: !!document.querySelector('#ov-panel .ladder li.now'), on: !document.querySelector('#ov-panel [data-act="climb"]').disabled }));
    check(lad.cells === 20 && lad.rest === 3 && lad.now && lad.on, `${W}x${H} climb card: 20 waves, 3 rest marks, Start on`);
    check((await fitAll(page, '#ov-panel, #ov-panel .ladder li, #ov-panel .clt .tag, #ov-panel .row2 .btn, #ov-panel p')).length === 0 && await noSide(page), `${W}x${H} climb card: fits, no cut text`);
    check(await apart(page, '#ov-panel .ladder li:nth-child(5)', '#ov-panel .ladder li:nth-child(6)') && await apart(page, '#ov-panel .ladder', '#ov-panel .clt'), `${W}x${H} climb card: ladder cells and tags apart`);
    if (W !== 844) await shot(page, 'climb-card-' + W);
    await page.click('#ov [data-act="climb"]');
    await page.waitForSelector('#v-fight:not([hidden])');
    let cs = (await fstate(page)).st;
    check(cs.place === 'climb' && cs.date === '2026-12-25' && cs.foes.map((f) => f.id).join() === require('../games/pipswirl/ps-climb.js').pick({ date: '2026-12-25' }, 0).join(), `${W}x${H} the climb starts with today's wave 1`);
    // clear 5 waves at once (test hook), then Leave from Pause: +3 of the picked shard
    await page.evaluate(() => { const st = window.PSFight.state().st; st.wave = 5; window.PSFight.redraw(); });
    await page.click('#b-pause');
    check(/Leave \(keep \+3\)/.test(await page.textContent('#ov-panel')), `${W}x${H} Pause in a climb: Leave (keep +3)`);
    await page.click('#ov [data-act="quit"]');
    const end = await page.textContent('#ov-panel');
    check(/The climb is over/.test(end) && /Waves cleared: 5 of 20/.test(end) && /Every 5 waves: \+3/.test(end), `${W}x${H} climb end card: 5 waves, +3`);
    check((await fitAll(page, '#ov-panel, #ov-panel .ladder li, #ov-panel li')).length === 0, `${W}x${H} climb end card fits`);
    if (W !== 844) await shot(page, 'climb-end-' + W);
    const pr = await page.evaluate(() => window.__ps.prog());
    check(pr.sh.W === 31 + 3 && pr.climb.best === 5 && pr.climb.done && pr.climb.day === '2026-12-25', `${W}x${H} climb: +3 Wave, best 5, today done`);
    await page.click('#ov [data-act="camp"]');
    await page.click('#t-spec'); await page.click('#places [data-place="climb"]');
    check(await page.isDisabled('#ov-panel [data-act="climb"]') && /Come back tomorrow/.test(await page.textContent('#ov-panel')), `${W}x${H} climb card: done today, Start off`);
    await page.click('#ov [data-act="close"]');
    // the Helper: 2 losses in a row at Brook
    await page.click('[data-exit]'); await page.click('#t-hill'); await page.click('#stages [data-place="s2"]');
    const hc = await page.textContent('#ov-panel');
    check(/A friend can help/.test(hc) && /Dusk/.test(hc) && /Go with Dusk/.test(hc) && /Play alone/.test(hc), `${W}x${H} Brook card: Dusk offers help`);
    check((await fitAll(page, '#ov-panel, #ps-helper, #ps-helper p, #ov-panel .row2 .btn')).length === 0 && await noSide(page), `${W}x${H} Helper card: fits, no cut text`);
    if (W !== 844) await shot(page, 'helper-card-' + W);
    await page.click('#ov [data-act="helper"]');
    await page.waitForSelector('#v-fight:not([hidden])');
    cs = (await fstate(page)).st;
    check(cs.helper === 'dusk' && cs.leads.some((l) => l.id === 'dusk' && l.helper) && cs.team.every((h) => h.id !== 'dusk'), `${W}x${H} fight with Dusk: one more leader, not on the team`);
    await cx.close();
  }

  // ---- 14. v1.191.0: Duo move button and card in a fight, Kin bond line, Library Teams (kin bonds, Duo moves), How to play; 3 sizes ----
  const DUO_PROG = Object.assign({}, PROG, { heroes: Object.assign({}, PROG.heroes, { coalby: 1, moss: 1, tansy: 1 }), team: ['cinder', 'coalby', 'ripple', 'glint'] });
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, prog: DUO_PROG });
    await page.evaluate(() => window.__ps.startFight('s3'));
    await page.evaluate(() => { const st = window.PSFight.state().st; st.team.forEach((h) => { h.cd = 0; }); window.PSFight.redraw(); });
    const du = await page.evaluate(() => { const b = document.querySelector('#team .duo-b'); return b ? { id: b.getAttribute('data-duo'), label: b.getAttribute('aria-label'), prev: b.previousElementSibling.getAttribute('data-hero') } : null; });
    check(du && du.id === 'forge' && du.prev === '0' && /Forge, Cinder \+ Coalby/.test(du.label), `${W}x${H} fight: the Duo star sits between Cinder and Coalby`);
    check(await apart(page, '#team .duo-b', '#team [data-hero="0"] .t') && await apart(page, '#team .duo-b', '#team [data-hero="1"] .t'), `${W}x${H} Duo star does not cover the hero names`);
    check((await fitAll(page, '#team, #team .hc .t b, #team .duo-b')).length === 0 && await noSide(page), `${W}x${H} team row with the Duo star fits, no cut text`);
    if (W !== 844) await shot(page, 'duo-fight-' + W);
    await page.click('#team .duo-b');
    check(/Duo move: Forge/.test(await page.textContent('#ov-panel')) && (await fitAll(page, '#ov-panel, #ov-panel p, #ov-panel .btn')).length === 0, `${W}x${H} Duo card: Forge, fits`);
    if (W !== 844) await shot(page, 'duo-card-' + W);
    await page.click('#ov [data-act="use"]');
    const st = (await fstate(page)).st;
    check(st.boost && st.boost.k === 'E' && st.team[0].cd === st.team[0].max && st.team[1].cd === st.team[1].max && !st.b.c.includes('H'), `${W}x${H} Duo used: Ember x1.5 this turn, both count again, no Hearts left`);
    check(!(await page.$('#team .duo-b')), `${W}x${H} the Duo star goes once used`);
    await cx.close();
    // the Kin bond on the stage card; Library Teams
    const k = await open({ W, H, prog: Object.assign({}, DUO_PROG, { team: ['sprout', 'moss', 'tansy'] }) });
    await k.page.click('#t-hill'); await k.page.click('#stages [data-place="s2"]');
    const kl = await k.page.evaluate(() => [...document.querySelectorAll('#ov-panel .tsl')].map((p) => p.textContent));
    check(kl.some((t) => /Kin bond: 3 Hardy heroes, Hard Hides: Foe hits \u00d70\.95/.test(t)), `${W}x${H} stage card: Kin bond line (${kl.join(' / ')})`);
    check((await fitAll(k.page, '#ov-panel .tsl')).length === 0, `${W}x${H} kin line fits`);
    await k.page.click('#ov [data-act="close"]'); await k.page.click('[data-exit]'); await k.page.click('#b-lib');
    await k.page.click('#lib-tabs [data-tab="team"]');
    const lt = await k.page.textContent('#lib-body');
    check(/Kin bonds/.test(lt) && /Warm Coats/.test(lt) && /Flock/.test(lt) && /Hard Hides/.test(lt) && /Duo moves/.test(lt) && (await k.page.$$('#lib-body [data-duo-l]')).length === 5, `${W}x${H} Library Teams: 3 kin bonds and 5 Duo moves`);
    check((await fitAll(k.page, '#lib-body .lrow, #lib-body .lrow p, #lib-body .lrow small')).length === 0 && await noSide(k.page), `${W}x${H} Library Teams: no cut text`);
    if (W !== 844) await shot(k.page, 'lib-teams-new-' + W);
    await k.page.click('#lib-tabs [data-tab="heroes"]');
    check(/Hardy/.test(await k.page.textContent('#lib-body')) && /Duo: Forge with Coalby/.test(await k.page.textContent('#lib-body')), `${W}x${H} Library heroes: kin and Duo partner`);
    await k.page.click('[data-exit]'); await k.page.click('#b-how');
    check(/Duo move/.test(await k.page.textContent('#v-how')) && /Kin/.test(await k.page.textContent('#v-how')) && (await fitAll(k.page, '#v-how table.rules td')).length === 0, `${W}x${H} How to play: Duo move and Kin rows fit`);
    await k.cx.close();
  }

  // ---- 15. v1.192.0: Bloom on the hero card, pay, the Bloom fight alone, the end card, Lv 4; Library and How to play; 3 sizes ----
  const BLOOM_PROG = Object.assign({}, PROG, { heroes: Object.assign({}, PROG.heroes, { cinder: 3 }), sh: { E: 40, W: 31, L: 40, G: 4 }, cr: 3 });
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    const { cx, page } = await open({ W, H, prog: BLOOM_PROG });
    await page.click('#t-team'); await page.click('#roster [data-hero="cinder"]');
    const bc = await page.textContent('#ps-bloom');
    check(/Bloom \(Lv 4\): Ember Heart/.test(bc) && await page.isEnabled('#ov-panel [data-act="bloompay"]'), `${W}x${H} hero card: Bloom part, Pay on`);
    check((await fitAll(page, '#ov-panel, #ps-bloom, #ps-bloom p, #ps-bloom .btn, #ov-panel .row2 .btn')).length === 0 && await noSide(page), `${W}x${H} hero card with Bloom fits, no cut text`);
    if (W !== 844) await shot(page, 'bloom-card-' + W);
    await page.click('#ov-panel [data-act="bloompay"]');
    let pr = await page.evaluate(() => window.__ps.prog());
    check(pr.sh.E === 10 && pr.cr === 1 && pr.bloom.cinder === 1 && await page.isVisible('#ov-panel [data-act="bloomfight"]'), `${W}x${H} Bloom paid: -30 Ember, -2 Crests, Bloom fight shows`);
    await page.click('#ov-panel [data-act="bloomfight"]');
    await page.waitForSelector('#v-fight:not([hidden])');
    const bs = (await fstate(page)).st;
    check(bs.place === 'bloom' && bs.team.length === 1 && bs.team[0].id === 'cinder' && bs.foes[0].id === 'beetle', `${W}x${H} Bloom fight: Cinder alone against Burr Beetles`);
    check((await fitAll(page, '#team .hc, #team .hc .t b')).length === 0, `${W}x${H} a one-hero team row fits`);
    await page.evaluate(() => { const F = window.PSFight.state(); F.st.over = 'won'; F.opts.onEnd(F.st, null); });
    await page.waitForSelector('#ov:not([hidden])');
    check(/Cinder blooms!/.test(await page.textContent('#ov-panel')) && (await fitAll(page, '#ov-panel, #ov-panel p, #ov-panel .btn')).length === 0, `${W}x${H} Bloom end card: Cinder blooms, fits`);
    if (W !== 844) await shot(page, 'bloom-end-' + W);
    pr = await page.evaluate(() => window.__ps.prog());
    check(pr.heroes.cinder === 4 && !pr.bloom.cinder, `${W}x${H} Cinder is Lv 4`);
    await page.click('#ov [data-act="team"]'); await page.click('#roster [data-hero="cinder"]');
    check(/Bloomed/.test(await page.textContent('#ps-bloom')), `${W}x${H} hero card: Bloomed`);
    await page.click('#ov [data-act="close"]'); await page.click('[data-exit]'); await page.click('#b-lib');
    const lb = await page.evaluate(() => [...document.querySelectorAll('#lib-body .bloomL')].map((p) => p.textContent));
    check(lb.length === 15 && lb.some((t) => /Ember Heart.*\(Bloomed\)/.test(t)) && (await fitAll(page, '#lib-body .bloomL')).length === 0, `${W}x${H} Library: a Bloom line for each of 15 heroes, Cinder Bloomed`);
    await page.click('[data-exit]'); await page.click('#b-how');
    check(/Bloom/.test(await page.textContent('#v-how')) && (await fitAll(page, '#v-how table.rules td')).length === 0, `${W}x${H} How to play: Bloom row fits`);
    await cx.close();
  }

  // ---- 16. v1.196.0: Swirl Rush, opt-in: the camp switch, the meter, the calm intro, taps and keys, No clock with reduced motion; 3 sizes ----
  for (const [W, H, mo] of [[390, 844, false], [320, 568, false], [844, 390, false], [390, 844, true]]) {
    const tag = `${W}x${H}${mo ? ' motion' : ''}`;
    const { cx, page } = await open({ W, H, motion: mo });
    check((await page.$$('#rush-set [data-rush]')).length === 3 && (await page.getAttribute('#rush-set [data-rush="off"]', 'aria-pressed')) === 'true', `${tag} camp: Swirl Rush Off / On / No clock, Off by default`);
    check((await fitAll(page, '#rush-set button, #l-rush')).length === 0 && await noSide(page), `${tag} camp switch fits`);
    // Off: no Rush button in a fight
    await page.evaluate(() => window.__ps.startFight('s3'));
    check(await page.isHidden('#b-rush') && !('rushOn' in (await fstate(page)).st), `${tag} Rush off: no button, no Rush in the fight`);
    await page.click('#b-pause'); await page.click('#ov [data-act="camp"]');
    await page.click('#rush-set [data-rush="on"]');
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipswirl.v1')).rush)) === 'on', `${tag} Rush On is saved`);
    await page.evaluate(() => window.__ps.startFight('s3'));
    let st = (await fstate(page)).st;
    check(st.rushOn === (mo ? 'on' : 'calm'), `${tag} the fight's Rush: ${st.rushOn} (${mo ? 'On' : 'reduced motion makes it No clock'})`);
    check(await page.isVisible('#b-rush') && await page.isDisabled('#b-rush') && /Rush 0\/6/.test(await page.textContent('#b-rush')), `${tag} the meter: Rush 0/6`);
    check(await apart(page, '#b-rush', '#b-pause') && await apart(page, '#b-rush', '#phase') && (await fitAll(page, '.info, #b-rush')).length === 0 && await noSide(page), `${tag} the Rush button fits the row, apart from Pause and the words`);
    await page.evaluate(() => { const s = window.PSFight.state().st; s.rushM = window.PSRush.MAX; window.PSFight.redraw(); });
    check(await page.isEnabled('#b-rush') && /Rush/.test(await page.textContent('#b-rush')), `${tag} Rush ready`);
    if (W !== 844 && !mo) await shot(page, 'rush-ready-' + W);
    await page.click('#b-rush');
    const intro = await page.textContent('#ov-panel');
    check(/Swirl Rush/.test(intro) && /tap a group of 3 or more/.test(intro) && (mo ? /8 seconds/.test(intro) : /6 taps/.test(intro)) && (await fitAll(page, '#ov-panel, #ov-panel p, #ov-panel .btn')).length === 0, `${tag} the calm intro: rules, ${mo ? '8 s' : '6 taps'}, fits`);
    if (W !== 844 && !mo) await shot(page, 'rush-intro-' + W);
    await page.click('#ov [data-act="rushgo"]');
    check(/Done/.test(await page.textContent('#b-rush')) && (await page.evaluate(() => !window.PSFight.drag([0, 1]))), `${tag} in the Rush: Done shows, no drag`);
    // a tap on a group pops it
    const g = await page.evaluate(() => window.PSRush.groups(window.PSFight.state().st.b)[0]);
    const pt = await centre(page, g[0]); await page.mouse.click(pt.x, pt.y);
    st = (await fstate(page)).st;
    check(st.rushing && st.rushing.pops === 1, `${tag} a tap on a group of ${g.length} pops it`);
    // a key: Space on the cursor's cell
    const g2 = await page.evaluate(() => window.PSRush.groups(window.PSFight.state().st.b)[0]);
    if (g2) { await page.focus('#boardc'); await page.evaluate((i) => { window.PSFight.state().cur = i; }, g2[0]); await page.keyboard.press('Space'); }
    st = (await fstate(page)).st;
    check(!g2 || st.rushing.pops === 2, `${tag} Space pops the group under the cursor`);
    if (W !== 844 && !mo) await shot(page, 'rush-on-' + W);
    await page.click('#b-rush');
    st = (await fstate(page)).st;
    check(!st.rushing && Math.abs(st.rushX - (1 + (g2 ? 2 : 1) * 0.05)) < 1e-9 && /next drag/.test(await page.textContent('#phase')), `${tag} Done: +${(g2 ? 10 : 5)}% on the next drag`);
    await cx.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); server.kill();
  console.log(failures ? `e2e-pipswirl: ${failures} FAIL` : 'e2e-pipswirl: all pass');
  process.exit(failures ? 1 : 0);
})();
