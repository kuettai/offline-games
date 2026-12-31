// Pip Knights24 ch4 story (K3): Millwhistle. Main path (preview): Millwhistle Downs (B: mill zone, hive zone, wolf zone),
// the Millrace dungeon, the Hound Pack boss (Warden Hask's hounds). Mid boss Mill Grinder is written too (not in the preview).
// Seats: Marta (item: the Lost Ledger), Dunstan (honour duel), Bee (choice: save the hives / chase the cart; late path ch5),
// Kit (surprise: the castle gate after c4_done). Duels: du_dunstan, du_linnet1 (she wins on points or loses; the story goes on).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch4: { title: 'Millwhistle', lv: [14, 19], start: 'ch4_open', boards: ['b_milldowns'], end: 'c4_done',
    scenes: ['ch4_open', 'ch4_marta', 'ch4_marta_join', 'ch4_dunstan', 'ch4_dunstan_won', 'ch4_choice', 'ch4_hives', 'ch4_cart',
      'ch4_linnet', 'ch4_linnet_after', 'ch4_millrace', 'ch4_grinder', 'ch4_hounds', 'ch4_hounds_down', 'ch4_end', 'ch4_kit'],
    seats: ['marta', 'dunstan', 'bee', 'kit'], bosses: ['millgrinder', 'houndpack'], preview: { boss: 'houndpack' },
    duels: ['du_dunstan', 'du_linnet1'], dungeon: 'd_millrace',
    beats: ['The mill grinds flour for the Clasp.', 'An honour duel at the crossroads.', 'Linnet arrives.', 'The hounds, and the hives.'] } });

  RPG.k24Add('scenes', {
    ch4_open: S('Chapter 4: Millwhistle', 'milldowns', [
      ['say', 'Millwhistle Downs. Green hills, a great mill, and its whistle.'],
      ['say', 'Every sack of flour goes north, on Clasp carts.'],
      ['tansy', 'All that flour, and the town eats nettle soup.', 'angry'],
      ['ewan', 'Free the mill, and the whole Downs eats.']], { then: { board: 'b_milldowns' } }),
    ch4_marta: S('A lost ledger', 'milldowns', [
      ['marta', 'For the record: I am not crying. It is flour.', 'sad'],
      ['say', 'A scribe in the mill house, ink to the elbows.'],
      ['marta', 'The Clasp hid the town ledger. Every debt, every name.'],
      ['marta', 'Without it, nobody knows who owns what. Somewhere in the mill zone.'],
      ['marta', 'My twin brother Wat would help. If he ever stopped measuring.'],
      ['marta', 'Last I heard, he was off rebuilding some ferry house.']], { flags: ['c4_marta'] },
      { alt: { seat: 'wat', scene: 'ch4_marta_twin' } }),
    ch4_marta_twin: S('A lost ledger', 'milldowns', [
      ['marta', 'For the record: I am not crying. It is flour.', 'sad'],
      ['say', 'A scribe in the mill house, ink to the elbows.'],
      ['marta', 'The Clasp hid the town ledger. Somewhere in the mill zone.'],
      ['wat', '...Marta?', 'open'],
      ['marta', 'Wat. You still can\'t spell "door".', 'flat'],
      ['wat', 'You still can\'t build one. Hello, sister.', 'smile'],
      ['say', 'Twins. Forty years of bickering. They hug anyway.']], { flags: ['c4_marta'] }),
    ch4_marta_join: S('For the record', 'milldowns', [
      ['marta', 'The ledger! You found it! Page one... yes. All here.', 'smile'],
      ['marta', 'Your castle. Does it have a library?'],
      ['ewan', 'It has a room full of wet books.'],
      ['marta', 'Then it has a library. For the record, I\'m coming.'],
      ['say', 'Marta joins! Seat 9. The Library keeps the Duel Book.']], { seats: ['marta'], take: { lostLedger: 1 } }),
    ch4_dunstan: S('The crossroads', 'milldowns', [
      ['say', 'A crossroads. A knight in polished plate, polishing it more.'],
      ['dunstan', 'Halt! None pass the crossroads without an honour duel!', 'flat'],
      ['aled', 'We\'re not with the Clasp.'],
      ['dunstan', 'Then it is a FRIENDLY honour duel. Honour first. Lunch second.'],
      ['ewan', 'He shouts "For HONOUR" before he lunges. Watch for two.']], { then: { duel: 'du_dunstan' } }),
    ch4_dunstan_won: S('Honour served', 'milldowns', [
      ['dunstan', 'I yield, with honour! And now, lunch.', 'smile'],
      ['tansy', 'There\'s a whole sandwich in your elbow guard.'],
      ['dunstan', 'Emergency rations.'],
      ['dunstan', 'My brother holds a Clasp fort. Banwick. I seek him.', 'sad'],
      ['ewan', 'Banwick? The Banner Guard of the causeway?'],
      ['dunstan', 'Then I ride with you. One day he will come home.'],
      ['say', 'Dunstan joins! Seat 10. The Training Yard replays won duels.']], { seats: ['dunstan'], flags: ['du_dunstan'] }),
    ch4_choice: S('Smoke on the Downs', 'milldowns', [
      ['say', 'Two kinds of smoke. The hives are burning. A Clasp cart rolls away.'],
      ['bee', 'Shh. My bees. The wolves are coming for my bees.', 'sad'],
      ['tansy', 'And that cart is full of the town\'s flour!'],
      ['say', 'Save the hives, or chase the cart? Bee waits either way. Nobody is lost.']],
      { then: { choice: [['Save the hives', 'ch4_hives'], ['Chase the cart', 'ch4_cart']] } }),
    ch4_hives: S('Bee', 'milldowns', [
      ['say', 'The wolves run. The hives stand, smoking but safe.'],
      ['bee', 'They\'re listening. They say thank you.', 'smile'],
      ['bee', 'I\'ll name one after you. Bee Aled. He\'s very brave.'],
      ['say', 'Bee joins! Seat 11. The Farm makes honey and cheap salves.']], { seats: ['bee'], flags: ['c4_hives'] }),
    ch4_cart: S('The flour cart', 'milldowns', [
      ['say', 'The cart is stopped. The town gets its flour back.'],
      ['say', 'Behind you, the hive smoke drifts. Bee is gone.'],
      ['marta', 'She will write. Bees always find their friends.']], { flags: ['c4_cart'] }),
    ch5_bee_late: S('Smoke Hives', 'milldowns', [
      ['bee', 'You came. The wolves came back too.', 'sad'],
      ['bee', 'Shh. Ready? They\'re listening.']], { then: { fight: 'milldowns_g_wolves' } }),
    ch5_bee_late_won: S('Bee', 'milldowns', [
      ['bee', 'Safe. All of them. I knew you would come.', 'smile'],
      ['say', 'Bee joins! Seat 11.']], { seats: ['bee'], flags: ['c5_beewolves'] }),
    ch4_linnet: S('Linnet', 'milldowns', [
      ['say', 'Hoofbeats. A rider in a long split coat. A rapier, held flat.'],
      ['say', 'One Clasp rune glows on her glove.'],
      ['linnet', 'You are the fen rabble? I am Linnet. The Marshal\'s ward.', 'flat'],
      ['linnet', 'He says you fight dirty. Let us see. En garde.'],
      ['hedda', 'She\'s fast, little brother. Win by points, or lose by them.']], { then: { duel: 'du_linnet1' } }, { cut: 'linnet' }),
    ch4_linnet_after: S('Score: one', 'milldowns', [
      ['linnet', 'You fight fair. How odd.', 'open'],
      ['say', 'She writes in a tiny notebook. She snaps it shut.'],
      ['linnet', 'He said you were rabble. He was wrong once. Interesting.'],
      ['say', 'She rides north.'],
      ['aled', 'She keeps score.'],
      ['tansy', 'She keeps a NOTEBOOK. Feed that girl.']], { flags: ['c4_linnet1'] }),
    ch4_millrace: S('Under the wheel', 'millrace', [
      ['marta', 'The ledger has a riddle: "Below the wheel, the water knows."'],
      ['say', 'A hidden door under the mill wheel. The Millrace.'],
      ['ewan', 'A door. Badly built. Clasp work.']], { then: { board: 'b_milldowns' } }),
    ch4_grinder: S('The Mill Grinder', 'millrace', [
      ['say', 'A mill machine, jammed with Clasp runes. It grinds stone, iron, anything.'],
      ['hedda', 'Poor thing. Break the runes, not the wheel.']], { then: { boss: 'millgrinder' } }),
    ch4_hounds: S('The Hound Pack', 'milldowns', [
      ['say', 'Barking. Twenty hounds in Clasp collars. A gruff man with a whip.'],
      ['hask', 'Heel! ...Please heel?', 'angry'],
      ['say', 'The hounds ignore him. They want the party.'],
      ['hask', 'Warden Hask. These are my hounds. Leave the mill to the Marshal.'],
      ['aled', 'The mill is the town\'s. Call them off.'],
      ['hask', 'I would. They never listen.']], { then: { boss: 'houndpack' } }),
    ch4_hounds_down: S('Hounds love honey', 'milldowns', [
      ['say', 'The hounds flop down, tongues out, tails wagging at Aled.'],
      ['hask', 'Traitors. All of you.', 'sad'],
      ['hask', 'My hounds like everyone better than me.'],
      ['say', 'Hask retreats north. Millwhistle is free.']], { flags: ['c4_free'] }, { alt: { seat: 'bee', scene: 'ch4_hounds_bee' } }),
    ch4_hounds_bee: S('Hounds love honey', 'milldowns', [
      ['say', 'The hounds flop down, tongues out, tails wagging.'],
      ['bee', 'Who\'s a good hound? Honey for you. And you.', 'smile'],
      ['hask', 'Traitors. All of you.', 'sad'],
      ['hask', '...Is that clover honey?'],
      ['say', 'Hask retreats north. Two hounds stay with Bee.']], { flags: ['c4_free'] }),
    ch4_end: S('The mill turns for the town', 'milldowns', [
      ['say', 'The great mill turns. The whistle blows. Bread for every house.'],
      ['tansy', 'A feast! Eat first, then panic. No panic today!'],
      ['say', 'Ringmoot, stage 2: Keep, once 10 seats are lit. End of Chapter 4.']], { flags: ['c4_done'], then: { board: 'b_ringmoot' } }),
    ch4_kit: S('Fast feet', 'ringmoot', [
      ['say', 'The castle gate. A small boy with a satchel and a red sock scarf.'],
      ['kit', 'Message for Aled! Already done!', 'smile'],
      ['aled', 'What message?'],
      ['kit', 'That I\'m here! Grandad lives in your tower. Clem!'],
      ['clem', 'KIT? KIT! YOU GOT TALLER! OR I GOT SHORTER!'],
      ['kit', 'I can run letters to every town. I\'m fastest. Ask anyone.'],
      ['say', 'Kit joins! Seat 12. The Post Room opens: letters and jobs.']], { seats: ['kit'] })
  });
  RPG.k24Add('talk', {
    t4_whistle: { board: 'b_milldowns', stop: 'millhouse', who: 'miller', gone: 'c4_done', lines: [['miller', 'The whistle used to mean lunch. Now it means "work harder".']] },
    t4_feast: { board: 'b_milldowns', stop: 'feast', who: 'feastcook', when: 'c5_done', lines: [['feastcook', 'The bard ate for three and paid for none. 300 gold.']] },
    t4_sword: { board: 'b_milldowns', stop: 'crossroads', who: 'swordmaster', when: 'c7_siege',
      lines: [['swordmaster', 'I taught a boy here once. Odrec. He cried at every goodbye.'],
        ['swordmaster', 'Watch his helm when he duels. A tilt, then the Lunge.']] }
  });
  RPG.k24Add('bossLines', {
    millgrinder: { intro: 'GRIND. GRIND. GRIND.', low: 'Grind... grnd...', down: 'The wheel stops. Then it turns, slowly, for the town.' },
    houndpack: { intro: 'Heel! HEEL! ...Please?', low: 'They\'re enjoying this. Why are they enjoying this?', down: 'Fine! Keep your mill!',
      freed: { kin: 'bee', flag: 'c4_hives', text: 'Honey on the wind. The hounds sit down and wag.' } }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
