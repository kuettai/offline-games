// Browser test for Pip Burrow. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipburrow.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { padMode } = require('./e2e-pad-util.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipburrow');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/pipburrow/';
const KEY = 'og.pipburrow.v1';
const CODE = 'B1007';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [[390, 844], [320, 568], [844, 390]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  async function open(o) {
    o = o || {};
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: o.dpr || 1, hasTouch: true,
      reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    // These checks drive the game's own 6 buttons, so the shared pad starts Off here (tests/e2e-pad.js covers the pad).
    await padMode(cx, o.pad || 'off');
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    cx.on('request', (r) => requested.add(r.url()));
    if (o.fx === false) await page.addInitScript(() => { if (!sessionStorage.getItem('pb-fx')) { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); sessionStorage.setItem('pb-fx', '1'); } });
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    await page.waitForSelector('#v-home:not([hidden])');
    return { cx, page };
  }
  const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.PB.s)));
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const noSide = (page) => page.evaluate(() => { window.scrollTo(300, 0); const ok = document.documentElement.scrollWidth <= innerWidth && window.scrollX === 0; window.scrollTo(0, 0); return ok; });
  const play = async (page, code) => { await page.fill('#code-in', code); await page.click('#b-code'); await page.waitForSelector('#v-play:not([hidden])'); };
  const msg = (page) => page.textContent('#msg');
  // Put Pip somewhere (a test shortcut), then redraw.
  const put = (page, f) => page.evaluate((f) => { (new Function('s', 'B', f))(window.PB.s, window.PB.B); window.PB.repaint(); }, f);

  // ---------- walk, turn, words, swipe, keyboard ----------
  {
    const { cx, page } = await open();
    check(await page.isVisible('#b-new') && !(await page.isVisible('#b-cont')), 'home: New maze, no Continue yet');
    check(/Exit/.test(await page.textContent('header.bar a[data-exit]')), 'home: the header has Exit');
    await shot(page, 'home-390');
    await page.fill('#code-in', '!'); await page.click('#b-code');
    check(/2 to 10/.test(await page.textContent('#code-err')), 'a bad code says why');
    await play(page, CODE);
    let s = await st(page);
    check(s.code === CODE && s.fl === 0 && s.at === 0 && s.hp === 10 && s.coins === 0, 'code B1007: floor 1, room 1 (top left), 10 hearts, 0 coins');
    check(/Facing south/.test(await msg(page)) && (await page.getAttribute('#msg', 'aria-live')) === 'polite', 'the aria-live line says what the view shows');
    check(/Back/.test(await page.textContent('header.bar a[data-exit]')), 'play: the header reads Back (to the home)');
    await page.keyboard.press('ArrowRight');
    s = await st(page);
    check(s.face === 3 || s.face === 1, 'ArrowRight turns');
    check(s.face === 3 && /Facing west/.test(await msg(page)), 'right from south faces west: ' + s.face);
    await page.keyboard.press('a'); await page.keyboard.press('d'); await page.keyboard.press('s');
    s = await st(page);
    check(s.face === 1, 'A left, D right, S round: facing east');
    // walk until a move happens
    const B = await page.evaluate(() => 0);
    void B;
    await put(page, "s.face = [0,1,2,3].find((d) => B.passable(B.door(s, s.at, d), false));");
    const before = (await st(page)).at;
    await page.keyboard.press('ArrowUp');
    s = await st(page);
    check(s.at !== before && s.F[0].seen[s.at] === 1, 'ArrowUp goes into the next room, the map inks it in');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('w');
    s = await st(page);
    check(s.at === before, 'round + W walks back');
    // a wall
    await put(page, "s.face = [0,1,2,3].find((d) => !B.passable(B.door(s, s.at, d), true));");
    await page.click('#b-go');
    check((await st(page)).at === before && /A wall\./.test(await msg(page)), 'Go into a wall: no move, "A wall."');
    // buttons
    await page.click('#b-left'); const f1 = (await st(page)).face; await page.click('#b-right');
    check(((await st(page)).face) === (f1 + 1) % 4, 'Left and Right buttons turn');
    // swipe on the view (pointer events)
    await put(page, "s.face = [0,1,2,3].find((d) => B.passable(B.door(s, s.at, d), false));");
    const vb = await page.$('#vb'), r = await vb.boundingBox();
    const at0 = (await st(page)).at;
    await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.7); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.3, { steps: 4 }); await page.mouse.up();
    check((await st(page)).at !== at0, 'swipe up on the view goes');
    const fs0 = (await st(page)).face;
    await page.mouse.move(r.x + r.width * 0.7, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width * 0.3, r.y + r.height / 2, { steps: 4 }); await page.mouse.up();
    check((await st(page)).face === (fs0 + 3) % 4, 'swipe left turns left');
    // saved: reload and Continue
    s = await st(page);
    await page.reload(); await page.waitForSelector('#v-home:not([hidden])');
    check(await page.isVisible('#b-cont') && /B1007/.test(await page.textContent('#b-cont')), 'reload: Continue B1007');
    await page.click('#b-cont'); await page.waitForSelector('#v-play:not([hidden])');
    const s2 = await st(page);
    check(s2.at === s.at && s2.face === s.face && s2.steps === s.steps, 'Continue resumes the same room and facing');
    await cx.close();
  }
  {
    // a save of another version is not offered (set before the game holds a run, so nothing writes over it)
    const { cx, page } = await open();
    await page.evaluate((k) => localStorage.setItem(k, '{"v":9,"code":"B1007"}'), KEY);
    await page.reload(); await page.waitForSelector('#v-home:not([hidden])');
    check(!(await page.isVisible('#b-cont')), 'a save of another version is refused (no Continue)');
    await cx.close();
  }

  // ---------- fight: roll, back off, MUST, death and waking ----------
  {
    const { cx, page } = await open();
    await play(page, CODE);
    // stand next to a non-MUST Toadstool, facing it
    await put(page, `const f = B.fl(s); const c = f.rooms.findIndex((r) => r.foe === 'cap' && !r.must);
      for (let d = 0; d < 4; d++) { const n = B.nb(c, d); if (n >= 0 && B.passable(B.door(s, n, B.opp(d)), false)) { s.at = n; s.face = B.opp(d); s.F[0].seen[n] = 1; break; } } window.__c = c;`);
    await page.keyboard.press('ArrowUp');
    await page.waitForSelector('#card:not([hidden]) #c-roll');
    let s = await st(page);
    check(s.phase === 'fight' && /Toadstool! Roll, or back off/.test(await msg(page)) && /Its strip: 1 lose 1 heart/.test(await msg(page)), 'a Toadstool: the fight card, the strip in words');
    check(await page.isVisible('#c-back') && /Toadstool strip: 1 lose 1 heart, 2 lose 1 heart, 3 miss, 4 hit for 1/.test(await page.textContent('#strip-sr')), 'Back off shown; the strip for screen readers');
    await shot(page, 'fight-390');
    await page.keyboard.press('Space');
    s = await st(page);
    check(s.rolls === 1 && /You rolled a \d/.test(await msg(page)), 'Space rolls');
    // make sure the foe is still standing, then back off
    await put(page, "if (s.phase !== 'fight') { s.phase = 'fight'; s.F[0].hp[window.__c] = 2; s.fight = { c: window.__c, lid: false, clover: false, pend: 0, last: 0 }; } s.F[0].hp[window.__c] = 2;");
    await page.click('#c-back');
    s = await st(page);
    check(s.phase === 'walk' && s.at !== await page.evaluate(() => window.__c) && s.F[0].hp[await page.evaluate(() => window.__c)] === 2, 'Back off: out of the room, the foe keeps 2 of 3 hearts');
    check(/You back off/.test(await msg(page)), 'Back off says so');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp');
    s = await st(page);
    check(s.phase === 'fight' && s.F[0].hp[s.fight.c] === 2, 'back in: the foe still has 2 hearts');
    await page.keyboard.press('b');
    check((await st(page)).phase === 'walk', 'B backs off');
    // MUST: no Back off
    await put(page, `const f = B.fl(s); const c = f.rooms.findIndex((r) => r.foe && r.must);
      for (let d = 0; d < 4; d++) { const n = B.nb(c, d); if (n >= 0 && B.passable(B.door(s, n, B.opp(d)), false)) { s.at = n; s.face = B.opp(d); s.F[0].seen[n] = 1; break; } } window.__m = c;`);
    await page.keyboard.press('ArrowUp');
    await page.waitForSelector('#card:not([hidden]) #c-roll');
    check(!(await page.isVisible('#c-back')) && /MUST/.test(await page.textContent('#card')) && /blocks the door/.test(await msg(page)), 'a MUST foe: no Back off, the MUST tag');
    await page.keyboard.press('b');
    check((await st(page)).phase === 'fight', 'B does nothing at a MUST foe');
    // fall: 1 heart, roll until heart 0
    await put(page, "s.coins = 7;");
    let dead = false;
    for (let i = 0; i < 80 && !dead; i++) {
      await put(page, "if (s.phase === 'fight') { s.hp = 1; s.F[0].hp[s.fight.c] = 9; }");
      if ((await st(page)).phase !== 'fight') break;
      await page.click('#c-roll');
      dead = (await st(page)).phase === 'dead';
    }
    s = await st(page);
    check(dead && s.hp === 10 && s.coins === 2 && s.deaths === 1, 'heart 0: -5 coins, full hearts, a fall counted');
    check(await page.isVisible('#c-wake') && await page.isVisible('#c-pick') && /falls over/.test(await msg(page)), 'the wake card: the room you came from, or pick');
    await shot(page, 'fell-390');
    await page.click('#c-pick');
    await page.waitForSelector('#v-map:not([hidden])');
    check(/wake there/.test(await page.textContent('#map-tip')), 'Pick a room: the map asks where to wake');
    // tap room 1 (top left: the stall)
    const bm = await (await page.$('#bigmap')).boundingBox();
    await page.mouse.click(bm.x + bm.width / 14, bm.y + bm.height / 14);
    await page.waitForSelector('#v-play:not([hidden])');
    s = await st(page);
    check(s.phase === 'walk' && s.at === 0 && s.F[0].hp[await page.evaluate(() => window.__m)] === 9, 'woke at the stall; the foe kept its hearts');
    await cx.close();
  }

  // ---------- map screen: marks, walls, travel, keyboard ----------
  {
    const { cx, page } = await open();
    await play(page, CODE);
    await put(page, "for (let c = 0; c < 49; c++) if (B.fl(s).dist[c] <= 3 && !B.fl(s).rooms[c].foe) s.F[0].seen[c] = 1;");
    await page.click('#b-mark');
    await page.waitForSelector('#v-map:not([hidden])');
    check(/Back/.test(await page.textContent('header.bar a[data-exit]')) && (await page.getAttribute('[data-tool="X"]', 'aria-pressed')) === 'true', 'Mark: the map screen, header Back, the x tool');
    const bm = await (await page.$('#bigmap')).boundingBox(), cs = bm.width / 7;
    await page.mouse.click(bm.x + cs * 2.5, bm.y + cs * 0.5);
    let s = await st(page);
    check(s.F[0].notes[2] === 'X', 'tap a room: marked x');
    await page.click('[data-tool="?"]'); await page.mouse.click(bm.x + cs * 3.5, bm.y + cs * 0.5);
    check((await st(page)).F[0].notes[3] === '?', '? tool marks ?');
    await page.click('[data-tool="wall"]'); await page.mouse.click(bm.x + cs * 4.95, bm.y + cs * 1.5);
    s = await st(page);
    check((s.F[0].walls[11] >> 1 & 1) === 1 && (s.F[0].walls[12] >> 3 & 1) === 1, 'wall tool: tap near a side draws a wall on that edge');
    await page.focus('#bigmap');
    await page.keyboard.press('Shift+ArrowDown');
    s = await st(page);
    check((s.F[0].walls[11] >> 2 & 1) === 1 && (s.F[0].walls[18] >> 0 & 1) === 1, 'keyboard: Shift + arrow marks a wall on the box room (11, south)');
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('x');
    check((await st(page)).F[0].notes[12] === 'X', 'keyboard: arrows move the box, X marks');
    check(/Row 1: column 1, stall/.test(await page.textContent('#map-text')), 'map as text lists the rooms');
    await shot(page, 'map-390');
    // travel
    await page.click('[data-tool="travel"]');
    const target = await page.evaluate(() => { const s = window.PB.s, B = window.PB.B; for (let c = 48; c > 0; c--) if (s.F[0].seen[c] && B.travelPath(s, c)) return c; return -1; });
    await page.mouse.click(bm.x + cs * (target % 7 + 0.5), bm.y + cs * ((target / 7 | 0) + 0.5));
    await page.waitForSelector('#v-play:not([hidden])');
    check((await st(page)).at === target, 'Travel: tap a seen room, Pip walks there (' + target + ')');
    await page.keyboard.press('m');
    await page.waitForSelector('#v-map:not([hidden])');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#v-play:not([hidden])');
    check(/Back/.test(await page.textContent('header.bar a[data-exit]')), 'M opens the map, Esc goes back to the maze, Back (to the home) again');
    // How to play: Back
    await page.click('#b-how'); await page.waitForSelector('#v-how:not([hidden])');
    const how = await page.textContent('#v-how');
    check(/Pile Up/.test(how) && /Reach 21/.test(how) && /Turning room/.test(how) && /Spin room/.test(how) && /Dark room/.test(how) && /MUST/.test(how), 'How to play: Pile Up to 21, spin, dark, turning, MUST');
    await page.click('#how-back'); await page.waitForSelector('#v-play:not([hidden])');
    await cx.close();
  }

  // ---------- strange rooms: spin, dark bump, turning room, scrap, Pile Up, stall, ladder ----------
  {
    const { cx, page } = await open();
    await play(page, CODE);
    const into = (kind, fl) => `s.fl = ${fl}; const f = B.fl(s); const c = f.rooms.findIndex((r) => r.kind === '${kind}');
      for (let d = 0; d < 4; d++) { const n = B.nb(c, d); if (n >= 0 && B.passable(B.door(s, n, B.opp(d)), s.F[s.fl].key) && f.rooms[n].kind !== 'turn' && !B.living(s, n)) { s.at = n; s.face = B.opp(d); s.F[s.fl].seen[n] = 1; break; } } window.__k = c;`;
    await put(page, into('spin', 0)); await page.keyboard.press('ArrowUp');
    check(/^The needle spins\./.test(await msg(page)) && !/Facing/.test(await msg(page)), 'spin room: "The needle spins.", no facing');
    await shot(page, 'spin-390');
    await put(page, into('scrap', 0)); await page.keyboard.press('ArrowUp');
    await page.waitForSelector('#c-s0');
    check(/two map scraps/.test(await msg(page)), 'map scrap: two strips to pick');
    await page.click('#c-s1');
    let s = await st(page);
    check(s.phase === 'walk' && s.F[0].map.filter(Boolean).length === 7, 'a scrap inks in 7 rooms');
    await put(page, into('dice', 0)); await page.keyboard.press('ArrowUp');
    check(/Play Pile Up/.test(await page.textContent('#b-act')) && /Pile Up nook/.test(await msg(page)), 'Pile Up nook: the button on the view');
    await page.click('#b-act');
    await page.waitForSelector('#c-proll');
    for (let i = 0; i < 30 && (await st(page)).phase === 'pile'; i++) await page.click('#c-proll');
    s = await st(page);
    check(s.phase === 'walk' && s.F[0].done[await page.evaluate(() => window.__k)] === 1 && /21|A 1!/.test(await msg(page)), 'Pile Up plays to 21 or a bust, once');
    // stall
    await put(page, "s.fl = 0; s.at = 0; s.coins = 20;");
    check(/stall/.test(await page.textContent('#b-act')), 'the stall button at room 1');
    await page.click('#b-act'); await page.waitForSelector('#c-buy');
    await page.click('#c-buy');
    s = await st(page);
    check(s.shop === 1 && s.coins === 14 && /Club/.test(await page.textContent('#s-wpn')), 'buy the Club: 6 coins, the weapon chip says Club');
    check(/Pot Lid/.test(await page.textContent('#c-buy')), 'next in line: the Pot Lid');
    await shot(page, 'stall-390');
    await page.click('#c-close');
    // the ladder: key, gold door, climb
    await put(page, "const f = B.fl(s); s.F[0].key = true; const g = f.goal; for (let d = 0; d < 4; d++) if (f.door[g][d] === 2) { s.at = B.nb(g, d); s.face = B.opp(d); }");
    check(!(await page.isHidden('#s-key')), 'the Key chip shows');
    await page.keyboard.press('ArrowUp');
    check(/key turns/.test(await msg(page)) && /Climb down/.test(await page.textContent('#b-act')), 'the key opens the gold door; the ladder');
    await page.click('#b-act');
    s = await st(page);
    const m = await page.evaluate(() => { const f = window.PB.B.make('B1007').floors; return [f[0].goal, f[1].start]; });
    check(s.fl === 1 && s.at === m[0] && m[0] === m[1] && /floor 2/.test(await msg(page)), 'climb down: floor 2, the same spot');
    // dark room bump
    await put(page, into('dark', 1));
    await page.keyboard.press('ArrowUp');
    check(/Too dark/.test(await msg(page)), 'dark room: "Too dark."');
    await shot(page, 'dark-390');
    await put(page, "s.face = [0,1,2,3].find((d) => !B.passable(B.door(s, s.at, d), true));");
    await page.keyboard.press('ArrowUp');
    s = await st(page);
    check(/Bump/.test(await msg(page)) && (s.F[1].known[s.at] >> s.face & 1) === 1, 'a step into a wall in the dark: a bump, the map draws it');
    // turning room
    await put(page, into('turn', 1));
    const r0 = (await st(page)).F[1].rot;
    await page.keyboard.press('ArrowUp');
    s = await st(page);
    check(s.F[1].rot === (r0 + 1) % 4 && /floor turns/.test(await msg(page)), 'turning room: it turns a quarter as you walk in');
    await cx.close();
  }

  // ---------- the win path: the bot's moves for B1007, pressed through the screen (reduced motion) ----------
  {
    const { cx, page } = await open();
    await page.addScriptTag({ url: BASE + 'tools/pipburrow-bot.js' });
    const plan = await page.evaluate((c) => { const r = window.BurrowBot.play(c); return { acts: r.acts, score: r.score.total, deaths: r.s.deaths }; }, CODE);
    await play(page, CODE);
    const keyOf = { L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowDown', G: 'ArrowUp' };
    let bad = '';
    for (let i = 0; i < plan.acts.length && !bad; i++) {
      const a = plan.acts[i];
      try {
        if (keyOf[a]) await page.keyboard.press(keyOf[a]);
        else if (a === 'roll') await page.click('#c-roll');
        else if (a === 'reroll') await page.click('#c-reroll');
        else if (a === 'keep') await page.click('#c-take');
        else if (a === 'wake') await page.click('#c-wake');
        else if (a.startsWith('scrap:')) await page.click('#c-s' + a.slice(6));
        else if (a === 'pile' || a === 'climb' || a === 'out') await page.click('#b-act');
        else if (a === 'pileroll') await page.click('#c-proll');
        else if (a === 'buy') { if (!(await page.isVisible('#c-buy'))) await page.click('#b-act'); await page.click('#c-buy'); }
        else if (a.startsWith('travel:')) {
          const c = +a.slice(7);
          await page.keyboard.press('m'); await page.waitForSelector('#v-map:not([hidden])');
          const bm = await (await page.$('#bigmap')).boundingBox(), cs = bm.width / 7;
          await page.mouse.click(bm.x + cs * (c % 7 + 0.5), bm.y + cs * ((c / 7 | 0) + 0.5));
          await page.waitForSelector('#v-play:not([hidden])');
        } else bad = 'unknown action ' + a;
      } catch (e) { bad = i + ' ' + a + ': ' + String(e).slice(0, 120); }
    }
    check(!bad, 'the bot plan plays through the screen: ' + plan.acts.length + ' actions ' + bad);
    await page.waitForSelector('#end.show', { timeout: 5000 }).catch(() => null);
    const s = await st(page);
    const endTxt = await page.textContent('#end').catch(() => '');
    check(s.phase === 'won' && await page.isVisible('#end.show') && new RegExp('Score\\s*' + plan.score).test(endTxt), `B1007 won through the screen, score ${plan.score} as the bot (falls ${plan.deaths})`);
    await shot(page, 'won-390');
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games.pipburrow);
    check(stats && stats.won === 1 && stats.played === 1, 'stats: one maze escaped');
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipburrow.best.v1')));
    check(best && best.B1007 === plan.score, 'best score kept for the code');
    await page.click('#end-new');
    await page.waitForSelector('#v-play:not([hidden])');
    check(/^B\d{4}$/.test((await st(page)).code) && (await st(page)).steps === 0, 'New maze from the end card');
    await cx.close();
  }

  // ---------- 3 sizes: fits, no sideways scroll, 44 px controls; motion vs reduced vs Effects off ----------
  for (const [W, H] of SIZES) {
    const tag = W + 'x' + H;
    const { cx, page } = await open({ W, H, motion: true, dpr: 2 });
    await play(page, CODE);
    await sleep(200);
    const fit = await page.evaluate(() => {
      const r = (id) => document.getElementById(id).getBoundingClientRect();
      const btns = [...document.querySelectorAll('.pad .btn')].map((b) => b.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, vb: r('vb'), lower: r('lower'), ih: innerHeight, iw: innerWidth, btn: btns.every((b) => b.height >= 44 && b.width >= 44) };
    });
    check(fit.sw <= W && await noSide(page), tag + ': no sideways scroll');
    check(fit.lower.bottom <= fit.ih + 1 && fit.vb.right <= fit.iw && fit.vb.height >= 140, tag + ': view, map and pad fit the screen ' + JSON.stringify([Math.round(fit.vb.height), Math.round(fit.lower.bottom), fit.ih]));
    check(fit.btn, tag + ': every pad key at least 44 px');
    await shot(page, 'walk-' + tag);
    // motion: a step moves the view
    await put(page, "s.face = [0,1,2,3].find((d) => B.passable(B.door(s, s.at, d), false));");
    await page.keyboard.press('ArrowUp');
    check(await page.evaluate(() => !!window.PB.va && window.PB.motion()), tag + ': with motion a step glides into the next room');
    await sleep(500);
    // a fight card at this size
    await put(page, `const f = B.fl(s); const c = f.rooms.findIndex((r) => r.foe === 'moth');
      for (let d = 0; d < 4; d++) { const n = B.nb(c, d); if (n >= 0 && B.passable(B.door(s, n, B.opp(d)), false)) { s.at = n; s.face = B.opp(d); s.F[0].seen[n] = 1; break; } }`);
    await page.keyboard.press('ArrowUp'); await sleep(450);
    await page.waitForSelector('#c-roll');
    await page.click('#c-roll'); await sleep(900);
    const card = await page.evaluate(() => { const c = document.getElementById('card').getBoundingClientRect(), s = document.getElementById('strip'); return { b: c.bottom, r: c.right, sw: s ? s.getBoundingClientRect().right : 0, btn: [...document.querySelectorAll('#card .btn')].every((b) => b.getBoundingClientRect().height >= 44) }; });
    check(card.b <= H + 1 && card.r <= W && card.sw <= W && card.btn, tag + ': the fight card fits, 44 px buttons ' + JSON.stringify(card));
    await shot(page, 'fight-' + tag);
    await cx.close();
  }
  {
    const { cx, page } = await open({ motion: false });
    await play(page, CODE);
    await put(page, "s.face = [0,1,2,3].find((d) => B.passable(B.door(s, s.at, d), false));");
    await page.keyboard.press('ArrowUp');
    check(await page.evaluate(() => !window.PB.va && !window.PB.motion()), 'reduced motion: the step lands at once');
    const words = await msg(page);
    check(/Facing|needle|dark/.test(words), 'reduced motion: the same words');
    await cx.close();
  }
  {
    const { cx, page } = await open({ motion: true, fx: false });
    await play(page, CODE);
    await put(page, "s.face = [0,1,2,3].find((d) => B.passable(B.door(s, s.at, d), false));");
    await page.keyboard.press('ArrowUp');
    check(await page.evaluate(() => !window.PB.va && !window.PB.motion()), 'Effects off: the step lands at once');
    check((await page.getAttribute('#v-how [data-fx-toggle]', 'aria-pressed')) === 'false', 'the Effects switch shows off');
    await cx.close();
  }
  // ---------- light only, menu ----------
  {
    const { cx, page } = await open();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
    await page.reload(); await page.waitForSelector('#v-home:not([hidden])');
    const th = await page.evaluate(() => [document.documentElement.getAttribute('data-theme'), getComputedStyle(document.body).backgroundColor]);
    check(th[0] === 'light' && th[1] === 'rgb(235, 235, 232)', 'light only, even with dark chosen: ' + th);
    await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
    await play(page, CODE);
    await page.keyboard.press('ArrowLeft');
    await page.goto(BASE);
    const card = await page.$('a.card[href="games/pipburrow/"]');
    check(!!card && /Walk a pencil maze/.test(await card.textContent()), 'menu: the Pip Burrow card');
    const grp = await page.evaluate(() => { const g = window.Menu.GAMES; const i = g.findIndex((x) => x.id === 'pipburrow'); return g[i].group === 'adventure' && g[i - 1].id === 'dice'; });
    check(grp, 'menu: in Adventure, next to Pip Climb');
    await cx.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3) : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3) : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipburrow: ${failures ? failures + ' FAIL' : 'all pass'}`);
  process.exit(failures ? 1 : 0);
})();
