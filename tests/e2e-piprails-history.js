// Pip Rails browser test, v1.222.0: the card history in every phone role (the row and its sheet; Host only's big
// strip, newest biggest, earlier rounds under it) and the Simpang cue (a banner, Y badges on the map, Flip on screen).
// Called by e2e-piprails.js at each screen size. Dev-only, not shipped.
'use strict';
const Pick = require('./e2e-piprails-pick');
const DECK = ['Ld', 'Ek', 'Lw', 'Ls', 'Eb', 'Lk', 'Ed', 'Lb', 'Ew', 'Lj', 'Ej'];

module.exports = async function (p, t) {
  const { tag, check, shot, fits, visibleIn, G, sleep } = t;
  async function start(role, pen) {
    await p.goto(p.url().split('#')[0]); await p.waitForSelector('#v-home:not([hidden])');
    await p.click('#b-new'); await sleep(80);
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await Pick.role(p, role); await Pick.world(p, 'my');
    if (pen) await p.click(`[data-pen="${pen}"]`);
    if (await p.$('[data-goals="off"]')) await p.click('[data-goals="off"]');
    await p.click('#b-start'); await sleep(150);
    if (role !== 'player') await p.evaluate((d) => { window.__rails.get().host.deck = d.slice(); }, DECK);
  }
  const histCards = (sel) => p.$$eval(sel + ' .hc', (a) => a.map((e) => e.getAttribute('aria-label')));
  async function drawOne() {
    const rs = await p.$$('#map .ring');
    if (rs.length) { const b = await rs[0].boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(50); await Pick.fromFirst(p); if (await p.isVisible('#p-ok')) await p.click('#p-ok'); }
    else await p.click('#p-skip');
    await sleep(60);
  }

  // ---- Host only: the big strip under Flip, the newest biggest; the Simpang banner; Flip stays on screen ----
  await start('host');
  check((await p.textContent('#h-hist')).includes('No card yet'), `${tag} history host: empty before the first flip`);
  for (let i = 0; i < 3; i++) { await p.click('#h-flip'); await sleep(60); }
  let hc = await histCards('#h-hist .hcs.big');
  check(hc.join('|') === '1: Local Durian|2: Express Ketupat|3: Local Wau', `${tag} history host: 3 cards in order ${hc.join('|')}`);
  const sz = await p.$$eval('#h-hist .hcs.big .hc .cardart', (a) => a.map((e) => e.getBoundingClientRect().height));
  check(sz[2] > sz[0] * 1.4 && await p.$eval('#h-hist .hc:last-child', (e) => e.classList.contains('now')), `${tag} history host: the newest is the biggest ${sz.map(Math.round)}`);
  check(await p.isHidden('#h-fork'), `${tag} simpang host: no banner on a plain card`);
  await p.click('#h-flip'); await sleep(100);   // Simpang + Express Bunga Raya
  const fk = await p.evaluate(() => { const e = document.getElementById('h-fork'); return { on: !e.hidden, txt: e.textContent }; });
  check(fk.on && /Simpang!/i.test(fk.txt) && /any stop/.test(fk.txt), `${tag} simpang host: a banner says what to do "${fk.txt}"`);
  check(await visibleIn('#h-flip') && await visibleIn('#h-fork'), `${tag} simpang host: the banner and Flip on screen`);
  hc = await histCards('#h-hist .hcs.big');
  check(hc.length === 5 && hc[3] === '4: Local Simpang', `${tag} history host: the Simpang and the card after it ${hc.join('|')}`);
  await shot('history-host-simpang'); await fits('history host simpang');
  await p.click('#h-flip'); await sleep(60);
  check(await p.isHidden('#h-fork'), `${tag} simpang host: the banner goes with the next card`);
  for (let i = 0; i < 12 && !(await p.isVisible('#h-round')); i++) await p.click('#h-flip');
  await p.click('#h-flip'); await sleep(80);   // Start round 2
  const old = await p.$$eval('#h-hist .hold', (a) => a.map((e) => e.querySelectorAll('.hc').length));
  check(old.length === 1 && old[0] >= 5 && (await p.textContent('#h-hist .hold')).includes('Round 1'), `${tag} history host: round 1 kept under round 2 ${old}`);
  await shot('history-host-round2');

  // ---- Flip + play: the row, the sheet, the Simpang banner and Y badges ----
  await start('hostplay', 'blue');
  for (let i = 0; i < 3; i++) { await p.click('#p-flip'); await sleep(60); await drawOne(); }
  hc = await histCards('#p-hist');
  check(hc.join('|') === 'Local Durian|Express Ketupat|Local Wau', `${tag} history flip+play: the row lists this round in order ${hc.join('|')}`);
  check(await visibleIn('#p-hist'), `${tag} history flip+play: the row on screen`);
  await p.click('#p-flip'); await sleep(120);   // Simpang + Express Bunga Raya
  const pf = await p.evaluate(() => ({ on: !document.getElementById('p-fork').hidden, txt: document.getElementById('p-fork').textContent, y: document.querySelectorAll('#map .forkb').length }));
  const want = await p.evaluate(() => { const R = window.Rails, S = window.__rails.get().sheet; return new Set(R.moves(S).map((m) => m.from)).size; });
  check(pf.on && /Simpang!/i.test(pf.txt) && pf.y === want && pf.y >= 2, `${tag} simpang flip+play: banner and a Y on each stop a stretch may leave from (${pf.y} of ${want}) "${pf.txt}"`);
  check(await visibleIn('#p-fork') && await visibleIn('#mapbox'), `${tag} simpang flip+play: banner and map on screen`);
  await shot('history-hostplay-simpang'); await fits('history hostplay simpang');
  await drawOne();
  check(await p.isHidden('#p-fork') && (await p.$$('#map .forkb')).length === 0, `${tag} simpang flip+play: banner and badges go once it is drawn`);
  await p.click('#p-hist'); await sleep(60);
  const sh = await p.evaluate(() => ({ open: document.getElementById('hist').classList.contains('show'), n: document.querySelectorAll('#hist-list .hc').length, txt: document.getElementById('hist-list').textContent }));
  check(sh.open && sh.n === 5 && sh.txt.includes('Round 1'), `${tag} history flip+play: the sheet lists the round ${JSON.stringify(sh)}`);
  await shot('history-sheet');
  await p.keyboard.press('Escape');
  check(!(await p.evaluate(() => document.getElementById('hist').classList.contains('show'))), `${tag} history: Esc closes the sheet`);

  // ---- Player: the row follows the taps and Undo; the Simpang banner while waiting for the next card ----
  await start('player', 'blue');
  for (const id of ['Ld', 'Ek']) { await p.click(`#p-deck [data-card="${id}"]`); await sleep(40); await drawOne(); }
  hc = await histCards('#p-hist');
  check(hc.join('|') === 'Local Durian|Express Ketupat', `${tag} history player: the cards tapped, in order ${hc.join('|')}`);
  await p.click('#p-deck [data-card="Ls"]'); await sleep(60);
  const wf = await p.evaluate(() => ({ on: !document.getElementById('p-fork').hidden, txt: document.getElementById('p-fork').textContent, y: document.querySelectorAll('#map .forkb').length }));
  check(wf.on && /Tap the next card/.test(wf.txt) && wf.y >= 2, `${tag} simpang player: banner and Y badges after the Simpang tap (${wf.y}) "${wf.txt}"`);
  await shot('history-player-simpang'); await fits('history player simpang');
  await p.click('#p-undo'); await sleep(40);
  hc = await histCards('#p-hist');
  check(hc.length === 2 && await p.isHidden('#p-fork'), `${tag} history player: Undo takes the Simpang back off the row and the banner`);

  // ---- Solo: the row, and the rounds kept after a reload ----
  await start('solo', 'green');
  for (let i = 0; i < 2; i++) { await p.click('#p-flip'); await sleep(60); await drawOne(); }
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])'); await p.click('#b-cont'); await sleep(100);
  hc = await histCards('#p-hist');
  check(hc.length === 2 && hc[0] === 'Local Durian', `${tag} history solo: the row is back after a reload ${hc.join('|')}`);
  const g = await G();
  check(Array.isArray(g.sheet.spent) && g.sheet.spent.join() === 'Ld,Ek', `${tag} history solo: the sheet holds the order`);
};
