// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.183.0', date: '2026-12-24', items: [
      'Pip Flip: Table view for 2 players. Lay the phone flat between you: the far side turns to face its player, the right way up.',
      'Pip Flip: in Table view each of you has your own Flip and Stay. Only the player whose go it is can tap, and that side says Your go.',
      'Pip Flip: pick Same side or Table in New game, or tap Table view during a game. Your pick is kept. The round box shows for both of you.'
    ] },
    { version: 'v1.182.0', date: '2026-12-24', items: [
      'Bug Path: coloured bugs. Red bugs take a quarter from fire, yellow bugs a quarter from lightning, and blue bugs never get wet. Each has a small badge, and the next-wave list shows it.',
      'Bug Path: many stages now have a theme, like flyers, shields, hidden bugs or one colour. Late waves bring Elites of that kind. The stage card names the theme.',
      'Bug Path: Pond Edge, Trunk Room, Car Bay and Skylight have two roads far apart, so one tower cannot guard both.',
      'Bug Path: 7 challenges now use your tree rows for their towers. Lose once, and the sheet shows the row that helps, with a free Use it switch.',
      'Bug Path: new tree picks Dry Bolt (Storm Rod) and White Heat (Torch), and Fire and Lightning filters on Pick your towers.'
    ] },
    { version: 'v1.181.0', date: '2026-12-24', items: [
      'Pip Swap: 2 new worlds, 40 new levels. The Button Jar brings orders (make Zips or Snaps), double knots and mildew that grows. The Tailor\u2019s Bench brings bobbins that count down and needle eyes.',
      'Pip Swap: swipe a Zip or Snap any way and it fires, even with no line. It costs one move.',
      'Pip Swap: stars now come from the moves you have left when you meet the goal. The level card shows them, like 2 stars: 4 left, 3 stars: 8 left. Your stars from before stay.',
      'Pip Swap: a new map. Pick a world from the cards, then a level on its road. Each world teaches its own things, one easy level first.',
      'Pip Swap: How to play lists all 6 combos, and the hint shows a combo when one is ready. Levels were tuned for a real player, not a perfect one.'
    ] },
    { version: 'v1.179.0', date: '2026-12-24', items: [
      'Pip Swirl: the Library and each hero card show Lv 1, Lv 2 and Lv 3 side by side: skill turns, leader skill and cost. Your level is marked, with the next cost.',
      'Pip Swirl: team skills. Some heroes help each other, like Ember + Wave (Steam: +1 s drag) or Sun + Moon (Twilight: a 5+ combo turn counts 1 more). 9 in all, up to 2 on.',
      'Pip Swirl: your team skills show on the team screen and the stage card. The Library has a Teams page with all of them.'
    ] },
    { version: 'v1.178.2', date: '2026-12-24', items: [
      'Pip Swirl: stages 2 to 7 are easier. Foes have less HP, so fights are shorter. You do not need huge combos: 2 or 3 sets a drag is enough early on.',
      'Pip Swirl: Sun Peak, the last stage, is still a real test. Bring the heroes you earned, or plan longer drags.',
      'Pip Swirl: each foe shows its HP number on its bar, and the dials are bigger. A stage card says what its foes are weak to, like Weak to: Leaf.',
      'Pip Swirl: lost a fight? The card gives you one tip for next time.',
      'Pip Swirl: Moon Gate Big Sets week: foes have a quarter of their HP now. The Trials, Straight Maze, Moon Gate and Boss Rush are a bit easier too.'
    ] },
    { version: 'v1.178.1', date: '2026-12-24', items: [
      'Pip Climb balance: the Bear\u2019s boost deals 3 more on an attack card, not 5. Block cards still block 4 more. Bear- is the same (2 and 2).'
    ] },
    { version: 'v1.178.0', date: '2026-12-24', items: [
      'New game: Pip Swap (Quick play). Swap two sewing buttons side by side to make 3 in a line. 40 levels in 2 worlds, and a Daily level.',
      'Make specials: 4 in a line is a Zip (clears its row or column), an L or T is a Snap (3 \u00d7 3), 5 in a line is a Spool (clears one kind). Swap two specials for a combo.',
      'Goals: score, collect, felt, thimbles, lint and knots. Moves left at the end turn into Zips. Stars at the score marks.',
      'No lives and no timers: Again is free. A hint glows after 5 seconds (Hints on the map turns it off). Play by touch, mouse or keys.'
    ] },
    { version: 'v1.177.0', date: '2026-12-24', items: [
      'New game: Pip Burrow (Adventure, next to Pip Climb). Walk a pencil maze in first person, room by room, and map it as you go.',
      'Find the key to open the gold door, climb down the ladder, and beat the Gloom at the exit on floor 2. The same maze code is the same maze.',
      'Fights are one die roll at a time: the face lights on the foe\u2019s strip. Back off and come back later, but a red MUST foe blocks the door.',
      'Strange rooms: the compass spins, dark rooms you feel your way through, a room that turns, one-way flaps, map scraps and a Pile Up dice nook to 21.',
      'Buy a Club, a Pot Lid, a Blade and a Clover at the Mole\u2019s stall. Mark the map with your own crosses, question marks and walls, and tap a room to travel.'
    ] },
    { version: 'v1.176.0', date: '2026-12-24', items: [
      'Bug Path: a filter on Pick your towers. Tap a tag like Slow, Flyers, Bosses or Shells to see only the towers that have it.',
      'Bug Path: tap 2 tags to find towers with both, like Slow + Flyers (Fan, Rain Barrel) or Bosses + Flyers (Sniper, Storm Rod). Clear shows all again.',
      'Bug Path: each tower card shows its tags as small icons, so you learn what each tower is good at.'
    ] },
    { version: 'v1.175.2', date: '2026-12-24', items: [
      'Pip Parade: the world pick fills your screen now. All 5 worlds show at once, with their boss, stars, next stage and today\u2019s loot.',
      'Pip Parade: your party and Captain sit on top. Tap them to change the team.',
      'Pip Parade: one big Play button starts your next stage. A fight in progress shows Continue there instead.'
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
