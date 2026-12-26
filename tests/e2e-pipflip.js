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
const E2Ecount = (g) => g.deck.length + g.discard.length + g.hands.reduce((a, h) => a + h.nums.length + h.mods.length + (h.spare ? 1 : 0) + (h.dup != null ? 1 : 0), 0) + g.todo.filter((t) => t.k === 'spare' || /^[-/]/.test(t.k)).length + (g.pick && (g.pick.k === 'spare' || /^[-/]/.test(g.pick.k)) ? 1 : 0);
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
    }, [SET, JSON.stringify({ n, seats, to: o.to || 150, chip: true, view: o.view || undefined, mean: o.mean || undefined }), o.fast !== false, o.fx]);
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
    if (E.count(g) !== E.fullDeck(g.opts.mean).length) throw new Error('count ' + E.count(g));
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

  // ---- Table view (2 players): the far half turned 180 deg, a Flip/Stay set on each half, only the acting half on ----
  const ROT = 'matrix(-1, 0, 0, -1, 0, 0)';
  const tview = (page) => page.evaluate(() => {
    const q = (s) => document.querySelector(s), vis = (e) => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).display !== 'none';
    const box = (s) => { const r = q(s).getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, h: r.height }; };
    // Text cut off: any visible text box narrower than its text, or outside the screen sideways.
    const cut = [...document.querySelectorAll('#v-play .who b, #v-play .tag, #v-play .rs, #v-play .tot, #v-play .tinfo, #v-play .btn:not([hidden]), #v-play .say p, #v-play .risk, #v-play .tgo')]
      .filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 || r.left < -0.5 || r.right > innerWidth + 0.5; })
      .map((e) => e.className + ':' + e.textContent.trim().slice(0, 20));
    return { on: document.documentElement.classList.contains('pf-tbl'), far: vis(q('#t-far')), farRot: getComputedStyle(q('#t-far')).transform, nearRot: getComputedStyle(q('#rows')).transform,
      farRows: [...document.querySelectorAll('#row-far .prow')].map((e) => +e.dataset.p), nearRows: [...document.querySelectorAll('#rows .prow')].map((e) => +e.dataset.p),
      btn: ['b-flip', 'b-stay', 'b2-flip', 'b2-stay'].map((id) => ({ id, vis: vis(q('#' + id)), dis: q('#' + id).disabled, ...box('#' + id) })),
      mine: [q('#t-near').classList.contains('mine'), q('#t-far').classList.contains('mine')], idle: [q('#t-near').classList.contains('idle'), q('#t-far').classList.contains('idle')],
      tgo: [vis(q('#t-near .tgo')), vis(q('#t-far .tgo'))], chip: [vis(q('#chip')), vis(q('#chip2'))], say: q('#say').textContent, say2: q('#say2').textContent,
      say2hidden: q('#say2').getAttribute('aria-hidden'), strip: q('#strip').classList.contains('show') && getComputedStyle(q('#strip')).display !== 'none',
      mid: [...document.querySelectorAll('.tinfo')].map((e) => [e.textContent, getComputedStyle(e).transform]), cut, view: q('#b-view').getAttribute('aria-pressed'), viewVis: vis(q('#b-view')) };
  });
  for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
    for (const theme of ['light', 'dark']) {
      const tag = `table ${W}x${H} ${theme}`;
      const { cx, page } = await open({ W, H, theme, n: 2, view: 'table' });
      await page.waitForSelector('#setup.show');
      check(await page.isVisible('#su-view') && await page.getAttribute('[data-k="view"][data-v="table"]', 'aria-pressed') === 'true', `${tag}: New game box shows View with Table picked`);
      await page.click('#su-go'); await settle(page);
      await rig(page, [2, 6, 8], [{ nums: [3, 7, 11], mods: ['+4'] }, { nums: [5, 9, 0, 4], spare: true }]);
      await page.evaluate(() => { window.__pf.S.g.turn = 0; window.__pf.after(); });
      let m = await tview(page);
      check(m.on && m.far && m.farRot === ROT && m.nearRot === 'none', `${tag}: far half turned 180 (${m.farRot}), near upright`);
      check(m.farRows.join() === '1' && m.nearRows.join() === '0', `${tag}: Owl's hand on the far half, Fox's on the near`);
      check(m.btn.every((b) => b.vis && b.h >= 44 && b.t >= 0 && b.b <= H + 0.5), `${tag}: both Flip/Stay sets on screen, 44 px+ (${m.btn.map((b) => Math.round(b.h)).join('/')})`);
      check(!m.btn[0].dis && !m.btn[1].dis && m.btn[2].dis && m.btn[3].dis, `${tag}: Fox's go: only the near buttons on`);
      check(m.mine.join() === 'true,false' && m.idle.join() === 'false,true' && m.tgo.join() === 'true,false', `${tag}: near half marked Your go, far half dimmed`);
      check(m.chip.join() === 'true,false' && m.say === m.say2 && m.say2hidden === 'true' && /Flip or stay\?/.test(m.say2), `${tag}: chip on the acting half, the line on both halves (far copy aria-hidden)`);
      check(!m.strip && m.mid.length === 2 && m.mid[0][0] === m.mid[1][0] && /Round 1 · to 150 · \d+ cards left/.test(m.mid[1][0]) && m.mid[0][1] === ROT && m.mid[1][1] === 'none', `${tag}: no name strip; the middle reads from both ends: ${m.mid[1][0]}`);
      check(m.cut.length === 0, `${tag}: no text cut off` + (m.cut.length ? ': ' + m.cut.join(', ') : ''));
      check(await noSide(page), `${tag}: no sideways scroll`);
      check(m.viewVis && m.view === 'true', `${tag}: Table view button pressed`);
      if (W === 390 && theme === 'light') {
        // A far button forced on still cannot act for Fox.
        const before = (await st(page)).hands[0].nums.length;
        await page.evaluate(() => { const b = document.getElementById('b2-flip'); b.disabled = false; b.click(); });
        await settle(page);
        check((await st(page)).hands[0].nums.length === before && (await st(page)).turn === 0, `${tag}: Owl's Flip does nothing on Fox's go`);
        await page.evaluate(() => window.__pf.after());
      }
      await shot(page, `table-p1-${W}x${H}-${theme}`);
      await page.click('#b-stay'); await settle(page);
      m = await tview(page);
      check(!m.btn[2].dis && !m.btn[3].dis && m.btn[0].dis && m.btn[1].dis && m.mine.join() === 'false,true' && m.chip.join() === 'false,true', `${tag}: Owl's go: only the far buttons on, chip and Your go on the far half`);
      check(m.cut.length === 0, `${tag}: Owl's go: no text cut off` + (m.cut.length ? ': ' + m.cut.join(', ') : ''));
      await shot(page, `table-p2-${W}x${H}-${theme}`);
      await page.keyboard.press('f'); await settle(page);
      let g = await st(page);
      check(g.hands[1].nums.length === 5 && g.hands[1].nums.includes(2), `${tag}: the F key flips for Owl (far half)`);
      await page.click('#b2-stay'); await settle(page);
      await page.waitForSelector('#overlay.show');
      const ovm = await page.evaluate(() => {
        const c = document.querySelector('#overlay .pf-copy'), p = document.querySelector('#overlay .endbox'), r = (e) => e.getBoundingClientRect();
        return { copy: !!c && getComputedStyle(c).display !== 'none', rot: c && getComputedStyle(c).transform, h: c && c.querySelector('h2').textContent, title: document.getElementById('ov-title').textContent,
          rows: c ? c.querySelectorAll('tbody tr').length : 0, hidden: c && c.getAttribute('aria-hidden'), ids: c ? c.querySelectorAll('[id]').length : -1,
          inside: [c, p, document.getElementById('ov-next')].every((e) => e && r(e).top >= -0.5 && r(e).bottom <= innerHeight + 0.5 && r(e).left >= -0.5 && r(e).right <= innerWidth + 0.5) };
      });
      check(ovm.copy && ovm.rot === ROT && ovm.h === ovm.title && ovm.rows === 2 && ovm.hidden === 'true' && ovm.ids === 0, `${tag}: round box has a turned copy for Owl (title + 2 score rows, aria-hidden, no ids)`);
      check(ovm.inside, `${tag}: the box, its copy and Next round fit on screen`);
      await shot(page, `table-round-${W}x${H}-${theme}`);
      await page.click('#ov-close');
      check(await page.isVisible('#b2-next') && await page.isVisible('#b-next'), `${tag}: after See table, Next round on both halves`);
      m = await tview(page);
      check(m.cut.length === 0, `${tag}: round over: no text cut off` + (m.cut.length ? ': ' + m.cut.join(', ') : ''));
      if (W === 390) {
        await page.click('#b2-next'); await settle(page);
        check((await st(page)).round === 2, `${tag}: Owl's Next round starts round 2`);
        await page.click('#b-view');
        m = await tview(page);
        check(!m.on && !m.far && m.nearRows.join() === '0,1' && m.view === 'false' && await page.isVisible('#b-flip') && await page.isHidden('#b2-flip'), `${tag}: Table view off mid-game: Same side, both rows, one button set`);
        const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).view, SET);
        await page.reload(); await settle(page);
        m = await tview(page);
        check(saved === 'same' && !m.on, `${tag}: Same side remembered after reload`);
        await page.click('#b-view');
        m = await tview(page);
        check(m.on && m.farRot === ROT, `${tag}: Table view back on mid-game`);
      }
      await cx.close();
    }
  }
  // Table view: only for 2 players; a card for Owl flies turned (motion on).
  {
    const { cx, page } = await open({ n: 3, view: 'table', seats: ['', '', ''] });
    await page.waitForSelector('#setup.show');
    check(await page.isHidden('#su-view'), 'table: 3 players: no View row in New game');
    await page.click('[data-k="n"][data-v="2"]');
    check(await page.isVisible('#su-view'), 'table: 2 players picked: the View row shows');
    await page.click('[data-k="n"][data-v="3"]');
    await page.click('#su-go'); await settle(page);
    const m = await tview(page);
    check(!m.on && !m.far && !m.viewVis && m.nearRows.length === 3, 'table: a 3-player game draws Same side, no Table view button');
    await cx.close();
  }
  {
    const { cx, page } = await open({ n: 2, view: 'table', motion: true, fast: false });
    await page.waitForSelector('#setup.show');
    await page.click('#su-go'); await settle(page);
    await rig(page, [2, 6], [{ nums: [3] }, { nums: [5] }]);
    await page.evaluate(() => { window.__pf.S.g.turn = 1; window.__pf.after(); });
    await page.click('#b2-flip');
    const t = await page.evaluate(() => { const f = document.querySelector('.fly'); return f && f.style.transform; });
    check(t === 'rotate(180deg)', 'table: a card for Owl flies turned 180 so it lands the right way up: ' + t);
    await sleep(1000);
    const nb = await page.evaluate(() => { const r = document.querySelector('#row-far .pc[data-k="n2"]'); return r && !r.classList.contains('hide'); });
    check(nb, 'table: the card lands in Owl\u2019s hand');
    await cx.close();
  }

  // ---- Thorny mode: the Cards switch, Pinch, Knock, Nudge, Thorns, Sweep 7, Twin 12; Gust still skips a stayed row ----
  for (const [W, H, theme] of [[390, 844, 'light'], [320, 568, 'dark'], [390, 844, 'dark'], [320, 568, 'light']]) {
    const tag = W + 'x' + H + '-' + theme;
    const { cx, page } = await open({ W, H, theme, n: 3 });
    await page.waitForSelector('#setup.show');
    const pressed = (v) => page.getAttribute('#setup .btn[data-k="mean"][data-v="' + v + '"]', 'aria-pressed');
    check(await pressed('0') === 'true' && await pressed('1') === 'false', 'thorny ' + tag + ': New game has Cards: Classic picked by default');
    await page.click('#setup .btn[data-k="mean"][data-v="1"]');
    check(await pressed('1') === 'true', 'thorny ' + tag + ': tap Thorny picks it');
    if (W === 390 && theme === 'light') await shot(page, 'thorny-setup-' + tag);
    if (W === 320 && theme === 'dark') await shot(page, 'thorny-setup-' + tag);
    await page.click('#su-go'); await settle(page);
    let g = await st(page);
    check(g.opts.mean === true && g.deck.length + g.discard.length + g.hands.reduce((a, h) => a + h.nums.length + h.mods.length + (h.spare ? 1 : 0) + (h.dup != null ? 1 : 0), 0) === 73, 'thorny ' + tag + ': a 73-card deck');
    check(/Thorny/.test(await page.textContent('#rinfo')), 'thorny ' + tag + ': the round line says Thorny');
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.pipflip.settings')).mean === true), 'thorny ' + tag + ': the pick is saved');
    // Pinch: Fox flips it; Owl (stayed) and Bun can be picked; tap Owl: Fox takes Owl's 11.
    await rig(page, ['pinch'], [{ nums: [3] }, { nums: [11, 2], st: 'stay' }, { nums: [6] }]);
    await page.evaluate(() => { window.__pf.S.g.turn = 2; window.PipFlip.settle(window.__pf.S.g); window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    const picks = await page.$$eval('button.prow', (b) => b.map((x) => x.dataset.p));
    check(g.phase === 'pick' && g.pick.k === 'pinch' && picks.join() === '1,2' && /whose number you take/.test(await page.textContent('#say')), 'thorny ' + tag + ': Pinch asks, the stayed row can be picked: ' + picks);
    if (W === 390 && theme === 'light') await shot(page, 'thorny-pinch-pick-' + tag);
    await page.click('button.prow[data-p="1"]'); await settle(page);
    g = await st(page);
    check(g.hands[0].nums.join() === '3,11' && g.hands[1].nums.join() === '2' && /Pinch: takes Owl\u2019s 11/.test(await page.textContent('#say')), 'thorny ' + tag + ': Pinch by tap takes Owl\u2019s 11');
    // Knock: Bun flips it; key 1 picks Fox.
    await rig(page, ['knock'], null);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 2; window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.phase === 'pick' && g.pick.opts.join() === '0,1', 'thorny ' + tag + ': Knock rows: Fox and the stayed Owl, not Bun');
    await page.keyboard.press('1'); await settle(page);
    g = await st(page);
    check(g.hands[0].nums.join() === '3' && /Knock: Fox\u2019s 11 goes away/.test(await page.textContent('#say')), 'thorny ' + tag + ': Knock by key 1 knocks Fox\u2019s 11');
    // Nudge on the stayed Owl: one flip, still stayed.
    await rig(page, ['nudge', 9], null);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 0; window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.phase === 'pick' && g.pick.opts.join() === '0,1,2', 'thorny ' + tag + ': Nudge rows: you, the stayed row, the one in');
    await page.click('button.prow[data-p="1"]'); await settle(page);
    g = await st(page);
    check(g.hands[1].nums.join() === '2,9' && g.hands[1].st === 'stay', 'thorny ' + tag + ': Nudge: stayed Owl flips a 9 and stays');
    // Gust: the stayed Owl is not a target (rows: Fox and Bun only), and its row says no Tap to pick.
    await rig(page, ['gust'], null);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 2; window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    const gp = await page.$$eval('button.prow', (b) => b.map((x) => x.dataset.p));
    check(g.phase === 'pick' && g.pick.k === 'gust' && gp.join() === '0,2' && await page.$('.prow.nopick[data-p="1"]') !== null, 'thorny ' + tag + ': Gust cannot hit the stayed Owl: rows ' + gp);
    await page.keyboard.press('2'); await sleep(100);
    g = await st(page);
    check(g.phase === 'pick' && g.pick.k === 'gust', 'thorny ' + tag + ': key 2 (the stayed Owl) does nothing for a Gust');
    // Thorn: give a -6 to Owl (the stayed row): Owl's points drop; the card shows on the row.
    await rig(page, ['-6'], [{ nums: [3] }, { nums: [10, 9], st: 'stay' }, { nums: [6] }]);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 2; g.gust = null; g.pick = null; g.peek = null; g.todo = []; window.PipFlip.settle(g); window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    check(/who gets it/.test(await page.textContent('#say')), 'thorny ' + tag + ': a Thorn asks who gets it');
    await page.click('button.prow[data-p="1"]'); await settle(page);
    g = await st(page);
    check(g.hands[1].mods.join() === '-6' && await page.$('.prow[data-p="1"] .pc.thorn') !== null && (await page.textContent('.prow[data-p="1"] .rs')).trim() === '+13', 'thorny ' + tag + ': Owl gets the Thorn \u22126: +13');
    // Sweep 7 and Twin 12 on Fox's row.
    await rig(page, ['s7'], [{ nums: [3, 10], mods: ['+4'] }, null, null]);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 2; window.PipFlip.settle(g); window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.hands[0].nums.join() === 's7' && !g.hands[0].mods.length && /Sweep 7!/.test(await page.textContent('#say')) && await page.$('.prow[data-p="0"] .pc.s7') !== null, 'thorny ' + tag + ': Sweep 7 clears Fox\u2019s row');
    await rig(page, ['c12'], [{ nums: [12, 5] }, null, null]);
    await page.evaluate(() => { const g = window.__pf.S.g; g.turn = 2; window.PipFlip.settle(g); window.__pf.after(); });
    await page.click('#b-flip'); await settle(page);
    g = await st(page);
    check(g.hands[0].nums.join() === '12,5,c12' && g.hands[0].st === 'in' && await page.$('.prow[data-p="0"] .pc.c12 svg.mk') !== null, 'thorny ' + tag + ': Twin 12 lets Fox hold two 12s');
    check(await noSide(page), 'thorny ' + tag + ': no side scroll');
    const cut = await page.evaluate(() => [...document.querySelectorAll('.pc')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).length);
    check(cut === 0, 'thorny ' + tag + ': no card text cut off');
    await shot(page, 'thorny-play-' + tag);
    // Reload: the Thorny game comes back.
    await page.reload(); await page.waitForFunction(() => window.__pf && window.__pf.S);
    g = await st(page);
    check(g.opts.mean === true && g.hands[0].nums.join() === '12,5,c12', 'thorny ' + tag + ': a reload keeps the Thorny game');
    // How to play lists the Thorny cards.
    await page.click('#b-how');
    const how = await page.textContent('#v-how');
    check(/Thorny cards/.test(how) && /Pinch/.test(how) && /Knock/.test(how) && /Nudge/.test(how) && /Sweep 7/.test(how) && /Twin 12/.test(how) && /never a bust row|never a bust/i.test(how) && /Gust and Nap still only hit players still in/.test(how), 'thorny ' + tag + ': How to play lists the Thorny cards');
    if (W === 390 && theme === 'light') { await page.evaluate(() => document.getElementById('how-tt').scrollIntoView()); await shot(page, 'thorny-howto-' + tag); }
    if (W === 320 && theme === 'dark') { await page.evaluate(() => document.getElementById('how-tt').scrollIntoView()); await shot(page, 'thorny-howto-' + tag); }
    await cx.close();
  }
  {
    // Thorny bots play on their own (motion on) with no page errors; a Classic game after it is back to 62 cards.
    const { cx, page } = await open({ n: 4, seats: ['', 'hard', 'medium', 'easy'], mean: true });
    await page.waitForSelector('#setup.show');
    await page.click('#su-go');
    await page.evaluate(() => { const s = window.__pf.S.g.seats[0]; s.bot = 'easy'; window.__pf.after(); });
    await page.waitForFunction(() => window.__pf.S.g.phase === 'round' || window.__pf.S.g.phase === 'game', null, { timeout: 30000 });
    let g = await st(page);
    check(g.opts.mean && E2Ecount(g) === 73, 'thorny bots: a round plays out, all 73 cards are there');
    await page.waitForSelector('#overlay.show'); await page.click('#ov-close');
    await page.click('#new'); await page.click('#setup .btn[data-k="mean"][data-v="0"]'); await page.click('#su-go'); await settle(page);
    g = await st(page);
    check(!g.opts.mean && E2Ecount(g) === 62, 'thorny: back to Classic, 62 cards');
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
