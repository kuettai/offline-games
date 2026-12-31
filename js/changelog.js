// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.323.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'Chapter 7: The Last Stage, the end', t: 'Pip Ember & Ribbon chapter 7, the last one: back to Cinder Vale. Beat the Twin Gate Knights, then Varek and the Shade Storm while the Queen wakes and joins. Then the ending and credits.' }
    ] },
    { version: 'v1.322.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'Chapter 6: War Drums', t: 'Pip Ember & Ribbon chapter 6: Soren, Bram, Lila and Dob meet again at the Old Ferry. Break the War Tortoise at Thornfield, then stand before General Hask, Bram\'s old friend.' }
    ] },
    { version: 'v1.321.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'Chapter 5: Star of Bellmarch', t: 'Pip Ember & Ribbon chapter 5: Lila\'s road. Lila is the star of Bellmarch, but Madame Ostra uses her shows for the war. Stop the runaway Stagehand, then the Gilded Puppet on the Grand Stage.' }
    ] },
    { version: 'v1.320.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'Chapter 4: The Shade Wood', t: 'Pip Ember & Ribbon chapter 4: Soren\'s road. Find the Queen\'s old guards and Bram, beat the Lantern Stag in its glade, then face The Shade, his own anger, at the old shrine.' }
    ] },
    { version: 'v1.319.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'Chapter 3: The Coast Road', t: 'Pip Ember & Ribbon chapter 3: Soren guards Lila on the road to Bellmarch and Dob runs after them with his drum. Beat Big Moss and his bandits, then Hunter Thorne on audition night.' }
    ] },
    { version: 'v1.318.0', date: '2026-12-31', items: [
      { g: ['pipribbon'], h: 'New: Pip Ember & Ribbon', t: 'New in Adventure: Pip Ember & Ribbon, a story RPG. Prince Soren flees, Lila dances in Pell. Cut foes\' Knots with the kind they are weak to, save Steps for big hits. Chapters 1 and 2.' }
    ] },
    { version: 'v1.317.0', date: '2026-12-31', items: [
      { g: ['reversi'], h: 'New game: Reversi', t: 'New in Two players: Reversi. Trap a line of the other colour to flip it; most discs wins. Dots show where you can play. Play a friend on one phone, or the computer: Easy, Medium, Hard.' }
    ] },
    { version: 'v1.316.0', date: '2026-12-31', items: [
      { g: ['snake', 'rollbrick', '2048', 'pipburrow'], h: 'A big on-screen pad', t: 'Snake, Roll Brick, 2048 and Pip Burrow get a big pad under the board. X-Pad: tap anywhere in a triangle to move that way. 2x2: four big squares. Pad Off hides it. Swipes and keys still work.' }
    ] },
    { version: 'v1.315.0', date: '2026-12-31', items: [
      { g: ['pipsuds'], h: 'New: Pip Suds', t: 'New in Quick play: Pip Suds. Drag to aim, let go to shoot soap bubbles. Match 3 to pop; bubbles left hanging drop. Misses bring the sponge bar down. 30 levels and Endless.' }
    ] },
    { version: 'v1.314.0', date: '2026-12-31', items: [
      { g: ['piptints'], h: 'New: Pip Tints', t: 'New in Pictures: Pip Tints, colour by number. Pick a number, tap or drag over its grey spots, pinch to zoom. Five pictures of our own, from Easy to Hard. Saved as you go.' }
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
