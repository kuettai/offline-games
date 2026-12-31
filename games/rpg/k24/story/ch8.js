// Pip Knights24 ch8 story (K3): The Empty Seat. Main path (preview): the North Road (B, bottom-up) up to the Crag Pass,
// the Crag Caves dungeon, the Chain Bell (end boss, 3 parts). Mid boss: the Iron Wolves (not in the preview).
// Duel #3 with Linnet (du_linnet3): Aled wins by guarding 4 Lunges, not by hitting. She takes her own Clasp Glove off
// (it becomes Free Hand) and takes seat 24. Army battle: ab_cragpass (two banners on two roads).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch8: { title: 'The Empty Seat', lv: [34, 39], start: 'ch8_open', boards: ['b_northroad'], end: 'c8_done',
    scenes: ['ch8_open', 'ch8_wolves', 'ch8_crag', 'ch8_linnet', 'ch8_linnet_won', 'ch8_ink', 'ch8_rune', 'ch8_seat', 'ch8_pass',
      'ch8_pass_won', 'ch8_bell', 'ch8_bell_down', 'ch8_end'],
    seats: ['linnet'], bosses: ['ironwolves', 'chainbell'], preview: { boss: 'chainbell' }, duels: ['du_linnet3'], army: ['ab_cragpass'],
    dungeon: 'd_cragcaves',
    beats: ['North, to Gallowcrag.', 'Linnet blocks the Crag Pass.', 'Guard every Lunge.', 'The rune breaks. Seat 24.'] } });

  RPG.k24Add('scenes', {
    ch8_open: S('Chapter 8: The Empty Seat', 'northroad', [
      ['say', 'The North Road climbs into the cold. Snow on the crags.'],
      ['say', 'At the top: Gallowcrag. Odrec\'s keep.'],
      ['hedda', '23 seats lit, or close to it. One seat has no name yet.'],
      ['ewan', 'Seat 24. The empty one. Grandad said it always waited longest.']], { then: { board: 'b_northroad' } }),
    ch8_wolves: S('The Iron Wolves', 'northroad', [
      ['say', 'Wolves in iron collars, eyes like clasp light.'],
      ['tansy', 'Nobody pet those.']], { then: { boss: 'ironwolves' } }),
    ch8_crag: S('The Crag Pass', 'northroad', [
      ['say', 'The pass narrows to one path. A rider waits in the snow.'],
      ['linnet', 'He says you will chain the land with your table.', 'flat'],
      ['aled', 'A table is just chairs. People sit. People stand.'],
      ['linnet', 'Prove him wrong. En garde.'],
      ['hedda', 'Don\'t hit her, little brother. Just hold. Every Lunge.']], { then: { scene: 'ch8_linnet' } }),
    ch8_linnet: S('Duel: Linnet #3', 'northroad', [
      ['say', 'This time, the duel is won by Guard. Block four Lunges.'],
      ['say', 'Read her: "Properly, now!" and a lean. That is the Lunge.']], { then: { duel: 'du_linnet3' } }),
    ch8_linnet_won: S('Four times', 'northroad', [
      ['linnet', 'Why won\'t you hit me?!', 'angry'],
      ['aled', 'I don\'t want to win. I want you across.'],
      ['say', 'Her fourth Lunge stops on his pole. She stands there, breathing hard.'],
      ['linnet', 'Four times. You only held. ...Enough.', 'sad']], { flags: ['du_linnet3'], then: { scene: 'ch8_ink' } }),
    ch8_ink: S('Linnet as a girl', 'ink', [
      ['say', 'Ink wash. A girl with a too-big sword. A tall man kneels to fix her grip.'],
      ['odrec', 'Left foot. Good. You will never leave me, will you?'],
      ['say', 'The girl shakes her head. She means it.'],
      ['say', 'He puts a clasp on her glove. "So you never have to choose."']], {}, { cut: 'ink' }),
    ch8_rune: S('The rune breaks', 'northroad', [
      ['linnet', 'He gave me this so I would never have to choose.', 'sad'],
      ['linnet', 'I love him. That is why I choose now.'],
      ['say', 'She grips the Clasp Glove. She pulls. The rune cracks like ice.'],
      ['say', 'Her hand is bare. Then it glows, soft and gold.'],
      ['linnet', 'Free Hand. ...It\'s warm.', 'open']], { flags: ['c8_linnet3'] }, { cut: 'runebreak' }),
    ch8_seat: S('Seat 24', 'roundoak', [
      ['say', 'The Round Oak. One dark seat left. The last one.'],
      ['linnet', 'May I? ...Properly, this time.'],
      ['say', 'She sits. The 24th crest lights: a rapier, held flat.'],
      ['linnet', 'Score: Linnet 2, Aled 1. I keep notes.', 'smile'],
      ['say', 'Linnet joins! Seat 24.']], { seats: ['linnet'] }, { alt: { seat: 'gloamwell', scene: 'ch8_seat_g' } }),
    ch8_seat_g: S('Seat 24, twice', 'roundoak', [
      ['say', 'The Round Oak. One dark seat left. The last one.'],
      ['gloamwell', 'That was my chair, young lady. A hundred years ago.', 'sad'],
      ['linnet', 'I can find another chair.'],
      ['gloamwell', '...No. Sit. It has waited long enough. So have I.', 'smile'],
      ['say', 'She sits. The 24th crest lights: a rapier, held flat.'],
      ['linnet', 'I polished it. You may sit on it Tuesdays.'],
      ['say', 'Linnet joins! Seat 24.']], { seats: ['linnet'] }),
    ch8_pass: S('The Crag Pass battle', 'warroom', [
      ['linnet', 'He holds the pass with two banners. Two roads. Split your squads.'],
      ['ewan', 'Break both. Then Gallowcrag is open.']], { then: { battle: 'ab_cragpass' } }),
    ch8_pass_won: S('The front moves north', 'northroad', [
      ['say', 'Both banners fall. The red line on the war map pulls back.'],
      ['say', 'The old Clasp camps are yours now.']], { flags: ['c8_pass'] }),
    ch8_bell: S('The Chain Bell', 'cragcaves', [
      ['say', 'Under the crag: a bell of chains, as big as a house.'],
      ['linnet', 'It rings the orders. Every clasp in the north hears it.'],
      ['clem', 'A BELL? A BAD BELL? I\'LL RING IT QUIET!']], { then: { boss: 'chainbell' } }),
    ch8_bell_down: S('Quiet', 'cragcaves', [
      ['say', 'The chain bell cracks in three places. It does not ring again.'],
      ['say', 'Far north, a thousand soldiers stop marching, and blink.']], { flags: ['c8_bell'] }),
    ch8_end: S('Gallowcrag ahead', 'northroad', [
      ['say', 'Gallowcrag stands black against the snow. One light in the keep.'],
      ['linnet', 'He is alone up there. He hates being alone.'],
      ['aled', 'Then we go up. All of us.'],
      ['say', 'End of Chapter 8.']], { flags: ['c8_done'], then: { scene: 'ch9_open' } })
  });
  RPG.k24Add('bossLines', {
    ironwolves: { intro: '*iron howls*', low: '*the collars spark*', down: 'The collars snap. The wolves run into the hills.' },
    chainbell: { intro: 'DOOONG. OBEY.', low: 'DOO... ong...', down: 'Silence. Real silence.' }
  });
  RPG.k24Add('armyBeats', {
    ab_cragpass: { intro: 'ch8_pass', win: 'ch8_pass_won', lose: null,
      turn: { 1: ['linnet', 'Left road, right road. Don\'t leave one alone.'], 5: ['ewan', 'Hold the middle, lad!'] },
      power: ['linnet', 'Riposte!'], foeDown: ['clasper', 'The bell stopped? I can rest?'],
      hint: ['linnet', 'He always sends his Horse up the right road first. I know him.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
