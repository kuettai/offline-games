// Pip Climb screens, part 13 (the last): start the page.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var DL = priv.DL, REC = priv.REC, howtoLevels = priv.howtoLevels, howtoTraits = priv.howtoTraits,
      howtoTypes = priv.howtoTypes, howtoV133 = priv.howtoV133, live = priv.live, load = priv.load,
      metaRead = priv.metaRead, metaWrite = priv.metaWrite, recSync = priv.recSync, render = priv.render,
      seenGet = priv.seenGet, seenPut = priv.seenPut, startClock = priv.startClock, toCover = priv.toCover,
      toast = priv.toast, turnHello = priv.turnHello;
  // ---- start ----
  howtoTypes();
  howtoLevels();
  howtoTraits();
  howtoV133();
  load();
  // v1.74.0: a save that owned an old class 'starts plain' box: write the refund once (Mt.clean added the Pips).
  // v1.85.0: and a save from before the split trees: the new parts of its boxes came free (Mt.clean); say so once. One read
  // and one write for both (a write makes the save current, so Mt.clean would not see either again).
  (function () {
    var st = metaRead(), n = st.wupBack, sp = st.split, fm = window.OGMail ? OGMail.take(localStorage, 'dice') : 0;
    // v1.167.0 Pip Farm Trade (js/mail.js): Pips waiting in the mailbox go in the wallet once.
    if (fm) { st.pips += fm; st.earned += fm; metaWrite(st); setTimeout(function () { toast('Pip Farm sent you ' + fm + ' Pips.'); }, n || sp ? 6000 : 300); }
    if (!n && !sp) return;
    delete st.wupBack; delete st.split; metaWrite(st);
    if (n) setTimeout(function () { toast('Honed is a Common box now. ' + n + ' Pips back.'); }, 400);
    if (sp) setTimeout(function () { toast('The hero trees have smaller steps now. You keep all your power: the new steps of your boxes are free.'); }, n ? 3200 : 300);
  })();
  // v1.80.0 Library: back-fill what was met from the saved run and the recorded runs (Record stats).
  if (DL) { var nSeen = DL.mark(seenGet(), ui.S) + DL.backfill(seenGet(), REC); if (nSeen) seenPut(); }
  recSync();   // a recorded run that is gone (a new run in another tab, an old save) is kept as quit
  startClock();
  if (live()) {
    render();
    if (ui.S.phase === 'fight') turnHello(false);
  } else toCover();
  if (window.FX) FX.bind();
  // Tests: a peek at the run (no effect on play).
  window.__dice = { get: function () { return ui.S; }, tut: function () { return ui.T; }, step: function () { return ui.tutStep; }, rec: function () { return REC; }, meta: metaRead };
})();
