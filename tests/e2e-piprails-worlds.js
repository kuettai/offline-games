// Browser checks for Pip Rails' 5 maps (v1.20x): the map chooser, the active-line chip, the live bonus panel,
// flyover badges over the track, and each world (its map, rule row, Library, save and resume, final band); Hollowmere
// Vale's random stairs on the host and a player (one tap mirrors). Called by tests/e2e-piprails.js once a screen size.
'use strict';
const path = require('path');
const Pick = require('./e2e-piprails-pick');

module.exports = async function worlds(p, t) {
  const { tag, check, shot, fits, visibleIn, G, sleep } = t;
  let g;
  const RULE = { wilds: 'Arena run', shores: 'Bridge toll', realms: 'Gates', vale: 'Stairs' };
  const LIB = { wilds: 'Arena run', shores: 'Bridge', realms: 'Gate', vale: 'Moving stairs' };
  async function newGame(map, role, pen, extra) {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#v-setup:not([hidden])');
    await Pick.role(p, role); await Pick.world(p, map, extra);
    if (pen) await p.click(`[data-pen="${pen}"]`);
    await p.click('[data-goals="off"]');
    await p.click('#b-start');
  }
  // the page's own bot plays n cards (Solo / Flip + play): flip, take the last move or skip
  async function play(n) {
    await p.evaluate((k) => {
      const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
      for (let i = 0; i < k && S.phase === 'play' && R.hostExpress(H) < 4; i++) {   // never the 5th Express: the round stays open
        R.hostFlip(H).forEach((id) => R.pick(S, id));
        while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[m.length - 1].link); else R.skip(S); }
      }
      U.renderPlay();
    }, n);
  }

  await require('./e2e-piprails-setup')(p, t);

  // ---- Malaysia: the active line chip, the live bonus panel, flyover badges over the track ----
  await newGame('my', 'solo', 'blue');
  await p.waitForSelector('#v-play:not([hidden])');
  await play(5);
  const chips = await p.evaluate(() => {
    const R = window.Rails, S = window.RailsUI.G.sheet, now = document.querySelector('#p-lines .ls.now'), all = document.querySelectorAll('#p-lines .ls');
    const small = [...all].filter((e) => e !== now), r = now.getBoundingClientRect();
    return { n: all.length, now: !!now, score: +now.querySelector('b').textContent, want: S.lines[S.round].length ? R.lineScore(S.lines[S.round]).total : null,
      wide: r.width > 2 * small[0].getBoundingClientRect().width, label: now.getAttribute('aria-label'), vis: r.top >= 0 && r.bottom <= innerHeight };
  });
  check(chips.n === 4 && chips.now && chips.wide && (chips.want == null || chips.score === chips.want), `${tag} active line: one big chip with the live score, 3 small ${JSON.stringify(chips)}`);
  check(chips.vis, `${tag} active line: the chip is on screen`);
  const bonus = await p.evaluate(() => {
    const R = window.Rails, S = window.RailsUI.G.sheet, b = [...document.querySelectorAll('#p-bonus .bn')];
    return { keys: b.map((x) => x.getAttribute('data-hl')).join(), fly: +b[0].querySelector('b').textContent, junc: +b[1].querySelector('b').textContent,
      wfly: R.flyovers(S.lines).pts, wjunc: R.junctions(S.lines).pts };
  });
  check(bonus.keys === 'fly,junc' && bonus.fly === bonus.wfly && bonus.junc === bonus.wjunc, `${tag} bonus panel: flyovers and junctions so far ${JSON.stringify(bonus)}`);
  await p.click('#p-bonus [data-hl="fly"]');
  const lit = await p.evaluate(() => ({ on: document.querySelector('#p-bonus [data-hl="fly"]').getAttribute('aria-pressed'), cap: document.getElementById('p-cap').textContent }));
  check(lit.on === 'true' && /^(Flyovers|No flyovers)/.test(lit.cap), `${tag} bonus panel: a tap lights it on the map ${JSON.stringify(lit)}`);
  await shot('bonus');
  await p.click('#p-bonus [data-hl="fly"]');
  check((await p.getAttribute('#p-bonus [data-hl="fly"]', 'aria-pressed')) === 'false', `${tag} bonus panel: a second tap clears`);
  // a line through a flyover: the badge is drawn after (over) the track, and a tap on it hits the badge
  const over = await p.evaluate(() => {
    const U = window.RailsUI, MAP = window.Rails.MAP, svg = document.getElementById('map');
    const n = MAP.flys.findIndex((f, i) => MAP.links.filter((l) => l.flys.includes(i)).length >= 2), two = MAP.links.filter((l) => l.flys.includes(n)).slice(0, 2);
    U.drawMap(svg, { order: ['blue', 'green', 'orange', 'purple'], lines: [[two[0].id], [two[1].id], [], []], round: 1, phase: 'play', spent: [], card: null, step: 0, branch: false }, {});
    const badge = svg.querySelector('.fly-ic[data-fly="' + n + '"]'), segs = [...svg.querySelectorAll('.seg, .hop')];
    const after = segs.every((s) => s.compareDocumentPosition(badge) & Node.DOCUMENT_POSITION_FOLLOWING);
    const r = badge.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { after, top: !!(hit && hit.closest('.fly-ic')), dots: svg.querySelectorAll('.fly-dot').length };
  });
  check(over.after && over.top && over.dots >= 2, `${tag} flyover: the badge sits over the track, with a dot a line ${JSON.stringify(over)}`);
  await p.$eval('#mapbox', (e) => e.scrollIntoView()); await p.locator('#mapbox').screenshot({ path: path.join(t.OUT, 'flyover-over-' + tag + '.png') });
  await p.evaluate(() => window.RailsUI.renderPlay());

  // ---- Player phone: what is left of this round's deck (a count a kind, the left pill, the tray) ----
  for (const map of ['my', 'wilds']) {
    await newGame(map, 'player', 'blue');
    await p.waitForSelector('#v-play:not([hidden])');
    const box0 = await p.$eval('#mapbox', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.height].map(Math.round).join(); });
    const counts = () => p.evaluate(() => ({
      k: [...document.querySelectorAll('#p-deck .kleft')].map((b) => +b.textContent).join(''),
      pill: document.querySelector('#p-deck [data-left]').textContent.replace(/\s+/g, ' ').trim()
    }));
    let c = await counts();
    check(c.k === '222221' && /^11 left ?Ex 0\/5/.test(c.pill), `${tag} ${map} player: full deck counts ${c.k} "${c.pill}"`);
    await p.click('#p-deck [data-card="Lw"]'); await p.click('#p-skip');
    await p.click('#p-deck [data-card="Ew"]'); await p.click('#p-skip');
    c = await counts();
    check(c.k === '220221' && /^9 left ?Ex 1\/5/.test(c.pill) && await p.$eval('#p-deck .kleft:nth-child(1)', () => true).catch(() => true), `${tag} ${map} player: counts drop as cards are tapped ${c.k} "${c.pill}"`);
    check(await p.$$eval('#p-deck .kleft.out', (a) => a.length) === 1, `${tag} ${map} player: a used-up kind goes grey`);
    await p.click('#p-undo'); await p.click('#p-undo');
    c = await counts();
    check(c.k === '221221' && /^10 left ?Ex 0\/5/.test(c.pill), `${tag} ${map} player: Undo gives the card back ${c.k} "${c.pill}"`);
    await p.click('#p-deck [data-card="Ew"]'); await p.click('#p-skip');
    await p.click('#p-deck [data-left]');
    const tr = await p.evaluate(() => ({ open: !document.getElementById('p-tray').hidden, n: document.querySelectorAll('#p-tray .tcard').length, out: document.querySelectorAll('#p-tray .tcard.out').length, kc: document.querySelector('#p-tray .kcs').textContent }));
    const wname = await p.evaluate(() => window.Rails.DATA.shapeNames.w);
    check(tr.open && tr.n === 11 && tr.out === 2 && tr.kc.includes(wname + ' 0'), `${tag} ${map} player: the tray lists the 11 cards with ticks, ${wname} 0 left ${JSON.stringify(tr)}`);
    check(await visibleIn('#p-tray'), `${tag} ${map} player: the tray on screen`);
    const box1 = await p.$eval('#mapbox', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.height].map(Math.round).join(); });
    check(box0 === box1, `${tag} ${map} player: the counts and tray never move the map ${box0} ${box1}`);
    await shot('player-left-' + map); await fits(map + ' player left');
    await p.click('#p-deck [data-left]');
    await p.evaluate(() => window.RailsUI.save());
    await p.reload(); await p.waitForSelector('#v-home:not([hidden])'); await p.click('#b-cont'); await p.waitForSelector('#v-play:not([hidden])');
    c = await counts();
    check(c.k === '220221' && /^9 left ?Ex 1\/5/.test(c.pill), `${tag} ${map} player: a reload keeps the counts ${c.k}`);
    // the round ends (the 5th Express): the next round's counts start full
    for (const id of ['Ed', 'Ek', 'Eb', 'Ej']) { await p.click(`#p-deck [data-card="${id}"]`); if ((await G()).sheet.card) await p.click('#p-skip'); }
    await p.waitForSelector('#sheet.show'); await p.click('#sheet-go');
    c = await counts();
    check(c.k === '222221' && /^11 left ?Ex 0\/5/.test(c.pill), `${tag} ${map} player: a new round resets the counts ${c.k}`);
  }

  // ---- each world: its map, rule, Library, save and resume, final band ----
  for (const id of ['wilds', 'shores', 'realms', 'vale']) {
    await newGame(id, 'solo', 'orange');
    await p.waitForSelector('#v-play:not([hidden])');
    g = await G();
    const vb = await p.getAttribute('#map', 'viewBox');
    check(g.map === id && g.sheet.map === id && vb === '-0.7 -0.7 8.4 12.4', `${tag} ${id}: a tall 8 x 12 map (${vb})`);
    await play(6);
    const v = await p.evaluate((rid) => {
      const R = window.Rails, D = R.DATA, m = document.getElementById('mapbox').getBoundingClientRect(), b = [...document.querySelectorAll('#p-bonus .bn')];
      return { hub: document.getElementById('map').textContent.includes(D.names.K), rows: b.map((x) => x.querySelector('.bt').textContent), mapIn: m.top >= 0 && m.bottom <= innerHeight + 1, w: Math.round(m.width) };
    }, id);
    check(v.hub && v.rows.length === 3 && v.rows[2] === RULE[id], `${tag} ${id}: hub on the map, the rule row in the bonus panel ${v.rows.join('|')}`);
    check(v.mapIn && await visibleIn('#p-flip'), `${tag} ${id}: the whole map and Flip on screen (map ${v.w} px wide)`);
    await shot('world-' + id); await fits(id + ' play');
    if (id === 'shores') check(await p.$$eval('#map .bridge', (a) => a.length) === 3 && await p.$('#map .strait') !== null, `${tag} shores: the strait and 3 bridges drawn`);
    if (id === 'realms') check(await p.$$eval('#map .wall', (a) => a.length) === 6, `${tag} realms: the Rimewall drawn`);
    if (id === 'vale') {
      const st = await p.evaluate(() => ({ open: document.querySelectorAll('#map .stair.open').length, all: document.querySelectorAll('#map .stair').length, chip: document.getElementById('p-map').textContent, S: window.RailsUI.G.sheet.open }));
      check(st.all === 6 && st.open === 2 && st.S === 'sa' && st.chip.includes('Sun stairs'), `${tag} vale: round 1 Sun stairs open (fixed) ${JSON.stringify(st)}`);
    }
    await p.click('#b-menu'); await p.click('#m-lib'); await p.waitForSelector('#v-lib:not([hidden])');
    const lib = await p.evaluate(() => ({ names: [...document.querySelectorAll('#v-lib .key li b')].map((b) => b.textContent), text: document.getElementById('v-lib').textContent }));
    const lms = await p.evaluate(() => window.Rails.DATA.landmarks.map((m) => m.name));
    check(lib.names.includes(LIB[id]) && lms.every((n) => lib.text.includes(n)) && !lib.text.includes('KL Sentral'), `${tag} ${id}: Library has the rule and the 8 landmarks, no Malaysia words`);
    await p.screenshot({ path: path.join(t.OUT, 'library-' + id + '-' + tag + '.png'), fullPage: true }); await fits(id + ' library');
    await p.click('#lib-back'); await p.waitForSelector('#v-play:not([hidden])');
    // save and resume on the same map
    const n0 = (await G()).sheet.lines.reduce((a, L) => a + L.length, 0);
    await p.evaluate(() => window.RailsUI.save());
    await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
    check((await p.textContent('#cont-sub')).includes(await p.evaluate(() => window.Rails.DATA.name)), `${tag} ${id}: Continue names the map`);
    await p.click('#b-cont'); await p.waitForSelector('#v-play:not([hidden])');
    g = await G();
    check(g.map === id && g.sheet.lines.reduce((a, L) => a + L.length, 0) === n0, `${tag} ${id}: resume on the same map, same track`);
    await p.evaluate(() => {
      const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
      while (S.phase !== 'over') {
        while (S.phase === 'play') { R.hostFlip(H).forEach((c) => R.pick(S, c)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
        if (S.phase === 'roundEnd') { R.hostNextRound(H); R.nextRound(S, { open: H.open }); }
      }
      U.save(); U.renderPlay();
    });
    await p.waitForSelector('#v-end:not([hidden])');
    const end = await p.evaluate(() => ({ sub: document.getElementById('end-sub').textContent, vb: document.getElementById('end-map').getAttribute('viewBox'), total: +document.getElementById('end-total').textContent, band: window.Rails.band(+document.getElementById('end-total').textContent).name }));
    check(end.sub.startsWith(end.band) && end.vb === '-0.7 -0.7 8.4 12.4', `${tag} ${id}: final score ${end.total}, band "${end.band}" from this map's bands`);
    if (id === 'wilds') { await shot('final-wilds'); await fits('wilds final'); }
    await p.click('#end-home'); await p.waitForSelector('#v-home:not([hidden])');
  }

  // ---- Hollowmere Vale, random stairs: the host shows the set; a player taps the same (one tap) ----
  await newGame('vale', 'host', null, async () => { await p.click('[data-stairs="random"]'); });
  await p.waitForSelector('#v-host:not([hidden])');
  const hs = await p.evaluate(() => ({ txt: document.getElementById('h-map').textContent, open: window.RailsUI.G.host.open, mode: window.RailsUI.G.host.stairs }));
  check(hs.mode === 'random' && /Hollowmere Vale/.test(hs.txt) && hs.txt.includes({ sa: 'Sun', sb: 'Moon', sc: 'Star' }[hs.open] + ' stairs'), `${tag} vale host: map and stairs shown ${hs.txt}`);
  await shot('vale-host'); await fits('vale host');
  await newGame('vale', 'player', 'green', async () => { await p.click('[data-stairs="random"]'); });
  await p.waitForSelector('#v-play:not([hidden])');
  check(await p.$$eval('#p-map .stairb', (a) => a.length) === 3 && (await G()).sheet.open === null, `${tag} vale player: 3 stairs buttons, none open yet`);
  await shot('vale-player');
  await p.click('#p-map [data-set="sc"]');
  g = await G();
  check(g.sheet.open === 'sc' && (await p.$$eval('#map .stair.open', (a) => a.map((e) => e.getAttribute('data-set')))).every((x) => x === 'sc'), `${tag} vale player: one tap mirrors the host (Star)`);
  await p.click('#p-deck [data-card="Lj"]');
  const rs = await p.$$('#map .ring'); const bb = await rs[0].boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(60);
  if (await p.isVisible('#p-ok')) await p.click('#p-ok');
  check(await p.$$eval('#p-map .stairb', (a) => a.length) === 0 && (await p.textContent('#p-map')).includes('Star stairs'), `${tag} vale player: after the first stretch the stairs are set`);
  await fits('vale player');
  // back to Malaysia for the next screen size (a fresh context reads this setting too)
  await p.evaluate(() => { localStorage.removeItem('og.piprails.v1'); window.RailsUI.G = null; });
};
