// What's new, older versions (v1.0.0 up to the 11th newest), newest first. Loaded only
// when the player taps Show older versions on whatsnew/ (precached in sw.js, so offline
// too). RELEASING: when js/changelog.js gets an 11th entry, move its oldest one to the
// top of this list; tests/logic-changelog.test.js fails otherwise.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.352.0', date: '2027-01-02', items: [
      { g: ['pipribbon'], h: 'Ribbon moves get new looks', t: 'Pip Ember & Ribbon: every hero move now plays its own effect in fights: ember cuts, fans, drums, crests, songs. Bind, Burn, Soot and weak hits too. Tap the stage to skip.' }
    ] },
    { version: 'v1.351.0', date: '2027-01-02', items: [
      { g: ['pipribbon', 'pipstarcrew'], h: 'Fights fit small phones', t: 'Ribbon and Star Crew: on a small phone the whole fight fits. GO and every move are on screen, even with a hero down. The first-fight tip no longer hides the foes.' }
    ] },
    { version: 'v1.350.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Looks sit in the top bar', t: 'Every game with looks has a Looks button in its top bar. Tap it and your looks drop down over the board. Pick one and you see it at once. The board never moves, and a timer stops while Looks is open.' }
    ] },
    { version: 'v1.349.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Home dresses up for festivals', t: 'In each festival week Home gets a string of kites, lanterns, rain or snow, and a few slow ones in the sky. Tap X on the festival card to hide it; turn it back on in Configuration.' }
    ] },
    { version: 'v1.348.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Turn off the What\u2019s new card', t: 'Configuration has a new switch: What\u2019s new after an update. Turn it off and no card pops up after an update. What\u2019s new in the menu still lists every change.' }
    ] },
    { version: 'v1.347.0', date: '2027-01-01', items: [
      { g: ['sudoku'], h: 'Assist is fair play', t: 'Sudoku: a win with Assist shading on now counts as a normal win, with a normal best time. Only Next trick and Pip hints mark a puzzle as solved with hints.' }
    ] },
    { version: 'v1.346.0', date: '2027-01-01', items: [
      { g: ['pipfarm'], h: 'Farm: looks change the scenery', t: 'Pip Farm: each field look changes the farm too. Orchard: apple trees. Paddy Field: water and reeds. Seaside: sea, palms and shells. Mandarin Grove: lanterns. Crops look the same.' }
    ] },
    { version: 'v1.345.0', date: '2027-01-01', items: [
      { g: ['dice'], h: 'Pip Climb: weapon effects', t: 'Pip Climb: each weapon shows its own move in a fight. Swords slash, bows shoot, spells fly, beasts bite, the Bomb blows up. Each leaves its own mark. A tap skips; Speed Off turns them off.' }
    ] },
    { version: 'v1.344.0', date: '2027-01-01', items: [
      { g: ['pipribbon', 'pipstarcrew'], h: 'Ribbon: pick your party order', t: 'Pip Ember & Ribbon: pick your party order. An Order button sits with Gear and Book on the map, in towns and dungeons. Star Crew\'s Order button is now the same icon.' }
    ] },
    { version: 'v1.343.0', date: '2027-01-01', items: [
      { g: ['pipfarm'], h: 'Farm: looks on top', t: 'Pip Farm: the Field looks row is now at the top, under the title, so you can pick a field look without scrolling down.' }
    ] },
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
    ] },
    { version: 'v1.329.0', date: '2027-01-01', items: [
      { g: ['piprails'], h: 'Landmarks spread out', t: 'Pip Rails: on Malaysia and Hollowmere Vale, Day and Night, every district now has one landmark. No more 2 in one district and none next door. Saved games go on.' }
    ] },
    { version: 'v1.328.0', date: '2027-01-01', items: [
      { g: ['pipknights24'], np: 1, h: 'Knights24 test build', t: 'Pip Knights24 is still Coming soon. A test build of chapters 1 to 9 now sits behind it, so the story, fights, duels and army battles can be tried before launch.' }
    ] },
    { version: 'v1.327.0', date: '2027-01-01', items: [
      { g: ['pipknights24'], np: 1, h: 'Coming soon: Pip Knights24', t: 'Coming soon in Adventure: Pip Knights24, a story RPG. Gather 24 knights at the Round Oak and raise the lost castle Ringmoot. Chapter 1 is on its way.' }
    ] },
    { version: 'v1.326.0', date: '2027-01-01', items: [
      { g: ['piprails'], h: 'Fairer world maps', t: 'Pip Rails: all 10 world maps, Day and Night, are fairer. 12 ways into each hub, all 4 shapes next to every start, no long runs of one shape. Old saved games end with a note.' }
    ] },
    { version: 'v1.325.0', date: '2027-01-01', items: [
      { g: ['pipribbon'], h: 'Chapter 7: The Last Stage', t: 'Pip Ember & Ribbon chapter 7, the last one: back to Cinder Vale. Beat the Twin Gate Knights, then Varek and the Shade Storm while the Queen wakes and joins. Then the ending and credits.' }
    ] },
    { version: 'v1.324.0', date: '2027-01-01', items: [
      { g: ['piprails'], h: 'Malaysia map, rebalanced', t: 'Pip Rails: Malaysia Day and Night have a new, fairer layout. 12 ways into KL Sentral, all 4 shapes next to every start, no more 3 Wau in a row. Old saved games end with a note.' }
    ] },
    { version: 'v1.323.0', date: '2027-01-01', items: [
      { g: ['piptints'], h: 'Pip Tints: 3 big pictures', t: 'Pip Tints: three big new pictures, Balloon Day (240 spots), Harbour Town (300) and Garden Day (362). Zoom in up to 16x so every tiny spot is easy to tap.' }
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
    ] },
    { version: 'v1.313.0', date: '2026-12-31', items: [
      { g: ['pipbricks'], h: 'New: Pip Bricks', t: 'New in Quick play: Pip Bricks. Drag the bat, bounce Pip the ball and break the toy blocks. 30 levels with stars, or Rising: new rows slide down, keep them off the red line. Six power-ups. Light mode.' }
    ] },
    { version: 'v1.312.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 6: The Drift, the end', t: 'Pip Star Crew chapter 6, the last one: fly to the Ring Station and calm the Hush Core in three forms. Rook-7 comes back mid-fight. Then the ending and credits.' }
    ] },
    { version: 'v1.311.0', date: '2026-12-31', items: [
      { g: ['pipnaps'], h: 'New: Pip Naps', t: 'New in Number grids: Pip Naps. One sleeping cat per row, column and coloured patch, none touching. Tap for X, tap to clear; double-tap or hold for a cat. Easy, Medium, Hard, Daily, codes, 3 hearts.' }
    ] },
    { version: 'v1.310.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 5: Cold Moon', t: 'Pip Star Crew chapter 5: fly to the cold moon with Joss while Rook-7 keeps the doors. Walk Brindle Base, ride the Drill Cart and beat the Frost Titan with Star Fall.' }
    ] },
    { version: 'v1.309.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 4: Buried Lab', t: 'Pip Star Crew chapter 4: Rook-7 the robot joins. Walk Lab Camp, hold the Pod Hall doors and beat the Hush Warden with Rust Breaker. Kip finds his dad.' }
    ] },
    { version: 'v1.308.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Cut-scenes and new hero portraits', t: 'Pip Star Crew: bosses get animated reveals, two memories play as paper theatre and ink wash, and combos play a manga burst. Sharper hero portraits. Book: Combo scenes setting.' }
    ] },
    { version: 'v1.307.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 3: Salt Sea', t: 'Pip Star Crew chapter 3: Lumo the Sage joins. Walk Saltmarket, explore the Wreck of the Gull and beat the Salt Wyrm with Ice Gale. Shops show what gear does on each hero, and fights play in.' }
    ] },
    { version: 'v1.306.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Towns with rooms, heroes that turn', t: 'Pip Star Crew: walk into shops and inns and out the town gate. Heroes face the way they walk. Gear has Skills and Techs tabs, and maps get dunes and ruins.' }
    ] },
    { version: 'v1.305.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 2: Wind Road', t: 'Pip Star Crew chapter 2: Bex and Captain Mara join. Walk Wellspring, do 3 side jobs, cross the Moth Cave and beat the Dust Queen with Arc Rush.' }
    ] },
    { version: 'v1.304.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Walk the town, read the fight', t: 'Pip Star Crew: walk Ember Dome and talk to people who teach and give jobs. Two new side jobs and route events. Fights get a battle log, smooth HP bars and hit effects.' }
    ] },
    { version: 'v1.303.0', date: '2026-12-31', items: [
      { g: ['piprails', 'piphatchery', 'pipatlas', 'gomoku', 'fence', 'codewords'], h: 'Pinch to zoom', t: 'Pip Rails, Pip Hatchery, Pip Atlas, Gomoku, Hem In and Codewords: pinch the board to zoom in, so small cells are easier to tap.' },
      { g: ['bugpath', 'dice', 'kingdoms', 'pipatlas', 'pipburrow', 'pipdefenders', 'piphatchery', 'pipparade', 'piprails', 'piprows', 'pipswirl', 'porch', 'seabattle', 'tile'], np: 1, h: 'Back goes one step up', t: 'Back at the top now goes one step up, like from a game to its map, setup or cover. Your game is kept.' }
    ] },
    { version: 'v1.302.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Shields and Acid Bow on threat runs', t: 'Pip Climb threat runs: more max health from Double Spike (Spiked Shield, +3 per 2 threat points), Held Wall (Shove Shield, +1 a point) and Twin Vials (Acid Bow, +1 per 3).' }
    ] },
    { version: 'v1.301.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Try-out: Pip Star Crew', t: 'Pip Star Crew: a small sci-fi party RPG, chapter 1 only. Kip and Oda walk a fixed map, explore the Old Pump Works and face the Pump Golem. Put Frost and Ward side by side for a combo.' }
    ] },
    { version: 'v1.300.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Long Bow and Crossbow on threat runs', t: 'Pip Climb: the Long Bow box Quiver of Four and the Crossbow box Last Bolt also give +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
    ] },
    { version: 'v1.299.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Short Bow: Calm Shot on threat runs', t: 'Pip Climb: the Short Bow box Calm Shot also gives +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
    ] },
    { version: 'v1.298.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Tower Shield and Oak Well tuned', t: 'Pip Climb: Bulwark blocks 2 more, Fortress keeps up to 14. Tower Shield ++ now just takes a 3 too. At level 3, Oak Well- gives 2 less mana a die.' }
    ] },
    { version: 'v1.297.0', date: '2026-12-30', items: [
      { g: ['dice'], np: 1, h: 'Acid Bow: Dissolve changed', t: 'Pip Climb: the Acid Bow box Dissolve now lets Corrode go up to 8 (was: the first shot each turn gave Corrode +1 more). The Acid Bow won too often with a full tree.' }
    ] },
    { version: 'v1.296.0', date: '2026-12-30', items: [
      { g: ['app'], h: 'A new look for Pip and Pip Town', t: 'Pip has a soft ink line, shiny button eyes and a small smile; every hat and coat still fits. Pip Town gets bright roofs, thick navy lines and a new sky.' },
      { g: ['app'], h: 'Ready to claim', t: 'Passport Collection: all you can claim sits at the top, each with its own Claim, and the tab number matches it. Open Passport on a You got card works again.' },
      { g: ['app'], h: 'Search finds more', t: 'Home search: type a game you know by another name or a short form, and find ours. Small typos, spaces and dashes are fine.' },
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], h: 'Show mistakes if you like', t: 'CalcuDoku, Futoshiki and Skyscrapers: on 6 by 6 and up, wrong numbers are not marked unless you turn on Show mistakes in More. Rule breaks always show.' },
      { g: ['spotdiff', 'pipfarm'], np: 1, h: 'Looks in Stats, bolder fields', t: 'Spot the Difference: Stats keeps a best time for each look, and Continue names the look. Pip Farm: Orchard, Paddy, Seaside and Mandarin fields go Bold Pop.' }
    ] },
    { version: 'v1.295.0', date: '2026-12-30', items: [
      { g: ['bugpath'], h: 'Free towers for new players', t: 'Bug Path: on a Desk or Garden stage, your first 2 towers are free loaners while your tree is new. A loaner sells back for its upgrades only.' },
      { g: ['bugpath'], h: 'Pause while building', t: 'Bug Path: the wave waits while a build ring or tower card is open, so you can read and pick. Turn it off in the pause menu.' }
    ] },
    { version: 'v1.294.0', date: '2026-12-30', items: [
      { g: ['kingdoms'], h: 'Map Rivals: play alone', t: 'Map Rivals: pick vs Computer, Easy or Normal, in the new game box. The computer plays its turn on your screen, one step at a time. No phone to pass.' },
      { g: ['stacktac', 'fivemoves'], h: 'Cup Cover and Five Moves solo', t: 'Cup Cover and Five Moves: More > vs Computer: Easy or Normal. You go at the bottom. The computer moves after a short pause. Undo takes back your move and its reply.' },
      { g: ['pipdefenders'], h: 'Pip Defenders: Quick Duel', t: 'Pip Defenders: Quick Duel is one villain stage, about 6 rounds, about 5 minutes. Each mode now shows how long it takes.' }
    ] },
    { version: 'v1.292.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], np: 1, h: 'Puzzles at the top', t: 'Spot the Difference: tap the puzzle name at the top to pick a look and a puzzle. Before a picture starts, Pick a puzzle opens the same list.' }
    ] },
    { version: 'v1.290.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Smaller trays, bigger tiles', t: 'Pip Picnic: most trays are now 5 by 5, with big tiles. Only levels full of rocks get a taller tray.' },
      { g: ['pippicnic'], h: 'Fewer numbers', t: 'Pip Picnic: tray tiles show just their colour. The tile in a slot still counts its ants down.' },
      { g: ['pippicnic'], np: 1, h: 'Your stars are kept', t: 'Pip Picnic: cleared levels and stars stay. The level you were on starts again on its new tray.' }
    ] },
    { version: 'v1.289.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], h: '5 new picture looks', t: 'Spot the Difference: 5 new looks. Flat, Outlined Cartoon, Bold Pop, Line Interior and Flat with Black. Any theme can be drawn in any look.' },
      { g: ['spotdiff'], h: 'Short puzzles of 8', t: 'Spot the Difference: a puzzle is now one theme in one look, with 8 pictures. 112 puzzles to clear, with stars per picture and a done mark. Each card shows a strip of its theme.' },
      { g: ['spotdiff'], np: 1, h: 'Your progress is kept', t: 'Spot the Difference: pictures you cleared count in their puzzle. Codes still open any picture: park-0123, or park-0123-fl in Flat. From 1 January the Daily can pick any look.' }
    ] },
    { version: 'v1.288.0', date: '2026-12-30', items: [
      { g: ['pipfarm'], h: 'Pip Farm: a bold new look', t: 'Pip Farm has new art. Bright crops, a pink barn, bold outlines. Each crop stage has its own colour, so you see how far it grew. Your farm and save stay the same.' }
    ] },
    { version: 'v1.287.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Picnic: a tray to dig', t: 'Pip Picnic: the tray is one grid now. Tap any open tile: one in the top row, or next to an empty cell that reaches the top. Taking it opens the tiles behind.' },
      { g: ['pippicnic'], h: '24 picnics in 4 Worlds', t: 'Pip Picnic: 16 new pictures, 24 levels in Meadow, Beach, Forest and Night picnic. Clear 4 levels to open the next World, and earn up to 3 stars a level.' },
      { g: ['pippicnic'], h: 'Rocks, ice, locks and more', t: 'Pip Picnic: new tray parts. Rocks, ? tiles, ice, locks with keys, linked pairs, and a blanket that gives you a spare slot.' },
      { g: ['pippicnic'], np: 1, h: 'Clearer picnic colours', t: 'Pip Picnic: one set of 13 colours that are easy to tell apart. No more brown next to light brown. Levels you cleared stay cleared.' }
    ] },
    { version: 'v1.286.0', date: '2026-12-30', items: [
      { g: ['sudoku'], h: 'Ring count, earned in Learn', t: 'Sudoku: finish the Phistomefel ring lesson to open Ring count. Turn it on in More: under the board it counts each digit in the 4 corner boxes and in the ring.' },
      { g: ['sudoku'], h: 'Find a unique rectangle', t: 'Sudoku: finish the Unique rectangle lesson to open UR finder. Find UR lights a rectangle in your own notes and the cell that can lose the pair. You clear the notes.' },
      { g: ['sudoku'], h: 'Ring labels fixed', t: 'Sudoku Learn: in the Phistomefel ring lesson, Corners and Ring now sit beside their own counts.' }
    ] },
    { version: 'v1.285.0', date: '2026-12-30', items: [
      { g: ['mancala', 'xiangqi'], h: 'Medium Mancala, Big pieces', t: 'Mancala: a Medium computer between Easy and Hard. Chinese Chess: Big pieces in View makes the pieces bigger, and Black\u2019s solid dark.' },
      { g: ['fivemoves', 'dice'], h: 'Bigger cards, easier dice', t: 'Five Moves: bigger move pictures; tap the spare or hold a card to see it big. Pip Climb on small phones: a tap just beside a die picks it.' },
      { g: ['piprows'], h: 'Pip Rows: check word', t: 'Pip Rows at a table: the host shows a check word with each roll. Players type it to see the dice, so no phone sees a roll early.' },
      { g: ['pipparade'], h: 'Pip Parade: Calm speed', t: 'Pip Parade: Calm speed, above Start, runs fights at half speed. Blocks, foes and heroes all slow down. Same rewards.' },
      { g: ['pipfarm'], h: 'Pip Farm: pick your chore', t: 'Pip Farm: your first 3 chores let you pick Tend (+1), Water (roll again) or Weed (pay twice).' }
    ] },
    { version: 'v1.284.0', date: '2026-12-30', items: [
      { g: ['porch'], h: 'New Year cards', t: 'Pip Porch: 30 new Dreams cards for the year ahead. Plans, resolutions, a word for the year and small goals for this week.' }
    ] },
    { version: 'v1.283.0', date: '2026-12-30', items: [
      { g: ['piprails', 'piphatchery', 'animalchess', 'gin', 'pipdefenders', 'hidden'], h: 'New: Learn to play', t: 'Pip Rails, Pip Hatchery, Animal Chess, Gin, Pip Defenders and Hidden Sums teach you your first game, one step at a time. Tap Learn to play in How to play to see it again.' },
      { g: ['pipdefenders'], np: 1, h: 'Bigger Pip Defenders text', t: 'Pip Defenders: no text on the board or Home is smaller than 14 px.' }
    ] },
    { version: 'v1.282.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Ten times bigger picnics', t: 'Pip Picnic: every picture is redrawn about 10 times bigger, 450 to 1250 blocks, with shade, shine and spots. Tiles carry 10 to 60 ants.' },
      { g: ['pippicnic'], h: 'Ants come in swarms', t: 'Pip Picnic: ants pour out as a swarm, and a tile\u2019s run takes a second or two however big it is.' },
      { g: ['pippicnic'], np: 1, h: 'Zoom on small phones', t: 'Pip Picnic: when the blocks are tiny, pinch or double-tap the picture, or tap +, to look closer.' },
      { g: ['pippicnic'], np: 1, h: 'An ink trap', t: 'Pip Picnic Basket: an ink line walls in the whole basket. Eat the ink first, or the slots fill.' }
    ] },
    { version: 'v1.281.0', date: '2026-12-30', items: [
      { g: ['tiptoe'], h: 'Undo one bad step', t: 'Mine Sweep: stepped on a hazard by mistake? Tap Undo that step, once a board. That win sets no best time. Hidden cells are easier to see in dark mode.' },
      { g: ['dotlanes', 'tackwheel'], h: 'Brighter lanes, safer taps', t: 'Dot Lanes: lanes and dots are lighter in dark mode. Tack Wheel: only a tap on the board fires, so scrolling never throws a tack.' },
      { g: ['word'], h: 'Learn what it means', t: 'Word: the result box says what the word means. Keys are easier to hit, gaps included.' },
      { g: ['letters', 'nonogram'], h: 'Fairer checks and hints', t: 'Letter Sums: after a wrong Check, Show where marks the column with a wrong letter, for one hint. Nonogram: Check says how many squares are wrong, not which.' }
    ] },
    { version: 'v1.280.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], h: '8 new places to look', t: 'Spot the Difference: 8 new themes. Ink Sketch: Bedroom, Classroom, Farm and Space Station. Halftone Line: Train Station, Campsite, Snowy Street and Aquarium.' },
      { g: ['spotdiff'], np: 1, h: 'Same old pictures', t: 'Spot the Difference: old codes open the same pictures as before. From 1 January the Daily can pick any of the 16 themes.' }
    ] },
    { version: 'v1.279.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Tap while ants walk', t: 'Pip Picnic: tap a tile any time. It takes its slot at once, and its ants join the ones already walking.' },
      { g: ['pippicnic'], h: 'Retry, no Undo', t: 'Pip Picnic: Undo is gone. Stuck? Tap Retry to start the level again.' }
    ] },
    { version: 'v1.278.0', date: '2026-12-30', items: [
      { g: ['porch'], h: 'New: Faith / Christianity', t: 'Pip Porch: a new category for Christians to share prayer, church life, Bible stories, Christmas and Easter. It starts off: tap it in Categories to add it.' }
    ] },
    { version: 'v1.277.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Daily you can win', t: 'Pip Delve: the Daily is now on Easy rules, and every Daily deal can be won. Want the real rules? Tap Hard Daily in More: its own deal, also one you can win.' },
      { g: ['pipdelve'], np: 1, h: 'Daily in Stats', t: 'Pip Delve: Stats keep your best Daily and Hard Daily scores apart from Easy and Normal.' }
    ] },
    { version: 'v1.276.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Picnic: tiles and slots', t: 'Pip Picnic plays a new way. Tap the front tile of a column to put it in an active slot. Its ants eat that many blocks of their colour.' },
      { g: ['pippicnic'], h: 'Ants wait, then go', t: 'Pip Picnic: a tile whose blocks are walled in waits in its slot. Its ants start the moment another colour opens a way. If every slot waits, you are stuck: tap Retry.' },
      { g: ['pippicnic'], h: '8 picnics to clear', t: 'Pip Picnic: 8 levels, with a new Melon, Donut and Basket. Pictures you cleared stay cleared.' }
    ] },
    { version: 'v1.275.2', date: '2026-12-30', items: [
      { g: ['bugpath'], np: 1, h: 'First tap lands', t: 'Bug Path with Reduce motion on: the board takes its new size at once when a stage starts, so the first tap picks the right square.' }
    ] },
    { version: 'v1.275.1', date: '2026-12-30', items: [
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], h: 'Zoom tip under the board', t: 'Sudoku and 4 maths games: the Small squares? tip now sits under the board, only when the keys still fit. It never covers a square.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], np: 1, h: 'Zoom keeps up', t: 'Zoomed boards: when a quick slide stops short, the board still brings the chosen square fully into view.' },
      { g: ['pipdelve', 'mancala'], h: 'Exit always works', t: 'Pip Delve and Mancala: Exit at the top works while the first Easy or Normal and Who plays? boxes are open.' }
    ] },
    { version: 'v1.275.0', date: '2026-12-30', items: [
      { g: ['sudoku'], np: 1, h: 'Sudoku Zoom on phones', t: 'Sudoku: on a small phone, tap Zoom by the timer for big squares. Drag the board to move round it. The number keys stay put.' },
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], np: 1, h: 'Zoom for big grids', t: 'CalcuDoku, Futoshiki and Skyscrapers: 6 \u00d7 6 and 7 \u00d7 7 boards get Zoom on small phones. The square you pick stays in view, by tap or arrow keys.' },
      { g: ['hidden'], np: 1, h: 'Hidden Sums worksheet Zoom', t: 'Hidden Sums: Zoom makes the answer boxes big on a small phone. Drag the sheet to move round it.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], np: 1, h: 'Zoom while you Simulate', t: 'Sudoku, CalcuDoku, Futoshiki, Skyscrapers and Hidden Sums: Zoom stays on while you Simulate, and Fill notes works zoomed. When squares are very small, a tip offers Zoom once.' }
    ] },
    { version: 'v1.274.0', date: '2026-12-30', items: [
      { g: ['codewords', 'word'], np: 1, h: 'Kid-safe word lists', t: 'Codewords and Word: puzzles with words like ABUSE, GUN or VODKA are no longer dealt or picked as the daily. Word still takes them as guesses. Past dailies and streaks are kept.' },
      { g: ['codewords'], np: 1, h: 'Clearer Easy clues', t: 'Codewords: over 200 Easy clues are rewritten in plain words, like BOOKS: Sets of bound pages to read. The win line says \u201can Easy\u201d.' },
      { g: ['letters'], h: 'Letter Sums: How to play', t: 'Letter Sums: How to play, with SEND + MORE = MONEY worked out. It has the rules too: the same letter is the same digit, and the first letter can\u2019t be 0.' },
      { g: ['barmodels'], np: 1, h: 'Bar Models by keyboard', t: 'Bar Models: build the whole model with the keyboard. Tab to a part, then press Enter. P6 hints read better: \u2018Adults are 1 of 4 equal parts (25%).\u2019' },
      { g: ['fractions'], np: 1, h: 'Striped ratio bars', t: 'Fraction Pieces: in the P6 ratio bar the red bits are striped and named, so you can tell the groups apart without colour.' }
    ] },
    { version: 'v1.273.0', date: '2026-12-30', items: [
      { g: ['bugpath'], np: 1, h: 'Fairer last picks', t: 'Bug Path: Pierce Shot hits its bug 16 (was 12) and the rest of its line 12, so it beats Scope on one bug too. Net Shot hits 8 (was 5): the net costs no damage.' },
      { g: ['bugpath'], np: 1, h: 'Spit keeps pace', t: 'Bug Path: the Flytrap Spit box no longer loses a spit at each meal, so Twin Head spits as often as Quick Gut.' },
      { g: ['bugpath'], np: 1, h: 'Clearer tower cards', t: 'Bug Path: Lamp, Factory and Honey Pot upgrades say \u201csame hit\u201d. The Storm Rod says it jumps only to Wet bugs: build a Rain Barrel, or take Dry Bolt.' }
    ] },
    { version: 'v1.272.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Pip Delve: pick Easy', t: 'Pip Delve: your first deal asks Easy or Normal. Easy is for new players: 28 health, and no monster Kings or Aces. Switch any time with Mode at the top.' },
      { g: ['pipdelve'], np: 1, h: 'No minus best score', t: 'Pip Delve: Best score is your best win. Before your first win it says No win yet.' },
      { g: ['pipswirl'], np: 1, h: 'First fight is Calm', t: 'Pip Swirl: a new game starts in Calm, with no clock. Your pick is kept.' },
      { g: ['pipswirl'], np: 1, h: 'Bigger fight taps', t: 'Pip Swirl: Pause, the hero cards, Timer, Calm, Tap, Undo and Go are easier to tap.' }
    ] },
    { version: 'v1.271.0', date: '2026-12-30', items: [
      { g: ['snake'], h: 'A gentle Snake start', t: 'Snake: a 3-2-1 count before the snake moves, and it goes slower until your first apple. New players start on Slow.' },
      { g: ['hive'], h: 'Hints in one tap', t: 'Middle Letter: Hints sits beside Pause, one tap away. The hive\u2019s level, Easy or Classic, shows by its code.' },
      { g: ['mancala', 'gomoku'], h: 'Clearer New game boxes', t: 'Mancala: New asks who plays: 2 players, Computer Easy or Computer Hard. Gomoku: the One tap switch is in New game too.' },
      { g: ['xiangqi'], h: 'Threats in plain words', t: 'Chinese Chess: the turn line says \u20181 piece can be taken\u2019 instead of \u2018! 1 free\u2019.' },
      { g: ['porch', 'pipflip', 'piprows'], h: 'Bigger taps, clearer text', t: 'Pip Porch and Pip Flip buttons are easier to tap, and Pip Flip\u2019s small text is bigger. Pip Rows\u2019 Sun numbers are darker.' }
    ] },
    { version: 'v1.270.0', date: '2026-12-30', items: [
      { g: ['klondike', 'golf', 'spider', 'suitsort'], h: 'Easier card taps', t: 'Klondike and Golf use the full phone width, so each column is an easy tap. Spider and Free Cells on a phone: tap a column, then tap its big card at the bottom.' },
      { g: ['wordhunt'], h: 'The clock waits', t: 'Word Hunt: the clock starts on your first letter, and stops while How to play is open.' },
      { g: ['eights'], h: 'New game in one tap', t: 'Crazy Eights: New game starts in one tap with Quick game. Your choices are under Change rules.' }
    ] },
    { version: 'v1.269.0', date: '2026-12-30', items: [
      { g: ['app'], h: 'Every game works offline', t: 'After your first visit, every game is saved for offline in the background, not just the ones on Home. Configuration shows how many are ready, like 57 of 57.' }
    ] },
    { version: 'v1.268.6', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'Upgrades say it all', t: 'Pip Climb: an upgrade or + card now shows its whole rule with the new numbers, not just the change. One you cannot pay for still shows what it does.' },
      { g: ['dice'], np: 1, h: 'Card words fixed', t: 'Pip Climb: Big Quiver+, Volley, Nock+, Split Arrow+, Whetstone and Tower Shield now say exactly what they do. No change to play.' }
    ] },
    { version: 'v1.268.5', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Wind Up fixed', t: 'Bug Path: the Stamp Wind Up box now works as it says. After 3 s with no bug in range, the next stamp hits x1.5. Before, every stamp got it.' }
    ] },
    { version: 'v1.268.4', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'Slow Bloom pays off', t: 'Pip Climb: Slow Bloom comes only while your weapon is plain or \u2212. The floor 2 boss lifts it 3 steps; a step past ++ is a free notch.' },
      { g: ['dice'], np: 1, h: 'Path pick kept', t: 'Pip Climb: a weapon that jumps past + at a boss still gets its path pick.' }
    ] },
    { version: 'v1.268.3', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'A clear foe header', t: 'Pip Climb: the foe\u2019s name, marks and statuses no longer sit on each other. The name keeps one line, marks and statuses get a row each, and the health bar is red.' },
      { g: ['dice'], np: 1, h: 'Card lines wrap', t: 'Pip Climb: with Short text a card line wraps to 2 lines instead of stopping mid-word, in a fight and when you pick or drop a card.' },
      { g: ['dice'], np: 1, h: 'Dull says why', t: 'Pip Climb: when Dull cuts a 1, the card says so (heal 1 \u2212 1 Dull = 0) and so does the log.' },
      { g: ['dice'], np: 1, h: 'Offers say it all', t: 'Pip Climb: a card offer shows its whole rule (Magic Quiver\u2019s 3 arrows, a quest). Upgrades show Now and Then. Camps show your HP and what Sleep makes it.' },
      { g: ['dice'], np: 1, h: 'Icons stay in the line', t: 'Pip Climb: artifact and gift texts keep their icons inside the sentence, and a gift\u2019s But: has its own line.' }
    ] },
    { version: 'v1.268.2', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Garden fills the page', t: 'Bug Path: on a phone held sideways the garden backdrop now reaches the bottom of the page, under the tower bar.' },
      { g: ['pipdelve'], np: 1, h: 'No zoom on the cards', t: 'Pip Delve: a pinch or a double tap on the cards no longer zooms the page, as in the other games.' }
    ] },
    { version: 'v1.268.1', date: '2026-12-29', items: [
      { g: ['pipswap'], h: 'Replay the new boards', t: 'Pip Swap: Replay new boards, on the Worlds screen, clears old stars on the 20 new-board levels to win them fresh. They stay open; all else stays.' }
    ] },
    { version: 'v1.268.0', date: '2026-12-29', items: [
      { g: ['bugpath'], h: 'New: 5 extra maps', t: 'Bug Path: 5 extra maps. Two Doors Down (Garden): two gates meet at a hole, then the stairs. Twin Spiral: In and Out (Kitchen): the same arms, walked both ways.' },
      { g: ['bugpath'], h: 'Bridges and far walls', t: 'Bug Path: Over and Under (Attic) crosses on two bridges. Swap Lanes (Garage) comes up at the far wall. Each opens at stage 3 of its world, under the stage card.' }
    ] },
    { version: 'v1.267.0', date: '2026-12-29', items: [
      { g: ['pipdelve'], h: 'New: Pip Delve', t: 'Pip Delve: a dungeon in one deck of cards. Each room is 4 cards: pick 3. Fight monsters, take weapons, drink potions, and get through the deck alive. Daily deal, deal codes and an Easy mode.' }
    ] },
    { version: 'v1.266.0', date: '2026-12-29', items: [
      { g: ['sudoku'], h: 'New lesson: Turbot fish', t: 'Sudoku Learn: a new Turbot fish lesson after 2-String Kite, with links to Skyscraper, Kite and X-Chain. The Next trick hint now links to it. Your stars stay.' }
    ] },
    { version: 'v1.265.0', date: '2026-12-29', items: [
      { g: ['pippicnic'], h: 'New game: Pip Picnic', t: 'Pip Picnic: tap an ant nest and its ants eat every pixel of their colour they can reach. Other colours are walls, and each nest sends one swarm. 5 levels to try.' }
    ] },
    { version: 'v1.264.0', date: '2026-12-29', items: [
      { g: ['pipswap'], h: 'Pip Swap: boards that move', t: 'Pip Swap: 7 new boards. A tin that turns, a table that tips, a seesaw, a tape to the shears, a spinning core, a sleeve with joined edges and dust sheets.' },
      { g: ['pipswap'], h: 'New shapes and bosses', t: 'Pip Swap: 5 new board shapes and 5 new bosses across the worlds. A new board shows a one-screen tip the first time. Your stars and cleared levels stay.' }
    ] },
    { version: 'v1.263.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'New: Simulate your tries', t: 'Sudoku and 5 maths games: tap Simulate by the timer to copy your board. Try any digit free: no mistakes, nothing checked.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'Reset or Submit', t: 'Reset the clone puts your board back. Submit to board puts your tries on it, judged as if typed now. One Undo takes it back.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'One tap fills notes', t: 'In Simulate, More > Fill notes notes every digit each empty square can still take: row, column and, in Sudoku, box.' },
      { g: ['app'], h: 'Not a hint', t: 'Simulate and Fill notes are not hints. A win after them gets the same stars, stamps, Pennies, best times and streaks.' }
    ] },
    { version: 'v1.262.1', date: '2026-12-29', items: [
      { g: ['chess', 'gomoku', 'bugpath', 'seabattle'], np: 1, h: 'Steadier tests', t: 'Chess, Gomoku, Bug Path and Sea Battle: steadier tests for the iPad side panel and the Bug Path world cards. No change to play.' }
    ] },
    { version: 'v1.262.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'chess'], np: 1, h: 'Big boards on an iPad', t: 'Sudoku, Chess and 28 more games: on an iPad held sideways the board fills the screen height, with the keys and buttons in a panel beside it. No more small board in a thin strip.' },
      { g: ['codewords', 'word', 'wordhunt'], np: 1, h: 'Keys beside the grid', t: 'Codewords, Word, Word Hunt and the maths games: on an iPad held sideways the letter or number keys sit next to the grid, so nothing needs a scroll.' }
    ] },
    { version: 'v1.261.0', date: '2026-12-29', items: [
      { g: ['pipparade'], h: 'New: Pip Parade garlands', t: 'Pip Parade: pick a garland under Keepsakes. Paper Bunting, Fairy Lights or Paper Stars hang over every fight. Win fights to open them. Looks only.' },
      { g: ['pipfarm'], h: 'New: Pip Farm fields', t: 'Pip Farm: pick a field at the bottom. Orchard, Paddy Field and Seaside open as you replant. Looks only.' },
      { g: ['pipswap'], h: 'New: Pip Swap button sets', t: 'Pip Swap: pick Wood Toggles, Seashell or Sweet Shop buttons under the map. Same colours and shapes, a new shine. Looks only.' },
      { g: ['bugpath'], h: 'New: Bug Path tower boxes', t: 'Bug Path: pick a tower box on Home: Picnic Cloth, Paper Crane or Pale Stone. Win worlds to open them. Looks only.' },
      { g: ['pipparade', 'pipfarm', 'pipswap', 'bugpath', 'app'], h: 'Festival prizes in 4 more games', t: 'Kite Week gives a Kite String garland, New Year a Mandarin Grove field, Rain Week Raindrop buttons, Snow Week a Frost tower box. Did Snow Week 2026? Claim your Frost box now.' }
    ] },
    { version: 'v1.260.0', date: '2026-12-29', items: [
      { g: ['dice'], h: 'Dice tumble in 3D', t: 'Pip Climb: rolled dice now fall and tumble in 3D, then land on their number. Tap to skip it. Speed Off or reduced motion shows the numbers at once.' },
      { g: ['app'], h: 'Pennies spill', t: 'A win that pays Pip Pennies spills the coins, and they fly into a Penny counter that counts up. Reduced motion shows the count only.' }
    ] },
    { version: 'v1.259.0', date: '2026-12-29', items: [
      { g: ['app'], h: '12 games on Home', t: 'Home now holds your 12 main games. A new player starts with 12 good picks. Pin and Unpin in More games to choose your own, and Edit to set the order.' },
      { g: ['app'], h: 'One More games button', t: 'Every other game is under More games. If you had more than 12, the first 12 stay on Home and the rest wait at the top of More games, in Your other games.' },
      { g: ['app'], h: 'Cards spring in', t: 'Home cards ripple in with a small bounce when you open the app. Off with Effects or the phone’s reduce motion setting.' }
    ] },
    { version: 'v1.258.0', date: '2026-12-29', items: [
      { g: ['gomoku'], h: 'Fairer Renju rules', t: 'Gomoku: new Renju rules in New game, for a fairer game. Black may not make two open threes, two fours or six in a row. A small cross marks those points; tap one to see why. Free stays the default.' }
    ] },
    { version: 'v1.257.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'One win card', t: 'Win a game and one card shows all you got: the stamp, Pip Pennies, a sticker or a look. It says when your Pennies can build in Pip Town. Now in every game.' },
      { g: ['app'], h: 'Stamps in one tap', t: 'Tap the coin on Home: your stamp book opens first. Passport and Pip Town share one bar: Stamps, Collection, Links, History, Town.' },
      { g: ['app'], h: 'New: History', t: 'Passport, History: when you got each stamp, Town building, sticker, link and best time, newest first. Pick a game to see only its own. Things from before have their own group.' },
      { g: ['app'], np: 1, h: 'Passport in dark mode', t: 'The Passport and History look right in dark mode too.' }
    ] },
    { version: 'v1.256.0', date: '2026-12-29', items: [
      { g: ['seabattle'], h: 'Play Sea Battle vs the computer', t: 'Sea Battle: on New game, pick Play against: The computer. You place your ships, it hides its own, and you fire first. No phone to pass.' },
      { g: ['seabattle'], h: '3 computer levels', t: 'Sea Battle: Easy shoots at random, Fair hunts after a hit, Sharp thinks ahead. Each one still makes mistakes, like a person.' },
      { g: ['seabattle'], h: 'Wins per level', t: 'Sea Battle: Stats count your games and wins vs Easy, Fair and Sharp. Two-player games work as before.' }
    ] },
    { version: 'v1.255.1', date: '2026-12-29', items: [
      { g: ['pipswap'], np: 1, h: 'Fairer levels 7 and 81', t: 'Pip Swap: level 7 (Spool it) now also asks for a small felt patch, and level 81 (First thread) has 3 lint on the thread, not 2. Both fit their worlds better.' },
      { g: ['piprails'], np: 1, h: 'Fairer Night quests', t: 'Pip Rails: some Night map quests ask a new number, so each is about as hard on Night as on Day. The list shows the Night number when you pick Night.' }
    ] },
    { version: 'v1.255.0', date: '2026-12-29', items: [
      { g: ['bugpath'], h: 'Pick any towers', t: 'Bug Path: Pantry Raid has no must-take towers now. Pick any 6.' },
      { g: ['bugpath'], h: 'Pantry Raid challenges', t: 'Bug Path: 5 Pantry Raid challenges: Rush Hour, Small Shelf, Thin Purse, One Jar and Boss Rush. Each has a goal and its own best. Hold the goal to win its jar for your Pantry card.' }
    ] },
    { version: 'v1.254.0', date: '2026-12-29', items: [
      { g: ['dice', 'pipparade'], h: 'Big wins get a moment', t: 'A short big-win card (tap to skip) for a Pip Climb run won or new best level, and a Pip Parade world cleared or first 3 stars. The free Pip Town stage toast shows there too.' }
    ] },
    { version: 'v1.253.1', date: '2026-12-29', items: [
      { g: ['tiptoe', 'suitsort'], np: 1, h: 'New names', t: 'Minesweeper is now called Mine Sweep, and FreeCell is now Free Cells. Your saves, wins and best times stay.' },
      { g: ['piprows'], np: 1, h: 'Slim mode switch', t: 'Pip Rows: pick At a table, Vs computer or Pass phone on one slim bar at the top, so Start sits higher.' }
    ] },
    { version: 'v1.253.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'New: sound effects', t: 'Sound effects, made by the app itself with no sound files. Turn them off or set the volume in the menu, Configuration. The iPhone silent switch mutes them.' },
      { g: ['dice', 'bugpath', 'pipswap', 'pipparade', 'sudoku', 'klondike'], h: 'Now with sound', t: 'Pip Climb, Bug Path, Pip Swap, Pip Parade, Sudoku and Klondike have sound: dice, hits, tower shots, combos that ring higher, card flips and a win tune.' }
    ] },
    { version: 'v1.252.0', date: '2026-12-29', items: [
      { g: ['app'], np: 1, h: 'A quick hello', t: 'New here? The app now asks one question, what you like to play, and shows 4 games to start with. Add them to Home or play one. Seen it? Menu › Configuration › Show the welcome again.' }
    ] },
    { version: 'v1.251.6', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Taps land in a busy wave', t: 'Bug Path: taps on a square, a tower or Upgrade answer faster in a big wave. The screen does far less work while bugs die.' },
      { g: ['bugpath'], np: 1, h: 'Live bug counter switch', t: 'Bug Path: pause, then tap Live bug counter to turn it off. Off, the bugs-left list shows between waves only. It stays as you set it.' }
    ] },
    { version: 'v1.251.5', date: '2026-12-29', items: [
      { g: ['pipdefenders', 'pipparade', 'dice', 'bugpath'], np: 1, h: 'Bigger small buttons', t: 'Pip Defenders library tabs, Pip Parade errand and world buttons, Pip Climb Clear a foe die and Bug Path tower filter chips are full 44 px size now.' }
    ] },
    { version: 'v1.251.4', date: '2026-12-29', items: [
      { g: ['fractions'], np: 1, h: 'Steadier pad test', t: 'Fraction Pieces: the short-phone test now opens a puzzle that uses the number pad, so it checks the pad every time. No change to play.' }
    ] },
    { version: 'v1.251.3', date: '2026-12-29', items: [
      { g: ['app'], np: 1, h: 'Games open sooner', t: 'Games open sooner on a slow phone: each game loads its own files first, then the Passport, stamps and Collection.' },
      { g: ['app'], np: 1, h: 'Safer pages', t: 'Safer pages: every page now blocks any script or picture from outside the app, so a pasted backup code cannot run code.' }
    ] },
    { version: 'v1.251.2', date: '2026-12-29', items: [
      { g: ['codewords', 'nonogram', 'calcudoku', 'futoshiki', 'skyscrapers'], np: 1, h: 'Full-size keys again', t: 'Codewords, Nonogram, Calcudoku, Futoshiki and Skyscrapers: on a short phone the letter keys and the buttons under the board are full 44 px size again, and still fit with no scroll.' },
      { g: ['pipparade'], np: 1, h: 'Full-size Back', t: 'Pip Parade: the Back button on a hero, foe or gear card is full 44 px size.' },
      { g: ['app'], np: 1, h: 'Newest games up front', t: 'Recently updated on Home shows real new things again, like new puzzles and new cards, not small fixes.' }
    ] },
    { version: 'v1.251.1', date: '2026-12-29', items: [
      { g: ['pipatlas', 'piphatchery', 'piprows', 'porch'], np: 1, h: 'No zoom by mistake', t: 'Pip Atlas, Pip Hatchery, Pip Rows and Pip Porch: a pinch or a double tap on the board no longer zooms the page.' },
      { g: ['app'], np: 1, h: 'Full-size top buttons', t: 'On a short phone, Exit and Back at the top keep their full 44 px size again, in every game.' },
      { g: ['pipparade'], np: 1, h: 'Pip Parade fits again', t: 'Pip Parade: with the bigger small text, the Tool and Trinket names, TRICK and the Home buttons fit on screen again.' },
      { g: ['bugpath'], np: 1, h: 'Tower card fits', t: 'Bug Path: on a 320 px phone the tower card fits beside the tower again, off the next-wave list.' }
    ] },
    { version: 'v1.251.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'codewords'], h: 'Fits a small phone', t: 'Sudoku, Codewords and 20 more grid and keypad games: on a small phone the board and its keys now fit on one screen. No more scrolling every move.' },
      { g: ['app'], h: 'One More button', t: 'Under the board: at most 4 buttons. Daily, Enter #, Share, Effects and the rest are in one More sheet, in the same order in every game.' },
      { g: ['app'], h: 'Bigger small text', t: 'No text in the app is under 12 px now. Labels, counts and tags are easier to read.' },
      { g: ['app'], h: 'Keys stay in reach', t: 'Sum and maths games: on a short phone the number pad stays at the bottom while a tall sum scrolls under it.' }
    ] },
    { version: 'v1.250.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'Much smaller updates', t: 'Updates now download only the files that changed, not the whole app again. A small fix costs a few KB instead of about 4 MB.' },
      { g: ['app'], h: 'Faster first visit', t: 'The first visit saves Home and your My games for offline play. Every other game is saved the first time you open it.' },
      { g: ['app'], h: 'All games offline', t: 'Configuration: Make all games work offline saves every game now, with a progress bar and the download size.' }
    ] },
    { version: 'v1.249.0', date: '2026-12-29', items: [
      { g: ['porch'], h: 'Group play: one reads, all answer', t: 'Pip Porch: new Play style. In Group, one reads a card and everyone answers in turn round the table, then the phone moves on. Pairs is the old way.' },
      { g: ['porch'], h: 'Pick your categories', t: 'Pip Porch: every card has a category, like Childhood, Dreams or Culture & Travel. Turn off the ones you do not want. Your pick is kept.' },
      { g: ['porch'], h: '601 cards from all over', t: 'Pip Porch: 415 new cards, over 130 a level in each deck. Food, festivals and stories from many places, and many cards anyone can answer.' },
      { g: ['porch'], h: 'More for grown-ups', t: 'Pip Porch: the Adults deck adds Love & Romance and Intimacy: first kisses, love languages, trust. Kind and never graphic. Never in Family.' }
    ] },
    { version: 'v1.248.0', date: '2026-12-29', items: [
      { g: ['chess'], h: 'New: Chess puzzles', t: 'Chess: pick Puzzles in the New game box. 230 puzzles: Mate in 1, 2, 3, 4-5, and Stop the mate, where you find the one safe move.' },
      { g: ['chess'], h: 'Many kinds of mate', t: 'Chess puzzles: Mate in 1 mixes 14 kinds of mate, from back rank and smothered to promotion and double check. The card names each one.' },
      { g: ['chess'], h: 'Today\u2019s puzzle', t: 'Chess: a daily puzzle, the same on every phone, easy on Monday and hard at the weekend. Solve it each day for a streak.' },
      { g: ['chess'], h: 'See why a move fails', t: 'Chess puzzles: a wrong move gets the computer\u2019s answer, then the board slides back. Hints light the piece. Up to 3 stars a puzzle.' },
      { g: ['chess'], h: 'Back to a game', t: 'Chess puzzles: Back on the list opens the New game box, ready for a friend or the computer. A solved puzzle stamps the Passport.' }
    ] },
    { version: 'v1.247.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'New: Explore games', t: 'Home: tap Explore games, next to All games, or find it in the menu. Pick what you like, and see 4 games you don\u2019t have yet.' },
      { g: ['app'], h: '8 kinds of player', t: 'Explore games: 8 kinds of player, from Roguelike Lover and Number Puzzler to Play Together and Brain Training. Each has its own 15 games.' },
      { g: ['app'], h: 'Add or play straight away', t: 'Explore games: tap Add to put a game on Home and the next one comes in, or tap Play. It keeps the last kind you picked, on this phone only.' }
    ] },
    { version: 'v1.246.1', date: '2026-12-29', items: [
      { g: ['xiangqi'], h: 'More kinds of Mate in 1', t: 'Chinese Chess puzzles: Mate in 1 now mixes chariot, horse, cannon and soldier mates, with fewer near-copies. 11 new puzzles.' },
      { g: ['xiangqi'], h: 'Back from puzzles', t: 'Chinese Chess puzzles: the list now has Back at the top. It takes you to the New game box, ready for Two players or vs computer.' }
    ] },
    { version: 'v1.246.0', date: '2026-12-28', items: [
      { g: ['xiangqi'], h: 'New: Chinese Chess puzzles', t: 'Chinese Chess: pick Puzzles in the New game box. 186 puzzles: Mate in 1, 2, 3, 4-5, and Defend, where you stop their mate.' },
      { g: ['xiangqi'], h: 'Today\u2019s puzzle', t: 'Chinese Chess: a daily puzzle, the same on every phone, easy on Monday and hard at the weekend. Solve it each day for a streak.' },
      { g: ['xiangqi'], h: 'See why a move fails', t: 'Chinese Chess: a wrong move gets the computer\u2019s answer, then the board slides back. Hints, Retry and up to 3 stars a puzzle.' },
      { g: ['xiangqi'], h: 'Puzzles stamp the Passport', t: 'Chinese Chess: a solved puzzle counts as a day of Chinese Chess. New Weekly Tour task: Solve 3 Chinese Chess puzzles.' }
    ] },
    { version: 'v1.245.0', date: '2026-12-28', items: [
      { g: ['piphatchery'], h: 'New game: Pip Hatchery', t: 'Pip Hatchery: a new dice game in Quick play. Draft 2 dice a round, hatch round beasts from eggs and build a park for them. Three seasons.' },
      { g: ['piphatchery'], h: 'Jobs, pens and paths', t: 'Pip Hatchery: each die you take also does a job: Hatch, Forage, Stash, Craft or Echo. Place pens and huts on your map, then lay paths from the Gate.' },
      { g: ['piphatchery'], h: 'Park day tours', t: 'Pip Hatchery: at the end of each season, trace a tour from the Gate. New buildings cheer. Too much danger and a beast gets out.' },
      { g: ['piphatchery'], h: 'Solo, friends or a table', t: 'Pip Hatchery: beat Pip alone, pass one phone round 2 to 4 keepers, or let one Host phone show the dice while everyone plays on their own phone.' },
      { g: ['piphatchery'], h: 'Five swipe panels', t: 'Pip Hatchery: swipe or tap Dice, Park, Lab, Crew and Score. The first solo game is a starter park. Today\u2019s park is the same for everyone.' }
    ] },
    { version: 'v1.244.0', date: '2026-12-28', items: [
      { g: ['sudoku'], h: 'New: Learn 27 tricks', t: 'Sudoku: tap Learn to learn 27 solving tricks, one at a time. See each one, try it on a real board, then practise it.' },
      { g: ['sudoku'], h: 'Next trick hint', t: 'Sudoku: the Next trick button names the trick that moves your puzzle on. Tap again to light its cells, again to play it. Free, counts as Assist.' },
      { g: ['sudoku'], h: 'Chalk board paper', t: 'Sudoku: learn 10 tricks for the Chalk board paper. Learn every trick in chapter 4 to open Cross.' }
    ] },
    { version: 'v1.243.1', date: '2026-12-28', items: [
      { g: ['dice'], h: 'Warrior rage vs threats', t: 'Pip Climb: Warrior\u2019s Deep Rage box now also helps with threats on. A foe hit of 5 or more past your block gives 1 more Fury.' }
    ] },
    { version: 'v1.243.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: the Link Book', t: 'Pip Passport: a new Links tab. Each game has a page: what other games give it, and what it gives them.' },
      { g: ['app'], h: 'Find the ??? links', t: 'Pip Passport: a link you have not found shows ??? and what it gives. Find it in play and it turns over with a tick.' },
      { g: ['app'], h: 'Show all links', t: 'Configuration: Show all links shows every link, found or not. It is off at first.' }
    ] },
    { version: 'v1.242.0', date: '2026-12-28', items: [
      { g: ['piprows'], h: 'Play at a table', t: 'Pip Rows: everyone plays on their own phone. One phone is the Host and shows the dice. Pick Player, type its code, the table size and your seat.' },
      { g: ['piprows'], h: 'Same code, same dice', t: 'Pip Rows: tap Show the roll when the host rolls. Every phone gets the same dice, no internet. Step 2 opens only on your own roll.' },
      { g: ['piprows'], h: 'Host + Play, lock chips', t: 'Pip Rows: Host + Play shows the dice and your sheet on one phone. Someone locks a row? They say it, and you tap that row\u2019s chip.' }
    ] },
    { version: 'v1.241.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: Chinese New Year', t: 'Pip Passport: a new festival, Chinese New Year. It runs 15 days, from New Year day to Chap Goh Mei, first on 6-20 Feb 2027. Win on 5 different days for its sticker and pieces.' },
      { g: ['app'], h: 'A red packet a day', t: 'Pip Passport: during Chinese New Year, your first win each day opens a red packet: +2 Pip Pennies.' },
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip'], np: 1, h: 'Mandarin back and Lion hat', t: 'Card games: a Mandarin card back. Your Pip gets a Lion hat, and Pip Town hangs red lanterns while the festival runs.' },
      { g: ['app'], h: 'Festival Book: any 4', t: 'Pip Passport: the Festival Book needs pieces from any 4 of the 5 festivals now. A Book that is done stays done.' }
    ] },
    { version: 'v1.240.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'Pick the Home card scene', t: 'Pip Town: pick what the Home card shows. Tap the swap button on the card.' },
      { g: ['app', 'dice'], np: 1, h: 'New scene: Climb Yard', t: 'Pip Town: a new Climb Yard scene for the Home card. A display room with your Pip Climb pennants, banners and gold trophies.' }
    ] },
    { version: 'v1.239.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'Four festivals a year', t: 'Pip Passport: four festivals a year. Kite Week (1-7 Mar), Rain Week (1-7 Jun), Lantern Week (1-7 Sep) and Snow Week (15-21 Dec). Each has its own task and a banner on Home.' },
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip', 'tiptoe', 'xiangqi', 'gomoku'], np: 1, h: 'Festival looks', t: 'Card games: a Kite card back. Minesweeper: Raindrops. Chinese Chess: a Lantern River board. Gomoku: Snowball stones. Each comes with a festival sticker and a Pip piece.' },
      { g: ['app'], h: 'Missed one? Shop or next year', t: 'Pip Passport: a festival look you missed waits in the shop at double price. Or play its task when it comes back next year.' },
      { g: ['app'], h: 'Festival Book', t: 'Pip Passport: own one piece from each of the 4 festivals for the Festival Book and the title Festival Friend. The 8 week stickers set is now Week Keeper.' }
    ] },
    { version: 'v1.238.0', date: '2026-12-28', items: [
      { g: ['piprails'], h: 'New world: Kite Coast', t: 'Pip Rails: a 6th world, Kite Coast, with Day and Night maps. Two rows carry the wind, a kite at each end. Track along a wind lane scores +2 a square. Open it with 16 solo quests.' },
      { g: ['pipswap'], h: 'World 8: The Attic Trunk', t: 'Pip Swap: a new World 8, The Attic Trunk, with 20 levels and 2 bosses. Trunks open when you match their colour next to them, or with a blast. Beat a World 7 boss to open it.' },
      { g: ['bugpath'], h: 'New: Pantry Raid', t: 'Bug Path: Pantry Raid, a pantry map whose waves never end. Your tree counts and your best wave is kept. No Crumbs or stars. Win all 5 stages of The Roof to open it.' },
      { g: ['spider'], h: 'New: Red & Black', t: 'Spider: new Red & Black mode. A run moves and goes home when its colours take turns, red on black. Win 3 games at 2 or 4 suits to open it.' },
      { g: ['app'], h: 'Open them sooner', t: 'Pip Passport: the Collection lists Kite Coast, the Attic Trunk, Pantry Raid and Red & Black. Pennies open them sooner. Your old wins and quests count.' }
    ] },
    { version: 'v1.237.0', date: '2026-12-28', items: [
      { g: ['porch'], h: 'New: Pip Porch', t: 'Pip Porch: a new game of talk cards. Read a card out, answer it, listen. Three levels: First Look, Open Up and Look Back, plus Wild cards. No scores.' },
      { g: ['porch'], h: 'Pass the phone, face to face, or solo', t: 'Pip Porch: pass the phone for 2 to 8, lay it flat for 2, or keep a Solo journal with one card a day. Your notes stay on this phone.' },
      { g: ['porch'], h: 'Family or Adults, skip any card', t: 'Pip Porch: pick the Family or Adults deck. Soft mode hides the deep cards. Skip any card, no reason needed.' },
      { g: ['porch'], h: 'A stamp, no Pennies', t: 'Pip Porch: your first talk, or 3 journal days, gives its Passport stamp and the Porch Lamp card back. No Pennies here.' }
    ] },
    { version: 'v1.236.0', date: '2026-12-28', items: [
      { g: ['pipatlas'], h: 'New game: Pip Atlas', t: 'Pip Atlas: a new map game in Card games. Each turn a card flips. Draw its shape on your own map, turned or flipped, as woods, farm, water or homes.' },
      { g: ['pipatlas'], h: '4 seasons, 4 goals', t: 'Pip Atlas: each season scores 2 of 4 goal cards. Coins pay every season. Moles dig in, and each empty square next to them costs a star.' },
      { g: ['pipatlas'], h: 'Solo, friends or a table', t: 'Pip Atlas: beat the solo target, pass one phone round 2 to 4 mappers, or let a Host phone flip for the table. The same code deals the same game.' },
      { g: ['pipatlas'], h: 'Two maps and a daily', t: 'Pip Atlas: Green Vale has hills, Misty Isles has lakes. Today\u2019s map is the same for everyone. Tap the map to move the shape, drag it, then Draw it here.' }
    ] },
    { version: 'v1.235.0', date: '2026-12-28', items: [
      { g: ['piprows'], h: 'New game: Pip Rows', t: 'Pip Rows: a new dice game in Quick play. Roll 6 dice and cross numbers in 4 rows, left to right only. Skip too many and you lose points.' },
      { g: ['piprows'], h: 'Bots or friends', t: 'Pip Rows: play 1 to 3 Pip bots (Easy, Fair or Sharp), or pass one phone round 2 to 5 people. Tap a row to cross its lit box.' },
      { g: ['piprows'], h: 'Daily and dice codes', t: 'Pip Rows: a Daily for everyone, and codes like R-40718: same code, same dice. Undo your last mark before you pass. Light and dark.' }
    ] },
    { version: 'v1.234.0', date: '2026-12-28', items: [
      { g: ['pipswap'], h: 'New: Calm Swap', t: 'Pip Swap: new Calm Swap. Play a level you won again with no move limit. No stars and no loss. Beat a World 2 boss to open it.' },
      { g: ['dice'], h: 'New: the Echo Tower', t: 'Pip Climb: new Echo Tower. 5 fights, the same on every phone all week, with no hero tree. Your best of the week stays. Win a run at Level 2 to open it.' },
      { g: ['piprails'], h: 'New: Long Trip', t: 'Pip Rails: new Long Trip in Solo. Play a world\u2019s Day map, then its Night map with the same pencil, for one score. Get 4 quests on 2 worlds to open it.' },
      { g: ['app'], h: '3 more gated modes', t: 'Pip Passport: the Collection lists the 3 new modes under Gated modes. Your old wins and quests count.' }
    ] },
    { version: 'v1.233.0', date: '2026-12-28', items: [
      { g: ['chess'], h: 'Win to open Shuffled start', t: 'Chess: Shuffled start is now a mode you open. Win 5 games vs the computer, or claim it in the Pip Passport Collection.' },
      { g: ['sudoku', 'futoshiki'], h: 'New: Sudoku Cross', t: 'Sudoku: new Cross mode. Both long diagonals hold 1 to 9 too. Win 5 Expert or harder puzzles to open it, or win a 7 x 7 Futoshiki.' },
      { g: ['nonogram'], h: 'New: the Pip pack', t: 'Nonogram: new Pip pack, 10 pictures of Pip game heroes. Solve 30 puzzles to open it, or get 10 Passport stamps.' },
      { g: ['app'], h: 'Modes in the Collection', t: 'Pip Passport: the Collection lists these under Modes. Your old wins count.' }
    ] },
    { version: 'v1.232.0', date: '2026-12-28', items: [
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip'], h: 'New: card backs', t: 'Klondike, Spider, Golf, Crazy Eights, Gin Rummy and Pip Flip: new card backs under the table, like Star, Leaf and Lantern. One back for all card games. Win card games to open them.' },
      { g: ['suitsort'], h: 'The Card Sharp set', t: 'FreeCell: 5 wins open the Lantern back. All 7 backs give the Gold back, the Card Table frame and the title Card Sharp.' },
      { g: ['word', 'tiptoe', 'sudoku'], h: 'Wood tiles, acorns, graph paper', t: 'Word: Wood tiles. Minesweeper: acorns and leaf flags. Sudoku: Graph paper. Win games to open each look, or try it once today.' },
      { g: ['app'], h: 'New: frames for your Pip', t: 'Pip Passport: new frames for your Pip, like KL Sentral and Globe. Wear one in the Collection. It shows in Pip Town and at the table. Looks only.' }
    ] },
    { version: 'v1.231.0', date: '2026-12-28', items: [
      { g: ['dice'], h: 'New: Pip Climb Mastery', t: 'Pip Climb: new Mastery. Win L3 with a weapon to get its pennant for your Pip Town. Win L3+5 or higher with it to get its gold trophy.' },
      { g: ['dice'], h: 'Class banners and the Climb Tower', t: 'Pip Climb: a pennant for every weapon of a class raises its class banner. A gold trophy for all 22 weapons raises the Climb Tower and the title Climb Master.' },
      { g: ['dice'], h: 'A Climb Yard in Pip Town', t: 'Pip Climb: your pieces stand in a new Climb Yard in Pip Town and show in the Collection. Your old L3 wins count. Looks only: they never change a run.' }
    ] },
    { version: 'v1.230.0', date: '2026-12-28', items: [
      { g: ['bugpath', 'pipparade', 'pipswap'], h: 'Hard modes sooner', t: 'Bug Path, Pip Parade and Pip Swap: open a harder mode sooner with Pennies. A challenge at 2 stars, Hard before the boss win, or the boss gate after level 10.' },
      { g: ['xiangqi', 'chess', 'gomoku', 'animalchess', 'mancala'], h: 'Try a look once a day', t: 'Chinese Chess, Chess, Gomoku, Animal Chess and Mancala: try a locked look once a day. It goes on for one game and is not kept.' },
      { g: ['pipflip', 'piprails', 'chess', 'xiangqi', 'gomoku', 'animalchess', 'mancala'], h: 'Your Pip at the table', t: 'Pip Flip, Pip Rails, Chess, Chinese Chess, Gomoku, Animal Chess and Mancala: your Pip sits on your seat. Pip Rails: a locked world shows Played with a friend.' },
      { g: ['nonogram', 'codewords', 'letters', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'More missed dailies', t: 'Nonogram, Codewords and Letter Sums: play a missed daily from the last 7 days in the Passport. CalcuDoku, Futoshiki and Skyscrapers now show the late win note.' },
      { g: ['chess', 'xiangqi', 'gomoku', 'animalchess', 'mancala', 'sudoku', 'dice', 'pipparade'], h: 'Big wins build for free', t: 'Pip Town: a big win gives that game\u2019s lot a free next stage, 1 a week. A win vs Hard, a top Sudoku, a Pip Climb run at L3 or more, or a Pip Parade Hard boss.' }
    ] },
    { version: 'v1.229.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: your Collection', t: 'Pip Passport: a new Collection tab. Every look and map in one place. A locked one shows its task and how far you are. Tap Claim when it is ready.' },
      { g: ['xiangqi', 'chess', 'gomoku', 'animalchess', 'mancala'], h: 'New board and piece looks', t: 'Chinese Chess, Chess, Gomoku, Animal Chess and Mancala: new looks under the board, like Dry Plain, Lantern, Marble and Bamboo. Win games to open them, or buy them sooner with Pennies.' },
      { g: ['xiangqi', 'piprails'], h: 'Worlds and looks open by play', t: 'Chinese Chess Modern pieces, the Meadow camp board, and the Pip Rails worlds and Night maps now open by play. Your old wins and quests count. Malaysia Day and each default look stay free.' },
      { g: ['piprails'], h: 'Friends see every map', t: 'Pip Rails: Host only opens every world, Day and Night, and a Player phone plays the map the host picks. Only Solo and Host + Play have locks.' },
      { g: ['app'], h: 'New: Festival weeks', t: 'Home: Festival weeks. Each week one group is in the spotlight: its first win of the day in a game pays 2 Pennies. 5 wins that week give its week sticker.' }
    ] },
    { version: 'v1.228.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: Pip Town', t: 'Pip Passport: new Pip Town. Every game you have a stamp for gets a lot. Build it for 30 Pip Pennies, light it up after 5 days you played it, and raise its flag after 12.' },
      { g: ['app'], h: 'Dress up your Pip', t: 'Pip Town: meet your Pip. Dress it in hats, coats and badges. Buy some with Pennies; win others by playing your games on more days. Looks never change a game.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'target'], h: 'Play a missed daily', t: 'Sudoku, CalcuDoku, Futoshiki, Skyscrapers and Target Sums: missed a daily? Play one from the last 7 days for 3 Pennies in the Passport, 1 a day. A win puts a late stick on that day.' },
      { g: ['app'], h: 'Pip Town on Home', t: 'Home: a Pip Town card shows your Pip and your newest buildings. Linked games off pauses building and new looks; your town and your Pip stay.' }
    ] },
    { version: 'v1.227.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: a Weekly Tour', t: 'Pip Passport: new Weekly Tour. 5 tasks a week, the same on every phone. Each task gives 2 Pip Pennies, all 5 give 10 more. Swap one task a week for 4.' },
      { g: ['app'], h: 'Day streak and freezes', t: 'Pip Passport: a new Day streak. Win or finish any game each day. Every 7th day in a row gives 5 Pennies. A streak freeze for 8 Pennies saves a missed day.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'Pip hints for number grids', t: 'Sudoku, CalcuDoku, Futoshiki and Skyscrapers: buy a Pip hint in the Passport for 2 Pennies. It fills one right digit. Not in a daily or a Challenge, and the win counts as helped.' },
      { g: ['app'], t: 'Linked games off pauses the Tour, the streak and Pip hints. Your streak waits for you.' }
    ] },
    { version: 'v1.226.0', date: '2026-12-28', items: [
      { g: ['dice'], h: 'Linked pacts in Pip Climb', t: 'Pip Climb: every class gets a new pact. Each one opens only with a task in another game. The Pacts tab says which.' },
      { g: ['sudoku', 'dice'], h: 'New Sudoku Challenge mode', t: 'Sudoku: new Challenge button. A shuffled Master or Extreme puzzle, Assist off, 2 mistakes at most, first try. Win it to open Marked Deck in Pip Climb.' },
      { g: ['bugpath'], h: 'New Pen Pals tree row', t: 'Bug Path: a new Common row, Pen Pals: Tally, Ruler and Spare Key. Each one opens with a task in another game.' },
      { g: ['piprails'], h: 'Pip Rails quest prizes', t: 'Pip Rails: solo quests now give Pip Pennies, stickers and a Passport frame at 2, 4 and 8 quests in a world.' },
      { g: ['pipswap', 'pipparade', 'bugpath', 'dice', 'pipfarm'], h: 'Pennies for big wins', t: 'Pip Passport: a Linked unlocks list with each task and a Go button. Bosses, new worlds and classes give Pennies once. Pip Farm can trade pips for 2 Pennies a day.' }
    ] },
    { version: 'v1.225.1', date: '2026-12-27', items: [
      { g: ['app'], h: 'Back up your saves', t: 'Back up and restore your saves. On iPhone each home screen icon keeps its own saves, so a new Pip Games icon starts empty.' },
      { g: ['app'], t: 'Moving to a new icon or phone? In the old one open the menu, Configuration, Back up saves, then Share the file or Copy the code. In the new one tap Restore saves.' },
      { g: ['app'], t: 'Restore saves checks the backup and shows what is in it. Replace all keeps a copy of your old saves, so Undo restore puts them back. Nothing is sent anywhere.' }
    ] },
    { version: 'v1.225.0', date: '2026-12-27', items: [
      { g: ['piprails'], h: 'Solo progress on every world', t: 'Pip Rails: each world card now shows your Solo progress: quests done out of 8, your best on the Day and Night maps with its rating, and your Solo games there.' },
      { g: ['piprails'], h: 'A crown for all 8 quests', t: 'Pip Rails: finish all 8 quests on a world and its card gets a gold crown. The Day and Night buttons show your best on that map.' },
      { g: ['piprails'], t: 'Pip Rails: best scores and games on each map count from this version on. Quests you already did still show.' }
    ] },
    { version: 'v1.224.0', date: '2026-12-27', items: [
      { g: ['bugpath'], h: 'World progress at a glance', t: 'Bug Path: see how much of each world is done. Each world card now shows Stages, Swarm and Challenges as small bars, with how many of 5 you have.' },
      { g: ['bugpath'], t: 'Bug Path: a world with every star, every stage won in Swarm and every challenge gold gets a gold crown.' },
      { g: ['bugpath'], t: 'Bug Path: on a world map, each stage you have won has a green tick and its stars under it. Gold stars are won, outlines are still to get.' }
    ] },
    { version: 'v1.223.0', date: '2026-12-27', items: [
      { g: ['app'], h: 'New: Pip Passport', t: 'Linked games: your wins now count across the app. Every first win in a game puts its stamp in your new Pip Passport and gives Pip Pennies.' },
      { g: ['pipswap'], h: 'Maths dailies send Snaps', t: 'Linked games: win any Maths daily and get a Snap for Pip Swap. Win 3 different Maths dailies in a day for a Spool.' },
      { g: ['pipswap'], h: 'Snap and Spool items', t: 'Pip Swap: new Snap and Spool items. Tap one by the goals, then a plain button, and it turns into that special. Not on a boss\'s first try.' },
      { g: ['pipswap'], t: 'Linked games: a coin chip by Search shows your Pennies, and a red badge says when items wait. The Rewards card on Home lets you Claim them, or just open Pip Swap.' },
      { g: ['app'], t: 'Linked games: turn it off in Configuration. You keep what you have, and nothing new comes in.' }
    ] },
    { version: 'v1.222.0', date: '2026-12-27', items: [
      { g: ['piprails'], h: 'Card history on every phone', t: 'Pip Rails: look back at the cards. Every phone now shows this round\'s cards in the order they came. Tap the row to see every round.' },
      { g: ['piprails'], t: 'Pip Rails: on a Host only phone, the cards so far sit big under Flip. The newest is the biggest. Earlier rounds are listed below.' },
      { g: ['piprails'], h: 'Simpang you cannot miss', t: 'Pip Rails: a Simpang is now hard to miss. A dark banner says what to do, and a yellow Y marks each stop of your line you may leave from.' },
      { g: ['piprails'], h: 'Livelier start stops', t: 'Pip Rails: no more dead starts. Every start stop on all 10 maps now has more stops and shapes close by, so your first moves give real choices.' },
      { g: ['piprails'], t: 'Pip Rails: a game saved on a map that changed shows the map was updated note.' }
    ] },
    { version: 'v1.221.1', date: '2026-12-27', items: [
      { g: ['pipswap'], h: 'No more hair on the screen', t: 'Pip Swap: no more thin thread lines that look like a hair on your screen. The thread behind How to play is now short, thick and stitched, and the art there is softer so the words stand out.' },
      { g: ['pipswap'], t: 'Pip Swap: on the world maps the floating thread snips are thick stitched bits, the needle hangs on a thick red thread, and the wood lines in The Tailor’s Bench are softer.' }
    ] },
    { version: 'v1.221.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'Tend adds +1', t: 'Pip Farm: Tend now adds 1 to a die instead of rolling it. A 4 becomes a 5, and a gold +1 pops up on the die.' },
      { g: ['pipfarm'], t: 'Pip Farm: tend a 5 and it becomes a 6 with a gold lock: it stays a 6 for the first 5 rolls of the next harvest.' },
      { g: ['pipfarm'], h: 'Your farm grows with the shop', t: 'Pip Farm: every shop level now adds something to your farm. Baskets, then a crate and a hand cart for Harvest size, a coat and a second scarecrow, a stone wall, a windmill pump and more.' },
      { g: ['pipfarm'], t: 'Pip Farm: a new thing pops in when you buy it. Your farm shows the things for the levels you already have.' }
    ] },
    { version: 'v1.220.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'See the whole map first', t: 'Pip Rails: a new See the whole map button when you pick the world. It opens the real map, big, by Day or by Night. Pinch, drag or tap + and - to look closer. Close it with X or Back.' },
      { g: ['piprails'], h: 'Fairer Night map', t: 'Pip Rails: on the Malaysia Night map, most hibiscus stops sat in the east and most kites in the west. Now each shape is spread out. Banner Realms Night too.' }
    ] },
    { version: 'v1.219.0', date: '2026-12-26', items: [
      { g: ['pipswap'], h: 'Restart, Leave and clear stars', t: 'Pip Swap: a new Menu button above the board. Restart the level for a fresh try, or leave to the world map. A boss restarts on its same board.' },
      { g: ['pipswap'], t: 'Pip Swap: on the world map, a won level has a green tick and a star tag under it. Gold stars are the ones you have; empty ones are still to get.' },
      { g: ['pipswap'], t: 'Pip Swap: each world card shows Easy, Medium and Hard as little bars, like Easy 10/10, Hard 2/5. It also shows Boss 1 and Boss 2, beaten or not. A world with every level won gets a gold crown.' },
      { g: ['pipswap'], t: 'Pip Swap: the end-of-level bonus, where moves left turn into Zips, now takes about 1.5 seconds however many moves you have. Tap to skip it. Your score is the same.' }
    ] },
    { version: 'v1.218.1', date: '2026-12-26', items: [
      { g: ['gomoku', 'chess', 'xiangqi'], h: 'Big boards on tablets', t: 'Gomoku, Chess and Chinese Chess: on an iPad or tablet the board now fills the screen. It grows to the widest size that still leaves the buttons in view, so you never scroll.' },
      { g: ['gomoku'], h: 'New: Hints On or Off', t: 'Gomoku: a new Hints switch, On or Off, in New game and under the ! button. Off hides every threat mark, for you and the other side, against a friend or the computer. Your pick is kept.' }
    ] },
    { version: 'v1.218.0', date: '2026-12-26', items: [
      { g: ['xiangqi'], h: 'Modern board: a meadow camp', t: 'Chinese Chess: the Modern board is now a meadow. Grass, small bushes and a plank bridge over the river. Each palace has two flags in its side\'s colour.' },
      { g: ['xiangqi'], t: 'Chinese Chess: in dark mode the meadow turns to night: dark grass and a dim river.' },
      { g: ['xiangqi'], t: 'Chinese Chess: the river shimmers and the flags wave for a moment when the board opens. All still if you turn motion down.' },
      { g: ['xiangqi'], t: 'Chinese Chess: the scenery stays off the points, so every tap and mark reads as before. Traditional is unchanged.' }
    ] },
    { version: 'v1.217.0', date: '2026-12-26', items: [
      { g: ['app'], h: 'New name: Pip Games', t: 'The app is now called Pip Games. On your home screen the icon says Pip Games, so it is easy to spot.' },
      { g: ['app'], t: 'Your games, saves and stats stay just as they were. The web address does not change.' }
    ] },
    { version: 'v1.216.0', date: '2026-12-26', items: [
      { g: ['pipflip'], h: 'New: Thorny mode', t: 'Pip Flip: a new Thorny mode. Pick Cards: Thorny in New game for 11 mean cards. Classic stays the default and does not change.' },
      { g: ['pipflip'], t: 'Pip Flip: in Thorny, a Stay is not safe. Pinch takes a player\'s biggest number, Knock throws it away, and Nudge makes a player flip 1 card, then stay.' },
      { g: ['pipflip'], t: 'Pip Flip: Thorn cards take 2 to 8 points off the player you give them to, and Half halves their numbers. A round never goes below 0.' },
      { g: ['pipflip'], t: 'Pip Flip: Sweep 7 clears your other cards when it lands. Twin 12 lets you hold two 12s. Gust and Nap still never hit a player who stayed.' }
    ] },
    { version: 'v1.215.0', date: '2026-12-26', items: [
      { g: ['seabattle'], h: 'New 5 × 5 Classic mode', t: 'Sea Battle: a new 5 × 5 Classic card on the New game screen. A quick, true classic game for 2 players on one phone.' },
      { g: ['seabattle'], t: 'Sea Battle: 5 × 5 Classic has 3 ships: Cruiser 3, Submarine 2, Destroyer 2. One shot a turn: hit, miss or sunk. No weapons, no defenses.' },
      { g: ['seabattle'], t: 'Sea Battle: big squares on a small phone. 5 × 5 games and their best accuracy are kept apart from the bigger seas.' }
    ] },
    { version: 'v1.214.0', date: '2026-12-26', items: [
      { g: ['xiangqi'], h: 'New: Modern pieces', t: 'Chinese Chess: new Modern pieces. Each piece is a small figure seen from above: the general has a crown, the chariot is a cart, the cannon has a long barrel.' },
      { g: ['xiangqi'], t: 'Chinese Chess: Modern also brings a clean sand board with a blue river and shaded palaces. Red and Black keep their colours, and each side faces the other.' },
      { g: ['xiangqi'], t: 'Chinese Chess: pick Pieces: Traditional or Modern in the New game box, or under the board. Your pick is kept. Traditional stays the default.' },
      { g: ['xiangqi'], t: 'Chinese Chess: How to play shows which Modern figure is which piece, for both sides. Works in light and dark.' }
    ] },
    { version: 'v1.213.0', date: '2026-12-26', items: [
      { g: ['gomoku'], h: 'New game: Gomoku', t: 'Gomoku: a new two-player game. Put 5 stones in a row to win: across, down or on a slant. Black goes first on a 15 x 15 board.' },
      { g: ['gomoku'], t: 'Gomoku: play a friend on one phone, or the computer. Easy misses things, Medium blocks your fours, Hard blocks your threes too.' },
      { g: ['gomoku'], t: 'Gomoku: tap a point to see your stone, tap again to place it. One tap places at once. Numbers shows the order of the moves.' },
      { g: ['gomoku'], t: 'Gomoku: the ! button rings the points where the other side makes five next move. Undo, pause, face-to-face and stats are there too.' }
    ] },
    { version: 'v1.212.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'Night maps for every world', t: 'Pip Rails: every world now has 2 maps. A is the day map you know. B is a night map with its landmarks, start stops and flyovers in new places.' },
      { g: ['piprails'], t: 'Pip Rails: the night maps glow. Each stop sits under a soft lamp, windows are lit and stars are out. Stops, lines and icons stay easy to see.' },
      { g: ['piprails'], t: 'Pip Rails: after you pick a world, tap Day or Night. Each has a small picture of its map. Your last pick is kept.' },
      { g: ['piprails'], t: 'Pip Rails: each world keeps its own rule on both maps. Solo quests are shared by the 2 maps of a world. Each night map has its own score bands.' }
    ] },
    { version: 'v1.211.3', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'Zoom in, see your moves', t: 'Pip Rails: a Zoom button under the map. One tap shows only your moves: the ends of your line and the stops this card can reach. Tap again for the whole map.' },
      { g: ['piprails'], t: 'Pip Rails: zoomed in, the map follows your line as it grows. Drag to look around, pinch to zoom more. Taps still hit the stop you mean.' },
      { g: ['piprails'], t: 'Pip Rails: the stops you can reach now glow and pulse a little. The other stops and tracks fade while a card is in play, on all 5 maps.' }
    ] },
    { version: 'v1.211.2', date: '2026-12-26', items: [
      { g: ['chess'], np: 1, h: 'Steadier checks', t: 'Checks only: the Chess computer tests run on a pretend clock, so a busy machine no longer fails them. Nothing about play changed.' },
      { g: ['xiangqi'], np: 1, t: 'Checks only: the Chinese Chess computer tests run on a pretend clock too. Chinese Chess plays the same.' }
    ] },
    { version: 'v1.211.1', date: '2026-12-26', items: [
      { g: ['animalchess'], np: 1, h: 'Steadier checks', t: 'Checks only: the Animal Chess computer tests run on a pretend clock, so a busy machine no longer fails them. Nothing about play changed.' },
      { g: ['snake'], np: 1, t: 'Checks only: the Snake speed test runs on a pretend clock too. Snake plays the same.' }
    ] },
    { version: 'v1.211.0', date: '2026-12-26', items: [
      { g: ['app'], h: 'Home button, stats in each game', t: 'Home: a Home button at the left of the top bar takes you to My games from Categories, Stats, search or About. On My games it is grey.' },
      { g: ['app'], t: 'Home: each game\'s (i) sheet shows Your stats for that game: played, won, streaks and bests. A game with no stats shows none.' },
      { g: ['app'], t: 'Home: Stats in the menu is now a short list, one row a game with its key number. Tap a row to open that game\'s stats.' },
      { g: ['app'], t: 'Home: your stats are the same as before. Nothing was moved or reset.' }
    ] },
    { version: 'v1.210.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'Each world explains its rule', t: 'Pip Rails: each world card is taller and says how its rule works, with a small picture.' },
      { g: ['piprails'], t: 'Pip Rails: tap the ? bar on a world card for its full help: how it works, how it scores, and one example turn. Malaysia\'s explains the classic rules.' },
      { g: ['piprails'], t: 'Pip Rails: the 8 flyovers on each world are spread over the map, not bunched in one place. Sundered Shores had the worst bunch.' },
      { g: ['piprails'], t: 'Pip Rails: on a small phone, the host\'s Flip button stays on screen. The goals sit under it.' },
      { g: ['piprails'], t: 'Pip Rails: Pebble Wilds now says it plainly: arenas in a run count in any order, as they always did.' }
    ] },
    { version: 'v1.209.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'Lock your 6s', t: 'Pip Farm: a plot that shows a 6 is now locked till the next harvest. Chores skip it, so tend the others and chase more 6s. A small lock shows on it.' },
      { g: ['pipfarm'], t: 'Pip Farm: a 6 your chore rolls is kept, with a gold lock. In the next harvest it stays a 6 for the first 5 rolls.' },
      { g: ['pipfarm'], t: 'Pip Farm: the plots take less room, so the Scarecrow, the Rain barrel and its bucket stand bigger at the top of the field, and the Fence runs along the bottom.' },
      { g: ['pipfarm'], t: 'Pip Farm: when a guard stops an event you see it: crows fly off the Scarecrow, a mole bumps the Fence, the barrel splashes the field.' }
    ] },
    { version: 'v1.208.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'New: Solo quests', t: 'Pip Rails: Solo quests. Each world has 8, from easy to hard. Finish a Solo game to tick the ones you meet. They stay done.' },
      { g: ['piprails'], t: 'Pip Rails: pick a world in Solo to see Quests 5 / 8 on it. Tap Solo quests on this world for the list.' },
      { g: ['piprails'], t: 'Pip Rails: the final score lists the world\'s quests. A new tick pops, and a note names the quest.' },
      { g: ['piprails'], t: 'Pip Rails: each world has a quest for its own rule, like All roads to KL, Arena run of 4, Bridge builder, Through both gates and Stair climber.' }
    ] },
    { version: 'v1.207.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'A harvest every minute', t: 'Pip Farm: the dice no longer roll every few seconds. Once a minute a calm harvest comes in: it rolls your field many times and pays them all, as much as before. A ring shows when the next one comes.' },
      { g: ['pipfarm'], t: 'Pip Farm: the Auto-roller is now Harvest size. Each level adds rolls to the harvest, at the same prices. Your level and your pips stay the same.' },
      { g: ['pipfarm'], t: 'Pip Farm: tap a plot for a chore. Your farmer runs over, rolls that die and you get its pips. A tended plot pays 20% more in the next harvest, then rests 12 s while its watering can fills.' }
    ] },
    { version: 'v1.206.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'New: 4 worlds', t: 'Pip Rails: 4 new worlds, each with its own rule. Pebble Wilds: arenas in order. Sundered Shores: 3 bridges. Banner Realms: 2 gates in an ice wall. Hollowmere Vale: moving stairs.' },
      { g: ['piprails'], t: 'Pip Rails: New game has 3 steps. Swipe to pick this phone (Player, Host + Play, Solo, Host only), then the world, then your pencil. It remembers your last pick.' },
      { g: ['piprails'], t: 'Pip Rails: Hollowmere Vale stairs go Sun, Moon, Star, or pick Random stairs: the host shows them and players tap the same. Each world has its own Solo score bands.' },
      { g: ['piprails'], t: 'Pip Rails: this round\'s line is a big chip with its score. Flyover and junction points show under it: tap one to see it. Flyover badges now sit over the track.' },
      { g: ['piprails'], t: 'Pip Rails: a Player phone shows how many of each card are left this round. Tap the count to see all 11 cards.' }
    ] },
    { version: 'v1.205.4', date: '2026-12-26', items: [
      { g: ['nonogram', 'wordhunt', 'klondike'], np: 1, t: 'Checks only: the Nonogram, Word Hunt and Klondike speed tests count the work, so a busy machine no longer fails them. Nothing about play changed.' }
    ] },
    { version: 'v1.205.3', date: '2026-12-26', items: [
      { g: ['bugpath'], h: 'Tower limit and taps fixed', t: 'Bug Path Challenge: the tower limit counts only the towers you built. Candy Press cubes and bases do not count, so selling one tower frees a slot at once.' },
      { g: ['bugpath'], t: 'Bug Path: Build and Upgrade work on the first tap, even on a busy wave. Before, the menu could redraw under your finger, and the tap was lost.' }
    ] },
    { version: 'v1.205.2', date: '2026-12-25', items: [
      { g: ['pipswap'], h: 'Felt easier to see', t: 'Pip Swap: felt is easier to see under every button. A button on felt is a little smaller, so a ring of felt shows round it, and felt has a dark stitched edge. 2 layers of felt show a second stitch.' }
    ] },
    { version: 'v1.205.1', date: '2026-12-25', items: [
      { g: ['dice'], h: 'Sidestep and Barbs even', t: 'Pip Climb Archer: Sidestep, on the Short Bow tree, now has a 25% chance to Duck on a 4 shot, not 30%. It was a little ahead of Barbs; now the two are close.' }
    ] },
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
    ] },
    { version: 'v1.196.2', date: '2026-12-25', items: [
      { g: ['dice'], h: 'The Grudge Mace hits harder', t: 'Pip Climb: the Grudge Mace hits harder: your die plus your Grudge \u00d71.75 (was \u00d71.25). With a full tree, level 3 and every threat on, it now wins about 1 run in 5 (was 1 in 8).' }
    ] },
    { version: 'v1.196.1', date: '2026-12-25', items: [
      { g: ['pipparade'], h: 'A softer Sock Pile', t: 'Pip Parade: Laundry Chute floor 2, the Sock Pile, is a little softer on days with no Brew, so the day without Brew and Nip is fair again.' }
    ] },
    { version: 'v1.196.0', date: '2026-12-25', items: [
      { g: ['pipswirl'], h: 'New: Swirl Rush meter', t: 'Pip Swirl: Swirl Rush, an extra you can turn on in camp. Combos past 3 fill a meter; when it is full, tap groups of 3+ orbs for a bonus on your next drag.' },
      { g: ['pipswirl'], t: 'Pip Swirl: Swirl Rush is off unless you turn it on, and nothing changes when it is off. No clock gives 6 calm taps; with reduced motion, On is No clock.' }
    ] },
    { version: 'v1.195.0', date: '2026-12-25', items: [
      { g: ['pipparade'], t: 'Pip Parade: the Laundry Chute opens after 3.5 The Tub. Climb 10 floors a day. Each day some heroes sit out, so every hero gets its turn to shine. New floors give dust.' },
      { g: ['pipparade'], t: 'Pip Parade: Keepsakes. A shelf of 12 little trophies for odd things you do, and one secret. Just for fun: no stats.' },
      { g: ['pipparade'], t: 'Pip Parade: if the page closes between two Gauntlet bosses, your run waits on Home. Go on, or take the dust so far.' }
    ] },
    { version: 'v1.194.0', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: Hard stages. Beat a world\'s boss to open its Hard side: stronger foes, sooner big hits, and a Mousetrap in every wave that bites back at a 3-chain.' },
      { g: ['pipparade'], t: 'Pip Parade: the Gauntlet opens after the Dust King. Four Hard bosses in a row; your party keeps its HP. After each one, go on or take the dust so far. Lose, and that run\'s dust is gone.' },
      { g: ['pipparade'], t: 'Pip Parade: the Stairs and the Attic stages before their bosses are more even now: about 3 in 4 wins for a party at the level you usually have there.' }
    ] },
    { version: 'v1.193.1', date: '2026-12-25', items: [
      { g: ['pipswap'], t: 'Pip Swap: level 3.17 (Jar mix) gives 26 moves, not 24, so it is fair again with the new way buttons drop in. Your stars stay.' }
    ] },
    { version: 'v1.193.0', date: '2026-12-25', items: [
      { g: ['pipswap'], t: 'Pip Swap: 3 new worlds, 60 new levels. World 5, the Embroidery Hoop: run the gold thread from the pin to its form. Lint, knots and mildew on the path stop it.' },
      { g: ['pipswap'], t: 'Pip Swap: World 6, the Pincushion: swipe the needle onto a button next to it, one step a move, and walk it to the pincushion. Buttons stop on the needle.' },
      { g: ['pipswap'], t: 'Pip Swap: World 7, the Dye Pot: blue buttons and blasts dye the indigo cloth. Combo orders ask you to swap two specials together.' },
      { g: ['pipswap'], t: 'Pip Swap: each new world starts with an easy level and a tip. How to play has the new pieces.' }
    ] },
    { version: 'v1.192.0', date: '2026-12-25', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: Bloom. A hero at Lv 3 can Bloom to Lv 4: pay 30 shards of its kind and 2 Crests, then win its Bloom fight alone.' },
      { g: ['pipswirl'], t: 'Pip Swirl: a Bloomed hero keeps its Lv 3 numbers and adds one passive, like Brine\u2019s Hold Fast: once a fight, a knockout hit leaves 1 HP.' },
      { g: ['pipswirl'], t: 'Pip Swirl: small messages at the bottom no longer block a tap on a button under them.' }
    ] },
    { version: 'v1.191.1', date: '2026-12-25', items: [
      { g: ['bugpath', 'seabattle', 'kingdoms', 'shapearea', 'app'], np: 1, t: 'Bug Path, Sea Battle, Kingdoms, Shape Area and the home page load in smaller parts. Nothing about play changed.' }
    ] },
    { version: 'v1.191.0', date: '2026-12-25', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: Duo moves. Two partners side by side with both skills ready (like Cinder + Coalby): tap the star between their cards. Both skills fire, plus a bonus.' },
      { g: ['pipswirl'], t: 'Pip Swirl: every hero is Fur, Wing or Hardy. 3 of one kin on the team turn on a kin bond: Warm Coats, Flock or Hard Hides.' },
      { g: ['pipswirl'], t: 'Number puzzles: a speed check in the tests no longer fails when the computer is busy. The puzzles stay the same.' }
    ] },
    { version: 'v1.190.0', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: 4 new charms, one from each of the first four bosses: Pillow Fort, Ice Cube, Bath Salts and the Wind-up Key. A locked charm says which boss opens it.' },
      { g: ['pipparade'], t: 'Pip Parade: Tricks. A hero at level 5 fills 8 silver pips from its blocks, then a silver block drops in: its skill as a 3-chain with the bonus.' },
      { g: ['pipparade'], t: 'Pip Parade: 9 levels now, and they come a little slower, so later worlds still ask for the right party. Your heroes keep their levels. The Top Step and the Dust Throne hit a bit harder.' },
      { g: ['pipparade'], t: 'Pip Parade: hero and Captain names no longer get cut on a small phone.' }
    ] },
    { version: 'v1.189.0', date: '2026-12-25', items: [
      { g: ['pipfarm'], h: 'Crows, moles and storms', t: 'Pip Farm: farm events while you play: crows, a mole, weeds or a storm. Tap the plot (or the button) before time runs out. Nothing happens while you are away; turn them off in How to play.' },
      { g: ['pipfarm'], t: 'Pip Farm: a storm can flatten one die a day. Rebuild it at half price. Guards (Scarecrow, Fence, Rain barrel) stop some events for you.' },
      { g: ['pipfarm'], t: 'Pip Farm: the seed bag holds 60. Extra seeds, acorns and diary stamps make Gold seeds for perks at the Seed stall. Old farms keep every seed.' },
      { g: ['pipfarm'], t: 'Pip Farm: Today has 3 small quests a day, a reroll, a chest and a diary stamp. Each day has weather, and there are 6 new goals.' },
      { g: ['pipfarm'], t: 'Pip Farm Trade: the first trade of the day costs 100M; each more that day costs 5 times the one before. So you choose which games get a gift.' }
    ] },
    { version: 'v1.188.1', date: '2026-12-24', items: [
      { g: ['dice'], np: 1, t: 'Pip Climb loads in smaller parts. Nothing about play changed.' }
    ] },
    { version: 'v1.188.0', date: '2026-12-24', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: Long Climb, a new place to build after Sun Peak. Once a day: 20 waves of random foes, each a bit harder. Every 5th wave heals 30%.' },
      { g: ['pipswirl'], t: 'Pip Swirl: leave the climb any time and keep what you earned: +3 shards every 5 waves, +1 Crest for all 20. A new climb each day.' },
      { g: ['pipswirl'], t: 'Pip Swirl: lost a fight twice in a row? A friend offers help. Only the friend\u2019s leader skill joins; stars and drops stay the same.' }
    ] },
    { version: 'v1.187.0', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: Relay. After a 3-chain, tap another hero: its blocks hit one size bigger. One block fires as two, two fire as three with the bonus. A bar over the lane and a glow show it for 3 seconds.' },
      { g: ['pipparade'], t: 'Pip Parade: a small clock by each foe with a big hit shows when it comes. Peg Shot and Volley, Zap Frost and Nip Trip push it back.' },
      { g: ['pipparade'], t: 'Pip Parade: Errands. Up to 3 small goals on the world screen, like Win 2.3 with Zap or Fire 3 Relays. Take a done one for XP to a hero or dust. Each world has a 3-step errand that leads to its boss.' },
      { g: ['pipparade'], t: 'Pip Parade: the Hallway is easier for a first-time player. The Warm Bottle heals 40 and shields 20 (was 60 and 30). The Spring Lord hits a little less often. Your stars stay.' }
    ] },
    { version: 'v1.186.1', date: '2026-12-24', items: [
      { g: ['pipfarm', 'pipparade'], np: 1, t: 'Checks only: the Pip Farm Trade test now uses today\u2019s Pip Parade save. Gifts to Pip Parade always worked; nothing in the games changed.' }
    ] },
    { version: 'v1.186.0', date: '2026-12-24', items: [
      { g: ['pipswap'], t: 'Pip Swap: new buttons now drop in only at the top of the board. Under a hole or lint, a button slides in from the side.' },
      { g: ['pipswap'], t: 'Pip Swap: level 1.10 (Hourglass) fills its bottom through the middle, then spreads left and right.' },
      { g: ['pipswap'], t: 'Pip Swap: level 1.17 (Two islands): buttons that leave the left side drop into the right side. Your stars stay.' }
    ] },
    { version: 'v1.185.0', date: '2026-12-24', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: smart aim. With no foe tapped, your heroes hit a foe they can beat, else the next one to strike. Tap a foe to aim yourself; tap it again for smart aim.' },
      { g: ['pipswirl'], t: 'Pip Swirl: a red cracked heart and a red HP bar warn you when the next strikes can knock your team out.' },
      { g: ['pipswirl'], t: 'Pip Swirl: a set of 5 or more leaves a Gleam orb. A Gleam counts as 2 orbs in a set.' },
      { g: ['pipswirl'], t: 'Pip Swirl: win a stage with 3 stars to open its Steep path: tougher foes and a trick foe. 4 new foes: Burr Beetle, Prism Crab, Foam Frog and Tick Cricket.' },
      { g: ['pipswirl'], t: 'Pip Swirl: Brook (stage 2) is easier with only the 3 start heroes.' }
    ] },
    { version: 'v1.184.0', date: '2026-12-24', items: [
      { g: ['pipswap'], t: 'Pip Swap: items! The first one is +3 Moves. Tap it by the goals in a level, or use it when you run out of moves to keep going.' },
      { g: ['pipswap'], t: 'Pip Swap: moves from an item never count for stars, so stars still come from the level\u2019s own moves. Your saved stars never go down. Items are for levels, not the Daily.' },
      { g: ['pipfarm', 'pipswap'], t: 'Pip Farm: a new Trade. 100M pips sends one +3 Moves to Pip Swap, once a day. Pip Swap shows your bag on the level card.' }
    ] },
    { version: 'v1.183.3', date: '2026-12-24', items: [
      { g: ['bugpath'], h: 'Bigger buttons, easy taps', t: 'Bug Path: the Worlds back button and the marks chip on Home are a little bigger, so they are easy to tap.' }
    ] },
    { version: 'v1.183.2', date: '2026-12-24', items: [
      { g: ['pipswap'], t: 'Pip Swap: level 1.9 (Spool it) is fair now. It asks for 22 green, not 30, and gives 15 moves, not 13. Green drops as often as every other colour.' },
      { g: ['pipswap'], t: 'Pip Swap: World 1 is easier for a first-time player. Its levels give more moves. No goal asks for more than about 1.5 of a colour a move. Your stars stay.' }
    ] },
    { version: 'v1.183.1', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: the world screen is calmer. Labels no longer sit on the cards, a stop shows its number and stars, and loot is a small gift.' },
      { g: ['pipparade'], t: 'Pip Parade: the Captain row shows once a hero can be Captain. On a turned phone the world name shows and Start sits at the top.' }
    ] },
    { version: 'v1.183.0', date: '2026-12-24', items: [
      { g: ['pipflip'], t: 'Pip Flip: Table view for 2 players. Lay the phone flat between you: the far side turns to face its player, the right way up.' },
      { g: ['pipflip'], t: 'Pip Flip: in Table view each of you has your own Flip and Stay. Only the player whose go it is can tap, and that side says Your go.' },
      { g: ['pipflip'], t: 'Pip Flip: pick Same side or Table in New game, or tap Table view during a game. Your pick is kept. The round box shows for both of you.' }
    ] },
    { version: 'v1.182.0', date: '2026-12-24', items: [
      { g: ['bugpath'], t: 'Bug Path: coloured bugs. Red bugs take a quarter from fire, yellow bugs a quarter from lightning, and blue bugs never get wet. Each has a small badge, and the next-wave list shows it.' },
      { g: ['bugpath'], t: 'Bug Path: many stages now have a theme, like flyers, shields, hidden bugs or one colour. Late waves bring Elites of that kind. The stage card names the theme.' },
      { g: ['bugpath'], t: 'Bug Path: Pond Edge, Trunk Room, Car Bay and Skylight have two roads far apart, so one tower cannot guard both.' },
      { g: ['bugpath'], t: 'Bug Path: 7 challenges now use your tree rows for their towers. Lose once, and the sheet shows the row that helps, with a free Use it switch.' },
      { g: ['bugpath'], t: 'Bug Path: new tree picks Dry Bolt (Storm Rod) and White Heat (Torch), and Fire and Lightning filters on Pick your towers.' }
    ] },
    { version: 'v1.181.0', date: '2026-12-24', items: [
      { g: ['pipswap'], t: 'Pip Swap: 2 new worlds, 40 new levels. The Button Jar brings orders (make Zips or Snaps), double knots and mildew that grows. The Tailor\u2019s Bench brings bobbins that count down and needle eyes.' },
      { g: ['pipswap'], t: 'Pip Swap: swipe a Zip or Snap any way and it fires, even with no line. It costs one move.' },
      { g: ['pipswap'], t: 'Pip Swap: stars now come from the moves you have left when you meet the goal. The level card shows them, like 2 stars: 4 left, 3 stars: 8 left. Your stars from before stay.' },
      { g: ['pipswap'], t: 'Pip Swap: a new map. Pick a world from the cards, then a level on its road. Each world teaches its own things, one easy level first.' },
      { g: ['pipswap'], t: 'Pip Swap: How to play lists all 6 combos, and the hint shows a combo when one is ready. Levels were tuned for a real player, not a perfect one.' }
    ] },
    { version: 'v1.179.0', date: '2026-12-24', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: the Library and each hero card show Lv 1, Lv 2 and Lv 3 side by side: skill turns, leader skill and cost. Your level is marked, with the next cost.' },
      { g: ['pipswirl'], t: 'Pip Swirl: team skills. Some heroes help each other, like Ember + Wave (Steam: +1 s drag) or Sun + Moon (Twilight: a 5+ combo turn counts 1 more). 9 in all, up to 2 on.' },
      { g: ['pipswirl'], t: 'Pip Swirl: your team skills show on the team screen and the stage card. The Library has a Teams page with all of them.' }
    ] },
    { version: 'v1.178.2', date: '2026-12-24', items: [
      { g: ['pipswirl'], t: 'Pip Swirl: stages 2 to 7 are easier. Foes have less HP, so fights are shorter. You do not need huge combos: 2 or 3 sets a drag is enough early on.' },
      { g: ['pipswirl'], t: 'Pip Swirl: Sun Peak, the last stage, is still a real test. Bring the heroes you earned, or plan longer drags.' },
      { g: ['pipswirl'], t: 'Pip Swirl: each foe shows its HP number on its bar, and the dials are bigger. A stage card says what its foes are weak to, like Weak to: Leaf.' },
      { g: ['pipswirl'], t: 'Pip Swirl: lost a fight? The card gives you one tip for next time.' },
      { g: ['pipswirl'], t: 'Pip Swirl: Moon Gate Big Sets week: foes have a quarter of their HP now. The Trials, Straight Maze, Moon Gate and Boss Rush are a bit easier too.' }
    ] },
    { version: 'v1.178.1', date: '2026-12-24', items: [
      { g: ['dice'], t: 'Pip Climb balance: the Bear\u2019s boost deals 3 more on an attack card, not 5. Block cards still block 4 more. Bear- is the same (2 and 2).' }
    ] },
    { version: 'v1.178.0', date: '2026-12-24', items: [
      { g: ['pipswap'], t: 'New game: Pip Swap (Quick play). Swap two sewing buttons side by side to make 3 in a line. 40 levels in 2 worlds, and a Daily level.' },
      { g: ['pipswap'], t: 'Make specials: 4 in a line is a Zip (clears its row or column), an L or T is a Snap (3 \u00d7 3), 5 in a line is a Spool (clears one kind). Swap two specials for a combo.' },
      { g: ['pipswap'], t: 'Goals: score, collect, felt, thimbles, lint and knots. Moves left at the end turn into Zips. Stars at the score marks.' },
      { g: ['pipswap'], t: 'No lives and no timers: Again is free. A hint glows after 5 seconds (Hints on the map turns it off). Play by touch, mouse or keys.' }
    ] },
    { version: 'v1.177.0', date: '2026-12-24', items: [
      { g: ['pipburrow', 'dice'], t: 'New game: Pip Burrow (Adventure, next to Pip Climb). Walk a pencil maze in first person, room by room, and map it as you go.' },
      { g: ['pipburrow'], t: 'Find the key to open the gold door, climb down the ladder, and beat the Gloom at the exit on floor 2. The same maze code is the same maze.' },
      { g: ['pipburrow'], t: 'Fights are one die roll at a time: the face lights on the foe\u2019s strip. Back off and come back later, but a red MUST foe blocks the door.' },
      { g: ['pipburrow'], t: 'Strange rooms: the compass spins, dark rooms you feel your way through, a room that turns, one-way flaps, map scraps and a Pile Up dice nook to 21.' },
      { g: ['pipburrow'], t: 'Buy a Club, a Pot Lid, a Blade and a Clover at the Mole\u2019s stall. Mark the map with your own crosses, question marks and walls, and tap a room to travel.' }
    ] },
    { version: 'v1.176.0', date: '2026-12-24', items: [
      { g: ['bugpath'], t: 'Bug Path: a filter on Pick your towers. Tap a tag like Slow, Flyers, Bosses or Shells to see only the towers that have it.' },
      { g: ['bugpath'], t: 'Bug Path: tap 2 tags to find towers with both, like Slow + Flyers (Fan, Rain Barrel) or Bosses + Flyers (Sniper, Storm Rod). Clear shows all again.' },
      { g: ['bugpath'], t: 'Bug Path: each tower card shows its tags as small icons, so you learn what each tower is good at.' }
    ] },
    { version: 'v1.175.2', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: the world pick fills your screen now. All 5 worlds show at once, with their boss, stars, next stage and today\u2019s loot.' },
      { g: ['pipparade'], t: 'Pip Parade: your party and Captain sit on top. Tap them to change the team.' },
      { g: ['pipparade'], t: 'Pip Parade: one big Play button starts your next stage. A fight in progress shows Continue there instead.' }
    ] },
    { version: 'v1.175.1', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: star counts were wrong after the worlds update, so stars and stage wins start again.' },
      { g: ['pipparade'], t: 'Pip Parade: worlds you had reached stay open at their first stage.' },
      { g: ['pipparade'], t: 'Pip Parade: your heroes, levels, gear, dust, party and Captain are kept. A note says so once.' }
    ] },
    { version: 'v1.175.0', date: '2026-12-24', items: [
      { g: ['pipparade'], t: 'Pip Parade: the 5 rooms are 5 worlds now, 5 stages each (1.1 to 5.5). Stage 5 is the world\u2019s own boss, each with its own trick.' },
      { g: ['pipparade'], t: 'Pip Parade: each world asks a question; your party is the answer. Tin Cans shrug off Physical (bring Zap), Jam Jars shrug off Spell. Peg hits the back row harder.' },
      { g: ['pipparade'], t: 'Pip Parade: Burn and Grime hurt every second, Wet slows, Daze stops a hero. Brew cleans them, so does the Warm Bottle. A shield adds a bit of resist.' },
      { g: ['pipparade'], t: 'Pip Parade: 7 world gear. The Oven Mitt, Shower Cap, Rubber Boot and Dust Mask give the party resist. Bench heroes get half XP; heroes go up to level 7.' },
      { g: ['pipparade'], t: 'Pip Parade: your stars carry over. A room you had won counts for all 5 stages of its world.' }
    ] },
    { version: 'v1.174.0', date: '2026-12-24', items: [
      { g: ['pipswirl'], t: 'New game: Pip Swirl (Adventure). Drag one orb around the board: every orb it passes swaps with it. Let go, and every line of 3 or more pops. Each set is a combo, and the combo makes every hit bigger.' },
      { g: ['pipswirl'], t: 'Your 4 heroes hit for the sets of their own kind. Ember beats Leaf, Leaf beats Wave, Wave beats Ember; Sun and Moon beat each other. Heart sets heal. Foes strike when their dial reaches 0.' },
      { g: ['pipswirl'], t: 'Timer 5 s starts at your first swap. Calm (no clock, 20 steps) and Tap path (tap the cells, then Go) are there too, and the keyboard works.' },
      { g: ['pipswirl'], t: '15 heroes to earn, never rolled. Each has a leader skill and a board skill. Pick a team of 4; the first one leads.' },
      { g: ['pipswirl'], t: '8 stages drop shards; first clears give heroes and Crests. Build 8 places with shards: 4 Trials, the Straight Maze, a Notice Board of quests, a weekly Moon Gate and Boss Rush.' }
    ] },
    { version: 'v1.173.1', date: '2026-12-24', items: [
      { g: ['bugpath'], t: 'Bug Path: special build squares now sit by the road. On Chimney (Attic 4) the window lights moved next to the road, so a Lamp there reaches the bugs.' },
      { g: ['bugpath'], t: 'Bug Path: the stove tops on Sink and the wind vents on Gutter Run, Slate Cross, Weather Vane and Storm Roof moved by a bend too.' }
    ] },
    { version: 'v1.173.0', date: '2026-12-24', items: [
      { g: ['dice'], t: 'Pip Climb: more real choices on the map. Most rooms now lead to 2 rooms, and the 2 are different kinds.' },
      { g: ['dice'], t: 'Pip Climb: each floor has a risky way, an elite with a chest right after it (its key opens the chest), and a safe way with a camp and no elite.' },
      { g: ['dice'], t: 'Pip Climb: floor 1 never starts with 3 fights in a row.' },
      { g: ['dice'], t: 'Pip Climb: a run you already started keeps its map. New runs get the new maps. On the new maps, elites have a bit more health.' },
      { g: ['dice'], t: 'Pip Climb Archer: Nock adds half the die now, rounded up (a 6: +3). Nock+ adds 1 more.' }
    ] },
    { version: 'v1.172.0', date: '2026-12-24', items: [
      { g: ['pipflip'], t: 'New game: Pip Flip (Card games). Push your luck with 2-4 players on one phone, or against Pip bots.' },
      { g: ['pipflip'], t: 'Each go: Flip one card or Stay. A second card of a number you have is a Bust: 0 this round. Seven different numbers is a Seven row: +15, and the round ends for everyone.' },
      { g: ['pipflip'], t: 'Action cards: Spare saves one bust, Gust makes a player flip 3 cards, Nap makes a player stay, Peek lets you take or bury the next card. +2 to +6 and \u00d72 are bonus cards: never a bust.' },
      { g: ['pipflip'], t: 'Each seat is a person or an Easy, Medium or Hard bot. Names, play to 100, 150 or 200, and a bust chance chip are in New game. A game in progress is saved.' }
    ] },
    { version: 'v1.171.0', date: '2026-12-24', items: [
      { g: ['dice'], t: 'Pip Climb: every ? room has a picture now. See the bone dice game, the rope bridge, the glowing toadstools and more.' },
      { g: ['dice'], t: 'The pictures take the colours of your floor: grass, desert, volcano. The dark stair has one too.' },
      { g: ['dice'], t: 'Each picture has a small moving part, like a swaying net. With reduced motion on, they stay still.' }
    ] },
    { version: 'v1.170.0', date: '2026-12-24', items: [
      { g: ['bugpath'], t: 'Bug Path: worlds work like Plants vs. Zombies 2 now. Home opens on one world\u2019s map, with its 5 stages on one road: 1 at the top, the boss at the end.' },
      { g: ['bugpath'], t: 'Bug Path: the next stage glows. Tap a stage and the kid walks there; a card shows the stage with a Play button.' },
      { g: ['bugpath'], t: 'Bug Path: tap Worlds to swipe through all 6 worlds in order: Desk, Garden, Kitchen, Attic, Garage, Roof. A locked world says how many stars open it.' }
    ] },
    { version: 'v1.169.2', date: '2026-12-24', items: [
      { g: ['dice'], t: 'Pip Climb Archer: Nock is the big shot now. Your next bow shot this turn deals the die more (a 6: +6). Nock+ adds 1.' },
      { g: ['dice'], t: 'Pip Climb: a first fight with the Short Bow takes about 5 turns, not 12.' },
      { g: ['dice'], t: 'Short Bow tree: Sidestep. A 4 shot has a 30% chance to Duck one hit of the next move. Barbs: a 1 or 2 shot has a 50% chance to add Corrode 1, and it stacks.' },
      { g: ['dice'], t: 'Short Bow Spill Shot: a 6 spills into hits of 1 and 2 (was 1 and 3).' }
    ] },
    { version: 'v1.169.1', date: '2026-12-23', items: [
      { g: ['dice'], t: 'Back is at the top now: on a game\u2019s Library, How to play, tree or stats page, the top-left button says Back and takes you to the game\u2019s start.' },
      { g: ['dice'], t: 'Esc and your phone\u2019s back button do the same. On a game\u2019s start page the button is still Exit.' },
      { g: ['dice'], t: 'Pip Climb: the On / Off switches in Your perks look like real switches now, with the part in use filled in.' }
    ] },
    { version: 'v1.169.0', date: '2026-12-23', items: [
      { g: ['bugpath'], t: 'Bug Path: Home is a house now. Each world is a room: the Roof on top, then the Attic, the Desk, the Kitchen, the Garage and the Garden outside.' },
      { g: ['bugpath'], t: 'Bug Path: a kid walks the house. Tap a stage to walk there, then tap it again to play. Stairs join the rooms.' },
      { g: ['bugpath'], t: 'Bug Path: every stage still shows its stars, marks, star crumbs and challenge flag. Arrow keys walk the kid too, and Enter plays.' }
    ] },
    { version: 'v1.168.2', date: '2026-12-23', items: [
      { g: ['dice'], t: 'Pip Climb: a fight now fits your screen. All your gear shows without scrolling, on small phones and with the phone on its side.' },
      { g: ['dice'], t: 'Pip Climb: one Pause button in a fight, at the top as on the map. Exit to menu is in Pause now.' },
      { g: ['dice'], t: 'Pip Climb: long tips under your gear wrap in full and never scroll.' }
    ] },
    { version: 'v1.168.1', date: '2026-12-23', items: [
      { g: ['dice'], t: 'Pip Climb balance: the Short Bow always deals at least 1. A 1 or 2 now hits for 1, not 0. Only Weak or a foe\u2019s guard can still take a shot to 0.' }
    ] },
    { version: 'v1.168.0', date: '2026-12-23', items: [
      { g: ['dice'], t: 'Pip Climb: switch a hero tree off for your runs. In Your perks on the start screen, Common, your class and your subclass each have an On/Off switch.' },
      { g: ['dice'], t: 'Pip Climb: a tree that is off keeps its boxes (no refund). Your next runs start without them, so you can play a harder run or test a build.' },
      { g: ['dice'], t: 'Pip Climb: a run with a tree off shows a dashed tag, like Off: Class, and earns the same Pips, XP and quests. Your progress counts wins with a tree off.' }
    ] },
    { version: 'v1.167.0', date: '2026-12-23', items: [
      { g: ['pipfarm', 'dice', 'bugpath', 'pipparade'], t: 'Pip Farm: Trade. 100M pips buys a small gift in another game: 5 Pips in Pip Climb, 5 crumbs in Bug Path or 2 dust in Pip Parade.' },
      { g: ['pipfarm'], t: 'Pip Farm: each game takes 1 trade a day. The gift waits until you open that game, then a note says it arrived.' }
    ] },
    { version: 'v1.166.0', date: '2026-12-23', items: [
      { g: ['dice'], t: 'Pip Climb: each fight stands in its floor\u2019s place: grass on floor 1, dunes on floor 2, a volcano on floor 3, a gold cave on the secret floor.' },
      { g: ['dice'], t: 'Pip Climb: boss fights get a darker sky and a flag.' },
      { g: ['dice'], t: 'Pip Climb: small things move behind the foe: leaves, sand, embers or gold glints. They stand still with Fight speed Off or when your phone asks for less motion.' },
      { g: ['dice'], t: 'Pip Climb: a hit freezes the foe for a blink; the bigger the hit, the longer. The foe\u2019s next-move chip flashes just before it hits you. Blocked and hurt numbers no longer overlap.' },
      { g: ['dice'], t: 'Pip Climb: a bow card shows the extras its next shot gets (+4 this shot: Opening Shot +2, Nock +2), and the hit line says why it dealt more.' }
    ] },
    { version: 'v1.165.0', date: '2026-12-23', items: [
      { g: ['bugpath'], t: 'Bug Path: each world has its own page round the board: rulers on the Desk, grass in the Garden, tiles in the Kitchen, webs in the Attic, pegboard in the Garage, sky on the Roof.' },
      { g: ['bugpath'], t: 'Bug Path: board squares fit their world: graph paper, mown lawn, glazed tiles, planks, concrete slabs, slates. Only squares you can build on show the grid.' },
      { g: ['bugpath'], t: 'Bug Path: the road looks like a road: a paper strip, a dirt trail, a runner, a rug, a painted lane, crawl boards. The Roof gutter looks like a gutter.' },
      { g: ['bugpath'], t: 'Bug Path: small things move on the board: dust in lamp light, leaf shadows, steam, clouds. They stay calm at 3x, stop on Pause and stand still when your phone asks for less motion.' },
      { g: ['bugpath'], t: 'Bug Path: every boss stage has its own look, from a red-pen test sheet on the Desk to a storm on the Roof. The Garage floor no longer has dark stains that looked like oil.' }
    ] },
    { version: 'v1.164.0', date: '2026-12-23', items: [
      { g: ['pipparade'], t: 'Pip Parade: each room has its own look: wallpaper and a sconce in the Hallway, tiles and a kettle in the Kitchen, a tub in the Bathroom, a staircase on the Stairs, rafters and a bulb in the Attic.' },
      { g: ['pipparade'], t: 'Pip Parade: small things move: dust in the lamp light, steam, bubbles, a swaying bulb. They stand still when your phone asks for less motion.' },
      { g: ['pipparade'], t: 'Pip Parade: each wave stands in a new spot of the room, and the walk scrolls there. A hit shakes the room less than the fighters.' },
      { g: ['pipparade'], t: 'Pip Parade: when the Dust King\u2019s wave comes, the Attic goes dark, the moon hides and dust rolls in. His hits shake the room harder.' }
    ] },
    { version: 'v1.163.0', date: '2026-12-23', items: [
      { g: ['pipparade'], t: 'Pip Parade: gear. Each hero has a Tool and a Trinket slot. 22 items: Common (a circle), Rare (a diamond) and Epic (a star).' },
      { g: ['pipparade'], t: 'Pip Parade: each stage\u2019s first win of the day always drops gear; 3 stars and the Attic drop better. Later wins that day give +1 XP.' },
      { g: ['pipparade'], t: 'Pip Parade: Epic Tools change one hero\u2019s skill, like Bash stunning on a 2-chain. A party wears 1 Epic.' },
      { g: ['pipparade'], t: 'Pip Parade: a double melts into dust; dust makes an item +1 and +2. Tap a slot on Home to wear, compare and see your bag. The Library has a Gear tab.' }
    ] },
    { version: 'v1.162.0', date: '2026-12-23', items: [
      { g: ['pipparade'], t: 'Pip Parade: the fight feels like a fight. A hero winds up and runs in, and the number shows when the hit lands.' },
      { g: ['pipparade'], t: 'Pip Parade: each hero moves in their own way. Pip dashes, Tuff leaps, Nip blinks behind the foe, Peg shoots an arrow, Zap throws a bolt, Brew hops and sends a bubble.' },
      { g: ['pipparade'], t: 'Pip Parade: a 2-chain or 3-chain hits harder to see: a longer freeze on the hit, a bigger knock-back, a gold glow and a shake.' },
      { g: ['pipparade'], t: 'Pip Parade: foes flinch every time you hit them, and they lean back before they hit you. The Dust King grows, gathers dust and dims the room before a Dust Storm.' },
      { g: ['pipparade'], t: 'Pip Parade: HP bars leave a pale trail so you can see how much a hit took. Auto hits are small and quiet, so your taps stand out. Reduced motion shows each hit as one still.' }
    ] },
    { version: 'v1.161.1', date: '2026-12-22', items: [
      { g: ['dice'], t: 'Pip Climb balance: the Long Bow\u2019s first die deals 1 less, so a shot of 6, 1, 1 deals 7.' },
      { g: ['dice'], t: 'Pip Climb: Crossbow tree. Second Bolt\u2019s 2nd bolt deals 10 less (was 8). Pinning Bolt leaves the foe Dazed 1 on the 1st bolt each turn, not on every bolt.' },
      { g: ['dice'], t: 'Pip Climb: Spiked Shield. Each foe hit your Thorns meet uses up 4 of them, so Thorns hit back once or twice a move, not on every hit.' }
    ] },
    { version: 'v1.161.0', date: '2026-12-22', items: [
      { g: ['dice'], t: 'Pip Climb balance: weak cards are worth a pick now. Bomb 15, Net 4-6, Buckler +1 block, Whetstone adds 2, Shake Off heals 2, Coal Spill deals 2, and more.' },
      { g: ['dice'], t: 'Pip Climb: artifacts. Rabbit Foot lifts your first die every turn, Lantern\'s Torch burns 1 more, Gold Tooth gives 40% more gold, Mana Pearl keeps 7 mana, Pocket Acorn keeps 6 pips.' },
      { g: ['dice'], t: 'Pip Climb: notches. Lift makes a 1, 2 or 3 count as 4, Again works twice a fight, Fever Edge and Blood Sip hit 1 more. Lead Hilt hits 1 less (+2).' },
      { g: ['dice'], t: 'Pip Climb: a few picks that won too often are a bit weaker: Fork Axe deals the die +2 on odd, Nettle Lash deals the die, Mirror costs 5 mana.' },
      { g: ['dice'], t: 'Pip Climb fix (issue #94): the Acid Bow card now shows its real Corrode cap. Strong Acid I and II always added to Etch Drip++ (up to 9); the card said 7. The same for Chill and burn caps.' }
    ] },
    { version: 'v1.160.0', date: '2026-12-22', items: [
      { g: ['bugpath'], t: 'Bug Path: the Roof\u2019s rain now explains itself: a Rain card in the Library, a card on your first Roof stage, and a tip when you tap a rain square.' },
      { g: ['bugpath'], t: 'Bug Path: a Wet bug shows a water drop, and a spark or bolt on it pops a blue x2. The Lamp, Mirror and Storm Rod say \u201cWet bugs: x2\u201d when you build.' },
      { g: ['bugpath'], t: 'Bug Path: the Honey Pot now makes gold: it pays more than it cost (80 pays 120, Full Pot 220), then stops. Its card shows Paid and Profit, and the game tells you when it has paid out.' },
      { g: ['bugpath'], t: 'Bug Path: the Marks chip on a world card says what it counts. Tap it for the 5 marks, how to turn them on and what they pay.' },
      { g: ['bugpath'], t: 'Bug Path: every tree box\u2019s short line says what it does, and the first Common rows show their real numbers.' }
    ] },
    { version: 'v1.159.0', date: '2026-12-22', items: [
      { g: ['bugpath'], t: 'Bug Path: Challenges now come to the Attic, the Garage and the Roof. Every one of the 30 stages has one now.' },
      { g: ['bugpath'], t: 'Bug Path: each new challenge has its own 6 towers, a tower limit and a plan that wins with all 20 lives. Hints show it step by step.' },
      { g: ['bugpath'], t: 'Bug Path: the Trunk Room and Skylight challenges have softer bugs, so a set of 6 towers can hold them.' }
    ] },
    { version: 'v1.158.0', date: '2026-12-22', items: [
      { g: ['bugpath'], t: 'Bug Path: Switchback, the first stage, is gentler: 12 waves (was 20), fewer kinds of bug, no Shades, and one boss at the end. Its Challenge keeps its 20 waves.' },
      { g: ['bugpath'], t: 'Bug Path: call a wave early. Once the last bug of a wave is out, Start shows the next wave and +gold. The held wave pays at once, plus 1 gold a second you skip (up to 10).' },
      { g: ['bugpath'], t: 'Bug Path: the first 4 Common tree rows give much more: +80 start gold, +3 lives, 8 more gold a wave, 40 off the first Pin, 2 lives a boss, +10% kill gold, 30 off the first upgrade.' },
      { g: ['bugpath'], t: 'Bug Path: each new best Swarm mark level on a stage pays 5 crumbs (times the world) once. Your best marks so far pay once too. The win panel shows it.' },
      { g: ['bugpath'], t: 'Bug Path: bug health changed on many stages from the Garden on, so a full tree stays a fair fight. Challenges keep their health.' }
    ] },
    { version: 'v1.157.0', date: '2026-12-22', items: [
      { g: ['bugpath'], t: 'Bug Path: Challenges now come to the Garden and the Kitchen: one on each of their 10 stages, each with its own 6 towers and tower limit.' },
      { g: ['bugpath'], t: 'Bug Path: each new challenge has a plan that wins with all 20 lives, and hints that show it step by step. Get 3 stars on the stage first.' },
      { g: ['bugpath'], t: 'Bug Path: bans are for normal stages. A challenge may hand you a tower that its stage bans.' }
    ] },
    { version: 'v1.156.0', date: '2026-12-22', items: [
      { g: ['dice'], t: 'Pip Climb balance: the Wyvern\'s burn now goes up to 3 (Hot Scales 4, Breath++ 5), 2 lower than before. It won too many level 3 runs with every threat on.' },
      { g: ['dice'], t: 'Pip Climb: the Wyvern\'s rule, its tree boxes, How to play and the Library say the new burn cap.' }
    ] },
    { version: 'v1.155.0', date: '2026-12-22', items: [
      { g: ['bugpath'], t: 'Bug Path: the Slingshot is the anti-air tower now. It hits 4 (Strong Band and both last picks 5), and its splash reaches 1.2, so it hits the next flyer in a line too. Pebble Burst reaches 1.7.' },
      { g: ['bugpath'], t: 'Bug Path: Pins hit flyers for 2/3. Big Needle keeps its x1.5 on flyers. Triple Shot fires every 0.63 s (was 0.5).' },
      { g: ['bugpath'], t: 'Bug Path: Glue Mark is +55% (was +75%).' },
      { g: ['bugpath'], t: 'Bug Path: tree boxes that added a flat 0.5 now add a share of the hit: Sky Pin +25% on flyers; Pinned, Static and Lone Pin +50%; Steel Tack +25%. Ink Well adds 100% of each hit, at most 4 (was +2).' },
      { g: ['bugpath'], t: 'Bug Path: Mole Hill bans the Ink Pot (try the Flytrap) instead of the Slingshot. Some stages have less bug health so they stay fair.' }
    ] },
    { version: 'v1.154.0', date: '2026-12-22', items: [
      { g: ['dice'], t: 'Pip Climb: a Your progress button on the start screen: Hero tree boxes of 341, Pips spent, weapons won of 22, signature tasks and each class\'s best level.' },
      { g: ['dice'], t: 'Pip Climb: Your progress also lists the Daily of the last 7 days, with your best try each day.' },
      { g: ['dice'], t: 'Pip Climb: Record stats is now on for a new player. It stays on this phone; nothing is sent. Phones that played before keep their setting.' },
      { g: ['dice'], t: 'Pip Climb: a boss now gives 6 Pips (was 5), so the middle of the climb pays a bit more.' }
    ] },
    { version: 'v1.153.0', date: '2026-12-22', items: [
      { g: ['dice'], t: 'Pip Climb: the fight hint now sits just above your dice, so you always see it. On short phones the fight is compact: a full row of cards shows.' },
      { g: ['dice'], t: 'Pip Climb: after a first win on a level, the next level is picked for you, with a Play level button. \'Level 1 is open\' shows only once.' },
      { g: ['dice'], t: 'Pip Climb: the practice fight shows the 4 main icons, and its end screen is 3 short lines. A first loss says most first runs end at the first boss.' },
      { g: ['dice'], t: 'Pip Climb: a Pause by your dice, Resume at the bottom, a \'Floor cleared, saved\' note after each boss. The foe\'s move keeps its name; Dazed everywhere.' },
      { g: ['dice'], t: 'Pip Climb fixes: no artifact twice in one pick, the re-roll chip counts all re-rolls, How to play tables fit, a tapped map room stays, focus stays, 44 px taps.' }
    ] },
    { version: 'v1.152.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: Pause now sits in the bottom bar with Start, on every phone. The speed button goes 1x, 2x, 3x.' },
      { g: ['bugpath'], t: 'Bug Path: on short phones, a card on the board shows what is new before a wave. A lost stage now says which bug bit most and which towers stop it.' },
      { g: ['bugpath'], t: 'Bug Path: Fill gaps on the tower pick swaps in a tower for a threat nothing answers. Restart stage pays crumbs like leaving does, and ban hints fit their tower.' },
      { g: ['bugpath'], t: 'Bug Path: easier to read and play: unlit stars are outlines, Oiled and Wet look different, small text is bigger, and screen readers hear the square and lives lost.' }
    ] },
    { version: 'v1.151.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: How to play is short now: the goal, building, upgrades, waves, lives and stars. A button opens the Library for every tower, bug and place.' },
      { g: ['bugpath'], t: 'Bug Path: a new icon key says what each icon means, like the fist for damage and the clock for time between shots. It is in How to play and in a new Icons tab in the Library.' },
      { g: ['bugpath'], t: 'Bug Path: each tower card in the Library has a What it does box.' },
      { g: ['bugpath'], t: 'Bug Path fixes: the Start button says Wave 6 of 20 while a wave is on. The Library says Ink Well adds +2, as the game does. The moth tip is right again.' },
      { g: ['bugpath'], t: 'Bug Path: two tree boxes got new names, Cheap Vine (Flytrap) and Last Drop (Honey Pot), so no two boxes share a name.' }
    ] },
    { version: 'v1.150.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: a few Elites now come before the Roof, on stages 3-5 of a world. The Kitchen has some from wave 8, the Attic more from wave 7.' },
      { g: ['bugpath'], t: 'Bug Path: the Garage brings Elites and Leaders from wave 6 (Paint Shelf from wave 11). Stage lines, world tags, the next-wave tip and the Library say where.' },
      { g: ['bugpath'], t: 'Bug Path: the first Elite you meet gets a short note. Chimney and Car Bay changed their bug health so they stay as hard as before.' }
    ] },
    { version: 'v1.149.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: new trouble bugs hit your towers. Stink Bugs cut range, Click Beetles jam a tower, Termites gnaw a level off, Bombardiers spray when they die.' },
      { g: ['bugpath'], t: 'Bug Path: from its world on, 2 of each trouble bug walk with every boss. At most a third of your towers stop at once, and a freed tower is safe for 2 s.' },
      { g: ['bugpath'], t: 'Bug Path: the tower card says what a bug does to it. New kit chips and the Library show what beats each one.' }
    ] },
    { version: 'v1.148.1', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path Challenges: from a set wave on, bugs and waves pay less gold (for example from wave 12, 20%). The winning plans now end with under 300 gold to spare, not up to 1,900.' },
      { g: ['bugpath'], t: 'Bug Path Challenges: the challenge card shows when the gold drops, and the game tells you when that wave starts.' }
    ] },
    { version: 'v1.148.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: the first time a stage has a special square (spilled ink, a stove top, a window and the rest), a small card says what it does. Once for each kind.' },
      { g: ['bugpath'], t: 'Bug Path: tap a special road square, such as spilled ink or a stove ring, to see a short tip about it.' },
      { g: ['bugpath'], t: 'Bug Path: on a special square, the build ring says what the tower you picked gets there, such as “Here: +25% fire rate”.' }
    ] },
    { version: 'v1.147.1', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: Lamp sparks and Mirror bounces now hit flying bosses (the Moth Mother, the Hornet Queen) and Crane Flies in full. Ground bosses still take half.' },
      { g: ['bugpath'], t: 'Bug Path: an inked bug cannot heal or be healed. The Ink Pot now stops Nurse Ants, the Hive Queen and the Roach King\'s Feast.' },
      { g: ['bugpath'], t: 'Bug Path loadout: the Bosses chip is now Ground boss and Flyer boss. Flyers needs a tower that hits; Hidden counts a Pin; Healers count the Ink Pot and Flytrap.' },
      { g: ['bugpath'], t: 'Bug Path fix: a bug can be held at most 5 s in any 10 s, so towers that only stop bugs can no longer hold one forever.' }
    ] },
    { version: 'v1.147.0', date: '2026-12-21', items: [
      { g: ['pipparade'], t: 'Pip Parade: crown a Captain. On Home, tap a hero at level 3 or more under Party. Its blocks come a bit more often.' },
      { g: ['pipparade'], t: 'Pip Parade: use 5 Captain blocks and a gold block drops into the lane. Tap it for the Captain\'s Ultimate. It takes a slot, never joins a chain and does not fill the charm.' },
      { g: ['pipparade'], t: 'Pip Parade Ultimates: Tuff Iron Hug (stops a big attack fully, only while one winds up), Pip Thimble Charge, Nip Shadow Dance, Peg Clothesline, Zap Static Storm, Brew Full Pot.' },
      { g: ['pipparade'], t: 'Pip Parade: 5 gold pips on the Captain\'s card show how close the gold block is. The Library shows every hero\'s Ultimate.' }
    ] },
    { version: 'v1.146.0', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: a new Garden tower, the Factory (80 gold). Its toy soldiers stand at a flag on the road. Each one holds a ground bug and hits it, so your other towers get more shots.' },
      { g: ['bugpath'], t: 'Bug Path Factory: bugs hit back, and a boss hits hard. A fallen soldier is back in 8 s, and all are back at each wave start. A held bug is not healed, and a held Nurse heals no one.' },
      { g: ['bugpath'], t: 'Bug Path Factory: flying bugs, digging bugs and Hoppers get past, and a Rhino charge knocks a soldier over. Tap the Factory, then Move flag, to put the flag on another road square.' },
      { g: ['bugpath'], t: 'Bug Path Factory: Drill Yard gives 3 soldiers. Last pick: Mixer spills Water, Ink or Oil on the road (pick it on the Mix row), or Candy Press drops mini Sugar Cubes. 5 tree rows.' },
      { g: ['bugpath'], t: 'Bug Path: on Mole Hill, the banned Glue now says try the Factory. The Factory counts for fast bugs and healers on the loadout. It has a Library card.' }
    ] },
    { version: 'v1.145.1', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path: the Sniper now hits flying bugs too, so it can shoot the Moth Mother. It fires every 6 s (was 5). Sky Line: Pierce Shot hits flyers x1.5.' },
      { g: ['bugpath'], t: 'Bug Path fix: Ink Pot blots, Pins, Tacks, pebbles and pepper now hit when they land, not when they leave the tower.' },
      { g: ['bugpath'], t: 'Bug Path Library: the hit table says "can\u2019t hit" instead of a dash.' }
    ] },
    { version: 'v1.145.0', date: '2026-12-21', items: [
      { g: ['pipparade'], t: 'Pip Parade: a Library. Every hero, foe, big hit, block and charm has a card, with the game\'s own numbers. Open it from Home, How to play or the pause menu.' },
      { g: ['pipparade'], t: 'Pip Parade Library: hero cards show HP for each level and every skill for 1, 2 and 3 blocks. Big hits show the warning bar and the guard skills that cut them to a quarter.' },
      { g: ['pipparade'], t: 'Pip Parade: things you have not met yet show as ? until a hero opens or a stage with that foe opens. Back from the pause menu returns to your paused fight.' },
      { g: ['pipparade'], t: 'Pip Parade: How to play is now 6 short lines with pictures.' }
    ] },
    { version: 'v1.144.2', date: '2026-12-21', items: [
      { g: ['bugpath'], t: 'Bug Path fix: a See Far Lamp no longer freezes flying bugs. A Moth in its light could get stuck at the top left where no tower could hit it, and the wave never ended.' }
    ] },
    { version: 'v1.144.1', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: each Desk challenge now has a tower limit, 5 to 13 towers on the board at once. Bases do not count. Sell a tower to free a slot.' },
      { g: ['bugpath'], t: 'Bug Path: the challenge sheet shows the limit, and the bar shows Towers 3/9 as you build. New plans and hints for all 5 challenges.' }
    ] },
    { version: 'v1.144.0', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: deeper tower trees. Every tower has 5 rows (the Sugar Cube and the Honey Pot 4), and Common has 10. Rows 4 and 5 cost 50 and 80 crumbs; a full tree is 4190.' },
      { g: ['bugpath'], t: 'Bug Path: row 4 gives each tower a new trick, row 5 a capstone that most often helps one fork side. Pin, Ink Pot, Glue, Lamp, Stamp and Common row 5 let you pick 1 of 3.' },
      { g: ['bugpath'], t: 'Bug Path: new Common rows: Builder, Upgrader or Saver; Second Wind; Free Move (move a tower once a run) or Cheap Bases; Aim All or Spotter; Map Smart or Long Combos; Slow Start or Boss Bounty.' },
      { g: ['bugpath'], t: 'Bug Path: Swarm marks are retuned for tower bans and the bigger trees. Stages keep their bug health.' }
    ] },
    { version: 'v1.143.0', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: tower bans. Stages 2 and 3 of each world lock 1 of your towers, stages 4 and 5 lock 2. Stage 1 and Challenges have none.' },
      { g: ['bugpath'], t: 'Bug Path: a locked tower shows a lock on the pick screen, and a box says why, with a tower to try instead (Stamp out? Try Glue: a glued boss takes +75%).' },
      { g: ['bugpath'], t: 'Bug Path: bans start once you own 8 towers, and never take the last tower that answers a threat. A saved pick swaps a locked tower for its try tower.' },
      { g: ['bugpath'], t: 'Bug Path: Glue now counts as a Bosses answer on the pick chips (not on Mole Hill: the Mole digs out). Some stages changed their bug health so they stay as hard as before.' }
    ] },
    { version: 'v1.142.0', date: '2026-12-20', items: [
      { g: ['pipparade'], t: 'Pip Parade: turn your phone sideways for a wide room. The lane runs along the bottom, the charm sits at your right thumb and hero health is in the top bar.' },
      { g: ['pipparade'], t: 'Pip Parade sideways: the next wave waits, faded, past a door ahead, so you can save a chain for it. Exit is in the pause panel.' },
      { g: ['pipparade'], t: 'Pip Parade sideways: the party and skill pick shows in two columns.' }
    ] },
    { version: 'v1.141.0', date: '2026-12-20', items: [
      { g: ['pipparade'], t: 'Pip Parade: 3 new heroes. Zap the Mage, Nip the Rogue and Tuff the Tank open as you win stars. Pick any 3 before a stage.' },
      { g: ['pipparade'], t: 'Pip Parade: each hero knows 3 skills and brings 1. Every block fires it; a chain of 2 or 3 makes it stronger, and a 3-chain adds a bonus.' },
      { g: ['pipparade'], t: 'Pip Parade: heroes earn XP and grow to level 5. Levels add a little health and damage and open skills 2 and 3.' },
      { g: ['pipparade'], t: 'Pip Parade: big attacks wind up with a red bar. Fire a guard skill (Pip Guard, Tuff Wall, Brew Bubble) in time and it lands at a quarter.' },
      { g: ['pipparade'], t: 'Pip Parade: blocks slide in and snap into chains, and big hits land with a short pause, a shake and big numbers.' }
    ] },
    { version: 'v1.140.2', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: every combo in the Library has its own short loop with the game\'s own towers, bugs and squares. Oil + fire, Wet + fire and Rain + aura are new; the tiles show the combo too.' },
      { g: ['bugpath'], t: 'Bug Path: Restart wave, in the pause menu during a wave and when you lose. The wave starts again as it was when you pressed Start: the same towers, gold and lives. In a challenge it is not a lost try.' }
    ] },
    { version: 'v1.140.1', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: the Library\'s Places now show each square as it looks in the game: the stove ring\'s coil, the ink blot, the shelf, the vent and the rest.' },
      { g: ['bugpath'], t: 'Bug Path: the Magnifier base costs 30, was 40.' }
    ] },
    { version: 'v1.140.0', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: Challenges on the 5 Desk stages. Get 3 stars and own the towers, then win with 6 set towers, 180 gold and no tree.' },
      { g: ['bugpath'], t: 'Bug Path: a challenge win gives a silver flag (+20 crumbs); a win with all 20 lives a gold flag (+20 more). Flags show on Home.' },
      { g: ['bugpath'], t: 'Bug Path: stuck? Tap Hint to see a step of a plan that wins, as a faded tower on its square. 2 hints, then 1 more after each lost try.' }
    ] },
    { version: 'v1.139.0', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: Glue, Sprinkler, Fan, Rain Barrel and Sugar Cube cost about 25% less, Candle and Mirror about 15% less, upgrades too.' },
      { g: ['bugpath'], t: 'Bug Path: from the Garden on, later waves send 2 groups at once in one pack. The next-wave list marks it with a red bracket and TOGETHER.' },
      { g: ['bugpath'], t: 'Bug Path: a glued boss takes 75% more from every hit. The Stamp hits twice as hard but half as often, so swarms of small bugs get past it.' },
      { g: ['bugpath'], t: 'Bug Path: stage health tuned for the new rules.' }
    ] },
    { version: 'v1.138.1', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: Pin Triple Shot: 1 damage per needle, was 2.' }
    ] },
    { version: 'v1.138.0', date: '2026-12-20', items: [
      { g: ['pipparade'], t: 'New game: Pip Parade (Adventure). Pip, Peg and Brew walk through the house at night and fight dust pests.' },
      { g: ['pipparade'], t: 'Blocks in each hero\'s colour slide into a lane. Tap one for a small skill, or a chain of 2 or 3 same-colour blocks for a bigger one. Use it now or wait.' },
      { g: ['pipparade'], t: 'Pick a charm (Night Light or Warm Bottle) that fills as you use blocks. Five stages, stars for each, and the Dust King waits in the Attic.' }
    ] },
    { version: 'v1.137.2', date: '2026-12-20', items: [
      { g: ['dice'], t: 'Pip Climb: more icon text. The foe\u2019s next move, the foe die sheet and the Up and But rows of a pact in the hero tree now show icons. Tap the next move to read it in full.' }
    ] },
    { version: 'v1.137.1', date: '2026-12-20', items: [
      { g: ['dice'], t: 'Pip Climb: more icon text. A card\u2019s quest, weapon mod and notch lines, Long Trap, the Magic Quiver rows, Shift Step, the Magician\u2019s zones and quest done notes now show icons too.' },
      { g: ['dice'], t: 'Pip Climb: Long Trap\u2019s card in a fight now shows the right Dazed number. Library pact rows and the gear list fit the screen on small phones.' }
    ] },
    { version: 'v1.137.0', date: '2026-12-20', items: [
      { g: ['dice'], t: 'Pip Climb: Icon text. Cards, rewards, artifacts, pacts, the tree and the Library show short icon lines; a die with ? is the die you put there.' },
      { g: ['dice'], t: 'Pip Climb: the long text is still there: tap or hold, or switch Icon text off on Pause.' },
      { g: ['dice'], t: 'Pip Climb: Weak on a foe is now called Dazed (its hits deal 30% less). Weak is only yours.' },
      { g: ['dice'], t: 'Pip Climb: later Spiked Shield dice in a turn block 1 each (they did nothing). Text fixes: Hot Torch, Lucky Roll, Clear Mind II, the Owl path.' }
    ] },
    { version: 'v1.136.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: the tower-pick screen shows this stage’s threats as chips: Flyers, Shells, Hidden, Fast, Healers, Bosses. A chip turns green when one of your picks answers it.' },
      { g: ['bugpath'], t: 'Bug Path: Hidden counts only a Lamp or the Magnifier base. Each chip says how many of those bugs come.' }
    ] },
    { version: 'v1.135.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: upgrades, forks, tree boxes and the build ring say what changes in short lines with small icons. Hold a line for half a second to read the full sentence.' },
      { g: ['bugpath'], t: 'Bug Path Library: a new Bases tab with a short loop for each base, a range preview on each tower card (and in the Tower tree), and shorter tab names.' },
      { g: ['bugpath'], t: 'Bug Path: the respec buttons show the Crumbs you get back.' }
    ] },
    { version: 'v1.134.0', date: '2026-12-19', items: [
      { g: ['dice'], t: 'Pip Climb Armsmaster: each form\u2019s + and ++ now grows its own thing, not +3 to every hit. Sword+ is ready again once a cycle, Dual Swords+ hits three times, Jolt++ can stun once a fight.' },
      { g: ['dice'], t: 'Pip Climb Armsmaster: tempered Crossbow, Tower Shield, Fire Sword and Acid Bow take more values, so fewer misfires.' },
      { g: ['dice'], t: 'Pip Climb Armsmaster: 12 health (was 13), to keep it hard to win without the hero tree.' }
    ] },
    { version: 'v1.133.1', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: the Tower tree has two respecs. Respec one tower (or Common) gives back 70% of what that branch cost and keeps the rest; Respec all clears the whole tree, as before.' }
    ] },
    { version: 'v1.133.0', date: '2026-12-20', items: [
      { g: ['bugpath'], t: 'Bug Path: three new support sides for the last upgrade. Ink Pot Ink Well: bugs it inks take +2 from every tower\u2019s hits.' },
      { g: ['bugpath'], t: 'Bug Path: Mirror Lens: towers near it get +0.3 range. Honey Pot Bee Keeper: towers near it pay 15% less for upgrades.' },
      { g: ['bugpath'], t: 'Bug Path: they replace Ink Pool, Focus Glass and Honey Trail. A tower you already took that side on gets the new one.' }
    ] },
    { version: 'v1.132.3', date: '2026-12-19', items: [
      { g: ['dice'], t: 'Pip Climb: the Armsmaster gets 1, 2, 3 and 4 each turn again (after a reload it got 10 dice).' },
      { g: ['dice'], t: 'Pip Climb: extra dice do nothing for the Armsmaster. Spare Throw turns its first 1 into a 4.' }
    ] },
    { version: 'v1.132.2', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: the Coin Dish now pays +1 for every kill by its tower, also by burns, acid and pepper clouds, and a small gold +1 shows it.' },
      { g: ['bugpath'], t: 'Bug Path: the Library cards of the Sugar Cube, Candle, Flytrap and Honey Pot now move and say what they do.' },
      { g: ['bugpath'], t: 'Bug Path: the Mole Cricket digs every 8 s and pops up 2 squares on (was every 6 s, 3 squares).' }
    ] },
    { version: 'v1.132.1', date: '2026-12-19', items: [
      { g: ['pipdefenders'], t: 'What\u2019s new opens faster: it shows the latest 10 versions. Tap Show older versions at the bottom for the rest (works offline too).' },
      { g: ['pipdefenders'], t: 'Pip Defenders: a pinch on the board no longer zooms the page, like the other games.' }
    ] },
    { version: 'v1.132.0', date: '2026-12-19', items: [
      { g: ['dice'], t: 'Pip Climb weapon balance: the Sword, Dual Swords, bows and Guardian weapons are a little weaker. The Mage is stronger: 20 health, bigger spells.' },
      { g: ['dice'], t: 'Pip Climb: Corrode now drops 1 at the end of each turn. Only your first Spiked Shield die each turn gives Thorns.' },
      { g: ['dice'], t: 'Pip Climb: Thorn Oath makes Thorns hit 3 times as hard (was 4).' },
      { g: ['dice'], t: 'Pip Climb: the Tower Shield blocks the die -4 and gives Thorns on a 6. The Crossbow deals the die -1.' }
    ] },
    { version: 'v1.131.1', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: the Tower tree and the tower pick screen now show each tower\u2019s picture.' },
      { g: ['bugpath'], t: 'Bug Path: Big Garage is fairer: on its two roads a boss\u2019s crew keeps to its own gates. Old Rug is a little tougher.' }
    ] },
    { version: 'v1.131.0', date: '2026-12-19', items: [
      { g: ['pipdefenders'], t: 'New game: Pip Defenders (Card games). One small house hero against a villain: beat its two stages before its main scheme fills up with mess.' },
      { g: ['pipdefenders'], t: 'Three heroes, each with two sides, a preset deck, a rival and a chore: Tin Knight / Wind-Up, Fold Ninja / Scrap Note, Kitchen Witch / Old Ladle.' },
      { g: ['pipdefenders'], t: 'Two villains with three stages each: Dust King (under the bed) and Lady Mildew (the back of the fridge). Standard plays stages I and II; Expert plays II and III with 5 hard cards.' },
      { g: ['pipdefenders'], t: 'Pay for a card by discarding others, use allies (they take a little harm when they act), flip to rest, block, and undo inside your turn. A Card Library and How to play are on the home screen.' }
    ] },
    { version: 'v1.130.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: bosses now walk with their crew. Each boss has an aura ring: the Stag shields bugs near him, the Queen Ant makes them faster, the Roach King feasts, and more.' },
      { g: ['bugpath'], t: 'Bug Path: from the Attic on (and on Big Kitchen) the Stag Beetle, Moth Mother and Roach King come as Elders, with a gem crown and a harder aura.' },
      { g: ['bugpath'], t: 'Bug Path: 7 new combos, one in every world, such as Ink + Lamp and Wet + pebble. A banner shows the first time you find one.' },
      { g: ['bugpath'], t: 'Bug Path: every Place in the Library now has its own short moving picture with its tower.' }
    ] },
    { version: 'v1.129.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: Swarm marks. Win a world\u2019s stage 5 to open them: 5 rules that make a stage harder (tougher, more, faster bugs, more Elites, less gold).' },
      { g: ['bugpath'], t: 'Bug Path: each mark on adds 20% to the run\u2019s crumbs. Your best marks in a win show on Home as a diamond. Each world has its own mark sizes.' },
      { g: ['bugpath'], t: 'Bug Path: a new Places tab in the Library: ink, water, grass, tunnels, stove ring and top, shelves, door switch, windows, bridge, vents and the wind.' }
    ] },
    { version: 'v1.128.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: 4 new towers. The Flytrap (Garden) eats one bug whole, then rests 4 s. The Sugar Cube (Kitchen) sits on the road: bugs stop to chew it.' },
      { g: ['bugpath'], t: 'Bug Path: the Candle (Attic) sets bugs burning when your Pin, Tack or Ink shots fly through its flame. The Honey Pot (Roof) pays back its cost, 20 gold a wave.' },
      { g: ['bugpath'], t: 'Bug Path: more bases behind a new Base button: Cork Coaster (+0.3 range), Coin Dish (+1 gold a kill) and Heat Pad (15% faster).' }
    ] },
    { version: 'v1.127.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: places on the map. Spilled ink on Desk roads inks bugs, and a stove ring on Kitchen roads sets them alight (wet bugs do not catch).' },
      { g: ['bugpath'], t: 'Bug Path: special squares: a stove top makes a Pepper Shaker or Torch fire 25% more often, a high shelf gives any tower +0.5 range for 40 more gold, a wind vent helps a Fan.' },
      { g: ['bugpath'], t: 'Bug Path: on the Roof the wind turns every 10 s: it blows every flyer half a square back, then half a square on. The build ring says what each square does.' }
    ] },
    { version: 'v1.126.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: from the Kitchen on, some bugs come hidden (faded, a dashed edge, a crossed eye in the list). Towers can only aim at the hidden bugs they see.' },
      { g: ['bugpath'], t: 'Bug Path: ways to see hidden bugs: a Lamp\u2019s light, a Big Needle Pin, Quick Pins with Sharp Eye, a Mirror in the light, the new Magnifier base (40 gold), or rain on the Roof.' },
      { g: ['bugpath'], t: 'Bug Path: the Lamp is the light tower: light 2.0, 2.4, then 2.8 with See Far or Warm Glow; its spark jumps to 2 bugs. The Attic dark no longer cuts tower range.' },
      { g: ['bugpath'], t: 'Bug Path: tall grass on Garden roads hides ground bugs in it, and window squares in the Attic give a Lamp or Mirror 30% more range.' }
    ] },
    { version: 'v1.125.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: new roads in the Garden, the Kitchen and the Attic. No two stages there play the same way now.' },
      { g: ['bugpath'], t: 'Bug Path: tunnels. On Hose Line, Sink and Chimney, bugs crawl in one hole and come out of the matching hole far away. Nothing can hit them inside. Flyers fly straight over instead.' },
      { g: ['bugpath'], t: 'Bug Path: roads that cross themselves, a ring round a store in the middle, two stores, a bridge on Rafters (bugs under it are safe), and Pantry doors that open in turns.' },
      { g: ['bugpath', 'spider'], t: 'Bug Path: Spider Loft has its own road now, no longer the same as Big Kitchen.' }
    ] },
    { version: 'v1.124.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: a new Garage tower, the Sniper. It hits one ground bug anywhere on the map every 5 s, and starts on the strongest. One a map, Garage and Roof only.' },
      { g: ['bugpath'], t: 'Bug Path: the Sniper\u2019s last pick: Pierce Shot hits every ground bug on its line, Marker makes the bug take 25% more from every tower for 3 s.' },
      { g: ['bugpath'], t: 'Bug Path: a Sprinkler, Rain Barrel or Storm Rod can stand on Garden puddles and the Roof gutter, and does more there. A Bottle Cap (20 gold) lets any tower stand on water.' },
      { g: ['bugpath'], t: 'Bug Path: a Sprinkler with a spray to spare wets a flyer. A wet moth or wasp drops and walks for 1 s, so ground towers can hit it. Bosses never fall.' }
    ] },
    { version: 'v1.123.0', date: '2026-12-19', items: [
      { g: ['bugpath'], t: 'Bug Path: a new Garden tower, the Slingshot. It shoots flyers first and hits flyers near them too; ground bugs take only 1.' },
      { g: ['bugpath'], t: 'Bug Path: the Slingshot\u2019s last pick: Pebble Burst for flyer swarms, or Net Shot, which nets a flyer so it walks and ground towers hit it.' },
      { g: ['bugpath'], t: 'Bug Path: each new star now pays 5 crumbs, times the world, once. Already have stars? You get their crumbs once when you open the game. Home shows what each stage\u2019s stars still pay.' },
      { g: ['bugpath'], t: 'Bug Path: Sell now sits in the same spot on every tower menu, bottom right, so you never tap it by mistake. And Restart stage in the pause menu starts the stage again from wave 1 with the same towers.' },
      { g: ['bugpath'], t: 'Bug Path: the Garden brings 7 towers, so you pick 6 before a stage; its stages were tuned for the Slingshot.' }
    ] },
    { version: 'v1.122.0', date: '2026-12-18', items: [
      { g: ['app'], t: 'Categories: a search box at the top. Type "che" for the chess games, or a kind of game like patience, maths or 2 players. Press / to jump to it, Esc to clear.' },
      { g: ['app'], t: 'Categories: chips under the search show each group with its count, in one row you can slide. Tap Cards to see only the card games.' },
      { g: ['app'], t: 'Categories: switch between the list and a grid of 3 across with the button by the search; your view and chip are kept. In the grid, tap + to add a game to My games, tap the tick to take it out.' },
      { g: ['app'], t: 'Categories: a Recently played row with your last 4 games, and a small calendar on games whose daily you have not done today.' }
    ] },
    { version: 'v1.121.1', date: '2026-12-18', items: [
      { g: ['anglehunt', 'shapearea'], t: 'Angle Hunt and Shape Area: on a small phone the Exit button is now the same size as in every other game.' }
    ] },
    { version: 'v1.121.0', date: '2026-12-18', items: [
      { g: ['fractions'], t: 'New game: Fraction Pieces (Maths puzzles). School fraction puzzles for P4, P5, P6 and a Challenge level: cut bars into one size, fill a whole, balance two sides.' },
      { g: ['fractions'], t: 'Fraction Pieces: Steps or Type answer. At P4 and P5 the working lines fill in by themselves; at P6 and Challenge you type each line.' },
      { g: ['fractions'], t: 'Fraction Pieces: Bars or Pizza on Fill the whole and Equal fractions. An equal fraction counts (4/6 for 2/3). Three hints a step, a daily puzzle and codes to share.' }
    ] },
    { version: 'v1.120.0', date: '2026-12-18', items: [
      { g: ['bugpath'], t: 'Bug Path: tap a tower and its menu opens right beside it, with an arrow. Upgrade, pick A or B, Shoot first, Sell and the Library are all there. One tap buys.' },
      { g: ['bugpath'], t: 'Bug Path: tap an empty square and a ring of towers opens round it. Tap one to read what it does, tap it again to build. At an edge or a corner the ring turns to the open side.' },
      { g: ['bugpath'], t: 'Bug Path: the menus never cover the tower or the next-wave list, and nothing below the board scrolls any more. The game keeps going while a menu is open; tap off it or press Esc to close it.' }
    ] },
    { version: 'v1.119.0', date: '2026-12-18', items: [
      { g: ['shapearea'], t: 'New game: Shape Area (Maths puzzles). Find the missing side, the area or the perimeter. Levels P4, P5, P6 and Challenge.' },
      { g: ['shapearea'], t: 'Shape Area: type the answer, or use Steps: tap a rule like Rectangle l \u00d7 b and it writes the line. At P6 and Challenge you type each line.' },
      { g: ['shapearea'], t: 'Shape Area: three hints a step (a ring on the next part, the rule to use, then the step done), a daily puzzle and codes to share.' }
    ] },
    { version: 'v1.118.0', date: '2026-12-18', items: [
      { g: ['anglehunt'], t: 'New maths game: Angle Hunt. Find the angle x in a school geometry figure, from P4 to P6 and a Challenge level where you find x, then y.' },
      { g: ['anglehunt'], t: 'Angle Hunt: type the answer, or use Steps: tap an angle, then the rule that gives it (Line 180°, Triangle 180°, Isosceles and more).' },
      { g: ['anglehunt'], t: 'Angle Hunt: 3 hints a step, a daily puzzle the same for everyone, codes to share, and stats per level.' }
    ] },
    { version: 'v1.117.0', date: '2026-12-18', items: [
      { g: ['barmodels'], t: 'New maths game: Bar Models. School word problems for P4 to P6: draw the story as bars cut into equal units, then find one unit.' },
      { g: ['barmodels'], t: 'Build the model with + Bar, Units, + Bit and Brace, then tap Check. At P4 and P5 the units solve themselves; at P6 and Challenge you type each line.' },
      { g: ['barmodels'], t: 'Or switch to Type answer and just type the number. Levels P4, P5, P6 and Challenge, a daily puzzle, codes to share and 3 hints a puzzle.' }
    ] },
    { version: 'v1.116.0', date: '2026-12-18', items: [
      { g: ['bugpath'], t: 'Bug Path: a list on the board shows the next wave: each bug and how many (12x). With two gates, its top line counts each gate.' },
      { g: ['bugpath'], t: 'Bug Path list marks: a wing for flyers, a crown for the boss, a gold ring for Elites, a red ring with an L for Leaders.' },
      { g: ['bugpath'], t: 'Bug Path: during a wave the list fades and counts down. It never blocks a tap, and it moves off a corner that has a gate or a store. The old chips beside Start are gone.' },
      { g: ['bugpath'], t: 'Bug Path: plurals fixed: Crane Flies (not Crane Flys), Roaches.' }
    ] },
    { version: 'v1.115.4', date: '2026-12-18', items: [
      { g: ['bugpath'], t: 'Bug Path Garden: puddles now make bugs Wet, for 2 s after they leave the water. Sparks hit them x2. Flyers stay dry.' },
      { g: ['bugpath'], t: 'Bug Path Hose Line: the Mole Cricket no longer digs past your last towers. It never comes up in the last 4 squares.' }
    ] },
    { version: 'v1.115.3', date: '2026-12-18', items: [
      { g: ['dice'], t: 'Pip Climb Armsmaster: a tempered Crossbow now hits harder, as its card says. Temper, the Finale, Sharp Hands and Opening Act all count now (Crossbow++ on a 4 deals 10, through Guard).' },
      { g: ['dice'], t: 'Pip Climb Armsmaster: the Fire Sword\'s Temper is burn +1 a step, as its card says. The hit past the burn cap no longer gets a hidden +3.' }
    ] },
    { version: 'v1.115.2', date: '2026-12-17', items: [
      { g: ['dice'], t: 'Pip Climb Archer: the Trap quest (Knotted Arrow) needs 18 XP, not 24. Most runs now finish it on floor 2, so floor 3 gets the Weak.' },
      { g: ['dice'], t: 'Pip Climb: right after a win, a quest card shows its new count at once, with a small Quest +1 tag.' }
    ] },
    { version: 'v1.115.1', date: '2026-12-17', items: [
      { g: ['eights'], t: 'Crazy Eights: after See table at a round end, tap Next round on the bar to go on, or Scores to see the box again. At game end, Scores and New game are there.' },
      { g: ['golf'], t: 'Golf: closing the box between holes no longer leaves you stuck. The bar button now reads Next hole.' }
    ] },
    { version: 'v1.115.0', date: '2026-12-17', items: [
      { g: ['animalchess'], t: 'New game: Animal Chess (Two players). Lead one animal into the other den. Rat 1 up to Elephant 8; the Rat beats the Elephant, and the Lion and Tiger jump the pools.' },
      { g: ['animalchess'], t: 'Play a friend on one phone (face-to-face) or the computer: Easy, Medium or Hard. Blue moves first.' },
      { g: ['animalchess'], t: 'Threats: Off, Marks or Arrows. Marks rings your animals that can be taken next move; Arrows also shows who can take them.' },
      { g: ['animalchess'], t: 'A New game option: Elephant can take Rat (On, the main rule, or Off).' }
    ] },
    { version: 'v1.114.0', date: '2026-12-17', items: [
      { g: ['gin'], t: 'New card game: Gin Rummy. Take a card, throw a card, and make sets and runs. Knock when your loose cards add up to 10 or less.' },
      { g: ['gin'], t: 'Play the computer on Easy, Medium or Hard (Hard remembers every card thrown), or a friend on one phone: a cover hides your hand between turns.' },
      { g: ['gin'], t: 'Your hand sorts itself into its best sets and runs and shows your deadwood. Gin, undercuts, lay offs and the bonuses are all counted for you. First to 100 wins.' }
    ] },
    { version: 'v1.113.0', date: '2026-12-17', items: [
      { g: ['klondike'], t: 'New card game: Klondike, the classic patience. Build down in other colours, turn the face-down cards over and send each suit home from A to K.' },
      { g: ['klondike'], t: 'Tap the stock to turn 1 card, or 3 with Draw 3. Turn the waste back over as often as you like. Every deal can be won in Draw 1.' },
      { g: ['klondike'], t: 'Tap or drag, Undo, Hint, a score and a timer, a daily deal and deal codes to share. Once every card is face up, the rest go home by themselves.' }
    ] },
    { version: 'v1.112.0', date: '2026-12-17', items: [
      { g: ['spider'], t: 'New card game: Spider. Build eight runs from K down to A, each of one suit, and they go home. Play with 1, 2 or 4 suits.' },
      { g: ['spider'], t: 'Tap or drag a card, tap the stock to deal 10 more, and use Hint when you are stuck. Score, Undo, deal codes and a Daily deal for each level.' }
    ] },
    { version: 'v1.111.0', date: '2026-12-17', items: [
      { g: ['xiangqi'], t: 'Chinese Chess: clearer threat marks. A piece they can take for free gets a thick ring and a "!". A dashed ring means you can take back. The turn line says how many are free.' },
      { g: ['xiangqi'], t: 'Tap a marked piece to see an arrow from each attacker. A dotted ring shows the piece a cannon jumps.' },
      { g: ['xiangqi'], t: 'In check, a red strip names the piece that checks, with a line to your general.' },
      { g: ['xiangqi'], t: 'The new ! button sets Threats (Off, Mine, Both) and Marks (Soft, Strong). Both also marks pieces you can take.' }
    ] },
    { version: 'v1.110.0', date: '2026-12-17', items: [
      { g: ['golf'], t: 'New card game: Golf. Clear seven columns: play a bottom card that is one rank up or down from the waste. Suit does not matter.' },
      { g: ['golf'], t: 'Stuck? Draw from the stock. Your score is the cards left, so lower is better. Every deal can be cleared, and Hint shows how.' },
      { g: ['golf'], t: 'Play one deal, the Daily, or 9 holes in a row. Turn on K and A connect to let a K and an A touch.' }
    ] },
    { version: 'v1.109.0', date: '2026-12-17', items: [
      { g: ['eights'], t: 'New card game: Crazy Eights. Match the top card by suit or rank. 8s are wild: play one and name the next suit.' },
      { g: ['eights'], t: 'Play 1 to 3 computers (Easy, Medium or Hard), or a friend on one phone: a cover hides your hand while you pass it.' },
      { g: ['eights'], t: 'No card fits? Draw until one does, or pick Draw 1. Play to 100 points or just one round.' }
    ] },
    { version: 'v1.108.0', date: '2026-12-17', items: [
      { g: ['dice'], t: 'Pip Climb Armsmaster: one page a box (Swords, Bows, Shields, Spells), each with its 4 forms on screen. Big Left and Right buttons change the page, and the tabs under them jump to one.' },
      { g: ['dice'], t: 'After you place a value, the board goes to the next page that still has a move. The tabs show the value on each page this turn. The rules do not change.' }
    ] },
    { version: 'v1.107.1', date: '2026-12-17', items: [
      { g: ['dice'], t: 'Pip Climb: the Library has a Statuses & tags tab. It explains every foe trait (like Scorn), notch, quest tag (like Lit), card tag and fight chip.' },
      { g: ['dice'], t: 'Pip Climb: tap a chip in a fight, or the Library button in a foe tip, to open its Library entry. Back takes you to the fight.' }
    ] },
    { version: 'v1.107.0', date: '2026-12-17', items: [
      { g: ['bugpath'], t: 'Bug Path: towers now fire at the rate they show. Before, many waited a little longer between shots.' },
      { g: ['bugpath'], t: 'Pin level 3: Big Needle hits 10 every 2 s (x1.5 on flyers). Triple Shot shoots 3 needles every 0.5 s, hit 2 each.' },
      { g: ['bugpath'], t: 'Stage health is tuned again to match.' }
    ] },
    { version: 'v1.106.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: World 6, The Roof, opens with 10 stars from the Garage. Rain makes bugs wet: sparks and bolts hit them x2. 5 new stages and a new boss, the Hornet Queen.' },
      { g: ['bugpath'], t: 'Crossroads: two gates share a middle road, then split to two stores. The ring at a fork has an arrow to where the next bug goes.' },
      { g: ['bugpath'], t: 'Elites and Leaders on Roof stages 3-5: 2x or 3x health and more gold. Bugs near a Leader walk 10% faster.' },
      { g: ['bugpath'], t: 'Shoot first: tap a Pin, Tack, Stamp, Lamp, Torch or Storm Rod to pick First, Strongest or Leader.' },
      { g: ['bugpath'], t: 'New towers: the Storm Rod and the Rain Barrel. New bugs: Striders, which never get wet, and Crane Flies, which land when wet.' }
    ] },
    { version: 'v1.105.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: World 5, The Garage, opens with 10 stars from the Attic. 5 new stages, from Oil Stain to Big Garage, with a new boss: the Rhino Beetle.' },
      { g: ['bugpath'], t: 'Oil on the road: a bug on an oil square is oiled for 3 s, and fire hits it x2. The new Torch is fire; the new Fan blows flyers back. Both must come.' },
      { g: ['bugpath'], t: 'Roads split now: two gates to one store, or one road to two stores. Bugs take turns, and the chips show how many come at each gate.' },
      { g: ['bugpath'], t: 'New bugs: Pill Bugs curl into a ball with a shell at half health, and Horseflies dash ahead when hit.' },
      { g: ['bugpath'], t: 'Tower tree: Torch and Fan branches. The Library has their cards, and Oil + fire and Wet + fire are open in Combos.' }
    ] },
    { version: 'v1.104.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: combos. A Sprinkler makes bugs Wet for 2 s, and Lamp sparks hit Wet bugs x2. An Ink Pot inks bugs for 2 s: a Stamp hits an inked shell x1.5.' },
      { g: ['bugpath'], t: 'A glued bug in a pepper cloud takes +1 a second. Stamps hit big bugs x1.5: Beetles, Snails, Grubs and every boss. Lamps still do half to them.' },
      { g: ['bugpath'], t: 'A small x2, x1.5, x\u00bd or +1 over a bug shows a stronger or weaker hit. Dots under a bug show Wet and Ink.' },
      { g: ['bugpath'], t: 'The Library has a Combos tab, and each tower card has a hit table: what it cannot hit, and what it hits harder. The tip before a wave names your best towers for its shells, flyers, hidden or big bugs.' },
      { g: ['bugpath'], t: 'Some stages are tougher to make up for the stronger Stamp.' }
    ] },
    { version: 'v1.103.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path has a new Home: a page of its own with a card for each world, its own picture, your stars and what to play next. Lives, Start and 2x only show in a stage.' },
      { g: ['bugpath'], t: 'A saved run waits for you on a Continue card at the top. Pick another stage while a run is saved and Bug Path asks first: Leave, or Keep it.' },
      { g: ['bugpath'], t: 'Home opens at your newest world. A locked world shows how many stars you have, and a tap says which stage to try. The Garage and the Roof are coming soon.' },
      { g: ['bugpath'], t: 'How to play moved behind the ? button (also in the pause menu). The buttons that said Worlds now say Home.' }
    ] },
    { version: 'v1.102.3', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: the Lamp is a support tower now. Its sparks do half to big bugs: Beetles, Snails, Grubs and every boss. It still hits flyers and shows hidden bugs.' },
      { g: ['bugpath'], t: 'The Lamp\u2019s last pick: Moth Light slows flyers in its light by half. The new Warm Glow (it was Bright Arc) makes the towers in its light fire 25% faster; a ring shows which ones.' },
      { g: ['bugpath'], t: 'Tree: Strong Lure (Moth Light slows 60%) and Warmer Glow (Warm Glow 20% stronger) take the place of Moth Zap and Cheap Arc. Your Bright Arc Lamps are Warm Glows now.' },
      { g: ['bugpath'], t: 'Pins can no longer hurt shells: Shell Pin is now Wide Triple (Triple Shot range +0.2). Use Stamps, Ink, Steel Point Tacks or Big Boot on shells.' },
      { g: ['bugpath'], t: 'Some stages got easier to make up for it. A locked world now says how many stars you have, like \u201c10 Desk stars to open \u00b7 6/10\u201d.' }
    ] },
    { version: 'v1.102.1', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: fixed long numbers like Range 2.300000000000003. Numbers now show at most 2 decimals, like 2.3, 0.75 or 1.5 s.' },
      { g: ['bugpath'], t: 'Bug Path code tidied into smaller files; no game change.' }
    ] },
    { version: 'v1.102.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: a Library. Tap it on the world screen, in the pause menu, or on a tower. It has a card for every tower and bug, with a short moving picture.' },
      { g: ['bugpath'], t: 'A tower card shows its cost, hit, range and speed, what it is good and bad against, and its upgrades. A bug card shows its health, speed, bite and gold, what it does, and which towers beat it.' },
      { g: ['bugpath'], t: 'Towers and bugs from a world you have not opened show as \u201c?\u201d until you open it.' },
      { g: ['bugpath'], t: 'The world screen: Tower tree and Library sit at the top, and each world card has its own colour.' }
    ] },
    { version: 'v1.101.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: every tower\u2019s last upgrade is now a pick, A or B, like Moth Light or Bright Arc for a Lamp. You keep it: sell the tower to choose again.' },
      { g: ['bugpath'], t: 'New Pin picks: Big Needle hits 10 every 1.5 s, and 1.5 times that on flyers. Triple Shot shoots 3 bugs at once for 2 each. Your old Sharp Eye Pins are Big Needles now.' },
      { g: ['bugpath'], t: 'Each world after the Desk has towers that must come: the Sprinkler in the Garden, the Tack and Pepper Shaker in the Kitchen, the Lamp and Mirror in the Attic.' },
      { g: ['bugpath'], t: 'They sit first in the loadout with a pin, and you pick the rest. Tree boxes that help one pick show an A or B tag.' }
    ] },
    { version: 'v1.100.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: World 4, The Attic, opens with 10 stars from the Kitchen. It is dark: a tower outside a Lamp\u2019s warm light has 30% less range and can\u2019t see hidden bugs.' },
      { g: ['bugpath'], t: 'New tower: the Mirror. It is small and fits a quarter. A Lamp spark that reaches it jumps on at full power.' },
      { g: ['bugpath'], t: 'New tower: the Snap Trap. Build it on the road: it snaps the first bug for 30, then takes 4 s to reset.' },
      { g: ['spider'], t: 'New bugs: Spiders web the nearest tower (it stops for 3 s), and Wasps fly fast and bite 2 lives. The boss, the Spider Mother, webs 2 towers at once.' },
      { g: ['bugpath'], t: 'The Mirror and the Snap Trap have their own tower tree rows.' }
    ] },
    { version: 'v1.99.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: World 3, The Kitchen, opens with 10 stars from the Garden. 5 stages on the kitchen floor.' },
      { g: ['bugpath'], t: 'Split tiles: tap one to see its 4 quarters. Small towers (Pin, Tack) sit on a free quarter. A short cut runs through some quarters: small bugs take it, big bugs keep to the road.' },
      { g: ['bugpath'], t: 'New towers: the Tack (cheap, small, quick) and the Pepper Shaker (a cloud that hurts and stops healing). Both have tree rows.' },
      { g: ['bugpath'], t: 'New bugs: Silverfish (small, fast, half the glue) and Weevils that dig under. The boss, the Roach King, splits into 4 Silverfish.' },
      { g: ['bugpath'], t: 'With more than 6 towers, you pick 6 before each stage.' }
    ] },
    { version: 'v1.98.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: World 2, The Garden, opens with 10 stars from the Desk. 5 stages on bigger 9 x 13 lawns, and tougher bugs (they pay more Crumbs).' },
      { g: ['bugpath'], t: 'Puddles: bugs on water walk 30% slower, and you can\u2019t build on water.' },
      { g: ['bugpath'], t: 'New tower: the Sprinkler. No damage, but it pushes up to 3 bugs back along the path. It has its own row in the tower tree.' },
      { g: ['bugpath'], t: 'New bugs: Hoppers jump 2 squares out of the glue, and Leafcutters hide behind a leaf for 2 hits. The boss, the Mole Cricket, digs under and pops up further on.' },
      { g: ['bugpath'], t: 'With 6 towers, the build cards sit in 2 rows.' }
    ] },
    { version: 'v1.97.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path has worlds. The Desk holds your 3 maps plus 2 new stages: Margin (12 waves) and Staple Run, a boss map with 2 bosses at once. More worlds are coming.' },
      { g: ['bugpath'], t: 'Stars: a win gives 1, 2 with 10 or more lives left, 3 with all 20. Your old wins already count.' },
      { g: ['bugpath'], t: 'Every run pays Crumbs, win or lose. Spend them in the new Tower tree: each row has 2 boxes, pick one. Swap free, or respec for 70% back.' },
      { g: ['bugpath'], t: 'Before each wave, chips beside Start show what comes: flyers, hidden bugs, shells, healers, fast bugs and the boss. Tap one for a tip.' },
      { g: ['bugpath'], t: 'The short messages now sit on top of the board, so they never cover the tip or the buttons.' }
    ] },
    { version: 'v1.96.0', date: '2026-12-16', items: [
      { g: ['bugpath'], t: 'Bug Path: the maps now sit on a wood desk, drawn on a sheet of paper with a pencil road.' },
      { g: ['bugpath'], t: 'Bugs walk with moving legs. Moths fly over a shadow. Shades fade in near a Lamp.' },
      { g: ['bugpath'], t: 'Every tower hit has its own look: Pin needles, Ink splashes, Lamp sparks that jump, a Stamp thump. Heavy Ink and Quake go boom.' },
      { g: ['bugpath'], t: 'Glued bugs wobble in an ice-blue shell. Acid Glue makes them burn. Shells crack before they break.' },
      { g: ['bugpath'], t: 'Coins fly to your Gold, a red flash shows a lost life, a banner shows each boss, and a held wave gets confetti. With reduced motion: still pictures, no shake.' }
    ] },
    { version: 'v1.95.0', date: '2026-12-15', items: [
      { g: ['dice'], t: 'Pip Climb: new card Shake Off. Put any die on it: your statuses are gone (Weak, Clumsy, Frozen, Mute), and you heal 1.' },
      { g: ['dice'], t: 'New rare card Slip Free. Any die: block 3, and get back a die a foe took or held (Dice Thief, Sticky, Hex, Cobweb and more). Nothing held? Your die rolls again.' },
      { g: ['dice'], t: 'New artifact Loose Knot. Once a fight, the first die a foe takes or holds is yours again.' }
    ] },
    { version: 'v1.94.0', date: '2026-12-14', items: [
      { g: ['dice'], t: 'Pip Climb: the Magician has a secret 2nd subclass. Win a run with all 16 weapons of the Warrior, Archer, Guardian and Mage to open it. The cover shows how many you have won.' },
      { g: ['dice'], t: 'The Magician\u2019s poker hands subclass is now called the Cardician. Your codes, saves and tree stay the same.' }
    ] },
    { version: 'v1.93.0', date: '2026-12-14', items: [
      { g: ['dice'], t: 'Pip Climb: 4 new bosses. Floor 1: the Bramble Boar (level 1+). Each block card you play makes its next hits harder.' },
      { g: ['dice'], t: 'Floor 2: the Moss Tortoise (level 2+). Only your first 3 hits each turn hurt it.' },
      { g: ['dice'], t: 'Floor 3: the Kiln Giant (level 3). Its fuse grows each move. When it falls, you take the fuse. It can kill you.' },
      { g: ['dice'], t: 'Secret floor 4: The Pale Hour, half the time. It never attacks, but your max health drops each turn. At 1 health it hits 99.' },
      { g: ['dice'], t: 'New floor 2 boss traits: Slick Hide and Wind-Up. Elites on floors 2-3 can get Scorn, Fuse or Shrug (level 2+).' }
    ] },
    { version: 'v1.92.0', date: '2026-12-14', items: [
      { g: ['dice'], t: 'Pip Climb: Weak on a foe is stronger. Each of its hits deals 30% less (a hit of 10 deals 7).' },
      { g: ['dice'], t: 'Its Weak number is now how many moves it lasts. It still drops 1 after each foe move, 6 at most.' },
      { g: ['dice'], t: 'Weak on you is the same as before.' },
      { g: ['dice'], t: 'To keep it fair: the Magician\u2019s even Pair, Flush and Four of a Kind no longer give Weak. Four of a Kind hits 1.35x its number (was 1.1x).' },
      { g: ['dice'], t: 'Knotted Arrow now needs 24 XP (was 14). War Growl gives Weak 1 (was 2).' }
    ] },
    { version: 'v1.91.1', date: '2026-12-12', items: [
      { g: ['dice'], t: 'Pip Climb: a Swift foe no longer hits you before your first turn.' },
      { g: ['dice'], t: 'Instead, on your first turn against it you roll half your dice (round down). The Magician: 5 of the 10 dice are locked.' },
      { g: ['dice'], t: 'From your second turn on, you roll all your dice.' }
    ] },
    { version: 'v1.91.0', date: '2026-12-12', items: [
      { g: ['xiangqi'], t: 'Chinese Chess: a taken piece shakes, cracks and fades. Then the mover lands.' },
      { g: ['xiangqi'], t: 'Check! The board shakes a little, "Check! 将军" pops up, and the general glows until the check ends.' },
      { g: ['xiangqi'], t: 'Show threats: a soft red glow on your pieces the other side can take next move. On by default; tap Show threats to turn it off.' }
    ] },
    { version: 'v1.90.1', date: '2026-12-11', items: [
      { g: ['bugpath', 'dice'], t: 'Bug Path is light only, like Pip Climb.' }
    ] },
    { version: 'v1.90.0', date: '2026-12-11', items: [
      { g: ['bugpath'], t: 'New game: Bug Path (Adventure). Bugs walk a path to your store. Build towers beside it to stop them.' },
      { g: ['bugpath'], t: 'Five towers, each with 2 upgrades: Pin, Ink Pot, Glue, Lamp and Stamp.' },
      { g: ['bugpath'], t: 'Shells, flyers, hidden bugs, bugs that split, a boss every 5 waves. Hold 20 waves.' },
      { g: ['bugpath'], t: 'Three maps. Win one to open the next. 2x speed, and it saves between waves.' }
    ] },
    { version: 'v1.89.0', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: levels are now 0-3 and Zen. L3 now has what L5 had. Threats are at L3.' },
      { g: ['dice'], t: 'Level 3: no re-rolls, 2 picks, smaller heals, elites hit harder and come twice a floor, and each boss gets up once more.' },
      { g: ['dice'], t: 'If you won level 4 or 5, that counts as level 3, with your threat points. A run you saved at level 4 or 5 goes on as level 3.' },
      { g: ['dice'], t: 'Pick threats on level 3 after a level 3 win. The secret floor 4 opens at level 3 with any threat.' }
    ] },
    { version: 'v1.88.2', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: switch a pact you hold on or off, for free. No more respec to turn one off.' },
      { g: ['dice'], t: 'An off pact does nothing and takes no slot. 2 pacts can be on at a time.' },
      { g: ['dice'], t: 'Tap a pact in the Hero tree, or use the switches in Your perks on the start screen. A run keeps the pacts it started with.' }
    ] },
    { version: 'v1.88.1', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb Long Sword: the card now shows your hero tree. With a full Stance branch it says block 9\u2212X, not 5\u2212X, and the real deal and throw.' },
      { g: ['dice'], t: 'Nothing about the sword changed: each die always blocked by its own number. Only the words were behind.' }
    ] },
    { version: 'v1.88.0', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb start screen: a tick shows each class and weapon you have won with, and its best level (like L3).' },
      { g: ['dice'], t: 'The level buttons tick each level you have won with the picked class and weapon. Level 5 shows a flame with your most threat points.' },
      { g: ['dice'], t: 'Older wins are read in from your saves. Where the level was never saved, you get a tick without a level.' },
      { g: ['dice'], t: 'Stats has a Won before table: each weapon, its best level and every level won.' }
    ] },
    { version: 'v1.87.0', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: each class tree has a locked Signature box, its big power. Wild Fury, Thorn Oath, Lean Spells and Feral Oath moved there from the pacts.' },
      { g: ['dice'], t: 'New boxes: Volley for the Archer (hits after your first in a turn +4), Top Billing for the Magician (bigger hands hit more, Four of a Kind +10).' },
      { g: ['dice'], t: 'To open a box, play a different class: the box says which, and what to do. A note pops up when you do it. It takes no pact slot.' },
      { g: ['dice'], t: 'Pacts you held or opened before are now your boxes, held or open. Nothing is lost.' },
      { g: ['dice'], t: 'Sentry Oath: dice you gain are d4s now. The Mage and the Magician still never gain a die.' }
    ] },
    { version: 'v1.86.1', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb Magician: bigger hands now always do more. Two Pair gives one status, not two.' },
      { g: ['dice'], t: 'Three of a Kind also blocks. Full House hits with both its numbers and heals. Four of a Kind hits harder.' }
    ] },
    { version: 'v1.86.0', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: your weapon now grows with XP, not with bosses. A fight gives 1 XP, an elite or a boss 3. At 8 XP your weapon goes up a step, at 17 XP once more.' },
      { g: ['dice'], t: 'No boss door: every way up the map is open. Fight a lot for an early step, or take more camps, chests and events.' },
      { g: ['dice'], t: 'A small bar under your gear shows your XP and the next step. Quests now count XP too, with the same numbers.' },
      { g: ['dice'], t: 'New event choices: Bone Dice Game, Watch them play (+2 XP). Mossy Shrine, Kneel and train (+2 XP). Fallen Climber, Read their notes (your quest +2).' },
      { g: ['dice'], t: 'Long Sword: a thrown sword is back in 6 turns (was 4). Dual Swords- takes 1 or 2 (was 1 to 3).' }
    ] },
    { version: 'v1.85.0', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: the hero trees have smaller steps. Each box does one small thing, and boxes cost more the further down they sit. Each class has one new pick.' },
      { g: ['dice'], t: 'You keep all your power: if you owned a box that is now split, its new steps are yours for free.' },
      { g: ['dice'], t: 'Pip shop, on the start screen: buy items for your next run, like Guard Charm, Tonic or Ember Oil. Carry 2 kinds, up to 2 of each. Tap one on your belt in a fight.' },
      { g: ['dice'], t: 'New pact, Packrat: carry 3 kinds of items, but no Herbs at all. First win each weapon: +50 Pips once. Respec gives back 70%.' }
    ] },
    { version: 'v1.84.1', date: '2026-12-11', items: [
      { g: ['dice'], t: 'Pip Climb: no change to play. Our test bot now checks balance with a hero tree a player can really own.' }
    ] },
    { version: 'v1.84.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: the Magician is new. Roll 10 dice, then put 5 in Zone A and 5 in Zone B. Each zone plays its own poker hand. 2 re-rolls a turn.' },
      { g: ['dice'], t: 'Tap Hands to see every hand, an example, and which ones you can make now. The dice now look like real d10s.' },
      { g: ['dice'], t: 'Foe dice: mark one zone to clear one; it does half. Hex and Cobweb lock a die instead of taking it.' },
      { g: ['dice'], t: 'Five of a Kind: statuses go, the foe loses a third, you heal 10. Once a fight; the new Encore artifact makes it twice.' },
      { g: ['dice'], t: 'New quest, Full Deck: score all 9 hands in one run. Reward, Showman: the first time each hand is played in a fight, it gets a bonus.' }
    ] },
    { version: 'v1.83.1', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: Set Shield ++ on the Spiked Shield now makes a 1 or 2 block 5 (was 3).' }
    ] },
    { version: 'v1.83.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: Weak bands. Weak 1-2 takes 1 off each hit, 3-4 takes 2, 5-6 takes 3. It adds up to 6 and drops 1 a turn, for you and for foes.' },
      { g: ['dice'], t: 'Time Bomb: a new foe die. Only a die of exactly its number clears it. After 3 of your turns it blows for 3 times its number, past your block. A 1 is a Damp Bomb: it never blows.' },
      { g: ['dice'], t: 'Waste Not: each die you could have used and left becomes a Mote, which gives the boss Guard 1 and heals it 1. From level 4 the Grave Caller has it, and the Cairn Mother plants Time Bombs.' },
      { g: ['dice'], t: 'Secret floor 4: win level 5 with any threat and a dark stair opens. Gold Camp, camp, then the Drain Maw, whose Drink turns your hits back. Win: +15 Pips and a Deep mark. Lose: still a win.' },
      { g: ['dice'], t: 'Guardian tree: the Sentry Die, one more d4 each turn that only goes on foe dice. Own it and the Sentry Oath pact opens for the other classes.' }
    ] },
    { version: 'v1.82.1', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: the Pause buttons sit in one tidy column, all the same size, in groups.' },
      { g: ['dice'], t: 'Resume is on top. Resign run is last, in red. Escape resumes the run.' },
      { g: ['dice'], t: 'Pip Climb: reward cards fit the screen again with Short text on.' }
    ] },
    { version: 'v1.82.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: the door on the start screen has a colour for each class, with a soft shade.' },
      { g: ['dice'], t: 'Warrior red, Archer green, Guardian silver, Mage ice-blue, Druid brown, and the Magician a rainbow.' }
    ] },
    { version: 'v1.81.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: the die on the start screen shows your level. Level 1 shows 1. Zen and level 0 show the top face.' },
      { g: ['dice'], t: 'The Mage has a d4, so level 5 shows two of them: 4 and 1. The Magician shows the number on a d10.' },
      { g: ['dice'], t: 'The Sword is shorter now, and the Short Bow points the other way. They no longer look like the Long Sword and Long Bow.' }
    ] },
    { version: 'v1.80.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: a new Library. Open it from the start screen, under How to play, or from Pause.' },
      { g: ['dice'], t: 'Eight tabs: Basics, Classes, Cards, Artifacts & Gifts, Statuses, Foes, Pacts & Threats, Tree. Search looks in all of them.' },
      { g: ['dice'], t: 'What you have not met yet shows as a ?. Tap Show all to see everything.' }
    ] },
    { version: 'v1.79.0', date: '2026-12-10', items: [
      { g: ['dice'], t: 'Pip Climb: the start screen picture changes with your class and weapon. A bear for the Bear, a crossbow for the Crossbow, five d10 for the Magician.' },
      { g: ['dice'], t: 'The line under it changes with the class too. Druid: Fill the Grove. Become the beast.' }
    ] },
    { version: 'v1.78.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: foe dice and new foes. From level 2, new foes put curse dice and summon dice in the new On you row above your dice.' },
      { g: ['dice'], t: 'New foes, 4 new elites and 3 new bosses (level 3+): Pox Moth, Web Weaver, Pox Matron, Grave Caller and more. Some Revive a summon you cleared.' },
      { g: ['dice'], t: 'Drag or tap one of your dice onto a foe die: as high as its number clears it, lower takes it down. Tap one to see what it does.' },
      { g: ['dice'], t: 'Counters: the Lancet artifact and the Clean Hands tree box. Level 5 has a new threat, Foe Dice.' }
    ] },
    { version: 'v1.77.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb Druid: Shift Step and Sudden Grove are belt items now, not cards. They take no card slot and no die.' },
      { g: ['dice'], t: 'Tap one on your belt, once a fight. A second pick of the same one makes it +.' },
      { g: ['dice'], t: 'A run you saved with one of these cards: it moves to your belt, and its card slot is free.' }
    ] },
    { version: 'v1.76.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: each card you can pick shows its type, which dice numbers it takes, and the numbers only it would take (green).' },
      { g: ['dice'], t: 'Druid runs show which cards your beast boosts. Warrior runs show which cards use Fury.' }
    ] },
    { version: 'v1.75.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: a cleaner fight screen. Your block sits on your health bar, and so does the foe\u2019s.' },
      { g: ['dice'], t: 'One bag button holds all your artifacts and gifts. The Sly Die and the Flip Coin sit by it; Herbs go on your belt.' },
      { g: ['dice'], t: 'Winning a fight: the foe gets crossed out, "Beaten!", a short tally, then your rewards. A tap skips it; Speed Off has none.' },
      { g: ['dice'], t: 'Druid: Shift Step says which of its two it does now. Ripe Grove shows the doubled die (6 \u00d72 = 12) and if it is used.' }
    ] },
    { version: 'v1.74.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: Honed is now one Common box for every class (40 Pips, after Guard Up). It starts your weapon plain, not -.' },
      { g: ['dice'], t: 'If you owned a class box that did this (Honed Edge, Strung Bow, Tuned Well, Braced Shield, Rooted Grove, Practised Hands), you get its 10 Pips back.' },
      { g: ['dice'], t: 'New class boxes in their place: Camp Stew, Spare String, Faint Glow, Firm Footing, Soft Moss, Tip Jar.' },
      { g: ['dice'], t: 'Your perks: see what your tree gives this class and weapon, from the start screen or Pause.' }
    ] },
    { version: 'v1.73.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb (issue #15): Heave takes any two dice now. It deals their total +1.' },
      { g: ['dice'], t: 'Dead Eight rests 1 turn after it hits, so you can use it every other turn.' }
    ] },
    { version: 'v1.72.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: the path pick after a boss now shows each path\u2019s ++ too, under its +.' }
    ] },
    { version: 'v1.71.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb Fire Sword: three new burn cards can show as rewards, only in Fire Sword runs.' },
      { g: ['dice'], t: 'Coal Spill (1-2: burn 2), Flare Cut (5-6: deal the die, burn 1), Hot Guard (odd: burn 1, block 1).' }
    ] },
    { version: 'v1.70.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: the Magician, a 6th class. Win a run as the Druid to open it.' },
      { g: ['dice'], t: 'The Magician has no gear: 5 dice of 1\u201310 and two poker hands a turn. Keep any dice, re-roll the rest up to 3 times.' },
      { g: ['dice'], t: 'Pair, Two Pair, Three of a Kind, Flush, Straight, Full House, Four of a Kind: each does its own thing. Five of a Kind wins the fight.' },
      { g: ['dice'], t: 'Magician paths: Loaded (no 1s) or Wild (a Magic die). Rewards hone your hands. A new pact: Heavy Wager.' }
    ] },
    { version: 'v1.69.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb fix: a battle that finishes a quest no longer freezes. The reward shows at once.' },
      { g: ['dice'], t: 'Pip Climb Flip Coin: flip a die, then the coin rests a turn. Lift a die and tap the coin (or drop the die on it).' },
      { g: ['dice'], t: 'Pip Climb hero tree: Respec takes back only the tab you are on. Reset all trees takes back everything.' },
      { g: ['dice'], t: 'Pip Climb: a Short text switch by Pause. Fights fit better: artifacts and gifts on one row, Boss under its picture.' },
      { g: ['dice'], t: 'Pip Climb fixes: notch cards, path cards and tree texts read in full; Wide Flame says Any die; no Lantern without a Torch.' }
    ] },
    { version: 'v1.68.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb fights move: hits land as red ink stamps, block and guard show what they soaked, a new status gets a pencil ring, and big hits get a banner.' },
      { g: ['dice'], t: 'Pip Climb: the foe\u2019s turn plays one hit at a time. Tap, or press Space, Enter or Esc, to skip to the end.' },
      { g: ['dice'], t: 'Pip Climb: new Fight speed in Pause: Normal, Fast or Off. Reduced motion on your phone means Off.' }
    ] },
    { version: 'v1.67.1', date: '2026-12-09', items: [
      { g: ['pipfarm'], t: 'Pip Farm fix: the All sixes goal now needs exactly 3 dice. Try it early, or after a replant.' }
    ] },
    { version: 'v1.67.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb Mage: after Mirror sends a hit back, it rests a turn.' },
      { g: ['dice'], t: 'Pip Climb Short Bow tree: Hit and Run blocks only when the first shot is a 1 or 2.' }
    ] },
    { version: 'v1.66.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: the Torch quest takes 9 wins (was 12). A thrown Long Sword is back in 4 turns (Quick Return: 3).' },
      { g: ['dice'], t: 'Pip Climb (issue #14): Long Toss throws for 9 (++: 10), no Weak.' },
      { g: ['dice'], t: 'Pip Climb Owl: when you change, used cards are fresh again and your Weak, Clumsy, Frozen and Mute are gone.' },
      { g: ['dice'], t: 'Pip Climb Guardian: Old Wounds gives 3 more Grudge for a foe hit of 12 or more. Tower Shield: Thorns +1 (was 2).' },
      { g: ['dice'], t: 'Pip Climb trims: Rage Guard, Wide Grip, Hit and Run, Opening Shot, Chain Arc, Spiked Shield tree; Fire Well coats are stronger.' }
    ] },
    { version: 'v1.65.1', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb fix: start a run and give up at once no longer gives a Pip.' },
      { g: ['dice'], t: 'Pip Climb: gold Pips count only gold you won, not your start gold. No battle, no Pips.' }
    ] },
    { version: 'v1.65.0', date: '2026-12-09', items: [
      { g: ['xiangqi'], t: 'Chinese Chess: play the computer, or a friend on one phone as before.' },
      { g: ['xiangqi'], t: 'The computer has Easy, Medium and Hard. Play Red or Black.' },
      { g: ['xiangqi'], t: 'Undo takes back your move and the reply. Pause stops the computer thinking.' },
      { g: ['xiangqi'], t: 'Chinese Chess has a New game box and a How to play. Stats count your wins per level.' }
    ] },
    { version: 'v1.64.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb maps have 6 rows now: every way up is 6 rooms. The boss wants 3, 4, 4 fights won.' },
      { g: ['dice'], t: 'Pip Climb event rooms (?): a short scene and a choice. 10 events, 1 or 2 a floor.' },
      { g: ['dice'], t: 'Pip Climb events: Bone Dice Game, Mossy Shrine, Netted Goblin, Rope Bridge, Blue Toadstools, Fallen Climber.' },
      { g: ['dice'], t: 'Pip Climb events: Still Pool, Toll Gate, Cold Forge (a notch for a fifth of your health), Shouting Cave.' },
      { g: ['dice'], t: 'Pip Climb (issue #12): map rooms sit a little off the grid. A win gives +1 max health (was +2).' }
    ] },
    { version: 'v1.63.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb Trail Gifts: buy Trail Luck (Common tree). Floors 2 and 3 start with a pick of 3 gifts.' },
      { g: ['dice'], t: 'Pip Climb: one gift is safe, one strong with a downside, one safe or odd. Each lasts the run.' },
      { g: ['dice'], t: 'Pip Climb gifts: Thick Shawl, Spare Pouch, Key Pair, Spare Throw, Sharp Mood, Laden Pack, Grim Purse.' },
      { g: ['dice'], t: 'Pip Climb gifts: Bold Detour, Flip Coin, Slow Bloom, Thin Pack, Fog Path. Every class, the Druid too.' },
      { g: ['dice'], t: 'Pip Climb: gifts are tags with a bow, in their own row. Pause lists them under Gifts.' }
    ] },
    { version: 'v1.62.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb notches: cut a lasting change into one card. One a card, 3 a run.' },
      { g: ['dice'], t: 'Pip Climb: an elite\u2019s 3rd pick is Notch a card (levels 0\u20132). Pick 1 of 3, then the card.' },
      { g: ['dice'], t: 'Pip Climb twisted notches: 2 upsides and 1 downside. Fever Edge, Glass Bite, Odd Twin, Lead Hilt, Blood Sip.' },
      { g: ['dice'], t: 'Pip Climb hero tree: Notch Knife (Common). Camps sell a notch for 25 gold.' },
      { g: ['dice'], t: 'Pip Climb: a card a notch does nothing on is greyed and says why. Back takes you to the picks.' }
    ] },
    { version: 'v1.61.0', date: '2026-12-09', items: [
      { g: ['dice'], t: 'Pip Climb: a new class, the Druid, a shapeshifter. It opens after a run won as the Guardian.' },
      { g: ['dice'], t: 'Pip Climb Druid: the Grove takes up to 2 dice a turn and adds up their pips. At 12 you transform.' },
      { g: ['dice'], t: 'Pip Climb Druid: a transform boosts each attack and block card once. Then the Grove rests 3 turns.' },
      { g: ['dice'], t: 'Pip Climb Druid: pick a beast for the run: Bear, Wolf, Wyvern or Owl. The Owl lasts the whole fight.' },
      { g: ['dice'], t: 'Pip Climb Druid: its own reward cards, quest, pact and hero trees. Hero tree: Common, Classes and Pacts tabs.' }
    ] },
    { version: 'v1.60.0', date: '2026-12-08', items: [
      { g: ['spotdiff'], t: 'New game: Spot the Difference (Picture puzzles). Two pictures, a few things changed. Tap each one.' },
      { g: ['spotdiff'], t: 'Eight themes in two looks: Ink Sketch in colour, and Halftone Line in one ink, a bit harder.' },
      { g: ['spotdiff'], t: 'A wrong tap adds 5 seconds. Hint rings where to look, for 20 seconds.' },
      { g: ['spotdiff'], t: 'Every picture has a code like park-0123. A new Daily each day.' }
    ] },
    { version: 'v1.59.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb: a new artifact for every class, the Restless Die.' },
      { g: ['dice'], t: 'While you hold it, a die you roll again never lands on the number it had. A d4 has 3 numbers left.' },
      { g: ['dice'], t: 'With the Spare Die too, it lands on a 3 or more that is not its old number.' }
    ] },
    { version: 'v1.58.0', date: '2026-12-08', items: [
      { g: ['dotlanes'], t: 'Dot Lanes: 10 levels a size now, not 30. We kept the hardest 10.' },
      { g: ['dotlanes'], t: 'Dot Lanes: your ticks stay on the levels that are still here.' }
    ] },
    { version: 'v1.57.0', date: '2026-12-08', items: [
      { g: ['tiptoe'], t: 'Tiptoe Field is now called Minesweeper. Your saves, best times and stats stay.' },
      { g: ['suitsort'], t: 'Suit Sort is now called FreeCell. Your saves, best times and stats stay.' }
    ] },
    { version: 'v1.56.1', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb fix: the Dual Swords damage hint now shows each hit. With Triple Cut, a 1 shows 1 \u00d73 = 3.' },
      { g: ['dice'], t: 'Pip Climb fix: bonus hits show too, like 2 +1, 2, 2 = 7. Quick Shot shows its hits the same way.' }
    ] },
    { version: 'v1.56.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb weapon paths: the boss that makes your weapon + now shows two cards. Pick one path for the run.' },
      { g: ['dice'], t: 'Pip Climb: Path A follows the first branch of the weapon\u2019s tree, Path B the second. ++ adds to the same path.' },
      { g: ['dice'], t: 'Pip Climb: all 16 weapons have two paths. Warrior paths add damage or block.' },
      { g: ['dice'], t: 'Pip Climb: Archer, Mage and Guardian paths do new things: a die back, a held foe move, Bleed, mana that comes back, Aura that burns, block that hits back.' },
      { g: ['dice'], t: 'Pip Climb: Kept Ward now brings your tree\u2019s Ward bonus (Aura, and Frost Skin\u2019s Chill) into each fight.' }
    ] },
    { version: 'v1.55.0', date: '2026-12-08', items: [
      { g: ['chess'], t: 'New game: Chess. Play a friend on one phone, or the computer.' },
      { g: ['chess'], t: 'The computer has Easy, Medium and Hard. Undo takes back your move and its reply.' },
      { g: ['chess'], t: 'Full rules: castling, en passant, pick your piece when a pawn reaches the end, all the draws.' },
      { g: ['chess'], t: 'Shuffled start: the back row is mixed up, the same for both sides.' },
      { g: ['chess'], t: 'Face-to-face view turns Black upside down for the player across the table.' }
    ] },
    { version: 'v1.54.0', date: '2026-12-08', items: [
      { g: ['pipfarm'], t: 'New game: Pip Farm (Quick play). Tap to roll your dice; every pip is yours.' },
      { g: ['pipfarm'], t: 'Buy more dice, rich soil, weeding, twin rows, a lucky 6 and an auto-roller.' },
      { g: ['pipfarm'], t: 'The auto-roller earns while you are away, up to 8 hours.' },
      { g: ['pipfarm'], t: 'Goals and replanting give a small bonus that you keep for good.' }
    ] },
    { version: 'v1.53.0', date: '2026-12-08', items: [
      { g: ['rollbrick'], t: 'New game: Roll Brick (Quick play). Tip the brick and stand it up on the hole.' },
      { g: ['rollbrick'], t: 'If any part of it goes off the floor, it falls. Undo takes it back.' },
      { g: ['rollbrick'], t: 'Later levels add cracked tiles, switches and bridges, one idea at a time.' },
      { g: ['rollbrick'], t: '60 levels and a Daily. Finish in par for 3 stars.' }
    ] },
    { version: 'v1.52.0', date: '2026-12-08', items: [
      { g: ['mancala'], t: 'New game: Mancala (Two players). Sow seeds round the board to fill your store.' },
      { g: ['mancala'], t: 'Last seed in your store: go again. Last seed in an empty pit on your side: take the seeds across.' },
      { g: ['mancala'], t: 'Two players on one phone, face to face, or play the computer on Easy or Hard.' },
      { g: ['mancala'], t: 'The seeds drop one pit at a time. Undo, pause, and your game is saved.' }
    ] },
    { version: 'v1.51.0', date: '2026-12-08', items: [
      { g: ['carpark'], t: 'New game: Car Park (Quick play). Slide the cars and trucks to get the red car out.' },
      { g: ['carpark'], t: 'Drag a car along its line, or tap a car and then where it should go.' },
      { g: ['carpark'], t: '200 levels from Easy to Expert, and a new Daily lot each day.' },
      { g: ['carpark'], t: 'Par is the fewest moves. Beat it for 3 stars. Stuck? Hint shows the next move.' }
    ] },
    { version: 'v1.50.1', date: '2026-12-08', items: [
      { g: ['tiptoe'], t: 'Minesweeper: the Exit button sits in the same place as in the other games on small phones.' }
    ] },
    { version: 'v1.50.0', date: '2026-12-08', items: [
      { g: ['dotlanes'], t: 'New game: Dot Lanes (Picture puzzles). Drag a lane from each dot to its twin.' },
      { g: ['dotlanes'], t: 'Lanes may not cross. Win when every pair is joined and every cell is used.' },
      { g: ['dotlanes'], t: '150 levels from 5 × 5 to 9 × 9, each with one answer, and a Daily.' },
      { g: ['dotlanes'], t: 'Undo, Reset, and a Hint that shows one lane.' }
    ] },
    { version: 'v1.49.0', date: '2026-12-08', items: [
      { g: ['tackwheel'], t: 'New game: Tack Wheel. Tap to fire a tack into a turning wheel.' },
      { g: ['tackwheel'], t: 'Do not let a tack touch another one. Place them all to clear the level.' },
      { g: ['tackwheel'], t: '100 levels and a Daily. Later wheels speed up, slow down and turn back.' },
      { g: ['tackwheel'], t: 'Get 3 stars by clearing a level on your first try.' }
    ] },
    { version: 'v1.48.0', date: '2026-12-08', items: [
      { g: ['suitsort'], t: 'New game: FreeCell, in a new Card games group. Sort all 52 cards home, A to K by suit.' },
      { g: ['suitsort'], t: 'Eight columns, four spare cells: a red 6 goes on a black 7. Tap a card to move it, or drag it.' },
      { g: ['suitsort'], t: 'Runs in order move together when there is room. Safe cards go home by themselves.' },
      { g: ['suitsort'], t: 'Deal codes and a Daily. Every deal can be won: our solver checks each one.' }
    ] },
    { version: 'v1.47.0', date: '2026-12-08', items: [
      { g: ['tiptoe'], t: 'New game: Minesweeper. Hazards hide in the field. Each number says how many touch it.' },
      { g: ['tiptoe'], t: 'Open every safe cell. Hold a cell, or use Flag, to mark a hazard.' },
      { g: ['tiptoe'], t: 'No guessing: every board can be solved by thinking alone. Start on the ringed cell.' },
      { g: ['tiptoe'], t: 'Square or Hex fields, Easy, Medium and Hard, board codes and a Daily.' }
    ] },
    { version: 'v1.46.0', date: '2026-12-08', items: [
      { g: ['sudoku', 'dice', 'word'], t: 'New home: My games shows only your games. A new player starts with Sudoku, Pip Climb and Word.' },
      { g: ['app'], t: 'Categories shows every game by kind. Tap Add or Remove to change My games.' },
      { g: ['app'], t: 'Edit on My games: move a game up or down, or remove it.' },
      { g: ['app'], t: 'Played before? Every game you opened, saved or have stats for is already in My games.' },
      { g: ['app'], t: 'Today shows the daily puzzles of your games. New games get a New mark in Categories.' }
    ] },
    { version: 'v1.45.0', date: '2026-12-08', items: [
      { g: ['fence'], t: 'New game: Hem In (Quick play). Put one fence a turn on a hex board. Fence the runner in before it gets to the edge.' },
      { g: ['fence'], t: 'Hem In: Easy and Hard (fewer fences to start, and a smarter runner). Every board can be won.' },
      { g: ['fence'], t: 'Hem In: board codes, a Daily board, and one Undo a game.' }
    ] },
    { version: 'v1.44.0', date: '2026-12-08', items: [
      { g: ['target'], t: 'New game: Target Sums. Six numbers, one target from 100 to 999.' },
      { g: ['target'], t: 'Tap a number, a sign, then another number to make a new one. Hit the target exactly.' },
      { g: ['target'], t: 'Easy and Hard, puzzle codes and a Daily. Every puzzle has an answer.' },
      { g: ['target'], t: 'Stuck? Show answer gives your closest try and one way to do it.' }
    ] },
    { version: 'v1.43.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb class quests: the Archer\u2019s Trap, the Mage\u2019s Ward and the Guardian\u2019s Taunt each have a quest now.' },
      { g: ['dice'], t: 'Pip Climb Archer: hold the Trap and win 10 battles for Knotted Arrow. Your first bow shot each turn leaves the foe Weak 1.' },
      { g: ['dice'], t: 'Pip Climb Mage: hold the Ward and win 8 battles for Kept Ward. Each fight starts with Aura 4.' },
      { g: ['dice'], t: 'Pip Climb Guardian: hold the Taunt and win 12 battles for Sore Pride. Each fight starts with Grudge 3.' },
      { g: ['dice'], t: 'Pip Climb: the quest item is used up when it is done, so its slot is free. Trap, Ward and Taunt have no + now.' }
    ] },
    { version: 'v1.42.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb Kindle Steel: a Lit weapon no longer burns. Each use first breaks 2 of the foe\u2019s guard, then hits.' },
      { g: ['dice'], t: 'Pip Climb: no guard, nothing more. Dual Swords break 2 a use, not 2 a hit. It stacks with Oak Wedge.' },
      { g: ['dice'], t: 'Pip Climb: the Torch quest now takes 12 wins (was 8).' }
    ] },
    { version: 'v1.41.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb: 8 new artifacts for every class. Steady Charm, Warm Coal and Clang Bell stop Weak and Clumsy, Frozen, and Mute and Hex.' },
      { g: ['dice'], t: 'Pip Climb: Catch Knot stops the first status of each fight. A \u201cblocked\u201d chip shows what a charm stopped.' },
      { g: ['dice'], t: 'Pip Climb: Oak Wedge takes 1 off foe guard. Trait Breaker turns off each foe\u2019s first trait.' },
      { g: ['dice'], t: 'Pip Climb: Sly Die turns one die to 6, once a fight. Snail Shell keeps up to 3 block for your next turn.' },
      { g: ['dice'], t: 'Pip Climb level 5: a new threat, Bitter Crown (1 point). A boss\u2019s statuses get past your charms.' }
    ] },
    { version: 'v1.40.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb: every floor has its own map now. The middle rows have 2 or 3 rooms, and the ways split and meet.' },
      { g: ['dice'], t: 'Pip Climb: the same code still makes the same maps. Every way up is still 5 rooms.' },
      { g: ['dice'], t: 'Pip Climb: a run saved on the old map starts its floor again, with all you had.' }
    ] },
    { version: 'v1.39.0', date: '2026-12-08', items: [
      { g: ['dice'], t: 'Pip Climb quests: hold the Torch and win 8 battles: your weapon is Lit (each use: Burn 1). Fire Sword: the Ember Fan, for Bellows Mastery.' },
      { g: ['dice'], t: 'Pip Climb: the Torch takes 5\u20136 and burns 3. Spare Die: a re-rolled die is never below 3.' },
      { g: ['dice'], t: 'Pip Climb Dual Swords: no Heavy Hilt curse. Dual Swords+ and Cross Guard block 1. New tree box Blade Fence: each use blocks 1.' },
      { g: ['dice'], t: 'Pip Climb: skip a reward for 5 gold. Gold left at the end gives Pips: 1 for each 20.' },
      { g: ['dice'], t: 'Pip Climb Short text: fight cards are short rows, the need inside the die box.' }
    ] },
    { version: 'v1.38.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb: each pact is locked until you do its challenge. Then it still costs Pips.' },
      { g: ['dice'], t: 'Pip Climb: a locked pact shows its challenge and how far you are, like \u201cArcher L3+ wins: 5/8\u201d.' },
      { g: ['dice'], t: 'Pip Climb: runs from this version on count. A note pops up when you finish one.' },
      { g: ['dice'], t: 'Pip Climb: a pact you hold already stays yours.' }
    ] },
    { version: 'v1.37.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb Warrior: every foe hit on you gives Fury +1, blocked or not. Still 3 at most.' },
      { g: ['dice'], t: 'Pip Climb Guardian: Spite Strike replaces the Cleaver. It takes 1\u20134: spend all your Grudge, deal 2 for each. The Grudge Mace deals your Grudge \u00d71.5.' },
      { g: ['dice'], t: 'Pip Climb: Weak on a foe adds up now, 6 turns at most. Each of its hits still deals 1 less.' },
      { g: ['dice'], t: 'Pip Climb Archer: new cards Snag Shot, Prey Shot, Wear Down and Burr Arrow. A new artifact, Scout\u2019s Lens.' },
      { g: ['dice'], t: 'Pip Climb Archer tree: First Snare (was Deep Duck). Each fight starts with the foe Weak 1.' }
    ] },
    { version: 'v1.36.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb: fewer look-alike cards. Hide Coat takes odd dice: block +1, Grudge +1. Bramble Wall 5\u20136: Thorns stop fading.' },
      { g: ['dice'], t: 'Pip Climb Archer: Smoke Bomb takes 1\u20132. Mark (4+): your next hit deals double. High Arrow hits 4, three times.' },
      { g: ['dice'], t: 'Pip Climb Archer: Forked Arrow odd goes through Guard. Cloak blocks the die +2 and makes the foe Weak 1.' },
      { g: ['dice'], t: 'Pip Climb: Moon Charm (Mage) deals the die and gives Shock +1. Twin Daggers deal the die +2 and give Fury +1.' }
    ] },
    { version: 'v1.35.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb Herbs is a potion now, not a card. Tap the green leaf: heal 5. 2 uses a floor, back on each new floor. Herbs+ gives 3.' },
      { g: ['dice'], t: 'Pip Climb: a boss won heals you to full. An elite won heals 10. Level 3+: a boss heals to 80%, an elite 7. A fight heals nothing (+2 max health).' },
      { g: ['dice'], t: 'Pip Climb: a camp sleep heals 40% of your max health (was 35%). The new floor heal (a third of what you lost) is gone.' },
      { g: ['dice'], t: 'Pip Climb: other heals are smaller. Siphon, Fang and Field Kit heal less, Wolf Tooth once a turn, Catch Breath 1, Warm Fire 3, Camp Kit 6, Up Again 40%, Hot meal 8.' },
      { g: ['dice'], t: 'Pip Climb Short text works now: one line on cards, split cards, rewards, the replace step, artifacts and the tree. It changes at once on the pause screen.' }
    ] },
    { version: 'v1.34.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb Hero tree: a map of round boxes. Tap one to read it, then Buy. Tabs show how many you own, and a red dot when you can buy there.' },
      { g: ['dice'], t: 'Pip Climb: Short text on the pause screen makes cards one line. Hold a card in a fight for its full text.' },
      { g: ['dice'], t: 'Pip Climb: tap your artifacts to read them all. The pause screen lists them too.' },
      { g: ['dice'], t: 'Pip Climb: the gear order and the drop step show your cards 2 a row, as in a fight, with what each does.' },
      { g: ['app'], t: 'All games: no zoom on a double tap or pinch on the boards. The home screen never slides sideways.' }
    ] },
    { version: 'v1.33.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb: your weapon starts a step weaker, like Sword-. Each boss makes it one step better.' },
      { g: ['dice'], t: 'Pip Climb: more dice. A Small Die adds a d4 (1\u20134, a triangle), a Big Die a d6. Two new dice artifacts.' },
      { g: ['dice'], t: 'Pip Climb: two-dice cards. Put 2 dice on one card: a total, a pair or two in a row. Tap the card to take the first die back.' },
      { g: ['dice'], t: 'Pip Climb: split cards. The die picks the line: odd or even, or a 4 or 1\u20133. Acid Arrow deals 2 now. A Muted well rounds up.' },
      { g: ['dice'], t: 'Pip Climb: a Pacts tab in the Hero tree (strong, with a downside). Retry fight after a loss. Resign run in Pause.' }
    ] },
    { version: 'v1.32.1', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb Long Sword tree: Quick Return is now a pick of 2, not a must-have box.' },
      { g: ['dice'], t: 'Pip Climb Quick Return: the sword is back in 2 turns. But a throw turn is a leap: each hit still deals a quarter, and block does not help.' },
      { g: ['dice'], t: 'Pip Climb Long Sword: the new first box is Heavy Tip: a throw deals 4 more. Daze deals 3 more too. Low Throw is gone.' }
    ] },
    { version: 'v1.32.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb Hero tree: weapon trees. Each class tab has small tabs for its 4 weapons. A weapon tree opens once you use that weapon.' },
      { g: ['dice'], t: 'Pip Climb weapon trees: 2 branches each. In a branch you pick 1 of 2 boxes, like more burn or harder burn for the Fire Sword.' },
      { g: ['dice'], t: 'Pip Climb class trees grow to 12 boxes: one branch for the class skill, one for health and kit, each with a pick of 2.' },
      { g: ['dice'], t: 'Pip Climb: Wolf Tooth heals when your weapon deals 6 or more. The Fire Sword (burn), Grudge Mace and Shove Shield count now.' },
      { g: ['dice'], t: 'Pip Climb: respec is still free, and frees your picks.' }
    ] },
    { version: 'v1.31.0', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb is harder. Foes have guard: block they get back each turn (a small shield by the name). The Crossbow goes through it.' },
      { g: ['dice'], t: 'Pip Climb: foes have traits, small marks by the name. Tap one to read it. Later floors have harsher ones, higher levels more. Bosses get a boss trait, like Rising Tide or Dice Thief.' },
      { g: ['dice'], t: 'Pip Climb Herbs: any die. The 1st die a turn heals half of it, the 2nd heals 1.' },
      { g: ['dice'], t: 'Pip Climb: camps heal a bit less and fights give less gold. The Hero tree gives more, so it matters. New threats: Foe Guard, More Traits.' },
      { g: ['dice'], t: 'Pip Climb: each stage has its own map art: grass to forest, oasis to desert, ash to volcano.' }
    ] },
    { version: 'v1.30.1', date: '2026-12-07', items: [
      { g: ['dice'], t: 'Pip Climb fix: Freeze never hits your first card (your weapon or the Mage\u2019s well), so a Mage is never left with nothing to do.' },
      { g: ['dice'], t: 'Pip Climb: when nothing fits, End turn lights up and the message says so.' },
      { g: ['dice'], t: 'Pip Climb Guardian: each foe hit gives 1 Grudge, or 2 if it gets past your block. Thorns go up to 5.' },
      { g: ['dice'], t: 'Pip Climb Guardian: Spiked Shield blocks 1 and gives Thorns the die +1. Tower Shield blocks the die \u22123 and gives Thorns +2. Fights end sooner.' }
    ] },
    { version: 'v1.30.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb Mage, new: you roll 5 dice of 1-4 (purple triangles). Your staff and the Mana Well are now one card, your well.' },
      { g: ['dice'], t: 'Pip Climb Mage: each well starts with its own spells. Oak mixes lightning and cold, Storm has lightning, Fire has Fireball, Rune has cold.' },
      { g: ['dice'], t: 'Pip Climb Mage: Jolt and Arc build Shock this turn; Arc hits harder with each one. Fireball needs full mana and burns 5.' },
      { g: ['dice'], t: 'Pip Climb Mage: Chill makes each foe attack weaker; Cold Crack turns it into damage. Fire Coat gives Aura and burns.' },
      { g: ['dice'], t: 'Pip Climb Mage: Recast costs half your last spell. Mage codes now play the new Mage.' }
    ] },
    { version: 'v1.29.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: every run earns Pips, win or lose. More for elites, bosses and a win, and more on higher levels.' },
      { g: ['dice'], t: 'Pip Climb: win a run to open the Hero tree on the start screen. Spend Pips on more health, gold, a re-roll and more. Respec is free.' },
      { g: ['dice'], t: 'Pip Climb: each class has its own tree, open once you have played it. Fury 1 at the start, a 2nd Aim, more mana, Grudge 2, and more.' },
      { g: ['dice'], t: 'Pip Climb: after a level 5 win, pick threats for level 5 runs: tougher foes for more Pips. Your run shows as L5+N.' },
      { g: ['dice'], t: 'Pip Climb: codes stay the same. The tree and threats never change the map, the foes or the dice.' }
    ] },
    { version: 'v1.28.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: a fourth class, the Guardian. Win a run as the Mage to open it. 28 health, a shield or a mace, Shield, Taunt and Cleaver.' },
      { g: ['dice'], t: 'Pip Climb Guardian: Grudge. Each hit that gets past your block gives 1 (up to 10). The Grudge Mace and Hit Back spend it.' },
      { g: ['dice'], t: 'Pip Climb Guardian: Thorns hurt the foe each time it hits you, then drop by 1 a turn. Taunt makes the foe attack next.' },
      { g: ['dice'], t: 'Pip Climb Guardian: four weapons (Tower, Spiked and Shove Shields, Grudge Mace), its own rewards, and rare Old Scar: Grudge up to 15, half kept for the next fight.' }
    ] },
    { version: 'v1.27.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: a Record stats switch (off at first). It keeps what you were offered and picked, and how each run went, on this phone only.' },
      { g: ['dice'], t: 'Pip Climb Stats: win % by class, weapon and level, and how often each card and artifact is picked. Save a file or Copy to send it; Import adds runs from another player.' }
    ] },
    { version: 'v1.26.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: a new class, the Mage. Win a run on level 2 or higher to open it. 18 health, a staff, and spells that cost mana.' },
      { g: ['dice'], t: 'Pip Climb Mage: put dice in the Mana Well for mana, then tap a spell to cast it. Aura is the Mage\u2019s block: it stays between turns.' },
      { g: ['dice'], t: 'Pip Climb Mage: four staffs (Oak, Fire, Rune, Storm), its own rewards, and rare Mana Pearl: up to 5 mana carries to the next fight.' },
      { g: ['dice'], t: 'Pip Climb: a new status, Mute, and a new artifact, Brace (unused dice block). Both are in new runs only; old codes play as before.' },
      { g: ['dice'], t: 'Pip Climb: burn now drops by 1 each turn. Fire Sword burn past 5 hits at once. Herbs heals the die. A thrown Long Sword comes back 3 turns later.' }
    ] },
    { version: 'v1.25.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: card types take less room. Level 3 keeps 4 dice, but rewards show 2 picks. How to play has a table of the levels.' },
      { g: ['dice'], t: 'Pip Climb: the Long Sword takes 1-5. A 4 deals 4 and blocks 1 (they add up to 5). A 1 throws it: deal 6, dodge every hit.' },
      { g: ['dice'], t: 'Pip Climb: your starting weapon stays first and cannot be dropped. It becomes + after the floor 1 boss and ++ after the floor 2 boss.' },
      { g: ['dice'], t: 'Pip Climb Warrior: Fury. Each hit you take gives +1 (up to 3); your next attack deals that much more. Rare Battle Drum: Fury counts double.' },
      { g: ['dice'], t: 'Pip Climb Archer: Short Bow deals the die (no +1); Long Bow takes up to 3 dice. Rare Prism Quiver: your aimed die can go 1 up or down.' }
    ] },
    { version: 'v1.24.0', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb: every card has a coloured strip with a shape: orange spike for Attack, blue shield for Defense, grey ring for Utility. Cards that do two show both.' },
      { g: ['dice'], t: 'Pip Climb: tap Gear on the map or at a camp to change the order of your cards. Drag them, or use the arrows. Fights show your cards in that order.' },
      { g: ['dice'], t: 'Pip Climb Archer: the Long Bow takes as many dice as you like in a turn. The first die deals its full number; each more die adds 1 (Long Bow+: 2).' }
    ] },
    { version: 'v1.23.1', date: '2026-12-06', items: [
      { g: ['dice'], t: 'Pip Climb Archer: the Short Bow deals 1 more each shot. Split Arrow now rests 1 turn: skip next turn, ready the turn after.' },
      { g: ['dice'], t: 'Pip Climb Archer: a Crossbow run starts with Slow Crank, a curse: 1 fewer die on the first turn of each fight.' },
      { g: ['dice'], t: 'Pip Climb: long card names now wrap to a second line instead of being cut off. Dodge is now called Duck.' }
    ] },
    { version: 'v1.23.0', date: '2026-12-05', items: [
      { g: ['dice'], t: 'Pip Climb: a new class, the Archer. Win a run to open it, then pick Warrior or Archer. 20 health and a bow: Short Bow, Long Bow, Crossbow or Acid Bow.' },
      { g: ['dice'], t: 'Pip Climb Archer: Aim keeps a die for next turn. Dodge makes one hit miss, Trap makes the foe Weak, Acid Bow adds Corrode. Bows open with Archer wins.' },
      { g: ['dice'], t: 'Pip Climb Archer: its own rewards: Quick Shot, Cloak, Fire Arrow, Mark, Split Arrow, Sling Stone, and rare Volley, Smoke Bomb, Big Quiver, Magic Quiver.' },
      { g: ['dice'], t: 'Pip Climb: Dual Swords start with Heavy Hilt, a curse: blocks are 1 less. Archer codes look like RAX-48213; older codes play as before.' },
      { g: ['dice'], t: 'Pip Climb: How to play shows the class you picked. Warrior icons are red, Archer icons green. Pip Climb stays in the light look.' }
    ] },
    { version: 'v1.22.0', date: '2026-12-05', items: [
      { g: ['xiangqi', 'stacktac', 'fivemoves'], t: 'Chinese Chess, Cup Cover and Five Moves: Face-to-face is on by default. Lay the phone flat between you; Player 2 at the top sees their side turned round to face them.' },
      { g: ['app'], t: 'Face-to-face, messages and the end of a game show twice, one facing each player. Buttons and menus stay with Player 1. Tap Face-to-face to turn it off; your choice is kept.' }
    ] },
    { version: 'v1.21.0', date: '2026-12-05', items: [
      { g: ['dice'], t: 'Pip Climb: pick your starting weapon. Sword is always open; win runs to open Dual Swords (hit twice), Long Sword (throw it with its +) and Fire Sword (burn the foe).' },
      { g: ['dice'], t: 'Pip Climb: some foes now make you Weak (hits deal 1 less), Clumsy (cards block 1 less) or Frozen (one card takes no die next turn). Your status shows next to your health.' },
      { g: ['dice'], t: 'Pip Climb: Restart turn and Restart battle in Pause, with the same dice. Restarts show on your result. Old codes like R-48213 play exactly as before.' }
    ] },
    { version: 'v1.20.1', date: '2026-12-05', items: [
      { g: ['dice'], t: 'Pip Climb: beating a foe with Thorn Shield no longer freezes the screen, and a win on the Bone King that way is now saved in Stats. Codes did not change.' }
    ] },
    { version: 'v1.20.0', date: '2026-12-04', items: [
      { g: ['sudoku'], t: 'Sudoku: a number never replaces one you already wrote. Erase it first, or press and hold the square. With Assist on, a right number is locked so a slip cannot undo it.' },
      { g: ['sudoku'], t: 'Sudoku: a square counts once for a combo, so erasing and writing the same number again adds nothing. Games won with Assist keep their own best times in Stats.' },
      { g: ['tile'], t: 'Tile Crawler is harder: a Sapper can throw a bomb every turn, and a bomb costs 2 hearts. Codes give the same floors and foes.' },
      { g: ['seabattle'], t: 'Sea Battle: each Sub strike shot goes at most 4 squares. Games saved before this keep the old rule.' }
    ] },
    { version: 'v1.19.2', date: '2026-12-04', items: [
      { g: ['dice'], t: 'Pip Climb: the boss lets you in after 2 fights won on floor 1 and 3 on floors 2 and 3. The map shows how many are left and shuts a way with too few fights.' },
      { g: ['dice'], t: 'Pip Climb: with no key, a locked chest is shut while another way is open. A camp with no gold for an upgrade now offers Train: +3 max health. Codes give the same maps, foes and rewards as before.' }
    ] },
    { version: 'v1.19.1', date: '2026-12-04', items: [
      { g: ['dice', 'kingdoms', 'stacktac', 'hive'], t: 'New names for four games: Dice Dungeon is now Pip Climb, Tiny Kingdoms is Map Rivals, Stack Tac Toe is Cup Cover and Word Hive is Middle Letter. Your saves, Stats and codes still work.' },
      { g: ['kingdoms'], t: 'Map Rivals: units are Spear, Bow, Horse and Shield, they cross water on a Raft, you pay in coins, and you gather berries, deer, fish and stone. Same rules.' },
      { g: ['tile', 'fivemoves'], t: 'Tile Crawler: foes are the Brute, the Archer, the Sapper and the Keeper; you sweep, charge, Jump, Toss your javelin and Shove. Five Moves: a leader, four pawns and a home square. Same rules and codes.' },
      { g: ['app'], t: 'A new Credits page (in the menu footer) shows the licences for the drawing tool and the word lists. It works offline.' }
    ] },
    { version: 'v1.19.0', date: '2026-12-04', items: [
      { g: ['dice'], t: 'Dice Dungeon: battles give gold, keys and +2 max health. A chest needs a key. A camp is sleep or upgrade (20 gold), not both. Elites (the skull) are tough but pay well.' },
      { g: ['dice'], t: 'Dice Dungeon: Re-roll the dice you pick, 2 times a fight. Floors 2 and 3 are harder. Hits, blocks and heals now show as numbers that float up.' },
      { g: ['dice'], t: 'Dice Dungeon: danger levels (win one to open the next), a Zen mode, and 12 artifacts that help without taking a gear slot. The rules changed, so old run codes give new runs.' }
    ] },
    { version: 'v1.18.0', date: '2026-12-04', items: [
      { g: ['tile'], t: 'New game: Tile Crawler, in the Adventure group. Step one tile a turn on a hex board, beat foes by moving, and find the stairs down 8 floors.' },
      { g: ['tile'], t: 'Red striped tiles show where you get hit next. Tap a tile to see what a step does, tap again to go.' },
      { g: ['dice'], t: 'A short guided floor teaches you how to play. Run codes like P-30517 and a Daily run work like Dice Dungeon\u2019s.' }
    ] },
    { version: 'v1.17.0', date: '2026-12-04', items: [
      { g: ['dice'], t: 'New game: Dice Dungeon, in a new Adventure group. Roll dice, put them on your gear, beat a foe in each room and climb 3 floors to the Bone King.' },
      { g: ['dice'], t: 'A short practice fight shows you how to play. Replay it any time from How to play.' },
      { g: ['dice'], t: 'Run codes like R-48213 and a Daily run give everyone the same rooms, foes and dice. Share your result and paste a friend\u2019s to compare.' }
    ] },
    { version: 'v1.16.1', date: '2026-12-04', items: [
      { g: ['seabattle'], t: 'Sea Battle: Random now hides sea mines just left of your ships, where a torpedo comes in, plus one decoy with 3 mines. AA turrets go over the rows with the most ships.' },
      { g: ['kingdoms'], t: 'Tiny Kingdoms: the mini-map moves out of the way of your capital and the unit or city you picked.' }
    ] },
    { version: 'v1.16.0', date: '2026-12-04', items: [
      { g: ['kingdoms'], t: 'New game for two players on one phone: Tiny Kingdoms. Grow cities, learn techs, explore a map hidden in fog and take the other capital.' },
      { g: ['kingdoms'], t: 'Drag, pinch or zoom the map, with a mini-map. The map hides between turns so nobody peeks.' }
    ] },
    { version: 'v1.15.0', date: '2026-12-04', items: [
      { g: ['seabattle'], t: 'Sea Battle: Defenses. Hide sea mines and AA turrets on your sea; they stop the first underwater or air attack that reaches them.' },
      { g: ['seabattle'], t: 'Sea Battle: five new attacks (Bomber, Torpedo bomber, Atomic bomb, Dive bomb, Sub strike) and a type mark on every weapon.' }
    ] },
    { version: 'v1.14.0', date: '2026-12-04', items: [
      { g: ['seabattle'], t: 'Sea Battle ships are hand-drawn sketches now: a carrier with planes, turrets, a submarine’s tower. Prefer plain squares? Pick Simple.' }
    ] },
    { version: 'v1.13.0', date: '2026-12-04', items: [
      { g: ['codewords'], t: 'Codewords has clues: tap a word to see its clue, or show them all. New Easy and Medium puzzles where every word has a clue, with some countries and capitals.' },
      { g: ['hive'], t: 'Word Hive is friendlier: only everyday words count, other real words are bonus words, ranks are lower, and there is a hints grid and Show first letter.' },
      { g: ['hive'], t: 'Easy hives with 12 to 25 words, the start for new players.' },
      { g: ['nonogram'], t: 'Nonogram: a Hard level that needs more thinking, 20 × 20 and 25 × 25 grids with a Zoom, and a switch to stop finished clues going grey.' },
      { g: ['app'], t: 'This What’s new page.' }
    ] },
    { version: 'v1.12.0', date: '2026-12-03', items: [
      { g: ['seabattle'], t: 'Sea Battle: a New game screen, two weapons per ship (one picked at random each game) and a new Pity rule.' },
      { g: ['app'], t: 'An Exit button at the top of every game.' },
      { g: ['app'], t: 'Each game in progress gets its own Continue row on the menu, and you can hide one.' }
    ] },
    { version: 'v1.11.0', date: '2026-12-03', items: [
      { g: ['stacktac', 'fivemoves', 'seabattle'], t: 'Three new games for two players on one phone: Stack Tac Toe, Five Moves and Sea Battle.' },
      { g: ['seabattle'], t: 'Sea Battle: Special weapons and Salvo.' },
      { g: ['codewords'], t: 'Codewords is easier: a new Easy level, more letters given, a smarter hint and a word helper.' }
    ] },
    { version: 'v1.10.0', date: '2026-12-03', items: [
      { g: ['hive', 'codewords', 'wordhunt'], t: 'Three new word games: Word Hive, Codewords and Word Hunt, each with a daily puzzle.' }
    ] },
    { version: 'v1.9.0', date: '2026-12-03', items: [
      { g: ['nonogram'], t: 'New game: Nonogram. Fill squares to match the clues and a picture appears.' }
    ] },
    { version: 'v1.8.0', date: '2026-12-03', items: [
      { g: ['app'], t: 'A tidier menu: Continue, Today’s puzzles, and games in groups.' },
      { g: ['app'], t: 'Day streaks on the game cards.' }
    ] },
    { version: 'v1.7.1', date: '2026-12-03', items: [
      { g: ['skyscrapers'], t: 'Skyscrapers is easier to read: tap a clue to see what it sees so far.' }
    ] },
    { version: 'v1.7.0', date: '2026-12-03', items: [
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], t: 'Three new number puzzles: CalcuDoku, Futoshiki and Skyscrapers.' },
      { g: ['app'], t: 'Choose Auto, Light or Dark for every page.' }
    ] },
    { version: 'v1.6.0', date: '2026-12-03', items: [
      { g: ['hidden'], t: 'New game: Hidden Sums, a long division or multiplication with hidden digits.' }
    ] },
    { version: 'v1.5.0', date: '2026-12-03', items: [
      { g: ['letters'], t: 'New game: Letter Sums. Crack the digits of a sum written in letters.' }
    ] },
    { version: 'v1.4.0', date: '2026-12-03', items: [
      { g: ['app'], t: 'Small celebrations in every game, with a switch to turn them off.' },
      { g: ['sudoku'], t: 'Sudoku Assist shades finished rows, columns and boxes.' }
    ] },
    { version: 'v1.3.0', date: '2026-12-02', items: [
      { g: ['xiangqi'], t: 'New game: Chinese Chess for two players on one phone.' }
    ] },
    { version: 'v1.2.1', date: '2026-12-02', items: [
      { g: ['word'], t: 'Word: play a word by its number.' },
      { g: ['word'], t: 'Word: clearer tile colours in light and dark.' }
    ] },
    { version: 'v1.2.0', date: '2026-12-02', items: [
      { g: ['app'], t: 'A Stats page for every game.' },
      { g: ['word', 'snake'], t: 'New games: Word and Snake.' }
    ] },
    { version: 'v1.1.0', date: '2026-12-02', items: [
      { g: ['sudoku'], t: 'Sudoku: pause and resume.' },
      { g: ['sudoku'], t: 'The newsprint look, a real dark mode and new icons.' }
    ] },
    { version: 'v1.0.0', date: '2026-12-01', items: [
      { g: ['app'], t: 'First release: one app for all games that works without internet.' },
      { g: ['sudoku', '2048'], t: 'Sudoku with 6 levels, puzzle codes and a daily puzzle, and 2048.' }
    ] }
  ];
  var ChangelogOld = { list: C };
  if (typeof module !== 'undefined' && module.exports) module.exports = ChangelogOld;
  else root.ChangelogOld = ChangelogOld;
})(typeof window !== 'undefined' ? window : globalThis);
