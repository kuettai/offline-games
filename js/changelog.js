// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.168.2', date: '2026-12-23', items: [
      'Pip Climb: a fight now fits your screen. All your gear shows without scrolling, on small phones and with the phone on its side.',
      'Pip Climb: one Pause button in a fight, at the top as on the map. Exit to menu is in Pause now.',
      'Pip Climb: long tips under your gear wrap in full and never scroll.'
    ] },
    { version: 'v1.168.1', date: '2026-12-23', items: [
      'Pip Climb balance: the Short Bow always deals at least 1. A 1 or 2 now hits for 1, not 0. Only Weak or a foe\u2019s guard can still take a shot to 0.'
    ] },
    { version: 'v1.168.0', date: '2026-12-23', items: [
      'Pip Climb: switch a hero tree off for your runs. In Your perks on the start screen, Common, your class and your subclass each have an On/Off switch.',
      'Pip Climb: a tree that is off keeps its boxes (no refund). Your next runs start without them, so you can play a harder run or test a build.',
      'Pip Climb: a run with a tree off shows a dashed tag, like Off: Class, and earns the same Pips, XP and quests. Your progress counts wins with a tree off.'
    ] },
    { version: 'v1.167.0', date: '2026-12-23', items: [
      'Pip Farm: Trade. 100M pips buys a small gift in another game: 5 Pips in Pip Climb, 5 crumbs in Bug Path or 2 dust in Pip Parade.',
      'Pip Farm: each game takes 1 trade a day. The gift waits until you open that game, then a note says it arrived.'
    ] },
    { version: 'v1.166.0', date: '2026-12-23', items: [
      'Pip Climb: each fight stands in its floor\u2019s place: grass on floor 1, dunes on floor 2, a volcano on floor 3, a gold cave on the secret floor.',
      'Pip Climb: boss fights get a darker sky and a flag.',
      'Pip Climb: small things move behind the foe: leaves, sand, embers or gold glints. They stand still with Fight speed Off or when your phone asks for less motion.',
      'Pip Climb: a hit freezes the foe for a blink; the bigger the hit, the longer. The foe\u2019s next-move chip flashes just before it hits you. Blocked and hurt numbers no longer overlap.',
      'Pip Climb: a bow card shows the extras its next shot gets (+4 this shot: Opening Shot +2, Nock +2), and the hit line says why it dealt more.'
    ] },
    { version: 'v1.165.0', date: '2026-12-23', items: [
      'Bug Path: each world has its own page round the board: rulers on the Desk, grass in the Garden, tiles in the Kitchen, webs in the Attic, pegboard in the Garage, sky on the Roof.',
      'Bug Path: board squares fit their world: graph paper, mown lawn, glazed tiles, planks, concrete slabs, slates. Only squares you can build on show the grid.',
      'Bug Path: the road looks like a road: a paper strip, a dirt trail, a runner, a rug, a painted lane, crawl boards. The Roof gutter looks like a gutter.',
      'Bug Path: small things move on the board: dust in lamp light, leaf shadows, steam, clouds. They stay calm at 3x, stop on Pause and stand still when your phone asks for less motion.',
      'Bug Path: every boss stage has its own look, from a red-pen test sheet on the Desk to a storm on the Roof. The Garage floor no longer has dark stains that looked like oil.'
    ] },
    { version: 'v1.164.0', date: '2026-12-23', items: [
      'Pip Parade: each room has its own look: wallpaper and a sconce in the Hallway, tiles and a kettle in the Kitchen, a tub in the Bathroom, a staircase on the Stairs, rafters and a bulb in the Attic.',
      'Pip Parade: small things move: dust in the lamp light, steam, bubbles, a swaying bulb. They stand still when your phone asks for less motion.',
      'Pip Parade: each wave stands in a new spot of the room, and the walk scrolls there. A hit shakes the room less than the fighters.',
      'Pip Parade: when the Dust King\u2019s wave comes, the Attic goes dark, the moon hides and dust rolls in. His hits shake the room harder.'
    ] },
    { version: 'v1.163.0', date: '2026-12-23', items: [
      'Pip Parade: gear. Each hero has a Tool and a Trinket slot. 22 items: Common (a circle), Rare (a diamond) and Epic (a star).',
      'Pip Parade: each stage\u2019s first win of the day always drops gear; 3 stars and the Attic drop better. Later wins that day give +1 XP.',
      'Pip Parade: Epic Tools change one hero\u2019s skill, like Bash stunning on a 2-chain. A party wears 1 Epic.',
      'Pip Parade: a double melts into dust; dust makes an item +1 and +2. Tap a slot on Home to wear, compare and see your bag. The Library has a Gear tab.'
    ] },
    { version: 'v1.162.0', date: '2026-12-23', items: [
      'Pip Parade: the fight feels like a fight. A hero winds up and runs in, and the number shows when the hit lands.',
      'Pip Parade: each hero moves in their own way. Pip dashes, Tuff leaps, Nip blinks behind the foe, Peg shoots an arrow, Zap throws a bolt, Brew hops and sends a bubble.',
      'Pip Parade: a 2-chain or 3-chain hits harder to see: a longer freeze on the hit, a bigger knock-back, a gold glow and a shake.',
      'Pip Parade: foes flinch every time you hit them, and they lean back before they hit you. The Dust King grows, gathers dust and dims the room before a Dust Storm.',
      'Pip Parade: HP bars leave a pale trail so you can see how much a hit took. Auto hits are small and quiet, so your taps stand out. Reduced motion shows each hit as one still.'
    ] },
    { version: 'v1.161.1', date: '2026-12-22', items: [
      'Pip Climb balance: the Long Bow\u2019s first die deals 1 less, so a shot of 6, 1, 1 deals 7.',
      'Pip Climb: Crossbow tree. Second Bolt\u2019s 2nd bolt deals 10 less (was 8). Pinning Bolt leaves the foe Dazed 1 on the 1st bolt each turn, not on every bolt.',
      'Pip Climb: Spiked Shield. Each foe hit your Thorns meet uses up 4 of them, so Thorns hit back once or twice a move, not on every hit.'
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
