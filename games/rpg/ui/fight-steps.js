// RPG UI: the fight screen's Knots and Steps parts (only when the scenario turns rules.knots / rules.steps on).
// Rope pips, weak icons ('?' until found) and an Undone tag under each foe; a hero's Steps, Shade bar and Shaded on
// the party card; the Steps picker under the move buttons ("2 Steps: 3 hits", Surge pays HP instead); the cheer
// helper's small card. ui/fight.js calls these; with both rules off each returns '' and changes nothing.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI;
  var pend = {};   // the Steps picked for the next move: { hero: { steps: n } | { surge: n } }

  function esc(s) { return ui.esc(s); }
  ui.fsteps = {
    reset: function () { pend = {}; },
    pick: function (h, kind, n) { pend[h] = n > 0 ? (kind === 'surge' ? { surge: n } : { steps: n }) : null; },
    // Put the picked Steps on a move as it is set (only on a move Steps change).
    apply: function (D, h, act) {
      var p = pend[h];
      delete pend[h];
      if (!p || !RPG.stepsOn(D) || !RPG.stepUse(D, act)) return act;
      return Object.assign({}, act, p);
    },
    label: function (D, act) {
      var n = act && (act.steps || act.surge);
      return n ? ' +' + n + (act.surge ? ' Surge' : ' Step' + (n > 1 ? 's' : '')) : '';
    },
    // Party card tags: Steps, Shade bar, Shaded.
    partyTags: function (D, b, h) {
      var t = [];
      if (!RPG.stepsOn(D)) return t;
      t.push('Steps ' + RPG.stepsOf(D, b, h));
      var S = D.heroes[h].surge, s = b.hs[h] || {};
      if (S) t.push(s.shaded > 0 ? 'Shaded' : 'Shade ' + (s.shade || 0) + '/' + S.bar);
      return t;
    },
    // Under a foe: rope pips, weak kinds (or ?), Undone.
    foeTags: function (D, S, b, f) {
      var P = RPG.knotPips(D, f);
      if (!P || f.down) return '';
      var pips = '';
      for (var i = 0; i < P.max; i++) pips += '<i class="fg-knot' + (i < P.left ? ' on' : '') + '"></i>';
      var weak = RPG.weakShown(D, S, f).map(function (w) { return '<span class="fg-weak' + (w.known ? ' k-' + w.kind : ' q') + '">' + (w.known ? esc(RPG.kindName(w.kind)) : '?') + '</span>'; }).join('');
      return '<span class="fg-knots" aria-label="' + P.left + ' Knots left">' + pips + '</span>' + (P.undone ? '<span class="fg-st low">Undone x' + ((D.rules.undone || {}).mult || 2) + '</span>' : '') +
        (weak ? '<span class="fg-weaks">' + weak + '</span>' : '');
    },
    // The Steps picker for the hero picking a move: 0..max Steps, and Surge (pay HP) for a hero who has one.
    row: function (D, S, b, h) {
      if (!RPG.stepsOn(D) || !h) return '';
      var have = RPG.stepsOf(D, b, h), max = Math.min((D.rules.step || {}).spend || 3, have), p = pend[h] || {}, cur = p.steps || 0, sur = p.surge || 0;
      var btn = function (kind, n, on, dis) { return '<button class="rp-btn sm' + (on ? ' sel' : '') + '" data-step="' + kind + ':' + n + '" type="button"' + (dis ? ' disabled' : '') + '>' + (n ? n : 'No') + '</button>'; };
      var h1 = '<div class="rp-row fg-steps" aria-label="Steps"><span class="fg-steps-k">Steps ' + have + '</span>';
      for (var n = 0; n <= ((D.rules.step || {}).spend || 3); n++) h1 += btn('steps', n, !sur && cur === n, n > max);
      var HS = D.heroes[h].surge;
      if (HS) {
        var sm = RPG.surgeMax(D, S, b, h, { type: 'hit' });
        h1 += '<span class="fg-steps-k">Surge</span>';
        for (var k = 1; k <= ((D.rules.step || {}).spend || 3); k++) h1 += btn('surge', k, sur === k, k > sm);
      }
      var words = cur || sur ? RPG.stepWords(D, { type: 'hit' }, cur || sur) : '';
      return h1 + (words ? '<small class="fg-steps-w">' + esc(words) + (sur ? ' (-' + sur * RPG.surgeCost(D, S, h) + ' HP)' : '') + '</small>' : '') + '</div>';
    },
    // The cheer helper's small card beside the party cards.
    cheer: function (D, S, b) {
      var id = RPG.cheerNow && RPG.cheerNow(D, S, b);
      if (!id) return '';
      var H = D.heroes[id];
      return '<div class="fg-pc fg-cheer" aria-label="' + esc(H.name + ' cheers: ' + H.act.name) + '"><b>' + esc(H.name) + '</b><small>Cheer · ' + esc(H.act.name) + ' at the end</small></div>';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
