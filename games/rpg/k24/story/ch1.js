// Pip Knights24 ch1 story (K3): Seed in the Mud. Low Ferry (A) and the Fen Edge (B: reed zone, eel zone). Lv 1-5.
// Aled poles the ferry; a Clasp patrol burns the ferry house; the Brask duel (tutorial); the seed in the mud; Hedda (seat 1);
// the Bog Warden. Tables: chapters, scenes, talk ({ board, stop, who, when, gone, lines }), bossLines ({ intro, low, down }).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch1: { title: 'Seed in the Mud', lv: [1, 5], start: 'ch1_open', boards: ['b_lowferry', 'b_fenedge'], end: 'c1_done',
    scenes: ['ch1_open', 'ch1_paper', 'ch1_patrol', 'ch1_brask', 'ch1_brask_won', 'ch1_eeltrap', 'ch1_seed', 'ch1_fire', 'ch1_warden', 'ch1_end'],
    seats: ['hedda'], bosses: ['bogwarden'], duels: ['du_brask'],
    beats: ['The ferry house burns.', 'A seed in the mud, still warm.', 'Hedda knows what it is.', 'The Bog Warden comes for it.'] } });

  RPG.k24Add('scenes', {
    ch1_open: S('Chapter 1: Seed in the Mud', 'lowferry', [
      ['say', 'Brindmarch. A land of free towns, a river, a fen.'],
      ['say', 'Low Ferry. One rope, one raft, one boy.'],
      ['aled', 'Everyone aboard? Then we go!', 'smile'],
      ['ferryfolk', 'Mind the pole, Aled. You splashed the goat.'],
      ['aled', 'Sorry, goat. Seven trips today. A good day.', 'smile'],
      ['ferryfolk', 'Smoke up north again. The Marshal\'s men.'],
      ['aled', 'They never come this far. Too much mud.'],
      ['say', 'Far off, a bell that is not there rings once.']], { flags: ['c1_start'], then: { scene: 'ch1_paper' } }),
    ch1_paper: S('A hundred years ago', 'paper', [
      ['say', 'A hundred years ago, 24 knights sat round a living oak.'],
      ['say', 'A smith, a cook, a bard, a farmer, a sailor...'],
      ['say', 'The oath was simple.'],
      ['say', '"I sit by choice, and I may stand by choice."'],
      ['say', 'Then came a fever year. One by one, they went home.'],
      ['say', 'The fen rose. The castle sank. People call it the Long Quiet.'],
      ['say', 'The oak\'s last seed was lost in the mud.']], { then: { board: 'b_lowferry' } }, { cut: 'paper' }),
    ch1_patrol: S('The patrol', 'lowferry', [
      ['say', 'Boots on the jetty. Grey coats. Glowing clasps on every chest.'],
      ['brask', 'Low Ferry! By order of Marshal Odrec, you join his order.', 'flat'],
      ['ferryfolk', 'We are a ferry. We do not join things.'],
      ['brask', 'Then the ferry house goes. Torches!', 'angry'],
      ['say', 'The ferry house burns. The ferry folk run for the reeds.'],
      ['aled', 'That was my dad\'s house!', 'angry'],
      ['say', 'Something in the reeds snatches the plume off Brask\'s helmet.'],
      ['brask', 'MY PLUME! Thief! ...You, boy. You saw nothing.'],
      ['aled', 'I saw you burn a house. Put the torch down.', 'flat'],
      ['brask', 'A ferry boy wants a duel? Ha! Fine. Duel me.']], { then: { scene: 'ch1_brask' } }),
    ch1_brask: S('Duel: Sgt Brask', 'lowferry', [
      ['say', 'A duel is three moves. Cut, Guard, Lunge.'],
      ['say', 'Cut beats Lunge. Guard beats Cut. Lunge beats Guard.'],
      ['say', 'Listen. Every foe says a line before each move.'],
      ['say', 'A line always means the same move. Every time.'],
      ['brask', 'Steady, steady...', 'flat'],
      ['say', 'First to lose all their Grit yields. Nobody dies in a duel.']], { then: { duel: 'du_brask' } }),
    ch1_brask_won: S('A fair yield', 'lowferry', [
      ['brask', 'I yield! ...Me again, next time.', 'sad'],
      ['aled', 'Go home, Sergeant.'],
      ['brask', 'I can\'t. The clasp won\'t let me. Only orders.', 'sad'],
      ['say', 'The clasp on his chest glows. He marches off, stiff as a post.'],
      ['ferryfolk', 'Aled! The eel traps! The thieves took them into the reeds!'],
      ['aled', 'The eels feed half the village. I\'ll get them.']], { flags: ['c1_brask', 'du_brask'] }),   // KI fix round 1: stay on Low Ferry; the Reed Bank (eel trap, seed) is next
    ch1_eeltrap: S('The eel trap', 'fenedge', [
      ['say', 'The reed bank, where Low Ferry meets the Fen Edge. Reeds taller than a man.'],
      ['say', 'The last trap is stuck deep in the mud.'],
      ['aled', 'Hnnng! Come on, trap...'],
      ['say', 'The trap comes up. And something else. Something round.'],
      ['say', 'A carved oak knot. Black with mud. Warm as bread.']], { then: { scene: 'ch1_seed' } }, { cut: 'seedglow' }),
    ch1_seed: S('Seed in the mud', 'fenedge', [
      ['say', 'The knot glows. Green and gold, like sun through leaves.'],
      ['aled', 'It\'s... warm. Is it alive?', 'open'],
      ['hedda', 'Don\'t drop it! Hold still. It only stings a bit.', 'open'],
      ['say', 'A woman in a wide hat full of tools wades out of the reeds.'],
      ['hedda', 'I followed that glow for three miles. Look at the bark.'],
      ['hedda', 'That is the Heartwood. The last seed of the Round Oak.', 'flat'],
      ['aled', 'The oak from the old stories? The 24 knights?'],
      ['hedda', 'My family kept its rune lore. I\'m Hedda. Rune carver.', 'smile'],
      ['hedda', 'And you, ferry boy, just pulled a legend out of an eel trap.'],
      ['aled', 'I\'m Aled. Everyone aboard? Then... we go somewhere?', 'smile'],
      ['say', 'Hedda joins! Seat 1 of 24. The Heartwood rune is Aled\'s.']], { flags: ['c1_seed'], seats: ['hedda'], then: { board: 'b_fenedge' } }),
    ch1_fire: S('First friends', 'fenedge', [
      ['say', 'Night by the fen. A small fire. Frogs.'],
      ['hedda', 'The seed glows near people who could keep a free oath.'],
      ['hedda', 'It glowed for me. It glows for you. It counts them.'],
      ['aled', 'Counts them for what?'],
      ['hedda', 'For a table. 24 seats. Sunk somewhere in the Mist Fen.'],
      ['say', 'Hedda carves a tiny ferry into the seed\'s bark.'],
      ['hedda', 'There. So it knows you, little brother.', 'smile'],
      ['aled', 'Little brother?'],
      ['hedda', 'I just decided. Don\'t argue with a woman with a knife.', 'smile']], {}),
    ch1_warden: S('The Bog Warden', 'fenedge', [
      ['say', 'The mud bubbles. A shape rises in plate armour, dripping.'],
      ['say', 'A Clasp sergeant, sunk to the waist, bound to guard the fen.'],
      ['hedda', 'A Bog Warden. The clasp keeps him here, years and years.'],
      ['aled', 'He wants the seed.'],
      ['hedda', 'Then he can ask nicely. He won\'t. Ready your pole!']], { then: { boss: 'bogwarden' } }),
    ch1_end: S('Where the map points', 'lowferry', [
      ['say', 'The Bog Warden sinks. His clasp cracks. He sighs, and sleeps.'],
      ['say', 'Low Ferry is ash. The ferry folk sit on the jetty.'],
      ['ferryfolk', 'Where do we go now, Aled?', 'sad'],
      ['hedda', 'Here. My gran\'s old map. A castle in the Mist Fen.'],
      ['hedda', 'Ringmoot. Sunk a hundred years. The table is there.'],
      ['aled', 'Then we go. All of us. Everyone aboard.', 'flat'],
      ['say', 'End of Chapter 1.']], { flags: ['c1_done'], then: { board: 'b_mistfen' } })
  });

  RPG.k24Add('talk', {
    t1_goat: { board: 'b_lowferry', stop: 'landing', who: 'ferryfolk', gone: 'c1_brask', lines: [['ferryfolk', 'The goat wants a refund. Tell the goat no.']] },
    t1_smoke: { board: 'b_lowferry', stop: 'ferryhouse', who: 'ferryfolk', gone: 'c1_brask', lines: [['ferryfolk', 'They say the Clasp can\'t say no. Not ever. Brr.']] },
    t1_ash: { board: 'b_lowferry', stop: 'landing', who: 'ferryfolk', when: 'c1_brask', lines: [['ferryfolk', 'We\'ll stay till you\'re back. The river is still ours.']] },
    t1_reeds: { board: 'b_fenedge', stop: 'reedgate', who: 'ferryfolk', lines: [['ferryfolk', 'Eels in the eel zone bite. Reed rats just squeak.']] },
    t1_crypt: { board: 'b_fenedge', stop: 'reedgate', who: 'ferryfolk', when: 'c2_done',
      lines: [['ferryfolk', 'Lights in the old crypt. Only seen after dark.'], ['ferryfolk', 'A knight, they say. A polite one.']] },
    t1_deserters: { board: 'b_lowferry', stop: 'ferryhouse', who: 'deserters', when: 'c6_done', gives: { items: ['stone'] },
      lines: [['deserters', 'Our clasps broke when the Smelter blew. We ran.'], ['deserters', 'The mines cut grey oak. Old oak. Take this rune.']] }
  });
  RPG.k24Add('bossLines', {
    bogwarden: { intro: 'Seed... give... seed...', low: 'So... tired... of mud...', down: 'Thank you. I can sleep.' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
