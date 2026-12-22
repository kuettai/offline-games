// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.161.0', date: '2026-12-22', items: [
      'Pip Climb balance: weak cards are worth a pick now. Bomb 15, Net 4-6, Buckler +1 block, Whetstone adds 2, Shake Off heals 2, Coal Spill deals 2, and more.',
      'Pip Climb: artifacts. Rabbit Foot lifts your first die every turn, Lantern\'s Torch burns 1 more, Gold Tooth gives 40% more gold, Mana Pearl keeps 7 mana, Pocket Acorn keeps 6 pips.',
      'Pip Climb: notches. Lift makes a 1, 2 or 3 count as 4, Again works twice a fight, Fever Edge and Blood Sip hit 1 more. Lead Hilt hits 1 less (+2).',
      'Pip Climb: a few picks that won too often are a bit weaker: Fork Axe deals the die +2 on odd, Nettle Lash deals the die, Mirror costs 5 mana.',
      'Pip Climb fix (issue #94): the Acid Bow card now shows its real Corrode cap. Strong Acid I and II always added to Etch Drip++ (up to 9); the card said 7. The same for Chill and burn caps.'
    ] },
    { version: 'v1.160.0', date: '2026-12-22', items: [
      'Bug Path: the Roof\u2019s rain now explains itself: a Rain card in the Library, a card on your first Roof stage, and a tip when you tap a rain square.',
      'Bug Path: a Wet bug shows a water drop, and a spark or bolt on it pops a blue x2. The Lamp, Mirror and Storm Rod say \u201cWet bugs: x2\u201d when you build.',
      'Bug Path: the Honey Pot now makes gold: it pays more than it cost (80 pays 120, Full Pot 220), then stops. Its card shows Paid and Profit, and the game tells you when it has paid out.',
      'Bug Path: the Marks chip on a world card says what it counts. Tap it for the 5 marks, how to turn them on and what they pay.',
      'Bug Path: every tree box\u2019s short line says what it does, and the first Common rows show their real numbers.'
    ] },
    { version: 'v1.159.0', date: '2026-12-22', items: [
      'Bug Path: Challenges now come to the Attic, the Garage and the Roof. Every one of the 30 stages has one now.',
      'Bug Path: each new challenge has its own 6 towers, a tower limit and a plan that wins with all 20 lives. Hints show it step by step.',
      'Bug Path: the Trunk Room and Skylight challenges have softer bugs, so a set of 6 towers can hold them.'
    ] },
    { version: 'v1.158.0', date: '2026-12-22', items: [
      'Bug Path: Switchback, the first stage, is gentler: 12 waves (was 20), fewer kinds of bug, no Shades, and one boss at the end. Its Challenge keeps its 20 waves.',
      'Bug Path: call a wave early. Once the last bug of a wave is out, Start shows the next wave and +gold. The held wave pays at once, plus 1 gold a second you skip (up to 10).',
      'Bug Path: the first 4 Common tree rows give much more: +80 start gold, +3 lives, 8 more gold a wave, 40 off the first Pin, 2 lives a boss, +10% kill gold, 30 off the first upgrade.',
      'Bug Path: each new best Swarm mark level on a stage pays 5 crumbs (times the world) once. Your best marks so far pay once too. The win panel shows it.',
      'Bug Path: bug health changed on many stages from the Garden on, so a full tree stays a fair fight. Challenges keep their health.'
    ] },
    { version: 'v1.157.0', date: '2026-12-22', items: [
      'Bug Path: Challenges now come to the Garden and the Kitchen: one on each of their 10 stages, each with its own 6 towers and tower limit.',
      'Bug Path: each new challenge has a plan that wins with all 20 lives, and hints that show it step by step. Get 3 stars on the stage first.',
      'Bug Path: bans are for normal stages. A challenge may hand you a tower that its stage bans.'
    ] },
    { version: 'v1.156.0', date: '2026-12-22', items: [
      'Pip Climb balance: the Wyvern\'s burn now goes up to 3 (Hot Scales 4, Breath++ 5), 2 lower than before. It won too many level 3 runs with every threat on.',
      'Pip Climb: the Wyvern\'s rule, its tree boxes, How to play and the Library say the new burn cap.'
    ] },
    { version: 'v1.155.0', date: '2026-12-22', items: [
      'Bug Path: the Slingshot is the anti-air tower now. It hits 4 (Strong Band and both last picks 5), and its splash reaches 1.2, so it hits the next flyer in a line too. Pebble Burst reaches 1.7.',
      'Bug Path: Pins hit flyers for 2/3. Big Needle keeps its x1.5 on flyers. Triple Shot fires every 0.63 s (was 0.5).',
      'Bug Path: Glue Mark is +55% (was +75%).',
      'Bug Path: tree boxes that added a flat 0.5 now add a share of the hit: Sky Pin +25% on flyers; Pinned, Static and Lone Pin +50%; Steel Tack +25%. Ink Well adds 100% of each hit, at most 4 (was +2).',
      'Bug Path: Mole Hill bans the Ink Pot (try the Flytrap) instead of the Slingshot. Some stages have less bug health so they stay fair.'
    ] },
    { version: 'v1.154.0', date: '2026-12-22', items: [
      'Pip Climb: a Your progress button on the start screen: Hero tree boxes of 341, Pips spent, weapons won of 22, signature tasks and each class\'s best level.',
      'Pip Climb: Your progress also lists the Daily of the last 7 days, with your best try each day.',
      'Pip Climb: Record stats is now on for a new player. It stays on this phone; nothing is sent. Phones that played before keep their setting.',
      'Pip Climb: a boss now gives 6 Pips (was 5), so the middle of the climb pays a bit more.'
    ] },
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
