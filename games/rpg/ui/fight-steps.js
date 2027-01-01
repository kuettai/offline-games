// RPG UI: the fight screen's Knots and Steps parts (only when the scenario turns rules.knots / rules.steps on; only
// the Ribbon page loads this file). Under each foe's HP box a Knot plate: a rope badge with the Knot count, a row of
// weak-kind icons ('?' until found), and UNDONE x2 while it is Undone. A hero's Steps as pips on the party card; the
// Boost picker under the move buttons (0-3 Steps, a live preview for Hit and for techs; Surge pays HP instead); kind
// icons on Hit and on each tech; "Weak!" on the foes a picked move is known to hit weak; the first-fight tip; the
// cheer helper's small card. ui/fight.js and ui/fight-fx.js call these; with both rules off each returns ''.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI;
  var pend = {};   // the Steps picked for the next move: { hero: { steps: n } | { surge: n } }

  function esc(s) { return ui.esc(s); }
  function on(D) { return RPG.knotsOn(D) || RPG.stepsOn(D); }
  function C(D) { return D.rules.step || { spend: 3, max: 5, power: [1.5, 2, 2.5] }; }
  // A kind's icon: a 16 x 16 line path from the scenario's art (art.kindIcons), its chip colour from art.elColors.
  function icon(k) {
    var col = (ui.art && ui.art.elColors && ui.art.elColors[k]) || '#fff';
    return '<span class="fg-ki" style="--kc:' + col + '" title="' + esc(RPG.kindName(k)) + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + ((ui.art && ui.art.kindIcons && ui.art.kindIcons[k]) || 'M4 8H12') + '"/></svg></span>';
  }
  var ROPE = '<svg class="fg-rope" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4C2 6 2 14 6 16C9 17.5 11 14 10 10C9 6 11 2.5 14 4C18 6 18 14 14 16"/></svg>';
  function stepPips(n, max) {
    var h = '';
    for (var i = 0; i < max; i++) h += '<i class="fg-sp' + (i < n ? ' on' : '') + '"></i>';
    return h;
  }
  // Which kinds this action hits with (Hit: the weapon; a tech: its arm and element).
  function actKinds(D, S, h, act) {
    if (!act || !h) return [];
    if (act.type === 'hit') return RPG.hitKinds(D, S, h, null);
    var T = (act.type === 'tech' || act.type === 'skill') && D.techs[act.tech];
    return T && (T.power || T.hits) ? RPG.hitKinds(D, S, h, act.tech) : [];
  }
  function boostWords(D, S, b, h, n, tech) {
    if (!n) return '';
    if (tech) { var w = RPG.stepWords(D, { type: 'tech', tech: tech }, n); return w ? w.split(': ')[1] : ''; }
    return (1 + n) + ' hits';
  }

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
    // Party card tags: the Shade bar or Shaded (the Steps are pips: card()).
    partyTags: function (D, b, h) {
      var t = [];
      if (!RPG.stepsOn(D)) return t;
      var S = D.heroes[h].surge, s = b.hs[h] || {};
      if (S) t.push(s.shaded > 0 ? 'Shaded' : 'Shade ' + (s.shade || 0) + '/' + S.bar);
      return t;
    },
    // The Steps pips on a party card.
    card: function (D, b, h) {
      if (!RPG.stepsOn(D)) return '';
      var n = RPG.stepsOf(D, b, h);
      return '<span class="fg-spips" aria-label="' + n + ' Steps"><span class="k">Steps</span>' + stepPips(n, C(D).max) + '</span>';
    },
    // Under a foe: the Knot plate (rope badge with the count, or UNDONE), then the weak-kind icons.
    foeTags: function () { return ''; },
    plate: function (D, S, b, f) {
      var P = RPG.knotPips(D, f);
      if (!P || f.down) return '';
      var weak = RPG.weakShown(D, S, f).map(function (w) { return '<span class="fg-weak' + (w.known ? ' k-' + w.kind : ' q') + '" data-k="' + w.kind + '">' + (w.known ? icon(w.kind) : '?') + '</span>'; }).join('');
      var mult = (D.rules.undone || {}).mult || 2;
      return '<span class="fg-kp' + (P.undone ? ' und' : '') + '" data-kp="' + f.uid + '">' +
        (P.undone ? '<span class="fg-und">UNDONE x' + mult + '</span>' : '<span class="fg-kn" data-left="' + P.left + '" aria-label="' + P.left + ' Knots left">' + ROPE + '<b>' + P.left + '</b></span>') +
        (weak ? '<span class="fg-weaks">' + weak + '</span>' : '') + '</span>';
    },
    icon: icon,
    rope: ROPE,
    // Kind icons for a move button (Hit: the weapon; a tech: arm + element).
    kinds: function (D, S, h, act) {
      if (!RPG.knotsOn(D)) return '';
      var k = actKinds(D, S, h, act);
      return k.length ? '<span class="fg-kis">' + k.map(icon).join('') + '</span>' : '';
    },
    // Is this pending move known to hit f weak? (the target pick marks those foes "Weak!")
    weakFor: function (D, S, h, act, f) {
      if (!RPG.knotsOn(D) || !act || !f || f.down) return false;
      var seen = (S.weak && S.weak[f.id]) || [];
      return actKinds(D, S, h, act).some(function (k) { return seen.indexOf(k) >= 0; });
    },
    // A tech button's Boost note ("x2 power", "4 hits") while Steps are picked.
    techNote: function (D, S, b, h, t) {
      var p = pend[h];
      if (!RPG.stepsOn(D) || !p || !RPG.stepUse(D, { type: 'tech', tech: t })) return '';
      var n = p.steps || p.surge;
      return ' · <em>' + esc(boostWords(D, S, b, h, n, t)) + '</em>';
    },
    // The Boost picker for the hero picking a move: 0..3 Steps, and Surge (pay HP) for a hero who has one.
    row: function (D, S, b, h) {
      if (!RPG.stepsOn(D) || !h) return '';
      var R = C(D), have = RPG.stepsOf(D, b, h), max = Math.min(R.spend, have), p = pend[h] || {}, cur = p.steps || 0, sur = p.surge || 0;
      var btn = function (kind, n, sel, dis, txt) { return '<button class="rp-btn sm' + (sel ? ' sel' : '') + '" data-step="' + kind + ':' + n + '" type="button"' + (dis ? ' disabled' : '') + '>' + txt + '</button>'; };
      var h1 = '<div class="rp-row fg-steps" aria-label="Boost with Steps"><span class="fg-steps-k">Steps ' + have + '</span><span class="fg-steps-b">';
      for (var n = 0; n <= R.spend; n++) h1 += btn('steps', n, !sur && cur === n, n > max, n ? '+' + n : 'No');
      h1 += '</span>';
      var HS = D.heroes[h].surge;
      if (HS) {
        var sm = RPG.surgeMax(D, S, b, h, { type: 'hit' });
        h1 += '<span class="fg-steps-k">Surge</span><span class="fg-steps-b">';
        for (var k = 1; k <= R.spend; k++) h1 += btn('surge', k, sur === k, k > sm, '+' + k);
        h1 += '</span>';
      }
      var n2 = cur || sur;
      // the preview only while a boost is picked (so the picker stays one row, as before)
      if (!n2) return h1 + '</div>';
      var words = RPG.stepWords(D, { type: 'hit' }, n2) + ' · techs x' + R.power[n2 - 1] + ' power';
      if (sur) words += ' · -' + sur * RPG.surgeCost(D, S, h) + ' HP, ' + HS.bar + ' Surges: Shaded';
      return h1 + '<small class="fg-steps-w on">' + esc(words) + '</small></div>';
    },
    // The prompt for the hero picking a move.
    prompt: function (D, h) { return RPG.stepsOn(D) ? ui.name(h) + ': boost if you like, then pick a move.' : ''; },
    // The first-fight tip (once; S.flags.tipKnots when closed). It sits above the party cards and blocks nothing.
    tip: function (D, S) {
      if (!RPG.knotsOn(D) || (S.flags && S.flags.tipKnots) || (S.fight && S.fight.tipShut)) return '';
      return '<div class="rp-card fg-learn" id="fg-learn" role="note"><div class="fg-learn-h"><b>How fights work</b><button class="rp-btn sm" id="fg-learn-ok" type="button">Got it</button></div><ol>' +
        '<li><span class="fg-kn mini">' + ROPE + '<b>2</b></span><span>Knots. A hit of a weak kind cuts one.</span></li>' +
        '<li><span class="fg-qm">?</span><span>Weak kinds hide until hit. Try ' + ((ui.art && ui.art.tipKinds) || []).map(icon).join(' ') + ' ...</span></li>' +
        '<li><span class="fg-und mini">UNDONE</span><span>No Knots: it skips a move, takes x2.</span></li>' +
        '<li><span class="fg-spips">' + stepPips(1, 3) + '</span><span>+1 Step a round. Boost a move +1 to +3.</span></li>' +
        '</ol></div>';
    },
    // The first tap on any fight control puts the tip away for the rest of this fight (it is on the stage, over the foes).
    tipShut: function (F) { if (F) F.tipShut = true; },
    tipDone: function (S) { S.flags = S.flags || {}; S.flags.tipKnots = true; },
    // A fight ended (won, lost or run): the tip was seen once, so it never comes back (the caller saves).
    fightEnd: function (S) { if (RPG.knotsOn(ui.D)) ui.fsteps.tipDone(S); },
    // The cheer helper's small card beside the party cards.
    cheer: function (D, S, b) {
      var id = RPG.cheerNow && RPG.cheerNow(D, S, b);
      if (!id) return '';
      var H = D.heroes[id];
      return '<div class="fg-pc fg-cheer" aria-label="' + esc(H.name + ' cheers: ' + H.act.name) + '"><b>' + esc(H.name) + '</b><small>Cheer · ' + esc(H.act.name) + ' at the end</small></div>';
    },
    on: on
  };
})(typeof window !== 'undefined' ? window : globalThis);
