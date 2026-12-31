// Pip Knights24 words (K3): every name the player sees, by id. Ids are frozen in ids.js; names may change here.
// Cast renames (rpg3-knights/cast/CAST.md): new ids gloamwell / banwick / hask / harl (story/ids-more.js). The old ids
// (corvane, varn, kroll) keep a name here too, so other lines' data shows the right name until the integrator renames.
// D.text: { title, heroes: { id: { name, role, catch, gag } }, people, places, boards, chapters, rooms, stages, unites, duels, ui }
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var H = function (name, role, c, gag) { return { name: name, role: role, catch: c, gag: gag }; };
  RPG.k24Add('text', {
    title: { name: 'Pip Knights24', tag: 'Preview', sub: 'Nine chapters: from a seed in the mud to the Round Oak in bloom',
      blurb: 'A ferry boy finds the last seed of the Round Oak. 24 people could sit at it, each by choice. Find them, raise the sunk castle, and face a marshal who thinks only chains hold people together.' },
    heroes: {
      aled: H('Aled', 'ferry boy', 'Everyone aboard? Then we go.', 'Seasick on every boat but his own.'),
      hedda: H('Hedda', 'rune carver', 'Hold still. It only stings a bit.', 'Talks to her rune stones like pets.'),
      ewan: H('Ewan', 'old squire\'s grandson', 'It counts seats, not swords.', 'Every tale starts "My grandad said..."'),
      tansy: H('Tansy', 'camp cook', 'Eat first. Then panic.', 'Hands out snacks mid-battle.'),
      rook: H('Rook', 'fen thief', 'Borrowed. Not stolen. Big difference.', 'Pockets spoons, then gives them back.'),
      ottilie: H('Ottilie', 'smith', 'If it bends, I mend.', 'Says hello with a light hammer tap.'),
      wat: H('Wat', 'carpenter', 'Measure twice. Hug once.', 'Measures new friends for a door.'),
      wyn: H('Wyn', 'fen hunter', '...Hm. Wind\'s left.', 'Answers with bird calls.'),
      clem: H('Clem', 'bell ringer', 'WHAT? Oh. YES!', 'Mishears everything, loudly.'),
      marta: H('Marta', 'town scribe', 'For the record...', 'Corrects the spelling of threats.'),
      dunstan: H('Dunstan', 'axe knight', 'Honour first. Lunch second.', 'Polishes his armour mid-battle.'),
      bee: H('Bee', 'beekeeper', 'Shh. They\'re listening.', 'Names her bees after the knights.'),
      kit: H('Kit', 'runner', 'Already done!', 'Delivers messages before they are written.'),
      mags: H('Mags', 'boat captain', 'Feet wet, heads up!', 'Her sea stories grow every meal.'),
      iolo: H('Iolo', 'street bard', 'That\'s going in a song.', 'Owes money to half the castle.'),
      rosamund: H('Rosamund', 'lady of Tallowmarket', 'Put it on my account.', 'Prices everything, even hugs.'),
      ned: H('Ned', 'stable master', 'Easy now. Easy.', 'His horse Turnip answers for him.'),
      sorrel: H('Sorrel', 'herbalist', 'Probably not poison.', 'Every brew is "probably not poison".'),
      nell: H('Nell', 'miner girl', 'Door\'s where I say it is.', 'Makes her own doors through walls.'),
      anselm: H('Anselm', 'fen monk', 'Breathe. Then again.', 'Falls asleep mid-blessing.'),
      horne: H('Horne', 'ex-Clasp captain', 'Yes, sir! I mean... no. By choice!', 'Salutes everyone. Even doors.'),
      wilda: H('Wilda', 'map maker', 'That\'s not on the map. Yet.', 'Gets lost in her own castle.'),
      tam: H('Tam', 'big shepherd', 'Nobody gets left in the field.', 'Counts heads out loud.'),
      saffi: H('Saffi', 'ink witch of the Gull Rocks', 'The ink says... soup.', 'Her ink fortunes always say lunch.'),
      linnet: H('Linnet', 'duelist', 'Again. Properly, this time.', 'Keeps a notebook of every score.'),
      gloamwell: H('Sir Gloamwell', 'night knight', 'Good evening. For me it is always evening.', 'Asks chairs if he may sit.')
    },
    heroAlias: { corvane: 'gloamwell' },
    // fixed-rune names (cast): keyed by the rune ids in ids.js (K5 owns the rune numbers)
    runes: { heartwood: 'Heartwood', kilnmark: 'Kinstone', inkmoon: 'Tide Ink', pathmark: 'Chart Eye', oathsteel: 'Clasp Glove',
      oathsteel_free: 'Free Hand', ironclasp: 'Clasp Heart', voidknot: 'Void Knot', nightblood: 'Moon Thorn', inksight: 'Ink Sight' },
    people: {
      odrec: 'Marshal Odrec', corve: 'Corve', brask: 'Sgt Brask', varn: 'Capt. Banwick', banwick: 'Capt. Banwick', sedge: 'Capt. Sedge',
      kroll: 'Warden Hask', hask: 'Warden Hask', harl: 'Foreman Harl', oldsquire: 'Old Squire Ewan', granghost: 'Grandad\'s ghost',
      swordmaster: 'the old sword master', pedlar: 'the pedlar', deserters: 'a deserter family', ferryfolk: 'Low Ferry folk',
      nightwatch: 'the night watch', sailor: 'a sailor', miller: 'the miller', innkeep: 'the innkeeper',
      sickminer: 'a sick miner', clasper: 'a Clasp soldier', guildwife: 'the guild wife', feastcook: 'the feast cook'
    },
    places: {
      lowferry: 'Low Ferry', fenedge: 'the Fen Edge', mistfen: 'the Mist Fen', ringmoot: 'Ringmoot', ringmoot_ruin: 'Ringmoot Ruin',
      coppersteps: 'Copper Steps', fencauseway: 'the Fen Causeway', foghollow: 'Fog Hollow', reedwick: 'the Stilt Houses',
      millwhistle: 'Millwhistle', milldowns: 'Millwhistle Downs', tallowmarket: 'Tallowmarket', harbourroad: 'Harbour Road',
      gullrocks: 'the Gull Rocks', sealskerry: 'Seal Skerry', mineroad: 'the Mine Road', bindmines: 'the Bind Mines',
      smelteryard: 'the Smelter Yard', northroad: 'the North Road', cragpass: 'the Crag Pass', gallowcrag: 'Gallowcrag',
      voidland: 'the Void', brindmarch: 'Brindmarch'
    },
    chapters: {
      ch1: 'Seed in the Mud', ch2: 'The Drowned Gate', ch3: 'First Fires', ch4: 'Millwhistle', ch5: 'Tallowmarket',
      ch6: 'The Bind Mines', ch7: 'Siege of Ringmoot', ch8: 'The Empty Seat', ch9: 'The Round Oak', void: 'The Void'
    },
    rooms: {
      runehall: 'Rune Hall', warroom: 'War Room', kitchen: 'Kitchen', backstall: 'Back Stall', smithy: 'Smithy',
      workshop: 'Workshop', lodge: 'Hunting Lodge', belltower: 'Bell Tower', library: 'Library', yard: 'Training Yard',
      farm: 'Farm', postroom: 'Post Room', docks: 'Docks', musichall: 'Music Hall', treasury: 'Treasury', stables: 'Stables',
      apothecary: 'Apothecary', mineshaft: 'Mine Shaft', chapel: 'Chapel', barracks: 'Barracks', maproom: 'Map Room',
      watchwall: 'Watch Wall', starloft: 'Star Loft', roundoak: 'the Round Oak', inn: 'Inn', market: 'Market', storeroom: 'Store Room'
    },
    stages: ['Ruin', 'Camp', 'Keep', 'Hold', 'Restored', 'Full Table'],
    unites: {
      ferry: 'Ferry Crossing', kindled: 'Kindled Shafts', oath: 'Low Ferry Oath', snatch: 'Low Water Snatch', orebreak: 'Ore Breaker',
      shieldwall: 'Shield Wall', downscharge: 'Downs Charge', briar: 'Witch Briar', hearth: 'Hearth and Hymn',
      ballad: 'Hunter\'s Ballad', duskvigil: 'Dusk Vigil', twobanners: 'Two Banners'
    },
    pairTypes: { rival: 'Beef', jokers: 'Always joking', family: 'Family', romance: 'Slow romance', sworn: 'Sworn kin',
      jealous: 'Friendly jealousy', mentor: 'Mentor and student', debt: 'Old debt', odd: 'Unlikely friends' },
    ui: {
      seatBoard: 'Seat Board', seatsLit: '{n} of 24', seatDark: 'An empty seat', notYet: 'Not yet.',
      bellNone: 'The bell is quiet. No seat waits that you can reach now.',
      bellSome: '{n} seats wait. {where}.', newStop: 'New', nightOnly: 'Only seen after dark.',
      bondReady: 'Something is happening in the {room}.', lastCall: 'Last Call', backToLastCall: 'Back to Last Call'
    }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
