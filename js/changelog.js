// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.196.0', date: '2026-12-25', items: [
      'Pip Swirl: Swirl Rush, an extra you can turn on in camp. Combos past 3 fill a meter; when it is full, tap groups of 3+ orbs for a bonus on your next drag.',
      'Pip Swirl: Swirl Rush is off unless you turn it on, and nothing changes when it is off. No clock gives 6 calm taps; with reduced motion, On is No clock.'
    ] },
    { version: 'v1.195.0', date: '2026-12-25', items: [
      'Pip Parade: the Laundry Chute opens after 3.5 The Tub. Climb 10 floors a day. Each day some heroes sit out, so every hero gets its turn to shine. New floors give dust.',
      'Pip Parade: Keepsakes. A shelf of 12 little trophies for odd things you do, and one secret. Just for fun: no stats.',
      'Pip Parade: if the page closes between two Gauntlet bosses, your run waits on Home. Go on, or take the dust so far.'
    ] },
    { version: 'v1.194.0', date: '2026-12-24', items: [
      'Pip Parade: Hard stages. Beat a world\'s boss to open its Hard side: stronger foes, sooner big hits, and a Mousetrap in every wave that bites back at a 3-chain.',
      'Pip Parade: the Gauntlet opens after the Dust King. Four Hard bosses in a row; your party keeps its HP. After each one, go on or take the dust so far. Lose, and that run\'s dust is gone.',
      'Pip Parade: the Stairs and the Attic stages before their bosses are more even now: about 3 in 4 wins for a party at the level you usually have there.'
    ] },
    { version: 'v1.193.1', date: '2026-12-25', items: [
      'Pip Swap: level 3.17 (Jar mix) gives 26 moves, not 24, so it is fair again with the new way buttons drop in. Your stars stay.'
    ] },
    { version: 'v1.193.0', date: '2026-12-25', items: [
      'Pip Swap: 3 new worlds, 60 new levels. World 5, the Embroidery Hoop: run the gold thread from the pin to its form. Lint, knots and mildew on the path stop it.',
      'Pip Swap: World 6, the Pincushion: swipe the needle onto a button next to it, one step a move, and walk it to the pincushion. Buttons stop on the needle.',
      'Pip Swap: World 7, the Dye Pot: blue buttons and blasts dye the indigo cloth. Combo orders ask you to swap two specials together.',
      'Pip Swap: each new world starts with an easy level and a tip. How to play has the new pieces.'
    ] },
    { version: 'v1.192.0', date: '2026-12-25', items: [
      'Pip Swirl: Bloom. A hero at Lv 3 can Bloom to Lv 4: pay 30 shards of its kind and 2 Crests, then win its Bloom fight alone.',
      'Pip Swirl: a Bloomed hero keeps its Lv 3 numbers and adds one passive, like Brine\u2019s Hold Fast: once a fight, a knockout hit leaves 1 HP.',
      'Pip Swirl: small messages at the bottom no longer block a tap on a button under them.'
    ] },
    { version: 'v1.191.1', date: '2026-12-25', items: [
      'Bug Path, Sea Battle, Kingdoms, Shape Area and the home page load in smaller parts. Nothing about play changed.'
    ] },
    { version: 'v1.191.0', date: '2026-12-25', items: [
      'Pip Swirl: Duo moves. Two partners side by side with both skills ready (like Cinder + Coalby): tap the star between their cards. Both skills fire, plus a bonus.',
      'Pip Swirl: every hero is Fur, Wing or Hardy. 3 of one kin on the team turn on a kin bond: Warm Coats, Flock or Hard Hides.',
      'Number puzzles: a speed check in the tests no longer fails when the computer is busy. The puzzles stay the same.'
    ] },
    { version: 'v1.190.0', date: '2026-12-24', items: [
      'Pip Parade: 4 new charms, one from each of the first four bosses: Pillow Fort, Ice Cube, Bath Salts and the Wind-up Key. A locked charm says which boss opens it.',
      'Pip Parade: Tricks. A hero at level 5 fills 8 silver pips from its blocks, then a silver block drops in: its skill as a 3-chain with the bonus.',
      'Pip Parade: 9 levels now, and they come a little slower, so later worlds still ask for the right party. Your heroes keep their levels. The Top Step and the Dust Throne hit a bit harder.',
      'Pip Parade: hero and Captain names no longer get cut on a small phone.'
    ] },
    { version: 'v1.189.0', date: '2026-12-25', items: [
      'Pip Farm: farm events while you play: crows, a mole, weeds or a storm. Tap the plot (or the button) before time runs out. Nothing happens while you are away; turn them off in How to play.',
      'Pip Farm: a storm can flatten one die a day. Rebuild it at half price. Guards (Scarecrow, Fence, Rain barrel) stop some events for you.',
      'Pip Farm: the seed bag holds 60. Extra seeds, acorns and diary stamps make Gold seeds for perks at the Seed stall. Old farms keep every seed.',
      'Pip Farm: Today has 3 small quests a day, a reroll, a chest and a diary stamp. Each day has weather, and there are 6 new goals.',
      'Pip Farm Trade: the first trade of the day costs 100M; each more that day costs 5 times the one before. So you choose which games get a gift.'
    ] },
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
