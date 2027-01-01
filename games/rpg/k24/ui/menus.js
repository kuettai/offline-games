// Pip Knights24 screens (K6): title, new game, continue, saves (3 slots), settings (bluff switch, cut-scenes, motion),
// and the in-game menu (Party, Bag, Seat Board, Save, Settings, Title). Screens: title, saves, settings, menus.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  var S = K24UI.screens;
  function D() { return K24UI.D(); }

  // Where a loaded or new game opens: its current board when that screen exists, else the castle.
  K24UI.resume = function () {
    var st = K24UI.st, Wk = st.walk;
    // 15.22: a save made inside a walk map comes back into it, on the tile you stood on
    if (Wk && Wk.at && S.walk && Wk.back) return K24UI.go('walk', { at: Wk.at, back: Wk.back, stop: Wk.stop || undefined, shop: Wk.shop || undefined });
    if (st.at && st.at.board && S.board) return K24UI.go('board', { board: st.at.board });
    K24UI.go('castle', {});
  };
  K24UI.newGame = function (slot) {
    K24UI.st = K24UI.fresh(D()); K24UI.slot = slot; K24UI.save();
    var C = D().chapters.ch1, then = { screen: 'board', args: { board: K24UI.st.at.board } };
    if (C && C.start && S.cut) K24UI.go('cut', { scene: C.start, then: then });
    else K24UI.go(then.screen, then.args);
  };

  // ---- title ----
  function crest() {
    return '<svg viewBox="0 0 120 120" aria-hidden="true" class="k24-crest"><path d="M60 8 L104 22 V58 C104 86 84 104 60 114 C36 104 16 86 16 58 V22 Z" fill="#b8392c" stroke="#3b2617" stroke-width="4"/>' +
      '<path d="M60 26 C52 40 44 46 44 60 C44 72 52 80 60 80 C68 80 76 72 76 60 C76 46 68 40 60 26 Z" fill="#5f8a3a" stroke="#3b2617" stroke-width="3"/>' +
      '<path d="M60 80 V100" stroke="#3b2617" stroke-width="4" stroke-linecap="round"/><path d="M60 94 C52 92 46 86 44 80 C52 80 58 86 60 94 Z M60 92 C68 90 74 84 76 78 C68 78 62 84 60 92 Z" fill="#5f8a3a" stroke="#3b2617" stroke-width="2.5"/><circle cx="60" cy="60" r="7" fill="#d8a43a" stroke="#3b2617" stroke-width="2.5"/></svg>';
  }
  S.title = {
    open: function (host) {
      host.classList.add('k24-title-screen');
      var last = K24UI.lastSave(D(), K24UI.box()), all = K24UI.readSaves(D(), K24UI.box());
      host.appendChild(h('div', { class: 'k24-bunting' }));
      host.appendChild(h('div', { class: 'k24-title-art', html: crest() }));
      host.appendChild(h('h1', { class: 'k24-big', text: 'Pip Knights24' }));
      host.appendChild(h('p', { class: 'k24-sub', text: '24 seats round the Oak. One seed in the mud.' }));
      host.appendChild(h('p', { class: 'k24-preview-tag', text: 'Preview' }));
      var col = h('div', { class: 'k24-col k24-title-btns' });
      if (last >= 0) col.appendChild(btn('Continue', function () { K24UI.slot = last; K24UI.st = K24UI.loadSave(D(), K24UI.box(), last); K24UI.resume(); }, 'primary', { 'data-focus': '1' }));
      col.appendChild(btn('New game', function () {
        var free = all.slots.findIndex(function (s) { return !s; });
        if (free >= 0) K24UI.newGame(free); else K24UI.go('saves', { mode: 'new' });
      }, last >= 0 ? '' : 'primary'));
      col.appendChild(btn('Load', function () { K24UI.go('saves', { mode: 'load' }); }));
      col.appendChild(btn('Settings', function () { K24UI.go('settings', { back: 'title' }); }));
      host.appendChild(col);
      if (last >= 0) host.appendChild(h('p', { class: 'k24-note k24-center', text: 'Last: ' + K24UI.saveLine(D(), all.slots[last]) }));
    },
    close: function () {}
  };

  // ---- saves: load, new game into a slot, or save now ----
  S.saves = {
    open: function (host, a) {
      var mode = a.mode || 'load', all = K24UI.readSaves(D(), K24UI.box());
      K24UI.top(host, mode === 'save' ? 'Save' : mode === 'new' ? 'New game: pick a slot' : 'Load', mode === 'save' ? 'menus' : 'title');
      if (mode === 'save' && K24UI.slot < 0) host.appendChild(h('p', { class: 'k24-note', text: 'This is a preview save. Saving copies it into a slot.' }));
      all.slots.forEach(function (s, i) {
        var label = mode === 'load' ? 'Load' : s ? 'Overwrite' : (mode === 'new' ? 'Start' : 'Save');
        var b = btn(label, function () {
          if (mode === 'load') { K24UI.slot = i; K24UI.st = K24UI.loadSave(D(), K24UI.box(), i); K24UI.resume(); return; }
          if (mode === 'new') { K24UI.newGame(i); return; }
          K24UI.slot = i; K24UI.save(); K24UI.toast('Saved to slot ' + (i + 1)); K24UI.go('saves', { mode: 'save' });
        }, mode === 'load' ? 'primary' : '', { disabled: mode === 'load' && !s ? true : null, 'aria-label': label + ' slot ' + (i + 1) });
        host.appendChild(K24UI.card('Slot ' + (i + 1) + (K24UI.slot === i ? ' (this game)' : ''), K24UI.saveLine(D(), s), b, s ? '' : 'dim'));
      });
    },
    close: function () {}
  };

  // ---- settings ----
  S.settings = {
    open: function (host, a) {
      var set = K24UI.set(), put = function () { K24UI.writeSettings(D(), K24UI.box(), set); K24UI.applyCalm(); };
      K24UI.top(host, 'Settings', a.back || (K24UI.st ? 'menus' : 'title'));
      var col = h('div', { class: 'k24-col' });
      col.appendChild(K24UI.toggle('Duel bluffs (foes may fake a tell)', set.bluffs, function (v) { set.bluffs = v; put(); }));
      col.appendChild(h('p', { class: 'k24-note', text: 'Off: every tell is true. On: some foes twitch when a tell is a lie.' }));
      col.appendChild(K24UI.toggle('Play cut-scenes', set.cuts, function (v) { set.cuts = v; put(); }));
      col.appendChild(K24UI.toggle('Calm motion (no shake, no flying effects)', set.motion === 'calm', function (v) { set.motion = v ? 'calm' : 'system'; put(); }));
      col.appendChild(h('p', { class: 'k24-note', text: 'Calm motion is also on when your phone asks for less motion.' }));
      host.appendChild(col);
    },
    close: function () {}
  };
  K24UI.applyCalm = function () { if (root.document && root.document.body) root.document.body.classList.toggle('k24-calm', K24UI.set().motion === 'calm'); };

  // ---- in-game menu ----
  S.menus = {
    open: function (host, a) {
      var st = K24UI.st;
      K24UI.top(host, 'Menu', a.back || function () { K24UI.resume(); });
      host.appendChild(h('p', { class: 'k24-note', text: K24UI.chapterNo(st.ch) + ': ' + K24UI.chapterTitle(D(), st.ch) + ' · ' + K24UI.saveLine(D(), st) }));
      var items = [
        ['Party and rows', 'muster', {}], ['Seat Board', 'seatboard', { back: 'menus' }], ['Ringmoot castle', 'castle', {}],
        ['Save', 'saves', { mode: 'save' }], ['Settings', 'settings', { back: 'menus' }]];
      var col = h('div', { class: 'k24-col' });
      items.forEach(function (it) { if (S[it[1]]) col.appendChild(btn(it[0], function () { K24UI.go(it[1], it[2]); })); });
      // KI fix round 1: a list with one item per line for readers, chips that wrap with a gap; items, then materials
      var have = Object.keys(st.bag).filter(function (k) { return st.bag[k] > 0; });
      var kind = function (k) { var D0 = D(); return D0.mats && D0.mats[k] ? 'mats' : D0.armor && D0.armor[k] ? 'armor' : D0.accs && D0.accs[k] ? 'accs' : D0.runes && D0.runes[k] ? 'runes' : 'items'; };
      have.sort(function (a, b) { return (kind(a) === 'mats') - (kind(b) === 'mats'); });
      col.appendChild(h('div', { class: 'k24-bag' }, [h('h2', { text: 'Bag' }), h('ul', { class: 'k24-chips k24-baglist' }, have.map(function (k) {
        return h('li', { class: 'k24-chip', text: (K24UI.thing ? K24UI.thing(kind(k), k) : K24UI.name(kind(k), k)) + ' \u00d7 ' + st.bag[k] });
      }))]));
      col.appendChild(btn('Back to title', function () { K24UI.save(); K24UI.go('title'); }, 'k24-ghost'));
      host.appendChild(col);
    },
    close: function () {}
  };
  if (root.document) root.addEventListener('DOMContentLoaded', function () { K24UI.applyCalm(); });
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
