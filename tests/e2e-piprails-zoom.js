// Browser checks for Pip Rails' Zoom and valid-move pop (v1.211.3), on all 5 maps: while a card is active the
// reachable stops pop (one .pop and one .ring a stop) and the rest fades; Zoom shows only the action (the ends and
// the reachable stops), follows the line, keeps taps right (Normal preview + Confirm, Quick one tap), a drag pans and
// places nothing, the pick survives a reload, a second tap shows the whole map. Called by tests/e2e-piprails.js once a
// screen size; at 390x844 it also runs at 402x874 (iPhone 17 Pro).
// v1.291 (review RAIL-1): zoomed, every ring is 44 px or more (the view is capped; at the cap an open end and
// a stop it reaches stay in view).
'use strict';
const path = require('path');
const Pick = require('./e2e-piprails-pick');

module.exports = async function zoom(p, t) {
  const { check, fits, G, sleep, OUT } = t;
  async function newGame(map) {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#v-setup:not([hidden])');
    await Pick.role(p, 'solo'); await Pick.world(p, map);
    await p.click('[data-pen="blue"]');
    await p.click('[data-goals="off"]');
    await p.click('#b-start');
    await p.waitForSelector('#v-play:not([hidden])');
  }
  // flip until a card with a move is in play (skip a card with none)
  async function card() {
    for (let i = 0; i < 12; i++) {
      const s = await p.evaluate(() => { const S = window.RailsUI.G.sheet; return { card: !!S.card, n: window.Rails.moves(S).length, ph: S.phase }; });
      if (s.ph !== 'play') return false;
      if (s.card && s.n) return true;
      if (s.card) await p.click('#p-skip'); else await p.click('#p-flip');
    }
    return false;
  }
  const segs = async () => (await G()).sheet.lines.reduce((a, L) => a + L.length, 0);
  // the view, the whole map's box, and whether every end and reachable stop is inside the view
  const view = () => p.evaluate(() => {
    const R = window.Rails, S = window.RailsUI.G.sheet, svg = document.getElementById('map'), v = svg.getAttribute('viewBox').split(' ').map(Number);
    const ids = R.ends(S).concat(R.moves(S).map((m) => m.to)), r = svg.getBoundingClientRect();
    const isIn = (id) => { const s = R.MAP.stops[id]; return s.x >= v[0] && s.x <= v[0] + v[2] && s.y >= v[1] && s.y <= v[1] + v[3]; };
    // v1.291 (RAIL-1): zoomed, rings are 44 px or more, so the board's scale is at least 45 px per 0.84 map units; at
    // that cap the action may be wider than the view: then the line's open ends are in it and a pan shows the rest.
    const capped = Math.min(r.width / v[2], r.height / v[3]) * 0.84 <= 45.05, ms = R.moves(S);
    const inside = ids.every(isIn) || (capped && ms.some((m) => isIn(m.from) && isIn(m.to)));
    // a ring's own width on screen, before its pop (the pop draws it 1.15-1.24 times as big)
    const k = svg.getScreenCTM().a, ring = [...svg.querySelectorAll('circle.ring')].reduce((m, e) => Math.min(m, e.r.baseVal.value * 2 * k), 1e9);
    return { v, full: window.RailsUI.viewBox(), inside, capped, ring, w: Math.round(r.width), h: Math.round(r.height), on: document.getElementById('p-zoom').getAttribute('aria-pressed') };
  });
  // tap the first ring whose middle is on the board (a pan may have moved some off it)
  async function tapRing(soft) {
    const b = await p.evaluate(() => {
      const m = document.getElementById('map').getBoundingClientRect();
      return [...document.querySelectorAll('#map .ring')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })
        .find((r) => r.x + r.width / 2 > m.left + 4 && r.x + r.width / 2 < m.right - 4 && r.y + r.height / 2 > m.top + 4 && r.y + r.height / 2 < m.bottom - 4);
    });
    if (!b) { if (!soft) check(false, 'a ring on the board to tap'); return false; }
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await sleep(60);
    await Pick.fromFirst(p);
    return true;
  }

  async function pass(tag) {
    const shot = (n) => p.screenshot({ path: path.join(OUT, n + '-' + tag + '.png') });
    for (const map of Pick.MAPS) {
      await newGame(map);
      await p.evaluate(() => { window.RailsUI.set.zoom = false; window.RailsUI.setClick('normal'); });
      check(await card(), `${tag} ${map}: a card with moves`);
      // pop and fade
      const pop = await p.evaluate(() => {
        const R = window.Rails, S = window.RailsUI.G.sheet, svg = document.getElementById('map'), n = new Set(R.moves(S).map((m) => m.to)).size;
        const st = getComputedStyle(svg.querySelector('.stops')), pp = svg.querySelector('.pop');
        return { act: svg.classList.contains('act'), pops: svg.querySelectorAll('.pop').length, rings: svg.querySelectorAll('.ring').length, n, op: +st.opacity, big: pp && getComputedStyle(pp).transform !== 'none' };
      });
      check(pop.act && pop.pops === pop.n && pop.rings === pop.n && pop.op > 0.3 && pop.op < 0.5 && pop.big, `${tag} ${map}: reachable stops pop, the rest fades ${JSON.stringify(pop)}`);
      if (map === 'wilds') await shot('pop-' + map);
      const v0 = await view();
      check(v0.on === 'false' && v0.v.join() === v0.full.join(), `${tag} ${map}: the whole map before Zoom`);
      await p.click('#p-zoom'); await sleep(400);
      const v1 = await view();
      check(v1.on === 'true' && v1.v[2] * v1.v[3] < 0.8 * v1.full[2] * v1.full[3] && v1.inside, `${tag} ${map}: Zoom shows the action ${JSON.stringify(v1.v.map((n) => +n.toFixed(2)))}`);
      check(v1.ring >= 44, `${tag} ${map}: zoomed, every ring is ${v1.ring.toFixed(1)} px or more (>= 44, review RAIL-1)`);
      if (map !== 'my') check(Math.abs(v1.h - v0.h) <= 2 && v1.w >= v0.w, `${tag} ${map}: the zoomed board keeps its height, takes the width ${v0.w}x${v0.h} -> ${v1.w}x${v1.h}`);
      await shot('zoom-' + map); await fits(map + ' zoom');
      // Normal Click: a tap previews, Confirm places; the view follows
      const n0 = await segs();
      await tapRing();
      check(await p.isVisible('#p-ok') && await segs() === n0, `${tag} ${map} zoomed: a tap previews`);
      if (map === 'shores') await shot('zoom-preview-' + map);
      await p.click('#p-ok');
      check(await segs() === n0 + 1, `${tag} ${map} zoomed: Confirm places it`);
      if (await card()) {
        await sleep(400);
        const v2 = await view();
        check(v2.inside && v2.ring >= 44, `${tag} ${map} zoomed: the view follows the line, rings ${v2.ring.toFixed(1)} px`);
        // a drag pans and places nothing (when the action needs the whole map there is nowhere to pan)
        const room = v2.v[2] * v2.v[3] < 0.95 * v2.full[2] * v2.full[3];
        const b = await p.$eval('#map', (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
        const n1 = await segs();
        // drag towards the side with room to pan (a drag right shows more of the left)
        const dx = v2.v[0] > v2.full[0] + 0.3 ? 1 : -1, dy = v2.v[1] > v2.full[1] + 0.3 ? 1 : -1;
        await p.mouse.move(b[0], b[1]); await p.mouse.down(); await p.mouse.move(b[0] + 30 * dx, b[1] + 25 * dy, { steps: 4 }); await p.mouse.move(b[0] + 60 * dx, b[1] + 50 * dy, { steps: 4 }); await p.mouse.up();
        await sleep(80);
        const v3 = await view();
        check((!room || v3.v[0] !== v2.v[0] || v3.v[1] !== v2.v[1]) && await segs() === n1 && !(await p.isVisible('#p-ok')), `${tag} ${map} zoomed: a drag pans, nothing placed`);
        // half way back, so some rings are on the board again
        await p.mouse.move(b[0] + 60 * dx, b[1] + 50 * dy); await p.mouse.down(); await p.mouse.move(b[0] + 45 * dx, b[1] + 38 * dy, { steps: 3 }); await p.mouse.move(b[0] + 30 * dx, b[1] + 25 * dy, { steps: 3 }); await p.mouse.up();
        await sleep(80);
        // Quick Click: one tap places, still right when zoomed and panned
        await p.evaluate(() => window.RailsUI.setClick('quick'));
        await sleep(400);
        // panned so far that no ring is on the board: Zoom off and on again centres on the action
        if (!(await tapRing(true))) { await p.click('#p-zoom'); await p.click('#p-zoom'); await sleep(400); await tapRing(); }
        check(await segs() === n1 + 1, `${tag} ${map} zoomed: Quick Click places in one tap`);
        await p.evaluate(() => window.RailsUI.setClick('normal'));
      }
      // the pick survives a reload; a second tap shows the whole map
      await p.evaluate(() => window.RailsUI.save());
      await p.reload(); await p.waitForSelector('#v-home:not([hidden])'); await p.click('#b-cont'); await p.waitForSelector('#v-play:not([hidden])');
      check((await view()).on === 'true', `${tag} ${map}: Zoom is kept after a reload`);
      await p.click('#p-zoom'); await sleep(400);
      const v4 = await view();
      check(v4.on === 'false' && v4.v.join() === v4.full.join(), `${tag} ${map}: a second tap shows the whole map`);
    }
    await p.evaluate(() => { localStorage.removeItem('og.piprails.v1'); window.RailsUI.set.zoom = false; window.RailsUI.saveSet(); window.RailsUI.G = null; });
    await p.reload();
  }

  await pass(t.tag);
  if (t.tag === '390x844') {
    await p.setViewportSize({ width: 402, height: 874 });
    const s0 = t.tag;
    t.tag = '402x874';
    await pass('402x874');
    t.tag = s0;
    await p.setViewportSize({ width: 390, height: 844 });
  }
};
