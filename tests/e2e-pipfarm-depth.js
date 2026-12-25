// Browser test for the Pip Farm depth pass (v1.189.0, offline-apps-design/pipfarm-depth). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8660-8679] node tests/e2e-pipfarm-depth.js [outDir]
// Farm events (a warning on the plot and the bar, a tap or the button stops it, a miss rests the plot, the storm and
// Rebuild, the On/Off switch, one waiting after time away from Collect), guards, the seed bag on Replant (a full bag
// makes Gold seeds), the Seed stall (packet, perk), Today (3 quests, reroll, chest + stamp), the weather chip,
// an old save keeps every seed; real taps in the farm scene (v1.205.0); every panel at 390, 320 and 844 wide (light only): no overlap, no cut text, 44 px taps,
// no side scroll; 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipfarm-depth');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipfarm.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8660-8679').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

// In the page: text boxes in a part that overlap each other, text cut by its box, or anything past the screen's sides.
function layout(sel) {
  const root = document.querySelector(sel);
  if (!root || !root.getClientRects().length) return { missing: true };
  const els = [...root.querySelectorAll('*')].concat([root]).filter((e) => {
    if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || e.closest('.sr-only')) return false;
    if (e.tagName === 'BUTTON') return true;
    return [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  });
  const bad = [];
  const W = document.documentElement.clientWidth;
  const r = (e) => e.getBoundingClientRect();
  for (const e of els) {
    const b = r(e);
    if (b.left < -0.5 || b.right > W + 0.5) bad.push('off-screen: ' + e.textContent.trim().slice(0, 30));
    const cs = getComputedStyle(e);
    if (cs.display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) bad.push('cut: ' + e.textContent.trim().slice(0, 30));
  }
  // Pairs: leaves only (a box and its own child are not an overlap); text lines measured by range rects.
  const leaf = els.filter((e) => !els.some((o) => o !== e && e.contains(o)));
  // Inline text that wraps has one box a line, so compare line boxes, not the whole bounding box.
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  for (let i = 0; i < leaf.length; i++) for (let j = i + 1; j < leaf.length; j++) {
    const A = [...leaf[i].getClientRects()], B = [...leaf[j].getClientRects()];
    if (A.some((a) => B.some((b) => hit(a, b)))) bad.push('overlap: "' + leaf[i].textContent.trim().slice(0, 20) + '" / "' + leaf[j].textContent.trim().slice(0, 20) + '"');
  }
  return { bad, n: els.length, side: document.documentElement.scrollWidth > W + 1 };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const GAME = `http://127.0.0.1:${PORT}${SUB}games/pipfarm/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set();
  const errors = [];
  async function newPage(w, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: w > 800 ? 390 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { context, page };
  }
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const S = (page, fn, arg) => page.evaluate(fn, arg);
  // Write a save (src runs on a fresh farm), reload, and keep the old page from saving over it on its way out.
  async function openWith(page, src, raw) {
    await page.evaluate(([k, src, raw]) => {
      let v = raw;
      if (!v) { const s = PipFarm.fresh(); (new Function('s', 'P', src))(s, PipFarm); v = PipFarm.toSave(s); }
      localStorage.setItem(k, v);
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, x) { if (key !== k) set.call(this, key, x); };
    }, [KEY, src || '', raw || '']);
    await page.reload();
    await page.waitForSelector('#field .plot');
    await page.waitForTimeout(150);
  }
  // A grown farm: 8 dice, auto-roller, money, quests for today set by hand.
  const FARM = 's.lv = { dice: 7, auto: 4, soil: 5, weed: 0, pair: 1, lucky: 1 }; s.faces = [1, 2, 3, 4, 5, 6, 1, 2]; s.pips = 5e7; s.life = 3e8; s.field = 3e6; s.at = Date.now(); ' +
    's.dq.day = PipFarm.ui.today(); s.dq.list = ["taps", "stop", "visit2"]; s.dq.life0 = s.life; s.dq.goal = 1e9; s.dq.seen = Date.now();';
  const fire = (page, kind, plot) => S(page, ([kind, plot]) => {
    const rt = PipFarm.evUi.rt, k = PipFarm.events.KIND[kind];
    rt.cur = { kind, plots: kind === 'storm' ? [] : kind === 'weeds' ? [plot, plot + 1] : [plot], hits: {}, left: k.warn * 1000, warn: k.warn * 1000 };
    PipFarm.ui.drawField(false); PipFarm.evUi.drawBar();
  }, [kind, plot]);

  try {
    const { context, page } = await newPage(390);
    for (let i = 0; i < 20; i++) { const r = await page.goto(GAME).catch(() => null); if (r && r.ok()) break; await new Promise((r2) => setTimeout(r2, 250)); }
    await page.waitForSelector('#field .plot');

    // ---- a new farm: weather, Today, no events, no Guards ----
    check(/^(Sunny|Rain|Windy|Calm) today/.test((await page.textContent('#wx')).trim()), 'the weather chip: ' + (await page.textContent('#wx')).trim());
    check(await page.locator('#dq .q').count() === 3, 'Today: 3 quests');
    check(await page.isHidden('#guards-sec') && await page.isHidden('#ev-bar'), 'a new farm: no Guards, no event');
    check((await page.textContent('#bag')).includes('0 / 60'), 'the seed bag: 0 / 60');
    check(await page.locator('#stall .up').count() === 8, 'the Seed stall: packet, Bigger bag, 6 perks');
    check(await page.locator('#goal-list li').count() === 19, '19 goals');

    // ---- an event: a warning, then a tap on the plot stops it ----
    await openWith(page, FARM);
    check(await page.isVisible('#guards-sec'), 'Guards show at 4+ dice and the auto-roller');
    await S(page, () => { PipFarm.evUi.rt.next = 0; PipFarm.evUi.rt.clock = 0; });
    await page.waitForFunction(() => !!PipFarm.evUi.rt.cur, null, { timeout: 3000 });
    let cur = await S(page, () => PipFarm.evUi.rt.cur);
    check(await page.isVisible('#ev-bar') && await page.locator('#field .ev-tag').count() >= (cur.kind === 'storm' ? 0 : 1), 'a warning: the bar and the plot tag (' + cur.kind + ')');
    await S(page, () => { PipFarm.evUi.rt.cur = null; PipFarm.evUi.drawBar(); });
    await fire(page, 'crows', 2);
    check((await page.textContent('#ev-text')).includes('Tap plot 3'), 'crows: tap plot 3');
    await page.screenshot({ path: path.join(OUT, 'event-light-390.png') });
    let s0 = await saved(page);
    await page.locator('#field .plot').nth(2).dispatchEvent('pointerdown', { button: 0 });
    let s1 = await saved(page);
    check(s1.acorns === s0.acorns + (await S(page, () => PipFarm.ui.s.wx === 'wind' ? 2 : 1)) && s1.rolls === s0.rolls && s1.pips > s0.pips, 'a tap on the plot shoos: pips + an acorn, no roll');
    check(await page.isHidden('#ev-bar') && /Shoo|Quest done/.test(await page.textContent('#msg')), 'the bar goes; the line says Shoo (or the quest it finished)');
    check(s1.dq.done.includes('stop'), 'the quest "Stop a farm event" is done');
    // The button does the same as a tap (keys, screen readers): a mole needs two.
    await fire(page, 'mole', 4);
    check((await page.textContent('#ev-go')).includes('plot 5'), 'the button names the plot');
    await page.click('#ev-go');
    check(await page.isVisible('#ev-bar') && (await page.textContent('#msg')).includes('Again'), 'a mole: once is not enough');
    await page.click('#ev-go');
    check(await page.isHidden('#ev-bar'), 'twice stops it');
    // v1.205.0 the scene: a real tap on the plot (through the fx canvas over it) stops crows; the mole needs two real taps.
    await fire(page, 'crows', 1);
    check(await page.evaluate(() => getComputedStyle(document.getElementById('fxc')).pointerEvents) === 'none', 'scene: the fx canvas lets taps through');
    check(await page.locator('#field .plot.warn').count() === 1, 'scene: the plot has the warning ring');
    await page.waitForTimeout(300);
    check(await page.evaluate(() => PipFarm.fx.running), 'scene: crows on the field wake the frame loop');
    const tapBox = async (i) => { const b = await page.locator('#field .plot').nth(i).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    await tapBox(1);
    check(await page.isHidden('#ev-bar') && await page.locator('#field .plot.warn').count() === 0, 'scene: a real tap on the crows plot stops them');
    await fire(page, 'mole', 3);
    await tapBox(3); await page.waitForTimeout(400); await tapBox(3);
    check(await page.isHidden('#ev-bar'), 'scene: two real taps on the mole plot stop it');
    await fire(page, 'weeds', 5);
    const wp = await S(page, () => PipFarm.evUi.rt.cur.plots);
    for (const i of wp) await tapBox(i);
    check(await page.isHidden('#ev-bar'), 'scene: real taps on both weed plots stop them');
    await page.waitForTimeout(1500);
    check(await page.evaluate(() => !PipFarm.fx.running && PipFarm.fx.alive === 0), 'scene: after the event, the loop sleeps');
    // A miss: the plot rests.
    await fire(page, 'crows', 0);
    s0 = await saved(page);
    await S(page, () => { PipFarm.evUi.rt.cur.left = 10; });
    await page.waitForFunction(() => !PipFarm.evUi.rt.cur, null, { timeout: 3000 });
    s1 = await saved(page);
    check(s1.pips < s0.pips && await page.locator('#field .rest-tag').count() === 1 && (await page.textContent('#msg')).includes('crows got in'), 'a miss: a few minutes of pips, the plot rests');
    await page.screenshot({ path: path.join(OUT, 'rest-light-390.png') });
    // The storm: Cover; then a miss flattens one die and Rebuild buys it back.
    await fire(page, 'storm', 0);
    check((await page.textContent('#ev-go')) === 'Cover', 'storm: Cover');
    const cb = await page.locator('#ev-cover').boundingBox();
    check(await page.isVisible('#ev-cover') && cb.height >= 52 && cb.width >= 200 && /Cover the field \d+ s/.test(await page.textContent('#ev-cover')), 'storm: a big Cover the field button with the countdown on the field');
    await page.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2);
    check((await saved(page)).ev.covers === 1 && await page.isHidden('#ev-cover'), 'covered by the button on the field');
    await fire(page, 'storm', 0);
    await S(page, () => { PipFarm.evUi.rt.cur.left = 10; });
    await page.waitForFunction(() => PipFarm.ui.s.flat === 1, null, { timeout: 3000 });
    check(await page.locator('#field .gap.flat').count() === 1 && await page.locator('button[data-guard="rebuild"]').count() === 1, 'a flat plot and a Rebuild row');
    const dice = (await saved(page)).lv.dice;
    await page.click('button[data-guard="rebuild"]');
    check((await saved(page)).lv.dice === dice + 1 && (await saved(page)).flat === 0, 'Rebuild: the die is back');
    await page.click('button[data-guard="scare"]');
    check((await saved(page)).guard.scare === 1, 'Scarecrow bought');
    check(await page.evaluate(() => { const g = document.getElementById('g-scare'); return !g.hasAttribute('hidden') && g.getBoundingClientRect().height >= 20 && g.querySelector('use').getAttribute('href') === '#pf-scare' && g.style.getPropertyValue('--lv') === '1'; }), 'scene: the scarecrow stands on the headland at Lv 1');
    // The switch: off, no events.
    await page.click('.howto summary');
    await page.click('#ev-on');
    check((await saved(page)).ev.on === false && (await page.textContent('#gd-note')).includes('off'), 'events off');
    await S(page, () => { PipFarm.evUi.rt.next = 0; });
    await page.waitForTimeout(700);
    check(await page.isHidden('#ev-bar'), 'off: no event comes');
    await page.click('#ev-on');
    check((await saved(page)).ev.on === true, 'events on again');

    // ---- time away: one may wait; its warning starts at Collect ----
    let waited = false;
    for (let i = 0; i < 8 && !waited; i++) {
      await openWith(page, FARM + ' s.at = Date.now() - 5 * 3600e3;');
      const t = await page.textContent('#pn-text');
      if (/wait/.test(t)) {
        waited = true;
        check(await page.isHidden('#ev-bar'), 'nothing runs behind Welcome back');
        await page.click('#go');
        check(await page.isVisible('#ev-bar'), 'Collect: the warning starts');
      }
    }
    check(waited, 'after 5 h away an event can wait (50%)');

    // ---- seeds: a full bag gives Gold; the stall ----
    await openWith(page, FARM + ' s.seeds = 60; s.spare = 14; s.field = 1.156e9; s.gold = 3;');
    check((await page.textContent('#rp')).includes('2 Gold'), 'Replant with a full bag: for 2 Gold seeds');
    check((await page.textContent('#rp-text')).includes('8 of 20 kept'), 'the card says what is kept');
    await page.click('#rp'); await page.click('#go');
    let s2 = await saved(page);
    check(s2.seeds === 60 && s2.gold === 5 && s2.spare === 8, 'replanted: seeds stay 60, +2 Gold, 8 kept');
    await page.click('button[data-stall="roots1"]');
    check((await saved(page)).perk.roots1 === 1 && (await saved(page)).gold === 3, 'Deep roots I bought for 2 Gold');
    await page.click('button[data-stall="bag"]');
    check((await saved(page)).bag === 70, 'Bigger bag: 70');
    await openWith(page, FARM + ' s.seeds = 10; s.pips = 1e12;');
    await page.click('button[data-stall="packet"]');
    check((await saved(page)).seeds === 11 && (await page.textContent('button[data-stall="packet"]')) === 'Bought', 'a seed packet: +1 seed, once today');

    // ---- an old save keeps every seed ----
    await openWith(page, '', JSON.stringify({ v: 1, pips: 5, field: 0, life: 9e9, seeds: 185, lv: { dice: 0, auto: 0, soil: 0, weed: 0, pair: 0, lucky: 0 }, goals: [] }));
    s2 = await saved(page);
    check(s2.seeds === 185 && s2.bag === 190 && (await page.textContent('#bonus')).includes('1850'), 'an old save: 185 seeds kept, bag 190, bonus +1850%');

    // ---- Today: reroll, a chest and a stamp ----
    await openWith(page, FARM + ' s.dq.list = ["taps", "buy", "earn"]; s.dq.goal = 1; s.dq.life0 = s.life - 10; s.pips = 1e9;');
    await page.locator('#field').dispatchEvent('pointerdown', { button: 0 });
    check((await saved(page)).dq.done.includes('earn'), 'earn: done once pips come');
    const before = (await saved(page)).dq.list[0];
    await page.click('button[data-rr="0"]');
    let d = (await saved(page)).dq;
    check(d.list[0] !== before && d.rr === 1 && await page.isDisabled('button[data-rr="1"]'), 'reroll: a new quest, none left');
    await S(page, () => { const s = PipFarm.ui.s; s.dq.list = ['taps', 'buy', 'earn']; s.dq.c.taps = 39; PipFarm.ui.drawAll(); });
    await page.waitForTimeout(400);   // a chore right after another waits for the dice (350 ms)
    await page.locator('#field .plot .die').first().dispatchEvent('pointerdown', { button: 0 });   // v1.206.0: a chore on plot 1 is the 40th tap
    await page.click('button[data-buy="soil"]');
    d = (await saved(page)).dq;
    check(d.chest === true && (await saved(page)).stamps === 1 && await page.locator('#stamps i.on').count() === 1, 'all 3: the chest and a stamp');
    await page.locator('.today').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(OUT, 'today-light-390.png') });
    await context.close();

    // ---- every panel at 390, 320 and 844 (v1.205.0: light only, a Dark phone too), every tap target 44 px+ ----
    const PARTS = { yard: '.yard', headland: '#headland', wx: '#wx', bar: '#ev-bar', field: '#field', today: '.today', guards: '#guards-sec', replant: '.replant', stall: '.stall', trade: '.trade' };
    for (const th of ['light', 'dark']) for (const W of [390, 320, 844]) {
      const { context: c, page: p } = await newPage(W, { colorScheme: th });
      await p.goto(GAME); await p.waitForSelector('#field .plot');
      await openWith(p, FARM + ' s.lv.dice = 11; s.lv.pair = 2; s.lv.lucky = 5; s.faces = [6, 6, 6, 6, 3, 3, 2, 1, 5, 6, 4, 4]; s.flat = 0; s.seeds = 60; s.spare = 14; s.gold = 3; s.field = 1.2e9; ' +
        's.acorns = 7; s.guard = { scare: 1, fence: 0, barrel: 2 }; s.stamps = 4; s.dq.list = ["six3", "stop", "taps"]; s.dq.done = ["six3"]; s.dq.c = { taps: 23 };');
      check(await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', W + ' ' + th + ' phone: the page stays light');
      await fire(p, 'weeds', 9);
      await S(p, () => { const rt = PipFarm.evUi.rt; rt.rests = [{ i: 1, until: rt.clock + 6e5, f: 0 }]; PipFarm.events.step(rt, PipFarm.ui.s, 0, PipFarm.ui.today(), Math.random); PipFarm.ui.drawField(false); });
      for (const [name, sel] of Object.entries(PARTS)) {
        const L = await p.evaluate(layout, sel);
        check(!L.missing && !L.bad.length, `${W} ${th} ${name}: no overlap, no cut text` + (L.bad && L.bad.length ? ': ' + L.bad.slice(0, 4).join('; ') : '') + (L.missing ? ': missing' : ''));
        if (L.side) check(false, `${W} ${th}: side scroll`);
      }
      // Tags stay inside their plot.
      const inside = await p.evaluate(() => [...document.querySelectorAll('#field .ev-tag, #field .rest-tag')].every((t) => { const a = t.getBoundingClientRect(), b = t.parentNode.getBoundingClientRect(); return a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5; }));
      check(inside, `${W} ${th}: plot tags inside their plot`);
      const small = await p.evaluate(() => [...document.querySelectorAll('#pf button, #pf summary, #field .plot')].filter((b) => b.offsetParent && !b.closest('[hidden]'))
        .map((b) => { const r = b.getBoundingClientRect(); return [b.id || b.className || b.textContent.trim().slice(0, 12), Math.round(r.width), Math.round(r.height)]; })
        .filter((x) => x[1] < 44 || x[2] < 44));
      check(!small.length, `${W} ${th}: every tap target at least 44 px` + (small.length ? ': ' + JSON.stringify(small.slice(0, 4)) : ''));
      await p.screenshot({ path: path.join(OUT, `event-${th}-${W}.png`) });
      if (W === 390) await p.screenshot({ path: path.join(OUT, `full-${th}-${W}.png`), fullPage: true });
      await p.locator('.today').scrollIntoViewIfNeeded();
      await p.screenshot({ path: path.join(OUT, `today-${th}-${W}.png`) });
      await p.locator('.stall').scrollIntoViewIfNeeded();
      await p.screenshot({ path: path.join(OUT, `stall-${th}-${W}.png`) });
      await c.close();
    }
    // Reduced motion: no warning pulse.
    {
      const { context: c, page: p } = await newPage(390, { reducedMotion: 'reduce' });
      await p.goto(GAME); await p.waitForSelector('#field .plot');
      await openWith(p, FARM);
      await fire(p, 'crows', 0);
      check(await p.evaluate(() => getComputedStyle(document.querySelector('.plot.warn')).animationName) === 'none', 'reduced motion: the warning ring does not pulse');
      await p.waitForTimeout(200);
      check(await p.evaluate(() => !PipFarm.fx.running && PipFarm.fx.alive === 0), 'reduced motion: crows drawn still, the loop does not run');
      const b = await p.locator('#field .plot').nth(0).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      check(await p.isHidden('#ev-bar'), 'reduced motion: a tap still stops the event');
      await p.screenshot({ path: path.join(OUT, 'reduced-390.png') });
      await c.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-pipfarm-depth: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
