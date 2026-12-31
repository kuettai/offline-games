// Pip Knights24 Void story (K3), version D "the Escape" (DESIGN 15.14): after the first big win (ab_marketgate, ch5) Odrec
// flees; his rune-mage Corve casts the Void on the party. Inside, the halftone world (board b_void, dungeon d_voidedge,
// Paper / Ink rounds) has to be walked out of; Corve is fought at the Void's edge. Saffi, Corve's big sister (cast), guides
// them by voice and waits where the colour comes back: seat 23. Reward: Ink Sight (shows hidden stops) and a lead north.
// The cast hooks: Saffi in the party = Corve's tells shown; Corve keeps Hedda's mother's rune book until the ending.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { void: { title: 'The Void', lv: [22, 25], start: 'v_open', boards: ['b_void'], end: 'v_done', open: 'v_enter',
    scenes: ['v_open', 'v_voice', 'v_friends', 'v_paperink', 'v_edge', 'v_corve', 'v_corve_down', 'v_wake'],
    seats: ['saffi'], bosses: ['corve'], dungeon: 'd_voidedge', style: 'halftone',
    beats: ['The world falls into grey tiles.', 'A voice in the ink.', 'Paper and Ink.', 'Corve at the edge.', 'Colour comes back.'] } });

  RPG.k24Add('scenes', {
    v_open: S('The Void', 'void', [
      ['say', 'White paper. Black dots. No colour anywhere.'],
      ['aled', 'Hedda? Ewan? ...Anyone?', 'open'],
      ['say', 'Only Aled\'s scarf is still red.'],
      ['say', 'Far off, dots drift like snow. A shape of dots moves. Then another.']], { then: { board: 'b_void' } }, { style: 'halftone' }),
    v_voice: S('A voice in the ink', 'void', [
      ['say', 'A voice from everywhere. Warm. A little spooky.'],
      ['saffi', 'Hello, ferry boy. Don\'t panic. Panic is very grey.'],
      ['aled', 'Who are you?'],
      ['saffi', 'Saffi. Ink witch. That silly Void is my little brother\'s.'],
      ['saffi', 'I taught him his first rune. He still draws circles wonky.'],
      ['saffi', 'Walk to the edge. Find your friends on the way. I\'ll wait where the colour is.']], {}, { style: 'halftone' }),
    v_friends: S('Dot shapes', 'void', [
      ['say', 'Two dot shapes by a still mill. They turn. They have faces.'],
      ['hedda', 'Little brother! I\'m all DOTS!', 'open'],
      ['ewan', 'My grandad said... no. Grandad never said anything about this.'],
      ['saffi', 'Good. Three is enough to walk. Find the rest at the edge.']], { flags: ['v_friends'] }, { style: 'halftone' }),
    v_paperink: S('Paper and Ink', 'void', [
      ['saffi', 'Listen. Every round is Paper or Ink. It flips every two rounds.'],
      ['saffi', 'Ink foes hate Paper rounds. Paper foes hate Ink rounds.'],
      ['saffi', 'The big icon shows what\'s next. Nothing is a surprise here.'],
      ['hedda', 'A Lamp rune flips it at once. Once a fight each.']], {}, { style: 'halftone' }),
    v_edge: S('The Grey Gate', 'void', [
      ['say', 'The edge of the Void. A gate of grey tiles. A man in ink robes.'],
      ['corve', 'Behold! For I am Corve, master of the endless...', 'smile'],
      ['saffi', 'Corvey. You drew that circle wonky. Again.'],
      ['corve', 'SAFFI?! Not now! I am being grand!', 'open'],
      ['hedda', 'And you have Mum\'s book in your sleeve. I can see it.'],
      ['corve', 'It is a very roomy sleeve. Not now, Hedda!'],
      ['corve', 'The Marshal needs time. You shall stay. Forever. Probably.']], { then: { scene: 'v_corve' } }, { style: 'halftone' }),
    v_corve: S('Corve', 'void', [
      ['corve', 'Behold, the Void Knot! Behold...! Hm? You\'re attacking already?']], { then: { boss: 'corve' } }, { style: 'halftone' }),
    v_corve_down: S('The knot slips', 'void', [
      ['say', 'Corve\'s Void Knot slips. The grey tiles start to fly back up.'],
      ['corve', 'My knot! My lovely knot!', 'sad'],
      ['saffi', 'Go home, Corvey. Tell the Marshal he ran away from children.'],
      ['corve', 'He is NOT running. He is... going north. To the mines. Oh no.'],
      ['corve', 'Forget I said that!'],
      ['say', 'Corve vanishes in a puff of ink. He keeps the book.']], { flags: ['v_mines'], then: { scene: 'v_wake' } }, { style: 'halftone' }),
    v_wake: S('Colour comes back', 'gullrocks', [
      ['say', 'Colour floods back. Blue sea. Grey rocks. Gulls, very loud.'],
      ['say', 'The whole party lies on the Gull Rocks, blinking.'],
      ['saffi', 'Welcome back. You look lovely in colour.', 'smile'],
      ['say', 'A woman with ink to her wrists and a sunny grin.'],
      ['saffi', 'The ink says... soup. It always says soup.'],
      ['aled', 'Thank you. You got us out.'],
      ['saffi', 'My brother put you in. Our family owes you a seat. Mine.'],
      ['say', 'Aled\'s Heartwood learns Ink Sight: hidden stops show on every board.'],
      ['say', 'Saffi joins! Seat 23. The Star Loft opens rune ranks 3 and 4.'],
      ['ewan', 'And Odrec went to the Bind Mines. Corve said so. Loudly.']], { seats: ['saffi'], flags: ['v_done'], items: ['inksight'], then: { board: 'b_mineroad' } })
  });
  RPG.k24Add('bossLines', {
    corve: { intro: 'Behold! ...Behold? Everyone is looking? Good. BEHOLD!', low: 'This is not how the speech goes!',
      down: 'Fine! You may leave! I was going to let you anyway!',
      freed: { kin: 'saffi', text: 'With Saffi in the party, Corve\'s next move shows on every turn.' } }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
