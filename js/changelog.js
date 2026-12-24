// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    { version: 'v1.188.1', date: '2026-12-24', items: [
      'Pip Climb loads in smaller parts. Nothing about play changed.'
    ] },
    { version: 'v1.188.0', date: '2026-12-24', items: [
      'Pip Swirl: Long Climb, a new place to build after Sun Peak. Once a day: 20 waves of random foes, each a bit harder. Every 5th wave heals 30%.',
      'Pip Swirl: leave the climb any time and keep what you earned: +3 shards every 5 waves, +1 Crest for all 20. A new climb each day.',
      'Pip Swirl: lost a fight twice in a row? A friend offers help. Only the friend\u2019s leader skill joins; stars and drops stay the same.'
    ] },
    { version: 'v1.187.0', date: '2026-12-24', items: [
      'Pip Parade: Relay. After a 3-chain, tap another hero: its blocks hit one size bigger. One block fires as two, two fire as three with the bonus. A bar over the lane and a glow show it for 3 seconds.',
      'Pip Parade: a small clock by each foe with a big hit shows when it comes. Peg Shot and Volley, Zap Frost and Nip Trip push it back.',
      'Pip Parade: Errands. Up to 3 small goals on the world screen, like Win 2.3 with Zap or Fire 3 Relays. Take a done one for XP to a hero or dust. Each world has a 3-step errand that leads to its boss.',
      'Pip Parade: the Hallway is easier for a first-time player. The Warm Bottle heals 40 and shields 20 (was 60 and 30). The Spring Lord hits a little less often. Your stars stay.'
    ] },
    { version: 'v1.186.1', date: '2026-12-24', items: [
      'Checks only: the Pip Farm Trade test now uses today\u2019s Pip Parade save. Gifts to Pip Parade always worked; nothing in the games changed.'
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
