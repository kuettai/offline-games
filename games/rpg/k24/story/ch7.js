// Pip Knights24 ch7 story (K3): Siege of Ringmoot. Main path (preview): the besieged castle board (b_ringmootsiege), the
// walls dungeon, Warden Hask (end boss, boss id 'kroll' in ids.js; cast rename). Mid boss: the Siege Tower (not in preview).
// A split-party leg: walls team and gate team (splits.sp_siege). Army battle: ab_siege (hold 12 turns), with the Hask duel
// inside it (du_hask; Tam in the party marks one more tell). Seats: Tam (back-visit after the siege: the Lost Flock on the
// Downs), Horne (late path: walks in at the gate), Iolo (also plays in the castle inn from c7_done).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var S = RPG.k24SK.S;
  RPG.k24Add('chapters', { ch7: { title: 'Siege of Ringmoot', lv: [29, 34], start: 'ch7_open', boards: ['b_ringmootsiege'], end: 'c7_done',
    scenes: ['ch7_open', 'ch7_march', 'ch7_split', 'ch7_walls', 'ch7_gate', 'ch7_tower', 'ch7_siege', 'ch7_hask', 'ch7_hask_won',
      'ch7_siege_won', 'ch7_horne_late', 'ch7_tam', 'ch7_sword', 'ch7_end'],
    seats: ['tam'], bosses: ['siegetower', 'kroll'], preview: { boss: 'kroll' }, duels: ['du_hask'], army: ['ab_siege'], dungeon: 'd_ringmootwalls',
    beats: ['Odrec\'s arrows crawl across the map.', 'Two teams: walls and gate.', 'Hold twelve turns.', 'The walls hold at dawn.'] } });
  RPG.k24Add('splits', { sp_siege: { chapter: 'ch7', at: 'ch7_split', rejoin: 'ch7_siege',
    groups: [{ name: 'Walls team', must: ['ewan'], size: 3, board: 'b_ringmootsiege', start: 'walls', goal: 'c7_walls' },
      { name: 'Gate team', must: ['aled'], size: 3, board: 'b_ringmootsiege', start: 'gate', goal: 'c7_gate' }] } });

  RPG.k24Add('scenes', {
    ch7_open: S('Chapter 7: Siege of Ringmoot', 'ringmoot', [
      ['say', 'Ringmoot. Towers, a dock, a garden. People everywhere.'],
      ['say', 'Then the bell rings. And rings. And rings.'],
      ['clem', 'THEY\'RE COMING! ALL OF THEM! I SAW IT MYSELF!', 'open']], { then: { scene: 'ch7_march' } }),
    ch7_march: S('The march', 'parchment', [
      ['say', 'On the war map, red Clasp ink crawls south. Arrow after arrow.'],
      ['say', 'Every arrow points at Ringmoot.'],
      ['ewan', 'Everything he has. My grandad never saw a siege. I\'ll tell him about this one.']],
      { then: { scene: 'ch7_split' } }, { cut: 'march' }),
    ch7_split: S('Walls and gate', 'ringmoot', [
      ['ewan', 'The walls need guards. The gate needs a ferry boy with a pole.'],
      ['aled', 'Two teams. We meet in the hall.'],
      ['say', 'Pick who goes with whom. Each team plays its own leg.']], { then: { split: 'sp_siege' } }),
    ch7_walls: S('On the walls', 'ringmoot', [
      ['say', 'Ladders on the walls. Clasp climbers. Ewan\'s team holds.'],
      ['ewan', 'Feet wider! Stand like a table!']], { flags: ['c7_walls'] }),
    ch7_gate: S('At the gate', 'ringmoot', [
      ['say', 'The gate shakes. Aled\'s team braces it.'],
      ['aled', 'Nobody gets through. Everyone stays aboard.']], { flags: ['c7_gate'] }),
    ch7_tower: S('The Siege Tower', 'ringmoot', [
      ['say', 'A wooden tower rolls up to the wall. Full of grey coats.'],
      ['hedda', 'Fire runes, everyone. That thing is very dry.']], { then: { boss: 'siegetower' } }),
    ch7_siege: S('Hold the walls', 'warroom', [
      ['say', 'The War Room. Every squad you have.'],
      ['ewan', 'Hold twelve turns. At dawn, they break. They always do.'],
      ['say', 'Warden Hask leads the hounds at the north wall. Stop him, and they stop.']], { then: { battle: 'ab_siege' } }),
    ch7_hask: S('Duel: Warden Hask', 'ringmoot', [
      ['hask', 'The walls fall today. Heel! ...Please heel?', 'angry'],
      ['say', 'His squad stops while you duel. The battle waits.'],
      ['say', 'Hask copies the Marshal: a helm tilt, then a Lunge.']], { then: { duel: 'du_hask' } }, { alt: { hero: 'tam', scene: 'ch7_hask_tam' } }),
    ch7_hask_tam: S('Wolves on the Downs', 'ringmoot', [
      ['hask', 'Shepherd! Move your sheep!', 'angry'],
      ['tam', 'They\'re moving. Behind me. Where you can\'t reach.', 'flat'],
      ['tam', '"Heel!" means he digs in, Aled. I\'ve watched him for years.'],
      ['say', 'His squad stops while you duel. The battle waits.']], { then: { duel: 'du_hask' } }),
    ch7_hask_won: S('Enough', 'ringmoot', [
      ['hask', 'Enough. I keep my hounds. You keep your walls.', 'sad'],
      ['say', 'Hask whistles. His hounds trot after him. Mostly.']], { flags: ['du_hask'], then: { boss: 'kroll' } }),
    ch7_siege_won: S('Dawn', 'ringmoot', [
      ['say', 'Dawn. The walls still stand. The grey coats fall back across the fen.'],
      ['say', 'A cheer from every tower.'],
      ['ewan', 'Told you. At dawn, they break.', 'smile'],
      ['hedda', 'You said that NOW. Not before.'],
      ['say', 'The fen pulls back. Green fields where the mud was.']], { flags: ['c7_siege'] }, { cut: 'dawn' }),
    ch7_horne_late: S('I owe you a yield', 'ringmoot', [
      ['say', 'A squad at the gate, white flags up. Horne leads them.'],
      ['horne', 'I owe you a yield. Here it is. With my squad. By choice!', 'smile'],
      ['say', 'Horne joins! Seat 20.']], { seats: ['horne'] }),
    ch7_tam: S('Lost Flock', 'milldowns', [
      ['say', 'The Downs. Sheep everywhere. A huge man counts them out loud.'],
      ['tam', 'Three hundred and four... three hundred and five...', 'flat'],
      ['tam', 'The siege scared them all the way south. Nobody gets left in the field.'],
      ['aled', 'Your flock can graze at the castle. The fen is fields now.'],
      ['tam', '...All of them?'],
      ['aled', 'All of them. And you.'],
      ['tam', 'Then I count you too. One.', 'smile'],
      ['say', 'Tam joins! Seat 22. The Watch Wall: more defence on the walls.']], { seats: ['tam'] }, { alt: { seat: 'ewan', scene: 'ch7_tam_ewan' } }),
    ch7_tam_ewan: S('Lost Flock', 'milldowns', [
      ['say', 'The Downs. Sheep everywhere. A huge man counts them out loud.'],
      ['tam', 'Three hundred and four... three hundred and five...', 'flat'],
      ['ewan', 'Duck, lad! There\'s a branch!'],
      ['tam', 'Grandad, I\'m taller than the tree. Ducking IS my life.'],
      ['aled', 'Your flock can graze at the castle. The fen is fields now.'],
      ['tam', 'Then I count you all. One, two, three...', 'smile'],
      ['say', 'Tam joins! Seat 22.']], { seats: ['tam'] }),
    ch7_sword: S('Odrec as a boy', 'ink', [
      ['swordmaster', 'I taught a boy at this crossroads. Long ago.'],
      ['say', 'Ink wash. A thin boy, a wooden sword, a town of empty houses.'],
      ['say', 'Everyone he loved went away in the fever year. Nobody said goodbye.'],
      ['swordmaster', 'He swore nobody would leave him again. Ever.'],
      ['swordmaster', 'Watch his helm in a duel. A tilt, then a Lunge. He never changed.']], {}, { cut: 'ink' }),
    ch7_end: S('Restored', 'ringmoot', [
      ['say', 'Every tower roofed. The moat clear. Leaves on the Round Oak.'],
      ['saffi', 'The ink says the Heart Knot is waking. It wants all 24.'],
      ['say', 'Ringmoot, stage 4: Restored, once 20 seats are lit. End of Chapter 7.']], { flags: ['c7_done'], then: { board: 'b_northroad' } })
  });
  RPG.k24Add('talk', {
    t7_kit: { board: 'b_ringmoot', stop: 'courtyard', who: 'kit', when: 'c7_siege', lines: [['kit', 'Sheep everywhere on the Downs! A big man asks for the castle.']] },
    t7_inn: { board: 'b_ringmoot', stop: 'inn', who: 'innkeep', when: 'c7_done', lines: [['innkeep', 'That bard plays here now. Pay his debt, and he stays.']] },
    t7_wyn: { board: 'b_coppersteps', stop: 'inn', who: 'innkeep', when: 'c7_siege', lines: [['innkeep', 'A quiet hunter came up from the burnt Stilt Houses. Sits by my fire.']] }
  });
  RPG.k24Add('bossLines', {
    siegetower: { intro: 'CREAK. CREAK. Up the ladders!', low: 'It\'s on fire! It\'s on FIRE!', down: 'The tower tips over into the moat. Splash.' },
    kroll: { intro: 'Heel! All of you, HEEL!', low: 'Why are you all wagging?', down: 'Fine! Keep your walls!' }
  });
  RPG.k24Add('armyBeats', {
    ab_siege: { intro: 'ch7_siege', win: 'ch7_siege_won', lose: null, duel: { turn: 6, scene: 'ch7_hask' },
      turn: { 1: ['ewan', 'Hold the walls. Twelve turns. Every squad.'], 4: ['clem', 'RALLY! WHAT? Oh. RALLY!'],
        6: ['hask', 'North wall! Heel! ...Please?'], 10: ['tansy', 'Two more turns! Soup at dawn!'], 12: ['ewan', 'Dawn. Hold!'] },
      power: ['hedda', 'Stand close! Now!'], foeDown: ['clasper', 'I can stop? I can stop!'],
      hint: ['ewan', 'They push the gate on turn 5. Put your Foot there first.'] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
