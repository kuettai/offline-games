// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.205.0', date: '2026-12-25', items: [
      { g: ['pipfarm'], h: 'Your dice grow a farm', t: 'Pip Farm is a farm now. Each die sits in its own plot, and its crop grows with the face: a 1 is a sprout, a 6 a ripe pumpkin. Rich soil makes the soil darker.' },
      { g: ['pipfarm'], t: 'Pip Farm: crows land and peck, a mole peeks out, weeds sprout and a storm cloud rolls in. Tap the plot to stop them; a storm has a big Cover button. The time left shows on the plot.' },
      { g: ['pipfarm'], t: 'Pip Farm: the Scarecrow and Rain barrel stand by the field and grow with each level, and the Fence gets taller. The sky follows the time of day and the weather.' },
      { g: ['pipfarm'], t: 'Pip Farm: tap the Board, Barn, Stall or Mail in the yard to jump to Today, the Shop, the Seed stall or Trade. Pip Farm is light only now. Nothing else changes: same numbers, same save.' }
    ] },
    { version: 'v1.204.0', date: '2026-12-25', items: [
      { g: ['app'], h: 'Stats and Configuration in the menu', t: 'Home: the Today row is gone, so your games start higher up. Each daily game still has its own Daily button, and Categories still marks the dailies you have not done.' },
      { g: ['app'], t: 'Home: the menu now has Stats and Configuration. Configuration holds Effects, Vibrate and Auto, Light or Dark. Your choices stay as they were.' },
      { g: ['app'], t: 'Home: Continue shows up to 3 games. With more in progress, tap the last row to see them all.' }
    ] },
    { version: 'v1.203.0', date: '2026-12-25', items: [
      { g: ['dice'], h: 'Nock adds the full die', t: 'Pip Climb Archer: Nock now adds the full die to your next bow shot, up to 4 (a 3: +3, a 6: +4). Nock+ adds 1 more. It was half the die.' },
      { g: ['dice'], t: 'Pip Climb Mage: Mirror rests 2 turns after it sends a hit back, not 1.' },
      { g: ['dice'], t: 'Pip Climb Druid: a Wyvern run\'s burn goes up to 2, not 3 (Hot Scales: 3, not 4).' }
    ] },
    { version: 'v1.202.0', date: '2026-12-25', items: [
      { g: ['app'], t: 'Home: Recently updated shows a scene from each game, with a few words on what is new. A game with no picture yet shows its icon.' },
      { g: ['app'], t: 'Home: more room for your games. The top is one slim row: Search and a menu. The menu has My games, Categories, What\u2019s new and Settings and About.' },
      { g: ['app'], t: 'Home: Search opens only when you tap it, or press /. All games at the end of My games opens Categories.' },
      { g: ['app'], t: 'Recently updated skips changes that did not change play, like a game loading in smaller parts.' }
    ] },
    { version: 'v1.201.1', date: '2026-12-25', items: [
      { g: ['piprails'], h: 'See which cards are left', t: 'Pip Rails: in Solo and Flip + play, tap the small count under the card to see which of the 11 cards are left this round, and how many Express cards are out.' },
      { g: ['piprails'], t: 'Pip Rails: every start stop can now reach each of the 4 shapes on its first stretch. The orange start had no Ketupat next to it.' },
      { g: ['piprails'], t: 'Pip Rails: lines from earlier rounds are a little faded, so this round\'s line stands out. Tap a score row and its line shows full again.' },
      { g: ['piprails'], t: 'Pip Rails: flyovers are easy to spot: a teal bridge badge on the map. When two lines cross there, the second one hops over the first. A preview over one says Flyover, and the Library shows a picture.' }
    ] },
    { version: 'v1.201.0', date: '2026-12-25', items: [
      { g: ['pipswap'], h: 'A new map for every world', t: 'Pip Swap: every world has its own map: a tape measure, a zig-zag stitch, a curling string, a chalk seam, a spiral in the hoop, a thread round pins and a dye river.' },
      { g: ['pipswap'], t: 'Pip Swap: each map moves a little: drifting thread, lint, rolling buttons, a swinging needle, dye bubbles.' },
      { g: ['pipswap'], t: 'Pip Swap: Pip stands on your last level and walks the path to the one you tap, then its card opens. Tap again to skip the walk. With reduced motion Pip just jumps.' },
      { g: ['pipswap'], t: 'Pip Swap: at level 15 the path forks. The hard levels go on one way; the boss path goes through a gate that opens when you win 15.' }
    ] },
    { version: 'v1.200.0', date: '2026-12-25', items: [
      { g: ['app'], t: 'Home: Recently updated shows the 7 games that changed last, with New or Updated and the date. Tap one to play.' },
      { g: ['app'], t: 'Home: tap the (i) on a game for its own What\u2019s new, a Play button and a star that keeps it in My games.' },
      { g: ['app'], t: 'Home: a red dot marks a game you played that changed since. A search box at the top finds any of the 50 games.' },
      { g: ['app'], t: 'Categories has My games and Recent chips. What\u2019s new has a Show box to pick one game.' }
    ] },
    { version: 'v1.199.0', date: '2026-12-25', items: [
      { g: ['piprails'], t: 'Pip Rails: a new map with gaps. Some points have no stop; the track runs straight through them to the next stop. Fewer ways through, so lines block each other more, like the Paris sheet.' },
      { g: ['piprails'], t: 'Pip Rails: each corner (Langkawi, Kota Bharu, Melaka, Johor Bahru) is now one stop. Flyovers can sit on a gap too. The purple line starts in Pahang.' },
      { g: ['piprails'], t: 'Pip Rails: tap a score row to see it on the map: a line\u2019s districts, its busiest district and its landmarks; your junctions, flyovers and goals. Tap again to clear.' },
      { g: ['piprails'], t: 'Pip Rails: a Library shows every icon and card. Jalan-Jalan: go anywhere, or go to a landmark and then one more stretch from it. A game saved on the old map starts fresh.' }
    ] },
    { version: 'v1.198.0', date: '2026-12-25', items: [
      { g: ['pipswap'], h: 'New: 14 boss puzzles', t: 'Pip Swap: every world is 10 easy levels, 5 medium and 5 hard, then 2 bosses. The easy ones show one new thing each; win level 10 and the next world opens.' },
      { g: ['pipswap'], t: 'Pip Swap: medium levels have odd board shapes; hard ones ask 2 or 3 goals at once, with a few more moves.' },
      { g: ['pipswap'], t: 'Pip Swap: 14 bosses open after level 15, each with its own trick: a turning wheel, moths that walk, glass lids. Same board every try, so you can learn it.' },
      { g: ['pipswap'], t: 'Pip Swap: your stars stay with their levels, and anything you had open stays open.' }
    ] },
    { version: 'v1.197.0', date: '2026-12-25', items: [
      { g: ['piprails'], t: 'New game: Pip Rails. Flip a card, then draw one stretch of track on your own map of Malaysia. 4 lines, 4 pencils, KL Sentral in the middle, 8 landmarks like the Twin Towers and Batu Caves.' },
      { g: ['piprails'], t: 'Pip Rails: play on many phones. One phone is the host: Flip only shows the card big, Flip + play flips and plays too. Players tap the flipped card on their phone. Solo has a rating.' },
      { g: ['piprails'], t: 'Pip Rails: Click setting. Normal shows the track first and asks you to confirm; Quick places it in one tap. Goals are on: 2 shared goals, +10 each.' }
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
