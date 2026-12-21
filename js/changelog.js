// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.148.0', date: '2026-12-21', items: [
      'Bug Path: the first time a stage has a special square (spilled ink, a stove top, a window and the rest), a small card says what it does. Once for each kind.',
      'Bug Path: tap a special road square, such as spilled ink or a stove ring, to see a short tip about it.',
      'Bug Path: on a special square, the build ring says what the tower you picked gets there, such as “Here: +25% fire rate”.'
    ] },
    { version: 'v1.147.1', date: '2026-12-21', items: [
      'Bug Path: Lamp sparks and Mirror bounces now hit flying bosses (the Moth Mother, the Hornet Queen) and Crane Flies in full. Ground bosses still take half.',
      'Bug Path: an inked bug cannot heal or be healed. The Ink Pot now stops Nurse Ants, the Hive Queen and the Roach King\'s Feast.',
      'Bug Path loadout: the Bosses chip is now Ground boss and Flyer boss. Flyers needs a tower that hits; Hidden counts a Pin; Healers count the Ink Pot and Flytrap.',
      'Bug Path fix: a bug can be held at most 5 s in any 10 s, so towers that only stop bugs can no longer hold one forever.'
    ] },
    { version: 'v1.147.0', date: '2026-12-21', items: [
      'Pip Parade: crown a Captain. On Home, tap a hero at level 3 or more under Party. Its blocks come a bit more often.',
      'Pip Parade: use 5 Captain blocks and a gold block drops into the lane. Tap it for the Captain\'s Ultimate. It takes a slot, never joins a chain and does not fill the charm.',
      'Pip Parade Ultimates: Tuff Iron Hug (stops a big attack fully, only while one winds up), Pip Thimble Charge, Nip Shadow Dance, Peg Clothesline, Zap Static Storm, Brew Full Pot.',
      'Pip Parade: 5 gold pips on the Captain\'s card show how close the gold block is. The Library shows every hero\'s Ultimate.'
    ] },
    { version: 'v1.146.0', date: '2026-12-21', items: [
      'Bug Path: a new Garden tower, the Factory (80 gold). Its toy soldiers stand at a flag on the road. Each one holds a ground bug and hits it, so your other towers get more shots.',
      'Bug Path Factory: bugs hit back, and a boss hits hard. A fallen soldier is back in 8 s, and all are back at each wave start. A held bug is not healed, and a held Nurse heals no one.',
      'Bug Path Factory: flying bugs, digging bugs and Hoppers get past, and a Rhino charge knocks a soldier over. Tap the Factory, then Move flag, to put the flag on another road square.',
      'Bug Path Factory: Drill Yard gives 3 soldiers. Last pick: Mixer spills Water, Ink or Oil on the road (pick it on the Mix row), or Candy Press drops mini Sugar Cubes. 5 tree rows.',
      'Bug Path: on Mole Hill, the banned Glue now says try the Factory. The Factory counts for fast bugs and healers on the loadout. It has a Library card.'
    ] },
    { version: 'v1.145.1', date: '2026-12-21', items: [
      'Bug Path: the Sniper now hits flying bugs too, so it can shoot the Moth Mother. It fires every 6 s (was 5). Sky Line: Pierce Shot hits flyers x1.5.',
      'Bug Path fix: Ink Pot blots, Pins, Tacks, pebbles and pepper now hit when they land, not when they leave the tower.',
      'Bug Path Library: the hit table says "can\u2019t hit" instead of a dash.'
    ] },
    { version: 'v1.145.0', date: '2026-12-21', items: [
      'Pip Parade: a Library. Every hero, foe, big hit, block and charm has a card, with the game\'s own numbers. Open it from Home, How to play or the pause menu.',
      'Pip Parade Library: hero cards show HP for each level and every skill for 1, 2 and 3 blocks. Big hits show the warning bar and the guard skills that cut them to a quarter.',
      'Pip Parade: things you have not met yet show as ? until a hero opens or a stage with that foe opens. Back from the pause menu returns to your paused fight.',
      'Pip Parade: How to play is now 6 short lines with pictures.'
    ] },
    { version: 'v1.144.2', date: '2026-12-21', items: [
      'Bug Path fix: a See Far Lamp no longer freezes flying bugs. A Moth in its light could get stuck at the top left where no tower could hit it, and the wave never ended.'
    ] },
    { version: 'v1.144.1', date: '2026-12-20', items: [
      'Bug Path: each Desk challenge now has a tower limit, 5 to 13 towers on the board at once. Bases do not count. Sell a tower to free a slot.',
      'Bug Path: the challenge sheet shows the limit, and the bar shows Towers 3/9 as you build. New plans and hints for all 5 challenges.'
    ] },
    { version: 'v1.144.0', date: '2026-12-20', items: [
      'Bug Path: deeper tower trees. Every tower has 5 rows (the Sugar Cube and the Honey Pot 4), and Common has 10. Rows 4 and 5 cost 50 and 80 crumbs; a full tree is 4190.',
      'Bug Path: row 4 gives each tower a new trick, row 5 a capstone that most often helps one fork side. Pin, Ink Pot, Glue, Lamp, Stamp and Common row 5 let you pick 1 of 3.',
      'Bug Path: new Common rows: Builder, Upgrader or Saver; Second Wind; Free Move (move a tower once a run) or Cheap Bases; Aim All or Spotter; Map Smart or Long Combos; Slow Start or Boss Bounty.',
      'Bug Path: Swarm marks are retuned for tower bans and the bigger trees. Stages keep their bug health.'
    ] },
    { version: 'v1.143.0', date: '2026-12-20', items: [
      'Bug Path: tower bans. Stages 2 and 3 of each world lock 1 of your towers, stages 4 and 5 lock 2. Stage 1 and Challenges have none.',
      'Bug Path: a locked tower shows a lock on the pick screen, and a box says why, with a tower to try instead (Stamp out? Try Glue: a glued boss takes +75%).',
      'Bug Path: bans start once you own 8 towers, and never take the last tower that answers a threat. A saved pick swaps a locked tower for its try tower.',
      'Bug Path: Glue now counts as a Bosses answer on the pick chips (not on Mole Hill: the Mole digs out). Some stages changed their bug health so they stay as hard as before.'
    ] }





  ];
  // 'v1.10.0' > 'v1.9.0': compare the numbers, not the text.
  function cmp(a, b) {
    var x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number);
    for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  var Changelog = { list: C, current: C[0].version, cmp: cmp };
  if (typeof module !== 'undefined' && module.exports) module.exports = Changelog;
  else root.Changelog = Changelog;
})(typeof window !== 'undefined' ? window : globalThis);
