// Pip Knights24 screens (K6): the fight's text helpers (K24UI.fight5Plan, pure, node-safe) and its menus as HTML
// strings (K24UI.fight5Menu): Runes L1-L4, Items, Defend (Hold / Shift), Unite with its confirm tip.
// Rules (uses, open levels, Unite state, cancels) come from RPG.k24*; these only turn them into words.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var P = K24UI.fight5Plan = K24UI.fight5Plan || {};
  var M = K24UI.fight5Menu = K24UI.fight5Menu || {};

  P.esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // Uses per spell level: umax = RPG.k24RuneUses(lv), open = RPG.k24SpellOpen(lv) (or a rune's own open count),
  // left = [n] from RPG.k24Spells (missing = full), opensAt = tune.spellOpen (only for the 'Lv N' words).
  // -> [{ n, open, left, max, text }]
  P.levels = function (umax, open, left, opensAt) {
    return [0, 1, 2, 3].map(function (i) {
      var isOpen = i < open && (umax[i] || 0) > 0, max = isOpen ? umax[i] : 0, l = isOpen ? (left && left[i] != null ? left[i] : max) : 0;
      return { n: i + 1, open: isOpen, left: l, max: max, text: 'L' + (i + 1) + ' ' + (isOpen ? l + '/' + max : shut((opensAt || [])[i])) };
    });
  };
  function shut(o) { return typeof o === 'number' ? 'Lv ' + o : o || 'shut'; }
  // 'L1 3/3 · L2 2/2 · L3 1/1 · L4 0/1'
  P.pipText = function (levels) { return levels.map(function (x) { return x.text; }).join(' \u00b7 '); };
  // The Unite confirm tip: the engine's own tip, else one built from cancels. nameOf(id) -> words, picks: { hero: act }.
  P.uniteTip = function (state, nameOf, picks) {
    if (!state) return '';
    if (state.tip) return state.tip;
    var c = state.cancels || [];
    if (!c.length) return '';
    var W = { attack: 'Attack', rune: 'Rune', item: 'Item', defend: 'Defend', shift: 'Move', run: 'Run', unite: 'Unite' };
    return 'This cancels ' + c.map(function (h) { var a = picks && picks[h]; return nameOf(h) + "'s " + (a && W[a.type] || 'move'); }).join(' and ') + '.';
  };
  // The Unite button's small line: 'Ready', 'Ready in 2', 'not lit', ... (best state among the hero's Unites).
  P.uniteLine = function (states) {
    if (!states.length) return 'none';
    var ok = states.filter(function (s) { return s.ok; })[0];
    if (ok) return 'Ready';
    var cd = states.filter(function (s) { return /^Ready in/.test(s.why); })[0];
    return (cd || states[0]).why || 'not ready';
  };
  P.TWORDS = { foe1: 'one foe', foeRow: 'a foe row', foeAll: 'all foes', ally1: 'one friend', allyRow: 'one of your rows', allyAll: 'the party',
    hero: 'one friend', party: 'the party', none: 'no target', self: 'self' };
  // What a pick needs next: 'foe' (reach-checked), 'foe1' (any foe), 'foeRow', 'ally1', 'allyRow', or null (no pick).
  P.need = function (target) {
    return { foe1: 'foe1', foeRow: 'foeRow', ally1: 'ally1', hero: 'ally1', allyRow: 'allyRow' }[target] || null;
  };
  P.badge = function (act, words) {
    if (!act) return '';
    var t = act.type;
    if (t === 'attack') return 'Attack';
    if (t === 'rune') return words.spell || 'Rune';
    if (t === 'item') return words.item || 'Item';
    if (t === 'shift') return 'Shift';
    if (t === 'defend') return 'Defend';
    if (t === 'run') return 'Run';
    if (t === 'unite') return 'Unite';
    return '';
  };

  // ---------- menus (HTML strings; data words escaped) ----------
  var E = P.esc;
  function back() { return '<div class="f5-subrow"><button class="f5-cmd" data-back type="button">Back</button></div>'; }
  // runes: [{ id, name, fixed, kind, levels: [{ n, name, target, words, open, left, max }], line, text }]
  M.runes = function (heroName, lv, runes, picked) {
    var h = '<div class="f5-sub" role="group" aria-label="Runes"><h3>' + E(heroName) + ' \u00b7 Runes <small>Lv ' + lv + '</small></h3>';
    if (!runes.length) h += '<p class="f5-none">No rune set. Set runes in the Rune Hall.</p>';
    runes.forEach(function (R) {
      if (R.kind !== 'spell') { h += '<p class="f5-none"><b>' + E(R.name) + '</b> \u00b7 ' + E(R.text || 'attached') + '</p>'; return; }
      h += '<div class="f5-rh"><b>' + E(R.name) + '</b><small>' + (R.fixed ? 'their own \u00b7 fixed' : 'slot rune') + '</small></div>' +
        '<div class="f5-uses" aria-label="' + E(R.line) + '">' + R.levels.map(function (x) { return '<span class="' + (!x.open ? 'shut' : !x.left ? 'out' : '') + '">' + E(x.text) + '</span>'; }).join('') + '</div>' +
        R.levels.map(function (x) {
          var dis = !x.open || !x.left, on = picked && picked.rune === R.id && picked.spellLv === x.n;
          return '<button class="f5-sp' + (on ? ' on' : '') + '" data-rune="' + E(R.id) + '" data-lv="' + x.n + '" type="button"' + (dis ? ' disabled' : '') + '><i>L' + x.n + '</i><span><b>' + E(x.name) +
            '</b><small>' + E(x.words) + '</small></span><em>' + E(x.open ? x.left + '/' + x.max : x.text.slice(3)) + '</em></button>';
        }).join('');
    });
    return h + back() + '</div>';
  };
  // items: [{ id, name, n, words }]
  M.items = function (items) {
    var h = '<div class="f5-sub" role="group" aria-label="Items"><h3>Items <small>shared by the party</small></h3>';
    if (!items.length) h += '<p class="f5-none">No battle items in the bag.</p>';
    items.forEach(function (x) {
      // RPG-RULES 2: the short line says what it does; the i button shows the full text
      h += '<div class="f5-itemrow"><button class="f5-sp" data-item="' + E(x.id) + '" type="button"' + (x.n > 0 ? '' : ' disabled') + '><i>+</i><span><b>' + E(x.name) + '</b><small>' + E(x.words) + '</small></span><em>x' + x.n + '</em></button>' +
        '<button class="f5-info" data-info="' + E(x.id) + '" type="button" aria-label="About ' + E(x.name) + '">i</button></div>';
    });
    return h + back() + '</div>';
  };
  // Defend: Hold or Shift to the other row (trades places when that row is full).
  M.defend = function (row, full) {
    var to = row === 'front' ? 'back' : 'front';
    return '<div class="f5-sub" role="group" aria-label="Defend"><h3>Defend <small>takes \u00bd from hits this round</small></h3>' +
      '<button class="f5-sp" data-def="hold" type="button"><i>\u25a3</i><span><b>Hold</b><small>stay in the ' + row + ' row</small></span><em>\u00bd</em></button>' +
      '<button class="f5-sp" data-def="shift" type="button"><i>\u21c5</i><span><b>Shift to the ' + to + ' row</b><small>' + (full ? 'row is full \u00b7 trade places' : 'move rows this round') + '</small></span><em>\u00bd</em></button>' +
      back() + '</div>';
  };
  // Unite list: [{ id, name, with, state }]; sel = the one whose confirm tip is open.
  M.unite = function (list, sel, tip) {
    var h = '<div class="f5-sub" role="group" aria-label="Unite"><h3>Unite <small>one turn for every member</small></h3>';
    if (!list.length) h += '<p class="f5-none">No bond with this hero yet.</p>';
    list.forEach(function (x) {
      var on = sel === x.id, s = x.state;
      h += '<button class="f5-sp' + (on ? ' on' : '') + '" data-unite="' + E(x.id) + '" type="button"' + (s.ok ? '' : ' disabled') + '><i>\u2726</i><span><b>' + E(x.name) + '</b><small>with ' + E(x.with) +
        '</small></span><em>' + E(s.ok ? 'Ready' : s.why) + '</em></button>';
      if (on) h += '<div class="f5-tip" role="note"><p>' + E(tip || 'Every member gives up this turn.') + '</p><div class="f5-subrow"><button class="f5-cmd" data-uback type="button">Back</button>' +
        '<button class="f5-cmd f5-red" data-cast="' + E(x.id) + '" type="button">Cast</button></div></div>';
    });
    return h + (sel ? '' : back()) + '</div>';
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
