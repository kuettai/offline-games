// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.341.0', date: '2027-01-01', items: [
      { g: ['pipribbon'], h: 'Ribbon: clearer Knots and Steps', t: 'Pip Ember & Ribbon: foes show their Knots as a big number and weak spots as icons. The last Knot cut: Undone, with a snap. Boosts with Steps show what they do. A tip in the first fight.' }
    ] },
    { version: 'v1.340.0', date: '2027-01-01', items: [
      { g: ['pipstarcrew'], h: 'Gear that blocks an element', t: 'Star Crew: foe attacks like Cold Sting (Frost) or Zap (Snap) now have an element. Six new charms and armor cut one element by half; Scan shows what a foe attacks with.' }
    ] },
    { version: 'v1.339.0', date: '2027-01-01', items: [
      { g: ['pipstarcrew'], h: 'A small effect for every combo', t: 'Pip Star Crew: every combo plays its own short effect in battle, each time. Thunder Drop strikes each foe, Ice Gale spins an icy tornado. The big comic scene plays once.' }
    ] },
    { version: 'v1.338.0', date: '2027-01-01', items: [
      { g: ['pipknights24'], np: 1, h: 'Knights24 test build: party order', t: 'Pip Knights24 test build: a new Order button next to Book. Pick who stands where, and which knight is in the front or back row. Every fight starts that way until you change it.' },
      { g: ['pipstarcrew'], h: 'Star Crew: clearer order words', t: 'Pip Star Crew: the Order screen now says it right. A swap inside a fight lasts for that whole fight, then the saved order comes back.' }
    ] },
    { version: 'v1.337.0', date: '2027-01-01', items: [
      { g: ['pipstarcrew'], h: 'Star Crew: pick your party order', t: 'Pip Star Crew: a new Order button next to Gear and Book. Pick who stands where and who acts first, like Lumo first next to Kip. Every fight starts that way until you change it.' }
    ] },
    { version: 'v1.336.0', date: '2027-01-01', items: [
      { g: ['piprails'], h: 'Pick where it connects from', t: 'Pip Rails: when 2 stops of your line can reach the same stop, you now pick which one it connects from. Each one gets a number; tap it, or Cancel.' }
    ] },
    { version: 'v1.335.0', date: '2027-01-01', items: [
      { g: ['pipknights24'], np: 1, h: 'Knights24 test build: walk maps', t: 'Pip Knights24 test build: walk around inside every town, dungeon, ruin and the castle. Tap a spot or use the pad. Each place has its own look, and towns get a night look after 8 PM.' }
    ] },
    { version: 'v1.334.0', date: '2027-01-01', items: [
      { g: ['pipstarcrew', 'pipribbon'], h: 'RPGs: towns, dungeons, maps', t: 'Star Crew and Ember & Ribbon: each town, dungeon and map has its own look. Dungeons have small rooms and locks opened from another room. Book button everywhere; items say what they do.' },
      { g: ['pipstarcrew', 'pipribbon'], h: 'Fairer rests and fights', t: 'A camp heals once, then needs 3 won fights to heal again. Inns cost a little gold. A beaten fight stop has a 30% chance of foes when you pass it again.' }
    ] },
    { version: 'v1.333.0', date: '2027-01-01', items: [
      { g: ['pipknights24'], np: 1, h: 'Knights24 test build: new maps', t: 'Pip Knights24 test build: each dungeon is now a map of small rooms with keys and levers, each town and road has its own look, a Book button is always on screen, and items say what they do.' }
    ] },
    { version: 'v1.332.0', date: '2027-01-01', items: [
      { g: ['piptints'], h: 'Pip Tints: 5 huge pictures', t: 'Pip Tints: five huge new pictures. Snow Town (533 spots), Camp Night (536), Market Day (543), Space Trip (835) and Rose Window (895). Zoom in up to 16x: every spot fits a finger.' }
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
