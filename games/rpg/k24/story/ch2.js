// Pip Knights24 ch2 story (K3): The Drowned Gate. Mist Fen (B: 3 fog zones that clear as the seed glows) and Ringmoot Ruin.
// Seats: Tansy (job: 3 fish spots in the eel zone), Rook (duel), Ewan (story). Bosses: Mire Wyrm (mid), Gate Hulk (end).
// Also Sir Gloamwell, the night guest (crypt on the Fen Edge, 20:00-04:00 by the phone clock, from c2_done).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch2: { title: 'The Drowned Gate', lv: [5, 9], start: 'ch2_open', boards: ['b_mistfen', 'b_ringmoot'], end: 'c2_done',
    scenes: ['ch2_open', 'ch2_camp', 'ch2_tansy_join', 'ch2_rook', 'ch2_rook_won', 'ch2_fog2', 'ch2_wyrm', 'ch2_fog3', 'ch2_gate', 'ch2_ruin', 'ch2_hulk', 'ch2_oak', 'ch2_ink', 'ch2_end'],
    seats: ['tansy', 'rook', 'ewan'], bosses: ['mirewyrm', 'gatehulk'], duels: ['du_rook'], dungeon: 'd_ringmootruin',
    beats: ['The fog lifts only where the seed glows.', 'A camp of burned-out families.', 'A thief wants the seed.', 'The drowned gate, and the split oak.'] } });
  RPG.k24Add('jobs', { j_tansyfish: { name: 'Feed the camp', client: 'tansy', text: 'Three fish spots in the eel zone. Bring what they give.',
    need: { flags: ['c2_fish1', 'c2_fish2', 'c2_fish3'] }, reward: { gold: 60, items: ['fenbread'] }, scene: 'ch2_tansy_join' } });

  RPG.k24Add('scenes', {
    ch2_open: S('Chapter 2: The Drowned Gate', 'mistfen', [
      ['say', 'The Mist Fen. Fog so thick you can taste it.'],
      ['hedda', 'Gran\'s map says the castle is three fogs in.'],
      ['aled', 'I can\'t see my own feet.'],
      ['say', 'The seed glows. Where the light falls, the fog draws back.'],
      ['hedda', 'It\'s making a path. For us. Clever seed.', 'smile'],
      ['say', 'The first fog clears.']], { flags: ['c2_fen1'], then: { board: 'b_mistfen' } }, { cut: 'fogpath' }),
    ch2_camp: S('A hungry camp', 'mistfen', [
      ['say', 'Tents in the reeds. Families from burned towns. Low Ferry folk too.'],
      ['tansy', 'Eat first. Then panic. Sit down, all of you.', 'flat'],
      ['tansy', 'Oh! New faces. You look like you skipped lunch. And breakfast.'],
      ['aled', 'We\'re looking for a castle.'],
      ['tansy', 'And I\'m looking for fish. Forty mouths, no supper.'],
      ['tansy', 'Three fish spots in the eel zone. Fill my pot, and I\'ll follow you anywhere.'],
      ['hedda', 'Look. The seed is glowing at her.', 'open']], { then: { board: 'b_mistfen' } }),
    ch2_tansy_join: S('Soup for forty', 'mistfen', [
      ['say', 'The pot bubbles. Forty bowls. Forty smiles.'],
      ['tansy', 'There. Nobody panics on a full belly.', 'smile'],
      ['tansy', 'That seed of yours. It hums when I stir.'],
      ['hedda', 'It counts people who could keep a free oath.'],
      ['tansy', 'Then count me, love. Someone has to feed your knights.', 'smile'],
      ['say', 'Tansy joins! Seat 3.']], { seats: ['tansy'], flags: ['job_j_tansyfish'] }),
    ch2_rook: S('Quick hands', 'mistfen', [
      ['say', 'A blur. The seed is gone from Aled\'s belt.'],
      ['rook', 'Nice seed. Shame if someone borrowed it.', 'smile'],
      ['say', 'A grinning thief in a big hat. A grey plume sticks out of it.'],
      ['aled', 'That\'s Brask\'s plume! You were in the reeds!'],
      ['rook', 'Borrowed. Not stolen. Big difference.'],
      ['hedda', 'Give it back, or I name a rune after you. A rude one.'],
      ['rook', 'Duel me for it, ferry boy. Fair and square.']], { then: { duel: 'du_rook' } }),
    ch2_rook_won: S('Mum is here', 'mistfen', [
      ['rook', 'Fine! Fine. You read me like a book.', 'sad'],
      ['say', 'He hands back the seed. It glows at him too.'],
      ['rook', '...Huh. It likes me. Nobody likes me. I steal spoons.'],
      ['tansy', 'ROOKWOOD PELL!', 'angry'],
      ['rook', 'MUM. Not in front of the ferry boy.', 'open'],
      ['tansy', 'Three years! Not one letter! Have you eaten?'],
      ['rook', '...No.'],
      ['tansy', 'Sit. Eat. Then you can follow the nice boy.', 'flat'],
      ['say', 'Rook joins! Seat 4. Tansy packs his lunch.']], { flags: ['c2_rook', 'du_rook'], seats: ['rook'] }),
    ch2_rook_late: S('The thieves\' alley', 'tallowmarket', [
      ['say', 'An alley in Tallowmarket. A big hat. A grey plume.'],
      ['rook', 'Ferry boy! I smelled my mum\'s soup on you.', 'smile'],
      ['rook', 'Rematch? I learned some new tricks. Watch my wink.'],
      ['say', 'From now on, some lines lie. A liar always shows a tic.']], { then: { duel: 'du_rook' } }),
    ch2_fog2: S('The second fog', 'mistfen', [
      ['say', 'The seed glows brighter. Three hearts in the camp warmed it.'],
      ['say', 'The second fog draws back. Something big moves in the water.'],
      ['hedda', 'That is not a log. Logs don\'t have teeth.']], { flags: ['c2_fen2'] }),
    ch2_wyrm: S('The Mire Wyrm', 'mistfen', [
      ['say', 'A long green wyrm rises, mud pouring off its scales.'],
      ['tansy', 'That thing ate my best fish trap!', 'angry'],
      ['aled', 'Then it owes you a fish trap. Pole up!']], { then: { boss: 'mirewyrm' } }),
    ch2_fog3: S('The last fog', 'mistfen', [
      ['say', 'The wyrm slinks away. The seed blazes.'],
      ['say', 'The last fog lifts. Towers. Broken walls. A gate, half under water.'],
      ['hedda', 'Ringmoot.', 'open'],
      ['aled', 'It\'s real. It\'s really real.']], { flags: ['c2_fen3'], then: { board: 'b_ringmoot' } }, { cut: 'ringmoot' }),
    ch2_gate: S('The gatehouse', 'ringmoot', [
      ['say', 'A gatehouse, dry above the flood. A tiny garden. A big old shield.'],
      ['ewan', 'Who goes there? Ringmoot is closed. Has been a hundred years.', 'flat'],
      ['aled', 'We brought something. It glows.'],
      ['say', 'The old man sees the seed. He sits down, hard.'],
      ['ewan', 'My grandad said this day would come. He said a lot of things.'],
      ['ewan', 'I\'m Ewan. The last squire\'s grandson. I keep the gate.'],
      ['ewan', 'And I\'m coming in with you. My grandad would want it.'],
      ['say', 'Ewan joins! Seat 2.']], { flags: ['c2_ewan'], seats: ['ewan'], then: { board: 'b_ringmoot' } }),
    ch2_ruin: S('The drowned hall', 'ringmoot', [
      ['ewan', 'The hall is past the gate. But the gate has a... guard.'],
      ['say', 'Stone and moss. Clasp runes hammered into its chest.'],
      ['ewan', 'The Clasp sent it years ago. To keep the gate shut.'],
      ['hedda', 'A Gate Hulk. Shut gates are its whole personality.'],
      ['ewan', 'Set your feet, lad. Like a table.']], { then: { boss: 'gatehulk' } }),
    ch2_hulk: S('The gate opens', 'ringmoot', [
      ['say', 'The Hulk\'s clasp cracks. It steps aside. It sits down, gently.'],
      ['say', 'The gate groans open. Water rushes out. The hall drains.']], { flags: ['c2_gate'], then: { scene: 'ch2_oak' } }),
    ch2_oak: S('The Round Oak', 'roundoak', [
      ['say', 'A great round table, grown round an oak knot. Split in two.'],
      ['say', '24 seats. Every one dark.'],
      ['say', 'The seed glows. Four seats glimmer, faint as stars.'],
      ['aled', 'Do I... sit someone down? Tell them?'],
      ['ewan', 'No, lad. It counts seats, not swords.', 'flat'],
      ['ewan', 'Nobody is told to sit. They choose. That\'s the oath.'],
      ['hedda', 'Then we ask. One by one. 24 times.'],
      ['say', 'The Seat Board opens. Every dark seat has one hint.']], { then: { scene: 'ch2_ink' } }, { cut: 'oaksplit' }),
    ch2_ink: S('Grandad\'s last day', 'ink', [
      ['say', 'A hundred years ago. A boy squire polishes an empty seat.'],
      ['oldsquire', 'Why does everyone go, Sir?'],
      ['say', 'A knight in a dark cloak looks at seat 24. Then at the boy.'],
      ['say', '"They go home to the ones they love. That is allowed, lad."'],
      ['say', '"Keep the gate. Someone will come back."'],
      ['ewan', '...He waited his whole life. So did I.', 'sad']], {}, { cut: 'ink' }),
    ch2_end: S('A tent in the hall', 'roundoak', [
      ['say', 'Tansy\'s camp moves in. One tent. One fire. A lot of fog.'],
      ['tansy', 'It\'s damp, it\'s cold, it\'s ours. Soup\'s on.'],
      ['ewan', 'The old bell tower stands. But the bell has no tongue.'],
      ['ewan', 'Grandad said the tongue went down to the cellar. Wet down there.'],
      ['hedda', 'A castle with no bell, no smith and no bridge. Busy days.'],
      ['say', 'Ringmoot, stage 0: Ruin. End of Chapter 2.']], { flags: ['c2_done'], then: { board: 'b_ringmoot' } }),
    guest_gloamwell: S('Good evening', 'crypt', [
      ['say', 'Night. An old crypt in the reeds. A candle burns.'],
      ['gloamwell', 'Good evening. For me it is always evening.', 'smile'],
      ['say', 'A tall knight in an old cloak. Very pale. Very polite.'],
      ['gloamwell', 'May I sit? ...I was asking the bench. Thank you, bench.'],
      ['aled', 'Are you... a vampire?'],
      ['gloamwell', 'A night knight. I drink beet soup. Mostly.'],
      ['gloamwell', 'That glow. The Round Oak. I sat at it once. Seat 24.', 'sad'],
      ['hedda', 'That was a hundred years ago!'],
      ['gloamwell', 'Yes. Sitting is hard to forget.'],
      ['gloamwell', 'Let a young one take my seat. I shall be your guest. By night.'],
      ['say', 'Sir Gloamwell joins as a guest. He is not one of the 24.']], { seats: ['gloamwell'] })
  });

  RPG.k24Add('talk', {
    t2_fogkid: { board: 'b_mistfen', stop: 'tansycamp', who: 'ferryfolk', lines: [['ferryfolk', 'The fog ate my shoe. Then it gave it back. Wet.']] },
    t2_fish: { board: 'b_mistfen', stop: 'tansycamp', who: 'tansy', gone: 'job_j_tansyfish', lines: [['tansy', 'Eel zone, love. Three spots. The eels bite, so bite back.']] },
    t2_seatboard: { board: 'b_ringmoot', stop: 'hall', who: 'ewan', when: 'c2_done', lines: [['ewan', 'Read the Seat Board, lad. Every dark seat gives a hint.']] },
    t2_cellar: { board: 'b_ringmoot', stop: 'court', who: 'ewan', when: 'c2_done', lines: [['ewan', 'The cellar floods at night. Grandad kept a chest down there.']] }
  });
  RPG.k24Add('bossLines', {
    mirewyrm: { intro: 'Hssss... warm thing... glowing thing...', low: 'Hss... too bright...', down: 'It slinks off into the deep water.' },
    gatehulk: { intro: 'GATE. SHUT.', low: 'GATE... TIRED.', down: 'Gate... open. Sit now.' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
