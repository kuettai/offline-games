// Pip Star Crew sims: a player who uses element-resist gear (gear `resist`). Off unless STAR_RESIST=1, so the
// plain sims stay the same. On: at each shop the crew first buys the resist pieces on sale (one of each when it can pay,
// a second with 100 gold to spare), wears every resist piece it holds (one a slot, on the hero whose slot item is weakest, when it keeps
// 70% of that item's ATK + DEF + HP/3), and the
// boss-only checks dress every hero in the resist pieces that fit that chapter's boss.
// Run: STAR_RESIST=1 node tools/rpg-star-ch5-sim.js 200
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const ON = !!process.env.STAR_RESIST;
// The pieces a player would wear for each chapter's boss (its element moves).
const BOSS = { 2: ['sandscarf'], 3: ['c3_kelpwrap'], 4: ['c3_eelcharm'], 5: ['c5_heatcoat', 'c5_warmstone'], 6: ['c6_insulsuit', 'c3_eelcharm'] };
const score = (D, id) => { const g = id && D.gear[id]; return g ? (g.atk || 0) + (g.def || 0) + (g.hp || 0) / 3 : -1; };

function buy(D, st, sid) {
  if (!ON) return;
  D.shops[sid].stock.filter((id) => D.gear[id] && D.gear[id].resist).forEach((id) => {
    const have = st.bag.filter((x) => x === id).length + st.party.filter((h) => st.heroes[h].gear[D.gear[id].slot] === id).length;
    for (let k = have; k < 2 && st.gold >= RPG.price(D, id) + (k ? 100 : 0); k++) RPG.buy(D, st, id);
  });
}
function wear(D, st) {
  if (!ON) return;
  for (let i = st.bag.length - 1; i >= 0; i--) {
    const id = st.bag[i], g = D.gear[id];
    if (!g || !g.resist) continue;
    const who = st.party.filter((h) => { const cur = st.heroes[h].gear[g.slot]; return !RPG.isGuest(st, h) && RPG.canWear(D, h, id) && !((D.gear[cur] || {}).resist) && score(D, id) >= 0.7 * score(D, cur); })
      .sort((a, b) => score(D, st.heroes[a].gear[g.slot]) - score(D, st.heroes[b].gear[g.slot]))[0];
    if (who) RPG.equip(D, st, who, i);
  }
}
function dress(D, st, ch) {
  if (!ON) return;
  (BOSS[ch] || []).forEach((id) => st.party.forEach((h) => { if (!RPG.isGuest(st, h) && RPG.canWear(D, h, id)) st.heroes[h].gear[D.gear[id].slot] = id; }));
}
module.exports = { ON, buy, wear, dress };
