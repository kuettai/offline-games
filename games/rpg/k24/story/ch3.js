// Pip Knights24 ch3 story (K3): First Fires. Copper Steps (A), the Fen Causeway (B), Fog Hollow (side). Lv 9-14.
// Seats: Ottilie (job: 5 Blue Ore), Wyn (job boss: the Fog Stag; lives in the Stilt Houses (id reedwick), moves to Copper Steps when they fall),
// Clem (item: the bell tongue in the Ringmoot cellar), Wat (back-visit at Low Ferry after the Causeway).
// Duel: Capt. Banwick (du_banwick). Army battle: ab_causeway (army.beats below). Bosses: Fog Stag (side), Brass Ram (end).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch3: { title: 'First Fires', lv: [9, 14], start: 'ch3_open', boards: ['b_coppersteps', 'b_fencauseway', 'b_foghollow'], end: 'c3_done',
    scenes: ['ch3_open', 'ch3_steps', 'ch3_ottilie_join', 'ch3_cellar', 'ch3_clem_join', 'ch3_reedwick', 'ch3_stag', 'ch3_wyn_join',
      'ch3_march', 'ch3_banwick', 'ch3_banwick_won', 'ch3_causeway', 'ch3_causeway_won', 'ch3_ram', 'ch3_crests', 'ch3_wat', 'ch3_end'],
    seats: ['ottilie', 'wyn', 'clem', 'wat'], bosses: ['fogstag', 'brassram'], duels: ['du_banwick'], army: ['ab_causeway'], dungeon: 'd_stepsmine',
    beats: ['The camp needs iron, a bridge and food.', 'The old bell sings again.', 'The Clasp march on the causeway.', 'The first crests light.'] } });
  RPG.k24Add('jobs', {
    j_blueore: { name: 'Blue stone for a forge', client: 'ottilie', text: 'Five Blue Ore. Only the ore beetles of the upper zone have it.',
      need: { items: { blueore: 5 } }, reward: { gold: 120 }, take: { blueore: 5 }, scene: 'ch3_ottilie_join' },
    j_fogstag: { name: 'The Fog Stag', client: 'wyn', text: 'Something big walks in Fog Hollow. Wyn has tracked it for a year.',
      need: { flag: 'c3_fogstag' }, reward: { gold: 150, items: ['gullfeather'] }, scene: 'ch3_wyn_join' }
  });

  RPG.k24Add('scenes', {
    ch3_open: S('Chapter 3: First Fires', 'roundoak', [
      ['say', 'Ringmoot. Mud, tents, and a lot of hopeful faces.'],
      ['tansy', 'We need iron for pots. Wood for a bridge. Food for everyone.'],
      ['ewan', 'And the Clasp will come. Grandad said they always come.'],
      ['hedda', 'Copper Steps is up the hill. It has a smithy. A cold one.'],
      ['aled', 'Then we light it. Everyone aboard!', 'smile']], { then: { board: 'b_coppersteps' } }),
    ch3_steps: S('A cold forge', 'coppersteps', [
      ['say', 'Copper Steps. A town of stairs. A forge with no fire.'],
      ['ottilie', '*tap* Hello! Sorry. Habit.', 'smile'],
      ['say', 'A big woman with a bigger hammer. She tapped Aled\'s shoulder.'],
      ['ottilie', 'Ottilie. Smith. If it bends, I mend. If I have Blue Ore.'],
      ['ottilie', 'The Clasp took it all. Only the ore beetles have any now.'],
      ['ottilie', 'Upper zone. Five pieces. Bring them, and I\'ll mend your whole castle.']], { then: { board: 'b_coppersteps' } }),
    ch3_ottilie_join: S('The forge wakes', 'coppersteps', [
      ['say', 'Blue Ore in the fire. The forge roars.'],
      ['ottilie', 'Listen to her sing! Five years cold!', 'smile'],
      ['ottilie', 'Your castle, the one in the fen. Is there a smithy?'],
      ['ewan', 'There was. A hundred years ago.'],
      ['ottilie', 'Then there is again. I\'m coming. With the anvil.'],
      ['say', 'Ottilie joins! Seat 5. The Smithy opens: weapons grow there now.']], { seats: ['ottilie'], flags: ['job_j_blueore'] }),
    ch3_cellar: S('The cellar chest', 'ringmoot', [
      ['say', 'The Ringmoot cellar, drained at last. An old chest, sealed in wax.'],
      ['ewan', 'Grandad\'s chest! He said it held the castle\'s voice.'],
      ['say', 'Inside: a bell tongue, big as a leg. Wrapped in a squire\'s coat.']], { items: ['bellTongue'] }),
    ch3_clem_join: S('The bell sings', 'belltower', [
      ['say', 'The bell tower. An old man sits under the silent bell.'],
      ['clem', 'WHAT? Oh. HELLO! I heard a bell that isn\'t there!', 'open'],
      ['clem', 'Sixty years I rang bells. Came to ring this one. No TONGUE!'],
      ['aled', 'We found it! In the cellar!'],
      ['clem', 'YOU FOUND A CELLAR? LOVELY! ...Oh, the tongue! Give it here!'],
      ['say', 'He hangs it. He pulls the rope. DONG.'],
      ['say', 'The sound rolls over the whole fen. Far away, people look up.'],
      ['clem', 'There. Now everyone knows we\'re HOME!', 'smile'],
      ['say', 'Clem joins! Seat 8. The Bell Tower rings for open seats.']], { seats: ['clem'], flags: ['c3_bell'], take: { bellTongue: 1 } }, { cut: 'bell' }),
    ch3_reedwick: S('The Stilt Houses', 'fencauseway', [
      ['say', 'The Stilt Houses. A hamlet on stilts, by the Fen Causeway.'],
      ['say', 'A hunter sits on a roof, bow on her knees. She does not look down.'],
      ['wyn', '...Hm.'],
      ['hedda', 'Hello! I\'m Hedda! This is Aled, that\'s Ewan, and we need a hunter, and...'],
      ['wyn', '...Wind\'s left.'],
      ['say', 'She points. Fog Hollow. Huge hoof prints in the mud.'],
      ['wyn', 'Stag. Big. A year I\'ve waited.'],
      ['hedda', 'Lovely chat!', 'smile']], { flags: ['c3_reedwick'], then: { board: 'b_foghollow' } }),
    ch3_stag: S('The Fog Stag', 'foghollow', [
      ['say', 'Antlers like a dead tree. Breath like a cloud.'],
      ['say', 'The Fog Stag. It eats the fog, and it eats the path.'],
      ['wyn', '*a curlew call*'],
      ['aled', 'I think that means "now".']], { then: { boss: 'fogstag' } }),
    ch3_wyn_join: S('...Hm.', 'fencauseway', [
      ['say', 'The stag runs off, fog trailing. The hollow is clear.'],
      ['wyn', '...Good hunt.', 'smile'],
      ['say', 'The seed glows at her. She looks at it a long time.'],
      ['wyn', 'Castle. Needs meat. Needs eyes.'],
      ['aled', 'Is that a yes?'],
      ['wyn', '...Hm.', 'smile'],
      ['say', 'Wyn joins! Seat 7.']], { seats: ['wyn'], flags: ['c3_fogstag', 'job_j_fogstag'] }),
    ch3_wyn_moved: S('By the inn fire', 'coppersteps', [
      ['say', 'The Copper Steps inn. A quiet hunter by the fire.'],
      ['wyn', 'The Stilt Houses burned. Stag\'s still out there.'],
      ['wyn', '...Hunt it with me?']], { then: { board: 'b_foghollow' } }),
    ch3_march: S('The Clasp march', 'fencauseway', [
      ['say', 'A drum. Then a hundred drums. Grey coats on the causeway.'],
      ['ferryfolk', 'They\'re coming for the castle!'],
      ['ewan', 'That road is the only dry way into the fen. If they hold it, we starve.'],
      ['say', 'A man plants a banner pike at the causeway mouth.'],
      ['banwick', 'I hold this causeway. That is all I do.', 'flat']], { then: { scene: 'ch3_banwick' } }),
    ch3_banwick: S('Duel: Capt. Banwick', 'fencauseway', [
      ['aled', 'Let us pass. We just want to live in our castle.'],
      ['banwick', 'Then win it. One duel. Then the battle.'],
      ['say', 'Focus grows on a clash, or a tell read right.'],
      ['say', 'Spend 2 Focus to Read: his next move shows.'],
      ['ewan', 'He tilts his helm before a Lunge. Watch the helm, lad.']], { then: { duel: 'du_banwick' } }),
    ch3_banwick_won: S('The Banner Guard', 'fencauseway', [
      ['banwick', 'Enough. My squad will fall back. Not far.', 'flat'],
      ['banwick', 'My banner does not move. You will have to break it.'],
      ['ewan', 'A Banner Guard. Nothing he faces counts double. No weak side.'],
      ['hedda', 'Then we hit him with everything at once.']], { flags: ['du_banwick'], then: { scene: 'ch3_causeway' } }),
    ch3_causeway: S('The War Room', 'warroom', [
      ['say', 'The War Room. A map of the causeway. Three squads.'],
      ['ewan', 'Your first war. Listen. Squads beat squads, like the duel.'],
      ['ewan', 'Foot beats Horse. Horse beats Bow. Bow beats Foot.'],
      ['ewan', 'Every foe shows its plan. Read the arrows. Nothing is hidden.'],
      ['hedda', 'And when two of us stand close, we can cast a power.'],
      ['say', 'Pick up to three squads. Ewan leads Foot, Hedda leads Rune. Break the banner.']], { then: { battle: 'ab_causeway' } }),
    ch3_causeway_won: S('The banner falls', 'fencauseway', [
      ['say', 'The banner pike cracks. The grey coats fall back across the fen.'],
      ['banwick', 'I... did not hold.', 'sad'],
      ['say', 'Banwick marches off, stiff, the clasp glowing on his chest.'],
      ['hedda', 'We did it! We actually did it!', 'smile'],
      ['ewan', 'Don\'t hug the squire, he\'s wet. ...Fine. Hug.'],
      ['say', 'Then the ground shakes. Something huge rolls up the road.']], { flags: ['c3_causeway'], then: { scene: 'ch3_ram' } }),
    ch3_ram: S('The Brass Ram', 'fencauseway', [
      ['say', 'A siege engine of brass and chain. A ram head, wheels taller than Ewan.'],
      ['clasper', 'Orders: break the castle gate!'],
      ['ewan', 'It\'s for our gate. Stop it here!']], { then: { boss: 'brassram' } }),
    ch3_crests: S('First crests', 'roundoak', [
      ['say', 'The Round Oak. Everyone crowds in. Wet, tired, grinning.'],
      ['say', 'One by one, the seats light. A crest on each, bright as embers.'],
      ['say', 'A rune. A shield. A pot. Two knives. A hammer...'],
      ['hedda', 'Five! Five crests! Little brother, look!', 'open'],
      ['aled', 'Nobody told them to sit. They just... did.'],
      ['ewan', 'It counts seats, not swords. Told you, lad.', 'smile']], { then: { scene: 'ch3_end' } }, { cut: 'crests' }),
    ch3_wat: S('Hammering', 'lowferry', [
      ['say', 'Low Ferry. The burned ferry house has new walls. A man measures a door.'],
      ['wat', 'Measure twice. Cut once.', 'flat'],
      ['aled', 'Our house! Who are you?'],
      ['wat', 'Wat. Carpenter. Your dad pulled me out of the river. Thirty years back.'],
      ['wat', 'I owe you a house. Plus one door.'],
      ['aled', 'Just the house is fine.', 'smile'],
      ['wat', 'Your castle needs bridges. I build those too. Hug?'],
      ['say', 'He measures Aled first. Then he hugs him. Exactly once.'],
      ['say', 'Wat joins! Seat 6. The Workshop builds bridges and gates.']], { seats: ['wat'], flags: ['c3_wat'] }),
    ch3_end: S('A camp, at last', 'roundoak', [
      ['say', 'Smoke from the smithy. A rope bridge. Tents in rows.'],
      ['say', 'Ringmoot, stage 1: Camp.'],
      ['ferryfolk', 'I heard hammering down at Low Ferry. Neat work, too.'],
      ['clem', 'THE MILL TOWN? Yes! Millwhistle! They grind for the Clasp now!'],
      ['ewan', 'Then that\'s next. End of Chapter 3.']], { flags: ['c3_done'], then: { board: 'b_milldowns' } })
  });

  RPG.k24Add('talk', {
    t3_stairs: { board: 'b_coppersteps', stop: 'square', who: 'innkeep', lines: [['innkeep', 'Three hundred steps. I counted. My knees counted too.']] },
    t3_bridge: { board: 'b_coppersteps', stop: 'bridge', who: 'innkeep', gone: 'c3_wat', lines: [['innkeep', 'Bridge to the Upper Steps is broken. Need a carpenter.']] },
    t3_bridge2: { board: 'b_coppersteps', stop: 'bridge', who: 'wat', when: 'c3_wat', lines: [['wat', 'New bridge. Oak pegs. Ottilie wanted nails.']] },
    t3_beetles: { board: 'b_coppersteps', stop: 'smithy', who: 'ottilie', gone: 'job_j_blueore', lines: [['ottilie', 'Upper zone beetles. Blue backs. Hit them, nicely.']] },
    t3_wyn: { board: 'b_fencauseway', stop: 'reedwick', who: 'ferryfolk', lines: [['ferryfolk', 'The hunter on the roof? She said four words last year.']] }
  });
  RPG.k24Add('bossLines', {
    fogstag: { intro: '*a deep bellow that shakes the reeds*', low: '*it stamps, breath like steam*', down: 'The stag bounds away into the hills.' },
    brassram: { intro: 'CLANK. CLANK. BREAK THE GATE.', low: 'Wheels... bending...', down: 'The ram tips into the fen. Glug.' }
  });
  // Army battle story beats (K3 words; K2 owns the battle rules and data in army/). Lines show on the map, one bubble each.
  // turn: { N: [who, text] } at the start of your turn N; hint: after 2 losses; power: the first power cast; win/lose: scene ids.
  RPG.k24Add('armyBeats', {
    ab_causeway: { intro: 'ch3_causeway', win: 'ch3_causeway_won', lose: null,
      turn: { 1: ['ewan', 'Read their arrows first. Then move.'], 3: ['hedda', 'Their bows are on the hill. Foot squads, go!'],
        5: ['banwick', 'I hold. That is all I do.'], 7: ['ottilie', 'Hit the banner! All at once!'] },
      power: ['hedda', 'Stand close, and the rune sings!'],
      foeDown: ['clasper', 'My clasp... I can rest?'],
      hint: ['ewan', 'Their Horse always charges the left road on turn 3. Guard it.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
