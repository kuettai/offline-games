// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.185.0', date: '2026-12-24', items: [
      'Pip Swirl: smart aim. With no foe tapped, your heroes hit a foe they can beat, else the next one to strike. Tap a foe to aim yourself; tap it again for smart aim.',
      'Pip Swirl: a red cracked heart and a red HP bar warn you when the next strikes can knock your team out.',
      'Pip Swirl: a set of 5 or more leaves a Gleam orb. A Gleam counts as 2 orbs in a set.',
      'Pip Swirl: win a stage with 3 stars to open its Steep path: tougher foes and a trick foe. 4 new foes: Burr Beetle, Prism Crab, Foam Frog and Tick Cricket.',
      'Pip Swirl: Brook (stage 2) is easier with only the 3 start heroes.'
    ] },
    { version: 'v1.184.0', date: '2026-12-24', items: [
      'Pip Swap: items! The first one is +3 Moves. Tap it by the goals in a level, or use it when you run out of moves to keep going.',
      'Pip Swap: moves from an item never count for stars, so stars still come from the level\u2019s own moves. Your saved stars never go down. Items are for levels, not the Daily.',
      'Pip Farm: a new Trade. 100M pips sends one +3 Moves to Pip Swap, once a day. Pip Swap shows your bag on the level card.'
    ] },
    { version: 'v1.183.3', date: '2026-12-24', items: [
      'Bug Path: the Worlds back button and the marks chip on Home are a little bigger, so they are easy to tap.'
    ] },
    { version: 'v1.183.2', date: '2026-12-24', items: [
      'Pip Swap: level 1.9 (Spool it) is fair now. It asks for 22 green, not 30, and gives 15 moves, not 13. Green drops as often as every other colour.',
      'Pip Swap: World 1 is easier for a first-time player. Its levels give more moves. No goal asks for more than about 1.5 of a colour a move. Your stars stay.'
    ] },
    { version: 'v1.183.1', date: '2026-12-24', items: [
      'Pip Parade: the world screen is calmer. Labels no longer sit on the cards, a stop shows its number and stars, and loot is a small gift.',
      'Pip Parade: the Captain row shows once a hero can be Captain. On a turned phone the world name shows and Start sits at the top.'
    ] },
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
