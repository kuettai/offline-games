// Pip Knights24 night stops, fallen towns and back-visits (K4). Shapes: CONTRACT.md sec 4 (night, gone) and DESIGN 4b.1.
// Night: real phone clock (tune.nightFrom-nightTo, 15.11); the stop carries night: true on its board, this table names it.
// Gone: a place (or one stop) falls after a flag and stays a walkable ruin with a sign; its people move on (15.9).
// Back: a seat that waits on an OLD board after a later event, with all three hints (rumour, letter, Seat Board line).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;

  RPG.k24Add('night', {
    n_corvanecrypt: { board: 'b_fenedge', stop: 'crypt', seat: 'corvane', rumour: 'Only seen after dark.' },
    n_curemoss: { board: 'b_fenedge', stop: 'curemoss', seat: 'sorrel', rumour: 'The moss glows in the reeds at night.' },
    n_nightmarket: { board: 'b_tallowmarket', stop: 'nightmarket', seat: null, rumour: 'The alley market opens after dark.' }
  });

  RPG.k24Add('gone', {
    // ch1: the Clasp patrol burns the ferry house. Wat's new one is the Hammering stop (ch3).
    f_lowferry_burnt: { place: 'lowferry', board: 'b_lowferry', stop: 'ferryhouse', after: 'c1_brask', to: 'lowferry',
      sign: 'Burnt. Someone will build it again.', rumour: '' },
    // ch4 end: Clasp raiders burn Bramblewick. Bee (if not seated yet) takes her hives to the Smoke Hives by the mill.
    f_bramblewick: { place: 'bramblewick', after: 'c4_done', to: 'milldowns', toBoard: 'b_milldowns', toStop: 'smokehives',
      sign: 'Bramblewick burned. Bee took what hives she could to the Smoke Hives.', rumour: 'Bee went east with her hives, to the Smoke Hives.' },
    // ch7 siege: Reedwick on the causeway falls. Its pedlar moves up to the Copper Inn.
    f_reedwick: { place: 'reedwick', after: 'c7_siege', to: 'coppersteps', toBoard: 'b_coppersteps', toStop: 'inn',
      sign: 'Reedwick fell in the siege. The pedlar trades at the Copper Inn now.', rumour: 'The Reedwick pedlar sells at the Copper Inn now.' }
  });

  RPG.k24Add('back', {
    bv_wat: { seat: 'wat', after: 'c3_causeway', board: 'b_lowferry', stop: 'hammering', by: 'ottilie',
      rumour: 'I heard hammering down at Low Ferry ...', letter: 'The ferry house will stand again. Bring nails. W.', line: 'A hammer rings where your story began.' },
    bv_iolo: { seat: 'iolo', after: 'c5_done', board: 'b_milldowns', stop: 'feast', by: 'ferryfolk',
      rumour: 'A harper went to play the Millwhistle feast.', letter: 'Owe the feast 300 gold. Play for free once paid. I.', line: 'A harp plays at a mill that grinds for you now.' },
    bv_sorrel: { seat: 'sorrel', after: 'c6_mines', board: 'b_fenedge', stop: 'curemoss', by: 'anselm', night: true,
      rumour: 'Sorrel went to the Fen Edge for cure moss. It glows only at night.', letter: 'The miners need cure moss. It glows at night in the reeds. S.', line: 'Thorns and moss, at the fen\'s edge, under the moon.' },
    bv_wilda: { seat: 'wilda', after: 'c6_mines', board: 'b_coppersteps', stop: 'backroom', by: 'nell',
      rumour: 'A map maker asked for the mine map at the Copper Inn.', letter: 'I map what others hide. Bring me the mine map. W.', line: 'A map maker drinks where the smith first joined you.' },
    bv_tam: { seat: 'tam', after: 'c7_siege', board: 'b_milldowns', stop: 'lostflock', by: 'kit',
      rumour: 'Sheep everywhere on the Downs, and a big man with them.', letter: 'Sheep everywhere. Big man asking for the castle.', line: 'A shepherd waits where the wolves ran.' },
    bv_bee: { seat: 'bee', after: 'c4_done', board: 'b_milldowns', stop: 'smokehives', by: 'marta',
      rumour: 'Bee went east with her hives, to the Smoke Hives.', letter: 'My hives still burn. Will you come? B.', line: 'The bees still hum for a friend.' },
    bv_kit: { seat: 'kit', after: 'c4_done', board: 'b_ringmoot', stop: 'gate', by: 'ewan',
      rumour: 'A boy is waiting at the castle gate.', letter: '', line: 'A runner waits at your own gate.' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
