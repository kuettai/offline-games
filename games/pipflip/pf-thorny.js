// Pip Flip Thorny mode words (DOM-free): the pick line, the event lines and the How to play rows for the 11 Thorny cards.
// The rules live in pipflip.js; the card art in pf-cards.js.
(function () {
  'use strict';
  var E = window.PipFlip;
  function prompt(k, who) {
    if (k === 'pinch') return 'Pinch! ' + who + ', pick whose number you take.';
    if (k === 'knock') return 'Knock! ' + who + ', pick whose biggest number goes.';
    if (k === 'nudge') return 'Nudge! ' + who + ', pick who flips 1 card, then stays.';
    if (E.isThorn(k)) return E.cardName(k) + '! ' + who + ', pick who gets it.';
    return '';
  }
  // One line for a Thorny event, or '' when it is not one. nm(p) gives a name.
  function ev(e, nm) {
    var who = e.p != null ? nm(e.p) : '';
    if (e.t === 'pinch') return nm(e.by) + ' plays Pinch: takes ' + who + '\u2019s ' + E.cardName(e.c) + '.';
    if (e.t === 'knock') return nm(e.by) + ' plays Knock: ' + who + '\u2019s ' + E.cardName(e.c) + ' goes away.';
    if (e.t === 'nudge') return nm(e.by) + ' plays Nudge: ' + (e.by === e.p ? nm(e.p) + ' flips' : who + ' flips') + ' 1, then stays.';
    if (e.t === 'thorn') return nm(e.by) + ' gives ' + (e.c === '/2' ? 'a Half' : 'a ' + E.cardName(e.c)) + ' to ' + (e.by === e.p ? 'themself' : who) + '.';
    if (e.t === 'sweep') return 'Sweep 7! ' + (e.k ? who + '\u2019s other cards go away.' : who + ' had nothing to lose.');
    return '';
  }
  // A short banner on the row the card hit.
  function banner(e) {
    if (e.t === 'pinch') return { p: e.by, text: 'Pinched ' + E.cardName(e.c) };
    if (e.t === 'knock') return { p: e.p, text: 'Knocked off' };
    if (e.t === 'thorn') return { p: e.p, text: E.cardName(e.c) };
    if (e.t === 'sweep' && e.k) return { p: e.p, text: 'Swept!' };
    return null;
  }
  var HOW = [
    [['pinch'], '<b>Pinch</b> (2). Pick a player who is not bust (stayed too). You take their biggest number you do not have. It never busts you.'],
    [['knock'], '<b>Knock</b> (2). Pick a player who is not bust (stayed too). Their biggest number goes away.'],
    [['nudge'], '<b>Nudge</b> (2). Pick a player who is not bust (stayed too, you too). They flip 1 card, then stay.'],
    [['-2', '-6', '/2'], '<b>Thorns \u22122, \u22124, \u22126, \u22128 and Half</b> (1 each). Give it to a player who is not bust (stayed too); you keep it only when no one else can. Takes points off; Half halves the numbers. A round is never below 0.'],
    [['s7'], '<b>Sweep 7</b> (one of the 7s). When it lands, your other numbers and bonus cards go away. It never busts you as it lands; a 7 after it does.'],
    [['c12'], '<b>Twin 12</b> (one of the 12s). You may hold two 12s. Both count for a Seven row. A third 12 busts.']
  ];
  window.PFT = { prompt: prompt, ev: ev, banner: banner, HOW: HOW };
})();
