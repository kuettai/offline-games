// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    ] },
    { version: 'v1.173.1', date: '2026-12-24', items: [
      'Bug Path: special build squares now sit by the road. On Chimney (Attic 4) the window lights moved next to the road, so a Lamp there reaches the bugs.',
      'Bug Path: the stove tops on Sink and the wind vents on Gutter Run, Slate Cross, Weather Vane and Storm Roof moved by a bend too.'
    ] },
    { version: 'v1.173.0', date: '2026-12-24', items: [
      'Pip Climb: more real choices on the map. Most rooms now lead to 2 rooms, and the 2 are different kinds.',
      'Pip Climb: each floor has a risky way, an elite with a chest right after it (its key opens the chest), and a safe way with a camp and no elite.',
      'Pip Climb: floor 1 never starts with 3 fights in a row.',
      'Pip Climb: a run you already started keeps its map. New runs get the new maps. On the new maps, elites have a bit more health.',
      'Pip Climb Archer: Nock adds half the die now, rounded up (a 6: +3). Nock+ adds 1 more.'
    ] },
    { version: 'v1.172.0', date: '2026-12-24', items: [
      'New game: Pip Flip (Card games). Push your luck with 2-4 players on one phone, or against Pip bots.',
      'Each go: Flip one card or Stay. A second card of a number you have is a Bust: 0 this round. Seven different numbers is a Seven row: +15, and the round ends for everyone.',
      'Action cards: Spare saves one bust, Gust makes a player flip 3 cards, Nap makes a player stay, Peek lets you take or bury the next card. +2 to +6 and \u00d72 are bonus cards: never a bust.',
      'Each seat is a person or an Easy, Medium or Hard bot. Names, play to 100, 150 or 200, and a bust chance chip are in New game. A game in progress is saved.'
    ] },
    { version: 'v1.171.0', date: '2026-12-24', items: [
      'Pip Climb: every ? room has a picture now. See the bone dice game, the rope bridge, the glowing toadstools and more.',
      'The pictures take the colours of your floor: grass, desert, volcano. The dark stair has one too.',
      'Each picture has a small moving part, like a swaying net. With reduced motion on, they stay still.'
    ] },
    { version: 'v1.170.0', date: '2026-12-24', items: [
      'Bug Path: worlds work like Plants vs. Zombies 2 now. Home opens on one world\u2019s map, with its 5 stages on one road: 1 at the top, the boss at the end.',
      'Bug Path: the next stage glows. Tap a stage and the kid walks there; a card shows the stage with a Play button.',
      'Bug Path: tap Worlds to swipe through all 6 worlds in order: Desk, Garden, Kitchen, Attic, Garage, Roof. A locked world says how many stars open it.'
    ] },
    { version: 'v1.169.2', date: '2026-12-24', items: [
      'Pip Climb Archer: Nock is the big shot now. Your next bow shot this turn deals the die more (a 6: +6). Nock+ adds 1.',
      'Pip Climb: a first fight with the Short Bow takes about 5 turns, not 12.',
      'Short Bow tree: Sidestep. A 4 shot has a 30% chance to Duck one hit of the next move. Barbs: a 1 or 2 shot has a 50% chance to add Corrode 1, and it stacks.',
      'Short Bow Spill Shot: a 6 spills into hits of 1 and 2 (was 1 and 3).'
    ] },
    { version: 'v1.169.1', date: '2026-12-23', items: [
      'Back is at the top now: on a game\u2019s Library, How to play, tree or stats page, the top-left button says Back and takes you to the game\u2019s start.',
      'Esc and your phone\u2019s back button do the same. On a game\u2019s start page the button is still Exit.',
      'Pip Climb: the On / Off switches in Your perks look like real switches now, with the part in use filled in.'
    ] },
    { version: 'v1.169.0', date: '2026-12-23', items: [
      'Bug Path: Home is a house now. Each world is a room: the Roof on top, then the Attic, the Desk, the Kitchen, the Garage and the Garden outside.',
      'Bug Path: a kid walks the house. Tap a stage to walk there, then tap it again to play. Stairs join the rooms.',
      'Bug Path: every stage still shows its stars, marks, star crumbs and challenge flag. Arrow keys walk the kid too, and Enter plays.'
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
