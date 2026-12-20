// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.140.0', date: '2026-12-20', items: [
      'Bug Path: Challenges on the 5 Desk stages. Get 3 stars and own the towers, then win with 6 set towers, 180 gold and no tree.',
      'Bug Path: a challenge win gives a silver flag (+20 crumbs); a win with all 20 lives a gold flag (+20 more). Flags show on Home.',
      'Bug Path: stuck? Tap Hint to see a step of a plan that wins, as a faded tower on its square. 2 hints, then 1 more after each lost try.'
    ] },
    { version: 'v1.139.0', date: '2026-12-20', items: [
      'Bug Path: Glue, Sprinkler, Fan, Rain Barrel and Sugar Cube cost about 25% less, Candle and Mirror about 15% less, upgrades too.',
      'Bug Path: from the Garden on, later waves send 2 groups at once in one pack. The next-wave list marks it with a red bracket and TOGETHER.',
      'Bug Path: a glued boss takes 75% more from every hit. The Stamp hits twice as hard but half as often, so swarms of small bugs get past it.',
      'Bug Path: stage health tuned for the new rules.'
    ] },
    { version: 'v1.138.1', date: '2026-12-20', items: [
      'Bug Path: Pin Triple Shot: 1 damage per needle, was 2.'
    ] },
    { version: 'v1.138.0', date: '2026-12-20', items: [
      'New game: Pip Parade (Adventure). Pip, Peg and Brew walk through the house at night and fight dust pests.',
      'Blocks in each hero\'s colour slide into a lane. Tap one for a small skill, or a chain of 2 or 3 same-colour blocks for a bigger one. Use it now or wait.',
      'Pick a charm (Night Light or Warm Bottle) that fills as you use blocks. Five stages, stars for each, and the Dust King waits in the Attic.'
    ] },
    { version: 'v1.137.2', date: '2026-12-20', items: [
      'Pip Climb: more icon text. The foe\u2019s next move, the foe die sheet and the Up and But rows of a pact in the hero tree now show icons. Tap the next move to read it in full.'
    ] },
    { version: 'v1.137.1', date: '2026-12-20', items: [
      'Pip Climb: more icon text. A card\u2019s quest, weapon mod and notch lines, Long Trap, the Magic Quiver rows, Shift Step, the Magician\u2019s zones and quest done notes now show icons too.',
      'Pip Climb: Long Trap\u2019s card in a fight now shows the right Dazed number. Library pact rows and the gear list fit the screen on small phones.'
    ] },
    { version: 'v1.137.0', date: '2026-12-20', items: [
      'Pip Climb: Icon text. Cards, rewards, artifacts, pacts, the tree and the Library show short icon lines; a die with ? is the die you put there.',
      'Pip Climb: the long text is still there: tap or hold, or switch Icon text off on Pause.',
      'Pip Climb: Weak on a foe is now called Dazed (its hits deal 30% less). Weak is only yours.',
      'Pip Climb: later Spiked Shield dice in a turn block 1 each (they did nothing). Text fixes: Hot Torch, Lucky Roll, Clear Mind II, the Owl path.'
    ] },
    { version: 'v1.136.0', date: '2026-12-19', items: [
      'Bug Path: the tower-pick screen shows this stage’s threats as chips: Flyers, Shells, Hidden, Fast, Healers, Bosses. A chip turns green when one of your picks answers it.',
      'Bug Path: Hidden counts only a Lamp or the Magnifier base. Each chip says how many of those bugs come.'
    ] },
    { version: 'v1.135.0', date: '2026-12-19', items: [
      'Bug Path: upgrades, forks, tree boxes and the build ring say what changes in short lines with small icons. Hold a line for half a second to read the full sentence.',
      'Bug Path Library: a new Bases tab with a short loop for each base, a range preview on each tower card (and in the Tower tree), and shorter tab names.',
      'Bug Path: the respec buttons show the Crumbs you get back.'
    ] },
    { version: 'v1.134.0', date: '2026-12-19', items: [
      'Pip Climb Armsmaster: each form\u2019s + and ++ now grows its own thing, not +3 to every hit. Sword+ is ready again once a cycle, Dual Swords+ hits three times, Jolt++ can stun once a fight.',
      'Pip Climb Armsmaster: tempered Crossbow, Tower Shield, Fire Sword and Acid Bow take more values, so fewer misfires.',
      'Pip Climb Armsmaster: 12 health (was 13), to keep it hard to win without the hero tree.'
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
