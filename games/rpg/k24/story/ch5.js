// Pip Knights24 ch5 story (K3): Tallowmarket. Main path (preview): the Tallowmarket board (A, four districts), the
// Under-Market dungeon, Capt. Sedge + 2 gunners (end boss). A split-party leg (docks team / guild team, splits.sp_tallow).
// Seats: Mags (free the docks), Rosamund (12 seats lit), Ned (3 runaway horses on Harbour Road; not in the preview),
// Iolo (back-visit: the Millwhistle feast, after c5_done), Rook (late path: the thieves' alley, with bluffs).
// Duel: du_sedge (bluffs: she taps her hat). Army battle: ab_marketgate, the FIRST BIG WIN over Odrec himself: he flees,
// and Corve casts the Void on the party (Void version D, story/void.js).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch5: { title: 'Tallowmarket', lv: [19, 24], start: 'ch5_open', boards: ['b_tallowmarket'], end: 'c5_done',
    scenes: ['ch5_open', 'ch5_split', 'ch5_docks', 'ch5_guild', 'ch5_rejoin', 'ch5_golem', 'ch5_sedge', 'ch5_sedge_won', 'ch5_gate',
      'ch5_gate_won', 'ch5_odrec_flees', 'ch5_rosamund', 'ch5_ned', 'ch5_iolo'],
    seats: ['mags', 'rosamund', 'ned', 'iolo'], bosses: ['tallowgolem', 'sedgegun'], preview: { boss: 'sedgegun' },
    duels: ['du_sedge'], army: ['ab_marketgate'], dungeon: 'd_undermarket',
    beats: ['The coast city, held in four districts.', 'Split up: docks and guild hall.', 'Capt. Sedge, Mags\'s little sister.',
      'The Market Gate: Odrec himself, and he runs.'] } });
  RPG.k24Add('jobs', { j_horses: { name: 'Three runaway horses', client: 'ned', text: 'One in each zone of Harbour Road. Easy now.',
    need: { flags: ['c5_horse1', 'c5_horse2', 'c5_horse3'] }, reward: { gold: 200 }, scene: 'ch5_ned' } });
  // A split-party leg (15.2): each group plays its own board leg, then they meet again. must: heroes that group needs
  // (if recruited); size: heroes in that group; goal: the flag that ends its leg. The player fills the rest.
  RPG.k24Add('splits', { sp_tallow: { chapter: 'ch5', at: 'ch5_split', rejoin: 'ch5_rejoin',
    groups: [{ name: 'Docks team', must: ['aled'], size: 3, board: 'b_tallowmarket', start: 'docks', goal: 'c5_docks' },
      { name: 'Guild team', must: ['ewan'], size: 3, board: 'b_tallowmarket', start: 'guildhall', goal: 'c5_guild' }] } });

  RPG.k24Add('scenes', {
    ch5_open: S('Chapter 5: Tallowmarket', 'tallowmarket', [
      ['say', 'Tallowmarket. Candle smoke, gulls, and a thousand roofs.'],
      ['say', 'Four districts: the docks, the stables, the guild hall, the square.'],
      ['say', 'The Clasp hold all four.'],
      ['ewan', 'Too big to take in one go. My grandad said: split the soup.'],
      ['hedda', 'That is not a saying.'],
      ['ewan', 'It is now.']], { then: { board: 'b_tallowmarket' } }),
    ch5_split: S('Split the soup', 'tallowmarket', [
      ['aled', 'Two teams. I take the docks. Ewan takes the guild hall.'],
      ['ewan', 'We meet in the square. Nobody gets lost.'],
      ['say', 'Pick who goes with whom. Each team plays its own leg.']], { then: { split: 'sp_tallow' } }),
    ch5_docks: S('The docks', 'tallowmarket', [
      ['say', 'The docks. Clasp guards on every boat. One old captain, tied to her mast.'],
      ['mags', 'Feet wet, heads up! Untie me, crew, and I\'ll show you a fight!', 'angry'],
      ['say', 'The guards run. Mags shakes rope off her coat.'],
      ['mags', 'Mags. Captain of the Saltbiscuit. Best boat on the coast.'],
      ['mags', 'You lot have a castle in a fen? It needs a dock. And a boat.'],
      ['say', 'Mags joins! Seat 13. The Docks open: boat trips to the islands.']], { seats: ['mags'], flags: ['c5_docks'] }),
    ch5_guild: S('The guild hall', 'tallowmarket', [
      ['say', 'The guild hall. Gold doors. Clasp soldiers sweeping the floors.'],
      ['rosamund', 'You there. Who pays for your little war?', 'flat'],
      ['say', 'A lady in silk, with a fan and a ledger.'],
      ['rosamund', 'Rosamund. I own half this city. The Clasp took the other half.'],
      ['rosamund', 'I pay for causes that last. Show me a full table.'],
      ['rosamund', 'Come back with 12 seats lit. Then we talk.']], { flags: ['c5_guild'] }),
    ch5_rejoin: S('The square', 'tallowmarket', [
      ['say', 'The square. Two teams, one fountain.'],
      ['aled', 'Docks free!'],
      ['ewan', 'Guild hall... sort of free. A lady wants a full table.'],
      ['say', 'Under the square, a grate. Wax drips from the dark.']], { then: { board: 'b_tallowmarket' } }),
    ch5_golem: S('The Tallow Golem', 'undermarket', [
      ['say', 'Under the market: a giant made of candle wax, with a Clasp rune for a heart.'],
      ['hedda', 'A Tallow Golem. Fire makes it soft. Very soft.']], { then: { boss: 'tallowgolem' } }),
    ch5_sedge: S('Duel: Capt. Sedge', 'tallowmarket', [
      ['say', 'The harbour wall. Two gunners. A neat captain in a neat hat.'],
      ['sedge', 'The harbour is the Marshal\'s. Mind the paint.', 'flat'],
      ['say', 'From now on, some lines lie. A liar always shows a tic.'],
      ['say', 'Watch her hat. A tap means the line lies.']], { then: { duel: 'du_sedge' } }, { alt: { hero: 'mags', scene: 'ch5_sedge_mags' } }),
    ch5_sedge_mags: S('Duel: Capt. Sedge', 'tallowmarket', [
      ['sedge', 'The harbour is the Marshal\'s. Mind the paint.', 'flat'],
      ['mags', 'Mind the WAKE, little sister.', 'flat'],
      ['sedge', '...Mags.', 'open'],
      ['mags', 'Thirty years. You still owe me a boat race.'],
      ['sedge', 'I have orders. The clasp says fight.', 'sad'],
      ['say', 'Some lines lie now. Watch her hat. A tap means the line lies.']], { then: { duel: 'du_sedge' } }),
    ch5_sedge_won: S('Sedge stands down', 'tallowmarket', [
      ['sedge', 'Fine. I stand down. This once.', 'sad'],
      ['say', 'She signals. Her gunners load anyway. The clasp won\'t let them stop.'],
      ['say', 'Fight the gun crew!']], { flags: ['du_sedge'], then: { boss: 'sedgegun' } }),
    ch5_sedge_freed: S('The boat race', 'tallowmarket', [
      ['say', 'The guns go quiet. Sedge\'s clasp flickers, and goes dark.'],
      ['sedge', 'It\'s gone. I can... choose?', 'open'],
      ['mags', 'Choose a boat. The race is still on.', 'smile'],
      ['sedge', 'Mind the paint, Mags.', 'smile'],
      ['say', 'Sedge sails off, free. She will race Mags at the Gull Rocks one day.']], { flags: ['c5_sedgefreed'], then: { scene: 'ch5_gate' } }),
    ch5_gate: S('The Market Gate', 'tallowmarket', [
      ['say', 'Drums at the land gate. A whole army. And at its head...'],
      ['odrec', 'Nobody leaves.', 'flat'],
      ['say', 'A tall square shape. A chain cape like a bell.'],
      ['say', 'A helm with no face slit.'],
      ['hedda', 'Marshal Odrec. Himself.'],
      ['corve', 'Behold! The Marshal of the North, master of the endless...'],
      ['odrec', 'Corve.'],
      ['corve', 'Yes, Marshal. Quiet now.'],
      ['ewan', 'Break the gate, lad. Then break the banner.']], { then: { battle: 'ab_marketgate' } }, { cut: 'odrec' }),
    ch5_gate_won: S('The first big win', 'tallowmarket', [
      ['say', 'The Marshal\'s banner falls. His squads break and run.'],
      ['say', 'The whole city cheers from the roofs.'],
      ['odrec', '...They chose. All of them.', 'sad'],
      ['say', 'Odrec turns his horse. He rides north. He does not look back.'],
      ['aled', 'He\'s running! After him!']], { flags: ['c5_done'], then: { scene: 'ch5_odrec_flees' } }),
    ch5_odrec_flees: S('Corve buys time', 'tallowmarket', [
      ['corve', 'Not so fast, fen rabble! Behold...!', 'smile'],
      ['say', 'A thin man in ink-stained robes raises a rune staff.'],
      ['hedda', 'You! You took Mum\'s rune book!', 'angry'],
      ['corve', 'It is a very roomy sleeve. Not now, Hedda!'],
      ['corve', 'Behold the VOID!'],
      ['say', 'A ring of ink. The colour cracks. The world falls into grey tiles.']], { flags: ['v_enter'], then: { scene: 'v_open' } }, { cut: 'voidenter' }),
    ch5_rosamund: S('A full table', 'tallowmarket', [
      ['rosamund', 'Twelve seats. You actually did it.', 'open'],
      ['rosamund', 'I pay for things that last. This might.'],
      ['rosamund', 'Your war chest is now on my account.'],
      ['say', 'She writes something in her ledger, and smiles.'],
      ['rosamund', 'My seat? Free. This once.', 'smile'],
      ['say', 'Rosamund joins! Seat 15. The Treasury pays after each army battle.']], { seats: ['rosamund'] }),
    ch5_ned: S('Easy now', 'harbourroad', [
      ['say', 'Three horses back in their stalls. A shy man strokes their noses.'],
      ['ned', 'Easy now. Easy.', 'smile'],
      ['say', 'A brown horse nudges Aled. She seems to nod.'],
      ['ned', 'Turnip says you\'re all right. So... yes. I\'ll come.'],
      ['say', 'Ned joins! Seat 16. The Stables: horse squads and fast travel.']], { seats: ['ned'], flags: ['job_j_horses'] }, { alt: { hero: 'rook', scene: 'ch5_ned_rook' } }),
    ch5_ned_rook: S('Turnip came home', 'harbourroad', [
      ['say', 'Three horses back in their stalls. A shy man strokes their noses.'],
      ['ned', 'Easy now. Easy. ...Rook.', 'flat'],
      ['rook', 'Ned! Turnip! Good horse. Lovely horse. I\'m sorry.', 'sad'],
      ['ned', 'She walked home on her own. You still owe me a horse.'],
      ['rook', 'I\'ll find you the best one. Borrowed. I mean bought.'],
      ['say', 'Turnip nudges Rook. Hard. Then she nuzzles him.'],
      ['say', 'Ned joins! Seat 16.']], { seats: ['ned'], flags: ['job_j_horses'] }),
    ch5_iolo: S('The Harvest Feast', 'milldowns', [
      ['say', 'The Millwhistle feast. A bard plays, chained to a table leg by the cook.'],
      ['iolo', 'That\'s going in a song! Is anyone listening? Hello?', 'smile'],
      ['feastcook', 'Three hundred gold, or he plays till winter.'],
      ['iolo', 'Pay it, and I\'ll write you a ballad. Mostly true.'],
      ['say', 'Pay the 300 gold. Iolo joins! Seat 14. The Music Hall: one song each rest.']], { seats: ['iolo'], gold: -300, flags: ['paid_300'] })
  });
  RPG.k24Add('talk', {
    t5_sailor: { board: 'b_tallowmarket', stop: 'docks', who: 'sailor', when: 'c5_done',
      lines: [['sailor', 'The bard sailed off to the Millwhistle feast. Owes us all.']] },
    t5_alley: { board: 'b_tallowmarket', stop: 'alley', who: 'guildwife', when: 'c2_done',
      lines: [['guildwife', 'A thief in a big hat asks if you have soup. Odd man.']] },
    t5_isle: { board: 'b_tallowmarket', stop: 'docks', who: 'sailor', when: 'c5_docks',
      lines: [['sailor', 'There is an isle past the Gull Rocks. Seal Skerry. Grey ruins.']] }
  });
  RPG.k24Add('bossLines', {
    tallowgolem: { intro: 'Drip... drip... GUARD THE MARKET.', low: 'Melting... melting...', down: 'A puddle of wax, and a cracked rune.' },
    sedgegun: { intro: 'Load! Aim! Mind the paint!', low: 'Reload! Faster!', down: 'The guns are wet. Out of the fight.',
      freed: { kin: 'mags', scene: 'ch5_sedge_freed', text: 'With Mags here, Sedge\'s clasp goes dark.' } }
  });
  RPG.k24Add('armyBeats', {
    ab_marketgate: { intro: 'ch5_gate', win: 'ch5_gate_won', lose: null,
      turn: { 1: ['ewan', 'Works squads to the gate. Supply behind them.'], 3: ['corve', 'Behold, my lovely ink... Hm? Not now?'],
        5: ['odrec', 'Hold the line. Nobody leaves.'], 8: ['hedda', 'The gate cracks! Now the banner!'] },
      power: ['mags', 'Feet wet, heads up!'],
      foeDown: ['clasper', 'The clasp... it stopped. Can I go home?'],
      hint: ['ewan', 'Break the gate first. The banner sits behind it, out of reach.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
