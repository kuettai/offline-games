// Pip Rails e2e: Solo progress on the world chooser (ui/progress.js). Solo only; 0 games, quests 0/8 and no scores on a
// fresh save; an old save (quests, no games) says scores count from now on; a finished Solo game on Night counts on
// that world and sets map B's best and band (the card, the Night button, the words for screen readers); 8/8 crowns the
// card; it fits at every size. Called by e2e-piprails.js.
'use strict';
const Pick = require('./e2e-piprails-pick');

module.exports = async function progress(p, t) {
  const { tag, check, shot, fits } = t;
  async function open(role) {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await Pick.role(p, role);
  }
  const cards = () => p.$$eval('#maps [data-map]', (a) => a.map((b) => {
    const w = b.querySelector('.wprog'), card = b.closest('.wcard'), q = (s) => w.querySelector(s);
    return { id: b.getAttribute('data-map'), shown: !w.hidden, qc: w.hidden ? '' : q('.qc').textContent, on: w.querySelectorAll('.qseg i.on').length,
      games: w.hidden || !q('.gm') ? null : q('.gm').textContent, A: w.hidden ? '' : q('[data-best="A"]').textContent, B: w.hidden ? '' : q('[data-best="B"]').textContent,
      bands: [...w.querySelectorAll('.wbn')].map((e) => e.textContent), old: !!q('.wp-n'), crown: !!q('.wcrown:not([hidden])'), qall: card.classList.contains('qall'),
      label: b.getAttribute('aria-label'), wide: w.scrollWidth <= w.clientWidth + 1 };
  }));
  const sides = () => p.$$eval('#side-pick [data-side]', (a) => a.map((b) => ({ best: b.querySelector('.sbest').hidden ? null : b.querySelector('.sbest').textContent, label: b.getAttribute('aria-label') })));

  await p.evaluate(() => { localStorage.removeItem('og.piprails.quests.v1'); localStorage.removeItem('og.piprails.solo.v1'); });
  await open('player');
  let c = await cards();
  check(c.every((x) => !x.shown) && (await sides()).every((s) => s.best === null), `${tag} progress: none for a Player`);
  await p.click('#b-map-back');
  await Pick.role(p, 'solo');
  c = await cards();
  check(c.length === 6 && c.every((x) => x.shown && x.qc === '0/8' && x.on === 0 && x.games === '0 games' && x.A === '\u2013' && x.B === '\u2013' && !x.crown && !x.qall && !x.old),
    `${tag} progress: Solo, fresh: 0/8, 0 games, no scores on every world ${JSON.stringify(c.map((x) => [x.qc, x.games, x.A, x.B]))}`);
  check((await sides()).every((s) => s.best === 'No score yet'), `${tag} progress: Day and Night say no score yet`);
  check(c[0].label.includes('Solo: quests 0 of 8 done') && c[0].label.includes('Map B, Night: no score yet'), `${tag} progress: the card's words say it`);
  await p.click('#b-map-back');

  // an old save: quests done, no games kept
  await p.evaluate(() => localStorage.setItem('og.piprails.quests.v1', JSON.stringify({ shores: { s1: '2026-12-01', lm: '2026-12-01' } })));
  await Pick.role(p, 'solo');
  c = await cards();
  const sh = c.find((x) => x.id === 'shores');
  check(sh.qc === '2/8' && sh.on === 2 && sh.old && sh.games === null && sh.A === '\u2013', `${tag} progress: old save: 2/8, scores count from now on, no game count ${JSON.stringify(sh)}`);

  // a finished Solo game on Malaysia B (Night), by the real round-end path
  await p.click('#st-map .car-dot[data-dot="0"]');
  await p.click('#side-pick [data-side="B"]');
  await p.click('#b-map'); await p.click('[data-pen="blue"]'); await p.click('[data-goals="off"]'); await p.click('#b-start');
  await p.waitForSelector('#v-play:not([hidden])');
  const total = await p.evaluate(() => {
    const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
    while (S.phase !== 'over') {
      while (S.phase === 'play') { R.hostFlip(H).forEach((x) => R.pick(S, x)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
      if (S.phase === 'roundEnd') U.sheetGo();
    }
    return { n: R.finalScore(S, true).total, band: R.bandOf(R.finalScore(S, true).total, 'myb').name, map: U.G.map };
  });
  await p.waitForSelector('#v-end:not([hidden])');
  const rec = await p.evaluate(() => JSON.parse(localStorage.getItem('og.piprails.solo.v1')));
  check(total.map === 'myb' && rec.maps.myb.n === 1 && rec.maps.myb.best === total.n && !rec.maps.my, `${tag} progress: the game is kept on map B ${JSON.stringify(rec)}`);
  await p.click('#end-home'); await p.waitForSelector('#v-home:not([hidden])');
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
  await open('solo');
  await p.click('#st-map .car-dot[data-dot="0"]');
  c = await cards();
  const my = c[0];
  check(my.games === '1 game' && my.A === '\u2013' && my.B === String(total.n) && my.bands[1] === total.band && my.bands[0] === 'No score yet',
    `${tag} progress: Malaysia: 1 game, Night best ${total.n} ${total.band} ${JSON.stringify(my)}`);
  check(my.label.includes('Map B, Night: best ' + total.n + ', ' + total.band), `${tag} progress: the words name the Night best`);
  const sd = await sides();
  check(sd[0].best === 'No score yet' && sd[1].best === 'Best ' + total.n && sd[1].label.includes('Best Solo score ' + total.n), `${tag} progress: the Night button shows its best ${JSON.stringify(sd)}`);
  await p.click('#b-map-back');

  // all 8 quests: the crown
  await p.evaluate(() => localStorage.setItem('og.piprails.quests.v1', JSON.stringify({ wilds: { s1: 1, fl: 1, s2: 1, ln: 1, lm: 1, jn: 1, mr: 1, hd: 1 }, my: { s1: 1, lm: 1, s2: 1, fl: 1, jn: 1 } })));
  // Wilds ver 3 bands +5: a best of 195 is still Rail master (191+)
  await p.evaluate(() => localStorage.setItem('og.piprails.solo.v1', JSON.stringify({ v: 1, maps: { my: { n: 4, best: 152 }, myb: { n: 2, best: 131 }, wilds: { n: 7, best: 195 }, wildsb: { n: 3, best: 164 } } })));
  await Pick.role(p, 'solo');
  c = await cards();
  const wl = c.find((x) => x.id === 'wilds');
  check(wl.qc === '8/8' && wl.crown && wl.qall && wl.games === '10 games' && wl.A === '195' && wl.bands[0] === 'Rail master' && wl.label.includes('all done'), `${tag} progress: 8/8 crowns the card ${JSON.stringify(wl)}`);
  check(c[0].qc === '5/8' && !c[0].crown && c[0].games === '6 games', `${tag} progress: 5/8, no crown, 6 games`);
  check(c.every((x) => x.wide), `${tag} progress: each block fits its card`);
  await p.click('#st-map .car-dot[data-dot="0"]'); await p.waitForTimeout(400);
  await shot('progress-my'); await fits('progress');
  await p.click('#st-map .car-dot[data-dot="1"]'); await p.waitForTimeout(400);
  await shot('progress-wilds');
  const vis = await p.evaluate(() => { const el = document.querySelector('#maps [data-map="wilds"] .wcrown'), r = el.getBoundingClientRect(), cr = el.closest('.wcard').getBoundingClientRect(); return r.width > 0 && r.right <= cr.right && r.top >= cr.top; });
  check(vis, `${tag} progress: the crown sits inside the card`);
  await p.click('#b-quests');
  check(await p.$$eval('#quests-list .q.done', (a) => a.length) === 8, `${tag} progress: the quests list still opens from the world, 8 ticked`);
  await p.click('#quests-x');
  // clean up, and back to Day: the Night game above kept side B in the settings, and later tests expect Day
  await p.evaluate(() => {
    ['og.piprails.v1', 'og.piprails.quests.v1', 'og.piprails.solo.v1'].forEach((k) => localStorage.removeItem(k));
    const s = JSON.parse(localStorage.getItem('og.piprails.settings.v1') || '{}'); s.side = 'A'; localStorage.setItem('og.piprails.settings.v1', JSON.stringify(s));
  });
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
};
