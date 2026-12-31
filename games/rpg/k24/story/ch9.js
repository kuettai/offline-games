// Pip Knights24 ch9 story (K3): The Round Oak. Last Call at Ringmoot (Clem's great bell: every seat not yet lit comes to
// the courtyard, one line and one small task each; RPG.k24LastCall), the Last Call save, Gallowcrag Field (ab_gallowfield),
// a split-party leg (field team / keep team), the Odrec duel, Bound Marshal (form 1) and Clasp Heart (form 2).
// Endings (15.6): Full Table at 24 seats (end_full), Held Table otherwise (end_held, with Back to Last Call). Epilogue
// cards are in story/epilogue.js. Odrec is spared; he kneels to Anselm (the fever-year boy) and plants a seed.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch9: { title: 'The Round Oak', lv: [39, 45], start: 'ch9_open', boards: ['b_gallowcrag'], end: 'c9_done',
    scenes: ['ch9_open', 'ch9_lastcall', 'ch9_field', 'ch9_field_won', 'ch9_split', 'ch9_keep', 'ch9_odrec', 'ch9_odrec_won',
      'ch9_marshal', 'ch9_heart', 'ch9_heart_down', 'ch9_kneel'],
    seats: [], bosses: ['boundmarshal', 'claspheart'], preview: { boss: 'claspheart' }, duels: ['du_odrec'], army: ['ab_gallowfield'],
    dungeon: 'd_gallowkeep', lastCallSave: 'ch9_lastcall',
    beats: ['Last Call: the great bell.', 'Gallowcrag Field.', 'Odrec, alone in the keep.', 'The Round Oak blooms, or waits.'] } });
  RPG.k24Add('splits', { sp_gallow: { chapter: 'ch9', at: 'ch9_split', rejoin: 'ch9_marshal',
    groups: [{ name: 'Field team', must: ['ewan'], size: 3, board: 'b_gallowcrag', start: 'yards', goal: 'c9_yards' },
      { name: 'Keep team', must: ['aled'], size: 3, board: 'b_gallowcrag', start: 'keep', goal: 'c9_keep' }] } });

  RPG.k24Add('scenes', {
    ch9_open: S('Chapter 9: The Round Oak', 'belltower', [
      ['say', 'Ringmoot, the night before Gallowcrag.'],
      ['clem', 'THE GREAT BELL! I RING IT NOW! EVERYONE COVER YOUR EARS!'],
      ['say', 'DONG. DONG. DONG. Over the fen, the hills, the sea.'],
      ['say', 'Last Call. Every seat not yet lit hears it, wherever they are.']], { flags: ['c9_lastcall'], then: { scene: 'ch9_lastcall' } }, { cut: 'bell' }),
    ch9_lastcall: S('Last Call', 'ringmoot', [
      ['say', 'The courtyard fills. Old friends, new faces, a few sheep.'],
      ['hedda', 'Everyone who could sit, came. Talk to them, little brother.'],
      ['say', 'Each open seat waits in the courtyard with one line and one small task.'],
      ['say', 'The game saves here: the Last Call save.']], { flags: ['c9_lcsave'] }),
    ch9_field: S('Gallowcrag Field', 'warroom', [
      ['say', 'The field below Gallowcrag. Every Clasp squad left in the north.'],
      ['ewan', 'Six squads, and four in reserve at the back edge.'],
      ['say', 'Capt. Banwick holds the centre. His banner does not move.']], { then: { battle: 'ab_gallowfield' } }),
    ch9_banwick_freed: S('Brothers on two banners', 'gallowcrag', [
      ['dunstan', 'Brother! Come home, the soup is good!', 'open'],
      ['banwick', 'I hold. That is all I do. ...What soup?'],
      ['say', 'Banwick\'s clasp flickers. He looks at his little brother.'],
      ['banwick', 'You still polish your armour in battle.', 'smile'],
      ['dunstan', 'Honour first. Lunch second. Brothers... always.'],
      ['say', 'Banwick is freed. His squad lays down its pikes.']], { flags: ['c9_banwickfreed'] }),
    ch9_field_won: S('The field is ours', 'gallowcrag', [
      ['say', 'The Marshal\'s banner falls on Gallowcrag Field.'],
      ['say', 'The keep gate stands open. One light, at the very top.']], { flags: ['c9_field'] }),
    ch9_split: S('Field and keep', 'gallowcrag', [
      ['ewan', 'The yards still hold Clasp squads. Someone keeps them busy.'],
      ['aled', 'And someone goes up. Two teams.'],
      ['say', 'Pick who goes with whom. Each team plays its own leg.']], { then: { split: 'sp_gallow' } }),
    ch9_keep: S('The top of the keep', 'gallowcrag', [
      ['say', 'A cold hall. One chair. A tall man in a chain cape, alone.'],
      ['odrec', 'Nobody leaves.', 'flat'],
      ['aled', 'They didn\'t leave. They came. All of them. By choice.'],
      ['odrec', 'Choice is how everyone left me. In the fever year.', 'sad'],
      ['odrec', 'Duel me, ferry boy. No words. Only this.']], { then: { scene: 'ch9_odrec' } }),
    ch9_odrec: S('Duel: Marshal Odrec', 'gallowcrag', [
      ['say', 'Odrec says nothing. Only his body speaks.'],
      ['say', 'Helm tilt: Lunge. Chain shift: Guard. Very still: Cut.'],
      ['say', 'His captains copied him. You have seen it all before.']], { then: { duel: 'du_odrec' } }, { alt: { hero: 'linnet', scene: 'ch9_odrec_linnet' } }),
    ch9_odrec_linnet: S('Duel: Marshal Odrec', 'gallowcrag', [
      ['odrec', 'You were my best student.', 'sad'],
      ['linnet', 'I still am. That is why I said no.'],
      ['linnet', 'Helm tilt is Lunge. Chain shift is Guard. Still is Cut. I know him.'],
      ['say', 'Odrec says nothing. Only his body speaks.']], { then: { duel: 'du_odrec' } }),
    ch9_odrec_won: S('I cannot hold them', 'gallowcrag', [
      ['odrec', 'I... cannot hold them. They chose.', 'sad'],
      ['say', 'The Clasp Heart on his chest glows. It grips him tighter.'],
      ['odrec', 'No. It won\'t let me stop. It never lets anyone stop.']], { flags: ['du_odrec', 'c9_keep'], then: { scene: 'ch9_marshal' } }),
    ch9_marshal: S('The Bound Marshal', 'gallowcrag', [
      ['say', 'Chains pour off his cape. Odrec fights like a bell swinging.'],
      ['hedda', 'It\'s the rune, not him! Break the Clasp Heart!']], { then: { boss: 'boundmarshal' } }),
    ch9_heart: S('The Clasp Heart', 'gallowcrag', [
      ['say', 'The Clasp Heart tears out of him. A knot of grey oak and chain, beating.'],
      ['saffi', 'The ink says... that is the biggest Clasp ever made.'],
      ['aled', 'Then we break it. Together.']], { then: { boss: 'claspheart' } }),
    ch9_heart_down: S('The light', 'gallowcrag', [
      ['say', 'The Clasp Heart cracks. Grey oak spills out, warm again.'],
      ['say', 'Aled\'s Heartwood blazes. Every crest of the Round Oak answers.']], { flags: ['c9_heart'], then: { scene: 'ch9_kneel' } }),
    ch9_kneel: S('He kneels', 'gallowcrag', [
      ['say', 'Odrec kneels in the cold hall. Without the rune, he looks very tired.'],
      ['odrec', 'Everyone leaves. Everyone always leaves.', 'sad'],
      ['aled', 'Yes. And sometimes they come back.'],
      ['say', 'Aled holds out a seed. Small, warm, green.'],
      ['aled', 'Plant it. Then you\'ll have something that stays.']], { flags: ['c9_done'], then: { ending: true } },
      { alt: { seat: 'anselm', scene: 'ch9_kneel_anselm' } }),
    ch9_kneel_anselm: S('The fever-year boy', 'gallowcrag', [
      ['say', 'Odrec kneels in the cold hall. Without the rune, he looks very tired.'],
      ['say', 'Anselm walks up slowly. He sits beside him on the floor.'],
      ['odrec', 'You. You held the bowl.', 'open'],
      ['anselm', 'And you held on. Now let go.', 'flat'],
      ['say', 'The Marshal of the North cries like a boy. Anselm lets him.'],
      ['anselm', 'Breathe. Then again.'],
      ['aled', 'Here. A seed. Plant it. Something that stays.']], { flags: ['c9_done'], then: { ending: true } }),
    end_full: S('The Full Table', 'roundoak', [
      ['say', 'All 24 crests blaze. The Round Oak\'s light pours out over the land.'],
      ['say', 'On Gallowcrag Field, every Clasp rune breaks at once. Full Bloom.'],
      ['say', 'A thousand soldiers sit down in the grass. Some laugh. Some cry. All free.'],
      ['say', 'At Ringmoot, the Round Oak blooms. Pink and white, all at once.'],
      ['ewan', 'Grandad. We did it. Twenty-four.', 'smile'],
      ['aled', 'Everyone aboard. Everyone home.', 'smile'],
      ['say', 'The festival lasts three days. Tansy feeds everyone. Twice.']], { flags: ['end_full'], then: { scene: 'end_cards' } }, { cut: 'bloom' }),
    end_held: S('The Held Table', 'roundoak', [
      ['say', 'Odrec is spared. The north is quiet. The castle stands.'],
      ['say', 'At the Round Oak, the lit seats glow. Some seats are still dusty.'],
      ['hedda', 'They are out there, little brother. Waiting to be asked.'],
      ['say', 'Some seats still wait. Load your Last Call save to fill them.']], { flags: ['end_held'], then: { scene: 'end_cards' } }),
    end_cards: S('Epilogue', 'roundoak', [
      ['say', 'One card for every lit seat.']], { then: { scene: 'end_seed' } }, { cards: true }),
    end_seed: S('A seed at Gallowcrag', 'gallowcrag', [
      ['say', 'Spring at Gallowcrag. A tall man kneels by a tiny oak.'],
      ['say', 'He waters it. He does not leave.'],
      ['say', 'Thanks for playing Pip Knights24.']], {}, { cut: 'ink' })
  });
  // Last Call (DESIGN 3.2): one short join scene per seat, played in the courtyard once its task is done.
  var LC = {};
  RPG.k24Ids.seats.forEach(function (id) {
    var Z = RPG.k24D.seats[id], T = RPG.k24D.text && RPG.k24D.text.heroes[id];
    if (!Z || !Z.lastcall) return;
    LC['lc_' + id] = S('Last Call', 'ringmoot', [[id, Z.lastcall.line, 'smile'], ['say', (T ? T.name : id) + ' joins! Seat ' + Z.no + '.']], { seats: [id] });
  });
  RPG.k24Add('scenes', LC);
  RPG.k24Add('bossLines', {
    boundmarshal: { intro: 'Nobody... leaves.', low: 'Let... go...', down: 'The chains go slack.' },
    claspheart: { intro: '*a beat like a bell, heavy and cold*', low: '*the grey oak cracks, warm underneath*', down: 'The heart breaks. The oak inside is warm.' }
  });
  RPG.k24Add('armyBeats', {
    ab_gallowfield: { intro: 'ch9_field', win: 'ch9_field_won', lose: null, freed: { foe: 'banwick', kin: 'dunstan', scene: 'ch9_banwick_freed' },
      bloom: { turn: 6, seats: 24, line: ['say', 'The Round Oak\'s light reaches the field. Bound squads lay down their arms.'] },
      turn: { 1: ['ewan', 'Reserves at the back edge. Swap them in when a squad tires.'], 6: ['hedda', 'The seed! Look at the seed!'],
        9: ['linnet', 'His banner. Now.'] },
      power: ['aled', 'Everyone aboard!'], foeDown: ['clasper', 'I sit by choice. Can I say that? I sit by choice!'],
      hint: ['ewan', 'Banwick holds the centre and never moves. Go round him.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
