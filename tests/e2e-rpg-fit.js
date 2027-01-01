// Test helper (dev-only): the RPG fight fits a short phone (CODE-STRUCTURE 7, night review F1). On a new game with
// 4 heroes (RPG.join), the first dungeon's boss fight, page at the top: GO, Repeat, Clear and every move button
// (moves row, Steps row) end on screen, no move button sits under the GO row, the point at each button's centre is
// that button (a tap lands on it), no sideways scroll, and the first-fight tip (when there is one) covers none of the
// foe art. Then a late round (round 5, two heroes Down, the active hero with three statuses): the same, and the
// party cards keep their height. Used by e2e-rpg-ribbon.js and e2e-rpg-star.js.
function measure() {
  const box = (e) => e.getBoundingClientRect(), vh = innerHeight;
  const go = box(document.getElementById('fg-go')), goRow = box(document.querySelector('.fg-go'));
  const rowEls = ['fg-go', 'fg-repeat', 'fg-reset'].map((id) => document.getElementById(id));
  const moveEls = [...document.querySelectorAll('[data-scr="fight"] .fg-acts button, [data-scr="fight"] .fg-steps button')];
  const hit = (e) => { const r = box(e), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); };
  const tip = document.getElementById('fg-learn'), tr = tip && box(tip);
  const cover = tip ? [...document.querySelectorAll('#fg-stage .fg-foe > svg')].map(box).filter((f) => Math.min(f.bottom, tr.bottom) - Math.max(f.top, tr.top) > 1 && Math.min(f.right, tr.right) - Math.max(f.left, tr.left) > 1).length : 0;
  return {
    party: RPGUI.S.party.length, vh, go: Math.round(go.bottom), moves: moveEls.length,
    off: rowEls.concat(moveEls).map(box).filter((r) => r.bottom > vh + 0.5 || r.top < 0).length,
    under: moveEls.map(box).filter((r) => r.bottom > goRow.top + 0.5).length,
    missed: rowEls.concat(moveEls).filter((e) => !hit(e)).length,
    cards: Math.round(box(document.querySelector('.fg-party')).height),
    side: document.documentElement.scrollWidth > innerWidth + 1, tip: !!tip, cover,
  };
}
async function fightFit(page) {
  await page.evaluate(() => {
    const S = RPGUI.S, D = RPGUI.D;
    Object.keys(D.heroes).filter((id) => !S.party.includes(id)).slice(0, 4 - S.party.length).forEach((id) => RPG.join(D, S, id, false));
    const dg = Object.keys(D.dungeons)[0], R = D.dungeons[dg].rooms.find((r) => r.boss);
    RPGUI.fight(R.boss.group, { kind: 'boss', after: R.boss.after }, D.dungeons[dg].bg);
  });
  await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
  await page.evaluate(() => scrollTo(0, 0));
  const first = await page.evaluate(measure);
  // a late round: heroes 2 and 3 Down, hero 1 (who picks first) with three statuses
  await page.evaluate(() => {
    const S = RPGUI.S, D = RPGUI.D, b = S.fight.b, P = S.party;
    S.flags = S.flags || {}; S.flags.tipKnots = true; S.fight.tipShut = true;
    [P[1], P[2]].forEach((h) => { S.heroes[h].hp = 0; S.heroes[h].down = true; });
    const st = Object.keys(D.status);
    b.hs[P[0]] = Object.assign(b.hs[P[0]] || {}, { [st[0]]: 2, [st[1]]: 2, half: 2, cut: 3 });
    b.round = 5;
    RPGUI.screens.fight.show();
  });
  await page.waitForSelector('[data-scr="fight"][data-ready="1"]');
  await page.evaluate(() => scrollTo(0, 0));
  const late = await page.evaluate(measure);
  return Object.assign(first, { late });
}
module.exports = { fightFit };
