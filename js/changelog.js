// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    ] },
    { version: 'v1.175.1', date: '2026-12-24', items: [
      'Pip Parade: star counts were wrong after the worlds update, so stars and stage wins start again.',
      'Pip Parade: worlds you had reached stay open at their first stage.',
      'Pip Parade: your heroes, levels, gear, dust, party and Captain are kept. A note says so once.'
    ] },
    { version: 'v1.175.0', date: '2026-12-24', items: [
      'Pip Parade: the 5 rooms are 5 worlds now, 5 stages each (1.1 to 5.5). Stage 5 is the world\u2019s own boss, each with its own trick.',
      'Pip Parade: each world asks a question; your party is the answer. Tin Cans shrug off Physical (bring Zap), Jam Jars shrug off Spell. Peg hits the back row harder.',
      'Pip Parade: Burn and Grime hurt every second, Wet slows, Daze stops a hero. Brew cleans them, so does the Warm Bottle. A shield adds a bit of resist.',
      'Pip Parade: 7 world gear. The Oven Mitt, Shower Cap, Rubber Boot and Dust Mask give the party resist. Bench heroes get half XP; heroes go up to level 7.',
      'Pip Parade: your stars carry over. A room you had won counts for all 5 stages of its world.'
    ] },
    { version: 'v1.174.0', date: '2026-12-24', items: [
      'New game: Pip Swirl (Adventure). Drag one orb around the board: every orb it passes swaps with it. Let go, and every line of 3 or more pops. Each set is a combo, and the combo makes every hit bigger.',
      'Your 4 heroes hit for the sets of their own kind. Ember beats Leaf, Leaf beats Wave, Wave beats Ember; Sun and Moon beat each other. Heart sets heal. Foes strike when their dial reaches 0.',
      'Timer 5 s starts at your first swap. Calm (no clock, 20 steps) and Tap path (tap the cells, then Go) are there too, and the keyboard works.',
      '15 heroes to earn, never rolled. Each has a leader skill and a board skill. Pick a team of 4; the first one leads.',
      '8 stages drop shards; first clears give heroes and Crests. Build 8 places with shards: 4 Trials, the Straight Maze, a Notice Board of quests, a weekly Moon Gate and Boss Rush.'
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
