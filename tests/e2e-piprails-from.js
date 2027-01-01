// Pip Rails browser checks, v1.336.0 pick from: when 2 or more stops of the line reach the same stop, a tap on it asks
// which stop the stretch connects from (a numbered, pulsing mark on each source and a chip row with Cancel); one way
// keeps the one-tap flow. Normal Click: pick, preview, Confirm; Quick Click: pick places. Cancel and Esc change
// nothing. Called by tests/e2e-piprails.js once a screen size (390x844, 320x568, 844x390). Dev-only, not shipped.
'use strict';
const Pick = require('./e2e-piprails-pick');
const DECK = ['Ed', 'Ld', 'Ek', 'Lw', 'Ls', 'Eb', 'Lk', 'Lb', 'Ew', 'Lj', 'Ej'];

// Solo, Malaysia Day, Blue; the line from its start Bunga Raya (6,7) west to Ketupat (4,7), KL Sentral, Taman Negara
// (8,5), Gunung Ledang (8,6); the card Express Durian. Both ends (Gunung Ledang and the start) reach Durian (7,6).
async function example(p, sleep) {
  if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
  await sleep(80);
  if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
  await p.waitForSelector('#v-setup:not([hidden])');
  await Pick.role(p, 'solo'); await Pick.world(p, 'my');
  await p.click('[data-pen="blue"]');
  if (await p.$('[data-goals="off"]')) await p.click('[data-goals="off"]');
  await p.click('#b-start');
  await p.waitForSelector('#v-play:not([hidden])');
  await p.evaluate((deck) => {
    const R = window.Rails, U = window.RailsUI, M = R.MAP, G = U.G, S = G.sheet;
    const at = (q) => (q === 'K' ? M.hub : R.stopAt(q[0], q[1]));
    const link = (a, b) => { const x = at(a), y = at(b); return M.links.find((l) => (l.a === x && l.b === y) || (l.a === y && l.b === x)).id; };
    S.lines[0] = [link([6, 7], [4, 7]), link([4, 7], 'K'), link('K', [8, 5]), link([8, 5], [8, 6])];
    G.host.deck = deck.slice(); G.host.n = 0;
    S.hist = [];
    U.flipHere();
  }, DECK);
  await sleep(120);
}

