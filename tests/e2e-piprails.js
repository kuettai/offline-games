// Browser test for Pip Rails: Malaysia (v1.197.0; v1.199.0: the Library, score highlights, the old-map save; v1.20x: the 5 maps in e2e-piprails-worlds.js). Dev-only, not shipped.
// Host (Flip only), Player, Flip + play, Solo; Normal and Quick Click (preview, confirm, cancel, one tap, the setting
// survives a reload); round end, final score, save and resume; at 390x844, 320x568 and 844x390; 0 outside requests.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-piprails.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Pick = require('./e2e-piprails-pick');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piprails');
const SUB = '/' + path.basename(ROOT) + '/';
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/piprails/';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const window_ex = (g) => g.host.deck.slice(0, g.host.n).filter((id) => id[0] === 'E').length;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const outside = new Set(), errors = [];
  try {
    for (const [W, H] of [[390, 844], [320, 568], [844, 390]]) {
      const tag = W + 'x' + H;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
      cx.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT + '/') && !/^(data|blob):/.test(u)) outside.add(u); });
      const p = await cx.newPage();
      p.on('pageerror', (e) => errors.push(tag + ' ' + e));
      p.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const G = () => p.evaluate(() => window.__rails.get());
      const segs = async () => { const g = await G(); return g.sheet.lines.reduce((a, L) => a + L.length, 0); };
      const shot = (n) => p.screenshot({ path: path.join(OUT, n + '-' + tag + '.png') });
      const fits = async (what) => {
        const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
        check(r.sw <= r.w, `${tag} ${what}: no sideways scroll ${JSON.stringify(r)}`);
      };
      const visibleIn = async (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight + 1; }, sel);
      const ringCount = () => p.$$eval('#map .ring', (a) => a.length);
      async function tapRing(i) {
        const rs = await p.$$('#map .ring');
        const b = await rs[i || 0].boundingBox();
        await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await sleep(60);
        await Pick.fromFirst(p);
      }
      async function setup(role, pen, goals) {
        await p.click('#b-new');
        if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
        await p.waitForSelector('#v-setup:not([hidden])');
        await Pick.role(p, role); await Pick.world(p, 'my');
        if (pen) await p.click(`[data-pen="${pen}"]`);
        if (goals === 'off') await p.click('[data-goals="off"]');
        else if (goals) for (const g of goals) await p.click(`[data-goal="${g}"]`);
      }

      await p.goto(GAME);
      await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); });
      // v1.229.0: these suites test the worlds themselves, so every map is owned here; the locks have their own test (e2e-link5.js).
      await p.evaluate(() => { const own = {}; ['myb', 'wilds', 'wildsb', 'shores', 'shoresb', 'realms', 'realmsb', 'vale', 'valeb'].forEach((m) => { own['piprails.map.' + m] = '2026-12-28'; });
        localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, own })); });
      await p.reload();
      await p.waitForSelector('#v-home:not([hidden])');
      check(await p.evaluate(() => document.documentElement.dataset.theme) === 'light', `${tag} light only`);
      await shot('home'); await fits('home');

      // ---- Library: every icon and card, with what it does; the same key in How to play ----
      const keyCheck = async (sel, what) => {
        const k = await p.evaluate((s) => {
          const root = document.querySelector(s), names = [...root.querySelectorAll('.key li b')].map((b) => b.textContent);
          return { names, icons: root.querySelectorAll('.key .ic-k').length, cards: root.querySelectorAll('.key .k-card').length, text: root.textContent, tour: !!root.querySelector('.k-tour'), fly: !!root.querySelector('.k-fly .fly-ic') };
        }, sel);
        const want = ['Durian', 'Ketupat', 'Wau', 'Bunga Raya', 'Landmark', 'The 8 landmarks', 'KL Sentral', 'Start stops', 'Dotted guide', 'Gap', 'Flyover', 'Districts', 'Local', 'Express', 'A shape card', 'Jalan-Jalan', 'Simpang'];
        check(want.every((w) => k.names.includes(w)), `${tag} ${what}: every icon named ${k.names.join('|')}`);
        check(k.icons >= 4 + 1 + 8 + 1 + 4 + 4 && k.cards === 5, `${tag} ${what}: icons ${k.icons}, cards ${k.cards}`);
        check(/landmark tour: one stretch to a landmark, then one more stretch from that landmark/.test(k.text) && k.tour, `${tag} ${what}: the Jalan-Jalan landmark tour, with its example`);
        check(k.text.includes('Flyover two lines may cross here. 2 points for one, 6 for both ways.') && k.fly, `${tag} ${what}: flyover entry with its picture`);
        check(['Kellie', 'Crystal Mosque', 'Penang Hill', 'Batu Caves', 'Twin Towers', 'Taman Negara', 'A Famosa', 'Gunung Ledang'].every((n) => k.text.includes(n)), `${tag} ${what}: the 8 landmark names`);
      };
      await p.click('#b-lib'); await p.waitForSelector('#v-lib:not([hidden])');
      await keyCheck('#v-lib', 'library');
      await p.screenshot({ path: path.join(OUT, 'library-' + tag + '.png'), fullPage: true }); await fits('library');
      await p.click('#lib-back'); await p.waitForSelector('#v-home:not([hidden])');
      await p.click('#b-how'); await p.waitForSelector('#v-how:not([hidden])');
      await keyCheck('#v-how', 'how to play');
      check((await p.textContent('#v-how')).includes('runs straight through any gap'), `${tag} how to play: gaps explained`);
      await p.click('#how-back'); await p.waitForSelector('#v-home:not([hidden])');

      // ---- Player setup: role, pencil, the 2 goals the host shows ----
      await setup('player', 'orange');
      check(await p.isDisabled('#b-start'), `${tag} setup: Start waits for the 2 goals`);
      await p.click('[data-goal="tour"]'); await p.click('[data-goal="fly"]');
      check(!(await p.isDisabled('#b-start')), `${tag} setup: Start on with role, pencil and 2 goals`);
      check(await p.getAttribute('#v-setup [data-click="normal"]', 'aria-pressed') === 'true', `${tag} setup: Normal Click is the default`);
      check((await p.textContent('#pen-note')).includes('Same pencil as a friend'), `${tag} setup: same pencil note`);
      await shot('setup'); await fits('setup');
      await p.click('#b-start');
      await p.waitForSelector('#v-play:not([hidden])');
      check(await p.$$eval('#p-deck .tile', (a) => a.length) === 11, `${tag} player: 11 card tiles`);
      check(await p.isHidden('#p-strip'), `${tag} player: no Flip strip`);
      let g = await G();
      check(g.role === 'player' && g.sheet.order.join() === 'orange,purple,blue,green' && g.goals.join() === 'tour,fly', `${tag} player: order and goals ${g.sheet.order} ${g.goals}`);

      // ---- Normal Click: preview, cancel (off the map, Esc), confirm (button, second tap, Enter) ----
      await p.click('[data-card="Ew"]');
      check(await ringCount() > 0, `${tag} normal: rings after a card tap`);
      await tapRing(0);
      check(await p.$('#map .preview') !== null && await p.isVisible('#p-ok') && await segs() === 0, `${tag} normal: a tap shows a preview and Confirm, nothing placed`);
      const say = await p.textContent('#say').catch(() => '');
      await sleep(80);
      const said = await p.textContent('#say');
      check(/^Preview: .+, tap again to place$/.test(said || say), `${tag} normal: screen reader says "${said}"`);
      check((await p.textContent('#p-hint')).startsWith('Preview:'), `${tag} normal: hint shows the preview`);
      await shot('preview');
      check(await visibleIn('#p-ok'), `${tag} normal: Confirm on screen`);
      await p.click('#p-status');
      check(await p.$('#map .preview') === null && await p.isHidden('#p-ok') && await segs() === 0, `${tag} normal: a tap elsewhere cancels, map unchanged`);
      await tapRing(0); await p.click('#p-ok');
      check(await segs() === 1 && await p.$('#map .preview') === null, `${tag} normal: Confirm places the stretch`);
      await p.click('[data-card="Ld"]');
      if (await ringCount()) {
        await tapRing(0); await tapRing(0);
        check(await segs() === 2, `${tag} normal: a second tap on the same stop places it`);
      } else { await p.click('#p-skip'); check(true, `${tag} normal: no Durian stop, skipped`); }
      const before = await segs();
      await p.click('[data-card="Lj"]');   // Jalan-Jalan: many stops
      await p.focus('#mapbox');
      await p.keyboard.press('ArrowRight');
      check(await p.$('#map .preview') !== null, `${tag} keys: an arrow previews a stop`);
      await p.keyboard.press('Escape');
      check(await p.$('#map .preview') === null && await segs() === before && await p.isVisible('#v-play'), `${tag} keys: Esc cancels and stays in the game`);
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
      check(await segs() === before + 1, `${tag} keys: Enter places`);
      g = await G();
      if (g.sheet.step === 1) { await p.click('#p-skip'); }
      // Undo
      const u0 = await segs();
      await p.click('#p-undo');
      check(await segs() === u0 - 1 || (await G()).sheet.card !== null, `${tag} undo: takes back the last step`);
      g = await G(); if (g.sheet.card) await p.click('#p-skip');
      if ((await G()).sheet.card) await p.click('#p-skip');

      // ---- Quick Click from the in-game menu; it survives a reload ----
      await p.click('#b-menu'); await p.waitForSelector('#menu.show');
      await p.click('#menu [data-click="quick"]');
      check(await p.getAttribute('#menu [data-click="quick"]', 'aria-pressed') === 'true', `${tag} menu: Quick on`);
      await shot('menu');
      await p.click('#m-close');
      await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
      check(await p.isVisible('#b-cont'), `${tag} resume: Continue after a reload`);
      const savedSegs = (await p.evaluate(() => JSON.parse(localStorage.getItem('og.piprails.v1')))).sheet.lines[0].length;
      await p.click('#b-cont'); await p.waitForSelector('#v-play:not([hidden])');
      check((await p.evaluate(() => window.__rails.set().click)) === 'quick' && (await G()).sheet.lines[0].length === savedSegs, `${tag} resume: same map, Quick kept after a reload`);
      const q0 = await segs();
      await p.click('[data-card="Lw"]');
      if (await ringCount()) { await tapRing(0); check(await segs() === q0 + 1 && await p.isHidden('#p-ok'), `${tag} quick: one tap places`); }
      else { await p.click('#p-skip'); check(true, `${tag} quick: no Wau stop, skipped`); }
      g = await G(); if (g.sheet.card) await p.click('#p-skip');

      // ---- round end: the 5th Express card ----
      for (const id of ['Ed', 'Ek', 'Eb', 'Ej']) {
        await p.click(`[data-card="${id}"]`);
        if ((await G()).sheet.card) await p.click('#p-skip');
        if ((await G()).sheet.card) await p.click('#p-skip');
      }
      await p.waitForSelector('#sheet.show');
      check((await p.textContent('#sheet-h')) === 'Round 1 over' && (await p.textContent('#sheet-next')).includes('Purple'), `${tag} round end: sheet after the 5th Express, next pencil Purple`);
      await shot('round');
      // every round-end row can be tapped: it lights its part on the small map; a second tap clears it
      const hlCount = (svg) => p.evaluate((s) => ({ d: document.querySelectorAll(s + ' .hl-d').length, top: document.querySelectorAll(s + ' .hl-top').length, s: document.querySelectorAll(s + ' .hl-s').length, n: document.querySelectorAll(s + ' .hl-n').length, dim: document.querySelectorAll(s + ' .line[opacity=".18"] .seg').length }), svg);
      const rrows = await p.$$('#sheet-table button[data-hl]');
      check(rrows.length === 4, `${tag} round end: 4 tappable rows`);
      for (const b of rrows) {
        const key = await b.getAttribute('data-hl');
        await b.click();
        const want = await p.evaluate((k) => { const q = k.split('.'); return window.Rails.highlight(window.RailsUI.G.sheet, { k: 'line', i: +q[1], part: q[2] }); }, key);
        const h = await hlCount('#sheet-map');
        check(await b.getAttribute('aria-pressed') === 'true' && (await p.textContent('#sheet-cap')) === want.say, `${tag} round end: ${key} says "${want.say}"`);
        check(h.top === (want.top ? 1 : 0) && h.s === want.stops.length && (want.districts.length ? h.d > 0 : h.d === 0), `${tag} round end: ${key} lights ${JSON.stringify(h)}`);
      }
      await rrows[3].click();
      check(await rrows[3].getAttribute('aria-pressed') === 'false' && (await hlCount('#sheet-map')).d === 0, `${tag} round end: a second tap clears`);
      await rrows[0].click(); await shot('round-hl'); await rrows[0].click();
      await p.$eval('#sheet-go', (e) => e.scrollIntoView());
      check(await p.isVisible('#sheet-go'), `${tag} round end: Next round reachable`);
      await p.click('#sheet-go');
      g = await G();
      check(g.sheet.round === 1 && g.sheet.spent.length === 0 && (await p.textContent('#p-status')).includes('Purple'), `${tag} next round: round 2, purple line, fresh tiles`);
      // lines from earlier rounds draw at 80%; the current line is full; a highlight shows its line full again
      const fade = await p.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, S = U.G.sheet;
        const grp = (sel, i) => document.querySelector(sel + ' .line[data-line="' + i + '"]');
        const past = grp('#map', 0), out = { n0: S.lines[0].length, past: past && past.getAttribute('opacity'), pastCls: !!(past && past.classList.contains('past')) };
        R.pick(S, 'Lj'); const m = R.moves(S); if (m.length) R.draw(S, m[0].link); if (S.card) R.skip(S); U.renderPlay();
        const cur = grp('#map', 1); out.cur = cur ? cur.getAttribute('opacity') : 'none'; out.width = cur ? cur.querySelector('.seg').getAttribute('stroke-width') : '';
        U.drawMap(document.getElementById('sheet-map'), S, { hl: R.highlight(S, { k: 'line', i: 0, part: 'line' }) });
        out.hl0 = grp('#sheet-map', 0) && grp('#sheet-map', 0).getAttribute('opacity'); out.hl1 = grp('#sheet-map', 1) && grp('#sheet-map', 1).getAttribute('opacity');
        R.undo(S); R.undo(S); while (S.spent.length) R.undo(S); U.renderPlay();
        return out;
      });
      check(fade.n0 === 0 || (fade.past === '.8' && fade.pastCls), `${tag} past line: round 1 line at 80% ${JSON.stringify(fade)}`);
      check(fade.cur === null && fade.width === '0.17', `${tag} current line: full, same width`);
      check(fade.n0 === 0 || (fade.hl0 === null && (fade.hl1 === '.18' || fade.hl1 === null)), `${tag} highlight: the lit past line is full, not faded`);
      if (fade.n0) await shot('pastline');
      // play out to the end (rules API), then the final score
      await p.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, S = U.G.sheet;
        while (S.phase !== 'over') {
          ['Ld', 'Lk', 'Lw', 'Lb', 'Lj', 'Ls', 'Ed', 'Ek', 'Ew', 'Eb', 'Ej'].forEach((id) => {
            if (S.phase !== 'play' || !R.canPick(S, id)) return;
            R.pick(S, id);
            while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); }
          });
          if (S.phase === 'roundEnd') R.nextRound(S);
        }
        U.save(); U.renderPlay();
      });
      await p.waitForSelector('#v-end:not([hidden])');
      const tot = await p.textContent('#end-total');
      g = await G();
      const F = await p.evaluate(() => window.Rails.finalScore(window.RailsUI.G.sheet, false).total);
      check(+tot === F && /Final score: \d+/.test(await p.textContent('#end-h')), `${tag} final score shown: ${tot}`);
      check((await p.$$eval('#end-table tr', (a) => a.length)) >= 8, `${tag} final: 4 lines, flyovers, junctions, 2 goals, total`);
      await shot('final'); await fits('final');
      // every final row can be tapped: line, flyovers, junctions, each goal
      const frows = await p.$$('#end-table button[data-hl]');
      const fkeys = await Promise.all(frows.map((b) => b.getAttribute('data-hl')));
      check(['line.0', 'line.1', 'line.2', 'line.3', 'fly', 'junc', 'goal.tour', 'goal.fly'].every((k) => fkeys.includes(k)), `${tag} final: tappable rows ${fkeys.join(',')}`);
      for (let i = 0; i < frows.length; i++) {
        const key = fkeys[i];
        await frows[i].click();
        const want = await p.evaluate((k) => {
          const q = k.split('.'), row = q[0] === 'line' ? { k: 'line', i: +q[1] } : q[0] === 'goal' ? { k: 'goal', id: q[1] } : { k: q[0] };
          const S = window.RailsUI.G.sheet, H = window.Rails.highlight(S, row);
          H.dimmed = S.lines.reduce((a, L, j) => a + (H.lines.includes(j) ? 0 : L.length), 0);
          return H;
        }, key);
        const h = await hlCount('#end-map');
        check(await frows[i].getAttribute('aria-pressed') === 'true' && (await p.textContent('#end-cap')) === want.say, `${tag} final: ${key} says "${want.say}"`);
        const nBadges = want.stops.filter((x) => x.n).length + want.flys.length;
        check(h.s === want.stops.length + want.flys.length && h.n === nBadges && h.dim === want.dimmed && h.top === (want.top ? 1 : 0) && (want.districts.length > 0) === (h.d > 0), `${tag} final: ${key} lights ${JSON.stringify(h)}`);
        check(await p.getAttribute(`#end-table button[data-hl="${key}"]`, 'aria-label') !== null, `${tag} final: ${key} has a label`);
        if (i === 0 || key === 'junc' || key === 'fly') await p.screenshot({ path: path.join(OUT, 'final-hl-' + key + '-' + tag + '.png'), fullPage: true });
      }
      await frows[frows.length - 1].click();
      check((await hlCount('#end-map')).s + (await hlCount('#end-map')).d === 0 && (await p.textContent('#end-cap')).startsWith('Tap a row'), `${tag} final: a second tap clears`);
      await frows[0].focus(); await p.keyboard.press('Enter');
      check(await frows[0].getAttribute('aria-pressed') === 'true', `${tag} final: Enter on a row highlights it`);
      await p.keyboard.press('Enter');
      check(await frows[0].getAttribute('aria-pressed') === 'false', `${tag} final: Enter again clears`);
      await fits('final highlight');

      // ---- Host: flip only ----
      await p.click('#end-new');
      await p.waitForSelector('#v-setup:not([hidden])');
      await Pick.role(p, 'host'); await Pick.world(p, 'my');
      check(await p.isHidden('#pen-panel') && !(await p.isDisabled('#b-start')), `${tag} host: no pencil to pick`);
      await p.click('#b-start'); await p.waitForSelector('#v-host:not([hidden])');
      await p.click('#h-flip');
      check(await p.$('#h-card .cardart.big') !== null && (await p.$$eval('#h-deck .tile.now', (a) => a.length)) >= 1, `${tag} host: big card and the tile marked`);
      check((await p.$$eval('#h-goals .goal', (a) => a.length)) === 2, `${tag} host: 2 goals shown`);
      await shot('host'); await fits('host');
      check(await visibleIn('#h-flip'), `${tag} host: Flip on screen`);
      const n1 = (await G()).host.n;
      await p.click('#h-back');
      check((await G()).host.n < n1, `${tag} host: Back one`);
      for (let i = 0; i < 12 && !(await p.isVisible('#h-round')); i++) await p.click('#h-flip');
      check(await p.isVisible('#h-round') && (await p.textContent('#h-round')).includes('Pass pencils') && (await p.textContent('#h-flip')) === 'Start round 2', `${tag} host: round over, pass pencils, Start round 2`);
      await shot('hostround');
      await p.click('#h-flip');
      g = await G();
      check(g.host.round === 1 && g.host.n === 0, `${tag} host: round 2, new deck`);

      // ---- Flip + play ----
      await p.click('#b-menu'); await p.click('#m-new'); await p.click('#ask-yes');
      await Pick.role(p, 'hostplay'); await Pick.world(p, 'my'); await p.click('[data-pen="blue"]');
      await p.click('#b-start'); await p.waitForSelector('#v-play:not([hidden])');
      check(await p.isVisible('#p-strip') && await p.isHidden('#p-deck'), `${tag} flip + play: Flip strip, no tiles`);
      await p.click('#p-flip');
      g = await G();
      check(g.host.n >= 1 && g.sheet.spent.length === g.host.n, `${tag} flip + play: the flipped card is entered for you`);
      await shot('hostplay'); await fits('hostplay');
      // cards left: a count under the card, a tray over the map (the map does not move)
      const leftTxt = await p.textContent('#p-left');
      g = await G();
      check(new RegExp('^' + (11 - g.host.n) + ' left · Express ' + window_ex(g) + ' / 5').test(leftTxt.trim()), `${tag} cards left: "${leftTxt.trim()}"`);
      const mapBox0 = await p.$eval('#mapbox', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.height]; });
      await p.click('#p-left');
      const tray = await p.evaluate(() => ({ open: !document.getElementById('p-tray').hidden, n: document.querySelectorAll('#p-tray .tcard').length, out: document.querySelectorAll('#p-tray .tcard.out').length, exp: document.getElementById('p-left').getAttribute('aria-expanded') }));
      const mapBox1 = await p.$eval('#mapbox', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.height]; });
      check(tray.open && tray.n === 11 && tray.out === g.host.n && tray.exp === 'true', `${tag} cards left: tray shows 11, ${tray.out} flipped`);
      check(JSON.stringify(mapBox0) === JSON.stringify(mapBox1), `${tag} cards left: the map does not move ${mapBox0} ${mapBox1}`);
      check(await visibleIn('#p-tray'), `${tag} cards left: tray on screen`);
      await shot('cardsleft'); await fits('cards left');
      await p.click('#p-tray');
      check(await p.isHidden('#p-tray') && (await p.getAttribute('#p-left', 'aria-expanded')) === 'false', `${tag} cards left: a tap closes the tray`);
      await p.click('#p-left'); await p.keyboard.press('Escape');
      check(await p.isHidden('#p-tray'), `${tag} cards left: Esc closes the tray`);
      // flyovers: 8 bridge badges on the map, big enough to see; a crossing hops; a preview over one shows a tag
      const flyIc = await p.$$eval('#map .fly-ic', (a) => a.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), r.top >= 0 && r.bottom <= innerHeight]; }));
      check(flyIc.length === 8 && flyIc.every((x) => x[0] >= 14 && x[1] >= 9 && x[2]), `${tag} flyover: 8 badges visible ${JSON.stringify(flyIc[0])}`);
      const hop = await p.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, MAP = R.MAP, svg = document.getElementById('map');
        const n = MAP.flys.findIndex((f, i) => MAP.links.filter((l) => l.flys.includes(i)).length >= 2);
        const two = MAP.links.filter((l) => l.flys.includes(n)).slice(0, 2);
        const S = { order: ['blue', 'green', 'orange', 'purple'], lines: [[two[0].id], [two[1].id], [], []], round: 1, phase: 'roundEnd' };
        U.drawMap(svg, S, { preview: { link: two[1].id, to: two[1].b } });
        const h = svg.querySelector('.hop[data-fly="' + n + '"]'), t = svg.querySelector('.fly-tag[data-fly="' + n + '"]');
        const out = { hop: !!h, link: h && +h.getAttribute('data-link') === two[1].id, gap: h ? h.querySelectorAll('line').length : 0, tag: t ? t.textContent : '' };
        return out;
      });
      check(hop.hop && hop.link && hop.gap === 3, `${tag} flyover: a crossing hops (shadow, gap, line) ${JSON.stringify(hop)}`);
      check(hop.tag === 'Flyover', `${tag} flyover: a preview over it shows a Flyover tag`);
      await shot('flyover');
      await p.evaluate(() => {
        const U = window.RailsUI, MAP = window.Rails.MAP, n = MAP.flys.findIndex((f, i) => MAP.links.filter((l) => l.flys.includes(i)).length >= 2);
        const two = MAP.links.filter((l) => l.flys.includes(n)).slice(0, 2);
        U.drawMap(document.getElementById('map'), { order: ['blue', 'green', 'orange', 'purple'], lines: [[two[0].id], [two[1].id], [], []], round: 1, phase: 'roundEnd' }, {});
      });
      await p.$eval('#mapbox', (e) => e.scrollIntoView()); await p.locator('#mapbox').screenshot({ path: path.join(OUT, 'flyover-hop-' + tag + '.png') });
      await p.evaluate(() => window.RailsUI.renderPlay());
      await p.click('#p-cardbtn'); check(await p.isVisible('#bigcard.show'), `${tag} flip + play: the card big for the table`); await p.click('#bigcard-x');
      await p.click('#p-undo');
      g = await G();
      check(g.host.n === g.sheet.spent.length, `${tag} flip + play: Undo un-flips (${g.host.n})`);

      // ---- Solo: Normal back on; the rating ----
      await p.evaluate(() => window.RailsUI.setClick('normal'));
      await p.click('#b-menu'); await p.click('#m-new'); await p.click('#ask-yes');
      await Pick.role(p, 'solo'); await Pick.world(p, 'my'); await p.click('[data-pen="green"]'); await p.click('#b-start');
      await p.waitForSelector('#v-play:not([hidden])');
      await p.click('#p-flip'); await p.click('#p-left');
      check((await p.$$eval('#p-tray .tcard', (a) => a.length)) === 11, `${tag} solo: cards-left tray too`);
      await p.click('#p-left');
      if ((await G()).sheet.card) await p.click('#p-skip');
      await p.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
        while (S.phase !== 'over') {
          while (S.phase === 'play') { R.hostFlip(H).forEach((id) => R.pick(S, id)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[m.length - 1].link); else R.skip(S); } }
          if (S.phase === 'roundEnd') { R.nextRound(S); R.hostNextRound(H); }
        }
        U.save(); U.renderPlay();
      });
      await p.waitForSelector('#v-end:not([hidden])');
      check(/Last stop|Back on track|Nearly there|Well run|Smooth ride|Rail master/.test(await p.textContent('#end-sub')), `${tag} solo: a band: ${await p.textContent('#end-sub')}`);

      // ---- a game saved on the old map (v1.197.0) does not crash: a clean "map updated, new game" note ----
      await p.evaluate(() => {
        window.RailsUI.G = null;   // the page saves its own game when it hides; drop it so the old save stays
        localStorage.setItem('og.piprails.v1', JSON.stringify({ v: 1, role: 'solo', first: 'blue', goalsOn: false, goals: [], board: false, round: 1, over: false, start: 1, scores: [],
          host: { v: 1, round: 1, deck: ['Ld', 'Lk', 'Lw', 'Lb', 'Lj', 'Ls', 'Ed', 'Ek', 'Ew', 'Eb', 'Ej'], n: 2, over: false },
          sheet: { v: 1, order: ['blue', 'green', 'orange', 'purple'], round: 1, lines: [[3, 7, 12], [], [], []], spent: ['Ld'], card: null, branch: false, step: 0, mid: -1, phase: 'play', goals: [], hist: [] } }));
      });
      await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
      check(await p.isVisible('#oldmap') && await p.isHidden('#b-cont') && (await p.textContent('#oldmap')).includes('The map was updated'), `${tag} old save: map updated note, no Continue`);
      check(await p.evaluate(() => localStorage.getItem('og.piprails.v1')) === null, `${tag} old save: cleared`);
      await shot('oldmap'); await fits('oldmap');
      await p.click('#oldmap-x');
      check(await p.isHidden('#oldmap'), `${tag} old save: OK hides the note`);
      await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
      check(await p.isHidden('#oldmap'), `${tag} old save: the note shows once`);
      // the 5 maps: chooser, active line, bonus panel, flyover over the track, each world (tests/e2e-piprails-worlds.js)
      await require('./e2e-piprails-worlds')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-quests')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-progress')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-zoom')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-night')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-preview')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-history')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });
      await require('./e2e-piprails-from')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });   // v1.336.0 pick from
      await require('./e2e-piprails-learn')(p, { tag, check, shot, fits, visibleIn, G, sleep, OUT });   // Learn to play
      await cx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 5).join(', ') : ''));
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASS');
  process.exit(failures ? 1 : 0);
})();
