// Pip Knights24 ch6 story (K3): The Bind Mines. Main path (preview): the Mine Road (B), the Bind Mines dungeon,
// Foreman Harl (end boss, Nell's uncle; freed when Nell is in the party). Mid boss: the Rune Smelter (not in the preview).
// Seats: Nell (rescue in the mines), Anselm (after the Foreman), Horne (duel: spare him; strike = late path ch7),
// Wilda (back-visit: Copper Steps inn, give her the mine map), Sorrel (back-visit: Fen Edge, night only; late: castle garden).
// Duels: du_horne (pose tells), du_linnet2 (she drops her guard). The grey oak: the old seat 24, sold in the Long Quiet.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch6: { title: 'The Bind Mines', lv: [24, 29], start: 'ch6_open', boards: ['b_mineroad'], end: 'c6_done', open: 'v_done',
    scenes: ['ch6_open', 'ch6_horne', 'ch6_horne_won', 'ch6_spare', 'ch6_strike', 'ch6_mines', 'ch6_nell', 'ch6_greyoak', 'ch6_paper',
      'ch6_linnet', 'ch6_linnet_after', 'ch6_smelter', 'ch6_harl', 'ch6_harl_down', 'ch6_anselm', 'ch6_end', 'ch6_wilda', 'ch6_sorrel'],
    seats: ['nell', 'anselm', 'horne', 'wilda', 'sorrel'], bosses: ['runesmelter', 'claspforeman'], preview: { boss: 'claspforeman' },
    duels: ['du_horne', 'du_linnet2'], army: ['ab_mineroad'], dungeon: 'd_bindmines',
    beats: ['Miners carve Clasp runes in the dark.', 'The stone is grey oak: the old 24th seat.', 'Linnet sees the miners.',
      'Foreman Harl, Nell\'s uncle.'] } });

  RPG.k24Add('scenes', {
    ch6_open: S('Chapter 6: The Bind Mines', 'mineroad', [
      ['say', 'The Mine Road. Carts of grey stone roll north, day and night.'],
      ['say', 'Every miner wears a clasp. Nobody looks up.'],
      ['saffi', 'The ink says... this place is very sad. And soup.'],
      ['ewan', 'Odrec ran here. Corve said so.']], { then: { board: 'b_mineroad' } }),
    ch6_horne: S('Duel: Horne', 'mineroad', [
      ['say', 'A guard post. A captain stands as stiff as a fence post.'],
      ['horne', 'Halt! Orders are: nobody passes. Sir!', 'flat'],
      ['say', 'He says nothing before a move. Watch his body instead.'],
      ['say', 'Chin up. Heels click. The spear dips. Each pose is one move.']], { then: { duel: 'du_horne' } }),
    ch6_horne_won: S('What are my orders?', 'mineroad', [
      ['horne', 'I yield. Do as you will. Those are... my orders.', 'sad'],
      ['say', 'Spare him, or strike his clasp and drive him off? Neither loses him for good.']],
      { flags: ['du_horne'], then: { choice: [['Spare him', 'ch6_spare'], ['Strike him', 'ch6_strike']] } }),
    ch6_spare: S('By choice', 'mineroad', [
      ['aled', 'You can stand up. You can go anywhere.'],
      ['horne', 'Anywhere? Nobody ever said that. Not once.', 'open'],
      ['say', 'His clasp flickers. He takes it off himself. His hand shakes.'],
      ['horne', 'Yes, sir! I mean... no. By choice!', 'smile'],
      ['say', 'Horne joins! Seat 20. The Barracks: one more squad in battle.']], { seats: ['horne'], flags: ['c6_spare'] }),
    ch6_strike: S('Driven off', 'mineroad', [
      ['say', 'The clasp cracks. Horne stumbles back up the road.'],
      ['horne', 'I... owe you a yield. I will pay it.', 'sad']], { flags: ['c6_strike'] }),
    ch6_mines: S('Into the mines', 'bindmines', [
      ['say', 'The Bind Mines. Tunnels under tunnels. Tap, tap, tap in the dark.'],
      ['say', 'Under the tapping, one tap is different. Faster. Angry.'],
      ['hedda', 'Someone is digging OUT.']], { then: { board: 'b_mineroad' } }),
    ch6_nell: S('Door\'s where I say', 'bindmines', [
      ['say', 'A wall cracks. A girl with a pick pops through it.'],
      ['nell', 'Door\'s where I say it is.', 'flat'],
      ['nell', 'You\'re not Clasp. Good. I\'m Nell. They locked me up for no.'],
      ['nell', 'My uncle runs this mine. Harl. Clasp rune right on his chest.'],
      ['nell', 'He wasn\'t always like that. He hummed. He made bad jokes.'],
      ['aled', 'Come with us. We\'ll find him.'],
      ['nell', 'I\'ll hit the rune. Not him. Deal?'],
      ['say', 'Nell joins! Seat 18. The Mine Shaft: ore under the castle.']], { seats: ['nell'], flags: ['c6_nell'] }),
    ch6_greyoak: S('Grey oak', 'bindmines', [
      ['say', 'A cave full of grey stone. Hedda touches it. It is warm.'],
      ['hedda', 'This isn\'t stone. It\'s oak. Old, old oak, turned grey.', 'open'],
      ['ewan', 'Grandad said seat 24 went missing. In the fever year.'],
      ['hedda', 'Here it is. Odrec carves it into Clasp runes. Chains, from the empty seat.']], {}, { alt: { seat: 'gloamwell', scene: 'ch6_greyoak_g' } }),
    ch6_greyoak_g: S('Grey oak', 'bindmines', [
      ['say', 'A cave full of grey stone. Hedda touches it. It is warm.'],
      ['hedda', 'This isn\'t stone. It\'s oak. Old, old oak, turned grey.', 'open'],
      ['gloamwell', '...My seat.', 'sad'],
      ['gloamwell', 'Seat 24 of the old table. They broke it up and sold it.'],
      ['hedda', 'And Odrec carves it into Clasp runes. Chains, from the empty seat.'],
      ['gloamwell', 'Then we shall give it a better job. Good evening, old chair.']], {}),
    ch6_paper: S('Sold for bread', 'paper', [
      ['say', 'The fever year. The castle empty. A family with no food.'],
      ['say', 'They carry one grey seat to market. They sell it for bread.'],
      ['say', 'Nobody blames them. Bread is bread.'],
      ['say', 'A hundred years later, a marshal buys the stone. All of it.']], {}, { cut: 'paper' }),
    ch6_linnet: S('Duel: Linnet', 'bindmines', [
      ['say', 'In the deep cut, a rider watches the miners. Linnet.'],
      ['linnet', 'Those miners... Odrec said they chose this.', 'sad'],
      ['aled', 'Did they?'],
      ['linnet', 'En garde. I need to win something today.'],
      ['say', 'She shows her lines AND her poses now. Watch both.']], { then: { duel: 'du_linnet2' } }),
    ch6_linnet_after: S('She drops her guard', 'bindmines', [
      ['say', 'Mid-move, Linnet lowers her rapier.'],
      ['linnet', 'They did not choose. Did they?', 'sad'],
      ['say', 'She looks at the clasp on her own glove for a long time.'],
      ['linnet', 'Score: Linnet 2, Aled 0. ...I need to think.'],
      ['say', 'She walks away into the dark.']], { flags: ['c6_linnet2', 'du_linnet2'] }),
    ch6_smelter: S('The Rune Smelter', 'bindmines', [
      ['say', 'A furnace the size of a house, melting grey oak into rune metal.'],
      ['hedda', 'That\'s no forge. That\'s a monster with a chimney.']], { then: { boss: 'runesmelter' } }),
    ch6_harl: S('Foreman Harl', 'bindmines', [
      ['say', 'The foreman\'s hall. A big man with a rune hammer. A clasp on his chest.'],
      ['harl', 'Dig. Dig. Dig.', 'flat'],
      ['say', 'He hums an old mining song. He does not seem to know he is humming.']], { then: { boss: 'claspforeman' } },
      { alt: { hero: 'nell', scene: 'ch6_harl_nell' } }),
    ch6_harl_nell: S('Uncle under the rune', 'bindmines', [
      ['harl', 'Dig. Dig. Dig.', 'flat'],
      ['nell', 'Uncle Harl! Hold still, I\'m aiming for the rune!', 'angry'],
      ['harl', 'Dig. Dig. ...Nell? Mind my nose.'],
      ['say', 'With Nell here, every hit goes to the rune, not to him.']], { then: { boss: 'claspforeman' } }),
    ch6_harl_down: S('The mine goes quiet', 'bindmines', [
      ['say', 'The foreman\'s clasp cracks. Every clasp in the mine flickers.'],
      ['say', 'The tapping stops. A hundred miners look up.'],
      ['harl', '...Where am I? Why am I so dusty?', 'open']], { flags: ['c6_mines'] }, { alt: { hero: 'nell', scene: 'ch6_harl_freed' } }),
    ch6_harl_freed: S('Uncle Harl', 'bindmines', [
      ['say', 'The foreman\'s clasp cracks. Every clasp in the mine flickers.'],
      ['harl', 'Nell? Little Nell? You got so tall. And so ANGRY.', 'smile'],
      ['nell', 'You hummed the whole time, you big lump.', 'smile'],
      ['harl', 'Did I? Which song? The one about the mole?'],
      ['say', 'Harl is freed. He will keep the castle\'s Mine Shaft.']], { flags: ['c6_mines', 'c6_harlfreed'] }),
    ch6_anselm: S('Breathe', 'mineroad', [
      ['say', 'The sick camp. A monk sits with the miners. He has not slept in days.'],
      ['anselm', 'Breathe. Then again.', 'flat'],
      ['tansy', 'And EAT. Then again.'],
      ['anselm', 'Ah. A cook. The best kind of doctor.', 'smile'],
      ['anselm', 'They are free now. They need cure moss, and rest. Then I will come.'],
      ['say', 'He falls asleep mid-sentence. Then he wakes.'],
      ['anselm', '...and I will come. Yes. Anselm. Fen monk.'],
      ['say', 'Anselm joins! Seat 19. The Chapel: revive, cure, a calm rest.']], { seats: ['anselm'] }),
    ch6_end: S('A lead north', 'mineroad', [
      ['say', 'Carts roll south now. Free miners ride them home.'],
      ['anselm', 'The miners need cure moss. It glows at night in the reeds.'],
      ['ewan', 'And Odrec? Gone north again. To the castle, the miners say.'],
      ['hedda', 'Our castle.'],
      ['say', 'Ringmoot, stage 3: Hold, once 18 seats are lit. End of Chapter 6.']], { flags: ['c6_done'], then: { board: 'b_ringmoot' } }),
    ch6_wilda: S('The back room', 'coppersteps', [
      ['say', 'The inn\'s back room. Maps on every wall. A woman inside a map.'],
      ['wilda', 'That\'s not on the map. Yet.', 'smile'],
      ['wilda', 'Wilda. Map maker. I map what others hide.'],
      ['wilda', 'The Bind Mines! Nobody has mapped them. You have the mine map?'],
      ['say', 'You hand it over. She hugs it.'],
      ['wilda', 'Your castle. Which way is it? ...I will get lost there. I can tell.'],
      ['say', 'Wilda joins! Seat 21. The Map Room pins every open seat.']], { seats: ['wilda'], take: { mineMap: 1 } }),
    ch6_sorrel: S('Cure moss', 'fenedge', [
      ['say', 'Night on the Fen Edge. Moss glows blue in the reeds.'],
      ['sorrel', 'Shh. You\'ll scare the moss. Probably.'],
      ['say', 'A herbalist with thorn darts and a sharp grin.'],
      ['sorrel', 'For the miners? Then take it. Drink this too.'],
      ['aled', 'Is it poison?'],
      ['sorrel', 'Probably not poison.', 'smile'],
      ['say', 'Sorrel joins! Seat 17. The Apothecary: cures and Thorn runes.']], { seats: ['sorrel'] }, { alt: { seat: 'wyn', scene: 'ch6_sorrel_wyn' } }),
    ch6_sorrel_wyn: S('Fen sisters', 'fenedge', [
      ['say', 'Night on the Fen Edge. An arrow sign in the reeds: Wyn\'s mark.'],
      ['sorrel', 'Cover me, I\'m picking. Probably not poison.'],
      ['wyn', 'Covered.', 'smile'],
      ['sorrel', 'You found my sister! Then you found me. Fen rules.'],
      ['say', 'Sorrel joins! Seat 17.']], { seats: ['sorrel'] }),
    ch8_sorrel_garden: S('The castle garden', 'ringmoot', [
      ['sorrel', 'Herbs! Cures! Probably not poison!'],
      ['sorrel', 'Fine, I\'ll stay. Your garden needs me.'],
      ['say', 'Sorrel joins! Seat 17.']], { seats: ['sorrel'] })
  });
  RPG.k24Add('talk', {
    t6_miner: { board: 'b_mineroad', stop: 'sickcamp', who: 'sickminer', when: 'c6_mines', lines: [['sickminer', 'I can feel my hands again. They\'re cold. It\'s lovely.']] },
    t6_wilda: { board: 'b_mineroad', stop: 'sickcamp', who: 'nell', when: 'c6_mines', lines: [['nell', 'A map maker kept asking about our tunnels. Copper Steps inn.']] }
  });
  RPG.k24Add('bossLines', {
    runesmelter: { intro: 'ROAR of fire. Grey oak drips into rune moulds.', low: 'The furnace coughs. Sparks fly.', down: 'It cracks, and goes cold.' },
    claspforeman: { intro: 'Dig. Dig. Dig.', low: 'Dig... the mole... dug a hole...', down: 'Where... am I?',
      freed: { kin: 'nell', scene: 'ch6_harl_freed', text: 'With Nell here, the hits go to the rune, not to him.' } }
  });
  RPG.k24Add('armyBeats', {
    ab_mineroad: { intro: null, win: null, lose: null,
      turn: { 1: ['nell', 'Walk the cart to the far edge. Don\'t let them stop it.'], 4: ['wilda', 'Their plan shows two turns ahead. Look!'] },
      power: ['ewan', 'Together, now!'], foeDown: ['sickminer', 'Free! I\'m going home!'],
      hint: ['ewan', 'Scouts first. Then the cart moves.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
