// Pip Rails e2e: Solo quests. The world chooser shows "Quests n / 8" (Solo only) and a list; a finished Solo game ticks
// the quests it met (a pop on the new ones), they stay after a reload, and are not new again. Called by e2e-piprails.js.
'use strict';
const Pick = require('./e2e-piprails-pick');

module.exports = async function quests(p, t) {
  const { tag, check, shot, fits, visibleIn } = t;
  async function open() {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#st-role:not([hidden])');
  }
  // the quests count in each world's Solo progress block (ui/progress.js), as 'Quests n / 8'
  const chips = () => p.$$eval('#maps [data-map]', (a) => a.map((b) => { const w = b.querySelector('.wprog'); return w.hidden ? '-' : 'Quests ' + w.querySelector('.qc').textContent.replace('/', ' / '); }).join('|'));
  await p.evaluate(() => localStorage.removeItem('og.piprails.quests.v1'));
  await open();
  await Pick.role(p, 'player');
  check(await chips() === '-|-|-|-|-|-' && await p.isHidden('#b-quests'), `${tag} quests: none shown for a Player`);
  await p.click('#b-map-back');
  await Pick.role(p, 'solo');
  check(await chips() === 'Quests 0 / 8|Quests 0 / 8|Quests 0 / 8|Quests 0 / 8|Quests 0 / 8|Quests 0 / 8', `${tag} quests: Solo shows Quests 0 / 8 on every world`);
  await p.click('#st-map .car-dot[data-dot="0"]');
  await p.click('#b-quests');
  const list = await p.evaluate(() => ({ n: document.querySelectorAll('#quests-list .q').length, h: document.getElementById('quests-h').textContent, done: document.querySelectorAll('#quests-list .q.done').length }));
  check(list.n === 8 && list.h === 'Malaysia: Solo quests' && list.done === 0, `${tag} quests: the list has 8, none done ${JSON.stringify(list)}`);
  const sz = await p.$eval('#quests-x', (e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); });
  check(sz >= 44 && await visibleIn('#quests-x'), `${tag} quests: Close on screen, 44 px`);
  await shot('quests-list'); await fits('quests list');
  await p.keyboard.press('Escape');
  check(await p.isHidden('#quests.show'), `${tag} quests: Esc closes the list`);
  await p.click('#b-map'); await p.click('[data-pen="blue"]'); await p.click('[data-goals="off"]'); await p.click('#b-start');
  await p.waitForSelector('#v-play:not([hidden])');
  // finish the game; the first quest's number is lowered so this game surely meets it (a test hook, not saved)
  const run = () => p.evaluate(() => {
    const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
    R.QUESTS.my[0].n = 1;
    while (S.phase !== 'over') {
      while (S.phase === 'play') { R.hostFlip(H).forEach((c) => R.pick(S, c)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
      if (S.phase === 'roundEnd') { R.hostNextRound(H); R.nextRound(S, { open: H.open }); }
    }
    U.save(); U.renderPlay();
    return R.questsMet(S).map((q) => q.id);
  });
  const met = await run();
  await p.waitForSelector('#v-end:not([hidden])');
  const end = await p.evaluate(() => ({ done: [...document.querySelectorAll('#end-quests .q.done')].map((e) => e.getAttribute('data-q')), fresh: [...document.querySelectorAll('#end-quests .q.new')].map((e) => e.getAttribute('data-q')),
    rec: JSON.parse(localStorage.getItem('og.piprails.quests.v1')) }));
  check(met.includes('s1') && end.done.join() === met.join() && end.fresh.join() === met.join(), `${tag} quests: the final score ticks the met quests, all new ${met.join()}`);
  check(Object.keys(end.rec.my).sort().join() === met.slice().sort().join(), `${tag} quests: saved ${JSON.stringify(end.rec)}`);
  await p.waitForTimeout(400);
  check(/^(Quest done|\d quests done)/.test(await p.textContent('#toast')), `${tag} quests: a toast names the new quest`);
  await p.$eval('#end-quests', (e) => e.scrollIntoView()); await shot('quests-end'); await fits('quests end');
  // a reload keeps them; the chooser counts them; the next game does not mark them new
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
  await open(); await Pick.role(p, 'solo');
  check((await chips()).split('|')[0] === 'Quests ' + met.length + ' / 8', `${tag} quests: the chooser counts them after a reload`);
  await p.click('#b-quests');
  check(await p.$$eval('#quests-list .q.done', (a) => a.length) === met.length, `${tag} quests: the list ticks them`);
  await p.click('#quests-x');
  // v1.255.1: with Night picked, the list shows the Night numbers (R.QUESTS_B: Pebble Wilds B Good start is 157)
  await p.click('#st-map .car-dot[data-dot="1"]'); await p.click('#side-pick [data-side="B"]'); await p.click('#b-quests');
  const night = await p.$eval('#quests-list [data-q="s1"]', (e) => e.textContent);
  check(/Score 157 or more/.test(night), `${tag} quests: Night shows its own number ${night}`);
  await p.click('#quests-x'); await p.click('#side-pick [data-side="A"]');
  await p.click('#b-quests');
  check(/Score 155 or more/.test(await p.$eval('#quests-list [data-q="s1"]', (e) => e.textContent)), `${tag} quests: Day shows the Day number`);
  await p.click('#quests-x');
  await Pick.world(p, 'my'); await p.click('[data-pen="green"]'); await p.click('[data-goals="off"]'); await p.click('#b-start');
  await p.waitForSelector('#v-play:not([hidden])');
  await run();
  await p.waitForSelector('#v-end:not([hidden])');
  check(!(await p.$$eval('#end-quests .q.new', (a) => a.map((e) => e.getAttribute('data-q')))).includes('s1'), `${tag} quests: a done quest is not new again`);
  // not for a player game
  await p.evaluate(() => localStorage.removeItem('og.piprails.v1'));
  await p.click('#end-home'); await p.waitForSelector('#v-home:not([hidden])');
};
