// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.166.0', date: '2026-12-23', items: [
      'Pip Climb: each fight stands in its floor\u2019s place: grass on floor 1, dunes on floor 2, a volcano on floor 3, a gold cave on the secret floor.',
      'Pip Climb: boss fights get a darker sky and a flag.',
      'Pip Climb: small things move behind the foe: leaves, sand, embers or gold glints. They stand still with Fight speed Off or when your phone asks for less motion.',
      'Pip Climb: a hit freezes the foe for a blink; the bigger the hit, the longer. The foe\u2019s next-move chip flashes just before it hits you. Blocked and hurt numbers no longer overlap.',
      'Pip Climb: a bow card shows the extras its next shot gets (+4 this shot: Opening Shot +2, Nock +2), and the hit line says why it dealt more.'
    ] },
    { version: 'v1.165.0', date: '2026-12-23', items: [
      'Bug Path: each world has its own page round the board: rulers on the Desk, grass in the Garden, tiles in the Kitchen, webs in the Attic, pegboard in the Garage, sky on the Roof.',
      'Bug Path: board squares fit their world: graph paper, mown lawn, glazed tiles, planks, concrete slabs, slates. Only squares you can build on show the grid.',
      'Bug Path: the road looks like a road: a paper strip, a dirt trail, a runner, a rug, a painted lane, crawl boards. The Roof gutter looks like a gutter.',
      'Bug Path: small things move on the board: dust in lamp light, leaf shadows, steam, clouds. They stay calm at 3x, stop on Pause and stand still when your phone asks for less motion.',
      'Bug Path: every boss stage has its own look, from a red-pen test sheet on the Desk to a storm on the Roof. The Garage floor no longer has dark stains that looked like oil.'
    ] },
    { version: 'v1.164.0', date: '2026-12-23', items: [
      'Pip Parade: each room has its own look: wallpaper and a sconce in the Hallway, tiles and a kettle in the Kitchen, a tub in the Bathroom, a staircase on the Stairs, rafters and a bulb in the Attic.',
      'Pip Parade: small things move: dust in the lamp light, steam, bubbles, a swaying bulb. They stand still when your phone asks for less motion.',
      'Pip Parade: each wave stands in a new spot of the room, and the walk scrolls there. A hit shakes the room less than the fighters.',
      'Pip Parade: when the Dust King\u2019s wave comes, the Attic goes dark, the moon hides and dust rolls in. His hits shake the room harder.'
    ] },
    { version: 'v1.163.0', date: '2026-12-23', items: [
      'Pip Parade: gear. Each hero has a Tool and a Trinket slot. 22 items: Common (a circle), Rare (a diamond) and Epic (a star).',
      'Pip Parade: each stage\u2019s first win of the day always drops gear; 3 stars and the Attic drop better. Later wins that day give +1 XP.',
      'Pip Parade: Epic Tools change one hero\u2019s skill, like Bash stunning on a 2-chain. A party wears 1 Epic.',
      'Pip Parade: a double melts into dust; dust makes an item +1 and +2. Tap a slot on Home to wear, compare and see your bag. The Library has a Gear tab.'
    ] },
    { version: 'v1.162.0', date: '2026-12-23', items: [
      'Pip Parade: the fight feels like a fight. A hero winds up and runs in, and the number shows when the hit lands.',
      'Pip Parade: each hero moves in their own way. Pip dashes, Tuff leaps, Nip blinks behind the foe, Peg shoots an arrow, Zap throws a bolt, Brew hops and sends a bubble.',
      'Pip Parade: a 2-chain or 3-chain hits harder to see: a longer freeze on the hit, a bigger knock-back, a gold glow and a shake.',
      'Pip Parade: foes flinch every time you hit them, and they lean back before they hit you. The Dust King grows, gathers dust and dims the room before a Dust Storm.',
      'Pip Parade: HP bars leave a pale trail so you can see how much a hit took. Auto hits are small and quiet, so your taps stand out. Reduced motion shows each hit as one still.'
    ] },
    { version: 'v1.161.1', date: '2026-12-22', items: [
      'Pip Climb balance: the Long Bow\u2019s first die deals 1 less, so a shot of 6, 1, 1 deals 7.',
      'Pip Climb: Crossbow tree. Second Bolt\u2019s 2nd bolt deals 10 less (was 8). Pinning Bolt leaves the foe Dazed 1 on the 1st bolt each turn, not on every bolt.',
      'Pip Climb: Spiked Shield. Each foe hit your Thorns meet uses up 4 of them, so Thorns hit back once or twice a move, not on every hit.'
    ] },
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
