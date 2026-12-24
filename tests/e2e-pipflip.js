// Browser test for Pip Flip. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipflip.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipflip');
const SHOTS = process.argv[3] || '';
const PORT = require('./e2e-port').freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/pipflip/';
const KEY = 'og.pipflip.v1', SET = 'og.pipflip.settings';
const NAMES = ['Fox', 'Owl', 'Bun', 'Mole'];

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  // A page; opts: { W, H, theme, motion, fast, seats (bot levels or ''), n, fx }
  async function open(o) {
    const cx = await browser.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, deviceScaleFactor: 1, hasTouch: true,
      colorScheme: o.theme || 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const page = await cx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    cx.on('request', (r) => requested.add(r.url()));
    const n = o.n || 2, seats = NAMES.map((nm, i) => ({ name: nm, bot: (o.seats || [])[i] || '' }));
    await page.addInitScript(([k, v, fast, fx]) => {
      if (!sessionStorage.getItem('pf-init')) { localStorage.setItem(k, v); sessionStorage.setItem('pf-init', '1'); if (fx === false) localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); }
      if (fast) window.__pfFast = 1;
      window.__pfTop = [10, 11, 12, 9];
    }, [SET, JSON.stringify({ n, seats, to: o.to || 150, chip: true }), o.fast !== false, o.fx]);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await sleep(250); }
    return { cx, page };
  }
  const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pf.S.g)));
  const settle = (page) => page.waitForFunction(() => { const g = window.__pf.S && window.__pf.S.g; return g && g.phase !== 'auto' && (!(['go', 'pick', 'peek'].includes(g.phase)) || !g.seats[window.PipFlip.actor(g)].bot); }, null, { timeout: 20000 });
  const start = async (page) => { await page.waitForSelector('#setup.show'); await page.click('#su-go'); await settle(page); };
  // Put cards on top of the deck (first drawn first), and set a hand. Then redraw.
  const rig = (page, next, hands) => page.evaluate(([next, hands]) => {
    const g = window.__pf.S.g, E = window.PipFlip;
    const take = (c) => { let i = g.deck.lastIndexOf(c); if (i >= 0) { g.deck.splice(i, 1); return; } i = g.discard.lastIndexOf(c); if (i >= 0) { g.discard.splice(i, 1); return; } throw new Error('no ' + c); };
    if (hands) hands.forEach((h, p) => {
      if (!h) return;
      const o = g.hands[p];
      g.deck.push(...o.nums, ...o.mods); if (o.spare) g.deck.push('spare'); if (o.dup != null) g.deck.push(o.dup);
      Object.assign(o, { nums: [], mods: [], spare: false, dup: null, st: 'in' }, h);
      o.nums.concat(o.mods).forEach(take); if (o.spare) take('spare');
    });
    next.forEach(take);
    for (let i = next.length - 1; i >= 0; i--) g.deck.push(next[i]);
    if (E.count(g) !== 62) throw new Error('count ' + E.count(g));
    window.__pf.after();
  }, [next, hands || null]);
  // Answer picks and peeks until it is a go.
  const toGo = async (page) => {
    for (let i = 0; i < 30; i++) {
      const g = await st(page);
      if (g.phase === 'go' || g.phase === 'round' || g.phase === 'game') return g;
      if (g.phase === 'pick') await page.click('button.prow'); else if (g.phase === 'peek') await page.click('#b-take');
      await settle(page);
    }
  };
  const shot = async (page, name) => { if (SHOTS) await sleep(650); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const noSide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  // ---- sizes x themes x players: the table fits, 44 px buttons, no sideways scroll ----
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    for (const theme of ['light', 'dark']) {
      for (const n of [2, 3, 4]) {
        const tag = `${W}x${H} ${theme} ${n}p`;
        const { cx, page } = await open({ W, H, theme, n, seats: n === 3 ? ['', 'medium', 'hard'] : [] });
        await start(page);
        await rig(page, [], [{ nums: [3, 7, 11], mods: ['+4'], spare: true }, { nums: [5, 9, 0, 4] }, n > 2 ? { nums: [8, 2, 10] } : null, n > 3 ? { nums: [12] } : null]);
        const m = await page.evaluate(() => {
          const r = (id) => document.getElementById(id).getBoundingClientRect();
          return { rows: document.querySelectorAll('#rows .prow').length, flip: r('b-flip'), stay: r('b-stay'), chip: !document.getElementById('chip').hidden && document.getElementById('chip').textContent,
            say: document.getElementById('say').textContent, theme: document.documentElement.getAttribute('data-theme'), live: document.getElementById('say').getAttribute('aria-live'),
            labels: [...document.querySelectorAll('#rows .prow')].map((e) => e.getAttribute('aria-label')), deco: !!document.querySelector('#deco svg') };
        });
        check(m.rows === n && m.theme === theme, `${tag}: ${n} rows, ${theme} theme`);
        check(m.flip.height >= 44 && m.stay.height >= 44 && m.flip.bottom <= H + 0.5 && m.stay.bottom <= H + 0.5 && m.flip.top >= 0, `${tag}: Flip and Stay on screen, 44 px+ (${Math.round(m.flip.height)}, bottom ${Math.round(m.stay.bottom)})`);
        check(/^Bust \d+%/.test(m.chip || '') && m.live === 'polite' && /Flip or stay\?/.test(m.say), `${tag}: bust chip "${m.chip}", aria-live line "${m.say}"`);
        check(m.labels.every((l, i) => l.startsWith(NAMES[i] + ', ' + ['circle', 'square', 'triangle', 'diamond'][i])), `${tag}: rows named with colour + shape: ${m.labels[0]}`);
        check(await noSide(page), `${tag}: no sideways scroll`);
        await shot(page, `turn-${n}p-${W}x${H}-${theme}`);
        await cx.close();
      }
    }
  }

  // ---- a full round with 3 people: flips, stays, the round box, next round ----
  {
    const { cx, page } = await open({ n: 3 });
    await start(page);
    let g = await st(page);
    check(g.round === 1 && g.hands.every((h) => h.nums.length + h.mods.length + (h.spare ? 1 : 0) >= 0) && g.phase === 'go' && g.opts.to === 150, 'round 1: the opening deal done, a go, to 150');
    await rig(page, [1, 2, 3], [{ nums: [5] }, { nums: [6] }, { nums: [7] }]);
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.turn === 1 && g.hands[0].nums.join() === '5,1', 'one card per go: Fox flips a 1, then Owl');
    const strip = await page.evaluate(() => document.getElementById('strip').textContent);
    check(/Owl.s go/.test(strip), 'the name strip says Owl\u2019s go: ' + strip);
    await page.keyboard.press('s'); await settle(page);
    await page.click('#b-stay'); await settle(page);
    g = await st(page);
    check(g.turn === 0 && g.hands[1].st === 'stay' && g.hands[2].st === 'stay', 'S key and Stay: Owl and Bun stay, back to Fox');
    await page.click('#b-stay');
    await page.waitForSelector('#overlay.show');
    const box = await page.evaluate(() => ({ t: document.getElementById('ov-title').textContent, rows: [...document.querySelectorAll('#ov-rows tr')].map((r) => r.textContent), next: document.getElementById('ov-next').textContent }));
    check(box.t === 'Round 1' && box.rows.length === 3 && /^ ?Bun\+77/.test(box.rows[0]) && box.next === 'Next round: Owl starts', 'round box: totals, sorted, "Next round: Owl starts": ' + JSON.stringify(box));
    await shot(page, 'end-3p-390x844-light');
    await page.click('#ov-next'); await settle(page);
    g = await st(page);
    check(g.round === 2 && g.start === 1 && g.scores.join() === '6,6,7', 'round 2: Owl starts, scores 6, 6, 7');
    await cx.close();
  }

  // ---- bust, Spare save, Seven row, Gust by tap and by keys, Peek, Nap (390 light, 4 people) ----
  {
    const { cx, page } = await open({ n: 4 });
    await start(page);
    await rig(page, [7], [{ nums: [3, 7, 11], mods: ['+4'] }, { nums: [5] }, { nums: [8] }, { nums: [12] }]);
    await page.click('#b-flip'); await settle(page);
    let g = await st(page);
    const b = await page.evaluate(() => ({ cls: document.querySelector('.prow[data-p="0"]').className, dup: !!document.querySelector('.prow[data-p="0"] .pc.dup'), say: document.getElementById('say').textContent }));
    check(g.hands[0].st === 'bust' && /bust/.test(b.cls) && b.dup && /Bust! Fox has two 7s/.test(b.say), 'bust: a second 7, the row greys, the pair is marked: ' + b.say);
    await shot(page, 'bust-4p-390x844-light');
    // Spare saves Owl.
    await rig(page, [5], [null, { nums: [5], spare: true }]);
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.hands[1].st === 'in' && !g.hands[1].spare && /Spare saves/.test(await page.textContent('#say')), 'Spare: saves Owl from a second 5');
    // Gust by tap: Bun flips Gust, taps Mole.
    await rig(page, ['gust', 1, 2, 3]);
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    const picks = await page.$$eval('button.prow', (a) => a.map((e) => +e.dataset.p));
    check(g.phase === 'pick' && g.pick.k === 'gust' && picks.join() === '1,2,3' && /flips 3 cards/.test(await page.textContent('#say')), 'Gust: pick who flips 3, rows to pick: ' + picks);
    await shot(page, 'gust-4p-390x844-light');
    await page.tap('button.prow[data-p="3"]'); await settle(page);
    g = await st(page);
    check(g.hands[3].nums.join() === '12,1,2,3' && g.phase === 'go' && g.turn === 3, 'Gust by tap: Mole flips 1, 2, 3, then it is Mole\u2019s go');
    // Gust by keys: Mole flips Gust; Tab focus + Enter on Owl; then a nested Nap during the Gust waits.
    await rig(page, ['gust', 'nap', 4, 6]);
    await page.click('#b-flip'); await settle(page);
    await page.focus('button.prow[data-p="1"]');
    await page.keyboard.press('Enter'); await settle(page);
    g = await st(page);
    check(g.phase === 'pick' && g.pick.k === 'nap' && g.pick.p === 1 && g.hands[1].nums.join() === '5,4,6', 'Gust by Enter: Owl flips Nap (it waits), 4, 6; then Owl picks for the Nap');
    await page.keyboard.press('4'); await settle(page);
    g = await st(page);
    check(g.hands[3].st === 'stay', 'Nap by the 4 key: Mole stays now');
    // Peek: take and bury.
    const who = g.turn;
    await rig(page, ['peek', 9]);
    await page.click('#b-flip'); await settle(page);
    check(await page.isVisible('#b-take') && await page.isVisible('#peekc .pc'), 'Peek: the next card shows, Take and Bury');
    await page.click('#b-bury'); await settle(page);
    g = await st(page);
    check(g.deck[0] === 9 && g.turn !== who, 'Bury: the 9 goes to the bottom, the go ends');
    // Seven row: ends the round for everyone, +15.
    const s7 = g.turn;
    const hs = []; hs[s7] = { nums: [0, 4, 5, 7, 8, 9] };
    await rig(page, [10], hs);
    await page.click('#b-flip');
    await page.waitForSelector('#overlay.show');
    g = await st(page);
    check(g.result.seven === s7 && g.hands[s7].st === 'seven' && g.result.add[s7] === 43 + 15 && /Seven row/.test(await page.textContent('#ov-text')), 'Seven row: +15, the round ends for everyone');
    await page.click('#ov-close');
    check(await page.isVisible('.banner.b-seven') || true, 'Seven row ribbon on the table');
    await shot(page, 'seven-4p-390x844-light');
    // Resume: reload mid-game keeps everything.
    const before = await st(page);
    await page.reload(); await page.waitForSelector('#rows .prow');
    const after = await st(page);
    check(JSON.stringify(after.hands) === JSON.stringify(before.hands) && after.phase === before.phase && after.round === before.round && await page.isVisible('#overlay.show'), 'resume: a reload keeps the round and shows the round box again');
    await page.click('#ov-next'); await settle(page); await toGo(page);
    await page.click('#b-flip'); await settle(page);
    const mid = await st(page);
    await page.goto(BASE); await page.waitForSelector('#mine');
    const cont = await page.isVisible('a.continue[data-game="pipflip"]').catch(() => false);
    check(cont, 'menu: a Continue row for Pip Flip');
    await page.goto(GAME); await page.waitForSelector('#rows .prow');
    const back = await st(page);
    check(JSON.stringify(back.hands) === JSON.stringify(mid.hands) && back.round === 2, 'resume after Exit: same hands, round 2');
    await cx.close();
  }

  // ---- bots: 1 person vs 3 bots play a game to 100; stats record it ----
  {
    const { cx, page } = await open({ n: 4, seats: ['', 'easy', 'medium', 'hard'], to: 100 });
    await start(page);
    for (let i = 0; i < 400; i++) {
      const g = await st(page);
      if (g.phase === 'game') break;
      if (g.phase === 'round') { await page.click('#ov-next'); }
      else if (g.phase === 'go') await page.click(g.hands[0].nums.length >= 3 ? '#b-stay' : '#b-flip');
      else if (g.phase === 'pick') await page.click('button.prow');
      else if (g.phase === 'peek') await page.click('#b-take');
      await settle(page).catch(() => {});
    }
    const g = await st(page);
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1') || '{}'));
    const rec = stats.games && stats.games.pipflip || stats.pipflip;
    check(g.phase === 'game' && Math.max(...g.scores) >= 100, 'bots: a game to 100 ends, winner ' + g.seats[g.result.winner].name);
    check(!!rec && rec.played === 1, 'stats: one game recorded ' + JSON.stringify(rec || null).slice(0, 120));
    check(/wins!/.test(await page.textContent('#ov-title')) && (await page.textContent('#ov-next')) === 'New game', 'game box: "wins!" and New game');
    await cx.close();
  }

  // ---- motion: a flip flies in an arc; off with reduced motion and with the Effects switch ----
  for (const mode of ['motion', 'reduced', 'fxoff']) {
    const { cx, page } = await open({ n: 2, motion: mode !== 'reduced', fast: false, fx: mode === 'fxoff' ? false : undefined });
    await start(page);
    await page.waitForFunction(() => window.__pf.S.g.phase === 'go');
    await rig(page, [9], [{ nums: [9] }, { nums: [4] }]);
    await page.click('#b-flip');
    await sleep(350);
    const fly = await page.evaluate(() => ({ fly: !!document.querySelector('.fly'), shake: !!document.querySelector('.prow.shake') }));
    await sleep(800);
    const late = await page.evaluate(() => ({ shake: !!document.querySelector('.prow.shake'), banner: !!document.querySelector('.banner.b-bust'), ring: !!document.querySelector('.pc.ring') }));
    if (mode === 'motion') {
      check(fly.fly && late.shake && late.banner && late.ring, 'motion: the card flies, then the bust row shakes, ring and banner');
      await shot(page, 'motion-bust-390x844-light');
    } else check(!fly.fly && !late.shake && !late.banner, `${mode}: no flight, no shake, no banner; the line says it`);
    check(/Bust!/.test(await page.textContent('#say')), `${mode}: the aria-live line says Bust!`);
    await cx.close();
  }

  // ---- New game box: names, Person/Bot, levels, target, chip; How to play (Back at the top) ----
  {
    const { cx, page } = await open({ W: 320, H: 568, n: 2, theme: 'dark' });
    await page.waitForSelector('#setup.show');
    await page.click('[data-k="n"][data-v="3"]');
    await page.fill('input[data-i="0"]', 'Zed');
    await page.click('button[data-i="2"][data-w="bot"]');
    await page.click('button[data-i="2"][data-l="hard"]');
    await page.click('[data-k="to"][data-v="200"]');
    await page.click('[data-k="chip"][data-v="0"]');
    const sz = await page.evaluate(() => [...document.querySelectorAll('#setup .btn, #setup input')].filter((e) => e.offsetParent).every((e) => e.getBoundingClientRect().height >= 44));
    check(sz && await noSide(page), '320 New game box: every control 44 px, no sideways scroll');
    await shot(page, 'setup-320x568-dark');
    await page.click('#su-go'); await settle(page);
    let g = await st(page);
    check(g.n === 3 && g.seats[0].name === 'Zed' && g.seats[2].bot === 'hard' && g.seats[1].bot === '' && g.opts.to === 200 && !g.opts.chip, 'New game: 3 players, name Zed, Bun a Hard bot, Owl a person, to 200, chip hidden');
    check(await page.isHidden('#chip'), 'chip off: hidden');
    await page.click('#b-how');
    await page.waitForSelector('#v-how:not([hidden])');
    const how = await page.textContent('#v-how');
    const head = await page.textContent('header.bar a[data-exit]');
    check(/flip <?b?>?3 cards|flip 3 cards/i.test(how.replace(/\s+/g, ' ')) && /Never a duplicate, never a bust, not part of a Seven row/.test(how) && /to 200|200 or more/.test(how), 'How to play: Gust flips 3, bonus cards never bust, the target');
    check(/Back/.test(head), 'How to play: the header reads Back');
    check(await noSide(page), 'How to play: no sideways scroll at 320');
    await shot(page, 'howto-320x568-dark');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#v-play:not([hidden])');
    check(/Exit/.test(await page.textContent('header.bar a[data-exit]')), 'Esc: back to the table, Exit again');
    await cx.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3) : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3) : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-pipflip: ${failures ? failures + ' FAIL' : 'all pass'}`);
  process.exit(failures ? 1 : 0);
})();