module.exports = async function from(p, t) {
  const { tag, check, shot, fits, visibleIn, sleep } = t;
  const ids = await p.evaluate(() => ({ dur: window.Rails.stopAt(7, 6), led: window.Rails.stopAt(8, 6), st: window.Rails.stopAt(6, 7) }));
  const state = () => p.evaluate(() => { const S = window.RailsUI.G.sheet; return { lines: JSON.stringify(S.lines), hist: S.hist.length, card: S.card }; });
  const lastFrom = () => p.evaluate(() => { const S = window.RailsUI.G.sheet, L = S.lines[0], l = window.Rails.MAP.links[L[L.length - 1]]; return [l.a, l.b]; });
  const open = () => p.evaluate(() => !document.getElementById('p-from').hidden);
  async function tapSel(sel) {
    const e = await p.$(sel);
    if (!e) return false;
    const b = await e.boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(90);
    return true;
  }
  const tapStop = (id) => tapSel(`#map .ring[data-stop="${id}"]`);

  await p.evaluate(() => window.RailsUI.setClick('normal'));
  await example(p, sleep);
  const s0 = await state();
  check(s0.card === 'Ed' && !(await open()), `${tag} from: Durian in play, no prompt yet`);

  // ---- 2 sources: a tap on Durian asks; nothing is drawn yet ----
  await tapStop(ids.dur);
  check(await open(), `${tag} from: a tap on a stop 2 ends reach opens the pick`);
  const pk = await p.evaluate(() => ({
    chips: [...document.querySelectorAll('#p-from [data-from]')].map((b) => b.getAttribute('data-from') + ':' + b.textContent.trim()),
    marks: [...document.querySelectorAll('#map .srcpk')].map((g) => g.getAttribute('data-src') + ':' + g.textContent.trim()),
    hint: document.getElementById('p-hint').textContent, ok: !document.getElementById('p-ok').hidden,
    rings: document.querySelectorAll('#map .ring').length,
  }));
  check(pk.chips.length === 2 && pk.marks.length === 2, `${tag} from: 2 chips and 2 numbered marks ${pk.chips.join('|')} / ${pk.marks.join('|')}`);
  check(pk.marks.map((x) => x.split(':')[1]).join(',') === '1,2' && pk.chips.every((c, i) => c.includes(String(i + 1))), `${tag} from: marks and chips numbered 1, 2`);
  check([ids.led, ids.st].every((id) => pk.marks.some((m) => m.startsWith(id + ':'))), `${tag} from: the marks sit on Gunung Ledang and the start`);
  check(/from which stop/i.test(pk.hint) && !pk.ok && pk.rings === 1, `${tag} from: the hint asks, no Confirm, only Durian ringed "${pk.hint}" rings ${pk.rings}`);
  check((await state()).lines === s0.lines, `${tag} from: nothing drawn while asking`);
  check(await visibleIn('#p-from') && await visibleIn('#p-fromx'), `${tag} from: the chips and Cancel are on screen`);
  const sz = await p.$$eval('#p-from button', (a) => a.map((b) => Math.round(b.getBoundingClientRect().height)));
  check(sz.every((h) => h >= 40), `${tag} from: touch-size buttons ${sz}`);
  await fits('pick from');
  await shot('from-prompt');

  // ---- Cancel and Esc leave the board unchanged ----
  await p.click('#p-fromx'); await sleep(80);
  let s = await state();
  check(!(await open()) && s.lines === s0.lines && s.hist === s0.hist && s.card === 'Ed', `${tag} from: Cancel closes it, the board and Undo unchanged`);
  check((await p.$$eval('#map .ring', (a) => a.length)) > 1, `${tag} from: after Cancel every reachable stop is ringed again`);
  await tapStop(ids.dur);
  await p.focus('#mapbox'); await p.keyboard.press('Escape'); await sleep(80);
  s = await state();
  check(!(await open()) && s.lines === s0.lines && s.hist === s0.hist, `${tag} from: Esc cancels too`);

  // ---- Normal Click: pick the start on the map, a preview of that stretch, Confirm places it ----
  await tapStop(ids.dur);
  await tapSel(`#map .srcpk[data-src="${ids.st}"]`);
  const pv = await p.evaluate(() => ({ ok: !document.getElementById('p-ok').hidden, from: document.getElementById('p-from').hidden, pv: !!document.querySelector('#map .preview') }));
  check(pv.ok && pv.from && pv.pv, `${tag} from: Normal, picking a source shows the preview and Confirm ${JSON.stringify(pv)}`);
  await shot('from-preview');
  await p.click('#p-ok'); await sleep(80);
  let lf = await lastFrom();
  check(lf.includes(ids.st) && lf.includes(ids.dur), `${tag} from: Confirm draws from the start to Durian ${lf}`);
  await shot('from-placed');
  await p.click('#p-undo'); await sleep(80);
  check((await state()).lines === s0.lines, `${tag} from: Undo takes it back`);

  // ---- Quick Click: a chip places it at once, from the stop picked ----
  await p.evaluate(() => window.RailsUI.setClick('quick'));
  await tapStop(ids.dur);
  check(await open(), `${tag} from: Quick Click asks too (2 ways)`);
  await p.click(`#p-from [data-from="${ids.led}"]`); await sleep(80);
  lf = await lastFrom();
  check(lf.includes(ids.led) && lf.includes(ids.dur) && !(await open()), `${tag} from: Quick, the chip draws from Gunung Ledang ${lf}`);
  await p.click('#p-undo'); await sleep(80);

  // ---- one source: one tap, no prompt ----
  const one = await p.evaluate(() => { const R = window.Rails, S = window.RailsUI.G.sheet; const m = R.moves(S).find((x) => !R.needsFrom(S, x.to)); return m ? m.to : -1; });
  check(one >= 0, `${tag} from: the example has a one-way stop`);
  await tapStop(one);
  check(!(await open()) && (await state()).lines !== s0.lines, `${tag} from: one way, Quick, one tap places it with no prompt`);
  await p.click('#p-undo'); await sleep(80);
  await p.evaluate(() => window.RailsUI.setClick('normal'));
  await tapStop(one);
  check(!(await open()) && !(await p.isHidden('#p-ok')), `${tag} from: one way, Normal, the preview as before`);
  await p.click('#p-ok'); await sleep(80);
};
module.exports.example = example;
