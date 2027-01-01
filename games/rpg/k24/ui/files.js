// Pip Knights24 ui: this folder's files in page order (node only). The owner line keeps it current;
// tests/logic-k24-contract.test.js checks play.html loads exactly these, in this order.
// Shared helpers first (registry, names, state, page helpers), then one file per screen (art / fx before the screen).
'use strict';
module.exports = ['screens.js', 'names.js', 'state.js', 'core.js', 'flow.js', 'faces.js',
  'fight5-art.js', 'fight5-fx.js', 'fight5-demo.js', 'fight5-menu.js', 'fight5.js', 'board-art.js', 'board.js', 'dungeon.js', 'town-looks.js', 'town-layouts.js', 'town.js', 'castle-art.js', 'castle.js', 'rooms.js', 'smithy.js', 'runehall.js', 'bonds.js', 'seatboard.js', 'duel-art.js', 'duel.js', 'cuts.js', 'void-enter.js', 'muster.js', 'menus.js', 'book.js', 'order.js',
  'walk-looks.js', 'walk-tiles.js', 'walk-props.js', 'walk-props2.js', 'walk-view.js', 'walk.js'];
