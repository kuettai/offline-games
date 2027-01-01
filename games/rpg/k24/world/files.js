// Pip Knights24 world: this folder's files in page order (node only). The owner line keeps it current;
// tests/logic-k24-contract.test.js checks play.html loads exactly these, in this order.
// ids-more.js first (new ids), then the rules (world.js) and the room shapes, then the data per chapter.
// check.js is node only (the world check the tests run); it is not a page file.
'use strict';
module.exports = ['world.js', 'roadrules.js', 'dg-rooms.js', 'ch1.js', 'ch2.js', 'ch3.js', 'ch4.js', 'ch5.js', 'ch6.js', 'ch7.js', 'ch8.js', 'ch9.js',
  'void.js', 'landmap.js', 'night.js', 'dg-ch1-3.js', 'dg-ch4-9.js', 'dgmap.js',
  'walk.js', 'walk-dg.js', 'walk-towns.js', 'walk-towns2.js'];
