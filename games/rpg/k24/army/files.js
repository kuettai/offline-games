// Pip Knights24 army: this folder's files in page order (node only). The owner line keeps it current;
// tests/logic-k24-contract.test.js checks play.html loads exactly these, in this order.
// Data (ids-more, roles, powers, battles-*), rules (army, army-ai), then browser-only ui (fx, map, burst, prep, battle).
'use strict';
module.exports = ['ids-more.js', 'roles.js', 'powers.js', 'battles-ch3.js', 'battles-late.js', 'army.js', 'army-ai.js',
  'ui-fx.js', 'ui-map.js', 'ui-burst.js', 'ui-prep.js', 'ui-battle.js'];
