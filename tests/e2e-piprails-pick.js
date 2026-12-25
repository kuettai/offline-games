// Pip Rails e2e helpers for New game's 3 steps: pick a phone role, then a world, in their carousels (a dot, then Choose).
'use strict';
const ROLES = ['player', 'hostplay', 'solo', 'host'];
const MAPS = ['my', 'wilds', 'shores', 'realms', 'vale'];
async function role(p, id) {
  await p.waitForSelector('#st-role:not([hidden])');
  await p.click(`#st-role .car-dot[data-dot="${ROLES.indexOf(id)}"]`);
  await p.click('#b-role');
  await p.waitForSelector('#st-map:not([hidden])');
}
async function world(p, id, extra) {
  await p.waitForSelector('#st-map:not([hidden])');
  await p.click(`#st-map .car-dot[data-dot="${MAPS.indexOf(id)}"]`);
  if (extra) await extra();
  await p.click('#b-map');
  await p.waitForSelector('#st-pen:not([hidden])');
}
module.exports = { role, world, ROLES, MAPS };
