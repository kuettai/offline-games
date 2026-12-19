// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.132.1', date: '2026-12-19', items: [
      'What\u2019s new opens faster: it shows the latest 10 versions. Tap Show older versions at the bottom for the rest (works offline too).'
    ] },
    { version: 'v1.132.0', date: '2026-12-19', items: [
      'Pip Climb weapon balance: the Sword, Dual Swords, bows and Guardian weapons are a little weaker. The Mage is stronger: 20 health, bigger spells.',
      'Pip Climb: Corrode now drops 1 at the end of each turn. Only your first Spiked Shield die each turn gives Thorns.',
      'Pip Climb: Thorn Oath makes Thorns hit 3 times as hard (was 4).',
      'Pip Climb: the Tower Shield blocks the die -4 and gives Thorns on a 6. The Crossbow deals the die -1.'
    ] },
    { version: 'v1.131.1', date: '2026-12-19', items: [
      'Bug Path: the Tower tree and the tower pick screen now show each tower\u2019s picture.',
      'Bug Path: Big Garage is fairer: on its two roads a boss\u2019s crew keeps to its own gates. Old Rug is a little tougher.'
    ] },
    { version: 'v1.131.0', date: '2026-12-19', items: [
      'New game: Pip Defenders (Card games). One small house hero against a villain: beat its two stages before its main scheme fills up with mess.',
      'Three heroes, each with two sides, a preset deck, a rival and a chore: Tin Knight / Wind-Up, Fold Ninja / Scrap Note, Kitchen Witch / Old Ladle.',
      'Two villains with three stages each: Dust King (under the bed) and Lady Mildew (the back of the fridge). Standard plays stages I and II; Expert plays II and III with 5 hard cards.',
      'Pay for a card by discarding others, use allies (they take a little harm when they act), flip to rest, block, and undo inside your turn. A Card Library and How to play are on the home screen.'
    ] },
    { version: 'v1.130.0', date: '2026-12-19', items: [
      'Bug Path: bosses now walk with their crew. Each boss has an aura ring: the Stag shields bugs near him, the Queen Ant makes them faster, the Roach King feasts, and more.',
      'Bug Path: from the Attic on (and on Big Kitchen) the Stag Beetle, Moth Mother and Roach King come as Elders, with a gem crown and a harder aura.',
      'Bug Path: 7 new combos, one in every world, such as Ink + Lamp and Wet + pebble. A banner shows the first time you find one.',
      'Bug Path: every Place in the Library now has its own short moving picture with its tower.'
    ] },
    { version: 'v1.129.0', date: '2026-12-19', items: [
      'Bug Path: Swarm marks. Win a world\u2019s stage 5 to open them: 5 rules that make a stage harder (tougher, more, faster bugs, more Elites, less gold).',
      'Bug Path: each mark on adds 20% to the run\u2019s crumbs. Your best marks in a win show on Home as a diamond. Each world has its own mark sizes.',
      'Bug Path: a new Places tab in the Library: ink, water, grass, tunnels, stove ring and top, shelves, door switch, windows, bridge, vents and the wind.'
    ] },
    { version: 'v1.128.0', date: '2026-12-19', items: [
      'Bug Path: 4 new towers. The Flytrap (Garden) eats one bug whole, then rests 4 s. The Sugar Cube (Kitchen) sits on the road: bugs stop to chew it.',
      'Bug Path: the Candle (Attic) sets bugs burning when your Pin, Tack or Ink shots fly through its flame. The Honey Pot (Roof) pays back its cost, 20 gold a wave.',
      'Bug Path: more bases behind a new Base button: Cork Coaster (+0.3 range), Coin Dish (+1 gold a kill) and Heat Pad (15% faster).'
    ] },
    { version: 'v1.127.0', date: '2026-12-19', items: [
      'Bug Path: places on the map. Spilled ink on Desk roads inks bugs, and a stove ring on Kitchen roads sets them alight (wet bugs do not catch).',
      'Bug Path: special squares: a stove top makes a Pepper Shaker or Torch fire 25% more often, a high shelf gives any tower +0.5 range for 40 more gold, a wind vent helps a Fan.',
      'Bug Path: on the Roof the wind turns every 10 s: it blows every flyer half a square back, then half a square on. The build ring says what each square does.'
    ] },
    { version: 'v1.126.0', date: '2026-12-19', items: [
      'Bug Path: from the Kitchen on, some bugs come hidden (faded, a dashed edge, a crossed eye in the list). Towers can only aim at the hidden bugs they see.',
      'Bug Path: ways to see hidden bugs: a Lamp\u2019s light, a Big Needle Pin, Quick Pins with Sharp Eye, a Mirror in the light, the new Magnifier base (40 gold), or rain on the Roof.',
      'Bug Path: the Lamp is the light tower: light 2.0, 2.4, then 2.8 with See Far or Warm Glow; its spark jumps to 2 bugs. The Attic dark no longer cuts tower range.',
      'Bug Path: tall grass on Garden roads hides ground bugs in it, and window squares in the Attic give a Lamp or Mirror 30% more range.'
    ] },
    { version: 'v1.125.0', date: '2026-12-19', items: [
      'Bug Path: new roads in the Garden, the Kitchen and the Attic. No two stages there play the same way now.',
      'Bug Path: tunnels. On Hose Line, Sink and Chimney, bugs crawl in one hole and come out of the matching hole far away. Nothing can hit them inside. Flyers fly straight over instead.',
      'Bug Path: roads that cross themselves, a ring round a store in the middle, two stores, a bridge on Rafters (bugs under it are safe), and Pantry doors that open in turns.',
      'Bug Path: Spider Loft has its own road now, no longer the same as Big Kitchen.'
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
