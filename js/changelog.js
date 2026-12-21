// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.153.0', date: '2026-12-22', items: [
      'Pip Climb: the fight hint now sits just above your dice, so you always see it. On short phones the fight is compact: a full row of cards shows.',
      'Pip Climb: after a first win on a level, the next level is picked for you, with a Play level button. \'Level 1 is open\' shows only once.',
      'Pip Climb: the practice fight shows the 4 main icons, and its end screen is 3 short lines. A first loss says most first runs end at the first boss.',
      'Pip Climb: a Pause by your dice, Resume at the bottom, a \'Floor cleared, saved\' note after each boss. The foe\'s move keeps its name; Dazed everywhere.',
      'Pip Climb fixes: no artifact twice in one pick, the re-roll chip counts all re-rolls, How to play tables fit, a tapped map room stays, focus stays, 44 px taps.'
    ] },
    { version: 'v1.152.0', date: '2026-12-21', items: [
      'Bug Path: Pause now sits in the bottom bar with Start, on every phone. The speed button goes 1x, 2x, 3x.',
      'Bug Path: on short phones, a card on the board shows what is new before a wave. A lost stage now says which bug bit most and which towers stop it.',
      'Bug Path: Fill gaps on the tower pick swaps in a tower for a threat nothing answers. Restart stage pays crumbs like leaving does, and ban hints fit their tower.',
      'Bug Path: easier to read and play: unlit stars are outlines, Oiled and Wet look different, small text is bigger, and screen readers hear the square and lives lost.'
    ] },
    { version: 'v1.151.0', date: '2026-12-21', items: [
      'Bug Path: How to play is short now: the goal, building, upgrades, waves, lives and stars. A button opens the Library for every tower, bug and place.',
      'Bug Path: a new icon key says what each icon means, like the fist for damage and the clock for time between shots. It is in How to play and in a new Icons tab in the Library.',
      'Bug Path: each tower card in the Library has a What it does box.',
      'Bug Path fixes: the Start button says Wave 6 of 20 while a wave is on. The Library says Ink Well adds +2, as the game does. The moth tip is right again.',
      'Bug Path: two tree boxes got new names, Cheap Vine (Flytrap) and Last Drop (Honey Pot), so no two boxes share a name.'
    ] },
    { version: 'v1.150.0', date: '2026-12-21', items: [
      'Bug Path: a few Elites now come before the Roof, on stages 3-5 of a world. The Kitchen has some from wave 8, the Attic more from wave 7.',
      'Bug Path: the Garage brings Elites and Leaders from wave 6 (Paint Shelf from wave 11). Stage lines, world tags, the next-wave tip and the Library say where.',
      'Bug Path: the first Elite you meet gets a short note. Chimney and Car Bay changed their bug health so they stay as hard as before.'
    ] },
    { version: 'v1.149.0', date: '2026-12-21', items: [
      'Bug Path: new trouble bugs hit your towers. Stink Bugs cut range, Click Beetles jam a tower, Termites gnaw a level off, Bombardiers spray when they die.',
      'Bug Path: from its world on, 2 of each trouble bug walk with every boss. At most a third of your towers stop at once, and a freed tower is safe for 2 s.',
      'Bug Path: the tower card says what a bug does to it. New kit chips and the Library show what beats each one.'
    ] },
    { version: 'v1.148.1', date: '2026-12-21', items: [
      'Bug Path Challenges: from a set wave on, bugs and waves pay less gold (for example from wave 12, 20%). The winning plans now end with under 300 gold to spare, not up to 1,900.',
      'Bug Path Challenges: the challenge card shows when the gold drops, and the game tells you when that wave starts.'
    ] },
    { version: 'v1.148.0', date: '2026-12-21', items: [
      'Bug Path: the first time a stage has a special square (spilled ink, a stove top, a window and the rest), a small card says what it does. Once for each kind.',
      'Bug Path: tap a special road square, such as spilled ink or a stove ring, to see a short tip about it.',
      'Bug Path: on a special square, the build ring says what the tower you picked gets there, such as “Here: +25% fire rate”.'
    ] },
    { version: 'v1.147.1', date: '2026-12-21', items: [
      'Bug Path: Lamp sparks and Mirror bounces now hit flying bosses (the Moth Mother, the Hornet Queen) and Crane Flies in full. Ground bosses still take half.',
      'Bug Path: an inked bug cannot heal or be healed. The Ink Pot now stops Nurse Ants, the Hive Queen and the Roach King\'s Feast.',
      'Bug Path loadout: the Bosses chip is now Ground boss and Flyer boss. Flyers needs a tower that hits; Hidden counts a Pin; Healers count the Ink Pot and Flytrap.',
      'Bug Path fix: a bug can be held at most 5 s in any 10 s, so towers that only stop bugs can no longer hold one forever.'
    ] },
    { version: 'v1.147.0', date: '2026-12-21', items: [
      'Pip Parade: crown a Captain. On Home, tap a hero at level 3 or more under Party. Its blocks come a bit more often.',
      'Pip Parade: use 5 Captain blocks and a gold block drops into the lane. Tap it for the Captain\'s Ultimate. It takes a slot, never joins a chain and does not fill the charm.',
      'Pip Parade Ultimates: Tuff Iron Hug (stops a big attack fully, only while one winds up), Pip Thimble Charge, Nip Shadow Dance, Peg Clothesline, Zap Static Storm, Brew Full Pot.',
      'Pip Parade: 5 gold pips on the Captain\'s card show how close the gold block is. The Library shows every hero\'s Ultimate.'
    ] },
    { version: 'v1.146.0', date: '2026-12-21', items: [
      'Bug Path: a new Garden tower, the Factory (80 gold). Its toy soldiers stand at a flag on the road. Each one holds a ground bug and hits it, so your other towers get more shots.',
      'Bug Path Factory: bugs hit back, and a boss hits hard. A fallen soldier is back in 8 s, and all are back at each wave start. A held bug is not healed, and a held Nurse heals no one.',
      'Bug Path Factory: flying bugs, digging bugs and Hoppers get past, and a Rhino charge knocks a soldier over. Tap the Factory, then Move flag, to put the flag on another road square.',
      'Bug Path Factory: Drill Yard gives 3 soldiers. Last pick: Mixer spills Water, Ink or Oil on the road (pick it on the Mix row), or Candy Press drops mini Sugar Cubes. 5 tree rows.',
      'Bug Path: on Mole Hill, the banned Glue now says try the Factory. The Factory counts for fast bugs and healers on the loadout. It has a Library card.'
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
