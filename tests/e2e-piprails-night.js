// Browser checks for Pip Rails' A / B maps (v1.212.0): under the world carousel a Day and a Night button, each with
// its small map; B starts the night map of that world (its own id, landmarks and starts, drawn at night: lamps,
// windows, light guides, line casing; the page stays light); the pick is remembered; a Player phone and the host take
// B too; a whole Solo game on B ends in B's own bands; quests are the world's. Called by tests/e2e-piprails.js once a
// screen size.
'use strict';
const path = require('path');
const Pick = require('./e2e-piprails-pick');

module.exports = async function night(p, t) {
  const { tag, check, fits, G, OUT } = t;
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + '-' + tag + '.png') });
  async function toWorld(map, role) {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#v-setup:not([hidden])');
    await Pick.role(p, role);
    await p.click(`#st-map .car-dot[data-dot="${Pick.MAPS.indexOf(map)}"]`);
  }
  async function start(pen) {
    await p.click('#b-map'); await p.waitForSelector('#st-pen:not([hidden])');
    if (pen) await p.click(`[data-pen="${pen}"]`);
    await p.click('[data-goals="off"]');
    await p.click('#b-start');
  }

  for (const map of Pick.MAPS) {
    await toWorld(map, 'solo');
    const sp = await p.evaluate(() => ({ n: document.querySelectorAll('#side-pick [data-side]').length, thumbs: document.querySelectorAll('#side-pick svg').length,
      on: [...document.querySelectorAll('#side-pick [data-side]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-side')).join() }));
    check(sp.n === 2 && sp.thumbs === 2 && sp.on.length === 1, `${tag} ${map}: Day and Night buttons with a small map each ${JSON.stringify(sp)}`);
    await p.click('#side-pick [data-side="B"]');
    check((await p.getAttribute('#side-pick [data-side="B"]', 'aria-pressed')) === 'true' && (await p.textContent('#b-map')) === 'Choose B \u00b7 Night', `${tag} ${map}: Night picked`);
    if (map === 'wilds') { await shot('night-pick'); await fits('night pick'); }
    await start('green');
    await p.waitForSelector('#v-play:not([hidden])');
    const g = await G();
    const v = await p.evaluate(() => {
      const R = window.Rails, svg = document.getElementById('map');
      return { id: R.MAP_ID, world: R.WORLD, night: svg.classList.contains('night'), lamps: svg.querySelectorAll('.lamp').length, wins: svg.querySelectorAll('.windows rect').length,
        body: getComputedStyle(document.body).backgroundColor, start: R.DATA.starts.green.join() };
    });
    check(g.map === map + 'b' && g.sheet.map === map + 'b' && v.id === map + 'b' && v.world === map, `${tag} ${map}: B starts the night map (${g.map})`);
    check(v.night && v.lamps === 52 && v.wins > 3, `${tag} ${map} B: drawn at night (${v.lamps} lamps, ${v.wins} windows)`);
    const light = (c) => { const m = c.match(/\d+/g).map(Number); return m[0] + m[1] + m[2] > 600; };
    check(light(v.body), `${tag} ${map} B: the page stays light (${v.body})`);
    // play a few cards with the page's bot: lines get their light casing
    await p.evaluate(() => {
      const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
      for (let i = 0; i < 4 && R.hostExpress(H) < 4; i++) { R.hostFlip(H).forEach((id) => R.pick(S, id)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
      U.renderPlay();
    });
    await p.click('#p-flip');
    const c = await p.evaluate(() => ({ seg: document.querySelectorAll('#map .seg').length, cased: document.querySelectorAll('#map .case').length + document.querySelectorAll('#map .line line[stroke="#fff"]').length, pops: document.querySelectorAll('#map .pop').length }));
    check(c.seg > 0 && c.cased >= c.seg, `${tag} ${map} B: every track has a light casing (${c.seg} tracks)`);
    if (map === 'wilds' || map === 'shores' || map === 'my') { await shot('night-' + map); await fits(map + ' night'); }
    // quests: the world's, shared by A and B
    const q = await p.evaluate((w) => window.Rails.quests(w + 'b').map((x) => x.id).join() === window.Rails.quests(w).map((x) => x.id).join(), map);
    check(q, `${tag} ${map} B: the world's quests`);
  }
  // the pick is remembered: a new game shows Night picked, on the last world
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
  await p.click('#b-new'); if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
  await Pick.role(p, 'solo');
  check((await p.getAttribute('#side-pick [data-side="B"]', 'aria-pressed')) === 'true', `${tag}: Night is remembered`);
  // a whole Solo game on Pebble Wilds B ends in B's bands
  await p.click(`#st-map .car-dot[data-dot="1"]`);
  await start('orange');
  await p.waitForSelector('#v-play:not([hidden])');
  await p.evaluate(() => {
    const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
    while (S.phase !== 'over') {
      while (S.phase === 'play') { R.hostFlip(H).forEach((c) => R.pick(S, c)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[m.length - 1].link); else R.skip(S); } }
      if (S.phase === 'roundEnd') { R.hostNextRound(H); R.nextRound(S, { open: H.open }); }
    }
    U.save(); U.renderPlay();
  });
  const over = await p.evaluate(() => window.RailsUI.G.sheet.phase === 'over');
  if (over) {
    await p.waitForSelector('#v-end:not([hidden])');
    const e = await p.evaluate(() => ({ sub: document.getElementById('end-sub').textContent, total: +document.getElementById('end-total').textContent, band: window.Rails.band(+document.getElementById('end-total').textContent).name, bands: window.Rails.DATA.bands.join(), night: document.getElementById('end-map').classList.contains('night') }));
    check(e.sub.startsWith(e.band) && e.bands === '110,130,150,170,190' && e.night, `${tag} wilds B: final ${e.total}, band "${e.band}" from B's bands, the end map at night`);
    await shot('night-final'); await p.click('#end-home'); await p.waitForSelector('#v-home:not([hidden])');
  } else check(false, `${tag} wilds B: the bot game reached the end`);
  // back to Day for the next screen size
  await p.evaluate(() => { localStorage.removeItem('og.piprails.v1'); window.RailsUI.set.side = 'A'; window.RailsUI.saveSet(); window.RailsUI.G = null; });
  await p.reload();
};
