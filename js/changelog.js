// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.210.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'Each world explains its rule', t: 'Pip Rails: each world card is taller and says how its rule works, with a small picture.' },
      { g: ['piprails'], t: 'Pip Rails: tap the ? bar on a world card for its full help: how it works, how it scores, and one example turn. Malaysia\'s explains the classic rules.' },
      { g: ['piprails'], t: 'Pip Rails: the 8 flyovers on each world are spread over the map, not bunched in one place. Sundered Shores had the worst bunch.' },
      { g: ['piprails'], t: 'Pip Rails: on a small phone, the host\'s Flip button stays on screen. The goals sit under it.' },
      { g: ['piprails'], t: 'Pip Rails: Pebble Wilds now says it plainly: arenas in a run count in any order, as they always did.' }
    ] },
    { version: 'v1.209.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'Lock your 6s', t: 'Pip Farm: a plot that shows a 6 is now locked till the next harvest. Chores skip it, so tend the others and chase more 6s. A small lock shows on it.' },
      { g: ['pipfarm'], t: 'Pip Farm: a 6 your chore rolls is kept, with a gold lock. In the next harvest it stays a 6 for the first 5 rolls.' },
      { g: ['pipfarm'], t: 'Pip Farm: the plots take less room, so the Scarecrow, the Rain barrel and its bucket stand bigger at the top of the field, and the Fence runs along the bottom.' },
      { g: ['pipfarm'], t: 'Pip Farm: when a guard stops an event you see it: crows fly off the Scarecrow, a mole bumps the Fence, the barrel splashes the field.' }
    ] },
    { version: 'v1.208.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'New: Solo quests', t: 'Pip Rails: Solo quests. Each world has 8, from easy to hard. Finish a Solo game to tick the ones you meet. They stay done.' },
      { g: ['piprails'], t: 'Pip Rails: pick a world in Solo to see Quests 5 / 8 on it. Tap Solo quests on this world for the list.' },
      { g: ['piprails'], t: 'Pip Rails: the final score lists the world\'s quests. A new tick pops, and a note names the quest.' },
      { g: ['piprails'], t: 'Pip Rails: each world has a quest for its own rule, like All roads to KL, Arena run of 4, Bridge builder, Through both gates and Stair climber.' }
    ] },
    { version: 'v1.207.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'A harvest every minute', t: 'Pip Farm: the dice no longer roll every few seconds. Once a minute a calm harvest comes in: it rolls your field many times and pays them all, as much as before. A ring shows when the next one comes.' },
      { g: ['pipfarm'], t: 'Pip Farm: the Auto-roller is now Harvest size. Each level adds rolls to the harvest, at the same prices. Your level and your pips stay the same.' },
      { g: ['pipfarm'], t: 'Pip Farm: tap a plot for a chore. Your farmer runs over, rolls that die and you get its pips. A tended plot pays 20% more in the next harvest, then rests 12 s while its watering can fills.' }
    ] },
    { version: 'v1.206.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'New: 4 worlds', t: 'Pip Rails: 4 new worlds, each with its own rule. Pebble Wilds: arenas in order. Sundered Shores: 3 bridges. Banner Realms: 2 gates in an ice wall. Hollowmere Vale: moving stairs.' },
      { g: ['piprails'], t: 'Pip Rails: New game has 3 steps. Swipe to pick this phone (Player, Host + Play, Solo, Host only), then the world, then your pencil. It remembers your last pick.' },
      { g: ['piprails'], t: 'Pip Rails: Hollowmere Vale stairs go Sun, Moon, Star, or pick Random stairs: the host shows them and players tap the same. Each world has its own Solo score bands.' },
      { g: ['piprails'], t: 'Pip Rails: this round\'s line is a big chip with its score. Flyover and junction points show under it: tap one to see it. Flyover badges now sit over the track.' },
      { g: ['piprails'], t: 'Pip Rails: a Player phone shows how many of each card are left this round. Tap the count to see all 11 cards.' }
    ] },
    { version: 'v1.205.4', date: '2026-12-26', items: [
      { g: ['nonogram', 'wordhunt', 'klondike'], np: 1, t: 'Checks only: the Nonogram, Word Hunt and Klondike speed tests count the work, so a busy machine no longer fails them. Nothing about play changed.' }
    ] },
    { version: 'v1.205.3', date: '2026-12-26', items: [
      { g: ['bugpath'], h: 'Tower limit and taps fixed', t: 'Bug Path Challenge: the tower limit counts only the towers you built. Candy Press cubes and bases do not count, so selling one tower frees a slot at once.' },
      { g: ['bugpath'], t: 'Bug Path: Build and Upgrade work on the first tap, even on a busy wave. Before, the menu could redraw under your finger, and the tap was lost.' }
    ] },
    { version: 'v1.205.2', date: '2026-12-25', items: [
      { g: ['pipswap'], h: 'Felt easier to see', t: 'Pip Swap: felt is easier to see under every button. A button on felt is a little smaller, so a ring of felt shows round it, and felt has a dark stitched edge. 2 layers of felt show a second stitch.' }
    ] },
    { version: 'v1.205.1', date: '2026-12-25', items: [
      { g: ['dice'], h: 'Sidestep and Barbs even', t: 'Pip Climb Archer: Sidestep, on the Short Bow tree, now has a 25% chance to Duck on a 4 shot, not 30%. It was a little ahead of Barbs; now the two are close.' }
    ] },
    { version: 'v1.205.0', date: '2026-12-25', items: [
      { g: ['pipfarm'], h: 'Your dice grow a farm', t: 'Pip Farm is a farm now. Each die sits in its own plot, and its crop grows with the face: a 1 is a sprout, a 6 a ripe pumpkin. Rich soil makes the soil darker.' },
      { g: ['pipfarm'], t: 'Pip Farm: crows land and peck, a mole peeks out, weeds sprout and a storm cloud rolls in. Tap the plot to stop them; a storm has a big Cover button. The time left shows on the plot.' },
      { g: ['pipfarm'], t: 'Pip Farm: the Scarecrow and Rain barrel stand by the field and grow with each level, and the Fence gets taller. The sky follows the time of day and the weather.' },
      { g: ['pipfarm'], t: 'Pip Farm: tap the Board, Barn, Stall or Mail in the yard to jump to Today, the Shop, the Seed stall or Trade. Pip Farm is light only now. Nothing else changes: same numbers, same save.' }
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
