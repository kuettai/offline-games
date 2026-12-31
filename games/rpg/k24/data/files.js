// Pip Knights24 data: this folder's files in page order (node only). The owner line keeps it current;
// tests/logic-k24-contract.test.js checks play.html loads exactly these, in this order.
// ids-more first (new ids), heroes before gear (armor.who reads heroes), foe files before mats (mats.from reads drops).
'use strict';
module.exports = ['ids-more.js', 'heroes.js', 'weapons.js', 'items.js', 'gear.js', 'runes.js', 'unites.js', 'shops.js',
  'foes-ch1.js', 'foes-ch2.js', 'foes-ch3.js', 'foes-ch4.js', 'foes-ch5.js', 'foes-ch6.js', 'foes-ch7.js', 'foes-ch8.js',
  'foes-ch9.js', 'foes-void.js', 'mats.js'];
