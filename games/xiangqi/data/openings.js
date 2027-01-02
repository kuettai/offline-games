// Chinese Chess openings (the Openings page, openings.html): the lines and their 'why' steps. Data only.
// Design: offline-apps-design/new-ideas/xiangqi-openings/DESIGN.md. Logic that reads it: xiangqi-openings.js.
// Squares are ICCS: file a-i left to right from Red's side, rank 0 (Red's back row) to 9 (Black's back row).
// side: whose opening it is ('r' Red moves first, 'b' a Black defence). moves: the line from the start, Red first.
// steps: after move `at` (moves played), one sentence `say`; `lit` pieces ringed, `dots` points marked,
// arrows [from, to, kind]: 'hit' a piece it can take, 'guard' a piece it protects, 'path' a road it can use
// (or the move just played), 'look' a line it looks down. tests/logic-xiangqi-openings.test.js checks every line
// and every mark with the game's own rules (xiangqi.js).
(function (root) {
  'use strict';
  var OPENINGS = [
    // ---------- Red: you move first ----------
    { id: 'central-cannon', side: 'r', en: 'Central Cannon', zh: '中炮', alt: '當頭炮',
      tag: 'The most played first move.',
      moves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0'],
      steps: [
        { at: 1, say: 'The cannon moves to the middle file.', lit: ['e2'], arrows: [['h2', 'e2', 'path']] },
        { at: 1, say: 'It jumps your own soldier and hits the middle soldier.', lit: ['e2', 'e6'], dots: ['e3'], arrows: [['e2', 'e6', 'hit']] },
        { at: 1, say: 'Behind that soldier sits the general. Black must guard the middle.', lit: ['e9'], arrows: [['e6', 'e9', 'look']] },
        { at: 2, say: 'Black\u2019s horse jumps out to guard the middle soldier.', lit: ['g7', 'e6'], arrows: [['g7', 'e6', 'guard']] },
        { at: 3, say: 'Your horse comes out and guards your middle soldier.', lit: ['g2', 'e3'], arrows: [['g2', 'e3', 'guard']] },
        { at: 5, say: 'The chariot takes the open file. It already eyes Black\u2019s cannon.', lit: ['h0', 'h7'], arrows: [['h0', 'h7', 'hit']] }
      ] },
    { id: 'pawn', side: 'r', en: 'Pawn Opening', zh: '仙人指路', alt: 'Immortal Points the Way',
      tag: 'A quiet soldier step that asks Black to show a plan.',
      moves: ['c3c4', 'g6g5', 'b0c2'],
      steps: [
        { at: 1, say: 'One soldier steps up. It keeps every plan open.', lit: ['c4'], arrows: [['c3', 'c4', 'path']] },
        { at: 1, say: 'If Black\u2019s soldier steps up next to it, it is taken.', lit: ['c4', 'c6'], dots: ['c5'], arrows: [['c4', 'c5', 'path']] },
        { at: 2, say: 'Black answers the same way on the other side.', lit: ['g5'] },
        { at: 3, say: 'Your horse comes out. Its leg on c3 is now free.', lit: ['c2'], dots: ['c3'], arrows: [['b0', 'c2', 'path']] },
        { at: 3, say: 'So it can jump over the river road next.', lit: ['c2'], dots: ['b4', 'd4'], arrows: [['c2', 'd4', 'path'], ['c2', 'b4', 'path']] }
      ] },
    { id: 'elephant', side: 'r', en: 'Elephant Opening', zh: '飛相局', alt: '',
      tag: 'Safe first, attack later.',
      moves: ['g0e2', 'h7d7', 'h0g2', 'h9g7'],
      steps: [
        { at: 1, say: 'An elephant flies to the middle, in front of the general.', lit: ['e2'], arrows: [['g0', 'e2', 'path']] },
        { at: 1, say: 'The other elephant guards it. The two link up.', lit: ['c0', 'e2'], arrows: [['c0', 'e2', 'guard']] },
        { at: 1, say: 'It watches c4 and g4, where Black\u2019s horses like to land.', lit: ['e2'], dots: ['c4', 'g4'], arrows: [['e2', 'c4', 'path'], ['e2', 'g4', 'path']] },
        { at: 3, say: 'Your horse comes out and guards the soldier on e3.', lit: ['g2', 'e3'], arrows: [['g2', 'e3', 'guard']] },
        { at: 4, say: 'Both cannons are still free to go to either side.', lit: ['b2', 'h2'] }
      ] },
    { id: 'horse', side: 'r', en: 'Horse Opening', zh: '起馬局', alt: '',
      tag: 'Guard the middle before any cannon comes.',
      moves: ['h0g2', 'h7e7', 'b0c2', 'h9g7'],
      steps: [
        { at: 1, say: 'The horse comes out first. No plan is shown yet.', lit: ['g2'], arrows: [['h0', 'g2', 'path']] },
        { at: 1, say: 'It already guards your middle soldier.', lit: ['g2', 'e3'], arrows: [['g2', 'e3', 'guard']] },
        { at: 2, say: 'Black aims a cannon at that soldier.', lit: ['e7', 'e3'], dots: ['e6'], arrows: [['e7', 'e3', 'hit']] },
        { at: 3, say: 'Your second horse guards it too. Two guards, one attacker.', lit: ['c2', 'g2', 'e3'], arrows: [['c2', 'e3', 'guard'], ['g2', 'e3', 'guard']] }
      ] },
    // ---------- Black: you move second ----------
    { id: 'screen-horses', side: 'b', en: 'Screen Horses', zh: '屏風馬', alt: '',
      tag: 'The classic answer to the Central Cannon.',
      moves: ['h2e2', 'h9g7', 'h0g2', 'b9c7', 'i0h0', 'i9h9'],
      steps: [
        { at: 1, say: 'Red\u2019s cannon hits your middle soldier.', lit: ['e2', 'e6'], dots: ['e3'], arrows: [['e2', 'e6', 'hit']] },
        { at: 2, say: 'Your horse guards it.', lit: ['g7', 'e6'], arrows: [['g7', 'e6', 'guard']] },
        { at: 4, say: 'The second horse guards it too. The two stand like a screen.', lit: ['c7', 'g7', 'e6'], arrows: [['c7', 'e6', 'guard'], ['g7', 'e6', 'guard']] },
        { at: 4, say: 'The corner chariots now have a free way out.', lit: ['a9', 'i9'], arrows: [['a9', 'b9', 'path'], ['i9', 'h9', 'path']] },
        { at: 6, say: 'Red\u2019s chariot eyes your cannon. Your chariot guards it.', lit: ['h0', 'h7', 'h9'], arrows: [['h0', 'h7', 'hit'], ['h9', 'h7', 'guard']] }
      ] },
    { id: 'sandwiched-horses', side: 'b', en: 'Sandwiched Horses', zh: '反宮馬', alt: 'Reverse Palace Horse',
      tag: 'A cannon between two horses.',
      moves: ['h2e2', 'b9c7', 'h0g2', 'h7f7', 'i0h0', 'h9g7'],
      steps: [
        { at: 2, say: 'Your first horse guards the middle soldier.', lit: ['c7', 'e6'], arrows: [['c7', 'e6', 'guard']] },
        { at: 4, say: 'A cannon steps to the palace corner file.', lit: ['f7'], arrows: [['h7', 'f7', 'path']] },
        { at: 6, say: 'The second horse comes out. The cannon sits between the horses.', lit: ['c7', 'f7', 'g7'] },
        { at: 6, say: 'Careful: the cannon blocks this horse\u2019s leg, so it cannot guard e6.', lit: ['g7', 'e6'], dots: ['f7'] },
        { at: 6, say: 'Later the cannon can still slide to the middle or across.', lit: ['f7'], dots: ['e7', 'd7'], arrows: [['f7', 'd7', 'path']] }
      ] },
    { id: 'same-cannons', side: 'b', en: 'Same-direction Cannons', zh: '順炮', alt: '',
      tag: 'Cannon against cannon, from the same side.',
      moves: ['h2e2', 'h7e7', 'h0g2', 'h9g7'],
      steps: [
        { at: 1, say: 'Red\u2019s cannon hits your middle soldier.', lit: ['e2', 'e6'], dots: ['e3'], arrows: [['e2', 'e6', 'hit']] },
        { at: 2, say: 'You bring a cannon to the middle too, from the same side.', lit: ['e7'], arrows: [['h7', 'e7', 'path']] },
        { at: 2, say: 'Now it hits Red\u2019s middle soldier back.', lit: ['e7', 'e3'], dots: ['e6'], arrows: [['e7', 'e3', 'hit']] },
        { at: 4, say: 'Each side guards its middle with a horse. A sharp game.', lit: ['g2', 'g7'], arrows: [['g2', 'e3', 'guard'], ['g7', 'e6', 'guard']] }
      ] },
    { id: 'opposite-cannons', side: 'b', en: 'Opposite-direction Cannons', zh: '列炮', alt: '',
      tag: 'Cannon against cannon, from the other side.',
      moves: ['h2e2', 'b7e7', 'h0g2', 'b9c7'],
      steps: [
        { at: 1, say: 'Red\u2019s cannon hits your middle soldier.', lit: ['e2', 'e6'], dots: ['e3'], arrows: [['e2', 'e6', 'hit']] },
        { at: 2, say: 'Your cannon comes to the middle from the other side.', lit: ['e7'], arrows: [['b7', 'e7', 'path']] },
        { at: 2, say: 'It hits Red\u2019s middle soldier back.', lit: ['e7', 'e3'], dots: ['e6'], arrows: [['e7', 'e3', 'hit']] },
        { at: 4, say: 'Your horse guards the middle from the side your cannon left.', lit: ['c7', 'e6'], arrows: [['c7', 'e6', 'guard']] }
      ] },
    { id: 'cannon-under-pawn', side: 'b', en: 'Cannon Below the Pawn', zh: '卒底炮', alt: '',
      tag: 'A sharp answer to the Pawn Opening.',
      moves: ['c3c4', 'b7c7'],
      steps: [
        { at: 1, say: 'Red\u2019s soldier steps up.', lit: ['c4'], arrows: [['c3', 'c4', 'path']] },
        { at: 2, say: 'Your cannon moves under your own soldier.', lit: ['c7', 'c6'], arrows: [['b7', 'c7', 'path']] },
        { at: 2, say: 'It jumps that soldier and hits Red\u2019s soldier.', lit: ['c7', 'c4'], dots: ['c6'], arrows: [['c7', 'c4', 'hit']] }
      ] }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = OPENINGS;
  else root.XiangqiOpeningsData = OPENINGS;
})(this);
