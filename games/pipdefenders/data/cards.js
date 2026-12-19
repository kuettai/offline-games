// Pip Defenders card data: heroes, player cards, villains, encounter cards. Our own names and words.
// Plain data only; the rules live in ../pipdefenders.js. Loaded before it in the page, required by it in Node.
(function (root) {
  'use strict';

  // ---- player cards ---------------------------------------------------------------------------
  // ty: ally | event | upgrade | support | resource. asp: own (hero's), guard, brave, lead, fair, plain.
  // res: the icons it pays when discarded (b Button, p Pin, d Bead, s Star = any).
  // need: one icon of this type must be in the payment (a Star counts). side: 'hero' | 'ae' if only one side may play it.
  // Allies: sw / td = [value, harm it takes after], hp. Events: fx + numbers. Upgrades/supports: mod (passive) or use (exhaust).
  var P = {
    // Tin Knight's own
    lance:   { nm: 'Lance Charge', ty: 'event', asp: 'own', cost: 2, res: 'p', need: 'p', side: 'hero', art: 'lance', fx: 'dmg', n: 4, toughPlus: 2, txt: 'Hero side. Deal 4 to a foe, 6 if you have Tough.' },
    dented:  { nm: 'Dented Shield', ty: 'upgrade', asp: 'own', cost: 1, res: 'd', art: 'dented', mod: { dent: 1 }, txt: 'Once a round, take 1 less harm.' },
    soldier: { nm: 'Toy Soldier', ty: 'ally', asp: 'own', cost: 2, res: 'b', art: 'toysoldier', sw: [1, 1], td: [1, 1], hp: 2, txt: 'A small helper with a tin sword.' },
    windagain: { nm: 'Wind Again', ty: 'event', asp: 'own', cost: 1, res: 's', art: 'key', fx: 'readyId', txt: 'Ready your hero.' },
    tincan:  { nm: 'Tin Can', ty: 'resource', asp: 'own', cost: 0, res: 'ss', art: 'tincan', txt: 'Pays 2 Stars.' },
    // Fold Ninja's own
    starfold: { nm: 'Star Fold', ty: 'event', asp: 'own', cost: 1, res: 'p', need: 'p', side: 'hero', art: 'starfold', fx: 'starfold', n: 2, txt: 'Hero side. Deal 2 to a foe and 1 to each other foe.' },
    crease:  { nm: 'Crease Step', ty: 'event', asp: 'own', cost: 0, res: 'd', side: 'hero', art: 'crease', fx: 'readyId', txt: 'Hero side. Ready Fold Ninja.' },
    plane:   { nm: 'Paper Plane', ty: 'support', asp: 'own', cost: 1, res: 'b', art: 'plane', use: { fx: 'tidy', n: 1 }, txt: 'Use: take 1 mess off a scheme.' },
    sharpfold: { nm: 'Sharp Fold', ty: 'upgrade', asp: 'own', cost: 2, res: 'p', art: 'edge', mod: { swing: 1 }, txt: 'Your hero Swings +1.' },
    gluestick: { nm: 'Glue Stick', ty: 'resource', asp: 'own', cost: 0, res: 'ss', art: 'glue', txt: 'Pays 2 Stars.' },
    // Kitchen Witch's own
    teaspoon: { nm: 'Teaspoon Sprite', ty: 'ally', asp: 'own', cost: 2, res: 'b', art: 'teaspoon', sw: [1, 1], td: [2, 1], hp: 2, txt: 'Tidies fast.' },
    pinch:   { nm: 'Pinch of Salt', ty: 'event', asp: 'own', cost: 1, res: 'd', art: 'salt', fx: 'tidy', n: 3, txt: 'Take 3 mess off a scheme.' },
    cauldron: { nm: 'Cauldron', ty: 'support', asp: 'own', cost: 2, res: 's', art: 'cauldron', use: { fx: 'brew' }, txt: 'Use: heal an ally 1 and draw 1.' },
    brew:    { nm: 'Warm Brew', ty: 'event', asp: 'own', cost: 1, res: 'd', art: 'heal', fx: 'healAll', n: 2, txt: 'Heal 2 on your hero and each ally.' },
    saltcellar: { nm: 'Salt Cellar', ty: 'resource', asp: 'own', cost: 0, res: 'ss', art: 'cellar', txt: 'Pays 2 Stars.' },
    // Guard (green)
    standfirm: { nm: 'Stand Firm', ty: 'event', asp: 'guard', cost: 1, res: 'b', art: 'shield', fx: 'blockUp', n: 2, txt: 'This round, your hero Blocks +2.' },
    patchup: { nm: 'Patch Up', ty: 'event', asp: 'guard', cost: 1, res: 'p', art: 'heal', fx: 'heal', n: 3, txt: 'Heal your hero 3.' },
    bedpost: { nm: 'Bed Post', ty: 'support', asp: 'guard', cost: 1, res: 'b', art: 'bedpost', use: { fx: 'heal', n: 1 }, txt: 'Use: heal your hero 1.' },
    thimble: { nm: 'Thimble Helm', ty: 'upgrade', asp: 'guard', cost: 2, res: 'd', art: 'helm', mod: { block: 1 }, txt: 'Your hero Blocks +1.' },
    duck:    { nm: 'Rubber Duck', ty: 'ally', asp: 'guard', cost: 3, res: 'd', art: 'duck', sw: [1, 1], td: [1, 1], hp: 4, soak: 1, txt: 'Takes 1 less when it Blocks.' },
    // Brave (red)
    flick:   { nm: 'Flick', ty: 'event', asp: 'brave', cost: 1, res: 'p', art: 'bolt', fx: 'dmg', n: 3, txt: 'Deal 3 to a foe.' },
    crumple: { nm: 'Crumple', ty: 'event', asp: 'brave', cost: 3, res: 'p', art: 'crumple', fx: 'dmg', n: 6, txt: 'Deal 6 to a foe.' },
    band:    { nm: 'Rubber Band', ty: 'support', asp: 'brave', cost: 2, res: 'b', art: 'band', use: { fx: 'dmg', n: 1 }, txt: 'Use: deal 1 to a foe.' },
    frog:    { nm: 'Paper Frog', ty: 'ally', asp: 'brave', cost: 2, res: 'd', art: 'frog', sw: [2, 1], td: [1, 1], hp: 2, txt: 'Jumps in hard.' },
    // Lead (blue)
    eggtimer: { nm: 'Egg Timer', ty: 'ally', asp: 'lead', cost: 3, res: 'b', art: 'egg', sw: [1, 1], td: [2, 1], hp: 3, txt: 'Keeps time, keeps tidy.' },
    pepper:  { nm: 'Pepper Pot', ty: 'ally', asp: 'lead', cost: 2, res: 'p', art: 'pepper', sw: [2, 1], td: [1, 1], hp: 2, txt: 'A sharp sneeze.' },
    sugar:   { nm: 'Sugar Cube', ty: 'ally', asp: 'lead', cost: 1, res: 'd', art: 'sugar', sw: [1, 1], td: [1, 1], hp: 1, txt: 'Small and sweet.' },
    callhelp: { nm: 'Call for Help', ty: 'event', asp: 'lead', cost: 1, res: 'b', art: 'bell', fx: 'readyAlly', txt: 'Ready an ally.' },
    bell:    { nm: 'Kitchen Bell', ty: 'support', asp: 'lead', cost: 2, res: 'p', art: 'bell', mod: { allySwing: 1 }, txt: 'Your allies Swing +1.' },
    // Fair (gold)
    tidyup:  { nm: 'Tidy Up', ty: 'event', asp: 'fair', cost: 1, res: 'd', art: 'broom', fx: 'tidy', n: 3, txt: 'Take 3 mess off a scheme.' },
    sweep:   { nm: 'Clean Sweep', ty: 'event', asp: 'fair', cost: 2, res: 'd', art: 'broom', fx: 'sweep', n: 2, txt: 'Take 2 mess off each scheme.' },
    note:    { nm: 'Sticky Note', ty: 'support', asp: 'fair', cost: 1, res: 'b', art: 'note', use: { fx: 'tidy', n: 1 }, txt: 'Use: take 1 mess off a scheme.' },
    // Plain resources
    buttonjar: { nm: 'Button Jar', ty: 'resource', asp: 'plain', cost: 0, res: 'bb', art: 'jar', txt: 'Pays 2 Buttons.' },
    pincush: { nm: 'Pin Cushion', ty: 'resource', asp: 'plain', cost: 0, res: 'pp', art: 'cushion', txt: 'Pays 2 Pins.' },
    beadbag: { nm: 'Bead Bag', ty: 'resource', asp: 'plain', cost: 0, res: 'dd', art: 'beads', txt: 'Pays 2 Beads.' }
  };

  function many(list) { var o = []; list.forEach(function (x) { for (var i = 0; i < x[1]; i++) o.push(x[0]); }); return o; }

  // ---- heroes ---------------------------------------------------------------------------------
  var H = {
    tin: { nm: 'Tin Knight', asp: 'guard', hp: 10,
      hero: { nm: 'Tin Knight', tidy: 2, swing: 2, block: 3, hand: 5, art: 'tin', power: 'shield', ptxt: 'Shield Up: after you Block, gain 1 Tough. Once a round, deal 1 back to the attacker too.' },
      ae: { nm: 'Wind-Up', rest: 4, hand: 6, art: 'windup', power: 'key', ptxt: 'Key Turn: once a round, if you have no Tough, draw 1.' },
      deck: many([['lance', 3], ['dented', 1], ['soldier', 2], ['windagain', 2], ['tincan', 2],
        ['standfirm', 2], ['patchup', 1], ['sweep', 1], ['bedpost', 1], ['duck', 2],
        ['tidyup', 4], ['note', 1], ['buttonjar', 2], ['pincush', 1], ['beadbag', 2]]),
      rival: { minion: 'rustrat', side: 'leaky', treach: ['drip', 'drip'] }, chore: 'oilcan' },
    ninja: { nm: 'Fold Ninja', asp: 'brave', hp: 8,
      hero: { nm: 'Fold Ninja', tidy: 1, swing: 2, block: 2, hand: 4, art: 'ninja', power: 'cut', ptxt: 'Paper Cut: after you Swing, deal 1 to a minion.' },
      ae: { nm: 'Scrap Note', rest: 3, hand: 6, art: 'scrap', power: 'doodle', ptxt: 'Doodle: once a round, look at the top encounter card. You may put it at the bottom.' },
      deck: many([['starfold', 2], ['crease', 1], ['plane', 2], ['sharpfold', 1], ['gluestick', 2],
        ['flick', 1], ['band', 1], ['frog', 2], ['note', 1],
        ['tidyup', 3], ['sweep', 1], ['note', 1], ['buttonjar', 2], ['pincush', 2], ['beadbag', 2]]),
      rival: { minion: 'sponge', side: 'juice', treach: ['soggy', 'soggy'] }, chore: 'ironed' },
    witch: { nm: 'Kitchen Witch', asp: 'lead', hp: 9,
      hero: { nm: 'Kitchen Witch', tidy: 2, swing: 1, block: 2, hand: 5, art: 'witch', power: 'stir', ptxt: 'Stir: once a round, when an ally Tidies, take 1 more mess off.' },
      ae: { nm: 'Old Ladle', rest: 4, hand: 6, art: 'ladle', power: 'pantry', ptxt: 'Pantry: once a round, an ally costs 1 less.' },
      deck: many([['teaspoon', 2], ['pinch', 2], ['cauldron', 1], ['brew', 1], ['saltcellar', 2],
        ['eggtimer', 2], ['pepper', 1], ['sugar', 1], ['callhelp', 1], ['bell', 1], ['sweep', 1], ['flick', 1],
        ['tidyup', 2], ['note', 1], ['buttonjar', 2], ['pincush', 2], ['beadbag', 2]]),
      rival: { minion: 'goblin', side: 'burnt', treach: ['smoke', 'smoke'] }, chore: 'washing' }
  };

  // ---- encounter cards ------------------------------------------------------------------------
  // ty: minion | treachery | side | attach | chore. boost: icons it adds when flipped as a boost.
  // Minions: hp, atk, sch. Sides: mess (+ pass: what it does while in play). surge: reveal one more.
  var E = {
    // Dust King set
    bunny:   { nm: 'Dust Bunny', ty: 'minion', hp: 3, atk: 1, sch: 1, boost: 1, art: 'dustbunny', txt: 'A small, quick fluff.' },
    moth:    { nm: 'Lint Moth', ty: 'minion', hp: 2, atk: 1, sch: 2, boost: 1, surge: 1, art: 'moth', txt: 'Surge.' },
    sneeze:  { nm: 'Sneeze', ty: 'treachery', boost: 2, fx: 'sneeze', n: 2, art: 'sneeze', txt: 'Hero side: take 2. Alter-ego: +2 mess on the main scheme.' },
    gust:    { nm: 'Gust', ty: 'treachery', boost: 1, fx: 'mainMess', n: 2, art: 'gust', txt: '+2 mess on the main scheme.' },
    fluff:   { nm: 'Fluff Pile', ty: 'side', mess: 3, boost: 0, pass: { accel: 1 }, art: 'fluff', txt: 'While here: +1 mess on the main scheme each round.' },
    fort:    { nm: 'Bed Fort', ty: 'side', mess: 4, boost: 1, pass: { vatk: 1 }, art: 'fort', txt: 'While here: the villain Swings +1.' },
    crown:   { nm: 'Cobweb Crown', ty: 'attach', boost: 1, pass: { vatk: 1 }, cut: 3, art: 'crown', txt: 'The villain Swings +1. Pay 3 to take it off.' },
    grudge:  { nm: 'Old Grudge', ty: 'treachery', boost: 2, fx: 'rival', art: 'grudge', txt: 'Your rival comes in. If it is already here: surge.' },
    // Lady Mildew set
    fly:     { nm: 'Fruit Fly', ty: 'minion', hp: 1, atk: 1, sch: 1, boost: 1, surge: 1, art: 'fly', txt: 'Surge.' },
    mold:    { nm: 'Mold Spot', ty: 'minion', hp: 3, atk: 2, sch: 1, boost: 1, art: 'mold', txt: 'Fuzzy and slow.' },
    smell:   { nm: 'Bad Smell', ty: 'treachery', boost: 1, fx: 'discardRandom', n: 1, art: 'smell', txt: 'Discard 1 card from your hand at random. Hero side: take 1 too.' },
    sour:    { nm: 'Sour Milk', ty: 'side', mess: 4, boost: 1, pass: { restLess: 2 }, art: 'milk', txt: 'While here: Rest heals 2 less.' },
    leftovers: { nm: 'Leftovers', ty: 'side', mess: 3, boost: 0, pass: { accel: 1 }, art: 'leftovers', txt: 'While here: +1 mess on the main scheme each round.' },
    fuzz:    { nm: 'Green Fuzz', ty: 'attach', boost: 1, fx: 'fuzz', pass: {}, cut: 3, art: 'fuzz', txt: 'The villain heals 3 and gets Tough. Pay 3 to take it off.' },
    // House set (both villains)
    sock:    { nm: 'Lost Sock', ty: 'minion', hp: 2, atk: 1, sch: 1, boost: 1, art: 'sock', txt: 'It came back.' },
    draught: { nm: 'Draught', ty: 'treachery', boost: 1, fx: 'allyHit', n: 1, art: 'draught', txt: 'Each ally takes 1. No allies: take 1.' },
    creak:   { nm: 'Creaky Floor', ty: 'treachery', boost: 2, fx: 'creak', art: 'creak', txt: '+1 mess on the main scheme. Hero side: take 1 too.' },
    noise:   { nm: 'Night Noise', ty: 'side', mess: 2, boost: 1, surge: 1, pass: {}, art: 'noise', txt: 'Surge.' },
    crumbs:  { nm: 'Crumb Trail', ty: 'side', mess: 2, boost: 0, pass: {}, prize: 2, art: 'crumbs', txt: 'Clear it: heal 2.' },
    // Expert set (hard cards)
    rug:     { nm: 'Rug Monster', ty: 'minion', hp: 5, atk: 2, sch: 1, boost: 2, art: 'rug', txt: 'Big and heavy.' },
    thunder: { nm: 'Thunder', ty: 'treachery', boost: 2, fx: 'sneeze', n: 3, art: 'thunder', txt: 'Hero side: take 3. Alter-ego: +3 mess on the main scheme.' },
    lamp:    { nm: 'Broken Lamp', ty: 'side', mess: 5, boost: 1, pass: { accel: 1 }, art: 'lamp', txt: 'While here: +1 mess on the main scheme each round.' },
    web:     { nm: 'Spider Web', ty: 'attach', boost: 1, pass: { vatk: 1, vsch: 1 }, cut: 3, art: 'web', txt: 'The villain Swings +1 and schemes +1. Pay 3 to take it off.' },
    dark:    { nm: 'Dark Corner', ty: 'treachery', boost: 2, fx: 'mainMess', n: 2, art: 'dark', txt: '+2 mess on the main scheme.' },
    // Rival sets
    rustrat: { nm: 'Rust Rat', ty: 'minion', hp: 6, atk: 3, sch: 1, boost: 1, rival: 1, art: 'rat', txt: 'Tin Knight\u2019s rival.' },
    leaky:   { nm: 'Leaky Roof', ty: 'side', mess: 3, boost: 1, pass: { noTough: 1 }, rival: 1, art: 'leaky', txt: 'While here: you can\u2019t gain Tough.' },
    drip:    { nm: 'Drip', ty: 'treachery', boost: 2, fx: 'hitId', n: 2, art: 'drip', txt: 'Take 2.' },
    sponge:  { nm: 'Wet Sponge', ty: 'minion', hp: 4, atk: 1, sch: 1, boost: 1, rival: 1, pass: { eventTax: 1 }, art: 'sponge', txt: 'While here: your events cost 1 more.' },
    juice:   { nm: 'Spilled Juice', ty: 'side', mess: 3, boost: 1, pass: { tidyLess: 1 }, rival: 1, art: 'juice', txt: 'While here: your hero Tidies 1 less.' },
    soggy:   { nm: 'Soggy', ty: 'treachery', boost: 1, fx: 'soggy', n: 2, art: 'soggy', txt: 'Your hero is used. If it already is: take 2.' },
    goblin:  { nm: 'Grease Goblin', ty: 'minion', hp: 6, atk: 1, sch: 2, boost: 1, rival: 1, art: 'goblin', txt: 'Slick and sneaky.' },
    burnt:   { nm: 'Burnt Pan', ty: 'side', mess: 3, boost: 1, pass: { allyTax: 1 }, rival: 1, art: 'pan', txt: 'While here: allies cost 1 more.' },
    smoke:   { nm: 'Smoke', ty: 'treachery', boost: 1, fx: 'allyHit', n: 1, art: 'smoke', txt: 'Each ally takes 1. No allies: take 1.' },
    // Chores (one per hero, shuffled into the encounter deck)
    oilcan:  { nm: 'Oil Can', ty: 'chore', boost: 0, fx: 'noRest', art: 'oilcan', txt: 'Pay 2, or you can\u2019t Rest next turn.' },
    ironed:  { nm: 'Ironed Flat', ty: 'chore', boost: 0, fx: 'stun', art: 'iron', txt: 'Pay 2, or your hero starts next turn used.' },
    washing: { nm: 'Washing Up', ty: 'chore', boost: 0, fx: 'loseAlly', art: 'dishes', txt: 'Pay 2, or discard an ally (no ally: take 2).' }
  };

  var HOUSE = many([['sock', 2], ['draught', 2], ['creak', 2], ['noise', 1], ['crumbs', 1]]);
  var EXPERT = ['rug', 'thunder', 'lamp', 'web', 'dark'];

  // ---- villains -------------------------------------------------------------------------------
  // Standard plays stages 0 and 1 (I, II); Expert plays 1 and 2 (II, III) and adds EXPERT.
  // on: when the stage comes in. pass: while it is in play.
  var V = {
    dust: { nm: 'Dust King', where: 'Under the bed',
      main: { nm: 'Dust Storm', start: 1, max: 12, accel: 1, art: 'storm' },
      stages: [
        { nm: 'Dust King I', hp: 19, atk: 2, sch: 2, art: 'dustking' },
        { nm: 'Dust King II', hp: 17, atk: 2, sch: 2, on: 'stomp', txt: 'Stomp: when this stage comes in, deal 2 to each ally.', art: 'dustking2' },
        { nm: 'Dust King III', hp: 23, atk: 3, sch: 2, on: 'stomp', pass: { minionHp: 1 }, txt: 'Stomp: when this stage comes in, deal 2 to each ally. New minions have +1 HP.', art: 'dustking3' }
      ],
      set: many([['bunny', 3], ['moth', 1], ['sneeze', 2], ['gust', 1], ['fluff', 1], ['fort', 1], ['crown', 1], ['grudge', 1]]) },
    mildew: { nm: 'Lady Mildew', where: 'The back of the fridge',
      main: { nm: 'Spoiled Fridge', start: 2, max: 13, accel: 1, art: 'fridge' },
      stages: [
        { nm: 'Lady Mildew I', hp: 17, atk: 3, sch: 2, art: 'mildew' },
        { nm: 'Lady Mildew II', hp: 18, atk: 2, sch: 2, pass: { spread: 1 }, txt: 'Spread: each round, +1 mess on each side scheme.', art: 'mildew2' },
        { nm: 'Lady Mildew III', hp: 23, atk: 2, sch: 3, on: 'tough', txt: 'Comes in Tough.', art: 'mildew3' }
      ],
      set: many([['fly', 2], ['mold', 2], ['smell', 2], ['sour', 1], ['leftovers', 1], ['fuzz', 1], ['grudge', 1], ['gust', 1]]) }
  };

  var ASPECTS = { own: 'Hero\u2019s own', guard: 'Guard', brave: 'Brave', lead: 'Lead', fair: 'Fair', plain: 'Plain' };
  var Cards = { P: P, H: H, E: E, V: V, HOUSE: HOUSE, EXPERT: EXPERT, ASPECTS: ASPECTS };
  if (typeof module === 'object' && module.exports) module.exports = Cards;
  else root.PipDefendersCards = Cards;
})(this);
