// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.138.0', date: '2026-12-20', items: [
      'New game: Pip Quest (Adventure). Pip, Peg and Brew walk through the house at night and fight dust pests.',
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
    ] },
    { version: 'v1.133.1', date: '2026-12-20', items: [
      'Bug Path: the Tower tree has two respecs. Respec one tower (or Common) gives back 70% of what that branch cost and keeps the rest; Respec all clears the whole tree, as before.'
    ] },
    { version: 'v1.133.0', date: '2026-12-20', items: [
      'Bug Path: three new support sides for the last upgrade. Ink Pot Ink Well: bugs it inks take +2 from every tower\u2019s hits.',
      'Bug Path: Mirror Lens: towers near it get +0.3 range. Honey Pot Bee Keeper: towers near it pay 15% less for upgrades.',
      'Bug Path: they replace Ink Pool, Focus Glass and Honey Trail. A tower you already took that side on gets the new one.'
    ] },
    { version: 'v1.132.3', date: '2026-12-19', items: [
      'Pip Climb: the Armsmaster gets 1, 2, 3 and 4 each turn again (after a reload it got 10 dice).',
      'Pip Climb: extra dice do nothing for the Armsmaster. Spare Throw turns its first 1 into a 4.'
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
