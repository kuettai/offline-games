// Pip Rails e2e: New game in 3 steps. This phone is (a carousel of 4 banners: Player, Host + Play, Solo, Host only),
// then the world (a carousel, Malaysia first), then the pencil. Swipe, arrows, dots and keys; screen-reader words;
// 44 px targets; the last pick is remembered; each role reaches its screen. Called by e2e-piprails-worlds.js.
'use strict';
const Pick = require('./e2e-piprails-pick');

module.exports = async function setup(p, t) {
  const { tag, check, shot, fits } = t;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cur = (car) => p.evaluate((c) => { const d = document.querySelector('#' + c + ' + .car-dots [aria-current="true"]'); return d ? +d.getAttribute('data-dot') : -1; }, car);
  async function open() {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#st-role:not([hidden])');
  }
  async function swipe(car, dx) {
    const b = await p.$eval('#' + car + ' .car-view', (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 3]; });
    await p.mouse.move(b[0], b[1]); await p.mouse.down();
    for (let k = 1; k <= 6; k++) await p.mouse.move(b[0] + dx * k / 6, b[1]);
    await p.mouse.up(); await sleep(60);
  }

  await open();
  // the order and the words
  const r = await p.evaluate(() => {
    const car = document.getElementById('car-role'), sl = [...car.querySelectorAll('.car-slide')];
    return { role: car.getAttribute('role'), rd: car.getAttribute('aria-roledescription'), lab: car.getAttribute('aria-labelledby'),
      ids: sl.map((s) => s.querySelector('[data-role]').getAttribute('data-role')).join(), names: sl.map((s) => s.querySelector('.bt b').textContent).join('|'),
      sd: sl.every((s) => s.getAttribute('aria-roledescription') === 'slide' && /^\d of 4: /.test(s.getAttribute('aria-label'))), art: sl.every((s) => s.querySelector('svg.rart')) };
  });
  check(r.ids === 'player,hostplay,solo,host' && r.names === 'Player|Host + Play|Solo|Host only', `${tag} setup: 4 banners in order ${r.names}`);
  check(r.role === 'region' && r.rd === 'carousel' && r.lab === 'role-h' && r.sd && r.art, `${tag} setup: carousel words for screen readers, each banner with art`);
  // 44 px targets, the banner fits
  const sz = await p.evaluate(() => {
    const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return Math.min(b.width, b.height); });
    const ban = document.querySelector('#car-role .car-slide[aria-hidden="false"] .banner').getBoundingClientRect();
    return { min: Math.min(...q('#st-role .car-prev, #st-role .car-next, #st-role .car-dot, #b-role')), fit: ban.left >= 0 && ban.right <= innerWidth && ban.bottom <= innerHeight + 1 };
  });
  check(sz.min >= 44 && sz.fit, `${tag} setup: 44 px targets (${sz.min}), the banner on screen`);
  await shot('setup-role'); await fits('setup role');
  // arrows, keys, swipe, dots
  await p.click('#st-role .car-dot[data-dot="0"]');
  check(await cur('car-role') === 0 && await p.isDisabled('#car-role .car-prev'), `${tag} setup: a dot goes to Player; no Back arrow on the first`);
  await p.click('#car-role .car-next');
  check(await cur('car-role') === 1 && (await p.textContent('#b-role')) === 'Choose: Host + Play', `${tag} setup: the arrow goes to Host + Play`);
  await sleep(80);
  check(/^Host \+ Play, 2 of 4$/.test(await p.textContent('#car-say')), `${tag} setup: the change is announced "${await p.textContent('#car-say')}"`);
  await p.focus('#car-role'); await p.keyboard.press('ArrowRight');
  check(await cur('car-role') === 2, `${tag} setup: the right arrow key goes to Solo`);
  await p.keyboard.press('ArrowLeft');
  check(await cur('car-role') === 1, `${tag} setup: the left arrow key goes back`);
  await swipe('car-role', -120);
  check(await cur('car-role') === 2, `${tag} setup: a swipe left goes to Solo`);
  await swipe('car-role', 120);
  check(await cur('car-role') === 1, `${tag} setup: a swipe right goes back`);
  check(await p.$('#st-map:not([hidden])') === null, `${tag} setup: a swipe does not pick`);
  const tr = await p.evaluate(() => getComputedStyle(document.querySelector('#car-role .car-track')).transform);
  check(/matrix/.test(tr), `${tag} setup: the track slides (${tr})`);
  // a tap on the banner picks it, then the world
  await p.click('#car-role .car-slide[aria-hidden="false"] .banner');
  await p.waitForSelector('#st-map:not([hidden])');
  check((await p.textContent('#map-same')).includes('tell the table'), `${tag} setup: Host + Play picks the world for the table`);
  const m = await p.evaluate(() => [...document.querySelectorAll('#car-map .car-slide [data-map]')].map((b) => b.getAttribute('data-map') + ':' + !!b.querySelector('.wthumb svg')).join());
  check(m === 'my:true,wilds:true,shores:true,realms:true,vale:true', `${tag} setup: 5 world banners, Malaysia first, each with a mini map ${m}`);
  await p.click('#st-map .car-dot[data-dot="4"]');
  check(await p.isVisible('#stairs-pick') && (await p.getAttribute('[data-stairs="fixed"]', 'aria-pressed')) === 'true', `${tag} setup: Vale shows the stairs choice, fixed by default`);
  await shot('setup-world'); await fits('setup world');
  await require('./e2e-piprails-whelp')(p, t);
  await p.click('#st-map .car-dot[data-dot="0"]');
  check(await p.isHidden('#stairs-pick'), `${tag} setup: no stairs choice on Malaysia`);
  await p.click('#b-map'); await p.waitForSelector('#st-pen:not([hidden])');
  check((await p.textContent('#picked')).includes('Host + Play') && (await p.textContent('#picked')).includes('Malaysia') && await p.isVisible('#pens'), `${tag} setup: then the pencil, with the picks shown`);
  await shot('setup-pencil'); await fits('setup pencil');
  await p.click('#b-pen-back'); await p.waitForSelector('#st-map:not([hidden])');
  await p.click('#b-map-back'); await p.waitForSelector('#st-role:not([hidden])');
  check(await cur('car-role') === 1, `${tag} setup: Back keeps the pick`);

  // each role reaches its screen; the last pick is remembered
  const SCREEN = { player: '#v-play:not([hidden]) #p-deck:not([hidden])', hostplay: '#v-play:not([hidden]) #p-strip:not([hidden])', solo: '#v-play:not([hidden]) #p-strip:not([hidden])', host: '#v-host:not([hidden])' };
  for (const id of Pick.ROLES) {
    if (!(await p.isVisible('#st-role'))) await open();
    await Pick.role(p, id);
    if (id === 'player') check((await p.textContent('#map-same')) === 'Use the same world and map (Day or Night) as the host.', `${tag} setup: Player is told to use the host's world and map`);
    await Pick.world(p, 'wilds');
    if (id !== 'host') await p.click('[data-pen="orange"]');
    await p.click('[data-goals="off"]');
    await p.click('#b-start');
    await p.waitForSelector(SCREEN[id]);
    const g = await p.evaluate(() => ({ role: window.RailsUI.G.role, map: window.RailsUI.G.map, set: window.RailsUI.set }));
    check(g.role === id && g.map === 'wilds' && g.set.role === id, `${tag} setup: ${id} reaches its screen on Pebble Wilds`);
    if (id === 'host') check((await p.textContent('#h-map')).includes('World: Pebble Wilds') && (await p.textContent('#h-map')).includes('Arena runs'), `${tag} setup: the host shows the world name and badge`);
    await open();
    check(await cur('car-role') === Pick.ROLES.indexOf(id), `${tag} setup: the last pick (${id}) is remembered`);
  }
  await p.reload(); await p.waitForSelector('#v-home:not([hidden])'); await open();
  check(await cur('car-role') === 3, `${tag} setup: the last pick is remembered after a reload`);
  await p.click('#b-role'); await p.waitForSelector('#st-map:not([hidden])');
  check(await cur('car-map') === 1, `${tag} setup: the last world is remembered`);
  // reduced motion: no slide
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.click('#car-map .car-next');
  check((await p.$eval('#car-map .car-track', (e) => getComputedStyle(e).transitionDuration)) === '0s', `${tag} setup: no slide with reduced motion`);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.goto(p.url()); await p.waitForSelector('#v-home:not([hidden])');
};
