// Pip Rails e2e (v1.209.0): each world card says How it works (a picture and 3 lines), and its (?) bar opens the
// world's help sheet (how it works, how it scores, one example turn) without picking the world. No words cut off.
// Called by e2e-piprails-setup.js on the world step, once a screen size.
'use strict';

module.exports = async function whelp(p, t) {
  const { tag, check, shot, fits } = t;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const NAMES = ['my', 'wilds', 'shores', 'realms', 'vale'];
  // every text part inside its box: no sideways overflow, no part past the card's edges
  const clipped = (sel) => p.evaluate((s) => {
    const bad = [];
    document.querySelectorAll(s).forEach((box) => {
      const b = box.getBoundingClientRect();
      box.querySelectorAll('b, small, li, p, h2, h3, .whow-l, .whow-h, .whelp, .mchip').forEach((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width) return;
        if (r.left < b.left - 1 || r.right > b.right + 1 || e.scrollWidth > e.clientWidth + 1) bad.push(e.textContent.slice(0, 30));
      });
    });
    return bad;
  }, sel);
  for (let k = 0; k < NAMES.length; k++) {
    const id = NAMES[k];
    await p.click(`#st-map .car-dot[data-dot="${k}"]`); await sleep(60);
    const card = `#car-map .car-slide[data-k="${k}"] .wcard`;
    const c = await p.evaluate((s) => {
      const w = document.querySelector(s), h = w.querySelector('.whelp').getBoundingClientRect();
      return { lines: w.querySelectorAll('.whow .whow-l').length, pic: !!w.querySelector('.whow svg.rpic[aria-label]'), help: Math.min(h.width, h.height),
        inBtn: !!w.querySelector('.banner .whelp'), tall: w.getBoundingClientRect().height };
    }, card);
    check(c.lines === 3 && c.pic && c.help >= 44 && !c.inBtn && c.tall >= 200, `${tag} world help ${id}: How it works (3 lines, a picture), a 44 px (?) bar outside the banner, card ${Math.round(c.tall)} px tall`);
    const cut = await clipped(card);
    check(cut.length === 0, `${tag} world help ${id}: no words cut off on the card ${cut.join(' | ')}`);
    await p.click(card + ' .whelp');
    await p.waitForSelector('#whelp.show');
    const h = await p.evaluate(() => ({ h: document.getElementById('whelp-h').textContent, parts: [...document.querySelectorAll('#whelp-body h3')].map((e) => e.textContent).join('|'),
      ex: !!document.querySelector('#whelp-body .hl-ex svg.rpic'), body: document.getElementById('whelp-body').textContent, step: !document.getElementById('st-map').hidden,
      focus: document.activeElement && document.activeElement.id }));
    check(h.parts === 'How it works|How it scores|One example turn' && h.ex && h.step && h.focus === 'whelp-x', `${tag} world help ${id}: the sheet "${h.h}" has 3 parts and a picture; the world is not picked`);
    if (id === 'my') check(['Flyover', 'Junctions', 'Jalan-Jalan', 'Simpang', 'Landmarks'].every((w) => h.body.includes(w)), `${tag} world help: Malaysia's sheet explains the classic rules`);
    if (id === 'shores') check(/\+5/.test(h.body) && h.body.includes('Freeport'), `${tag} world help: Sundered Shores' sheet gives the bridge toll and Freeport`);
    const cut2 = await clipped('#whelp .hlbox');
    check(cut2.length === 0, `${tag} world help ${id}: no words cut off on the sheet ${cut2.join(' | ')}`);
    if (id === 'my' || id === 'shores') await shot('world-help-' + id);
    if (k % 2) await p.keyboard.press('Escape'); else await p.click('#whelp-x');
    await sleep(40);
    const back = await p.evaluate(() => ({ open: document.getElementById('whelp').classList.contains('show'), f: document.activeElement && document.activeElement.classList.contains('whelp') }));
    check(!back.open && back.f, `${tag} world help ${id}: ${k % 2 ? 'Esc' : 'Close'} shuts it and gives focus back to the (?) bar`);
  }
  await fits('world help');
};
